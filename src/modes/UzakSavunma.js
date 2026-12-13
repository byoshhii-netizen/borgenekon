/* ============================================================
   UzakSavunma.js — BİZ YOKKEN HATTI TUTMAK

   Oyuncu hattan uzaktayken (kasabada, sığınakta, komuta
   masasında) baskın gelirse birlik hattı kendi başına savunur.
   Sonuç GARANTİ DEĞİLDİR: savunabilir de, kaybedebilir de.

   Sonucu belirleyen etkenler
   --------------------------
   · sahadaki asker sayısı ve türü (makineli, nişancı ağır basar)
   · telsizden verilen son emir (ateş gücü / dayanıklılık)
   · baskının büyüklüğü ve gününün zorluğu
   · sığınak kapılarının açık mı kapalı mı olduğu
   · oyuncunun hattan uzaklığı (yakınsa kısmen destek sayılır)

   Çatışma saniye saniye değil, 6 saniyelik turlar hâlinde
   çözülür; her turda iki taraf da kayıp verebilir. Böylece hem
   ucuz hem de izlenebilir: telsizden "hat zorlanıyor" raporları
   gelir, oyuncu isterse koşup yetişir.
   ============================================================ */

import { rastgele, rastgeleSec, kistir } from '../core/Utils.js';

const TUR_SURESI = 6;          // saniye

export class UzakSavunma {
  constructor(cephe) {
    this.cephe = cephe;
    this.aktif = false;
    this.turSayaci = 0;
    this.raporSayaci = 0;
    this.gucDengesi = 1;        // >1 bizim lehimize
    this.sonRapor = '';
  }

  /** Oyuncu hattan sayılacak kadar uzakta mı? */
  get oyuncuUzakta() {
    const o = this.cephe.oyuncu;
    if (!o) return false;
    /* Hat z ≈ 6; 55 m geride ve yukarıda kaldıysa uzak sayılır.
       Komuta masasındayken de uzak sayılır. */
    if (this.cephe.komutaMasasi?.acik) return true;
    return o.konum.z > 58;
  }

  guncelle(dt, baglam) {
    const c = this.cephe;
    const dalgalar = c.dalgalar;
    const temas = dalgalar?.aktifSayi ?? 0;

    if (temas <= 0 || !this.oyuncuUzakta) {
      if (this.aktif) {
        this.aktif = false;
        this.turSayaci = 0;
      }
      return;
    }

    if (!this.aktif) {
      this.aktif = true;
      this.turSayaci = TUR_SURESI;
      c.hud?.bildirim('HAT TEMASTA', 'Birlik baskını karşılıyor · telsizi dinle',
        'uyari', 4200, 'uzak');
    }

    this.turSayaci -= dt;
    if (this.turSayaci > 0) return;
    this.turSayaci = TUR_SURESI;
    this._tur(baglam);
  }

  /* ------------------------------------------------------------
     Bir çatışma turu
     ------------------------------------------------------------ */
  _tur(baglam) {
    const c = this.cephe;
    const birlik = c.birlik;
    const dalgalar = c.dalgalar;
    if (!birlik || !dalgalar) return;

    const sahada = birlik.askerler.filter((a) => a.sahadaMi && a.canli);
    const dusmanlar = dalgalar.aktifDusmanlar.filter((d) => d.canli);
    if (!sahada.length || !dusmanlar.length) return;

    /* --- bizim gücümüz --- */
    let guc = 0;
    for (const a of sahada) {
      let p = 1;
      if (a.turAnahtari === 'makineli') p = 1.8;
      else if (a.turAnahtari === 'nisanci') p = 1.5;
      else if (a.turAnahtari === 'onbasi') p = 1.25;
      else if (a.turAnahtari === 'sihhiyeci') p = 0.5;
      if (a.selamDuruyor) p *= 0.3;         // selamdaki asker savaşmaz
      if (a.bastirilma > 0.5) p *= 0.6;
      guc += p;
    }
    /* telsiz emri */
    const emir = birlik.yayinEmri;
    const atesCarpan = emir?.etki?.atesGucu ?? 1;
    const dayan = emir?.etki?.dayaniklilik ?? 1;
    guc *= atesCarpan;

    /* kapalı sığınak kapısı savunmayı güçlendirir */
    const kapilar = c.dunya?.yapilar?.siginakKapilari ?? [];
    const kapaliSayi = kapilar.filter((k) => !k.acik && !k.kirik).length;
    guc *= 1 + kapaliSayi * 0.06;

    /* oyuncu çok uzakta değilse moral desteği */
    const uzaklik = c.oyuncu.konum.z;
    if (uzaklik < 90) guc *= 1.1;

    /* --- düşmanın gücü --- */
    let dusmanGuc = 0;
    for (const d of dusmanlar) {
      dusmanGuc += (d.tur?.intihar ? 1.9 : 1) * (0.6 + (d.can / Math.max(1, d.enFazlaCan)) * 0.6);
    }

    this.gucDengesi = guc / Math.max(0.5, dusmanGuc);

    /* --- kayıplar --- */
    /* Bizim vuruşumuz */
    const bizVurus = kistir(guc * 0.12 * rastgele(0.7, 1.35), 0, dusmanlar.length);
    let oldurulen = 0;
    for (let i = 0; i < Math.floor(bizVurus); i++) {
      const hedef = rastgeleSec(dusmanlar.filter((d) => d.canli));
      if (!hedef) break;
      hedef.oldur?.(null, 'govde', 'm416');
      oldurulen++;
    }

    /* Düşmanın vuruşu: dayanıklılık ve siper kayıpları azaltır */
    const dusmanVurus = dusmanGuc * 0.035 / dayan * rastgele(0.5, 1.5);
    if (Math.random() < dusmanVurus) {
      const kurban = rastgeleSec(sahada.filter((a) => !a.yarali));
      if (kurban) {
        const sonuc = kurban.hasarAl(9999, 'govde', null, 'dusman');
        if (sonuc?.sehit) birlik.olaylar.sehitDustu?.(kurban);
        else birlik.olaylar.agirYaralandi?.(kurban);
      }
    }

    /* --- sızma: dengeyi kaybedersek düşman hattı geçer --- */
    if (this.gucDengesi < 0.55 && Math.random() < 0.45) {
      dalgalar.sizan = (dalgalar.sizan ?? 0) + 1;
      c.hud?.bildirim('HAT YARILDI', 'Düşman hattı geçti!', 'tehlike', 4200, 'uzak');
      c.olaylar?.sizmaOldu?.();
    }

    this._rapor(oldurulen, sahada.length, dusmanlar.length);
  }

  /** Telsizden gelen durum raporu. */
  _rapor(oldurulen, bizim, karsi) {
    const c = this.cephe;
    const d = this.gucDengesi;
    let metin;
    if (d > 1.6) {
      metin = rastgeleSec([
        'Hat sağlam, karşıyı tutuyoruz.',
        'Temas kontrol altında komutanım.',
        'İlerlemeye çalıştılar, püskürttük.'
      ]);
    } else if (d > 0.95) {
      metin = rastgeleSec([
        'Çatışma sürüyor, hat duruyor.',
        'Baskı var ama tutunuyoruz.',
        'Mevzileri koruyoruz, mühimmat iyi.'
      ]);
    } else if (d > 0.55) {
      metin = rastgeleSec([
        'Zorlanıyoruz komutanım, takviye lazım!',
        'Hat esniyor, sağ kanatta baskı var!',
        'Yaralımız var, dayanmaya çalışıyoruz!'
      ]);
    } else {
      metin = rastgeleSec([
        'Hat çöküyor! Neredesiniz komutanım?!',
        'Dayanamıyoruz, geri çekilme emri verin!',
        'Mevzi düşüyor! Acil destek!'
      ]);
    }
    this.sonRapor = metin;
    c.hud?.altyazi?.(`« ${metin} »`, 3400);
    c.telsizRaporu?.(metin, d);
  }
}

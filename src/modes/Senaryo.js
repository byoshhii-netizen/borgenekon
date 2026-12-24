/* ============================================================
   Senaryo.js — HİKÂYE BÖLÜMLERİNİN AKIŞI

   Bölümler eskiden "N dalga tut" demekten ibaretti. Burada her
   bölüm bir ADIM LİSTESİDİR (bkz. Story.js > BOLUMLER.adimlar):

     konus    { kim, metin }            telsiz sözü; oyun durmaz
     zaman    { saat, hava }            sahneyi kurar
     tim      { adet }                  en yakın askerler peşine takılır
     git      { nokta, yaricap, baslik } işaretli noktaya var
     temizle  { gruplar, baslik }       nöbetteki düşmanları temizle
     saldiri  { gruplar, baslik }       sınırdan baskın gelir, püskürt
     savun    { nokta, yaricap, sure, gruplar, baslik }
     ikmal    { }                       cephane tamamlanır, can dolar
     bekle    { sure }

   Bir adım bitince sıradaki KENDİLİĞİNDEN başlar: ekran
   kararmaz, menü açılmaz, tıklama beklenmez.

   `kontrol: true` olan adımlar kontrol noktasıdır; vurulunca
   bölüm başına değil oraya dönülür.
   ============================================================ */

import * as THREE from 'three';
import { oyun } from '../core/GameState.js';
import { ses } from '../core/Audio.js';
import { kistir, rastgele } from '../core/Utils.js';
import { DUSMAN_TURLERI } from '../entities/Enemy.js';

export class Senaryo {
  /** @param {CepheModu} cephe */
  constructor(cephe) {
    this.cephe = cephe;
    this.aktif = false;
    this.bolum = null;
    this.no = -1;
    this.adim = null;
    this._v = new THREE.Vector3();
    /* HUD'ın takvim yerine okuduğu görünüm. */
    this.gorunum = { baslik: '', durumMetni: '' };
  }

  /** Kayıtlı kontrol noktası (yoksa 0). */
  static kontrolNoktasi(bolum) {
    const k = oyun.kunye.hikayeNoktasi;
    if (!k || k.anahtar !== bolum?.anahtar) return 0;
    return bolum.adimlar?.[k.adim]?.kontrol ? k.adim : 0;
  }

  /**
   * Bölümü kurar ama yürütmez. Doğuş/uyanış ekranının ARKASINDA
   * çağrılır ki saat ve hava oyuncu gözünü açmadan yerine otursun.
   */
  hazirla(bolum, devam = false) {
    this.bolum = bolum;
    this.aktif = false;
    this.adim = null;
    this.baslangic = devam ? Senaryo.kontrolNoktasi(bolum) : 0;
    this._tim = [];
    this._timAdet = 0;
    this._saatKalan = 0;
    this.gecen = 0;
    /* Atlanan adımların kalıcı etkileri: son saat/hava, tim. */
    for (let i = 0; i < Math.max(1, this.baslangic); i++) {
      const a = bolum.adimlar[i];
      if (a.tip === 'zaman') this._zamanUygula(a, true);
      if (a.tip === 'tim' && i < this.baslangic) this._timAdet = a.adet;
    }
    const d = this.cephe.dalgalar;
    d.takvim = this.gorunum;
    d.dalga = bolum.zorluk ?? 1;
    d.plan = d.dalgaPlani(d.dalga);
    d.dalgaDurumu = 'bekleme';
    d.dogacakKalan = 0; d.dalgaToplam = 0;
    d.oldurulen = 0; d.sizan = 0;
    this.gorunum.baslik = `${this.baslangic + 1} / ${bolum.adimlar.length}`;
    this.gorunum.durumMetni = '';
    this.cephe.hud.gorevKipi?.('Aşama');
  }

  basla() {
    this.aktif = true;
    this._sonMermi = oyun.oturum.atilanMermi;
    if (this._timAdet) this._timKur(this._timAdet);
    this._adimaGec(this.baslangic);
    if (this.baslangic > 0) {
      this.cephe.hud.bildirim('KONTROL NOKTASI', 'Kaldığın yerden sürüyor', 'basari');
    }
  }

  durdur() {
    if (!this.bolum) return;
    this.aktif = false;
    for (const a of this._tim ?? []) this.cephe.birlik?.emriKaldir?.(a);
    this._tim = [];
    this.bolum = null;
    this.adim = null;
    this.cephe.dalgalar.takvim = this.cephe.takvim;
    this.cephe.hud.gorevKipi?.('Gün');
    this.cephe.hedefIsareti?.ayarla(null);
    if (this.cephe.harita) this.cephe.harita.gorevNoktasi = null;
  }

  /* ------------------------------------------------------------
     Adım geçişleri
     ------------------------------------------------------------ */
  _adimaGec(no) {
    this.no = no;
    const a = this.adim = this.bolum.adimlar[no] ?? null;
    if (!a) { this._bitti(); return; }
    this.sure = 0;
    this.bekleyen = [];
    this.dusmanlar = [];
    this._sonOlum = 0;
    this._disarida = 0;
    if (a.kontrol && no > 0) {
      oyun.kunye.hikayeNoktasi = { anahtar: this.bolum.anahtar, adim: no };
      oyun.kaydet();
    }
    this.gorunum.baslik = `${no + 1} / ${this.bolum.adimlar.length}`;
    if (a.baslik) {
      this.cephe.hud.gorevBasligi(a.baslik);
      this.gorunum.durumMetni = a.ipucu ?? '';
      if (a.tip !== 'saldiri') ses.arayuz('bildirim');
    }
    const kur = this['_' + a.tip + 'Kur'];
    if (kur) kur.call(this, a);
    else console.warn('[senaryo] bilinmeyen adım', a.tip);
  }

  _sonraki() { this._adimaGec(this.no + 1); }

  _bitti() {
    this.aktif = false;
    this._isaret(null);
    if (oyun.kunye.hikayeNoktasi) { oyun.kunye.hikayeNoktasi = null; oyun.kaydet(); }
    this.cephe._gorevBasarili();
  }

  guncelle(dt) {
    if (!this.aktif || !this.adim) return;
    this.sure += dt;
    this.gecen += dt;
    this._saatIlerlet(dt);
    this._sesDuyur();
    this['_' + this.adim.tip + 'Isle']?.(this.adim, dt);
  }

  /* ------------------------------------------------------------
     Basit adımlar
     ------------------------------------------------------------ */
  _konusKur(a) {
    const metin = a.metin;
    this._konusSure = a.sure ?? kistir(1.7 + metin.length * 0.05, 2.8, 8);
    ses.telsiz?.(true);
    setTimeout(() => ses.telsiz?.(false), 260);
    this.cephe.hud.generalMesaji(metin, {
      sure: this._konusSure * 1000,
      baslik: a.kim ?? 'KOMUTAN',
      alt: (a.kanal ?? 'TELSİZ') + ' · ' + this.cephe.dunya.zaman.saatMetni
    });
  }
  _konusIsle() {
    /* `ardindan`: söz sürerken sıradaki adım çoktan başlasın. */
    if (this.sure >= (this.adim.ardindan ? 0.8 : this._konusSure)) this._sonraki();
  }

  _zamanUygula(a, aninda = false) {
    const z = this.cephe.dunya.zaman;
    if (a.hava) z.havaAyarla(a.hava, aninda);
    if (a.saat !== undefined) z.saatiAyarla(a.saat);
  }
  _zamanKur(a) {
    /* Bölüm açılışında hazirla() zaten uyguladı; ortada ise
       yalnız hava yumuşak geçer, saat ileri alınır. */
    if (this.no > 0) {
      if (a.hava) this.cephe.dunya.zaman.havaAyarla(a.hava);
      if (a.saat !== undefined) {
        const s = this.cephe.dunya.zaman.saat;
        this._saatKalan = ((a.saat - s) % 24 + 24) % 24;
        this._saatHiz = this._saatKalan / 7;
      }
    }
    this._sonraki();
  }

  /** Gökyüzü sıçramasın: saat yedi saniyede yeni yerine kayar. */
  _saatIlerlet(dt) {
    if (!(this._saatKalan > 0)) return;
    const k = Math.min(this._saatKalan, this._saatHiz * dt);
    this._saatKalan -= k;
    const z = this.cephe.dunya.zaman;
    z.saatiAyarla(z.saat + k);
  }

  _bekleKur() { }
  _bekleIsle(a) { if (this.sure >= a.sure) this._sonraki(); }

  _ikmalKur() {
    const c = this.cephe;
    c.tecizhat.cephaneyiTamamla();
    c.oyuncu.canVer(60);
    c.hud.bildirim('İKMAL TAMAM', 'Cephane dolu · yaraların sarıldı', 'basari');
    this._sonraki();
  }

  _timKur(aVeyaAdet) {
    const adet = typeof aVeyaAdet === 'number' ? aVeyaAdet : aVeyaAdet.adet;
    const b = this.cephe.birlik, o = this.cephe.oyuncu.konum;
    const aday = (b?.askerler ?? [])
      .filter((x) => x.canli && x.durumKodu === 'gorevde')
      .sort((p, q) => p.konum.distanceToSquared(o) - q.konum.distanceToSquared(o))
      .slice(0, adet);
    this._tim = aday.filter((x) => b.emirVer(x, 'koruma'));
    if (this._tim.length) {
      this.cephe.hud.bildirim('TİM HAZIR',
        this._tim.map((x) => x.ad).join(' · '), 'basari', 3600);
    }
    if (typeof aVeyaAdet !== 'number') this._sonraki();
  }

  /* ------------------------------------------------------------
     git
     ------------------------------------------------------------ */
  _gitKur(a) { this._isaret(a.nokta, a.isaret ?? 'VARIŞ'); }
  _gitIsle(a) {
    const o = this.cephe.oyuncu.konum;
    const m = Math.hypot(o.x - a.nokta[0], o.z - a.nokta[1]);
    if (m < (a.yaricap ?? 5)) { this._isaret(null); ses.arayuz('sec'); this._sonraki(); }
  }

  /* ------------------------------------------------------------
     temizle — düşman nöbette, oyuncuyu fark edene kadar habersiz
     ------------------------------------------------------------ */
  _temizleKur(a) {
    this._toplamKur(a.gruplar);
    for (const g of a.gruplar) {
      for (let i = 0; i < g.adet; i++) {
        const p = this._bosNokta(g.yer[0], g.yer[1], g.yay ?? 6);
        this.dusmanlar.push(this.cephe.dalgalar.dogurTur(g.tur, p, {
          nobet: true, gorus: a.gorus ?? 34
        }));
      }
    }
  }
  _temizleIsle(a) {
    if (this._hepsiOldu()) { this._isaret(null); this._sonraki(); return; }
    this._enYakiniIsaretle(a.isaret ?? 'HEDEF');
  }

  /* ------------------------------------------------------------
     saldiri — sınırdan baskın
     ------------------------------------------------------------ */
  _saldiriKur(a) {
    this._toplamKur(a.gruplar);
    this._sirala(a.gruplar);
    this._isaret(a.nokta ?? null, 'MEVZİ');
    const c = this.cephe;
    c.dunya.alarmAyarla(true);
    const n = this.bekleyen.length;
    c.hud.dalgaDuyurusu(0, `${n} HEDEF`, a.ust ?? this.bolum.ad.split('—')[1]?.trim() ?? '');
    ses.yogunlukAyarla(0.7);
    c._sirenCal(1);
  }
  _saldiriIsle(a, dt) {
    this._siradakiler();
    if (!this.bekleyen.length && this._hepsiOldu()) {
      this._baskinBitti(a.sonSoz);
      this._sonraki();
      return;
    }
    this._sonKalanlar(dt);
  }

  /* ------------------------------------------------------------
     savun — süre yalnızca mevzideyken işler
     ------------------------------------------------------------ */
  _savunKur(a) {
    this._toplamKur(a.gruplar);
    this._sirala(a.gruplar);
    this._isaret(a.nokta, 'MEVZİ');
    this._savunKalan = a.sure;
    this._sonSaniye = -1;
    this.cephe.dunya.alarmAyarla(true);
    ses.yogunlukAyarla(0.7);
    this.cephe._sirenCal(1);
  }
  _savunIsle(a, dt) {
    this._siradakiler();
    const o = this.cephe.oyuncu.konum;
    const icerde = Math.hypot(o.x - a.nokta[0], o.z - a.nokta[1]) < a.yaricap;
    if (this._savunKalan > 0) {
      if (icerde) {
        this._savunKalan -= dt;
        this._disarida = 0;
        this._isaret(null);
      } else {
        this._isaret(a.nokta, 'MEVZİYE DÖN');
        this._disarida += dt;
        if (this._disarida > 9) {
          this._disarida = 0;
          this.cephe.hud.bildirim('MEVZİDEN UZAKLAŞTIN',
            'Süre ancak mevzideyken işler', 'uyari', 3200, 'mevzi');
        }
      }
      const sn = Math.max(0, Math.ceil(this._savunKalan));
      if (sn !== this._sonSaniye) {
        this._sonSaniye = sn;
        this.cephe.hud.gorevBasligi(sn > 0 ? `${a.baslik} · ${sn} SN` : 'KALANLARI TEMİZLE');
      }
      return;
    }
    this.bekleyen.length = 0;
    this.cephe.dalgalar.dogacakKalan = 0;
    if (this._hepsiOldu()) {
      this._baskinBitti(a.sonSoz);
      this._sonraki();
      return;
    }
    this._enYakiniIsaretle('KALAN');
  }

  /* ------------------------------------------------------------
     Ortak yardımcılar
     ------------------------------------------------------------ */
  _toplamKur(gruplar) {
    let n = 0;
    for (const g of gruplar) n += g.adet;
    const d = this.cephe.dalgalar;
    d.dalgaToplam = n;
    d.dogacakKalan = 0;
  }

  /** Grupları doğuş sırasına açar: {t, tur, yer}. */
  _sirala(gruplar) {
    this.bekleyen = [];
    for (const g of gruplar) {
      const ara = g.ara ?? 2.2;
      for (let i = 0; i < g.adet; i++) {
        this.bekleyen.push({
          t: (g.t ?? 0) + i * ara * rastgele(0.75, 1.25), tur: g.tur, x: g.x
        });
      }
    }
    this.bekleyen.sort((p, q) => p.t - q.t);
    this.cephe.dalgalar.dogacakKalan = this.bekleyen.length;
  }

  _siradakiler() {
    const d = this.cephe.dalgalar;
    while (this.bekleyen.length && this.bekleyen[0].t <= this.sure
      && d.aktifSayi < d.aktifSinir) {
      const b = this.bekleyen.shift();
      const p = this._v;
      this.cephe.dunya.dogmaNoktasi(p);
      /* Kol belirli bir gedikten gelecekse o hizada doğar. */
      if (b.x !== undefined) {
        p.x = b.x + rastgele(-9, 9);
        p.y = this.cephe.dunya.yukseklik(p.x, p.z);
      }
      this.dusmanlar.push(d.dogurTur(b.tur, p));
      d.dogacakKalan = this.bekleyen.length;
    }
  }

  _hepsiOldu() {
    for (const e of this.dusmanlar) if (e.canli) return false;
    return true;
  }

  _baskinBitti(soz) {
    this._isaret(null);
    this.cephe.dunya.alarmAyarla(false);
    ses.yogunlukAyarla(0.2);
    this.cephe.hud.bildirim('BASKIN PÜSKÜRTÜLDÜ', soz ?? 'Mevzini toparla', 'basari');
  }

  _enYakiniIsaretle(etiket) {
    const o = this.cephe.oyuncu.konum;
    let en = null, m = Infinity;
    for (const e of this.dusmanlar) {
      if (!e.canli) continue;
      const k = e.konum.distanceToSquared(o);
      if (k < m) { m = k; en = e; }
    }
    if (en) this._isaret([en.konum.x, en.konum.z], etiket, 'dusman', en.konum.y);
  }

  /** Doğacak kimse kalmadı ve üç kişi kaldıysa yerlerini göster. */
  _sonKalanlar(dt) {
    if (this.bekleyen.length) return;
    let n = 0;
    for (const e of this.dusmanlar) if (e.canli) n++;
    this._sonOlum = n === this._sonN ? this._sonOlum + dt : 0;
    this._sonN = n;
    if (n <= 3 && this._sonOlum > 6) this._enYakiniIsaretle('KALAN');
  }

  _isaret(nokta, etiket = '', tur = 'gorev', y = null) {
    const c = this.cephe;
    if (!nokta) {
      c.hedefIsareti?.ayarla(null);
      if (c.harita) c.harita.gorevNoktasi = null;
      return;
    }
    const v = this._v.set(nokta[0], y ?? c.dunya.yukseklik(nokta[0], nokta[1]), nokta[1]);
    c.hedefIsareti?.ayarla(v, etiket, tur);
    if (c.harita) c.harita.gorevNoktasi = { x: nokta[0], z: nokta[1], tur };
  }

  /** Duvarın, çukurun içine doğurma: çevrede açık nokta ara. */
  _bosNokta(x, z, yay) {
    const d = this.cephe.dunya, v = new THREE.Vector3();
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (yay + i * 0.4);
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      const y = d.yukseklik(px, pz);
      v.set(px, y, pz);
      if (Math.abs(d.zemin(px, y, pz) - y) > 0.5) continue;
      d.carpismaCoz(v, 0.6, 1.9, 0);
      if (Math.hypot(v.x - px, v.z - pz) < 0.05) return v;
    }
    return v;
  }

  /**
   * Susturucusuz atış nöbettekileri ayağa kaldırır; ses bastırıcı
   * ya da bıçak kullanan oyuncu gruptan gruba sessiz geçebilir.
   */
  _sesDuyur() {
    const n = oyun.oturum.atilanMermi;
    const atildi = n !== this._sonMermi;
    this._sonMermi = n;
    let alarmli = null;
    if (atildi) {
      const s = this.cephe.tecizhat.aktif;
      const sessiz = s && (oyun.kunye.takili?.[s.anahtar] ?? []).includes?.('susturucu');
      const yay = sessiz ? 9 : 55;
      const o = this.cephe.oyuncu.konum;
      for (const e of this.dusmanlar ?? []) {
        if (e.canli && e.nobet && e.konum.distanceTo(o) < yay) e.alarmVer();
      }
    }
    /* Uyanan biri yakınındaki arkadaşlarını da uyandırır. */
    for (const e of this.dusmanlar ?? []) if (e.canli && e.yeniAlarm) { alarmli = e; break; }
    if (!alarmli) return;
    alarmli.yeniAlarm = false;
    for (const e of this.dusmanlar) {
      if (e.canli && e.nobet && e.konum.distanceTo(alarmli.konum) < 17) e.alarmVer();
    }
  }
}

/** Geliştirme denetimi: bölüm verisindeki yazım hataları sessiz kalmasın. */
export function senaryoyuDenetle(bolum) {
  const hata = [];
  (bolum.adimlar ?? []).forEach((a, i) => {
    if (typeof Senaryo.prototype['_' + a.tip + 'Kur'] !== 'function') hata.push(`${bolum.anahtar}#${i}: ${a.tip}`);
    for (const g of a.gruplar ?? []) if (!DUSMAN_TURLERI[g.tur]) hata.push(`${bolum.anahtar}#${i}: tür ${g.tur}`);
  });
  return hata;
}

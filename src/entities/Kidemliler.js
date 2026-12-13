/* ============================================================
   Kidemliler.js — KIDEMLİ ASTSUBAYLAR

   Hat kötü gitmeye başlarsa (kayıp veriyorsan, düşman sızıyorsa,
   yanlış emirler yayınlıyorsan) kıdemli bir astsubay yanına
   gelir ve yüzüne söyler. Konuşma gerçek bir seçim sunar:

     · Haklı çıkarsın, emri düzeltirsin  → birliğin morali döner
     · Dinler, geçiştirirsin             → bir şey değişmez
     · Üstüne gidersin, aşağılarsın      → KIN birikir

   Kin yeterince birikirse birlik komutayı tanımaz: "kaza"
   süsü verilmiş bir olayla seni hattan indirirler. Bu, oyunun
   kaybedilebilecek senaryolarından biridir — ve tamamen senin
   ağzından çıkanlara bağlıdır.
   ============================================================ */

import { rastgele, rastgeleSec, kistir } from '../core/Utils.js';

/** Kıdemli profilleri: her birinin üslubu farklı. */
export const KIDEMLI_PROFILLERI = [
  {
    anahtar: 'sert', ad: 'SERT',
    acilis: [
      'Komutanım, müsaade edin açık konuşayım. Böyle giderse bu hattı kaybederiz.',
      'Siz oradan emir veriyorsunuz, burada adamlarım düşüyor. Bu iş böyle olmaz.'
    ],
    israr: [
      'Ben yirmi senedir bu hudutta duruyorum. Siz daha mürekkebi kurumadan geldiniz.',
      'Emirlerinizi uyguladık, sonucu ortada. Bir de beni dinleyin.'
    ]
  },
  {
    anahtar: 'olcülü', ad: 'ÖLÇÜLÜ',
    acilis: [
      'Komutanım, bir şey arz edebilir miyim? Hat beklediğimiz gibi gitmiyor.',
      'Müsaadenizle: adamları açıkta bıraktık, kayıplarımız artıyor.'
    ],
    israr: [
      'Ben sadece birliği düşünüyorum komutanım, başka bir niyetim yok.',
      'Tecrübem konuşuyor, karşı gelmiyorum.'
    ]
  },
  {
    anahtar: 'yorgun', ad: 'YORGUN',
    acilis: [
      'Komutanım... Bugün üç kişiyi sedyeyle geri taşıdık. Üçü de benim bölüğümdendi.',
      'Kaç senedir buradayım, böylesini görmedim. Bir düşünün diyorum.'
    ],
    israr: [
      'Ben kimseyi suçlamıyorum. Sadece bir daha olmasın istiyorum.',
      'Siz bilirsiniz komutanım. Ben söyleyeceğimi söyledim.'
    ]
  }
];

/** Oyuncunun verebileceği cevaplar ve sonuçları. */
const CEVAPLAR = [
  {
    metin: 'Haklısın. Emri değiştiriyorum, birliği sipere çekiyorum.',
    tur: 'kabul', kin: -2, moral: +2,
    karsilik: [
      'Sağ olun komutanım. Adamlara haber veriyorum.',
      'Emredersiniz. Bunu duymak iyi geldi.'
    ]
  },
  {
    metin: 'Anlattıklarını dinledim. Değerlendireceğim.',
    tur: 'notr', kin: 0, moral: 0,
    karsilik: [
      'Peki komutanım. Değerlendirin.',
      'Anladım. Müsaadenizle.'
    ]
  },
  {
    metin: 'Burada emri ben veririm. Sen işine bak.',
    tur: 'sert', kin: +2, moral: -2,
    karsilik: [
      'Emredersiniz. (Dişlerini sıkıyor.)',
      'Baş üstüne komutanım. Nasıl isterseniz.'
    ]
  },
  {
    metin: 'Yirmi sene durmuşsun da ne olmuş? Korkaklığına kılıf arama.',
    tur: 'asagilama', kin: +4, moral: -4,
    karsilik: [
      '...Peki komutanım. (Arkasını dönüp gidiyor.)',
      'Bunu duymamış olayım. (Sesi titriyor.)'
    ]
  }
];

const KIN_ESIGI = 10;

export class Kidemliler {
  constructor(cephe) {
    this.cephe = cephe;
    this.kin = 0;
    this.moral = 0;
    this.sonUyari = -999;
    this.uyariSayisi = 0;
    this.suikastKuruldu = false;
    this.bekleyen = null;        // yaklaşmakta olan kıdemli
  }

  get tehlikeliMi() { return this.kin >= KIN_ESIGI; }

  /** Birlik moralinin savaşa etkisi (0.8 .. 1.2). */
  get moralCarpani() { return kistir(1 + this.moral * 0.03, 0.78, 1.22); }

  /**
   * Uzak savunmadan gelen güç dengesi raporu.
   * Kötü gidiş birikince kıdemli yanına gelir.
   */
  durumBildir(denge) {
    if (denge >= 0.75) return;
    const simdi = performance.now() / 1000;
    if (simdi - this.sonUyari < 75) return;     // üst üste gelmesin
    this.sonUyari = simdi;
    this._kidemliCagir(denge);
  }

  /** Kayıp verildiğinde de tetiklenir. */
  kayipBildir(toplamKayip) {
    if (toplamKayip < 2) return;
    const simdi = performance.now() / 1000;
    if (simdi - this.sonUyari < 90) return;
    this.sonUyari = simdi;
    this._kidemliCagir(0.6);
  }

  _kidemliCagir(denge) {
    const c = this.cephe;
    const birlik = c.birlik;
    if (!birlik || c.diyalog?.aktif) return;
    /* Konuşacak kıdemli: rütbesi en yüksek, sahadaki, sağlam asker */
    const adaylar = birlik.askerler.filter((a) => a.sahadaMi && a.canli && !a.yarali);
    if (!adaylar.length) return;
    const kidemli = adaylar.sort(
      (x, y) => (y.kimlik?.rutbe?.sira ?? 0) - (x.kimlik?.rutbe?.sira ?? 0))[0];

    this.uyariSayisi++;
    kidemli.profil = kidemli.profil
      ?? rastgeleSec(KIDEMLI_PROFILLERI);
    this.bekleyen = kidemli;

    /* Asker oyuncunun yanına koşar; vardığında konuşma başlar. */
    birlik.yaninaCagir?.(kidemli, c.oyuncu.konum);
    c.hud?.bildirim('KIDEMLİ GELİYOR',
      `${kidemli.tamAd ?? kidemli.ad} seninle konuşmak istiyor`,
      'uyari', 4200, 'kidemli');
  }

  /** Her karede: yanımıza gelen kıdemliyi karşıla. */
  guncelle(dt) {
    const c = this.cephe;
    if (!this.bekleyen || c.diyalog?.aktif) return;
    const a = this.bekleyen;
    if (!a.canli || a.yarali) { this.bekleyen = null; return; }
    if (a.konum.distanceTo(c.oyuncu.konum) > 3.2) return;
    this.bekleyen = null;
    this._konus(a);
  }

  /* ------------------------------------------------------------
     Konuşma
     ------------------------------------------------------------ */
  async _konus(asker) {
    const c = this.cephe;
    if (!c.diyalog || c.diyalog.aktif) return;
    const profil = asker.profil ?? KIDEMLI_PROFILLERI[0];

    c.girdi.kilidiBirak();
    c.diyalog.ac({ yer: 'HAT · ' + (c.takvim?.baslik ?? ''), portre: 'yok' });
    try {
      await c.diyalog.konus(asker.tamAd ?? asker.ad,
        rastgeleSec(profil.acilis), { avatar: 'asker' });

      const secim = await c.diyalog.cevapSor(
        CEVAPLAR.map((x, i) => ({ metin: x.metin, deger: i, onemli: i === 0 })));
      const cevap = CEVAPLAR[secim] ?? CEVAPLAR[1];

      this.kin = Math.max(0, this.kin + cevap.kin);
      this.moral += cevap.moral;

      await c.diyalog.konus(asker.tamAd ?? asker.ad,
        rastgeleSec(cevap.karsilik), { avatar: 'asker' });

      /* Sert cevaplarda kıdemli ısrar eder: ikinci bir fırsat. */
      if (cevap.tur === 'asagilama' && Math.random() < 0.7) {
        await c.diyalog.konus(asker.tamAd ?? asker.ad,
          rastgeleSec(profil.israr), { avatar: 'asker' });
      }
    } catch { /* atlandı */ }
    c.diyalog.kapat();
    if (c.aktif && !c.bitti) c.girdi.kilitle();

    /* Sonuç bildirimi */
    if (this.kin >= KIN_ESIGI && !this.suikastKuruldu) {
      this._kiniBildir();
    } else if (this.kin >= KIN_ESIGI - 4) {
      c.hud?.bildirim('BİRLİK HUZURSUZ',
        'Askerler arasında homurtu var', 'uyari', 4600, 'kin');
    } else if (this.moral > 0) {
      c.hud?.bildirim('BİRLİK TOPARLANDI',
        'Emir zinciri güven veriyor', 'basari', 3600, 'kin');
    }
  }

  _kiniBildir() {
    this.suikastKuruldu = true;
    this.suikastSayaci = rastgele(50, 140);
    this.cephe.hud?.bildirim('EMİR ZİNCİRİ KIRILDI',
      'Birlik artık seni dinlemiyor. Arkanı kolla.', 'tehlike', 7000, 'kin');
  }

  /**
   * Kin eşiği aşıldıysa, bir süre sonra "kaza" düzenlenir.
   * @returns {object|null} gerçekleşen olay
   */
  suikastiIsle(dt) {
    if (!this.suikastKuruldu || this.suikastSayaci === undefined) return null;
    this.suikastSayaci -= dt;
    if (this.suikastSayaci > 0) return null;
    this.suikastSayaci = undefined;
    return this._suikast();
  }

  _suikast() {
    const c = this.cephe;
    const birlik = c.birlik;
    const sahada = birlik?.askerler?.filter((a) => a.sahadaMi && a.canli) ?? [];
    if (!sahada.length) return null;
    /* En kinli kıdemli: oyuncuya en yakın olanı seçilir. */
    const fail = sahada.sort(
      (x, y) => x.konum.distanceTo(c.oyuncu.konum) - y.konum.distanceTo(c.oyuncu.konum))[0];

    const tur = rastgeleSec(['arkadan', 'elBombasi', 'terkEtme']);
    const c2 = this.cephe;

    if (tur === 'terkEtme') {
      /* Birliğin bir kısmı mevziyi bırakıp sığınağa çekilir:
         hat zayıflar, sızma ihtimali artar. Ölüm yok, ceza var. */
      let sayi = 0;
      for (const a of sahada) {
        if (Math.random() < 0.5) { birlik.emirVer(a, 'siginak'); sayi++; }
      }
      c2.hud?.bildirim('MEVZİ TERK EDİLDİ',
        `${sayi} asker emri dinlemeyip sığınağa çekildi`, 'tehlike', 6000, 'suikast');
      this.kin = Math.max(0, this.kin - 4);
      this.suikastSayaci = rastgele(90, 180);     // tehdit sürüyor
      return { tur, fail, sayi };
    }

    if (tur === 'elBombasi') {
      /* "Mevzide kaza": yanına bir el bombası düşer. */
      c2.hud?.bildirim('MEVZİDE PATLAMA',
        'Ayağının dibine bir şey düştü!', 'tehlike', 5000, 'suikast');
      c2.oyuncu.hasarAl(150, null, 'patlama');
      this.suikastKuruldu = false;
      this.kin = 0;
      return { tur, fail };
    }

    /* arkadan: yakın mesafeden isabetli atış */
    c2.hud?.bildirim('ARKADAN ATEŞ', 'Kendi hattından vuruldun!',
      'tehlike', 5000, 'suikast');
    c2.oyuncu.hasarAl(130, null, 'mermi');
    this.suikastKuruldu = false;
    this.kin = 0;
    return { tur, fail };
  }

  durumuVer() {
    return {
      kin: this.kin, moral: this.moral,
      uyariSayisi: this.uyariSayisi, suikast: this.suikastKuruldu
    };
  }

  durumuYukle(d) {
    if (!d) return;
    this.kin = d.kin ?? 0;
    this.moral = d.moral ?? 0;
    this.uyariSayisi = d.uyariSayisi ?? 0;
    this.suikastKuruldu = !!d.suikast;
    if (this.suikastKuruldu) this.suikastSayaci = rastgele(60, 160);
  }
}

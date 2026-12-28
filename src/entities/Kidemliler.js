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
import { PROFILLER, CEVAP_SOZ } from '../diyalog/Kidemli.js';
import { Sohbet, degisik } from '../diyalog/Sohbet.js';
import { askerKisisi } from '../diyalog/Asker.js';

/** Kıdemli profilleri: sözleri src/diyalog/Kidemli.js içinde. */
export const KIDEMLI_PROFILLERI = PROFILLER;

/** Oyuncunun verebileceği cevaplar ve sonuçları. */
const CEVAPLAR = [
  { tur: 'kabul', kin: -2, moral: +2 },
  { tur: 'notr', kin: 0, moral: 0 },
  { tur: 'sert', kin: +2, moral: -2 },
  { tur: 'asagilama', kin: +4, moral: -4 }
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
    this._kidemliCagir(0.6, 'kayip');
  }

  _kidemliCagir(denge, sebep = 'denge') {
    const c = this.cephe;
    const birlik = c.birlik;
    if (!birlik || c.diyalog?.aktif) return;
    /* Çatışmada kimse soru sormaz: söyleyeceğini sonraya saklar. */
    if (c.savasta) { this.sonra = [denge, sebep]; return; }
    /* Konuşacak kıdemli: rütbesi en yüksek, sahadaki, sağlam asker */
    const adaylar = birlik.askerler.filter((a) => a.sahadaMi && a.canli && !a.yarali);
    if (!adaylar.length) return;
    const kidemli = adaylar.sort(
      (x, y) => (y.kimlik?.rutbe?.sira ?? 0) - (x.kimlik?.rutbe?.sira ?? 0))[0];

    this.uyariSayisi++;
    kidemli.profil = kidemli.profil
      ?? rastgeleSec(KIDEMLI_PROFILLERI);
    this.bekleyen = kidemli;
    this.sebep = sebep;

    /* Asker oyuncunun yanına koşar; vardığında konuşma başlar. */
    birlik.yaninaCagir?.(kidemli, c.oyuncu.konum);
    c.hud?.bildirim('KIDEMLİ GELİYOR',
      `${kidemli.tamAd ?? kidemli.ad} seninle konuşmak istiyor`,
      'uyari', 4200, 'kidemli');
  }

  /** Her karede: yanımıza gelen kıdemliyi karşıla. */
  guncelle(dt) {
    const c = this.cephe;
    if (this.sonra && !this.bekleyen && !c.savasta) { const [d, s] = this.sonra; this.sonra = null; this._kidemliCagir(d, s); }
    if (!this.bekleyen || c.diyalog?.aktif) return;
    if (c.savasta) { this.sonra ??= [0.6, this.sebep]; this.bekleyen = null; return; }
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
    c._sohbetBasla?.(asker);
    c.diyalog.ac({ yer: 'HAT · ' + (c.takvim?.baslik ?? ''), portre: 'yuz' });
    const kisi = { ...askerKisisi(asker), perde: profil.perde };
    const g = new Sohbet(c.diyalog, kisi, c._sohbetBaglami?.() ?? {}, (e) => c._sohbetEtkisi?.(e));
    const L = profil[this.sebep] ?? profil.denge, n = kisi.k + profil.anahtar;
    const soyle = async (x) => { if ((await g.oyna(x)) === 'bitir') throw new Error('atlandı'); };
    try {
      /* Eylem satırı taşıyan açılışlar bir bütündür; diğerlerinden biri seçilir. */
      await soyle(L.some((x) => x.startsWith('* ')) ? L : degisik(n + this.sebep, L));
      let duydu = false, cevap = null;
      while (!cevap) {
        const secim = await c.diyalog.cevapSor([
          ...CEVAPLAR.map((x, i) => ({ metin: degisik(n + x.tur, CEVAP_SOZ[x.tur]), deger: i, onemli: i === 0 })),
          ...(duydu ? [] : [{ metin: 'Peki sen ne diyorsun, ne yapalım?', deger: 'oneri' }])
        ]);
        if (secim === 'oneri') { duydu = true; await soyle(degisik(n + 'oneri', profil.oneri)); continue; }
        cevap = CEVAPLAR[secim] ?? CEVAPLAR[1];
      }
      if (c.diyalog._atlandi) cevap = CEVAPLAR[1];

      this.kin = Math.max(0, this.kin + cevap.kin - (duydu && cevap.tur === 'kabul' ? 1 : 0));
      this.moral += cevap.moral;
      await soyle(profil[cevap.tur]);

      /* Sert cevaplarda kıdemli ısrar eder: geri adım atma fırsatı. */
      if (cevap.kin > 0 && Math.random() < 0.7) {
        await soyle(degisik(n + 'israr', profil.israr));
        const geri = await c.diyalog.cevapSor([
          { metin: 'Tamam, haklısın. Kusura bakma, sinirlendim.', deger: true, onemli: true },
          { metin: 'Bitti dedim, çıkabilirsin.', deger: false }
        ]);
        if (geri && !c.diyalog._atlandi) {
          this.kin = Math.max(0, this.kin - cevap.kin); this.moral -= cevap.moral;
          await soyle(['* Omuzları biraz iniyor.', 'Estağfurullah komutanım. Sağ olun.']);
        }
      }
    } catch { /* atlandı */ }
    c.diyalog.kapat();
    c._sohbetBitir?.(asker);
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

  /** "Kaza" canını yakar ama öldürmez: nereden geldiğini görür, tepki verirsin. */
  _kaza(fail, tur) { const o = this.cephe.oyuncu, z = Math.max(0, o.zirh ?? 0), n = Math.min(60, o.can * 0.6); o.zirh = 0; o.hasarAl(n, fail.konum.clone(), tur); o.zirh = z * 0.5; }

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
      this._kaza(fail, 'patlama');
      this.suikastKuruldu = false;
      this.kin = 0;
      return { tur, fail };
    }

    /* arkadan: yakın mesafeden isabetli atış */
    c2.hud?.bildirim('ARKADAN ATEŞ', 'Kendi hattından vuruldun!',
      'tehlike', 5000, 'suikast');
    this._kaza(fail, 'mermi');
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

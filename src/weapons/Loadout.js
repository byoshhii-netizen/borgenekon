/* ============================================================
   BORGENEKON — envanter / teçhizat
   Beş hazır yuva (1–5) + sınırsız ÇANTA.
   Yuvalar türe bağlı değildir: çantadan ne sürüklenirse o yuvaya
   girer, oradaki çantaya döner. Yeni alınan şey önce kendi alışılmış
   yuvasına (tüfek 2, bıçak 3, tabanca 4, erzak 5), orası doluysa
   çantaya gider.

   Çantadaki silahın modeli kurulu değildir; yalnız mermisi tutulur
   ve kuşanıldığında kurulur. Böylece çanta ne kadar dolarsa dolsun
   oyuna yük olmaz.
   ============================================================ */

import { Silah } from './Weapon.js';
import { SILAHLAR } from './WeaponRegistry.js';
import { cantaTanim } from './CantaEsya.js';
import { silahiHesapla } from './WeaponRegistry.js';
import { oyun } from '../core/GameState.js';
import { ses } from '../core/Audio.js';

/* Tekerlek sırası: envanter yuvalarının sırası */
export const YUVA_SIRASI = [1, 2, 3, 4, 5];

/** Silah olmayan ama yuvaya konup ele alınan aletler. */
export const ALETLER = ['durbun', 'olcer'];
const eleGelir = (a) => !!SILAHLAR[a] || ALETLER.includes(a);
/** Yuvadaki alet: her yerde boş el gibi davranır; aletin kendisini Frontline._aletAl ele getirir. */
class Alet extends Silah {
  constructor(a, motor) { super('el', motor, {}); const t = cantaTanim(a); this.anahtar = this.alet = a; this.tanim = { ...this.tanim, ad: t.kisa ?? t.ad, tamAd: t.ad, aciklama: t.aciklama, ikon: a }; this.kok.visible = false; }
  cek() { super.cek(); this.kok.visible = false; }
  yenidenKus() { super.yenidenKus(); this.kok.visible = false; }
  tetikBasildi() {}
}

export class Tecizhat {
  constructor(motor, { birincil = 'm416', ikincil = 'glock19' } = {}) {
    this.motor = motor;
    this.yuvalar = new Map();
    this.aktifYuva = 2;
    this.gecisKilidi = 0;
    this.oncekiYuva = 2;

    /* Silaha TAKILI parçalar (sahip olunanların hepsi değil:
       atölyede yuva yuva seçilenler). */
    if (birincil) this.yuvaKur(2, birincil, oyun.takiliAl(birincil));
    this.yuvaKur(3, 'bicak');
    if (ikincil) this.yuvaKur(4, ikincil, oyun.takiliAl(ikincil));

    /* El bir eşya değildir: boş bir yuva seçilince eller gelir. */
    this.aktifYuva = this.yuvalar.has(2) ? 2 : 1; this.aktif = this.yuvalar.get(this.aktifYuva) ?? this.ciplak;
    this.aktif.cek();
    /** Çanta: {tur:'silah', anahtar, sarjordaki, yedek} | {tur:'esya', anahtar, adet} */
    this.canta = [];
    for (const a of oyun.kunye.sahipSilahlar) if (a !== 'el' && !this.nerede(a)) this.canta.push(this._yeniKayit(a));
  }

  /** Boş yuvada görünen çıplak eller (envanterde yer tutmaz). */
  get ciplak() { return (this._ciplak ??= new Silah('el', this.motor, { takviyeler: [] })); }

  /* ---------------- çanta ---------------- */
  _yeniKayit(a, adet = null) {
    const t = SILAHLAR[a]; if (t.tur === 'kullanilir') { const n = adet ?? 1, s = Math.min(t.sarjor, n); return { tur: 'silah', anahtar: a, sarjordaki: s, yedek: n - s }; }
    return { tur: 'silah', anahtar: a, sarjordaki: t.tur !== 'atesli' ? null : silahiHesapla(a, oyun.takiliAl(a)).sarjor, yedek: t.yedekSarjor ?? 0 };
  }
  _kaydaCevir(s) { if (s.alet) return { tur: 'esya', anahtar: s.alet, adet: 1 }; return { tur: 'silah', anahtar: s.anahtar, sarjordaki: Number.isFinite(s.sarjordaki) ? s.sarjordaki : null, yedek: s.yedek ?? 0 }; }
  _kayittanKur(no, k) {
    const s = this.yuvaKur(no, k.anahtar, oyun.takiliAl(k.anahtar)); if (!s) return null;
    if (!s.alet) { if (Number.isFinite(k.sarjordaki)) s.sarjordaki = Math.min(k.sarjordaki, s.tanim.sarjor); if (Number.isFinite(k.yedek)) s.yedek = k.yedek; } s.kaldir(); return s;
  }
  /** Eşya nerede: {no} yuvada, {i} çantada, yoksa null. */
  nerede(a) { for (const [no, s] of this.yuvalar) if (s.anahtar === a) return { no }; const i = this.canta?.findIndex((k) => k.anahtar === a) ?? -1; return i >= 0 ? { i } : null; }
  static adet(k) { return k.tur === 'esya' ? k.adet : (k.sarjordaki ?? 0) + (k.yedek ?? 0); }

  /**
   * Oyuncuya bir şey verir. Zaten varsa üstüne eklenir.
   * @returns {{no?:number, i?:number, ad:string, adet:number}} nereye gittiği
   */
  ver(a, { adet = null, kusan = false } = {}) {
    if (a === 'el') return { ad: '', adet: 0 }; const t = SILAHLAR[a];
    if (!t) { let k = this.canta.find((x) => x.anahtar === a); if (k) k.adet += adet ?? 1; else this.canta.push(k = { tur: 'esya', anahtar: a, adet: adet ?? 1 }); return { i: this.canta.indexOf(k), ad: cantaTanim(a)?.ad ?? a, adet: k.adet }; }
    /* paket: her biri ayrı durur, üst üste eklenmez */
    if (t.paket) { let y = null, n = adet ?? t.sarjor; for (; n > 0; n -= t.sarjor) { this.canta.push({ tur: 'silah', anahtar: a, sarjordaki: Math.min(n, t.sarjor), yedek: 0 }); y ??= { i: this.canta.length - 1 }; if (!this.yuvalar.has(t.yuva)) { this.yuvayaKoy(t.yuva, this.canta.length - 1); y = { no: t.yuva }; } } if (kusan) { if (!y.no) { this.yuvayaKoy(t.yuva, y.i); y = { no: t.yuva }; } this.gec(y.no, true); } return { ...y, ad: t.ad, adet: t.sarjor }; }
    let y = this.nerede(a); const sarf = t.tur === 'kullanilir';
    if (y && sarf && adet) { const k = y.no ? this.yuvalar.get(y.no) : this.canta[y.i], n = (k.sarjordaki ?? 0) + (k.yedek ?? 0) + adet; k.sarjordaki = Math.min(t.sarjor, n); k.yedek = n - k.sarjordaki; }
    if (!y) { this.canta.push(this._yeniKayit(a, adet)); y = { i: this.canta.length - 1 }; if (!this.yuvalar.has(t.yuva)) { this.yuvayaKoy(t.yuva, y.i); y = this.nerede(a); } }
    if (kusan) { if (!y.no) { this.yuvayaKoy(t.yuva, y.i); y = this.nerede(a); } this.gec(y.no, true); }
    const k = y.no ? this.yuvalar.get(y.no) : this.canta[y.i]; return { ...y, ad: t.ad, adet: (k.sarjordaki ?? 0) + (k.yedek ?? 0) };
  }

  /** Çantadaki i. eşyayı yuvaya koyar; yuvadaki aynı yere, çantaya döner. */
  yuvayaKoy(no, i) {
    const k = this.canta[i]; if (!k || !eleGelir(k.anahtar)) return false;
    const eski = this.yuvalar.get(no), elde = this.aktifYuva === no; if (eski) this.canta[i] = this._kaydaCevir(eski); else this.canta.splice(i, 1);
    const s = this._kayittanKur(no, k); if (elde && s) { if (this.aktif === this._ciplak) this.aktif.kaldir(); this.aktif = s; s.cek(); } return !!s;
  }
  /** Yuvadakini çantaya kaldırır. */
  cantayaKoy(no) {
    const s = this.yuvalar.get(no); if (!s) return false; this.canta.push(this._kaydaCevir(s)); const elde = this.aktifYuva === no; s.yikim(); this.yuvalar.delete(no);
    if (elde) this._bosEl(); return true;
  }
  /** İki yuvayı değiştirir (biri boş olabilir). */
  yuvaDegis(a, b) {
    if (a === b) return false; const x = this.yuvalar.get(a), y = this.yuvalar.get(b); if (y) this.yuvalar.set(a, y); else this.yuvalar.delete(a); if (x) this.yuvalar.set(b, x); else this.yuvalar.delete(b);
    if (this.aktifYuva === a) this.aktifYuva = b; else if (this.aktifYuva === b) this.aktifYuva = a; this._bosEl(); return true;
  }
  /** Çantadan çıkarıp bırakır (silah künyede kalır, cephanelikten yeniden kuşanılır). */
  birak(i) { return this.canta.splice(i, 1)[0] ?? null; }
  /** Seçili yuva boşaldı: eller gelir. */
  _bosEl() { if (!(this.aktifYuva >= 1)) this.aktifYuva = 1; const s = this.yuvalar.get(this.aktifYuva); if (this.aktif && this.aktif !== s) this.aktif.kaldir?.(); this.aktif = s ?? this.ciplak; this.aktif.cek(); }
  esyaAdet(a) { return this.canta.find((k) => k.anahtar === a)?.adet ?? 0; }
  esyaAl(a, n = 1) { const i = this.canta.findIndex((k) => k.anahtar === a); if (i < 0 || this.canta[i].adet < n) return false; if ((this.canta[i].adet -= n) <= 0) this.canta.splice(i, 1); return true; }

  cantaVerisi() { return this.canta.map((k) => ({ ...k })); }
  /** Kayıttan: yuvalar aynen, boş bırakılan yuva boş kalır. */
  kayittan(silahlar, canta, aktifYuva) {
    /* eski kayıtlardaki "el" eşyası atılır */ silahlar = Object.fromEntries(Object.entries(silahlar ?? {}).filter(([, v]) => v && v.anahtar !== 'el')); if (Array.isArray(canta)) canta = canta.filter((k) => k?.anahtar !== 'el');
    for (const no of [...this.yuvalar.keys()]) if (!silahlar[no] || !eleGelir(silahlar[no].anahtar)) { this.yuvalar.get(no).yikim(); this.yuvalar.delete(no); }
    for (const [n, v] of Object.entries(silahlar)) { const no = Number(n); if (!eleGelir(v.anahtar)) continue; if (this.yuvalar.get(no)?.anahtar !== v.anahtar) this._kayittanKur(no, v); else { const s = this.yuvalar.get(no); if (Number.isFinite(v.sarjordaki)) s.sarjordaki = v.sarjordaki; if (Number.isFinite(v.yedek)) s.yedek = v.yedek; } }
    this.canta = (Array.isArray(canta) ? canta : []).filter((k) => k && (k.tur === 'esya' ? cantaTanim(k.anahtar) : SILAHLAR[k.anahtar])).map((k) => ({ ...k }));
    /* eski kayıtta paketler tek kutuda yığılıydı: ayrılır */ for (const k of [...this.yuvalar.values(), ...this.canta]) { const t = SILAHLAR[k.anahtar]; if (!t?.paket || !(k.yedek > 0)) continue; let n = k.yedek; k.yedek = 0; for (; n > 0; n -= t.sarjor) this.canta.push({ tur: 'silah', anahtar: k.anahtar, sarjordaki: Math.min(n, t.sarjor), yedek: 0 }); }
    /* çantadan önceki kayıtlarda sahip olunan silahlar yalnız cephanelikteydi */
    if (!Array.isArray(canta)) for (const a of oyun.kunye.sahipSilahlar) if (a !== 'el' && !this.nerede(a) && SILAHLAR[a]) this.canta.push(this._yeniKayit(a));
    for (const s of this.yuvalar.values()) s.kaldir(); this._ciplak?.kaldir(); this.aktif = null; this.aktifYuva = YUVA_SIRASI.includes(aktifYuva) ? aktifYuva : this.doluYuvalar[0] ?? 1; this._bosEl();
  }

  yuvaKur(no, silahAnahtari, takviyeler = []) {
    if (!eleGelir(silahAnahtari)) return null;
    const eski = this.yuvalar.get(no);
    if (eski) { eski.yikim(); this.yuvalar.delete(no); }
    const s = SILAHLAR[silahAnahtari] ? new Silah(silahAnahtari, this.motor, { takviyeler }) : new Alet(silahAnahtari, this.motor);
    this.yuvalar.set(no, s);
    return s;
  }

  /**
   * Bir silahın takviyelerini anında değiştirir ve silahı
   * yeniden kurar. Atölyeden (Y) çağrılır.
   * @returns {Silah|null} yeni silah örneği
   */
  takviyeleriUygula(silahAnahtari, takviyeler) {
    let hedefYuva = null;
    for (const [no, s] of this.yuvalar) {
      if (s.anahtar === silahAnahtari) { hedefYuva = no; break; }
    }
    if (hedefYuva === null) return null;
    const eski = this.yuvalar.get(hedefYuva);
    /* Mermi durumu korunsun: parça takmak şarjörü doldurmasın. */
    const mermi = { sarjor: eski.sarjordaki, yedek: eski.yedek };
    const aktifti = this.aktif === eski;
    const yeni = this.yuvaKur(hedefYuva, silahAnahtari, takviyeler);
    if (!yeni) return null;
    yeni.sarjordaki = Math.min(mermi.sarjor, yeni.tanim.sarjor);
    yeni.yedek = mermi.yedek;
    if (aktifti) {
      this.aktif = yeni;
      this.aktifYuva = hedefYuva;
      yeni.cek();
    } else {
      yeni.kaldir();
    }
    return yeni;
  }

  /** Yuvayı boşalt. */
  yuvaBosalt(no) {
    const s = this.yuvalar.get(no);
    if (!s) return;
    s.yikim(); this.yuvalar.delete(no);
    if (this.aktifYuva === no) this._bosEl();
  }

  get doluYuvalar() {
    return YUVA_SIRASI.filter((n) => this.yuvalar.has(n));
  }

  /** Elindeki erzak yuvasının tuşuna yeniden basmak, çantadaki
      sıradaki erzağı (çay, sargı, sigara…) aynı yuvaya getirir. */
  sarfDongusu() {
    const no = this.aktifYuva; if (this.yuvalar.get(no)?.tanim.tur !== 'kullanilir') return false;
    /* biten paketin yerine önce aynısı gelir */ const s0 = this.yuvalar.get(no), bitik = (s0.sarjordaki ?? 0) + (s0.yedek ?? 0) <= 0; let i = bitik ? this.canta.findIndex((k) => k.anahtar === s0.anahtar) : -1; if (i < 0) i = this.canta.findIndex((k) => SILAHLAR[k.anahtar]?.tur === 'kullanilir'); if (i < 0) return false;
    const k = this.canta.splice(i, 1)[0]; this.canta.push(this._kaydaCevir(this.yuvalar.get(no))); this._kayittanKur(no, k); return this.gec(no, true);
  }

  /** Belirli yuvaya geç. */
  gec(no, zorla = false) {
    if (!YUVA_SIRASI.includes(no)) return false; const bos = !this.yuvalar.has(no); if (bos && no === this.aktifYuva) return false;
    if (no === this.aktifYuva && !zorla && this.gecisKilidi <= 0) {
      return this.sarfDongusu();
    }
    if (no === this.aktifYuva && !zorla) return false;
    if (this.gecisKilidi > 0 && !zorla) return false;

    this.oncekiYuva = this.aktifYuva;
    this.aktif?.kaldir();
    this.aktifYuva = no;
    this.aktif = this.yuvalar.get(no) ?? this.ciplak;
    this.aktif.cek();
    this.gecisKilidi = 0.25;
    ses.arayuz('gez');
    return true;
  }

  /** Elindeki alet bırakılır: önceki silaha, yoksa ilk dolu yuvaya, o da yoksa boş ele geçilir. */
  aletBirak() { if (!this.aktif?.alet) return; const L = [this.oncekiYuva, ...this.doluYuvalar, ...YUVA_SIRASI.filter((n) => !this.yuvalar.has(n))]; const no = L.find((n) => n !== this.aktifYuva && !this.yuvalar.get(n)?.alet); if (no) this.gec(no, true); }
  /** Önceki silaha dön. */
  oncekineGec() { return this.gec(this.oncekiYuva); }

  /** Tekerlek ile kaydır: yon = +1 ileri, -1 geri */
  kaydir(yon) {
    /* tekerlek dolu yuvaları gezer, sırada bir kez de boş ele uğrar */
    const dolu = this.doluYuvalar, bos = YUVA_SIRASI.find((n) => !this.yuvalar.has(n)); if (bos !== undefined) dolu.push(this.yuvalar.has(this.aktifYuva) ? bos : this.aktifYuva); dolu.sort((a, b) => a - b);
    if (dolu.length < 2) return false;
    let i = dolu.indexOf(this.aktifYuva);
    if (i < 0) i = 0;
    i = (i + yon + dolu.length) % dolu.length;
    return this.gec(dolu[i]);
  }

  /** Hızlı bıçak: bıçağa geç, savur, eski silaha dön. */
  hizliBicak(baglam) {
    const no = [...this.yuvalar].find(([, s]) => s.anahtar === 'bicak')?.[0]; if (!no) return false;
    const bicak = this.yuvalar.get(no);
    const geriDon = this.aktifYuva;
    if (this.aktifYuva !== no) this.gec(no, true);
    bicak.tetikBasildi(baglam);
    this._hizliBicakGeri = { yuva: geriDon, sure: (bicak.tanim.savurmaSuresi ?? 0.45) + 0.12 };
    return true;
  }

  guncelle(dt, baglam) {
    this.gecisKilidi = Math.max(0, this.gecisKilidi - dt);
    if (this._hizliBicakGeri) {
      this._hizliBicakGeri.sure -= dt;
      if (this._hizliBicakGeri.sure <= 0) {
        this.gec(this._hizliBicakGeri.yuva, true);
        this._hizliBicakGeri = null;
      }
    }
    this.aktif?.guncelle(dt, baglam);
    /* biten erzak elden kalkar, varsa çantadaki sıradaki gelir */
    const a = this.aktif; if (a?.tanim.tur === 'kullanilir' && (a.sarjordaki ?? 0) + (a.yedek ?? 0) <= 0 && !a.sigaraDurum?.dalVar && !a.tutulsun) { if ((this._bitti = (this._bitti ?? 0) + dt) > 0.9) { this._bitti = 0; const no = this.aktifYuva; if (this.sarfDongusu()) this.canta.pop(); else { a.yikim(); this.yuvalar.delete(no); this._bosEl(); } } } else this._bitti = 0;
  }

  /** Tüm silahlara cephane doldur. */
  cephaneyiTamamla() {
    for (const s of this.yuvalar.values()) if (s.tanim.tur === 'atesli' && !s.tanim.ucretli) s.cephaneyiTamamla();
    for (const k of this.canta) { const t = SILAHLAR[k.anahtar]; if (t?.tur === 'atesli' && !t.ucretli) { k.sarjordaki = silahiHesapla(k.anahtar, oyun.takiliAl(k.anahtar)).sarjor; k.yedek = t.enFazlaYedek; } }
    /* ikmal her zaman en az dört el bombası bırakır */ const e = this.nerede('elbombasi'), b = e && (e.no ? this.yuvalar.get(e.no) : this.canta[e.i]), n = b ? (b.sarjordaki ?? 0) + (b.yedek ?? 0) : 0; if (!b) this.canta.push({ tur: 'silah', anahtar: 'elbombasi', sarjordaki: 1, yedek: 3 }); else if (n < 4) { b.sarjordaki = 1; b.yedek = 3; }
  }
  /** Aktif silahı yeniden kuşan; bekleyen silahların duruşunu da
      sıfırla (ölüm anında donmuş geri tepme/sürgü kalmasın). */
  yenidenKus() {
    for (const s of this.yuvalar.values()) {
      if (s === this.aktif) continue;
      s.kaldir();
      s.durusuSifirla?.();
    }
    this.aktif?.yenidenKus();
  }
  cephaneEkle(silahAnahtari, miktar) {
    for (const s of this.yuvalar.values()) {
      if (s.anahtar === silahAnahtari) return s.cephaneEkle(miktar);
    }
    const k = this.canta.find((x) => x.anahtar === silahAnahtari); if (k) { const o = k.yedek; k.yedek = Math.min(SILAHLAR[silahAnahtari].enFazlaYedek ?? 9999, k.yedek + miktar); return k.yedek - o; }
    return 0;
  }

  /** HUD için envanter şeridi verisi. */
  seritVerisi() {
    return YUVA_SIRASI.map((no) => {
      const s = this.yuvalar.get(no);
      return {
        no,
        var: !!s,
        aktif: no === this.aktifYuva,
        ad: s?.tanim.ad ?? '—',
        ikon: s?.tanim.ikon ?? null,
        anahtar: s?.anahtar ?? null,
        takili: s?.tanim.takviyeler ?? [],
        adet: s?.tanim.tur === 'kullanilir' ? (s.sarjordaki ?? 0) + (s.yedek ?? 0) : null
      };
    });
  }

  yikim() {
    for (const s of this.yuvalar.values()) s.yikim();
    this._ciplak?.yikim(); this._ciplak = null; this.yuvalar.clear();
  }
}

/* ============================================================
   Civilian.js — ŞEHİRLİLER

   Sınırın gerisindeki kasabada yaşayan siviller. Savaşa
   karışmazlar: yürürler, dururlar, konuşurlar, çay içerler.
   Gövde ve animasyon Dusman'dan devralınır (aynı karakter
   modeli, aynı iskelet) ama muharebe davranışının tamamı
   devre dışıdır.
   ============================================================ */

import { Siginma } from '../modes/Siginma.js';
import { yolla, yurumeZemini } from './Yuruyus.js';
import * as THREE from 'three';
import { KAS_SIVIL } from './KasraqTurleri.js';
import { Dusman, gorunumSec } from './Enemy.js';
import { KASABALILAR } from '../diyalog/Kasabali.js';
import { ESNAF, PAZARCI } from '../diyalog/Esnaf.js';
import { YETKILILER, yetkiliKisi } from '../diyalog/Yetkili.js';
import { rastgele, rastgeleTam, yaklas } from '../core/Utils.js';

/* ------------------------------------------------------------
   Sivil tipleri
   Kasabada görülen insanlar: esnaf, emekli, genç, kadın, çocuk.
   Hepsinin kıyafeti sade ve mahalleli; üniforma yok.
   ------------------------------------------------------------ */
export const SIVIL_TURLERI = {
  ...KAS_SIVIL,
  esnaf: {
    ad: 'ESNAF',
    can: 100, hiz: 1.25, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#6d6256', alt: '#3a3630', yelek: '#4a4238', bas: '#b08562' },
    baslik: 'bere', yelek: false, olcek: 1.0, silah: 'yok'
  },
  emekli: {
    ad: 'EMEKLİ',
    can: 100, hiz: 0.95, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#4e5056', alt: '#33343a', yelek: '#3c3e44', bas: '#a87f5d' },
    baslik: 'bere', yelek: false, olcek: 0.97, silah: 'yok'
  },
  genc: {
    ad: 'GENÇ',
    can: 100, hiz: 1.6, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#3f5a6b', alt: '#2f3540', yelek: '#38505e', bas: '#bb8a66' },
    baslik: 'yok', yelek: false, olcek: 1.02, silah: 'yok'
  },
  kadin: {
    ad: 'KADIN',
    can: 100, hiz: 1.3, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#6a4a52', alt: '#443039', yelek: '#5b3f46', bas: '#bd8f6b' },
    baslik: 'basortu', yelek: false, olcek: 0.95, silah: 'yok'
  },
  cocuk: {
    ad: 'ÇOCUK',
    can: 100, hiz: 1.9, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#7a5a3c', alt: '#3b3a33', yelek: '#6a4e34', bas: '#c29472' },
    baslik: 'yok', yelek: false, olcek: 0.74, silah: 'yok'
  },
  isci: {
    ad: 'İŞÇİ',
    can: 100, hiz: 1.35, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#5c5b3a', alt: '#3e3c2d', yelek: '#53522f', bas: '#ad8260' },
    baslik: 'bere', yelek: false, olcek: 1.04, silah: 'yok'
  }
};

/** Kişinin yüz kartından gövde tarifi. Sokakta da aynı insan görünür. */
export function kisiTuru(turAnahtari, kisi) {
  const t0 = SIVIL_TURLERI[turAnahtari] ?? SIVIL_TURLERI.esnaf, g = kisi.gor ?? {}, ust = g.ust ?? t0.renkler.ust;
  const koyu = '#' + new THREE.Color(ust).multiplyScalar(0.62).getHexString();
  return { ...t0, kisi: g, renkler: { ...t0.renkler, ust, yelek: koyu, onluk: kisi.k === 'kasap' ? '#c9b7ab' : g.baslik === 'onlukkep' ? '#f0ece2' : '#7d8a70' } };
}
/** Kasabadaki herkesin görünümü (yükleme ekranında önceden yontulur). */
export function halkGorunumleri() {
  return [...KASABALILAR, ...Object.values(ESNAF), ...Object.values(PAZARCI).flat(), ...Object.values(YETKILILER)]
    .map((k) => gorunumSec(kisiTuru(k.tur ?? 'esnaf', k), 'sivil', k.tur ?? 'esnaf', 0));
}

/* Kimlikler, mizaçlar ve sözler: src/diyalog/Kasabali.js, Esnaf.js */

/* ============================================================ */
const EKSEN_X = new THREE.Vector3(1, 0, 0), EKSEN_Y = new THREE.Vector3(0, 1, 0);
export class Sehirli extends Dusman {
  /**
   * @param {string} turAnahtari SIVIL_TURLERI anahtarı
   * @param {object} dunya
   * @param {object} s {yol: THREE.Vector3[], duraklar: [], ev: THREE.Vector3}
   */
  constructor(turAnahtari, dunya, { yol = null, oturak = null, kisi = null, yer = null } = {}) {
    const t0 = SIVIL_TURLERI[turAnahtari] ?? SIVIL_TURLERI.esnaf;
    super(turAnahtari, dunya, {
      zorlukCarpan: 1, dalga: 1, taraf: 'sivil',
      turTanimi: kisi ? kisiTuru(turAnahtari, kisi) : t0
    });

    this.turAnahtari = turAnahtari;
    this.kisi = kisi;
    this.ad = kisi?.ad ?? t0.ad;
    this.kimlik = { ad: this.ad, soyad: '', tamAd: this.ad, gorunenAd: this.ad };
    /** Sabit yer: dükkân sahibi tezgâhından ayrılmaz. */
    this.yer = yer;
    this.dukkan = yer?.dukkan ?? null;
    this.mal = yer?.mal ?? null;

    /* Sivil can barı ve düşman işareti taşımaz. */
    if (this.canBariGrup) this.canBariGrup.visible = false;
    this._canBariKapali = true;

    this.yol = yol;
    this.yolIndis = rastgeleTam(0, Math.max(0, (yol?.length ?? 1) - 1));
    this.oturak = oturak;
    this.durumSivil = oturak ? 'oturuyor' : 'yuruyor';
    this.bekleme = rastgele(0, 4);
    this.konusmaKilidi = 0;
    this.oyuncuyaDonuk = false;
  }

  /** Esir: meydanda gösterilen yerde, yerde oturur; bırakılınca eski hayatına döner. */
  esirAl(y) { this._esir ??= { yer: this.yer, oturak: this.oturak, durum: this.durumSivil, konum: this.konum.clone() }; this.siginiyor = null; this.evde = false; this.icerde = false; this.panikSure = 0; this.yer = null; this.oturak = { konum: y.konum.clone().setY(y.konum.y + 0.12), yaw: y.yaw }; this.durumSivil = 'oturuyor'; this.konum.copy(y.konum); this.kok.visible = true; }
  esirBirak() { const e = this._esir; if (!e) return; this._esir = null; this.yer = e.yer; this.oturak = e.oturak; this.durumSivil = e.durum; if (e.yer || e.oturak) this.konum.copy(e.konum); else this.konum.y = this.dunya.yukseklik(this.konum.x, this.konum.z); if (this.govde) this.govde.position.y = 0; }
  get esir() { return !!this._esir; }

  /* ---------------- yaralanma: ölmezler, sedye gelir ---------------- */
  /** Patlama yakınına düştü. */
  yaralan(p) {
    if (this.durumKodu) return false; this.durumKodu = 'yarali'; this._yt = 0; this.siginiyor = null; this.evde = null; this.icerde = false; this.sohbetSure = 0; this.konusmaKilidi = 0; this.oyuncuyaDonuk = false; this.hiz.set(0, 0, 0); if (this.durumSivil === 'oturuyor') this.konum.y = this.dunya.zemin?.(this.konum.x, this.konum.y + 0.6, this.konum.z) ?? this.konum.y;
    let x = this.konum.x - p.x, z = this.konum.z - p.z; if (Math.hypot(x, z) < 0.1) { x = Math.sin(this.yaw) * -1; z = -Math.cos(this.yaw); } const u = Math.hypot(x, z); this._dev = new THREE.Vector3(z / u, 0, -x / u); if (!this.yer) { this.konum.x += x / u * 0.8; this.konum.z += z / u * 0.8; this.dunya.carpismaCoz(this.konum, 0.38, 1.7, 0.5); } this.konum.y = yurumeZemini(this, this.konum.x, this.konum.y + 0.3, this.konum.z); this.kok.visible = true; return true;
  }
  sedyeyeAlindi() { if (this.durumKodu !== 'yarali') return false; this.durumKodu = 'tasiniyor'; return true; }
  hastaneyeYatir(yatak, sure = 90) { this.durumKodu = 'tedavide'; this._tedavi = sure; this._yatak = yatak; if (yatak) { yatak.dolu = true; this.konum.copy(yatak.konum); this.kok.position.copy(this.konum); } }
  /** Taburcu: hastanenin kapısından çıkar, işine ya da yürüyüşüne döner. */
  iyiles(kapi) { if (this._yatak) { this._yatak.dolu = false; this._yatak = null; } this.durumKodu = null; if (this.yer) this.konum.copy(this.yer.konum); else if (this.oturak) this.konum.copy(this.oturak.konum); else if (kapi) { this.konum.copy(kapi); this.konum.y = yurumeZemini(this, kapi.x, kapi.y + 0.5, kapi.z); } if (this.govde) { this.govde.rotation.z = 0; this.govde.position.y = 0; } this.kok.quaternion.identity(); this.kok.rotation.set(0, this.yaw, 0); this.kok.position.copy(this.konum); }
  /** Yerde, sedyede ya da yatakta. */
  _yaraliHal(dt) {
    this._yt += dt; if (this.durumKodu === 'tasiniyor') return; const t = this.durumKodu === 'yarali' ? Math.min(1, this._yt / 0.8) : 1, q = this._yaraliQ ??= new THREE.Quaternion(); this.kok.position.copy(this.konum);
    this.kok.quaternion.setFromAxisAngle(this.durumKodu === 'tedavide' ? EKSEN_X : this._dev, (this.durumKodu === 'tedavide' ? -1 : 1) * Math.PI / 2 * (1 - (1 - t) ** 2.4)); q.setFromAxisAngle(EKSEN_Y, this.yaw); this.kok.quaternion.premultiply(q); if (this.durumKodu === 'yarali') this.kok.position.y += 0.14 * t; if (this.govde) this.govde.rotation.z = Math.sin(this._yt * 1.9) * 0.05;
    if (this.durumKodu === 'yarali' && this.kollar?.sag) { this.kollar.sag.omuz.rotation.set(-1.1, 0, -0.5); this.kollar.sag.dirsek.rotation.x = -1.6; this.kollar.sol.omuz.rotation.set(-0.3, 0, -0.5); if (this.bacaklar?.sag) { this.bacaklar.sag.kalca.rotation.x = -0.7 + Math.sin(this._yt * 1.3) * 0.12; this.bacaklar.sag.diz.rotation.x = 1.2; } }
  }

  /** Sivillerde muharebe yok: hasar almazlar, ölmezler. */
  hasarAl() { return { oldurdu: false, hasar: 0 }; }
  bastirmaUygula() { /* siviller bastırılmaz */ }

  /** Hedefe yürür; önündeki komşunun yanından geçer. */
  _kacis(dt, x, z, hiz) { this.hiz.x = yaklas(this.hiz.x, x * hiz, 5, dt); this.hiz.z = yaklas(this.hiz.z, z * hiz, 5, dt); }

  /** Oyuncu konuşmaya başlayınca durur ve döner. */
  konusmayaBasla(oyuncuKonum) {
    this.konusmaKilidi = 60;
    this.oyuncuyaDonuk = true;
    this._oyuncuKonum = oyuncuKonum;
  }

  konusmayiBitir() {
    this.konusmaKilidi = 0;
    this.oyuncuyaDonuk = false;
  }

  /**
   * HATA: Dusman._animasyon, silahı olmayan karakteri "intihar
   * bombacısı" sayıp kollarını BAŞININ ÜSTÜNE kaldırıyordu.
   * Siviller caddede elleri havada yürüyordu. Sivil kolları
   * burada doğal duruşa alınır.
   */
  _kollariDuzelt(dt, oturuyor) {
    const k = this.kollar;
    if (!k?.sag) return;
    if (oturuyor) {
      /* eller dizlerin üstünde */
      k.sag.omuz.rotation.set(-0.42, 0, 0.08);
      k.sol.omuz.rotation.set(-0.42, 0, -0.08);
      /* Dirsek öne bükülür (eksi yön); artı değer kolu GERİYE
         kırıyordu. */
      k.sag.dirsek.rotation.x = -0.95;
      k.sol.dirsek.rotation.x = -0.95;
    } else {
      const hiz = Math.hypot(this.hiz.x, this.hiz.z);
      const salinim = Math.cos(this.yurumeFazi - 0.25) * Math.min(1, hiz / 1.4);
      k.sag.omuz.rotation.set(-salinim * 0.5, 0, 0.1);
      k.sol.omuz.rotation.set(salinim * 0.5, 0, -0.1);
      k.sag.dirsek.rotation.x = -0.22 - Math.max(0, salinim) * 0.35;
      k.sol.dirsek.rotation.x = -0.22 - Math.max(0, -salinim) * 0.35;
    }
    k.sag.el.rotation.set(0, 0, 0);
    k.sol.el.rotation.set(0, 0, 0);
  }

  /* ------------------------------------------------------------
     Güncelle — muharebe mantığı YOK
     ------------------------------------------------------------ */
  guncelle(dt, baglam) {
    if (!this.canli || this.durumKodu === 'oldu') return; if (this.durumKodu) { this._yaraliHal(dt); return; }

    if (this.konusmaKilidi > 0) {
      this.konusmaKilidi -= dt;
      if (this.konusmaKilidi <= 0) this.oyuncuyaDonuk = false;
    }

    const oturuyor = this.durumSivil === 'oturuyor' && !this.siginiyor;
    let hedefHiz = 0;
    this.comelHedef = 0; if (this.sohbetSure > 0) this.sohbetSure -= dt;

    const th = this.tahliye ? Siginma.adim(this, dt) : null;      // sığınağa koşuyor (bkz. modes/Siginma.js)
    if (th) {
      if (!th.dur) { hedefHiz = th.hiz; this.hedefYaw = Math.atan2(th.x, th.z); this._kacis(dt, th.x, th.z, th.hiz); }
    } else if (this.oyuncuyaDonuk && this._oyuncuKonum) {
      /* Konuşurken durur ve oyuncuya döner. */
      this.hedefYaw = Math.atan2(
        this._oyuncuKonum.x - this.konum.x, this._oyuncuKonum.z - this.konum.z);
    } else if (this.siginiyor) {
      /* Silah sesi yakından geldi: en yakın dükkânın duvar dibine
         koşar, çömelir, ortalık yatışana kadar kalkmaz. */
      const s = this.siginiyor, son = Math.hypot(s.x - this.konum.x, s.z - this.konum.z), h = son > 1.1 ? yolla(this, s, dt) : s, dx = h.x - this.konum.x, dz = h.z - this.konum.z, u = son > 1.1 ? Math.hypot(dx, dz) || 1 : son;
      if (son > 1.1 && !this.yer) { hedefHiz = 4.1; this.hedefYaw = Math.atan2(dx, dz); this._kacis(dt, dx / u, dz / u, hedefHiz); } else this.comelHedef = 1;
    } else if (this.sohbetSure > 0 && this.sohbetEs) {
      /* Ayaküstü sohbet: durur, yüzünü komşusuna döner. */
      this.hedefYaw = Math.atan2(this.sohbetEs.konum.x - this.konum.x, this.sohbetEs.konum.z - this.konum.z);
    } else if (this.evde) {
      const s = this.evde, son = Math.hypot(s.x - this.konum.x, s.z - this.konum.z), h = yolla(this, s, dt), dx = h.x - this.konum.x, dz = h.z - this.konum.z, u = Math.hypot(dx, dz) || 1;
      if (son > 1.3) { hedefHiz = this.tur.hiz * this.hizCarpan * 1.25; this.hedefYaw = Math.atan2(dx, dz); this._kacis(dt, dx / u, dz / u, hedefHiz); } else this.icerde = true;
    } else if (oturuyor) {
      if (this.oturak?.yaw !== undefined) this.hedefYaw = this.oturak.yaw;
    } else if (this.yer) {
      /* Kapıya geleni karşılar: yakındaki komutana döner. */
      const o = baglam?.oyuncu?.konum; if (o && o.distanceToSquared(this.konum) < 20) this.hedefYaw = Math.atan2(o.x - this.konum.x, o.z - this.konum.z);
      /* Esnaf ayakta, işinin başında: arada sağa sola bakınır. */
      else this.hedefYaw = this.yer.yaw + Math.sin((baglam?.zaman ?? 0) * 0.31 + this.yer.konum.x) * 0.5;
    } else if (this.yol?.length) {
      const varis = this.yol[this.yolIndis], kalan = Math.hypot(varis.x - this.konum.x, varis.z - this.konum.z);
      const hedef = kalan < 1.4 ? varis : yolla(this, varis, dt);
      const dx = hedef.x - this.konum.x, dz = hedef.z - this.konum.z;
      const uzak = Math.hypot(dx, dz) || 1;
      if (kalan < 1.4) {
        this.bekleme -= dt;
        if (this.bekleme <= 0) {
          this.bekleme = rastgele(1.5, 7);
          this.yolIndis = (this.yolIndis + 1) % this.yol.length;
        }
      } else {
        hedefHiz = this.tur.hiz * this.hizCarpan;
        this.hedefYaw = Math.atan2(dx, dz);
        this.hiz.x = yaklas(this.hiz.x, (dx / uzak) * hedefHiz, 4, dt);
        this.hiz.z = yaklas(this.hiz.z, (dz / uzak) * hedefHiz, 4, dt);
      }
    }

    if (hedefHiz === 0) {
      this.hiz.x = yaklas(this.hiz.x, 0, 7, dt);
      this.hiz.z = yaklas(this.hiz.z, 0, 7, dt);
    }

    if (this.yer) {
      this.konum.copy(this.yer.konum);
    } else if (!oturuyor) {
      this.konum.x += this.hiz.x * dt;
      this.konum.z += this.hiz.z * dt;
      this.konum.y = yurumeZemini(this, this.konum.x, this.konum.y, this.konum.z);
      this.dunya.carpismaCoz(this.konum, 0.38 * this.boyCarpan, 1.7 * this.boyCarpan, 0.5);
    }

    /* Oturan sivil sandalyeye yerleşir. Kök ayak hizasındadır;
       kalça oturağa gelsin diye 0.46 m indirilir. */
    if (oturuyor && this.oturak) {
      this.konum.x = this.oturak.konum.x;
      this.konum.z = this.oturak.konum.z;
      this.konum.y = this.oturak.konum.y - 0.46;
    }

    let fark = this.hedefYaw - this.yaw;
    while (fark > Math.PI) fark -= Math.PI * 2;
    while (fark < -Math.PI) fark += Math.PI * 2;
    this.yaw += fark * Math.min(1, dt * 5);

    this.kok.position.copy(this.konum);
    this.kok.rotation.y = this.yaw;
    this._animasyon(dt, baglam?.zaman ?? 0);
    this._kollariDuzelt(dt, oturuyor);

    /* Oturma duruşu: kalçalar öne, dizler bükülü, gövde alçak. */
    if (oturuyor && this.bacaklar?.sol) {
      this.govde.position.y = -0.40;
      this.bacaklar.sol.kalca.rotation.x = -1.35;
      this.bacaklar.sag.kalca.rotation.x = -1.35;
      this.bacaklar.sol.diz.rotation.x = 1.45;
      this.bacaklar.sag.diz.rotation.x = 1.45;
      if (this._esir) { /* yerde, dizleri altında; eller ensede */ this.bacaklar.sol.diz.rotation.x = this.bacaklar.sag.diz.rotation.x = 2.55; for (const [k, s] of [[this.kollar?.sag, 1], [this.kollar?.sol, -1]]) if (k) { k.omuz.rotation.set(-2.5, 0, s * 0.5); k.dirsek.rotation.x = -2.05; } }
    }
  }
}


/* ============================================================
   Halk — kasabadaki sivillerin yöneticisi
   ============================================================ */
export class Halk {
  constructor(dunya, { sayi = 14 } = {}) {
    this.dunya = dunya;
    this.kasaba = dunya.kasaba ?? null;
    this.siviller = [];
    this.konusulan = null;
    if (!this.kasaba) return;

    const yol = this.kasaba.gezinmeYolu ?? [];
    const ekle = (tur, konum, s) => {
      const kisi = new Sehirli(tur, dunya, s);
      kisi.dogur(konum);
      this.siviller.push(kisi);
      dunya.kok.add(kisi.kok);
      return kisi;
    };

    /* --- Çarşı: her dükkânın kendi sahibi, her tezgâhın pazarcısı --- */
    const sira = {};
    for (const yer of this.kasaba.esnafYerleri ?? []) {
      let kisi = ESNAF[yer.dukkan];
      if (yer.dukkan === 'pazar') {
        const L = PAZARCI[yer.mal] ?? PAZARCI.sebze, no = sira[yer.mal] = (sira[yer.mal] ?? -1) + 1;
        kisi = L[no];                  // havuz bittiyse o tezgâh sahipsiz kalır
      }
      if (!kisi) continue;
      const k = ekle(kisi.tur ?? 'esnaf', yer.konum, { kisi, yer });
      k.yaw = k.hedefYaw = yer.yaw;
    }

    /* --- Halk: on dört komşu, bir kısmı oturur, kalanı dolaşır --- */
    const oturaklar = [...(this.kasaba.oturaklar ?? [])];
    const OTURAN = new Set(['hikmet', 'hayriye', 'elif', 'turgut', 'serife']);
    for (const kisi of KASABALILAR.slice(0, sayi)) {
      const oturak = OTURAN.has(kisi.k) && oturaklar.length
        ? oturaklar.splice(rastgeleTam(0, oturaklar.length - 1), 1)[0] : null;
      const bas = oturak ? oturak.konum : yol.length ? yol[rastgeleTam(0, yol.length - 1)] : new THREE.Vector3(0, 0, 215);
      const k = ekle(kisi.tur, bas.clone(), { yol: oturak ? null : yol, oturak, kisi });
      if (oturak) { k.konum.copy(oturak.konum); k.yaw = oturak.yaw; }
    }
  }

  /** Resmî binaların ve kışlanın görevlileri: yerlerinden ayrılmazlar. */
  yetkilileriKur(yerler) {
    for (const y of yerler) { const kisi = yetkiliKisi(y.k); if (!kisi) continue; const s = new Sehirli(kisi.tur, this.dunya, { kisi, yer: { konum: y.konum.clone(), yaw: y.yaw, dukkan: 'resmi' } }); s.dogur(y.konum.clone()); s.resmi = y.k; s.konum.copy(y.konum); s.kok.position.copy(y.konum); s.yaw = s.hedefYaw = y.yaw; this.siviller.push(s); this.dunya.kok.add(s.kok); }
  }

  /** O dükkânın sahibi (aynı türden birkaç tane varsa en yakını). */
  esnafBul(dukkan, konum) {
    let en = null, d = 81;
    for (const s of this.siviller) {
      if (s.dukkan !== dukkan || s.durumKodu === 'oldu') continue;
      const m = s.konum.distanceToSquared(konum);
      if (m < d) { d = m; en = s; }
    }
    return en;
  }

  /**
   * Kasaba hattan yüz metre geride. Uzaktakiler ne çizilir ne
   * hesaplanır; orta mesafede üç karede bir güncellenir.
   */
  guncelle(dt, baglam) {
    const o = baglam?.oyuncu?.konum;
    this._kare = (this._kare ?? 0) + 1; this._gunlukHayat(dt, baglam);
    this.siviller.forEach((s, i) => {
      if (s.durumKodu === 'oldu') return;           // modes/Kayiplar.js yürütür
      if (s.durumKodu) { const g = !o || s.konum.distanceToSquared(o) < 14400; if (s.kok.visible !== g) s.kok.visible = g; if (s.durumKodu === 'tedavide' && (s._tedavi -= dt) <= 0) { s.iyiles(this.dunya.tesisler?.hastaneKapisi); return; } if (g) s._yaraliHal(dt); return; }
      const m = o ? s.konum.distanceToSquared(o) : 0;
      /* Tezgâhtar içeridedir: dükkânın içi görünmeyen mesafede o da görünmez. */
      const gor = !s.icerde && m < (s.dukkan && s.dukkan !== 'pazar' && !s.esir ? 1000 : 6400);
      if (s.kok.visible !== gor) s.kok.visible = gor;
      if (!gor && (s.yer || s.oturak)) return;
      s._birikenDt = (s._birikenDt ?? 0) + dt;
      const ara = m < 900 ? 1 : gor ? 3 : 12;
      if ((this._kare + i) % ara) return;
      s.guncelle(Math.min(0.25, s._birikenDt), baglam);
      s._birikenDt = 0;
    });
  }

  /** Patlama kasabaya düştü. @returns {number} kaç kişi yaralandı */
  patladi(p, R) {
    if (p.z < 120) return 0; const D = this.dunya, G = p.clone().setY(p.y + 1), H = new THREE.Vector3(); let n = 0;
    for (const s of this.siviller) { if (s.durumKodu || s.icerde || s.uzakta || s.resmi === 'egitim') continue; const u = s.konum.distanceTo(p); if (u > R * 0.95 || Math.abs(s.konum.y - p.y) > R * 0.7) continue; H.copy(s.konum).setY(s.konum.y + 1); if (u > 2.5 && !D.gorusAcikMi(G, H)) continue; if (Math.random() > 1.25 - u / R) continue; if (s.yaralan(p)) n++; }
    return n;
  }
  /** Sedye bekleyenler ve hastanede yatanlar. */
  get yaralilar() { return this.siviller.filter((s) => s.durumKodu === 'yarali'); }

  /** Yakında silah atıldı ya da patlama oldu. */
  panik(yer, menzil = 55) {
    for (const s of this.siviller) {
      if (s.esir || s.tahliye || s.durumKodu || s.konum.distanceToSquared(yer) > menzil * menzil) continue; s.panikSure = rastgele(9, 17); if (s.siginiyor) continue;
      let en = null, m = 1e9; for (const y of this.kasaba.esnafYerleri ?? []) { const u = y.konum.distanceToSquared(s.konum), geri = (y.konum.x - s.konum.x) * (yer.x - s.konum.x) + (y.konum.z - s.konum.z) * (yer.z - s.konum.z) > 0 ? 1.8 : 1; if (u * geri < m) { m = u * geri; en = y.konum; } }
      s.siginiyor = s.yer || !en || m > 900 ? s.konum.clone() : en.clone(); s.sohbetSure = 0;
    }
  }

  /** Yarım saniyede bir: gece eve dön, karşılaşınca dur konuş, yan yana yürüme. */
  _gunlukHayat(dt, baglam) {
    for (const s of this.siviller) if (s.siginiyor && (s.panikSure -= dt) <= 0) { s.siginiyor = null; if (s.oturak) { s.konum.copy(s.oturak.konum); } }
    this._hayat = (this._hayat ?? 0) - dt; if (this._hayat > 0) return; this._hayat = 0.5; const saat = this.dunya.zaman?.saat ?? 12, gece = saat > 22.3 || saat < 5.8, evler = this.kasaba.gezinmeYolu ?? [];
    const Y = this.siviller.filter((s) => !s.durumKodu && !s.tesisIsci && s.yol?.length && !s.yer && !s.oturak && !s.esir && !s.tahliye);
    for (const [i, s] of Y.entries()) { if (gece && !s.evde && s.konusmaKilidi <= 0) { let e = null, m = 1e9; for (let q = i % 3; q < evler.length; q += 3) { const u = evler[q].distanceToSquared(s.konum); if (u < m) { m = u; e = evler[q]; } } s.evde = e?.clone() ?? null; } else if (!gece && s.evde) { s.evde = null; s.icerde = false; } }
    for (let i = 0; i < Y.length; i++) for (let j = i + 1; j < Y.length; j++) { const a = Y[i], b = Y[j]; if (a.evde || b.evde || a.siginiyor || b.siginiyor || a.sohbetSure > 0 || b.sohbetSure > 0) continue; const u = a.konum.distanceToSquared(b.konum); if (u < 5 && u > 0.5 && (a._sonSohbet ?? 0) < baglam.zaman && (b._sonSohbet ?? 0) < baglam.zaman && Math.random() < 0.6) { const t = rastgele(6, 16); a.sohbetSure = b.sohbetSure = t; a.sohbetEs = b; b.sohbetEs = a; a._sonSohbet = b._sonSohbet = baglam.zaman + t + rastgele(30, 80); } }
  }

  /** Oyuncuya en yakın, konuşulabilir sivil. */
  yakindaki(konum, menzil = 2.8, uygun = null) {
    let enIyi = null, enKisa = menzil * menzil;
    for (const s of this.siviller) {
      if (s.icerde || s.siginiyor || s.durumKodu || Math.abs(s.konum.y - konum.y) > 1.9) continue;      // üst kattaki aşağıdan duyulmaz
      const dx = s.konum.x - konum.x, dz = s.konum.z - konum.z;
      const m2 = dx * dx + dz * dz;
      if (m2 > enKisa || (uygun && !uygun(s))) continue;
      enKisa = m2; enIyi = s;
    }
    return enIyi;
  }

  yikim() {
    for (const s of this.siviller) {
      this.dunya.kok.remove(s.kok);
      s.yikim?.();
    }
    this.siviller.length = 0;
  }
}

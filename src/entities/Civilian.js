/* ============================================================
   Civilian.js — ŞEHİRLİLER

   Sınırın gerisindeki kasabada yaşayan siviller. Savaşa
   karışmazlar: yürürler, dururlar, konuşurlar, çay içerler.
   Gövde ve animasyon Dusman'dan devralınır (aynı karakter
   modeli, aynı iskelet) ama muharebe davranışının tamamı
   devre dışıdır.
   ============================================================ */

import * as THREE from 'three';
import { Dusman, gorunumSec } from './Enemy.js';
import { KASABALILAR } from '../diyalog/Kasabali.js';
import { ESNAF, PAZARCI } from '../diyalog/Esnaf.js';
import { rastgele, rastgeleTam, yaklas } from '../core/Utils.js';

/* ------------------------------------------------------------
   Sivil tipleri
   Kasabada görülen insanlar: esnaf, emekli, genç, kadın, çocuk.
   Hepsinin kıyafeti sade ve mahalleli; üniforma yok.
   ------------------------------------------------------------ */
export const SIVIL_TURLERI = {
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
  return [...KASABALILAR, ...Object.values(ESNAF), ...Object.values(PAZARCI).flat()]
    .map((k) => gorunumSec(kisiTuru(k.tur ?? 'esnaf', k), 'sivil', k.tur ?? 'esnaf', 0));
}

/* Kimlikler, mizaçlar ve sözler: src/diyalog/Kasabali.js, Esnaf.js */

/* ============================================================ */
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

  /** Sivillerde muharebe yok: hasar almazlar, ölmezler. */
  hasarAl() { return { oldurdu: false, hasar: 0 }; }
  bastirmaUygula() { /* siviller bastırılmaz */ }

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
      const salinim = Math.sin(this.yurumeFazi) * Math.min(1, hiz / 1.4);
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
    if (!this.canli) return;

    if (this.konusmaKilidi > 0) {
      this.konusmaKilidi -= dt;
      if (this.konusmaKilidi <= 0) this.oyuncuyaDonuk = false;
    }

    const oturuyor = this.durumSivil === 'oturuyor';
    let hedefHiz = 0;

    if (this.oyuncuyaDonuk && this._oyuncuKonum) {
      /* Konuşurken durur ve oyuncuya döner. */
      this.hedefYaw = Math.atan2(
        this._oyuncuKonum.x - this.konum.x, this._oyuncuKonum.z - this.konum.z);
    } else if (oturuyor) {
      if (this.oturak?.yaw !== undefined) this.hedefYaw = this.oturak.yaw;
    } else if (this.yer) {
      /* Esnaf ayakta, işinin başında: arada sağa sola bakınır. */
      this.hedefYaw = this.yer.yaw + Math.sin((baglam?.zaman ?? 0) * 0.31 + this.yer.konum.x) * 0.5;
    } else if (this.yol?.length) {
      const hedef = this.yol[this.yolIndis];
      const dx = hedef.x - this.konum.x, dz = hedef.z - this.konum.z;
      const uzak = Math.hypot(dx, dz);
      if (uzak < 1.4) {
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
      this.konum.y = this.dunya.zemin(this.konum.x, this.konum.y, this.konum.z);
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

  /** O dükkânın sahibi (aynı türden birkaç tane varsa en yakını). */
  esnafBul(dukkan, konum) {
    let en = null, d = 81;
    for (const s of this.siviller) {
      if (s.dukkan !== dukkan) continue;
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
    this._kare = (this._kare ?? 0) + 1;
    this.siviller.forEach((s, i) => {
      const m = o ? s.konum.distanceToSquared(o) : 0;
      /* Tezgâhtar içeridedir: dükkânın içi görünmeyen mesafede o da görünmez. */
      const gor = m < (s.dukkan && s.dukkan !== 'pazar' ? 1000 : 6400);
      if (s.kok.visible !== gor) s.kok.visible = gor;
      if (!gor && (s.yer || s.oturak)) return;
      s._birikenDt = (s._birikenDt ?? 0) + dt;
      const ara = m < 900 ? 1 : gor ? 3 : 12;
      if ((this._kare + i) % ara) return;
      s.guncelle(Math.min(0.25, s._birikenDt), baglam);
      s._birikenDt = 0;
    });
  }

  /** Oyuncuya en yakın, konuşulabilir sivil. */
  yakindaki(konum, menzil = 2.8) {
    let enIyi = null, enKisa = menzil * menzil;
    for (const s of this.siviller) {
      const dx = s.konum.x - konum.x, dz = s.konum.z - konum.z;
      const m2 = dx * dx + dz * dz;
      if (m2 > enKisa) continue;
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

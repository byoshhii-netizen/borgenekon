/* ============================================================
   BORGENEKON — düşman (terörist sızma unsuru)
   Prosedürel insan modeli, çeşitlenen görünüm, can barı,
   isabet bölgeleri ve durum tabanlı yapay zekâ.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { varliklar } from '../core/Assets.js';
import { kistir, karistir, yaklas, rastgele, rastgeleTam, rastgeleSec, isaretliRastgele, gauss } from '../core/Utils.js';
import { SIZMA_Z, SINIR_Z } from '../world/World.js';
import { iskeletiBirlestir } from '../core/Birlestir.js';

/* Ölüm animasyonunda paylaşılan sabit eksen (ayırma yapmamak için). */
const OLUM_Y_EKSEN = new THREE.Vector3(0, 1, 0);

/* ------------------------------------------------------------
   Düşman türleri — benzer ama birbirinden ayrışan tasarımlar
   ------------------------------------------------------------ */
export const DUSMAN_TURLERI = {
  sizici: {
    ad: 'SIZICI',
    can: 100, hiz: 3.5, odul: 150,
    atisAraligi: [1.1, 2.0], hasar: 9, menzil: 48, isabet: 1.0,
    renkler: { ust: '#4a4636', alt: '#3b3a2e', yelek: '#2f2c22', bas: '#6b6352' },
    baslik: 'bere', yelek: false, olcek: 1.0,
    silah: 'tufek'
  },
  kesif: {
    ad: 'KEŞİF ERİ',
    can: 78, hiz: 4.6, odul: 190,
    atisAraligi: [0.8, 1.5], hasar: 7, menzil: 38, isabet: 0.88,
    renkler: { ust: '#51503c', alt: '#38402f', yelek: '#2a2f22', bas: '#5f5a49' },
    baslik: 'poşu', yelek: false, olcek: 0.95,
    silah: 'tufek'
  },
  agirSilah: {
    ad: 'AĞIR SİLAHÇI',
    can: 185, hiz: 2.5, odul: 320,
    atisAraligi: [1.6, 2.6], hasar: 14, menzil: 58, isabet: 0.92,
    renkler: { ust: '#3d4038', alt: '#2f332c', yelek: '#1f2420', bas: '#4e4a40' },
    baslik: 'kask', yelek: true, olcek: 1.12,
    silah: 'makineli'
  },
  keskinNisanci: {
    ad: 'KESKİN NİŞANCI',
    can: 92, hiz: 2.9, odul: 380,
    atisAraligi: [2.6, 4.0], hasar: 32, menzil: 150, isabet: 1.35,
    renkler: { ust: '#46503a', alt: '#333a2b', yelek: '#272c20', bas: '#575344' },
    baslik: 'poşu', yelek: false, olcek: 1.0,
    silah: 'nisanci'
  },
  bombaci: {
    ad: 'BOMBACI',
    can: 130, hiz: 5.2, odul: 420,
    atisAraligi: [9, 9], hasar: 0, menzil: 3.2, isabet: 1,
    renkler: { ust: '#5a3f33', alt: '#3a2f27', yelek: '#6b2318', bas: '#5b4336' },
    baslik: 'bere', yelek: true, olcek: 1.05,
    silah: 'yok', intihar: true, patlamaHasar: 62, patlamaYaricap: 7.5
  },
  komutan: {
    ad: 'HÜCRE SORUMLUSU',
    can: 260, hiz: 3.2, odul: 760,
    atisAraligi: [1.0, 1.7], hasar: 13, menzil: 62, isabet: 1.18,
    renkler: { ust: '#2f3a30', alt: '#272b25', yelek: '#1a1f1b', bas: '#44483c' },
    baslik: 'kask', yelek: true, olcek: 1.08,
    silah: 'tufek', elit: true
  }
};

const DURUM = {
  YAKLASIYOR: 'yaklasiyor',
  SIPERDE: 'siperde',
  ATES: 'ates',
  KOSUYOR: 'kosuyor',
  SALDIRI: 'saldiri',
  OLU: 'olu'
};

/* paylaşılan geometriler (bellek tasarrufu) */
let GEO = null;
function geometriler() {
  if (GEO) return GEO;
  GEO = {
    gogus: new THREE.BoxGeometry(0.46, 0.34, 0.26),
    karin: new THREE.BoxGeometry(0.4, 0.22, 0.235),
    kalcaBlok: new THREE.BoxGeometry(0.4, 0.2, 0.25),
    kemer: new THREE.BoxGeometry(0.42, 0.065, 0.265),
    omuzTop: new THREE.SphereGeometry(0.095, 10, 8),
    yaka: new THREE.CylinderGeometry(0.11, 0.14, 0.07, 10),
    kafa: new THREE.BoxGeometry(0.21, 0.24, 0.22),
    sakal: new THREE.BoxGeometry(0.185, 0.1, 0.15),
    kulak: new THREE.BoxGeometry(0.022, 0.07, 0.05),
    goz: new THREE.BoxGeometry(0.03, 0.016, 0.012),
    maske: new THREE.BoxGeometry(0.195, 0.085, 0.075),
    boyun: new THREE.CylinderGeometry(0.068, 0.082, 0.12, 9),
    ustKol: new THREE.CapsuleGeometry(0.058, 0.2, 2, 7),
    dirseklik: new THREE.BoxGeometry(0.1, 0.075, 0.1),
    altKol: new THREE.CapsuleGeometry(0.05, 0.19, 2, 7),
    manset: new THREE.CylinderGeometry(0.058, 0.055, 0.05, 8),
    avuc: new THREE.BoxGeometry(0.075, 0.085, 0.055),
    parmak: new THREE.BoxGeometry(0.072, 0.05, 0.065),
    basparmak: new THREE.BoxGeometry(0.03, 0.06, 0.03),
    ustBacak: new THREE.CapsuleGeometry(0.082, 0.27, 2, 7),
    dizlik: new THREE.BoxGeometry(0.115, 0.1, 0.085),
    altBacak: new THREE.CapsuleGeometry(0.068, 0.26, 2, 7),
    konc: new THREE.CylinderGeometry(0.078, 0.07, 0.14, 9),
    ayak: new THREE.BoxGeometry(0.105, 0.075, 0.26),
    yelek: new THREE.BoxGeometry(0.48, 0.4, 0.31),
    cep: new THREE.BoxGeometry(0.1, 0.14, 0.07),
    kask: new THREE.SphereGeometry(0.135, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.62),
    kulaklik: new THREE.BoxGeometry(0.045, 0.09, 0.075),
    bere: new THREE.CylinderGeometry(0.115, 0.128, 0.085, 12),
    posuSarma: new THREE.TorusGeometry(0.105, 0.045, 7, 14),
    yelekCanta: new THREE.BoxGeometry(0.22, 0.24, 0.13),
    patlayici: new THREE.BoxGeometry(0.34, 0.26, 0.14),
    patlayiciTup: new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8)
  };
  return GEO;
}

/* Sabit görünüm varyantları — düşmanlar birbirine benzer ama aynı değil */
const RENK_VARYANTLARI = [
  { a: 0, h: -0.035, s: -0.04, l: -0.060 },
  { a: 1, h: -0.018, s: 0.030, l: -0.025 },
  { a: 2, h: 0.000, s: -0.02, l: 0.000 },
  { a: 3, h: 0.016, s: 0.040, l: 0.030 },
  { a: 4, h: 0.032, s: -0.03, l: 0.055 },
  { a: 5, h: 0.048, s: 0.015, l: -0.040 }
];
const RENK_ONBELLEK = new Map();

let MAL_ONBELLEK = new Map();
function malzeme(renk, puruz = 0.86, metal = 0.03) {
  const anahtar = `${renk}|${puruz}|${metal}`;
  if (MAL_ONBELLEK.has(anahtar)) return MAL_ONBELLEK.get(anahtar);
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(renk), roughness: puruz, metalness: metal });
  MAL_ONBELLEK.set(anahtar, m);
  return m;
}

/* ============================================================
   Gölgelendirici ön ısıtma

   Her düşman/asker modeli, türüne VE rastgele seçilen renk
   varyantına göre kendi malzemelerini önbellekten alır. Bir
   malzeme sahnede İLK KEZ çizildiğinde WebGL onun gölgelendirici
   programını o anda derler: ana iş parçacığı yüzlerce milisaniye
   kilitlenir. Oyunun ortasında ilk kez 4. varyant bir asker ya da
   yeni bir düşman türü göründüğünde yaşanan "durduk yere takılma"
   tam olarak budur ve toparlaması birkaç saniye sürer.

   Aşağıdaki işlev bütün tür × varyant birleşimlerinin
   malzemelerini önceden üretir; Spawner yükleme sırasında bunları
   minik kutulara takıp bir kez derletir.
   ============================================================ */
export function karakterMalzemeleriniUret(turHaritalari = []) {
  const hepsi = new Set();
  const uret = (hex, V, puruz, metal) => {
    const anahtar = hex + '|' + V.a;
    let r = RENK_ONBELLEK.get(anahtar);
    if (r === undefined) {
      const c = new THREE.Color(hex);
      c.offsetHSL(V.h, V.s, V.l);
      r = '#' + c.getHexString();
      RENK_ONBELLEK.set(anahtar, r);
    }
    hepsi.add(malzeme(r, puruz, metal));
  };

  /* Renge bağlı OLMAYAN ortak malzemeler */
  for (const [renk, p, m] of [
    ['#1d1b17', 0.92, 0.03], ['#232628', 0.44, 0.78], ['#15181a', 0.5, 0.65],
    ['#4a2f1c', 0.86, 0.02], ['#241f19', 0.9, 0.03],
    ['#1b1611', 0.95, 0.03], ['#15110d', 0.6, 0.03]
  ]) hepsi.add(malzeme(renk, p, m));

  for (const harita of turHaritalari) {
    for (const tur of Object.values(harita ?? {})) {
      const r = tur?.renkler;
      if (!r) continue;
      for (const V of RENK_VARYANTLARI) {
        uret(r.ust, V, 0.9, 0.03);
        uret(r.alt, V, 0.9, 0.03);
        uret(r.yelek, V, 0.82, 0.08);
        uret(r.bas, V, 0.78, 0.03);
        uret('#2b2a22', V, 0.95, 0.03);
        uret('#232219', V, 0.95, 0.03);
      }
    }
  }
  return [...hepsi];
}

/* ============================================================ */
export class Dusman {
  constructor(turAnahtari, dunya, { zorlukCarpan = 1, dalga = 1, turTanimi = null, taraf = 'dusman' } = {}) {
    this.turAnahtari = turAnahtari;
    this.taraf = taraf;
    this.tur = turTanimi ?? DUSMAN_TURLERI[turAnahtari] ?? DUSMAN_TURLERI.sizici;
    this.dunya = dunya;
    this.dalga = dalga;

    const z = ayarlar.zorluk;
    /* Can DALGA İLE ARTMAZ (bkz. zorluguAyarla). */
    this.enFazlaCan = this.tur.can * z.dusmanCan;
    this.can = this.enFazlaCan;
    this.canli = true;
    this.olumZamani = 0;
    this.sizdi = false;

    this.konum = new THREE.Vector3();
    this.hiz = new THREE.Vector3();
    this.yaw = 0;
    this.hedefYaw = 0;
    this.durum = DURUM.YAKLASIYOR;
    this.durumSuresi = 0;
    this.atesSayaci = rastgele(0.6, 2.2);
    this.hedefNokta = new THREE.Vector3();
    this.siper = null;
    /* --- muharebe davranışı --- */
    this.bastirilma = 0;          // 0..1, ateş altında kalma
    this.sarjorKalan = 18 + Math.floor(Math.random() * 10);
    this.sarjorDegistiriyor = 0;  // saniye
    this.yurumeFazi = rastgele(0, 6.28);
    this.oyuncuyuGoruyor = false;
    this.sonGoruldu = 0;
    this.sasirma = 0;
    this.vuruldu = 0;
    this._canBariYon = new THREE.Vector3();
    this._canBariBakis = new THREE.Vector3();
    this._canBariRenk = new THREE.Color();

    this.hizCarpan = rastgele(0.92, 1.08);
    this.boyCarpan = this.tur.olcek * rastgele(0.96, 1.05);

    this._modelKur();
    this._canBariKur();
    this._kutularKur();
  }

  /* ------------------------------------------------------------
     Model
     ------------------------------------------------------------ */
  _modelKur() {
    const G = geometriler();
    const r = this.tur.renkler;
    /* Benzer ama farklı görünsünler: rastgele yerine SABİT 6 varyant.
       (Rastgele renk her düşman için yeni malzeme üretiyor, malzeme
       önbelleği sınırsız büyüyüp oyunu kasıyordu.) */
    const V = RENK_VARYANTLARI[rastgeleTam(0, RENK_VARYANTLARI.length - 1)];
    this._varyant = V;
    const renkAyarla = (hex) => {
      const anahtar = hex + '|' + V.a;
      let r = RENK_ONBELLEK.get(anahtar);
      if (r === undefined) {
        const c = new THREE.Color(hex);
        c.offsetHSL(V.h, V.s, V.l);
        r = '#' + c.getHexString();
        RENK_ONBELLEK.set(anahtar, r);
      }
      return r;
    };

    const malUst = malzeme(renkAyarla(r.ust), 0.9);
    const malAlt = malzeme(renkAyarla(r.alt), 0.9);
    const malYelek = malzeme(renkAyarla(r.yelek), 0.82, 0.08);
    const malTen = malzeme(renkAyarla(r.bas), 0.78);
    const malBot = malzeme('#1d1b17', 0.92);
    const malSilah = malzeme('#232628', 0.44, 0.78);
    const malSilahKoyu = malzeme('#15181a', 0.5, 0.65);
    const malAhsap = malzeme('#4a2f1c', 0.86, 0.02);
    const malKemer = malzeme('#241f19', 0.9);
    const malKayis = malzeme(renkAyarla('#2b2a22'), 0.95);
    const malKoyuKumas = malzeme(renkAyarla('#232219'), 0.95);
    const malSakal = malzeme('#1b1611', 0.95);
    const malGoz = malzeme('#15110d', 0.6);

    this.kok = new THREE.Group();
    this.kok.name = 'dusman-' + this.turAnahtari;

    this.govde = new THREE.Group();
    this.kok.add(this.govde);

    /* ---------------- gövde ---------------- */
    // göğüs kafesi (yukarı doğru hafif genişleyen)
    const gogus = new THREE.Mesh(G.gogus, malUst);
    gogus.position.y = 1.36;
    gogus.castShadow = true;
    this.govde.add(gogus);

    // karın
    const karin = new THREE.Mesh(G.karin, malUst);
    karin.position.y = 1.11;
    karin.castShadow = true;
    this.govde.add(karin);

    // kalça / pantolon üstü
    const kalcaBlok = new THREE.Mesh(G.kalcaBlok, malAlt);
    kalcaBlok.position.y = 0.93;
    kalcaBlok.castShadow = true;
    this.govde.add(kalcaBlok);

    // kemer + toka
    const kemer = new THREE.Mesh(G.kemer, malKemer);
    kemer.position.y = 1.0;
    this.govde.add(kemer);
    const toka = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.03), malzeme('#8a7a4e', 0.5, 0.7));
    toka.position.set(0, 1.0, 0.135);
    this.govde.add(toka);

    // omuz yastıkları (kol kökünü yumuşatır)
    for (const yon of [-1, 1]) {
      const om = new THREE.Mesh(G.omuzTop, malUst);
      om.position.set(yon * 0.235, 1.465, 0);
      om.scale.set(1, 0.85, 1);
      om.castShadow = true;
      this.govde.add(om);
    }

    // yaka
    const yaka = new THREE.Mesh(G.yaka, malKoyuKumas);
    yaka.position.y = 1.545;
    this.govde.add(yaka);

    /* ---------------- teçhizat ---------------- */
    if (this.tur.yelek) {
      const yelek = new THREE.Mesh(G.yelek, malYelek);
      yelek.position.y = 1.31;
      yelek.castShadow = true;
      this.govde.add(yelek);
      // şarjör cepleri (ön)
      for (let i = 0; i < 3; i++) {
        const cep = new THREE.Mesh(G.cep, malzeme(renkAyarla(r.yelek), 0.92));
        cep.position.set(-0.135 + i * 0.135, 1.26, 0.175);
        this.govde.add(cep);
        const kapak = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.03, 0.075), malKayis);
        kapak.position.set(-0.135 + i * 0.135, 1.335, 0.178);
        this.govde.add(kapak);
      }
      // yan el bombası
      const bomba = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.05, 3, 8), malzeme('#3c4232', 0.85));
      bomba.position.set(0.2, 1.3, 0.1);
      this.govde.add(bomba);

      const canta = new THREE.Mesh(G.yelekCanta, malYelek);
      canta.position.set(0, 1.3, -0.21);
      canta.castShadow = true;
      this.govde.add(canta);
      const cantaKayis = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.03), malKayis);
      cantaKayis.position.set(0, 1.35, -0.28);
      this.govde.add(cantaKayis);
    } else {
      // askı kayışları (çapraz)
      for (const yon of [-1, 1]) {
        const kayis = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.02), malKayis);
        kayis.position.set(yon * 0.1, 1.33, 0.135);
        kayis.rotation.z = yon * 0.22;
        this.govde.add(kayis);
      }
      // bel çantası
      const belCanta = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.1), malKoyuKumas);
      belCanta.position.set(-0.17, 1.02, -0.1);
      this.govde.add(belCanta);
    }

    // kemerde kılıf / matara (herkeste)
    const kilif = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.15, 0.06), malKoyuKumas);
    kilif.position.set(0.21, 0.94, -0.02);
    this.govde.add(kilif);

    if (this.tur.intihar) {
      const yelekP = new THREE.Mesh(G.patlayici, malzeme('#6b2318', 0.78));
      yelekP.position.set(0, 1.26, 0.18);
      this.govde.add(yelekP);
      for (let i = 0; i < 4; i++) {
        const tup = new THREE.Mesh(G.patlayiciTup, malzeme('#3a2a20', 0.85));
        tup.position.set(-0.115 + i * 0.077, 1.26, 0.24);
        this.govde.add(tup);
      }
      const kablo = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.02), malzeme('#aa2211', 0.7));
      kablo.position.set(0.14, 1.14, 0.22);
      kablo.rotation.z = 0.4;
      this.govde.add(kablo);
      this.ikazIsigi = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff2200 })
      );
      this.ikazIsigi.position.set(0.13, 1.34, 0.25);
      this.govde.add(this.ikazIsigi);
    }

    /* ---------------- boyun + kafa ---------------- */
    // boyun gövdeye gömülü: ayrık görünmesin
    const boyun = new THREE.Mesh(G.boyun, malTen);
    boyun.position.y = 1.555;
    this.govde.add(boyun);

    this.kafaGrup = new THREE.Group();
    this.kafaGrup.position.y = 1.605;
    const kafa = new THREE.Mesh(G.kafa, malTen);
    kafa.position.y = 0.12;
    kafa.castShadow = true;
    this.kafaGrup.add(kafa);

    // çene / sakal
    const sakal = new THREE.Mesh(G.sakal, malSakal);
    sakal.position.set(0, 0.045, 0.045);
    this.kafaGrup.add(sakal);
    // kulaklar
    for (const yon of [-1, 1]) {
      const kulak = new THREE.Mesh(G.kulak, malTen);
      kulak.position.set(yon * 0.107, 0.12, 0.005);
      this.kafaGrup.add(kulak);
    }
    // burun
    const burun = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.035), malTen);
    burun.position.set(0, 0.115, 0.115);
    this.kafaGrup.add(burun);
    // gözler
    for (const yon of [-1, 1]) {
      const goz = new THREE.Mesh(G.goz, malGoz);
      goz.position.set(yon * 0.047, 0.155, 0.107);
      this.kafaGrup.add(goz);
    }
    // kaşlar
    const kas = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.016, 0.02), malSakal);
    kas.position.set(0, 0.182, 0.108);
    this.kafaGrup.add(kas);

    // başlık
    if (this.tur.baslik === 'kask') {
      const kask = new THREE.Mesh(G.kask, malzeme(renkAyarla(r.yelek), 0.6, 0.3));
      kask.position.y = 0.175;
      kask.castShadow = true;
      this.kafaGrup.add(kask);
      const siper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.07), malzeme(renkAyarla(r.yelek), 0.6, 0.3));
      siper.position.set(0, 0.195, 0.1);
      this.kafaGrup.add(siper);
      for (const yon of [-1, 1]) {
        const kulaklik = new THREE.Mesh(G.kulaklik, malzeme('#1e1f1c', 0.8));
        kulaklik.position.set(yon * 0.12, 0.135, 0);
        this.kafaGrup.add(kulaklik);
      }
      const kayisK = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), malKayis);
      kayisK.position.set(0.1, 0.06, 0.03);
      this.kafaGrup.add(kayisK);
    } else if (this.tur.baslik === 'yok') {
      /* Başı açık (şehirli genç, çocuk): saç kabuğu. */
      const sac = new THREE.Mesh(
        new THREE.SphereGeometry(0.128, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
        malzeme(rastgeleSec(['#1d1812', '#2b2119', '#3a2c1e']), 0.95));
      sac.position.y = 0.09;
      sac.castShadow = true;
      this.kafaGrup.add(sac);
    } else if (this.tur.baslik === 'basortu') {
      /* Başörtüsü: kafayı saran kumaş, enseden omuza iner. */
      const ortuMal = malzeme(renkAyarla('#7a5a60'), 0.96);
      const ortu = new THREE.Mesh(
        new THREE.SphereGeometry(0.142, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72),
        ortuMal);
      ortu.position.y = 0.075;
      ortu.castShadow = true;
      this.kafaGrup.add(ortu);
      const ense = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.17, 0.08), ortuMal);
      ense.position.set(0, -0.06, -0.085);
      ense.rotation.x = 0.2;
      this.kafaGrup.add(ense);
    } else if (this.tur.baslik === 'bere') {
      const bere = new THREE.Mesh(G.bere, malzeme(renkAyarla(r.alt), 0.95));
      bere.position.y = 0.21;
      bere.castShadow = true;
      this.kafaGrup.add(bere);
      const kenar = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.035, 12), malKoyuKumas);
      kenar.position.y = 0.175;
      this.kafaGrup.add(kenar);
    } else {
      // poşu: kafaya sarılı kumaş + omuza düşen kuyruk
      const posuRenk = malzeme(renkAyarla('#6b6a52'), 0.95);
      const posu = new THREE.Mesh(G.posuSarma, posuRenk);
      posu.rotation.x = Math.PI / 2;
      posu.position.y = 0.16;
      posu.scale.set(1, 1, 0.68);
      this.kafaGrup.add(posu);
      const tepe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.2), posuRenk);
      tepe.position.y = 0.235;
      this.kafaGrup.add(tepe);
      const kuyruk = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.26, 0.05), posuRenk);
      kuyruk.position.set(0, -0.02, -0.14);
      kuyruk.rotation.x = 0.28;
      this.kafaGrup.add(kuyruk);
    }
    // yüz maskesi (ağzı örter)
    const maske = new THREE.Mesh(G.maske, malzeme('#26272a', 0.9));
    maske.position.set(0, 0.055, 0.085);
    this.kafaGrup.add(maske);
    this.govde.add(this.kafaGrup);

    /* ---------------- kollar ---------------- */
    this.kollar = {};
    for (const yon of ['sol', 'sag']) {
      const i = yon === 'sag' ? 1 : -1;
      const omuz = new THREE.Group();
      omuz.position.set(i * 0.245, 1.44, 0);

      const ustKol = new THREE.Mesh(G.ustKol, malUst);
      ustKol.position.y = -0.14;
      ustKol.castShadow = true;
      omuz.add(ustKol);
      // kolluk / dirsekliği
      const dirseklik = new THREE.Mesh(G.dirseklik, malKoyuKumas);
      dirseklik.position.y = -0.275;
      omuz.add(dirseklik);

      const dirsek = new THREE.Group();
      dirsek.position.y = -0.28;
      const altKol = new THREE.Mesh(G.altKol, malTen);
      altKol.position.y = -0.13;
      altKol.castShadow = true;
      dirsek.add(altKol);
      // sıvanmış kol manşeti
      const manset = new THREE.Mesh(G.manset, malUst);
      manset.position.y = -0.015;
      dirsek.add(manset);

      const elGrup = new THREE.Group();
      elGrup.position.y = -0.27;
      const avuc = new THREE.Mesh(G.avuc, malTen);
      avuc.castShadow = true;
      elGrup.add(avuc);
      const parmaklar = new THREE.Mesh(G.parmak, malTen);
      parmaklar.position.set(0, -0.045, 0.028);
      elGrup.add(parmaklar);
      const basparmak = new THREE.Mesh(G.basparmak, malTen);
      basparmak.position.set(i * -0.035, -0.012, 0.04);
      basparmak.rotation.z = i * 0.5;
      elGrup.add(basparmak);
      dirsek.add(elGrup);

      omuz.add(dirsek);
      this.govde.add(omuz);
      this.kollar[yon] = { omuz, dirsek, el: elGrup };
    }

    /* ---------------- bacaklar ---------------- */
    this.bacaklar = {};
    for (const yon of ['sol', 'sag']) {
      const i = yon === 'sag' ? 1 : -1;
      const kalca = new THREE.Group();
      kalca.position.set(i * 0.115, 0.86, 0);
      const ustBacak = new THREE.Mesh(G.ustBacak, malAlt);
      ustBacak.position.y = -0.2;
      ustBacak.castShadow = true;
      kalca.add(ustBacak);
      // uyluk cebi
      const cepB = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.09), malKoyuKumas);
      cepB.position.set(i * 0.085, -0.22, 0.015);
      kalca.add(cepB);

      const diz = new THREE.Group();
      diz.position.y = -0.42;
      const dizlik = new THREE.Mesh(G.dizlik, malKemer);
      dizlik.position.set(0, -0.015, 0.045);
      diz.add(dizlik);
      const altBacak = new THREE.Mesh(G.altBacak, malAlt);
      altBacak.position.y = -0.2;
      altBacak.castShadow = true;
      diz.add(altBacak);
      // bot konçu
      const konc = new THREE.Mesh(G.konc, malBot);
      konc.position.y = -0.345;
      diz.add(konc);
      const ayak = new THREE.Mesh(G.ayak, malBot);
      ayak.position.set(0, -0.415, 0.055);
      ayak.castShadow = true;
      diz.add(ayak);
      kalca.add(diz);

      this.govde.add(kalca);
      this.bacaklar[yon] = { kalca, diz };
    }

    /* ---------------- silah ---------------- */
    if (this.tur.silah !== 'yok') {
      const { silah, tutusSag, tutusSol, namlu } = this._silahModeliKur(
        this.tur.silah, malSilah, malSilahKoyu, malAhsap, malKayis
      );
      // silah gövdeye bağlı; eller IK ile silaha gider
      this.silahTasiyici = new THREE.Group();
      this.silahTasiyici.add(silah);
      this.govde.add(this.silahTasiyici);
      this.silahNesnesi = silah;
      this._tutusSag = tutusSag;
      this._tutusSol = tutusSol;
      this.namluNoktasi = namlu;
    }

    /* ---------------- çizim çağrısı birleştirme ----------------
       Karakter 77 ayrı ağdan oluşuyordu; sahnede 30 karakterle
       bu tek başına 2000'in üzerinde çizim nesnesi demek. Her
       kemiğin kendi parçaları tek ağda toplanır — animasyon
       hiyerarşisi bozulmaz, görüntü aynı kalır. */
    if (this.ikazIsigi) this.ikazIsigi.userData.birlestirme = false;
    iskeletiBirlestir(this.kok, { atla: ['can-bari'] });

    // uzaktaki düşmanlar gölge üretmesin (gölge geçişi pahalı)
    this._golgeAglar = [];
    this.kok.traverse((n) => { if (n.isMesh && n.castShadow) this._golgeAglar.push(n); });

    /* Uzakta görünmeyen küçük ayrıntıları ayrı tut: 22 m ötede
       gizlenirler, düşman başına çizim çağrısı yarıya iner. */
    this._detaylar = [];
    const kutuBoy = new THREE.Vector3();
    this.kok.traverse((n) => {
      if (!n.isMesh || !n.geometry) return;
      if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
      n.geometry.boundingBox.getSize(kutuBoy);
      const enBuyuk = Math.max(kutuBoy.x, kutuBoy.y, kutuBoy.z);
      if (enBuyuk < 0.1) this._detaylar.push(n);
    });

    this.kok.scale.setScalar(this.boyCarpan);
    this.dunya.motor?.sahne.add(this.kok);
  }

  /**
   * Silah modeli. +Z ileri bakar. Dönüş: silah grubu ve iki tutuş
   * noktası (silah yerel uzayında) ile namlu ucu.
   */
  _silahModeliKur(tip, malSilah, malKoyu, malAhsap, malKayis) {
    const silah = new THREE.Group();
    const uzun = tip === 'nisanci' ? 1.08 : (tip === 'makineli' ? 0.98 : 0.86);

    // alıcı (receiver)
    const alici = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.1, uzun * 0.42), malSilah);
    alici.position.set(0, 0, uzun * 0.05);
    silah.add(alici);
    // üst ray
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.018, uzun * 0.4), malKoyu);
    ray.position.set(0, 0.058, uzun * 0.06);
    silah.add(ray);
    // el kundağı
    const kundak = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.062, uzun * 0.34), tip === 'nisanci' ? malAhsap : malKoyu);
    kundak.position.set(0, -0.008, uzun * 0.42);
    silah.add(kundak);
    // namlu
    const namluBoru = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, uzun * 0.34, 8), malKoyu);
    namluBoru.rotation.x = Math.PI / 2;
    namluBoru.position.set(0, 0.006, uzun * 0.72);
    silah.add(namluBoru);
    // alev gizleyen
    const agizlik = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.018, 0.06, 8), malKoyu);
    agizlik.rotation.x = Math.PI / 2;
    agizlik.position.set(0, 0.006, uzun * 0.89);
    silah.add(agizlik);
    // arpacık
    const arpacik = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.045, 0.012), malKoyu);
    arpacik.position.set(0, 0.052, uzun * 0.8);
    silah.add(arpacik);
    // gez
    const gez = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.038, 0.014), malKoyu);
    gez.position.set(0, 0.068, -uzun * 0.07);
    silah.add(gez);
    // kabza
    const kabza = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.145, 0.055), malKoyu);
    kabza.position.set(0, -0.11, -uzun * 0.1);
    kabza.rotation.x = 0.28;
    silah.add(kabza);
    // tetik korkuluğu
    const korkuluk = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 5, 9, Math.PI), malKoyu);
    korkuluk.rotation.y = Math.PI / 2;
    korkuluk.rotation.z = Math.PI;
    korkuluk.position.set(0, -0.058, -uzun * 0.03);
    silah.add(korkuluk);
    // şarjör
    const sarjorEgim = tip === 'makineli' ? 0.1 : 0.22;
    const sarjor = new THREE.Mesh(
      tip === 'makineli'
        ? new THREE.BoxGeometry(0.075, 0.17, 0.17)
        : new THREE.BoxGeometry(0.05, 0.2, 0.085),
      malKoyu
    );
    sarjor.position.set(0, -0.145, uzun * 0.1);
    sarjor.rotation.x = -sarjorEgim;
    silah.add(sarjor);
    // dipçik
    const dipcik = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, uzun * 0.26), tip === 'nisanci' ? malAhsap : malSilah);
    dipcik.position.set(0, -0.012, -uzun * 0.33);
    silah.add(dipcik);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.03), malKoyu);
    ped.position.set(0, -0.025, -uzun * 0.46);
    silah.add(ped);
    // askı kayışı
    const kayisG = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, uzun * 0.6), malKayis);
    kayisG.position.set(-0.04, -0.07, uzun * 0.18);
    kayisG.rotation.y = 0.06;
    silah.add(kayisG);

    if (tip === 'nisanci') {
      const durbun = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.3, 10), malKoyu);
      durbun.rotation.x = Math.PI / 2;
      durbun.position.set(0, 0.095, uzun * 0.07);
      silah.add(durbun);
      for (const z of [-0.09, 0.09]) {
        const ayakD = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.04, 0.018), malKoyu);
        ayakD.position.set(0, 0.072, uzun * 0.07 + z);
        silah.add(ayakD);
      }
    }
    if (tip === 'makineli') {
      for (const yon of [-1, 1]) {
        const bipod = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.19, 0.014), malKoyu);
        bipod.position.set(yon * 0.05, -0.1, uzun * 0.56);
        bipod.rotation.z = yon * 0.3;
        silah.add(bipod);
      }
      const tasima = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 0.18), malKoyu);
      tasima.position.set(0, 0.078, uzun * 0.3);
      silah.add(tasima);
    }

    const tutusSag = new THREE.Vector3(0, -0.1, -uzun * 0.1);
    const tutusSol = new THREE.Vector3(0, -0.05, uzun * 0.44);
    const namlu = new THREE.Object3D();
    namlu.position.set(0, 0.006, uzun * 0.93);
    silah.add(namlu);
    return { silah, tutusSag, tutusSol, namlu };
  }

  /**
   * İki kemikli ters kinematik. Hedef, gövde yerel uzayında.
   */
  _koluHedefe(kolAdi, hedefYerel) {
    const kol = this.kollar[kolAdi];
    if (!kol) return;
    const L1 = 0.28, L2 = 0.27;
    const S = kol.omuz.position;
    const v = this._ikV ?? (this._ikV = new THREE.Vector3());
    v.copy(hedefYerel).sub(S);
    let d = v.length();
    if (d < 1e-4) return;
    d = kistir(d, 0.08, L1 + L2 - 0.012);
    v.setLength(d);

    // dirsek açısı (kosinüs teoremi)
    const cosT = kistir((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);
    const theta = Math.acos(cosT);
    const fi = -(Math.PI - theta);                 // X ekseninde öne bükülme
    kol.dirsek.rotation.set(fi, 0, 0);

    // omuz yerel uzayında elin bulunduğu nokta
    const p = this._ikP ?? (this._ikP = new THREE.Vector3());
    p.set(0, -L1 - L2 * Math.cos(fi), -L2 * Math.sin(fi));
    const q = this._ikQ ?? (this._ikQ = new THREE.Quaternion());
    q.setFromUnitVectors(p.normalize(), v.normalize());
    kol.omuz.quaternion.copy(q);
  }

  /* ------------------------------------------------------------
     Can barı
     ------------------------------------------------------------ */
  _canBariKur() {
    this.canBariGrup = new THREE.Group();
    this.canBariGrup.name = 'can-bari';
    this.canBariGrup.position.y = 2.05;

    const arkaMal = new THREE.MeshBasicMaterial({
      color: 0x0a0c0d, transparent: true, opacity: 0.72, depthTest: true, depthWrite: false
    });
    const arka = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.075), arkaMal);
    arka.renderOrder = 998;
    this.canBariGrup.add(arka);

    this.canBariMal = new THREE.MeshBasicMaterial({
      color: this.taraf === 'dost' ? 0x4fa36b : 0xd84a32,
      transparent: true, opacity: 0.95, depthTest: true, depthWrite: false
    });
    this.canBariDolgu = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.045), this.canBariMal);
    this.canBariDolgu.position.z = 0.002;
    this.canBariDolgu.renderOrder = 999;
    this.canBariGrup.add(this.canBariDolgu);

    // elit düşmanlar için altın çerçeve
    if (this.tur.elit) {
      const cerceveMal = new THREE.MeshBasicMaterial({
        color: 0xe2b857, transparent: true, opacity: 0.9, depthTest: true, depthWrite: false
      });
      const cerceve = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.095), cerceveMal);
      cerceve.position.z = -0.002;
      cerceve.renderOrder = 997;
      this.canBariGrup.add(cerceve);
      this._cerceveMal = cerceveMal;
    }

    this._arkaMal = arkaMal;
    this.kok.add(this.canBariGrup);
  }

  /* ------------------------------------------------------------
     İsabet kutuları
     ------------------------------------------------------------ */
  _kutularKur() {
    const b = this.boyCarpan;
    // yerel (model uzayı) kutular
    this.kutular = [
      { bolge: 'kafa', min: new THREE.Vector3(-0.12, 1.59, -0.13), max: new THREE.Vector3(0.12, 1.86, 0.13) },
      { bolge: 'govde', min: new THREE.Vector3(-0.25, 0.8, -0.18), max: new THREE.Vector3(0.25, 1.56, 0.19) },
      { bolge: 'kol', min: new THREE.Vector3(-0.38, 1.0, -0.16), max: new THREE.Vector3(0.38, 1.5, 0.16) },
      { bolge: 'bacak', min: new THREE.Vector3(-0.24, 0.0, -0.18), max: new THREE.Vector3(0.24, 0.86, 0.18) }
    ].map((k) => ({
      bolge: k.bolge,
      min: k.min,          // model uzayı (ölçek kök nesnede)
      max: k.max,
      kutu: new THREE.Box3()
    }));
    this._tersMatris = new THREE.Matrix4();
    this._yerelIsin = new THREE.Ray();
    this._kesisim = new THREE.Vector3();
    this._kapsulAlt = new THREE.Vector3();
    this._kapsulYon = new THREE.Vector3();
    this._kapsulNokta = new THREE.Vector3();
    this._isinNokta = new THREE.Vector3();
    this._kapsulFark = new THREE.Vector3();
  }

  /**
   * Işın kesişimi. Model uzayına çevirip kutularla test eder.
   * @returns {{nokta, normal, mesafe, bolge}|null}
   */
  isinKesisimi(isin, kaynak) {
    if (!this.canli) return null;
    // kaba küre testi
    const merkez = this.konum.clone();
    merkez.y += 1.0 * this.boyCarpan;
    const kureR = 1.35 * this.boyCarpan;
    const fark = merkez.clone().sub(isin.ray.origin);
    const izdusum = fark.dot(isin.ray.direction);
    if (izdusum < -kureR) return null;
    const dik2 = fark.lengthSq() - izdusum * izdusum;
    if (dik2 > kureR * kureR) return null;

    // model uzayına çevir
    this.kok.updateWorldMatrix(true, false);
    this._tersMatris.copy(this.kok.matrixWorld).invert();
    this._yerelIsin.copy(isin.ray).applyMatrix4(this._tersMatris);

    let enIyi = null;
    const siraliBolgeler = ['kafa', 'govde', 'kol', 'bacak'];
    for (const bolgeAdi of siraliBolgeler) {
      const k = this.kutular.find((x) => x.bolge === bolgeAdi);
      if (!k) continue;
      k.kutu.set(k.min, k.max);
      const nokta = this._yerelIsin.intersectBox(k.kutu, this._kesisim);
      if (!nokta) continue;
      const dunyaNokta = nokta.clone().applyMatrix4(this.kok.matrixWorld);
      const mesafe = dunyaNokta.distanceTo(isin.ray.origin);
      if (mesafe > isin.far) continue;
      if (!enIyi || mesafe < enIyi.mesafe - 0.08) {
        enIyi = {
          nokta: dunyaNokta,
          normal: isin.ray.direction.clone().negate(),
          mesafe, bolge: bolgeAdi
        };
      }
    }
    if (!enIyi) {
      const taban = this._kapsulAlt.set(
        this.konum.x,
        this.konum.y + 0.18 * this.boyCarpan,
        this.konum.z
      );
      const uzunluk = 1.52 * this.boyCarpan;
      const eksen = this._kapsulYon.set(0, uzunluk, 0);
      const kaynakVektor = this._kapsulFark.subVectors(isin.ray.origin, taban);
      const yon = isin.ray.direction;
      const b = yon.dot(eksen);
      const d = yon.dot(kaynakVektor);
      const e = eksen.dot(kaynakVektor);
      const payda = uzunluk * uzunluk - b * b;
      let segmentOrani = payda > 1e-8
        ? THREE.MathUtils.clamp((e - b * d) / payda, 0, 1)
        : THREE.MathUtils.clamp(e / (uzunluk * uzunluk), 0, 1);
      const segmentNoktasi = this._kapsulNokta.copy(taban).addScaledVector(eksen, segmentOrani);
      const isinMesafesi = Math.max(0, yon.dot(this._kapsulFark.copy(segmentNoktasi).sub(isin.ray.origin)));
      const isinNoktasi = this._isinNokta.copy(isin.ray.origin).addScaledVector(yon, isinMesafesi);
      const yaricap = 0.31 * this.boyCarpan;
      if (isinMesafesi <= isin.far && isinNoktasi.distanceToSquared(segmentNoktasi) <= yaricap * yaricap) {
        const yukseklik = segmentOrani * 1.52;
        enIyi = {
          nokta: isinNoktasi.clone(),
          normal: yon.clone().negate(),
          mesafe: isinMesafesi,
          bolge: yukseklik > 1.38 ? 'kafa' : yukseklik < 0.62 ? 'bacak' : 'govde'
        };
      }
    }
    return enIyi;
  }

  /* ------------------------------------------------------------
     Doğma / hasar / ölüm
     ------------------------------------------------------------ */
  dogur(konum) {
    this.konum.copy(konum);
    this.konum.y = this.dunya.zemin(konum.x, konum.y ?? 0, konum.z);
    this.kok.position.copy(this.konum);
    this.canli = true;
    this.can = this.enFazlaCan;
    this.durum = DURUM.YAKLASIYOR;
    /* Havuzdan yeniden kullanılan düşmanda da sıfırlanmalı;
       yoksa bastırılma NaN'a düşüp bütün davranışı bozuyor. */
    this.bastirilma = 0;
    this.sarjorKalan = 18 + Math.floor(Math.random() * 10);
    this.sarjorDegistiriyor = 0;
    this._oncekiX = konum.x; this._oncekiZ = konum.z;
    this._kacinmaSure = 0; this._kacinmaYon = 1; this._takiliSure = 0;
    this._gorus = false; this._gorusSayac = 0;
    this._tikanma = 0; this._zorlaGecis = false; this._sonZ = konum.z; this._ilerlemeSayac = 0;
    this.kok.visible = true;
    this.kok.rotation.set(0, 0, 0);
    this.yaw = Math.PI;  // kuzeye (bizim tarafa) bakıyor
    this._hedefSec();
  }

  hasarAl(miktar, bolge = 'govde', yon = null, kaynakSilah = 'm416') {
    if (!this.canli) return { oldurdu: false, hasar: 0 };
    if (!Number.isFinite(miktar) || miktar <= 0) return { oldurdu: false, hasar: 0 };
    const uygulanan = Math.min(this.can, miktar);
    this.can = Math.max(0, this.can - uygulanan);
    this.vuruldu = 0.18;
    this.sasirma = Math.min(1, this.sasirma + 0.3);
    this.sonGoruldu = 0;

    // vurulunca: sipere kaç, kanat değiştir, bastırma ateşine geç
    if (this.can > 0) {
      const canOran = this.can / this.enFazlaCan;
      if (this.durum === DURUM.YAKLASIYOR && Math.random() < 0.62) this._sipereGit();
      // canı azaldıysa kanadı değiştirip dolanmaya çalışır
      if (canOran < 0.5 && Math.random() < 0.35) {
        this._kusatmaYon = -(this._kusatmaYon ?? 1);
        this._kusatmaAcisi = rastgele(0.6, 1.3) * this._kusatmaYon;
        this._kusatmaHedefi = null;
      }
      // bir sonraki atışını hızlandır (karşılık verir)
      this.atesSayaci = Math.min(this.atesSayaci, rastgele(0.15, 0.45));
    }

    if (this.can <= 0) {
      this.oldur(yon, bolge, kaynakSilah);
      return { oldurdu: true, hasar: uygulanan, bolge };
    }
    return { oldurdu: false, hasar: uygulanan, bolge };
  }

  oldur(yon = null, bolge = 'govde', kaynakSilah = 'm416') {
    if (!this.canli) return;
    this.canli = false;
    this.durum = DURUM.OLU;
    this.olumZamani = 0;
    this.olumYonu = yon ? yon.clone() : new THREE.Vector3(0, 0, 1);
    this.olumBolgesi = bolge;
    this.canBariGrup.visible = false;
    this.hiz.set(0, 0, 0);
    // devrilme yönü
    this._devrilmeEksen = new THREE.Vector3(this.olumYonu.z, 0, -this.olumYonu.x).normalize();
    if (this._devrilmeEksen.lengthSq() < 0.01) this._devrilmeEksen.set(1, 0, 0);
    this._devrilmeHizi = rastgele(2.6, 4.2);
  }

  /* ------------------------------------------------------------
     Yapay zekâ
     ------------------------------------------------------------ */
  _hedefSec() {
    // sınırı geçme noktası, sonra sızma çizgisi
    if (this.konum.z < SINIR_Z - 2) {
      this.dunya.gecisNoktasi(this.konum.x, this.hedefNokta);
    } else if (this._kusatmaHedefi) {
      this.hedefNokta.copy(this._kusatmaHedefi);
    } else {
      this.hedefNokta.set(
        this.konum.x + isaretliRastgele(14),
        0, SIZMA_Z + 6
      );
      this.hedefNokta.y = this.dunya.zemin(this.hedefNokta.x, this.konum.y, this.hedefNokta.z);
    }
  }

  /**
   * Kuşatma: oyuncuya doğrudan yürümek yerine yandan dolan.
   * Her düşman kendi kanadını seçer, böylece grup açılır.
   */
  _kusatmaPlani(oyuncu) {
    if (this._kusatmaYon === undefined) {
      this._kusatmaYon = Math.random() < 0.5 ? -1 : 1;
      this._kusatmaAcisi = rastgele(0.55, 1.25) * this._kusatmaYon;
      this._kusatmaMesafe = rastgele(14, 30);
    }
    const o = oyuncu.konum;
    const dx = this.konum.x - o.x, dz = this.konum.z - o.z;
    const m = Math.hypot(dx, dz) || 1;
    const a = Math.atan2(dx, dz) + this._kusatmaAcisi * 0.4;
    const hedefM = Math.max(this._kusatmaMesafe * 0.6, Math.min(m - 6, this._kusatmaMesafe));
    const h = this._kusatmaHedefi ?? (this._kusatmaHedefi = new THREE.Vector3());
    h.set(o.x + Math.sin(a) * hedefM, 0, o.z + Math.cos(a) * hedefM);
    h.y = this.dunya.zemin(h.x, this.konum.y, h.z);
    return h;
  }

  /**
   * Yakınından mermi geçti: asker bastırılır.
   * @param {number} siddet 0..1
   */
  bastirmaUygula(siddet, kaynak = null) {
    if (!this.canli) return;
    this.bastirilma = Math.min(1, this.bastirilma + siddet * 0.55);
    if (kaynak) this._sonBastiran = kaynak;
    /* Ateş altında kalan asker açıktaysa derhal sipere atar. */
    if (this.bastirilma > 0.5 && this.durum !== DURUM.SIPERDE && Math.random() < 0.5) {
      this._sipereGit();
    }
  }

  _sipereGit() {
    const s = this.dunya.yakinSiper(this.konum, 4, 34);
    if (s) {
      this.siper = s;
      this.hedefNokta.copy(s.konum);
      this.durum = DURUM.SIPERDE;
      this.durumSuresi = 0;
    }
  }

  _gorusVar(oyuncu, dt) {
    const oyuncuKonum = oyuncu.konum;
    const mesafe = this.konum.distanceTo(oyuncuKonum);
    if (mesafe > this.tur.menzil * 1.5) { this._gorus = false; return false; }

    // pahalı test: saniyede ~6 kez
    this._gorusSayac = (this._gorusSayac ?? 0) - dt;
    if (this._gorusSayac > 0) return this._gorus ?? false;
    this._gorusSayac = rastgele(0.13, 0.2);

    const goz = this._gozNokta ?? (this._gozNokta = new THREE.Vector3());
    goz.copy(this.konum); goz.y += 1.55 * this.boyCarpan;
    const hedef = this._hedefGoz ?? (this._hedefGoz = new THREE.Vector3());
    hedef.copy(oyuncuKonum); hedef.y += (oyuncu.gozYuksekligi ?? 1.62) * 0.85;
    this._gorus = this.dunya.gorusAcikMi(goz, hedef);
    return this._gorus;
  }

  /**
   * Engele takılmayı çözer: ilerlemek isteyip ilerleyemiyorsa
   * bir süre yana kayar (engelin etrafından dolanır).
   */
  /** Bir yön gerçekten açık mı? Kısa mesafede görüş hattı testi. */
  _yonAcikMi(yonX, yonZ, mesafe = 2.6) {
    const a = this._bakA ?? (this._bakA = new THREE.Vector3());
    const b = this._bakB ?? (this._bakB = new THREE.Vector3());
    a.set(this.konum.x, this.konum.y + 0.9, this.konum.z);
    b.set(this.konum.x + yonX * mesafe, this.konum.y + 0.9, this.konum.z + yonZ * mesafe);
    return this.dunya.gorusAcikMi(a, b);
  }

  _engelKacinma(dt, hedefeYon) {
    const gercek = Math.hypot(this.konum.x - this._oncekiX, this.konum.z - this._oncekiZ) / Math.max(dt, 1e-4);
    const istenen = Math.hypot(this.hiz.x, this.hiz.z);
    this._oncekiX = this.konum.x; this._oncekiZ = this.konum.z;

    const sag = this._kacSag ?? (this._kacSag = new THREE.Vector3());

    if (this._kacinmaSure > 0) {
      this._kacinmaSure -= dt;
    } else if (istenen > 0.8 && gercek < istenen * 0.4) {
      this._takiliSure = (this._takiliSure ?? 0) + dt;
      if (this._takiliSure > 0.3) {
        /* Yazı tura atmak yerine İKİ YANI DA YOKLA; açık olanı seç.
           Eskiden rastgele seçtiği için duvar boyunca ileri geri
           sekip saçma yerlerde dolaşıyordu. */
        const solAcik = this._yonAcikMi(-hedefeYon.z, hedefeYon.x);
        const sagAcik = this._yonAcikMi(hedefeYon.z, -hedefeYon.x);
        if (solAcik && !sagAcik) this._kacinmaYon = 1;
        else if (sagAcik && !solAcik) this._kacinmaYon = -1;
        else if (!solAcik && !sagAcik) {
          /* iki yan da kapalı: geri çekil */
          this._kacinmaYon = this._kacinmaYon ?? 1;
          this._geriSure = 0.5;
        } else if (this._kacinmaYon === undefined || this._kacinmaSure <= 0) {
          this._kacinmaYon = Math.random() < 0.5 ? 1 : -1;
        }
        this._kacinmaSure = rastgele(1.1, 2.0);
        this._takiliSure = 0;
        this._uzunTakilma = (this._uzunTakilma ?? 0) + 1;
      }
    } else {
      this._takiliSure = Math.max(0, (this._takiliSure ?? 0) - dt * 2);
      this._uzunTakilma = Math.max(0, (this._uzunTakilma ?? 0) - dt * 0.4);
    }

    if (this._geriSure > 0) {
      this._geriSure -= dt;
      hedefeYon.multiplyScalar(-0.6);
      sag.set(-hedefeYon.z, 0, hedefeYon.x).multiplyScalar(this._kacinmaYon);
      hedefeYon.addScaledVector(sag, 1.0).normalize();
      return;
    }

    if (this._kacinmaSure > 0) {
      sag.set(-hedefeYon.z, 0, hedefeYon.x).multiplyScalar(this._kacinmaYon);
      hedefeYon.addScaledVector(sag, 1.45).normalize();
    }

    /* Son çare: arka arkaya 4 kez takıldıysa gerçekten sıkışmıştır.
       En yakın açık noktaya kaydır. */
    if ((this._uzunTakilma ?? 0) >= 4) {
      this._uzunTakilma = 0;
      this._sikismayiCoz();
    }
  }

  /** Sıkışan düşmanı çevresindeki en yakın açık noktaya taşır. */
  _sikismayiCoz() {
    const dene = this._cozV ?? (this._cozV = new THREE.Vector3());
    for (let halka = 1; halka <= 3; halka++) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + halka;
        dene.set(this.konum.x + Math.cos(a) * halka * 1.6, 0,
                 this.konum.z + Math.sin(a) * halka * 1.6);
        dene.y = this.dunya.zemin(dene.x, this.konum.y, dene.z);
        const once = { x: dene.x, z: dene.z };
        this.dunya.carpismaCoz(dene, 0.42 * this.boyCarpan, 1.8 * this.boyCarpan, 0.55);
        if (Math.abs(dene.x - once.x) + Math.abs(dene.z - once.z) < 0.02) {
          this.konum.copy(dene);
          this.hiz.set(0, 0, 0);
          this._kacinmaSure = 0;
          this._takiliSure = 0;
          return true;
        }
      }
    }
    return false;
  }

  guncelle(dt, baglam) {
    const { oyuncu, zaman } = baglam;

    if (!this.canli) {
      this._olumAnimasyonu(dt);
      return;
    }

    this.vuruldu = Math.max(0, this.vuruldu - dt);
    this.sasirma = Math.max(0, this.sasirma - dt * 0.6);
    this.durumSuresi += dt;
    /* Bastırma yavaş söner: ateş kesilince asker hemen
       toparlanmaz, birkaç saniye siperde kalır. */
    this.bastirilma = Math.max(0, this.bastirilma - dt * 0.33);
    if (this.sarjorDegistiriyor > 0) {
      this.sarjorDegistiriyor -= dt;
      if (this.sarjorDegistiriyor <= 0) {
        this.sarjorKalan = 18 + Math.floor(Math.random() * 12);
      }
    }
    const bastirilmis = this.bastirilma > 0.42;

    const oyuncuKonum = oyuncu.konum;
    const mesafe = this.konum.distanceTo(oyuncuKonum);
    this.oyuncuyuGoruyor = this._gorusVar(oyuncu, dt);

    /* ---- durum geçişleri ---- */
    if (this.tur.intihar) {
      // bombacı: doğruca oyuncuya koşar
      this.durum = DURUM.SALDIRI;
      this.hedefNokta.copy(oyuncuKonum);
      if (mesafe < this.tur.menzil) {
        this._patla(baglam);
        return;
      }
    } else if (this.durum === DURUM.SIPERDE) {
      // siperden bastırma ateşi: görüş olmasa bile ara ara ateş eder
      if (this.oyuncuyuGoruyor && this.sarjorDegistiriyor <= 0) {
        this.atesSayaci -= dt;
        if (this.atesSayaci <= 0) {
          /* Siperden kısa seri: bastırılmışsa daha seyrek ve
             daha isabetsiz ateş eder — başını kaldıramıyor. */
          this.atesSayaci = rastgele(this.tur.atisAraligi[0], this.tur.atisAraligi[1])
            * (bastirilmis ? 1.6 : 0.75);
          this._atesEt(baglam, mesafe);
        }
      }
      /* Bastırılmışken siperden çıkmaz. */
      if (!bastirilmis && this.durumSuresi > rastgele(1.6, 3.4)) {
        this.durum = DURUM.YAKLASIYOR;
        this.durumSuresi = 0;
        this._hedefSec();
      }
    } else if (this.oyuncuyuGoruyor && !this._zorlaGecis && mesafe < this.tur.menzil && this.durum !== DURUM.ATES) {
      if (Math.random() < 0.85) {
        this.durum = DURUM.ATES;
        this.durumSuresi = 0;
        /* Açıkta durup ateş etmek yerine önce sipere girer.
           Eskiden bu ihtimal %45'ti; askerler düzlükte dikilip
           birbiri ardına vuruluyordu. */
        if (Math.random() < 0.88) this._sipereGit();
      }
    } else if (this.durum === DURUM.ATES) {
      if (!this.oyuncuyuGoruyor || mesafe > this.tur.menzil * 1.2 || this.durumSuresi > rastgele(2.2, 4.5)) {
        this.durum = DURUM.YAKLASIYOR;
        this.durumSuresi = 0;
        this._hedefSec();
      }
    }

    /* ---- kuşatma: sınırı geçtiyse oyuncuyu yandan sar ---- */
    if (this.konum.z > SINIR_Z - 1 && !this._zorlaGecis && this.tur.silah !== 'yok') {
      this._kusatmaSayac = (this._kusatmaSayac ?? 0) - dt;
      if (this._kusatmaSayac <= 0) {
        this._kusatmaSayac = rastgele(1.2, 2.4);
        this._kusatmaPlani(oyuncu);
        if (this.durum === DURUM.YAKLASIYOR) this.hedefNokta.copy(this._kusatmaHedefi);
      }
    } else {
      this._kusatmaHedefi = null;
    }

    /* ---- hedef tazeleme ---- */
    if (this.konum.distanceTo(this.hedefNokta) < 3.2) this._hedefSec();

    /* ---- ilerleme denetimi: tellerin arkasında takılıp kalmasın ---- */
    if (this.konum.z < SINIR_Z - 1) {
      this._ilerlemeSayac = (this._ilerlemeSayac ?? 0) + dt;
      if (this._ilerlemeSayac > 1) {
        const kazanc = this.konum.z - (this._sonZ ?? this.konum.z);
        this._sonZ = this.konum.z;
        this._ilerlemeSayac = 0;
        if (kazanc < 0.35) this._tikanma = (this._tikanma ?? 0) + 1;
        else this._tikanma = 0;
      }
      // İki denetim aralığı boyunca ilerleyemiyorsa geçidi yeniden bul.
      if ((this._tikanma ?? 0) >= 2) {
        this.dunya.gecisNoktasi(this.konum.x, this.hedefNokta);
        this.durum = DURUM.YAKLASIYOR;
        this._zorlaGecis = true;
      }
      if (this._zorlaGecis && this.konum.z > SINIR_Z - 1.5) {
        this._zorlaGecis = false;
        this._tikanma = 0;
      }
    } else {
      this._tikanma = 0;
      this._zorlaGecis = false;
    }

    /* ---- hareket ---- */
    const hedefeYon = (this._hedefeYonV ?? (this._hedefeYonV = new THREE.Vector3()))
      .subVectors(this.hedefNokta, this.konum);
    hedefeYon.y = 0;
    const hedefMesafe = hedefeYon.length();
    if (hedefMesafe > 0.001) hedefeYon.divideScalar(hedefMesafe);

    this._engelKacinma(dt, hedefeYon);

    /* --- birbirinden ayrışma ---
       Düşmanlar tek sıra hâlinde üst üste binip aynı noktaya
       yığılıyor, toplu hedef oluyorlardı. Yakındaki arkadaşını
       iten küçük bir kuvvet yayılmayı sağlar. */
    const komsular = baglam.dusmanlar;
    if (komsular && komsular.length > 1) {
      this._ayrismaSayac = (this._ayrismaSayac ?? 0) - dt;
      if (this._ayrismaSayac <= 0) {
        this._ayrismaSayac = 0.25;
        const it = this._itmeV ?? (this._itmeV = new THREE.Vector3());
        it.set(0, 0, 0);
        let sayi = 0;
        for (const k of komsular) {
          if (k === this || !k.canli) continue;
          const dx = this.konum.x - k.konum.x, dz = this.konum.z - k.konum.z;
          const u2 = dx * dx + dz * dz;
          if (u2 > 6.25 || u2 < 1e-4) continue;    // 2.5 m
          const u = Math.sqrt(u2);
          it.x += dx / u * (2.5 - u);
          it.z += dz / u * (2.5 - u);
          if (++sayi >= 4) break;
        }
        this._ayrismaKuvvet = it.clone().multiplyScalar(0.55);
      }
      if (this._ayrismaKuvvet) {
        hedefeYon.x += this._ayrismaKuvvet.x;
        hedefeYon.z += this._ayrismaKuvvet.z;
        const u = Math.hypot(hedefeYon.x, hedefeYon.z);
        if (u > 0.001) { hedefeYon.x /= u; hedefeYon.z /= u; }
      }
    }

    let hizCarpani = 1;
    if (this.durum === DURUM.ATES) hizCarpani = 0.22;
    if (this.durum === DURUM.SIPERDE) hizCarpani = this.durumSuresi < 1 ? 1.1 : 0.0;
    if (this.durum === DURUM.SALDIRI) hizCarpani = 1.25;
    /* Ateş altındaki asker koşarak açığa çıkmaz; ya sipere
       atılır ya da sürünerek ilerler. */
    if (bastirilmis) hizCarpani *= this.durum === DURUM.SIPERDE ? 1 : 0.42;
    // dalga ilerledikçe hızlanma
    const dalgaHiz = 1 + Math.min(0.42, (this.dalga - 1) * 0.022);

    const hedefHiz = this.tur.hiz * this.hizCarpan * hizCarpani * dalgaHiz;
    this.hiz.x = yaklas(this.hiz.x, hedefeYon.x * hedefHiz, 6, dt);
    this.hiz.z = yaklas(this.hiz.z, hedefeYon.z * hedefHiz, 6, dt);

    // yan kaçınma (zikzak) — vurulmayı zorlaştırır
    if (this.durum === DURUM.YAKLASIYOR || this.durum === DURUM.SALDIRI) {
      const zikzak = Math.sin(zaman * 1.9 + this.yurumeFazi * 3) * 0.9;
      const sag = (this._sagV ?? (this._sagV = new THREE.Vector3()))
        .set(-hedefeYon.z, 0, hedefeYon.x);
      this.hiz.addScaledVector(sag, zikzak * dt * 7);
    }

    this.konum.x += this.hiz.x * dt;
    this.konum.z += this.hiz.z * dt;
    /* Arazi değil ZEMİN: bina/karakol döşemesi, sığınak tabanı ve
       pist de hesaba katılır. Düşman eskiden binanın içinde arazi
       kotunda yürüdüğü için döşemenin içine gömülüyordu. */
    this.konum.y = this.dunya.zemin(this.konum.x, this.konum.y, this.konum.z);
    /* basamak payı: eşik, bordür ve alçak engeller düşmanı
       kilitlemesin (dostlarda zaten 0.55 kullanılıyordu) */
    this.dunya.carpismaCoz(this.konum, 0.42 * this.boyCarpan, 1.8 * this.boyCarpan, 0.55);

    /* ---- sızma kontrolü ---- */
    if (!this.sizdi && this.konum.z > SIZMA_Z) {
      this.sizdi = true;
      baglam.sizmaOldu?.(this);
    }

    /* ---- yön ---- */
    if (this.durum === DURUM.ATES || this.durum === DURUM.SALDIRI) {
      this.hedefYaw = Math.atan2(oyuncuKonum.x - this.konum.x, oyuncuKonum.z - this.konum.z);
    } else if (Math.hypot(this.hiz.x, this.hiz.z) > 0.3) {
      this.hedefYaw = Math.atan2(this.hiz.x, this.hiz.z);
    }
    // açı farkını kısa yoldan kapat
    let fark = this.hedefYaw - this.yaw;
    while (fark > Math.PI) fark -= Math.PI * 2;
    while (fark < -Math.PI) fark += Math.PI * 2;
    this.yaw += fark * Math.min(1, dt * 7);

    /* ---- ateş ---- */
    if (this.durum === DURUM.ATES && this.oyuncuyuGoruyor && !this._zorlaGecis && this.tur.silah !== 'yok') {
      this.atesSayaci -= dt;
      if (this.atesSayaci <= 0) {
        this._atesEt(baglam, mesafe);
        this.atesSayaci = rastgele(this.tur.atisAraligi[0], this.tur.atisAraligi[1])
          / (1 + Math.min(0.5, (this.dalga - 1) * 0.02));
      }
    }

    /* ---- bakış / nişan ---- */
    if (this.oyuncuyuGoruyor) {
      const d = this._bakisV ?? (this._bakisV = new THREE.Vector3());
      d.subVectors(oyuncuKonum, this.konum);
      this._bakisYaw = Math.atan2(d.x, d.z);
      const yatay = Math.hypot(d.x, d.z);
      this._bakisEgim = -Math.atan2((oyuncuKonum.y + 1.5) - (this.konum.y + 1.6), Math.max(yatay, 0.4));
      this._nisanEgim = this._bakisEgim;
    } else {
      this._bakisYaw = this.yaw;
      this._bakisEgim = 0;
      this._nisanEgim = 0;
    }

    /* ---- uzakta gölge üretme ---- */
    this._golgeSayac = (this._golgeSayac ?? 0) - dt;
    if (this._golgeSayac <= 0) {
      this._golgeSayac = 0.5;
      const yakin = mesafe < 42;
      if (yakin !== this._golgeAcik) {
        this._golgeAcik = yakin;
        for (const n of this._golgeAglar) n.castShadow = yakin;
      }
    }

    /* ---- görünürlük ve gölge maliyeti ---- */
    this._lodSayac = (this._lodSayac ?? 0) - dt;
    if (this._lodSayac <= 0) {
      this._lodSayac = 0.25;
      const kam = baglam.kamera?.position;
      if (kam) {
        const d2 = this.konum.distanceToSquared(kam);
        const golge = d2 < 2500;            // 50 m
        if (this._golgeAcik !== golge) {
          this._golgeAcik = golge;
          this.kok.traverse((n) => { if (n.isMesh) n.castShadow = golge; });
        }
        const gorunur = d2 < (baglam.cizimMesafesi ?? 400) ** 2;
        if (this.kok.visible !== gorunur) this.kok.visible = gorunur;
        // ayrıntı seviyesi
        const detay = d2 < 484;              // 22 m
        if (this._detayAcik !== detay && this._detaylar) {
          this._detayAcik = detay;
          for (const n of this._detaylar) n.visible = detay;
        }
      }
    }

    /* ---- animasyon ---- */
    this._animasyonLOD(dt, zaman, mesafe);

    /* ---- sahne güncelleme ---- */
    this.kok.position.copy(this.konum);
    this.kok.rotation.y = this.yaw;

    /* ---- can barı ---- */
    this._canBariGuncelle(baglam, dt);
  }

  _atesEt(baglam, mesafe) {
    const z = ayarlar.zorluk;
    const oyuncu = baglam.oyuncu;
    /* Şarjör: belli sayıda atıştan sonra siperde doldurur.
       Eskiden sonsuz mermiyle kesintisiz ateş ediyorlardı. */
    if (this.sarjorDegistiriyor > 0) return;
    if (--this.sarjorKalan <= 0) {
      this.sarjorDegistiriyor = rastgele(2.0, 3.2);
      if (this.durum !== DURUM.SIPERDE) this._sipereGit();
      ses.sarjor?.('cikar', this.konum);
      return;
    }

    // namlu alevi ve ses
    const namluDunya = new THREE.Vector3();
    if (this.namluNoktasi) this.namluNoktasi.getWorldPosition(namluDunya);
    else namluDunya.copy(this.konum).setY(this.konum.y + 1.4);
    ses.atis(this.tur.silah === 'nisanci' ? 'tufek' : 'tufek', namluDunya);
    baglam.dusmanAtesi?.(this, namluDunya);

    // isabet olasılığı: zorluk × tür × mesafe × hareket
    const temel = z.dusmanIsabet * this.tur.isabet;
    const mesafeCezasi = kistir(1 - (mesafe / this.tur.menzil) * 0.55, 0.3, 1);
    const hareketCezasi = oyuncu.yatayHiz > 3 ? 0.72 : 1;
    const egilmeCezasi = oyuncu.egilmeOrani > 0.6 ? 0.78 : 1;
    // yere yatan oyuncu çok daha küçük hedef
    const yatmaCezasi = 1 - (oyuncu.yatmaOrani ?? 0) * 0.45;
    const dalgaBonus = 1 + Math.min(0.85, (this.dalga - 1) * 0.035);
    /* Ateş altındaki asker nişan alamaz. */
    const bastirmaCezasi = 1 - this.bastirilma * 0.62;
    const sans = kistir(temel * mesafeCezasi * hareketCezasi * egilmeCezasi
      * yatmaCezasi * dalgaBonus * bastirmaCezasi, 0.03, 0.95);

    if (Math.random() < sans) {
      const hasar = this.tur.hasar * z.dusmanHasar * rastgele(0.85, 1.18)
        * (1 + Math.min(0.9, (this.dalga - 1) * 0.04));
      oyuncu.hasarAl(hasar, this.konum.clone(), 'mermi');
    } else {
      // ıskalayan mermi sesi (yakından geçti)
      baglam.iskaladi?.(this);
    }
  }

  _patla(baglam) {
    const oyuncu = baglam.oyuncu;
    const mesafe = this.konum.distanceTo(oyuncu.konum);
    const yaricap = this.tur.patlamaYaricap ?? 7;
    if (mesafe < yaricap) {
      const dususe = 1 - kistir(mesafe / yaricap, 0, 1);
      const hasar = (this.tur.patlamaHasar ?? 55) * dususe * ayarlar.zorluk.dusmanHasar;
      oyuncu.hasarAl(hasar, this.konum.clone(), 'patlama');
      oyuncu.sarsintiEkle(1.6 * dususe);
    }
    ses.patlama(this.konum, 1.1);
    baglam.patlama?.(this.konum.clone(), yaricap);
    this.can = 0;
    this.oldur(new THREE.Vector3(0, 1, 0), 'govde', 'patlama');
    this.kok.visible = false;
  }

  _animasyon(dt, zaman) {
    const hizMiktar = Math.hypot(this.hiz.x, this.hiz.z);
    const yurume = kistir(hizMiktar / 3.5, 0, 1.4);
    this.yurumeFazi += dt * (6.5 + hizMiktar * 1.35);

    const salinim = Math.sin(this.yurumeFazi) * yurume;
    const salinim2 = Math.cos(this.yurumeFazi) * yurume;

    // bacaklar
    this.bacaklar.sol.kalca.rotation.x = salinim * 0.72;
    this.bacaklar.sag.kalca.rotation.x = -salinim * 0.72;
    this.bacaklar.sol.diz.rotation.x = Math.max(0, -salinim * 0.8) + 0.06;
    this.bacaklar.sag.diz.rotation.x = Math.max(0, salinim * 0.8) + 0.06;

    // gövde hafif yukarı-aşağı
    this.govde.position.y = Math.abs(salinim2) * 0.035;
    this.govde.rotation.z = salinim * 0.035;

    // kollar: silahı iki elle kavrar (IK)
    const atesDurusu = (this.durum === DURUM.ATES || this.durum === DURUM.SIPERDE) ? 1 : 0;
    this._atesDurusu = yaklas(this._atesDurusu ?? 0, atesDurusu, 7, dt);
    const a = this._atesDurusu;

    if (this.tur.silah !== 'yok' && this.silahTasiyici) {
      // taşıma duruşu: koşarken silah aşağıda ve yana yatık,
      // ateş duruşunda omuza alınmış ve ileri doğrultulmuş
      const t = this.silahTasiyici;
      t.position.set(
        karistir(0.15, 0.1, a),
        karistir(1.1, 1.43, a) + Math.sin(this.yurumeFazi) * 0.012 * yurume,
        karistir(0.14, 0.17, a)
      );
      t.rotation.set(
        karistir(0.42, this._nisanEgim ?? 0, a) - salinim * 0.05 * (1 - a),
        karistir(-0.55, -0.1, a),
        karistir(0.5, 0.05, a)
      );
      t.updateMatrix();

      // tutuş noktalarını gövde uzayına taşı
      const hSag = this._hSag ?? (this._hSag = new THREE.Vector3());
      const hSol = this._hSol ?? (this._hSol = new THREE.Vector3());
      hSag.copy(this._tutusSag).applyMatrix4(t.matrix);
      hSol.copy(this._tutusSol).applyMatrix4(t.matrix);
      this._koluHedefe('sag', hSag);
      this._koluHedefe('sol', hSol);
      // eller silahı kavrar: bilek dönüşü
      this.kollar.sag.el.rotation.set(0.5, 0, 0);
      this.kollar.sol.el.rotation.set(0.7, 0, 0);
    } else {
      // bombacı: kollar yukarıda koşar
      this.kollar.sag.omuz.rotation.set(-2.3 + salinim * 0.25, 0, 0.2);
      this.kollar.sol.omuz.rotation.set(-2.3 - salinim * 0.25, 0, -0.2);
      this.kollar.sag.dirsek.rotation.x = -0.5;
      this.kollar.sol.dirsek.rotation.x = -0.5;
      if (this.ikazIsigi) {
        this.ikazIsigi.material.color.setHex(Math.sin(zaman * 14) > 0 ? 0xff2200 : 0x330000);
      }
    }

    // kafa: hedefe bakar
    if (this._bakisYaw !== undefined) {
      const fark = ((this._bakisYaw - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      this.kafaGrup.rotation.y = yaklas(this.kafaGrup.rotation.y, kistir(fark, -0.8, 0.8), 8, dt);
      this.kafaGrup.rotation.x = yaklas(this.kafaGrup.rotation.x, kistir(this._bakisEgim ?? 0, -0.5, 0.5), 8, dt);
    }

    // vurulma tepkisi
    if (this.vuruldu > 0) {
      const t = this.vuruldu / 0.18;
      this.govde.rotation.x = -t * 0.18;
      this.govde.position.z = -t * 0.06;
    } else {
      this.govde.rotation.x = yaklas(this.govde.rotation.x, 0, 11, dt);
      this.govde.position.z = yaklas(this.govde.position.z, 0, 11, dt);
    }
  }

  _animasyonLOD(dt, zaman, mesafe) {
    if (!this.kok.visible) {
      this._animasyonBirikim = 0;
      return;
    }

    const aralik = mesafe > 100 ? 1 / 12 : mesafe > 42 ? 1 / 20 : 0;
    if (!aralik) {
      this._animasyonBirikim = 0;
      this._animasyon(dt, zaman);
      return;
    }

    this._animasyonBirikim = (this._animasyonBirikim ?? 0) + dt;
    if (this._animasyonBirikim >= aralik) {
      this._animasyon(this._animasyonBirikim, zaman);
      this._animasyonBirikim = 0;
    }
  }

  _olumAnimasyonu(dt) {
    this.olumZamani += dt;
    const t = Math.min(1, this.olumZamani / 0.9);
    // devrilme
    const aci = (Math.PI / 2) * (1 - Math.pow(1 - t, 2.6));
    /* Eskiden her karede, her ceset için iki Vector3 ve bir
       Quaternion yaratılıyordu. Yoğun dalgada bu tek başına
       düzenli çöp toplama (ve takılma) sebebiydi. */
    const eksen = this._devrilmeEksen
      ?? (this._devrilmeEksen = new THREE.Vector3(1, 0, 0));
    const yEksen = OLUM_Y_EKSEN;
    const yQ = this._olumQ ?? (this._olumQ = new THREE.Quaternion());
    this.kok.quaternion.setFromAxisAngle(eksen, aci);
    yQ.setFromAxisAngle(yEksen, this.yaw);
    this.kok.quaternion.premultiply(yQ);

    // bacak/kol gevşemesi
    const gevse = 1 - t;
    this.bacaklar.sol.kalca.rotation.x *= gevse;
    this.bacaklar.sag.kalca.rotation.x *= gevse;
    this.kollar.sol.omuz.rotation.x = karistir(this.kollar.sol.omuz.rotation.x, 0.4, dt * 4);
    this.kollar.sag.omuz.rotation.x = karistir(this.kollar.sag.omuz.rotation.x, 0.4, dt * 4);

    // yerin içine kayma (bir süre sonra)
    if (this.olumZamani > 8) {
      this.konum.y -= dt * 0.35;
      this.kok.position.copy(this.konum);
    }
  }

  _canBariGuncelle(baglam, dt = 0) {
    this._canBariSayac = (this._canBariSayac ?? 0) - dt;
    if (this._canBariSayac > 0) return;
    this._canBariSayac = 0.1;

    const mod = ayarlar.al('dusmanCanBari');
    if (mod === 'kapali') { this.canBariGrup.visible = false; return; }

    const kamera = baglam.kamera;
    const mesafe = this.konum.distanceTo(kamera.position);
    let gorunur = mesafe < 110;

    if (mod === 'nisanda') {
      // yalnızca nişangâhın yakınındaysa
      const yon = this._canBariYon.subVectors(this.konum, kamera.position).normalize();
      const bakis = this._canBariBakis;
      kamera.getWorldDirection(bakis);
      gorunur = gorunur && yon.dot(bakis) > 0.985;
    }

    this.canBariGrup.visible = gorunur;
    if (!gorunur) return;

    const oran = kistir(this.can / this.enFazlaCan, 0, 1);
    this.canBariDolgu.scale.x = Math.max(0.001, oran);
    this.canBariDolgu.position.x = -(1 - oran) * 0.29;
    // renk: yeşil -> sarı -> kırmızı
    const renk = this._canBariRenk;
    if (oran > 0.5) renk.setHSL(karistir(0.08, 0.33, (oran - 0.5) * 2) , 0.72, 0.48);
    else renk.setHSL(karistir(0.0, 0.08, oran * 2), 0.8, 0.46);
    this.canBariMal.color.copy(renk);

    // mesafeyle ölçekle (hep okunur kalsın)
    const olcek = kistir(mesafe / 26, 0.65, 2.6);
    this.canBariGrup.scale.setScalar(olcek / this.boyCarpan);
    this.canBariGrup.position.y = (2.0 + olcek * 0.06) / this.boyCarpan;

    // kameraya dön (billboard): ebeveynin yaw'ı iptal edilip
    // kameraya bakan açı uygulanır
    const kameraAci = Math.atan2(
      kamera.position.x - this.konum.x,
      kamera.position.z - this.konum.z
    );
    this.canBariGrup.rotation.y = kameraAci - this.yaw;
  }

  temizlensinMi() {
    return !this.canli && this.olumZamani > 14;
  }

  /** Havuza alınırken: sahneden gizle, güncellemeyi durdur. */
  uykuyaAl() {
    this.kok.visible = false;
    this.canBariGrup.visible = false;
    this.canli = false;
    this.sizdi = false;
    this.hiz.set(0, 0, 0);
  }

  /** Havuzdan çıkarken yeni dalganın zorluğuna uyarla. */
  zorluguAyarla(zorlukCarpan, dalga) {
    const z = ayarlar.zorluk;
    this.dalga = dalga;
    /* Can DALGA İLE ARTMAZ: ilk dalgadaki değerde kalır.
       Zorluk tırmanışı artık yalnızca sayı, isabet ve hasarla
       sağlanıyor — yoksa ileri dalgalarda düşmanlar şarjör
       boşaltsan bile ölmüyordu. */
    this.enFazlaCan = this.tur.can * z.dusmanCan;
    this.can = this.enFazlaCan;
    this.olumZamani = 0;
    this.sizdi = false;
    this.vuruldu = 0;
    this.sasirma = 0;
    this.durumSuresi = 0;
    this.atesSayaci = rastgele(0.6, 2.2);
    this.siper = null;
    this._dusus = 0;
    this._olumEgim = 0;
    if (this.kok) { this.kok.rotation.set(0, 0, 0); this.kok.scale.setScalar(this.boyCarpan); }
    this.canBariGrup.visible = true;
  }

  yikim() {
    this.kok.parent?.remove(this.kok);
    this.canBariDolgu.geometry.dispose();
    this.canBariMal.dispose();
    this._arkaMal.dispose();
    this._cerceveMal?.dispose();
  }
}

export function dusmanMalzemeleriniBosalt() {
  for (const m of MAL_ONBELLEK.values()) m.dispose();
  MAL_ONBELLEK.clear();
  if (GEO) { for (const g of Object.values(GEO)) g.dispose?.(); GEO = null; }
}

export { DURUM as DUSMAN_DURUM };


/* hata ayıklama: malzeme önbelleği büyüyor mu? */
if (typeof window !== 'undefined') window.DUSMAN_MAL_SAYISI = () => MAL_ONBELLEK.size;

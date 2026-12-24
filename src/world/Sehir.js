/* ============================================================
   Sehir.js — HUDUT KASABASI

   Sınırın çok gerisinde, cephe sesinin ancak uzaktan duyulduğu
   bir Anadolu kasabası. Asfalt bir ana cadde, iki ara sokak,
   meydanda çeşme; iki ve üç katlı sıvalı evler, dükkânlar,
   çay ocağı. Girilebilir binaların içinde mobilya vardır.

   Tasarım kuralları
   -----------------
   · Binalar DOLU KUTU değildir: her duvar ayrı ayrı kurulur,
     kapı ve pencere boşlukları gerçekten boştur ve çarpışma da
     duvar duvar eklenir. Kapıdan girilir.
   · Her yapının temeli, çevresindeki arazinin en alçak
     noktasının altına iner: yamaçta "havada duran bina" olmaz.
   · Hareketsiz parçalar yapı başına tek ağda birleştirilir;
     kasabanın tamamı birkaç çizim çağrısına iner.

   Eksen: +X doğu, +Z kuzey (ülkenin içi). Kasaba z ≈ 215'te.
   ============================================================ */

import * as THREE from 'three';
import { yuzeyVer, yuzeyleriVer } from './YapiYuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { rastgele, rastgeleTam, rastgeleSec } from '../core/Utils.js';

export const SEHIR_MERKEZ = new THREE.Vector3(0, 0, 215);

/* Kasaba sınırı: minimap ve görev bölgesi için. */
export const SEHIR_ALAN = { xMin: -86, xMax: 86, zMin: 176, zMax: 258 };

const CADDE_Z = 215;          // ana cadde ekseni
const CADDE_GEN = 9.5;        // asfalt genişliği
const KALDIRIM = 2.2;

/* ------------------------------------------------------------
   Yapı tanımları
   tur: ev | dukkan | cayevi | apartman | depo
   kapiYon: kapının baktığı yön (-1 güney / +1 kuzey)
   icerisi: iç mekân kurulsun mu
   ------------------------------------------------------------ */
const YAPILAR = [
  /* --- caddenin güney sırası (z < CADDE_Z) --- */
  { ad: 'ÇAY OCAĞI', tur: 'cayevi', x: -14, z: 203, g: 11, d: 9, kat: 1,
    kapiYon: 1, icerisi: true, renk: 0xcfc0a4, tabela: 'ŞEHİT PINARI ÇAY OCAĞI' },
  { ad: 'BAKKAL', tur: 'dukkan', x: 2, z: 203, g: 9, d: 8, kat: 2,
    kapiYon: 1, icerisi: true, renk: 0xd6c6a8, tabela: 'BAKKAL HÜSEYİN' },
  { ad: 'FIRIN', tur: 'dukkan', x: 15, z: 203, g: 8.5, d: 8, kat: 1,
    kapiYon: 1, icerisi: true, renk: 0xc9b89c, tabela: 'HALK FIRINI' },
  { ad: 'MANAV', tur: 'dukkan', x: 27, z: 203, g: 8, d: 8, kat: 2,
    kapiYon: 1, icerisi: false, renk: 0xd2c3a2, tabela: 'MANAV RIZA' },
  { ad: 'EV', tur: 'ev', x: -30, z: 202, g: 10, d: 9, kat: 2,
    kapiYon: 1, icerisi: true, renk: 0xc6b89e },
  { ad: 'EV', tur: 'ev', x: -45, z: 203, g: 9, d: 8.5, kat: 2,
    kapiYon: 1, icerisi: false, renk: 0xd0c0a0 },
  { ad: 'EV', tur: 'ev', x: 41, z: 202, g: 9.5, d: 9, kat: 1,
    kapiYon: 1, icerisi: false, renk: 0xcabb9d },
  { ad: 'DEPO', tur: 'depo', x: 56, z: 201, g: 13, d: 10, kat: 1,
    kapiYon: 1, icerisi: false, renk: 0xa89b84 },

  /* --- caddenin kuzey sırası (z > CADDE_Z) --- */
  { ad: 'KAHVEHANE', tur: 'cayevi', x: 16, z: 228, g: 11, d: 9, kat: 1,
    kapiYon: -1, icerisi: true, renk: 0xc8b89a, tabela: 'HUDUT KIRAATHANESİ' },
  { ad: 'APARTMAN', tur: 'apartman', x: -2, z: 229, g: 12, d: 10, kat: 3,
    kapiYon: -1, icerisi: true, renk: 0xbfae92 },
  { ad: 'EV', tur: 'ev', x: -18, z: 228, g: 10, d: 9, kat: 2,
    kapiYon: -1, icerisi: false, renk: 0xcdbd9e },
  { ad: 'EV', tur: 'ev', x: -33, z: 229, g: 9, d: 9, kat: 2,
    kapiYon: -1, icerisi: false, renk: 0xc4b596 },
  { ad: 'TERZİ', tur: 'dukkan', x: 31, z: 228, g: 8.5, d: 8, kat: 1,
    kapiYon: -1, icerisi: false, renk: 0xd4c4a4, tabela: 'TERZİ NECMETTİN' },
  { ad: 'EV', tur: 'ev', x: 45, z: 229, g: 9.5, d: 9, kat: 2,
    kapiYon: -1, icerisi: false, renk: 0xc9ba9b },
  { ad: 'EV', tur: 'ev', x: -48, z: 228, g: 9, d: 8.5, kat: 1,
    kapiYon: -1, icerisi: false, renk: 0xd0c1a2 },

  /* --- ara sokak (batı kolu) --- */
  { ad: 'EV', tur: 'ev', x: -62, z: 213, g: 9, d: 10, kat: 2,
    kapiYon: 1, icerisi: false, renk: 0xc7b89a, aci: Math.PI / 2 },
  { ad: 'EV', tur: 'ev', x: -62, z: 196, g: 9, d: 9, kat: 1,
    kapiYon: 1, icerisi: false, renk: 0xccbd9e, aci: Math.PI / 2 }
];

/* ============================================================ */
export class Kasaba {
  /**
   * @param {object} arazi Terrain
   * @param {object} motor
   */
  constructor(arazi, motor) {
    this.arazi = arazi;
    this.motor = motor;
    this.nesne = new THREE.Group();
    this.nesne.name = 'kasaba';
    this.carpisanlar = [];
    this.kapilar = [];          // {konum, ad, icKonum}
    this.oturaklar = [];        // {konum, yaw} — siviller oturur
    this.gezinmeYolu = [];      // sivil yürüyüş noktaları
    this.etkilesimler = [];     // {tur, konum, yaricap, metin}
    this.isiklar = [];

    this._malzemeleriKur();
    this._araziyiDuzle();
    this._yollar();
    this._meydan();
    for (const y of YAPILAR) this._yapiKur(y);
    this._sokakDonanimi();
    this._gezinmeAgi();

    grubuBirlestir(this.nesne, {
      golge: { castShadow: true, receiveShadow: true },
      geometrileriAt: false
    });
  }

  /* ------------------------------------------------------------ */
  _malzemeleriKur() {
    const M = (renk, puruz = 0.9, metal = 0.02) =>
      new THREE.MeshStandardMaterial({ color: renk, roughness: puruz, metalness: metal });
    this.mal = {
      asfalt: M(0x4a4b4e, 0.95),
      kaldirim: M(0x9a9388, 0.92),
      bordur: M(0x6f6a61, 0.9),
      siva: M(0xcbbb9d, 0.93),
      sivaKoyu: M(0xa89a80, 0.94),
      tas: M(0x8d8577, 0.95),
      beton: M(0x7d786e, 0.93),
      cati: M(0x8c4a35, 0.88),
      catiKenar: M(0x6b3728, 0.9),
      ahsap: M(0x6b4a2c, 0.88),
      ahsapKoyu: M(0x4a331e, 0.9),
      kapi: M(0x4e3a24, 0.82),
      demir: M(0x3a3d40, 0.52, 0.72),
      cam: new THREE.MeshPhysicalMaterial({
        color: 0x8fb4c8, roughness: 0.08, metalness: 0.1,
        transparent: true, opacity: 0.38, clearcoat: 1
      }),
      tente: M(0x8d3b32, 0.9),
      tenteSerit: M(0xd9cdb4, 0.9),
      kumas: M(0x6a5a46, 0.95),
      yesil: M(0x4a5c33, 0.95),
      agacGovde: M(0x4a3a28, 0.95),
      su: new THREE.MeshPhysicalMaterial({
        color: 0x4e7f8c, roughness: 0.06, metalness: 0.0,
        transparent: true, opacity: 0.72, clearcoat: 1
      }),
      tabela: M(0x2a2e2a, 0.86)
    };
    this.mal.cam.userData.mermiGecirir = true;
    yuzeyleriVer(this.mal, {
      asfalt: 'asfalt', kaldirim: 'karo', siva: 'siva', sivaKoyu: 'siva', tas: 'tas', beton: 'beton',
      cati: 'kiremit', ahsap: 'ahsap', ahsapKoyu: 'ahsap', kapi: 'ahsap'
    });
  }

  _kutu(g, y, d, mal, x, yy, z, ebeveyn = this.nesne) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(g, y, d), mal);
    m.position.set(x, yy, z);
    m.castShadow = true;
    m.receiveShadow = true;
    ebeveyn.add(m);
    return m;
  }

  _carpisan(x, y, z, g, yu, d, aci = 0) {
    const sapma = Math.abs(Math.sin(2 * aci));
    if (sapma <= 2e-3) {
      const c = Math.abs(Math.cos(aci)), s = Math.abs(Math.sin(aci));
      const gx = g * c + d * s, gz = g * s + d * c;
      this.carpisanlar.push({
        min: new THREE.Vector3(x - gx / 2, y, z - gz / 2),
        max: new THREE.Vector3(x + gx / 2, y + yu, z + gz / 2)
      });
      return;
    }
    const c = Math.abs(Math.cos(aci)), s = Math.abs(Math.sin(aci));
    this.carpisanlar.push({
      min: new THREE.Vector3(x - (g * c + d * s) / 2, y, z - (g * s + d * c) / 2),
      max: new THREE.Vector3(x + (g * c + d * s) / 2, y + yu, z + (g * s + d * c) / 2),
      aciY: aci, mx: x, mz: z, yx: g / 2, yz: d / 2
    });
  }

  /* ------------------------------------------------------------
     Arazi
     Kasabanın oturduğu alan düzlenir; yoksa evler yamaca saplanır.
     ------------------------------------------------------------ */
  _araziyiDuzle() {
    if (!this.arazi.duzle) return;
    /* Geniş bir alanı birkaç çakışan daireyle düzle. */
    for (let x = -72; x <= 72; x += 16) {
      this.arazi.duzle(x, CADDE_Z, 22, 14);
      this.arazi.duzle(x, CADDE_Z - 14, 18, 12);
      this.arazi.duzle(x, CADDE_Z + 14, 18, 12);
    }
    this.taban = this.arazi.yukseklik(0, CADDE_Z);
  }

  _zemin(x, z) { return this.arazi.yukseklik(x, z); }

  /* ------------------------------------------------------------
     Yollar ve kaldırımlar
     ------------------------------------------------------------ */
  _yollar() {
    const y = this.taban;
    const uzun = 172;

    /* ana cadde */
    this._kutu(uzun, 0.12, CADDE_GEN, this.mal.asfalt, 0, y + 0.03, CADDE_Z);
    /* orta şerit — kesikli */
    for (let x = -uzun / 2 + 3; x < uzun / 2 - 3; x += 6) {
      this._kutu(2.6, 0.02, 0.18, this.mal.kaldirim, x, y + 0.1, CADDE_Z);
    }
    /* kaldırımlar + bordür */
    for (const yon of [-1, 1]) {
      const kz = CADDE_Z + yon * (CADDE_GEN / 2 + KALDIRIM / 2);
      this._kutu(uzun, 0.26, KALDIRIM, this.mal.kaldirim, 0, y + 0.1, kz);
      this._kutu(uzun, 0.3, 0.22, this.mal.bordur, 0,
        y + 0.12, CADDE_Z + yon * (CADDE_GEN / 2 + 0.11));
      /* kaldırım taşı deseni */
      for (let x = -uzun / 2 + 1; x < uzun / 2; x += 2.4) {
        this._kutu(0.08, 0.02, KALDIRIM - 0.2, this.mal.bordur, x, y + 0.24, kz);
      }
    }

    /* ara sokaklar */
    for (const sx of [-48, 10, 50]) {
      this._kutu(6.5, 0.12, 44, this.mal.asfalt, sx, y + 0.03, CADDE_Z);
    }
  }

  /* ------------------------------------------------------------
     Meydan ve çeşme
     ------------------------------------------------------------ */
  _meydan() {
    const y = this.taban;
    const mx = -5, mz = CADDE_Z + 10.5;

    /* taş zemin */
    const zemin = new THREE.Mesh(
      new THREE.CylinderGeometry(9.5, 9.5, 0.2, 24), this.mal.kaldirim);
    zemin.position.set(mx, y + 0.1, mz);
    zemin.receiveShadow = true;
    this.nesne.add(zemin);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      this._kutu(0.1, 0.03, 2.0, this.mal.bordur,
        mx + Math.cos(a) * 7.4, y + 0.21, mz + Math.sin(a) * 7.4)
        .rotation.y = -a;
    }

    /* çeşme: sekizgen havuz + sütun + musluk */
    const havuz = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.6, 0.75, 8), this.mal.tas);
    havuz.position.set(mx, y + 0.48, mz);
    havuz.castShadow = havuz.receiveShadow = true;
    this.nesne.add(havuz);
    const su = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.06, 8), this.mal.su);
    su.position.set(mx, y + 0.8, mz);
    su.userData.birlestirme = false;
    this.nesne.add(su);
    this._kutu(1.1, 2.6, 1.1, this.mal.tas, mx, y + 2.0, mz);
    this._kutu(1.5, 0.22, 1.5, this.mal.tas, mx, y + 3.35, mz);
    const kule = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.9, 8), this.mal.cati);
    kule.position.set(mx, y + 3.85, mz);
    kule.castShadow = true;
    this.nesne.add(kule);
    for (const yon of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const musluk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.34, 8), this.mal.demir);
      musluk.rotation.z = Math.PI / 2;
      musluk.rotation.y = yon;
      musluk.position.set(mx + Math.sin(yon) * 0.62, y + 1.45, mz + Math.cos(yon) * 0.62);
      this.nesne.add(musluk);
    }
    this._carpisan(mx, y, mz, 5.4, 3.4, 5.4);
    this.etkilesimler.push({
      tur: 'cesme', konum: new THREE.Vector3(mx, y, mz), yaricap: 4.2,
      metin: 'ÇEŞMEDEN SU İÇ'
    });

    /* meydan bankları */
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const bx = mx + Math.cos(a) * 6.2, bz = mz + Math.sin(a) * 6.2;
      this._bank(bx, bz, -a + Math.PI / 2);
    }
  }

  _bank(x, z, yaw) {
    const y = this._zemin(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    for (let i = 0; i < 3; i++) {
      this._kutu(1.9, 0.07, 0.14, this.mal.ahsap, 0, 0.45, -0.18 + i * 0.18, g);
    }
    for (let i = 0; i < 3; i++) {
      this._kutu(1.9, 0.14, 0.06, this.mal.ahsap, 0, 0.62 + i * 0.16, -0.26, g);
    }
    for (const dx of [-0.8, 0.8]) {
      this._kutu(0.09, 0.45, 0.5, this.mal.demir, dx, 0.22, 0, g);
      this._kutu(0.07, 0.5, 0.07, this.mal.demir, dx, 0.7, -0.26, g);
    }
    this.nesne.add(g);
    this._carpisan(x, y, z, 2.0, 0.8, 0.6, yaw);
    /* iki oturma yeri */
    for (const dx of [-0.45, 0.45]) {
      this.oturaklar.push({
        konum: new THREE.Vector3(
          x + Math.cos(yaw) * dx, y + 0.5, z - Math.sin(yaw) * dx),
        yaw
      });
    }
  }

  /* ------------------------------------------------------------
     Yapı
     ------------------------------------------------------------ */
  _yapiKur(t) {
    const aci = t.aci ?? 0;
    const katY = t.tur === 'depo' ? 4.4 : 3.1;
    const yukseklik = katY * t.kat;

    /* Temel: çevredeki en alçak araziden de aşağı iner. */
    let enAlcak = Infinity, enYuksek = -Infinity;
    for (let i = -1; i <= 1; i++) {
      for (let k = -1; k <= 1; k++) {
        const h = this._zemin(t.x + i * (t.g / 2 + 3), t.z + k * (t.d / 2 + 3));
        if (h < enAlcak) enAlcak = h;
        if (h > enYuksek) enYuksek = h;
      }
    }
    const taban = enYuksek + 0.18;
    const temelDerin = Math.max(1.4, (taban - enAlcak) + 1.2);

    const g = new THREE.Group();
    g.position.set(t.x, taban, t.z);
    g.rotation.y = aci;
    g.updateMatrixWorld(true);
    this.nesne.add(g);

    const duvarMal = new THREE.MeshStandardMaterial({
      color: t.renk ?? 0xcbbb9d, roughness: 0.93, metalness: 0.02
    });
    yuzeyVer(duvarMal, 'siva');
    const K = 0.3;              // duvar kalınlığı
    const kapiG = 1.3, kapiY = 2.2;

    /* temel + zemin döşemesi */
    this._kutu(t.g + 0.5, temelDerin, t.d + 0.5, this.mal.beton,
      0, -temelDerin / 2 + 0.05, 0, g);
    this._kutu(t.g, 0.14, t.d, this.mal.tas, 0, 0.06, 0, g);

    /* ---- duvarlar ---- */
    const kapiZ = t.kapiYon * (t.d / 2);
    for (let kat = 0; kat < t.kat; kat++) {
      const y0 = kat * katY;
      /* kapı yalnız zemin katta, kapı duvarında */
      for (const yon of [-1, 1]) {
        const duvarZ = yon * (t.d / 2);
        const kapiVar = (kat === 0 && yon === t.kapiYon);
        if (kapiVar) {
          const yan = (t.g - kapiG) / 2;
          this._kutu(yan, katY, K, duvarMal, -(kapiG / 2 + yan / 2), y0 + katY / 2, duvarZ, g);
          this._kutu(yan, katY, K, duvarMal, (kapiG / 2 + yan / 2), y0 + katY / 2, duvarZ, g);
          this._kutu(kapiG, katY - kapiY, K, duvarMal, 0,
            y0 + kapiY + (katY - kapiY) / 2, duvarZ, g);
          /* kapı kanadı: açık duruyor */
          const kanat = this._kutu(kapiG * 0.92, kapiY - 0.08, 0.07, this.mal.kapi,
            -kapiG * 0.42, y0 + kapiY / 2, duvarZ + yon * 0.06, g);
          kanat.rotation.y = yon * 1.15;
          kanat.userData.birlestirme = false;
          /* eşik */
          this._kutu(kapiG + 0.3, 0.1, 0.5, this.mal.tas, 0, 0.05, duvarZ + yon * 0.3, g);
          /* dünya uzayında kapı noktası */
          const kx = t.x + Math.sin(aci) * (duvarZ + yon * 1.3);
          const kz = t.z + Math.cos(aci) * (duvarZ + yon * 1.3);
          this.kapilar.push({
            ad: t.ad, tabela: t.tabela ?? null,
            konum: new THREE.Vector3(kx, taban, kz),
            icKonum: new THREE.Vector3(t.x, taban, t.z),
            icerisi: !!t.icerisi
          });
          /* çarpışma: iki yan parça (kapı boşluğu AÇIK kalır) */
          this._duvarCarpisan(g, -(kapiG / 2 + yan / 2), y0, duvarZ, yan, katY, K, aci, taban);
          this._duvarCarpisan(g, (kapiG / 2 + yan / 2), y0, duvarZ, yan, katY, K, aci, taban);
        } else {
          this._pencereliDuvar(g, duvarMal, {
            uzun: t.g, katY, y0, sabitZ: duvarZ, K, aci, taban,
            pencere: t.tur === 'depo' ? 0 : (kat === 0 && t.tur === 'dukkan' ? 3 : 2),
            vitrin: kat === 0 && t.tur === 'dukkan'
          });
        }
      }
      /* yan duvarlar */
      for (const yon of [-1, 1]) {
        const duvarX = yon * (t.g / 2);
        this._pencereliDuvar(g, duvarMal, {
          uzun: t.d, katY, y0, sabitX: duvarX, K, aci, taban,
          pencere: t.tur === 'depo' ? 0 : 2
        });
      }
      /* kat döşemesi */
      if (kat > 0) this._kutu(t.g, 0.16, t.d, this.mal.beton, 0, y0 + 0.08, 0, g);
    }

    /* ---- çatı ---- */
    const catiY = yukseklik;
    this._kutu(t.g + 0.7, 0.26, t.d + 0.7, this.mal.catiKenar, 0, catiY + 0.13, 0, g);
    if (t.tur === 'depo') {
      /* oluklu sac, tek eğim */
      const sac = this._kutu(t.g + 0.6, 0.12, t.d + 0.8, this.mal.demir,
        0, catiY + 0.75, 0, g);
      sac.rotation.x = 0.16;
    } else {
      /* kırma çatı */
      const cati = new THREE.Mesh(
        new THREE.ConeGeometry(Math.hypot(t.g, t.d) / 2 + 0.5, 1.5, 4), this.mal.cati);
      cati.rotation.y = Math.PI / 4;
      cati.position.y = catiY + 0.95;
      cati.castShadow = true;
      g.add(cati);
      /* baca */
      this._kutu(0.6, 1.3, 0.6, this.mal.sivaKoyu, t.g * 0.28, catiY + 1.3, -t.d * 0.2, g);
      this._kutu(0.76, 0.12, 0.76, this.mal.tas, t.g * 0.28, catiY + 1.98, -t.d * 0.2, g);
    }

    /* ---- dükkân cephesi ---- */
    if (t.tabela) this._tabela(g, t, kapiZ, duvarMal);
    if (t.tur === 'dukkan' || t.tur === 'cayevi') this._tente(g, t, kapiZ);

    /* ---- balkon (üst katlı evler) ---- */
    if (t.kat >= 2 && t.tur !== 'depo') {
      const bz = t.kapiYon * (t.d / 2 + 0.75);
      this._kutu(t.g * 0.55, 0.14, 1.5, this.mal.beton, 0, katY + 0.07, bz, g);
      for (let i = 0; i < 9; i++) {
        this._kutu(0.05, 0.85, 0.05, this.mal.demir,
          -t.g * 0.26 + i * (t.g * 0.55 / 8), katY + 0.5, bz + t.kapiYon * 0.7, g);
      }
      this._kutu(t.g * 0.57, 0.07, 0.07, this.mal.demir, 0, katY + 0.92, bz + t.kapiYon * 0.7, g);
      /* çamaşır ipi */
      if (Math.random() < 0.6) {
        this._kutu(t.g * 0.5, 0.02, 0.02, this.mal.kumas, 0, katY + 1.6, bz, g);
        for (let i = 0; i < 4; i++) {
          const c = this._kutu(0.5, 0.62, 0.03,
            rastgeleSec([this.mal.kumas, this.mal.tenteSerit, this.mal.tente]),
            -t.g * 0.18 + i * (t.g * 0.12), katY + 1.28, bz, g);
          c.rotation.z = rastgele(-0.06, 0.06);
        }
      }
    }

    /* ---- iç mekân ---- */
    if (t.icerisi) this._icMekan(g, t, taban, katY);

    /* ---- dış duvar lambası ---- */
    const lambaZ = t.kapiYon * (t.d / 2 + 0.2);
    this._kutu(0.16, 0.22, 0.16, this.mal.demir, kapiG * 0.9, 2.5, lambaZ, g);
  }

  /** Duvar parçasını dünya uzayında çarpışmaya ekler. */
  _duvarCarpisan(grup, lx, y0, lz, g, yu, K, aci, taban) {
    const c = Math.cos(aci), s = Math.sin(aci);
    const wx = grup.position.x + lx * c + lz * s;
    const wz = grup.position.z - lx * s + lz * c;
    this._carpisan(wx, taban + y0, wz, g, yu, K, aci);
  }

  /**
   * Pencereli duvar. Pencere boşlukları gerçekten boştur;
   * çarpışma yalnızca dolu parçalara eklenir (lento yürüme
   * yüksekliğinin üstünde olduğu için engel sayılmaz).
   */
  _pencereliDuvar(grup, mal, {
    uzun, katY, y0, sabitX = null, sabitZ = null, K, aci, taban,
    pencere = 2, vitrin = false
  }) {
    const yatay = sabitZ !== null;
    const koy = (merkez, genislik, yy, yuk, malz = mal) => {
      if (genislik <= 0.02 || yuk <= 0.02) return;
      if (yatay) this._kutu(genislik, yuk, K, malz, merkez, yy, sabitZ, grup);
      else this._kutu(K, yuk, genislik, malz, sabitX, yy, merkez, grup);
    };

    if (pencere <= 0) {
      koy(0, uzun, y0 + katY / 2, katY);
      this._duvarParcaCarpisan(grup, 0, y0, uzun, katY, K, aci, taban, yatay, sabitX, sabitZ);
      return;
    }

    const pG = vitrin ? 2.4 : 1.15;
    const pAlt = vitrin ? 0.75 : 1.0;
    const pUst = vitrin ? 2.5 : 2.05;
    const bosluk = uzun / (pencere + 1);
    let imlec = -uzun / 2;
    for (let i = 0; i < pencere; i++) {
      const merkez = -uzun / 2 + bosluk * (i + 1);
      const sol = merkez - pG / 2;
      koy((imlec + sol) / 2, sol - imlec, y0 + katY / 2, katY);
      this._duvarParcaCarpisan(grup, (imlec + sol) / 2, y0, sol - imlec, katY, K, aci, taban, yatay, sabitX, sabitZ);
      /* alt ve üst lento */
      koy(merkez, pG, y0 + pAlt / 2, pAlt);
      koy(merkez, pG, y0 + pUst + (katY - pUst) / 2, katY - pUst);
      /* cam */
      if (yatay) {
        this._kutu(pG - 0.1, pUst - pAlt - 0.08, 0.04, this.mal.cam,
          merkez, y0 + (pAlt + pUst) / 2, sabitZ, grup).userData.birlestirme = false;
      } else {
        this._kutu(0.04, pUst - pAlt - 0.08, pG - 0.1, this.mal.cam,
          sabitX, y0 + (pAlt + pUst) / 2, merkez, grup).userData.birlestirme = false;
      }
      /* pencere kasası ve denizlik */
      if (!vitrin) {
        koy(merkez, pG + 0.18, y0 + pAlt - 0.06, 0.12, this.mal.tas);
        /* kepenk */
        if (Math.random() < 0.45) {
          const kepenkMal = this.mal.ahsapKoyu;
          for (const yon of [-1, 1]) {
            koy(merkez + yon * (pG / 2 + 0.22), 0.42,
              y0 + (pAlt + pUst) / 2, pUst - pAlt, kepenkMal);
          }
        }
      }
      imlec = merkez + pG / 2;
    }
    koy((imlec + uzun / 2) / 2, uzun / 2 - imlec, y0 + katY / 2, katY);
    this._duvarParcaCarpisan(grup, (imlec + uzun / 2) / 2, y0, uzun / 2 - imlec, katY, K, aci, taban, yatay, sabitX, sabitZ);
  }

  _duvarParcaCarpisan(grup, merkez, y0, genislik, yuk, K, aci, taban, yatay, sabitX, sabitZ) {
    if (genislik <= 0.05) return;
    const lx = yatay ? merkez : sabitX;
    const lz = yatay ? sabitZ : merkez;
    const g = yatay ? genislik : K;
    const d = yatay ? K : genislik;
    const c = Math.cos(aci), s = Math.sin(aci);
    const wx = grup.position.x + lx * c + lz * s;
    const wz = grup.position.z - lx * s + lz * c;
    this._carpisan(wx, taban + y0, wz, g, yuk, d, aci);
  }

  _tabela(grup, t, kapiZ, duvarMal) {
    const z = kapiZ + t.kapiYon * 0.22;
    const lev = this._kutu(t.g * 0.8, 0.62, 0.1, this.mal.tabela, 0, 2.72, z, grup);
    lev.userData.birlestirme = false;
    /* yazı dokusu */
    const tuval = document.createElement('canvas');
    tuval.width = 512; tuval.height = 96;
    const c = tuval.getContext('2d');
    c.fillStyle = '#20241f'; c.fillRect(0, 0, 512, 96);
    c.strokeStyle = '#c8a24a'; c.lineWidth = 4; c.strokeRect(6, 6, 500, 84);
    c.fillStyle = '#e8d08a';
    c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(t.tabela, 256, 50);
    const doku = new THREE.CanvasTexture(tuval);
    doku.colorSpace = THREE.SRGBColorSpace;
    const yazi = new THREE.Mesh(
      new THREE.PlaneGeometry(t.g * 0.78, 0.56),
      new THREE.MeshBasicMaterial({ map: doku })
    );
    yazi.position.set(0, 2.72, z + t.kapiYon * 0.056);
    yazi.rotation.y = t.kapiYon > 0 ? 0 : Math.PI;
    yazi.userData.birlestirme = false;
    grup.add(yazi);
  }

  _tente(grup, t, kapiZ) {
    const z = kapiZ + t.kapiYon * 0.95;
    const tente = this._kutu(t.g * 0.86, 0.1, 1.9, this.mal.tente, 0, 2.42, z, grup);
    tente.rotation.x = t.kapiYon * 0.2;
    /* çizgili desen */
    for (let i = 0; i < 6; i++) {
      const s = this._kutu(t.g * 0.1, 0.11, 1.9, this.mal.tenteSerit,
        -t.g * 0.36 + i * t.g * 0.145, 2.42, z, grup);
      s.rotation.x = t.kapiYon * 0.2;
    }
    for (const dx of [-t.g * 0.4, t.g * 0.4]) {
      this._kutu(0.06, 0.95, 0.06, this.mal.demir, dx, 1.95, z + t.kapiYon * 0.85, grup);
    }
  }

  /* ------------------------------------------------------------
     İç mekân
     ------------------------------------------------------------ */
  _icMekan(grup, t, taban, katY) {
    const ic = new THREE.Group();
    grup.add(ic);
    /* İç mekân güneş gölgesine yazılmaz: dışarıdan görünmez,
       gölge haritasına yüzlerce nesne ekler. */
    ic.userData.golgeVermez = true;

    /* iç döşeme ve tavan lambası */
    this._kutu(t.g - 0.6, 0.06, t.d - 0.6, this.mal.ahsapKoyu, 0, 0.17, 0, ic);
    const lamba = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffe9b8, emissive: 0xffd089, emissiveIntensity: 1.4, roughness: 0.6
      }));
    lamba.position.set(0, katY - 0.5, 0);
    lamba.userData.birlestirme = false;
    ic.add(lamba);
    this._kutu(0.03, 0.42, 0.03, this.mal.demir, 0, katY - 0.26, 0, ic);

    const isik = new THREE.PointLight(0xffcf90, 0.9, 11, 2);
    isik.position.set(grup.position.x, taban + katY - 0.6, grup.position.z);
    this.isiklar.push(isik);

    if (t.tur === 'cayevi') this._cayEviIci(ic, t, taban, grup);
    else if (t.tur === 'dukkan') this._dukkanIci(ic, t, taban, grup);
    else this._evIci(ic, t, taban, grup);
  }

  _cayEviIci(ic, t, taban, grup) {
    /* ocak tezgâhı */
    this._kutu(t.g - 1.6, 0.95, 0.75, this.mal.ahsap, 0, 0.68, -t.d / 2 + 1.0, ic);
    this._kutu(t.g - 1.5, 0.08, 0.85, this.mal.tas, 0, 1.19, -t.d / 2 + 1.0, ic);
    /* semaver */
    const semaverMal = new THREE.MeshStandardMaterial({
      color: 0xb9a469, roughness: 0.3, metalness: 0.85
    });
    const sem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.26, 0.6, 14), semaverMal);
    sem.position.set(-1.4, 1.52, -t.d / 2 + 1.0);
    ic.add(sem);
    const demlik = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.17, 0.26, 12), semaverMal);
    demlik.position.set(-1.4, 1.93, -t.d / 2 + 1.0);
    ic.add(demlik);
    this._kutu(0.1, 0.06, 0.06, semaverMal, -1.12, 1.9, -t.d / 2 + 1.0, ic);
    /* bardaklar */
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.026, 0.085, 8), this.mal.cam);
      b.position.set(-0.6 + (i % 4) * 0.2, 1.27, -t.d / 2 + 0.8 + Math.floor(i / 4) * 0.22);
      b.userData.birlestirme = false;
      ic.add(b);
    }
    this._carpisan(grup.position.x, taban, grup.position.z - t.d / 2 + 1.0,
      t.g - 1.6, 1.3, 0.85, grup.rotation.y);

    /* masalar ve tabureler */
    const yerler = [[-2.6, 1.2], [0.6, 1.2], [-2.6, -1.4], [2.8, -0.2]];
    for (const [mx, mz] of yerler) this._cayMasasi(ic, mx, mz, taban, grup);

    /* duvarda takvim ve çerçeve */
    this._kutu(0.55, 0.8, 0.04, this.mal.tenteSerit, t.g / 2 - 0.35, 1.9, -1.2, ic);

    this.etkilesimler.push({
      tur: 'cay', konum: grup.position.clone(), yaricap: 5.0,
      metin: 'ÇAY İÇ', ad: t.tabela ?? 'ÇAY OCAĞI'
    });
  }

  _cayMasasi(ic, mx, mz, taban, grup) {
    /* yuvarlak bakır masa */
    const ust = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.05, 14), this.mal.ahsap);
    ust.position.set(mx, 0.78, mz);
    ust.castShadow = true;
    ic.add(ust);
    this._kutu(0.08, 0.72, 0.08, this.mal.demir, mx, 0.42, mz, ic);
    this._kutu(0.42, 0.04, 0.42, this.mal.demir, mx, 0.08, mz, ic);
    /* üstünde bardak ve tavla */
    const bardak = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.028, 0.09, 8), this.mal.cam);
    bardak.position.set(mx + 0.14, 0.85, mz - 0.1);
    bardak.userData.birlestirme = false;
    ic.add(bardak);
    this._kutu(0.3, 0.05, 0.2, this.mal.ahsapKoyu, mx - 0.1, 0.83, mz + 0.08, ic);

    /* üç tabure */
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const sx = mx + Math.cos(a) * 0.82, sz = mz + Math.sin(a) * 0.82;
      const t = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.17, 0.08, 10), this.mal.ahsap);
      t.position.set(sx, 0.47, sz);
      ic.add(t);
      for (let k = 0; k < 3; k++) {
        const ka = (k / 3) * Math.PI * 2;
        this._kutu(0.045, 0.42, 0.045, this.mal.ahsapKoyu,
          sx + Math.cos(ka) * 0.12, 0.24, sz + Math.sin(ka) * 0.12, ic);
      }
      /* dünya uzayında oturak */
      const c = Math.cos(grup.rotation.y), s = Math.sin(grup.rotation.y);
      this.oturaklar.push({
        konum: new THREE.Vector3(
          grup.position.x + sx * c + sz * s, taban + 0.5,
          grup.position.z - sx * s + sz * c),
        yaw: grup.rotation.y + Math.atan2(mx - sx, mz - sz)
      });
    }
  }

  _dukkanIci(ic, t, taban, grup) {
    /* tezgâh */
    this._kutu(t.g - 2.4, 0.95, 0.7, this.mal.ahsap, 0, 0.68, -t.d / 2 + 1.3, ic);
    this._kutu(t.g - 2.3, 0.07, 0.8, this.mal.tas, 0, 1.19, -t.d / 2 + 1.3, ic);
    this._carpisan(grup.position.x, taban, grup.position.z - t.d / 2 + 1.3,
      t.g - 2.4, 1.3, 0.8, grup.rotation.y);
    /* terazi */
    this._kutu(0.26, 0.1, 0.22, this.mal.demir, t.g / 2 - 2.0, 1.28, -t.d / 2 + 1.3, ic);
    this._kutu(0.3, 0.02, 0.26, this.mal.demir, t.g / 2 - 2.0, 1.34, -t.d / 2 + 1.3, ic);

    /* raflar ve üstünde kutular */
    for (const yon of [-1, 1]) {
      const rx = yon * (t.g / 2 - 0.45);
      for (let k = 0; k < 4; k++) {
        this._kutu(0.5, 0.06, t.d - 2.2, this.mal.ahsap, rx, 0.55 + k * 0.56, 0.4, ic);
        for (let i = 0; i < 6; i++) {
          const kutu = this._kutu(
            rastgele(0.16, 0.26), rastgele(0.18, 0.3), rastgele(0.14, 0.22),
            rastgeleSec([this.mal.tente, this.mal.tenteSerit, this.mal.kumas,
              this.mal.ahsapKoyu, this.mal.yesil]),
            rx, 0.72 + k * 0.56, -t.d / 2 + 1.8 + i * ((t.d - 2.6) / 6), ic);
          kutu.rotation.y = rastgele(-0.2, 0.2);
        }
      }
      this._carpisan(
        grup.position.x + rx * Math.cos(grup.rotation.y),
        taban, grup.position.z - rx * Math.sin(grup.rotation.y),
        0.55, 2.4, t.d - 2.2, grup.rotation.y);
    }
    /* yerde çuvallar */
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.22, 0.3, 3, 8), this.mal.kumas);
      c.rotation.z = Math.PI / 2;
      c.position.set(-t.g / 2 + 1.4 + i * 0.6, 0.42, t.d / 2 - 1.3);
      ic.add(c);
    }
  }

  _evIci(ic, t, taban, grup) {
    /* sehpa + minder düzeni */
    this._kutu(1.3, 0.07, 0.8, this.mal.ahsap, 0, 0.44, 0.3, ic);
    for (const dx of [-0.55, 0.55]) {
      for (const dz of [-0.3, 0.3]) {
        this._kutu(0.07, 0.4, 0.07, this.mal.ahsapKoyu, dx, 0.22, 0.3 + dz, ic);
      }
    }
    /* sedir */
    for (const yon of [-1, 1]) {
      const sz = yon * (t.d / 2 - 0.9);
      this._kutu(t.g - 2.2, 0.42, 0.72, this.mal.ahsap, 0, 0.38, sz, ic);
      this._kutu(t.g - 2.2, 0.16, 0.74, this.mal.kumas, 0, 0.67, sz, ic);
      this._kutu(t.g - 2.2, 0.5, 0.16, this.mal.kumas, 0, 0.9, sz + yon * 0.3, ic);
      this._carpisan(
        grup.position.x + sz * Math.sin(grup.rotation.y),
        taban, grup.position.z + sz * Math.cos(grup.rotation.y),
        t.g - 2.2, 0.85, 0.8, grup.rotation.y);
      /* oturaklar */
      const c = Math.cos(grup.rotation.y), s = Math.sin(grup.rotation.y);
      for (const dx of [-1.0, 0.6]) {
        this.oturaklar.push({
          konum: new THREE.Vector3(
            grup.position.x + dx * c + sz * s, taban + 0.72,
            grup.position.z - dx * s + sz * c),
          yaw: grup.rotation.y + (yon > 0 ? Math.PI : 0)
        });
      }
    }
    /* halı */
    this._kutu(t.g - 1.6, 0.02, t.d - 2.4, this.mal.tente, 0, 0.21, 0, ic);
    /* duvarda saat */
    const saat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.05, 14), this.mal.tenteSerit);
    saat.rotation.x = Math.PI / 2;
    saat.position.set(t.g / 2 - 0.3, 1.95, 0);
    saat.rotation.z = Math.PI / 2;
    ic.add(saat);
    /* soba */
    const soba = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.3, 0.85, 12), this.mal.demir);
    soba.position.set(-t.g / 2 + 1.0, 0.6, -t.d / 2 + 1.0);
    ic.add(soba);
    this._kutu(0.13, 2.0, 0.13, this.mal.demir, -t.g / 2 + 1.0, 1.9, -t.d / 2 + 1.0, ic);
  }

  /* ------------------------------------------------------------
     Sokak donanımı
     ------------------------------------------------------------ */
  _sokakDonanimi() {
    const y = this.taban;
    /* sokak lambaları */
    for (let x = -66; x <= 66; x += 16) {
      for (const yon of [-1, 1]) {
        const lz = CADDE_Z + yon * (CADDE_GEN / 2 + KALDIRIM - 0.5);
        const g = new THREE.Group();
        g.position.set(x, y + 0.2, lz);
        this._kutu(0.26, 0.2, 0.26, this.mal.beton, 0, 0.1, 0, g);
        this._kutu(0.13, 4.4, 0.13, this.mal.demir, 0, 2.3, 0, g);
        const kol = this._kutu(1.1, 0.1, 0.1, this.mal.demir, -yon * 0.5, 4.45, 0, g);
        kol.rotation.z = 0.12;
        const fener = this._kutu(0.44, 0.22, 0.3, this.mal.demir, -yon * 1.0, 4.4, 0, g);
        fener.userData.birlestirme = false;
        const cam = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.06, 0.24),
          new THREE.MeshStandardMaterial({
            color: 0xffe3ad, emissive: 0xffc46a, emissiveIntensity: 1.1, roughness: 0.5
          }));
        cam.position.set(-yon * 1.0, 4.27, 0);
        cam.userData.birlestirme = false;
        g.add(cam);
        this.nesne.add(g);
        this._carpisan(x, y, lz, 0.4, 4.4, 0.4);
        const isik = new THREE.PointLight(0xffc98a, 0.75, 16, 2);
        isik.position.set(x - yon * 1.0, y + 4.2, lz);
        this.isiklar.push({ isik, dis: true });
      }
    }

    /* ağaçlar */
    for (const [tx, tz] of [[-56, 220], [-40, 221], [-24, 220], [8, 221],
      [24, 220], [38, 221], [60, 220], [-50, 209], [-8, 209], [34, 209], [52, 209]]) {
      this._agac(tx, tz);
    }

    /* kasabanın girişinde tabela */
    this._kasabaTabelasi(-80, CADDE_Z - 6.5);

    /* park etmiş kamyonet ve traktör */
    this._arac(-36, CADDE_Z - 6.2, 0.1);
    this._arac(22, CADDE_Z + 6.2, Math.PI + 0.08);

    /* çöp bidonları, kasalar */
    for (const [bx, bz] of [[-20, 208], [10, 208], [40, 222], [-44, 222]]) {
      const bidon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.33, 0.29, 0.92, 12), this.mal.yesil);
      const by = this._zemin(bx, bz);
      bidon.position.set(bx, by + 0.46, bz);
      bidon.castShadow = true;
      this.nesne.add(bidon);
      this._carpisan(bx, by, bz, 0.72, 0.95, 0.72);
    }
  }

  _agac(x, z) {
    const y = this._zemin(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const h = rastgele(3.4, 5.0);
    const govde = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.26, h, 8), this.mal.agacGovde);
    govde.position.y = h / 2;
    govde.castShadow = true;
    g.add(govde);
    for (let i = 0; i < 3; i++) {
      const top = new THREE.Mesh(
        new THREE.IcosahedronGeometry(rastgele(1.1, 1.7), 0), this.mal.yesil);
      top.position.set(rastgele(-0.6, 0.6), h * 0.78 + i * 0.6, rastgele(-0.6, 0.6));
      top.scale.y = rastgele(0.7, 1.0);
      top.castShadow = true;
      g.add(top);
    }
    g.rotation.y = rastgele(0, 6.28);
    this.nesne.add(g);
    this._carpisan(x, y, z, 0.6, h, 0.6);
  }

  _arac(x, z, yaw) {
    const y = this._zemin(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    const renk = new THREE.MeshStandardMaterial({
      color: rastgeleSec([0x6b5f4a, 0x4a5a62, 0x7a4a3a]), roughness: 0.75, metalness: 0.3
    });
    this._kutu(4.4, 0.85, 1.9, renk, 0, 0.95, 0, g);
    this._kutu(1.9, 0.95, 1.8, renk, -0.9, 1.72, 0, g);
    this._kutu(1.7, 0.6, 1.72, this.mal.cam, -0.9, 1.85, 0, g).userData.birlestirme = false;
    this._kutu(2.2, 0.55, 1.86, this.mal.ahsapKoyu, 1.3, 1.52, 0, g);
    for (const dx of [-1.5, 1.4]) {
      for (const dz of [-0.95, 0.95]) {
        const t = new THREE.Mesh(
          new THREE.CylinderGeometry(0.44, 0.44, 0.3, 12), this.mal.demir);
        t.rotation.x = Math.PI / 2;
        t.position.set(dx, 0.45, dz);
        g.add(t);
      }
    }
    this.nesne.add(g);
    this._carpisan(x, y, z, 4.6, 2.3, 2.1, yaw);
  }

  _kasabaTabelasi(x, z) {
    const y = this._zemin(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = -Math.PI / 2;
    for (const dx of [-1.4, 1.4]) {
      this._kutu(0.16, 2.6, 0.16, this.mal.demir, dx, 1.3, 0, g);
    }
    const lev = this._kutu(3.2, 0.9, 0.1, this.mal.tabela, 0, 2.2, 0, g);
    lev.userData.birlestirme = false;
    const tuval = document.createElement('canvas');
    tuval.width = 512; tuval.height = 144;
    const c = tuval.getContext('2d');
    c.fillStyle = '#17391f'; c.fillRect(0, 0, 512, 144);
    c.strokeStyle = '#f0f0e4'; c.lineWidth = 5; c.strokeRect(8, 8, 496, 128);
    c.fillStyle = '#f4f4e8'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 54px Arial'; c.fillText('KÖZLÜPINAR', 256, 58);
    c.font = '26px Arial'; c.fillText('HUDUT KASABASI · 1.240 NÜFUS', 256, 104);
    const doku = new THREE.CanvasTexture(tuval);
    doku.colorSpace = THREE.SRGBColorSpace;
    for (const yon of [1, -1]) {
      const yazi = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 0.86),
        new THREE.MeshBasicMaterial({ map: doku, side: THREE.DoubleSide }));
      yazi.position.set(0, 2.2, yon * 0.056);
      yazi.rotation.y = yon > 0 ? 0 : Math.PI;
      yazi.userData.birlestirme = false;
      g.add(yazi);
    }
    this.nesne.add(g);
    this._carpisan(x, y, z, 0.5, 2.6, 3.2, -Math.PI / 2);
  }

  /* ------------------------------------------------------------
     Sivil gezinme ağı
     ------------------------------------------------------------ */
  _gezinmeAgi() {
    const y = this.taban;
    const nokta = (x, z) => new THREE.Vector3(x, y, z);
    /* cadde boyunca iki şerit + ara sokaklar */
    for (let x = -70; x <= 70; x += 10) {
      this.gezinmeYolu.push(nokta(x, CADDE_Z - CADDE_GEN / 2 - 1.2));
    }
    for (let x = 70; x >= -70; x -= 10) {
      this.gezinmeYolu.push(nokta(x, CADDE_Z + CADDE_GEN / 2 + 1.2));
    }
  }

  /** Oyuncuya en yakın etkileşim (çay, çeşme, kapı). */
  etkilesimBul(konum, menzil = 3.2) {
    let enIyi = null, enKisa = menzil * menzil;
    for (const e of this.etkilesimler) {
      const dx = e.konum.x - konum.x, dz = e.konum.z - konum.z;
      const m2 = dx * dx + dz * dz;
      const r = (e.yaricap ?? menzil);
      if (m2 > r * r || m2 > enKisa) continue;
      enKisa = m2; enIyi = e;
    }
    return enIyi;
  }

  guncelle(dt, geceOrani = 0) {
    for (const k of this.isiklar) {
      const isik = k.isik ?? k;
      if (k.dis) isik.intensity = 0.1 + geceOrani * 1.0;
    }
  }

  yikim() {
    this.nesne.traverse((n) => n.geometry?.dispose?.());
    for (const m of Object.values(this.mal)) m.dispose?.();
  }
}

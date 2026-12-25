/* ============================================================
   BORGENEKON — askerî tesisler
   Ülkenin arka kesiminde, sınır hattının gerisinde kalan iki
   tesis:

     1) ASKERÎ KIŞLA
        İçinde ranzalar, silah rafları, cephane sandıkları,
        dolaplar ve bir harita masası olan kapalı bina. Ön
        cephesinde bir kapı vardır; aday askerler bu kapıdan
        çıkıp binanın önünde sıraya dizilir. Oyuncu yanlarına
        gidip F ile birliğine katar.

     2) SAHRA HASTANESİ
        Yaralanan dost askerlerin sedyeyle getirildiği, karyola
        sıraları, serum askıları ve sıhhiye sandıkları olan
        bina. Tedavi gören askerin yanına gidilip hâl hatır
        sorulabilir.

   Binalar AskeriYapilar.js'te, Mimar kitiyle kurulur; burası
   yerleşimi, yolu, tören alanını, araç parkını ve dış ışıkları
   düzenler.
   ============================================================ */

import * as THREE from 'three';
import { yuzeyVer } from './YapiYuzey.js';
import { rastgele } from '../core/Utils.js';
import { donatim, donatimBitir, zeminBul, zeminKaydi, yatir } from './Mimar.js';
import { kislaKur, hastaneKur } from './AskeriYapilar.js';
import { askeriKamyon, cip } from './Araclar.js';
import * as E from './Esya.js';

/* Tesislerin yerleşimi. Sınır z≈0'da, koruma bölgesi z 4..58
   arası; tesisler onun da gerisinde, "ülkenin içinde" durur. */
export const KISLA_KONUM = new THREE.Vector3(-38, 0, 102);
export const HASTANE_KONUM = new THREE.Vector3(30, 0, 98);

/* Kışla kapısının önü: adayların dizileceği hat. */
export const KISLA_KAPI = new THREE.Vector3(
  KISLA_KONUM.x, 0, KISLA_KONUM.z - 9.5
);

/* Geri bölge: oyuncu buraya gelince firar sayacı işlemez. */
export const GERI_BOLGE = { xMin: -95, xMax: 95, zMin: 38, zMax: 150 };

const PI = Math.PI, KD = 13, HD = 12;          // kışla ve hastane derinliği

export class AskeriTesisler {
  constructor(dunya) {
    this.dunya = dunya;
    this.arazi = dunya.arazi;
    this.carpisanlar = [];
    this.siperler = [];
    this.etkilesimler = [];
    this.icZeminler = [];
    this.isiklar = [];
    this.nesne = new THREE.Group();
    this.nesne.name = 'askeri-tesisler';

    this.kislaKapisi = KISLA_KAPI.clone();
    this.hastaneYataklari = [];
    this.dizilmeNoktalari = [];

    this._kislaKur();
    this._hastaneKur();
    this._cevreKur();
    donatimBitir(this, { ad: 'tesis-donatim' });
  }

  _kislaKur() {
    const { x, z } = KISLA_KONUM, b = kislaKur(this, { x, z }), A = this.arazi;
    KISLA_KONUM.y = b.y0;
    /* Kapıdan çıkan askerler basamakların önünde, kapıya dönük
       olarak tek sıra dizilir. */
    this.kislaKapisi.set(x, A.yukseklik(x, z + KD / 2 + 4.4), z + KD / 2 + 4.4);
    for (let i = 0; i < 8; i++) {
      const nx = x - 7 + i * 2, nz = z + KD / 2 + 7.2;
      this.dizilmeNoktalari.push(new THREE.Vector3(nx, A.yukseklik(nx, nz), nz));
    }
  }

  _hastaneKur() {
    const { x, z } = HASTANE_KONUM, b = hastaneKur(this, { x, z }, this.hastaneYataklari);
    HASTANE_KONUM.y = b.y0;
    /* Sedye ekibinin çıkıp girdiği nokta. */
    this.hastaneKapisi = new THREE.Vector3(x, this.arazi.yukseklik(x, z + HD / 2 + 4), z + HD / 2 + 4);
  }

  /* ============================================================
     Çevre: yol, direkler, araç parkı
     ============================================================ */
  _cevreKur() {
    const g = new THREE.Group();

    /* Kışla ile hastaneyi birbirine ve üsse bağlayan toprak yol:
       ince, koyu bir şerit. */
    const yolMal = new THREE.MeshStandardMaterial({ color: 0x6b5c45, roughness: 1 });
    const yolNoktalari = [
      [-14.2, 86.5], [-10, 86], [12, 84], [HASTANE_KONUM.x - 11.5, HASTANE_KONUM.z - 2],
      [16, 76], [26, 57]
    ].map(([x, z]) => new THREE.Vector3(x, 0, z));
    /* Araziye giydirilen tek şerit. Eskiden ayrı ayrı düz levhalar
       diziliyordu; eğimde levhaların ucu havada kalıyordu. */
    const egri = new THREE.CatmullRomCurve3(yolNoktalari, false, 'centripetal');
    const adim = 96, enler = [-2.6, -1.3, 0, 1.3, 2.6], pos = [], nor = [], uv = [], ind = [];
    const nk = new THREE.Vector3(), te = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i <= adim; i++) {
      egri.getPointAt(i / adim, nk); egri.getTangentAt(i / adim, te); if (i % 2 === 0) (this.yolAlanlari ??= []).push(zeminKaydi(nk.x, nk.z, 0, 2, 2, 0, 0));
      for (const e of enler) {
        const x = nk.x - te.z * e, z = nk.z + te.x * e;
        this.arazi.normal(x, z, nn);
        pos.push(x, this.arazi.yukseklik(x, z) + (Math.abs(e) > 2 ? -0.03 : 0.07), z);
        nor.push(nn.x, nn.y, nn.z); uv.push(0, 0);
      }
      if (i < adim) for (let k = 0; k < 4; k++) {
        const a = i * 5 + k;
        ind.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
      }
    }
    const yolGeo = new THREE.BufferGeometry();
    yolGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    yolGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    yolGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    yolGeo.setIndex(ind);
    yolMal.side = THREE.DoubleSide;
    const yol = new THREE.Mesh(yolGeo, yuzeyVer(yolMal, 'asfalt'));
    yol.receiveShadow = true;
    yol.userData.birlestirme = false;
    g.add(yol);

    this.nesne.add(g);

    /* Aydınlatma direkleri */
    for (const [px, pz, r] of [
      [KISLA_KONUM.x - 13, KISLA_KONUM.z - 10, 0], [KISLA_KONUM.x + 13, KISLA_KONUM.z - 10, PI],
      [KISLA_KONUM.x - 9.5, KISLA_KONUM.z + 12.5, 0], [KISLA_KONUM.x + 9.5, KISLA_KONUM.z + 12.5, PI],
      [HASTANE_KONUM.x - 11, HASTANE_KONUM.z + 8, 0], [HASTANE_KONUM.x + 11, HASTANE_KONUM.z + 8, PI]
    ]) donatim(this, px, pz, (b, K) => {
      K.kutu(0.5, 0.5, 0.5, 0, 0.02, 0, 'beton', 0xa9a294); K.cubuk([0, 0.2, 0], [0, 6.1, 0], 0.09, 'metal', 0x59605a, { r2: 0.055, s: 10 });
      K.boru([[0, 5.9, 0], [0.12, 6.4, 0], [0.6, 6.55, 0], [1.15, 6.45, 0]], 0.04, 'metal', 0x59605a);
      K.kutu(0.6, 0.1, 0.24, 1.35, 6.42, 0, 'saten', 0x4b514c); K.kutu(0.48, 0.03, 0.18, 1.35, 6.36, 0, 'isik', 0xffe2b0, { alfa: 0.3 });
      b.carp(0, 3, 0, 0.24, 6, 0.24); b.isik(1.35, 5.9, 0, { guc: 24, menzil: 24, dis: true });
    }, { aci: r });

    /* Tören alanı: kilit parke, sıra çizgileri */
    const { x: kx, z: kz } = KISLA_KONUM;
    this._parkeAlan(kx, kz + KD / 2 + 7.4, 20, 7.2);

    /* Araç parkı */
    const park = (px, pz, r, f, w, l, h) => donatim(this, px, pz, (b, K) => {
      yatir(b, K, w, l); f(K); K.cek(); b.carp(0, h / 2, 0.0, w, h, l);
      this.siperler.push({ konum: b.dunya(0, 1, 0), yukseklik: h, yuksek: h });
    }, { aci: r, ad: 'arac' });
    for (let i = 0; i < 3; i++) park(kx + 17 + i * 4.6, kz + 2 + rastgele(-0.6, 0.6), rastgele(-0.04, 0.04), (K) => askeriKamyon(K, 'ORD ' + (4471 + i * 13)), 2.4, 6.8, 2.9);
    park(kx + 15.4, kz - 6.5, PI / 2 + 0.1, (K) => cip(K), 1.6, 3.5, 1.9);
    park(HASTANE_KONUM.x + 13.2, HASTANE_KONUM.z + 1.5, 0.05, (K) => cip(K, 'ORD 122'), 1.6, 3.5, 1.9);

    /* Malzeme sahası: sandık, varil, kum torbası */
    donatim(this, kx - 14.5, kz + 1, (b, K) => {
      const y = (a, c) => b.arazi(a, c);
      E.cephaneSandigi(b, 0, 0, 0.1, { K, y: y(0, 0), kat: 3 }); E.cephaneSandigi(b, 0.1, 1.0, -0.05, { K, y: y(0.1, 1), kat: 2, renk: 0x6a6440 });
      for (let i = 0; i < 4; i++) E.varil(b, -1.3 + (i % 2) * 0.65, -1.5 - Math.floor(i / 2) * 0.65, { K, y: y(-1.3, -1.5), renk: i === 2 ? 0x8a4a2a : undefined });
      E.kumTorbasi(K, 0.2, y(0.2, 3) - 0.04, 3, 0.05, 6, 5); b.carp(0.2, y(0.2, 3) + 0.38, 3, 3.3, 0.8, 0.36);
    });
  }

  /** Araziye giydirilen kilit parke alan. */
  _parkeAlan(x, z, g, d) {
    (this.yolAlanlari ??= []).push(zeminKaydi(x, z, 0, g / 2, d / 2, 0, 0));       // parkenin arasından ot çıkmasın
    const n = 14, m = 7, P = [], N = [], I = [], v = new THREE.Vector3();
    for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) {
      const wx = x + (i / n - 0.5) * g, wz = z + (k / m - 0.5) * d, kenar = i === 0 || i === n || k === 0 || k === m;
      this.arazi.normal(wx, wz, v); P.push(wx, this.arazi.yukseklik(wx, wz) + (kenar ? -0.05 : 0.055), wz); N.push(v.x, v.y, v.z);
      if (i < n && k < m) { const a = i * (m + 1) + k; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); geo.setIndex(I);
    this._parkeMal ??= yuzeyVer(new THREE.MeshStandardMaterial({ color: 0xa59d8d, roughness: 0.95 }), 'parke');
    const ag = new THREE.Mesh(geo, this._parkeMal); ag.receiveShadow = true; ag.userData.birlestirme = false;
    this.nesne.add(ag);
  }

  /* ------------------------------------------------------------ */
  /** Bina içindeki zemin kotu (yoksa null). */
  zemin(x, y, z) { return zeminBul(this.icZeminler, x, y, z); }

  etkilesimBul(konum) {
    for (const e of this.etkilesimler) {
      if (konum.distanceTo(e.konum) < e.yaricap) return e;
    }
    return null;
  }

  /** Boştaki ilk hastane yatağı. */
  bosYatak() {
    return this.hastaneYataklari.find((y) => !y.dolu) ?? null;
  }

  guncelle() { /* ışıkları motorun ışık bütçesi yönetir */ }

  yikim() {
    this.nesne.traverse((n) => {
      n.geometry?.dispose?.();
      if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose?.());
      else n.material?.dispose?.();
    });
  }
}

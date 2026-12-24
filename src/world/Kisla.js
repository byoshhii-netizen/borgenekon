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

   İki bina da Karakol ile aynı kalıbı kullanır: kutular hem
   çizilir hem çarpışma listesine eklenir, iç hacim `zemin()`
   ile bildirilir, birleştirme (grubuBirlestir) ile çizim çağrısı
   sayısı düşük tutulur.
   ============================================================ */

import * as THREE from 'three';
import { yuzeyVer, yuzeyleriVer } from './YapiYuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { rastgele } from '../core/Utils.js';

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

const KG = 22, KD = 13, KKAT = 3.6;     // kışla: genişlik, derinlik, kat
const HG = 18, HD = 12, HKAT = 3.4;     // hastane

function tabelaDokusu(metin, altMetin, renk = '#c9a23a') {
  const tuval = document.createElement('canvas');
  tuval.width = 512; tuval.height = 128;
  const c = tuval.getContext('2d');
  c.fillStyle = '#161a12'; c.fillRect(0, 0, 512, 128);
  c.strokeStyle = renk; c.lineWidth = 5; c.strokeRect(7, 7, 498, 114);
  c.fillStyle = '#eadfb4'; c.font = 'bold 42px Arial'; c.textAlign = 'center';
  c.fillText(metin, 256, 62);
  if (altMetin) {
    c.fillStyle = renk; c.font = '600 20px Arial';
    c.fillText(altMetin, 256, 95);
  }
  const d = new THREE.CanvasTexture(tuval);
  d.colorSpace = THREE.SRGBColorSpace;
  return d;
}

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

    this.mal = {
      beton: new THREE.MeshStandardMaterial({ color: 0x8a8678, roughness: 0.95 }),
      betonKoyu: new THREE.MeshStandardMaterial({ color: 0x5e5a50, roughness: 0.96 }),
      siva: new THREE.MeshStandardMaterial({ color: 0x9d9478, roughness: 0.94 }),
      sivaIc: new THREE.MeshStandardMaterial({ color: 0xbdb59c, roughness: 0.92 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x55585a, roughness: 0.5, metalness: 0.72 }),
      metalAcik: new THREE.MeshStandardMaterial({ color: 0x9aa0a3, roughness: 0.4, metalness: 0.6 }),
      ahsap: new THREE.MeshStandardMaterial({ color: 0x6a4f30, roughness: 0.9 }),
      ahsapKoyu: new THREE.MeshStandardMaterial({ color: 0x4a3621, roughness: 0.92 }),
      yesil: new THREE.MeshStandardMaterial({ color: 0x4b5340, roughness: 0.93 }),
      battaniye: new THREE.MeshStandardMaterial({ color: 0x5a5440, roughness: 0.98 }),
      carsaf: new THREE.MeshStandardMaterial({ color: 0xd8d6cc, roughness: 0.95 }),
      kirmizi: new THREE.MeshStandardMaterial({ color: 0xa8302a, roughness: 0.85 }),
      kum: new THREE.MeshStandardMaterial({ color: 0xa89878, roughness: 0.95 }),
      cam: new THREE.MeshStandardMaterial({
        color: 0x8fb4c8, roughness: 0.08, metalness: 0.1,
        transparent: true, opacity: 0.2
      })
    };
    this.mal.cam.userData.mermiGecirir = true;
    yuzeyleriVer(this.mal, {
      beton: 'beton', betonKoyu: 'tas', siva: 'siva', sivaIc: 'siva', ahsap: 'ahsap', ahsapKoyu: 'ahsap'
    });

    this.kislaKapisi = KISLA_KAPI.clone();
    this.hastaneYataklari = [];
    this.dizilmeNoktalari = [];

    this._kislaKur();
    this._hastaneKur();
    this._cevreKur();
  }

  /* ------------------------------------------------------------
     Ortak yardımcılar
     ------------------------------------------------------------ */
  _tabanBul(x, z, g, d) {
    let min = Infinity, max = -Infinity;
    for (let i = 0; i <= 6; i++) {
      for (let k = 0; k <= 6; k++) {
        const y = this.arazi.yukseklik(x - g / 2 + (g * i) / 6, z - d / 2 + (d * k) / 6);
        min = Math.min(min, y); max = Math.max(max, y);
      }
    }
    return { min: min - 0.12, max };
  }

  _yapici(g) {
    const kutu = (sx, sy, sz, mal, px, py, pz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mal);
      m.position.set(px, py, pz);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const carp = (px, py, pz, sx, sy, sz) => {
      const v = new THREE.Vector3(px, py, pz);
      g.localToWorld(v);
      this.carpisanlar.push({
        min: new THREE.Vector3(v.x - sx / 2, v.y - sy / 2, v.z - sz / 2),
        max: new THREE.Vector3(v.x + sx / 2, v.y + sy / 2, v.z + sz / 2)
      });
    };
    return { kutu, carp };
  }

  /* ============================================================
     KIŞLA
     ============================================================ */
  _kislaKur() {
    const { x, z } = KISLA_KONUM;
    const yk = this._tabanBul(x, z, KG, KD);
    const taban = yk.min;
    const ZY = yk.max - taban + 0.2;
    KISLA_KONUM.y = taban;

    const g = new THREE.Group();
    g.position.set(x, taban, z);
    g.updateMatrixWorld(true);
    const { kutu, carp } = this._yapici(g);
    const M = this.mal;

    this.icZeminler.push({
      x, z, aci: 0, yarimG: KG / 2 - 0.3, yarimD: KD / 2 - 0.3,
      y: taban + ZY, tavan: taban + ZY + KKAT
    });

    const KAPI_G = 2.6, KAPI_Y = 2.6;

    /* ---------- temel ve zemin ---------- */
    kutu(KG + 1.4, ZY + 1.4, KD + 1.4, M.betonKoyu, 0, (ZY - 1.4) / 2, 0);
    kutu(KG, 0.24, KD, M.beton, 0, ZY - 0.12, 0);

    /* ---------- duvarlar ---------- */
    // arka duvar
    kutu(KG, KKAT, 0.36, M.siva, 0, ZY + KKAT / 2, -KD / 2);
    carp(0, ZY + KKAT / 2, -KD / 2, KG, KKAT, 0.36);
    // yan duvarlar
    for (const yon of [-1, 1]) {
      kutu(0.36, KKAT, KD, M.siva, yon * KG / 2, ZY + KKAT / 2, 0);
      carp(yon * KG / 2, ZY + KKAT / 2, 0, 0.36, KKAT, KD);
    }
    // ön duvar: ortada kapı boşluğu
    const yanGen = (KG - KAPI_G) / 2;
    for (const yon of [-1, 1]) {
      const px = yon * (KAPI_G / 2 + yanGen / 2);
      kutu(yanGen, KKAT, 0.36, M.siva, px, ZY + KKAT / 2, KD / 2);
      carp(px, ZY + KKAT / 2, KD / 2, yanGen, KKAT, 0.36);
    }
    kutu(KAPI_G + 0.4, KKAT - KAPI_Y, 0.36, M.siva, 0, ZY + KAPI_Y + (KKAT - KAPI_Y) / 2, KD / 2);

    /* ---------- kapı: iki kanatlı, açık duran ---------- */
    for (const yon of [-1, 1]) {
      const kanat = kutu(KAPI_G / 2 - 0.05, KAPI_Y - 0.1, 0.09, M.ahsapKoyu,
        yon * (KAPI_G / 2 - 0.35), ZY + KAPI_Y / 2, KD / 2 + 0.45);
      kanat.rotation.y = yon * 1.15;
      // kol
      const kol = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), M.metalAcik);
      kol.rotation.z = Math.PI / 2;
      kol.position.set(yon * (KAPI_G / 2 - 0.9), ZY + 1.15, KD / 2 + 0.52);
      g.add(kol);
    }
    // kapı kasası
    kutu(0.14, KAPI_Y + 0.1, 0.5, M.ahsapKoyu, -KAPI_G / 2, ZY + KAPI_Y / 2, KD / 2);
    kutu(0.14, KAPI_Y + 0.1, 0.5, M.ahsapKoyu, KAPI_G / 2, ZY + KAPI_Y / 2, KD / 2);
    kutu(KAPI_G + 0.3, 0.16, 0.5, M.ahsapKoyu, 0, ZY + KAPI_Y, KD / 2);

    /* ---------- çatı ---------- */
    kutu(KG + 1.0, 0.3, KD + 1.0, M.betonKoyu, 0, ZY + KKAT + 0.15, 0);
    carp(0, ZY + KKAT + 0.15, 0, KG + 1.0, 0.3, KD + 1.0);
    // çatı parapeti
    for (const [sx, sz, px, pz] of [
      [KG + 1.0, 0.24, 0, -(KD + 1.0) / 2], [KG + 1.0, 0.24, 0, (KD + 1.0) / 2],
      [0.24, KD + 1.0, -(KG + 1.0) / 2, 0], [0.24, KD + 1.0, (KG + 1.0) / 2, 0]
    ]) {
      kutu(sx, 0.6, sz, M.siva, px, ZY + KKAT + 0.6, pz);
    }

    /* ---------- pencereler ---------- */
    for (const [px, pz, ry] of [
      [-7.5, KD / 2 - 0.19, 0], [7.5, KD / 2 - 0.19, 0],
      [-7.5, -KD / 2 + 0.19, 0], [0, -KD / 2 + 0.19, 0], [7.5, -KD / 2 + 0.19, 0],
      [-KG / 2 + 0.19, -2.5, Math.PI / 2], [KG / 2 - 0.19, -2.5, Math.PI / 2]
    ]) {
      const cam = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), M.cam);
      cam.position.set(px, ZY + 1.9, pz);
      cam.rotation.y = ry;
      cam.userData.birlestirme = false;
      g.add(cam);
      // söve
      kutu(ry === 0 ? 2.1 : 0.12, 0.12, ry === 0 ? 0.12 : 2.1, M.betonKoyu,
        px, ZY + 2.62, pz);
    }

    /* ---------- İÇ DÖŞEME: ranzalar ---------- */
    /* İki sıra çift katlı ranza, arada koridor. */
    for (let sira = 0; sira < 2; sira++) {
      const pz = sira === 0 ? -KD / 2 + 1.5 : KD / 2 - 1.5;
      for (let i = 0; i < 6; i++) {
        const px = -KG / 2 + 2.2 + i * 3.5;
        for (let kat = 0; kat < 2; kat++) {
          const y = ZY + 0.5 + kat * 1.05;
          kutu(1.9, 0.1, 0.95, M.metal, px, y, pz);
          kutu(1.78, 0.17, 0.86, M.carsaf, px, y + 0.14, pz);
          kutu(1.1, 0.1, 0.9, M.battaniye, px + 0.3, y + 0.2, pz);
          kutu(0.42, 0.13, 0.62, M.carsaf, px - 0.68, y + 0.2, pz);  // yastık
        }
        // ranza dikmeleri
        for (const dx of [-0.92, 0.92]) {
          for (const dz of [-0.45, 0.45]) {
            kutu(0.08, 2.0, 0.08, M.metal, px + dx, ZY + 1.0, pz + dz);
          }
        }
        // ayakucu sandığı
        kutu(0.8, 0.45, 0.5, M.ahsap, px + 1.25, ZY + 0.22, pz);
      }
      carp(0, ZY + 1.0, pz, KG - 3.4, 2.0, 1.1);
    }

    /* ---------- silah rafı ---------- */
    for (const yon of [-1, 1]) {
      const px = yon * (KG / 2 - 1.1);
      kutu(1.4, 2.2, 0.5, M.ahsapKoyu, px, ZY + 1.1, 3.6 * yon);
      carp(px, ZY + 1.1, 3.6 * yon, 1.4, 2.2, 0.5);
      for (let i = 0; i < 4; i++) {
        // raftaki tüfekler
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.95, 0.07), M.metal);
        t.position.set(px - 0.45 + i * 0.3, ZY + 1.15, 3.6 * yon + 0.3);
        t.rotation.z = rastgele(-0.07, 0.07);
        g.add(t);
        const kundak = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.1), M.ahsap);
        kundak.position.set(px - 0.45 + i * 0.3, ZY + 0.8, 3.6 * yon + 0.3);
        g.add(kundak);
      }
    }

    /* ---------- cephane ve malzeme sandıkları ---------- */
    for (let i = 0; i < 7; i++) {
      const px = -KG / 2 + 2.0 + i * 1.4;
      const sandik = kutu(1.1, 0.6, 0.72, M.yesil, px, ZY + 0.3, 0);
      sandik.rotation.y = rastgele(-0.08, 0.08);
      if (i % 2 === 0) {
        kutu(1.0, 0.5, 0.66, M.ahsap, px, ZY + 0.85, 0);
      }
    }
    carp(0, ZY + 0.5, 0, KG - 4, 1.2, 0.9);

    /* ---------- dolaplar ---------- */
    for (let i = 0; i < 4; i++) {
      const px = KG / 2 - 2.4 - i * 1.0;
      kutu(0.9, 2.0, 0.6, M.metal, px, ZY + 1.0, -KD / 2 + 0.6);
      // kapı çizgisi
      kutu(0.04, 1.9, 0.02, M.betonKoyu, px, ZY + 1.0, -KD / 2 + 0.31);
    }
    carp(KG / 2 - 3.9, ZY + 1.0, -KD / 2 + 0.6, 4.0, 2.0, 0.6);

    /* ---------- harita masası ve bayrak ---------- */
    kutu(2.6, 0.1, 1.2, M.ahsap, -KG / 2 + 3.4, ZY + 0.88, -KD / 2 + 1.4);
    for (const dx of [-1.1, 1.1]) {
      for (const dz of [-0.45, 0.45]) {
        kutu(0.09, 0.88, 0.09, M.ahsap, -KG / 2 + 3.4 + dx, ZY + 0.44, -KD / 2 + 1.4 + dz);
      }
    }
    const bayrakDirek = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.6, 7), M.metalAcik);
    bayrakDirek.position.set(KG / 2 - 1.2, ZY + 1.3, -KD / 2 + 1.2);
    g.add(bayrakDirek);
    const bayrak = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), M.kirmizi);
    bayrak.position.set(KG / 2 - 1.95, ZY + 2.1, -KD / 2 + 1.2);
    bayrak.userData.birlestirme = false;
    g.add(bayrak);

    /* ---------- tabela ---------- */
    const tabela = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3),
      new THREE.MeshBasicMaterial({ map: tabelaDokusu('ASKERÎ KIŞLA', 'ER EĞİTİM TABURU') }));
    tabela.position.set(0, ZY + KAPI_Y + 0.72, KD / 2 + 0.2);
    tabela.userData.birlestirme = false;
    g.add(tabela);

    /* ---------- giriş basamakları ve sundurma ---------- */
    for (let i = 0; i < 3; i++) {
      kutu(KAPI_G + 2.2, ZY * (1 - i * 0.3) + 0.14, 0.6, M.beton,
        0, (ZY * (1 - i * 0.3) + 0.14) / 2 - 0.07, KD / 2 + 0.5 + i * 0.6);
    }
    kutu(6.0, 0.2, 2.6, M.metal, 0, ZY + KAPI_Y + 0.95, KD / 2 + 1.4);
    for (const dx of [-2.6, 2.6]) {
      kutu(0.14, KAPI_Y + 0.9, 0.14, M.metal, dx, ZY + (KAPI_Y + 0.9) / 2, KD / 2 + 2.5);
    }

    /* ---------- iç ışık ---------- */
    this._icIsikEkle(g, new THREE.Vector3(-6.5, ZY + KKAT - 0.35, 0), 30);
    this._icIsikEkle(g, new THREE.Vector3(6.5, ZY + KKAT - 0.35, 0), 30);
    this._icIsikEkle(g, new THREE.Vector3(0, ZY + KKAT - 0.35, 0), 26);

    grubuBirlestir(g, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(g);

    /* ---------- kapı önü: dizilme hattı ---------- */
    this.kislaKapisi.set(x, this.arazi.yukseklik(x, z + KD / 2 + 3.4), z + KD / 2 + 3.4);
    /* Kapıdan çıkan askerler kapının önünde, kapıya dönük
       olarak tek sıra dizilir. */
    for (let i = 0; i < 8; i++) {
      const dx = -7.0 + i * 2.0;
      const nx = x + dx;
      const nz = z + KD / 2 + 6.5;
      this.dizilmeNoktalari.push(new THREE.Vector3(nx, this.arazi.yukseklik(nx, nz), nz));
    }
  }

  /* ============================================================
     SAHRA HASTANESİ
     ============================================================ */
  _hastaneKur() {
    const { x, z } = HASTANE_KONUM;
    const yk = this._tabanBul(x, z, HG, HD);
    const taban = yk.min;
    const ZY = yk.max - taban + 0.2;
    HASTANE_KONUM.y = taban;

    const g = new THREE.Group();
    g.position.set(x, taban, z);
    g.updateMatrixWorld(true);
    const { kutu, carp } = this._yapici(g);
    const M = this.mal;

    this.icZeminler.push({
      x, z, aci: 0, yarimG: HG / 2 - 0.3, yarimD: HD / 2 - 0.3,
      y: taban + ZY, tavan: taban + ZY + HKAT
    });

    const KAPI_G = 3.0, KAPI_Y = 2.6;

    kutu(HG + 1.2, ZY + 1.4, HD + 1.2, M.betonKoyu, 0, (ZY - 1.4) / 2, 0);
    kutu(HG, 0.24, HD, M.beton, 0, ZY - 0.12, 0);

    kutu(HG, HKAT, 0.36, M.siva, 0, ZY + HKAT / 2, -HD / 2);
    carp(0, ZY + HKAT / 2, -HD / 2, HG, HKAT, 0.36);
    for (const yon of [-1, 1]) {
      kutu(0.36, HKAT, HD, M.siva, yon * HG / 2, ZY + HKAT / 2, 0);
      carp(yon * HG / 2, ZY + HKAT / 2, 0, 0.36, HKAT, HD);
    }
    const yanGen = (HG - KAPI_G) / 2;
    for (const yon of [-1, 1]) {
      const px = yon * (KAPI_G / 2 + yanGen / 2);
      kutu(yanGen, HKAT, 0.36, M.siva, px, ZY + HKAT / 2, HD / 2);
      carp(px, ZY + HKAT / 2, HD / 2, yanGen, HKAT, 0.36);
    }
    kutu(KAPI_G + 0.4, HKAT - KAPI_Y, 0.36, M.siva, 0, ZY + KAPI_Y + (HKAT - KAPI_Y) / 2, HD / 2);

    // çatı
    kutu(HG + 1.0, 0.3, HD + 1.0, M.betonKoyu, 0, ZY + HKAT + 0.15, 0);
    carp(0, ZY + HKAT + 0.15, 0, HG + 1.0, 0.3, HD + 1.0);

    // pencereler
    for (const [px, pz] of [[-6, HD / 2 - 0.19], [6, HD / 2 - 0.19],
      [-6, -HD / 2 + 0.19], [0, -HD / 2 + 0.19], [6, -HD / 2 + 0.19]]) {
      const cam = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), M.cam);
      cam.position.set(px, ZY + 1.95, pz);
      cam.userData.birlestirme = false;
      g.add(cam);
    }

    /* ---------- karyolalar ---------- */
    /* İki sıra, altı yatak. Her yatağın başucunda serum askısı
       ve küçük bir sehpa vardır. Tedavi gören askerler bu
       yataklara yatırılır. */
    this.hastaneYataklari.length = 0;
    for (let sira = 0; sira < 2; sira++) {
      const pz = sira === 0 ? -HD / 2 + 1.9 : HD / 2 - 2.6;
      for (let i = 0; i < 3; i++) {
        const px = -HG / 2 + 3.2 + i * 5.2;
        kutu(2.0, 0.12, 1.0, M.metalAcik, px, ZY + 0.56, pz);
        kutu(1.88, 0.2, 0.92, M.carsaf, px, ZY + 0.72, pz);
        kutu(0.46, 0.14, 0.6, M.carsaf, px - 0.7, ZY + 0.85, pz);
        kutu(1.0, 0.08, 0.94, M.battaniye, px + 0.4, ZY + 0.84, pz);
        for (const dx of [-0.95, 0.95]) {
          for (const dz of [-0.46, 0.46]) {
            kutu(0.07, 0.56, 0.07, M.metalAcik, px + dx, ZY + 0.28, pz + dz);
          }
        }
        // baş ve ayak ucu korkuluğu
        kutu(0.06, 0.5, 1.0, M.metalAcik, px - 1.0, ZY + 0.85, pz);
        kutu(0.06, 0.38, 1.0, M.metalAcik, px + 1.0, ZY + 0.8, pz);
        // serum askısı
        const askiDirek = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6), M.metalAcik);
        askiDirek.position.set(px - 1.25, ZY + 0.9, pz - 0.3);
        g.add(askiDirek);
        const torba = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.08),
          new THREE.MeshStandardMaterial({ color: 0xcfe0d6, roughness: 0.4,
            transparent: true, opacity: 0.85 }));
        torba.position.set(px - 1.25, ZY + 1.65, pz - 0.3);
        torba.userData.birlestirme = false;
        g.add(torba);
        // sehpa
        kutu(0.5, 0.7, 0.5, M.metal, px + 1.45, ZY + 0.35, pz);

        const yatakYerel = new THREE.Vector3(px, ZY + 0.78, pz);
        const yatakDunya = yatakYerel.clone();
        g.localToWorld(yatakDunya);
        this.hastaneYataklari.push({
          konum: yatakDunya, yaw: 0, dolu: false
        });
      }
      carp(0, ZY + 0.5, pz, HG - 5, 1.0, 1.1);
    }

    /* ---------- sıhhiye malzemeleri ---------- */
    for (let i = 0; i < 4; i++) {
      const px = -HG / 2 + 2.0 + i * 1.3;
      kutu(1.0, 0.55, 0.6, M.carsaf, px, ZY + 0.28, 0);
      // kızıl ay işareti
      kutu(0.3, 0.06, 0.3, M.kirmizi, px, ZY + 0.57, 0);
    }
    // ilaç dolabı
    kutu(1.2, 2.0, 0.55, M.carsaf, HG / 2 - 1.3, ZY + 1.0, -HD / 2 + 0.6);
    carp(HG / 2 - 1.3, ZY + 1.0, -HD / 2 + 0.6, 1.2, 2.0, 0.55);
    // muayene masası
    kutu(2.0, 0.1, 0.9, M.metalAcik, 0, ZY + 0.86, -HD / 2 + 1.3);
    for (const dx of [-0.85, 0.85]) {
      kutu(0.07, 0.86, 0.07, M.metalAcik, dx, ZY + 0.43, -HD / 2 + 1.3);
    }
    // yedek sedyeler (duvara dayalı)
    for (let i = 0; i < 2; i++) {
      const sedye = kutu(0.12, 1.9, 0.62, M.yesil,
        -HG / 2 + 0.6, ZY + 0.95, 3.0 + i * 0.8);
      sedye.rotation.z = 0.12;
    }

    /* ---------- tabela ve kızıl ay ---------- */
    const tabela = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.35),
      new THREE.MeshBasicMaterial({ map: tabelaDokusu('SAHRA HASTANESİ', 'ACİL · SIHHİYE', '#d05a4e') }));
    tabela.position.set(0, ZY + KAPI_Y + 0.75, HD / 2 + 0.2);
    tabela.userData.birlestirme = false;
    g.add(tabela);

    // çatıda kızıl ay panosu
    const pano = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.14), M.carsaf);
    pano.position.set(0, ZY + HKAT + 1.6, HD / 2 - 0.2);
    g.add(pano);
    const ayDis = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), M.kirmizi);
    ayDis.position.set(0, ZY + HKAT + 1.6, HD / 2 - 0.1);
    ayDis.userData.birlestirme = false;
    g.add(ayDis);
    const ayIc = new THREE.Mesh(new THREE.CircleGeometry(0.68, 24), M.carsaf);
    ayIc.position.set(0.3, ZY + HKAT + 1.62, HD / 2 - 0.08);
    ayIc.userData.birlestirme = false;
    g.add(ayIc);
    for (const dx of [-1.1, 1.1]) {
      kutu(0.16, 1.7, 0.16, M.metal, dx, ZY + HKAT + 0.9, HD / 2 - 0.2);
    }

    // giriş rampası (sedye girebilsin)
    const rampa = kutu(KAPI_G + 2.0, 0.2, 3.2, M.beton, 0, ZY / 2, HD / 2 + 1.7);
    rampa.rotation.x = -Math.atan2(ZY, 3.2);

    this._icIsikEkle(g, new THREE.Vector3(-5, ZY + HKAT - 0.35, 0), 28);
    this._icIsikEkle(g, new THREE.Vector3(5, ZY + HKAT - 0.35, 0), 28);

    grubuBirlestir(g, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(g);

    /* Sedye ekibinin çıkıp girdiği nokta. */
    this.hastaneKapisi = new THREE.Vector3(
      x, this.arazi.yukseklik(x, z + HD / 2 + 4), z + HD / 2 + 4
    );
  }

  /* ============================================================
     Çevre: yol, direkler, araç parkı
     ============================================================ */
  _cevreKur() {
    const g = new THREE.Group();
    const M = this.mal;
    const { kutu } = this._yapici(g);

    /* Kışla ile hastaneyi birbirine ve üsse bağlayan toprak yol:
       ince, koyu bir şerit. */
    const yolMal = new THREE.MeshStandardMaterial({ color: 0x6b5c45, roughness: 1 });
    const yolNoktalari = [
      [KISLA_KONUM.x, KISLA_KONUM.z - 17],
      [-10, 86], [12, 84], [HASTANE_KONUM.x - 11.5, HASTANE_KONUM.z - 2],
      [16, 76], [26, 57]
    ].map(([x, z]) => new THREE.Vector3(x, 0, z));
    /* Araziye giydirilen tek şerit. Eskiden ayrı ayrı düz levhalar
       diziliyordu; eğimde levhaların ucu havada kalıyordu. */
    const egri = new THREE.CatmullRomCurve3(yolNoktalari, false, 'centripetal');
    const adim = 96, enler = [-2.6, -1.3, 0, 1.3, 2.6], pos = [], nor = [], uv = [], ind = [];
    const nk = new THREE.Vector3(), te = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i <= adim; i++) {
      egri.getPointAt(i / adim, nk); egri.getTangentAt(i / adim, te);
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

    /* Aydınlatma direkleri */
    for (const [px, pz] of [
      [KISLA_KONUM.x - 13, KISLA_KONUM.z - 10],
      [KISLA_KONUM.x + 13, KISLA_KONUM.z - 10],
      [HASTANE_KONUM.x - 11, HASTANE_KONUM.z + 8],
      [HASTANE_KONUM.x + 11, HASTANE_KONUM.z + 8]
    ]) {
      const taban = this.arazi.yukseklik(px, pz);
      const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 7), M.metal);
      direk.position.set(px, taban + 3.1, pz);
      direk.castShadow = true;
      g.add(direk);
      const kol = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.12), M.metal);
      kol.position.set(px + 0.5, taban + 6.1, pz);
      g.add(kol);
      const lamba = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3),
        new THREE.MeshBasicMaterial({ color: 0x2a2418 }));
      lamba.position.set(px + 1.0, taban + 6.0, pz);
      lamba.userData.birlestirme = false;
      g.add(lamba);
      const isik = new THREE.PointLight(0xffe0b0, 0, 24, 2);
      isik.position.set(px + 1.0, taban + 5.9, pz);
      this.dunya.motor?.sahne.add(isik);
      this.isiklar.push({ nokta: isik, cam: lamba, dis: true, guc: 22 });
    }

    /* Kışla önünde tören alanı: beton platform ve bayrak direği */
    const alanTaban = this.arazi.yukseklik(KISLA_KONUM.x, KISLA_KONUM.z - 9);
    const alan = new THREE.Mesh(new THREE.BoxGeometry(26, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: 0x918b7c, roughness: 0.96 }));
    alan.position.set(KISLA_KONUM.x, alanTaban + 0.06, KISLA_KONUM.z - 11);
    alan.receiveShadow = true;
    g.add(alan);

    const gonder = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 11, 9), M.metalAcik);
    gonder.position.set(KISLA_KONUM.x, alanTaban + 5.5, KISLA_KONUM.z - 16);
    gonder.castShadow = true;
    g.add(gonder);
    const toren = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.0), M.kirmizi);
    toren.position.set(KISLA_KONUM.x + 1.6, alanTaban + 9.6, KISLA_KONUM.z - 16);
    toren.userData.birlestirme = false;
    g.add(toren);

    /* Araç parkı: birkaç kamyon silueti */
    for (let i = 0; i < 3; i++) {
      const px = KISLA_KONUM.x + 17 + i * 5.2;
      const pz = KISLA_KONUM.z + 2 + rastgele(-1.5, 1.5);
      const taban = this.arazi.yukseklik(px, pz);
      const kasa = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.1, 5.2), M.yesil);
      kasa.position.set(px, taban + 1.6, pz);
      kasa.castShadow = true;
      g.add(kasa);
      const kabin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 1.9), M.yesil);
      kabin.position.set(px, taban + 1.35, pz + 3.4);
      kabin.castShadow = true;
      g.add(kabin);
      for (const dx of [-1.0, 1.0]) {
        for (const dz of [-1.6, 1.4, 3.3]) {
          const tekerlek = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.55, 0.36, 12),
            new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.95 }));
          tekerlek.rotation.z = Math.PI / 2;
          tekerlek.position.set(px + dx, taban + 0.55, pz + dz);
          g.add(tekerlek);
        }
      }
      this.carpisanlar.push({
        min: new THREE.Vector3(px - 1.3, taban, pz - 2.8),
        max: new THREE.Vector3(px + 1.3, taban + 2.8, pz + 4.4)
      });
      this.siperler.push({ konum: new THREE.Vector3(px, taban + 1, pz), yukseklik: 2.2 });
    }

    grubuBirlestir(g, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(g);
  }

  _icIsikEkle(g, yerelKonum, guc) {
    const dunyaKonum = yerelKonum.clone();
    g.localToWorld(dunyaKonum);
    const isik = new THREE.PointLight(0xffe4bc, guc, 26, 1.7);
    isik.position.copy(dunyaKonum);
    this.dunya.motor?.sahne.add(isik);
    this.isiklar.push({ nokta: isik, guc });
    const ampul = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe8c4 }));
    ampul.position.copy(yerelKonum);
    ampul.userData.birlestirme = false;
    g.add(ampul);
  }

  /* ------------------------------------------------------------ */
  /** Bina içindeki zemin kotu (yoksa null). */
  zemin(x, y, z) {
    for (const oda of this.icZeminler) {
      if (Math.abs(x - oda.x) >= oda.yarimG || Math.abs(z - oda.z) >= oda.yarimD) continue;
      if (y > oda.tavan) continue;
      return oda.y;
    }
    return null;
  }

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

  guncelle(dt, zaman, karanlik) {
    /* Her iki bina da kapalı hacimdir: gündüz bile içerisi
       karanlık kalıyordu. İç aydınlatma sürekli yanar, karanlıkta
       güçlenir. Dış direkler yalnızca gece yanar. */
    for (const i of this.isiklar) {
      if (i.dis) {
        const acik = !!karanlik;
        if (i.nokta.visible === acik) continue;
        i.nokta.visible = acik;
        i.nokta.intensity = acik ? (i.guc ?? 14) : 0;
        i.cam?.material.color.setHex(acik ? 0xfff0d0 : 0x2a2418);
        continue;
      }
      const guc = (i.guc ?? 14) * (karanlik ? 1 : 0.62);
      if (Math.abs(i.nokta.intensity - guc) < 0.01 && i.nokta.visible) continue;
      i.nokta.visible = true;
      i.nokta.intensity = guc;
    }
  }

  yikim() {
    for (const i of this.isiklar) i.nokta?.parent?.remove(i.nokta);
    this.nesne.traverse((n) => {
      n.geometry?.dispose?.();
      if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose?.());
      else n.material?.dispose?.();
    });
  }
}

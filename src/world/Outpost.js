/* ============================================================
   BORGENEKON — karakol
   Sınır hattının gerisinde, içine girilebilen iki katlı
   gözetleme karakolu: alt kat nöbet odası, üst kat gözetleme
   platformu ve projektör.
   ============================================================ */

import * as THREE from 'three';
import { yuzeyleriVer } from './YapiYuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { rastgele } from '../core/Utils.js';

export const KARAKOL_LISTESI = [
  { x: -58, z: 16, aci: 0.0 },
  { x: 54, z: 18, aci: -0.055 }
];

const G = 10.5, D = 8.5, KAT = 3.1;

export class Karakollar {
  constructor(dunya) {
    this.dunya = dunya;
    this.arazi = dunya.arazi;
    this.carpisanlar = [];
    this.siperler = [];
    this.etkilesimler = [];
    this.icZeminler = [];
    this.isiklar = [];
    this.nesne = new THREE.Group();
    this.nesne.name = 'karakollar';

    this.mal = {
      beton: new THREE.MeshStandardMaterial({ color: 0x8b8779, roughness: 0.95 }),
      betonKoyu: new THREE.MeshStandardMaterial({ color: 0x615d53, roughness: 0.96 }),
      siva: new THREE.MeshStandardMaterial({ color: 0xa79b80, roughness: 0.94 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x565a5c, roughness: 0.5, metalness: 0.72 }),
      ahsap: new THREE.MeshStandardMaterial({ color: 0x6a4f30, roughness: 0.9 }),
      kum: new THREE.MeshStandardMaterial({ color: 0xa89878, roughness: 0.95 }),
      cam: new THREE.MeshStandardMaterial({
        color: 0x8fb4c8, roughness: 0.08, metalness: 0.1,
        transparent: true, opacity: 0.22
      })
    };

    yuzeyleriVer(this.mal, { beton: 'beton', betonKoyu: 'tas', siva: 'siva', ahsap: 'ahsap' });

    for (const k of KARAKOL_LISTESI) this._kur(k);
  }

  _araziYukseklikleri(x, z, aci) {
    let min = Infinity, max = -Infinity;
    const adimX = Math.max(1, Math.ceil(G / 2));
    const adimZ = Math.max(1, Math.ceil(D / 2));
    const c = Math.cos(aci), s = Math.sin(aci);
    for (let i = 0; i <= adimX; i++) {
      const lx = -G / 2 + (G * i) / adimX;
      for (let k = 0; k <= adimZ; k++) {
        const lz = -D / 2 + (D * k) / adimZ;
        const y = this.arazi.yukseklik(x + lx * c + lz * s, z - lx * s + lz * c);
        min = Math.min(min, y);
        max = Math.max(max, y);
      }
    }
    return { min, max };
  }

  _kur(tanim) {
    const { x, z, aci } = tanim;
    const araziYukseklikleri = this._araziYukseklikleri(x, z, aci);
    const taban = araziYukseklikleri.min - 0.1;
    const ZY = araziYukseklikleri.max - taban + 0.14;
    this.icZeminler.push({
      x, z, aci, yarimG: G / 2 - 0.16, yarimD: D / 2 - 0.16,
      y: taban + ZY, tavan: taban + ZY + KAT
    });
    const g = new THREE.Group();
    g.position.set(x, taban, z);
    g.rotation.y = aci;
    g.updateMatrixWorld(true);

    const M = this.mal;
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
      const yc = new THREE.Vector3(sx, sy, sz);
      // yalnızca Y ekseninde döndüğü için eksen uzunlukları takas edilir
      const c = Math.abs(Math.cos(aci)), sn = Math.abs(Math.sin(aci));
      const ex = sx * c + sz * sn, ez = sx * sn + sz * c;
      const kutu = {
        min: new THREE.Vector3(v.x - ex / 2, v.y - sy / 2, v.z - ez / 2),
        max: new THREE.Vector3(v.x + ex / 2, v.y + sy / 2, v.z + ez / 2)
      };
      // çeyrek dönüşten sapma varsa kutunun kendi ekseninde çözülsün
      if (Math.abs(Math.sin(2 * aci)) > 2e-3) {
        kutu.aciY = aci;
        kutu.mx = v.x; kutu.mz = v.z;
        kutu.yx = sx / 2; kutu.yz = sz / 2;
      }
      this.carpisanlar.push(kutu);
      return yc;
    };

    const KAPI_G = 2.1, KAPI_Y = 2.3;

    /* ---------- temel ve zemin ---------- */
    const temelAlt = -1.12, temelUst = ZY - 0.15;
    kutu(G + 1.0, temelUst - temelAlt, D + 1.0, M.betonKoyu,
      0, (temelAlt + temelUst) / 2, 0);
    kutu(G, 0.2, D, M.beton, 0, ZY - 0.1, 0);

    /* ---------- alt kat duvarları ---------- */
    // arka
    kutu(G, KAT, 0.32, M.siva, 0, ZY + KAT / 2, -D / 2);
    carp(0, ZY + KAT / 2, -D / 2, G, KAT, 0.32);
    // yanlar (pencereli)
    for (const yon of [-1, 1]) {
      kutu(0.32, KAT, D, M.siva, yon * G / 2, ZY + KAT / 2, 0);
      carp(yon * G / 2, ZY + KAT / 2, 0, 0.32, KAT, D);
    }
    // ön: kapı boşluğu
    const yanGen = (G - KAPI_G) / 2;
    for (const yon of [-1, 1]) {
      const px = yon * (KAPI_G / 2 + yanGen / 2);
      kutu(yanGen, KAT, 0.32, M.siva, px, ZY + KAT / 2, D / 2);
      carp(px, ZY + KAT / 2, D / 2, yanGen, KAT, 0.32);
    }
    kutu(KAPI_G + 0.3, KAT - KAPI_Y, 0.32, M.siva, 0, ZY + KAPI_Y + (KAT - KAPI_Y) / 2, D / 2);

    // eşik basamakları
    for (let i = 0; i < 2; i++) {
      kutu(KAPI_G + 0.9, ZY * (1 - i * 0.45) + 0.1, 0.55, M.beton,
        0, (ZY * (1 - i * 0.45) + 0.1) / 2 - 0.05, D / 2 + 0.45 + i * 0.55);
    }

    /* ---------- pencereler (cam + söve) ---------- */
    for (const [px, pz, ry] of [
      [-G / 2 + 0.17, -1.8, Math.PI / 2], [-G / 2 + 0.17, 1.8, Math.PI / 2],
      [G / 2 - 0.17, -1.8, Math.PI / 2], [G / 2 - 0.17, 1.8, Math.PI / 2],
      [-2.6, -D / 2 + 0.17, 0], [2.6, -D / 2 + 0.17, 0]
    ]) {
      const cam = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), M.cam);
      cam.position.set(px, ZY + 1.65, pz);
      cam.rotation.y = ry;
      cam.userData.birlestirme = false;
      g.add(cam);
    }

    /* ---------- alt kat döşemesi ---------- */
    // nöbet masası ve telsiz
    kutu(2.4, 0.1, 1.0, M.ahsap, -2.4, ZY + 0.78, -D / 2 + 1.1);
    kutu(0.5, 0.34, 0.38, M.metal, -3.2, ZY + 1.0, -D / 2 + 1.1);
    // ranza
    for (let kat = 0; kat < 2; kat++) {
      const yk = ZY + 0.45 + kat * 0.95;
      kutu(2.0, 0.12, 0.95, M.metal, G / 2 - 1.5, yk, -D / 2 + 1.2);
      kutu(1.9, 0.16, 0.88, M.kum, G / 2 - 1.5, yk + 0.14, -D / 2 + 1.2);
    }
    const yatakNokta = new THREE.Vector3(G / 2 - 1.5, ZY + 0.6, -D / 2 + 1.2);
    const dk = yatakNokta.clone(); g.localToWorld(dk);
    this.etkilesimler.push({ tur: 'yatak', konum: dk, yaricap: 2.2, metin: 'UYU', yaw: aci });
    // silah rafı
    kutu(2.6, 0.12, 0.4, M.ahsap, 0, ZY + 1.35, -D / 2 + 0.4);
    for (let i = 0; i < 4; i++) {
      kutu(0.1, 1.1, 0.1, M.metal, -1.0 + i * 0.66, ZY + 0.9, -D / 2 + 0.4);
    }
    // sandıklar
    for (let i = 0; i < 3; i++) {
      kutu(0.85, 0.55, 0.6, M.ahsap, -G / 2 + 1.1, ZY + 0.3, 0.4 + i * 0.75);
    }

    /* ---------- üst kat döşemesi + merdiven ---------- */
    kutu(G, 0.26, D, M.beton, 0, ZY + KAT, 0);
    carp(0, ZY + KAT, 0, G, 0.26, D - 2.6);     // merdiven boşluğu için daraltıldı
    // merdiven
    const basamakSayi = 9;
    for (let i = 0; i < basamakSayi; i++) {
      const by = ZY + 0.18 + i * (KAT / basamakSayi);
      const bz = D / 2 - 1.0 - i * 0.34;
      kutu(1.5, 0.16, 0.36, M.beton, G / 2 - 1.3, by, bz);
      carp(G / 2 - 1.3, by, bz, 1.5, 0.16, 0.36);
    }
    // korkuluk
    for (let i = 0; i < basamakSayi; i += 2) {
      kutu(0.06, 0.95, 0.06, M.metal, G / 2 - 2.05,
        ZY + 0.6 + i * (KAT / basamakSayi), D / 2 - 1.0 - i * 0.34);
    }

    /* ---------- üst kat: gözetleme platformu ---------- */
    const UY = ZY + KAT + 0.26;
    // alçak duvar (parapet) + ateş mazgalları
    for (const [sx, sz, px, pz] of [
      [G, 0.3, 0, -D / 2], [G, 0.3, 0, D / 2],
      [0.3, D, -G / 2, 0], [0.3, D, G / 2, 0]
    ]) {
      kutu(sx, 1.15, sz, M.siva, px, UY + 0.575, pz);
      carp(px, UY + 0.575, pz, sx, 1.15, sz);
    }
    // kum torbası takviyesi
    for (let i = 0; i < 9; i++) {
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.52, 3, 7), M.kum);
      t.rotation.z = Math.PI / 2;
      t.position.set(-G / 2 + 1.2 + (i % 5) * 0.86, UY + 1.3 + Math.floor(i / 5) * 0.46, -D / 2 + 0.55);
      t.castShadow = true;
      g.add(t);
    }
    // üstü açık, sadece bir sundurma
    kutu(5.0, 0.22, 3.6, M.betonKoyu, G / 2 - 2.8, UY + 2.5, -D / 2 + 2.2);
    for (const [px, pz] of [[G / 2 - 0.7, -D / 2 + 0.7], [G / 2 - 0.7, -D / 2 + 3.7],
      [G / 2 - 4.9, -D / 2 + 0.7], [G / 2 - 4.9, -D / 2 + 3.7]]) {
      kutu(0.16, 2.4, 0.16, M.metal, px, UY + 1.3, pz);
    }
    // dürbün / gözetleme sehpası
    const sehpa = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.2, 7), M.metal);
    sehpa.position.set(-2.0, UY + 0.6, D / 2 - 1.3);
    g.add(sehpa);
    const durbun = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.5, 10), M.metal);
    durbun.rotation.z = Math.PI / 2;
    durbun.position.set(-2.0, UY + 1.25, D / 2 - 1.3);
    g.add(durbun);

    /* ---------- projektör ---------- */
    const pGovde = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.52, 14), M.metal);
    pGovde.rotation.z = Math.PI / 2;
    pGovde.position.set(2.6, UY + 1.5, D / 2 - 1.1);
    g.add(pGovde);
    const pCam = new THREE.Mesh(new THREE.CircleGeometry(0.33, 16),
      new THREE.MeshBasicMaterial({ color: 0x2a2418 }));
    pCam.position.set(2.88, UY + 1.5, D / 2 - 1.1);
    pCam.rotation.y = Math.PI / 2;
    pCam.userData.birlestirme = false;
    g.add(pCam);
    const pDirek = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 7), M.metal);
    pDirek.position.set(2.6, UY + 0.9, D / 2 - 1.1);
    g.add(pDirek);

    const isikKonum = new THREE.Vector3(2.9, UY + 1.5, D / 2 - 1.1);
    const dIsik = isikKonum.clone(); g.localToWorld(dIsik);
    const spot = new THREE.SpotLight(0xffeccc, 0, 85, 0.3, 0.45, 1.4);
    spot.position.copy(dIsik);
    spot.target.position.set(dIsik.x, dIsik.y - 6, dIsik.z - 48);
    this.dunya.motor?.sahne.add(spot);
    this.dunya.motor?.sahne.add(spot.target);
    this.isiklar.push({ spot, cam: pCam, faz: rastgele(0, 6.28) });

    /* ---------- tabela ve bayrak ---------- */
    const tuval = document.createElement('canvas');
    tuval.width = 384; tuval.height = 84;
    const c = tuval.getContext('2d');
    c.fillStyle = '#1c2016'; c.fillRect(0, 0, 384, 84);
    c.strokeStyle = '#c9a23a'; c.lineWidth = 4; c.strokeRect(5, 5, 374, 74);
    c.fillStyle = '#e8dcae'; c.font = 'bold 32px Arial'; c.textAlign = 'center';
    c.fillText('SINIR KARAKOLU', 192, 52);
    const doku = new THREE.CanvasTexture(tuval);
    doku.colorSpace = THREE.SRGBColorSpace;
    const tabela = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.8),
      new THREE.MeshBasicMaterial({ map: doku }));
    tabela.position.set(0, ZY + KAPI_Y + 0.5, D / 2 + 0.18);
    tabela.userData.birlestirme = false;
    g.add(tabela);

    /* ---------- çevre: beton bariyerler ve siper ---------- */
    for (let i = 0; i < 5; i++) {
      const bx = -G / 2 - 1.2 + i * 0.1;
      const bz = -D / 2 + 1.4 + i * 1.5;
      const bar = kutu(0.9, 1.0, 1.3, M.betonKoyu, bx, 0.5, bz);
      bar.rotation.y = rastgele(-0.12, 0.12);
      const v = new THREE.Vector3(bx, 0.5, bz); g.localToWorld(v);
      this.siperler.push({ konum: v.clone(), yukseklik: 1.0 });
      carp(bx, 0.5, bz, 0.9, 1.0, 1.3);
    }

    /* ---------- iç ışık ---------- */
    const icKonum = new THREE.Vector3(0, ZY + KAT - 0.4, -1.0);
    const icD = icKonum.clone(); g.localToWorld(icD);
    const icIsik = new THREE.PointLight(0xffd2a0, 0, 14, 2);
    icIsik.position.copy(icD);
    this.dunya.motor?.sahne.add(icIsik);
    this.isiklar.push({ nokta: icIsik });
    const ampul = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe8c4 }));
    ampul.position.copy(icKonum);
    g.add(ampul);

    grubuBirlestir(g, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(g);
  }

  /** Oyuncunun yakınındaki etkileşim noktası. */
  etkilesimBul(konum) {
    for (const e of this.etkilesimler) {
      if (konum.distanceTo(e.konum) < e.yaricap) return e;
    }
    return null;
  }

  zemin(x, y, z) {
    for (const oda of this.icZeminler) {
      const dx = x - oda.x, dz = z - oda.z;
      const c = Math.cos(oda.aci), s = Math.sin(oda.aci);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) >= oda.yarimG || Math.abs(lz) >= oda.yarimD) continue;
      if (y > oda.tavan) continue;
      return oda.y;
    }
    return null;
  }

  guncelle(dt, zaman, karanlik, alarm = false) {
    for (const i of this.isiklar) {
      if (i.nokta) {
        i.nokta.intensity = karanlik ? 11 : 0;
        i.nokta.visible = !!karanlik;
        continue;
      }
      const acik = karanlik || alarm;
      i.spot.intensity = acik ? 150 : 0;
      i.spot.visible = acik;
      i.cam.material.color.setHex(acik ? 0xfff0d0 : 0x2a2418);
      if (acik) {
        // yavaşça tarama yapar
        i.faz += dt * 0.22;
        const a = Math.sin(i.faz) * 0.9;
        const p = i.spot.position;
        i.spot.target.position.set(
          p.x + Math.sin(a) * 50, p.y - 7, p.z - Math.cos(a) * 50
        );
        i.spot.target.updateMatrixWorld();
      }
    }
  }
}

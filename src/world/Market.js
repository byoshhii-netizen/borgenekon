/* ============================================================
   BORGENEKON — ikmal dükkânı (fiziksel market)
   Meskûn mahalde, üsse yürüme mesafesinde bir dükkân.
   Menüden değil, buraya gelip F ile alışveriş yapılır.
   ============================================================ */

import * as THREE from 'three';
import { yuzeyVer } from './YapiYuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { DEPO_KONUM } from './Depot.js';

export const DUKKAN_KONUM = new THREE.Vector3(DEPO_KONUM.x - 40, 0, DEPO_KONUM.z - 4);

export class IkmalDukkani {
  constructor(dunya) {
    this.dunya = dunya;
    this.arazi = dunya.arazi;
    this.carpisanlar = [];
    this.nesne = new THREE.Group();
    this.nesne.name = 'ikmal-dukkani';

    const G = 9.5, D = 7.0, Y = 3.5;
    this.en = G; this.derinlik = D;
    let enAlcak = Infinity;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
      enAlcak = Math.min(enAlcak,
        this.arazi.yukseklik(DUKKAN_KONUM.x + dx * G / 2, DUKKAN_KONUM.z + dz * D / 2));
    }
    this.taban = enAlcak - 0.08;
    this.konum = new THREE.Vector3(DUKKAN_KONUM.x, this.taban, DUKKAN_KONUM.z);
    // tezgâh önü: etkileşim noktası
    this.etkilesimKonumu = new THREE.Vector3(
      this.konum.x, this.taban, this.konum.z + D / 2 + 1.6
    );
    this.etkilesimYaricap = 3.4;

    this._kur(G, D, Y);
  }

  _kur(G, D, Y) {
    const g = new THREE.Group();
    g.position.copy(this.konum);

    const siva = new THREE.MeshStandardMaterial({ color: 0xb8a583, roughness: 0.95 });
    const sivaKoyu = new THREE.MeshStandardMaterial({ color: 0x8d7c5e, roughness: 0.96 });
    const ahsap = new THREE.MeshStandardMaterial({ color: 0x6a4a28, roughness: 0.88 });
    const ahsapKoyu = new THREE.MeshStandardMaterial({ color: 0x402a16, roughness: 0.9 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x5a5d5f, roughness: 0.5, metalness: 0.7 });
    const tente = new THREE.MeshStandardMaterial({ color: 0x7a2a22, roughness: 0.92 });
    const tenteAk = new THREE.MeshStandardMaterial({ color: 0xd8cdb6, roughness: 0.92 });

    yuzeyVer(siva, 'siva'); yuzeyVer(sivaKoyu, 'beton'); yuzeyVer(ahsap, 'ahsap'); yuzeyVer(ahsapKoyu, 'ahsap');

    /* --- temel ve zemin --- */
    const temel = new THREE.Mesh(new THREE.BoxGeometry(G + 0.7, 1.2, D + 0.7), sivaKoyu);
    temel.position.y = -0.3;
    temel.receiveShadow = true;
    g.add(temel);
    const zemin = new THREE.Mesh(new THREE.BoxGeometry(G, 0.16, D), sivaKoyu);
    zemin.position.y = 0.34;
    zemin.receiveShadow = true;
    g.add(zemin);

    /* --- duvarlar (ön cephe açık tezgâh) --- */
    // arka
    g.add(this._duvar(G, Y, 0.3, siva, 0, Y / 2 + 0.4, -D / 2));
    // yanlar
    g.add(this._duvar(0.3, Y, D, siva, -G / 2, Y / 2 + 0.4, 0));
    g.add(this._duvar(0.3, Y, D, siva, G / 2, Y / 2 + 0.4, 0));
    // ön: iki yanda duvar parçası, ortada tezgâh açıklığı
    const acik = 5.0;
    const yanGen = (G - acik) / 2;
    for (const yon of [-1, 1]) {
      g.add(this._duvar(yanGen, Y, 0.3, siva, yon * (acik / 2 + yanGen / 2), Y / 2 + 0.4, D / 2));
    }
    // açıklığın üstü
    const lento = new THREE.Mesh(new THREE.BoxGeometry(acik + 0.4, Y - 2.1, 0.32), siva);
    lento.position.set(0, 0.4 + 2.1 + (Y - 2.1) / 2, D / 2);
    g.add(lento);

    /* --- çatı + parapet --- */
    const cati = new THREE.Mesh(new THREE.BoxGeometry(G + 1.0, 0.3, D + 1.0), sivaKoyu);
    cati.position.y = Y + 0.55;
    cati.castShadow = cati.receiveShadow = true;
    g.add(cati);
    for (const [sx, sy, sz, px, pz] of [
      [G + 1.0, 0.5, 0.22, 0, -D / 2 - 0.4], [G + 1.0, 0.5, 0.22, 0, D / 2 + 0.4]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), sivaKoyu);
      p.position.set(px, Y + 0.95, pz);
      g.add(p);
    }

    /* --- çizgili tente --- */
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(G / 9, 0.06, 2.0), i % 2 ? tente : tenteAk);
      s.position.set(-G / 2 + G / 18 + i * (G / 9), 2.95, D / 2 + 1.0);
      s.rotation.x = -0.2;
      s.castShadow = true;
      g.add(s);
    }
    for (const yon of [-1, 1]) {
      const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 7), metal);
      direk.position.set(yon * (G / 2 - 0.4), 1.45, D / 2 + 1.9);
      direk.castShadow = true;
      g.add(direk);
    }

    /* --- tezgâh --- */
    const tezgah = new THREE.Mesh(new THREE.BoxGeometry(acik, 0.14, 0.9), ahsap);
    tezgah.position.set(0, 1.08, D / 2 - 0.1);
    tezgah.castShadow = true;
    g.add(tezgah);
    const tezgahOn = new THREE.Mesh(new THREE.BoxGeometry(acik, 0.72, 0.16), ahsapKoyu);
    tezgahOn.position.set(0, 0.74, D / 2 + 0.3);
    g.add(tezgahOn);
    // tezgâhta terazi ve kasa
    const kasa = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.4), metal);
    kasa.position.set(1.5, 1.28, D / 2 - 0.2);
    g.add(kasa);
    const terazi = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.1, 14), metal);
    terazi.position.set(-1.6, 1.2, D / 2 - 0.2);
    g.add(terazi);

    /* --- arka raflar + ürünler --- */
    for (let r = 0; r < 3; r++) {
      const raf = new THREE.Mesh(new THREE.BoxGeometry(G - 1.4, 0.09, 0.55), ahsap);
      raf.position.set(0, 1.1 + r * 0.72, -D / 2 + 0.55);
      g.add(raf);
      // kutular / konserveler
      for (let i = 0; i < 11; i++) {
        const tip = (i + r) % 3;
        const renk = [0x8c6a3a, 0x5f7246, 0x8a3b2c][tip];
        const m = new THREE.MeshStandardMaterial({ color: renk, roughness: 0.85 });
        let kutu;
        if (tip === 1) kutu = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 10), m);
        else kutu = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.2), m);
        kutu.position.set(-G / 2 + 0.95 + i * ((G - 2) / 10), 1.3 + r * 0.72, -D / 2 + 0.55);
        g.add(kutu);
      }
    }
    // yan duvarda sandıklar
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.55), ahsapKoyu);
      s.position.set(-G / 2 + 0.9, 0.67 + Math.floor(i / 2) * 0.5, -1.2 + (i % 2) * 0.75);
      s.castShadow = true;
      g.add(s);
    }

    /* --- tabela --- */
    const tuval = document.createElement('canvas');
    tuval.width = 512; tuval.height = 128;
    const c = tuval.getContext('2d');
    const grad = c.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#2a1a14'); grad.addColorStop(1, '#140c09');
    c.fillStyle = grad; c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#c9a23a'; c.lineWidth = 5; c.strokeRect(6, 6, 500, 116);
    c.fillStyle = '#e8d9a8';
    c.font = 'bold 46px Arial'; c.textAlign = 'center';
    c.fillText('İKMAL BAKKALI', 256, 58);
    c.fillStyle = '#9a8c66'; c.font = '20px Arial';
    c.fillText('CEPHANE · SIHHİYE · TÜTÜN · TEÇHİZAT', 256, 92);
    const doku = new THREE.CanvasTexture(tuval);
    doku.colorSpace = THREE.SRGBColorSpace;
    const tabela = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4),
      new THREE.MeshBasicMaterial({ map: doku }));
    tabela.position.set(0, 3.5, D / 2 + 0.2);
    tabela.userData.birlestirme = false;
    g.add(tabela);

    /* --- dükkân ışığı --- */
    this.isik = new THREE.PointLight(0xffd9a0, 0, 16, 2);
    this.isik.position.set(
      this.konum.x, this.taban + 2.7, this.konum.z + D / 2 - 1.2
    );
    this.dunya.motor?.sahne.add(this.isik);
    const ampul = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe6bb }));
    ampul.position.set(0, 2.7, D / 2 - 1.2);
    g.add(ampul);

    grubuBirlestir(g, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(g);

    /* --- çarpışma: duvarlar ve tezgâh --- */
    const ek = (cx, cy, cz, sx, sy, sz) => this.carpisanlar.push({
      min: new THREE.Vector3(this.konum.x + cx - sx / 2, this.taban + cy - sy / 2, this.konum.z + cz - sz / 2),
      max: new THREE.Vector3(this.konum.x + cx + sx / 2, this.taban + cy + sy / 2, this.konum.z + cz + sz / 2)
    });
    ek(0, Y / 2 + 0.4, -D / 2, G + 0.4, Y, 0.4);
    ek(-G / 2, Y / 2 + 0.4, 0, 0.4, Y, D);
    ek(G / 2, Y / 2 + 0.4, 0, 0.4, Y, D);
    for (const yon of [-1, 1]) {
      ek(yon * (acik / 2 + yanGen / 2), Y / 2 + 0.4, D / 2, yanGen, Y, 0.4);
    }
    ek(0, 0.9, D / 2 - 0.1, acik, 1.1, 1.0);     // tezgâh
  }

  _duvar(sx, sy, sz, mal, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mal);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  yakinMi(konum) {
    return konum.distanceTo(this.etkilesimKonumu) < this.etkilesimYaricap;
  }

  guncelle(dt, zaman, karanlik) {
    this.isik.intensity = karanlik ? 13 : 0;
    this.isik.visible = !!karanlik;
  }
}

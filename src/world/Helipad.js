/* ============================================================
   BORGENEKON — helikopter pisti
   Üssün yanında, park hâlinde helikopterin durduğu beton pist.
   Hava desteği çağrılınca helikopter buradan kalkar, görev
   bitince geri iner.
   ============================================================ */

import * as THREE from 'three';
import { grubuBirlestir } from '../core/Birlestir.js';
import { DEPO_KONUM } from './Depot.js';

export const PIST_KONUM = new THREE.Vector3(DEPO_KONUM.x + 26, 0, DEPO_KONUM.z - 6);
const PIST_YARICAP = 9.5;

export class HelikopterPisti {
  constructor(dunya) {
    this.dunya = dunya;
    this.arazi = dunya.arazi;
    this.carpisanlar = [];
    this.nesne = new THREE.Group();
    this.nesne.name = 'helikopter-pisti';

    this.taban = this.arazi.duzle(PIST_KONUM.x, PIST_KONUM.z, PIST_YARICAP + 0.5, 6);
    this.yaricap = PIST_YARICAP;
    this.konum = new THREE.Vector3(PIST_KONUM.x, this.taban, PIST_KONUM.z);
    this.inisNoktasi = new THREE.Vector3(PIST_KONUM.x, this.taban + 1.8, PIST_KONUM.z);

    this._kur();
  }

  _kur() {
    const g = new THREE.Group();
    g.position.copy(this.konum);

    const beton = new THREE.MeshStandardMaterial({ color: 0x5a5852, roughness: 0.95, metalness: 0.02 });
    const betonKoyu = new THREE.MeshStandardMaterial({ color: 0x3e3d39, roughness: 0.96 });
    const sari = new THREE.MeshStandardMaterial({ color: 0xc9a23a, roughness: 0.75 });
    const beyaz = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.8 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x55585a, roughness: 0.5, metalness: 0.75 });

    /* --- platform --- */
    const plaka = new THREE.Mesh(new THREE.CylinderGeometry(PIST_YARICAP, PIST_YARICAP + 0.5, 0.42, 28), beton);
    plaka.position.y = 0.21;
    plaka.receiveShadow = true;
    g.add(plaka);
    // kenar şeridi
    const kenar = new THREE.Mesh(new THREE.TorusGeometry(PIST_YARICAP - 0.55, 0.1, 6, 34), sari);
    kenar.rotation.x = Math.PI / 2;
    kenar.position.y = 0.43;
    g.add(kenar);

    /* --- H işareti --- */
    for (const dx of [-1.9, 1.9]) {
      const bacak = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.03, 5.4), beyaz);
      bacak.position.set(dx, 0.435, 0);
      g.add(bacak);
    }
    const orta = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.03, 0.75), beyaz);
    orta.position.set(0, 0.435, 0);
    g.add(orta);
    // çevre dairesi
    const daire = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.07, 6, 32), beyaz);
    daire.rotation.x = Math.PI / 2;
    daire.position.y = 0.435;
    g.add(daire);

    /* --- iniş lambaları --- */
    this.lambalar = [];
    for (let i = 0; i < 8; i++) {
      const ac = (i / 8) * Math.PI * 2;
      const x = Math.cos(ac) * (PIST_YARICAP - 0.9);
      const z = Math.sin(ac) * (PIST_YARICAP - 0.9);
      const govde = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.3, 7), metal);
      govde.position.set(x, 0.57, z);
      g.add(govde);
      const cam = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0x2a0f06 })
      );
      cam.position.set(x, 0.73, z);
      cam.userData.birlestirme = false;
      g.add(cam);
      this.lambalar.push(cam);
    }

    /* --- yakıt varilleri ve ikmal arabası --- */
    for (let i = 0; i < 4; i++) {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.92, 12),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0x5d6a3c : 0x7a3a24, roughness: 0.88 }));
      v.position.set(PIST_YARICAP - 1.4 + (i % 2) * 0.78, 0.9, -PIST_YARICAP + 1.2 + Math.floor(i / 2) * 0.78);
      v.castShadow = true;
      g.add(v);
    }
    // rüzgâr tulumu
    const tulumDirek = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 8), metal);
    tulumDirek.position.set(-PIST_YARICAP - 1.2, 2.8, PIST_YARICAP - 2);
    tulumDirek.castShadow = true;
    g.add(tulumDirek);
    this.tulum = new THREE.Group();
    this.tulum.position.set(-PIST_YARICAP - 1.2, 5.1, PIST_YARICAP - 2);
    for (let i = 0; i < 4; i++) {
      const halka = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34 - i * 0.055, 0.3 - i * 0.055, 0.42, 10, 1, true),
        new THREE.MeshStandardMaterial({
          color: i % 2 ? 0xd94f2a : 0xe8e2d4, roughness: 0.9, side: THREE.DoubleSide
        })
      );
      halka.rotation.z = Math.PI / 2;
      halka.position.x = -0.26 - i * 0.44;
      this.tulum.add(halka);
    }
    this.tulum.userData.birlestirme = false;
    g.add(this.tulum);

    /* --- çevre: kum torbası siperi ve tabela --- */
    for (let i = 0; i < 10; i++) {
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.52, 3, 7),
        new THREE.MeshStandardMaterial({ color: 0xa89878, roughness: 0.95 }));
      t.rotation.z = Math.PI / 2;
      t.position.set(-PIST_YARICAP - 0.6, 0.3 + Math.floor(i / 5) * 0.47, (i % 5) * 0.84 - 1.7);
      t.castShadow = true;
      g.add(t);
    }

    const tuval = document.createElement('canvas');
    tuval.width = 256; tuval.height = 64;
    const tg = tuval.getContext('2d');
    tg.fillStyle = '#1d2018'; tg.fillRect(0, 0, 256, 64);
    tg.strokeStyle = '#c9a23a'; tg.lineWidth = 3; tg.strokeRect(4, 4, 248, 56);
    tg.fillStyle = '#e8dcae'; tg.font = 'bold 22px Arial'; tg.textAlign = 'center';
    tg.fillText('HELİKOPTER PİSTİ', 128, 40);
    const doku = new THREE.CanvasTexture(tuval);
    doku.colorSpace = THREE.SRGBColorSpace;
    const tabela = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65),
      new THREE.MeshBasicMaterial({ map: doku }));
    tabela.position.set(-PIST_YARICAP - 0.7, 1.7, 2.6);
    tabela.rotation.y = Math.PI / 2;
    tabela.userData.birlestirme = false;
    g.add(tabela);
    const tDirek = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.8, 6), metal);
    tDirek.position.set(-PIST_YARICAP - 0.7, 0.9, 2.6);
    g.add(tDirek);

    grubuBirlestir(g, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(g);

    /* --- çarpışma: platform kenarı basamak gibi --- */
    this.carpisanlar.push({
      x: this.konum.x,
      z: this.konum.z,
      yaricap: PIST_YARICAP,
      min: new THREE.Vector3(this.konum.x - PIST_YARICAP, this.taban - 0.2, this.konum.z - PIST_YARICAP),
      max: new THREE.Vector3(this.konum.x + PIST_YARICAP, this.taban + 0.42, this.konum.z + PIST_YARICAP)
    });
  }

  /** İniş lambalarını yakıp söndürür. */
  guncelle(dt, zaman, kalkisDurumu = 'park') {
    const yanik = kalkisDurumu !== 'park';
    for (let i = 0; i < this.lambalar.length; i++) {
      const faz = zaman * 3.2 - i * 0.35;
      const guc = yanik
        ? (0.5 + 0.5 * Math.sin(faz)) * 0.9 + 0.1
        : 0.12;
      this.lambalar[i].material.color.setRGB(guc * 0.95, guc * 0.28, guc * 0.08);
    }
    // rüzgâr tulumu hafifçe sallanır
    if (this.tulum) {
      this.tulum.rotation.y = Math.sin(zaman * 0.37) * 0.5 + 0.4;
      this.tulum.rotation.z = Math.sin(zaman * 0.9) * 0.08 - 0.12;
    }
  }
}

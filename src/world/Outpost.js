/* ============================================================
   BORGENEKON — hudut karakolları
   Sınır hattının gerisinde iki gözetleme karakolu: altta nöbet
   odası ve koğuş, merdivenle çıkılan platformda camlı nöbetçi
   kulübesi, kum torbası mevzisi ve projektör.
   ============================================================ */

import * as THREE from 'three';
import { rastgele } from '../core/Utils.js';
import { gozetlemeKur } from './AskeriYapilar.js';
import { zeminBul } from './Mimar.js';

export const KARAKOL_LISTESI = [
  { x: -58, z: 16, aci: 0.0 },
  { x: 54, z: 18, aci: -0.055 }
];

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

    const govde = new THREE.MeshStandardMaterial({ color: 0x4b4f44, roughness: 0.5, metalness: 0.5 });
    for (const k of KARAKOL_LISTESI) {
      const { b, projektor } = gozetlemeKur(this, k);
      this._projektorKur(b, projektor, govde);
    }
  }

  /** Dönen projektör: gövde ışıkla birlikte hedefe bakar. */
  _projektorKur(b, [px, py, pz], govde) {
    const bas = new THREE.Group();
    bas.position.copy(b.dunya(px, py, pz));
    const g = new THREE.Mesh(new THREE.LatheGeometry(
      [[0.001, -0.3], [0.16, -0.27], [0.27, -0.12], [0.33, 0.1], [0.35, 0.18], [0.335, 0.19], [0.31, 0.12]]
        .map(([r, y]) => new THREE.Vector2(r, y)), 20), govde);
    g.rotation.x = Math.PI / 2;
    const cam = new THREE.Mesh(new THREE.CircleGeometry(0.33, 20), new THREE.MeshBasicMaterial({ color: 0x2a2418 }));
    cam.position.z = 0.17;
    for (const m of [g, cam]) { m.userData.birlestirme = false; bas.add(m); }
    this.nesne.add(bas);

    /* Işık sayısı sabit kalır: sönükken gücü 0, görünürlüğü açık. */
    const spot = new THREE.SpotLight(0xffeccc, 0, 85, 0.3, 0.45, 1.4);
    spot.position.copy(bas.position);
    spot.target.position.set(bas.position.x, bas.position.y - 6, bas.position.z - 48);
    this.dunya.motor?.sahne.add(spot);
    this.dunya.motor?.sahne.add(spot.target);
    this.isiklar.push({ spot, cam, bas, faz: rastgele(0, 6.28) });
  }

  /** Oyuncunun yakınındaki etkileşim noktası. */
  etkilesimBul(konum) {
    for (const e of this.etkilesimler) if (konum.distanceTo(e.konum) < e.yaricap) return e;
    return null;
  }

  zemin(x, y, z) { return zeminBul(this.icZeminler, x, y, z); }

  guncelle(dt, zaman, karanlik, alarm = false, guc = 1) {
    for (const i of this.isiklar) {
      const acik = (karanlik || alarm) && guc > 0;
      i.spot.intensity = acik ? 150 * guc : 0;
      i.cam.material.color.setHex(acik ? 0xfff0d0 : 0x2a2418);
      if (acik) i.faz += dt * 0.22;          // yavaşça tarama yapar
      const a = Math.sin(i.faz) * 0.9, p = i.spot.position;
      i.spot.target.position.set(p.x + Math.sin(a) * 50, p.y - 7, p.z - Math.cos(a) * 50);
      i.spot.target.updateMatrixWorld();
      i.bas.lookAt(i.spot.target.position);
    }
  }
}

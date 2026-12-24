/* ============================================================
   BORGENEKON — ikmal dükkânı (fiziksel market)
   Meskûn mahalde, üsse yürüme mesafesinde bir dükkân.
   Menüden değil, buraya gelip F ile alışveriş yapılır.
   ============================================================ */

import * as THREE from 'three';
import { ikmalKur } from './AskeriYapilar.js';
import { DEPO_KONUM } from './Depot.js';

export const DUKKAN_KONUM = new THREE.Vector3(DEPO_KONUM.x - 40, 0, DEPO_KONUM.z - 4);

export class IkmalDukkani {
  constructor(dunya) {
    this.dunya = dunya;
    this.arazi = dunya.arazi;
    this.carpisanlar = [];
    this.icZeminler = [];
    this.etkilesimler = [];
    this.siperler = [];
    this.nesne = new THREE.Group();
    this.nesne.name = 'ikmal-dukkani';
    const b = ikmalKur(this, { x: DUKKAN_KONUM.x, z: DUKKAN_KONUM.z });
    this.taban = b.y0;
    this.konum = new THREE.Vector3(DUKKAN_KONUM.x, b.y0, DUKKAN_KONUM.z);
    // tezgâh önü: etkileşim noktası
    this.etkilesimKonumu = new THREE.Vector3(this.konum.x + 0.85, b.y0, this.konum.z + 4.7);
    this.etkilesimYaricap = 3.0;
  }

  yakinMi(konum) {
    return konum.distanceTo(this.etkilesimKonumu) < this.etkilesimYaricap;
  }

  guncelle() { /* ışığı motorun ışık bütçesi yönetir */ }
}

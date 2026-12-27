/* ============================================================
   Cimen.js — OYUNCUNUN ÇEVRESİNDEKİ ÇAYIR

   İki halka: 19 metreye kadar ince, kıvrımlı teller; oradan 105
   metreye kadar iri, seyrek teller. Oyuncu yürüdükçe arkada kalan
   öbek öne taşınır (toroidal ızgara). Halka başına tek çizim;
   kenarda tel tel seyrelir, "patlayarak" belirmez. Tellerin
   kendisi OtTeli.js'te.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { yerBosMu } from './YerPlani.js';
import { otObegi, otMalzemesi } from './OtTeli.js';

const S = !!ayarlar.sade;
const YAKIN = { R: S ? 14 : 19, ADIM: S ? 0.62 : 0.5, olcek: 1, ic: 0, seyrek: 2.1, geo: () => otObegi({ n: S ? 12 : 21, yay: 0.36, boy: 0.37, en: 0.0064, seg: 2, tohum: 11, basak: 0.10 }), kalin: 9 };
/** Orta uzaklık: iri teller, zemin uzakta düz bir boya gibi durmaz. */
export const UZAK_OT = { R: S ? 70 : 105, ADIM: S ? 2.0 : 1.7, olcek: 1, ic: S ? 11 : 15, seyrek: 1.9, geo: () => otObegi({ n: S ? 13 : 22, yay: 1.15, boy: 0.46, en: 0.017, seg: 1, tohum: 29, basak: 0.08 }), kalin: 26 };

export class Cimen {
  constructor(arazi, engeller = [], ayar = YAKIN) {
    const { R, ADIM } = this.A = ayar;
    this.arazi = arazi;
    /* bina ve yol üstüne ot dikilmez: kaba doluluk ızgarası */
    this.dolu = new Set();
    for (const o of engeller) {
      const r = Math.max(o.yarimG, o.yarimD) + 0.4;
      for (let x = Math.floor((o.x - r) / ADIM); x <= (o.x + r) / ADIM; x++) for (let z = Math.floor((o.z - r) / ADIM); z <= (o.z + r) / ADIM; z++) {
        const dx = x * ADIM - o.x, dz = z * ADIM - o.z;
        if (Math.abs(dx * o.c - dz * o.s) < o.yarimG + 0.4 && Math.abs(dx * o.s + dz * o.c) < o.yarimD + 0.4) this.dolu.add(x * 4096 + z);
      }
    }
    const yog = Number(ayarlar.al('bitkiYogunlugu') ?? 1);
    this.n = Math.floor((R * 2) / ADIM); this.acik = yog > 0.05;
    this.seyrek = Math.min(0.92, 0.35 + yog * 0.5) * ayar.seyrek;
    const mal = otMalzemesi({ ad: 'cayir' + R, R, ic: ayar.ic, kalin: ayar.kalin }), geo = ayar.geo(); this.uni = mal.userData.uni;
    this.tur = new THREE.InstancedBufferAttribute(new Float32Array(this.n * this.n), 1).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aTur', this.tur);
    this.nesne = new THREE.InstancedMesh(geo, mal, this.n * this.n);
    Object.assign(this.nesne, { frustumCulled: false, castShadow: false, receiveShadow: true, name: 'cimen' });
    this.nesne.raycast = () => {};
    this.nesne.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.nesne.setColorAt(0, new THREE.Color(1, 1, 1));
    this.hx = new Int32Array(this.n * this.n).fill(1e7); this.hz = new Int32Array(this.n * this.n).fill(1e7);
    this.i = 0; this._m = new THREE.Matrix4(); this._c = new THREE.Color(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler();
    for (let i = 0; i < this.n * this.n; i++) this.nesne.setMatrixAt(i, this._m.makeScale(0, 0, 0));
    this.nesne.visible = this.acik;
  }

  guncelle(dt, zaman, k) {
    const { ADIM, olcek } = this.A;
    if (!this.acik || !k) return;
    /* ışınlanmada tutamlar birer birer değil hep birden yerleşir */ const U = this.uni.uMerkez.value; if (Math.hypot(U.x - k.x, U.y - k.z) > this.A.R) this.dolduruldu = false; U.set(k.x, k.z); this.uni.uAyakY.value = this.arazi.yukseklik(k.x, k.z) + (k.y - this.arazi.yukseklik(k.x, k.z) > 3 ? 50 : 0);
    /* Kare başına sınırlı sayıda tutam taşınır. */
    const n = this.n, T = n * n, cx = Math.round(k.x / ADIM), cz = Math.round(k.z / ADIM), y = n >> 1;
    let but = this.dolduruldu ? 150 : T, deg = 0;
    for (let a = 0; a < (this.dolduruldu ? 900 : T) && but > 0; a++) {
      const i = this.i = (this.i + 1) % T, ix = i % n, iz = (i / n) | 0;
      const gx = cx - y + ((((ix - cx + y) % n) + n) % n), gz = cz - y + ((((iz - cz + y) % n) + n) % n);
      if (this.hx[i] === gx && this.hz[i] === gz) continue;
      this.hx[i] = gx; this.hz[i] = gz; but--; deg++;
      let h = (gx * 374761393 + gz * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
      const r0 = (h & 255) / 255, r1 = ((h >>> 8) & 255) / 255, r2 = ((h >>> 16) & 255) / 255, x = (gx + (r1 - 0.5) * 0.9) * ADIM, z = (gz + (r2 - 0.5) * 0.9) * ADIM;
      const yes = this.arazi.yesillik(x, z);
      if (r0 > this.seyrek * (0.35 + yes) || this.dolu.has(gx * 4096 + gz) || !yerBosMu(x, z, -0.4)) { this.nesne.setMatrixAt(i, this._m.makeScale(0, 0, 0)); continue; }
      const o = (0.78 + r2 * 0.44) * olcek; this.tur.array[i] = Math.min(1, Math.max(0, yes * 1.7 - 0.25 + (r1 - 0.5) * 0.7));
      this._m.compose(new THREE.Vector3(x, this.arazi.yukseklik(x, z), z), this._q.setFromEuler(this._e.set(0, r1 * 6.28, 0)), new THREE.Vector3(o, o * (0.62 + yes * 0.70), o));
      this.nesne.setMatrixAt(i, this._m);
      this.nesne.setColorAt(i, this._c.setScalar(0.80 + ((r0 * 7.3) % 1) * 0.32));
    }
    this.dolduruldu = true;
    if (deg) { this.nesne.instanceMatrix.needsUpdate = true; this.nesne.instanceColor.needsUpdate = true; this.tur.needsUpdate = true; }
  }
}

/* ============================================================
   Cimen.js — AYAK ALTINDAKİ OT

   Bozkır uzaktan güzel, yakından düz bir lekeydi. Oyuncunun
   çevresindeki 24 metrelik dairede gerçek ot tutamları durur;
   oyuncu yürüdükçe arkada kalan tutam öne taşınır (toroidal
   ızgara). Tek çizim çağrısı, tutam başına üç kart; kenarda
   boyu sıfıra iner, "patlayarak" belirmez.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { yerBosMu } from './YerPlani.js';
import { bitkiMalzemesi, otGeo, kartUV, KART } from './Bitki.js';

const YAKIN = { R: 26, ADIM: 0.64, olcek: 1, ic: 0, seyrek: 1 };
/** Orta uzaklık: seyrek ama iri tutamlar; zemin uzakta düz bir boya gibi durmaz. */
export const UZAK_OT = { R: ayarlar.sade ? 74 : 104, ADIM: 2.1, olcek: 2.0, ic: 20, seyrek: 0.62 };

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
    this.uni = { uMerkez: { value: new THREE.Vector2() } };
    const du = kartUV(KART.YESIL)[0] - kartUV(KART.KURU)[0];
    const mal = bitkiMalzemesi({ esnek: 0.55, ek: { ad: 'cimen' + R, uni: this.uni, bas: 'uniform vec2 uMerkez; attribute float aTur;',
      govde: `float ku = clamp((${R.toFixed(1)} - distance(bk.xz, uMerkez)) * .2, 0., 1.)${ayar.ic ? ` * smoothstep(${(ayar.ic - 4).toFixed(1)}, ${(ayar.ic + 5).toFixed(1)}, distance(bk.xz, uMerkez))` : ''}; transformed.y = transformed.y * ku - (1. - ku) * .25;` } });
    /* yeşil/kuru kart seçimi: yalnız u kayar */
    const once = mal.onBeforeCompile;
    mal.onBeforeCompile = (s) => { once(s); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.x += aTur * ${du.toFixed(6)};`); };
    const geo = otGeo();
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
    /* ışınlanmada tutamlar birer birer değil hep birden yerleşir */ const U = this.uni.uMerkez.value; if (Math.hypot(U.x - k.x, U.y - k.z) > this.A.R) this.dolduruldu = false; U.set(k.x, k.z);
    /* Kare başına sınırlı sayıda tutam taşınır. */
    const n = this.n, T = n * n, cx = Math.round(k.x / ADIM), cz = Math.round(k.z / ADIM), y = n >> 1;
    let but = this.dolduruldu ? 90 : T, deg = 0;
    for (let a = 0; a < (this.dolduruldu ? 700 : T) && but > 0; a++) {
      const i = this.i = (this.i + 1) % T, ix = i % n, iz = (i / n) | 0;
      const gx = cx - y + ((((ix - cx + y) % n) + n) % n), gz = cz - y + ((((iz - cz + y) % n) + n) % n);
      if (this.hx[i] === gx && this.hz[i] === gz) continue;
      this.hx[i] = gx; this.hz[i] = gz; but--; deg++;
      let h = (gx * 374761393 + gz * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
      const r0 = (h & 255) / 255, r1 = ((h >>> 8) & 255) / 255, r2 = ((h >>> 16) & 255) / 255, x = (gx + (r1 - 0.5) * 0.9) * ADIM, z = (gz + (r2 - 0.5) * 0.9) * ADIM;
      const yes = this.arazi.yesillik(x, z);
      const sehir = (z > 558 || z < -930) && this.arazi.sehir;
      if (sehir ? r0 > this.seyrek * 1.2 * sehir.otlu(x, z) : r0 > this.seyrek * (0.35 + yes) || this.dolu.has(gx * 4096 + gz) || !yerBosMu(x, z, -0.4)) { this.nesne.setMatrixAt(i, this._m.makeScale(0, 0, 0)); continue; }
      const o = (0.62 + r2 * 0.62) * olcek; this.tur.array[i] = r1 < yes * 1.5 - 0.15 ? 1 : 0;
      this._m.compose(new THREE.Vector3(x, this.arazi.yukseklik(x, z), z), this._q.setFromEuler(this._e.set(0, r1 * 6.28, 0)), new THREE.Vector3(o, o * (0.55 + yes * 0.75) * (olcek > 1 ? 0.72 : 1), o));
      this.nesne.setMatrixAt(i, this._m);
      this.nesne.setColorAt(i, this._c.setScalar(0.62 + r0 * 0.34));
    }
    this.dolduruldu = true;
    if (deg) { this.nesne.instanceMatrix.needsUpdate = true; this.nesne.instanceColor.needsUpdate = true; this.tur.needsUpdate = true; }
  }
}

/* ============================================================
   Cimen.js — AYAK ALTINDAKİ OT

   Bozkır uzaktan güzel, yakından düz bir lekeydi. Oyuncunun
   çevresindeki 24 metrelik dairede gerçek ot tutamları durur;
   oyuncu yürüdükçe arkada kalan tutam öne taşınır (toroidal
   ızgara). Tek çizim çağrısı, tutam başına 8 üçgen; kenarda
   boyu sıfıra iner, "patlayarak" belirmez.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { yerBosMu } from './YerPlani.js';

const R = 24, ADIM = 0.92;

function tutamGeo() {
  const P = [], N = [], C = [], I = [];
  let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + r() * 0.5, u = 0.04 + r() * 0.16, x = Math.cos(a * 2.3) * u, z = Math.sin(a * 2.3) * u, h = 0.15 + r() * 0.2, e = (r() - 0.5) * 0.16, w = 0.011 + r() * 0.009, n = P.length / 3;
    const cx = Math.cos(a) * w, cz = Math.sin(a) * w;
    P.push(x - cx, -0.03, z - cz, x + cx, -0.03, z + cz, x + e * Math.sin(a) * 1.2, h, z - e * Math.cos(a) * 1.2);
    for (let k = 0; k < 3; k++) N.push(0, 1, 0);
    C.push(0.42, 0.42, 0.42, 0.42, 0.42, 0.42, 1.15, 1.15, 1.05); I.push(n, n + 1, n + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return g;
}

export class Cimen {
  constructor(arazi, engeller = []) {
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
    this.seyrek = Math.min(0.92, 0.35 + yog * 0.5);
    this.uni = { uZaman: { value: 0 }, uMerkez: { value: new THREE.Vector2() } };
    const mal = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mal.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZaman; uniform vec2 uMerkez;')
        .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
          { vec2 kk = instanceMatrix[3].xz; float ku = clamp((${R.toFixed(1)} - distance(kk, uMerkez)) * .22, 0., 1.), kh = max(position.y, 0.);
            float rz = sin(uZaman * 1.7 + kk.x * .35 + kk.y * .22) * .5 + sin(uZaman * 3.9 + kk.x * 1.3) * .22;
            transformed.xz += vec2(.9, .45) * rz * kh * kh * 1.6; transformed.y *= ku; }`);
      /* arka yüz de ön yüz gibi aydınlanır: siyah ot olmaz */
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    this.nesne = new THREE.InstancedMesh(tutamGeo(), mal, this.n * this.n);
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
    if (!this.acik || !k) return;
    this.uni.uZaman.value = zaman; this.uni.uMerkez.value.set(k.x, k.z);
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
      if (r0 > this.seyrek * (0.35 + yes) || this.dolu.has(gx * 4096 + gz) || !yerBosMu(x, z, -0.4)) { this.nesne.setMatrixAt(i, this._m.makeScale(0, 0, 0)); continue; }
      const o = 0.75 + r2 * 0.9;
      this._m.compose(new THREE.Vector3(x, this.arazi.yukseklik(x, z), z), this._q.setFromEuler(this._e.set(0, r1 * 6.28, 0)), new THREE.Vector3(o, o * (0.7 + yes * 0.7), o));
      this.nesne.setMatrixAt(i, this._m);
      this.nesne.setColorAt(i, this._c.setRGB(0.27 - yes * 0.16 + r0 * 0.06, 0.225 + r1 * 0.05, 0.095 - yes * 0.02));
    }
    this.dolduruldu = true;
    if (deg) { this.nesne.instanceMatrix.needsUpdate = true; this.nesne.instanceColor.needsUpdate = true; }
  }
}

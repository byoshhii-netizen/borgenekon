/* ============================================================
   Cimen.js — OYUNCUNUN ÇEVRESİNDEKİ ÇAYIR

   İki halka: 19 metreye kadar ince, kıvrımlı teller; oradan 105
   metreye kadar iri, seyrek teller. Oyuncu yürüdükçe arkada kalan
   öbek öne taşınır (toroidal ızgara). Halka karolara bölünür:
   arkada, yanda ve halkanın dışında kalan karo çizilmez, yürürken
   yalnız değişen karonun tamponu karta gider. Kenarda tel tel seyrelir, "patlayarak" belirmez. Tellerin
   kendisi OtTeli.js'te.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { AYRINTI_ORANI } from '../core/Birlestir.js';
import { yerBosMu } from './YerPlani.js';
import { otObegi, otMalzemesi } from './OtTeli.js';

const S = !!ayarlar.sade, KARO = 6;      // halkanın bir kenarı kaç karo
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
    this.b = Math.ceil((R * 2) / ADIM / (KARO - 1)); this.n = this.b * KARO;      /* karo karo kaydığı için bir karo pay */ this.acik = yog > 0.05;
    this.seyrek = Math.min(0.92, 0.35 + yog * 0.5) * ayar.seyrek;
    const mal = otMalzemesi({ ad: 'cayir' + R, R, ic: ayar.ic, kalin: ayar.kalin }), geo = ayar.geo(); this.uni = mal.userData.uni; this.tel = geo.index.count / (geo.attributes.aTel.count / (ayar === YAKIN ? 5 : 3)); this.telN = geo.index.count / this.tel;
    /* Karonun boş gözü çizilmez: dolu tutamlar tamponun başına sıkışık dizilir (slot: göz -> yer, goz: yer -> göz). Tutam i = karo * b² + karo içi sıra. Karo ızgarada hiç bölünmez: merkez karo adımıyla kayar. */
    const bb = this.b * this.b; this.nesne = new THREE.Group(); this.nesne.name = 'cimen'; this.K = [];
    for (let k = 0; k < KARO * KARO; k++) {
      const g = new THREE.BufferGeometry(); for (const ad in geo.attributes) g.setAttribute(ad, geo.attributes[ad]); g.setIndex(geo.index);
      const tur = new THREE.InstancedBufferAttribute(new Float32Array(bb), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTur', tur);
      const m = new THREE.InstancedMesh(g, mal, bb); Object.assign(m, { castShadow: false, receiveShadow: true, name: 'cimen', matrixAutoUpdate: false }); m.raycast = () => {}; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0); this.nesne.add(m); this.K.push({ m, tur, kirli: false, dolu: 0, slot: new Int16Array(bb).fill(-1), goz: new Int16Array(bb) });
    }
    this.hx = new Int32Array(this.n * this.n).fill(1e7); this.hz = new Int32Array(this.n * this.n).fill(1e7);
    this.i = 0; this._m = new THREE.Matrix4(); this._c = new THREE.Color(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler();
    this._v = new THREE.Vector3(); this._o = new THREE.Vector3();
    this.nesne.visible = this.acik;
  }

  /** Göz boşalınca sondaki tutam onun yerine geçer. */
  _bosalt(Q, j) {
    const y = Q.slot[j]; if (y < 0) return; const s = --Q.dolu; Q.slot[j] = -1; if (y === s) return;
    const M = Q.m.instanceMatrix.array, R = Q.m.instanceColor.array, g = Q.goz[s]; M.copyWithin(y * 16, s * 16, s * 16 + 16); R.copyWithin(y * 3, s * 3, s * 3 + 3); Q.tur.array[y] = Q.tur.array[s]; Q.goz[y] = g; Q.slot[g] = y;
  }

  guncelle(dt, zaman, k) {
    const { ADIM, olcek } = this.A;
    if (!this.acik || !k) return;
    /* ışınlanmada tutamlar birer birer değil hep birden yerleşir */ const U = this.uni.uMerkez.value; if (Math.hypot(U.x - k.x, U.y - k.z) > this.A.R) this.dolduruldu = false; U.set(k.x, k.z); this.uni.uAyakY.value = this.arazi.yukseklik(k.x, k.z) + (k.y - this.arazi.yukseklik(k.x, k.z) > 3 ? 50 : 0);
    /* Kare başına sınırlı sayıda tutam taşınır. */
    const n = this.n, T = n * n, b = this.b, bb = b * b, kay = (v) => Math.round(v / ADIM / b) * b - (n >> 1), ax = kay(k.x), az = kay(k.z);
    let but = this.dolduruldu ? 150 : T;
    if (!this.dolduruldu || ax !== this.ax || az !== this.az) { this.ax = ax; this.az = az; this.kalan = T; }
    for (let a = 0; a < (this.dolduruldu ? 1800 : T) && but > 0 && this.kalan > 0; a++, this.kalan--) {
      const i = this.i = (this.i + 1) % T, q = (i / bb) | 0, j = i - q * bb, ix = (q % KARO) * b + (j % b), iz = ((q / KARO) | 0) * b + ((j / b) | 0);
      const gx = ax + ((((ix - ax) % n) + n) % n), gz = az + ((((iz - az) % n) + n) % n), Q = this.K[q];
      if (this.hx[i] === gx && this.hz[i] === gz) continue;
      this.hx[i] = gx; this.hz[i] = gz; but--; Q.kirli = true;
      let h = (gx * 374761393 + gz * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
      const r0 = (h & 255) / 255, r1 = ((h >>> 8) & 255) / 255, r2 = ((h >>> 16) & 255) / 255, x = (gx + (r1 - 0.5) * 0.9) * ADIM, z = (gz + (r2 - 0.5) * 0.9) * ADIM;
      const yes = this.arazi.yesillik(x, z);
      if (r0 > this.seyrek * (0.35 + yes) || this.dolu.has(gx * 4096 + gz) || !yerBosMu(x, z, -0.4)) { this._bosalt(Q, j); continue; }
      const o = (0.78 + r2 * 0.44) * olcek; let y = Q.slot[j]; if (y < 0) { y = Q.slot[j] = Q.dolu++; Q.goz[y] = j; } Q.tur.array[y] = Math.min(1, Math.max(0, yes * 1.7 - 0.25 + (r1 - 0.5) * 0.7));
      this._m.compose(this._v.set(x, this.arazi.yukseklik(x, z), z), this._q.setFromEuler(this._e.set(0, r1 * 6.28, 0)), this._o.set(o, o * (0.62 + yes * 0.70), o));
      Q.m.setMatrixAt(y, this._m);
      Q.m.setColorAt(y, this._c.setScalar(0.80 + ((r0 * 7.3) % 1) * 0.32));
    }
    this.dolduruldu = true;
    for (let q = 0; q < this.K.length; q++) {
      const Q = this.K[q], m = Q.m, g0 = q % KARO, g1 = (q / KARO) | 0, x0 = (ax + ((((g0 * b - ax) % n) + n) % n)) * ADIM, z0 = (az + ((((g1 * b - az) % n) + n) % n)) * ADIM, en = b * ADIM;
      /* kameraya en yakın nokta halkanın dışındaysa, en uzak nokta iç boşluktaysa: karo boş */
      const dx = Math.max(x0 - k.x, k.x - x0 - en, 0), dz = Math.max(z0 - k.z, k.z - z0 - en, 0), fx = Math.max(Math.abs(x0 - k.x), Math.abs(x0 + en - k.x)), fz = Math.max(Math.abs(z0 - k.z), Math.abs(z0 + en - k.z));
      m.visible = Q.dolu > 0 && Math.hypot(dx, dz) < this.A.R + 0.5 && Math.hypot(fx, fz) > this.A.ic - 3;
      /* uzak karoda teller birbirini örter: beşte dördü yeter; kart yetişemiyorsa hepsi seyrelir */ if (m.visible) m.geometry.setDrawRange(0, this.tel * Math.max(3, Math.round(this.telN * AYRINTI_ORANI.k * (Math.hypot(dx, dz) > 45 ? 0.72 : 1))));
      if (Q.kirli) { Q.kirli = false; m.count = Q.dolu; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = Q.tur.needsUpdate = true; Q.x0 = null; }
      if (Q.x0 !== x0 || Q.z0 !== z0) { Q.x0 = x0; Q.z0 = z0; let a = 1e9, u = -1e9; for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) { const y = this.arazi.yukseklik(x0 + en * i / 2, z0 + en * j / 2); if (y < a) a = y; if (y > u) u = y; } m.boundingSphere.center.set(x0 + en / 2, (a + u) / 2 + 0.3, z0 + en / 2); m.boundingSphere.radius = Math.hypot(en * 0.7072, (u - a) / 2 + 1) + 1.6; }
    }
  }
}

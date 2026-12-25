/* ============================================================
   EsyaKaydi.js — kullanılabilir eşyanın yer defteri
   Esya.js yazar, EsyaEtki.js okur.
   ============================================================ */

import * as THREE from 'three';

export const ESYALAR = [];

/**
 * @param {import('./Mimar.js').Yapi} b
 * @param {Kurucu} K  dönüşümü eşyanın üstünde olan kurucu
 * @param {string} tur
 * @param {[number,number,number]} p eşya ekseninde tutulacak nokta
 */
export function esyaYaz(b, K, tur, p, o = {}) {
  if (!b?.grup || !K?.m) return; const m = new THREE.Matrix4().multiplyMatrices(b.grup.matrixWorld, K.m);
  ESYALAR.push({ tur, m, yerel: { x: p[0], y: p[1], z: p[2] }, konum: new THREE.Vector3(...p).applyMatrix4(m), menzil: 2.3, ...o });
}

/* ============================================================
   Yuzler.js — LİSTEDEKİ VESİKALIKLAR

   Oyuncunun kendi karakterinden bir kez çekilen küçük fotoğraf.
   ============================================================ */
import * as THREE from 'three';
import { Karakter } from './Karakterler.js';
const N = 96, BOS = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#20261f"/></svg>');
export class Yuzler {
  constructor(motor) { this.motor = motor; this.m = new Map(); this.sira = []; }
  al(p, im = null) { const k = p.ulke + p.rutbe + JSON.stringify(p.gor); let u = this.m.get(k); if (im && (!u || u === BOS)) { (this.bek ??= new Map()).has(k) || this.bek.set(k, []); this.bek.get(k).push(im); } if (u) return u; this.m.set(k, BOS); this.sira.push([k, p]); if (!this._t) this._t = setTimeout(() => this._cek(), 60); return BOS; }
  _cek() {
    this._t = null; const s = this.sira.shift(); if (!s) return; try { const u = this._foto(s[1]); this.m.set(s[0], u); for (const im of this.bek?.get(s[0]) ?? []) im.src = u; this.bek?.delete(s[0]); if (this.m.size > 220) this.m.delete(this.m.keys().next().value); } catch (e) { console.warn('[vesikalık]', e); } if (this.sira.length) this._t = setTimeout(() => this._cek(), 50);
  }
  _foto(p) {
    const R = this.motor.render; if (!this.s) { this.s = new THREE.Scene(); const a = new THREE.DirectionalLight(0xfff0dc, 3.2); a.position.set(-1, 1.4, 2); this.s.add(a, new THREE.HemisphereLight(0xd5dde0, 0x55503f, 1.6)); this.s.environment = this.motor.silahSahnesi?.environment ?? null; this.s.environmentIntensity = 0.5; this.s.background = new THREE.Color(0x2a3129); this.k = new THREE.PerspectiveCamera(24, 1, 0.05, 10); this.h = new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType }); }
    const D = { motor: { sahne: this.s, kamera: this.k, golge: { hareketli: new Set() } }, yukseklik: () => 0, zemin: () => 0 }, q = new Karakter(D, { ...p, olu: false }); q.k.kok.position.set(0, 0, 0); q.k.yaw = 0.35; q.k.kok.rotation.y = 0.35; q.k._lod = 0; q.k._ayrintiSec(1); const y = 1.64 * q.k.boyCarpan; this.k.position.set(0, y + 0.02, 1.16); this.k.lookAt(0, y, 0); this.k.updateMatrixWorld(); for (let i = 0; i < 3; i++) q.k._animasyon(0.033, i * 0.033); q.k._yuzKemik.matrixWorld.elements[0] = 0; this.s.updateMatrixWorld(true);
    const es = R.getRenderTarget(); R.setRenderTarget(this.h); R.clear(true, true, true); R.render(this.s, this.k); const ham = new Uint16Array(N * N * 4); R.readRenderTargetPixels(this.h, 0, 0, N, N, ham); R.setRenderTarget(es); q.yikim(); const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data, F = THREE.DataUtils.fromHalfFloat; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const i = ((N - 1 - a) * N + b) * 4, w = (a * N + b) * 4; for (let j = 0; j < 3; j++) { let x = Math.max(0, F(ham[i + j])) * 0.9; x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); d[w + j] = 255 * Math.min(1, x) ** (1 / 2.2); } d[w + 3] = 255; } g.putImageData(im, 0, 0); return c.toDataURL('image/jpeg', 0.86);
  }
}

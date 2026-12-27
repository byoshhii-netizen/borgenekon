/* ============================================================
   DisArazi.js — HARİTANIN DIŞINDAKİ DAĞLAR

   Oyun alanı 620 x 1490 m'lik bir vadidir. Yerden bakınca sırtlar
   görüşü keser; havadan bakınca vadi boşlukta yüzen bir tepsiye
   dönüyordu. Kenar yüksekliğinden başlayıp dışa doğru dağlara
   dönen, 6 bin üçgenlik tek ağ bu boşluğu kapatır. Yalnız
   havadayken çizilir.
   ============================================================ */
import * as THREE from 'three';
import { DUNYA } from './Terrain.js';

const { xMin: X0, xMax: X1, zMin: Z0, zMax: Z1 } = DUNYA;
const hs = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const gn = (x, z) => { const i = Math.floor(x), k = Math.floor(z); let a = x - i, b = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (hs(i, k) * (1 - a) + hs(i + 1, k) * a) * (1 - b) + (hs(i, k + 1) * (1 - a) + hs(i + 1, k + 1) * a) * b; };
const fb = (x, z) => gn(x, z) * 0.52 + gn(x * 2.1 + 7, z * 2.1) * 0.27 + gn(x * 4.3, z * 4.3 + 3) * 0.14 + gn(x * 9, z * 9) * 0.07;

export class DisArazi {
  constructor(arazi) { this.A = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'dis-arazi'; this.nesne.visible = false; this.kuruldu = false; }
  /** Dünyanın her yerinde geçerli yükseklik. */
  yukseklik(x, z) { const h = this.A.sehir?.yukseklik(x, z) ?? null; return h !== null ? h : this.asil(x, z); }
  /** Büyük şehirler hesaba katılmadan: dağların kendisi. */
  asil(x, z) {
    const dx = Math.max(X0 - x, 0, x - X1), dz = Math.max(Z0 - z, 0, z - Z1); if (!dx && !dz) return this.A.yukseklikHam(x, z); const u = Math.hypot(dx, dz), k = this.A.yukseklikHam(x, z), t = Math.min(1, u / 260), s = t * t * (3 - 2 * t), sirt = 1 - Math.abs(fb(x * 0.0021 + 4, z * 0.0021) * 2 - 1), dag = 14 + sirt * sirt * 150 * Math.min(1, u / 620) + fb(x * 0.009, z * 0.009) * 30; return k * (1 - s) + dag * s + (fb(x * 0.02, z * 0.02) - 0.5) * 14 * s;
  }
  kur() {
    if (this.kuruldu) return; this.kuruldu = true; const C = [], ad = 26; const ek = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / ad); for (let i = 0; i < n; i++) C.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]); }; const e = 3; ek(X0 + e, Z0 + e, X1 - e, Z0 + e); ek(X1 - e, Z0 + e, X1 - e, Z1 - e); ek(X1 - e, Z1 - e, X0 + e, Z1 - e); ek(X0 + e, Z1 - e, X0 + e, Z0 + e);
    const R = [0, 14, 34, 62, 100, 150, 215, 300, 410, 550, 730, 960, 1260, 1650], n = C.length, V = [], K = [], I = [], cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2; const kum = [0.47, 0.375, 0.235], ot = [0.17, 0.18, 0.085], kaya = [0.55, 0.475, 0.345], kar = [0.72, 0.73, 0.74];
    for (let r = 0; r < R.length; r++) for (let i = 0; i < n; i++) { const [px, pz] = C[i], kx = px < X0 + 30 ? -1 : px > X1 - 30 ? 1 : (px - cx) / (X1 - X0) * 1.4, kz = pz < Z0 + 30 ? -1 : pz > Z1 - 30 ? 1 : (pz - cz) / (Z1 - Z0) * 1.4, m = Math.hypot(kx, kz) || 1, x = px + kx / m * R[r] * (r ? 1 : 0), z = pz + kz / m * R[r] * (r ? 1 : 0), sh = this.A.sehir?.bul(x, z), y = sh ? -60 : this.asil(x, z) - (r ? 0 : 1.2); V.push(x, y, z); const eg = Math.abs(this.yukseklik(x + 8, z) - this.yukseklik(x - 8, z)) / 16 + Math.abs(this.yukseklik(x, z + 8) - this.yukseklik(x, z - 8)) / 16, g = fb(x * 0.012, z * 0.012), a = Math.min(1, Math.max(0, (eg - 0.28) * 2.6)), b = Math.max(0, g - 0.42) * 2.2 * (1 - a), w = Math.max(0, Math.min(1, (y - 120) / 34)); for (let q = 0; q < 3; q++) { let c = kum[q] * (0.86 + g * 0.3); c += (ot[q] - c) * Math.min(1, b); c += (kaya[q] - c) * a; c += (kar[q] - c) * w; c += (kaya[q] * 1.05 - c) * Math.max(0, 1 - R[r] / 90); K.push(c); } }
    for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; if (N.getY(0) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); }
    /* yakından da düz görünmesin: arazinin kendi gürültü dokusu iki ölçekte */
    const mal = new THREE.MeshLambertMaterial({ vertexColors: true }), gur = this.A.uni.uGur; mal.onBeforeCompile = (s) => { s.uniforms.uGur = gur; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vD; uniform sampler2D uGur;').replace('#include <color_fragment>', `#include <color_fragment>
      float n1 = texture2D(uGur, vD.xz * .0016).r, n2 = texture2D(uGur, vD.xz * .011 + .3).r, n3 = texture2D(uGur, vec2(vD.x + vD.z, vD.y * 3.) * .006).r;
      diffuseColor.rgb *= .74 + n1 * .26 + n2 * .22 + n3 * .10; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15, .16, .075), smoothstep(.60, .74, n1 * .5 + n2 * .5) * .8 * step(vD.y, 95.));`); };
    const m = new THREE.Mesh(g, mal); m.receiveShadow = false; m.castShadow = false; m.frustumCulled = false; m.raycast = () => {}; m.name = 'dis-arazi'; this.nesne.add(m);
  }
}

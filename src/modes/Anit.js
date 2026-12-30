/* ============================================================
   Anit.js — DRENOVA MEYDANI'NIN ANITI

   Volkarya'nın dikilitaşı patlatılabilir. Şehir bizdeyken
   enkazın başında ya da masadan "yenisini yaptır" denir, üç
   tasarımdan biri seçilir. Askerler iskele kurar; taş taş yükselir,
   birkaç oyun saati sonra biter.

   Şehir büsbütün boş bırakılırsa Volkarya geri döner (bkz.
   Devlet._direnisAdim), bizim anıtı yıkıp kendininkini diker.

   hal: volk | yikik | insaat | bizim
   ============================================================ */
import * as THREE from 'three';
import { ANITLAR, YER, anitYazi, NOBET_YAZI } from '../world/AnitYeri.js';
import { Kurucu } from '../core/Kurucu.js';
import { parca } from '../entities/FuzeModel.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { Asker } from '../entities/Friendly.js';
import { Sehirli } from '../entities/Civilian.js';
import { bedenGeometrisi } from '../entities/Beden.js';
import { gorunumSec } from '../entities/Enemy.js';
import { sancakDokusu, Kumas } from '../world/Sancak.js';
import { oyun } from '../core/GameState.js';
import { ses } from '../core/Audio.js';
import { kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const TAS = 0xd8d0bd, TASK = 0xb9ae98, KOYU = 0x3b3a37, TUNC = 0x8a5a2b, ALTIN = 0xd2a13c, KIRMIZI = 0x9c1f1a;
/* ---------------- ortak parçalar ---------------- */
const basamak = (K, g, d, n, h = 0.36, adim = 0.75) => { for (let i = 0; i < n; i++) K.kutu(g - i * adim * 2, h, d - i * adim * 2, 0, h * (i + 0.5), 0, 'mermer', i % 2 ? TASK : TAS); };
/** Korhartu işareti: iki dorukta altın kenar. */
const dag = (K, x, y, z, o, d = 0.12) => { K.profil([[-1.4, -0.7], [-0.45, 0.62], [-0.04, 0.08], [0.42, 0.44], [1.4, -0.7]].map(([a, b]) => [a * o, b * o]), d, x, y, z, 'metal', ALTIN); K.profil([[-0.75, 0.18], [-0.45, 0.62], [-0.18, 0.27], [-0.4, 0.33], [-0.5, 0.2]].map(([a, b]) => [a * o, b * o]), d + 0.05, x, y, z + 0.03, 'mermer', 0xf4f0e6); K.profil([[0.2, 0.26], [0.42, 0.44], [0.72, 0.12], [0.5, 0.2]].map(([a, b]) => [a * o, b * o]), d + 0.05, x, y, z + 0.03, 'mermer', 0xf4f0e6); };
const yazi = (K, m, x, y, z, g, h, uv = null) => K.yaprak(g, h, x, y, z, 'atlas', 0xffffff, { uv: uv ?? anitYazi(m, g, h) });
const sutun = (K, x, y, z, h, r) => { K.kutu(r * 3, 0.35, r * 3, x, y + 0.17, z, 'mermer', TASK); K.torna([[r * 1.35, 0.35], [r * 1.35, 0.5], [r * 1.12, 0.62], [r, 0.8], [r * 0.97, h * 0.4], [r * 0.86, h - 0.75], [r * 1.05, h - 0.62], [r * 0.95, h - 0.5], [r * 1.3, h - 0.3], [r * 1.3, h - 0.18]], x, y, z, 'mermer', TAS, { s: 28 }); for (let i = 0; i < 16; i++) { const a = i * PI / 8; K.cubuk([x + Math.cos(a) * r * 0.99, y + 0.85, z + Math.sin(a) * r * 0.99], [x + Math.cos(a) * r * 0.87, y + h - 0.8, z + Math.sin(a) * r * 0.87], 0.035, 'mermer', TASK, { s: 4 }); } K.kutu(r * 3.1, 0.2, r * 3.1, x, y + h - 0.1, z, 'mermer', TASK); };

/* ---------------- tunç asker: oyundaki askerin en ince ağı ---------------- */
let TUNC_GEO = null;
function tuncAsker(dunya) {
  if (TUNC_GEO) return TUNC_GEO; const a = new Asker('er', dunya, { nobetNoktasi: V() }); a.dogur(V()); a.beden.geometry = bedenGeometrisi(a.gorunum, 0); a.yaw = 0; a.hiz.set(0, 0, 0); for (let i = 0; i < 30; i++) a._animasyon(1 / 30, i / 30); a.kok.position.set(0, 0, 0); a.kok.rotation.set(0, 0, 0); a.kok.updateMatrixWorld(true); a.beden.skeleton.update();
  const P = [], N = [], v = V(), M = new THREE.Matrix4(), ek = (geo, m, deri) => { const p = geo.attributes.position, I = geo.index, n = I ? I.count : p.count, T = [V(), V(), V()], e1 = V(), e2 = V(); for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) { const j = I ? I.getX(i + k) : i + k; v.fromBufferAttribute(p, j); if (deri) deri.applyBoneTransform(j, v); T[k].copy(v).applyMatrix4(m); } e1.subVectors(T[1], T[0]); e2.subVectors(T[2], T[0]); e1.cross(e2); if (e1.lengthSq() < 1e-14) continue; for (const q of T) P.push(q.x, q.y, q.z); } };
  ek(a.beden.geometry, a.beden.matrixWorld, a.beden); a.silahTasiyici?.traverse((q) => { if (q.isMesh && q.visible && q.geometry?.attributes.position && !q.material?.transparent) ek(q.geometry, q.matrixWorld, null); });
  /* yumuşak normal: aynı yerdeki köşeler ortak */ const H = new Map(), an = (i) => `${Math.round(P[i] * 900)},${Math.round(P[i + 1] * 900)},${Math.round(P[i + 2] * 900)}`, F = []; for (let i = 0; i < P.length; i += 9) { const x1 = P[i + 3] - P[i], y1 = P[i + 4] - P[i + 1], z1 = P[i + 5] - P[i + 2], x2 = P[i + 6] - P[i], y2 = P[i + 7] - P[i + 1], z2 = P[i + 8] - P[i + 2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; for (let k = 0; k < 9; k += 3) { const s = an(i + k); let h = H.get(s); if (!h) H.set(s, h = [0, 0, 0]); h[0] += n[0]; h[1] += n[1]; h[2] += n[2]; F.push(s); } }
  for (const s of F) { const h = H.get(s), u = Math.hypot(...h) || 1; N.push(h[0] / u, h[1] / u, h[2] / u); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.computeBoundingSphere(); a.yikim?.(); void M; return (TUNC_GEO = g);
}
let TUNC_MAL = null;
const tuncMalzemesi = () => (TUNC_MAL ??= (() => { const m = new THREE.MeshStandardMaterial({ color: 0x9c6a38, roughness: 0.46, metalness: 0.55 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTp = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTp; float tH(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.2, 37.7))) * 43758.5); } float tN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(tH(i), tH(i + vec3(1,0,0)), f.x), mix(tH(i + vec3(0,1,0)), tH(i + vec3(1,1,0)), f.x), f.y), mix(mix(tH(i + vec3(0,0,1)), tH(i + vec3(1,0,1)), f.x), mix(tH(i + vec3(0,1,1)), tH(i + vec3(1,1,1)), f.x), f.y), f.z); }`).replace('#include <roughnessmap_fragment>', `float yp = smoothstep(.40, .92, tN(vTp * vec3(9., 2.2, 9.)) * .6 + tN(vTp * 34.) * .4 + (1. - normalize(vNormal).y) * .06);
diffuseColor.rgb = mix(diffuseColor.rgb * (.8 + .4 * tN(vTp * 60.)), vec3(.27, .40, .34), yp * .42);
#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, .82, yp);`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .18, yp);'); }; m.customProgramCacheKey = () => 'tunc-heykel'; return m; })());
const heykel = (D, x, y, z, o, yaw) => { const m = new THREE.Mesh(tuncAsker(D), tuncMalzemesi()); m.position.set(x, y, z); m.scale.setScalar(o); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return g; };

/* ---------------- üç tasarım: [bitiş oranı, grup] listesi ---------------- */
const CIZ = {
  kapi(D) {
    const kule = (s, y0, y1) => parca((K) => { const kes = (y) => { const t = y / 24, x = s * (3.9 - 2.65 * t), g = 1.55 - 0.75 * t, d = 1.9 - 0.8 * t; return [x, g, d]; }; const n = Math.max(2, Math.round((y1 - y0) / 1.2)); for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, [x, g, d] = kes((a + b) / 2); K.it(x, 1.4 + (a + b) / 2, 0, 0, 0, s * 0.11); K.kutu(g * 2, b - a - 0.03, d * 2, 0, 0, 0, 'mermer', i % 2 ? TAS : 0xcfc6b1, { daralt: 0.02 }); K.kutu(g * 2.02, 0.05, d * 2.02, 0, -(b - a) / 2, 0, 'mermer', TASK); for (const q of [-1, 1]) K.kutu(0.16, b - a, 0.1, 0, 0, q * (d + 0.02), 'metal', TUNC); K.cek(); } });
    return [[0.1, parca((K) => { basamak(K, 13, 10, 4); for (const q of [-1, 1]) { K.it(0, 0, 0, q > 0 ? 0 : PI); K.kutu(6.4, 1.3, 0.3, 0, 1.2, 3.6, 'mermer', KOYU); yazi(K, 'KORHARTU', 0, 1.25, 3.76, 5.6, 0.8); K.cek(); } for (const s of [-1, 1]) for (const q of [-1, 1]) { K.torna([[0.5, 0], [0.55, 0.2], [0.25, 0.5], [0.3, 0.9], [0.75, 1.15], [0.78, 1.25], [0.6, 1.22]], s * 5.6, 0.36, q * 4.1, 'metal', TUNC, { s: 26 }); K.torna([[0.56, 1.2], [0.4, 1.32], [0.001, 1.36]], s * 5.6, 0.36, q * 4.1, 'duz', 0x1c1712, { s: 20 }); } })],
      [0.32, kule(-1, 0, 8)], [0.42, kule(1, 0, 8)], [0.56, kule(-1, 8, 16)], [0.64, kule(1, 8, 16)], [0.78, kule(-1, 16, 24)], [0.84, kule(1, 16, 24)],
      [0.93, parca((K) => { K.simit(2.5, 0.16, 0, 15.6, 0, 'metal', ALTIN, { s: 64, k: 12 }); K.simit(2.2, 0.06, 0, 15.6, 0, 'metal', TUNC, { s: 64, k: 8 }); for (let i = 0; i < 24; i++) { const a = i * PI / 12; K.cubuk([Math.cos(a) * 2.2, 15.6 + Math.sin(a) * 2.2, 0], [Math.cos(a) * 2.45, 15.6 + Math.sin(a) * 2.45, 0], 0.04, 'metal', ALTIN); } dag(K, 0, 15.4, -0.12, 1.45, 0.26); K.torna([[0.001, 0], [2.2, 0.05], [2.35, 0.3], [1.1, 0.55], [0.9, 1.0], [1.7, 1.5], [1.9, 1.75], [1.75, 1.78], [1.5, 1.55], [0.001, 1.5]], 0, 1.44, 0, 'metal', TUNC, { s: 40 }); })],
      [1, parca((K) => { K.kutu(2.5, 0.7, 1.9, 0, 26.0, 0, 'mermer', KOYU); K.profil([[-1.25, 0], [1.25, 0], [0, 1.8]], 1.6, 0, 26.3, 0, 'metal', ALTIN); for (let i = 0; i < 12; i++) K.kutu(0.14, 0.02, 0.4, Math.cos(i * PI / 6) * 4.4, 1.47, Math.sin(i * PI / 6) * 3.0, 'isik', 0xffc27a, { ry: -i * PI / 6 }); })]];
  },
  nobetci(D) {
    return [[0.12, parca((K) => { basamak(K, 14, 14, 5); })],
      [0.4, parca((K) => { K.kutu(6.4, 0.6, 6.4, 0, 2.1, 0, 'mermer', KOYU); K.kutu(5.4, 4.2, 5.4, 0, 4.4, 0, 'mermer', TAS, { daralt: 0.04 }); for (let i = 0; i < 4; i++) K.kutu(5.46, 0.05, 5.46, 0, 2.9 + i * 0.95, 0, 'mermer', TASK, { daralt: 0.01 }); K.kutu(6.2, 0.35, 6.2, 0, 6.6, 0, 'mermer', TASK); K.kutu(5.8, 0.35, 5.8, 0, 6.95, 0, 'mermer', TAS); })],
      [0.62, parca((K) => { for (let q = 0; q < 4; q++) { K.it(0, 0, 0, q * PI / 2); K.kutu(4.2, 2.5, 0.16, 0, 4.5, 2.72, 'metal', 0x6d4a26); K.kutu(4.5, 0.16, 0.24, 0, 5.8, 2.74, 'metal', TUNC); K.kutu(4.5, 0.16, 0.24, 0, 3.2, 2.74, 'metal', TUNC); dag(K, 0, 4.6, 2.86, 0.95, 0.14); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.22; K.it(s * (1.35 + Math.cos(a) * 0.42), 4.45 + Math.sin(a) * 0.95, 2.86, 0, 0, s * (0.5 + a * 0.7)); K.kure(1, 0, 0, 0, 'metal', ALTIN, { o: [0.09, 0.22, 0.05], s: 8 }); K.cek(); } K.kutu(5.0, 0.95, 0.16, 0, 1.75, 3.26, 'mermer', KOYU); yazi(K, NOBET_YAZI[q], 0, 1.78, 3.35, 4.4, 0.62); K.cek(); } })],
      [0.95, heykel(D, 0, 7.12, 0, 6.5, 0)],
      [1, parca((K) => { for (const s of [-1, 1]) for (const q of [-1, 1]) { sutun(K, s * 5.6, 0.36, q * 5.6, 2.6, 0.32); K.torna([[0.001, 0], [0.5, 0.1], [0.62, 0.35], [0.5, 0.4], [0.001, 0.3]], s * 5.6, 2.95, q * 5.6, 'metal', TUNC, { s: 22 }); K.kure(0.3, s * 5.6, 3.3, q * 5.6, 'isik', 0xffd59a, { s: 14 }); } })]];
  },
  tak(D) {
    const ayak = (s) => parca((K) => { K.kutu(5.4, 1.1, 8.2, s * 6.2, 0.55, 0, 'mermer', KOYU); K.kutu(4.7, 11.4, 6.6, s * 6.2, 6.8, 0, 'mermer', TAS); for (let i = 0; i < 9; i++) K.kutu(4.75, 0.06, 6.65, s * 6.2, 1.8 + i * 1.25, 0, 'mermer', TASK); for (const q of [-1, 1]) { K.it(0, 0, 0, q > 0 ? 0 : PI); for (const e of [-1.55, 1.55]) sutun(K, s * 6.2 + e, 1.1, 4.05, 11.2, 0.42); K.kutu(1.9, 4.2, 0.12, s * 6.2, 6.2, 3.36, 'metal', 0x6d4a26); K.kutu(2.1, 0.14, 0.2, s * 6.2, 8.35, 3.38, 'metal', TUNC); K.kutu(2.1, 0.14, 0.2, s * 6.2, 4.05, 3.38, 'metal', TUNC); dag(K, s * 6.2, 7.1, 3.45, 0.6, 0.1); for (let i = 0; i < 5; i++) K.kutu(1.4, 0.07, 0.05, s * 6.2, 5.9 - i * 0.32, 3.45, 'metal', TUNC); K.cek(); } });
    const kemer = parca((K) => { const N = 26, R = 3.85; for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * PI; K.it(Math.cos(a) * (R + 0.55), 8.6 + Math.sin(a) * (R + 0.55), 0, 0, 0, a - PI / 2); K.kutu(0.56, 1.1, 6.9, 0, 0, 0, 'mermer', i % 2 ? TAS : TASK, { dip: 0.95 }); K.cek(); } K.kutu(1.0, 1.7, 7.3, 0, 13.0, 0, 'mermer', KOYU); const S = [[-3.85, 8.6]], n = 22; for (let i = 0; i <= n; i++) { const a = PI - i / n * PI; S.push([Math.cos(a) * (R + 1.05), 8.6 + Math.sin(a) * (R + 1.05)]); } const P = [[-3.9, 8.6], ...S.slice(1, -1).map(([x, y]) => [Math.max(-3.9, Math.min(3.9, x)), y]), [3.9, 8.6], [3.9, 14.4], [-3.9, 14.4]]; K.profil(P, 6.6, 0, 0, -3.3, 'mermer', TAS); });
    return [[0.3, ayak(-1)], [0.45, ayak(1)], [0.66, kemer],
      [0.84, parca((K) => { K.kutu(17.6, 0.5, 8.6, 0, 12.75, 0, 'mermer', TASK); K.kutu(17.0, 1.5, 7.8, 0, 13.75, 0, 'mermer', TAS); for (let i = 0; i < 34; i++) for (const q of [-1, 1]) K.kutu(0.26, 0.3, 0.3, -8.25 + i * 0.5, 14.62, q * 4.05, 'mermer', TASK); K.kutu(18, 0.45, 9, 0, 15.0, 0, 'mermer', TASK); K.kutu(14.4, 3.2, 6, 0, 16.8, 0, 'mermer', TAS); for (const q of [-1, 1]) { K.it(0, 0, 0, q > 0 ? 0 : PI); K.kutu(9.6, 1.9, 0.14, 0, 16.8, 3.03, 'mermer', KOYU); yazi(K, 'KORHARTU', 0, 16.8, 3.12, 8.8, 1.257); K.cek(); } K.kutu(15.2, 0.4, 6.8, 0, 18.6, 0, 'mermer', TASK); })],
      [0.95, (() => { const g = new THREE.Group(); g.add(heykel(D, -5.2, 18.8, 0, 2.15, 0.12), heykel(D, 5.2, 18.8, 0, 2.15, -0.12)); return g; })()],
      [1, parca((K) => { K.kutu(2, 1.0, 2, 0, 19.2, 0, 'mermer', KOYU); K.cubuk([0, 19.6, 0], [0, 25.2, 0], 0.09, 'metal', 0xd9cda8, { r2: 0.05, s: 12 }); K.kure(0.17, 0, 25.3, 0, 'metal', ALTIN, { s: 14 }); for (const s of [-1, 1]) for (const q of [-1, 1]) { K.kutu(0.5, 0.18, 0.5, s * 2.9, 0.12, q * 4.4, 'metal', 0x23211d); K.kutu(0.4, 0.03, 0.4, s * 2.9, 0.23, q * 4.4, 'isik', 0xffd29a); } })]];
  }
};

/* ---------------- iskele ---------------- */
const iskele = (h, g, d) => parca((K) => { const n = Math.ceil(h / 2.1), nx = Math.max(2, Math.round(g / 2.6)), nz = Math.max(2, Math.round(d / 2.6)), X = (i) => -g / 2 + g * i / nx, Z = (i) => -d / 2 + d * i / nz, C = [0x7d7f7a, 0x8a6f3a, 0x6f7a80]; const dik = (x, z) => { K.cubuk([x, 0, z], [x, n * 2.1 + 0.9, z], 0.035, 'metal', C[0], { s: 6 }); K.kutu(0.3, 0.05, 0.3, x, 0.03, z, 'ahsap', 0x7a5f3c); };
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) dik(X(i), s * d / 2); for (let i = 1; i < nz; i++) for (const s of [-1, 1]) dik(s * g / 2, Z(i)); for (let y = 1; y <= n; y++) { const Y = y * 2.1; for (const s of [-1, 1]) { K.cubuk([-g / 2, Y, s * d / 2], [g / 2, Y, s * d / 2], 0.028, 'metal', C[0], { s: 5 }); K.cubuk([-g / 2, Y + 0.95, s * d / 2], [g / 2, Y + 0.95, s * d / 2], 0.022, 'metal', C[1], { s: 5 }); K.cubuk([s * g / 2, Y, -d / 2], [s * g / 2, Y, d / 2], 0.028, 'metal', C[0], { s: 5 }); for (let i = 0; i < nx; i++) { if ((i + y) % 2) K.cubuk([X(i), Y - 2.1, s * d / 2], [X(i + 1), Y, s * d / 2], 0.02, 'metal', C[2], { s: 4 }); K.kutu(g / nx - 0.06, 0.045, 0.62, X(i) + g / nx / 2, Y + 0.05, s * (d / 2 - 0.36), 'tahta', (i + y) % 3 ? 0x9a7a4c : 0x7f6540); } } }
  for (let i = 0; i < 3; i++) K.kutu(1.6, 0.9, 1.1, g / 2 + 2, 0.45, -3 + i * 2, 'mermer', TAS); K.kutu(1.4, 0.7, 1.4, -g / 2 - 2, 0.35, 2, 'kumas', 0xb8b09c); }, { ad: 'iskele' });

export class Anit {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.u = this.D.ulke; this.kok = new THREE.Group(); this.kok.position.copy(YER); this.kok.name = 'anit-kok'; this.D.kok.add(this.kok); this.isciler = []; this.hal = 'volk'; this.sec = -1; this.p = 0; this.can = 0; this.kalip = {};
    this.u.etkilesimler.push({ tur: 'anit', konum: V(0, 3, -1083.4), yaricap: 4.2, metin: 'YENİ ANIT YAPTIR' }, { tur: 'anit', konum: V(0, 3, -1096.6), yaricap: 4.2, metin: 'YENİ ANIT YAPTIR' }); const e = this.u.etkilesimBul.bind(this.u); this.u.etkilesimBul = (k) => { const q = e(k); return q?.tur === 'anit' && !this.yapilabilir ? null : q; }; }
  get yikim() { return this.c.yikim; }
  get kayit() { return this.yikim.liste.find((b) => b.ad === 'anit'); }
  get bizde() { return this.c.maresal.fetih || this.c.devlet.yonetimde || !!this.c.serbestMod; }
  get yapilabilir() { return this.hal === 'yikik' && this.bizde; }
  get metin() { const A = ANITLAR[this.sec]; return this.hal === 'volk' ? 'Volkarya dikilitaşı ayakta' : this.hal === 'yikik' ? 'Meydan boş, enkaz duruyor' : this.hal === 'insaat' ? `${A.ad} yapılıyor, %${Math.floor(this.p * 100)}` : `${A.ad} ayakta`; }
  _an() { const Z = this.D.zaman; return Z.gun * 1440 + Z.saat * 60; }

  /** Yıkım listesinden haber: dikilitaş çöktü. */
  yikildi(b) { if (b.ad !== 'anit' || this.hal !== 'volk') return; this.hal = 'yikik'; this.c.maresal.moral = Math.max(5, this.c.maresal.moral - 12); this.c.hud.bildirim('DİKİLİTAŞ DEVRİLDİ', this.bizde ? 'Enkazın başına git, yenisini yaptır' : 'Yerine bizimkini dikmek için önce saraya bayrağımızı çek', 'basari', 8000, 'anit'); this.c.devlet.etki?.({ iliski: -14, halk: 6 }); }
  secimAc() {
    if (!this.yapilabilir) { this.c.hud.bildirim('ŞİMDİ YAPILAMAZ', this.hal === 'yikik' ? 'Önce saraya bayrağımızı çek' : this.metin, 'uyari'); return; } const serbest = !!this.c.serbestMod;
    this.c.hizliSecim.ac({ baslik: 'Meydana hangi anıt dikilsin?', secenekler: ANITLAR.map((A, i) => ({ ad: A.ad, not: `${A.not}. ${serbest ? '' : A.fiyat.toLocaleString('tr-TR') + ' ₺, '}yaklaşık ${Math.round(A.saat)} saat`, is: () => { const h = this.yaptir(i); if (h) this.c.hud.bildirim('YAPILAMADI', h, 'uyari'); } })) });
  }
  yaptir(i) { if (!this.yapilabilir) return 'Şu an yapılamaz'; const A = ANITLAR[i]; if (!this.c.serbestMod && !oyun.paraHarca(A.fiyat)) return 'Kasada yeterli para yok'; this.sec = i; this.p = 0; this.bas = this._an(); this.hal = 'insaat'; this.c.hud.bildirim('İNŞAAT BAŞLADI', `${A.ad}: istihkâm askerleri meydana geliyor`, 'basari', 6500, 'anit'); ses.arayuz('satin'); this._molozKalk(); this.c._oturumKaydet?.(); return null; }
  _molozKalk() { const m = this.kayit?.moloz; if (m) m.visible = false; for (const k of this.kayit?.kutular ?? []) k.pasif = true; }

  /* ---------------- görünüm ---------------- */
  _kur(i) { if (this.model?.i === i) return; this._sok(); const P = CIZ[ANITLAR[i].k](this.D); this.model = { i, P }; for (const [, g] of P) { g.visible = false; this.kok.add(g); g.traverse((n) => { if (n.isMesh) { n.userData.yuzey = 'beton'; n.matrixAutoUpdate = true; } }); } if (ANITLAR[i].k === 'tak') { const geo = new THREE.PlaneGeometry(4.2, 2.8, 28, 12), d = sancakDokusu(400), m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: d, side: THREE.DoubleSide, roughness: 0.85, emissive: 0xffffff, emissiveMap: d, emissiveIntensity: 0.1 })); m.position.set(2.2, 23.6, 0); m.castShadow = true; m.visible = false; this.kok.add(m); this.bayrak = m; this.kumas = new Kumas(geo, 4.2, 2.8, 3); } }
  _sok() { if (!this.model) return; for (const [, g] of this.model.P) { g.removeFromParent(); g.traverse((n) => { const i = this.D.isinHedefleri.indexOf(n); if (i >= 0) this.D.isinHedefleri.splice(i, 1); if (n.geometry && n.geometry !== TUNC_GEO) n.geometry.dispose(); }); } this.model = null; this.bayrak?.removeFromParent(); this.bayrak = this.kumas = null; }
  _iskele(ac) { if (ac && !this.isk) { const A = ANITLAR[this.sec]; this.isk = iskele(Math.min(A.boy - 2, 20), A.k === 'tak' ? 19 : 14, A.k === 'tak' ? 11 : 13); this.kok.add(this.isk); } else if (!ac && this.isk) { this.isk.removeFromParent(); this.isk.traverse((n) => n.geometry?.dispose()); this.isk = null; } }
  _golge() { const G = this.D.motor?.golge; G?.tazele(); if (G) G.uzakKirli = true; }
  _gorunum() { const bit = this.hal === 'bizim'; this.D.ulke.anitKutu?.forEach((L, i) => { for (const k of L) k.pasif = !((bit || this.hal === 'insaat') && i === this.sec); }); let d = false; for (const [o, g] of this.model?.P ?? []) { const v = bit || this.p >= o - 0.001; if (g.visible !== v) { g.visible = v; d = true; if (v) g.traverse((n) => { if (n.isMesh && !this.D.isinHedefleri.includes(n)) this.D.isinHedefleri.push(n); }); } } if (this.bayrak) this.bayrak.visible = bit; if (d) this._golge(); return d; }

  /* ---------------- istihkâm askerleri ---------------- */
  _isciAc() {
    if (this.isciler.length) return; const Y = [[-9, 6, 2.4], [9, 6.5, -2.2], [0, 8.6, PI], [-9.5, -5, 1.2], [9.4, -5.5, -1.1], [4.6, 8.4, PI + 0.4]], T = { ad: 'İstihkâm', renkler: { ust: '#4d5440', alt: '#3e4436', yelek: '#c4772a', bas: '#9c7c5c' }, baslik: 'kask', yelek: true, silah: 'yok' };
    Y.forEach(([x, z, yaw], i) => { const p = V(YER.x + x, 0, YER.z + z); p.y = this.D.zemin(p.x, 4, p.z); const s = new Sehirli('isci', this.D, { yer: { konum: p.clone(), yaw, dukkan: 'resmi' } }); s.gorunum = gorunumSec(T, 'dost', 'istihkam', 0); s._lod = -1; s.ad = 'İstihkâm eri'; s.dogur(p.clone()); s.konum.copy(p); s.yaw = s.hedefYaw = yaw; s.istihkam = true; s._is = i; this.D.kok.add(s.kok); this.D.motor?.golge?.hareketli.add(s.kok); this.isciler.push(s); });
  }
  _isciKapat() { for (const s of this.isciler) { this.D.motor?.golge?.hareketli.delete(s.kok); s.kok.removeFromParent(); s.yikim?.(); } this.isciler.length = 0; }
  _isciAdim(s, dt) {
    if (s.durumKodu) return; s.guncelle(dt, { zaman: this.c.zaman, oyuncu: this.c.oyuncu }); if (s.oyuncuyaDonuk || s.siginiyor) return; const t = s._it = (s._it ?? s._is * 0.7) + dt, k = s.kollar, tur = s._is % 3; if (!k?.sag) return;
    if (tur === 0) { /* çekiç */ const v = (t * 1.5) % 1, a = v < 0.6 ? -2.3 * (v / 0.6) : -2.3 + 2.1 * ((v - 0.6) / 0.15 > 1 ? 1 : (v - 0.6) / 0.15); k.sag.omuz.rotation.set(-0.5 + a * 0.7, 0, 0.1); k.sag.dirsek.rotation.x = -0.9; k.sol.omuz.rotation.set(-0.9, 0.2, 0); k.sol.dirsek.rotation.x = -0.7; if (v > 0.75 && !s._vur) { s._vur = true; const u = s.konum.distanceTo(this.c.oyuncu.konum); if (u < 45) { ses.isabet?.('metal', s.konum); this._kivilcim(s, 5); } } if (v < 0.3) s._vur = false; s.govde.rotation.x = 0.16; }
    else if (tur === 1) { /* taş çeker */ const v = Math.sin(t * 1.3); k.sag.omuz.rotation.set(-1.5 - v * 0.5, 0, -0.1); k.sol.omuz.rotation.set(-1.5 + v * 0.5, 0, 0.1); k.sag.dirsek.rotation.x = -0.5 - v * 0.4; k.sol.dirsek.rotation.x = -0.5 + v * 0.4; s.govde.rotation.x = 0.1; }
    else { /* kaynak */ k.sag.omuz.rotation.set(-1.15, -0.2, 0); k.sag.dirsek.rotation.x = -0.8; k.sol.omuz.rotation.set(-0.9, 0.3, 0); k.sol.dirsek.rotation.x = -1.0; s.govde.rotation.x = 0.28; if (Math.sin(t * 0.9) > 0 && Math.random() < dt * 22) this._kivilcim(s, 2, true); }
  }
  _kivilcim(s, n, mavi = false) { const b = this.c.balistik, f = V(Math.sin(s.yaw), 0, Math.cos(s.yaw)), p = s.konum.clone().addScaledVector(f, 0.75); p.y += mavi ? 1.05 : 1.2; for (let i = 0; i < n; i++) b.parcacikEkle({ konum: p.clone(), hiz: V(isaretliRastgele(1.6), rastgele(0.6, 2.4), isaretliRastgele(1.6)), renk: (this._kr ??= [new THREE.Color(6, 3, 1), new THREE.Color(3, 5, 9)])[mavi && i === 0 ? 1 : 0], boyut: mavi && i === 0 ? 0.16 : 0.03, sure: mavi && i === 0 ? 0.07 : 0.5, yercekimi: mavi && i === 0 ? 0 : 1, surukleme: 0.6 }); }

  /* ---------------- hasar ---------------- */
  alan(p, R) { if (this.hal !== 'bizim' && this.hal !== 'insaat') return; const u = Math.hypot(p.x - YER.x, p.z - YER.z); if (u > 7 + R * 0.4 || p.y > YER.y + 30) return; this.can -= Math.max(R * 26, R * R * 4.4) * (1 - u / (R + 9)); if (this.can <= 0) this._devir(p); }
  _devir(p = null, sessiz = false) {
    const P = this.c.patlama; this.hal = 'yikik'; this._gorunum(); this._iskele(false); this._isciKapat(); if (!sessiz && this.model) { const m = this.model, b = this.bayrak; this.model = null; this.bayrak = this.kumas = null; for (const [, g] of m.P) g.traverse((n) => { const i = this.D.isinHedefleri.indexOf(n); if (i >= 0) this.D.isinHedefleri.splice(i, 1); }); if (b) b.visible = false; this.coken = { m, b, t: 0, yon: p ? V(YER.x - p.x, 0, YER.z - p.z).normalize() : V(1, 0, 0) }; for (const [, g] of m.P) g.visible = true; ses.cokme?.(YER); for (let i = 0; i < 26; i++) P?.toz(YER.x + isaretliRastgele(8), YER.y + rastgele(0, 12), YER.z + isaretliRastgele(8), rastgele(4, 9), 'beton', { sure: rastgele(3, 6), hx: isaretliRastgele(4), hz: isaretliRastgele(4), hy: 0.6, t: 0.8 }); this.c.hud.bildirim('ANIT YIKILDI', 'Drenova meydanı yine enkaz', 'tehlike', 6000, 'anit'); } else this._sok(); const m = this.kayit?.moloz; if (m) m.visible = true; for (const k of this.kayit?.kutular ?? []) k.pasif = true; this._golge();
  }
  /** Volkarya geri döndü: bizimki iner, onlarınki dikilir. */
  volkKur() { if (this.hal === 'volk') return false; const vardi = this.hal === 'bizim' || this.hal === 'insaat'; this._iskele(false); this._isciKapat(); this._sok(); this.hal = 'volk'; this.sec = -1; const b = this.kayit; if (b?.yikik) { if (b.moloz) b.moloz.visible = true; this.yikim.onar(b); } this._gorunum(); return vardi; }

  guncelle(dt) {
    const o = this.c.oyuncu.konum, u = Math.hypot(o.x - YER.x, o.z - YER.z); if (this.coken) { const q = this.coken; q.t += dt; const e = Math.min(1, q.t / 2.6), k = e * e; for (const [, g] of q.m.P) { g.position.y = -k * 26; g.rotation.set(q.yon.z * k * 0.22, 0, -q.yon.x * k * 0.22); } if (Math.random() < dt * 9) this.c.patlama?.toz(YER.x + isaretliRastgele(7), YER.y + 1, YER.z + isaretliRastgele(7), rastgele(4, 7), 'beton', { sure: 3, t: 0.7 }); if (e >= 1) { for (const [, g] of q.m.P) { g.removeFromParent(); g.traverse((n) => { if (n.geometry && n.geometry !== TUNC_GEO) n.geometry.dispose(); }); } q.b?.removeFromParent(); this.coken = null; this._golge(); } }
    if (this.hal === 'insaat') {
      const A = ANITLAR[this.sec], p = kistir((this._an() - this.bas) / (A.saat * 60), 0, 1); this.p = p; if (u < 420) { this._kur(this.sec); this._iskele(p < 0.995); if (this._gorunum() && u < 120) { this.c.patlama?.toz(YER.x, YER.y + A.boy * p, YER.z, 5, 'beton', { sure: 2.4, t: 0.5 }); } } this.can = 500 + 1500 * p; const ac = u < 110 && p < 1; if (ac) this._isciAc(); else this._isciKapat(); if (this.isciler.length) { this.isciler = this.isciler.filter((s) => { if (s.durumKodu === 'oldu' && !s._dusuyor) { s.kok.removeFromParent(); return false; } return true; }); for (const s of this.isciler) { s.kok.visible = true; this._isciAdim(s, dt); } }
      if (p >= 1) { this.hal = 'bizim'; this.can = 2600; this._isciKapat(); this._iskele(false); this._kur(this.sec); this._gorunum(); this.c.hud.gunDuyurusu?.('DRENOVA MEYDANI', A.ad.toLocaleUpperCase('tr-TR'), 'Anıtımız bitti'); this.c.devlet.etki?.({ halk: 10, korku: 4 }); this.c._oturumKaydet?.(); }
    } else if (this.hal === 'bizim') { if (u < 420 && !this.model) { this._kur(this.sec); this._gorunum(); } }
    if (this.model && ANITLAR[this.sec]?.k === 'kapi' && this.hal === 'bizim' && u < 160) { /* sönmeyen ateş */ for (const [x, y, z, g] of [[0, 3.1, 0, 1.6], [-5.6, 1.75, -4.1, 0.7], [5.6, 1.75, -4.1, 0.7], [-5.6, 1.75, 4.1, 0.7], [5.6, 1.75, 4.1, 0.7]]) if (Math.random() < dt * (g > 1 ? 7 : 3)) this.c.patlama?.yanma?.(YER.x + x + isaretliRastgele(0.3 * g), YER.y + y - 0.2, YER.z + z + isaretliRastgele(0.3 * g), 0.75 * g, true); }
    if (this.kumas && this.bayrak?.visible && u < 260) this.kumas.guncelle(dt, 0.45, this.bayrak);
  }
  durumuVer() { return { h: this.hal, s: this.sec, b: this.bas ?? 0, c: Math.round(this.can) }; }
  durumuYukle(k) { this.sifirla(false); if (!k) return; this.hal = k.h; this.sec = k.s; this.bas = k.b; this.can = k.c; const b = this.kayit; if (this.hal !== 'volk') { if (b && !b.yikik) this.yikim.yik(b, null, { sessiz: true }); if (this.hal !== 'yikik') this._molozKalk(); } this.p = this.hal === 'bizim' ? 1 : 0; this._gorunum(); }
  sifirla(onar = true) { this._iskele(false); this._isciKapat(); this._sok(); if (this.coken) { for (const [, g] of this.coken.m.P) g.removeFromParent(); this.coken = null; } this.hal = 'volk'; this.sec = -1; this.p = 0; const b = this.kayit; if (onar && b?.yikik) this.yikim.onar(b); this._gorunum(); }
}
void Kurucu; void KATMAN; void yapiMalzemeleri; void KIRMIZI; void rastgeleSec;

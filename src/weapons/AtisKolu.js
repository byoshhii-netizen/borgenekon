/* ============================================================
   AtisKolu.js — ELLE ATMANIN YOLU (birinci şahıs)

   Omuz üstü atış: kol kulağın arkasına gerilir, dirsek önden gelir,
   bilek en son çırpılır, el karşı kalçaya kadar iner. Yol kamera
   uzayındadır ve silahın yumuşatılmış yerinin ÜSTÜNE eklenir; böylece
   savuruş keskin kalır, uykulu gözükmez.
     süre 0,86 sn; el bombayı 0,15. saniyede, kol ileri uzanırken bırakır
   ============================================================ */
import * as THREE from 'three';
import { kistir } from '../core/Utils.js';

export const ATIS_SURE = 0.86, BIRAKMA = 1 - 0.150 / ATIS_SURE;
/*           sn     x      y      z      rx     ry     rz     dirsek x, y, z */
const YOL = [[0.000, 0.075, 0.170, 0.130, 1.05, 0.12, -0.36, 0.48, -0.20, 0.14],
  [0.070, 0.085, 0.265, 0.050, 0.80, 0.10, -0.30, 0.46, -0.06, 0.06],
  [0.150, 0.010, 0.215, -0.215, -0.30, 0.02, -0.05, 0.34, -0.14, -0.10],
  [0.230, -0.120, 0.020, -0.255, -1.05, -0.10, 0.25, 0.22, -0.32, -0.14],
  [0.340, -0.235, -0.235, -0.090, -1.55, -0.20, 0.50, 0.10, -0.58, -0.06],
  [0.480, -0.160, -0.430, 0.030, -1.10, -0.10, 0.30, 0.22, -0.66, 0.02],
  [0.600, 0.000, -0.360, 0.030, -0.30, 0.00, 0.05, 0.33, -0.55, 0.06],
  [0.860, 0.000, 0.000, 0.000, 0.00, 0.00, 0.00, 0.33, -0.47, 0.06]];
const DURAN = YOL.at(-1);
/** Hermite: köşesiz, her anahtardan geçer. */
function yol(t, o) {
  let i = 0; while (i < YOL.length - 2 && t > YOL[i + 1][0]) i++; const a = YOL[i], b = YOL[i + 1], z = YOL[i - 1] ?? a, c = YOL[i + 2] ?? b, h = b[0] - a[0], u = kistir((t - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  for (let k = 1; k < 10; k++) { const m0 = (b[k] - z[k]) / Math.max(1e-4, b[0] - z[0]) * h, m1 = (c[k] - a[k]) / Math.max(1e-4, c[0] - a[0]) * h; o[k] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * m1; } return o;
}
const O = new Array(10).fill(0);
/**
 * @param {THREE.Object3D} t silahın taşıyıcısı (yumuşatılmış yeri yazılmış)
 * @param {{kur:number, at:number}} P gerilme 0..1, atış 1..0
 * @returns {THREE.Vector3|null} dirseğin yeri
 */
export function atisKolu(t, P, zaman) {
  const at = P.at > 0, k = at ? 1 : P.kur; if (k < 0.002) return null; if (at) yol((1 - P.at) * ATIS_SURE, O); else { const e = k * k * (3 - 2 * k); for (let i = 1; i < 10; i++) O[i] = DURAN[i] + (YOL[0][i] - DURAN[i]) * e; /* yandan kavisle kalkar; gergin dururken kol titrer */ O[1] += Math.sin(e * Math.PI) * 0.055; O[2] -= Math.sin(e * Math.PI) * 0.020; O[1] += Math.sin(zaman * 23) * 0.0010 * e; O[2] += Math.sin(zaman * 19 + 1) * 0.0012 * e; }
  t.position.x += O[1]; t.position.y += O[2]; t.position.z += O[3]; t.rotation.x += O[4]; t.rotation.y += O[5]; t.rotation.z += O[6]; return (P._d ??= new THREE.Vector3()).set(O[7], O[8], O[9]);
}
/** Taşıyıcıya eklenen pay, bir sonraki karenin yumuşatmasına karışmasın diye geri alınır. */
export function atisKoluAl(t) { const q = t._atk; if (!q) return; t.position.copy(q.p); t.rotation.copy(q.r); t._atk = null; }
export function atisKoluYaz(t, P, zaman) { const p = t.position.clone(), r = t.rotation.clone(), d = atisKolu(t, P, zaman); t._atk = d ? { p, r } : null; return d; }

/* ============================================================
   KapiSac.js — KAPININ KALINLIĞI

   Gövdeden kesilen sac tek başına bir levhadır. Burada ona gerçek
   bir kapının parçaları giydirilir: sac kıvrımını izleyen kenar,
   içe dönük döşeme, kolçak, çekme kolu, cam krankı, cep, cam
   çerçevesi, lastik fitil ve menteşe. Gövdede kalan ağza da söve
   ve fitil döner. Bütün ölçüler kapının kendi çizgisinden çıkar.
   ============================================================ */
import * as THREE from 'three';
import { kistir, karistir } from '../core/Utils.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { pahli } from '../world/Kaporta.js';

const PI = Math.PI, KAL = 0.058, sus = (n) => { n.raycast = () => {}; n.userData.birlestirme = false; return n; };
let MAL = null;
function mallar() {
  if (MAL) return MAL; const s = (color, roughness, ek = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, side: THREE.DoubleSide, ...ek });
  return (MAL = { sac: s(0xffffff, 0.55, { vertexColors: true }), doseme: s(0xffffff, 0.92, { vertexColors: true }), fitil: s(0x0b0c0b, 0.8), cam: s(0x1c2a2c, 0.08, { transparent: true, opacity: 0.30, depthWrite: false }) });
}
export const icCam = () => mallar().cam;
export const camMi = (q) => /cam/i.test(q.name || '') || !!q.material?.transparent || /cam/i.test(q.material?.name || '');

/** Sacın o noktadaki dış yüzü (s yönünde x). */
function sacYuzu(geolar, s) {
  const L = []; for (const g of geolar) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) L.push(p.getZ(i), p.getY(i), p.getX(i) * s); }
  return (z, y) => { let t = 0, w = 0, en = -9; for (let i = 0; i < L.length; i += 3) { const d = (L[i] - z) ** 2 + (L[i + 1] - y) ** 2; if (d < 0.05 && L[i + 2] > en - 0.09) { if (L[i + 2] > en + 0.09) { t = w = 0; } en = Math.max(en, L[i + 2]); const k = 1 / (d + 0.0012) ** 1.5; t += L[i + 2] * k; w += k; } } return w ? t / w : 0; };
}
function ag(poz, renk, I, mal) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); if (renk) g.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3)); g.setIndex(I); g.computeVertexNormals(); const n = sus(new THREE.Mesh(g, mal)); n.receiveShadow = true; return n; }
/** Dış çizgi boyunca sık noktalar; köşeler hafif yuvarlanır. */
function cevre(yol, ust, ad = 0.07) { const P = []; for (let i = 0; i < yol.length; i++) { const [a, b] = yol[i], [c, d] = yol[(i + 1) % yol.length], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / ad)); for (let k = 0; k < n; k++) P.push([karistir(a, c, k / n) - ust, karistir(b, d, k / n)]); } return P; }
/** İki sıra nokta arasına kapalı şerit. */
function serit(A, B, renk, mal) { const V = [], R = [], I = [], n = A.length; for (let i = 0; i < n; i++) { V.push(...A[i], ...B[i]); R.push(...renk, ...renk.map((c) => c * 0.72)); const j = (i + 1) % n; I.push(i * 2, i * 2 + 1, j * 2, j * 2, i * 2 + 1, j * 2 + 1); } return ag(V, R, I, mal); }
/** Dışbükey çokgenin y yüksekliğindeki z aralığı. */
function aralik(yol, y) { let a = 1e9, b = -1e9; for (let i = 0; i < yol.length; i++) { const [z0, y0] = yol[i], [z1, y1] = yol[(i + 1) % yol.length]; if ((y0 - y) * (y1 - y) > 0 || y0 === y1) { if (y0 === y && y1 === y) { a = Math.min(a, z0, z1); b = Math.max(b, z0, z1); } continue; } const z = z0 + (z1 - z0) * (y - y0) / (y1 - y0); a = Math.min(a, z); b = Math.max(b, z); } return [a, b]; }

/**
 * Kapıya iç yüz verir. geolar: menteşe uzayındaki sac parçaları (z = 0 menteşe).
 * @returns {THREE.Group}
 */
export function kapiDoldur(geolar, s, yol, ust, kol, renk, agir) {
  const M = mallar(), G = new THREE.Group(), X = sacYuzu(geolar, s), bel = yol[3][1], yAlt = Math.min(...yol.map((q) => q[1])), yUst = Math.max(...yol.map((q) => q[1]));
  const C = cevre(yol, ust), dis = C.map(([z, y]) => [s * (X(z, y) - 0.003), y, z]), ic = C.map(([z, y]) => [s * (X(z, y) - KAL), y, z]), koyu = renk.map((c) => c * 0.8);
  G.add(serit(dis, ic, koyu, M.sac));
  /* fitil: iç kenarda dolanan kara lastik */
  { const mz = C.reduce((t, q) => t + q[0], 0) / C.length, my = C.reduce((t, q) => t + q[1], 0) / C.length, k = C.map(([z, y]) => { const u = Math.hypot(z - mz, y - my) || 1; return [s * (X(z, y) - KAL * 0.92), y - (y - my) / u * 0.012, z - (z - mz) / u * 0.012]; }); const e = new THREE.CatmullRomCurve3(k.map((q) => new THREE.Vector3(...q)), true, 'centripetal'); G.add(sus(new THREE.Mesh(new THREE.TubeGeometry(e, k.length, 0.0085, 5, true), M.fitil))); }
  /* alt döşeme: sacın kavisini izler, ortası dolgun; altta sert plastik, üstte kumaş */
  { const nr = 9, nc = 9, V = [], R = [], I = [], sert = agir ? [0.085, 0.092, 0.072] : [0.060, 0.062, 0.060], kum = agir ? [0.150, 0.160, 0.118] : [0.175, 0.165, 0.145]; for (let r = 0; r <= nr; r++) { const v = r / nr, y = karistir(yAlt + 0.016, bel - 0.004, v), [a, b] = aralik(yol, kistir(y, yAlt + 0.001, bel)); for (let c = 0; c <= nc; c++) { const u = c / nc, z = karistir(a + 0.014, b - 0.014, u) - ust, ka = Math.min(u, 1 - u) * nc, kb = Math.min(v, 1 - v) * nr, dol = kistir(Math.min(ka, kb) / 1.2, 0, 1), cep = v > 0.10 && v < 0.34 && u > 0.12 && u < 0.86 ? 0.030 : 0; V.push(s * (X(z, y) - KAL - 0.004 - dol * 0.016 - cep), y, z); const m = v > 0.46 && v < 0.88 && dol > 0.8 ? kum : sert; R.push(...m); } }
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { const p = r * (nc + 1) + c; I.push(p, p + 1, p + nc + 1, p + 1, p + nc + 2, p + nc + 1); } G.add(ag(V, R, I, M.doseme)); }
  /* cam çerçevesi: bel çizgisinin üstünde içe dönük kasa */
  { const N = 34, D = [], K = [], h = bel + 0.004, orta = [(aralik(yol, (bel + yUst) / 2)[0] + aralik(yol, (bel + yUst) / 2)[1]) / 2 - ust, (bel + yUst) / 2], don = []; const kose = [[aralik(yol, h)[0], h], [aralik(yol, h)[1], h], ...yol.filter((q) => q[1] > h).sort((p, q) => q[0] - p[0])]; for (let i = 0; i < kose.length; i++) { const [a, b] = kose[i], [c, d] = kose[(i + 1) % kose.length], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 0.07)); for (let k = 0; k < n; k++) don.push([karistir(a, c, k / n) - ust, karistir(b, d, k / n)]); } void N;
    for (const [z, y] of don) { const u = Math.hypot(z - orta[0], y - orta[1]) || 1, t = 0.052 * 1.15, zi = z - (z - orta[0]) / u * t, yi = y - (y - orta[1]) / u * t; D.push([s * (X(z, y) - KAL), y, z]); K.push([s * (X(zi, yi) - KAL * 0.82), yi, zi]); }
    G.add(serit(D, K, koyu, M.sac)); G.add(serit(K, K.map(([x, y, z]) => [x + s * KAL * 0.62, y, z]), [0.02, 0.02, 0.02], M.sac)); }
  /* kolçak, çekme kolu, cam krankı, hoparlör, menteşe */
  const K = new Kurucu(KATMAN), zk = aralik(yol, kol[1]), en = zk[1] - zk[0], zo = (zk[0] + zk[1]) / 2 - ust, yk = karistir(yAlt, bel, 0.52), x0 = s * (X(zo, yk) - KAL - 0.018), renkK = agir ? 0x2b2e25 : 0x1f201e;
  pahli(K, 0.062, 0.050, en * 0.46, x0 - s * 0.030, yk, zo - en * 0.06, 'duz', renkK, { pah: 0.016 }); pahli(K, 0.034, 0.070, 0.050, x0 - s * 0.018, yk + 0.045, zo + en * 0.14, 'duz', renkK, { pah: 0.012 });
  K.cubuk([x0 - s * 0.006, yk + 0.15, zo - en * 0.24], [x0 - s * 0.036, yk + 0.15, zo - en * 0.20], 0.007, 'metal', 0x8d908a); K.cubuk([x0 - s * 0.036, yk + 0.15, zo - en * 0.20], [x0 - s * 0.036, yk + 0.15, zo - en * 0.04], 0.009, 'metal', 0x9da099);
  K.silindir(0.026, 0.028, 0.016, x0 - s * 0.006, yk + 0.02, zo + en * 0.30, 'metal', 0x8d908a, { rz: PI / 2, s: 16 }); K.cubuk([x0 - s * 0.018, yk + 0.02, zo + en * 0.30], [x0 - s * 0.024, yk - 0.075, zo + en * 0.27], 0.007, 'metal', 0x9da099); K.kure(0.015, x0 - s * 0.034, yk - 0.080, zo + en * 0.27, 'duz', 0x141514);
  if (!agir) { K.silindir(0.068, 0.070, 0.010, x0 + s * 0.020, karistir(yAlt, bel, 0.24), zo + en * 0.30, 'duz', 0x101110, { rz: PI / 2, s: 22 }); }
  for (const v of [0.20, 0.78]) { const y = karistir(yAlt, bel, v); K.kutu(0.030, 0.075, 0.060, s * (X(-0.02, y) - KAL * 0.6), y, 0.018, 'metal', 0x2c2e28); K.silindir(0.010, 0.010, 0.095, s * (X(-0.02, y) - KAL * 0.35), y, 0.040, 'metal', 0x6d7069, { s: 10 }); }
  { const y = karistir(yAlt, bel, 0.60), za = aralik(yol, y)[0] - ust; K.kutu(0.022, 0.085, 0.012, s * (X(za + 0.02, y) - KAL * 0.5), y, za - 0.002, 'metal', 0x9da099); }
  const g = new THREE.Group(); K.bitir(g, yapiMalzemeleri(), { ad: 'kapi-doseme', golge: false, golgesiz: ['atlas', 'isik', 'cam'] }); g.traverse(sus); G.add(g); return G;
}

/** Gövdedeki kapı ağzı: söve, eşik ve fitil. */
export function kapiAgzi(geolar, s, yol, dx, ust, renk) {
  const M = mallar(), G = new THREE.Group(), X = sacYuzu(geolar, s), C = cevre(yol, ust), koyu = renk.map((c) => c * 0.62), P = (k, ic) => C.map(([z, y]) => { const mz = -0.4, my = (yol[0][1] + yol[1][1]) / 2, u = Math.hypot(z - mz, y - my) || 1; return [s * (X(z, y) - k) + dx, y - (y - my) / u * ic, z - (z - mz) / u * ic + ust]; });
  G.add(serit(P(0.004, -0.002), P(0.072, 0), koyu, M.sac)); G.add(serit(P(0.072, 0), P(0.074, 0.030), koyu, M.sac)); const e = new THREE.CatmullRomCurve3(P(0.066, 0.012).map((q) => new THREE.Vector3(...q)), true, 'centripetal'); G.add(sus(new THREE.Mesh(new THREE.TubeGeometry(e, C.length, 0.011, 5, true), M.fitil))); return G;
}
/** Sacın ortalama boyası (doğrusal). */
export function sacRengi(P) { let r = 0, g = 0, b = 0, n = 0; for (const [, geo, q] of P) { const c = geo.attributes.color; if (!c || camMi(q)) continue; for (let i = 0; i < c.count; i += 3) { r += c.getX(i); g += c.getY(i); b += c.getZ(i); n++; } } return n ? [r / n, g / n, b / n] : [0.1, 0.11, 0.08]; }

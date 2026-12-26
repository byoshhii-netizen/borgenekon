/* ============================================================
   AracModel.js — SÜRÜLEN ARAÇLARIN GÖVDELERİ

     kalkan : ana muharebe tankı (bizim; karşı tarafınki BORAN)
     tir    : askerî tır, çekici + brandalı dorse, 16 asker
     kamyon : askerî kamyon, 8 asker
     cip    : makineli tüfekli arazi aracı, 3 asker
     araba  : sivil binek, 3 kişi

   Ön taraf +Z. Gövde, kule, namlu, tekerlek ayrı gruplardır;
   aynı gruptaki her parça tek ağa gömülür (araç başına 4-7
   çizim). Palet baklası ve makara örneklenir.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri, atlasCiz } from '../world/YapiMalzeme.js';
import * as A from '../world/Araclar.js';
import { KOKPITLER, kokpitKur } from './Kokpit.js';
import { FUZE_ARACLARI, fuzeAraciKur } from './FuzeAraci.js';

const PI = Math.PI, KA = 0x1b1d1c, CM = 0x6f8a96;
const RENK = { biz: { a: 0x59633f, k: 0x464f32, c: 0x6b6f49, d: 0x2d3028 }, volk: { a: 0x55646a, k: 0x3e4b51, c: 0x6d7b80, d: 0x2a3135 } };

const parca = (ciz, ad, golge = true) => { const g = new THREE.Group(), K = new Kurucu(KATMAN); ciz(K); K.bitir(g, yapiMalzemeleri(), { ad, golge, golgesiz: ['atlas', 'isik', 'cam'] }); g.name = ad; return g; };
const kesit = (K, nk, g, x, mal, renk, ek = {}) => K.profil(nk.map(([z, y]) => [-z, y]), g, x, 0, 0, mal, renk, { ry: PI / 2, ...ek });

/** Yan amblem: bizde dişli yıldız, onlarda dört kollu yıldız. */
const nisan = (volk) => atlasCiz(volk ? 'zirhvolk' : 'zirhbiz', 96, 96, (c, w) => {
  c.fillStyle = volk ? '#55646a' : '#59633f'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.fillStyle = volk ? '#15303d' : '#a51820'; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.strokeStyle = '#ece7da'; c.lineWidth = 4; c.stroke(); c.fillStyle = volk ? '#d9691e' : '#e9c46a'; c.beginPath();
  const n = volk ? 4 : 8; for (let i = 0; i < n * 2; i++) { const a = i * PI / n - PI / 2, r = i % 2 ? (volk ? 8 : 19) : 30; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.setTransform(1, 0, 0, 1, 0, 0);
});
const kapiNo = (no, volk) => atlasCiz('zno' + no + volk, 128, 48, (c, w, h) => { c.fillStyle = volk ? '#3e4b51' : '#464f32'; c.fillRect(0, 0, w, h); c.fillStyle = '#ece7da'; c.font = '700 38px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(no, w / 2, h / 2 + 2); });

/* ============================================================
   TANK
   ============================================================ */
export const PALET = { x: 1.42, g: 0.58, r: 0.36, zOn: 2.95, zArka: -2.95, yUst: 0.98, yAlt: 0.05, makara: [-2.2, -1.45, -0.7, 0.05, 0.8, 1.55, 2.3] };
/** Palet çevresi: [z, y, açı] s=0..1 */
export const paletYolu = (() => {
  const P = [], r = 0.34, say = (z0, y0, z1, y1) => { const u = Math.hypot(z1 - z0, y1 - y0), n = Math.ceil(u / 0.1); for (let i = 0; i < n; i++) P.push([z0 + (z1 - z0) * i / n, y0 + (y1 - y0) * i / n]); }, yay = (cz, cy, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * r / 0.08); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cz + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  say(-2.35, 0.06, 2.35, 0.06); say(2.35, 0.06, 3.1, 0.42); yay(2.9, 0.68, -0.55, PI / 2); say(2.9, 1.02, -2.9, 1.02); yay(-2.9, 0.68, PI / 2, PI + 0.55); say(-3.1, 0.42, -2.35, 0.06);
  const U = [0]; for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length]; U.push(U[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const T = U.at(-1);
  return { uzun: T, al(s) { s = ((s % 1) + 1) % 1 * T; let a = 0, b = P.length; while (b - a > 1) { const m = (a + b) >> 1; if (U[m] <= s) a = m; else b = m; } const p = P[a], q = P[(a + 1) % P.length], t = (s - U[a]) / Math.max(1e-4, U[a + 1] - U[a]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Math.atan2(q[1] - p[1], q[0] - p[0])]; } };
})();

function tankGovde(K, R, volk, no) {
  /* tekne: önde kırık zırh, arkada motor güvertesi */
  kesit(K, [[-3.25, 0.55], [-3.35, 1.05], [-3.2, 1.38], [1.9, 1.38], [3.3, 0.98], [3.42, 0.86], [2.75, 0.42], [-2.9, 0.42]], 2.2, 0, 'saten', R.a);
  kesit(K, [[-3.2, 1.06], [-3.2, 1.40], [2.0, 1.40], [2.95, 1.12], [2.95, 1.06]], 3.42, 0, 'saten', R.a);
  /* yan etek: bindirmeli lastik ve çelik */
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) { K.kutu(0.07, 0.62 - (i > 4 ? 0.02 : 0), 0.82, s * 1.755, 0.93, -2.62 + i * 0.86, 'saten', i % 2 ? R.a : R.c, { rz: s * 0.02 }); for (const y of [0.72, 1.12]) K.silindir(0.03, 0.03, 0.02, s * 1.8, y, -2.62 + i * 0.86, 'metal', R.d, { rz: PI / 2, s: 6 }); } K.kutu(0.05, 0.2, 5.9, s * 1.74, 0.62, -0.05, 'duz', KA); K.kutu(0.64, 0.04, 6.2, s * 1.42, 1.42, -0.1, 'saten', R.k);
    K.kutu(0.5, 0.26, 1.5, s * 1.42, 1.56, -1.8, 'saten', R.a); K.kutu(0.5, 0.26, 0.9, s * 1.42, 1.56, -0.4, 'saten', R.c); for (const z of [-2.3, -1.4, -0.4]) K.kutu(0.06, 0.05, 0.12, s * 1.69, 1.58, z, 'metal', R.d);
    /* far, çamurluk, çekme halatı */ K.silindir(0.11, 0.11, 0.12, s * 1.05, 1.18, 2.72, 'parlak', 0xf2eedb, { rx: PI / 2 - 0.3, s: 14 }); K.boru([[s * 0.86, 1.16, 2.88], [s * 0.86, 1.38, 2.72], [s * 1.24, 1.38, 2.72], [s * 1.24, 1.16, 2.88]], 0.018, 'metal', R.d, { s: 5 }); K.kutu(0.62, 0.05, 0.5, s * 1.42, 1.1, 3.12, 'saten', R.k, { rx: 0.35 }); K.kutu(0.2, 0.1, 0.03, s * 1.3, 1.2, -3.33, 'isik', 0xff3a2a); K.simit(0.09, 0.03, s * 0.75, 0.72, 3.3, 'metal', R.d, { s: 12 }); K.boru([[s * 1.0, 1.46, -2.9], [s * 1.12, 1.47, -1.0], [s * 1.05, 1.46, 1.4]], 0.02, 'metal', 0x4a4d49, { s: 5 }); }
  /* reaktif bloklar */ for (let i = 0; i < 6; i++) for (let q = 0; q < 2; q++) K.kutu(0.32, 0.09, 0.42, -0.88 + i * 0.352, 1.29 - q * 0.135, 2.22 + q * 0.47, 'saten', (i + q) % 2 ? R.a : R.c, { rx: 0.29 });
  /* sürücü kapağı ve periskoplar */ K.silindir(0.32, 0.34, 0.06, -0.45, 1.41, 1.45, 'saten', R.k, { s: 18 }); for (const a of [-0.5, 0, 0.5]) K.kutu(0.13, 0.08, 0.06, -0.45 + Math.sin(a) * 0.42, 1.44, 1.45 + Math.cos(a) * 0.42, 'parlak', 0x2c3a40, { ry: a });
  /* motor ızgaraları, egzoz */ for (const s of [-1, 1]) { K.kutu(0.86, 0.03, 1.3, s * 0.52, 1.4, -2.35, 'duz', KA); for (let i = 0; i < 9; i++) K.kutu(0.82, 0.035, 0.05, s * 0.52, 1.42, -2.92 + i * 0.145, 'saten', R.k, { rx: 0.4 }); } K.kutu(1.2, 0.22, 0.08, 0, 1.12, -3.3, 'duz', KA); for (let i = 0; i < 6; i++) K.kutu(0.04, 0.22, 0.05, -0.5 + i * 0.2, 1.12, -3.34, 'metal', R.d); K.silindir(0.2, 0.2, 1.5, 0, 0.86, -3.42, 'saten', R.k, { rz: PI / 2, s: 14 });
  K.yaprak(0.7, 0.26, 0, 0.72, -3.352, 'atlas', 0xffffff, { ry: PI, uv: kapiNo(no, volk) }); for (const s of [-1, 1]) { K.kutu(0.16, 0.13, 0.1, s * 0.5, 0.62, 3.13, 'metal', R.d); }
}
function tankKule(K, R, volk, no) {
  /* kama önlü döküm kule; yerel y=0 kule halkası */
  K.silindir(1.12, 1.16, 0.1, 0, 0.03, 0, 'metal', R.d, { s: 28 });
  const ust = [[-1.5, -1.35], [1.5, -1.35], [1.56, 0.35], [0.72, 1.62], [-0.72, 1.62], [-1.56, 0.35]], g = new THREE.BufferGeometry(), V = [], I = [], n = ust.length; for (const [y, o] of [[0.08, 1.0], [0.42, 1.06], [0.8, 0.86]]) for (const [x, z] of ust) V.push(x * o, y, z * (o > 1 ? 1.03 : o)); for (let h = 0; h < 2; h++) for (let i = 0; i < n; i++) { const a = h * n + i, b = h * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); } for (let i = 1; i < n - 1; i++) I.push(2 * n, 2 * n + i + 1, 2 * n + i); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); const h = g.toNonIndexed(); h.computeVertexNormals(); if (h.attributes.normal.getY((I.length - 3)) < 0) { const p = h.attributes.position; for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); } h.computeVertexNormals(); }
  h.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(h.attributes.position.count * 2), 2)); K.ekle(h, 'saten', R.a);
  /* arka sepet */ K.kutu(2.5, 0.5, 0.7, 0, 0.42, -1.62, 'saten', R.k, { dip: 0.8 }); for (let i = 0; i < 9; i++) K.kutu(0.03, 0.5, 0.03, -1.24 + i * 0.31, 0.45, -1.99, 'metal', R.d); for (const y of [0.24, 0.68]) K.kutu(2.52, 0.03, 0.03, 0, y, -1.99, 'metal', R.d); for (let i = 0; i < 4; i++) K.kure(1, -0.9 + i * 0.6, 0.72, -1.65, 'kumas', i % 2 ? 0x6a6f48 : 0x7a6a4a, { o: [0.28, 0.13, 0.22], s: 9 });
  /* ön yüz kama zırhı, reaktif bloklar */ for (const s of [-1, 1]) { K.kutu(0.75, 0.46, 0.16, s * 0.98, 0.42, 1.12, 'saten', R.c, { ry: s * 0.6, rx: -0.12 }); for (let i = 0; i < 3; i++) K.kutu(0.06, 0.34, 0.42, s * 1.6, 0.42, -0.95 + i * 0.5, 'saten', i % 2 ? R.a : R.c, { rz: s * 0.06 }); for (let i = 0; i < 4; i++) K.silindir(0.055, 0.055, 0.22, s * (1.42 + (i % 2) * 0.0), 0.52 + (i > 1 ? 0.14 : 0), 0.42 + (i % 2) * 0.17, 'metal', R.d, { rx: PI / 2 - 0.5, ry: s * 0.6, s: 10 }); K.yaprak(0.44, 0.44, s * 1.648, 0.42, -0.45, 'atlas', 0xffffff, { ry: s * PI / 2, uv: nisan(volk) }); }
  /* komutan kulesi + makineli */ K.silindir(0.36, 0.4, 0.2, 0.62, 0.9, -0.25, 'saten', R.k, { s: 20 }); K.silindir(0.3, 0.32, 0.05, 0.62, 1.02, -0.25, 'saten', R.a, { s: 18 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; K.kutu(0.12, 0.09, 0.05, 0.62 + Math.sin(a) * 0.38, 0.93, -0.25 + Math.cos(a) * 0.38, 'parlak', 0x2c3a40, { ry: a }); }
  K.silindir(0.28, 0.3, 0.06, -0.6, 0.84, -0.3, 'saten', R.k, { s: 18 }); K.kutu(0.34, 0.3, 0.4, 0.58, 0.96, 0.55, 'saten', R.k); K.kutu(0.24, 0.16, 0.02, 0.58, 1.0, 0.76, 'parlak', 0x35586a); K.cubuk([0.62, 1.05, 0.08], [0.62, 1.22, 0.14], 0.03, 'metal', R.d); K.kutu(0.1, 0.13, 0.5, 0.62, 1.27, 0.2, 'metal', KA); K.cubuk([0.62, 1.29, 0.42], [0.62, 1.31, 1.25], 0.022, 'metal', KA, { s: 8 }); K.kutu(0.16, 0.14, 0.22, 0.76, 1.24, 0.2, 'saten', R.k);
  for (const [x, z, u] of [[-1.1, -1.25, 2.3], [1.15, -1.2, 1.7]]) { K.silindir(0.05, 0.06, 0.12, x, 0.84, z, 'metal', R.d, { s: 8 }); K.cubuk([x, 0.86, z], [x + 0.06, 0.86 + u, z - 0.22], 0.012, 'metal', KA, { s: 4 }); }
  K.yaprak(0.62, 0.23, 0, 0.45, -2.01, 'atlas', 0xffffff, { ry: PI, uv: kapiNo(no, volk) });
}
/** Namlu: yerel z boyunca; y=0 muylu ekseni. */
function tankNamlu(K, R) {
  K.kutu(0.86, 0.46, 0.5, 0, 0, 0.22, 'saten', R.k, { daralt: 0.2 }); K.silindir(0.17, 0.2, 0.5, 0, 0, 0.66, 'saten', R.k, { rx: PI / 2, s: 18 }); K.torna([[0.095, 0], [0.095, 1.6], [0.15, 1.65], [0.155, 2.35], [0.09, 2.42], [0.082, 4.35], [0.105, 4.38], [0.105, 4.6], [0.06, 4.6], [0.06, 4.3]], 0, 0, 0.6, 'saten', R.a, { rx: PI / 2, s: 18 });
  for (const z of [1.35, 1.95]) K.simit(0.1, 0.014, 0, 0, z, 'metal', R.d, { s: 14, k: 4 }); K.cubuk([0.28, 0.02, 0.4], [0.28, 0.02, 0.95], 0.022, 'metal', KA, { s: 8 }); K.kutu(0.06, 0.09, 0.05, 0, 0.12, 5.1, 'metal', R.d);
}

/* ============================================================
   TEKERLEKLİLER
   ============================================================ */
/** Burunsuz ağır kabin: ön taraf z = 3.4 */
function agirKabin(K, R, no) {
  kesit(K, [[0.55, 1.0], [0.5, 2.9], [0.75, 3.05], [2.75, 3.05], [3.3, 1.95], [3.42, 1.55], [3.42, 0.8], [3.12, 0.76], [3.02, 1.18], [2.45, 1.32], [1.85, 1.18], [1.72, 1.0]], 2.4, 0, 'saten', R.a);
  for (const s of [-1, 1]) { const x = s * 1.207; for (const [a, b] of [[[1.75, 2.05], [1.75, 2.85]], [[0.75, 2.05], [0.75, 2.85]]]) kesit(K, a[0] > 1 ? [[1.72, 2.0], [1.72, 2.82], [2.72, 2.82], [3.08, 2.0]] : [[0.76, 2.05], [0.76, 2.82], [1.56, 2.82], [1.56, 2.05]], 0.014, x, 'parlak', CM); K.kutu(0.012, 1.7, 0.014, x, 1.95, 1.64, 'duz', KA); K.kutu(0.03, 0.05, 0.2, x + s * 0.01, 1.8, 1.85, 'metal', R.d); K.kutu(0.07, 0.5, 0.26, s * 1.42, 2.35, 3.0, 'duz', KA); K.cubuk([x, 2.5, 2.8], [s * 1.42, 2.5, 3.0], 0.015, 'metal', KA); K.kutu(0.42, 0.05, 0.5, s * 1.02, 0.72, 1.75, 'metal', R.d); K.silindir(0.14, 0.14, 0.05, s * 0.92, 1.12, 3.43, 'parlak', 0xf2eedb, { rx: PI / 2, s: 16 }); K.kutu(0.36, 0.38, 0.03, s * 0.92, 1.12, 3.42, 'duz', KA); }
  K.kutu(2.1, 0.98, 0.02, 0, 2.47, 3.06, 'parlak', CM, { rx: -0.463 }); K.kutu(0.05, 1.0, 0.03, 0, 2.47, 3.07, 'saten', R.a, { rx: -0.463 }); for (let i = 0; i < 6; i++) K.kutu(1.3, 0.05, 0.03, 0, 1.08 + i * 0.1, 3.43, 'saten', R.k); K.kutu(2.5, 0.3, 0.2, 0, 0.74, 3.46, 'saten', R.k); K.kutu(2.2, 0.14, 0.7, 0, 3.1, 1.3, 'saten', R.k); for (const x of [-0.7, 0, 0.7]) K.kutu(0.2, 0.08, 0.05, x, 3.09, 2.5, 'isik', 0xffb347);
  K.yaprak(0.7, 0.26, 0, 0.74, 3.565, 'atlas', 0xffffff, { uv: kapiNo(no, R === RENK.volk) });
}
function cekici(K, R, no) {
  /* burunsuz kabin, 4 dingil */
  K.kutu(0.95, 0.26, 7.2, 0, 0.92, -0.2, 'metal', R.d); for (const z of [2.45, 1.05, -1.95, -3.25]) { K.cubuk([-1.05, 0.6, z], [1.05, 0.6, z], 0.08, 'metal', R.d); for (const s of [-1, 1]) A.teker(K, s * 1.08, 0.6, z, 0.6, 0.36, R.a, true); }
  agirKabin(K, R, no); for (const s of [-1, 1]) K.kutu(0.5, 0.06, 2.8, s * 1.02, 1.28, -2.6, 'saten', R.k);
  K.cubuk([-1.0, 1.0, 0.3], [-1.0, 3.5, 0.3], 0.09, 'metal', 0x4a4d49, { s: 12 }); K.kutu(0.5, 0.6, 1.1, 1.0, 1.0, -0.4, 'saten', R.k); K.silindir(0.32, 0.32, 1.3, -1.02, 0.95, -0.5, 'metal', 0x8d928d, { rx: PI / 2, s: 16 }); K.torna([[0.55, 0], [0.55, 0.1], [0.2, 0.16]], 0, 1.05, -2.6, 'metal', R.d, { s: 20 });
}
/** Dorse: y=0 yer, z=0 perno (önü). Arkaya uzanır. */
function dorse(K, R, no) {
  K.kutu(2.5, 0.22, 10.4, 0, 1.3, -4.6, 'metal', R.d); K.kutu(2.55, 0.1, 10.4, 0, 1.45, -4.6, 'tahta', 0x6b5a3a); for (const z of [-7.0, -8.2, -9.3]) { K.cubuk([-1.05, 0.55, z], [1.05, 0.55, z], 0.08, 'metal', R.d); for (const s of [-1, 1]) A.teker(K, s * 1.08, 0.55, z, 0.55, 0.36, R.a, true); }
  for (const s of [-1, 1]) { K.kutu(0.05, 0.75, 10.4, s * 1.26, 1.85, -4.6, 'boyaSac', R.a); for (let i = 0; i < 10; i++) K.kutu(0.07, 0.85, 0.08, s * 1.29, 1.82, 0.3 - i * 1.1, 'saten', R.k); K.kutu(0.42, 0.06, 9.8, s * 0.98, 1.92, -4.6, 'tahta', 0x7a6440); K.cubuk([s * 0.7, 1.2, -1.6], [s * 0.7, 0.35, -1.6], 0.07, 'metal', R.d); K.kutu(0.3, 0.05, 0.3, s * 0.7, 0.34, -1.6, 'metal', R.d); K.kutu(0.05, 0.42, 1.0, s * 1.2, 0.8, -4.3, 'saten', R.k); K.kutu(0.24, 0.16, 0.03, s * 0.95, 1.3, -9.82, 'isik', 0xff3a2a); }
  const w = 2.56, B = [[-w / 2 - 0.02, 2.15], [-w / 2 + 0.02, 3.2], [-w / 2 + 0.3, 3.58], [-0.4, 3.72], [0.4, 3.72], [w / 2 - 0.3, 3.58], [w / 2 - 0.02, 3.2], [w / 2 + 0.02, 2.15]], C = B.map(([a, b]) => [a * 0.965, b - 0.05]).reverse(); /* branda öne toplanmış, kasnaklar açık: askerler oturduğu yerde görünür */ void C; for (let i = 0; i < 6; i++) K.boru(B.map(([a, b]) => [a, b - 0.02, 0.2 - i * 1.94]), 0.026, 'metal', R.d); for (const s of [-1, 1]) K.cubuk([s * (w / 2 - 0.3), 3.56, 0.3], [s * (w / 2 - 0.3), 3.56, -9.6], 0.018, 'metal', R.d); K.kutu(w - 0.3, 0.34, 0.4, 0, 3.52, 0.2, 'kumas', 0x646b45); K.kutu(2.5, 0.72, 0.06, 0, 1.85, 0.58, 'boyaSac', R.a); K.kutu(2.5, 0.6, 0.06, 0, 1.8, -9.78, 'boyaSac', R.a);
  K.yaprak(0.7, 0.26, 0, 1.75, -9.82, 'atlas', 0xffffff, { ry: PI, uv: kapiNo(no, R === RENK.volk) }); for (const s of [-1, 1]) K.yaprak(0.6, 0.6, s * 1.292, 1.86, -5.15, 'atlas', 0xffffff, { ry: s * PI / 2, uv: nisan(R === RENK.volk) });
}
/** Cipin arkasındaki makineli: kule ve namlu birlikte döner. */
function cipSilah(K, R) { K.silindir(0.14, 0.16, 0.1, 0, 0, 0, 'metal', R.d, { s: 14 }); K.cubuk([0, 0, 0], [0, 0.42, 0], 0.05, 'metal', R.d, { s: 10 }); }
function cipNamlu(K, R) { K.kutu(0.12, 0.17, 0.62, 0, 0.04, 0.05, 'metal', KA); K.cubuk([0, 0.05, 0.35], [0, 0.05, 1.35], 0.026, 'metal', KA, { s: 10 }); for (let i = 0; i < 6; i++) K.simit(0.036, 0.008, 0, 0.05, 0.45 + i * 0.1, 'metal', 0x2a2c2b, { s: 10, k: 4 }); K.kutu(0.2, 0.18, 0.3, 0.17, 0.0, 0.0, 'saten', R.k); for (const s of [-1, 1]) K.cubuk([s * 0.07, 0.02, -0.26], [s * 0.1, 0.02, -0.42], 0.018, 'duz', KA); K.kutu(0.62, 0.52, 0.04, 0, 0.18, 0.42, 'saten', R.a, { rx: -0.12 }); }

/* ============================================================
   KATALOG
   koltuk noktaları: oturanın kalça hizası; goz: sürücü gözü
   ============================================================ */
/** Kasada iki karşılıklı sıra: [x, y, z, dönüş]. Oturan ortaya bakar. */
const SIRA = (n, x, y, z0, adim) => Array.from({ length: n }, (_, i) => [i % 2 ? x : -x, y, z0 + (i >> 1) * adim, i % 2 ? -PI / 2 : PI / 2]);
export const ARACLAR = {
  kalkan: { ad: 'KALKAN', volkAd: 'BORAN', tur: 'tank', g: 3.6, d: 7.0, h: 2.5, can: 1500, hiz: 12.5, geri: 6, ivme: 4.4, don: 0.95, tirman: 0.7, kap: 4, zirh: 1, goz: [0.62, 2.75, -0.1], yari: 1.75, daire: [-1.9, 0, 1.9], kamera: [10.5, 4.6], ses: 0.55, surucu: null, yolcu: null, arka: [[-0.95, 1.95, -2.5], [0.95, 1.95, -2.5], [-0.95, 1.95, -1.7], [0.95, 1.95, -1.7]] },
  tir: { ad: 'ASKERÎ TIR', volkAd: 'YÜK TIRI', tur: 'teker', g: 2.6, d: 7.6, h: 3.1, can: 620, hiz: 19, geri: 5, ivme: 3.0, don: 0.52, ding: 4.6, tirman: 0.5, kap: 16, zirh: 0.35, goz: KOKPITLER.tir.E, yari: 1.35, daire: [-2.4, 0, 2.3], kamera: [15.5, 5.4], ses: 0.7, surucu: [0.6, 1.72, 1.7], yolcu: [-0.6, 1.72, 1.7], arka: SIRA(16, 0.96, 2.06, 0, -1.22), dorsede: true, kapali: true, perno: -2.6 },
  kamyon: { ad: 'ASKERÎ KAMYON', volkAd: 'ASKERÎ KAMYON', tur: 'teker', g: 2.5, d: 6.7, h: 2.9, can: 460, hiz: 21, geri: 6, ivme: 4.2, don: 0.58, ding: 3.9, tirman: 0.55, kap: 8, zirh: 0.3, goz: KOKPITLER.kamyon.E, yari: 1.25, daire: [-2.1, 0, 2.1], kamera: [10, 4], ses: 0.85, surucu: [0.5, 1.32, 1.42], yolcu: [-0.5, 1.32, 1.42], arka: SIRA(8, 0.88, 1.64, 0.3, -0.95), kapali: true },
  cip: { ad: 'ARAZİ CİPİ', volkAd: 'KEŞİF CİPİ', tur: 'teker', g: 1.7, d: 3.4, h: 1.95, can: 280, hiz: 26, geri: 8, ivme: 7.5, don: 0.62, ding: 2.2, tirman: 0.62, kap: 3, zirh: 0.12, goz: KOKPITLER.cip.E, yari: 0.92, daire: [-0.85, 0.85], kamera: [6.4, 2.7], ses: 1.25, surucu: [0.33, 1.03, -0.2], yolcu: [-0.33, 1.03, -0.2], arka: null, kapali: true },
  araba: { ad: 'SİVİL ARABA', volkAd: 'SİVİL ARABA', tur: 'teker', g: 1.66, d: 4.1, h: 1.45, can: 200, hiz: 30, geri: 9, ivme: 8.5, don: 0.6, ding: 2.6, tirman: 0.45, kap: 3, zirh: 0.12, goz: KOKPITLER.araba.E, yari: 0.9, daire: [-1.15, 0, 1.15], kamera: [6.6, 2.5], ses: 1.5, surucu: [0.36, 0.62, 0.0], yolcu: [-0.36, 0.62, 0.0], arka: null, kapali: true },
  kamyonet: { ad: 'KAMYONET', volkAd: 'KAMYONET', tur: 'teker', g: 1.72, d: 4.5, h: 1.85, can: 260, hiz: 25, geri: 8, ivme: 6.5, don: 0.6, ding: 2.8, tirman: 0.52, kap: 4, zirh: 0.15, goz: KOKPITLER.kamyonet.E, yari: 0.95, daire: [-1.35, 0, 1.35], kamera: [7.2, 3], ses: 1.15, surucu: [0.38, 0.92, 0.72], yolcu: [-0.38, 0.92, 0.72], arka: [[-0.42, 1.12, -0.5], [0.42, 1.12, -0.5], [-0.42, 1.12, -1.4], [0.42, 1.12, -1.4]] },
  minibus: { ad: 'MİNİBÜS', volkAd: 'MİNİBÜS', tur: 'teker', g: 1.85, d: 4.7, h: 2.2, can: 280, hiz: 24, geri: 8, ivme: 5.6, don: 0.58, ding: 3.0, tirman: 0.45, kap: 9, zirh: 0.15, goz: KOKPITLER.minibus.E, yari: 1.0, daire: [-1.4, 0, 1.4], kamera: [7.8, 3.3], ses: 1.1, surucu: [0.48, 1.0, 1.1], yolcu: [-0.48, 1.0, 1.1], arka: null, kapali: true },
  traktor: { ad: 'TRAKTÖR', volkAd: 'TRAKTÖR', tur: 'teker', g: 1.8, d: 3.4, h: 2.2, can: 240, hiz: 9.5, geri: 4, ivme: 3.4, don: 0.72, ding: 1.8, tirman: 0.75, kap: 1, zirh: 0.2, goz: [0, 2.12, -0.62], yari: 0.95, daire: [-0.7, 0.8], kamera: [6.4, 2.8], ses: 0.75, surucu: [0, 1.36, -0.55], yolcu: [-0.55, 1.5, -0.6], arka: [[0.55, 1.5, -0.6]] },
  ...FUZE_ARACLARI
};

/* Baskında yola çıkan tank o karede yontulmaz: birkaçı yükleme
   ekranında ya da hat sakinken önceden kurulup burada bekler. */
const STOK = new Map(), STOK_SAYI = { kalkan: 3, kamyon: 2, cip: 2 };
export function aracKur(tip, o = {}) { const L = o.volk && !o.plaka && !o.yuk ? STOK.get(tip) : null; return L?.length ? L.pop() : aracYont(tip, o); }
/** Eksik olan bir modeli kurar. @returns {boolean} iş yapıldı mı */
export function aracStokla() { for (const [tip, n] of Object.entries(STOK_SAYI)) { const L = STOK.get(tip) ?? STOK.set(tip, []).get(tip); if (L.length < n) { L.push(aracYont(tip, { volk: true, no: String(40 + ((Math.random() * 50) | 0)) })); return true; } } return false; }

/** @returns {{kok, govde, kule, namlu, dorse, tekerler, palet, kokpit, T}} */
function aracYont(tip, { volk = false, no = '07', renk = null, plaka = null, yuk = null } = {}) {
  const T = ARACLAR[tip], R = volk ? RENK.volk : RENK.biz, kok = new THREE.Group(), sal = new THREE.Group(); kok.name = 'arac'; kok.add(sal); const cik = { tip, T, kok, sal, tekerler: [], volk }; let L = A.TEKER.liste = [];
  try {
    if (tip === 'kalkan') {
      cik.govde = parca((K) => tankGovde(K, R, volk, no), 'arac-govde'); cik.kule = parca((K) => tankKule(K, R, volk, no), 'arac-kule'); cik.kule.position.set(0, 1.42, 0.25); cik.namlu = parca((K) => tankNamlu(K, R), 'arac-namlu'); cik.namlu.position.set(0, 0.42, 1.28); cik.kule.add(cik.namlu); cik.agiz = new THREE.Vector3(0, 0, 5.3); sal.add(cik.govde, cik.kule);
      const bk = parca((K) => { K.kutu(PALET.g, 0.07, 0.125, 0, 0, 0, 'saten', 0x2b2c2a); K.kutu(PALET.g * 0.36, 0.05, 0.07, 0, -0.05, 0, 'metal', 0x4a4b47); for (const s of [-1, 1]) K.kutu(0.09, 0.09, 0.05, s * PALET.g * 0.3, 0.05, 0, 'metal', 0x4a4b47); }, 'bakla', false).children[0], mk = parca((K) => { K.silindir(0.31, 0.31, 0.42, 0, 0, 0, 'duz', KA, { rz: PI / 2, s: 18 }); K.silindir(0.23, 0.23, 0.45, 0, 0, 0, 'saten', R.a, { rz: PI / 2, s: 16 }); K.silindir(0.08, 0.08, 0.5, 0, 0, 0, 'metal', R.d, { rz: PI / 2, s: 10 }); for (let i = 0; i < 6; i++) K.kutu(0.46, 0.05, 0.05, 0, Math.sin(i * PI / 3) * 0.16, Math.cos(i * PI / 3) * 0.16, 'metal', R.d); }, 'makara', false).children[0];
      const n = Math.round(paletYolu.uzun / 0.15); cik.palet = { n, bakla: new THREE.InstancedMesh(bk.geometry, bk.material, n * 2), makara: new THREE.InstancedMesh(mk.geometry, mk.material, 18), s: [0, 0], son: [9, 9] }; for (const m of [cik.palet.bakla, cik.palet.makara]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.raycast = () => {}; sal.add(m); }
      sal.traverse((q) => { if (q.isInstancedMesh) q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 4); }); cik.palet.bakla.frustumCulled = cik.palet.makara.frustumCulled = true; paletCiz(cik, true);
    } else {
      const ciz = { tir: (K) => cekici(K, R, no), kamyon: (K) => A.askeriKamyon(K, (volk ? 'VK ' : 'ORD ') + no, true), cip: (K) => A.cip(K, no), araba: (K) => A.binek(K, renk ?? 0x2f4a6a, plaka ?? (volk ? 'VK ' : '63 K ') + no), kamyonet: (K) => A.kamyonet(K, renk ?? 0x3f6a7a, yuk ?? 'bos', plaka ?? '63 KT ' + no), minibus: (K) => A.minibus(K, renk ?? 0xe8e4d6, yuk ?? 0x2f6a9a, plaka ?? '63 M ' + no), traktor: (K) => A.traktor(K, renk ?? 0xb0342a) }[tip] ?? ((K) => { K.it(0, 0, T.kabinZ); agirKabin(K, R, no); K.cek(); T.sasi(K, R, A.teker); }); cik.govde = parca(ciz, 'arac-govde'); sal.add(cik.govde);
      if (volk && !T.fuze && tip !== 'tir') cik.govde.traverse((m) => { if (m.isMesh && m.geometry.attributes.color && tip !== 'araba') { const c = m.geometry.attributes.color; for (let i = 0; i < c.count; i++) { const r = c.getX(i), g = c.getY(i), b = c.getZ(i); if (g > r && g > b * 1.15) c.setXYZ(i, b * 1.25, g * 0.95, r * 1.25); } } });
      tekerKur(cik, L, sal); if (tip === 'tir') { L = A.TEKER.liste = []; cik.dorse = new THREE.Group(); cik.dorse.name = 'arac-dorse'; const g = parca((K) => dorse(K, R, no), 'arac-govde'); cik.dorse.add(g); tekerKur(cik, L, cik.dorse, true); kok.add(cik.dorse); }
      if (tip === 'cip') { cik.kule = parca((K) => cipSilah(K, R), 'arac-kule'); cik.kule.position.set(0, 1.92, -0.35); cik.namlu = parca((K) => cipNamlu(K, R), 'arac-namlu'); cik.namlu.position.set(0, 0.42, 0); cik.kule.add(cik.namlu); cik.agiz = new THREE.Vector3(0, 0.05, 1.4); sal.add(cik.kule); }
      const kk = kokpitKur(tip, tip === 'kamyonet' ? renk ?? 0x3f6a7a : tip === 'araba' ? renk ?? 0x2f4a6a : R.a); if (kk) { cik.kokpit = kk.kokpit; cik.ic = kk; sal.add(kk.kokpit); }
      if (T.fuze) fuzeAraciKur(cik, R, parca);
    }
  } finally { A.TEKER.liste = null; }
  return cik;
}
function tekerKur(cik, L, ust, dorse = false) {
  const on = L.length ? Math.max(...L.map((t) => t.z)) : 0, G = new Map();
  for (const t of L) { const k = t.r + '|' + t.g; let g = G.get(k); if (!g) { A.TEKER.liste = null; g = parca((K) => A.teker(K, 0, 0, 0, t.r, t.g, t.jant, t.arazi), 'teker'); G.set(k, g); } const n = new THREE.Group(); n.position.set(t.x, t.y, t.z); const m = g.children.length === 1 ? new THREE.Mesh(g.children[0].geometry, g.children[0].material) : g.clone(); m.castShadow = true; m.receiveShadow = true; n.add(m); ust.add(n); cik.tekerler.push({ n, m, r: t.r, y: t.y, z: t.z, x: t.x, yon: !dorse && t.z > on - 1.6 && t.z > 0 && (cik.tip === 'tir' || cik.T.fuze || t.z === on) }); }
}
const M4 = new THREE.Matrix4(), QX = new THREE.Quaternion(), EX = new THREE.Vector3(1, 0, 0), BIR = new THREE.Vector3(1, 1, 1), KN = new THREE.Vector3();
/** Palet baklalarını ve makaraları yol kadar ilerletir. */
export function paletCiz(a, zorla = false) {
  const p = a.palet; if (!p) return; for (let s = 0; s < 2; s++) { if (!zorla && Math.abs(p.s[s] - p.son[s]) < 0.004) continue; p.son[s] = p.s[s]; const x = s ? PALET.x : -PALET.x, b = s * p.n; for (let i = 0; i < p.n; i++) { const [z, y, e] = paletYolu.al(i / p.n - p.s[s] / paletYolu.uzun); M4.compose(KN.set(x, y, z), QX.setFromAxisAngle(EX, -e), BIR); p.bakla.setMatrixAt(b + i, M4); } p.bakla.instanceMatrix.needsUpdate = true;
    const w = p.s[s] / 0.31; QX.setFromAxisAngle(EX, w); for (let i = 0; i < 7; i++) { M4.compose(KN.set(x, 0.4, PALET.makara[i]), QX, BIR); p.makara.setMatrixAt(s * 9 + i, M4); } for (const [i, z] of [[7, 2.9], [8, -2.9]]) { M4.compose(KN.set(x, 0.68, z), QX, BIR); p.makara.setMatrixAt(s * 9 + i, M4); } p.makara.instanceMatrix.needsUpdate = true; }
}

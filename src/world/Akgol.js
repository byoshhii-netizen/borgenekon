/* ============================================================
   Akgol.js — AKGÖL OVASI

   Kasraq'ın güneyi, bizim batımız: üç ülkenin de el sürmediği
   tarafsız ova. Ortasında Akgöl, ona inen dere, iki göç etmiş köy,
   tarlalar, korular, tozlu yollar, dalyan ve kayıklar. Yürüyerek
   girilmez; havadan, dürbünden ve haritadan görünür.
   ============================================================ */
import * as THREE from 'three';
import { donatim, donatimBitir } from './Mimar.js';
import { yolSerit } from './Cevre.js';
import { agacOrnekle } from './Bitki.js';
import { AKGOL, akgolDere } from './Terrain.js';
import { suEkle, suSerit } from './SuYuzeyi.js';

const PI = Math.PI, zar = (t) => { let s = (t * 7919 + 13) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const DUVAR = [0xd6c7a6, 0xc7b48d, 0xe0d6bf, 0xbfa780, 0xcfc3ac], KIREMIT = [0x9a4a32, 0x8a4230, 0xa35a3a, 0x7a3c2c];
/** Düz çokgen, iki yüzü de görünür. */
function yuzey(K, mal, renk, P) { const V = []; for (const L of [P, [...P].reverse()]) for (let i = 1; i + 1 < L.length; i++) V.push(...L[0], ...L[i], ...L[i + 1]); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.computeVertexNormals(); K.ekle(q, mal, renk); }
/** Uzaktan bakılan ev: duvar, saçak, kiremit, baca, pencere, kapı, avlu duvarı. */
export function uzakEv(K, b, r, { g = 7 + r() * 4, d = 6 + r() * 2.5, h = r() < 0.35 ? 5.6 : 3.1, dam = r() < 0.22 } = {}) {
  const w = DUVAR[(r() * 5) | 0], c = KIREMIT[(r() * 4) | 0]; K.kutu(g, h + 1.4, d, 0, h / 2 - 0.7, 0, r() < 0.3 ? 'tas' : 'siva', w); K.kutu(g + 0.06, 0.5, d + 0.06, 0, 0.1, 0, 'tas', 0x8b8375);
  if (dam) { K.kutu(g + 0.5, 0.26, d + 0.5, 0, h + 0.12, 0, 'siva', 0xa8946a); for (let i = 0; i < 6; i++) K.cubuk([-g / 2 + 0.6 + i * (g - 1.2) / 5, h - 0.1, -d / 2 - 0.4], [-g / 2 + 0.6 + i * (g - 1.2) / 5, h - 0.1, d / 2 + 0.4], 0.07, 'ahsap', 0x5f4a32, { s: 5 }); }
  else { const y = 1.5 + d * 0.12, G = g / 2 + 0.45, D = d / 2 + 0.45, e = 0.25, X = g / 2; yuzey(K, 'kiremit', c, [[-G, h - e, D], [G, h - e, D], [G, h + y, 0], [-G, h + y, 0]]); yuzey(K, 'kiremit', c, [[G, h - e, -D], [-G, h - e, -D], [-G, h + y, 0], [G, h + y, 0]]); for (const s of [-1, 1]) yuzey(K, 'siva', w, [[s * X, h - 0.1, s * d / 2], [s * X, h - 0.1, -s * d / 2], [s * X, h + y - 0.1, 0]]); K.kutu(0.6, 1.3, 0.6, g * 0.26, h + y * 0.72, d * 0.14, 'tugla', 0x9a6a50); }
  for (let k = 0; k * 2.6 + 1.6 < h; k++) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = (i - 1) * g * 0.3; if (!k && s > 0 && i === 1) { K.kutu(1.0, 2.1, 0.08, x, 1.05, s * d / 2 + 0.03, 'ahsap', 0x5a4028); continue; } K.kutu(1.06, 1.2, 0.06, x, 1.6 + k * 2.6, s * (d / 2 + 0.02), 'saten', 0xe3dccb); K.kutu(0.84, 1.0, 0.08, x, 1.6 + k * 2.6, s * (d / 2 + 0.03), 'parlak', 0x1c262b); }
  if (r() < 0.6) { const G = g + 7, D = d + 8; for (const [x, z, a, c1] of [[0, D / 2, G, 0.4], [0, -D / 2, G, 0.4], [G / 2, 0, 0.4, D], [-G / 2, 0, 0.4, D]]) K.kutu(a, 1.5, c1, x, 0.1, z, 'tas', 0x9a917f); }
  if (r() < 0.4) { K.kutu(4.2, 2.6, 3.4, g / 2 + 3.4, 1.0, -1, 'ahsap', 0x6d573c); K.kutu(4.6, 0.12, 3.9, g / 2 + 3.4, 2.4, -1, 'sac', 0x8a5a3a, { rx: 0.12 }); } if (r() < 0.5) for (let i = 0; i < 4; i++) K.silindir(0.7, 0.7, 1.2, -g / 2 - 2.4 - (i % 2) * 1.5, 0.7, -2 + (i / 2 | 0) * 1.4, 'duz', 0xb89a55, { rx: PI / 2, s: 12 });
}

/** Araziye giydirilen ekin tarlası: iki tonlu, sıra sıra. */
function tarla(S, x, z, g, d, aci, a, b, sira = 1.4) {
  const A = S.arazi, nx = Math.max(3, Math.round(g / 7)), n = Math.round(d / sira); donatim(S, x, z, (q, K) => {
    for (const [renk, tek, dy] of [[a, 0, 0.05], [b, 1, 0.16]]) { const V = [], I = []; for (let j = tek; j < n; j += tek ? 1 : n) { const z0 = tek ? -d / 2 + j * sira : -d / 2, z1 = tek ? z0 + sira * 0.52 : d / 2, m = tek ? 1 : Math.round(d / 7); for (let k = 0; k <= m; k++) for (let i = 0; i <= nx; i++) { const X = -g / 2 + g * i / nx, Z = z0 + (z1 - z0) * k / m; V.push(X, q.arazi(X, Z) + dy, Z); if (k < m && i < nx) { const o = V.length / 3 - 1; I.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2); } } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); G.setIndex(I); G.computeVertexNormals(); K.ekle(G, 'duz', renk); }
  }, { aci, ad: 'tarla' }); void A;
}

export class Akgol {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'akgol'; this.karo = 150; this.akgol = true; for (const k of ['carpisanlar', 'siperler', 'icZeminler', 'etkilesimler', 'kapilar', 'yolAlanlari', 'isikListesi', 'yetkiliYerleri', 'oturaklar', 'tesisler']) this[k] = []; this.agaclar = []; const r = zar(51), H = (x, z) => arazi.yukseklik(x, z), G = AKGOL;
    suEkle(this, { x: G.x, z: G.z, y: G.y, rx: G.rx * 1.06, rz: G.rz * 1.06, tur: 'gol', s: 72 }); const P = []; for (let i = 0; i <= 40; i++) P.push(akgolDere(i / 40)); suSerit(this, P, 5.5, G.y);
    const suda = (x, z, p = 6) => ((x - G.x) / (G.rx + p)) ** 2 + ((z - G.z) / (G.rz + p)) ** 2 < 1 || P.some(([a, b]) => Math.hypot(x - a, z - b) < 7 + p * 0.5);
    /* yollar */ const Y = [[[-1504, 420], [-1420, 408], [-1362, 420], [-1260, 404], [-1140, 410], [-1060, 372], [-1020, 280], [-1024, 170], [-1090, 110], [-1210, 96], [-1320, 120], [-1432, 70]], [[-1362, 420], [-1372, 330], [-1410, 250], [-1432, 170], [-1432, 70]], [[-1060, 372], [-1012, 440], [-1020, 512]], [[-1260, 404], [-1270, 470], [-1240, 520]]]; for (const y of Y) yolSerit(this, yuvarla(y), 5, { renk: 0xa08a62, cizgi: false, mal: 'duz', dy: 0.06 }); const yolda = (x, z, p) => this.yolAlanlari.some((o) => { const a = x - o.x, c = z - o.z; return Math.abs(a * o.c - c * o.s) < o.yarimG + p && Math.abs(a * o.s + c * o.c) < o.yarimD + p; });
    /* köyler */ const dolu = [], bos = (x, z, R) => !dolu.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + R); this.koyler = [{ ad: 'Suluova', x: -1362, z: 440, n: 24 }, { ad: 'Akçakavak', x: -1050, z: 200, n: 18 }, { ad: 'Dereköy', x: -1420, z: 120, n: 12 }];
    for (const k of this.koyler) { let n = 0; for (let t = 0; t < 900 && n < k.n; t++) { const a = r() * 6.283, u = 12 + r() ** 0.7 * (34 + k.n * 1.5), x = k.x + Math.cos(a) * u, z = k.z + Math.sin(a) * u * 0.8; if (suda(x, z, 14) || yolda(x, z, 8.5) || !bos(x, z, 10.5) || arazi.egim(x, z) > 0.10 || x > -960 || z > 520) continue; dolu.push([x, z, 9.5]); n++; donatim(this, x, z, (b, K) => uzakEv(K, b, r), { aci: ((r() * 4) | 0) * PI / 2 + (r() - 0.5) * 0.5, ad: 'uzakev' }); }
      /* camisi */ const [x, z] = [k.x + 6, k.z - 10]; if (!suda(x, z, 14)) { dolu.push([x, z, 12]); donatim(this, x, z, (b, K) => { K.kutu(10, 6.4, 10, 0, 2.2, 0, 'tas', 0xc9bda2); K.torna([[0.001, 3.6], [1.9, 3.1], [3.3, 1.9], [4.0, 0.2], [4.1, 0]], 0, 5.4, 0, 'saten', 0x6d8088, { s: 24 }); K.silindir(1.0, 1.1, 3, 6.4, 1, 3.8, 'tas', 0xc2b698, { s: 14 }); K.silindir(0.62, 0.72, 13, 6.4, 8.6, 3.8, 'tas', 0xd2c7ad, { s: 14 }); K.silindir(1.0, 0.8, 0.5, 6.4, 12.4, 3.8, 'tas', 0xc2b698, { s: 14 }); K.torna([[0.001, 3.6], [0.66, 0.3], [0.7, 0]], 6.4, 15.1, 3.8, 'saten', 0x5d7078, { s: 14 }); for (const s of [-1, 1]) for (const q of [-1, 0, 1]) K.kutu(0.9, 1.8, 0.1, q * 2.9, 2.6, s * 5.0, 'parlak', 0x24343a); }, { ad: 'uzakcami' }); } }
    /* tarlalar */ const T = [[0xb59a52, 0xd0b468], [0x6a7a3a, 0x4c6430], [0x7a5a3a, 0x5d4430], [0x9aa050, 0x7c8a3e], [0xa88b4a, 0x8c7038]]; let nT = 0; for (let t = 0; t < 1600 && nT < 46; t++) { const x = -1515 + r() * 550, z = 40 + r() * 480, g = 26 + r() * 30, d = 18 + r() * 24, R = Math.hypot(g, d) / 2; if (suda(x, z, R + 3) || yolda(x, z, R * 0.86) || !bos(x, z, R) || arazi.egim(x, z) > 0.05 || H(x, z) > 9 || Math.abs(H(x + g / 2, z) - H(x - g / 2, z)) > 3.2) continue; dolu.push([x, z, R * 0.86]); nT++; const q = T[(r() * 5) | 0]; tarla(this, x, z, g, d, r() * PI, q[0], q[1], 1.5 + r()); }
    /* dalyan ve kayıklar */ donatim(this, G.x + G.rx * 0.93, G.z - 8, (b, K) => { const y = G.y - b.y0; for (let i = 0; i < 9; i++) { K.kutu(1.1, 0.07, 1.9, -i * 1.15, y + 0.55, 0, 'ahsap', 0x7a6243); for (const s of [-1, 1]) K.cubuk([-i * 1.15, y - 2, s * 0.8], [-i * 1.15, y + 0.6, s * 0.8], 0.08, 'ahsap', 0x5a4630, { s: 6 }); } for (const [x, z, a, c] of [[-7, 3, 0.3, 0x3a6a8a], [-11, -2.6, 1.2, 0xa8472e], [-16, 9, 2.2, 0x4a7a4a]]) { K.it(x, y + 0.02, z, a); K.loft([[-2.1, 0.12, 0.20, 0.20, 0.10, 2.2], [-1.3, 0.1, 0.32, 0.52, 0.24, 2.4], [0, 0.08, 0.32, 0.64, 0.28, 2.6], [1.3, 0.12, 0.34, 0.50, 0.24, 2.4], [2.2, 0.26, 0.40, 0.06, 0.05, 2]].map((q) => q), 'boya', c); K.kutu(0.24, 0.04, 1.1, -0.4, 0.42, 0, 'ahsap', 0x8a6a42); K.kutu(0.24, 0.04, 1.0, 0.7, 0.42, 0, 'ahsap', 0x8a6a42); K.cek(); } }, { ad: 'dalyan', y: G.y });
    /* yel değirmeni sırası, su kulesi */ for (const [x, z] of [[-1180, 500], [-1150, 512], [-1120, 504]]) if (!suda(x, z)) donatim(this, x, z, (b, K) => { K.torna([[3.2, -1], [3.0, 0], [2.2, 7.5], [0.001, 10.2]], 0, 0, 0, 'tas', 0xd9cfb8, { s: 20 }); K.it(0, 7.6, 2.5, 0, 0, r() * 1.5); for (let i = 0; i < 4; i++) { K.it(0, 0, 0, 0, 0, i * PI / 2); K.cubuk([0, 0, 0], [0, 5.4, 0], 0.07, 'ahsap', 0x5a4630); K.kutu(1.1, 4.2, 0.04, 0.55, 3.2, 0, 'kumas', 0xcfc3a4); K.cek(); } K.cek(); K.kutu(1, 2.1, 0.1, 0, 1, 2.95, 'ahsap', 0x5a4028); }, { ad: 'degirmen' });
    donatimBitir(this, { ad: 'akgol-donatim', gorus: 40 });
    /* korular */ for (let q = 0; q < 34; q++) { const cx = -1525 + r() * 570, cz = 14 + r() * 520, R = 16 + r() * 34, tur = [0, 3, 3, 1, 2][(r() * 5) | 0], n = 10 + R * 0.7; for (let i = 0; i < n; i++) { const a = r() * 6.283, u = Math.sqrt(r()) * R, x = cx + Math.cos(a) * u, z = cz + Math.sin(a) * u; if (x < -1542 || x > -938 || z < 6 || z > 552 || suda(x, z, 3) || yolda(x, z, 3) || !bos(x, z, 3) || arazi.egim(x, z) > 0.32) continue; this.agaclar.push({ x, y: H(x, z) - 0.1, z, o: 0.8 + r() * 0.8, tur: r() < 0.8 ? tur : 0, don: r() * 6.28 }); } }
    /* dere ve göl kıyısında kavak, söğüt */ for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283 + r() * 0.05, x = G.x + Math.cos(a) * (G.rx + 7 + r() * 9), z = G.z + Math.sin(a) * (G.rz + 7 + r() * 9); if (r() < 0.6 && !yolda(x, z, 3) && bos(x, z, 3) && !P.some(([p, q]) => Math.hypot(x - p, z - q) < 9)) this.agaclar.push({ x, y: H(x, z) - 0.1, z, o: 0.8 + r() * 0.6, tur: r() < 0.5 ? 1 : 0, don: r() * 6 }); }
    for (const [ex, ez] of P) for (const s of [-1, 1]) if (r() < 0.6) { const x = ex + s * (9 + r() * 5), z = ez + s * (6 + r() * 5); if (!suda(x, z, 1) && !yolda(x, z, 3) && bos(x, z, 3)) this.agaclar.push({ x, y: H(x, z) - 0.1, z, o: 0.7 + r() * 0.6, tur: 1, don: r() * 6 }); }
    agacOrnekle(this.nesne, this.agaclar);
  }
  etkilesimBul() { return null; }
}
function yuvarla(P) { const L = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1]; for (const t of [0.72, 0.9]) L.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); for (const t of [0.10, 0.28]) L.push([b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t]); } L.push(P.at(-1)); return L; }

/* ============================================================
   DuvarDibi.js — BOŞ DURAN DUVAR DİPLERİ

   Gerçek bir üste hiçbir duvarın dibi boş değildir: kum torbası,
   sandık, kablo makarası, sökülmüş lastik, moloz, karton birikir.
   Bütün yapıların köşeleri ve duvar ortaları gezilir, kapıdan,
   yoldan ve engelden uzak olanlara yerine göre bir küme konur.
   Asker tarafında torba ve sandık, kasabada kasa ve koli çoktur.

   56 metrelik karolara toplanır; karo başına bir iki ağ, uzakta
   hiç çizilmez.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { ayarlar } from '../core/Settings.js';
import { KATMAN, yapiMalzemeleri } from './YapiMalzeme.js';
import { yapiKaydi, icMekanlar } from './Mimar.js';
import { kapiKaydi } from './Kapilar.js';
import { kumTorbasi } from './Esya.js';

const PI = Math.PI, KARO = 56;

/* ---------------- parçalar: x duvar boyunca, z duvardan dışarı ---------------- */
const moloz = (K, r, n, yx = 1.1, yz = 0.7) => { for (let i = 0; i < n; i++) { const w = 0.09 + r() ** 1.6 * 0.34; K.kutu(w * 1.3, w * 0.7, w, (r() - 0.5) * 2 * yx, w * 0.33, 0.1 + r() * yz, r() < 0.4 ? 'tugla' : 'beton', r() < 0.4 ? 0x94604a : [0xa59d8d, 0x8f8778, 0xb3aa98][(r() * 3) | 0], { ry: r() * 6, rx: (r() - 0.5) * 0.6, rz: (r() - 0.5) * 0.6 }); } };
const sandik = (K, r, x, y, z, ry, g = 0.8, renk = 0x5d6342) => { K.it(x, y, z, ry); K.kutu(g, 0.32, 0.4, 0, 0.16, 0, 'tahta', renk); for (const s of [-1, 1]) K.kutu(0.05, 0.34, 0.42, s * (g / 2 - 0.09), 0.17, 0, 'ahsap', 0x474c32); K.kutu(0.07, 0.05, 0.02, 0, 0.24, 0.205, 'metal', 0x2f322e); K.cek(); };
const kasa = (K, x, y, z, ry, renk = 0x8f6f48) => { K.it(x, y, z, ry); for (const q of [0.05, 0.15, 0.25]) { for (const s of [-1, 1]) { K.kutu(0.52, 0.075, 0.014, 0, q, s * 0.17, 'ahsap', renk); K.kutu(0.014, 0.075, 0.34, s * 0.26, q, 0, 'ahsap', renk); } } K.kutu(0.5, 0.014, 0.33, 0, 0.012, 0, 'ahsap', 0x75593a); K.cek(); };
const koli = (K, x, y, z, g, h, d, ry, renk = 0xa98558) => { K.kutu(g, h, d, x, y + h / 2, z, 'kumas', renk, { ry }); K.kutu(g + 0.004, 0.004, 0.06, x, y + h + 0.001, z, 'saten', 0xc9b083, { ry }); };
const lastik = (K, x, y, z, rx = PI / 2, ry = 0) => { K.simit(0.29, 0.105, x, y, z, 'duz', 0x232322, { rx, ry, s: 18, k: 8 }); };
const varil = (K, x, z, renk) => { K.silindir(0.285, 0.285, 0.86, x, 0.43, z, 'metal', renk, { s: 18 }); for (const y of [0.29, 0.58]) K.simit(0.287, 0.012, x, y, z, 'metal', renk, { rx: PI / 2, s: 18, k: 5 }); K.silindir(0.25, 0.25, 0.012, x, 0.862, z, 'metal', 0x3a3d38, { s: 18 }); };
const palet = (K, x, y, z, ry, rx = 0) => { K.it(x, y, z, ry, rx); for (let i = 0; i < 5; i++) K.kutu(1.1, 0.02, 0.12, 0, 0.12, -0.4 + i * 0.2, 'ahsap', 0x8a7252); for (const q of [-0.48, 0, 0.48]) K.kutu(0.09, 0.09, 0.92, q, 0.06, 0, 'ahsap', 0x77613f); K.cek(); };
const makara = (K, x, z, ry, renk = 0x24262a) => { K.it(x, 0.36, z, ry); for (const s of [-1, 1]) K.silindir(0.36, 0.36, 0.035, 0, 0, s * 0.2, 'ahsap', 0x8a6f4b, { rx: PI / 2, s: 22 }); K.silindir(0.24, 0.24, 0.36, 0, 0, 0, 'saten', renk, { rx: PI / 2, s: 20 }); for (let i = 0; i < 6; i++) K.simit(0.243, 0.014, 0, 0, -0.15 + i * 0.06, 'saten', renk, { s: 20, k: 5 }); K.cek(); };
const kangal = (K, x, z, R = 0.26, renk = 0x202226) => { for (let i = 0; i < 4; i++) K.simit(R - (i % 2) * 0.02, 0.013, x + (i % 2) * 0.014, 0.014 + i * 0.022, z, 'saten', renk, { rx: PI / 2 + (i % 2) * 0.04, s: 22, k: 5 }); };
const bidon = (K, x, z, ry, renk = 0x4c5238) => { K.it(x, 0, z, ry); K.kutu(0.34, 0.44, 0.16, 0, 0.22, 0, 'saten', renk); K.kutu(0.19, 0.045, 0.035, -0.02, 0.475, 0, 'saten', renk); K.silindir(0.03, 0.03, 0.06, 0.12, 0.46, 0, 'metal', 0x2f322e, { s: 10 }); K.cek(); };
const kalas = (K, r, n) => { for (let i = 0; i < n; i++) K.kutu(1.7 + r() * 0.7, 0.045, 0.16, (r() - 0.5) * 0.2, 0.03 + (i >> 1) * 0.047, 0.16 + (i % 2) * 0.18, 'ahsap', [0x8a7252, 0x7a6243, 0x96805f][i % 3], { ry: (r() - 0.5) * 0.08 }); };
const cop = (K, r, n) => { if (n > 4) { koli(K, 0.5 - r(), 0, 0.42, 0.46, 0.3, 0.36, r() * 6); K.kutu(0.6, 0.012, 0.42, r() - 0.5, 0.03, 0.75, 'kumas', 0xb08e62, { ry: r() * 6, rz: 0.05 }); } for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 2.2, z = 0.15 + r() * 0.9, t = r(); if (t < 0.4) K.kutu(0.2, 0.006, 0.27, x, 0.026, z, 'kumas', [0xe3dcc9, 0xcfc7b2, 0xd8d2c4][i % 3], { ry: r() * 6 }); else if (t < 0.7) K.silindir(0.036, 0.036, 0.12, x, 0.05, z, 'metal', [0x9c2f26, 0x8d918e, 0x3f6a8a][i % 3], { rz: PI / 2, ry: r() * 6, s: 10 }); else K.kutu(0.24, 0.1, 0.18, x, 0.06, z, 'kumas', 0xa98558, { ry: r() * 6 }); } };
const torba = (K, x, z, renk = 0x23262a) => { K.kure(0.27, x, 0.2, z, 'saten', renk, { o: [1, 0.82, 0.94], s: 12 }); K.kure(0.07, x + 0.02, 0.45, z, 'saten', renk, { s: 8 }); };

/** [ağırlık, yarım en, engel yüksekliği, çizim] */
const ASKER = [
  [3, 1.2, 0.5, (K, r) => { kumTorbasi(K, 0, 0, 0.24, 0, 4, 3, 0xa8946c); cop(K, r, 3); }], [2, 1.25, 0.66, (K, r) => { kumTorbasi(K, -0.1, 0, 0.24, 0, 4, 2); sandik(K, r, 1.0, 0, 0.9, 0.4); }],
  [3, 0.95, 0.66, (K, r) => { sandik(K, r, -0.42, 0, 0.3, 0.04); sandik(K, r, 0.46, 0, 0.32, -0.08); sandik(K, r, -0.02, 0.33, 0.3, 0.12, 0.8, 0x6a6f4c); }], [2, 0.8, 0.7, (K, r) => { makara(K, -0.3, 0.42, 0.15); kangal(K, 0.55, 0.45); cop(K, r, 2); }],
  [2, 0.9, 0.9, (K, r) => { varil(K, -0.45, 0.36, 0x55603f); varil(K, 0.17, 0.42, 0x4a4f45); bidon(K, 0.72, 0.36, 0.2); }], [2, 0.7, 0.6, (K) => { for (let i = 0; i < 3; i++) lastik(K, -0.2 + (i % 2) * 0.03, 0.106 + i * 0.205, 0.44); lastik(K, 0.52, 0.36, 0.2, 0.26, 0.1); }],
  [3, 1.1, 0, (K, r) => { moloz(K, r, 22, 1.3, 1.0); }], [2, 1.1, 0, (K, r) => { kalas(K, r, 5); moloz(K, r, 5); }], [2, 0.8, 0, (K, r) => { bidon(K, -0.35, 0.3, 0.1); bidon(K, 0.05, 0.28, -0.15); bidon(K, 0.42, 0.34, 0.5, 0x7a2f24); cop(K, r, 3); }],
  [2, 1.0, 0.9, (K, r) => { palet(K, 0, 0, 0.55, 0.03); for (let i = 0; i < 5; i++) K.kutu(0.5, 0.13, 0.34, (i % 2) * 0.52 - 0.26, 0.2 + (i >> 1) * 0.13, 0.55 + (r() - 0.5) * 0.05, 'kumas', 0xb9b4a4, { ry: (r() - 0.5) * 0.15 }); }]
];
const SIVIL = [
  [3, 0.9, 0.62, (K, r) => { kasa(K, -0.36, 0, 0.26, 0.05); kasa(K, -0.34, 0.31, 0.27, -0.06); kasa(K, 0.32, 0, 0.3, 0.2, 0x9a7a50); cop(K, r, 2); }], [3, 0.8, 0.5, (K, r) => { koli(K, -0.3, 0, 0.3, 0.5, 0.36, 0.38, 0.1); koli(K, 0.28, 0, 0.28, 0.42, 0.26, 0.34, -0.2); koli(K, -0.26, 0.37, 0.3, 0.36, 0.22, 0.3, 0.4, 0xb8935f); cop(K, r, 3); }],
  [2, 0.7, 0.4, (K, r) => { torba(K, -0.3, 0.32); torba(K, 0.24, 0.36, 0x2d3a33); cop(K, r, 5); }], [2, 1.1, 0, (K, r) => { moloz(K, r, 20, 1.3, 0.9); }], [2, 1.1, 0, (K, r) => { kalas(K, r, 4); }], [1, 0.6, 0.4, (K) => { for (let i = 0; i < 2; i++) lastik(K, 0, 0.106 + i * 0.205, 0.44); }],
  [2, 0.8, 0.5, (K, r) => { for (let i = 0; i < 26; i++) K.kutu(0.23, 0.072, 0.11, -0.5 + (i % 5) * 0.25 + ((i / 5) | 0) % 2 * 0.05, 0.036 + ((i / 5) | 0) * 0.074, 0.18 + (r() - 0.5) * 0.02, 'tugla', [0x9a5f46, 0xa46a4e, 0x8c553e][i % 3], { ry: (r() - 0.5) * 0.08 }); }], [2, 0.7, 1.0, (K, r) => { palet(K, 0, 0.06, 0.42, 0, -1.25); cop(K, r, 3); }],
  [1, 0.5, 0.6, (K) => { for (const [x, c] of [[-0.2, 0x3f6a8a], [0.2, 0x8a8f8c]]) { K.silindir(0.15, 0.15, 0.42, x, 0.23, 0.26, 'metal', c, { s: 16 }); K.kure(0.15, x, 0.44, 0.26, 'metal', c, { o: [1, 0.5, 1], s: 16 }); K.silindir(0.045, 0.045, 0.08, x, 0.55, 0.26, 'metal', 0x9a8a4a, { s: 10 }); } }], [3, 1.1, 0, (K, r) => { cop(K, r, 9); }]
];
const ATLA = new Set(['cadir', 'kulube-wc', 'siginak', 'buyuksiginak']);

export function duvarDibiKur(D, bolumler) {
  const S = { nesne: new THREE.Group(), carpisanlar: [] }; S.nesne.name = 'duvar-dibi'; let tohum = 90731; const r = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647, H = (x, z) => D.arazi.yukseklik(x, z);
  /* engel arama ızgarası */ const IZ = new Map(), K8 = (x, z) => Math.floor(x / 8) * 1000 + Math.floor(z / 8); for (const s of bolumler) for (const k of s.carpisanlar ?? []) { if (!k.min || k.max.y - k.min.y < 0.25) continue; for (let i = Math.floor(k.min.x / 8); i <= Math.floor(k.max.x / 8); i++) for (let j = Math.floor(k.min.z / 8); j <= Math.floor(k.max.z / 8); j++) { const q = i * 1000 + j; (IZ.get(q) ?? IZ.set(q, []).get(q)).push(k); } }
  const engel = (x, z, pay) => { const y = H(x, z); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of IZ.get(K8(x + i * 8, z + j * 8)) ?? []) { if (k.max.y < y + 0.25 || k.min.y > y + 2) continue; let dx, dz; if (k.aciY) { const c = Math.cos(k.aciY), s = Math.sin(k.aciY), a = x - k.mx, b = z - k.mz; dx = Math.abs(a * c - b * s) - k.yx; dz = Math.abs(a * s + b * c) - k.yz; } else { dx = Math.max(k.min.x - x, x - k.max.x); dz = Math.max(k.min.z - z, z - k.max.z); } if (dx < pay && dz < pay) return true; } return false; };
  const kapilar = kapiKaydi.liste.map((k) => k.konum ?? k.kok?.position).filter(Boolean), kapida = (x, z, u) => kapilar.some((k) => (k.x - x) ** 2 + (k.z - z) ** 2 < u * u), ETK = bolumler.flatMap((s) => s.etkilesimler ?? []).filter((e) => e.konum), etk = (x, z) => ETK.some((e) => (e.konum.x - x) ** 2 + (e.konum.z - z) ** 2 < 2.6), ic = bolumler.flatMap((s) => s.icZeminler ?? []), YOL = bolumler.flatMap((s) => s.yolAlanlari ?? []), SIG = D.buyukSiginaklar ?? [];
  const yolda = (x, z) => YOL.some((o) => { const a = x - o.x, b = z - o.z; return Math.abs(a * o.c - b * o.s) < o.yarimG + 0.3 && Math.abs(a * o.s + b * o.c) < o.yarimD + 0.3; }) || SIG.some((s) => Math.hypot(x - s.onu.x, z - s.onu.z) < 6) || Math.hypot(x - D.pist.konum.x, z - D.pist.konum.z) < D.pist.yaricap + 1;
  const icte = (x, z) => ic.some((o) => { const g = o.yarimG ?? o.yg ?? o.g / 2, d = o.yarimD ?? o.yd ?? o.d / 2; if (!(g > 0)) return false; const c = Math.cos(o.aci ?? 0), s = Math.sin(o.aci ?? 0), a = x - o.x, b = z - o.z; return Math.abs(a * c - b * s) < g + 0.1 && Math.abs(a * s + b * c) < d + 0.1; });
  const karolar = new Map(), konan = [], koy = (x, z, ry, tur) => {
    const L = tur === 'sivil' ? SIVIL : ASKER; let t = r() * L.reduce((a, q) => a + q[0], 0), S1 = L[0]; for (const q of L) if ((t -= q[0]) <= 0) { S1 = q; break; } const [, yg, h, f] = S1, bx = Math.cos(ry), bz = -Math.sin(ry), nx = Math.sin(ry), nz = Math.cos(ry);
    /* iki uç ve orta: boş mu, düz mü? */ const y = H(x, z); for (const q of [-yg, 0, yg]) { const X = x + bx * q + nx * 0.5, Z = z + bz * q + nz * 0.5; if (engel(X, Z, 0.3) || kapida(X, Z, 1.9) || etk(X, Z) || icte(X, Z) || yolda(X, Z) || Math.abs(H(X, Z) - y) > 0.16) return false; } if (konan.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 13)) return false; konan.push([x, z]);
    const no = Math.floor(x / KARO) * 100 + Math.floor(z / KARO), K = karolar.get(no) ?? karolar.set(no, { K: new Kurucu(KATMAN), x: 0, z: 0, n: 0 }).get(no); K.x += x; K.z += z; K.n++; K.K.it(x, y, z, ry, 0, 0, 1.14); f(K.K, r); K.K.cek();
    if (h > 0) { const X = x + nx * 0.38, Z = z + nz * 0.38, ex = Math.abs(bx) * yg * 0.92 + Math.abs(nx) * 0.36, ez = Math.abs(bz) * yg * 0.92 + Math.abs(nz) * 0.36, k = { min: new THREE.Vector3(X - ex, y - 0.2, Z - ez), max: new THREE.Vector3(X + ex, y + h, Z + ez) }; if (Math.abs(Math.sin(2 * ry)) > 2e-3) Object.assign(k, { aciY: ry, mx: X, mz: Z, yx: yg * 0.92, yz: 0.36 }); S.carpisanlar.push(k); } return true;
  };
  for (const b of [...yapiKaydi]) {
    if (ATLA.has(b.ad) || !b.g || b.g < 2.4 || Math.abs(H(b.x, b.z) - b.y) > 1.6) continue; const tur = b.z > 176 && b.z < 268 ? 'sivil' : /ev$|apartman|panelblok|dukkan/.test(b.ad) ? 'sivil' : 'asker', c = Math.cos(b.aci), s = Math.sin(b.aci), W = (x, z) => [b.x + x * c + z * s, b.z - x * s + z * c];
    /* arka ve yan yüzler öncelikli, ön cephe seyrek */ for (const [nx, nz, uz, ur, sans] of [[0, -1, b.d / 2, b.g / 2, 0.62], [1, 0, b.g / 2, b.d / 2, 0.55], [-1, 0, b.g / 2, b.d / 2, 0.55], [0, 1, b.d / 2, b.g / 2, 0.3]]) { const Y = ur > 3.4 ? [-ur + 1.5, 0, ur - 1.5] : [ur > 1.8 ? -ur + 1.5 : 0]; for (const q of Y) { if (r() > sans * (q ? 1 : 0.7) * (b.z < -200 ? 0.6 : b.z < 176 ? 1.5 : 1.15)) continue; const [X, Z] = W(nx * (uz + 0.12) + (nx ? 0 : q), nz * (uz + 0.12) + (nz ? 0 : q)); koy(X, Z, b.aci + Math.atan2(nx, nz), tur); } }
  }
  /* kablolar: yan yana iki kümenin arasında yere serili */ const KB = []; let kablo = 0; for (let i = 0; i < konan.length && kablo < 26; i++) for (let j = i + 1; j < konan.length; j++) { const [ax, az] = konan[i], [bx, bz] = konan[j], u = Math.hypot(bx - ax, bz - az); if (u < 7 || u > 21 || r() > 0.4) continue; const P = [], n = Math.ceil(u / 1.1), kx = -(bz - az) / u, kz = (bx - ax) / u, e = (r() - 0.5) * 2.4; let ok = true; for (let q = 0; q <= n; q++) { const t = q / n, w = Math.sin(t * PI) * e + Math.sin(t * 9) * 0.16, x = ax + (bx - ax) * t + kx * w, z = az + (bz - az) * t + kz * w; if (icte(x, z) || (q > 1 && q < n - 1 && engel(x, z, 0.02))) { ok = false; break; } P.push([x, H(x, z) + 0.02, z]); } if (!ok) continue; const no = Math.floor(ax / KARO) * 100 + Math.floor(az / KARO), K = karolar.get(no); if (!K) continue; for (let q = 1; q < P.length; q++) K.K.cubuk(P[q - 1], P[q], 0.014, 'saten', 0x1c1d1f, { s: 4 }); kablo++; KB.push(P); break; }
  /* açık arazide tek tük döküntü */ for (let i = 0, d = 0; i < 46 && d < 400; d++) { const x = (r() - 0.5) * 330, z = -20 + r() * 285; if (koy(x, z, r() * 6.28, z > 178 ? 'sivil' : 'asker')) i++; }
  for (const q of karolar.values()) { const g = new THREE.Group(); q.K.bitir(g, yapiMalzemeleri(), { ad: 'duvar-dibi', golge: false }); S.nesne.add(g); g.traverse((n) => { if (n.isMesh) n.raycast = () => {}; }); icMekanlar.liste.push({ ic: g, konum: new THREE.Vector3(q.x / q.n, H(q.x / q.n, q.z / q.n), q.z / q.n), r: ayarlar.sade ? 58 : 88 }); }
  S.sayi = konan.length; S.yerler = konan; S.kablolar = KB; S.kablo = kablo; return S;
}

/* ============================================================
   Esya.js — EV, KIŞLA, DÜKKÂN EŞYALARI

   Her eşya (b, x, z, ry, seçenek) alır; b bir Yapi. Eşya kendi
   ekseninde ön yüzü +Z olacak biçimde kurulur, engel kutusunu
   kendisi yazar. Böylece aynı yatak evde de kışlada da aynıdır.
   ============================================================ */

import * as THREE from 'three';
import { yerlestir } from '../core/Kurucu.js';
import { esyaYaz } from './EsyaKaydi.js';
import { atlasCiz } from './YapiMalzeme.js';
import { rafDoldur } from './Urunler.js';

const PI = Math.PI;
const ah = 0x9a7046, ahK = 0x6b4c2e, demir = 0x3c3f40, krom = 0xb9b9b2;
const koy = (b, x, z, ry, o, f) => { const K = o?.K ?? b.i; K.it(x, o?.y ?? 0, z, ry); f(K, (px, py, pz, g, h, d, ek) => { if (o?.eng !== false) b.carp(px, py, pz, g, h, d, { esya: true, ...ek }, K); }); K.cek(); };

/* ---------------- yatma ---------------- */
/** Kurulan bütün yataklar: yastığın yeri, ayak ucu, iki yanındaki zemin. */
export const yataklar = [];
const yatakYaz = (b, K, ust, L, g) => { const d = (x, y, z) => b.dunya(x, y, z, K); yataklar.push({ bas: d(0, ust, -L / 2 + 0.34), ayak: d(0, ust, L / 2), orta: d(0, ust, 0.1), yan: [-1, 1].map((s) => d(s * (g / 2 + 0.42), 0, 0.1)), ust }); };
/** Noktaya en yakın yatak. siginak: yalnız yer altındakiler. */
export function yatakBul(p, siginak = false) {
  let en = null, u = siginak ? 1e9 : 20; for (const y of yataklar) { if (siginak && !yatakBul.siginakta?.(y.bas)) continue; const m = y.bas.distanceToSquared(p) + Math.abs(y.yan[0].y - p.y) * (siginak ? 0 : 6); if (m < u) { u = m; en = y; } } return en;
}

export function karyola(b, x, z, ry = 0, o = {}) {
  /* baş ucu -Z */
  const g = o.cift ? 1.5 : 0.95, L = 2.0, r = o.renk ?? 0x7c3b34;
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(g + 0.06, 0.95, 0.06, 0, 0.475, -L / 2, 'cila', ah).kutu(g - 0.1, 0.3, 0.02, 0, 0.72, -L / 2 + 0.035, 'cila', ahK);
    K.kutu(g + 0.06, 0.52, 0.05, 0, 0.26, L / 2, 'cila', ah);
    for (const s of [-1, 1]) K.kutu(0.04, 0.2, L, s * g / 2, 0.3, 0, 'cila', ah);
    K.kutu(g - 0.02, 0.2, L - 0.06, 0, 0.42, 0, 'kumas', 0xe9e4d8);
    K.kutu(g + 0.05, 0.1, L * 0.66, 0, 0.53, L * 0.15, 'kumas', r, { daralt: 0.03 });
    for (const s of [-1, 1]) K.kutu(0.02, 0.24, L * 0.66, s * (g / 2 + 0.035), 0.42, L * 0.15, 'kumas', r, { dip: 0.8 });
    K.kutu(g + 0.03, 0.035, 0.28, 0, 0.575, -L * 0.14, 'kumas', 0xf2eee4);
    for (const s of o.cift ? [-0.36, 0.36] : [0]) K.kure(1, s, 0.59, -L / 2 + 0.28, 'kumas', 0xf6f3ea, { o: [0.3, 0.085, 0.19], s: 10 });
    C(0, 0.32, 0, g, 0.64, L); esyaYaz(b, K, 'yat', [0, 0.6, 0], { boy: 0.55 }); yatakYaz(b, K, 0.6, L, g);
  });
}
export function ranza(b, x, z, ry = 0, o = {}) {
  const g = 0.88, L = 1.96, r = o.renk ?? 0x59603f;
  koy(b, x, z, ry, o, (K, C) => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) K.kutu(0.05, 1.86, 0.05, s * g / 2, 0.93, q * L / 2, 'metal', 0x5b6a5a);
    for (const y of [0.4, 1.36]) {
      for (const s of [-1, 1]) K.kutu(0.035, 0.05, L, s * g / 2, y, 0, 'metal', 0x5b6a5a);
      for (const q of [-1, 1]) { K.kutu(g, 0.05, 0.035, 0, y, q * L / 2, 'metal', 0x5b6a5a); K.kutu(g, 0.03, 0.03, 0, y + 0.3, q * L / 2, 'metal', 0x5b6a5a); }
      for (let i = 0; i < 6; i++) K.kutu(g, 0.012, 0.05, 0, y, -L / 2 + (i + 0.5) * L / 6, 'metal', 0x77807a);
      K.kutu(g - 0.05, 0.13, L - 0.08, 0, y + 0.09, 0, 'kumas', 0xd9d3c2);
      K.kutu(g - 0.01, 0.045, L * 0.7, 0, y + 0.17, L * 0.13, 'kumas', r, { daralt: 0.02 });
      K.kutu(g - 0.02, 0.02, 0.2, 0, y + 0.185, -L * 0.2, 'kumas', 0xeeeae0);
      K.kure(1, 0, y + 0.19, -L / 2 + 0.24, 'kumas', 0xece7da, { o: [0.27, 0.06, 0.16], s: 9 });
    }
    K.kutu(0.022, 0.022, L * 0.6, g / 2, 1.66, -0.2, 'metal', 0x5b6a5a);
    for (let i = 0; i < 4; i++) K.kutu(0.3, 0.022, 0.022, g / 2 - 0.17, 0.5 + i * 0.26, L / 2 + 0.03, 'metal', 0x5b6a5a);
    if (o.sandik !== false) { K.kutu(0.62, 0.34, 0.4, 0, 0.17, L / 2 + 0.3, 'cila', 0x55603f); K.kutu(0.64, 0.03, 0.42, 0, 0.345, L / 2 + 0.3, 'cila', 0x485236); K.kutu(0.05, 0.07, 0.02, 0, 0.3, L / 2 + 0.51, 'metal', krom); C(0, 0.18, L / 2 + 0.3, 0.62, 0.36, 0.4); }
    /* yatak altı postal */
    for (const s of [-1, 1]) { K.kutu(0.09, 0.09, 0.26, s * 0.07, 0.045, L / 2 - 0.35, 'saten', 0x1d1a17); K.kutu(0.09, 0.16, 0.11, s * 0.07, 0.17, L / 2 - 0.43, 'saten', 0x1d1a17); }
    C(0, 0.93, 0, g, 1.86, L); yatakYaz(b, K, 0.6, L, g);
  });
}
export function hastaYatagi(b, x, z, ry = 0, o = {}) {
  /* baş ucu -X (yatan asker X ekseninde) */
  koy(b, x, z, ry, o, (K, C) => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) { K.cubuk([s * 0.92, 0.07, q * 0.42], [s * 0.92, 0.52, q * 0.42], 0.02, 'metal', 0xd4d6d2); K.simit(0.05, 0.02, s * 0.92, 0.06, q * 0.42, 'duz', 0x26282a, { s: 10, k: 5 }); }
    K.kutu(1.94, 0.06, 0.9, 0, 0.53, 0, 'metal', 0xd4d6d2).kutu(1.9, 0.15, 0.86, 0, 0.64, 0, 'kumas', 0xf2f3f0);
    K.kutu(1.2, 0.03, 0.92, 0.32, 0.73, 0, 'kumas', o.renk ?? 0x6f9a94); K.kutu(0.2, 0.034, 0.92, -0.34, 0.735, 0, 'kumas', 0xffffff);
    K.kure(1, -0.72, 0.76, 0, 'kumas', 0xffffff, { o: [0.19, 0.075, 0.28], s: 10 });
    for (const [s, h] of [[-1, 0.5], [1, 0.36]]) { K.cubuk([s * 0.96, 0.5, -0.42], [s * 0.96, 0.55 + h, -0.42], 0.018, 'metal', 0xd4d6d2); K.cubuk([s * 0.96, 0.5, 0.42], [s * 0.96, 0.55 + h, 0.42], 0.018, 'metal', 0xd4d6d2); K.cubuk([s * 0.96, 0.55 + h, -0.42], [s * 0.96, 0.55 + h, 0.42], 0.018, 'metal', 0xd4d6d2); for (const q of [-0.2, 0, 0.2]) K.cubuk([s * 0.96, 0.56, q], [s * 0.96, 0.55 + h, q], 0.008, 'metal', 0xd4d6d2, { s: 5 }); }
    K.kutu(0.008, 0.26, 0.2, 0.985, 0.72, 0.1, 'saten', 0xe9e2c8);                                           // hasta kartı
    /* serum askısı */
    K.cubuk([-1.15, 0, -0.4], [-1.15, 1.85, -0.4], 0.014, 'metal', krom); for (let i = 0; i < 4; i++) K.cubuk([-1.15, 0.04, -0.4], [-1.15 + Math.cos(i * PI / 2 + 0.5) * 0.22, 0.03, -0.4 + Math.sin(i * PI / 2 + 0.5) * 0.22], 0.012, 'metal', krom);
    K.cubuk([-1.27, 1.85, -0.4], [-1.03, 1.85, -0.4], 0.009, 'metal', krom);
    K.kutu(0.12, 0.2, 0.045, -1.04, 1.7, -0.4, 'cam', 0xd8e8ea, { alfa: 0.6, daralt: 0.15 }); K.kutu(0.1, 0.1, 0.035, -1.04, 1.65, -0.4, 'cam', 0xe9e3a8, { alfa: 0.7 });
    K.boru([[-1.04, 1.6, -0.4], [-1.06, 1.3, -0.3], [-0.95, 0.95, -0.25], [-0.72, 0.78, -0.3]], 0.005, 'cam', 0xe6eef0, { s: 5, n: 16 });
    /* komodin */
    K.kutu(0.42, 0.62, 0.42, -0.98, 0.33, 0.72, 'saten', 0xe3e5df).kutu(0.38, 0.17, 0.01, -0.98, 0.5, 0.935, 'saten', 0xcfd3cc); K.kutu(0.1, 0.015, 0.02, -0.98, 0.5, 0.945, 'metal', krom);
    K.silindir(0.035, 0.03, 0.11, -1.08, 0.7, 0.68, 'cam', 0xcfe4ea, { s: 9 }); K.kutu(0.09, 0.05, 0.05, -0.88, 0.665, 0.78, 'saten', 0xf5f5f5);
    C(0, 0.42, 0, 1.94, 0.84, 0.9); C(-0.98, 0.33, 0.72, 0.42, 0.66, 0.42);
  });
}

/* ---------------- oturma ---------------- */
export function sandalye(b, x, z, ry = 0, o = {}) {
  const r = o.renk ?? ah;
  koy(b, x, z, ry, { eng: false, ...o }, (K, C) => {
    for (const s of [-1, 1]) { K.kutu(0.04, 0.45, 0.04, s * 0.18, 0.225, 0.18, 'cila', r); K.kutu(0.04, 0.92, 0.04, s * 0.18, 0.46, -0.19, 'cila', r, { rx: -0.05 }); K.kutu(0.025, 0.03, 0.34, s * 0.18, 0.2, 0, 'cila', r); }
    K.kutu(0.42, 0.035, 0.41, 0, 0.46, 0, o.minder ? 'kumas' : 'cila', o.minder ?? r);
    for (const y of [0.64, 0.76, 0.87]) K.kutu(0.34, 0.05, 0.02, 0, y, -0.205, 'cila', r);
    K.kutu(0.34, 0.03, 0.02, 0, 0.26, 0.18, 'cila', r);
    if (o.eng) C(0, 0.3, 0, 0.4, 0.6, 0.4); esyaYaz(b, K, 'otur', [0, 0.5, 0], { boy: 0.47 });
  });
}
export function tabure(b, x, z, o = {}) {
  koy(b, x, z, o.ry ?? 0, { eng: false, ...o }, (K) => {
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; K.cubuk([Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], [Math.cos(a) * 0.14, 0.42, Math.sin(a) * 0.14], 0.018, 'cila', ah); }
    K.simit(0.17, 0.011, 0, 0.18, 0, 'cila', ah, { rx: PI / 2, s: 12 });
    K.torna([[0.001, 0.45], [0.16, 0.455], [0.19, 0.44], [0.18, 0.41], [0.001, 0.41]], 0, 0, 0, o.minder ? 'kumas' : 'ahsap', o.minder ?? 0xc6a26a, { s: 14 }); esyaYaz(b, K, 'otur', [0, 0.45, 0], { boy: 0.45 });
  });
}
export function masa(b, x, z, ry = 0, o = {}) {
  const g = o.g ?? 1.4, d = o.d ?? 0.8, h = o.h ?? 0.76, r = o.renk ?? ah;
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(g, 0.04, d, 0, h - 0.02, 0, 'cila', r); K.kutu(g - 0.14, 0.09, d - 0.14, 0, h - 0.08, 0, 'cila', r, { atla: 'ust' });
    for (const s of [-1, 1]) for (const q of [-1, 1]) K.kutu(0.065, h - 0.04, 0.065, s * (g / 2 - 0.09), (h - 0.04) / 2, q * (d / 2 - 0.09), 'cila', r, { daralt: -0.25 });
    if (o.ortu) { K.kutu(g * 0.98, 0.006, d * 0.98, 0, h + 0.004, 0, 'kumas', o.ortu); for (const s of [-1, 1]) K.kutu(g * 0.98, 0.13, 0.006, 0, h - 0.06, s * d * 0.5, 'kumas', o.ortu); for (const s of [-1, 1]) K.kutu(0.006, 0.13, d * 0.98, s * g * 0.5, h - 0.06, 0, 'kumas', o.ortu); }
    C(0, h / 2, 0, g, h, d);
    o.ust?.(K, h + (o.ortu ? 0.008 : 0));
  });
}
export function koltuk(b, x, z, ry = 0, o = {}) {
  const g = o.g ?? 1.9, r = o.renk ?? 0x7b4a3a, n = Math.max(1, Math.round((g - 0.3) / 0.6));
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(g, 0.26, 0.78, 0, 0.22, 0, 'kumas', r, { dip: 0.7 });
    K.kutu(g, 0.5, 0.2, 0, 0.6, -0.31, 'kumas', r, { rx: -0.12 });
    for (const s of [-1, 1]) { K.kutu(0.17, 0.5, 0.8, s * (g / 2 - 0.085), 0.36, 0, 'kumas', r, { dip: 0.7 }); K.silindir(0.095, 0.095, 0.8, s * (g / 2 - 0.085), 0.61, 0, 'kumas', r, { rx: PI / 2, s: 12 }); }
    const w = (g - 0.36) / n; for (let i = 0; i < n; i++) { const px = -g / 2 + 0.18 + w * (i + 0.5); K.kutu(w - 0.015, 0.14, 0.6, px, 0.41, 0.07, 'kumas', r, { daralt: 0.04 }); K.kutu(w - 0.02, 0.36, 0.13, px, 0.66, -0.19, 'kumas', r, { rx: -0.16, daralt: 0.05 }); }
    if (o.kirlent !== false) for (const s of n > 1 ? [-1, 1] : [1]) K.kure(1, s * (g / 2 - 0.38), 0.62, -0.06, 'kumas', o.kirlent ?? 0xc9a25a, { o: [0.2, 0.19, 0.08], rx: -0.3, ry: s * 0.2, s: 9 });
    C(0, 0.42, 0, g, 0.84, 0.82); esyaYaz(b, K, 'otur', [0, 0.5, 0.08], { boy: 0.46, uzun: Math.max(0, g / 2 - 0.5), menzil: 2.5 });
  });
}
/** Anadolu sediri: duvar boyu, halı örtülü, kırlentli. */
export function sedir(b, x, z, ry = 0, o = {}) {
  const g = o.g ?? 2.4, r = o.renk ?? 0x8a2f2a;
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(g, 0.32, 0.72, 0, 0.16, 0, 'tahta', ah, { dip: 0.8 }); K.kutu(g, 0.13, 0.72, 0, 0.385, 0, 'kumas', r);
    const uv = haliUV(o.desen ?? 1); K.yaprak(g, 0.3, 0, 0.3, 0.365, 'atlas', 0xffffff, { uv: [uv[0], uv[1], uv[2], uv[1] + (uv[3] - uv[1]) * 0.3] });
    const n = Math.round(g / 0.62); for (let i = 0; i < n; i++) K.kutu(g / n - 0.03, 0.36, 0.14, -g / 2 + (i + 0.5) * g / n, 0.62, -0.28, 'kumas', i % 2 ? 0xc9a25a : r, { rx: -0.2, daralt: 0.06 });
    C(0, 0.3, 0, g, 0.6, 0.72); esyaYaz(b, K, 'otur', [0, 0.48, 0.08], { boy: 0.45, uzun: Math.max(0, g / 2 - 0.4), menzil: 2.5 });
  });
}
export function bank(b, x, z, ry = 0, o = {}) {
  const g = o.g ?? 1.5;
  koy(b, x, z, ry, o, (K, C) => { K.kutu(g, 0.045, 0.3, 0, 0.43, 0, 'cila', o.renk ?? ah); for (const s of [-1, 1]) K.kutu(0.05, 0.41, 0.26, s * (g / 2 - 0.12), 0.205, 0, 'cila', o.renk ?? ah); K.kutu(g - 0.3, 0.05, 0.03, 0, 0.2, 0, 'cila', o.renk ?? ah); C(0, 0.22, 0, g, 0.44, 0.3); esyaYaz(b, K, 'otur', [0, 0.45, 0], { boy: 0.45, uzun: Math.max(0, g / 2 - 0.3) }); });
}

/* ---------------- dolap, raf ---------------- */
export function gardirop(b, x, z, ry = 0, o = {}) {
  const g = o.g ?? 1.5, h = o.h ?? 2.05, r = o.renk ?? ah, n = Math.round(g / 0.5);
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(g, h, 0.56, 0, h / 2, 0, 'cila', r, { dip: 0.8 }); K.kutu(g + 0.06, 0.06, 0.6, 0, h + 0.03, 0.01, 'cila', ahK); K.kutu(g + 0.02, 0.08, 0.58, 0, 0.04, 0.005, 'cila', ahK);
    for (let i = 0; i < n; i++) { const px = -g / 2 + (i + 0.5) * g / n; K.kutu(g / n - 0.02, h - 0.14, 0.02, px, h / 2 + 0.03, 0.285, 'cila', r); K.kutu(g / n - 0.13, h * 0.34, 0.012, px, h * 0.73, 0.298, 'cila', ahK); K.kutu(g / n - 0.13, h * 0.42, 0.012, px, h * 0.29, 0.298, 'cila', ahK); K.kutu(0.018, 0.1, 0.03, px + (i % 2 ? -1 : 1) * (g / n / 2 - 0.05), h * 0.5, 0.31, 'metal', 0xc2ab6a); }
    C(0, h / 2, 0, g, h, 0.58); esyaYaz(b, K, 'gardirop', [-g / 2 + Math.min(g / 2, g / n), h * 0.55, 0.3], { g, h, renk: r });
  });
}
/** Asker dolabı sırası. */
export function askerDolabi(b, x, z, ry = 0, n = 4, o = {}) {
  koy(b, x, z, ry, o, (K, C) => {
    for (let i = 0; i < n; i++) {
      const px = (i - (n - 1) / 2) * 0.42, r = 0x6e7a66;
      K.kutu(0.41, 1.85, 0.48, px, 0.98, 0, 'saten', r, { dip: 0.82 }); K.kutu(0.37, 1.74, 0.012, px, 0.98, 0.246, 'saten', 0x7b8772);
      for (let k = 0; k < 4; k++) { K.kutu(0.2, 0.012, 0.01, px, 1.7 - k * 0.04, 0.255, 'duz', 0x2a2f28); K.kutu(0.2, 0.012, 0.01, px, 0.3 - k * 0.04, 0.255, 'duz', 0x2a2f28); }
      K.kutu(0.03, 0.09, 0.02, px + 0.14, 1.02, 0.26, 'metal', krom); K.kutu(0.09, 0.05, 0.004, px, 1.48, 0.254, 'saten', 0xe8e2c6);
    }
    K.kutu(n * 0.42, 0.06, 0.44, 0, 0.03, 0, 'duz', 0x2b2d28); C(0, 0.95, 0, n * 0.42, 1.9, 0.48);
  });
}
/** Koruyucu giysi askısı: iki tulum, çizmeler, rafta maskeler ve filtre kutuları. 1,7 m en, duvara yaslı. */
export function giysiAskisi(b, x, z, ry = 0, o = {}) {
  koy(b, x, z, ry, o, (K, C) => {
    const G = 1.7, SR = 0xc29a24, SK = 0x9c7a18, LS = 0x1a1b1a; for (const s of [-1, 1]) { K.kutu(0.05, 2.06, 0.05, s * (G / 2 - 0.025), 1.03, -0.13, 'metal', 0x55594f); K.kutu(0.05, 0.05, 0.42, s * (G / 2 - 0.025), 0.025, 0.02, 'metal', 0x55594f); K.kutu(0.04, 0.04, 0.38, s * (G / 2 - 0.025), 1.86, 0.03, 'metal', 0x55594f); } K.kutu(G, 0.025, 0.36, 0, 1.885, 0.04, 'metal', 0x6d736a); K.kutu(G, 0.05, 0.02, 0, 1.90, 0.225, 'metal', 0x6d736a); K.kutu(G, 0.7, 0.012, 0, 0.62, -0.15, 'saten', 0x4b5147); K.cubuk([-G / 2, 1.70, 0.02], [G / 2, 1.70, 0.02], 0.016, 'metal', krom, { s: 10 });
    /* zemin tavası ve çizmeler */ K.kutu(G - 0.08, 0.035, 0.40, 0, 0.035, 0.04, 'metal', 0x3a3d38);
    for (const px of [-0.42, 0.30]) { K.it(px, 0, 0.03, px < 0 ? 0.05 : -0.07);
      /* askı */ K.boru([[0, 1.72, 0], [0.02, 1.755, 0], [0, 1.735, 0.01], [0, 1.66, 0]], 0.006, 'metal', krom, { s: 6, n: 12 }); K.cubuk([-0.19, 1.575, 0], [0, 1.655, 0], 0.012, 'metal', krom); K.cubuk([0.19, 1.575, 0], [0, 1.655, 0], 0.012, 'metal', krom);
      /* gövde: omuzdan ağa, kıvrımlı kabuk */ K.torna([[0.10, 0.80], [0.225, 0.82], [0.235, 0.98], [0.215, 1.18], [0.235, 1.40], [0.225, 1.52], [0.135, 1.605], [0.075, 1.635]], 0, 0, 0, 'saten', SR, { s: 22, o: [1, 1, 0.42] }); for (const [y, r] of [[0.93, 0.238], [1.07, 0.224], [1.27, 0.228]]) K.torna([[r - 0.004, 0], [r + 0.007, 0.010], [r - 0.004, 0.022]], 0, y, 0, 'saten', SK, { s: 22, o: [1, 1, 0.42] });
      /* bacaklar */ for (const s of [-1, 1]) { K.torna([[0.072, 0.30], [0.098, 0.34], [0.088, 0.50], [0.108, 0.66], [0.122, 0.86]], s * 0.108, 0, 0, 'saten', SR, { s: 16, o: [1, 1, 0.70] }); K.torna([[0.090, 0], [0.102, 0.010], [0.092, 0.022]], s * 0.108, 0.55, 0, 'saten', SK, { s: 16, o: [1, 1, 0.70] });
        /* kollar ve lastik eldivenler */ K.boru([[s * 0.19, 1.545, 0], [s * 0.265, 1.42, 0.012], [s * 0.285, 1.20, 0.02], [s * 0.275, 1.00, 0.03]], 0.056, 'saten', SR, { s: 12, n: 16 }); K.simit(0.057, 0.009, s * 0.276, 1.015, 0.03, 'metal', 0x8f938f, { rx: PI / 2, s: 14, k: 6 }); K.boru([[s * 0.276, 1.02, 0.03], [s * 0.274, 0.93, 0.034], [s * 0.268, 0.86, 0.04]], 0.044, 'parlak', LS, { s: 10, n: 8 }); for (let i = 0; i < 4; i++) K.cubuk([s * 0.268, 0.87, 0.012 + i * 0.019], [s * (0.262 - i * 0.002), 0.785 + Math.abs(i - 1.4) * 0.008, 0.008 + i * 0.022], 0.0105, 'parlak', LS, { s: 7 }); K.cubuk([s * 0.245, 0.895, 0.045], [s * 0.222, 0.84, 0.065], 0.012, 'parlak', LS, { s: 7 }); }
      /* fermuar, dış kapak, göğüs cebi, uyarı arması */ K.kutu(0.05, 0.70, 0.012, 0, 1.23, 0.098, 'saten', SK); for (let i = 0; i < 6; i++) K.kutu(0.016, 0.016, 0.006, 0, 0.93 + i * 0.12, 0.107, 'metal', 0x2a2b28); K.kutu(0.10, 0.10, 0.010, 0.125, 1.36, 0.082, 'saten', SK, { ry: 0.35 }); K.kutu(0.085, 0.045, 0.004, -0.125, 1.41, 0.088, 'saten', LS, { ry: -0.35 }); K.kutu(0.070, 0.008, 0.006, -0.125, 1.41, 0.090, 'saten', 0xe6e3d6, { ry: -0.35 });
      /* arkaya düşmüş başlık */ K.kure(0.125, 0, 1.63, -0.045, 'saten', SR, { o: [1.05, 0.62, 0.72], s: 16 }); K.simit(0.088, 0.014, 0, 1.655, 0.012, 'duz', LS, { rx: 0.7, s: 18, k: 6 }); K.cek();
      for (const s of [-1, 1]) { K.torna([[0.058, 0.0], [0.060, 0.10], [0.056, 0.20], [0.063, 0.30], [0.066, 0.31], [0.054, 0.312]], px + s * 0.105, 0.05, 0.02, 'parlak', LS, { s: 16 }); K.kutu(0.104, 0.07, 0.17, px + s * 0.105, 0.087, 0.085, 'parlak', LS, { daralt: 0.2 }); K.kutu(0.112, 0.022, 0.27, px + s * 0.105, 0.061, 0.055, 'duz', 0x0c0d0c); } }
    /* raf: üç maske, filtre kutuları */ for (const [mx, my] of [[-0.62, 0.25], [-0.26, -0.15]]) { K.it(mx, 1.90, 0.07, my); K.kure(0.098, 0, 0.115, 0, 'duz', LS, { o: [0.92, 1.16, 0.86], s: 20 }); K.kure(0.088, 0, 0.145, 0.028, 'cam', 0x6f8a8c, { o: [0.92, 0.66, 0.86], s: 20 }); K.simit(0.079, 0.010, 0, 0.145, 0.062, 'duz', 0x2c2e2a, { s: 24, k: 7 }); K.torna([[0.030, 0], [0.034, 0.02], [0.026, 0.034]], 0, 0.055, 0.075, 'duz', 0x2c2e2a, { rx: PI / 2, s: 16 }); for (const s of [-1, 1]) K.torna([[0.036, 0], [0.043, 0.006], [0.043, 0.046], [0.036, 0.052], [0.012, 0.053]], s * 0.058, 0.052, 0.040, 'saten', 0x5a6040, { rx: PI / 2, rz: 0, ry: s * 0.9, s: 18 }); K.boru([[-0.08, 0.17, -0.02], [0, 0.20, -0.09], [0.08, 0.17, -0.02]], 0.008, 'duz', 0x2a2c28, { s: 5 }); K.cek(); }
    for (let i = 0; i < 7; i++) K.torna([[0.001, 0], [0.050, 0.001], [0.053, 0.008], [0.053, 0.060], [0.046, 0.068], [0.018, 0.070], [0.018, 0.080], [0.001, 0.081]], 0.14 + (i % 4) * 0.118 + (i > 3 ? 0.055 : 0), 1.90 + (i > 3 ? 0.082 : 0), 0.07, 'saten', i % 3 ? 0x5a6040 : 0x6a6f4c, { s: 20 }); K.kutu(0.2, 0.12, 0.2, 0.70, 1.96, 0.06, 'kumas', 0x8f7a54);
    b.tabela?.(K, 0, 2.27, -0.14, 1.35, 0.24, 'KORUYUCU GİYSİ', { lamba: false, zemin: '#d9a52e', yazi: '#17150f', kenar: '#17150f' }); C(0, 1.0, 0.0, G, 2.0, 0.36); if (o.K === undefined && b.etkilesim) { const v = new THREE.Vector3(0, 0, 0.55).applyMatrix4(K.m); b.etkilesim('tulum', v.x, 0, v.z, 1.5, 'GİYSİYİ VE MASKEYİ GİY'); }
  });
}
/** Açık raf: tahta ya da demir. icerik(K, y, k) her rafı doldurur. */
export function raf(b, x, z, ry = 0, o = {}) {
  const g = o.g ?? 1.6, h = o.h ?? 1.9, d = o.d ?? 0.36, n = o.n ?? 4, mal = o.demir ? 'metal' : 'cila', r = o.renk ?? (o.demir ? 0x737a78 : ah);
  koy(b, x, z, ry, o, (K, C) => {
    for (const s of [-1, 1]) if (o.demir) for (const q of [-1, 1]) K.kutu(0.035, h, 0.035, s * (g / 2 - 0.018), h / 2, q * (d / 2 - 0.018), mal, r); else K.kutu(0.03, h, d, s * (g / 2 - 0.015), h / 2, 0, mal, r);
    if (!o.acikArka) K.kutu(g - 0.05, h, 0.012, 0, h / 2, -d / 2 + 0.008, mal, new THREE.Color(r).multiplyScalar(0.7).getHex());
    for (let k = 0; k < n; k++) { const y = 0.12 + (k * (h - 0.16)) / n; K.kutu(g - 0.04, 0.025, d - 0.01, 0, y, 0, mal, r); o.icerik?.(K, y + 0.013, k, g - 0.08, d); }
    if (!o.demir) K.kutu(g, 0.03, d, 0, h - 0.015, 0, mal, r);
    C(0, h / 2, 0, g, h, d);
  });
}
/** Market gondolu: iki yüzlü raf, ürün dolu. */
export function gondol(b, x, z, ry = 0, urunler, o = {}) {
  const g = o.g ?? 2.6, h = o.h ?? 1.62, d = o.tek ? 0.42 : 0.84, n = 4, r = 0xdadcd6, rnd = o.rnd ?? Math.random, sr = o.serit ?? 0xb5342b;
  koy(b, x, z, ry, o, (K, C) => {
    const orta = o.tek ? -d / 2 + 0.02 : 0;
    K.kutu(g, h, 0.03, 0, h / 2, orta, 'saten', r);
    for (const s of [-1, 1]) K.kutu(0.03, h, d, s * g / 2, h / 2, 0, 'saten', 0xc3c6bf);
    K.kutu(g, 0.12, d - 0.02, 0, 0.06, 0, 'saten', 0x8c908a); K.kutu(g + 0.03, 0.12, 0.05, 0, h + 0.06, orta, 'saten', sr);
    for (const yz of o.tek ? [1] : [1, -1]) for (let k = 0; k < n; k++) {
      const y = 0.13 + k * (h - 0.13) / n, dd = 0.4 - (k ? 0.05 : 0);
      K.it(0, y, 0, yz > 0 ? 0 : PI);
      const on = o.tek ? -d / 2 + 0.03 + dd : 0.015 + dd;
      K.kutu(g - 0.04, 0.018, dd, 0, 0, on - dd / 2, 'saten', r); K.kutu(g - 0.04, 0.045, 0.008, 0, -0.005, on + 0.002, 'saten', 0xf2f2ee);
      for (let q = 0; q < g / 0.26 - 1; q++) K.kutu(0.05, 0.03, 0.004, -g / 2 + 0.2 + q * 0.26, -0.004, on + 0.008, 'saten', q % 5 === 2 ? 0xf0c62a : 0xffffff);
      const L = urunler[(k + (yz > 0 ? 0 : 2)) % urunler.length];
      rafDoldur(K, -g / 2 + 0.03, g / 2 - 0.03, 0.009, on - 0.015, L, { sira: 2, derin: dd - 0.03, rnd, yuk: (h - 0.13) / n - 0.03 });
      K.cek();
    }
    C(0, h / 2, 0, g, h, d);
  });
}
/** Camlı buzdolabı / içecek soğutucu. */
export function sogutucu(b, x, z, ry = 0, urunler, o = {}) {
  const g = o.g ?? 1.2, h = 2.0, rnd = o.rnd ?? Math.random;
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(g, h, 0.03, 0, h / 2, -0.3, 'saten', 0xe6e8e4); for (const s of [-1, 1]) K.kutu(0.04, h, 0.64, s * (g / 2 - 0.02), h / 2, 0, 'saten', 0xc9322a);
    K.kutu(g, 0.2, 0.64, 0, 0.1, 0, 'saten', 0x33363a).kutu(g, 0.24, 0.64, 0, h - 0.12, 0, 'saten', 0xc9322a);
    K.yaprak(g * 0.9, 0.17, 0, h - 0.12, 0.323, 'atlas', 0xffffff, { uv: atlasCiz('sogutucu', 256, 48, (c, w, hh) => { c.fillStyle = '#c9322a'; c.fillRect(0, 0, w, hh); c.fillStyle = '#fff'; c.font = 'italic 900 30px Arial'; c.textAlign = 'center'; c.fillText('BUZ GİBİ', w / 2, 34); }) });
    K.kutu(g - 0.1, 0.02, 0.05, 0, h - 0.26, 0.2, 'isik', 0xe8f4ff);
    for (let k = 0; k < 4; k++) { const y = 0.22 + k * 0.38; K.kutu(g - 0.08, 0.012, 0.5, 0, y, -0.02, 'metal', 0xc8ccca); rafDoldur(K, -g / 2 + 0.06, g / 2 - 0.06, y + 0.006, 0.2, urunler[k % urunler.length], { sira: 3, derin: 0.4, rnd, yuk: 0.34, bosluk: 0.05 }); }
    const n = Math.round(g / 0.6); for (let i = 0; i < n; i++) { const px = -g / 2 + (i + 0.5) * g / n; K.yaprak(g / n - 0.06, h - 0.48, px, h / 2, 0.31, 'cam', 0xbcd8e2, { alfa: 0.16 }); for (const s of [-1, 1]) K.kutu(0.03, h - 0.44, 0.03, px + s * (g / n / 2 - 0.018), h / 2, 0.31, 'metal', 0x4a4d50); K.kutu(0.02, 0.4, 0.03, px + (i % 2 ? -1 : 1) * (g / n / 2 - 0.07), h * 0.52, 0.34, 'metal', krom); }
    C(0, h / 2, 0, g, h, 0.66);
  });
}

/* ---------------- mutfak, banyo ---------------- */
export function mutfak(b, x, z, ry = 0, o = {}) {
  const g = o.g ?? 2.4, r = o.renk ?? 0xb9c4b0, n = Math.round(g / 0.6);
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(g, 0.1, 0.5, 0, 0.05, -0.02, 'duz', 0x34322e); K.kutu(g, 0.74, 0.56, 0, 0.47, 0, 'saten', r, { dip: 0.85 }); K.kutu(g + 0.03, 0.04, 0.62, 0, 0.86, 0.02, 'mermer', 0xd8d2c4);
    for (let i = 0; i < n; i++) { const px = -g / 2 + (i + 0.5) * g / n; K.kutu(g / n - 0.02, 0.52, 0.018, px, 0.39, 0.288, 'saten', r); K.kutu(g / n - 0.02, 0.16, 0.018, px, 0.75, 0.288, 'saten', r); K.kutu(0.12, 0.014, 0.022, px, 0.75, 0.308, 'metal', krom); K.kutu(0.014, 0.12, 0.022, px + 0.2, 0.56, 0.308, 'metal', krom); }
    /* tezgâh arkası fayans + üst dolap */
    K.kutu(g, 0.56, 0.012, 0, 1.16, -0.284, 'fayans', 0xe9efe9);
    for (let i = 0; i < n; i++) if (i !== o.pencere) { const px = -g / 2 + (i + 0.5) * g / n; K.kutu(g / n - 0.01, 0.6, 0.32, px, 1.76, -0.13, 'saten', r); K.kutu(g / n - 0.05, 0.56, 0.014, px, 1.76, 0.036, 'saten', r); K.kutu(0.014, 0.1, 0.02, px + 0.2, 1.56, 0.052, 'metal', krom); }
    /* evye */
    const ex = -g / 2 + 0.6; K.kutu(0.5, 0.012, 0.4, ex, 0.884, 0.02, 'metal', 0xbfc3c2); K.kutu(0.4, 0.01, 0.3, ex, 0.892, 0.02, 'duz', 0x6f7475); K.boru([[ex, 0.88, -0.2], [ex, 1.16, -0.2], [ex, 1.2, -0.1], [ex, 1.12, -0.03]], 0.013, 'metal', krom); for (const s of [-1, 1]) K.simit(0.022, 0.008, ex + s * 0.08, 0.92, -0.2, 'metal', krom, { s: 8, rx: PI / 2 });
    /* ocak */
    const ox = g / 2 - 0.35; K.kutu(0.56, 0.05, 0.46, ox, 0.905, 0.02, 'metal', 0xd7d9d5); for (const s of [-1, 1]) for (const q of [-1, 1]) { K.simit(0.07, 0.009, ox + s * 0.13, 0.945, 0.02 + q * 0.1, 'metal', 0x25272a, { rx: PI / 2, s: 12 }); K.silindir(0.035, 0.035, 0.015, ox + s * 0.13, 0.937, 0.02 + q * 0.1, 'metal', 0x55504a, { s: 9 }); }
    caydanlik(K, ox - 0.13, 0.95, -0.08, 0.9);
    K.torna([[0.001, 0], [0.1, 0], [0.105, 0.11], [0.112, 0.115], [0.112, 0.125], [0.001, 0.14]], ox + 0.13, 0.95, 0.12, 'metal', 0xa8453a, { s: 14 });
    /* ufak tefek */
    for (let i = 0; i < 3; i++) K.torna([[0.001, 0], [0.05, 0], [0.055, 0.12], [0.05, 0.13], [0.001, 0.14]], ex + 0.5 + i * 0.13, 0.88, -0.17, 'saten', [0xb5402f, 0xe2d3a5, 0x41665a][i], { s: 12 });
    K.kutu(0.26, 0.018, 0.17, ex + 0.62, 0.89, 0.12, 'ahsap', 0xc4965a); K.kure(1, ex + 0.62, 0.935, 0.12, 'duz', 0xc88a45, { o: [0.11, 0.045, 0.055], s: 9 });
    C(0, 0.44, 0, g, 0.88, 0.6); esyaYaz(b, K, 'musluk', [ex, 1.115, -0.03], { dus: 0.222 }); esyaYaz(b, K, 'ocak', [ox - 0.13, 0.95, -0.08]);
  });
}
export function buzdolabi(b, x, z, ry = 0, o = {}) {
  koy(b, x, z, ry, o, (K, C) => { K.kutu(0.62, 1.66, 0.6, 0, 0.86, 0, 'parlak', 0xe9ebe6); K.kutu(0.6, 0.46, 0.03, 0, 1.45, 0.31, 'parlak', 0xf1f2ee).kutu(0.6, 1.12, 0.03, 0, 0.63, 0.31, 'parlak', 0xf1f2ee); K.kutu(0.025, 0.24, 0.035, -0.25, 1.4, 0.34, 'metal', krom).kutu(0.025, 0.36, 0.035, -0.25, 0.98, 0.34, 'metal', krom); K.kutu(0.09, 0.07, 0.004, 0.12, 1.52, 0.328, 'saten', 0xd8463a); K.kutu(0.1, 0.13, 0.004, 0.02, 1.0, 0.328, 'saten', 0xf0e2a0); C(0, 0.85, 0, 0.62, 1.7, 0.62); esyaYaz(b, K, 'buzdolabi', [0, 1.0, 0.33]); });
}
export function lavabo(b, x, z, ry = 0, o = {}) {
  koy(b, x, z, ry, o, (K, C) => { K.torna([[0.001, 0.7], [0.12, 0.7], [0.22, 0.8], [0.25, 0.84], [0.235, 0.845], [0.2, 0.8], [0.1, 0.75], [0.001, 0.74]], 0, 0, 0, 'parlak', 0xf0f1ec, { s: 16, o: [1, 1, 0.82] }); K.silindir(0.06, 0.09, 0.7, 0, 0.35, -0.03, 'parlak', 0xf0f1ec, { s: 12 }); K.boru([[0, 0.83, -0.16], [0, 0.95, -0.16], [0, 0.95, -0.05]], 0.012, 'metal', krom); if (o.ayna !== false) { K.kutu(0.5, 0.65, 0.02, 0, 1.5, -0.2, 'cila', ahK); K.kutu(0.44, 0.59, 0.006, 0, 1.5, -0.186, 'parlak', 0xa9bcc2); } C(0, 0.42, 0, 0.5, 0.85, 0.4); esyaYaz(b, K, 'musluk', [0, 0.945, -0.05], { lavabo: true, dus: 0.17 }); });
}
export function alaturka(b, x, z, ry = 0) {
  koy(b, x, z, ry, {}, (K, C) => { K.torna([[0.001, 0], [0.15, 0], [0.13, 0.2], [0.19, 0.38], [0.2, 0.4], [0.15, 0.4], [0.1, 0.3], [0.001, 0.28]], 0, 0, 0, 'parlak', 0xf0f1ec, { s: 14, o: [0.9, 1, 1.15] }); K.simit(0.165, 0.022, 0, 0.415, 0.01, 'parlak', 0xf6f6f2, { rx: PI / 2, s: 16 }); K.kutu(0.38, 0.34, 0.16, 0, 0.62, -0.26, 'parlak', 0xf0f1ec); K.kutu(0.05, 0.02, 0.03, 0, 0.8, -0.25, 'metal', krom); C(0, 0.38, -0.08, 0.4, 0.76, 0.6); esyaYaz(b, K, 'klozet', [0, 0.78, -0.25]); });
}

/* ---------------- küçük parçalar (K üzerinde) ---------------- */
export function caydanlik(K, x, y, z, o = 1, renk = 0xb9bdba) {
  K.it(x, y, z, 0, 0, 0, o);
  K.torna([[0.001, 0], [0.1, 0], [0.115, 0.03], [0.1, 0.12], [0.06, 0.14]], 0, 0, 0, 'metal', renk, { s: 14 }); K.boru([[0.09, 0.05, 0], [0.15, 0.08, 0], [0.18, 0.14, 0]], 0.012, 'metal', renk, { s: 7 }); K.boru([[-0.09, 0.11, 0], [-0.17, 0.12, 0], [-0.16, 0.03, 0]], 0.01, 'duz', 0x26221f, { s: 6 });
  K.torna([[0.001, 0.14], [0.06, 0.14], [0.078, 0.17], [0.068, 0.23], [0.045, 0.245], [0.012, 0.255], [0.012, 0.275], [0.001, 0.28]], 0, 0, 0, 'parlak', 0xd8d3c4, { s: 14 }); K.boru([[0.06, 0.18, 0], [0.1, 0.2, 0], [0.12, 0.24, 0]], 0.009, 'parlak', 0xd8d3c4, { s: 6 }); K.boru([[-0.065, 0.22, 0], [-0.12, 0.22, 0], [-0.115, 0.17, 0]], 0.008, 'parlak', 0xd8d3c4, { s: 6 });
  K.cek();
}
export function semaver(K, x, y, z, o = 1) {
  const p = 0xc49a45; K.it(x, y, z, 0, 0, 0, o);
  K.torna([[0.001, 0], [0.15, 0], [0.15, 0.025], [0.08, 0.05], [0.07, 0.1], [0.16, 0.16], [0.18, 0.28], [0.17, 0.42], [0.12, 0.49], [0.07, 0.51], [0.07, 0.58], [0.1, 0.6], [0.1, 0.62], [0.001, 0.62]], 0, 0, 0, 'metal', p, { s: 20 });
  for (const s of [-1, 1]) K.simit(0.055, 0.011, s * 0.21, 0.34, 0, 'metal', p, { s: 12, ry: 0 });
  K.boru([[0, 0.2, 0.15], [0, 0.2, 0.25], [0, 0.15, 0.26]], 0.013, 'metal', p); K.kutu(0.07, 0.012, 0.018, 0, 0.235, 0.21, 'metal', p);
  K.torna([[0.001, 0], [0.07, 0], [0.085, 0.05], [0.07, 0.11], [0.015, 0.13], [0.001, 0.15]], 0, 0.62, 0, 'parlak', 0xe6e0cf, { s: 14 }); K.boru([[0.07, 0.66, 0], [0.12, 0.69, 0], [0.14, 0.74, 0]], 0.01, 'parlak', 0xe6e0cf, { s: 6 });
  K.cek();
}
export function cayBardagi(K, x, y, z, dolu = true) {
  K.torna([[0.001, 0], [0.042, 0.002], [0.048, 0.008], [0.001, 0.005]], x, y, z, 'parlak', 0xf4efe2, { s: 12 });
  if (dolu) K.torna([[0.001, 0.008], [0.019, 0.008], [0.023, 0.03], [0.0175, 0.05], [0.022, 0.068], [0.001, 0.068]], x, y, z, 'parlak', 0x8c2a10, { s: 10 });
  K.torna([[0.02, 0.007], [0.0245, 0.03], [0.019, 0.05], [0.025, 0.08]], x, y, z, 'cam', 0xe8f0f0, { s: 10 });
}
export function tabak(K, x, y, z, r = 0.11, icerik = null) {
  K.torna([[0.001, 0.004], [r * 0.6, 0.004], [r, 0.018], [r, 0.022], [r * 0.6, 0.009], [0.001, 0.009]], x, y, z, 'parlak', 0xf4f2ea, { s: 14 });
  if (icerik) for (let i = 0; i < 6; i++) { const a = i * 1.05; K.kure(r * 0.22, x + Math.cos(a) * r * 0.38, y + 0.02, z + Math.sin(a) * r * 0.38, 'saten', icerik, { s: 6 }); }
}
export function ekmek(K, x, y, z, ry = 0, o = 1) { K.kure(1, x, y + 0.045 * o, z, 'duz', 0xc48a45, { o: [0.17 * o, 0.05 * o, 0.065 * o], ry, s: 10 }); for (let i = -1; i <= 1; i++) K.kutu(0.012, 0.008, 0.07 * o, x + Math.cos(ry) * i * 0.07 * o, y + 0.092 * o, z - Math.sin(ry) * i * 0.07 * o, 'duz', 0xe7c48c, { ry: ry + 0.5 }); }
export function simit(K, x, y, z) { K.simit(0.055, 0.017, x, y + 0.017, z, 'duz', 0xa9662a, { rx: PI / 2, s: 14, k: 6 }); }
export function tup(b, x, z, o = {}) { koy(b, x, z, 0, o, (K, C) => { K.torna([[0.001, 0], [0.14, 0], [0.155, 0.05], [0.155, 0.4], [0.12, 0.5], [0.04, 0.53], [0.04, 0.58], [0.001, 0.58]], 0, 0, 0, 'saten', o.renk ?? 0x3a77b0, { s: 16 }); K.simit(0.08, 0.012, 0, 0.6, 0, 'metal', 0x7d8c94, { rx: PI / 2, s: 14 }); C(0, 0.3, 0, 0.3, 0.6, 0.3); }); }

/* ---------------- ısıtma, aydınlatma, duvar ---------------- */
export function soba(b, x, z, tavan, o = {}) {
  koy(b, x, z, o.ry ?? 0, o, (K, C) => {
    K.kutu(0.75, 0.012, 0.75, 0, 0.008, 0, 'metal', 0x8b8578); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; K.cubuk([Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], [Math.cos(a) * 0.17, 0.14, Math.sin(a) * 0.17], 0.018, 'metal', 0x2a2a29); }
    K.torna([[0.001, 0.13], [0.2, 0.13], [0.23, 0.17], [0.21, 0.24], [0.235, 0.32], [0.24, 0.62], [0.215, 0.68], [0.25, 0.72], [0.25, 0.75], [0.001, 0.76]], 0, 0, 0, 'saten', o.renk ?? 0x5b2f22, { s: 18 });
    for (const y of [0.24, 0.5, 0.71]) K.simit(0.243, 0.009, 0, y, 0, 'metal', 0xb9a36a, { rx: PI / 2, s: 18, k: 5 });
    K.kutu(0.2, 0.17, 0.03, 0, 0.42, 0.235, 'metal', 0x2a2a29); K.kutu(0.14, 0.05, 0.01, 0, 0.4, 0.253, 'isik', 0xff7a22); K.kutu(0.05, 0.02, 0.05, 0.08, 0.48, 0.255, 'metal', krom);
    K.cubuk([0, 0.76, -0.12], [0, tavan - 0.5, -0.12], 0.06, 'metal', 0x77756d, { s: 12 }); K.boru([[0, tavan - 0.55, -0.12], [0, tavan - 0.42, -0.16], [0, tavan - 0.4, -0.6]], 0.06, 'metal', 0x77756d, { s: 10 });
    for (let y = 1.2; y < tavan - 0.6; y += 0.6) K.simit(0.063, 0.008, 0, y, -0.12, 'metal', 0x908e84, { rx: PI / 2, s: 12, k: 4 });
    caydanlik(K, 0.04, 0.76, 0.04, 0.85); C(0, 0.4, 0, 0.5, 0.8, 0.5); esyaYaz(b, K, 'soba', [0, 0.45, 0.24]);
  });
}
export function lamba(b, x, y, z, o = {}) {
  const K = b.i, d = o.sark ?? 0.45;
  if (o.floresan) { K.it(x, y - 0.06, z, o.ry ?? 0); K.kutu(1.25, 0.05, 0.16, 0, 0.03, 0, 'saten', 0xe4e6e0); for (const s of [-1, 1]) K.cubuk([-0.58, -0.01, s * 0.04], [0.58, -0.01, s * 0.04], 0.014, 'isik', 0xe9f1ea, { s: 6 }); K.cek(); }
  else if (o.ciplak) { K.cubuk([x, y - d, z], [x, y, z], 0.006, 'duz', 0x1c1b1a, { s: 4 }); K.silindir(0.02, 0.024, 0.06, x, y - d, z, 'duz', 0x1c1b1a, { s: 8 }); K.kure(0.045, x, y - d - 0.06, z, 'isik', 0xffd9a0, { s: 9 }); }
  else { K.cubuk([x, y - d, z], [x, y, z], 0.006, 'duz', 0x1c1b1a, { s: 4 }); K.silindir(0.05, 0.05, 0.02, x, y - 0.01, z, 'cila', ahK); K.torna([[0.03, 0.14], [0.12, 0.08], [0.18, 0], [0.175, -0.004], [0.115, 0.07], [0.03, 0.13]], x, y - d - 0.08, z, 'saten', o.renk ?? 0xd9c49a, { s: 16 }); K.kure(0.045, x, y - d - 0.04, z, 'isik', 0xffd9a0, { s: 9 }); }
  if (!o.floresan) { K.it(x, y - d - (o.ciplak ? 0.06 : 0.04), z); esyaYaz(b, K, 'lamba', [0, 0, 0], { menzil: 2.6 }); K.cek(); }
  if (o.isik !== false) b.isik(x, y - (o.floresan ? 0.25 : d + 0.2), z, { guc: o.guc ?? 5, menzil: o.menzil ?? 9, renk: o.floresan ? 0xf0f3e6 : 0xffd2a0 });
}
export function tv(b, x, z, ry = 0, o = {}) {
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(1.1, 0.48, 0.42, 0, 0.26, 0, 'cila', ah); for (const s of [-1, 1]) { K.kutu(0.5, 0.36, 0.015, s * 0.26, 0.26, 0.215, 'cila', ahK); K.kure(0.014, s * 0.05, 0.28, 0.23, 'metal', 0xc2ab6a, { s: 6 }); }
    K.kutu(0.62, 0.46, 0.34, 0, 0.75, 0, 'saten', 0x2b2927, { daralt: 0.03 }); K.kutu(0.46, 0.36, 0.02, -0.055, 0.76, 0.175, 'parlak', 0x39444a); for (let i = 0; i < 3; i++) K.silindir(0.018, 0.018, 0.02, 0.25, 0.86 - i * 0.07, 0.178, 'metal', krom, { rx: PI / 2, s: 9 }); for (let i = 0; i < 5; i++) K.kutu(0.07, 0.006, 0.006, 0.25, 0.66 - i * 0.015, 0.176, 'duz', 0x0e0e0e);
    for (const s of [-1, 1]) K.cubuk([s * 0.03, 0.98, 0], [s * 0.22, 1.32, 0], 0.005, 'metal', krom, { s: 4 });
    K.kutu(0.5, 0.006, 0.3, 0, 0.985, 0, 'kumas', 0xf2ecd8); C(0, 0.5, 0, 1.1, 1.0, 0.42); esyaYaz(b, K, 'tv', [-0.055, 0.76, 0.187], { menzil: 3.6 });
  });
}
/** Duvar saati, çerçeve, takvim: duvar ekseninde (ön +Z). */
export function saat(K, x, y, z, ry = 0) {
  K.it(x, y, z, ry); K.torna([[0.001, 0], [0.15, 0], [0.16, 0.02], [0.15, 0.035], [0.135, 0.03]], 0, 0, 0, 'cila', ahK, { rx: PI / 2, s: 20 });
  K.silindir(0.137, 0.137, 0.004, 0, 0, 0.028, 'saten', 0xf5f0e0, { rx: PI / 2, s: 20 }); for (let i = 0; i < 12; i++) { const a = i * PI / 6; K.kutu(0.008, i % 3 ? 0.016 : 0.03, 0.003, Math.sin(a) * 0.115, Math.cos(a) * 0.115, 0.032, 'duz', 0x1a1a1a, { rz: -a }); }
  K.kutu(0.01, 0.075, 0.003, 0.028, 0.02, 0.034, 'duz', 0x1a1a1a, { rz: -0.95 }); K.kutu(0.007, 0.105, 0.003, -0.02, 0.045, 0.036, 'duz', 0x1a1a1a, { rz: 0.42 }); K.cek();
}
export function cerceve(K, x, y, z, ry, g, h, no = 0) {
  no %= 4;
  const uv = atlasCiz('resim' + (no % 4), 160, 120, (c, w, hh) => {
    const gk = c.createLinearGradient(0, 0, 0, hh), P = [['#e9b77a', '#f6e3b8'], ['#86aac4', '#dfe8ea'], ['#c47d62', '#f1cfa0'], ['#6f8fa0', '#cddbd2']][no % 4]; gk.addColorStop(0, P[0]); gk.addColorStop(0.7, P[1]); c.fillStyle = gk; c.fillRect(0, 0, w, hh);
    for (let k = 0; k < 3; k++) { c.fillStyle = [['#8a6a58', '#5e5a44', '#3e4a2c'], ['#6c7f8a', '#5a6f52', '#3c5230'], ['#7d4c42', '#60493a', '#4a4228'], ['#5a6c72', '#4a5f50', '#33483a']][no % 4][k]; c.beginPath(); c.moveTo(0, hh); for (let i = 0; i <= 16; i++) c.lineTo(i * w / 16, hh * (0.48 + k * 0.15) + Math.sin(i * (0.7 + k * 0.3) + no * 2 + k) * hh * 0.09); c.lineTo(w, hh); c.fill(); }
    if (no % 2) { c.fillStyle = '#c8b48a'; c.fillRect(w * 0.6, hh * 0.62, 20, 16); c.fillStyle = '#9a4a34'; c.beginPath(); c.moveTo(w * 0.58, hh * 0.62); c.lineTo(w * 0.6 + 10, hh * 0.5); c.lineTo(w * 0.6 + 24, hh * 0.62); c.fill(); }
  });
  K.it(x, y, z, ry); K.kutu(g + 0.06, h + 0.06, 0.025, 0, 0, 0.012, 'cila', ahK); K.yaprak(g, h, 0, 0, 0.0265, 'atlas', 0xffffff, { uv }); K.cek();
}
export function haliUV(no = 0) {
  no %= 4;
  return atlasCiz('hali' + (no % 4), 256, 160, (c, w, h) => {
    const P = [['#7e1d1a', '#d9b56a', '#23305a', '#efe0bc'], ['#8a2f22', '#e2c27a', '#3d5a3a', '#f2e6c8'], ['#27365e', '#c98a4a', '#7e1d1a', '#e9dcc0'], ['#5a2a3a', '#d8a85a', '#2f5a5a', '#f0e2c0']][no % 4];
    c.fillStyle = P[0]; c.fillRect(0, 0, w, h); c.lineWidth = 7; c.strokeStyle = P[1]; c.strokeRect(10, 10, w - 20, h - 20); c.lineWidth = 3; c.strokeStyle = P[2]; c.strokeRect(20, 20, w - 40, h - 40);
    for (let i = 0; i < 22; i++) { c.fillStyle = i % 2 ? P[3] : P[1]; const x = 16 + i * (w - 32) / 21; c.fillRect(x - 2, 13, 5, 5); c.fillRect(x - 2, h - 18, 5, 5); }
    const elmas = (x, y, a, b, r) => { c.fillStyle = r; c.beginPath(); c.moveTo(x - a, y); c.lineTo(x, y - b); c.lineTo(x + a, y); c.lineTo(x, y + b); c.fill(); };
    for (const x of [w * 0.27, w * 0.5, w * 0.73]) { elmas(x, h / 2, 34, 48, P[1]); elmas(x, h / 2, 27, 39, P[2]); elmas(x, h / 2, 17, 26, P[3]); elmas(x, h / 2, 9, 14, P[0]); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${i % 2 ? '0,0,0' : '255,240,200'},.07)`; c.fillRect(Math.random() * w, Math.random() * h, 12, 1); }
  });
}
export function hali(b, x, z, g, d, no = 0, ry = 0, y = 0) { const K = b.i; K.it(x, y, z, ry); K.kutu(g, 0.012, d, 0, 0.007, 0, 'kumas', 0x6a1f1c); K.yaprak(g - 0.02, d - 0.02, 0, 0.0145, 0, 'atlas', 0xffffff, { rx: -PI / 2, uv: haliUV(no) }); for (const s of [-1, 1]) for (let i = 0; i < d / 0.06; i++) K.kutu(0.07, 0.004, 0.012, s * (g / 2 + 0.03), 0.004, -d / 2 + 0.03 + i * 0.06, 'duz', 0xe6dcc0); K.cek(); }
export function saksi(b, x, z, o = {}) {
  koy(b, x, z, 0, { eng: false, ...o }, (K) => { esyaYaz(b, K, 'saksi', [0, (o.h ?? 0.3) + 0.08, 0], { menzil: 1.9 }); const h = o.h ?? 0.3; K.torna([[0.001, 0], [h * 0.36, 0], [h * 0.48, h * 0.8], [h * 0.54, h * 0.82], [h * 0.54, h], [h * 0.46, h], [h * 0.44, h * 0.9], [0.001, h * 0.88]], 0, 0, 0, 'duz', o.renk ?? 0xa2583a, { s: 14 }); const n = o.n ?? 12, L = o.boy ?? 0.5; for (let i = 0; i < n; i++) { const a = i * 2.4, e = 0.35 + (i % 4) * 0.2, k = L * (0.7 + (i % 3) * 0.15); K.kutu(0.055, k, 0.006, Math.cos(a) * 0.05 + Math.cos(a) * Math.sin(e) * k / 2, h * 0.9 + Math.cos(e) * k / 2, Math.sin(a) * 0.05 + Math.sin(a) * Math.sin(e) * k / 2, 'saten', i % 2 ? 0x4c7a38 : 0x3c6630, { ry: -a + PI / 2, rx: e, daralt: 0.75 }); } });
}

/* ---------------- askerî ---------------- */
export function tufekRafi(b, x, z, ry = 0, n = 6, o = {}) {
  const g = n * 0.17 + 0.2;
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(g, 0.12, 0.4, 0, 0.06, 0, 'cila', 0x55603f); K.kutu(g, 1.35, 0.03, 0, 0.72, -0.18, 'cila', 0x5f6a47); for (const s of [-1, 1]) K.kutu(0.04, 1.4, 0.4, s * g / 2, 0.7, 0, 'cila', 0x55603f);
    K.kutu(g, 0.05, 0.12, 0, 0.98, -0.1, 'cila', 0x4a5438);
    for (let i = 0; i < n; i++) { K.it(-g / 2 + 0.18 + i * 0.17, 0.12, 0.05, 0, -0.13); tufekSilueti(K, i % 3); K.cek(); }
    C(0, 0.7, 0, g, 1.4, 0.4);
  });
}
/** Dik duran tüfek (dipçik altta), 0.95 m. */
export function tufekSilueti(K, tip = 0) {
  const k = 0x1f2123, a = tip === 1 ? 0x6a4526 : 0x26282a, m = tip === 1 ? 'cila' : 'saten';
  K.profil([[-0.055, 0], [0.05, 0], [0.028, 0.24], [-0.022, 0.24]], 0.034, 0, 0, 0, m, a, { ry: PI / 2 });
  K.kutu(0.04, 0.24, 0.06, 0, 0.34, 0, 'metal', k); K.kutu(0.03, 0.1, 0.05, 0, 0.27, 0.05, m, a, { rx: 0.9 });
  K.kutu(0.026, 0.06, 0.16, 0, 0.38, 0.09, 'metal', 0x2a2c2e, { rx: tip === 1 ? 0.35 : 0.12 }); K.kutu(0.042, 0.22, 0.045, 0, 0.56, 0.002, m, a);
  K.cubuk([0, 0.45, -0.004], [0, 0.95, -0.004], 0.0095, 'metal', k, { s: 7 }); K.kutu(0.012, 0.05, 0.03, 0, 0.88, -0.02, 'metal', k); K.silindir(0.014, 0.014, 0.05, 0, 0.94, -0.004, 'metal', k, { s: 7 });
  if (tip === 2) { K.cubuk([0, 0.32, -0.055], [0, 0.48, -0.055], 0.017, 'metal', k, { s: 9 }); } else K.kutu(0.02, 0.05, 0.03, 0, 0.42, -0.045, 'metal', k);
}
export function cephaneSandigi(b, x, z, ry = 0, o = {}) {
  const g = o.g ?? 0.92, h = o.h ?? 0.4, d = o.d ?? 0.46, r = o.renk ?? 0x59633f;
  koy(b, x, z, ry, o, (K, C) => {
    for (let q = 0; q < (o.kat ?? 1); q++) {
      const y = q * (h + 0.01), kay = q % 2 ? 0.03 : 0;
      K.kutu(g, h, d, kay, y + h / 2, 0, 'tahta', r, { dip: 0.8 }); for (const s of [-1, 1]) { K.kutu(0.06, h + 0.008, d + 0.03, kay + s * (g / 2 - 0.12), y + h / 2, 0, 'cila', r); K.boru([[kay + s * (g / 2 + 0.01), y + h * 0.7, -0.09], [kay + s * (g / 2 + 0.05), y + h * 0.6, 0], [kay + s * (g / 2 + 0.01), y + h * 0.7, 0.09]], 0.01, 'duz', 0xb9a26a, { s: 5, n: 8 }); K.kutu(0.05, 0.08, 0.015, kay + s * g * 0.2, y + h * 0.82, d / 2 + 0.008, 'metal', 0x8c8a7a); }
      K.kutu(g + 0.01, 0.012, d + 0.012, kay, y + h * 0.8, 0, 'duz', 0x2b3020);
      const uv = atlasCiz('muh' + (o.yazi ?? '5.56'), 256, 64, (c, w, hh) => { c.fillStyle = '#4c5636'; c.fillRect(0, 0, w, hh); c.fillStyle = '#e6d690'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText(o.yazi ?? '5.56×45  840 FŞ', w / 2, 30); c.font = '15px Arial'; c.fillText('PARTİ 26-114 · KURU TUTUN', w / 2, 52); });
      K.yaprak(g * 0.5, h * 0.34, kay, y + h * 0.42, d / 2 + 0.003, 'atlas', 0xffffff, { uv });
    }
    const T = (o.kat ?? 1) * (h + 0.01); C(0, T / 2, 0, g, T, d);
  });
}
export function varil(b, x, z, o = {}) { koy(b, x, z, o.ry ?? 0, o, (K, C) => { K.torna([[0.001, 0], [0.28, 0], [0.29, 0.02], [0.28, 0.04], [0.28, 0.29], [0.295, 0.31], [0.28, 0.33], [0.28, 0.58], [0.295, 0.6], [0.28, 0.62], [0.28, 0.86], [0.29, 0.88], [0.27, 0.885], [0.265, 0.865], [0.001, 0.865]], 0, 0, 0, 'boyaSac', o.renk ?? 0x55603f, { s: 18 }); K.silindir(0.035, 0.035, 0.02, 0.15, 0.875, 0, 'metal', 0x9a988c, { s: 9 }); C(0, 0.44, 0, 0.54, 0.88, 0.54); }); }
export function cuval(b, x, z, ry = 0, o = {}) { koy(b, x, z, ry, { eng: false, ...o }, (K) => { K.kure(1, 0, 0.16, 0, 'kumas', o.renk ?? 0xc2ab7e, { o: [0.42, 0.17, 0.25], s: 11 }); for (const s of [-1, 1]) K.kure(1, s * 0.4, 0.17, 0, 'kumas', o.renk ?? 0xc2ab7e, { o: [0.06, 0.05, 0.12], s: 6 }); }); }
/** Kum torbası örgüsü: n uzunluk, k sıra. */
/* Kum torbası: uçları dikişli, altı basık, ortası şişkin çuval.
   Üç ayrı kalıp var; aynı torba yan yana gelmesin. */
let torbaKalip = null;
function torbaGeo(n) {
  torbaKalip ??= [0, 1, 2].map((t) => {
    const g = new THREE.SphereGeometry(1, 10, 7).rotateZ(Math.PI / 2), p = g.attributes.position, us = (v, k) => Math.sign(v) * Math.abs(v) ** k;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), uc = Math.abs(x) ** 5;
      const sis = 1 - uc * 0.42 + Math.sin(x * 3.1 + t * 2) * 0.05, kir = Math.sin(x * 11 + z * 5 + t * 1.7) * 0.05 * (1 - uc);
      p.setXYZ(i, us(x, 0.62) * 0.305 + Math.sin(z * 4 + t) * 0.008, (us(y, 0.72) * sis + kir) * (y < 0 ? 0.080 : 0.098), us(z, 0.6) * 0.178 * (1 - uc * 0.14) + kir * 0.05);
    }
    g.computeVertexNormals(); return g;
  });
  return torbaKalip[n % 3];
}
/** Duvar: n torba enine, k kat; sıralar şaşırtmalı, iki uç enine torbayla kilitli. */
export function kumTorbasi(K, x, y, z, ry, n, k, renk = 0xa8946c) {
  const R = new THREE.Color();
  K.it(x, y, z, ry);
  for (let q = 0; q < k; q++) for (let i = 0; i < n - (q % 2); i++) {
    const v = ((i * 7 + q * 13) % 9) / 9, w = ((i * 5 + q * 11) % 7) / 7, c = R.set(renk).multiplyScalar(0.72 + v * 0.36), dip = [c.r, c.g, c.b];
    K.ekle(torbaGeo(i + q * 2), 'kumas', (px, py, pz, a, b) => { const g = (0.62 + 0.38 * Math.min(1, Math.max(0, b + 0.75))) * (Math.abs(px) > 0.27 ? 0.78 : 1); return [dip[0] * g, dip[1] * g, dip[2] * g * (0.94 + w * 0.08)]; },
      yerlestir((i - (n - 1 - (q % 2)) / 2) * 0.55 + (w - 0.5) * 0.03, 0.082 + q * 0.155, (v - 0.5) * 0.05, (v - 0.5) * 0.14 + (i % 2 ? Math.PI : 0), 0, (w - 0.5) * 0.06));
  }
  K.cek();
}
export function haritaUV() {
  return atlasCiz('harita', 320, 220, (c, w, h) => {
    c.fillStyle = '#d8cba2'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.strokeStyle = `rgba(122,84,44,${0.25 + (i % 3) * 0.12})`; c.lineWidth = 1; c.beginPath(); for (let a = 0; a <= 40; a++) { const t = a / 40 * 6.283, r = 14 + i * 11 + Math.sin(t * 3 + i) * 7; c.lineTo(w * 0.32 + Math.cos(t) * r * 1.4, h * 0.42 + Math.sin(t) * r); } c.stroke(); }
    c.strokeStyle = '#3f6f96'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(i * w / 20, h * 0.78 + Math.sin(i * 0.8) * 9); c.stroke();
    c.strokeStyle = '#a02018'; c.lineWidth = 4; c.setLineDash([12, 6]); c.beginPath(); c.moveTo(0, h * 0.22); c.lineTo(w, h * 0.17); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(40,40,40,.25)'; c.lineWidth = 1; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8, h); c.moveTo(0, i * h / 6); c.lineTo(w, i * h / 6); c.stroke(); }
    for (const [x, y, r] of [[0.2, 0.3, '#a02018'], [0.55, 0.26, '#a02018'], [0.72, 0.5, '#1d3f8a'], [0.4, 0.6, '#1d3f8a'], [0.85, 0.35, '#a02018']]) { c.fillStyle = r; c.fillRect(x * w - 5, y * h - 4, 11, 8); }
    c.fillStyle = '#4a3218'; c.font = 'bold 13px Arial'; c.fillText('KORHARTU · 1/25.000', 10, h - 9);
  });
}
export function haritaPanosu(K, x, y, z, ry, g = 1.6) { const h = g * 0.69; K.it(x, y, z, ry); K.kutu(g + 0.08, h + 0.08, 0.03, 0, 0, 0.015, 'cila', ahK); K.yaprak(g, h, 0, 0, 0.032, 'atlas', 0xffffff, { uv: haritaUV() }); K.cek(); }
export function telsizMasasi(b, x, z, ry = 0, o = {}) {
  masa(b, x, z, ry, { g: 1.5, d: 0.7, renk: 0x5e6846, ...o, ust: (K, h) => {
    K.kutu(0.5, 0.3, 0.32, -0.38, h + 0.15, -0.08, 'saten', 0x4a5438); K.kutu(0.46, 0.26, 0.01, -0.38, h + 0.15, 0.083, 'saten', 0x353c2a); for (let i = 0; i < 4; i++) K.silindir(0.02, 0.024, 0.02, -0.54 + i * 0.1, h + 0.08, 0.095, 'duz', 0x17181a, { rx: PI / 2, s: 9 }); K.kutu(0.13, 0.07, 0.006, -0.45, h + 0.2, 0.09, 'isik', 0xffb75a); for (let i = 0; i < 5; i++) K.kutu(0.13, 0.006, 0.006, -0.28, h + 0.17 + i * 0.016, 0.09, 'duz', 0x0e0f10);
    K.cubuk([-0.6, h + 0.3, -0.2], [-0.62, h + 1.0, -0.22], 0.006, 'metal', 0x6d6d66, { s: 5 }); K.boru([[-0.2, h + 0.06, 0.09], [-0.05, h + 0.02, 0.2], [0.02, h + 0.01, 0.12], [0.06, h + 0.03, 0.05]], 0.008, 'duz', 0x17181a, { s: 5, n: 14 }); K.kutu(0.05, 0.035, 0.16, 0.09, h + 0.02, 0.0, 'duz', 0x1d1e20);
    K.kutu(0.24, 0.015, 0.32, 0.38, h + 0.008, 0.03, 'saten', 0xeee6cc, { ry: 0.12 }); K.cubuk([0.3, h + 0.022, 0.1], [0.44, h + 0.022, 0.14], 0.005, 'saten', 0xc9a030, { s: 5 }); cayBardagi(K, 0.6, h, -0.14); esyaYaz(b, K, 'radyo', [-0.38, h + 0.16, 0.08]);
  } });
}
export function dosyaDolabi(b, x, z, ry = 0, o = {}) { koy(b, x, z, ry, o, (K, C) => { esyaYaz(b, K, 'dosya', [0, 0.95, 0.29]); K.kutu(0.46, 1.3, 0.56, 0, 0.65, 0, 'saten', 0x7d8478, { dip: 0.85 }); for (let i = 0; i < 4; i++) { K.kutu(0.42, 0.29, 0.014, 0, 0.18 + i * 0.32, 0.286, 'saten', 0x8a9184); K.kutu(0.13, 0.02, 0.025, 0, 0.18 + i * 0.32, 0.3, 'metal', krom); K.kutu(0.1, 0.04, 0.004, 0, 0.25 + i * 0.32, 0.295, 'saten', 0xf1ecd8); } C(0, 0.65, 0, 0.46, 1.3, 0.56); }); }
export function ilacDolabi(b, x, z, ry = 0, o = {}) {
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(1.1, 0.7, 0.42, 0, 0.35, 0, 'saten', 0xeef0ea); for (const s of [-1, 1]) { K.kutu(0.5, 0.6, 0.012, s * 0.265, 0.35, 0.215, 'saten', 0xe2e6df); K.kutu(0.015, 0.1, 0.02, s * 0.05, 0.42, 0.23, 'metal', krom); }
    K.kutu(1.1, 1.25, 0.02, 0, 1.33, -0.2, 'saten', 0xe2e6df); for (const s of [-1, 1]) K.kutu(0.025, 1.25, 0.36, s * 0.54, 1.33, -0.02, 'saten', 0xeef0ea); K.kutu(1.1, 0.03, 0.38, 0, 1.96, -0.02, 'saten', 0xeef0ea);
    for (let k = 0; k < 3; k++) { K.kutu(1.05, 0.012, 0.32, 0, 0.71 + k * 0.4, -0.03, 'cam', 0xdceaee, { alfa: 0.6 }); rafDoldur(K, -0.5, 0.5, 0.72 + k * 0.4, 0.1, [['agrikesici', 'sargi', 'krem'], ['surup', 'tentur', 'vitamin'], ['sargi', 'tentur', 'agrikesici']][k], { sira: 1, bosluk: 0.18 }); }
    for (const s of [-1, 1]) K.yaprak(0.52, 1.2, s * 0.265, 1.33, 0.165, 'cam', 0xcfe2ea, { alfa: 0.16 }); K.kutu(0.16, 0.05, 0.004, 0, 1.96, 0.176, 'saten', 0xc22a26).kutu(0.05, 0.16, 0.004, 0, 1.96, 0.176, 'saten', 0xc22a26);
    C(0, 1, 0, 1.1, 2, 0.42); esyaYaz(b, K, 'ilac', [0, 1.3, 0.17]);
  });
}
/** Dükkân tezgâhı. */
export function tezgah(b, x, z, ry = 0, g = 2.2, o = {}) {
  const h = o.h ?? 0.96, d = o.d ?? 0.6, r = o.renk ?? ah;
  koy(b, x, z, ry, o, (K, C) => { K.kutu(g, h - 0.05, d - 0.06, 0, (h - 0.05) / 2, 0, o.mal ?? 'cila', r, { dip: 0.75 }); K.kutu(g + 0.06, 0.05, d + 0.04, 0, h - 0.025, 0, 'mermer', o.ust ?? 0xcfc8b8); const n = Math.max(1, Math.round(g / 0.7)); for (let i = 0; i < n; i++) K.kutu(g / n - 0.1, h * 0.62, 0.015, -g / 2 + (i + 0.5) * g / n, h * 0.46, d / 2 - 0.022, o.mal ?? 'cila', new THREE.Color(r).multiplyScalar(0.8).getHex()); K.kutu(g, 0.09, d - 0.02, 0, 0.045, 0, 'duz', 0x2b2622); C(0, h / 2, 0, g, h, d); o.uste?.(K, h); });
}
/** Camlı soğuk/pasta teşhir tezgâhı. */
export function teshir(b, x, z, ry = 0, g = 1.8, icerik, o = {}) {
  koy(b, x, z, ry, o, (K, C) => {
    K.kutu(g, 0.5, 0.7, 0, 0.25, 0, 'saten', o.renk ?? 0xe5e3da, { dip: 0.8 }); K.kutu(g, 0.05, 0.02, 0, 0.42, 0.355, 'metal', krom); K.kutu(g, 0.02, 0.66, 0, 0.51, 0, 'mermer', 0xe9e6de);
    for (const s of [-1, 1]) K.kutu(0.02, 0.62, 0.66, s * (g / 2 - 0.01), 0.82, 0, 'cam', 0xcfe2ea, { alfa: 0.2 }); K.kutu(g, 0.012, 0.42, 0, 1.14, -0.1, 'cam', 0xcfe2ea, { alfa: 0.25 }); K.yaprak(g, 0.62, 0, 0.83, 0.24, 'cam', 0xcfe2ea, { alfa: 0.18, rx: -0.38 }); K.kutu(g - 0.06, 0.01, 0.3, 0, 0.82, -0.12, 'cam', 0xdfeef2, { alfa: 0.4 }); K.kutu(g - 0.1, 0.02, 0.04, 0, 1.12, -0.05, 'isik', 0xfff0d0);
    icerik?.(K, 0.52, 0.83); C(0, 0.58, 0, g, 1.16, 0.7);
  });
}
export function terazi(K, x, y, z, ry = 0) { K.it(x, y, z, ry); K.kutu(0.3, 0.09, 0.3, 0, 0.045, 0, 'saten', 0x8a2f28); K.kutu(0.34, 0.015, 0.26, 0, 0.12, 0.03, 'metal', 0xcdd0cc); K.profil([[-0.12, 0], [0.12, 0], [0.1, 0.2], [-0.1, 0.2]], 0.08, 0, 0.09, -0.12, 'saten', 0x8a2f28); K.yaprak(0.17, 0.11, 0, 0.2, -0.078, 'saten', 0xf5f0dd); K.kutu(0.006, 0.09, 0.004, 0.01, 0.2, -0.075, 'duz', 0xb52a20, { rz: 0.4 }); K.cek(); }
export function yazarkasa(K, x, y, z, ry = 0) { K.it(x, y, z, ry); K.kutu(0.38, 0.12, 0.36, 0, 0.06, 0, 'saten', 0x3b3f42); K.kutu(0.36, 0.09, 0.012, 0, 0.055, 0.184, 'saten', 0x2a2d30); K.profil([[-0.16, 0.12], [0.16, 0.12], [0.02, 0.26], [-0.16, 0.26]], 0.34, 0, 0, 0, 'saten', 0x565b5e, { ry: -PI / 2 }); for (let i = 0; i < 12; i++) K.kutu(0.03, 0.012, 0.028, -0.1 + (i % 4) * 0.045, 0.175 + Math.floor(i / 4) * 0.03, 0.095 - Math.floor(i / 4) * 0.033, 'saten', i === 11 ? 0xc8342a : 0xe8e6dc, { rx: 0.75 }); K.kutu(0.2, 0.07, 0.02, 0.0, 0.31, -0.1, 'duz', 0x191b1d); K.kutu(0.15, 0.035, 0.004, 0.0, 0.31, -0.088, 'isik', 0x59e08a); K.cek(); }
void yerlestir;

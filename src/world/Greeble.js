/* ============================================================
   Greeble.js — YÜZEYİ DOLDURAN KÜÇÜK PARÇALAR

   Düz sac, düz duvar gözü inandırmaz. Buradaki parçalar gerçek
   bir işe yarar: sandık, vana, kablo kanalı, bağlantı kutusu,
   havalandırma, hortum demeti, cıvata dizisi, tutamak. `yuzey`
   bunları verilen dikdörtgene kurallı serper: önce paneller,
   sonra boru ve kanal hatları, kalan boşluğa kutular. Aynı tohum
   hep aynı düzeni verir.

   Yerel düzlem: x sağa, y yukarı, z yüzeyden dışarı.
   ============================================================ */
import { pahli } from './Kaporta.js';

const PI = Math.PI, KA = 0x1b1d1c, CEL = 0x8d928d, KROM = 0xb8bcb5;
export const zar = (t) => { let s = (Math.abs(Math.round(t * 7919)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/** Cıvata: altı köşe baş ve pul. */
export const civata = (K, x, y, z, r = 0.014, mal = 'metal', renk = CEL) => { K.torna([[r * 1.3, 0], [r, r * 0.35], [r * 0.9, r * 0.95], [0.0005, r]], x, y, z, mal, renk, { rx: PI / 2, s: 6 }); };
export const civataSira = (K, x0, y0, x1, y1, z, n, r = 0.012, renk = CEL) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5; civata(K, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z, r, 'metal', renk); } };
/** Pahlı, çevresi cıvatalı sac kapak. */
export function panel(K, x, y, g, h, z = 0, { renk = 0x59603f, kenar = 0x3a4029, mal = 'saten', mandal = true, civ = true } = {}) {
  pahli(K, g, h, 0.022, x, y, z + 0.009, mal, kenar, { pah: 0.008 }); pahli(K, g - 0.045, h - 0.045, 0.018, x, y, z + 0.024, mal, renk, { pah: 0.008 }); const a = g / 2 - 0.035, b = h / 2 - 0.035; if (civ) for (const [s, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) civata(K, x + s * a, y + q * b, z + 0.033, 0.009);
  if (mandal && g > 0.24) { pahli(K, 0.055, 0.085, 0.022, x + g / 2 - 0.085, y, z + 0.042, 'metal', 0x2c2f2b, { pah: 0.006 }); K.cubuk([x + g / 2 - 0.085, y - 0.02, z + 0.058], [x + g / 2 - 0.085, y + 0.03, z + 0.062], 0.008, 'metal', KROM, { s: 6 }); for (const q of [-1, 1]) K.silindir(0.012, 0.012, 0.07, x - g / 2 + 0.018, y + q * h * 0.3, z + 0.038, 'metal', CEL, { s: 8 }); }
}
/** Takım sandığı: kapak, menteşe, iki mandal, kulp. */
export function sandik(K, x, y, z, g, h, d, { renk = 0x59603f, kenar = 0x3a4029, ry = 0 } = {}) {
  K.it(x, y, z, ry); pahli(K, g, h, d, 0, 0, 0, 'saten', renk, { pah: 0.022 }); pahli(K, g + 0.014, h * 0.2, d + 0.014, 0, h * 0.4, 0, 'saten', kenar, { pah: 0.014 }); for (const s of [-1, 1]) { pahli(K, 0.05, 0.11, 0.024, s * g * 0.3, h * 0.27, d / 2 + 0.012, 'metal', 0x2c2f2b, { pah: 0.005 }); K.cubuk([s * g * 0.3 - 0.018, h * 0.21, d / 2 + 0.03], [s * g * 0.3 + 0.018, h * 0.21, d / 2 + 0.03], 0.007, 'metal', KROM, { s: 6 }); }
  K.boru([[-0.07, -h * 0.12, d / 2], [-0.07, -h * 0.12, d / 2 + 0.035], [0.07, -h * 0.12, d / 2 + 0.035], [0.07, -h * 0.12, d / 2]], 0.007, 'metal', CEL, { s: 6, n: 10 }); for (let i = 1; i < 4; i++) K.kutu(0.012, h * 0.62, 0.01, -g / 2 + g * i / 4, -h * 0.08, d / 2 + 0.003, 'saten', kenar); K.cek();
}
/** Izgaralı hava menfezi. */
export function menfez(K, x, y, g, h, z = 0, { renk = 0x474c41, n = Math.max(3, Math.round(h / 0.045)) } = {}) { pahli(K, g, h, 0.03, x, y, z + 0.012, 'saten', renk, { pah: 0.008 }); K.kutu(g - 0.05, h - 0.05, 0.006, x, y, z + 0.026, 'duz', 0x0d0e0d); for (let i = 0; i < n; i++) K.kutu(g - 0.05, 0.012, 0.03, x, y - h / 2 + 0.035 + (h - 0.07) * i / (n - 1), z + 0.034, 'saten', renk, { rx: 0.6 }); for (const s of [-1, 1]) civataSira(K, x + s * (g / 2 - 0.012), y - h * 0.38, x + s * (g / 2 - 0.012), y + h * 0.38, z + 0.028, 2, 0.007); }
/** Boru hattı: kelepçeli, dirsekli. N: [x,y] köşeler. */
export function hat(K, N, r = 0.028, z = 0.05, { renk = 0x6f7a80, mal = 'metal', ara = 0.55, vana = false } = {}) {
  for (let i = 0; i + 1 < N.length; i++) { const [a, b] = [N[i], N[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.hypot(dx, dy); if (u < 0.02) continue; const k = Math.min(r * 2.2, u * 0.4), ux = dx / u, uy = dy / u, ic = i > 0 ? k : 0, so = i + 2 < N.length ? k : 0; K.cubuk([a[0] + ux * ic, a[1] + uy * ic, z], [b[0] - ux * so, b[1] - uy * so, z], r, mal, renk, { s: 10 });
    for (let q = ara * 0.5; q < u; q += ara) { const x = a[0] + ux * q, y = a[1] + uy * q; K.kutu(Math.abs(uy) * r * 4 + 0.03, Math.abs(ux) * r * 4 + 0.03, 0.012, x, y, 0.008, 'metal', 0x3b3f3a); K.simit(r + 0.006, 0.006, x, y, z, 'metal', 0x3b3f3a, { ry: Math.abs(ux) > 0.5 ? PI / 2 : 0, rx: Math.abs(uy) > 0.5 ? PI / 2 : 0, s: 12, k: 5 }); }
    if (i + 2 < N.length) { const c = N[i + 2], ex = c[0] - b[0], ey = c[1] - b[1], e = Math.hypot(ex, ey) || 1; K.boru([[b[0] - ux * k, b[1] - uy * k, z], [b[0] - ux * k * 0.3, b[1] - uy * k * 0.3, z], [b[0] + ex / e * k * 0.3, b[1] + ey / e * k * 0.3, z], [b[0] + ex / e * k, b[1] + ey / e * k, z]], r, mal, renk, { s: 10, n: 8 }); } }
  if (vana) { const [a, b] = N, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; K.kure(r * 2.0, x, y, z, 'metal', 0x4a4f4a, { s: 12 }); K.cubuk([x, y, z], [x, y, z + r * 5], r * 0.45, 'metal', CEL); K.simit(r * 2.8, r * 0.4, x, y, z + r * 5, 'saten', 0xa8281c, { s: 18, k: 6 }); for (const s of [-1, 1]) K.cubuk([x - r * 2.8 * (s > 0 ? 1 : 0), y - r * 2.8 * (s > 0 ? 0 : 1), z + r * 5], [x + r * 2.8 * (s > 0 ? 1 : 0), y + r * 2.8 * (s > 0 ? 0 : 1), z + r * 5], r * 0.3, 'saten', 0xa8281c); }
}
/** Sarkan kablo ya da hortum demeti. */
export function hortum(K, a, b, { r = 0.014, n = 3, sark = 0.12, renk = [0x17191a, 0x17191a, 0x8a1f18] } = {}) { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * r * 2.4, m = [(a[0] + b[0]) / 2 + o, Math.min(a[1], b[1]) - sark * (1 + i * 0.13), (a[2] + b[2]) / 2 + o * 0.6]; K.boru([[a[0] + o, a[1], a[2]], [a[0] * 0.75 + b[0] * 0.25 + o, (a[1] + m[1]) / 2, a[2] * 0.75 + b[2] * 0.25], m, [a[0] * 0.25 + b[0] * 0.75 + o, (b[1] + m[1]) / 2, a[2] * 0.25 + b[2] * 0.75], [b[0] + o, b[1], b[2]]], r, 'duz', renk[i % renk.length], { s: 7, n: 18 }); } for (const p of [a, b]) K.silindir(r * n * 1.3, r * n * 1.3, 0.045, p[0], p[1], p[2], 'metal', CEL, { s: 12 }); }
/** Elektrik bağlantı kutusu: rakorlu. */
export function buat(K, x, y, z = 0, g = 0.16, h = 0.2, renk = 0x8d948f) { pahli(K, g, h, 0.07, x, y, z + 0.035, 'saten', renk, { pah: 0.014 }); pahli(K, g * 0.8, h * 0.8, 0.012, x, y, z + 0.073, 'saten', renk, { pah: 0.008 }); for (const [s, q] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) civata(K, x + s * g * 0.33, y + q * h * 0.33, z + 0.08, 0.006); for (const s of [-1, 0, 1]) K.silindir(0.014, 0.017, 0.04, x + s * g * 0.28, y - h / 2 - 0.015, z + 0.035, 'metal', 0x2c2f2b, { s: 10 }); }
/** Tırmanma tutamağı. */
export const tutamak = (K, x, y, g, z = 0, renk = 0x2c2f2b) => { K.boru([[x - g / 2, y, z], [x - g / 2, y, z + 0.07], [x + g / 2, y, z + 0.07], [x + g / 2, y, z]], 0.012, 'metal', renk, { s: 8, n: 12 }); };
/** Yedek bidon. */
export const bidon = (K, x, y, z, { ry = 0, renk = 0x5a6340 } = {}) => { K.it(x, y, z, ry); pahli(K, 0.34, 0.44, 0.15, 0, 0.22, 0, 'saten', renk, { pah: 0.035 }); for (const s of [-1, 1]) { K.cubuk([-0.11 * s, 0.09, 0.078], [0.11 * s, 0.35, 0.078], 0.009, 'saten', renk, { s: 5 }); } for (const q of [-0.045, 0, 0.045]) K.boru([[-0.09, 0.43, q], [-0.08, 0.485, q], [0.03, 0.485, q], [0.04, 0.43, q]], 0.009, 'saten', renk, { s: 6, n: 10 }); K.silindir(0.028, 0.032, 0.06, 0.12, 0.46, 0, 'metal', 0x2c2f2b, { rz: -0.4, s: 10 }); K.kutu(0.36, 0.02, 0.165, 0, 0.12, 0, 'kumas', 0x2a2b22); K.kutu(0.36, 0.02, 0.165, 0, 0.32, 0, 'kumas', 0x2a2b22); K.cek(); };

/**
 * Dikdörtgeni kurallı biçimde doldurur.
 * @param {{x?:number,y?:number,z?:number,ry?:number,g:number,h:number,tohum?:number,yog?:number,renk?:number,kenar?:number,boru?:number,stil?:'zirh'|'sanayi'|'duvar'}} o
 */
export function yuzey(K, { x = 0, y = 0, z = 0, ry = 0, g, h, tohum = 1, yog = 1, renk = 0x59603f, kenar = 0x3a4029, boru = 0x6f7a80, stil = 'zirh' }) {
  const r = zar(tohum + g * 13.7 + h * 5.1), dolu = [], bos = (a, b, w, t) => a - w / 2 > -g / 2 && a + w / 2 < g / 2 && b - t / 2 > -h / 2 && b + t / 2 < h / 2 && !dolu.some(([c, d, u, v]) => Math.abs(a - c) < (w + u) / 2 + 0.02 && Math.abs(b - d) < (t + v) / 2 + 0.02); K.it(x, y, z, ry);
  if (stil !== 'duvar') { /* panel dikişleri */ const n = Math.max(1, Math.round(g / (0.9 + r() * 0.5))); for (let i = 1; i < n; i++) { const a = -g / 2 + g * i / n + (r() - 0.5) * 0.08; K.kutu(0.016, h, 0.010, a, 0, 0.003, 'saten', kenar); if (r() < 0.6) civataSira(K, a - 0.035, -h * 0.42, a - 0.035, h * 0.42, 0.006, Math.max(3, Math.round(h / 0.22)), 0.007); } }
  /* boru ve kanal hatları */ const hn = Math.round(g * 0.32 * yog * (stil === 'sanayi' ? 1.7 : 1) + r()); for (let i = 0; i < hn; i++) { const rr = stil === 'sanayi' ? 0.022 + r() * 0.045 : 0.012 + r() * 0.012, a = (r() - 0.5) * g * 0.9, b = (r() - 0.5) * h * 0.8, c = Math.max(-g / 2 + 0.1, Math.min(g / 2 - 0.1, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * g * 0.35))); const L = r() < 0.55 ? [[a, -h / 2], [a, b], [c, b], [c, h / 2]] : [[a, h / 2], [a, b], [c, b]]; hat(K, L, rr, rr + 0.022, { renk: r() < 0.3 ? 0x7a3a22 : boru, vana: stil === 'sanayi' && r() < 0.4 }); dolu.push([a, 0, rr * 3, h], [(a + c) / 2, b, Math.abs(a - c), rr * 3]); }
  const n = Math.round(g * h * 2.1 * yog + 1); for (let i = 0, d = 0; i < n && d < n * 6; d++) { const t = r(), w = 0.18 + r() * 0.42, e = 0.16 + r() * Math.min(0.42, h * 0.5), a = (r() - 0.5) * (g - w), b = (r() - 0.5) * (h - e); if (!bos(a, b, w, e)) continue; dolu.push([a, b, w, e]); i++;
    if (t < 0.34) panel(K, a, b, w, e, 0, { renk, kenar }); else if (t < 0.52) menfez(K, a, b, w, e, 0, { renk: kenar }); else if (t < 0.70) buat(K, a, b, 0, Math.min(w, 0.24), Math.min(e, 0.28), stil === 'duvar' ? 0x9aa09a : renk); else if (t < 0.80) { tutamak(K, a, b, Math.min(w, 0.3)); } else if (t < 0.9) { K.silindir(0.07, 0.07, 0.03, a, b, 0.015, 'metal', kenar, { rx: PI / 2, s: 18 }); civataSira(K, a - 0.05, b, a + 0.05, b, 0.03, 2, 0.006); K.silindir(0.03, 0.03, 0.05, a, b, 0.03, 'metal', CEL, { rx: PI / 2, s: 14 }); } else { pahli(K, w * 0.7, 0.05, 0.05, a, b, 0.025, 'saten', kenar, { pah: 0.01 }); for (let q = -1; q < 2; q++) civata(K, a + q * w * 0.24, b, 0.052, 0.008); } }
  K.cek();
}

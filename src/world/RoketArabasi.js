/* ============================================================
   RoketArabasi.js — KASRAQ'IN ÇOK NAMLULU RÖMORKLARI

   roketCiz     tek roket: burun konisi, gövde, yaylı kanatçık (+Z burun)
   arabaCiz     iki tekerli kundakta on iki boru; ağızlarında roketler
   ============================================================ */
const PI = Math.PI;
export function roketCiz(K, L = 1.5, r = 0.062, renk = 0x6b6f45) {
  K.silindir(r, r, L * 0.62, 0, 0, -L * 0.10, 'boya', renk, { rx: PI / 2, s: 16 }); K.torna([[0.001, 0], [r * 0.34, 0.01], [r * 0.72, L * 0.10], [r * 0.96, L * 0.20], [r, L * 0.24]].map(([a, b]) => [a, L * 0.24 - b]).reverse(), 0, 0, L * 0.21, 'boya', 0x8a7a3a, { rx: PI / 2, s: 16 }); K.silindir(r * 1.03, r * 1.03, 0.03, 0, 0, L * 0.20, 'metal', 0x9a9a8c, { rx: PI / 2, s: 16 }); K.silindir(r * 0.62, r * 0.84, 0.06, 0, 0, -L * 0.43, 'metal', 0x2a2a28, { rx: PI / 2, s: 14 });
  for (let i = 0; i < 4; i++) { K.it(0, 0, -L * 0.36, 0, 0, i * PI / 2 + PI / 4); K.kutu(r * 1.5, 0.006, L * 0.11, r * 1.6, 0, 0, 'metal', 0x4d5036); K.cek(); }
}
export function arabaCiz(K, { dolu = 12, aci = 0.42, renk = 0x8a7a50, koyu = 0x5f5438 } = {}) {
  /* kundak, dingil, tekerler, ayaklar */ for (const s of [-1, 1]) { K.silindir(0.44, 0.44, 0.20, s * 0.98, 0.45, 0, 'duz', 0x141412, { rz: PI / 2, s: 24 }); K.silindir(0.24, 0.24, 0.22, s * 0.98, 0.45, 0, 'boya', koyu, { rz: PI / 2, s: 18 }); for (let i = 0; i < 5; i++) K.silindir(0.022, 0.022, 0.24, s * 0.98, 0.45 + Math.sin(i * 1.257) * 0.13, Math.cos(i * 1.257) * 0.13, 'metal', 0x9a9a8c, { rz: PI / 2, s: 8 }); K.cubuk([s * 0.34, 0.52, -0.2], [s * 0.86, 0.06, -2.5], 0.055, 'boya', koyu); K.kutu(0.34, 0.05, 0.26, s * 0.87, 0.04, -2.55, 'metal', 0x3a3a34); }
  K.silindir(0.06, 0.06, 1.8, 0, 0.45, 0, 'metal', koyu, { rz: PI / 2, s: 14 }); K.kutu(0.7, 0.12, 1.1, 0, 0.62, -0.1, 'boya', renk); K.cubuk([0, 0.6, 0.4], [0, 0.42, 2.3], 0.05, 'boya', koyu); K.simit(0.09, 0.025, 0, 0.42, 2.4, 'metal', 0x4a4a44, { s: 14, k: 6 }); K.silindir(0.24, 0.3, 0.26, 0, 0.80, -0.1, 'boya', koyu, { s: 22 }); for (const s of [-1, 1]) K.kutu(0.05, 0.62, 0.5, s * 0.62, 1.16, -0.1, 'boya', renk);
  /* nişan çarkları */ K.simit(0.15, 0.014, 0.75, 1.02, -0.5, 'metal', 0x3a3a34, { ry: PI / 2, s: 20, k: 6 }); K.kutu(0.1, 0.16, 0.12, 0.72, 1.45, -0.55, 'saten', 0x22241f);
  /* on iki boru: üç sıra, iki kuşak */ K.it(0, 1.38, -0.1, 0, -aci); for (let i = 0; i < 12; i++) { const x = (i % 4 - 1.5) * 0.27, y = ((i / 4 | 0) - 1) * 0.27, P = [[0.106, -1.05], [0.106, 1.05], [0.088, 1.05], [0.088, -1.05]]; K.torna(P, x, y, 0, 'boya', renk, { rx: PI / 2, s: 18 }); K.simit(0.099, 0.012, x, y, 1.05, 'metal', 0x3c3b30, { s: 18, k: 6 }); if (i < dolu) { K.it(x, y, 0.42); roketCiz(K, 1.5, 0.074); K.cek(); } } for (const z of [-0.8, 0, 0.8]) { for (const s of [-1, 1]) { K.kutu(1.20, 0.03, 0.09, 0, s * 0.42, z, 'boya', koyu); K.kutu(0.03, 0.86, 0.09, s * 0.59, 0, z, 'boya', koyu); } } K.cek();
}
/** Yerde üst üste roket sandıkları, biri açık. */
export function roketYiginiCiz(K, n = 4) { for (let i = 0; i < n; i++) { const x = (i % 2) * 0.72 - 0.36, y = (i / 2 | 0) * 0.34; K.kutu(0.64, 0.32, 1.8, x, y + 0.17, 0, 'ahsap', [0x6f6a3e, 0x7a7448][i % 2]); for (const z of [-0.6, 0.6]) K.kutu(0.67, 0.34, 0.05, x, y + 0.17, z, 'ahsap', 0x4e4a2c); } K.it(1.15, 0, 0); K.kutu(0.64, 0.05, 1.8, 0, 0.03, 0, 'ahsap', 0x6f6a3e); for (const s of [-1, 1]) K.kutu(0.04, 0.28, 1.8, s * 0.30, 0.16, 0, 'ahsap', 0x6f6a3e); for (const s of [-1, 1]) { K.it(s * 0.13, 0.15, 0.1); roketCiz(K, 1.5, 0.074); K.cek(); } K.cek(); }

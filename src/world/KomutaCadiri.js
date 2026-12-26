/* ============================================================
   KomutaCadiri.js — GENERALİN ÇADIRI

   Önü açık komuta çadırı: arkada büyük harita, ortada harekât
   masası, solda telsiz, sağda dosyalar. General masanın
   arkasında durur, gelen masanın önünde kalır.
   Yerel eksen: +z çadırın ağzı.
   ============================================================ */
import { donatim } from './Mimar.js';
import * as E from './Esya.js';

const PI = Math.PI, G = 6.4, D = 5.2, H = 2.35, T = 3.2;      // en, boy, etek, mahya
const BEZ = 0x5b6146, KOYU = 0x454a34, IC = 0x8d8668, DIREK = 0x3b3f36;

export function komutaCadiri(S, x, z, aci) {
  let kot = -1e9; for (let i = -4; i <= 4; i++) for (let k = -3; k <= 3; k++) kot = Math.max(kot, S.arazi.yukseklik(x + i, z + k));
  donatim(S, x, z, (b, K) => {
    /* zemin: ızgara tahta */
    K.kutu(G - 0.1, 0.05, D, 0, 0.045, 0, 'tahta', 0x7a6446); b.carp(0, 0.02, 0, G - 0.1, 0.1, D); for (let i = 0; i < 13; i++) K.kutu(0.012, 0.006, D - 0.04, -G / 2 + 0.3 + i * 0.48, 0.073, 0, 'duz', 0x3a2f20);
    K.kutu(G + 0.04, 0.6, D + 0.04, 0, -0.29, 0, 'kumas', KOYU);
    /* bez: dışı haki, içi açık astar */
    const y = Math.hypot(G / 2 + 0.35, T - H + 0.1), a = Math.atan2(T - H + 0.1, G / 2 + 0.35);
    for (const s of [-1, 1]) {
      K.it(s * (G / 4 + 0.08), (T + H) / 2, 0, 0); K.kutu(y, 0.03, D + 0.5, 0, 0.02, 0, 'kumas', BEZ, { rz: -s * a }); K.kutu(y - 0.1, 0.012, D, 0, -0.012, 0, 'kumas', IC, { rz: -s * a }); K.cek();
      K.kutu(0.03, H, D, s * G / 2, H / 2, 0, 'kumas', BEZ); K.kutu(0.012, H - 0.04, D - 0.04, s * (G / 2 - 0.024), H / 2, 0, 'kumas', IC); K.kutu(0.05, 0.16, D + 0.04, s * (G / 2 + 0.01), 0.08, 0, 'kumas', KOYU);
      /* saçak dilimleri, gergi ipleri, kazıklar */
      for (let i = 0; i < 9; i++) K.kutu(0.012, 0.2, D / 9 - 0.05, s * (G / 2 + 0.36), H - 0.14, -D / 2 + (i + 0.5) * D / 9, 'kumas', KOYU);
      for (const q of [-1, 0, 1]) { K.cubuk([s * (G / 2 + 0.3), H, q * (D / 2 - 0.1)], [s * (G / 2 + 1.7), 0.05, q * (D / 2 + 0.2)], 0.008, 'duz', 0xb9b08c, { s: 5 }); K.cubuk([s * (G / 2 + 1.66), 0.22, q * (D / 2 + 0.2)], [s * (G / 2 + 1.74), -0.1, q * (D / 2 + 0.2)], 0.022, 'metal', 0x6b6f68, { s: 6 }); }
      b.carp(s * G / 2, H / 2, 0, 0.1, H, D);
    }
    K.kutu(G, H, 0.03, 0, H / 2, -D / 2, 'kumas', BEZ); K.kutu(G - 0.06, H, 0.012, 0, H / 2, -D / 2 + 0.024, 'kumas', IC); for (const s of [1, -1]) K.profil([[-G / 2, H - 0.02], [G / 2, H - 0.02], [0, T]], 0.02, 0, 0, s * (D / 2) , 'kumas', s > 0 ? KOYU : BEZ); b.carp(0, H / 2, -D / 2, G, H, 0.1);
    for (const s of [-1, 1]) { K.kutu(0.62, H, 0.03, s * (G / 2 - 0.31), H / 2, D / 2, 'kumas', BEZ); for (let i = 0; i < 4; i++) K.cubuk([s * (G / 2 - 0.68 + i * 0.045), 0.1, D / 2 + 0.03], [s * (G / 2 - 0.68 + i * 0.045), H - 0.06, D / 2 + 0.03], 0.034, 'kumas', i % 2 ? KOYU : BEZ, { s: 8 }); }
    for (const q of [-D / 2 + 0.08, 0, D / 2 - 0.08]) { for (const s of [-1, 1]) { K.cubuk([s * (G / 2 - 0.06), 0, q], [s * (G / 2 - 0.06), H, q], 0.03, 'metal', DIREK, { s: 8 }); K.cubuk([s * (G / 2 - 0.06), H - 0.02, q], [0, T - 0.09, q], 0.024, 'metal', DIREK, { s: 8 }); } } K.cubuk([0, T - 0.07, -D / 2], [0, T - 0.07, D / 2], 0.03, 'metal', DIREK, { s: 8 });
    b.carp(0, T - 0.2, 0, G + 0.6, 0.1, D + 0.4);
    /* arkada büyük harita ve iki yanında bayrak ile cetvel listesi */
    E.haritaPanosu(K, 0.15, 1.52, -D / 2 + 0.05, 0, 2.3);
    K.cubuk([-1.75, 0, -D / 2 + 0.3], [-1.75, 2.2, -D / 2 + 0.3], 0.018, 'cila', 0x5a3c20, { s: 8 }); K.kure(0.035, -1.75, 2.22, -D / 2 + 0.3, 'parlak', 0xd4a93a, { s: 10 }); for (let i = 0; i < 7; i++) K.kutu(0.075, 1.15, 0.03, -1.7 + i * 0.066, 1.53 - i * 0.012, -D / 2 + 0.3 + Math.sin(i * 1.7) * 0.035, 'kumas', i === 3 ? 0xd4a93a : 0xa3161a, { ry: Math.sin(i * 2.1) * 0.6 }); K.silindir(0.15, 0.18, 0.06, -1.75, 0.1, -D / 2 + 0.3, 'parlak', 0x5a3c20, { s: 16 });
    for (let i = 0; i < 6; i++) K.kutu(0.2, 0.28, 0.004, 1.72 + (i % 3) * 0.26, 1.72 - (i > 2 ? 0.36 : 0), -D / 2 + 0.036, 'saten', [0xefe8d2, 0xe6dcc0, 0xf4efe0][i % 3], { rz: Math.sin(i * 5) * 0.05 });
    /* harekât masası: harita, taşlar, dürbün, çay */
    E.masa(b, 0, 0.95, 0, { g: 2.5, d: 1.25, h: 0.84, renk: 0x5a4429, ust: (Q, h) => {
      Q.it(0, h, 0, 0); Q.yaprak(2.2, 1.08, 0, 0.006, 0, 'atlas', 0xffffff, { rx: -PI / 2, uv: E.haritaUV() });
      for (const [i, q, r] of [[-0.6, 0.12, 0x2f5a9a], [-0.42, 0.2, 0x2f5a9a], [0.02, 0.1, 0x2f5a9a], [0.5, 0.22, 0x2f5a9a], [-0.35, -0.3, 0xa3261c], [0.2, -0.34, 0xa3261c], [0.42, -0.26, 0xa3261c]]) { Q.kutu(0.07, 0.03, 0.05, i, 0.022, q, 'parlak', r); Q.cubuk([i, 0.03, q], [i, 0.11, q], 0.003, 'metal', 0x888a84, { s: 4 }); Q.kutu(0.045, 0.026, 0.003, i + 0.023, 0.098, q, 'saten', r); }
      Q.kutu(0.62, 0.006, 0.035, 0.55, 0.012, -0.02, 'cila', 0xc9a45a, { ry: 0.5 }); for (const s of [-1, 1]) Q.cubuk([-0.86 + s * 0.045, 0.045, -0.3], [-0.86 + s * 0.03, 0.045, -0.12], 0.034, 'duz', 0x22251f, { s: 10 }); Q.kutu(0.24, 0.03, 0.32, 0.9, 0.018, 0.3, 'saten', 0x3b4a34, { ry: -0.2 }); Q.kutu(0.2, 0.004, 0.27, 0.9, 0.035, 0.3, 'saten', 0xf0ead6, { ry: -0.2 }); E.cayBardagi(Q, 0.82, 0, -0.28); E.cayBardagi(Q, -0.92, 0, 0.34, false); Q.cek();
    } });
    /* yanlar: telsiz masası, dosyalar, sandık, iki sandalye */
    E.telsizMasasi(b, -G / 2 + 0.55, -0.5, PI / 2); E.sandalye(b, -G / 2 + 1.25, -0.45, -PI / 2, { renk: 0x5a4429 }); E.dosyaDolabi(b, G / 2 - 0.42, -1.75, -PI / 2); E.dosyaDolabi(b, G / 2 - 0.42, -1.2, -PI / 2); E.cephaneSandigi(b, G / 2 - 0.5, 0.35, -PI / 2); E.sandalye(b, 2.1, 1.35, PI + 0.5, { renk: 0x5a4429 });
    E.lamba(b, 0, T - 0.12, 1.25, { sark: 0.55 }); b.isik(0, T - 0.95, 1.25, { guc: 3.4, menzil: 8 });
  }, { aci, y: kot + 0.03, ad: 'komuta-cadiri' });
}

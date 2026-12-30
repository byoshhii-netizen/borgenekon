/* ============================================================
   BORGENEKON — Siperlik.js · ÇATIŞMADA ARKASINA GEÇİLECEK YERLER

   Hatta, aradaki yaylada ve öbür iki ülkede açıkta kalınmasın
   diye: kum torbası mevzisi, tel kafesli toprak duvar, beton
   bariyer, tank kirpisi, yanık araç, lastik yığını, beton boru,
   tomruk barikat, toprak set. Her birinin arkası askerlere de
   bildirilir: iki tarafın piyadesi de bunları siper alır.
   Yerleştirmeyi Dolgu.js yapar: parseller araziye, küçükler
   yol ve sokak kenarına.
   ============================================================ */
import * as THREE from 'three';
import { kumTorbasi } from './Esya.js';
import * as A from './Araclar.js';

const PI = Math.PI, sec = (r, L) => L[(r() * L.length) | 0], ara = (r, a, b) => a + r() * (b - a), PAS = 0x7d4a2c;
const KUM = [0xa8946c, 0x9d8a64, 0xb09c76], BET = [0xa39f93, 0x989488, 0xaeaa9e], TOP = [0x6f6246, 0x7a6b4c, 0x675a40];
const siper = (S, b, x, z, h) => S.siperler.push({ konum: b.dunya(x, b.arazi(x, z), z), yuksek: h });
const yan = (S, b, x, z, d, h) => { siper(S, b, x, z + d, h); siper(S, b, x, z - d, h); };

/* ---------------- parçalar: x, z yerel, ry yön ---------------- */
/** Kum torbası duvarı. */
export function torba(b, K, r, S, x, z, ry, n = 2, h = 0) { const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 2.0, X = x + u * c, Z = z - u * s, y = b.arazi(X, Z); K.it(X, y, Z, ry); kumTorbasi(K, 0, 0, 0, 0, 4, (h || 4) + (r() < 0.3 ? 1 : 0), sec(r, KUM)); K.cek(); b.carp(X, y + 0.45, Z, Math.abs(c) * 2.05 + Math.abs(s) * 0.7, 1.05, Math.abs(s) * 2.05 + Math.abs(c) * 0.7); siper(S, b, X + s * 1.15, Z + c * 1.15, 1); siper(S, b, X - s * 1.15, Z - c * 1.15, 1); } }
/** Tel kafesli toprak duvar: tek göz 1,1 × 1,1 × 1,35. */
export function kafes(b, K, I, r, S, x, z, ry, n = 3, kat = 1) {
  const c = Math.cos(ry), s = Math.sin(ry), G = 1.1, H = 1.32, bez = sec(r, [0x8c7d5e, 0x7f7355, 0x978662]);
  for (let i = 0; i < n; i++) for (let k = 0; k < (i > 0 && i < n - 1 ? kat : 1); k++) { const u = (i - (n - 1) / 2) * G, X = x + u * c, Z = z - u * s, y = b.arazi(X, Z) - 0.05 + k * H; K.it(X, y, Z, ry, (r() - 0.5) * 0.03); K.kutu(G - 0.02, H, 1.06, 0, H / 2, 0, 'kumas', bez, { daralt: -0.02 }); K.kutu(G - 0.14, 0.16, 0.92, 0, H + 0.02, 0, 'duz', sec(r, TOP), { daralt: 0.2 });
    for (const q of [-1, 1]) { for (let e = 0; e <= 5; e++) I.cubuk([-G / 2 + e * G / 5, 0.02, q * 0.545], [-G / 2 + e * G / 5, H, q * 0.545], 0.005, 'metal', 0x8b918a, { s: 3 }); for (let e = 0; e <= 6; e++) I.cubuk([-G / 2, 0.02 + e * H / 6, q * 0.545], [G / 2, 0.02 + e * H / 6, q * 0.545], 0.005, 'metal', 0x8b918a, { s: 3 }); } for (const [e, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.cubuk([e * G / 2, 0, q * 0.54], [e * G / 2, H + 0.05, q * 0.54], 0.012, 'metal', 0x7d837b, { s: 5 }); K.cek();
    if (!k) { const yk = i > 0 && i < n - 1 ? kat * H : H; b.carp(X, y + yk / 2, Z, Math.abs(c) * G + Math.abs(s) * 1.06, yk + 0.1, Math.abs(s) * G + Math.abs(c) * 1.06); siper(S, b, X + s * 1.4, Z + c * 1.4, yk); siper(S, b, X - s * 1.4, Z - c * 1.4, yk); } }
}
/** Yol bariyeri: altı geniş, üstü dar beton. */
export function bariyer(b, K, r, S, x, z, ry, n = 2) { const c = Math.cos(ry), s = Math.sin(ry), rk = sec(r, BET); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 2.62, X = x + u * c + (r() - 0.5) * 0.12, Z = z - u * s + (r() - 0.5) * 0.12, y = b.arazi(X, Z) - 0.04, e = (r() - 0.5) * 0.12; K.it(X, y, Z, ry + e); K.profil([[-0.36, 0], [0.36, 0], [0.36, 0.1], [0.17, 0.36], [0.10, 0.98], [-0.10, 0.98], [-0.17, 0.36], [-0.36, 0.1]], 2.5, 0, 0, 0, 'beton', rk, { ry: PI / 2 }); for (const q of [-0.7, 0.7]) K.kutu(0.3, 0.1, 0.76, q, 0.05, 0, 'duz', 0x15160f); K.kutu(0.5, 0.16, 0.012, 0, 0.72, 0.138, 'saten', r() < 0.5 ? 0xb8a03a : 0xa83a2a, { rx: -0.11 }); K.cek(); b.carp(X, y + 0.5, Z, Math.abs(c) * 2.5 + Math.abs(s) * 0.5, 1.02, Math.abs(s) * 2.5 + Math.abs(c) * 0.5); siper(S, b, X + s * 1.1, Z + c * 1.1, 0.95); siper(S, b, X - s * 1.1, Z - c * 1.1, 0.95); } }
/** Yüksek beton perde: iki adam boyu, bir köşesi kırık. */
export function perde(b, K, r, S, x, z, ry, n = 4) { const c = Math.cos(ry), s = Math.sin(ry), rk = sec(r, BET); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 1.24, X = x + u * c, Z = z - u * s, y = b.arazi(X, Z) - 0.05, H = 2.7 * (r() < 0.25 ? ara(r, 0.55, 0.85) : 1); K.it(X, y, Z, ry, (r() - 0.5) * 0.04); K.profil([[-0.55, 0], [0.55, 0], [0.55, 0.16], [0.13, 0.42], [0.10, H], [-0.10, H], [-0.13, 0.42], [-0.55, 0.16]], 1.2, 0, 0, 0, 'beton', rk, { ry: PI / 2 }); for (const q of [-0.3, 0.3]) K.simit(0.05, 0.012, q, H + 0.03, 0, 'metal', PAS, { s: 10, k: 5 }); K.cek(); b.carp(X, y + H / 2, Z, Math.abs(c) * 1.22 + Math.abs(s) * 0.4, H, Math.abs(s) * 1.22 + Math.abs(c) * 0.4); if (i % 2 === 0) { siper(S, b, X + s * 1.2, Z + c * 1.2, 2); siper(S, b, X - s * 1.2, Z - c * 1.2, 2); } } }
/** Çelik kirpi: üç kiriş birbirine kaynaklı. */
export function kirpi(b, K, r, x, z) { const y = b.arazi(x, z), a = r() * 6; for (let q = 0; q < 3; q++) { const e = a + q * PI * 2 / 3, dx = Math.cos(e) * 0.7, dz = Math.sin(e) * 0.7; K.cubuk([x + dx, y - 0.05, z + dz], [x - dx, y + 1.25, z - dz], 0.085, 'metal', 0x5d3a26, { s: 4 }); K.kutu(0.34, 0.02, 0.34, x + dx, y + 0.01, z + dz, 'metal', PAS, { ry: -e }); } K.kutu(0.26, 0.26, 0.05, x, y + 0.6, z, 'metal', 0x6d3f26, { ry: a, rx: 0.4 }); b.carp(x, y + 0.6, z, 1.0, 1.25, 1.0); }
/** Lastik yığını. */
export function lastikler(b, K, r, S, x, z, ry, n = 5) { const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.86, X = x + u * c, Z = z - u * s, y = b.arazi(X, Z), k = 3 + ((r() * 3) | 0); for (let q = 0; q < k; q++) K.simit(0.33, 0.125, X + (r() - 0.5) * 0.07, y + 0.12 + q * 0.235, Z + (r() - 0.5) * 0.07, 'duz', 0x1c1c1a, { rx: PI / 2 + (r() - 0.5) * 0.06, s: 18, k: 8 }); } const y = b.arazi(x, z); b.carp(x, y + 0.5, z, Math.abs(c) * n * 0.86 + Math.abs(s) * 0.9, 1.05, Math.abs(s) * n * 0.86 + Math.abs(c) * 0.9); siper(S, b, x + s * 1.3, z + c * 1.3, 1); siper(S, b, x - s * 1.3, z - c * 1.3, 1); }
/** Yanmış araç: camsız, isli, altında kül. */
export function yanik(b, K, r, S, x, z, ry, tur = 'binek') { const y = b.arazi(x, z); K.it(x, y - (tur === 'binek' ? 0.10 : 0.16), z, ry, (r() - 0.5) * 0.06, (r() - 0.5) * 0.08); const Y = isli(K, r); if (tur === 'binek') A.binek(Y, 0x3a302a, ''); else A.askeriKamyon(Y, ''); K.cek(); const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), g = tur === 'binek' ? 1.8 : 2.4, u = tur === 'binek' ? 4.3 : 6.6, h = tur === 'binek' ? 1.4 : 2.4; b.carp(x, y + h / 2, z, c * g + s * u, h, s * g + c * u); for (let i = 0; i < 10; i++) { const X = x + (r() - 0.5) * 5, Z = z + (r() - 0.5) * 5; K.kutu(ara(r, 0.15, 0.6), 0.04, ara(r, 0.12, 0.4), X, b.arazi(X, Z) + 0.03, Z, 'saten', sec(r, [0x1d1a18, 0x2a211b, PAS]), { ry: r() * 6, rx: (r() - 0.5) * 0.3 }); } const cs = Math.cos(ry), sn = Math.sin(ry); for (const q of [-1, 1]) siper(S, b, x + cs * (g / 2 + 0.9) * q, z - sn * (g / 2 + 0.9) * q, h > 2 ? 2 : 1.3); for (const q of [-1, 1]) siper(S, b, x + sn * (u / 2 + 0.8) * q, z + cs * (u / 2 + 0.8) * q, 1.2); }
/** Beton boru: içi boş, yan yatmış. */
export function boru(b, K, r, S, x, z, ry, R = 0.75) { const L = 2.3, y = b.arazi(x, z), rk = sec(r, BET); K.torna([[R, 0], [R, L - 0.2], [R + 0.09, L - 0.2], [R + 0.09, L], [R - 0.12, L], [R - 0.12, 0], [R, 0]], x + Math.cos(ry) * -L / 2, y + R - 0.05, z + Math.sin(ry) * L / 2, 'beton', rk, { rz: -PI / 2, ry, s: 26 }); b.carp(x, y + R, z, Math.abs(Math.cos(ry)) * L + Math.abs(Math.sin(ry)) * R * 2, R * 2, Math.abs(Math.sin(ry)) * L + Math.abs(Math.cos(ry)) * R * 2); const s = Math.sin(ry), c = Math.cos(ry); siper(S, b, x + s * (R + 0.7), z + c * (R + 0.7), 1.4); siper(S, b, x - s * (R + 0.7), z - c * (R + 0.7), 1.4); }
/** Tomruk barikat. */
export function tomruk(b, K, r, S, x, z, ry) { const y = b.arazi(x, z), c = Math.cos(ry), s = Math.sin(ry); K.it(x, y, z, ry); for (const [q, h] of [[-0.3, 0.2], [0.12, 0.2], [0.5, 0.2], [-0.1, 0.55], [0.3, 0.55], [0.1, 0.9]]) K.silindir(ara(r, 0.17, 0.22), 0.2, ara(r, 3.4, 4.1), (r() - 0.5) * 0.3, h, q, 'ahsap', sec(r, [0x5f4d35, 0x6f5b3f, 0x54432e]), { rz: PI / 2, s: 12 }); for (const q of [-1.3, 1.3]) for (const e of [-0.62, 0.82]) K.cubuk([q, -0.3, e], [q, 1.25, e * 0.8], 0.07, 'ahsap', 0x4d3f2c, { s: 8 }); K.cek(); b.carp(x, y + 0.55, z, Math.abs(c) * 3.8 + Math.abs(s) * 1.3, 1.15, Math.abs(s) * 3.8 + Math.abs(c) * 1.3); siper(S, b, x + s * 1.5, z + c * 1.5, 1.05); siper(S, b, x - s * 1.5, z - c * 1.5, 1.05); }
/** Toprak set: araziyi izleyen sırt. */
function set(b, K, r, S, n, h) {
  const L = n * 2.7, G = new THREE.PlaneGeometry(L + 2.4, 5.6, Math.round(L * 1.6), 12).rotateX(-PI / 2), p = G.attributes.position, f0 = r() * 9, orta = (x) => Math.sin(x * 0.30 + f0) * 0.85, tep = (x) => h * (0.86 + 0.16 * Math.sin(x * 0.9 + f0 * 2) + 0.08 * Math.sin(x * 2.3)) * Math.min(1, Math.max(0, (L / 2 + 1 - Math.abs(x)) / 1.7));
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), w = p.getZ(i), z = w + orta(x), u = Math.min(1, Math.abs(w) / 2.35), k = Math.pow(0.5 + 0.5 * Math.cos(u * PI), 0.85), kn = Math.abs(w) > 2.7 ? -0.12 : 0; p.setZ(i, z); p.setY(i, b.arazi(x, z) + kn + tep(x) * k + (Math.sin(x * 5.1 + w * 3.7) + Math.sin(x * 9.7 - w * 7.9)) * 0.035 * k); }
  G.computeVertexNormals(); const T = S.kas ? [0xb39a6c, 0xa88e60, 0xbca576] : TOP; K.ekle(G, 'duz', sec(r, T)); for (let q = 0; q < L * 2.4; q++) { const x = (r() - 0.5) * L, w = (r() - 0.5) * 3.8, z = w + orta(x), y = b.arazi(x, z) + tep(x) * Math.pow(0.5 + 0.5 * Math.cos(Math.min(1, Math.abs(w) / 2.35) * PI), 0.85); K.kutu(ara(r, 0.08, 0.34), ara(r, 0.05, 0.18), ara(r, 0.08, 0.3), x, y + 0.02, z, r() < 0.3 ? 'tas' : 'duz', r() < 0.3 ? 0x8a8272 : sec(r, T), { ry: r() * 6, rx: (r() - 0.5) * 0.8 }); }
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2.7, z = orta(x), y = b.arazi(x, z), H = tep(x); if (H < 0.4) continue; b.carp(x, y + H / 2, z, 2.75, H, 1.5); yan(S, b, x, z, 1.9, H); }
}
/** Yanmış hâli: camı, lambası gitmiş, boyası kavrulmuş. Aynı araç çizimini isli renkle geçirir. */
const MAL = new Set(['saten', 'boyaSac', 'sac', 'metal', 'parlak', 'duz', 'krom', 'boya', 'kaporta', 'plastik', 'kumas', 'ahsap', 'lastik']), YOK = new Set(['cam', 'isik', 'atlas', 'ayna', 'far']), IS = [0x1f1a17, 0x2b231e, 0x38291f, 0x4a2f20, 0x5b3824, 0x26211e];
const isli = (K, r) => new Proxy(K, { get(t, k) { const f = t[k]; if (typeof f !== 'function') return f; return (...a) => { const i = a.findIndex((v) => typeof v === 'string' && (MAL.has(v) || YOK.has(v))); if (i >= 0) { if (YOK.has(a[i])) return undefined; a[i] = a[i] === 'duz' || a[i] === 'kumas' ? 'duz' : 'metal'; if (a[i + 1] === undefined || typeof a[i + 1] === 'number' || typeof a[i + 1] === 'function') a[i + 1] = IS[(r() * IS.length) | 0]; } return f.apply(t, a); }; }, set(t, k, v) { t[k] = v; return true; } });

/* ---------------- parseller (Dolgu.js) ---------------- */
export const SIPER_PARSEL = {
  mevzi: { g: [9, 12], d: [7, 9], pay: 0.4, egim: 2.2, kur(b, K, I, r, P) {
    const S = P.S; torba(b, K, r, S, 0, -2.2, 0, 3, 4); torba(b, K, r, S, -3.4, -0.6, PI / 2 + 0.2, 1, 4); torba(b, K, r, S, 3.4, -0.6, PI / 2 - 0.2, 1, 4);
    /* kamuflaj ağı: dört direk, sarkan örtü */ if (r() < 0.55) { const D = [[-3, -1.6], [3, -1.6], [-3, 2.4], [3, 2.4]].map(([x, z]) => { const y = b.arazi(x, z); K.cubuk([x, y - 0.2, z], [x, y + 2.35, z], 0.035, 'ahsap', 0x5f4d35, { s: 6 }); return [x, y + 2.3, z]; }); const N = 6; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const u = (i + 0.5) / N, v = (j + 0.5) / N, y = (D[0][1] * (1 - u) + D[1][1] * u) * (1 - v) + (D[2][1] * (1 - u) + D[3][1] * u) * v - Math.sin(u * PI) * Math.sin(v * PI) * 0.42; if (r() < 0.12) continue; K.kutu(1.06, 0.02, 0.74, -3 + 6 * u, y, -1.6 + 4 * v, 'kumas', sec(r, [0x55603f, 0x6b6a45, 0x7a7048]), { rx: (r() - 0.5) * 0.35, rz: (r() - 0.5) * 0.35 }); } }
    const y = b.arazi(-1.4, 0.8); K.kutu(0.75, 0.32, 0.42, -1.4, y + 0.16, 0.8, 'ahsap', 0x59603f, { ry: 0.3 }); K.kutu(0.75, 0.32, 0.42, -1.3, y + 0.48, 0.82, 'ahsap', 0x636a45, { ry: 0.1 }); for (let i = 0; i < 14; i++) I.silindir(0.008, 0.008, 0.045, (r() - 0.5) * 5, b.arazi(0, 0) + 0.02, (r() - 0.5) * 3, 'metal', 0xb08d4a, { rz: PI / 2, ry: r() * 6, s: 6 });
  } },
  kafesli: { g: [10, 14], d: [8, 10], pay: 0.4, egim: 1.6, kur(b, K, I, r, P) { const n = 5 + ((r() * 3) | 0); kafes(b, K, I, r, P.S, 0, -2.4, 0, n, r() < 0.4 ? 2 : 1); const X = (n - 1) * 0.55 + 0.02; kafes(b, K, I, r, P.S, (r() < 0.5 ? 1 : -1) * X, -0.6, PI / 2, 2, 1); if (r() < 0.6) torba(b, K, r, P.S, 0, 2.6, 0.2, 1, 3); } },
  barikat: { g: [11, 15], d: [7, 9], pay: 0.4, egim: 1.8, kur(b, K, I, r, P) { bariyer(b, K, r, P.S, -2.4, -1, 0.05, 2); bariyer(b, K, r, P.S, 3.6, 0.9, -0.06, 1); for (let i = 0; i < 4; i++) kirpi(b, K, r, -P.g / 2 + 1.4 + i * (P.g - 2.8) / 3, -3.2 + (i % 2) * 0.8); if (r() < 0.5) lastikler(b, K, r, P.S, 1.2, 2.8, 0.1, 4); } },
  hurda: { g: [11, 14], d: [9, 12], pay: 0.4, egim: 1.8, kur(b, K, I, r, P) { yanik(b, K, r, P.S, -2.6, 0.4, r() * 6.28, r() < 0.45 ? 'kamyon' : 'binek'); if (r() < 0.6) yanik(b, K, r, P.S, 3.4, -1.4, r() * 6.28); } },
  borular: { g: [9, 12], d: [7, 9], pay: 0.4, egim: 1.4, kur(b, K, I, r, P) { for (let i = 0; i < 4; i++) boru(b, K, r, P.S, -3 + i * 2.1, (i % 2) * 1.9 - 1, PI / 2 + (r() - 0.5) * 0.7, ara(r, 0.62, 0.86)); } },
  set: { g: [14, 20], d: [6, 8], pay: 0.4, egim: 2.2, kur(b, K, I, r, P) { set(b, K, r, P.S, Math.round(P.g / 2.7), 1.35); } },
  perdeli: { g: [9, 12], d: [5, 7], pay: 0.4, egim: 1.4, kur(b, K, I, r, P) { perde(b, K, r, P.S, 0, 0, 0, 5 + ((r() * 3) | 0)); } },
  tomruklu: { g: [8, 11], d: [6, 8], pay: 0.4, egim: 1.8, kur(b, K, I, r, P) { tomruk(b, K, r, P.S, -1.4, -0.6, 0.1); if (r() < 0.6) tomruk(b, K, r, P.S, 2.6, 1.4, 1.1); } }
};
/** Sokak ve yol kenarına konan küçükler: [ad, ağırlık, en, kur(b, K, I, r, S)] */
export const SOKAK = {
  volk: [[5, 2.8, (b, K, I, r, S) => bariyer(b, K, r, S, 0, 0, 0, 2)], [4, 2.3, (b, K, I, r, S) => torba(b, K, r, S, 0, 0, 0, 2)], [3, 2.4, (b, K, I, r, S) => kafes(b, K, I, r, S, 0, 0, 0, 3)], [2, 2.6, (b, K, I, r, S) => yanik(b, K, r, S, 0, 0, PI / 2 + (r() - 0.5) * 0.3)], [2, 1.2, (b, K, I, r) => kirpi(b, K, r, 0, 0)], [2, 2.2, (b, K, I, r, S) => lastikler(b, K, r, S, 0, 0, 0, 4)], [1.5, 2.8, (b, K, I, r, S) => perde(b, K, r, S, 0, 0, 0, 4)]],
  kas: [[5, 2.3, (b, K, I, r, S) => torba(b, K, r, S, 0, 0, 0, 2)], [4, 2.2, (b, K, I, r, S) => lastikler(b, K, r, S, 0, 0, 0, 5)], [3, 2.6, (b, K, I, r, S) => yanik(b, K, r, S, 0, 0, PI / 2 + (r() - 0.5) * 0.4)], [3, 2.4, (b, K, I, r, S) => kafes(b, K, I, r, S, 0, 0, 0, 3)], [2, 1.4, (b, K, I, r, S) => boru(b, K, r, S, 0, 0, 0)], [1.5, 2.2, (b, K, I, r, S) => tomruk(b, K, r, S, 0, 0, 0)]]
};

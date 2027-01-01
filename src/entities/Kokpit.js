/* ============================================================
   Kokpit.js — ARAÇ İÇİ: sürücünün gördüğü her şey

   Göğüslük, gösterge kümesi (ibreleri hıza göre döner), orta
   konsol, direksiyon ve onu tutan eller, direkler, tavan, dikiz
   aynası, kapı içleri, koltuklar, camın önünde kaput. Yalnız iç
   kamerada çizilir; dört beş çizim çağrısıdır.

   Ölçüler sürücü gözüne göredir (E). Burun +Z, sürücü +X'te.
   ============================================================ */
import { COL_KOKPIT } from './ColAraclari.js';
import { ZIRHLI_KOKPIT } from './ZirhliAraclar.js';
import * as THREE from 'three';
import { elYap } from '../weapons/El.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri, atlasCiz } from '../world/YapiMalzeme.js';
import { pahli } from '../world/Kaporta.js';

const PI = Math.PI, KA = 0x23272a, PL = 0x3b4145, PL2 = 0x4a5155, DIK = 0x5a6165;
const parca = (ciz, ad) => { const g = new THREE.Group(), K = new Kurucu(KATMAN); ciz(K); K.bitir(g, yapiMalzemeleri(), { ad, golge: false, golgesiz: ['atlas', 'isik', 'cam'] }); g.name = ad; return g; };
const kesit = (K, nk, g, x, mal, renk, ek = {}) => K.profil(nk.map(([z, y]) => [-z, y]), g, x, 0, 0, mal, renk, { ry: PI / 2, ...ek });

/**
 * E göz; w iç genişlik; on göğüslüğün sürücüye uzaklığı; cam ön cam dibi;
 * alt göğüslük üstünün gözden aşağısı; ust ön camın üst kenarı [z, y];
 * dir direksiyon: [ileri, aşağı, yarıçap, yatıklık]; kaput [z0, y0, z1, y1, genişlik]
 */
export const KOKPITLER = {
  araba: { E: [0.36, 1.19, 0.06], w: 1.36, on: 0.62, cam: 0.90, alt: 0.265, ust: [0.36, 1.405], dir: [0.47, 0.335, 0.185, 0.42], kaput: [0.96, 0.915, 1.98, 0.80, 1.5], yer: 0.42, kol: 'sivil' },
  kamyonet: { E: [0.38, 1.50, 0.78], w: 1.42, on: 0.52, cam: 0.72, alt: 0.33, ust: [1.20, 1.82], dir: [0.42, 0.40, 0.195, 0.58], kaput: [1.46, 1.085, 2.12, 0.96, 1.5], yer: 0.66, kol: 'sivil' },
  minibus: { E: [0.48, 1.62, 1.18], w: 1.62, on: 0.56, cam: 0.92, alt: 0.40, ust: [1.70, 2.0], dir: [0.42, 0.47, 0.215, 0.95], kaput: null, yer: 0.72, kol: 'sivil', kisa: true },
  kamyon: { E: [0.48, 2.13, 1.60], w: 1.94, on: 0.50, cam: 0.68, alt: 0.40, ust: [2.17, 2.46], dir: [0.42, 0.46, 0.225, 0.86], kaput: [2.32, 1.67, 3.18, 1.565, 2.06], yer: 1.2, kol: 'asker', ordu: true },
  tir: { E: [0.55, 2.62, 1.92], w: 2.26, on: 0.62, cam: 1.30, alt: 0.46, ust: [2.78, 3.0], dir: [0.46, 0.50, 0.235, 0.92], kaput: null, yer: 1.4, kol: 'asker', ordu: true },
  cip: { E: [0.33, 1.60, -0.16], w: 1.30, on: 0.60, cam: 0.80, alt: 0.40, ust: [0.36, 1.90], dir: [0.43, 0.40, 0.19, 0.60], kaput: [0.70, 1.16, 1.98, 1.03, 1.36], yer: 0.62, kol: 'asker', ordu: true }
};
Object.assign(KOKPITLER, COL_KOKPIT, ZIRHLI_KOKPIT); KOKPITLER.yagmur = KOKPITLER.pikap;
/* füze araçları tırın kabinini 1,9 m ileride taşır */
for (const [k, z] of [['gokperde', 1.9], ['yildiran', 1.9], ['saganak', 1.0]]) { const t = KOKPITLER.tir; KOKPITLER[k] = { ...t, E: [t.E[0], t.E[1], t.E[2] + z], ust: [t.ust[0] + z, t.ust[1]], komuta: true }; }

/* ---------------- çizilmiş yüzeyler ---------------- */
const kadran = (c, x, y, r, bas, son, n, yazi, birim, kirmizi = 2) => {
  c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r); g.addColorStop(0, '#1b2022'); g.addColorStop(1, '#07090a'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.strokeStyle = '#8f9694'; c.lineWidth = r * 0.045; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i <= n * 5; i++) { const a = -PI * 1.25 + i / (n * 5) * PI * 1.5, b = i % 5 === 0, k = i > (n - kirmizi) * 5; c.strokeStyle = k ? '#ff5a42' : '#e9ece6'; c.lineWidth = b ? r * 0.05 : r * 0.022; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88); c.lineTo(Math.cos(a) * r * (b ? 0.72 : 0.8), Math.sin(a) * r * (b ? 0.72 : 0.8)); c.stroke(); if (b) { c.fillStyle = k ? '#ff7a62' : '#f3f5ef'; c.font = `600 ${r * 0.25}px "Saira Condensed", "Arial Narrow", Arial`; c.fillText(String(Math.round(bas + (son - bas) * i / (n * 5))), Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54); } }
  c.fillStyle = '#aab2ac'; c.font = `500 ${r * 0.17}px Arial`; c.fillText(birim, 0, r * 0.36); c.fillText(yazi, 0, r * 0.64); c.restore();
};
const kume = (hizli) => atlasCiz('kkume' + hizli, 256, 104, (c, w, h) => { c.fillStyle = '#050607'; c.fillRect(0, 0, w, h); kadran(c, 58, 52, 47, 0, hizli, 6, '', 'km/sa', 0); kadran(c, 198, 52, 47, 0, 6, 6, 'x1000', 'dev/dk', 2); for (const [y, t] of [[26, 'Y'], [72, '°C']]) { c.fillStyle = '#0e1112'; c.fillRect(110, y - 15, 36, 32); c.strokeStyle = '#e9ece6'; c.lineWidth = 2; c.beginPath(); c.arc(128, y + 10, 15, -PI * 0.82, -PI * 0.18); c.stroke(); c.strokeStyle = '#ff8a4a'; c.beginPath(); c.moveTo(128, y + 10); c.lineTo(134, y - 3); c.stroke(); c.fillStyle = '#c8cfc8'; c.font = '600 9px Arial'; c.textAlign = 'center'; c.fillText(t, 128, y + 14); } for (const [i, r] of ['#3fae5a', '#e0a93a', '#d8483a'].entries()) { c.fillStyle = r; c.globalAlpha = 0.35; c.fillRect(114 + i * 10, 94, 7, 5); } });
const radyo = () => atlasCiz('kradyo', 160, 64, (c, w, h) => { c.fillStyle = '#121516'; c.fillRect(0, 0, w, h); c.fillStyle = '#0a2a1f'; c.fillRect(38, 8, 84, 24); c.fillStyle = '#7fe0a8'; c.font = '600 17px "Saira Condensed", Arial'; c.textAlign = 'center'; c.fillText('FM 94.6', 80, 26); for (const x of [19, 141]) { c.fillStyle = '#050606'; c.beginPath(); c.arc(x, 30, 14, 0, 7); c.fill(); c.strokeStyle = '#6d7472'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(x, 30); c.lineTo(x + 6, 20); c.stroke(); } for (let i = 0; i < 6; i++) { c.fillStyle = '#2a2f31'; c.fillRect(39 + i * 14, 42, 11, 12); c.fillStyle = '#c9d0ca'; c.font = '8px Arial'; c.fillText(String(i + 1), 44.5 + i * 14, 51); } });
const havalandirma = () => atlasCiz('khava', 64, 32, (c, w, h) => { c.fillStyle = '#0b0d0e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { c.fillStyle = '#2f3437'; c.fillRect(2, 2 + i * 5, w - 4, 3); } });
const harita = () => atlasCiz('kharita', 128, 96, (c, w, h) => { c.fillStyle = '#0d1713'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f6a4a'; c.lineWidth = 1; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16, h); c.moveTo(0, i * 13); c.lineTo(w, i * 13); c.stroke(); } c.strokeStyle = '#74d79a'; c.lineWidth = 2; for (const r of [14, 28, 42]) { c.beginPath(); c.arc(64, 50, r, 0, 7); c.stroke(); } c.fillStyle = '#c8ffd9'; c.beginPath(); c.moveTo(64, 42); c.lineTo(69, 56); c.lineTo(59, 56); c.fill(); c.fillStyle = '#ff6a4e'; for (const [x, y] of [[84, 24], [40, 30], [96, 60]]) c.fillRect(x, y, 5, 5); c.font = '600 9px Arial'; c.fillStyle = '#9fe6bb'; c.fillText('HAZIR', 5, 90); });

/* ---------------- gövde ---------------- */
function ic(K, t, renk) {
  const [ex, ey, ez] = t.E, w = t.w, D = ez + t.on, C = ez + t.cam, Y = ey - t.alt, h2 = w / 2, sac = t.sac ?? (t.ordu ? 0x4b5539 : PL);
  /* göğüslük: yumuşak üst, içeri kaçan alın, diz boşluğu */
  kesit(K, [[D + 0.02, Y - 0.05], [D + 0.05, Y - 0.008], [D + 0.10, Y], [C + 0.02, Y + 0.012], [C + 0.02, Y - 0.46], [D + 0.24, Y - 0.46], [D + 0.20, Y - 0.30], [D + 0.06, Y - 0.23], [D + 0.02, Y - 0.16]], w, 0, 'saten', PL);
  kesit(K, [[D + 0.012, Y - 0.095], [D + 0.022, Y - 0.085], [D + 0.022, Y - 0.115], [D + 0.012, Y - 0.12]], w - 0.02, 0, 'metal', 0x565c5b); K.kutu(w - 0.04, 0.006, 0.01, 0, Y + 0.002, D + 0.085, 'kumas', DIK);
  /* gösterge kümesi: siperlik + cam */
  kesit(K, [[D - 0.06, Y + 0.112], [D + 0.02, Y + 0.135], [D + 0.16, Y + 0.10], [D + 0.24, Y - 0.01], [D + 0.05, Y - 0.01], [D + 0.05, Y + 0.095], [D - 0.05, Y + 0.095]], 0.44, ex, 'saten', KA); for (const s of [-1, 1]) K.kutu(0.018, 0.17, 0.11, ex + s * 0.213, Y + 0.02, D + 0.005, 'saten', KA);
  K.kutu(0.42, 0.17, 0.03, ex, Y + 0.017, D + 0.045, 'duz', 0x060708, { rx: -0.16 }); K.yaprak(0.385, 0.156, ex, Y + 0.02, D + 0.026, 'atlas', 0xffffff, { ry: PI, rx: 0.16, uv: kume(t.hizli ?? 120) });
  /* direksiyon kolonu, sinyal kolları */
  { const [f, a] = t.dir; K.cubuk([ex, ey - a - 0.02, ez + f + 0.03], [ex, Y - 0.24, D + 0.14], 0.036, 'saten', KA, { s: 10 }); for (const s of [-1, 1]) K.cubuk([ex, ey - a - 0.015, ez + f + 0.06], [ex + s * 0.15, ey - a + 0.03, ez + f + 0.05], 0.007, 'saten', KA, { s: 6 }); }
  /* orta konsol: radyo, ızgaralar, düğmeler, vites, el freni */
  const o = -0.06, yan = D + 0.0; for (const s of [-1, 1]) K.yaprak(0.115, 0.058, o + s * 0.075, Y - 0.05, yan + 0.012, 'atlas', 0xffffff, { ry: PI, uv: havalandirma() }); K.yaprak(0.1, 0.05, -h2 + 0.12, Y - 0.05, yan + 0.012, 'atlas', 0xffffff, { ry: PI, uv: havalandirma() }); K.yaprak(0.1, 0.05, h2 - 0.09, Y - 0.05, yan + 0.012, 'atlas', 0xffffff, { ry: PI, uv: havalandirma() });
  if (t.komuta) { K.kutu(0.34, 0.25, 0.05, o - 0.02, Y - 0.20, yan + 0.01, 'saten', KA, { rx: -0.2 }); K.yaprak(0.30, 0.215, o - 0.02, Y - 0.20, yan - 0.018, 'atlas', 0xffffff, { ry: PI, rx: 0.2, uv: harita() }); for (let i = 0; i < 5; i++) K.kutu(0.036, 0.022, 0.012, o - 0.13 + i * 0.055, Y - 0.345, yan + 0.035, 'isik', [0x7fd39a, 0xe0a93a, 0xe0a93a, 0x7fd39a, 0xd8483a][i]); }
  else { K.kutu(0.25, 0.115, 0.03, o, Y - 0.155, yan + 0.02, 'saten', KA); K.yaprak(0.235, 0.098, o, Y - 0.155, yan + 0.003, 'atlas', 0xffffff, { ry: PI, uv: radyo() }); for (let i = 0; i < 3; i++) K.silindir(0.02, 0.022, 0.022, o - 0.075 + i * 0.075, Y - 0.245, yan + 0.035, 'saten', 0x3b4042, { rx: PI / 2, s: 14 }); }
  kesit(K, [[yan + 0.16, Y - 0.30], [yan + 0.16, t.yer], [ez - 0.30, t.yer], [ez - 0.30, t.yer + 0.17], [yan - 0.02, t.yer + 0.2]], 0.2, o, 'saten', PL); { const vz = ez + t.on * 0.42, vy = Math.max(t.yer + 0.2, Y - 0.46); K.torna([[0.05, 0], [0.034, 0.03], [0.012, 0.075]], o, vy, vz, 'kumas', KA, { s: 14 }); K.cubuk([o, vy + 0.05, vz], [o + 0.01, vy + 0.2, vz - 0.03], 0.008, 'metal', 0xb9bdb8, { s: 7 }); K.kure(0.026, o + 0.01, vy + 0.215, vz - 0.032, 'saten', 0x0f1112, { s: 12 }); K.cubuk([o, t.yer + 0.19, ez + 0.1], [o, t.yer + 0.3, ez + 0.3], 0.013, 'saten', KA, { s: 8 }); }
  /* torpido gözü, tutamak */ K.kutu(0.40, 0.012, 0.012, -h2 + 0.34, Y - 0.135, yan + 0.018, 'duz', 0x08090a); K.kutu(0.40, 0.012, 0.012, -h2 + 0.34, Y - 0.215, yan + 0.05, 'duz', 0x08090a); K.kutu(0.07, 0.018, 0.016, -h2 + 0.34, Y - 0.15, yan + 0.014, 'metal', 0x6b7170);
  if (t.ordu) { K.boru([[-h2 + 0.18, Y - 0.01, D + 0.06], [-h2 + 0.18, Y + 0.05, D + 0.03], [-h2 + 0.46, Y + 0.05, D + 0.03], [-h2 + 0.46, Y - 0.01, D + 0.06]], 0.011, 'saten', KA, { s: 7 }); K.kutu(0.16, 0.08, 0.13, -h2 + 0.62, Y + 0.05, D + 0.16, 'saten', 0x39412c); K.cubuk([-h2 + 0.68, Y + 0.08, D + 0.18], [-h2 + 0.70, Y + 0.30, D + 0.2], 0.004, 'saten', KA, { s: 4 }); K.boru([[-h2 + 0.6, Y + 0.05, D + 0.09], [-h2 + 0.56, Y - 0.06, D + 0.0], [-h2 + 0.5, Y - 0.1, D + 0.02]], 0.007, 'duz', KA, { s: 5 }); }
  else { K.kutu(0.09, 0.005, 0.13, -0.2, Y + 0.012, D + 0.2, 'saten', 0xc9bfa2, { ry: 0.3 }); }
  if (!t.acik && !t.dis) {
    const [uz, uy] = t.ust, eg = Math.atan2(C - uz, uy - Y), boy = Math.hypot(C - uz, uy - Y);
    /* ön direkler, cam çıtası, silecekler, tavan, güneşlik */
    for (const s of [-1, 1]) { K.cubuk([s * (h2 + 0.03), Y - 0.02, C + 0.01], [s * (h2 - 0.02), uy, uz], 0.036, 'saten', t.ordu ? sac : PL2, { s: 9 }); K.cubuk([s * h2 * 0.1, Y + 0.02, C + 0.03], [s * h2 * 0.1 + h2 * 0.62, Y + 0.02 + boy * 0.16 * Math.cos(eg), C + 0.035 - boy * 0.16 * Math.sin(eg)], 0.006, 'duz', KA, { s: 5 }); }
    K.kutu(w + 0.1, 0.05, 0.08, 0, uy + 0.01, uz, 'saten', PL2); kesit(K, [[uz, uy + 0.03], [uz - 0.03, uy], [ez - 0.9, uy + 0.015], [ez - 0.9, uy + 0.06], [uz, uy + 0.06]], w + 0.1, 0, 'kumas', t.ordu ? 0x565b48 : 0x8d8a80);
    for (const s of [-1, 1]) K.kutu(w * 0.33, 0.016, 0.15, s * w * 0.25, uy - 0.022, uz - 0.09, 'kumas', t.ordu ? 0x3d4433 : 0x77746b, { rx: 0.12 });
    /* dikiz aynası */ K.cubuk([0, uy, uz - 0.02], [0, uy - 0.055, uz - 0.05], 0.007, 'saten', KA, { s: 6 }); K.kutu(0.23, 0.062, 0.022, 0, uy - 0.075, uz - 0.055, 'saten', KA, { rx: 0.1, ry: 0.14 }); K.kutu(0.212, 0.048, 0.004, 0.001, uy - 0.075, uz - 0.068, 'parlak', 0x9fb4be, { rx: 0.1, ry: 0.14 });
    if (!t.ordu) { K.cubuk([0, uy - 0.1, uz - 0.06], [0, uy - 0.17, uz - 0.06], 0.0015, 'duz', 0xc9b27a, { s: 3 }); K.kure(0.014, 0, uy - 0.18, uz - 0.06, 'parlak', 0x2f6fb0, { s: 10 }); }
    /* kapılar: pencere altı, kolçak, kol, cam kolu, orta direk */
    for (const s of [-1, 1]) { const x = s * (h2 + 0.035), pa = Y + 0.02; K.kutu(0.05, pa - t.yer, t.on + 1.0, x, (pa + t.yer) / 2, ez + t.on * 0.5 - 0.42, 'saten', t.ordu ? sac : 0x4a4640); K.kutu(0.085, 0.03, t.on + 1.0, x, pa, ez + t.on * 0.5 - 0.42, 'saten', PL); K.kutu(0.07, 0.05, 0.42, s * (h2 - 0.02), pa - 0.24, ez + 0.05, 'kumas', PL2); K.kutu(0.02, 0.02, 0.1, s * (h2 - 0.005), pa - 0.13, ez + 0.3, 'metal', 0xaeb3ae); K.silindir(0.03, 0.03, 0.02, s * (h2 - 0.005), pa - 0.33, ez + 0.36, 'saten', KA, { rz: PI / 2, s: 12 }); K.cubuk([s * (h2 - 0.03), pa - 0.33, ez + 0.36], [s * (h2 - 0.03), pa - 0.27, ez + 0.3], 0.008, 'metal', 0x8b908c, { s: 6 }); K.kutu(0.05, uy - pa, 0.1, x, (uy + pa) / 2, ez - 0.36, 'saten', t.ordu ? sac : PL2); K.cubuk([s * (h2 + 0.02), uy + 0.0, uz], [s * (h2 + 0.02), uy + 0.0, ez - 0.9], 0.03, 'saten', PL2, { s: 8 }); if (t.kisa || t.ordu) { K.cubuk([s * (h2 + 0.06), uy - 0.12, uz + 0.1], [s * (h2 + 0.3), uy - 0.16, uz + 0.2], 0.011, 'metal', KA, { s: 6 }); K.kutu(0.17, 0.34, 0.06, s * (h2 + 0.33), uy - 0.3, uz + 0.22, 'duz', KA); K.kutu(0.145, 0.30, 0.006, s * (h2 + 0.33), uy - 0.3, uz + 0.187, 'parlak', 0x93a9b4); } }
    if (t.sira) { /* arka sıralar: dönüp bakınca oturanlar, yan camlar ve arka cam görünür */
      const zb = t.sira.at(-1)[0] - 0.44, za = ez - 0.90, u = za - zb, mz = (za + zb) / 2, pa = Y + 0.02, x = h2 + 0.035, sc = t.ordu ? sac : 0x4a4640, k2 = t.ordu ? 0x3f4633 : 0x5a5348; for (const s of [-1, 1]) { K.kutu(0.05, pa - t.yer, u, s * x, (pa + t.yer) / 2, mz, 'saten', sc); K.kutu(0.085, 0.03, u, s * x, pa, mz, 'saten', PL); K.cubuk([s * (h2 + 0.02), uy, za], [s * (h2 - 0.02), uy, zb], 0.03, 'saten', PL2, { s: 8 }); for (let i = 1; i <= Math.max(1, Math.round(u / 0.95)); i++) { const z = za - u * i / Math.max(1, Math.round(u / 0.95)); K.kutu(0.05, uy - pa, 0.09, s * x, (uy + pa) / 2, z + 0.045, 'saten', t.ordu ? sac : PL2); } }
      K.kutu(w + 0.1, 0.045, u + 0.04, 0, uy + 0.035, mz, 'kumas', t.ordu ? 0x565b48 : 0x8d8a80); K.kutu(w + 0.1, 0.03, u, 0, t.yer, mz, 'duz', 0x24282a); K.kutu(w + 0.1, pa - t.yer + 0.05, 0.05, 0, (pa + t.yer) / 2, zb, 'saten', sc); K.kutu(w + 0.1, 0.10, 0.05, 0, uy - 0.04, zb, 'saten', PL2); K.cubuk([-w * 0.12, uy + 0.0, mz], [w * 0.12, uy + 0.0, mz], 0.014, 'isik', 0x6d6a58, { s: 6 });
      for (const [z, g, X] of t.sira) koltukCiz(K, g, X, ey, z, k2, { kisi: g > 1.35 ? 3 : 2 }); }
    else /* arka duvar */ { K.kutu(w + 0.1, uy - t.yer, 0.04, 0, (uy + t.yer) / 2, ez - 0.92, 'saten', t.ordu ? sac : PL2); K.kutu(w * 0.62, 0.24, 0.01, 0, uy - 0.2, ez - 0.895, 'parlak', 0x7d97a3); }
  }
  /* taban, diz duvarı ve koltuklar */ K.kutu(w + 0.1, 0.03, t.on + 1.3, 0, t.yer, ez + t.on * 0.5 - 0.3, 'duz', 0x24282a); K.kutu(w + 0.1, Y - 0.03 - t.yer, 0.04, 0, (Y - 0.03 + t.yer) / 2, D + 0.27, 'duz', 0x24282a); if (!t.acik) for (const s of [-1, 1]) koltukCiz(K, 0.47, s * ex, ey, ez - 0.22, t.ordu ? 0x4a5239 : 0x5f584c, { sade: !!t.dis });
  for (const [x, u] of [[0.1, 0.05], [-0.02, 0.06], [-0.13, 0.06]]) K.kutu(u, 0.075, 0.012, ex + x, t.yer + 0.16, D + 0.12, 'metal', 0x4b504e, { rx: 0.5 });
  /* camın önünde kaput */ if (t.kaput && !t.dis) { const [z0, y0, z1, y1, g] = t.kaput; kesit(K, [[z0, y0], [z0 + 0.12, y0 + 0.012], [z1 - 0.2, y1 + 0.03], [z1, y1 - 0.05], [z1, y1 - 0.3], [z0, y0 - 0.3]], g, 0, t.ordu ? 'saten' : 'parlak', renk); for (const s of [-1, 1]) kesit(K, [[z0 + 0.05, y0 + 0.012], [z1 - 0.25, y1 + 0.04], [z1 - 0.25, y1 + 0.02], [z0 + 0.05, y0 - 0.01]], 0.03, s * g * 0.33, t.ordu ? 'saten' : 'parlak', renk); if (t.ordu) for (const s of [-1, 1]) { K.cubuk([s * g * 0.49, y1 - 0.1, z1 - 0.05], [s * g * 0.5, y1 + 0.32, z1 - 0.02], 0.007, 'saten', KA, { s: 5 }); K.kure(0.02, s * g * 0.5, y1 + 0.33, z1 - 0.02, 'saten', 0xd9b23a, { s: 8 }); } }
}
/** Direksiyon: göbeği merkezde, sürücü −Z'de. */
function simit(K, r, ordu) {
  K.simit(r, 0.0135, 0, 0, 0, 'saten', KA, { s: 40, k: 10 }); for (const a of [0, PI / 2, PI, PI * 1.5]) K.simit(r, 0.0148, 0, 0, 0, 'kumas', 0x24282a, { rz: a - 0.24, s: 12, k: 10, yay: 0.48 }); K.silindir(0.052, 0.06, 0.03, 0, 0, 0.004, 'saten', 0x1a1d1f, { rx: PI / 2, s: 24 }); K.simit(0.045, 0.003, 0, 0, -0.012, 'metal', 0x8b908d, { s: 24, k: 5 }); K.kutu(0.026, 0.026, 0.004, 0, 0, -0.013, 'metal', ordu ? 0xc9b86a : 0xb9bdb9, { rz: PI / 4 });
  for (const a of [PI * 0.04, PI * 0.96, PI * 1.5]) { const x = Math.cos(a), y = Math.sin(a); for (const q of [-1, 1]) K.cubuk([x * 0.045 - y * q * 0.012, y * 0.045 + x * q * 0.012, 0.0], [x * (r - 0.006) - y * q * 0.017, y * (r - 0.006) + x * q * 0.017, 0], 0.0075, 'metal', 0x565b5a, { s: 7 }); K.kutu(r - 0.05, 0.026, 0.008, x * r * 0.55, y * r * 0.55, -0.001, 'saten', 0x202426, { rz: a }); }
}
/* Direksiyonu tutan eller: silahtaki eldivenli elin aynısı (weapons/El.js).
   Duruş, simidin çemberine göre arandı: parmaklar dıştan dolanıp
   arkaya kapanır, başparmak önde simit boyunca uzanır, deri simide
   gömülmez. Çerçeve: X teğet (yukarı), Y dışarı, Z surücüden öteye. */
const TUT = { k: [-0.002, -0.002, -0.042], a: [-1.079, -1.501, -0.315], p: [[0.825, 1.214, 0.907, 0.082], [0.937, 1.414, 0.719, 0.009], [0.911, 1.216, 1.005, -0.094], [0.711, 1.126, 0.372, -0.152]], b: [0.054, -0.005, -0.472, 0.983] };
export class SurucuElleri {
  constructor(sahne) { this.kok = new THREE.Group(); this.kok.name = 'surucu-eller'; this.kok.visible = false; sahne.add(this.kok); this.sahne = sahne; this.el = {}; for (const t of ['sag', 'sol']) { const e = this.el[t] = elYap(t); e.parmaklariAyarla(TUT.p, TUT.b); e.grup.matrixAutoUpdate = false; this.kok.add(e.grup); } this.F = new THREE.Matrix4().compose(new THREE.Vector3(...TUT.k), new THREE.Quaternion().setFromEuler(new THREE.Euler(...TUT.a)), new THREE.Vector3(1, 1, 1)); this.B = new THREE.Matrix4(); this.S1 = new THREE.Matrix4().makeScale(-1, 1, 1); this.S2 = new THREE.Matrix4().makeScale(1, 1, -1); this.w = new THREE.Vector3(); this.t = { sag: 1, sol: 1 }; }
  /** ic: kokpitGuncelle'nin nesnesi; gor: {sag, sol} hangi el direksiyonda; dt */
  guncelle(arac, ic, gor, dt) {
    if (this.kok.parent !== ic.kolon) ic.kolon.add(this.kok); this.kok.visible = true; const h = ic.dir.rotation.z, kay = 0.85 * Math.tanh(h / 1.05), r = ic.r, E = ic.E; ic.kolon.updateWorldMatrix(true, false);
    for (const t of ['sag', 'sol']) { const e = this.el[t], hd = gor[t] ? 1 : 0; this.t[t] += (hd - this.t[t]) * Math.min(1, dt * 9); const u = this.t[t]; e.grup.visible = u > 0.03; if (!e.grup.visible) continue; const a = (t === 'sag' ? PI - 0.36 + kay : PI - 0.36 - kay), c = Math.cos(a), s = Math.sin(a), cek = (1 - u) * 0.34; this.B.set(s, c, 0, c * r + c * cek * 0.3, -c, s, 0, s * r - cek * 0.9, 0, 0, 1, -cek * 0.5, 0, 0, 0, 1); const M = e.grup.matrix.multiplyMatrices(this.B, this.F); if (t === 'sol') M.premultiply(this.S1).multiply(this.S2); e.grup.matrix.decompose(e.grup.position, e.grup.quaternion, e.grup.scale); e.grup.updateMatrixWorld(true); const yan = t === 'sag' ? -1 : 1; e.kolBagla(arac.dunya(E[0] + yan * 0.29, E[1] - 0.50, E[2] + 0.06, this.w)); e.grup.updateMatrixWorld(true); }
  }
  kapat() { this.kok.visible = false; this.t.sag = this.t.sol = 1; this.sahne.add(this.kok); }
}
const ibre = (K) => { K.kutu(0.0042, 0.052, 0.002, 0, 0.02, 0, 'isik', 0xff5b32); K.silindir(0.0075, 0.0075, 0.006, 0, 0, 0, 'saten', KA, { rx: PI / 2, s: 12 }); };

/* Dışarıdan camların ardında görünen iç: göğüslük, koltuklar, direksiyon,
   taban. Tip başına bir kez kurulur, araçlar aynı geometriyi paylaşır. */
/** Döşemeli koltuk: yan destekli minder ve arkalık, dikişler, iki çubuklu başlık. kisi > 1: sıra koltuk. */
function koltukCiz(K, g, x, ey, z, renk, { kisi = 1, sade = false } = {}) {
  const o = new THREE.Color(renk), koyu = o.clone().multiplyScalar(0.72).getHex(), dik = o.clone().multiplyScalar(0.5).getHex(), n = sade ? 1 : 3; pahli(K, g, 0.14, 0.50, x, ey - 0.665, z + 0.1, 'kumas', renk, { pah: 0.045, rx: -0.08 }); pahli(K, g, 0.60, 0.13, x, ey - 0.36, z - 0.19, 'kumas', renk, { pah: 0.05, rx: -0.14 }); if (!sade) for (const s of [-1, 1]) { pahli(K, 0.075, 0.10, 0.44, x + s * (g / 2 - 0.03), ey - 0.60, z + 0.09, 'kumas', koyu, { pah: 0.032, rx: -0.08 }); pahli(K, 0.075, 0.44, 0.10, x + s * (g / 2 - 0.03), ey - 0.40, z - 0.125, 'kumas', koyu, { pah: 0.034, rx: -0.14 }); }
  for (let k = 0; k < kisi; k++) { const X = x + (k - (kisi - 1) / 2) * g / kisi, w = Math.min(0.40, g / kisi - 0.08); if (!sade) for (let i = 0; i < n; i++) { K.kutu(w * 0.78, 0.006, 0.008, X, ey - 0.24 - i * 0.12, z - 0.133 + (0.12 - i * 0.12) * -0.14, 'kumas', dik, { rx: -0.14 }); K.kutu(w * 0.78, 0.006, 0.006, X, ey - 0.594, z + 0.0 + i * 0.12, 'kumas', dik); } pahli(K, 0.25, 0.15, 0.085, X, ey + 0.015, z - 0.255, 'kumas', renk, { pah: 0.036, rx: -0.14 }); for (const s of [-1, 1]) K.cubuk([X + s * 0.065, ey - 0.10, z - 0.235], [X + s * 0.065, ey - 0.03, z - 0.247], 0.006, 'metal', 0x9aa09d, { s: 6 }); if (!sade) K.kutu(0.05, 0.03, 0.03, X + 0.20, ey - 0.58, z - 0.08, 'saten', 0x8a2a20); }
  if (!sade) K.kutu(g * 0.8, Math.max(0.03, 0.10), 0.40, x, ey - 0.77, z + 0.08, 'saten', 0x1a1c18);
}
const DIS = new Map();
export const SIRALAR = { araba: [[-0.72, 1.16, 0]], cip: [[-1.02, 1.16, 0], [-1.62, 1.1, 0]], minibus: [[0.10, 1.3, -0.08], [-0.75, 1.3, -0.08], [-1.60, 1.4, 0]] };
function disKur(tip, t) {
  let g = DIS.get(tip); if (!g) { const [ex, ey, ez] = t.E, [f, a, r, eg] = t.dir; g = parca((K) => { ic(K, { ...t, dis: true, cam: t.cam - (tip === 'minibus' ? 0.24 : 0.06), w: t.w - 0.06, ...(tip === 'kamyon' ? { on: 0.33, cam: 0.46 } : null), hizli: 120 }, 0x59633f); K.it(ex, ey - a, ez + f, 0, eg); simit(K, r, t.ordu); K.cek(); const k = t.ordu ? 0x3f4633 : 0x5a5348; for (const [z, w, x] of SIRALAR[tip] ?? []) { koltukCiz(K, w, x, ey, z, k, { kisi: w > 1.35 ? 3 : 2, sade: true }); K.kutu(w + 0.1, 0.03, 1.0, x, t.yer, z, 'duz', 0x24282a); } }, 'arac-dis-ic'); DIS.set(tip, g); }
  const n = new THREE.Group(); n.name = 'arac-dis-ic'; for (const m of g.children) { const q = new THREE.Mesh(m.geometry, m.material); q.name = m.name; q.castShadow = false; q.receiveShadow = true; q.raycast = () => {}; q.userData.birlestirme = false; q.matrixAutoUpdate = false; n.add(q); } return n;
}

/** @returns {{kokpit, kolon, dir, r, E, ibreler}} hepsi `kokpit` altında */
export function kokpitKur(tip, renk) {
  const t = KOKPITLER[tip]; if (!t) return null; const [ex, ey, ez] = t.E, [f, a, r, eg] = t.dir, D = ez + t.on, Y = ey - t.alt; const kokpit = parca((K) => ic(K, { ...t, sira: SIRALAR[tip], hizli: tip === 'araba' ? 180 : 120 }, renk ?? 0x59633f), 'arac-kokpit'); /* kapalı kabinde yüzeyler birbirini aydınlatır: iç kaplama açık tutulur */ kokpit.traverse((n) => { const c = n.isMesh && n.geometry.attributes.color; if (!c || n.material.transparent) return; for (let i = 0; i < c.array.length; i++) if (c.itemSize < 4 || i % 4 < 3) c.array[i] = c.array instanceof Float32Array ? Math.min(1, c.array[i] * 1.7 + 0.012) : Math.min(255, c.array[i] * 1.7 + 3); });
  const kolon = new THREE.Group(); kolon.position.set(ex, ey - a, ez + f); kolon.rotation.x = eg; const dir = parca((K) => simit(K, r, t.ordu), 'direksiyon'); kolon.add(dir); kokpit.add(kolon);
  const ibreler = [-1, 1].map((s) => { const g = parca(ibre, 'ibre'); g.position.set(ex - s * 0.1053, Y + 0.020, D + 0.018); g.rotation.order = 'XYZ'; kokpit.add(g); return g; }); kokpit.visible = false; return { disIc: t.acik ? null : disKur(tip, t), kokpit, kolon, dir, r, E: t.E, ibreler, enHiz: tip === 'araba' ? 180 : 120 };
}
/** Direksiyon, eller ve ibreler. don: ön teker açısı, v: m/sn */
export function kokpitGuncelle(k, don, v, gaz) {
  const h = -don * 4.2; k.dir.rotation.z = h; const aci = (u) => PI * 0.75 - Math.min(1, u) * PI * 1.5, hz = Math.abs(v) * 3.6; k.ibreler[0].rotation.z = -aci(hz / k.enHiz); const dv = 0.14 + Math.min(0.72, (hz % 34) / 34 * 0.42 + Math.abs(gaz) * 0.24); k.dv = (k.dv ?? dv) + (dv - (k.dv ?? dv)) * 0.08; k.ibreler[1].rotation.z = -aci(k.dv);
}

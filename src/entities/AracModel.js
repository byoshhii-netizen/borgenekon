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
import { aracCami } from '../world/AracCami.js';
import { AYRINTI, camliCiz, Kabuk, pahli, farYuvarlak, farKutu, izgara, silecek, camurluk, katli } from '../world/Kaporta.js';
import { KOKPITLER, kokpitKur } from './Kokpit.js';
import { agMalzemesi, boranGovde, boranKule, boranNamlu, kalkanGovde, kalkanKule, kalkanNamlu } from './Tanklar.js';
import { FUZE_ARACLARI, fuzeAraciKur } from './FuzeAraci.js';
import { COL_ARACLARI, TULGAR_RENK, pikapCiz, ikizKaideCiz, ikizNamluCiz, tulgarCiz, tulgarKuleCiz, tulgarNamluCiz } from './ColAraclari.js';

import { ZIRHLI_ARACLAR, ZIRHLI_CIZ, ZRENK } from './ZirhliAraclar.js';

const PI = Math.PI, KA = 0x1b1d1c, CM = 0x6f8a96;
const RENK = { biz: { a: 0x59633f, k: 0x464f32, c: 0x6b6f49, d: 0x2d3028 }, volk: { a: 0x55646a, k: 0x3e4b51, c: 0x6d7b80, d: 0x2a3135 }, boran: { a: 0x46523a, k: 0x353f2d, c: 0x505d43, d: 0x242822 }, kalkan: { a: 0x474f36, k: 0x3a422e, c: 0x525a3e, d: 0x2a2d25 } };

const parca = (ciz, ad, golge = true) => { const g = new THREE.Group(), K = new Kurucu(KATMAN); ciz(K); K.bitir(g, { ...yapiMalzemeleri(), ...(K.kumeler?.has('ag') ? { ag: agMalzemesi() } : null), ...(K.kumeler?.has('araccam') ? { araccam: aracCami() } : null) }, { ad, golge, golgesiz: ['atlas', 'isik', 'cam'] }); g.name = ad; return g; };
/** Eteklere toz: yere yakın sac toprağın rengine çalar. */
const tozla = (g, y0, y1, k) => { for (const m of g.children) { const c = m.geometry.attributes.color, p = m.geometry.attributes.position; if (!c || !m.name.endsWith('yuzey')) continue; for (let i = 0; i < c.count; i++) { const t = Math.min(1, Math.max(0, (y1 - p.getY(i)) / (y1 - y0))) * k; if (t > 0) c.setXYZ(i, c.getX(i) * (1 - t) + 0.60 * t, c.getY(i) * (1 - t) + 0.545 * t, c.getZ(i) * (1 - t) + 0.45 * t); } } return g; };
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

/* ============================================================
   TEKERLEKLİLER
   ============================================================ */
/** Burunsuz ağır kabin: ön taraf z = 3.4 */
function agirKabin(K, R, no) {
  const B = 0x0a0b0b, cm = 0x51666f;
  const g = new Kabuk({ z0: 0.52, z1: 3.40, y0: [[0.52, 1.0], [1.7, 1.0], [1.72, 0.92], [3.40, 0.86]], y1: [[0.52, 2.96], [0.66, 3.04], [2.5, 3.06], [2.76, 3.0], [3.18, 2.02], [3.32, 1.80], [3.40, 1.62]], w0: [[0.52, 1.18], [3.0, 1.20], [3.40, 1.13]], w1: [[0.52, 1.12], [2.7, 1.12], [3.2, 1.18], [3.40, 1.11]], rx: [[0.52, 0.10], [2.7, 0.12], [3.2, 0.09], [3.40, 0.08]], ry: [[0.52, 0.09], [2.7, 0.10], [3.2, 0.06], [3.40, 0.08]], bom: 0.02, tac: 0.03, yay: [{ z: 2.45, y: 0.62, R: 0.76, k: 0.86, dudak: 0.02, dudakMal: 'duz', dudakRenk: KA }] });
  g.ciz(K, 'saten', R.a); /* iki parça ön cam, siyah kuşak */ for (const s of [-1, 1]) g.cam(K, s * 0.018, s * 0.46, [2.80, 3.14], [2.80, 3.14], { yuv: 0.05, fitil: 0.035, renk: cm }); silecek(K, [-0.62, 1.98, 3.23], [-0.40, 2.34, 3.08], [0.30, 0.02, 0]); silecek(K, [0.40, 1.98, 3.23], [0.62, 2.34, 3.08], [0.30, 0.02, 0]);
  for (const s of [-1, 1]) {
    const q = (z, y) => g.qy(z, y, s); g.cam(K, q(2, 2.04), q(2, 2.80), [1.74, 2.92], [1.74, 2.62], { yuv: 0.05, renk: cm }); g.cam(K, q(1, 2.10), q(1, 2.78), [0.78, 1.42], [0.78, 1.42], { yuv: 0.06, renk: cm });
    g.cizgi(K, [[1.62, q(1.62, 1.04)], [1.62, q(1.62, 2.92)], [2.70, q(2.7, 2.92)], [3.06, q(3.06, 2.02)], [3.06, q(3.06, 1.46)]], 0.012); g.cizgi(K, [[1.62, q(1.62, 1.06)], [1.72, q(1.72, 1.08)]], 0.012); g.kol(K, 1.80, 1.80, s, R.d, 0.18); g.levha(K, q(2, 1.70), q(2, 1.62), [1.68, 3.02], [1.68, 3.02], 'saten', R.k, { pay: 0.008, nz: 5, nq: 1 });
    /* ayna takımı, basamaklar, çamurluk */ K.boru([[s * 1.15, 2.80, 2.80], [s * 1.40, 2.78, 3.0], [s * 1.42, 2.10, 3.06], [s * 1.20, 1.98, 3.02]], 0.014, 'metal', KA, { s: 6 }); pahli(K, 0.20, 0.42, 0.07, s * 1.43, 2.52, 3.02, 'duz', KA, { pah: 0.022 }); K.kutu(0.17, 0.38, 0.006, s * 1.43, 2.52, 2.982, 'parlak', 0x9fb0b8); pahli(K, 0.18, 0.18, 0.07, s * 1.43, 2.18, 3.04, 'duz', KA, { pah: 0.022 });
    for (const y of [0.56, 0.84]) { pahli(K, 0.22, 0.04, 0.44, s * 1.08, y, 1.50, 'metal', R.d, { pah: 0.008 }); for (let i = 0; i < 4; i++) K.kutu(0.18, 0.012, 0.03, s * 1.08, y + 0.024, 1.35 + i * 0.1, 'metal', 0x5a5d58); } K.cubuk([s * 1.215, 1.2, 1.56], [s * 1.215, 2.2, 1.56], 0.014, 'metal', KA, { s: 6 });
    /* far kümesi */ K.it(s * 0.90, 1.10, 3.42); pahli(K, 0.46, 0.30, 0.06, 0, 0, -0.02, 'duz', KA, { pah: 0.02 }); farYuvarlak(K, -s * 0.10, 0, 0.018, 0.098, { mal: 'saten', cerceve: R.d }); farYuvarlak(K, s * 0.11, 0.0, 0.016, 0.07, { mal: 'saten', cerceve: R.d }); K.kutu(0.40, 0.035, 0.02, 0, -0.125, 0.016, 'parlak', 0xd9842a); for (const y of [-0.05, 0.05]) K.cubuk([-0.22, y, 0.05], [0.22, y, 0.05], 0.006, 'metal', R.d, { s: 4 }); K.cek();
  }
  /* yüz: ızgara, amblem çıtası, tampon, çekme */ izgara(K, 0, 1.36, 3.425, 1.34, 0.36, 6, { renk: R.k, cerceve: R.k }); pahli(K, 1.5, 0.07, 0.04, 0, 1.63, 3.40, 'saten', R.k, { pah: 0.012 }); pahli(K, 2.42, 0.30, 0.20, 0, 0.76, 3.46, 'saten', R.k, { pah: 0.045 }); for (const s of [-1, 1]) { pahli(K, 0.30, 0.30, 0.20, s * 1.17, 0.76, 3.35, 'saten', R.k, { pah: 0.045, ry: s * 0.65 }); K.torna([[0.05, 0], [0.065, 0.03], [0.05, 0.06]], s * 0.55, 0.76, 3.55, 'metal', R.d, { rx: PI / 2, s: 12 }); K.simit(0.07, 0.018, s * 0.55, 0.76, 3.64, 'metal', R.d, { s: 12, ry: PI / 2 }); } K.kutu(1.0, 0.03, 0.24, 0, 0.92, 3.46, 'metal', R.d); K.yaprak(0.7, 0.24, 0, 0.76, 3.565, 'atlas', 0xffffff, { uv: kapiNo(no, R === RENK.volk) });
  /* tavan: güneşlik, tepe lambaları, kapak, klima, korna */ for (const s of [-1, 1]) { const u = g.nokta(2.82, s * 0.3); K.cubuk([s * 0.9, 2.98, 2.80], [s * 0.9, 2.92, 3.02], 0.012, 'metal', KA); } pahli(K, 2.0, 0.025, 0.24, 0, 2.95, 2.98, 'duz', KA, { pah: 0.008, rx: 0.30 }); for (const x of [-0.8, -0.27, 0.27, 0.8]) { pahli(K, 0.17, 0.09, 0.12, x, 3.11, 2.44, 'saten', R.k, { pah: 0.02 }); K.kutu(0.14, 0.055, 0.012, x, 3.11, 2.503, 'isik', 0xffb347); } K.torna([[0.36, 0], [0.36, 0.05], [0.32, 0.08], [0.001, 0.095]], -0.45, 3.07, 1.45, 'saten', R.k, { s: 24 }); pahli(K, 0.72, 0.15, 0.80, 0.52, 3.13, 1.35, 'saten', R.k, { pah: 0.04 }); for (let i = 0; i < 5; i++) K.kutu(0.56, 0.012, 0.03, 0.52, 3.21, 1.1 + i * 0.12, 'duz', B); for (const x of [-0.12, 0.02]) K.torna([[0.02, 0], [0.022, 0.24], [0.05, 0.34], [0.055, 0.35]], x, 3.14, 1.98, 'metal', 0x8d928d, { rx: PI / 2, s: 12 }); K.boru([[-1.05, 3.02, 0.7], [-1.06, 3.9, 0.66], [-1.05, 4.7, 0.5]], 0.008, 'metal', KA, { s: 4 }); g.levha(K, -0.42, 0.42, [0.56, 0.60], [0.56, 0.60], 'saten', R.k, { pay: 0.01, nz: 1, nq: 4 });
}
function cekici(K, R, no) {
  /* burunsuz kabin, 4 dingil */
  for (const s of [-1, 1]) pahli(K, 0.13, 0.30, 7.2, s * 0.42, 0.94, -0.2, 'metal', R.d, { pah: 0.014 }); for (const z of [-3.6, -2.6, -1.4, -0.3, 0.6, 1.8, 3.0]) K.kutu(0.74, 0.18, 0.11, 0, 0.94, z, 'metal', R.d); for (const z of [2.45, 1.05, -1.95, -3.25]) { K.cubuk([-1.0, 0.6, z], [1.0, 0.6, z], 0.085, 'metal', R.d, { s: 10 }); K.kure(1, 0, 0.6, z, 'metal', R.d, { o: [0.22, 0.22, 0.19], s: 14 }); for (const s of [-1, 1]) { A.teker(K, s * 1.08, 0.6, z, 0.6, 0.36, R.a, true); K.torna([[0.07, 0], [0.09, 0.02], [0.09, 0.2], [0.07, 0.24]], s * 0.62, 0.74, z + 0.12, 'duz', KA, { s: 12 }); } }
  agirKabin(K, R, no); for (const s of [-1, 1]) { camurluk(K, s * 1.05, 0.6, 1.05, 0.72, 0.38, R.k, { a0: 0.5, a1: 2.5, n: 6 }); camurluk(K, s * 1.05, 0.6, -1.95, 0.72, 0.40, R.k, { a0: 0.2, a1: 1.62, n: 5 }); camurluk(K, s * 1.05, 0.6, -3.25, 0.72, 0.40, R.k, { a0: 1.52, a1: 2.95, n: 5 }); K.kutu(0.40, 0.42, 0.014, s * 1.05, 0.62, -4.0, 'duz', KA); farKutu(K, s * 0.98, 0.98, -3.86, 0.28, 0.12, { ry: PI, renk: 0x9c1d16, cam: 0xc23428, cerceve: R.d }); }
  /* depo, akü sandığı, egzoz kulesi, beşinci teker */ K.torna([[0.30, 0], [0.33, 0.03], [0.33, 1.42], [0.30, 1.45]], -1.02, 0.92, -1.12, 'metal', 0x8d928d, { rx: PI / 2, s: 20 }); for (const z of [-0.75, 0.0]) K.torna([[0.338, 0], [0.338, 0.05]], -1.02, 0.92, z, 'metal', R.d, { rx: PI / 2, s: 20 }); K.torna([[0.05, 0], [0.05, 0.05]], -0.88, 1.22, -0.2, 'metal', KA, { s: 12 }); pahli(K, 0.46, 0.56, 1.10, 1.02, 0.96, -0.45, 'saten', R.k, { pah: 0.03 }); K.kutu(0.012, 0.44, 0.94, 1.252, 0.96, -0.45, 'saten', R.a); for (const z of [-0.75, -0.15]) pahli(K, 0.02, 0.09, 0.05, 1.262, 1.1, z, 'metal', R.d, { pah: 0.006 }); K.torna([[0.06, 0], [0.06, 0.5], [0.11, 0.55], [0.11, 1.7], [0.07, 1.76], [0.06, 2.3]], -0.98, 1.12, 0.30, 'metal', 0x5a5d59, { s: 14 }); K.torna([[0.125, 0], [0.125, 1.0]], -0.98, 1.75, 0.30, 'metal', 0x2e312f, { s: 14 }); K.boru([[-0.98, 3.40, 0.30], [-0.98, 3.50, 0.29], [-0.98, 3.58, 0.18]], 0.055, 'metal', 0x5a5d59, { s: 8 }); pahli(K, 0.9, 1.5, 0.36, 0.42, 1.95, 0.24, 'saten', R.k, { pah: 0.05 }); for (let i = 0; i < 8; i++) K.kutu(0.74, 0.02, 0.02, 0.42, 1.4 + i * 0.15, 0.055, 'duz', KA);
  pahli(K, 1.0, 0.08, 1.2, 0, 1.12, -2.6, 'metal', R.d, { pah: 0.012 }); K.torna([[0.001, 0.02], [0.42, 0.03], [0.50, 0.0], [0.50, -0.08]].reverse(), 0, 1.24, -2.6, 'metal', 0x3a3d3a, { s: 26 }); K.kutu(0.12, 0.05, 0.5, 0, 1.27, -2.9, 'duz', 0x0c0d0c); for (const s of [-1, 1]) K.boru([[s * 0.3, 1.5, 0.05], [s * 0.34, 1.2, -0.5], [s * 0.2, 1.3, -1.1], [s * 0.12, 1.42, -1.8]], 0.014, 'saten', s > 0 ? 0xa32a1e : 0x2a4a8a, { s: 5 });
}
/** Dorse: y=0 yer, z=0 perno (önü). Arkaya uzanır. */
function dorse(K, R, no) {
  for (const s of [-1, 1]) { pahli(K, 0.14, 0.34, 10.2, s * 0.52, 1.22, -4.6, 'metal', R.d, { pah: 0.014 }); K.kutu(0.06, 0.14, 10.4, s * 1.23, 1.36, -4.6, 'metal', R.d); } for (let i = 0; i < 12; i++) K.kutu(2.42, 0.10, 0.09, 0, 1.36, 0.4 - i * 0.92, 'metal', R.d); K.kutu(2.55, 0.08, 10.4, 0, 1.45, -4.6, 'tahta', 0x6b5a3a); for (const z of [-7.0, -8.2, -9.3]) { K.cubuk([-1.02, 0.55, z], [1.02, 0.55, z], 0.085, 'metal', R.d, { s: 10 }); for (const s of [-1, 1]) { A.teker(K, s * 1.08, 0.55, z, 0.55, 0.36, R.a, true); K.torna([[0.08, 0], [0.10, 0.02], [0.10, 0.2], [0.08, 0.23]], s * 0.62, 0.72, z + 0.1, 'duz', KA, { s: 12 }); for (let i = 0; i < 3; i++) K.kutu(0.08, 0.02, 0.9 - i * 0.2, s * 0.66, 0.66 + i * 0.022, z, 'metal', 0x1d1f1d); } }
  const kpk = (u, h, x, y, z, ry, n) => { K.it(x, y, z, ry); pahli(K, u, h, 0.045, 0, 0, 0, 'saten', R.a, { pah: 0.012 }); for (let i = 0; i < n; i++) { const g = u / n; pahli(K, g - 0.14, h * 0.62, 0.02, -u / 2 + (i + 0.5) * g, 0, 0.026, 'saten', i % 2 ? R.a : R.c, { pah: 0.012 }); pahli(K, 0.07, h + 0.06, 0.05, -u / 2 + i * g + 0.03, 0, 0.03, 'saten', R.k, { pah: 0.012 }); } for (const q of [-1, 1]) pahli(K, u, 0.05, 0.075, 0, q * (h / 2 - 0.02), 0, 'saten', R.k, { pah: 0.014 }); K.cek(); };
  for (const s of [-1, 1]) { kpk(10.4, 0.75, s * 1.27, 1.85, -4.6, s * PI / 2, 10); K.kutu(0.42, 0.06, 9.8, s * 0.98, 1.92, -4.6, 'tahta', 0x7a6440); /* destek ayağı, takım sandığı, stop */ K.cubuk([s * 0.7, 1.2, -1.6], [s * 0.7, 0.38, -1.6], 0.075, 'metal', R.d, { s: 10 }); K.cubuk([s * 0.7, 1.15, -2.3], [s * 0.7, 0.62, -1.65], 0.03, 'metal', R.d); pahli(K, 0.32, 0.05, 0.32, s * 0.7, 0.34, -1.6, 'metal', R.d, { pah: 0.012 }); pahli(K, 0.42, 0.46, 1.1, s * 1.0, 0.86, -4.2, 'saten', R.k, { pah: 0.03 }); K.kutu(0.012, 0.35, 0.95, s * 1.212, 0.86, -4.2, 'saten', R.a); farKutu(K, s * 0.98, 1.22, -9.84, 0.34, 0.14, { ry: PI, renk: 0x9c1d16, cam: 0xc23428, cerceve: R.d, dilim: 3 }); K.kutu(0.36, 0.5, 0.014, s * 1.06, 0.62, -9.92, 'duz', KA); camurluk(K, s * 1.08, 0.55, -7.0, 0.66, 0.40, R.k, { a0: 0.15, a1: 1.6, n: 4 }); camurluk(K, s * 1.08, 0.55, -9.3, 0.66, 0.40, R.k, { a0: 1.55, a1: 2.9, n: 4 }); for (let i = 0; i < 7; i++) K.kutu(0.012, 0.06, 0.12, s * 1.265, 1.36, -0.6 - i * 1.4, 'parlak', i % 2 ? 0xd9842a : 0xc23428); }
  K.torna([[0.03, 0.04], [0.06, 0.02], [0.05, -0.06], [0.07, -0.10]], 0, 1.30, 0, 'metal', 0x5a5d58, { s: 14 }); K.cubuk([-1.0, 0.68, -9.9], [1.0, 0.68, -9.9], 0.055, 'metal', R.d, { s: 10 }); { const L = A.TEKER.liste; A.TEKER.liste = null; K.it(0, 0.92, -5.7, 0, 0, PI / 2); A.teker(K, 0, 0, 0, 0.5, 0.3, R.a, true); K.cek(); A.TEKER.liste = L; }
  const w = 2.56, Bz = [[-w / 2 - 0.02, 2.15], [-w / 2 + 0.02, 3.2], [-w / 2 + 0.3, 3.58], [-0.4, 3.72], [0.4, 3.72], [w / 2 - 0.3, 3.58], [w / 2 - 0.02, 3.2], [w / 2 + 0.02, 2.15]]; /* branda öne toplanmış, kasnaklar açık: askerler oturduğu yerde görünür */ for (let i = 0; i < 6; i++) K.boru(Bz.map(([a, b]) => [a, b - 0.02, 0.2 - i * 1.94]), 0.026, 'metal', R.d); for (const s of [-1, 1]) { K.cubuk([s * (w / 2 - 0.3), 3.56, 0.3], [s * (w / 2 - 0.3), 3.56, -9.6], 0.018, 'metal', R.d); K.cubuk([s * (w / 2 + 0.005), 2.7, 0.3], [s * (w / 2 + 0.005), 2.7, -9.6], 0.014, 'metal', R.d); } K.torna([[0.02, 0], [0.18, 0.04], [0.21, 0.5], [0.19, 1.15], [0.21, 1.8], [0.18, 2.26], [0.02, 2.3]], 1.15, 3.70, 0.22, 'kumas', 0x646b45, { rz: PI / 2, s: 16 }); for (const x of [-0.75, 0, 0.75]) K.torna([[0.215, 0], [0.215, 0.05]], x, 3.70, 0.22, 'kumas', 0x3a3f28, { rz: PI / 2, s: 16 });
  kpk(2.5, 0.72, 0, 1.85, 0.58, 0, 3); kpk(2.5, 0.6, 0, 1.8, -9.78, PI, 3);
  K.yaprak(0.7, 0.26, 0, 1.45, -9.86, 'atlas', 0xffffff, { ry: PI, uv: kapiNo(no, R === RENK.volk) }); for (const s of [-1, 1]) K.yaprak(0.6, 0.6, s * 1.345, 1.85, -5.15, 'atlas', 0xffffff, { ry: s * PI / 2, uv: nisan(R === RENK.volk) });
}
/** Cipin içi: direkler, tavan astarı, kapı üstleri, kalın cam çerçeveleri (yalnız içeriden bakarken). */
function cipIci(K, R) {
  const I = 0x3a4030, D = 0x24271f; for (const s of [-1, 1]) { K.cubuk([s * 0.735, 1.17, 0.80], [s * 0.640, 1.89, 0.33], 0.034, 'saten', R.k, { s: 8 }); K.cubuk([s * 0.645, 1.88, 0.35], [s * 0.645, 1.88, -1.90], 0.040, 'kumas', D, { s: 8 }); for (const z of [-0.38, -1.25, -1.88]) K.cubuk([s * 0.755, 1.17, z], [s * 0.650, 1.88, z], 0.036, 'saten', I, { s: 8 }); pahli(K, 0.075, 0.07, 2.6, s * 0.745, 1.165, -0.52, 'saten', I, { pah: 0.02 }); pahli(K, 0.05, 0.42, 0.92, s * 0.735, 0.92, 0.10, 'saten', I, { pah: 0.02 }); pahli(K, 0.05, 0.05, 0.30, s * 0.70, 1.02, 0.06, 'duz', KA, { pah: 0.015 }); /* güneşlik, tutamak */ K.it(s * 0.32, 1.845, 0.30, 0, 0.35); pahli(K, 0.46, 0.012, 0.15, 0, 0, 0, 'kumas', D, { pah: 0.005 }); K.cek(); K.boru([[s * 0.60, 1.855, -0.02], [s * 0.585, 1.80, -0.04], [s * 0.585, 1.80, -0.20], [s * 0.60, 1.855, -0.22]], 0.010, 'duz', KA); }
  K.cubuk([0, 1.17, 0.815], [0, 1.89, 0.335], 0.026, 'saten', R.k, { s: 8 }); K.cubuk([-0.64, 1.885, 0.33], [0.64, 1.885, 0.33], 0.042, 'saten', R.k, { s: 8 }); pahli(K, 1.50, 0.05, 0.16, 0, 1.155, 0.80, 'duz', D, { pah: 0.016 }); K.kutu(1.30, 0.02, 2.24, 0, 1.915, -0.79, 'kumas', 0x4a4f3c); for (const z of [-0.25, -0.95, -1.6]) K.kutu(1.28, 0.028, 0.05, 0, 1.898, z, 'saten', I); pahli(K, 0.20, 0.055, 0.03, 0, 1.79, 0.33, 'duz', KA, { pah: 0.012 }); K.kutu(0.18, 0.042, 0.004, 0, 1.79, 0.313, 'parlak', 0x8d9ba2);
}
/** Cipin arkasındaki makineli: kule ve namlu birlikte döner. */
function cipSilah(K, R) { K.torna([[0.30, -0.02], [0.30, 0.03], [0.24, 0.05], [0.16, 0.06], [0.12, 0.12], [0.001, 0.12]], 0, 0, 0, 'metal', R.d, { s: 22 }); K.torna([[0.055, 0], [0.055, 0.28], [0.07, 0.30], [0.07, 0.34]], 0, 0.08, 0, 'metal', R.d, { s: 14 }); for (const s of [-1, 1]) pahli(K, 0.022, 0.16, 0.12, s * 0.10, 0.42, 0, 'metal', R.d, { pah: 0.006 }); K.kutu(0.2, 0.03, 0.12, 0, 0.35, 0, 'metal', R.d); }
/* ağır makineli: kaburgalı namlu, ağız freni, kapak, şeritli sandık, kürek kabza, iki kanat kalkan */
function cipNamlu(K, R) {
  pahli(K, 0.13, 0.16, 0.60, 0, 0.03, -0.02, 'metal', 0x232626, { pah: 0.02 }); pahli(K, 0.14, 0.045, 0.34, 0, 0.125, 0.02, 'metal', 0x2d3030, { pah: 0.014 }); K.torna([[0.045, 0], [0.045, 0.10], [0.03, 0.12], [0.03, 0.16]], 0, 0.05, 0.28, 'metal', 0x1f2121, { rx: PI / 2, s: 16 }); K.torna([[0.026, 0], [0.024, 0.92], [0.024, 0.93], [0.05, 0.96], [0.052, 1.08], [0.03, 1.10], [0.014, 1.10]], 0, 0.05, 0.40, 'metal', 0x1c1e1e, { rx: PI / 2, s: 16 }); for (let i = 0; i < 11; i++) K.torna([[0.026, 0], [0.041, 0.006], [0.041, 0.014], [0.026, 0.02]], 0, 0.05, 0.45 + i * 0.034, 'metal', 0x262929, { rx: PI / 2, s: 16 });
  pahli(K, 0.17, 0.20, 0.30, 0.185, -0.02, 0.0, 'saten', R.k, { pah: 0.016 }); for (let i = 0; i < 6; i++) K.torna([[0.002, 0], [0.008, 0.004], [0.008, 0.075], [0.005, 0.085], [0.004, 0.105], [0.001, 0.118]], 0.16 - i * 0.022, 0.105 + Math.sin(i * 0.6) * 0.012, -0.05, 'metal', 0xb08a3a, { rx: PI / 2, s: 8 }); for (const s of [-1, 1]) { K.cubuk([s * 0.045, 0.02, -0.30], [s * 0.05, 0.02, -0.40], 0.012, 'metal', KA); K.torna([[0.012, 0], [0.018, 0.02], [0.016, 0.08], [0.018, 0.12], [0.012, 0.14]], s * 0.055, -0.05, -0.41, 'duz', 0x151616, { s: 10 }); pahli(K, 0.30, 0.52, 0.014, s * 0.24, 0.12, 0.33, 'saten', R.a, { pah: 0.005, ry: s * 0.22, rx: -0.12 }); for (const y of [-0.05, 0.28]) K.silindir(0.012, 0.012, 0.03, s * 0.14, y, 0.34, 'metal', R.d, { rx: PI / 2, s: 6 }); } K.kutu(0.18, 0.12, 0.014, 0, -0.08, 0.33, 'saten', R.a); K.kutu(0.02, 0.05, 0.02, 0, 0.175, 0.16, 'metal', KA); K.boru([[-0.075, 0.05, -0.1], [-0.12, 0.05, -0.1], [-0.12, 0.05, -0.14]], 0.010, 'metal', KA, { s: 5 });
}

/* ============================================================
   KATALOG
   koltuk noktaları: oturanın kalça hizası; goz: sürücü gözü
   ============================================================ */
/** Kasada iki karşılıklı sıra: [x, y, z, dönüş]. Oturan ortaya bakar. */
const SIRA = (n, x, y, z0, adim) => Array.from({ length: n }, (_, i) => [i % 2 ? x : -x, y, z0 + (i >> 1) * adim, i % 2 ? -PI / 2 : PI / 2]);
export const ARACLAR = {
  kalkan: { ad: 'KALKAN', volkAd: 'BORAN', tur: 'tank', g: 3.6, d: 7.0, h: 2.5, can: 1500, hiz: 12.5, geri: 6, ivme: 4.4, don: 0.95, tirman: 0.7, kap: 4, zirh: 1, goz: [0.62, 2.75, -0.1], yari: 1.75, daire: [-1.9, 0, 1.9], kamera: [10.5, 4.6], ses: 0.55, surucu: null, yolcu: null, arka: [[-0.95, 1.95, -2.5], [0.95, 1.95, -2.5], [-0.95, 1.95, -1.7], [0.95, 1.95, -1.7]] },
  tir: { ad: 'ASKERÎ TIR', volkAd: 'YÜK TIRI', tur: 'teker', g: 2.6, d: 7.6, h: 3.1, can: 620, hiz: 19, geri: 5, ivme: 3.0, don: 0.52, ding: 4.6, tirman: 0.5, kap: 17, zirh: 0.35, goz: KOKPITLER.tir.E, yari: 1.35, daire: [-2.4, 0, 2.3], kamera: [15.5, 5.4], ses: 0.7, surucu: [0.6, 1.72, 1.7], yolcu: [-0.6, 1.72, 1.7], arka: SIRA(16, 0.96, 2.06, 0, -1.22), dorsede: true, kapali: true, perno: -2.6 },
  kamyon: { ad: 'ASKERÎ KAMYON', volkAd: 'ASKERÎ KAMYON', tur: 'teker', g: 2.5, d: 6.7, h: 2.9, can: 460, hiz: 21, geri: 6, ivme: 4.2, don: 0.58, ding: 3.9, tirman: 0.55, kap: 9, zirh: 0.3, goz: KOKPITLER.kamyon.E, yari: 1.25, daire: [-2.1, 0, 2.1], kamera: [10, 4], ses: 0.85, surucu: [0.5, 1.32, 1.42], yolcu: [-0.5, 1.32, 1.42], arka: SIRA(8, 0.88, 1.64, 0.3, -0.95), kapali: true },
  cip: { ad: 'ARAZİ CİPİ', volkAd: 'KEŞİF CİPİ', tur: 'teker', g: 1.72, d: 4.1, h: 1.95, can: 320, hiz: 26, geri: 8, ivme: 7.5, don: 0.62, ding: 2.6, tirman: 0.62, kap: 5, zirh: 0.12, goz: KOKPITLER.cip.E, yari: 0.92, daire: [-1.15, 0, 1.15], kamera: [6.8, 2.8], ses: 1.25, surucu: [0.33, 1.03, -0.2], yolcu: [-0.33, 1.03, -0.2], arka: null, kapali: true },
  araba: { ad: 'SİVİL ARABA', volkAd: 'SİVİL ARABA', tur: 'teker', g: 1.66, d: 4.1, h: 1.45, can: 200, hiz: 30, geri: 9, ivme: 8.5, don: 0.6, ding: 2.6, tirman: 0.45, kap: 3, zirh: 0.12, goz: KOKPITLER.araba.E, yari: 0.9, daire: [-1.15, 0, 1.15], kamera: [6.6, 2.5], ses: 1.5, surucu: [0.36, 0.46, -0.08], yolcu: [-0.36, 0.46, -0.08], arka: null, kapali: true },
  kamyonet: { ad: 'KAMYONET', volkAd: 'KAMYONET', tur: 'teker', g: 1.72, d: 4.5, h: 1.85, can: 260, hiz: 25, geri: 8, ivme: 6.5, don: 0.6, ding: 2.8, tirman: 0.52, kap: 4, zirh: 0.15, goz: KOKPITLER.kamyonet.E, yari: 0.95, daire: [-1.35, 0, 1.35], kamera: [7.2, 3], ses: 1.15, surucu: [0.38, 0.92, 0.72], yolcu: [-0.38, 0.92, 0.72], arka: [[-0.42, 1.12, -0.5], [0.42, 1.12, -0.5], [-0.42, 1.12, -1.4], [0.42, 1.12, -1.4]] },
  minibus: { ad: 'MİNİBÜS', volkAd: 'MİNİBÜS', tur: 'teker', g: 1.85, d: 4.7, h: 2.2, can: 280, hiz: 24, geri: 8, ivme: 5.6, don: 0.58, ding: 3.0, tirman: 0.45, kap: 8, zirh: 0.15, goz: KOKPITLER.minibus.E, yari: 1.0, daire: [-1.4, 0, 1.4], kamera: [7.8, 3.3], ses: 1.1, surucu: [0.48, 1.0, 1.1], yolcu: [-0.48, 1.0, 1.1], arka: null, kapali: true },
  traktor: { ad: 'TRAKTÖR', volkAd: 'TRAKTÖR', tur: 'teker', g: 1.8, d: 3.4, h: 2.2, can: 240, hiz: 9.5, geri: 4, ivme: 3.4, don: 0.72, ding: 1.8, tirman: 0.75, kap: 1, zirh: 0.2, goz: [0, 2.12, -0.62], yari: 0.95, daire: [-0.7, 0.8], kamera: [6.4, 2.8], ses: 0.75, surucu: [0, 1.36, -0.55], yolcu: [-0.55, 1.5, -0.6], arka: [[0.55, 1.5, -0.6]] },
  ...COL_ARACLARI,
  ...ZIRHLI_ARACLAR,
  ...FUZE_ARACLARI
};

{ const p = ARACLAR.pikap, y = ARACLAR.yagmur; y.goz = p.goz; y.surucu = p.surucu; y.yolcu = p.yolcu; y.arka = p.arka; y.kapali = true; }

/* Baskında yola çıkan tank o karede yontulmaz: birkaçı yükleme
   ekranında ya da hat sakinken önceden kurulup burada bekler. */
const STOK = new Map(), STOK_SAYI = { kalkan: 2, los: 2, rys: 2, medved: 1 };
export function aracKur(tip, o = {}) { const L = o.volk && !o.plaka && !o.yuk && (o.ulke ?? 'volk') === 'volk' ? STOK.get(tip) : null; return L?.length ? L.pop() : aracYont(tip, o); }
/** Eksik olan bir modeli kurar. @returns {boolean} iş yapıldı mı */
export function aracStokla() { for (const [tip, n] of Object.entries(STOK_SAYI)) { const L = STOK.get(tip) ?? STOK.set(tip, []).get(tip); if (L.length < n) { L.push(aracYont(tip, { volk: true, no: String(40 + ((Math.random() * 50) | 0)) })); return true; } } return false; }

/** @returns {{kok, govde, kule, namlu, dorse, tekerler, palet, kokpit, T}} */
function aracYont(tip, { volk = false, no = '07', renk = null, plaka = null, yuk = null, ulke = null } = {}) {
  const T = ARACLAR[tip], uk = ulke ?? (volk ? 'volk' : 'biz'), Z = ZIRHLI_CIZ[tip], R = Z ? ZRENK[T.ulke] : tip === 'tulgar' ? TULGAR_RENK[uk] : volk ? (tip === 'kalkan' ? RENK.boran : RENK.volk) : tip === 'kalkan' ? RENK.kalkan : RENK.biz, kok = new THREE.Group(), sal = new THREE.Group(); kok.name = 'arac'; AYRINTI.sade = false; kok.add(sal); const cik = { tip, T, kok, sal, tekerler: [], volk }; let L = A.TEKER.liste = [];
  try {
    if (tip === 'kalkan') {
      cik.govde = tozla(parca((K) => (volk ? boranGovde : kalkanGovde)(K, R, no), 'arac-govde'), 0.35, 1.3, 0.5); cik.kule = parca((K) => (volk ? boranKule : kalkanKule)(K, R, no), 'arac-kule'); cik.kule.position.set(0, 1.42, 0.25); cik.namlu = parca((K) => (volk ? boranNamlu : kalkanNamlu)(K, R), 'arac-namlu'); cik.namlu.position.set(0, 0.42, 1.28); cik.kule.add(cik.namlu); cik.agiz = new THREE.Vector3(0, 0, 5.3); sal.add(cik.govde, cik.kule);
      paletKur(cik, R, sal);
    } else {
      const ciz = Z?.govde ? (K) => Z.govde(K, R, no) : { yagmur: (K) => pikapCiz(K, 0xb39d72, no, true), tir: (K) => cekici(K, R, no), kamyon: (K) => A.askeriKamyon(K, (volk ? 'VK ' : 'ORD ') + no, true), cip: (K) => A.cip(K, (volk ? 'VK ' : 'ORD ') + no), araba: (K) => A.binek(K, renk ?? 0x2f4a6a, plaka ?? (volk ? 'VK ' : '63 K ') + no), kamyonet: (K) => A.kamyonet(K, renk ?? 0x3f6a7a, yuk ?? 'bos', plaka ?? '63 KT ' + no), minibus: (K) => A.minibus(K, renk ?? 0xe8e4d6, yuk ?? 0x2f6a9a, plaka ?? '63 M ' + no), traktor: (K) => A.traktor(K, renk ?? 0xb0342a), pikap: (K) => pikapCiz(K, renk ?? 0xd8d2c2, no, true), pikapbos: (K) => pikapCiz(K, renk ?? 0xcbbf9e, no, false), tulgar: (K) => tulgarCiz(K, R, no, uk) }[tip] ?? ((K) => { K.it(0, 0, T.kabinZ); agirKabin(K, R, no); K.cek(); T.sasi(K, R, A.teker); }); cik.govde = parca(tip === 'traktor' ? ciz : (K0) => camliCiz(tip, K0, (K, bos) => { const L0 = A.TEKER.liste; if (bos) A.TEKER.liste = null; try { ciz(K); } finally { A.TEKER.liste = L0; } }), 'arac-govde'); sal.add(cik.govde); tozla(cik.govde, 0.2, T.d > 6 ? 1.7 : 0.95, tip === 'araba' || tip === 'minibus' ? 0.18 : 0.38);
      if (volk && !Z && !T.fuze && !COL_ARACLARI[tip] && tip !== 'tir') cik.govde.traverse((m) => { if (m.isMesh && m.geometry.attributes.color && tip !== 'araba') { const c = m.geometry.attributes.color; for (let i = 0; i < c.count; i++) { const r = c.getX(i), g = c.getY(i), b = c.getZ(i); if (g > r && g > b * 1.15) c.setXYZ(i, b * 1.25, g * 0.95, r * 1.25); } } });
      tekerKur(cik, L, sal); if (tip === 'tir') { L = A.TEKER.liste = []; cik.dorse = new THREE.Group(); cik.dorse.name = 'arac-dorse'; const g = tozla(parca((K) => dorse(K, R, no), 'arac-govde'), 0.3, 1.7, 0.4); cik.dorse.add(g); tekerKur(cik, L, cik.dorse, true); kok.add(cik.dorse); }
      if (tip === 'cip') { cik.kule = parca((K) => cipSilah(K, R), 'arac-kule'); cik.kule.position.set(0, 1.92, -0.35); cik.namlu = parca((K) => cipNamlu(K, R), 'arac-namlu'); cik.namlu.position.set(0, 0.42, 0); cik.kule.add(cik.namlu); cik.agiz = new THREE.Vector3(0, 0.05, 1.4); sal.add(cik.kule); }
      if (T.palet) paletKur(cik, R, sal);
      if (T.kuleYer) { const tg = tip === 'tulgar', KU = Z?.kule ?? (tg ? tulgarKuleCiz : ikizKaideCiz), NA = Z?.namlu ?? (tg ? tulgarNamluCiz : ikizNamluCiz), rn = Z || tg ? R : undefined; cik.kule = parca((K) => KU(K, rn), 'arac-kule'); cik.kule.position.set(...T.kuleYer); cik.namlu = parca((K) => NA(K, rn), 'arac-namlu'); cik.namlu.position.set(...T.namluYer); cik.kule.add(cik.namlu); cik.agiz = new THREE.Vector3(...T.agizYer); sal.add(cik.kule); }
      const kk = kokpitKur(tip, tip === 'kamyonet' ? renk ?? 0x3f6a7a : tip === 'araba' ? renk ?? 0x2f4a6a : R.a); if (kk) { cik.kokpit = kk.kokpit; cik.ic = kk; sal.add(kk.kokpit); if (kk.disIc) { cik.disIc = kk.disIc; sal.add(kk.disIc); } if (tip === 'cip') kk.kokpit.add(parca((K) => cipIci(K, R), 'cip-ici', false)); }
      if (T.fuze) fuzeAraciKur(cik, R, parca);
    }
  } finally { A.TEKER.liste = null; }
  return cik;
}
/** Baklalar, makaralar: tank ve paletli zırhlılar aynı yürüyen takımı kullanır. */
function paletKur(cik, R, sal) {
  const bk = parca((K) => { K.kutu(PALET.g, 0.07, 0.125, 0, 0, 0, 'saten', 0x2b2c2a); K.kutu(PALET.g * 0.36, 0.05, 0.07, 0, -0.05, 0, 'metal', 0x4a4b47); for (const s of [-1, 1]) K.kutu(0.09, 0.09, 0.05, s * PALET.g * 0.3, 0.05, 0, 'metal', 0x4a4b47); }, 'bakla', false).children[0], mk = parca((K) => { K.silindir(0.31, 0.31, 0.42, 0, 0, 0, 'duz', KA, { rz: PI / 2, s: 18 }); K.silindir(0.23, 0.23, 0.45, 0, 0, 0, 'saten', R.a, { rz: PI / 2, s: 16 }); K.silindir(0.08, 0.08, 0.5, 0, 0, 0, 'metal', R.d, { rz: PI / 2, s: 10 }); for (let i = 0; i < 6; i++) K.kutu(0.46, 0.05, 0.05, 0, Math.sin(i * PI / 3) * 0.16, Math.cos(i * PI / 3) * 0.16, 'metal', R.d); }, 'makara', false).children[0];
  const n = Math.round(paletYolu.uzun / 0.15); cik.palet = { n, bakla: new THREE.InstancedMesh(bk.geometry, bk.material, n * 2), makara: new THREE.InstancedMesh(mk.geometry, mk.material, 18), s: [0, 0], son: [9, 9] }; for (const m of [cik.palet.bakla, cik.palet.makara]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.raycast = () => {}; sal.add(m); }
  sal.traverse((q) => { if (q.isInstancedMesh) q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 4); }); cik.palet.bakla.frustumCulled = cik.palet.makara.frustumCulled = true; paletCiz(cik, true);
}
function tekerKur(cik, L, ust, dorse = false) {
  const on = L.length ? Math.max(...L.map((t) => t.z)) : 0, G = new Map();
  for (const t of L) { const k = t.r + '|' + t.g + '|' + t.bicim + Math.sign(t.x); let g = G.get(k); if (!g) { A.TEKER.liste = null; AYRINTI.ic = Math.sign(t.x); g = parca((K) => A.teker(K, 0, 0, 0, t.r, t.g, cik.volk && t.jant === 0x59633f ? RENK.volk.a : t.jant, t.arazi, t.bicim), 'teker'); AYRINTI.ic = 0; G.set(k, g); } const n = new THREE.Group(); n.position.set(t.x, t.y, t.z); const m = g.children.length === 1 ? new THREE.Mesh(g.children[0].geometry, g.children[0].material) : g.clone(); m.castShadow = true; m.receiveShadow = true; n.add(m); ust.add(n); cik.tekerler.push({ n, m, g: t.g, r: t.r, y: t.y, z: t.z, x: t.x, yon: !dorse && t.z > on - 1.6 && t.z > 0 && (cik.tip === 'tir' || cik.T.fuze || t.z === on) }); }
}
const M4 = new THREE.Matrix4(), QX = new THREE.Quaternion(), EX = new THREE.Vector3(1, 0, 0), BIR = new THREE.Vector3(1, 1, 1), KN = new THREE.Vector3();
/** Palet baklalarını ve makaraları yol kadar ilerletir. */
export function paletCiz(a, zorla = false) {
  const p = a.palet; if (!p) return; for (let s = 0; s < 2; s++) { if (!zorla && Math.abs(p.s[s] - p.son[s]) < 0.004) continue; p.son[s] = p.s[s]; const x = s ? PALET.x : -PALET.x, b = s * p.n; for (let i = 0; i < p.n; i++) { const [z, y, e] = paletYolu.al(i / p.n - p.s[s] / paletYolu.uzun); M4.compose(KN.set(x, y, z), QX.setFromAxisAngle(EX, -e), BIR); p.bakla.setMatrixAt(b + i, M4); } p.bakla.instanceMatrix.needsUpdate = true;
    const w = p.s[s] / 0.31; QX.setFromAxisAngle(EX, w); for (let i = 0; i < 7; i++) { M4.compose(KN.set(x, 0.4, PALET.makara[i]), QX, BIR); p.makara.setMatrixAt(s * 9 + i, M4); } for (const [i, z] of [[7, 2.9], [8, -2.9]]) { M4.compose(KN.set(x, 0.68, z), QX, BIR); p.makara.setMatrixAt(s * 9 + i, M4); } p.makara.instanceMatrix.needsUpdate = true; }
}

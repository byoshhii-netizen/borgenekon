/* ============================================================
   AskeriYapilar.js — KARARGÂH, GÖZETLEME KARAKOLU, KIŞLA,
   HASTANE, CEPHANELİK, İKMAL BAKKALI, AMBAR, YIKIK EV

   Hepsi Mimar.js kitiyle kurulur: kapılar açılır, merdivenler
   çıkılır, her odanın bir işi vardır.
   ============================================================ */

import * as THREE from 'three';
import { Yapi, YON } from './Mimar.js';
import * as E from './Esya.js';
import { rafDoldur, urunKoy } from './Urunler.js';
import { yerlestir } from '../core/Kurucu.js';
import { atlasCiz } from './YapiMalzeme.js';

const PI = Math.PI, K8 = 0.28, KAL = 0.24;
const HAKI = 0x8f9268, HAKIK = 0x6b7150, BEJ = 0xcdbf9c, ICB = 0xe0dcc6, CERC = 0x59644a;
const pen = (m, g = 1.2, ek = {}) => ({ tur: 'pencere', m, g, alt: 1.0, ust: 2.2, cerceve: CERC, sove: 0xbfb595, isikli: true, alfa: 0.34, ...ek });
const kapi = (m, g = 1.1, ek = {}) => ({ tur: 'kapi', m, g, ust: 2.3, kanat: 'celik', renk: 0x5c6849, kasaRenk: 0x4b553b, ...ek });
const oda = (m, g = 1.1, ek = {}) => ({ tur: 'kapi', ic: true, m, g, ust: 2.1, kanat: 'demir', renk: 0x7c8864, kasaRenk: 0x66714f, sinir: 1.52, ...ek });
/* iki renkli askerî iç duvar: altı yeşil yağlı boya */
function yagliBoya(b, x, z, yon, uzun, k, y = 0, ac = []) {
  const K = b.i; let im = -uzun / 2; K.it(x, y, z, yon);
  const L = [...ac].filter((a) => (a.alt ?? 0) < 1.2).sort((p, q) => p.m - q.m);
  const koy = (a, c) => { if (c - a > 0.05) { K.kutu(c - a, 1.05, 0.008, (a + c) / 2, 0.615, k, 'saten', 0x8a9673, { atla: 'alt,arka' }); K.kutu(c - a, 0.025, 0.01, (a + c) / 2, 1.15, k, 'saten', 0x55603f, { atla: 'arka' }); } };
  for (const a of L) { koy(im, a.m - a.g / 2 - 0.1); im = a.m + a.g / 2 + 0.1; }
  koy(im, uzun / 2); K.cek();
}
const levha = (b, metin, x, y, z, ry = 0, g = 0.9, h = 0.2, K = b.i, o = {}) => { K.it(x, y, z, ry); b.tabela(K, 0, 0, 0, g, h, metin, { lamba: false, zemin: '#3d472f', yazi: '#efe6c0', kenar: '#c9b86a', ...o }); K.cek(); };
const bayrakUV = () => atlasCiz('kendibayrak', 200, 134, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#9e2520'); g.addColorStop(1, '#6d1315'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#cfc3a0'; c.fillRect(0, 0, w * 0.18, h); c.fillStyle = '#d8b65c'; c.fillRect(w * 0.19, 0, 2, h); c.fillRect(w * 0.24, h * 0.9, w * 0.72, 3);
  c.strokeStyle = '#e2b857'; c.lineWidth = 5; c.beginPath(); const x = w * 0.59, y = h / 2; c.moveTo(x, y - 44); c.lineTo(x + 31, y - 21); c.lineTo(x + 31, y + 10); c.lineTo(x, y + 46); c.lineTo(x - 31, y + 10); c.lineTo(x - 31, y - 21); c.closePath(); c.stroke();
  c.fillStyle = '#e2b857'; c.beginPath(); c.moveTo(x - 25, y + 20); c.lineTo(x - 9, y - 8); c.lineTo(x, y + 6); c.lineTo(x + 10, y - 16); c.lineTo(x + 25, y + 20); c.fill();
});
/** Dalgalı kumaş: tek ağ, iki yüzlü. sark: uçtaki sarkma */
function bayrakKumas(K, x, y, z, g, h, dalga, sark = 0.06) {
  const uv = bayrakUV();
  for (const s of [1, -1]) {
    const q = new THREE.PlaneGeometry(g, h, 14, 4), p = q.attributes.position, u = q.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const t = u.getX(i), v = u.getY(i);
      p.setXYZ(i, t * g * (1 - dalga * 0.3), p.getY(i) - t * t * sark, Math.sin(t * 8.5 + v * 0.8) * dalga * Math.min(1, t * 1.8) + s * 0.002);
      u.setXY(i, uv[0] + t * (uv[2] - uv[0]), uv[1] + v * (uv[3] - uv[1]));
    }
    if (s < 0) { const I = q.index; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } }
    q.computeVertexNormals(); K.ekle(q, 'atlas', 0xffffff, yerlestir(x, y, z));
  }
}
/** Ayaklı makam bayrağı. */
function makamBayragi(b, x, z, y = 0) { const K = b.i; K.torna([[0.001, 0], [0.16, 0], [0.16, 0.03], [0.05, 0.06], [0.03, 0.12]], x, y, z, 'metal', 0xc2a24a, { s: 14 }); K.cubuk([x, y, z], [x, y + 2.15, z], 0.016, 'metal', 0xc2a24a); K.kure(0.035, x, y + 2.17, z, 'metal', 0xc2a24a, { s: 8 }); bayrakKumas(K, x + 0.015, y + 1.6, z, 0.62, 0.9, 0.05, 0.16); }
/** Direkte asılı bayrak (dış). */
function bayrakDiregi(b, x, z, h = 5, y = 0) { const K = b.d, a = Math.min(y, b.arazi(x, z)); K.kutu(0.5, 0.3 + (y - a), 0.5, x, y - (y - a) / 2 + 0.05, z, 'beton', 0xa9a294); K.cubuk([x, y, z], [x, y + h, z], 0.045, 'metal', 0xc9c9c2, { r2: 0.028, s: 9 }); K.kure(0.06, x, y + h + 0.04, z, 'metal', 0xc9a24a, { s: 8 }); bayrakKumas(K, x + 0.04, y + h - 0.62, z, 1.6, 1.07, 0.16); }
const kumluMevzi = (b, x, z, ry, n, k, y = null) => { const yy = y ?? b.arazi(x, z) - 0.05; E.kumTorbasi(b.d, x, yy, z, ry, n, k); b.d.it(x, yy, z, ry); b.carp(0, k * 0.0775 + 0.02, 0, n * 0.55, k * 0.155 + 0.04, 0.36, null, b.d); b.d.cek(); b.sahip.siperler?.push({ konum: b.dunya(x, yy, z), yuksek: k * 0.155, yukseklik: k * 0.155 }); };

/* ============================================================
   KARARGÂH — iki kat + çıkılan dam
   ============================================================ */
export function karargahKur(S, t) {
  const { g, d } = t, h = 3.1, H = h + KAL, b = new Yapi(S, { ...t, ad: 'karargah', gorus: 32 }), duv = { dis: BEJ, ic: ICB, etek: { h: 0.9, tur: 'tas', renk: 0x837b69 } }, px = 1.3, zb = -0.6;
  b.temel({ zemin: 'karo', zeminRenk: 0xb9ad96, tavan: h });
  const on = [kapi(-g * 0.22, 1.9, { ust: 2.6, tepe: 0.36, lamba: true, lambaX: 1.3, sacak: 'beton' }), pen(-g * 0.42, 1.0, { parmaklik: true }), pen(g * 0.06, 1.2, { parmaklik: true }), pen(g * 0.3, 1.5, { parmaklik: true })];
  const ark = [kapi(-g * 0.26, 1.1, { sacak: 'beton', lamba: true, lambaX: 0.95 }), pen(g * 0.3, 1.5, { parmaklik: true }), pen(0.4, 1.0, { parmaklik: true })];
  b.duvar({ ...duv, x: 0, z: d / 2 - K8 / 2, yon: 0, uzun: g, h, ac: on }); b.duvar({ ...duv, x: 0, z: -d / 2 + K8 / 2, yon: PI, uzun: g, h, ac: ark });
  b.duvar({ ...duv, x: g / 2 - K8 / 2, z: 0, yon: YON.sag, uzun: d - 2 * K8, h, ac: [pen(d * 0.34, 0.9, { alt: 1.4 })] }); b.duvar({ ...duv, x: -g / 2 + K8 / 2, z: 0, yon: YON.sol, uzun: d - 2 * K8, h, ac: [pen(d * 0.24, 1.3), pen(-d * 0.26, 1.3)] });
  b.basamak(-g * 0.22, d / 2 + 0.02, 0, 3.0, { sahanlik: 1.5 }); b.basamak(g * 0.26, -d / 2 - 0.02, PI, 1.6);
  const sol = -g / 2 + K8, sag = g / 2 - K8, on_ = d / 2 - K8, ar = -d / 2 + K8, og = px - 0.07 - sol, om = (sol + px - 0.07) / 2;
  const IC = { dis: ICB, ic: ICB, tur: 'boya', k: 0.14, dip: 0.94 };
  b.duvar({ ...IC, x: px, z: 0, yon: YON.sag, uzun: d - 2 * K8, h, ac: [oda(-2.2, 1.05), oda(3.3)] }); b.duvar({ ...IC, x: om, z: zb, yon: 0, uzun: og, h, ac: [oda(og / 2 - 1.0)] });
  /* nöbet/telsiz salonu */
  yagliBoya(b, sol, 0, PI / 2, d - 2 * K8, 0.006); yagliBoya(b, om, zb + 0.07, 0, og, 0.006, 0, [{ m: og / 2 - 1.0, g: 1.0 }]);
  E.telsizMasasi(b, sol + 0.45, 2.6, PI / 2); E.sandalye(b, sol + 1.15, 2.6, -PI / 2); E.haritaPanosu(b.i, om - 0.9, 1.85, zb + 0.072, 0, 1.7);
  E.tezgah(b, -0.35, 1.25, PI, 1.7, { renk: 0x7c8864, uste: (K, y) => { K.kutu(0.3, 0.02, 0.22, -0.3, y + 0.01, 0, 'saten', 0xefe7cc); K.kutu(0.16, 0.05, 0.2, 0.45, y + 0.03, 0, 'duz', 0x1d1e20); K.boru([[0.45, y + 0.06, -0.09], [0.45, y + 0.13, 0], [0.45, y + 0.06, 0.09]], 0.014, 'duz', 0x1d1e20, { s: 6 }); } });
  E.tufekRafi(b, sol + 0.24, 0.55, PI / 2, 5); E.bank(b, -g * 0.22 + 2.35, on_ - 0.25, PI, { g: 1.5 }); levha(b, 'NÖBETÇİ SUBAYI', -0.35, 2.3, zb + 0.08, 0, 1.0, 0.18); E.saat(b.i, -3.4, 2.5, zb + 0.072, 0);
  E.lamba(b, om, h, 2.2, { floresan: true, guc: 7, menzil: 10 });
  /* komutan odası */
  E.masa(b, om - 0.4, ar + 1.35, 0, { g: 1.7, d: 0.8, renk: 0x7a4f2c, ust: (K, y) => { K.kutu(0.5, 0.006, 0.36, 0, y + 0.004, -0.05, 'saten', 0x3b4a34); K.kutu(0.3, 0.012, 0.21, 0.05, y + 0.012, -0.05, 'saten', 0xf4eeda, { ry: 0.1 }); K.kutu(0.28, 0.1, 0.02, 0, y + 0.05, 0.3, 'metal', 0xc2a24a); E.cayBardagi(K, 0.45, y, 0.05); K.kutu(0.17, 0.06, 0.2, -0.62, y + 0.03, 0, 'duz', 0x1d1e20); K.torna([[0.07, 0], [0.06, 0.02], [0.012, 0.03], [0.012, 0.28]], 0.68, y, -0.15, 'metal', 0xb59a50, { s: 10 }); K.torna([[0.11, 0], [0.05, 0.1]], 0.68, y + 0.27, -0.15, 'saten', 0x2f6b4a, { s: 12 }); } });
  E.sandalye(b, om - 0.4, ar + 0.6, 0, { minder: 0x4a5a3a }); E.sandalye(b, om - 0.9, ar + 2.2, PI); E.sandalye(b, om + 0.2, ar + 2.2, PI); makamBayragi(b, om - 1.8, ar + 0.4); E.dosyaDolabi(b, px - 0.4, ar + 0.4, 0); E.koltuk(b, sol + 0.45, ar + 2.7, PI / 2, { g: 1.7, renk: 0x5a3a26, kirlent: false }); E.hali(b, om, ar + 1.9, 2.6, 1.7, 0); E.haritaPanosu(b.i, sol + 0.004, 1.8, ar + 0.95, PI / 2, 1.1); E.cerceve(b.i, om - 0.4, 2.2, ar + 0.004, 0, 0.5, 0.62, 2); levha(b, 'KOMUTAN', og / 2 - 1.0 + om, 2.3, zb + 0.08, 0, 0.8, 0.18); E.lamba(b, om, h, ar + 2, { renk: 0x4a6a4a, guc: 5 });
  if (t.yatak) { E.karyola(b, sol + 1.05, ar + 0.55, PI / 2, { renk: 0x59603f }); b.etkilesim('yatak', sol + 1.2, 0, ar + 0.7, 2.0, 'UYU', { yaw: b.aci }); }
  /* sağ: merdiven + nöbet dinlenme */
  const mer = { x: sag - 0.62, z: 3.3, yon: PI, g: 1.1, h: H }, delik = b.merdiven({ ...mer, tur: 'beton', renk: 0xa8a192 });
  E.askerDolabi(b, px + 0.32, -0.6, PI / 2, 4); E.masa(b, px + 2.0, -0.5, 0, { g: 1.2, d: 0.75, renk: 0x7c8864, ust: (K, y) => { E.caydanlik(K, -0.3, y, 0, 0.9); E.cayBardagi(K, 0.1, y, 0.1); E.cayBardagi(K, 0.32, y, -0.12); E.ekmek(K, 0.0, y, -0.2, 0.2, 0.8); } }); E.sandalye(b, px + 2.0, 0.15, PI); E.sandalye(b, px + 2.0, -1.15, 0); E.cephaneSandigi(b, px + 0.6, on_ - 0.4, 0, { kat: 2 }); yagliBoya(b, px + 0.07, 0, PI / 2, d - 2 * K8, 0.006, 0, [{ m: 2.2, g: 1.05 }, { m: -3.3, g: 0.98 }].map((a) => ({ m: -a.m * -1, g: a.g }))); E.lamba(b, px + 2, h, -1.5, { floresan: true, guc: 6, menzil: 9, ry: PI / 2 });

  /* ---------- üst kat ---------- */
  b.doseme(H, { delik, zemin: 'karo', renk: 0xb3a78f, g: g + 0.02, d: d + 0.02 }); b.d.kutu(g + 0.12, 0.14, d + 0.12, 0, H - 0.1, 0, 'siva', 0xb7ab8a, { atla: 'ust,alt' });
  const U = { ...duv, etek: null, y: H };
  b.duvar({ ...U, x: 0, z: d / 2 - K8 / 2, yon: 0, uzun: g, h, ac: [pen(-g * 0.34, 1.3), pen(-g * 0.1, 1.3), pen(g * 0.28, 1.3)] }); b.duvar({ ...U, x: 0, z: -d / 2 + K8 / 2, yon: PI, uzun: g, h, ac: [pen(g * 0.32, 1.2), pen(g * 0.1, 1.2), pen(-g * 0.2, 1.2)] });
  b.duvar({ ...U, x: g / 2 - K8 / 2, z: 0, yon: YON.sag, uzun: d - 2 * K8, h, ac: [pen(0, 1.0, { alt: 1.3 })] }); b.duvar({ ...U, x: -g / 2 + K8 / 2, z: 0, yon: YON.sol, uzun: d - 2 * K8, h, ac: [pen(d * 0.24, 1.3), pen(-d * 0.24, 1.3)] });
  b.duvar({ ...IC, y: H, x: px, z: 0, yon: YON.sag, uzun: d - 2 * K8, h, ac: [oda(-2.4), oda(2.8)] }); b.duvar({ ...IC, y: H, x: om, z: 0, yon: 0, uzun: og, h });
  b.korkuluk([[sag, delik.z + delik.d / 2 + 0.03], [delik.x - delik.g / 2 - 0.02, delik.z + delik.d / 2 + 0.03], [delik.x - delik.g / 2 - 0.02, delik.z - delik.d / 2 + 0.95]], H);
  /* harekât odası */
  E.masa(b, om, 2.6, 0, { y: H, g: 2.6, d: 1.3, renk: 0x6b5a34, ust: (K, y) => { K.yaprak(2.3, 1.1, 0, y + 0.004, 0, 'atlas', 0xffffff, { rx: -PI / 2, uv: E.haritaUV() }); for (let i = 0; i < 7; i++) { const x = -0.9 + i * 0.3, z = Math.sin(i * 2.1) * 0.35; K.cubuk([x, y, z], [x, y + 0.09, z], 0.003, 'metal', 0xb9b9b2, { s: 4 }); K.kure(0.014, x, y + 0.09, z, 'saten', i % 2 ? 0xb52a20 : 0x2a4f9a, { s: 6 }); } K.kutu(0.4, 0.006, 0.03, 0.5, y + 0.008, 0.3, 'ahsap', 0xd9b56a, { ry: 0.4 }); } });
  for (const s of [-0.8, 0, 0.8]) { E.sandalye(b, om + s, 2.6 + 0.95, PI, { y: H }); E.sandalye(b, om + s, 2.6 - 0.95, 0, { y: H }); } E.haritaPanosu(b.i, sol + 0.004, H + 1.75, 1.1, PI / 2, 1.5); E.raf(b, om, 0.24, 0, { y: H, g: 2.0, h: 1.8, d: 0.32, icerik: (K, y, k, gg) => { for (let i = 0; i < 12; i++) K.kutu(0.07, 0.3, 0.24, -gg / 2 + 0.08 + i * 0.155, y + 0.15, 0, 'saten', [0x4a5a3a, 0x2f3f5a, 0x6a3a2a][(i + k) % 3]), K.kutu(0.05, 0.1, 0.004, -gg / 2 + 0.08 + i * 0.155, y + 0.2, 0.123, 'saten', 0xf0e8cc); } }); E.lamba(b, om, H + h, 2.6, { floresan: true, guc: 7, menzil: 9 });
  /* koğuş */
  for (let i = 0; i < 3; i++) E.ranza(b, sol + 0.75 + i * 1.75, ar + 1.05, 0, { y: H, sandik: i !== 1 }); E.askerDolabi(b, om - 0.6, -0.33, PI, 5, { y: H }); E.lamba(b, om, H + h, -3, { ciplak: true, guc: 5 });
  levha(b, 'HAREKÂT MERKEZİ', px + 0.075, H + 2.35, 2.4, PI / 2, 1.0, 0.2); levha(b, 'KOĞUŞ', px + 0.075, H + 2.35, -2.8, PI / 2, 0.8, 0.2); E.bank(b, px + 0.3, 0.1, PI / 2, { y: H, g: 1.6 }); E.lamba(b, px + 2, H + h, 0, { ciplak: true, guc: 4, menzil: 8 });

  /* ---------- dam ---------- */
  b.merdiven({ ...mer, y: H, tur: 'beton', renk: 0xa8a192 });
  const Y = b.duzCati(H + h, { renk: BEJ, par: 0.85, delik });
  const hg = 1.6, hz1 = delik.z + delik.d / 2 + 0.12, hz0 = delik.z - delik.d / 2 - 1.1, hd = hz1 - hz0, hx = g / 2 - hg / 2, hzm = (hz0 + hz1) / 2, HU = { dis: BEJ, ic: ICB, k: 0.16, h: 2.35, y: Y };
  b.duvar({ ...HU, x: hx - hg / 2 + 0.08, z: hzm, yon: YON.sol, uzun: hd, ac: [kapi(-hd / 2 + 0.75, 1.08, { ust: 2.05 })] }); b.duvar({ ...HU, x: hx + hg / 2 - 0.08, z: hzm, yon: YON.sag, uzun: hd }); b.duvar({ ...HU, x: hx, z: hz1 - 0.08, yon: 0, uzun: hg - 0.32 }); b.duvar({ ...HU, x: hx, z: hz0 + 0.08, yon: PI, uzun: hg - 0.32 });
  b.d.kutu(hg + 0.3, 0.14, hd + 0.3, hx, Y + 2.42, hzm, 'beton', 0xb0a898); b.carp(hx, Y + 2.42, hzm, hg + 0.3, 0.14, hd + 0.3, { tavan: true });
  E.kumTorbasi(b.d, -2.2, Y + 0.9, d / 2 - 0.02, 0, 9, 2); E.kumTorbasi(b.d, -g / 2 + 0.02, Y + 0.9, 1, PI / 2, 8, 2); b.suDeposu(-g * 0.32, -d * 0.3, { renk: 0x6b7150 }); b.antenDirek(0.4, -d * 0.36, 4.2);
  const K = b.d; K.cubuk([-1, Y, -3.4], [-1, Y + 5.2, -3.4], 0.03, 'metal', 0x9a9a92); for (let i = 0; i < 3; i++) { const a = i * 2.1; K.cubuk([-1, Y + 4, -3.4], [-1 + Math.cos(a) * 1.8, Y + 0.05, -3.4 + Math.sin(a) * 1.6], 0.006, 'metal', 0x77776f, { s: 4 }); }
  E.cephaneSandigi(b, -3.4, d / 2 - 0.8, 0, { y: Y, K: b.d }); durbunSehpa(b, -4.9, Y, d / 2 - 0.9);
  bayrakDiregi(b, -g * 0.22 - 2.3, d / 2 + 1.6, 6, b.arazi(-g * 0.22 - 2.3, d / 2 + 1.6)); K.it(0, 0, d / 2, 0); b.tabela(K, -g * 0.22, 3.02, 0.02, 3.0, 0.42, 'HUDUT BÖLÜK KOMUTANLIĞI', { zemin: '#8a1d1a', yazi: '#fff4d6', kenar: '#e0b95a' }); K.cek();
  kumluMevzi(b, 1.2, d / 2 + 2.4, 0.1, 5, 5); kumluMevzi(b, g / 2 + 1.4, 1.5, PI / 2, 5, 5);
  b.inis(-g / 2 - 0.05, -d / 2 + 0.2, H + h, -1); b.inis(g / 2 + 0.05, d / 2 - 0.2, H + h, 1);
  K.it(g / 2, 0, 0, PI / 2); b.klima(K, -2.4, H + 1.6, 0); b.klima(K, 2.6, 2.3, 0); K.cek();
  return b.bitir();
}

function durbunSehpa(b, x, y, z, K = b.d) {
  K.it(x, y, z); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; K.cubuk([Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38], [0, 1.15, 0], 0.018, 'metal', 0x4b4f44); }
  K.kutu(0.1, 0.09, 0.1, 0, 1.18, 0, 'metal', 0x3a3d36); for (const s of [-1, 1]) { K.silindir(0.042, 0.03, 0.34, s * 0.055, 1.28, 0.04, 'saten', 0x3e4633, { rx: PI / 2, s: 12 }); K.silindir(0.036, 0.036, 0.01, s * 0.055, 1.28, 0.212, 'parlak', 0x2a3a55, { rx: PI / 2, s: 12 }); K.silindir(0.026, 0.026, 0.06, s * 0.045, 1.28, -0.15, 'duz', 0x141414, { rx: PI / 2, s: 10 }); } K.cek();
}

/* ============================================================
   SINIR KARAKOLU — nöbet odası + çıkılan gözetleme platformu
   ============================================================ */
export function gozetlemeKur(S, t) {
  const g = 10.5, d = 8.5, h = 2.95, b = new Yapi(S, { ...t, g, d, ad: 'karakol', gorus: 32 }), sol = -g / 2 + 0.34, sag = g / 2 - 0.34, on_ = d / 2 - 0.34, ar = -d / 2 + 0.34;
  const D = { dis: 0xb9ac8c, ic: ICB, tur: 'tas', k: 0.34 };
  b.temel({ tur: 'beton', renk: 0x86806f, zemin: 'beton', zeminRenk: 0xa39b8a, tavan: h });
  const mz = (m, w = 1.3) => pen(m, w, { alt: 1.15, ust: 1.85, parmaklik: true, kayit: false, kanatSay: 2 });
  b.duvar({ ...D, x: 0, z: d / 2 - 0.17, yon: 0, uzun: g, h, ac: [kapi(0, 1.6, { ust: 2.4, lamba: true, lambaX: 1.15, sacak: 'beton' }), mz(-3.3), mz(3.1)] }); b.duvar({ ...D, x: 0, z: -d / 2 + 0.17, yon: PI, uzun: g, h, ac: [mz(-2.9), mz(0.2), mz(3.2)] });
  b.duvar({ ...D, x: g / 2 - 0.17, z: 0, yon: YON.sag, uzun: d - 0.68, h, ac: [mz(-0.2, 0.8)] }); b.duvar({ ...D, x: -g / 2 + 0.17, z: 0, yon: YON.sol, uzun: d - 0.68, h, ac: [mz(-1.9), mz(1.9)] });
  b.basamak(0, d / 2 + 0.02, 0, 2.3);
  /* yatakhane köşesi: arka sağ ayrı oda */
  const IC = { dis: ICB, ic: ICB, tur: 'boya', k: 0.12, dip: 0.94 }, bx = 0.9;
  b.duvar({ ...IC, x: bx, z: (ar - 0.2) / 2 - 0.05, yon: YON.sag, uzun: -0.2 - ar + 0.1, h, ac: [oda(-1.15)] }); b.duvar({ ...IC, x: (bx + sag - 1.25) / 2, z: -0.1, yon: 0, uzun: sag - 1.25 - bx, h }); b.duvar({ ...IC, x: sag - 1.25, z: (ar - 0.2) / 2 - 0.05, yon: YON.sag, uzun: -0.2 - ar + 0.1, h });
  E.ranza(b, bx + 0.62, ar + 1.05, 0, { sandik: false }); E.ranza(b, bx + 1.75, ar + 1.05, 0, { sandik: false }); b.etkilesim('yatak', bx + 1.2, 0, ar + 1.5, 2.0, 'UYU', { yaw: b.aci }); E.lamba(b, bx + 1.3, h, ar + 1.9, { ciplak: true, guc: 3.5, menzil: 7 });
  /* nöbet odası */
  E.telsizMasasi(b, -2.6, ar + 0.42, 0); E.sandalye(b, -2.6, ar + 1.1, PI); E.haritaPanosu(b.i, -0.4, 1.9, ar + 0.004, 0, 1.0); E.tufekRafi(b, sol + 0.24, 0, PI / 2, 5); E.masa(b, -2.4, 1.3, 0, { g: 1.3, d: 0.8, renk: 0x7c8864, ust: (K, y) => { E.caydanlik(K, -0.35, y, 0.05, 0.95); for (const [x, z] of [[0.1, 0.12], [0.3, -0.15], [0, -0.2]]) E.cayBardagi(K, x, y, z); K.kutu(0.34, 0.03, 0.26, 0.35, y + 0.015, 0.16, 'cila', 0x8a5a30); } }); for (const [x, z, r] of [[-2.8, 2.05, PI], [-2.0, 2.05, PI], [-2.4, 0.55, 0]]) E.sandalye(b, x, z, r); E.soba(b, 0.2, ar + 0.6, h, { renk: 0x3c3f36 }); E.cephaneSandigi(b, sol + 0.55, on_ - 0.35, 0, { kat: 2 }); E.cephaneSandigi(b, sol + 1.6, on_ - 0.35, 0.1, { yazi: '7.62×51  400 FŞ' }); E.saat(b.i, sol + 0.005, 2.35, -1.0 + 0.02, PI / 2); E.lamba(b, -2, h, 0, { floresan: true, guc: 6.5, menzil: 9 });
  E.raf(b, 2.3, on_ - 0.2, PI, { g: 1.5, h: 1.7, d: 0.34, demir: true, n: 4, icerik: (K, y, k, gg) => { if (k === 1) rafDoldur(K, -gg / 2, gg / 2, y, 0.15, ['ton', 'bezelye', 'salca', 'cay'], { sira: 2 }); else if (k === 0) for (let i = 0; i < 3; i++) K.kutu(0.36, 0.26, 0.28, -0.46 + i * 0.46, y + 0.13, 0, 'saten', HAKIK); else if (k === 2) for (let i = 0; i < 5; i++) K.torna([[0.13, 0], [0.135, 0.03], [0.1, 0.11], [0.001, 0.14]], -0.55 + i * 0.27, y, 0, 'saten', 0x59603f, { s: 12 }); else for (let i = 0; i < 4; i++) K.kure(1, -0.5 + i * 0.33, y + 0.09, 0, 'kumas', 0x6b7150, { o: [0.14, 0.09, 0.13], s: 8 }); } });
  /* merdiven → platform */
  const delik = b.merdiven({ x: sag - 0.6, z: 3.0, yon: PI, g: 1.05, h: h + KAL, tur: 'beton', renk: 0xa09888 }), Y = b.duzCati(h, { renk: 0xb9ac8c, tur: 'tas', par: 1.05, delik, zeminRenk: 0x9a9384 }), K = b.d;
  b.korkuluk([[sag, delik.z + delik.d / 2 + 0.05], [delik.x - delik.g / 2 - 0.03, delik.z + delik.d / 2 + 0.05], [delik.x - delik.g / 2 - 0.03, delik.z - delik.d / 2 + 0.95]], Y);
  /* nöbetçi kulübesi: dört dikme, sac çatı, üç yanı camlı */
  const kx = -2.2, kz = -d / 2 + 1.75, kg = 4.2, kd = 2.9;
  const KU = { dis: 0x6b7150, ic: 0xb9bda0, tur: 'tahta', icTur: 'tahta', k: 0.1, h: 2.35, y: Y }, gz = (m, w) => ({ tur: 'pencere', m, g: w, alt: 1.0, ust: 1.95, cerceve: 0x4b553b, sove: null, isikli: true, kayit: false, alfa: 0.25 });
  b.duvar({ ...KU, x: kx, z: kz - kd / 2, yon: PI, uzun: kg, ac: [gz(-1.2, 1.5), gz(1.2, 1.5)] }); for (const s of [-1, 1]) b.duvar({ ...KU, x: kx + s * (kg / 2 - 0.05), z: kz + 0.0, yon: s * PI / 2, uzun: kd - 0.1, ac: [gz(0, 1.7)] }); b.duvar({ ...KU, x: kx, z: kz + kd / 2, yon: 0, uzun: kg, ac: [kapi(1.2, 1.1, { ust: 2.05, kanat: 'demir' }), gz(-0.8, 1.6)] });
  K.kutu(kg + 0.7, 0.05, kd + 0.9, kx, Y + 2.5, kz, 'boyaSac', 0x6e7a5c, { rx: 0.07 }); K.kutu(kg + 0.1, 0.1, kd + 0.1, kx, Y + 2.38, kz, 'tahta', 0x5d6547); b.carp(kx, Y + 2.45, kz, kg + 0.4, 0.12, kd + 0.5, { tavan: true });
  E.masa(b, kx - 0.5, kz - kd / 2 + 0.42, 0, { y: Y, g: 1.6, d: 0.6, renk: 0x7c8864, ust: (Q, y) => { Q.kutu(0.3, 0.02, 0.22, 0.4, y + 0.01, 0, 'saten', 0xefe7cc); E.cayBardagi(Q, -0.1, y, 0.1); for (const s of [-1, 1]) Q.silindir(0.035, 0.025, 0.16, -0.5 + s * 0.045, y + 0.035, 0, 'saten', 0x33392b, { rx: PI / 2, s: 10 }); } }); E.sandalye(b, kx - 0.5, kz - 0.35, PI, { y: Y }); E.lamba(b, kx, Y + 2.34, kz, { ciplak: true, sark: 0.2, guc: 3, menzil: 6 });
  /* mazgallı kum torbası + ağır makineli mevzii */
  E.kumTorbasi(K, 1.9, Y + 1.12, -d / 2 - 0.0, 0, 6, 2); E.kumTorbasi(K, -g / 2, Y + 1.12, 1.6, PI / 2, 7, 2); durbunSehpa(b, 1.7, Y, ar + 0.55); E.cephaneSandigi(b, 0.75, ar + 0.3, 0, { y: Y, K });
  /* projektör ayağı */
  const pj = [2.6, Y + 1.72, d / 2 - 0.95]; K.cubuk([pj[0], Y, pj[2]], [pj[0], pj[1] - 0.3, pj[2]], 0.05, 'metal', 0x4b4f44); for (let i = 0; i < 3; i++) K.cubuk([pj[0] + Math.cos(i * 2.1) * 0.4, Y, pj[2] + Math.sin(i * 2.1) * 0.4], [pj[0], Y + 0.6, pj[2]], 0.02, 'metal', 0x4b4f44); K.simit(0.36, 0.022, pj[0], pj[1], pj[2], 'metal', 0x4b4f44, { yay: PI, rz: PI, s: 16 });
  /* çevre: bayrak, tabela, mevzi, anten */
  bayrakDiregi(b, 3.4, d / 2 + 1.7, 5.4, b.arazi(3.4, d / 2 + 1.7)); K.it(0, 0, d / 2, 0); b.tabela(K, 0, 3.32, 0.09, 3.6, 0.46, 'HUDUT KARAKOLU', { zemin: '#8a1d1a', yazi: '#fff4d6', kenar: '#e0b95a' }); K.cek();
  for (let i = 0; i < 3; i++) kumluMevzi(b, -g / 2 - 1.5, -2.4 + i * 2.5, PI / 2, 4, 6); kumluMevzi(b, -2.9, d / 2 + 2.2, 0, 4, 6); kumluMevzi(b, 1.9, -d / 2 - 1.8, 0, 5, 6);
  K.cubuk([g / 2 - 0.35, Y + 1, ar + 0.2], [g / 2 - 0.35, Y + 5.5, ar + 0.2], 0.022, 'metal', 0x9a9a92); b.inis(g / 2 + 0.05, -d / 2 + 0.2, h, 1);
  b.bitir();
  return { b, projektor: pj };
}

/* ============================================================
   KIŞLA
   ============================================================ */
export function kislaKur(S, { x, z }) {
  const g = 22, d = 13, h = 3.4, b = new Yapi(S, { x, z, g, d, ad: 'kisla', gorus: 34 }), sol = -g / 2 + 0.3, sag = g / 2 - 0.3, on_ = d / 2 - 0.3, ar = -d / 2 + 0.3, hol = 2.9;
  const D = { dis: 0xd0c39f, ic: ICB, k: 0.3, etek: { h: 0.95, tur: 'tas', renk: 0x837b69 } }, P = (m, w = 1.5) => pen(m, w, { parmaklik: true, alt: 1.05, ust: 2.35, perde: null });
  b.temel({ zemin: 'karo', zeminRenk: 0xb3a88f, tavan: h });
  b.duvar({ ...D, x: 0, z: d / 2 - 0.15, yon: 0, uzun: g, h, ac: [kapi(0, 2.5, { ust: 2.75, tepe: 0.38 }), P(-8.6), P(-5.2), P(5.2), P(8.6)] }); b.duvar({ ...D, x: 0, z: -d / 2 + 0.15, yon: PI, uzun: g, h, ac: [kapi(0, 1.9, { ust: 2.6, tepe: 0.3, sacak: 'beton', lamba: true, lambaX: 1.3 }), P(-8.6), P(-5.2), P(5.2), P(8.6)] });
  for (const s of [-1, 1]) b.duvar({ ...D, x: s * (g / 2 - 0.15), z: 0, yon: s * PI / 2, uzun: d - 0.6, h, ac: [P(-3.4, 1.3), P(3.4, 1.3)] });
  b.basamak(0, d / 2 + 0.02, 0, 5.2, { sahanlik: 2.3 }); b.basamak(0, -d / 2 - 0.02, PI, 3.2, { sahanlik: 1.2 });
  const IC = { dis: ICB, ic: ICB, tur: 'boya', k: 0.16, dip: 0.94 };
  b.duvar({ ...IC, x: -hol, z: 0, yon: YON.sag, uzun: d - 0.6, h, ac: [oda(-2.6, 1.6, { cift: true })] }); b.duvar({ ...IC, x: hol, z: 0, yon: YON.sag, uzun: d - 0.6, h, ac: [oda(-3.2, 1.05), oda(3.2, 1.6, { cift: true })] }); b.duvar({ ...IC, x: (hol + sag) / 2, z: 0, yon: 0, uzun: sag - hol - 0.08, h });
  for (const s of [-1, 1]) yagliBoya(b, s * (hol - 0.08), 0, -s * PI / 2, d - 0.6, 0.006, 0, s < 0 ? [{ m: -2.6, g: 1.6 }] : [{ m: 3.2, g: 1.05 }, { m: -3.2, g: 1.6 }]);
  /* koğuş */
  for (let i = 0; i < 4; i++) { E.ranza(b, sol + 1.0 + i * 1.9, ar + 1.08, 0); E.ranza(b, sol + 1.0 + i * 1.9, on_ - 1.08, PI); }
  E.askerDolabi(b, sol + 0.26, 0, PI / 2, 6); E.soba(b, sol + 3.2, 0, h, { renk: 0x3c3f36 }); E.masa(b, sol + 5.3, 0, 0, { g: 1.6, d: 0.8, renk: 0x7c8864, ust: (K, y) => { K.kutu(0.34, 0.03, 0.26, -0.3, y + 0.015, 0, 'cila', 0x8a5a30); E.cayBardagi(K, 0.2, y, 0.15); E.cayBardagi(K, 0.45, y, -0.14); K.kutu(0.2, 0.004, 0.28, 0.62, y + 0.003, 0.1, 'saten', 0xf0ead6, { ry: 0.3 }); } }); E.bank(b, sol + 5.3, 0.68, 0); E.bank(b, sol + 5.3, -0.68, 0);
  E.lamba(b, sol + 2.6, h, 0, { floresan: true, guc: 8, menzil: 11 }); E.lamba(b, sol + 6.2, h, 0, { floresan: true, isik: false }); levha(b, '1. KOĞUŞ', -hol + 0.085, 2.5, 2.6, PI / 2, 0.9, 0.22);
  /* silahlık */
  const sx = (hol + sag) / 2; E.tufekRafi(b, sx - 1.6, 0.3, 0, 8); E.tufekRafi(b, sx + 0.4, 0.3, 0, 8); E.tufekRafi(b, sag - 0.24, 2.4, -PI / 2, 9);
  E.masa(b, sx, 3.1, 0, { g: 2.2, d: 0.95, renk: 0x7c8864, h: 0.86, ust: (K, y) => { K.kutu(1.9, 0.004, 0.7, 0, y + 0.003, 0, 'kumas', 0x5b5a48); K.itM(yerlestir(-0.55, y + 0.03, 0.12, PI / 2 + 0.1, 0, PI / 2)); E.tufekSilueti(K, 0); K.cek(); for (let i = 0; i < 4; i++) K.kutu(0.03, 0.025, 0.12, 0.25 + i * 0.09, y + 0.016, 0.2, 'metal', 0x2c2e30, { ry: 0.2 * i }); K.silindir(0.03, 0.03, 0.12, 0.75, y + 0.06, -0.15, 'saten', 0xb88a2a, { s: 10 }); K.cubuk([0.2, y + 0.01, -0.2], [0.65, y + 0.01, -0.25], 0.004, 'metal', 0xb0a070, { s: 5 }); } });
  for (let i = 0; i < 4; i++) E.cephaneSandigi(b, hol + 0.75 + i * 1.05, on_ - 0.32, PI, { kat: i % 3 === 0 ? 3 : 2, yazi: i % 2 ? '7.62×51  400 FŞ' : undefined }); E.cephaneSandigi(b, sag - 0.8, on_ - 0.32, PI, { kat: 2, renk: 0x6a6440, yazi: 'EL BOMBASI  24 AD' }); E.lamba(b, sx, h, 3.1, { floresan: true, guc: 6.5, menzil: 9 }); levha(b, 'SİLAHLIK', hol - 0.085, 2.5, 3.2, -PI / 2, 0.9, 0.22);
  /* yemekhane */
  for (const q of [-1, 1]) { const mz = -3.35 + q * 1.35; E.masa(b, sx + 0.2, mz, 0, { g: 4.0, d: 0.7, ust: (K, y) => { for (let i = 0; i < 5; i++) { E.tabak(K, -1.6 + i * 0.8, y, 0.18, 0.11, i % 2 ? 0xa8763a : null); K.torna([[0.001, 0], [0.032, 0], [0.036, 0.09]], -1.35 + i * 0.8, y, 0.12, 'metal', 0xb9bdba, { s: 9 }); } E.ekmek(K, -0.9, y, -0.12, 0.3); E.ekmek(K, 0.8, y, -0.1, -0.2); K.torna([[0.001, 0], [0.075, 0], [0.08, 0.17], [0.05, 0.22]], 0, y, -0.12, 'metal', 0xb9bdba, { s: 12 }); } }); E.bank(b, sx + 0.2, mz + 0.55, 0, { g: 3.8 }); E.bank(b, sx + 0.2, mz - 0.55, 0, { g: 3.8 }); }
  E.tezgah(b, sag - 0.42, -3.2, -PI / 2, 3.0, { renk: 0xbfc3b8, mal: 'saten', uste: (K, y) => { for (let i = 0; i < 2; i++) { K.torna([[0.001, 0], [0.24, 0], [0.26, 0.05], [0.26, 0.34], [0.28, 0.36], [0.27, 0.38], [0.001, 0.4]], -0.8 + i * 0.75, y, 0, 'metal', 0xb0b4b0, { s: 18 }); for (const s of [-1, 1]) K.simit(0.05, 0.01, -0.8 + i * 0.75 + s * 0.28, y + 0.28, 0, 'metal', 0x8a8e8a, { s: 10 }); } for (let i = 0; i < 6; i++) E.tabak(K, 0.95, y + i * 0.02, 0, 0.12); } }); E.lamba(b, sx, h, -3.3, { floresan: true, guc: 6.5, menzil: 9 }); levha(b, 'YEMEKHANE', hol - 0.085, 2.5, -3.2, -PI / 2, 1.0, 0.22);
  /* hol */
  E.tezgah(b, -hol + 0.55, -1.0, PI / 2, 1.8, { renk: 0x7c8864 }); E.haritaPanosu(b.i, -hol + 0.09, 1.95, -3.6, PI / 2, 1.8); makamBayragi(b, hol - 0.5, 0.2); E.saat(b.i, 0, 2.95, ar + 0.004, 0); E.bank(b, hol - 0.35, 0.95 - 1.7, PI / 2, { g: 1.5 }); E.lamba(b, 0, h, 2.2, { floresan: true, guc: 6, menzil: 9, ry: PI / 2 }); E.lamba(b, 0, h, -2.8, { floresan: true, isik: false, ry: PI / 2 });
  /* cephe */
  const K = b.d; b.kirmaCati(h, { sacak: 0.7, egim: 0.42 }); for (const s of [-1, 1]) b.baca(s * 6.2, -1.6, { h: 0.9 });
  for (const s of [-1, 1]) { K.kutu(0.32, 3.0, 0.32, s * 2.35, 1.5 - 0.05, d / 2 + 2.0, 'tas', 0xb7ab8a, { dip: 0.8 }); K.kutu(0.44, 0.14, 0.44, s * 2.35, 3.0, d / 2 + 2.0, 'beton', 0xb5ad9e); b.carp(s * 2.35, 1.5, d / 2 + 2.0, 0.32, 3.0, 0.32); }
  K.kutu(5.6, 0.2, 2.5, 0, 3.17, d / 2 + 1.2, 'beton', 0xbcb3a2); b.carp(0, 3.17, d / 2 + 1.2, 5.6, 0.2, 2.5, { tavan: true }); K.it(0, 0, d / 2 + 2.45, 0); b.tabela(K, 0, 3.62, -0.08, 5.0, 0.66, 'HUDUT ER EĞİTİM TABURU', { alt: 'VATAN SANA CANIM FEDA', zemin: '#8a1d1a', yazi: '#fff4d6', kenar: '#e0b95a', boy: 112 }); K.cek();
  bayrakDiregi(b, -6.4, d / 2 + 2.2, 7.5, b.arazi(-6.4, d / 2 + 2.2)); kumluMevzi(b, 4.6, d / 2 + 2.6, 0, 5, 5); for (const s of [-1, 1]) { E.saksi(b, s * 1.75, d / 2 + 1.9, { K, h: 0.45, boy: 0.7 }); b.inis(s * (g / 2 + 0.05), d / 2 - 0.2, h, s); }
  K.it(-g / 2, 0, 0, -PI / 2); b.klima(K, 0, 2.6, 0); b.sayac(K, 1.6, 0); K.cek();
  return b.bitir();
}

/* ============================================================
   SAHRA HASTANESİ
   ============================================================ */
export function hastaneKur(S, { x, z }, yataklar) {
  const g = 18, d = 12, h = 3.3, b = new Yapi(S, { x, z, g, d, ad: 'hastane', gorus: 34 }), sol = -g / 2 + 0.28, sag = g / 2 - 0.28, on_ = d / 2 - 0.28, ar = -d / 2 + 0.28, bx = 4.6;
  const FY = 0xdfe9e4, D = { dis: 0xe4ded0, ic: FY, k: K8, etek: { h: 0.8, tur: 'fayans', renk: 0x9fb5ab } }, P = (m, w = 1.5) => pen(m, w, { cerceve: 0xf0f0ea, sove: 0xcfc8b6, perde: null, alt: 1.05, ust: 2.35 });
  b.temel({ tur: 'beton', renk: 0x9c958a, zemin: 'karo', zeminRenk: 0xd3d6cc, tavan: h });
  b.duvar({ ...D, x: 0, z: d / 2 - 0.14, yon: 0, uzun: g, h, ac: [{ tur: 'kapi', m: 0, g: 2.4, ust: 2.7, tepe: 0.36, kanat: 'camli', renk: 0xeef0ea, kasaRenk: 0xeef0ea }, P(-6.6), P(-3.4), P(3.2, 1.2), P(6.7)] }); b.duvar({ ...D, x: 0, z: -d / 2 + 0.14, yon: PI, uzun: g, h, ac: [P(-6.6), P(-2.6), P(1.2), P(5.6)] });
  for (const s of [-1, 1]) b.duvar({ ...D, x: s * (g / 2 - 0.14), z: 0, yon: s * PI / 2, uzun: d - 2 * K8, h, ac: [P(-2.9, 1.3), P(2.9, 1.3)] });
  b.basamak(0, d / 2 + 0.02, 0, 4.2, { sahanlik: 2.0 });
  const IC = { dis: FY, ic: FY, tur: 'boya', k: 0.14, dip: 0.96 }, ok = (m, w = 1.12, ek = {}) => ({ tur: 'kapi', ic: true, m, g: w, ust: 2.15, kanat: 'camli', renk: 0xeef0ea, kasaRenk: 0xeef0ea, sinir: 1.5, ...ek });
  b.duvar({ ...IC, x: bx, z: 0, yon: YON.sag, uzun: d - 2 * K8, h, ac: [ok(-2.0), ok(2.4, 1.5, { cift: true })] }); b.duvar({ ...IC, x: (bx + sag) / 2, z: -0.3, yon: 0, uzun: sag - bx - 0.07, h });
  /* yataklar */
  yataklar.length = 0;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
    const px = -g / 2 + 2.9 + i * 3.9, pz = r === 0 ? ar + 1.1 : (i === 2 ? null : on_ - 1.35); let X = px, Z = pz;
    if (pz === null) { X = -g / 2 + 2.9; Z = 0.15; }
    E.hastaYatagi(b, X, Z, 0, { renk: [0x6f9a94, 0x8aa0b4, 0xa8a27a][i] }); yataklar.push({ konum: b.dunya(X, 0.78, Z), yaw: 0, dolu: false });
    if (r === 0 && i < 2) { const K = b.i, cx = px + 1.95; K.cubuk([cx, 2.2, ar], [cx, 2.2, ar + 2.2], 0.012, 'metal', 0xc9ccc8); K.cubuk([cx, 2.2, ar + 2.2], [cx, h, ar + 2.2], 0.01, 'metal', 0xc9ccc8); for (let q = 0; q < 14; q++) K.kutu(0.03, 1.75, 0.14, cx + (q % 2 ? 0.02 : -0.02), 1.3, ar + 0.1 + q * 0.14, 'kumas', 0xa9cfc4, { dip: 0.93 }); }
  }
  E.lamba(b, -5, h, 0, { floresan: true, guc: 8, menzil: 11 }); E.lamba(b, 0.6, h, 0, { floresan: true, guc: 7, menzil: 10 });
  /* ortada hemşire bankosu */
  E.tezgah(b, 2.5, 1.0, -PI / 2, 2.0, { renk: 0xc4d2cb, mal: 'saten', uste: (K, y) => { K.kutu(0.24, 0.02, 0.32, -0.4, y + 0.01, 0, 'saten', 0xf4f0e2); K.kutu(0.17, 0.06, 0.2, 0.5, y + 0.03, 0, 'duz', 0x1d1e20); urunKoy(K, 'kolonya', 0.15, y, 0.05); urunKoy(K, 'sargi', -0.05, y, 0.1); } }); E.sandalye(b, 3.4, 1.0, -PI / 2); E.ilacDolabi(b, bx - 0.3, -0.4 - 0.9, -PI / 2); E.saat(b.i, bx - 0.075, 2.55, 0.35, -PI / 2);
  const K = b.i; for (const x of [-1.0, -0.1]) { K.it(x - 0.9, 0, 1.35 + 0.0, 0); K.kutu(0.6, 0.02, 0.42, 0, 0.85, 0, 'metal', 0xcfd3d0); K.kutu(0.6, 0.02, 0.42, 0, 0.42, 0, 'metal', 0xcfd3d0); for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([s * 0.28, 0.05, q * 0.19], [s * 0.28, 0.95, q * 0.19], 0.011, 'metal', 0xcfd3d0); rafDoldur(K, -0.27, 0.27, 0.86, 0.17, ['sargi', 'tentur', 'krem'], { bosluk: 0.05 }); K.cek(); if (x > -0.5) break; }
  E.lavabo(b, 1.4, ar + 0.24, 0); E.bank(b, 2.6, on_ - 0.25, PI, { g: 1.6, renk: 0xdfe4dc });
  /* ameliyathane */
  const ax = (bx + sag) / 2; K.kutu(2.0, 0.1, 0.62, ax, 0.88, -3.2, 'saten', 0x3f6a60); K.kutu(1.96, 0.05, 0.58, ax, 0.955, -3.2, 'kumas', 0x5f9a8a); K.silindir(0.1, 0.16, 0.8, ax, 0.43, -3.2, 'metal', 0xc3c7c4, { s: 14 }); K.kutu(0.9, 0.06, 0.55, ax, 0.03, -3.2, 'metal', 0x9aa09c); b.carp(ax, 0.5, -3.2, 2.0, 1.0, 0.62);
  K.cubuk([ax, h, -3.2], [ax, 2.45, -3.2], 0.03, 'metal', 0xd6d9d5); K.torna([[0.001, 0.12], [0.2, 0.12], [0.42, 0.02], [0.42, 0]], ax, 2.33, -3.2, 'saten', 0xe9ece8, { s: 22 }); for (let i = 0; i < 6; i++) K.silindir(0.07, 0.07, 0.02, ax + Math.cos(i * PI / 3) * 0.24, 2.34, -3.2 + Math.sin(i * PI / 3) * 0.24, 'isik', 0xf6fbff, { s: 12 }); b.isik(ax, 2.2, -3.2, { guc: 7, menzil: 8, renk: 0xf3f8ff });
  E.masa(b, ax + 1.1, -4.9, 0, { g: 1.2, d: 0.5, h: 0.9, renk: 0xcfd3d0, ust: (Q, y) => { Q.kutu(1.05, 0.006, 0.4, 0, y + 0.004, 0, 'kumas', 0x7fb0a4); for (let i = 0; i < 9; i++) Q.kutu(0.012, 0.006, 0.17 - (i % 3) * 0.03, -0.42 + i * 0.1, y + 0.012, 0, 'metal', 0xd7dad8); } }); E.ilacDolabi(b, bx + 0.32, -4.4, PI / 2); E.lavabo(b, sag - 0.24, -1.0, -PI / 2);
  levha(b, 'AMELİYATHANE', bx - 0.085, 2.5, -2.4, -PI / 2, 1.1, 0.22, b.i, { zemin: '#1f5a4c', kenar: '#dfe9e4', yazi: '#ffffff' });
  /* hekim odası */
  E.masa(b, ax + 0.3, 3.0, PI / 2, { g: 1.4, d: 0.7, renk: 0xb58a5a, ust: (Q, y) => { Q.kutu(0.22, 0.03, 0.3, 0.1, y + 0.015, 0, 'saten', 0xf4f0e2); Q.simit(0.1, 0.008, -0.35, y + 0.012, 0.05, 'duz', 0x23262a, { rx: PI / 2, s: 14 }); E.cayBardagi(Q, 0.5, y, -0.1); } }); E.sandalye(b, ax + 1.05, 3.0, -PI / 2, { minder: 0x3f6a60 }); E.sandalye(b, ax - 0.5, 3.0, PI / 2); E.dosyaDolabi(b, sag - 0.3, 5.1, -PI / 2); E.koltuk(b, ax - 0.2, 0.32, 0, { g: 1.7, renk: 0x3f6a60, kirlent: false }); E.saksi(b, sag - 0.4, 0.3, { boy: 0.7 }); E.lamba(b, ax, h, 2.8, { floresan: true, guc: 6, menzil: 8 }); levha(b, 'TABİP', bx - 0.085, 2.5, 2.0, -PI / 2, 0.8, 0.22, b.i, { zemin: '#1f5a4c', kenar: '#dfe9e4', yazi: '#ffffff' });
  /* yedek sedyeler */
  for (let i = 0; i < 2; i++) { K.it(sol + 0.12, 0.02, 1.9 + i * 0.0 + 0.9 * i - 0.2, 0, 0, 0.08); for (const s of [-1, 1]) K.cubuk([0, 0, s * 0.27], [0, 2.1, s * 0.27], 0.02, 'cila', 0x9a7046); K.kutu(0.015, 1.7, 0.52, 0, 1.05, 0, 'kumas', 0x6b7150); K.cek(); }
  /* çatı ve cephe */
  const Q = b.d; b.duzCati(h, { renk: 0xe4ded0, par: 0.7 }); b.suDeposu(-5.4, -3, { renk: 0xb9bdb8, r: 0.7, h: 1.3 }); b.gunesEnerjisi(4.5, -2.6, PI); b.gunesEnerjisi(6.8, -2.6, PI);
  const kizilay = () => atlasCiz('kizilay', 160, 160, (c, w) => { c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, w, w); c.fillStyle = '#c0211c'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.36, 0, 7); c.fill(); c.fillStyle = '#f4f2ea'; c.beginPath(); c.arc(w * 0.61, w / 2, w * 0.29, 0, 7); c.fill(); });
  Q.kutu(2.5, 2.5, 0.1, 0, h + 2.35, d / 2 - 0.1, 'saten', 0xf0eee6); Q.yaprak(2.4, 2.4, 0, h + 2.35, d / 2 - 0.045, 'atlas', 0xffffff, { uv: kizilay() }); Q.yaprak(2.4, 2.4, 0, h + 2.35, d / 2 - 0.155, 'atlas', 0xffffff, { uv: kizilay(), ry: PI }); for (const s of [-1, 1]) Q.kutu(0.09, 1.6, 0.09, s * 0.9, h + 0.9, d / 2 - 0.2, 'metal', 0x6c6c66);
  Q.yaprak(5, 5, -2, b.catiUstu.y + 0.012, 0.4, 'atlas', 0xffffff, { rx: -PI / 2, uv: kizilay() });
  for (const s of [-1, 1]) { Q.cubuk([s * 1.9, -0.05, d / 2 + 1.8], [s * 1.9, 2.95, d / 2 + 1.8], 0.05, 'metal', 0xb9bdb8, { s: 10 }); b.carp(s * 1.9, 1.5, d / 2 + 1.8, 0.14, 3, 0.14); } Q.kutu(4.4, 0.14, 2.3, 0, 3.0, d / 2 + 1.05, 'saten', 0xd6d2c6); b.carp(0, 3.0, d / 2 + 1.05, 4.4, 0.14, 2.3, { tavan: true });
  Q.it(0, 0, d / 2 + 2.2, 0); b.tabela(Q, 0, 3.42, -0.08, 4.0, 0.56, 'SAHRA HASTANESİ', { alt: 'ACİL · SIHHİYE', zemin: '#f1efe6', yazi: '#b01c18', kenar: '#b01c18', boy: 112 }); Q.cek();
  Q.it(g / 2, 0, 0, PI / 2); b.klima(Q, 0, 2.5, 0); b.sayac(Q, -4.8, 0); Q.cek(); b.inis(-g / 2 - 0.05, d / 2 - 0.2, h, -1);
  return b.bitir();
}

/* ============================================================
   CEPHANELİK — içine girilen silah deposu
   Yerel eksen: DEPO_KONUM merkezli; ikmal masası (2.2, 2.6)
   ============================================================ */
export function cephanelikKur(S, { x, z, y }) {
  const b = new Yapi(S, { x: x - 1.2, z: z - 1.4, g: 9.4, d: 6.4, y: y + 0.3, ad: 'cephanelik', gorus: 45 }), g = 9.4, d = 6.4, h = 3.3, K = b.d, sol = -g / 2 + 0.24, sag = g / 2 - 0.24, on_ = d / 2 - 0.24, ar = -d / 2 + 0.24;
  /* beton platform: bütün saha */
  K.kutu(14, 3.2, 11, 1.2, -1.63, 1.4, 'beton', 0xa8a192, { atla: 'alt', dip: 0.7 }); K.kutu(14.1, 0.08, 11.1, 1.2, -0.07, 1.4, 'beton', 0x918a7c, { atla: 'alt' }); b.zemin(1.2, 1.4, 14, 11, -0.03, 2.6); K.kutu(g, 0.04, d, 0, -0.01, 0, 'beton', 0x8f897c, { atla: 'alt' }); b.zemin(0, 0, g, d, 0.01, h);
  for (const [px, pz, yon] of [[1.2, 1.4 + 5.5, 0], [1.2 - 7, 1.4, -PI / 2], [1.2 + 7, 2.5, PI / 2]]) b.basamak(px, pz, yon, yon ? 2.6 : 4.0, { sahanlik: 0.34 });
  const DS = { dis: 0x7c8468, ic: 0xb9bda8, tur: 'beton', icTur: 'boya', k: 0.24 };
  b.duvar({ ...DS, x: 0, z: d / 2 - 0.12, yon: 0, uzun: g, h, ac: [{ tur: 'kapi', m: -0.6, g: 2.6, ust: 2.7, kanat: 'celik', renk: 0x59633f, kasaRenk: 0x43492f, acik: true, sinir: 1.9 }, pen(-3.4, 1.0, { parmaklik: true, alt: 1.5, ust: 2.2 })] }); b.duvar({ ...DS, x: 0, z: -d / 2 + 0.12, yon: PI, uzun: g, h, ac: [pen(-2.6, 1.0, { alt: 2.1, ust: 2.75, parmaklik: true, kayit: false }), pen(2.6, 1.0, { alt: 2.1, ust: 2.75, parmaklik: true, kayit: false })] });
  for (const s of [-1, 1]) b.duvar({ ...DS, x: s * (g / 2 - 0.12), z: 0, yon: s * PI / 2, uzun: d - 0.48, h });
  /* payandalar */
  for (const s of [-1, 1]) for (const q of [-2, 0, 2]) K.kutu(0.24, h, 0.4, s * (g / 2 + 0.11), h / 2, q, 'beton', 0x6f775c, { dip: 0.8, daralt: 0.1 });
  b.besikCati(h, { mal: 'boyaSac', renk: 0x66705a, duvar: 0x7c8468, tur: 'beton', egim: 0.3, sacak: 0.4, tahta: 0x6b7150 });
  /* içerisi: silah duvarı */
  E.tufekRafi(b, -2.7, ar + 0.24, 0, 10); E.tufekRafi(b, -0.6, ar + 0.24, 0, 10); E.tufekRafi(b, sol + 0.24, -0.6, PI / 2, 9);
  for (let i = 0; i < 3; i++) { const q = -1.7 + i * 1.65; E.raf(b, sag - 0.24, q, -PI / 2, { g: 1.55, h: 2.2, d: 0.46, demir: true, n: 4, icerik: (Q, yy, k, gg) => { for (let j = 0; j < 3; j++) { const c = [0x59633f, 0x6a6440, 0x4f5a44][(j + k + i) % 3]; Q.kutu(0.4, 0.26, 0.36, -gg / 2 + 0.24 + j * 0.47, yy + 0.13, 0, 'saten', c, { dip: 0.85 }); Q.kutu(0.24, 0.09, 0.004, -gg / 2 + 0.24 + j * 0.47, yy + 0.14, 0.182, 'saten', 0xe6d690); Q.kutu(0.1, 0.02, 0.02, -gg / 2 + 0.24 + j * 0.47, yy + 0.27, 0, 'metal', 0x8c8a7a); } } }); }
  E.cephaneSandigi(b, 1.7, ar + 0.35, 0, { kat: 3 }); E.cephaneSandigi(b, 2.75, ar + 0.35, 0, { kat: 2, renk: 0x6a6440, yazi: 'EL BOMBASI  24 AD' }); E.masa(b, 1.6, -0.2, 0, { g: 1.7, d: 0.8, h: 0.9, renk: 0x7c8864, ust: (Q, yy) => { Q.itM(yerlestir(-0.6, yy + 0.02, 0.05, PI / 2, 0, PI / 2)); E.tufekSilueti(Q, 2); Q.cek(); for (let i = 0; i < 5; i++) Q.cubuk([0.45 + i * 0.05, yy, 0.2], [0.45 + i * 0.05, yy + 0.07, 0.2], 0.009, 'metal', 0xb99a4a, { s: 6 }); Q.kutu(0.2, 0.02, 0.28, 0.6, yy + 0.01, -0.15, 'saten', 0xefe7cc); } }); E.varil(b, sol + 0.5, on_ - 0.5); E.lamba(b, -1.4, h, 0, { floresan: true, guc: 7, menzil: 9 }); E.lamba(b, 2.4, h, 0, { floresan: true, isik: false });
  /* sundurma + ikmal masası (market noktası: dünya (2.2,2.6) = yerel (3.4,4.0)) */
  const mx = 3.4, mz = 4.0; for (const s of [-1, 1]) for (const q of [d / 2 + 0.35, 5.6]) { const px = mx + s * 1.85; if (q < 4 && s < 0) continue; K.kutu(0.12, 2.75, 0.12, px, 1.35, q, 'metal', 0x59633f); b.carp(px, 1.35, q, 0.12, 2.7, 0.12); } K.kutu(4.3, 0.05, 2.9, mx, 2.82, d / 2 + 1.35, 'boyaSac', 0x66705a, { rx: 0.09 });
  K.kutu(2.8, 0.08, 1.1, mx, 1.0, mz, 'tahta', 0x9a7046); for (const s of [-1, 1]) for (const q of [-1, 1]) K.kutu(0.1, 0.98, 0.1, mx + s * 1.28, 0.49, mz + q * 0.42, 'cila', 0x7a5836); K.kutu(2.6, 0.5, 0.04, mx, 0.55, mz + 0.42, 'tahta', 0x59633f); b.carp(mx, 0.5, mz, 2.8, 1.04, 1.1);
  K.kutu(0.5, 0.24, 0.3, mx - 1.0, 1.16, mz - 0.1, 'saten', 0x59633f); K.kutu(0.36, 0.2, 0.28, mx - 0.45, 1.14, mz + 0.05, 'saten', 0x6a6440); K.itM(yerlestir(mx + 0.05, 1.065, mz + 0.1, PI / 2 - 0.1, 0, PI / 2)); E.tufekSilueti(K, 0); K.cek(); for (let i = 0; i < 5; i++) K.kutu(0.035, 0.13, 0.07, mx + 0.95 + i * 0.05, 1.11, mz - 0.2, 'metal', 0x2c2e30); K.kutu(0.24, 0.015, 0.32, mx + 0.75, 1.048, mz + 0.2, 'saten', 0xefe7cc, { ry: 0.2 });
  K.it(mx, 0, d / 2, 0); b.tabela(K, 0, 2.35, 0.05, 2.6, 0.6, 'İKMAL', { alt: 'CEPHANE · TAKVİYE', zemin: '#23301f', kenar: '#e2b857', boy: 112 }); K.cek(); levha(b, 'CEPHANELİK · ATEŞLE YAKLAŞMA', -0.6, 2.98, d / 2 + 0.01, 0, 3.0, 0.3, K, { zemin: '#8a1d1a', yazi: '#fff0c0', kenar: '#ffd24a' });
  b.isik(mx, 2.4, mz + 0.6, { guc: 6, menzil: 11 }); K.kure(0.05, mx, 2.62, mz + 0.6, 'isik', 0xffd9a0, { s: 8 });
  /* saha */
  for (const [sx, sz, r, k2] of [[6.2, -1.6, 0.2, 2], [6.9, 0.4, 0.6, 1], [6.3, 2.0, -0.3, 1], [-5.1, 2.4, 0.3, 2]]) E.cephaneSandigi(b, sx, sz, r, { K, kat: k2, y: -0.03 }); E.varil(b, -5.2, 0.2, { K, y: -0.03, renk: 0x8a4a2a }); E.varil(b, -5.25, -0.5, { K, y: -0.03 }); E.kumTorbasi(K, 5.6, -0.03, 6.2, 0, 5, 4); b.carp(5.6, 0.3, 6.2, 2.75, 0.62, 0.36); K.it(0, 0, d / 2, 0); b.duvarLambasi(K, -2.4, 2.5, 0.0); K.cek();
  b.sahip.nesne = S.nesne; return b.bitir();
}

/* ============================================================
   İKMAL BAKKALI — cephenin kantini
   ============================================================ */
export function ikmalKur(S, { x, z }) {
  const g = 9.2, d = 7, h = 3.0, b = new Yapi(S, { x, z, g, d, ad: 'ikmal', yuksel: 0.14, gorus: 36 }), K = b.d, I = b.i, sol = -g / 2 + K8, sag = g / 2 - K8, on_ = d / 2 - K8, ar = -d / 2 + K8;
  b.temel({ zemin: 'karo', zeminRenk: 0xc0ad8c, tavan: h }); const D = { dis: 0xd9c08c, ic: 0xe9dfc6, etek: { h: 0.6, tur: 'tas', renk: 0x8b8375 } };
  b.duvar({ ...D, x: 0, z: d / 2 - K8 / 2, yon: 0, uzun: g, h, ac: [{ tur: 'kapi', m: -3.35, g: 1.1, ust: 2.35, kanat: 'camli', renk: 0x3f6a4a, kasaRenk: 0x3f6a4a, acik: true }, { tur: 'bos', m: 0.85, g: 5.2, alt: 1.0, ust: 2.45, kasa: 0x3f6a4a }] }); b.duvar({ ...D, x: 0, z: -d / 2 + K8 / 2, yon: PI, uzun: g, h, ac: [pen(3.2, 0.9, { alt: 1.6, parmaklik: true })] });
  for (const s of [-1, 1]) b.duvar({ ...D, x: s * (g / 2 - K8 / 2), z: 0, yon: s * PI / 2, uzun: d - 2 * K8, h, ac: [pen(0, 1.2, { parmaklik: true })] }); b.basamak(0, d / 2 + 0.02, 0, g - 0.6, { sahanlik: 1.9 });
  /* tezgâh penceresi */
  K.kutu(5.3, 0.07, 0.75, 0.85, 1.03, d / 2 - 0.1, 'cila', 0xa77848); b.carp(0.85, 1.75, d / 2 - 0.14, 5.2, 1.4, 0.2, { cam: true }); E.terazi(K, -1.2, 1.065, d / 2 - 0.15); E.yazarkasa(K, 2.7, 1.065, d / 2 - 0.2, 0.2); for (let i = 0; i < 3; i++) urunKoy(K, ['cikolata', 'biskuvi', 'kraker'][i], 0.0 + i * 0.28, 1.065, d / 2 + 0.05); for (let i = 0; i < 6; i++) E.cayBardagi(K, 1.35 + (i % 3) * 0.12, 1.065, d / 2 - 0.05 + (i > 2 ? 0.13 : 0));
  /* raflar */
  const L = [['makarna', 'pirinc', 'bulgur', 'mercimek'], ['salca', 'bezelye', 'ton', 'tursu', 'zeytin'], ['cay', 'kahve', 'seker', 'biskuvi'], ['pil', 'sabun', 'kolonya', 'kagit']];
  for (let i = 0; i < 4; i++) E.raf(b, -2.7 + i * 1.72, ar + 0.2, 0, { g: 1.68, h: 2.2, d: 0.38, n: 5, icerik: (Q, y, k, gg) => rafDoldur(Q, -gg / 2, gg / 2, y, 0.17, L[(i + k) % 4], { sira: 2, derin: 0.3 }) }); E.sogutucu(b, sag - 0.36, -1.3, -PI / 2, [['su', 'gazoz'], ['kola', 'gazoz', 'su'], ['ayran', 'meyvesuyu'], ['su', 'kola']], { g: 1.2 });
  E.cephaneSandigi(b, sol + 0.55, -1.6, PI / 2, { kat: 2 }); E.cuval(b, sol + 0.5, 0.0, PI / 2); E.cuval(b, sol + 0.5, 0.05, PI / 2 + 0.2, { y: 0.28 }); E.sandalye(b, 2.6, 1.6, 0, { minder: 0x8a2f2a }); E.masa(b, sol + 0.55, 1.5, PI / 2, { g: 1.0, d: 0.5, ust: (Q, y) => { E.semaver(Q, -0.1, y, 0, 0.75); for (let i = 0; i < 3; i++) E.cayBardagi(Q, 0.25 + i * 0.1, y, 0.1, false); } }); E.lamba(b, 0.5, h, 0.4, { renk: 0x3f6a4a, guc: 7, menzil: 10 }); E.saat(I, sag - 0.005, 2.35, 1.4, -PI / 2);
  b.besikCati(h, { duvar: 0xd9c08c, renk: 0xa9654c, egim: 0.45 }); b.antenDirek(-3, 0.2, 2); K.it(0, 0, d / 2, 0); b.tente(K, 0.85, 2.75, 0.02, 5.8, { derin: 1.5 }); b.tabela(K, -0.2, h + 0.38, 0.35, 5.0, 0.66, 'İKMAL BAKKALI', { alt: 'CEPHANE · SIHHİYE · TÜTÜN · TEÇHİZAT', boy: 112, zemin: '#3a2015' }); K.kutu(5.2, 0.05, 0.4, -0.2, h + 0.02, 0.2, 'metal', 0x4b4b45); b.duvarLambasi(K, -2.45, 2.2, 0); K.cek();
  /* önü: oturak, gazete, tüp */
  const oy = (px, pz) => (pz < d / 2 + 1.9 ? -0.02 : b.arazi(px, pz)); E.tabure(b, 3.9, d / 2 + 0.6, { K, y: oy(3.9, d / 2 + 0.6), minder: 0x8a2f2a }); E.tabure(b, 4.0, d / 2 + 1.35, { K, y: oy(4, d / 2 + 1.35) }); E.tup(b, -2.35, d / 2 + 0.3, { K, y: -0.02 }); E.tup(b, -2.0, d / 2 + 0.3, { K, y: -0.02, renk: 0x9a9f9a }); for (const [px, r] of [[g / 2 + 0.75, 0.05], [g / 2 + 0.8, -0.1]]) E.cephaneSandigi(b, px, r * 20 - 0.6, PI / 2 + r, { K, y: b.arazi(px, r * 20 - 0.6), kat: r > 0 ? 2 : 1, renk: 0x9a7a4a, yazi: 'KONSERVE 48 AD' });
  b.inis(g / 2 + 0.05, d / 2 - 0.2, h, 1); return b.bitir();
}

/* ============================================================
   AMBAR — taş altlık, tahta üst, makaslı sac çatı
   ============================================================ */
export function ambarKur(S, t) {
  const { g, d, no = 0 } = t, h = 3.7, b = new Yapi(S, { ...t, ad: 'ambar', gorus: 30 }), K = b.d, sol = -g / 2 + 0.3, sag = g / 2 - 0.3, on_ = d / 2 - 0.3, ar = -d / 2 + 0.3, r = t.renk ?? 0xa8916a;
  b.temel({ zemin: 'beton', zeminRenk: 0x9c9484, tavan: h });
  const D = { dis: 0xb0a48a, ic: 0xc9bfa6, tur: 'tas', icTur: 'tas', k: 0.3 }, sk = { tur: 'kapi', kanat: 'sac', renk: no ? 0x7a5a44 : 0x6c7a62, kasaRenk: 0x5f4a30 };
  b.duvar({ ...D, x: 0, z: d / 2 - 0.15, yon: 0, uzun: g, h, ac: [{ ...sk, m: 0, g: 3.0, ust: 3.0, sinir: 1.95, lamba: true, lambaX: 1.95 }, pen(-g * 0.36, 0.9, { alt: 1.6, ust: 2.3, parmaklik: true }), pen(g * 0.36, 0.9, { alt: 1.6, ust: 2.3, parmaklik: true })] }); b.duvar({ ...D, x: 0, z: -d / 2 + 0.15, yon: PI, uzun: g, h, ac: [{ ...sk, m: g * 0.28, g: 1.1, ust: 2.3, cift: false }, pen(-g * 0.2, 1.1, { alt: 1.8, ust: 2.5, parmaklik: true })] });
  for (const s of [-1, 1]) b.duvar({ ...D, x: s * (g / 2 - 0.15), z: 0, yon: s * PI / 2, uzun: d - 0.6, h, ac: [pen(-d * 0.22, 1.0, { alt: 1.8, ust: 2.5, parmaklik: true }), pen(d * 0.22, 1.0, { alt: 1.8, ust: 2.5, parmaklik: true })] });
  b.basamak(0, d / 2 + 0.02, 0, 3.6, { sahanlik: 1.0 }); b.basamak(-g * 0.28, -d / 2 - 0.02, PI, 1.6);
  b.besikCati(h, { mal: 'boyaSac', renk: no ? 0x8a6a52 : 0x7a8478, duvar: r, tur: 'tahta', egim: 0.46, tavan: false, sacak: 0.6 }); const hc = b.catiUstu.h;
  /* makaslar: açık çatı içeriden görünür */
  for (let i = 0; i < 4; i++) { const x = sol + (i + 0.5) * (sag - sol) / 4; K.kutu(0.14, 0.2, d - 0.5, x, h - 0.1, 0, 'cila', 0x8a6238); K.kutu(0.12, hc - 0.1, 0.14, x, h + hc / 2 - 0.05, 0, 'cila', 0x8a6238); for (const s of [-1, 1]) { K.cubuk([x, h, s * (d / 2 - 0.35)], [x, h + hc - 0.12, 0], 0.07, 'cila', 0x8a6238, { s: 6 }); K.cubuk([x, h + 0.02, 0], [x, h + hc * 0.5, s * d * 0.24], 0.05, 'cila', 0x8a6238, { s: 6 }); } }
  /* yük */
  const L = no ? ['ERZAK 60 AD', 'KONSERVE 48 AD', 'BATTANİYE 20 AD'] : ['5.56×45  840 FŞ', '7.62×51  400 FŞ', 'YEDEK PARÇA'];
  for (let i = 0; i < 3; i++) E.cephaneSandigi(b, sol + 0.6, ar + 1.0 + i * 1.05, PI / 2, { kat: 3 - (i % 2), yazi: L[i], renk: no ? 0x9a7a4a : undefined, g: 0.96 }); if (g > 10) E.cephaneSandigi(b, 0.8, ar + 0.35, 0, { kat: 2, yazi: L[2], renk: 0x8a7446 });
  E.raf(b, sag - 0.27, -d * 0.12, -PI / 2, { g: 2.4, h: 2.2, d: 0.5, demir: true, n: 4, acikArka: true, icerik: (Q, y, k, gg) => { if (no && k % 2) rafDoldur(Q, -gg / 2, gg / 2, y, 0.2, ['un', 'seker', 'makarna', 'yag', 'salca'], { sira: 2 }); else for (let j = 0; j < 4; j++) { Q.kutu(0.48, 0.3, 0.4, -gg / 2 + 0.32 + j * 0.56, y + 0.15, 0, 'kumas', [0xb08a58, 0xa88250, 0x9a7a4a][(j + k) % 3]); Q.kutu(0.05, 0.302, 0.402, -gg / 2 + 0.32 + j * 0.56, y + 0.15, 0, 'saten', 0xcdb98a); } } });
  E.masa(b, sag - 0.45, d * 0.28, -PI / 2, { g: 1.8, d: 0.7, h: 0.88, ust: (Q, y) => { Q.kutu(0.16, 0.12, 0.24, -0.6, y + 0.06, 0.1, 'metal', 0x4a5a6a); Q.cubuk([-0.6, y + 0.14, 0.1], [-0.6, y + 0.14, 0.34], 0.012, 'metal', 0x9a9a92); Q.kutu(0.3, 0.13, 0.17, 0.4, y + 0.065, -0.1, 'saten', 0xa8342a); Q.cubuk([0.27, y + 0.13, -0.1], [0.53, y + 0.13, -0.1], 0.009, 'metal', 0x9a9a92); Q.kutu(0.28, 0.035, 0.035, 0, y + 0.02, 0.12, 'cila', 0x9a7046, { ry: 0.4 }); Q.kutu(0.06, 0.05, 0.12, 0.13, y + 0.025, 0.07, 'metal', 0x55585a, { ry: 0.4 }); } });
  /* duvarda takımlar */
  const I = b.i; I.it(sag - 0.02, 0, d * 0.28, -PI / 2); I.kutu(1.6, 0.8, 0.02, 0, 1.7, 0, 'tahta', 0x9a7046); for (let i = 0; i < 6; i++) { const px = -0.65 + i * 0.26; I.kutu(0.025, 0.3 + (i % 3) * 0.08, 0.02, px, 1.7, 0.025, i % 2 ? 'cila' : 'metal', i % 2 ? 0x9a7046 : 0x8a8d8a); I.kutu(0.1, 0.05, 0.03, px, 1.86 + (i % 3) * 0.04, 0.03, 'metal', 0x6b6e70); } I.cek();
  for (let i = 0; i < 3; i++) E.varil(b, sol + 0.45 + i * 0.62, on_ - 0.45, { renk: [0x55603f, 0x8a4a2a, 0x3a5a7a][i] }); for (let i = 0; i < 4; i++) E.cuval(b, sag - 0.75 - (i % 2) * 0.1, ar + 0.5 + (i % 2) * 0.55, i * 0.12, { y: Math.floor(i / 2) * 0.27 });
  for (let i = 0; i < 4; i++) I.simit(0.3, 0.1, g * 0.2, 0.1 + i * 0.19, on_ - 0.5, 'duz', 0x26272a, { rx: PI / 2, s: 18, k: 8 }); b.carp(g * 0.2, 0.4, on_ - 0.5, 0.75, 0.8, 0.75);
  E.lamba(b, 0, h, 0, { guc: 7, menzil: 12, sark: 0.7, renk: 0x4a5a4a }); K.it(0, 0, d / 2, 0); b.tabela(K, 0, 3.35, 0.05, 2.4, 0.36, no ? 'ERZAK AMBARI' : 'MALZEME AMBARI', { lamba: false }); K.cek();
  E.varil(b, g / 2 + 0.6, 1.2, { K, y: b.arazi(g / 2 + 0.6, 1.2) }); { const ax = -g / 2 - 0.7, y = b.arazi(ax, 0.4); K.it(ax, y, 0.4, PI / 2); for (const q of [0, 1]) { for (const s of [-1, 0, 1]) K.kutu(1.15, 0.02, 0.09, 0, 0.13 + q * 0.14, s * 0.42, 'ahsap', 0xb99560); for (const s of [-0.45, -0.15, 0.15, 0.45]) K.kutu(0.09, 0.09, 1.0, s, 0.06 + q * 0.14, 0, 'ahsap', 0xa88450); } K.cek(); }
  b.inis(g / 2 + 0.05, d / 2 - 0.2, h, 1); S.siperler?.push({ konum: b.dunya(0, 0, d / 2 + 1.4), yuksek: 1.4 });
  return b.bitir();
}

/* ============================================================
   YIKIK EV — sınır ötesinde, içinden geçilir
   ============================================================ */
export function yikikEv(S, { x, z, aci = 0, g, d, kat = 2 }, rnd) {
  const b = new Yapi(S, { x, z, aci, g, d, ad: 'yikik', gorus: 60 }), K = b.d, h = 2.9, dis = [0xc7b795, 0xb7a48a, 0xbdb39c][Math.floor(rnd() * 3)], KT = 0.32;
  b.temel({ zemin: 'beton', zeminRenk: 0x8a8272, tavan: h, renk: 0x7c7466 });
  /* kırık tepeli duvar: 0,6 m'lik dilimler, altta tuğla görünür */
  const duvar = (px, pz, yon, L, y, ac, kirik, h = 2.9) => {
    const n = Math.max(3, Math.round(L / 0.62)), w = L / n, eg = rnd() < 0.5 ? 1 : -1; K.it(px, y, pz, yon);
    let son = null; const kutuY = (q) => b.carp((q.a + q.b) / 2, q.h / 2, 0, q.b - q.a, q.h, KT, null, K);
    for (let i = 0; i < n; i++) {
      const m = -L / 2 + (i + 0.5) * w, t = 0.5 + eg * m / L, tepe = kirik ? Math.max(0.5, h * (0.3 + 0.75 * t) + (rnd() - 0.5) * 0.5) : h, A = ac.find((a) => Math.abs(m - a.m) < a.g / 2), c0 = rnd(); let sv = rnd() > 0.2;
      const koy = (a, c) => { if (c - a < 0.06) return; K.kutu(w + 0.002, c - a, KT, m, (a + c) / 2, 0, sv ? 'siva' : 'tugla', sv ? dis : 0x96705c, { dip: a ? 1 : 0.8, yuz: { arka: 0xb9ae98 } }); if (kirik && c > tepe - 0.01) K.kutu(w * 0.7, 0.14, KT * 0.8, m + (rnd() - 0.5) * 0.15, c + 0.05, (rnd() - 0.5) * 0.06, 'tugla', 0x9a5f46, { ry: (rnd() - 0.5) * 0.4, rz: (rnd() - 0.5) * 0.3 }); };
      /* engel: aynı boydaki komşu dilimler tek kutuda toplanır */
      const hT = A ? (A.alt > 0.5 ? h : 0) : tepe; if (son && hT && Math.abs(son.h - hT) < 0.45) { son.b = m + w / 2; son.h = Math.max(son.h, hT); } else { if (son) kutuY(son); son = hT ? { a: m - w / 2, b: m + w / 2, h: hT } : null; }
      if (!A) { if (sv || c0 > 0.6) koy(0, tepe); else { const q = 0.5 + c0 * 2.4; sv = c0 > 0.3; koy(0, Math.min(q, tepe)); sv = !sv; koy(q, tepe); } } else { koy(0, Math.min(A.alt, tepe)); koy(A.ust, tepe); }
    }
    if (son) kutuY(son);
    for (const a of ac) if (!kirik) { K.kutu(a.g + 0.3, 0.14, KT + 0.04, a.m, a.ust + 0.02, 0, 'ahsap', 0x7a6244); if (a.alt > 0.5) { K.kutu(a.g + 0.1, 0.06, KT + 0.14, a.m, a.alt, 0, 'beton', 0x9a9384); if (rnd() < 0.6) { K.kutu(0.05, a.ust - a.alt, 0.05, a.m + a.g * 0.42, (a.alt + a.ust) / 2, 0, 'saten', 0x8a7a5a); K.kutu(a.g * 0.8, 0.05, 0.05, a.m, a.alt + 0.05, 0, 'saten', 0x8a7a5a, { rz: 0.12 }); } } }
    K.cek();
  };
  const kk = (rnd() < 0.5 ? -1 : 1) * g * 0.2, P = (m) => ({ m, g: 1.25, alt: 0.95, ust: 2.15 }), kp = (m) => ({ m, g: 2.3, alt: 0, ust: 2.25 });
  for (let q = 0; q < kat; q++) { const son = q === kat - 1, y = q * (h + 0.24), hh = son ? h : h + 0.24; duvar(0, d / 2 - KT / 2, 0, g, y, q ? [P(-g * 0.25), P(g * 0.25)] : [kp(kk), P(-kk * 1.35)], son && rnd() < 0.8, hh); duvar(0, -d / 2 + KT / 2, PI, g, y, q ? [P(-g * 0.22)] : [kp(kk), P(-kk * 1.35)], son, hh); for (const s of [-1, 1]) duvar(s * (g / 2 - KT / 2), 0, s * PI / 2, d - 2 * KT, y, [P(0)], son && rnd() < 0.7, hh); }
  if (kat > 1) {
    /* yarısı çökmüş döşeme: kalan kısım + sarkan kirişler */
    const y = h + 0.24, gg = g * 0.46, yan = rnd() < 0.5 ? -1 : 1; b.doseme(y, { x: yan * (g / 2 - gg / 2), g: gg, d, zemin: 'beton', renk: 0x8a8272, tavanRenk: 0xb9ae98, kenar: 0x948b7a });
    for (let i = 0; i < 5; i++) { const z0 = -d / 2 + 0.8 + i * (d - 1.6) / 4; K.cubuk([yan * (g / 2 - gg), y - 0.14, z0], [yan * (g / 2 - gg - 0.6 - rnd() * 0.9), y - 0.2 - rnd() * 0.7, z0 + (rnd() - 0.5) * 0.3], 0.014, 'metal', 0x7a4a32, { s: 5 }); }
    K.kutu(g * 0.42, 0.2, d * 0.34, -yan * g * 0.2, 0.85, -d * 0.12, 'beton', 0x9a9282, { rz: yan * 0.42, ry: 0.1 }); b.carp(-yan * g * 0.2, 0.5, -d * 0.12, g * 0.36, 1.0, d * 0.32);
  }
  b.basamak(kk, d / 2 + 0.02, 0, 2.6, { sahanlik: 0.5 }); b.basamak(-kk, -d / 2 - 0.02, PI, 2.6, { sahanlik: 0.5 });
  /* moloz, kalaslar, terk edilmiş eşya */
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, u = rnd(), px = (rnd() - 0.5) * (g - 1), pz = (rnd() - 0.5) * (d - 1), disa = i > 16, X = disa ? Math.cos(a) * (g / 2 + 0.4 + u) : px, Z = disa ? Math.sin(a) * (d / 2 + 0.4 + u) : pz; if ((Math.abs(X - kk) < 1.4 && Z > d / 2 - 1.8) || (Math.abs(X + kk) < 1.4 && Z < -d / 2 + 1.8)) continue; const w = 0.12 + rnd() * 0.3; K.kutu(w, w * 0.6, w * 0.8, X, (disa ? b.arazi(X, Z) : 0) + w * 0.25, Z, rnd() < 0.5 ? 'tugla' : 'beton', rnd() < 0.5 ? 0xa3664c : 0xa39b8a, { ry: rnd() * 3, rx: (rnd() - 0.5) * 0.5 }); }
  for (let i = 0; i < 4; i++) K.kutu(0.14, 0.05, 1.6 + rnd(), (rnd() - 0.5) * (g - 2), 0.05 + i * 0.03, (rnd() - 0.5) * (d - 2.4), 'ahsap', 0x8a6f4c, { ry: rnd() * 3, rx: (rnd() - 0.5) * 0.12 });
  /* eşya iki kapının arasındaki geçidin DIŞINDA durur: asker de düşman da içinden geçer */
  E.karyola(b, kk * 1.7, -d / 2 + 1.5, 0.12, { renk: 0x6a5a4a }); E.masa(b, -Math.sign(kk) * (g / 2 - 1.0), d * 0.16, PI / 2 + 0.2, { g: 1.1, d: 0.7 }); E.sandalye(b, -Math.sign(kk) * (g / 2 - 1.1), d * 0.16 + 1.0, 1.2);
  /* çatı kalıntısı: birkaç çıplak merteğin ucu */
  const ty = (kat - 1) * (h + 0.24) + h; for (let i = 0; i < 4; i++) { const px = -g / 2 + 0.8 + i * 1.1; K.cubuk([px, ty - 0.05, -d / 2 + 0.2], [px + (rnd() - 0.5) * 0.4, ty + 0.5 - rnd() * 0.9, -d / 2 + 2.2 + rnd() * 1.8], 0.05, 'ahsap', 0x7a6244, { s: 6 }); }
  return b.bitir({});
}

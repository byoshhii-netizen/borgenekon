/* ============================================================
   Meydan.js — PİST, TAKSİ YOLU, SİPER HANGAR, KULE PARÇALARI

   Hem kasabanın havalimanı hem düşmanın hava üssü bu takımdan
   kurulur; ölçü, renk ve yazı tariften gelir. Pist doğu-batı
   uzanır (x ekseni). Düz zemin üstüne birkaç santim yüksekte
   yatar: araçlar da oyuncu da ona batmaz.
   ============================================================ */

import * as THREE from 'three';
import { donatim, Yapi, YON } from './Mimar.js';
import { atlasCiz } from './YapiMalzeme.js';
import { kurucuMalzeme, Kurucu } from '../core/Kurucu.js';

const PI = Math.PI, BY = 0xe9e6da, SR = 0xd9a92e, AS = 0x55544f, AS2 = 0x4b4a46;

const rakam = (no) => atlasCiz('pistno' + no, 128, 128, (c, w) => { c.fillStyle = '#55544f'; c.fillRect(0, 0, w, w); c.fillStyle = '#e9e6da'; c.font = '900 118px "Arial Narrow", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(no, w / 2, w / 2 + 6); });

/**
 * @param {object} S sahip
 * @param {object} t {x0, x1, z, gen, y, no:[batı, doğu], taksiZ, taksiGen, baglar:[x...], yon: taksinin pistten hangi yanda olduğu}
 */
export function pistKur(S, t) {
  const { x0, x1, z, gen = 26, y, no = ['09', '27'], taksiZ, taksiGen = 12, baglar = [] } = t, u = x1 - x0, mx = (x0 + x1) / 2, P = 40;
  for (let px = x0; px < x1 - 1; px += P) {
    const g = Math.min(P, x1 - px), cx = px + g / 2;
    donatim(S, cx, z, (b, K) => {
      K.kutu(g, 1.2, gen, 0, -0.55, 0, 'asfalt', AS, { atla: 'alt' });
      for (const s of [-1, 1]) { K.kutu(g, 1.14, 3, 0, -0.55, s * (gen / 2 + 1.5), 'asfalt', AS2, { atla: 'alt' }); K.kutu(g, 0.006, 0.45, 0, 0.053, s * (gen / 2 - 0.8), 'saten', BY); }
      for (let q = -g / 2 + 5; q < g / 2; q += 20) if (px + g / 2 + q > x0 + 52 && px + g / 2 + q < x1 - 62) K.kutu(11, 0.006, 0.45, q + 5.5, 0.053, 0, 'saten', BY);
      /* lastik izleri: iki başta koyu şerit */
      const uz = Math.min(px - x0, x1 - px - g); if (uz > 30 && uz < 130) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.kutu(g, 0.004, 0.5 + i * 0.2, 0, 0.051, s * (1.6 + i * 0.7), 'duz', 0x33322f);
      /* kenar ışıkları */
      for (let q = -g / 2 + 10; q <= g / 2; q += 20) for (const s of [-1, 1]) { K.silindir(0.1, 0.13, 0.22, q, 0.12, s * (gen / 2 + 0.9), 'saten', SR, { s: 8 }); K.kure(0.09, q, 0.27, s * (gen / 2 + 0.9), 'isik', 0xffe9b8, { s: 8 }); }
    }, { y, ad: 'pist' });
  }
  /* eşik çizgileri, numara, temas bölgesi, yaklaşma ışıkları, PAPI */
  for (const [uc, s, n] of [[x0, 1, no[0]], [x1, -1, no[1]]]) donatim(S, uc + s * 30, z, (b, K) => {
    for (let i = 0; i < 8; i++) K.kutu(16, 0.007, 1.5, -s * 17, 0.054, (i - 3.5) * 2.7 + (i > 3 ? 0.5 : -0.5), 'saten', BY);
    K.yaprak(8, 10, s * 3 - s * 2, 0.056, 0, 'atlas', 0xffffff, { rx: -PI / 2, ry: 0, rz: -s * PI / 2, uv: rakam(n) });
    for (const q of [-1, 1]) { for (let i = 0; i < 3; i++) K.kutu(12, 0.007, 1.3, s * 34, 0.054, q * (3.6 + i * 2.1), 'saten', BY); K.kutu(18, 0.007, 3.2, s * 62, 0.054, q * 5.2, 'saten', BY); }
    for (let i = 0; i < 9; i++) { K.kutu(0.3, 0.18, 0.3, -s * 28.6, 0.1, (i - 4) * 3, 'saten', 0x3a3b38); K.kure(0.1, -s * 28.6, 0.22, (i - 4) * 3, 'isik', 0x57ff8a, { s: 8 }); }
    for (let i = 1; i < 6; i++) for (let q = -2; q <= 2; q++) { K.cubuk([-s * (30 + i * 9), -0.3, q * 1.3], [-s * (30 + i * 9), 0.55, q * 1.3], 0.03, 'metal', 0xb0632a, { s: 5 }); K.kure(0.09, -s * (30 + i * 9), 0.6, q * 1.3, 'isik', 0xffffff, { s: 7 }); }
    for (let i = 0; i < 4; i++) { K.kutu(0.7, 0.35, 1.0, s * 46, 0.35, (gen / 2 + 6 + i * 2.4) * -1, 'saten', 0xc96a2a); K.kutu(0.04, 0.16, 0.7, s * 46 - s * 0.36, 0.38, (gen / 2 + 6 + i * 2.4) * -1, 'isik', i < 2 ? 0xffffff : 0xff3a2a); }
  }, { y, ad: 'pistbas' });
  if (taksiZ === undefined) return;
  /* taksi yolu + bağlantılar */
  const yol = (cx, cz, g, d, eksen) => donatim(S, cx, cz, (b, K) => {
    K.kutu(g, 0.26, d, 0, -0.095, 0, 'asfalt', 0x605e58, { atla: 'alt' }); if (eksen === 'x') { K.kutu(g, 0.006, 0.22, 0, 0.039, 0, 'saten', SR); for (const s of [-1, 1]) K.kutu(g, 0.006, 0.16, 0, 0.039, s * (d / 2 - 0.4), 'saten', SR); for (let q = -g / 2 + 7; q < g / 2; q += 15) for (const s of [-1, 1]) K.kure(0.08, q, 0.12, s * (d / 2 + 0.3), 'isik', 0x4a7dff, { s: 7 }); }
    else { K.kutu(0.22, 0.006, d, 0, 0.039, 0, 'saten', SR); for (const s of [-1, 1]) K.kutu(0.16, 0.006, d, s * (g / 2 - 0.4), 0.039, 0, 'saten', SR); const q = Math.sign(z - cz); for (let i = 0; i < 2; i++) K.kutu(g - 1, 0.007, 0.24, 0, 0.041, q * (d / 2 - 3.2 - i * 0.7), 'saten', SR); K.it(g / 2 + 1.1, 0, q * (d / 2 - 4), 0); K.kutu(0.16, 0.9, 1.3, 0, 0.5, 0, 'saten', 0xb5271f); K.cek(); }
  }, { y, ad: 'taksi' });
  for (let px = x0; px < x1 - 1; px += P) yol(px + Math.min(P, x1 - px) / 2, taksiZ, Math.min(P, x1 - px), taksiGen, 'x');
  const ara = Math.abs(z - taksiZ) - gen / 2 - taksiGen / 2, cz = taksiZ + Math.sign(z - taksiZ) * (taksiGen / 2 + ara / 2);
  for (const x of baglar) yol(x, cz, taksiGen, ara, 'z');
}

/** Beton apron: derzli plakalar, park çizgileri. */
export function apronKur(S, { x, z, g, d, y, renk = 0xa9a79c, cizgi = [] }) {
  for (let i = 0; i < Math.ceil(g / 40); i++) { const gg = Math.min(40, g - i * 40), cx = x - g / 2 + i * 40 + gg / 2; donatim(S, cx, z, (b, K) => {
    K.kutu(gg, 0.28, d, 0, -0.1, 0, 'beton', renk, { atla: 'alt' }); for (let q = -gg / 2 + 5; q <= gg / 2; q += 5) K.kutu(0.07, 0.03, d, q, 0.038, 0, 'beton', 0x86847a); for (let q = -d / 2 + 5; q < d / 2; q += 5) K.kutu(gg, 0.03, 0.07, 0, 0.038, q, 'beton', 0x86847a);
    for (const [cx2, z0, z1] of cizgi) if (cx2 >= cx - gg / 2 && cx2 < cx + gg / 2) { K.kutu(0.25, 0.03, Math.abs(z1 - z0), cx2 - cx, 0.05, (z0 + z1) / 2 - z, 'saten', SR); K.kutu(3, 0.03, 0.25, cx2 - cx, 0.05, z0 - z, 'saten', SR); }
  }, { y, ad: 'apron' }); }
}

/** Beton siper hangar: kemerli, önü açık, toprak örtülü. Ağzı +Z yerel. */
export function siperHangar(S, { x, z, aci = 0, y, g = 15, d = 20, h = 6.4, renk = 0x9a9686, ortu = 0x6f7048, no = '1' }) {
  const b = new Yapi(S, { x, z, aci, g, d, y, ad: 'siperhangar', gorus: 60, cukur: 0 }), K = b.d, n = 14, R = [], D = [];
  for (let i = 0; i <= n; i++) { const a = PI * i / n, c = Math.cos(a), s = Math.sin(a), q = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); R.push([q(c, 0.72) * (g / 2 - 0.6), q(s, 0.8) * (h - 0.6)]); D.push([q(c, 0.72) * g / 2, q(s, 0.8) * h]); }
  K.profil([...D, ...[...R].reverse()], d, 0, 0, 0, 'beton', renk); K.profil(D.map(([a, c]) => [a * 1.05, c * 1.04 - 0.02]), 0.7, 0, 0, d / 2 - 0.2, 'beton', 0x8b8777, { delikler: [[...R].reverse()] });
  K.profil(D, 0.6, 0, 0, -d / 2 + 0.3, 'beton', renk); for (let i = 0; i < 5; i++) K.profil([...D.map(([a, c]) => [a * 1.018, c * 1.018]), ...[...D].reverse()], 0.5, 0, 0, -d / 2 + 2.5 + i * 3.6, 'beton', 0x8b8777);
  /* örtü ağı + sarkan püsküller */
  for (let i = 0; i < 34; i++) { const t = (i * 7 % 17) / 17, f = (u) => [Math.sign(Math.cos(u)) * Math.pow(Math.abs(Math.cos(u)), 0.72) * g / 2, Math.pow(Math.sin(u), 0.8) * h], a = PI * (0.12 + t * 0.76), p = f(a), q = f(a + 0.04), z1 = -d / 2 + 1.2 + (i * 5 % 17) / 17 * (d - 3.2); K.it(p[0] * 1.022, p[1] * 1.022, z1, 0, 0, Math.atan2(p[1] - q[1], p[0] - q[0])); K.kutu(1.5 + (i % 3) * 0.35, 0.035, 1.6 + (i % 4) * 0.3, 0, 0, 0, 'kumas', [ortu, 0x857a52, 0x565c3a][i % 3], { ry: ((i * 5) % 7 - 3) * 0.12 }); K.cek(); }
  b.zemin(0, 0, g - 1.2, d - 1, 0.045, h); K.kutu(g - 0.9, 0.08, d - 0.6, 0, 0.005, 0.2, 'beton', 0xa4a297, { atla: 'alt' });
  for (const s of [-1, 1]) { b.carp(s * (g / 2 - 0.35), h * 0.4, 0, 1.0, h * 0.8, d); K.kutu(0.3, 0.5, 0.5, s * (g / 2 - 1.3), 3.6, 0, 'saten', 0x59634a); K.kutu(0.1, 0.34, 0.4, s * (g / 2 - 1.5), 3.6, 0, 'isik', 0xffe6bc); K.kutu(0.7, 1.1, 0.5, s * (g / 2 - 1.5), 0.6, -4, 'saten', 0xb5342b); K.cubuk([s * (g / 2 - 1.4), 0, 3], [s * (g / 2 - 1.4), 1.4, 3], 0.12, 'saten', 0x59634a); }
  b.carp(0, h / 2, -d / 2 + 0.3, g, h, 0.6); b.carp(0, h - 0.4, 0, g * 0.6, 0.6, d, { tavan: true }); b.isik(0, h - 1.6, 1, { guc: 16, menzil: 16 });
  K.yaprak(1.8, 1.8, 0, h - 1.0 + 0.25, d / 2 + 0.16, 'atlas', 0xffffff, { uv: atlasCiz('hangarno' + no, 96, 96, (c, w) => { c.fillStyle = '#8b8777'; c.fillRect(0, 0, w, w); c.fillStyle = '#e9dfbf'; c.font = '900 80px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(no, w / 2, w / 2 + 5); }) });
  S.siperler?.push({ konum: b.dunya(g / 2 + 0.9, 0, 4), yuksek: 2 }, { konum: b.dunya(-g / 2 - 0.9, 0, 4), yuksek: 2 });
  return b.bitir();
}

/** Bakım hangarı: çelik çerçeve, kemer çatı, sürgülü dev kapı (açık). */
export function buyukHangar(S, { x, z, aci = 0, y, g = 28, d = 22, h = 8, renk = 0x9fb0b4, tabela = 'BAKIM HANGARI', yazi = {}, ic = null, mal = 'boyaSac', nervur = false }) {
  const b = new Yapi(S, { x, z, aci, g, d, y, ad: 'hangar', gorus: 70, cukur: 0 }), K = b.d, I = b.i, k = 0.3, tp = 3.2, ny = (t) => h + Math.sin(PI * t) * tp;
  b.temel({ tur: 'beton', renk: 0x8f8c82, zemin: 'beton', zeminRenk: 0x9c9a90, tavan: h + tp, tasma: 0.2 });
  const kap = g * 0.72; b.duvar({ x: 0, z: d / 2 - k / 2, uzun: g, h, k, tur: mal, dis: renk, ic: 0xc9ccc4, icTur: mal, ac: [{ tur: 'bos', m: 0, g: kap, ust: h - 1.0 }] });
  b.duvar({ x: 0, z: -d / 2 + k / 2, yon: PI, uzun: g, h, k, tur: mal, dis: renk, ic: 0xc9ccc4, icTur: mal, ac: [{ tur: 'kapi', m: g / 2 - 7.95, g: 1.1, ust: 2.2, kanat: 'demir', renk: 0x55605a }] });
  for (const s of [-1, 1]) { b.duvar({ x: s * (g / 2 - k / 2), z: 0, yon: s * PI / 2, uzun: d - 2 * k, h, k, tur: mal, dis: renk, ic: 0xc9ccc4, icTur: mal, ac: [-0.3, 0, 0.3].map((q) => ({ tur: 'pencere', m: q * d, g: 3, alt: 4.6, ust: 6.4, isikli: true })) }); /* açık kapı kanatları */ for (let i = 0; i < 2; i++) K.kutu(g * 0.15, h - 1.1, 0.12, s * (g / 2 - g * 0.075 + i * 0.4 * s), (h - 1.1) / 2 + 0.05, d / 2 + 0.2 + i * 0.16, mal, 0x7d8d90); }
  /* yeni sac: dik nervürler, etek ve saçak kuşağı (paslı sacın yerine) */
  if (nervur) { const n = (u, z, yon, bos) => { K.it(0, 0, 0, yon); for (let q = -u / 2 + 0.5; q < u / 2; q += 0.9) { if (Math.abs(q) < bos) { K.kutu(0.09, 1.0, 0.05, q, h - 0.5, z + 0.02, 'saten', renk); continue; } K.kutu(0.09, h, 0.05, q, h / 2, z + 0.02, 'saten', renk); } for (const [yy, hh, c] of [[0.35, 0.7, nervur], [h - 0.12, 0.24, nervur]]) { if (yy < 1 && bos) for (const s of [-1, 1]) K.kutu((u / 2 - bos), hh, 0.08, s * (u / 2 + bos) / 2, yy, z + 0.03, 'saten', c); else K.kutu(u, hh, 0.08, 0, yy, z + 0.03, 'saten', c); } K.cek(); }; n(g, d / 2, 0, g * 0.36); n(g, d / 2, PI, 0); n(d, g / 2, PI / 2, 0); n(d, g / 2, -PI / 2, 0); }
  const N = 10, C = []; for (let i = 0; i <= N; i++) C.push([(i / N - 0.5) * (g + 0.8), ny(i / N) - (i % N ? 0 : 0.1)]); const T = C.map(([a, c]) => [a, c - 0.16]).reverse(); K.profil([...C, ...T], d + 0.9, 0, 0.1, 0, mal, 0x74838a);
  for (const s of [-1, 1]) K.profil([[-g / 2, h - 0.05], ...C.map(([a, c]) => [a * 0.985, c - 0.05]), [g / 2, h - 0.05]], 0.2, 0, 0, s * (d / 2 - 0.15), mal, renk);
  for (let q = -d / 2 + 2; q < d / 2; q += 4) { for (let i = 0; i < N; i++) { const A = [C[i][0] * 0.97, C[i][1] - 0.3, q], B = [C[i + 1][0] * 0.97, C[i + 1][1] - 0.3, q], a2 = [A[0], Math.max(h - 0.6, A[1] - 0.8), q], b2 = [B[0], Math.max(h - 0.6, B[1] - 0.8), q]; K.cubuk(A, B, 0.07, 'metal', 0x6c7274, { s: 5 }); K.cubuk(a2, b2, 0.05, 'metal', 0x6c7274, { s: 5 }); K.cubuk(A, b2, 0.035, 'metal', 0x6c7274, { s: 4 }); } for (const s of [-1, 1]) K.kutu(0.24, h, 0.24, s * (g / 2 - 0.45), h / 2, q, 'metal', 0x6c7274); }
  b.carp(0, h + 0.4, 0, g, 0.4, d, { tavan: true }); for (const px of [-g / 4, g / 4]) for (const pz of [-d / 4, d / 4]) { I.torna([[0.32, 0], [0.12, 0.3], [0.05, 0.4]], px, h - 1.1, pz, 'metal', 0x59605a, { s: 14 }); I.silindir(0.26, 0.26, 0.02, px, h - 1.1, pz, 'isik', 0xfff0cf, { s: 14 }); } b.isik(0, h - 1.4, 0, { guc: 30, menzil: 26 });
  K.it(0, 0, d / 2, 0); b.tabela(K, 0, h - 0.45, 0.02, Math.min(14, g * 0.5), 0.8, tabela, { zemin: '#33414a', yazi: '#f2efe2', kenar: '#c9b86a', ...yazi }); K.cek();
  /* takım dolapları, tezgâh, krikolar */
  for (let i = 0; i < 5; i++) { I.kutu(1.1, 1.9, 0.5, -g / 2 + 1.4 + i * 1.2, 0.95, -d / 2 + 0.6, 'saten', i % 2 ? 0xa3342b : 0x4a5a63); I.kutu(1.0, 0.02, 0.02, -g / 2 + 1.4 + i * 1.2, 1.2, -d / 2 + 0.87, 'metal', 0xb9b9b2); } b.carp(-g / 2 + 3.8, 0.95, -d / 2 + 0.6, 6, 1.9, 0.5);
  I.kutu(5, 0.08, 0.9, g / 2 - 4.4, 0.9, -d / 2 + 0.8, 'tahta', 0x9a7a4c); for (const s of [-2.3, 0, 2.3]) I.kutu(0.1, 0.9, 0.8, g / 2 - 4.4 + s, 0.45, -d / 2 + 0.8, 'metal', 0x55564f); for (let i = 0; i < 9; i++) I.kutu(0.3, 0.12 + (i % 3) * 0.08, 0.22, g / 2 - 6.4 + i * 0.5, 1.02, -d / 2 + 0.8, 'saten', [0xa3342b, 0x3a4a3a, 0xc9982c][i % 3]); b.carp(g / 2 - 4.4, 0.45, -d / 2 + 0.8, 5, 0.9, 0.9);
  ic?.(b); return b.bitir();
}

/** Uçuş kontrol kulesi: merdivenle çıkılır, tepede camlı kabin. */
export function kuleKur(S, { x, z, aci = 0, y, kat = 4, renk = 0xe2dccb, serit = 0xb5342b, tabela = 'KULE', ic = null }) {
  const g = 7.6, h = 3.3, KAL = 0.24, H = h + KAL, b = new Yapi(S, { x, z, aci, g, d: g, y, ad: 'kule', gorus: 60, cukur: 0 }), K = b.d, k = 0.3, D = { dis: renk, ic: 0xdcd8c8, k };
  b.temel({ tur: 'beton', renk: 0x8f8c82, zemin: 'karo', zeminRenk: 0xb3aa98, tavan: h }); const X = g / 2 - k, mer = (q) => q % 2 ? { x: X - 0.65, z: X - 0.75, yon: PI } : { x: -X + 0.65, z: -X + 0.75, yon: 0 };
  let delik = null;
  for (let q = 0; q < kat; q++) {
    const yy = q * H; if (q) b.doseme(yy, { delik, zemin: 'karo', renk: 0xa39b8a, g: g + 0.02, d: g + 0.02 });
    b.kat(yy, h, { on: q ? [{ tur: 'pencere', m: 0, g: 1.6, alt: 1.1, ust: 2.3, isikli: true }] : [{ tur: 'kapi', m: 0, g: 1.3, ust: 2.4, kanat: 'demir', renk: 0x4a5a63, kasaRenk: 0x3a4248, sacak: 'beton', lamba: true }], arka: q ? [{ tur: 'pencere', m: 0, g: 1.2, alt: 1.1, ust: 2.3, isikli: true }] : [], sag: [], sol: [] }, D);
    const m = mer(q), dl = b.merdiven({ ...m, g: 1.15, h: H, y: yy, tur: 'beton', renk: 0xa8a192, korkuluk: q % 2 ? 1 : 1 }); delik = dl; K.kutu(g + 0.1, 0.4, g + 0.1, 0, yy + h - 0.1, 0, 'siva', q % 2 ? serit : 0xf0ece0, { atla: 'ust,alt' }); b.i.kutu(1.0, 0.06, 0.2, 0, yy + h - 0.05, 0, 'isik', 0xfff2da);
  }
  /* kabin: dışa taşan döşeme, eğik camlar */
  const Y = kat * H, G = g + 2.4; b.doseme(Y, { delik, g: G, d: G, zemin: 'karo', renk: 0x6d6a64 }); K.kutu(G + 0.3, 0.5, G + 0.3, 0, Y - 0.32, 0, 'siva', 0xf0ece0, { atla: 'ust' });
  const kg = g + 0.6, kh = 2.7; for (let i = 0; i < 4; i++) { K.it(0, Y, 0, i * PI / 2); K.kutu(kg, 0.8, 0.14, 0, 0.4, kg / 2 - 0.07, 'siva', serit); b.carp(0, 0.4, kg / 2 - 0.07, kg, 0.8, 0.14, null, K); K.kutu(kg - 0.1, kh - 0.9, 0.03, 0, 0.8 + (kh - 0.9) / 2, kg / 2 + 0.08, 'cam', 0x7fa8a8, { rx: 0.14, alfa: 0.26 }); b.carp(0, 1.7, kg / 2, kg, 1.8, 0.14, { cam: true }, K); for (let q = 0; q <= 4; q++) K.kutu(0.09, kh - 0.7, 0.09, -kg / 2 + q * kg / 4, 0.7 + (kh - 0.8) / 2, kg / 2 + 0.08, 'metal', 0x3a4044, { rx: 0.14 }); K.cek(); }
  K.kutu(kg + 1.0, 0.3, kg + 1.0, 0, Y + kh + 0.1, 0, 'beton', 0xcfcabb); b.carp(0, Y + kh + 0.1, 0, kg + 1, 0.3, kg + 1, { tavan: true }); b.korkuluk([[-G / 2, -G / 2], [G / 2, -G / 2], [G / 2, G / 2], [-G / 2, G / 2], [-G / 2, -G / 2]], Y, { h: 1.0, ara: 0.4 });
  /* konsollar */
  const I = b.i; for (const [cx, cz, ry] of [[0, kg / 2 - 0.75, 0], [kg / 2 - 0.75, -1.2, PI / 2]]) { I.it(cx, Y, cz, ry); I.kutu(3.4, 0.76, 0.6, 0, 0.38, 0, 'saten', 0x4a5258); I.kutu(3.4, 0.05, 0.75, 0, 0.78, -0.05, 'saten', 0x2f3438); for (let i = 0; i < 4; i++) { I.kutu(0.7, 0.46, 0.06, -1.25 + i * 0.84, 1.08, 0.12, 'saten', 0x1c1f21, { rx: 0.2 }); I.kutu(0.62, 0.38, 0.01, -1.25 + i * 0.84, 1.08, 0.082, 'isik', [0x2f8a4a, 0x2f6a8a, 0x2f8a4a, 0x9a7a2a][i], { rx: 0.2 }); for (let q = 0; q < 5; q++) I.kutu(0.05, 0.02, 0.05, -1.45 + i * 0.84 + q * 0.09, 0.815, -0.22, 'isik', [0xff5a3a, 0x5aff7a, 0xffd24a][(i + q) % 3]); } b.carp(0, 0.5, 0, 3.4, 1, 0.6, { esya: true }, I); I.cek(); }
  b.isik(0, Y + kh - 0.3, 0, { guc: 6, menzil: 9, renk: 0xd9ecff }); b.antenDirek(1.6, 1.6, 0.01);
  K.cubuk([1.5, Y + kh + 0.2, 1.5], [1.5, Y + kh + 6, 1.5], 0.06, 'metal', 0xc9c9c2, { r2: 0.03 }); K.kure(0.16, 1.5, Y + kh + 6.1, 1.5, 'isik', 0xff3a2a); K.kure(0.5, -1.6, Y + kh + 0.7, -1.2, 'siva', 0xf2f0e6);
  K.it(0, 0, g / 2, 0); b.tabela(K, 0, 3.0, 0.02, 2.6, 0.4, tabela, { zemin: '#33414a', yazi: '#f2efe2', kenar: '#c9b86a' }); K.cek();
  ic?.(b, Y); b.kabinY = Y; return b.bitir();
}

/** Dönen radar: {nesne, guncelle(dt)} */
export function radarKur(S, { x, z, y, h = 7, renk = 0xb5342b }) {
  donatim(S, x, z, (b, K) => { K.kutu(3, 0.5, 3, 0, 0.1, 0, 'beton', 0xa9a294); for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([s * 1.2, 0.3, q * 1.2], [s * 0.5, h, q * 0.5], 0.07, 'metal', 0xc9c9c2); for (let i = 0; i < 5; i++) for (let q = 0; q < 4; q++) { const a = 1.2 - i * 0.14, a2 = 1.2 - (i + 1) * 0.14, y0 = 0.3 + i * h / 5, y1 = 0.3 + (i + 1) * h / 5.2, c = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; const A = c[q], B = c[(q + 1) % 4]; K.cubuk([A[0] * a, y0, A[1] * a], [B[0] * a2, y1, B[1] * a2], 0.03, 'metal', i % 2 ? renk : 0xf0ece0, { s: 4 }); } K.kutu(1.6, 0.2, 1.6, 0, h, 0, 'metal', 0x6d736f); b.carp(0, 1.5, 0, 2.6, 3, 2.6); }, { y, ad: 'radar' });
  const g = new THREE.Group(), K = new Kurucu(), M = { m: radarMal() }; K.silindir(0.2, 0.28, 0.7, 0, 0.35, 0, 'm', 0x6d736f); for (let i = -7; i <= 7; i++) { const t = i / 7; K.cubuk([t * 2.4, 0.5, 0.25 + t * t * -0.5], [t * 2.4, 1.7, 0.05 + t * t * -0.5], 0.025, 'm', renk, { s: 4 }); } for (let q = 0; q < 6; q++) { const P = []; for (let i = -4; i <= 4; i++) { const t = i / 4; P.push([t * 2.45, 0.5 + q * 0.24, 0.25 - q * 0.04 - t * t * 0.5]); } K.boru(P, 0.028, 'm', q % 2 ? 0xf0ece0 : renk, { s: 4, n: 10 }); } K.cubuk([0, 0.7, 0.2], [0, 1.1, 1.4], 0.04, 'm', 0x6d736f); K.kutu(0.3, 0.2, 0.2, 0, 1.12, 1.4, 'm', 0x2f3432);
  K.bitir(g, M, { ad: 'radar', golge: false }); g.position.set(x, y + h + 0.1, z); S.nesne.add(g); return { nesne: g, guncelle(dt) { g.rotation.y += dt * 0.9; } };
}
let RM = null; const radarMal = () => (RM ??= kurucuMalzeme(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.3 })));

/** Rüzgâr tulumu. */
export function tulumKur(S, { x, z, y }) {
  donatim(S, x, z, (b, K) => { K.cubuk([0, 0, 0], [0, 6, 0], 0.07, 'metal', 0xe6e2d4, { r2: 0.045 }); K.silindir(3, 3, 0.02, 0, 0.03, 0, 'saten', 0xe9e6da, { s: 24 }); K.silindir(2.6, 2.6, 0.02, 0, 0.035, 0, 'asfalt', 0x605e58, { s: 24 }); b.carp(0, 2, 0, 0.3, 4, 0.3); }, { y, ad: 'tulum' });
  const g = new THREE.Group(), K = new Kurucu(), M = { m: radarMal() }; for (let i = 0; i < 5; i++) K.silindir(0.42 - i * 0.05, 0.37 - i * 0.05, 0.62, 0.35 + i * 0.6, -0.02 * i * i, 0, 'm', i % 2 ? 0xf4f0e4 : 0xe0601f, { rz: PI / 2, s: 14, acik: true }); K.simit(0.43, 0.02, 0.04, 0, 0, 'm', 0x55564f, { ry: PI / 2 });
  K.bitir(g, { m: Object.assign(radarMal().clone(), { side: THREE.DoubleSide }) }, { ad: 'tulum', golge: false }); g.position.set(x, y + 5.8, z); S.nesne.add(g); let t = Math.random() * 9;
  return { nesne: g, guncelle(dt, guc = 0.6) { t += dt; g.rotation.y = 0.4 + Math.sin(t * 0.3) * 0.3; g.rotation.z = -0.75 * (1 - Math.min(1, guc)) + Math.sin(t * 5) * 0.05; g.scale.y = 1 + Math.sin(t * 9) * 0.06; } };
}

/** Uçaksavar mevzii: kum torbalı çukur, ikiz namlu. */
export function ucaksavarKur(S, { x, z, y = null, renk = 0x59633f }) {
  let yy = 0; donatim(S, x, z, (b, K) => { yy = b.y0; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; if (i === 7) continue; for (let q = 0; q < 4; q++) K.kure(1, Math.cos(a + (q % 2) * 0.2) * 2.7, 0.1 + q * 0.2, Math.sin(a + (q % 2) * 0.2) * 2.7, 'kumas', 0xa8946c, { o: [0.62, 0.13, 0.24], ry: -a - PI / 2, s: 8 }); if (i % 2 === 0) b.carp(Math.cos(a) * 2.7, 0.42, Math.sin(a) * 2.7, 1.1, 0.84, 0.7); } K.silindir(0.9, 1.1, 0.3, 0, 0.12, 0, 'metal', 0x3f4635, { s: 16 }); b.carp(0, 0.7, 0, 1.3, 1.4, 1.3); for (let i = 0; i < 3; i++) K.kutu(0.7, 0.3, 0.4, -1.6, 0.17 + (i > 1 ? 0.31 : 0), -0.5 + (i % 2) * 0.5, 'saten', 0x4b5236); }, { y, ad: 'ucaksavar' });
  S.siperler?.push({ konum: new THREE.Vector3(x, yy, z + 3.2), yuksek: 0.9 });
  const don = new THREE.Group(), egim = new THREE.Group(), K = new Kurucu(), N = new Kurucu(), M = { m: radarMal() };
  K.silindir(0.5, 0.6, 0.35, 0, 0.35, 0, 'm', renk, { s: 16 }); for (const s of [-1, 1]) K.kutu(0.1, 0.8, 0.6, s * 0.45, 0.85, 0, 'm', renk); K.kutu(0.5, 0.08, 0.4, 0, 0.75, 0.75, 'm', 0x2f3432); K.kutu(0.5, 0.5, 0.06, 0, 1.0, 0.95, 'm', 0x2f3432, { rx: 0.15 }); for (const s of [-1, 1]) K.kutu(0.7, 0.9, 0.05, s * 0.75, 1.2, -0.35, 'm', renk, { ry: s * 0.3 });
  for (const s of [-1, 1]) { N.kutu(0.2, 0.24, 1.0, s * 0.24, 0, 0.1, 'm', 0x3a3f35); N.silindir(0.035, 0.045, 2.6, s * 0.24, 0, -1.6, 'm', 0x23261f, { rx: PI / 2, s: 10 }); N.silindir(0.07, 0.05, 0.3, s * 0.24, 0, -2.9, 'm', 0x1c1e1a, { rx: PI / 2, s: 10 }); N.kutu(0.16, 0.36, 0.34, s * 0.44, 0.1, 0.1, 'm', 0x4b5236); }
  K.bitir(don, M, { ad: 'usavar' }); N.bitir(egim, M, { ad: 'usnamlu' }); egim.position.y = 1.15; don.add(egim); don.position.set(x, yy + 0.1, z); S.nesne.add(don); return { don, egim, konum: new THREE.Vector3(x, yy + 1.4, z), can: 260, canli: true };
}
export { YON };

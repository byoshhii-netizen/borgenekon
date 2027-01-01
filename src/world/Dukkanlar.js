/* ============================================================
   Dukkanlar.js — KASABA ESNAFI

   Vitrini, tentesi, tabelası, içi dolu dükkânlar. Her dükkânın
   bir esnaf noktası (tezgâh arkası) ve bir alışveriş noktası
   vardır: F ile esnafla konuşup alışveriş yapılır.
   ============================================================ */

import * as THREE from 'three';
import { Yapi, YON } from './Mimar.js';
import * as E from './Esya.js';
import { urunKoy, rafDoldur, sebzeKasasi } from './Urunler.js';
import { yerlestir } from '../core/Kurucu.js';
import { atlasCiz } from './YapiMalzeme.js';
import { kitaplar } from './Evler.js';

const PI = Math.PI, k0 = 0.26;

/** Dükkân kabuğu. dk: kapı merkezi (sağ/sol), ic(b, kutu ölçüleri) */
export function dukkanKur(S, t, ic) {
  const { g, d, kat = 1, ay = 1, no = 0 } = t, h = t.h ?? 3.5, b = new Yapi(S, { x: t.x, z: t.z, aci: t.aci ?? 0, g, d, ad: t.tur, gorus: 28, y: t.y ?? null }), K = b.d;
  const dis = t.renk ?? 0xd8c7a4, dog = t.dograma ?? 0x3f4a44, D = { dis, ic: t.icRenk ?? 0xeae3d2, k: k0 }, dg = t.kapiG ?? 1.15, dk = ay * (g / 2 - 0.55 - dg / 2) * (t.ortaKapi ? 0 : 1);
  b.temel({ tur: 'beton', renk: 0x948d80, zemin: t.zemin ?? 'karo', zeminRenk: t.zeminRenk ?? 0xcfc6b2, tavan: h });
  const kapi = { tur: 'kapi', m: dk, g: dg, ust: 2.55, tepe: 0.32, kanat: 'camli', renk: dog, kasaRenk: dog, acik: !!t.acikKapi, otomatik: !!t.otomatik, surgu: !!t.otomatik, cift: dg > 1.7 };
  const ac = [kapi], bosluk = (a, c) => { if (c - a > 0.9) ac.push({ tur: 'vitrin', m: (a + c) / 2, g: c - a, alt: t.vitrinAlt ?? 0.55, ust: 2.55, cerceve: dog }); };
  if (t.acikCephe) ac.push({ tur: 'bos', m: -ay * (dg / 2 + 0.3), g: g - dg - 1.9, alt: 0, ust: 2.6, kasa: dog }); else { bosluk(-g / 2 + 0.5, dk - dg / 2 - 0.28); bosluk(dk + dg / 2 + 0.28, g / 2 - 0.5); }
  b.duvar({ ...D, x: 0, z: d / 2 - k0 / 2, yon: 0, uzun: g, h, ac, etek: { h: 0.5, tur: t.etekTur ?? 'fayans', renk: t.etekRenk ?? 0x7a8c84 } });
  const pen = (m, w = 1.1, ek = {}) => ({ tur: 'pencere', m, g: w, alt: 1.5, ust: 2.4, parmaklik: true, isikli: true, ...ek });
  b.duvar({ ...D, x: 0, z: -d / 2 + k0 / 2, yon: PI, uzun: g, h, ac: [pen(g * 0.25, 0.9)] });
  for (const s of [-1, 1]) b.duvar({ ...D, x: s * (g / 2 - k0 / 2), z: 0, yon: s * PI / 2, uzun: d - 2 * k0, h });
  b.basamak(0, d / 2 + 0.02, 0, g - 0.1, { sahanlik: 0.5, tur: 'mermer', renk: 0xb9b2a4 });
  ic?.(b, { g: g / 2 - k0, d: d / 2 - k0, h, dk, ay });
  /* üst katlar: perdeli, kepenkli konut */
  let y = h; const H = 2.9;
  for (let q = 1; q < kat; q++) {
    b.doseme(y + 0.24, { g: g + 0.02, d: d + 0.02, zemin: 'ahsap' }); K.kutu(g + 0.12, 0.16, 0.06, 0, y + 0.12, d / 2 + 0.03, 'siva', 0xefe6d2); y += 0.24;
    const P = (m, w = 1.15) => ({ tur: 'pencere', m, g: w, alt: 0.9, ust: 2.15, kepenk: t.kepenk ?? null, perde: [0xb5683c, 0x5a7a6a, 0x8f3a34][no % 3], isikli: (Math.round(m * 7) + no) % 3 !== 0 });
    const bal = q === 1 && t.balkon !== false && g > 7; b.duvar({ ...D, x: 0, z: d / 2 - k0 / 2, y, yon: 0, uzun: g, h: H, ac: bal ? [{ tur: 'pencere', m: 0, g: 1.0, alt: 0.06, ust: 2.15, kanatSay: 1, isikli: no % 2 === 0, perde: 0xd9cdb4 }, P(-g * 0.32), P(g * 0.32)] : [P(-g * 0.28), P(g * 0.28)] });
    b.duvar({ ...D, x: 0, z: -d / 2 + k0 / 2, y, yon: PI, uzun: g, h: H, ac: [P(-g * 0.25), P(g * 0.25)] }); for (const s of [-1, 1]) b.duvar({ ...D, x: s * (g / 2 - k0 / 2), z: 0, y, yon: s * PI / 2, uzun: d - 2 * k0, h: H, ac: [P(0)] });
    if (bal) { const bg = Math.min(3.2, g * 0.45); K.kutu(bg, 0.16, 1.1, 0, y - 0.1, d / 2 + 0.55, 'beton', 0xbdb5a5); b.korkuluk([[-bg / 2 + 0.04, d / 2 + 0.03], [-bg / 2 + 0.04, d / 2 + 1.05], [bg / 2 - 0.04, d / 2 + 1.05], [bg / 2 - 0.04, d / 2 + 0.03]], y - 0.02, { eng: false }); E.saksi(b, bg / 2 - 0.3, d / 2 + 0.78, { K, y: y - 0.02, h: 0.24, boy: 0.4 }); }
    y += H;
  }
  if (t.cati === 'duz' || kat > 2) { b.duzCati(y, { renk: dis }); b.suDeposu(-g * 0.25, -d * 0.2); if (no % 2) b.gunesEnerjisi(g * 0.2, -d * 0.15, PI); b.canakAnten(g * 0.35, d * 0.25); }
  else { b.kirmaCati(y, { renk: [0xa9654c, 0x9f5c46, 0xb07355][no % 3], sacak: 0.38 }); b.baca(ay * g * 0.22, -d * 0.15, { h: 0.85 }); }
  b.inis(-g / 2 - 0.05, d / 2 - 0.18, y, -1);
  /* cephe */
  K.it(0, 0, d / 2, 0); const th = 0.62; b.tabela(K, 0, h - 0.4, 0.02, Math.min(g - 0.5, 7.5), th, t.tabela, { alt: t.altYazi ?? '', boy: 112, zemin: t.tabelaRenk ?? '#23302a', yazi: t.tabelaYazi ?? '#f3e6c0', kenar: t.tabelaKenar ?? '#c9a24a' });
  if (t.tente !== null) b.tente(K, 0, h - 0.82, 0.03, g - 0.5, { derin: 1.25, dus: 0.38, renk: t.tente ?? 0xa83a30, renk2: t.tente2 ?? 0xe9dfc8 });
  K.cek(); K.it(ay * -g / 2, 0, 0, -ay * PI / 2); if (no % 2 === 0) b.klima(K, 0.6, 2.5, 0); b.sayac(K, -d * 0.3, 0); K.cek();
  /* "AÇIK" levhası */
  K.yaprak(0.34, 0.16, dk + ay * 0.0, 1.62, d / 2 - k0 / 2 + 0.04, 'atlas', 0xffffff, { uv: atlasCiz('acik' + (t.acikYazi ?? ''), 96, 44, (c, w, hh) => { c.fillStyle = '#f4efe0'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#1f7a3a'; c.lineWidth = 4; c.strokeRect(3, 3, w - 6, hh - 6); c.fillStyle = '#1f7a3a'; c.font = `900 ${t.acikYazi?.length > 5 ? 17 : 25}px Arial`; c.textAlign = 'center'; c.fillText(t.acikYazi ?? 'AÇIK', w / 2, 30); }) });
  t.ek?.(b, K); b.bitir();
  return { b, dk };
}
/** Tezgâh arkası esnaf noktası + alışveriş noktası */
const esnaf = (b, x, z, yaw, mx, mz, r = 2.6) => { const dukkan = /KIRAATHANE/.test(b.cayAd ?? '') ? 'kiraathane' : b.ad; b.sahip.esnafYerleri.push({ konum: b.dunya(x, 0, z), yaw: yaw + b.aci, dukkan }); b.etkilesim('dukkan', mx, 0, mz, r, 'ALIŞVERİŞ YAP', { dukkan }); };

/* ---------------- iç düzenler ---------------- */
export const IC = {
  market(b, { g, d, h, ay }) {
    const X = (v) => v * ay, R1 = [['cay', 'kahve', 'seker', 'biskuvi'], ['makarna', 'pirinc', 'bulgur', 'mercimek'], ['un', 'yag', 'zeytinyagi', 'salca'], ['cips', 'kraker', 'cikolata', 'lokum']], R2 = [['deterjan', 'bulasik', 'sabun', 'sampuan'], ['kagit', 'kolonya', 'dismacunu'], ['salca', 'bezelye', 'ton', 'tursu'], ['bal', 'recel', 'zeytin', 'lokum']], R3 = [['biskuvi', 'cikolata', 'kraker'], ['cips', 'gazoz', 'kola'], ['su', 'meyvesuyu', 'gazoz'], ['cay', 'kahve', 'seker']];
    E.gondol(b, X(-g + 2.0), -0.3, PI / 2, R1, { g: 4.4, serit: 0xb5342b }); E.gondol(b, X(-g + 4.4), -0.3, PI / 2, R2, { g: 4.4, serit: 0x2a5c9a }); E.gondol(b, X(-g + 6.8), -0.3, PI / 2, R3, { g: 4.4, serit: 0x2f7a43 });
    E.gondol(b, X(-g + 0.24), 0.4, X(PI / 2), R2, { g: 5.2, tek: true, h: 2.0 });
    for (let i = 0; i < 4; i++) E.sogutucu(b, X(-g + 1.4 + i * 1.3), -d + 0.34, 0, [['sut', 'ayran', 'yogurt'], ['peynir', 'yogurt', 'sut'], ['su', 'gazoz', 'kola'], ['meyvesuyu', 'kola', 'su']], { g: 1.26 });
    E.teshir(b, X(g - 2.3), -d + 0.95, 0, 2.6, (K, y0, y1) => { for (let i = 0; i < 6; i++) { K.kutu(0.3, 0.05, 0.36, -1.05 + i * 0.42, y0 + 0.03, 0, 'saten', 0xf4f4f0); K.kure(1, -1.05 + i * 0.42, y0 + 0.08, 0, 'saten', [0xf4efdc, 0xe8c86a, 0x8a2f28, 0xf0e6c4, 0x2a2a26, 0xb5442f][i], { o: [0.13, 0.06, 0.15], s: 9 }); } for (let i = 0; i < 4; i++) K.silindir(0.12, 0.12, 0.09, -0.9 + i * 0.6, y1 + 0.05, -0.12, 'saten', i % 2 ? 0xe9c65c : 0xf5efda, { s: 16 }); });
    /* kasa bankosu */
    E.tezgah(b, X(g - 2.0), d - 2.7, X(-PI / 2), 1.9, { renk: 0xc7cbc4, mal: 'saten', uste: (K, y) => { E.yazarkasa(K, -0.45, y, 0, 0); E.terazi(K, 0.62, y, -0.05); for (let i = 0; i < 5; i++) urunKoy(K, ['cikolata', 'kraker', 'pil', 'cikolata', 'biskuvi'][i], -0.1 + i * 0.11, y, 0.2, 0); } }); E.sandalye(b, X(g - 1.2), d - 2.7, X(-PI / 2));
    const K = b.i; for (let i = 0; i < 5; i++) { K.torna([[0.13, 0], [0.18, 0.2], [0.185, 0.2]], X(g - 3.4), 0.02 + i * 0.05, d - 0.7, 'saten', 0xc9322a, { s: 14 }); } b.carp(X(g - 3.4), 0.2, d - 0.7, 0.4, 0.4, 0.4);
    for (let i = 0; i < 3; i++) { const c = ['domates', 'patates', 'elma'][i]; E.bank(b, X(-g + 1.3 + i * 0.95), d - 0.75, 0, { g: 0.9 }); sebzeKasasi(K, c, X(-g + 1.3 + i * 0.95), 0.46, d - 0.75, { g: 0.8, d: 0.5, rx: 0.16, fiyat: ['24', '16', '30'][i] }); }
    for (const x of [-3.4, 0.4, 4.0]) E.lamba(b, X(x), h, 0.4, { floresan: true, guc: 8, menzil: 11, ry: PI / 2 });
    esnaf(b, X(g - 1.25), d - 2.4, X(-PI / 2), X(g - 3.0), d - 2.6);
  },
  bakkal(b, { g, d, h, ay }) {
    const X = (v) => v * ay, L = [['cay', 'kahve', 'seker'], ['makarna', 'pirinc', 'bulgur'], ['salca', 'ton', 'bezelye', 'tursu'], ['biskuvi', 'kraker', 'lokum'], ['sabun', 'kolonya', 'pil']];
    for (let i = 0; i < 3; i++) E.raf(b, X(-g + 1.0 + i * 1.75), -d + 0.2, 0, { g: 1.7, h: 2.4, d: 0.38, n: 5, icerik: (K, y, k, gg) => rafDoldur(K, -gg / 2, gg / 2, y, 0.17, L[(i + k) % 5], { sira: 2 }) });
    for (let i = 0; i < 2; i++) E.raf(b, X(-g + 0.2), -d + 1.7 + i * 1.6, X(PI / 2), { g: 1.55, h: 2.1, d: 0.36, n: 4, icerik: (K, y, k, gg) => rafDoldur(K, -gg / 2, gg / 2, y, 0.16, L[(i * 2 + k + 1) % 5], { sira: 2 }) });
    E.tezgah(b, X(-0.2), -d + 1.75, 0, g * 1.15, { uste: (K, y) => { E.terazi(K, -g * 0.42, y, 0); E.yazarkasa(K, g * 0.36, y, 0); K.torna([[0.001, 0], [0.1, 0], [0.11, 0.2], [0.07, 0.24], [0.07, 0.27], [0.001, 0.28]], 0.15, y, 0, 'cam', 0xe8eef0, { s: 14 }); for (let i = 0; i < 8; i++) K.kure(0.03, 0.15 + Math.sin(i * 2) * 0.05, y + 0.04 + i * 0.018, Math.cos(i * 2) * 0.05, 'saten', [0xd8323a, 0xf0c62a, 0x3a9a5a, 0xe07a2a][i % 4], { s: 6 }); for (let i = 0; i < 3; i++) E.ekmek(K, -0.5 + i * 0.05, y + (i > 1 ? 0.08 : 0), 0.08 - i * 0.12, 0.2, 0.9); } });
    E.sogutucu(b, X(g - 0.36), -d + 0.8, X(-PI / 2), [['su', 'gazoz'], ['ayran', 'sut'], ['kola', 'gazoz'], ['meyvesuyu', 'su']], { g: 1.1 }); for (const [i, c] of [[0, 0xd8c8a0], [1, 0xc2ab7e], [2, 0xb89a6a]]) E.cuval(b, X(g - 0.6 - (i % 2) * 0.1), 0.3 + i * 0.55, PI / 2, { renk: c });
    E.lamba(b, 0, h, 0.4, { guc: 7, menzil: 10, renk: 0x3f6a4a }); E.saat(b.i, X(g - 0.004), 2.5, 1.4, X(-PI / 2)); esnaf(b, X(0.2), -d + 1.0, 0, X(0), -d + 2.7);
  },
  firin(b, { g, d, h, ay }) {
    const X = (v) => v * ay, K = b.i;
    /* taş fırın ağzı */
    K.kutu(g * 1.15, 2.9, 0.9, X(-g * 0.38), 1.45, -d + 0.45, 'tugla', 0xa86a50, { dip: 0.75 }); b.carp(X(-g * 0.38), 1.45, -d + 0.45, g * 1.15, 2.9, 0.9); K.kutu(1.7, 0.08, 1.05, X(-g * 0.38), 0.98, -d + 0.55, 'mermer', 0xa9a294); K.ekle(new THREE.CylinderGeometry(0.52, 0.52, 0.04, 20, 1, false, -PI / 2, PI), 'duz', 0x120c08, yerlestir(X(-g * 0.38), 1.03, -d + 0.905, 0, PI / 2)); K.ekle(new THREE.TorusGeometry(0.58, 0.075, 6, 18, PI), 'tugla', 0x8a5440, yerlestir(X(-g * 0.38), 1.03, -d + 0.91)); for (let i = 0; i < 6; i++) K.kure(1, X(-g * 0.38) - 0.28 + i * 0.11, 1.08 + (i % 2) * 0.05, -d + 0.94, 'isik', i % 2 ? 0xff6a1a : 0xffb03a, { o: [0.07, 0.09, 0.02], s: 6 }); b.isik(X(-g * 0.38), 1.3, -d + 1.5, { guc: 5, menzil: 6, renk: 0xff9a4a });
    K.cubuk([X(0.6), 0.02, -d + 1.05], [X(0.2), 2.4, -d + 0.95], 0.018, 'ahsap', 0xb99560); K.kutu(0.26, 0.4, 0.02, X(0.18), 2.5, -d + 0.95, 'ahsap', 0xb99560);
    E.raf(b, X(g - 0.24), -d + 1.5, X(-PI / 2), { g: 2.4, h: 2.2, d: 0.42, n: 5, icerik: (Q, y, k, gg) => { for (let i = 0; i < 6; i++) E.ekmek(Q, -gg / 2 + 0.22 + i * 0.36, y, 0.02 + (i % 2) * 0.05, PI / 2 + 0.1, 0.95); } });
    E.teshir(b, X(-g * 0.12), 0.5, 0, g * 1.3, (Q, y0, y1) => { const n = Math.floor(g * 1.2 / 0.16); for (let i = 0; i < n; i++) { const x = -g * 0.6 + i * 0.16; if (i % 5 < 3) E.simit(Q, x, y0, 0.12); else Q.kure(1, x, y0 + 0.03, 0.12, 'duz', 0xc8924a, { o: [0.06, 0.035, 0.045], s: 8 }); E.simit(Q, x, y0, -0.05); Q.kure(1, x, y1 + 0.03, -0.12, 'duz', i % 3 ? 0xd09a50 : 0x8a4a24, { o: [0.055, 0.032, 0.05], s: 8 }); } });
    E.tezgah(b, X(g - 1.3), 0.5, 0, 1.2, { uste: (Q, y) => { E.yazarkasa(Q, 0, y, 0); } }); for (let i = 0; i < 5; i++) E.cuval(b, X(-g + 0.5 + (i % 2) * 0.1), d - 0.6 - Math.floor(i / 2) * 0.55, 0, { y: (i % 2) * 0.27, renk: 0xe4dcc4 }); E.masa(b, X(-0.2), -d + 1.95, 0, { g: 2, d: 0.7, h: 0.85, renk: 0xc8a878, ust: (Q, y) => { for (let i = 0; i < 6; i++) Q.kure(1, -0.8 + i * 0.3, y + 0.05, 0, 'duz', 0xeee0bf, { o: [0.09, 0.055, 0.09], s: 8 }); Q.cubuk([0.75, y + 0.03, -0.2], [0.75, y + 0.03, 0.25], 0.025, 'ahsap', 0xb99560); } });
    E.lamba(b, 0, h, 0.8, { guc: 6, menzil: 9 }); esnaf(b, X(0), -0.55, 0, X(0), 1.6);
  },
  kasap(b, { g, d, h, ay }) {
    const X = (v) => v * ay, K = b.i; for (const [w, x, z, r] of [[g * 2, 0, -d + 0.006, 0], [d * 2, -g + 0.006, 0, PI / 2], [d * 2, g - 0.006, 0, -PI / 2]]) K.kutu(w, 1.9, 0.01, x, 0.95, z, 'fayans', 0xeef2ee, { ry: r });
    K.cubuk([-g + 0.3, 2.35, -d + 0.5], [g - 0.3, 2.35, -d + 0.5], 0.022, 'metal', 0xc3c7c4); const n = Math.floor(g * 2 / 0.55); for (let i = 0; i < n; i++) { const x = -g + 0.55 + i * 0.52; K.simit(0.035, 0.007, x, 2.31, -d + 0.5, 'metal', 0xc3c7c4, { yay: 4.4, s: 10 }); if (i % 3 === 2) for (let q = 0; q < 6; q++) K.kure(1, x + Math.sin(q) * 0.03, 2.2 - q * 0.11, -d + 0.5, 'saten', 0x8f3528, { o: [0.035, 0.065, 0.035], s: 7 }); else { K.kure(1, x, 1.78, -d + 0.5, 'saten', i % 2 ? 0xb04a40 : 0xa83e36, { o: [0.14, 0.42, 0.09], s: 10 }); K.kure(1, x + 0.05, 1.75, -d + 0.57, 'saten', 0xe9d5c4, { o: [0.05, 0.36, 0.04], s: 8 }); } }
    E.teshir(b, X(-0.3), -0.1, 0, g * 1.5, (Q, y0, y1) => { for (let i = 0; i < 7; i++) { const x = -g * 0.65 + i * g * 1.3 / 6; Q.kutu(g * 0.19, 0.03, 0.44, x, y0 + 0.02, 0, 'metal', 0xd7dad8); for (let q = 0; q < 5; q++) Q.kure(1, x - 0.1 + (q % 3) * 0.1, y0 + 0.07, -0.1 + Math.floor(q / 3) * 0.18, 'saten', [0xb0483c, 0x9c3a30, 0xc2685a, 0xd8a08a][(i + q) % 4], { o: [0.07, 0.035, 0.09], s: 7 }); if (i % 2 === 0) for (let q = 0; q < 4; q++) Q.silindir(0.022, 0.022, 0.22, x - 0.08 + q * 0.055, y1 + 0.03, -0.12, 'saten', 0x9c4030, { rx: PI / 2, s: 8 }); } });
    E.tezgah(b, X(g - 0.8), -0.1, 0, 1.0, { uste: (Q, y) => { E.terazi(Q, 0, y, 0); } }); K.silindir(0.4, 0.38, 0.75, X(-g + 0.9), 0.38, -d + 1.4, 'ahsap', 0xc39a62, { s: 18 }); K.kutu(0.26, 0.12, 0.004, X(-g + 0.9), 0.83, -d + 1.35, 'metal', 0xc3c7c4, { rz: 0.1 }); b.carp(X(-g + 0.9), 0.4, -d + 1.4, 0.8, 0.8, 0.8); E.lamba(b, 0, h, 0.2, { floresan: true, guc: 7, menzil: 9 }); esnaf(b, X(-0.2), -1.0, 0, X(-0.2), 1.0);
  },
  eczane(b, { g, d, h, ay }) {
    const X = (v) => v * ay, L = [['agrikesici', 'vitamin', 'surup'], ['sargi', 'tentur', 'krem'], ['surup', 'agrikesici', 'vitamin'], ['sampuan', 'krem', 'dismacunu', 'kolonya']];
    const N = Math.floor(g * 2 / 1.3); for (let i = 0; i < N; i++) E.raf(b, -g + 0.68 + i * ((g * 2 - 0.05) / N), -d + 0.18, 0, { g: 1.28, h: 2.3, d: 0.32, n: 6, renk: 0xf0f2ec, icerik: (K, y, k, gg) => rafDoldur(K, -gg / 2, gg / 2, y, 0.13, L[(i + k) % 4], { sira: 1, bosluk: 0.05 }) });
    E.tezgah(b, X(-0.3), -d + 1.7, 0, g * 1.3, { renk: 0xe6ece6, mal: 'saten', uste: (K, y) => { E.yazarkasa(K, g * 0.4, y, 0); for (let i = 0; i < 5; i++) urunKoy(K, ['krem', 'vitamin', 'sargi', 'agrikesici', 'surup'][i], -0.8 + i * 0.16, y, 0.14); K.torna([[0.001, 0], [0.06, 0], [0.07, 0.02], [0.02, 0.05], [0.06, 0.12], [0.065, 0.17]], -g * 0.45, y, 0, 'metal', 0xc2a24a, { s: 14 }); } });
    E.gondol(b, X(-g + 0.24), 0.9, X(PI / 2), [['sampuan', 'sabun', 'krem'], ['kolonya', 'dismacunu', 'sabun'], ['krem', 'sampuan'], ['kagit', 'sabun']], { g: 2.2, tek: true, serit: 0x2f8a5a }); E.bank(b, X(g - 0.3), 0.6, PI / 2, { g: 1.4, renk: 0xe6ece6 }); E.saksi(b, X(g - 0.4), d - 0.45, { boy: 0.7 }); E.lamba(b, 0, h, 0.3, { floresan: true, guc: 7, menzil: 9 }); esnaf(b, X(-0.2), -d + 0.95, 0, X(-0.2), -d + 2.7);
  },
  berber(b, { g, d, h, ay }) {
    const X = (v) => v * ay, K = b.i;
    for (let i = 0; i < 2; i++) { const z = -d + 1.3 + i * 1.75; K.it(X(-g + 0.02), 0, z, X(PI / 2)); K.kutu(1.4, 1.1, 0.03, 0, 1.55, 0.015, 'cila', 0x8a5a30); K.kutu(1.28, 0.98, 0.01, 0, 1.55, 0.034, 'parlak', 0xaebfc4); K.kutu(1.45, 0.05, 0.4, 0, 0.88, 0.2, 'mermer', 0xe9e6de); K.kutu(1.4, 0.3, 0.36, 0, 0.7, 0.19, 'cila', 0x8a5a30); for (const [q, u] of [[-0.5, 'kolonya'], [-0.36, 'sampuan'], [0.42, 'kolonya']]) urunKoy(K, u, q, 0.905, 0.12); K.kutu(0.2, 0.02, 0.05, 0, 0.915, 0.25, 'metal', 0xc3c7c4, { ry: 0.4 }); K.torna([[0.03, 0], [0.032, 0.09]], 0.2, 0.905, 0.2, 'parlak', 0xe6e2d4, { s: 10 }); K.cek(); b.carp(X(-g + 0.22), 0.5, z, 0.42, 1, 1.45);
      /* berber koltuğu */ const cx = X(-g + 1.35); K.it(cx, 0, z, X(-PI / 2)); K.torna([[0.001, 0], [0.28, 0], [0.28, 0.04], [0.07, 0.07], [0.06, 0.4], [0.001, 0.4]], 0, 0, 0, 'metal', 0xc3c7c4, { s: 18 }); K.kutu(0.56, 0.13, 0.54, 0, 0.48, 0, 'saten', 0x7a1f1c); K.kutu(0.54, 0.62, 0.11, 0, 0.84, -0.27, 'saten', 0x7a1f1c, { rx: -0.15 }); K.kutu(0.26, 0.16, 0.1, 0, 1.27, -0.35, 'saten', 0x7a1f1c); for (const s of [-1, 1]) K.kutu(0.07, 0.05, 0.42, s * 0.31, 0.7, 0, 'metal', 0xc3c7c4); K.kutu(0.4, 0.03, 0.24, 0, 0.2, 0.42, 'metal', 0xc3c7c4); K.cek(); b.carp(cx, 0.6, z, 0.65, 1.2, 0.75); }
    E.koltuk(b, X(g - 0.46), 0.2, X(-PI / 2), { g: 1.7, renk: 0x4a4038, kirlent: false }); E.masa(b, X(g - 1.35), 0.2, PI / 2, { g: 0.7, d: 0.45, h: 0.42, ust: (Q, y) => { Q.kutu(0.3, 0.012, 0.22, 0, y + 0.006, 0, 'saten', 0xc8b89a, { ry: 0.2 }); E.cayBardagi(Q, 0.24, y, 0.1); } }); E.lavabo(b, X(0.6), -d + 0.24, 0); E.lamba(b, 0, h, 0, { floresan: true, guc: 6.5, menzil: 8 }); E.cerceve(K, X(g - 0.004), 1.9, 0.2, X(-PI / 2), 0.8, 0.6, 1); esnaf(b, X(0.3), -d + 1.6, X(PI / 2) * 0.4, X(0.3), 0.6);
  },
  terzi(b, { g, d, h, ay }) {
    const X = (v) => v * ay, K = b.i, R = [0x7e2a24, 0x2f4a6a, 0x3f5c3a, 0xb08a3a, 0x4a3a56, 0xc9c0a4, 0x5a3a2a, 0x8a8d8a]; E.raf(b, X(-g + 1.5), -d + 0.24, 0, { g: 2.6, h: 2.3, d: 0.46, n: 5, icerik: (Q, y, k, gg) => { for (let i = 0; i < 8; i++) Q.silindir(0.075, 0.075, 0.42, -gg / 2 + 0.18 + i * 0.3, y + 0.076, 0, 'kumas', R[(i * 3 + k * 5) % 8], { rx: PI / 2, s: 12 }); } });
    E.masa(b, X(-0.4), 0.0, 0, { g: 2.2, d: 1.0, h: 0.86, ust: (Q, y) => { Q.kutu(1.2, 0.01, 0.8, -0.3, y + 0.006, 0, 'kumas', 0x3a4658); Q.kutu(0.6, 0.012, 0.4, -0.2, y + 0.014, 0.1, 'kumas', 0xc9b58a, { ry: 0.3 }); Q.kutu(0.9, 0.005, 0.045, 0.2, y + 0.02, -0.3, 'ahsap', 0xe0c070, { ry: 0.1 }); Q.kutu(0.2, 0.01, 0.03, 0.75, y + 0.01, 0.2, 'metal', 0xc3c7c4, { ry: 0.6 }); } });
    /* dikiş makinesi */ K.it(X(g - 0.9), 0, -0.6, X(-PI / 2)); K.kutu(0.95, 0.04, 0.45, 0, 0.76, 0, 'cila', 0x8a5a30); for (const s of [-1, 1]) { K.cubuk([s * 0.4, 0, -0.16], [s * 0.36, 0.75, 0], 0.016, 'metal', 0x26282a); K.cubuk([s * 0.4, 0, 0.16], [s * 0.36, 0.75, 0], 0.016, 'metal', 0x26282a); } K.simit(0.16, 0.014, 0.2, 0.3, 0.0, 'metal', 0x26282a, { ry: PI / 2, s: 18 }); K.kutu(0.42, 0.05, 0.16, 0, 0.8, 0, 'parlak', 0x18191b); K.kutu(0.09, 0.24, 0.1, 0.16, 0.92, 0, 'parlak', 0x18191b); K.kutu(0.34, 0.08, 0.08, 0, 1.03, 0, 'parlak', 0x18191b); K.kutu(0.05, 0.14, 0.05, -0.14, 0.93, 0, 'parlak', 0x18191b); K.simit(0.07, 0.012, 0.23, 0.98, 0, 'metal', 0xc2a24a, { ry: PI / 2, s: 14 }); K.cek(); b.carp(X(g - 0.9), 0.45, -0.6, 0.5, 0.9, 1.0); E.sandalye(b, X(g - 1.55), -0.6, X(PI / 2));
    /* manken + askıda ceketler */ for (const [x, z, r] of [[X(-g + 0.7), d - 0.8, 0x39475a], [X(-g + 1.5), d - 0.7, 0x7a5a3a]]) { K.torna([[0.001, 0], [0.18, 0], [0.18, 0.03], [0.02, 0.06], [0.02, 0.8]], x, 0, z, 'cila', 0x8a5a30, { s: 14 }); K.torna([[0.1, 0.8], [0.15, 0.95], [0.13, 1.1], [0.19, 1.32], [0.17, 1.42], [0.06, 1.5], [0.05, 1.58], [0.001, 1.6]], x, 0, z, 'kumas', r, { s: 16, o: [1.15, 1, 0.75] }); b.carp(x, 0.8, z, 0.4, 1.6, 0.4); } K.cubuk([X(0.4), 1.9, -d + 0.45], [X(g - 0.3), 1.9, -d + 0.45], 0.016, 'metal', 0x8a8a84); for (let i = 0; i < 6; i++) { K.kutu(0.08, 0.8, 0.42, X(0.6 + i * 0.32), 1.45, -d + 0.45, 'kumas', R[(i * 3) % 8], { daralt: 0.25 }); }
    E.lamba(b, 0, h, 0, { guc: 6.5, menzil: 9 }); esnaf(b, X(-0.3), -0.95, 0, X(-0.3), 1.2);
  },
  manav(b, { g, d, h, ay }) {
    const X = (v) => v * ay, T = ['domates', 'biber', 'patlican', 'salatalik', 'patates', 'sogan', 'havuc', 'lahana', 'elma', 'portakal', 'limon', 'seftali', 'nar', 'yesilelma', 'uzum'], F = ['24', '32', '28', '20', '16', '12', '18', '14', '30', '26', '34', '38', '36', '30', '42'], K = b.i;
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const x = -g + 0.75 + i * ((g * 2 - 1.5) / 4), q = (r * 5 + i); sebzeKasasi(K, T[q], x, 0.55 + r * 0.42, -d + 0.95 - r * 0.42, { g: Math.min(1.1, g * 0.36), d: 0.44, rx: 0.22, fiyat: F[q] }); } K.kutu(g * 2 - 0.5, 0.5, 0.9, 0, 0.25, -d + 0.75, 'tahta', 0x9a7046, { dip: 0.75 }); K.kutu(g * 2 - 0.5, 0.42, 0.4, 0, 0.72, -d + 0.45, 'tahta', 0x9a7046); b.carp(0, 0.5, -d + 0.72, g * 2 - 0.4, 1.0, 1.0);
    for (let i = 0; i < 3; i++) { E.bank(b, X(-g + 0.45), -0.5 + i * 0.95, PI / 2, { g: 0.92 }); sebzeKasasi(K, T[10 + i], X(-g + 0.45), 0.46, -0.5 + i * 0.95, { g: 0.85, d: 0.46, ry: X(PI / 2), rx: 0.12, fiyat: F[10 + i] }); } E.tezgah(b, X(g - 1.2), 0.2, 0, 1.6, { uste: (Q, y) => { E.terazi(Q, -0.35, y, 0); E.yazarkasa(Q, 0.4, y, 0); } }); E.cuval(b, X(g - 0.7), d - 0.6, 0.2, { renk: 0xb89a6a }); E.cuval(b, X(g - 0.75), d - 0.62, 0.1, { y: 0.27, renk: 0xc8b088 }); for (let i = 0; i < 4; i++) K.boru([[-0.6 + i * 0.4, 2.6, -d + 0.35], [-0.58 + i * 0.4, 2.2, -d + 0.36], [-0.6 + i * 0.4, 1.95, -d + 0.38]], 0.05, 'saten', i % 2 ? 0xe9dcc0 : 0xb03a2a, { s: 8 }); E.lamba(b, 0, h, 0.2, { guc: 7, menzil: 9, renk: 0x3f6a4a }); esnaf(b, X(g - 1.2), -0.45, 0, X(g - 1.4), 1.2);
  },
  kirtasiye(b, { g, d, h, ay }) {
    const X = (v) => v * ay; for (let i = 0; i < 3; i++) E.raf(b, X(-g + 0.85 + i * 1.5), -d + 0.18, 0, { g: 1.46, h: 2.3, d: 0.32, n: 6, icerik: (K, y, k, gg) => (k % 3 === 2 ? rafDoldur(K, -gg / 2, gg / 2, y, 0.13, ['boya', 'defter', 'kitap'], { bosluk: 0.05 }) : kitaplar(K, y, gg, k + i * 5)) });
    E.gondol(b, X(-g + 1.6), 0.5, PI / 2, [['defter', 'kitap'], ['boya', 'defter'], ['kitap', 'boya'], ['pil', 'defter']], { g: 2.0, serit: 0x2a6db0 }); E.tezgah(b, X(g - 1.1), -0.3, 0, 1.7, { renk: 0x9ab0c0, mal: 'saten', uste: (K, y) => { E.yazarkasa(K, 0.45, y, 0); for (let i = 0; i < 4; i++) { K.silindir(0.035, 0.032, 0.09, -0.6 + i * 0.12, y + 0.045, 0.05, 'saten', [0xd8423a, 0x2a6db0, 0xf0c62a, 0x3a9a5a][i], { s: 10 }); for (let q = 0; q < 5; q++) K.cubuk([-0.6 + i * 0.12, y + 0.05, 0.05], [-0.6 + i * 0.12 + Math.cos(q * 1.3) * 0.03, y + 0.17, 0.05 + Math.sin(q * 1.3) * 0.03], 0.004, 'saten', [0xf0b030, 0x2a4f9a, 0xc22a26, 0x3a8a4a, 0x222222][q], { s: 4 }); } K.kure(0.11, 0.05, y + 0.17, 0, 'saten', 0x3a7ab0, { s: 14 }); K.torna([[0.07, 0], [0.012, 0.03], [0.012, 0.07]], 0.05, y, 0, 'cila', 0x8a5a30, { s: 12 }); } });
    E.lamba(b, 0, h, 0, { floresan: true, guc: 6.5, menzil: 9 }); esnaf(b, X(g - 1.1), -0.95, 0, X(g - 1.2), 0.75);
  },
  cayevi(b, { g, d, h, ay }) {
    const X = (v) => v * ay, K = b.i, S = b.sahip;
    E.tezgah(b, X(-g * 0.35), -d + 1.35, 0, g * 1.1, { renk: 0x8a5a30, uste: (Q, y) => { E.semaver(Q, -g * 0.36, y, 0, 1.05); E.caydanlik(Q, -g * 0.36 + 0.55, y + 0.05, 0, 1.1); Q.kutu(0.44, 0.05, 0.4, -g * 0.36 + 0.55, y + 0.025, 0, 'metal', 0xc3c7c4); for (let i = 0; i < 10; i++) E.cayBardagi(Q, 0.1 + (i % 5) * 0.11, y, -0.1 + Math.floor(i / 5) * 0.13, i < 3); Q.torna([[0.001, 0], [0.17, 0.004], [0.19, 0.02]], 0.95, y, 0.02, 'metal', 0xc9ccc8, { s: 18 }); for (let i = 0; i < 3; i++) E.cayBardagi(Q, 0.88 + i * 0.08, y + 0.006, (i % 2) * 0.07); for (let i = 0; i < 5; i++) E.simit(Q, g * 0.42, y + i * 0.034, 0); } });
    E.raf(b, X(-g * 0.35), -d + 0.16, 0, { g: g * 1.0, h: 2.2, d: 0.28, n: 4, icerik: (Q, y, k, gg) => { if (k < 1) rafDoldur(Q, -gg / 2, gg / 2, y, 0.12, ['cay', 'seker', 'kahve'], { bosluk: 0.1 }); else for (let i = 0; i < gg / 0.13; i++) Q.torna([[0.02, 0], [0.0245, 0.03], [0.019, 0.05], [0.025, 0.08]], -gg / 2 + 0.08 + i * 0.13, y, 0.02, 'cam', 0xe8f0f0, { s: 8 }); } });
    const yer = [[-g * 0.55, 0.9], [g * 0.1, 0.6], [g * 0.62, 1.4], [g * 0.55, -d * 0.45]];
    yer.forEach(([mx, mz], q) => { const x = X(mx); E.masa(b, x, mz, 0, { g: 0.8, d: 0.8, h: 0.74, ortu: q % 2 ? 0x8f3a34 : null, ust: (Q, y) => { if (q % 2 === 0) { Q.kutu(0.44, 0.04, 0.46, 0, y + 0.02, 0, 'cila', 0x6b4a2c); Q.kutu(0.19, 0.01, 0.4, -0.105, y + 0.042, 0, 'saten', 0xc9a870); Q.kutu(0.19, 0.01, 0.4, 0.105, y + 0.042, 0, 'saten', 0xc9a870); for (let i = 0; i < 12; i++) Q.silindir(0.016, 0.016, 0.01, (i % 2 ? 0.105 : -0.105) + ((i % 3) - 1) * 0.05, y + 0.052, -0.17 + Math.floor(i / 2) * 0.065, 'saten', i % 4 < 2 ? 0x1d1d1c : 0xf2ead6, { s: 10 }); } else for (let i = 0; i < 9; i++) Q.kutu(0.055, 0.002, 0.08, -0.1 + (i % 4) * 0.07, y + 0.002 + i * 0.0006, -0.05 + Math.floor(i / 4) * 0.07, 'saten', i % 2 ? 0xf2ead6 : 0xb03a2e, { ry: i * 0.8 }); E.cayBardagi(Q, 0.3, y, 0.28); E.cayBardagi(Q, -0.3, y, -0.28); } });
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.05 * q, sx = x + Math.sin(a) * 0.72, sz = mz + Math.cos(a) * 0.72; E.sandalye(b, sx, sz, a + PI, { renk: 0x8a5a30, minder: 0x7a2f28 }); S.oturaklar.push({ konum: b.dunya(sx, 0.5, sz), yaw: a + PI + b.aci }); } });
    E.soba(b, X(g - 0.8), -d + 0.7, h); E.tv(b, X(g * 0.35), -d + 0.24, 0, { eng: false }); E.saat(K, X(-g + 0.004), 2.4, 0.6, X(PI / 2)); E.cerceve(K, X(-g + 0.004), 1.7, 1.4, X(PI / 2), 0.7, 0.52, 0); E.cerceve(K, X(g - 0.004), 1.8, 0.4, X(-PI / 2), 0.7, 0.52, 3); E.lamba(b, X(-g * 0.4), h, 0.4, { guc: 6, menzil: 9, renk: 0xb06a34 }); E.lamba(b, X(g * 0.45), h, 0.4, { guc: 6, menzil: 9, renk: 0xb06a34 });
    b.etkilesim('cay', X(-g * 0.3), 0, -d + 2.3, 2.6, 'ÇAY İSTE', { ad: b.cayAd ?? 'ÇAY OCAĞI' }); S.esnafYerleri.push({ konum: b.dunya(X(-g * 0.35), 0, -d + 0.72), yaw: b.aci, dukkan: 'cayevi' });
  }
};
void YON;

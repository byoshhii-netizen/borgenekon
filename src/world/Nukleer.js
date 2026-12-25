/* ============================================================
   Nukleer.js — İKİ ATOM TESİSİ

   Bizimki: kasabanın batısında, reaktör kubbesi, soğutma kulesi,
   montaj binası ve TUFAN'ın durduğu rampa.
   Karşınınki: Drenova Atom Enstitüsü; dört parça orada, dört ayrı
   odada, camekânların içinde durur.

   Buradaki her parça hayalîdir: oyunun görev eşyasıdır, hiçbir
   gerçek düzeneğin tarifi değildir.
   ============================================================ */
import * as THREE from 'three';
import { Yapi, YON, donatim, donatimBitir } from './Mimar.js';
import { levha, makamBayragi, bayrakDiregi } from './AskeriYapilar.js';
import { yolSerit, telOrgu, nizamiye, kuleDik, projektor } from './Cevre.js';
import { konsol, dolapRack } from './FuzeUssu.js';
import { TUFAN, tufanCiz, atomUV, parca } from '../entities/FuzeModel.js';
import { atlasCiz } from './YapiMalzeme.js';
import * as E from './Esya.js';
import * as A from './Araclar.js';

const PI = Math.PI, SARI = 0xd9a92e;
export const ATOM_TESISI = { x: -182, z: 160, g: 100, d: 88 };
export const VOLK_ATOM = { x: 207, z: -640 };
/** Görev parçaları: hepsi kurmaca. */
export const PARCALAR = {
  kor: { ad: 'KOR ÇEKİRDEĞİ', tanim: 'Kafes içinde, kendi ışığıyla parlayan küre. Dokunduğunda ılık, uzun taşıyınca diş gıcırdatıyor.' },
  halka: { ad: 'AYNA HALKASI', tanim: 'Parlatılmış iç içe iki halka. Üstünde Volkarya damgası ve küçük bir çizik var.' },
  sayac: { ad: 'ZAMANLAYICI KUTUSU', tanim: 'Ekranı kendi kendine geriye sayıyor. Neyi saydığını kimse bilmiyor.' },
  kilit: { ad: 'KİLİT SİLİNDİRİ', tanim: 'İki anahtarlı ağır çelik silindir. Anahtarları üstünde unutmuşlar.' }
};
export const PARCA_SIRASI = Object.keys(PARCALAR);
export function parcaCiz(K, k) {
  if (k === 'kor') { K.kure(0.13, 0, 0.2, 0, 'isik', 0x7dffb0, { s: 18 }); for (let i = 0; i < 6; i++) { K.it(0, 0.2, 0, i * PI / 6); K.simit(0.2, 0.012, 0, 0, 0, 'metal', 0xc3c6c2, { s: 24 }); K.cek(); } K.torna([[0.001, 0], [0.16, 0], [0.16, 0.03], [0.08, 0.05]], 0, 0, 0, 'metal', 0x4b504a, { s: 20 }); K.torna([[0.06, 0], [0.05, 0.05], [0.001, 0.05]], 0, 0.39, 0, 'metal', 0x4b504a, { s: 14 }); return; }
  if (k === 'halka') { K.simit(0.21, 0.035, 0, 0.24, 0, 'metal', 0xe6e8e4, { s: 36, k: 12 }); K.simit(0.135, 0.022, 0, 0.24, 0, 'metal', 0xd9a92e, { s: 30, k: 10, ry: 0.5 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; K.kutu(0.03, 0.05, 0.08, Math.cos(a) * 0.21, 0.24 + Math.sin(a) * 0.21, 0, 'saten', 0x33363a, { rz: a }); } K.kutu(0.2, 0.03, 0.14, 0, 0.0, 0, 'saten', 0x33363a); return; }
  if (k === 'sayac') { K.kutu(0.36, 0.24, 0.24, 0, 0.12, 0, 'saten', 0x3a3f38); for (const s of [-1, 1]) K.kutu(0.02, 0.26, 0.26, s * 0.17, 0.13, 0, 'metal', 0x8b8d86); K.yaprak(0.26, 0.1, 0, 0.16, 0.122, 'atlas', 0xffffff, { uv: atlasCiz('sayacyuz', 128, 48, (c, w, h) => { c.fillStyle = '#160806'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff4a2a'; c.font = '700 34px monospace'; c.textAlign = 'center'; c.fillText('04:12', w / 2, 37); }) }); for (let i = 0; i < 4; i++) K.kutu(0.04, 0.03, 0.015, -0.1 + i * 0.066, 0.06, 0.125, i === 1 ? 'isik' : 'saten', i === 1 ? 0xff5a3a : 0xd0cdbf); K.boru([[0.1, 0.24, 0], [0.16, 0.32, 0.02], [0.05, 0.33, 0.04], [-0.08, 0.24, 0]], 0.012, 'duz', 0xb3261c, { s: 6 }); return; }
  K.silindir(0.1, 0.1, 0.42, 0, 0.13, 0, 'metal', 0x9a9c98, { rz: PI / 2, s: 22 }); for (const s of [-1, 1]) { K.silindir(0.125, 0.125, 0.05, s * 0.18, 0.13, 0, 'metal', 0x4b504a, { rz: PI / 2, s: 22 }); K.kutu(0.012, 0.05, 0.03, s * 0.24, 0.13, 0, 'metal', SARI); K.simit(0.03, 0.007, s * 0.28, 0.13, 0, 'metal', SARI, { s: 12 }); } K.silindir(0.104, 0.104, 0.06, 0, 0.13, 0, 'saten', 0xb3261c, { rz: PI / 2, s: 22 }); K.kutu(0.3, 0.03, 0.18, 0, 0.012, 0, 'saten', 0x33363a);
}

/* ---------------- ortak büyük parçalar ---------------- */
function kubbe(S, x, z, y, r, h, { renk = 0xc9c7bc, ad = '' } = {}) {
  donatim(S, x, z, (b, K) => {
    K.torna([[r, -0.6], [r, h]], 0, 0, 0, 'beton', renk, { s: 24, o: 1 }); const P = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI / 2; P.push([Math.max(0.01, Math.cos(a) * r), h + Math.sin(a) * r * 0.62]); } K.torna(P, 0, 0, 0, 'beton', renk, { s: 24 }); K.torna([[r + 0.25, h - 0.5], [r + 0.35, h - 0.3], [r + 0.35, h], [r, h + 0.1]], 0, 0, 0, 'beton', 0x9d9b90, { s: 24 }); K.torna([[r + 0.3, 0.9], [r + 0.02, 1.0]], 0, 0, 0, 'beton', 0x8b897e, { s: 24 }); K.torna([[r + 0.3, -0.6], [r + 0.3, 0.9]], 0, 0, 0, 'beton', 0x8b897e, { s: 24 });
    for (let i = 0; i < 24; i++) { const a = i * PI / 12; K.kutu(0.3, h - 1, 0.16, Math.sin(a) * (r + 0.05), h / 2 + 0.3, Math.cos(a) * (r + 0.05), 'beton', 0xb4b2a6, { ry: a }); } for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.26; K.kutu(1.1, 0.8, 0.14, Math.sin(a) * (r + 0.06), h - 1.6, Math.cos(a) * (r + 0.06), 'duz', 0x23262a, { ry: a }); }
    K.silindir(0.7, 0.8, 1.4, 0, h + r * 0.62 + 0.4, 0, 'metal', 0x8f9490, { s: 16 }); K.kure(0.16, 0, h + r * 0.62 + 1.3, 0, 'isik', 0xff3a2a, { s: 10 }); K.it(Math.sin(0) * r, 0, r + 0.12); K.kutu(2.6, 3.0, 0.3, 0, 1.5, 0, 'saten', 0x5c6552); K.kutu(0.05, 2.9, 0.02, 0, 1.5, 0.16, 'duz', 0x23262a); K.yaprak(0.8, 0.8, 0.65, 1.9, 0.16, 'atlas', 0xffffff, { uv: atomUV() }); if (ad) b.tabela(K, 0, 3.6, 0.05, 4.4, 0.5, ad, { lamba: false }); K.cek();
    for (const s of [-1, 1]) { K.boru([[s * (r + 0.2), 2, -2], [s * (r + 2.2), 2, -2], [s * (r + 2.4), 0.4, -2], [s * (r + 2.4), -0.4, -2]], 0.32, 'saten', 0xb9bcb6, { s: 12 }); K.torna([[0.4, -0.08], [0.4, 0.08]], s * (r + 1.2), 2, -2, 'metal', 0x6d736f, { rz: PI / 2, s: 14 }); }
    for (let i = 0; i < 6; i++) { const a = i * PI / 6; b.carp(0, h / 2, 0, r * 1.9, h, r * 0.56, { aciEk: a }, K.it(0, 0, 0, a)); K.cek(); }
  }, { y, ad: 'kubbe' });
}
function sogutma(S, x, z, y, h = 26, k = 1) {
  donatim(S, x, z, (b, K) => {
    const P = [], R = (t) => (10 - 3.8 * Math.sin(Math.min(1, t * 1.25) * PI / 2) + Math.max(0, t - 0.78) * 5) * k; for (let i = 0; i <= 14; i++) { const t = i / 14; P.push([R(t), 2.2 + (h - 2.2) * t]); } const ic = P.map(([r, q]) => [r - 0.3, q]).reverse(); K.torna([...P, ...ic], 0, 0, 0, 'beton', 0xc3c1b6, { s: 24 }); K.torna([[R(0.86) + 0.03, h * 0.86], [R(0.93) + 0.03, h * 0.93]], 0, 0, 0, 'siva', 0xb3463a, { s: 24 });
    for (let i = 0; i < 24; i++) { const a = i * PI / 12, r = R(0); K.cubuk([Math.sin(a - 0.1) * (r + 0.5), -0.4, Math.cos(a - 0.1) * (r + 0.5)], [Math.sin(a) * (r - 0.1), 2.3, Math.cos(a) * (r - 0.1)], 0.16, 'beton', 0x9d9b90, { s: 6 }); K.cubuk([Math.sin(a + 0.1) * (r + 0.5), -0.4, Math.cos(a + 0.1) * (r + 0.5)], [Math.sin(a) * (r - 0.1), 2.3, Math.cos(a) * (r - 0.1)], 0.16, 'beton', 0x9d9b90, { s: 6 }); } K.torna([[R(0) + 0.9, -0.5], [R(0) + 0.9, 0.5], [R(0) + 0.6, 0.5], [R(0) + 0.6, -0.5]], 0, 0, 0, 'beton', 0x9d9b90, { s: 24 }); K.silindir(R(0) + 0.5, R(0) + 0.5, 0.05, 0, 0.12, 0, 'parlak', 0x3a5a66, { s: 24 });
    for (let i = 0; i < 6; i++) { K.it(0, 0, 0, i * PI / 6); b.carp(0, 2, 0, R(0) * 1.95, 4.4, R(0) * 0.56, null, K); K.cek(); } (S.buhar ??= []).push(b.dunya(0, h - 1, 0)); }, { y, ad: 'kule' });
}
function trafo(S, x, z, y, aci = 0) { donatim(S, x, z, (b, K) => { K.kutu(7, 0.3, 5, 0, 0, 0, 'beton', 0xa39f93); for (const s of [-1, 1]) { K.kutu(2.2, 2.0, 1.6, s * 1.8, 1.15, 0, 'saten', 0x7d857b); for (let i = 0; i < 7; i++) for (const q of [-1, 1]) K.kutu(0.06, 1.6, 0.4, s * 1.8 - 0.8 + i * 0.27, 1.1, q * 1.0, 'saten', 0x6d756b); for (let i = 0; i < 3; i++) { K.torna([[0.1, 0], [0.16, 0.08], [0.1, 0.16], [0.16, 0.24], [0.1, 0.32], [0.16, 0.4], [0.06, 0.55]], s * 1.8 - 0.6 + i * 0.6, 2.15, 0, 'cila', 0x7a3a22, { s: 12 }); K.boru([[s * 1.8 - 0.6 + i * 0.6, 2.7, 0], [s * 1.8 - 0.6 + i * 0.6, 3.6, -0.6], [s * 1.8 - 0.6 + i * 0.6, 4.4, -1.8]], 0.02, 'duz', 0x1a1a18, { s: 5 }); } b.carp(s * 1.8, 1.1, 0, 2.3, 2.2, 2.4); } for (const s of [-1, 1]) K.cubuk([s * 3.2, 0, -1.8], [s * 3.2, 5, -1.8], 0.1, 'metal', 0x8f9490, { s: 7 }); K.kutu(6.6, 0.16, 0.16, 0, 4.5, -1.8, 'metal', 0x8f9490); K.yaprak(0.5, 0.5, 0, 1.6, 2.6, 'atlas', 0xffffff, { uv: atomUV() }); }, { y, aci, ad: 'trafo' }); }

/* ============================================================
   Bizim tesis
   ============================================================ */
export class AtomTesisi {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'atom-tesisi'; this.carpisanlar = []; this.siperler = []; this.icZeminler = []; this.etkilesimler = []; this.kapilar = []; this.yolAlanlari = []; this.yetkiliYerleri = []; this.buhar = [];
    const { x: X, z: Z, g, d } = ATOM_TESISI, Y = this.y = arazi.duzleToplu([{ x: X, z: Z, yarimG: g / 2 + 1, yarimD: d / 2 + 1, gecis: 18, y: 1.0 }]); this.merkez = new THREE.Vector3(X, Y, Z); const G = g / 2, D = d / 2;
    kubbe(this, X - 26, Z - 20, Y, 11, 9, { ad: 'REAKTÖR 1' }); sogutma(this, X - 30, Z + 23, Y, 26); trafo(this, X - 8, Z - 38, Y); this._bina(X + 14, Z - 22, Y); this._rampa(X + 16, Z + 20, Y); this._siginak(X + 1, Z + 25, Y);
    yolSerit(this, [[X + 56, Z], [X - 12, Z]], 7.5, { renk: 0x7c7a72 }); yolSerit(this, [[X + 16, Z + 3.7], [X + 16, Z + 12]], 7, { renk: 0x7c7a72, cizgi: false });
    telOrgu(this, X - G, Z - D, X + G, Z - D); telOrgu(this, X - G, Z + D, X + G, Z + D); telOrgu(this, X - G, Z - D, X - G, Z + D); telOrgu(this, X + G, Z - D, X + G, Z - 5); telOrgu(this, X + G, Z + 5, X + G, Z + D); nizamiye(this, X + G, Z, PI / 2, 'ATOM ARAŞTIRMA MERKEZİ', { yazi: { zemin: '#2a2d30' } });
    for (const [a, c, r] of [[-1, -1, PI], [1, -1, PI], [1, 1, 0], [-1, 1, 0]]) kuleDik(this, X + a * (G - 3), Z + c * (D - 3), r); for (const [px, pz, r] of [[34, -6, 0], [-6, -6, 0], [6, 8, PI], [30, 10, PI], [-12, 14, PI]]) projektor(this, X + px, Z + pz, 10, r);
    donatim(this, X + 42, Z - 12, (b, K) => { K.it(0, 0.05, 0); A.minibus(K, 0xe8e4d6, 0xd9a92e, 'ATM 07'); K.cek(); b.carp(0, 1.1, 0, 1.9, 2.2, 4.7); }, { y: Y }); donatim(this, X + 37, Z - 12, (b, K) => { K.it(0, 0.05, 0); A.cip(K, 'ATM 02'); K.cek(); b.carp(0, 0.95, 0, 1.6, 1.9, 3.5); }, { y: Y });
    donatimBitir(this, { ad: 'atom-donatim', gorus: 60 });
  }

  _bina(x, z, y0) {
    const g = 40, d = 17, h = 4.6, k = 0.45, b = new Yapi(this, { x, z, aci: 0, g, d, y: y0 + 0.25, ad: 'atombina', gorus: 36, cukur: 0 }), K = b.d, I = b.i, X = g / 2 - k, Z = d / 2 - k, D = { dis: 0xd2d3cb, ic: 0xe0e2da, tur: 'beton', k, etek: { h: 0.9, tur: 'beton', renk: 0x8b897e } };
    const P = (m, w = 1.8) => ({ tur: 'pencere', m, g: w, alt: 1.6, ust: 2.8, cerceve: 0x4a5258, sove: 0xb4b6b0, isikli: true }), kp = (m, w = 1.2, ek = {}) => ({ tur: 'kapi', m, g: w, ust: 2.5, kanat: 'celik', renk: 0x5f6a70, kasaRenk: 0x4a5258, lamba: true, ...ek }), od = (m, w = 1.3, ek = {}) => ({ tur: 'kapi', ic: true, m, g: w, ust: 2.3, kanat: 'demir', renk: 0x8b979c, kasaRenk: 0x6d777c, sinir: 1.6, ...ek });
    b.temel({ tur: 'beton', renk: 0x8b897e, zemin: 'karo', zeminRenk: 0xc3c6be, tavan: h }); b.kat(0, h, { on: [kp(0, 2.4, { sacak: 'beton', cift: true }), P(-15.5), P(-11.5), P(-6.4), P(6.4), P(12), P(16)], arka: [kp(-3.5), P(12), P(-13)], sag: [P(-4), P(4)], sol: [P(-4), P(4)] }, D); b.basamak(0, d / 2 + 0.02, 0, 4, { sahanlik: 1.6 }); b.basamak(3.5, -d / 2 - 0.02, PI, 2);
    const IC = { dis: 0xe0e2da, ic: 0xe0e2da, tur: 'boya', k: 0.2, dip: 0.95 }, aL = -8.4, aR = 8.4; b.duvar({ ...IC, x: aL, z: 0, yon: YON.sag, uzun: d - 2 * k, h, ac: [od(-4)] }); b.duvar({ ...IC, x: aR, z: 0, yon: YON.sag, uzun: d - 2 * k, h, ac: [od(-4), od(4.6)] }); b.duvar({ ...IC, x: (aR + X) / 2, z: -0.2, yon: 0, uzun: X - aR - 0.1, h });
    /* orta: temiz montaj salonu. Beşik, başlık, dört yuva */
    I.kutu(9, 0.012, 9, 0, 0.012, -1.6, 'karo', 0xe6e8e2); for (const s of [-1, 1]) { I.kutu(9, 0.014, 0.16, 0, 0.014, -1.6 + s * 4.5, 'saten', SARI); I.kutu(0.16, 0.014, 9, s * 4.5, 0.014, -1.6, 'saten', SARI); }
    I.torna([[1.6, 0], [1.6, 0.16], [1.2, 0.22], [1.0, 0.7]], 0, 0, -1.6, 'metal', 0x6d736f, { s: 30 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2; I.cubuk([Math.sin(a) * 1.4, 0.2, -1.6 + Math.cos(a) * 1.4], [Math.sin(a) * 0.86, 1.3, -1.6 + Math.cos(a) * 0.86], 0.06, 'metal', SARI, { s: 8 }); } b.carp(0, 1.2, -1.6, 2.6, 2.4, 2.6, { esya: true });
    this.besik = b.dunya(0, 0.72, -1.6); this.yuvalar = {}; PARCA_SIRASI.forEach((q, i) => { const a = PI / 4 + i * PI / 2, px = Math.sin(a) * 3.3, pz = -1.6 + Math.cos(a) * 3.3; I.kutu(0.9, 0.86, 0.7, px, 0.43, pz, 'saten', 0x8b979c, { ry: a }); I.kutu(0.96, 0.05, 0.76, px, 0.885, pz, 'metal', 0xc3c6c2, { ry: a }); I.boru([[px * 0.86, 0.6, -1.6 + (pz + 1.6) * 0.86], [px * 0.6, 0.1, -1.6 + (pz + 1.6) * 0.6], [px * 0.32, 0.5, -1.6 + (pz + 1.6) * 0.32]], 0.035, 'duz', 0x23262a, { s: 7 }); b.carp(px, 0.45, pz, 0.8, 0.9, 0.8, { esya: true }); this.yuvalar[q] = { konum: b.dunya(px, 0.91, pz), yaw: a }; b.etkilesim('atomYuva', px, 0.6, pz, 1.9, `${PARCALAR[q].ad} · YUVASINA TAK`, { parca: q }); levha(b, PARCALAR[q].ad, px + Math.sin(a) * 0.36, 0.55, pz + Math.cos(a) * 0.36, a, 0.8, 0.14); });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) dolapRack(b, s * 7.8, -Z + 0.6 + i * 0.8, -s * PI / 2, 0xb4b8b0); I.kutu(16, 0.3, 0.4, 0, h - 0.5, -1.6, 'saten', SARI); I.cubuk([0, h - 0.6, -1.6], [0, 3.6, -1.6], 0.02, 'metal', 0x8b8d86); for (const s of [-1, 1]) for (const z2 of [-4, 2]) E.lamba(b, s * 4, h, z2, { floresan: true, guc: 8, menzil: 11 }); for (const s of [-1, 1]) { I.yaprak(0.9, 0.9, s * 5.6, 2.6, -Z + 0.02, 'atlas', 0xffffff, { uv: atomUV() }); } levha(b, 'MONTAJ SALONU', 0, 3.4, Z - 0.02, PI, 2, 0.26);
    /* sol: kumanda odası */ const lx = (aL - X) / 2; for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) konsol(b, lx - 3.6 + i * 2.4, -3.6 + r * 3.0, 0, r * 4 + i + 3); I.kutu(9.4, 2.0, 0.14, lx, 2.4, -Z + 0.08, 'saten', 0x23262a); for (let i = 0; i < 40; i++) I.kutu(0.12, 0.12, 0.03, lx - 4.4 + (i % 10) * 0.98, 1.7 + ((i / 10) | 0) * 0.44, -Z + 0.17, (i * 7) % 5 ? 'saten' : 'isik', (i * 7) % 5 ? 0x4a5258 : [0x6aff9a, 0xffc24a, 0xff5a3a][i % 3]); levha(b, 'KUMANDA ODASI', aL - 0.11, 2.8, 4, -PI / 2, 1.4, 0.22); levha(b, 'KUMANDA ODASI', aL + 0.11, 2.8, 4, PI / 2, 1.4, 0.22); for (const s of [-1, 1]) E.lamba(b, lx + s * 3, h, 0, { floresan: true, guc: 7, menzil: 10 }); E.telsizMasasi(b, lx + 2.6, Z - 0.5, PI);
    this.yetkiliYerleri.push({ k: 'atomTeknisyen', konum: b.dunya(lx - 1.2, 0, 1.6), yaw: PI });
    /* sağ ön: müdür; sağ arka: depo */ const rx = (aR + X) / 2; E.hali(b, rx, 3.6, 4.4, 3, 1); E.masa(b, rx, 3.0, 0, { g: 2, d: 0.9, renk: 0x5a3a22, ust: (Q, y) => { Q.kutu(0.56, 0.006, 0.4, 0, y + 0.004, -0.05, 'saten', 0x3b4a34); Q.kutu(0.3, 0.09, 0.03, 0, y + 0.05, 0.32, 'metal', 0xc2a24a); E.cayBardagi(Q, 0.5, y, 0.05); Q.kure(0.1, -0.7, y + 0.14, 0, 'metal', 0xd9a92e, { s: 14 }); } }); E.sandalye(b, rx, 2.1, 0); for (const s of [-0.5, 0.5]) E.sandalye(b, rx + s, 4.3, PI); makamBayragi(b, X - 0.5, 0.4); E.raf(b, X - 0.24, 5.4, -PI / 2, { g: 2.2, h: 2.2, d: 0.4, icerik: (Q, y, q, gg) => { for (let i = 0; i < 14; i++) Q.kutu(0.09, 0.32, 0.26, -gg / 2 + 0.1 + i * (gg - 0.2) / 13, y + 0.16, 0, 'saten', [0x7a2f28, 0x3b4a34, 0x2f4a6a, 0x8a6a34][(i + q) % 4]); } }); levha(b, 'MERKEZ MÜDÜRÜ', aR - 0.11, 2.8, 4, -PI / 2, 1.3, 0.22); E.lamba(b, rx, h, 3.6, { guc: 8, menzil: 11 }); this.yetkiliYerleri.push({ k: 'atomMudur', konum: b.dunya(rx, 0, 1.85), yaw: 0 });
    for (let i = 0; i < 6; i++) { const px = aR + 1.4 + (i % 3) * 2.6, pz = -Z + 1 + ((i / 3) | 0) * 1.8; I.silindir(0.42, 0.42, 1.2, px, 0.62, pz, 'saten', SARI, { s: 18 }); for (const y of [0.2, 1.04]) I.torna([[0.43, -0.03], [0.45, 0], [0.43, 0.03]], px, y, pz, 'metal', 0x3a3d38, { s: 18 }); I.yaprak(0.4, 0.4, px, 0.66, pz + 0.43, 'atlas', 0xffffff, { uv: atomUV() }); b.carp(px, 0.6, pz, 0.8, 1.2, 0.8, { esya: true }); } levha(b, 'DEPO', aR - 0.11, 2.8, -4.6, -PI / 2, 0.8, 0.22); E.lamba(b, rx, h, -4, { ciplak: true, guc: 5, menzil: 9 });
    b.duzCati(h, { renk: 0xb4b6ae, tur: 'beton', par: 0.7 }); const Y = h + 0.24; for (const px of [-14, -4, 12]) { K.kutu(2.4, 1.2, 1.8, px, Y + 0.6, -3, 'saten', 0x9aa39c); for (let i = 0; i < 6; i++) K.kutu(2.2, 0.05, 0.03, px, Y + 0.3 + i * 0.16, -2.08, 'duz', 0x3a3d38); } b.antenDirek(16, 2, 4); K.it(0, 0, d / 2, 0); b.tabela(K, 0, 3.6, 0.02, 6.4, 0.6, 'ATOM ARAŞTIRMA MERKEZİ', { zemin: '#2a2d30', yazi: '#f3efe2', kenar: '#d9a92e' }); K.yaprak(1.0, 1.0, -4.4, 3.5, 0.03, 'atlas', 0xffffff, { uv: atomUV() }); K.cek(); for (const s of [-1, 1]) bayrakDiregi(b, s * 5.4, d / 2 + 2.6, 7, b.arazi(s * 5.4, d / 2 + 2.6)); b.bitir(); this.binaKapi = b.dunya(0, 0, d / 2 + 3);
  }

  /** Rampa: beton kaide, sabit kule, yakıt hatları. Füzenin kendisi ayrı gruptadır. */
  _rampa(x, z, y) {
    donatim(this, x, z, (b, K) => {
      K.kutu(15, 0.6, 15, 0, 0.0, 0, 'beton', 0xa39f93, { atla: 'alt' }); K.torna([[3.0, 0.3], [2.8, 0.9], [1.3, 0.95], [1.3, 0.3]], 0, 0, 0, 'beton', 0x8b897e, { s: 28 }); K.torna([[1.28, 0.32], [0.01, 0.32]], 0, 0, 0, 'duz', 0x1c1b19, { s: 24 }); for (let i = 0; i < 4; i++) { K.it(0, 0, 0, PI / 4 + i * PI / 2); K.kutu(0.3, 0.7, 0.9, 0, 1.25, 1.3, 'metal', 0x4c5341); K.cek(); } b.carp(0, 4, 0, 2.6, 8, 2.6); b.carp(0, 0.45, 0, 5.4, 0.9, 5.4);
      for (const s of [-1, 1]) { K.kutu(14.4, 0.012, 0.3, 0, 0.306, s * 7, 'saten', SARI); K.kutu(0.3, 0.012, 14.4, s * 7, 0.306, 0, 'saten', SARI); } b.zemin(0, 0, 15, 15, 0.3, 30);
      /* sabit kule */ const kx = 3.6, h = 14.5, r = 1.1; for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([kx + s * r, 0.3, q * r], [kx + s * r, h, q * r], 0.09, 'metal', 0xb3463a, { s: 8 });
      for (let i = 0; i < 6; i++) { const yy = 2.6 + i * 2.35; K.kutu(2.3, 0.08, 2.3, kx, yy, 0, 'metal', 0x6d716a); K.kutu(1.4, 0.07, 1.0, kx - 1.8, yy, 0, 'metal', 0x6d716a); for (const s of [-1, 1]) { K.kutu(2.3, 0.05, 0.05, kx, yy + 1, s * 1.12, 'metal', SARI); K.kutu(1.4, 0.05, 0.05, kx - 1.8, yy + 1, s * 0.5, 'metal', SARI); K.cubuk([kx - r, yy - 2.3, s * r], [kx + r, yy, s * r], 0.05, 'metal', 0xb3463a, { s: 6 }); } K.kutu(0.05, 0.05, 2.3, kx + 1.12, yy + 1, 0, 'metal', SARI); K.kutu(0.3, 0.12, 0.12, kx - 0.6, yy + 2, 1, 'isik', 0xfff0cf); }
      for (let yy = 0.6; yy < h; yy += 0.34) K.kutu(0.44, 0.03, 0.03, kx + 0.4, yy, r + 0.08, 'metal', 0x9a9c96); for (const q of [-0.5, 0.5]) K.boru([[kx + 0.6, 0.4, q], [kx - 0.4, 6, q], [kx - 1.6, 7.4, q * 0.8], [1.0, 7.1, q * 0.6]], 0.07, 'duz', 0x2a2d30, { s: 8 }); K.kure(0.18, kx, h + 0.4, 0, 'isik', 0xff3a2a, { s: 10 }); b.carp(kx, 6, 0, 2.4, 12, 2.4);
      for (const [px, pz] of [[-5.6, -5.6], [5.6, 5.6], [-5.6, 5.6]]) { K.cubuk([px, 0.3, pz], [px, 7, pz], 0.09, 'metal', 0x8f9490, { s: 8 }); K.kutu(0.5, 0.36, 0.24, px, 7.1, pz, 'saten', 0x3a3d3f); K.kutu(0.4, 0.28, 0.02, px - Math.sign(px) * 0.13, 7.05, pz - Math.sign(pz) * 0.0, 'isik', 0xfff2d2, { ry: PI / 2 }); b.carp(px, 3, pz, 0.24, 6, 0.24); } b.isik(-3, 6, -3, { guc: 40, menzil: 26, dis: true, renk: 0xfff0d2 }); b.isik(2, 9, 4, { guc: 30, menzil: 24, dis: true, renk: 0xfff0d2 });
      for (let i = 0; i < 3; i++) { K.kutu(1.4, 0.012, 1.4, -5 + i * 5, 0.307, -6, 'atlas', 0xffffff, {}); } this.rampaKonum = b.dunya(0, 0.95, 0);
    }, { y, ad: 'rampa' });
    /* füzenin gövdesi ve (sonradan inen) başlığı */
    this.tufan = new THREE.Group(); this.tufan.name = 'tufan'; this.tufan.position.copy(this.rampaKonum).setY(this.rampaKonum.y + 0.55); this.tufan.add(parca((K) => tufanCiz(K), { ad: 'tufan' })); this.nesne.add(this.tufan);
    this.baslik = parca((K) => tufanCiz(K, true), { ad: 'baslik' }); this.baslik.position.copy(this.besik); this.nesne.add(this.baslik); this.baslikYeri = this.tufan.position.clone().setY(this.tufan.position.y + TUFAN.govde);
  }
  /** Ateşleme sığınağı: iki anahtarlı kürsü. */
  _siginak(x, z, y0) {
    const g = 7, d = 6, h = 2.7, k = 0.5, b = new Yapi(this, { x, z, aci: PI / 2, g, d, y: y0 + 0.2, ad: 'atessiginagi', gorus: 26, cukur: 0 }), K = b.d, I = b.i; b.temel({ tur: 'beton', renk: 0x8b897e, zemin: 'beton', zeminRenk: 0x9d9b90, tavan: h });
    b.kat(0, h, { on: [{ tur: 'pencere', m: -1.2, g: 2.6, alt: 1.2, ust: 1.75, cerceve: 0x33363a, sove: null, alfa: 0.2 }], arka: [{ tur: 'kapi', m: 1.6, g: 1.15, ust: 2.15, kanat: 'celik', renk: 0x5f6a70, kasaRenk: 0x4a5258, lamba: true }], sag: [], sol: [] }, { dis: 0xb4b2a6, ic: 0xcfd2c8, tur: 'beton', k }); b.basamak(-1.6, -d / 2 - 0.02, PI, 1.8); K.kutu(g + 0.8, 0.5, d + 0.8, 0, h + 0.25, 0, 'beton', 0x9d9b90); b.carp(0, h + 0.25, 0, g + 0.8, 0.5, d + 0.8, { tavan: true }); K.kutu(g - 0.6, 0.4, d - 0.6, 0, h + 0.66, 0, 'yaprak', 0x5f6a3c);
    konsol(b, -1.2, 1.3, PI, 5, 2.0); I.kutu(0.4, 0.3, 0.3, 1.4, 1.0, 1.8, 'saten', 0xb3261c); I.kutu(0.44, 1.0, 0.4, 1.4, 0.5, 1.85, 'saten', 0x3a3f38); I.torna([[0.07, 0], [0.09, 0.03], [0.07, 0.07], [0.001, 0.08]], 1.4, 1.15, 1.8, 'isik', 0xff3a2a, { s: 16 }); levha(b, 'ATEŞLEME · İKİ ANAHTAR', 1.4, 1.7, 2.48, PI, 1.4, 0.2); E.lamba(b, 0, h, 0, { ciplak: true, guc: 5, menzil: 8 }); b.etkilesim('atomAtes', 1.4, 0.6, 1.3, 1.9, 'TUFAN · ATEŞLEME KÜRSÜSÜ'); b.etkilesim('atomAtes', -1.2, 0.6, 0.5, 1.6, 'TUFAN · ATEŞLEME KÜRSÜSÜ'); b.bitir();
  }
  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { if (e.kapali) continue; const m = e.konum.distanceToSquared(k); if (m < e.yaricap ** 2 && m < u && Math.abs(e.konum.y - k.y) < 2) { u = m; en = e; } } return en; }
}

/* ============================================================
   Drenova Atom Enstitüsü (DusmanUlke kurar; S = o nesne)
   ============================================================ */
export function volkAtomKur(S, Y0) {
  const { x: X, z: Z } = VOLK_ATOM, BET = 0x9a9c98, BETK = 0x7b7f7d, TUR = 0xc9621f, TB = { zemin: '#15303d', yazi: '#ece7da', kenar: '#d9691e' }; S.arazi.duzleToplu([{ x: X, z: Z, yarimG: 27, yarimD: 38, gecis: 14, y: Y0 }]);
  const g = 40, d = 17, h = 4.2, k = 0.42, b = new Yapi(S, { x: X - 6, z: Z - 6, aci: -PI / 2, g, d, y: Y0 + 0.25, ad: 'volkatom', gorus: 34, cukur: 0 }), K = b.d, I = b.i, W = g / 2 - k, D = d / 2 - k;
  const P = (m) => ({ tur: 'pencere', m, g: 1.3, alt: 1.5, ust: 2.5, cerceve: 0x2f363a, sove: 0xb4b6b0, isikli: true }), kp = (m, w = 1.4, ek = {}) => ({ tur: 'kapi', m, g: w, ust: 2.4, kanat: 'demir', renk: 0x33454e, kasaRenk: 0x2a373e, ...ek }), od = (m) => ({ tur: 'kapi', ic: true, m, g: 1.4, ust: 2.3, kanat: 'demir', renk: 0x5f6c70, kasaRenk: 0x3a4a52, sinir: 1.6 });
  b.temel({ tur: 'beton', renk: BETK, zemin: 'karo', zeminRenk: 0x8b9092, tavan: h }); b.kat(0, h, { on: [kp(0, 2.4, { sacak: 'beton', lamba: true, cift: true }), P(-16), P(-11), P(-6), P(6), P(11), P(16)], arka: [kp(-12, 1.2, { lamba: true }), P(12), P(4)], sag: [P(0)], sol: [P(0)] }, { dis: BET, ic: 0xc3c9c6, tur: 'beton', k, etek: { h: 0.9, tur: 'tas', renk: 0x5d6466 } }); b.basamak(0, d / 2 + 0.02, 0, 4, { sahanlik: 1.6 }); b.basamak(12, -d / 2 - 0.02, PI, 2);
  /* ortada boydan boya koridor, dört köşede dört laboratuvar */ const IC = { dis: 0xc3c9c6, ic: 0xc3c9c6, tur: 'boya', k: 0.2 }, zk = 1.7; for (const s of [-1, 1]) for (const [a, c] of [[-W, -3.4], [3.4, W]]) b.duvar({ ...IC, x: (a + c) / 2, z: s * zk, yon: 0, uzun: c - a, h, ac: [od(0)] }); for (const s of [-1, 1]) for (const q of [-1, 1]) b.duvar({ ...IC, x: s * 3.4, z: q * (zk + D) / 2, yon: YON.sag, uzun: D - zk - 0.1, h });
  const LAB = [[-1, 1], [1, 1], [1, -1], [-1, -1]], M = (3.4 + W) / 2; S.parcaYerleri = {}; PARCA_SIRASI.forEach((q, i) => {
    const [s, c] = LAB[i], cx = s * M, cz = c * (zk + D) / 2; I.torna([[0.55, 0], [0.55, 0.1], [0.3, 0.2], [0.3, 0.8], [0.5, 0.92], [0.5, 1.0]], cx, 0, cz, 'metal', 0x6d7476, { s: 24 }); I.silindir(0.44, 0.44, 0.02, cx, 1.0, cz, 'isik', 0xff9a4a, { s: 22 }); b.carp(cx, 0.5, cz, 0.9, 1, 0.9, { esya: true }); S.parcaYerleri[q] = b.dunya(cx, 1.02, cz); b.etkilesim('atomParca', cx, 0.7, cz, 2.2, `${PARCALAR[q].ad} · SÖK`, { parca: q });
    I.kutu(2.2, 0.014, 2.2, cx, 0.012, cz, 'saten', 0x3a4448); for (const u of [-1, 1]) { I.kutu(2.2, 0.016, 0.1, cx, 0.016, cz + u * 1.1, 'saten', TUR); I.kutu(0.1, 0.016, 2.2, cx + u * 1.1, 0.016, cz, 'saten', TUR); } for (let r = 0; r < 4; r++) dolapRack(b, cx - 5 + r * 0.8, c * (D - 0.35), c > 0 ? PI : 0, r % 2 ? 0x33454e : 0x3a4a52); E.masa(b, cx + 4.6, cz, PI / 2, { g: 2.2, d: 0.9, renk: 0x5f6c70, ust: (Q, y) => { for (let r = 0; r < 4; r++) Q.torna([[0.05, 0], [0.05, 0.1], [0.02, 0.16], [0.02, 0.2]], -0.7 + r * 0.22, y, 0, 'cam', 0x9fd0c0, { s: 10 }); Q.kutu(0.4, 0.3, 0.05, 0.6, y + 0.2, 0, 'saten', 0x23262a); } }); E.sandalye(b, cx + 3.9, cz, PI / 2); levha(b, `LABORATUVAR ${i + 1}`, cx + 1.4, 2.7, c * (zk - 0.11), c > 0 ? PI : 0, 1.3, 0.22, I, TB); E.lamba(b, cx, h, cz, { floresan: true, guc: 7, menzil: 10 });
  });
  for (const x of [-14, -6, 0, 6, 14]) I.kutu(1.8, 0.05, 0.24, x, h - 0.06, 0, 'isik', 0xdfeaff); b.isik(-9, h - 0.6, 0, { guc: 6, menzil: 11, renk: 0xdfeaff }); b.isik(9, h - 0.6, 0, { guc: 6, menzil: 11, renk: 0xdfeaff }); E.masa(b, 1.9, 4.6, -PI / 2, { g: 1.6, d: 0.8, renk: 0x3f2a1a }); for (const s of [-1, 1]) I.yaprak(1, 1, s * 1.7, 2.6, -D + 0.02, 'atlas', 0xffffff, { uv: atomUV() });
  b.duzCati(h, { renk: BETK, tur: 'beton', par: 0.8 }); K.it(0, 0, d / 2, 0); b.tabela(K, 0, 3.4, 0.02, 7.4, 0.62, 'DRENOVA ATOM ENSTİTÜSÜ', TB); for (const s of [-1, 1]) if (S._flama) S._flama(K, s * 6.4, 2.6, 0.02, 1.2, 3.2); K.cek(); b.bitir();
  S.noktalar.atom = b.dunya(0, 0, d / 2 + 4); S.noktalar.atomIc = [b.dunya(-12, 0, 0), b.dunya(12, 0, 0)];
  kubbe(S, X + 13, Z - 22, Y0, 8, 7, { renk: 0x8b8f8c, ad: 'REAKTÖR' }); sogutma(S, X + 13, Z + 20, Y0, 20, 0.72); trafo(S, X - 6, Z + 27, Y0, 0); S._serit([[129, -636], [178, -636]], 7); for (const [a, c, e, f] of [[-26, -36, 26, -36], [-26, 36, 26, 36], [26, -36, 26, 36], [-26, -36, -26, -1.5], [-26, 9.5, -26, 36]]) S._citKapali(X + a, Z + c, X + e, Z + f);
  for (const [x, z] of [[X - 23, Z - 6], [X - 23, Z + 14], [X - 16, Z + 30], [X - 16, Z - 32]]) S._lamba(x, z, 1); S.tesisler.push({ id: 'atom', ad: 'ATOM ENSTİTÜSÜ', konum: new THREE.Vector3(X, Y0, Z), r: 24, can: 1e9 });
}

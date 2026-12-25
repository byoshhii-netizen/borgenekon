/* ============================================================
   FuzeUssu.js — BOZKIR FÜZE ÜSSÜ

   Kasabanın doğusunda tel örgülü tesis: atış kontrol merkezi,
   yedi rampa, montaj hangarı, iki mühimmat gözü, nizamiye ve
   kuleler. Rampaların hareketli parçaları ile füzelerin kendisi
   src/entities/Fuzeler.js'tedir; burası yalnız yeri kurar.
   ============================================================ */
import * as THREE from 'three';
import { Yapi, YON, donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { siperHangar, buyukHangar, radarKur } from './Meydan.js';
import { atlasCiz } from './YapiMalzeme.js';
import { levha, makamBayragi, bayrakDiregi, yagliBoya } from './AskeriYapilar.js';
import { yolSerit, telOrgu, nizamiye, kuleDik, projektor, toprakSet } from './Cevre.js';
import { RAMPALAR, FUZELER, fuzeCiz } from '../entities/FuzeModel.js';
import * as E from './Esya.js';
import * as A from './Araclar.js';

const PI = Math.PI;
export const FUZE_USSU = { x: 178, z: 160, g: 104, d: 92 };
const BEJ = 0xb9b299, KOYU = 0x4c5341;
/** Rampa yerleri (tesis merkezine göre) */
const YER = { dolu: [-6, 27], kesisleme: [12, 27], gokboru: [30, 24], sahbaz: [-14, -22], alaz: [2, -22], zelzele: [19, -19], tulpar: [37, -17] };

const ekranUV = (no) => atlasCiz('fzekran' + no, 160, 100, (c, w, h) => {
  c.fillStyle = '#071410'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,230,170,.5)'; c.lineWidth = 1; for (let i = 0; i < w; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (let i = 0; i < h; i += 16) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
  c.strokeStyle = c.fillStyle = no % 3 === 1 ? '#ffb04a' : '#8dffc0'; c.lineWidth = 2;
  if (no % 3 === 0) { c.beginPath(); for (let x = 0; x < w; x++) c.lineTo(x, h - 14 - Math.sin(x / w * PI) * 66); c.stroke(); c.font = '10px monospace'; c.fillText('IRTIFA', 6, 14); }
  else if (no % 3 === 1) { for (const r of [14, 28, 42]) { c.beginPath(); c.arc(w / 2, h / 2, r, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + 38, h / 2 - 20); c.stroke(); }
  else { c.font = '10px monospace'; for (let i = 0; i < 7; i++) { c.fillText(['RAMPA', 'YAKIT', 'KILIT', 'HATTI', 'ISI', 'BASINC', 'SAYAC'][i], 6, 14 + i * 12); c.fillRect(60, 8 + i * 12, 24 + (i * 37 % 60), 6); } }
});
const duvarEkrani = () => atlasCiz('fzduvar', 640, 300, (c, w, h) => {
  c.fillStyle = '#06120f'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(110,210,170,.25)'; for (let i = 0; i < w; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (let i = 0; i < h; i += 30) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
  c.strokeStyle = '#4fae88'; c.lineWidth = 2; for (let k = 0; k < 7; k++) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, 60 + k * 30 + Math.sin(x * 0.012 + k) * 20 + Math.sin(x * 0.03 + k * 2) * 7); c.stroke(); }
  c.setLineDash([10, 6]); c.strokeStyle = '#ff6a4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 170); c.lineTo(w, 158); c.stroke(); c.setLineDash([]); c.strokeStyle = '#ffd24a'; for (const [x, y] of [[120, 60], [330, 40], [520, 76]]) { c.beginPath(); c.moveTo(430, 262); c.quadraticCurveTo((430 + x) / 2, -40, x, y); c.stroke(); c.strokeRect(x - 8, y - 8, 16, 16); }
  c.fillStyle = '#bff5dc'; c.font = '700 20px Arial'; c.fillText('ATIŞ KONTROL', 16, 28); c.font = '14px monospace'; c.fillText('VOLKARYA', 300, 100); c.fillText('HUDUT', 540, 184); c.fillText('BOZKIR US', 446, 272);
});
/** Kontrol masası: eğik pano, iki ekran, düğme sıraları. */
function konsol(b, x, z, ry, no, g = 1.7) {
  const K = b.i; K.it(x, 0, z, ry); K.kutu(g, 0.72, 0.7, 0, 0.36, -0.05, 'saten', 0x5c6552, { dip: 0.8 }); K.profil([[0, 0], [0.55, 0], [0.55, 0.12], [0.05, 0.5], [0, 0.5]], g, 0, 0.72, -0.4, 'saten', 0x6b7560, { ry: -PI / 2 });
  for (const s of [-1, 1]) { K.kutu(0.62, 0.44, 0.06, s * g * 0.24, 1.32, -0.3, 'saten', 0x2a2d28, { rx: -0.12 }); K.yaprak(0.56, 0.36, s * g * 0.24, 1.322, -0.264, 'atlas', 0xffffff, { rx: -0.12, uv: ekranUV(no * 2 + (s > 0 ? 1 : 0)) }); }
  for (let i = 0; i < 14; i++) for (let q = 0; q < 2; q++) K.kutu(0.05, 0.02, 0.04, -g / 2 + 0.16 + i * (g - 0.3) / 13, 0.9 + q * 0.09, -0.02 - q * 0.12, (i * 7 + q * 3 + no) % 5 === 0 ? 'isik' : 'saten', (i * 7 + q * 3 + no) % 5 === 0 ? [0xff5a3a, 0x6aff9a, 0xffc24a][(i + no) % 3] : 0xd0cdbf, { rx: 0.6 });
  K.kutu(0.24, 0.015, 0.32, g * 0.36, 0.76, 0.2, 'saten', 0xeee6cc, { ry: 0.2 }); K.cek(); b.carp(x, 0.6, z, Math.abs(Math.cos(ry)) * g + Math.abs(Math.sin(ry)) * 0.8, 1.2, Math.abs(Math.sin(ry)) * g + Math.abs(Math.cos(ry)) * 0.8, { esya: true }); E.sandalye(b, x + Math.sin(ry) * 0.85, z + Math.cos(ry) * 0.85, ry + PI, { minder: 0x3f4a36 });
}
export { konsol };
/** Işıklı cihaz dolabı */
export function dolapRack(b, x, z, ry = 0, renk = 0x3a3e38) { const K = b.i; K.it(x, 0, z, ry); K.kutu(0.7, 2.0, 0.6, 0, 1.0, 0, 'saten', renk, { dip: 0.8 }); for (let i = 0; i < 9; i++) { K.kutu(0.6, 0.16, 0.02, 0, 0.25 + i * 0.2, 0.305, 'saten', i % 3 ? 0x4b5049 : 0x2a2d28); for (let q = 0; q < 4; q++) if ((i * 5 + q * 3 + Math.round(x * 7)) % 4 === 0) K.kutu(0.022, 0.022, 0.012, -0.22 + q * 0.07, 0.25 + i * 0.2, 0.318, 'isik', [0x6aff9a, 0xffc24a, 0x5ab4ff][(i + q) % 3]); } K.cek(); b.carp(x, 1, z, 0.7, 2, 0.7, { esya: true }); }

export class FuzeUssu {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'fuze-ussu'; this.carpisanlar = []; this.siperler = []; this.icZeminler = []; this.etkilesimler = []; this.kapilar = []; this.yolAlanlari = []; this.yetkiliYerleri = []; this.rampaYerleri = {};
    const { x: X, z: Z } = FUZE_USSU, Y = this.y = arazi.duzleToplu([{ x: X, z: Z, yarimG: FUZE_USSU.g / 2 + 2, yarimD: FUZE_USSU.d / 2 + 2, gecis: 16, y: 2.2 }]); this.merkez = new THREE.Vector3(X, Y, Z);
    this._merkezBina(X - 34, Z - 24, Y); this._hangar(X - 33, Z + 28, Y);
    /* beton iç yollar */
    yolSerit(this, [[X - 56, Z], [X + 46, Z]], 8, { renk: 0x7c7a72 }); yolSerit(this, [[X - 33, Z + 4], [X - 33, Z + 18]], 7, { renk: 0x7c7a72, cizgi: false }); for (const [px, pz] of Object.values(YER)) yolSerit(this, [[X + px, Z + Math.sign(pz) * 4], [X + px, Z + pz - Math.sign(pz) * (pz > 0 ? 4 : 5)]], 4.6, { renk: 0x858278, cizgi: false });
    for (const [k, [px, pz]] of Object.entries(YER)) this._rampaYeri(k, X + px, Z + pz, Y);
    for (const px of [-5.5, 10.5, 28]) toprakSet(this, X + px, Z - 24, 17); for (const px of [3, 21]) toprakSet(this, X + px, Z + 28, 13);
    /* mühimmat gözleri */ for (let i = 0; i < 2; i++) { siperHangar(this, { x: X + 41, z: Z + 6 + i * 0, aci: -PI / 2, y: Y, g: 9, d: 11, h: 4.2, no: 'M1' }); break; }
    this.radar = radarKur(this, { x: X - 14, z: Z - 42, y: Y });
    this._cevre(X, Z, Y); donatimBitir(this, { ad: 'fuze-donatim', gorus: 60 });
  }

  _rampaYeri(k, x, z, y) {
    const T = RAMPALAR[k], F = FUZELER[k]; donatim(this, x, z, (b, K) => {
      if (k === 'dolu' || k === 'kesisleme') { K.kutu(6.4, 0.3, 11, 0, -0.06, 0, 'beton', 0xa39f93, { atla: 'alt' }); K.it(0, 0.09, 0); T.dur(K); K.cek(); } else T.dur(K);
      const [w, h, d] = T.carp; b.carp(0, h / 2, T.dik ? -d * 0.28 : 0, w, h, d); if (T.dik) { b.carp(2.5, 4, 0.9, 1.8, 8, 1.8); b.carp(-3.2, 0.7, 3.4, 0.8, 1.4, 0.5); }
      /* kenar çizgisi, numara, uyarı levhası, atış panosu */
      const gg = T.dik ? 9 : 6.4, dd = T.dik ? (k === 'tulpar' ? 17.6 : 14.5) : 9; for (const s of [-1, 1]) K.kutu(0.14, 0.01, dd - 0.6, s * (gg / 2 - 0.3), T.dik ? 0.146 : 0.146, 0, 'saten', 0xd9a92e);
      const px = -(gg / 2 + 1.1), pz = 3.4; K.kutu(0.9, 1.25, 0.4, px, 0.62, pz, 'saten', 0x5c6552); K.profil([[-0.45, 0], [0.45, 0], [0.45, 0.06], [-0.45, 0.06]], 0.5, px, 1.26, pz + 0.05, 'saten', 0x3b4035, { rx: 0.5 }); for (let i = 0; i < 6; i++) K.kutu(0.05, 0.05, 0.02, px - 0.3 + i * 0.12, 1.0, pz + 0.21, i % 3 ? 'saten' : 'isik', [0xff5a3a, 0xd0cdbf, 0xd0cdbf, 0x6aff9a, 0xd0cdbf, 0xd0cdbf][i]); b.carp(px, 0.6, pz, 0.9, 1.2, 0.4);
      for (const s of [-0.7, 0.7]) K.cubuk([px + s, 0, pz - 0.5], [px + s, 2.5, pz - 0.5], 0.035, 'metal', 0x6d736f, { s: 6 }); b.tabela(K, px, 2.2, pz - 0.5, 1.6, 0.42, F.ad, { alt: F.sinif, zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#c9b86a', lamba: false });
      this.yolAlanlari.push(zeminKaydi(x, z, 0, T.dik ? 4.5 : 3.8, T.dik ? (k === 'tulpar' ? 8.8 : 7.3) : 5.5, 0, 0));
      this.rampaYerleri[k] = { konum: new THREE.Vector3(x, y + (k === 'dolu' || k === 'kesisleme' ? 0.09 : 0), z), pano: b.dunya(px, 0, pz + 0.7), teknisyen: b.dunya(px - 0.1, 0, pz + 1.0) };
      b.etkilesim('rampa', px, 0.6, pz + 0.5, 2.3, `${F.ad} RAMPASI`, { fuze: k });
    }, { y, ad: 'rampa' });
  }

  /* ---------------- atış kontrol merkezi ---------------- */
  _merkezBina(x, z, y0) {
    const g = 25, d = 14, h = 3.5, k = 0.45, b = new Yapi(this, { x, z, aci: 0, g, d, y: y0 + 0.25, ad: 'fuzemerkez', gorus: 34, cukur: 0 }), K = b.d, I = b.i, X = g / 2 - k, Z = d / 2 - k, D = { dis: BEJ, ic: 0xd3d2c2, tur: 'beton', k, etek: { h: 0.8, tur: 'beton', renk: 0x7d7a6d } }, P = (m, w = 1.1) => ({ tur: 'pencere', m, g: w, alt: 1.5, ust: 2.2, cerceve: 0x3a3f38, sove: 0x8d8a7c, isikli: true });
    b.temel({ tur: 'beton', renk: 0x7d7a6d, zemin: 'karo', zeminRenk: 0x9da096, tavan: h });
    const kp = (m, w = 1.2, ek = {}) => ({ tur: 'kapi', m, g: w, ust: 2.4, kanat: 'celik', renk: 0x5c6849, kasaRenk: 0x4b553b, lamba: true, ...ek }), od = (m, ek = {}) => ({ tur: 'kapi', ic: true, m, g: 1.15, ust: 2.15, kanat: 'demir', renk: 0x7c8864, kasaRenk: 0x66714f, sinir: 1.55, ...ek });
    b.kat(0, h, { on: [kp(-1.6, 1.9, { sacak: 'beton' }), P(-9.5), P(-6.6), P(5), P(9)], arka: [kp(-7.6), P(3), P(8.6)], sag: [P(-3), P(3)], sol: [P(-3), P(3)] }, D); b.basamak(-1.6, d / 2 + 0.02, 0, 3, { sahanlik: 1.4 }); b.basamak(7.6, -d / 2 - 0.02, PI, 2);
    const IC = { dis: 0xd3d2c2, ic: 0xd3d2c2, tur: 'boya', k: 0.16, dip: 0.94 }, ax = 4.2; b.duvar({ ...IC, x: ax, z: 0, yon: YON.sag, uzun: d - 2 * k, h, ac: [od(-4.4), od(3.2)] }); b.duvar({ ...IC, x: (ax + X) / 2, z: -0.4, yon: 0, uzun: X - ax - 0.08, h });
    /* salon: duvar ekranı arkada, iki sıra masa ona bakar */
    const ox = (-X + ax) / 2; I.kutu(8.6, 2.1, 0.16, ox - 0.4, 2.05, -Z + 0.1, 'saten', 0x23262a); I.yaprak(8.3, 1.86, ox - 0.4, 2.05, -Z + 0.19, 'atlas', 0xffffff, { uv: duvarEkrani() });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) konsol(b, ox - 4.6 + i * 2.4, -2.6 + r * 2.7, 0, r * 4 + i); for (let i = 0; i < 4; i++) dolapRack(b, -X + 0.45, -4.6 + i * 0.8, PI / 2);
    /* koordinatör kürsüsü */
    E.masa(b, ox + 4.4, 3.4, -PI / 2, { g: 2.0, d: 0.9, renk: 0x5e6846, ust: (Q, y) => { Q.yaprak(1.5, 0.8, 0, y + 0.004, 0, 'atlas', 0xffffff, { rx: -PI / 2, uv: E.haritaUV() }); Q.kutu(0.16, 0.05, 0.2, 0.84, y + 0.03, 0.1, 'duz', 0x1d1e20); } }); E.telsizMasasi(b, ox - 3.6, Z - 0.5, PI); E.sandalye(b, ox - 3.6, Z - 1.3, 0); levha(b, 'ATIŞ KONTROL SALONU', ax - 0.09, 2.6, 3.2, -PI / 2, 1.5, 0.22); for (const s of [-1, 1]) E.lamba(b, ox + s * 3.6, h, 0.4, { floresan: true, guc: 8, menzil: 12 });
    b.etkilesim('fuzeMasasi', ox - 0.8, 0.6, -1.5, 2.6, 'ATIŞ MASASI · FÜZELERİ YÖNET'); this.masaKonum = b.dunya(ox - 0.8, 0, -1.2);
    /* sağ arka: üs komutanı */
    const rx = (ax + X) / 2; E.hali(b, rx + 0.4, -3.6, 3.4, 2.4, 1); E.masa(b, rx + 0.8, -4.2, 0, { g: 1.7, d: 0.8, renk: 0x6b4a2c, ust: (Q, y) => { Q.kutu(0.5, 0.006, 0.36, 0, y + 0.004, -0.05, 'saten', 0x3b4a34); Q.kutu(0.28, 0.1, 0.02, 0, y + 0.05, 0.3, 'metal', 0xc2a24a); E.cayBardagi(Q, 0.5, y, 0.05); } }); E.sandalye(b, rx + 0.8, -5.0, 0, { minder: 0x4a5a3a }); makamBayragi(b, rx + 2.4, -Z + 0.4); E.dosyaDolabi(b, X - 0.3, -2.2, -PI / 2); E.sandalye(b, rx + 0.2, -3.0, PI); E.haritaPanosu(I, rx - 1.4, 1.9, -0.49, PI, 1.5); E.lamba(b, rx, h, -3.6, { guc: 7, menzil: 9 }); levha(b, 'ÜS KOMUTANI', ax + 0.09, 2.6, -4.4, PI / 2, 1.1, 0.2); levha(b, 'ÜS KOMUTANI', ax - 0.09, 2.6, -4.4, -PI / 2, 1.1, 0.2);
    this.yetkiliYerleri.push({ k: 'fuzeKomutan', konum: b.dunya(rx + 0.8, 0, -5.35), yaw: 0 }, { k: 'fuzeSubay', konum: b.dunya(ox + 5.35, 0, 1.2), yaw: -PI / 2 }); this.koordinatorYeri = { konum: b.dunya(ox + 5.3, 0, 3.4), yaw: -PI / 2 };
    /* sağ ön: teknisyen dinlenme odası */
    for (let i = 0; i < 2; i++) E.ranza(b, X - 0.9 - i * 1.9, Z - 1.2, 0, { sandik: !i }); E.askerDolabi(b, ax + 1.6, 0.06, 0, 5); E.masa(b, ax + 1.7, Z - 1.4, 0, { g: 1.1, d: 0.8, renk: 0x7c8864, ust: (Q, y) => { E.caydanlik(Q, -0.25, y, 0, 0.9); E.cayBardagi(Q, 0.15, y, 0.1); E.cayBardagi(Q, 0.35, y, -0.1); } }); E.tabure(b, ax + 1.2, Z - 2.3); E.tabure(b, ax + 2.2, Z - 2.3); E.lamba(b, rx, h, 3, { ciplak: true, guc: 5, menzil: 8 });
    b.duzCati(h, { renk: 0x8d8a7a, tur: 'beton', par: 0.6 }); const Y = h + 0.24; b.antenDirek(-8, -3, 5); b.antenDirek(-6, 2, 3.4); for (const px of [3, 7]) { K.it(px, Y, -2); K.torna([[0.3, 0], [0.22, 0.5], [0.12, 0.7]], 0, 0, 0, 'saten', 0x8f9490, { s: 16 }); K.torna([[0.02, 0], [0.8, 0.3], [1.15, 0.8], [1.12, 0.82], [0.76, 0.34], [0.02, 0.05]], 0, 0.8, 0, 'saten', 0xd6d4cb, { rx: -0.8, s: 24 }); K.cubuk([0, 1.0, 0], [0, 1.7, -0.9], 0.02, 'metal', 0x8a8a84); K.cek(); }
    K.it(0, 0, d / 2, 0); b.tabela(K, -1.6, 3.05, 0.02, 4.4, 0.5, 'ATIŞ KONTROL MERKEZİ', { zemin: '#8a1d1a', yazi: '#fff4d6', kenar: '#e0b95a' }); K.cek(); bayrakDiregi(b, -4.4, d / 2 + 2.2, 6.5, b.arazi(-4.4, d / 2 + 2.2)); K.it(g / 2, 0, 0, PI / 2); b.klima(K, 0, 2.6, 0); K.cek();
    b.bitir(); this.merkezKapi = b.dunya(-1.6, 0, d / 2 + 3);
  }

  _hangar(x, z, y) {
    buyukHangar(this, { x, z, aci: PI, y: y + 0.08, g: 25, d: 18, h: 7, renk: 0x8b9080, tabela: 'MONTAJ VE BAKIM', yazi: { zemin: '#2f3a28', yazi: '#f1e8c8' }, ic: (b) => {
      const I = b.i; for (const [k, px, pz, L] of [['tulpar', -6.4, 5.4, 11.2], ['alaz', 0.6, 2.4, 5.2], ['sahbaz', 4.4, 2.2, 4.6], ['zelzele', 8.4, 4.4, 8.4]]) { const r = FUZELER[k].r; I.it(px, r + 0.62, pz, 0, -PI / 2); fuzeCiz(I, k); I.cek(); for (const q of [0.25, 0.72]) { const qz = pz - L * q; I.kutu(r * 2 + 0.5, 0.12, 0.3, px, 0.5, qz, 'metal', 0xd9a92e); for (const s of [-1, 1]) { I.cubuk([px + s * (r + 0.15), 0, qz], [px + s * (r + 0.05), 0.5, qz], 0.05, 'metal', 0xb58a1e); I.silindir(0.09, 0.09, 0.06, px + s * (r + 0.15), 0.09, qz + 0.12, 'duz', 0x1a1a18, { rz: PI / 2, s: 10 }); } } b.carp(px, 0.7, pz - L / 2, r * 2 + 0.4, 1.4, L * 0.92); }
      /* köprülü vinç */ I.kutu(24, 0.4, 0.5, 0, 6.3, -1, 'saten', 0xd9a92e); I.kutu(0.9, 0.5, 0.8, -3, 6.0, -1, 'saten', 0x4c5341); I.cubuk([-3, 5.8, -1], [-3, 3.4, -1], 0.02, 'metal', 0x8b8d86); I.simit(0.14, 0.035, -3, 3.3, -1, 'metal', 0xb9bcb6, { s: 12 });
    } });
  }

  _cevre(X, Z, Y) {
    const g = FUZE_USSU.g / 2, d = FUZE_USSU.d / 2; telOrgu(this, X - g, Z - d, X + g, Z - d); telOrgu(this, X + g, Z - d, X + g, Z + d); telOrgu(this, X + g, Z + d, X - g, Z + d); telOrgu(this, X - g, Z + d, X - g, Z + 5); telOrgu(this, X - g, Z - 5, X - g, Z - d);
    nizamiye(this, X - g, Z, -PI / 2, 'BOZKIR FÜZE ÜSSÜ'); for (const [a, c, r] of [[-1, -1, PI], [1, -1, PI], [1, 1, 0], [-1, 1, 0]]) kuleDik(this, X + a * (g - 3), Z + c * (d - 3), r);
    for (const [px, pz, r] of [[-22, -8, 0], [-6, 8, PI], [28, 8, PI], [8, -7, 0], [46, -4, 0]]) projektor(this, X + px, Z + pz, 9, r);
    donatim(this, X - 12, Z + 12, (b, K) => { K.it(0, 0.05, 0); A.askeriKamyon(K, 'FÜZ 201'); K.cek(); b.carp(0, 1.4, 0, 2.4, 2.8, 6.6); }, { y: Y, aci: 0.5 }); donatim(this, X - 46, Z + 9, (b, K) => { K.it(0, 0.05, 0); A.cip(K, 'FÜZ 114'); K.cek(); b.carp(0, 0.95, 0, 1.6, 1.9, 3.5); }, { y: Y, aci: PI / 2 });
    /* yakıt tankı ve yangın köşesi */ donatim(this, X + 45, Z + 34, (b, K) => { K.silindir(1.3, 1.3, 5, 0, 1.7, 0, 'saten', 0xd6d4cb, { rz: PI / 2, s: 22 }); for (const s of [-1, 1]) { K.kure(1.3, s * 2.5, 1.7, 0, 'saten', 0xd6d4cb, { o: [0.35, 1, 1], s: 18 }); K.kutu(0.4, 0.9, 2.0, s * 1.6, 0.4, 0, 'beton', 0xa39f93); } K.torna([[1.31, -0.1], [1.31, 0.1]], 0, 1.7, 0, 'saten', 0xc22a1e, { rz: PI / 2, s: 22 }); b.carp(0, 1.5, 0, 6, 3, 2.6); for (let i = 0; i < 3; i++) { K.silindir(0.12, 0.12, 0.55, -4 + i * 0.35, 0.4, 2, 'saten', 0xc22a1e, { s: 10 }); K.kure(0.12, -4 + i * 0.35, 0.68, 2, 'saten', 0xc22a1e, { s: 10 }); } }, { y: Y });
    void KOYU; void zeminKaydi; void yagliBoya;
  }
  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { const m = e.konum.distanceToSquared(k); if (m < e.yaricap ** 2 && m < u && Math.abs(e.konum.y - k.y) < 2) { u = m; en = e; } } return en; }
  guncelle(dt) { this.radar.guncelle(dt); }
}

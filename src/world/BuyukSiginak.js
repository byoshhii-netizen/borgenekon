/* ============================================================
   BuyukSiginak.js — TOPRAK ÖRTÜLÜ BÜYÜK SIĞINAKLAR

   Aynı beton kabuk, iki ayrı hayat:
     HALK   kasabanın doğusunda. Yatakhaneler, aşevi, revir,
            çocuk odası, telsiz odası, ağıl, jeneratör, duş.
     ASKER  köyün batısında. Koğuşlar, yemekhane, revir, spor ve
            oyun salonu, harekât odası, cephanelik, hücreler.

   Yerel eksen: x boyuna, +Z giriş. Odalar kapısız geçitlerle
   bağlanır (kalabalık takılmaz), dışarıya tek yol çelik kapıdır.
   Üstü araziyle aynı malzemeyle örtülü tepedir.
   ============================================================ */
import * as THREE from 'three';
import { Yapi, YON, zeminKaydi, donatim } from './Mimar.js';
import * as E from './Esya.js';
import { esyaYaz } from './EsyaKaydi.js';
import { SiginakKapisi } from './BunkerKapisi.js';
import { HALK_SIGINAGI } from './YerPlani.js';

const PI = Math.PI, G = 44, D = 24, H = 3.1, BT = 0xb3ada0, KOYU = 0x8b8779;
export const BUYUK_SIGINAKLAR = [
  { no: 4, tur: 'halk', ad: 'HALK SIĞINAĞI', x: HALK_SIGINAGI.x, z: HALK_SIGINAGI.z, aci: -PI / 2 },
  { no: 5, tur: 'asker', ad: 'ANA KIŞLA SIĞINAĞI', x: -138, z: 65, aci: PI / 2 }
];
export const SIGINAK_DUZLUK = BUYUK_SIGINAKLAR.map((s) => ({ x: s.x, z: s.z, yarimG: 19, yarimD: 28, gecis: 14 }));

/** Verilen nokta büyük sığınaklardan birinin içinde mi? */
export function buyukSiginakta(L, x, y, z) {
  for (const s of L ?? []) { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.aci), n = Math.sin(s.aci), lx = dx * c - dz * n, lz = dx * n + dz * c; if (Math.abs(lx) < G / 2 && lz > -D / 2 && lz < D / 2 + 0.1 && y > s.y - 1 && y < s.y + H + 0.6) return s; } return null;
}

export class BuyukSiginak {
  constructor(S, t) {
    this.S = S; Object.assign(this, t); this.asker = t.tur === 'asker'; this.yerler = []; const b = this.b = new Yapi(S, { x: t.x, z: t.z, aci: t.aci, g: G, d: D, y: S.arazi.yukseklik(t.x, t.z) + 0.12, ad: 'buyuksiginak', gorus: 34 }); this.y = b.y0; this.K = b.d; this.I = b.i;
    this._kabuk(); this._lambalar(); this._salon(); this._kogus(-1); this._kogus(1); this._revir(); this._mutfak(); this._makine(); this._dus(); this.asker ? (this._hucre(), this._harekat(), this._cephanelik()) : (this._agil(), this._telsizOdasi(), this._cocuk());
    this._giris(); this._tepe(); b.g = 1; b.bitir(); this.disi = b.dunya(0, 0, D / 2 + 9); this.onu = b.dunya(0, 0, D / 2 + 3.2); this.esik = b.dunya(0, 0, D / 2 - 2); this.salon = b.dunya(0, 0, 0);
  }
  yer(x, z, yaw = 0, otur = false) { this.yerler.push({ konum: this.b.dunya(x, otur ? 0.45 : 0, z), yaw: this.aci + yaw, otur, dolu: null }); }
  carp(x, z, g, h, d) { this.b.carp(x, h / 2, z, g, h, d, { esya: true }); }

  _kabuk() {
    const { b, K } = this, W = { dis: BT, ic: this.asker ? 0xb9b8a6 : 0xd0c8b4, tur: 'beton', icTur: 'boya', k: 0.26, h: H, dip: 0.84 }, IC = { ...W, dis: W.ic, tur: 'boya', k: 0.22 }, bos = (m, g = 1.5, ust = 2.3) => ({ tur: 'bos', m, g, ust, kasa: 0x59634a });
    b.temel({ tur: 'beton', renk: KOYU, zemin: 'karo', zeminRenk: this.asker ? 0x9a978a : 0xb2ab9c, tavan: H + 0.3 });
    b.kat(0, H, { on: [{ tur: 'bos', m: 0, g: 2.8, ust: 2.5 }] }, W); K.kutu(G + 0.6, 0.5, D + 0.6, 0, H + 0.25, 0, 'beton', 0xb4b0a2); K.kutu(G - 0.4, 0.03, D - 0.4, 0, H - 0.012, 0, 'boya', 0xe9e5d8, { atla: 'ust' }); b.carp(0, H + 0.25, 0, G + 0.6, 0.5, D + 0.6, { tavan: true });
    for (const s of [-1, 1]) { b.duvar({ ...IC, x: s * 10, z: 0, yon: YON.sag, uzun: D - 0.5, ac: [bos(3, 1.9), bos(-7, 1.7)] }); b.duvar({ ...IC, x: s * 16, z: 2, yon: 0, uzun: 11.6 }); b.duvar({ ...IC, x: s * 3, z: 9, yon: YON.sag, uzun: 5.7 }); }
    b.duvar({ ...IC, x: 0, z: -6, yon: 0, uzun: 19.8, ac: [bos(-7, 1.3), bos(-0.8, 1.3), bos(6.2, 1.6)] }); b.duvar({ ...IC, x: 0, z: 6, yon: 0, uzun: 19.8, ac: [bos(-6.5, 1.4), bos(0, 3.2, 2.5), bos(6.5, 1.4)] });
    for (const x of [-4, 2.5]) b.duvar({ ...IC, x, z: -9, yon: YON.sag, uzun: 5.7 });
    /* kirişler, sütunlar, borular, boya kuşağı */
    for (let i = 0; i < 9; i++) K.kutu(0.3, 0.26, D - 0.5, -20 + i * 5, H - 0.13, 0, 'beton', 0xa8a394); for (const x of [-5, 5]) for (const z of [-2.6, 2.6]) { K.kutu(0.5, H, 0.5, x, H / 2, z, 'beton', 0xa8a394, { dip: 0.8 }); K.kutu(0.54, 1.1, 0.54, x, 0.56, z, 'saten', this.asker ? 0x59634a : 0x4f7a86); b.carp(x, 1.5, z, 0.54, 3, 0.54); }
    const kus = this.asker ? 0x6b7552 : 0x5f8b96; for (const s of [-1, 1]) { K.kutu(0.012, 1.0, 12, s * 9.88, 0.55, -3 + (s > 0 ? 0 : 0), 'saten', kus, { atla: s > 0 ? 'sag' : 'sol' }); for (const z of [-5.86, 5.86]) for (const [a, c] of [[-9.8, -7.8], [-5.7, -2], [2, 5.4], [7.4, 9.8]]) K.kutu(c - a, 1.0, 0.012, (a + c) / 2, 0.55, z, 'saten', kus); }
    for (const [z, r, k] of [[-5.5, 0.09, 0x8a4a34], [-5.25, 0.06, 0x6f7f86], [5.5, 0.08, 0x9aa09c]]) K.cubuk([-21.6, H - 0.42, z], [21.6, H - 0.42, z], r, 'metal', k, { s: 10 }); K.kutu(38, 0.4, 0.6, 0, H - 0.48, 1.7, 'metal', 0x9aa09c); for (let i = 0; i < 9; i++) { K.kutu(0.06, 0.44, 0.64, -18 + i * 4.5, H - 0.48, 1.7, 'metal', 0x7d837f); K.kutu(0.7, 0.014, 0.42, -16 + i * 4.1, H - 0.69, 1.7, 'duz', 0x232622); }
    /* yön şeritleri zeminde */ for (const [z, r] of [[0.9, 0xd9b33a], [1.15, 0x4f8a5a]]) for (const s of [-1, 1]) K.kutu(7, 0.004, 0.1, s * 6.4, 0.004, z, 'saten', r); K.kutu(0.1, 0.004, 8, 1.3, 0.004, 7, 'saten', 0xd9b33a);
  }
  _lamba(x, z, guc = 17, m = 12) { const K = this.K; K.kutu(1.5, 0.06, 0.24, x, H - 0.3, z, 'saten', 0x59634a); K.kutu(1.36, 0.03, 0.13, x, H - 0.34, z, 'isik', 0xfff0d6); return this.b.isik(x, H - 0.55, z, { guc, menzil: m, renk: 0xffe4bc }); }
  _lambalar() { this.lamba = [[-5, 0], [0, 0], [5, 0], [0, 4], [0, 9], [-16, -8], [-16, -2], [16, -8], [16, -2], [-16, 7], [16, 7], [-7, -9], [-1, -9], [6.2, -9], [-6.5, 9], [6.5, 9]].map(([x, z]) => this._lamba(x, z)); }
  /** Oda tabelası: geçidin üstünde. */
  _ad(x, z, ry, ad, zemin = '#26301f') { const K = this.K; K.it(x, 0, z, ry); this.b.tabela(K, 0, 2.58, 0.0, 1.7, 0.28, ad, { lamba: false, zemin, yazi: '#f3ecd2', kenar: '#d9b05a' }); K.cek(); }

  /* ---------------- ana salon ---------------- */
  _salon() {
    const { b, I } = this; const masa = (x, z, ust) => { E.masa(b, x, z, 0, { g: 2.4, d: 0.9, renk: this.asker ? 0x6e7652 : 0x9a7a52, ust }); for (const s of [-1, 1]) { E.bank(b, x, z + s * 0.78, 0, { g: 2.2 }); for (const q of [-0.7, 0, 0.7]) this.yer(x + q, z + s * 0.78, s > 0 ? PI : 0, true); } };
    masa(-7.6, -3.2, (Q, y) => { for (const [a, c] of [[-0.6, 0.2], [0.5, -0.2], [0, 0.25]]) E.cayBardagi(Q, a, y, c); E.ekmek(Q, 0.2, y, 0, 0.3, 0.9); }); masa(-7.6, 3.4, (Q, y) => { E.caydanlik(Q, 0, y, 0, 1); for (const a of [-0.8, 0.8]) E.cayBardagi(Q, a, y, 0.1); }); masa(7.4, -3.2, (Q, y) => { for (let i = 0; i < 6; i++) Q.kutu(0.06, 0.002, 0.09, -0.3 + i * 0.09, y + 0.002, 0.1 - (i % 2) * 0.2, 'saten', i % 2 ? 0xf2ead6 : 0xc9382e, { ry: i * 0.7 }); });
    /* satranç ve okey masası */ E.masa(b, 7.4, 3.4, 0, { g: 0.95, d: 0.95, renk: 0x7a4e2c, ust: (Q, y) => { for (let i = 0; i < 64; i++) Q.kutu(0.07, 0.006, 0.07, -0.245 + (i % 8) * 0.07, y + 0.004, -0.245 + (i >> 3) * 0.07, 'cila', ((i % 8) + (i >> 3)) % 2 ? 0x3a2413 : 0xe8d9b4); for (let i = 0; i < 24; i++) Q.torna([[0.02, 0], [0.012, 0.03], [0.018, 0.05], [0.001, 0.065 + (i % 3) * 0.012]], -0.245 + (i % 8) * 0.07, y + 0.007, i < 8 ? -0.245 : i < 16 ? 0.245 : (i % 2 ? -0.105 : 0.105), 'cila', i % 2 ? 0x20140c : 0xf0e6cc, { s: 8 }); esyaYaz(b, Q, 'oyun', [0, y, 0], { oyun: 'satranc', menzil: 2.2 }); } }); for (const s of [-1, 1]) { E.sandalye(b, 7.4, 3.4 + s * 0.85, s > 0 ? PI : 0); this.yer(7.4, 3.4 + s * 0.85, s > 0 ? PI : 0, true); }
    E.tv(b, 0, -5.4, 0); for (let r = 0; r < 2; r++) { E.bank(b, 0, -2.9 + r * 1.1, 0, { g: 3 }); for (const q of [-1, 0, 1]) this.yer(q, -2.9 + r * 1.1, PI, true); }
    E.haritaPanosu(I, -2.9, 1.7, -5.86, 0, 1.5); E.saat(I, 2.6, 2.1, -5.86, 0);
    for (const [x, z, a] of [[-9.2, 0, PI / 2], [9.2, 0, -PI / 2], [-3.4, 4.8, 0.4], [3.4, 4.9, -0.5], [-2.5, 1.6, 1], [2.6, 1.8, -1], [-3.6, -0.6, 0.6], [3.6, -0.4, 2]]) this.yer(x, z, a);
    /* su sebili, yangın dolabı, duyuru panosu */ I.kutu(0.36, 1.0, 0.34, -9.6, 0.5, 5.4, 'saten', 0xe9ebe6); I.torna([[0.13, 0], [0.14, 0.06], [0.14, 0.34], [0.06, 0.42]], -9.6, 1.0, 5.4, 'cam', 0x9fc8d8, { s: 14, alfa: 0.5 }); this.carp(-9.6, 5.4, 0.4, 1.4, 0.4); I.kutu(0.5, 0.7, 0.16, 9.76, 1.4, 5.0, 'saten', 0xb3261c, { ry: PI / 2 });
    this._ad(-9.86, -3, PI / 2, this.asker ? '1. KOĞUŞ' : 'YATAKHANE A'); this._ad(9.86, -3, -PI / 2, this.asker ? '2. KOĞUŞ' : 'YATAKHANE B'); this._ad(-9.86, 7, PI / 2, 'REVİR', '#8a1d1a'); this._ad(9.86, 7, -PI / 2, this.asker ? 'YEMEKHANE' : 'AŞEVİ'); this._ad(-7, -5.86, 0, 'JENERATÖR', '#5a4a1a'); this._ad(-0.8, -5.86, 0, 'DUŞ · WC', '#1f3f4f'); this._ad(6.2, -5.86, 0, this.asker ? 'HÜCRELER' : 'AĞIL · KİLER'); this._ad(-6.5, 5.86, PI, this.asker ? 'HAREKÂT ODASI' : 'TELSİZ ODASI'); this._ad(6.5, 5.86, PI, this.asker ? 'CEPHANELİK' : 'ÇOCUK ODASI', this.asker ? '#6d1a16' : '#2f6a4a');
  }
  /* ---------------- koğuş ---------------- */
  _kogus(s) {
    const { b } = this, R = [0x59603f, 0x6b5a4a, 0x4a5a66][s > 0 ? 1 : 0]; for (let i = 0; i < 5; i++) for (const [z, r] of [[-10.6, 0], [-5.4, PI]]) { if (i === 0 && z > -6) continue; E.ranza(b, s * (12.4 + i * 1.95), z, r, { sandik: false, renk: R }); this.yer(s * (12.4 + i * 1.95), z + (r ? 1.5 : 1.6), r, false); }
    if (s > 0) b.etkilesim('tulum', s * 20.4, 0, -1.4, 1.9, 'KORUYUCU GİYSİ'); b.etkilesim('yatak', s * 16.3, 0, -8, 2.4, 'UYU', { yaw: this.aci, siginak: true }); E.askerDolabi(b, s * 21.4, -1.4, s > 0 ? -PI / 2 : PI / 2, 5); for (const z of [0.6]) { E.sedir?.(b, s * 15.6, z + 0.6, PI, { g: 3 }); for (const q of [-1, 0, 1]) this.yer(s * 15.6 + q * 0.9, z + 0.5, PI, true); }
    E.masa(b, s * 15.6, -1.4, 0, { g: 1.3, d: 0.7, ust: (Q, y) => { Q.kutu(0.2, 0.03, 0.14, 0.2, y + 0.015, 0, 'saten', 0x7a2f28); esyaYaz(b, Q, 'kitap', [0.2, y, 0], { menzil: 2 }); E.cayBardagi(Q, -0.3, y, 0.1); } }); this.yer(s * 18.6, -2.2, 0.8); this.yer(s * 12.2, 0.4, 2.4);
  }
  _revir() { const { b } = this; for (let i = 0; i < 3; i++) E.hastaYatagi(b, -20.4, 4 + i * 2.6, 0, { renk: 0x6b7150 }); E.ilacDolabi(b, -13.4, 11.5, PI); E.lavabo(b, -11.4, 11.5, PI); E.masa(b, -15.6, 11.2, PI, { g: 1.3, d: 0.6, renk: 0xcfd3d0, ust: (Q, y) => { Q.kutu(0.9, 0.006, 0.4, 0, y + 0.004, 0, 'kumas', 0x7fb0a4); for (let i = 0; i < 6; i++) Q.kutu(0.012, 0.006, 0.15, -0.3 + i * 0.1, y + 0.012, 0, 'metal', 0xd7dad8); } }); E.bank(b, -14.6, 2.6, 0, { g: 2.4 }); for (const q of [-0.7, 0.7]) this.yer(-14.6 + q, 2.6, 0, true); this.yer(-17.4, 7, -PI / 2); this.doktorYeri = this.b.dunya(-15, 0, 8.6); }
  _mutfak() {
    const { b } = this; E.mutfak(b, 19.6, 11.5, PI, { g: 3.6 }); E.buzdolabi(b, 17.2, 11.5, PI); E.tezgah(b, 16.4, 9.2, PI, 3.6, { h: 1.0, renk: 0x6e7652, uste: (Q, y) => { for (const x of [-1.2, -0.3]) { Q.torna([[0.24, 0], [0.26, 0.05], [0.26, 0.34], [0.24, 0.36]], x, y, 0, 'metal', 0xb9bdba, { s: 20 }); Q.silindir(0.25, 0.25, 0.02, x, y + 0.37, 0, 'metal', 0x9fa3a0, { s: 20 }); } for (let i = 0; i < 5; i++) E.tabak(Q, 0.6 + (i % 2) * 0.3, y + 0.012 * i, 0.05, 0.1); E.ekmek(Q, 1.35, y, 0, 0.2, 1); } }); E.ocak?.(b, 0, 0);
    for (const x of [13, 17.6]) { E.masa(b, x, 5.2, 0, { g: 2.6, d: 0.85, renk: 0x8a7a5a, ust: (Q, y) => { for (const q of [-0.8, 0, 0.8]) { E.tabak(Q, q, y, 0.15); E.cayBardagi(Q, q + 0.2, y, -0.12); } } }); for (const s of [-1, 1]) { E.bank(b, x, 5.2 + s * 0.74, 0, { g: 2.4 }); for (const q of [-0.7, 0.7]) this.yer(x + q, 5.2 + s * 0.74, s > 0 ? PI : 0, true); } }
    for (let i = 0; i < 3; i++) E.raf(b, 21.5, 3.4 + i * 1.7, -PI / 2, { g: 1.6, h: 2.1, d: 0.46, demir: true, n: 4, icerik: (Q, y, k, g) => { for (let j = 0; j < 6; j++) Q.silindir(0.07, 0.07, 0.17, -g / 2 + 0.14 + j * 0.24, y + 0.085, 0, 'saten', [0xb3452e, 0x4f7a4a, 0xc9a23a, 0x3f6a8a][(j + k + i) % 4], { s: 12 }); } }); for (let i = 0; i < 4; i++) E.cuval(b, 11.2 + (i % 2) * 0.8, 11.2 - (i >> 1) * 0.6, 0.3 * i, {}); this.asciYeri = this.b.dunya(16.4, 0, 10.4);
  }
  _makine() {
    const { b, I, K } = this; for (const z of [-10.6, -8.4]) { I.kutu(1.9, 1.15, 0.95, -8.2, 0.7, z, 'saten', 0x59703f); I.kutu(2.0, 0.14, 1.05, -8.2, 0.08, z, 'metal', 0x2d3028); for (let i = 0; i < 8; i++) I.kutu(0.03, 0.7, 0.9, -9.12 + i * 0.09, 0.75, z, 'duz', 0x1d201b); I.kutu(0.5, 0.4, 0.04, -7.7, 0.95, z + 0.5, 'saten', 0x2a2d30); for (let i = 0; i < 3; i++) I.silindir(0.05, 0.05, 0.02, -7.86 + i * 0.16, 1.02, z + 0.53, 'isik', [0x4fe07a, 0xffd24a, 0x4fe07a][i], { rx: PI / 2, s: 12 }); I.cubuk([-9, 1.3, z], [-9, H - 0.2, z], 0.07, 'metal', 0x8d928d); this.carp(-8.2, z, 2, 1.4, 1.05); }
    for (let i = 0; i < 3; i++) E.varil(b, -4.7, -11.3 + i * 0.75, { renk: 0x8a4a2a }); K.silindir(0.75, 0.75, 1.9, -5.4, 1.1, -7.2, 'metal', 0x6f7f86, { s: 22 }); this.carp(-5.4, -7.2, 1.5, 2, 1.5); this.teknikYeri = b.dunya(-6.4, 0, -8.2);
  }
  _dus() { const { b, I, K } = this; for (let i = 0; i < 4; i++) { const x = -3.4 + i * 1.5; K.kutu(0.05, 2.1, 1.5, x + 0.75, 1.05, -11.1, 'saten', 0x8fa9ae); if (i < 2) E.alaturka(b, x, -11.3); else { I.cubuk([x, 2.3, -11.7], [x, 2.3, -11.3], 0.02, 'metal', 0xb9bdba); I.torna([[0.02, 0.08], [0.1, 0]], x, 2.2, -11.3, 'metal', 0xb9bdba, { s: 14 }); } } for (const z of [-9.4, -8.3, -7.2]) E.lavabo(b, 2.1, z, -PI / 2); I.kutu(0.01, 0.9, 3.0, 2.37, 1.6, -8.3, 'parlak', 0xa9bcc2); }

  /* ---------------- halk ---------------- */
  _agil() {
    const { b, K, I } = this; K.kutu(4.6, 0.03, 4.6, 6.8, 0.015, -9.3, 'kumas', 0xb89a55); for (const z of [-7.6]) for (const y of [0.4, 0.8]) K.kutu(3.6, 0.08, 0.06, 7.8, y, z, 'tahta', 0x7a5a38); for (const x of [6, 7.8, 9.6]) K.kutu(0.1, 1.0, 0.1, x, 0.5, -7.6, 'tahta', 0x6a4c2e); b.carp(7.8, 0.5, -7.6, 3.6, 1, 0.12, { esya: true });
    I.kutu(1.8, 0.35, 0.5, 8.8, 0.2, -11.4, 'tahta', 0x6a4c2e); I.kutu(1.7, 0.1, 0.4, 8.8, 0.36, -11.4, 'kumas', 0xa9a040); for (let i = 0; i < 3; i++) I.kutu(0.9, 0.45, 0.5, 3.4, 0.25 + i * 0.46, -11.4, 'kumas', 0xc2a24e, { ry: i * 0.05 }); this.carp(3.4, -11.4, 1, 1.4, 0.6); for (let i = 0; i < 4; i++) E.cuval(b, 3.2 + (i % 2) * 0.1, -9.6 + i * 0.55, 0.2 * i, {}); this.agil = [[7, -9.2], [8.4, -10], [9, -8.6], [6.4, -10.4], [7.8, -8.4], [5.4, -9.4], [8.8, -11], [6, -8.4]].map(([x, z]) => b.dunya(x, 0, z));
  }
  _telsizOdasi() { const { b, I } = this; E.telsizMasasi(b, -6.6, 11.3, PI); E.sandalye(b, -6.6, 10.5, 0); E.dosyaDolabi(b, -3.6, 11.4, PI); E.haritaPanosu(I, -9.86, 1.7, 9, PI / 2, 1.7); for (let i = 0; i < 4; i++) { I.kutu(0.62, 0.46, 0.06, -8.9 + (i % 2) * 0.7, 1.35 + (i >> 1) * 0.55, 11.7, 'saten', 0x1d1f21, { ry: PI }); I.kutu(0.54, 0.38, 0.01, -8.9 + (i % 2) * 0.7, 1.35 + (i >> 1) * 0.55, 11.665, 'isik', 0x3f6a72); } this.telsizci = this.b.dunya(-6.6, 0, 9.9); }
  _cocuk() {
    const { b, I } = this; I.kutu(5, 0.012, 4.2, 6.5, 0.007, 9.2, 'kumas', 0x3f7a6a); for (let i = 0; i < 9; i++) I.kutu(0.5, 0.014, 0.5, 4.8 + (i % 3) * 1.1, 0.009, 8 + ((i / 3) | 0) * 1.1, 'kumas', [0xd9a23a, 0xc9503a, 0x4f7ab0][i % 3]); E.masa(b, 8.6, 9, PI / 2, { g: 1.6, d: 0.7, h: 0.55, renk: 0xd9a23a, ust: (Q, y) => { for (let i = 0; i < 6; i++) Q.kutu(0.18, 0.004, 0.24, -0.6 + i * 0.24, y + 0.003, (i % 2) * 0.2 - 0.1, 'saten', 0xf6f1e2, { ry: i * 0.4 }); for (let i = 0; i < 5; i++) Q.cubuk([-0.4 + i * 0.12, y + 0.01, 0.2], [-0.3 + i * 0.12, y + 0.01, 0.28], 0.006, 'saten', [0xc9382e, 0x3f8a4a, 0x3a5fa8, 0xe0b53a, 0x8a4aa0][i]); esyaYaz(b, Q, 'oyun', [0, y, 0], { oyun: 'resim', menzil: 2 }); } });
    for (let i = 0; i < 8; i++) I.kutu(0.16, 0.16, 0.16, 4.4 + (i % 3) * 0.17, 0.1 + ((i / 3) | 0) * 0.165, 10.6, 'saten', [0xc9382e, 0x3f8a4a, 0x3a5fa8, 0xe0b53a][i % 4], { ry: i * 0.2 }); I.kure(0.14, 5.8, 0.15, 8.0, 'saten', 0xc9503a, { s: 16 }); E.raf(b, 9.5, 11.5, PI, { g: 0.9, h: 1.3, icerik: (Q, y, k, g) => { for (let j = 0; j < 9; j++) Q.kutu(0.05, 0.2, 0.14, -g / 2 + 0.08 + j * 0.075, y + 0.1, 0, 'saten', [0x7a2f28, 0x2f4a6a, 0x5a6a3a, 0xc9a23a][(j + k) % 4]); if (k === 1) esyaYaz(b, Q, 'kitap', [0, y, 0.1], { menzil: 2 }); } });
    for (const [x, z, y] of [[5, 8.2, 0.3], [6.2, 9.8, 2], [7, 8.6, -1.4]]) this.yer(x, z, y); this.ogretmen = b.dunya(5.2, 0, 10.4);
  }
  /* ---------------- asker ---------------- */
  _hucre() {
    const { b, K, I } = this; this.hucreler = []; for (const [i, x] of [4.4, 8].entries()) { for (let q = 0; q < 17; q++) K.cubuk([x - 1.7 + q * 0.21, 0, -8.4], [x - 1.7 + q * 0.21, 2.5, -8.4], 0.02, 'metal', 0x4b4f4a, { s: 6 }); for (const y of [0.05, 1.2, 2.5]) K.kutu(3.5, 0.06, 0.06, x, y, -8.4, 'metal', 0x4b4f4a); b.carp(x, 1.25, -8.4, 3.5, 2.5, 0.12, { mermiGecer: true }); I.kutu(1.9, 0.1, 0.75, x, 0.5, -11.4, 'kumas', 0x6b7150); I.kutu(2, 0.08, 0.8, x, 0.42, -11.4, 'metal', 0x4b4f4a); this.carp(x, -11.4, 2, 0.6, 0.8); this.hucreler.push({ konum: b.dunya(x + 0.2, 0, -9.9), yaw: this.aci, no: i + 1 }); } K.kutu(0.1, 2.6, 3.4, 6.2, 1.3, -10.1, 'beton', KOYU); b.carp(6.2, 1.3, -10.1, 0.12, 2.6, 3.4); this.gardiyan = b.dunya(3.4, 0, -7.2);
  }
  _harekat() {
    const { b, I } = this; E.masa(b, -6.6, 9.2, 0, { g: 2.6, d: 1.5, renk: 0x5e6846, ust: (Q, y) => { Q.yaprak(2.3, 1.3, 0, y + 0.006, 0, 'atlas', 0xffffff, { rx: -PI / 2, uv: E.haritaUV() }); for (let i = 0; i < 7; i++) Q.kutu(0.06, 0.05, 0.06, -0.9 + i * 0.3, y + 0.03, Math.sin(i * 2) * 0.4, 'saten', i % 2 ? 0xb3261c : 0x3a5fa8); } }); E.telsizMasasi(b, -9.4, 9.6, PI / 2); E.dosyaDolabi(b, -3.6, 11.4, PI); E.haritaPanosu(I, -6.6, 1.75, 11.72, PI, 2); b.etkilesim('makam', -6.6, 0, 7.9, 1.9, 'MAKAM MASASI · MEKTUPLAR VE EMİRLER'); this.yer(-6.6, 10.6, PI); this.generalYeri = b.dunya(-4.4, 0, 9.1);
  }
  _cephanelik() { const { b } = this; for (let i = 0; i < 3; i++) E.cephaneSandigi(b, 9.4, 7.4 + i * 1.3, -PI / 2, { kat: 3 }); E.tufekRafi(b, 6.4, 11.6, PI, 9); E.cephaneSandigi(b, 3.8, 11.2, PI, { kat: 2, renk: 0x6a6440 }); b.etkilesim('ganimet', 7.6, 0, 9.4, 2.2, 'CEPHANE AL'); /* spor köşesi salonda */ const I = this.I; I.cubuk([-4, H - 0.2, 4.6], [-4, 2.0, 4.6], 0.02, 'metal', 0x2d3028); I.torna([[0.02, 1.2], [0.2, 1.12], [0.21, 0.1], [0.16, 0]], -4, 0.8, 4.6, 'saten', 0x7a2f28, { s: 18 }); I.it(-4, 0, 4.6); esyaYaz(b, I, 'oyun', [0, 1.3, 0], { oyun: 'torba', menzil: 2.2 }); I.cek(); this.carp(-4, 4.6, 0.45, 2, 0.45); I.silindir(0.23, 0.23, 0.04, 9.84, 1.73, 1.9, 'saten', 0x1d1e1f, { rz: PI / 2, s: 26 }); I.silindir(0.2, 0.2, 0.045, 9.838, 1.73, 1.9, 'saten', 0xe8d9b4, { rz: PI / 2, s: 26 }); I.silindir(0.1, 0.1, 0.05, 9.836, 1.73, 1.9, 'saten', 0x3f7a4a, { rz: PI / 2, s: 22 }); I.silindir(0.03, 0.03, 0.055, 9.834, 1.73, 1.9, 'saten', 0xc9382e, { rz: PI / 2, s: 14 }); I.it(9.8, 0, 1.9); esyaYaz(b, I, 'oyun', [0, 1.7, 0], { oyun: 'dart', menzil: 3.4 }); I.cek(); }

  /* ---------------- giriş ---------------- */
  _giris() {
    const { b, K } = this, z0 = D / 2, L = 5; /* arındırma holü */ for (const s of [-1, 1]) { K.cubuk([s * 2.7, 2.2, z0 - 4.6], [s * 2.7, 2.2, z0 - 1.4], 0.04, 'metal', 0x6f7f86); for (let i = 0; i < 3; i++) K.torna([[0.02, 0.07], [0.09, 0]], s * 2.55, 2.1, z0 - 4.2 + i * 1.2, 'metal', 0xb9bdba, { s: 12, rz: s * 0.8 }); } K.kutu(4.4, 0.012, 3, 0, 0.008, z0 - 3, 'metal', 0x55584f);
    /* tünel */ for (const s of [-1, 1]) { K.kutu(0.7, 3.5, L, s * 2.0, 1.6, z0 + L / 2, 'beton', BT, { dip: 0.75 }); b.carp(s * 2.0, 1.6, z0 + L / 2, 0.7, 3.6, L); for (let i = 0; i < 9; i++) K.kutu(0.02, 0.24, 0.26, s * 1.645, 0.4, z0 + 0.6 + i * 0.5, 'saten', i % 2 ? 0x1c1c1a : 0xd9a52e); /* kanat duvarları */ for (let i = 0; i < 4; i++) { const h = 5.1 - i * 1.15; K.kutu(0.5, h + 0.6, 1.5, s * 6.3, h / 2 - 0.3, z0 + 0.55 + i * 1.45, 'beton', KOYU, { dip: 0.7 }); b.carp(s * 6.3, h / 2, z0 + 0.55 + i * 1.45, 0.5, h, 1.5); } K.kutu(4.2, 5.3, 0.6, s * 4.4, 2.35, z0 + 0.45, 'beton', BT, { dip: 0.74 }); b.carp(s * 4.4, 2.5, z0 + 0.45, 4.2, 5.2, 0.6); for (let i = 0; i < 4; i++) K.kutu(0.05, 5.0, 0.04, s * (2.9 + i * 1.05), 2.3, z0 + 0.77, 'beton', KOYU); }
    K.kutu(4.8, 2.0, 0.6, 0, 4.0, z0 + 0.45, 'beton', BT); K.kutu(4.8, 0.45, L + 0.3, 0, 3.1, z0 + L / 2, 'beton', 0xb4ae9e); b.carp(0, 3.1, z0 + L / 2, 4.8, 0.45, L + 0.3, { tavan: true }); K.kutu(13.2, 0.18, 1.1, 0, 5.05, z0 + 0.45, 'beton', 0xc2bcac); K.kutu(3.4, 0.3, L + 1.6, 0, -0.13, z0 + L / 2 + 0.8, 'beton', 0x8f8a7c); b.sahip.icZeminler.push(zeminKaydi(...(({ x, z }) => [x, z])(b.dunya(0, 0, z0 + L / 2 + 0.8)), this.aci, 1.7, L / 2 + 0.8, b.y0 + 0.02, b.y0 + 2.8, { basamak: true }));
    K.it(0, 0, z0 + L + 0.16); b.tabela(K, 0, 3.12, 0, 4.4, 0.5, this.ad, { alt: this.asker ? 'KORHARTU KARA KUVVETLERİ' : 'KORHARTU SİVİL SAVUNMA', boy: 84, zemin: this.asker ? '#26301f' : '#1f3f4f', kenar: '#d9b05a', lamba: false }); K.cek(); for (const s of [-1, 1]) { K.kutu(0.3, 0.12, 0.2, s * 1.2, 2.8, z0 + L - 0.4, 'saten', 0x3a3a36); K.kutu(0.24, 0.02, 0.15, s * 1.2, 2.73, z0 + L - 0.4, 'isik', 0xffe2b0); } b.isik(0, 2.5, z0 + 2.5, { guc: 14, menzil: 10, dis: true }); b.isik(0, 3.8, z0 + 7, { guc: 20, menzil: 14, dis: true }); K.kutu(1.4, 0.09, 0.24, 0, 4.4, z0 + 0.86, 'isik', 0xffe2b0);
    const g = new THREE.Group(); g.name = 'kapi'; g.rotation.y = PI / 2; g.position.set(0, 0, z0 + 0.1); b.grup.add(g); const k = this.kapi = new SiginakKapisi(g, { x: 0, kapiG: 2.76, kapiY: 2.44, no: this.no }); Object.assign(k, { ad: this.ad, buyuk: this, can: 900 }); this.S.carpisanlar.push(k.kutu);
    for (const s of [-1, 1]) { E.kumTorbasi(K, s * 4.4, b.arazi(s * 4.4, z0 + 7) - 0.04, z0 + 7, s * 0.25, 7, 5); b.carp(s * 4.4, 0.4, z0 + 7, 3.4, 0.9, 0.5); } this.nobetler = [b.dunya(-2.9, 0, z0 + 6.4), b.dunya(2.9, 0, z0 + 6.4)];
    /* hava bacaları ve anten tepenin üstünde */ for (const [x, z] of [[-14, -5], [-5, 3], [6, -6], [15, 2]]) { K.silindir(0.42, 0.46, 1.7, x, 5.4, z, 'metal', 0x8f948d, { s: 18 }); K.torna([[0.001, 0.4], [0.72, 0.06], [0.7, 0]], x, 6.4, z, 'metal', 0x7d827b, { s: 18 }); for (let i = 0; i < 3; i++) K.simit(0.45, 0.02, x, 5.6 + i * 0.22, z, 'duz', 0x2a2723, { rx: PI / 2, s: 18, k: 4 }); } K.cubuk([-9, 4.6, -3], [-9, 9.5, -3], 0.05, 'metal', 0x8f9490); for (let i = 0; i < 3; i++) K.cubuk([-9.5 + i * 0.1, 8 + i * 0.5, -3], [-8.5 - i * 0.1, 8 + i * 0.5, -3], 0.015, 'metal', 0x8f9490);
  }
  /** Toprak örtü: araziyle aynı malzeme, köşeleri pahlı tepe. */
  _tepe() {
    const b = this.b, X = 27.5, Z0 = -17.5, Z1 = 17.5, nx = 56, nz = 36, P = [], C = [], I = [], A = this.S.arazi, v = new THREE.Vector3(), say = (x, z) => Math.sin(x * 0.7 + z * 0.4) * 0.12 + Math.sin(x * 0.31 - z * 0.83 + 2) * 0.16, tepe = 5.0;
    for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) { const x = -X + 2 * X * i / nx, z = Z0 + (Z1 - Z0) * k / nz, dx = Math.max(0, Math.abs(x) - 22.6), dz = Math.max(0, Math.abs(z) - 12.6), u = Math.min(1, Math.hypot(dx, dz) / 4.8), s = 1 - u * u * (3 - 2 * u); b.grup.localToWorld(v.set(x, 0, z)); const y0 = A.yukseklik(v.x, v.z), y = s < 0.002 ? y0 - 1.1 : y0 - 1.1 * u * u * u + (b.y0 + tepe - y0) * s + say(x, z) * s; P.push(v.x, y, v.z); C.push(0, 0.62 + say(z, x), 2); }
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const x = -X + 2 * X * (i + 0.5) / nx, z = Z0 + (Z1 - Z0) * (k + 0.5) / nz; if (z > 12.4 && Math.abs(x) < 6.4) continue; const a = k * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, A.malzeme); m.name = 'siginak-tepesi'; m.receiveShadow = m.castShadow = true; m.userData.birlestirme = false; m.userData.yuzey = 'toprak'; this.S.nesne.add(m); this.tepeAg = m;
    /* yamaç basamak basamak engeldir */ for (const [p, h] of [[2.6, 1.7], [1.3, 3.2], [0.3, 4.9]]) { for (const s of [-1, 1]) b.carp(s * (22.3 + p / 2), h / 2, 0, p, h, D + p * 2); b.carp(0, h / 2, -(12.3 + p / 2), G + p * 2, h, p); for (const s of [-1, 1]) b.carp(s * (6.5 + (G / 2 + p - 6.5) / 2), h / 2, 12.3 + p / 2, G / 2 + p - 6.5, h, p); }
  }
}
export function cevreDonat(S, L) { for (const s of L) for (const q of [-1, 1]) { const p = s.b.dunya(q * 8.5, 0, D / 2 + 10); donatim(S, p.x, p.z, (b, K) => { K.kutu(0.5, 0.5, 0.5, 0, 0.02, 0, 'beton', 0xa9a294); K.cubuk([0, 0.2, 0], [0, 6.1, 0], 0.09, 'metal', 0x59605a, { r2: 0.055, s: 10 }); K.kutu(0.7, 0.1, 0.3, 0, 6.2, 0.2, 'saten', 0x4b514c); K.kutu(0.55, 0.03, 0.22, 0, 6.14, 0.2, 'isik', 0xffe2b0); b.carp(0, 3, 0, 0.24, 6, 0.24); b.isik(0, 5.7, 0.3, { guc: 24, menzil: 22, dis: true }); }, { aci: s.aci }); } }

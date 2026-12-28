/* ============================================================
   AskeriOkul.js — ACEMİ EĞİTİM OKULU (yalnız yapı)

   Kışlanın batısında tek katlı okul: on altı sıralı derslik, karşıda
   silah atölyesi, ortada koridor. Oturacak yerler, tahtanın önü ve
   kapı noktaları modes/Okul.js için dışarı verilir.
   ============================================================ */
import * as THREE from 'three';
import { Yapi, YON, donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { levha, bayrakDiregi, makamBayragi } from './AskeriYapilar.js';
import * as E from './Esya.js';

const PI = Math.PI;
export const OKUL_YER = { x: -76, z: 117, g: 20, d: 12.6 };

export class AskeriOkul {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'askeri-okul'; for (const k of ['carpisanlar', 'siperler', 'icZeminler', 'etkilesimler', 'kapilar', 'yolAlanlari', 'yetkiliYerleri']) this[k] = []; this.okul = true; this._kur(); donatimBitir(this, { ad: 'okul-donatim', gorus: 60 });
  }
  _kur() {
    const { x, z, g, d } = OKUL_YER, h = 3.4, k = 0.3, b = new Yapi(this, { x, z, g, d, ad: 'okul', gorus: 40 }), K = b.d, I = b.i, X = g / 2 - k, Z = d / 2 - k, IC = 0xe2dfcf, D = { dis: 0xd8cda9, ic: IC, k, etek: { h: 0.9, tur: 'tas', renk: 0x837b69 } }, P = (m, w = 1.7) => ({ tur: 'pencere', m, g: w, alt: 0.95, ust: 2.45, cerceve: 0x3f4a3f, sove: 0xb9b0a0, isikli: true }), kapi = (m, w, ek = {}) => ({ tur: 'kapi', m, g: w, ust: 2.45, kanat: 'demir', renk: 0x4b5a44, kasaRenk: 0x364134, ...ek });
    b.temel({ tur: 'beton', renk: 0x8f8c82, zemin: 'karo', zeminRenk: 0xb0a792, tavan: h }); b.kat(0, h, { on: [kapi(2.6, 1.9, { lamba: true, sacak: 'beton', tepe: 0.3 }), P(-7.6), P(-4.6), P(-1.6), P(7.0)], arka: [P(-7.0), P(-2.6, 1.3), P(1.6), P(4.6), P(7.6)], sag: [P(0)], sol: [P(-3.2), P(0), P(3.2)] }, D); b.basamak(2.6, d / 2 + 0.02, 0, 3.4, { sahanlik: 1.5 });
    /* koridor: derslik solda, atölye sağda */ const ic = { dis: IC, ic: IC, tur: 'boya', k: 0.15, dip: 0.94 }; b.duvar({ ...ic, x: 1.2, z: 0, yon: YON.sag, uzun: d - 2 * k, h, ac: [{ tur: 'kapi', ic: true, m: -3.6, g: 1.15, ust: 2.2, kanat: 'tahta', renk: 0x7a5a38, kasaRenk: 0x5a4028 }] }); b.duvar({ ...ic, x: 4.0, z: 0, yon: YON.sag, uzun: d - 2 * k, h, ac: [{ tur: 'kapi', ic: true, m: -3.4, g: 1.3, ust: 2.2, kanat: 'demir', renk: 0x59664f, kasaRenk: 0x3f4a39 }] });
    /* derslik: tahta batı duvarında, sıralar doğuya doğru dizili */
    const tx = -X; I.kutu(0.05, 1.35, 4.2, tx + 0.04, 1.75, 0, 'cila', 0x5a4028); I.kutu(0.02, 1.2, 4.0, tx + 0.075, 1.75, 0, 'duz', 0x1f3a2c); I.kutu(0.10, 0.03, 4.0, tx + 0.10, 1.09, 0, 'cila', 0x5a4028); I.it(tx + 0.092, 1.75, 0, PI / 2); b.tabela(I, -0.9, 0.36, 0, 1.9, 0.30, 'HEDEFE GİTME, HEDEFİ BEKLE', { lamba: false, boy: 44, zemin: '#1f3a2c', yazi: '#e9efe2' }); b.tabela(I, 1.1, 0.40, 0, 1.0, 0.22, 'DERS 4 · SİPER', { lamba: false, boy: 44, zemin: '#1f3a2c', yazi: '#f0dd8a' }); I.cek();
    for (const [a, c] of [[[-1.6, 1.62], [-1.0, 1.36]], [[-1.0, 1.36], [-0.2, 1.36]], [[-0.2, 1.36], [0.1, 1.62]], [[0.1, 1.62], [0.8, 1.62]], [[-1.2, 1.36], [-1.2, 1.56]]]) I.cubuk([tx + 0.092, a[1], -a[0]], [tx + 0.092, c[1], -c[0]], 0.007, 'duz', 0xe9efe2, { s: 4 }); E.haritaPanosu(I, tx + 0.05, 1.8, 3.9, PI / 2, 1.5); I.kutu(0.02, 0.62, 0.46, tx + 0.04, 2.0, -3.4, 'saten', 0xb5342b);
    E.masa(b, tx + 1.75, -2.6, PI / 2, { g: 1.7, d: 0.75, renk: 0x7a5a38, ust: (Q, y) => { Q.kutu(0.34, 0.03, 0.26, -0.4, y + 0.015, 0, 'cila', 0x4a5a63); E.cayBardagi(Q, 0.35, y, 0.12); Q.kutu(0.22, 0.004, 0.30, 0.1, y + 0.003, 0.05, 'saten', 0xf0ead6, { ry: 0.2 }); } }); E.sandalye(b, tx + 1.05, -2.6, PI / 2, { minder: 0x4a5a3a }); makamBayragi(b, tx + 0.5, 5.0); E.saat(I, tx + 0.02, 2.86, 0, PI / 2);
    this.sandalyeler = []; for (let i = 0; i < 4; i++) for (let q = 0; q < 4; q++) { const sx = -5.2 + i * 1.55, sz = -4.05 + q * 2.7; E.masa(b, sx, sz, PI / 2, { g: 1.25, d: 0.50, h: 0.74, renk: 0x8a6a44, ust: (Q, y) => { Q.kutu(0.20, 0.012, 0.28, 0.1, y + 0.006, 0.02, 'saten', [0xefe8d2, 0x2f5a46, 0x4a5a63][(i + q) % 3], { ry: 0.15 * (q - 1) }); Q.cubuk([-0.15, y + 0.006, -0.05], [-0.02, y + 0.006, 0.05], 0.004, 'saten', 0xc9a227, { s: 5 }); } }); E.sandalye(b, sx + 0.58, sz, -PI / 2, { renk: 0x6a4e2e }); this.sandalyeler.push({ konum: b.dunya(sx + 0.60, 0.46, sz), yaw: -PI / 2 }); }
    for (const lx of [-7.4, -3.6, 0]) E.lamba(b, lx, h, 0, { floresan: true, guc: lx === -3.6 ? 8 : 6, menzil: 10, isik: lx !== 0, ry: PI / 2 });
    /* atölye: sökülmüş tüfekler, kum havuzunda siper maketi, raf */
    const ax = 7.0; E.masa(b, ax, -2.6, 0, { g: 3.0, d: 1.1, h: 0.86, renk: 0x7c8864, ust: (Q, y) => { for (const s of [-0.75, 0.55]) { Q.kutu(1.1, 0.004, 0.7, s, y + 0.003, 0, 'kumas', 0x5b5a48); Q.it(s, y + 0.03, 0.05, PI / 2, 0, PI / 2); E.tufekSilueti(Q, 0); Q.cek(); } for (let i = 0; i < 6; i++) Q.kutu(0.03, 0.025, 0.12, 1.2 + i * 0.05, y + 0.016, 0.2, 'metal', 0x2c2e30); } }); E.tufekRafi(b, 7.0, -Z + 0.24, 0, 8);
    I.kutu(2.6, 0.55, 1.9, ax, 0.275, 2.0, 'cila', 0x6a4e2e); I.kutu(2.45, 0.05, 1.75, ax, 0.56, 2.0, 'siva', 0xc2ab7c); b.carp(ax, 0.3, 2.0, 2.6, 0.6, 1.9); for (let i = 0; i < 9; i++) I.kutu(0.13, 0.06, 0.07, ax - 0.8 + i * 0.16, 0.61 + (i % 2) * 0.04, 2.0 + Math.sin(i * 0.7) * 0.35, 'kumas', 0xa8946c, { ry: i * 0.3 }); for (let i = 0; i < 5; i++) I.kure(0.09 + (i % 3) * 0.03, ax - 0.9 + i * 0.45, 0.62, 1.5 + (i % 2) * 0.9, 'kumas', 0x5a6a3c, { s: 8 }); for (const [q, c] of [[-0.5, 0x2f6fb0], [0.1, 0x2f6fb0], [0.7, 0xb5342b]]) { I.cubuk([ax + q, 0.58, 2.5], [ax + q, 0.86, 2.5], 0.006, 'metal', 0x2b2f2a); I.kutu(0.12, 0.07, 0.004, ax + q + 0.06, 0.82, 2.5, 'saten', c); } E.askerDolabi(b, X - 0.28, 0, -PI / 2, 5); E.lamba(b, ax, h, 0, { floresan: true, guc: 7, menzil: 9 }); E.haritaPanosu(I, ax, 1.8, Z - 0.02, PI, 1.6);
    /* koridor */ E.bank(b, 3.65, 2.4, PI / 2, { g: 2.2 }); E.lamba(b, 2.6, h, 0, { floresan: true, guc: 5, menzil: 9, ry: PI / 2 }); levha(b, 'DERSLİK', 1.29, 2.42, -3.6 + 7.2, PI / 2, 0.8, 0.2); levha(b, 'SİLAH BİLGİSİ', 3.9, 2.42, 3.4, -PI / 2, 1.0, 0.2); I.it(2.6, 1.8, -Z + 0.02, 0); b.tabela(I, 0, 0, 0.01, 2.2, 0.5, 'TEMRİNLE KAZANILIR', { lamba: false, boy: 50, zemin: '#e4dfce', yazi: '#7a1f1a' }); I.cek();
    I.kutu(2 * X, 0.03, 2 * Z, 0, h - 0.016, 0, 'boya', 0xe9e6da, { atla: 'ust' }); b.duzCati(h, { renk: 0xc9c0aa, tur: 'siva', par: 0.5 }); K.it(0, 0, d / 2, 0); b.tabela(K, -4.6, 2.95, 0.02, 7.4, 0.6, 'ACEMİ EĞİTİM OKULU', { zemin: '#33412c', yazi: '#f4f0e0', kenar: '#e0b95a' }); K.cek(); bayrakDiregi(b, 8.2, d / 2 + 2.2, 7, -0.2);
    this.tahta = { konum: b.dunya(tx + 1.0, 0, 0.9), yaw: PI / 2 }; this.arka = { konum: b.dunya(0.55, 0, 3.0), yaw: -PI / 2 }; this.atolye = { konum: b.dunya(ax, 0, -3.65), yaw: 0 }; this.atolyeEr = [-0.9, 0.7].map((q) => ({ konum: b.dunya(ax + q, 0, -1.45), yaw: PI })); this.cikis = b.dunya(2.6, 0, d / 2 + 2.6); this.cikis.y = this.arazi.yukseklik(this.cikis.x, this.cikis.z); this.kapiYeri = b.dunya(2.6, 0, d / 2 - 1.2); this.merkez = b.dunya(0, 0, 0); this.noktalar = { cikis: [this.cikis.clone()] }; b.bitir();
    this.yolAlanlari.push(zeminKaydi(x, z + d / 2 + 2.4, 0, g / 2, 2.4, 0, 0)); donatim(this, x + 2.6, z + d / 2 + 2.6, (q, Q) => { Q.kutu(6.4, 0.24, 4.4, 0, -0.07, 0, 'beton', 0x9a958a, { atla: 'alt' }); }, { ad: 'okul-onu' });
  }
  etkilesimBul(k) { for (const e of this.etkilesimler) if (e.konum.distanceTo(k) < e.yaricap) return e; return null; }
  guncelle() {}
}

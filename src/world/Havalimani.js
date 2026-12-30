/* ============================================================
   Havalimani.js — KÖZLÜPINAR HAVALİMANI

   Kasabanın güneyinde sivil-askerî ortak meydan: 450 m pist,
   taksi yolu, beton apron, iki siper hangar, bakım hangarı,
   içine girilen yolcu salonu ve merdiveniyle çıkılan kule.
   Taarruz uçağı burada park eder; çağrılınca motor çalıştırır,
   taksi yapar, kalkar, görevden dönünce iner (bkz. Ucus.js).
   ============================================================ */

import * as THREE from 'three';
import { Yapi, YON, donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { pistKur, apronKur, siperHangar, buyukHangar, kuleKur, radarKur, tulumKur } from './Meydan.js';
import { atlasCiz } from './YapiMalzeme.js';
import { agacEkle } from './Bitki.js';
import * as E from './Esya.js';
import * as A from './Araclar.js';
import { ucakYap, egitimUcagiYap } from '../entities/HavaAraclari.js';

const PI = Math.PI;
export const HAVALIMANI = { x: 0, z: 350, xMin: -262, xMax: 262, zMin: 268, zMax: 430 };
const PZ = 400, TZ = 362;

export class Havalimani {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'havalimani';
    this.carpisanlar = []; this.siperler = []; this.icZeminler = []; this.etkilesimler = []; this.kapilar = []; this.oynak = [];
    arazi.duzleToplu([{ x: 0, z: 392, yarimG: 262, yarimD: 24, gecis: 20, y: 1.6 }, { x: 0, z: 330, yarimG: 190, yarimD: 44, gecis: 16, y: 1.6 }, ...Array.from({ length: 12 }, (_, i) => ({ x: 44, z: 249.5 + i * 2.2, yarimG: 5, yarimD: 1.6, gecis: 7, y: -2.95 + Math.min(1, i / 10.5) * 4.4 }))]);
    const y = this.y = 1.6;
    pistKur(this, { x0: -225, x1: 225, z: PZ, gen: 26, y, no: ['09', '27'], taksiZ: TZ, baglar: [-215, 0, 110, 215] });
    apronKur(this, { x: 20, z: 333, g: 240, d: 46, y, cizgi: [[-60, 330, 355], [-20, 326, 355], [30, 326, 355], [86, 330, 355]] });
    siperHangar(this, { x: -140, z: 338, aci: 0, y, no: '1' }); siperHangar(this, { x: -164, z: 338, aci: 0, y, no: '2' });
    apronKur(this, { x: -152, z: 352, g: 48, d: 9, y });
    buyukHangar(this, { x: 116, z: 300, y: y + 0.08, tabela: 'BAKIM HANGARI', renk: 0xb9c2bd });
    kuleKur(this, { x: -52, z: 298, y: y + 0.1, tabela: 'KÖZLÜPINAR KULE' });
    this._salon(34, 293, y);
    this._sahil(y);
    this.radar = radarKur(this, { x: -96, z: 300, y }); this.tulum = tulumKur(this, { x: -30, z: 380, y }); this.oynak.push(this.radar, this.tulum);
    /* hangarda duran ikinci uçak, bakımda ve apronda eğitim uçakları */
    const dur = (m, x, z, ry, e = 0) => { m.grup.position.set(x, y + 0.08 + m.teker + e, z); m.grup.rotation.y = ry; if (m.alev) m.alev.visible = false; if (m.parasut) m.parasut.visible = false; this.nesne.add(m.grup); (this.duranUcaklar ??= []).push(m.grup); };
    dur(ucakYap(), -164, 338, -PI / 2); dur(egitimUcagiYap(0xd8442a), 111, 300, -PI / 2 + 0.2); dur(egitimUcagiYap(0x2f6aa8), 123, 303, -PI / 2 - 0.15); dur(egitimUcagiYap(0xe0b02a), 92, 330, 0.3); dur(egitimUcagiYap(0xd8442a), 104, 334, 0.3);
    donatimBitir(this, { ad: 'havalimani-donatim', gorus: 60 });
    this.yolAlanlari = [zeminKaydi(0, PZ, 0, 226, 16, 0, 0), zeminKaydi(0, TZ, 0, 226, 7, 0, 0), zeminKaydi(20, 333, 0, 120, 24, 0, 0), zeminKaydi(-152, 340, 0, 25, 14, 0, 0)];
    /* uçuş için meydan tarifi (Ucus.js) */
    this.meydan = { y: y + 0.05, x0: -225, x1: 225, z: PZ, park: { x: -140, z: 338.5, yaw: PI }, cikis: [[-140, 352], [-140, TZ], [-206, TZ], [-215, TZ + 8], [-215, PZ - 8], [-205, PZ]], donus: [[102, PZ], [110, PZ - 8], [110, TZ + 8], [102, TZ], [-133, TZ], [-140, TZ - 6], [-140, 338.5]], yon: 1 };
    this.sivilMeydan = { ...this.meydan, park: { x: 30, z: 334, yaw: PI }, cikis: [[30, 350], [36, TZ], [206, TZ], [215, TZ + 8], [215, PZ - 8], [205, PZ]], donus: [[8, PZ], [0, PZ - 8], [0, TZ + 8], [8, TZ], [24, TZ], [30, TZ - 9], [30, 334]], yon: -1 };
  }

  /* ---------------- yolcu salonu ---------------- */
  _salon(x, z, y0) {
    const g = 44, d = 15, h = 5.2, b = new Yapi(this, { x, z, aci: 0, g, d, y: y0 + 0.12, ad: 'havalimani', gorus: 46, cukur: 0 }), K = b.d, I = b.i, k = 0.3, D = { dis: 0xe9e4d6, ic: 0xf0ede2, k, etek: { h: 0.5, tur: 'mermer', renk: 0x9a9284 } };
    b.temel({ tur: 'beton', renk: 0x9c978a, zemin: 'mermer', zeminRenk: 0xd6d2c6, tavan: h });
    const vit = (m, w) => ({ tur: 'vitrin', m, g: w, alt: 0.35, ust: 4.3 }), kp = (m) => ({ tur: 'kapi', m, g: 2.4, ust: 2.7, kanat: 'camli', renk: 0x3f4a50, kasaRenk: 0x3f4a50, surgu: true, otomatik: true, cift: true, ad: 'OTOMATİK KAPI' });
    b.kat(0, h, { on: [vit(-17, 7), vit(-9, 7), kp(-2.6), vit(4, 7), kp(10.4), vit(17, 7)], arka: [vit(-16.5, 7), kp(-9), vit(-1, 8), vit(9, 7), kp(15.5)], sag: [{ tur: 'pencere', m: 0, g: 3, alt: 1, ust: 3 }], sol: [{ tur: 'pencere', m: 0, g: 3, alt: 1, ust: 3 }] }, D);
    /* dalga çatı + saçak */
    const N = 24, P = []; for (let i = 0; i <= N; i++) P.push([(i / N - 0.5) * (g + 3), h + 0.7 + Math.sin(i / N * PI * 3) * 0.55]); K.profil([...P, ...P.map(([a, c]) => [a, c - 0.35]).reverse()], d + 5, 0, 0, 0, 'boyaSac', 0x8b9aa0); K.kutu(g - 0.5, 0.5, d - 0.5, 0, h + 0.15, 0, 'boya', 0xf4f1e8); for (let q = -g / 2 + 2; q < g / 2; q += 2) I.kutu(0.04, 0.02, d - 0.6, q, h - 0.105, 0, 'duz', 0xbdb9ae); b.carp(0, h + 0.2, 0, g, 0.3, d, { tavan: true });
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { K.cubuk([-g / 2 + 2 + i * 6.6, 0, s * (d / 2 + 2)], [-g / 2 + 2 + i * 6.6, h + 0.5, s * (d / 2 + 1.7)], 0.12, 'siva', 0xf2efe4, { s: 12 }); b.carp(-g / 2 + 2 + i * 6.6, 1.5, s * (d / 2 + 2), 0.3, 3, 0.3); }
    K.it(0, 0, d / 2, 0); b.tabela(K, -2, h - 0.35, 0.05, 15, 0.8, 'KÖZLÜPINAR HAVALİMANI', { zemin: '#23415a', yazi: '#ffffff', kenar: '#d9b05a' }); K.cek(); K.it(0, 0, -d / 2, PI); b.tabela(K, 0, h - 0.35, 0.05, 15, 0.8, 'KÖZLÜPINAR HAVALİMANI', { zemin: '#23415a', yazi: '#ffffff', kenar: '#d9b05a' }); K.cek();
    /* bilet bankoları */
    for (let i = 0; i < 4; i++) { const px = -g / 2 + 4 + i * 3.2; E.tezgah(b, px, -d / 2 + 2.6, 0, 2.2, { renk: 0x33556b, uste: (Q, y) => { Q.kutu(0.46, 0.32, 0.04, 0.3, y + 0.24, 0, 'saten', 0x22262a); Q.kutu(0.5, 0.02, 0.18, 0.3, y + 0.02, 0.2, 'saten', 0x2f3438); Q.kutu(0.2, 0.05, 0.3, -0.5, y + 0.03, 0, 'saten', 0xefe7cc); } }); I.kutu(2.4, 0.5, 0.06, px, 3.0, -d / 2 + 2.1, 'saten', 0x23415a); I.yaprak(2.2, 0.4, px, 3.0, -d / 2 + 2.135, 'atlas', 0xffffff, { uv: atlasCiz('bilet' + i, 256, 48, (c, w, q) => { c.fillStyle = '#23415a'; c.fillRect(0, 0, w, q); c.fillStyle = '#ffe9a8'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText(['ANKARA', 'İSTANBUL', 'İZMİR', 'BAGAJ'][i], w / 2, 34); }) }); }
    /* uçuş panosu */
    I.kutu(5.2, 2.2, 0.16, -1.5, 3.2, -d / 2 + 0.5, 'saten', 0x14181b); I.yaprak(5.0, 2.0, -1.5, 3.2, -d / 2 + 0.59, 'atlas', 0xffffff, { uv: atlasCiz('ucuspano', 512, 208, (c, w, q) => { c.fillStyle = '#0c1013'; c.fillRect(0, 0, w, q); c.font = 'bold 22px monospace'; c.fillStyle = '#ffd24a'; c.fillText('SAAT   UÇUŞ    VARIŞ       DURUM', 12, 28); [['08:40', 'KP 101', 'ANKARA', 'KALKTI'], ['11:15', 'KP 214', 'İSTANBUL', 'BİNİŞ'], ['14:30', 'KP 330', 'İZMİR', 'ZAMANINDA'], ['17:05', 'KP 118', 'ANKARA', 'ZAMANINDA'], ['20:50', 'KP 402', 'ADANA', 'RÖTARLI']].forEach((r, i) => { c.fillStyle = i === 1 ? '#7dff9a' : i === 4 ? '#ff7a5a' : '#f2efe2'; r.forEach((m, j) => c.fillText(m, [12, 104, 218, 372][j], 66 + i * 32)); }); }) });
    /* bekleme koltukları */
    for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { const px = 3 + r * 5, pz = -1.6 + q * 3.4; for (let i = 0; i < 5; i++) { const xx = px - 1.3 + i * 0.64; I.kutu(0.56, 0.06, 0.5, xx, 0.44, pz, 'saten', 0x2f5a72); I.kutu(0.56, 0.52, 0.05, xx, 0.74, pz - 0.26, 'saten', 0x2f5a72, { rx: -0.16 }); } I.kutu(3.2, 0.06, 0.08, px, 0.38, pz, 'metal', 0x9a9c98); for (const s of [-1.3, 1.3]) I.kutu(0.06, 0.38, 0.5, px + s, 0.19, pz, 'metal', 0x9a9c98); b.carp(px, 0.4, pz - 0.05, 3.2, 0.8, 0.6, { esya: true }); (this.oturaklar ??= []).push({ konum: b.dunya(px, 0.5, pz), yaw: 0 }); }
    /* bagaj bandı */
    I.kutu(9, 0.45, 1.6, 15.5, 0.24, 3.6, 'metal', 0x8b908d); I.kutu(9.05, 0.06, 1.3, 15.5, 0.48, 3.6, 'duz', 0x222425); for (let i = 0; i < 6; i++) I.kutu(0.7, 0.42 + (i % 2) * 0.1, 0.36, 11.8 + i * 1.4, 0.74, 3.5 + (i % 3 - 1) * 0.25, 'saten', [0x7a2f28, 0x2f4a6a, 0x3a3d3f, 0x5a6a3a, 0x8a6a34, 0x55304a][i], { ry: i }); b.carp(15.5, 0.4, 3.6, 9, 0.8, 1.6, { esya: true });
    /* büfe */
    E.tezgah(b, -15, 4.6, PI, 3.4, { renk: 0x8a5a30, uste: (Q, y) => { E.semaver(Q, -1.1, y, 0, 0.9); for (let i = 0; i < 4; i++) E.cayBardagi(Q, -0.4 + i * 0.16, y, 0.05); for (let i = 0; i < 4; i++) E.simit(Q, 0.6 + i * 0.16, y, 0); } }); b.etkilesim('cay', -15, 0, 3.4, 2.4, 'ÇAY İSTE', { ad: 'HAVALİMANI BÜFESİ' });
    for (const s of [-19, -17]) { E.masa(b, s, 1.4, 0, { g: 0.8, d: 0.8 }); E.sandalye(b, s, 2.2, PI); }
    for (let i = 0; i < 5; i++) { I.kutu(5, 0.05, 0.3, -17 + i * 8.5, h - 0.1, 0, 'isik', 0xfff6e4); if (i % 2 === 0) b.isik(-17 + i * 8.5, h - 0.5, 0, { guc: 14, menzil: 15, renk: 0xfff2dc }); }
    b.basamak(-2.6, d / 2 + 0.02, 0, 3); b.basamak(10.4, d / 2 + 0.02, 0, 3); b.basamak(9, -d / 2 - 0.02, PI, 3); b.basamak(-15.5, -d / 2 - 0.02, PI, 3);
    b.bitir(); this.kapilar.push({ ad: 'HAVALİMANI', konum: b.dunya(-9, 0, -d / 2 - 3) });
  }

  /* ---------------- yol, otopark, yer hizmeti araçları, çit ---------------- */
  _sahil(y) {
    const Z = (x, z) => this.arazi.yukseklik(x, z);
    const yol = (x0, z0, x1, z1, gen, mal = 'asfalt', renk = 0x6d6a64) => { const dx = x1 - x0, dz = z1 - z0, u = Math.hypot(dx, dz), n = Math.ceil(u / 3); for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, X = x0 + dx * (a + c) / 2, W = z0 + dz * (a + c) / 2, ya = Z(x0 + dx * a, z0 + dz * a), yc = Z(x0 + dx * c, z0 + dz * c); donatim(this, X, W, (b, K) => { K.kutu(gen, 0.3, u / n + 0.35, 0, -0.09, 0, mal, renk, { atla: 'alt', rx: -Math.atan2(yc - ya, u / n) }); if (i % 3 === 0) K.kutu(0.16, 0.305, u / n * 0.7, 0, -0.088, 0, 'saten', 0xe2dfd2, { atla: 'alt', rx: -Math.atan2(yc - ya, u / n) }); }, { aci: Math.atan2(dx, dz), y: (ya + yc) / 2, ad: 'yol' }); } };
    yol(44, 240.8, 44, 281, 5.6); yol(-4, 280, 92, 280, 7);
    donatim(this, 72, 272, (b, K) => { K.kutu(34, 0.2, 9, 0, -0.05, 0, 'asfalt', 0x66645e, { atla: 'alt' }); for (let i = 0; i <= 10; i++) K.kutu(0.12, 0.01, 5, -16 + i * 3.2, 0.056, -1.6, 'saten', 0xe9e6da); const R = [0x8a2f2a, 0xe8e4d6, 0x2f5a86, 0x3a3d3f, 0x9a8a5a, 0x4a6a4a]; for (let i = 0; i < 6; i++) { const x = -14.4 + i * 3.2 + (i > 2 ? 3.2 : 0); K.it(x, 0.05, -1.6, i % 2 ? PI : 0); A.binek(K, R[i], '63 HL ' + (210 + i * 7)); K.cek(); b.carp(x, 0.8, -1.6, 1.8, 1.6, 4.1); } }, { y: y - 0.02 });
    donatim(this, 20, 283, (b, K) => { K.it(0, 0.06, 0, PI / 2); A.minibus(K, 0xe8c84a, 0x23415a, '63 M 0900'); K.cek(); b.carp(0, 1.1, 0, 4.7, 2.2, 1.9); }, { y });
    /* yer hizmetleri */
    donatim(this, 58, 322, (b, K) => { K.it(0, 0.05, 0, 0.4); A.askeriKamyon(K, 'YKT 01'); K.cek(); { K.it(0, 0, 0, 0.4); b.carp(0, 1.4, 0, 2.5, 2.8, 6.8, null, K); K.cek(); } }, { y }); donatim(this, 4, 320, (b, K) => { K.it(0, 0, 0, -0.3); b.carp(0, 1.1, 0, 1.8, 2.2, 4.0, null, K); K.cek(); K.it(0, 0.05, 0, -0.3); A.traktor(K, 0xe0b02a); for (let i = 1; i < 4; i++) { K.it(0, 0, -1.0 - i * 2.6); K.kutu(1.4, 0.1, 2.0, 0, 0.45, 0, 'metal', 0x6d736f); for (const s of [-1, 1]) for (const q of [-1, 1]) A.teker(K, s * 0.6, 0.2, q * 0.7, 0.2, 0.12); for (let q = 0; q < 4; q++) K.kutu(0.6, 0.35, 0.45, (q % 2 - 0.5) * 0.65, 0.7 + (q > 2 ? 0.36 : 0), (q > 1 ? 0.4 : -0.4), 'saten', [0x7a2f28, 0x2f4a6a, 0x3a3d3f, 0x5a6a3a][q]); K.cek(); } K.cek(); b.carp(0.9, 0.7, -4, 2, 1.4, 10); }, { y });
    donatim(this, 78, 318, (b, K) => { /* itfaiye */ K.it(0, 0.05, 0, -0.5); K.kutu(2.2, 0.3, 6.4, 0, 0.75, 0, 'metal', 0x2d3028); for (const z of [2.2, -1.2, -2.3]) for (const s of [-1, 1]) A.teker(K, s * 0.95, 0.5, z, 0.5, 0.3, 0xe9e6da, true); K.kutu(2.3, 1.5, 1.8, 0, 1.75, 2.4, 'parlak', 0xc22a1e); K.kutu(2.1, 0.7, 0.03, 0, 2.05, 3.31, 'parlak', 0x6f8a96); K.kutu(2.3, 1.7, 4.2, 0, 1.8, -1.0, 'parlak', 0xc22a1e); K.kutu(2.34, 0.18, 4.22, 0, 1.5, -1.0, 'saten', 0xf2efe4); K.cubuk([0, 2.7, 0.4], [0, 3.1, 2.6], 0.09, 'metal', 0xc9c9c2); for (const s of [-1, 1]) K.kutu(0.5, 0.16, 0.2, s * 0.6, 2.6, 2.4, 'isik', 0x3a6aff); K.cek(); b.carp(0, 1.4, 0, 4, 2.8, 6); }, { y });
    donatim(this, -92, 326, (b, K) => { for (const s of [-1, 1]) { K.silindir(1.7, 1.7, 7, s * 2.4, 2.2, 0, 'saten', 0xe9e6da, { rx: PI / 2, s: 24 }); for (const q of [-1, 1]) { K.kure(1.7, s * 2.4, 2.2, q * 3.5, 'saten', 0xe9e6da, { o: [1, 1, 0.35], s: 20 }); K.kutu(2.6, 1.0, 0.4, s * 2.4, 0.4, q * 2.2, 'beton', 0xa9a294); } } K.kutu(9, 0.7, 0.3, 0, 0.3, 5, 'beton', 0xb0a898); K.kutu(9, 0.7, 0.3, 0, 0.3, -5, 'beton', 0xb0a898); K.kutu(1.4, 0.7, 0.05, 0, 1.6, 5.2, 'saten', 0xc22a1e); b.carp(0, 1.8, 0, 8.4, 3.6, 8); }, { y });
    /* projektör direkleri */
    for (const x of [-70, -4, 66, 128]) donatim(this, x, 309, (b, K) => { K.cubuk([0, 0, 0], [0, 11, 0], 0.13, 'metal', 0x8f9490, { r2: 0.08, s: 10 }); K.kutu(2.2, 0.12, 0.4, 0, 11, 0.1, 'metal', 0x6d736f); for (let i = 0; i < 4; i++) { K.kutu(0.42, 0.34, 0.2, -0.8 + i * 0.53, 11.2, 0.24, 'saten', 0x3a3d3f, { rx: 0.7 }); K.kutu(0.34, 0.26, 0.02, -0.8 + i * 0.53, 11.13, 0.35, 'isik', 0xfff2d2, { rx: 0.7 }); } b.carp(0, 2, 0, 0.4, 4, 0.4); b.isik(0, 9.5, 4, { guc: 60, menzil: 34, dis: true, renk: 0xffeccc }); }, { y });
    /* çevre çiti */
    const cit = (x0, z0, x1, z1) => { const u = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(u / 30), a = Math.atan2(x1 - x0, z1 - z0) - PI / 2; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, X = x0 + (x1 - x0) * t, W = z0 + (z1 - z0) * t, L = u / n; donatim(this, X, W, (b, K) => { for (let q = -L / 2; q <= L / 2; q += 3) { const w = b.dunya(q, 0, 0), yy = Z(w.x, w.z) - b.y0; K.cubuk([q, yy - 0.3, 0], [q, yy + 2.2, 0], 0.035, 'metal', 0x9aa09a, { s: 5 }); if (q < L / 2 - 1) { const w2 = b.dunya(q + 3, 0, 0), y2 = Z(w2.x, w2.z) - b.y0; for (const h of [0.3, 0.75, 1.2, 1.65, 2.1]) K.cubuk([q, yy + h, 0], [q + 3, y2 + h, 0], 0.008, 'metal', 0x9aa09a, { s: 3 }); for (let r = 0; r < 4; r++) K.cubuk([q + r * 0.75, yy + 0.3, 0], [q + r * 0.75 + 0.75, y2 + 2.1, 0], 0.005, 'metal', 0x9aa09a, { s: 3 }); } } const m = Math.max(1, Math.round(L / 6)); for (let r = 0; r < m; r++) { const xo = -L / 2 + (r + 0.5) * L / m, w = b.dunya(xo, 0, 0); b.carp(xo, Z(w.x, w.z) - b.y0 + 1.0, 0, L / m, 2.5, 0.12, { cam: true, tel: true }); } }, { aci: a, y: Z(X, W) }); } };
    cit(-190, 286, 11.6, 286); cit(56.4, 286, 190, 286); cit(-190, 286, -190, 350); cit(190, 286, 190, 350);
    donatim(this, 44, 268, (b, K) => { for (const s of [-1, 1]) { K.kutu(0.6, 2.8, 0.6, s * 5, 1.4, 0, 'tas', 0xc9bda2); b.carp(s * 5, 1.4, 0, 0.6, 2.8, 0.6); } K.kutu(1.8, 2.3, 1.8, 7.2, 1.15, 0.4, 'siva', 0xe9e4d6); K.kutu(1.4, 0.8, 0.03, 7.2, 1.6, -0.52, 'parlak', 0x6f8a96); K.kutu(2.2, 0.12, 2.2, 7.2, 2.4, 0.4, 'beton', 0xb0a898); b.carp(7.2, 1.2, 0.4, 1.8, 2.4, 1.8); K.it(0, 0, 0, PI); b.tabela(K, 0, 3.1, 0.3, 9.4, 0.7, 'KÖZLÜPINAR HAVALİMANI', { zemin: '#23415a', yazi: '#ffffff', kenar: '#d9b05a' }); K.cek(); }, { y: Z(44, 268) + 0.02 });
    for (const [x, z, o] of [[-20, 279, 1], [12, 276, 0.9], [96, 276, 1.1], [-34, 282, 0.8], [106, 284, 0.9]]) agacEkle(x, Z(x, z) - 0.1, z, o, 1, x);
  }

  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { const d = e.konum.distanceToSquared(k); if (d < e.yaricap ** 2 && d < u && Math.abs(e.konum.y - k.y) < 1.6) { u = d; en = e; } } return en; }
  guncelle(dt, zaman, ruzgar) { this.radar.guncelle(dt); this.tulum.guncelle(dt, ruzgar); }
}
void YON;

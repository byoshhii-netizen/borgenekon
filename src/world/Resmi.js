/* ============================================================
   Resmi.js — GARNİZON CADDESİ

   Kasabanın kuzeyinde, kışlayla çarşı arasında dört devlet
   binası: Garnizon Komutanlığı, Askerlik Şubesi, Jandarma
   Komutanlığı ve İstihbarat Şubesi. Hepsinin içi döşelidir,
   her masada işini bilen biri oturur (bkz. diyalog/Yetkili.js).
   Cadde doğuda füze üssüne, batıda atom tesisine bağlanır.
   ============================================================ */
import * as THREE from 'three';
import { Yapi, YON, donatim, donatimBitir } from './Mimar.js';
import { levha, makamBayragi, bayrakDiregi, yagliBoya } from './AskeriYapilar.js';
import { yolSerit, projektor } from './Cevre.js';
import { agacEkle } from './Bitki.js';
import { dolapRack } from './FuzeUssu.js';
import { atlasCiz } from './YapiMalzeme.js';
import * as E from './Esya.js';
import * as A from './Araclar.js';

const PI = Math.PI, H0 = 3.4, KAL = 0.24, H = H0 + KAL, HX = 3.2;
export const GARNIZON_Z = 163;
export const RESMI_LISTESI = [
  { k: 'istihbarat', x: -70, z: 147, g: 17, d: 13 }, { k: 'garnizon', x: -30, z: 146, g: 26, d: 14 }, { k: 'askerlik', x: 27, z: 146.5, g: 21, d: 13 }, { k: 'jandarma', x: 72, z: 147, g: 22, d: 13 }
];
const evrak = (Q, y, x = 0, n = 3) => { for (let i = 0; i < n; i++) Q.kutu(0.22, 0.02 + i * 0.012, 0.3, x, y + 0.012 + i * 0.022, -0.04, 'saten', i % 2 ? 0xe9dfc2 : 0xf4eeda, { ry: i * 0.12 }); };
/** Makam masası: arkasında oturan yetkili, önünde iki misafir iskemlesi. Masa +Z'ye bakar. */
function makam(b, x, z, ry = 0, y = 0, { g = 1.8, renk = 0x5a3a22, ad = null } = {}) {
  const s = Math.sin(ry), c = Math.cos(ry), W = (u, v) => [x + c * u + s * v, z - s * u + c * v]; E.masa(b, x, z, ry, { y, g, d: 0.85, renk, ust: (Q, t) => { Q.kutu(0.56, 0.006, 0.4, 0, t + 0.004, -0.06, 'saten', 0x3b4a34); evrak(Q, t, -0.55); Q.kutu(0.34, 0.09, 0.03, 0.1, t + 0.05, 0.34, 'metal', 0xc2a24a); Q.kutu(0.18, 0.06, 0.2, 0.62, t + 0.03, -0.12, 'duz', 0x1d1e20); E.cayBardagi(Q, 0.32, t, -0.1); if (ad) void ad; } });
  const [ax, az] = W(0, -0.85); E.sandalye(b, ax, az, ry, { y, minder: 0x6a2f28 }); for (const q of [-0.45, 0.45]) { const [px, pz] = W(q, 1.15); E.sandalye(b, px, pz, ry + PI, { y }); }
  const [ox, oz] = W(0, -0.95); return { konum: b.dunya(ox, y, oz), yaw: b.aci + ry };
}
/** Banko: önünde vatandaş, arkasında memur. */
function banko(b, x, z, ry, g, renk = 0x5e6846) { E.tezgah(b, x, z, ry, g, { h: 1.08, renk, uste: (Q, y) => { evrak(Q, y, -g * 0.3); Q.kutu(0.4, 0.3, 0.05, g * 0.16, y + 0.2, 0, 'saten', 0x2a2d30); Q.kutu(0.16, 0.12, 0.08, g * 0.36, y + 0.06, 0, 'metal', 0x9a9c96); } }); const s = Math.sin(ry), c = Math.cos(ry); return { konum: b.dunya(x - s * 0.75, 0, z - c * 0.75), yaw: b.aci + ry }; }
const pano = (ad, baslik, L) => atlasCiz('pano' + ad, 256, 176, (c, w, h) => { c.fillStyle = '#6a4a2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f5a3a'; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = '#f1e8c8'; c.font = '700 15px Arial'; c.fillText(baslik, 18, 30); let i = 0; for (const t of L) { const x = 18 + (i % 3) * 76, y = 42 + ((i / 3) | 0) * 60; c.fillStyle = ['#f4eeda', '#e9dfc2', '#fff'][i % 3]; c.fillRect(x, y, 68, 52); c.fillStyle = '#333'; c.font = '700 9px Arial'; c.fillText(t, x + 5, y + 12); c.fillStyle = '#999'; for (let q = 0; q < 4; q++) c.fillRect(x + 5, y + 19 + q * 7, 40 + (q * 17 + i * 7) % 20, 2); i++; } });

export const RESMI_DUZLUK = RESMI_LISTESI.map((r) => ({ x: r.x, z: r.z + 2, yarimG: r.g / 2 + 3, yarimD: r.d / 2 + 5, gecis: 9 }));

export class Garnizon {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'garnizon'; this.carpisanlar = []; this.siperler = []; this.icZeminler = []; this.etkilesimler = []; this.kapilar = []; this.yolAlanlari = []; this.yetkiliYerleri = [];
    arazi.duzleToplu(RESMI_DUZLUK);
    yolSerit(this, [[-126, GARNIZON_Z], [-46, GARNIZON_Z], [0, GARNIZON_Z], [44, GARNIZON_Z], [122, 160]], 7.4); yolSerit(this, [[-46, GARNIZON_Z + 3.5], [-46, 179]], 5.6, { cizgi: false }); yolSerit(this, [[44, GARNIZON_Z + 3.5], [44, 179]], 5.6, { cizgi: false }); yolSerit(this, [[-1, GARNIZON_Z - 3.5], [-1, 118], [2, 90]], 5, { cizgi: false, renk: 0x7a7264 });
    const [i, g, a, j] = RESMI_LISTESI; this._istihbarat(i); this._garnizon(g); this._askerlik(a); this._jandarma(j);
    for (const x of [-98, -56, -12, 12, 52, 92]) projektor(this, x, GARNIZON_Z - 5.2, 7, 0);
    for (const [x, z] of [[-50, 153], [-8, 152], [9, 153], [45, 152], [56, 150], [90, 152], [-86, 152]]) agacEkle(x, arazi.yukseklik(x, z) - 0.1, z, 0.9 + (Math.abs(x) % 4) * 0.08, x % 3 ? 1 : 0, x);
    donatimBitir(this, { ad: 'garnizon-donatim', gorus: 46 });
  }

  /** Ortada hol ve merdiven, solda büyük oda, sağda iki oda; üstte aynısı. */
  _bina({ x, z, g, d }, { dis, etek = 0x837b69, ic = 0xe4dfcc, tabela, renk = 0x6b4a2c, sus = 0x8a1d1a, on = {}, yan = 0, direk = true, kat = 2 }) {
    const k = 0.32, b = new Yapi(this, { x, z, aci: 0, g, d, y: null, ad: 'resmi', gorus: 30 }), K = b.d, X = g / 2 - k, Z = d / 2 - k, D = { dis, ic, k, etek: { h: 0.9, tur: 'tas', renk: etek } }, W = (m, w = 1.3) => ({ tur: 'pencere', m, g: w, alt: 0.95, ust: 2.5, cerceve: 0xe6e0d2, sove: 0xf0e8d4, isikli: true, parmaklik: false, perde: 0xb8ab8c });
    const yer = (n, a, c) => Array.from({ length: n }, (_, i) => a + (c - a) * (i + 0.5) / n), so = yer(g > 22 ? 3 : 2, -X, -HX), sa = yer(g > 22 ? 3 : 2, HX, X), kp = (m, w, ek) => ({ tur: 'kapi', m, g: w, ust: 2.6, renk, kasaRenk: 0x40220f, ...ek }), od = (m, ek = {}) => ({ tur: 'kapi', ic: true, m, g: 1.12, ust: 2.2, kanat: 'oda', renk: 0x8a6238, kasaRenk: 0x6b4a2c, sinir: 1.55, ...ek });
    b.temel({ tur: 'tas', renk: etek, zemin: 'mermer', zeminRenk: 0xb9b2a0, tavan: H0 });
    b.kat(0, H0, { on: [kp(0, 2.1, { tepe: 0.4, cift: true, kanat: 'ahsap' }), ...so.map((m) => W(m)), ...sa.map((m) => W(m))], arka: [kp(-1.4, 1.1, { kanat: 'celik', sacak: 'beton', ust: 2.2 }), ...so.map((m) => W(-m)), ...sa.map((m) => W(-m))], sag: [W(3, 1.1), W(-3, 1.1)], sol: [W(3, 1.1), W(-3, 1.1)] }, D);
    const u = b.basamak(0, d / 2 + 0.02, 0, 4.2, { sahanlik: 2.0, tur: 'mermer', renk: 0xa9a294 }); b.basamak(1.4, -d / 2 - 0.02, PI, 2); void u;
    /* giriş sundurması: dört sütun, alınlık */
    for (const s of [-1, 1]) for (const q of [1.75]) { K.torna([[0.24, 0], [0.24, 0.16], [0.17, 0.24], [0.15, 2.9], [0.22, 3.05]], s * q, 0, d / 2 + 1.65, 'mermer', 0xd6d0bf, { s: 16 }); b.carp(s * q, 1.5, d / 2 + 1.65, 0.36, 3, 0.36); }
    K.kutu(4.6, 0.36, 2.1, 0, 3.24, d / 2 + 1.02, 'siva', 0xd9d2be); K.kutu(4.8, 0.08, 2.3, 0, 3.45, d / 2 + 1.02, 'mermer', 0xc9c2b2); K.it(0, 0, d / 2 + 2.07, 0); b.tabela(K, 0, 3.24, 0.0, 4.1, 0.34, tabela, { zemin: '#' + sus.toString(16).padStart(6, '0'), yazi: '#fff4d6', kenar: '#e0b95a', lamba: false }); K.cek(); b.isik(0, 2.8, d / 2 + 1.2, { guc: 10, menzil: 9, dis: true }); K.kutu(0.5, 0.04, 0.5, 0, 3.04, d / 2 + 1.1, 'isik', 0xfff0cf);
    const IC = { dis: ic, ic, tur: 'boya', k: 0.16, dip: 0.94 }, sg = X - HX - 0.08, sm = (X + HX + 0.08) / 2, ara = on.ara ?? -0.4;
    b.duvar({ ...IC, x: -HX, z: 0, yon: YON.sag, uzun: d - 2 * k, h: H0, ac: [od(on.solKapi ?? -3)] }); b.duvar({ ...IC, x: HX, z: 0, yon: YON.sag, uzun: d - 2 * k, h: H0, ac: [od(-3.4), od(4.4)] }); b.duvar({ ...IC, x: sm, z: ara, yon: 0, uzun: sg, h: H0 });
    for (const [px, r] of [[-HX + 0.08, PI / 2], [HX - 0.08, -PI / 2]]) yagliBoya(b, px, 0, r, d - 2 * k, 0.006, 0, px < 0 ? [{ m: -(on.solKapi ?? -3) * -1, g: 1.12 }] : [{ m: 3.4 * -1 * -1, g: 1.12 }, { m: -4.4, g: 1.12 }]); E.hali(b, -0.9, 3.4, 1.6, 4.2, 1); E.lamba(b, -0.8, H0, 3.2, { guc: 7, menzil: 11 });
    if (kat < 2) { b.duzCati(H0, { renk: dis, par: 0.7 }); return { b, K, I: b.i, X, Z, sm, ara, k, bit: () => this._son(b, d, g, direk) }; }
    const mer = { x: 2.3, z: 1.4, yon: PI, g: 1.3, h: H }, delik = b.merdiven({ ...mer, tur: 'mermer', renk: 0xa9a294, korkuluk: -1 }); b.doseme(H, { delik, zemin: 'ahsap', renk: 0x8a6238, g: g + 0.02, d: d + 0.02 }); K.kutu(g + 0.2, 0.2, d + 0.2, 0, H - 0.12, 0, 'siva', 0xd9d2be, { atla: 'ust,alt' });
    b.kat(H, H0, { on: [W(0, 1.7), ...so.map((m) => W(m)), ...sa.map((m) => W(m))], arka: [W(0, 1.4), ...so.map((m) => W(-m)), ...sa.map((m) => W(-m))], sag: [W(3, 1.1), W(-3, 1.1)], sol: [W(3, 1.1), W(-3, 1.1)] }, { ...D, etek: null });
    b.duvar({ ...IC, y: H, x: -HX, z: 0, yon: YON.sag, uzun: d - 2 * k, h: H0, ac: [od(-3), od(4.4)] }); b.duvar({ ...IC, y: H, x: HX, z: 0, yon: YON.sag, uzun: d - 2 * k, h: H0, ac: [od(-4), od(4.8)] }); b.duvar({ ...IC, y: H, x: sm, z: ara, yon: 0, uzun: sg, h: H0 }); b.duvar({ ...IC, y: H, x: -sm, z: ara, yon: 0, uzun: sg, h: H0 });
    const x0 = delik.x - delik.g / 2 - 0.03, z0 = delik.z - delik.d / 2 + 0.95, z1 = delik.z + delik.d / 2 + 0.04; b.korkuluk([[HX - 0.1, z1], [x0, z1], [x0, z0]], H, { tur: 'cila', renk: 0x6b4a2c }); E.lamba(b, -1, H + H0, 3, { guc: 6, menzil: 10 });
    b.duzCati(H + H0, { renk: dis, par: 0.8 }); K.kutu(g + 0.3, 0.16, d + 0.3, 0, H + H0 + 0.1, 0, 'siva', 0xd9d2be, { atla: 'ust,alt' }); b.antenDirek(g * 0.3, -2, 3.2); b.gunesEnerjisi(-g * 0.28, -1, 0.2);
    void yan; return { b, K, I: b.i, X, Z, sm, ara, k, bit: () => this._son(b, d, g, direk) };
  }
  _son(b, d, g, direk) {
    const K = b.d; if (direk) for (const s of [-1, 1]) bayrakDiregi(b, s * 4.4, d / 2 + 3.2, 6.4, b.arazi(s * 4.4, d / 2 + 3.2)); K.it(g / 2, 0, 0, PI / 2); b.klima(K, 1.2, 2.7, 0); K.cek(); b.inis(-g / 2 - 0.05, -d / 2 + 0.2, H + H0, -1); b.inis(g / 2 + 0.05, d / 2 - 0.2, H + H0, 1); b.sayac(K, 0, 0); K; this.siperler.push({ konum: b.dunya(g / 2 + 1, 0, 2), yuksek: 2 }); b.bitir();
  }
  _yer(k, p) { this.yetkiliYerleri.push({ k, ...p }); }
  _bekleme(b, x, z, ry, n = 1) { for (let i = 0; i < n; i++) E.bank(b, x, z + i * 1.8, ry, { g: 1.6 }); }

  _garnizon(r) {
    const { b, I, X, Z, sm, ara, bit } = this._bina(r, { dis: 0xc9b896, tabela: 'GARNİZON KOMUTANLIĞI', on: { solKapi: -3 } }); const P = (k, p) => this._yer(k, p);
    /* hol: nöbetçi subayı masası */
    P('nobetci', makam(b, -1.9, -2.6, 0, 0, { g: 1.3, renk: 0x5e6846 })); this._bekleme(b, -2.85, 1.0, PI / 2); levha(b, 'NÖBETÇİ SUBAYI', -1.9, 2.5, -Z + 0.02, 0, 1.2, 0.2); I.yaprak(1.5, 1.03, -HX + 0.1, 1.8, -4.8, 'atlas', 0xffffff, { ry: PI / 2, uv: pano('gar', 'GÜNLÜK EMİR', ['NÖBET', 'İKMAL', 'EĞİTİM', 'DUYURU', 'İZİN', 'TAMİM']) });
    /* sol: harekât salonu, ortada kabartma harita */
    const hx = -sm; E.masa(b, hx, 0.4, 0, { g: 4.2, d: 2.1, renk: 0x5a3f28, ust: (Q, y) => { Q.yaprak(3.9, 1.9, 0, y + 0.004, 0, 'atlas', 0xffffff, { rx: -PI / 2, uv: E.haritaUV() }); for (let i = 0; i < 16; i++) { const px = -1.7 + (i * 1.37 % 3.4), pz = -0.7 + (i * 0.83 % 1.4); Q.kutu(0.09, 0.05, 0.06, px, y + 0.03, pz, 'saten', i % 3 ? 0x2f6a9a : 0xb3261c); if (i % 4 === 0) { Q.cubuk([px, y, pz], [px, y + 0.18, pz], 0.004, 'metal', 0xb9b9b2, { s: 4 }); Q.kutu(0.08, 0.05, 0.004, px + 0.04, y + 0.155, pz, 'saten', 0xb3261c); } } } });
    for (const s of [-1.3, 0, 1.3]) { E.sandalye(b, hx + s, 1.95, PI); E.sandalye(b, hx + s, -1.15, 0); } E.haritaPanosu(I, -X + 0.01, 1.9, 0.4, PI / 2, 2.4); for (let i = 0; i < 2; i++) { E.telsizMasasi(b, hx - 2 + i * 2.2, -Z + 0.45, 0); E.sandalye(b, hx - 2 + i * 2.2, -Z + 1.25, PI); } for (let i = 0; i < 2; i++) dolapRack(b, -X + 0.45, -4.4 + i * 0.8, PI / 2); levha(b, 'HAREKÂT BAŞKANLIĞI', -HX + 0.09, 2.6, 3, PI / 2, 1.5, 0.22); E.lamba(b, hx, H0, 0.4, { floresan: true, guc: 9, menzil: 12 }); P('harekat', { konum: b.dunya(hx + 2.7, 0, 0.4), yaw: PI / 2 });
    /* sağ ön: ikmal müdürü; sağ arka: arşiv */
    P('ikmal', makam(b, sm + 0.4, 1.9, 0)); E.dosyaDolabi(b, X - 0.3, 4.6, -PI / 2); E.dosyaDolabi(b, X - 0.3, 3.9, -PI / 2); E.cephaneSandigi(b, HX + 0.9, 0.5, 0.1, { kat: 2 }); levha(b, 'İKMAL MÜDÜRLÜĞÜ', HX - 0.09, 2.6, 3.4, -PI / 2, 1.3, 0.2); E.lamba(b, sm, H0, 3, { guc: 7, menzil: 9 });
    for (let i = 0; i < 4; i++) E.raf(b, HX + 1.2 + i * 1.9, -Z + 0.3, 0, { g: 1.6, h: 2.2, d: 0.4, icerik: (Q, y, k, gg) => { for (let q = 0; q < 12; q++) Q.kutu(0.09, 0.3, 0.26, -gg / 2 + 0.1 + q * (gg - 0.2) / 11, y + 0.15, 0, 'saten', [0x7a2f28, 0x3b4a34, 0x2f4a6a, 0x8a6a34][(q + k) % 4]); } }); levha(b, 'ARŞİV', HX - 0.09, 2.6, -4.4, -PI / 2, 0.8, 0.2); E.lamba(b, sm, H0, -3.6, { ciplak: true, guc: 4, menzil: 8 });
    /* üst: komutan makamı solda önde, brifing solda arkada, yaver sağda */
    E.hali(b, hx, 3.4, 5, 3.4, 0, 0, H); P('garnizonKomutani', makam(b, hx - 1.6, 2.6, 0.0, H, { g: 2.3, renk: 0x3f2a1a })); makamBayragi(b, hx - 3.4, 1.0, H); E.koltuk(b, -HX - 0.6, 1.4, -PI / 2, { y: H, g: 1.7, renk: 0x3a2a20, kirlent: false }); E.saksi(b, -X + 0.5, Z - 0.5, { y: H }); E.haritaPanosu(I, hx + 1.2, H + 1.9, ara + 0.09, 0, 1.7); E.lamba(b, hx, H + H0, 3, { guc: 8, menzil: 11 }); levha(b, 'GARNİZON KOMUTANI', -HX + 0.09, H + 2.6, 3, PI / 2, 1.5, 0.22);
    E.masa(b, hx, -3.6, 0, { y: H, g: 4.4, d: 1.3, renk: 0x5a3f28 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) E.sandalye(b, hx - 1.65 + i * 1.1, -3.6 + s * 1.0, s > 0 ? PI : 0, { y: H }); levha(b, 'BRİFİNG SALONU', -HX + 0.09, H + 2.6, -4.4, PI / 2, 1.3, 0.2); I.yaprak(2.6, 1.5, hx, H + 1.9, -Z + 0.02, 'saten', 0xf4f4f0); E.lamba(b, hx, H + H0, -3.6, { floresan: true, guc: 6, menzil: 9 });
    P('yaver', makam(b, sm, 2.2, 0, H, { g: 1.6 })); E.gardirop(b, X - 0.4, 4.4, -PI / 2, { y: H }); levha(b, 'EMİR SUBAYI', HX - 0.09, H + 2.6, 4, -PI / 2, 1.1, 0.2); E.lamba(b, sm, H + H0, 3, { guc: 6, menzil: 9 }); for (let i = 0; i < 2; i++) E.karyola(b, HX + 2.4 + i * 3, -4.6, 0, { y: H, renk: 0x59603f }); levha(b, 'NÖBETÇİ YATAKHANESİ', HX - 0.09, H + 2.6, -4.8, -PI / 2, 1.6, 0.2);
    /* önünde makam aracı */ donatim(this, r.x + 10, 157.4, (q, K) => { K.it(0, 0.05, 0); A.cip(K, 'GAR 001'); K.cek(); q.carp(0, 0.95, 0, 1.6, 1.9, 3.5); }, { aci: PI / 2 }); bit();
  }

  _askerlik(r) {
    const { b, I, X, Z, sm, bit } = this._bina(r, { dis: 0xd8cdb0, sus: 0x23415a, tabela: 'ASKERLİK ŞUBESİ' }), P = (k, p) => this._yer(k, p), hx = -sm;
    this._bekleme(b, -2.85, -1, PI / 2, 2); I.yaprak(1.5, 1.03, -HX + 0.1, 1.8, -4.6, 'atlas', 0xffffff, { ry: PI / 2, uv: pano('ask', 'ASKER ALMA', ['CELP', 'YOKLAMA', 'TERHİS', 'BEDEL', 'SEVK', 'SAĞLIK']) });
    /* sol: müracaat bankosu */ P('subeMemuru', banko(b, hx, -0.8, 0, 4.4)); for (let i = 0; i < 3; i++) E.dosyaDolabi(b, hx - 1.6 + i * 0.6, -Z + 0.4, 0); E.masa(b, hx + 1.4, -4.2, 0, { g: 1.5, d: 0.75, renk: 0x7a4f2c, ust: (Q, y) => evrak(Q, y, 0.2, 5) }); E.sandalye(b, hx + 1.4, -5.0, 0); this._bekleme(b, -X + 0.35, 2.6, PI / 2); levha(b, 'MÜRACAAT', -HX + 0.09, 2.6, 3, PI / 2, 1.1, 0.22); E.lamba(b, hx, H0, 1.5, { floresan: true, guc: 8, menzil: 11 });
    /* sağ ön: şube başkanı; sağ arka: muayene */ P('subeBaskani', makam(b, sm, 1.9, 0)); makamBayragi(b, X - 0.4, 0.2); levha(b, 'ŞUBE BAŞKANI', HX - 0.09, 2.6, 3.4, -PI / 2, 1.1, 0.2); E.lamba(b, sm, H0, 3, { guc: 7, menzil: 9 }); E.hastaYatagi(b, X - 1.2, -3.9, 0); E.ilacDolabi(b, HX + 1.0, -Z + 0.3, 0); I.kutu(0.5, 0.06, 0.4, sm - 0.4, 0.05, -1.6, 'saten', 0xd6d4cb); I.cubuk([sm - 0.4, 0.06, -1.8], [sm - 0.4, 1.9, -1.8], 0.03, 'metal', 0xb9bcb6); I.kutu(0.3, 0.03, 0.2, sm - 0.4, 1.75, -1.68, 'metal', 0xb9bcb6); levha(b, 'SAĞLIK MUAYENESİ', HX - 0.09, 2.6, -4.4, -PI / 2, 1.3, 0.2); E.lamba(b, sm, H0, -3.4, { floresan: true, guc: 6, menzil: 8 });
    /* üst: arşiv ve derslik */ for (let q = 0; q < 2; q++) for (let i = 0; i < 3; i++) { E.masa(b, hx - 1.6 + i * 1.6, 1.6 + q * 2, 0, { y: H, g: 1.1, d: 0.55, renk: 0x8a6238 }); E.sandalye(b, hx - 1.6 + i * 1.6, 2.3 + q * 2, PI, { y: H }); } I.kutu(3, 1.3, 0.05, hx, H + 1.7, -0.29, 'saten', 0x24382c); levha(b, 'DERSLİK', -HX + 0.09, H + 2.6, 3, PI / 2, 1, 0.2); for (let i = 0; i < 3; i++) E.raf(b, HX + 1 + i * 1.9, -Z + 0.3, 0, { y: H, g: 1.6, h: 2.2, d: 0.4, icerik: (Q, y, k, gg) => { for (let q = 0; q < 12; q++) Q.kutu(0.09, 0.3, 0.26, -gg / 2 + 0.1 + q * (gg - 0.2) / 11, y + 0.15, 0, 'saten', [0x7a2f28, 0x3b4a34, 0x2f4a6a, 0x8a6a34][(q + k) % 4]); } }); for (const x of [hx, sm]) for (const z of [3, -3.4]) E.lamba(b, x, H + H0, z, { guc: 5, menzil: 8 }); bit();
  }

  _jandarma(r) {
    const { b, I, X, Z, sm, bit } = this._bina(r, { dis: 0xbfc3ab, sus: 0x1f3f7a, tabela: 'JANDARMA KOMUTANLIĞI', renk: 0x33454e }), P = (k, p) => this._yer(k, p), hx = -sm;
    this._bekleme(b, -2.85, -1.4, PI / 2); I.yaprak(1.5, 1.03, -HX + 0.1, 1.8, -4.4, 'atlas', 0xffffff, { ry: PI / 2, uv: pano('jan', 'ARANIYOR', ['KAÇAKÇI', 'KAYIP', 'DEVRİYE', 'ASAYİŞ', 'TRAFİK', 'DUYURU']) });
    /* sol: karakol bankosu, telsiz, silahlık */ P('jandarmaKarakol', banko(b, hx + 0.6, 0.4, 0, 3.6, 0x3b5a7a)); E.telsizMasasi(b, hx - 1, -Z + 0.45, 0); E.sandalye(b, hx - 1, -Z + 1.25, PI); E.tufekRafi(b, -X + 0.28, -2.6, PI / 2, 8); E.askerDolabi(b, hx + 2, -Z + 0.35, 0, 4); levha(b, 'KARAKOL', -HX + 0.09, 2.6, 3, PI / 2, 1, 0.22); E.lamba(b, hx, H0, 1, { floresan: true, guc: 8, menzil: 11 });
    /* sağ ön: komutan; sağ arka: nezarethane */ P('jandarmaKomutani', makam(b, sm + 0.3, 1.9, 0)); makamBayragi(b, X - 0.4, 0.2); levha(b, 'JANDARMA KOMUTANI', HX - 0.09, 2.6, 3.4, -PI / 2, 1.4, 0.2); E.lamba(b, sm, H0, 3, { guc: 7, menzil: 9 }); for (let i = 0; i <= 26; i++) I.cubuk([HX + 1.9 + i * 0.16, 0, -2.6], [HX + 1.9 + i * 0.16, 2.6, -2.6], 0.014, 'metal', 0x3a3d38, { s: 6 }); for (const y of [0.1, 1.2, 2.55]) I.kutu(4.2, 0.06, 0.03, HX + 4, y, -2.6, 'metal', 0x3a3d38); b.carp(HX + 4, 1.3, -2.6, 4.2, 2.6, 0.1); E.bank(b, X - 0.4, -4.4, -PI / 2, { g: 1.6 }); levha(b, 'NEZARETHANE', HX - 0.09, 2.6, -4.4, -PI / 2, 1.1, 0.2); E.lamba(b, sm, H0, -3.4, { ciplak: true, guc: 4, menzil: 8 });
    for (let i = 0; i < 3; i++) E.ranza(b, hx - 2 + i * 1.9, 4.2, 0, { y: H }); E.askerDolabi(b, hx, 0.0, 0, 6, { y: H }); levha(b, 'KOĞUŞ', -HX + 0.09, H + 2.6, 3, PI / 2, 0.8, 0.2); for (const x of [hx, sm]) for (const z of [3, -3.4]) E.lamba(b, x, H + H0, z, { ciplak: true, guc: 4, menzil: 8 });
    for (const [dx, a, no] of [[-9, PI / 2, 'JAN 301'], [9.5, PI / 2, 'JAN 302']]) donatim(this, r.x + dx, 157.6, (q, K) => { K.it(0, 0.05, 0); A.cip(K, no); K.cek(); q.carp(0, 0.95, 0, 1.6, 1.9, 3.5); }, { aci: a }); bit();
  }

  _istihbarat(r) {
    const { b, I, X, Z, sm, bit } = this._bina(r, { dis: 0xa9ab9c, sus: 0x2a2d30, tabela: 'İSTİHBARAT ŞUBESİ', renk: 0x3a3f38, direk: false }), P = (k, p) => this._yer(k, p), hx = -sm;
    this._bekleme(b, -2.85, -1, PI / 2); /* sol: dinleme odası */ for (let i = 0; i < 2; i++) { E.telsizMasasi(b, hx - 1.1 + i * 2.1, -Z + 0.45, 0); E.sandalye(b, hx - 1.1 + i * 2.1, -Z + 1.25, PI); } for (let i = 0; i < 5; i++) dolapRack(b, -X + 0.45, -4 + i * 0.8, PI / 2, i % 2 ? 0x2f3330 : 0x3a3e38); P('istihbaratUzmani', makam(b, hx + 0.7, 2.0, 0, 0, { g: 1.6, renk: 0x3a3f38 })); levha(b, 'DİNLEME', -HX + 0.09, 2.6, 3, PI / 2, 0.9, 0.22); E.lamba(b, hx, H0, 0, { guc: 6, menzil: 9 });
    /* sağ: şube müdürü, duvarda ipli harita */ P('istihbaratMudur', makam(b, sm + 0.2, 1.9, 0)); E.haritaPanosu(I, X - 0.02, 1.9, 3, -PI / 2, 2.2); for (let i = 0; i < 6; i++) { const z0 = 2.2 + (i * 0.37 % 1.6), z1 = 2.3 + (i * 0.71 % 1.5); I.cubuk([X - 0.05, 1.5 + (i % 3) * 0.3, z0], [X - 0.05, 1.6 + ((i + 1) % 3) * 0.28, z1], 0.004, 'saten', 0xc22a1e, { s: 4 }); } levha(b, 'ŞUBE MÜDÜRÜ', HX - 0.09, 2.6, 3.4, -PI / 2, 1.1, 0.2); E.lamba(b, sm, H0, 3, { guc: 6, menzil: 9 }); for (let i = 0; i < 2; i++) E.dosyaDolabi(b, HX + 0.8 + i * 0.6, -Z + 0.4, 0); levha(b, 'EVRAK', HX - 0.09, 2.6, -4.4, -PI / 2, 0.8, 0.2); for (const x of [hx, sm]) for (const z of [3, -3.4]) E.lamba(b, x, H + H0, z, { ciplak: true, guc: 4, menzil: 8 }); E.masa(b, hx, 3, 0, { y: H, g: 2.2, d: 1.2, renk: 0x5e6846, ust: (Q, y) => { Q.yaprak(1.9, 1.0, 0, y + 0.004, 0, 'atlas', 0xffffff, { rx: -PI / 2, uv: E.haritaUV() }); } }); for (const s of [-0.7, 0.7]) E.sandalye(b, hx + s, 4.1, PI, { y: H }); b.canakAnten(-4, 2, 0.5); b.canakAnten(4, -2, -0.6); bit();
  }
  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { const m = e.konum.distanceToSquared(k); if (m < e.yaricap ** 2 && m < u && Math.abs(e.konum.y - k.y) < 2) { u = m; en = e; } } return en; }
}

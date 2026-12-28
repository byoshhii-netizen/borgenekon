/* ============================================================
   Fabrikalar.js — KÖZLÜPINAR SANAYİ SİTESİ (yalnız yapı)

   Kasabanın batısındaki yolun kuzey yanında üç hol:
     Közlü Çay Paketleme · Zarlement Tütün · Bozkır Füze Fabrikası
   Her holde boydan boya bant, bandın üstünde yürüyen mal, inip
   kalkan pres ve sevkiyat rampasında kamyonet vardır. Üretim
   durunca bant da durur. Hesap modes/Fabrika.js'tedir.
   ============================================================ */
import * as THREE from 'three';
import { donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { buyukHangar } from './Meydan.js';
import { levha, bayrakDiregi } from './AskeriYapilar.js';
import * as A from './Araclar.js';
import * as P from './SanayiParca.js';
import { fuzeGrubu, FUZELER } from '../entities/FuzeModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const FABRIKA_YER = { cay: { x: -114, z: 236 }, zarlement: { x: -158, z: 236 }, fuze: { x: -202, z: 236 } };
export const FABRIKA_LOT = { g: 40, d: 40, dz: 3 };
const G = 32, D = 21, H = 7.6, BANT_Y = 1.02, BANT_Z = 1.4, BOY = 24;
const GOR = {
  cay: { ad: 'KÖZLÜ ÇAY', alt: 'PAKETLEME FABRİKASI', renk: 0xc7cdbb, yan: 0x2f6a44, R: { ana: 0x2f6a44, yan: 0x3a4a40, celik: 0x8f9894, tank: 0xb8c4b6, serit: 0xb5342b } },
  zarlement: { ad: 'ZARLEMENT', alt: 'TÜTÜN FABRİKASI', renk: 0xd2c8b4, yan: 0x8f1f1c, R: { ana: 0x8f1f1c, yan: 0x4a4038, celik: 0x8f9894, tank: 0xc9bda6, serit: 0x8f1f1c } },
  fuze: { ad: 'BOZKIR FÜZE', alt: 'ÜRETİM TESİSİ', renk: 0xaab2ab, yan: 0x3d4a3c, R: { ana: 0x4d5a45, yan: 0x2f3632, celik: 0x8f9894, tank: 0xa7aea2, serit: 0xd9a92e } }
};
/** Bant yatağı, tamburlar, ayaklar. */
function bantYatagi(b, I, R) {
  I.kutu(BOY, 0.16, 1.1, 0, BANT_Y - 0.10, BANT_Z, 'saten', R.ana); I.kutu(BOY - 0.2, 0.03, 0.9, 0, BANT_Y, BANT_Z, 'duz', 0x1c1d1e); for (const s of [-1, 1]) { I.kutu(BOY, 0.10, 0.05, 0, BANT_Y + 0.05, BANT_Z + s * 0.52, 'metal', R.celik); I.silindir(0.12, 0.12, 1.0, s * BOY / 2, BANT_Y - 0.10, BANT_Z, 'metal', 0x55595a, { rx: PI / 2, s: 18 }); }
  for (let x = -BOY / 2 + 1; x <= BOY / 2 - 0.9; x += 2.2) for (const s of [-0.42, 0.42]) I.kutu(0.09, BANT_Y - 0.16, 0.09, x, (BANT_Y - 0.16) / 2, BANT_Z + s, 'metal', 0x55595a); b.carp(0, 0.55, BANT_Z, BOY + 0.4, 1.1, 1.2); I.kutu(1.4, 0.9, 0.5, BOY / 2 - 1.2, 0.45, BANT_Z + 0.9, 'saten', R.yan); I.kutu(0.30, 0.20, 0.02, BOY / 2 - 1.2, 0.72, BANT_Z + 1.16, 'isik', 0x8dffc0);
}
/** Üstünden geçen gözlü dolap: pres, tartı, paketleyici. */
const kabin = (b, I, x, R, g = 2.4, h = 2.3, ad = null) => { I.kutu(g, h - 1.5, 1.7, x, 1.5 + (h - 1.5) / 2, BANT_Z, 'saten', R.ana); for (const s of [-1, 1]) { I.kutu(0.14, 1.5, 1.7, x + s * (g / 2 - 0.07), 0.75, BANT_Z, 'saten', R.yan); } I.kutu(g * 0.7, 0.34, 0.02, x, h - 0.32, BANT_Z + 0.86, 'parlak', 0x1f3038); I.kutu(0.12, 0.12, 0.03, x + g / 2 - 0.24, 1.72, BANT_Z + 0.86, 'isik', 0xff5a3a); I.kutu(0.12, 0.12, 0.03, x + g / 2 - 0.44, 1.72, BANT_Z + 0.86, 'isik', 0x6aff9a); b.carp(x, 1.2, BANT_Z, g, 2.4, 1.8); void ad; };
const pano = (I, x, z, R) => { I.kutu(1.8, 2.0, 0.5, x, 1.0, z, 'saten', R.yan); for (let i = 0; i < 12; i++) I.kutu(0.07, 0.07, 0.02, x - 0.66 + (i % 6) * 0.26, 1.2 + Math.floor(i / 6) * 0.3, z + 0.26, i % 3 ? 'saten' : 'isik', [0xff5a3a, 0xd0cdbf, 0x6aff9a][i % 3]); I.kutu(0.9, 0.3, 0.02, x, 1.78, z + 0.26, 'isik', 0x8dffc0); };
const palet = (b, I, x, z, f) => { I.kutu(1.3, 0.14, 1.1, x, 0.08, z, 'ahsap', 0x9a7a4c); f(x, z); b.carp(x, 0.7, z, 1.3, 1.4, 1.1); };

const IC = {
  cay(b, I, R) {
    /* harman silosu, huni, yaprak kasaları */ for (const x of [-11, -7.4]) { I.torna([[0.3, 2.6], [1.3, 3.8], [1.3, 5.6], [0.6, 6.0]], x, 0, -5.6, 'metal', 0xb9c0bc, { s: 28 }); for (let q = 0; q < 4; q++) I.cubuk([x + Math.cos(q * PI / 2 + 0.8) * 1.2, 0, -5.6 + Math.sin(q * PI / 2 + 0.8) * 1.2], [x + Math.cos(q * PI / 2 + 0.8) * 1.2, 3.9, -5.6 + Math.sin(q * PI / 2 + 0.8) * 1.2], 0.07, 'saten', R.yan, { s: 6 }); b.carp(x, 1.5, -5.6, 2.6, 3, 2.6); } I.boru([[-9.2, 2.5, -5.6], [-9.2, 2.1, -3], [-9.6, 2.0, -0.6], [-9.8, 1.9, 1.2]], 0.16, 'metal', 0x9fa8a4, { s: 10 });
    for (let i = 0; i < 4; i++) palet(b, I, -13 + i * 1.7, 7.2, (x, z) => { for (let k = 0; k < 3; k++) { I.kutu(1.1, 0.34, 0.9, x, 0.34 + k * 0.36, z, 'ahsap', 0xb08a56); I.kutu(1.0, 0.04, 0.8, x, 0.51 + k * 0.36, z, 'kumas', 0x2c3a22); } }); for (let i = 0; i < 4; i++) palet(b, I, 6.4 + i * 1.8, 7.2, (x, z) => { for (let k = 0; k < 18; k++) I.kutu(0.34, 0.26, 0.42, x - 0.4 + (k % 3) * 0.4, 0.3 + Math.floor(k / 6) * 0.27, z + (Math.floor(k / 3) % 2 - 0.5) * 0.48, 'saten', k % 4 ? 0x2f6a44 : 0xb5342b); }); pano(I, 1.5, -9.6, R); b.carp(1.5, 1, -9.6, 1.8, 2, 0.6);
    kabin(b, I, -6, R); kabin(b, I, 0.6, R, 3.0, 2.6); kabin(b, I, 6.6, R);
  },
  zarlement(b, I, R) {
    /* tütün balyaları, kıyıcı tambur, sarma makinesi */ for (let i = 0; i < 9; i++) { const x = -13.4 + (i % 3) * 1.7, z = -8 + Math.floor(i / 3) * 1.25; I.kutu(1.5, 0.95, 1.05, x, 0.5 + (i % 2) * 0.0, z, 'kumas', 0x8a6236); for (const s of [-0.4, 0.4]) I.kutu(0.06, 0.98, 1.08, x + s, 0.5, z, 'kumas', 0x3f3222); } b.carp(-11.7, 0.6, -6.7, 5, 1.2, 3.8); I.silindir(1.2, 1.2, 3.4, -5.4, 1.9, -6.2, 'metal', 0x9aa09c, { rz: PI / 2, s: 32 }); for (const s of [-1, 1]) I.kutu(0.5, 1.9, 1.6, -5.4 + s * 1.5, 0.95, -6.2, 'saten', R.yan); b.carp(-5.4, 1.4, -6.2, 3.8, 2.8, 2.4); I.boru([[-3.8, 2.6, -6.2], [-3.2, 3.6, -5], [-3.4, 3.2, -1], [-4, 2.4, 1.3]], 0.15, 'metal', 0x9fa8a4, { s: 10 });
    kabin(b, I, -6.4, R, 3.4, 2.4); kabin(b, I, 0.2, R, 2.2, 2.2); kabin(b, I, 5.8, R, 2.8, 2.5); for (let i = 0; i < 5; i++) palet(b, I, 4.6 + i * 1.8, 7.2, (x, z) => { for (let k = 0; k < 24; k++) { const X = x - 0.42 + (k % 4) * 0.28, Y = 0.32 + Math.floor(k / 8) * 0.32, Z = z + (Math.floor(k / 4) % 2 - 0.5) * 0.46; I.kutu(0.25, 0.3, 0.42, X, Y, Z, 'saten', 0xe9e4d6); I.kutu(0.252, 0.12, 0.422, X, Y + 0.09, Z, 'saten', 0x8f1f1c); } }); pano(I, 6.5, -9.6, R); b.carp(6.5, 1, -9.6, 1.8, 2, 0.6);
  },
  fuze(b, I, R) {
    /* gövde beşikleri, torna tezgâhı, tavan vinci */ I.kutu(G - 1.4, 0.5, 0.6, 0, H - 1.5, -3.4, 'saten', 0xd9a92e); I.kutu(1.4, 0.7, 1.0, 5.2, H - 1.9, -3.4, 'saten', R.yan); for (const s of [-0.3, 0.3]) I.cubuk([5.2 + s, H - 2.2, -3.4], [5.2, 3.0, -3.4], 0.025, 'metal', 0x3a3d3c); I.kutu(0.5, 0.5, 0.3, 5.2, 2.9, -3.4, 'saten', 0xd9a92e);
    for (const [x, w] of [[-9.6, 7], [6.4, 6]]) for (const s of [-1, 1]) { I.profil([[-0.75, 0], [0.75, 0], [0.55, 0.85], [0.32, 0.62], [-0.32, 0.62], [-0.55, 0.85]], 0.3, x + s * w * 0.3, 0, -6.4, 'saten', R.ana, { ry: PI / 2 }); } b.carp(-9.6, 0.8, -6.4, 9.4, 1.6, 1.6); b.carp(6.4, 0.8, -6.4, 7.4, 1.6, 1.4);
    I.kutu(3.6, 1.0, 1.0, -11, 0.5, 7.2, 'saten', R.ana); I.silindir(0.42, 0.42, 1.0, -12.2, 1.4, 7.2, 'metal', 0x9aa09c, { rz: PI / 2, s: 26 }); I.silindir(0.2, 0.2, 1.8, -10.8, 1.4, 7.2, 'metal', 0xc3c7c4, { rz: PI / 2, s: 22 }); b.carp(-11, 0.9, 7.2, 3.6, 1.8, 1.1); for (let i = 0; i < 6; i++) { I.torna([[0.3, 0], [0.3, 0.2], [0.24, 0.62], [0.1, 0.98], [0.01, 1.1]], 5 + (i % 3) * 0.9, 0.1, 6.7 + Math.floor(i / 3) * 0.9, 'saten', i % 2 ? 0x8d9089 : 0x5b6244, { s: 22 }); } b.carp(5.9, 0.6, 7.1, 2.8, 1.2, 1.8); pano(I, 0, -9.6, R); b.carp(0, 1, -9.6, 1.8, 2, 0.6); kabin(b, I, -4, R, 3.2, 3.0); kabin(b, I, 5.2, R, 3.2, 3.0);
    for (const s of [-1, 1]) I.kutu(BOY + 3, 0.012, 0.12, 0, 0.012, BANT_Z + s * 1.7, 'saten', 0xd9a92e);
  }
};

export class Fabrikalar {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'fabrikalar'; for (const k of ['carpisanlar', 'siperler', 'icZeminler', 'etkilesimler', 'kapilar', 'yolAlanlari', 'yetkiliYerleri', 'oynak']) this[k] = []; this.fabrika = true; this.calisiyor = { cay: 0, zarlement: 0, fuze: 0 }; this.hat = {}; this.t = 0; this.noktalar = {};
    const Y = this.y = Math.max(0.35, ...Object.values(FABRIKA_YER).map((q) => arazi.yukseklik(q.x, q.z + 24))) + 0.05; arazi.duzleToplu(Object.values(FABRIKA_YER).map((q) => ({ x: q.x, z: q.z + FABRIKA_LOT.dz, yarimG: FABRIKA_LOT.g / 2, yarimD: FABRIKA_LOT.d / 2, gecis: 7, y: Y })));
    for (const k in FABRIKA_YER) this._kur(k, Y); donatimBitir(this, { ad: 'fabrika-donatim', gorus: 90 });
  }
  _kur(k, Y) {
    const q = FABRIKA_YER[k], W = GOR[k], R = W.R; this.noktalar[k] = [V(q.x + 11, Y, q.z + 14)];
    /* beton saha, giriş yolu */ donatim(this, q.x, q.z + FABRIKA_LOT.dz, (b, K) => { K.kutu(FABRIKA_LOT.g - 3, 0.3, FABRIKA_LOT.d - 3, 0, -0.10, 0, 'beton', 0x8e8a7e, { atla: 'alt' }); }, { y: Y, ad: 'saha' }); this.yolAlanlari.push(zeminKaydi(q.x, q.z + FABRIKA_LOT.dz, 0, FABRIKA_LOT.g / 2, FABRIKA_LOT.d / 2, 0, 0));
    const b = buyukHangar(this, { x: q.x, z: q.z, aci: 0, y: Y + 0.09, g: G, d: D, h: H, mal: 'saten', nervur: W.yan, renk: W.renk, tabela: `${W.ad} ${W.alt}`, yazi: { zemin: '#' + W.yan.toString(16).padStart(6, '0'), yazi: '#f4f0e0', kenar: '#e0b95a' }, ic: (y) => { bantYatagi(y, y.i, R); IC[k](y, y.i, R); y.etkilesim('fabrika', 13.2, 0.8, 5.6, 2.6, `${W.ad} · ÜRETİMİ YÖNET`, { tesis: k }); y.i.kutu(1.5, 0.76, 0.8, 13.6, 0.38, 5.6, 'ahsap', 0x7a5a38); y.i.kutu(0.5, 0.32, 0.04, 13.6, 0.98, 5.5, 'duz', 0x15181a); y.i.kutu(0.44, 0.26, 0.01, 13.6, 0.98, 5.525, 'isik', 0x8dd0ff); y.carp(13.6, 0.4, 5.6, 1.5, 0.8, 0.8); } }); void b;
    /* dış donatım: baca ya da siklon, sevkiyat kamyoneti, tabela, bayrak */
    if (k !== 'fuze') donatim(this, q.x - 19.0, q.z - 6, (d, K) => { K.torna([[0.75, 0], [0.75, 0.4], [0.5, 0.7], [0.42, 12.6], [0.52, 12.8], [0.52, 13.4]], 0, 0, 0, 'metal', 0x9aa09c, { s: 24 }); for (const y of [4, 8, 12]) K.simit(0.5, 0.05, 0, y, 0, 'saten', W.yan, { rx: PI / 2, s: 22, k: 5 }); K.boru([[0, 3.4, 0], [1.4, 3.6, 0], [2.9, 4.2, 0]], 0.3, 'metal', 0x8f9894, { s: 12 }); d.carp(0, 6, 0, 1.4, 12, 1.4); }, { y: Y, ad: 'fbaca' });
    donatim(this, q.x + 12.4, q.z + 17.4, (d, K) => { K.it(0, 0.06, 0, PI); A.kamyonet(K, k === 'cay' ? 0x2f6a44 : k === 'zarlement' ? 0xe2dccb : 0x4d5a45, 'kasa', '63 F ' + (k === 'cay' ? '021' : k === 'zarlement' ? '019' : '085')); K.cek(); d.carp(0, 1, 0, 2, 2, 5); for (let i = 0; i < 3; i++) K.kutu(1.2, 0.9, 1.0, -4.4 - i * 1.5, 0.5, 1 + (i % 2) * 0.5, 'ahsap', 0x9a7a4c); d.carp(-5.9, 0.5, 1.2, 4.4, 1, 1.6); bayrakDiregi(d, -28.6, 6.0, 7); levha(d, W.ad, -12.4, 1.7, 7.4, 0, 4.2, 0.7); for (const s of [-1.8, 1.8]) K.kutu(0.12, 1.5, 0.12, -12.4 + s, 0.75, 7.36, 'metal', 0x55595a); }, { y: Y, ad: 'sevkiyat' });
    /* oynayan: mal ve pres */
    const g = this.hat[k] = { mal: [], pres: null }, y0 = Y + 0.09 + BANT_Y + 0.02; if (k === 'fuze') { for (let i = 0; i < 2; i++) { const kap = new THREE.Group(), f = fuzeGrubu('sahbaz'); f.rotation.z = -PI / 2; f.position.set(-FUZELER.sahbaz.L / 2, 0.40, 0); kap.add(f, P.parcaGrubu((K) => { for (const s of [-1.1, 1.1]) K.profil([[-0.4, 0], [0.4, 0], [0.3, 0.3], [0.17, 0.2], [-0.17, 0.2], [-0.3, 0.3]], 0.16, s, 0, 0, 'saten', 0xd9a92e, { ry: PI / 2 }); }, 'besik')); g.mal.push(P.oynat(this, kap)); }
      for (const [t, x] of [['zelzele', -13.6], ['alaz', 3.8]]) { const f = fuzeGrubu(t); f.rotation.z = -PI / 2; f.position.set(q.x + x, Y + 0.09 + (t === 'zelzele' ? 1.12 : 1.02), q.z - 6.4); this.nesne.add(f); } }
    else { const o = P.parcaGrubu((K) => { if (k === 'cay') { K.kutu(0.30, 0.38, 0.20, 0, 0.19, 0, 'saten', 0x2f6a44); K.kutu(0.302, 0.14, 0.202, 0, 0.17, 0, 'saten', 0xe9e2c8); K.kutu(0.303, 0.03, 0.203, 0, 0.26, 0, 'saten', 0xb5342b); } else { K.kutu(0.26, 0.40, 0.14, 0, 0.20, 0, 'saten', 0xe9e4d6); K.kutu(0.262, 0.17, 0.142, 0, 0.315, 0, 'saten', 0x8f1f1c); } }, 'mal'); for (let i = 0; i < 16; i++) g.mal.push(P.oynat(this, i ? o.clone() : o)); }
    g.pres = P.oynat(this, P.parcaGrubu((K) => { K.kutu(1.5, 0.18, 0.9, 0, 0, 0, 'metal', 0xb9c0bc); K.silindir(0.10, 0.10, 0.9, 0, 0.5, 0, 'metal', 0xd2d6d3, { s: 14 }); }, 'pres')); g.x = q.x; g.z = q.z + BANT_Z; g.y = y0; g.px = q.x + (k === 'cay' ? -2.7 : k === 'zarlement' ? -2.7 : 0.6); this._diz(k, 0);
  }
  _diz(k, t) { const g = this.hat[k], n = g.mal.length, v = k === 'fuze' ? 0.5 : 0.8; for (let i = 0; i < n; i++) { const u = (t * v / (BOY - 2) + i / n) % 1, m = g.mal[i]; m.position.set(g.x + (u - 0.5) * (BOY - 2) * (k === 'fuze' ? 0.78 : 1), g.y, g.z); } g.pres.position.set(g.px, g.y + 1.0 + Math.abs(Math.sin(t * 2.1)) * 0.42, g.z); }
  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { const m = e.konum.distanceToSquared(k); if (m < e.yaricap ** 2 && m < u && Math.abs(e.konum.y - k.y) < 2) { u = m; en = e; } } return en; }
  get duman() { return Object.keys(this.calisiyor).filter((k) => k !== 'fuze' && this.calisiyor[k]).map((k) => V(FABRIKA_YER[k].x - 19, this.y + 13.6, FABRIKA_YER[k].z - 6)); }
  guncelle(dt) { if (!this.nesne.visible) return; if (!this._ac) { this._ac = true; P.oynaklariAc(this); } this.t += dt; for (const k in this.hat) if (this.calisiyor[k]) { this.hat[k].t = (this.hat[k].t ?? 0) + dt; this._diz(k, this.hat[k].t); } }
}

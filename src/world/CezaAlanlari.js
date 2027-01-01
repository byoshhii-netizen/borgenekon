/* ============================================================
   CezaAlanlari.js — İÇTİMA ALANLARI, İNFAZ ALANI, ATIŞ DUVARI

   Üç içtima alanı (kışla, atom yolu, havalimanı): çizgili beton
   saha, kürsü, sancak direği. İdam sehpası eğitim alanının
   yanında, atış duvarı hastanenin doğusunda. Yalnız yerleri kurar;
   ne olacağı modes/Ictima.js ve modes/Ceza.js'tedir.
   ============================================================ */
import * as THREE from 'three';
import { donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { bayrakDiregi, levha } from './AskeriYapilar.js';
import { projektor } from './Cevre.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YS = 0x59633f, SAR = 0xd9b23a, BEY = 0xe6e3d6;
/** yaw: askerin baktığı yön (kürsüye doğru). Kürsü sahanın ön kenarındadır. */
export const ICTIMA_YER = [
  { ad: 'Kışla', x: 32, z: 122, g: 26, d: 18, yaw: 0 }, { ad: 'Atom yolu', x: -110, z: 140, g: 28, d: 19, yaw: 0 }, { ad: 'Havalimanı', x: 29, z: 325, g: 27, d: 19, yaw: PI }
];
export const SEHPA = { x: -152, z: 106 }, DUVAR = { x: 85, z: 117 };

export class CezaAlanlari {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'ceza-alanlari'; for (const k of ['carpisanlar', 'siperler', 'icZeminler', 'etkilesimler', 'kapilar', 'yolAlanlari', 'yetkiliYerleri', 'oynak']) this[k] = [];
    const kot = (x, z, g, d) => { let y = -1e9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) y = Math.max(y, arazi.yukseklik(x + i * g / 2, z + j * d / 2)); return y - 0.25; }, duz = [], yer = (o, g, d) => { o.y = kot(o.x, o.z, g, d) + 0.1; duz.push({ x: o.x, z: o.z, yarimG: g / 2 + 0.6, yarimD: d / 2 + 0.6, gecis: 5, y: o.y }); this.yolAlanlari.push(zeminKaydi(o.x, o.z, 0, g / 2 + 0.6, d / 2 + 0.6, 0, 0)); };
    for (const a of ICTIMA_YER) yer(a, a.g, a.d); yer(SEHPA, 15, 13); yer(DUVAR, 14, 15); arazi.duzleToplu(duz); this.ictima = ICTIMA_YER.map((a) => this._saha(a)); this._sehpa(SEHPA); this._duvar(DUVAR); donatimBitir(this, { ad: 'ceza-donatim', gorus: 70 });
  }
  _saha(a) {
    const { x, z, g, d, y } = a, on = a.yaw === 0 ? 1 : -1; /* yerel +Z kürsü yönü */
    donatim(this, x, z, (b, K) => {
      K.kutu(g, 0.4, d, 0, -0.142, 0, 'beton', 0x9b978a, { atla: 'alt' }); for (const s of [-1, 1]) { K.kutu(0.3, 0.16, d + 0.3, s * (g / 2 + 0.1), 0.05, 0, 'beton', BEY); K.kutu(g + 0.5, 0.16, 0.3, 0, 0.05, s * (d / 2 + 0.1), 'beton', BEY); }
      /* sıra çizgileri ve manga noktaları */ for (let i = 0; i < 6; i++) K.kutu(g - 5, 0.006, 0.08, 0, 0.062, 1.6 - i * 1.5, 'saten', i ? BEY : SAR); for (const s of [-1, 1]) K.kutu(0.08, 0.006, 8.4, s * (g / 2 - 2.4), 0.062, -2.2, 'saten', SAR);
      /* kürsü: üç basamak, korkuluk, mikrofon */ const Z = d / 2 - 1.8; K.kutu(3.4, 0.62, 2.2, 0, 0.36, Z, 'beton', 0xb7b19d); K.kutu(3.5, 0.08, 2.3, 0, 0.70, Z, 'tahta', 0x7a5a38); for (let i = 0; i < 3; i++) K.kutu(1.1, 0.2, 0.32, -2.2 + i * 0.0, 0.15 + i * 0.2, Z - 0.5 + i * 0.34, 'beton', 0xa9a495); for (const s of [-1, 1]) K.boru([[s * 1.6, 0.72, Z - 1.0], [s * 1.6, 1.62, Z - 1.0], [s * 1.6, 1.62, Z + 1.0], [s * 1.6, 0.72, Z + 1.0]], 0.026, 'metal', YS, { s: 8 }); K.boru([[-1.6, 1.62, Z + 1.0], [1.6, 1.62, Z + 1.0]], 0.026, 'metal', YS, { s: 8 });
      K.kutu(0.62, 1.06, 0.42, 0, 1.26, Z - 0.62, 'ahsap', 0x6b4a2c, { daralt: 0.1 }); K.it(0, 1.84, Z - 0.60, 0, 0.3); K.kutu(0.70, 0.05, 0.50, 0, 0, 0, 'ahsap', 0x7d5835); K.cek(); K.boru([[0.12, 1.86, Z - 0.7], [0.12, 2.06, Z - 0.66], [0.10, 2.12, Z - 0.56]], 0.010, 'metal', 0x1c1f1e, { s: 6 }); K.kure(0.030, 0.10, 2.12, Z - 0.54, 'duz', 0x141616, { s: 10 }); K.yaprak(0.36, 0.36, 0, 1.30, Z - 0.836, 'duz', 0xa51820, { ry: PI });
      b.carp(0, 0.36, Z, 3.4, 0.72, 2.2); bayrakDiregi(b, g / 2 - 2.0, Z + 0.4, 9); levha(b, `${a.ad.toLocaleUpperCase('tr-TR')} İÇTİMA ALANI`, -g / 2 + 3.4, 1.7, Z + 0.9, PI, 4.6, 0.7); for (const s of [-2, 2]) K.kutu(0.11, 1.6, 0.11, -g / 2 + 3.4 + s, 0.8, Z + 0.95, 'metal', 0x55595a); /* banklar, ağaç sandığı */ for (const s of [-1, 1]) { K.kutu(0.42, 0.06, 3.6, s * (g / 2 - 0.7), 0.46, -1, 'tahta', 0x8a6a42); for (const q of [-1.4, 1.4]) K.kutu(0.36, 0.44, 0.08, s * (g / 2 - 0.7), 0.24, -1 + q, 'metal', 0x4b5247); b.carp(s * (g / 2 - 0.7), 0.25, -1, 0.45, 0.5, 3.6); }
    }, { aci: on > 0 ? 0 : PI, y, ad: 'ictima' }); projektor(this, x - (g / 2 - 0.4) * on, z + (d / 2 - 0.4) * on, 8, 0); this.icZeminler.push(zeminKaydi(x, z, 0, g / 2, d / 2, y + 0.058, y + 6, { acik: true }));
    const ic = (lx, lz) => V(x + lx * on, y + 0.06, z + lz * on), K = ic(0, d / 2 - 1.8); this.etkilesimler.push({ tur: 'ictimaKursu', alan: ICTIMA_YER.indexOf(a), konum: K.clone().setY(y + 0.75), yaricap: 2.6, metin: 'KÜRSÜ · İÇTİMA' });
    return { ad: a.ad, merkez: ic(0, 0), kursu: K, yon: on > 0 ? 0 : PI, ic, g, d, y: y + 0.06 };
  }
  /** Sehpa: basamaklı ahşap platform, iki dikme, üst kiriş, kol. Askısı görünmez. */
  _sehpa(o) {
    const y = o.y; donatim(this, o.x, o.z, (b, K) => { const A1 = 0x6b4e30, A2 = 0x7d5c3a; K.kutu(15, 0.36, 13, 0, -0.13, 0, 'beton', 0x8d897c, { atla: 'alt' }); /* platform */ for (let i = 0; i < 14; i++) K.kutu(0.40, 0.08, 4.0, -2.8 + i * 0.43, 1.70, -1.4, 'tahta', i % 2 ? A1 : A2); for (const x of [-2.8, 0, 2.8]) for (const z of [-3.2, 0.4]) K.kutu(0.2, 1.66, 0.2, x, 0.83, z, 'ahsap', A1); for (const z of [-3.2, 0.4]) K.kutu(6.0, 0.2, 0.16, 0, 1.56, z, 'ahsap', A1); for (const s of [-1, 1]) K.cubuk([s * 2.8, 0.2, 0.42], [s * 0.2, 1.5, 0.42], 0.06, 'ahsap', A1, { s: 6 }); K.kutu(5.8, 1.5, 0.05, 0, 0.8, -3.28, 'tahta', 0x4c3824); for (const s of [-1, 1]) K.kutu(0.05, 1.5, 3.7, s * 2.86, 0.8, -1.4, 'tahta', 0x4c3824); K.kutu(5.8, 1.5, 0.05, 0, 0.8, 0.46, 'tahta', 0x4c3824);
      /* basamaklar, korkuluk */ for (let i = 0; i < 7; i++) K.kutu(1.4, 0.07, 0.34, 3.6 + 0, 0.24 + i * 0.24, 1.0 - i * 0.34, 'tahta', A2); for (const s of [-0.7, 0.7]) K.cubuk([3.6 + s, 0.12, 1.2], [3.6 + s, 1.74, -1.16], 0.05, 'ahsap', A1, { s: 6 }); K.kutu(1.5, 0.08, 1.4, 3.6, 1.70, -1.8, 'tahta', A1); for (const p of [[4.3, -1.2], [4.3, -2.4], [2.9, -3.2], [-2.8, -3.2], [-2.8, 0.4], [2.8, 0.4]]) K.kutu(0.09, 1.0, 0.09, p[0], 2.24, p[1], 'ahsap', A1); K.kutu(5.6, 0.07, 0.08, 0, 2.72, -3.2, 'ahsap', A2); K.kutu(0.08, 0.07, 3.6, -2.8, 2.72, -1.4, 'ahsap', A2);
      /* dikmeler, kiriş, payandalar, kol */ for (const s of [-1, 1]) { K.kutu(0.24, 3.4, 0.24, s * 1.7, 3.4, -1.4, 'ahsap', A1); K.cubuk([s * 1.7, 4.3, -1.4], [s * 0.9, 5.0, -1.4], 0.07, 'ahsap', A2, { s: 6 }); } K.kutu(4.2, 0.26, 0.26, 0, 5.1, -1.4, 'ahsap', A1); K.kutu(1.2, 0.02, 1.2, 0, 1.752, -1.4, 'tahta', 0x5a4128); K.kutu(0.16, 0.5, 0.3, -2.2, 1.98, -0.6, 'metal', 0x3a3f3c); K.cubuk([-2.2, 2.2, -0.6], [-2.2, 2.85, -0.25], 0.024, 'metal', 0x8b8e8a); K.kure(0.05, -2.2, 2.88, -0.23, 'saten', 0xa51820, { s: 12 });
      b.carp(0, 0.85, -1.4, 6, 1.7, 4); levha(b, 'ASKERÎ MAHKEME İNFAZ ALANI', -4.4, 1.8, 5.2, 0, 4.4, 0.7); for (const s of [-2, 2]) K.kutu(0.11, 1.7, 0.11, -4.4 + s, 0.85, 5.15, 'metal', 0x55595a); for (let i = 0; i < 6; i++) { K.kutu(0.14, 1.0, 0.14, -6 + i * 2.4, 0.5, 3.4, 'metal', 0x4b5247); if (i < 5) K.boru([[-6 + i * 2.4, 0.95, 3.4], [-4.8 + i * 2.4, 0.78, 3.4], [-3.6 + i * 2.4, 0.95, 3.4]], 0.02, 'kumas', 0x8f1f1c, { s: 6 }); }
    }, { y, ad: 'sehpa' }); this.icZeminler.push(zeminKaydi(o.x, o.z, 0, 7.5, 6.5, y + 0.05, y + 6, { acik: true })); this.icZeminler.push(zeminKaydi(o.x, o.z - 1.4, 0, 3.0, 2.0, y + 1.75, y + 7, {}));
    this.sehpa = { yer: V(o.x, y + 1.76, o.z - 1.4), yon: 0, muhafiz: [V(o.x - 2.2, y + 0.06, o.z + 1.6), V(o.x + 2.2, y + 0.06, o.z + 1.6)], seyir: V(o.x, y + 0.06, o.z + 5.0), merkez: V(o.x, y, o.z) }; this.etkilesimler.push({ tur: 'infaz', yer: 'as', konum: V(o.x, y + 0.8, o.z + 3.2), yaricap: 3.4, metin: 'İNFAZ ALANI' });
  }
  /** Kum torbası ve kütükten atış duvarı, önünde direk, on iki metrede atış çizgisi. */
  _duvar(o) {
    const y = o.y; donatim(this, o.x, o.z, (b, K) => { K.kutu(14, 0.36, 15, 0, -0.13, 0, 'beton', 0x8d897c, { atla: 'alt' }); for (let i = 0; i < 9; i++) K.torna([[0.02, 0], [0.17, 0.03], [0.17, 9.6], [0.02, 9.62]], -4.8, 0.2 + i * 0.33, -6.6, 'tahta', i % 2 ? 0x6b4e30 : 0x7a5a38, { rz: -PI / 2, s: 10 }); for (const x of [-4.6, -1.5, 1.5, 4.6]) K.kutu(0.24, 3.4, 0.24, x, 1.7, -6.92, 'ahsap', 0x4c3824); for (let j = 0; j < 5; j++) for (let i = 0; i < 15; i++) K.torna([[0.02, 0], [0.14, 0.05], [0.15, 0.3], [0.14, 0.55], [0.02, 0.6]], -4.5 + i * 0.62 + (j % 2) * 0.3, 0.16 + j * 0.24, -6.2 + (i % 3) * 0.03, 'kumas', [0x9a8558, 0x8a7750, 0xa38f60][(i + j) % 3], { rz: -PI / 2, s: 8 }); b.carp(0, 1.6, -6.5, 10, 3.2, 0.9); K.kutu(0.2, 2.1, 0.2, 0, 1.05, -5.2, 'ahsap', 0x5a4128); K.kutu(7, 0.006, 0.12, 0, 0.062, 4.0, 'saten', 0xe6e3d6); for (let i = 0; i < 5; i++) K.kutu(0.5, 0.006, 0.5, -2.8 + i * 1.4, 0.063, 4.4, 'saten', SAR);
      levha(b, 'ATIŞ DUVARI · GİRİLMEZ', -4.4, 1.8, 6.9, 0, 4.0, 0.7); for (const s of [-1.8, 1.8]) K.kutu(0.11, 1.7, 0.11, -4.4 + s, 0.85, 6.85, 'metal', 0x55595a); }, { y, ad: 'atis-duvari' }); this.icZeminler.push(zeminKaydi(o.x, o.z, 0, 7, 7.5, y + 0.05, y + 6, { acik: true }));
    this.duvar = { yer: V(o.x, y + 0.06, o.z - 4.7), yon: 0, manga: Array.from({ length: 5 }, (_, i) => V(o.x - 2.8 + i * 1.4, y + 0.06, o.z + 4.4)), seyir: V(o.x + 4.6, y + 0.06, o.z + 5.4), merkez: V(o.x, y, o.z) }; this.etkilesimler.push({ tur: 'infaz', yer: 'kursun', konum: V(o.x + 4.2, y + 0.8, o.z + 5.2), yaricap: 3.2, metin: 'ATIŞ DUVARI' });
  }
  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { if (e.gizli?.()) continue; const m = e.konum.distanceToSquared(k); if (m < e.yaricap ** 2 && m < u && Math.abs(e.konum.y - k.y) < 2.4) { u = m; en = e; } } return en; }
}

/* ============================================================
   Sehir.js — KÖZLÜPINAR, HUDUT KASABASI

   Sınırın çok gerisinde, cephe sesinin ancak uzaktan duyulduğu
   bir Anadolu kasabası: iki yanı dükkânlı asfalt cadde, iki ara
   sokak, saat kuleli ve çeşmeli meydan, belediye, okul, açık
   pazar yeri, arka sokaklarda evler, durak, park, bostan.

   Tasarım kuralları
   -----------------
   · Her evin, her dükkânın kapısı açılır, içi döşelidir.
   · Dükkânlarda esnaf durur, F ile alışveriş yapılır.
   · Binalar Mimar kitinden çıkar; temel araziye iner, kapı önü
     basamaklıdır. Kaldırım ve meydan gerçek zemindir (ayaklar
     taşa batmaz).
   · Donanım küme küme kurulur: ekranda olmayan küme çizilmez.

   Eksen: +X doğu, +Z kuzey (ülkenin içi). Cadde z = 215.
   ============================================================ */

import * as THREE from 'three';
import { yerlestir } from '../core/Kurucu.js';
import { donatim, donatimBitir, zeminBul, zeminKaydi, Yapi, YON } from './Mimar.js';
import { evKur, camasir } from './Evler.js';
import { dukkanKur, IC } from './Dukkanlar.js';
import { sebzeKasasi, urunKoy } from './Urunler.js';
import { atlasCiz, tabelaUV } from './YapiMalzeme.js';
import * as E from './Esya.js';
import * as A from './Araclar.js';

const PI = Math.PI;
export const SEHIR_MERKEZ = new THREE.Vector3(0, 0, 215);

/* Kasaba sınırı: minimap ve görev bölgesi için. */
export const SEHIR_ALAN = { xMin: -92, xMax: 92, zMin: 170, zMax: 262 };

const CADDE_Z = 215;          // ana cadde ekseni
const CADDE_GEN = 9.0;        // asfalt genişliği
const KALDIRIM = 3.0;
const SOKAK = [-46, 44];      // ara sokakların x'i
const SOKAK_GEN = 5.6;
const KY = 0.16;              // kaldırım yüksekliği
const ON_G = CADDE_Z - CADDE_GEN / 2 - KALDIRIM;   // güney cephe hattı
const ON_K = CADDE_Z + CADDE_GEN / 2 + KALDIRIM;   // kuzey cephe hattı

/* ------------------------------------------------------------
   Yapı listesi. sira: 'G' güney sırası (kapı kuzeye), 'K' kuzey
   sırası (kapı güneye); z verilirse arka sokakta durur.
   ------------------------------------------------------------ */
const DUKKANLAR = [
  { tur: 'berber', x: -27.2, g: 7.2, d: 8, sira: 'G', kat: 2, ay: 1, tabela: 'BERBER SELAHATTİN', altYazi: 'SAÇ · SAKAL · DAMAT TIRAŞI', renk: 0xc9d2c4, tente: 0x2f5a86, kepenk: 0x5a6a7a },
  { tur: 'cayevi', x: -16.8, g: 11.4, d: 9, sira: 'G', kat: 1, ay: 1, tabela: 'ŞEHİT PINARI ÇAY OCAĞI', renk: 0xd9c49a, tente: 0x7a2f28, dograma: 0x6b4a2c, ortaKapi: false, acikKapi: true },
  { tur: 'market', x: -3.2, g: 13.6, d: 10.4, sira: 'G', kat: 2, ay: 1, h: 3.7, tabela: 'KÖZLÜPINAR MARKET', altYazi: 'GIDA · TEMİZLİK · ŞARKÜTERİ', renk: 0xe2dccb, tente: null, dograma: 0x8f2620, kapiG: 2.0, otomatik: true, tabelaRenk: '#b5271f', tabelaYazi: '#ffffff', tabelaKenar: '#ffd24a', cati: 'duz' },
  { tur: 'firin', x: 8.6, g: 8, d: 8.4, sira: 'G', kat: 1, ay: -1, tabela: 'HALK FIRINI', altYazi: 'ODUN ATEŞİNDE', renk: 0xdcb98a, tente: 0xb0702a, acikKapi: true },
  { tur: 'kasap', x: 17, g: 7.4, d: 8, sira: 'G', kat: 2, ay: 1, tabela: 'KASAP DURMUŞ', renk: 0xd8cdb8, tente: 0xa3241e, kepenk: 0x7a3a30 },
  { tur: 'eczane', x: 25.2, g: 7.6, d: 8, sira: 'G', kat: 2, ay: -1, tabela: 'HAYAT ECZANESİ', renk: 0xdfe6df, tente: 0x2f7a4a, tabelaRenk: '#f4f6f0', tabelaYazi: '#1f7a3a', tabelaKenar: '#c42a22', eczane: true, kepenk: 0x5f7a6a },
  { tur: 'terzi', x: -31.6, g: 7.4, d: 8, sira: 'K', kat: 1, ay: 1, tabela: 'TERZİ NECMETTİN', altYazi: 'ÖLÇÜYE DİKİM · TADİLAT', renk: 0xd4c4a4, tente: 0x5a4a7a },
  { tur: 'bakkal', x: -22.8, g: 8.6, d: 8, sira: 'K', kat: 2, ay: -1, tabela: 'BAKKAL HÜSEYİN', altYazi: 'VERESİYE DEFTERİ DOLDU', renk: 0xd6c08e, tente: 0x2f6a4a, kepenk: 0x4d6a5a },
  { tur: 'cayevi', x: 16.4, g: 11.4, d: 9, sira: 'K', kat: 1, ay: -1, tabela: 'HUDUT KIRAATHANESİ', altYazi: 'TAVLA · OKEY · SOHBET', renk: 0xc8a982, tente: 0x3f5a3a, dograma: 0x5a3f28, acikKapi: true },
  { tur: 'manav', x: 27, g: 8, d: 7.6, sira: 'K', kat: 1, ay: 1, tabela: 'MANAV RIZA', altYazi: 'DALINDAN TAZE', renk: 0xd2c08a, tente: 0x3a7a3a, acikCephe: true },
  { tur: 'kirtasiye', x: 35.6, g: 7.8, d: 8, sira: 'K', kat: 2, ay: -1, tabela: 'HECE KIRTASİYE', altYazi: 'KİTAP · DEFTER · FOTOKOPİ', renk: 0xc6d0d6, tente: 0x2a6db0, kepenk: 0x3f5f7a }
];
const EVLER = [
  { x: -37.2, g: 9, d: 8.6, sira: 'G', kat: 2, renk: 0xe0c08e, cati: 'kirma', ust: 'cumba', kepenk: 0x5a3f28, cumbaRenk: 0x8a5f38 },
  { x: -55.6, g: 9.4, d: 8.6, sira: 'G', kat: 1, renk: 0xcfc2a6, cati: 'besik', tur: 'tas', ay: -1 },
  { x: -67.2, g: 10, d: 9, sira: 'G', kat: 2, renk: 0xb9c6c0, cati: 'kirma', ust: 'balkon', kepenk: 0x3f5a4a },
  { x: -79, g: 9.4, d: 8.6, sira: 'G', kat: 1, renk: 0xd9b496, cati: 'kirma', kepenk: 0x6a4a34, ay: -1 },
  { x: 35.2, g: 9.6, d: 9, sira: 'G', kat: 2, renk: 0xd8a98a, cati: 'kirma', ust: 'cumba', kepenk: 0x7a3f30, cumbaRenk: 0x6f4a2c, ay: -1 },
  { x: 53, g: 9.6, d: 9, sira: 'G', kat: 2, renk: 0xcdd2c0, cati: 'duz', ust: 'balkon', kepenk: 0x4a5f4a },
  { x: 78.6, g: 9.4, d: 8.8, sira: 'G', kat: 1, renk: 0xe0cf9a, cati: 'besik', kepenk: 0x5f6a7a },
  { x: -40.8, g: 0, sira: 'K' },
  { x: -56, g: 10, d: 9, sira: 'K', kat: 3, renk: 0xd9c7a8, cati: 'duz', ust: 'balkon', ay: -1, ad: 'apartman' },
  { x: -68, g: 9.4, d: 8.6, sira: 'K', kat: 1, renk: 0xc4b89a, cati: 'besik', tur: 'tas' },
  { x: -79.6, g: 9.6, d: 9, sira: 'K', kat: 2, renk: 0xe2c9a0, cati: 'kirma', ust: 'cumba', kepenk: 0x4d5f3f, cumbaRenk: 0x7a5232, ay: -1 },
  { x: 54, g: 12, d: 10, sira: 'K', kat: 3, renk: 0xc7b49a, cati: 'duz', ust: 'balkon', ad: 'apartman' },
  { x: 67.4, g: 9.6, d: 9, sira: 'K', kat: 2, renk: 0xb7c4cc, cati: 'kirma', ust: 'balkon', kepenk: 0x3f4f6a, ay: -1 },
  { x: 79.4, g: 9.4, d: 8.6, sira: 'K', kat: 1, renk: 0xdcbf94, cati: 'kirma', kepenk: 0x7a4a34 },
  /* arka sokaklar */
  { x: -62, z: 248, aci: PI, g: 9.6, d: 9, kat: 2, renk: 0xd6b58e, cati: 'kirma', ust: 'cumba', kepenk: 0x5f4a34, cumbaRenk: 0x8a6238 },
  { x: -34, z: 248, aci: PI, g: 10, d: 9, kat: 1, renk: 0xc9c0a4, cati: 'besik', tur: 'tas', ay: -1 },
  { x: 29, z: 249, aci: PI, g: 9.6, d: 9, kat: 2, renk: 0xc0ccb8, cati: 'kirma', ust: 'balkon', kepenk: 0x4a6a52 },
  { x: 57, z: 250, aci: PI, g: 9.4, d: 8.8, kat: 1, renk: 0xe0c49a, cati: 'kirma', kepenk: 0x5a6f86, ay: -1 },
  { x: 57, z: 183, aci: 0, g: 10, d: 9, kat: 2, renk: 0xd2b8a0, cati: 'kirma', ust: 'cumba', kepenk: 0x6a3f34, cumbaRenk: 0x7f5834 }
].filter((e) => e.g);

/* Yaprak kümesi: yüzeyi çentikli, köşeleri dışa saçılmış küre.
   Dibi koyu, tepesi açık: gölgesiz de hacimli görünür. */
const YP = [];
function yaprakGeo(n) {
  if (YP[n]) return YP[n];
  let s = 311 + n * 977; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, c = new Float32Array(p.count * 3), v = new THREE.Vector3(), H = new Map();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const a = v.toArray().map((q) => q.toFixed(3)).join(); let k = H.get(a); if (k === undefined) H.set(a, k = 0.82 + r() * 0.36);
    const t = 0.5 + v.y * 0.5; v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); const l = 0.5 + t * 0.5 + (k - 1) * 0.7; c.set([l, l, l * 0.94], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  /* düz yüz yerine küreye yakın normal: yumuşak hacim */
  const N = g.attributes.normal; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); N.setXYZ(i, N.getX(i) * 0.18 + v.x * 0.82, N.getY(i) * 0.18 + v.y * 0.82, N.getZ(i) * 0.18 + v.z * 0.82); }
  return YP[n] = g;
}

/* ============================================================ */
export class Kasaba {
  /**
   * @param {object} arazi Terrain
   * @param {object} motor
   */
  constructor(arazi, motor) {
    this.arazi = arazi;
    this.motor = motor;
    this.nesne = new THREE.Group();
    this.nesne.name = 'kasaba';
    this.carpisanlar = [];
    this.siperler = [];
    this.icZeminler = [];
    this.kapilar = [];          // {konum, ad, tabela}
    this.oturaklar = [];        // {konum, yaw} — siviller oturur
    this.esnafYerleri = [];     // {konum, yaw, dukkan} — esnaf durur
    this.gezinmeYolu = [];      // sivil yürüyüş noktaları
    this.etkilesimler = [];     // {tur, konum, yaricap, metin}
    this.isiklar = [];          // ışıkları motorun ışık bütçesi toplar

    this._araziyiDuzle();
    this._yollar();
    this._meydan();
    DUKKANLAR.forEach((t, i) => this._dukkan(t, i));
    EVLER.forEach((t, i) => this._ev(t, i));
    this._belediye();
    this._okul();
    this._pazarYeri();
    this._park();
    this._sokakDonanimi();
    this._gezinmeAgi();
    donatimBitir(this, { ad: 'kasaba-donatim' });
  }

  _ev(t, i) {
    const z = t.z ?? (t.sira === 'G' ? ON_G - t.d / 2 - 0.9 : ON_K + t.d / 2 + 0.9), aci = t.aci ?? (t.sira === 'G' ? 0 : PI);
    const b = evKur(this, { no: i + 1, arkaKapi: t.kat > 1, sacak: 'kiremit', ...t, z, aci });
    this.kapilar.push({ ad: t.ad ?? 'EV', tabela: null, konum: b.dunya(-t.g * 0.22, 0, t.d / 2 + 1.4) });
    /* evin önü: çiçek, bank, bisiklet */
    donatim(this, t.x, z, (q, K) => {
      const zz = t.d / 2 + 0.45, y = (x, a) => q.arazi(x, a);
      E.saksi(q, (t.ay ?? 1) * t.g * 0.1, zz, { K, y: Math.max(y(0, zz), 0), h: 0.34, boy: 0.55, renk: [0xa2583a, 0x7a8a8a, 0xb59a6a][i % 3] });
      if (i % 3 === 0) { K.it((t.ay ?? 1) * t.g * 0.36, y(t.g * 0.36, zz + 0.1), zz + 0.1, PI / 2, 0, 0.1); A.bisiklet(K, [0x2f5a8a, 0x8a2f2a, 0x3a6a3a][i % 3]); K.cek(); }
      if (i % 4 === 1) E.bank(q, (t.ay ?? 1) * t.g * 0.34, zz + 0.1, 0, { K, y: y(t.g * 0.34, zz), g: 1.4 });
    }, { aci });
  }
  _dukkan(t, i) {
    const z = t.sira === 'G' ? ON_G - t.d / 2 : ON_K + t.d / 2, aci = t.sira === 'G' ? 0 : PI;
    const { b, dk } = dukkanKur(this, { ...t, no: i, z, aci, ek: (bb, K) => { bb.cayAd = t.tabela; this._dukkanOnu(bb, K, t); } }, (bb, o) => { bb.cayAd = t.tabela; IC[t.tur](bb, o); });
    this.kapilar.push({ ad: t.tabela, tabela: t.tabela, konum: b.dunya(dk, 0, t.d / 2 + 1.3) });
  }
  /** Dükkânın kaldırıma taşan malı. */
  _dukkanOnu(b, K, t) {
    const z = t.d / 2 + 0.95, y = Math.max(b.arazi(0, z) + KY, -0.4), ay = t.ay ?? 1, g = t.g;
    if (t.tur === 'manav') { const T = ['karpuz', 'domates', 'biber', 'elma', 'portakal', 'patates'], F = ['9', '24', '32', '30', '26', '16']; for (let i = 0; i < 5; i++) { const x = -g / 2 + 0.8 + i * 1.12 - (ay > 0 ? 0 : -0.8); K.kutu(1.05, 0.5, 0.6, x, y + 0.25, z, 'tahta', 0x9a7046, { dip: 0.75 }); sebzeKasasi(b.i, T[i], x, y + 0.5, z, { g: 0.98, d: 0.58, rx: 0.2, fiyat: F[i] }); } b.carp(-g / 2 + 3, y + 0.4, z, 5.6, 0.8, 0.65); }
    else if (t.tur === 'market') { for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { K.kutu(0.42, 0.24, 0.32, -g / 2 + 0.9 + i * 0.44, y + 0.12 + k * 0.245, z - 0.2, 'saten', [0x2f7a43, 0xb5342b, 0x2a5c9a][(i + k) % 3], { dip: 0.8 }); if (k === 2) for (let q = 0; q < 6; q++) urunKoy(b.i, 'gazoz', -g / 2 + 0.78 + i * 0.44 + (q % 3) * 0.1, y + 0.66, z - 0.28 + Math.floor(q / 3) * 0.12); } b.carp(-g / 2 + 1.34, y + 0.4, z - 0.2, 1.4, 0.9, 0.4); K.kutu(0.9, 1.0, 0.5, -g / 2 + 3.0, y + 0.5, z - 0.15, 'parlak', 0xe9ecec); K.kutu(0.86, 0.03, 0.46, -g / 2 + 3.0, y + 1.0, z - 0.15, 'cam', 0xbcd8e2, { alfa: 0.4 }); K.yaprak(0.7, 0.4, -g / 2 + 3.0, y + 0.55, z + 0.102, 'atlas', 0xffffff, { uv: tabelaUV('DONDURMA', { zemin: '#e2558a', yazi: '#fff', kenar: '#fff', en: 192, boy: 96 }) }); b.carp(-g / 2 + 3, y + 0.5, z - 0.15, 0.9, 1, 0.5); }
    else if (t.tur === 'cayevi') { for (const s of [-1, 1]) { const x = -ay * g * 0.22 + s * 1.75; E.masa(b, x, z + 0.35, 0, { K, y, g: 0.62, d: 0.62, h: 0.52, ust: (Q, yy) => { E.cayBardagi(Q, 0.12, yy, 0.1); E.cayBardagi(Q, -0.14, yy, -0.08); } }); for (const q of [-1, 1]) { E.tabure(b, x + q * 0.58, z + 0.35, { K, y, minder: 0x7a2f28 }); this.oturaklar.push({ konum: b.dunya(x + q * 0.58, y + 0.46, z + 0.35), yaw: b.aci - q * PI / 2 }); } } }
    else if (t.tur === 'berber') { K.cubuk([ay * -(g / 2 - 0.3), 1.5, t.d / 2 + 0.02], [ay * -(g / 2 - 0.3), 1.5, t.d / 2 + 0.2], 0.02, 'metal', 0xb9b9b2); for (let i = 0; i < 9; i++) K.silindir(0.075, 0.075, 0.075, ay * -(g / 2 - 0.3), 1.25 + i * 0.075, t.d / 2 + 0.24, 'saten', [0xffffff, 0xb5241e, 0xffffff, 0x2a4f9a][i % 4], { s: 14 }); for (const yy of [1.2, 1.9]) K.kure(0.085, ay * -(g / 2 - 0.3), yy, t.d / 2 + 0.24, 'metal', 0xb9b9b2, { s: 12, o: [1, 0.6, 1] }); }
    else if (t.tur === 'firin') { E.raf(b, ay * -(g / 2 - 0.9), t.d / 2 + 0.4, 0, { K, y, g: 1.1, h: 1.3, d: 0.4, n: 3, icerik: (Q, yy, k, gg) => { for (let i = 0; i < 6; i++) E.simit(Q, -gg / 2 + 0.1 + i * 0.16, yy, 0.05); } }); K.kutu(1.4, 0.9, 0.5, ay * -(g / 2 - 2.4), y + 0.45, t.d / 2 + 0.45, 'ahsap', 0x8a6a42); }
    else if (t.tur === 'kirtasiye') { K.torna([[0.001, 0], [0.26, 0], [0.26, 0.03], [0.02, 0.05], [0.02, 1.5]], ay * -(g / 2 - 0.8), y, z, 'metal', 0x8a8a84, { s: 14 }); for (let i = 0; i < 12; i++) { const a = (i % 4) * PI / 2; urunKoy(b.i, i % 2 ? 'kitap' : 'defter', ay * -(g / 2 - 0.8) + Math.sin(a) * 0.12, y + 0.5 + Math.floor(i / 4) * 0.34, z + Math.cos(a) * 0.12, a); } b.carp(ay * -(g / 2 - 0.8), y + 0.7, z, 0.45, 1.4, 0.45); }
    else if (t.tur === 'bakkal') { E.cuval(b, ay * -(g / 2 - 0.8), z - 0.25, 0.1, { K, y }); E.cuval(b, ay * -(g / 2 - 0.85), z - 0.25, -0.1, { K, y: y + 0.27, renk: 0xd8c8a0 }); E.tup(b, ay * -(g / 2 - 1.7), z - 0.35, { K, y }); K.kutu(0.5, 0.9, 0.36, ay * -(g / 2 - 2.5), y + 0.45, z - 0.3, 'saten', 0x3f6a86); for (let i = 0; i < 4; i++) K.kutu(0.4, 0.28, 0.008, ay * -(g / 2 - 2.5), y + 0.75 - i * 0.02, z - 0.11 + i * 0.012, 'saten', 0xece8da, { rx: -0.2 }); }
    else if (t.eczane) { K.it(0, 0, t.d / 2, 0); K.kutu(0.7, 0.2, 0.1, ay * -(g / 2 - 0.7), 4.6, 0.4, 'isik', 0x2fd86a); K.kutu(0.2, 0.7, 0.1, ay * -(g / 2 - 0.7), 4.6, 0.4, 'isik', 0x2fd86a); K.cubuk([ay * -(g / 2 - 0.7), 4.6, 0], [ay * -(g / 2 - 0.7), 4.6, 0.36], 0.025, 'metal', 0x6d6d66); K.cek(); }
  }

  /* ------------------------------------------------------------
     Arazi: kasabanın oturduğu alan düzlenir.
     ------------------------------------------------------------ */
  _araziyiDuzle() {
    const L = [];
    for (let x = -80; x <= 80; x += 16) L.push([x, CADDE_Z, 24, 14], [x, CADDE_Z - 16, 18, 12], [x, CADDE_Z + 16, 18, 12]);
    for (const e of EVLER) if (e.z) L.push([e.x, e.z, 9, 8]);
    L.push([-28, 188, 16, 9], [72, 244, 12, 9], [-78, 246, 11, 8]);
    this.arazi.duzleToplu(L);
    this.taban = this.arazi.yukseklik(0, CADDE_Z);
  }
  _zemin(x, z) { return this.arazi.yukseklik(x, z); }

  /* ------------------------------------------------------------
     Yollar: asfalt, bordür, kaldırım, çizgiler, rögar
     Arazi yatağına giydirilir; 24 m'lik parçalar hâlinde.
     ------------------------------------------------------------ */
  _yollar() {
    const Y0 = this.taban, x0 = -90, x1 = 90, parca = 30;
    /* ot dikilmeyecek yol alanları */
    this.yolAlanlari = [zeminKaydi(0, CADDE_Z, 0, 91, CADDE_GEN / 2 + KALDIRIM, 0, 0), ...SOKAK.map((x) => zeminKaydi(x, 217, 0, SOKAK_GEN / 2, 40, 0, 0))];
    const serit = (K, b, X0, X1, Z0, Z1, dy, mal, renk) => {
      /* araziyi izleyen ızgara yüzey */
      const nx = Math.max(1, Math.round((X1 - X0) / 3)), nz = Math.max(1, Math.round((Z1 - Z0) / 3)), P = [], N = [], I = [];
      for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const x = X0 + (X1 - X0) * i / nx, z = Z0 + (Z1 - Z0) * k / nz; P.push(x - b.x, this._zemin(x, z) + dy - b.y0, z - b.z); N.push(0, 1, 0); if (i < nx && k < nz) { const a = i * (nz + 1) + k; I.push(a, a + 1, a + nz + 1, a + 1, a + nz + 2, a + nz + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); K.ekle(g, mal, renk);
    };
    const kes = (a, b) => { /* sokak ağızlarında kaldırım kesilir */ const L = []; let s = a; for (const q of SOKAK) { const l = q - SOKAK_GEN / 2, r = q + SOKAK_GEN / 2; if (r <= s || l >= b) continue; if (l > s) L.push([s, l]); s = r; } if (b > s) L.push([s, b]); return L; };
    for (let px = x0; px < x1; px += parca) donatim(this, px + parca / 2, CADDE_Z, (b, K) => {
      const a = px, c = px + parca; serit(K, b, a, c, CADDE_Z - CADDE_GEN / 2, CADDE_Z + CADDE_GEN / 2, 0.06, 'asfalt', 0x65666a);
      const y = Y0 + 0.068 - b.y0; for (let x = a + 1.5; x < c; x += 6) K.kutu(2.6, 0.008, 0.14, x + 1.3 - b.x, this._zemin(x, CADDE_Z) + 0.066 - b.y0, 0, 'saten', 0xe2dfd2);
      for (const s of [-1, 1]) {
        const zi = CADDE_Z + s * CADDE_GEN / 2, zd = zi + s * KALDIRIM;
        for (const [u, v] of kes(a, c)) { serit(K, b, u, v, Math.min(zi, zd), Math.max(zi, zd), KY, 'parke', 0xb1a898); const n = Math.round((v - u) / 1); for (let i = 0; i < n; i++) { const x = u + (i + 0.5) * (v - u) / n; K.kutu((v - u) / n - 0.015, 0.26, 0.16, x - b.x, this._zemin(x, zi) + KY - 0.11 - b.y0, zi - b.z, 'beton', i % 2 ? 0xc0b9aa : 0xb5ae9f); } this.icZeminler.push(zeminKaydi((u + v) / 2, (zi + zd) / 2, 0, (v - u) / 2, KALDIRIM / 2, Y0 + KY, Y0 + 3, { acik: true })); }
        for (let i = 0; i < 2; i++) { const x = a + 7 + i * 15; K.kutu(0.5, 0.01, 0.34, x - b.x, y - 0.004, zi - s * 0.24 - b.z, 'metal', 0x3a3b3a); for (let q = 0; q < 6; q++) K.kutu(0.03, 0.014, 0.28, x - 0.2 + q * 0.08 - b.x, y - 0.003, zi - s * 0.24 - b.z, 'duz', 0x141414); }
      }
      K.silindir(0.34, 0.34, 0.012, -4, y + 0.002, 1.4, 'metal', 0x4a4b48, { s: 18 }); for (const r of [0.12, 0.24]) K.simit(r, 0.008, -4, y + 0.009, 1.4, 'metal', 0x3a3b39, { rx: PI / 2, s: 16, k: 4 });
    }, { ad: 'yol', y: Y0 });
    /* yaya geçitleri */
    for (const x of [-10, 38, -52]) donatim(this, x, CADDE_Z, (b, K) => { for (let i = 0; i < 9; i++) K.kutu(2.6, 0.008, 0.5, 0, 0.068, -CADDE_GEN / 2 + 0.5 + i * 1.0, 'saten', 0xe6e3d6); }, { ad: 'gecit' });
    /* ara sokaklar */
    for (const sx of SOKAK) for (const [a, c] of [[178, CADDE_Z - CADDE_GEN / 2], [CADDE_Z + CADDE_GEN / 2, 256]]) donatim(this, sx, (a + c) / 2, (b, K) => { serit(K, b, sx - SOKAK_GEN / 2, sx + SOKAK_GEN / 2, a, c, 0.055, 'parke', 0x8f887a); for (const s of [-1, 1]) for (let z = a + 0.6; z < c; z += 1.2) K.kutu(0.14, 0.2, 1.18, s * (SOKAK_GEN / 2 + 0.06), this._zemin(sx + s * 2.9, z) + 0.03 - b.y0, z - b.z, 'beton', 0xb0a999); }, { ad: 'sokak' });
    /* kasaba tabelaları */
    for (const [x, s] of [[-88, 1], [88, -1]]) this._kasabaTabelasi(x, CADDE_Z - 6.4 * s, s);
  }

  /* ------------------------------------------------------------
     Meydan: çeşme, saat kulesi, banklar, çınar
     ------------------------------------------------------------ */
  _meydan() {
    const mx = -4.4, mz = 233, g = 25, d = 18.5, Y = this.taban + KY;
    donatim(this, mx, mz, (b, K) => {
      /* taş döşeme: desenli */
      K.kutu(g, 0.4, d, 0, -0.2, 0, 'parke', 0xb9ae9a, { atla: 'alt' }); for (const [r0, r1, c] of [[3.9, 4.25, 0x8a5a48], [6.9, 7.3, 0x7d7466]]) { const q = new THREE.RingGeometry(r0, r1, 56); q.rotateX(-PI / 2); K.ekle(q, 'parke', c, yerlestir(0, 0.006, 0)); }
      for (let i = 0; i < 12; i++) K.kutu(2.6, 0.008, 0.22, Math.cos(i * PI / 6) * 5.55, 0.004, Math.sin(i * PI / 6) * 5.55, 'parke', 0x8a5a48, { ry: -i * PI / 6 });
      this.icZeminler.push(zeminKaydi(mx, mz, 0, g / 2, d / 2, Y, Y + 3, { acik: true }));
      /* sekizgen çeşme */
      const su = 0x7fb2bd, T = 0xc9bda2; K.ekle(new THREE.CylinderGeometry(2.7, 2.85, 0.32, 8), 'tas', 0xa99c84, yerlestir(0, 0.14, 0, PI / 8));
      K.torna([[2.25, 0.3], [2.3, 0.3], [2.3, 0.78], [2.36, 0.84], [2.36, 0.92], [1.98, 0.92], [1.98, 0.84], [2.02, 0.78], [2.02, 0.4], [0.5, 0.4]], 0, 0, 0, 'mermer', T, { s: 8, ry: PI / 8 }); K.ekle(new THREE.CylinderGeometry(1.86, 1.86, 0.02, 8), 'cam', su, yerlestir(0, 0.74, 0, PI / 8), 0.72);
      K.torna([[0.001, 0.4], [0.62, 0.4], [0.62, 0.55], [0.42, 0.62], [0.34, 1.7], [0.42, 1.8], [0.42, 1.9], [0.95, 2.05], [1.0, 2.14], [0.92, 2.16], [0.4, 2.1], [0.2, 2.2], [0.16, 2.75], [0.26, 2.82], [0.05, 3.15], [0.001, 3.2]], 0, 0, 0, 'mermer', T, { s: 16 });
      for (let i = 0; i < 4; i++) { const a = i * PI / 2; K.it(0, 0, 0, a); K.kutu(0.3, 0.34, 0.05, 0, 1.36, 0.4, 'mermer', 0xb5a88c); K.boru([[0, 1.36, 0.42], [0, 1.38, 0.62], [0, 1.3, 0.7]], 0.026, 'metal', 0xb08d4a, { s: 8 }); K.cubuk([0, 1.3, 0.7], [0, 0.75, 0.92], 0.014, 'cam', 0xd6eef2, { s: 6, r2: 0.022 }); K.cek(); }
      b.carp(0, 0.5, 0, 4.5, 1.0, 4.5); b.carp(0, 1.6, 0, 0.9, 3.2, 0.9); b.etkilesim('cesme', 0, 0, 0, 4.0, 'ÇEŞMEDEN SU İÇ');
      /* banklar + çöp kutusu */
      for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.52; this._bank(b, K, Math.sin(a) * 8.0, Math.cos(a) * 7.0, a + PI, 0); }
      this._cop(b, K, 9.4, 6.4, 0); this._cop(b, K, -9.4, -6.4, 0);
      /* çiçek tarhları */
      for (const [x, z] of [[9.6, -5.6], [-9.6, 5.6], [10.2, 1.2]]) { K.kutu(2.2, 0.42, 1.1, x, 0.21, z, 'tas', 0xa99c84); K.kutu(2.0, 0.05, 0.9, x, 0.42, z, 'duz', 0x4a3626); b.carp(x, 0.25, z, 2.2, 0.5, 1.1); for (let i = 0; i < 26; i++) { const px = x - 0.9 + (i % 9) * 0.225, pz = z - 0.32 + Math.floor(i / 9) * 0.32; K.kure(0.1, px, 0.5, pz, 'duz', 0x4a6b34, { s: 5 }); K.kure(0.05, px, 0.6 + (i % 3) * 0.03, pz, 'duz', [0xc8322e, 0xeec14a, 0xe0598a, 0xe9e4d8][(i * 7) % 4], { s: 5 }); } }
    }, { y: Y, ad: 'meydan' });
    for (const [lx, lz] of [[-14.6, 225.6], [5.4, 241]]) this._meydanFeneri(lx, lz);
    this._saatKulesi(-13.2, 239.2);
    this._cinar(6.4, 239.4, 1.35);
    this._bufe(8.2, 226.6);
  }

  _saatKulesi(x, z) {
    donatim(this, x, z, (b, K) => {
      const T = 0xd2bf98; K.kutu(3.4, 0.5, 3.4, 0, 0.2, 0, 'tas', 0xa3967e); K.kutu(3.0, 0.25, 3.0, 0, 0.55, 0, 'tas', 0xb3a58a);
      K.kutu(2.5, 3.2, 2.5, 0, 2.2, 0, 'tas', T, { dip: 0.8 }); K.kutu(2.8, 0.2, 2.8, 0, 3.85, 0, 'mermer', 0xc9bda2); K.kutu(2.15, 4.2, 2.15, 0, 6.0, 0, 'tas', T); K.kutu(2.5, 0.22, 2.5, 0, 8.15, 0, 'mermer', 0xc9bda2);
      K.kutu(2.2, 1.9, 2.2, 0, 9.2, 0, 'tas', T); K.kutu(2.6, 0.24, 2.6, 0, 10.25, 0, 'mermer', 0xc9bda2);
      const uv = atlasCiz('kulesaat', 160, 160, (c, w) => { c.fillStyle = '#d2bf98'; c.fillRect(0, 0, w, w); c.beginPath(); c.arc(80, 80, 74, 0, 7); c.fillStyle = '#f6f0de'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#3a2a1a'; c.stroke(); c.fillStyle = '#1c1712'; c.font = 'bold 19px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((r, i) => c.fillText(r, 80 + Math.sin(i * PI / 6) * 56, 80 - Math.cos(i * PI / 6) * 56)); });
      for (let i = 0; i < 4; i++) {
        K.it(0, 0, 0, i * PI / 2); K.yaprak(1.6, 1.6, 0, 9.2, 1.106, 'atlas', 0xffffff, { uv });
        K.profil([[-0.42, 0], [0.42, 0], [0.42, 1.2], [0.3, 1.5], [0, 1.68], [-0.3, 1.5], [-0.42, 1.2]], 0.05, 0, 4.7, 1.08, 'duz', 0x2a221a); K.kutu(1.1, 0.12, 0.2, 0, 4.6, 1.12, 'mermer', 0xc9bda2); for (const s of [-1, 1]) { K.kutu(0.22, 1.9, 0.12, s * 0.98, 9.2, 1.1, 'mermer', 0xc9bda2); K.kutu(0.26, 3.2, 0.12, s * 1.14, 2.2, 1.25, 'mermer', 0xc0b394); }
        /* köşk kemerleri */
        K.kutu(0.24, 1.7, 0.24, 0.9, 11.2, 0.9, 'mermer', T); K.kutu(2.05, 0.3, 0.24, 0, 12.1, 0.9, 'mermer', T); if (i === 0) { K.kutu(0.95, 1.9, 0.08, 0, 1.55, 1.26, 'cila', 0x6b4a2c); K.kutu(1.2, 0.14, 0.12, 0, 2.6, 1.28, 'mermer', 0xc9bda2); K.yaprak(1.5, 0.42, 0, 3.15, 1.262, 'atlas', 0xffffff, { uv: tabelaUV('KÖZLÜPINAR 1911', { zemin: '#c9bda2', yazi: '#4a3620', kenar: '#8a7350', en: 256, boy: 72 }) }); } K.cek();
      }
      K.torna([[1.5, 0], [1.5, 0.14], [1.15, 0.3], [1.0, 0.9], [0.55, 1.45], [0.1, 1.75], [0.06, 2.3], [0.001, 2.35]], 0, 12.25, 0, 'metal', 0x5f7a6c, { s: 8, ry: PI / 8 }); K.torna([[0.001, 0.5], [0.12, 0.48], [0.22, 0.3], [0.3, 0.05], [0.34, 0]], 0, 11.2, 0, 'metal', 0xb08d4a, { s: 16 });
      b.carp(0, 4, 0, 2.8, 8, 2.8); b.carp(0, 0.3, 0, 3.4, 0.6, 3.4);
      this.kuleSaat = []; for (let i = 0; i < 4; i++) { const kk = new THREE.Group(); kk.position.copy(b.dunya(0, 9.2, 0)); kk.rotation.y = i * PI / 2; this.nesne.add(kk); const m = new THREE.MeshBasicMaterial({ color: 0x15110c }); const ib = [0.42, 0.62].map((L, j) => { const n = new THREE.Mesh(new THREE.BoxGeometry(j ? 0.045 : 0.07, L, 0.02).translate(0, L / 2 - 0.06, 0), m); n.position.z = 1.13 + j * 0.01; n.userData.birlestirme = false; kk.add(n); return n; }); this.kuleSaat.push(ib); }
    }, { y: this.taban + KY, ad: 'saatkulesi' });
  }

  /** Beş başlı meydan feneri. */
  _meydanFeneri(x, z) {
    donatim(this, x, z, (b, K) => {
      K.torna([[0.001, 0], [0.32, 0], [0.32, 0.2], [0.2, 0.3], [0.12, 0.8], [0.08, 0.95], [0.06, 3.4], [0.11, 3.46], [0.05, 3.55], [0.04, 4.3]], 0, 0, 0, 'metal', 0x26332c, { s: 14 });
      for (let i = 0; i < 5; i++) { const a = i * 1.571, u = i === 4 ? 0 : 0.62, y = i === 4 ? 4.3 : 3.72; if (u) K.boru([[0, 3.3, 0], [Math.cos(a) * 0.3, 3.35, Math.sin(a) * 0.3], [Math.cos(a) * u, 3.6, Math.sin(a) * u]], 0.022, 'metal', 0x26332c, { s: 6 }); K.kure(0.17, Math.cos(a) * u, y + 0.17, Math.sin(a) * u, 'isik', 0xffdfae, { s: 14 }); K.torna([[0.08, 0], [0.1, 0.03]], Math.cos(a) * u, y, Math.sin(a) * u, 'metal', 0x26332c, { s: 10 }); }
      b.carp(0, 2, 0, 0.5, 4, 0.5); b.isik(0, 4.0, 0, { guc: 20, menzil: 22, dis: true });
    }, { y: this.taban + KY, ad: 'fener' });
  }

  _bufe(x, z) {
    donatim(this, x, z, (b, K) => {
      K.kutu(2.4, 0.12, 2.0, 0, 0.06, 0, 'beton', 0xa9a294); K.kutu(2.2, 1.0, 1.8, 0, 0.62, 0, 'tahta', 0x2f6a5a, { dip: 0.8 }); for (const s of [-1, 1]) for (const q of [-1, 1]) K.kutu(0.09, 1.4, 0.09, s * 1.05, 1.75, q * 0.85, 'saten', 0xe6dcc0); K.kutu(2.2, 1.35, 0.05, 0, 1.75, 0.87, 'tahta', 0x2f6a5a); K.kutu(2.3, 0.05, 0.5, 0, 1.13, -0.95, 'cila', 0x9a7046);
      K.ekle(new THREE.ConeGeometry(1.95, 0.75, 4), 'kiremit', 0xa9654c, yerlestir(0, 2.85, 0, PI / 4, 0, 0, [1.05, 1, 0.92])); K.kutu(2.6, 0.12, 2.2, 0, 2.47, 0, 'tahta', 0xe6dcc0); K.it(0, 0, -0.9, PI); b.tabela(K, 0, 2.28, 0.02, 2.0, 0.3, 'GAZETE · SİMİT · GAZOZ', { zemin: '#2f6a5a', kenar: '#e6dcc0' }); K.cek();
      for (let i = 0; i < 5; i++) { K.kutu(0.3, 0.42, 0.008, -0.85 + i * 0.42, 0.68, -0.915, 'saten', 0xeae5d6, { rx: 0.06 }); K.kutu(0.24, 0.06, 0.004, -0.85 + i * 0.42, 0.82, -0.923, 'saten', [0xb5271f, 0x1c1c1c, 0x23408a, 0xb5271f, 0x1c1c1c][i]); for (let q = 0; q < 4; q++) K.kutu(0.22, 0.012, 0.004, -0.85 + i * 0.42, 0.74 - q * 0.04, -0.921 + q * 0.002, 'duz', 0x6a6a66); } for (let i = 0; i < 5; i++) E.simit(K, -0.7 + (i % 3) * 0.13, 1.155 + Math.floor(i / 3) * 0.034, -0.98); for (let i = 0; i < 4; i++) urunKoy(K, 'gazoz', 0.2 + i * 0.1, 1.155, -0.92, PI); urunKoy(K, 'cikolata', 0.75, 1.155, -0.95, PI);
      b.carp(0, 1.2, 0, 2.3, 2.4, 1.9); b.etkilesim('dukkan', 0, 0, -1.7, 2.0, 'BÜFEYE BAK', { dukkan: 'bufe' }); b.isik(0, 2.1, 0, { guc: 4, menzil: 6 }); this.esnafYerleri.push({ konum: b.dunya(0, 0.12, 0.2), yaw: PI + b.aci, dukkan: 'bufe' });
    }, { y: this.taban + KY, ad: 'bufe' });
  }

  _bank(b, K, x, z, ry, y) {
    K.it(x, y, z, ry); for (let i = 0; i < 4; i++) K.kutu(1.8, 0.04, 0.09, 0, 0.44, -0.16 + i * 0.115, 'cila', 0x9a7046); for (let i = 0; i < 3; i++) K.kutu(1.8, 0.085, 0.035, 0, 0.62 + i * 0.125, -0.25 - i * 0.02, 'cila', 0x9a7046, { rx: -0.14 });
    for (const s of [-1, 1]) { K.boru([[s * 0.78, 0, 0.22], [s * 0.78, 0.3, 0.17], [s * 0.78, 0.42, 0], [s * 0.78, 0.42, -0.2], [s * 0.78, 0.95, -0.32]], 0.024, 'metal', 0x2c2f2c, { s: 7 }); K.boru([[s * 0.78, 0, -0.26], [s * 0.78, 0.3, -0.18], [s * 0.78, 0.42, -0.08]], 0.024, 'metal', 0x2c2f2c, { s: 7 }); K.boru([[s * 0.82, 0.62, -0.24], [s * 0.82, 0.68, 0.05], [s * 0.82, 0.6, 0.18], [s * 0.82, 0.42, 0.16]], 0.018, 'metal', 0x2c2f2c, { s: 6 }); }
    b.carp(0, 0.3, 0, 1.8, 0.6, 0.55, null, K); for (const dx of [-0.45, 0.45]) this.oturaklar.push({ konum: b.dunya(dx, 0.5, 0.0, K), yaw: ry + b.aci }); K.cek();
  }
  _cop(b, K, x, z, y) { K.it(x, y, z); K.cubuk([0, 0, 0], [0, 0.95, 0], 0.03, 'metal', 0x2c2f2c); K.torna([[0.001, 0.25], [0.17, 0.25], [0.21, 0.78], [0.225, 0.8], [0.225, 0.84], [0.19, 0.82]], 0, 0, 0.2, 'saten', 0x3f6a4a, { s: 14 }); b.carp(0, 0.5, 0.15, 0.45, 1, 0.5, null, K); K.cek(); }

  /** Ağaç: dallı gövde, yaprak kümeleri. */
  _agac(K, b, x, y, z, o = 1, tur = 0, tohum = 1) {
    let s = tohum * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, h = (tur === 1 ? 6.4 : 3.2) * o; K.it(x, y, z, r() * 6);
    if (tur === 1) { /* servi / kavak */ K.cubuk([0, 0, 0], [0, h * 0.4, 0], 0.13 * o, 'ahsap', 0x6b5338, { r2: 0.09 * o, s: 8 }); for (let i = 0; i < 7; i++) { const t = i / 6; K.ekle(yaprakGeo(i % 3), 'yaprak', [0x5f7a42, 0x6a8848, 0x54703c][i % 3], yerlestir((r() - 0.5) * 0.2, h * (0.22 + t * 0.72), (r() - 0.5) * 0.2, r() * 6, 0, 0, [0.72 * o * (1.1 - t * 0.75), 0.8 * o, 0.72 * o * (1.1 - t * 0.75)])); } }
    else {
      K.cubuk([0, -0.1, 0], [0.06, h * 0.55, 0.03], 0.19 * o, 'ahsap', 0x6b5338, { r2: 0.13 * o, s: 9 }); const uc = [];
      for (let i = 0; i < 5; i++) { const a = i * 1.257 + r() * 0.5, u = 0.9 * o + r() * 0.5 * o, p = [Math.cos(a) * u, h * (0.85 + r() * 0.35), Math.sin(a) * u]; K.boru([[0.06, h * 0.5, 0.03], [p[0] * 0.45, h * 0.72, p[2] * 0.45], p], 0.07 * o, 'ahsap', 0x6b5338, { s: 6, n: 5 }); uc.push(p); } uc.push([0, h * 1.28, 0], [0.3 * o, h * 1.0, 0]);
      const R = tur === 2 ? [0xa3b070, 0xb3bd7c, 0x96a266] : [0x6f9048, 0x7d9f50, 0x618040]; for (const p of uc) for (let q = 0; q < 3; q++) { const k = (0.55 + r() * 0.35) * o; K.ekle(yaprakGeo(q), 'yaprak', R[Math.floor(r() * 3)], yerlestir(p[0] + (r() - 0.5) * 0.9 * o, p[1] + (r() - 0.3) * 0.5 * o, p[2] + (r() - 0.5) * 0.9 * o, r() * 6, r() * 0.6, 0, [k, k * 0.74, k])); }
    }
    b.carp(0, h * 0.5, 0, 0.45 * o, h, 0.45 * o, null, K); K.cek();
  }
  _cinar(x, z, o) { donatim(this, x, z, (b, K) => { this._agac(K, b, 0, 0, 0, o * 1.5, 0, 11); K.torna([[0.9, 0], [1.3, 0], [1.3, 0.4], [1.2, 0.46], [0.95, 0.46], [0.9, 0.4]], 0, 0, 0, 'tas', 0xa99c84, { s: 16 }); K.silindir(1.0, 1.0, 0.04, 0, 0.36, 0, 'duz', 0x4a3626, { s: 16 }); b.carp(0, 0.22, 0, 2.4, 0.46, 2.4); }, { y: this.taban + KY, ad: 'cinar' }); }

  /* ------------------------------------------------------------
     Belediye: meydanın kuzeyi
     ------------------------------------------------------------ */
  _belediye() {
    const g = 17, d = 9.6, h = 3.5, H = h + 0.24, b = new Yapi(this, { x: -4.4, z: 242.6 + d / 2, aci: PI, g, d, ad: 'belediye', yuksel: 0.55, gorus: 40 }), K = b.d, I = b.i, dis = 0xe0cfa8, S = 0xf3ead6, k = 0.3;
    b.temel({ tur: 'tas', renk: 0x9a8d76, zemin: 'mermer', zeminRenk: 0xcfc6b4, tavan: h }); const D = { dis, ic: 0xece4d2, k, etek: { h: 0.7, tur: 'tas', renk: 0x9a8d76 } }, P = (m, w = 1.3, ek = {}) => ({ tur: 'pencere', m, g: w, alt: 0.95, ust: 2.65, sove: S, cerceve: 0x5a3f28, isikli: true, perde: 0x8f3a34, ...ek });
    b.kat(0, h, { on: [{ tur: 'kapi', m: 0, g: 2.2, ust: 2.95, tepe: 0.5, renk: 0x6b4426, kasaRenk: 0x6b4426, acik: true }, P(-6.6), P(-3.9), P(3.9), P(6.6)], arka: [P(-5.5), P(5.5), P(0)], sag: [P(-2), P(2)], sol: [P(-2), P(2)] }, D); b.basamak(0, d / 2 + 0.02, 0, 5.4, { sahanlik: 1.9, tur: 'mermer', renk: 0xc4bba8 });
    const OP = { tur: 'kapi', g: 1.12, ust: 2.25, kanat: 'oda', renk: 0x8b5f38, sinir: 1.5 }, IC2 = { dis: 0xece4d2, ic: 0xece4d2, tur: 'boya', k: 0.14 }; for (const s of [-1, 1]) b.duvar({ ...IC2, x: s * 2.6, z: 0, yon: YON.sag, uzun: d - 2 * k, h, ac: [{ ...OP, m: s > 0 ? -3.4 : 0 }] });
    const X = g / 2 - k, Zz = d / 2 - k; const delik = b.merdiven({ x: 1.75, z: 2.2, yon: PI, g: 1.35, h: H, tur: 'mermer', renk: 0xc4bba8 }); E.lamba(b, 0, h, 2.2, { guc: 6, menzil: 9 });
    I.kutu(0.03, 1.0, 1.7, -2.52, 1.75, 1.4 + 1.2, 'cila', 0x6b4a2c); for (let i = 0; i < 6; i++) I.kutu(0.006, 0.36, 0.26, -2.5, 1.95 - Math.floor(i / 3) * 0.45, 2.05 + (i % 3) * 0.5, 'saten', [0xf4efe0, 0xf0e2a0, 0xe6f0f4][i % 3]); E.bank(b, -2.2, -2.8, PI / 2, { g: 1.8 });
    /* nikâh/yazı işleri + zabıta */
    for (const s of [-1, 1]) { const mx = s * (2.6 + X) / 2 + s * 0.02; E.tezgah(b, mx, 1.0, 0, 3.4, { renk: 0x8a5a30, uste: (Q, y) => { Q.kutu(0.3, 0.12, 0.3, -0.9, y + 0.06, -0.05, 'saten', 0x3a4a3a); Q.kutu(0.34, 0.05, 0.1, -0.9, y + 0.14, -0.1, 'saten', 0x2a2c2a); for (let i = 0; i < 3; i++) Q.kutu(0.24, 0.03, 0.32, 0.3 + i * 0.4, y + 0.015 + i * 0.01, 0, 'saten', [0xf4f0e2, 0x7a3a30, 0xf4f0e2][i]); } }); E.sandalye(b, mx, 0.2, 0); E.dosyaDolabi(b, mx - 1.6, -Zz + 0.3, 0); E.dosyaDolabi(b, mx - 1.1, -Zz + 0.3, 0); E.dosyaDolabi(b, mx + 1.7, -Zz + 0.3, 0); E.lamba(b, mx, h, 0.6, { floresan: true, guc: 6, menzil: 9 }); E.bank(b, mx, Zz - 0.25, PI, { g: 1.8 }); }
    /* üst kat: başkanlık salonu */
    b.doseme(H, { delik, zemin: 'ahsap', renk: 0x9a7a55, g: g + 0.02, d: d + 0.02 }); K.kutu(g + 0.24, 0.22, d + 0.24, 0, H - 0.12, 0, 'mermer', S, { atla: 'ust,alt' });
    b.kat(H, h, { on: [{ tur: 'kapi', m: 0, g: 1.3, ust: 2.5, kanat: 'camli', renk: 0x5a3f28, kasaRenk: 0x5a3f28 }, P(-6.6), P(-3.9), P(3.9), P(6.6)], arka: [P(-5.5), P(-1.6), P(5.5)], sag: [P(-2), P(2)], sol: [P(-2), P(2)] }, { ...D, etek: null }); const sag = [[2.45, delik.z + delik.d / 2 + 0.04], [delik.x - delik.g / 2 - 0.03, delik.z + delik.d / 2 + 0.04], [delik.x - delik.g / 2 - 0.03, delik.z - delik.d / 2 + 0.95]]; b.korkuluk(sag, H, { tur: 'cila', renk: 0x946b42 }); b.korkuluk([[2.5, delik.z + delik.d / 2 + 0.04], [2.5, delik.z - delik.d / 2]], H, { tur: 'cila', renk: 0x946b42 });
    E.masa(b, -5.4, -1.4, PI / 2, { y: H, g: 2.0, d: 0.95, renk: 0x6b4426, ust: (Q, y) => { Q.kutu(0.5, 0.006, 0.36, 0, y + 0.004, 0.1, 'saten', 0x3b4a34); E.cayBardagi(Q, 0.5, y, 0.1); Q.kutu(0.3, 0.1, 0.02, 0, y + 0.05, 0.38, 'metal', 0xc2a24a); } }); E.sandalye(b, -6.5, -1.4, PI / 2, { y: H, minder: 0x7a1f1c }); E.koltuk(b, -3.6, 0.8, -PI / 2, { y: H, g: 1.8, renk: 0x5a2f22 }); E.hali(b, -5.2, 0, 3.2, 2.4, 0, 0, H); E.haritaPanosu(I, -X + 0.004, H + 1.8, 0, PI / 2, 1.0);
    for (let i = 0; i < 4; i++) for (let q = 0; q < 3; q++) E.sandalye(b, 4.2 + q * 0.75, -2.6 + i * 0.95 + 0.9, PI, { y: H, minder: 0x7a1f1c }); E.masa(b, 5.0, -3.4, 0, { y: H, g: 2.6, d: 0.8, ortu: 0x7a1f1c, ust: (Q, y) => { for (const s of [-0.8, 0, 0.8]) E.cayBardagi(Q, s, y, 0.1); } }); E.lamba(b, -5, H + h, 0, { guc: 6, menzil: 9 }); E.lamba(b, 5, H + h, 0, { guc: 6, menzil: 9 });
    /* balkon, sütunlar, alınlık */
    const bz = d / 2; K.kutu(5.4, 0.22, 1.9, 0, H - 0.13, bz + 0.95, 'mermer', 0xd6ccb6); b.carp(0, H - 0.13, bz + 0.95, 5.4, 0.22, 1.9, { tavan: true }); for (const s of [-1, 1]) for (const q of [0.95, 2.45]) { K.torna([[0.22, 0], [0.22, 0.12], [0.16, 0.2], [0.14, 3.2], [0.2, 3.32], [0.22, 3.4]], s * q, -0.02, bz + 1.65, 'mermer', 0xdcd2bc, { s: 16 }); b.carp(s * q, 1.7, bz + 1.65, 0.34, 3.4, 0.34); } b.korkuluk([[-2.64, bz + 0.03], [-2.64, bz + 1.84], [2.64, bz + 1.84], [2.64, bz + 0.03]], H - 0.02, { renk: 0x2a2c2a });
    const cy = H + h; K.kutu(g + 0.6, 0.24, d + 0.6, 0, cy + 0.1, 0, 'mermer', S); b.kirmaCati(cy + 0.2, { sacak: 0.35, egim: 0.45 }); K.profil([[-2.9, 0], [2.9, 0], [0, 1.45]], 0.35, 0, cy + 0.22, bz + 0.05, 'siva', dis); K.simit(0.42, 0.05, 0, cy + 0.72, bz + 0.24, 'mermer', S, { s: 20 }); K.silindir(0.4, 0.4, 0.04, 0, cy + 0.72, bz + 0.23, 'saten', 0x8a1d1a, { rx: PI / 2, s: 20 }); for (const s of [-1, 1]) for (let i = 0; i * 0.5 < cy - 0.6; i++) K.kutu(i % 2 ? 0.5 : 0.36, 0.44, 0.05, s * (g / 2 - (i % 2 ? 0.25 : 0.18) + 0.02), 0.95 + i * 0.5, bz + 0.02, 'tas', 0xb7a888);
    K.it(0, 0, bz, 0); b.tabela(K, 0, h + 0.02 + 0.36 + 3.35, 0.03, 3.6, 0.44, 'KÖZLÜPINAR BELEDİYESİ', { zemin: '#5a1512', yazi: '#ffeec0', kenar: '#d9b05a' }); K.cek();
    b.bitir(); this.kapilar.push({ ad: 'BELEDİYE', tabela: 'KÖZLÜPINAR BELEDİYESİ', konum: b.dunya(0, 0, d / 2 + 3) });
  }

  /* ------------------------------------------------------------
     İlkokul: doğu ucunda, bahçeli
     ------------------------------------------------------------ */
  _okul() {
    const g = 13, d = 8.4, h = 3.3, b = new Yapi(this, { x: 66.4, z: ON_G - d / 2 - 3.4, aci: 0, g, d, ad: 'okul', gorus: 40 }), K = b.d, I = b.i, X = g / 2 - 0.28, Z = d / 2 - 0.28;
    b.temel({ tur: 'tas', renk: 0x9a8d76, zemin: 'ahsap', zeminRenk: 0xa07c52, tavan: h }); const P = (m) => ({ tur: 'pencere', m, g: 1.7, alt: 0.95, ust: 2.45, cerceve: 0xf0ece0, sove: 0xf3ead6, isikli: true });
    b.kat(0, h, { on: [{ tur: 'kapi', m: 0, g: 1.5, ust: 2.6, tepe: 0.35, renk: 0x2f5a86, kasaRenk: 0x2f5a86, kanat: 'camli', cift: true, sacak: 'beton', lamba: true, lambaX: 1.1 }, P(-4), P(4)], arka: [P(-4), P(4), P(0)], sag: [P(0)], sol: [P(0)] }, { dis: 0xe6c98a, ic: 0xe9e6d6, etek: { h: 0.8, tur: 'saten', renk: 0x6a7f8a } }); b.basamak(0, d / 2 + 0.02, 0, 3.2, { sahanlik: 1.2 });
    const OP = { tur: 'kapi', g: 1.12, ust: 2.15, kanat: 'oda', renk: 0x8fa6b4, sinir: 1.5 }; for (const s of [-1, 1]) b.duvar({ dis: 0xe9e6d6, ic: 0xe9e6d6, tur: 'boya', k: 0.14, x: s * 1.5, z: 0, yon: YON.sag, uzun: d - 0.56, h, ac: [{ ...OP, m: -1.4 }] });
    const tahta = atlasCiz('karatahta', 320, 128, (c, w, hh) => { c.fillStyle = '#23402f'; c.fillRect(0, 0, w, hh); c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 40; i++) c.fillRect(Math.random() * w, Math.random() * hh, 60, 3); c.fillStyle = '#eef2e6'; c.font = '20px "Comic Sans MS", Arial'; c.fillText('Bugün hava güneşli.', 16, 34); c.fillText('7 + 5 = 12', 16, 68); c.fillText('9 x 3 = 27', 16, 98); c.strokeStyle = '#f0c62a'; c.lineWidth = 3; c.beginPath(); c.arc(260, 50, 22, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(260 + Math.cos(i * 0.785) * 28, 50 + Math.sin(i * 0.785) * 28); c.lineTo(260 + Math.cos(i * 0.785) * 38, 50 + Math.sin(i * 0.785) * 38); c.stroke(); } });
    for (const s of [-1, 1]) { const yx = s * (X - 0.02); I.it(yx, 1.65, 0, -s * PI / 2); I.kutu(3.0, 1.25, 0.03, 0, 0, 0.015, 'cila', 0x8a5a30); I.yaprak(2.88, 1.13, 0, 0, 0.032, 'atlas', 0xffffff, { uv: tahta }); I.kutu(2.9, 0.04, 0.09, 0, -0.62, 0.05, 'cila', 0x8a5a30); I.cek(); E.masa(b, s * (X - 0.9), 1.5, PI / 2, { g: 1.1, d: 0.6, ust: (Q, y) => { Q.kure(0.12, 0.3, y + 0.19, 0, 'saten', 0x3a7ab0, { s: 14 }); Q.torna([[0.08, 0], [0.012, 0.03], [0.012, 0.08]], 0.3, y, 0, 'cila', 0x8a5a30, { s: 12 }); Q.kutu(0.22, 0.03, 0.3, -0.2, y + 0.015, 0, 'saten', 0x7a3a30); } });
      for (let i = 0; i < 2; i++) for (let q = 0; q < 3; q++) { const px = s * (2.75 + i * 1.2), pz = -2.2 + q * 1.5; I.it(px, 0, pz, s * PI / 2); I.kutu(1.05, 0.03, 0.4, 0, 0.68, 0.12, 'cila', 0xb58a5a, { rx: 0.1 }); I.kutu(1.05, 0.03, 0.28, 0, 0.4, -0.3, 'cila', 0xb58a5a); I.kutu(1.05, 0.2, 0.03, 0, 0.66, -0.43, 'cila', 0xb58a5a); for (const w of [-1, 1]) { I.kutu(0.04, 0.68, 0.05, w * 0.48, 0.34, 0.15, 'metal', 0x4a5a4a); I.kutu(0.04, 0.05, 0.6, w * 0.48, 0.05, -0.12, 'metal', 0x4a5a4a); I.kutu(0.04, 0.6, 0.05, w * 0.48, 0.32, -0.38, 'metal', 0x4a5a4a); } I.kutu(0.2, 0.012, 0.26, -0.2, 0.71, 0.1, 'saten', 0xf4f0e2, { ry: 0.2, rx: 0.1 }); I.cek(); b.carp(px, 0.35, pz, 0.6, 0.7, 1.05); } E.lamba(b, s * 3.8, h, 0, { floresan: true, guc: 7, menzil: 9, ry: PI / 2 }); }
    for (let i = 0; i < 8; i++) I.kutu(0.02, 0.05, 0.02, -1.42, 1.3, -3 + i * 0.35, 'metal', 0x8a8a84); E.haritaPanosu(I, 1.42, 1.8, -2.4, -PI / 2, 1.2); E.lamba(b, 0, h, 0, { ciplak: true, guc: 4 });
    b.kirmaCati(h); b.baca(-3.4, -1.2); K.it(0, 0, d / 2, 0); b.tabela(K, 0, 3.18, 0.02, 3.4, 0.4, 'KÖZLÜPINAR İLKOKULU', { zemin: '#2f5a86', yazi: '#fff', kenar: '#f0ece0', lamba: false }); K.cek(); b.bitir(); this.kapilar.push({ ad: 'OKUL', tabela: 'KÖZLÜPINAR İLKOKULU', konum: b.dunya(0, 0, d / 2 + 2) });
    /* bahçe duvarı ve oyun: kaldıraç, top, bayrak */
    donatim(this, 66.4, ON_G - 1.1, (q, Q) => { for (const s of [-1, 1]) { const w = 4.6; Q.kutu(w, 0.5, 0.2, s * (1.1 + w / 2), 0.2, 0, 'tas', 0xa99c84); q.korkuluk([[s * 1.1, 0], [s * (1.1 + w), 0]], 0.42, { h: 0.6, renk: 0x2f5a86, eng: false }); q.carp(s * (1.1 + w / 2), 0.5, 0, w, 1.0, 0.2); Q.kutu(0.3, 1.3, 0.3, s * 1.1, 0.6, 0, 'tas', 0xb7a888); } Q.kure(0.12, 3.0, 0.12, -1.2, 'saten', 0xe07a2a, { s: 10 }); Q.cubuk([-4.6, 0, -1.2], [-4.6, 4.8, -1.2], 0.04, 'metal', 0xc9c9c2, { r2: 0.028 }); }, { ad: 'okulbahce' });
  }

  /* ------------------------------------------------------------
     Pazar yeri: çarşının güney arkası
     ------------------------------------------------------------ */
  _pazarYeri() {
    const T = Object.keys({ domates: 1, biber: 1, patlican: 1, salatalik: 1, patates: 1, sogan: 1, havuc: 1, lahana: 1, elma: 1, portakal: 1, limon: 1, seftali: 1, nar: 1, karpuz: 1, uzum: 1 }), F = ['22', '30', '26', '18', '14', '11', '16', '12', '28', '24', '32', '36', '34', '8', '40'];
    const tez = (x, z, no, tur) => donatim(this, x, z, (b, K) => {
      const c = [[0xb5342b, 0xf0ead8], [0x2f6a9a, 0xf0ead8], [0x3a7a3f, 0xf0ead8], [0xd98a2a, 0xf0ead8]][no % 4]; for (const s of [-1, 1]) { K.cubuk([s * 1.55, 0, -0.9], [s * 1.55, 2.5, -0.9], 0.03, 'metal', 0x9a9a92); K.cubuk([s * 1.55, 0, 1.0], [s * 1.55, 2.15, 1.0], 0.03, 'metal', 0x9a9a92); K.cubuk([s * 1.55, 2.5, -0.9], [s * 1.55, 2.1, 1.3], 0.024, 'metal', 0x9a9a92); }
      for (let i = 0; i < 10; i++) { const px = -1.6 + (i + 0.5) * 0.32; K.kutu(0.32, 0.02, 2.42, px, 2.34, 0.15, 'kumas', c[i % 2], { rx: 0.18 }); K.kutu(0.32, 0.2, 0.012, px, 2.03, 1.33, 'kumas', c[i % 2]); }
      K.kutu(3.0, 0.05, 1.1, 0, 0.72, 0.2, 'tahta', 0x9a7046); K.kutu(3.0, 0.62, 0.02, 0, 0.4, 0.74, 'kumas', c[0], { dip: 0.8 }); for (const s of [-1, 1]) K.kutu(0.07, 0.7, 0.9, s * 1.35, 0.35, 0.2, 'ahsap', 0x8a6a42); b.carp(0, 0.45, 0.2, 3.0, 0.9, 1.1);
      if (tur === 'sebze') for (let i = 0; i < 6; i++) { const q = (no * 4 + i) % T.length; sebzeKasasi(b.i, T[q], -1.02 + (i % 3) * 1.02, 0.76 + (i > 2 ? 0.13 : 0), 0.46 - Math.floor(i / 3) * 0.52, { g: 0.96, d: 0.5, rx: 0.14, fiyat: F[q] }); }
      else if (tur === 'kumas') { for (let i = 0; i < 9; i++) b.i.kutu(0.3, 0.05 + (i % 3) * 0.03, 0.42, -1.3 + (i % 5) * 0.62, 0.78 + (i % 3) * 0.02, i < 5 ? 0.42 : -0.05, 'kumas', [0x8a2f2a, 0x2f5a86, 0xd9b04a, 0x3f6a4a, 0x7a4a7a, 0xe9e0cc][i % 6]); for (let i = 0; i < 5; i++) b.i.kutu(0.42, 0.8, 0.03, -1.2 + i * 0.6, 1.75, -0.85, 'kumas', [0xb5463a, 0x3f5f86, 0xe0c46a, 0x5a7a55, 0x8a5a8a][i], { rx: 0.03 }); }
      else if (tur === 'peynir') { for (let i = 0; i < 6; i++) { b.i.silindir(0.17, 0.17, 0.13, -1.2 + i * 0.46, 0.82, 0.4, 'saten', i % 2 ? 0xf4efdc : 0xe8c86a, { s: 18 }); if (i % 2) b.i.silindir(0.16, 0.16, 0.1, -1.2 + i * 0.46, 0.94, 0.4, 'saten', 0xf0e6c4, { s: 18 }); } for (let i = 0; i < 10; i++) urunKoy(b.i, ['bal', 'recel', 'zeytin', 'tursu'][i % 4], -1.3 + i * 0.28, 0.745, -0.1); for (let i = 0; i < 3; i++) b.i.torna([[0.001, 0], [0.16, 0], [0.19, 0.2], [0.18, 0.21]], -1 + i * 1.0, 0.745, -0.32, 'saten', 0xe9e4d4, { s: 14 }); }
      else { for (let i = 0; i < 12; i++) b.i.torna([[0.001, 0], [0.05, 0], [0.09, 0.1], [0.06, 0.18], [0.07, 0.22]], -1.3 + (i % 6) * 0.5, 0.745, 0.45 - Math.floor(i / 6) * 0.5, i % 2 ? 'metal' : 'saten', i % 2 ? 0xb87a4a : [0xa2583a, 0x3f6a86][i % 4 ? 1 : 0], { s: 14, o: 0.9 + (i % 3) * 0.2 }); }
      K.cubuk([0, 2.3, 0.4], [0, 2.0, 0.4], 0.005, 'duz', 0x1c1b1a); K.kure(0.04, 0, 1.97, 0.4, 'isik', 0xffd9a0, { s: 7 }); E.tabure(b, 0.5, -0.65, { K, y: 0 }); if (tur === 'sebze') E.terazi(K, 1.25, 0.745, -0.18);
      if (no % 2) { sebzeKasasi(K, 'karpuz', -1.95, 0, 0.6, { g: 0.6, d: 0.6 }); b.carp(-1.95, 0.2, 0.6, 0.6, 0.4, 0.6); } b.etkilesim('dukkan', 0, 0, 1.7, 2.0, 'TEZGÂHA BAK', { dukkan: 'pazar', mal: tur }); this.esnafYerleri.push({ konum: b.dunya(0, 0, -0.75), yaw: b.aci, dukkan: 'pazar', mal: tur });
    }, { aci: z > 188 ? PI : 0, ad: 'tezgah', gorus: 60 });
    const tur = ['sebze', 'sebze', 'peynir', 'sebze', 'kumas', 'bakir', 'sebze', 'peynir'];
    for (let i = 0; i < 4; i++) { tez(-38 + i * 5.4, 183.6, i, tur[i]); tez(-38 + i * 5.4, 192.4, i + 4, tur[i + 4]); }
    donatim(this, -30, 188, (b, K) => { const y = b.arazi(-12.4, 0); K.cubuk([-12.4, y, -3.4], [-12.4, y + 3.4, -3.4], 0.05, 'metal', 0x59605a); K.cubuk([-12.4, b.arazi(-12.4, 3.4), 3.4], [-12.4, b.arazi(-12.4, 3.4) + 3.4, 3.4], 0.05, 'metal', 0x59605a); K.it(-12.36, y + 3.2, 0, PI / 2); b.tabela(K, 0, 0, 0, 6.6, 0.7, 'KÖZLÜPINAR HALK PAZARI', { alt: 'PERŞEMBE GÜNLERİ · TARLADAN TEZGÂHA', boy: 112, zemin: '#3a5a2a', lamba: false }); K.cek(); K.it(-12.44, y + 3.2, 0, -PI / 2); b.tabela(K, 0, 0, 0, 6.6, 0.7, 'KÖZLÜPINAR HALK PAZARI', { alt: 'PERŞEMBE GÜNLERİ · TARLADAN TEZGÂHA', boy: 112, zemin: '#3a5a2a', lamba: false }); K.cek(); for (let i = 0; i < 9; i++) K.kure(0.05, -11 + i * 2.7, 3.0 + b.arazi(-11 + i * 2.7, 0) - Math.sin((i % 3) * 1.5) * 0.15, 0, 'isik', [0xffd98a, 0xff9a6a, 0x9ad8ff][i % 3], { s: 7 }); K.cubuk([-12.4, y + 3.3, 0], [11.5, b.arazi(11.5, 0) + 3.1, 0], 0.006, 'duz', 0x1c1b1a, { s: 4 }); b.isik(-6, 3, 0, { guc: 8, menzil: 14, dis: true }); b.isik(6, 3, 0, { guc: 8, menzil: 14, dis: true }); }, { ad: 'pazar' });
    this._park2 = true; donatim(this, -20, 178.6, (b, K) => { K.it(0, 0, 0, PI / 2); A.kamyonet(K, 0x7a5a34, 'saman', '63 ZR 210'); K.cek(); b.carp(0, 0.9, 0, 4.6, 1.8, 1.9); }, { ad: 'arac' });
  }

  /* ------------------------------------------------------------
     Park + bostan: doğu arka sokak
     ------------------------------------------------------------ */
  _park() {
    donatim(this, 72, 244, (b, K) => {
      const y = (x, z) => b.arazi(x, z); for (const [x, z, o, t] of [[-7, -5, 1, 0], [6.5, -5.5, 0.9, 0], [-7.5, 5, 0.85, 2], [7, 6, 1.05, 0], [0, 7, 1, 1], [2.6, 7.2, 0.9, 1], [-2.6, 7.1, 0.95, 1]]) this._agac(K, b, x, y(x, z), z, o, t, Math.abs(x * 31 + z * 7) | 0 || 3);
      /* salıncak */ const sy = y(-3, 0); K.it(-3, sy, 0); for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([s * 1.7, 0, q * 0.8], [s * 1.5, 2.3, 0], 0.035, 'metal', 0xc4381f); K.cubuk([-1.5, 2.3, 0], [1.5, 2.3, 0], 0.035, 'metal', 0xe0b030); for (const s of [-0.7, 0.7]) { for (const q of [-0.2, 0.2]) K.cubuk([s + q, 2.28, 0], [s + q, 0.52, 0.1 * s], 0.008, 'metal', 0x8a8a84, { s: 4 }); K.kutu(0.48, 0.035, 0.2, s, 0.5, 0.1 * s, 'cila', 0x9a7046); } b.carp(0, 1.1, 0, 3.4, 2.2, 0.3, null, K); K.cek();
      /* kaydırak */ const ky = y(3, 0); K.it(3, ky, 0); for (const s of [-1, 1]) { K.cubuk([s * 0.28, 0, -1.6], [s * 0.28, 1.7, -0.9], 0.028, 'metal', 0x2f5a9a); K.cubuk([s * 0.28, 1.65, -0.9], [s * 0.28, 2.3, -0.9], 0.02, 'metal', 0xe0b030); K.cubuk([s * 0.28, 0, -0.5], [s * 0.28, 1.6, -0.5], 0.028, 'metal', 0x2f5a9a); K.kutu(0.03, 0.18, 2.75, s * 0.27, 0.92, 0.72, 'saten', 0xc4381f, { rx: 0.6 }); } for (let i = 0; i < 6; i++) K.kutu(0.52, 0.025, 0.06, 0, 0.25 + i * 0.25, -1.5 + i * 0.105, 'metal', 0xe0b030); K.kutu(0.56, 0.03, 0.5, 0, 1.64, -0.72, 'metal', 0x9aa09c); K.kutu(0.52, 0.02, 2.75, 0, 0.86, 0.72, 'metal', 0xc3c7c4, { rx: 0.6 }); b.carp(0, 0.8, 0, 0.7, 1.6, 3.2, null, K); K.cek();
      for (const [x, z, r] of [[-7, 0, PI / 2], [7, 0, -PI / 2], [0, -5.4, 0]]) this._bank(b, K, x, z, r, y(x, z)); this._cop(b, K, 4.4, -5.2, y(4.4, -5.2));
      K.it(-9, 0, -8, 0); K.cek(); b.korkuluk([[-9, -8.4], [-1.4, -8.4]], y(-5, -8.4), { h: 0.7, renk: 0x3f6a4a }); b.korkuluk([[1.4, -8.4], [9, -8.4]], y(5, -8.4), { h: 0.7, renk: 0x3f6a4a });
    }, { ad: 'park' });
    /* bostan: sıra sıra sebze, korkuluk, su kuyusu */
    donatim(this, -78, 246, (b, K) => {
      for (let r = 0; r < 6; r++) for (let i = 0; i < 12; i++) { const x = -6 + i * 1.05, z = -4 + r * 1.5, y = b.arazi(x, z); K.kutu(1.06, 0.18, 0.7, x, y + 0.02, z, 'duz', 0x5a4028, { daralt: 0.25 }); if (r % 3 === 0) { K.kure(0.17, x, y + 0.22, z, 'kumas', 0x86a856, { s: 7, o: [1, 0.75, 1] }); } else if (r % 3 === 1) { K.cubuk([x, y, z], [x, y + 1.1, z], 0.012, 'ahsap', 0x9a7a4a, { s: 4 }); K.kure(0.2, x, y + 0.5, z, 'kumas', 0x4a7034, { s: 6, o: [0.8, 1.6, 0.8] }); K.kure(0.045, x + 0.14, y + 0.42, z + 0.08, 'saten', 0xc62a1c, { s: 6 }); K.kure(0.045, x - 0.1, y + 0.6, z + 0.13, 'saten', 0xc62a1c, { s: 6 }); } else for (let q = 0; q < 4; q++) K.kutu(0.05, 0.4, 0.01, x + (q - 1.5) * 0.12, y + 0.28, z, 'saten', 0x5a8a3a, { rx: (q - 1.5) * 0.2, ry: q }); }
      const y = b.arazi(0, 0); K.cubuk([0.5, y, -1.8], [0.5, y + 1.9, -1.8], 0.03, 'ahsap', 0x8a6a42); K.cubuk([-0.3, y + 1.4, -1.8], [1.3, y + 1.4, -1.8], 0.025, 'ahsap', 0x8a6a42); K.kutu(0.55, 0.75, 0.2, 0.5, y + 1.15, -1.8, 'kumas', 0x4a5f7a, { daralt: -0.1 }); K.kure(0.15, 0.5, y + 1.75, -1.8, 'kumas', 0xd8c08a, { s: 9 }); K.torna([[0.3, 0], [0.3, 0.02], [0.14, 0.04], [0.13, 0.18], [0.001, 0.2]], 0.5, y + 1.84, -1.8, 'kumas', 0xc9a85a, { s: 14 });
      const wy = b.arazi(-6, 6.4); K.torna([[0.85, -0.3], [0.85, 0.8], [0.9, 0.84], [0.65, 0.84], [0.65, 0.2]], -6, wy, 6.4, 'tas', 0xa99c84, { s: 16 }); K.silindir(0.64, 0.64, 0.02, -6, wy + 0.3, 6.4, 'parlak', 0x1f3a44, { s: 16 }); for (const s of [-1, 1]) K.cubuk([-6 + s * 0.8, wy + 0.7, 6.4], [-6 + s * 0.8, wy + 2.1, 6.4], 0.045, 'ahsap', 0x8a6a42); K.cubuk([-6.8, wy + 1.7, 6.4], [-5.2, wy + 1.7, 6.4], 0.06, 'ahsap', 0x9a7a4a); K.cubuk([-6, wy + 1.65, 6.4], [-6, wy + 0.9, 6.4], 0.008, 'duz', 0xb9a26a, { s: 4 }); K.torna([[0.11, 0], [0.14, 0.24]], -6, wy + 0.68, 6.4, 'metal', 0x8a8d8a, { s: 12 }); K.kutu(2.2, 0.05, 0.9, -6, wy + 2.28, 6.05, 'tahta', 0x8a6a42, { rx: -0.6 }); K.kutu(2.2, 0.05, 0.9, -6, wy + 2.28, 6.75, 'tahta', 0x8a6a42, { rx: 0.6 }); b.carp(-6, wy + 0.4, 6.4, 1.7, 0.9, 1.7); b.etkilesim('cesme', -6, wy, 6.4, 2.4, 'KUYUDAN SU İÇ');
    }, { ad: 'bostan' });
  }

  /* ------------------------------------------------------------
     Sokak donanımı: lamba, ağaç, direk-tel, durak, araç, çeşitli
     ------------------------------------------------------------ */
  _sokakDonanimi() {
    const Y = this.taban + KY, lamba = (x, z, r) => donatim(this, x, z, (b, K) => {
      K.torna([[0.001, 0], [0.17, 0], [0.17, 0.08], [0.11, 0.14], [0.09, 0.5], [0.06, 0.6], [0.05, 3.7], [0.075, 3.74], [0.05, 3.8]], 0, 0, 0, 'metal', 0x2f3a34, { s: 12 }); K.boru([[0, 3.72, 0], [0.05, 4.05, 0], [0.4, 4.2, 0], [0.72, 4.05, 0]], 0.028, 'metal', 0x2f3a34, { s: 7 }); K.boru([[0, 3.4, 0], [0.22, 3.5, 0], [0.36, 3.8, 0], [0.4, 4.18, 0]], 0.014, 'metal', 0x2f3a34, { s: 5 });
      K.torna([[0.05, 0.3], [0.2, 0.2], [0.22, 0.17], [0.05, 0.19]], 0.72, 3.78, 0, 'metal', 0x2f3a34, { s: 12 }); K.torna([[0.17, 0.18], [0.12, -0.04], [0.001, -0.07]].reverse(), 0.72, 3.78, 0, 'isik', 0xffd9a0, { s: 12 }); b.carp(0, 2, 0, 0.3, 4, 0.3); b.isik(0.72, 3.5, 0, { guc: 9, menzil: 15, dis: true });
    }, { aci: r, y: Y, ad: 'lamba' });
    for (let x = -84; x <= 84; x += 14) { if (SOKAK.some((q) => Math.abs(q - x) < 4)) x += 0; lamba(x + (SOKAK.some((q) => Math.abs(q - x) < 3.6) ? 5 : 0), CADDE_Z - CADDE_GEN / 2 - 0.45, -PI / 2); lamba(x + 7 + (SOKAK.some((q) => Math.abs(q - x - 7) < 3.6) ? 5 : 0), CADDE_Z + CADDE_GEN / 2 + 0.45, PI / 2); }
    /* kaldırım ağaçları (dip ızgaralı) */
    [-80, -71, -61, -52, -36, -21.6, 12.6, 21.4, 30, 39.6, 50, 60, 73, 85].forEach((x, i) => donatim(this, x, i % 2 ? CADDE_Z + CADDE_GEN / 2 + 0.55 : CADDE_Z - CADDE_GEN / 2 - 0.55, (b, K) => { this._agac(K, b, 0, 0, 0, 0.78 + (i % 3) * 0.08, i % 5 === 4 ? 2 : 0, i + 21); K.kutu(0.9, 0.02, 0.9, 0, 0.008, 0, 'metal', 0x3a3b39); for (let q = 0; q < 7; q++) K.kutu(0.03, 0.024, 0.8, -0.36 + q * 0.12, 0.012, 0, 'duz', 0x1a1a18); }, { y: Y, ad: 'agac' }));
    [[-49.8, 190], [-49.8, 236], [-42.4, 243], [40.4, 188], [47.6, 240], [40.6, 252], [-70, 240], [-88, 236], [-24, 243], [16, 245], [38, 190], [70, 186], [84, 190], [-60, 190], [-72, 186]].forEach(([x, z], i) => donatim(this, x, z, (b, K) => this._agac(K, b, 0, -0.05, 0, 0.9 + (i % 4) * 0.12, [0, 1, 2, 0, 0][i % 5], i + 61), { ad: 'agac' }));
    /* telefon-elektrik direkleri ve sarkan teller */
    const DR = []; for (let x = -88; x <= 88; x += 22) DR.push([x + (Math.abs(x - 44) < 4 || Math.abs(x + 44) < 4 ? 5 : 0), CADDE_Z + CADDE_GEN / 2 + KALDIRIM - 0.35]);
    DR.forEach(([x, z], i) => donatim(this, x, z, (b, K) => { K.cubuk([0, 0, 0], [0, 7.4, 0], 0.12, 'ahsap', 0x6b5338, { r2: 0.085, s: 9 }); for (const y of [7.0, 6.5]) { K.kutu(0.09, 0.09, 1.5, 0, y, 0, 'ahsap', 0x6b5338); for (const q of [-0.65, -0.25, 0.25, 0.65]) K.torna([[0.02, 0], [0.035, 0.03], [0.02, 0.05], [0.035, 0.08], [0.012, 0.11]], 0, y + 0.045, q, 'parlak', 0x6a4a34, { s: 8 }); } b.carp(0, 3.5, 0, 0.3, 7, 0.3); const n = DR[i + 1]; if (n) for (const y of [7.12, 6.62]) for (const q of [-0.65, 0.65]) { const P = []; for (let t = 0; t <= 8; t++) { const u = t / 8; P.push([(n[0] - x) * u, y - Math.sin(u * PI) * 0.55, q]); } for (let t = 0; t < 8; t++) K.cubuk(P[t], P[t + 1], 0.009, 'duz', 0x1b1b1a, { s: 3 }); } if (i % 3 === 1) { K.kutu(0.5, 0.75, 0.4, 0.22, 5.4, 0, 'saten', 0x7d8478); } }, { y: Y, ad: 'direk' }));
    /* otobüs durağı */
    donatim(this, -61.5, CADDE_Z - CADDE_GEN / 2 - 1.7, (b, K) => { for (const s of [-1, 1]) { K.kutu(0.08, 2.3, 0.08, s * 1.6, 1.15, -0.55, 'saten', 0x2f5a86); K.kutu(0.08, 2.3, 0.08, s * 1.6, 1.15, 0.45, 'saten', 0x2f5a86); K.yaprak(0.95, 1.5, s * 1.6, 1.35, -0.05, 'cam', 0x9fc0cc, { ry: PI / 2, alfa: 0.25 }); b.carp(s * 1.6, 1.1, -0.05, 0.1, 2.2, 1.1); } K.yaprak(3.1, 1.5, 0, 1.35, -0.55, 'cam', 0x9fc0cc, { alfa: 0.25 }); b.carp(0, 1.1, -0.55, 3.2, 2.2, 0.1, { cam: true }); K.kutu(3.6, 0.09, 1.5, 0, 2.36, -0.05, 'boyaSac', 0x2f5a86); for (let i = 0; i < 3; i++) K.kutu(2.6, 0.035, 0.1, 0, 0.45, -0.38 + i * 0.13, 'cila', 0x9a7046); for (const s of [-1, 1]) K.kutu(0.05, 0.45, 0.36, s * 1.1, 0.22, -0.25, 'metal', 0x3a3d3a); for (const q of [-0.7, 0.1, 0.8]) this.oturaklar.push({ konum: b.dunya(q, 0.5, -0.2), yaw: 0 }); K.yaprak(0.7, 1.0, 0.95, 1.45, -0.54, 'atlas', 0xffffff, { uv: this._afis(0) }); K.it(0, 0, 0.72, 0); b.tabela(K, 0, 2.36, 0, 2.0, 0.24, 'KÖZLÜPINAR · DURAK', { lamba: false, zemin: '#2f5a86', yazi: '#fff', kenar: '' }); K.cek(); }, { y: Y, ad: 'durak' });
    /* ilan panoları ve posta kutusu */
    [[-8.4, ON_K - 0.7, PI, 1], [31, ON_G + 0.8, 0, 2]].forEach(([x, z, r, n]) => donatim(this, x, z, (b, K) => { for (const s of [-1, 1]) K.cubuk([s * 0.7, 0, 0], [s * 0.7, 2.0, 0], 0.035, 'metal', 0x3a4a3a); K.kutu(1.5, 1.05, 0.06, 0, 1.4, 0, 'cila', 0x6b4a2c); K.yaprak(0.62, 0.9, -0.36, 1.4, 0.034, 'atlas', 0xffffff, { uv: this._afis(n) }); K.yaprak(0.62, 0.9, 0.36, 1.4, 0.034, 'atlas', 0xffffff, { uv: this._afis(n + 1) }); b.carp(0, 1, 0, 1.6, 2, 0.12); }, { aci: r, y: Y, ad: 'pano' }));
    donatim(this, 13, ON_K - 0.9, (b, K) => { K.kutu(0.42, 0.75, 0.36, 0, 0.85, 0, 'parlak', 0xe0b020); K.torna([[0.001, 0.2], [0.21, 0], [0.21, -0.02]], 0, 1.22, 0, 'parlak', 0xe0b020, { s: 4, ry: PI / 4 }); K.kutu(0.24, 0.025, 0.01, 0, 1.08, -0.185, 'duz', 0x1a1a1a); K.kutu(0.09, 0.5, 0.09, 0, 0.25, 0, 'metal', 0x3a3d3a); b.carp(0, 0.6, 0, 0.42, 1.2, 0.36); }, { y: Y, ad: 'posta' });
    /* park hâlinde araçlar */
    const arac = (x, z, r, f, w, l, h) => donatim(this, x, z, (b, K) => { f(K); b.carp(0, h / 2, 0, w, h, l); }, { aci: r, ad: 'arac', y: this._zemin(x, z) + 0.06 });
    const zg = CADDE_Z - CADDE_GEN / 2 + 1.05, zk = CADDE_Z + CADDE_GEN / 2 - 1.05;
    arac(-31, zg, PI / 2 + 0.02, (K) => A.binek(K, 0x8a2f2a), 1.6, 4.1, 1.45); arac(14, zg, PI / 2, (K) => A.kamyonet(K, 0x3f6a7a), 1.7, 4.5, 1.85); arac(-64, zg + 0.05, PI / 2, (K) => A.minibus(K), 1.85, 4.8, 2.2); arac(31.5, zg, PI / 2 - 0.02, (K) => A.binek(K, 0x2f4f6a, '63 HC 902'), 1.6, 4.1, 1.45);
    arac(24, zk, -PI / 2, (K) => A.kamyonet(K, 0x8a6a34, 'kasa', '63 MD 331'), 1.7, 4.5, 1.85); arac(-28, zk, -PI / 2 + 0.03, (K) => A.binek(K, 0xd9d2bc, '63 AK 077'), 1.6, 4.1, 1.45); arac(60, zk, -PI / 2, (K) => A.binek(K, 0x4a6a4a, '63 EL 248'), 1.6, 4.1, 1.45); arac(-73, zk, -PI / 2 + 0.05, (K) => A.traktor(K), 1.9, 3.4, 2.4); arac(-69.6, zk, -PI / 2 + 0.05, (K) => A.romork(K, 'saman'), 1.9, 3.2, 1.6);
    arac(47.9, 236, 0.03, (K) => A.binek(K, 0x6a5a7a, '63 SR 516'), 1.6, 4.1, 1.45); arac(-49.6, 199, PI, (K) => A.kamyonet(K, 0x9a9a8a, 'bos', '63 BR 640'), 1.7, 4.5, 1.85);
    /* çöp konteyneri, odun yığını, tavuk kümesi, çamaşırlık */
    for (const [x, z, r] of [[-41.6, 199.4, 0], [39.8, 229.6, PI / 2], [47.8, 203, 0]]) donatim(this, x, z, (b, K) => { K.kutu(1.4, 0.95, 0.9, 0, 0.62, 0, 'boyaSac', 0x3f6a4a, { daralt: -0.06, dip: 0.75 }); K.kutu(1.5, 0.06, 1.0, 0, 1.12, 0, 'saten', 0x35583f, { rx: 0.05 }); for (const s of [-1, 1]) for (const q of [-1, 1]) K.simit(0.06, 0.03, s * 0.55, 0.09, q * 0.36, 'duz', 0x1c1d1d, { s: 10, k: 5 }); K.kure(0.24, 1.0, 0.2, 0.1, 'saten', 0x1c1d1f, { s: 8, o: [1, 0.85, 1] }); b.carp(0, 0.6, 0, 1.5, 1.2, 1.0); }, { aci: r, ad: 'cop' });
    for (const [x, z] of [[-28.4, 246.5], [62.6, 250], [-74, 197.5]]) donatim(this, x, z, (b, K) => { for (let r = 0; r < 5; r++) for (let i = 0; i < 9 - r; i++) K.silindir(0.1, 0.1, 0.9, (i - (8 - r) / 2) * 0.21, 0.1 + r * 0.18, 0, 'ahsap', [0x9a7a4e, 0x8a6a42, 0xa88a5c][(i + r) % 3], { rx: PI / 2, s: 7 }); b.carp(0, 0.5, 0, 2.0, 1.0, 0.95); K.silindir(0.24, 0.26, 0.4, 1.6, 0.2, 0.1, 'ahsap', 0x8a6a42, { s: 12 }); K.cubuk([1.6, 0.4, 0.1], [1.95, 0.95, 0.2], 0.018, 'cila', 0x9a7046); K.kutu(0.16, 0.09, 0.03, 1.58, 0.42, 0.1, 'metal', 0x8a8d8a, { rz: 0.5 }); }, { ad: 'odun' });
    for (const [x, z, n] of [[-42.5, 186, 2], [51, 243, 4]]) donatim(this, x, z, (b, K) => { for (const s of [-1, 1]) K.cubuk([s * 2.2, -0.1, 0], [s * 2.2, 1.9, 0], 0.04, 'ahsap', 0x8a6a42); camasir({ d: K }, -2.1, 2.1, 1.8, 0, n); }, { ad: 'camasir' });
  }

  _afis(n) {
    const A2 = [['HALK SİNEMASI', 'CUMA 20.30', '#7a1f1c', '#ffd98a'], ['KAN BAĞIŞI', 'SAHRA HASTANESİ', '#f1efe6', '#b01c18'], ['GÜREŞLER', 'PAZAR · HARMAN YERİ', '#d9a53a', '#3a2412'], ['ÇİFTÇİYE TOHUM', 'KOOPERATİFTE', '#3a6a34', '#f4efcf']][n % 4];
    return atlasCiz('afis' + n, 128, 180, (c, w, h) => { c.fillStyle = A2[2]; c.fillRect(0, 0, w, h); c.strokeStyle = A2[3]; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = A2[3]; c.textAlign = 'center'; let p = 26; do { c.font = `900 ${p}px Arial`; p--; } while (c.measureText(A2[0]).width > w - 20); c.fillText(A2[0], w / 2, 40); c.font = '700 11px Arial'; c.fillText(A2[1], w / 2, h - 20); c.beginPath(); if (n % 4 === 1) { c.moveTo(64, 62); c.bezierCurveTo(100, 105, 92, 140, 64, 140); c.bezierCurveTo(36, 140, 28, 105, 64, 62); } else if (n % 4 === 3) { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { c.moveTo(64, 68 + i * 14); c.ellipse(64 + s * 10, 70 + i * 14, 11, 5, s * -0.7, 0, 7); } } else c.arc(64, 98, 32, 0, 7); c.fill(); if (n % 4 === 0) { c.fillStyle = A2[2]; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(64 + Math.cos(i * 1.257) * 18, 98 + Math.sin(i * 1.257) * 18, 7, 0, 7); c.fill(); } } });
  }
  _kasabaTabelasi(x, z, s) { donatim(this, x, z, (b, K) => { for (const q of [-1, 1]) K.cubuk([q * 1.3, 0, 0], [q * 1.3, 2.9, 0], 0.045, 'metal', 0x8a8d8a); for (const r of [0, PI]) { K.it(0, 0, 0, r); b.tabela(K, 0, 2.3, 0.0, 3.2, 0.9, 'KÖZLÜPINAR', { alt: 'HUDUT KASABASI · NÜFUS 1.240', en: 512, boy: 144, zemin: '#17391f', yazi: '#f4f4e8', kenar: '#f0f0e4', lamba: false }); K.cek(); } b.carp(0, 1.3, 0, 3.0, 2.6, 0.3); }, { aci: -s * PI / 2, ad: 'kasabatabela' }); }

  /* ------------------------------------------------------------
     Sivil gezinme ağı: kaldırımlar, meydan, pazar
     ------------------------------------------------------------ */
  _gezinmeAgi() {
    const y = this.taban + KY, n = (x, z) => this.gezinmeYolu.push(new THREE.Vector3(x, y, z)), zg = CADDE_Z - CADDE_GEN / 2 - 1.25, zk = CADDE_Z + CADDE_GEN / 2 + 1.35;
    for (let x = -82; x <= 82; x += 9) n(x, zg);
    for (let x = 82; x >= -82; x -= 9) { n(x, zk); if (Math.abs(x - 1) < 5) { n(3.6, 229); n(-1, 238); n(-9.6, 236); n(-11.6, 228); } }
  }

  /** Oyuncuya en yakın etkileşim (çay, çeşme, dükkân). */
  etkilesimBul(konum) {
    let enIyi = null, enKisa = Infinity;
    for (const e of this.etkilesimler) {
      const dx = e.konum.x - konum.x, dz = e.konum.z - konum.z, m = Math.hypot(dx, dz);
      if (m > e.yaricap || m >= enKisa || Math.abs(e.konum.y - konum.y) > 2.2) continue;
      enKisa = m; enIyi = e;
    }
    return enIyi;
  }

  zemin(x, y, z) { return zeminBul(this.icZeminler, x, y, z); }

  /** Kule saati oyun saatini gösterir. */
  guncelle(dt, saat = null) {
    if (saat === null || !this.kuleSaat) return;
    for (const [a, d] of this.kuleSaat) { a.rotation.z = -(saat % 12) / 12 * PI * 2; d.rotation.z = -(saat % 1) * PI * 2; }
  }

  yikim() { this.nesne.traverse((n) => n.geometry?.dispose?.()); }
}

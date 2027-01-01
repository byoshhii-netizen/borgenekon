/* ============================================================
   AracParki.js — BİZİM ARAÇ PARKI

   Köyün güneyinde, kışlaya giden yolun batısında betonlu saha:
   iki sundurma, yakıt pompası, tamir atölyesi, yükleme rampası.
   Tank, tır, kamyon, cip ve füze araçları burada durur; yok
   edilen aracın yenisi batıdaki depodan kendi çıkıp gelir.
   ============================================================ */
import * as THREE from 'three';
import { donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { yolSerit, projektor } from './Cevre.js';
import * as E from './Esya.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from './YapiMalzeme.js';

const PI = Math.PI;
export const ARAC_PARKI = { x: -38, z: 82, g: 46, d: 21 };
/** Park yerleri: burun kuzeye (cepheye) bakar. */
export const PARK_YERLERI = [
  { tip: 'kalkan', x: -57, z: 84 }, { tip: 'kalkan', x: -51.6, z: 84 }, { tip: 'tir', x: -45.6, z: 79 }, { tip: 'kamyon', x: -39.4, z: 84.5 }, { tip: 'kamyon', x: -35, z: 84.5 }, { tip: 'cip', x: -30.8, z: 85.5 }, { tip: 'cip', x: -27.6, z: 85.5 }, { tip: 'araba', x: -21.6, z: 84.8 },
  { tip: 'gokperde', x: -82, z: 90 }, { tip: 'yildiran', x: -76, z: 90 }, { tip: 'saganak', x: -70, z: 90.6 },
  { tip: 'tulgar', x: -63.6, z: 90.4 }, { tip: 'tulgar', x: -63.6, z: 79.6 },
  /* batarya ile kışla arasındaki yeni gözler: ikisi dolu, ikisi siparişe boş */ { tip: 'diken', x: -90.6, z: 106.4, serit: 98.8, uzun: true }, { tip: 'bozok', x: -95.8, z: 106.4, serit: 98.8, uzun: true }, { tip: null, x: -101, z: 106.4, serit: 98.8, uzun: true }, { tip: null, x: -106.2, z: 106.4, serit: 98.8, uzun: true }
].map((y, i) => ({ yaw: PI, en: [5.4, 5.4, 6, 4.3, 4.3, 3.2, 3.2, 5.2, 6, 6, 6, 5, 5, 5.2, 5.2, 5.2, 5.2][i], ...(i > 7 && i < 11 ? { uzun: true } : null), ...y }));

/** Saha ve yanındaki kışla kamyonlarının yeri: hiçbir yapı kurulmadan önce düzlenir (bkz. World.js). */
/** Batıdaki ek saha: füze araçları ve araç deposu. */
export const EK_SAHA = { x: -74, z: 82.5, g: 26, d: 31 }, DEPO = { x: -94.8, z: 74, g: 9.8, d: 15.6, kapiG: 5.4, kapiH: 4.8 };
export const PARK_DUZLUK = [{ x: -98.8, z: 104.6, yarimG: 13.5, yarimD: 8.4, gecis: 5, y: -1.55 }, { x: -83, z: 82.5, yarimG: 23, yarimD: 17, gecis: 7, y: -1.55 }, { x: ARAC_PARKI.x, z: ARAC_PARKI.z, yarimG: ARAC_PARKI.g / 2 + 1, yarimD: ARAC_PARKI.d / 2 + 1, gecis: 9, y: -1.55 }, { x: -16.4, z: 104, yarimG: 8, yarimD: 5, gecis: 5.5, y: 0.35 }];

export class AracParki {
  constructor(arazi) {
    const { x: X, z: Z, g, d } = ARAC_PARKI; this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'arac-parki'; this.carpisanlar = []; this.siperler = []; this.icZeminler = []; this.etkilesimler = []; this.yolAlanlari = []; this.kapilar = []; this.yetkiliYerleri = [];
    arazi.duzleToplu(PARK_DUZLUK); const Y = this.y = PARK_DUZLUK[2].y; this.merkez = new THREE.Vector3(X, Y, Z);
    for (let i = -1; i <= 1; i++) donatim(this, X + i * g / 3, Z, (b, K) => { K.kutu(g / 3 + 0.02, 0.5, d, 0, -0.19, 0, 'beton', 0x9b978a, { atla: 'alt' }); }, { y: Y, ad: 'park' });
    donatim(this, X, Z, (b, K) => {
      const sar = 0xd9b23a, cz = (x, z, u) => K.kutu(0.13, 0.006, u, x - X, 0.064, z - Z, 'saten', sar); for (const x of [-59.6, -54.3, -49, -42.2, -37.2, -33, -29.2, -26, -19]) cz(x, 85.5, 9); K.kutu(40.6, 0.006, 0.13, -39.3 - X, 0.064, 90 - Z, 'saten', sar);
      for (let i = 0; i < 14; i++) K.kutu(0.5, 0.18, 0.16, -g / 2 + 2 + i * 3.2, 0.13, d / 2 - 0.5, 'beton', i % 2 ? 0xd9b23a : 0x2a2b28);
      this.icZeminler.push(zeminKaydi(X, Z, 0, g / 2, d / 2, Y + 0.06, Y + 5, { acik: true }));
    }, { y: Y, ad: 'park-cizgi' });
    /* sundurma: tankların üstü */
    donatim(this, -54.3, 88, (b, K) => { for (const x of [-5.9, 0, 5.9]) { K.cubuk([x, 0, 3], [x, 4.6, 3], 0.1, 'metal', 0x4b504a); K.cubuk([x, 4.55, 3], [x, 4.1, -4.6], 0.07, 'metal', 0x4b504a); K.cubuk([x, 2.9, 3], [x, 4.4, 0.4], 0.05, 'metal', 0x4b504a); b.carp(x, 2, 3, 0.25, 4, 0.25); } K.kutu(12.6, 0.1, 8.2, 0, 4.45, -0.8, 'boyaSac', 0x59633f, { rx: -0.06 }); K.kutu(12.4, 4.3, 0.1, 0, 2.2, 3.1, 'boyaSac', 0x4c5341); b.isik(0, 4.0, 0, { guc: 14, menzil: 13, dis: true, renk: 0xffe2b0 }); K.kutu(1.4, 0.06, 0.2, 0, 4.18, 0, 'isik', 0xfff0cf); }, { y: Y, ad: 'sundurma' });
    /* yakıt pompası ve tank */
    /* toprak yolun girişi açık kalsın: sahanın kuzeydoğu köşesinin dışında, yan yatık */ donatim(this, -19.6, 69.4, (b, K) => { K.kutu(3.2, 0.9, 5.4, 0, -0.23, 0, 'beton', 0xa9a597); K.silindir(0.95, 0.95, 3.4, 0.35, 1.5, 0.4, 'saten', 0x59633f, { rx: PI / 2, s: 22 }); for (const z of [-0.7, 1.5]) K.kutu(1.5, 0.7, 0.24, 0.35, 0.5, z, 'beton', 0x8f8b7f); K.kutu(0.6, 1.35, 0.5, -0.6, 0.85, -1.9, 'saten', 0xb5342b); K.kutu(0.44, 0.34, 0.02, -0.6, 1.2, -2.16, 'parlak', 0xe8e4d2); K.boru([[-0.86, 1.1, -1.9], [-1.15, 0.7, -1.9], [-1.1, 0.35, -2.2], [-0.92, 0.9, -2.2]], 0.025, 'duz', 0x1b1d1c); for (const s of [-1, 1]) { K.it(0.35 + s * 0.97, 1.5, 0.4, s * PI / 2); b.tabela(K, 0, 0, 0, 1.9, 0.5, 'YAKIT', { zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#c9b86a', lamba: false }); K.cek(); } b.carp(0.2, 1, 0, 2.6, 2.2, 5); this.siperler.push({ konum: b.dunya(-2.2, 0, 0), yuksek: 1.6 }); }, { y: Y, aci: PI / 2, ad: 'pompa' });
    /* tamir takımı: lastik yığını, varil, kasa, kriko */
    donatim(this, -24.4, 90.2, (b, K) => { for (let i = 0; i < 5; i++) K.simit(0.42, 0.16, -1.6, 0.24 + i * 0.3, 0, 'duz', 0x1b1d1c, { rx: PI / 2, s: 18 }); for (let i = 0; i < 3; i++) { K.silindir(0.3, 0.3, 0.88, 0.1 + i * 0.68, 0.5, 0, 'boyaSac', [0x3f5a4a, 0x7a3a2a, 0x3f5a4a][i], { s: 16 }); for (const y of [0.3, 0.7]) K.simit(0.305, 0.012, 0.1 + i * 0.68, y, 0, 'metal', 0x4b504a, { rx: PI / 2, s: 16, k: 4 }); } b.carp(0, 0.6, 0, 4.2, 1.3, 1); }, { y: Y, ad: 'takim' });
    donatim(this, -16.2, 86.5, (b, K) => { for (const s of [-1, 1]) K.cubuk([s * 1.7, -0.2, 0], [s * 1.7, 3.0, 0], 0.07, 'metal', 0x4b504a); for (const r of [0, PI]) { K.it(0, 2.55, 0, r); b.tabela(K, 0, 0, 0.05, 3.8, 0.8, 'ARAÇ PARKI', { zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#c9b86a', lamba: false }); K.cek(); } b.carp(0, 1.2, 0, 3.5, 2.6, 0.16, { mermiGecer: true }); }, { aci: -PI / 2, y: Y, ad: 'levha' });
    projektor(this, -61.4, 68.2, 8, 0.7); this._ekSaha(Y); this._yeniGozler(Y); this._depo(Y);
    donatimBitir(this, { ad: 'park-donatim', gorus: 60 });
  }
  /** Füze araçlarının beton sahası. */
  _ekSaha(Y) {
    const { x: X, z: Z, g, d } = EK_SAHA; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) donatim(this, X + (i - 0.5) * g / 2, Z + (j - 0.5) * d / 2, (b, K) => { K.kutu(g / 2 + 0.02, 0.5, d / 2 + 0.02, 0, -0.192, 0, 'beton', (i + j) % 2 ? 0x9b978a : 0x969286, { atla: 'alt' }); }, { y: Y, ad: 'park' });
    donatim(this, X, Z, (b, K) => { const sar = 0xd9b23a; for (const x of [-85, -79, -73, -67]) K.kutu(0.14, 0.006, 13, x - X, 0.062, 90.6 - Z, 'saten', sar); K.kutu(18.2, 0.006, 0.14, -76 - X, 0.062, 97 - Z, 'saten', sar); for (let i = 0; i < 16; i++) K.kutu(0.9, 0.006, 0.5, -86 + i * 1.7 - X, 0.062, 77.6 - Z, 'saten', i % 2 ? 0xe6e3d6 : 0xb3261c); for (let i = 0; i < 8; i++) K.kutu(0.5, 0.18, 0.16, -g / 2 + 1.6 + i * 3.2, 0.13, d / 2 - 0.5, 'beton', i % 2 ? 0xd9b23a : 0x2a2b28); this.icZeminler.push(zeminKaydi(X, Z, 0, g / 2, d / 2, Y + 0.058, Y + 6, { acik: true })); }, { y: Y, ad: 'park-cizgi' });
  }
  /** Bataryanın güneyinde dört yeni göz ve sipariş masası. */
  _yeniGozler(Y) {
    donatim(this, -98.4, 104.6, (b, K) => { K.kutu(24.4, 0.5, 15.6, 0, -0.19, 0, 'beton', 0x98948a, { atla: 'alt' }); for (let i = 0; i <= 4; i++) K.kutu(0.13, 0.006, 9.4, 10.4 - i * 5.2, 0.064, 2.2, 'saten', 0xd9b23a); K.kutu(20.9, 0.006, 0.13, 0, 0.064, 6.9, 'saten', 0xd9b23a); for (let i = 0; i < 7; i++) K.kutu(0.5, 0.18, 0.16, -9.6 + i * 3.2, 0.13, 7.4, 'beton', i % 2 ? 0xd9b23a : 0x2a2b28); this.icZeminler.push(zeminKaydi(-98.4, 104.6, 0, 12.2, 7.8, Y + 0.06, Y + 6, { acik: true })); }, { y: Y, ad: 'park' });
    /* sipariş masası: sundurmalı kürsü, ekran, telefon, araç katalogları */ donatim(this, -85.2, 82.6, (b, K) => { const YS = 0x59633f; K.kutu(2.6, 0.14, 1.9, 0, 0.07, 0, 'beton', 0x8f8b7f); for (const [x, z] of [[-1.15, -0.8], [1.15, -0.8], [-1.15, 0.8], [1.15, 0.8]]) K.kutu(0.09, 2.5, 0.09, x, 1.35, z, 'metal', 0x4b504a); K.kutu(2.9, 0.08, 2.3, 0, 2.66, 0, 'boyaSac', YS, { rx: 0.05 }); K.kutu(2.3, 1.5, 0.06, 0, 1.55, -0.8, 'boyaSac', 0x4c5341); for (const s of [-1, 1]) K.kutu(0.05, 0.9, 1.5, s * 1.13, 1.25, 0, 'boyaSac', 0x4c5341);
      K.kutu(2.0, 0.07, 0.72, 0, 1.0, -0.34, 'tahta', 0x8a6a42); for (const s of [-0.9, 0.9]) K.kutu(0.07, 0.86, 0.6, s, 0.57, -0.34, 'metal', 0x4b504a); K.it(-0.35, 1.36, -0.5, 0, -0.14); K.kutu(0.78, 0.52, 0.07, 0, 0, 0, 'saten', 0x1c201d); K.kutu(0.70, 0.44, 0.01, 0, 0, 0.04, 'isik', 0x5fae86); for (let i = 0; i < 5; i++) K.kutu(0.4 - (i % 2) * 0.12, 0.022, 0.004, -0.1, 0.14 - i * 0.07, 0.047, 'isik', 0xd6ffe6); K.cek(); K.kutu(0.52, 0.03, 0.18, -0.35, 1.05, -0.18, 'saten', 0x20241f); for (let i = 0; i < 4; i++) K.kutu(0.24, 0.03, 0.32, 0.45 + (i % 2) * 0.02, 1.05 + i * 0.032, -0.34, 'saten', [0xa8261c, 0xe9e2c8, 0x2f4a6a, 0xe9e2c8][i]); K.kutu(0.16, 0.09, 0.22, 0.82, 1.08, -0.3, 'saten', 0x1c201d); K.boru([[0.76, 1.15, -0.40], [0.76, 1.19, -0.3], [0.76, 1.15, -0.2]], 0.022, 'duz', 0x0f1110); b.tabela(K, 0, 2.32, 0.86, 2.3, 0.40, 'ARAÇ SİPARİŞİ', { zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#c9b86a', lamba: false }); b.isik(0, 2.4, 0, { guc: 9, menzil: 7, dis: true, renk: 0xffe2b0 });
      b.carp(0, 1.2, -0.7, 2.5, 2.4, 0.3); b.carp(0, 0.6, -0.34, 2.0, 1.1, 0.7, { esya: true }); for (const s of [-1, 1]) b.carp(s * 1.13, 1.2, 0, 0.12, 2.4, 1.6); b.etkilesim('aracSiparis', 0, 0.9, 0.2, 2.3, 'ARAÇ SİPARİŞ ET'); }, { aci: PI / 2, y: Y, ad: 'siparis' });
  }
  /** Araç deposu: kapısı doğuya bakar, yaklaşınca açılır; içi tamirhanedir (bkz. entities/Garaj.js). */
  _depo(Y) {
    const { x: X, z: Z, g, d, kapiG: kg, kapiH: kh } = DEPO, w = g / 2, on = d / 2, YS = 0x59633f, YK = 0x464f32, BT = 0x9a978b;
    donatim(this, X, Z, (b, K) => {
      K.kutu(g + 1.2, 0.5, d + 1.0, 0, -0.18, -0.2, 'beton', BT, { atla: 'alt' }); const yay = (r, y0, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI; return [Math.cos(a) * r, y0 + Math.sin(a) * 2.1 * (r / w)]; });
      /* yan duvarlar, arka duvar, beşik çatı */
      for (const s of [-1, 1]) { K.kutu(0.18, 5.3, d, s * (w - 0.09), 2.65, 0, 'boyaSac', YS); K.kutu(0.5, 0.9, d + 0.1, s * (w + 0.06), 0.45, 0, 'beton', BT, { daralt: 0.1 }); for (let i = 0; i <= 5; i++) K.kutu(0.24, 5.3, 0.2, s * (w + 0.05), 2.65, -on + 0.2 + i * (d - 0.4) / 5, 'saten', YK); }
      const D1 = yay(w + 0.16, 5.25), D2 = yay(w - 0.02, 5.25).reverse(); K.profil([...D1, ...D2], d + 0.5, 0, 0, 0, 'boyaSac', 0x6b7159); for (let i = 0; i <= 6; i++) K.profil([...yay(w + 0.24, 5.25), ...yay(w + 0.1, 5.25).reverse()], 0.14, 0, 0, -on + i * d / 6, 'saten', YK); K.profil([[w, 0], ...yay(w, 5.25), [-w, 0]], 0.18, 0, 0, -on + 0.09, 'boyaSac', YS);
      /* ön yüz: kapı boşluğu delik */ K.profil([[w, 0], ...yay(w, 5.25), [-w, 0]], 0.3, 0, 0, on - 0.15, 'siva', 0xb7b19d, { delikler: [[[-kg / 2, 0.001], [-kg / 2, kh], [kg / 2, kh], [kg / 2, 0.001]]] });
      for (const s of [-1, 1]) { K.kutu(0.26, kh + 0.2, 0.44, s * (kg / 2 + 0.12), (kh + 0.2) / 2, on - 0.12, 'metal', 0x3b3f3a); for (let i = 0; i < 6; i++) K.kutu(0.27, 0.34, 0.45, s * (kg / 2 + 0.12), 0.35 + i * 0.68, on - 0.118, 'saten', 0xd9b23a); K.silindir(0.14, 0.16, 1.0, s * (kg / 2 + 0.7), 0.55, on + 0.7, 'saten', 0xd9b23a, { s: 14 }); K.silindir(0.145, 0.145, 0.16, s * (kg / 2 + 0.7), 0.8, on + 0.7, 'saten', 0x1b1d1c, { s: 14 }); b.carp(s * (kg / 2 + 0.7), 0.5, on + 0.7, 0.34, 1.1, 0.34); }
      K.kutu(kg + 0.8, 0.3, 0.44, 0, kh + 0.13, on - 0.12, 'metal', 0x3b3f3a); b.tabela(K, 0, kh + 1.05, on + 0.03, 4.6, 0.82, 'ARAÇ DEPOSU', { zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#c9b86a', lamba: false });
      /* personel kapısı, pencere, havalandırma, dolap, su oluğu */ K.kutu(0.62, 0.8, 0.2, -3.95, 1.45, on + 0.08, 'saten', 0xb3261c); K.kutu(0.5, 0.66, 0.02, -3.95, 1.45, on + 0.19, 'parlak', 0x5a6a70); K.kutu(0.66, 0.16, 0.02, -3.95, 1.98, on + 0.02, 'saten', 0xe6e3d6); K.kutu(0.7, 1.0, 0.24, 3.9, 1.5, on + 0.12, 'saten', 0x6d736f); K.kutu(0.3, 0.12, 0.02, 3.9, 1.75, on + 0.25, 'isik', 0x7fd39a); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { K.kutu(0.05, 0.9, 1.7, s * (w + 0.03), 3.9, -4.6 + i * 4.4, 'parlak', 0x3a5058); K.kutu(0.07, 0.05, 1.8, s * (w + 0.05), 3.42, -4.6 + i * 4.4, 'saten', YK); } for (let i = 0; i < 3; i++) { K.silindir(0.4, 0.44, 0.5, 0, 7.5, -4.6 + i * 4.6, 'metal', 0x8f948d, { s: 18 }); K.torna([[0.001, 0.24], [0.62, 0.02], [0.6, 0]], 0, 7.82, -4.6 + i * 4.6, 'metal', 0x7d827b, { s: 18 }); }
      this._depoIci(b, K, w, on, d);
      b.carp(-w + 0.1, 2.6, 0, 0.5, 5.4, d); b.carp(w - 0.1, 2.6, 0, 0.5, 5.4, d); b.carp(0, 2.6, -on + 0.1, g, 5.4, 0.4); for (const s of [-1, 1]) b.carp(s * (kg / 2 + (w - kg / 2) / 2), 2.6, on - 0.15, w - kg / 2, 5.4, 0.5); b.carp(0, 6, on - 0.15, g, 2.3, 0.5); this._depoOn = b.dunya(0, 0, on); this.siperler.push({ konum: b.dunya(-3.6, 0, on + 1), yuksek: 2 });
    }, { aci: PI / 2, y: Y, ad: 'depo' });
    /* hareketli kapı: altı yatay kanat; ışık almayan perde; ikaz lambası */
    const grup = new THREE.Group(); grup.position.set(X + on - 0.34, Y + 0.06, Z); grup.rotation.y = PI / 2; grup.name = 'depo-kapi'; const n = 6, h = kh / n, G = new THREE.Group(), K = new Kurucu(KATMAN); K.kutu(kg, h - 0.012, 0.055, 0, 0, 0, 'boyaSac', 0x7a7f72); K.kutu(kg, 0.03, 0.075, 0, h / 2 - 0.03, 0, 'metal', 0x55594f); K.kutu(kg, 0.03, 0.075, 0, -h / 2 + 0.03, 0, 'metal', 0x55594f); for (let i = 0; i < 5; i++) K.kutu(0.06, h - 0.02, 0.07, -kg / 2 + 0.1 + i * (kg - 0.2) / 4, 0, 0, 'metal', 0x55594f); K.bitir(G, yapiMalzemeleri(), { ad: 'depo-kanat', golge: false });
    const ag = G.children[0], kapi = new THREE.InstancedMesh(ag.geometry, ag.material, n); kapi.receiveShadow = true; kapi.frustumCulled = false; kapi.name = 'depo-kapi'; grup.add(kapi); this.nesne.add(grup);
    const lamba = new THREE.Group(); { const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.7, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffa52a, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.rotation.z = PI / 2; m.position.x = 0.85; const t = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffc04a, toneMapped: false })); lamba.add(m, t); lamba.traverse((q) => { q.raycast = () => {}; }); } lamba.position.set(X + on + 0.25, Y + kh + 0.55, Z + kg / 2 + 0.5); lamba.visible = false; this.nesne.add(lamba);
    /* engel kanatla birlikte yukarı kalkar (Garaj._kapiYaz): açık kapıdan yaya da araç da geçer */
    const kutu = { min: new THREE.Vector3(X + on - 0.6, Y, Z - kg / 2), max: new THREE.Vector3(X + on - 0.1, Y + kh, Z + kg / 2), pasif: false }; this.carpisanlar.push(kutu); this.icZeminler.push(zeminKaydi(X, Z, PI / 2, g / 2 - 0.2, d / 2, Y + 0.07, Y + 6.8, {}));
    this.garaj = { kapi, kutu, derin: d, yari: g / 2, kapiH: kh, lamba, y: Y, yer: new THREE.Vector3(X + on, Y + 1.5, Z), agiz: X + on, ic: new THREE.Vector3(X + on - 3.6 - 5.8, Y, Z), serit: Z };
  }
  /** Tamirhane: orta şerit araçlara boş, donanım iki duvar boyunca. */
  _depoIci(b, K, w, on, d) {
    const y = 0.07, X1 = -w + 0.18, X2 = w - 0.18, sar = 0xd9b23a, cr = (x, z, g, h, dd) => b.carp(x, y + h / 2, z, g, h, dd, { esya: true });
    /* zemin: şerit çizgileri, yağ lekesi, ızgara */ for (const s of [-1, 1]) K.kutu(0.12, 0.006, d - 1.6, s * 2.45, y + 0.004, -0.3, 'saten', sar); for (const [x, z, r] of [[0.3, 1.2, 0.5], [-0.7, -2.6, 0.7]]) K.silindir(r, r, 0.004, x, y + 0.004, z, 'saten', 0x5d5a50, { s: 18 }); K.kutu(0.5, 0.008, 3.4, 0, y + 0.005, -5, 'metal', 0x4a4d49);
    /* iç duvar: alt kuşak ve kirişler */ for (const s of [-1, 1]) { K.kutu(0.03, 1.2, d - 0.4, s * (w - 0.2), 0.66, 0, 'saten', 0x7f8c6c); for (let i = 0; i <= 4; i++) K.kutu(0.16, 5.2, 0.16, s * (w - 0.27), 2.6, -on + 0.5 + i * (d - 1.2) / 4, 'metal', 0x565d4a); }
    for (let i = 0; i <= 3; i++) K.kutu(w * 2 - 0.5, 0.16, 0.14, 0, 5.22, -on + 1.6 + i * 4.1, 'metal', 0x565d4a);
    /* lambalar */ for (const z of [-4.6, 0.2, 5]) { K.kutu(1.9, 0.08, 0.34, 0, 5.04, z, 'saten', 0x59634a); K.kutu(1.7, 0.03, 0.22, 0, 4.99, z, 'isik', 0xfff0cf); } b.isik(0, 4.5, 3.4, { guc: 75, menzil: 16, renk: 0xffe6c0 }); b.isik(0, 4.5, -4, { guc: 75, menzil: 16, renk: 0xffe6c0 });
    /* sol: tezgâh, mengene, takım panosu */ K.kutu(0.75, 0.08, 4.2, X1 + 0.42, 0.94, -3.6, 'tahta', 0x8a6a42); for (const z of [-5.5, -3.6, -1.7]) K.kutu(0.66, 0.84, 0.08, X1 + 0.4, 0.49, z, 'metal', 0x4b5247); K.kutu(0.6, 0.04, 3.9, X1 + 0.4, 0.32, -3.6, 'metal', 0x5d6457); cr(X1 + 0.4, -3.6, 0.8, 0.95, 4.2);
    K.kutu(0.2, 0.16, 0.3, X1 + 0.6, 1.06, -2.0, 'metal', 0x2f5a78); K.kutu(0.05, 1.1, 3.2, X1 + 0.07, 1.75, -3.6, 'saten', 0x3f4a52); for (let i = 0; i < 9; i++) K.kutu(0.03, 0.3 + (i % 3) * 0.12, 0.05, X1 + 0.12, 1.8, -5 + i * 0.34, 'metal', i % 4 ? 0xb9bcb6 : 0xb3261c, { rx: (i % 2) * 0.12 }); for (let i = 0; i < 4; i++) K.kutu(0.3, 0.2, 0.26, X1 + 0.4, 0.44, -4.9 + i * 0.8, 'saten', [0xb3261c, 0x4f5a44, 0x6a6440, 0x3f4a52][i]);
    /* sol ön: takım arabası, variller */ K.kutu(0.6, 0.95, 0.9, X1 + 0.42, 0.6, 0.4, 'saten', 0xb3261c); for (let i = 0; i < 4; i++) K.kutu(0.02, 0.03, 0.7, X1 + 0.73, 0.3 + i * 0.22, 0.4, 'metal', 0xcfd3d0); cr(X1 + 0.42, 0.4, 0.62, 1.1, 0.92); for (const [z, r] of [[1.7, 0x59633f], [2.4, 0x59633f], [3.1, 0x8a4a2a]]) E.varil(b, X1 + 0.42, z, { K, y, renk: r });
    /* sağ: yedek füze, beşiğinde */ for (const z of [-5.6, -3.6, -1.6]) { K.kutu(0.9, 0.1, 0.16, X2 - 0.6, 0.35, z, 'metal', 0x4b5247); for (const s of [-1, 1]) K.kutu(0.08, 0.5, 0.14, X2 - 0.6 + s * 0.36, 0.42, z, 'metal', 0x4b5247); } K.silindir(0.27, 0.27, 5.2, X2 - 0.6, 0.68, -3.8, 'saten', 0xd6d3c6, { rx: PI / 2, s: 22 }); K.torna([[0.27, 0], [0.24, 0.35], [0.13, 0.8], [0.001, 1.05]], X2 - 0.6, 0.68, -1.2, 'saten', 0xb3261c, { rx: PI / 2, s: 22 }); K.silindir(0.275, 0.275, 0.12, X2 - 0.6, 0.68, -2.6, 'saten', sar, { rx: PI / 2, s: 22 }); for (let i = 0; i < 4; i++) { K.it(X2 - 0.6, 0.68, -6.1, 0, 0, i * PI / 2 + PI / 4); K.kutu(0.03, 0.34, 0.5, 0, 0.4, 0, 'saten', 0x59633f); K.cek(); } cr(X2 - 0.6, -3.5, 0.95, 1.2, 6);
    /* sağ ön: lastikler, sandıklar */ for (let i = 0; i < 4; i++) K.simit(0.4, 0.16, X2 - 0.62, y + 0.16 + i * 0.31, 1.2, 'saten', 0x1d1e1f, { rx: PI / 2, s: 22, k: 10 }); cr(X2 - 0.62, 1.2, 1.1, 1.3, 1.1); for (const [z, k] of [[2.8, 3], [4.1, 2]]) E.cephaneSandigi(b, X2 - 0.45, z, -PI / 2, { K, y, kat: k });
  }
  guncelle() {}
  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { const m = e.konum.distanceToSquared(k); if (m < e.yaricap ** 2 && m < u && Math.abs(e.konum.y - k.y) < 2.2) { u = m; en = e; } } return en; }
}

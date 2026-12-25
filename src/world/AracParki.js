/* ============================================================
   AracParki.js — BİZİM ARAÇ PARKI

   Köyün güneyinde, kışlaya giden yolun batısında betonlu saha:
   iki sundurma, yakıt pompası, tamir atölyesi, yükleme rampası.
   Tank, tır, kamyon ve cipler burada durur; yok edilen aracın
   yerine depodan yenisi buraya gelir.
   ============================================================ */
import * as THREE from 'three';
import { donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { yolSerit, projektor } from './Cevre.js';

const PI = Math.PI;
export const ARAC_PARKI = { x: -38, z: 82, g: 46, d: 21 };
/** Park yerleri: burun kuzeye (cepheye) bakar. */
export const PARK_YERLERI = [
  { tip: 'kalkan', x: -57, z: 84 }, { tip: 'kalkan', x: -51.6, z: 84 }, { tip: 'tir', x: -45.6, z: 76.5 }, { tip: 'kamyon', x: -39.4, z: 84.5 }, { tip: 'kamyon', x: -35, z: 84.5 }, { tip: 'cip', x: -30.8, z: 85.5 }, { tip: 'cip', x: -27.6, z: 85.5 }, { tip: 'araba', x: -21.6, z: 84.8 }
].map((y) => ({ yaw: PI, ...y }));

/** Saha ve yanındaki kışla kamyonlarının yeri: hiçbir yapı kurulmadan önce düzlenir (bkz. World.js). */
export const PARK_DUZLUK = [{ x: ARAC_PARKI.x, z: ARAC_PARKI.z, yarimG: ARAC_PARKI.g / 2 + 1, yarimD: ARAC_PARKI.d / 2 + 1, gecis: 9, y: -1.55 }, { x: -16.4, z: 104, yarimG: 8, yarimD: 5, gecis: 5.5, y: 0.35 }];

export class AracParki {
  constructor(arazi) {
    const { x: X, z: Z, g, d } = ARAC_PARKI; this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'arac-parki'; this.carpisanlar = []; this.siperler = []; this.icZeminler = []; this.etkilesimler = []; this.yolAlanlari = []; this.kapilar = []; this.yetkiliYerleri = [];
    arazi.duzleToplu(PARK_DUZLUK); const Y = this.y = PARK_DUZLUK[0].y; this.merkez = new THREE.Vector3(X, Y, Z);
    for (let i = -1; i <= 1; i++) donatim(this, X + i * g / 3, Z, (b, K) => { K.kutu(g / 3 + 0.02, 0.5, d, 0, -0.19, 0, 'beton', 0x9b978a, { atla: 'alt' }); }, { y: Y, ad: 'park' });
    donatim(this, X, Z, (b, K) => {
      const sar = 0xd9b23a, cz = (x, z, u) => K.kutu(0.13, 0.006, u, x - X, 0.064, z - Z, 'saten', sar); for (const x of [-59.6, -54.3, -49, -42.2, -37.2, -33, -29.2, -26, -19]) cz(x, 85.5, 9); K.kutu(40.6, 0.006, 0.13, -39.3 - X, 0.064, 90 - Z, 'saten', sar);
      for (let i = 0; i < 14; i++) K.kutu(0.5, 0.18, 0.16, -g / 2 + 2 + i * 3.2, 0.13, d / 2 - 0.5, 'beton', i % 2 ? 0xd9b23a : 0x2a2b28);
      this.icZeminler.push(zeminKaydi(X, Z, 0, g / 2, d / 2, Y + 0.06, Y + 5, { acik: true }));
    }, { y: Y, ad: 'park-cizgi' });
    /* sundurma: tankların üstü */
    donatim(this, -54.3, 88, (b, K) => { for (const x of [-5.9, 0, 5.9]) { K.cubuk([x, 0, 3], [x, 4.6, 3], 0.1, 'metal', 0x4b504a); K.cubuk([x, 4.55, 3], [x, 4.1, -4.6], 0.07, 'metal', 0x4b504a); K.cubuk([x, 2.9, 3], [x, 4.4, 0.4], 0.05, 'metal', 0x4b504a); b.carp(x, 2, 3, 0.25, 4, 0.25); } K.kutu(12.6, 0.1, 8.2, 0, 4.45, -0.8, 'boyaSac', 0x59633f, { rx: -0.06 }); K.kutu(12.4, 4.3, 0.1, 0, 2.2, 3.1, 'boyaSac', 0x4c5341); b.isik(0, 4.0, 0, { guc: 14, menzil: 13, dis: true, renk: 0xffe2b0 }); K.kutu(1.4, 0.06, 0.2, 0, 4.18, 0, 'isik', 0xfff0cf); }, { y: Y, ad: 'sundurma' });
    /* yakıt pompası ve tank */
    donatim(this, -17.6, 77, (b, K) => { K.kutu(3.2, 0.2, 5.4, 0, 0.12, 0, 'beton', 0xa9a597); K.silindir(0.95, 0.95, 3.4, 0.35, 1.5, 0.4, 'saten', 0x59633f, { rx: PI / 2, s: 22 }); for (const z of [-0.7, 1.5]) K.kutu(1.5, 0.7, 0.24, 0.35, 0.5, z, 'beton', 0x8f8b7f); K.kutu(0.6, 1.35, 0.5, -0.6, 0.85, -1.9, 'saten', 0xb5342b); K.kutu(0.44, 0.34, 0.02, -0.6, 1.2, -2.16, 'parlak', 0xe8e4d2); K.boru([[-0.86, 1.1, -1.9], [-1.15, 0.7, -1.9], [-1.1, 0.35, -2.2], [-0.92, 0.9, -2.2]], 0.025, 'duz', 0x1b1d1c); for (const s of [-1, 1]) { K.it(0.35 + s * 0.97, 1.5, 0.4, s * PI / 2); b.tabela(K, 0, 0, 0, 1.9, 0.5, 'YAKIT', { zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#c9b86a', lamba: false }); K.cek(); } b.carp(0.2, 1, 0, 2.6, 2.2, 5); this.siperler.push({ konum: b.dunya(-2.2, 0, 0), yuksek: 1.6 }); }, { y: Y, ad: 'pompa' });
    /* tamir takımı: lastik yığını, varil, kasa, kriko */
    donatim(this, -24.4, 90.2, (b, K) => { for (let i = 0; i < 5; i++) K.simit(0.42, 0.16, -1.6, 0.24 + i * 0.3, 0, 'duz', 0x1b1d1c, { rx: PI / 2, s: 18 }); for (let i = 0; i < 3; i++) { K.silindir(0.3, 0.3, 0.88, 0.1 + i * 0.68, 0.5, 0, 'boyaSac', [0x3f5a4a, 0x7a3a2a, 0x3f5a4a][i], { s: 16 }); for (const y of [0.3, 0.7]) K.simit(0.305, 0.012, 0.1 + i * 0.68, y, 0, 'metal', 0x4b504a, { rx: PI / 2, s: 16, k: 4 }); } b.carp(0, 0.6, 0, 4.2, 1.3, 1); }, { y: Y, ad: 'takim' });
    donatim(this, -16.2, 86.5, (b, K) => { for (const s of [-1, 1]) K.cubuk([s * 1.7, -0.2, 0], [s * 1.7, 3.0, 0], 0.07, 'metal', 0x4b504a); for (const r of [0, PI]) { K.it(0, 2.55, 0, r); b.tabela(K, 0, 0, 0.05, 3.8, 0.8, 'ARAÇ PARKI', { zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#c9b86a', lamba: false }); K.cek(); } b.carp(0, 1.2, 0, 3.5, 2.6, 0.16, { mermiGecer: true }); }, { aci: -PI / 2, y: Y, ad: 'levha' });
    projektor(this, -61.4, 73, 8, 0.7); yolSerit(this, [[-16, 77.5], [-9, 78], [-3.5, 79.5]], 5.4, { renk: 0x7c7a72, cizgi: false });
    donatimBitir(this, { ad: 'park-donatim', gorus: 60 });
  }
  guncelle() {}
  etkilesimBul() { return null; }
}

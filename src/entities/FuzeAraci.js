/* ============================================================
   FuzeAraci.js — SÜRÜLEN FÜZE ARAÇLARI

     GÖKPERDE : hava savunma. Kurulunca gelen füzeyi, uçağı ve
                helikopteri kendisi vurur; başında durmak gerekmez.
     YILDIRAN : tek ağır balistik füze. Bütün haritaya yetişir.
     SAĞANAK  : on iki roket. Menzili kısadır, hedefe yaklaştırılır.

   Sür, düz bir yere bırak, `R` ile kur: ayaklar yere basar, kol
   kalkar. Kuruluyken araç yürümez. `H` hedef ekranını açar; kurulu
   araçlar telsizden de ateşlenir. Yedek yük bitince araç parkında
   ya da füze üssünde yenilenir.

   Adlar, ölçüler ve parçalar oyun içindir; gerçek bir sistemin
   tarifi değildir.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';
import { KOKPITLER } from './Kokpit.js';
import { FUZELER, RAMPALAR, rampaGrubu, fuzeGrubu } from './FuzeModel.js';
import { FUZE_USSU } from '../world/FuzeUssu.js';
import { TEKER } from '../world/Araclar.js';
import { pahli, camurluk } from '../world/Kaporta.js';
import { sandik, bidon, hortum, civataSira, civata, panel, menfez, buat, yuzey } from '../world/Greeble.js';
import { atlasCiz } from '../world/YapiMalzeme.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KA = 0x1b1d1c, yum = (u) => u * u * (3 - 2 * u), ara = (u, a, b) => yum(kistir((u - a) / (b - a), 0, 1));

/* ---------------- şasi ---------------- */
function sasi(K, R, teker, { on, arka, dingil, sahan }) {
  const u = on - arka, m = (on + arka) / 2, P = { renk: R.a, kenar: R.k }, D = dingil.filter((z) => z < sahan), ob = Math.max(...D) + 0.78, oz = (sahan + ob) / 2, ou = sahan - ob;
  /* C kesitli iki kiriş: başlıklar, hafifletme delikleri, perçin; ara kirişler köşebentli */
  for (const s of [-1, 1]) { K.kutu(0.05, 0.30, u, s * 0.42, 0.98, m, 'metal', R.d); for (const q of [-1, 1]) K.kutu(0.13, 0.022, u, s * 0.40, 0.98 + q * 0.142, m, 'metal', R.d); for (let z = arka + 0.35; z < on - 0.3; z += 0.62) K.torna([[0.045, 0], [0.06, 0.004], [0.06, 0.012], [0.045, 0.012]], s * 0.447, 0.98, z, 'metal', 0x2a2c28, { rz: s * -PI / 2, s: 14 }); for (let z = arka + 0.1; z < on; z += 0.31) K.kure(0.011, s * 0.45, 1.09, z, 'metal', 0x6d716a, { s: 6 }); }
  for (let z = arka + 0.6; z < on; z += 1.1) { K.kutu(0.8, 0.16, 0.05, 0, 0.98, z, 'metal', R.d); for (const s of [-1, 1]) K.kutu(0.12, 0.20, 0.12, s * 0.34, 0.98, z + 0.05, 'metal', R.d, { dip: 0.8 }); }
  /* tahrik mili, askı kolları, makas, amortisör, fren kamçısı */ K.cubuk([0, 0.74, D[D.length - 1]], [0, 0.80, on - 0.9], 0.052, 'metal', 0x55594f, { s: 12 });
  for (const z of dingil) {
    K.cubuk([-1.05, 0.62, z], [1.05, 0.62, z], 0.085, 'metal', R.d, { s: 14 }); K.torna([[0.001, 0.20], [0.12, 0.17], [0.21, 0.06], [0.22, -0.06], [0.12, -0.17], [0.001, -0.2]].reverse(), 0, 0.62, z, 'metal', R.d, { rx: PI / 2, s: 22 }); K.silindir(0.075, 0.09, 0.16, 0, 0.68, z + 0.2, 'metal', 0x4a4d45, { rx: PI / 2, s: 14 });
    for (const s of [-1, 1]) { teker(K, s * 1.08, 0.62, z, 0.62, 0.38, R.a, true); for (let i = 0; i < 5; i++) K.kutu(0.09, 0.018, 1.06 - i * 0.19, s * 0.62, 0.73 + i * 0.02, z, 'metal', 0x24262a); for (const q of [-1, 1]) K.kutu(0.12, 0.13, 0.035, s * 0.62, 0.74, z + q * 0.06, 'metal', 0x6d716a); K.cubuk([s * 0.62, 0.62, z + 0.16], [s * 0.52, 1.14, z + 0.3], 0.036, 'metal', 0xa8281c, { s: 10 }); K.cubuk([s * 0.58, 0.9, z + 0.22], [s * 0.52, 1.14, z + 0.3], 0.026, 'metal', 0xc9ccc6, { s: 10 }); K.torna([[0.07, 0], [0.095, 0.02], [0.095, 0.13], [0.07, 0.15]], s * 0.72, 0.80, z - 0.16, 'metal', 0x3a3d3a, { rz: PI / 2 * s, s: 16 }); K.boru([[s * 0.76, 0.84, z - 0.16], [s * 0.6, 1.0, z - 0.2], [s * 0.47, 1.06, z - 0.05]], 0.011, 'duz', KA, { s: 6 }); }
  }
  /* boylu boyunca hava ve hidrolik hatları */ for (const [x, y, r, c] of [[0.33, 1.10, 0.013, 0x8a1f18], [0.30, 1.07, 0.013, 0x23407a], [-0.32, 1.09, 0.018, 0x5a5d58], [-0.28, 1.05, 0.010, KA]]) K.cubuk([x, y, arka + 0.2], [x, y, on - 0.4], r, 'metal', c, { s: 7 });
  /* sahanlık: baklava dişli sac, bağlama halkaları, kenar kirişi */
  K.kutu(2.5, 0.07, sahan - arka, 0, 1.33, (sahan + arka) / 2, 'saten', R.k); for (let z = arka + 0.14, i = 0; z < sahan - 0.05; z += 0.17, i++) for (let q = 0; q < 9; q++) K.kutu(0.085, 0.008, 0.014, -1.08 + q * 0.27 + (i % 2) * 0.13, 1.368, z, 'metal', 0x6d745a, { ry: (q + i) % 2 ? 0.7 : -0.7 });
  for (const s of [-1, 1]) {
    pahli(K, 0.055, 0.16, sahan - arka, s * 1.252, 1.32, (sahan + arka) / 2, 'saten', R.a, { pah: 0.012 }); for (let z = arka + 0.3; z < sahan; z += 0.72) { K.simit(0.032, 0.008, s * 1.284, 1.30, z, 'metal', 0x8d928d, { ry: PI / 2, s: 14, k: 6 }); K.kutu(0.012, 0.06, 0.09, s * 1.281, 1.33, z, 'metal', R.d); } for (let z = arka + 0.5; z < sahan; z += 1.3) K.kutu(0.008, 0.04, 0.10, s * 1.283, 1.36, z, 'parlak', 0xd9842a);
    for (const z of D) camurluk(K, s * 1.05, 0.62, z, 0.74, 0.42, R.k, { a0: 0.35, a1: 2.79, n: 9 }); for (const z of D) { K.kutu(0.40, 0.34, 0.014, s * 1.05, 0.66, z - 0.80, 'duz', KA); K.kutu(0.32, 0.03, 0.02, s * 1.05, 0.80, z - 0.80, 'metal', 0x8d928d); }
    if (ou > 0.8) { const n = Math.max(1, Math.round((ou - 0.2) / 0.95)), w = (ou - 0.2) / n; for (let i = 0; i < n; i++) { const z = ob + 0.1 + (i + 0.5) * w; if (s > 0 && i === 0) { /* yakıt deposu */ K.torna([[0.02, 0], [0.24, 0.01], [0.27, 0.04], [0.27, w - 0.14], [0.24, w - 0.11], [0.02, w - 0.1]], s * 0.94, 0.94, z - w / 2 + 0.05, 'metal', 0x7d827c, { rx: PI / 2, s: 28 }); for (const q of [-0.28, 0.28]) K.simit(0.276, 0.016, s * 0.94, 0.94, z + q * w, 'metal', R.d, { s: 28, k: 6 }); K.silindir(0.055, 0.055, 0.07, s * 1.06, 1.18, z, 'metal', KA, { s: 16 }); K.cubuk([s * 1.06, 1.22, z], [s * 0.9, 1.22, z], 0.005, 'metal', 0xb8bcb5, { s: 4 }); } else sandik(K, s * 0.99, 0.95, z, w - 0.08, 0.52, 0.50, { ...P, ry: s * PI / 2 }); } K.kutu(0.06, 0.04, ou - 0.1, s * 1.2, 0.62, oz, 'metal', R.d); for (const q of [-0.35, 0.35]) K.cubuk([s * 1.2, 0.62, oz + q * ou], [s * 0.5, 0.9, oz + q * ou], 0.02, 'metal', R.d, { s: 6 }); }
    /* arka lamba kümesi: ızgara korumalı */ pahli(K, 0.40, 0.17, 0.09, s * 0.98, 1.14, arka - 0.04, 'saten', R.k, { pah: 0.02 }); for (const [x, c] of [[-0.12, 0xff3a2a], [0, 0xffa030], [0.12, 0xf0ece0]]) { K.torna([[0.001, 0.016], [0.035, 0.012], [0.048, 0]], s * 0.98 + x, 1.14, arka - 0.085, 'isik', c, { rx: -PI / 2, s: 18 }); K.simit(0.05, 0.006, s * 0.98 + x, 1.14, arka - 0.087, 'metal', KA, { s: 18, k: 5 }); } for (const y of [1.09, 1.19]) K.cubuk([s * 0.98 - 0.19, y, arka - 0.115], [s * 0.98 + 0.19, y, arka - 0.115], 0.005, 'metal', R.d, { s: 5 }); K.kutu(0.38, 0.34, 0.02, s * 0.98, 0.84, arka - 0.03, 'duz', KA); K.kutu(0.3, 0.05, 0.01, s * 0.98, 0.75, arka - 0.042, 'saten', 0xd9d6cb);
  }
  /* arka tampon: çekme kancası, zincir, hava ağızları, uyarı şeridi */ pahli(K, 2.5, 0.18, 0.14, 0, 0.95, arka - 0.02, 'metal', R.d, { pah: 0.02 }); K.torna([[0.10, 0], [0.12, 0.03], [0.08, 0.09]], 0, 0.95, arka - 0.09, 'metal', 0x4a4d45, { rx: -PI / 2, s: 18 }); K.simit(0.075, 0.024, 0, 0.95, arka - 0.24, 'metal', 0x55594f, { ry: PI / 2, s: 20, k: 8, yay: PI * 1.7, rz: 0.4 }); for (const x of [-0.42, -0.30, 0.32]) { K.silindir(0.028, 0.034, 0.06, x, 0.97, arka - 0.11, 'metal', x === -0.42 ? 0x8a1f18 : x === -0.3 ? 0x23407a : KA, { rx: PI / 2, s: 14 }); K.simit(0.034, 0.005, x, 0.97, arka - 0.13, 'metal', 0x8d928d, { s: 14, k: 5 }); } for (const s of [-1, 1]) K.simit(0.06, 0.016, s * 0.72, 0.88, arka - 0.10, 'metal', 0x8d928d, { s: 18, k: 7, ry: PI / 2 });
  for (let i = 0; i < 13; i++) K.kutu(0.16, 0.085, 0.012, -1.08 + i * 0.18, 1.32, arka - 0.004, 'saten', i % 2 ? 0xe6e3d6 : 0xb3261c, { rz: 0 });
  /* kabin arkası: yedek teker, bidonlar, merdiven, susturuculu egzoz, hava süzgeci, akü */
  { const L = TEKER.liste; TEKER.liste = null; K.it(-0.62, 1.98, sahan + 0.30, PI / 2); teker(K, 0, 0, 0, 0.58, 0.34, R.a, true); K.cek(); TEKER.liste = L; K.cubuk([-0.62, 1.36, sahan + 0.1], [-0.62, 2.62, sahan + 0.1], 0.035, 'metal', R.d); K.cubuk([-1.12, 1.98, sahan + 0.1], [-0.1, 1.98, sahan + 0.1], 0.03, 'metal', R.d); }
  for (let i = 0; i < 2; i++) bidon(K, 0.28 + i * 0.36, 1.38, sahan - 0.05, { renk: i ? 0x6a5a34 : R.a }); K.kutu(0.78, 0.05, 0.2, 0.46, 1.40, sahan - 0.05, 'metal', R.d);
  for (const x of [-1.36, -1.02]) K.cubuk([x, 0.42, sahan - 0.14], [x, 1.36, sahan - 0.14], 0.016, 'metal', R.d, { s: 8 }); for (let i = 0; i < 4; i++) K.cubuk([-1.36, 0.46 + i * 0.27, sahan - 0.14], [-1.02, 0.46 + i * 0.27, sahan - 0.14], 0.014, 'metal', 0x6d716a, { s: 8 });
  K.torna([[0.06, 0], [0.06, 0.42], [0.105, 0.47], [0.105, 1.45], [0.06, 1.5], [0.055, 2.05]], 1.10, 1.06, sahan + 0.24, 'metal', 0x4a4d49, { s: 20 }); K.torna([[0.118, 0], [0.122, 0.02], [0.122, 0.86], [0.118, 0.88]], 1.10, 1.60, sahan + 0.24, 'metal', 0x2a2c2a, { s: 20 }); for (let i = 0; i < 12; i++) for (let q = 0; q < 6; q++) K.kutu(0.016, 0.055, 0.006, 1.10 + Math.sin(q * 1.05) * 0.123, 1.68 + i * 0.066, sahan + 0.24 + Math.cos(q * 1.05) * 0.123, 'duz', 0x0b0c0b, { ry: q * 1.05 }); K.boru([[1.10, 3.08, sahan + 0.24], [1.10, 3.17, sahan + 0.23], [1.10, 3.24, sahan + 0.13]], 0.058, 'metal', 0x4a4d49, { s: 12 });
}
/** Dört denge ayağının duran kutuları; uzayan ayaklar ayrı gruptur. */
const AYAK = (on, arka) => [[-1, on], [1, on], [-1, arka], [1, arka]];
const kutular = (K, R, on, arka) => { for (const [s, z] of AYAK(on, arka)) { for (const q of [-1, 1]) { civataSira(K, s * 1.36 - 0.08, 1.26, s * 1.36 + 0.08, 1.26, z + q * 0.121, 2, 0.009); K.cubuk([s * 0.95, 1.16, z + q * 0.09], [s * 1.25, 1.24, z + q * 0.09], 0.016, 'metal', 0xc9ccc6, { s: 8 }); } hortum(K, [s * 0.86, 1.24, z], [s * 1.36, 1.36, z], { n: 2, sark: 0.05, r: 0.011 }); K.torna([[0.13, 0], [0.13, 0.05], [0.09, 0.08], [0.09, 0.14], [0.001, 0.15]], s * 1.36, 1.33, z, 'metal', R.d, { s: 18 }); K.kutu(0.5, 0.22, 0.26, s * 1.12, 1.12, z, 'saten', R.k); K.kutu(0.24, 0.5, 0.24, s * 1.36, 1.08, z, 'saten', R.a); K.kutu(0.05, 0.3, 0.05, s * 1.49, 1.1, z, 'metal', 0xb8bcb5); } };

const ORTAK = { tur: 'teker', g: 2.7, geri: 4.5, don: 0.5, tirman: 0.5, kap: 2, zirh: 0.3, ses: 0.62, kapali: true, arka: null };
export const FUZE_ARACLARI = {
  gokperde: { ...ORTAK, ad: 'GÖKPERDE', volkAd: 'GÖKPERDE', d: 10.6, h: 3.4, can: 640, hiz: 16, ivme: 2.6, ding: 5.8, goz: KOKPITLER.gokperde.E, yari: 1.4, daire: [-3.9, -1.3, 1.3, 3.9], kamera: [15.5, 6], surucu: [0.6, 1.72, 3.6], yolcu: [-0.6, 1.72, 3.6], kabinZ: 1.9,
    fuze: { k: 'gokboru', adet: 4, yedek: 8, kur: 6, dolum: 9, menzil: 670, ara: 0.9, tanim: 'Kurulduğu yerde 670 metre çevresine gelen füzeyi ve uçağı kendi vurur.' },
    sasi: (K, R, t) => { sasi(K, R, t, { on: 5.0, arka: -5.2, dingil: [4.35, 2.95, -2.5, -3.95], sahan: 2.25 }); kutular(K, R, 1.6, -4.8); guc(K, R, 0, 1.83, 1.62, 0.95, 0.92, 0.72); K.cubuk([0, 2.2, 1.75], [0, 2.5, 1.75], 0.12, 'metal', R.d, { s: 14 }); } },
  yildiran: { ...ORTAK, ad: 'YILDIRAN', volkAd: 'YILDIRAN', d: 10.6, h: 3.3, can: 600, hiz: 15, ivme: 2.4, ding: 5.8, goz: KOKPITLER.yildiran.E, yari: 1.4, daire: [-3.9, -1.3, 1.3, 3.9], kamera: [15.5, 6], surucu: [0.6, 1.72, 3.6], yolcu: [-0.6, 1.72, 3.6], kabinZ: 1.9,
    fuze: { k: 'tulpar', adet: 1, yedek: 3, kur: 8, dolum: 26, menzil: 2300, ara: 0, olcek: 0.6, tanim: 'Tek ağır füze. Nereye kurarsan kur Drenova\'ya yetişir.' },
    sasi: (K, R, t) => { sasi(K, R, t, { on: 5.0, arka: -5.2, dingil: [4.35, 2.95, -2.5, -3.95], sahan: 2.25 }); kutular(K, R, 1.6, -4.8); for (const s of [-1, 1]) K.kutu(0.16, 0.55, 0.5, s * 0.62, 1.62, -4.55, 'saten', R.a); guc(K, R, 0.1, 1.74, 1.62, 1.1, 0.74, 0.7); for (const s of [-1, 1]) { yuzey(K, { x: s * 0.705, y: 1.62, z: -4.55, ry: s * PI / 2, g: 0.46, h: 0.5, tohum: 4 + s, renk: R.a, kenar: R.k }); K.torna([[0.10, 0], [0.10, 0.06], [0.06, 0.09]], s * 0.71, 1.66, -4.5, 'metal', 0x8d928d, { rz: -s * PI / 2, s: 20 }); } } },
  saganak: { ...ORTAK, ad: 'SAĞANAK', volkAd: 'SAĞANAK', d: 8.8, h: 3.3, can: 520, hiz: 19, ivme: 3.2, ding: 4.9, goz: KOKPITLER.saganak.E, yari: 1.38, daire: [-3, 0, 3], kamera: [13.5, 5.2], surucu: [0.6, 1.72, 2.7], yolcu: [-0.6, 1.72, 2.7], kabinZ: 1.0,
    fuze: { k: 'dolu', adet: 12, yedek: 36, kur: 4, dolum: 16, menzil: 620, ara: 0.3, tanim: 'On iki roketi arka arkaya atar, 620 metreye yetişir. Hedefe yaklaştırıp kur.' },
    sasi: (K, R, t) => { sasi(K, R, t, { on: 4.1, arka: -4.3, dingil: [3.45, 2.05, -1.9, -3.3], sahan: 1.35 }); kutular(K, R, 0.75, -3.95); } }
};

/** Jeneratör ve hidrolik güç birimi: kapaklar, menfez, gösterge, hortumlar. */
function guc(K, R, x, y, z, g, h, d) {
  pahli(K, g, h, d, x, y, z, 'saten', R.a, { pah: 0.03 }); menfez(K, x, y + h * 0.1, g * 0.72, h * 0.5, z + d / 2, { renk: R.k }); for (const s of [-1, 1]) { K.it(x + s * g / 2, y, z, s * PI / 2); panel(K, 0, 0.02, d * 0.78, h * 0.7, 0, { renk: R.a, kenar: R.k }); K.cek(); } K.it(x, y, z - d / 2, PI); panel(K, -g * 0.22, 0, g * 0.44, h * 0.72, 0, { renk: R.a, kenar: R.k }); buat(K, g * 0.27, h * 0.14, 0, 0.2, 0.26, R.k); for (let i = 0; i < 3; i++) { K.torna([[0.001, 0.012], [0.03, 0.012], [0.038, 0]], g * 0.17 + i * 0.09, -h * 0.2, 0.012, 'metal', 0xd9d6cb, { rx: PI / 2, s: 16 }); K.simit(0.036, 0.006, g * 0.17 + i * 0.09, -h * 0.2, 0.016, 'metal', KA, { s: 16, k: 5 }); } K.cek();
  K.torna([[0.10, 0], [0.12, 0.03], [0.12, 0.1], [0.07, 0.14], [0.06, 0.22], [0.001, 0.23]], x - g * 0.28, y + h / 2, z, 'metal', R.d, { s: 22 }); K.torna([[0.04, 0], [0.04, 0.16], [0.055, 0.17], [0.055, 0.24]], x + g * 0.3, y + h / 2, z + d * 0.2, 'metal', 0x4a4d49, { s: 16 }); hortum(K, [x - g * 0.3, y - h * 0.3, z - d / 2 - 0.03], [x - g * 0.1, 1.38, z - d / 2 - 0.55], { n: 3, r: 0.016, sark: 0.02 });
}
const KAP = () => atlasCiz('kapyazi', 160, 64, (c, w, h) => { c.fillStyle = '#d9d2b4'; c.fillRect(0, 0, w, h); c.fillStyle = '#b3261c'; c.fillRect(0, 0, 10, h); c.fillStyle = '#23251f'; c.font = '700 21px "Arial Narrow",Arial'; c.fillText('GÖKBÖRÜ', 18, 25); c.font = '600 11px Arial'; c.fillText('SERİ 04-117   3,7 m', 18, 42); c.fillText('AĞIRLIK MERKEZİ ▲', 18, 56); });

/** Kalkan kol, ayaklar, radar. `parca`: AracModel'in ağ kurucusu. */
export function fuzeAraciKur(cik, R, parca) {
  const F = cik.T.fuze, tip = cik.tip, sal = cik.sal, fir = cik.fir = { yuk: [] }, mrl = tip === 'saganak', [zo, za] = mrl ? [0.75, -3.95] : [1.6, -4.8];
  fir.ayak = parca((K) => { for (const [s, z] of AYAK(zo, za)) { K.cubuk([s * 1.36, 1.05, z], [s * 1.36, 0.42, z], 0.075, 'metal', 0xc4c8c1, { s: 12 }); K.silindir(0.26, 0.3, 0.09, s * 1.36, 0.42, z, 'metal', R.d, { s: 18 }); } }, 'arac-kule'); fir.ayak.position.y = 0.42; sal.add(fir.ayak);
  const bos = (ana, x, y, z, rx) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.x = rx; ana.add(o); fir.yuk.push(o); };
  if (mrl) {
    /* kundak: üsteki DOLU rampasının tablası, ters çevrilip kasaya oturur */
    const T = RAMPALAR.dolu; fir.tabla = new THREE.Group(); fir.tabla.position.set(0, 0.05, -1.7); const don = new THREE.Group(); don.rotation.y = PI; fir.kol = new THREE.Group(); fir.kol.position.set(0, T.pivot[1], 0); const c = (f) => parca(f, 'arac-kule');
    don.add(c((K) => { K.it(-T.pivot[0], 0, -T.pivot[2]); T.tabla(K); K.cek(); }), fir.kol); fir.kol.add(c((K) => T.kol(K))); fir.tabla.add(don); sal.add(fir.tabla); for (const [x, y] of T.yuva) bos(fir.kol, x, y, T.ileri, -PI / 2); fir.aci = [T.dinlen, 0.8];
  } else {
    fir.kol = new THREE.Group(); fir.kol.position.set(0, 1.62, -4.5); sal.add(fir.kol); fir.aci = [0, -PI / 2];
    if (tip === 'gokperde') {
      fir.kol.add(parca((K) => {
        for (const [i, [x, y]] of [[-0.46, 0.44], [0.46, 0.44], [-0.46, 1.32], [0.46, 1.32]].entries()) { K.silindir(0.4, 0.4, 5.9, x, y, 2.9, 'saten', i % 3 ? R.a : R.c, { rx: PI / 2, s: 26 }); for (const z of [0.2, 1.5, 2.9, 4.3, 5.6]) K.simit(0.405, 0.022, x, y, z, 'saten', R.k, { s: 26, k: 6 }); K.torna([[0.001, 0.09], [0.3, 0.08], [0.4, 0]], x, y, 5.85, 'saten', 0xc9c4b0, { rx: PI / 2, s: 26 }); K.torna([[0.001, 0.05], [0.34, 0.04], [0.4, 0]], x, y, -0.05, 'metal', R.d, { rx: -PI / 2, s: 24 }); K.kutu(0.05, 0.1, 4.6, x + (x < 0 ? -0.4 : 0.4), y, 2.9, 'saten', R.k); const d = x < 0 ? -1 : 1; pahli(K, 0.13, 0.13, 0.46, x + d * 0.44, y + 0.13, 1.0, 'saten', R.k, { pah: 0.02 }); K.yaprak(0.7, 0.28, x + d * 0.404, y - 0.13, 3.55, 'atlas', 0xffffff, { ry: d * PI / 2, uv: KAP() }); for (const z of [0.2, 5.6]) for (let q = 0; q < 14; q++) { const a = q * PI / 7; K.kure(0.014, x + Math.cos(a) * 0.428, y + Math.sin(a) * 0.428, z, 'metal', 0x8d928d, { s: 6 }); } for (let z = 0.55; z < 5.5; z += 0.36) K.simit(0.402, 0.007, x, y, z, 'saten', R.k, { s: 26, k: 4 }); K.boru([[x + d * 0.44, y + 0.13, 0.76], [x + d * 0.46, y + 0.1, 0.3], [x + d * 0.3, y - 0.05, -0.12], [x, y, -0.16]], 0.018, 'duz', KA, { s: 8, n: 16 }); K.torna([[0.05, 0], [0.05, 0.05], [0.035, 0.07]], x, y, -0.12, 'metal', 0xc79a3a, { rx: -PI / 2, s: 14 }); for (const q of [0.9, 4.6]) { K.boru([[x + d * 0.05, y + 0.395, q - 0.09], [x + d * 0.05, y + 0.46, q - 0.08], [x + d * 0.05, y + 0.46, q + 0.08], [x + d * 0.05, y + 0.395, q + 0.09]], 0.012, 'metal', 0x8d928d, { s: 7, n: 12 }); } }
        for (const z of [0.7, 2.2, 3.7, 5.1]) { K.kutu(1.9, 0.09, 0.14, 0, 0.0, z, 'metal', R.d); K.kutu(1.9, 0.08, 0.12, 0, 0.88, z, 'metal', R.d); for (const s of [-1, 1]) K.kutu(0.07, 1.75, 0.12, s * 0.92, 0.88, z, 'metal', R.d); } for (const s of [-1, 1]) { K.kutu(0.14, 0.18, 5.6, s * 0.5, -0.08, 2.8, 'saten', R.k); K.it(s * 0.957, 0.88, 0, s * PI / 2); for (const z of [0.7, 2.2, 3.7, 5.1]) civataSira(K, -s * z, -0.8, -s * z, 0.8, 0, 7, 0.011); K.cek(); hortum(K, [s * 0.3, -0.02, 0.1], [s * 0.3, -0.02, 1.4], { n: 3, sark: 0.1 }); } K.kutu(1.9, 0.06, 0.05, 0, 1.76, 0.7, 'metal', R.d); K.kutu(1.9, 0.06, 0.05, 0, 1.76, 5.1, 'metal', R.d); yuzey(K, { x: 0, y: 0.88, z: -0.1, ry: PI, g: 0.3, h: 1.5, tohum: 9, yog: 1.3, renk: R.a, kenar: R.k });
      }, 'arac-kule')); for (const [x, y] of [[-0.46, 0.44], [0.46, 0.44], [-0.46, 1.32], [0.46, 1.32]]) bos(fir.kol, x, y, 2.3, PI / 2);
      fir.radar = parca((K) => { K.cubuk([0, 0, 0], [0, 0.5, 0], 0.09, 'metal', R.d, { s: 12 }); K.it(0, 0.95, 0.05, 0, -0.22); K.kutu(1.7, 1.05, 0.16, 0, 0, 0, 'saten', R.a); K.kutu(1.56, 0.92, 0.02, 0, 0, 0.09, 'saten', 0x39423a); for (let i = 0; i < 11; i++) K.kutu(0.02, 0.9, 0.012, -0.7 + i * 0.14, 0, 0.105, 'saten', 0x55604f); for (let i = 0; i < 6; i++) K.kutu(1.5, 0.014, 0.012, 0, -0.38 + i * 0.152, 0.107, 'saten', 0x55604f); for (const s of [-1, 1]) K.kutu(0.05, 0.9, 0.1, s * 0.5, 0, -0.11, 'metal', R.d); yuzey(K, { x: 0, y: 0, z: -0.082, ry: PI, g: 0.92, h: 0.95, tohum: 21, yog: 1.5, renk: R.a, kenar: R.k }); for (const s of [-1, 1]) menfez(K, s * 0.66, 0.2, 0.26, 0.3, -0.115, { renk: R.k }); for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) K.kure(0.011, -0.63 + i * 0.158, -0.3 + j * 0.152, 0.112, 'metal', 0x8d928d, { s: 6 }); K.cek(); K.torna([[0.16, 0], [0.17, 0.03], [0.17, 0.13], [0.12, 0.16]], 0, 0.36, 0, 'metal', R.k, { s: 26 }); hortum(K, [0.1, 0.5, -0.08], [0.14, 0.05, -0.1], { n: 2, sark: 0.02 }); }, 'arac-kule'); fir.radar.position.set(0, 2.45, 1.75); sal.add(fir.radar);
    } else {
      fir.kol.add(parca((K) => { for (const s of [-1, 1]) K.kutu(0.13, 0.24, 6.3, s * 0.34, -0.05, 3.1, 'saten', R.k); for (let i = 0; i < 8; i++) K.cubuk([-0.34, -0.05, 0.4 + i * 0.75], [0.34, -0.05, 1.15 + i * 0.75], 0.03, 'metal', R.d, { s: 6 }); for (const z of [1.1, 3.0, 4.7]) { K.kutu(0.9, 0.1, 0.2, 0, 0.12, z, 'metal', R.d); for (const s of [-1, 1]) K.boru([[s * 0.42, 0.12, z], [s * 0.52, 0.42, z], [s * 0.42, 0.78, z], [s * 0.2, 0.95, z]], 0.045, 'saten', R.a, { s: 8, n: 14 }); } K.torna([[0.5, 0], [0.5, 0.1], [0.2, 0.14]], 0, 0.52, 0.02, 'metal', R.d, { rx: PI / 2, s: 24 }); K.kutu(1.0, 0.9, 0.12, 0, 0.42, -0.05, 'saten', R.a); }, 'arac-kule'));
      const f = fuzeGrubu(F.k); f.rotation.x = PI / 2; f.position.set(0, 0.52, 0.2); f.scale.setScalar(F.olcek); fir.kol.add(f); fir.yuk.push(f);
    }
    /* kaldırma pistonu: kasadan kola, boyu açıya göre */ fir.piston = parca((K) => { for (const s of [-1, 1]) { K.cubuk([s * 0.24, 0, 0], [s * 0.24, 0, 0.55], 0.085, 'metal', R.k, { s: 12 }); K.cubuk([s * 0.24, 0, 0.5], [s * 0.24, 0, 1], 0.055, 'metal', 0xcfd3cc, { s: 12 }); } }, 'arac-kule'); sal.add(fir.piston);
  }
  fir.u = 0; fir.guncelle = () => {
    const u = fir.u; fir.ayak.position.y = 0.42 - 0.75 * ara(u, 0, 0.28); const k = ara(u, 0.25, 1); fir.kol.rotation.x = fir.aci[0] + (fir.aci[1] - fir.aci[0]) * k; if (fir.tabla) fir.tabla.rotation.y = (fir.yon ?? 0) * k;
    if (fir.radar) { fir.radar.position.y = 1.95 + 0.5 * ara(u, 0.1, 0.6); if (u > 0.98) fir.radar.rotation.y += 0.022; else fir.radar.rotation.y *= 0.94; }
    if (fir.piston) { const c = Math.cos(fir.kol.rotation.x), s = Math.sin(fir.kol.rotation.x), L = 2.7, y = 1.62 - s * L - c * 0.12, z = -4.5 + c * L - s * 0.12, y0 = 1.42, z0 = -2.9; fir.piston.position.set(0, y0, z0); const dy = y - y0, dz = z - z0, m = Math.hypot(dy, dz); fir.piston.rotation.x = -Math.atan2(dy, dz); fir.piston.scale.z = m; }
  }; fir.guncelle();
}

/* ============================================================
   Yönetim: kurma, nişan, atış, hava nöbeti
   ============================================================ */
const KURULDU = ['Kurulduk komutanım, hedef bekliyoruz.', 'Ayaklar yerde, kol kalktı. Hazırız.', 'Sistem ayakta.'], VURDUK = ['Vurduk! Havada dağıldı.', 'Gökte bitti işi.', 'Düşürdük, parçalara dikkat!'];
export class FuzeAraclari {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.no = 0; }
  get liste() { return this.c.filo.liste.filter((a) => a.T.fuze && a.canli && !a.yok); }
  /** Aracın füze durumu; ilk sorulduğunda dolu gelir. */
  hal(a) { return a.fz ??= { id: ++this.no, u: 0, is: null, kalan: a.T.fuze.adet, yedek: a.T.fuze.yedek, dol: 0, sira: 0, t: 0 }; }
  get kurulular() { return this.liste.filter((a) => a.fz?.u >= 1 && !a.fz.is); }

  /* ---------------- kurma ---------------- */
  /** @returns {string|null} neden olmadığı */
  kur(a) {
    const f = this.hal(a); if (f.is === 'atis') return 'Atış sürüyor.'; if (f.u > 0 && f.is !== 'topla') { f.is = 'topla'; ses.kapi?.('demir', false, a.p); return null; } if (f.is === 'topla') { f.is = 'kur'; return null; }
    if (Math.abs(a.v) > 0.6) return 'Önce tamamen dur.'; if (Math.max(Math.abs(a.egim), Math.abs(a.yatis)) > 0.16) return 'Zemin eğimli. Daha düz bir yer bul.'; a.v = 0; f.is = 'kur'; ses.kapi?.('demir', true, a.p); return null;
  }
  _isle(a, dt) {
    const f = this.hal(a), T = a.T.fuze, fir = a.m.fir; if (f.is === 'kur' || f.is === 'topla') { const once = f.u; f.u = kistir(f.u + dt / T.kur * (f.is === 'kur' ? 1 : -1.25), 0, 1); if (((f.u * 6) | 0) !== ((once * 6) | 0) && this.c.filo.uzaklik(a.p) < 90) ses.isabet?.('metal', a.p); if (f.u >= 1 && f.is === 'kur') { f.is = null; if (this.c.filo.binili === a) this.c.hud.altyazi(rastgeleSec(KURULDU), 2200); } if (f.u <= 0 && f.is === 'topla') f.is = null; }
    fir.u = f.u; if (f.u > 0) { a.kum.gaz = 0; a.kum.el = true; a.v = 0; }
    /* yeniden doldurma: kuruluyken ya da parkta */ if (f.kalan <= 0 && f.is !== 'atis') { if (f.yedek > 0) { f.dol += dt; if (f.dol >= T.dolum * (HILE.fuzeSinirsiz ? 0.1 : 1)) { f.dol = 0; const n = Math.min(T.adet, f.yedek); if (!HILE.fuzeSinirsiz) f.yedek -= n; f.kalan = n; fir.yuk.forEach((y, i) => { y.visible = i < n; }); if (this.c.filo.uzaklik(a.p) < 60) ses.sarjor?.('tak', a.p); } } }
    const P = this.D.aracParki?.merkez, usta = Math.hypot(a.p.x - FUZE_USSU.x, a.p.z - FUZE_USSU.z) < 60; if ((usta || (P && Math.abs(a.p.x - P.x) < 48 && Math.abs(a.p.z - P.z) < 19)) && f.yedek < T.yedek && Math.abs(a.v) < 0.5 && (f.ik = (f.ik ?? 0) + dt) > 4) { f.ik = 0; f.yedek = Math.min(T.yedek, f.yedek + T.adet); }
    if (f.is === 'atis') this._atis(a, f, T, dt); else if (f.u >= 1 && T.k === 'gokboru') this._nobet(a, f, T, dt);
  }

  /* ---------------- yere atış ---------------- */
  engel(a, x, z, dost = true) { const f = this.hal(a), T = a.T.fuze; if (T.k === 'gokboru') return 'Bu araç yer hedefine atmaz.'; if (f.u < 1) return 'Araç kurulu değil.'; return this.c.fuzeler.engel(T.k, x, z, { dost, yer: a.p, menzil: T.menzil }); }
  ates(a, x, z, { izle = false, kilit = null } = {}) {
    const f = this.hal(a), T = a.T.fuze; if (f.is) return 'Araç hazır değil.'; if (f.kalan <= 0) return f.yedek > 0 ? 'Yeni yük takılıyor.' : 'Füze kalmadı. Araç parkına ya da füze üssüne götür.'; const e = this.engel(a, x, z, false); if (e) return e;
    const y = this.D.yukseklik(x, z); if (a.m.fir.tabla) { const q = Math.atan2(x - a.p.x, z - a.p.z) - a.yaw; f.yonHedef = Math.atan2(Math.sin(q), Math.cos(q)); } f.is = 'atis'; f.t = 0; f.atildi = 0; f.r = { k: T.k, T: { dik: !a.m.fir.tabla }, yer: { konum: a.p }, yuk: a.m.fir.yuk, hedef: V(x, y, z), kaynak: 'el', olcek: T.olcek, kilit }; this.c.fuzeler.not(`${a.T.ad} ateşliyor. ${kilit ? 'Kilit: ' + kilit.ad.toLocaleLowerCase('tr-TR') : 'Hedef ' + (this.c.harita?._izgaraReferansi(x, z) ?? '')}.`); if (izle) this.c.fuzeler.izle(f.r); return null;
  }
  _atis(a, f, T, dt) {
    f.t += dt; const fir = a.m.fir; if (fir.tabla) fir.yon = (fir.yon ?? 0) + kistir((f.yonHedef ?? 0) - (fir.yon ?? 0), -dt * 0.9, dt * 0.9); const bas = fir.tabla ? Math.max(1.2, 0) : 2.4, hazir = !fir.tabla || Math.abs((f.yonHedef ?? 0) - fir.yon) < 0.02; if (!hazir) { f.t = Math.min(f.t, 0.6); return; } if (f.t < bas) return;
    a.nesne.updateWorldMatrix(true, true); while (f.kalan > 0 && f.t - bas >= f.atildi * T.ara) { this.c.fuzeler._firlat(f.r, T.adet === 1 ? 0 : T.adet - f.kalan); f.kalan--; f.atildi++; a.sars = 1; if (!T.ara) break; } if (f.kalan <= 0) f.is = null;
  }

  /** Gökperde: seçilen uçağa ya da füzeye kendin atarsın. */
  havaAtes(a, k, { izle = false } = {}) {
    const f = this.hal(a), T = a.T.fuze; if (f.u < 1) return 'Araç kurulu değil.'; if (f.is) return 'Araç hazır değil.'; if (f.kalan <= 0) return f.yedek > 0 ? 'Yeni yük takılıyor.' : 'Füze kalmadı. Araç parkına ya da füze üssüne götür.'; if (!k?.canli) return 'Hedef gitti.'; if (Math.hypot(k.x - a.p.x, k.z - a.p.z) > T.menzil) return `Menzil dışında, en çok ${T.menzil} m gider.`;
    this._havaFirlat(a, f, T, k.n, 'el', izle); this.c.fuzeler.not(`${a.T.ad} kilitlendi: ${k.ad.toLocaleLowerCase('tr-TR')}.`); return null;
  }
  _havaFirlat(a, f, T, en, kaynak = 'oto', izle = false) {
    a.nesne.updateWorldMatrix(true, true); const no = T.adet - f.kalan, r = { k: T.k, T: { dik: true }, yer: { konum: a.p }, yuk: a.m.fir.yuk, hedef: en.p.clone(), kaynak, ucak: en, vuruldu: () => { if (Math.random() < 0.6 && this.c.oyuncu.konum.distanceTo(a.p) < 160) this.c.hud.altyazi(`${a.T.ad}: ${rastgeleSec(VURDUK)}`, 1900); } }; if (izle) this.c.fuzeler.izle(r); this.c.fuzeler._firlat(r, no); f.kalan--; f.t = T.ara; a.sars = 1;
  }

  /* ---------------- hava nöbeti ---------------- */
  _nobet(a, f, T, dt) {
    if ((f.t -= dt) > 0) return; f.t = 0.25; if (f.kalan <= 0) return; const F = this.c.fuzeler, U = F.ucan, p = a.p; let en = null, u = T.menzil; const L = [...(this.c.dusmanFuze?.ucan ?? []), ...(this.c.maresal?.havaAraclari ?? [])];
    for (const h of L) { if (!h?.canli || !h.havada || (h.fuze && h.t < h.T * 0.34) || U.some((m) => m.ucak === h)) continue; const d = h.p.distanceTo(p); if (d < u) { u = d; en = h; } } if (!en) return;
    this._havaFirlat(a, f, T, en);
  }

  guncelle(dt) { for (const a of this.liste) this._isle(a, dt); }
  /** Panelde görünen tek satır. */
  metin(a) { const f = this.hal(a), T = a.T.fuze; if (f.is === 'kur') return `Kuruluyor %${Math.round(f.u * 100)}`; if (f.is === 'topla') return 'Toplanıyor'; if (f.is === 'atis') return 'Ateşleniyor'; if (f.kalan <= 0) return f.yedek > 0 ? `Dolduruyor ${Math.ceil(T.dolum - f.dol)} sn` : 'Füze bitti'; return f.u >= 1 ? (T.k === 'gokboru' ? `Nöbette, ${f.kalan} füze` : `Atışa hazır, ${f.kalan} füze`) : `${f.kalan} füze yüklü`; }
  ad(a) { const n = this.liste.filter((q) => q.tip === a.tip); return n.length > 1 ? `${a.T.ad} ${n.indexOf(a) + 1}` : a.T.ad; }
  R(a) { return FUZELER[a.T.fuze.k].R; }
}

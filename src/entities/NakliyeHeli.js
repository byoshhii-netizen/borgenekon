/* ============================================================
   BORGENEKON — NakliyeHeli.js · KARAKUŞ, YANLARI AÇIK HELİKOPTER

   Genel maksat helikopterimiz: iki kişilik kokpit, arkasında iki
   yanı boydan boya açık kabin. Kapı eşiğine oturanların ayağı
   dışarı sarkar, ön pencerelerde iki kapı makinelisi, burnun
   altında dönen top, gövdenin iki yanında roket podu vardır.

   Burun +X, yukarı +Y, sağ +Z. Teker altı y = −1,80 (Pilot.js pay).
   Koltuklar araç düzenindedir (Koltuklar.js): sal, burnu +Z'ye
   bakan bağlama noktasıdır → araç x = −heli z, araç z = heli x.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { HeliPano } from './HeliPano.js';
import { kabinCiz, kapiMakinesi } from './HeliKabin.js';
import { murettebat } from './HeliMurettebat.js';
import { malzemeler, kamuflaj, yaziEkle, rotorDisk } from './HavaAraclari.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YER = -0.95, TAV = 0.48, KOYU = 0x20231d, GRI = 0x4a4d4a, IC = 0x79806f, KAMU = 0xff00ff;
/** Kabin: [heli x, kalça y, heli z, bakış yanı, makineli] */
const K0 = [[1.52, YER + 0.56, 0.40, 1, 'sag'], [1.52, YER + 0.56, -0.40, -1, 'sol']];
/* arka sıra burna, ön sıra kuyruğa bakar; önce kapı yanları dolar */ for (const z of [0.81, -0.81, 0.27, -0.27]) K0.push([-1.32, YER + 0.55, z, 0]); for (const z of [0.81, -0.81, 0.27, -0.27]) K0.push([0.70, YER + 0.55, z, 2]);
/** Araç düzeninde [x, y, z, yön, kapı makinelisi]. İlk ikisi topçu taburesi, sonra kabinde karşılıklı dörder koltuk. */
export const HELI_KOLTUK = K0.map(([x, y, z, s, t]) => [-z, y, x, s === 2 ? PI : s ? -s * PI / 2 : 0, t]);
/** Kapı makinelisi: mafsal yeri ve arkasında oturan. */
export const KAPI_SILAH = { sag: { m: [1.52, -0.02, 1.20], s: 1 }, sol: { m: [1.52, -0.02, -1.20], s: -1 } };
/** Kokpit koltukları araç düzeninde: [x, y, z, yön] */
export const HELI_PILOT = [-0.46, -0.44, 3.02, 0];
export const TOP_YERI = [4.18, -1.27, 0], ROKET_YERI = [[3.15, -0.98, -1.74], [3.15, -0.98, 1.74]];

export function nakliyeHeliYap() {
  const M = malzemeler({ tur: 'leke', tonlar: [0x6f7a5e, 0x555f4a, 0x847f66], olcek: 0.42 }), grup = new THREE.Group(); grup.name = 'helikopter'; grup.rotation.order = 'YZX';
  const k = new Kurucu(), boya = kamuflaj((x, y, z) => (y > 0.3 && x < -1.7 && x > -4.4 ? 0.58 + 0.42 * Math.min(1, (-1.7 - x) / 2.7) : 1));

  /* ================= gövde ================= */
  /* karın ve tavan */ k.loft([[2.25, -1.02, 1.15, 0.07, 0.17, 5], [1.2, -1.02, 1.17, 0.07, 0.18, 5], [-0.6, -1.02, 1.17, 0.07, 0.18, 5], [-1.95, -1.02, 1.15, 0.07, 0.17, 5]], 'boya', boya, { halka: 32, ara: 4 });
  k.loft([[2.25, 0.55, 1.145, 0.17, 0.07, 5], [1.0, 0.56, 1.155, 0.20, 0.08, 5], [-1.0, 0.56, 1.155, 0.20, 0.08, 5], [-1.95, 0.55, 1.145, 0.17, 0.08, 5]], 'boya', boya, { halka: 32, ara: 4 });
  /* burun: alt kabuk, radar burnu */ k.loft([[5.30, -0.30, 0.05, 0.05, 0.05, 2.3], [5.18, -0.30, 0.26, 0.10, 0.27, 2.4], [4.92, -0.29, 0.52, 0.20, 0.52, 2.6], [4.55, -0.27, 0.78, 0.26, 0.74, 2.9], [4.38, -0.26, 0.86, 0.27, 0.80, 3.0]], 'boya', boya, { halka: 34, ara: 7 });
  k.loft([[4.40, -0.26, 0.86, 0.05, 0.80, 3.0], [3.8, -0.25, 1.01, 0.05, 0.87, 3.4], [3.0, -0.25, 1.12, 0.05, 0.92, 4], [2.2, -0.25, 1.15, 0.05, 0.94, 4.6]], 'boya', boya, { halka: 24, ara: 7, acik: [PI, PI * 2] });
  /* ön cam ve kapı camları */ const C = [[4.42, -0.02, 0.80, 0.05, 0.02, 2.7], [4.12, -0.10, 0.93, 0.44, 0.02, 2.9], [3.72, -0.16, 1.02, 0.68, 0.02, 3.2], [3.30, -0.20, 1.08, 0.79, 0.02, 3.5], [2.75, -0.22, 1.12, 0.83, 0.02, 3.8], [2.22, -0.22, 1.14, 0.85, 0.02, 4]];
  k.loft(C, 'cam', 0x86a2ac, { halka: 26, ara: 6, acik: [0, PI] });
  const yay = (q, r, renk = 'boya') => { const [x, y, w, hu, , us] = q, P = []; for (let j = 0; j <= 16; j++) { const a = j / 16 * PI, c = Math.cos(a), s = Math.sin(a), e = 2 / us; P.push([x, y + (hu + 0.008) * Math.pow(Math.max(0, s), e), (w + 0.008) * Math.sign(c) * Math.pow(Math.abs(c), e)]); } k.boru(P, r, renk, KOYU, { s: 6, n: 26 }); };
  yay(C[1], 0.034); yay(C[3], 0.045); yay(C[5], 0.055); k.boru([[4.46, -0.02, 0], [4.12, 0.345, 0], [3.72, 0.53, 0], [3.30, 0.60, 0]], 0.036, 'boya', KOYU, { s: 6, n: 12 }); for (const s of [-1, 1]) { k.boru([[4.44, -0.04, s * 0.80], [4.12, -0.10, s * 0.94], [3.72, -0.16, s * 1.03], [3.30, -0.20, s * 1.09], [2.22, -0.22, s * 1.15]], 0.036, 'boya', KOYU, { s: 6, n: 14 }); k.cubuk([2.76, -0.22, s * 1.13], [2.76, 0.42, s * 1.09], 0.022, 'boya', KOYU); k.kutu(0.10, 0.025, 0.03, 2.42, -0.36, s * 1.155, 'metal', 0x15160f); /* silecek */ k.cubuk([4.36, 0.03, s * 0.36], [4.02, 0.36, s * 0.16], 0.009, 'mat', 0x111210, { s: 4 }); k.kutu(0.02, 0.30, 0.018, 4.17, 0.20, s * 0.24, 'mat', 0x111210, { rz: 0.9 }); }
  k.loft([[3.42, -0.20, 1.09, 0.815, 0.02, 3.5], [2.75, -0.22, 1.13, 0.855, 0.02, 3.8], [2.20, -0.22, 1.15, 0.875, 0.02, 4]], 'boya', boya, { halka: 14, ara: 4, acik: [PI * 0.24, PI * 0.76] });
  /* arka gövde ve kuyruk */ k.loft([[-1.90, -0.25, 1.15, 0.97, 0.94, 4.4], [-2.7, -0.20, 1.08, 0.92, 0.88, 3.7], [-3.6, -0.06, 0.86, 0.72, 0.72, 3.1], [-4.7, 0.14, 0.56, 0.48, 0.52, 2.7], [-6.2, 0.30, 0.38, 0.35, 0.38, 2.4], [-7.8, 0.44, 0.29, 0.29, 0.30, 2.3], [-8.9, 0.56, 0.23, 0.26, 0.26, 2.2], [-9.45, 0.66, 0.10, 0.16, 0.16, 2.2]], 'boya', boya, { halka: 34, ara: 7 });
  for (const s of [-1, 1]) {
    const Z = s * 1.13; /* topçu penceresi: altı üstü sac, ortası açık */ k.kutu(1.16, 0.60, 0.06, 1.60, YER + 0.28, Z, 'boya', KAMU); k.kutu(1.16, 0.20, 0.06, 1.60, TAV - 0.04, Z - s * 0.01, 'boya', KAMU); k.kutu(0.14, 1.52, 0.09, 1.02, -0.23, Z, 'boya', KAMU); k.kutu(0.10, 1.5, 0.07, 2.17, -0.23, Z, 'boya', KAMU); k.boru([[2.12, YER + 0.58, Z], [1.1, YER + 0.58, Z]], 0.026, 'mat', 0x191a17, { s: 6, n: 4 });
    k.kutu(0.46, 1.52, 0.07, -1.70, -0.23, Z, 'boya', KAMU); k.kutu(2.5, 0.05, 0.07, -0.24, YER - 0.005, s * 1.14, 'metal', 0x2b2d29); /* kapı rayları */ for (const y of [TAV + 0.10, YER - 0.10]) k.kutu(4.3, 0.045, 0.035, -1.05, y, s * 1.20, 'metal', GRI);
    /* geriye sürülmüş kapı */ k.kutu(1.62, 1.44, 0.055, -2.42, -0.24, s * 1.235, 'boya', KAMU); for (const x of [-2.80, -2.04]) { k.kutu(0.60, 0.50, 0.012, x, 0.08, s * 1.268, 'cam', 0x5a7078); for (const [w, h, dx, dy] of [[0.68, 0.035, 0, 0.265], [0.68, 0.035, 0, -0.265], [0.035, 0.56, 0.32, 0], [0.035, 0.56, -0.32, 0]]) k.kutu(w, h, 0.03, x + dx, 0.08 + dy, s * 1.268, 'mat', 0x20211d); } k.kutu(0.15, 0.03, 0.03, -1.70, -0.32, s * 1.285, 'metal', 0x15160f); k.kutu(1.4, 0.02, 0.012, -2.42, -0.60, s * 1.265, 'boya', 0x2c3128);
    /* perçin sırası, servis kapakları */ for (let i = 0; i < 22; i++) k.kutu(0.012, 0.012, 0.008, 2.1 - i * 0.19, YER - 0.02, s * 1.185, 'metal', 0x2c3029); for (const [x, y, w, h] of [[-3.5, -0.06, 0.46, 0.34], [-4.5, 0.10, 0.34, 0.26], [-6.0, 0.30, 0.42, 0.2]]) { const zz = s * (x > -4 ? 0.90 : x > -5 ? 0.625 : 0.415); k.kutu(w, h, 0.012, x, y, zz, 'boya', 0x353c30, { ry: s * -0.24 }); }
    /* basamak, tutamak */ k.kutu(0.34, 0.03, 0.14, 2.6, -1.22, s * 1.12, 'metal', GRI); k.boru([[0.98, 0.30, s * 1.18], [0.98, 0.28, s * 1.24], [0.98, -0.10, s * 1.24], [0.98, -0.12, s * 1.18]], 0.013, 'metal', 0xb8a03a, { s: 6, n: 8 });
  }
  /* ---- motorlar, şanzıman ---- */
  for (const s of [-1, 1]) {
    k.loft([[1.62, 1.00, 0.24, 0.24, 0.24, 2.3], [1.45, 1.00, 0.33, 0.33, 0.33, 2.6], [0.6, 1.02, 0.38, 0.38, 0.36, 3], [-0.7, 1.00, 0.38, 0.38, 0.36, 3], [-1.7, 0.96, 0.30, 0.30, 0.30, 2.6]], 'boya', (x, y, z) => boya(x, y, z), { halka: 26, ara: 6, z: s * 0.72 }); k.silindir(0.23, 0.19, 0.06, 1.625, 1.00, s * 0.72, 'mat', 0x090a09, { rz: PI / 2, s: 22 }); k.simit(0.245, 0.034, 1.615, 1.00, s * 0.72, 'metal', 0x6c6f6c, { ry: PI / 2, s: 24 }); k.kure(0.12, 1.66, 1.00, s * 0.72, 'metal', GRI, { o: [0.9, 1, 1], s: 14 });
    k.it(-1.80, 0.98, s * 0.86, -s * 0.42); k.silindir(0.24, 0.28, 0.72, -0.22, 0, 0, 'metal', 0x4a4038, { rz: PI / 2, s: 20, acik: true }); k.silindir(0.21, 0.21, 0.02, -0.30, 0, 0, 'mat', 0x070706, { rz: PI / 2, s: 18 }); k.simit(0.262, 0.02, -0.575, 0, 0, 'metal', 0x2d2723, { ry: PI / 2, s: 20 }); k.cek(); for (let i = 0; i < 6; i++) k.kutu(0.5, 0.024, 0.02, -0.2, 0.86 + i * 0.055, s * 1.105, 'mat', 0x121310);
  }
  k.loft([[1.55, 0.78, 0.18, 0.16, 0.2, 2.4], [1.0, 0.86, 0.46, 0.42, 0.25, 2.8], [0.1, 0.90, 0.56, 0.56, 0.3, 3], [-1.0, 0.88, 0.50, 0.48, 0.3, 2.8], [-2.4, 0.74, 0.34, 0.24, 0.2, 2.5], [-3.6, 0.56, 0.12, 0.10, 0.1, 2.3]], 'boya', boya, { halka: 28, ara: 6 });
  /* ---- kuyruk ---- */
  k.kanat({ o: [-8.35, 0.60, 0], c: 1.75, t: 0.20, n: [0, 0, 1] }, { o: [-9.75, 2.72, 0], c: 0.98, t: 0.15, n: [0, 0, 1] }, 'boya', boya); for (const s of [-1, 1]) k.kanat({ o: [-8.95, 0.72, s * 0.12], c: 1.02, t: 0.13 }, { o: [-9.10, 0.74, s * 2.05], c: 0.82, t: 0.09 }, 'boya', boya); k.kure(0.24, -9.95, 2.48, 0.10, 'boya', KOYU, { o: [1.5, 0.95, 0.9], s: 16 });
  k.cubuk([-6.9, 0.02, 0], [-7.35, -1.10, 0], 0.055, 'metal', GRI, { s: 10 }); k.cubuk([-6.4, 0.02, 0], [-7.22, -0.80, 0], 0.032, 'metal', GRI); k.cubuk([-7.35, -1.08, 0], [-7.55, -1.52, 0], 0.045, 'metal', 0x8b8e8a, { s: 10 }); k.simit(0.17, 0.095, -7.56, -1.535, 0, 'lastik', 0x191a18, { s: 20, k: 9 }); k.silindir(0.12, 0.12, 0.12, -7.56, -1.535, 0, 'metal', 0x676b62, { rx: PI / 2, s: 14 });
  /* ---- ana teker ---- */
  for (const s of [-1, 1]) { k.cubuk([1.95, -1.02, s * 1.05], [1.38, -1.40, s * 1.36], 0.066, 'metal', GRI, { s: 10 }); k.cubuk([1.32, -0.62, s * 1.16], [1.34, -1.38, s * 1.32], 0.058, 'metal', GRI, { s: 10 }); k.cubuk([1.33, -1.02, s * 1.25], [1.34, -1.40, s * 1.33], 0.036, 'metal', 0xb9bcb6, { s: 10 }); k.cubuk([1.36, -1.44, s * 1.24], [1.36, -1.44, s * 1.56], 0.045, 'metal', 0x8b8e8a, { s: 10 }); k.simit(0.245, 0.118, 1.36, -1.44, s * 1.47, 'lastik', 0x181917, { s: 26, k: 11 }); k.silindir(0.18, 0.18, 0.15, 1.36, -1.44, s * 1.47, 'metal', 0x676b62, { rx: PI / 2, s: 18 }); for (let i = 0; i < 6; i++) k.silindir(0.014, 0.014, 0.17, 1.36 + Math.cos(i * PI / 3) * 0.11, -1.44 + Math.sin(i * PI / 3) * 0.11, s * 1.47, 'metal', 0x3a3d38, { rx: PI / 2, s: 6 }); }
  /* ---- roket podları: kısa kanatçıkta, topçunun atış çizgisinin altında ---- */
  for (const s of [-1, 1]) {
    k.kanat({ o: [2.75, -0.70, s * 1.08], c: 0.72, t: 0.14 }, { o: [2.68, -0.66, s * 1.98], c: 0.56, t: 0.10 }, 'boya', boya); k.kutu(0.46, 0.13, 0.08, 2.42, -0.76, s * 1.74, 'metal', KOYU); k.silindir(0.205, 0.205, 1.36, 2.42, -0.98, s * 1.74, 'boya', 0x4a513d, { rz: PI / 2, s: 24 }); for (const x of [2.0, 2.82]) k.simit(0.207, 0.010, x, -0.98, s * 1.74, 'metal', KOYU, { ry: PI / 2, s: 24 }); k.torna([[0, 0], [0.205, 0], [0.17, 0.14], [0.001, 0.16]], 1.74, -0.98, s * 1.74, 'boya', 0x3a4032, { rz: PI / 2, s: 24 }); k.silindir(0.196, 0.196, 0.012, 3.105, -0.98, s * 1.74, 'metal', 0x3a3d3a, { rz: PI / 2, s: 24 });
    for (let i = 0; i < 19; i++) { const h = i === 0 ? 0 : i < 7 ? 0.078 : 0.150, a = i < 7 ? i * PI / 3 : (i - 7) * PI / 6; k.silindir(0.028, 0.028, 0.012, 3.112, -0.98 + Math.sin(a) * h, s * 1.74 + Math.cos(a) * h, 'mat', 0x070807, { rz: PI / 2, s: 10 }); k.kure(0.018, 3.112, -0.98 + Math.sin(a) * h, s * 1.74 + Math.cos(a) * h, 'metal', 0x7c8076, { s: 8 }); }
    /* ikili güdümlü ray */ k.kutu(0.40, 0.06, 0.05, 2.40, -0.70, s * 2.02, 'metal', KOYU); for (const q of [0, 1]) { const y = -0.80 - q * 0.17, z = s * 2.04; k.silindir(0.062, 0.062, 1.05, 2.42, y, z, 'boya', 0x55593f, { rz: PI / 2, s: 14 }); k.kure(0.062, 2.945, y, z, 'cam', 0x25363c, { s: 12 }); for (const e of [0, 1]) k.kutu(0.13, e ? 0.17 : 0.012, e ? 0.012 : 0.17, 2.02, y, z, 'boya', KOYU); }
  }
  /* ---- burun altı: gözcü küresi, top yuvası, tel kesici, antenler ---- */
  k.silindir(0.15, 0.17, 0.10, 4.86, -0.86, 0, 'boya', KOYU, { s: 18 }); k.kure(0.185, 4.86, -1.0, 0, 'boya', 0x2a2d26, { s: 20 }); k.silindir(0.075, 0.075, 0.03, 5.03, -0.99, 0.055, 'cam', 0x31505f, { rz: PI / 2, s: 16 }); k.silindir(0.045, 0.045, 0.03, 5.035, -1.02, -0.08, 'cam', 0x6a2a22, { rz: PI / 2, s: 12 }); k.silindir(0.24, 0.21, 0.12, TOP_YERI[0], -1.13, 0, 'boya', KOYU, { s: 20 });
  k.kanat({ o: [3.5, 0.62, 0], c: 0.42, t: 0.03, n: [0, 0, 1] }, { o: [3.75, 1.05, 0], c: 0.10, t: 0.02, n: [0, 0, 1] }, 'metal', KOYU); k.kanat({ o: [4.3, -1.0, 0.3], c: 0.30, t: 0.03, n: [0, 0, 1] }, { o: [4.45, -1.34, 0.3], c: 0.08, t: 0.02, n: [0, 0, 1] }, 'metal', KOYU); k.kanat({ o: [-4.0, -0.62, 0], c: 0.3, t: 0.03, n: [0, 0, 1] }, { o: [-4.15, -1.0, 0], c: 0.18, t: 0.02, n: [0, 0, 1] }, 'boya', KOYU); k.cubuk([-5.4, 0.62, 0], [-5.9, 1.45, 0], 0.010, 'boya', KOYU); k.boru([[-4.2, 0.62, 0.2], [-5.6, 0.86, 0.16], [-7.4, 0.88, 0.12]], 0.008, 'metal', 0x8b918a, { s: 4, n: 10 }); for (const s of [-1, 1]) { k.kure(0.075, 4.4, -0.62, s * 0.86, 'boya', KOYU); k.kure(0.075, -4.3, 0.12, s * 0.62, 'boya', KOYU); for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) k.kutu(0.05, 0.05, 0.03, -5.0 - j * 0.07, 0.14 + i * 0.07, s * 0.50, 'mat', 0x111210); }

  k.bitir(grup, M, { ad: 'heli' }); kabinCiz(grup); const pano = new HeliPano(grup);
  /* pilotlar dünyayı ister, sonradan oturur: murettebatKur(M, dunya) */ const pilotlar = [new THREE.Group(), new THREE.Group()];
  for (const s of [-1, 1]) yaziEkle(grup, 'KARAKUŞ  06', '#b9b79c', 1.5, 0.26, -5.5, 0.26, s * 0.525, s > 0 ? 0.115 : PI - 0.115);

  /* ================= hareketli parçalar ================= */
  const pervane = new THREE.Group(); pervane.position.set(0.05, 1.52, 0); const r = new Kurucu(); r.silindir(0.10, 0.14, 0.50, 0, 0.06, 0, 'metal', 0x565955, { s: 16 }); r.silindir(0.28, 0.28, 0.05, 0, 0.02, 0, 'metal', GRI, { s: 20 }); r.silindir(0.33, 0.33, 0.15, 0, 0.34, 0, 'metal', 0x3a3d39, { s: 20 }); r.torna([[0.001, 0.12], [0.17, 0.08], [0.26, 0], [0.001, 0]], 0, 0.41, 0, 'boya', KOYU, { s: 18 });
  const palRenk = (x) => { const c = new THREE.Color(x > 7.20 ? 0xc9a83a : 0x1f221d).convertSRGBToLinear?.() ?? new THREE.Color(); void c; const q = new THREE.Color(x > 7.20 ? 0xc9a83a : 0x1f221d); return [q.r, q.g, q.b]; };
  for (let i = 0; i < 4; i++) { r.it(0, 0.34, 0, i * PI / 2); r.kutu(0.78, 0.12, 0.20, 0.56, 0, 0, 'metal', 0x444743); r.cubuk([0.26, -0.30, 0.16], [0.70, -0.02, 0.16], 0.022, 'metal', 0x7d807a); r.cubuk([0.42, 0.02, -0.14], [0.86, 0.02, -0.17], 0.028, 'metal', 0x8b8e8a); const S = [[0.92, 0.12, 0], [1.45, 0.50, 0.004], [4.0, 0.52, -0.04], [6.9, 0.52, -0.16], [7.28, 0.46, -0.19], [7.62, 0.26, -0.24]], P = [], I = []; for (const [x, c, y] of S) { const kay = x > 7 ? (x - 7) * 0.28 : 0; for (const [t, h] of [[-0.30, 0], [-0.05, 0.030], [0.35, 0.018], [0.70, 0], [0.35, -0.012], [-0.05, -0.020]]) P.push(x, y + h, t * c + kay); } for (let q = 0; q < S.length - 1; q++) for (let j = 0; j < 6; j++) { const a = q * 6 + j, b = q * 6 + (j + 1) % 6; I.push(a, b, b + 6, a, b + 6, a + 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); r.ekle(g, 'pal', palRenk); r.cek(); }
  const palMal = M.pal ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1, side: THREE.DoubleSide }); r.bitir(pervane, { ...M, pal: palMal }, { ad: 'rotor' });
  const disk = rotorDisk(7.62, 4, 0.115); disk.position.y = 0.30; pervane.add(disk); grup.add(pervane);
  const kuyTut = new THREE.Group(), kuyrukPervane = new THREE.Group(); kuyTut.position.set(-9.95, 2.48, 0.34); kuyTut.rotation.x = -0.32; const q = new Kurucu(); q.silindir(0.12, 0.14, 0.22, 0, 0, -0.04, 'metal', GRI, { rx: PI / 2, s: 14 }); for (let i = 0; i < 4; i++) { q.it(0, 0, 0, 0, 0, i * PI / 2); q.kutu(1.30, 0.21, 0.026, 0.86, 0, 0.04, 'boya', 0x1f221d, { rx: 0.22 }); q.kutu(0.14, 0.212, 0.028, 1.42, 0, 0.04, 'boya', 0xc9a83a, { rx: 0.22 }); q.cek(); } q.bitir(kuyrukPervane, M, { ad: 'krotor' }); { const d = rotorDisk(1.52, 4, 0.11, 'z'); d.position.z = 0.04; kuyrukPervane.add(d); } kuyTut.add(kuyrukPervane); grup.add(kuyTut);
  /* burun topu */ const topG = new THREE.Group(), topE = new THREE.Group(); topG.position.set(...TOP_YERI); topG.add(topE); const t = new Kurucu(); t.silindir(0.20, 0.17, 0.16, 0, 0.03, 0, 'boya', KOYU, { s: 20 }); t.bitir(topG, M, { ad: 'top-yuva' }); const e = new Kurucu(); e.kutu(0.56, 0.17, 0.19, 0.05, -0.08, 0, 'metal', 0x33352f); e.kutu(0.24, 0.10, 0.10, -0.12, -0.07, 0.13, 'metal', 0x2a2c28); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; e.silindir(0.018, 0.018, 1.05, 0.82, -0.08 + Math.sin(a) * 0.042, Math.cos(a) * 0.042, 'metal', 0x2a2b2a, { rz: PI / 2, s: 8 }); } for (const x of [0.55, 0.95, 1.28]) e.silindir(0.070, 0.070, 0.032, x, -0.08, 0, 'metal', 0x202120, { rz: PI / 2, s: 14 }); e.bitir(topE, M, { ad: 'top' }); const topN = new THREE.Object3D(); topN.position.set(1.40, -0.08, 0); topE.add(topN); grup.add(topG);
  /* kapı makinelileri */ const silahlar = {}; for (const y in KAPI_SILAH) { const Q = KAPI_SILAH[y], m = kapiMakinesi(); m.grup.position.set(...Q.m); m.grup.rotation.y = Q.s > 0 ? 0 : PI; m.s = Q.s; m.aci = 0; m.egim = -0.12; m.egil.rotation.x = 0.12; grup.add(m.grup); silahlar[y] = m; }
  const isik = (renk, rr, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(rr, 8, 6), new THREE.MeshBasicMaterial({ color: renk, toneMapped: false })); m.position.set(x, y, z); grup.add(m); return m; }, isiklar = [isik(0xff3322, 0.055, 2.55, -0.62, -2.06), isik(0x33ff55, 0.055, 2.55, -0.62, 2.06), isik(0xffffff, 0.05, -10.1, 1.9, 0), isik(0xff4030, 0.06, -2.6, 1.0, 0)];
  const sal = new THREE.Object3D(); sal.name = 'heli-sal'; sal.rotation.y = PI / 2; grup.add(sal);
  return { pano, grup, pervane, kuyrukPervane, disk, isiklar, paller: pervane.children.filter((c) => c.name === 'rotor-pal'), roketNoktalari: ROKET_YERI.map((p) => V(...p)), sal, pilotlar, silahlar, top: { don: topG, egil: topE, namlu: topN } };
}
/** Pilotları oturtur; dünya hazır olunca bir kez çağrılır. */
export function murettebatKur(M, dunya) { if (M._mur) return M; M._mur = true; const L = murettebat(M.grup, M.sal, dunya, [[2.98, -0.50, -0.46], [2.98, -0.50, 0.46]]); L.forEach((g, i) => { const e = M.pilotlar[i]; g.visible = e.visible; M.pilotlar[i] = g; }); return M; }

/* ============================================================
   HavaAraclari.js — TAARRUZ HELİKOPTERİ VE SAVAŞ UÇAĞI

   Eskisi birkaç kapsül ve kutudan ibaretti. Burada gövdeler
   kesit kesit (loft) çekilir: basamaklı çift kokpit, motor
   nasılları, egzozlar, silah kanatçıkları, roket podları, burun
   topu, iniş takımı, kuyruk rotoru; uçakta hava alığı, kabarcık
   kanopi, süpürülmüş kanatlar, egzoz yaprakları, füzeler.
   Kamuflaj ve panel çizgileri köşe rengidir: ek çizim çağrısı yok.

   Eksen: +X burun, +Y yukarı, +Z sağ. Ölçüler metredir.
   ============================================================ */

import * as THREE from 'three';
import { Kurucu, kurucuMalzeme, renkAl } from '../core/Kurucu.js';

let MAL = null;
function malzemeler() {
  if (MAL) return MAL;
  const m = (r, me, ek = {}) => kurucuMalzeme(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: r, metalness: me, ...ek }));
  MAL = {
    boya: m(0.62, 0.18), metal: m(0.38, 0.75), lastik: m(0.95, 0),
    cam: kurucuMalzeme(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.46, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })),
    isik: new THREE.MeshBasicMaterial({ vertexColors: false, color: 0xffffff }),
    yazi: null
  };
  return MAL;
}

/* ucuz, tekrarlanabilir gürültü */
const h3 = (x, y, z) => { const t = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return t - Math.floor(t); };
function gur(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
  u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(i, j, k), h3(i + 1, j, k), u), l(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v),
    l(l(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), l(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w);
}
/** Lekeli kamuflaj + panel çizgisi + alt yüz solgunluğu + is. */
const kamuflaj = (tonlar, olcek, paneller = [], is = null) => {
  const T = tonlar.map(renkAl);
  return (x, y, z, nx, ny) => {
    const a = gur(x * olcek, y * olcek * 1.3 + 7, z * olcek * 1.3), b = gur(x * olcek * 0.8 + 31, y * olcek + 3, z * olcek + 11);
    const t = a > 0.55 ? T[1] : b > 0.60 ? T[2] : T[0];
    let k = 0.94 + gur(x * 5, y * 5, z * 5) * 0.12;
    if (ny < -0.4) k *= 0.80;
    for (const p of paneller) if (Math.abs(x - p) < 0.035) k *= 0.62;
    if (is) k *= is(x, y, z);
    return [t[0] * k, t[1] * k, t[2] * k];
  };
};

function yaziDoku(metin, renk, g = 512, y = 96, font = 'bold 76px "Arial Narrow", Arial') {
  const t = document.createElement('canvas'); t.width = g; t.height = y;
  const c = t.getContext('2d'); c.font = font; c.fillStyle = renk; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(metin, g / 2, y / 2 + 3);
  const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; return d;
}
function yaziEkle(ana, metin, renk, g, y, x, yy, z, ry) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(g, y), new THREE.MeshLambertMaterial({ map: yaziDoku(metin, renk), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, yy, z); m.rotation.y = ry; ana.add(m);
}
const lamba = (ana, renk, r, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: renk, toneMapped: false })); m.position.set(x, y, z); ana.add(m); return m; };

/* ============================================================
   HELİKOPTER
   Tekerlek altı y = -1.38 (pist bu kota göre).
   ============================================================ */
export function helikopterYap() {
  const M = malzemeler(), grup = new THREE.Group(); grup.name = 'helikopter';
  const k = new Kurucu();
  const boya = kamuflaj([0x636d4e, 0x464f3a, 0x857a5b], 0.62, [3.55, 2.45, 0.75, -0.95, -1.95, -3.3, -4.7],
    (x, y, z) => (y > 0.35 && x < -1.5 && x > -3.6 ? 0.62 + 0.38 * Math.min(1, (-1.5 - x) / 2.1) : 1));
  const koyu = 0x23261f, gri = 0x4a4d4a;

  /* ---- gövde + kuyruk konisi ---- */
  k.loft([
    [4.62, -0.40, 0.08, 0.08, 0.08, 2.2], [4.48, -0.40, 0.26, 0.22, 0.24, 2.3], [4.0, -0.38, 0.42, 0.34, 0.42, 2.5], [3.3, -0.33, 0.50, 0.38, 0.56, 2.7],
    [2.4, -0.26, 0.55, 0.52, 0.70, 2.9], [1.5, -0.18, 0.62, 0.74, 0.82, 3.1], [0.7, -0.10, 0.70, 0.98, 0.92, 3.3], [-0.5, -0.06, 0.72, 1.02, 0.94, 3.3],
    [-1.5, 0.02, 0.66, 0.92, 0.80, 3.0], [-2.4, 0.18, 0.46, 0.62, 0.50, 2.7], [-3.3, 0.30, 0.31, 0.38, 0.32, 2.4], [-4.6, 0.40, 0.24, 0.28, 0.25, 2.3],
    [-5.9, 0.50, 0.19, 0.24, 0.20, 2.2], [-6.5, 0.58, 0.10, 0.14, 0.12, 2.2]
  ], 'boya', boya, { halka: 36, ara: 8 });

  /* ---- basamaklı kokpitler: cam kabuk + çerçeve ---- */
  const on = [[4.02, -0.10, 0.05, 0.05, 0.02, 2.2], [3.72, -0.06, 0.32, 0.30, 0.02, 2.3], [3.25, -0.02, 0.43, 0.56, 0.02, 2.4], [2.78, 0.04, 0.47, 0.68, 0.02, 2.4], [2.42, 0.10, 0.48, 0.70, 0.02, 2.4]];
  const arka = [[2.46, 0.30, 0.38, 0.50, 0.02, 2.4], [2.18, 0.34, 0.47, 0.74, 0.02, 2.4], [1.70, 0.40, 0.52, 0.86, 0.02, 2.4], [1.20, 0.46, 0.54, 0.84, 0.02, 2.4], [0.78, 0.52, 0.50, 0.66, 0.02, 2.4]];
  for (const K of [on, arka]) {
    k.loft(K, 'cam', 0x7f9fae, { halka: 16, ara: 4, acik: [0, Math.PI] });
    /* çerçeve: enine yaylar + tepe omurgası */
    for (const [i, r] of K.map((_, i) => [i, 0.026]).slice(1)) {
      const [x, y, w, hu] = K[i], P = [];
      for (let j = 0; j <= 10; j++) { const a = (j / 10) * Math.PI, c = Math.cos(a), s = Math.sin(a), e = 2 / 2.4; P.push([x, y + hu * Math.pow(Math.max(0, s), e), w * Math.sign(c) * Math.pow(Math.abs(c), e)]); }
      k.boru(P, r, 'boya', koyu, { s: 5, n: 18 });
    }
    k.boru(K.map(([x, y, , hu]) => [x, y + hu, 0]), 0.022, 'boya', koyu, { s: 5, n: 14 });
    for (const y of [-1, 1]) k.boru(K.slice(1).map(([x, yy, w]) => [x, yy + 0.02, y * w]), 0.030, 'boya', koyu, { s: 5, n: 12 });
  }
  /* mürettebat, koltuk, gösterge */
  for (const [x, y] of [[2.95, 0.02], [1.55, 0.40]]) {
    k.kutu(0.16, 0.62, 0.44, x - 0.30, y + 0.12, 0, 'boya', 0x1b1d1a, { rz: 0.16 });
    k.kure(0.21, x - 0.06, y + 0.05, 0, 'boya', 0x4d5440, { o: [0.8, 1.2, 1.05] });
    k.kure(0.135, x, y + 0.40, 0, 'boya', 0x5b6148, { o: [1.05, 1.05, 0.95] });
    k.kure(0.115, x + 0.052, y + 0.385, 0, 'cam', 0x11161a, { o: [0.95, 0.72, 0.92], s: 10 });
    k.kutu(0.20, 0.18, 0.56, x + 0.42, y - 0.02, 0, 'boya', 0x141613, { rz: -0.3 });
  }

  /* ---- motor nasılları, alıklar, egzozlar ---- */
  for (const y of [-1, 1]) {
    k.loft([[0.95, 0.62, 0.20, 0.20, 0.20, 2.4], [0.72, 0.62, 0.29, 0.29, 0.28, 2.6], [-0.2, 0.62, 0.33, 0.33, 0.32, 2.8], [-1.2, 0.60, 0.30, 0.30, 0.29, 2.6], [-1.85, 0.58, 0.22, 0.22, 0.22, 2.2]], 'boya', boya, { halka: 18, ara: 3, z: y * 0.78 });
    k.silindir(0.20, 0.17, 0.05, 0.965, 0.62, y * 0.78, 'boya', 0x0c0d0c, { rz: Math.PI / 2, s: 18 });
    k.simit(0.205, 0.030, 0.955, 0.62, y * 0.78, 'metal', 0x6c6f6c, { ry: Math.PI / 2, s: 20 });
    k.kure(0.10, 0.99, 0.62, y * 0.78, 'metal', gri, { o: [0.8, 1, 1] });
    k.it(-1.95, 0.66, y * 0.92, -y * 0.5, 0, 0);
    k.silindir(0.215, 0.235, 0.62, -0.18, 0, 0, 'metal', 0x4c423a, { rz: Math.PI / 2, s: 16, acik: true });
    k.silindir(0.19, 0.19, 0.02, -0.30, 0, 0, 'boya', 0x080807, { rz: Math.PI / 2, s: 16 });
    k.simit(0.215, 0.018, -0.49, 0, 0, 'metal', 0x2d2723, { ry: Math.PI / 2 });
    k.cek();
    /* gövde yan ızgarası + basamak */
    for (let i = 0; i < 5; i++) k.kutu(0.40, 0.022, 0.02, -0.35, 0.10 + i * 0.05, y * 0.722, 'boya', 0x15170f);
    k.kutu(0.24, 0.03, 0.12, 2.2, -0.62, y * 0.58, 'metal', gri);
    k.kutu(0.24, 0.03, 0.12, 1.1, -0.72, y * 0.70, 'metal', gri);
  }
  /* şanzıman kaportası */
  k.loft([[1.0, 0.95, 0.10, 0.10, 0.10, 2.3], [0.6, 0.95, 0.36, 0.34, 0.2, 2.5], [-0.1, 0.96, 0.44, 0.44, 0.2, 2.7], [-1.0, 0.92, 0.38, 0.36, 0.2, 2.5], [-2.1, 0.74, 0.20, 0.18, 0.1, 2.3]], 'boya', boya, { halka: 18, ara: 3 });

  /* ---- silah kanatçıkları ---- */
  for (const y of [-1, 1]) {
    k.kanat({ o: [0.62, -0.18, y * 0.60], c: 1.05, t: 0.17 }, { o: [0.42, -0.30, y * 2.25], c: 0.78, t: 0.11 }, 'boya', boya);
    /* roket podu: 19 gözlü */
    k.kutu(0.50, 0.16, 0.07, 0.10, -0.40, y * 1.28, 'boya', koyu);
    k.silindir(0.225, 0.225, 1.45, 0.12, -0.68, y * 1.28, 'boya', 0x4d5440, { rz: Math.PI / 2, s: 20 });
    k.torna([[0, 0], [0.225, 0], [0.20, 0.12], [0, 0.13]], -0.60, -0.68, y * 1.28, 'boya', 0x3c4232, { rz: Math.PI / 2, s: 20 });
    k.silindir(0.215, 0.215, 0.01, 0.852, -0.68, y * 1.28, 'metal', 0x3a3d3a, { rz: Math.PI / 2, s: 20 });
    for (let i = 0; i < 19; i++) { const h = i === 0 ? 0 : i < 7 ? 0.085 : 0.165, a = i < 7 ? (i * Math.PI) / 3 : ((i - 7) * Math.PI) / 6; k.silindir(0.030, 0.030, 0.012, 0.858, -0.68 + Math.sin(a) * h, y * 1.28 + Math.cos(a) * h, 'boya', 0x050505, { rz: Math.PI / 2, s: 8 }); }
    /* dörtlü tanksavar rayı */
    k.kutu(0.50, 0.16, 0.07, 0.06, -0.44, y * 2.0, 'boya', koyu); k.kutu(1.0, 0.07, 0.34, 0.05, -0.54, y * 2.0, 'metal', gri);
    for (const dy of [0, -0.24]) for (const dz of [-0.13, 0.13]) {
      k.silindir(0.075, 0.075, 1.25, 0.10, -0.66 + dy, y * 2.0 + dz, 'boya', 0x3e4433, { rz: Math.PI / 2, s: 10 });
      k.kure(0.075, 0.725, -0.66 + dy, y * 2.0 + dz, 'metal', 0x9aa08c, { s: 10 });
      k.kutu(0.16, 0.20, 0.012, -0.40, -0.66 + dy, y * 2.0 + dz, 'boya', koyu); k.kutu(0.16, 0.012, 0.20, -0.40, -0.66 + dy, y * 2.0 + dz, 'boya', koyu);
    }
    k.kutu(0.50, 0.10, 0.10, 0.10, -0.30, y * 2.27, 'boya', koyu);
  }

  /* ---- burun: dönen gözcü küresi ve üç namlulu top ---- */
  k.silindir(0.16, 0.19, 0.12, 4.35, -0.11, 0, 'boya', koyu, { s: 16 });
  k.kure(0.205, 4.42, 0.06, 0, 'boya', 0x2a2d26, { s: 18 });
  k.silindir(0.085, 0.085, 0.04, 4.60, 0.09, 0.055, 'cam', 0x31505f, { rz: Math.PI / 2, s: 14 }); k.silindir(0.050, 0.050, 0.04, 4.605, 0.05, -0.085, 'cam', 0x6a2a22, { rz: Math.PI / 2, s: 12 });
  k.silindir(0.24, 0.20, 0.24, 3.45, -0.94, 0, 'boya', koyu, { s: 18 }); k.kutu(0.62, 0.16, 0.20, 3.60, -1.04, 0, 'metal', 0x33352f);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; k.silindir(0.019, 0.019, 1.15, 4.35, -1.04 + Math.sin(a) * 0.045, Math.cos(a) * 0.045, 'metal', 0x2a2b2a, { rz: Math.PI / 2, s: 8 }); }
  for (const x of [4.15, 4.6, 4.88]) k.silindir(0.075, 0.075, 0.035, x, -1.04, 0, 'metal', 0x202120, { rz: Math.PI / 2, s: 12 });

  /* ---- iniş takımı ---- */
  for (const y of [-1, 1]) {
    k.cubuk([1.25, -0.62, y * 0.52], [1.15, -1.02, y * 0.98], 0.062, 'metal', gri, { s: 8 }); k.cubuk([0.70, -0.70, y * 0.55], [1.12, -1.03, y * 0.95], 0.038, 'metal', gri);
    k.cubuk([1.15, -1.06, y * 0.90], [1.15, -1.06, y * 1.24], 0.040, 'metal', 0x8b8e8a);
    k.simit(0.200, 0.105, 1.15, -1.075, y * 1.13, 'lastik', 0x191a18, { s: 20, k: 9 }); k.silindir(0.155, 0.155, 0.12, 1.15, -1.075, y * 1.13, 'metal', 0x676b62, { rx: Math.PI / 2, s: 14 });
  }
  k.cubuk([-5.15, 0.24, 0], [-5.55, -0.96, 0], 0.050, 'metal', gri, { s: 8 }); k.cubuk([-4.75, 0.16, 0], [-5.42, -0.62, 0], 0.030, 'metal', gri);
  k.simit(0.130, 0.075, -5.62, -1.175, 0, 'lastik', 0x191a18, { s: 16, k: 8 }); k.silindir(0.10, 0.10, 0.09, -5.62, -1.175, 0, 'metal', 0x676b62, { rx: Math.PI / 2 });

  /* ---- kuyruk: dümen, yatay kanat ---- */
  k.kanat({ o: [-5.55, 0.62, 0], c: 1.25, t: 0.17, n: [0, 0, 1] }, { o: [-6.55, 2.45, 0], c: 0.72, t: 0.10, n: [0, 0, 1] }, 'boya', boya);
  k.kanat({ o: [-5.85, 0.45, 0], c: 0.70, t: 0.12, n: [0, 0, 1] }, { o: [-6.25, -0.15, 0], c: 0.42, t: 0.07, n: [0, 0, 1] }, 'boya', boya);
  for (const y of [-1, 1]) k.kanat({ o: [-4.95, 0.46, y * 0.18], c: 0.70, t: 0.11 }, { o: [-5.10, 0.48, y * 1.35], c: 0.50, t: 0.07 }, 'boya', boya);
  k.kure(0.20, -6.72, 1.72, 0.05, 'boya', koyu, { o: [1.5, 0.9, 0.8] });
  /* antenler, ikaz alıcıları, tel kesici */
  k.kanat({ o: [-2.6, 0.78, 0], c: 0.30, t: 0.03, n: [0, 0, 1] }, { o: [-2.85, 1.18, 0], c: 0.16, t: 0.02, n: [0, 0, 1] }, 'boya', koyu); k.cubuk([-3.9, 0.66, 0], [-4.3, 1.35, 0], 0.010, 'boya', koyu);
  k.kanat({ o: [2.35, 0.86, 0], c: 0.34, t: 0.03, n: [0, 0, 1] }, { o: [2.55, 1.20, 0], c: 0.10, t: 0.02, n: [0, 0, 1] }, 'boya', koyu);
  for (const y of [-1, 1]) { k.kure(0.075, 3.6, -0.46, y * 0.50, 'boya', koyu); k.kure(0.075, -2.9, 0.42, y * 0.38, 'boya', koyu); for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) k.kutu(0.05, 0.05, 0.02, -3.0 - j * 0.07, 0.16 + i * 0.07, y * (0.348 - j * 0.004), 'metal', 0x8e9288); }

  k.bitir(grup, M, { ad: 'heli' });
  for (const y of [-1, 1]) { yaziEkle(grup, 'HUDUT  06', '#c9c6b0', 1.55, 0.29, -3.95, 0.38, y * 0.305, y > 0 ? 0 : Math.PI); }

  /* ---- ana rotor ---- */
  const pervane = new THREE.Group(); pervane.position.set(-0.10, 1.42, 0);
  const r = new Kurucu();
  r.silindir(0.085, 0.11, 0.52, 0, 0.12, 0, 'metal', 0x565955); r.silindir(0.22, 0.22, 0.05, 0, 0.06, 0, 'metal', gri, { s: 16 });
  r.silindir(0.27, 0.27, 0.13, 0, 0.36, 0, 'metal', 0x3a3d39, { s: 16 }); r.torna([[0, 0.10], [0.13, 0.07], [0.20, 0], [0, 0]], 0, 0.42, 0, 'boya', koyu);
  for (let i = 0; i < 4; i++) {
    r.it(0, 0.36, 0, (i * Math.PI) / 2);
    r.kutu(0.62, 0.10, 0.17, 0.44, 0, 0, 'metal', 0x444743); r.cubuk([0.20, -0.30, 0.13], [0.55, -0.02, 0.13], 0.020, 'metal', 0x7d807a);
    /* pal: profilli, uca doğru hafif sarkık */
    const S = [[0.72, 0.10, 0], [1.15, 0.36, 0.004], [3.0, 0.36, -0.03], [4.82, 0.36, -0.10], [4.84, 0.36, -0.10], [5.08, 0.34, -0.11], [5.10, 0.34, -0.11], [5.35, 0.24, -0.125]], P = [], I = [];
    for (const [x, c, y] of S) for (const [t, h] of [[-0.30, 0], [-0.05, 0.024], [0.35, 0.014], [0.70, 0], [0.35, -0.010], [-0.05, -0.016]]) P.push(x, y + h, t * c);
    for (let q = 0; q < S.length - 1; q++) for (let j = 0; j < 6; j++) { const a = q * 6 + j, b = q * 6 + (j + 1) % 6; I.push(a, b, b + 6, a, b + 6, a + 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    r.ekle(g, 'pal', (x) => renkAl(x > 5.09 ? 0xc9a83a : x > 4.83 ? 0x9a2f22 : 0x1f221d));
    r.cek();
  }
  const palMal = M.pal ??= kurucuMalzeme(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.1, side: THREE.DoubleSide }));
  r.bitir(pervane, { ...M, pal: palMal }, { ad: 'rotor' });
  /* hızlı dönerken görülen bulanık disk */
  const diskDoku = (() => {
    const t = document.createElement('canvas'); t.width = t.height = 256; const c = t.getContext('2d');
    const g = c.createRadialGradient(128, 128, 8, 128, 128, 128); g.addColorStop(0, 'rgba(20,22,20,.10)'); g.addColorStop(0.2, 'rgba(24,26,24,.34)'); g.addColorStop(0.90, 'rgba(30,32,30,.24)'); g.addColorStop(0.93, 'rgba(200,170,70,.34)'); g.addColorStop(0.985, 'rgba(200,170,70,.20)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(t);
  })();
  const disk = new THREE.Mesh(new THREE.CircleGeometry(5.4, 40), new THREE.MeshBasicMaterial({ map: diskDoku, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  disk.rotation.x = -Math.PI / 2; disk.position.y = 0.33; disk.visible = false; pervane.add(disk);
  grup.add(pervane);

  /* ---- kuyruk rotoru ---- */
  const kuyrukPervane = new THREE.Group(); kuyrukPervane.position.set(-6.72, 1.72, 0.30);
  const q = new Kurucu(); q.silindir(0.10, 0.12, 0.20, 0, 0, -0.04, 'metal', gri, { rx: Math.PI / 2 });
  for (let i = 0; i < 4; i++) { q.it(0, 0, 0, 0, 0, (i * Math.PI) / 2); q.kutu(0.80, 0.15, 0.022, 0.52, 0, 0.03, 'boya', 0x1f221d, { rx: 0.22 }); q.kutu(0.10, 0.152, 0.024, 0.87, 0, 0.03, 'boya', 0xc9a83a, { rx: 0.22 }); q.cek(); }
  q.bitir(kuyrukPervane, M, { ad: 'krotor' }); grup.add(kuyrukPervane);

  const isiklar = [lamba(grup, 0xff3322, 0.055, 0.10, -0.30, -2.36), lamba(grup, 0x33ff55, 0.055, 0.10, -0.30, 2.36), lamba(grup, 0xffffff, 0.05, -6.95, 1.2, 0), lamba(grup, 0xff4030, 0.06, -1.2, 1.34, 0)];
  return { grup, pervane, kuyrukPervane, disk, isiklar, paller: pervane.children.filter((c) => c.name === 'rotor-pal'), roketNoktalari: [new THREE.Vector3(0.9, -0.68, -1.28), new THREE.Vector3(0.9, -0.68, 1.28)] };
}

/* ============================================================
   SAVAŞ UÇAĞI
   ============================================================ */
export function ucakYap() {
  const M = malzemeler(), grup = new THREE.Group(); grup.name = 'ucak';
  const k = new Kurucu();
  const boya = kamuflaj([0x7d868c, 0x626c73, 0x8f979b], 0.34, [5.4, 4.2, 2.6, 0.9, -0.8, -2.6, -4.4, -5.9], (x) => (x < -5.6 ? 0.72 : 1));
  const koyu = 0x34393c;

  k.loft([
    [8.1, -0.02, 0.02, 0.02, 0.02, 2], [7.6, -0.02, 0.15, 0.15, 0.15, 2], [6.7, 0, 0.34, 0.34, 0.36, 2.1], [5.5, 0.06, 0.52, 0.50, 0.56, 2.3], [4.2, 0.12, 0.62, 0.62, 0.70, 2.5],
    [2.6, 0.14, 0.74, 0.72, 0.80, 2.7], [0.6, 0.12, 0.88, 0.78, 0.82, 2.8], [-1.6, 0.10, 0.92, 0.74, 0.78, 2.8], [-3.6, 0.10, 0.84, 0.68, 0.70, 2.6], [-5.4, 0.12, 0.68, 0.60, 0.60, 2.3], [-6.5, 0.12, 0.56, 0.54, 0.54, 2.1]
  ], 'boya', boya, { halka: 36, ara: 8 });
  k.silindir(0.012, 0.02, 0.8, 8.4, -0.02, 0, 'metal', 0x9a9d9c, { rz: -Math.PI / 2, s: 6 });
  /* hava alığı */
  k.loft([[3.55, -0.92, 0.46, 0.30, 0.36, 3.2], [2.9, -0.86, 0.52, 0.36, 0.40, 3.2], [1.2, -0.70, 0.58, 0.40, 0.42, 3], [-1.2, -0.52, 0.56, 0.30, 0.36, 2.8], [-3.2, -0.34, 0.36, 0.2, 0.26, 2.4]], 'boya', boya, { halka: 22, ara: 3, uc: false });
  k.loft([[3.54, -0.92, 0.43, 0.27, 0.33, 3.2], [3.0, -0.88, 0.38, 0.24, 0.28, 3]], 'boya', 0x070808, { halka: 22, ara: 1 });
  k.kutu(0.75, 0.10, 0.70, 3.25, -0.60, 0, 'boya', koyu);
  /* kabarcık kanopi */
  const kan = [[5.35, 0.42, 0.06, 0.05, 0.02, 2.1], [4.9, 0.46, 0.34, 0.36, 0.02, 2.1], [4.1, 0.54, 0.44, 0.60, 0.02, 2.1], [3.2, 0.62, 0.44, 0.58, 0.02, 2.1], [2.3, 0.70, 0.34, 0.36, 0.02, 2.1], [1.7, 0.76, 0.14, 0.14, 0.02, 2.1]];
  k.loft(kan, 'cam', 0x6b7f86, { halka: 16, ara: 5, acik: [0, Math.PI] });
  for (const y of [-1, 1]) k.boru(kan.map(([x, yy, w]) => [x, yy + 0.02, y * w]), 0.035, 'boya', koyu, { s: 5, n: 20 });
  { const P = []; for (let j = 0; j <= 10; j++) { const a = (j / 10) * Math.PI; P.push([4.62, 0.48 + 0.47 * Math.sin(a), 0.385 * Math.cos(a)]); } k.boru(P, 0.030, 'boya', koyu, { s: 5, n: 16 }); }
  k.kutu(0.30, 0.95, 0.46, 3.20, 0.62, 0, 'boya', 0x1b1d1e, { rz: 0.35 }); k.kure(0.20, 3.62, 0.60, 0, 'boya', 0x4d5440, { o: [0.8, 1.2, 1.1] }); k.kure(0.15, 3.68, 0.92, 0, 'boya', 0xb9bbb5); k.kure(0.125, 3.745, 0.90, 0, 'boya', 0x111315, { o: [0.9, 0.7, 0.95] });

  /* kanatlar, kök uzantısı, yatay ve dikey dümenler */
  for (const y of [-1, 1]) {
    k.kanat({ o: [4.0, 0.10, y * 0.52], c: 4.0, t: 0.10 }, { o: [1.7, 0.10, y * 1.28], c: 2.2, t: 0.08 }, 'boya', boya);
    k.kanat({ o: [1.9, 0.10, y * 0.80], c: 4.5, t: 0.26 }, { o: [-1.15, 0.06, y * 4.75], c: 1.15, t: 0.07 }, 'boya', boya);
    k.kanat({ o: [-4.5, 0.06, y * 0.62], c: 2.3, t: 0.13 }, { o: [-6.15, -0.02, y * 2.75], c: 0.85, t: 0.05 }, 'boya', boya);
    k.kanat({ o: [-4.7, -0.42, y * 0.34], c: 1.2, t: 0.06, n: [0, 0.3, 1] }, { o: [-5.2, -1.02, y * 0.62], c: 0.6, t: 0.03, n: [0, 0.3, 1] }, 'boya', boya);
    /* kanatçık ayrım çizgileri */
    k.kutu(0.03, 0.03, 2.3, -1.55, 0.155, y * 2.55, 'boya', 0x2b3033, { ry: y * 0.13 });
    /* uç füzesi + iki pilon */
    const fuze = (x, yy, z, b) => {
      k.silindir(0.065, 0.065, b, x, yy, z, 'boya', 0xc9cbc6, { rz: Math.PI / 2, s: 10 }); k.torna([[0, 0.26], [0.045, 0.12], [0.065, 0]], x + b / 2, yy, z, 'metal', 0x6d7273, { rz: -Math.PI / 2, s: 10 });
      for (const [dx, h] of [[b * 0.30, 0.17], [-b * 0.42, 0.22]]) { k.kutu(0.24, h * 2, 0.014, x + dx, yy, z, 'boya', 0x7a8082, { rx: Math.PI / 4 }); k.kutu(0.24, h * 2, 0.014, x + dx, yy, z, 'boya', 0x7a8082, { rx: -Math.PI / 4 }); }
      k.silindir(0.067, 0.067, 0.06, x + b * 0.12, yy, z, 'boya', 0xc9a83a, { rz: Math.PI / 2, s: 10 });
    };
    fuze(-1.55, 0.06, y * 4.86, 2.7);
    k.kutu(1.4, 0.30, 0.08, -0.70, -0.10, y * 3.35, 'boya', koyu); fuze(-0.60, -0.32, y * 3.35, 2.6);
    k.kutu(1.8, 0.36, 0.10, -0.30, -0.12, y * 2.15, 'boya', koyu);
    k.loft([[1.9, -0.55, 0.03, 0.03, 0.03, 2], [1.2, -0.55, 0.22, 0.22, 0.22, 2], [-0.6, -0.55, 0.27, 0.27, 0.27, 2], [-1.9, -0.55, 0.12, 0.12, 0.12, 2], [-2.3, -0.55, 0.02, 0.02, 0.02, 2]], 'boya', 0x6c757a, { halka: 14, ara: 3, z: y * 2.15 });
  }
  k.kanat({ o: [-2.9, 0.72, 0], c: 3.3, t: 0.20, n: [0, 0, 1] }, { o: [-5.55, 3.15, 0], c: 1.15, t: 0.07, n: [0, 0, 1] }, 'boya', boya);
  k.kutu(0.34, 0.16, 0.12, -6.55, 2.35, 0, 'boya', koyu); k.loft([[-4.6, 0.72, 0.13, 0.20, 0.1, 2.4], [-6.6, 0.76, 0.16, 0.18, 0.1, 2.4], [-7.0, 0.76, 0.05, 0.06, 0.05, 2.2]], 'boya', boya, { halka: 12, ara: 2 });
  /* egzoz: yapraklar + kızgın iç */
  for (let i = 0; i < 18; i++) { k.it(-6.45, 0.12, 0, 0, (i / 18) * Math.PI * 2, 0); k.kutu(0.95, 0.03, 0.195, -0.42, 0.50, 0, 'metal', i % 2 ? 0x4a4541 : 0x5b554f, { rz: 0.13 }); k.cek(); }
  k.silindir(0.44, 0.48, 0.10, -6.60, 0.12, 0, 'boya', 0x120c08, { rz: Math.PI / 2, s: 20 });
  k.bitir(grup, M, { ad: 'ucak' });
  for (const y of [-1, 1]) yaziEkle(grup, 'TA-07', '#2b3033', 1.3, 0.24, -4.75, 1.55, y * 0.115, y > 0 ? 0 : Math.PI);

  /* art yakıcı: iç içe iki alev */
  const alev = new THREE.Group(); alev.position.set(-6.9, 0.12, 0);
  for (const [r, b, renk, o] of [[0.40, 3.4, 0xff8a3a, 0.40], [0.26, 2.3, 0x9fd4ff, 0.75]]) {
    const a = new THREE.Mesh(new THREE.ConeGeometry(r, b, 14, 1, true), new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    a.rotation.z = Math.PI / 2; a.position.x = -b / 2; alev.add(a);
  }
  grup.add(alev);
  lamba(grup, 0xff3322, 0.07, -0.9, 0.08, -4.95); lamba(grup, 0x33ff55, 0.07, -0.9, 0.08, 4.95); lamba(grup, 0xffffff, 0.06, -7.05, 0.80, 0);
  return { grup, alev };
}

/** Güdümlü füze (havuzdan kullanılır). */
export function fuzeYap() {
  const M = malzemeler(), g = new THREE.Group(), k = new Kurucu();
  k.silindir(0.11, 0.11, 1.7, 0, 0, 0, 'boya', 0xb9bcb6, { rz: Math.PI / 2, s: 12 }); k.torna([[0, 0.42], [0.075, 0.2], [0.11, 0]], 0.85, 0, 0, 'metal', 0x3c4042, { rz: -Math.PI / 2, s: 12 });
  k.silindir(0.113, 0.113, 0.09, 0.45, 0, 0, 'boya', 0xc9a83a, { rz: Math.PI / 2, s: 12 }); k.silindir(0.113, 0.113, 0.07, -0.1, 0, 0, 'boya', 0x8a2f22, { rz: Math.PI / 2, s: 12 });
  for (const rx of [Math.PI / 4, -Math.PI / 4]) { k.kutu(0.30, 0.56, 0.018, -0.66, 0, 0, 'boya', 0x55595a, { rx }); k.kutu(0.20, 0.38, 0.016, 0.30, 0, 0, 'boya', 0x55595a, { rx }); }
  k.bitir(g, M, { ad: 'fuze', golge: false });
  const itki = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.3, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  itki.rotation.z = Math.PI / 2; itki.position.x = -1.5; g.add(itki);
  return { grup: g, itki };
}

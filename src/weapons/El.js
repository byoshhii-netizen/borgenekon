/* ============================================================
   El.js — BİRİNCİ ŞAHIS KOLLARI

   Eller eskiden üst üste dizilmiş küre ve kapsüllerdi; bilekte
   kesik bitiyor, havada duran bir eldiven gibi görünüyordu.
   Üstelik sağ elin başparmağı ters taraftaydı.

   Burada el ve önkol tek bir yontulmuş, kemikli ağdır:
     · parmaksız askerî eldiven, açıkta parmak uçları ve tırnak
     · kamuflajlı kol yeni, manşet, cırt kayışı, sol bilekte saat
     · 3 boğumlu dört parmak, karşılanan başparmak
   Önkol HER KAREDE ekranın dışındaki dirseğe bağlanır (kolBagla):
   el nereye giderse gitsin kol kadrajın içinde kesik bitmez.

   Yerel eksen: +X parmak yönü, +Y elin sırtı, avuç -Y'ye bakar.
   Sağ elde başparmak -Z tarafındadır; sol el onun aynasıdır.
   ============================================================ */

import * as THREE from 'three';
import { S, yont, parca, yumusak, sik } from '../core/Yontu.js';
import { bedenYuzeyi } from '../core/Yuzey.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------------- kemikler ---------------- */
const BILEK = V(-0.054, 0, 0);
/* [kök, boğum boyları, yarıçap, yana açılım] — sağ el; işaretten serçeye */
const PARMAK = [
  { k: V(0.036, 0.0035, -0.0285), b: [0.040, 0.0245, 0.0205], r: 0.0090, a: 0.075 },
  { k: V(0.0395, 0.0055, -0.0092), b: [0.044, 0.0280, 0.0215], r: 0.0093, a: 0.012 },
  { k: V(0.0365, 0.0045, 0.0098), b: [0.041, 0.0265, 0.0210], r: 0.0088, a: -0.050 },
  { k: V(0.0290, 0.0010, 0.0275), b: [0.033, 0.0195, 0.0185], r: 0.0077, a: -0.125 }
];
/* başparmak: kök, avuç kemiği, iki boğum (uç noktaları) */
const BAS = [V(-0.032, -0.006, -0.021), V(0.002, -0.011, -0.044), V(0.029, -0.0105, -0.0575), V(0.0525, -0.0085, -0.0635)];
const BAS_R = [0.0150, 0.0118, 0.0106, 0.0090];

/* kemik sırası: 0 önkol, 1 avuç, 2.. parmaklar (4x3), 14..16 başparmak */
const NO = { kol: 0, avuc: 1, parmak: (i, k) => 2 + i * 3 + k, bas: (k) => 14 + k };

/** Kemiğin +X'i yon, +Y'si ust'e yakın duracak dönüş. */
function duzen(yon, ust) {
  const x = yon.clone().normalize(), z = V(0, 0, 0).crossVectors(x, ust).normalize();
  const y = V(0, 0, 0).crossVectors(z, x);
  return new THREE.Matrix4().makeBasis(x, y, z);
}

function dinlenmeMatrisleri() {
  const M = [];
  M[NO.kol] = new THREE.Matrix4().setPosition(BILEK);
  M[NO.avuc] = new THREE.Matrix4();
  PARMAK.forEach((p, i) => {
    const yon = V(Math.cos(p.a), 0, -Math.sin(p.a));
    let u = p.k.clone();
    p.b.forEach((boy, k) => {
      M[NO.parmak(i, k)] = duzen(yon, V(0, 1, 0)).setPosition(u);
      u = u.clone().addScaledVector(yon, boy);
    });
  });
  /* Başparmağın +Y'si avucun ortasına bakar: +Z dönüşü = kapanma. */
  const icer = V(0.35, -0.62, 0.70);
  for (let k = 0; k < 3; k++) {
    M[NO.bas(k)] = duzen(V(0, 0, 0).subVectors(BAS[k + 1], BAS[k]), icer).setPosition(BAS[k]);
  }
  return M;
}

/* ---------------- renk bölgeleri ---------------- */
const B = { ten: 0, eldiven: 1, sirt: 2, avuc: 3, ped: 4, kayis: 5, yen: 6, manset: 7, tirnak: 8, saat: 9, ekran: 10, dikis: 11, kadran: 12 };
const RENK = {
  [B.ten]: [0xc08d68, 0.62], [B.eldiven]: [0x5a5f49, 0.9], [B.sirt]: [0x474d3a, 0.92], [B.avuc]: [0x6d5a43, 0.88],
  [B.ped]: [0x1d1f1a, 0.55], [B.kayis]: [0x24261f, 0.8], [B.yen]: [0x747a5c, 0.95], [B.manset]: [0x5d6349, 0.95],
  [B.tirnak]: [0xcf9f86, 0.38], [B.saat]: [0x17181a, 0.45], [B.ekran]: [0x7f9a86, 0.2], [B.dikis]: [0x767c5e, 0.95], [B.kadran]: [0x0d1512, 0.25]
};

/* ---------------- yontma ---------------- */
function avucParcalari() {
  const p = [], k = 0.012;
  PARMAK.forEach((f) => {
    p.push({ f: S.kapsul(-0.050, 0.001, f.k.z * 0.52, f.k.x - 0.003, f.k.y - 0.0015, f.k.z * 0.97, 0.0135, f.r * 1.42), k, b: B.eldiven });
  });
  p.push({ f: S.elips(-0.006, -0.002, 0.001, 0.046, 0.0132, 0.034), k, b: B.eldiven });
  /* tenar + hipotenar yastıkları */
  p.push({ f: S.kapsul(-0.036, -0.0065, -0.014, 0.000, -0.0105, -0.039, 0.0158, 0.0138), k: 0.014, b: B.eldiven });
  p.push({ f: S.kapsul(-0.038, -0.0065, 0.018, 0.012, -0.0075, 0.0255, 0.0126, 0.0104), k: 0.012, b: B.eldiven });
  /* bilek */
  p.push({ f: S.elips(-0.062, -0.0005, 0, 0.030, 0.0185, 0.0245), k: 0.014, b: B.eldiven });
  /* avuç takviyesi, el sırtı plakası, boğum koruması */
  p.push({ f: S.elips(-0.004, -0.0125, 0.002, 0.031, 0.0045, 0.025), k: 0.004, b: B.avuc, on: 0.0016 });
  p.push({ f: S.elips(-0.012, 0.0125, 0.000, 0.026, 0.0052, 0.0235), k: 0.004, b: B.sirt, on: 0.0012 });
  p.push({ f: S.kapsul(0.0355, 0.0135, -0.0275, 0.0385, 0.0152, -0.0085, 0.0068, 0.0074), k: 0.003, b: B.ped, on: 0.001 });
  p.push({ f: S.kapsul(0.0385, 0.0152, -0.0085, 0.0355, 0.0140, 0.0100, 0.0074, 0.0068), k: 0.003, b: B.ped, on: 0.001 });
  p.push({ f: S.kapsul(0.0355, 0.0140, 0.0100, 0.0285, 0.0098, 0.0265, 0.0068, 0.0058), k: 0.003, b: B.ped, on: 0.001 });
  /* bilek kayışı + tokası */
  p.push({ f: S.don(S.bant(-0.066, -0.0005, 0, 0.0208, 0.0262, 0.0072, 0.0025), -0.066, -0.0005, 0, 0, Math.PI / 2), k: 0.002, b: B.kayis, on: 0.001 });
  p.push({ f: S.kutu(-0.066, 0.0215, 0.004, 0.0085, 0.0030, 0.0105, 0.0016), k: 0.002, b: B.ped, on: 0.001 });
  return p;
}

function parmakParcalari(i) {
  const f = PARMAK[i], c = Math.cos(f.a), s = -Math.sin(f.a), p = [];
  const n = (t, y = 0) => [f.k.x + c * t, f.k.y + y, f.k.z + s * t];
  const [a, b, d] = f.b, r = f.r, T = a + b + d;
  /* ten: üç boğum + eklem şişleri + uç yastığı */
  p.push({ f: S.kapsul(...n(a * 0.5), ...n(a), r * 0.94, r * 0.93), k: 0.006, b: B.ten });
  p.push({ f: S.kapsul(...n(a), ...n(a + b), r * 0.92, r * 0.82), k: 0.006, b: B.ten });
  p.push({ f: S.kapsul(...n(a + b), ...n(T - r * 0.70), r * 0.82, r * 0.66), k: 0.006, b: B.ten });
  /* eklemler yanlara hafif şişer; et yastıkları avuç tarafında, boğum aralarında */
  p.push({ f: S.elips(...n(a, 0.0006), 0.0085, r * 0.95, r * 0.99), k: 0.006, b: B.ten });
  p.push({ f: S.elips(...n(a + b, 0.0004), 0.0068, r * 0.84, r * 0.88), k: 0.006, b: B.ten });
  p.push({ f: S.elips(...n(a + b * 0.52, -r * 0.30), b * 0.36, r * 0.72, r * 0.80), k: 0.005, b: B.ten });
  p.push({ f: S.elips(...n(T - 0.0092, -r * 0.20), 0.0088, r * 0.66, r * 0.74), k: 0.005, b: B.ten });
  /* eldiven parmağı: ilk boğumu örter, ağzı dikişli */
  const g = a * 0.93;
  p.push({ f: S.kapsul(...n(-0.008, -0.001), ...n(g - r * 0.9), r * 1.36, r * 1.17), k: 0.0015, b: B.eldiven, on: 0.0004 });
  p.push({ f: S.don(S.bant(...n(g), r * 1.12, r * 1.12, 0.0022, 0.0013), ...n(g), 0, Math.PI / 2), k: 0.001, b: B.dikis, on: 0.0008 });
  p.push({ f: S.elips(...n(a * 0.45, r * 0.98), 0.0105, 0.0034, r * 0.72), k: 0.002, b: B.sirt, on: 0.0008 });
  return p;
}

function basParcalari() {
  const p = [], [a, b, c, d] = BAS, [r0, r1, r2, r3] = BAS_R;
  const ara = (u, v, t) => V(0, 0, 0).lerpVectors(u, v, t).toArray();
  p.push({ f: S.kapsul(...b.toArray(), ...c.toArray(), r1 * 0.96, r2), k: 0.005, b: B.ten });
  p.push({ f: S.kapsul(...c.toArray(), ...ara(c, d, 0.72), r2, r3 * 0.96), k: 0.005, b: B.ten });
  p.push({ f: S.elips(...c.toArray(), 0.0085, 0.0110, 0.0106), k: 0.004, b: B.ten });
  p.push({ f: S.elips(...ara(c, d, 0.66), 0.0120, 0.0088, 0.0102), k: 0.004, b: B.ten });
  p.push({ f: S.kapsul(...ara(a, b, 0.55), ...ara(b, c, 0.42), r0 * 1.02, r1 * 1.17), k: 0.003, b: B.eldiven, on: 0.0004 });
  const h = V(0, 0, 0).lerpVectors(b, c, 0.72), y = V(0, 0, 0).subVectors(c, b).normalize();
  /* ağız dikişi: boğum ekseni çevresinde ince halka */
  p.push({ f: (x, yy, z) => {
    const px = x - h.x, py = yy - h.y, pz = z - h.z, t = px * y.x + py * y.y + pz * y.z;
    const q = Math.hypot(px - t * y.x, py - t * y.y, pz - t * y.z) - r1 * 1.10;
    return Math.hypot(Math.max(q, 0), Math.max(Math.abs(t) - 0.0022, 0)) + Math.min(Math.max(q, Math.abs(t) - 0.0022), 0) - 0.0013;
  }, k: 0.001, b: B.dikis, on: 0.0008 });
  return p;
}

function kolParcalari() {
  const yen = S.kirisik(S.kapsul(-0.112, 0, 0, -0.43, -0.004, 0.002, 0.0345, 0.052), 0.0022, 62);
  const k2 = S.kirisik(S.kapsul(-0.150, 0.003, 0.004, -0.36, 0, 0, 0.0375, 0.050), 0.0030, 41);
  return [
    { f: yen, k: 0.008, b: B.yen },
    { f: k2, k: 0.010, b: B.yen },
    { f: S.don(S.bant(-0.094, 0, 0, 0.0300, 0.0345, 0.0125, 0.0030), -0.094, 0, 0, 0, Math.PI / 2), k: 0.004, b: B.manset, on: 0.001 },
    { f: S.kutu(-0.095, 0.0008, 0.0355, 0.010, 0.0125, 0.0035, 0.002), k: 0.002, b: B.dikis, on: 0.001 },
    { f: S.elips(-0.080, 0, 0, 0.018, 0.0255, 0.0300), k: 0.002, b: B.manset, oy: true }
  ];
}

/* ---------------- birleştirme ve kemik ağırlığı ---------------- */
let ORTAK = null;       // {sag, sol} geometriler
let MALZEME = null;

function agirlikVer(m, tur, i) {
  const n = m.pos.length / 3, ix = new Uint8Array(n * 4), w = new Float32Array(n * 4);
  const yaz = (v, liste) => {
    let t = 0;
    for (const a of liste) t += a[1];
    liste.slice(0, 4).forEach(([k, g], q) => { ix[v * 4 + q] = k; w[v * 4 + q] = g / t; });
  };
  for (let v = 0; v < n; v++) {
    const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2];
    if (tur === 'kol') { yaz(v, [[NO.kol, 1]]); continue; }
    if (tur === 'avuc') {
      const k = yumusak(-0.040, -0.074, x), l = [[NO.avuc, 1 - k], [NO.kol, k]];
      /* başparmak yastığı kök kemiğiyle birlikte oynar */
      const t = yumusak(-0.016, -0.040, z) * yumusak(-0.050, -0.022, x) * yumusak(0.030, 0.008, x) * yumusak(0.010, -0.002, y);
      if (t > 0.01) { l[0][1] *= 1 - t * 0.85; l.push([NO.bas(0), t * 0.85 * (1 - k)]); }
      /* boğum: parmak kıvrılınca eldiven de gerilsin */
      PARMAK.forEach((f, q) => {
        if (Math.abs(z - f.k.z) > 0.0098) return;
        const b = yumusak(-0.004, 0.012, x - f.k.x) * 0.5;
        if (b > 0.01) { l[0][1] *= 1 - b; l.push([NO.parmak(q, 0), b]); }
      });
      yaz(v, l.filter((a) => a[1] > 0.004));
      continue;
    }
    if (tur === 'parmak') {
      const f = PARMAK[i], t = (x - f.k.x) * Math.cos(f.a) - (z - f.k.z) * Math.sin(f.a), [a, b] = f.b;
      const e0 = yumusak(-0.011, 0.006, t), e1 = yumusak(a - 0.0065, a + 0.0065, t), e2 = yumusak(a + b - 0.0055, a + b + 0.0055, t);
      yaz(v, [[NO.avuc, 1 - e0], [NO.parmak(i, 0), e0 * (1 - e1)], [NO.parmak(i, 1), e1 * (1 - e2)], [NO.parmak(i, 2), e2]].filter((q) => q[1] > 0.004));
      continue;
    }
    /* başparmak */
    const pr = (u, d) => ((x - u.x) * d.x + (y - u.y) * d.y + (z - u.z) * d.z);
    const d1 = V(0, 0, 0).subVectors(BAS[2], BAS[1]).normalize(), d2 = V(0, 0, 0).subVectors(BAS[3], BAS[2]).normalize();
    const e1 = yumusak(-0.007, 0.007, pr(BAS[1], d1)), e2 = yumusak(-0.006, 0.006, pr(BAS[2], d2));
    yaz(v, [[NO.bas(0), 1 - e1], [NO.bas(1), e1 * (1 - e2)], [NO.bas(2), e2]].filter((q) => q[1] > 0.004));
  }
  return { ...m, ix, w };
}

const gurultu = (x, y, z) => {
  const h = (a, b, c) => { const t = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return t - Math.floor(t); };
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h(i, j, k), h(i + 1, j, k), u), l(h(i, j + 1, k), h(i + 1, j + 1, k), u), v),
    l(l(h(i, j, k + 1), h(i + 1, j, k + 1), u), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w);
};

function renklendir(m, tenK = null) {
  const n = m.pos.length / 3, renk = new Float32Array(n * 3), yz = new Float32Array(n * 2), c = new THREE.Color();
  for (let v = 0; v < n; v++) {
    const [h, puruz] = RENK[m.bol[v]] ?? RENK[0];
    const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2];
    c.setHex(h);
    let g = 0.55 + 0.45 * m.ao[v];
    if (m.bol[v] === B.yen || m.bol[v] === B.manset) {
      /* kamuflaj: üç tonlu, sert kenarlı lekeler */
      const a = gurultu(x * 27 + 5, y * 34, z * 34) * 0.65 + gurultu(x * 61, y * 70 + 3, z * 70) * 0.35;
      const b = gurultu(x * 31 + 40, y * 38 + 9, z * 38) * 0.65 + gurultu(x * 74, y * 80, z * 80 + 7) * 0.35;
      if (b > 0.60) c.setHex(0xa39e78); else if (a > 0.56) c.setHex(0x71604a); else if (a < 0.40) c.setHex(0x454d38);
    } else if (m.bol[v] === B.ten) {
      /* eklem kızarıklığı ve avuç tarafı solgunluğu */
      const t = gurultu(x * 160, y * 160, z * 160) - 0.5;
      c.r *= 1 + t * 0.08; c.g *= 1 + t * 0.12 - (m.nor[v * 3 + 1] > 0.5 ? 0.03 : 0); c.b *= 1 + t * 0.12;
      tenK?.(c, x, y, z, m.nor[v * 3 + 1]);
    } else g *= 0.93 + gurultu(x * 220, y * 220, z * 220) * 0.14;
    renk[v * 3] = c.r * g; renk[v * 3 + 1] = c.g * g; renk[v * 3 + 2] = c.b * g;
    yz[v * 2 + 1] = puruz;
  }
  return { ...m, renk, yz };
}

function topla(L, ayna) {
  let n = 0, t = 0;
  for (const m of L) { n += m.pos.length / 3; t += m.ind.length; }
  const g = new THREE.BufferGeometry(), al = (k, b, T = Float32Array) => {
    const d = new T(n * b); let o = 0;
    for (const m of L) { d.set(m[k], o); o += m[k].length; }
    return d;
  };
  const pos = al('pos', 3), nor = al('nor', 3), ind = new Uint32Array(t);
  let o = 0, q = 0;
  for (const m of L) { for (let i = 0; i < m.ind.length; i++) ind[q + i] = m.ind[i] + o; q += m.ind.length; o += m.pos.length / 3; }
  if (ayna) {
    for (let i = 2; i < pos.length; i += 3) { pos[i] = -pos[i]; nor[i] = -nor[i]; }
    for (let i = 0; i < ind.length; i += 3) { const s = ind[i]; ind[i] = ind[i + 1]; ind[i + 1] = s; }
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(al('renk', 3), 3));
  g.setAttribute('aYuzey', new THREE.BufferAttribute(al('yz', 2), 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(al('ix', 4, Uint8Array), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(al('w', 4), 4));
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 2);
  return g;
}

/** Parmak sırtında eklem çizgileri ve kızarıklık, uçta canlı renk. */
const parmakTen = (f) => (c, x, y, z, ny) => {
  const t = (x - f.k.x) * Math.cos(f.a) - (z - f.k.z) * Math.sin(f.a), [a, b, d] = f.b, cz = (u, e) => Math.exp(-(((t - u) / e) ** 2)), ust = Math.max(0, ny);
  const k = ust * (cz(a - 0.0021, 0.0011) + cz(a + 0.0021, 0.0011) + cz(a + b, 0.0011)) * 0.17 + Math.max(0, -ny) * (cz(a, 0.0013) + cz(a + b, 0.0012)) * 0.20, kiz = ust * (cz(a, 0.007) * 0.8 + cz(a + b, 0.006) * 0.6) + cz(a + b + d, 0.011) * 0.9;
  c.multiplyScalar(1 - k); c.g *= 1 - 0.075 * kiz; c.b *= 1 - 0.085 * kiz;
};
function geometriler() {
  if (ORTAK) return ORTAK;
  const L = [];
  const ekle = (m, tur, i, tenK) => L.push(agirlikVer(renklendir(m, tenK), tur, i));
  ekle(yont(avucParcalari(), [-0.094, -0.030, -0.062, 0.054, 0.028, 0.044], 0.0029), 'avuc');
  PARMAK.forEach((f, i) => {
    const u = f.b[0] + f.b[1] + f.b[2] + 0.004, z1 = f.k.z - Math.sin(f.a) * u, e = f.r * 1.5 + 0.002;
    ekle(yont(parmakParcalari(i), [f.k.x - 0.022, f.k.y - e, Math.min(f.k.z, z1) - e, f.k.x + u, f.k.y + e, Math.max(f.k.z, z1) + e], 0.0020), 'parmak', i, parmakTen(f));
    /* tırnak */
    const t = f.b[0] + f.b[1] + f.b[2] - 0.0085, c = Math.cos(f.a), s = -Math.sin(f.a);
    const mt = duzen(V(c, 0, s), V(0, 1, 0)).setPosition(f.k.x + c * t, f.k.y + f.r * 0.54, f.k.z + s * t);
    mt.multiply(new THREE.Matrix4().makeRotationZ(-0.10)).scale(V(0.0062, 0.0014, f.r * 0.55));
    ekle(parca(new THREE.SphereGeometry(1, 9, 6), B.tirnak, mt), 'parmak', i);
  });
  ekle(yont(basParcalari(), [-0.022, -0.030, -0.082, 0.064, 0.010, -0.018], 0.0025), 'bas');
  {
    const yon = V(0, 0, 0).subVectors(BAS[3], BAS[2]).normalize();
    const mt = duzen(yon, V(0.35, -0.62, 0.70));
    const y = V(0, 0, 0).setFromMatrixColumn(mt, 1);
    mt.setPosition(V(0, 0, 0).lerpVectors(BAS[2], BAS[3], 0.72).addScaledVector(y, -0.0076)).scale(V(0.0078, 0.0018, 0.0068));
    ekle(parca(new THREE.SphereGeometry(1, 9, 6), B.tirnak, mt), 'bas');
  }
  ekle(yont(kolParcalari(), [-0.50, -0.062, -0.062, -0.078, 0.062, 0.062], 0.0082), 'kol');
  const sag = topla(L, false);
  /* Kol saati yalnız solda ve İÇE DÖNÜK: kadran bileğin iç yüzünde
     durur, güneşte parlayıp yer belli etmez; tüfek omuzdayken de
     kolu çevirmeden okunur. Bütün parçalar kol ekseni (X)
     çevresinde yarım tur çevrilir. */
  const saat = [], TERS = new THREE.Matrix4().makeRotationX(Math.PI);
  const s = (geo, b, x, y, z, rx = 0, ry = 0, rz = 0) => saat.push(agirlikVer(renklendir(parca(geo, b,
    new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z).premultiply(TERS))), 'kol'));
  const X = -0.094, Y = 0.0365;
  s(new THREE.TorusGeometry(0.0338, 0.0021, 6, 30).scale(1.10, 1.0, 4.6), B.kayis, X, 0, 0, 0, Math.PI / 2);
  s(new THREE.TorusGeometry(0.0345, 0.0023, 6, 26).scale(1.10, 1.0, 1.4), B.saat, X, 0.0002, 0, 0, Math.PI / 2, 0);
  s(new THREE.CylinderGeometry(0.0178, 0.0192, 0.0075, 26), B.saat, X, Y, 0);
  s(new THREE.TorusGeometry(0.0163, 0.0017, 6, 26).rotateX(Math.PI / 2), B.ped, X, Y + 0.0040, 0);
  s(new THREE.CylinderGeometry(0.0150, 0.0150, 0.0008, 24), B.kadran, X, Y + 0.0038, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, u = i % 3 ? 0.0010 : 0.0017; s(new THREE.BoxGeometry(i % 3 ? 0.0018 : 0.0030, 0.0006, u), B.ekran, X + Math.cos(a) * 0.0122, Y + 0.0044, Math.sin(a) * 0.0122, 0, -a, 0); }
  /* 10:08 */
  for (const [a, b, k] of [[-2.62, 0.0075, 0.0017], [-0.84, 0.0108, 0.0012]]) s(new THREE.BoxGeometry(b, 0.0006, k), B.ekran, X + Math.sin(-a) * 0 + Math.cos(a) * b * 0.5, Y + 0.0049, Math.sin(a) * b * 0.5, 0, -a, 0);
  for (const z of [0.0205, -0.0205]) s(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0040, 8), B.saat, X + (z > 0 ? 0 : 0.006), Y, z, Math.PI / 2);
  for (const q of [1, -1]) s(new THREE.BoxGeometry(0.0150, 0.0035, 0.0065), B.saat, X, Y - 0.0025, q * 0.0205, q * 0.55);
  const sol = topla([...L, ...saat], true);
  return (ORTAK = { sag, sol });
}

function malzeme() {
  return (MALZEME ??= bedenYuzeyi(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.8, metalness: 0.02 })));
}

/** Yükleme ekranında çağrılır: ilk silah çekişinde donma olmasın. */
export function elleriHazirla() { geometriler(); }

/* ---------------- dirsekler (kamera uzayı) ---------------- */
const DIRSEK = { sag: V(0.33, -0.47, 0.06), sol: V(-0.27, -0.50, 0.00) };
const KOL_BOY = 0.43;

/**
 * Bir el kurar.
 * @param {'sag'|'sol'} taraf
 * @returns {{grup, avuc, parmaklar, kavra, parmaklariAyarla, basparmakAyarla, avucAcisi, kolBagla}}
 */
export function elYap(taraf = 'sag') {
  const ayna = taraf === 'sol' ? -1 : 1;
  const kok = new THREE.Group();
  kok.name = 'el-' + taraf;

  /* dinlenme duruşu (sol için Z aynası) */
  const D = dinlenmeMatrisleri().map((m) => {
    if (ayna > 0) return m;
    const A = new THREE.Matrix4().makeScale(1, 1, -1);
    return new THREE.Matrix4().multiplyMatrices(A, m).multiply(A);
  });
  const kemik = D.map(() => new THREE.Bone());
  const bagla = (c, e) => {
    kemik[e].add(kemik[c]);
    new THREE.Matrix4().copy(D[e]).invert().multiply(D[c]).decompose(kemik[c].position, kemik[c].quaternion, kemik[c].scale);
  };
  D[NO.avuc].decompose(kemik[NO.avuc].position, kemik[NO.avuc].quaternion, kemik[NO.avuc].scale);
  D[NO.kol].decompose(kemik[NO.kol].position, kemik[NO.kol].quaternion, kemik[NO.kol].scale);
  kok.add(kemik[NO.avuc], kemik[NO.kol]);
  for (let i = 0; i < 4; i++) {
    bagla(NO.parmak(i, 0), NO.avuc); bagla(NO.parmak(i, 1), NO.parmak(i, 0)); bagla(NO.parmak(i, 2), NO.parmak(i, 1));
  }
  bagla(NO.bas(0), NO.avuc); bagla(NO.bas(1), NO.bas(0)); bagla(NO.bas(2), NO.bas(1));
  const ilk = kemik.map((k) => k.quaternion.clone());

  const ag = new THREE.SkinnedMesh(geometriler()[taraf], malzeme());
  ag.frustumCulled = false; ag.castShadow = false; ag.receiveShadow = false;
  ag.name = 'el-ag';
  /* Ağ kökte durur; kemik tersleri dinlenme duruşundan. */
  kok.add(ag);
  ag.bind(new THREE.Skeleton(kemik, D.map((m) => m.clone().invert())), new THREE.Matrix4());

  const e = new THREE.Euler(), q = new THREE.Quaternion();
  const bukul = (no, x, y, z) => kemik[no].quaternion.copy(ilk[no]).multiply(q.setFromEuler(e.set(x * ayna, y * ayna, z)));

  /** bukmeler: 0 düz .. 1.35 sıkı yumruk (işaretten serçeye). */
  function parmaklariAyarla(bukmeler, basMiktar = 0.6) {
    for (let i = 0; i < 4; i++) {
      const b = bukmeler[i] ?? 0, uc = Array.isArray(b);
      /* sayı: olağan kıvrım; dizi: boğum boğum açı (radyan) */
      bukul(NO.parmak(i, 0), 0, uc ? (b[3] ?? 0) : 0, uc ? -b[0] : -1.02 * b);
      bukul(NO.parmak(i, 1), 0, 0, uc ? -b[1] : -1.22 * b);
      bukul(NO.parmak(i, 2), 0, 0, uc ? -b[2] : -0.72 * b);
    }
    basparmakAyarla(basMiktar);
  }
  /** Sayı: 0 açık .. 1 kapalı; dizi: [kapanma, yana, orta boğum, uç]. */
  function basparmakAyarla(b) {
    const d = Array.isArray(b) ? b : [0.42 * b, 0, 0.62 * b, 0.72 * b];
    bukul(NO.bas(0), 0, d[1], d[0]); bukul(NO.bas(1), 0, 0, d[2]); bukul(NO.bas(2), 0, 0, d[3]);
  }
  function kavra(m = 1, basMiktar = m) { parmaklariAyarla([m, m * 1.04, m * 1.08, m * 1.12], basMiktar); }
  kavra(0.25);

  const avuc = kemik[NO.avuc];
  function avucAcisi(x = 0, y = 0, z = 0) { avuc.rotation.set(x, y, z); }

  /* Önkolu ekran dışındaki dirseğe bağlar. Silah sahnesinin
     kamerası orijinde durduğu için dünya = kamera uzayıdır. */
  const w = V(0, 0, 0), dir = V(0, 0, 0), ust = V(0, 0, 0), ters = new THREE.Matrix4(), olc = V(1, 1, 1);
  const dirsek = DIRSEK[taraf].clone();
  function kolBagla(ozel = null) {
    kok.updateWorldMatrix(true, false);
    avuc.updateMatrix();
    ters.copy(kok.matrixWorld).invert();
    w.copy(BILEK).applyMatrix4(avuc.matrix);                       // bilek (el uzayı)
    dir.copy(ozel ?? dirsek).applyMatrix4(ters);                   // dirsek (el uzayı)
    const boy = Math.max(0.05, dir.distanceTo(w));
    dir.subVectors(w, dir).normalize();                            // dirsekten bileğe = +X
    ust.set(0, 1, 0).applyQuaternion(avuc.quaternion);
    if (Math.abs(ust.dot(dir)) > 0.96) ust.set(0, 0, ayna).applyQuaternion(avuc.quaternion);
    const k = kemik[NO.kol];
    k.position.copy(w);
    k.quaternion.setFromRotationMatrix(duzen(dir, ust));
    olc.set(sik(boy / KOL_BOY, 0.7, 1.7), 1, 1);
    k.scale.copy(olc);
  }

  /* Kıskaç: başparmak ucuyla işaret+orta parmak uçlarının ortası.
     Bardak, fincan kulpu gibi iki parmakla tutulan şeylerde el,
     bu nokta hedefe gelecek biçimde kendiliğinden yerleşir. */
  const u1 = V(0, 0, 0), u2 = V(0, 0, 0);
  function kiskacNoktasi(orta = true) {
    kok.updateMatrixWorld(true);
    const t = new THREE.Matrix4().copy(kok.matrixWorld).invert();
    const uc = (no, x, y) => V(x, y, 0).applyMatrix4(kemik[no].matrixWorld).applyMatrix4(t);
    u1.copy(uc(NO.bas(2), 0.017, 0.007));
    u2.copy(uc(NO.parmak(0, 2), 0.012, -0.006));
    if (orta) u2.add(uc(NO.parmak(1, 2), 0.012, -0.006)).multiplyScalar(0.5);
    return { orta: V(0, 0, 0).addVectors(u1, u2).multiplyScalar(0.5), acik: u1.distanceTo(u2) };
  }
  /** Eli, kıskaç noktası `hedef`e (ebeveyn uzayı) gelecek biçimde taşır. */
  function kiskacla(hedef, orta = true) {
    const k = kiskacNoktasi(orta);
    kok.position.copy(hedef).sub(k.orta.applyQuaternion(kok.quaternion));
    return k.acik;
  }

  const parmaklar = PARMAK.map((_, i) => ({ kok: kemik[NO.parmak(i, 0)], eklemler: [0, 1, 2].map((k) => kemik[NO.parmak(i, k)]) }));
  return { grup: kok, taraf, avuc, avucGovde: ag, parmaklar, basparmak: { eklemler: [0, 1, 2].map((k) => kemik[NO.bas(k)]) },
    kavra, parmaklariAyarla, basparmakAyarla, avucAcisi, kolBagla, kiskacla, dirsek };
}

/**
 * El duruşu: parmakların uzandığı yön ve elin sırtının baktığı yön
 * verilir, gereken dönüş çıkar. Açıları elle denemeye gerek kalmaz.
 */
export function elYonu(parmakYonu, sirtYonu) {
  const m = duzen(V(...parmakYonu), V(...sirtYonu));
  return new THREE.Euler().setFromRotationMatrix(m);
}

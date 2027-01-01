/* ============================================================
   El.js — BİRİNCİ ŞAHIS KOLLARI

   Eller eskiden üst üste dizilmiş küre ve kapsüllerdi; bilekte
   kesik bitiyor, havada duran bir eldiven gibi görünüyordu.
   Üstelik sağ elin başparmağı ters taraftaydı.

   Burada el ve önkol tek bir yontulmuş, kemikli ağdır:
     · örme sırtlı, deri avuçlu taktik eldiven, sert boğum koruması
     · katlanan kamuflajlı yen, dikişli manşet, sol bilekte saat
     · 3 boğumlu dört parmak, karşılanan başparmak
   Önkol HER KAREDE ekranın dışındaki dirseğe bağlanır (kolBagla):
   el nereye giderse gitsin kol kadrajın içinde kesik bitmez.

   Yerel eksen: +X parmak yönü, +Y elin sırtı, avuç -Y'ye bakar.
   Sağ elde başparmak -Z tarafındadır; sol el onun aynasıdır.
   ============================================================ */

import * as THREE from 'three';
import { S, yont, parca, yumusak, sik } from '../core/Yontu.js';
import { ayarlar } from '../core/Settings.js';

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

/* ---------------- yüzey bölgeleri ----------------
   Renk ve doku gölgelendiricide, dinlenme duruşundaki konumdan
   piksel piksel kurulur (bkz. elYuzeyi); burada yalnız hangi
   parçanın hangi malzemeden olduğu yazılır. */
const B = { orme: 0, deri: 1, ped: 2, kayis: 3, yen: 4, manset: 5, saat: 6, ekran: 7, kadran: 8, cirt: 9, cam: 10, kaucuk: 11, tulum: 12, bant: 13, ten: 14, akrep: 15, yelkovan: 16, saniye: 17 };

/* ---------------- yontma ---------------- */
function avucParcalari() {
  const p = [], k = 0.011;
  /* tarak kemikleri ayrı ayrı: el sırtında kirişler belli olur */
  PARMAK.forEach((f) => { p.push({ f: S.kapsul(-0.046, 0.0015, f.k.z * 0.50, f.k.x - 0.004, f.k.y - 0.0005, f.k.z * 0.97, 0.0122, f.r * 1.26), k, b: B.orme }); });
  p.push({ f: S.elips(-0.006, -0.0022, 0.000, 0.045, 0.0118, 0.0325), k, b: B.orme });
  /* avuç yastıkları */
  p.push({ f: S.kapsul(-0.037, -0.0060, -0.013, 0.000, -0.0105, -0.038, 0.0148, 0.0128), k: 0.013, b: B.orme });
  p.push({ f: S.kapsul(-0.040, -0.0060, 0.017, 0.012, -0.0072, 0.0250, 0.0120, 0.0098), k: 0.012, b: B.orme });
  /* bilek ve eldivenin yenin içine giren konçu: kolda kesik kalmaz */
  p.push({ f: S.kapsul(-0.052, 0, 0, -0.082, 0, 0, 0.0195, 0.0215), k: 0.014, b: B.orme });
  p.push({ f: S.kapsul(-0.080, 0, 0, -0.124, 0, 0, 0.0232, 0.0255), k: 0.008, b: B.orme });
  /* avuçta takviye derisi */
  p.push({ f: S.elips(-0.002, -0.0118, 0.002, 0.031, 0.0040, 0.0245), k: 0.003, b: B.deri, on: 0.0010 });
  p.push({ f: S.kapsul(-0.026, -0.0165, -0.020, -0.002, -0.0190, -0.036, 0.0062, 0.0052), k: 0.004, b: B.deri, on: 0.0008 });
  /* sert boğum koruması: dört yuvarlak yuva, tek kabuk */
  p.push({ f: S.kapsul(0.0310, 0.0124, -0.0270, 0.0345, 0.0142, -0.0090, 0.0070, 0.0074), k: 0.0025, b: B.ped, on: 0.0012 });
  p.push({ f: S.kapsul(0.0345, 0.0142, -0.0090, 0.0315, 0.0130, 0.0100, 0.0074, 0.0070), k: 0.0025, b: B.ped, on: 0.0012 });
  p.push({ f: S.kapsul(0.0315, 0.0130, 0.0100, 0.0245, 0.0092, 0.0265, 0.0070, 0.0060), k: 0.0025, b: B.ped, on: 0.0012 });
  for (const f of PARMAK) p.push({ f: S.elips(f.k.x - 0.0035, f.k.y + f.r * 0.98, f.k.z * 0.98, 0.0112, 0.0050, f.r * 0.96), k: 0.0042, b: B.ped, on: 0.0010 });
  /* bilek kayışı: sırttan dolanır, cırtı üstte */
  p.push({ f: S.don(S.bant(-0.066, 0, 0, 0.0212, 0.0232, 0.0085, 0.0016), -0.066, 0, 0, 0, Math.PI / 2), k: 0.0015, b: B.kayis, on: 0.0008 });
  p.push({ f: S.kutu(-0.066, 0.0222, 0.0035, 0.0078, 0.0016, 0.0125, 0.0012), k: 0.0012, b: B.cirt, on: 0.0008 });
  return p;
}

function parmakParcalari(i) {
  const f = PARMAK[i], c = Math.cos(f.a), s = -Math.sin(f.a), p = [];
  const n = (t, y = 0) => [f.k.x + c * t, f.k.y + y, f.k.z + s * t];
  const [a, b, d] = f.b, r = f.r, T = a + b + d;
  p.push({ f: S.kapsul(...n(-0.010, -0.0006), ...n(a), r * 1.17, r * 1.07), k: 0.006, b: B.orme });
  p.push({ f: S.kapsul(...n(a), ...n(a + b), r * 1.06, r * 0.97), k: 0.005, b: B.orme });
  p.push({ f: S.kapsul(...n(a + b), ...n(T - r * 0.80), r * 0.97, r * 0.84), k: 0.005, b: B.orme });
  /* eklem: üstte kabarık, altta kumaş toplanır */
  for (const [t, q] of [[a, 1.0], [a + b, 0.90]]) { p.push({ f: S.elips(...n(t, r * 0.22), 0.0078, r * 0.98 * q, r * 1.08 * q), k: 0.005, b: B.orme }); }
  p.push({ f: S.elips(...n(a * 0.55, -r * 0.34), a * 0.30, r * 0.86, r * 0.98), k: 0.006, b: B.orme });
  p.push({ f: S.elips(...n(a + b * 0.52, -r * 0.30), b * 0.36, r * 0.78, r * 0.88), k: 0.005, b: B.orme });
  p.push({ f: S.elips(...n(T - 0.0096, -r * 0.16), 0.0094, r * 0.76, r * 0.82), k: 0.004, b: B.deri, on: 0.0006 });
  /* parmak sırtında bölmeli koruma */
  p.push({ f: S.elips(...n(a * 0.56, r * 0.98), a * 0.26, 0.0030, r * 0.66), k: 0.0040, b: B.orme, on: 0 });
  p.push({ f: S.elips(...n(a + b * 0.52, r * 0.92), b * 0.29, 0.0024, r * 0.58), k: 0.0034, b: B.orme, on: 0 });
  return p;
}

function basParcalari() {
  const p = [], [a, b, c, d] = BAS, [r0, r1, r2, r3] = BAS_R;
  const ara = (u, v, t) => V(0, 0, 0).lerpVectors(u, v, t).toArray();
  p.push({ f: S.kapsul(...ara(a, b, 0.40), ...b.toArray(), r0 * 1.0, r1 * 1.12), k: 0.006, b: B.orme });
  p.push({ f: S.kapsul(...b.toArray(), ...c.toArray(), r1 * 1.10, r2 * 1.06), k: 0.005, b: B.orme });
  p.push({ f: S.kapsul(...c.toArray(), ...ara(c, d, 0.74), r2 * 1.05, r3 * 1.06), k: 0.005, b: B.orme });
  p.push({ f: S.elips(...c.toArray(), 0.0088, 0.0116, 0.0112), k: 0.005, b: B.orme });
  p.push({ f: S.elips(...ara(c, d, 0.68), 0.0122, 0.0094, 0.0106), k: 0.004, b: B.deri, on: 0.0006 });
  return p;
}

/** Kolun kumaşı: bilekte boğum boğum toplanır, ortada çapraz gerilir, dirseğe doğru yeniden bollaşır. */
function yenAlani(govde) {
  return (x, y, z) => {
    const d = govde(x, y, z); if (d > 0.02 || d < -0.02) return d;
    const a = Math.atan2(z, y), n = Math.sin(a * 2 + x * 23) * 0.9 + Math.sin(a * 3 - x * 41 + 1.3) * 0.55, sirt = (t) => { const u = Math.sin(t); return Math.max(0, 1.065 - Math.sqrt(u * u + 0.05) * 1.04); };
    const bil = yumusak(-0.215, -0.115, x), dir = yumusak(-0.30, -0.41, x), ort = 1 - Math.max(bil, dir);
    const h = bil * (sirt(x * 92 + n * 1.25) ** 1.4 * 0.0052 + sirt(x * 171 + n * 0.8 + 2) * 0.0016) + ort * (sirt(x * 30 + a * 1.5 + n * 0.8) ** 2 * 0.0038 + sirt(x * 44 - a * 2 + n) ** 2.4 * 0.0022) + dir * (sirt(x * 62 + n * 1.5) ** 1.7 * 0.0072);
    return d - h + 0.0022;
  };
}
function kolParcalari() {
  const yen = yenAlani(S.kapsul(-0.105, 0, 0, -0.44, -0.004, 0.002, 0.0368, 0.0545)), mansetli = S.don(S.bant(-0.0885, 0, 0, 0.0352, 0.0368, 0.0108, 0.0024), -0.0885, 0, 0, 0, Math.PI / 2);
  return [
    { f: yen, k: 0.006, b: B.yen },
    { f: mansetli, k: 0.0035, b: B.manset, on: 0.0008 },
    /* manşet cırtı ve dili */
    { f: S.don(S.kutu(-0.0885, 0.0378, 0.004, 0.0085, 0.0018, 0.0170, 0.0014), -0.0885, 0, 0, 0.62), k: 0.0015, b: B.cirt, on: 0.0008 },
    /* ağız açıktır: eldivenin koncu içine girer */
    { f: S.kapsul(-0.055, 0, 0, -0.092, 0, 0, 0.0290, 0.0278), k: 0.0025, b: B.manset, oy: true }
  ];
}

/** Koruyucu giysi: kauçuklu bol yen, üstüne geçen uzun eldiven koncu, birleşme yerinde bant. */
function giysiKolParcalari() {
  const g = S.kapsul(-0.112, 0, 0, -0.44, -0.004, 0.002, 0.0428, 0.0640), yen = (x, y, z) => { const d = g(x, y, z); if (d > 0.022 || d < -0.022) return d; const a = Math.atan2(z, y), u = yumusak(-0.30, -0.19, x), k = Math.sin(x * 58 + Math.sin(a * 2 + 0.6) * 1.5 + Math.sin(a * 3 - x * 20) * 0.7), q = Math.sin(x * 24 + a * 1.4); return d - Math.max(0, k) ** 2 * (0.0034 + u * 0.0030) - Math.max(0, q) ** 3 * 0.0040 + 0.0026; };
  const halka = (x, r, h, t, b, on) => ({ f: S.don(S.bant(x, 0, 0, r, r + 0.0016, h, t), x, 0, 0, 0, Math.PI / 2), k: 0.0025, b, on });
  return [{ f: yen, k: 0.006, b: B.tulum }, { f: S.kapsul(-0.062, 0, 0, -0.138, 0, 0, 0.0314, 0.0436), k: 0.004, b: B.tulum }, halka(-0.140, 0.0448, 0.0036, 0.0034, B.tulum, 0.0006), halka(-0.161, 0.0462, 0.0125, 0.0016, B.tulum, 0.0010), { f: S.kapsul(-0.055, 0, 0, -0.080, 0, 0, 0.0268, 0.0290), k: 0.003, b: B.tulum }];
}
/** Kumaş eldivenin parçalarından lastik eldiven: ped, kayış, cırt yok; her yer kauçuk. */
const kaucukYap = (L) => L.filter((p) => ![B.ped, B.kayis, B.cirt].includes(p.b)).map((p) => ({ ...p, b: B.kaucuk, on: 0 }));

/** Çıplak el: eldivenin kalınlığı, yastığı, kayışı gider; tırnaklar gelir. Yıpranmış ten gölgelendiricidedir. */
const ciplakYap = (L) => L.filter((p) => ![B.ped, B.kayis, B.cirt, B.deri].includes(p.b)).map((p) => ({ ...p, b: B.ten, on: 0, f: (x, y, z) => p.f(x, y, z) + 0.00085 + (x < -0.05 ? 0.0008 : 0) }));
function tirnak(i) { if (i === 'bas') { const [, , c, d] = BAS, y = V(0, 0, 0).subVectors(d, c).normalize(), u = V(0, 0, 0).lerpVectors(c, d, 0.80); return { f: S.elips(u.x - y.z * 0.0 - 0.0010, u.y + 0.0062, u.z - 0.0056, 0.0066, 0.0026, 0.0052), k: 0.0008, b: B.ten, on: 0.0010 }; } const f = PARMAK[i], T = f.b[0] + f.b[1] + f.b[2] - 0.0075, c = Math.cos(f.a), s = -Math.sin(f.a); return { f: S.elips(f.k.x + c * T, f.k.y + f.r * 0.66, f.k.z + s * T, 0.0066, 0.0022, f.r * 0.60), k: 0.0008, b: B.ten, on: 0.0010 }; }

/* ---------------- birleştirme ve kemik ağırlığı ---------------- */
/* ağ gözü: bundan incesi ekranda bir pikselin altında kalır, karta boşuna yüktür */ const IRI = ayarlar.sade ? 1.45 : 1.2;
let ORTAK = {};         // normal | giysi -> {sag, sol} geometriler
let GIYSI = false, CIPLAK = false; const AGLAR = new Set();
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
      const k = yumusak(-0.040, -0.078, x), l = [[NO.avuc, 1 - k], [NO.kol, k]];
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

/** Köşe başına: bölge, el sırtına bakış, parmak boyu ve gölge payı. */
function isaretle(m, boy = null) {
  /* oyuk gölgesi yumuşatılır: ağın dört köşeleri kumaşta delik gibi görünmesin */
  if (m.ao && m.ind && m.pos.length > 900) for (let k = 0; k < 4; k++) { const t = new Float32Array(m.ao.length), s = new Float32Array(m.ao.length); for (let i = 0; i < m.ind.length; i += 3) for (let j = 0; j < 3; j++) { const a = m.ind[i + j], b = m.ind[i + (j + 1) % 3]; t[a] += m.ao[b]; t[b] += m.ao[a]; s[a]++; s[b]++; } for (let v = 0; v < t.length; v++) if (s[v]) m.ao[v] = (m.ao[v] + t[v] / s[v]) / 2; }
  const n = m.pos.length / 3, el = new Float32Array(n * 4), renk = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) { const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; el[v * 4] = m.bol[v]; el[v * 4 + 1] = m.nor[v * 3 + 1]; el[v * 4 + 2] = boy ? boy(x, y, z) : -1; el[v * 4 + 3] = m.ao[v]; renk.fill(1, v * 3, v * 3 + 3); }
  return { ...m, renk, el };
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
  g.setAttribute('aEl', new THREE.BufferAttribute(al('el', 4), 4)); g.setAttribute('aDur', new THREE.BufferAttribute(pos.slice(), 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(al('ix', 4, Uint8Array), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(al('w', 4), 4));
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 2);
  return g;
}

function geometriler(giysi = GIYSI, ciplak = CIPLAK && !giysi) {
  const ad = giysi ? 'giysi' : ciplak ? 'ciplak' : 'normal'; if (ORTAK[ad]) return ORTAK[ad]; const C = giysi ? kaucukYap : ciplak ? ciplakYap : (L) => L, tr = (L, i) => (ciplak ? [...L, tirnak(i)] : L);
  const L = [], ekle = (m, tur, i, boy) => L.push(agirlikVer(isaretle(m, boy), tur, i));
  ekle(yont(C(avucParcalari()), [-0.128, -0.031, -0.060, 0.052, 0.029, 0.043], 0.0025 * IRI), 'avuc');
  PARMAK.forEach((f, i) => {
    const u = f.b[0] + f.b[1] + f.b[2] + 0.004, z1 = f.k.z - Math.sin(f.a) * u, e = f.r * 1.5 + 0.002, [a, b] = f.b;
    ekle(yont(tr(C(parmakParcalari(i)), i), [f.k.x - 0.024, f.k.y - e, Math.min(f.k.z, z1) - e, f.k.x + u, f.k.y + e, Math.max(f.k.z, z1) + e], 0.00185 * IRI), 'parmak', i,
      /* 0 kök, 1 birinci eklem, 2 ikinci eklem, 3 uç */ (x, y, z) => { const t = (x - f.k.x) * Math.cos(f.a) - (z - f.k.z) * Math.sin(f.a); return t < a ? Math.max(0, t / a) : t < a + b ? 1 + (t - a) / b : 2 + Math.min(1, (t - a - b) / f.b[2]); });
  });
  { const o = V(0, 0, 0), q = [0, 1, 2].map((k) => V(0, 0, 0).subVectors(BAS[k + 1], BAS[k])); ekle(yont(tr(C(basParcalari()), 'bas'), [-0.024, -0.030, -0.082, 0.066, 0.011, -0.016], 0.0021 * IRI), 'bas', 0, (x, y, z) => { let t = 0; for (let k = 0; k < 3; k++) { const u = sik(o.set(x, y, z).sub(BAS[k]).dot(q[k]) / q[k].lengthSq(), 0, 1); if (u > 0) t = k + u; } return t; }); }
  ekle(giysi ? yont(giysiKolParcalari(), [-0.52, -0.080, -0.080, -0.058, 0.080, 0.080], 0.0046 * IRI, 0.3) : yont(kolParcalari(), [-0.50, -0.066, -0.066, -0.072, 0.066, 0.066], 0.0044 * IRI, 0.3), 'kol');
  const sag = topla(L, false); if (giysi || ciplak) return (ORTAK[ad] = { sag, sol: topla(L, true) });      // saat giysinin altında kalır
  /* Kol saati yalnız solda ve İÇE DÖNÜK: kadran bileğin iç yüzünde
     durur, güneşte parlayıp yer belli etmez; tüfek omuzdayken de
     kolu çevirmeden okunur. Bütün parçalar kol ekseni (X)
     çevresinde yarım tur çevrilir. */
  const saat = [], TERS = new THREE.Matrix4().makeRotationX(Math.PI);
  const s = (geo, b, x, y, z, rx = 0, ry = 0, rz = 0) => saat.push(agirlikVer(isaretle(parca(geo, b,
    new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z).premultiply(TERS))), 'kol'));
  const X = -0.118, Y = 0.0452;
  s(new THREE.TorusGeometry(0.0418, 0.0016, 8, 44).scale(1.0, 1.0, 6.2), B.kayis, X, 0, 0, 0, Math.PI / 2);
  s(new THREE.TorusGeometry(0.0428, 0.0016, 8, 40).scale(1.0, 1.0, 1.7), B.cirt, X - 0.0005, 0, 0, 0, Math.PI / 2);
  /* gövde: pahlı kasa, tırtıklı çevirme halkası, bombeli cam */
  s(new THREE.LatheGeometry([[0.0001, -0.0050], [0.0172, -0.0050], [0.0192, -0.0034], [0.0196, 0.0006], [0.0184, 0.0026], [0.0166, 0.0030], [0.0001, 0.0030]].map((p) => new THREE.Vector2(...p)), 36), B.saat, X, Y, 0);
  s(new THREE.LatheGeometry([[0.0150, 0.0026], [0.0186, 0.0026], [0.0186, 0.0046], [0.0172, 0.0056], [0.0153, 0.0052], [0.0150, 0.0036]].map((p) => new THREE.Vector2(...p)), 40), B.ped, X, Y, 0);
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; s(new THREE.BoxGeometry(0.0011, 0.0019, 0.0022), B.ped, X + Math.cos(a) * 0.0188, Y + 0.0036, Math.sin(a) * 0.0188, 0, -a, 0); }
  s(new THREE.CylinderGeometry(0.0152, 0.0152, 0.0006, 32), B.kadran, X, Y + 0.0031, 0);
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, on = i % 5 === 0, uc = i % 15 === 0, u = uc ? 0.0021 : on ? 0.0017 : 0.0009, r = 0.0144 - u / 2; s(new THREE.BoxGeometry(u, 0.0004, uc ? 0.0012 : on ? 0.0008 : 0.00026), B.ekran, X + Math.cos(a) * r, Y + 0.0036, Math.sin(a) * r, 0, -a, 0); }
  /* akrep, yelkovan, saniye: hepsi 12'de kurulur, köşe gölgelendiricisi oyunun saatine çevirir */
  for (const [q, b, k] of [[B.akrep, 0.0078, 0.0015], [B.yelkovan, 0.0112, 0.0010], [B.saniye, 0.0118, 0.0004]]) s(new THREE.BoxGeometry(b, 0.0004, k), q, X, Y + 0.0040 + (q - B.akrep) * 0.00006, -b * 0.42, 0, Math.PI / 2, 0);
  s(new THREE.CylinderGeometry(0.0011, 0.0011, 0.0010, 10), B.saat, X, Y + 0.0042, 0);
  s(new THREE.CylinderGeometry(0.0019, 0.0019, 0.0044, 10), B.saat, X, Y - 0.0006, 0.0212, Math.PI / 2);
  for (const z of [0.0205, -0.0205]) s(new THREE.CylinderGeometry(0.0014, 0.0014, 0.0030, 8), B.saat, X + 0.0088, Y - 0.0006, z * 0.90, Math.PI / 2, 0, 0);
  /* kayışı tutan kulaklar */
  for (const q of [1, -1]) for (const w of [1, -1]) s(new THREE.BoxGeometry(0.0032, 0.0034, 0.0078), B.saat, X + w * 0.0092, Y - 0.0036, q * 0.0190, q * 0.52);
  const sol = topla([...L, ...saat], true);
  return (ORTAK.normal = { sag, sol });
}

/* ------------------------------------------------------------
   ELİN VE YENİN YÜZEYİ
   Dinlenme duruşundaki konumdan okunur: kumaş kolla birlikte
   bükülür, üstünde kaymaz. Kamuflaj, dokuma, dikiş, deri damarı
   doku dosyası değildir; ne kadar yaklaşılsa da keskin kalır.
   ------------------------------------------------------------ */
const EL_GLSL = /* glsl */`
varying vec4 vEl; varying vec3 vDur; float eP; vec3 eR;
float eh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float en3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(eh(i), eh(i + vec3(1,0,0)), f.x), mix(eh(i + vec3(0,1,0)), eh(i + vec3(1,1,0)), f.x), f.y), mix(mix(eh(i + vec3(0,0,1)), eh(i + vec3(1,0,1)), f.x), mix(eh(i + vec3(0,1,1)), eh(i + vec3(1,1,1)), f.x), f.y), f.z); }
/* dikiş: çizgiye uzaklık d (m), çizgi boyunca s (m) -> ip kabarıklığı */
/* deri taneleri: düzensiz gözenek hücreleri (0 kenar, 1 orta) */
float hc(vec3 p){ vec3 i = floor(p), f = fract(p), o = step(.5, f) - 1.; float a = 1., b = 1.; for (int k = 0; k < 8; k++) { vec3 g = o + vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)), q = i + g; vec3 r = g + vec3(eh(q), eh(q + 17.3), eh(q + 41.7)) * .8 + .1 - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return clamp((sqrt(b) - sqrt(a)) * 2.4, 0., 1.); }
float yd(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
/* el sırtındaki hava alan örgü panel ve parmak sırtındaki kaburgalı yastıklar; negatif: içerisi */
float ePanel(vec3 p){ return yd(vec2(p.x + .0185, p.z - .0015), vec2(.0250, .0225 - p.x * .12), .0085); }
float eYastik(float t, float ny){ float a = max(abs(t - .52) - .27, abs(t - 1.50) - .24 > 0. && t > 1. ? abs(t - 1.50) - .24 : -1.); a = t < 1. ? abs(t - .52) - .27 : abs(t - 1.50) - .24; return max(a * .034, (.42 - ny) * .010); }
float dikis(float d, float s){ float k = fract(s * 330.); return smoothstep(.00062, .00022, abs(d)) * smoothstep(.0, .16, k) * smoothstep(.78, .62, k); }
/* giysi kolu tek parçadır: lastik konç, bant ve kumaş kol boyunca sınırdan ayrılır */
int eKol(vec3 p, int b){ return b != ${B.tulum} ? b : p.x > -.1435 ? ${B.kaucuk} : p.x > -.1740 && p.x < -.1480 + sin(atan(p.z, p.y) * 3.) * .0006 ? ${B.bant} : b; }
/* yükseklik (metre) */
float ey(vec3 p, int b, float ny, float t){ b = eKol(p, b);
  if (b == ${B.yen} || b == ${B.manset}) {
    float a = atan(p.z, p.y) * .046, tw = sin((p.x + a) * 5200.) * .5 + .5, h = tw * .000030; vec2 g = abs(fract(vec2(p.x, a) * 172.) - .5); h += (smoothstep(.44, .49, g.x) + smoothstep(.44, .49, g.y)) * .000055; h += en3(p * vec3(150., 90., 90.)) * .00034 + en3(p * 420.) * .00010;
    float dk = p.y * .35 + p.z + .0300; if (p.y < 0. && b == ${B.yen}) { h -= smoothstep(.0011, .0, abs(dk)) * .00050; h += (dikis(dk - .0026, p.x) + dikis(dk + .0026, p.x)) * .00022; }
    if (b == ${B.manset}) h += (dikis(p.x + .0800, a * 1.) + dikis(p.x + .0968, a * 1.)) * .00026; return h; }
  if (b == ${B.orme}) {
    float avuc = smoothstep(-.10, -.24, ny), a = atan(p.z, p.y + .004), h = 0.;
    if (p.x < -.078) return sin(a * 74.) * .00016 + en3(p * 900.) * .00006;       /* lastikli örgü konç */
    /* ince keçi derisi: gözenek, gerginlik çizgileri, eklemde toplanan katlar */
    h += hc(p * 1250.) * mix(.000062, .000040, avuc) + en3(p * 520.) * .000060; float k1 = en3(vec3(p.x * 74., p.y * 130., p.z * 74.) + en3(p * 90.) * 2.2), k2 = en3(vec3(p.x * 190., p.y * 120., p.z * 120.) + 9.); k1 = 1. - abs(k1 * 2. - 1.); k2 = 1. - abs(k2 * 2. - 1.); h += k1 * k1 * .00062 + k2 * k2 * .00020;
    if (t >= 0.) { float e = min(abs(t - 1.), abs(t - 2.)), kt = 1. - abs(en3(vec3(t * 9., a * 2.6, 3.)) * 2. - 1.); h += kt * kt * .00095 * smoothstep(.42, .10, e); h -= smoothstep(.05, .0, e) * .00030 * avuc;
      float y = eYastik(t, ny); if (y < .0012) { float r = abs(sin((t < 1. ? t : t * .82) * 40.)); h += smoothstep(.0012, -.0004, y) * (.00050 + sqrt(r) * .00052); h += dikis(y - .0007, p.z + t * .03) * .00024; } }
    else { float d = ePanel(p); if (ny > .1 && d < .0016) { vec2 q = vec2(p.x, p.z) * 390.; q.x += step(.5, fract(q.y * .5)) * .5; vec2 g = fract(q) - .5; float dl = smoothstep(.24, .38, length(g * vec2(1., .92))); float ic = smoothstep(.0004, -.0006, d); h = mix(h, dl * .00040 + en3(p * 1600.) * .00005 - .00032, ic); h += dikis(d - .0009, p.x + p.z) * .00026 + smoothstep(.0016, .0004, abs(d - .0009)) * .00018; }
      if (avuc > .5) h -= smoothstep(.0016, .0, abs(p.z - p.x * .55 + .004)) * .00044 + smoothstep(.0014, .0, abs(p.z * .8 + p.x * .9 - .020)) * .00038; }
    /* biyeli yan dikiş */ h -= smoothstep(.045, .0, abs(ny + .17)) * .00044; h += dikis((ny + .27) * .0062, p.x) * .00024 + dikis((ny + .07) * .0062, p.x) * .00024; return h; }
  if (b == ${B.ten}) {
    float ic = smoothstep(-.10, -.35, ny), h = hc(p * 1500.) * .000030 + hc(p * 620.) * .000045 + en3(p * 300.) * .00010;
    /* el sırtı: kirişler, damarlar */ if (t < 0. && ny > .1) { h += smoothstep(.0042, .0, abs(fract((p.z + .0375) / .0188) - .5) * .0188) * .00085 * smoothstep(-.045, .012, p.x); float dm = abs(en3(vec3(p.x * 62., 2., p.z * 88.)) * 2. - 1.); h += smoothstep(.16, .0, dm) * .00062 * (1. - ic); }
    /* eklem kırışıkları */ if (t >= 0.) { float e = min(abs(t - 1.), abs(t - 2.)); float c = abs(sin((t + en3(p * 260.) * .05) * 62.)); h -= (1. - sqrt(c)) * .00046 * smoothstep(.30, .04, e) * (1. - ic); h -= (1. - sqrt(c)) * .00018 * (1. - ic); h -= smoothstep(.045, .0, e) * .00055 * ic; h += sin((p.x + p.z * .6) * 5200.) * .000020 * ic * smoothstep(2.2, 2.5, t); }
    else if (ic > .2) { h -= smoothstep(.0013, .0, abs(p.z - p.x * .55 + .004)) * .00055 + smoothstep(.0012, .0, abs(p.z * .8 + p.x * .9 - .020)) * .00050 + smoothstep(.0010, .0, abs(p.z * .95 - p.x * .2 - .006)) * .00036; }
    /* iz ve nasır */ h += smoothstep(.0011, .0, abs(p.x * .8 + p.z * 1.1 + .012 + sin(p.z * 300.) * .0006)) * .00042 * step(t, 0.) * step(.2, ny) * smoothstep(.020, .008, abs(p.z + .004)); return h; }
  if (b == ${B.deri}) { vec2 q = vec2(p.x, p.z) * 420.; vec2 g = abs(fract(vec2(q.x + q.y, q.x - q.y) * .5) - .5); return smoothstep(.10, .20, min(g.x, g.y)) * .00020 + hc(p * 1500.) * .00004; }
  if (b == ${B.ped}) { /* boğum yastığı: kapitone kaburgalar */ float r = abs(sin(p.x * 760. + p.z * 60.)); return sqrt(r) * .00062 + hc(p * 1400.) * .00005 + en3(p * 300.) * .00012; }
  if (b == ${B.kayis}) { vec2 q = vec2(p.x * 900., atan(p.z, p.y) * 34.); return (step(.5, fract(q.x * .5 + floor(q.y) * .5)) * .6 + abs(sin(q.y * 3.14))) * .00009; }
  if (b == ${B.cirt}) return en3(p * 2300.) * .00022;
  if (b == ${B.kaucuk}) { float h = en3(p * 1500.) * .000030 + en3(p * 260.) * .00016; if (t >= 0.) { float e = min(abs(t - 1.), abs(t - 2.)); h += sin(t * 44.) * .00022 * smoothstep(.36, .06, e); } if (p.x < -.058) h += sin(p.x * 900.) * .00012 * smoothstep(-.08, -.12, p.x); /* parmak içi tutuş dokusu */ if (ny < -.35 && p.x > -.02) { vec2 g = abs(fract(vec2(p.x + p.z, p.x - p.z) * 300.) - .5); h += smoothstep(.12, .30, min(g.x, g.y)) * .00016; } return h; }
  if (b == ${B.tulum}) { float a = atan(p.z, p.y) * .055; vec2 g = abs(fract(vec2(p.x, a) * 950.) - .5); float h = (g.x + g.y) * .000022 + en3(p * vec3(70., 55., 55.)) * .00085 + en3(p * 210.) * .00020; float dk = p.y * .3 + p.z + .036; if (p.y < 0.) h += smoothstep(.0085, .0070, abs(dk)) * .00034; return h; }
  if (b == ${B.bant}) { float a = atan(p.z, p.y) * .049; return en3(vec3(p.x * 240., a * 60., 3.)) * .00034 + en3(p * 900.) * .00004 + smoothstep(.0008, .0, abs(p.x + .1612 + a * .04)) * .00022; }
  return 0.; }
void eBoya(vec3 p, int b, float ny, float t){ b = eKol(p, b);
  float n1 = en3(p * 34.), n2 = en3(p * 130. + 7.), n3 = en3(p * 520.); eP = .92;
  if (b == ${B.yen} || b == ${B.manset}) {
    /* arazi deseni: geçişli zemin, üstünde orta boy lekeler, yatay fırça darbeleri, ince dallar */
    vec3 q = p * vec3(30., 44., 44.); q += (vec3(en3(q * 1.6 + 4.), en3(q * 1.6 + 19.), en3(q * 1.6 + 41.)) - .5) * 1.1; float gz = en3(p * 15. + 8.), a = en3(q) * .60 + en3(q * 2.7 + 3.) * .40, c = en3(q * 1.3 + 60.) * .58 + en3(q * 3.3 + 33.) * .42, d = en3(q * vec3(1.1, 3.4, 3.4) + 120.) * .55 + en3(q * vec3(3., 8., 8.) + 71.) * .45, e = en3(q * vec3(1.6, 4.6, 4.6) + 210.) * .5 + en3(q * 7. + 15.) * .5;
    vec3 r = mix(vec3(.196, .178, .122), vec3(.142, .152, .096), smoothstep(.38, .62, gz)); r = mix(r, vec3(.112, .126, .074), smoothstep(.535, .575, a) * .92); r = mix(r, vec3(.232, .212, .152), smoothstep(.555, .590, c) * .85); r = mix(r, vec3(.098, .070, .046), smoothstep(.600, .622, d) * .92); r = mix(r, vec3(.276, .258, .200), smoothstep(.645, .668, e) * .80); r = mix(r, vec3(.046, .046, .032), smoothstep(.655, .672, en3(q * vec3(1.9, 6., 6.) + 300.) * .6 + d * .4) * .9); if (b == ${B.manset}) r *= .86;
    float a2 = atan(p.z, p.y) * .046; vec2 g = abs(fract(vec2(p.x, a2) * 172.) - .5); r *= 1. - (smoothstep(.44, .49, g.x) + smoothstep(.44, .49, g.y)) * .13; r *= .84 + n3 * .30; r = mix(r, r * vec3(1.22, 1.16, 1.02) + .012, smoothstep(.55, .8, n1) * .4);
    /* kol altına oturan kir ve toz */ r = mix(r, vec3(.20, .155, .10), smoothstep(.60, .86, n1 * .6 + n2 * .4) * .30); eR = r; eP = .96; return; }
  if (b == ${B.orme}) {
    float avuc = smoothstep(-.10, -.24, ny), hu = hc(p * 1250.), as = smoothstep(.50, .80, n1 * .5 + n2 * .5);
    if (p.x < -.078) { eR = vec3(.020, .020, .021) * (.7 + n3 * .6); eP = .95; return; }
    /* siyah deri: kenarları açılmış, sırtı mat, tutulan yerleri cilalı */ vec3 r = vec3(.0265, .0255, .0250) * (.66 + n2 * .40 + hu * .30); r = mix(r, vec3(.078, .070, .062), as * .34); eP = .50 - hu * .06 + n2 * .16 + as * .14;
    /* avuç: süet */ r = mix(r, vec3(.044, .041, .039) * (.62 + n3 * .5 + n2 * .35), avuc); eP = mix(eP, .80 - n2 * .14, avuc);
    if (t >= 0.) { float y = eYastik(t, ny); if (y < .0012) { float g = abs(sin((t < 1. ? t : t * .82) * 40.)); r *= mix(1., .55 + sqrt(g) * .75, smoothstep(.0012, .0, y)); eP = mix(eP, .42 + n2 * .12, smoothstep(.0008, -.0004, y)); r = mix(r, vec3(.085, .082, .078), dikis(y - .0007, p.z + t * .03) * .8); } r *= 1. - smoothstep(.10, .0, min(abs(t - 1.), abs(t - 2.))) * .22; }
    else { float d = ePanel(p); if (ny > .1 && d < .0018) { vec2 q = vec2(p.x, p.z) * 390.; q.x += step(.5, fract(q.y * .5)) * .5; float dl = smoothstep(.24, .38, length((fract(q) - .5) * vec2(1., .92))), ic = smoothstep(.0004, -.0006, d); r = mix(r, vec3(.036, .037, .039) * (.10 + dl * (.80 + n3 * .5)), ic); eP = mix(eP, .93, ic); r = mix(r, vec3(.090, .087, .082), dikis(d - .0009, p.x + p.z) * .85); } }
    float bi = smoothstep(.045, .010, abs(ny + .17)); r *= 1. - bi * .5; r = mix(r, vec3(.090, .087, .082), max(dikis((ny + .27) * .0062, p.x), dikis((ny + .07) * .0062, p.x)) * .8);
    /* toz, kuru çamur */ eR = mix(r, vec3(.120, .098, .072), smoothstep(.62, .88, n1 * .7 + n3 * .3) * .20); return; }
  if (b == ${B.ten}) {
    float ic = smoothstep(-.10, -.35, ny); vec3 r = mix(vec3(.300, .158, .092), vec3(.215, .108, .062), smoothstep(.35, .75, n1)); r = mix(r, vec3(.420, .232, .158), ic * .75); r *= .88 + hc(p * 620.) * .16 + n3 * .08;
    if (t >= 0.) { float e = min(abs(t - 1.), abs(t - 2.)); r = mix(r, vec3(.285, .102, .066), smoothstep(.28, .02, e) * .55 * (1. - ic)); float c = abs(sin((t + en3(p * 260.) * .05) * 62.)); r *= 1. - (1. - sqrt(c)) * .50 * smoothstep(.30, .04, e) * (1. - ic); r = mix(r, vec3(.385, .165, .118), smoothstep(2.25, 2.9, t) * .45); }
    else { float bg = smoothstep(.012, .0, abs(p.x - .034)) * (1. - ic); r = mix(r, vec3(.270, .088, .058), bg * .5); float dm = abs(en3(vec3(p.x * 62., 2., p.z * 88.)) * 2. - 1.); r = mix(r, vec3(.190, .125, .105), smoothstep(.14, .0, dm) * .28 * (1. - ic)); r = mix(r, vec3(.430, .250, .190), smoothstep(.0011, .0, abs(p.x * .8 + p.z * 1.1 + .012 + sin(p.z * 300.) * .0006)) * .6 * step(.2, ny) * smoothstep(.020, .008, abs(p.z + .004))); }
    /* sıyrık: kabuk bağlamış */ float sy = smoothstep(.66, .74, en3(p * vec3(170., 120., 210.) + 31.)) * smoothstep(.56, .70, n1); r = mix(r, vec3(.120, .022, .014), sy * .75 * (1. - ic)); /* kir: çatlaklarda ve parmak uçlarında */ r = mix(r, vec3(.075, .055, .038), smoothstep(.52, .84, n2 * .55 + n1 * .45) * .55 + smoothstep(2.6, 3., t) * .18); eP = .62 + n2 * .14 - ic * .06;
    /* tırnak */ if (t > 2.40 && ny > .50) { float k = smoothstep(.50, .66, ny) * smoothstep(2.42, 2.50, t); vec3 tk = mix(vec3(.420, .235, .180), vec3(.50, .40, .31), smoothstep(2.84, 2.90, t)); tk = mix(tk, vec3(.050, .036, .026), smoothstep(2.90, 2.96, t) * .85); r = mix(r, tk * (.88 + n3 * .14), k); eP = mix(eP, .34, k); } eR = r; return; }
  if (b == ${B.deri}) { eR = vec3(.036, .034, .033) * (.60 + n2 * .42 + n3 * .30); eR = mix(eR, vec3(.080, .072, .064), smoothstep(.5, .8, n1) * .3); eP = .56; return; }
  if (b == ${B.ped}) { float r = sqrt(abs(sin(p.x * 760. + p.z * 60.))); eR = vec3(.0225, .0220, .0220) * (.45 + r * .80 + n3 * .2) + smoothstep(.62, .9, n2) * r * .030; eP = .40 + n2 * .14; return; }
  if (b == ${B.kaucuk}) { eR = vec3(.0165, .0170, .0165) * (.75 + n3 * .4) + smoothstep(.60, .85, n1 * .5 + n2 * .5) * vec3(.030, .028, .022); eP = .36 + n2 * .20 + smoothstep(.6, .85, n1) * .22; return; }
  if (b == ${B.tulum}) { float a = atan(p.z, p.y) * .055, dk = p.y * .3 + p.z + .036; vec3 r = vec3(.560, .375, .050) * (.86 + n1 * .20 + n3 * .06); if (p.y < 0.) r = mix(r, r * vec3(.78, .74, .70), smoothstep(.0085, .0070, abs(dk))); r = mix(r, vec3(.16, .115, .055), smoothstep(.56, .84, n1 * .55 + n2 * .45) * .42); r *= .92 + .08 * sin(a * 2600.) * sin(p.x * 2600.); eR = r; eP = .50 + n2 * .16; return; }
  if (b == ${B.bant}) { eR = vec3(.270, .278, .280) * (.80 + n2 * .28 + n3 * .10); eR = mix(eR, vec3(.09, .08, .06), smoothstep(.62, .85, n1) * .5); eP = .40 + n2 * .18; return; }
  if (b == ${B.kayis}) { eR = vec3(.026, .026, .027) * (.7 + n3 * .6); eP = .84; return; }
  if (b == ${B.cirt}) { eR = vec3(.030, .030, .031) * (.55 + n3 * .9); eP = .97; return; }
  if (b == ${B.saat}) { eR = vec3(.060, .062, .064); eP = .34 + n2 * .12; return; }
  if (b == ${B.kadran}) { eR = vec3(.010, .014, .013); eP = .16; return; }
  if (b == ${B.ekran}) { eR = vec3(.55, .80, .62); eP = .5; return; }
  eR = vec3(.2); }`;
/* koldaki saat: oyunun saatini gösterir (akrep, yelkovan); saniye gerçek zamanla tıklar */
const SAAT = { value: new THREE.Vector3(5.31, 0.84, 3.4) };
/* kadranın baskısı: on iki rakam, içte 24 saat halkası. Yazı tipi yüklenince bir kez daha basılır. */
const KADRAN = { value: null };
function kadranDokusu() {
  if (KADRAN.value) return; const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), t = KADRAN.value = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  const bas = () => {
    g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.save(); g.translate(n / 2, n / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; const R = n / 2;
    const yaz = (m, r, a, b, boy, yazi) => { g.font = `${b} ${boy}px ${yazi}`; const q = g.measureText(m), y = (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2; g.fillText(m, Math.sin(a) * r, -Math.cos(a) * r + y); };
    g.fillStyle = '#fff'; for (let i = 1; i <= 12; i++) yaz(String(i), R * 0.715, i * Math.PI / 6, 700, i % 3 ? 74 : 86, '"Saira Condensed","Arial Narrow",Arial');
    g.fillStyle = '#6a6a6a'; for (let i = 13; i <= 24; i++) yaz(String(i), R * 0.445, i * Math.PI / 6, 600, 30, '"Saira Condensed","Arial Narrow",Arial'); g.strokeStyle = '#3a3a3a'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, R * 0.545, 0, 7); g.stroke(); g.restore(); t.needsUpdate = true;
  }; bas(); document.fonts?.load?.('700 86px "Saira Condensed"', '12').then(bas, () => {});
}
export function kolSaati(saat, sn) { const T = Math.PI * 2, d = Math.floor(saat * 60) / 60; SAAT.value.set((d % 12) / 12 * T, (d % 1) * T, Math.floor(sn % 60) / 60 * T); }
function elYuzeyi() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aEl; attribute vec3 aDur; varying vec4 vEl; varying vec3 vDur; uniform vec3 uSaat;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvEl = aEl; vDur = aDur;\nif (aEl.x > ${B.akrep}. - .5) { float a = aEl.x < ${B.yelkovan}. - .5 ? uSaat.x : aEl.x < ${B.saniye}. - .5 ? uSaat.y : uSaat.z, c = -cos(a), n = sin(a); vec2 q = vec2(transformed.x + .118, transformed.z); transformed.xz = vec2(q.x * c - q.y * n - .118, q.x * n + q.y * c); }`); s.uniforms.uSaat = SAAT; kadranDokusu(); s.uniforms.uKadran = KADRAN;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uKadran;\n' + EL_GLSL)
      .replace('#include <color_fragment>', /* glsl */`int eB = int(vEl.x + .5); if (eB >= ${B.akrep}) eB = ${B.ekran}; eBoya(vDur, eB, vEl.y, vEl.z); float eRk = texture2D(uKadran, vec2(.5 + (vDur.x + .118) / .0288, .5 + vDur.z / .0288)).r; if (eB == ${B.kadran}) eR = mix(eR, vec3(.60, .84, .66), eRk); else eRk = 0.; diffuseColor.rgb = eR * mix(.42, 1., vEl.w);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = eP;')
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = eB == ${B.saat} ? .55 : 0.;`)
      .replace('#include <normal_fragment_maps>', /* glsl */`{ vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), dx = dFdx(vDur), dy = dFdy(vDur); float o = max(length(dx), length(dy)), k = clamp(1.5 - o * 1500., 0., 1.);
          if (k > .01 && fwidth(vEl.x) < .01) { float h = ey(vDur, eB, vEl.y, vEl.z), hx = ey(vDur + dx, eB, vEl.y + dFdx(vEl.y), vEl.z + dFdx(vEl.z)) - h, hy = ey(vDur + dy, eB, vEl.y + dFdy(vEl.y), vEl.z + dFdy(vEl.z)) - h; vec3 r1 = cross(py, normal), r2 = cross(normal, px); float d = dot(px, r1); normal = normalize(abs(d) * normal + sign(d) * (hx * r1 + hy * r2) * k); } }`)
      .replace('#include <opaque_fragment>', /* glsl */`{ /* kumaşın kenarında tüy parlaması */ float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.), tuy = eP > .8 ? pow(1. - nv, 3.) : 0.; outgoingLight += diffuseColor.rgb * tuy * reflectedLight.indirectDiffuse * 2.2; if (eB == ${B.ekran}) outgoingLight += vec3(.05, .16, .09); outgoingLight += vec3(.05, .16, .09) * eRk; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'el-yuzey7'; return m;
}
function malzeme() { return (MALZEME ??= elYuzeyi()); }

/** Yükleme ekranında çağrılır: ilk silah çekişinde donma olmasın. */
export function elleriHazirla() { geometriler(false); geometriler(true); }
/** Koruyucu giysi giyildi mi? Bütün eller (silah, telsiz, direksiyon) aynı anda değişir. */
const tazele = () => { const G = geometriler(); for (const r of AGLAR) { const ag = r.deref(); if (!ag) AGLAR.delete(r); else ag.geometry = G[ag.userData.taraf]; } };
export function elGiysisi(acik) { if (GIYSI === acik) return; GIYSI = acik; tazele(); }
/** Eldivenler alındı mı? (esirlik ve sürgün) */
export function elCiplak(acik) { if (CIPLAK === !!acik) return; CIPLAK = !!acik; tazele(); }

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
  ag.name = 'el-ag'; ag.userData.taraf = taraf; AGLAR.add(new WeakRef(ag));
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

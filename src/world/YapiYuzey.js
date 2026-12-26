/* ============================================================
   BORGENEKON — yapı yüzeyleri
   Duvarlar düz renk ya da parçadan parçaya farklı esneyen beton
   dokusuydu: küçük lentoda ince, uzun duvarda dev çatlaklar.
   Burada doku DÜNYA ÖLÇÜSÜNDE giydirilir: hangi boyda parça
   olursa olsun sıva sıva, taş taş büyüklüğünde görünür ve
   komşu parçalar arasında dikiş olmaz.
   Dokular renk çarpanıdır; asıl rengi malzeme verir.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';

/* Döşenebilir değer gürültüsü */
const N = 128, K = new Float32Array(N * N);
{ let s = 90211; for (let i = 0; i < K.length; i++) { s = (s * 16807) % 2147483647; K[i] = s / 2147483647; } }
const gur = (x, y, p) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % p) + p) % p, x1 = (x0 + 1) % p, y0 = (((yi % p) + p) % p) * N, y1 = ((((yi + 1) % p) + p) % p) * N;
  return (K[y0 + x0] * (1 - fx) + K[y0 + x1] * fx) * (1 - fy) + (K[y1 + x0] * (1 - fx) + K[y1 + x1] * fx) * fy;
};
const fbm = (u, v, f, o = 4) => {
  let t = 0, g = 0.5, s = 0;
  for (let i = 0; i < o && f <= N; i++) { t += gur(u * f, v * f, f) * g; s += g; g *= 0.5; f *= 2; }
  return t / s;
};
const yum = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const kar = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const kes = (i, j) => K[(((j * 7 + i * 13) % N) + N) % N * N + (((i * 5 + j * 11) % N) + N) % N];

/* f(u,v) -> [r,g,b (0-1 çarpan), yükseklik]; olcek: dokunun kaç metre kapladığı */
const TARIFLER = {
  siva: { olcek: 3.2, guc: 1.6, f: (u, v) => {
    const a = fbm(u, v, 4, 5), b = fbm(u + 0.3, v, 64, 2), leke = yum(0.56, 0.74, fbm(u, v + 0.4, 3, 4));
    const c = yum(0.006, 0.001, Math.abs(fbm(u + 0.7, v + 0.2, 3, 5) - 0.44)) * yum(0.62, 0.7, fbm(u, v, 2, 2));
    const s = 0.86 + a * 0.2 - b * 0.06;
    return [...kar(kar([s, s, s], [0.78, 0.73, 0.66], leke * 0.45), [0.5, 0.46, 0.42], c * 0.3), b * 0.3 + a * 0.3 - c * 0.05 - leke * 0.1];
  } },
  beton: { olcek: 2.6, guc: 1.7, f: (u, v) => {
    const a = fbm(u, v, 4, 5), b = fbm(u, v, 64, 2), cukur = yum(0.82, 0.9, fbm(u + 0.2, v + 0.6, 24, 2)) * 0.6;
    const kalip = Math.min((v * 4) % 1, 1 - (v * 4) % 1), k = yum(0.03, 0.0, kalip);
    const s = 0.78 + a * 0.3 - b * 0.08 - cukur * 0.25 - k * 0.16;
    return [s, s * 0.99, s * 0.965, b * 0.35 + a * 0.3 - cukur * 0.9 - k * 0.5];
  } },
  tas: { olcek: 2.4, guc: 2.2, f: (u, v) => {
    /* sıra sıra kesme taş */
    const s = Math.floor(v * 7), kay = kes(s, 3) * 0.7, x = u * 5 + kay, i = Math.floor(x), ax = x - i, ay = v * 7 - s;
    const t = kes(((i % 5) + 5) % 5, s), p = 0.45 + kes(((i % 5) + 5) % 5, s + 9) * 0.1;
    const derz = Math.min(Math.min(ax, 1 - ax) * 0.48 * (2 * p), Math.min(ay, 1 - ay) * 0.34), d = yum(0.0, 0.055, derz);
    const y = fbm(u, v, 16, 3), c = 0.68 + t * 0.32 + (y - 0.5) * 0.3;
    return [...kar([0.52, 0.5, 0.46], [c, c * (0.97 - t * 0.03), c * (0.92 - t * 0.06)], d), d * 1.1 + y * 0.5];
  } },
  ahsap: { olcek: 1.5, guc: 1.5, f: (u, v) => {
    const k = Math.floor(u * 8), e = Math.min(u * 8 - k, 1 - (u * 8 - k)), t = kes(k, 5);
    const lif = gur(u * 64, v * 4 + t * 9, 64) * 0.6 + gur(u * 32, v * 2 + t * 5, 32) * 0.4, d = yum(0.0, 0.06, e);
    const s = (0.66 + lif * 0.42 + t * 0.16) * (0.4 + 0.6 * d);
    return [s * 1.03, s, s * 0.95, d + lif * 0.35];
  } },
  kiremit: { olcek: 2.2, guc: 1.8, f: (u, v) => {
    const r = Math.floor(v * 7), x = u * 10 + (r % 2) * 0.5, i = Math.floor(x), ax = x - i, ay = v * 7 - r;
    const w = Math.sin(ax * Math.PI), t = kes(((i % 10) + 10) % 10, r), s = (0.5 + w * 0.42 + (1 - ay) * 0.14) * (0.78 + t * 0.34);
    return [s * 1.05, s, s * 0.95, w * 1.3 + (1 - ay) * 0.7];
  } },
  sac: { olcek: 1.6, guc: 1.6, f: (u, v) => {
    const w = Math.sin(u * Math.PI * 2 * 9) * 0.5 + 0.5, p = yum(0.55, 0.74, fbm(u, v, 5, 4)), s = 0.72 + w * 0.28;
    return [...kar([s, s, s], [0.95 * s, 0.6 * s, 0.4 * s], p * 0.75), w * 2.2];
  } },
  kaya: { olcek: 2.6, guc: 2.4, f: (u, v) => {
    const a = fbm(u, v, 4, 5), d = Math.abs(fbm(u, v + 0.5, 6, 4) - 0.5) * 2, l = yum(0.6, 0.72, fbm(u + 0.6, v, 10, 3));
    const s = 0.6 + a * 0.5 - yum(0.12, 0.0, d) * 0.22;
    return [...kar([s, s * 0.98, s * 0.94], [0.72, 0.7, 0.46], l * 0.35), a * 1.2 + d * 0.9];
  } },
  asfalt: { olcek: 3.4, guc: 1.3, f: (u, v) => {
    const b = fbm(u, v, 128, 1) * 0.7 + fbm(u + 0.5, v, 64, 1) * 0.3, a = fbm(u, v, 4, 4), c = yum(0.005, 0.001, Math.abs(fbm(u + 0.1, v + 0.5, 4, 5) - 0.5)) * yum(0.58, 0.68, fbm(u + 0.6, v + 0.2, 3, 3));
    const s = 0.76 + a * 0.22 + (b - 0.5) * 0.3 - c * 0.35;
    return [s, s, s * 1.01, b * 0.42 - c * 0.5];
  } },
  karo: { olcek: 1.6, guc: 1.1, f: (u, v) => {
    const x = u * 4, y = v * 4, e = Math.min(x % 1, 1 - x % 1, y % 1, 1 - y % 1), d = yum(0.0, 0.035, e);
    const t = kes(Math.floor(x), Math.floor(y)), a = fbm(u, v, 8, 3), s = (0.8 + t * 0.12 + (a - 0.5) * 0.22) * (0.55 + 0.45 * d);
    return [s, s * 0.985, s * 0.95, d + a * 0.1];
  } },
  boya: { olcek: 2.8, guc: 0.7, f: (u, v) => {
    /* içeride badanalı duvar: neredeyse düz, hafif fırça izi */
    const a = fbm(u, v, 3, 4), b = fbm(u + 0.2, v, 48, 1), s = 0.92 + (a - 0.5) * 0.14 + (b - 0.5) * 0.05;
    return [s, s * 0.996, s * 0.985, b * 0.35 + a * 0.3];
  } },
  yaprak: { olcek: 1.1, guc: 2.6, f: (u, v) => {
    /* sık yaprak: koyu aralıklar, açık uçlar */
    const a = fbm(u, v, 12, 3), b = fbm(u + 0.4, v + 0.3, 24, 2), d = yum(0.36, 0.6, a * 0.6 + b * 0.4), s = 0.34 + d * 0.62 + (b - 0.5) * 0.3;
    return [s * 0.97, s, s * 0.8, d * 1.3 + b * 0.6];
  } },
  tugla: { olcek: 1.6, guc: 1.6, f: (u, v) => {
    const r = Math.floor(v * 16), x = u * 6 + (r % 2) * 0.5, i = Math.floor(x), ax = x - i, ay = v * 16 - r;
    const e = Math.min(Math.min(ax, 1 - ax) * 2.6, Math.min(ay, 1 - ay)), d = yum(0.02, 0.12, e);
    const t = kes(((i % 6) + 6) % 6, r), y = fbm(u, v, 32, 2), s = 0.72 + t * 0.28 + (y - 0.5) * 0.3;
    return [...kar([0.74, 0.72, 0.68], [s, s * 0.96, s * 0.92], d), d + y * 0.3];
  } },
  tahta: { olcek: 1.5, guc: 1.4, f: (u, v) => {
    /* yatay bindirme tahta */
    const k = Math.floor(v * 9), e = v * 9 - k, t = kes(k, 5);
    const lif = gur(v * 64, u * 4 + t * 9, 64) * 0.6 + gur(v * 32, u * 2 + t * 5, 32) * 0.4, d = yum(0.0, 0.09, e);
    const s = (0.68 + lif * 0.4 + t * 0.14) * (0.45 + 0.55 * d);
    return [s * 1.03, s, s * 0.95, (1 - e) * 0.8 + d + lif * 0.3];
  } },
  kumas: { olcek: 0.5, guc: 0.9, f: (u, v) => {
    const a = Math.sin(u * Math.PI * 2 * 32) * 0.5 + 0.5, b = Math.sin(v * Math.PI * 2 * 32) * 0.5 + 0.5, q = fbm(u, v, 4, 4);
    const s = 0.8 + a * b * 0.12 + (q - 0.5) * 0.3;
    return [s, s, s, a * 0.4 + b * 0.4 + q * 0.6];
  } },
  parke: { olcek: 1.8, guc: 1.7, f: (u, v) => {
    /* kilit parke: dönüşümlü dizilmiş taşlar */
    const r = Math.floor(v * 10), x = u * 6 + (r % 2) * 0.5, i = Math.floor(x), ax = x - i, ay = v * 10 - r;
    const e = Math.min(Math.min(ax, 1 - ax) * 1.7, Math.min(ay, 1 - ay)), d = yum(0.0, 0.1, e);
    const t = kes(((i % 6) + 6) % 6, r + 21), y = fbm(u, v, 16, 3), s = 0.7 + t * 0.26 + (y - 0.5) * 0.34;
    return [...kar([0.4, 0.38, 0.35], [s, s * 0.985, s * 0.955], d), d * 1.1 + y * 0.35];
  } }
};

/** Bir yüzey dokusunun ham baytları: {a: renk (sRGB), b: normal}. */
const HAM = new Map();
export function yuzeyHam(tur, n) {
  const an = tur + n;
  let h0 = HAM.get(an);
  if (h0) return h0;
  const { f, guc } = TARIFLER[tur], a = new Uint8ClampedArray(n * n * 4), b = new Uint8ClampedArray(n * n * 4), h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = f(x / n, y / n), i = (y * n + x) * 4;
    /* doğrusal çarpan -> sRGB bayt */
    for (let k = 0; k < 3; k++) a[i + k] = Math.pow(Math.min(1, Math.max(0, r[k])), 1 / 2.2) * 255;
    a[i + 3] = 255; h[y * n + x] = r[3];
  }
  const e = guc * n / 256;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * e;
    const dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * e;
    const l = 1 / Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    b[i] = (-dx * l * 0.5 + 0.5) * 255; b[i + 1] = (dy * l * 0.5 + 0.5) * 255;
    b[i + 2] = (l * 0.5 + 0.5) * 255; b[i + 3] = 255;
  }
  HAM.set(an, h0 = { a, b });
  return h0;
}
export const yuzeyOlcek = (tur) => TARIFLER[tur].olcek;

const DOKULAR = new Map();
function dokuUret(tur) {
  let d = DOKULAR.get(tur);
  if (d) return d;
  const n = ayarlar.dokuCozunurluk >= 512 ? 512 : 256, ham = yuzeyHam(tur, n);
  const tuval = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const c1 = tuval(), c2 = tuval(), g1 = c1.getContext('2d'), g2 = c2.getContext('2d');
  const a = new ImageData(ham.a, n, n), b = new ImageData(ham.b, n, n);
  g1.putImageData(a, 0, 0); g2.putImageData(b, 0, 0);
  const doku = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, Number(ayarlar.al('anizotropik')) || 2);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  d = { map: doku(c1, true), normalMap: doku(c2, false) };
  DOKULAR.set(tur, d);
  return d;
}

/**
 * Malzemeyi dünya ölçekli yüzeye çevirir (rengi korunur).
 * @param {THREE.MeshStandardMaterial} m
 * @param {'siva'|'beton'|'tas'|'ahsap'|'kiremit'|'sac'|'asfalt'|'karo'} tur
 */
export function yuzeyVer(m, tur, normalGuc = 0.8) {
  const d = dokuUret(tur), o = TARIFLER[tur].olcek;
  m.map = d.map; m.normalMap = d.normalMap;
  m.normalScale = new THREE.Vector2(normalGuc, normalGuc);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', /* glsl */`
      { mat4 yM = modelMatrix;
        #ifdef USE_INSTANCING
          yM = modelMatrix * instanceMatrix;
        #endif
        vec3 yP = (yM * vec4(position, 1.)).xyz, yN = abs(normalize(mat3(yM) * normal));
        vec2 yU = yN.y > .62 ? yP.xz : (yN.x > yN.z ? vec2(yP.z, yP.y) : yP.xy);
        yU /= uYapiOlcek; vMapUv = yU; vNormalMapUv = yU; }`)
      .replace('#include <common>', '#include <common>\nuniform float uYapiOlcek;');
    s.uniforms.uYapiOlcek = { value: o };
  };
  m.customProgramCacheKey = () => 'yapi';
  /* Doku onay görmüş aynı renkteki malzemeler yine birleşebilir. */
  return m;
}

/** {ad: malzeme} tablosunu {ad: tür} tarifine göre giydirir. */
export function yuzeyleriVer(tablo, tarif) {
  for (const [ad, tur] of Object.entries(tarif)) if (tablo[ad]) yuzeyVer(tablo[ad], tur);
  return tablo;
}

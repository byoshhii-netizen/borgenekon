/* ============================================================
   BORGENEKON — Agac.js · AĞAÇLAR

   Her ağaç gövdeden başlayıp dallanarak kurulur: kök boğazı,
   çatallanan ana dallar, onlardan çıkan ince dallar ve uçlarında
   sürgün kartları. Kabuk kendi dokusunu taşır, yaprak sürgün
   sürgün çizilir; taç düz kart topu gibi durmaz.

   Radyasyon ağacı yok etmez, KURUTUR (bkz. modes/Kuruma.js):
   her örneğin 0–1 arası bir kuruluğu vardır. Yaprak önce sararıp
   kahverengiye döner, sonra kart kart dökülür; geriye çıplak
   gövde ve birkaç kuru yaprak kalır.
   ============================================================ */
import * as THREE from 'three';
import { RUZGAR, EGIL } from './Bitki.js';
import { ayarlar } from '../core/Settings.js';
import { MOBIL } from '../core/Donanim.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UST = V(0, 1, 0);
const rasgele = (t) => { let s = (t * 7919 + 13) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const karis = (a, b, t, k = 1) => `rgb(${a.map((v, i) => Math.round(Math.min(255, (v + (b[i] - v) * t) * k))).join()})`;

/* ------------------------------------------------------------
   Sürgün dokusu: dört göz (çınar, çam, kavak, iğde). Sürgün alt
   ortadan çıkar, yukarı uzar; kart o ucundan dala bağlanır.
   ------------------------------------------------------------ */
function yol(g, P, w0, w1, r) { for (let i = 0; i + 1 < P.length; i++) { const t = i / (P.length - 1); g.lineWidth = w0 + (w1 - w0) * t; g.strokeStyle = r; g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[i + 1][0], P[i + 1][1]); g.stroke(); } }
/** Bir filiz: hafif kıvrılan kırık çizgi. */
function filiz(r, x, y, a, u, n = 7, kiv = 0.22) { const P = [[x, y]]; for (let i = 0; i < n; i++) { a += (r() - 0.5) * kiv; x += Math.cos(a) * u / n; y += Math.sin(a) * u / n; P.push([x, y]); } P.a = a; return P; }
/** İki yarısı ayrı ton yaprak: ortadan kırık durur, damarı görünür. */
function yaprak(g, x, y, a, u, e, acik, koyu, damar) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = koyu; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(u * 0.25, -e, u * 0.72, -e * 0.9, u, 0); g.lineTo(0, 0); g.fill();
  g.fillStyle = acik; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(u * 0.25, e, u * 0.72, e * 0.9, u, 0); g.lineTo(0, 0); g.fill();
  g.strokeStyle = damar; g.lineWidth = Math.max(0.8, u * 0.028); g.beginPath(); g.moveTo(-u * 0.14, 0); g.lineTo(u * 0.96, 0); g.stroke(); g.restore();
}
const YAPRAKLI = (o) => (g, r, S) => {
  const k = S / 1024, dal = [filiz(r, S / 2, S * 1.01, -PI / 2, S * 0.88, 12, o.kiv ?? 0.16)], ana = dal[0];
  for (let i = 0; i < o.yan; i++) { const t = 0.06 + i / o.yan * 0.86, q = ana[Math.floor(t * 12)], s = i % 2 ? 1 : -1; dal.push(filiz(r, q[0], q[1], -PI / 2 + s * (o.ac + r() * 0.35), S * (o.boy - Math.abs(t - 0.38) * o.boy * 0.55) * (0.8 + r() * 0.35), 8, 0.26)); }
  for (const d of dal.slice(1)) if (r() < (o.alt ?? 0.8)) { const q = d[4], s = r() < 0.5 ? 1 : -1; dal.push(filiz(r, q[0], q[1], d.a + s * 0.7, S * o.boy * 0.42, 5, 0.3)); }
  const Y = []; dal.forEach((d, j) => { const n = Math.round((j ? o.sik : o.sik * 1.3) * d.length / 9); for (let i = 0; i < n; i++) { const t = 0.08 + r() * 0.95, f = Math.min(d.length - 2, Math.floor(t * (d.length - 1))), w = t * (d.length - 1) - f, x = d[f][0] + (d[f + 1][0] - d[f][0]) * w, y = d[f][1] + (d[f + 1][1] - d[f][1]) * w, yon = Math.atan2(d[f + 1][1] - d[f][1], d[f + 1][0] - d[f][0]), s = i % 2 ? 1 : -1; Y.push([x, y, yon + s * (0.5 + r() * 0.75), r()]); } });
  /* arkadakiler koyu, öndekiler açık: sürgünün derinliği olur */ Y.sort((a, b) => a[3] - b[3]);
  const ciz = (L, b0) => { for (const [x, y, a, q] of L) { const t = b0 + q * 0.5, u = o.u * k * (0.72 + r() * 0.5), kr = r() < 0.05 ? 1 : 0, A = kr ? [150, 128, 62] : o.acik, K = kr ? [96, 74, 36] : o.koyu; yaprak(g, x, y, a, u, u * o.e * (0.55 + r() * 0.5), karis(K, A, t + 0.12), karis(K, A, t - 0.08), karis(K, A, t + 0.3, 1.08)); } };
  ciz(Y.slice(0, Y.length * 0.45 | 0), 0); g.lineCap = 'round'; dal.forEach((d, j) => yol(g, d, (j ? 5 : 10) * k, 1.6 * k, o.dal)); ciz(Y.slice(Y.length * 0.45 | 0), 0.42);
};
const CAM = (g, r, S) => {
  const k = S / 1024, ana = filiz(r, S / 2, S * 1.01, -PI / 2, S * 0.62, 10, 0.2), dal = [ana]; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const q = ana[2 + (i * 0.9 | 0)], s = i % 2 ? 1 : -1; dal.push(filiz(r, q[0], q[1], -PI / 2 + s * (0.5 + r() * 0.6), S * (0.30 - i * 0.014) * (0.85 + r() * 0.3), 6, 0.3)); }
  const igne = (x, y, a, n, u, t0) => { for (let i = 0; i < n; i++) { const b = a + (r() - 0.5) * 2.5, L = u * (0.65 + r() * 0.45), t = t0 + r() * 0.45; g.strokeStyle = karis([22, 36, 22], [112, 132, 72], t); g.lineWidth = (2.0 + r() * 1.3) * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b) * L * 0.55, y + Math.sin(b) * L * 0.55 - L * 0.05, x + Math.cos(b) * L, y + Math.sin(b) * L); g.stroke(); } };
  for (const d of dal) for (let i = 2; i < d.length; i++) igne(d[i][0], d[i][1], d.a, 26, 100 * k, 0.02);
  dal.forEach((d, j) => yol(g, d, (j ? 7 : 12) * k, 3 * k, 'rgb(104,74,52)'));
  /* uçtaki püskül: kızılçamın iğnesi uzundur, dalın ucunda toplanır */ for (const d of dal) { const n = d.length - 1; for (let i = n - 2; i <= n; i++) igne(d[i][0], d[i][1], d.a, 46, 128 * k, 0.32 + (i - n + 2) * 0.1); }
};
const CIZ = [
  YAPRAKLI({ yan: 13, ac: 0.62, boy: 0.50, sik: 30, u: 74, e: 0.40, koyu: [30, 42, 18], acik: [118, 132, 66], dal: 'rgb(82,66,46)' }), CAM,
  YAPRAKLI({ yan: 15, ac: 0.24, boy: 0.42, sik: 30, u: 54, e: 0.46, koyu: [36, 50, 24], acik: [116, 130, 70], dal: 'rgb(108,96,72)', kiv: 0.08 }),
  YAPRAKLI({ yan: 13, ac: 0.58, boy: 0.46, sik: 34, u: 62, e: 0.17, koyu: [52, 62, 40], acik: [158, 166, 126], dal: 'rgb(100,88,70)' })
];
/** Türün sürgün gözü. */
const GOZ = [0, 2, 3, 1];

let doku = null, kabuk = null; const goz = () => (MOBIL || ayarlar.sade ? 512 : 1024);
function surgunDokusu() {
  if (doku) return doku; const S = goz(), W = S * 2, ham = new Uint8Array(W * W * 4), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true });
  CIZ.forEach((f, i) => {
    g.clearRect(0, 0, S, S); f(g, rasgele(i * 5 + 4), S); const p = g.getImageData(0, 0, S, S).data, x0 = (i % 2) * S, y0 = (i >> 1) * S; let R = 0, G = 0, B = 0, n = 0;
    for (let k = 0; k < p.length; k += 16) if (p[k + 3] > 200) { R += p[k]; G += p[k + 1]; B += p[k + 2]; n++; } R /= n; G /= n; B /= n;
    /* saydam pikselin rengi ortalamaya çekilir: kartın kenarında hale kalmaz */
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4, o = ((W - 1 - y0 - y) * W + x0 + x) * 4, t = p[k + 3] > 150; ham[o] = t ? p[k] : R; ham[o + 1] = t ? p[k + 1] : G; ham[o + 2] = t ? p[k + 2] : B; ham[o + 3] = x < 2 || x > S - 3 || y < 2 ? 0 : p[k + 3]; }
  });
  doku = new THREE.DataTexture(ham, W, W, THREE.RGBAFormat); doku.colorSpace = THREE.SRGBColorSpace; doku.anisotropy = Math.min(4, Number(ayarlar.al('anizotropik')) || 2); doku.generateMipmaps = true; doku.minFilter = THREE.LinearMipmapLinearFilter; doku.magFilter = THREE.LinearFilter; doku.needsUpdate = true; return doku;
}
/** Kabuk: boyuna yarıklar, aralarında levha levha kabuk. Gri tutulur, rengi türden gelir. */
function kabukDokusu() {
  if (kabuk) return kabuk; const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = rasgele(77); g.fillStyle = '#a9a6a0'; g.fillRect(0, 0, W, H);
  const sar = (f) => { for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { g.save(); g.translate(dx, dy); f(); g.restore(); } };
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, w = 5 + r() * 13, h = 26 + r() * 74, t = r(), e = (r() - 0.5) * 7; sar(() => { g.fillStyle = `rgba(${[150, 200, 226][(t * 3) | 0]},${[146, 194, 218][(t * 3) | 0]},${[138, 184, 206][(t * 3) | 0]},.5)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h * 0.12); g.lineTo(x + w * 0.9 + e, y + h * 0.9); g.lineTo(x + w * 0.3 + e, y + h); g.lineTo(x - w * 0.12, y + h * 0.5); g.fill(); }); }
  for (let i = 0; i < 74; i++) { let x = r() * W, y = r() * H; const P = [[x, y]], n = 6 + (r() * 7 | 0); for (let k = 0; k < n; k++) { x += (r() - 0.5) * 13; y += 13 + r() * 20; P.push([x, y]); } const w = 2 + r() * 4.5; sar(() => { for (const [d, f, q] of [[0, 'rgba(34,30,26,.85)', w], [w * 0.75, 'rgba(236,230,218,.34)', w * 0.5]]) { g.strokeStyle = f; g.lineWidth = q; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); P.forEach(([a, b], k) => (k ? g.lineTo(a + d, b) : g.moveTo(a + d, b))); g.stroke(); } }); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,18,15' : '240,236,226'},${0.05 + r() * 0.16})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 5); }
  kabuk = new THREE.CanvasTexture(c); kabuk.colorSpace = THREE.SRGBColorSpace; kabuk.wrapS = kabuk.wrapT = THREE.RepeatWrapping; kabuk.anisotropy = 4; return kabuk;
}

/* ------------------------------------------------------------
   Malzemeler
   ------------------------------------------------------------ */
const BK = `
  #ifdef USE_INSTANCING
    vec3 bk = instanceMatrix[3].xyz;
  #else
    vec3 bk = vec3(0.);
  #endif
`;
const DUS = '\nif (aKuru > .30 + aKart * .75) transformed = vec3(0., -2., 0.);\n';
let gMal = null, yMal = null, yDer = null;
function malzemeler() {
  if (gMal) return;
  gMal = new THREE.MeshLambertMaterial({ map: kabukDokusu(), vertexColors: true }); if (!ayarlar.sade && !MOBIL) { gMal.bumpMap = kabukDokusu(); gMal.bumpScale = 2.2; }
  gMal.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, RUZGAR);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZaman, uEgim; attribute float aKuru; varying float vKuru;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{\n${BK}\nfloat by = max(position.y, 0.); vKuru = aKuru;\n${EGIL('by')}\n}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKuru;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.34))) * vec3(1.02, .96, .88), vKuru * .8);');
  }; gMal.customProgramCacheKey = () => 'agac-govde2';
  yMal = new THREE.MeshLambertMaterial({ map: surgunDokusu(), alphaTest: 0.40, side: THREE.DoubleSide, vertexColors: true });
  const S = goz() * 2;
  yMal.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, RUZGAR);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZaman, uEsinti, uEgim; attribute float aKart, aKuru; varying float vKuru;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      {
      ${BK}
        float by = max(position.y, 0.), bf = uZaman * 1.15 + bk.x * .23 + bk.z * .17; vec2 bs = vec2(sin(bf) + sin(bf * 2.3 + position.x * 1.7) * .45, cos(bf * .8) * .6 + sin(bf * 2.9 + position.z * 1.9) * .35);
        transformed.xz += bs * uEsinti * .045 * by * (.35 + by * .1);
        /* yaprak titremesi: kartın dış ucu oynar, dala bağlı ucu durur */
        float uc = uv.y * ${'2.'} - floor(uv.y * 2.); transformed += vec3(sin(uZaman * 5.1 + aKart * 40.), cos(uZaman * 4.3 + aKart * 57.) * .6, sin(uZaman * 4.7 + aKart * 23.)) * (.35 + uEsinti) * .034 * uc;
        ${EGIL('by')} vKuru = aKuru; ${DUS}
      }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKuru;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <alphatest_fragment>', `{ vec2 bd = fwidth(vMapUv) * ${S}.; diffuseColor.a *= 1. + max(0., log2(max(bd.x, bd.y))) * .30; }
        { float kl = dot(diffuseColor.rgb, vec3(.35, .5, .15)); vec3 sari = kl * vec3(2.05, 1.42, .50), kahve = kl * vec3(1.42, .94, .58); diffuseColor.rgb = mix(diffuseColor.rgb, mix(sari, kahve, smoothstep(.25, .6, vKuru)), smoothstep(.02, .35, vKuru)); }
        #include <alphatest_fragment>`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float ge = pow(max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * (.05 + ge * .20); }
        #endif`);
  }; yMal.customProgramCacheKey = () => 'agac-yaprak2'; yMal.userData.mermiGecirir = true;
  /* gölge de yaprağıyla birlikte seyrelir */
  yDer = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: surgunDokusu(), alphaTest: 0.40, side: THREE.DoubleSide });
  yDer.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKart, aKuru;').replace('#include <begin_vertex>', '#include <begin_vertex>' + DUS); }; yDer.customProgramCacheKey = () => 'agac-golge2';
}

/* ------------------------------------------------------------
   Geometri: dallanan iskelet
   ------------------------------------------------------------ */
class Yig {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.k = []; }
  boru(N, R, s, renk, bas = 0) {
    const o = this.p.length / 3, v = V(), t = V(), e = V(), f = V(), yu = V(0.3, 0.1, 1).normalize(); let L = bas;
    N.forEach((n, j) => {
      if (j) L += n.distanceTo(N[j - 1]); t.copy(N[Math.min(N.length - 1, j + 1)]).sub(N[Math.max(0, j - 1)]).normalize(); e.crossVectors(t, yu).normalize(); f.crossVectors(t, e); const tur = Math.max(1, Math.round(R[0] * 6.28 / 0.55));
      for (let i = 0; i <= s; i++) { const a = i / s * 2 * PI, kb = 1 + 0.06 * Math.sin(a * 3 + j * 1.3) + (j < 2 && R[0] > 0.2 ? 0.16 * Math.max(0, Math.cos(a * 5 + 0.7)) * (1 - j * 0.5) : 0); v.copy(e).multiplyScalar(Math.cos(a)).addScaledVector(f, Math.sin(a)); this.p.push(n.x + v.x * R[j] * kb, n.y + v.y * R[j] * kb, n.z + v.z * R[j] * kb); this.n.push(v.x, v.y, v.z); this.u.push(i / s * tur, L * 0.62); const q = renk(n.y); this.c.push(...q); }
      if (j) for (let i = 0; i < s; i++) { const q = o + (j - 1) * (s + 1) + i; this.i.push(q, q + s + 1, q + 1, q + 1, q + s + 1, q + s + 2); }
    });
  }
  /** Sürgün kartı: tabanı c'de, d yönüne uzar, w enidir. */
  kart(c, d, w, g, h, tur, nor, k0, k1, no) {
    const i = GOZ[tur], S = 0.5, p = 0.004, a = (i % 2) * S + p, b = 1 - ((i >> 1) + 1) * S + 0.001, e = a + S - 2 * p, f = b + S - p, o = this.p.length / 3, v = V();
    for (const [x, y, s, t, k] of [[-0.5, 0, a, b, k0], [0.5, 0, e, b, k0], [0.5, 1, e, f, k1], [-0.5, 1, a, f, k1]]) { v.copy(c).addScaledVector(w, x * g).addScaledVector(d, y * h); this.p.push(v.x, v.y, v.z); const q = nor(v); this.n.push(q.x, q.y, q.z); this.u.push(s, t); this.c.push(k, k, k); this.k.push(no); }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [a, d, k] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ...(this.k.length ? [['aKart', this.k, 1]] : [])]) g.setAttribute(a, new THREE.Float32BufferAttribute(d, k)); g.setIndex(this.i); return g; }
}
const RENK = [[0.40, 0.335, 0.255], [0.52, 0.50, 0.43], [0.40, 0.355, 0.30], [0.47, 0.30, 0.205]];

/** Birim ağaç. tur: 0 çınar, 1 kavak, 2 iğde, 3 kızılçam. Boyları: 6,6 · 9,6 · 4,8 · 8,6 m. */
export function agacGeo(tur, tohum, uzak = false) {
  const r = rasgele(tohum), G = new Yig(), Y = new Yig(), H = [4.3, 9.2, 1.25, 8.1][tur], R0 = [0.27, 0.19, 0.20, 0.22][tur], S = [], kb = RENK[tur];
  const renk = (y) => { const t = Math.max(0, Math.min(1, y / 6)); /* kızılçamın üst gövdesi turuncuya döner */ const k = 0.72 + 0.36 * t; return tur === 3 ? [kb[0] * k * (1 + t * 0.28), kb[1] * k, kb[2] * k * (1 - t * 0.12)] : kb.map((v) => v * k); };
  /** Kıvrılarak uzayan dal; çek: yukarı (+) ya da aşağı (−) eğilme. */
  const dal = (p, d, u, w, n, kiv, cek) => { const N = [p.clone()], q = d.clone().normalize(), a = p.clone(); for (let i = 0; i < n; i++) { q.x += (r() - 0.5) * kiv; q.z += (r() - 0.5) * kiv; q.y += (r() - 0.5) * kiv * 0.6 + cek; q.normalize(); a.addScaledVector(q, u / n); N.push(a.clone()); } N.d = q.clone(); N.w = w; return N; };
  const ciz = (N, w0, w1, s) => G.boru(N, N.map((_, i) => w0 + (w1 - w0) * Math.pow(i / (N.length - 1), 0.8)), s, renk);
  const ara = (N, t) => { const f = Math.min(N.length - 1.001, t * (N.length - 1)), i = Math.floor(f); return N[i].clone().lerp(N[i + 1], f - i); };
  const yonu = (N, t) => { const i = Math.min(N.length - 2, Math.floor(t * (N.length - 1))); return N[i + 1].clone().sub(N[i]).normalize(); };
  const surgun = (p, d, o) => S.push([p, d.clone().normalize(), o]);
  /* gövde */ const egik = V((r() - 0.5) * [0.22, 0.03, 0.5, 0.20][tur], 1, (r() - 0.5) * [0.22, 0.03, 0.5, 0.20][tur]), GV = dal(V(0, -0.35, 0), egik, H + 0.35, R0, tur === 2 ? 4 : 8, [0.16, 0.025, 0.42, 0.10][tur], 0.02), uc = [0.12, 0.035, 0.15, 0.05][tur];
  G.boru(GV, GV.map((_, i) => { const t = i / (GV.length - 1); return (R0 + (uc - R0) * t) * (i === 0 ? 1.75 : i === 1 ? 1.12 : 1); }), uzak ? 4 : 10, renk);
  if (tur === 0 || tur === 2) {
    const nA = tur ? 5 : 8, U = tur ? 1.75 : 2.35, bas = tur ? 0.86 : 0.46;
    for (let i = 0; i < nA; i++) { const t = bas + (i / (nA - 1)) * (0.995 - bas), a = i * 2.4 + r() * 0.5, yuk = tur ? 0.75 + r() * 0.7 : 0.30 + t * 0.75 + r() * 0.25, d = V(Math.cos(a), yuk, Math.sin(a)), A = dal(ara(GV, t), d, U * (0.82 + r() * 0.35) * (tur ? 1 : 1.18 - t * 0.3), 0, 5, 0.34, 0.03), w = tur ? 0.085 : 0.11 - t * 0.03; if (!uzak || i % 2 === 0) ciz(A, w, 0.028, uzak ? 3 : 6);
      const nB = tur ? 5 : 6; for (let j = 0; j < nB; j++) { const q = 0.34 + j / nB * 0.66, yan = yonu(A, q), y2 = V((r() - 0.5) * 2, (r() - 0.25) * 1.3, (r() - 0.5) * 2).multiplyScalar(0.85).add(yan), B = dal(ara(A, q), y2, (tur ? 0.75 : 1.05) * (0.75 + r() * 0.5), 0, 3, 0.4, 0.01); if (!uzak) ciz(B, 0.030, 0.010, 4); surgun(B.at(-1), B.d, 1); surgun(ara(B, 0.45), B.d.clone().add(V((r() - 0.5) * 1.6, r() * 0.7, (r() - 0.5) * 1.6)), 0.9); }
      surgun(A.at(-1), A.d, 1.08); }
  } else if (tur === 1) {
    for (let i = 0; i < 34; i++) { const t = 0.13 + i / 33 * 0.84, a = i * 2.4, u = (1.55 * Math.sin(Math.min(1, (1.06 - t) * 1.9) * 1.5) + 0.25) * (0.85 + r() * 0.3), d = V(Math.cos(a) * 0.42, 1, Math.sin(a) * 0.42), A = dal(ara(GV, t), d, u, 0, 3, 0.10, 0.05); if (!uzak) ciz(A, 0.028, 0.008, 4); surgun(ara(A, 0.30), d.clone().add(V(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12)), 0.92); if (i % 2) surgun(ara(A, 0.75), A.d, 0.8); }
  } else {
    /* kızılçam: alt gövde çıplak, dallar kat kat, uçları yukarı kalkık, tepesi yayvan */
    for (let kt = 0; kt < 7; kt++) { const t = 0.44 + kt / 6 * 0.54, n = kt > 5 ? 3 : 4; for (let i = 0; i < n; i++) { const a = kt * 1.15 + i / n * 2 * PI + (r() - 0.5) * 0.7, u = (2.35 - Math.abs(t - 0.62) * 2.6) * (0.72 + r() * 0.5), A = dal(ara(GV, t - r() * 0.03), V(Math.cos(a), 0.14 + (t - 0.44) * 1.1, Math.sin(a)), u, 0, 4, 0.24, 0.055); if (!uzak || i % 2 === 0) ciz(A, 0.058 - kt * 0.004, 0.016, uzak ? 3 : 5);
      for (let j = 0; j < 4; j++) { const q = 0.40 + j * 0.18, s = j % 2 ? 1 : -1, y = yonu(A, q), yan = V(-y.z * s, 0.35, y.x * s).add(y); const B = dal(ara(A, q), yan, 0.55 + r() * 0.35, 0, 2, 0.3, 0.06); if (!uzak) ciz(B, 0.020, 0.009, 3); surgun(ara(B, 0.55), B.d, 0.95); } surgun(ara(A, 0.86), A.d, 1.1); } }
    surgun(GV.at(-1), V(0.1, 1, 0), 1.1); surgun(ara(GV, 0.96), V(0.7, 0.8, 0.3), 1); surgun(ara(GV, 0.95), V(-0.6, 0.8, -0.4), 1);
  }
  /* taç: ortası ve ışık gören dışı */ const mr = V(); let al = 1e9, us = -1e9, ey = 0; for (const [c, d] of S) { const q = c.clone().addScaledVector(d, 0.5); mr.add(q); al = Math.min(al, q.y); us = Math.max(us, q.y); } mr.divideScalar(S.length); for (const [c] of S) ey = Math.max(ey, Math.hypot(c.x - mr.x, c.z - mr.z));
  const nk = V(), nor = (v) => nk.copy(v).sub(mr).multiply(V(1, tur === 1 ? 0.25 : 0.9, 1)).normalize().addScaledVector(UST, 0.55).normalize(), B = [1.30, 1.15, 1.05, 1.02][tur], W = V(), W2 = V();
  const L = uzak ? S.filter((_, i) => i % (tur === 1 ? 3 : 4) === 0) : S, ok = uzak ? [1.95, 1.55, 1.95, 1.75][tur] : 1;
  for (const [c, d, o] of L) { const q = c.clone().addScaledVector(d, 0.5), dis = Math.min(1, Math.hypot((q.x - mr.x) / (ey + 0.4), (q.y - mr.y) / ((us - al) * 0.55 + 0.4), (q.z - mr.z) / (ey + 0.4))), k = (0.42 + 0.58 * dis) * (0.74 + 0.30 * (q.y - al) / (us - al + 0.01)), s = B * o * (0.86 + r() * 0.3) * ok; W.crossVectors(d, V(r() - 0.5, r() - 0.5, r() - 0.5)).normalize(); W2.crossVectors(d, W).normalize(); const p = c.clone().addScaledVector(d, -s * 0.12);
    for (const w of [W, W2]) Y.kart(p, d, w, s * (tur === 1 ? 0.8 : 1.06), s * (tur === 1 ? 1.25 : 1), tur, nor, k * 0.74, k * 1.08, r()); }
  return { govde: G.geo(), yaprak: Y.geo() };
}

/* ------------------------------------------------------------
   Kayıt, kurulum, uzak-yakın seçimi
   ------------------------------------------------------------ */
export const agacKaydi = [];
export function agacEkle(x, y, z, olcek, tur, don = 0) { agacKaydi.push({ x, y, z, o: olcek, tur, don, k: 0 }); }
export const agacSifirla = () => { agacKaydi.length = 0; KAROLAR = []; SERBEST.length = 0; };
const BEYAZ = new THREE.Color(1, 1, 1);
function ornekle(kok, geo, mal, L, ad, golge) {
  if (!L.length) return null; const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); const kr = new THREE.InstancedBufferAttribute(new Uint8Array(L.length), 1, true); kr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aKuru', kr); g.boundingSphere = geo.boundingSphere ?? (geo.computeBoundingSphere(), geo.boundingSphere); g.boundingBox = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox);
  const m = new THREE.InstancedMesh(g, mal, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = new THREE.Color();
  L.forEach((a, i) => { M.compose(V(a.x, a.y, a.z), q.setFromEuler(e.set(0, a.don, 0)), V(a.o, a.o * (a.oy ?? 1), a.o)); m.setMatrixAt(i, M); const t = ((i * 37) % 11) / 45, s = ((i * 53) % 13) / 13; m.setColorAt(i, k.setRGB(0.90 + t + s * 0.07, 0.92 + t, 0.88 + t - s * 0.10).multiply(a.renk ?? BEYAZ)); kr.array[i] = Math.round((a.k ?? 0) * 255); });
  m.castShadow = golge; m.receiveShadow = true; m.name = ad; m.userData.golgeKorumali = golge; if (mal === yMal && golge) m.customDepthMaterial = yDer; m.computeBoundingSphere(); m.raycast = () => {}; kok.add(m); return m;
}
const KARO_A = 150, YAKIN_A = 105; let KAROLAR = []; const SERBEST = [];
/** Kayıtlı bütün ağaçları kurar. 150 metrelik karolar yakındayken tam
    modelle ve gölgeli çizilir; uzaktakiler tür başına tek sade ağdadır,
    kaç ağaç olursa olsun sekiz çizim (bkz. agacSec). */
export function agaclariKur(kok) {
  malzemeler(); KAROLAR = []; const K = new Map(), G = new Map(), geo = (t, v, u) => { const k = t * 8 + v * 2 + u; let g = G.get(k); if (!g) G.set(k, g = agacGeo(t, 11 + t * 7 + v * 31, !!u)); return g; };
  for (const a of agacKaydi) { const i = Math.floor(a.x / KARO_A), j = Math.floor(a.z / KARO_A), v = Math.abs(i * 2 + j + Math.floor(a.x * 1.7)) % 3, k = `${i},${j},${a.tur},${v}`; let q = K.get(k); if (!q) K.set(k, q = { t: a.tur, v, L: [] }); q.L.push(a); }
  for (let t = 0; t < 4; t++) {
    const T = [...K.values()].filter((q) => q.t === t); if (!T.length) continue; const hepsi = T.flatMap((q) => q.L), U = geo(t, 0, 1), F = [ornekle(kok, U.govde, gMal, hepsi, 'uzakagac-govde', false), ornekle(kok, U.yaprak, yMal, hepsi, 'uzakagac-yaprak', false)]; for (const m of F) { m.frustumCulled = false; m.receiveShadow = false; /* tost: uzak ağ hiç çizilmez, karo görüş alanındaysa sade ağaç gösterir */ if (ayarlar.tost) m.visible = false; } let bas = 0;
    for (const { v, L } of T) { const N = geo(t, v, ayarlar.tost ? 1 : 0), g = ornekle(kok, N.govde, gMal, L, 'agac-govde', true), y = ornekle(kok, N.yaprak, yMal, L, 'agac-yaprak', true), m = V(); g.visible = y.visible = false; for (const a of L) m.add(V(a.x, a.y, a.z)); m.divideScalar(L.length); let r = 0; for (const a of L) r = Math.max(r, Math.hypot(a.x - m.x, a.z - m.z)); KAROLAR.push({ g, y, F, bas, n: L.length, m, r, u: 1, L }); bas += L.length; }
  }
}
/** Yakınına gidilmeyen yerlerin ağaçları: tür başına iki çizim. */
export function agacOrnekle(kok, L) { malzemeler(); for (let t = 0; t < 4; t++) { const T = L.filter((a) => a.tur === t); if (!T.length) continue; const G = agacGeo(t, 11 + t * 7, true), F = [ornekle(kok, G.govde, gMal, T, 'uzakagac-govde', false), ornekle(kok, G.yaprak, yMal, T, 'uzakagac-yaprak', false)], m = V(); for (const a of T) m.add(V(a.x, a.y, a.z)); m.divideScalar(T.length); let r = 0; for (const a of T) r = Math.max(r, Math.hypot(a.x - m.x, a.z - m.z)); SERBEST.push({ F, bas: 0, n: T.length, m, r, L: T }); } }
const _A = new THREE.Matrix4(), SIFIR = new THREE.Matrix4().makeScale(0, 0, 0);
/** Kameraya göre yakın ve uzak ağaçları seçer. @returns {boolean} yakın karo değişti mi */
export function agacSec(k) {
  let d = false; if (ayarlar.tost) { const f = ayarlar.al('gorusMesafesi'); for (const q of KAROLAR) q.g.visible = q.y.visible = Math.hypot(k.x - q.m.x, k.z - q.m.z) - q.r < f; return false; }
  for (const q of KAROLAR) { const u = Math.hypot(k.x - q.m.x, k.z - q.m.z) - q.r > YAKIN_A + (q.u ? 0 : 14) ? 1 : 0; if (u === q.u) continue; q.u = u; q.g.visible = q.y.visible = !u; for (const [n, F] of [[q.g, q.F[0]], [q.y, q.F[1]]]) { for (let i = 0; i < q.n; i++) { if (u) n.getMatrixAt(i, _A); F.setMatrixAt(q.bas + i, u ? _A : SIFIR); } F.instanceMatrix.needsUpdate = true; } d = true; } return d;
}
/* ---------- kuruma ---------- */
/** Kuruyabilen ağaç öbekleri (merkez, yarıçap, ağaçlar). */
export const agacObekleri = () => [...KAROLAR, ...SERBEST];
/** Öbeğin ağaçlarındaki k değerlerini ekrana yazar. */
export function kurulukYaz(q) { for (const [m, b] of [...(q.g ? [[q.g, 0], [q.y, 0]] : []), [q.F[0], q.bas], [q.F[1], q.bas]]) { const a = m.geometry.attributes.aKuru; for (let i = 0; i < q.n; i++) a.array[b + i] = Math.round(q.L[i].k * 255); a.needsUpdate = true; } }
/** Patlamanın ortasında kalan ağaç yerinde durmaz. */
export function agacYok(q, i, yok) {
  const a = q.L[i]; if (!!a.yok === !!yok) return; a.yok = !!yok; const M = q.g ? [q.g, q.y] : q.F, j = q.g ? i : q.bas + i; if (yok) { M[0].getMatrixAt(j, _A); a._M = _A.clone(); } for (const m of M) { m.setMatrixAt(j, yok ? SIFIR : a._M); m.instanceMatrix.needsUpdate = true; }
  if (q.g) for (const m of q.F) { m.setMatrixAt(q.bas + i, yok || !q.u ? SIFIR : a._M); m.instanceMatrix.needsUpdate = true; }
}

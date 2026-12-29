/* ============================================================
   Bitki.js — AĞAÇ, ÇALI, OT

   Ağaçlar yeşil toplardan, otlar tek tek üçgenlerden oluşuyordu;
   oyuna oyuncak görünümü veren en büyük kusur buydu. Burada
   yaprak kümeleri, iğne dalları, kuru çalı ve ot demetleri tek bir
   dokuya çizilir; gövdesi olan ağaçlara, çalılara ve ayak altındaki
   ota kart olarak giydirilir. Hepsi örneklenir (instancing):
   ormanın tamamı birkaç çizim çağrısıdır. Rüzgâr köşe
   gölgelendiricisinde eser, işlemciye yük bindirmez.
   ============================================================ */

import * as THREE from 'three';
import { gecitte } from './Terrain.js';
import { ayarlar } from '../core/Settings.js';

const C = 512, KOL = 4, SAT = 2;
export const KART = { CINAR: 0, CAM: 1, KAVAK: 2, ZEYTIN: 3, CALI: 4, GEVEN: 5, KURU: 6, YESIL: 7 };
export const RUZGAR = { uZaman: { value: 0 }, uEsinti: { value: 0.35 }, uEgim: { value: 0 } };
/** Rüzgâra yatma: gövde ile taç aynı eğriyi izler, vuruş dalga dalga gelir. */
const EGIL = (by) => `{ float eg = uEgim * (.72 + .28 * sin(dot(bk.xz, vec2(.86, .51)) * .09 - uZaman * 1.6)) + sin(uZaman * 1.05 + bk.x) * .05 * uEgim; transformed.xz += vec2(.86, .51) * eg * ${by} * ${by} * .0135; transformed.y -= eg * eg * ${by} * ${by} * .0012; }`;

const rasgele = (t) => { let s = (t * 7919 + 13) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const renk = (a, b, t, k = 1) => `rgb(${a.map((v, i) => Math.round((v + (b[i] - v) * t) * k)).join()})`;

function dal(g, r, x, y, a, u, w, f) {
  g.lineCap = 'round'; g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
  const k = (r() - 0.5) * 0.7, x1 = x + Math.cos(a + k) * u * 0.5, y1 = y + Math.sin(a + k) * u * 0.5, x2 = x + Math.cos(a) * u, y2 = y + Math.sin(a) * u;
  g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); return [x2, y2, x1, y1];
}
const yaprak = (g, x, y, a, u, e, f, damar) => {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(u * 0.4, -e, u, 0); g.quadraticCurveTo(u * 0.4, e, 0, 0); g.fill();
  if (damar) { g.strokeStyle = damar; g.lineWidth = 0.8; g.beginPath(); g.moveTo(1, 0); g.lineTo(u * 0.9, 0); g.stroke(); } g.restore();
};
const CIZ = [
  /* çınar / dişbudak dalı */ (g, r) => {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + r(), u = 120 + r() * 95; dal(g, r, 256, 256, a, u, 4 - k, 'rgb(74,60,42)'); }
    for (let i = 0; i < 1250; i++) { const t = i / 1250, a = r() * 6.283, d = Math.sqrt(r()) * 222 * (0.72 + 0.28 * Math.sin(a * 5 + 1)), x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d; yaprak(g, x, y, a + (r() - 0.5) * 1.8, 17 + r() * 15, 5 + r() * 4.5, renk([42, 58, 24], [128, 146, 62], t * 0.75 + r() * 0.25), t > 0.6 ? 'rgba(170,180,100,.35)' : null); } },
  /* kızılçam iğnesi */ (g, r) => {
    for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + r() * 0.5; let [x, y, x1, y1] = dal(g, r, 256, 256, a, 150 + r() * 65, 4, 'rgb(88,64,44)');
      for (let j = 0; j < 9; j++) { const q = j / 8, px = 256 * (1 - q) ** 2 + 2 * x1 * q * (1 - q) + x * q * q, py = 256 * (1 - q) ** 2 + 2 * y1 * q * (1 - q) + y * q * q;
        for (let n = 0; n < 26; n++) { const b = a + (r() - 0.5) * 2.7, u = 26 + r() * 26; g.strokeStyle = renk([30, 48, 28], [104, 126, 66], q * 0.6 + r() * 0.4); g.lineWidth = 1.2 + r(); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * u, py + Math.sin(b) * u); g.stroke(); } } } },
  /* kavak */ (g, r) => {
    for (let i = 0; i < 9; i++) dal(g, r, 256 + (r() - 0.5) * 60, 490, -1.57 + (r() - 0.5) * 0.5, 300 + r() * 130, 3, 'rgb(104,92,70)');
    for (let i = 0; i < 1150; i++) { const t = i / 1150, y = 20 + r() * 470, e = 185 * Math.sin(Math.min(1, (500 - y) / 220) * 1.57) * (0.6 + 0.4 * y / 500), x = 256 + (r() + r() - 1) * e; yaprak(g, x, y, r() * 6.283, 11 + r() * 10, 5 + r() * 4, renk([50, 66, 28], [146, 160, 78], t * 0.7 + r() * 0.3)); } },
  /* zeytin / iğde: gümüşi */ (g, r) => {
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + r() * 0.4; let [x, y] = dal(g, r, 256, 256, a, 130 + r() * 85, 3.4, 'rgb(96,84,68)');
      for (let n = 0; n < 62; n++) { const q = 0.15 + r() * 0.95, px = 256 + (x - 256) * q + (r() - 0.5) * 46, py = 256 + (y - 256) * q + (r() - 0.5) * 46; yaprak(g, px, py, a + (r() - 0.5) * 2, 15 + r() * 13, 2.6 + r() * 2, renk([62, 74, 46], [158, 166, 124], r())); } } },
  /* yeşil çalı */ (g, r) => {
    for (let i = 0; i < 26; i++) dal(g, r, 256 + (r() - 0.5) * 120, 505, -1.57 + (r() - 0.5) * 1.7, 190 + r() * 200, 2.6, 'rgb(84,68,46)');
    for (let i = 0; i < 980; i++) { const t = i / 980, a = 3.1416 + r() * 3.1416, d = Math.sqrt(r()), x = 256 + Math.cos(a) * d * 225, y = 500 + Math.sin(a) * d * 400 * (0.75 + 0.25 * Math.sin(a * 7)); yaprak(g, x, y, r() * 6.283, 12 + r() * 12, 3.6 + r() * 3, renk([40, 50, 24], [126, 132, 66], t * 0.65 + r() * 0.35)); } },
  /* geven: dikenli kuru çalı */ (g, r) => {
    const f = (x, y, a, u, k) => { const [x2, y2] = dal(g, r, x, y, a, u, k * 0.8 + 0.5, renk([82, 64, 42], [172, 142, 96], r())); if (k > 0) for (let i = 0; i < 3; i++) f(x + (x2 - x) * (0.5 + i * 0.25), y + (y2 - y) * (0.5 + i * 0.25), a + (r() - 0.5) * 1.7, u * 0.62, k - 1); };
    for (let i = 0; i < 17; i++) f(256 + (r() - 0.5) * 70, 506, -1.57 + (i / 16 - 0.5) * 2.5, 150 + r() * 70, 3);
    for (let i = 0; i < 420; i++) { const a = 3.1416 + r() * 3.1416, d = 0.35 + Math.sqrt(r()) * 0.65; yaprak(g, 256 + Math.cos(a) * d * 215, 500 + Math.sin(a) * d * 330, r() * 6.283, 8 + r() * 7, 2.2, renk([100, 98, 54], [168, 156, 98], r())); } },
  /* kuru ot demeti */ (g, r) => { for (let i = 0; i < 250; i++) otYap(g, r, i / 250, [104, 86, 50], [206, 182, 124], 0.35 + r() ** 1.5 * 0.65, r() < 0.12); },
  /* yeşil ot demeti */ (g, r) => { for (let i = 0; i < 270; i++) otYap(g, r, i / 270, [48, 62, 22], r() < 0.2 ? [186, 164, 92] : [138, 152, 66], 0.3 + r() ** 1.4 * 0.7, r() < 0.05); }
];
function otYap(g, r, t, a, b, h, basak) {
  const x = 256 + (r() * 2 - 1) * 190, e = (x - 256) * (r() * 0.24) + (r() - 0.5) * 80, y = 512, u = h * 455, w = 2.4 + r() * 3.4, tx = x + e, ty = y - u * (1 - Math.abs(e) / 700), mx = x + e * 0.22, my = y - u * 0.62;
  const q = g.createLinearGradient(0, y, 0, ty); q.addColorStop(0, renk(a, b, 0.05, 0.55)); q.addColorStop(0.5, renk(a, b, t * 0.6 + r() * 0.3)); q.addColorStop(1, renk(a, b, 0.55 + r() * 0.45, 1.05));
  g.fillStyle = q; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(mx - w * 0.8, my, tx, ty); g.quadraticCurveTo(mx + w * 0.8, my, x + w, y); g.fill();
  if (basak) { g.fillStyle = renk([150, 118, 62], [220, 190, 120], r()); for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(tx + (r() - 0.5) * 7, ty + k * 5, 2.2, 5, (r() - 0.5) * 1.1, 0, 6.3); g.fill(); } }
}

let doku = null;
export function bitkiDokusu() {
  if (doku) return doku;
  const c = document.createElement('canvas'); c.width = C * KOL; c.height = C * SAT; const g = c.getContext('2d', { willReadFrequently: true });
  CIZ.forEach((f, i) => { g.save(); g.beginPath(); g.rect((i % KOL) * C, Math.floor(i / KOL) * C, C, C); g.clip(); g.translate((i % KOL) * C, Math.floor(i / KOL) * C); f(g, rasgele(i + 3)); g.restore(); });
  /* Saydam piksellerin rengi kart ortalamasına çekilir: kenarda hale
     kalmaz. Tuval rengi alfayla çarpılmış saklar (az saydam pikselde
     renk bozulur), bu yüzden doku ham bayt dizisinden kurulur. */
  const W = c.width, H = c.height, ham = new Uint8Array(W * H * 4);
  for (let i = 0; i < CIZ.length; i++) {
    const x0 = (i % KOL) * C, y0 = Math.floor(i / KOL) * C, p = g.getImageData(x0, y0, C, C).data; let R = 0, G = 0, B = 0, n = 0;
    for (let k = 0; k < p.length; k += 16) if (p[k + 3] > 200) { R += p[k]; G += p[k + 1]; B += p[k + 2]; n++; }
    R /= n; G /= n; B /= n;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
      const k = (y * C + x) * 4, o = ((H - 1 - y0 - y) * W + x0 + x) * 4, a = p[k + 3] / 255, t = a > 0.6 ? 1 : 0;
      ham[o] = t ? p[k] : R; ham[o + 1] = t ? p[k + 1] : G; ham[o + 2] = t ? p[k + 2] : B; ham[o + 3] = p[k + 3];
    }
  }
  doku = new THREE.DataTexture(ham, W, H, THREE.RGBAFormat); doku.colorSpace = THREE.SRGBColorSpace; doku.anisotropy = Math.min(4, Number(ayarlar.al('anizotropik')) || 2);
  doku.generateMipmaps = true; doku.minFilter = THREE.LinearMipmapLinearFilter; doku.magFilter = THREE.LinearFilter; doku.needsUpdate = true;
  return doku;
}
export const kartUV = (i) => { const p = 5 / C, k = i % KOL, s = Math.floor(i / KOL); return [(k + p) / KOL, 1 - (s + 1 - p * 0.2) / SAT, (k + 1 - p) / KOL, 1 - (s + p) / SAT]; };

/** Yaprak malzemesi. esnek: rüzgârda sallanma; merkez: oyuncu çevresinde solma. */
export function bitkiMalzemesi({ esnek = 1, ek = null } = {}) {
  const m = new THREE.MeshLambertMaterial({ map: bitkiDokusu(), alphaTest: 0.38, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, RUZGAR, ek?.uni ?? {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZaman, uEsinti, uEgim;' + (ek?.bas ?? ''))
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        { ${ek ? 'vec3 bk = instanceMatrix[3].xyz;' : `
          #ifdef USE_INSTANCING
            vec3 bk = instanceMatrix[3].xyz;
          #else
            vec3 bk = vec3(0.);
          #endif`}
          float by = max(position.y, 0.), bf = uZaman * 1.15 + bk.x * .23 + bk.z * .17;
          vec2 bs = vec2(sin(bf) + sin(bf * 2.3 + position.x * 1.7) * .45, cos(bf * .8) * .6 + sin(bf * 2.9 + position.z * 1.9) * .35);
          transformed.xz += bs * uEsinti * ${esnek.toFixed(3)} * by * (.35 + by * .1);
          ${ek ? '' : `transformed += vec3(sin(uZaman * 7.3 + position.x * 9. + bk.z), cos(uZaman * 6.1 + position.z * 8.), 0.) * uEgim * .022 * min(by, 1.5);` + EGIL('by')} ${ek?.govde ?? ''} }`);
    /* ışık yaprağın içinden de geçer: arka yüz kararmaz, güneşe
       karşı bakınca kart ışır. Uzakta alfa güçlenir, taç seyrelmez. */
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <alphatest_fragment>', `{ vec2 bd = fwidth(vMapUv) * vec2(${C * KOL}., ${C * SAT}.); diffuseColor.a *= 1. + max(0., log2(max(bd.x, bd.y))) * .32; }\n#include <alphatest_fragment>`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float ge = pow(max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * (.055 + ge * .16); }
        #endif`);
  };
  m.customProgramCacheKey = () => 'bitki' + esnek + (ek ? ek.ad : '');
  m.userData.mermiGecirir = true;
  return m;
}

/** Ağaç gövdesi: taçla birlikte yatar. */
function govdeMalzemesi() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, RUZGAR); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZaman, uEgim;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { #ifdef USE_INSTANCING
      vec3 bk = instanceMatrix[3].xyz;
      #else
      vec3 bk = vec3(0.);
      #endif
      float by = max(position.y, 0.); ${EGIL('by')} }`); }; m.customProgramCacheKey = () => 'agac-govde'; return m;
}
/* ---------- geometri ---------- */
class Yig {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  kart(m, g, h, no, normal, k0, k1, tabandan = false) {
    const [a, b, c, d] = kartUV(no), o = this.p.length / 3, v = new THREE.Vector3(), y0 = tabandan ? 0 : -h / 2, y1 = tabandan ? h : h / 2;
    for (const [x, y, s, t, k] of [[-g / 2, y0, a, b, k0], [g / 2, y0, c, b, k0], [g / 2, y1, c, d, k1], [-g / 2, y1, a, d, k1]]) {
      v.set(x, y, 0).applyMatrix4(m); this.p.push(v.x, v.y, v.z); const q = normal(v); this.n.push(q.x, q.y, q.z); this.u.push(s, t); this.c.push(k, k, k);
    }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  boru(N, R, s, renkler) {
    const o = this.p.length / 3, v = new THREE.Vector3(), t = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3(), yu = new THREE.Vector3(0.3, 0.1, 1).normalize();
    N.forEach((n, j) => {
      t.copy(N[Math.min(N.length - 1, j + 1)]).sub(N[Math.max(0, j - 1)]).normalize(); e.crossVectors(t, yu).normalize(); f.crossVectors(t, e);
      for (let i = 0; i <= s; i++) { const a = i / s * 6.2832, c = Math.cos(a), d = Math.sin(a), kb = 1 + 0.07 * Math.sin(i * 5.1 + j * 1.3); v.copy(e).multiplyScalar(c).addScaledVector(f, d); this.p.push(n.x + v.x * R[j] * kb, n.y + v.y * R[j] * kb, n.z + v.z * R[j] * kb); this.n.push(v.x, v.y, v.z); this.u.push(i / s, j); const k = renkler(j / (N.length - 1), i); this.c.push(...k); }
      if (j) for (let i = 0; i < s; i++) { const q = o + (j - 1) * (s + 1) + i; this.i.push(q, q + 1, q + s + 1, q + 1, q + s + 2, q + s + 1); }
    });
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [a, d, k] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(a, new THREE.Float32BufferAttribute(d, k)); g.setIndex(this.i); return g; }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Birim ağaç (yaklaşık 6 m). tur: 0 çınar, 1 kavak, 2 iğde, 3 çam */
function agacGeo(tur, tohum, uzak = false) {
  const r = rasgele(tohum), G = new Yig(), Y = new Yig(), kb = [[0.150, 0.118, 0.082], [0.235, 0.215, 0.170], [0.165, 0.138, 0.105], [0.185, 0.110, 0.070]][tur];
  const kabuk = (t, i) => { const k = (0.62 + t * 0.5) * (0.82 + 0.3 * Math.sin(i * 2.7 + t * 9) ** 2); return kb.map((v) => v * k); };
  const ust = [], H = [6.2, 9.2, 4.6, 8.0][tur], egik = (r() - 0.5) * [0.8, 0.2, 1.2, 0.5][tur], q = new THREE.Quaternion(), M = new THREE.Matrix4(), e = new THREE.Euler();
  const eksen = (t) => V(egik * t * t, H * t, egik * 0.5 * Math.sin(t * 3)), kal = [0.27, 0.19, 0.21, 0.22][tur], tepe = [0.62, 0.97, 0.52, 0.95][tur];
  const N = Array.from({ length: 6 }, (_, i) => eksen(i / 5 * tepe)); N[0].y = -0.5;
  G.boru(N, N.map((_, i) => kal * (i ? 1 : 1.6) * (1 - i / 5 * 0.72)), uzak ? 4 : 8, kabuk);
  const dalli = (a, t, u, kalk, w) => { const o = eksen(t), b = V(o.x + Math.cos(a) * u * 0.55, o.y + u * kalk * 0.45, o.z + Math.sin(a) * u * 0.55), c = V(o.x + Math.cos(a) * u, o.y + u * kalk, o.z + Math.sin(a) * u); if (!uzak) G.boru([o, b, c], [w, w * 0.62, w * 0.22], 5, kabuk); return c; };
  if (tur === 1) for (let i = 0; i < 17; i++) { const t = 0.16 + i / 16 * 0.82, a = i * 2.4, u = 0.85 * Math.sin(Math.min(1, (1.03 - t) * 2.2) * 1.5) + 0.18, c = i % 2 ? eksen(t).add(V(Math.cos(a) * u * 0.4, 0, Math.sin(a) * u * 0.4)) : dalli(a, t * 0.94, u * 0.6, 1.7, 0.035); ust.push([c, 1.05 + u * 0.75, 2.0]); }
  else if (tur === 3) for (let i = 0; i < 26; i++) { const t = 0.30 + i / 25 * 0.67, a = i * 2.4 + r(), u = (1 - t) * 3.1 + 0.35; ust.push([dalli(a, t, u, 0.10 + (r() - 0.5) * 0.25, 0.05), 1.15 + u * 0.42, 1.0]); if (u > 1.3) ust.push([eksen(t).add(V(Math.cos(a) * u * 0.5, 0.12, Math.sin(a) * u * 0.5)), 1.2, 0.9]); }
  else { const nd = tur ? 7 : 9, R = tur ? 1.7 : 2.3; for (let i = 0; i < nd; i++) { const a = i * 2.4 + r() * 0.5, c = dalli(a, (tur ? 0.26 : 0.34) + r() * 0.24, R * (0.6 + r() * 0.45), 0.55 + r() * 0.65, 0.085); ust.push([c, 1.75 + r() * 0.5, 1]); for (let k = 0; k < 2; k++) ust.push([c.clone().add(V((r() - 0.5) * 1.7, r() * 0.9, (r() - 0.5) * 1.7)), 1.5 + r() * 0.5, 1]); } for (let i = 0; i < 6; i++) ust.push([eksen(0.8 + r() * 0.2).add(V((r() - 0.5) * 1.9, (r() - 0.2) * 0.8, (r() - 0.5) * 1.9)), 1.8, 1]); }
  /* uzaktan: üç yaprak öbeğinden biri, daha iri */ if (uzak) for (let i = 0, L = ust.splice(0); i < L.length; i += tur === 1 ? 2 : 3) ust.push([L[i][0], L[i][1] * (tur === 1 ? 1.3 : 1.62), L[i][2]]);
  const mr = V(0, 0, 0); let al = 1e9, us = -1e9; for (const [c] of ust) { mr.add(c); al = Math.min(al, c.y); us = Math.max(us, c.y); } mr.divideScalar(ust.length);
  const nk = V(0, 0, 0), normal = (v) => nk.copy(v).sub(mr).multiply(V(1, 0.8, 1)).addScaledVector(V(0, 1, 0), 0.9).normalize();
  for (const [c, s, oran] of ust) { const kar = Math.min(1, c.distanceTo(mr) / 2.2), k = (0.50 + 0.5 * kar) * (0.70 + 0.34 * (c.y - al) / (us - al + 0.01));
    for (let j = 0; j < (tur === 1 || uzak ? 2 : 3); j++) { if (tur === 3) e.set(-1.35 + r() * 0.7, r() * 6.28, 0, 'YXZ'); else if (tur === 1) e.set((r() - 0.5) * 0.25, j * 1.57 + r() * 0.6, (r() - 0.5) * 0.25); else e.set((r() - 0.5) * 1.7, j * 1.05 + r(), r() * 6.28); M.compose(c, q.setFromEuler(e), V(1, 1, 1)); Y.kart(M, s, s * oran, [0, 2, 3, 1][tur], normal, k * (tur === 1 ? 0.8 : 0.92), k * 1.06); if (tur === 3 && j) break; } }
  return { govde: G.geo(), yaprak: Y.geo() };
}

function caliGeo(no, tohum) {
  const Y = new Yig(), r = rasgele(tohum), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), nk = V(0, 0, 0);
  for (let j = 0; j < 4; j++) { e.set((r() - 0.5) * 0.35, j * 0.785 + r() * 0.3, 0); M.compose(V((r() - 0.5) * 0.25, -0.05, (r() - 0.5) * 0.25), q.setFromEuler(e), V(1, 1, 1)); Y.kart(M, 1.25, 1, no, (v) => nk.set(v.x * 0.9, 0.55 + v.y * 0.6, v.z * 0.9).normalize(), 0.55, 1.05, true); }
  return Y.geo();
}
export function otGeo() {
  const Y = new Yig(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let j = 0; j < 3; j++) { e.set(0, j * 1.05, 0); M.compose(V(0, -0.02, 0), q.setFromEuler(e), V(1, 1, 1)); Y.kart(M, 0.66, 0.40, KART.KURU, () => V(0, 1, 0), 0.62, 1.12, true); }
  return Y.geo();
}

/* ---------- kayıt ve kurulum ---------- */
export const agacKaydi = [];
export function agacEkle(x, y, z, olcek, tur, don = 0) { agacKaydi.push({ x, y, z, o: olcek, tur, don }); }
export const agacSifirla = () => { agacKaydi.length = 0; };

let gMal = null, yMal = null;
function ornekle(kok, geo, mal, L, ad, golge) {
  if (!L.length) return;
  const m = new THREE.InstancedMesh(geo, mal, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = new THREE.Color();
  L.forEach((a, i) => { M.compose(V(a.x, a.y, a.z), q.setFromEuler(e.set(0, a.don, 0)), V(a.o, a.o * (a.oy ?? 1), a.o)); m.setMatrixAt(i, M); m.setColorAt(i, k.setScalar(1).lerp(a.renk ?? BEYAZ, 1).multiplyScalar(0.88 + ((i * 37) % 11) / 45)); });
  m.castShadow = golge; m.receiveShadow = true; m.name = ad; m.userData.golgeKorumali = golge; m.computeBoundingSphere(); m.raycast = () => {}; kok.add(m);
}
const BEYAZ = new THREE.Color(1, 1, 1);

const KARO_A = 150, YAKIN_A = 105; let KAROLAR = [];
/** Kayıtlı bütün ağaçları kurar. 150 metrelik karolar yakındayken tam
    modelle ve gölgeli çizilir; uzaktakiler tür başına tek sade ağdadır,
    kaç ağaç olursa olsun sekiz çizim (bkz. agacSec). */
export function agaclariKur(kok) {
  gMal ??= govdeMalzemesi(); yMal ??= bitkiMalzemesi({ esnek: 0.045 }); KAROLAR = []; const K = new Map(), G = new Map(), geo = (t, v, u) => { const k = t * 4 + v * 2 + u; let g = G.get(k); if (!g) G.set(k, g = agacGeo(t, 11 + t * 7 + v * 31, !!u)); return g; };
  for (const a of agacKaydi) { const i = Math.floor(a.x / KARO_A), j = Math.floor(a.z / KARO_A), k = `${i},${j},${a.tur}`; let q = K.get(k); if (!q) K.set(k, q = { t: a.tur, v: (i + j) & 1, L: [] }); q.L.push(a); }
  for (let t = 0; t < 4; t++) {
    const T = [...K.values()].filter((q) => q.t === t); if (!T.length) continue; const hepsi = T.flatMap((q) => q.L), U = geo(t, 0, 1), n0 = kok.children.length; ornekle(kok, U.govde, gMal, hepsi, 'uzakagac-govde', false); ornekle(kok, U.yaprak, yMal, hepsi, 'uzakagac-yaprak', false); const F = kok.children.slice(n0); for (const m of F) { m.frustumCulled = false; m.receiveShadow = false; } let bas = 0;
    for (const { v, L } of T) { const Y = geo(t, v, 0), n = kok.children.length; ornekle(kok, Y.govde, gMal, L, 'agac-govde', true); ornekle(kok, Y.yaprak, yMal, L, 'agac-yaprak', true); const [g, y] = kok.children.slice(n), m = V(0, 0, 0); g.visible = y.visible = false; for (const a of L) m.add(V(a.x, a.y, a.z)); m.divideScalar(L.length); let r = 0; for (const a of L) r = Math.max(r, Math.hypot(a.x - m.x, a.z - m.z)); KAROLAR.push({ g, y, F, bas, n: L.length, m, r, u: 1 }); bas += L.length; }
  }
}
/** Yakınına gidilmeyen yerlerin ağaçları: tür başına iki çizim. */
export function agacOrnekle(kok, L) { gMal ??= govdeMalzemesi(); yMal ??= bitkiMalzemesi({ esnek: 0.045 }); for (let t = 0; t < 4; t++) { const T = L.filter((a) => a.tur === t), G = agacGeo(t, 11 + t * 7, true); ornekle(kok, G.govde, gMal, T, 'uzakagac-govde', false); ornekle(kok, G.yaprak, yMal, T, 'uzakagac-yaprak', false); } }
const _A = new THREE.Matrix4(), SIFIR = new THREE.Matrix4().makeScale(0, 0, 0);
/** Kameraya göre yakın ve uzak ağaçları seçer. @returns {boolean} yakın karo değişti mi */
export function agacSec(k) {
  let d = false; for (const q of KAROLAR) { const u = Math.hypot(k.x - q.m.x, k.z - q.m.z) - q.r > YAKIN_A + (q.u ? 0 : 14) ? 1 : 0; if (u === q.u) continue; q.u = u; q.g.visible = q.y.visible = !u; for (const [n, F] of [[q.g, q.F[0]], [q.y, q.F[1]]]) { for (let i = 0; i < q.n; i++) { if (u) n.getMatrixAt(i, _A); F.setMatrixAt(q.bas + i, u ? _A : SIFIR); } F.instanceMatrix.needsUpdate = true; } d = true; } return d;
}

/** Bozkır çalıları: yakında seçilen, yamaçta doku olan. */
export function calilariKur(kok, arazi, bosMu, yogunluk = 1) {
  const mal = bitkiMalzemesi({ esnek: 0.11 }), r = rasgele(501), y = arazi.sinirYaricap * 1.1, L = [[], [], [], []], n = Math.floor(1500 * Math.min(1.4, 0.35 + yogunluk));
  for (let i = 0; i < n; i++) {
    const x = (r() * 2 - 1) * y, z = (r() * 2 - 1) * y, ys = arazi.yesillik(x, z); if (Math.abs(z) < 8 && Math.abs(x) < 110) continue;
    if (r() > 0.45 + ys * 0.5 || gecitte(x, z, 1.4) || !bosMu(x, z, 1.0)) continue;
    const yesil = r() < ys * 0.75, uz = Math.hypot(x, z - 90) > 190, o = (yesil ? 0.8 + r() * 1.1 : 0.45 + r() * 0.75) * (uz ? 1.7 : 1);
    L[(yesil ? 2 : 0) + (z < 90 ? 0 : 1)].push({ x, z, y: arazi.yukseklik(x, z), o, oy: 0.7 + r() * 0.5, don: r() * 6.28 });
  }
  const A = caliGeo(KART.GEVEN, 5), B = caliGeo(KART.CALI, 9);
  L.forEach((l, i) => ornekle(kok, i < 2 ? A : B, mal, l, 'cali', false));
}

/** Karşı ülkenin ovası ve geçit: çalı, geven, kaya. Yapılar, yollar ve
    engel kutuları belli olduktan sonra kurulur. */
export function karsiCalilar(kok, arazi, yollar, kutular, kayaGeo, kayaMal, yogunluk = 1) {
  const mal = bitkiMalzemesi({ esnek: 0.11 }), r = rasgele(733), n = Math.floor(1150 * Math.min(1.4, 0.4 + yogunluk)), H = new Map(), h = 12, an = (x, z) => Math.floor(x / h) * 4096 + Math.floor(z / h);
  const koy = (x0, x1, z0, z1) => { for (let x = Math.floor(x0 / h); x <= Math.floor(x1 / h); x++) for (let z = Math.floor(z0 / h); z <= Math.floor(z1 / h); z++) { const k = x * 4096 + z; let L = H.get(k); if (!L) H.set(k, L = []); L.push([x0, x1, z0, z1]); } };
  for (const k of kutular) if (k.min.z < -90) koy(k.min.x - 0.9, k.max.x + 0.9, k.min.z - 0.9, k.max.z + 0.9);
  const yolda = (x, z) => { for (const y of yollar) { const dx = x - y.x, dz = z - y.z; if (Math.abs(dx * y.c - dz * y.s) < y.yarimG + 1 && Math.abs(dx * y.s + dz * y.c) < y.yarimD + 1) return true; } return false; };
  const bos = (x, z) => !(H.get(an(x, z)) ?? []).some((q) => x > q[0] && x < q[1] && z > q[2] && z < q[3]) && !yolda(x, z) && !gecitte(x, z, 1.8), L = [[], [], [], []], T = [];
  for (let i = 0; i < n; i++) {
    const on = i % 5 === 0, x = (r() * 2 - 1) * 268, z = on ? -100 - r() * 230 : -330 - r() * 520, ys = arazi.yesillik(x, z); if (r() > 0.5 + ys * 0.5 || !bos(x, z) || arazi.egim(x, z) > 0.8) continue;
    const yesil = r() < ys * 0.75, o = (yesil ? 0.9 + r() * 1.2 : 0.5 + r() * 0.9) * (Math.abs(x) > 200 ? 1.7 : 1); L[(yesil ? 2 : 0) + (z < -520 ? 1 : 0)].push({ x, z, y: arazi.yukseklik(x, z), o, oy: 0.7 + r() * 0.5, don: r() * 6.28 });
  }
  if (kayaGeo) for (let i = 0; i < 90; i++) { const x = (r() * 2 - 1) * 285, z = -110 - r() * 720; if (!bos(x, z) || (Math.abs(x) < 190 && z < -345 && r() < 0.8)) continue; T.push({ x, z, y: arazi.yukseklik(x, z) - 0.15, o: 0.5 + r() * r() * 2.6, oy: 0.7, don: r() * 6.28 }); }
  const A = caliGeo(KART.GEVEN, 5), B = caliGeo(KART.CALI, 9); L.forEach((l, i) => ornekle(kok, i < 2 ? A : B, mal, l, 'cali', false)); if (T.length) ornekle(kok, kayaGeo, kayaMal, T, 'kaya-karsi', true); return T;
}

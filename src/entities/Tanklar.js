/* ============================================================
   Tanklar.js — İKİ ORDUNUN ANA MUHAREBE TANKI

     KALKAN (Korhartu) : üstü baştan aşağı kamuflaj ağıyla örtülü,
       ok burunlu alçak kule, arkada kafes zırh, uzaktan komutalı
       makineli, sekizli sis havanı, antende küçük sancak
     BORAN (Volkarya)  : uzun basık tekne, içinde adam olmayan dar
       ve köşeli kule, boydan boya zırhlı etek, arkada kafes

   İkisi de oyunun kendi tasarımıdır. Ön taraf +Z; kule yerel
   y=0 kule halkasıdır. Palet yolu, namlu mili ve sol kapağın yeri
   AracModel.js ile Kapilar.js'in beklediği ölçüdedir.
   ============================================================ */
import { ayarlar } from '../core/Settings.js';
import * as THREE from 'three';
import { kurucuMalzeme } from '../core/Kurucu.js';
import { atlasCiz } from '../world/YapiMalzeme.js';
import { sancakCiz } from '../world/Sancak.js';
import { pahli, farYuvarlak, farKutu, camurluk, katli } from '../world/Kaporta.js';
import { ORTAM } from '../core/Ortam.js';

const PI = Math.PI, KA = 0x1b1d1c, B = 0x232624;
const kesit = (K, nk, g, x, mal, renk, ek = {}) => K.profil(nk.map(([z, y]) => [-z, y]), g, x, 0, 0, mal, renk, { ry: PI / 2, ...ek });

/* ---------------- kamuflaj ağı ----------------
   Lazerle yarılmış kumaş: her yarık bir dil bırakır, dil öne
   kıvrılır, arkasında gölge kalır. Doku aracın kendi uzayındadır;
   uzakta dokunun yerini ortalaması alır. */
let AG = null;
export function agMalzemesi() {
  if (AG) return AG; const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.97, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uIslakA: ORTAM.uIslak ?? { value: 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAp, vAn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAp = position; vAn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
#define AG_KAT ${ayarlar.sade ? 1 : 2}
varying vec3 vAp, vAn; uniform float uIslakA; float agY;
float ah(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ah3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float an(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(ah3(i), ah3(i + vec3(1,0,0)), f.x), mix(ah3(i + vec3(0,1,0)), ah3(i + vec3(1,1,0)), f.x), f.y), mix(mix(ah3(i + vec3(0,0,1)), ah3(i + vec3(1,0,1)), f.x), mix(ah3(i + vec3(0,1,1)), ah3(i + vec3(1,1,1)), f.x), f.y), f.z); }
/* yarık dilleri: her biri başka yöne kıvrılmış yaprak. x parlaklık, y yükseklik */
vec2 agDil(vec2 p){ p += vec2(sin(p.y * .55 + 1.3) * .35 + sin(p.y * 1.7) * .12, sin(p.x * .47) * .40 + sin(p.x * 1.31 + 2.) * .14); float en = 0.; vec2 r = vec2(.20, 0.);
 for (int k = 0; k < AG_KAT; k++) { vec2 o = p * (k == 0 ? 1. : 1.23) + float(k) * 13.7, hc = floor(o); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = hc + vec2(x, y); float a = ah(c + float(k) * 7.), b = ah(c + 31.7), e = ah(c + 71.3), ac = (a - .5) * 2.7 + (e > .82 ? 1.6 : 0.); vec2 g = o - c - .5 - (vec2(b, e) - .5) * .62; float ca = cos(ac), sa = sin(ac); g = vec2(ca * g.x - sa * g.y, sa * g.x + ca * g.y); g.x += g.y * g.y * (b - .5) * .9;
  float u = g.y / (.62 + .26 * e), en2 = (.25 + .17 * b) * sqrt(max(0., 1. - u * u)) * (1. - .28 * u); float d = en2 - abs(g.x); if (d <= 0. || abs(u) >= 1.) continue; float yan = g.x / max(en2, .02), kiv = (b > .5 ? yan : -yan) * .5 + .5, h = .30 + e * .42 + kiv * .26 - u * .12 - float(k) * .16; if (h > en) { en = h; r = vec2(mix(.40, 1.16, kiv * .66 + .34 * smoothstep(1., -.6, u)) * (.76 + a * .42) * mix(.55, 1., smoothstep(0., .07, d)) * (.62 + .5 * h), h); } } } return r; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 n = abs(vAn); vec2 q = n.y > max(n.x, n.z) ? vAp.xz : n.x > n.z ? vAp.zy : vAp.xy; q *= 15.; float iz = max(length(dFdx(q)), length(dFdy(q))), yk = 1. - smoothstep(.30, .85, iz);
  vec2 d = yk > .01 ? agDil(q) : vec2(.62, .4); agY = d.y * .012 * yk; float t = mix(.72, d.x, yk);
  /* leke: geniş ve keskin kenarlı dört renk, kenarı dillerle tırtıklanır */
  vec3 w = vAp * vec3(1.15, 1.5, 1.05) + (d.y - .4) * .05; w += (vec3(an(w * 2.1 + 3.), an(w * 2.1 + 17.), an(w * 2.1 + 41.)) - .5) * .9; float a = an(w * .95 + 5.), b = an(w * .95 + 61.), c = an(w * 1.25 + 97.);
  vec3 r = mix(vec3(.135, .155, .090), vec3(.195, .210, .132), smoothstep(.35, .7, an(w * 2.6 + 9.))); r = mix(r, vec3(.140, .088, .062), smoothstep(.585, .610, a)); r = mix(r, vec3(.060, .070, .074), smoothstep(.610, .635, b)); r = mix(r, vec3(.245, .248, .172), smoothstep(.665, .695, c));
  r *= t; diffuseColor.rgb *= r * mix(1., .62, uIslakA); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (dFdx(agY) * r1 + dFdy(agY) * r2); normal = normalize(abs(dt) * normal - gr * .8 + 1e-9); }`);
  };
  m.customProgramCacheKey = () => 'kamuflaj-agi'; AG = kurucuMalzeme(m); AG.shadowSide = THREE.DoubleSide; return AG;
}

const nisanV = () => atlasCiz('boran-nisan', 96, 96, (c, w) => { c.fillStyle = '#46523a'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.fillStyle = '#15303d'; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.strokeStyle = '#ece7da'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#d9691e'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, r = i % 2 ? 8 : 30; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.setTransform(1, 0, 0, 1, 0, 0); });
const kapiNo = (no, volk) => atlasCiz('tno' + no + volk, 160, 56, (c, w, h) => { c.fillStyle = volk ? '#46523a' : '#4a5337'; c.fillRect(0, 0, w, h); c.fillStyle = '#ece7da'; c.font = '700 42px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(no, w / 2, h / 2 + 2); });
const bayrakUV = () => atlasCiz('tank-sancak', 150, 100, (c, w, h) => sancakCiz(c, w, h));

/* ---------------- ortak parçalar ---------------- */
/** Kafes zırh: yatay lamalar ve dikmeler. a,b: [x,z] uçları */
function kafes(K, a, b, y0, y1, n, renk, dikme = 4) {
  const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx); K.it((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, ry); for (let i = 0; i < n; i++) K.kutu(u, 0.022, 0.045, 0, y0 + (y1 - y0) * i / (n - 1), 0, 'metal', renk); for (let i = 0; i < dikme; i++) K.kutu(0.035, y1 - y0 + 0.05, 0.03, -u / 2 + u * i / (dikme - 1), (y0 + y1) / 2, -0.03, 'metal', renk); K.cek();
}
/** Çelik kancalı çekme halkası. */
const kanca = (K, x, y, z, renk) => { pahli(K, 0.13, 0.20, 0.07, x, y, z, 'metal', renk, { pah: 0.014 }); K.simit(0.062, 0.022, x, y - 0.06, z + 0.075, 'metal', renk, { s: 14, ry: PI / 2 }); K.silindir(0.026, 0.026, 0.17, x, y + 0.02, z + 0.05, 'metal', 0x55584f, { rz: PI / 2, s: 8 }); };
/** Üçlü far: zırhlı yuvada. */
const farYuva = (K, x, y, z, rx, R) => { K.it(x, y, z, 0, rx); pahli(K, 0.40, 0.19, 0.12, 0, 0, -0.03, 'saten', R.k, { pah: 0.026 }); K.kutu(0.33, 0.12, 0.012, 0, 0, 0.030, 'duz', 0x0c0d0d); for (const q of [-0.095, 0, 0.095]) farYuvarlak(K, q, 0, 0.044, 0.040, { mal: 'saten', cerceve: 0x9aa09a }); pahli(K, 0.42, 0.030, 0.10, 0, 0.105, 0.035, 'saten', R.k, { pah: 0.008 }); K.cek(); };
/** Motor güvertesi: panjurlar, doldurma kapakları. */
function motorGuverte(K, R, y, z0, z1, g) {
  const d = z1 - z0, m = (z0 + z1) / 2; for (const s of [-1, 1]) { pahli(K, g, 0.05, d, s * (g / 2 + 0.05), y, m, 'saten', R.k, { pah: 0.014 }); K.kutu(g - 0.14, 0.01, d - 0.16, s * (g / 2 + 0.05), y + 0.027, m, 'duz', KA); const n = Math.round((d - 0.2) / 0.125); for (let i = 0; i <= n; i++) K.kutu(g - 0.16, 0.045, 0.016, s * (g / 2 + 0.05), y + 0.042, z0 + 0.10 + i * (d - 0.2) / n, 'saten', R.k, { rx: 0.7 }); for (const x of [-0.27, 0, 0.27]) K.kutu(0.02, 0.035, d - 0.16, s * (g / 2 + 0.05) + x, y + 0.045, m, 'saten', R.k); }
}
/** Uzaktan komutalı ağır makineli; örtü verilirse üstü ağlıdır. */
function uzaktanMakineli(K, R, x, y, z, ortu) {
  K.torna([[0.30, 0], [0.30, 0.13], [0.25, 0.17], [0.18, 0.18], [0.18, 0.24], [0.001, 0.25]], x, y, z, ortu ? 'ag' : 'saten', ortu ? 0xffffff : R.k, { s: 24 }); K.it(x, y + 0.24, z); pahli(K, 0.44, 0.07, 0.34, 0, 0.02, 0, 'saten', R.k, { pah: 0.016 });
  for (const s of [-1, 1]) { pahli(K, 0.055, 0.40, 0.30, s * 0.20, 0.22, 0.02, 'saten', R.k, { pah: 0.016 }); K.silindir(0.06, 0.06, 0.03, s * 0.238, 0.30, 0.03, 'metal', R.d, { rz: PI / 2, s: 12 }); }
  /* silah gövdesi, kaburgalı namlu, alev gizleyen */ pahli(K, 0.13, 0.17, 0.66, 0, 0.30, 0.08, 'metal', 0x2a2c2c, { pah: 0.018 }); K.torna([[0.034, 0], [0.034, 0.10], [0.046, 0.12], [0.046, 0.40], [0.023, 0.44], [0.021, 1.02], [0.036, 1.04], [0.036, 1.18], [0.014, 1.18]], 0, 0.31, 0.40, 'metal', 0x1d1f20, { rx: PI / 2, s: 14 }); for (let i = 0; i < 7; i++) K.simit(0.046, 0.006, 0, 0.31, 0.54 + i * 0.038, 'metal', 0x2f3233, { s: 12, k: 4 });
  /* mühimmat kutusu, şerit yolu */ pahli(K, 0.21, 0.24, 0.40, 0.36, 0.27, 0.0, 'saten', R.k, { pah: 0.018 }); K.kutu(0.215, 0.012, 0.405, 0.36, 0.34, 0.0, 'duz', B); K.boru([[0.26, 0.30, 0.06], [0.16, 0.36, 0.08], [0.06, 0.33, 0.08]], 0.032, 'metal', 0x6a5a30, { s: 5 });
  /* gündüz, gece ve mesafe gözleri */ pahli(K, 0.24, 0.26, 0.30, -0.37, 0.27, 0.10, 'saten', R.k, { pah: 0.026 }); K.kutu(0.19, 0.20, 0.012, -0.37, 0.27, 0.252, 'duz', 0x0b0c0c); for (const [a, b, r, k] of [[-0.415, 0.315, 0.040, 0x35586a], [-0.325, 0.315, 0.030, 0x6a4a35], [-0.37, 0.215, 0.034, 0x2c3a40]]) { K.silindir(r + 0.010, r + 0.010, 0.03, a, b, 0.262, 'metal', R.d, { rx: PI / 2, s: 16 }); K.silindir(r, r, 0.01, a, b, 0.279, 'parlak', k, { rx: PI / 2, s: 16 }); }
  if (ortu) { K.kure(1, 0.02, 0.36, -0.10, 'ag', 0xffffff, { o: [0.40, 0.24, 0.32], s: 14 }); K.kure(1, 0.35, 0.40, -0.02, 'ag', 0xffffff, { o: [0.17, 0.13, 0.25], s: 10 }); }
  K.cek();
}
/** Sis havanı takımı: n tüp yan yana, iki sıra. */
const sisTakimi = (K, x, y, z, ry, rx, n, R, r = 0.042) => { K.it(x, y, z, ry, rx); pahli(K, n * r * 2.35 + 0.05, r * 5.4, 0.06, 0, 0, -0.10, 'metal', R.d, { pah: 0.01 }); for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const a = (i - (n - 1) / 2) * r * 2.35; K.silindir(r, r, 0.24, a, q * r * 1.2, 0, 'saten', R.k, { rx: PI / 2, s: 12 }); K.silindir(r * 0.84, r * 0.84, 0.01, a, q * r * 1.2, 0.122, 'duz', KA, { rx: PI / 2, s: 12 }); } K.cek(); };
/** Kapilar.js'in ayırdığı sol kapak: yeri ve ölçüsü değişmez. */
const solKapak = (K, R) => { K.torna([[0.33, 0], [0.33, 0.04], [0.29, 0.07], [0.001, 0.085]], -0.60, 0.80, -0.38, 'saten', R.k, { s: 24 }); K.simit(0.09, 0.011, -0.60, 0.885, -0.45, 'metal', R.d, { rx: PI / 2, s: 12 }); };
const periskop = (K, x, y, z, a, R) => { K.it(x, y, z, a); pahli(K, 0.14, 0.09, 0.07, 0, 0, 0, 'saten', R.k, { pah: 0.012 }); K.kutu(0.105, 0.045, 0.01, 0, 0.01, 0.037, 'parlak', 0x2c3a40); K.cek(); };
const anten = (K, x, y, z, u, R) => { K.torna([[0.06, 0], [0.06, 0.05], [0.035, 0.07], [0.035, 0.16], [0.015, 0.19]], x, y, z, 'metal', R.d, { s: 12 }); K.boru([[x, y + 0.16, z], [x + 0.02, y + 0.16 + u * 0.5, z - 0.06], [x + 0.06, y + 0.16 + u, z - 0.24]], 0.009, 'metal', KA, { s: 4 }); };

/* ============================================================
   KALKAN
   ============================================================ */
/** Etek: alt kenarı dalgalı sarkan ağ; önde tekerin üstünden yukarı kesilir. */
function agEtek(K, x, z0, z1, ust, alt, on) {
  const P = [[z0, ust], [z1, ust], ...on], n = Math.round((on.at(-1)[0] - z0) / 0.17); for (let i = 1; i < n; i++) { const t = i / n, z = on.at(-1)[0] + (z0 - on.at(-1)[0]) * t; P.push([z, alt + (i % 2 ? 0.045 : -0.03) + Math.sin(i * 2.3) * 0.025]); } P.push([z0, alt + 0.02]); kesit(K, P, 0.07, x, 'ag', 0xffffff);
}
export function kalkanGovde(K, R, no) {
  /* tekne: alt gövde sac, üst güverte baştan sona ağ altında */
  kesit(K, [[-3.22, 0.52], [-3.32, 1.02], [2.95, 1.02], [2.72, 0.40], [-2.9, 0.40]], 2.14, 0, 'saten', R.k);
  kesit(K, [[-1.95, 1.00], [-1.95, 1.40], [1.30, 1.42], [1.95, 1.375], [3.02, 1.175], [3.26, 1.06], [3.32, 0.93], [3.18, 0.80], [2.9, 0.80], [2.4, 1.0]], 2.10, 0, 'ag', 0xffffff);
  /* ön alt levha */ kesit(K, [[2.95, 0.84], [3.30, 0.90], [3.02, 0.42], [2.72, 0.38]], 2.06, 0, 'ag', 0xffffff);
  for (const s of [-1, 1]) {
    /* palet üstü: güverteyle bir, omzu yuvarlak, önde aşağı kıvrılır */
    kesit(K, [[-1.95, 1.06], [-1.95, 1.395], [1.30, 1.415], [1.95, 1.365], [2.85, 1.185], [3.12, 1.10], [3.27, 0.98], [3.30, 0.84], [3.20, 0.82], [3.10, 0.96], [2.75, 1.06]], 0.66, s * 1.38, 'ag', 0xffffff); K.boru([[s * 1.70, 1.375, -1.94], [s * 1.70, 1.39, 1.28], [s * 1.70, 1.335, 1.95], [s * 1.70, 1.155, 2.85], [s * 1.69, 1.04, 3.16], [s * 1.68, 0.90, 3.27]], 0.055, 'ag', 0xffffff, { s: 7, n: 26 });
    /* sarkan etek */ agEtek(K, s * 1.765, -1.95, 2.88, 1.36, 0.50, [[3.02, 1.10], [3.10, 0.98], [2.96, 0.86], [2.70, 0.80], [2.46, 0.66], [2.26, 0.50]]); /* etekte basamak ve kaldırma oyuğu */ for (const z of [1.05, -0.62]) { K.kutu(0.012, 0.16, 0.13, s * 1.806, 0.86, z, 'duz', 0x0e0f0e); K.cubuk([s * 1.81, 0.80, z - 0.05], [s * 1.81, 0.80, z + 0.05], 0.012, 'metal', R.d); }
    /* etek altından görünen sac */ pahli(K, 0.03, 0.42, 1.36, s * 1.735, 0.98, -2.62, 'saten', R.k, { pah: 0.01 });
    /* arka kafes zırh */ kafes(K, [s * 1.90, -1.98], [s * 1.90, -3.42], 0.78, 1.44, 8, R.d, 5); for (const z of [-2.05, -2.75, -3.36]) for (const y of [0.86, 1.36]) K.cubuk([s * 1.72, y, z], [s * 1.90, y, z], 0.014, 'metal', R.d, { s: 5 });
    camurluk(K, s * 1.42, 0.66, -2.92, 0.52, 0.62, R.k, { a0: PI - 1.2, a1: PI + 0.1, n: 4 }); K.kutu(0.58, 0.34, 0.014, s * 1.42, 0.52, -3.45, 'duz', KA);
    farYuva(K, s * 0.70, 1.09, 3.24, -0.30, R); kanca(K, s * 0.62, 0.70, 3.18, R.d);
    /* halat, katlı ayna kolu, kaldırma kulağı, sinyal */ K.boru([[s * 0.40, 1.42, 1.96], [s * 0.72, 1.41, 1.98], [s * 1.10, 1.405, 1.86], [s * 1.18, 1.42, 1.50]], 0.020, 'metal', 0x44473f, { s: 6 }); for (const x of [0.46, 0.80, 1.12]) K.kutu(0.06, 0.03, 0.07, s * x, 1.42, 1.955 - (x > 1 ? 0.1 : 0), 'metal', R.d); K.boru([[s * 1.42, 1.29, 2.30], [s * 1.30, 1.36, 2.42], [s * 1.12, 1.34, 2.50]], 0.022, 'metal', 0x2e3330, { s: 6 }); pahli(K, 0.16, 0.05, 0.11, s * 1.06, 1.335, 2.52, 'metal', 0x2e3330, { pah: 0.016 }); K.kutu(0.06, 0.05, 0.10, s * 1.50, 1.30, 2.36, 'parlak', 0xc4641c); K.simit(0.055, 0.020, s * 0.98, 1.235, 2.86, 'metal', R.d, { s: 12 });
    farKutu(K, s * 1.34, 1.24, -3.32, 0.20, 0.07, { ry: PI, renk: 0x9c1d16, cam: 0xc23428, cerceve: R.d }); kanca(K, s * 0.72, 0.80, -3.36, R.d);
    /* arka sandıklar */ pahli(K, 0.46, 0.24, 1.20, s * 1.46, 1.29, -2.62, 'saten', R.a, { pah: 0.024 }); K.kutu(0.472, 0.008, 1.204, s * 1.46, 1.345, -2.62, 'duz', B);
  }
  /* öndeki sürüş kamerası */ K.it(0, 1.00, 3.27, 0, -0.35); pahli(K, 0.32, 0.13, 0.12, 0, 0, 0, 'saten', R.k, { pah: 0.022 }); for (const x of [-0.08, 0.08]) K.silindir(0.030, 0.030, 0.02, x, 0, 0.062, 'parlak', 0x35586a, { rx: PI / 2, s: 14 }); K.cek();
  /* sürücü kapağı ve önünde çerçeveli üç periskop */ K.torna([[0.36, 0], [0.36, 0.03], [0.33, 0.055], [0.001, 0.065]], 0, 1.41, 1.36, 'ag', 0xffffff, { s: 24 }); pahli(K, 0.78, 0.13, 0.16, 0, 1.445, 1.84, 'saten', R.k, { pah: 0.024, rx: -0.12 }); for (const x of [-0.245, 0, 0.245]) { K.kutu(0.215, 0.085, 0.012, x, 1.462, 1.924, 'duz', 0x0a0b0b, { rx: -0.12 }); K.kutu(0.190, 0.062, 0.012, x, 1.462, 1.928, 'parlak', 0x3a5a68, { rx: -0.12 }); }
  /* motor güvertesi */ kesit(K, [[-3.30, 1.02], [-3.30, 1.375], [-1.93, 1.395], [-1.93, 1.02]], 2.16, 0, 'saten', R.a); motorGuverte(K, R, 1.395, -3.22, -1.96, 0.96); kafes(K, [-1.90, -3.46], [1.90, -3.46], 0.98, 1.44, 6, R.d, 7);
  pahli(K, 1.56, 0.30, 0.06, 0, 1.12, -3.31, 'saten', R.k, { pah: 0.014 }); K.kutu(1.40, 0.20, 0.012, 0, 1.12, -3.345, 'duz', KA); for (let i = 0; i < 11; i++) K.kutu(0.02, 0.20, 0.03, -0.66 + i * 0.132, 1.12, -3.352, 'metal', R.d); K.yaprak(0.52, 0.18, 0, 0.80, -3.34, 'atlas', 0xffffff, { ry: PI, uv: kapiNo(no, false) });
}
export function kalkanKule(K, R, no) {
  const T = 0xffffff; K.torna([[1.16, -0.02], [1.20, 0.02], [1.14, 0.07]], 0, 0, 0, 'metal', R.d, { s: 32 });
  /* çekirdek */ katli(K, [[-1.36, -1.62], [1.36, -1.62], [1.52, -0.7], [1.48, 0.5], [0.62, 1.12], [-0.62, 1.12], [-1.48, 0.5], [-1.52, -0.7]], [[0.05, 0.92, 0.94], [0.12, 1.0, 1.0], [0.52, 1.02, 1.0], [0.77, 0.92, 0.92, -0.04], [0.802, 0.87, 0.88, -0.05]], 'ag', T, { alt: true });
  for (const s of [-1, 1]) {
    /* yanak: namlunun iki yanında öne uzanan ok burun */ const pl = [[0.40, 1.66], [0.92, 1.50], [1.60, 0.74], [1.66, -0.30], [1.42, -0.42], [0.40, 0.40]].map(([x, z]) => [x * s, z]); if (s > 0) pl.reverse(); katli(K, pl, [[0.02, 0.92, 0.90], [0.16, 1.0, 0.985], [0.36, 1.015, 1.0], [0.62, 0.985, 0.93], [0.775, 0.90, 0.80]], 'ag', T, { alt: true });
    /* ağın açık bırakıldığı zırhlı pencere: lazer uyarı ve yakın gözetleme */ K.it(s * 1.32, 0.40, 1.10, s * 0.735); pahli(K, 0.52, 0.34, 0.05, 0, 0.02, -0.015, 'saten', R.a, { pah: 0.02, rx: -0.16 }); K.cek(); K.it(s * 1.18, 0.70, 0.98, s * 0.735); pahli(K, 0.34, 0.13, 0.13, 0, 0, 0, 'saten', R.k, { pah: 0.02 }); for (const x of [-0.09, 0.05]) K.silindir(0.028, 0.028, 0.02, x, 0, 0.066, 'parlak', 0x35586a, { rx: PI / 2, s: 12 }); K.cek();
    /* yan sarkıt */ agKulePerde(K, s); /* arka sepet kafesi */ kafes(K, [s * 1.56, -1.05], [s * 1.52, -2.22], 0.10, 0.74, 7, R.d, 4); for (const z of [-1.2, -2.1]) K.cubuk([s * 1.36, 0.60, z], [s * 1.54, 0.60, z], 0.014, 'metal', R.d, { s: 5 });
    /* sekizli sis havanı: arka köşelerde, üstü ağlı */ sisTakimi(K, s * 1.18, 0.955, -1.66, s * 0.62, -0.38, 4, R); K.kure(1, s * 1.16, 0.89, -1.74, 'ag', T, { o: [0.30, 0.10, 0.20], s: 10 });
    K.simit(0.06, 0.018, s * 1.10, 0.80, 0.62, 'metal', R.d, { s: 12, ry: 0.6 });
  }
  /* arka sepet */ K.kutu(2.80, 0.03, 0.64, 0, 0.14, -1.92, 'metal', R.d); kafes(K, [-1.52, -2.24], [1.52, -2.24], 0.10, 0.74, 7, R.d, 6); K.torna([[0.02, 0], [0.13, 0.03], [0.15, 0.4], [0.145, 0.9], [0.13, 1.17], [0.02, 1.2]], 0.10, 0.32, -1.82, 'kumas', 0x6a6f48, { rz: PI / 2, s: 14 }); K.torna([[0.02, 0], [0.11, 0.03], [0.125, 0.4], [0.11, 0.87], [0.02, 0.9]], 0.0, 0.30, -2.06, 'kumas', 0x7a6a4a, { rz: PI / 2, s: 14 }); for (const x of [-0.85, -0.35]) K.torna([[0.158, 0], [0.158, 0.03]], x, 0.32, -1.82, 'kumas', 0x3a3f28, { rz: PI / 2, s: 14 }); pahli(K, 0.62, 0.40, 0.44, 0.92, 0.37, -1.92, 'saten', R.a, { pah: 0.024 }); K.yaprak(0.46, 0.16, 0, 0.56, -2.275, 'atlas', 0xffffff, { ry: PI, uv: kapiNo(no, false) });
  /* komutan kulesi */ K.torna([[0.42, 0], [0.42, 0.05], [0.37, 0.09], [0.36, 0.20], [0.30, 0.23], [0.29, 0.26], [0.001, 0.28]], 0.60, 0.80, -0.32, 'saten', R.k, { s: 26 }); for (let i = 0; i < 9; i++) { const a = i * 2 * PI / 9; periskop(K, 0.60 + Math.sin(a) * 0.385, 0.93, -0.32 + Math.cos(a) * 0.385, a, R); } solKapak(K, R);
  /* nişancı dürbünü: zırhlı kutu, açık kapaklar */ pahli(K, 0.50, 0.34, 0.48, 0.60, 0.95, 0.42, 'saten', R.k, { pah: 0.045 }); K.kutu(0.40, 0.23, 0.012, 0.60, 0.96, 0.662, 'duz', 0x0a0b0b); for (const [x, k] of [[-0.095, 0x35586a], [0.095, 0x6a4a35]]) K.kutu(0.16, 0.18, 0.012, 0.60 + x, 0.96, 0.668, 'parlak', k); for (const q of [-1, 1]) { K.it(0.60 + q * 0.27, 0.96, 0.72, q * 1.25); pahli(K, 0.19, 0.27, 0.024, 0, 0, 0, 'saten', R.a, { pah: 0.008 }); K.cek(); } K.kure(1, 0.60, 1.09, 0.34, 'ag', T, { o: [0.29, 0.07, 0.24], s: 10 });
  /* bağımsız komutan dürbünü: dönen başlık */ K.torna([[0.20, 0], [0.20, 0.10], [0.15, 0.13], [0.15, 0.18]], -0.16, 0.80, 0.34, 'ag', T, { s: 22 }); K.it(-0.16, 1.10, 0.34); pahli(K, 0.34, 0.30, 0.34, 0, 0.02, 0, 'saten', R.k, { pah: 0.05 }); K.kutu(0.25, 0.20, 0.012, 0, 0.03, 0.172, 'duz', 0x0a0b0b); K.kutu(0.22, 0.17, 0.012, 0, 0.03, 0.178, 'parlak', 0x35586a); K.silindir(0.10, 0.10, 0.35, 0, 0.17, -0.02, 'saten', R.k, { rz: PI / 2, s: 16 }); K.cek();
  uzaktanMakineli(K, R, 0.02, 0.80, -1.02, true);
  /* antenler: biri ağ sarılı kalın direk, öbürünün ucunda sancak */ K.boru([[-1.06, 0.80, -1.28], [-1.05, 1.30, -1.31], [-1.03, 2.05, -1.38]], 0.052, 'ag', T, { s: 9, n: 12 }); K.kure(0.052, -1.03, 2.05, -1.38, 'ag', T, { s: 8 }); anten(K, 1.06, 0.80, -1.30, 1.55, R); for (const q of [0, PI]) K.yaprak(0.42, 0.28, 1.11, 2.27, -1.735, 'atlas', 0xffffff, { ry: PI / 2 + q, uv: q ? (([a, b, c, d]) => [c, b, a, d])(bayrakUV()) : bayrakUV() });
  /* yan rüzgâr ölçer */ K.torna([[0.018, 0], [0.018, 0.42], [0.05, 0.44], [0.05, 0.50], [0.02, 0.52]], -0.34, 0.80, -1.42, 'metal', R.d, { s: 12 });
}
/** Kule yanından sarkan ağ: alt kenarı düzensiz. */
function agKulePerde(K, s) { const P = [[0.60, 0.62], [0.72, 0.30], [0.60, 0.05]]; for (let i = 1; i < 12; i++) P.push([0.60 - i * 0.145, 0.03 + (i % 2 ? 0.05 : -0.02)]); P.push([-1.12, 0.05], [-1.14, 0.62]); kesit(K, P, 0.055, s * 1.555, 'ag', 0xffffff); }
export function kalkanNamlu(K, R) {
  const T = 0xffffff; /* zırhlı mantolet: ağın altında yumuşak kama */
  katli(K, [[-0.40, -0.10], [0.40, -0.10], [0.36, 0.52], [0.22, 0.66], [-0.22, 0.66], [-0.36, 0.52]], [[-0.27, 0.86, 0.90], [-0.14, 1, 1], [0.16, 1, 0.98], [0.29, 0.84, 0.78]], 'ag', T, { alt: true });
  /* namlu: ağ sarılı, yer yer kabarır */ const P = [[0.20, 0]]; for (let i = 0; i <= 26; i++) { const t = i / 26; P.push([0.170 - t * 0.048 + Math.sin(i * 2.4) * 0.007 + (t > 0.30 && t < 0.50 ? 0.026 : 0), 0.06 + t * 3.86]); } P.push([0.085, 3.96]); K.torna(P, 0, 0, 0.52, 'ag', T, { rx: PI / 2, s: 22 });
  K.torna([[0.094, 0], [0.094, 0.26], [0.110, 0.28], [0.112, 0.60], [0.100, 0.63], [0.064, 0.63], [0.062, 0.20]], 0, 0, 4.42, 'metal', R.d, { rx: PI / 2, s: 24 }); K.torna([[0.120, 0], [0.120, 0.04]], 0, 0, 4.60, 'metal', R.k, { rx: PI / 2, s: 24 }); /* namlu ağzı ayarı */ pahli(K, 0.08, 0.075, 0.13, 0, 0.135, 4.86, 'metal', R.d, { pah: 0.014 });
  K.silindir(0.045, 0.045, 0.02, -0.27, 0.06, 0.58, 'parlak', 0x2c3a40, { rx: PI / 2, s: 14 }); K.torna([[0.035, 0], [0.035, 0.05], [0.018, 0.06], [0.018, 0.26], [0.026, 0.28], [0.026, 0.34], [0.010, 0.34]], 0.27, 0.03, 0.50, 'metal', KA, { rx: PI / 2, s: 12 });
}

/* ============================================================
   BORAN
   ============================================================ */
export function boranGovde(K, R, no) {
  kesit(K, [[-3.25, 0.52], [-3.35, 1.02], [2.95, 1.02], [2.72, 0.40], [-2.9, 0.40]], 2.14, 0, 'saten', R.k);
  /* güverte: önde uzun yatık levha */ kesit(K, [[-3.36, 1.02], [-3.36, 1.40], [1.05, 1.42], [1.45, 1.385], [3.16, 1.105], [3.36, 0.96], [3.30, 0.84], [2.96, 0.80], [2.4, 1.0]], 2.16, 0, 'saten', R.a); kesit(K, [[2.95, 0.86], [3.30, 0.88], [3.02, 0.44], [2.72, 0.40]], 2.06, 0, 'saten', R.k);
  /* burun levhasında cıvatalı zırh karoları */ for (let i = 0; i < 4; i++) for (let q = 0; q < 2; q++) { K.it(-0.78 + i * 0.52, 1.318 - q * 0.128, 1.92 + q * 0.80, 0, 0.162); pahli(K, 0.505, 0.040, 0.775, 0, 0, 0, 'saten', (i + q) % 2 ? R.a : R.c, { pah: 0.012 }); for (const a of [-0.2, 0.2]) for (const b of [-0.33, 0.33]) K.silindir(0.014, 0.014, 0.010, a, 0.022, b, 'metal', R.d, { s: 6 }); K.cek(); }
  for (const s of [-1, 1]) {
    /* palet üstü çıkma: önde kırık burunlu */ kesit(K, [[-3.36, 1.05], [-3.36, 1.39], [1.05, 1.41], [1.45, 1.375], [2.95, 1.13], [3.24, 0.99], [3.26, 0.86], [3.10, 0.90], [2.80, 1.02]], 0.66, s * 1.40, 'saten', R.a);
    /* omuz: içe eğimli üst zırh, boydan boya; altında dikey modüller */ for (let i = 0; i < 5; i++) { const z = 2.36 - i * 0.905; pahli(K, 0.10, 0.27, 0.89, s * 1.775, 1.255, z, 'saten', i % 2 ? R.c : R.a, { pah: 0.018, rz: s * 0.36 }); if (i > 0 || true) pahli(K, 0.085, 0.40, 0.89, s * 1.80, 0.945, z, 'saten', i % 2 ? R.a : R.c, { pah: 0.018 }); K.kutu(0.03, 0.20, 0.87, s * 1.785, 0.66, z, 'duz', KA); for (const q of [-0.30, 0.02, 0.34]) { K.kutu(0.026, 0.055, 0.035, s * 1.853, 0.80, z + q, 'metal', R.d); K.simit(0.022, 0.007, s * 1.862, 0.765, z + q, 'metal', R.d, { s: 8, k: 4, ry: PI / 2 }); } for (const q of [-0.40, 0.40]) K.silindir(0.016, 0.016, 0.02, s * 1.845, 1.06, z + q, 'metal', R.d, { rz: PI / 2, s: 6 }); }
    K.cubuk([s * 1.79, 1.395, 0.9], [s * 1.79, 1.395, -1.3], 0.012, 'metal', R.d, { s: 5 }); /* ön köşe tamponu */ kesit(K, [[2.80, 1.10], [3.02, 1.02], [2.98, 0.80], [2.62, 0.66], [2.36, 0.66], [2.36, 1.12]], 0.085, s * 1.80, 'saten', R.a);
    /* arka kafes: sık yatay lamalar */ kafes(K, [s * 1.86, -1.72], [s * 1.84, -3.44], 0.62, 1.40, 13, R.d, 5); pahli(K, 0.03, 0.46, 1.6, s * 1.735, 1.12, -2.56, 'saten', R.k, { pah: 0.01 });
    camurluk(K, s * 1.42, 0.66, 2.92, 0.50, 0.60, R.k, { a0: 0.1, a1: 1.2, n: 3 }); camurluk(K, s * 1.42, 0.66, -2.92, 0.52, 0.62, R.k, { a0: PI - 1.2, a1: PI + 0.1, n: 4 }); K.kutu(0.58, 0.34, 0.014, s * 1.42, 0.52, -3.45, 'duz', KA);
    farYuva(K, s * 1.30, 1.10, 3.14, -0.18, R); kanca(K, s * 0.70, 0.70, 3.18, R.d); kanca(K, s * 0.72, 0.80, -3.40, R.d); farKutu(K, s * 1.34, 1.24, -3.38, 0.20, 0.07, { ry: PI, renk: 0x9c1d16, cam: 0xc23428, cerceve: R.d });
    K.yaprak(0.44, 0.44, s * 1.846, 0.965, 1.46, 'atlas', 0xffffff, { ry: s * PI / 2, uv: nisanV() });
    /* sandık kapakları */ for (const [z, u] of [[-0.55, 1.1], [-1.72, 1.05]]) { K.kutu(0.52, 0.010, u, s * 1.42, 1.415, z, 'saten', R.c); for (const q of [-0.35, 0.35]) K.kutu(0.05, 0.022, 0.09, s * 1.18, 1.42, z + q * u, 'metal', R.d); }
  }
  /* öndeki üç mürettebat kapağı ve periskopları */ for (const x of [-0.62, 0.62]) { K.torna([[0.34, 0], [0.34, 0.05], [0.30, 0.09], [0.001, 0.10]], x, 1.40, 1.30, 'saten', R.k, { s: 24 }); K.simit(0.09, 0.012, x, 1.50, 1.22, 'metal', R.d, { rx: PI / 2, s: 12 }); for (const a of [-0.55, 0, 0.55]) periskop(K, x + Math.sin(a) * 0.43, 1.42, 1.30 + Math.cos(a) * 0.43, a, R); }
  for (const x of [-0.30, 0.30]) { pahli(K, 0.20, 0.07, 0.14, x, 1.375, 1.74, 'saten', R.k, { pah: 0.018 }); K.kutu(0.14, 0.035, 0.01, x, 1.38, 1.812, 'parlak', 0x2c3a40); }
  motorGuverte(K, R, 1.41, -3.24, -1.96, 0.96); for (const s of [-1, 1]) K.torna([[0.10, 0], [0.10, 0.03], [0.07, 0.045], [0.001, 0.05]], s * 0.85, 1.405, -1.52, 'metal', R.k, { s: 18 });
  pahli(K, 1.56, 0.30, 0.06, 0, 1.14, -3.37, 'saten', R.k, { pah: 0.014 }); K.kutu(1.40, 0.20, 0.012, 0, 1.14, -3.405, 'duz', KA); for (let i = 0; i < 11; i++) K.kutu(0.02, 0.20, 0.03, -0.66 + i * 0.132, 1.14, -3.412, 'metal', R.d); K.yaprak(0.52, 0.18, 0, 0.82, -3.39, 'atlas', 0xffffff, { ry: PI, uv: kapiNo(no, true) });
}
export function boranKule(K, R, no) {
  K.torna([[1.16, -0.02], [1.20, 0.02], [1.14, 0.09]], 0, 0, 0, 'metal', R.d, { s: 32 });
  /* dar çekirdek, üstünde köşeli kaplama */ katli(K, [[-0.98, -1.45], [0.98, -1.45], [1.24, -0.72], [1.34, 0.22], [0.92, 1.12], [0.46, 1.42], [-0.46, 1.42], [-0.92, 1.12], [-1.34, 0.22], [-1.24, -0.72]], [[0.06, 0.78, 0.78], [0.24, 0.98, 0.98], [0.50, 1.02, 1.02], [0.64, 0.94, 0.90, -0.03], [0.80, 0.80, 0.74, -0.10]], 'saten', R.a, { alt: true });
  for (const s of [-1, 1]) {
    /* yanak levhası: iki kırık yüz, aralarında karanlık yuva */ K.it(s * 0.93, 0.44, 1.05, s * 0.72); pahli(K, 0.86, 0.34, 0.10, 0.02 * s, 0.12, 0.02, 'saten', R.c, { pah: 0.020, rx: -0.50 }); pahli(K, 0.86, 0.26, 0.10, 0.02 * s, -0.15, 0.03, 'saten', R.a, { pah: 0.020, rx: 0.42 }); K.kutu(0.30, 0.20, 0.02, s * 0.14, 0.10, 0.085, 'duz', 0x0a0b0a, { rx: -0.50 }); K.cek();
    K.it(s * 1.33, 0.44, -0.10, s * 1.50); pahli(K, 1.10, 0.32, 0.09, 0, 0.11, 0, 'saten', R.a, { pah: 0.02, rx: -0.42 }); pahli(K, 1.10, 0.24, 0.09, 0, -0.15, 0.01, 'saten', R.c, { pah: 0.02, rx: 0.38 }); K.kutu(0.36, 0.16, 0.012, -s * 0.18, 0.12, 0.052, 'parlak', 0x2c3a40, { rx: -0.42 }); K.kutu(0.24, 0.15, 0.02, s * 0.28, 0.12, 0.050, 'duz', 0x0a0b0a, { rx: -0.42 }); K.cek();
    /* etekte sıra tüpler: gelen füzeye karşı */ for (let i = 0; i < 5; i++) { const a = 0.42 + i * 0.30; K.it(Math.sin(a) * s * 1.10, 0.115, Math.cos(a) * 1.02, s * a, -0.10); K.silindir(0.075, 0.075, 0.44, 0, 0, 0, 'saten', R.k, { rx: PI / 2, s: 14 }); K.silindir(0.060, 0.060, 0.01, 0, 0, 0.222, 'duz', 0x080908, { rx: PI / 2, s: 14 }); K.cek(); }
    /* dik sis kutuları, algılayıcı kutuları */ pahli(K, 0.26, 0.30, 0.34, s * 0.88, 0.90, -0.92, 'saten', R.k, { pah: 0.03, rz: -s * 0.12 }); for (let i = 0; i < 6; i++) K.silindir(0.040, 0.040, 0.02, s * 0.88 - 0.05 + (i % 2) * 0.10 + s * 0.02, 1.05, -1.02 + ((i / 2) | 0) * 0.10, 'duz', 0x0a0b0a, { s: 10 }); pahli(K, 0.18, 0.20, 0.20, s * 0.90, 0.84, 0.44, 'saten', R.k, { pah: 0.03 }); K.kutu(0.12, 0.12, 0.012, s * 0.90, 0.85, 0.545, 'parlak', 0x35586a);
    K.yaprak(0.40, 0.40, s * 0.985, 0.50, -2.0, 'atlas', 0xffffff, { ry: s * PI / 2, uv: nisanV() });
  }
  /* arka mühimmat kutusu: uzun, köşeleri kırık */ pahli(K, 1.94, 0.50, 1.10, 0, 0.50, -1.90, 'saten', R.a, { pah: 0.07 }); for (const x of [-0.48, 0, 0.48]) K.kutu(0.012, 0.012, 1.06, x, 0.752, -1.90, 'duz', B); for (const z of [-1.55, -1.9, -2.25]) K.kutu(1.88, 0.012, 0.012, 0, 0.752, z, 'duz', B); pahli(K, 1.50, 0.34, 0.05, 0, 0.50, -2.47, 'saten', R.k, { pah: 0.014 }); K.yaprak(0.52, 0.18, 0, 0.52, -2.50, 'atlas', 0xffffff, { ry: PI, uv: kapiNo(no, true) });
  /* çatı: servis kapakları */ solKapak(K, R); K.torna([[0.30, 0], [0.30, 0.03], [0.27, 0.05], [0.001, 0.06]], 0.60, 0.80, -0.32, 'saten', R.k, { s: 22 }); for (const a of [-0.6, 0, 0.6]) periskop(K, 0.60 + Math.sin(a) * 0.36, 0.84, -0.32 + Math.cos(a) * 0.36, a, R);
  /* nişan başlığı */ pahli(K, 0.42, 0.30, 0.42, 0.10, 0.93, 0.36, 'saten', R.k, { pah: 0.05 }); K.kutu(0.30, 0.18, 0.012, 0.10, 0.95, 0.575, 'duz', 0x0a0b0b); K.kutu(0.13, 0.15, 0.012, 0.03, 0.95, 0.580, 'parlak', 0x35586a); K.kutu(0.13, 0.15, 0.012, 0.17, 0.95, 0.580, 'parlak', 0x6a4a35);
  /* yüksek gözetleme kulesi ve makinelisi */ uzaktanMakineli(K, R, 0.0, 0.80, -0.98, false); pahli(K, 0.34, 0.40, 0.36, -0.37, 1.56, -1.00, 'saten', R.k, { pah: 0.05 }); K.kutu(0.24, 0.26, 0.012, -0.37, 1.58, -0.815, 'duz', 0x0a0b0b); K.kutu(0.20, 0.22, 0.012, -0.37, 1.58, -0.810, 'parlak', 0x35586a);
  anten(K, -0.86, 0.75, -2.20, 2.2, R); anten(K, 0.86, 0.75, -2.20, 1.6, R); K.torna([[0.020, 0], [0.020, 0.36], [0.05, 0.38], [0.05, 0.46], [0.02, 0.48]], 0.34, 0.78, 0.60, 'metal', R.d, { s: 12 });
}
export function boranNamlu(K, R) {
  /* köşeli mantolet, uzun düz namlu */ katli(K, [[-0.42, -0.10], [0.42, -0.10], [0.36, 0.44], [0.24, 0.62], [-0.24, 0.62], [-0.36, 0.44]], [[-0.26, 0.82, 0.88], [-0.10, 1, 1], [0.12, 1, 0.98], [0.28, 0.80, 0.74]], 'saten', R.c, { alt: true }); K.torna([[0.22, 0], [0.22, 0.10], [0.175, 0.16], [0.160, 0.62], [0.128, 0.70]], 0, 0, 0.50, 'saten', R.k, { rx: PI / 2, s: 24 });
  K.torna([[0.120, 0], [0.122, 1.2], [0.116, 1.24], [0.112, 2.5], [0.106, 2.54], [0.100, 3.70], [0.118, 3.73], [0.122, 3.78], [0.122, 4.06], [0.112, 4.10], [0.068, 4.10], [0.066, 3.7]], 0, 0, 1.12, 'saten', R.a, { rx: PI / 2, s: 26 }); for (const z of [1.30, 2.34, 3.62, 4.72]) K.torna([[0.124, 0], [0.128, 0.008], [0.128, 0.040], [0.124, 0.048]], 0, 0, z, 'metal', R.d, { rx: PI / 2, s: 24 }); pahli(K, 0.07, 0.07, 0.11, 0, 0.145, 5.05, 'metal', R.d, { pah: 0.014 });
  K.torna([[0.035, 0], [0.035, 0.05], [0.018, 0.06], [0.018, 0.30], [0.026, 0.32], [0.026, 0.38], [0.010, 0.38]], 0.30, 0.02, 0.44, 'metal', KA, { rx: PI / 2, s: 12 });
}

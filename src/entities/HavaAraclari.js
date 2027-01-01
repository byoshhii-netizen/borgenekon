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

import { kuzgunKabin } from './HeliKabin.js';
import { ucakYuzeyi } from './UcakYuzeyi.js';
import { aracCami } from '../world/AracCami.js';
import { alevKur } from './UcakIzi.js';
import * as THREE from 'three';
import { jetKabin, kuzgunOn } from './JetKabin.js';
import { Kurucu, kurucuMalzeme, renkAl } from '../core/Kurucu.js';

let MAL = null;
/**
 * Koltukta oturan pilot. T: göğüs ortası, H: kafa ortası (burun +X).
 * Kask kabuğu, kayar vizör, oksijen maskesi ve hortumu, askı kayışları,
 * bükülü kollar (sağ el lövyede, sol el gazda), dizler.
 */
export function pilotCiz(k, T, H, { tulum = 0x4d5440, kask = 0xa9ada9, vizor = 0x0b0c0e, maske = true, el = [0.46, -0.10, 0.20], serit = null } = {}) {
  const [x, y, z] = T, [a, b, c] = H, koyu = 0x1d2019, V = (u, v, w) => [x + u, y + v, z + w], d = [a - x, b - y];
  /* gövde: bel, göğüs, omuz, boyun */ k.it(0, 0, 0, 0, 0, Math.PI / 2); k.loft([[y - 0.30, -x + 0.02, 0.15, 0.10, 0.10, 2.4], [y - 0.12, -x, 0.165, 0.115, 0.11, 2.4], [y + 0.06, -(x + d[0] * 0.15), 0.20, 0.125, 0.12, 2.5], [y + 0.17, -(x + d[0] * 0.35), 0.205, 0.095, 0.10, 2.3], [y + 0.215, -(x + d[0] * 0.5), 0.10, 0.07, 0.075, 2], [b - 0.10, -(x + d[0] * 0.8), 0.062, 0.062, 0.062, 2]], 'mat', tulum, { halka: 16, ara: 3, z }); k.cek();
  /* kask */ k.kure(0.138, a - 0.006, b + 0.012, c, 'boya', kask, { o: [1.10, 1.02, 0.96], s: 22 }); k.simit(0.128, 0.012, a - 0.01, b - 0.055, c, 'mat', koyu, { rx: Math.PI / 2, s: 22 }); if (serit) k.kutu(0.24, 0.03, 0.05, a - 0.02, b + 0.142, c, 'boya', serit);
  k.kure(0.130, a + 0.026, b + 0.008, c, 'vizor', vizor, { o: [1.02, 0.66, 0.99], s: 20 }); k.kure(0.122, a + 0.018, b + 0.004, c, 'mat', 0x15110d, { o: [1, 0.62, 0.95], s: 16 });
  for (const s of [-1, 1]) k.silindir(0.034, 0.036, 0.022, a - 0.012, b - 0.012, c + s * 0.132, 'mat', koyu, { rx: Math.PI / 2, s: 12 });
  if (maske) { k.kure(0.052, a + 0.128, b - 0.068, c, 'mat', 0x23262a, { o: [0.9, 1.15, 1.05], s: 12 }); k.silindir(0.024, 0.030, 0.05, a + 0.165, b - 0.095, c, 'mat', 0x15171a, { rz: 0.9, s: 10 }); k.boru([[a + 0.17, b - 0.115, c], [a + 0.16, b - 0.21, c + 0.03], [x + 0.17, y + 0.06, c + 0.07], [x + 0.13, y - 0.10, c + 0.13]], 0.016, 'mat', 0x2a2d30, { s: 7, n: 14 }); }
  else { k.kure(0.030, a + 0.105, b - 0.085, c, 'mat', 0xb58a6c, { o: [1, 1.2, 1.5], s: 10 }); k.cubuk([a + 0.02, b - 0.06, c + 0.12], [a + 0.13, b - 0.095, c + 0.03], 0.006, 'mat', koyu, { s: 5 }); }
  /* askı ve kayış */ for (const s of [-1, 1]) { k.boru([V(-0.04 + d[0] * 0.4, 0.205, s * 0.10), V(0.105 + d[0] * 0.2, 0.12, s * 0.095), V(0.125, -0.06, s * 0.055), V(0.105, -0.20, 0.0)], 0.013, 'mat', koyu, { s: 5, n: 12 }); }
  k.silindir(0.026, 0.026, 0.02, x + 0.128, y - 0.16, z, 'metal', 0x9aa0a0, { rz: Math.PI / 2, s: 12 }); k.kutu(0.05, 0.10, 0.10, x + 0.12, y + 0.0, z - 0.10, 'mat', 0x3a3f30);
  /* kollar */ for (const s of [-1, 1]) { const o = V(d[0] * 0.35, 0.135, s * 0.205), dr = V(0.13, -0.10, s * 0.285), e = V(el[0], el[1], s * el[2]); k.kure(0.068, ...o, 'mat', tulum, { s: 12 }); k.cubuk(o, dr, 0.054, 'mat', tulum, { s: 10 }); k.kure(0.052, ...dr, 'mat', tulum, { s: 10 }); k.cubuk(dr, e, 0.043, 'mat', tulum, { s: 10 }); k.kure(0.043, ...e, 'mat', 0x2c2a22, { o: [1.25, 0.85, 0.95], s: 10 }); k.cubuk([e[0] + 0.01, e[1] - 0.10, e[2]], [e[0] + 0.02, e[1] + 0.045, e[2]], 0.018, 'mat', 0x101214, { s: 8 }); }
  /* uyluk */ for (const s of [-1, 1]) { k.cubuk(V(0.02, -0.29, s * 0.10), V(0.44, -0.20, s * 0.13), 0.078, 'mat', tulum, { s: 10 }); k.kure(0.076, ...V(0.44, -0.20, s * 0.13), 'mat', tulum, { s: 10 }); }
}
const BOYALAR = new Map();
/** Ortak takım; kamuflaj verilirse boyası o uçağa özel. */
export function malzemeler(kam = null) {
  if (kam) { const T = malzemeler(), an = JSON.stringify(kam); if (!BOYALAR.has(an)) BOYALAR.set(an, ucakYuzeyi(kurucuMalzeme(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.56, metalness: 0.22 })), kam)); return { ...T, boya: BOYALAR.get(an) }; }
  if (MAL) return MAL;
  const m = (r, me, ek = {}) => kurucuMalzeme(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: r, metalness: me, ...ek }));
  MAL = {
    boya: ucakYuzeyi(m(0.54, 0.22)), metal: m(0.38, 0.75), lastik: m(0.95, 0), mat: m(0.86, 0), vizor: m(0.10, 0.35),
    cam: aracCami(),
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
export const kamuflaj = (is = null) => (x, y, z) => { const k = is ? is(x, y, z) : 1; return [k, 0, k]; };

function yaziDoku(metin, renk, g = 512, y = 96, font = 'bold 76px "Arial Narrow", Arial') {
  const t = document.createElement('canvas'); t.width = g; t.height = y;
  const c = t.getContext('2d'); c.font = font; c.fillStyle = renk; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(metin, g / 2, y / 2 + 3);
  const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; return d;
}
export function yaziEkle(ana, metin, renk, g, y, x, yy, z, ry) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(g, y), new THREE.MeshLambertMaterial({ map: yaziDoku(metin, renk), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, yy, z); m.rotation.y = ry; ana.add(m);
}
const lamba = (ana, renk, r, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: renk, toneMapped: false })); m.position.set(x, y, z); ana.add(m); return m; };

let RDD = null;
export function rotorDiskDoku() { return (RDD ??= (() => {
    const t = document.createElement('canvas'); t.width = t.height = 256; const c = t.getContext('2d');
    const g = c.createRadialGradient(128, 128, 8, 128, 128, 128); g.addColorStop(0, 'rgba(20,22,20,.10)'); g.addColorStop(0.2, 'rgba(24,26,24,.34)'); g.addColorStop(0.90, 'rgba(30,32,30,.24)'); g.addColorStop(0.93, 'rgba(200,170,70,.34)'); g.addColorStop(0.985, 'rgba(200,170,70,.20)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(t);
  })()); }
/**
 * Dönen pervanenin göz izi: her palin arkasında dönüş hızı kadar yay
 * çizen bulanıklık. Hız, bağlı olduğu göbeğin iki kare arası dönüşünden
 * kendiliğinden ölçülür; yavaşken paller, hızlanınca iz görünür.
 * @param {number} R yarıçap  @param {number} n pal sayısı  @param {number} en pal eni / R
 */
export function rotorDisk(R, n, en = 0.1, eksen = 'y', uc = 0xc9a83a) {
  const u = { uN: { value: n }, uE: { value: en }, uB: { value: 0.02 }, uA: { value: 0 }, uS: { value: 1 }, uK: { value: new THREE.Color(0x15171a) }, uU: { value: new THREE.Color(uc) }, uI: { value: 1 } };
  const m = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec2 v;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: `varying vec2 v; uniform float uN, uE, uB, uA, uS, uI; uniform vec3 uK, uU;\n#include <common>\n#include <logdepthbuf_pars_fragment>\nvoid main(){\n#include <logdepthbuf_fragment>\n float r = length(v); if (r > 1.0 || r < 0.07) discard; float T = 6.2831853 / uN, a = mod(atan(v.y, v.x) * uS, T); a = min(a, T);
      float w = uE / max(r, 0.12), iz = max(uB, 0.02); /* pal eninin, iz yayı boyunca ortalaması */ float d = a, ort = 0.0; for (int i = -1; i <= 1; i++) { float x = d + float(i) * T; ort += max(0.0, min(x, w) - max(x - iz, 0.0)); } ort = clamp(ort / iz, 0.0, 1.0);
      float g = smoothstep(0.07, 0.16, r) * (1.0 - smoothstep(0.985, 1.0, r)); vec3 k = mix(uK, uU, step(0.945, r) * 0.8); gl_FragColor = vec4(k * uI, clamp(ort * 0.92 + 0.045, 0.0, 0.95) * g * uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  if (eksen === 'y') m.rotation.x = -Math.PI / 2; m.renderOrder = 6; m.raycast = () => {}; m.frustumCulled = false; m.castShadow = false; m.name = 'rotor-disk'; let son = null, ts = 0, hiz = 0, pal = null;
  m.onBeforeRender = () => { const p = m.parent; if (!p) return; const t = performance.now(), a = p.rotation[eksen]; if (son === null) { son = a; ts = t; } const dt = (t - ts) / 1000; if (dt < 0.004) return; let d = a - son; son = a; ts = t; if (dt < 0.3) hiz += (Math.abs(d) - hiz) * 0.25; u.uS.value = d < 0 ? 1 : -1; u.uB.value = Math.min(1.25, hiz * 1.7); const k = THREE.MathUtils.smoothstep(hiz, 0.10, 0.30); u.uA.value = k; pal ??= p.children.filter((q) => q !== m && /pal|krotor/.test(q.name)); for (const q of pal) q.visible = k < 0.75; };
  return m;
}
/** Gece disk de kararır. */
export const rotorIsigi = (g) => g;

/* ============================================================
   HELİKOPTER
   Tekerlek altı y = -1.38 (pist bu kota göre).
   ============================================================ */
export function helikopterYap() {
  const M = malzemeler({ tur: 'leke', tonlar: [0x5d6748, 0x3c4532, 0x7d7255], olcek: 0.62 }), grup = new THREE.Group(); grup.name = 'helikopter';
  const k = new Kurucu();
  const boya = kamuflaj((x, y, z) => (y > 0.35 && x < -1.5 && x > -3.6 ? 0.62 + 0.38 * Math.min(1, (-1.5 - x) / 2.1) : 1));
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
    pilotCiz(k, [x - 0.08, y + 0.08, 0], [x - 0.01, y + 0.40, 0], { tulum: 0x4d5440, kask: 0x555b45, maske: false, el: [0.36, -0.12, 0.13] });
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
  const diskDoku = rotorDiskDoku();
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
/** F-16 boyası: üstte koyu, burunda orta, karında açık gri; panel çizgileri ve egzoz isi. */
function f16Boya() {
  const K = renkAl(0x69737b), O = renkAl(0x868f95), A = renkAl(0xa3abaf), R = renkAl(0x6f787d), P = [6.35, 5.7, 4.9, 2.55, 1.5, 0.35, -0.9, -2.45, -3.7, -4.9, -5.75];
  const ara = (a, b, t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; t *= t * (3 - 2 * t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  return (x, y, z, nx, ny) => {
    const g = gur(x * 0.55 + 4, y + 9, z * 0.55 + 2) - 0.5; let c = ara(K, O, (x - 2.5 + g * 1.5) / 0.7);
    c = ara(c, A, (-ny - 0.02 + g * 0.22) / 0.34); if (x > 6.38) c = ara(c, R, 0.8);
    let k = 1; void P;
    if (x < -5.2) k *= 1 - Math.min(0.30, (-5.2 - x) * 0.22); return [c[0] * k, c[1] * k, c[2] * k];
  };
}

/* ---------------- jetlerin ortak parçaları ---------------- */
const KCAM = new Map();
/** Kabarcık kanopi camı: hafif altın kaplama, göğü yansıtır, içi görünür. */
export function kanopiCami(renk) { let m = KCAM.get(renk); if (!m) KCAM.set(renk, m = new THREE.MeshPhysicalMaterial({ color: renk, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.17, envMapIntensity: 2.0, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide })); return m; }
/** Kanopinin altı açık gövde: açıklık boyunca üst yüz çizilmez. a, b: açıklığın ön ve arka ucu; t: kenarın açısı */
function govdeAcik(k, K, boya, ayar, a, b, t) {
  const ar = (x) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] > x) i++; const p = K[i], q = K[i + 1], u = (x - p[0]) / (q[0] - p[0]); return p.map((v, n) => (n ? v + (q[n] - v) * u : x)); }; const A = ar(a), B = ar(b), on = K.filter((q) => q[0] > a + 0.01), orta = K.filter((q) => q[0] < a - 0.01 && q[0] > b + 0.01), arka = K.filter((q) => q[0] < b - 0.01);
  k.loft([...on, A], 'boya', boya, ayar); k.loft([A, ...orta, B], 'boya', boya, { ...ayar, uc: false, acik: [Math.PI - t, Math.PI * 2 + t] }); k.loft([B, ...arka], 'boya', boya, ayar);
}
/** Ard yakıcı lülesi: iç yapraklar, alev tutucu halkalar, közlenmiş derinlik. */
function lule(k, x, y, z, r1, r2, b) { k.silindir(r1 * 0.95, r2, b, x - b / 2, y, z, 'metal', 0x3a332d, { rz: -Math.PI / 2, s: 30, acik: true }); for (let i = 0; i < 20; i++) { k.it(x, y, z, 0, (i / 20) * Math.PI * 2, 0); k.kutu(b * 0.94, 0.010, 0.05, -b / 2, (r1 * 0.95 + r2) / 2 - 0.012, 0, 'metal', i % 2 ? 0x6b5f52 : 0x50463c, { rz: (r1 * 0.95 - r2) / b }); k.cek(); } k.silindir(r1 * 0.94, r1 * 0.94, 0.02, x + 0.01, y, z, 'mat', 0x0b0908, { rz: Math.PI / 2, s: 26 }); for (const q of [0.36, 0.66]) k.simit(r1 * q, 0.020, x - 0.03, y, z, 'metal', 0x7a5236, { ry: Math.PI / 2, s: 26, k: 6 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.cubuk([x - 0.03, y, z], [x - 0.03, y + Math.sin(a) * r1 * 0.9, z + Math.cos(a) * r1 * 0.9], 0.010, 'metal', 0x5a4234, { s: 5 }); } k.torna([[0.001, 0.30], [0.09, 0.22], [0.15, 0]], x - 0.0, y, z, 'metal', 0x4a4038, { rz: Math.PI / 2, s: 18 }); }
const ARMA = new Map();
/** Ülke arması. yerler: [x, y, z, rx, ry] */
export function arma(grup, ulke, boy, yerler) {
  let m = ARMA.get(ulke); if (!m) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = (r, q) => { g.fillStyle = q; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); }; if (ulke === 'korhartu') { d(122, '#e8e4d6'); d(110, '#a8201c'); d(66, '#e8e4d6'); d(50, '#a8201c'); g.fillStyle = '#e0b23a'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, r = i % 2 ? 17 : 36; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); } else if (ulke === 'volkarya') { g.fillStyle = '#e9e6dc'; g.beginPath(); g.moveTo(128, 6); g.lineTo(246, 128); g.lineTo(128, 250); g.lineTo(10, 128); g.fill(); g.fillStyle = '#d9691e'; g.beginPath(); g.moveTo(128, 30); g.lineTo(222, 128); g.lineTo(128, 226); g.lineTo(34, 128); g.fill(); g.fillStyle = '#1d2a33'; g.beginPath(); g.moveTo(128, 74); g.lineTo(180, 128); g.lineTo(128, 182); g.lineTo(76, 128); g.fill(); } else { d(122, '#e9e2cc'); d(108, '#2f6b45'); g.fillStyle = '#e9e2cc'; g.fillRect(20, 108, 216, 40); d(30, '#1d1b18'); } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.3})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 22, 1 + Math.random() * 2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false }); ARMA.set(ulke, m); }
  for (const [x, y, z, rx, ry] of yerler) { const n = new THREE.Mesh(new THREE.PlaneGeometry(boy, boy), m); n.position.set(x, y, z); n.rotation.set(rx, ry, 0); n.raycast = () => {}; grup.add(n); }
}

/* ============================================================
   F-16
   Burun +X, teker altı y = -1.98. Uzunluk 15 m, açıklık 10 m.
   Gövdeyle kanat tek yüzeyde kaynaşır; hava alığı karında,
   kabarcık kanopi çerçevesiz, kuyruk düzlemi bütün oynar.
   ============================================================ */
/** Füze: tek parça gövde, sivrilen başlık, geriye yatık kanatçıklar. uc: başlık rengi */
function fuzeCiz(k, x, y, z, b, r, uc, govde, serit, kan = 0x8d9391) {
  const U = renkAl(uc), G = renkAl(govde), L = renkAl(serit), N = [[0.001, -b / 2], [r * 0.72, -b / 2], [r * 0.80, -b / 2 + 0.015], [r, -b / 2 + 0.05], [r, -b * 0.10], [r, b * 0.298], [r * 1.001, b * 0.300], [r * 1.001, b * 0.344], [r, b * 0.346], [r, b / 2 - 0.002], [r, b / 2], [r * 0.985, b / 2 + r * 0.9], [r * 0.88, b / 2 + r * 2.0], [r * 0.66, b / 2 + r * 3.1], [r * 0.36, b / 2 + r * 4.1], [r * 0.12, b / 2 + r * 4.6], [0.001, b / 2 + r * 4.75]]; k.torna(N, x, y, z, 'boya', (a, q) => (q > b / 2 - 0.001 ? U : q > b * 0.299 && q < b * 0.345 ? L : G), { rz: -Math.PI / 2, s: 20 });
  for (const [dx, h, c, t] of [[b * 0.24, r * 2.4, r * 2.9, 0.55], [-b * 0.40, r * 3.1, r * 4.2, 0.62]]) for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, u = [0, Math.cos(a), Math.sin(a)], n = [0, -Math.sin(a), Math.cos(a)], P = (q, s) => [x + dx + s, y + u[1] * q, z + u[2] * q]; k.kanat({ o: P(r * 0.9, c / 2), c, t: 0.016, n }, { o: P(r + h, c / 2 - c * 0.42), c: c * t, t: 0.008, n }, 'boya', kan, { n: 4 }); }
}
/** Askı kolu: kanada gömülen, önü ve arkası sivrilen, gövde renginde sac. */
function pilon(k, x0, x1, ust, alt, z, g, boya) { const c = (ust + alt) / 2, h = (ust - alt) / 2, b = x0 - x1; k.loft([[x0, c + h * 0.45, 0.004, h * 0.5, h * 0.35, 2], [x0 - b * 0.10, c, g * 0.36, h, h * 0.82, 2.6], [x0 - b * 0.32, c, g * 0.5, h, h, 3], [x1 + b * 0.30, c, g * 0.5, h, h, 3], [x1 + b * 0.08, c, g * 0.30, h, h * 0.86, 2.6], [x1, c + h * 0.35, 0.004, h * 0.6, h * 0.4, 2]], 'boya', boya, { halka: 18, ara: 3, z }); }
const kis = (v, m) => (v < -m ? -m : v > m ? m : v);
export function ucakYap() {
  const M = malzemeler(), grup = new THREE.Group(); grup.name = 'ucak';
  const k = new Kurucu(), boya = f16Boya(), koyu = 0x30363a, siyah = 0x0b0c0d;

  /* gövde: radomdan egzoza */
  govdeAcik(k, [
    [7.42, -0.17, 0.012, 0.012, 0.012, 2], [7.12, -0.16, 0.105, 0.100, 0.105, 2], [6.6, -0.13, 0.230, 0.225, 0.240, 2], [6.0, -0.09, 0.345, 0.335, 0.375, 2.04], [5.3, -0.04, 0.445, 0.425, 0.490, 2.12], [4.4, 0.02, 0.520, 0.465, 0.580, 2.28],
    [3.2, 0.08, 0.60, 0.52, 0.62, 2.4], [1.4, 0.12, 0.72, 0.60, 0.64, 2.5], [-1.0, 0.12, 0.79, 0.60, 0.66, 2.5], [-3.4, 0.10, 0.76, 0.59, 0.65, 2.35], [-5.0, 0.06, 0.66, 0.575, 0.60, 2.15], [-6.15, 0.05, 0.575, 0.56, 0.56, 2]
  ], boya, { halka: 36, ara: 6 }, 5.18, 2.50, 0.80);
  k.cubuk([7.38, -0.17, 0], [8.05, -0.185, 0], 0.020, 'metal', 0x8f9392, { s: 10, r2: 0.007 }); k.torna([[0.112, 0], [0.114, 0.012], [0.108, 0.02]], 7.10, -0.16, 0, 'metal', 0x8b9094, { rz: -Math.PI / 2, s: 28 });
  /* kanatla gövdeyi kaynaştıran yassı omuz: önde keskin kök uzantısı, arkada kuyruk rafı */
  k.loft([
    [4.35, 0.15, 0.50, 0.012, 0.012, 1.5], [3.9, 0.15, 0.68, 0.022, 0.022, 1.5], [3.2, 0.145, 0.86, 0.040, 0.040, 1.55], [2.1, 0.13, 1.12, 0.085, 0.085, 1.65], [0.8, 0.12, 1.34, 0.17, 0.18, 1.75],
    [-1.2, 0.11, 1.40, 0.20, 0.22, 1.8], [-2.7, 0.10, 1.38, 0.18, 0.20, 1.8], [-4.2, 0.08, 1.27, 0.14, 0.15, 1.9], [-5.5, 0.06, 1.14, 0.09, 0.09, 2.2], [-6.05, 0.05, 1.07, 0.05, 0.05, 2.4]
  ], 'boya', boya, { halka: 42, ara: 5, yar: [2.43, 5.3, 0.41] });
  /* sırt: kanopinin ardından dikey dümene */
  k.loft([[2.75, 0.52, 0.39, 0.56, 0.1, 2.05], [2.0, 0.52, 0.375, 0.47, 0.1, 2.05], [0.8, 0.54, 0.32, 0.36, 0.1, 2.1], [-0.9, 0.55, 0.26, 0.29, 0.1, 2.1], [-2.8, 0.54, 0.20, 0.27, 0.1, 2.1], [-4.6, 0.52, 0.17, 0.27, 0.1, 2.1]], 'boya', boya, { halka: 20, ara: 4 });

  /* karındaki hava alığı: ağız dudağı, gövdeden ayıran bıçak, kararan boğaz */
  k.loft([[3.36, -0.93, 0.575, 0.255, 0.330, 2.35], [3.30, -0.93, 0.600, 0.280, 0.355, 2.35], [2.9, -0.915, 0.625, 0.310, 0.385, 2.4], [2.0, -0.83, 0.645, 0.395, 0.430, 2.45], [0.4, -0.70, 0.65, 0.42, 0.45, 2.5], [-1.6, -0.56, 0.61, 0.40, 0.42, 2.4], [-3.4, -0.40, 0.50, 0.32, 0.34, 2.3], [-4.9, -0.26, 0.30, 0.18, 0.24, 2.2]], 'boya', boya, { halka: 30, ara: 4, uc: false });
  k.loft([[3.36, -0.93, 0.573, 0.253, 0.328, 2.35], [3.05, -0.915, 0.530, 0.225, 0.300, 2.35], [2.5, -0.88, 0.500, 0.215, 0.285, 2.3]], 'boya', 0xd5d9d8, { halka: 34, ara: 2, uc: false, ic: true }); k.loft([[2.5, -0.88, 0.500, 0.215, 0.285, 2.3], [1.2, -0.60, 0.42, 0.22, 0.26, 2.2]], 'boya', 0x2a2d30, { halka: 30, ara: 2, uc: false, ic: true }); k.silindir(0.40, 0.40, 0.02, 1.25, -0.60, 0, 'boya', 0x08090a, { rz: Math.PI / 2, s: 22 }); k.kutu(1.2, 0.46, 0.028, 2.55, -0.90, 0, 'boya', 0xc3c8c8);
  /* gövdeyle alığı bağlayan sivri boyun, üstte ince ayırma sacı */ k.loft([[3.28, -0.600, 0.010, 0.10, 0.10, 2], [2.95, -0.600, 0.16, 0.13, 0.12, 2.6], [2.3, -0.580, 0.34, 0.16, 0.16, 3], [1.4, -0.540, 0.50, 0.20, 0.18, 3], [0.2, -0.50, 0.58, 0.24, 0.16, 3], [-1.4, -0.42, 0.50, 0.20, 0.14, 2.6]], 'boya', boya, { halka: 22, ara: 4 }); k.loft([[3.46, -0.655, 0.40, 0.006, 0.008, 3], [3.30, -0.655, 0.53, 0.012, 0.014, 4], [2.5, -0.640, 0.56, 0.014, 0.016, 4]], 'boya', 0x8e969a, { halka: 20, ara: 2 });

  /* kabarcık kanopi: önde tek parça, arkada sabit cam; aralarında tek kuşak */
  const kan = [[5.52, 0.335, 0.03, 0.015, 0.02, 2], [5.28, 0.350, 0.225, 0.150, 0.02, 2], [4.85, 0.385, 0.375, 0.420, 0.02, 2.02], [4.30, 0.425, 0.465, 0.680, 0.02, 2.08], [3.70, 0.460, 0.490, 0.775, 0.02, 2.1], [3.05, 0.490, 0.470, 0.720, 0.02, 2.08], [2.45, 0.510, 0.415, 0.590, 0.02, 2.05], [2.05, 0.52, 0.375, 0.475, 0.02, 2.05]];
  { const q = new Kurucu(); q.loft(kan, 'cam', 0xffffff, { halka: 34, ara: 7, acik: [0, Math.PI] }); q.bitir(grup, { cam: kanopiCami(0xcfc096) }, { ad: 'kanopi', golge: false }); }
  for (const y of [-1, 1]) k.boru(kan.map(([x, yy, w]) => [x, yy + 0.010, y * (w + 0.004)]), 0.024, 'boya', koyu, { s: 6, n: 34 });
  { const P = []; for (let j = 0; j <= 18; j++) { const a = (j / 18) * Math.PI; P.push([2.72, 0.50 + 0.665 * Math.sin(a), 0.447 * Math.cos(a)]); } k.boru(P, 0.026, 'boya', koyu, { s: 6, n: 30 }); }
  /* kokpit: tekne, gösterge başlığı, baş üstü cam, 30° yatık koltuk, pilot */
  jetKabin(grup, { x: 3.62, y: 0.47, on: 5.05, arka: 2.45, en: 0.372, kan });

  /* kanatlar: önde 40° ok açısı, arka kenar düz */
  const cizgi = (x, z, y, b, ry) => k.kutu(0.022, 0.012, b, x, y, z, 'boya', 0x2b3135, { ry });
  const fuze = (x, yy, z, b, r, uc, govde = 0xd3d5d0) => fuzeCiz(k, x, yy, z, b, r, uc, govde, 0xc9a83a);
  for (const y of [-1, 1]) {
    k.kanat({ o: [1.72, 0.12, y * 0.95], c: 4.18, t: 0.17 }, { o: [-1.42, 0.10, y * 4.62], c: 1.04, t: 0.045 }, 'boya', boya, { n: 11 });
    cizgi(-1.55, y * 2.32, 0.205, 2.2, 0); cizgi(-1.62, y * 4.05, 0.150, 0.9, 0); k.cubuk([0.98, 0.262, y * 1.32], [-1.40, 0.142, y * 4.45], 0.007, 'boya', 0x2b3135, { s: 4 }); for (const q of [1.22, 3.45, 3.62]) k.kutu(0.9, 0.012, 0.02, -2.0, 0.185 - q * 0.012, y * q, 'boya', 0x2b3135);
    /* uç rayı ve hava füzesi */ k.kutu(2.1, 0.075, 0.085, -1.75, 0.10, y * 4.68, 'boya', 0x646d72); fuze(-1.35, 0.10, y * 4.81, 2.75, 0.064, 0x3b4043);
    /* dış askı: ikinci hava füzesi; orta askı: güdümlü füze; iç askı: yakıt tankı */
    pilon(k, 0.0, -1.75, 0.13, -0.20, y * 3.72, 0.085, boya); fuze(-0.75, -0.27, y * 3.72, 2.9, 0.075, 0x9da19b);
    pilon(k, 0.45, -1.65, 0.12, -0.40, y * 2.88, 0.10, boya); k.loft([[1.02, -0.52, 0.10, 0.10, 0.10, 2], [0.86, -0.52, 0.15, 0.15, 0.15, 2], [-1.35, -0.52, 0.15, 0.15, 0.15, 2], [-1.45, -0.52, 0.12, 0.12, 0.12, 2]], 'boya', 0xb9bdb6, { halka: 12, ara: 2, z: y * 2.88 }); k.kure(0.12, 1.02, -0.52, y * 2.88, 'cam', 0x5a4a2c); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, n = [0, -Math.sin(a), Math.cos(a)], P = (q, s) => [s, -0.52 + Math.cos(a) * q, y * 2.88 + Math.sin(a) * q]; k.kanat({ o: P(0.13, -0.05), c: 1.15, t: 0.022, n }, { o: P(0.36, -0.62), c: 0.55, t: 0.012, n }, 'boya', 0x8c928e, { n: 5 }); }
    pilon(k, 1.20, -1.80, 0.12, -0.40, y * 1.92, 0.12, boya);
    k.loft([[2.72, -0.62, 0.012, 0.012, 0.012, 2], [2.2, -0.62, 0.16, 0.16, 0.16, 2], [1.3, -0.62, 0.275, 0.275, 0.275, 2], [-0.9, -0.62, 0.285, 0.285, 0.285, 2], [-2.1, -0.62, 0.17, 0.17, 0.17, 2], [-2.75, -0.62, 0.03, 0.03, 0.03, 2]], 'boya', (x, yy, z, nx, ny) => { const g = (ny < -0.1 ? 0.40 : 0.24) * (Math.abs(x - 1.3) < 0.02 || Math.abs(x + 0.9) < 0.02 ? 0.7 : 1); return [g, g * 1.05, g * 1.09]; }, { halka: 18, ara: 4, z: y * 1.92 });
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const n = [0, -Math.sin(a), Math.cos(a)], P = (q, s) => [s, -0.62 + Math.cos(a) * q, y * 1.92 + Math.sin(a) * q]; k.kanat({ o: P(0.10, -2.02), c: 0.66, t: 0.03, n }, { o: P(0.30, -2.36), c: 0.36, t: 0.015, n }, 'boya', 0x6a7176, { n: 5 }); }
    /* karın yüzgeci, hava freni yuvası, kimlik antenleri, hücum açısı duyargası */
    k.kanat({ o: [-3.35, -0.42, y * 0.52], c: 1.35, t: 0.045, n: [0, 0.27, 1] }, { o: [-3.95, -1.02, y * 0.74], c: 0.72, t: 0.02, n: [0, 0.27, 1] }, 'boya', boya); k.kutu(0.9, 0.02, 0.015, -5.55, 0.155, y * 0.76, 'boya', 0x2b3135);
    k.cubuk([6.35, -0.02, y * 0.35], [6.42, -0.02, y * 0.47], 0.016, 'metal', 0x8f9392); for (const z of [0.07, 0.15]) k.kutu(0.13, 0.085, 0.008, 6.0 - z * 0.4, 0.385 - z * z * 1.6, y * z, 'boya', koyu);
    k.kutu(0.62, 0.045, 0.012, 4.95, 0.10, y * 0.508, 'boya', 0xb7c98a); k.kutu(0.75, 0.05, 0.012, -4.4, 0.33, y * 0.665, 'boya', 0xb7c98a);
  }
  /* top ağzı (sol omuz), hedefleme podu, yakıt ikmal kapağı, karın antenleri */
  k.loft([[3.75, 0.27, 0.05, 0.05, 0.05, 2], [3.0, 0.27, 0.075, 0.075, 0.05, 2], [2.1, 0.25, 0.03, 0.03, 0.03, 2]], 'boya', siyah, { halka: 10, ara: 2, z: -0.60 });
  k.loft([[4.02, -0.93, 0.04, 0.04, 0.04, 2], [3.85, -0.93, 0.13, 0.13, 0.13, 2], [2.3, -0.93, 0.15, 0.15, 0.15, 2], [1.75, -0.93, 0.08, 0.08, 0.08, 2]], 'boya', 0x8e9494, { halka: 12, ara: 2, z: 0.80 }); k.kure(0.115, 3.93, -0.93, 0.80, 'cam', 0x2f3f5a); k.kutu(0.7, 0.18, 0.07, 2.8, -0.80, 0.70, 'boya', koyu);
  k.kutu(0.52, 0.01, 0.26, -0.45, 0.845, 0, 'boya', 0x2e3438); k.kutu(0.22, 0.17, 0.02, 0.3, -1.21, 0, 'boya', koyu); k.kutu(0.2, 0.15, 0.02, 1.2, 0.93, 0, 'boya', koyu);

  /* dikey dümen: kök kaportası, tek parça yüzgeç, dümen çizgisi, uç kaplaması */
  k.kanat({ o: [-2.55, 0.62, 0], c: 3.55, t: 0.17, n: [0, 0, 1] }, { o: [-5.35, 3.05, 0], c: 1.18, t: 0.055, n: [0, 0, 1] }, 'boya', boya, { n: 11 });
  k.loft([[-3.9, 0.70, 0.12, 0.16, 0.14, 2.2], [-5.4, 0.72, 0.17, 0.19, 0.18, 2.3], [-6.65, 0.74, 0.17, 0.19, 0.18, 2.3], [-6.95, 0.74, 0.12, 0.14, 0.13, 2.2]], 'boya', boya, { halka: 16, ara: 3 }); k.silindir(0.11, 0.11, 0.03, -6.955, 0.745, 0, 'boya', siyah, { rz: Math.PI / 2, s: 14 });
  k.kutu(1.22, 0.14, 0.075, -5.93, 3.10, 0, 'boya', koyu); k.kutu(0.022, 1.95, 0.15, -5.77, 1.98, 0, 'boya', 0x2b3135, { rz: 0.115 }); k.kutu(0.5, 0.05, 0.13, -5.0, 2.45, 0, 'boya', 0xb7c98a, { rz: 0 });

  /* lüle: üst üste binen yapraklar, sıcak iç */
  k.silindir(0.575, 0.565, 0.22, -6.20, 0.05, 0, 'metal', 0x6e6a64, { rz: -Math.PI / 2, s: 32 });
  for (let i = 0; i < 20; i++) { k.it(-6.30, 0.05, 0, 0, (i / 20) * Math.PI * 2, 0); k.kutu(0.86, 0.026, 0.176, -0.40, 0.512, 0, 'metal', i % 2 ? 0x4c4741 : 0x5f5850, { rz: 0.155 }); k.kutu(0.80, 0.02, 0.03, -0.40, 0.532, 0.088, 'metal', 0x2f2b28, { rz: 0.155 }); k.cek(); }
  lule(k, -6.32, 0.05, 0, 0.485, 0.41, 0.78);
  /* bütün yüzeye dağılan küçükler: kapaklar, vidalı kenarlar, statik boşaltıcılar, imdat okları, yürüyüş alanı */
  for (const y of [-1, 1]) { for (let i = 0; i < 5; i++) k.cubuk([-2.50, 0.135 - i * 0.006, y * (2.2 + i * 0.52)], [-2.74, 0.130 - i * 0.006, y * (2.2 + i * 0.52)], 0.005, 'metal', 0x2b2d2f, { s: 4 }); k.kutu(0.26, 0.012, 0.18, 4.85, 0.02, y * 0.515, 'boya', koyu, { rx: y * 1.35 }); k.kutu(0.34, 0.012, 0.22, 1.9, 0.52, y * 0.50, 'boya', koyu, { rx: y * 0.7 }); k.kutu(0.10, 0.004, 0.18, 4.15, 0.30, y * 0.535, 'boya', 0xa8321f, { rx: y * 1.3 }); k.kure(0.030, 3.05, 0.20, y * 0.88, 'cam', y < 0 ? 0xb02318 : 0x1f8a3a, { s: 10 }); k.boru([[2.9, 0.63, y * 0.30], [1.2, 0.74, y * 0.22], [-1.0, 0.74, y * 0.17], [-3.0, 0.72, y * 0.13]], 0.008, 'boya', 0x4a5258, { s: 4, n: 18 }); }
  for (const [x, z] of [[-3.55, 0], [-2.9, 0.18], [-4.2, -0.16]]) k.kutu(0.30, 0.01, 0.16, x, -0.60, z, 'boya', 0x7d8488); k.kutu(0.40, 0.012, 0.30, 0.55, 0.905, 0, 'boya', 0x4a5258); k.kanat({ o: [0.10, -1.05, 0], c: 0.26, t: 0.02, n: [0, 0, 1] }, { o: [0.0, -1.34, 0], c: 0.14, t: 0.01, n: [0, 0, 1] }, 'boya', koyu); for (const x of [6.05, 5.92, 5.79, 5.66]) k.kutu(0.03, 0.10, 0.006, x, 0.255 + (6.05 - x) * 0.10, 0, 'boya', koyu);
  k.bitir(grup, M, { ad: 'ucak' }); const camlar = [];

  /* oynayan yüzeyler: bütün hâlde dönen yatay dümenler ve arkada yelpaze gibi açılan hava freni */
  const yuzey = (ad, x, yy, z, f) => { const g = new THREE.Group(), q = new Kurucu(); f(q); q.bitir(g, M, { ad }); g.position.set(x, yy, z); grup.add(g); return g; };
  const dumen = [-1, 1].map((y) => yuzey('dumen', -5.35, 0.05, y * 1.02, (q) => q.kanat({ o: [1.18, 0, 0], c: 2.18, t: 0.085 }, { o: [-0.36, -0.30, y * 1.82], c: 0.78, t: 0.03 }, 'boya', (x, yy, z, nx, ny) => boya(x - 5.35 + 0.8, yy, z, nx, ny))));
  const flap = [-1, 1].map((y) => yuzey('flap', -1.86, 0.135, y * 1.05, (q) => q.kanat({ o: [0, 0, 0], c: 0.86, t: 0.075 }, { o: [0.02, -0.018, y * 2.35], c: 0.70, t: 0.045 }, 'boya', (x, yy, z, nx, ny) => boya(x - 1.86, yy, z, nx, ny)))), yon_ = yuzey('yon', -5.80, 0.98, 0, (q) => q.kanat({ o: [0, 0, 0], c: 0.80, t: 0.125, n: [0, 0, 1] }, { o: [-0.42, 1.98, 0], c: 0.52, t: 0.05, n: [0, 0, 1] }, 'boya', (x, yy, z, nx, ny) => boya(x - 5.8, yy + 1, z, nx, ny)));
  const fren = [-1, 1].flatMap((y) => [1, -1].map((e) => { const g = yuzey('fren', -5.15, 0.06 + e * 0.07, y * 0.82, (q) => q.kutu(0.95, 0.03, 0.40, -0.47, 0, 0, 'boya', 0xb4b9b6)); g.userData.e = e; g.visible = false; return g; }));

  for (const y of [-1, 1]) yaziEkle(grup, 'TA-07', '#b4bcbf', 1.5, 0.27, -5.02, 1.55, y * 0.106, y > 0 ? 0 : Math.PI);
  /* şok elmaslı egzoz (UcakIzi.js) */
  arma(grup, 'korhartu', 0.62, [[-1.05, 0.285, 3.05, -Math.PI / 2, 0], [-1.05, -0.02, -3.05, Math.PI / 2, 0]]); arma(grup, 'korhartu', 0.46, [[0.2, 0.34, 0.795, 0, 0], [0.2, 0.34, -0.795, 0, Math.PI]]); void camlar;
  const alev = alevKur([[-6.95, 0.05, 0]], 0.46); alev.visible = false;
  grup.add(alev);
  lamba(grup, 0xff3322, 0.05, -0.75, 0.13, -4.60); lamba(grup, 0x33ff55, 0.05, -0.75, 0.13, 4.60); lamba(grup, 0xffffff, 0.05, -6.6, 3.12, 0);
  /** Yatay dümen ve hava freni: yunus/yat -1..1, f 0..1 */
  const yuzeyler = (yunus, yat, f, sap = 0) => { flap.forEach((g, i) => { g.rotation.z = kis((i ? 1 : -1) * yat * 0.34 + (f > 0.03 ? 0 : 0), 0.4); }); yon_.rotation.y = kis(sap, 0.45); dumen.forEach((g, i) => { g.rotation.z = kis(yunus * 0.30 + (i ? 1 : -1) * yat * 0.20, 0.42); }); for (const g of fren) { g.visible = f > 0.03; g.rotation.z = -g.userData.e * f * 0.95; } };
  return { grup, alev, yuzeyler, pilotYeri: [[3.42, 0.20, 0]], goz: [3.66, 1.00, 0], pilotTip: 'jet', takim: inisTakimi(grup, M, { on: 2.15, ana: -0.95, yan: 1.02, kok: -0.80, yer: -1.98, r: 0.34, tek: true }), parasut: parasutYap(grup), teker: 1.98 };
}

/** İçeri katlanan iniş takımı. yer: tekerin değdiği kot. */
export function inisTakimi(ana, M, { on, ana: ax, yan, kok, yer, r = 0.3, cift = false, tek = false }) {
  const L = []; for (const [x, z, rr] of [[on, 0, r * 0.82], [ax, -yan, r], [ax, yan, r]]) {
    const g = new THREE.Group(), k = new Kurucu(), b = kok - yer - rr; g.position.set(x, kok, z);
    /* dikme: boyalı kovan, parlak piston, makas, yan payanda */ k.torna([[0.001, 0.12], [0.085, 0.10], [0.085, -0.02], [0.070, -0.06], [0.070, -b * 0.52], [0.082, -b * 0.54], [0.082, -b * 0.60], [0.048, -b * 0.61]].reverse(), 0, 0, 0, 'boya', 0xd3d6d2, { s: 18 }); k.silindir(0.044, 0.044, b * 0.42, 0, -b * 0.80, 0, 'metal', 0xe2e5e4, { s: 16 }); k.cubuk([0, -b * 0.50, 0], [z ? 0 : -0.62, 0.05, z ? -Math.sign(z) * 0.52 : 0], 0.036, 'boya', 0xc3c7c3, { s: 12 }); { const q = z ? 0.13 : -0.13; k.cubuk([0.06, -b * 0.58, 0], [q + 0.02, -b * 0.76, 0], 0.016, 'metal', 0xb4b8b6, { s: 8 }); k.cubuk([q + 0.02, -b * 0.76, 0], [0.04, -b * 0.95, 0], 0.016, 'metal', 0xb4b8b6, { s: 8 }); k.kure(0.022, q + 0.02, -b * 0.76, 0, 'metal', 0x8b8e8a, { s: 8 }); } k.cubuk([0, -b, -0.18], [0, -b, 0.18], 0.045, 'metal', 0x8b8e8a, { s: 12 }); k.boru([[0.07, 0, 0.05], [0.09, -b * 0.3, 0.06], [0.08, -b * 0.62, 0.05], [0.06, -b * 0.9, 0.07]], 0.010, 'lastik', 0x17181a, { s: 6, n: 16 });
    for (const s of cift || (!z && !tek) ? [-1, 1] : [Math.sign(z)]) { const zz = s * (cift ? 0.24 : 0.15), h = rr * 0.30; k.torna([[rr * 0.58, -h], [rr * 0.80, -h * 1.08], [rr * 0.95, -h * 0.82], [rr, -h * 0.40], [rr * 1.004, 0], [rr, h * 0.40], [rr * 0.95, h * 0.82], [rr * 0.80, h * 1.08], [rr * 0.58, h]], 0, -b, zz, 'lastik', 0x191a18, { rx: Math.PI / 2, s: 30 }); for (const e of [-1, 1]) k.torna([[rr * 0.60, e * h * 0.92], [rr * 0.55, e * h * 0.98], [rr * 0.48, e * h * 0.62], [rr * 0.22, e * h * 0.58], [rr * 0.19, e * h * 0.96], [0.001, e * h * 1.0]], 0, -b, zz, 'metal', 0xc6c9c4, { rx: Math.PI / 2, s: 24 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; for (const e of [-1, 1]) k.silindir(rr * 0.045, rr * 0.045, 0.012, Math.cos(a) * rr * 0.36, -b + Math.sin(a) * rr * 0.36, zz + e * h * 0.62, 'mat', 0x2a2c2b, { rx: Math.PI / 2, s: 10 }); } }
    /* kapak: gövdeye menteşeli, payandayla dikmeye bağlı */ { const d = z ? Math.sign(z) : 1, zk = d * 0.27; k.loft([[0.34, -0.20, 0.006, 0.16, 0.14, 4], [0.26, -0.20, 0.013, 0.25, 0.23, 6], [-0.24, -0.20, 0.013, 0.25, 0.23, 6], [-0.32, -0.20, 0.006, 0.16, 0.14, 4]], 'boya', 0xaab1b5, { halka: 20, ara: 2, z: zk }); for (const q of [-0.14, 0.16]) k.cubuk([q, -0.30, zk - d * 0.01], [0, -0.16, 0], 0.012, 'metal', 0xb4b8b6, { s: 7 }); } if (!z) { k.silindir(0.085, 0.075, 0.07, 0.10, -b * 0.5, 0, 'metal', 0x9a9f9f, { rz: Math.PI / 2, s: 18 }); k.silindir(0.074, 0.074, 0.006, 0.139, -b * 0.5, 0, 'metal', 0xf4f2e0, { rz: Math.PI / 2, s: 18 }); }
    k.bitir(g, M, { ad: 'takim' }); g.userData.yan = Math.sign(z); ana.add(g); L.push(g);
  }
  /** oran: 1 açık, 0 kapalı */
  return { L, oran: 1, uygula(o) { this.oran = o; for (const g of L) { g.visible = o > 0.03; g.rotation.set(g.userData.yan ? -g.userData.yan * (1 - o) * 1.5 : 0, 0, g.userData.yan ? 0 : (1 - o) * 1.55); g.scale.setScalar(0.45 + o * 0.55); } } };
}
/** Kuyruk paraşütü: iniş koşusunda açılır. */
function parasutYap(ana) {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 7, 0, Math.PI * 2, 0, 1.25), new THREE.MeshLambertMaterial({ color: 0xe07a2a, side: THREE.DoubleSide })); m.rotation.z = Math.PI / 2; m.position.x = -5.2; g.add(m);
  const P = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.push(0, 0, 0, -5.7, Math.sin(a) * 1.6, Math.cos(a) * 1.6); } const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe6e2d4 })); l.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.add(l); g.position.set(-6.9, 0.9, 0); g.visible = false; ana.add(g); return g;
}

/* ============================================================
   YOLCU UÇAĞI: iki motorlu dar gövde, 30 m
   ============================================================ */
export function yolcuUcagiYap() {
  const M = malzemeler(), grup = new THREE.Group(); grup.name = 'yolcu-ucagi'; const k = new Kurucu(), B = renkAl(0xf2f3f0), R = renkAl(0xb5241e), G = renkAl(0x9aa1a6);
  const boya = (x, y) => (y < -0.95 ? G : y > -0.62 && y < -0.42 ? R : B);
  const GOVDE = [[14.6, -0.35, 0.05, 0.05, 0.05, 2], [14.0, -0.3, 0.7, 0.55, 0.6, 2.1], [12.8, -0.1, 1.25, 1.1, 1.2, 2.2], [11, 0.05, 1.6, 1.55, 1.6, 2.2], [8, 0.1, 1.7, 1.7, 1.75, 2.2], [-6, 0.1, 1.7, 1.7, 1.75, 2.2], [-9.5, 0.4, 1.4, 1.35, 1.35, 2.2], [-13, 0.95, 0.72, 0.65, 0.7, 2.1], [-15.2, 1.2, 0.18, 0.2, 0.2, 2]];
  k.loft(GOVDE, 'boya', boya, { halka: 34, ara: 7 });
  /* gövde yüzeyi: pencere ve kapılar kabuğa tam otursun */
  const yuzey = (x, y) => { let i = 0; while (i < GOVDE.length - 2 && GOVDE[i + 1][0] > x) i++; const a = GOVDE[i], b = GOVDE[i + 1], t = (x - a[0]) / (b[0] - a[0]), [, m, w, u, d, n] = a.map((v, q) => v + (b[q] - v) * t), o = Math.min(0.999, Math.abs(y - m) / (y > m ? u : d)); return w * (1 - o ** n) ** (1 / n); };
  const yapis = (x, y, g, h, s, renk, kal = 0.03) => { const n = Math.max(1, Math.round(h / 0.3)); for (let i = 0; i < n; i++) { const yy = y - h / 2 + (i + 0.5) * h / n, f = Math.atan2(yuzey(x, yy + 0.08) - yuzey(x, yy - 0.08), 0.16), r = Math.atan2(yuzey(x + 0.1, yy) - yuzey(x - 0.1, yy), 0.2); k.kutu(g, h / n / Math.cos(f) + 0.012, kal, x, yy, s * (yuzey(x, yy) + 0.03), 'boya', renk, { rx: s * f, ry: -s * r }); } };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 26; i++) { const x = 9.6 - i * 0.68; yapis(x, 0.55, 0.25, 0.36, s, 0x1d2830, 0.1); }
    for (const x of [10.6, -8.2]) { yapis(x, x > 0 ? 0.2 : 0.35, 0.85, 1.6, s, 0xdfe1dd, 0.1); yapis(x, 0.62, 0.2, 0.3, s, 0x1d2830, 0.14); }
    k.kanat({ o: [3.4, -0.85, s * 1.2], c: 5.6, t: 0.6 }, { o: [-2.9, -0.1, s * 14.2], c: 1.4, t: 0.12 }, 'boya', 0xd3d6d6); k.kanat({ o: [-2.9, -0.1, s * 14.2], c: 1.4, t: 0.12 }, { o: [-3.9, 1.5, s * 14.7], c: 0.7, t: 0.06 }, 'boya', 0xb5241e);
    k.kanat({ o: [-11.6, 1.1, s * 0.4], c: 2.9, t: 0.26 }, { o: [-14.2, 1.4, s * 5.2], c: 1.1, t: 0.08 }, 'boya', 0xe6e8e4);
    k.loft([[4.4, -1.75, 0.86, 0.86, 0.86, 2], [3.9, -1.75, 0.98, 0.98, 0.98, 2], [2.2, -1.72, 0.96, 0.96, 0.96, 2], [0.8, -1.66, 0.66, 0.66, 0.66, 2]], 'boya', 0xf2f3f0, { halka: 24, ara: 4, z: s * 4.9, uc: false }); k.silindir(0.86, 0.86, 0.1, 4.2, -1.75, s * 4.9, 'boya', 0x14171a, { rz: Math.PI / 2, s: 24 }); k.kure(0.24, 4.3, -1.75, s * 4.9, 'metal', 0x8b8e8a, { o: [1.4, 1, 1] }); for (let i = 0; i < 18; i++) k.kutu(0.03, 0.62, 0.1, 4.27, -1.75 + Math.sin(i * 0.349) * 0.5, s * 4.9 + Math.cos(i * 0.349) * 0.5, 'metal', 0x6d7376, { rx: -i * 0.349 + Math.PI / 2 }); k.simit(0.9, 0.08, 4.42, -1.75, s * 4.9, 'metal', 0xc9cbc6, { ry: Math.PI / 2, s: 26 }); k.kutu(2.6, 0.8, 0.2, 2.0, -0.95, s * 4.9, 'boya', 0xd3d6d6); k.silindir(0.5, 0.3, 1.0, 0.4, -1.65, s * 4.9, 'metal', 0x4c423a, { rz: Math.PI / 2, s: 16 });
    yapis(12.35, 0.62, 0.62, 0.36, s, 0x1a2329, 0.1); yapis(11.6, 0.62, 0.5, 0.34, s, 0x1a2329, 0.1);
  }
  for (const s of [-1, 1]) k.kutu(0.07, 0.5, 0.62, 13.08, 0.7, s * 0.34, 'boya', 0x1a2329, { rz: 0.85, ry: -s * 0.3 }); k.kanat({ o: [-9.8, 1.6, 0], c: 4.4, t: 0.32, n: [0, 0, 1] }, { o: [-14.2, 7.2, 0], c: 1.9, t: 0.12, n: [0, 0, 1] }, 'boya', 0xb5241e);
  k.bitir(grup, M, { ad: 'yolcu' }); for (const s of [-1, 1]) { yaziEkle(grup, 'KÖZLÜPINAR', '#b5241e', 6.4, 0.86, 3, 1.16, s * 1.6, s > 0 ? 0 : Math.PI); yaziEkle(grup, 'KP', '#ffffff', 1.9, 1.3, -12.7, 5.0, s * 0.17, s > 0 ? 0 : Math.PI); }
  lamba(grup, 0xff3322, 0.1, -3, 0.0, -14.4); lamba(grup, 0x33ff55, 0.1, -3, 0.0, 14.4); lamba(grup, 0xffffff, 0.1, -15.3, 1.2, 0);
  return { grup, alev: null, takim: inisTakimi(grup, M, { on: 10.4, ana: -0.9, yan: 2.4, kok: -1.3, yer: -3.35, r: 0.5, cift: true }), parasut: null, teker: 3.35 };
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

/** Pervaneli eğitim uçağı (park hâlinde durur). */
export function egitimUcagiYap(renk = 0xd8442a) {
  const M = malzemeler(), grup = new THREE.Group(), k = new Kurucu(), B = 0xf0ede2;
  k.loft([[3.2, 0, 0.2, 0.2, 0.2, 2], [3.0, 0, 0.42, 0.42, 0.42, 2.2], [1.9, 0.02, 0.5, 0.5, 0.52, 2.4], [0.4, 0.04, 0.52, 0.55, 0.55, 2.5], [-1.4, 0.08, 0.4, 0.42, 0.42, 2.3], [-3.6, 0.2, 0.14, 0.18, 0.18, 2]], 'boya', (x, y) => renkAl(y > 0.0 ? renk : B), { halka: 24, ara: 5 });
  const c = [[1.7, 0.5, 0.08, 0.05, 0.02, 2], [1.2, 0.5, 0.38, 0.42, 0.02, 2.2], [0.2, 0.52, 0.42, 0.52, 0.02, 2.2], [-0.9, 0.48, 0.32, 0.34, 0.02, 2.2], [-1.5, 0.44, 0.08, 0.06, 0.02, 2]]; k.loft(c, 'cam', 0x7f9fae, { halka: 14, ara: 4, acik: [0, Math.PI] }); for (const s of [-1, 1]) k.boru(c.map(([x, y, w]) => [x, y + 0.02, s * w]), 0.03, 'boya', 0x34393c, { s: 5, n: 14 });
  for (const x of [0.7, -0.4]) { k.kutu(0.12, 0.7, 0.42, x - 0.2, 0.35, 0, 'boya', 0x1b1d1e, { rz: 0.15 }); k.kutu(0.14, 0.2, 0.5, x + 0.42, 0.42, 0, 'boya', 0x141613); }
  for (const s of [-1, 1]) { k.kanat({ o: [1.3, -0.22, s * 0.4], c: 1.6, t: 0.2 }, { o: [0.9, 0.1, s * 4.6], c: 1.0, t: 0.1 }, 'boya', B); k.kutu(0.9, 0.13, 0.7, 0.45, 0.1, s * 4.3, 'boya', renk, { rx: -s * 0.076 }); k.kanat({ o: [-2.9, 0.22, s * 0.12], c: 0.9, t: 0.1 }, { o: [-3.2, 0.24, s * 1.5], c: 0.6, t: 0.06 }, 'boya', B); }
  k.kanat({ o: [-2.6, 0.3, 0], c: 1.3, t: 0.12, n: [0, 0, 1] }, { o: [-3.3, 1.6, 0], c: 0.6, t: 0.07, n: [0, 0, 1] }, 'boya', renk); k.torna([[0, 0.45], [0.12, 0.3], [0.2, 0]], 3.2, 0, 0, 'metal', 0xb9bcb6, { rz: -Math.PI / 2, s: 16 }); for (let i = 0; i < 3; i++) { k.it(3.36, 0, 0, 0, i * 2.094 + 0.4, 0); k.kutu(0.05, 1.1, 0.16, 0, 0.62, 0, 'boya', 0x1c1e1f, { ry: 0.4 }); k.kutu(0.055, 0.12, 0.17, 0, 1.12, 0, 'boya', 0xe0b02a, { ry: 0.4 }); k.cek(); }
  for (const s of [-1, 1]) k.kutu(0.3, 0.1, 0.12, 2.5, -0.3, s * 0.4, 'metal', 0x2d2723);
  k.bitir(grup, M, { ad: 'egitim' }); inisTakimi(grup, M, { on: 2.3, ana: 0.6, yan: 1.2, kok: -0.2, yer: -1.15, r: 0.24 }); return { grup, teker: 1.15 };
}

/* ============================================================
   VOLKARYA BOYASI: kırık açılı "kıymık" kamuflaj. Yuvarlak lekeli
   bizimkilerden uzaktan bile ayrılır.
   ============================================================ */

/* ============================================================
   VOLKARYA JETİ "VJ-31 KARGA"
   Köşeli burun, gövdeye kaynayan elmas kanat, dışa yatık çift
   kuyruk, birbirinden ayrık iki motor. Kuyruk düzlemi ve hava
   freni oynar. Burun +X, teker altı y = -2.0. Boy 18,6 m.
   ============================================================ */
export function dusmanJetiYap() {
  const M = malzemeler({ tur: 'kiymik', tonlar: [0x46575f, 0x2b373e, 0x65767c, 0x1f292f], olcek: 0.42, altK: 0.55 }), grup = new THREE.Group(); grup.name = 'vj31'; const k = new Kurucu(), koyu = 0x171d21, siyah = 0x08090a, TUR = 0xd9691e;
  const boya = kamuflaj((x) => (x < -5.6 ? 1 - Math.min(0.32, (-5.6 - x) * 0.24) : 1));
  /* ön gövde: yanlarında keskin sırt çizgisi */
  govdeAcik(k, [
    [9.7, -0.16, 0.012, 0.012, 0.012, 1.5], [9.2, -0.14, 0.17, 0.10, 0.11, 1.45], [8.3, -0.08, 0.40, 0.24, 0.26, 1.45], [7.2, 0.0, 0.62, 0.38, 0.42, 1.5], [6.0, 0.06, 0.80, 0.48, 0.54, 1.6], [4.6, 0.10, 0.93, 0.54, 0.62, 1.75],
    [3.0, 0.12, 0.98, 0.58, 0.62, 1.9], [1.0, 0.12, 0.92, 0.60, 0.50, 2.0], [-1.6, 0.12, 0.78, 0.54, 0.36, 2.0], [-4.0, 0.10, 0.60, 0.42, 0.28, 2.0], [-6.2, 0.06, 0.40, 0.27, 0.22, 2.0], [-7.6, 0.04, 0.22, 0.16, 0.15, 2.0], [-8.35, 0.04, 0.05, 0.05, 0.05, 2.0]
  ], boya, { halka: 40, ara: 8 }, 6.45, 3.78, 1.00);
  k.cubuk([9.66, -0.16, 0], [10.4, -0.17, 0], 0.018, 'metal', 0x8f9392, { s: 7, r2: 0.007 });
  /* kanatla kaynaşan yassı omuz */
  k.loft([
    [6.7, 0.02, 0.78, 0.02, 0.02, 1.5], [5.6, 0.04, 1.06, 0.05, 0.05, 1.5], [4.4, 0.06, 1.42, 0.09, 0.09, 1.55], [3.0, 0.08, 1.82, 0.16, 0.15, 1.6], [1.2, 0.09, 2.12, 0.23, 0.20, 1.7], [-1.0, 0.09, 2.24, 0.26, 0.22, 1.75],
    [-3.2, 0.08, 2.16, 0.24, 0.20, 1.8], [-5.0, 0.07, 1.95, 0.17, 0.15, 1.9], [-6.3, 0.06, 1.72, 0.08, 0.08, 2.2]
  ], 'boya', boya, { halka: 54, ara: 6, yar: [3.73, 6.6, 0.44] });
  /* sırt: kanopinin ardından kuyruğa inen kambur */
  k.loft([[3.7, 0.52, 0.46, 0.44, 0.1, 2], [2.6, 0.56, 0.44, 0.40, 0.1, 2], [0.8, 0.56, 0.38, 0.32, 0.1, 2], [-1.4, 0.50, 0.30, 0.26, 0.1, 2], [-3.8, 0.38, 0.22, 0.20, 0.1, 2], [-6.0, 0.26, 0.14, 0.12, 0.08, 2]], 'boya', boya, { halka: 22, ara: 5 });
  /* kanopi: iki parça, kehribar yansımalı */
  const kan = [[7.05, 0.34, 0.03, 0.02, 0.02, 2], [6.7, 0.36, 0.25, 0.20, 0.02, 2], [6.1, 0.40, 0.41, 0.47, 0.02, 2.05], [5.4, 0.44, 0.49, 0.66, 0.02, 2.1], [4.6, 0.48, 0.50, 0.68, 0.02, 2.1], [3.7, 0.52, 0.45, 0.50, 0.02, 2.05]];
  { const q = new Kurucu(); q.loft(kan, 'cam', 0xffffff, { halka: 34, ara: 7, acik: [0, Math.PI] }); q.bitir(grup, { cam: kanopiCami(0xc9905e) }, { ad: 'kanopi', golge: false }); } for (const s of [-1, 1]) k.boru(kan.map(([x, y, w]) => [x, y + 0.012, s * (w + 0.008)]), 0.030, 'boya', koyu, { s: 5, n: 26 });
  { const P = []; for (let j = 0; j <= 14; j++) { const a = j / 14 * Math.PI; P.push([5.72, 0.42 + 0.60 * Math.sin(a), 0.46 * Math.cos(a)]); } k.boru(P, 0.034, 'boya', koyu, { s: 5, n: 22 }); }
  jetKabin(grup, { x: 4.66, y: 0.43, on: 6.20, arka: 3.75, en: 0.43, volk: true, kan });
  /* burun altı gözcü küresi, hız çubukları */
  k.kure(0.13, 7.35, 0.40, 0, 'cam', 0x3a4a5a); k.kure(0.098, 7.34, 0.395, 0, 'mat', 0x1a1f24, { s: 18 }); k.silindir(0.052, 0.052, 0.02, 7.435, 0.42, 0, 'vizor', 0x20304a, { rz: Math.PI / 2, s: 18 }); k.silindir(0.14, 0.15, 0.05, 7.33, 0.35, 0, 'boya', koyu, { s: 14 }); for (const s of [-1, 1]) k.cubuk([8.2, -0.12, s * 0.42], [8.28, -0.13, s * 0.6], 0.013, 'metal', 0x8f9392);

  const cizgi = (x, z, y, b, ry) => k.kutu(0.024, 0.012, b, x, y, z, 'boya', 0x141a1d, { ry });
  const fuze = (x, yy, z, b, r, uc, g = 0xc7cac4) => fuzeCiz(k, x, yy, z, b, r, uc, g, TUR, 0x7d8583);
  for (const s of [-1, 1]) {
    /* motor gondolu: eğik ağızlı alık, kararan boğaz, arkada lüle */
    k.loft([[4.35, -0.50, 0.46, 0.36, 0.46, 4.2], [3.7, -0.50, 0.50, 0.40, 0.48, 4.0], [2.0, -0.46, 0.55, 0.44, 0.48, 3.4], [-0.6, -0.36, 0.60, 0.48, 0.50, 2.8], [-3.2, -0.20, 0.62, 0.52, 0.54, 2.4], [-5.2, -0.06, 0.60, 0.54, 0.56, 2.1], [-6.2, 0.0, 0.56, 0.54, 0.54, 2.0]], 'boya', boya, { halka: 30, ara: 5, z: s * 1.22, uc: false });
    k.loft([[4.34, -0.50, 0.43, 0.33, 0.43, 4.2], [3.6, -0.48, 0.40, 0.30, 0.36, 3.4]], 'boya', 0xa9b2b4, { halka: 40, ara: 2, z: s * 1.22, uc: false, ic: true }); k.loft([[3.6, -0.48, 0.40, 0.30, 0.36, 3.4], [3.2, -0.46, 0.32, 0.24, 0.28, 2.6]], 'boya', 0x1a1d1f, { halka: 40, ara: 2, z: s * 1.22, ic: true });
    k.loft([[4.95, -0.085, 0.38, 0.006, 0.008, 3], [4.70, -0.090, 0.47, 0.016, 0.020, 4], [4.20, -0.120, 0.50, 0.030, 0.030, 4], [3.4, -0.14, 0.50, 0.06, 0.05, 4]], 'boya', boya, { halka: 20, ara: 2, z: s * 1.20 }); k.loft([[4.40, -0.34, 0.010, 0.22, 0.34, 2.4], [4.10, -0.34, 0.10, 0.24, 0.36, 3], [3.4, -0.32, 0.20, 0.26, 0.36, 3], [2.2, -0.28, 0.30, 0.26, 0.34, 3]], 'boya', boya, { halka: 18, ara: 3, z: s * 0.66 });
    /* oynar ön kanat uzantısı, elmas kanat, uç */
    k.kanat({ o: [6.55, 0.05, s * 0.72], c: 2.6, t: 0.09 }, { o: [4.55, 0.06, s * 1.78], c: 1.35, t: 0.05 }, 'boya', boya, { n: 9 });
    k.kanat({ o: [3.55, 0.07, s * 1.72], c: 6.6, t: 0.24 }, { o: [-1.85, 0.0, s * 6.05], c: 1.55, t: 0.05 }, 'boya', boya, { n: 14 }); k.kanat({ o: [-1.85, 0.0, s * 6.05], c: 1.55, t: 0.05 }, { o: [-2.75, -0.03, s * 6.45], c: 0.5, t: 0.03 }, 'boya', TUR);
    cizgi(-2.62, s * 3.3, 0.105, 2.3, s * 0.05); cizgi(-2.72, s * 5.1, 0.055, 1.0, s * 0.05); k.cubuk([2.35, 0.20, s * 2.1], [-1.75, 0.045, s * 5.7], 0.008, 'boya', 0x141a1d, { s: 4 }); for (const q of [2.12, 4.5, 4.66]) k.kutu(0.95, 0.012, 0.022, -3.05, 0.13 - q * 0.013, s * q, 'boya', 0x141a1d);
    for (let q = 0; q < 6; q++) k.kutu(0.018, 0.012, 1.35, 1.8 - q * 1.15, 0.345 - Math.abs(q - 3) * 0.02, s * 1.35, 'boya', 0x1d2529);
    /* yatık kuyruk ve turuncu bant */
    const n = [0, -0.50 * s, 0.87]; k.kanat({ o: [-3.0, 0.22, s * 1.62], c: 3.1, t: 0.17, n }, { o: [-5.45, 2.55, s * 2.96], c: 1.25, t: 0.06, n }, 'boya', boya, { n: 12 }); k.kanat({ o: [-4.98, 2.10, s * 2.70], c: 1.62, t: 0.105, n }, { o: [-5.30, 2.41, s * 2.88], c: 1.36, t: 0.09, n }, 'boya', TUR); k.kutu(0.95, 0.08, 0.09, -6.15, 2.58, s * 2.98, 'boya', koyu);
    /* askılar: iç ağır füze, dış hava füzesi, kanat ucu */
    for (const [x, z, y0, b, r] of [[-0.35, 3.0, -0.44, 3.4, 0.135], [-1.45, 4.35, -0.36, 2.8, 0.082]]) { pilon(k, x + 0.90, x - 1.10, 0.08, y0 + 0.06, s * z, 0.10, boya); fuze(x, y0 - 0.06, s * z, b, r, r > 0.1 ? 0x2c3438 : 0x9a4a18); }
    /* karın yüzgeci, ışıldak kutuları, şerit ışık, bayrak bandı */
    k.kanat({ o: [-3.9, -0.58, s * 1.45], c: 1.5, t: 0.05, n: [0, 0.3 * s, 1] }, { o: [-4.6, -1.05, s * 1.62], c: 0.8, t: 0.02, n: [0, 0.3 * s, 1] }, 'boya', boya); for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) k.kutu(0.06, 0.02, 0.06, -4.3 - j * 0.09, 0.335 - j * 0.008, s * (0.98 + i * 0.09), 'metal', 0x8e9288); k.kutu(0.7, 0.05, 0.012, 6.6, 0.12, s * 0.785, 'boya', 0xc9e08a, { ry: s * 0.12 });
    k.kutu(0.55, 0.12, 0.02, 3.6, 0.30, s * 0.985, 'boya', TUR); k.kutu(0.55, 0.04, 0.02, 3.6, 0.20, s * 0.99, 'boya', 0xe8e4d6);
    /* lüle: iki sıra yaprak */
    k.silindir(0.555, 0.545, 0.2, -6.28, 0.0, s * 1.22, 'metal', 0x5e5b57, { rz: -Math.PI / 2, s: 30 }); for (let i = 0; i < 18; i++) { k.it(-6.36, 0.0, s * 1.22, 0, i / 18 * Math.PI * 2, 0); k.kutu(0.62, 0.028, 0.185, -0.28, 0.50, 0, 'metal', i % 2 ? 0x47423d : 0x5d564e, { rz: 0.10 }); k.kutu(0.48, 0.024, 0.155, -0.78, 0.415, 0, 'metal', i % 2 ? 0x35302c : 0x453e38, { rz: 0.26 }); k.cek(); } lule(k, -6.40, 0.0, s * 1.22, 0.47, 0.35, 0.86);
  }
  k.kutu(0.6, 0.012, 0.3, 1.9, 0.955, 0, 'boya', 0x161c1f); k.kutu(0.22, 0.2, 0.02, 0.2, 0.93, 0, 'boya', koyu); k.kutu(3.0, 0.02, 0.03, -1.2, -0.34, 0.32, 'boya', 0x161c1f); k.kutu(3.0, 0.02, 0.03, -1.2, -0.34, -0.32, 'boya', 0x161c1f); k.kutu(3.6, 0.02, 0.62, -0.6, -0.32, 0, 'boya', 0x4a5960);
  k.bitir(grup, M, { ad: 'vj' });
  /* oynayan yüzeyler */
  const yuzey = (ad, x, yy, z, f) => { const g = new THREE.Group(), q = new Kurucu(); f(q); q.bitir(g, M, { ad }); g.position.set(x, yy, z); grup.add(g); return g; };
  const dumen = [-1, 1].map((s) => yuzey('dumen', -5.75, 0.05, s * 1.78, (q) => q.kanat({ o: [1.45, 0, 0], c: 2.7, t: 0.10 }, { o: [-0.75, -0.05, s * 2.45], c: 0.95, t: 0.035 }, 'boya', (x, yy, z, nx, ny) => boya(x - 5.0, yy, z + s * 1.78, nx, ny), { n: 9 })));
  const fren = [-1, 1].map((s) => { const g = yuzey('fren', 0.55, 0.60, s * 0.30, (q) => q.kutu(1.5, 0.03, 0.42, -0.75, 0, 0, 'boya', 0x55666d)); g.visible = false; return g; });
  for (const s of [-1, 1]) { yaziEkle(grup, '31', '#d9d6cb', 0.95, 0.5, 5.0, 0.0, s * 0.985, s > 0 ? 0 : Math.PI); yaziEkle(grup, 'ВВС ВОЛКАРЬИ', '#d9d6cb', 1.9, 0.22, 1.6, -0.36, s * 1.83, s > 0 ? 0 : Math.PI); yaziEkle(grup, 'КАРГА', '#e6b48a', 0.72, 0.16, 6.55, -0.12, s * 0.80, s > 0 ? 0 : Math.PI); }
  arma(grup, 'volkarya', 1.15, [[-1.0, 0.215, 3.9, -Math.PI / 2, 0], [-1.0, 0.215, -3.9, -Math.PI / 2, 0]]); const alev = alevKur([[-7.0, 0, -1.22], [-7.0, 0, 1.22]], 0.40); alev.visible = false; grup.add(alev);
  lamba(grup, 0xff3322, 0.06, -2.4, 0.0, -6.4); lamba(grup, 0x33ff55, 0.06, -2.4, 0.0, 6.4); lamba(grup, 0xffffff, 0.05, -8.36, 0.05, 0);
  const yuzeyler = (yunus, yat, f) => { dumen.forEach((g, i) => { g.rotation.z = kis(yunus * 0.30 + (i ? 1 : -1) * yat * 0.20, 0.42); }); for (const g of fren) { g.visible = f > 0.03; g.rotation.z = -f * 0.85; } };
  return { grup, alev, yuzeyler, pilotYeri: [[4.46, 0.15, 0]], pilotTip: 'karga', takim: inisTakimi(grup, M, { on: 5.1, ana: -1.3, yan: 1.55, kok: -0.72, yer: -2.0, r: 0.38 }), parasut: parasutYap(grup), teker: 2.0 };
}

/* ============================================================
   VOLKARYA HELİKOPTERİ "KUZGUN"
   Eş eksenli çift rotor, kuyruk pervanesi yok. Düz zırh camlı yan
   yana kokpit, burunda gözcü küresi, sancakta 30 mm top, geniş
   silah kanatları; arka bölmede on asker. Teker altı y = -1.85.
   ============================================================ */
export function dusmanHelikopteriYap() {
  const M = malzemeler({ tur: 'kiymik', tonlar: [0x41525a, 0x28343b, 0x5c6d73, 0x1d262b], olcek: 0.72, altK: 0.4 }), grup = new THREE.Group(); grup.name = 'kuzgun'; const k = new Kurucu(), koyu = 0x171d21, TUR = 0xd9691e, gri = 0x4a4f50;
  const boya = kamuflaj((x, y) => (y > 0.75 && x < -1.4 && x > -3.4 ? 0.66 + 0.34 * Math.min(1, (-1.4 - x) / 2) : 1));
  { /* gövde: orta bölmenin iki yanı açıktır */ const K = [[5.15, -0.62, 0.06, 0.06, 0.06, 2.4], [5.0, -0.60, 0.34, 0.24, 0.28, 2.6], [4.5, -0.54, 0.60, 0.36, 0.48, 3.0], [3.8, -0.44, 0.80, 0.44, 0.64, 3.4], [3.0, -0.30, 0.92, 0.32, 0.80, 3.7], [2.0, -0.16, 0.98, 0.24, 0.92, 3.8], [1.74, -0.14, 0.99, 0.27, 0.93, 3.8], [1.62, -0.13, 1.0, 1.04, 0.94, 3.8], [1.30, -0.12, 1.005, 1.045, 0.95, 3.8]], O = [[1.30, -0.12, 1.005, 1.045, 0.95, 3.8], [0.6, -0.08, 1.02, 1.06, 0.98, 3.8], [-0.62, -0.05, 1.01, 1.05, 0.96, 3.7]], S = [[-0.62, -0.05, 1.01, 1.05, 0.96, 3.7], [-1.2, -0.04, 1.0, 1.04, 0.94, 3.6], [-2.3, 0.12, 0.80, 0.84, 0.72, 3.2], [-3.3, 0.36, 0.50, 0.54, 0.46, 2.8], [-4.6, 0.52, 0.34, 0.38, 0.33, 2.5], [-6.3, 0.62, 0.25, 0.30, 0.25, 2.4], [-7.0, 0.66, 0.12, 0.16, 0.13, 2.3]]; for (const q of [K, S]) k.loft(q, 'boya', boya, { halka: 40, ara: 7 }); for (const q of [[0.62, Math.PI - 0.62], [Math.PI + 0.42, Math.PI * 2 - 0.42]]) k.loft(O, 'boya', boya, { halka: 22, ara: 5, acik: q }); }
  /* düz zırh camları: iki ön panel, yan pencereler, tavan; kalın çerçeve */
  const pan = (A, B, C, D0, renk = 0x8fa9b2) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...B, ...C, ...D0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); k.ekle(g, 'cam', renk); for (const [p, q] of [[A, B], [B, C], [C, D0], [D0, A]]) k.cubuk(p, q, 0.036, 'boya', koyu, { s: 5 }); };
  const OA = [4.02, 0.02], OU = [3.02, 0.92], AU = [1.72, 1.02];
  k.loft([[3.85, -0.06, 0.62, 0.02, 0.02, 3], [3.2, 0.0, 0.80, 0.02, 0.02, 3], [1.6, 0.05, 0.86, 0.02, 0.02, 3]], 'boya', 0x111416, { halka: 14, ara: 2 });
  for (const s of [-1, 1]) {
    pan([OA[0], OA[1], 0.02 * s], [OA[0] - 0.12, OA[1], s * 0.66], [OU[0], OU[1], s * 0.58], [OU[0] + 0.05, OU[1] + 0.02, 0.02 * s]); pan([OA[0] - 0.12, OA[1], s * 0.66], [2.86, 0.02, s * 0.93], [2.62, 0.90, s * 0.74], [OU[0], OU[1], s * 0.58]); pan([2.86, 0.02, s * 0.93], [1.78, 0.06, s * 0.98], [1.70, 0.92, s * 0.82], [2.62, 0.90, s * 0.74]); pan([OU[0], OU[1], s * 0.58], [2.62, 0.90, s * 0.74], [AU[0], AU[1], s * 0.72], [AU[0], AU[1] + 0.02, 0.02 * s]);
    /* zırh kapı, basamak, sürgülü bölme kapısı ve pencereleri */
    k.kutu(1.0, 0.72, 0.05, 2.34, -0.40, s * 0.955, 'boya', 0x323f46); k.kutu(0.16, 0.05, 0.05, 2.0, -0.22, s * 0.995, 'metal', 0x9aa0a0); k.kutu(1.75, 1.42, 0.05, -1.52, 0.02, s * 1.045, 'boya', 0x2c3940); k.kutu(3.6, 0.05, 0.05, -0.5, 0.76, s * 1.05, 'metal', gri); for (const x of [-1.12, -1.90]) { k.kutu(0.52, 0.44, 0.03, x, 0.30, s * 1.056, 'boya', koyu); k.kutu(0.44, 0.36, 0.03, x, 0.30, s * 1.066, 'cam', 0x2c3c42); } k.kutu(0.14, 0.05, 0.05, -0.78, -0.05, s * 1.09, 'metal', 0x9aa0a0); k.kutu(1.5, 0.04, 0.22, 0.7, -1.0, s * 1.06, 'metal', gri);
    k.kutu(0.5, 0.12, 0.02, -1.35, 0.28, s * 1.0, 'boya', TUR); k.kutu(0.5, 0.04, 0.02, -1.35, 0.17, s * 1.003, 'boya', 0xe8e4d6);
    /* motor gondolu: toz tutucu alık, ısı dağıtan egzoz */
    k.loft([[1.55, 1.12, 0.18, 0.18, 0.18, 2.3], [1.25, 1.12, 0.32, 0.32, 0.30, 2.5], [0.2, 1.12, 0.38, 0.36, 0.34, 2.7], [-1.3, 1.06, 0.36, 0.34, 0.32, 2.6], [-2.1, 1.0, 0.24, 0.24, 0.22, 2.3]], 'boya', boya, { halka: 22, ara: 4, z: s * 0.66 }); k.kure(0.21, 1.58, 1.12, s * 0.66, 'metal', 0x565b5a, { o: [0.9, 1, 1], s: 16 }); k.simit(0.23, 0.035, 1.50, 1.12, s * 0.66, 'metal', 0x7a7f7d, { ry: Math.PI / 2, s: 22 });
    k.it(-2.05, 1.08, s * 0.86, -s * 0.62, 0, 0); k.silindir(0.20, 0.25, 0.72, -0.22, 0, 0, 'metal', 0x46403b, { rz: Math.PI / 2, s: 16, acik: true }); k.silindir(0.185, 0.185, 0.02, -0.3, 0, 0, 'boya', 0x070706, { rz: Math.PI / 2, s: 16 }); for (let i = 0; i < 4; i++) k.simit(0.235, 0.016, -0.02 - i * 0.14, 0, 0, 'metal', 0x2d2926, { ry: Math.PI / 2, s: 18 }); k.cek();
    /* silah kanadı: iki roket podu, altı tüplü tanksavar, uçta ışıldak podu */
    k.kanat({ o: [0.55, 0.02, s * 0.95], c: 1.25, t: 0.19 }, { o: [0.30, -0.16, s * 3.05], c: 0.86, t: 0.11 }, 'boya', boya, { n: 9 });
    pilon(k, 0.42, -0.55, -0.02, -0.34, s * 1.55, 0.10, boya); k.silindir(0.27, 0.27, 1.75, 0.05, -0.55, s * 1.55, 'boya', 0x36444b, { rz: Math.PI / 2, s: 22 }); k.torna([[0, 0], [0.27, 0], [0.22, 0.2], [0, 0.24]], -0.82, -0.55, s * 1.55, 'boya', 0x28343a, { rz: Math.PI / 2, s: 22 }); k.silindir(0.255, 0.255, 0.012, 0.932, -0.55, s * 1.55, 'metal', 0x2e3335, { rz: Math.PI / 2, s: 22 }); for (let i = 0; i < 20; i++) { const h = i < 5 ? 0.085 : 0.185, a = i < 5 ? i * 1.2566 : (i - 5) * 0.41888; k.silindir(0.034, 0.034, 0.012, 0.94, -0.55 + Math.sin(a) * h, s * 1.55 + Math.cos(a) * h, 'boya', 0x040404, { rz: Math.PI / 2, s: 8 }); }
    pilon(k, 0.42, -0.50, -0.06, -0.42, s * 2.35, 0.10, boya); for (const dy of [0, -0.21]) for (const dz of [-0.2, 0, 0.2]) { k.silindir(0.088, 0.088, 1.9, 0.12, -0.44 + dy, s * 2.35 + dz, 'boya', 0x55624a, { rz: Math.PI / 2, s: 10 }); k.silindir(0.075, 0.075, 0.02, 1.075, -0.44 + dy, s * 2.35 + dz, 'boya', 0x0a0b0a, { rz: Math.PI / 2, s: 10 }); k.silindir(0.092, 0.092, 0.05, 0.7, -0.44 + dy, s * 2.35 + dz, 'boya', TUR, { rz: Math.PI / 2, s: 10 }); }
    k.loft([[0.75, -0.18, 0.06, 0.06, 0.06, 2.2], [0.55, -0.18, 0.13, 0.13, 0.13, 2.4], [-0.6, -0.18, 0.13, 0.13, 0.13, 2.4], [-0.8, -0.18, 0.05, 0.05, 0.05, 2.2]], 'boya', koyu, { halka: 12, ara: 2, z: s * 3.12 }); for (let i = 0; i < 6; i++) k.kutu(0.06, 0.03, 0.06, 0.3 - i * 0.13, -0.04, s * 3.12, 'metal', 0x8e9288);
    /* kuyruk: yatay kanat ve iki yanda dik levhalar */
    k.kanat({ o: [-5.55, 0.66, s * 0.15], c: 1.0, t: 0.12 }, { o: [-5.8, 0.70, s * 1.85], c: 0.78, t: 0.07 }, 'boya', boya); k.kanat({ o: [-5.55, -0.25, s * 1.90], c: 0.85, t: 0.09, n: [0, 0, 1] }, { o: [-6.35, 1.75, s * 1.90], c: 0.72, t: 0.06, n: [0, 0, 1] }, 'boya', boya); k.kanat({ o: [-6.18, 1.32, s * 1.90], c: 0.76, t: 0.075, n: [0, 0, 1] }, { o: [-6.30, 1.62, s * 1.90], c: 0.74, t: 0.072, n: [0, 0, 1] }, 'boya', TUR);
    /* ana teker: yarı gömülü */
    k.loft([[-0.65, -0.86, 0.10, 0.18, 0.12, 2.4], [-1.1, -0.86, 0.24, 0.26, 0.20, 2.6], [-2.1, -0.80, 0.22, 0.24, 0.18, 2.6], [-2.6, -0.70, 0.08, 0.1, 0.08, 2.3]], 'boya', boya, { halka: 16, ara: 3, z: s * 0.98 }); k.cubuk([-1.5, -0.9, s * 1.02], [-1.75, -1.55, s * 1.16], 0.06, 'metal', 0x8b8e8a, { s: 8 }); k.simit(0.205, 0.105, -1.75, -1.545, s * 1.27, 'lastik', 0x181917, { s: 20, k: 9 }); k.silindir(0.16, 0.16, 0.13, -1.75, -1.545, s * 1.27, 'metal', 0x676b6a, { rx: Math.PI / 2, s: 14 });
    k.kure(0.085, 3.95, -0.78, s * 0.72, 'boya', koyu); k.kure(0.085, -3.2, 0.62, s * 0.52, 'boya', koyu);
  }
  /* burun: iki gözcü küresi, burun tekeri */
  k.silindir(0.24, 0.28, 0.16, 4.55, -1.02, 0, 'boya', koyu, { s: 20 }); k.kure(0.265, 4.58, -1.16, 0, 'boya', 0x23292c, { s: 20 }); k.silindir(0.12, 0.12, 0.05, 4.80, -1.14, 0.075, 'cam', 0x2f4f66, { rz: Math.PI / 2, s: 16 }); k.silindir(0.065, 0.065, 0.05, 4.82, -1.16, -0.115, 'cam', 0x7a2a1c, { rz: Math.PI / 2, s: 14 }); k.silindir(0.07, 0.10, 0.14, 2.86, 0.99, 0, 'boya', koyu, { s: 14 }); k.kure(0.15, 2.86, 1.14, 0, 'boya', 0x23292c, { s: 14 }); k.silindir(0.075, 0.075, 0.04, 2.99, 1.15, 0, 'cam', 0x2f4f66, { rz: Math.PI / 2, s: 12 });
  k.cubuk([3.35, -1.0, 0], [3.25, -1.55, 0], 0.065, 'metal', 0x8b8e8a, { s: 8 }); for (const s of [-1, 1]) { k.simit(0.155, 0.075, 3.22, -1.62, s * 0.14, 'lastik', 0x181917, { s: 16, k: 8 }); k.silindir(0.11, 0.11, 0.09, 3.22, -1.62, s * 0.14, 'metal', 0x676b6a, { rx: Math.PI / 2 }); }
  /* sancakta 30 mm top: yatak, namlu, namlu ağzı, mermi yolu */
  k.loft([[2.66, -0.73, 0.075, 0.09, 0.09, 2.6], [2.50, -0.73, 0.135, 0.15, 0.15, 3.2], [1.70, -0.71, 0.165, 0.185, 0.18, 4], [1.28, -0.69, 0.150, 0.170, 0.17, 4], [1.16, -0.68, 0.08, 0.10, 0.10, 3]], 'boya', boya, { halka: 24, ara: 4, z: 1.14 }); for (const x of [2.30, 1.55]) k.cubuk([x, -0.62, 1.04], [x + 0.02, -0.50, 0.90], 0.032, 'metal', 0x4a4f50, { s: 10 }); k.silindir(0.075, 0.09, 1.0, 2.85, -0.74, 1.20, 'metal', 0x33383a, { rz: Math.PI / 2, s: 14 }); k.silindir(0.042, 0.042, 1.9, 3.85, -0.74, 1.20, 'metal', 0x26292a, { rz: Math.PI / 2, s: 12 }); k.silindir(0.075, 0.075, 0.26, 4.85, -0.74, 1.20, 'metal', 0x1c1e1f, { rz: Math.PI / 2, s: 12 }); for (let i = 0; i < 7; i++) k.kutu(0.16, 0.05, 0.10, 1.35 - i * 0.02, -0.50 + i * 0.09, 1.07 - i * 0.005, 'metal', 0xa58a45, { rz: 0.1 });
  /* şanzıman kulesi, sırt, antenler */
  k.loft([[1.3, 1.22, 0.10, 0.10, 0.10, 2.3], [0.8, 1.24, 0.40, 0.40, 0.2, 2.6], [-0.2, 1.24, 0.46, 0.52, 0.2, 2.8], [-1.4, 1.14, 0.38, 0.40, 0.2, 2.5], [-2.7, 0.92, 0.20, 0.20, 0.1, 2.3]], 'boya', boya, { halka: 20, ara: 4 }); k.kanat({ o: [-6.1, 0.8, 0], c: 1.0, t: 0.13, n: [0, 0, 1] }, { o: [-6.9, 1.95, 0], c: 0.55, t: 0.07, n: [0, 0, 1] }, 'boya', boya); k.cubuk([-3.4, 0.86, 0], [-3.75, 1.55, 0], 0.012, 'boya', koyu); k.kanat({ o: [-2.6, -0.62, 0], c: 0.34, t: 0.03, n: [0, 0, 1] }, { o: [-2.8, -1.0, 0], c: 0.18, t: 0.02, n: [0, 0, 1] }, 'boya', koyu); for (let i = 0; i < 4; i++) k.kutu(0.5, 0.02, 0.06, -4.6 - i * 0.4, 0.98 - i * 0.02, 0, 'boya', koyu);
  k.silindir(0.10, 0.15, 1.7, -0.2, 2.3, 0, 'metal', 0x565c5c, { s: 14 }); k.silindir(0.2, 0.26, 0.2, -0.2, 1.78, 0, 'metal', 0x3a4042, { s: 16 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.cubuk([-0.2 + Math.cos(a) * 0.2, 2.05, Math.sin(a) * 0.2], [-0.2 + Math.cos(a) * 0.2, 2.75, Math.sin(a) * 0.2], 0.018, 'metal', 0x8b9090); }
  k.bitir(grup, M, { ad: 'kuzgun' }); kuzgunKabin(grup); kuzgunOn(grup); arma(grup, 'volkarya', 0.62, [[-3.05, 0.42, 0.665, 0, 0], [-3.05, 0.42, -0.665, 0, Math.PI]]); for (const s of [-1, 1]) yaziEkle(grup, 'ВОРОН 4', '#d9d6cb', 1.7, 0.27, -4.3, 0.60, s * 0.405, s > 0 ? 0 : Math.PI);
  /* üçer palli iki rotor; uçları geriye kıvrık */
  const palMal = M.pal ??= kurucuMalzeme(new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.1, side: THREE.DoubleSide }));
  const rotor = [2.12, 2.92].map((y) => {
    const g = new THREE.Group(), r = new Kurucu(); r.silindir(0.25, 0.25, 0.14, 0, 0, 0, 'metal', 0x3a3d39, { s: 16 }); r.torna([[0, 0.12], [0.14, 0.08], [0.22, 0], [0, 0]], 0, 0.06, 0, 'boya', koyu);
    for (let i = 0; i < 3; i++) { r.it(0, 0, 0, i * 2.094); r.kutu(0.7, 0.11, 0.19, 0.5, 0, 0, 'metal', 0x444a4b); r.cubuk([0.24, -0.22, 0.15], [0.66, -0.02, 0.14], 0.02, 'metal', 0x7d8280); const S = [[0.8, 0.12, 0, 0], [1.25, 0.40, 0, 0.004], [3.4, 0.40, 0, -0.03], [4.6, 0.40, 0, -0.08], [4.62, 0.40, 0, -0.08], [4.95, 0.38, -0.05, -0.10], [4.97, 0.38, -0.05, -0.10], [5.35, 0.22, -0.30, -0.12]], P = [], I = []; for (const [x, c, geri, yy] of S) for (const [t, h] of [[-0.30, 0], [-0.05, 0.026], [0.35, 0.015], [0.70, 0], [0.35, -0.011], [-0.05, -0.017]]) P.push(x, yy + h, t * c - geri); for (let q = 0; q < S.length - 1; q++) for (let j = 0; j < 6; j++) { const a = q * 6 + j, b = q * 6 + (j + 1) % 6; I.push(a, b, b + 6, a, b + 6, a + 6); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setIndex(I); ge.computeVertexNormals(); r.ekle(ge, 'pal', (x) => renkAl(x > 4.96 ? 0xe8e4d6 : x > 4.61 ? TUR : 0x1a1e20)); r.cek(); }
    r.bitir(g, { ...M, pal: palMal }, { ad: 'rotor' }); g.position.set(-0.2, y, 0); const d = rotorDisk(5.35, 3, 0.115, 'y', 0xd9691e); d.position.y = 0.02; g.add(d); g.userData.disk = d; grup.add(g); return g;
  });
  lamba(grup, 0xff3322, 0.06, 0.3, -0.18, -3.28); lamba(grup, 0x33ff55, 0.06, 0.3, -0.18, 3.28); lamba(grup, 0xff4030, 0.06, -2.6, 1.14, 0); lamba(grup, 0xffffff, 0.05, -7.05, 0.7, 0); return { grup, rotor, teker: 1.85, pilotYeri: [[2.22, -0.17, -0.42], [2.22, -0.17, 0.42]], pilotTip: 'volk' };
}

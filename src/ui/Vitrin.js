/* ============================================================
   Vitrin.js — ÜÇ BOYUTLU STÜDYO

   Silah menüsü ve cephanelik, silahın GERÇEK oyun modelini aynı
   motorla, karanlık bir stüdyoda çizer: dünya yerine bu sahne
   çizilir, arayüz üstüne saydam oturur. Ayrı bir tarayıcı çizim
   bağlamı açılmaz; malzemeler ve gölgelendiriciler oyundakiyle
   ortaktır.

   Kart resimleri de çizim değil, aynı modelin küçük bir hedefe
   çekilmiş fotoğrafıdır (bir kez çekilir, saklanır).
   ============================================================ */

import { IHA, ihaYap } from '../entities/IhaModel.js';
import { kasaKur } from '../market/KasaModeli.js';
import { YENILER } from '../entities/FuzeArge.js';
import { boya } from '../entities/Fuzeler.js';
import { roketGovde } from '../weapons/RoketModel.js';
import { durbunKur } from '../weapons/ElDurbunu.js';
import { OlcerModeli } from '../weapons/OlcerModel.js';
import * as THREE from 'three';
import { fuzeGrubu, parca } from '../entities/FuzeModel.js';
import { parcaCiz } from '../world/Nukleer.js';
import { modelYap } from '../weapons/ViewModel.js';
import { paketYap } from '../weapons/Paket.js';
import { torna, pahliKutu } from '../weapons/Shapes.js';
import { tufekMalzemeleri } from '../weapons/TufekUstasi.js';
import { yaklas, kistir } from '../core/Utils.js';
let vizorMal = null, sariMal = null, sariKoyu = null, filtreMal = null;      // koruyucu giysi parçaları

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RESIM = new Map();
let KURULU = null;

/** Tek örnek: motor bir kez verilir, menüler ortak kullanır. */
export function vitrin(motor = null) { return (KURULU ??= motor ? new Vitrin(motor) : null); }

/* ---------- silah olmayan eşyalar ---------- */
function fisekKur(tur) {
  const M = tufekMalzemeleri(), g = new THREE.Group(), don = (p, m, x = 0, z = 0) => { const t = torna(p, m, 0, 0, 0, 28); t.rotation.z = Math.PI / 2; t.position.set(x, 0, z); g.add(t); return t; };
  const uc = { zirhDelici: M.koyu, agirMermi: M.bakir ?? M.pirinc, sessizMermi: M.koyu }[tur] ?? M.pirinc;
  const B = { zirhDelici: 1.1, agirMermi: 1.2, sessizMermi: 0.92, tabanca: 0.62, sacma: 1 }[tur] ?? 1;
  const adet = tur === 'tabanca' ? 5 : tur === 'sacma' ? 4 : 5;
  for (let i = 0; i < adet; i++) {
    const x = (i - (adet - 1) / 2) * (tur === 'sacma' ? 0.026 : 0.018), z = (i % 2) * -0.012;
    if (tur === 'sacma') { M.kovanK ??= new THREE.MeshStandardMaterial({ color: 0x9c2a1d, roughness: 0.55 }); don([[0, 0.0001], [0, 0.0112], [0.002, 0.0112], [0.003, 0.0104], [0.016, 0.0104]], M.pirinc, x, z); don([[0.016, 0.0101], [0.064, 0.0101], [0.067, 0.0085], [0.067, 0.0002]], M.kovanK, x, z); continue; }
    const r = tur === 'tabanca' ? 0.0052 : 0.0058, h = 0.046 * B;
    don([[0, 0.0001], [0, r], [0.0014, r], [0.002, r * 0.86], [0.0034, r * 0.86], [0.0042, r], [h * 0.72, r * 0.97], [h * 0.82, r * 0.66], [h, r * 0.65]], M.pirinc, x, z);
    don([[h, r * 0.62], [h + 0.006, r * 0.6], [h + 0.017, r * 0.36], [h + 0.023, r * 0.06], [h + 0.0235, 0.0001]], uc, x, z);
    if (tur === 'agirMermi') don([[h + 0.001, r * 0.64], [h + 0.003, r * 0.64]], M.parlak, x, z);
  }
  g.children.forEach((c) => { c.position.y = -0.03; });
  return g;
}
function kutuKur(tur) {
  const M = tufekMalzemeleri(), g = new THREE.Group(), e = (m) => g.add(m);
  M.dolap ??= new THREE.MeshStandardMaterial({ color: 0x4b5339, roughness: 0.78, metalness: 0.15 }); M.beyazMat ??= new THREE.MeshStandardMaterial({ color: 0xd9d6c8, roughness: 0.7 }); M.kirmiziMat ??= new THREE.MeshStandardMaterial({ color: 0xa3241a, roughness: 0.6 });
  if (tur === 'saglik') {
    e(pahliKutu(0.24, 0.17, 0.10, M.beyazMat, 0, 0, 0, 0.012)); e(pahliKutu(0.245, 0.006, 0.105, M.koyu, 0, 0.022, 0, 0.002));
    e(pahliKutu(0.066, 0.020, 0.004, M.kirmiziMat, 0, -0.030, 0.051, 0.001)); e(pahliKutu(0.020, 0.066, 0.004, M.kirmiziMat, 0, -0.030, 0.051, 0.001));
    e(pahliKutu(0.09, 0.012, 0.018, M.koyu, 0, 0.106, 0, 0.004)); for (const s of [-1, 1]) { e(pahliKutu(0.012, 0.026, 0.018, M.koyu, s * 0.04, 0.094, 0, 0.003)); e(pahliKutu(0.022, 0.026, 0.006, M.celik, s * 0.075, 0.024, 0.052, 0.002)); }
  } else if (tur === 'bicakKasasi') {
    /* perçinli çelik kasa: köşebentler, mandallar, kapakta kabartma bıçak */ const k = M.koyu, c = M.celik; e(pahliKutu(0.30, 0.13, 0.17, k, 0, -0.030, 0, 0.008)); e(pahliKutu(0.306, 0.052, 0.176, k, 0, 0.064, 0, 0.012)); e(pahliKutu(0.296, 0.004, 0.166, M.pirinc, 0, 0.0365, 0, 0.001));
    for (const x of [-1, 1]) { for (const y of [-0.082, 0.078]) for (const z of [-1, 1]) e(pahliKutu(0.040, 0.030, 0.034, c, x * 0.137, y, z * 0.074, 0.005)); e(pahliKutu(0.030, 0.052, 0.010, M.pirinc, x * 0.082, 0.036, 0.0905, 0.003)); e(pahliKutu(0.016, 0.018, 0.010, c, x * 0.082, 0.022, 0.0955, 0.002)); for (const z of [-1, 0, 1]) e(torna([[0, 0.0045], [0.002, 0.0036], [0.0024, 0.0001]], c, 0, 0, 0, 10).rotateZ(Math.PI / 2).translateX(0.090).translateY(-x * 0.118).translateZ(z * 0.060)); }
    e(pahliKutu(0.044, 0.034, 0.012, M.pirinc, 0, -0.010, 0.0885, 0.004)); e(pahliKutu(0.006, 0.014, 0.004, M.kaucuk, 0, -0.012, 0.0955, 0.001)); e(pahliKutu(0.080, 0.010, 0.014, c, 0, 0.112, 0, 0.004)); for (const s of [-1, 1]) e(pahliKutu(0.010, 0.022, 0.014, c, s * 0.036, 0.100, 0, 0.003)); for (const y of [-0.055, -0.005]) e(pahliKutu(0.302, 0.005, 0.173, c, 0, y, 0, 0.001));
  } else if (tur === 'maske' || tur === 'filtre') {
    if (!filtreMal) { filtreMal = M.dolap.clone(); filtreMal.side = THREE.DoubleSide; } const L = M.kaucuk, F = (x, y, z, ry, o = 1) => { const k = new THREE.Group(); for (const q of [torna([[0, 0.068], [0.020, 0.068], [0.020, 0.057], [0.050, 0.056], [0.056, 0.050], [0.056, 0.006], [0.050, 0], [0, 0]], filtreMal, 0, 0, 0, 30), torna([[0.0555, 0.024], [0.0585, 0.022], [0.0585, 0.018], [0.0555, 0.016]], M.koyu, 0, 0, 0, 30), torna([[0.0555, 0.042], [0.0585, 0.040], [0.0585, 0.036], [0.0555, 0.034]], M.koyu, 0, 0, 0, 30)]) k.add(q.isMesh ? q : new THREE.Mesh(q, filtreMal)); k.rotation.set(Math.PI / 2, 0, ry); k.position.set(x, y, z); k.scale.setScalar(o); g.add(k); return k; };
    if (tur === 'filtre') { F(-0.07, 0, 0, 0.3, 1.5).rotation.x = 0.35; F(0.09, -0.01, 0.03, -0.4, 1.5).rotation.x = 1.2; } else {
      const kb = (r, m, x, y, z, a, b, c, s = 40) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, s, 28), m); q.scale.set(a, b, c); q.position.set(x, y, z); g.add(q); return q; }, hl = (R, r, m, y, z, sx, sy) => { const q = new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 56), m); q.position.set(0, y, z); q.scale.set(sx, sy, 1); g.add(q); }; const lens = vizorMal ??= new THREE.MeshPhysicalMaterial({ color: 0x55706c, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.62, clearcoat: 1 });
      kb(0.128, L, 0, 0, 0, 0.94, 1.16, 0.80); kb(0.116, lens, 0, 0.034, 0.034, 0.96, 0.66, 0.80); hl(0.102, 0.0105, M.koyu, 0.034, 0.074, 0.98, 0.68); hl(0.114, 0.006, L, 0.034, 0.060, 0.98, 0.70); kb(0.052, L, 0, -0.082, 0.082, 1, 0.86, 0.72); { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.034, 0.030, 28), M.koyu); q.rotation.x = Math.PI / 2; q.position.set(0, -0.088, 0.122); g.add(q); }
      for (const s of [-1, 1]) { const k = F(s * 0.088, -0.080, 0.058, 0, 1); k.rotation.set(Math.PI / 2, 0, 0); k.rotation.set(1.35, 0, -s * 0.95); } for (const y of [0.085, 0.005]) { const q = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.007, 8, 40, Math.PI), L); q.position.set(0, y, -0.02); q.rotation.set(-Math.PI / 2, 0, 0); q.scale.set(1, 1.15, 2.2); g.add(q); } }
  } else if (tur === 'giysi') {
    /* katlanmış tulum, üstünde lastik eldivenler */ const s = sariMal ??= new THREE.MeshStandardMaterial({ color: 0xc29a24, roughness: 0.55 }), s2 = sariKoyu ??= new THREE.MeshStandardMaterial({ color: 0x9c7a18, roughness: 0.6 });
    for (let i = 0; i < 4; i++) e(pahliKutu(0.29 - i * 0.006, 0.030, 0.215 - i * 0.004, s, (i % 2) * 0.004, -0.075 + i * 0.030, 0, 0.013)); e(pahliKutu(0.055, 0.008, 0.205, s2, 0, 0.036, 0, 0.003)); for (let i = 0; i < 5; i++) e(pahliKutu(0.012, 0.006, 0.012, M.koyu, 0, 0.042, -0.08 + i * 0.04, 0.002)); e(pahliKutu(0.075, 0.006, 0.040, M.koyu, -0.085, 0.034, 0.05, 0.002)); e(pahliKutu(0.060, 0.004, 0.008, M.beyazMat, -0.085, 0.039, 0.05, 0.001));
    for (const k of [0, 1]) { const y = 0.050 + k * 0.016, x0 = 0.075 + k * 0.012; e(pahliKutu(0.066, 0.016, 0.115, M.kaucuk, x0, y, 0.015, 0.007)); for (let i = 0; i < 4; i++) e(pahliKutu(0.0135, 0.013, 0.062 - Math.abs(i - 1.4) * 0.007, M.kaucuk, x0 - 0.024 + i * 0.016, y, -0.068, 0.006)); e(pahliKutu(0.014, 0.013, 0.050, M.kaucuk, x0 - 0.043, y, -0.018, 0.006)); }
  } else if (tur === 'zirh' || tur === 'zirhAgir') {
    const agir = tur === 'zirhAgir', k = M.dolap;
    e(pahliKutu(0.25, 0.30, 0.045, k, 0, 0, 0, 0.018)); for (const s of [-1, 1]) { e(pahliKutu(0.052, 0.13, 0.03, k, s * 0.082, 0.195, -0.006, 0.010)); if (agir) e(pahliKutu(0.075, 0.20, 0.052, k, s * 0.155, -0.02, -0.006, 0.014)); }
    for (let i = 0; i < 6; i++) e(pahliKutu(0.225, 0.0095, 0.004, M.kaucuk, 0, 0.115 - i * 0.030, 0.0245, 0.001));
    for (let i = -1; i <= 1; i++) { e(pahliKutu(0.066, 0.105, 0.030, k, i * 0.074, -0.085, 0.036, 0.006)); e(pahliKutu(0.066, 0.036, 0.034, k, i * 0.074, -0.044, 0.037, 0.005)); e(pahliKutu(0.016, 0.030, 0.037, M.kaucuk, i * 0.074, -0.060, 0.037, 0.002)); }
    e(pahliKutu(0.07, 0.022, 0.005, M.koyu, 0.06, 0.128, 0.026, 0.001));
    if (agir) e(pahliKutu(0.21, 0.10, 0.022, k, 0, -0.205, 0.004, 0.010));
  } else {
    e(pahliKutu(0.30, 0.17, 0.15, M.dolap, 0, 0, 0, 0.006)); e(pahliKutu(0.31, 0.026, 0.158, M.dolap, 0, 0.082, 0, 0.004));
    e(pahliKutu(0.13, 0.010, 0.014, M.celik, 0, 0.118, 0, 0.003)); for (const s of [-1, 1]) e(pahliKutu(0.010, 0.024, 0.014, M.celik, s * 0.06, 0.106, 0, 0.002));
    e(pahliKutu(0.018, 0.060, 0.012, M.celik, 0.157, 0.040, 0, 0.003)); for (const y of [-0.045, 0.005]) e(pahliKutu(0.285, 0.004, 0.153, M.koyu, 0, y, 0, 0.001));
    const f = fisekKur('5'); f.scale.setScalar(1.5); f.position.set(-0.02, -0.055, 0.115); g.add(f);
  }
  return g;
}

/* ============================================================ */
/* Önceden çekilmiş kart fotoğrafları: menü açılırken model kurulmaz, resim
   okunmaz. Listede olmayan (oyuncunun taktığı parçalar) oyunda çekilir. */
let HAZIR = {}; fetch('assets/vitrin/liste.json').then((r) => (r.ok ? r.json() : {})).then((l) => { HAZIR = l; }).catch(() => {});
export const vitrinCekilen = () => RESIM;

export class Vitrin {
  constructor(motor) {
    this.motor = motor; this.acik = false; this.parca = null; this.yuk = null;
    this.sahne = new THREE.Scene(); this.kamera = new THREE.PerspectiveCamera(24, 16 / 9, 0.05, 40);
    /* ışık sayısı silah katmanıyla aynı: gölgelendirici ortak */
    const an = new THREE.DirectionalLight(0xfff1dc, 4.8); an.position.set(-0.7, 1.5, 1.3); this.sahne.add(an);
    const kenar = new THREE.DirectionalLight(0xb9d4ee, 5.0); kenar.position.set(0.9, 0.7, -1.5); this.sahne.add(kenar);
    this.sahne.add(new THREE.AmbientLight(0x9aa5a8, 1.0));
    this.masa = new THREE.Group(); this.sahne.add(this.masa);
    this._arkaKur();
    this.aci = 0; this.egim = 0; this.hAci = 0; this.hEgim = 0; this.uzak = 1; this.hUzak = 1; this.serbest = 0; this.kay = V(); this.hKay = V(); this.odak = V(); this.hOdak = V(); this.boy = 1; this._boyG = 1; this.sallan = 0.12; this.zaman = 0;
    this._v = V(); this._surukle = null; this._fare = V();
  }

  _arkaKur() {
    /* fon: ortası açık, kenarı karanlık perde + ince teknik ızgara */
    this.fonMal = new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { uIz: { value: 0 }, uZ: { value: 0 }, uOran: { value: 16 / 9 }, uRenk: { value: new THREE.Color(0x3b4540) } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }',
      fragmentShader: `precision highp float; varying vec2 v; uniform float uIz, uZ, uOran; uniform vec3 uRenk;
        float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float s(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(n(i), n(i + vec2(1.0, 0.0)), f.x), mix(n(i + vec2(0.0, 1.0)), n(i + 1.0), f.x), f.y); }
        void main(){ vec2 p = (v - 0.5) * vec2(uOran, 1.0);
          float ay = exp(-dot((p - vec2(0.02, 0.06)) * vec2(1.15, 1.9), (p - vec2(0.02, 0.06)) * vec2(1.15, 1.9)) * 2.6);
          float du = s(p * 2.6 + vec2(uZ * 0.03, uZ * 0.012)) * 0.6 + s(p * 6.1 - vec2(uZ * 0.05, 0.0)) * 0.4;
          vec3 c = uRenk * (0.075 + ay * 0.92 * (0.62 + du * 0.62));
          float zem = smoothstep(-0.20, -0.52, p.y); c = mix(c, uRenk * 0.06, zem * 0.75); c += uRenk * exp(-abs(p.y + 0.215) * 34.0) * 0.16 * exp(-p.x * p.x * 2.4);
          vec2 q = abs(fract(p * 14.0) - 0.5), b = abs(fract(p * 2.8) - 0.5); float px = 14.0 * fwidth(p.x), pb = 2.8 * fwidth(p.x);
          float iz = max(smoothstep(0.5 - px, 0.5, q.x), smoothstep(0.5 - px, 0.5, q.y)) * 0.35 + max(smoothstep(0.5 - pb, 0.5, b.x), smoothstep(0.5 - pb, 0.5, b.y)) * 0.65;
          c += uRenk * iz * 0.34 * uIz * (0.25 + ay);
          gl_FragColor = vec4(c + (n(v * 913.0) - 0.5) * 0.002, 1.0); }` });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fonMal); f.frustumCulled = false; f.renderOrder = -10; this.sahne.add(f); this.fon = f;
  }

  /* ---------------- içerik ---------------- */
  static model(tur, takviyeler = []) {
    if (tur.startsWith('fisek:')) return { grup: fisekKur(tur.slice(6)) };
    if (tur.startsWith('roket:')) return { grup: roketGovde(tur.slice(6), { ucan: true }).g };
    if (tur.startsWith('fuzet:')) { const t = YENILER[tur.slice(6)], f = fuzeGrubu(t.rampa), g = new THREE.Group(); boya(f, t.renk); f.rotation.z = -Math.PI / 2; g.add(f); g.scale.setScalar(0.12); return { grup: g }; }
    if (tur.startsWith('fuze:')) { const f = fuzeGrubu(tur.slice(5)), g = new THREE.Group(); f.rotation.z = -Math.PI / 2; g.add(f); g.scale.setScalar(0.12); return { grup: g }; }
    if (tur.startsWith('parca:')) { const g = parca((K) => parcaCiz(K, tur.slice(6)), { ad: 'parca' }); g.scale.setScalar(0.6); return { grup: g }; }
    if (tur === 'olcer') { const m = new OlcerModeli(new THREE.Group()); m._el.grup.removeFromParent(); m.tasiyici.removeFromParent(); return { grup: m.tasiyici }; }
    if (tur === 'durbun') { const g = durbunKur().grup, y = new THREE.Group(); g.position.z = 0.075; y.add(g); return { grup: y }; }
    if (tur.startsWith('iha:')) { const y = ihaYap(tur.slice(4)); y.grup.scale.setScalar(1.6 / Math.max(IHA[tur.slice(4)].g, IHA[tur.slice(4)].boy ?? 1)); return { grup: y.grup }; }
    if (tur.startsWith('kutu:kasa:')) { const [, , ad, renk] = tur.split(':'); return kasaKur(ad, renk); }
    if (tur.startsWith('kutu:')) return { grup: kutuKur(tur.slice(5)) };
    /* zarlement: elde ayrı takılan paketin kendisi, ön yüzü karşıya */ if (tur === 'sigara') { const g = new THREE.Group(), p = paketYap().g; p.rotation.y = Math.PI / 2; g.add(p); return { grup: g }; }
    return modelYap(tur, takviyeler);
  }

  /** Modeli masaya koyar. Aynı model isteniyorsa dokunmaz. */
  koy(tur, takviyeler = [], { anlik = false, dondur = false } = {}) {
    const imza = tur + '|' + [...takviyeler].sort().join(',');
    if (this.imza === imza) return this.yuk;
    const ayni = this.tur === tur; this.imza = imza; this.tur = tur;
    if (this.parca) this.masa.remove(this.parca);
    /* son modeller elde tutulur: seçenekler arasında gezerken silah
       her seferinde baştan kurulmaz */
    const B = (this._bellek ??= new Map()); let kayit = B.get(imza);
    if (!kayit) {
      const y = Vitrin.model(tur, takviyeler), kap = new THREE.Group(); kap.add(y.grup); y.grup.updateMatrixWorld(true);
      const kutu = new THREE.Box3().setFromObject(y.grup), orta = kutu.getCenter(V()), b = kutu.getSize(V());
      y.grup.position.sub(orta); y.grup.traverse((n) => { if (n.isMesh) n.frustumCulled = false; }); kayit = { y, kap, orta, b }; B.set(imza, kayit);
      if (B.size > 24) B.delete(B.keys().next().value);
    }
    const { y, kap, orta, b } = kayit;
    this.parca = kap; this.yuk = y; this.merkez = orta; this.boyut = b; this.masa.add(kap);
    /* çerçeve: silah enine, küçük eşya boyuna sığdırılır */
    this.boy = Math.max(b.x * 1.0, b.y * 2.05, 0.10); if (anlik || !ayni) { this._boyG = this.boy * (anlik ? 1 : 1.12); }
    if (!ayni) { this.hAci = 0; this.hEgim = 0; this.hUzak = 1; this.hOdak.set(0, 0, 0); if (!anlik) this.aci = -0.75; else this.aci = 0; this.serbest = dondur ? 0 : 0; }
    return y;
  }
  /* ---------------- açma kapama ---------------- */
  /** kay: ekrandaki yeri (−1..1), oran: enine kaplayacağı pay. */
  ac({ kay = [0, 0], oran = 0.5, izgara = 0, renk = 0x3b4540, sallan = 0.12, alan = null } = {}) {
    this.acik = true; this.hKay.set(kay[0], kay[1], 0); this.oranPay = oran; this.sallan = sallan; this.fonMal.uniforms.uIz.value = izgara; this.fonMal.uniforms.uRenk.value.setHex(renk);
    if (!this.motor.vitrin) this.kay.copy(this.hKay);
    this.sahne.environment = this.motor.silahSahnesi.environment; this.sahne.environmentIntensity = 1.35; this.motor.vitrin = this; this._bagla(alan);
  }
  kapat() { if (!this.acik) return; this.acik = false; if (this.motor.vitrin === this) this.motor.vitrin = null; this._coz?.(); this._coz = null; if (this.parca) { this.masa.remove(this.parca); this.parca = null; } this.imza = null; this.tur = null; }

  _bagla(alan) {
    this._coz?.(); this._coz = null; if (!alan) return;
    const bas = (e) => { if (e.button > 1) return; this._surukle = [e.clientX, e.clientY]; alan.classList.add('tutuldu'); }, git = (e) => { if (!this._surukle) return; this.hAci += (e.clientX - this._surukle[0]) * 0.0085; this.hEgim = kistir(this.hEgim + (e.clientY - this._surukle[1]) * 0.005, -0.9, 0.9); this._surukle = [e.clientX, e.clientY]; this.serbest = 5; }, bit = () => { this._surukle = null; alan.classList.remove('tutuldu'); };
    const teker = (e) => { if (e.target !== alan) return; this.hUzak = kistir(this.hUzak * (e.deltaY > 0 ? 1.1 : 0.9), 0.45, 1.35); this.serbest = 5; e.preventDefault(); };
    alan.addEventListener('mousedown', bas); window.addEventListener('mousemove', git); window.addEventListener('mouseup', bit); alan.addEventListener('wheel', teker, { passive: false });
    this._coz = () => { alan.removeEventListener('mousedown', bas); window.removeEventListener('mousemove', git); window.removeEventListener('mouseup', bit); alan.removeEventListener('wheel', teker); this._surukle = null; };
  }

  /** Bir noktaya yaklaş (model uzayı) ya da null: tamamı. */
  odakla(n, uzak = 0.55) { if (!n) { this.hOdak.set(0, 0, 0); this.hUzak = 1; return; } this.hOdak.set(n[0], n[1], n[2] ?? 0).sub(this.merkez).multiplyScalar(0.55); this.hUzak = uzak; }

  guncelle(dt) {
    this.zaman += dt; this.fonMal.uniforms.uZ.value = this.zaman; this.serbest = Math.max(0, this.serbest - dt);
    if (this.serbest <= 0 && !this._surukle) { const tur = Math.round(this.hAci / (Math.PI * 2)) * Math.PI * 2; this.hAci = yaklas(this.hAci, tur, 1.6, dt); this.hEgim = yaklas(this.hEgim, 0, 1.6, dt); }
    const s = Math.sin(this.zaman * 0.45) * this.sallan * (this.serbest > 0 ? 0 : 1);
    this.aci = yaklas(this.aci, this.hAci + s, 7, dt); this.egim = yaklas(this.egim, this.hEgim + Math.sin(this.zaman * 0.31) * this.sallan * 0.25, 7, dt);
    this.uzak = yaklas(this.uzak, this.hUzak, 6, dt); this._boyG = yaklas(this._boyG, this.boy, 5, dt); this.kay.lerp(this.hKay, 1 - Math.exp(-8 * dt)); this.odak.lerp(this.hOdak, 1 - Math.exp(-6 * dt));
    this._yerlestir();
  }
  _yerlestir(en = null, boy = null) {
    const k = this.kamera, W = en ?? this.motor.hedef.width, H = boy ?? this.motor.hedef.height; k.aspect = W / H; this.fonMal.uniforms.uOran.value = k.aspect;
    const yari = Math.tan(k.fov * Math.PI / 360), d = this._boyG * this.uzak / (2 * yari * k.aspect * (this.oranPay ?? 0.5)); k.position.set(0, 0, d); k.rotation.set(0, 0, 0);
    k.updateProjectionMatrix(); k.projectionMatrix.elements[8] = -this.kay.x; k.projectionMatrix.elements[9] = -this.kay.y; k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
    this.masa.rotation.set(this.egim, this.aci, 0, 'XYZ'); this.masa.position.copy(this.odak).negate().applyEuler(this.masa.rotation); this.masa.updateMatrixWorld(true); k.updateMatrixWorld(true);
  }

  /** Model uzayındaki noktanın ekrandaki yeri (CSS pikseli). */
  ekranda(n, cik = {}) {
    if (!this.parca) return null; const g = this.yuk.grup;
    this._v.set(n[0], n[1], n[2] ?? 0).applyMatrix4(g.matrixWorld).project(this.kamera);
    cik.x = (this._v.x * 0.5 + 0.5) * window.innerWidth; cik.y = (0.5 - this._v.y * 0.5) * window.innerHeight; return cik;
  }

  ciz(R) { R.render(this.sahne, this.kamera); }

  /* ---------------- kart fotoğrafı ---------------- */
  _imza(tur, takviyeler = [], { en = 420, boy = 190, odak = null, yakin = 1, aci = -0.22 } = {}) { return [tur, [...takviyeler].sort().join(','), en, boy, odak, yakin, aci].join('|'); }
  /** Saydam zeminli resim adresi verir (bir kez çekilir). */
  resim(tur, takviyeler = [], { en = 420, boy = 190, odak = null, yakin = 1, aci = -0.22, egim = 0.05 } = {}) {
    const imza = this._imza(tur, takviyeler, { en, boy, odak, yakin, aci }); if (RESIM.has(imza)) return RESIM.get(imza); if (HAZIR[imza]) return HAZIR[imza];
    const R = this.motor.render, y = Vitrin.model(tur, takviyeler), kap = new THREE.Group(); kap.add(y.grup); y.grup.updateMatrixWorld(true);
    const kutu = new THREE.Box3().setFromObject(y.grup), orta = kutu.getCenter(V()), b = kutu.getSize(V()); y.grup.position.sub(orta); y.grup.traverse((n) => { if (n.isMesh) n.frustumCulled = false; });
    const sak = { masa: this.masa.visible, fon: this.fon.visible, env: this.sahne.environment, oran: this.oranPay, boyG: this._boyG, uz: this.uzak, kay: this.kay.clone(), od: this.odak.clone(), a: this.aci, e: this.egim };
    this.masa.visible = false; this.fon.visible = false; this.sahne.environment = this.motor.silahSahnesi.environment; this.sahne.environmentIntensity = 1.35; this.sahne.add(kap);
    const k = this.kamera, yari = Math.tan(k.fov * Math.PI / 360), o = en / boy, kb = Math.max(b.x * Math.cos(aci) + b.z * 0.5, b.y * 1.12 * o) * yakin; k.aspect = o; k.position.set(0, 0, kb / (2 * yari * o * 0.94)); k.rotation.set(0, 0, 0); k.updateProjectionMatrix(); k.updateMatrixWorld(true);
    kap.rotation.set(egim, aci, 0); if (odak) { const n = V(odak[0], odak[1], 0).sub(orta).applyEuler(kap.rotation); kap.position.copy(n.negate()); } kap.updateMatrixWorld(true);
    const h = (this._rh ??= {}), an = en + 'x' + boy, hd = (h[an] ??= new THREE.WebGLRenderTarget(en, boy, { type: THREE.HalfFloatType, samples: 4 }));
    const es = R.getRenderTarget(), rk = R.getClearColor(new THREE.Color()), ra = R.getClearAlpha(); R.setRenderTarget(hd); R.setClearColor(0x000000, 0); R.clear(true, true, true); R.render(this.sahne, k);
    const ham = new Uint16Array(en * boy * 4); R.readRenderTargetPixels(hd, 0, 0, en, boy, ham); R.setRenderTarget(es); R.setClearColor(rk, ra);
    this.sahne.remove(kap); this.masa.visible = sak.masa; this.fon.visible = sak.fon; this.sahne.environment = sak.env; if (this.acik) this._yerlestir();
    const T = (this._ton ??= (() => { const t = new Uint8ClampedArray(65536); for (let i = 0; i < 65536; i++) { let x = THREE.DataUtils.fromHalfFloat(i); if (!(x > 0)) { t[i] = 0; continue; } x *= 0.92; x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); t[i] = 255 * Math.min(1, x) ** (1 / 2.2); } return t; })());
    const c = document.createElement('canvas'); c.width = en; c.height = boy; const g = c.getContext('2d'), im = g.createImageData(en, boy), d = im.data;
    for (let yy = 0; yy < boy; yy++) for (let x = 0; x < en; x++) { const q = ((boy - 1 - yy) * en + x) * 4, w = (yy * en + x) * 4, a = Math.min(1, THREE.DataUtils.fromHalfFloat(ham[q + 3])); if (a <= 0) continue; if (a >= 0.996) { d[w] = T[ham[q]]; d[w + 1] = T[ham[q + 1]]; d[w + 2] = T[ham[q + 2]]; } else for (let j = 0; j < 3; j++) d[w + j] = T[THREE.DataUtils.toHalfFloat(THREE.DataUtils.fromHalfFloat(ham[q + j]) / a)]; d[w + 3] = a * 255; }
    g.putImageData(im, 0, 0); const url = c.toDataURL('image/png'); RESIM.set(imza, url); return url;
  }

  /** Göstergelerdeki silah simgesi: modelin kendi gölgesi, açık renk. */
  siluet(tur, takviyeler = []) {
    const an = 's|' + tur + '|' + [...takviyeler].sort().join(','); if (RESIM.has(an)) return RESIM.get(an);
    const enine = /^(cay|kahve|sargi|sigara|el)$/.test(tur), en = enine ? 120 : 240, src = this.resim(tur, takviyeler, { en, boy: 88, aci: enine ? -0.35 : 0, egim: enine ? 0.12 : 0 }), img = new Image(), c = document.createElement('canvas'); c.width = en; c.height = 88;
    img.onload = () => { const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const im = g.getImageData(0, 0, en, 88), d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const L = Math.min(1, (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255 * 1.6), t = 150 + L * 92; d[i] = t; d[i + 1] = t + 3; d[i + 2] = t - 5; } g.putImageData(im, 0, 0); };
    img.src = src; RESIM.set(an, c); return c;
  }
  siluetKoy(kap, tur, takviyeler = []) { const s = this.siluet(tur, takviyeler), c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const g = c.getContext('2d'); g.drawImage(s, 0, 0); setTimeout(() => { g.clearRect(0, 0, c.width, c.height); g.drawImage(s, 0, 0); }, 120); kap.replaceChildren(c); }

  /** Resmi sıraya koyar: her karede en çok bir fotoğraf çekilir. */
  resimIste(img, ...ist) { if (RESIM.has(this._imza(...ist)) || HAZIR[this._imza(...ist)]) { img.src = this.resim(...ist); img.classList.add('hazir'); return; } (this._sira ??= []).push([img, ist]); if (!this._bekliyor) { this._bekliyor = true; const is = () => { let s = this._sira.shift(); /* hazır resimler beklemez */ while (s && HAZIR[this._imza(...s[1])]) { s[0].src = this.resim(...s[1]); s[0].classList.add('hazir'); s = this._sira.shift(); } if (s && s[0].isConnected) { try { s[0].src = this.resim(...s[1]); s[0].classList.add('hazir'); } catch (e) { console.warn('[vitrin]', e); } } if (this._sira.length) setTimeout(() => requestAnimationFrame(is), 60); else this._bekliyor = false; }; setTimeout(() => requestAnimationFrame(is), 90); } }
}

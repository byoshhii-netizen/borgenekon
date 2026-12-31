/* ============================================================
   PatlayiciModel.js — el bombası, molotof, dinamit, C4 (görünüm)

   Sağ el bir kabza gibi kavrar: parça +Y boyunca dik durur,
   merkezi orijindedir. Oyun eşyasıdır; içi, bağlantısı, yapımı
   gösterilmez.
   ============================================================ */
import * as THREE from 'three';
import { pahliKutu } from './Shapes.js';
import { tufekMalzemeleri } from './TufekUstasi.js';
import { elYonu } from './El.js';
import { elBombaGovde } from './ElBombaModel.js';
import { mayinGovde } from './MayinModel.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
let M = null;
const mal = () => M ??= (() => { const m = (r, p, e = 0, x = {}) => new THREE.MeshStandardMaterial({ color: r, roughness: p, metalness: e, ...x }), yz = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4; return d; };
  return { cam: m(0x2f6b3a, 0.08, 0.1, { transparent: true, opacity: 0.62, depthWrite: false }), sivi: m(0xb8862a, 0.2, 0, { emissive: 0x2a1a04 }), bez: m(0xcfc6b0, 0.95, 0, { side: THREE.DoubleSide }), is: m(0x2a2622, 0.95), kirmizi: m(0xa8281c, 0.72), kagit: m(0xd8c39a, 0.86), bant: m(0x1c1d1e, 0.5), fitil: m(0x8a7d5c, 0.9), hamur: m(0xb9b48c, 0.82), kilif: m(0x4a5238, 0.72), siyah: m(0x15171a, 0.5, 0.2), lamba: new THREE.MeshBasicMaterial({ color: 0xff3a22 }),
    etiket: m(0xffffff, 0.8, 0, { map: yz(256, 128, (c, w, h) => { c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1f1a'; c.fillRect(0, 0, w, 16); c.fillRect(0, h - 16, w, 16); c.font = '800 38px "Arial Narrow",Arial'; c.textAlign = 'center'; c.fillText('KÖZLÜPINAR', w / 2, 62); c.font = '600 24px "Arial Narrow",Arial'; c.fillText('GAZOZU', w / 2, 94); }) }),
    yazi: m(0xffffff, 0.8, 0, { map: yz(256, 128, (c, w, h) => { c.fillStyle = '#4a5238'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9e2bd'; c.font = '800 54px "Arial Narrow",Arial'; c.fillText('C4', 18, 62); c.font = '600 20px "Arial Narrow",Arial'; c.fillText('PATLAYICI', 18, 92); c.fillStyle = '#e8b52c'; c.fillRect(0, 110, w, 18); }) }),
    zeytin: m(0x48522f, 0.62, 0.15), zeytinK: m(0x39412a, 0.7, 0.12), celik: m(0xa9ada8, 0.34, 0.85), celikK: m(0x6d716c, 0.42, 0.8), sari: m(0xd8a62a, 0.6),
    alev: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uZ: { value: 0 } }, vertexShader: 'varying vec2 v; uniform float uZ; void main(){ v = uv; vec3 p = position; p.x += sin(uZ * 11.0 + p.y * 60.0) * 0.006 * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'varying vec2 v; uniform float uZ; void main(){ vec2 p = vec2((v.x - 0.5) * 2.0, v.y); float g = 0.62 * (1.0 - p.y) * (0.55 + 0.45 * smoothstep(0.0, 0.25, p.y)) + 0.05 * sin(uZ * 17.0 + p.y * 14.0) * p.y; float a = smoothstep(g, g * 0.25, abs(p.x)) * (1.0 - p.y); vec3 c = mix(vec3(1.0, 0.35, 0.06), vec3(1.0, 0.86, 0.45), a); gl_FragColor = vec4(c * a * 1.7, a); }' }) };
})();
const lathe = (p, m, s = 24) => new THREE.Mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), s), m);
const alevKur = (g, y, o = 1) => { const a = new THREE.Group(); for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.052 * o, 0.105 * o).translate(0, 0.050 * o, 0), mal().alev); q.rotation.y = i * PI / 3; a.add(q); } a.position.y = y; a.visible = false; g.add(a); return a; };

/** Eldeki ve atılan ortak gövde. @returns {{g, alev, lamba}} */
export function patlayiciGovde(tur) {
  if (tur.startsWith('mayin')) { const m = mayinGovde(tur); m.toprak.visible = false; m.g.rotation.set(0.10, 0.25, 1.12); m.g.position.set(0.03, -0.075, -0.07); m.g.scale.setScalar(0.74); const g = new THREE.Group(); g.add(m.g); return { g }; }
  const T = mal(), g = new THREE.Group(), c = { g };
  if (tur === 'elbombasi') {
    const q = elBombaGovde(); g.add(q.g); c.mandal = q.mandal; c.pim = q.pim;
  } else if (tur === 'molotof') {
    g.add(lathe([[0.001, -0.088], [0.028, -0.088], [0.031, -0.083], [0.031, 0.028], [0.029, 0.046], [0.016, 0.075], [0.0125, 0.092], [0.0125, 0.122], [0.0145, 0.124], [0.0145, 0.131], [0.0115, 0.132]], T.cam)); g.add(lathe([[0.001, -0.084], [0.0275, -0.084], [0.0285, -0.080], [0.0285, 0.012], [0.001, 0.013]], T.sivi)); const e = new THREE.Mesh(new THREE.CylinderGeometry(0.0315, 0.0315, 0.050, 24, 1, true, -1.3, 2.6), T.etiket); e.position.y = -0.028; e.rotation.y = -PI / 2; g.add(e);
    /* ağza tıkılmış bez */ g.add(lathe([[0.001, 0.112], [0.011, 0.116], [0.0135, 0.132], [0.016, 0.139], [0.010, 0.146], [0.001, 0.148]], T.bez, 12)); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 0.046, 2, 5), T.bez), P = b.geometry.attributes.position; for (let k = 0; k < P.count; k++) { const t = (0.023 - P.getY(k)) / 0.046; P.setZ(k, 0.012 + Math.sin(t * 2.2) * 0.010 - t * 0.004); P.setX(k, P.getX(k) * (1 - t * 0.3) + Math.sin(t * 5 + i) * 0.003); } b.geometry.computeVertexNormals(); b.position.y = 0.118; b.rotation.y = i * 2.1 + 0.4; g.add(b); } g.add(lathe([[0.001, 0.142], [0.0085, 0.146], [0.007, 0.156], [0.001, 0.159]], T.is, 10)); c.alev = alevKur(g, 0.146, 1);
  } else if (tur === 'dinamit') {
    for (const [x, z] of [[0.0155, 0.009], [-0.0155, 0.009], [0, -0.0178]]) { const s = lathe([[0.001, -0.098], [0.0135, -0.098], [0.0150, -0.095], [0.0150, 0.094], [0.0135, 0.097], [0.004, 0.097], [0.001, 0.095]], T.kirmizi, 20); s.position.set(x, 0, z); g.add(s); for (const y of [-0.090, 0.084]) { const b = lathe([[0.0152, y], [0.0155, y + 0.001], [0.0155, y + 0.006], [0.0152, y + 0.007]], T.kagit, 20); b.position.set(x, 0, z); g.add(b); } }
    for (const y of [-0.060, 0.050]) { const p = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * PI * 2; p.push(V(Math.cos(a) * 0.0305, y + i * 0.0002, Math.sin(a) * 0.0290 - 0.001)); } const e = new THREE.CatmullRomCurve3(p, true); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.TubeGeometry(e, 30, 0.0022, 6, true), T.bant); m.position.y = k * 0.0036; g.add(m); } }
    const f = new THREE.CatmullRomCurve3([V(0, 0.092, 0), V(0.004, 0.112, 0.002), V(-0.006, 0.130, -0.004), V(0.006, 0.150, 0.004)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(f, 20, 0.0022, 6), T.fitil)); c.alev = alevKur(g, 0.148, 0.38); c.alev.position.x = 0.006;
  } else {
    /* sıkıştırılmış kalıp: kılıf, bant, kumanda alıcısı */ const k = (a, b, d, m, x, y, z, p = 0.002) => { const q = pahliKutu(a, b, d, m, x, y, z, p); g.add(q); return q; }; k(0.052, 0.172, 0.070, T.kilif, 0, 0, 0, 0.006); k(0.046, 0.180, 0.062, T.hamur, 0, 0, 0, 0.005); for (const y of [-0.052, 0.052]) k(0.0545, 0.016, 0.0725, T.bant, 0, y, 0, 0.004); const e = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.036), T.yazi); e.rotation.set(0, -PI / 2, 0); e.position.set(-0.0268, 0, 0); e.rotation.z = PI / 2; g.add(e);
    k(0.018, 0.070, 0.044, T.siyah, 0.034, 0.004, 0, 0.004); k(0.002, 0.016, 0.026, T.kagit, 0.0438, 0.020, 0, 0.0005); const l = c.lamba = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 10, 8), T.lamba); l.position.set(0.0440, -0.012, 0.012); g.add(l); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0016, 0.075, 6), T.siyah).translateX(0.036).translateY(0.074).translateZ(-0.014)); for (const [r, z] of [[T.kirmizi, 0.008], [T.siyah, -0.004]]) { const f = new THREE.CatmullRomCurve3([V(0.040, 0.036, z), V(0.050, 0.060, z * 1.8), V(0.034, 0.078, z * 2.4), V(0.012, 0.070, z * 1.5)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(f, 18, 0.0014, 6), r)); }
  }
  g.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.raycast = () => {}; } }); return c;
}
export const alevSaati = (z) => { if (M) M.alev.uniforms.uZ.value = z; };

/** El bombasında sol elin bekleme ve halka yeri (model uzayı). */
export const SOL_UZAK = V(-0.10, -0.26, -0.22), SOL_HALKA = V(-0.024, 0.096, -0.092);
/** Birinci şahıs modeli. */
export function patlayiciYap(tur) {
  const kok = new THREE.Group(), T = mal(), c = patlayiciGovde(tur); kok.name = tur; kok.add(c.g); c.g.position.set(tur === 'mayin' ? -0.010 : 0, tur === 'mayin' ? 0.150 : tur === 'mayinp' ? 0.052 : tur === 'c4' ? 0.010 : tur === 'elbombasi' ? 0.000 : 0.024, tur === 'mayin' ? -0.045 : tur === 'mayinp' ? -0.02 : 0); const h = { govde: c.g, alev: c.alev, pim: c.pim, mandal: c.mandal };
  const el = (r) => ({ aci: elYonu([0.955, -0.27, -0.10], [0.06, 0.16, 1]), konum: V(-0.012 - (r - 0.017) * 0.3, -0.008, 0.013 + r), parmakBukumu: [[0.42, 0.90, 0.50, 0.05], [0.62, 0.98, 0.52], [0.66, 1.0, 0.52], [0.70, 1.0, 0.52]], basparmakBukumu: [0.16, -0.12, 0.28, 0.24] });
  const tut = { sag: el(tur === 'c4' ? 0.036 : 0.032), sol: null };
  if (tur === 'elbombasi') tut.sag.parmakBukumu = [[0.62, 1.04, 0.62, 0.05], [0.80, 1.12, 0.64], [0.86, 1.14, 0.64], [0.92, 1.14, 0.64]];
  if (tur === 'elbombasi') { /* sol el ekranın altında bekler, pimi çekmeye gelir */ tut.sol = { aci: elYonu([0.30, -0.18, 0.94], [0.30, 0.90, 0.10]), konum: SOL_UZAK.clone(), parmakBukumu: [[0.74, 1.10, 0.62, 0.02], [1.18, 1.46, 0.90], [1.24, 1.50, 0.92], [1.28, 1.50, 0.92]], basparmakBukumu: [0.30, 0.10, 0.42, 0.40] }; }
  if (tur === 'c4') { /* sol elde kumanda */ const k = h.kumanda = new THREE.Group(); k.add(pahliKutu(0.030, 0.100, 0.034, T.siyah, 0, 0, 0, 0.006)); k.add(pahliKutu(0.024, 0.016, 0.020, T.kirmizi, 0.002, 0.056, 0, 0.004)); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0020, 0.10, 6), T.siyah); a.position.set(-0.008, 0.098, 0.010); k.add(a); const l = h.kLamba = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 8, 6), T.lamba); l.position.set(0.016, 0.030, 0); k.add(l); k.position.set(0.030, 0.006, -0.235); k.rotation.set(0.15, 0, 0); kok.add(k); tut.sol = { aci: elYonu([0.955, -0.27, 0.10], [0.06, 0.16, -1]), konum: V(0.018, -0.022, -0.235 - 0.031), parmakBukumu: [[0.62, 1.10, 0.62, 0.05], [0.80, 1.16, 0.62], [0.84, 1.16, 0.62], [0.88, 1.16, 0.62]], basparmakBukumu: [0.10, -0.20, 0.30, 0.24] }; }
  const n = new THREE.Object3D(); n.position.set(0.05, 0, 0); kok.add(n); kok.traverse((q) => { if (q.isMesh) q.frustumCulled = false; }); return { grup: kok, namluNoktasi: n, kovanNoktasi: null, patlayici: tur, hareketli: h, elTutuslari: tut, nisanYuksekligi: 0 };
}

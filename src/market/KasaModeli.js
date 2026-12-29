/* ============================================================
   KasaModeli.js — AÇILAN BIÇAK KASASI

   Çelik çerçeveli taşıma kasası: renkli sac panolar, köşe
   takozları, iki mandal, taşıma kulpu. Kapak menteşeden açılır
   (kapak.rotation.x), içinde köpük yatak ve ışık vardır.
   ============================================================ */
import * as THREE from 'three';
import { pahliKutu, torna } from '../weapons/Shapes.js';
import { tufekMalzemeleri } from '../weapons/TufekUstasi.js';
import { silahYuzeyi } from '../core/Yuzey.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), SAC = new Map(), ISIK = new Map();
const sac = (r) => { let m = SAC.get(r); if (!m) SAC.set(r, m = silahYuzeyi(new THREE.MeshStandardMaterial({ color: new THREE.Color(r), roughness: 0.52, metalness: 0.35 }), { tane: 0.10, asinma: 0.40 })); return m; };
const isik = (r) => { let m = ISIK.get(r); if (!m) ISIK.set(r, m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r).lerp(new THREE.Color(1, 1, 1), 0.35).multiplyScalar(1.6) })); return m; };
let ETIKET = new Map();
function etiket(ad, renk) { const an = ad + renk; let m = ETIKET.get(an); if (m) return m; const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#e9e4d4'; g.fillRect(0, 0, 512, 160); g.fillStyle = renk; g.fillRect(0, 0, 512, 26); g.fillStyle = '#1a1c18'; let f = 84; do { g.font = `700 ${f}px "Saira Condensed","Arial Narrow",Arial`; f -= 4; } while (g.measureText(ad.toLocaleUpperCase('tr-TR')).width > 470); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ad.toLocaleUpperCase('tr-TR'), 256, 96); g.globalAlpha = 0.16; g.fillStyle = '#5a4a30'; for (let i = 0; i < 60; i++) g.fillRect((i * 97) % 512, (i * 53) % 160, 3 + i % 13, 1 + i % 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ETIKET.set(an, m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); return m; }

export function kasaKur(ad, renk) {
  const T = tufekMalzemeleri(), g = new THREE.Group(), kapak = new THREE.Group(), S = sac(renk), C = T.koyu, P = T.celik, e = (m) => g.add(m), k = (m) => kapak.add(m), W = 0.36, D = 0.20, H = 0.115;
  /* gövde: çerçeve, panolar, kaburgalar */ e(pahliKutu(W, 0.012, D, C, 0, -0.092, 0, 0.004)); for (const z of [-1, 1]) { e(pahliKutu(W, H, 0.007, S, 0, -0.030, z * (D / 2 - 0.005), 0.002)); for (const x of [-0.118, 0, 0.118]) e(pahliKutu(0.016, H - 0.020, 0.006, C, x, -0.030, z * (D / 2), 0.002)); e(pahliKutu(W + 0.004, 0.013, 0.012, C, 0, 0.026, z * (D / 2 - 0.002), 0.003)); e(pahliKutu(W + 0.004, 0.013, 0.012, C, 0, -0.084, z * (D / 2 - 0.002), 0.003)); }
  for (const x of [-1, 1]) { e(pahliKutu(0.007, H, D - 0.008, S, x * (W / 2 - 0.004), -0.030, 0, 0.002)); e(pahliKutu(0.012, 0.013, D, C, x * (W / 2 - 0.002), 0.026, 0, 0.003)); for (const z of [-1, 1]) { e(pahliKutu(0.022, H + 0.012, 0.022, C, x * (W / 2 - 0.006), -0.031, z * (D / 2 - 0.006), 0.005)); for (const y of [-0.086, 0.020]) { const v = torna([[0, 0.0048], [0.002, 0.0040], [0.0026, 0.0001]], P, 0, 0, 0, 12); v.rotation.y = z > 0 ? -Math.PI / 2 : Math.PI / 2; v.position.set(x * (W / 2 - 0.006), y, z * (D / 2 + 0.005)); e(v); } } /* yan kulp */ const h = new THREE.CatmullRomCurve3([V(x * (W / 2 + 0.002), -0.018, -0.034), V(x * (W / 2 + 0.016), -0.024, -0.026), V(x * (W / 2 + 0.016), -0.024, 0.026), V(x * (W / 2 + 0.002), -0.018, 0.034)]); e(new THREE.Mesh(new THREE.TubeGeometry(h, 20, 0.0042, 8), P)); }
  /* içi: köpük yatak, bıçak yuvası, ışık */ e(pahliKutu(W - 0.022, 0.016, D - 0.022, T.kaucuk, 0, 0.010, 0, 0.004)); const L = pahliKutu(0.25, 0.004, 0.050, isik(renk), 0, 0.0186, 0, 0.002); L.name = 'isik'; e(L);
  /* etiket */ const et = new THREE.Mesh(new THREE.PlaneGeometry(0.094, 0.030), etiket(ad, renk)); et.position.set(-0.059, -0.030, D / 2 + 0.0002); e(et); { const v = pahliKutu(0.094, 0.030, 0.002, C, 0.059, -0.030, D / 2 - 0.0010, 0.001); e(v); for (let i = 0; i < 5; i++) e(pahliKutu(0.0055, 0.024, 0.003, S, 0.027 + i * 0.016, -0.030, D / 2 + 0.0006, 0.001)); }
  /* kapak: menteşe arkada */ kapak.position.set(0, 0.033, -D / 2 + 0.004); const z0 = D / 2 - 0.004; k(pahliKutu(W + 0.002, 0.010, D, C, 0, 0.004, z0, 0.004)); k(pahliKutu(W - 0.010, 0.030, D - 0.010, S, 0, 0.020, z0, 0.008)); for (const x of [-0.118, 0.118]) k(pahliKutu(0.018, 0.035, D + 0.002, C, x, 0.0205, z0, 0.004)); for (const x of [-1, 1]) for (const z of [-1, 1]) k(pahliKutu(0.030, 0.032, 0.030, C, x * (W / 2 - 0.010), 0.018, z0 + z * (D / 2 - 0.011), 0.006));
  /* kabartma bıçak */ { const b = new THREE.Shape(); b.moveTo(-0.060, 0.007); b.lineTo(-0.012, 0.007); b.lineTo(-0.012, 0.013); b.lineTo(-0.006, 0.013); b.lineTo(-0.006, 0.0085); b.lineTo(0.045, 0.0085); b.quadraticCurveTo(0.062, 0.004, 0.070, -0.006); b.lineTo(-0.006, -0.0075); b.lineTo(-0.006, -0.013); b.lineTo(-0.012, -0.013); b.lineTo(-0.012, -0.007); b.lineTo(-0.060, -0.007); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(b, { depth: 0.003, bevelEnabled: true, bevelSize: 0.0010, bevelThickness: 0.0010, bevelSegments: 2 }), P); m.rotation.x = -Math.PI / 2; m.position.set(-0.004, 0.0350, z0); k(m); }
  for (const x of [-0.070, 0.070]) { k(pahliKutu(0.028, 0.030, 0.008, P, x, 0.004, D - 0.001, 0.003)); k(pahliKutu(0.016, 0.008, 0.008, C, x, -0.006, D + 0.003, 0.002)); e(pahliKutu(0.030, 0.016, 0.009, C, x, 0.016, D / 2 + 0.004, 0.003)); } { const h = new THREE.CatmullRomCurve3([V(-0.046, 0.034, z0), V(-0.040, 0.052, z0), V(0, 0.056, z0), V(0.040, 0.052, z0), V(0.046, 0.034, z0)]); k(new THREE.Mesh(new THREE.TubeGeometry(h, 26, 0.0052, 10), T.kaucuk)); } k(pahliKutu(W - 0.016, 0.006, D - 0.016, T.kaucuk, 0, -0.002, z0, 0.002));
  g.add(kapak); return { grup: g, kapak, isik: L };
}

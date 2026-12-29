/* ============================================================
   MayinModel.js — iki mayının görünüşü

   Tanksavar: tırtıklı basınç plakası, ortada kadran, yanda sap.
   Piyade: avuç içi kadar, üstünde küçük kadran ve pim.
   Taban y = 0; kadran ayrı döner. İçi gösterilmez, oyun aletidir.
   ============================================================ */
import * as THREE from 'three';
import { pahliKutu } from './Shapes.js';

const PI = Math.PI; let M = null;
function mal() {
  if (M) return M; const m = (color, roughness, metalness = 0, x = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...x }), c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.fillStyle = '#7d2a1c'; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.fill();
  /* kadran yüzü: emniyetten kuruluya yeşil sarı kırmızı */ for (let i = 0; i < 54; i++) { const a = -PI / 2 + i / 54 * PI * 1.5; g.strokeStyle = i < 14 ? '#8fc46a' : i < 36 ? '#e6c04a' : '#ff5a3c'; g.lineWidth = i % 9 ? 3 : 7; g.beginPath(); g.moveTo(Math.cos(a) * 118, Math.sin(a) * 118); g.lineTo(Math.cos(a) * (i % 9 ? 104 : 92), Math.sin(a) * (i % 9 ? 104 : 92)); g.stroke(); } g.fillStyle = '#efe6cf'; g.font = '800 30px "Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('E', 0, -70); g.fillText('K', -72, 0); const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4;
  const t = document.createElement('canvas'); t.width = t.height = 128; const h = t.getContext('2d'); for (let i = 0; i < 900; i++) { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 62; h.fillStyle = ['rgba(92,70,46,.8)', 'rgba(118,92,60,.75)', 'rgba(74,58,38,.8)', 'rgba(104,104,58,.6)'][i % 4]; h.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2 + Math.random() * 5, 2 + Math.random() * 5); } const td = new THREE.CanvasTexture(t); td.colorSpace = THREE.SRGBColorSpace;
  return (M = { govde: m(0x4b5334, 0.66, 0.12), plaka: m(0x58613d, 0.6, 0.1), koyu: m(0x272b20, 0.7, 0.2), kadran: m(0xffffff, 0.45, 0.2, { map: d }), kol: m(0x1b1c1b, 0.4, 0.5), pim: m(0xb9b4a4, 0.3, 0.9), sari: m(0xd8b23a, 0.6), toprak: m(0xffffff, 1, 0, { map: td, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) });
}
const lathe = (p, mt, s = 40) => new THREE.Mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), s), mt);
/** @returns {{g, kadran, pim, toprak}} */
export function mayinGovde(tur) {
  const T = mal(), g = new THREE.Group(), k = tur === 'mayin' ? 1 : 0, kadran = new THREE.Group(); g.name = tur;
  if (k) {
    g.add(lathe([[0.001, 0], [0.150, 0], [0.163, 0.010], [0.165, 0.030], [0.160, 0.052], [0.152, 0.066], [0.146, 0.070]], T.govde, 56)); g.add(lathe([[0.146, 0.066], [0.148, 0.074], [0.140, 0.082], [0.112, 0.087], [0.104, 0.080], [0.060, 0.081], [0.052, 0.090], [0.001, 0.090]], T.plaka, 56));
    for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, q = pahliKutu(0.030, 0.007, 0.012, T.plaka, Math.cos(a) * 0.126, 0.0865, Math.sin(a) * 0.126, 0.002); q.rotation.y = -a; g.add(q); const w = pahliKutu(0.006, 0.030, 0.020, T.govde, Math.cos(a) * 0.1635, 0.032, Math.sin(a) * 0.1635, 0.002); w.rotation.y = -a; g.add(w); }
    /* taşıma sapı, uyarı şeridi */ const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.055, 0.03, 0.160], [-0.050, 0.034, 0.196], [0, 0.036, 0.206], [0.050, 0.034, 0.196], [0.055, 0.03, 0.160]].map((p) => new THREE.Vector3(...p))), 24, 0.0065, 8), T.koyu); g.add(s); for (const a of [0.5, 2.6, 4.7]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1656, 0.1656, 0.012, 14, 1, true, a, 0.42), T.sari); b.position.y = 0.030; g.add(b); }
    kadran.position.y = 0.090; kadran.add(lathe([[0.001, 0], [0.044, 0], [0.046, 0.004], [0.044, 0.010], [0.001, 0.010]], T.koyu, 36)); const y = new THREE.Mesh(new THREE.CircleGeometry(0.041, 40).rotateX(-PI / 2), T.kadran); y.position.y = 0.0106; kadran.add(y); kadran.add(pahliKutu(0.064, 0.016, 0.011, T.kol, 0, 0.018, 0, 0.004)); kadran.add(pahliKutu(0.010, 0.004, 0.008, T.sari, 0.026, 0.0275, 0, 0.001));
  } else {
    g.add(lathe([[0.001, 0], [0.052, 0], [0.057, 0.005], [0.058, 0.022], [0.054, 0.032], [0.050, 0.034]], T.govde, 40)); g.add(lathe([[0.050, 0.032], [0.050, 0.038], [0.044, 0.043], [0.030, 0.045], [0.001, 0.045]], T.plaka, 40)); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, q = pahliKutu(0.012, 0.004, 0.005, T.plaka, Math.cos(a) * 0.038, 0.0452, Math.sin(a) * 0.038, 0.001); q.rotation.y = -a; g.add(q); }
    kadran.position.y = 0.045; kadran.add(lathe([[0.001, 0], [0.022, 0], [0.023, 0.003], [0.022, 0.007], [0.001, 0.007]], T.koyu, 30)); const y = new THREE.Mesh(new THREE.CircleGeometry(0.020, 30).rotateX(-PI / 2), T.kadran); y.position.y = 0.0074; kadran.add(y); kadran.add(pahliKutu(0.034, 0.010, 0.007, T.kol, 0, 0.012, 0, 0.003));
  }
  g.add(kadran); const pim = new THREE.Group(), R = k ? 0.012 : 0.008; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.05, 8).rotateZ(PI / 2), T.pim); pim.add(p); const h = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0014, 6, 22), T.pim); h.position.x = 0.025 + R; pim.add(h); pim.position.set(k ? 0.052 : 0.030, k ? 0.094 : 0.049, 0); g.add(pim);
  const toprak = new THREE.Mesh(new THREE.CircleGeometry(k ? 0.27 : 0.12, 30).rotateX(-PI / 2), T.toprak); toprak.position.y = k ? 0.1125 : 0.0665; toprak.visible = false; toprak.renderOrder = 2; g.add(toprak);
  g.traverse((n) => { if (n.isMesh) { n.castShadow = k === 1 && n !== toprak; n.receiveShadow = true; n.raycast = () => {}; n.userData.birlestirme = false; } }); return { g, kadran, pim, toprak };
}

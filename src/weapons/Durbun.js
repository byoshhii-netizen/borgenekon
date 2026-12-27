/* ============================================================
   Durbun.js — DÜRBÜN MODELİ

   Eksen +X (namlu yönü). Gövde tek parça torna kesittir: göz
   lastiği, oküler çanı, tırtıklı büyütme halkası, 30 mm boru,
   tambur yatağı, objektif çanı, güneşlik. İçi GERÇEKTEN boştur;
   küçük büyütmede (AUG, 2x) içinden bakılır. Eskiden çanların
   ağzı kapalı silindirdi: nişan alınca kapkara bir disk çıkıyordu.
   Yüksek büyütmenin görüntüsü ui/Durbun.js'tedir.
   ============================================================ */
import * as THREE from 'three';
import { silahYuzeyi } from '../core/Yuzey.js';

const PI = Math.PI, S = 56; let M = null;
function mal() {
  if (M) return M; const m = (color, roughness, metalness, ek = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...ek });
  M = { govde: silahYuzeyi(m(0x1b1e21, 0.46, 0.6), { tane: 0.12, asinma: 0.16 }), koyu: silahYuzeyi(m(0x101214, 0.6, 0.35), { tane: 0.16, asinma: 0.1 }), celik: silahYuzeyi(m(0x4a5056, 0.34, 0.86), { tane: 0.06, asinma: 0.22 }), lastik: m(0x0c0d0e, 0.96, 0, { side: THREE.DoubleSide }), ic: new THREE.MeshBasicMaterial({ color: 0x040506, side: THREE.BackSide }), yazi: m(0xd9d6cb, 0.7, 0), kirmizi: m(0xa3271c, 0.5, 0.1),
    on: new THREE.MeshPhysicalMaterial({ color: 0x0b1020, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [240, 420], specularIntensity: 1, specularColor: new THREE.Color(0x9a7bff), envMapIntensity: 1.9 }), arka: new THREE.MeshPhysicalMaterial({ color: 0x0a0f12, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, iridescence: 0.8, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 320], envMapIntensity: 1.4 }) };
  return M;
}
const ARTI = {};
/** İçinden bakılan (1-2x) dürbünün işareti. */
function arti(tip) {
  if (ARTI[tip]) return ARTI[tip]; const b = 512, c = document.createElement('canvas'); c.width = c.height = b; const g = c.getContext('2d'), m = b / 2, d = g.createRadialGradient(m, m, b * 0.36, m, m, b * 0.5); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(0.7, 'rgba(0,0,0,.18)'); d.addColorStop(1, 'rgba(0,0,0,.95)'); g.fillStyle = d; g.beginPath(); g.arc(m, m, m, 0, 7); g.fill();
  if (tip === 'halka') { g.strokeStyle = 'rgba(10,12,10,.96)'; g.lineWidth = 9; g.beginPath(); g.arc(m, m, 54, 0, 7); g.stroke(); g.lineWidth = 3; for (const a of [0, PI / 2, PI, PI * 1.5]) { g.beginPath(); g.moveTo(m + Math.cos(a) * 96, m + Math.sin(a) * 96); g.lineTo(m + Math.cos(a) * 214, m + Math.sin(a) * 214); g.stroke(); } g.fillStyle = 'rgba(210,40,22,1)'; g.beginPath(); g.arc(m, m, 5, 0, 7); g.fill(); }
  else { g.strokeStyle = 'rgba(10,12,10,.95)'; g.lineWidth = 3; for (const [x0, y0, x1, y1] of [[40, m, m - 44, m], [m + 44, m, b - 40, m], [m, m + 60, m, b - 40]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } for (let i = 1; i < 5; i++) { const w = 34 - i * 5; g.beginPath(); g.moveTo(m - w, m + 36 + i * 26); g.lineTo(m + w, m + 36 + i * 26); g.stroke(); } g.strokeStyle = 'rgba(226,44,24,1)'; g.lineWidth = 7; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(m - 24, m + 26); g.lineTo(m, m); g.lineTo(m + 24, m + 26); g.stroke(); }
  const t = ARTI[tip] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function durbunYap({ x = 0, y = 0.112, boy = 0.17, r = 0.019, buyutme = 4, kaideYuksek = 0.018, artiGoster = true } = {}) {
  const m = mal(), g = new THREE.Group(), lensler = [], acik = buyutme < 2.2, rO = r * (acik ? 1.12 : 1.52), rK = r * (acik ? 1.14 : 1.34), on = x + boy / 2, ar = x - boy / 2, d = 0.0022;
  const torna = (P, ml, n = S) => { const q = new THREE.Mesh(new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(b, a)), n), ml); q.rotation.z = -PI / 2; q.position.set(0, y, 0); g.add(q); return q; }, kutu = (gx, gy, gz, ml, px, py, pz, rx = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(gx, gy, gz), ml); q.position.set(px, py, pz); q.rotation.x = rx; g.add(q); return q; };
  const canK = acik ? 0.012 : 0.046, canO = acik ? 0.014 : 0.058, son = on + canO + (acik ? 0.006 : 0.026), bas = ar - canK;
  /* dış gövde: tek torna, keskin yivler ayrı düğüm */
  torna([[bas, rK], [bas + 0.004, rK * 1.03], [bas + canK * 0.62, rK * 1.03], [bas + canK * 0.66, rK * 0.99], [bas + canK * 0.7, rK * 1.02], [ar - 0.004, r * 1.16], [ar, r * 1.02], [ar + 0.026, r * 1.02], [ar + 0.028, r]], m.govde);
  torna([[ar + 0.028, r], [on - 0.012, r], [on, r * 1.02], [on + canO * 0.34, r + (rO - r) * 0.42], [on + canO * 0.72, rO * 0.985], [on + canO * 0.76, rO], [son - 0.012, rO], [son - 0.011, rO * 1.035], [son - 0.001, rO * 1.035], [son, rO * 1.01], [son, rO - d]], m.govde);
  /* göz lastiği: körüklü */ const L = []; for (let i = 0; i <= 9; i++) L.push([bas + 0.003 - i * 0.0026, rK * (0.99 + i * 0.013) + (i % 2 ? 0.0011 : 0)]); L.push([bas - 0.0225, rK * 1.12]); L.push([bas - 0.0215, rK * 1.06]); torna(acik ? [[bas + 0.002, rK], [bas - 0.007, rK * 1.05], [bas - 0.0075, rK * 1.0]] : L, m.lastik);
  /* iç: mat siyah, basamaklı perdeler */ torna([[bas - 0.002, rK - d * 1.3], [bas + canK * 0.8, rK * 0.88], [ar + 0.004, r - d * 0.6], [on - 0.004, r - d * 0.6], [on + canO * 0.75, rO - d * 1.4], [son, rO - d]], m.ic, 40);
  /* büyütme halkası */ if (!acik) { torna([[ar + 0.006, r * 1.04], [ar + 0.007, r * 1.2], [ar + 0.022, r * 1.2], [ar + 0.023, r * 1.04]], m.koyu); for (let i = 0; i < 32; i++) { const a = i / 32 * PI * 2; kutu(0.0125, 0.0011, 0.0016, m.koyu, ar + 0.0145, y + Math.cos(a) * r * 1.21, Math.sin(a) * r * 1.21, a); } kutu(0.010, 0.007, 0.0045, m.celik, ar + 0.0145, y + r * 1.32, 0); for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; kutu(0.0022, 0.0004, 0.0008, m.yazi, ar + 0.029, y + Math.cos(a) * r * 1.015, Math.sin(a) * r * 1.015, a); } }
  /* tambur yatağı ve tamburlar */
  const tx = x + 0.004; if (!acik) { torna([[tx - 0.021, r], [tx - 0.018, r * 1.13], [tx + 0.018, r * 1.13], [tx + 0.021, r]], m.govde);
    for (const [k, rx] of [['ust', 0], ['sag', PI / 2], ...(buyutme >= 6 ? [['sol', -PI / 2]] : [])]) { const q = new THREE.Group(); q.position.set(tx, y, 0); q.rotation.x = rx; g.add(q); const R = r * 0.60, H = k === 'ust' ? 1.12 : 0.92, tt = (P, ml) => { const w = new THREE.Mesh(new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(b, a)), 36), ml); q.add(w); }; tt([[r * 0.9, R * 1.12], [r * 1.24, R * 1.12], [r * 1.27, R * 1.02]], m.govde); tt([[r * 1.27, R], [r * (1.3 + H * 0.62), R], [r * (1.34 + H * 0.62), R * 0.93], [r * (1.34 + H * 0.62), 0.0001]], m.koyu); tt([[r * (1.342 + H * 0.62), R * 0.5], [r * (1.375 + H * 0.62), R * 0.47], [r * (1.375 + H * 0.62), 0.0001]], m.celik);
      for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2, w = new THREE.Mesh(new THREE.BoxGeometry(0.0011, r * H * 0.44, 0.0009), m.koyu); w.position.set(Math.cos(a) * R * 1.01, r * (1.42 + H * 0.24), Math.sin(a) * R * 1.01); w.rotation.y = -a; q.add(w); } for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, w = new THREE.Mesh(new THREE.BoxGeometry(0.0004, i % 5 ? 0.0011 : 0.0019, 0.0005), m.yazi); w.position.set(Math.cos(a) * R * 1.005, r * 1.31, Math.sin(a) * R * 1.005); w.rotation.y = -a; q.add(w); } const n = new THREE.Mesh(new THREE.BoxGeometry(0.0006, 0.0022, 0.0007), m.kirmizi); n.position.set(-R * 1.13, r * 1.2, 0); q.add(n); } } else { for (const rx of [0, PI / 2]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r * 0.42, 0.007, 24), m.koyu); q.position.set(tx, y + Math.cos(rx) * r * 1.12, Math.sin(rx) * r * 1.12); q.rotation.x = rx; g.add(q); } }
  /* montaj: yarım halkalar, cıvatalar, ray kıskacı */
  for (const dx of [-boy * 0.29, boy * 0.29]) { torna([[x + dx - 0.0085, r], [x + dx - 0.0085, r * 1.19], [x + dx - 0.0075, r * 1.22], [x + dx + 0.0075, r * 1.22], [x + dx + 0.0085, r * 1.19], [x + dx + 0.0085, r]], m.koyu); for (const z of [-1, 1]) { kutu(0.017, 0.0055, 0.0065, m.koyu, x + dx, y, z * (r * 1.2 + 0.002)); for (const e of [-0.0048, 0.0048]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.0072, 6), m.celik); c.position.set(x + dx + e, y, z * (r * 1.2 + 0.0026)); g.add(c); } } kutu(0.017, kaideYuksek + 0.004, r * 1.15, m.koyu, x + dx, y - r - kaideYuksek / 2 + 0.003, 0); kutu(0.021, 0.006, 0.026, m.koyu, x + dx, y - r - kaideYuksek + 0.006, 0); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.005, 6), m.celik); c.rotation.x = PI / 2; c.position.set(x + dx, y - r - kaideYuksek + 0.006, 0.0155); g.add(c); }
  /* camlar: kaplamalı, hafif bombeli; nişanda gizlenir */
  const cam = (R, px, ml, yon) => { const w = new THREE.Mesh(new THREE.SphereGeometry(R * 2.4, 40, 10, 0, PI * 2, 0, Math.asin(1 / 2.4)), ml); w.rotation.z = yon * -PI / 2; w.position.set(px - yon * R * 2.4 * Math.cos(Math.asin(1 / 2.4)), y, 0); w.userData.birlestirme = false; g.add(w); lensler.push(w); return w; };
  cam(rO - d * 1.2, son - 0.012, m.on, 1); cam(rK * 0.95, bas + 0.004, m.arka, -1);
  if (artiGoster && acik) { const a = new THREE.Mesh(new THREE.CircleGeometry(r * 0.93, 48), new THREE.MeshBasicMaterial({ map: arti(buyutme >= 1.9 ? 'ok' : 'halka'), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); a.rotation.y = -PI / 2; a.position.set(x - boy * 0.1, y, 0); a.renderOrder = 2; a.name = 'arti'; g.add(a); }
  return { grup: g, lensler, merkezY: y, ustY: y + r * 1.9 };
}

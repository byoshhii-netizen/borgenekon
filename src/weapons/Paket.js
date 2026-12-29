/* ============================================================
   Paket.js — ZARLEMENT PAKETİ VE DALIN PAKETTEN ÇIKIŞI

   Karton kutu: açılır kapağı, iç gömleği, yırtılmış yaldızı ve
   içinde kaç dal kaldıysa o kadar filtresi vardır.

   Akış: sol el paketi kaldırır, başparmak kapağı iter, sağ elin
   iki parmağı filtreyi kıstırıp dalı çeker, dudağa götürür. Sol
   el paketi indirip çakmakla döner (Cakmak.js), köz tutunca sağ
   el dalı iki parmağının arasına alır.

   Paketin ekseni: +Y yukarı, ön yüzü -X'e (oyuncuya) bakar.
   ============================================================ */
import * as THREE from 'three';
import { elYap, elYonu } from './El.js';
import { kistir, yaklas } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const M = (renk, puruz, metal = 0, ek = {}) => new THREE.MeshPhysicalMaterial({ color: renk, roughness: puruz, metalness: metal, ...ek });
const yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const EN = 0.0550, BOY = 0.0860, KAL = 0.0225, UST = BOY / 2, KESIK_ON = 0.0185, KESIK_ARKA = 0.0285, R = 0.0022, DAL_R = 0.0040;

const D = new Map();
function doku(ad, g, y, ciz, renkli = true) { if (D.has(ad)) return D.get(ad); const t = document.createElement('canvas'); t.width = g; t.height = y; ciz(t.getContext('2d'), g, y); const d = new THREE.CanvasTexture(t); if (renkli) d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 8; D.set(ad, d); return d; }

/* ---------------- baskı ----------------
   Kutu açılıp düz serilmiş gibi çizilir: ön, yan, arka, yan.
   1 mm = 12 piksel. renk: baskı; puruz: yaldız ve lak. */
const MM = 12, CEV = 2 * (55 + 22.5), W = Math.round(CEV * MM), H = Math.round(86 * MM);
function baski(c, yaldiz) {
  const Y = yaldiz ? '#5a5a5a' : '#d1a24a', KOYU = yaldiz ? '#8a8a8a' : null, bas = (x0, en, f) => { c.save(); c.beginPath(); c.rect(x0 * MM, 0, en * MM, H); c.clip(); c.translate(x0 * MM, 0); f(en * MM); c.restore(); };
  c.fillStyle = KOYU ?? '#2a0507'; c.fillRect(0, 0, W, H);
  const zemin = (w) => { if (yaldiz) return; const g = c.createLinearGradient(0, 0, w * 0.5, H); g.addColorStop(0, '#7a1216'); g.addColorStop(0.5, '#5a0a0e'); g.addColorStop(1, '#3a0609'); c.fillStyle = g; c.fillRect(0, 0, w, H); /* ince kabartma çizgi */ c.strokeStyle = 'rgba(255,190,150,.055)'; c.lineWidth = 2; for (let i = -H; i < w; i += 13) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + H, H); c.stroke(); } };
  const yazi = (t, x, y, px, renk, ek = {}) => { c.font = `${ek.kalin ?? 700} ${px}px ${ek.aile ?? 'Georgia, "Times New Roman", serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = (ek.ara ?? 0) + 'px'; c.fillStyle = renk; c.fillText(t, x + (ek.ara ?? 0) / 2, y); c.letterSpacing = '0px'; };
  const yuz = (w) => {
    zemin(w); const m = w / 2; /* üstte fildişi arma alanı */ if (!yaldiz) { c.fillStyle = '#efe6d0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, H * 0.30); c.quadraticCurveTo(m + w * 0.20, H * 0.335, m, H * 0.44); c.quadraticCurveTo(m - w * 0.20, H * 0.335, 0, H * 0.30); c.closePath(); c.fill(); }
    c.strokeStyle = Y; for (const [d, l] of [[0, 9], [17, 3]]) { c.lineWidth = l; c.beginPath(); c.moveTo(-4, H * 0.30 + d); c.quadraticCurveTo(m - w * 0.20, H * 0.335 + d, m, H * 0.44 + d); c.quadraticCurveTo(m + w * 0.20, H * 0.335 + d, w + 4, H * 0.30 + d); c.stroke(); }
    /* arma: kalkan, iki yanında defne, içinde Z */ const cy = H * 0.215; c.fillStyle = Y; c.beginPath(); c.moveTo(m - 62, cy - 74); c.quadraticCurveTo(m, cy - 92, m + 62, cy - 74); c.lineTo(m + 62, cy + 12); c.quadraticCurveTo(m + 54, cy + 66, m, cy + 92); c.quadraticCurveTo(m - 54, cy + 66, m - 62, cy + 12); c.closePath(); c.fill(); if (!yaldiz) { c.fillStyle = '#5a0a0e'; c.beginPath(); c.moveTo(m - 52, cy - 65); c.quadraticCurveTo(m, cy - 81, m + 52, cy - 65); c.lineTo(m + 52, cy + 10); c.quadraticCurveTo(m + 45, cy + 58, m, cy + 80); c.quadraticCurveTo(m - 45, cy + 58, m - 52, cy + 10); c.closePath(); c.fill(); }
    yazi('Z', m, cy + 2, 108, yaldiz ? '#404040' : '#e2b75c'); c.fillStyle = Y; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = -0.55 + i * 0.27, r = 118; c.save(); c.translate(m + s * Math.cos(a) * r, cy + 4 + Math.sin(a) * r * 0.86); c.rotate(s > 0 ? a + 1.05 : PI - a - 1.05); c.beginPath(); c.ellipse(0, 0, 17, 5.6, 0, 0, 7); c.fill(); c.restore(); }
    yazi('ZARLEMENT', m, H * 0.535, 86, yaldiz ? '#4a4a4a' : '#f2e9d5', { ara: 5 }); c.fillStyle = Y; c.fillRect(m - 210, H * 0.583, 420, 4); yazi('HARMAN TÜTÜN · YİRMİ DAL', m, H * 0.612, 29, yaldiz ? '#6a6a6a' : '#e3c68c', { kalin: 400, ara: 4 });
    /* uyarı kutusu */ if (yaldiz) { c.fillStyle = '#b0b0b0'; c.fillRect(0, H * 0.66, w, H * 0.34); } else { c.fillStyle = '#0d0d0d'; c.fillRect(0, H * 0.66, w, H * 0.34); c.fillStyle = '#f5f4f0'; c.fillRect(18, H * 0.66 + 18, w - 36, H * 0.34 - 36); const s = { aile: 'Arial, Helvetica, sans-serif', kalin: 800 }; yazi('SİGARA İÇMEK', m, H * 0.745, 66, '#0d0d0d', s); yazi('ÖLDÜRÜR', m, H * 0.825, 92, '#0d0d0d', s); yazi('Bırakmak için doktoruna danış.', m, H * 0.915, 31, '#0d0d0d', { aile: s.aile, kalin: 500 }); }
  };
  const yan = (w) => { zemin(w); if (!yaldiz) { c.fillStyle = '#efe6d0'; c.fillRect(0, 0, w, H * 0.30); } c.fillStyle = Y; c.fillRect(0, H * 0.30, w, 9); c.fillRect(0, H * 0.30 + 16, w, 3); c.save(); c.translate(w / 2, H * 0.62); c.rotate(-PI / 2); yazi('ZARLEMENT', 0, 0, 66, yaldiz ? '#4a4a4a' : '#e2b75c', { ara: 6 }); c.restore(); if (!yaldiz) { c.fillStyle = '#f5f4f0'; c.fillRect(40, H * 0.86, w - 80, 84); c.fillStyle = '#111'; for (let i = 0, x = 50; x < w - 54; i++) { const k = 2 + ((i * 7) % 5); c.fillRect(x, H * 0.86 + 8, k, 58); x += k + 3 + ((i * 5) % 4); } } };
  bas(0, 55, yuz); bas(55, 22.5, yan); bas(77.5, 55, yuz); bas(132.5, 22.5, yan);
  /* kenarlarda aşınma: karton lifi görünür */ if (!yaldiz) { for (const x of [0, 55, 77.5, 132.5, 155]) for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(240,226,205,${Math.random() * 0.10})`; const y = Math.random() * H, u = 6 + Math.random() * 70; c.beginPath(); c.ellipse(x * MM, y, 3 + Math.random() * 5, u, 0, 0, 7); c.fill(); } for (const y of [0, H - 3]) for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(240,226,205,${Math.random() * 0.32})`; c.fillRect(Math.random() * W, y, 4 + Math.random() * 14, 2 + Math.random() * 3); } }
}
/** Yuvarlatılmış dikdörtgen çevre: [x, z, çevredeki yer 0-1, normal x, normal z] ön yüzün solundan başlar. */
function cevre(r = R, iz = 0) {
  const a = KAL / 2 - iz, b = EN / 2 - iz, L = [], kos = 5; /* çizimde ön yüzün solu = oyuncunun solu = -Z */
  const u0 = [0, 55, 77.5, 132.5, 155].map((q) => q / 155);
  const K = [[-a, -b, -a, b, u0[0], u0[1], -1, 0], [-a, b, a, b, u0[1], u0[2], 0, 1], [a, b, a, -b, u0[2], u0[3], 1, 0], [a, -b, -a, -b, u0[3], u0[4], 0, -1]];
  K.forEach(([x0, z0, x1, z1, ua, ub, nx, nz], q) => { const uz = Math.hypot(x1 - x0, z1 - z0), t = [r / uz, 1 - r / uz]; for (const k of t) L.push([x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, ua + (ub - ua) * k, nx, nz]); const S = K[(q + 1) % 4]; for (let i = 1; i < kos; i++) { const w = i / kos * PI / 2, c = Math.cos(w), s = Math.sin(w), mx = x1 - nx * r - (x1 - x0) / uz * r, mz = z1 - nz * r - (z1 - z0) / uz * r; L.push([mx + (nx * c + S[6] * s) * r, mz + (nz * c + S[7] * s) * r, ub, nx * c + S[6] * s, nz * c + S[7] * s]); } });
  L.push([...L[0].slice(0, 2), 1, ...L[0].slice(3)]); return L;
}
/** Çevreyi y0(x)..y1(x) arasında örer; ic: içe bakan yüz de kurulur. */
function duvar(C, y0, y1, ic = 0) {
  const p = [], n = [], u = [], I = []; for (const [x, z, k, nx, nz] of C) for (const y of [y0(x), y1(x)]) { p.push(x, y, z); n.push(nx, 0, nz); u.push(k, (y + UST) / BOY); } for (let i = 0; i < C.length - 1; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  if (ic) { const o = p.length / 3; for (const [x, z, k, nx, nz] of C) for (const y of [y0(x), y1(x)]) { p.push(x - nx * ic, y, z - nz * ic); n.push(-nx, 0, -nz); u.push(k, 0.99); } for (let i = 0; i < C.length - 1; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(I); return g;
}
function kapakUstu(C, y, yon) { const s = new THREE.Shape(C.map(([x, z]) => new THREE.Vector2(x, z))), g = new THREE.ShapeGeometry(s); g.rotateX(yon > 0 ? -PI / 2 : PI / 2); if (yon > 0) g.scale(1, 1, -1); g.translate(0, y, 0); const I = g.index.array; if (yon > 0) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.computeVertexNormals(); return g; }

/** Paket ve içindekiler. */
export function paketYap() {
  const g = new THREE.Group(), t = doku('paket-renk', W, H, (c) => baski(c, false)), pr = doku('paket-puruz', W, H, (c) => baski(c, true), false), mt = doku('paket-metal', W, H, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); baskiYaldiz(c); }, false);
  const karton = M(0xffffff, 0.62, 1, { map: t, roughnessMap: pr, metalnessMap: mt, clearcoat: 0.35, clearcoatRoughness: 0.18, side: THREE.DoubleSide }), ak = M(0xe9e4d8, 0.85, 0, { side: THREE.DoubleSide }), bordo = M(0x4a080b, 0.5, 0, { clearcoat: 0.35, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), fild = M(0xe9dfc6, 0.5, 0, { clearcoat: 0.35, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
  const kesik = (x) => KESIK_ON + (KESIK_ARKA - KESIK_ON) * kistir((x + KAL / 2) / KAL, 0, 1), C = cevre(), Ci = cevre(R * 0.8, 0.0005);
  g.add(new THREE.Mesh(duvar(C, () => -UST, kesik), karton), new THREE.Mesh(kapakUstu(C, -UST, -1), bordo), new THREE.Mesh(duvar(Ci, () => -UST + 0.002, (x) => kesik(x) - 0.0001).scale(1, 1, 1), ak));
  /* kesik kenarda kartonun beyaz eti */ const kn = C.map(([x, z]) => V(x, kesik(x), z)); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kn.slice(0, -1), true, 'catmullrom', 0.02), 120, 0.00026, 5, true), ak));
  /* iç gömlek: önü ay biçiminde oyuk beyaz karton */ const gs = new THREE.Shape(), gb = EN / 2 - 0.0012, gu = 0.0335; gs.moveTo(-gb, KESIK_ON - 0.012); gs.lineTo(-gb, gu); gs.lineTo(-0.0135, gu); gs.bezierCurveTo(-0.0110, gu, -0.0105, gu - 0.0085, 0, gu - 0.0085); gs.bezierCurveTo(0.0105, gu - 0.0085, 0.0110, gu, 0.0135, gu); gs.lineTo(gb, gu); gs.lineTo(gb, KESIK_ON - 0.012); gs.closePath(); const gg = new THREE.ExtrudeGeometry(gs, { depth: 0.0005, bevelEnabled: false, curveSegments: 10 }); gg.rotateY(-PI / 2); const gm = new THREE.Mesh(gg, ak); gm.position.x = -KAL / 2 + 0.0013; g.add(gm); for (const s of [-1, 1]) { const y = new THREE.Mesh(new THREE.PlaneGeometry(KAL - 0.003, 0.026), ak); y.position.set(0, gu - 0.013, s * gb); if (s < 0) y.rotation.y = PI; g.add(y); }
  /* yaldız: önde yırtık, arkada kıvrılmış; buruşuk */
  const folyo = M(0xd9d5cc, 0.30, 0.92, { side: THREE.DoubleSide, envMapIntensity: 1.2, flatShading: true }), fo = (en, boy, x, z, ry, yirt) => { const q = new THREE.PlaneGeometry(en, boy, 22, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i) / boy + 0.5, k = Math.sin(a * 2100 + b * 5) * 0.5 + Math.sin(a * 900 - b * 9) * 0.5; p.setZ(i, k * 0.00042 * (0.4 + b)); if (b > 0.99) p.setY(i, p.getY(i) - yirt * (0.5 + 0.5 * Math.sin(a * 760 + 1)) - Math.abs(Math.sin(a * 2900)) * yirt * 0.4); } q.computeVertexNormals(); const m = new THREE.Mesh(q, folyo); m.position.set(x, 0, z); m.rotation.y = ry; return m; };
  const f1 = fo(EN - 0.004, 0.026, -KAL / 2 + 0.0024, 0, -PI / 2, 0.0050); f1.position.y = 0.0200; const f2 = fo(EN - 0.004, 0.030, KAL / 2 - 0.0016, 0, PI / 2, 0.0020); f2.position.y = 0.0262; const f3 = fo(KAL - 0.004, 0.028, 0, -EN / 2 + 0.0020, 0, 0.0025); f3.position.y = 0.0245; const f4 = fo(KAL - 0.004, 0.028, 0, EN / 2 - 0.0020, 0, 0.0025); f4.position.y = 0.0245; g.add(f1, f2, f3, f4);
  /* dallar: üç sıra, 7-6-7; filtre ucu yukarıda */
  const fil = doku('filtre-uc', 128, 128, (c) => { c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '190,180,160' : '255,255,255'},${Math.random() * 0.4})`; c.fillRect(Math.random() * 128, Math.random() * 128, 2, 1 + Math.random() * 5); } c.strokeStyle = '#c08a4a'; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.stroke(); }), uc = M(0xffffff, 0.95, 0, { map: fil }), man = mantar(), dg = new THREE.CylinderGeometry(DAL_R, DAL_R, 0.024, 16, 1); dg.translate(0, -0.012, 0);
  const dallar = []; for (const [s, n] of [[0, 7], [1, 6], [2, 7]]) for (let i = 0; i < n; i++) { const m = new THREE.Mesh(dg, [man, uc, uc]); m.position.set(-0.0064 + s * 0.0064 + 0.0006, 0.0372 - (s === 1 ? 0.0004 : 0) + Math.sin(i * 5.1 + s) * 0.0003, (i - (n - 1) / 2) * 0.0073); m.rotation.y = i * 1.7; dallar.push(m); g.add(m); }
  /* içi karanlık: dalların arasından dip görünmesin */ const kr = new THREE.Mesh(new THREE.PlaneGeometry(KAL - 0.003, EN - 0.004), new THREE.MeshBasicMaterial({ color: 0x120d09 })); kr.rotation.x = -PI / 2; kr.position.y = 0.0150; g.add(kr);
  /* kapak: arka kesikten menteşeli */
  const kapak = new THREE.Group(); kapak.position.set(KAL / 2, KESIK_ARKA, 0); const kp = new THREE.Group(); kp.position.set(-KAL / 2, -KESIK_ARKA, 0); kapak.add(kp); g.add(kapak); kp.add(new THREE.Mesh(duvar(C, kesik, () => UST), karton), new THREE.Mesh(kapakUstu(C, UST, 1), fild), new THREE.Mesh(duvar(Ci, kesik, () => UST - 0.0006), ak), new THREE.Mesh(kapakUstu(Ci, UST - 0.0006, -1), ak)); const kk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kn.slice(0, -1), true, 'catmullrom', 0.02), 120, 0.00026, 5, true), ak); kp.add(kk);
  g.traverse((n) => { if (n.isMesh) { n.castShadow = n.receiveShadow = false; n.frustumCulled = false; } });
  /* çekilen dal hep ön sıranın sağındandır, sonra ortaya, arkaya geçer */ const sira = [...dallar].sort((a, b) => a.position.x - b.position.x || b.position.z - a.position.z);
  return { g, kapak, dallar: sira, say(n) { sira.forEach((d, i) => { d.visible = i >= sira.length - n; }); }, ilk(n) { return sira[Math.max(0, sira.length - n)]; } };
}
/** Yaldız basılı yerler: metal haritası. */
function baskiYaldiz(c) { const t = document.createElement('canvas'); t.width = W; t.height = H; const x = t.getContext('2d', { willReadFrequently: true }); baski(x, false); const im = x.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], m = r > 170 && r - b > 90 && g > 120 && g < 205 ? 235 : 0; d[i] = 0; d[i + 1] = 0; d[i + 2] = m; } c.putImageData(im, 0, 0); }
/** Mantar baskılı filtre kâğıdı: hava delikleri ve yaldız halka. */
export function mantar() { return M(0xffffff, 0.72, 0, { map: doku('mantar', 256, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#cf9350'); g.addColorStop(1, '#c58642'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { c.fillStyle = Math.random() < 0.55 ? `rgba(244,206,146,${0.15 + Math.random() * 0.4})` : `rgba(128,72,26,${0.12 + Math.random() * 0.35})`; const s = 1 + Math.random() * 3; c.beginPath(); c.ellipse(Math.random() * 256, Math.random() * 256, s, s * (0.4 + Math.random() * 0.8), Math.random() * 3, 0, 7); c.fill(); } c.fillStyle = 'rgba(60,32,10,.55)'; for (let i = 0; i < 40; i++) c.fillRect(i * 6.4, 118, 1.6, 1.6); }) }); }

/* ---------------- oynatım ---------------- */
/* göz uzayındaki noktayı (sağ, yukarı, -ileri) sigaranın bel duruşuna göre model uzayına çevirir */
const G = (x, y, z) => V(-(z + 0.345) / 0.86, (y + 0.128) / 0.86, (x - 0.112) / 0.86);
const Qe = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YZX')), Qy = (d, u) => new THREE.Quaternion().setFromEuler(elYonu(d, u));
const kopya = (a) => JSON.parse(JSON.stringify(a));
export const CIKIS = { kalk: 0.34, ac: 0.30, uzan: 0.34, kis: 0.84, cek: 0.92, cikti: 1.26, agiz: 1.78, birak: 1.86, git: 2.22, cakmak: 1.62, al: 2.30, alBit: 2.90 };
const DUR = { k: G(-0.030, -0.128, -0.285), q: Qe(0.06, 0.16, 0.16) }, GOS = { k: G(-0.040, -0.094, -0.262), q: Qe(0.02, 0.10, 0.52) }, IN = { k: G(-0.13, -0.36, -0.25), q: Qe(0.3, 0.5, 0.1) };
const KIS = { p: [[0.66, 0.74, 0.30, 0.02], [0.80, 0.86, 0.40, 0.01], [0.96, 0.98, 0.46, -0.02], [1.08, 1.02, 0.48, -0.06]], b: [0.16, 0.02, 0.30, 0.22] }, KACIK = { p: [[0.42, 0.52, 0.22, 0.02], [0.62, 0.70, 0.34, 0.01], [0.86, 0.90, 0.44, -0.02], [1.00, 0.96, 0.46, -0.06]], b: [-0.10, 0.04, 0.18, 0.14] };
const A_KIS = Qy([0.62, -0.62, -0.48], [0.62, 0.78, -0.05]), A_CEK = Qy([0.58, -0.30, -0.76], [0.66, 0.74, 0.12]), A_AGIZ = Qy([-0.10, 0.30, -0.95], [0.92, 0.38, 0.02]);
const KAC = G(0.24, -0.34, -0.24), TUT_Y = -0.0215;
/* dudaktaki dal: filtresi ağzın içinde (ekranın altında, göze yakın), yalnız ucu görünür */
const DUDAK = G(0.005, -0.052, -0.055), DUDAK_YON = V(1, 0.30, -0.05).normalize();

export class PaketOyunu {
  /** @param {import('./Weapon.js').Silah} silah */
  constructor(silah) {
    this.s = silah; this.el = elYap('sol'); this.P = paketYap(); this.t = -1; this.kok = new THREE.Group(); this.kok.name = 'el-paket'; silah.modelKok.add(this.kok); this.kok.add(this.P.g);
    /* paketi kavrayan sol el: açılar, el ağının köşeleri pakete girmeyecek biçimde arandı */ const E = this.el.grup; this.kok.add(E); const p0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.10, -0.10, 0.06)).invert(); E.position.set(0.032, -0.021, -0.035).applyQuaternion(p0); E.quaternion.setFromEuler(new THREE.Euler(-1.989, -0.306, -1.563)).premultiply(p0); E.position.y -= 0.004;
    this.pr = [[0.192, 0.861, 1.174, -0.120], [0.274, 1.197, 1.213, -0.099], [0.286, 1.348, 0.433, 0.048], [0.502, 0.608, 0.737, 0.116]]; this.bas = [0.291, -0.331, 0.855, 0.166]; this.el.parmaklariAyarla(this.pr, this.bas);
    this.gor = 1; this.kp = 0; this.kok.position.copy(DUR.k); this.kok.quaternion.copy(DUR.q); this.d = V(); this.f = V(); this.q = new THREE.Quaternion(); this.qd = new THREE.Quaternion(); this.qA = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), DUDAK_YON); this.poz = kopya(KACIK); this.P.say(20);
    /* dal iki parmağın arasındayken elin dudağa göre yeri: el, sigarayı durduğu yerden alır */ const sag = silah.eller.sag, T = silah.model.elTutuslari.sag; if (sag) { sag.grup.position.copy(T.konum); sag.grup.rotation.copy(T.aci); sag.parmaklariAyarla(T.parmakBukumu, T.basparmakBukumu); silah._daliEleBagla(sag); sag.grup.updateMatrixWorld(true); const dal = silah.model.hareketli.dal, B = new THREE.Matrix4().copy(sag.grup.matrixWorld).invert().multiply(dal.matrixWorld), qb = new THREE.Quaternion(), pb = V(), o = V(); B.decompose(pb, qb, o); const son = new THREE.Quaternion().setFromEuler(T.aci), qi = qb.clone().invert(); let en = -2; this.hq = new THREE.Quaternion(); const don = new THREE.Quaternion(), aday = new THREE.Quaternion(); for (let i = 0; i < 72; i++) { don.setFromAxisAngle(V(0, 1, 0), i / 72 * PI * 2); aday.copy(this.qA).multiply(don).multiply(qi); const u = Math.abs(aday.dot(son)); if (u > en) { en = u; this.hq.copy(aday); } } this.hk = this.dalYeri(V()).sub(pb.applyQuaternion(this.hq)); sag.grup.visible = false; dal.visible = false; }
  }
  /** Dudaktaki dalın merkezi. */
  dalYeri(o) { return o.copy(DUDAK).addScaledVector(DUDAK_YON, 0.032); }
  get aktif() { return this.t >= 0; }
  /** Sağ eli bu oyun mu yönetiyor? */
  get sagda() { return this.t >= 0 || !this.s._sg?.dalVar; }
  basla(kalan) { this.t = 0; this.an = 0; this.ck = false; this.kalan = kalan; this.no = this.P.ilk(kalan + 1); this.P.say(kalan + 1); const h = this.s.model.hareketli, sag = this.s.eller.sag; this.s.modelKok.add(h.dal); h.dal.visible = false; sag.grup.visible = true; sag.grup.position.copy(KAC); sag.grup.quaternion.copy(A_KIS); this.poz = kopya(KACIK); }
  birak() { this.t = -1; }

  guncelle(dt) {
    const s = this.s, dalVar = !!s._sg?.dalVar, Y = CIKIS, sag = s.eller.sag; const t = this.t >= 0 ? (this.t += dt) : -1, cal = (n, an, f) => { if (t >= an && this.an < n) { this.an = n; f(); } };
    /* ---- paketi tutan sol el ---- */ const el = t >= 0 ? (t < Y.birak - 0.5 ? 2 : 0) : dalVar || (this.sagIn ?? 0) > 0.6 ? 0 : 1; const H = el === 2 ? GOS : el === 1 ? DUR : IN; this.gor = yaklas(this.gor, el ? 1 : 0, 9, dt); this.kok.visible = this.gor > 0.015; const yu = 1 - Math.exp(-(el ? 11 : 7.5) * dt), vur = t >= 0 ? Math.exp(-(((t - Y.cek - 0.10) / 0.07) ** 2)) : 0;
    this.kok.position.lerp(this.d.copy(H.k).addScaledVector(V(0, 1, 0), vur * 0.010), yu); this.kok.quaternion.slerp(H.q, yu); const acik = t >= 0 && t > Y.ac && t < Y.cikti + 0.08; this.kp = yaklas(this.kp, acik ? 1 : 0, acik ? 15 : 13, dt); this.P.kapak.rotation.z = -this.kp * 1.95;
    if (this.kok.visible) { /* başparmak kapağı ön kenarından iter, sonra yana yaslanır */ const u = t >= 0 ? yum(Y.ac - 0.14, Y.ac, t) * (1 - yum(Y.ac + 0.12, Y.ac + 0.34, t)) : 0; this.el.basparmakAyarla([this.bas[0] - 0.42 * u, this.bas[1] - 0.10 * u, this.bas[2] - 0.62 * u, this.bas[3] - 0.10 * u]); this.el.kolBagla(); if (t < 0) this.P.say(s.sarjordaki ?? 0); }
    if (t < 0) { /* dal bitti: sağ el aşağı iner */ if (!dalVar && sag.grup.visible) { this.sagIn = (this.sagIn ?? 0) + dt; sag.grup.position.lerp(KAC, 1 - Math.exp(-7 * dt)); if (this.sagIn > 0.5) { sag.grup.visible = false; this.sagIn = 0; } } else this.sagIn = 0; return; }
    const h = s.model.hareketli, dal = h.dal, E = sag.grup; h.kul.visible = false;
    cal(1, Y.ac, () => ses.paket?.('ac')); cal(2, Y.cek, () => ses.paket?.('cek')); cal(3, Y.cikti + 0.04, () => ses.paket?.('kapa'));
    /* filtrenin paketteki ucu (model uzayı) */ this.kok.updateMatrix(); const F = this.f.copy(this.no.position); F.y -= 0.0095; F.applyMatrix4(this.kok.matrix);
    if (t < Y.al) {
      const kis = yum(Y.kis - 0.12, Y.kis, t), hedef = t < Y.birak ? { p: KACIK.p.map((d, i) => d.map((v, k) => v + (KIS.p[i][k] - v) * kis)), b: KACIK.b.map((v, k) => v + (KIS.b[k] - v) * kis) } : KACIK; hedef.p.forEach((d, i) => d.forEach((v, k) => { this.poz.p[i][k] = yaklas(this.poz.p[i][k], v, 24, dt); })); hedef.b.forEach((v, k) => { this.poz.b[k] = yaklas(this.poz.b[k], v, 24, dt); }); sag.parmaklariAyarla(this.poz.p, this.poz.b);
      const c = yum(Y.cek, Y.cikti, t), a = yum(Y.cikti - 0.06, Y.agiz, t), g = yum(Y.uzan, Y.kis - 0.04, t), b = yum(Y.birak, Y.git, t); this.q.copy(A_KIS).slerp(A_CEK, c).slerp(A_AGIZ, a); E.quaternion.copy(this.q);
      const yk = this.d.copy(V(0, 1, 0)).applyQuaternion(this.kok.quaternion), top = F.clone().addScaledVector(yk, c * 0.074), dz = this.dalYeri(V()).addScaledVector(DUDAK_YON, TUT_Y); top.lerp(dz, a); top.y += Math.sin(a * PI) * 0.010; top.z += Math.sin(a * PI) * 0.018;
      if (t < Y.birak) sag.kiskacla(top, false); this.son = t < Y.birak ? E.position.clone() : this.son; const uzak = Math.max(1 - g, b); if (uzak > 0) { E.position.lerp(this.son && t >= Y.birak ? this.d.copy(this.son).lerp(KAC, b) : KAC, t >= Y.birak ? 1 : 1 - g); E.position.z += Math.sin(Math.min(1, uzak) * PI) * 0.03; } E.visible = b < 0.98;
      /* dal: kıskaca bağlı gelir, dudakta kalır */ const tutulu = t >= Y.cek - 0.02; dal.visible = tutulu; this.no.visible = !tutulu; if (tutulu) { this.qd.copy(this.kok.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), PI)); if (this.qd.dot(this.qA) < 0) this.qd.set(-this.qd.x, -this.qd.y, -this.qd.z, -this.qd.w); if (t < Y.cikti) this.q0 = this.qd.clone(); dal.quaternion.copy(t < Y.cikti ? this.qd : this.q0).slerp(this.qA, a); dal.position.copy(top).sub(this.d.set(0, TUT_Y, 0).applyQuaternion(dal.quaternion)); }
      if (!this.ck && t >= Y.cakmak) { this.ck = true; s.cakmak?.basla(); } /* çakmak işini bitirene kadar bekler */ if (t > Y.git + 0.02 && s.cakmak?.aktif && s.cakmak.t < 2.10) this.t = Y.git + 0.02; else if (this.ck && t > Y.git && !(s.cakmak?.aktif && s.cakmak.t < 2.10)) { this.t = Y.al; this.poz = kopya(s.model.elTutuslari.sag); E.visible = true; }
      if (this.t < Y.al && t >= Y.agiz) dal.position.y += Math.sin(t * 2.1) * 0.0003; if (this.t >= Y.git && this.t < Y.al && !E.visible) { sag.grup.position.copy(KAC); }
    } else {
      /* sağ el gelir, dalı iki parmağının arasına alıp uzaklaştırır */ const T = s.model.elTutuslari.sag, u = t - Y.al, g = yum(0, 0.40, u), c = yum(0.46, 0.98, u); if (!this.bagli) { sag.parmaklariAyarla(T.parmakBukumu.map((d, i) => d.map((v, k) => v + (k === 3 ? (i === 0 ? 0.10 : i === 1 ? -0.10 : 0) * (1 - yum(0.36, 0.45, u)) : 0))), T.basparmakBukumu); this.d.copy(this.hk).addScaledVector(DUDAK_YON, 0.020 * (1 - yum(0.22, 0.42, u))); E.position.copy(KAC).lerp(this.d, g); E.position.x += Math.sin(g * PI) * 0.03; E.quaternion.copy(A_AGIZ).slerp(this.hq, g); this.dalYeri(dal.position); dal.quaternion.copy(this.qA); }
      if (!this.bagli && u >= 0.45) { this.bagli = true; E.position.copy(this.hk); E.quaternion.copy(this.hq); s._daliEleBagla(sag); s._sigaraPoz = kopya({ p: T.parmakBukumu, b: T.basparmakBukumu }); }
      if (this.bagli) { this.q.setFromEuler(T.aci); E.position.copy(this.hk).lerp(T.konum, c); E.position.x += Math.sin(c * PI) * 0.020; E.quaternion.copy(this.hq).slerp(this.q, c); }
      if (u >= 1) { this.t = -1; this.bagli = false; E.position.copy(T.konum); E.rotation.copy(T.aci); }
    }
    sag.kolBagla();
  }
}

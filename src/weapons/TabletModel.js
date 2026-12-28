/* ============================================================
   TabletModel.js — HARP TABLETİ (iki elle tutulan model)

   Darbeye dayanıklı gövde: gri-mavi döküm kasa, kauçuk köşeler,
   yanlarda düğmeler, lambalar, üstte anten. Ekranın 3B yeri
   ui/Tablet.js'teki sayfayla birebir örtüşür; bu yüzden gövde
   ekranın en-boy oranına göre kurulur, uzaklığı görüş açısından
   hesaplanır.

   Yerel eksen: ekran merkezi sıfır, +Z göze bakar.
   ============================================================ */
import * as THREE from 'three';
import { elYap, elYonu } from './El.js';
import { kistir } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, EKRAN = 0.150;   // ekranın boyu (m)
const M = (renk, puruz, metal = 0, ek = {}) => new THREE.MeshPhysicalMaterial({ color: renk, roughness: puruz, metalness: metal, ...ek });
const yum = (t) => { t = kistir(t, 0, 1); return t * t * (3 - 2 * t); };
/** Köşesi pahlı, yuvarlak dikdörtgen yol. */
function yol(s, w, h, r, x = 0, y = 0) { const a = w / 2, b = h / 2; s.moveTo(x - a + r, y - b); s.lineTo(x + a - r, y - b); s.quadraticCurveTo(x + a, y - b, x + a, y - b + r); s.lineTo(x + a, y + b - r); s.quadraticCurveTo(x + a, y + b, x + a - r, y + b); s.lineTo(x - a + r, y + b); s.quadraticCurveTo(x - a, y + b, x - a, y + b - r); s.lineTo(x - a, y - b + r); s.quadraticCurveTo(x - a, y - b, x - a + r, y - b); return s; }
const levha = (w, h, r, d, pah, delik) => { const s = yol(new THREE.Shape(), w - pah * 2, h - pah * 2, r); if (delik) s.holes.push(yol(new THREE.Path(), delik[0], delik[1], delik[2])); return new THREE.ExtrudeGeometry(s, { depth: d - pah * 2, bevelEnabled: true, bevelSize: pah, bevelThickness: pah, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -d + pah); };
/* kauçuk ve döküm için ince kum dokusu */
let KUM = null; const kum = () => { if (KUM) return KUM; const t = document.createElement('canvas'); t.width = t.height = 128; const c = t.getContext('2d'), im = c.createImageData(128, 128); for (let i = 0; i < 16384; i++) { const v = 128 + (Math.random() - 0.5) * 90; im.data.set([v, v, v, 255], i * 4); } c.putImageData(im, 0, 0); KUM = new THREE.CanvasTexture(t); KUM.wrapS = KUM.wrapT = THREE.RepeatWrapping; KUM.repeat.set(26, 26); return KUM; };

export class TabletModeli {
  constructor(sahne) { this.sahne = sahne; this.kok = new THREE.Group(); this.kok.name = 'harp-tableti'; this.kok.visible = false; sahne.add(this.kok); this.oran = 0; this.o = 0; this.t = 0; this.el = {}; }

  _kur(oran) {
    this.oran = oran; if (this.govde) { this.govde.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); this.govde.removeFromParent(); } const G = this.govde = new THREE.Group(); this.kok.add(G); const h = EKRAN, w = h * oran, mx = 0.0175, my = 0.0095, W = w + mx * 2, H = h + my * 2;
    const kasa = this.mK ??= M(0x59646b, 0.52, 0.25, { bumpMap: kum(), bumpScale: 0.35 }), kau = this.mR ??= M(0x17191a, 0.86, 0, { bumpMap: kum(), bumpScale: 0.6 }), koyu = this.mD ??= M(0x24292c, 0.6, 0.2), met = this.mM ??= M(0x9aa2a6, 0.32, 0.9), ek = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); a.rotation.set(rx, ry, rz); G.add(a); return a; };
    /* çerçeve, ekran yuvası, arka gövde */ ek(levha(W, H, 0.010, 0.0075, 0.0012, [w + 0.0016, h + 0.0016, 0.0022]), kasa, 0, 0, 0.0022); ek(levha(W - 0.004, H - 0.004, 0.009, 0.012, 0.0016), koyu, 0, 0, -0.0048); ek(levha(w + 0.0010, h + 0.0010, 0.002, 0.0016, 0.0002), M(0x050708, 0.12, 0, { clearcoat: 1, clearcoatRoughness: 0.03 }), 0, 0, -0.0006);
    /* kauçuk köşelikler */ for (const x of [-1, 1]) for (const y of [-1, 1]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-0.030, 0); s.lineTo(-0.026, -0.0052); s.lineTo(-0.0095, -0.0062); s.lineTo(-0.0085, -0.0225); s.lineTo(0, -0.030); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.0135, bevelEnabled: true, bevelSize: 0.0011, bevelThickness: 0.0011, bevelSegments: 3 }); g.translate(0, 0, -0.0105); const m = ek(g, kau, x * (W / 2 + 0.0012), y * (H / 2 + 0.0012), 0.0016); m.scale.set(x, y, 1); m.material = kau.clone(); m.material.side = THREE.DoubleSide; }
    /* yan düğmeler: solda dört, sağda yön topu ve iki düğme */ for (let i = 0; i < 4; i++) { ek(levha(0.0098, 0.0120, 0.0016, 0.0030, 0.0005), kau, -(w / 2 + mx * 0.5), h * 0.40 - i * 0.0158, 0.0042); this._isaret(G, i, -(w / 2 + mx * 0.5), h * 0.40 - i * 0.0158, 0.00430); }
    ek(new THREE.CylinderGeometry(0.0062, 0.0066, 0.0026, 28).rotateX(PI / 2), koyu, w / 2 + mx * 0.5, h * 0.37, 0.0030); ek(new THREE.SphereGeometry(0.0042, 20, 12), kau, w / 2 + mx * 0.5, h * 0.37, 0.0040); for (let i = 0; i < 2; i++) ek(levha(0.0098, 0.0120, 0.0016, 0.0030, 0.0005), kau, w / 2 + mx * 0.5, h * 0.23 - i * 0.0158, 0.0042);
    /* lambalar */ this.led = []; for (const [i, k] of [[0, 0x6ff0dc], [1, 0xffb45a], [2, 0x7dff8a]]) { const m = new THREE.MeshBasicMaterial({ color: k, toneMapped: false }); this.led.push(m); ek(new THREE.CircleGeometry(0.0009, 14), m, w / 2 + mx * 0.5 - 0.004 + i * 0.004, h * 0.455, 0.0024); }
    /* vidalar, kamera, anten, kablo tıpası */ for (const x of [-1, 1]) for (const y of [-0.30, 0.30]) { ek(new THREE.CylinderGeometry(0.0017, 0.0017, 0.0008, 18).rotateX(PI / 2), met, x * (w / 2 + mx * 0.86), y * h - 0.004, 0.0024); ek(new THREE.BoxGeometry(0.0022, 0.0004, 0.0004), koyu, x * (w / 2 + mx * 0.86), y * h - 0.004, 0.0029, 0, 0, 0.7); }
    ek(new THREE.CircleGeometry(0.0014, 18), M(0x0a1418, 0.06, 0, { clearcoat: 1 }), 0, h / 2 + my * 0.5, 0.0024); ek(new THREE.CylinderGeometry(0.0030, 0.0036, 0.034, 16), kau, W * 0.36, H / 2 + 0.016, -0.0052); ek(new THREE.CylinderGeometry(0.0042, 0.0042, 0.006, 16), met, W * 0.36, H / 2 + 0.002, -0.0052); ek(levha(0.030, 0.006, 0.0012, 0.006, 0.0008), kau, -W * 0.30, H / 2 + 0.001, -0.002);
    /* ön yüz yazısı */ const t = document.createElement('canvas'); t.width = 1024; t.height = 64; const c = t.getContext('2d'); c.fillStyle = 'rgba(214,224,228,.62)'; c.font = '600 34px "Saira Condensed", "Arial Narrow", Arial'; c.textBaseline = 'middle'; c.letterSpacing = '5px'; c.fillText('KORHARTU  T-7', 8, 34); c.textAlign = 'right'; c.font = '500 26px "Saira Condensed", "Arial Narrow", Arial'; c.fillText('ŞİFRELİ HARP TABLETİ', 1016, 34); const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 8; const yz = ek(new THREE.PlaneGeometry(0.120, 0.0075), new THREE.MeshBasicMaterial({ map: d, transparent: true, depthWrite: false, opacity: 0.8 }), -w * 0.22, -(h / 2 + my * 0.52), 0.0024); yz.renderOrder = 2;
    /* ekran: açılırken marka ve tarama çizgisi */ const e = document.createElement('canvas'); e.width = 512; e.height = Math.round(512 / oran); this.eC = e.getContext('2d'); this.eT = new THREE.CanvasTexture(e); this.eT.colorSpace = THREE.SRGBColorSpace; this.ekran = ek(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.eT, toneMapped: false }), 0, 0, -0.0004);
    G.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = false; m.frustumCulled = false; } });
    /* eller: dört parmak arkada, başparmak çerçevede */ if (!this.el.sag) for (const q of ['sag', 'sol']) { const L = this.el[q] = elYap(q); this.kok.add(L.grup); } for (const q of ['sag', 'sol']) this._tut(q, W);
  }
  _isaret(G, i, x, y, z) { const t = document.createElement('canvas'); t.width = t.height = 48; const c = t.getContext('2d'); c.strokeStyle = c.fillStyle = 'rgba(205,222,226,.85)'; c.lineWidth = 4; c.beginPath(); if (i === 0) { c.arc(24, 26, 13, -0.9, PI + 0.9); c.moveTo(24, 6); c.lineTo(24, 22); c.stroke(); } else if (i === 1) { c.moveTo(8, 36); c.lineTo(18, 14); c.lineTo(30, 34); c.lineTo(40, 12); c.stroke(); } else if (i === 2) { for (const r of [6, 13, 20]) { c.moveTo(24 + r, 24); c.arc(24, 24, r, 0, 7); } c.stroke(); } else { c.strokeRect(10, 12, 28, 24); c.moveTo(10, 21); c.lineTo(38, 21); c.stroke(); } const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.0072, 0.0072), new THREE.MeshBasicMaterial({ map: d, transparent: true, depthWrite: false })); m.position.set(x, y, z); G.add(m); }
  _tut(q, W) {
    /* açılar, el ağının köşeleri kasaya girmeden değecek biçimde arandı */ const s = q === 'sag' ? 1 : -1, e = this.el[q]; e.grup.position.set(s * (W / 2 - 0.0225), -0.070, -0.051); e.grup.rotation.copy(elYonu([-0.759 * s, 0.887, -0.139], [-0.602 * s, 0.859, -0.418])); e.parmaklariAyarla([[0.069, 0.477, 0.667, 0.103], [0.480, 0.075, 0.057, 0.009], [0.245, 0.507, 0.590, -0.086], [0.595, 0.538, 0.335, -0.108]], [-0.304, -0.571, 0.922, 0.202]);
  }
  _ekranCiz(k) {
    const c = this.eC, W = c.canvas.width, H = c.canvas.height; c.fillStyle = '#02070a'; c.fillRect(0, 0, W, H); if (k > 0.02) { c.globalAlpha = kistir(k * 1.6, 0, 1); const g = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.6); g.addColorStop(0, '#0a2a30'); g.addColorStop(1, '#03090c'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(111,240,220,.10)'; c.lineWidth = 1; for (let x = 0; x < W; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      c.strokeStyle = '#6ff0dc'; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, H * 0.44, 34, -PI / 2, -PI / 2 + PI * 2 * kistir(k * 1.3, 0, 1)); c.stroke(); c.fillStyle = '#6ff0dc'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8 - PI / 2, r = i % 2 ? 13 : 22; c.lineTo(W / 2 + Math.cos(a) * r, H * 0.44 + Math.sin(a) * r); } c.closePath(); c.fill(); c.font = '600 22px "Saira Condensed","Arial Narrow",Arial'; c.textAlign = 'center'; c.fillStyle = '#d9fffa'; c.fillText('KORHARTU KOMUTA AĞI', W / 2, H * 0.44 + 66); c.fillStyle = 'rgba(111,240,220,.35)'; c.fillRect(W / 2 - 90, H * 0.44 + 80, 180, 3); c.fillStyle = '#6ff0dc'; c.fillRect(W / 2 - 90, H * 0.44 + 80, 180 * kistir(k * 1.2, 0, 1), 3); c.fillStyle = 'rgba(190,255,245,.10)'; c.fillRect(0, (k * 1.7 % 1) * H, W, 18); c.globalAlpha = 1; } this.eT.needsUpdate = true;
  }

  /**
   * @param {number} hedef 1 kalk, 0 in   @param {THREE.PerspectiveCamera} kam silah kamerası
   * @param {number} ts ekranın pencereye oranı
   */
  guncelle(dt, hedef, kam, ts, zaman) {
    const eski = this.o; this.o = kistir(this.o + (hedef ? dt / 0.40 : -dt / 0.30), 0, 1); if (this.o <= 0) { if (this.kok.visible) this.kok.visible = false; return; } this.kok.visible = true; const oran = kam.aspect; if (Math.abs(oran - this.oran) > 0.004) this._kur(oran); if (!eski) this._ekranCiz(0);
    const u = yum(this.o), d = EKRAN / (ts * 2 * Math.tan(kam.fov * PI / 360)), s = Math.sin(this.o * PI); this.kok.position.set((1 - u) * 0.035, -(1 - u) * 0.235 + s * 0.006 + (u > 0.98 ? 0 : 0), -d - (1 - u) * 0.055); this.kok.rotation.set(-(1 - u) * 0.95, (1 - u) * 0.16, -(1 - u) * 0.10);
    if (this.o < 1 || eski < 1) this._ekranCiz(hedef ? kistir((this.o - 0.35) / 0.6, 0, 1) : 0.15); this.t += dt; if (this.led) { this.led[1].color.setHex(this.t % 1.4 < 0.12 ? 0xffb45a : 0x3a2a12); }
    this.kok.updateMatrixWorld(true); for (const q in this.el) this.el[q].kolBagla(V(q === 'sag' ? 0.34 : -0.34, -0.42, 0.04)); void zaman;
  }
}

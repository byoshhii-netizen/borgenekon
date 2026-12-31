/* ============================================================
   HeliPano.js — KARAKUŞ'un gösterge ekranları
   Beş ekran tek dokuda: motor, uçuş, arama/uyarı, harita pusulası,
   silah. Yalnız kokpit görünüşünde saniyede sekiz kez çizilir;
   dışarıdan bakılırken hiç iş yapmaz.
   ============================================================ */
import * as THREE from 'three';

const PI = Math.PI, G = 1280, Y = 160, E = [[0, 236], [250, 236], [500, 280], [794, 236], [1044, 236]];
const YON = { 0: 'K', 45: 'KD', 90: 'D', 135: 'GD', 180: 'G', 225: 'GB', 270: 'B', 315: 'KB' };

export class HeliPano {
  constructor(ana) {
    const t = document.createElement('canvas'); t.width = G; t.height = Y; this.c = t.getContext('2d'); this.doku = new THREE.CanvasTexture(t); this.doku.colorSpace = THREE.SRGBColorSpace; this.doku.anisotropy = 4; this.t = 0;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.18), new THREE.MeshBasicMaterial({ map: this.doku, color: 0xc4c4c4 })); m.rotation.set(0, -PI / 2, 0); const g = new THREE.Group(); g.position.set(3.846, -0.283, 0); g.rotation.z = -0.22; g.add(m); ana.add(g); this.ciz({});
  }
  guncelle(dt, d) { this.t -= dt; if (this.t > 0) return; this.t = 0.125; this.ciz(d); }
  ciz({ yaw = 0, pitch = 0, roll = 0, v = 0, y = 0, dik = 0, roket = 0, fuze = 0, mermi = 0, can = 1, sec = 'roket', kilit = 0 }) {
    const c = this.c, yz = (s, x, yy, b = 18, r = '#d6e4d2', h = 'center') => { c.font = `600 ${b}px "Barlow Condensed","Arial Narrow",Arial`; c.fillStyle = r; c.textAlign = h; c.fillText(s, x, yy); }; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1b1d18'; c.fillRect(0, 0, G, Y); c.textBaseline = 'middle';
    const ek = (i, f) => { const [x, w] = E[i]; c.save(); c.beginPath(); c.rect(x + 8, 8, w - 16, Y - 16); c.clip(); c.fillStyle = '#060908'; c.fillRect(x, 0, w, Y); c.translate(x + w / 2, Y / 2); f(w / 2 - 8, Y / 2 - 8); c.restore(); c.strokeStyle = '#3a3e35'; c.lineWidth = 4; c.strokeRect(x + 6, 6, w - 12, Y - 12); c.fillStyle = '#4b5046'; for (let k = 0; k < 5; k++) c.fillRect(x + 22 + k * (w - 52) / 4, Y - 7, 12, 5); };
    /* motor: devir ve sıcaklık sütunları */ ek(0, (w, h) => { const guc = Math.min(1, 0.62 + Math.abs(dik) * 0.03 + v * 0.004); [['TORK', guc * 0.92], ['MOT 1', guc], ['MOT 2', guc * 0.98], ['SICAK', 0.55 + guc * 0.22], ['YAKIT', 0.78]].forEach(([a, o], i) => { const x = -w + 24 + i * (w * 2 - 48) / 4; c.fillStyle = '#17211c'; c.fillRect(x - 8, -h + 14, 16, h * 2 - 46); const u = (h * 2 - 46) * Math.min(1, o); c.fillStyle = o > 0.94 ? '#d8a23a' : '#58b77d'; c.fillRect(x - 8, h - 32 - u, 16, u); yz(a, x, h - 14, 14, '#9fb3a4'); }); });
    /* silah */ ek(1, (w, h) => { yz('SİLAH', 0, -h + 16, 16, '#9fb3a4'); [['ROKET', roket, 'roket'], ['GÜDÜMLÜ', fuze, 'fuze'], ['TOP', mermi, 'top']].forEach(([a, n, k], i) => { const yy = -20 + i * 32, s = sec === k; if (s) { c.fillStyle = '#1f3a2b'; c.fillRect(-w + 10, yy - 14, w * 2 - 20, 28); } yz(a, -w + 20, yy, 20, s ? '#a8f0be' : '#7d9184', 'left'); yz(String(n), w - 20, yy, 22, n ? '#d6e4d2' : '#d0574a', 'right'); }); if (kilit >= 1) yz('KİLİT', 0, h - 8, 14, '#e0604c'); });
    /* yapay ufuk */ ek(2, (w, h) => { c.save(); c.rotate(-roll); const o = pitch * 150; c.fillStyle = '#2f6fa8'; c.fillRect(-300, -400 + o, 600, 400); c.fillStyle = '#7a5a34'; c.fillRect(-300, o, 600, 400); c.strokeStyle = '#eef2ea'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-300, o); c.lineTo(300, o); for (let i = -4; i <= 4; i++) if (i) { const q = o - i * 26, g = i % 2 ? 14 : 28; c.moveTo(-g, q); c.lineTo(g, q); } c.stroke(); c.restore(); c.strokeStyle = '#f0c24a'; c.lineWidth = 5; c.beginPath(); c.moveTo(-54, 0); c.lineTo(-20, 0); c.lineTo(-12, 9); c.moveTo(54, 0); c.lineTo(20, 0); c.lineTo(12, 9); c.stroke(); c.fillStyle = 'rgba(4,8,6,.78)'; c.fillRect(-w, -18, 62, 36); c.fillRect(w - 62, -18, 62, 36); yz(String(Math.round(v * 3.6)), -w + 31, 1, 26, '#f3f6ee'); yz(String(Math.max(0, Math.round(y))), w - 31, 1, 26, '#f3f6ee'); yz('km/sa', -w + 31, 28, 13, '#cfd9cc'); yz('m', w - 31, 28, 13, '#cfd9cc'); });
    /* pusula gülü */ ek(3, (w, h) => { const der = ((-yaw * 180 / PI) % 360 + 360) % 360, R = 58; c.save(); c.translate(0, 8); c.strokeStyle = '#6fae86'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R, 0, PI * 2); for (let i = 0; i < 24; i++) { const a = (i * 15 - der) * PI / 180, r = i % 2 ? R - 6 : R - 11; c.moveTo(Math.sin(a) * R, -Math.cos(a) * R); c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.stroke(); for (const [d, a] of Object.entries(YON)) if (d % 90 === 0) { const q = (d - der) * PI / 180; yz(a, Math.sin(q) * (R - 22), -Math.cos(q) * (R - 22), 19, a === 'K' ? '#e9785f' : '#d6e4d2'); } c.fillStyle = '#f0c24a'; c.beginPath(); c.moveTo(0, -13); c.lineTo(7, 9); c.lineTo(0, 4); c.lineTo(-7, 9); c.fill(); c.restore(); yz(String(Math.round(der) % 360).padStart(3, '0'), w - 26, -h + 18, 20, '#f3f6ee'); });
    /* durum */ ek(4, (w, h) => { yz('SİSTEM', 0, -h + 16, 16, '#9fb3a4'); [['GÖVDE', can > 0.6 ? 'SAĞLAM' : can > 0.3 ? 'HASARLI' : 'AĞIR', can > 0.6 ? 0 : can > 0.3 ? 1 : 2], ['MOTOR', can > 0.35 ? 'İYİ' : 'DUMAN', can > 0.35 ? 0 : 2], ['TIRMANIŞ', `${dik >= 0 ? '+' : '−'}${Math.abs(dik).toFixed(0)} m/sn`, dik < -9 && y < 60 ? 2 : 0]].forEach(([a, n, r], i) => { yz(a, -w + 16, -20 + i * 32, 18, '#7d9184', 'left'); yz(n, w - 16, -20 + i * 32, 19, ['#8fe0a8', '#e2b04a', '#e0604c'][r], 'right'); }); });
    this.doku.needsUpdate = true;
  }
}

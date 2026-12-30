/* ============================================================
   Pusula.js — ALTTAKİ YÖN ŞERİDİ

   Ekranın dibinde soldan sağa kayan pusula: her 5 derecede ince,
   15'te uzun çizgi ve derece; sekiz yönün Türkçe kısaltması
   (K, KD, D, GD, G, GB, B, KB). Tam ortada baktığın derece durur.
   Şeritte ayrıca görev yeri (uzaklığıyla), haritaya koyduğun
   işaretler, gösterdiğin düşmanlar ve üstüne gelen ateşin yönü
   görünür. Araçta ve uçakta kameranın baktığı yönü izler.
   ============================================================ */
import * as THREE from 'three';
import { el, kistir } from '../core/Utils.js';
import { MOBIL } from '../core/Donanim.js';

const YON = { 0: 'K', 45: 'KD', 90: 'D', 135: 'GD', 180: 'G', 225: 'GB', 270: 'B', 315: 'KB' }, UZUN = { 0: 'Kuzey', 45: 'Kuzeydoğu', 90: 'Doğu', 135: 'Güneydoğu', 180: 'Güney', 225: 'Güneybatı', 270: 'Batı', 315: 'Kuzeybatı' };
const GEN = 720, YUK = 46, ACI = 112, F = '"Saira Condensed","Arial Narrow",Arial', V = new THREE.Vector3(), RENK = { gorev: '#ffd36b', isaret: '#ffffff', dusman: '#ff6a4a', dost: '#8fc7ff', kirmizi: '#ff6a4a', mavi: '#7fc0ff', yesil: '#9fe07f', sari: '#ffd36b' };

export class Pusula {
  constructor(cephe, kok) { this.c = cephe; this.t = el('canvas', { id: 'pusula', role: 'img', 'aria-label': 'Yön şeridi' }); kok.append(this.t); this.g = this.t.getContext('2d'); this.ates = []; this.der = 0; this._im = ''; }
  /** Üstüne gelen ateşin yönü: kısa süre kızarır. */
  vuruldu(x, z) { this.ates.push({ x, z, t: 1 }); if (this.ates.length > 6) this.ates.shift(); }
  static derece(dx, dz) { return ((Math.atan2(dx, -dz) * 180 / Math.PI) % 360 + 360) % 360; }
  _nokta(x, z, o) { return Pusula.derece(x - o.x, z - o.z); }
  guncelle(dt) {
    const c = this.c, kam = c.motor.kamera; kam.getWorldDirection(V); if (V.x * V.x + V.z * V.z > 1e-4) this.der = Pusula.derece(V.x, V.z); for (const a of this.ates) a.t -= dt * 0.55; this.ates = this.ates.filter((a) => a.t > 0);
    if ((this._s = (this._s ?? 0) - dt) > 0) return; this._s = 1 / 45; const o = kam.position, L = []; const h = c.hedefIsareti?.hedef; if (h) L.push([this._nokta(h.x, h.z, o), 'gorev', Math.round(Math.hypot(h.x - o.x, h.z - o.z))]);
    for (const e of c.harita?.isaretler ?? []) L.push([this._nokta(e.x, e.z, o), e.renk ?? 'isaret', 0]); for (const e of c.isaretliDusmanlar?.() ?? []) L.push([this._nokta(e.x, e.z, o), 'dusman', 0]);
    const im = this.der.toFixed(1) + L.map((q) => q[0].toFixed(0) + q[1] + q[2]).join() + this.ates.map((a) => a.t.toFixed(1)).join(); if (im === this._im) return; this._im = im; this._ciz(L, o);
  }
  _ciz(L, o) {
    const k = Math.min(devicePixelRatio || 1, 2), W = Math.min(GEN, innerWidth * 0.62), t = this.t, w = Math.round(W * k), h = Math.round(YUK * k); if (t.width !== w || t.height !== h) { t.width = w; t.height = h; t.style.width = W + 'px'; t.style.height = YUK + 'px'; } const g = this.g; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, YUK); const M = W / 2, p = W / ACI, sl = (u) => kistir((1 - Math.abs(u) / M) * 2.4, 0, 1), fark = (a) => ((a - this.der + 540) % 360) - 180;
    /* zemin: uçlara doğru silinen ince karartı */ const z = g.createLinearGradient(0, 0, W, 0); z.addColorStop(0, 'rgba(6,9,8,0)'); z.addColorStop(0.18, 'rgba(6,9,8,.5)'); z.addColorStop(0.82, 'rgba(6,9,8,.5)'); z.addColorStop(1, 'rgba(6,9,8,0)'); g.fillStyle = z; g.fillRect(0, 12, W, 30);
    for (const a of this.ates) { const u = fark(this._nokta(a.x, a.z, o)) * p, q = kistir(u, -M + 24, M - 24), y = g.createRadialGradient(M + q, 27, 0, M + q, 27, 74); y.addColorStop(0, `rgba(255,70,40,${0.62 * a.t})`); y.addColorStop(1, 'rgba(255,70,40,0)'); g.fillStyle = y; g.fillRect(0, 12, W, 30); }
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 3; const bas = Math.ceil((this.der - ACI / 2) / 5) * 5;
    for (let d = bas; d <= this.der + ACI / 2; d += 5) { const n = ((d % 360) + 360) % 360, u = (d - this.der) * p, x = M + u, s = sl(u), on = n % 15 === 0, yon = YON[n], yakin = Math.abs(u) < 44; if (s <= 0) continue; g.globalAlpha = s * (yon ? 1 : on ? 0.85 : 0.5); g.fillStyle = yon === 'K' ? '#ff8b6a' : '#f3f5ee'; g.fillRect(x - (yon ? 1 : 0.6), 13, yon ? 2 : 1.2, yon ? 9 : on ? 7 : 4); if (!on || yakin) continue; if (yon) { g.font = `700 ${yon.length > 1 ? 16 : 19}px ${F}`; g.fillText(yon, x, 39); } else { g.font = `500 13px ${F}`; g.fillStyle = '#c9cfc6'; g.fillText(String(n).padStart(3, '0'), x, 37); } }
    /* işaretler */ for (const [a, tur, m] of L) { const u = fark(a) * p, dis = Math.abs(u) > M - 26, x = M + kistir(u, -M + 22, M - 22), r = RENK[tur] ?? tur; g.globalAlpha = dis ? 0.75 : 1; g.fillStyle = r; g.beginPath(); if (dis) { const s = Math.sign(u); g.moveTo(x + s * 7, 7); g.lineTo(x - s * 3, 2); g.lineTo(x - s * 3, 12); } else if (tur === 'dusman') { g.moveTo(x, 12); g.lineTo(x - 5, 3); g.lineTo(x + 5, 3); } else { g.moveTo(x, 1); g.lineTo(x + 5, 6.5); g.lineTo(x, 12); g.lineTo(x - 5, 6.5); } g.fill(); if (m && !dis && Math.abs(u) > 44) { g.font = `600 12px ${F}`; g.textAlign = 'left'; g.fillText(m + ' m', x + 9, 11); g.textAlign = 'center'; } }
    /* orta: baktığın derece ve yön */ g.globalAlpha = 1; const d = Math.round(this.der) % 360, y8 = Math.round(d / 45) * 45 % 360; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(M, 21); g.lineTo(M - 4.5, 13); g.lineTo(M + 4.5, 13); g.fill(); g.font = `700 21px ${F}`; g.fillText(String(d).padStart(3, '0'), M, 41); const f8 = Math.abs(((d - y8 + 540) % 360) - 180); g.globalAlpha = kistir(1.4 - f8 / 16, 0.45, 1); g.font = `700 14px ${F}`; g.fillStyle = y8 === 0 ? '#ff8b6a' : '#e9c46a'; g.textAlign = 'left'; g.fillText(YON[y8], M + 21, 40); g.globalAlpha = 1; g.shadowBlur = 0; this.t.setAttribute('aria-label', `${UZUN[y8]}, ${d} derece`); this.t.classList.toggle('mobil', MOBIL);
  }
}

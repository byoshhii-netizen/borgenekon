/* ============================================================
   SehirHarita.js — BÜYÜK ŞEHİRLERİN HARİTASI

   Küçük harita, büyük harita ve komuta masası buradan çizer.
   Uzaktan bir kez boyanmış genel görünüm, yaklaşınca sokak sokak,
   yapı yapı çizim. Mahalle ve sokak adları gerçek haritadan gelir.
   ============================================================ */
import { KARO } from './SehirVeri.js';

const ALAN = ['#4c5a38', '#3d4b2c', '#23414b', '#a8976b', '#46523a', '#55663a', '#55564e', '#4f5049', '#555a37', null, '#77766a', '#77766a'], YOL = ['#e6c98a', '#e2d3a6', '#dcd6c2', '#cfcabb', '#aeab9d', '#8c8a7e', '#7d7b70', '#7f6f55', '#2c2c2a', '#93a3a0', '#23414b', '#77766a'];

export class SehirHarita {
  constructor(M) { this.M = M; }
  _taban(s) {
    if (s.hTaban) return s.hTaban; const K = s.kot, a = document.createElement('canvas'); a.width = K.nx; a.height = K.nz; const g = a.getContext('2d'), I = g.createImageData(K.nx, K.nz), v = K.v; for (let k = 0; k < K.nz; k++) for (let i = 0; i < K.nx; i++) { const h = k * K.nx + i, e = (v[k * K.nx + Math.min(K.nx - 1, i + 1)] - v[k * K.nx + Math.max(0, i - 1)] + v[Math.min(K.nz - 1, k + 1) * K.nx + i] - v[Math.max(0, k - 1) * K.nx + i]) / K.ad, t = Math.max(0.55, Math.min(1.4, 1 + e * 1.1)), y = Math.min(1, Math.max(0, v[h] / 220)); I.data.set([(66 + y * 34) * t, (72 + y * 24) * t, (54 + y * 14) * t, 255], h * 4); } g.putImageData(I, 0, 0);
    const S = s.sdf, b = document.createElement('canvas'); b.width = S.nx; b.height = S.nz; const q = b.getContext('2d'), J = q.createImageData(S.nx, S.nz); for (let i = 0; i < S.v.length; i++) { const d = S.v[i], u = Math.min(1, Math.max(0, (2 - d) / 6)), de = Math.min(1, Math.max(0, -d / 90)); J.data.set([44 - de * 20, 84 - de * 30, 94 - de * 28, u * 255], i * 4); } q.putImageData(J, 0, 0); return (s.hTaban = [a, b]);
  }
  /** Bütün şehir tek resimde: 8 metre bir piksel. */
  _genel(s) {
    if (s.hGenel) return s.hGenel; const o = 1 / 8, c = document.createElement('canvas'); c.width = (s.xMax - s.xMin) * o; c.height = (s.zMax - s.zMin) * o; const g = c.getContext('2d'); g.scale(o, o); g.translate(-s.xMin, -s.zMin); g.lineCap = g.lineJoin = 'round'; for (const a of s.alan) if (ALAN[a.t]) { g.fillStyle = ALAN[a.t]; this._cok(g, a.P, 0, a.P.length); } g.fillStyle = 'rgba(176,168,148,.85)'; for (let b = 0; b < s.n; b++) { const i = b * 4; if (s.hasar[b] < 255) g.fillRect(s.kutu[i], s.kutu[i + 1], s.kutu[i + 2] - s.kutu[i], s.kutu[i + 3] - s.kutu[i + 1]); }
    for (let t = 6; t >= 0; t--) { g.strokeStyle = YOL[t]; for (const y of s.yol) if (y.s === t && t < 6 && !y.tunel) { g.lineWidth = Math.max(t < 2 ? 22 : t < 4 ? 12 : 5, y.gen); this._ciz(g, y.P); } } return (s.hGenel = c);
  }
  _cok(g, P, a, b) { g.beginPath(); for (let i = a; i < b; i += 2) i > a ? g.lineTo(P[i], P[i + 1]) : g.moveTo(P[i], P[i + 1]); g.closePath(); g.fill(); }
  _ciz(g, P) { g.beginPath(); for (let i = 0; i < P.length; i += 2) i ? g.lineTo(P[i], P[i + 1]) : g.moveTo(P[i], P[i + 1]); g.stroke(); }

  /** g dünya x o ölçeğindedir; G görünen dünya dikdörtgeni. */
  zemin(g, o, G, kaba = false) {
    for (const s of this.M.S) {
      const x0 = Math.max(G.x0, s.xMin), x1 = Math.min(G.x1, s.xMax), z0 = Math.max(G.z0, s.zMin), z1 = Math.min(G.z1, s.zMax); if (x0 >= x1 || z0 >= z1) continue;
      g.save(); g.scale(o, o); g.beginPath(); g.rect(s.xMin, s.zMin, s.xMax - s.xMin, s.zMax - s.zMin); g.clip(); g.imageSmoothingEnabled = true; const T = this._taban(s), W = s.xMax - s.xMin, D = s.zMax - s.zMin; g.drawImage(T[0], s.xMin, s.zMin, W, D);
      if (o < 0.55 || kaba) g.drawImage(this._genel(s), s.xMin, s.zMin, W, D);
      else {
        const i0 = Math.max(0, Math.floor((x0 - s.xMin) / KARO)), i1 = Math.min(s.kx - 1, Math.floor((x1 - s.xMin) / KARO)), k0 = Math.max(0, Math.floor((z0 - s.zMin) / KARO)), k1 = Math.min(s.kz - 1, Math.floor((z1 - s.zMin) / KARO)), A = new Set(), Y = new Set(), B = []; for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const n = i + k * s.kx; for (const a of s.karoA.get(n) ?? []) A.add(a); for (const y of s.karoY.get(n) ?? []) Y.add(y); B.push(...(s.karoB.get(n) ?? [])); }
        for (const a of [...A].map((n) => s.alan[n]).sort((p, q) => q.b - p.b)) if (ALAN[a.t]) { g.fillStyle = ALAN[a.t]; this._cok(g, a.P, 0, a.P.length); } g.lineCap = g.lineJoin = 'round'; const L = [...Y].map((n) => s.yol[n]).sort((p, q) => q.s - p.s); g.strokeStyle = 'rgba(14,16,12,.55)'; if (o > 1) for (const y of L) if (y.s < 6) { g.lineWidth = Math.max(y.gen, 2 / o) + 2 / o; this._ciz(g, y.P); } for (const y of L) { g.strokeStyle = YOL[y.s]; g.lineWidth = Math.max(y.gen, (y.s < 4 ? 2.2 : 1.1) / o); this._ciz(g, y.P); }
        for (const b of B) { const yi = s.hasar[b] >= 255; g.fillStyle = yi ? '#3b2f28' : s.tur[b] === 5 ? '#c9d3b8' : s.tur[b] > 3 && s.tur[b] < 9 ? '#c2a98a' : '#b3ab98'; this._cok(g, s.P, s.bas[b] * 2, s.bas[b + 1] * 2); if (o > 1.6) { g.strokeStyle = 'rgba(22,20,16,.6)'; g.lineWidth = 0.9 / o; g.stroke(); } }
      }
      g.drawImage(T[1], s.xMin, s.zMin, W, D); g.restore();
    }
  }
  /** Mahalle, cadde ve sokak adları. */
  yazi(g, o, k, G, font) {
    for (const s of this.M.S) {
      if (G.x1 < s.xMin || G.x0 > s.xMax || G.z1 < s.zMin || G.z0 > s.zMax) continue; g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const dolu = [], sig = (x, y, w, h) => { for (const d of dolu) if (Math.abs(d[0] - x) < (d[2] + w) / 2 && Math.abs(d[1] - y) < (d[3] + h) / 2) return false; dolu.push([x, y, w, h]); return true; }, bas = (t, x, y, b, r, a = 0, ag = 600) => { g.font = `${ag} ${b * k}px ${font}`; const w = g.measureText(t).width + 10 * k; if (!sig(x, y, Math.abs(Math.cos(a)) * w + 8 * k, b * 1.5 * k + Math.abs(Math.sin(a)) * w)) return; g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 3.4 * k; g.strokeStyle = 'rgba(8,10,8,.82)'; g.strokeText(t, 0, 0); g.fillStyle = r; g.fillText(t, 0, 0); g.restore(); };
      if (o < 0.12 * k) bas(s.ad.toLocaleUpperCase('tr-TR'), (s.xMin + s.xMax) / 2 * o, (s.zMin + s.zMax) / 2 * o, 26, '#fff', 0, 800);
      for (const [n, x, z, on] of [...s.yerler].sort((a, b) => a[3] - b[3])) if (o > [0.03, 0.10, 0.24][on] * k && x > G.x0 && x < G.x1 && z > G.z0 && z < G.z1) bas(s.adlar[n], x * o, z * o, [19, 15, 13][on], on ? '#e9e4d3' : '#ffffff', 0, on ? 600 : 750);
      if (o > 0.9 * k) { const gor = new Set(), i0 = Math.max(0, Math.floor((G.x0 - s.xMin) / KARO)), i1 = Math.min(s.kx - 1, Math.floor((G.x1 - s.xMin) / KARO)), k0 = Math.max(0, Math.floor((G.z0 - s.zMin) / KARO)), k1 = Math.min(s.kz - 1, Math.floor((G.z1 - s.zMin) / KARO)), L = []; for (let q = k0; q <= k1; q++) for (let i = i0; i <= i1; i++) { for (const n of s.karoY.get(i + q * s.kx) ?? []) { const y = s.yol[n]; if (y.ad < 0 || gor.has(n) || y.s > (o > 2 * k ? 6 : 3)) continue; gor.add(n); L.push(y); } if (o > 1.6 * k) for (const b of s.karoB.get(i + q * s.kx) ?? []) if (s.adNo[b] >= 0) bas(s.adlar[s.adNo[b]], (s.kutu[b * 4] + s.kutu[b * 4 + 2]) / 2 * o, (s.kutu[b * 4 + 1] + s.kutu[b * 4 + 3]) / 2 * o, 12, '#ffe3b8'); } for (const y of L.sort((a, b) => a.s - b.s)) { const P = y.P; let en = 0, eu = 0; for (let i = 0; i + 3 < P.length; i += 2) { const u = Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]); if (u > eu) { eu = u; en = i; } } const a = Math.atan2(P[en + 3] - P[en + 1], P[en + 2] - P[en]); bas(s.adlar[y.ad], (P[en] + P[en + 2]) / 2 * o, (P[en + 1] + P[en + 3]) / 2 * o, y.s < 4 ? 13 : 11.5, '#f4f0e2', Math.abs(a) > Math.PI / 2 ? a + Math.PI : a, 550); } }
      g.restore();
    }
  }
  /** Harita verisinin sahibi: lisans gereği haritada yazar. */
  get kaynak() { return this.M.S.some((s) => s.kaynak) ? '© OpenStreetMap katkıcıları' : ''; }
}

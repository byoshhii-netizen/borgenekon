/* ============================================================
   arazi.js — SUNUCUNUN BİLDİĞİ HARİTA

   harita.bin oyunun kendi dünyasından çıkarılmış kayıttır: iki
   metrelik her gözde yerin kotu, üstündeki engelin boyu, geçilip
   geçilmediği. NPC bununla yol bulur, siper seçer, duvarın
   arkasını göremez. Yapılar değişince kayıt yeniden çıkarılır.
   ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');

class Arazi {
  constructor(dosya = path.join(__dirname, 'harita.bin')) {
    const b = zlib.gunzipSync(fs.readFileSync(dosya)); if (b.toString('latin1', 0, 4) !== 'BGHR') throw new Error('harita kaydı bozuk'); this.x0 = b.readInt16LE(4); this.z0 = b.readInt16LE(6); this.n = b.readUInt16LE(8); const W = this.W = b.readUInt16LE(10), H = this.H = b.readUInt16LE(12), N = W * H; let o = 14, t = 0; this.yer = new Int16Array(N); for (let i = 0; i < N; i++) { t = (t + b.readInt16LE(o)) << 16 >> 16; this.yer[i] = t; o += 2; } this.en = new Uint8Array(b.subarray(o, o + N)); this.gec = new Uint8Array(b.subarray(o + N, o + 2 * N));
    /* kaba ızgara: yol arama dört metrede yapılır */ const w = this.w = W >> 1, h = this.h = H >> 1; this.kaba = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let k = 0, a = 0; for (const q of [0, 1, W, W + 1]) { const v = this.gec[j * 2 * W + i * 2 + q]; if (v === 1) k++; else if (v === 2) a++; } this.kaba[j * w + i] = k >= 3 ? 255 : k * 3 + a; }
    this.g = new Float32Array(w * h); this.f = new Int32Array(w * h); this.damga = new Uint32Array(w * h); this.no = 0;
  }
  ic(x, z) { const i = (x - this.x0) / this.n | 0, j = (z - this.z0) / this.n | 0; return i < 0 || j < 0 || i >= this.W || j >= this.H ? -1 : j * this.W + i; }
  kapali(x, z) { const a = this.ic(x, z); return a < 0 || this.gec[a] === 1; }
  y(x, z) { const X = Math.max(0, Math.min(this.W - 1.001, (x - this.x0) / this.n - 0.5)), Z = Math.max(0, Math.min(this.H - 1.001, (z - this.z0) / this.n - 0.5)), i = X | 0, j = Z | 0, u = X - i, v = Z - j, a = j * this.W + i, Y = this.yer; return ((Y[a] * (1 - u) + Y[a + 1] * u) * (1 - v) + (Y[a + this.W] * (1 - u) + Y[a + this.W + 1] * u) * v) / 50; }
  /** İki nokta birbirini görür mü? Uçlardaki ikişer metreye bakılmaz. */
  gorur(x0, y0, z0, x1, y1, z1) { const dx = x1 - x0, dz = z1 - z0, u = Math.hypot(dx, dz); if (u < 3) return true; const n = Math.ceil(u / 1.7); for (let i = 1; i < n; i++) { const t = i / n; if (t * u < 1.9 || (1 - t) * u < 1.9) continue; const a = this.ic(x0 + dx * t, z0 + dz * t); if (a < 0) return false; if (this.yer[a] / 50 + this.en[a] * 0.1 > y0 + (y1 - y0) * t + 0.05) return false; } return true; }
  /** Düz yürünür mü? */
  yurunur(x0, z0, x1, z1) { const u = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(u); for (let i = 1; i <= n; i++) if (this.kapali(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; }
  /** Yakındaki boş göz. */
  bosYer(x, z, R = 12) { if (!this.kapali(x, z)) return [x, z]; for (let r = 2; r <= R; r += 2) for (let i = 0; i < 12; i++) { const a = i * 0.5236 + r, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (!this.kapali(X, Z)) return [X, Z]; } return null; }
  /** Tehdide karşı siper: hemen önünde mermi tutan bir şey olan boş göz. @returns {{x,z,alcak}|null} */
  siper(x, z, tx, tz, R, dolu) {
    let en = null, eb = 1e9; for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) { const u = Math.hypot(i, j); if (u > R) continue; const X = x + i, Z = z + j, a = this.ic(X, Z); if (a < 0 || this.gec[a] === 1) continue; const dx = tx - X, dz = tz - Z, d = Math.hypot(dx, dz) || 1; if (d < 14) continue; let h = 0; for (const q of [1.6, 2.6]) { const b = this.ic(X + dx / d * q, Z + dz / d * q); if (b >= 0) h = Math.max(h, this.en[b]); } if (h < 7) continue; if (dolu?.(X, Z)) continue; const p = u + (h > 17 ? 5 : 0) + Math.abs(d - Math.hypot(tx - x, tz - z)) * 0.25 + Math.random() * 2.5; if (p < eb) { eb = p; en = { x: X, z: Z, alcak: h <= 17 }; } } return en;
  }
  /** A*: dört metrelik ızgarada. @returns {number[][]|null} sadeleşmiş yol */
  yol(x0, z0, x1, z1, enCok = 90000) {
    const { w, h, kaba, g, f, damga } = this, D = this.n * 2, K = (x, z) => { let i = (x - this.x0) / D | 0, j = (z - this.z0) / D | 0; for (let r = 0; r < 7; r++) for (let q = -r; q <= r; q++) for (let s = -r; s <= r; s++) { const a = i + q, b = j + s; if (a >= 0 && b >= 0 && a < w && b < h && kaba[b * w + a] !== 255) return b * w + a; } return -1; }, A = K(x0, z0), B = K(x1, z1); if (A < 0 || B < 0) return null; const no = ++this.no, bx = B % w, bz = B / w | 0, H = (a) => { const p = Math.abs(a % w - bx), q = Math.abs((a / w | 0) - bz); return (p > q ? p + q * 0.414 : q + p * 0.414); };
    const Q = [], P = []; const it = (v, p) => { let i = Q.length; Q.push(v); P.push(p); while (i) { const u = (i - 1) >> 1; if (P[u] <= p) break; Q[i] = Q[u]; P[i] = P[u]; i = u; } Q[i] = v; P[i] = p; }, al = () => { const r = Q[0], v = Q.pop(), p = P.pop(), n = Q.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && P[c + 1] < P[c]) c++; if (P[c] >= p) break; Q[i] = Q[c]; P[i] = P[c]; i = c; } Q[i] = v; P[i] = p; } return r; };
    damga[A] = no; g[A] = 0; f[A] = -1; it(A, H(A)); let k = 0, bul = false; const KOM = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]; while (Q.length && k++ < enCok) { const a = al(); if (a === B) { bul = true; break; } const i = a % w, j = a / w | 0; for (const [p, q, u] of KOM) { const I = i + p, J = j + q; if (I < 0 || J < 0 || I >= w || J >= h) continue; const b = J * w + I, c = kaba[b]; if (c === 255 || p && q && (kaba[j * w + I] === 255 || kaba[J * w + i] === 255)) continue; const G = g[a] + u * (1 + c * 0.35); if (damga[b] === no && g[b] <= G) continue; damga[b] = no; g[b] = G; f[b] = a; it(b, G + H(b) * 1.15); } }
    if (!bul) return null; const L = []; for (let a = B; a >= 0; a = f[a]) L.push([this.x0 + (a % w + 0.5) * D, this.z0 + ((a / w | 0) + 0.5) * D]); L.reverse(); /* görünen noktaya kestir */ const S = [L[0]]; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 14); while (j > i + 1 && !this.yurunur(L[i][0], L[i][1], L[j][0], L[j][1])) j--; S.push(L[j]); i = j; } return S;
  }
}
module.exports = { Arazi };

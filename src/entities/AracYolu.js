/* ============================================================
   AracYolu.js — ARAÇLARIN YOL BULMASI

   Yaya haritası (YolAgi) 1 m'lik geçitten geçen bir yol verir;
   tır oradan geçemez. Burada bütün dünya 3 m'lik gözlere
   bölünür, her göze en geniş aracın payı kadar boşluk şartı
   konur. Asfalt ucuz, bozkır pahalı, yamaç yasaktır.

   Arama karelere bölünür: kare başına en çok 2200 göz açılır,
   uzun bir yol birkaç karede hazır olur ve oyun hiç durmaz.
   ============================================================ */
import * as THREE from 'three';
import { DUNYA } from '../world/Terrain.js';

const H = 3, X0 = DUNYA.xMin + 24, Z0 = DUNYA.zMin + 48, NX = Math.floor((DUNYA.xMax - DUNYA.xMin - 48) / H), NZ = Math.floor((DUNYA.zMax - DUNYA.zMin - 96) / H), N = NX * NZ;
const KOMSU = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

export class AracYolu {
  constructor(dunya) { this.D = dunya; this.kuruldu = false; this.sira = []; }

  kur() {
    const D = this.D, A = D.arazi, t = performance.now(), c = this.c = new Float32Array(N).fill(2.1), y = this.y = new Float32Array(N);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) y[j * NX + i] = A.yukseklik(X0 + (i + 0.5) * H, Z0 + (j + 0.5) * H);
    for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i, e = Math.hypot(y[k + 1] - y[k - 1], y[k + NX] - y[k - NX]) / (2 * H); if (e > 0.62) c[k] = 0; else c[k] += e * 7; }
    for (let i = 0; i < NX; i++) c[i] = c[(NZ - 1) * NX + i] = 0; for (let j = 0; j < NZ; j++) c[j * NX] = c[j * NX + NX - 1] = 0;
    /* yollar */
    const Y = [...(D.ulke?.yolAlanlari ?? []), ...(D.kasaba?.yolAlanlari ?? []), ...(D.havalimani?.yolAlanlari ?? []), ...(D.devlet ?? []).filter((s) => !s.akgol).flatMap((s) => s.yolAlanlari ?? [])];
    for (const o of Y) { const r = Math.hypot(o.yarimG, o.yarimD); this._gez(o.x - r, o.x + r, o.z - r, o.z + r, (k, x, z) => { const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) <= o.yarimG + 0.6 && Math.abs(dx * o.s + dz * o.c) <= o.yarimD + 1 && c[k]) c[k] = Math.min(c[k], 1); }); }
    this.taban = c.slice(); this.engel = new Uint8Array(N); this._engeller(D.carpisanlar, null); this.kuruldu = true; this.sureMs = performance.now() - t;
  }
  _gez(x0, x1, z0, z1, f) { const a = Math.max(0, Math.floor((x0 - X0) / H)), b = Math.min(NX - 1, Math.floor((x1 - X0) / H)), p = Math.max(0, Math.floor((z0 - Z0) / H)), q = Math.min(NZ - 1, Math.floor((z1 - Z0) / H)); for (let j = p; j <= q; j++) for (let i = a; i <= b; i++) f(j * NX + i, X0 + (i + 0.5) * H, Z0 + (j + 0.5) * H); }
  /** Engel kutularını gözlere işler; alan verilirse yalnız orası yenilenir. */
  _engeller(L, alan) {
    const PAY = 1.75, E = this.engel; if (alan) this._gez(alan[0], alan[1], alan[2], alan[3], (k) => { E[k] = 0; });
    for (const k of L) {
      if (k.pasif || k.kapi || !k.min) continue; if (alan && (k.max.x < alan[0] - 3 || k.min.x > alan[1] + 3 || k.max.z < alan[2] - 3 || k.min.z > alan[3] + 3)) continue; if (k.max.x - k.min.x > 400) continue;
      const s = k.aciY !== undefined ? Math.sin(k.aciY) : 0, c = k.aciY !== undefined ? Math.cos(k.aciY) : 1, mx = k.mx ?? (k.min.x + k.max.x) / 2, mz = k.mz ?? (k.min.z + k.max.z) / 2, yx = k.yx ?? (k.max.x - k.min.x) / 2, yz = k.yz ?? (k.max.z - k.min.z) / 2;
      this._gez(k.min.x - PAY, k.max.x + PAY, k.min.z - PAY, k.max.z + PAY, (i, x, z) => { if (E[i]) return; if (alan && (x < alan[0] || x > alan[1] || z < alan[2] || z > alan[3])) return; const y = this.y[i]; if (k.max.y < y + 0.42 || k.min.y > y + 3.3) return; const dx = x - mx, dz = z - mz, ex = Math.max(0, Math.abs(c * dx - s * dz) - yx), ez = Math.max(0, Math.abs(s * dx + c * dz) - yz); if (ex * ex + ez * ez < PAY * PAY) E[i] = 1; });
    }
  }
  /** Yıkılan ya da onarılan yapının çevresi. */
  alanTazele(x0, x1, z0, z1) { if (this.kuruldu) this._engeller(this.D.carpisanlar, [x0, x1, z0, z1]); }

  goz(x, z) { const i = Math.floor((x - X0) / H), j = Math.floor((z - Z0) / H); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }
  acik(k) { return k >= 0 && this.c[k] > 0 && !this.engel[k]; }
  mer(k) { return [X0 + (k % NX + 0.5) * H, Z0 + (Math.floor(k / NX) + 0.5) * H]; }
  /** Noktaya en yakın geçilebilir göz. */
  yakin(x, z, r = 9) { const k = this.goz(x, z); if (this.acik(k)) return k; let en = -1, u = 1e9; const ci = Math.floor((x - X0) / H), cj = Math.floor((z - Z0) / H); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = ci + i, b = cj + j; if (a < 1 || b < 1 || a >= NX - 1 || b >= NZ - 1) continue; const q = b * NX + a, d = i * i + j * j; if (d < u && this.acik(q)) { u = d; en = q; } } return en; }

  /** Arama ister; `bitti(yol|null)` ileride çağrılır. */
  ara(x0, z0, x1, z1, bitti, duranlar = null) { if (!this.kuruldu) this.kur(); const is = { ek: duranlar ? this._ek(duranlar) : null, a: this.yakin(x0, z0), b: this.yakin(x1, z1, 14), bitti, son: [x1, z1] }; this.sira.push(is); return is; }
  /** Park etmiş araçların kapladığı gözler. */
  _ek(L) { const S = new Set(); for (const a of L) { const s = Math.sin(a.yaw), c = Math.cos(a.yaw), r = a.T.d / 2 + 3; this._gez(a.p.x - r, a.p.x + r, a.p.z - r, a.p.z + r, (k, x, z) => { const dx = x - a.p.x, dz = z - a.p.z; if (Math.abs(dx * c - dz * s) < a.T.g / 2 + 1.5 && Math.abs(dx * s + dz * c) < a.T.d / 2 + 1.5) S.add(k); }); } return S.size ? S : null; }
  iptal(is) { const i = this.sira.indexOf(is); if (i >= 0) this.sira.splice(i, 1); }
  guncelle() {
    const is = this.sira[0]; if (!is) return; if (is.a < 0 || is.b < 0) { this.sira.shift(); is.bitti(null); return; }
    const G = this._g ??= new Float32Array(N), D = this._d ??= new Int32Array(N), U = this._u ??= new Uint8Array(N);
    if (!is.H) { G.fill(1e9); U.fill(0); is.H = [[0, is.a]]; G[is.a] = 0; D[is.a] = -1; is.bx = is.b % NX; is.bj = Math.floor(is.b / NX); is.ax = is.a % NX; is.aj = Math.floor(is.a / NX); }
    const Q = is.H, c = this.c, E = this.engel; let n = 2600; const son = performance.now() + 2.2;      /* karede en çok iki milisaniye */
    while (Q.length && n-- > 0) {
      if ((n & 63) === 0 && performance.now() > son) return;
      const [, k] = cikar(Q); if (U[k]) continue; U[k] = 1; if (k === is.b) { this.sira.shift(); is.bitti(this._yol(D, k, is.son)); return; }
      const i = k % NX, j = (k / NX) | 0; for (const [a, b, u] of KOMSU) { const q = k + a + b * NX; if (U[q] || !c[q] || E[q] || is.ek?.has(q) && q !== is.b && (Math.abs(i + a - is.ax) > 2 || Math.abs(j + b - is.aj) > 2)) continue; /* yanında park etmiş araç varken yerinden çıkabilsin */ if (a && b && (E[k + a] || E[k + b * NX] || !c[k + a] || !c[k + b * NX])) continue; /* duvar dibi biraz pahalı: ortadan gitsin */ const dip = E[q + 1] || E[q - 1] || E[q + NX] || E[q - NX] ? 1.1 : 0, g = G[k] + u * (c[q] + dip); if (g < G[q]) { G[q] = g; D[q] = k; ekle(Q, [g + Math.hypot(i + a - is.bx, j + b - is.bj), q]); } }
    }
    if (!Q.length) { this.sira.shift(); is.bitti(null); }
  }
  _yol(D, k, son) {
    const L = []; while (k >= 0) { L.push(this.mer(k)); k = D[k]; } L.reverse(); if (this.acik(this.goz(son[0], son[1]))) L.push(son);
    /* köşeleri yumuşat: iki tur ortalama, açık göz şartıyla */
    for (let t = 0; t < 3; t++) for (let i = 1; i < L.length - 1; i++) { const x = (L[i - 1][0] + L[i][0] * 2 + L[i + 1][0]) / 4, z = (L[i - 1][1] + L[i][1] * 2 + L[i + 1][1]) / 4; if (this.acik(this.goz(x, z))) L[i] = [x, z]; } return L.map(([x, z]) => new THREE.Vector3(x, 0, z));
  }
}
function ekle(Q, e) { let i = Q.push(e) - 1; while (i > 0) { const p = (i - 1) >> 1; if (Q[p][0] <= e[0]) break; Q[i] = Q[p]; i = p; } Q[i] = e; }
function cikar(Q) { const b = Q[0], e = Q.pop(); if (!Q.length) return b; let i = 0; const n = Q.length; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && Q[c + 1][0] < Q[c][0]) c++; if (Q[c][0] >= e[0]) break; Q[i] = Q[c]; i = c; } Q[i] = e; return b; }

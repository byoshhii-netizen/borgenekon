/* ============================================================
   Kaporta.js — SAC GÖVDE

   Araç gövdesi kutu dizerek değil, boydan boya değişen kesitle
   çekilir: eşik, bombeli yan sac, yuvarlak omuz, bombeli tavan.
   Her kesit ölçüsü boy (z) boyunca birkaç noktadan verilir, arası
   yumuşak bağlanır. Cam, kapı aralığı, çıta, marşpiyel aynı yüzeyin
   üstüne oturur; bu yüzden kıvrımı izler, havada durmaz.

   q: kesit çevresindeki yer. -1 sağ eşik, 0 tavan ortası, 1 sol eşik.
      |q| 1-0,5 yan sac, 0,5-0,3 omuz, 0,3-0 üst.
   ============================================================ */
import * as THREE from 'three';

/** Yol kenarında duran araçlar daha seyrek ızgarayla çizilir (tek ağda onlarcası var). */
export const AYRINTI = { sade: false, saydam: null };
/* Saydam camlı gövde: cam, sacın önünde levha değil sacdaki gerçek
   boşluktur. Çizim iki kez koşar: önce yalnız camların yeri toplanır,
   sonra sac o yerlerden delinerek çizilir. Yer listesi tip başına bir
   kez çıkar. */
const DELIKLER = new Map(), BOS = new Proxy({}, { get: () => () => BOS });
export function camliCiz(ad, K, ciz) {
  const eski = AYRINTI.saydam; try { let L = DELIKLER.get(ad); if (!L) { L = []; AYRINTI.saydam = { hal: 'topla', L, i: 0 }; ciz(BOS, true); DELIKLER.set(ad, L); } AYRINTI.saydam = { hal: 'ciz', L, i: 0 }; ciz(K, false); } finally { AYRINTI.saydam = eski; }
}
/** Dışbükey çokgenden dışbükey deliği çıkarır; kalan dışbükey parçalar. */
function cikar(P, D) {
  const out = []; let ic = P; const n = D.length; for (let i = 0; i < n && ic.length > 2; i++) { const [ax, ay] = D[i], [bx, by] = D[(i + 1) % n], f = (p) => (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax), A = [], B = []; for (let k = 0; k < ic.length; k++) { const p = ic[k], q = ic[(k + 1) % ic.length], u = f(p), v = f(q); if (u >= 0) A.push(p); if (u <= 0) B.push(p); if (u * v < 0) { const t = u / (u - v), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; A.push(m); B.push(m); } } if (B.length > 2) out.push(B); ic = A; } return out;
}
const alan = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
const PI = Math.PI, KA = 0x161819, KROM = 0xc9ccc8;
const kis = (v, a, b) => (v < a ? a : v > b ? b : v), kar = (a, b, t) => a + (b - a) * t;

/** Anahtar noktalardan yumuşak (taşmayan) eğri: sayı ya da [[z, değer], ...] */
function egri(p) {
  if (typeof p === 'number') return () => p; const X = p.map((q) => q[0]), Y = p.map((q) => q[1]), n = X.length, D = [], M = []; for (let i = 0; i < n - 1; i++) D.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  M[0] = D[0]; M[n - 1] = D[n - 2]; for (let i = 1; i < n - 1; i++) M[i] = D[i - 1] * D[i] <= 0 ? 0 : 2 / (1 / D[i - 1] + 1 / D[i]);
  return (x) => { if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1]; let i = 0; while (x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * Y[i] + (b - 2 * a + t) * h * M[i] + (-2 * b + 3 * a) * Y[i + 1] + (b - a) * h * M[i + 1]; };
}

export class Kabuk {
  /**
   * z0,z1: boy · y0: alt · y1: üst (kaput, bel ya da tavan) · w0,w1: alt ve üst yarı en
   * rx,ry: omuz yarıçapı · bom: yan bombe · tac: üst bombe · yay: tekerlek yuvaları [{z,y,R}]
   */
  constructor(o) { this.o = o; for (const k of ['y0', 'y1', 'w0', 'w1', 'rx', 'ry', 'bom', 'tac']) this[k] = egri(o[k] ?? { rx: 0.06, ry: 0.05, bom: 0.02, tac: 0.02 }[k]); this.z0 = o.z0; this.z1 = o.z1; this.yay = o.yay ?? []; this._p = [0, 0, 0]; const S = AYRINTI.saydam; if (S) { const i = S.i++; this.delik = S.hal === 'topla' ? (S.L[i] = []) : S.L[i] ?? []; this._topla = S.hal === 'topla'; } }
  alt(z) { let y = this.y0(z); for (const a of this.yay) { const d = Math.abs(z - a.z); if (d < a.R) y = Math.max(y, a.y + Math.sqrt(a.R * a.R - d * d) * (a.k ?? 1)); } return y; }
  nokta(z, q, o = []) {
    z = kis(z, this.z0, this.z1); const s = q < 0 ? -1 : 1, v = 1 - Math.abs(q), yt = this.y0(z), yu = this.y1(z), ry = Math.min(this.ry(z), (yu - yt) * 0.9), w0 = this.w0(z), w1 = this.w1(z), rx = Math.min(this.rx(z), w1 * 0.9); let x, y;
    if (v < 0.5) { const yb = yu - ry; y = Math.max(kar(Math.min(yt, yb), yb, v * 2), this._duz ? -9 : Math.min(this.alt(z), yb)); const f = yb > yt ? (y - yt) / (yb - yt) : 1; x = kar(w0, w1, f) + this.bom(z) * Math.sin(PI * f); }
    else if (v < 0.7) { const a = (v - 0.5) / 0.2 * PI / 2; x = w1 - rx + rx * Math.cos(a); y = yu - ry + ry * Math.sin(a); }
    else { const f = (v - 0.7) / 0.3; x = (w1 - rx) * (1 - f); y = yu + this.tac(z) * (1 - (1 - f) * (1 - f)); }
    o[0] = x * s; o[1] = y; o[2] = z; return o;
  }
  normal(z, q, o = []) {
    z = kis(z, this.z0, this.z1);    const e = 0.004; /* yuva kenarına yığılan köşelerde eğim sıfırlanmasın: normal yuvasız yüzeyden */ this._duz = true; const a = this.nokta(Math.max(this.z0, z - e), q, []), b = this.nokta(Math.min(this.z1, z + e), q, []), c = this.nokta(z, kis(q - 0.012, -1, 1), []), d = this.nokta(z, kis(q + 0.012, -1, 1), []);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]; let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z2 = vx * uy - vy * ux; const m = Math.hypot(x, y, z2) || 1; const p = this.nokta(z, q, []); this._duz = false; const yon = x * p[0] + y * 0.6 >= 0 || y > 0.5 ? 1 : -1; o[0] = x / m * yon; o[1] = y / m * yon; o[2] = z2 / m * yon; return o;
  }
  /** y yüksekliğine düşen yan sac q'su. */
  qy(z, y, s = 1) { const yb = this.y1(z) - Math.min(this.ry(z), (this.y1(z) - this.y0(z)) * 0.9), ya = Math.min(this.y0(z), yb); return s * (1 - kis((y - ya) / Math.max(1e-4, yb - ya), 0, 1) * 0.5); }

  /** Izgarayı üçgene çevirir: Z sayıları, q sayıları, kabuktan taşma payı. */
  _izgara(Z, Q, pay = 0, delik = null, ters = false) {
    const P = [], N = [], I = [], n = Q.length, p = [], m = []; for (const zi of Z) for (let j = 0; j < n; j++) { const z = typeof zi === 'function' ? zi(j / (n - 1)) : zi; this.nokta(z, Q[j], p); this.normal(z, Q[j], m); P.push(p[0] + m[0] * pay, p[1] + m[1] * pay, p[2] + m[2] * pay); N.push(m[0], m[1], m[2]); }
    for (let i = 0; i < Z.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; if (delik) { const z0 = Z[i], z1 = Z[i + 1], q0 = Q[j], q1 = Q[j + 1], H = delik.filter((h) => h.k[0] < z1 && h.k[1] > z0 && h.k[2] < q1 && h.k[3] > q0); if (H.length) { let L = [[[z0, q0], [z1, q0], [z1, q1], [z0, q1]]]; for (const h of H) L = L.flatMap((p) => cikar(p, h.P)); for (const p of L) { if (Math.abs(alan(p)) < 1e-6) continue; const t = P.length / 3, e = [], f = []; for (const [z, q] of p) { this.nokta(z, q, e); this.normal(z, q, f); P.push(e[0] + f[0] * pay, e[1] + f[1] * pay, e[2] + f[2] * pay); N.push(f[0], f[1], f[2]); } for (let k = 1; k < p.length - 1; k++) I.push(t, t + k, t + k + 1); } continue; } } I.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    /* sarım yönü normale uysun */ for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if ((uy * vz - uz * vy) * (N[a] + N[b] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[b + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
    if (ters) { for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } const m = g.attributes.normal.array; for (let i = 0; i < m.length; i++) m[i] = -m[i]; }
    g.setIndex(I); return g;
  }
  /** Gövdenin kendisi. kapat: uçlar düz sacla örtülür. adim: boyuna sıklık. */
  ciz(K, mal, renk, { adim = 0.13, kapat = 'on arka', ek = [], q0 = -1, q1 = 1, oyuk = null, ic = 0x24272a } = {}) {
    if (this._topla) return this; const S = AYRINTI.saydam, dl = S ? this.delik.slice() : null; if (S && oyuk) { const [a, b, q = 0.31] = oyuk; dl.push({ k: [a, b, -q, q], P: [[a, -q], [b, -q], [b, q], [a, q]] }); }
    const Z = new Set([this.z0, this.z1, ...ek]); if (AYRINTI.sade) adim *= 2.2; const n = Math.ceil((this.z1 - this.z0) / adim); for (let i = 1; i < n; i++) Z.add(this.z0 + (this.z1 - this.z0) * i / n); for (const u of [0.02, 0.05, 0.1]) { Z.add(this.z0 + u); Z.add(this.z1 - u); }
    for (const a of this.yay) for (let i = 0, m = AYRINTI.sade ? 6 : 10; i <= m; i++) { const z = a.z - Math.cos(i / m * PI) * a.R; if (z > this.z0 && z < this.z1) Z.add(z); } for (const a of this.yay) for (const s of [-1, 1]) { const z = a.z + s * (a.R + 0.0015); if (z > this.z0 && z < this.z1) Z.add(z); }
    const L = [...Z].sort((a, b) => a - b).filter((z, i, A) => !i || z - A[i - 1] > 0.0009), QQ = (AYRINTI.sade ? [-1, -0.8, -0.62, -0.5, -0.4, -0.3, 0, 0.3, 0.4, 0.5, 0.62, 0.8, 1] : [-1, -0.88, -0.75, -0.62, -0.5, -0.45, -0.4, -0.35, -0.3, -0.15, 0, 0.15, 0.3, 0.35, 0.4, 0.45, 0.5, 0.62, 0.75, 0.88, 1]).filter((q) => q >= q0 && q <= q1); K.ekle(this._izgara(L, QQ, 0, dl), mal, renk); /* sacın iç yüzü */ if (S) K.ekle(this._izgara(L.filter((z, i) => i % 2 === 0 || i === L.length - 1), QQ, -0.022, dl, true), 'duz', ic);
    for (const [ad, z, s] of [['on', this.z1, 1], ['arka', this.z0, -1]]) { if (!kapat.includes(ad)) continue; const N = QQ.map((q) => this.nokta(z, q, [])); const p = [], no = [], I = []; if (S && ad === 'arka') { const w = this.w1(z) * 0.92, a = this.y0(z) + 0.02, b = this.y1(z) - 0.05; K.kutu(w * 2, b - a, 0.01, 0, (a + b) / 2, z + 0.02, 'duz', ic); } const c = [0, (this.alt(z) + this.y1(z)) / 2, z]; p.push(...c); no.push(0, 0, s); for (const q of N) { p.push(...q); no.push(0, 0, s); } for (let i = 1; i < N.length; i++) I.push(...(s > 0 ? [0, i + 1, i] : [0, i, i + 1])); I.push(...(s > 0 ? [0, 1, N.length] : [0, N.length, 1])); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setIndex(I); K.ekle(g, mal, renk); }
    /* tekerlek yuvası: içi siyah davlumbaz, ağzında kıvrık dudak */ for (const a of this.yay) { if (a.sade) continue; for (const s of [-1, 1]) { const x = this.nokta(a.z, s * 0.8)[0] - s * 0.012, P2 = [], N2 = [], I2 = [], m = AYRINTI.sade ? 7 : 12; for (let i = 0; i <= m; i++) { const u = i / m * PI, cz = -Math.cos(u), cy = Math.sin(u) * (a.k ?? 1); for (const w of [0, a.ic ?? 0.34]) { P2.push(x - s * w, a.y + cy * a.R, a.z + cz * a.R); N2.push(0, -cy, -cz); } } for (let i = 0; i < m; i++) { const q = i * 2; I2.push(...(s > 0 ? [q, q + 3, q + 1, q, q + 2, q + 3] : [q, q + 1, q + 3, q, q + 3, q + 2])); } /* iç duvar */ { const b = P2.length / 3, xi = x - s * (a.ic ?? 0.34); P2.push(xi, a.y, a.z); N2.push(s, 0, 0); for (let i = 0; i <= m; i++) { const u = i / m * PI; P2.push(xi, a.y + Math.sin(u) * (a.k ?? 1) * a.R, a.z - Math.cos(u) * a.R); N2.push(s, 0, 0); } for (let i = 1; i <= m; i++) I2.push(...(s > 0 ? [b, b + i, b + i + 1] : [b, b + i + 1, b + i])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); g.setIndex(I2); K.ekle(g, 'duz', 0x0c0d0d);
      const D = []; for (let i = 0; i <= 14; i++) { const z = a.z - Math.cos(i / 14 * PI) * (a.R - 0.004); D.push([this.nokta(z, s)[0], a.y + Math.sqrt(Math.max(0, a.R * a.R - (z - a.z) ** 2)) * (a.k ?? 1), z]); } K.boru(D, a.dudak ?? 0.014, a.dudakMal ?? mal, a.dudakRenk ?? renk, { s: 4, n: AYRINTI.sade ? 8 : 14 }); } }
    return this;
  }
  /**
   * Yüzeye oturan levha (cam, kapak, çıta). a: [z başı, z sonu] qa kenarında, b: qb kenarında.
   * yuv: köşe yuvarlaklığı (m)
   */
  levha(K, qa, qb, a, b, mal, renk, { pay = 0.004, nz = 6, nq = 5, yuv = 0 } = {}) {
    if (AYRINTI.sade) { nz = Math.min(nz, 3); nq = Math.min(nq, 3); }
    const boy = Math.hypot(...['0', '1', '2'].map((i) => this.nokta((a[0] + a[1]) / 2, qa, [])[i] - this.nokta((b[0] + b[1]) / 2, qb, [])[i])), Q = []; for (let i = 0; i <= nq; i++) Q.push(kar(qa, qb, i / nq)); if (yuv) for (const u of [0.12, 0.3, 0.6].map((q) => q * yuv / Math.max(boy, 0.01))) { Q.push(kar(qa, qb, u), kar(qa, qb, 1 - u)); } Q.sort((x, y) => (qb > qa ? x - y : y - x));
    const T = Q.map((q) => (q - qa) / (qb - qa)), cek = (t) => { if (!yuv) return 0; const d = Math.min(t, 1 - t) * boy; return d >= yuv ? 0 : yuv - Math.sqrt(Math.max(0, yuv * yuv - (yuv - d) ** 2)); }; const Z = []; for (let i = 0; i <= nz; i++) { const u = i / nz; Z.push((j) => { const t = T[Math.round(j * (T.length - 1))], c = cek(t); return kar(kar(a[0], b[0], t) + c, kar(a[1], b[1], t) - c, u); }); } K.ekle(this._izgara(Z, Q, pay), mal, renk); return this;
  }
  /** Lastik fitilli cam: önce kenarı, sonra camı. */
  cam(K, qa, qb, a, b, { renk = 0x51666f, fitil = 0.02, fitilRenk = KA, yuv = 0.05 } = {}) {
    const S = AYRINTI.saydam; if (S) return this._saydamCam(K, qa, qb, a, b, renk, fitil, fitilRenk, yuv);
    const dq = (qb - qa), boy = Math.hypot(...[0, 1, 2].map((i) => this.nokta((a[0] + a[1]) / 2, qa, [])[i] - this.nokta((b[0] + b[1]) / 2, qb, [])[i])), e = fitil / Math.max(boy, 0.05) * dq; if (fitil) this.levha(K, qa - e, qb + e, [a[0] - fitil, a[1] + fitil], [b[0] - fitil, b[1] + fitil], 'duz', fitilRenk, { pay: 0.009, yuv: yuv + fitil }); return this.levha(K, qa, qb, a, b, 'parlak', renk, { pay: 0.014, yuv });
  }
  /** Gerçek boşluğa oturan cam: çevresinde fitil halkası, ortada ince cam. */
  _saydamCam(K, qa, qb, a, b, renk, fitil, fitilRenk, yuv) {
    const boy = Math.hypot(...[0, 1, 2].map((i) => this.nokta((a[0] + a[1]) / 2, qa, [])[i] - this.nokta((b[0] + b[1]) / 2, qb, [])[i])), T = [0, ...[0.05, 0.16, 0.36, 0.65, 1].map((u) => u * yuv / boy)], TT = [...T, ...T.map((t) => 1 - t).reverse()].filter((t, i, A) => !i || t > A[i - 1] + 1e-6), cek = (t, r) => { const d = Math.min(t, 1 - t) * boy; return d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)); };
    const yan = (s, r, e, eq) => TT.map((t) => { const z = kar(a[s], b[s], t) + (s ? -1 : 1) * (cek(t, r) - e); return [z, kar(qa - eq, qb + eq, t)]; }), kapali = (e, eq) => [...yan(0, yuv, e, eq), ...yan(1, yuv, e, eq).reverse()], ic = kapali(0, 0), eq = fitil / Math.max(boy, 0.05) * (qb - qa);
    if (this._topla) { const P = alan(ic) < 0 ? ic.slice().reverse() : ic.slice(), z = P.map((p) => p[0]), q = P.map((p) => p[1]); this.delik.push({ k: [Math.min(...z), Math.max(...z), Math.min(...q), Math.max(...q)], P }); return this; }
    /* fitil: dışa taşan halka ve içeri dönen dudak */ const f = Math.max(fitil, 0.012), feq = f / Math.max(boy, 0.05) * (qb - qa) || eq, dis = kapali(f, feq), S = [[dis, 0.002], [dis, 0.010], [ic, 0.012], [ic, -0.03]], n = ic.length, P = [], N = [], I = [], p = [], m = []; for (let k = 0; k < 3; k++) { const o = P.length / 3; for (const [H, pay] of [S[k], S[k + 1]]) for (let i = 0; i < n; i++) { const [z, q] = H[i]; this.nokta(z, q, p); this.normal(z, q, m); P.push(p[0] + m[0] * pay, p[1] + m[1] * pay, p[2] + m[2] * pay); N.push(m[0], m[1], m[2]); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(o + i, o + j, o + n + j, o + i, o + n + j, o + n + i, o + i, o + n + j, o + j, o + i, o + n + i, o + n + j); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); K.ekle(g, 'duz', fitilRenk);
    const Z = []; for (let i = 0; i <= 6; i++) Z.push((j) => { const t = TT[Math.round(j * (TT.length - 1))], c = cek(t, yuv); return kar(kar(a[0], b[0], t) + c, kar(a[1], b[1], t) - c, i / 6); }); K.ekle(this._izgara(Z, TT.map((t) => kar(qa, qb, t)), 0.004), 'araccam', renk, null, 0.18); return this;
  }
  /** Yüzeyde ince çizgi: kapı aralığı, kaput çizgisi, krom çıta. yol: [[z, q], ...] */
  cizgi(K, yol, en = 0.008, mal = 'duz', renk = 0x0a0b0b, pay = 0.0022) {
    const A = []; for (let i = 0; i < yol.length - 1; i++) { const [z0, q0] = yol[i], [z1, q1] = yol[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(z1 - z0) / (AYRINTI.sade ? 0.5 : 0.2), Math.abs(q1 - q0) / 0.09))); for (let k = 0; k < n; k++) A.push([kar(z0, z1, k / n), kar(q0, q1, k / n)]); } A.push(yol.at(-1));
    const R = A.map(([z, q]) => [this.nokta(z, q, []), this.normal(z, q, [])]), P = [], N = [], I = []; for (let i = 0; i < R.length; i++) { const [p, n] = R[i], a = R[Math.max(0, i - 1)][0], b = R[Math.min(R.length - 1, i + 1)][0]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; let x = n[1] * tz - n[2] * ty, y = n[2] * tx - n[0] * tz, z = n[0] * ty - n[1] * tx; const m = en / 2 / (Math.hypot(x, y, z) || 1); for (const s of [-1, 1]) { P.push(p[0] + n[0] * pay + x * m * s, p[1] + n[1] * pay + y * m * s, p[2] + n[2] * pay + z * m * s); N.push(...n); } if (i) { const q = i * 2; I.push(q - 2, q + 1, q - 1, q - 2, q, q + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if ((uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2] < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } } g.setIndex(I); K.ekle(g, mal, renk); return this;
  }
  /** Yazı, amblem: yan sacın kıvrımına yapışır, içine gömülmez. uv: atlas dilimi */
  yapistir(K, z, y, s, w, h, uv, pay = 0.006) {
    if (this._topla) return this; const nx = 10, ny = 4, P = [], U = [], I = [], p = [], m = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const Z = z - s * (i / nx - 0.5) * w, Y = y + (j / ny - 0.5) * h, q = this.qy(Z, Y, s); this.nokta(Z, q, p); this.normal(Z, q, m); P.push(p[0] + m[0] * pay, p[1] + m[1] * pay, p[2] + m[2] * pay); U.push(uv[0] + (uv[2] - uv[0]) * i / nx, uv[1] + (uv[3] - uv[1]) * j / ny); } for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j; I.push(a, a + ny + 1, a + 1, a + 1, a + ny + 1, a + ny + 2); } const g = yonlu(P, I, V3.set(s, 0, 0)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); K.ekle(g, 'atlas', 0xffffff); return this;
  }
  /** Yan sacda kapı kolu. */
  kol(K, z, y, s, renk = KROM, en = 0.16) { const p = this.nokta(z, this.qy(z, y, s), []); K.kutu(0.008, 0.055, en + 0.03, p[0] + s * 0.002, y, z, 'duz', KA); pahli(K, 0.026, 0.024, en, p[0] + s * 0.02, y + 0.004, z, 'metal', renk, { pah: 0.008 }); return this; }
  /** Yan ayna: kalıp kabuk, içine gömülü cam, sacdan çıkan boyun. */
  ayna(K, z, y, s, renk, { g = 0.17, h = 0.115, uz = 0.1 } = {}) {
    if (this._topla) return this; const p = this.nokta(z, this.qy(z, y, s), []), X = p[0] + s * (uz + g * 0.32), Y = y + 0.03, Z = z + 0.01, n = AYRINTI.sade ? 10 : 20, e = 3.4, ro = (a) => { const c = Math.abs(Math.cos(a)) / (g * 0.52), q = Math.abs(Math.sin(a)) / (h * 0.52); return 1 / (c ** e + q ** e) ** (1 / e); };
    K.boru([[p[0] - s * 0.012, y - 0.022, z + 0.01], [p[0] + s * uz * 0.45, y - 0.012, z + 0.018], [X - s * g * 0.30, Y - h * 0.12, Z + 0.012]], Math.min(0.016, h * 0.14), 'duz', KA, { s: 7, n: 8 });
    const yuzey = (H, mal, r, ters) => { const P = [], I = [], m = H.length; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, R = ro(a); for (const [k, d] of H) P.push(X + Math.cos(a) * R * k, Y + Math.sin(a) * R * k, Z + d); } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const q = i * m + j; I.push(...(ters ? [q, q + 1, q + m, q + 1, q + m + 1, q + m] : [q, q + m, q + 1, q + 1, q + m, q + m + 1])); } K.ekle(yonlu(P, I, V3.set(0, 0, H[0][1] > 0 ? 1 : -1)), mal, r); };
    /* ön kubbe, arka dudak, cam */ yuzey([[0.001, 0.052], [0.45, 0.049], [0.78, 0.038], [0.95, 0.018], [1, -0.006], [1, -0.022], [0.965, -0.029], [0.93, -0.026], [0.92, -0.018]], 'parlak', renk, false); yuzey([[0.93, -0.0195], [0.5, -0.0205], [0.001, -0.021]], 'parlak', 0xa9bac2, false); return this;
  }
}

/* ---------------- pahlı kutu: kenarı ışık tutar ---------------- */
const PK = new Map();
function pahGeo(g, h, d, p, daralt) {
  const k = [g, h, d, p, daralt].map((v) => v.toFixed(3)).join('|'); let r = PK.get(k); if (r) return r; const X = g / 2, Y = h / 2, Z = d / 2, P = [], N = [], I = [], dr = (y, v) => (y > 0 ? v * (1 - daralt) : v);
  const yuz = (L, n) => { const b = P.length / 3; for (const [x, y, z] of L) { P.push(dr(y, x), y, dr(y, z)); N.push(...n); } const a = L[0], c = L[1], e = L[2], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], t = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; for (let i = 1; i < L.length - 1; i++) I.push(...(t > 0 ? [b, b + i, b + i + 1] : [b, b + i + 1, b + i])); };
  for (const s of [-1, 1]) { yuz([[s * X, -Y + p, -Z + p], [s * X, Y - p, -Z + p], [s * X, Y - p, Z - p], [s * X, -Y + p, Z - p]], [s, 0, 0]); yuz([[-X + p, s * Y, -Z + p], [X - p, s * Y, -Z + p], [X - p, s * Y, Z - p], [-X + p, s * Y, Z - p]], [0, s, 0]); yuz([[-X + p, -Y + p, s * Z], [X - p, -Y + p, s * Z], [X - p, Y - p, s * Z], [-X + p, Y - p, s * Z]], [0, 0, s]); }
  const q = Math.SQRT1_2; for (const a of [-1, 1]) for (const b of [-1, 1]) { yuz([[a * X, b * (Y - p), -Z + p], [a * X, b * (Y - p), Z - p], [a * (X - p), b * Y, Z - p], [a * (X - p), b * Y, -Z + p]], [a * q, b * q, 0]); yuz([[a * X, -Y + p, b * (Z - p)], [a * X, Y - p, b * (Z - p)], [a * (X - p), Y - p, b * Z], [a * (X - p), -Y + p, b * Z]], [a * q, 0, b * q]); yuz([[-X + p, a * Y, b * (Z - p)], [X - p, a * Y, b * (Z - p)], [X - p, a * (Y - p), b * Z], [-X + p, a * (Y - p), b * Z]], [0, a * q, b * q]); for (const c of [-1, 1]) yuz([[a * X, b * (Y - p), c * (Z - p)], [a * (X - p), b * Y, c * (Z - p)], [a * (X - p), b * (Y - p), c * Z]], [a * 0.577, b * 0.577, c * 0.577]); }
  r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); r.setIndex(I); PK.set(k, r); return r;
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _1 = new THREE.Vector3(1, 1, 1);
export function pahli(K, g, h, d, x, y, z, mal, renk, { pah = 0.02, rx = 0, ry = 0, rz = 0, daralt = 0 } = {}) { const p = Math.min(pah, g * 0.45, h * 0.45, d * 0.45); return K.ekle(pahGeo(g, h, d, p, daralt), mal, renk, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _1)); }

/* ---------------- farlar, ızgara, panjur ---------------- */
export function farYuvarlak(K, x, y, z, r = 0.09, { rx = 0, ry = 0, cerceve = KROM, mal = 'metal', arka = false } = {}) {
  K.it(x, y, z, arka ? PI + ry : ry, rx); K.torna([[r * 1.0, -0.02], [r * 1.16, -0.015], [r * 1.18, 0.012], [r * 1.06, 0.022], [r * 0.98, 0.012]], 0, 0, 0, mal, cerceve, { rx: PI / 2, s: 22 }); K.torna([[0.012, -0.045], [r * 0.45, -0.036], [r * 0.8, -0.012], [r, 0.006]], 0, 0, 0, 'parlak', arka ? 0x8c1a14 : 0xe6e9e6, { rx: PI / 2, s: 20 }); K.kure(r * 0.2, 0, 0, -0.016, 'parlak', arka ? 0xff5a3a : 0xfff6dc, { s: 10 }); K.kure(1, 0, 0, 0.004, 'cam', arka ? 0xd23a28 : 0xeaf2f4, { o: [r * 0.99, r * 0.99, r * 0.22], s: 18 }); K.cek();
}
export function farKutu(K, x, y, z, g, h, { ry = 0, rx = 0, renk = 0xe6e9e6, cam = 0xeaf2f4, cerceve = KA, dilim = 0, derin = 0.03 } = {}) {
  K.it(x, y, z, ry, rx); pahli(K, g + 0.024, h + 0.024, derin, 0, 0, -derin / 2 + 0.004, 'saten', cerceve, { pah: 0.008 }); K.kutu(g, h, 0.008, 0, 0, 0.004, 'parlak', renk); if (dilim) for (let i = 1; i < dilim; i++) K.kutu(0.004, h, 0.01, -g / 2 + g * i / dilim, 0, 0.005, 'parlak', 0x9aa09e); K.yaprak(g, h, 0, 0, 0.0135, 'cam', cam, { alfa: 0.5 }); K.cek();
}
export function izgara(K, x, y, z, g, h, n, { ry = 0, rx = 0, renk = KROM, dik = false, cerceve = null } = {}) { K.it(x, y, z, ry, rx); K.kutu(g, h, 0.03, 0, 0, -0.018, 'duz', 0x0b0c0c); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5; if (dik) pahli(K, g / n * 0.34, h, 0.022, t * g, 0, 0.002, 'metal', renk, { pah: 0.004 }); else pahli(K, g, h / n * 0.34, 0.022, 0, t * h, 0.002, 'metal', renk, { pah: 0.004 }); } if (cerceve !== null) { for (const s of [-1, 1]) { pahli(K, 0.022, h + 0.044, 0.034, s * (g / 2 + 0.011), 0, 0, 'metal', cerceve, { pah: 0.006 }); pahli(K, g + 0.044, 0.022, 0.034, 0, s * (h / 2 + 0.011), 0, 'metal', cerceve, { pah: 0.006 }); } } K.cek(); }
/** Cam sileceği. */
export const silecek = (K, a, b, c) => { K.cubuk(a, b, 0.006, 'metal', KA, { s: 5 }); K.cubuk([b[0] - c[0], b[1] - c[1], b[2] - c[2]], [b[0] + c[0], b[1] + c[1], b[2] + c[2]], 0.006, 'duz', 0x0c0d0d, { s: 4 }); };

/** Noktalardan ağ: ilk üçgenin normali yon'a (ya da merkezden dışarı) bakacak biçimde sarılır. */
const V3 = new THREE.Vector3();
export function yonlu(P, I, yon) { const [a, b, c] = [I[0] * 3, I[1] * 3, I[2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], d = (u[1] * v[2] - u[2] * v[1]) * yon.x + (u[2] * v[0] - u[0] * v[2]) * yon.y + (u[0] * v[1] - u[1] * v[0]) * yon.z; if (d < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
/**
 * Teker üstünde tek parça kıvrık çamurluk: dış kenarı yuvarlak döner, altı kapalıdır.
 * a0-a1 yarım daire açısı (0 ön, PI arka). duvar: iç kenardan aşağı inen sacın boyu.
 */
export const camurluk = (K, x, y, z, R, g, renk, { a0 = 0.15, a1 = PI - 0.15, n = 9, mal = 'saten', kal = 0.026, etek = 0, duvar = 0 } = {}) => {
  const s = Math.sign(x) || 1, N = AYRINTI.sade ? Math.max(5, n) : Math.max(10, Math.ceil((a1 - a0) / 0.13)), q = Math.min(0.035, g * 0.3), D = Math.max(0.045, kal + 0.018) + etek, h = g / 2, seritler = [[[-h, 0], [h - q, 0], [h - q * 0.35, -q * 0.16], [h - 0.002, -q * 0.52], [h, -q - 0.004], [h, -D]], [[h, -D], [h - 0.012, -D]], [[h - 0.012, -D], [h - 0.012, -kal], [-h, -kal]], [[-h, -kal], [-h, 0]]], ust = V3.set(0, 1, 0).clone();
  seritler.forEach((L, k) => { const P = [], I = [], m = L.length; for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N, c = Math.cos(a), e = Math.sin(a); for (const [u, d] of L) P.push(x + s * u, y + e * (R + d), z + c * (R + d)); } for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const w = i * m + j; I.push(w, w + 1, w + m, w + 1, w + m + 1, w + m); } const a = a0; K.ekle(yonlu(P, I, k === 0 ? new THREE.Vector3(0, Math.sin(a), Math.cos(a)) : k === 2 ? new THREE.Vector3(-s * 1, 0, 0) : k === 3 ? new THREE.Vector3(-s, 0, 0) : new THREE.Vector3(0, -Math.sin(a), -Math.cos(a))), mal, renk); }); void ust;
  /* iki ucun kapağı */ for (const [a, yy] of [[a0, -1], [a1, 1]]) { const c = Math.cos(a), e = Math.sin(a), L = [[-h, 0], [h - q, 0], [h - q * 0.35, -q * 0.16], [h, -q - 0.004], [h, -D], [h - 0.012, -D], [h - 0.012, -kal], [-h, -kal]], P = L.flatMap(([u, d]) => [x + s * u, y + e * (R + d), z + c * (R + d)]), I = [0, 1, 6, 0, 6, 7, 1, 2, 6, 2, 3, 6, 3, 4, 5, 3, 5, 6]; K.ekle(yonlu(P, I, new THREE.Vector3(0, yy * c, -yy * e)), mal, renk); }
  if (duvar) for (const yy of [1, -1]) { const P = [], I = [], xi = x - s * h; for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N, r1 = R - 0.004; P.push(xi, y + Math.sin(a) * r1, z + Math.cos(a) * r1, xi, Math.max(y + Math.sin(a) * (r1 - duvar), y - 0.02), z + Math.cos(a) * (r1 - duvar)); } for (let i = 0; i < N; i++) { const w = i * 2; I.push(w, w + 1, w + 2, w + 1, w + 3, w + 2); } K.ekle(yonlu(P, I, new THREE.Vector3(yy, 0, 0)), yy === s ? 'duz' : mal, yy === s ? 0x0c0d0d : renk); }
};
/** Köşeli zırh gövde: plan çokgeni kat kat ölçeklenir, yüzleri düzdür. katlar: [[y, ölçekX, ölçekZ, kaymaZ], ...] */
export function katli(K, plan, katlar, mal, renk, { alt = false } = {}) {
  const P = [], n = plan.length, at = (h, i) => { const [y, sx, sz = sx, dz = 0] = katlar[h], [x, z] = plan[((i % n) + n) % n]; return [x * sx, y, z * sz + dz]; }, u3 = (a, b, c) => P.push(...a, ...b, ...c); for (let h = 0; h < katlar.length - 1; h++) for (let i = 0; i < n; i++) { const a = at(h, i), b = at(h, i + 1), c = at(h + 1, i), d = at(h + 1, i + 1); u3(a, c, b); u3(b, c, d); }
  const t = katlar.length - 1; for (let i = 1; i < n - 1; i++) { u3(at(t, 0), at(t, i + 1), at(t, i)); if (alt) u3(at(0, 0), at(0, i), at(0, i + 1)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return K.ekle(g, mal, renk);
}

/* ---------------- tekerlek ---------------- */
/**
 * bicim: 'celik' delikli sac jant ve göbek kapağı · 'kol' beş kollu alaşım ·
 *        'askeri' çıkıntılı göbek, bijon halkası, arazi dişi · 'tarla' traktör lastiği
 */
export function tekerCiz(K, r, g, renk, bicim = 'celik') {
  const D = 0x1a1b1b, D2 = 0x121313, sd = AYRINTI.sade, s = sd ? 14 : 20, yan = AYRINTI.yan ?? 0, ji = bicim === 'askeri' ? 0.6 : bicim === 'tarla' ? 0.62 : 0.64, dis = bicim === 'askeri' || bicim === 'tarla'; K.it(0, 0, 0, 0, 0, PI / 2);
  /* lastik: yanağı şişkin, omuzu yuvarlak */ const R = dis ? r * 0.955 : r; K.torna([[r * ji, -g * 0.40], [r * (ji + 0.05), -g * 0.47], [r * 0.82, -g * 0.515], [r * 0.93, -g * 0.47], [R * 0.985, -g * 0.36], [R, -g * 0.2], [R, g * 0.2], [R * 0.985, g * 0.36], [r * 0.93, g * 0.47], [r * 0.82, g * 0.515], [r * (ji + 0.05), g * 0.47], [r * ji, g * 0.40]], 0, 0, 0, 'duz', D, { s });
  if (!dis) { if (!sd) for (const y of [-0.22, 0, 0.22]) K.torna([[r * 1.002, y * g - g * 0.022], [r * 0.99, y * g], [r * 1.002, y * g + g * 0.022]].map(([a, b]) => [a, b]), 0, 0, 0, 'duz', 0x060707, { s }); }
  else if (bicim === 'askeri') { const n = 17; for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const a = (i + (q > 0 ? 0.5 : 0)) * 2 * PI / n; K.it(Math.cos(a) * r * 0.965, q * g * 0.235, Math.sin(a) * r * 0.965, -a); K.kutu(r * 0.075, g * 0.50, r * 0.19, 0, 0, 0, 'duz', D2, { rx: q * 0.35 }); K.cek(); } }
  else { const n = 18; for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const a = (i + (q > 0 ? 0.5 : 0)) * 2 * PI / n; K.it(Math.cos(a) * r * 0.97, q * g * 0.24, Math.sin(a) * r * 0.97, -a); K.kutu(r * 0.085, g * 0.56, r * 0.07, 0, 0, 0, 'duz', D2, { rx: q * 0.72 }); K.cek(); } }
  /* aracın altına bakan yüz: yalnız sac tas */ for (const q of [-1, 1]) { const y = g; K.it(0, 0, 0, 0, q < 0 ? PI : 0); if (yan && q === yan) { K.torna([[r * ji * 0.99, y * 0.42], [r * (ji - 0.05), y * 0.30], [r * (ji - 0.09), y * 0.05], [r * 0.2, y * 0.02], [0.001, y * 0.02]], 0, 0, 0, 'duz', 0x1c1e1d, { s: 14 }); K.cek(); continue; } K.torna([[r * ji * 0.99, y * 0.42], [r * (ji + 0.02), y * 0.455], [r * (ji - 0.03), y * 0.44], [r * (ji - 0.06), y * 0.30], [r * (ji - 0.09), y * 0.10]].map((p) => p), 0, 0, 0, 'metal', renk, { s });
    if (bicim === 'celik') { K.torna([[r * 0.55, y * 0.10], [r * 0.46, y * 0.20], [r * 0.34, y * 0.33], [r * 0.24, y * 0.30]], 0, 0, 0, 'metal', renk, { s: sd ? 14 : 20 }); if (!sd) for (let i = 0; i < 10; i++) { const a = i * PI / 5; K.silindir(r * 0.045, r * 0.045, 0.012, Math.cos(a) * r * 0.455, y * 0.215, Math.sin(a) * r * 0.455, 'duz', 0x090a0a, { s: 8 }); } K.torna([[r * 0.25, y * 0.30], [r * 0.24, y * 0.40], [r * 0.15, y * 0.47], [0.001, y * 0.49]], 0, 0, 0, 'parlak', KROM, { s: 20 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; K.silindir(r * 0.032, r * 0.032, 0.02, Math.cos(a) * r * 0.31, y * 0.35, Math.sin(a) * r * 0.31, 'metal', 0x3a3d3e, { s: 6 }); } }
    else if (bicim === 'kol') { K.silindir(r * 0.56, r * 0.56, 0.01, 0, y * 0.06, 0, 'duz', 0x0d0e0e, { s: 22 }); K.silindir(r * 0.42, r * 0.42, 0.014, 0, y * 0.12, 0, 'metal', 0x6d706e, { s: 22 }); for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5; K.it(Math.cos(a) * r * 0.36, y * 0.30, Math.sin(a) * r * 0.36, -a); K.kutu(r * 0.46, g * 0.13, r * 0.15, 0, 0, 0, 'metal', renk, { rz: -0.12 }); K.cek(); } K.torna([[r * 0.17, y * 0.24], [r * 0.16, y * 0.38], [0.001, y * 0.40]], 0, 0, 0, 'metal', renk, { s: 18 }); }
    else if (bicim === 'askeri') { K.torna([[r * 0.52, y * 0.10], [r * 0.40, y * 0.16], [r * 0.38, y * 0.30], [r * 0.25, y * 0.34], [r * 0.24, y * 0.50], [r * 0.17, y * 0.56], [0.001, y * 0.57]], 0, 0, 0, 'saten', renk, { s: 20 }); for (let i = 0; i < 10; i++) { const a = i * PI / 5; K.silindir(r * 0.03, r * 0.03, 0.026, Math.cos(a) * r * 0.32, y * 0.35, Math.sin(a) * r * 0.32, 'metal', 0x2b2e2c, { s: 6 }); K.silindir(r * 0.022, r * 0.022, 0.018, Math.cos(a + 0.3) * r * (ji - 0.03), y * 0.45, Math.sin(a + 0.3) * r * (ji - 0.03), 'metal', 0x2b2e2c, { s: 6 }); } for (let i = 0; i < 6; i++) { const a = i * PI / 3; K.silindir(r * 0.055, r * 0.055, 0.012, Math.cos(a) * r * 0.465, y * 0.145, Math.sin(a) * r * 0.465, 'duz', 0x0c0d0c, { s: 8 }); } }
    else { K.torna([[r * 0.55, y * 0.10], [r * 0.38, y * 0.24], [r * 0.2, y * 0.28], [r * 0.19, y * 0.42], [0.001, y * 0.44]], 0, 0, 0, 'saten', renk, { s: 20 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; K.silindir(r * 0.022, r * 0.022, 0.02, Math.cos(a) * r * 0.26, y * 0.29, Math.sin(a) * r * 0.26, 'metal', 0x2b2e2c, { s: 6 }); K.silindir(r * 0.05, r * 0.05, 0.012, Math.cos(a + 0.4) * r * 0.45, y * 0.19, Math.sin(a + 0.4) * r * 0.45, 'duz', 0x0c0d0c, { s: 8 }); } } K.cek(); }
  K.cek();
}

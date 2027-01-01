/* ============================================================
   BolgeYapi.js — ÜLKELERİN ARASINDAKİ MEVKİLER

   Ele geçirilen on dört bölgenin yapıları (cevrimici/Bolgeler.mjs):
   köy, karakol, taş ocağı, petrol sahası, yıkık mahalle, radar
   mevkii, yol deposu, çiftlik, ikmal üssü, vaha, kereste kampı,
   sınır pazarı. Hepsinin evi açılan kapılı ve eşyalıdır; her birinin
   çevresinde siper alınacak mevziler vardır. Yerleştirirken eldeki
   ağaç ve yapılara bakılır, üst üste binen parça kaydırılır ya da
   atlanır. Yalnız çevrimiçine girilince kurulur.
   ============================================================ */
import * as THREE from 'three';
import { donatim, donatimBitir } from './Mimar.js';
import * as E from './Esya.js';
import * as SP from './Siperlik.js';
import * as P from './SanayiParca.js';
import { evKur } from './Evler.js';
import { ambarKur, gozetlemeKur, yikikEv } from './AskeriYapilar.js';
import { binaCiz, binaOlcu } from './VilayetYapi.js';
import { gozKulesi } from './Kuleler.js';
import { projektor, nizamiye } from './Cevre.js';
import { konteyner, tasDuvar, telCit } from './Dolgu.js';
import { agacKaydi, agacObekleri, agacYok } from './Agac.js';
import { zar } from './Greeble.js';
import { colOrani } from './Terrain.js';
import { BOLGELER, BOLGE_YOL } from '../cevrimici/Bolgeler.mjs';

const ara2 = (r, [a, b]) => a + r() * (b - a);
const PI = Math.PI, KONT = [0x8a3b26, 0x2f5a74, 0x5c6b3a, 0xa8842f, 0x6d736f, 0x3f4a4f], SAN = { ana: 0xb5842a, yan: 0x3a5560, celik: 0x7c8482, tank: 0xd0ccc0, serit: 0xb5342b }, R0 = [0xd6c7a6, 0xc7b48d, 0xe0d6bf, 0xbfa780, 0xcfc3ac];

const KUM = new THREE.Color(0xc2a574), TOP = new THREE.Color(0x8f7c5a), _R = new THREE.Color();
/** Kesintisiz toprak yol: köşesi dönerek akar, eni dalgalanır, ucu incelir, çölde kum rengine döner. */
function toprakYol(S, P2, gen) {
  const P = P2.filter((p, i) => !i || Math.hypot(p[0] - P2[i - 1][0], p[1] - P2[i - 1][1]) > 0.6); if (P.length < 2) return; const A = S.arazi, c = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), boy = c.getLength(), n = Math.max(3, Math.round(boy / 2.2)), L = []; for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), d = c.getTangentAt(t), u = Math.min(t, 1 - t) * boy; L.push({ x: p.x, z: p.z, px: -d.z, pz: d.x, a: Math.atan2(d.x, d.z), w: gen * Math.min(1, 0.3 + u * 0.12) }); }
  for (let i0 = 0; i0 < n; i0 += 14) { const i1 = Math.min(n, i0 + 14), o = L[(i0 + i1) >> 1], m = 6; donatim(S, o.x, o.z, (b, K) => { const V = [], N = [], I = []; for (let i = i0; i <= i1; i++) { const q = L[i]; for (let s = 0; s <= m; s++) { const e = (s / m - 0.5) * 2, k = Math.abs(e) > 0.9 ? 1 + 0.16 * Math.sin(q.x * 0.9 + q.z * 0.6 + e * 2) + 0.12 * Math.sin(q.x * 2.1 - q.z * 1.7 + e) : 1, w = e * q.w * 0.5 * k, x = q.x + q.px * w, z = q.z + q.pz * w; V.push(x - b.x, A.yukseklik(x, z) + (Math.abs(e) > 0.9 ? -0.03 : 0.045) - b.y0, z - b.z); N.push(0, 1, 0); if (i < i1 && s < m) { const a = (i - i0) * (m + 1) + s; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } } }
      const A1 = new THREE.Vector3(V[3] - V[0], V[4] - V[1], V[5] - V[2]), B1 = new THREE.Vector3(V[(m + 1) * 3] - V[0], V[(m + 1) * 3 + 1] - V[1], V[(m + 1) * 3 + 2] - V[2]); if (A1.cross(B1).y < 0) for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); _R.copy(TOP).lerp(KUM, colOrani(o.x, o.z)); K.ekle(g, 'duz', _R.getHex()); }, { ad: 'yol' });
    for (let i = i0; i < i1; i += 3) { const q = L[i]; S.yolAlanlari.push({ x: q.x, z: q.z, c: Math.cos(q.a), s: Math.sin(q.a), yarimG: q.w * 0.46, yarimD: 3.6 }); } }
}

/** Eldekilerle çakışmayan yer arayan çizim masası. */
class Masa {
  constructor(S, D, B, no) {
    this.S = S; this.D = D; this.B = B; this.r = zar(B.x * 3.7 + B.z * 1.3 + no); this.dolu = [[0, 0, 3]];
    /* çevredeki eski kutu ve ağaçlar */ const K = this.K = []; for (const k of D.carpisanlar) { if (!k.min || k.max.x - k.min.x > 200 || k.max.x < B.x - 90 || k.min.x > B.x + 90 || k.max.z < B.z - 90 || k.min.z > B.z + 90) continue; K.push([k.min.x - B.x, k.max.x - B.x, k.min.z - B.z, k.max.z - B.z]); }
  }
  bos(x, z, R) { for (const [a, b, c] of this.dolu) if (Math.hypot(x - a, z - b) < c + R) return false; for (const k of this.K) if (x + R > k[0] && x - R < k[1] && z + R > k[2] && z - R < k[3]) return false; const A = this.S.arazi, X = x + this.B.x, Z = z + this.B.z; let lo = 1e9, hi = -1e9; for (const [p, q] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const h = A.yukseklik(X + p * R * 0.8, Z + q * R * 0.8); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < 1.1 + R * 0.16; }
  /** İstenen yere en yakın boşluk; yoksa null. Ağaç varsa ağaç kesilir. */
  yer(x, z, R, kay = 12) { for (let u = 0; u <= kay; u += 3) for (let i = 0; i < (u ? 10 : 1); i++) { const a = i * 0.628 + u, X = x + Math.cos(a) * u, Z = z + Math.sin(a) * u; if (!this.bos(X, Z, R)) continue; this.dolu.push([X, Z, R]); this._agac(X + this.B.x, Z + this.B.z, R + 1.2); return [X + this.B.x, Z + this.B.z]; } return null; }
  _agac(x, z, R) { for (const q of agacObekleri()) { if (Math.hypot(q.m.x - x, q.m.z - z) > q.r + R + 4) continue; q.L.forEach((a, i) => { if (!a.yok && Math.hypot(a.x - x, a.z - z) < R) agacYok(q, i, true); }); } for (let i = agacKaydi.length - 1; i >= 0; i--) if (agacKaydi[i].yok) agacKaydi[i]._kes = 1; }
  koy(x, z, R, f, kay) { const y = this.yer(x, z, R, kay); if (y) f(...y); return y; }
  /** Küçük parça: donatim ile. */
  parca(x, z, R, f, aci = 0, kay = 8) { return this.koy(x, z, R, (X, Z) => donatim(this.S, X, Z, (b, K, I) => f(b, K, I), { aci, ad: 'bolge' }), kay); }
  ev(x, z, aci, t = {}) { const r = this.r, g = t.g ?? 9.5 + r() * 2.5, d = t.d ?? 8.5 + r() * 1.5; return this.koy(x, z, Math.max(g, d) * 0.62, (X, Z) => evKur(this.S, { x: X, z: Z, aci, g, d, kat: r() < 0.35 ? 2 : 1, renk: R0[(r() * 5) | 0], cati: ['kirma', 'besik', 'duz'][(r() * 3) | 0], ay: r() < 0.5 ? 1 : -1, tur: r() < 0.3 ? 'tas' : 'siva', kepenk: [0x4d6a5a, 0x7a4a34, 0x3f5f7a, null][(r() * 4) | 0], ust: r() < 0.5 ? 'cumba' : 'balkon', no: (r() * 90) | 0, ...t })); }
  yikik(x, z, aci = 0, t = {}) { const r = this.r, g = 8 + r() * 4, d = 7 + r() * 3; return this.koy(x, z, Math.max(g, d) * 0.62, (X, Z) => yikikEv(this.S, { x: X, z: Z, aci: aci + (r() - 0.5) * 0.3, g, d, kat: r() < 0.5 ? 2 : 1, ...t }, r)); }
  bina(k, x, z, aci, o = {}) { const { g, d, h } = binaOlcu(k); return this.koy(x, z, Math.hypot(g, d) * 0.44, (X, Z) => donatim(this.S, X, Z, (b, K) => { binaCiz(K, k, { no: (this.r() * 50) | 0, dip: 1.2, ...o }); b.carp(0, h / 2, 0, g, h, d); }, { aci, ad: 'bolge' })); }
  torba(x, z, aci, n = 3) { const r = this.r, S = this.S; return this.parca(x, z, 1.1 + n * 0.5, (b, K) => { SP.torba(b, K, r, S, 0, 0, 0, n, 4); if (n > 2) { SP.torba(b, K, r, S, -n + 0.2, 0.9, PI / 2, 1, 4); SP.torba(b, K, r, S, n - 0.2, 0.9, PI / 2, 1, 4); } }, aci); }
  kafes(x, z, aci, n = 5, kat = 1) { const r = this.r, S = this.S; return this.parca(x, z, 1 + n * 0.5, (b, K, I) => SP.kafes(b, K, I, r, S, 0, 0, 0, n, kat), aci); }
  bariyer(x, z, aci, n = 2) { const r = this.r, S = this.S; return this.parca(x, z, 1 + n * 1.0, (b, K) => SP.bariyer(b, K, r, S, 0, 0, 0, n), aci); }
  kirpi(x, z) { const r = this.r; return this.parca(x, z, 1, (b, K) => SP.kirpi(b, K, r, 0, 0)); }
  yanik(x, z, aci, tur) { const r = this.r, S = this.S; return this.parca(x, z, tur === 'kamyon' ? 4 : 2.6, (b, K) => SP.yanik(b, K, r, S, 0, 0, 0, tur), aci); }
  kont(x, z, aci, kat = 1, acik = false) { const r = this.r; return this.parca(x, z, 3.1, (b, K, I) => { const y = b.arazi(0, 0); for (let i = 0; i < kat; i++) konteyner(b, K, I, 0, y + i * 2.6, 0, 0, KONT[(r() * 6) | 0], r, { acik: acik && !i }); }, aci, 10); }
  sandik(x, z, kat = 2) { const r = this.r; return this.parca(x, z, 0.9, (b) => E.cephaneSandigi(b, 0, 0, r() * 3, { kat })); }
  varil(x, z, n = 4) { const r = this.r; return this.parca(x, z, 1.2, (b) => { for (let i = 0; i < n; i++) E.varil(b, (i % 2) * 0.66 - 0.3, (i >> 1) * 0.66 - 0.3, { renk: [0x2f5a74, 0x7d4a2c, 0x55603f][(r() * 3) | 0] }); }); }
  kule(x, z, aci) { return this.koy(x, z, 3.4, (X, Z) => gozKulesi(this.S, X, Z, aci, { boy: 7.1, akkor: false })); }
  /** Asker çadırı: bez, direk, gergi ipi, içinde iki karyola. */
  cadir(x, z, aci, renk = 0x5f6544) {
    return this.parca(x, z, 4.2, (b, K, I) => { const g = 4.6, d = 6.4, h = 2.7, y = b.arazi(0, 0); for (const s of [-1, 1]) { const a = Math.atan2(h - 1.1, g / 2), L = Math.hypot(h - 1.1, g / 2) + 0.3; K.it(s * (g / 4 + 0.06), y + (h + 1.1) / 2, 0, 0, 0, -s * a); K.kutu(L, 0.035, d, 0, 0, 0, 'kumas', renk); K.cek(); K.kutu(0.035, 1.25, d, s * g / 2, y + 0.55, 0, 'kumas', renk); b.carp(s * g / 2, y + 0.7, 0, 0.15, 1.5, d); for (let i = 0; i < 4; i++) { const Z = -d / 2 + 0.3 + i * (d - 0.6) / 3; K.cubuk([s * g / 2, y + 1.15, Z], [s * (g / 2 + 1.2), y, Z], 0.012, 'kumas', 0xcfc6a8, { s: 4 }); K.cubuk([s * (g / 2 + 1.2), y - 0.1, Z], [s * (g / 2 + 1.26), y + 0.2, Z], 0.02, 'metal', 0x6d736f, { s: 5 }); } }
      for (const Z of [-d / 2, d / 2]) { K.cubuk([0, y, Z], [0, y + h + 0.1, Z], 0.04, 'ahsap', 0x6f5b3f, { s: 8 }); for (const s of Z < 0 ? [-1, 1] : [-1, 1]) { const w = Z < 0 ? g / 2 : g / 2 - 0.8, x0 = Z < 0 ? 0 : s * 0.8; void x0; const V = [[s * g / 2, 0], [s * g / 2, 1.1], [s * (g / 2 - w), 1.1 + (h - 1.1) * w / (g / 2)], [s * (g / 2 - w), 0]], ge = new THREE.BufferGeometry(), Q = []; for (const t of [0, 1]) for (const i of t ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) Q.push(V[i][0], y + V[i][1], Z); ge.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); ge.computeVertexNormals(); K.ekle(ge, 'kumas', renk); } }
      b.carp(0, y + 0.8, -d / 2, g, 1.6, 0.12); I.kutu(g - 0.1, 0.03, d - 0.1, 0, y + 0.02, 0, 'kumas', 0x6a6448); for (const s of [-1, 1]) E.karyola(b, s * 1.5, -1.2, 0, { y: y + 0.03 }); E.cephaneSandigi(b, 0, -d / 2 + 0.6, 0, { y: y + 0.03 }); }, aci, 10);
  }
  /** Yerel noktalar arasında toprak patika. */
  patika(P, en = 3.6) { const B = this.B; toprakYol(this.S, P.map(([x, z]) => [x + B.x, z + B.z]), en); }
  duvar(P, tel = false) { const r = this.r, L = P.map(([x, z]) => [x, z]); for (let i = 0; i + 1 < L.length; i++) { const [a, b] = L[i], [c, d] = L[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 5)); for (let q = 0; q < n; q++) { const x0 = a + (c - a) * q / n, z0 = b + (d - b) * q / n, x1 = a + (c - a) * (q + 1) / n, z1 = b + (d - b) * (q + 1) / n, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (!this.bos(mx, mz, 1.3)) continue; donatim(this.S, mx + this.B.x, mz + this.B.z, (b2, K, I) => (tel ? telCit(b2, K, [[x0 - mx, z0 - mz], [x1 - mx, z1 - mz]], r) : tasDuvar(b2, K, I, r, [[x0 - mx, z0 - mz], [x1 - mx, z1 - mz]], { h: 1.05 })), { ad: 'bolge' }); } } }
  /** Elektrik direği; teli öbürüne uzanır. */
  direkler(P) { P.forEach(([x, z], i) => { const s = P[i + 1]; donatim(this.S, x + this.B.x, z + this.B.z, (b, K) => { K.cubuk([0, -0.5, 0], [0, 7.6, 0], 0.13, 'ahsap', 0x6b5336, { s: 10, r2: 0.09 }); b.carp(0, 1.5, 0, 0.3, 3.4, 0.3); const a = s ? Math.atan2(s[0] - x, s[1] - z) : 0, px = Math.cos(a), pz = -Math.sin(a); K.cubuk([-px * 0.9, 7.0, -pz * 0.9], [px * 0.9, 7.0, pz * 0.9], 0.055, 'ahsap', 0x5f4d35, { s: 6 }); if (s) { const y1 = this.S.arazi.yukseklik(s[0] + this.B.x, s[1] + this.B.z) - b.y0; for (const q of [-0.8, 0.8]) { const A = [px * q, 7.1, pz * q], C = [s[0] - x + px * q, y1 + 7.1, s[1] - z + pz * q]; K.boru([A, [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2 - 0.9, (A[2] + C[2]) / 2], C], 0.014, 'duz', 0x1c1c1b, { s: 4, n: 12 }); } } for (const q of [-0.8, 0.8]) K.torna([[0.02, 0], [0.05, 0.02], [0.03, 0.10]], px * q, 7.02, pz * q, 'parlak', 0x7a3f2a, { s: 8 }); }, { ad: 'bolge' }); }); }
  /** Ortalığa dağılan: kasa, varil, lastik, boru, hurda; daha dışarıda mevziler. */
  serp(n = 16, R0_ = 9, R1 = 38) {
    const r = this.r, S = this.S; for (let i = 0; i < n; i++) { const a = r() * 6.283, u = R0_ + r() * (R1 - R0_), x = Math.sin(a) * u, z = Math.cos(a) * u, k = (r() * 8) | 0; if (k === 0) this.sandik(x, z, 1 + (r() * 3 | 0)); else if (k === 1) this.varil(x, z, 2 + (r() * 3 | 0)); else if (k === 2) this.parca(x, z, 2.4, (b, K) => SP.lastikler(b, K, r, S, 0, 0, 0, 4), r() * 6, 5); else if (k === 3) this.parca(x, z, 2.4, (b, K) => SP.boru(b, K, r, S, 0, 0, 0, 0.7), r() * 6, 5); else if (k === 4) this.parca(x, z, 2.6, (b, K) => SP.tomruk(b, K, r, S, 0, 0, 0), r() * 6, 5);
      else if (k === 5) this.parca(x, z, 1.3, (b, K) => { for (let q = 0; q < 5; q++) for (let w = 0; w < 3; w++) K.kutu(1.2, 0.03, 0.14, 0, 0.14 + q * 0.16, -0.36 + w * 0.36, 'ahsap', 0xa07c52); for (let q = 0; q < 5; q++) for (const s of [-0.5, 0, 0.5]) K.kutu(0.09, 0.1, 0.9, s, 0.07 + q * 0.16, 0, 'ahsap', 0x8a6a45); b.carp(0, 0.4, 0, 1.2, 0.85, 0.9); }, r() * 6, 5); else if (k === 6) this.torba(x, z, r() * 6, 2); else this.parca(x, z, 1.6, (b, K) => { for (let q = 0; q < 5; q++) P.kaya(K, (r() - 0.5) * 2, 0.2, (r() - 0.5) * 2, 0.3 + r() * 0.6, 0x9a917f, q + i); b.carp(0, 0.4, 0, 1.6, 0.9, 1.6); }, r() * 6, 5); }
    const T = Object.values(SP.SIPER_PARSEL); for (let i = 0; i < 9; i++) { const a = (i + r() * 0.6) / 9 * 6.283, u = this.B.r + 14 + r() * 26, t = T[(r() * T.length) | 0], g = ara2(r, t.g), d = ara2(r, t.d); this.koy(Math.sin(a) * u, Math.cos(a) * u, Math.max(g, d) * 0.5, (X, Z) => donatim(S, X, Z, (b, K, I) => t.kur(b, K, I, r, { g, d, S, ekin: [] }), { aci: a, ad: 'bolge' }), 10); }
  }
  /** Çevreyi dolaşan savunma halkası: bayrağa bakan değil dışarı bakan mevziler. */
  halka(R, n, ne = ['torba', 'kafes', 'bariyer']) { for (let i = 0; i < n; i++) { const a = (i + this.r() * 0.3) / n * 6.283, x = Math.sin(a) * R, z = Math.cos(a) * R, t = ne[i % ne.length]; if (t === 'torba') this.torba(x, z, a + PI, 3); else if (t === 'kafes') this.kafes(x, z, a, 5 + (i % 2) * 2, i % 3 ? 1 : 2); else this.bariyer(x, z, a, 2); } }
}

const KUR = {
  koy(m) {
    const H = [[-20, -12, PI / 2], [-22, 10, PI / 2], [18, -14, -PI / 2], [20, 8, -PI / 2], [-4, 26, PI], [-6, -28, 0], [34, -32, -PI / 2], [-38, 30, PI / 2], [14, 34, PI]]; H.forEach(([x, z, a], i) => { if (i === 3 || i === 7) m.yikik(x, z, a); else m.ev(x, z, a); });
    m.parca(7, 5, 1.8, (b, K) => { K.torna([[1.1, -0.4], [1.1, 0.9], [1.22, 0.9], [1.22, 1.05], [0.85, 1.05], [0.85, 0.2], [0.001, 0.2]], 0, 0, 0, 'tas', 0x9a917f, { s: 20 }); for (const s of [-1, 1]) K.cubuk([s * 1.0, 0.9, 0], [s * 0.9, 2.6, 0], 0.07, 'ahsap', 0x6b5336, { s: 8 }); K.cubuk([-1.0, 2.35, 0], [1.0, 2.35, 0], 0.09, 'ahsap', 0x7d6242, { s: 10 }); K.cubuk([0, 2.3, 0], [0, 1.2, 0], 0.012, 'kumas', 0xcfc6a8); K.silindir(0.16, 0.13, 0.26, 0, 1.1, 0, 'metal', 0x8a8f90, { s: 14 }); for (const s of [-1, 1]) K.kutu(2.6, 0.06, 1.1, 0, 2.95, s * 0.45, 'kiremit', 0x9a4a32, { rx: s * 0.6 }); b.carp(0, 0.5, 0, 2.4, 1.1, 2.4); });
    for (const [x, z] of [[-12, -2], [12, -4], [-30, -4], [30, 18]]) m.yanik(x, z, m.r() * 6, m.r() < 0.4 ? 'kamyon' : 'binek'); m.halka(40, 7, ['torba', 'bariyer']); m.torba(-10, 12, 0.4); m.torba(10, 16, -2);
  },
  karakol(m) {
    m.koy(0, -15, 7, (X, Z) => gozetlemeKur(m.S, { x: X, z: Z, aci: 0, no: 1 })); m.kule(-18, -18, 0); m.kule(20, 18, PI); for (const [x, z, a] of [[-15, 5, PI / 2], [-15, 15, PI / 2], [14, -6, -PI / 2]]) m.cadir(x, z, a); m.kont(20, 4, 0.1, 1, true); m.sandik(5, -6, 3); m.sandik(7, -5, 2); m.varil(-7, -6); m.halka(30, 10, ['kafes', 'kafes', 'torba']); m.bariyer(0, 32, 0, 2); m.bariyer(6, 36, 0, 2); for (const x of [-8, -4, 10, 14]) m.kirpi(x, 38); m.koy(8, 12, 1.4, (X, Z) => projektor(m.S, X, Z, 8, PI));
  },
  ocak(m) {
    m.parca(-22, -18, 9, (b, K) => { P.yigin(b, K, 0, 0, 8, 5.4, 0xa39a88, 3); b.carp(0, 1.5, 0, 9, 3.4, 9); }, 0, 14); m.parca(24, -22, 7, (b, K) => { P.yigin(b, K, 0, 0, 6, 4, 0xb5ab96, 7); b.carp(0, 1.2, 0, 6.5, 2.8, 6.5); }, 0, 14); m.parca(20, 22, 6, (b, K) => { P.yigin(b, K, 0, 0, 5, 3.4, 0x8f8778, 5); b.carp(0, 1, 0, 5.4, 2.4, 5.4); }, 0, 14);
    m.parca(-4, -22, 8, (b, K) => { P.silolar(b, K, -5, 0, 2, 2.1, 5, SAN); b.carp(-2.7, 6, 0, 9, 12, 4.4); P.bant(b, K, [-3, 8, 3], [8, 0.8, 12], SAN, 0xa39a88); }, 0.3, 14);
    m.koy(16, 2, 4.6, (X, Z) => { const k = P.kepce(SAN), g = k.kok ?? k; g.position.set(X, m.S.arazi.yukseklik(X, Z), Z); g.rotation.y = 2.2; m.S.nesne.add(g); m.kutu(X, Z, 3.4, 3.4, 4); }); m.koy(-18, 14, 4.8, (X, Z) => { const g = P.damper(SAN, 0xa39a88).kok; g.position.set(X, m.S.arazi.yukseklik(X, Z), Z); g.rotation.y = 0.7; m.S.nesne.add(g); m.kutu(X, Z, 3.8, 3.8, 5.0); });
    m.ev(0, 28, PI, { kat: 1, tur: 'tas', g: 9, d: 8 }); m.kont(-30, 2, 1.4, 1, true); m.kont(-33, 6, 1.5, 2); m.parca(32, 6, 3.4, (b, K) => { for (let i = 0; i < 9; i++) P.kaya(K, (m.r() - 0.5) * 5, 0.5, (m.r() - 0.5) * 5, 0.7 + m.r() * 1.2, 0x9a917f, i + 2); b.carp(0, 0.8, 0, 4, 1.8, 4); }); m.halka(38, 7, ['torba', 'kafes']); m.torba(8, 12, 2.4); m.torba(-10, 2, 0.8); m.varil(6, -8);
  },
  petrol(m) {
    for (const [x, z, no] of [[-26, -24, 'T-1'], [-10, -28, 'T-2'], [-30, -6, 'T-3']]) m.parca(x, z, 6.6, (b, K) => { P.tank(b, K, 0, 0, 5, 6.4, SAN, no); b.carp(0, 3.2, 0, 8.6, 6.8, 8.6); }, 0, 12);
    for (const [x, z, a] of [[22, -24, 0.4], [32, -6, -0.9], [26, 20, 2.2], [-24, 26, 1.1]]) m.koy(x, z, 5, (X, Z) => { const p = P.pompa(m.S, X, Z, a, SAN, m.S.arazi.yukseklik(X, Z)); m.S.nesne.add(p.kok); m.oynar.push(p); });
    m.parca(8, -26, 6.4, (b, K) => { P.sondaj(b, K, 0, 0, 22, SAN); b.carp(0, 1.2, 0, 9, 2.6, 9); }, 0.2, 12); m.parca(-2, 24, 2, (b, K) => { P.mesale(b, K, 0, 0, 16, SAN); b.carp(0, 1, 0, 1.4, 3, 1.4); }); m.parca(14, 30, 3, (b, K) => { P.kolon(b, K, 0, 0, 1.3, 11, SAN); b.carp(0, 4, 0, 2.8, 8, 2.8); });
    m.ev(-6, 36, PI, { kat: 1, tur: 'tas', g: 10, d: 8 }); for (const [x, z, a, k] of [[-40, 14, 0, 2], [-36, 18, 0.1, 1], [12, 8, 1.2, 1]]) m.kont(x, z, a, k, k === 1); m.varil(-12, 8, 4); m.varil(10, -10, 4); m.varil(4, 14, 4); m.halka(46, 9, ['bariyer', 'kafes', 'torba']); m.torba(-12, -8, -0.6); m.torba(12, 0, 1.6); m.torba(-6, 12, 2.9); m.yanik(18, 4, 0.5, 'kamyon'); m.koy(-16, 10, 1.4, (X, Z) => projektor(m.S, X, Z, 10, 1));
  },
  harabe(m) {
    for (const [x, z, a] of [[-20, -18, 0], [-4, -24, 0], [16, -20, 0], [-24, 4, PI / 2], [24, 2, PI / 2], [-16, 24, PI], [6, 26, PI], [26, 24, PI], [-38, -10, PI / 2], [38, -18, PI / 2]]) m.yikik(x, z, a); m.ev(-36, 22, PI / 2, { kat: 1 }); for (const [x, z, a, t] of [[-8, -6, 0.6, 'binek'], [10, -4, 2.1, 'kamyon'], [-4, 12, 1.2, 'binek'], [30, 12, 0.2, 'binek']]) m.yanik(x, z, a, t); m.halka(40, 7, ['bariyer', 'torba']); m.bariyer(-10, 2, 1.2, 2); m.bariyer(12, 10, 0.3, 2); m.torba(2, -12, PI, 3); for (const [x, z] of [[-14, -10], [18, -8], [6, 16]]) m.parca(x, z, 1.8, (b, K) => { for (let i = 0; i < 26; i++) { const w = 0.15 + m.r() ** 2 * 0.6; K.kutu(w * 1.4, w * 0.7, w, (m.r() - 0.5) * 3, w * 0.3 + m.r() * 0.3, (m.r() - 0.5) * 3, ['tas', 'beton', 'tugla'][(m.r() * 3) | 0], [0xa59d8d, 0x8f8778, 0x94604a][(m.r() * 3) | 0], { ry: m.r() * 6, rx: m.r() * 0.6 }); } b.carp(0, 0.35, 0, 2.4, 0.9, 2.4); });
  },
  radar(m) {
    m.parca(0, -16, 5, (b, K) => { K.kutu(7, 3.4, 7, 0, 1.5, 0, 'beton', 0xa39f93); K.kutu(7.5, 0.25, 7.5, 0, 3.3, 0, 'beton', 0x8f8b80); K.torna([[1.1, 3.4], [0.9, 4.6], [0.7, 7.2], [0.95, 7.4]], 0, 0, 0, 'saten', 0x8a948f, { s: 20 }); K.kure(4.0, 0, 10.6, 0, 'saten', 0xe6e6dd, { s: 26 }); for (let i = 0; i < 10; i++) { const a = i * 0.628; K.cubuk([Math.cos(a) * 4.02, 10.6, Math.sin(a) * 4.02], [0, 14.6, 0], 0.02, 'saten', 0xb9bdb6, { s: 4 }); } K.kutu(1.2, 2.2, 0.12, 0, 1.05, 3.52, 'sac', 0x4b5a50); b.carp(0, 2, 0, 7, 4, 7); }, 0, 12);
    m.koy(-18, 4, 7, (X, Z) => gozetlemeKur(m.S, { x: X, z: Z, aci: PI / 2, no: 2 })); m.parca(14, -12, 1.6, (b, K) => { const h = 24; for (let k = 0; k < 3; k++) { const a = k * 2.094; K.cubuk([Math.cos(a) * 0.5, -0.3, Math.sin(a) * 0.5], [Math.cos(a) * 0.2, h, Math.sin(a) * 0.2], 0.045, 'metal', 0xb9bcb6, { s: 6 }); for (let q = 0; q < 12; q++) { const c = (k + 1) * 2.094, y = q * 2, e = 0.5 - q * 0.025; K.cubuk([Math.cos(a) * e, y, Math.sin(a) * e], [Math.cos(c) * (e - 0.02), y + 2, Math.sin(c) * (e - 0.02)], 0.018, 'metal', 0xb9bcb6, { s: 4 }); } } K.kure(0.14, 0, h + 0.1, 0, 'isik', 0xff3a2a); b.carp(0, 2, 0, 1.1, 5, 1.1); });
    for (const [x, z, a] of [[16, 8, 0], [20, 8, 0], [24, -2, 1.5]]) m.kont(x, z, a, 1, true); m.kule(24, 22, PI); m.cadir(-4, 18, PI); m.cadir(5, 18, PI); m.sandik(8, 2, 3); m.varil(-8, -6); m.halka(31, 9, ['kafes', 'torba', 'kafes']);
    const X = m.B.x, Z = m.B.z; void X; void Z;
  },
  depo(m) {
    m.koy(-20, -18, 9, (X, Z) => ambarKur(m.S, { x: X, z: Z, aci: 0, g: 14, d: 11, no: 0 })); m.koy(20, -20, 8, (X, Z) => ambarKur(m.S, { x: X, z: Z, aci: 0, g: 12, d: 10, no: 1 })); for (let i = 0; i < 9; i++) m.kont(-30 + i * 7.4, 22 + (i % 2) * 7, 0.04 * i, 1 + (i % 3 === 0), i % 3 === 1); m.bina('karakol', 0, -32, 0); for (const [x, z, a] of [[-30, 2, 0.3], [30, 0, 2], [8, 8, 1.1]]) m.yanik(x, z, a, 'kamyon'); m.varil(-8, -10); m.varil(8, -8); m.sandik(-4, 8, 3); m.sandik(14, 4, 2); m.halka(40, 8, ['bariyer', 'torba', 'kafes']); m.torba(-12, 4, 1.2); m.torba(10, -2, -1.4); m.koy(0, 12, 1.4, (X, Z) => projektor(m.S, X, Z, 9, 0));
  },
  ciftlik(m) {
    m.ev(-20, -14, PI / 2, { kat: 2, g: 12, d: 10 }); m.ev(-22, 12, PI / 2, { kat: 1 }); m.koy(18, -18, 9, (X, Z) => ambarKur(m.S, { x: X, z: Z, aci: -PI / 2, g: 14, d: 11, no: 1 })); m.parca(24, 10, 4.6, (b, K) => { K.torna([[3.2, -1], [3.0, 0], [2.2, 7.5], [0.001, 10.2]], 0, 0, 0, 'tas', 0xd9cfb8, { s: 24 }); K.it(0, 7.6, 2.5, 0, 0, 0.5); for (let i = 0; i < 4; i++) { K.it(0, 0, 0, 0, 0, i * PI / 2); K.cubuk([0, 0, 0], [0, 5.4, 0], 0.07, 'ahsap', 0x5a4630); for (let q = 0; q < 8; q++) K.kutu(1.1, 0.05, 0.03, 0.55, 1.2 + q * 0.55, 0, 'ahsap', 0x7d6242); K.kutu(1.05, 4.2, 0.02, 0.55, 3.2, 0.01, 'kumas', 0xcfc3a4); K.cek(); } K.cek(); K.kutu(1, 2.1, 0.1, 0, 1, 2.95, 'ahsap', 0x5a4028); b.carp(0, 4, 0, 5.2, 9, 5.2); });
    for (const [x, z] of [[4, -26], [8, -24], [6, -29], [-4, 26], [0, 29]]) m.parca(x, z, 1.5, (b, K) => { K.silindir(1.0, 1.0, 1.4, 0, 1.0, 0, 'duz', 0xb89a55, { rx: PI / 2, s: 20 }); K.silindir(0.2, 0.2, 1.42, 0, 1.0, 0, 'duz', 0x9a7f42, { rx: PI / 2, s: 12 }); b.carp(0, 1, 0, 1.9, 2, 1.5); }, m.r() * 3); m.yanik(6, 10, 1.9, 'kamyon'); m.ev(4, 34, PI, { kat: 1, tur: 'tas' }); m.yikik(38, -4, 0.3); m.halka(40, 8, ['torba', 'bariyer']); m.torba(-8, 2, 1.5); m.torba(8, -6, -1.2); m.sandik(-10, -8, 2); m.varil(12, 2);
  },
  us(m) {
    m.koy(0, 36, 6, (X, Z) => nizamiye(m.S, X, Z, 0, 'İKMAL ÜSSÜ')); m.koy(-24, -20, 9, (X, Z) => ambarKur(m.S, { x: X, z: Z, aci: PI / 2, g: 14, d: 11, no: 0 })); m.koy(24, -20, 7, (X, Z) => gozetlemeKur(m.S, { x: X, z: Z, aci: -PI / 2, no: 3 })); m.bina('karakol', 0, -30, 0); for (const [x, z, a] of [[-26, 2, PI / 2], [-26, 11, PI / 2], [-26, 20, PI / 2], [26, 2, -PI / 2], [26, 11, -PI / 2]]) m.cadir(x, z, a); for (const [x, z, k] of [[14, 24, 2], [18, 24, 1], [22, 24, 1]]) m.kont(x, z, 0, k, k === 1); m.kule(-36, -34, 0); m.kule(36, 32, PI);
    m.parca(12, 2, 3.2, (b, K) => { K.torna([[3, 0.02], [3, 0.08], [0.001, 0.08]], 0, 0, 0, 'beton', 0xa9a294, { s: 30 }); K.kutu(0.5, 0.02, 3.4, -0.9, 0.1, 0, 'duz', 0xe9e2d0); K.kutu(0.5, 0.02, 3.4, 0.9, 0.1, 0, 'duz', 0xe9e2d0); K.kutu(1.8, 0.02, 0.5, 0, 0.1, 0, 'duz', 0xe9e2d0); }); m.sandik(-8, -12, 3); m.sandik(-10, -12, 2); m.varil(8, -12); m.halka(44, 11, ['kafes', 'kafes', 'torba']); m.bariyer(-7, 42, 0.1, 2); m.bariyer(7, 46, -0.1, 2); m.koy(-10, 8, 1.4, (X, Z) => projektor(m.S, X, Z, 9, 1));
  },
  kervan(m) {
    for (const [x, z, a] of [[-18, -16, 0], [2, -24, 0], [22, -14, -PI / 2], [-24, 8, PI / 2], [22, 14, -PI / 2], [-6, 28, PI]]) m.bina('ev', x, z, a, { u: 'kas' }); m.yikik(-36, -8, PI / 2); m.yikik(36, 4, PI / 2);
    m.parca(6, 6, 3.6, (b, K) => { K.torna([[3.0, -0.3], [3.0, 0.55], [3.25, 0.55], [3.25, 0.72], [2.6, 0.72], [2.6, 0.1], [0.001, 0.1]], 0, 0, 0, 'tas', 0xb89f78, { s: 30 }); K.silindir(2.62, 2.62, 0.02, 0, 0.44, 0, 'parlak', 0x2f5a62, { s: 30 }); b.carp(0, 0.4, 0, 6.2, 1.0, 6.2); }); for (const [x, z, c] of [[-4, 12, 0x8a3b26], [1, 15, 0x2f5a74], [-10, 8, 0xa8842f], [12, -6, 0x6a4a52]]) m.parca(x, z, 2.1, (b, K, I) => { for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([s * 1.5, 0, q * 1.1], [s * 1.5, q > 0 ? 2.1 : 2.6, q * 1.1], 0.04, 'ahsap', 0x6b5336, { s: 6 }); K.kutu(3.5, 0.03, 2.7, 0, 2.38, 0, 'kumas', c, { rx: 0.22 }); K.kutu(2.8, 0.85, 0.8, 0, 0.42, 0.5, 'ahsap', 0x7d5f3d); for (let i = 0; i < 7; i++) I.kure(0.13, -1.1 + i * 0.37, 0.95, 0.5, 'duz', [0xb5683c, 0x6a7a3a, 0xa8321f][i % 3], { s: 8 }); b.carp(0, 0.5, 0.5, 2.8, 1, 0.8); }, m.r() * 6);
    m.yanik(-12, -4, 0.7, 'binek'); m.halka(38, 8, ['torba', 'kafes']); m.torba(-2, -8, PI, 3); m.torba(14, 2, -1.6, 3);
  },
  kereste(m) {
    const t = (x, z, a) => m.parca(x, z, 3.4, (b, K) => { for (let i = 0; i < 15; i++) { const s = i < 6 ? [i, 0] : i < 11 ? [i - 5.5, 1] : [i - 10, 2]; K.silindir(0.27 + m.r() * 0.05, 0.3, 5.2 + m.r(), 0, 0.3 + s[1] * 0.54, (s[0] - 2.5) * 0.6, 'ahsap', [0x5f4d35, 0x6f5b3f, 0x7a6547][(m.r() * 3) | 0], { rz: PI / 2, s: 12 }); } b.carp(0, 0.9, 0, 5.6, 1.9, 3.6); }, a); for (const [x, z, a] of [[-16, -14, 0], [-16, -6, 0.1], [16, 12, 1.5], [22, 12, 1.5], [-26, 16, 0.4], [8, -24, 0.1]]) t(x, z, a);
    m.parca(20, -16, 7, (b, K) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { K.cubuk([-6 + i * 4, -0.2, s * 3.6], [-6 + i * 4, 4.2, s * 3.6], 0.14, 'ahsap', 0x6b5336, { s: 8 }); b.carp(-6 + i * 4, 2, s * 3.6, 0.35, 4, 0.35); } for (const s of [-1, 1]) K.kutu(13.4, 0.08, 4.4, 0, 4.9, s * 2.0, 'sac', 0x7a5a44, { rx: s * 0.34 }); K.kutu(7, 0.9, 1.2, 0, 0.45, 0, 'saten', 0x4a5a50); K.torna([[0.05, -0.02], [0.75, -0.02], [0.75, 0.02], [0.05, 0.02]], 0, 1.0, 0, 'metal', 0xc9cdc9, { rx: PI / 2, s: 40 }); b.carp(0, 0.5, 0, 7, 1, 1.2); }, 0.15, 12);
    m.ev(-4, 24, PI, { kat: 1, tur: 'tas', g: 9, d: 8 }); m.ev(-28, 0, PI / 2, { kat: 1, g: 9, d: 8 }); m.cadir(10, 28, PI); m.kont(30, -2, 0.1, 1, true); m.yanik(6, 8, 2.6, 'kamyon'); m.halka(38, 8, ['torba', 'bariyer', 'kafes']); m.torba(-8, 4, 1.1); m.torba(8, -8, -2); m.varil(-10, 12);
  },
  pazar(m) {
    for (let i = 0; i < 10; i++) m.parca(-22 + (i % 5) * 10, i < 5 ? -9 : 9, 2.1, (b, K, I) => { const c = [0x8a3b26, 0x2f5a74, 0xa8842f, 0x5c6b3a, 0xb5683c][i % 5]; for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([s * 1.6, 0, q * 1.1], [s * 1.6, q > 0 ? 2.1 : 2.7, q * 1.1], 0.035, 'metal', 0x8b918a, { s: 6 }); K.kutu(3.7, 0.03, 2.8, 0, 2.42, 0, 'kumas', c, { rx: 0.26 }); K.kutu(3.0, 0.85, 0.8, 0, 0.42, 0.5, 'ahsap', 0x7d5f3d); for (let q = 0; q < 6; q++) I.kutu(0.4, 0.2, 0.5, -1.2 + q * 0.48, 0.95, 0.5, 'ahsap', 0xa07c52); b.carp(0, 0.5, 0.5, 3.0, 1, 0.8); }, i < 5 ? 0 : PI);
    for (const [x, z, a] of [[-26, -26, 0], [-8, -28, 0], [12, -27, 0], [-20, 28, PI], [20, 28, PI]]) m.ev(x, z, a); m.bina('pazar', 30, 2, PI / 2); m.yikik(0, 30, PI); m.yanik(-34, 4, 0.3, 'kamyon'); m.yanik(2, 0.5, 1.5, 'binek'); m.halka(42, 7, ['bariyer', 'torba']); m.torba(-10, 0, 1.5); m.torba(12, 0, -1.5);
  }
};

/** Patika, avlu duvarı, tel, elektrik. */
const EK = {
  koy(m) { m.patika([[0, 46], [1, 18], [-3, 0], [2, -20], [-2, -46]], 4.2); m.patika([[-46, 2], [-24, -1], [0, 0], [24, -3], [46, 1]], 4.2); m.duvar([[-32, -22], [-12, -21], [-12, -5]]); m.duvar([[30, -24], [10, -23], [10, -7]]); m.duvar([[-32, 20], [-13, 20], [-13, 5]]); m.duvar([[32, 18], [11, 18]]); m.direkler([[5, 44], [6, 20], [5.5, -6], [6, -32]]); },
  karakol(m) { m.patika([[2, 46], [2, 20], [0, 2]], 4.2); m.patika([[-28, 2], [0, 2], [28, 0]], 3.2); m.duvar([[-26, -28], [0, -30], [26, -28]], true); },
  ocak(m) { m.patika([[0, 48], [4, 20], [2, 4], [12, -8], [30, -14]], 5); m.patika([[2, 4], [-20, 4], [-44, 6]], 4.4); },
  petrol(m) { m.patika([[2, 50], [4, 26], [2, 0], [0, -14]], 5); m.patika([[-48, 0], [-18, 0], [2, 0], [24, -2], [48, 2]], 5); m.duvar([[-42, -36], [-18, -37], [6, -37], [34, -35]], true); m.duvar([[42, -30], [43, 0], [41, 28]], true); m.direkler([[38, 30], [14, 16], [-14, 18], [-38, 28]]); },
  harabe(m) { m.patika([[0, 48], [0, 20], [1, 0], [0, -20], [2, -48]], 5); m.patika([[-48, 0], [-20, -1], [0, 0], [20, 1], [48, 0]], 5); m.duvar([[-30, -28], [-12, -28]]); m.duvar([[14, 16], [32, 16], [32, 32]]); m.direkler([[4, 42], [4.5, 16], [4, -10], [4.5, -38]]); },
  radar(m) { m.patika([[6, 44], [5, 22], [0, 2], [0, -8]], 4); m.duvar([[-28, -26], [0, -28], [28, -25], [30, 0]], true); },
  depo(m) { m.patika([[0, 48], [2, 14], [0, -8], [-18, -8]], 5); m.patika([[0, -8], [22, -9], [44, -6]], 5); m.duvar([[-40, 36], [-10, 38], [26, 38]], true); m.direkler([[36, 20], [34, -6], [36, -32]]); },
  ciftlik(m) { m.patika([[0, 48], [2, 18], [0, 0], [4, -18], [2, -46]], 3.8); m.duvar([[-36, -26], [-8, -27]]); m.duvar([[-36, 24], [-12, 24], [-12, 40]]); m.duvar([[36, 20], [36, -6]], true); m.direkler([[-6, 44], [-6, 18], [-7, -8], [-6, -34]]); },
  us(m) { m.patika([[0, 50], [0, 20], [0, 0], [0, -18]], 5.4); m.patika([[-18, -6], [0, -6], [18, -6]], 4.4); for (const P2 of [[[-44, 38], [-8, 38]], [[8, 38], [44, 38]], [[-44, 38], [-44, -38]], [[44, 38], [44, -38]], [[-44, -38], [44, -38]]]) m.duvar(P2, true); },
  kervan(m) { m.patika([[0, 46], [-2, 16], [0, 0], [4, -14], [2, -44]], 4); m.patika([[-44, 0], [0, 0], [44, 2]], 4); m.duvar([[-30, -24], [-10, -25]]); m.duvar([[12, 24], [32, 24]]); },
  kereste(m) { m.patika([[0, 46], [0, 16], [-2, 0], [6, -14]], 4.6); m.patika([[-2, 0], [-22, 6], [-44, 4]], 4.2); },
  pazar(m) { m.patika([[-50, 0], [-24, 0], [0, 0], [24, 0], [50, 0]], 5.4); m.patika([[2, 46], [4, 20], [0, 0], [4, -20], [2, -46]], 4); m.duvar([[-38, -36], [-16, -37]]); m.duvar([[26, -36], [38, -34], [38, -14]]); m.direkler([[-40, 4.5], [-14, 5], [14, 4.5], [40, 5]]); }
};

/** Mevkileri ve ana yolları bağlayan toprak yollar: yolu harita kaydından çıkarılmıştır. */
function yollar(S) { for (const P2 of BOLGE_YOL) toprakYol(S, P2, 4.8); }

export class BolgeYapi {
  constructor(D, dil) { this.D = D; this.dil = dil; this.L = new Map(); }
  kur() {
    const D = this.D, kn = D.kapilar.liste.length; this.nesne = new THREE.Group(); this.nesne.name = 'bolgeler'; const kutular = [], zemin = [], siper = [], yol = [];
    BOLGELER.forEach((B, no) => {
      const S = { arazi: D.arazi, nesne: new THREE.Group(), karo: 60 }; for (const k of ['carpisanlar', 'siperler', 'icZeminler', 'etkilesimler', 'yolAlanlari', 'kapilar', 'yetkiliYerleri', 'oturaklar', 'evKapilari', 'isiklar']) S[k] = []; S.nesne.name = 'bolge-' + B.id;
      const m = new Masa(S, D, B, no); m.oynar = []; m.kutu = (x, z, g, d, h) => { const y = D.arazi.yukseklik(x, z); S.carpisanlar.push(new THREE.Box3(new THREE.Vector3(x - g / 2, y - 0.5, z - d / 2), new THREE.Vector3(x + g / 2, y + h, z + d / 2))); }; try { KUR[B.tur](m); EK[B.tur]?.(m); m.serp(); } catch (e) { console.error('bolge ' + B.id + ' ' + e.stack); }
      /* gönder */ donatim(S, B.x, B.z, (b, K) => { K.torna([[1.5, -0.4], [1.5, 0.22], [1.1, 0.22], [1.1, 0.46], [0.001, 0.46]], 0, 0, 0, 'beton', 0xa9a294, { s: 24 }); K.cubuk([0, 0.4, 0], [0, 10.4, 0], 0.07, 'metal', 0xb9b9b2, { s: 12, r2: 0.045 }); K.kure(0.1, 0, 10.46, 0, 'metal', 0xc2a24a, { s: 12 }); b.carp(0, 0.6, 0, 2.0, 1.4, 2.0); }, { ad: 'bolge' });
      donatimBitir(S, { ad: 'bolge', gorus: 44 }); this.nesne.add(S.nesne); const y = D.arazi.yukseklik(B.x, B.z); this.L.set(B.id, { B, S, y, m, oynar: m.oynar, kons: m.dolu }); kutular.push(...S.carpisanlar); zemin.push(...S.icZeminler); siper.push(...S.siperler); yol.push(...S.yolAlanlari);
    });
    { const S = { arazi: D.arazi, nesne: new THREE.Group(), karo: 90 }; for (const k of ['carpisanlar', 'siperler', 'icZeminler', 'etkilesimler', 'yolAlanlari', 'kapilar']) S[k] = []; yollar(S); donatimBitir(S, { ad: 'bolge-yol' }); this.nesne.add(S.nesne); yol.push(...S.yolAlanlari); this.yollar = S.yolAlanlari; }
    /* kapılar normal kapı düzenine katılır */ for (const k of D.kapilar.liste.slice(kn)) { const a = Math.floor(k.konum.x / 8) + ',' + Math.floor(k.konum.z / 8); if (!D.kapilar.hucre.has(a)) D.kapilar.hucre.set(a, []); D.kapilar.hucre.get(a).push(k); kutular.push(k.kutu); }
    for (const c of [D.cimen, D.uzakOt]) if (c) { const A = c.A.ADIM; for (const o of [...zemin, ...yol]) { const r = Math.max(o.yarimG, o.yarimD) + 0.4; for (let x = Math.floor((o.x - r) / A); x <= (o.x + r) / A; x++) for (let z = Math.floor((o.z - r) / A); z <= (o.z + r) / A; z++) { const dx = x * A - o.x, dz = z * A - o.z; if (Math.abs(dx * o.c - dz * o.s) < o.yarimG + 0.4 && Math.abs(dx * o.s + dz * o.c) < o.yarimD + 0.4) c.dolu.add(x * 4096 + z); } } }
    return { nesne: this.nesne, kutular, zemin, siper };
  }
  /** Uzak bölge çizilmez; pompa döner. */
  guncelle(dt, kam) { for (const q of this.L.values()) { const u = Math.hypot(kam.x - q.B.x, kam.z - q.B.z); q.S.nesne.visible = u < 640; if (u < 260) for (const p of q.oynar) p.guncelle(dt, 1); } }
}

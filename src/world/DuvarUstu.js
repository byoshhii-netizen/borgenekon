/* ============================================================
   DuvarUstu.js — DUVARLARIN ÜSTÜNDEKİ İŞLER

   Klima dış ünitesi, yağmur borusu, kablo kanalı, sayaç dolabı,
   kafesli lamba, havalandırma, çanak, yangın hortumu, çatlak
   sıva yaması… Her yapının dış yüzü gezilir; parça ancak arkası
   dolu duvar (pencere, kapı değil), önü boşsa konur. Duvarın
   dolu olduğu yapının kendi engel kutularından anlaşılır, bu
   yüzden yeni yapılara da kendiliğinden uyar.

   Yalnız yakında çizilir; karo başına tek ağ.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { ayarlar } from '../core/Settings.js';
import { KATMAN, yapiMalzemeleri } from './YapiMalzeme.js';
import { yapiKaydi, icMekanlar } from './Mimar.js';
import { kapiKaydi } from './Kapilar.js';
import { pahli } from './Kaporta.js';
import { zar, panel, menfez, buat, hat, hortum, tutamak, civataSira } from './Greeble.js';

const PI = Math.PI, KARO = 46, KA = 0x1b1d1c, SAC = 0xb9bcb6, ara = (r, a, b) => a + r() * (b - a);

/* parçalar: x duvar boyunca, y yukarı (parçanın ortası), z dışarı. [ağırlık, en, boy, alt kot aralığı, çizim(K, r, y)] */
const klima = (K, r) => { pahli(K, 0.82, 0.56, 0.3, 0, 0, 0.24, 'saten', 0xd6d3c6, { pah: 0.02 }); K.torna([[0.001, 0], [0.22, 0.004], [0.22, 0.012]], -0.12, 0, 0.392, 'duz', 0x151716, { rx: PI / 2, s: 18 }); for (const q of [0.09, 0.16, 0.23]) K.simit(q, 0.005, -0.12, 0, 0.405, 'metal', 0x8d928d, { s: 16, k: 3 }); for (let i = 0; i < 4; i++) K.cubuk([-0.12 - Math.cos(i * PI / 4) * 0.23, -Math.sin(i * PI / 4) * 0.23, 0.402], [-0.12 + Math.cos(i * PI / 4) * 0.23, Math.sin(i * PI / 4) * 0.23, 0.402], 0.004, 'metal', 0x8d928d, { s: 4 }); for (let i = 0; i < 9; i++) K.kutu(0.18, 0.008, 0.012, 0.27, -0.2 + i * 0.05, 0.394, 'saten', 0xa9a698); for (const s of [-1, 1]) { K.kutu(0.04, 0.04, 0.4, s * 0.3, -0.31, 0.2, 'metal', 0x6d736f); K.cubuk([s * 0.3, -0.31, 0.38], [s * 0.3, -0.58, 0.01], 0.013, 'metal', 0x6d736f, { s: 5 }); } hortum(K, [0.42, -0.1, 0.2], [0.52, 0.36, 0.03], { n: 2, r: 0.014, sark: 0.1, renk: [0xd9d6cb, 0x2a2c2a] }); if (r() < 0.6) K.kutu(0.05, 0.5, 0.003, 0.1, -0.62, 0.003, 'duz', 0x5a4a38); };
const PARCA = [
  [5, 1.3, 1.2, [2.0, 9], klima],
  [4, 0.4, 0.5, [1.3, 3.4], (K, r) => { buat(K, 0, 0, 0, ara(r, 0.2, 0.34), ara(r, 0.26, 0.42)); const u = ara(r, 0.4, 1.1); hat(K, [[0, -0.2], [0, -0.2 - u]], 0.016, 0.03, { renk: 0x8d948f, ara: 0.3 }); }],
  [3, 0.95, 1.2, [0.9, 1.6], (K, r) => { /* sayaç dolabı */ pahli(K, 0.8, 1.0, 0.2, 0, 0, 0.1, 'saten', 0x9aa09a, { pah: 0.02 }); K.it(0, 0, 0.2); panel(K, -0.19, 0, 0.36, 0.92, 0, { renk: 0x9aa09a, kenar: 0x6d736f }); panel(K, 0.19, 0, 0.36, 0.92, 0, { renk: 0x9aa09a, kenar: 0x6d736f }); K.kutu(0.12, 0.1, 0.004, 0.19, 0.2, 0.036, 'saten', 0xe0b52a); K.cek(); for (const x of [-0.25, -0.12, 0.05]) hat(K, [[x, 0.5], [x, 0.5 + ara(r, 0.3, 0.8)]], 0.016, 0.05, { renk: 0x6d736f, ara: 0.3 }); }],
  [2, 0.4, 0.5, [2.3, 3.4], (K) => { /* kafesli lamba */ K.torna([[0.10, 0], [0.11, 0.02], [0.09, 0.06]], 0, 0, 0.0, 'metal', 0x4a4d45, { rx: PI / 2, s: 18 }); K.torna([[0.07, 0], [0.075, 0.05], [0.05, 0.13], [0.001, 0.15]], 0, 0, 0.05, 'isik', 0xffe2b0, { rx: PI / 2, s: 16 }); for (let i = 0; i < 4; i++) { const a = i * PI / 4, c = Math.cos(a), s = Math.sin(a); K.boru([[-c * 0.09, -s * 0.09, 0.05], [-c * 0.085, -s * 0.085, 0.15], [0, 0, 0.22], [c * 0.085, s * 0.085, 0.15], [c * 0.09, s * 0.09, 0.05]], 0.005, 'metal', 0x4a4d45, { s: 4, n: 9 }); } K.simit(0.09, 0.005, 0, 0, 0.12, 'metal', 0x4a4d45, { s: 16, k: 5 }); hat(K, [[0, 0.1], [0, 0.5]], 0.012, 0.03, { renk: 0x6d736f, ara: 0.25 }); }],
  [3, 0.6, 0.5, [2.2, 6], (K, r) => menfez(K, 0, 0, ara(r, 0.36, 0.6), ara(r, 0.26, 0.42), 0, { renk: 0x8d948f })],
  [2, 1.0, 0.9, [3.0, 9], (K, r) => { /* çanak */ const a = ara(r, -0.7, 0.7); K.boru([[0, -0.1, 0], [0, -0.1, 0.24], [0, 0.12, 0.32]], 0.02, 'metal', 0x6d736f, { s: 7 }); K.it(0, 0.12, 0.34, a, -0.5); K.torna([[0.02, 0], [0.22, 0.03], [0.36, 0.11], [0.37, 0.115], [0.36, 0.1]], 0, 0, 0, 'saten', 0xc9c6ba, { rx: PI / 2, s: 28 }); K.cubuk([0, -0.33, 0.08], [0, -0.02, 0.44], 0.01, 'metal', 0x6d736f); K.kutu(0.05, 0.05, 0.1, 0, 0, 0.42, 'saten', 0x3a3d3a); K.cek(); K.boru([[0, -0.1, 0.05], [0.12, -0.4, 0.02], [0.1, -0.9, 0.015]], 0.006, 'duz', KA, { s: 4 }); }],
  [0.6, 0.7, 0.8, [1.0, 1.5], (K) => { /* yangın dolabı */ pahli(K, 0.6, 0.7, 0.2, 0, 0, 0.1, 'saten', 0xa8281c, { pah: 0.02 }); K.kutu(0.46, 0.44, 0.006, 0, -0.04, 0.203, 'parlak', 0x2b3a3c); for (const q of [0.06, 0.1, 0.14, 0.18]) K.simit(q, 0.013, 0, -0.04, 0.208, 'saten', 0xc9b98a, { s: 22, k: 5 }); K.kutu(0.3, 0.07, 0.004, 0, 0.27, 0.203, 'saten', 0xf0ece0); tutamak(K, 0.2, 0.2, 0.08, 0.2); }],
  [3, 2.6, 0.4, [2.2, 7], (K, r) => { /* kablo kanalı */ const r2 = ara(r, 0.012, 0.02), n = 2 + ((r() * 3) | 0); for (let i = 0; i < n; i++) hat(K, [[-1.2, (i - 1) * 0.06], [ara(r, 0.4, 1.2), (i - 1) * 0.06], [ara(r, 0.4, 1.2), (i - 1) * 0.06 - 0.12]].slice(0, 2), r2, 0.035, { renk: [0x8d948f, 0x3a3d3a, 0x8a5a44][i % 3], ara: 0.6 }); buat(K, -1.2, 0, 0, 0.18, 0.22); }],
  [2, 1.0, 1.1, [0.8, 6], (K, r) => { /* dökülmüş sıva: altından tuğla */ for (let i = 0; i < 9; i++) K.kutu(ara(r, 0.2, 0.44), 0.075, 0.012, (r() - 0.5) * 0.5, -0.32 + i * 0.082, 0.004, 'tugla', 0x9a5f46); }],
  [2, 0.8, 0.9, [1.3, 2], (K, r) => { /* uyarı levhası ve ilan */ const c = [0xe0b52a, 0xe6e3d6, 0xb3261c, 0x2f5a74][(r() * 4) | 0]; K.kutu(0.5, 0.36, 0.012, 0, 0.1, 0.01, 'saten', c); K.kutu(0.44, 0.05, 0.004, 0, 0.2, 0.017, 'duz', 0x1b1d1c); for (let i = 0; i < 3; i++) K.kutu(ara(r, 0.2, 0.42), 0.022, 0.004, 0, 0.1 - i * 0.05, 0.017, 'duz', 0x1b1d1c); civataSira(K, -0.22, 0.25, 0.22, 0.25, 0.014, 2, 0.007); }]
];
const ATLA = /cadir|kulube-wc|siginak|kopru|set$|orgu|projektor|gozkule|korugan|dolgu|yigin|gerilim|anit|ucak|pist/;

export function duvarUstuKur(D, bolumler) {
  const nesne = new THREE.Group(), r = zar(613); nesne.name = 'duvar-ustu'; const IZ = new Map(), H = (x, z) => Math.floor(x / 6) * 4096 + Math.floor(z / 6);
  for (const s of bolumler) for (const k of s?.carpisanlar ?? []) { if (!k.min || k.max.x - k.min.x > 200 || k.esya || k.kapi) continue; for (let i = Math.floor(k.min.x / 6); i <= Math.floor(k.max.x / 6); i++) for (let j = Math.floor(k.min.z / 6); j <= Math.floor(k.max.z / 6); j++) { const q = i * 4096 + j; let L = IZ.get(q); if (!L) IZ.set(q, L = []); L.push(k); } }
  const CAMLI = (x, y, z) => { for (const k of IZ.get(H(x, z)) ?? []) if (k.cam && x > k.min.x - 0.25 && x < k.max.x + 0.25 && y > k.min.y - 0.12 && y < k.max.y + 0.12 && z > k.min.z - 0.25 && z < k.max.z + 0.25) return true; return false; };
  const dolu = (x, y, z) => { for (const k of IZ.get(H(x, z)) ?? []) { if (y < k.min.y || y > k.max.y || x < k.min.x || x > k.max.x || z < k.min.z || z > k.max.z) continue; if (k.aciY) { const c = Math.cos(k.aciY), s = Math.sin(k.aciY), a = x - k.mx, b = z - k.mz; if (Math.abs(a * c - b * s) > k.yx || Math.abs(a * s + b * c) > k.yz) continue; } return true; } return false; };
  const kapilar = kapiKaydi.liste.map((k) => k.konum ?? k.kok?.position).filter(Boolean), kapida = (x, y, z) => kapilar.some((k) => Math.abs(k.y - y) < 3.2 && (k.x - x) ** 2 + (k.z - z) ** 2 < 1.7), ISIK = [], karolar = new Map(), top = PARCA.reduce((a, q) => a + q[0], 0); let n = 0;
  const kur = (X, Y, Z, ry, f) => { const no = Math.floor(X / KARO) * 1000 + Math.floor(Z / KARO); let K = karolar.get(no); if (!K) karolar.set(no, K = { K: new Kurucu(KATMAN), x: 0, y: 0, z: 0, n: 0 }); K.x += X; K.y += Y; K.z += Z; K.n++; K.K.it(X, Y, Z, ry); f(K.K); K.K.cek(); n++; };
  for (const b of [...yapiKaydi]) {
    if (ATLA.test(b.ad) || !b.g || b.g < 2.6 || b.d < 2.2) continue; const c = Math.cos(b.aci), s = Math.sin(b.aci), W = (x, z) => [b.x + x * c + z * s, b.z - x * s + z * c];
    for (const [yon, uz, ur] of [[0, b.d / 2, b.g / 2], [PI, b.d / 2, b.g / 2], [PI / 2, b.g / 2, b.d / 2], [-PI / 2, b.g / 2, b.d / 2]]) {
      const nx = Math.sin(yon), nz = Math.cos(yon), tx = Math.cos(yon), tz = -Math.sin(yon), P = (q, w) => W(nx * w + tx * q, nz * w + tz * q);
      /* yüzün gerçek yerini bul: engel nerede başlıyor */ const yuz = (q, y) => { for (let w = uz + 0.5; w > uz - 0.6; w -= 0.04) { const [X, Z] = P(q, w); if (dolu(X, y, Z)) return w + 0.02; } return null; };
      const kondu = [], den = Math.round(ur * (yon === 0 ? 1.1 : 2.1) * (ayarlar.sade ? 0.4 : 1));
      for (let t = 0; t < den; t++) { let w = r() * top, S = PARCA[0]; for (const q of PARCA) if ((w -= q[0]) <= 0) { S = q; break; } const [, en, boy, kot, f] = S; if (kondu.filter((k) => k[4] === S).length >= (en > 2 ? 2 : S === PARCA[0] ? 5 : 1 + (ur > 9))) continue; if (en > ur * 2 - 0.4) continue; const q = (r() * 2 - 1) * (ur - en / 2 - 0.2), y = ara(r, kot[0], Math.min(kot[1], kot[0] + 1.2 + r() * 8)), Y = b.y + y; if (kondu.some((k) => Math.abs(k[0] - q) < (k[2] + en) / 2 + 0.1 && Math.abs(k[1] - y) < (k[3] + boy) / 2 + 0.1)) continue; const yer = yuz(q, Y); if (yer === null) continue;
        /* arkası baştan başa dolu, önü boş mu? */ let ok = true; for (const [a, e] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [-1, 0], [1, 0]]) { const qx = q + a * (en / 2 + 0.06), yy = Y + e * (boy / 2 + 0.06), [X, Z] = P(qx, yer - 0.07), [X2, Z2] = P(qx, yer + 0.12), [X3, Z3] = P(qx, yer + 0.34); if (!dolu(X, yy, Z) || CAMLI(X, yy, Z) || dolu(X2, yy, Z2) || dolu(X3, yy, Z3)) { ok = false; break; } } const [X, Z] = P(q, yer); if (!ok || kapida(X, Y, Z)) continue; kondu.push([q, y, en, boy, S]); kur(X, Y, Z, b.aci + yon, (K) => f(K, r, y)); if (f === PARCA[3][4]) ISIK.push([X, Y, Z]); }
      /* köşelerde yağmur borusu: dipten duvarın tepesine */ if (yon !== 0 && r() < 0.75) { const q = (r() < 0.5 ? -1 : 1) * (ur - 0.28), yer = yuz(q, b.y + 1.4); if (yer !== null) { let y = 0.5, ok = true; for (; y < 24; y += 0.3) { const [X, Z] = P(q, yer - 0.06), [X2, Z2] = P(q, yer + 0.1); if (dolu(X2, b.y + y, Z2)) { ok = false; break; } if (!dolu(X, b.y + y, Z)) break; } const [X, Z] = P(q, yer), h = y - 0.25; if (ok && h > 2.2 && !kapida(X, b.y + 1, Z)) kur(X, b.y, Z, b.aci + yon, (K) => { K.cubuk([0, 0.12, 0.08], [0, h - 0.2, 0.08], 0.05, 'metal', SAC, { s: 12 }); K.boru([[0, 0.2, 0.08], [0, 0.08, 0.1], [0, 0.03, 0.26]], 0.05, 'metal', SAC, { s: 12 }); K.boru([[0, h - 0.24, 0.08], [0, h - 0.08, 0.09], [0, h, 0.02]], 0.05, 'metal', SAC, { s: 12 }); pahli(K, 0.24, 0.2, 0.16, 0, h - 0.1, 0.09, 'metal', SAC, { pah: 0.02 }); for (let e = 0.6; e < h - 0.3; e += 1.3) { K.simit(0.053, 0.009, 0, e, 0.08, 'metal', 0x6d736f, { rx: PI / 2, s: 14, k: 5 }); K.kutu(0.15, 0.03, 0.03, 0, e, 0.018, 'metal', 0x6d736f); } K.kutu(0.3, 0.9, 0.003, 0.02, 0.5, 0.003, 'duz', 0x6e6a58); }); } }
    }
  }
  for (const q of karolar.values()) { const g = new THREE.Group(); q.K.bitir(g, yapiMalzemeleri(), { ad: 'duvar-ustu', golge: false }); nesne.add(g); g.traverse((k) => { if (k.isMesh) k.raycast = () => {}; }); icMekanlar.liste.push({ ic: g, konum: new THREE.Vector3(q.x / q.n, q.y / q.n, q.z / q.n), r: ayarlar.sade ? 46 : 68 }); }
  return { nesne, sayi: n };
}

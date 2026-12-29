/* ============================================================
   BicakTurleri.js — BIÇAK KOLEKSİYONU

   Her bıçağın kendi namlusu, kabzası, malzemesi ve kendi çevirme
   hareketi vardır. Kabzalar aynı avuca göre ölçülüdür: parmaklar
   hepsinde kabzaya değer (bkz. Bicak.js, TUTUŞ).

   Eksen: +X uç, +Y sırt, −Y ağız, kabza merkezi orijinde.
   ============================================================ */
import * as THREE from 'three';
import { pahliKutu, yanProfil, torna } from './Shapes.js';
import { tufekMalzemeleri } from './TufekUstasi.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { YENI_BICAKLAR, YENI_KUR, kolMalzeme } from './BicakKoleksiyon.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

/** nadir: 0 sıradan, 1 nadir, 2 değerli, 3 efsane. sure: X gösterisinin saniyesi. */
export const BICAKLAR = {
  sungu: { ad: 'Komando süngüsü', fiyat: 0, nadir: 0, sure: 3.6, aciklama: 'Birliğin zimmetli bıçağı. Halkasından parmak geçer, üç tur atar, havada takla atıp avuca döner.' },
  sustali: { ad: 'Sustalı', fiyat: 1800, nadir: 0, sure: 3.4, savurma: 0.44, hasar: 60, aciklama: 'Düğmeye basınca namlu kabzadan fırlar. Kapanır, bilekten savrulur, yeniden açılır.' },
  atma: { ad: 'Fırlatma bıçağı', fiyat: 2200, nadir: 0, sure: 3.4, savurma: 0.42, hasar: 58, aciklama: 'Tek parça çelik, sapı ipek sargılı. Yükseğe atılır, üç takla atar, halkasından yakalanır.' },
  kelebek: { ad: 'Kelebek', fiyat: 3200, nadir: 1, sure: 4.2, savurma: 0.45, hasar: 63, aciklama: 'İki kanatlı kabza namlunun üstüne katlanır. Parmak arasında açılıp kapanır, gözün yetişmez.' },
  avci: { ad: 'Avcı', fiyat: 3600, nadir: 1, sure: 3.6, savurma: 0.54, hasar: 78, menzil: 2.75, aciklama: 'Geyik boynuzu saplı iri bıçak. Açık avuçta kendi ekseninde yuvarlanır, sonra bir takla atar.' },
  hancer: { ad: 'Çift ağızlı hançer', fiyat: 4400, nadir: 1, sure: 3.4, savurma: 0.46, hasar: 70, aciklama: 'İki yanı da keser. Açık avucun üstünde pervane gibi döner.' },
  tanto: { ad: 'Tanto', fiyat: 5200, nadir: 2, sure: 4.0, savurma: 0.47, hasar: 74, aciklama: 'Su verilmiş ağzında dalga izi durur. Bir tur atar, durur, namlusunu gösterir, sonra iki turda avuca oturur.' },
  kukri: { ad: 'Kukri', fiyat: 6000, nadir: 2, sure: 3.7, savurma: 0.58, hasar: 88, menzil: 2.7, aciklama: 'Ucu ağır, öne kırık namlu. Kendi ağırlığıyla koca bir çember çizer.' },
  iskelet: { ad: 'İskelet', fiyat: 7200, nadir: 2, sure: 3.8, savurma: 0.42, hasar: 68, aciklama: 'Gövdesi boşaltılmış, iki halkalı. Bir ileri bir geri döner, eksenini şaşırtır.' },
  karambit: { ad: 'Pençe', fiyat: 8800, nadir: 3, sure: 4.0, savurma: 0.40, hasar: 76, aciklama: 'Pars pençesi gibi kıvrık. Halkası parmakta, durmadan döner; hızlanır, yavaşlar, ters yöne geçer.' },
  yatagan: { ad: 'Yatağan hançer', fiyat: 12000, nadir: 3, sure: 4.2, savurma: 0.48, hasar: 84, menzil: 2.7, aciklama: 'Altın kakmalı şam çeliği, fildişi kabza. Elin sırtından aşar, avuca iner, bir daha aşar.' },
  ...YENI_BICAKLAR
};
export const BICAK_SIRASI = Object.keys(BICAKLAR);
export const NADIRLIK = [{ ad: 'Sıradan', renk: '#a9b3ad', agirlik: 46 }, { ad: 'Nadir', renk: '#6fa8dc', agirlik: 33 }, { ad: 'Değerli', renk: '#c48be0', agirlik: 16 }, { ad: 'Efsane', renk: '#f0b34a', agirlik: 5 }];
/** Bıçak kasası: yalnız oyun parasıyla açılır. İki taneden biri sende varsa bedelinin üçte biri geri döner. */
export const KASA = { ad: 'Bıçak kasası', fiyat: 1500, iade: 0.33 };
/** Her bıçağın çıkma olasılığı (0-1). */
export function kasaOranlari() { const L = BICAK_SIRASI.filter((k) => k !== 'sungu' && !BICAKLAR[k].kasalik), n = [0, 0, 0, 0]; for (const k of L) n[BICAKLAR[k].nadir]++; return Object.fromEntries(L.map((k) => [k, NADIRLIK[BICAKLAR[k].nadir].agirlik / 100 / n[BICAKLAR[k].nadir]])); }
/** Kasadan her zaman bıçak çıkmaz: yarısına yakını teselli erzağıdır. yuzde: toplamdaki payı */
export const KASA_BOS = { 'e:sigara': { ad: 'Bir paket Zarlement', model: 'sigara', yuzde: 19, etki: { sigara: 20 } }, 'e:cay': { ad: 'Üç bardak çay', model: 'cay', yuzde: 16, etki: { icecek: { tur: 'cay', adet: 3 } } }, 'e:kahve': { ad: 'İki fincan kahve', model: 'kahve', yuzde: 13, etki: { icecek: { tur: 'kahve', adet: 2 } } } };
export const KASA_BICAK_PAYI = 100 - Object.values(KASA_BOS).reduce((t, q) => t + q.yuzde, 0);
/** Bıçak anahtarı ya da KASA_BOS anahtarı. */
export function kasadanCikan(r = Math.random() * 100) { for (const k in KASA_BOS) { r -= KASA_BOS[k].yuzde; if (r < 0) return k; } return kasadanCek(); }
/** Bıçağı doğrudan almanın BorParası bedeli. */
export const bicakBp = (b) => [40, 90, 180, 400][b.nadir] + Math.round(b.fiyat / 200);
export function kasadanCek(r = Math.random()) { let t = 0; const O = kasaOranlari(); for (const k in O) { t += O[k]; if (r < t) return k; } return 'sustali'; }

/* ---------------- malzemeler ---------------- */
let MAL = null;
function resim(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 8; d.wrapS = THREE.RepeatWrapping; return d; }
const sam = (koyu, acik) => resim(1024, 256, (g, w, h) => { g.fillStyle = koyu; g.fillRect(0, 0, w, h); g.lineWidth = 2.2; for (let i = -10; i < 46; i++) { g.strokeStyle = i % 3 ? acik : '#e8edf0'; g.globalAlpha = 0.35 + (i * 7 % 5) * 0.11; g.beginPath(); for (let x = 0; x <= w; x += 6) { const y = i * 7 + Math.sin(x * 0.021 + i * 0.32) * 13 + Math.sin(x * 0.057 - i * 0.9) * 6 + Math.sin(x * 0.0073 + i) * 11; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1; });
const kakma = () => resim(1024, 256, (g, w, h) => { g.drawImage(sam('#3b444a', '#8f9ba3').image, 0, 0); g.strokeStyle = '#e2b34c'; g.fillStyle = '#e2b34c'; g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); for (let x = 60; x < 760; x += 4) { const y = 178 - 40 + Math.sin(x * 0.03) * 24; x > 60 ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); for (let i = 0; i < 7; i++) { const x = 90 + i * 105, s = i % 2 ? 1 : -1, y = 138 + Math.sin(x * 0.03) * 24; g.lineWidth = 4.5; g.beginPath(); for (let a = 0; a < 5.6; a += 0.16) { const r = 27 * (1 - a / 6.4); const X = x + 30 + Math.cos(a) * r, Y = y + s * (26 + Math.sin(a) * r); a ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.beginPath(); g.ellipse(x - 14, y - s * 20, 15, 6.5, s * 0.7, 0, 7); g.fill(); g.beginPath(); g.arc(x + 58, y - s * 14, 5, 0, 7); g.fill(); } g.lineWidth = 3; for (const y of [54, 226]) { g.beginPath(); g.moveTo(40, y); g.lineTo(800, y); g.stroke(); } });
const tavlama = () => resim(1024, 64, (g, w, h) => { const d = g.createLinearGradient(0, 0, w, 0); [['#d9b56a', 0], ['#c9793a', 0.13], ['#a03f78', 0.28], ['#5a3fc4', 0.45], ['#2a6be0', 0.62], ['#3aa9d6', 0.8], ['#9fc8c4', 1]].forEach(([c, t]) => d.addColorStop(t, c)); g.fillStyle = d; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + (i * 13 % 7) * 0.008})`; g.fillRect(i * 53 % w, 0, 2 + i % 9, h); } });
const hamon = () => resim(1024, 256, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#8d979d'); d.addColorStop(0.55, '#a7b0b5'); d.addColorStop(1, '#dfe5e8'); g.fillStyle = d; g.fillRect(0, 0, w, h); /* canvas üstü sırt */ const cz = (k, r, kal) => { g.strokeStyle = r; g.lineWidth = kal; g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = h * 0.60 + k + Math.sin(x * 0.034) * 13 + Math.sin(x * 0.083 + 1) * 7 + Math.sin(x * 0.013) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }; cz(16, 'rgba(240,246,248,.55)', 26); cz(0, 'rgba(255,255,255,.95)', 5); cz(-7, 'rgba(110,122,130,.6)', 5); });
const pars = () => resim(1024, 256, (g, w, h) => { const d = g.createLinearGradient(0, 0, w, 0); d.addColorStop(0, '#1a0c0c'); d.addColorStop(0.35, '#7a1410'); d.addColorStop(0.7, '#e0461c'); d.addColorStop(1, '#ffc14a'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = '#120808'; for (let i = 0; i < 26; i++) { const x = i * 41 + (i * 17 % 13), ust = i % 2, k = 9 + (i * 7 % 9); g.beginPath(); g.moveTo(x, ust ? 0 : h); g.quadraticCurveTo(x + 26, h * (ust ? 0.28 : 0.72), x + 14 + k, h * (ust ? 0.62 : 0.34)); g.quadraticCurveTo(x + 34, h * (ust ? 0.26 : 0.74), x + 24 + k, ust ? 0 : h); g.fill(); } });
const boynuz = () => resim(512, 256, (g, w, h) => { g.fillStyle = '#c7a878'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const y = i * 29 % h, x = i * 71 % w; g.strokeStyle = i % 3 ? 'rgba(92,60,30,.55)' : 'rgba(240,222,184,.6)'; g.lineWidth = 2 + i % 6; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40, y + 6, x + 80, y - 8, x + 60 + i % 90, y + 3); g.stroke(); } });
function malzemeler() {
  if (MAL) return MAL; const m = (r, p, e, x = {}) => new THREE.MeshStandardMaterial({ color: r, roughness: p, metalness: e, ...x }), y = (q, o) => silahYuzeyi(q, o);
  return MAL = {
    tas: y(m(0xb4bcc2, 0.28, 0.86), { tane: 0.03, asinma: 0.05 }), keskin: m(0xf4f8fa, 0.10, 0.9), koyu: y(m(0x24282b, 0.42, 0.72), { tane: 0.10, asinma: 0.35 }), saten: y(m(0x7f888e, 0.36, 0.85), { tane: 0.05, asinma: 0.12 }), pirinc: y(m(0xd0a23e, 0.26, 0.92), { tane: 0.04, asinma: 0.10 }), altin: m(0xe8b84a, 0.20, 0.96), siyah: m(0x0b0c0d, 0.6, 0.3),
    boynuz: m(0xffffff, 0.52, 0.03, { map: boynuz() }), fildisi: m(0xeee3c8, 0.34, 0.03), ceviz: y(m(0x4a2814, 0.44, 0.03), { tane: 0.05, lif: 1 }), kirmizi: m(0xa3161c, 0.42, 0.06), yakut: m(0xd01024, 0.06, 0.2, { emissive: 0x3a0006 }), ipek: m(0x1c2a4a, 0.72, 0.04), vatoz: y(m(0xd8d2c0, 0.7, 0.02), { tane: 0.7 }), sedef: m(0x9fc3c8, 0.18, 0.35), karbon: y(m(0x17191b, 0.55, 0.25), { tane: 0.55 }), turkuaz: m(0x1f9aa0, 0.3, 0.1),
    sam: m(0xffffff, 0.30, 0.84, { map: sam('#87929a', '#5b666d') }), kakma: m(0xffffff, 0.28, 0.86, { map: kakma() }), tav: m(0xffffff, 0.20, 0.88, { map: tavlama() }), hamon: m(0xffffff, 0.16, 0.9, { map: hamon() }), pars: m(0xffffff, 0.24, 0.62, { map: pars() })
  };
}

/* ---------------- namlu ---------------- */
const egri = (L, t) => { for (let i = 1; i < L.length; i++) if (t <= L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i], u = (t - a) / (c - a || 1), s = u * u * (3 - 2 * u); return b + (d - b) * (s * 0.4 + u * 0.6); } return L[L.length - 1][1]; };
/**
 * sirt, agiz: [[t, y]] · kal: yarı kalınlık · yay: kavis açısı (radyan, + aşağı) · cift: iki ağızlı
 * tas: taşlanmış yüzün payı · dis: sırt testeresi [t0,t1,n,h]
 */
function namlu(s, { x0, x1, sirt, agiz, kal = 0.0025, yay = 0, y0 = 0, cift = false, tas = 0.62, dis = null, govde, yuz, keskin, n = 60 }) {
  const L = x1 - x0, kes = []; for (let i = 0; i <= n; i++) {
    const t = i / n; let S = egri(sirt, t); const A = egri(agiz, t); if (dis && t > dis[0] && t < dis[1]) S -= Math.abs(Math.sin((t - dis[0]) / (dis[1] - dis[0]) * PI * dis[2])) * dis[3]; const b = kal * (1 - t * 0.42) * Math.min(1, (1 - t) * 8 + 0.10), h = S - A;
    /* orta çizgi: düz ya da yay */ const a = yay * t, X = yay ? x0 + L / yay * Math.sin(a) : x0 + L * t, Y = y0 - (yay ? L / yay * (1 - Math.cos(a)) : 0), nx = Math.sin(a), ny = Math.cos(a), p = (y, z) => [X + nx * y, Y + ny * y, z];
    const d = Math.min(0.0024, h * 0.2), g = A + h * (cift ? 0.5 : tas); kes.push({ t, p, S, A, b, d, g, ds: S - d, kd: 0.0008 * Math.min(1, (1 - t) * 6 + 0.1), h });
  }
  const yap = (f) => { const P = [], U = [], k = (c, y, z) => { P.push(...c.p(y, z)); U.push(c.t * 0.94 + 0.03, (y - c.A) / Math.max(1e-5, c.h)); }; const dort = (a, b, ya, yb, za, zb, ters) => { /* a,b kesit; ya: alt, yb: üst */ const q = [[a, ya(a), za(a)], [b, ya(b), za(b)], [b, yb(b), zb(b)], [a, yb(a), zb(a)]]; for (const i of ters ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) k(...q[i]); }; for (let i = 0; i < n; i++) f(kes[i], kes[i + 1], dort); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; };
  const ek = (g, m) => s.add(new THREE.Mesh(g, m)); const iki = (q, a, b, ya, yb, za, zb) => { q(a, b, ya, yb, za, zb, false); q(a, b, ya, yb, (c) => -za(c), (c) => -zb(c), true); }, KD = (c) => c.kd, B = (c) => c.b, O = () => 0;
  if (cift) { ek(yap((a, b, q) => { iki(q, a, b, (c) => c.A + c.d, (c) => c.g, KD, B); iki(q, a, b, (c) => c.g, (c) => c.ds, B, KD); }), yuz); ek(yap((a, b, q) => { iki(q, a, b, (c) => c.A, (c) => c.A + c.d, O, KD); iki(q, a, b, (c) => c.ds, (c) => c.S, KD, O); }), keskin); }
  else { ek(yap((a, b, q) => { iki(q, a, b, (c) => c.g, (c) => c.S, B, B); q(a, b, (c) => c.S, (c) => c.S, B, (c) => -c.b, false); }), govde); ek(yap((a, b, q) => iki(q, a, b, (c) => c.A + c.d, (c) => c.g, KD, B)), yuz); ek(yap((a, b, q) => iki(q, a, b, (c) => c.A, (c) => c.A + c.d, O, KD)), keskin); }
  return kes[n].p((kes[n].S + kes[n].A) / 2, 0);
}

/* ---------------- kabza parçaları ---------------- */
/** Avuca göre çözülmüş dış çizgi: parmak kavisli (P) ya da düz (D). */
const DIS_P = [[0.060, 0.0140], [0.040, 0.0158], [0.010, 0.0166], [-0.020, 0.0158], [-0.044, 0.0142], [-0.060, 0.0158], [-0.066, 0.0110], [-0.066, -0.0100], [-0.060, -0.0162], [-0.050, -0.0146], [-0.040, -0.0120], [-0.030, -0.0142], [-0.021, -0.0152], [-0.011, -0.0124], [-0.001, -0.0150], [0.008, -0.0158], [0.018, -0.0126], [0.028, -0.0150], [0.036, -0.0156], [0.047, -0.0122], [0.060, -0.0138]];
const DIS_D = [[0.060, 0.0135], [0.010, 0.0155], [-0.030, 0.0150], [-0.066, 0.0140], [-0.066, -0.0135], [-0.030, -0.0145], [0.010, -0.0150], [0.060, -0.0130]];
const kucult = (d, kx, ky) => d.map(([x, y]) => [x * kx, y * ky]);
function yanak(s, dis, cel, mal, { kal = 0.0092, z = 0.0070, pah = 0.0034, kx = 0.965, ky = 0.9 } = {}) { s.add(yanProfil(dis, 0.0052, cel, 0, 0, 0, 0.0008)); for (const y of [1, -1]) s.add(yanProfil(kucult(dis, kx, ky), kal, mal, 0, 0, y * z, pah)); }
const percin = (s, xs, mal, r = 0.0030, z = 0.0114, y = 0.0004) => { for (const x of xs) for (const q of [1, -1]) { const c = torna([[0, r], [0.0012, r], [0.0016, r * 0.6], [0.0017, 0.0001]], mal, 0, 0, 0, 14); c.rotation.y = q > 0 ? -PI / 2 : PI / 2; c.position.set(x, y, q * z); s.add(c); } };
const halka = (s, p, R, r, mal, ez = 1.3) => { const h = new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 34), mal); h.position.copy(p); h.scale.z = ez; s.add(h); };
const boruX = (s, profil, mal, x, dilim = 20, ez = null) => { const m = torna(profil, mal, x, 0, 0, dilim); if (mal.map) { const g = m.geometry = m.geometry.clone(), P = g.attributes.position, U = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { U[i * 2] = P.getX(i) / 0.12; U[i * 2 + 1] = Math.abs(Math.atan2(P.getZ(i), P.getY(i)) / PI); } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); } if (ez) m.scale.set(1, ez[0], ez[1]); s.add(m); return m; };
/** Çapraz sargı: iplik kabzayı baklava baklava örter. */
const sargi = (s, x0, x1, n, mal, alt) => { s.add(yanProfil(kucult(DIS_D, 0.985, 0.90), 0.0190, alt, 0, 0, 0, 0.006)); const a = (x1 - x0) / n; for (let i = 0; i < n; i++) for (const q of [1, -1]) for (const y of [1, -1]) { const m = pahliKutu(a * 0.86, 0.0052, 0.0022, mal, x0 + (i + 0.5) * a, y * 0.0062, q * 0.0104, 0.0009); m.rotation.z = (i % 2 ? 1 : -1) * y * 0.72; s.add(m); } for (let i = 0; i <= n; i++) for (const y of [1, -1]) s.add(pahliKutu(0.0052, 0.0034, 0.0175, mal, x0 + i * a, y * 0.0142, 0, 0.0014)); };

/* ============================================================
   MODELLER: kur(s, M, kok) -> {halka, uc, h: {oynayan parçalar}}
   ============================================================ */
const KUR = {
  sustali(s, M, kok) {
    /* kabza: iki yanı sedef, aralığı namluya boş */ for (const q of [1, -1]) { s.add(yanProfil([[0.064, 0.0125], [0.060, 0.0145], [-0.060, 0.0150], [-0.074, 0.0110], [-0.078, 0], [-0.074, -0.0115], [-0.056, -0.0148], [0.040, -0.0140], [0.064, -0.0110]], 0.0048, M.saten, 0, 0, q * 0.0050, 0.0014)); s.add(yanProfil([[0.036, 0.0100], [-0.052, 0.0110], [-0.058, 0], [-0.052, -0.0108], [0.036, -0.0100], [0.040, 0]], 0.0052, M.sedef, 0, 0, q * 0.0088, 0.0022)); for (const x of [0.052, -0.066]) percin(s, [x], M.pirinc, 0.0034, 0.0076); }
    s.add(pahliKutu(0.128, 0.0030, 0.0050, M.koyu, -0.006, -0.0128, 0, 0.0006)); /* düğme, emniyet */ s.add(torna([[0, 0.0036], [0.0018, 0.0036], [0.0024, 0.0022]], M.pirinc, 0, 0, 0, 14).translateX(0.030)); const d = torna([[0, 0.0040], [0.0020, 0.0040], [0.0028, 0.0026], [0.0029, 0.0001]], M.altin, 0, 0, 0, 16); d.rotation.y = -PI / 2; d.position.set(0.047, 0.0045, 0.0074); s.add(d);
    /* balçak kulakları */ for (const y of [1, -1]) s.add(yanProfil([[0, 0], [0.010, 0], [0.007, 0.0070], [0.002, 0.0060]].map(([a, b]) => [a, b * y]), 0.0120, M.pirinc, 0.056, y * 0.0110, 0, 0.0012));
    const n = new THREE.Group(); n.position.set(0.055, 0, 0); kok.add(n); const u = namlu(n, { x0: -0.004, x1: 0.118, sirt: [[0, 0.0062], [0.5, 0.0072], [0.8, 0.0045], [1, 0.0002]], agiz: [[0, -0.0062], [0.3, -0.0080], [0.75, -0.0062], [1, -0.0002]], kal: 0.0021, cift: true, yuz: M.tas, keskin: M.keskin }); n.add(pahliKutu(0.062, 0.0012, 0.0045, M.siyah, 0.042, 0.0002, 0, 0.0003));
    return { halka: V(0.0600, 0, 0), uc: [u[0] + 0.055, 0, 0], h: { namluG: n } };
  },
  atma(s, M) {
    const u = namlu(s, { x0: 0.050, x1: 0.226, sirt: [[0, 0.0065], [0.12, 0.0150], [0.42, 0.0120], [1, 0.0002]], agiz: [[0, -0.0065], [0.12, -0.0150], [0.42, -0.0120], [1, -0.0002]], kal: 0.0036, cift: true, yuz: M.koyu, keskin: M.keskin });
    s.add(yanProfil([[0.060, 0.0062], [-0.060, 0.0066], [-0.060, -0.0066], [0.060, -0.0062]], 0.0090, M.koyu, 0, 0, 0, 0.0020)); boruX(s, [[0, 0.0100], [0.004, 0.0124], [0.104, 0.0128], [0.108, 0.0104]], M.kirmizi, -0.054, 20, [1.12, 0.88]); for (let i = 0; i < 17; i++) { const m = pahliKutu(0.0038, 0.0305, 0.0236, i % 2 ? M.kirmizi : M.ipek, -0.049 + i * 0.0061, 0, 0, 0.0050); m.rotation.z = 0.10; s.add(m); }
    const h = V(-0.0775, 0, 0); halka(s, h, 0.0128, 0.0030, M.koyu); s.add(pahliKutu(0.008, 0.010, 0.0080, M.koyu, -0.0620, 0, 0, 0.0016)); return { halka: h, uc: u };
  },
  kelebek(s, M, kok) {
    /* s: elde kalan üst kanat. n: namlu; k: öbür kanat, namlunun dibine bağlı */
    const kanat = (g, yon, dx = 0) => { const y0 = yon * 0.0078; for (const q of [1, -1]) { const m = yanProfil([[0.062, 0.0062], [0.050, 0.0070], [-0.058, 0.0072], [-0.068, 0.0040], [-0.068, -0.0040], [-0.058, -0.0070], [0.050, -0.0068], [0.062, -0.0058]], 0.0046, M.tav, dx, y0, q * 0.0070, 0.0014); { const P = m.geometry.attributes.position, G = m.geometry = m.geometry.clone(), U = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { U[i * 2] = (P.getX(i) + 0.07) / 0.14; U[i * 2 + 1] = 0.5; } G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); } g.add(m); for (let i = 0; i < 5; i++) { const o = torna([[0, 0.0036], [0.0006, 0.0036], [0.0007, 0.0001]], M.siyah, 0, 0, 0, 16); o.rotation.y = q > 0 ? -PI / 2 : PI / 2; o.position.set(dx + 0.036 - i * 0.0205, y0, q * 0.0093); g.add(o); } } g.add(pahliKutu(0.118, 0.0022, 0.0120, M.koyu, dx - 0.004, y0 + yon * 0.0058, 0, 0.0007)); for (const x of [0.060, -0.062]) { const p = pahliKutu(0.0055, 0.0055, 0.0205, M.altin, dx + x, y0, 0, 0.0024); g.add(p); } };
    kanat(s, 1); const n = new THREE.Group(); n.position.set(0.060, 0.0078, 0); kok.add(n); const u = namlu(n, { x0: 0.004, x1: 0.120, y0: -0.0078, sirt: [[0, 0.0080], [0.55, 0.0086], [0.82, 0.0050], [1, -0.0022]], agiz: [[0, -0.0080], [0.35, -0.0092], [0.8, -0.0070], [1, -0.0024]], kal: 0.0020, govde: M.tav, yuz: M.tas, keskin: M.keskin }); n.add(yanProfil([[-0.006, 0.0040], [0.008, 0.0036], [0.008, -0.0190], [-0.006, -0.0195]], 0.0040, M.saten, 0, 0, 0, 0.0010));
    const k = new THREE.Group(); k.position.set(0, -0.0156, 0); n.add(k); const kk = new THREE.Group(); kk.position.set(-0.060, 0.0078, 0); k.add(kk); kanat(kk, -1); kk.add(pahliKutu(0.010, 0.0040, 0.0085, M.altin, -0.0700, -0.0055, 0, 0.0012)); return { halka: V(0.0600, 0.0078, 0), uc: [u[0] + 0.06, 0, 0], h: { namluG: n, kanat: k } };
  },
  avci(s, M) {
    const u = namlu(s, { x0: 0.068, x1: 0.288, sirt: [[0, 0.0165], [0.60, 0.0170], [0.64, 0.0160], [0.80, 0.0068], [0.92, 0.0040], [1, 0.0060]], agiz: [[0, -0.0150], [0.06, -0.0185], [0.55, -0.0195], [0.78, -0.0165], [0.92, -0.0075], [1, 0.0052]], kal: 0.0032, tas: 0.66, govde: M.saten, yuz: M.tas, keskin: M.keskin, dis: [0.06, 0.40, 13, 0.0024] }); for (const q of [1, -1]) s.add(pahliKutu(0.120, 0.0032, 0.0009, M.siyah, 0.140, 0.0110, q * 0.0029, 0.0004));
    /* pirinç balçak, boynuz kabza, deri halkalar, topuz */ s.add(yanProfil([[-0.004, 0.0290], [0.001, 0.0320], [0.0055, 0.0280], [0.0050, -0.0240], [0.0010, -0.0300], [-0.004, -0.0260]], 0.0190, M.pirinc, 0.0650, 0, 0, 0.0022)); for (const y of [0.0300, -0.0275]) s.add(new THREE.Mesh(new THREE.SphereGeometry(0.0058, 14, 10), M.pirinc).translateX(0.0655).translateY(y)); boruX(s, [[0, 0.0126], [0.010, 0.0146], [0.040, 0.0140], [0.070, 0.0152], [0.108, 0.0138], [0.112, 0.0120]], M.boynuz, -0.054, 24, [1.08, 0.86]); for (const x of [-0.055, 0.052]) { boruX(s, [[0, 0.0134], [0.0008, 0.0148], [0.0035, 0.0148], [0.0043, 0.0134]], M.ceviz, x, 24, [1.08, 0.88]); boruX(s, [[0, 0.0134], [0.0006, 0.0146], [0.0016, 0.0146], [0.0022, 0.0134]], M.pirinc, x + (x < 0 ? 0.0046 : -0.0026), 24, [1.08, 0.88]); }
    boruX(s, [[0, 0.0001], [0, 0.0090], [0.003, 0.0145], [0.010, 0.0160], [0.014, 0.0140]], M.pirinc, -0.069, 24, [1.08, 0.92]); return { halka: V(0.0650, -0.0100, 0), uc: u };
  },
  hancer(s, M) {
    const u = namlu(s, { x0: 0.066, x1: 0.262, sirt: [[0, 0.0120], [0.10, 0.0132], [0.55, 0.0105], [1, 0.0002]], agiz: [[0, -0.0120], [0.10, -0.0132], [0.55, -0.0105], [1, -0.0002]], kal: 0.0036, cift: true, yuz: M.sam, keskin: M.keskin }); for (const q of [1, -1]) s.add(pahliKutu(0.088, 0.0030, 0.0012, M.siyah, 0.116, 0, q * 0.0031, 0.0005));
    /* aşağı kıvrık balçak */ for (const y of [1, -1]) { const e = new THREE.CatmullRomCurve3([V(0.0625, 0, 0), V(0.0640, y * 0.018, 0), V(0.0720, y * 0.030, 0), V(0.0820, y * 0.0345, 0)]); s.add(new THREE.Mesh(new THREE.TubeGeometry(e, 18, 0.0042, 12), M.koyu)); s.add(new THREE.Mesh(new THREE.SphereGeometry(0.0062, 14, 10), M.altin).translateX(0.0830).translateY(y * 0.0350)); } s.add(pahliKutu(0.010, 0.0300, 0.0190, M.koyu, 0.0630, 0, 0, 0.0036));
    boruX(s, [[0, 0.0112], [0.012, 0.0138], [0.050, 0.0150], [0.090, 0.0138], [0.114, 0.0116]], M.siyah, -0.056, 24, [1.05, 0.86]); for (let i = 0; i < 26; i++) boruX(s, [[0, 0.0118], [0.0010, 0.0128], [0.0020, 0.0118]].map(([a, b]) => [a, b + Math.sin((i + 0.5) / 26 * PI) * 0.0027]), i % 4 ? M.koyu : M.altin, -0.053 + i * 0.00425, 22, [1.05, 0.88]);
    boruX(s, [[0, 0.0001], [0.001, 0.0075], [0.007, 0.0135], [0.013, 0.0125], [0.018, 0.0090]], M.altin, -0.073, 22); return { halka: V(0.0640, 0, 0), uc: u };
  },
  tanto(s, M) {
    const u = namlu(s, { x0: 0.066, x1: 0.268, yay: -0.10, sirt: [[0, 0.0120], [0.80, 0.0108], [0.86, 0.0098], [1, 0.0042]], agiz: [[0, -0.0125], [0.80, -0.0130], [0.84, -0.0124], [1, 0.0032]], kal: 0.0030, tas: 0.74, govde: M.saten, yuz: M.hamon, keskin: M.keskin });
    /* yuvarlak siperlik, altın kenar */ const t = torna([[0, 0.0230], [0.0012, 0.0262], [0.0040, 0.0262], [0.0052, 0.0230]], M.koyu, 0.0590, 0, 0, 30); s.add(t); boruX(s, [[0, 0.0262], [0.0008, 0.0272], [0.0024, 0.0272], [0.0032, 0.0262]], M.altin, 0.0600, 30); for (let i = 0; i < 6; i++) { const a = i * PI / 3; s.add(new THREE.Mesh(new THREE.SphereGeometry(0.0030, 10, 8), M.altin).translateX(0.0640).translateY(Math.cos(a) * 0.0195).translateZ(Math.sin(a) * 0.0195)); } s.add(pahliKutu(0.012, 0.0265, 0.0095, M.altin, 0.0700, -0.0003, 0, 0.0022)); sargi(s, -0.054, 0.050, 8, M.ipek, M.vatoz); s.add(pahliKutu(0.022, 0.0052, 0.0030, M.altin, 0.012, 0.0005, 0.0112, 0.0012)); s.add(pahliKutu(0.022, 0.0052, 0.0030, M.altin, -0.020, 0.0005, -0.0112, 0.0012)); s.add(yanProfil([[0.006, 0.0148], [-0.004, 0.0150], [-0.0100, 0.0095], [-0.0100, -0.0095], [-0.004, -0.0148], [0.006, -0.0144]], 0.0215, M.koyu, -0.0610, 0, 0, 0.0040)); return { halka: V(0.0640, -0.0040, 0), uc: u };
  },
  kukri(s, M) {
    const u = namlu(s, { x0: 0.060, x1: 0.288, yay: 0.62, y0: 0.002, sirt: [[0, 0.0110], [0.25, 0.0125], [0.55, 0.0150], [0.80, 0.0145], [1, -0.0020]], agiz: [[0, -0.0090], [0.10, -0.0085], [0.30, -0.0120], [0.62, -0.0235], [0.82, -0.0205], [0.94, -0.0115], [1, -0.0026]], kal: 0.0038, tas: 0.60, govde: M.koyu, yuz: M.sam, keskin: M.keskin }); s.add(pahliKutu(0.0065, 0.0075, 0.0090, M.siyah, 0.0720, -0.0075, 0, 0.0012));
    boruX(s, [[0, 0.0150], [0.004, 0.0155], [0.010, 0.0140], [0.030, 0.0146], [0.050, 0.0128], [0.054, 0.0142], [0.060, 0.0142], [0.064, 0.0128], [0.090, 0.0146], [0.112, 0.0130]], M.ceviz, -0.056, 24, [1.04, 0.84]); for (const x of [-0.004, 0.003]) boruX(s, [[0, 0.0138], [0.0006, 0.0148], [0.0016, 0.0148], [0.0022, 0.0138]], M.pirinc, x, 24, [1.04, 0.86]); boruX(s, [[0, 0.0130], [0.001, 0.0150], [0.010, 0.0145], [0.012, 0.0110]], M.pirinc, 0.054, 24, [1.04, 0.86]); boruX(s, [[0, 0.0001], [0.0005, 0.0150], [0.003, 0.0185], [0.010, 0.0180], [0.014, 0.0150]], M.pirinc, -0.070, 24, [1.06, 0.80]); return { halka: V(0.0580, -0.0040, 0), uc: u };
  },
  iskelet(s, M) {
    const u = namlu(s, { x0: 0.074, x1: 0.236, sirt: [[0, 0.0125], [0.45, 0.0135], [0.60, 0.0120], [1, -0.0010]], agiz: [[0, -0.0110], [0.20, -0.0135], [0.65, -0.0110], [1, -0.0014]], kal: 0.0027, tas: 0.52, govde: M.karbon, yuz: M.tas, keskin: M.keskin }); for (let i = 0; i < 3; i++) for (const q of [1, -1]) { const o = torna([[0, 0.0036 - i * 0.0006], [0.0008, 0.0036 - i * 0.0006], [0.0009, 0.0001]], M.siyah, 0, 0, 0, 6); o.rotation.y = q > 0 ? -PI / 2 : PI / 2; o.position.set(0.098 + i * 0.016, 0.0050, q * 0.0024); s.add(o); }
    /* boş gövde: üst ve alt kiriş, çapraz bağlar */ for (const [a, b] of [[[0.064, 0.0145], [-0.066, 0.0152]], [[0.044, -0.0145], [-0.066, -0.0150]]]) { const e = new THREE.CatmullRomCurve3([V(a[0], a[1], 0), V((a[0] + b[0]) / 2, a[1] * 1.10, 0), V(b[0], b[1], 0)]), m = new THREE.Mesh(new THREE.TubeGeometry(e, 20, 0.0034, 8), M.karbon); m.scale.z = 2.7; s.add(m); } for (let i = 0; i < 5; i++) { const m = pahliKutu(0.030, 0.0040, 0.0125, M.karbon, 0.032 - i * 0.0215, 0, 0, 0.0014); m.rotation.z = i % 2 ? 0.95 : -0.95; s.add(m); } for (const q of [1, -1]) for (let i = 0; i < 4; i++) percin(s, [0.040 - i * 0.030], M.turkuaz, 0.0024, 0.0090, 0.0148);
    const h = V(0.0640, -0.0185, 0); halka(s, h, 0.0134, 0.0032, M.karbon, 1.5); halka(s, h, 0.0106, 0.0010, M.turkuaz, 2); halka(s, V(-0.0790, 0, 0), 0.0120, 0.0032, M.karbon, 1.5); s.add(pahliKutu(0.010, 0.0290, 0.0110, M.karbon, 0.0680, 0.0010, 0, 0.0028)); return { halka: h, uc: u };
  },
  karambit(s, M) {
    const u = namlu(s, { x0: 0.056, x1: 0.206, yay: 1.75, sirt: [[0, 0.0140], [0.30, 0.0128], [0.75, 0.0080], [1, 0.0002]], agiz: [[0, -0.0130], [0.10, -0.0148], [0.45, -0.0120], [0.80, -0.0066], [1, -0.0002]], kal: 0.0030, tas: 0.60, govde: M.pars, yuz: M.pars, keskin: M.keskin, dis: [0.06, 0.26, 5, 0.0020] });
    yanak(s, DIS_P, M.koyu, M.siyah, { pah: 0.0040 }); for (const q of [1, -1]) { s.add(yanProfil(kucult(DIS_P, 0.80, 0.52), 0.0012, M.kirmizi, 0, 0, q * 0.0118, 0.0005)); for (let i = 0; i < 7; i++) { const m = pahliKutu(0.0022, 0.0110, 0.0013, M.siyah, -0.036 + i * 0.012, 0, q * 0.0126, 0.0004); m.rotation.z = -0.5; s.add(m); } } percin(s, [-0.054, 0.052], M.altin, 0.0032, 0.0116); const h = V(-0.0800, 0.0010, 0); halka(s, h, 0.0138, 0.0034, M.koyu, 1.5); halka(s, h, 0.0108, 0.0009, M.altin, 2); return { halka: h, uc: u };
  },
  yatagan(s, M) {
    const u = namlu(s, { x0: 0.066, x1: 0.290, sirt: [[0, 0.0120], [0.30, 0.0075], [0.62, 0.0060], [0.85, 0.0100], [1, 0.0150]], agiz: [[0, -0.0125], [0.30, -0.0165], [0.62, -0.0180], [0.85, -0.0085], [1, 0.0142]], kal: 0.0031, tas: 0.80, govde: M.altin, yuz: M.kakma, keskin: M.keskin });
    /* altın bilezik, yakut, fildişi kabza, kulaklı baş */ s.add(yanProfil([[-0.010, 0.0150], [0.012, 0.0135], [0.020, 0.0060], [0.024, -0.0010], [0.020, -0.0080], [0.012, -0.0140], [-0.010, -0.0148]], 0.0200, M.altin, 0.0560, 0, 0, 0.0036)); for (const q of [1, -1]) { const y = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 18, 12), M.yakut); y.scale.set(1.25, 1, 0.55); y.position.set(0.0580, 0, q * 0.0104); s.add(y); for (let i = 0; i < 12; i++) { const a = i * PI / 6; s.add(new THREE.Mesh(new THREE.SphereGeometry(0.0012, 8, 6), M.altin).translateX(0.0580 + Math.cos(a) * 0.0100).translateY(Math.sin(a) * 0.0084).translateZ(q * 0.0102)); } }
    boruX(s, [[0, 0.0148], [0.020, 0.0142], [0.050, 0.0150], [0.080, 0.0138], [0.100, 0.0138]], M.fildisi, -0.054, 26, [1.05, 0.82]); for (let i = 0; i < 6; i++) for (const q of [1, -1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 10, 8), i % 2 ? M.yakut : M.turkuaz); m.position.set(-0.040 + i * 0.0150, 0, q * 0.0122); s.add(m); } for (const x of [-0.055, 0.041]) boruX(s, [[0, 0.0140], [0.0010, 0.0156], [0.0040, 0.0156], [0.0050, 0.0140]], M.altin, x, 26, [1.05, 0.86]);
    for (const y of [1, -1]) s.add(yanProfil([[0, 0], [-0.004, 0.0140], [-0.014, 0.0220], [-0.024, 0.0210], [-0.026, 0.0130], [-0.018, 0.0020]].map(([a, b]) => [a, b * y]), 0.0150, M.fildisi, -0.0520, y * 0.0010, 0, 0.0050)); return { halka: V(0.0620, -0.0060, 0), uc: u };
  }
};
/** @returns {{halka, uc, h}|null} yoksa eski süngü kurulur */
export function bicakModeli(tip, s, kok) { if (YENI_KUR[tip]) { const M = { ...tufekMalzemeleri(), ...malzemeler() }, U = { namlu, yanak, percin, halka, boruX, sargi, pahliKutu, yanProfil, torna, DIS_P, DIS_D, kucult, m: (a) => kolMalzeme(a) ?? M[a] ?? M.koyu }; return YENI_KUR[tip](U, s, kok); } return KUR[tip] ? KUR[tip](s, { ...tufekMalzemeleri(), ...malzemeler() }, kok) : null; }

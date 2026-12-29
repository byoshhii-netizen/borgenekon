/* ============================================================
   Kapilar.js — ARACA KAPISINDAN BİNMEK, KAPISINDAN İNMEK

   Araç gövdesi tek parça yontulur; kapı, ilk kullanılacağı zaman o
   gövdeden kesilir: dış çizgisi boyunca üçgenler bölünür, menteşeli
   ayrı bir parça olur, arkasından koltuk ve ön panel görünür.
   Kapı kapalıyken gövde yine tek parça çizilir, kare uzamaz.

     asker   kapıya yürür, kolu tutar, açar, içeri girer, oturur,
             kapatır; inerken tersi. Kasaya arkadan tırmanır.
     tank    basamaktan üste çıkar, kapağı kaldırır, içeri iner
     sen     aynı yol, kendi gözünden; elin kapı kolunda
   ============================================================ */
import { oturaklar } from './Koltuklar.js';
import * as THREE from 'three';
import { kistir, karistir } from '../core/Utils.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { ses } from '../core/Audio.js';
import { camMi, icCam, kapiAgzi, kapiDoldur, sacRengi } from './KapiSac.js';
import { COL_KAPI } from './ColAraclari.js';
import { TutunanEller } from '../weapons/Tutunan.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), C = V(), Q = new THREE.Quaternion(), E1 = new THREE.Euler();
const yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, sar = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* Kapının yandan görünüşü: [z, y] köşeleri (dışbükey). kol: tutulan yer. ac: en çok açılma. */
const AGIR = { yol: [[1.62, 1.07], [1.62, 2.90], [2.68, 2.90], [3.05, 2.02], [3.05, 1.22]], kol: [1.80, 1.80], ac: 1.15, x: 0.7, taban: 1.06 };
const KAPI = {
  araba: { yol: [[-0.21, 0.33], [-0.215, 1.372], [0.27, 1.352], [0.80, 0.955], [0.80, 0.35]], kol: [0.0, 0.80], ac: 1.12, x: 0.42, taban: 0.30 },
  cip: { yol: [[-0.37, 0.66], [-0.37, 1.86], [0.30, 1.86], [0.66, 1.19], [0.66, 0.96], [0.58, 0.66]], kol: [-0.24, 1.02], ac: 1.15, x: 0.45, taban: 0.62 },
  kamyonet: { yol: [[0.38, 0.49], [0.38, 1.79], [1.06, 1.77], [1.42, 1.17], [1.42, 0.92], [1.04, 0.62], [1.0, 0.49]], kol: [0.52, 0.96], ac: 1.12, x: 0.45, taban: 0.46 },
  minibus: { yol: [[0.63, 0.36], [0.63, 1.98], [1.32, 1.96], [1.72, 1.36], [1.72, 1.24], [1.06, 0.36]], kol: [0.76, 1.12], ac: 1.12, x: 0.5, taban: 0.34 },
  kamyon: { yol: [[1.18, 1.03], [1.18, 2.39], [2.04, 2.39], [2.13, 1.72], [2.08, 1.03]], kol: [1.32, 1.56], ac: 1.2, x: 0.6, taban: 1.0 },
  tir: AGIR, ...COL_KAPI
};
export function kapiTanimi(a) { const T = a.T; if (T.fuze) { const k = T.kabinZ ?? 0; return (T._kapi ??= { ...AGIR, yol: AGIR.yol.map(([z, y]) => [z + k, y]), kol: [AGIR.kol[0] + k, AGIR.kol[1]] }); } return KAPI[a.tip] ?? null; }

/* ============================================================
   Kesme
   ============================================================ */
/** Üçgenleri dışbükey dış çizgiye göre böler. @returns {[kalan, kapi]|null} */
function kes(geo, ky, s, xk) {
  /* kapı ağzına giren yatay iç döşem (bel altı kapağı) açıkken çizilmez: raf gibi dışarı uzanıyordu */ const bel = ky[3][1], raf = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (Math.abs(ny) < 0.82 * Math.hypot(nx, ny, nz)) return false; const xs = [a[0], b[0], c[0]], y = (a[1] + b[1] + c[1]) / 3; return Math.max(...xs) - Math.min(...xs) > 0.10 && y > y0 + 0.12 && y < y1 - 0.16 && Math.abs(y - bel) < 0.34; };
  const ad = Object.keys(geo.attributes), At = ad.map((k) => geo.attributes[k]), P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, vs = P.count; let z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9, al = 0; for (let i = 0; i < ky.length; i++) { const [z, y] = ky[i], [a, b] = ky[(i + 1) % ky.length]; z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); al += z * b - a * y; }
  const yn = al < 0 ? -1 : 1, K = ky.map(([z, y], i) => { const [a, b] = ky[(i + 1) % ky.length], u = Math.hypot(a - z, b - y); return [-(b - y) / u * yn, (a - z) / u * yn, z, y]; }), d = (k, v) => (v[2] - k[2]) * k[0] + (v[1] - k[3]) * k[1];
  const ek = At.map(() => []), kal = [], kap = []; let yeni = vs; const oku = (i) => { const o = [P.getX(i), P.getY(i), P.getZ(i)]; o.i = i; return o; };
  const ara = (p, q, t) => { const o = [karistir(p[0], q[0], t), karistir(p[1], q[1], t), karistir(p[2], q[2], t)]; At.forEach((a, k) => { const m = a.itemSize; for (let j = 0; j < m; j++) { const x = p.i < vs ? a.array[p.i * m + j] : ek[k][(p.i - vs) * m + j], y = q.i < vs ? a.array[q.i * m + j] : ek[k][(q.i - vs) * m + j]; ek[k].push(x + (y - x) * t); } }); o.i = yeni++; return o; };
  const ac = (L, h) => { for (let i = 1; i < L.length - 1; i++) h.push(L[0].i, L[i].i, L[i + 1].i); };
  for (let i = 0; i < n; i += 3) {
    const v = [oku(I ? I.getX(i) : i), oku(I ? I.getX(i + 1) : i + 1), oku(I ? I.getX(i + 2) : i + 2)]; if (v.some((p) => p[2] > z0) && v.some((p) => p[2] < z1) && raf(...v)) continue; if (v.every((p) => p[0] * s < xk) || v.every((p) => p[2] <= z0) || v.every((p) => p[2] >= z1) || v.every((p) => p[1] <= y0) || v.every((p) => p[1] >= y1)) { kal.push(v[0].i, v[1].i, v[2].i); continue; }
    let L = v; for (const k of K) { if (L.length < 3) break; const D = L.map((p) => d(k, p)); if (D.every((x) => x >= -1e-5)) continue; if (D.every((x) => x <= 1e-5)) { ac(L, kal); L = []; break; } const ic = [], dis = []; for (let j = 0; j < L.length; j++) { const p = L[j], q = L[(j + 1) % L.length], a = D[j], b = D[(j + 1) % L.length]; (a >= 0 ? ic : dis).push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const m = ara(p, q, a / (a - b)); ic.push(m); dis.push(m); } } if (dis.length > 2) ac(dis, kal); L = ic; } if (L.length > 2) ac(L, kap);
  }
  if (!kap.length) return null; const yap = (ix, dar) => { const g = new THREE.BufferGeometry(); let es = ix, top = yeni; const say = dar ? new Map() : null; if (dar) { es = ix.map((i) => { let m = say.get(i); if (m === undefined) say.set(i, m = say.size); return m; }); top = say.size; } At.forEach((a, k) => { const m = a.itemSize, r = new a.array.constructor(top * m); if (!dar) { r.set(a.array.subarray ? a.array.subarray(0, vs * m) : a.array); r.set(ek[k], vs * m); } else for (const [i, j] of say) for (let q = 0; q < m; q++) r[j * m + q] = i < vs ? a.array[i * m + q] : ek[k][(i - vs) * m + q]; g.setAttribute(ad[k], new THREE.BufferAttribute(r, m, a.normalized)); }); g.setIndex(es); g.boundingSphere = null; return g; };
  return [yap(kal, false), yap(kap, true)];
}
let ICM = null; const icMal = () => (ICM ??= new THREE.MeshStandardMaterial({ color: 0x7c7f73, roughness: 0.9, metalness: 0, side: THREE.BackSide, emissive: 0x7c7f73, emissiveIntensity: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
const parca = (ciz, ad) => { const g = new THREE.Group(), K = new Kurucu(KATMAN); ciz(K); K.bitir(g, yapiMalzemeleri(), { ad, golge: false, golgesiz: ['atlas', 'isik', 'cam'] }); g.traverse((n) => { n.raycast = () => {}; n.userData.birlestirme = false; }); return g; };

/** Bir aracın kapı takımı: gerektiğinde kurulur, boştayken görünmez. */
export class KapiTakimi {
  constructor(a) {
    this.a = a; this.t = kapiTanimi(a); this.k = {}; this.kapak = null; this.mesh = []; const m = a.m; if (a.T.tur === 'tank') { this._kapakKur(); return; } if (!this.t || !m.govde) return;
    const { yol, kol, x } = this.t, ust = Math.max(...yol.map((q) => q[0])); this.mesh = m.govde.children.filter((q) => q.isMesh).map((q) => ({ q, g: q.geometry, k: q.geometry })); this.kabuk = new THREE.Group(); this.kabuk.visible = false; m.sal.add(this.kabuk);
    for (const s of [1, -1]) { const men = new THREE.Group(), P = []; let mx = 0; for (const e of this.mesh) { const r = kes(e.k, yol, s, x); if (!r) continue; if (e.k !== e.g) e.k.dispose(); e.k = r[0]; P.push([e.q.material, r[1], e.q]); const p = r[1].attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > ust - 0.25 && p.getY(i) < yol[0][1] + 0.7) mx = Math.max(mx, Math.min(p.getX(i) * s, a.T.g / 2 + 0.05)); }
      men.position.set(s * (mx - 0.02), 0, ust); for (const [mal, g, q] of P) { g.translate(-men.position.x, 0, -ust); const n = new THREE.Mesh(g, mal); n.castShadow = q.castShadow; n.receiveShadow = true; n.userData = { ...q.userData }; n.raycast = () => {}; men.add(n); const ic = new THREE.Mesh(g, camMi(q) ? icCam() : icMal()); ic.raycast = () => {}; ic.receiveShadow = true; men.add(ic); }
      { const G = P.map((q) => q[1]), renk = sacRengi(P); men.add(kapiDoldur(G, s, yol, ust, kol, renk, a.T.d > 5.2)); this.kabuk.add(kapiAgzi(G, s, yol, men.position.x, ust, renk)); } men.visible = false; m.sal.add(men); this.k[s] = { men, u: 0, h: 0, s, kol: V(s * (mx + 0.03) - men.position.x, kol[1], kol[0] - ust) }; }
    /* gövdenin içi: sacın iç yüzü, taban, iki koltuk, ön panel, direksiyon */
    for (const e of this.mesh) { const n = new THREE.Mesh(e.k, camMi(e.q) ? icCam() : icMal()); n.raycast = () => {}; this.kabuk.add(n); } const T = a.T, [sx, sy, sz] = T.surucu, w = Math.min(T.g / 2 - 0.12, Math.abs(sx) + 0.42), tb = this.t.taban, on = ust - 0.10; this.kabuk.add(parca((K) => { K.kutu(w * 2, 0.04, on - sz + 0.75, 0, tb, (on + sz - 0.75) / 2, 'kumas', 0x2a2c28); for (const q of [1, -1]) { K.kutu(0.50, 0.14, 0.52, q * Math.abs(sx), sy - 0.14, sz + 0.05, 'kumas', 0x34372f); K.kutu(0.46, 0.05, 0.46, q * Math.abs(sx), sy - 0.06, sz + 0.05, 'kumas', 0x43463b); K.kutu(0.48, 0.62, 0.13, q * Math.abs(sx), sy + 0.24, sz - 0.27, 'kumas', 0x34372f, { rx: -0.16 }); K.kutu(0.26, 0.17, 0.10, q * Math.abs(sx), sy + 0.64, sz - 0.33, 'kumas', 0x2b2e27, { rx: -0.16 }); K.kutu(0.40, Math.max(0.05, sy - 0.2 - tb), 0.40, q * Math.abs(sx), (sy - 0.2 + tb) / 2, sz + 0.02, 'duz', 0x141513); } K.kutu(w * 2, 0.30, 0.26, 0, sy + 0.18, on - 0.10, 'duz', 0x1b1d1a); K.kutu(w * 2, 0.05, 0.34, 0, sy + 0.34, on - 0.08, 'duz', 0x24261f); K.kutu(0.30, 0.10, 0.01, sx, sy + 0.24, on - 0.235, 'parlak', 0x0c1410); K.cubuk([sx, sy + 0.16, on - 0.2], [sx, sy + 0.26, on - 0.42], 0.022, 'duz', 0x121312); K.simit(0.185, 0.015, sx, sy + 0.26, on - 0.42, 'duz', 0x101110, { rx: -0.42, s: 26 }); K.kutu(0.34, 0.03, 0.05, sx, sy + 0.255, on - 0.415, 'duz', 0x161716, { rx: -0.42 }); }, 'kapi-ici'));
  }
  /** Tankın sol kapağı: ayrı torna olduğundan bölmeden ayrılır. */
  _kapakKur() {
    const k = this.a.m.kule, cx = -0.60, cz = -0.38, R = 0.37; this.mesh = []; const men = new THREE.Group(); men.position.set(cx, 0.80, cz - 0.33); men.visible = false;
    for (const q of k.children.filter((n) => n.isMesh)) { const g = q.geometry, P = g.attributes.position, I = g.index; if (!I) continue; const ic = (i) => P.getY(i) > 0.7985 && Math.hypot(P.getX(i) - cx, P.getZ(i) - cz) < R, kal = [], kap = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); (ic(a) && ic(b) && ic(c) ? kap : kal).push(a, b, c); } if (!kap.length) continue; const y = (ix) => { const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(ix); o.boundingSphere = g.boundingSphere; return o; }; this.mesh.push({ q, g, k: y(kal) }); const n = new THREE.Mesh(y(kap), q.material), h = new THREE.Group(); h.position.set(-cx, -0.80, -(cz - 0.33)); n.raycast = () => {}; h.add(n); men.add(h); }
    k.add(men); const dl = new THREE.Mesh(new THREE.CircleGeometry(0.29, 26).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x050605 })); dl.position.set(cx, 0.832, cz); dl.visible = false; dl.raycast = () => {}; const alt = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.03, 26), new THREE.MeshStandardMaterial({ color: 0x2c3024, roughness: 0.8 })); alt.position.set(cx, 0.815, cz); alt.visible = false; alt.raycast = () => {}; k.add(dl, alt); this.dl = [dl, alt]; this.kapak = { men, u: 0, h: 0, kapak: true, kol: V(0, 0.09, 0.28) };
  }
  get L() { return this.kapak ? [this.kapak] : [this.k[1], this.k[-1]].filter(Boolean); }
  /** Kapı kolunun dünyadaki yeri. */
  kol(k, o = V()) { return k.men.localToWorld(o.copy(k.kol)); }
  guncelle(dt) {
    let acik = false; for (const k of this.L) { const agir = k.kapak || this.a.T.d > 6 ? 'demir' : 'cam'; if (k.h !== (k._h ?? 0)) { k._h = k.h; if (k.h) ses.kapi(agir, true, this.a.p); else k.v = Math.min(0, k.v ?? 0); }
      /* ağır menteşe: önce mandal atar, sonra savrulur, dayanağa vurup geri yaylanır; kapanırken hızlanır ve çarpar */
      if (k.h !== k.u || k.v) { const ag = k.kapak ? 0.7 : this.a.T.d > 6 ? 0.82 : 1; let kal = Math.min(dt, 0.1); while (kal > 0) { const h = Math.min(kal, 1 / 90); kal -= h; if (k.h) { k.v = (k.v ?? 0) + ((1 - k.u) * 34 * ag - (k.v ?? 0) * 7.4) * h * (k.u < 0.05 ? 0.55 : 1); } else k.v = (k.v ?? 0) - 9.5 * ag * h; k.u += k.v * h; if (k.u > 1.035) { k.u = 1.035; k.v *= -0.32; } if (k.h && Math.abs(1 - k.u) < 0.002 && Math.abs(k.v) < 0.02) { k.u = 1; k.v = 0; } if (!k.h && k.u <= 0) { if (k.v < -0.4) { ses.kapi(agir, false, this.a.p); if (!k.kapak && this.a.durus !== undefined) this.a.sars = Math.max(this.a.sars ?? 0, 0.16); } k.u = 0; k.v = 0; break; } } } const w = k.u; if (k.kapak) k.men.rotation.x = -w * 1.95; else k.men.rotation.y = -k.s * w * this.t.ac; if (k.u > 0 || k.h) acik = true; }
    if (acik !== this.acik) { this.acik = acik; for (const e of this.mesh) e.q.geometry = acik ? e.k : e.g; for (const k of this.L) k.men.visible = acik; if (this.kabuk) this.kabuk.visible = acik; if (this.dl) for (const d of this.dl) d.visible = acik; }
    /* içeriden bakarken gövde gizli: kapı da gizlenir */ if (acik && !this.kapak) { const g = this.a.m.govde.visible; for (const k of this.L) k.men.visible = g; this.kabuk.visible = g; } return acik;
  }
  birak() { for (const k of this.L) k.u = k.h = k._h = k.v = 0; this.acik = true; this.guncelle(0); }
  yikim() { this.birak(); for (const e of this.mesh) if (e.k !== e.g) e.k.dispose(); for (const k of this.L) k.men.removeFromParent(); this.kabuk?.removeFromParent(); if (this.dl) for (const d of this.dl) d.removeFromParent(); }
}

/* ============================================================
   Geçişler
   ============================================================ */
export class Kapilar {
  constructor(filo) { this.F = filo; this.c = filo.c; this.D = filo.D; this.G = []; this.ben = null; this._h = 0; }
  takim(a) { if (!a?.m?.sal || a.yok || (a.T.tur !== 'tank' && (!a.m.govde || !a.T.surucu))) return null; return (a.kapi ??= new KapiTakimi(a)); }
  /** Park hâlindeki tek ağ açılır, kapı takımı hazırlanır. */
  _uyan(a) { if (a._tek) a._uyut(false); a.durus = 0; return this.takim(a); }
  mesgul(a) { return this.G.some((g) => g.a === a && !g.bitti) || this.ben?.a === a; }
  sifirla() { for (const g of [...this.G]) this._son(g, true); this.G.length = 0; this._benBit(true); }
  gorunur(a) { const k = this.D.motor.kamera.position; return !!a.m?.sal && this.F.liste.includes(a) && a.nesne.visible && !a.ters && !a.yok && a.canli && Math.hypot(a.p.x - k.x, a.p.z - k.z) < 95; }

  /** Araç uzayında: kapının dışı, eşiği, koltuk. */
  _yer(a, rol, no = 0, kim = null) {
    const T = a.T; if (T.tur === 'tank') { if (rol === 'arka' && T.arka?.[no]) { const y = T.arka[no], s = y[0] < 0 ? -1 : 1; return { P: [[s * 2.5, null, y[2] - 0.2], [s * 1.75, 1.35, y[2] - 0.1], y], sure: 1.5 }; } const m = a.m.kule, h = A.set(-0.60, 0.86, -0.38).applyEuler(m.rotation).add(m.position); const q = kim && a.m.sal.worldToLocal(C.copy(kim)).x > 0 ? 1 : -1; return { P: [[q * 2.45, null, 0.4], [q * 1.75, 1.42, 0.2], [h.x * 0.6 + q * 0.65, 2.25, h.z], [h.x, h.y + 0.12, h.z], [h.x, h.y - 0.9, h.z]], sure: 2.7, kapak: true }; }
    const ot = rol === 'arka' ? oturaklar(T, a.tip)[no] : null, kasa = ot && ot.tur === 'kasa'; if (kasa) { const y = ot.y; if (T.dorsede) return { P: [[y[0] * 0.5, null, -10.7], [y[0] * 0.5, 1.98, -10.0], [y[0] * 0.3, 1.58, Math.min(y[2], -9.2) + 0.2], y], sure: 1.9 + (y[2] + 10) * 0.12, dorse: true }; const ar = -T.d / 2 - 0.35, u = y[1] - 0.48; return { P: [[y[0] * 0.5, null, ar - 0.15], [y[0] * 0.5, u + 0.42, ar + 0.35], [y[0] * 0.35, u, Math.min(y[2], ar + 0.9)], y], sure: 1.7 }; }
    /* arka sıraya, önü boş olan kapıdan geçilir */ const sira = ot?.tur === 'sira', sol = sira && ot.y[0] > 0.1 && !a.koltuk.surucu, s = rol === 'surucu' || sol ? 1 : -1, t = kapiTanimi(a), k = rol === 'surucu' ? T.surucu : ot?.y ?? T.yolcu ?? T.surucu; if (!t) return { P: [[s * (T.g / 2 + 0.7), null, k[2]], [s * T.g * 0.36, k[1] * 0.8, k[2]], k], sure: 1.3 }; const z0 = Math.min(...t.yol.map((q) => q[0])), sx = s * Math.abs(k[0]); if (sira && t) { const fx = s * Math.abs(T.surucu[0]); return { P: [[s * (T.g / 2 + 0.58), null, z0 - 0.10], [s * (T.g / 2 + 0.16), Math.max(0, t.taban * 0.62), z0 + 0.22], [fx + s * 0.10, t.taban + 0.36, z0 + 0.06], [karistir(fx, k[0], 0.6), k[1] + 0.05, karistir(z0, k[2], 0.6)], k], sure: 1.5 + t.taban * 0.35 + Math.abs(k[2] - z0) * 0.25, kapi: s }; } return { P: [[s * (T.g / 2 + 0.58), null, z0 - 0.10], [s * (T.g / 2 + 0.16), Math.max(0, t.taban * 0.62), z0 + 0.34], [sx + s * 0.12, t.taban + 0.36, karistir(z0 + 0.4, k[2], 0.6)], [sx, k[1], k[2]]], sure: 1.0 + t.taban * 0.35, kapi: s };
  }
  _dunya(a, y, p, o) { if (p[1] === null) { (y.dorse && a.m.dorse ? a.m.dorse : a.m.sal).localToWorld(o.set(p[0], 0.2, p[2])); o.y = this.D.zemin(o.x, o.y + 1.1, o.z); return o; } return (y.dorse && a.m.dorse ? a.m.dorse : a.m.sal).localToWorld(o.set(...p)); }
  /** Yol üzerinde u (0 yer, 1 koltuk). Ayakta duranın tabanı, oturanın kalçası. */
  _yol(a, y, u, o) { const n = y.P.length - 1, x = kistir(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, e = f * f * (3 - 2 * f); this._dunya(a, y, y.P[i], o); this._dunya(a, y, y.P[i + 1], C); return o.lerp(C, karistir(f, e, 0.6)); }

  /* ---------------- askerler ---------------- */
  /** Asker kapının yanında: binmeye başlar. Koltuk hemen onun olur. */
  bin(s, a, rol) {
    if (!this.gorunur(a)) return false; const y = this._yer(a, rol, Math.max(0, s.aracNo ?? 0), s.konum); this._uyan(a); const P0 = this._dunya(a, y, y.P[0], V()); const g = { s, a, y, tur: 'bin', t: 0, hal: 'yuru', p: s.konum.clone(), P0, yaw: s.yaw, yol: this._dolan(a, s.konum, P0), sayac: 0 }; if (P0.distanceTo(s.konum) > 9) return false; g.p.copy(s.konum); s.gecis = g; this.G.push(g); return true;
  }
  /** Yanlış taraftaysa aracın köşesinden dolanır. */
  _dolan(a, p, h) { const l = a.m.sal.worldToLocal(A.copy(p)), w = a.T.g / 2 + 0.55, d = a.T.d / 2 + 0.5, x0 = l.x, z0 = l.z, q = a.m.sal.worldToLocal(B.copy(h)), Y = []; if (Math.abs(x0) > w - 0.35 || Math.abs(q.x) > w - 0.35) { if (Math.sign(x0) !== Math.sign(q.x) && Math.abs(q.x) > 0.4 && !(Math.abs(z0) > d - 0.4 && Math.abs(q.z) > d - 0.4)) { const uc = Math.abs(z0 - d) + Math.abs(q.z - d) < Math.abs(z0 + d) + Math.abs(q.z + d) ? d : -d; if (Math.abs(z0) < d) Y.push([Math.sign(x0 || 1) * w, uc]); Y.push([Math.sign(q.x) * w, uc]); } } return [...Y.map(([x, z]) => { const n = a.dunya(x, 0, z, V()); n.y = this.D.zemin(n.x, a.p.y + 1, n.z); return n; }), h.clone()]; }
  /** Araçtan iner. sonra: yere bastığında ne yapılacak. */
  in(s, a, rol, no, bekle, sonra) { if (!this.gorunur(a)) return false; this._uyan(a); const g = { s, a, y: this._yer(a, rol, no), tur: 'in', t: -bekle, hal: 'cik', sonra, yaw: a.yaw }; s.gecis = g; s.arac = a; s.durumKodu = 'aracta'; this.G.push(g); return true; }
  _son(g, zorla = false) { g.bitti = true; const i = this.G.indexOf(g); if (i >= 0) this.G.splice(i, 1); const s = g.s; if (s.gecis === g) s.gecis = null; if (s.donuk && g.dusman) s.donuk = 0; if (g.tur === 'in') { if (s.canli && (g.dusman || s.durumKodu === 'aracta')) g.sonra?.(zorla); } else if (s.arac !== g.a && s.durumKodu === 'aracta') s.durumKodu = 'gorevde'; }
  /** Friendly 'aracta' iken her kare: true dönerse duruşu burası verdi. */
  kare(s, dt) {
    const g = s.gecis, a = g.a, y = g.y; if (!a.canli || a.yok || a.ters || !s.canli) { this._son(g, true); return !!s.gecis; } const kp = a.kapi, k = y.kapak ? kp?.kapak : y.kapi ? kp?.k[y.kapi] : null; g.t += dt; for (const n of ['dostIsareti', 'isimEtiketi', 'canBariGrup']) if (s[n]) s[n].visible = false; s.kok.visible = true; s._ayrintiSec?.(this.D.motor.kamera.position.distanceToSquared(s.konum)); if (s.silahGrup) s.silahGrup.visible = true; s.durum = 'bekliyor';
    let u = 0, yaw = a.yaw, tut = 0, oturma = 0; const yan = y.P[0][0] < 0 ? -1 : 1, disa = a.yaw + yan * PI / 2, bakKapi = a.yaw - yan * PI / 2 + (y.kapi ? yan * 0.5 : 0), arkadan = !y.kapi && !y.kapak && Math.abs(y.P[0][2]) > a.T.d / 2, kar = arkadan ? a.yaw : bakKapi;
    if (g.tur === 'bin') {
      if (g.hal === 'yuru') { const sn = this._siraNo(g), h = g.yol.length === 1 && sn ? this._siraYeri(g, sn) : g.yol[0]; if (sn && g.yol.length === 1 && h.distanceToSquared(g.p) < 0.04) { s.hiz.set(0, 0, 0); s.yaw += sar(kar - s.yaw) * Math.min(1, dt * 6); s.konum.copy(g.p); s.kok.position.copy(g.p); s.kok.rotation.set(0, s.yaw, 0); s._bakisYaw = s.yaw; g.t = Math.min(g.t, 4); s._animasyon(dt, this.c.zaman); return true; } const dx = h.x - g.p.x, dz = h.z - g.p.z, m = Math.hypot(dx, dz), hz = Math.min(2.6, 0.9 + m * 1.6); if (m < 0.10) { g.yol.shift(); if (!g.yol.length) { if (g.bek !== 0 && this._dolu(g)) { g.yol.push(g.P0); g.p.copy(g.P0); s.hiz.set(0, 0, 0); s.yaw += sar(kar - s.yaw) * Math.min(1, dt * 8); g.t = Math.min(g.t, 5); } else { g.hal = 'gir'; g.t = 0; } } } else { const v = Math.min(m, hz * dt); g.p.x += dx / m * v; g.p.z += dz / m * v; g.p.y = this.D.zemin(g.p.x, g.p.y + 0.8, g.p.z); s.yaw += sar(Math.atan2(dx, dz) - s.yaw) * Math.min(1, dt * 9); s.hiz.set(dx / m * hz, 0, dz / m * hz); } if (g.t > 7) { g.hal = 'gir'; g.t = 0; } s.konum.copy(g.p); s.kok.position.copy(g.p); s.kok.rotation.set(0, s.yaw, 0); s._bakisYaw = s.yaw; if (g.hal === 'yuru') { s._animasyon(dt, this.c.zaman); return true; } g.p0 = g.p.clone(); }
      const A0 = k ? 0.62 : 0.12, T1 = A0 + y.sure; u = yum(A0, T1, g.t); yaw = s.yaw + sar(karistirYaw(kar, a.yaw + (y.P.at(-1)[3] ?? 0), yum(0.42, 0.95, u)) - s.yaw) * Math.min(1, dt * 11); if (k) { if (g.t > 0.22) k.h = 1; if (g.t > T1 - 0.05) { k.h = this._sirada(g, k) ? 1 : 0; } tut = yum(0, 0.2, g.t) * (1 - yum(A0 - 0.05, A0 + 0.25, g.t)) + (y.kapak ? 0 : yum(T1 - 0.1, T1 + 0.05, g.t) * (1 - yum(T1 + 0.28, T1 + 0.42, g.t))); } oturma = y.kapak ? 0 : yum(0.58, 1, u); if (g.t > T1 + (k && !y.kapak ? 0.45 : 0.05)) { if (y.kapak) s.kok.visible = false; this._son(g); return false; }
    } else {
      if (g.t < 0) { u = 1; oturma = y.kapak ? 0 : 1; yaw = a.yaw + (y.P.at(-1)[3] ?? 0); if (y.kapak) s.kok.visible = false; } else { const A0 = k ? 0.42 : 0.05, T1 = A0 + y.sure * 0.85; if (k) k.h = g.t < T1 || this._sirada(g, k) ? 1 : 0; u = 1 - yum(A0, T1, g.t); oturma = y.kapak ? 0 : yum(0.6, 1, u); tut = k ? yum(0, 0.18, g.t) * (1 - yum(A0, A0 + 0.2, g.t)) : 0; const h = karistirYaw(y.kapak ? kar : disa, a.yaw + (y.P.at(-1)[3] ?? 0), yum(0.45, 1, u)); yaw = s.yaw + sar(h - s.yaw) * Math.min(1, dt * 10); if (g.t > T1 + 0.05) { if (k && !this._sirada(g, k)) k.h = 0; this._son(g); return !!s.gecis; } }
    }
    /* yer ve duruş: ayaktan oturuşa geçerken kalça sabit iner */ const p = this._yol(a, y, u, B); if (g.p0 && u < 0.25) p.lerp(g.p0, 1 - yum(0, 0.25, u)); const tir = y.P.length > 2 || y.kapi ? Math.sin(kistir(u, 0, 1) * PI) : 0; s.konum.copy(p); s.yaw = yaw; s.hiz.set(0, 0, 0); s.kok.position.copy(p); s.kok.position.y -= oturma * 0.52; s.kok.rotation.set(0, yaw, 0); s._bakisYaw = yaw; s._animasyon(dt, this.c.zaman); this._durus(s, g, u, oturma, tir, k, tut, dt); return true;
  }
  /** Aynı kapıdan biri giriyorsa arkasındaki bekler. */
  /** Aynı kapıya yürüyenlerin arasındaki sırası: önce gelen önce biner. */
  _siraNo(g) { let n = 0; const u = g.y.P[0]; for (const q of this.G) { if (q === g) return n; if (q.a === g.a && q.tur === 'bin' && !q.bitti && Math.abs(q.y.P[0][0] - u[0]) < 1.2 && Math.abs(q.y.P[0][2] - u[2]) < 1.2 && (q.hal === 'yuru' || q.t < 1.15)) n++; } return n; }
  /** Kapının gerisinde, araç boyunca dizilmiş bekleme yeri. */
  _siraYeri(g, n) { const a = g.a, u = g.y.P[0], arkadan = Math.abs(u[2]) > a.T.d / 2, o = (g._sy ??= V()); a.dunya(arkadan ? Math.sign(u[0] || 1) * 0.35 : u[0] + Math.sign(u[0]) * 0.25, 0, u[2] - n * 0.85, o); if (g.y.dorse && a.m.dorse) a.m.dorse.localToWorld(o.set(Math.sign(u[0] || 1) * 0.35, 0.2, u[2] - n * 0.85)); o.y = this.D.zemin(o.x, a.p.y + 1, o.z); return o; }
  _dolu(g) { const u = g.y.P[0]; return this.G.some((q) => q !== g && q.a === g.a && !q.bitti && Math.abs(q.y.P[0][0] - u[0]) < 0.5 && Math.abs(q.y.P[0][2] - u[2]) < 0.8 && (q.tur === 'in' ? q.t > -0.3 : q.hal === 'gir' && q.t < 1.15)); }
  /** Karşı tarafın askeri kasadan atlar. */
  dusman(d, a, no) { if (!this.gorunur(a) || !a.T.arka) return; const yer = d.konum.clone(); this.takim(a); const g = { s: d, a, y: this._yer(a, 'arka', no % a.T.arka.length), tur: 'in', t: 0, hal: 'cik', yaw: a.yaw, dusman: true, sonra: (z) => { if (z) { d.konum.copy(yer); d.kok.position.copy(yer); } if (d.govde) d.govde.rotation.set(0, 0, 0); } }; d.donuk = 1; d.gecis = g; this.G.push(g); }
  _sirada(g, k) { return this.G.some((q) => q !== g && q.a === g.a && !q.bitti && (q.y.kapak ? g.a.kapi?.kapak : g.a.kapi?.k[q.y.kapi]) === k && (q.tur === 'in' ? q.t > -0.7 : q.hal === 'gir')); }
  _durus(s, g, u, o, tir, k, tut, dt) {
    const G = s.govde, b = s.bacaklar, K = s.kollar; if (!G || !b?.sol) return; const f = kistir(u, 0, 1) * (g.y.P.length - 1) * PI; G.position.y = karistir(G.position.y, -0.4, o); G.rotation.x = karistir(G.rotation.x + tir * 0.30 * (1 - o), -0.05, o); G.rotation.z *= 1 - o; G.rotation.y *= 1 - o; G.position.x *= 1 - o; G.position.z *= 1 - o;
    for (const [n, i] of [['sol', 0], ['sag', 1]]) { const ad = Math.max(0, Math.sin(f + i * PI)) * tir * (1 - o); b[n].kalca.rotation.x = karistir(b[n].kalca.rotation.x - ad * 1.25, -1.35, o); b[n].diz.rotation.x = karistir(b[n].diz.rotation.x + ad * 1.45, 1.45, o); b[n].kalca.rotation.z *= 1 - o; }
    /* silah sırtta: sol el boşta kalmasın diye gövdeye yaklaşır */ const t = s.silahTasiyici; if (t) { const h = Math.min(1, tir * 1.6 + o + tut); t.position.lerp(A.set(-0.10, 1.10, -0.17), h); t.quaternion.slerp(Q.setFromEuler(E1.set(-0.7, 0.35, 1.45)), h); t.visible = o < 0.9; }
    const kolla = (n, x, y, z, w) => { if (w <= 0.01) return; const h = A.set(x, y, z); s._koluHedefe(n, h, null); void w; };
    if (k && tut > 0.02) { G.updateWorldMatrix(true, false); const h = G.worldToLocal(g.a.kapi.kol(k, A)); const m = Math.hypot(h.x, h.y - 1.42, h.z), en = 0.56; if (m > en) { h.x *= en / m; h.z *= en / m; h.y = 1.42 + (h.y - 1.42) * en / m; } const n = h.x >= 0 ? 'sag' : 'sol', bos = B.set(n === 'sag' ? 0.24 : -0.24, 0.98, 0.10); s._koluHedefe(n, h.lerp(bos, 1 - tut)); s._koluHedefe(n === 'sag' ? 'sol' : 'sag', B.set(n === 'sag' ? -0.24 : 0.24, 0.95, 0.10)); }
    else if (o < 0.95) { const y = tir * 0.42 * (1 - o), z = 0.10 + tir * 0.30 + o * 0.15; kolla('sag', 0.24, 0.98 + y, z, 1); kolla('sol', -0.24, 0.98 + y * 0.7, z, 1); } else if (K?.sag) { K.sag.omuz.rotation.set(-0.5, 0, 0.1); K.sol.omuz.rotation.set(-0.5, 0, -0.1); K.sag.dirsek.rotation.x = K.sol.dirsek.rotation.x = -0.9; } void dt;
  }

  /* ---------------- sen ---------------- */
  /** Oyuncu kapıya gider, açar, oturur; oturunca araç devralır. */
  oyuncuBin(a, rol, son) {
    const o = this.c.oyuncu; if (this.ben || o.ozel || a.ters || Math.abs(a.v) > 1.5) return false; const y = this._yer(a, rol, 0, o.konum), tk = this._uyan(a), k = y.kapak ? tk?.kapak : y.kapi ? tk?.k[y.kapi] : null; o.yatiyor = o.egilmekIstiyor = o.kosuyor = false; o.egilmeOrani = o.yatmaOrani = o.yanEgim = 0; o.hiz.set(0, 0, 0); const kam = this.c.motor.kamera, P0 = this._dunya(a, y, y.P[0], V()); if (P0.distanceTo(o.konum) > 6.5) return false;
    this.ben = { a, y, k, tur: 'bin', t: 0, son, P0, yol: this._dolan(a, o.konum, P0), p: o.konum.clone(), g0: kam.position.y - o.konum.y, yaw: o.bakis.yaw, pitch: o.bakis.pitch }; this._benBasla(o); return true;
  }
  /** Araç bırakıldı: göz koltukta, kapıdan çıkılır. */
  oyuncuIn(a, rol, yer) { const o = this.c.oyuncu; if (this.ben || o.ozel || a.ters || !this.gorunur(a)) return false; const y = this._yer(a, rol), tk = this._uyan(a), k = y.kapak ? tk?.kapak : y.kapi ? tk?.k[y.kapi] : null, P0 = this._dunya(a, y, y.P[0], V()), q = P0.clone(); this.D.carpismaCoz(q, 0.38, 1.7, 0); if (q.distanceTo(P0) > 0.55 || Math.abs(this.D.zemin(P0.x, P0.y + 1, P0.z) - P0.y) > 0.6) return false; this.ben = { a, y, k, tur: 'in', t: 0, yer: q, yaw: o.bakis.yaw, pitch: o.bakis.pitch, g0: 1.62 }; void yer; this._benBasla(o); return true; }
  _benBasla(o) { o.ozel = this; this.c.motor.silahGizle = true; (this.eller ??= new TutunanEller(this.c.motor.sahne)).kapat(); this.ben.a.kum.el = true; document.body.classList.add('kapida'); }
  girdi() { return true; }
  bitir() { this._benBit(true); }
  _benBit(zorla) { const g = this.ben; if (!g) return; this.ben = null; const o = this.c.oyuncu; if (o.ozel === this) o.ozel = null; this.eller?.kapat(); document.body.classList.remove('kapida'); if (g.k) g.k.h = 0; { const m = g.a.m; if (m.kokpit) { m.kokpit.visible = false; m.govde.visible = true; } } if (g.tur === 'in' || zorla) { this.c.motor.silahGizle = document.body.classList.contains('temiz-cekim'); if (g.tur === 'in') { o.konum.copy(g.yer); o.hiz.set(0, 0, 0); } else { o.konum.copy(g.P0); o.konum.y = this.D.zemin(o.konum.x, o.konum.y + 0.8, o.konum.z); } this.c._etkilesimEylem = null; } else g.son?.(); }
  /** Gözün yolu: ayakta, eğilip kapı ağzından, koltuğa. Araç uzayında. */
  _goz(g, u, o) { const { a, y } = g, t = kapiTanimi(a), G = a.T.goz, s = y.kapi, ust = Math.max(...t.yol.map((q) => q[1])), zo = (Math.min(...t.yol.map((q) => q[0])) + G[2]) / 2 + 0.06; const e = g.g0y ??= a.m.sal.worldToLocal(this._dunya(a, y, y.P[0], V()).setY(this._dunya(a, y, y.P[0], V()).y + g.g0)); const f = (b, c, w) => { o.x = karistir(b[0], c[0], w); o.y = karistir(b[1], c[1], w); o.z = karistir(b[2], c[2], w); }, D = [s * (a.T.g / 2 + 0.24), Math.min(e.y, ust - 0.24), zo], K = [s * Math.abs(G[0]), G[1], G[2]]; if (u < 0.45) { const w = u / 0.45; f([e.x, e.y, e.z], D, karistir(w, w * w * (3 - 2 * w), 0.45)); } else { const w = (u - 0.45) / 0.55; f(D, K, karistir(w, w * w * (3 - 2 * w), 0.45)); } return a.m.sal.localToWorld(o); }
  guncelle(o, dt) {
    const g = this.ben, a = g.a, y = g.y, k = g.k, kam = this.c.motor.kamera; if (!a.canli || a.yok || a.ters) { this._benBit(true); return; } g.t += dt; a.nesne.updateWorldMatrix(true, true); const yan = y.P[0][0] < 0 ? -1 : 1, on = a.yaw + PI, kapiya = on - yan * PI / 2 + (y.kapi ? yan * 0.62 : 0); let u, hy, hp, tut = 0, bitti = false, goz;
    if (g.tur === 'bin' && g.yol.length) { const h = g.yol[0], dx = h.x - g.p.x, dz = h.z - g.p.z, m = Math.hypot(dx, dz); if (m < 0.08 || g.t > 4) g.yol.shift(); else { const v = Math.min(m, 4.8 * dt); g.p.x += dx / m * v; g.p.z += dz / m * v; g.p.y = this.D.zemin(g.p.x, g.p.y + 0.8, g.p.z); } if (!g.yol.length) { g.t = 0; g.p0 = g.p.clone(); } o.konum.copy(g.p); goz = B.copy(g.p); goz.y += g.g0 + Math.sin(g.t * 12) * 0.018; hy = kapiya; hp = -0.24; }
    else {
      const A0 = k ? 0.58 : 0.1, T1 = A0 + y.sure * 0.92; if (g.tur === 'bin') { u = yum(A0, T1, g.t); if (k) { if (g.t > 0.24) k.h = 1; tut = yum(0, 0.20, g.t) * (1 - yum(A0 + 0.02, A0 + 0.24, g.t)); } hy = karistirYaw(kapiya, on, yum(0.30, 0.86, u)); hp = karistir(k ? -0.46 : -0.30, -0.10, yum(0.1, 0.8, u)); bitti = g.t >= T1; }
      else { const B0 = k ? 0.40 : 0.05, S1 = B0 + y.sure * 0.80; u = 1 - yum(B0, S1, g.t); if (k) { k.h = g.t < S1 - 0.05 ? 1 : 0; tut = yum(0, 0.18, g.t) * (1 - yum(B0, B0 + 0.2, g.t)); } const disa = y.kapak ? on - 0.4 : on + yan * PI / 2 - yan * 0.25; hy = karistirYaw(disa, on, yum(0.55, 1, u) * (1 - yum(0, 0.4, g.t) * 0.55)); hp = karistir(-0.05, -0.28, Math.sin(kistir(u, 0, 1) * PI)); bitti = g.t >= S1 + 0.02; }
      const p = this._yol(a, y, u, B); if (g.p0 && u < 0.25) p.lerp(g.p0, 1 - yum(0, 0.25, u)); o.konum.copy(p); if (g.tur === 'in' && u < 0.02) o.konum.copy(g.yer); goz = p; const G = a.T.goz, ot = y.kapak ? 0 : yum(0.5, 1, u); if (y.kapi) { this._goz(g, u, goz); if (g.p0 && u < 0.3) { C.copy(g.p0); C.y += g.g0; goz.lerp(C, 1 - yum(0, 0.3, u)); } const ic = u > 0.74; if (a.m.kokpit) { a.m.kokpit.visible = ic; a.m.govde.visible = !ic; } } else { goz.y += karistir(g.g0 , 0.62, ot); if (ot > 0 && G && !y.kapak) { const x = y.kapi === -1 ? -G[0] : G[0]; goz.lerp(a.dunya(x, G[1], G[2], C), ot * ot); } }
    }
    g.yaw += sar(hy - g.yaw) * (1 - Math.exp(-dt * 8.5)); g.pitch += (hp - g.pitch) * (1 - Math.exp(-dt * 7)); o.bakis.yaw = g.yaw; o.bakis.pitch = g.pitch; o.hiz.set(0, 0, 0); o.yerde = true; kam.position.copy(goz); kam.quaternion.setFromEuler(E1.set(g.pitch, g.yaw, u ? Math.sin(u * PI) * -yan * 0.05 : 0, 'YXZ')); E1.order = 'XYZ'; kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, this.D);
    /* el kapı kolunda */ if (k && tut > 0.03) { const h = a.kapi.kol(k, V()), t = h.clone().sub(kam.position).dot(o.sagVektor) >= -0.12 ? 'sag' : 'sol', sg = t === 'sag' ? 1 : -1, bos = kam.localToWorld(V(sg * 0.26, -0.48, -0.20)), il = h.clone().sub(kam.position).setY(0).normalize(); h.lerp(bos, 1 - tut); this.eller.yer(t, h, il, A.set(0, 1, 0), kam.localToWorld(C.set(sg * 0.30, -0.36, 0.12))); this.eller.gizle(t === 'sag' ? 'sol' : 'sag'); } else this.eller.kapat(); if (bitti) { this._benBit(false); if (o.arac === this.F) this.F.oyuncuGuncelle(o, dt); }
  }

  /** Kapısında biri varken araç kıpırdamaz; direksiyondaki sensen ve gaza bastıysan beklemez, kalanlar yerine oturur. */
  tut(a) {
    if (!this.mesgul(a)) return false; if (this.F.binili === a && this.F.rol === 'surucu') { if (Math.abs(a.v) > 1.6) for (const g of [...this.G]) if (g.a === a) this._son(g, true); return false; } a.kum.gaz = a.kum.don = 0; a.kum.el = true; return true;
  }

  /* ---------------- her kare ---------------- */
  tik(dt) {
    for (const g of [...this.G]) { if (!g.s.canli || (!g.dusman && g.s.durumKodu !== 'aracta')) this._son(g, true); else if (g.dusman) { g.s.donuk = 0.5; this.kare(g.s, dt); } }
    for (const a of this.F.liste) { const t = a.kapi; if (t && t.acik || this.mesgul(a)) a.durus = 0; if (t && (t.acik || t.L.some((k) => k.h))) { if (!a.canli || a.ters || a.yok) t.birak(); else { t.guncelle(dt); if (!this.mesgul(a)) for (const k of t.L) k.h = 0; } } }
    /* yakındaki araçların kapısı boş karede hazırlanır: F'ye basınca bekletmez */ if ((this._h -= dt) <= 0) { this._h = 0.4; const o = this.c.oyuncu.konum; let en = null, u = 14; for (const a of this.F.liste) if (!a.kapi && a.canli && !a.volk && !a.yok) { const d = Math.hypot(a.p.x - o.x, a.p.z - o.z); if (d < u) { u = d; en = a; } } if (en) this.takim(en); }
  }
}
function karistirYaw(a, b, t) { return a + sar(b - a) * t; }

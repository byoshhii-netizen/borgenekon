/* ============================================================
   KoyYolu.js — YOLLARIN BÜTÜNÜ

   Yollar tesis tesis döşendiği için çoğu yarıda kesiliyordu:
   geçitten gelen asfalt surun önünde bitiyor, kışlanın yolu
   tarlaya çıkıyor, kasabanın caddesi iki ucunda kayboluyordu.
   Burada hepsi tek bir ağa bağlanır:

     OMURGA    geçit → sur kapısı → mevziler → garnizon caddesi
     KÖY YOLU  omurgadan batıya evler ve park, doğuya depo, pist,
               hastane
     HALKA     garnizon caddesi ↔ kasabanın iki ucu ↔ halk sığınağı

   Yolun kenarı düz bir bıçak gibi değildir: iki yanında aşınmış
   toprak kalır (bkz. asinmaHaritasi). Evlerin önü alçak taş
   duvarla çevrilir, köy bir köy gibi okunur.
   ============================================================ */
import { ORTAM } from '../core/Ortam.js';
import * as THREE from 'three';
import { donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { komutaCadiri } from './KomutaCadiri.js';
import { agacEkle } from './Bitki.js';
import { HALK_SIGINAGI } from './YerPlani.js';
import { DUNYA, ARAZI_BOLME } from './Terrain.js';
import { BuyukSiginak, BUYUK_SIGINAKLAR, cevreDonat } from './BuyukSiginak.js';

const PI = Math.PI;
/** Köşeleri yuvarlatır: yol kıvrılır, kırılmaz. */
function kivir(P, r = 7) {
  const S = [P[0]]; for (let i = 1; i + 1 < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], [cx, cz] = P[i + 1], u1 = Math.hypot(ax - bx, az - bz), u2 = Math.hypot(cx - bx, cz - bz), k = Math.min(r, u1 * 0.48, u2 * 0.48), p = [bx + (ax - bx) / u1 * k, bz + (az - bz) / u1 * k], q = [bx + (cx - bx) / u2 * k, bz + (cz - bz) / u2 * k];
    for (let n = 0; n <= 5; n++) { const t = n / 5, s = 1 - t; S.push([p[0] * s * s + bx * 2 * s * t + q[0] * t * t, p[1] * s * s + bz * 2 * s * t + q[1] * t * t]); } } S.push(P.at(-1)); return S;
}

/** Arazinin çizilen ağındaki kot: ağ iki metrede bir köşelidir, eğri zeminde
    hesap kotundan yukarı çıkar ve yolu deler. Yol ikisinin üstünde durur. */
function agKot(A, x, z) { const s = A.boyut / ARAZI_BOLME, i = Math.floor((x + A.boyut / 2) / s), k = Math.floor((z + A.boyut / 2) / s), x0 = i * s - A.boyut / 2, z0 = k * s - A.boyut / 2, u = (x - x0) / s, v = (z - z0) / s, h = (a, b) => A.yukseklikHam(x0 + a * s, z0 + b * s), a = h(0, 0), b = h(1, 0), c = h(0, 1), d = h(1, 1), t1 = u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v), t2 = u > v ? a + (b - a) * u + (d - b) * v : a + (c - a) * v + (d - c) * u; return Math.max(A.yukseklik(x, z), t1, t2); }
/** Kesintisiz şerit: köşede kenarlar birleşir, dilim dilim açılmaz. */
function serit(S, P, gen, { renk = 0x66655f, dy = 0.07, cizgi = true, camur = false } = {}) {
  const A = S.arazi, Q = [[...P[0], 0]]; for (let i = 0; i + 1 < P.length; i++) { const u = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.ceil(u / 1.4)); for (let k = 1; k <= n; k++) Q.push([P[i][0] + (P[i + 1][0] - P[i][0]) * k / n, P[i][1] + (P[i + 1][1] - P[i][1]) * k / n]); }
  let L = 0; const N = Q.map((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) L += Math.hypot(q[0] - Q[i - 1][0], q[1] - Q[i - 1][1]); return [-(b[1] - a[1]) / u, (b[0] - a[0]) / u, L]; }), m = Math.max(4, Math.ceil(gen / 1.2)), par = 14;
  if (camur) S.camurYollari.push({ P, gen, su: 0.55 }); else for (let s = 0; s + 1 < Q.length; s += par) {
    const e = Math.min(Q.length - 1, s + par), o = Q[(s + e) >> 1]; donatim(S, o[0], o[1], (b, K) => {
      const V = [], Nn = [], I = []; for (let i = s; i <= e; i++) for (let k = 0; k <= m; k++) { const w = (k / m - 0.5) * gen, x = Q[i][0] + N[i][0] * w, z = Q[i][1] + N[i][1] * w; V.push(x - b.x, agKot(A, x, z) + dy - b.y0, z - b.z); Nn.push(0, 1, 0); if (i < e && k < m) { const t = (i - s) * (m + 1) + k; I.push(t, t + 1, t + m + 1, t + 1, t + m + 2, t + m + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setIndex(I); K.ekle(g, 'asfalt', renk);
      if (cizgi) for (let i = s; i < e; i++) if (Math.floor(N[i][2] / 7) !== Math.floor(N[i + 1][2] / 7)) { const x = (Q[i][0] + Q[i + 1][0]) / 2, z = (Q[i][1] + Q[i + 1][1]) / 2; K.kutu(0.15, 0.01, 2.2, x - b.x, agKot(A, x, z) + dy + 0.012 - b.y0, z - b.z, 'saten', 0xd9d6cb, { ry: Math.atan2(N[i][1], -N[i][0]) }); }
    }, { ad: 'yol' });
  }
  for (let i = 0; i + 1 < Q.length; i += 2) { const j = Math.min(Q.length - 1, i + 2), [ax, az] = Q[i], [bx, bz] = Q[j]; S.yolAlanlari.push(zeminKaydi((ax + bx) / 2, (az + bz) / 2, Math.atan2(bx - ax, bz - az), gen / 2, Math.hypot(bx - ax, bz - az) / 2 + 0.1, 0, 0)); }
}

export class KoyYolu {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'koyyolu'; this.carpisanlar = []; this.siperler = []; this.icZeminler = []; this.etkilesimler = []; this.kapilar = []; this.yetkiliYerleri = []; this.yolAlanlari = []; this.camurYollari = [];
    const as = 0x66655f, ko = 0x76705f, Y = (P, g, o) => serit(this, kivir(P), g, o);
    /* omurga */ Y([[0, -16], [4.6, 2], [4.6, 58], [-1, 78], [-1, 119]], 6, { renk: as, dy: 0.1 });
    /* köy yolu, batı */ Y([[4.6, 64.5], [-20, 64], [-86, 64.5]], 4.6, { renk: ko, cizgi: false, camur: true });
    /* parka iniş */ Y([[-1, 78.6], [-15.5, 77.6]], 5.4, { renk: ko, cizgi: false, camur: true });
    /* doğu: hastane, depo, pist */ Y([[-1, 80], [18, 77.5], [62, 76], [70, 62], [68, 48]], 4.8, { renk: ko, cizgi: false, camur: true }); Y([[30, 76.8], [30, 87]], 4.6, { renk: ko, cizgi: false, camur: true });
    /* kasaba halkası */ Y([[-88, 215], [-106, 215], [-108, 190], [-108, 166.6]], 6.4, { renk: as }); Y([[88, 215], [104, 215], [108, 190], [108, 165]], 6.4, { renk: as });
    /* halk sığınağı yolu */ Y([[104, 216], [118, 232], [HALK_SIGINAGI.x - 26, HALK_SIGINAGI.z], [HALK_SIGINAGI.x - 18, HALK_SIGINAGI.z]], 6, { renk: as, cizgi: false, dy: 0.085 });
    /* köyün batısındaki ana kışla sığınağı */ Y([[-86, 64.5], [-108, 64.6], [-119.5, 65]], 4.8, { renk: ko, cizgi: false, camur: true });
    this.buyukSiginaklar = BUYUK_SIGINAKLAR.map((t) => new BuyukSiginak(this, t)); cevreDonat(this, this.buyukSiginaklar);
    this._bahceler(); this._agaclar();
    komutaCadiri(this, 21, 57, Math.PI);
    /* ülke levhaları: hudut kapısında ve kasabanın girişinde */
    for (const [x, z, a, ust, alt] of [[7.6, -9, PI, 'KORHARTU', 'CUMHURİYETİ HUDUDU'], [-9.4, 172, PI, 'KÖZLÜPINAR', 'KORHARTU · NÜFUS 40.118'], [-6.8, 88, PI, 'KORHARTU', 'KARA KUVVETLERİ · GARNİZON']]) donatim(this, x, z, (b, K) => { for (const s of [-1, 1]) { K.cubuk([s * 1.35, -0.4, 0], [s * 1.35, 3.1, 0], 0.055, 'metal', 0x59605a, { s: 8 }); b.carp(s * 1.35, 1.5, 0, 0.14, 3, 0.14); } for (const r of [0, PI]) { K.it(0, 2.35, 0, r); b.tabela(K, 0, 0, 0.05, 3.3, 1.0, ust, { alt, lamba: false, zemin: '#1d4a34', yazi: '#f4f0e0', kenar: '#f4f0e0', boy: 72 }); K.cek(); } }, { aci: a });
    donatimBitir(this, { ad: 'koy-donatim' });
  }
  guncelle() {}
  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { const m = e.konum.distanceToSquared(k); if (m < e.yaricap * e.yaricap && m < u) { u = m; en = e; } } return en; }
  /** Moloz taş bahçe duvarı; kapı boşlukları açık kalır. */
  _duvar(x0, z0, x1, z1) {
    const u = Math.hypot(x1 - x0, z1 - z0); donatim(this, (x0 + x1) / 2, (z0 + z1) / 2, (b, K) => {
      const n = Math.max(2, Math.round(u / 1.5)); for (let i = 0; i < n; i++) { const L = u / n, x = -u / 2 + (i + 0.5) * L, y = b.arazi(x, 0), h = 0.78 + ((i * 7) % 3) * 0.05; K.kutu(L + 0.02, h + 0.5, 0.36, x, y + h / 2 - 0.25, 0, 'tas', [0xa99c82, 0x9d9079, 0xb3a78d][i % 3], { dip: 0.72 }); K.kutu(L + 0.04, 0.08, 0.44, x, y + h + 0.03, 0, 'tas', 0xb8ad95); b.carp(x, y + h / 2, 0, L, h, 0.36); }
    }, { aci: Math.atan2(-(z1 - z0), x1 - x0), ad: 'bahce' }); this.siperler.push({ konum: new THREE.Vector3((x0 + x1) / 2, this.arazi.yukseklik((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2), yuksek: 0.85 });
  }
  _bahceler() {
    /* evlerin yola bakan bahçeleri: [sol, sağ, ön (z), arka, kapı x] */
    for (const [a, c, on, ar, kp] of [[-54, -39.2, 42.4, 29, -46], [-85.2, -71.6, 60.4, 47, -78], [-24.4, -11.8, 51.8, 40, -18]]) {
      this._duvar(a, on, kp - 1.6, on); this._duvar(kp + 1.6, on, c, on); this._duvar(a, ar, a, on); }
  }
  _agaclar() { const A = this.arazi; for (const [x, z, t] of [[10, -4, 0], [-1, 6, 0], [10.4, 22, 1], [-1.6, 62, 1], [10, 70, 0], [-26, 60.4, 0], [-37, 68.4, 1], [-62, 60, 0], [-92, 62, 1], [48, 79.6, 0], [58, 72.4, 1], [75, 56, 0], [-102, 178, 1], [-102, 202, 1], [102, 178, 1], [102, 200, 1], [112, 220, 0], [121, 256, 1]]) agacEkle(x, A.yukseklik(x, z) - 0.1, z, 0.85 + (Math.abs(x) % 5) * 0.07, t, x); }
}

/** Basılan yer çıplaktır: yol kenarı, kapı önü, bina dibi toprağa
    döner. Metrede bir piksellik tek kanal; zemin gölgelendiricisi okur. */
export function asinmaHaritasi(yollar, evler) {
  const G = DUNYA.xMax - DUNYA.xMin, D = DUNYA.zMax - DUNYA.zMin, t = document.createElement('canvas'); t.width = G; t.height = D; const c = t.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, G, D); c.globalCompositeOperation = 'lighter';
  const ciz = (o, pay, a) => { c.save(); c.translate(o.x - DUNYA.xMin, o.z - DUNYA.zMin); c.rotate(-Math.atan2(o.s ?? 0, o.c ?? 1)); c.fillStyle = `rgba(255,255,255,${a})`; const g = o.yarimG + pay, d = o.yarimD + pay; c.fillRect(-g, -d, g * 2, d * 2); c.restore(); };
  for (const o of yollar) { ciz(o, 0.4, 0.5); ciz(o, 1.3, 0.28); ciz(o, 2.5, 0.16); } for (const o of evler) if (o.yarimG < 40) { ciz(o, 1.2, 0.5); ciz(o, 2.4, 0.3); ciz(o, 4.2, 0.18); }
  const px = c.getImageData(0, 0, G, D).data, v = new Uint8Array(G * D); for (let i = 0; i < v.length; i++) v[i] = px[i * 4];
  const T = new THREE.DataTexture(v, G, D, THREE.RedFormat, THREE.UnsignedByteType); T.unpackAlignment = 1; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearFilter; T.needsUpdate = true; return T;
}
void PI;
/**
 * Geniş ortam gölgesi: yere basan her şeyin çevresinde göğün ne
 * kadarının kapandığı. Çarpışma kutularından bir kez çizilir; zemin ve
 * duvar dibi oradan okur. Ekran gölgesi (GTAO) kapalıyken de durur.
 */
function temasBas(c, kutular, kot, o, x0, z0) { for (const k of kutular) { if (!k?.min || k.pasif) continue; const gx = k.max.x - k.min.x, gz = k.max.z - k.min.z; if (gx > 160 || gz > 160) continue; const mx = (k.min.x + k.max.x) / 2, mz = (k.min.z + k.max.z) / 2, y = kot(mx, mz), h = k.max.y - y, al = k.min.y - y; if (h < 0.35 || al > 3.4 || h > 60) continue; const g = Math.min(1, 0.58 + h * 0.24) * (al > 0.8 ? 0.4 : 1); c.fillStyle = `rgba(255,255,255,${g.toFixed(3)})`; if (k.aciY !== undefined && k.yx) { c.save(); c.translate((k.mx - x0) * o, (k.mz - z0) * o); c.rotate(-k.aciY); c.fillRect(-k.yx * o, -k.yz * o, k.yx * 2 * o, k.yz * 2 * o); c.restore(); } else c.fillRect((k.min.x - x0) * o, (k.min.z - z0) * o, gx * o, gz * o); } }
/** Haritanın bir parçasını yeni kutularla yeniden boyar; dönen işlev eskisini geri koyar. */
export function temasYama(x, z, yg, yd, kutular, kot) {
  const T = ORTAM.uTemas.value, v = T?.image?.data; if (!v) return () => {}; const G = T.image.width, o = G / (DUNYA.xMax - DUNYA.xMin), i0 = Math.max(0, Math.round((x - yg - DUNYA.xMin) * o)), j0 = Math.max(0, Math.round((z - yd - DUNYA.zMin) * o)), g = Math.min(G - i0, Math.round(yg * 2 * o)), d = Math.min(T.image.height - j0, Math.round(yd * 2 * o)), yeni = () => { const t = document.createElement('canvas'); t.width = g; t.height = d; return t; }, a = yeni(), c = a.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, g, d); temasBas(c, kutular, kot, o, DUNYA.xMin + i0 / o, DUNYA.zMin + j0 / o);
  const q = yeni().getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, g, d); q.globalCompositeOperation = 'lighter'; q.globalAlpha = 0.80; q.filter = `blur(${0.55 * o}px)`; q.drawImage(a, 0, 0); q.globalAlpha = 1; q.filter = `blur(${2.3 * o}px)`; q.drawImage(a, 0, 0); const px = q.getImageData(0, 0, g, d).data, eski = new Uint8Array(g * d); for (let j = 0; j < d; j++) for (let i = 0; i < g; i++) { const h = (j0 + j) * G + i0 + i; eski[j * g + i] = v[h]; v[h] = px[(j * g + i) * 4]; } T.needsUpdate = true;
  return () => { for (let j = 0; j < d; j++) v.set(eski.subarray(j * g, (j + 1) * g), (j0 + j) * G + i0); T.needsUpdate = true; };
}
export function temasHaritasi(kutular, kot, sade = false) {
  const o = sade ? 1 : 2, G = (DUNYA.xMax - DUNYA.xMin) * o, D = (DUNYA.zMax - DUNYA.zMin) * o, yeni = () => { const t = document.createElement('canvas'); t.width = G; t.height = D; return t; }, a = yeni(), c = a.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, G, D);
  temasBas(c, kutular, kot, o, DUNYA.xMin, DUNYA.zMin);
  /* iki ölçek: dar ve koyu temas, geniş ve yumuşak gölge */ const b = yeni(), q = b.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, G, D); q.globalCompositeOperation = 'lighter'; q.globalAlpha = 0.80; q.filter = `blur(${0.55 * o}px)`; q.drawImage(a, 0, 0); q.globalAlpha = 1; q.filter = `blur(${2.3 * o}px)`; q.drawImage(a, 0, 0); q.filter = 'none';
  const v = new Uint8Array(G * D), S = 512; for (let y = 0; y < D; y += S) { const n = Math.min(S, D - y), px = q.getImageData(0, y, G, n).data; for (let i = 0, j = y * G; i < G * n; i++, j++) v[j] = px[i * 4]; } a.width = b.width = 1;
  const T = new THREE.DataTexture(v, G, D, THREE.RedFormat, THREE.UnsignedByteType); T.unpackAlignment = 1; T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true; ORTAM.uTemas.value = T; ORTAM.uTemasK.value.set(DUNYA.xMin, DUNYA.zMin, 1 / (DUNYA.xMax - DUNYA.xMin), 1 / (DUNYA.zMax - DUNYA.zMin)); return T;
}

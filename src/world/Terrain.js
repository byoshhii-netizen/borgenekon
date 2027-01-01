/* ============================================================
   BORGENEKON — arazi
   Yükseklik alanı (heightfield) üzerine kurulu bozkır arazisi.
   Yükseklik örnekleme fonksiyonu fizik ve yerleştirme için
   dünya genelinde kullanılır.
   ============================================================ */

import * as THREE from 'three';
import { ORTAM, GOK_YANSIMA, ISLAK_GLSL } from '../core/Ortam.js';
import { zeminDokulari } from './ZeminDoku.js';
import { ayarlar } from '../core/Settings.js';
import { tohumluRastgele, gurultu2B, fbm, kistir, karistir } from '../core/Utils.js';
import { siginakCukuru, cukurKesimi, SIGINAK_LISTESI, CUKUR } from './BunkerAlanlari.js';

export const ARAZI_BOYUT = 620;     // metre (kare)
export const ARAZI_BOLME = 200;     // ızgara bölmesi

/* Dünyanın gerçek sınırları. Cephe çevresi (620 m kare) eskisi gibi
   ortadadır; güneye havalimanı ovası, kuzeye sıradağın ardındaki
   düşman ülkesi eklenir. Ek parçalar ayrı ağdır: görünmeyen çizilmez. */
export const DUNYA = { xMin: -1550, xMax: 310, zMin: -1550, zMax: 558 };
/** İki komşu ülke eski yerinden bu kadar uzaktadır; aradaki yayla yeni arazidir. */
export const ARA = { d: 620, x: -310, z: -288 };
/** Kasraq: Volkarya'nın batısındaki çöl. Sıradağın iki geçidinden girilir. */
export const COL = { xMin: -1550, xMax: -930, zMin: -1550, zMax: 0 };
/** Sırttaki geçitler: Drenova caddesinin ucu ve hattın batısındaki kaçakçı yolu. */
export const COL_GECIT = [-1090, -150];
const COL_GECIT0 = [-470, -150];
export const coldeMi = (x) => x < -938;
/** Haritanın içi mi? */
export const haritadaMi = (x, z, pay = 0) => x > DUNYA.xMin + pay && x < DUNYA.xMax - pay && z > DUNYA.zMin + pay && z < DUNYA.zMax - pay;
/** Akgöl: çölün güneyindeki tarafsız ovanın gölü. derin: ortadaki su. */
export const AKGOL = { x: -1260, z: 262, y: 1.6, rx: 118, rz: 76, derin: 5 };
/** Göle kuzeybatıdan inen dere, t: 0..1. */
export const akgolDere = (t) => [-1492 + 150 * t + Math.sin(t * 7) * 16, 210 - 6 * t + Math.sin(t * 5.2 + 1) * 24 + 48 * t * t];
/** Küçük göletler: çukuru arazide, suyu SuYuzeyi.js'te. */
export const GOLETLER = [{ x: -1125, z: -1038, y: 2.44, rx: 13.6, rz: 13.6, derin: 1.15 }, AKGOL];
/** 0 bozkır … 1 çöl. */
export const colOrani = (x, z = -200) => { const t = kistir((-942 - x) / 66, 0, 1), k = kistir((46 - z) / 60, 0, 1); return t * t * (3 - 2 * t) * k * k * (3 - 2 * k); };
/** Sıradağın geçidi: sınırdan düşman ülkesine giden yolun ekseni. */
/** Geçit yolunun ortası. Volkarya kapısına (z = -342'den sonra) dosdoğru girer. */
const gecit0 = (z) => Math.sin((z + 60) * 0.0135) * 22 * kistir((-60 - z) / 90, 0, 1) * kistir((z + 342) / 52, 0, 1);
export const gecitX = (z) => { if (z >= ARA.z) return gecit0(z); if (z <= ARA.z - ARA.d) return gecit0(z + ARA.d); const t = (ARA.z - z) / ARA.d, k = kistir((ARA.z - 50 - z) / 90, 0, 1) * kistir((z + ARA.d - ARA.z - 50) / 90, 0, 1); return gecit0(ARA.z) + (Math.sin(t * 8.4 - 0.7) * 30 + Math.sin(t * 17 + 1) * 9) * k * k * (3 - 2 * k); };
/** Yolun üstünde ve hemen kıyısında bitki, kaya, yapı durmaz. */
export const gecitte = (x, z, pay = 0) => z < -10 && z > -1010 && Math.abs(x - gecitX(z)) < 4.6 + pay;
const yumusat = (t) => { t = kistir(t, 0, 1); return t * t * (3 - 2 * t); };

/** 64 hücrede bir tekrar eden yumuşak gürültü (R kanalı). */
function gurultuDokusu() {
  const N = 512, H = 64, h = new Float32Array(H * H), v = new Uint8Array(N * N); let s = 90210; for (let i = 0; i < h.length; i++) { s = (s * 16807) % 2147483647; h[i] = s / 2147483647; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * H, w = y / N * H, a = u | 0, b = w | 0; let f = u - a, g = w - b; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const p = (i, j) => h[((j & 63) << 6) + (i & 63)]; v[y * N + x] = 255 * ((p(a, b) * (1 - f) + p(a + 1, b) * f) * (1 - g) + (p(a, b + 1) * (1 - f) + p(a + 1, b + 1) * f) * g); }
  const d = new THREE.DataTexture(v, N, N, THREE.RedFormat); d.wrapS = d.wrapT = THREE.RepeatWrapping; d.minFilter = d.magFilter = THREE.LinearFilter; d.unpackAlignment = 1; d.needsUpdate = true; return d;
}

export class Arazi {
  constructor(tohum = 20261205) {
    this.tohum = tohum;
    this.rnd = tohumluRastgele(tohum);
    this.gurultu = gurultu2B(this.rnd);
    this.boyut = ARAZI_BOYUT;
    this._yukseklikOnbellek = null;
    /* Sığınak çevresi düzdür: istinat duvarı araziye tam oturur. */
    this._duzHucre = new Map();
    const siginakDuz = SIGINAK_LISTESI.map((b) => {
      const m = -CUKUR.arka / 2 - 1.5;
      const x = b.x + m * Math.cos(b.aci), z = b.z - m * Math.sin(b.aci);
      return { x, z, yaricap: 12, gecis: 7, y: this.yukseklikHam(b.x, b.z) };
    });
    for (const a of siginakDuz) this._duzEkle(a);
    this.olustur();
  }

  /** Düzlük kaydı: 32 m'lik hücrelere yazılır, sorgu yalnız kendi hücresine bakar. */
  _duzEkle(a) {
    /* önceden planlanmış alan ikinci kez işlenmez, ilk kotu geçerlidir */
    const an = [a.x, a.z, a.yarimG ?? a.yaricap, a.yarimD ?? 0, a.gecis].join(); const onceki = (this._duzKayit ??= new Map()).get(an); if (onceki) { a.y = onceki.y; return false; } this._duzKayit.set(an, a);
    const rx = (a.yarimG ?? a.yaricap) + a.gecis, rz = (a.yarimD ?? a.yaricap) + a.gecis;
    for (let i = Math.floor((a.x - rx) / 32); i <= Math.floor((a.x + rx) / 32); i++) for (let k = Math.floor((a.z - rz) / 32); k <= Math.floor((a.z + rz) / 32); k++) {
      const n = i * 4096 + k; let L = this._duzHucre.get(n); if (!L) this._duzHucre.set(n, L = []); L.push(a);
    }
    return true;
  }

  /* ---------------- yükseklik alanı ---------------- */

  /**
   * Dünya koordinatından yükseklik.
   * Sınır hattı (z = 0) çevresi düzleştirilmiştir ki çatışma
   * alanı okunur ve adil olsun.
   */
  yukseklik(x, z) {
    return this.yukseklikHam(x, z) + siginakCukuru(x, z);
  }

  /** Sığınak çukurları uygulanmamış ham arazi yüksekliği. */
  yukseklikHam(x, z) {
    x = x < DUNYA.xMin ? DUNYA.xMin : x > DUNYA.xMax ? DUNYA.xMax : x; z = z < DUNYA.zMin ? DUNYA.zMin : z > DUNYA.zMax ? DUNYA.zMax : z;
    return this._duzle(x, z, this._yolBandi(x, z, this._yerel(x, z, this._kHam ??= (a, b, d) => this._kokHam(a, b, d))));
  }
  /**
   * Komşu ülkeler kendi eski koordinatlarında kurulur, dünyada ARA.d kadar
   * ötededir. Aradaki yayla iki yakanın arazisinden karışır: iki uçta sırt
   * bütün, ortada geniş bozkır. f(eskiX, eskiZ, arada) sorulur.
   */
  _yerel(x, z, f) {
    const D = ARA.d, zT = (X, d) => { if (z >= ARA.z) return f(X, z, d); if (z <= ARA.z - D) return f(X, z + D, d); const t = yumusat((ARA.z - z - 190) / 240); return t <= 0 ? f(X, z, true) : t >= 1 ? f(X, z + D, true) : f(X, z, true) * (1 - t) + f(X, z + D, true) * t; };
    if (x >= ARA.x) return zT(x, false); if (x <= ARA.x - D) return zT(x + D, false);
    const t = yumusat((ARA.x - x - 170) / 280), a = 2 * ARA.x - x; return t <= 0 ? zT(a, true) : t >= 1 ? zT(x + D, true) : zT(a, true) * (1 - t) + zT(x + D, true) * t;
  }
  /** Yayladan geçen yolların yatağı: tepeler yolun üstünde alçalır. */
  _yolBandi(x, z, y) {
    if (x > ARA.x && z < ARA.z + 40 && z > ARA.z - ARA.d - 40) { const u = Math.abs(x - gecitX(z)); if (u < 46) { const uc = kistir(Math.min(ARA.z + 40 - z, z - ARA.z + ARA.d + 40) / 60, 0, 1); y = karistir(y, y * 0.22 + 1.1, yumusat((46 - u) / 36) * uc); } }
    if (x < ARA.x + 60 && x > ARA.x - ARA.d - 60) for (const g of COL_GECIT) { const u = Math.abs(z - g); if (u < 46) { const uc = kistir(Math.min(ARA.x + 60 - x, x - ARA.x + ARA.d + 60) / 60, 0, 1); y = karistir(y, 3.4 + y * 0.10, yumusat((46 - u) / 34) * uc); } }
    return y;
  }
  /** Eski koordinatlarda ham kot. */
  _kokHam(x, z) {
    const g = this.gurultu;
    // büyük tepeler
    const buyuk = fbm(g, x * 0.0032 + 11, z * 0.0032 + 7, 4, 0.5, 2.05) - 0.5;
    // orta dalgalar
    const orta = fbm(g, x * 0.012 + 60, z * 0.012 + 23, 3, 0.5, 2.1) - 0.5;
    // ince pürüz
    const ince = fbm(g, x * 0.06 + 120, z * 0.06 + 90, 2, 0.5, 2) - 0.5;

    if (x < -309.9) return z > 0 ? this._ovaHam(x, z, buyuk, orta, ince) : this._colHam(x, z, buyuk, orta, ince);
    return this._bozkirHam(x, z, buyuk, orta, ince);
  }
  _bozkirHam(x, z, buyuk, orta, ince) {
    const g = this.gurultu; let y = buyuk * 26 + orta * 5.2 + ince * 0.9;
    /* düşman ovası ve havalimanı ovası: geniş, yumuşak düzlük */
    const ova = Math.max(yumusat((-322 - z) / 46), yumusat((z - 262) / 30));
    if (ova > 0) y = karistir(y, buyuk * 7 + orta * 1.6 + ince * 0.5 + 1.2, ova);

    // Sınır koridoru düzleştirme: |z| < 34 bandı neredeyse düz
    const koridor = 1 - kistir((Math.abs(z) - 16) / 30, 0, 1);
    y = karistir(y, y * 0.12 + 0.4, koridor);

    // Kenarlara doğru yükselen tepeler (dünya sınırı hissi)
    const kenar = Math.abs(x) / (this.boyut * 0.5);
    if (kenar > 0.74) {
      const t = (kenar - 0.74) / 0.26;
      /* pistin iki ucunda vadi: uçak dağın içinden kalkmaz */
      y += t * t * 42 * (1 - 0.94 * yumusat(1.6 - Math.abs(z - 400) / 46)) * (x < 0 ? 1 - this._colGecit(z) : 1);
      if (x < 0) { const g = this._colGecit(z) * yumusat(t * 2.2); if (g > 0) y = karistir(y, 4.2, g); }
    }
    if (z > 462) { const t = (z - 462) / 96; y += t * t * 46; }
    if (z < -846) { const t = (-846 - z) / 84; y += t * t * 46; }
    /* Sıradağ: cephe ile düşman ülkesi arasında. Tek geçidi vardır. */
    const sd = (z + 288) / 62;
    if (sd > -1 && sd < 1) {
      const s1 = (1 - sd * sd) ** 2, p = yumusat((Math.abs(x - gecit0(z)) - 15) / 52);
      y = karistir(y, y * 0.18 + 0.6, s1 * (1 - p)) + s1 * p * (33 + orta * 22 + ince * 5);
      /* sırtlar ve oyuklar: iki ölçekte keskin gürültü, yalnız yamaçta */
      const k = s1 * p * yumusat(p * 1.6); if (k > 0.01) { const r1 = 1 - Math.abs(fbm(g, x * 0.021 + 7, z * 0.021 + 31, 2, 0.5, 2) * 2 - 1), r2 = 1 - Math.abs(fbm(g, x * 0.061 + 80, z * 0.061 + 5, 2, 0.5, 2) * 2 - 1); y += k * ((r1 * r1 - 0.62) * 17 + (r2 * r2 - 0.6) * 5.5); }
    }
    return y;
  }
  /** Akgöl ovası: kuzeyi çöl sırtına, doğusu bizim batı dağına kesintisiz bağlanır. */
  _ovaHam(x, z, buyuk, orta, ince) {
    const g = this.gurultu; let y = 4 + buyuk * 16 + orta * 2.6 + ince * 0.6; y = Math.max(y, 2.3 + orta * 0.8 + ince * 0.3);
    /* alçak tepeler */ const tp = kistir((fbm(g, x * 0.0055 + 21, z * 0.0055 + 77, 3, 0.5, 2) - 0.56) * 6, 0, 1); y += tp * tp * 15;
    /* dere yatağı */ if (x < -690 && z > 130 && z < 330) { let u = 1e9; for (let i = 0; i <= 24; i++) { const [a, b] = akgolDere(i / 24); u = Math.min(u, Math.hypot(x - a - ARA.d, z - b)); } y = karistir(y, 2.2, yumusat((46 - u) / 34)); y -= yumusat((8.5 - u) / 6) * 2.1; }
    /* dış dağlar */ const kb = kistir((-846 - x) / 84, 0, 1), kg = kistir((z - 462) / 96, 0, 1); y += (kb * kb + kg * kg) * (46 + orta * 14);
    const k = yumusat(z / 96), d = yumusat((-310 - x) / 92); if (k < 1) { const n = (a, b, c, e, o) => fbm(g, x * a + b, c, e, 0.5, o) - 0.5; y = karistir(this._colHam(x, 0, n(0.0032, 11, 7, 4, 2.05), n(0.012, 60, 23, 3, 2.1), n(0.06, 120, 90, 2, 2)), y, k); }
    if (d < 1) { const n = (a, b, c, e, o) => fbm(g, -310 * a + b, z * a + c, e, 0.5, o) - 0.5; y = karistir(this._bozkirHam(-310, z, n(0.0032, 11, 7, 4, 2.05), n(0.012, 60, 23, 3, 2.1), n(0.06, 120, 90, 2, 2)), y, d); } return y;
  }
  /**
   * Yolun altını tesviye eder: boyuna eğim sınırlanır, enine düz olur, yanlar yamaca yumuşakça bağlanır.
   * Uçurumdan dimdik inen çöl yolu böyle yürünür ve sürülür hâle gelir.
   */
  yolTesviye(P, yarim, { egim = 0.15, yan = 16 } = {}) {
    const N = []; for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 4)); for (let k = i ? 1 : 0; k <= n; k++) N.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n }); }
    for (const q of N) q.h = this.yukseklikHam(q.x, q.z); const H = N.map((q) => q.h); let Y = H.slice(); for (let t = 0; t < 60; t++) { const E = Y.slice(); for (let i = 1; i + 1 < E.length; i++) Y[i] = (E[i - 1] + E[i] * 2 + E[i + 1]) / 4; }
    for (let t = 0; t < 400; t++) { let d = false; for (let i = 0; i + 1 < Y.length; i++) { const m = 4 * egim, f = Y[i + 1] - Y[i]; if (Math.abs(f) <= m) continue; const a = (Math.abs(f) - m) / 2 * Math.sign(f); if (i > 0) Y[i] += a; else Y[i + 1] -= a; if (i + 2 < Y.length) Y[i + 1] -= a; else Y[i] += a; d = true; } if (!d) break; }
    N.forEach((q, i) => { q.y = Y[i]; }); const G = this._yolP ??= new Map(), R = yarim + yan + 14; let a = 1e9, b = -1e9, c = 1e9, e = -1e9; N.forEach((q, i) => { const s = N[i + 1]; if (!s) return; const o = { p: q, s, yarim, yan: yan + Math.min(14, Math.abs(q.y - q.h) * 1.2) }; for (let cx = Math.floor((Math.min(q.x, s.x) - R) / 32); cx <= Math.floor((Math.max(q.x, s.x) + R) / 32); cx++) for (let cz = Math.floor((Math.min(q.z, s.z) - R) / 32); cz <= Math.floor((Math.max(q.z, s.z) + R) / 32); cz++) { const k = cx * 4096 + cz; (G.get(k) ?? G.set(k, []).get(k)).push(o); } a = Math.min(a, q.x - R); b = Math.max(b, q.x + R); c = Math.min(c, q.z - R); e = Math.max(e, q.z + R); }); this._agiTazele(a, b, c, e);
  }
  _yolKot(x, z, y) {
    const L = this._yolP.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)); if (!L) return y; let en = 1e9, k = 0, h = 0;
    for (const { p, s, yarim, yan } of L) { const dx = s.x - p.x, dz = s.z - p.z, t = kistir(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz), 0, 1), u = Math.hypot(x - p.x - dx * t, z - p.z - dz * t); if (u >= en) continue; en = u; h = p.y + (s.y - p.y) * t; k = u <= yarim ? 1 : yumusat(1 - (u - yarim) / yan); } return k > 0 ? karistir(y, h, k) : y;
  }
  _duzle(x, z, y) {
    if (this._yolP) y = this._yolKot(x, z, y);
    const L = this._duzHucre?.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32));
    if (L) for (let i = 0; i < L.length; i++) {
      const alan = L[i];
      const uzaklik = alan.yarimG !== undefined
        ? Math.hypot(Math.max(0, Math.abs(x - alan.x) - alan.yarimG), Math.max(0, Math.abs(z - alan.z) - alan.yarimD))
        : Math.max(0, Math.hypot(x - alan.x, z - alan.z) - alan.yaricap);
      if (uzaklik >= alan.gecis) continue;
      y = karistir(y, alan.y, yumusat(1 - uzaklik / alan.gecis));
    }
    for (const o of this.ocaklar ?? []) y -= this.ocakDerin(x, z, o);
    for (const o of GOLETLER) { const dx = (x - o.x) / o.rx, dz = (z - o.z) / o.rz, d = Math.hypot(dx, dz) * (1 + (Math.sin(Math.atan2(dz, dx) * 3 + 1) * 0.06 + Math.sin(Math.atan2(dz, dx) * 7) * 0.03) * (o === AKGOL ? 1 : 0.4)); if (d > 1.5) continue; y = karistir(y, o.y + 0.32, yumusat((1.5 - d) / 0.42)); if (d < 1.03) y = karistir(y, o.y - o.derin, yumusat((1.03 - d) / (o === AKGOL ? 0.55 : 0.5))); }
    return y;
  }

  /** Sırtı kesen iki geçit: 0 dağ, 1 yol. */
  _colGecit(z) { let k = 0; for (const g of COL_GECIT0) k = Math.max(k, yumusat(1.75 - Math.abs(z - g) / 15)); return k; }
  /** Çöl: rüzgârın dizdiği kumullar, taş ova, kuzeyde ve güneybatıda yalçın cebel. */
  _colHam(x, z, buyuk, orta, ince) {
    const g = this.gurultu, u = x * 0.83 + z * 0.56, w = -x * 0.56 + z * 0.83, egri = fbm(g, x * 0.006 + 40, z * 0.006 + 12, 2, 0.5, 2) * 5.5;
    /* kumul: rüzgâr yüzü yatık, arkası dik */ const f1 = u * 0.021 + egri, t1 = f1 - Math.floor(f1), k1 = t1 < 0.72 ? t1 / 0.72 : (1 - t1) / 0.28, guc = kistir((fbm(g, x * 0.0045 + 90, z * 0.0045 + 70, 2, 0.5, 2) - 0.40) * 3.2, 0, 1);
    let y = 3 + buyuk * 9 + orta * 1.3 + ince * 0.35 + k1 * k1 * (3 - 2 * k1) * guc * 7.5 + Math.sin(w * 0.05 + egri * 2) * guc * 0.7;
    /* cebel: kat kat aşınmış kumtaşı kayalıkları */ const J = [[-820, -300, 105, 1], [-430, -800, 80, 0.8], [-830, -850, 100, 0.9], [-470, -190, 62, 0.55], [-690, -120, 90, 0.7]]; let s = 0; for (const [a, b, r, h] of J) s = Math.max(s, yumusat(1.25 - Math.hypot(x - a, z - b) / r + (fbm(g, x * 0.02 + a, z * 0.02 + b, 3, 0.5, 2) - 0.5) * 1.1) * h);
    if (s > 0.003) { const kat = s * 7, i = Math.floor(kat), q = i + yumusat((kat - i - 0.30) / 0.42); y += q * 5.6 + s * orta * 7; }
    /* kenarlar: sınır sırtı ve dış dağlar */ const sg = kistir((x + 392) / 82, 0, 1), gc = this._colGecit(z); y += sg * sg * (42 + orta * 16) * (1 - gc); if (gc > 0) y = karistir(y, 4.2, gc * yumusat(sg * 2.2));
    const kb = kistir((-846 - x) / 84, 0, 1), kk = kistir((-846 - z) / 84, 0, 1), kg = kistir((z + 84) / 84, 0, 1) * Math.sqrt(yumusat((-312 - x) / 110)) /* sınır sırtına dik kesilmez */; y += (kb * kb + kk * kk + kg * kg) * 46; return y;
  }

  /** Basamaklı açık ocak: yarı eksenler rx, rz; doğudan inen düz rampa. */
  ocakAc(o) { (this.ocaklar ??= []).push(o); this._agiTazele(o.x - o.rx - 4, o.x + o.rx + 4, o.z - o.rz - 4, o.z + o.rz + 4); }
  ocakDerin(x, z, o) {
    const dx = (x - o.x) / o.rx, dz = (z - o.z) / o.rz, d = Math.hypot(dx, dz); if (d >= 1) return 0;
    const t = Math.min(1, (1 - d) / 0.72) * o.kat, k = Math.floor(t), u = t >= o.kat ? 1 : (k + yumusat((t - k - 0.35) / 0.5)) / o.kat; let h = u * o.derin;
    /* kamyon rampası */ const yan = Math.abs(z - o.z), g = yumusat((11 - yan) / 4.5); if (o.yol * dx > -0.25 && g > 0) { const r = kistir((1 - o.yol * dx) / 0.98, 0, 1) * o.derin; h = karistir(h, r, g); }
    return h;
  }

  /** Yapı ayak izleri için araziyi düzleştirir ve mevcut heightfield'ı günceller. */
  duzle(x, z, yaricap, gecis = 5) {
    const alan = { x, z, yaricap, gecis, y: this.yukseklikHam(x, z) };
    if (!this._duzEkle(alan)) return alan.y;
    this._agiTazele(x - yaricap - gecis, x + yaricap + gecis, z - yaricap - gecis, z + yaricap + gecis);
    return alan.y;
  }

  /** Birçok düzlüğü tek geçişte işler: [[x, z, yarıçap, geçiş, kot?], ...]
      ya da dikdörtgen {x, z, yarimG, yarimD, gecis, y?}. */
  duzleToplu(liste) {
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity, y = 0;
    for (const o of liste) {
      const n = Array.isArray(o) ? { x: o[0], z: o[1], yaricap: o[2], gecis: o[3], y: o[4] } : { ...o };
      n.y ??= this.yukseklikHam(n.x, n.z); y = n.y;
      if (!this._duzEkle(n)) { y = n.y; continue; }
      const rx = (n.yarimG ?? n.yaricap) + n.gecis, rz = (n.yarimD ?? n.yaricap) + n.gecis;
      a = Math.min(a, n.x - rx); b = Math.max(b, n.x + rx); c = Math.min(c, n.z - rz); d = Math.max(d, n.z + rz);
    }
    if (a < b) this._agiTazele(a, b, c, d);
    return y;
  }

  /** Verilen kutudaki köşeleri yeniden okur, normalleri tazeler. */
  _agiTazele(a, b, c, d) {
    for (const m of this.parcalar) {
      const k = m.userData.kapsam; if (k[0] > b + 3 || k[1] < a - 3 || k[2] > d + 3 || k[3] < c - 3) continue;
      const p = m.geometry.attributes.position; let n = 0;
      /* ocağın içinde kaba ağ aşağı çekilir: orada ince kabuk görünür */
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (x > a - 3 && x < b + 3 && z > c - 3 && z < d + 3) { let y = this.yukseklikHam(x, z); for (const o of this.ocaklar ?? []) if (Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < 0.965) y -= 3.4; p.setY(i, y); n++; } }
      if (!n) continue;
      p.needsUpdate = true; m.userData.eski = true;
      if (this.kuruldu) this._normalle(m);
    }
  }
  _normalle(m) {
    const g = m.geometry; g.computeVertexNormals(); const N = g.attributes.normal, p = g.attributes.position, k = m.userData.kapsam, v = new THREE.Vector3();
    /* parça dikişinde ışık kırılmasın: kenar normali yükseklikten gelir */
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), xx = p.getX(i); if (Math.abs(z - k[2]) < 0.1 || Math.abs(z - k[3]) < 0.1 || Math.abs(xx - k[0]) < 0.1 || Math.abs(xx - k[1]) < 0.1) { this.normal(p.getX(i), z, v); N.setXYZ(i, v.x, v.y, v.z); } }
    N.needsUpdate = true; g.computeBoundingSphere(); m.userData.eski = false;
  }
  /** Zayıf kartta zemin küçük karolara bölünür: köşeler ortaktır, yalnız görüş alanına giren karo çizilir. */
  bol(b = 25) {
    for (const m of this.parcalar) {
      const P = m.geometry.parameters, w = P.widthSegments, h = P.heightSegments; m.visible = false;
      for (let j = 0; j < h; j += b) for (let i = 0; i < w; i += b) {
        const I = [], i1 = Math.min(w, i + b), j1 = Math.min(h, j + b); for (let y = j; y < j1; y++) for (let x = i; x < i1; x++) { const a = x + (w + 1) * y, c = x + (w + 1) * (y + 1); I.push(a, c, a + 1, c, c + 1, a + 1); }
        const g = new THREE.BufferGeometry(); for (const k in m.geometry.attributes) g.setAttribute(k, m.geometry.attributes[k]); g.setIndex(I); const p = m.geometry.attributes.position, kt = new THREE.Box3(), v = new THREE.Vector3(); for (let q = 0; q < I.length; q += 3) kt.expandByPoint(v.fromBufferAttribute(p, I[q])); kt.min.y -= 6; kt.max.y += 3; g.boundingBox = kt; g.boundingSphere = kt.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 4;
        const n = new THREE.Mesh(g, m.material); n.name = m.name; n.userData = { yuzey: 'toprak' }; n.receiveShadow = m.receiveShadow; n.castShadow = m.castShadow; n.matrixAutoUpdate = false; n.renderOrder = m.renderOrder; n.raycast = () => {}; this.nesne.add(n);
      }
    }
    this.nesne.updateMatrixWorld(true);
  }
  /** Bütün düzlükler bitince: bekleyen normaller bir kez hesaplanır. */
  bitir() { this.kuruldu = true; this.kotDokusu(); for (const m of this.parcalar) if (m.userData.eski) this._normalle(m); }

  /** 0 ova … 1 dağ: sıradağ ve kenar sırtları; düzü çimen, diki kayadır. */
  dagEtkisi(x, z) { return this._yerel(x, z, this._kDag ??= (a, b) => this._dag0(a, b)); }
  _dag0(x, z) { if (x < -330) return z < 0 ? 0 : yumusat(Math.max((z - 440) / 30, (-846 - x) / 30, (52 - z) / 30)) * 0.8; const s = 1 - Math.abs(z + 268) / 168, k = (Math.abs(x) / (this.boyut * 0.5) - 0.70) / 0.12, a = (z - 440) / 30, b = (-820 - z) / 30; return yumusat(Math.max(s * 2.4, k, a, b)); }
  /** 0 kuru bozkır … 1 yeşil: dere yatağı, kasaba çevresi, lekeler. */
  yesillik(x, z) { for (const o of this.vahalar ?? []) { const v = 1 - Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz); if (v > 0 && colOrani(x, z) >= 1) return kistir(v * 1.6, 0, 0.95); } return this._yerel(x, z, this._kYes ??= (a, b, d) => this._yes0(a, b, d)); }
  _yes0(x, z) {
    if (x < -322) { const c = colOrani(x - ARA.d, z); if (c >= 1) return -1; }
    const n = fbm(this.gurultu, x * 0.018 + 300, z * 0.018, 3, 0.5, 2), kasaba = kistir(1 - Math.hypot(x / 130, (z - 215) / 70), 0, 1);
    const kuzey = yumusat((-318 - z) / 60);          // düşman ülkesi sulak ve yeşildir
    return kistir((n - 0.34) * 2.1 + kasaba * 0.5 + kuzey * 0.42 + this._dag0(x, z) * 0.62, 0, 1) * (x < -322 ? (1 - colOrani(x - ARA.d, z)) ** 1.6 : 1);
  }

  /** Yüzey normali (sonlu farklar). */
  normal(x, z, hedef = new THREE.Vector3()) {
    const e = 1.2;
    const hL = this.yukseklikHam(x - e, z), hR = this.yukseklikHam(x + e, z);
    const hD = this.yukseklikHam(x, z - e), hU = this.yukseklikHam(x, z + e);
    return hedef.set(hL - hR, 2 * e, hD - hU).normalize();
  }

  /** Eğim (0 = düz, 1 = dik). */
  egim(x, z) {
    const n = this.normal(x, z, new THREE.Vector3());
    return 1 - kistir(n.y, 0, 1);
  }

  /* ---------------- geometri ---------------- */

  olustur() {
    const parca = (z0, z1, x0 = -310) => {
    const geo = new THREE.PlaneGeometry(this.boyut, z1 - z0, ARAZI_BOLME, Math.round((z1 - z0) / (this.boyut / ARAZI_BOLME)));
    geo.rotateX(-Math.PI / 2); geo.translate(x0 + this.boyut / 2, 0, (z0 + z1) / 2);

    const konum = geo.attributes.position;
    const renkler = new Float32Array(konum.count * 3);

    for (let i = 0; i < konum.count; i++) {
      const x = konum.getX(i), z = konum.getZ(i);
      const y = this.yukseklikHam(x, z);
      konum.setY(i, y);

      /* köşe rengi renk değil KARIŞIM ORANI taşır: r kaya, g yeşillik,
         b yükseklik açılması. Asıl renk gölgelendiricide kurulur. */
      const egim = this.egim(x, z);
      renkler[i * 3] = kistir((egim - 0.2) / 0.22, 0, 1);
      renkler[i * 3 + 1] = Math.max(0, this.yesillik(x, z));
      renkler[i * 3 + 2] = kistir((y + 10) / 60, 0, 1);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(renkler, 3));
    return geo;
    };

    this.malzeme = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
    this.uni = { uZr: { value: null }, uZk: { value: null }, uGur: ORTAM.uGur, uIz: { value: new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat) }, uTemas: ORTAM.uTemas }; this.uni.uIz.value.needsUpdate = true;
    ORTAM.uGur.value = gurultuDokusu(); const SADE = ayarlar.sade;

    /* Çukurların üstündeki arazi çizilmez.
       Her noktada en baskın iki zemin seçilir ve YÜKSEKLİĞE göre
       karışır: çakıl otun arasından çıkar, ot çatlağa dolar. Uzakta
       tekrar eden karo görünmesin diye ikinci, dört kat geniş ölçek
       ve büyük lekeler devreye girer; tepeler kaya damarı ve çalı
       lekesi taşır. */
    this.malzeme.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, ORTAM, this.uni);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vAraziXZ; varying vec3 vAN; varying float vAY;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAraziXZ = position.xz; vAN = normal; vAY = position.y;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', /* glsl */`#include <common>
          precision highp sampler2DArray; uniform sampler2DArray uZr, uZk; uniform sampler2D uIz;
          varying vec2 vAraziXZ; varying vec3 vAN; varying float vAY; vec2 zEg, zEgK = vec2(0.); float zOrt, zSu, zNem; vec3 zT, zB;
          /* hazır gürültü dokusu: her çağrı on altı çarpım yerine tek okuma */
          ${ISLAK_GLSL}
          float zn(vec2 p){ return textureLod(uGur, p * (1. / 64.), 0.).r; }`)
        .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GOK_YANSIMA)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + cukurKesimi())
        .replace('#include <map_fragment>', /* glsl */`
          vec2 zp = vAraziXZ; float zu = length(vViewPosition);
          float l1 = zn(zp * .031), l2 = zn(zp * .11 + 9.), l3 = zn(zp * .47 + 31.);
          float leke = l1 * .5 + l2 * .33 + l3 * .17, dik = (1. - normalize(vAN).y) * step(vColor.b, 1.5);   /* b = 2: elle yığılmış toprak, dik de olsa ot tutar */
          /* ağırlıklar: toprak, kuru ot, yeşil ot, kaya, çakıl */
          /* aşınma: yol kenarı, kapı önü, bina dibi basıla basıla çıplak kalır */
          float iz = textureLod(uIz, (zp - vec2(${DUNYA.xMin.toFixed(1)}, ${DUNYA.zMin.toFixed(1)})) / vec2(${(DUNYA.xMax - DUNYA.xMin).toFixed(1)}, ${(DUNYA.zMax - DUNYA.zMin).toFixed(1)}), 0.).r; iz = smoothstep(.16, .74, iz + (l3 - .5) * .42 * step(.02, iz));
          /* geçişler geniştir: keskin sınır zemini kamuflaj kumaşına çeviriyordu */
          float gYes = smoothstep(.26, .92, vColor.g * .86 + (leke - .5) * .72) * (1. - iz * .92);
          float gCip = max(smoothstep(.50, .82, leke + (l3 - .5) * .16 - vColor.g * .22) * .62, iz);
          float gKaya = smoothstep(.15, .27, dik + (l2 - .5) * .15 + (l3 - .5) * .10) * step(.02, dik);
          float gCak = smoothstep(.66, .74, l2 * .6 + l3 * .4 + (1. - vColor.g) * .06) * (1. - gYes * .6);
          float w[5]; w[0] = gCip; w[1] = (1. - gCip) * (1. - gYes); w[2] = (1. - gCip * .55) * gYes; w[4] = gCak * .55; w[3] = gKaya * 1.6;
          /* çöl: ot çekilir, kum ve çakıl kalır */ float kum = smoothstep(-942., -1008., zp.x + (l2 - .5) * 40.) * (1. - smoothstep(.10, .5, vColor.g)) * (1. - smoothstep(-14., 46., zp.y + (l2 - .5) * 34.)); w[0] = mix(w[0], .95, kum); w[1] *= 1. - kum; w[2] *= 1. - kum; w[4] = mix(w[4], smoothstep(.62, .72, l2 * .6 + l3 * .4) * .75, kum);
          for (int i = 0; i < 3; i++) w[i] *= 1. - gKaya * .8;
          int b1 = 0, b2 = 1; float w1 = -1., w2 = -1., w3 = -1.;
          for (int i = 0; i < 5; i++) { if (w[i] > w1) { w3 = w2; w2 = w1; b2 = b1; w1 = w[i]; b1 = i; } else if (w[i] > w2) { w3 = w2; w2 = w[i]; b2 = i; } else if (w[i] > w3) w3 = w[i]; }
          /* kaya yandan giydirilir: dik yamaçta doku aşağı doğru uzamaz */
          vec3 yN = normalize(vAN), yA = abs(yN); bool yan = yA.y < .86 + (l3 - .5) * .10, xe = yA.x + (l2 - .5) * .18 > yA.z;
          vec2 uvK = yan ? (xe ? vec2(zp.y, vAY) : vec2(zp.x, vAY)) : zp, uv0 = zp * .42, uk = uvK * .23;
          vec2 d0x = dFdx(uv0), d0y = dFdy(uv0); vec3 yer3 = vec3(zp.x, vAY, zp.y), d3x = dFdx(yer3), d3y = dFdy(yer3); vec2 dkx = (yan ? (xe ? d3x.zy : d3x.xy) : d3x.xz) * .23, dky = (yan ? (xe ? d3y.zy : d3y.xy) : d3y.xz) * .23;
          bool k1 = b1 == 3, k2 = b2 == 3; vec2 uv1 = k1 ? uk : uv0, dx = k1 ? dkx : d0x, dy = k1 ? dky : d0y, uvb = k2 ? uk : uv0, bx = k2 ? dkx : d0x, by = k2 ? dky : d0y;
          zT = (k1 && yan && xe) ? vec3(0., 0., 1.) : vec3(1., 0., 0.); zB = (k1 && yan) ? vec3(0., 1., 0.) : vec3(0., 0., 1.);
          vec4 c1 = textureGrad(uZr, vec3(uv1, float(b1)), dx, dy), c2 = c1; float kr = 0.;
          if (w2 > .02) { c2 = textureGrad(uZr, vec3(uvb, float(b2)), bx, by);
            float a1 = c1.a * .55 + w1, a2 = c2.a * .55 + w2, en = max(a1, a2) - mix(.30, .85, smoothstep(6., 60., zu)); a1 = max(a1 - en, 0.); a2 = max(a2 - en, 0.); kr = a2 / (a1 + a2);
            /* ikinci katman üçüncüyle yer değiştirirken payı sıfıra iner: leke kenarı bıçak gibi kesilmez */ kr *= smoothstep(0., .24, w2 - max(w3, 0.)); }
          vec3 zr = mix(c1.rgb * c1.rgb, c2.rgb * c2.rgb, kr);
          /* geniş ölçek: karo izini kırar, uzakta deseni taşır */
          float uz = smoothstep(7., 46., zu);
          vec2 uv2 = mat2(.8, .6, -.6, .8) * (k1 ? uvK * .8 : zp) * .067, ex = mat2(.8, .6, -.6, .8) * (k1 ? dkx * 3.48 : d3x.xz) * .067, ey = mat2(.8, .6, -.6, .8) * (k1 ? dky * 3.48 : d3y.xz) * .067; vec4 g0 = textureGrad(uZr, vec3(uv2, float(b1)), ex, ey); vec3 g1 = g0.rgb * g0.rgb; float kYk = k1 ? 1. - kr : 0.;
          /* uzak desen de iki katmandan karışır; yalnız baskın katmandan alınca lekeler keskin kenarlı duruyordu */
          if (kr > .01 && uz > .01) { vec3 g2 = textureGrad(uZr, vec3(uv2, float(b2)), ex, ey).rgb; g1 = mix(g1, g2 * g2, kr); }
          zr = mix(zr, mix(zr, g1, mix(.20, .5, kYk)) * 1.06, uz); zr *= mix(1., .44 + g0.a * 1.05, kYk);       /* kayanın büyük kırıkları her uzaklıkta gölgelenir */
          zr *= mix(.80 + leke * .42, .90 + leke * .22, smoothstep(20., 120., zu));
          /* uzak yamaç: çalı lekesi ve akıntı izi */
          float ys = smoothstep(70., 170., zu);
          if (ys > 0.) { float cl = smoothstep(.60, .70, zn(zp * .34 + 5.) * .62 + zn(zp * .92) * .38) * (1. - gKaya);
            float dam = zn(vec2(zp.x * .05 + zp.y * .012, zp.y * .05 - zp.x * .012) + l1 * 2.);
            zr = mix(zr, vec3(.070, .080, .040), cl * ys * .50); zr *= 1. - ys * (dam - .5) * .45; }
          zEg = vec2(0.); zOrt = 1.; zSu = 0.; zNem = 0.;
          /* PROSEDÜREL GÜRÜLTÜ: tanenin boyu ekrandaki piksele göre seçilir. Yakında çakıl ve kök, ortada
             tutam ve kesek, uzakta çalılık ve aşınma lekesi; hiçbir uzaklıkta yüzey sürülmüş boyaya dönmez. */
          { float ay = sqrt(max(length(d3x.xz) * length(d3y.xz), 1e-7)), lg = log2(ay * 7.) , l0 = floor(lg), lf = lg - l0; mat2 dn = mat2(.8, .6, -.6, .8); vec2 q = dn * (yan ? uvK : zp) * exp2(-l0);
            float a0 = zn(q), a1 = zn(q * .5 + 13.7), a2 = zn(q * .25 + 5.1), a3 = zn(q * .125 + 29.), tane = mix(a0 * .5 + a1 * .32 + a2 * .18, a1 * .5 + a2 * .32 + a3 * .18, lf) - .5;
            float dar = min(length(d3x.xz), length(d3y.xz)) / max(max(length(d3x.xz), length(d3y.xz)), 1e-5), guc = smoothstep(2.5, 12., zu) * (1. - kYk * .55) * mix(.34, 1., smoothstep(.08, .45, dar)), ot = 1. - max(w[0], w[4]), ad = zn(zp * .93 + 21.) * .5 + zn(zp * 2.7) * .3 + zn(zp * .27) * .2;
            /* tutam: otun koyu dibi, açık ucu; toprakta çakıl ve çatlak */
            float tt = smoothstep(.04, .17, tane) - smoothstep(-.04, -.18, tane); zr *= 1. + tt * guc * mix(.26, .36, gYes) * (1. - kum * (1. - kYk) * .82);
            zr = mix(zr, zr * mix(vec3(1.22, 1.08, .74), vec3(.66, .80, .52), smoothstep(.38, .62, ad)), .52 * ot * (1. - kYk));
            /* çıplak yer: otun arasında kil lekesi */ float cp = smoothstep(.60, .70, zn(zp * .19 + 60.) * .55 + ad * .45) * (1. - gKaya) * (1. - iz); zr = mix(zr, vec3(.128, .098, .066) * (.85 + a1 * .4), cp * .62);
            if (zu < 130.) { /* gürültünün eğimi kabartma olur */ float e = .7, hx = zn(q * .5 + 13.7 + vec2(e, 0.)) - a1, hy = zn(q * .5 + 13.7 + vec2(0., e)) - a1; zEg -= (vec2(hx, hy) * dn) * (yan ? .35 : .85) * (1. - kum * (1. - kYk) * .80) * smoothstep(3., 11., zu) * smoothstep(130., 70., zu); zOrt *= 1. - max(0., -tane) * .7 * guc * (1. - kum * .8); } }
          if (kum > .01) { float ku = 1. - kYk, lg = dot(zr, vec3(.3, .55, .15)); vec3 kr0 = mix(vec3(.310, .222, .128), vec3(.395, .292, .176), l1 * .6 + l3 * .4) * (.55 + lg * 3.4), ky = mix(vec3(.225, .140, .082), vec3(.330, .222, .138), fract(vAY * .17 + l2 * .5)) * (.45 + lg * 3.2); zr = mix(zr, mix(kr0, ky, max(kYk, gKaya * .8)), kum); /* basılmış yol: sıkışmış, koyu, tekerlek izli */ zr *= mix(vec3(1.), mix(vec3(.80, .74, .66), vec3(.62, .55, .47), smoothstep(.42, .60, zn(vec2(dot(zp, vec2(.7, .71)), dot(zp, vec2(-.71, .7))) * vec2(.35, 2.2)) * .5 + l3 * .5)), iz * kum);
            /* rüzgâr izi: kumun üstünde sıra sıra dalga */ if (zu < 60. && ku > .2) { vec2 rd = vec2(.83, .56); float fz = dot(zp, rd) * 5.2 + zn(zp * .55) * 7. + zn(zp * 2.1) * 1.6, si = sin(fz), kk = kum * ku * smoothstep(60., 18., zu) * smoothstep(.34, .56, l2 * .7 + l1 * .3) * (1. - iz); zEgK = rd * cos(fz) * .09 * kk; zr *= 1. + si * .09 * kk; } }
          diffuseColor.rgb = zr * vec3(1.42, 1.36, 1.24); zEg += zEgK;
          { /* yapının, aracın, çadırın dibi: göğü kapanan yer kararır */ float tm = temas(zp); diffuseColor.rgb *= mix(vec3(1.), vec3(.30, .28, .27), tm); zOrt *= 1. - tm * .55; }
          if (uIslak > .01) { zNem = uIslak * (1. - kYk * .4); diffuseColor.rgb *= 1. - zNem * .36; if (uBirik > .01 && dik < .012 && zu < 110.) { zSu = birikinti(zp) * smoothstep(.012, .004, dik) * smoothstep(110., 70., zu) * (1. - gYes * .75) * step(.4, acikHava(vec3(zp.x, vAY, zp.y))); /* sığ, bulanık su: dibi seçilir, tepeden bakınca da kapkara durmaz */ float zS2 = zSu * zSu * (3. - 2. * zSu); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .42 + vec3(.058, .046, .031), zS2); } }
          if (kYk > .02 && zu < 420.) { vec4 n3 = textureGrad(uZk, vec3(uv2, 3.), ex, ey); vec2 e3 = n3.xy * 2. - 1.; zEg += mat2(.8, -.6, .6, .8) * e3 * 1.35 * kYk; zOrt *= mix(1., n3.z, kYk * .8); }
          if (zu < ${SADE ? '16.' : '48.'}) { float ya = clamp((${SADE ? '16.' : '48.'} - zu) * ${SADE ? '.12' : '.06'}, 0., 1.);
            vec4 n1 = textureGrad(uZk, vec3(uv1, float(b1)), dx, dy); if (${SADE ? 'false' : 'kr > .02'}) n1 = mix(n1, textureGrad(uZk, vec3(uvb, float(b2)), bx, by), kr);
            zEg += (n1.xy * 2. - 1.) * ya; zOrt *= mix(1., n1.z, ya); }
          if (zSu > .01) { zEg = mix(zEg, suDalga(zp, uYagisG), zSu); zOrt = mix(zOrt, 1., zSu); }`)
        .replace('#include <color_fragment>', '')
        .replace('#include <normal_fragment_maps>', /* glsl */`
          { vec3 nx = (viewMatrix * vec4(zT, 0.)).xyz, nz = (viewMatrix * vec4(zB, 0.)).xyz;
            normal = normalize(normal + (nx * zEg.x + nz * zEg.y) * 1.05); }`)
        .replace('#include <opaque_fragment>', /* glsl */`if (zSu + zNem > .02) { vec3 v = normalize(vViewPosition); float f = .02 + .98 * pow(1. - clamp(dot(normal, v), 0., 1.), 5.); outgoingLight = mix(outgoingLight, zSu > .01 ? yansit(reflect(-v, normal), .02, vec3(vAraziXZ.x, vAY, vAraziXZ.y), zEg) : gokYansi(reflect(-v, normal), .55), clamp(mix(f * zNem * .20, f * .94 + .11, zSu * zSu), 0., 1.)); }
          #include <opaque_fragment>`)
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= zOrt; reflectedLight.directDiffuse *= mix(1., zOrt, .45);');
    };
    this.nesne = new THREE.Group();
    this.parcalar = [[-310, 310, 'orta'], [310, 558, 'guney'], [-620, -310, 'yayla1'], [-930, -620, 'yayla2'], [-1240, -930, 'kuzey1'], [-1550, -1240, 'kuzey2'],
      ...[[-930, 'bati'], [-1550, 'col']].flatMap(([x, a]) => [[0, 558, a + '0', x], [-310, 0, a + '1', x], [-620, -310, a + '2', x], [-930, -620, a + '3', x], [-1240, -930, a + '4', x], [-1550, -1240, a + '5', x]])].map(([z0, z1, ad, x0 = -310]) => {
      const m = new THREE.Mesh(parca(z0, z1, x0), this.malzeme); m.name = 'arazi-' + ad; m.userData.kapsam = [x0, x0 + 620, z0, z1]; m.userData.yuzey = 'toprak'; m.receiveShadow = true;
      m.matrixAutoUpdate = false; m.updateMatrix(); this._normalle(m); this.nesne.add(m);
      /* ışın sorusu ortak: grup bir kez cevaplar */
      m.raycast = () => {}; return m;
    });
    /* Işın testi 80 bin üçgeni denemez: yükseklik alanı üzerinde
       yürür, zemine girince ikiye bölerek noktayı bulur. Çukurları
       da kendiliğinden bilir (aynı yükseklik fonksiyonu). */
    const arazi = this;
    this.nesne.raycast = function (isin, sonuc) {
      const o = isin.ray.origin, y = isin.ray.direction;
      const alti = (t) => o.y + y.y * t - arazi.yukseklik(o.x + y.x * t, o.z + y.z * t);
      if (alti(0) < 0) return;
      let once = 0, t = 0;
      while (t < isin.far) {
        const h = alti(t);
        if (h < 0) {
          let a = once, b = t;
          for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (alti(m) < 0) b = m; else a = m; }
          const point = isin.ray.at(b, new THREE.Vector3());
          sonuc.push({ distance: b, point, object: this, face: { normal: arazi.normal(point.x, point.z) } });
          return;
        }
        const px = o.x + y.x * t, pz = o.z + y.z * t; if (px < DUNYA.xMin || px > DUNYA.xMax || pz < DUNYA.zMin || pz > DUNYA.zMax) return;
        if (h > 60 && y.y >= 0) return;
        once = t;
        t += Math.min(12, Math.max(0.6, h * 0.5));
      }
    };
    this.nesne.name = 'arazi';
    this.nesne.userData.yuzey = 'toprak';
    this.nesne.matrixAutoUpdate = false;
    this.nesne.updateMatrix();
  }

  /** Çizilen arazinin kotu, küçük bir doku olarak: duvar dibi, duman, ıslaklık yeri buradan bilir. */
  kotDokusu() {
    const g = this.boyut / ARAZI_BOLME, x0 = DUNYA.xMin, n = Math.round((DUNYA.xMax - x0) / g) + 1, z0 = DUNYA.zMin, m = Math.round((558 - z0) / g) + 1, v = new Uint16Array(n * m).fill(THREE.DataUtils.toHalfFloat(40)); for (const p of this.parcalar) { const A = p.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const a = Math.round((A.getX(i) - x0) / g), b = Math.round((A.getZ(i) - z0) / g); if (b >= 0 && b < m) v[b * n + a] = THREE.DataUtils.toHalfFloat(A.getY(i)); } }
    const F = this._kaba = new Float32Array(n * m); for (let i = 0; i < v.length; i++) F[i] = THREE.DataUtils.fromHalfFloat(v[i]); this._kabaN = n; this._kabaM = m; this._kabaG = g; this._kabaZ = z0;
    const d = new THREE.DataTexture(v, n, m, THREE.RedFormat, THREE.HalfFloatType); d.minFilter = d.magFilter = THREE.LinearFilter; d.needsUpdate = true; ORTAM.uKotT.value = d; ORTAM.uKotK.value.set(x0 - g / 2, z0 - g / 2, 1 / (n * g), 1 / (m * g)); return d;
  }

  /** Ağ kotu, hazır diziden: görüş denetimi gibi sık sorulan işler için. */
  kabaKot(x, z) { const g = this._kabaG; if (!g) return this.yukseklikHam(x, z); const i = Math.min(this._kabaN - 1, Math.max(0, Math.round((x - DUNYA.xMin) / g))), k = Math.min(this._kabaM - 1, Math.max(0, Math.round((z - this._kabaZ) / g))); return this._kaba[k * this._kabaN + i]; }
  /** Arada dağ yoksa doğru. a: göz, (x,y,z): bakılan nokta. */
  gorur(a, x, y, z) { const dx = x - a.x, dy = y - a.y, dz = z - a.z, u = Math.hypot(dx, dz), n = Math.max(2, Math.ceil(u / 9)); for (let i = 1; i < n; i++) { const t = i / n; if (this.kabaKot(a.x + dx * t, a.z + dz * t) > a.y + dy * t + 0.6) return false; } return true; }

  /** Zemin dokuları ekran kartında üretilir; motor hazır olunca çağrılır. */
  dokulariKur(render) {
    const d = zeminDokulari(render);
    this.uni.uZr.value = d.renk; this.uni.uZk.value = d.kabar;
  }

  /** Dünyanın dışına çıkmayı engelleyen yarıçap. */
  get sinirYaricap() { return this.boyut * 0.44; }

  /** Verilen noktanın oynanabilir alanda olup olmadığı. */
  icerideMi(x, z) {
    return x < this.sinirYaricap && x > DUNYA.xMin + 40 && z > DUNYA.zMin + 38 && z < DUNYA.zMax - 38;
  }

  yikim() {
    for (const m of this.parcalar) m.geometry.dispose();
    this.malzeme.dispose();
  }
}

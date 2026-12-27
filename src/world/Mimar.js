/* ============================================================
   Mimar.js — YAPI KİTİ

   Köy evi, karakol, kışla, dükkân, apartman... hepsi buradaki
   parçalarla kurulur. Amaç iki şey: hiçbir yapıda havada duran,
   birbirine giren, yarım kalan parça olmasın; ve gördüğün her
   kapı açılsın, her merdiven çıkılsın.

   Kurallar
   --------
   · Yerel y = 0 ZEMİN KAT DÖŞEMESİDİR. Temel araziye kadar iner,
     kapı önündeki basamak sayısı araziye göre hesaplanır.
   · Duvar açıklıklarıyla birlikte tarif edilir; kapı, pencere,
     çarpışma aynı tariften çıkar, birbirinden ayrışamaz.
   · Dış kabuk (d) ile iç donanım (i) ayrı ağlardır: içerisi
     uzaktan çizilmez.

   Duvar ekseni: X duvar boyunca, +Z DIŞARI. Dört cephe:
     ön yon=0 · sağ yon=π/2 · arka yon=π · sol yon=-π/2
   ============================================================ */

import { STATIK } from './Araclar.js';
import * as THREE from 'three';
import { Kurucu, yerlestir } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri, tabelaUV } from './YapiMalzeme.js';
import { Kapi } from './Kapilar.js';

const PI = Math.PI;
export const YON = { on: 0, sag: PI / 2, arka: PI, sol: -PI / 2 };

/** Yapı içi gizleme listesi: dünya her çeyrek saniyede bir bakar. */
export const icMekanlar = { liste: [], sifirla() { this.liste = []; yapiKaydi.length = 0; STATIK.liste.length = 0; } };
/** Kurulan binaların künyesi (denetim ve minimap için). */
export const yapiKaydi = [];

const _M = new THREE.Matrix4(), _v = new THREE.Vector3();

/** Döndürülmüş engel kutusu (dünya matrisinden). */
export function engelKutusu(M, x, y, z, g, h, d, ek = null) {
  const v = _v.set(x, y, z).applyMatrix4(M), e = M.elements, aci = Math.atan2(e[8], e[10]);
  const c = Math.abs(Math.cos(aci)), s = Math.abs(Math.sin(aci)), ex = (g * c + d * s) / 2, ez = (g * s + d * c) / 2;
  const k = { min: new THREE.Vector3(v.x - ex, v.y - h / 2, v.z - ez), max: new THREE.Vector3(v.x + ex, v.y + h / 2, v.z + ez) };
  if (Math.abs(Math.sin(2 * aci)) > 2e-3) Object.assign(k, { aciY: aci, mx: v.x, mz: v.z, yx: g / 2, yz: d / 2 });
  return ek ? Object.assign(k, ek) : k;
}

/** Ortak iç zemin sorgusu. */
export function zeminBul(liste, x, y, z) {
  let en = null;
  for (const o of liste) {
    const dx = x - o.x, dz = z - o.z;
    if (dx * dx + dz * dz > o.r2 || y > o.tavan) continue;
    const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
    if (Math.abs(lx) >= o.yarimG || Math.abs(lz) >= o.yarimD) continue;
    if (en === null || o.y > en) en = o.y;
  }
  return en;
}
export function zeminKaydi(x, z, aci, yarimG, yarimD, y, tavan, ek) {
  return { x, z, aci, yarimG, yarimD, y, tavan, c: Math.cos(aci), s: Math.sin(aci), r2: (yarimG + 0.1) ** 2 + (yarimD + 0.1) ** 2, ...ek };
}

export class Yapi {
  /**
   * @param {object} sahip {arazi, nesne, carpisanlar, icZeminler, etkilesimler, isiklar?}
   * @param {object} t {x, z, aci, g, d, yuksel: arazinin üstünde ek pay, y: sabit kot}
   */
  constructor(sahip, { x, z, aci = 0, g, d, yuksel = 0.16, y = null, ad = 'yapi', gorus = 60, cukur = 3 }) {
    Object.assign(this, { sahip, x, z, aci, g, dr: d, ad });
    const A = sahip.arazi, c = Math.cos(aci), s = Math.sin(aci);
    const tara = (pay) => {
      let a = Infinity, b = -Infinity; const nx = Math.ceil((g + pay) / 1.6), nz = Math.ceil((d + pay) / 1.6);
      for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
        const lx = (i / nx - 0.5) * (g + pay), lz = (k / nz - 0.5) * (d + pay), h = A.yukseklik(x + lx * c + lz * s, z - lx * s + lz * c);
        if (h < a) a = h; if (h > b) b = h;
      }
      return [a, b];
    };
    const [, ust] = tara(0.6), [alt] = tara(cukur);
    this.y0 = y ?? ust + yuksel;
    this.dip = Math.min(alt - this.y0 - 0.8, -0.5);
    this.grup = new THREE.Group(); this.grup.name = ad;
    this.grup.position.set(x, this.y0, z); this.grup.rotation.y = aci;
    this.grup.updateMatrixWorld(true);
    this.d = new Kurucu(KATMAN); this.i = new Kurucu(KATMAN);
    this.gorus = gorus;
    this.kapilar = []; this.merdivenler = [];
  }

  /* ---------------- yer / engel ---------------- */
  dunya(x, y, z, K = null) { const v = new THREE.Vector3(x, y, z); if (K) v.applyMatrix4(K.m); return this.grup.localToWorld(v); }
  /** Arazinin yerel kotu. */
  arazi(x, z) { const v = this.dunya(x, 0, z); return this.sahip.arazi.yukseklik(v.x, v.z) - this.y0; }
  /** Engel kutusu; merkez (x,y,z). K verilirse onun dönüşümünde. */
  carp(x, y, z, g, h, d, ek = null, K = null) {
    const M = K ? _M.multiplyMatrices(this.grup.matrixWorld, K.m) : this.grup.matrixWorld;
    const k = engelKutusu(M, x, y, z, g, h, d, ek);
    this.sahip.carpisanlar.push(k);
    return k;
  }
  zemin(x, z, g, d, y, tavan, ek = null) {
    const v = this.dunya(x, y, z);
    this.sahip.icZeminler.push(zeminKaydi(v.x, v.z, this.aci, g / 2, d / 2, v.y, this.y0 + tavan, ek));
  }
  etkilesim(tur, x, y, z, yaricap, metin, ek = null) {
    const e = { tur, konum: this.dunya(x, y, z), yaricap, metin, ...ek };
    this.sahip.etkilesimler.push(e);
    return e;
  }
  isik(x, y, z, { guc = 6, menzil = 11, renk = 0xffd9a8, dis = false } = {}) {
    const l = new THREE.PointLight(renk, guc, menzil, 2);
    l.position.copy(this.dunya(x, y, z)); l.userData.dis = dis;
    this.sahip.nesne.add(l);
    this.sahip.isikListesi?.push(l);
    return l;
  }

  /* ---------------- temel, döşeme ---------------- */
  /** Temel gövdesi + zemin kat döşemesi. */
  temel({ tur = 'tas', renk = 0x8b8375, zemin = 'ahsap', zeminRenk = 0x9a7a55, tasma = 0.1, tavan = 3, ic = true } = {}) {
    const { g, dr: d, dip } = this;
    this.d.kutu(g + tasma * 2, -dip - 0.06, d + tasma * 2, 0, (dip - 0.06) / 2, 0, tur, renk, { atla: 'alt', dip: 0.7 });
    this.d.kutu(g, 0.06, d, 0, -0.03, 0, zemin, zeminRenk, { atla: 'alt' });
    this.carp(0, (dip - 0.05) / 2, 0, g + tasma * 2, -dip - 0.05, d + tasma * 2, { temel: true });
    if (ic) this.zemin(0, 0, g, d, 0, tavan);
  }

  /** Kat döşemesi; delik: {x,z,g,d} merdiven boşluğu. Üstü yürünür, altı tavandır. */
  doseme(y, { g = this.g, d = this.dr, x = 0, z = 0, kal = 0.24, delik = null, zemin = 'ahsap', renk = 0x9a7a55, tavanRenk = 0xd9d2c2, kenar = 0xb9b0a0 } = {}) {
    const P = [];
    if (!delik) P.push([x, z, g, d]);
    else {
      const x0 = x - g / 2, x1 = x + g / 2, z0 = z - d / 2, z1 = z + d / 2, a = delik.x - delik.g / 2, b = delik.x + delik.g / 2, e = delik.z - delik.d / 2, f = delik.z + delik.d / 2;
      const ek = (p, q, r, s) => { if (q - p > 0.03 && s - r > 0.03) P.push([(p + q) / 2, (r + s) / 2, q - p, s - r]); };
      ek(x0, a, z0, z1); ek(b, x1, z0, z1); ek(a, b, z0, e); ek(a, b, f, z1);
    }
    for (const [px, pz, pg, pd] of P) {
      this.d.kutu(pg, kal, pd, px, y - kal / 2, pz, 'siva', kenar, { yuz: { alt: tavanRenk, ust: renk }, kat: { ust: zemin, alt: 'boya' } });
      this.carp(px, y - kal / 2, pz, pg, kal, pd, { tavan: true });
    }
  }

  /** Kapı önü basamakları: araziye kadar iner, çıkılır. */
  basamak(x, z, yon, g, { tur = 'beton', renk = 0x9c958a, derin = 0.32, sahanlik = 0.9 } = {}) {
    const K = this.d, on = (u) => [x + Math.sin(yon) * u, z + Math.cos(yon) * u];
    let u = 0, y = -0.02;
    for (let i = 0; i < 14; i++) {
      const dr = i === 0 ? sahanlik : derin, [px, pz] = on(u + dr / 2), [ex, ez] = on(u + dr);
      const ar = Math.min(this.arazi(px, pz), this.arazi(ex, ez));
      if (i > 0 && y < this.arazi(ex, ez) + 0.03) break;
      const alt = ar - 0.4, h = y - alt;
      K.it(px, 0, pz, yon);
      K.kutu(g, h, dr + 0.02, 0, alt + h / 2, 0, tur, renk, { atla: 'alt', dip: 0.72 });
      K.kutu(g + 0.04, 0.045, 0.05, 0, y - 0.02, dr / 2, tur, renk);
      K.cek();
      const v = this.dunya(px, y, pz);
      this.sahip.icZeminler.push(zeminKaydi(v.x, v.z, this.aci + yon, g / 2, dr / 2 + 0.02, v.y, v.y + 1.2, { basamak: true }));
      u += dr; y -= 0.17;
    }
    return u;
  }

  /* ---------------- duvar ---------------- */
  /**
   * Açıklıklı duvar. ac: [{tur:'kapi'|'pencere'|'vitrin'|'bos', m: merkez, g, alt, ust, ...}]
   */
  duvar({ x, z, yon = 0, uzun, h, y = 0, k = 0.28, ac = [], dis = 0xd8c9aa, ic = 0xe4dccb, tur = 'siva', icTur = 'boya', eng = true, etek = null, dip = 0.86, K = this.d }) {
    const L = [...ac].sort((a, b) => a.m - b.m), P = [];
    let im = -uzun / 2;
    for (const a of L) {
      a.alt ??= a.tur === 'kapi' || a.tur === 'bos' ? 0 : 0.95; a.ust ??= a.tur === 'kapi' || a.tur === 'bos' ? 2.15 : 2.15;
      const s = a.m - a.g / 2;
      if (s - im > 0.015) P.push([im, s, 0, h]);
      if (a.alt > 0.01) P.push([s, s + a.g, 0, a.alt]);
      if (h - a.ust > 0.01) P.push([s, s + a.g, a.ust, h]);
      im = a.m + a.g / 2;
    }
    if (uzun / 2 - im > 0.015) P.push([im, uzun / 2, 0, h]);
    K.it(x, y, z, yon);
    for (const [a, b, p, q] of P) {
      K.kutu(b - a, q - p, k, (a + b) / 2, (p + q) / 2, 0, tur, dis, { yuz: { arka: ic }, kat: { arka: icTur }, dip: p === 0 ? dip : 1, atla: p === 0 ? 'alt' : '' });
      if (etek && p === 0) K.kutu(b - a, Math.min(etek.h, q), 0.035, (a + b) / 2, Math.min(etek.h, q) / 2, k / 2 + 0.012, etek.tur ?? 'tas', etek.renk ?? 0x8b8375, { dip: 0.8, atla: 'alt,arka' });
      if (p === 0) K.kutu(b - a, 0.09, 0.018, (a + b) / 2, 0.045, -k / 2 - 0.007, 'cila', 0x86673f, { atla: 'alt,on' });
      if (eng && p < 1.9) this.carp((a + b) / 2, (p + q) / 2, 0, b - a, q - p, k, null, K);
    }
    for (const a of L) {
      if (a.tur === 'pencere') this._pencere(K, a, k, eng);
      else if (a.tur === 'vitrin') this._vitrin(K, a, k, eng);
      else if (a.tur === 'kapi') this._kapi(K, a, k);
      else if (a.kasa) this._kasa(K, a.m, a.g, a.ust, k, a.kasa);
    }
    K.cek();
  }

  /** Dört cepheli kat. c: {on:[],arka:[],sag:[],sol:[]} açıklıkları */
  kat(y, h, c = {}, o = {}) {
    const k = o.k ?? 0.28, G = o.g ?? this.g, D = o.d ?? this.dr, X = o.x ?? 0, Z = o.z ?? 0;
    this.duvar({ ...o, x: X, z: Z + D / 2 - k / 2, yon: YON.on, uzun: G, h, y, k, ac: c.on });
    this.duvar({ ...o, x: X, z: Z - D / 2 + k / 2, yon: YON.arka, uzun: G, h, y, k, ac: c.arka });
    this.duvar({ ...o, x: X + G / 2 - k / 2, z: Z, yon: YON.sag, uzun: D - 2 * k, h, y, k, ac: c.sag });
    this.duvar({ ...o, x: X - G / 2 + k / 2, z: Z, yon: YON.sol, uzun: D - 2 * k, h, y, k, ac: c.sol });
  }

  _kasa(K, m, g, h, k, renk) {
    const t = 0.07;
    for (const s of [-1, 1]) K.kutu(t, h, k + 0.05, m + s * (g / 2 - t / 2 + 0.002), h / 2, 0, 'cila', renk);
    K.kutu(g + 0.02, t, k + 0.05, m, h - t / 2 + 0.002, 0, 'cila', renk);
    for (const z of [k / 2 + 0.014, -k / 2 - 0.014]) {
      for (const s of [-1, 1]) K.kutu(0.09, h + 0.09, 0.022, m + s * (g / 2 + 0.043), (h + 0.09) / 2, z, 'cila', renk);
      K.kutu(g + 0.18, 0.09, 0.022, m, h + 0.045, z, 'cila', renk);
    }
  }

  _kapi(K, a, k) {
    const t = 0.07, tepe = a.tepe ?? 0;            // üst cam (vasistas) yüksekliği
    const kr = a.kasaRenk ?? a.renk ?? 0x6b4a2c, h = a.ust - tepe;
    this._kasa(K, a.m, a.g, a.ust, k, kr);
    if (tepe) {
      K.kutu(a.g - 2 * t, 0.06, 0.09, a.m, h, 0, 'cila', kr);
      K.yaprak(a.g - 2 * t, tepe - t - 0.03, a.m, h + (tepe - t) / 2 + 0.015, 0, 'cam', 0xcdb98f, { alfa: 0.4 });
      K.kutu(0.03, tepe - t, 0.05, a.m, h + (tepe - t) / 2, 0, 'cila', kr);
    }
    /* eşik */
    K.kutu(a.g - 0.02, 0.03, k + 0.1, a.m, 0.0, 0, 'mermer', 0xa9a394);
    const M = K.m, v = new THREE.Vector3(a.m, 0, a.z ?? 0).applyMatrix4(M), e = M.elements;
    const kp = new Kapi(this.grup, {
      x: v.x, y: v.y, z: v.z, yon: Math.atan2(e[8], e[10]), g: a.g - 2 * t, h: h - t, tur: a.kanat ?? 'ahsap', renk: a.renk ?? 0x6b4a2c,
      cift: a.cift ?? a.g > 1.5, acik: !!a.acik, surgu: !!a.surgu, otomatik: !!a.otomatik, ad: a.ad ?? 'KAPI', sinir: a.sinir ?? 1.72
    });
    this.kapilar.push(kp); a.kapi = kp;
    if (a.ic || a.kanat === 'oda') icMekanlar.liste.push({ ic: kp.kok, konum: kp.konum, r: this.gorus });
    if (a.sacak) this.kapiSacagi(K, a.m, a.ust + 0.3, k / 2, a.g + 0.7, a.sacak);
    if (a.lamba) this.duvarLambasi(K, a.m + (a.lambaX ?? a.g / 2 + 0.32), 1.95, k / 2);
  }

  /** Kapı üstü küçük saçak: 'beton' | 'kiremit' | 'sac' */
  kapiSacagi(K, x, y, z, g, tur) {
    if (tur === 'beton') { K.kutu(g, 0.1, 0.95, x, y, z + 0.475, 'beton', 0xb5aea0); K.kutu(g + 0.04, 0.05, 0.99, x, y + 0.07, z + 0.48, 'beton', 0x9f988b); return; }
    const mal = tur === 'sac' ? 'boyaSac' : 'kiremit', rk = tur === 'sac' ? 0x6e7a72 : 0xb0573a;
    K.kutu(g, 0.05, 1.02, x, y + 0.06, z + 0.46, mal, rk, { rx: 0.32 });
    K.kutu(g, 0.03, 1.0, x, y + 0.02, z + 0.46, 'tahta', 0x7a5a38, { rx: 0.32 });
    for (const s of [-1, 1]) { K.cubuk([x + s * (g / 2 - 0.1), y - 0.62, z + 0.01], [x + s * (g / 2 - 0.1), y - 0.12, z + 0.82], 0.03, 'cila', 0x7a5836); K.kutu(0.06, 0.8, 0.05, x + s * (g / 2 - 0.1), y - 0.3, z + 0.025, 'cila', 0x7a5836); }
  }

  duvarLambasi(K, x, y, z, { acik = true } = {}) {
    K.kutu(0.09, 0.14, 0.03, x, y, z + 0.015, 'metal', 0x3a3a38);
    K.cubuk([x, y + 0.03, z + 0.02], [x, y + 0.09, z + 0.16], 0.012, 'metal', 0x3a3a38);
    K.torna([[0.02, 0.1], [0.09, 0.03], [0.095, 0]], x, y, z + 0.16, 'metal', 0x3a3a38, { s: 10 });
    if (acik) K.ekle(new THREE.SphereGeometry(0.045, 8, 6), 'isik', 0xffd49a, yerlestir(x, y, z + 0.16), 0.3);
  }

  _pencere(K, a, k, eng) {
    const { m, g, alt, ust } = a, h = ust - alt, y = alt + h / 2, t = 0.055, rk = a.cerceve ?? 0xe6e0d2, z = a.icerlek ?? 0.0;
    const dz = k / 2;
    /* dış söve ve denizlik */
    if (a.sove !== null) {
      const sr = a.sove ?? 0xefe6d2;
      for (const s of [-1, 1]) K.kutu(0.1, h + 0.1, 0.035, m + s * (g / 2 + 0.05), y, dz + 0.012, 'siva', sr);
      K.kutu(g + 0.3, 0.13, 0.06, m, ust + 0.065, dz + 0.022, 'siva', sr);
    }
    K.kutu(g + 0.24, 0.05, 0.16 + 0.04, m, alt - 0.022, dz + 0.05, 'mermer', 0xc9c2b2);
    K.kutu(g + 0.1, 0.035, 0.16, m, alt - 0.012, -dz - 0.04, 'mermer', 0xd9d3c6);
    /* kasa + kanatlar */
    for (const s of [-1, 1]) K.kutu(t, h, 0.09, m + s * (g - t) / 2, y, z, 'saten', rk);
    for (const yy of [alt + t / 2, ust - t / 2]) K.kutu(g - 2 * t, t, 0.09, m, yy, z, 'saten', rk);
    const n = a.kanatSay ?? (g > 1.7 ? 3 : g > 0.75 ? 2 : 1);
    for (let i = 1; i < n; i++) K.kutu(0.06, h - 2 * t, 0.07, m - g / 2 + (g * i) / n, y, z, 'saten', rk);
    if (a.kayit !== false && h > 0.9) K.kutu(g - 2 * t, 0.035, 0.05, m, alt + h * 0.68, z, 'saten', rk);
    if (n > 1) K.kutu(0.018, 0.09, 0.025, m - g / 2 + g / n + 0.045, alt + h * 0.4, z - 0.045, 'metal', 0xb0aa98);
    K.yaprak(g - 2 * t, h - 2 * t, m, y, z, 'cam', a.isikli ? 0xd8bd8a : 0x86a9b8, { alfa: a.alfa ?? 0.38 });
    /* kepenk: duvara açık yatar */
    if (a.kepenk) {
      const w = g / 2 - 0.02;
      for (const s of [-1, 1]) {
        const px = m + s * (g / 2 + 0.115 + w / 2), pz = dz + 0.045;
        K.kutu(w, h + 0.02, 0.028, px, y, pz, 'saten', a.kepenk, { dip: 0.85 });
        for (const [ww, hh, ax, ay] of [[0.055, h + 0.02, -w / 2 + 0.028, 0], [0.055, h + 0.02, w / 2 - 0.028, 0], [w, 0.055, 0, h / 2 - 0.02], [w, 0.055, 0, -h / 2 + 0.02], [w, 0.05, 0, 0]]) K.kutu(ww, hh, 0.018, px + ax, y + ay, pz + 0.02, 'saten', a.kepenk);
        const ls = Math.floor((h - 0.2) / 0.075);
        for (let i = 0; i < ls; i++) K.kutu(w - 0.11, 0.05, 0.012, px, alt + 0.1 + i * 0.075, pz + 0.02, 'saten', a.kepenk, { rx: -0.5 });
        K.kutu(0.02, 0.09, 0.03, m + s * (g / 2 + 0.1), y + h * 0.3, pz, 'metal', 0x35332f);
      }
    }
    if (a.parmaklik) {
      const c = a.parmaklik === true ? 0x2f302e : a.parmaklik, pz = dz + 0.09, ns = Math.max(3, Math.round(g / 0.14));
      for (let i = 0; i <= ns; i++) K.cubuk([m - g / 2 + (g * i) / ns, alt + 0.01, pz], [m - g / 2 + (g * i) / ns, ust - 0.01, pz], 0.008, 'metal', c, { s: 5 });
      for (const yy of [alt + 0.08, y, ust - 0.08]) K.kutu(g + 0.04, 0.022, 0.012, m, yy, pz, 'metal', c);
      for (const s of [-1, 1]) for (const yy of [alt + 0.08, ust - 0.08]) K.kutu(0.015, 0.02, 0.1, m + s * g / 2, yy, pz - 0.045, 'metal', c);
    }
    if (a.cicek) {
      K.kutu(g * 0.8, 0.15, 0.17, m, alt + 0.075, dz + 0.1, 'saten', 0x9a5236, { daralt: -0.08 });
      const rs = [0xc8322e, 0xe0598a, 0xeec14a, 0xd9d4e6];
      for (let i = 0; i < 9; i++) { const px = m + (i / 8 - 0.5) * g * 0.72, q = (i * 37) % 10 / 10; K.kure(0.065, px, alt + 0.19 + q * 0.03, dz + 0.1 + (q - 0.5) * 0.08, 'duz', 0x4c6b34, { s: 6 }); K.kure(0.032, px + 0.02, alt + 0.26 + q * 0.04, dz + 0.13, 'duz', rs[(i + a.cicek) % 4], { s: 5 }); }
    }
    /* perde: kornişten iner, iki yana toplanmış */
    if (a.perde) {
      const I = this.i; I.itM(K.m);
      I.cubuk([m - g / 2 - 0.15, ust + 0.1, -dz - 0.08], [m + g / 2 + 0.15, ust + 0.1, -dz - 0.08], 0.013, 'cila', 0x7a5a36);
      for (const s of [-1, 1]) for (let q = 0; q < 5; q++) I.kutu(g * 0.056, h + 0.28, 0.035, m + s * (g / 2 + 0.08 - q * g * 0.06), y - 0.03, -dz - 0.08 + (q % 2) * 0.022, 'kumas', a.perde, { dip: 0.9 });
      if (a.tul !== false) I.yaprak(g + 0.1, h + 0.15, m, y - 0.01, -dz - 0.05, 'cam', 0xf4f4f2, { alfa: 0.3 });
      I.cek();
    }
    if (eng) this.carp(m, y, 0, g, h, k * 0.5, { cam: true }, K);
  }

  /** Dükkân vitrini: alüminyum doğrama, büyük cam. */
  _vitrin(K, a, k, eng) {
    const { m, g, alt, ust } = a, h = ust - alt, y = alt + h / 2, rk = a.cerceve ?? 0x3a3f3c, t = 0.06, n = Math.max(1, Math.round(g / 1.5));
    for (const s of [-1, 1]) K.kutu(t, h, 0.12, m + s * (g - t) / 2, y, 0, 'saten', rk);
    for (const yy of [alt + t / 2, ust - t / 2]) K.kutu(g, t, 0.12, m, yy, 0, 'saten', rk);
    for (let i = 1; i < n; i++) K.kutu(0.045, h, 0.09, m - g / 2 + (g * i) / n, y, 0, 'saten', rk);
    if (h > 1.7) K.kutu(g, 0.045, 0.09, m, ust - 0.42, 0, 'saten', rk);
    K.yaprak(g - 0.1, h - 0.1, m, y, 0, 'cam', a.isikli === false ? 0x9fc0cc : 0xc0b9a2, { alfa: 0.15 });
    K.kutu(g + 0.08, 0.05, k + 0.1, m, alt - 0.02, 0, 'mermer', 0xa9a394);
    if (eng) this.carp(m, y, 0, g, h, k * 0.6, { cam: true }, K);
  }

  /* ---------------- merdiven ---------------- */
  /**
   * Çıkılabilir düz kollu merdiven. (x,z) İLK basamağın önü,
   * yon: çıkış yönü. @returns {{x,z,g,d}} döşemede bırakılacak boşluk (yerel, eksene dik)
   */
  merdiven({ x, z, yon, g = 1.05, h, y = 0, adim = 0.27, tur = 'cila', renk = 0x946b42, korkuluk = 1, K = this.d }) {
    const n = Math.round(h / 0.19), r = h / n, B = n * adim;
    K.it(x, y, z, yon);
    for (let i = 0; i < n; i++) {
      const ty = (i + 1) * r, zz = (i + 0.5) * adim, tb = i < 2 ? ty : r + 0.16;
      K.kutu(g, 0.045, adim + 0.035, 0, ty - 0.022, zz - 0.01, tur, renk);
      K.kutu(g - 0.04, r, 0.025, 0, ty - r / 2, zz - adim / 2 + 0.01, tur, renk, { dip: 0.8 });
      this.carp(0, ty - Math.min(ty, 0.9) / 2, zz, g, Math.min(ty, 0.9), adim, { basamak: true }, K);
    }
    /* limon kirişleri */
    const L = Math.hypot(B, h), ac = Math.atan2(h, B);
    for (const s of [-1, 1]) K.kutu(0.05, 0.26, L, s * (g / 2), h / 2 - 0.05, B / 2, tur, renk, { rx: -ac });
    for (const s of korkuluk === 2 ? [-1, 1] : korkuluk ? [korkuluk] : []) {
      const kx = s * (g / 2 - 0.02);
      for (let i = 0; i < n; i += 1) K.cubuk([kx, (i + 1) * r, (i + 0.5) * adim], [kx, (i + 1) * r + 0.86, (i + 0.5) * adim], 0.014, tur, renk, { s: 5 });
      K.cubuk([kx, r + 0.88, adim * 0.5], [kx, h + 0.88, B - adim * 0.5], 0.03, tur, renk, { s: 8 });
      K.kutu(0.09, 1.08, 0.09, kx, 0.54, 0.02, tur, renk);
    }
    K.cek();
    /* baş payı: gövde döşemeye değmeden önce boşluk başlar */
    const bas = Math.max(0, (h - 2.25) / r * adim), uz = B - bas, mz = bas + uz / 2, s = Math.sin(yon), c = Math.cos(yon);
    this.merdivenler.push({ bas: this.dunya(x - s * 0.5, y + 0.05, z - c * 0.5), son: this.dunya(x + s * (B + 0.45), y + h + 0.05, z + c * (B + 0.45)) });
    const cx = x + s * mz, cz = z + c * mz, dik = Math.abs(s) > 0.7;
    return { x: cx, z: cz, g: dik ? uz : g + 0.12, d: dik ? g + 0.12 : uz, bitis: [x + s * B, z + c * B] };
  }

  /** Boşluk kenarı / balkon korkuluğu: noktalar arası. */
  korkuluk(nk, y, { h = 0.95, tur = 'metal', renk = 0x33352f, ara = 0.13, K = this.d, eng = true, tip = 'cubuk' } = {}) {
    for (let i = 0; i < nk.length - 1; i++) {
      const [ax, az] = nk[i], [bx, bz] = nk[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue;
      const yon = Math.atan2(-(bz - az), bx - ax);
      K.it((ax + bx) / 2, y, (az + bz) / 2, yon);
      K.kutu(L + 0.04, 0.045, 0.055, 0, h, 0, tur, renk); K.kutu(L, 0.03, 0.03, 0, 0.09, 0, tur, renk);
      if (tip === 'cubuk') { const n = Math.max(1, Math.round(L / ara)); for (let q = 0; q <= n; q++) K.kutu(0.016, h - 0.09, 0.016, -L / 2 + (L * q) / n, 0.09 + (h - 0.09) / 2, 0, tur, renk); }
      else K.kutu(L, 0.03, 0.03, 0, h * 0.55, 0, tur, renk);
      const m = Math.max(1, Math.round(L / 1.8)); for (let q = 0; q <= m; q++) K.kutu(0.05, h, 0.05, -L / 2 + (L * q) / m, h / 2, 0, tur, renk);
      if (eng) this.carp(0, h / 2, 0, L, h, 0.12, { korkuluk: true }, K);
      K.cek();
    }
  }

  /* ---------------- çatılar ---------------- */
  /** Kırma (dört eğimli) kiremit çatı + saçak altı, mahya, oluk. */
  kirmaCati(y, { sacak = 0.55, egim = 0.5, g = this.g, d = this.dr, x = 0, z = 0, renk = 0xa9654c, tahta = 0x8a6a45 } = {}) {
    const K = this.d, G = g / 2 + sacak, D = d / 2 + sacak, uz = G >= D, kis = Math.min(G, D), h = kis * egim, s = Math.abs(G - D);
    const A = uz ? [-s, 0] : [0, -s], B = uz ? [s, 0] : [0, s];
    const n = [[-G, 0, D], [G, 0, D], [G, 0, -D], [-G, 0, -D], [A[0], h, A[1]], [B[0], h, B[1]]];
    const F = uz ? [[0, 1, 5], [0, 5, 4], [2, 3, 4], [2, 4, 5], [1, 2, 5], [3, 0, 4]] : [[0, 1, 5], [1, 2, 4], [1, 4, 5], [2, 3, 4], [3, 0, 5], [3, 5, 4]];
    const gm = new THREE.BufferGeometry();
    gm.setAttribute('position', new THREE.Float32BufferAttribute(F.flat().flatMap((i) => n[i]), 3)); gm.computeVertexNormals();
    K.it(x, y, z);
    K.kutu(G * 2, 0.06, D * 2, 0, 0.03, 0, 'tahta', tahta, { atla: 'ust' });
    K.ekle(gm, 'kiremit', renk, yerlestir(0, 0.1, 0));
    for (const [a, b, w, dd] of [[0, D, G * 2 + 0.05, 0.05], [0, -D, G * 2 + 0.05, 0.05], [G, 0, 0.05, D * 2], [-G, 0, 0.05, D * 2]]) K.kutu(w, 0.15, dd, a, 0.055, b, 'cila', tahta);
    /* mahya ve eğik sırtlar: yarım yuvarlak kiremit */
    const sirt = (p, q) => { K.cubuk([p[0], p[1] + 0.1, p[2]], [q[0], q[1] + 0.1, q[2]], 0.095, 'saten', new THREE.Color(renk).multiplyScalar(0.82).getHex(), { s: 7 }); };
    if (s > 0.1) sirt(n[4], n[5]);
    const kose = uz ? [[0, 4], [3, 4], [1, 5], [2, 5]] : [[0, 5], [1, 5], [2, 4], [3, 4]];
    for (const [i, j] of kose) sirt(n[i], n[j]);
    this._oluk(K, G, D);
    K.cek();
    this.carp(x, y + 0.2, z, G * 2, 0.4, D * 2, { tavan: true });
    this.catiUstu = { y: y + 0.1, h, G, D, x, z };
    return h;
  }
  _oluk(K, G, D, r = 0x6f6a5e) {
    for (const s of [-1, 1]) { K.kutu(G * 2 + 0.16, 0.075, 0.1, 0, 0.06, s * (D + 0.06), 'metal', r); }
  }
  /** Yağmur iniş borusu: köşe (x,z), y'den araziye. */
  inis(x, z, y, yonX = 1) {
    const a = this.arazi(x, z) + 0.12, K = this.d;
    K.cubuk([x, a, z], [x, y - 0.25, z], 0.042, 'metal', 0x6f6a5e, { s: 8 });
    K.cubuk([x, y - 0.26, z], [x + 0.0, y + 0.05, z + Math.sign(z) * 0.42], 0.042, 'metal', 0x6f6a5e, { s: 8 });
    K.cubuk([x, a, z], [x + yonX * 0.16, a - 0.05, z], 0.042, 'metal', 0x6f6a5e, { s: 8 });
    for (let yy = a + 0.8; yy < y - 0.5; yy += 1.4) K.kutu(0.12, 0.03, 0.1, x, yy, z, 'metal', 0x55514a);
  }

  /** Beşik çatı: iki eğim, kalkan duvarlı. mal: 'kiremit' | 'boyaSac' */
  besikCati(y, { sacak = 0.5, egim = 0.42, g = this.g, d = this.dr, x = 0, z = 0, mal = 'kiremit', renk = 0xa9654c, duvar = 0xd8c9aa, tur = 'siva', tahta = 0x8a6a45, tavan = true, eksen = 'x' } = {}) {
    const K = this.d;
    if (eksen === 'z') { K.it(x, y, z, PI / 2); [g, d] = [d, g]; } else K.it(x, y, z);
    const D = d / 2 + sacak, h = (d / 2) * egim, hh = D * egim, L = Math.hypot(D, hh), ac = Math.atan2(hh, D), G = g + sacak * 1.4;
    if (tavan) K.kutu(g, 0.05, d, 0, 0.025, 0, 'tahta', tahta, { atla: 'ust' });
    /* kalkan üçgenleri */
    for (const s of [-1, 1]) K.profil([[-d / 2, 0], [d / 2, 0], [0, h]], 0.24, s * (g / 2 - 0.13), 0, 0, tur, duvar, { ry: PI / 2 });
    for (const s of [-1, 1]) {
      const cy = h - hh / 2, cz = s * D / 2;
      K.kutu(G, 0.06, L + 0.04, 0, cy + 0.1, cz, mal, renk, { rx: s * ac, kat: { alt: 'tahta' }, yuz: { alt: tahta } });
      for (const q of [-1, 1]) K.kutu(0.05, 0.16, L, q * G / 2, cy + 0.06, cz, 'cila', tahta, { rx: s * ac });
      K.kutu(G + 0.1, 0.08, 0.1, 0, h - hh + 0.05, s * (D + 0.05), 'metal', 0x6f6a5e);
      for (let xx = -g / 2 + 0.4; xx < g / 2; xx += 0.9) K.kutu(0.07, 0.11, sacak + 0.1, xx, h - hh + (sacak * egim) / 2 + 0.0, s * (D - sacak / 2), 'cila', tahta, { rx: s * ac });
    }
    K.cubuk([-G / 2, h + 0.12, 0], [G / 2, h + 0.12, 0], 0.1, mal === 'kiremit' ? 'saten' : 'metal', new THREE.Color(renk).multiplyScalar(0.8).getHex(), { s: 7 });
    if (tavan) this.carp(0, 0.15, 0, g + 0.4, 0.3, d + 0.4, { tavan: true }, K);
    K.cek();
    this.catiUstu = { y, h, G: G / 2, D, x, z, besik: true, egim };
    return h;
  }

  /** Düz dam: parapet + harpuşta. delik verilirse dama çıkılır. */
  duzCati(y, { par = 0.75, kal = 0.24, renk = 0xd8c9aa, tur = 'siva', delik = null, tasma = 0.08, zemin = 'beton', zeminRenk = 0x9d968a, acik = null } = {}) {
    const K = this.d, G = this.g + tasma * 2, D = this.dr + tasma * 2, t = 0.2;
    this.doseme(y + kal, { g: G, d: D, kal, delik, zemin, renk: zeminRenk });
    const Y = y + kal;
    for (const [px, pz, w, dd] of [[0, D / 2 - t / 2, G, t], [0, -D / 2 + t / 2, G, t], [G / 2 - t / 2, 0, t, D - 2 * t], [-G / 2 + t / 2, 0, t, D - 2 * t]]) {
      K.kutu(w, par, dd, px, Y + par / 2, pz, tur, renk, { atla: 'alt', dip: 0.85 });
      K.kutu(w + 0.08, 0.07, dd + 0.08, px, Y + par + 0.035, pz, 'beton', 0xb5ad9e);
      if (par > 0.3) this.carp(px, Y + par / 2, pz, w, par, dd);
    }
    /* çörtenler */
    for (const [px, pz, s] of [[G * 0.32, D / 2, 1], [-G * 0.32, -D / 2, -1]]) K.kutu(0.12, 0.07, 0.36, px, Y + 0.05, pz + s * 0.12, 'metal', 0x6f6a5e);
    void acik;
    this.catiUstu = { y: Y, h: 0, G: G / 2, D: D / 2, x: 0, z: 0, duz: true };
    return Y;
  }

  /* ---------------- çatı ve cephe donanımı ---------------- */
  /** Çatı yüzünün (x,z) noktasındaki kotu. */
  catiKotu(x, z) {
    const c = this.catiUstu; if (!c) return 0; if (c.duz) return c.y;
    if (c.besik) return c.y + c.h - Math.abs(z - c.z) * c.egim + 0.1;
    const kis = Math.min(c.G, c.D); return c.y + Math.max(0, Math.min(c.G - Math.abs(x - c.x), c.D - Math.abs(z - c.z)) / kis) * c.h;
  }
  baca(x, z, { h = 1.1, g = 0.55, tur = 'tugla', renk = 0xb0694a, duman = false } = {}) {
    const K = this.d, y = this.catiKotu(x, z), alt = Math.min(y - g * 0.6, this.catiKotu(x + g / 2, z + g / 2) - 0.12);
    const b = y + h;
    K.kutu(g, b - alt, g, x, (b + alt) / 2, z, tur, renk, { atla: 'alt' });
    K.kutu(g + 0.14, 0.07, g + 0.14, x, b + 0.035, z, 'beton', 0xa9a294);
    for (const s of [-1, 1]) for (const q of [-1, 1]) K.kutu(0.07, 0.16, 0.07, x + s * g * 0.36, b + 0.15, z + q * g * 0.36, 'beton', 0xa9a294);
    K.kutu(g + 0.06, 0.05, g + 0.06, x, b + 0.255, z, 'beton', 0xa9a294);
    K.kutu(g * 0.7, 0.01, g * 0.7, x, b + 0.076, z, 'duz', 0x14110f);
    void duman;
  }
  /** Güneş enerjili su ısıtıcı (dam üstü): iki panel + yatay depo. */
  gunesEnerjisi(x, z, ry = 0) {
    const K = this.d; K.it(x, this.catiKotu(x, z), z, ry);
    for (const s of [-1, 1]) {
      K.kutu(0.95, 0.06, 1.75, s * 0.5, 0.72, 0.1, 'metal', 0xa5a59e, { rx: 0.72 });
      K.kutu(0.87, 0.02, 1.67, s * 0.5, 0.745, 0.12, 'parlak', 0x141d2c, { rx: 0.72 });
      for (let i = 0; i < 5; i++) K.kutu(0.012, 0.012, 1.66, s * 0.5 + (i - 2) * 0.17, 0.757, 0.13, 'metal', 0x2f3b4c, { rx: 0.72 });
    }
    K.silindir(0.27, 0.27, 1.75, 0, 1.62, -0.72, 'metal', 0xc3c3bb, { rz: PI / 2, s: 16 });
    for (const s of [-1, 1]) { K.kure(0.27, s * 0.87, 1.62, -0.72, 'metal', 0xc3c3bb, { o: [0.35, 1, 1], s: 12 }); K.cubuk([s * 0.8, 0, -0.95], [s * 0.8, 1.4, -0.72], 0.022, 'metal', 0x7c7c74); K.cubuk([s * 0.8, 0, -0.45], [s * 0.8, 1.4, -0.72], 0.022, 'metal', 0x7c7c74); K.cubuk([s * 0.8, 0.0, 0.75], [s * 0.8, 1.34, -0.6], 0.02, 'metal', 0x7c7c74); }
    K.boru([[0.95, 1.5, -0.72], [1.05, 1.0, -0.5], [1.02, 0.25, 0.6], [1.02, 0.02, 0.9]], 0.02, 'metal', 0x8a6a4a);
    K.cek();
  }
  suDeposu(x, z, { r = 0.55, h = 1.15, renk = 0x3f6fa0 } = {}) {
    const K = this.d; K.it(x, this.catiKotu(x, z), z);
    for (const s of [-1, 1]) for (const q of [-1, 1]) K.kutu(0.06, 0.4, 0.06, s * r * 0.6, 0.2, q * r * 0.6, 'metal', 0x55554f);
    K.kutu(r * 1.7, 0.06, r * 1.7, 0, 0.42, 0, 'metal', 0x55554f);
    K.torna([[0.01, 0], [r, 0], [r, h * 0.3], [r * 1.03, h * 0.32], [r * 1.03, h * 0.36], [r, h * 0.38], [r, h * 0.66], [r * 1.03, h * 0.68], [r * 1.03, h * 0.72], [r, h * 0.74], [r, h * 0.92], [r * 0.42, h * 1.06], [r * 0.42, h * 1.12], [0.01, h * 1.12]], 0, 0.45, 0, 'saten', renk, { s: 18 });
    K.boru([[r * 0.9, 0.52, 0], [r * 1.3, 0.5, 0], [r * 1.35, 0.1, 0], [r * 1.9, 0.05, 0]], 0.025, 'metal', 0x77756c);
    K.cek();
  }
  canakAnten(x, z, ry = 0.5, y = null) {
    const K = this.d; K.it(x, y ?? this.catiKotu(x, z) - 0.03, z, ry);
    K.cubuk([0, 0, 0], [0, 0.75, 0], 0.022, 'metal', 0x8a8a84);
    K.torna([[0.001, 0.02], [0.18, 0.05], [0.32, 0.12], [0.41, 0.2], [0.405, 0.21], [0.31, 0.135], [0.17, 0.065], [0.001, 0.035]], 0, 0.78, 0.04, 'saten', 0xd6d4cb, { rx: 1.0, s: 20 });
    K.cubuk([0, 0.55, 0.32], [0, 0.98, 0.42], 0.01, 'metal', 0x8a8a84); K.kutu(0.05, 0.05, 0.1, 0, 0.99, 0.4, 'saten', 0x55555a);
    K.cek();
  }
  antenDirek(x, z, h = 2.4) {
    const K = this.d, y = this.catiKotu(x, z) - 0.1;
    K.cubuk([x, y, z], [x, y + h, z], 0.02, 'metal', 0x8a8a84);
    K.cubuk([x - 0.05, y + h - 0.2, z], [x + 0.95, y + h - 0.2, z], 0.01, 'metal', 0x9a9a92);
    for (let i = 0; i < 7; i++) K.cubuk([x + i * 0.14, y + h - 0.2, z - 0.34 + i * 0.03], [x + i * 0.14, y + h - 0.2, z + 0.34 - i * 0.03], 0.006, 'metal', 0x9a9a92, { s: 4 });
  }
  /** Klima dış ünitesi — duvar yerel ekseninde. */
  klima(K, x, y, z) {
    K.it(x, y, z);
    for (const s of [-1, 1]) { K.kutu(0.04, 0.04, 0.36, s * 0.28, -0.29, 0.18, 'metal', 0x6c6c66); K.cubuk([s * 0.28, -0.5, 0.01], [s * 0.28, -0.3, 0.32], 0.012, 'metal', 0x6c6c66); }
    K.kutu(0.8, 0.54, 0.3, 0, 0, 0.21, 'saten', 0xdedcd2);
    K.simit(0.19, 0.012, -0.12, 0, 0.365, 'metal', 0x6a6a66, { s: 20 }); K.silindir(0.19, 0.19, 0.01, -0.12, 0, 0.36, 'duz', 0x24262a, { rx: PI / 2, s: 18 });
    for (let i = 0; i < 6; i++) K.kutu(0.38, 0.006, 0.01, -0.12, 0, 0.372, 'metal', 0x8a8a84, { rz: (i * PI) / 6 });
    K.boru([[0.41, 0.1, 0.2], [0.52, 0.08, 0.1], [0.52, 0.4, 0.05], [0.52, 0.9, 0.0]], 0.022, 'saten', 0xc9c4b4);
    K.cek();
  }
  /** Tente: çizgili kumaş, demir kol, sarkan etek. */
  tente(K, m, y, z, g, { derin = 1.35, dus = 0.42, renk = 0xa83a30, renk2 = 0xe9dfc8, n = Math.round(g / 0.32) } = {}) {
    const L = Math.hypot(derin, dus), a = Math.atan2(dus, derin), w = g / n;
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? renk2 : renk, px = m - g / 2 + (i + 0.5) * w;
      K.kutu(w, 0.022, L, px, y - dus / 2, z + derin / 2, 'kumas', c, { rx: a });
      K.kutu(w, 0.17, 0.012, px, y - dus - 0.07, z + derin, 'kumas', c);
      K.silindir(w / 2, w / 2, 0.012, px, y - dus - 0.155, z + derin, 'kumas', c, { rx: PI / 2, s: 10 });
    }
    for (const s of [-1, 1]) { const px = m + s * (g / 2 - 0.05); K.cubuk([px, y - 0.75, z], [px, y - dus - 0.03, z + derin - 0.02], 0.014, 'metal', 0x55564f); K.cubuk([px, y - 0.02, z], [px, y - dus - 0.02, z + derin], 0.014, 'metal', 0x55564f); }
    K.cubuk([m - g / 2, y - dus - 0.01, z + derin], [m + g / 2, y - dus - 0.01, z + derin], 0.016, 'metal', 0x55564f);
  }
  /** Yazılı tabela: kasa + yazı + üstten aydınlatma. */
  tabela(K, m, y, z, g, h, metin, o = {}) {
    const uv = tabelaUV(metin, { en: Math.max(64, Math.min(640, Math.round((g / h) * (o.boy ?? 80) / 32) * 32)), boy: 80, ...o });
    K.kutu(g + 0.08, h + 0.08, 0.09, m, y, z + 0.045, 'metal', 0x33332f);
    K.yaprak(g, h, m, y, z + 0.093, 'atlas', 0xffffff, { uv });
    if (o.lamba !== false) for (let i = 0; i < Math.max(1, Math.round(g / 2)); i++) {
      const px = m - g / 2 + (g * (i + 0.5)) / Math.max(1, Math.round(g / 2));
      K.cubuk([px, y + h / 2 + 0.04, z + 0.05], [px, y + h / 2 + 0.2, z + 0.38], 0.01, 'metal', 0x2c2c29);
      K.torna([[0.02, 0.06], [0.07, 0]], px, y + h / 2 + 0.15, z + 0.38, 'metal', 0x2c2c29, { s: 9, rx: 0.5 });
      K.ekle(new THREE.SphereGeometry(0.03, 7, 5), 'isik', 0xffdca6, yerlestir(px, y + h / 2 + 0.15, z + 0.37), 0.3);
    }
  }
  /** Duvarda elektrik sayacı + kablo + kapı numarası gibi ufak gerçeklikler. */
  sayac(K, x, z) { K.kutu(0.34, 0.46, 0.14, x, 1.5, z + 0.07, 'saten', 0x9b9c92); K.kutu(0.14, 0.1, 0.01, x, 1.58, z + 0.145, 'parlak', 0x2b3438); K.cubuk([x, 1.73, z + 0.03], [x, 3.0, z + 0.03], 0.014, 'duz', 0x2c2b29); }

  /* ---------------- bitir ---------------- */
  bitir({ golge = true } = {}) {
    const M = yapiMalzemeleri();
    for (const n of this.d.bitir(this.grup, M, { ad: this.ad, golge, golgesiz: ['atlas', 'isik', 'cam'] })) n.userData.sabit = true;      // yigin() komşularla birleştirebilir
    const ic = new THREE.Group(); ic.name = this.ad + '-ic';
    this.i.bitir(ic, M, { ad: this.ad + '-ic', golge: false });
    if (ic.children.length) { this.grup.add(ic); icMekanlar.liste.push({ ic, konum: new THREE.Vector3(this.x, this.y0 + 1.5, this.z), r: this.gorus + Math.hypot(this.g, this.dr) / 2 }); }
    this.sahip.nesne.add(this.grup);
    if (this.g > 1.5) yapiKaydi.push({ ad: this.ad, x: this.x, z: this.z, aci: this.aci, g: this.g, d: this.dr, y: this.y0, merdivenler: this.merdivenler });
    for (const c of this.grup.children) if (c.name !== 'kapi') { c.matrixAutoUpdate = false; c.updateMatrix(); }
    this.grup.matrixAutoUpdate = false; this.grup.updateMatrix();
    this.grup.updateMatrixWorld(true);
    return this;
  }
}

/**
 * Bina olmayan donanım (sokak lambası, park, tezgâh...).
 * f(b, K, I): K dış, I uzaktan gizlenen küçük parçalar.
 *
 * Parçalar tek tek ağ olmaz: S başına 40 m'lik karolarda toplanır,
 * `donatimBitir(S)` ile karo başına birkaç ağ üretilir. Yüzlerce
 * lamba, ağaç, direk böylece birkaç çizim çağrısına iner.
 */
const KARO = 40;
/** Park etmiş aracı zeminin eğimine oturtur; ardından K.cek() ister. */
export function yatir(b, K, g, d, pay = 0.02) { const h = (x, z) => b.arazi(x, z), x = g * 0.42, z = d * 0.32, a = h(-x, z), c = h(x, z), e = h(-x, -z), f = h(x, -z); K.it(0, (a + c + e + f) / 4 + pay, 0, 0, -Math.atan2((a + c - e - f) / 2, z * 2), Math.atan2((c + f - a - e) / 2, x * 2)); }
export function donatim(S, x, z, f, { aci = 0, y = null, ad = 'donatim', yik = null } = {}) {
  const b = new Yapi(S, { x, z, aci, g: 1, d: 1, y: y ?? S.arazi.yukseklik(x, z), ad, cukur: 0 });
  STATIK.acik = []; f(b, b.d, b.i); for (const s of STATIK.acik) { const m = s.M.premultiply(b.grup.matrixWorld).elements; STATIK.liste.push({ tip: s.tip, renk: s.renk, no: s.no, ek: s.ek, x: m[12], y: m[13], z: m[14], yaw: Math.atan2(m[8], m[10]) }); } STATIK.acik = null; if (yik) yapiKaydi.push({ ad, x, z, aci, g: yik[0], d: yik[1], y: b.y0, can: yik[2], merdivenler: [] });
  const KR = S.karo ?? KARO, kx = Math.round(x / KR), kz = Math.round(z / KR), an = kx + ',' + kz;
  S._karolar ??= new Map();
  let k = S._karolar.get(an);
  if (!k) S._karolar.set(an, k = { x: kx * KR, z: kz * KR, y: b.y0, d: new Kurucu(KATMAN), i: new Kurucu(KATMAN) });
  const M = new THREE.Matrix4().makeTranslation(-k.x, -k.y, -k.z).multiply(b.grup.matrixWorld);
  b.d.aktar(k.d, M); b.i.aktar(k.i, M);
  return b;
}
export function donatimBitir(S, { ad = 'donatim', gorus = 34 } = {}) {
  const M = yapiMalzemeleri();
  for (const k of S._karolar?.values() ?? []) {
    const g = new THREE.Group(); g.position.set(k.x, k.y, k.z); g.name = ad;
    for (const n of k.d.bitir(g, M, { ad, golgesiz: ['atlas', 'isik', 'cam'] })) n.userData.sabit = true;
    const ic = new THREE.Group(); k.i.bitir(ic, M, { ad: ad + '-ic', golge: false });
    if (ic.children.length) { g.add(ic); icMekanlar.liste.push({ ic, konum: g.position.clone(), r: gorus + (S.karo ?? KARO) * 0.7 }); }
    g.matrixAutoUpdate = false; g.updateMatrix(); S.nesne.add(g);
  }
  S._karolar = null;
}

/* ============================================================
   Sancak.js — BORGENEKON BAYRAĞI

   Tek çizim, her yerde aynı bayrak: gönderdeki büyük bayrak,
   karargâh ve karakol direkleri, makam odası. Ölçü 3:2.

     · düz al zemin (gerçek bayrak kumaşı tek renktir, geçişsizdir)
     · gönder yanında altın kilim bordürü
     · ortada iç içe geçmiş sekiz köşeli yıldız; içinde doğan güneş
       ve çift doruk; altında iki defne dalı

   Hiçbir gerçek ülkenin bayrağı değildir. Karşı tarafın
   (Volkarya) bayrağı da burada çizilir; o da kurmacadır.
   ============================================================ */

import { ayarlar } from '../core/Settings.js';
import * as THREE from 'three';

const AL = '#a90f1e', ALTIN = '#e8b84a', BEYAZ = '#f7f1e2', PI = Math.PI;

/** Bayrağı verilen ölçüde çizer (w:h = 3:2). */
export function sancakCiz(c, w, h) {
  const o = h / 200; c.save(); c.scale(w / 300, o); c.fillStyle = AL; c.fillRect(0, 0, 300, 200);

  /* --- kilim bordürü: 5 tekrar, eli belinde ve göz motifi --- */
  c.fillStyle = BEYAZ; c.fillRect(41, 0, 2.2, 200); c.fillStyle = ALTIN; c.fillRect(6.5, 0, 1.6, 200); c.fillRect(36.4, 0, 1.6, 200);
  for (let i = 0; i < 5; i++) {
    const y = 20 + i * 40; c.save(); c.translate(22.2, y); c.fillStyle = ALTIN;
    const ucgen = (...p) => { c.beginPath(); p.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill(); };
    /* baklava, içi oyuk, içinde küçük göz */
    c.beginPath(); c.moveTo(0, -13); c.lineTo(10.5, 0); c.lineTo(0, 13); c.lineTo(-10.5, 0); c.closePath(); c.moveTo(0, -8.2); c.lineTo(-6.6, 0); c.lineTo(0, 8.2); c.lineTo(6.6, 0); c.closePath(); c.fill('evenodd');
    ucgen([0, -4.4], [3.6, 0], [0, 4.4], [-3.6, 0]);
    /* koç boynuzları */
    c.strokeStyle = ALTIN; c.lineWidth = 1.7; c.lineCap = 'butt'; c.lineJoin = 'miter';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, s * 13); c.lineTo(0, s * 16.4); c.moveTo(-8.6, s * 11.4); c.lineTo(-8.6, s * 16.2); c.lineTo(-3.6, s * 16.2); c.moveTo(8.6, s * 11.4); c.lineTo(8.6, s * 16.2); c.lineTo(3.6, s * 16.2); c.stroke(); ucgen([s * 13.6, -5], [s * 11.6, 0], [s * 13.6, 5]); }
    c.fillRect(-13.8, 19.2, 27.6, 1.6); c.restore();
  }

  /* --- arma --- */
  c.translate(172, 94); c.lineJoin = 'miter';
  /* defne dalları */
  for (const s of [-1, 1]) {
    c.save(); c.scale(s, 1); c.strokeStyle = ALTIN; c.lineWidth = 1.9; c.beginPath(); c.arc(0, 0, 70, 0.5 * PI, 0.02 * PI, true); c.stroke(); c.fillStyle = ALTIN;
    for (let i = 0; i < 11; i++) { const a = 0.455 * PI - i * 0.0425 * PI, b = 1 - i * 0.035; for (const q of [-1, 1]) { c.save(); c.translate(Math.cos(a) * 70, Math.sin(a) * 70); c.rotate(a - PI / 2 + q * 0.62); c.scale(b, b); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(5, -4.6 * 0.9, 14.5, 0); c.quadraticCurveTo(5, 4.6 * 0.9, 0, 0); c.fill(); c.restore(); } }
    c.restore();
  }
  { c.fillStyle = ALTIN; c.beginPath(); c.moveTo(-6, 66); c.lineTo(6, 74); c.lineTo(6, 66); c.lineTo(-6, 74); c.closePath(); c.fill(); }
  /* iç içe iki kare: örgü, altından üstünden geçer */
  const kare = (don, renk, k) => { c.save(); c.rotate(don); c.strokeStyle = renk; c.lineWidth = k; c.strokeRect(-36, -36, 72, 72); c.restore(); };
  kare(0, ALTIN, 6); kare(PI / 4, AL, 9.6); kare(PI / 4, ALTIN, 6);
  /* sekiz kesişmenin dördünde ilk kare üste çıkar */
  const t = 36 * (Math.SQRT2 - 1);
  for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * PI / 2); c.fillStyle = AL; for (const y of [-40.8, -33]) { const m = t + 36 + y; c.beginPath(); c.moveTo(m - 5, y); c.lineTo(m + 5, y); c.lineTo(m + 6.8, y + 1.8); c.lineTo(m - 3.2, y + 1.8); c.fill(); } c.fillStyle = ALTIN; c.fillRect(t - 9, -39, 18, 6); c.restore(); }
  /* güneş ve ışınlar */
  c.save(); c.beginPath(); c.arc(0, 0, 29.5, 0, 7); c.clip(); c.fillStyle = BEYAZ;
  for (let i = 0; i <= 14; i++) { const a = PI + i * PI / 14, d = 0.045; c.beginPath(); c.moveTo(Math.cos(a - d) * 13, 5 + Math.sin(a - d) * 13); c.lineTo(Math.cos(a) * (i % 2 ? 23 : 28), 5 + Math.sin(a) * (i % 2 ? 23 : 28)); c.lineTo(Math.cos(a + d) * 13, 5 + Math.sin(a + d) * 13); c.fill(); }
  c.beginPath(); c.arc(0, 5, 10.4, PI, 0); c.fill();
  /* çift doruk: karlı uçlar */
  const dag = (p) => { c.beginPath(); p.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); };
  c.fillStyle = AL; dag([[-34, 24], [-11, -7.5], [-1, 5.5], [10, -3.5], [34, 24]]); c.fill(); c.fillStyle = ALTIN; dag([[-31, 24], [-11, -3.6], [-1.6, 9], [10, 0], [31, 24]]); c.fill();
  c.fillStyle = BEYAZ; dag([[-11, -3.6], [-17, 4.7], [-13.2, 3.2], [-11.2, 6.2], [-8.6, 3.4], [-5.4, 4.4]]); c.fill(); dag([[10, 0], [3.6, 5], [7.4, 4.9], [9.6, 7.6], [12.2, 5.2], [16, 6.9]]); c.fill();
  c.fillStyle = AL; c.fillRect(-32, 17.2, 64, 1.5); c.restore();
  c.restore();
}

/** Kanatlarını açmış kuzgun: hanedan armalarındaki gibi, göğsünde dört kollu yıldızlı kalkan. */
function kuzgun(c, renk, kalkan, yildiz, goz) {
  c.save(); c.fillStyle = renk; const tuy = (x0, y0, a, u, g, k = 0.22) => { c.save(); c.translate(x0, y0); c.rotate(a); c.beginPath(); c.moveTo(0, -g); c.bezierCurveTo(u * 0.45, -g * 1.5 - u * k * 0.3, u * 0.9, -g * 0.9, u, g * 0.35); c.bezierCurveTo(u * 0.8, g * 0.9, u * 0.35, g * 1.2, 0, g); c.closePath(); c.fill(); c.restore(); };
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1);
    /* kol: omuzdan yukarı kıvrılan kanat sırtı */ c.beginPath(); c.moveTo(6, -14); c.bezierCurveTo(16, -30, 26, -40, 41, -43); c.bezierCurveTo(48, -44, 52, -39, 47, -35); c.bezierCurveTo(38, -28, 30, -12, 22, 4); c.lineTo(8, 10); c.closePath(); c.fill();
    /* uçma tüyleri: yelpaze gibi açılır */ for (let i = 0; i < 9; i++) { const t = i / 8; tuy(43 - t * 24, -35 + t * 31, 0.10 + t * 1.30, 38 - t * 15 - (i % 2) * 2.5, 3.5 - t * 0.5); }
    /* bacak ve pençe */ c.beginPath(); c.moveTo(3, 24); c.lineTo(13, 34); c.lineTo(11.6, 39); c.lineTo(3, 32); c.closePath(); c.fill(); for (const a of [-0.5, 0.15, 0.8]) tuy(12.4, 36.5, a + 0.6, 9, 1.4, 0); c.restore(); }
  /* kuyruk */ for (let i = -2; i <= 2; i++) tuy(i * 1.6, 27, PI / 2 - i * 0.24, 27 - Math.abs(i) * 3, 3.7, 0);
  /* gövde, boyun, yana bakan baş */ c.beginPath(); c.moveTo(-9, -12); c.bezierCurveTo(-12, 8, -9, 24, 0, 33); c.bezierCurveTo(9, 24, 12, 8, 9, -12); c.bezierCurveTo(8, -20, 4, -24, 5, -30); c.bezierCurveTo(6.5, -37, 8.6, -36, 6.4, -33.6); c.bezierCurveTo(7, -43, -4, -45.5, -9, -39.6); c.bezierCurveTo(-14, -40.6, -18.4, -37.6, -17.6, -30.4); c.bezierCurveTo(-15.4, -34, -12.6, -34, -10, -32.4); c.bezierCurveTo(-7.4, -29, -12, -20, -9, -12); c.closePath(); c.fill();
  c.fillStyle = goz; c.beginPath(); c.arc(-6.2, -37.4, 1.25, 0, 7); c.fill();
  c.fillStyle = kalkan; c.beginPath(); c.moveTo(-7.6, -8); c.lineTo(7.6, -8); c.lineTo(7.6, 6); c.quadraticCurveTo(7, 15, 0, 19.5); c.quadraticCurveTo(-7, 15, -7.6, 6); c.closePath(); c.fill(); c.fillStyle = yildiz; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, r = i % 2 ? 1.7 : 6.6; c.lineTo(Math.cos(a) * r, 3.6 + Math.sin(a) * r); } c.closePath(); c.fill(); c.restore();
}
/** VOLKARYA bayrağı: demir mavisi üstüne pas kırmızısı, arada ak çizgi; gönder yanında kuzgun arması. Kurmaca ülke. */
export function volkaryaCiz(c, w, h) {
  c.save(); c.scale(w / 300, h / 200); c.fillStyle = '#1b3345'; c.fillRect(0, 0, 300, 133); c.fillStyle = '#8f2f1f'; c.fillRect(0, 133, 300, 67); c.fillStyle = '#e8e2d2'; c.fillRect(0, 128, 300, 7);
  c.translate(104, 84); c.scale(1.02, 1.02); kuzgun(c, '#e8e2d2', '#8f2f1f', '#e8e2d2', '#1b3345'); c.restore();
}
export { kuzgun as kuzgunCiz };

/** KASRAQ bayrağı: hurma yeşili kuşak, kum sarısı alan, üstünde ülkenin adı hatla yazılı. Kurmaca ülke; metin dinî değildir. */
export function kasraqCiz(c, w, h) {
  c.save(); c.scale(w / 300, h / 200); c.fillStyle = '#c8a263'; c.fillRect(0, 0, 300, 200); c.fillStyle = '#3a1512'; c.fillRect(0, 0, 300, 34); c.fillRect(0, 166, 300, 34); c.fillStyle = '#e9d9b0'; c.fillRect(0, 34, 300, 3); c.fillRect(0, 163, 300, 3);
  /* kuşaklarda kilim dişi */ c.fillStyle = '#c8a263'; for (let i = 0; i < 15; i++) for (const y of [17, 183]) { c.save(); c.translate(10 + i * 20, y); c.rotate(PI / 4); c.fillRect(-4.2, -4.2, 8.4, 8.4); c.fillStyle = '#3a1512'; c.fillRect(-2, -2, 4, 4); c.fillStyle = '#c8a263'; c.restore(); }
  /* ülke adı, uzatmalı hat */ c.fillStyle = '#3a1512'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.font = '700 58px "Traditional Arabic", "Amiri", "Geeza Pro", "Segoe UI", "Noto Naskh Arabic", "DejaVu Sans", serif'; c.fillText('كســرق', 150, 88, 150); c.font = '700 18px "Traditional Arabic", "Amiri", "Geeza Pro", "Segoe UI", "Noto Naskh Arabic", "DejaVu Sans", serif'; c.fillText('الصحراء لا تنسى', 150, 137, 150);
  /* iki yanda hurma dalı */ c.strokeStyle = '#4a5a2c'; c.fillStyle = '#4a5a2c'; for (const s of [-1, 1]) { c.save(); c.translate(150, 0); c.scale(s, 1); c.lineWidth = 2; c.beginPath(); c.moveTo(96, 152); c.quadraticCurveTo(140, 108, 122, 52); c.stroke(); for (let i = 0; i < 11; i++) { const t = i / 10, x = (1 - t) ** 2 * 96 + 2 * t * (1 - t) * 140 + t * t * 122, y = (1 - t) ** 2 * 152 + 2 * t * (1 - t) * 108 + t * t * 52, a = Math.atan2(2 * (1 - t) * (108 - 152) + 2 * t * (52 - 108), 2 * (1 - t) * 44 - 2 * t * 18); for (const q of [-1, 1]) { c.save(); c.translate(x, y); c.rotate(a + q * 0.62); c.beginPath(); c.moveTo(0, -1.2); c.quadraticCurveTo(9, -2.4, 19 - t * 7, 0.4); c.quadraticCurveTo(9, 2, 0, 1.2); c.fill(); c.restore(); } } c.restore(); }
  c.restore();
}

/** Gönderdeki bayrak: dikiş, uçkurluk, kopça, dokuma ve hafif solma. */
export function sancakDokusu(boy = 683, ciz = sancakCiz) {
  const w = Math.round(boy * 1.5), t = document.createElement('canvas'); t.width = w; t.height = boy; const c = t.getContext('2d'); ciz(c, w, boy); const k = boy / 683;
  /* uçkurluk: gönder kenarında bez şerit ve pirinç kopçalar */
  c.fillStyle = '#e6dfcd'; c.fillRect(0, 0, 13 * k, boy); for (let i = 0; i < 6; i++) { const y = boy * (0.04 + i * 0.184); c.fillStyle = '#b08a3e'; c.beginPath(); c.arc(6.5 * k, y, 5 * k, 0, 7); c.fill(); c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(6.5 * k, y, 2.4 * k, 0, 7); c.fill(); }
  /* kenar dikişleri: kıvrım gölgesi ve kesik iplik */
  const g = (x, y, a, b) => { c.fillStyle = 'rgba(40,0,6,.24)'; c.fillRect(x, y, a, b); }; g(0, 11 * k, w, 2 * k); g(0, boy - 13 * k, w, 2 * k); g(w - 16 * k, 0, 2.4 * k, boy);
  c.strokeStyle = 'rgba(255,190,180,.34)'; c.lineWidth = 1.2 * k; c.setLineDash([6 * k, 3.4 * k]); for (const q of [5, 9]) { c.beginPath(); c.moveTo(14 * k, q * k); c.lineTo(w, q * k); c.moveTo(14 * k, boy - q * k); c.lineTo(w, boy - q * k); c.moveTo(w - q * k, 0); c.lineTo(w - q * k, boy); c.stroke(); } c.setLineDash([]);
  /* kumaş enleri: iki yatay birleşme dikişi */
  for (const y of [0.333, 0.667]) { g(13 * k, boy * y, w, 1.6 * k); }
  /* dokuma ve uçta güneş solması */
  const im = c.getImageData(0, 0, w, boy), d = im.data; for (let y = 0; y < boy; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, n = 1 + (((x + y) & 1) ? 0.022 : -0.022) + ((x % 3 === 0) ? 0.012 : 0) + Math.sin(x * 12.9898 + y * 78.233) * 0.012, s = Math.max(0, x / w - 0.72) * 0.16; for (let q = 0; q < 3; q++) d[i + q] = Math.min(255, d[i + q] * n + (205 - d[i + q]) * s * 0.35); } c.putImageData(im, 0, 0);
  const doku = new THREE.CanvasTexture(t); doku.colorSpace = THREE.SRGBColorSpace; doku.anisotropy = 8; return doku;
}


/**
 * Gönderdeki kumaş. Dalganın yeri süreyle çarpılarak değil, her karede
 * biriktirilerek bulunur: eskiden esinti değiştikçe geçmişteki bütün süre
 * yeniden çarpılıyor, oyun uzadıkça bayrak çıldırmış gibi hızlanıyordu.
 *
 *   sakin hava : kumaş gönder boyunca sarkar, ucu ağır ağır kıpırdar
 *   esinti     : yarı gerilir, geniş ve yavaş kıvrımlar koşar
 *   fırtına    : yatay gerilir, sık dalgalanır, ucu çırpınır
 */
export class Kumas {
  constructor(geo, g, h, tohum = 0) { Object.assign(this, { geo, g, h }); this.t = geo.attributes.position.array.slice(); this.faz = tohum * 7; this.cirp = 0; this.w = 0.3; this.s = tohum * 31; }
  /** Kumaş düzgün ızgaradır: normal iki komşu farkının çarpımıdır. Üçgen üçgen toplamaktan on kat ucuz. */
  _normal() {
    const { widthSegments: a, heightSegments: b } = this.geo.parameters ?? {}; if (!a || !b) { this.geo.computeVertexNormals(); return; } const P = this.geo.attributes.position.array, N = this.geo.attributes.normal.array, n = a + 1;
    for (let j = 0, i = 0; j <= b; j++) for (let k = 0; k <= a; k++, i += 3) {
      const l = (k ? i - 3 : i), r = (k < a ? i + 3 : i), u = (j ? i - n * 3 : i), d = (j < b ? i + n * 3 : i), ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[u] - P[d], by = P[u + 1] - P[d + 1], bz = P[u + 2] - P[d + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, m = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[i] = x * m; N[i + 1] = y * m; N[i + 2] = z * m;
    }
    this.geo.attributes.normal.needsUpdate = true;
  }
  /** @param {number} ruzgar 0 sakin … 1 fırtına */
  guncelle(dt, ruzgar, nesne) {
    /* uzaktaki kumaş seyrek kurulur: 80 m ötede kıvrımın her karesi seçilmez */
    if (nesne && Kumas.goz) { const e = nesne.matrixWorld.elements, u = Math.hypot(e[12] - Kumas.goz.x, e[14] - Kumas.goz.z); if (u > 420) return; const her = (u > 160 ? 5 : u > 70 ? 3 : u > 25 ? 2 : 1) * (ayarlar.sade ? 2 : 1); this.bir = (this.bir ?? 0) + dt; if ((this.kac = (this.kac ?? 0) + 1) % her) return; dt = this.bir; this.bir = 0; }
    dt = Math.min(dt, 0.1); this.s += dt; const s = this.s, es = ruzgar * (0.78 + 0.22 * Math.sin(s * 0.37) + 0.16 * Math.sin(s * 0.83 + 1.7) + 0.07 * Math.sin(s * 1.9 + 0.4)); this.w += (Math.max(0.02, Math.min(1.1, es)) - this.w) * Math.min(1, dt * 0.9); const w = this.w;
    this.faz = (this.faz + dt * (0.75 + w * 3.4)) % (Math.PI * 200); this.cirp = (this.cirp + dt * (2.2 + w * 7.5)) % (Math.PI * 200);
    const ger = 1 - Math.exp(-w * 4.2), aci = (1 - ger) * 1.34 + 0.05, p = this.geo.attributes.position, T = this.t, G = this.g, H = this.h, gen = (0.10 + 0.34 * Math.sin(Math.min(1, w * 1.7) * Math.PI * 0.62)) * G / 5.4;
    for (let i = 0; i < p.count; i++) {
      const x = Math.max(0, T[i * 3] + G / 2), y = T[i * 3 + 1], u = x / G, v = y / H + 0.5, bag = 1 - Math.exp(-x * 1.7);
      /* sarkma: gönderden uzaklaştıkça açı büyür, alt kenar toplanır */
      const a = aci * (0.35 + 0.65 * u) * (0.86 + 0.22 * v), c = Math.cos(a), n = Math.sin(a), f = x * (1.75 + 0.35 * w) * 5.4 / G - this.faz + v * 0.7;
      const kivrim = (Math.sin(f) + 0.3 * Math.sin(f * 1.87 + v * 1.8 + 0.6)) * gen * bag * Math.pow(u + 0.02, 0.7), cirp = Math.sin(x * 5.2 - this.cirp + v * 3.1) * 0.035 * w * w * u;
      /* sakin havada dikey pileler */
      const pile = Math.sin(v * 9.5 + u * 5 + Math.sin(s * 0.5) * 0.3) * 0.17 * (1 - ger) * bag, kis = Math.abs(Math.cos(f)) * 0.07 * gen * 3 * u;
      p.setXYZ(i, x * c * (1 - kis) - G / 2 + pile * 0.35, y - x * n * (0.92 - 0.2 * (1 - v) * (1 - ger)) + Math.sin(f * 0.9 + 1) * 0.03 * bag * ger, kivrim + cirp + pile + (1 - v) * 0.06 * bag);
    }
    p.needsUpdate = true; this._normal();
  }
}

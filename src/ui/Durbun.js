/* ============================================================
   Durbun.js — DÜRBÜNDEN BAKINCA

   Dört büyütme ve üstünde ekranı dürbünün içi kaplar. Çizgiler
   camın ikinci odağındadır (büyütme değişse de aynı kalır).
   Göz tam eksende durmaz: el sallanınca, ateş edince kenardan
   hilal gibi bir gölge girer. Kenarda cam mavi-kızıl kırılır.
     4x    kızıl ok, altında mesafe merdiveni
     6-10x mil çizgili ince artı, ortası aydınlatmalı
   ============================================================ */
import { el } from '../core/Utils.js';

const C = '#0c0e0c', K = '#e8361c';
const cz = (x1, y1, x2, y2, w = 1, r = C) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${r}" stroke-width="${w}"/>`;
const yz = (x, y, m, b = 11, r = C, a = 'start') => `<text x="${x}" y="${y}" font-size="${b}" fill="${r}" text-anchor="${a}" font-family="Barlow, Arial" font-weight="600">${m}</text>`;
/** 1000 birimlik kare; merkez 0,0; cam yarıçapı 440. */
function merdiven() {
  let s = cz(-440, 0, -150, 0, 5) + cz(150, 0, 440, 0, 5) + cz(-150, 0, -46, 0, 1.6) + cz(46, 0, 150, 0, 1.6) + cz(0, 250, 0, 440, 5) + cz(0, 44, 0, 250, 1.6);
  s += `<path d="M-19 25 L0 0 L19 25" fill="none" stroke="${K}" stroke-width="6" stroke-linejoin="miter"/>`; [[62, 30, 3], [92, 26, 4], [128, 22, 5], [170, 18, 6], [218, 15, 8]].forEach(([y, g, n]) => { s += cz(-g, y, g, y, 2) + yz(g + 8, y + 5, n, 15); });
  for (const q of [-1, 1]) for (let i = 1; i < 5; i++) s += cz(q * (46 + i * 24), -6, q * (46 + i * 24), 6, 1.4); return s;
}
function mil() {
  let s = cz(-440, 0, -236, 0, 6) + cz(236, 0, 440, 0, 6) + cz(0, 236, 0, 440, 6) + cz(0, -440, 0, -270, 6) + cz(-236, 0, -5, 0, 1.6) + cz(5, 0, 236, 0, 1.6) + cz(0, -270, 0, -5, 1.6) + cz(0, 5, 0, 236, 1.6);
  for (let i = 1; i <= 11; i++) { const a = i * 20, g = i % 2 ? 4 : i % 4 ? 7 : 11; for (const q of [-1, 1]) s += cz(q * a, -g, q * a, g, 1.6); s += cz(-g, a, g, a, 1.6); if (i < 9) s += cz(-g * 0.7, -a, g * 0.7, -a, 1); if (i % 4 === 0) s += yz(15, a + 4, i / 2, 12) + yz(a, 26, i / 2, 12, C, 'middle') + yz(-a, 26, i / 2, 12, C, 'middle'); }
  /* rüzgâr noktaları */ for (let r = 4; r <= 10; r += 2) for (let q = 1; q <= r / 2; q++) for (const e of [-1, 1]) s += `<circle cx="${e * q * 20}" cy="${r * 20}" r="1.3" fill="${C}"/>`;
  s += `<circle r="2" fill="${K}"/>` + cz(-13, 0, -5, 0, 1.6, K) + cz(5, 0, 13, 0, 1.6, K) + cz(0, 5, 0, 13, 1.6, K); return s;
}

export class DurbunEkrani {
  constructor() {
    this.kok = el('div', { id: 'durbun', 'aria-hidden': 'true' }); this.kok.innerHTML = `<div class="db-dis"></div><div class="db-cam"></div><div class="db-golge"></div><svg viewBox="-500 -500 1000 1000"><g class="db-cizgi"></g></svg><div class="db-halka"></div><b class="db-oran"></b>`; document.body.append(this.kok);
    this.golge = this.kok.querySelector('.db-golge'); this.cizgi = this.kok.querySelector('.db-cizgi'); this.svg = this.kok.querySelector('svg'); this.oran = this.kok.querySelector('.db-oran'); this.x = this.y = this.t = 0;
  }
  guncelle(h, silah, dt = 0.016) {
    const a = !!h.durbunEkrani; if (a !== this.acik) { this.acik = a; this.kok.classList.toggle('acik', a); if (a) { this.x = 26; this.y = 34; } } if (!a) return; const tip = (silah?.tanim?.buyutme ?? 6) <= 4.5 ? 'merdiven' : 'mil'; if (tip !== this.tip) { this.tip = tip; this.cizgi.innerHTML = tip === 'mil' ? mil() : merdiven(); }
    this.t += dt; const s = silah?.sallanma ?? { x: 0, y: 0 }, tep = Math.min(1, (silah?.geriTepme?.z ?? silah?.tepme ?? 0) * 8), hx = s.x * 900 + Math.sin(this.t * 1.1) * 2.2, hy = s.y * 900 + Math.sin(this.t * 1.7) * 1.8 + tep * 60, k = 1 - Math.exp(-dt * 9); this.x += (Math.max(-90, Math.min(90, hx)) - this.x) * k; this.y += (Math.max(-90, Math.min(90, hy)) - this.y) * k;
    this.golge.style.transform = `translate(calc(-50% + ${this.x.toFixed(1)}px), calc(-50% + ${this.y.toFixed(1)}px))`; const o = `${(h.buyutme ?? 1).toFixed(1).replace('.', ',')}x`; if (this.oran.textContent !== o) this.oran.textContent = o;
  }
}

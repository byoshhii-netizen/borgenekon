/* ============================================================
   Durbun.js — DÜRBÜNDEN BAKINCA

   Dört büyütme ve üstünde ekranı dürbünün içi kaplar. Çizgiler
   camın ikinci odağındadır (büyütme değişse de aynı kalır).
   Göz tam eksende durmaz: el sallanınca, ateş edince kenardan
   hilal gibi bir gölge girer. Kenarda cam mavi-kızıl kırılır.
     4x    kızıl ok, altında mesafe merdiveni
     6-10x mil çizgili ince artı, ortası aydınlatmalı
   Görüntü tüpün içindeki dar dairededir; çevresinde kalın mat
   gövde, vidalar, arkada kalan pahın parıltısı ve altta kundak
   ayağı görünür. Tüpün dışı odak dışıdır (bkz. SonIslem.uDurbun).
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

/** Göze yakın tüp: 1000 birim = ekran yüksekliği. Görüntü yarıçapı 290, gövde 425. */
function tup() {
  const D = Math.PI / 180, k = (a, r) => `${(Math.cos(a * D) * r).toFixed(1)} ${(Math.sin(a * D) * r).toFixed(1)}`, yay = (r, a, b) => `M${k(a, r)} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${k(b, r)}`; let s = `<defs>
    <radialGradient id="dbG" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="430"><stop offset=".655" stop-color="#010202"/><stop offset=".70" stop-color="#0b0d0e"/><stop offset=".735" stop-color="#040505"/><stop offset=".83" stop-color="#07090a"/><stop offset=".925" stop-color="#0d1011"/><stop offset=".955" stop-color="#1c2022"/><stop offset=".975" stop-color="#0a0c0d"/><stop offset="1" stop-color="#030404"/></radialGradient>
    <linearGradient id="dbP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22282b" stop-opacity="0"/><stop offset=".55" stop-color="#5d686c" stop-opacity=".25"/><stop offset=".8" stop-color="#aab6b8" stop-opacity=".85"/><stop offset="1" stop-color="#39403f" stop-opacity=".1"/></linearGradient>
    <linearGradient id="dbU" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f9a9c" stop-opacity=".5"/><stop offset=".3" stop-color="#40484a" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
    <linearGradient id="dbA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050606"/><stop offset=".35" stop-color="#14181a"/><stop offset="1" stop-color="#090b0c"/></linearGradient>
    <linearGradient id="dbR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#07090a"/><stop offset=".12" stop-color="#2b3134"/><stop offset=".2" stop-color="#101314"/><stop offset=".8" stop-color="#0c0f10"/><stop offset=".9" stop-color="#262c2e"/><stop offset="1" stop-color="#050606"/></linearGradient>
    <filter id="dbB1" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.6"/></filter><filter id="dbB2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>`;
  /* ayak ve silahın sırtı: gözden uzak, hafif bulanık */
  s += `<g filter="url(#dbB1)"><path d="M-206 640 L-172 395 L-120 372 L120 372 L172 395 L206 640Z" fill="url(#dbA)"/><path d="M-176 402 l-44 12 l-10 52 l40 12 l22 -10Z M176 402 l44 12 l10 52 l-40 12 l-22 -10Z" fill="#0b0d0e"/><path d="M-214 420 l-6 38 M214 420 l6 38" stroke="#4a5356" stroke-width="3" fill="none"/><path d="M-92 640 L-76 432 L76 432 L92 640Z" fill="url(#dbR)"/>${[446, 470, 494, 522].map((y, i) => `<rect x="${-74 - i * 3}" y="${y}" width="${148 + i * 6}" height="${10 + i * 2}" fill="#020303"/><rect x="${-74 - i * 3}" y="${y - 2}" width="${148 + i * 6}" height="1.6" fill="#5a6467" opacity=".55"/>`).join('')}<circle cx="-146" cy="424" r="11" fill="#1d2224"/><circle cx="146" cy="424" r="11" fill="#1d2224"/><path d="M-152 424 h12 M140 424 h12" stroke="#000" stroke-width="3"/></g>`;
  /* gövde halkası */ s += `<path fill="url(#dbG)" fill-rule="evenodd" filter="url(#dbB1)" d="M-428 0 A428 428 0 1 0 428 0 A428 428 0 1 0 -428 0Z M-296 0 A296 296 0 1 1 296 0 A296 296 0 1 1 -296 0Z"/><path fill="#020303" fill-rule="evenodd" d="M-330 0 A330 330 0 1 0 330 0 A330 330 0 1 0 -330 0Z M-291 0 A291 291 0 1 1 291 0 A291 291 0 1 1 -291 0Z"/>`;
  s += `<path d="${yay(418, 200, 340)}" fill="none" stroke="url(#dbU)" stroke-width="7" filter="url(#dbB1)"/><path d="${yay(322, -38, 118)}" fill="none" stroke="url(#dbP)" stroke-width="15" filter="url(#dbB1)"/><path d="${yay(334, -46, 126)}" fill="none" stroke="#8a9699" stroke-width="1.4" opacity=".5"/><path d="${yay(311, -30, 110)}" fill="none" stroke="#8a9699" stroke-width="1.2" opacity=".35"/>`;
  /* boya dolu çentikler, vidalar */ for (const a of [0, 90, 180, 270]) s += `<path d="M${k(a, 382)} L${k(a, 412)}" stroke="${a === 270 ? '#e4e2d8' : '#8f948f'}" stroke-width="${a === 270 ? 5 : 3}" stroke-linecap="round" opacity=".85"/>`; for (const a of [45, 135, 225, 315]) { const [x, y] = k(a, 377).split(' '); s += `<circle cx="${x}" cy="${y}" r="8" fill="#040505"/><path d="M${+x - 5} ${+y - 4} A7 7 0 0 1 ${+x + 5} ${+y - 4}" stroke="#7a8487" stroke-width="2" fill="none"/>`; }
  for (let i = 0; i < 48; i++) if (i % 12 && (i + 6) % 12) s += `<path d="M${k(i * 7.5, 402)} L${k(i * 7.5, 409)}" stroke="#4a5150" stroke-width="1.5" opacity=".6"/>`; return s;
}

export class DurbunEkrani {
  constructor() {
    this.kok = el('div', { id: 'durbun', 'aria-hidden': 'true' }); this.kok.innerHTML = `<div class="db-ic"><div class="db-cam"></div><svg viewBox="-500 -500 1000 1000"><g class="db-cizgi"></g></svg><div class="db-golge"></div></div><svg class="db-tup" viewBox="-500 -500 1000 1000">${tup()}</svg><b class="db-oran"></b>`; document.body.append(this.kok);
    this.golge = this.kok.querySelector('.db-golge'); this.cizgi = this.kok.querySelector('.db-cizgi'); this.tup = this.kok.querySelector('.db-tup'); this.oran = this.kok.querySelector('.db-oran'); this.x = this.y = this.t = this.tx = this.ty = 0; this.kok.querySelector('.db-ic').style.setProperty('--x', '0px');
  }
  guncelle(h, silah, dt = 0.016) {
    const a = !!h.durbunEkrani; if (a !== this.acik) { this.acik = a; this.kok.classList.toggle('acik', a); if (a) { this.x = 26; this.y = 34; } } if (!a) return; const tip = (silah?.tanim?.buyutme ?? 6) <= 4.5 ? 'merdiven' : 'mil'; if (tip !== this.tip) { this.tip = tip; this.cizgi.innerHTML = tip === 'mil' ? mil() : merdiven(); }
    this.t += dt; const s = silah?.sallanma ?? { x: 0, y: 0 }, tep = Math.min(1, (silah?.geriTepme?.z ?? silah?.tepme ?? 0) * 8), hx = s.x * 900 + Math.sin(this.t * 1.1) * 2.2, hy = s.y * 900 + Math.sin(this.t * 1.7) * 1.8 + tep * 60, k = 1 - Math.exp(-dt * 9); this.x += (Math.max(-90, Math.min(90, hx)) - this.x) * k; this.y += (Math.max(-90, Math.min(90, hy)) - this.y) * k;
    const px = -this.x * 0.12, py = -this.y * 0.12, H = innerHeight || 1; this.tx = px / (innerWidth || 1); this.ty = py / H; this.kok.style.setProperty('--kx', px.toFixed(1) + 'px'); this.kok.style.setProperty('--ky', py.toFixed(1) + 'px'); this.golge.style.transform = `translate(calc(-50% + ${this.x.toFixed(1)}px), calc(-50% + ${this.y.toFixed(1)}px))`; const o = `${(h.buyutme ?? 1).toFixed(1).replace('.', ',')}x`; if (this.oran.textContent !== o) this.oran.textContent = o;
  }
}

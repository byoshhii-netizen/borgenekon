/* ============================================================
   HaritaEtiket.js — HARİTADAKİ KALICI İŞARETLER

   Komutanın haritaya kendi eliyle koyduğu levhalar: tünel ağzı,
   mağara, mayın, hedef, toplanma yeri... Türü, rengi, adı ve notu
   vardır; düzenlenir, taşınır, silinir. Oyundan çıkınca kaybolmaz.
   ============================================================ */
import { tasiX, tasiZ } from '../modes/KayitTasi.js';
import { $, el, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

const ANAHTAR = 'borgenekon.etiket2', PI = Math.PI, EN_COK = 80;
const YAZI = '"Saira Condensed","Bahnschrift","Arial Narrow",sans-serif';
export const ETIKET_RENK = { kirmizi: ['#ff6a55', '#4a150d'], turuncu: ['#ffb14a', '#4a2c08'], sari: ['#e9e07a', '#403c10'], yesil: ['#a9d06b', '#22350f'], mavi: ['#8fd0f5', '#12374d'], beyaz: ['#f1efe4', '#2b2e2a'] };
/** Her simge ±10 birimlik karede çizilir. */
const S = (f, dolu = false) => ({ f, dolu });
export const ETIKET_TUR = {
  isaret: ['İşaret', 'beyaz', S((g) => { g.arc(0, 0, 4.4, 0, 7); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x * 6.2, y * 6.2); g.lineTo(x * 9, y * 9); } })],
  tunel: ['Tünel ağzı', 'turuncu', S((g) => { g.moveTo(-8, 8); g.lineTo(-8, 0); g.arc(0, 0, 8, PI, 0); g.lineTo(8, 8); g.moveTo(-4, 8); g.lineTo(-4, 1); g.arc(0, 1, 4, PI, 0); g.lineTo(4, 8); g.moveTo(-10, 8); g.lineTo(10, 8); })],
  magara: ['Mağara', 'turuncu', S((g) => { g.moveTo(-10, 8); g.lineTo(-6, -3); g.lineTo(-1, -8); g.lineTo(5, -5); g.lineTo(10, 8); g.closePath(); g.moveTo(-4, 8); g.lineTo(-3, 2); g.lineTo(0, -1); g.lineTo(3, 2); g.lineTo(4, 8); })],
  dusman: ['Düşman mevzii', 'kirmizi', S((g) => { g.moveTo(0, -9); g.lineTo(9, 0); g.lineTo(0, 9); g.lineTo(-9, 0); g.closePath(); g.moveTo(-4, -4); g.lineTo(4, 4); g.moveTo(4, -4); g.lineTo(-4, 4); })],
  zirhli: ['Zırhlı', 'kirmizi', S((g) => { g.moveTo(-4, -5); g.lineTo(4, -5); g.arc(4, 0, 5, -PI / 2, PI / 2); g.lineTo(-4, 5); g.arc(-4, 0, 5, PI / 2, -PI / 2); g.moveTo(0, -5); g.lineTo(0, -10); })],
  mayin: ['Mayın', 'kirmizi', S((g) => { g.arc(0, 1, 5, 0, 7); for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.moveTo(Math.cos(a) * 6.4, 1 + Math.sin(a) * 6.4); g.lineTo(Math.cos(a) * 9.4, 1 + Math.sin(a) * 9.4); } })],
  hedef: ['Hedef', 'kirmizi', S((g) => { g.arc(0, 0, 8, 0, 7); g.moveTo(3.6, 0); g.arc(0, 0, 3.6, 0, 7); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x * 6, y * 6); g.lineTo(x * 10.5, y * 10.5); } })],
  dikkat: ['Dikkat', 'sari', S((g) => { g.moveTo(0, -9); g.lineTo(9.5, 7.5); g.lineTo(-9.5, 7.5); g.closePath(); g.moveTo(0, -3.4); g.lineTo(0, 2.2); g.moveTo(0, 4.8); g.lineTo(0, 5); })],
  goz: ['Gözetleme', 'mavi', S((g) => { g.moveTo(-10, 0); g.quadraticCurveTo(0, -9, 10, 0); g.quadraticCurveTo(0, 9, -10, 0); g.moveTo(3, 0); g.arc(0, 0, 3, 0, 7); })],
  toplan: ['Toplanma', 'yesil', S((g) => { g.moveTo(-6, 9); g.lineTo(-6, -9); g.lineTo(8, -5); g.lineTo(-6, -1); })],
  cephane: ['Cephane', 'yesil', S((g) => { for (const x of [-6, 0, 6]) { g.moveTo(x - 2, 8); g.lineTo(x - 2, -3); g.quadraticCurveTo(x - 2, -7, x, -9); g.quadraticCurveTo(x + 2, -7, x + 2, -3); g.lineTo(x + 2, 8); g.closePath(); } })],
  sihhiye: ['Sıhhiye', 'beyaz', S((g) => { g.rect(-9, -7, 18, 14); g.moveTo(0, -4.4); g.lineTo(0, 4.4); g.moveTo(-4.4, 0); g.lineTo(4.4, 0); })],
  ev: ['Yapı', 'mavi', S((g) => { g.moveTo(-9, 0); g.lineTo(0, -8); g.lineTo(9, 0); g.moveTo(-6.5, -2); g.lineTo(-6.5, 8); g.lineTo(6.5, 8); g.lineTo(6.5, -2); g.moveTo(-2, 8); g.lineTo(-2, 2.5); g.lineTo(2, 2.5); g.lineTo(2, 8); })]
};

export function simgeCiz(g, tur, k, renk, kalin = 1.9) { const s = (ETIKET_TUR[tur] ?? ETIKET_TUR.isaret)[2]; g.save(); g.scale(k, k); g.beginPath(); s.f(g); g.lineWidth = kalin; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = renk; g.stroke(); g.restore(); }

/** Levha: kesik köşeli koyu plaka, renkli çerçeve, altında sivri uç; adı yanındaki şeritte. */
export function etiketCiz(g, i, o, k, { yazi = true, don = 0, secili = false, uzak = null } = {}) {
  const T = ETIKET_TUR[i.tur] ?? ETIKET_TUR.isaret, [r, z] = ETIKET_RENK[i.renk] ?? ETIKET_RENK[T[1]], yas = Math.max(0, 1 - (performance.now() - (i.zaman ?? 0)) / 420), b = 1 + yas * 0.5, w = 12.5, y0 = -31;
  g.save(); g.translate(i.x * o, i.z * o); if (don) g.rotate(don); g.scale(k * b, k * b); g.lineJoin = 'miter';
  /* yer izi */ g.fillStyle = 'rgba(4,7,6,.55)'; g.beginPath(); g.ellipse(0, 0, 6.5, 3, 0, 0, 7); g.fill(); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 2.2, 0, 7); g.fill();
  const plaka = (p) => { g.beginPath(); g.moveTo(-w - p + 4, y0 - p); g.lineTo(w + p, y0 - p); g.lineTo(w + p, y0 + 21 + p); g.lineTo(w + p - 4, y0 + 25 + p); g.lineTo(3.4 + p * 0.5, y0 + 25 + p); g.lineTo(0, -1.2 + p); g.lineTo(-3.4 - p * 0.5, y0 + 25 + p); g.lineTo(-w - p, y0 + 25 + p); g.lineTo(-w - p, y0 + 4 - p); g.closePath(); };
  /* ad şeridi */ if (yazi && (i.ad || uzak)) { const ad = i.ad || T[0]; g.font = `700 13px ${YAZI}`; const u = Math.max(g.measureText(ad).width, uzak ? g.measureText(uzak).width * 0.86 : 0) + 17; g.fillStyle = 'rgba(8,13,12,.90)'; g.beginPath(); g.moveTo(w, y0 + 1); g.lineTo(w + u, y0 + 1); g.lineTo(w + u, y0 + (uzak ? 26 : 13)); g.lineTo(w + u - 5, y0 + (uzak ? 31 : 18)); g.lineTo(w, y0 + (uzak ? 31 : 18)); g.closePath(); g.fill(); g.fillStyle = r; g.fillRect(w + u - 2, y0 + 1, 2, uzak ? 25 : 12); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#f3f3ea'; g.fillText(ad, w + 7, y0 + 10); if (uzak) { g.font = `500 11px ${YAZI}`; g.fillStyle = 'rgba(226,232,222,.72)'; g.fillText(uzak, w + 7, y0 + 23.5); } }
  plaka(1.8); g.fillStyle = 'rgba(4,7,6,.85)'; g.fill(); plaka(0); g.fillStyle = z; g.fill(); const s = g.createLinearGradient(0, y0, 0, y0 + 25); s.addColorStop(0, 'rgba(255,255,255,.16)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fill(); g.strokeStyle = r; g.lineWidth = 1.7; g.stroke(); if (secili) { plaka(4.2); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); }
  /* köşe perçinleri */ g.fillStyle = r; g.globalAlpha = 0.6; for (const [x, y] of [[w - 2.6, y0 + 2.8], [-w + 2.6, y0 + 22.2]]) { g.beginPath(); g.arc(x, y, 0.95, 0, 7); g.fill(); } g.globalAlpha = 1; g.translate(0, y0 + 12.5); simgeCiz(g, i.tur, 0.86, r); g.restore();
}

export class Etiketler {
  constructor(harita) { this.h = harita; this.L = harita.isaretler; this.yukle(); this._kur(); }
  yukle() { let v = []; try { const y = localStorage.getItem(ANAHTAR); v = JSON.parse(y ?? localStorage.getItem('borgenekon.etiket') ?? '[]'); if (y === null) for (const e of v) { e.x = tasiX(e.x); e.z = tasiZ(e.z); } } catch { v = []; } this.L.length = 0; for (const e of Array.isArray(v) ? v.slice(0, EN_COK) : []) if (Number.isFinite(e?.x) && Number.isFinite(e?.z)) this.L.push({ x: e.x, z: e.z, tur: ETIKET_TUR[e.t] ? e.t : 'isaret', renk: ETIKET_RENK[e.r] ? e.r : 'beyaz', ad: String(e.a ?? '').slice(0, 26), not: String(e.n ?? '').slice(0, 160), zaman: -1e4 }); }
  sakla() { try { localStorage.setItem(ANAHTAR, JSON.stringify(this.L.map((e) => ({ x: Math.round(e.x * 10) / 10, z: Math.round(e.z * 10) / 10, t: e.tur, r: e.renk, a: e.ad, n: e.not })))); } catch { /* yer yoksa bu oturumda kalır */ } }
  sifirla() { this.L.length = 0; this.kapat(); this.sakla(); }
  ekle(x, z, ek = {}) { const tur = ek.tur ?? this.sonTur ?? 'isaret', e = { x, z, tur, renk: ek.renk ?? ETIKET_TUR[tur][1], ad: ek.ad ?? '', not: ek.not ?? '', zaman: performance.now() }; if (this.L.length >= EN_COK) this.L.shift(); this.L.push(e); this.sakla(); return e; }
  sil(e) { const i = this.L.indexOf(e); if (i >= 0) this.L.splice(i, 1); if (this.acik === e) this.kapat(); this.sakla(); }
  /** İmlecin altındaki levha (gövdesi ya da ucu). */
  bul(ev) {
    const h = this.h, k = h.buyukTuval.getBoundingClientRect(), c = h._css(k), o = h._buyukOlcek() * c; let en = null, u = 1e9; for (const e of this.L) { const x = ev.clientX - (k.left + k.width / 2 + (e.x - h.merkez.x) * o), y = ev.clientY - (k.top + k.height / 2 + (e.z - h.merkez.y) * o); if (Math.abs(x) < 16 * c && y > -34 * c && y < 6 * c) { const d = x * x + (y + 16 * c) ** 2; if (d < u) { u = d; en = e; } } } return en;
  }

  /* ---------------- düzenleme kartı ---------------- */
  _kur() {
    const K = this.kart = el('div', { class: 'he-kart gizli', role: 'dialog', 'aria-label': 'İşareti düzenle' }); K.addEventListener('mousedown', (e) => e.stopPropagation()); K.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); this.kapat(); } }); K.addEventListener('keyup', (e) => e.stopPropagation());
    this.ad = el('input', { type: 'text', maxlength: '26', placeholder: 'Ad ver', spellcheck: 'false', 'aria-label': 'Adı' }); this.nt = el('textarea', { maxlength: '160', rows: '2', placeholder: 'Not', spellcheck: 'false', 'aria-label': 'Not' }); this.ad.addEventListener('input', () => { if (this.acik) { this.acik.ad = this.ad.value; this.sakla(); } }); this.nt.addEventListener('input', () => { if (this.acik) { this.acik.not = this.nt.value; this.sakla(); } });
    this.turler = el('div', { class: 'he-tur' }, ...Object.entries(ETIKET_TUR).map(([k, [ad]]) => { const c = el('canvas', { width: 60, height: 60 }), g = c.getContext('2d'); g.translate(30, 30); simgeCiz(g, k, 2.1, '#eef1e8', 1.8); return el('button', { type: 'button', 'data-t': k, title: ad, 'aria-label': ad, onClick: () => { if (!this.acik) return; this.acik.tur = this.sonTur = k; this.acik.renk = ETIKET_TUR[k][1]; this._yaz(); this.sakla(); ses.arayuz('gez'); } }, c); }));
    this.renkler = el('div', { class: 'he-renk' }, ...Object.entries(ETIKET_RENK).map(([k, [r]]) => el('button', { type: 'button', 'data-r': k, 'aria-label': k, style: `--r:${r}`, onClick: () => { if (!this.acik) return; this.acik.renk = k; this._yaz(); this.sakla(); ses.arayuz('gez'); } })));
    this.yer = el('span', {}); K.append(el('header', {}, this.basTur = el('b', {}), this.yer), this.ad, this.turler, this.renkler, this.nt, el('footer', {}, el('button', { type: 'button', class: 'he-tasi', metin: 'Taşı', onClick: () => { this.tasinan = this.acik; this.kapat(false); this.h.buyukTuval.classList.add('isaret-modu'); ses.arayuz('gez'); } }), el('button', { type: 'button', class: 'he-sil', metin: 'Sil', onClick: () => { this.sil(this.acik); ses.arayuz('geri'); } }), el('button', { type: 'button', class: 'he-tamam', metin: 'Tamam', onClick: () => { this.kapat(); ses.arayuz('sec'); } }))); $('#buyuk-harita')?.append(K);
  }
  ac(e, ev) {
    this.acik = e; this.ad.value = e.ad; this.nt.value = e.not; this._yaz(); const K = this.kart; K.classList.remove('gizli'); const d = K.offsetParent?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth, height: innerHeight }, s = d.width / (K.offsetParent?.clientWidth || d.width), W = d.width / s, H = d.height / s, x = (ev.clientX - d.left) / s, y = (ev.clientY - d.top) / s, w = K.offsetWidth, h = K.offsetHeight; K.style.left = kistir(x + 30 + w > W - 12 ? x - w - 30 : x + 30, 12, W - w - 12) + 'px'; K.style.top = kistir(y - 60, 12, H - h - 12) + 'px'; setTimeout(() => this.ad.focus({ preventScroll: true }), 30);
  }
  _yaz() { const e = this.acik; this.basTur.textContent = ETIKET_TUR[e.tur][0]; this.yer.textContent = this.h._izgaraReferansi(e.x, e.z); for (const b of this.turler.children) b.classList.toggle('aktif', b.dataset.t === e.tur); for (const b of this.renkler.children) b.classList.toggle('aktif', b.dataset.r === e.renk); this.kart.style.setProperty('--r', ETIKET_RENK[e.renk][0]); }
  kapat() { this.kart.classList.add('gizli'); if (this.kart.contains(document.activeElement)) document.activeElement.blur(); this.acik = null; }
}

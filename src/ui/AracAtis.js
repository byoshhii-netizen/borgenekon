/* ============================================================
   AracAtis.js — KURULU FÜZE ARACININ HEDEF EKRANI

   Haritaya bas, ATEŞLE. Solda kurulu araçlar, sağda bilinen
   hedefler. Atış masasıyla aynı kabı ve aynı biçemi kullanır.
   ============================================================ */
import { $, el, katmanGoster, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

const D = (metin, f, sinif = '', ek = {}) => el('button', { type: 'button', class: sinif, metin, onClick: f, ...ek });

export class AracAtis {
  constructor() { this.kok = $('#fuze-masasi'); this.acik = false; this.olaylar = {}; this.gor = { x: 0, z: -200, o: 1.3 }; this.hedef = null; this.izle = true; this._hr = (e) => this._surukle(e); this._br = (e) => this._birakti(e); this._ts = (e) => this._tusla(e); }
  ac(cephe, arac) {
    if (this.acik) return; this.c = cephe; this.Y = cephe.fuzeAraclari; this.a = arac; this.acik = true; this._kur(); katmanGoster(this.kok, true); this.gor.x = kistir(arac.p.x, -100, 100); this.gor.z = arac.p.z - 150; this.gor.o = arac.T.fuze.menzil > 900 ? 0.6 : 1.2; window.addEventListener('mousemove', this._hr); window.addEventListener('mouseup', this._br); window.addEventListener('keydown', this._ts, true); ses.arayuz('ac'); this._yaz();
  }
  kapat() { if (!this.acik) return; this.acik = false; this.sur = null; katmanGoster(this.kok, false); window.removeEventListener('mousemove', this._hr); window.removeEventListener('mouseup', this._br); window.removeEventListener('keydown', this._ts, true); if (this.kok.contains(document.activeElement)) document.activeElement.blur?.(); ses.arayuz('geri'); this.olaylar.kapandi?.(); }
  _kur() {
    this.sol = el('div', { class: 'fm-liste fa-liste' }); this.sag = el('div', { class: 'fm-sag' }); this.tuval = el('canvas'); this.ip = el('p', { class: 'ot-ipucu' }); const git = (x, z, o) => () => { this.gor = { x, z, o }; ses.arayuz('gez'); };
    this.tuval.addEventListener('mousedown', (e) => { e.preventDefault(); this.sur = { x: e.clientX, y: e.clientY, oynadi: false }; }); this.tuval.addEventListener('contextmenu', (e) => e.preventDefault()); this.tuval.addEventListener('wheel', (e) => { e.preventDefault(); const a = this._yer(e); this.gor.o = kistir(this.gor.o * (e.deltaY < 0 ? 1.17 : 0.855), 0.22, 11); const b = this._yer(e); this.gor.x += a.x - b.x; this.gor.z += a.z - b.z; }, { passive: false });
    this.kok.replaceChildren(el('header', { class: 'ot-ust' }, el('h2', { metin: 'Hedef göster' }), this.durum = el('div', { class: 'ot-durum' }), D('Kapat', () => this.kapat(), 'ot-kapat')), this.sol, el('section', { class: 'ot-orta' }, this.tuval, el('nav', { class: 'ot-yerler' }, D('Araç', () => { this.gor = { x: this.a.p.x, z: this.a.p.z, o: 3 }; ses.arayuz('gez'); }), D('Hat', git(0, 10, 2.6)), D('Geçit', git(0, -230, 1.8)), D('Drenova', git(0, -1210, 1.2)), D('Uçuş üssü', git(0, -1320, 2))), this.ip), this.sag);
  }
  _yaz() {
    if (!this.acik) return; const L = this.Y.kurulular.filter((a) => a.T.fuze.k !== 'gokboru'), a = this.a, T = a.T.fuze, h = this.hedef, u = h ? Math.hypot(h.x - a.p.x, h.z - a.p.z) : null, f = this.Y.hal(a), engel = h ? this.Y.engel(a, h.x, h.z, false) : 'Haritadan bir hedef seç.', dikkat = h && !engel ? this.Y.engel(a, h.x, h.z) : null, hazir = !f.is && f.kalan > 0;
    this.sol.replaceChildren(...L.map((q) => el('button', { type: 'button', class: q === a ? 'aktif' : '', onClick: () => { this.a = q; ses.arayuz('gez'); this._yaz(); } }, el('b', { metin: this.Y.ad(q) }), el('small', { metin: this.Y.metin(q) }))));
    const S = this.c.dunya.ulke?.tesisler.filter((t) => t.can > 0 && t.can < 1e8).map((t) => [t.ad, t.konum]) ?? []; S.unshift(['MAREŞALLİK', { x: 0, z: -1186 }]); const d = this.c.dalgalar.aktifDusmanlar.filter((q) => q.canli && !q.garnizon); if (d.length) { let x = 0, z = 0; for (const q of d) { x += q.konum.x; z += q.konum.z; } S.unshift(['DÜŞMAN KALABALIĞI', { x: x / d.length, z: z / d.length }]); }
    this.sag.replaceChildren(el('span', { class: 'kn-ust', metin: T.adet > 1 ? 'Çoklu roket' : 'Balistik füze' }), el('h3', { metin: a.T.ad }), el('p', { metin: T.tanim }), el('dl', { class: 'kn-kunye' }, ...[['Menzil', T.menzil > 2300 ? 'Bütün harita' : `${T.menzil} m`], ['Tesir alanı', `${this.Y.R(a)} m`], ['Yüklü', `${f.kalan}, yedekte ${f.yedek}`], ...(u ? [['Uzaklık', `${Math.round(u)} m`]] : [])].map(([k, v]) => el('div', {}, el('dt', { metin: k }), el('dd', { metin: v })))),
      el('p', { class: 'fm-not' + (engel ? ' kotu' : dikkat ? ' uyari' : ''), metin: engel ?? dikkat ?? 'Hedef uygun.' }), el('div', { class: 'fm-ates' }, D(hazir ? 'ATEŞLE' : this.Y.metin(a), () => this._ates(), 'dugme birincil', { disabled: !hazir || !!engel }), el('label', {}, [Object.assign(el('input', { type: 'checkbox' }), { checked: this.izle, onchange: (e) => { this.izle = e.target.checked; } }), 'Füzeyi izle'])),
      el('h4', { metin: 'Bilinen hedefler' }), el('div', { class: 'fa-hedef' }, ...S.map(([ad, p]) => D(ad.toLocaleLowerCase('tr-TR').replace(/^./, (q) => q.toLocaleUpperCase('tr-TR')), () => { this.hedef = { x: p.x, z: p.z }; this.gor.x = p.x; this.gor.z = p.z; ses.arayuz('sec'); this._yaz(); }))));
    this.ip.textContent = h ? `Hedef ${this.c.harita._izgaraReferansi(h.x, h.z)} karesi` : 'Vurulacak yere bas';
  }
  _ates() { const h = this.hedef; if (!h) return; const e = this.Y.ates(this.a, h.x, h.z, { izle: this.izle }); if (e) { ses.arayuz('hata'); this.ip.textContent = e; return; } ses.arayuz('sec'); if (this.izle) this.kapat(); else this._yaz(); }
  _yer(e) { const r = this.tuval.getBoundingClientRect(); return { x: this.gor.x + (e.clientX - r.left - r.width / 2) / this.gor.o, z: this.gor.z + (e.clientY - r.top - r.height / 2) / this.gor.o }; }
  _surukle(e) { this.imlec = e.target === this.tuval ? this._yer(e) : null; const s = this.sur; if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (!s.oynadi && Math.hypot(dx, dy) < 5) return; s.oynadi = true; this.gor.x = kistir(this.gor.x - dx / this.gor.o, -1530, 290); this.gor.z = kistir(this.gor.z - dy / this.gor.o, -1530, 540); s.x = e.clientX; s.y = e.clientY; }
  _birakti(e) { const s = this.sur; this.sur = null; if (!s || s.oynadi || e.target !== this.tuval) return; this.hedef = this._yer(e); ses.arayuz('sec'); this._yaz(); }
  _tusla(e) { if (e.code === 'Escape' || e.code === 'KeyH') { e.preventDefault(); e.stopImmediatePropagation(); this.kapat(); } else if (e.code === 'Enter') { e.preventDefault(); this._ates(); } e.stopPropagation(); }
  guncelle(dt) {
    if (!this.acik) return; if (!this.a.canli) { this.kapat(); return; } if ((this._s = (this._s ?? 0) - dt) <= 0) { this._s = 0.4; const im = this.Y.kurulular.length + this.Y.metin(this.a); if (im !== this._im) { this._im = im; this._yaz(); } this.durum.textContent = `${this.c.dunya.zaman?.saatMetni ?? ''}   ${this.c.dusmanFuze?.ucan.length ? 'Havada düşman füzesi var' : 'Hava sahası temiz'}`; } if ((this._cs = (this._cs ?? 0) - dt) > 0) return; this._cs = 1 / 30;
    const T = this.tuval, k = Math.min(devicePixelRatio || 1, 2), W = Math.round(T.clientWidth * k), H = Math.round(T.clientHeight * k); if (!W) return; if (T.width !== W || T.height !== H) { T.width = W; T.height = H; } const g = T.getContext('2d'), o = this.gor.o * k; this.c.harita.tabloCiz(g, W, H, { x: this.gor.x, z: this.gor.z, olcek: o, dpr: k, dusman: this.c.dalgalar.aktifDusmanlar, sade: true }); g.save(); g.translate(W / 2 - this.gor.x * o, H / 2 - this.gor.z * o); const a = this.a, R = this.Y.R(a);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.6 * k; g.setLineDash([10 * k, 8 * k]); g.beginPath(); g.arc(a.p.x * o, a.p.z * o, a.T.fuze.menzil * o, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = '#c7d88a'; g.strokeStyle = '#0b0e0c'; g.lineWidth = 2 * k; g.beginPath(); g.rect(a.p.x * o - 7 * k, a.p.z * o - 7 * k, 14 * k, 14 * k); g.fill(); g.stroke();
    for (const [p, al] of [[this.imlec, 0.5], [this.hedef, 1]]) { if (!p) continue; g.globalAlpha = al; g.strokeStyle = '#ff6a4e'; g.lineWidth = 2.6 * k; g.beginPath(); g.arc(p.x * o, p.z * o, Math.max(R * o, 9 * k), 0, 7); g.stroke(); g.beginPath(); for (const [x, y] of [[1, 0], [0, 1]]) { g.moveTo((p.x * o) - x * 13 * k, (p.z * o) - y * 13 * k); g.lineTo((p.x * o) + x * 13 * k, (p.z * o) + y * 13 * k); } g.stroke(); if (al === 1) { g.globalAlpha = 0.7; g.setLineDash([6 * k, 6 * k]); g.beginPath(); g.moveTo(a.p.x * o, a.p.z * o); g.lineTo(p.x * o, p.z * o); g.stroke(); g.setLineDash([]); } } g.restore();
  }
}

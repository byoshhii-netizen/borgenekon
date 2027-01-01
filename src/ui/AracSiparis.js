/* ============================================================
   AracSiparis.js — GARAJDAN ARAÇ SİPARİŞİ

   Solda tesisin yaptığı araçlar, ortada seçilenin fotoğrafı ve
   ölçüleri, altta garajın yerleri: hangisi dolu, hangisine ne
   geliyor. Fotoğraflar oyundaki aracın kendisidir
   (assets/araclar/<tip>.webp).
   ============================================================ */
import { el, katmanGoster } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ARACLAR } from '../entities/AracModel.js';
import { kapasite } from '../entities/Koltuklar.js';
import { URETIM, URETIM_SIRASI } from '../modes/AracUretim.js';

const foto = (t) => `assets/araclar/${t}.webp`;
const silah = (T) => T.fuze ? 'Füze' : T.roket ? 'Çok namlulu roket' : T.obus ? '155 mm obüs' : T.oto ? '25 mm otomatik top' : T.tur === 'tank' ? '120 mm top, makineli' : T.mg?.patlar ? '30 mm otomatik top' : T.mg || T === ARACLAR.cip ? '12,7 mm makineli' : 'Yok';

export class AracSiparis {
  constructor() { this.kok = el('div', { id: 'arac-siparis', class: 'katman', role: 'dialog', 'aria-label': 'Araç siparişi' }); document.body.append(this.kok); this.acik = false; this.olaylar = {}; this.sec = 'kalkan'; this._ts = (e) => { if (e.code === 'Escape' || e.code === 'KeyF') { e.preventDefault(); e.stopPropagation(); this.kapat(); } }; }
  ac(cephe) { if (this.acik) return; this.c = cephe; this.U = cephe.aracUretim; this.acik = true; this._kur(); katmanGoster(this.kok, true); window.addEventListener('keydown', this._ts, true); this._t = setInterval(() => this._canli(), 500); ses.arayuz('ac'); }
  kapat() { if (!this.acik) return; this.acik = false; clearInterval(this._t); katmanGoster(this.kok, false); window.removeEventListener('keydown', this._ts, true); if (this.kok.contains(document.activeElement)) document.activeElement.blur?.(); ses.arayuz('geri'); this.olaylar.kapandi?.(); }
  _kur() {
    this.mesaj = el('p', { class: 'as-mesaj', 'aria-live': 'polite' }); this.durum = el('span', { class: 'as-durum' }); this.liste = el('nav', { class: 'as-liste', 'aria-label': 'Araçlar' }); this.orta = el('section', { class: 'as-arac' }); this.yer = el('ol', { class: 'as-yerler' });
    this.kok.replaceChildren(el('header', {}, el('h2', { metin: 'Araç siparişi' }), this.durum, el('button', { type: 'button', class: 'as-kapat', metin: 'Kapat', onClick: () => this.kapat() })), this.liste, this.orta, el('section', { class: 'as-garaj' }, el('h3', { metin: 'Garajın yerleri' }), this.yer)); this._listeYaz(); this._aracYaz(); this._canli(true);
  }
  _listeYaz() { let s = null; this.liste.replaceChildren(...URETIM_SIRASI.flatMap((t) => { const T = ARACLAR[t], u = URETIM[t], b = el('button', { type: 'button', class: t === this.sec ? 'aktif' : '', onClick: () => { this.sec = t; this.mesaj.textContent = ''; ses.arayuz('gez'); this._listeYaz(); this._aracYaz(); } }, el('img', { src: foto(t + '-k'), alt: '', loading: 'eager', decoding: 'async' }), el('b', { metin: T.ad }), el('small', { metin: `${u.t} sn` })); if (u.s === s) return [b]; s = u.s; return [el('h3', { metin: s }), b]; })); }
  _aracYaz() {
    const t = this.sec, T = ARACLAR[t], u = URETIM[t], kap = kapasite({ T, tip: t }), sat = (a, b, o = null) => el('div', {}, el('dt', { metin: a }), el('dd', { metin: b }), o === null ? null : el('i', {}, el('u', { stil: { width: `${Math.round(Math.min(1, o) * 100)}%` } })));
    this.dugme = el('button', { type: 'button', class: 'as-ver', metin: 'Sipariş ver', onClick: () => { const h = this.U.siparis(t); if (h) { ses.arayuz('hata'); this.mesaj.className = 'as-mesaj kotu'; this.mesaj.textContent = h; } else { ses.arayuz('sec'); this.mesaj.className = 'as-mesaj'; this.mesaj.textContent = `${T.ad} üretime alındı. Bitince garaja kendi gelecek.`; } this._canli(true); } });
    this.orta.replaceChildren(el('img', { class: 'as-foto', src: foto(t), alt: T.ad }), el('div', { class: 'as-bilgi' }, el('h3', { metin: T.ad }), el('p', { metin: u.a }), el('dl', {}, sat('Dayanıklılık', String(T.can), T.can / 1500), sat('Hız', `${Math.round(T.hiz * 3.6)} km/sa`, T.hiz / 30), sat('Asker', `${kap} kişi`, kap / 17), sat('Silah', silah(T)), sat('Üretim', `${u.t} saniye`)), this.dugme, this.mesaj));
  }
  _canli(zorla = false) {
    if (!this.acik) return; const U = this.U, S = { yapiliyor: 0, yolda: 1, sirada: 2, bos: 3, bekler: 4, dolu: 5 }, L = U.yerler().sort((a, b) => S[a.hal] - S[b.hal] || a.no - b.no), im = L.map((q) => q.hal + q.metin + Math.round((q.oran ?? 0) * 50)).join(); const b = L.filter((q) => q.hal === 'bos').length; this.durum.textContent = !U.calisir ? 'Tesis yıkık, üretim durdu' : U.is ? `Tesis çalışıyor: ${ARACLAR[U.is.tip].ad}` : b ? `Tesis boşta, garajda ${b} boş yer var` : 'Tesis boşta, garaj dolu'; if (!zorla && im === this._im) return; this._im = im;
    this.yer.replaceChildren(...L.map((q) => el('li', { class: q.hal }, q.tip ? el('img', { src: foto(q.tip + '-k'), alt: '' }) : el('span', { class: 'as-bos', 'aria-hidden': 'true' }), el('b', { metin: q.tip ? ARACLAR[q.tip].ad : 'Boş yer' }), el('small', { metin: q.metin }), q.hal === 'yapiliyor' ? el('i', {}, el('u', { stil: { width: `${Math.round(q.oran * 100)}%` } })) : null, q.hal === 'sirada' && !q.is.oto ? el('button', { type: 'button', metin: 'Vazgeç', onClick: () => { U.vazgec(q.is); ses.arayuz('geri'); this._canli(true); } }) : null)));
  }
}

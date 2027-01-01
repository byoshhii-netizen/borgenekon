/* ============================================================
   SicilKarti.js — ASKERİN SİCİLİ VE TERFİ

   Emir listesinden (F) açılır. Rütbe işareti, sicil dökümü,
   bir üst rütbeye kalan yol ve terfi düğmesi. Teklif kabul de
   edilir, geri de çevrilir; karar sicile bağlıdır.
     Enter / 1  terfi ettir     F / Esc  kapat
   ============================================================ */
import { el, katmanGoster } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { rutbeDurumu, rutbeIsareti, SINIFLAR, RUTBELER } from '../entities/Rutbeler.js';

const isaret = (r, sinif = '') => { const d = el('div', { class: 'sc-isaret ' + sinif }); d.innerHTML = rutbeIsareti(r); return d; };
const sure = (s) => (s < 60 ? 'yeni geldi' : s < 3600 ? `${Math.round(s / 60)} dakika` : `${(s / 3600).toFixed(1).replace('.', ',')} saat`);

export class SicilKarti {
  constructor(c) { this.c = c; this.acik = false; this._tus = (e) => this._tusla(e); }
  _kur() { if (this.kok) return; this.kok = el('div', { id: 'sicil-karti', class: 'katman emir-katman' }); this.kok.addEventListener('mousedown', (e) => { if (e.target === this.kok) this.kapat(); e.stopPropagation(); }); this.kok.addEventListener('click', (e) => e.stopPropagation()); document.getElementById('emir-carki').after(this.kok); }
  ac(a) { if (!a?.sicil || this.acik) return false; this._kur(); this.a = a; this.acik = true; this.sonuc = null; this._ciz(); katmanGoster(this.kok, true); window.addEventListener('keydown', this._tus, true); this.c.girdi.kilidiBirak(); ses.arayuz('gez'); return true; }
  kapat() { if (!this.acik) return; this.acik = false; this.a = null; katmanGoster(this.kok, false); window.removeEventListener('keydown', this._tus, true); this.kapandi?.(); }
  _tusla(e) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyF') { ses.arayuz('geri'); this.kapat(); } else if (e.code === 'Enter' || e.code === 'Digit1' || e.code === 'NumpadEnter') this._teklif(); }
  _teklif() { const d = rutbeDurumu(this.a); if (!d.n || (!this.c.ictima?.hakVar && (d.bek || d.red || !d.sans))) { ses.arayuz('hata'); return; } this.sonuc = this.c.terfiEt(this.a); ses.arayuz(this.sonuc.oldu ? 'satinAlma' : 'hata'); this._ciz(); }
  _ciz() {
    const a = this.a, d = rutbeDurumu(a), s = a.sicil, S = (b, v) => el('div', { class: 'sc-veri' }, el('b', { metin: String(v) }), el('span', { metin: b })), hak = !!this.c.ictima?.hakVar, acik = d.n && (hak || (!d.bek && !d.red && d.sans > 0));
    const yol = el('i'); yol.style.width = Math.round(d.oran * 100) + '%';
    const dug = el('button', { type: 'button', class: 'sc-dugme' + (acik ? '' : ' kapali'), metin: !d.n ? 'En üst rütbede' : d.sans === 1 || hak ? `${d.n.ad} yap` : `${d.n.ad} için teklif et` }); dug.addEventListener('click', () => this._teklif());
    const kapa = el('button', { type: 'button', class: 'emir-kapat', metin: 'ESC' }); kapa.addEventListener('click', () => this.kapat());
    this.kok.replaceChildren(el('div', { class: 'emir-pencere sicil', role: 'dialog', 'aria-modal': 'true' },
      el('header', { class: 'emir-ust' }, el('span', { class: 'emir-rutbe', metin: 'SİCİL' }), el('b', { metin: a.ad.slice(a.ad.startsWith(a.kimlik.rutbe.kisa) ? a.kimlik.rutbe.kisa.length + 1 : 0) }), el('small', { metin: `${SINIFLAR[d.r.s]} · ${a.sinifAdi ?? ''}` }), kapa),
      el('div', { class: 'sc-ust' }, el('div', { class: 'sc-r' }, isaret(d.r), el('b', { metin: d.r.ad }), el('span', { metin: `${d.r.sira} / ${RUTBELER.length}` })), el('div', { class: 'sc-ok', metin: '›' }), d.n ? el('div', { class: 'sc-r sonraki' }, isaret(d.n), el('b', { metin: d.n.ad }), el('span', { metin: `${d.n.p} puan` })) : el('div', { class: 'sc-r' })),
      el('div', { class: 'sc-yol' }, el('div', { class: 'sc-cubuk' }, yol), el('p', { metin: d.n ? `Sicil puanı ${d.p}` : `Sicil puanı ${d.p}` })),
      el('div', { class: 'sc-veriler' }, S('düşman', s.oldurme), S('görev süresi', sure(s.sure)), S('baskın', s.baskin), S('kurtardığı', s.kurtarma), S('yaralanma', s.yara), S('terfi', s.say)),
      el('p', { class: 'sc-not' + (this.sonuc ? (this.sonuc.oldu ? ' iyi' : ' kotu') : ''), metin: this.sonuc ? (this.sonuc.oldu ? `Terfi onaylandı: ${d.r.ad}. Yeni üniforması birkaç dakikaya gelir.` : this.sonuc.sebep) : d.n && d.eksik && d.sans > 0 && !d.bek && !d.red ? `${d.sebep} Yine de teklif edebilirsin; geri de çevirebilirler.` : hak && d.n ? `Paşa takdiri: bugün ${3 - this.c.ictima.bugun} terfi hakkın var, geri çevrilmez.` : d.sebep }), this.c.ajanlar ? el('p', { class: 'sc-not', metin: `Memleketi ${this.c.ajanlar.memleket(a)}, künye no ${a.kimlik.sicil}` }) : null, a._suc ? el('p', { class: 'sc-not kotu', metin: `Şikâyet: ${a._suc.metin}` }) : null, dug));
  }
}

/* ============================================================
   AdSor.js — BİR ŞEYE AD VERMEK

   Levha, cadde, tünel: oyuncu yazar, Enter ile onaylar.
   ============================================================ */
import { el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun, DURUM } from '../core/GameState.js';

/** @returns {Promise<string|null>} vazgeçilirse null */
export function adSor(cephe, { baslik, deger = '', ornek = '', enCok = 28, not = '' }) {
  return new Promise((bitti) => {
    cephe.girdi.kilidiBirak(); cephe.girdi.sustur = true; const g = el('input', { type: 'text', maxlength: String(enCok), value: deger, placeholder: ornek, spellcheck: 'false', 'aria-label': baslik }), son = (v) => { k.remove(); cephe.girdi.sustur = false; ses.arayuz(v === null ? 'geri' : 'sec'); if (cephe.aktif && !cephe.bitti && oyun.durum === DURUM.OYUN) cephe.girdi.kilitle(); bitti(v); };
    const k = el('div', { class: 'ad-sor', role: 'dialog', 'aria-label': baslik }, el('form', { onSubmit: (e) => { e.preventDefault(); son(g.value.trim()); } }, el('h3', { metin: baslik }), g, not ? el('p', { metin: not }) : '', el('div', {}, el('button', { type: 'button', metin: 'Vazgeç', onClick: () => son(null) }), el('button', { type: 'submit', class: 'ana', metin: 'Tamam' })))); g.value = deger;
    k.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); son(null); } }); k.addEventListener('keyup', (e) => e.stopPropagation()); document.body.append(k); ses.arayuz('ac'); setTimeout(() => { g.focus(); g.select(); }, 40);
  });
}

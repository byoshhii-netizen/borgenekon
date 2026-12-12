/* ============================================================
   BORGENEKON — emir listesi

   Bir askerin yanında bir süre durup F'ye basınca açılır.
   Emirler askerin durumuna göre değişir; rakam tuşlarıyla,
   tıklayarak ya da yön tuşu + Enter ile seçilir. ESC / F kapatır.

   Menü açıkken bütün klavye ve fare olayları burada yakalanır:
   eskiden menü içindeki bir tıklama fare kilidini düşürüyor,
   bu da ESC menüsünün (duraklatma) açılmasına yol açıyordu.
   ============================================================ */

import { $, el, katmanGoster } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { emirListesi } from '../entities/Orders.js';

export class EmirCarki {
  constructor() {
    this.kok = $('#emir-carki');
    this.liste = $('#emir-liste');
    this.baslik = $('#emir-asker-adi');
    this.altBilgi = $('#emir-asker-durum');
    this.acik = false;
    this.asker = null;
    this.secili = 0;
    this.emirler = [];
    this.olaylar = {};        // { secildi(emir, asker), kapandi() }

    this.kok?.addEventListener('mousedown', (ev) => {
      /* Yalnızca boşluğa tıklanınca kapan; kutunun içine
         tıklamak menüyü kapatmasın. */
      if (ev.target === this.kok) this.kapat();
      ev.stopPropagation();
    });
    this.kok?.addEventListener('click', (ev) => ev.stopPropagation());
    $('#emir-kapat')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.kapat();
    });
    this._tus = (ev) => this._tusIsle(ev);
  }

  ac(asker) {
    if (this.acik || !asker) return false;
    this.emirler = emirListesi(asker);
    if (!this.emirler.length) return false;
    this.acik = true;
    this.asker = asker;
    this.secili = 0;
    this.baslik.textContent = (asker.ad ?? 'ASKER').toUpperCase();
    if (this.altBilgi) {
      this.altBilgi.textContent = `${asker.rutbeAdi ?? ''} · ${asker.durumMetni ?? ''}`;
    }
    this._ciz();
    katmanGoster(this.kok, true);
    window.addEventListener('keydown', this._tus, true);
    ses.arayuz('gez');
    return true;
  }

  kapat() {
    if (!this.acik) return;
    this.acik = false;
    this.asker = null;
    katmanGoster(this.kok, false);
    window.removeEventListener('keydown', this._tus, true);
    this.olaylar.kapandi?.();
  }

  _ciz() {
    this.liste.replaceChildren();
    this.emirler.forEach((e, i) => {
      const satir = el('button', {
        class: 'emir-ogesi' + (i === this.secili ? ' secili' : ''),
        type: 'button'
      },
        el('span', { class: 'emir-no', metin: String(i + 1) }),
        el('span', { class: 'emir-metin' },
          el('b', { metin: e.ad }),
          el('i', { metin: e.ipucu })
        ),
        e.isaret ? el('span', { class: 'emir-rozet', metin: 'İŞARETLE' }) : null
      );
      satir.style.setProperty('--emir-renk', e.renk);
      satir.addEventListener('mouseenter', () => {
        if (this.secili === i) return;
        this.secili = i; this._vurgula();
      });
      satir.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this._sec(i);
      });
      this.liste.append(satir);
    });
  }

  _vurgula() {
    [...this.liste.children].forEach((c, i) =>
      c.classList.toggle('secili', i === this.secili));
  }

  _sec(i) {
    const emir = this.emirler[i];
    if (!emir) return;
    const asker = this.asker;
    this.kapat();
    this.olaylar.secildi?.(emir, asker);
  }

  _tusIsle(ev) {
    if (!this.acik) return;
    const k = ev.code;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (k === 'Escape' || k === 'KeyF') {
      ses.arayuz('geri');
      this.kapat();
      return;
    }
    const rakam = /^Digit([1-9])$/.exec(k);
    if (rakam) {
      this._sec(Number(rakam[1]) - 1);
      return;
    }
    if (k === 'ArrowDown' || k === 'KeyS') {
      this.secili = (this.secili + 1) % this.emirler.length;
      this._vurgula(); ses.arayuz('gez');
      return;
    }
    if (k === 'ArrowUp' || k === 'KeyW') {
      this.secili = (this.secili - 1 + this.emirler.length) % this.emirler.length;
      this._vurgula(); ses.arayuz('gez');
      return;
    }
    if (k === 'Enter' || k === 'Space') {
      this._sec(this.secili);
    }
  }
}

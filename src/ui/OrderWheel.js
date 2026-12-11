/* ============================================================
   BORGENEKON — emir çarkı

   Bir askerin yanında F'ye basınca açılır. Dört emirden biri
   seçilir: rakam tuşlarıyla, tıklayarak veya yön tuşu + Enter.
   ESC / F kapatır.
   ============================================================ */

import { $, el, katmanGoster } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { EMIRLER } from '../entities/Orders.js';

export class EmirCarki {
  constructor() {
    this.kok = $('#emir-carki');
    this.liste = $('#emir-liste');
    this.baslik = $('#emir-asker-adi');
    this.acik = false;
    this.asker = null;
    this.secili = 0;
    this.olaylar = {};        // { secildi(anahtar, asker), kapandi() }

    this.kok?.addEventListener('mousedown', (ev) => {
      if (ev.target === this.kok) this.kapat();
    });
    $('#emir-kapat')?.addEventListener('click', () => this.kapat());
    this._tus = (ev) => this._tusIsle(ev);
  }

  ac(asker) {
    if (this.acik || !asker) return false;
    this.acik = true;
    this.asker = asker;
    this.secili = 0;
    this.baslik.textContent = (asker.ad ?? 'ASKER').toUpperCase();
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
    EMIRLER.forEach((e, i) => {
      const satir = el('button', {
        class: 'emir-ogesi' + (i === this.secili ? ' secili' : ''),
        type: 'button'
      },
        el('span', { class: 'emir-no', metin: String(i + 1) }),
        el('span', { class: 'emir-metin' },
          el('b', { metin: e.ad }),
          el('i', { metin: e.ipucu })
        )
      );
      satir.style.setProperty('--emir-renk', e.renk);
      satir.addEventListener('mouseenter', () => {
        if (this.secili === i) return;
        this.secili = i; this._vurgula();
      });
      satir.addEventListener('click', () => this._sec(i));
      this.liste.append(satir);
    });
  }

  _vurgula() {
    [...this.liste.children].forEach((c, i) =>
      c.classList.toggle('secili', i === this.secili));
  }

  _sec(i) {
    const emir = EMIRLER[i];
    if (!emir) return;
    const asker = this.asker;
    this.kapat();
    this.olaylar.secildi?.(emir, asker);
  }

  _tusIsle(ev) {
    if (!this.acik) return;
    const k = ev.code;
    if (k === 'Escape' || k === 'KeyF') {
      ev.preventDefault(); ev.stopPropagation();
      ses.arayuz('geri');
      this.kapat();
      return;
    }
    const rakam = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[k];
    if (rakam !== undefined) {
      ev.preventDefault(); ev.stopPropagation();
      this._sec(rakam);
      return;
    }
    if (k === 'ArrowDown' || k === 'KeyS') {
      ev.preventDefault(); ev.stopPropagation();
      this.secili = (this.secili + 1) % EMIRLER.length;
      this._vurgula(); ses.arayuz('gez');
      return;
    }
    if (k === 'ArrowUp' || k === 'KeyW') {
      ev.preventDefault(); ev.stopPropagation();
      this.secili = (this.secili - 1 + EMIRLER.length) % EMIRLER.length;
      this._vurgula(); ses.arayuz('gez');
      return;
    }
    if (k === 'Enter' || k === 'Space') {
      ev.preventDefault(); ev.stopPropagation();
      this._sec(this.secili);
    }
  }
}

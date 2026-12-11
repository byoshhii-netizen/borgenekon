import { $, el, katmanGoster } from '../core/Utils.js';

export class TelsizMenusu {
  constructor() {
    this.panel = $('#telsiz-panel');
    this.liste = $('#telsiz-liste');
    this.acik = false;
    this.olaylar = {};
    $('#telsiz-kapat').addEventListener('click', () => this.kapat());
    $('#telsiz-kisayol').addEventListener('click', () => this.olaylar.ac?.());
  }

  ac(askerler) {
    this.liste.replaceChildren();
    const yasayanlar = askerler.filter((asker) => asker.canli);
    if (!yasayanlar.length) {
      this.liste.append(el('p', { class: 'telsiz-bos', metin: 'Şu an ulaşılabilir asker yok.' }));
    }
    for (const asker of yasayanlar) {
      const satir = el('article', { class: 'telsiz-asker' },
        el('span', { class: 'ta-rozet', metin: asker.tur.ad }),
        el('div', { class: 'ta-bilgi' },
          el('b', { metin: asker.ad }),
          el('small', { metin: 'MEVKİ: ' + asker.gorev.toLocaleUpperCase('tr-TR') })),
        el('button', { class: 'dugme birincil', type: 'button', metin: 'ÇAĞIR' })
      );
      satir.querySelector('button').addEventListener('click', () => this.olaylar.cagir?.(asker));
      this.liste.append(satir);
    }
    this.acik = true;
    katmanGoster(this.panel, true);
    this.panel.style.display = 'flex';
    this.panel.querySelector('button')?.focus();
  }

  kapat() {
    if (!this.acik) return;
    this.acik = false;
    katmanGoster(this.panel, false);
    this.olaylar.kapandi?.();
  }
}

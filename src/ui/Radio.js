/* ============================================================
   BORGENEKON — birlik telsizi

   Birliğin durum çizelgesi. Şehit düşen askerler listeden
   silinir; yaralı, sedyede ya da hastanede olanlar durumlarıyla
   görünür ama çağrılamaz. Göreve hazır olanlar çağrılınca —
   çatışmanın ortasında bile — komutanın yanına gelir.
   ============================================================ */

import { $, el, katmanGoster } from '../core/Utils.js';

const DURUM_SINIFI = {
  gorevde: 'hazir',
  yarali: 'yarali',
  tasiniyor: 'yarali',
  tedavide: 'tedavi',
  aday: 'aday'
};

export class TelsizMenusu {
  constructor() {
    this.panel = $('#telsiz-panel');
    this.liste = $('#telsiz-liste');
    this.ozet = $('#telsiz-ozet');
    this.acik = false;
    this.olaylar = {};
    $('#telsiz-kapat').addEventListener('click', () => this.kapat());
    $('#telsiz-kisayol').addEventListener('click', () => this.olaylar.ac?.());
  }

  /**
   * @param {Array} askerler birliğin tamamı (şehitler dahil olabilir;
   *        burada ayıklanır)
   * @param {number} sehitSayisi künye için
   */
  ac(askerler, sehitSayisi = 0) {
    this.liste.replaceChildren();
    const liste = (askerler ?? []).filter((a) => a.durumKodu !== 'sehit');

    if (this.ozet) {
      const hazir = liste.filter((a) => a.cagirilabilir).length;
      const tedavide = liste.filter((a) => a.durumKodu === 'tedavide'
        || a.durumKodu === 'tasiniyor' || a.durumKodu === 'yarali').length;
      this.ozet.textContent =
        `${hazir} ASKER GÖREVE HAZIR · ${tedavide} SIHHİYEDE · ${sehitSayisi} ŞEHİT`;
    }

    if (!liste.length) {
      this.liste.append(el('p', { class: 'telsiz-bos', metin: 'Hatta ulaşılabilir asker yok.' }));
    }

    for (const asker of liste) {
      const cagirilabilir = !!asker.cagirilabilir;
      const sinif = DURUM_SINIFI[asker.durumKodu] ?? 'hazir';
      const dugme = el('button', {
        class: 'dugme ' + (cagirilabilir ? 'birincil' : 'ikincil'),
        type: 'button',
        metin: cagirilabilir ? 'ÇAĞIR' : 'ÇAĞRILAMAZ'
      });
      if (!cagirilabilir) {
        dugme.disabled = true;
        dugme.title = asker.durumMetni;
      }

      const satir = el('article', { class: 'telsiz-asker ' + sinif },
        el('span', { class: 'ta-rozet', metin: asker.rutbeAdi ?? asker.tur.ad }),
        el('div', { class: 'ta-bilgi' },
          el('b', { metin: asker.ad }),
          el('small', { metin: asker.durumMetni }),
          el('small', { class: 'ta-sinif', metin: asker.sinifAdi ?? asker.tur.ad })),
        dugme
      );
      if (cagirilabilir) {
        dugme.addEventListener('click', () => this.olaylar.cagir?.(asker));
      }
      this.liste.append(satir);
    }

    this.acik = true;
    katmanGoster(this.panel, true);
    this.panel.style.display = 'flex';
    this.panel.querySelector('button:not([disabled])')?.focus();
  }

  kapat() {
    if (!this.acik) return;
    this.acik = false;
    katmanGoster(this.panel, false);
    this.olaylar.kapandi?.();
  }
}

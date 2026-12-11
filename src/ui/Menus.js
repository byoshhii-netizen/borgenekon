/* ============================================================
   BORGENEKON — yükleme ekranı, ana menü, duraklatma menüsü,
   künye ve görev sonu ekranı
   ============================================================ */

import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { $, $$, el, katmanGoster, bekle, sayiBicim, sureBicim, kareBekle } from '../core/Utils.js';

/* ------------------------------------------------------------
   Yükleme ekranı
   ------------------------------------------------------------ */
export class YuklemeEkrani {
  constructor() {
    this.kok = $('#yukleme-ekrani');
    this.dolgu = $('#yukleme-dolgu');
  }

  async ilerlemeAyarla(oran) {
    this.dolgu.style.width = (oran * 100).toFixed(1) + '%';
    await kareBekle();
  }

  kapat() {
    katmanGoster(this.kok, false);
  }
}

/* ------------------------------------------------------------
   Ana menü
   ------------------------------------------------------------ */
export class AnaMenu {
  constructor() {
    this.kok = $('#ana-menu');
    this.liste = $('#menu-liste');
    this.ogeler = $$('.menu-ogesi', this.liste);
    this.secili = 0;
    this.acik = false;
    this.olaylar = {};
    this._bagla();
  }

  _bagla() {
    this.ogeler.forEach((d, i) => {
      d.addEventListener('mouseenter', () => {
        if (d.classList.contains('devre-disi')) return;
        this._seciliYap(i, false);
        ses.arayuz('gez');
      });
      d.addEventListener('click', () => {
        if (d.classList.contains('devre-disi')) { ses.arayuz('hata'); return; }
        ses.arayuz('sec');
        this.olaylar.eylem?.(d.dataset.eylem);
      });
    });

    this._tusDinleyici = (ev) => {
      if (!this.acik) return;
      const etkin = this.ogeler.filter((d) => !d.classList.contains('devre-disi'));
      if (ev.code === 'ArrowDown' || ev.code === 'ArrowUp') {
        ev.preventDefault();
        const yon = ev.code === 'ArrowDown' ? 1 : -1;
        let i = etkin.indexOf(this.ogeler[this.secili]);
        if (i < 0) i = 0;
        i = (i + yon + etkin.length) % etkin.length;
        this._seciliYap(this.ogeler.indexOf(etkin[i]), true);
      } else if (ev.code === 'Enter') {
        ev.preventDefault();
        this.ogeler[this.secili]?.click();
      }
    };
    window.addEventListener('keydown', this._tusDinleyici);

    $('#kunye-kapat')?.addEventListener('click', () => {
      katmanGoster('kunye-ekrani', false);
      ses.arayuz('geri');
    });
  }

  _seciliYap(i, sesCal = true) {
    this.secili = i;
    this.ogeler.forEach((d, k) => d.classList.toggle('secili', k === i));
    if (sesCal) ses.arayuz('gez');
  }

  ac() {
    this.acik = true;
    this.kunyeGuncelle();
    katmanGoster(this.kok, true);
    ses.muzik('menu');
  }
  kapat() {
    this.acik = false;
    katmanGoster(this.kok, false);
  }

  kunyeGuncelle() {
    $('#menu-rutbe').textContent = oyun.rutbe.ad;
    $('#menu-para').textContent = sayiBicim(oyun.kunye.para) + ' ₺';
    $('#menu-rekor').textContent = 'Rekor: ' + oyun.kunye.rekorKill;
  }

  kunyeEkraniGoster() {
    katmanGoster('kunye-ekrani', true);
  }

  /** Menü ortasında kısa bir "yakında" bildirimi gösterir. */
  yakindaBildir(baslik, aciklama = '') {
    this._bildirim?.remove();
    const n = el('div', { class: 'menu-yakinda' },
      el('div', { class: 'my-baslik', metin: baslik }),
      aciklama ? el('div', { class: 'my-aciklama', metin: aciklama }) : null
    );
    this.kok.append(n);
    this._bildirim = n;
    ses.arayuz('hata');
    setTimeout(() => {
      n.classList.add('cikis');
      setTimeout(() => n.remove(), 380);
    }, 2800);
  }
}

/* ------------------------------------------------------------
   Duraklatma menüsü
   ------------------------------------------------------------ */
export class DuraklatmaMenusu {
  constructor() {
    this.kok = $('#duraklatma');
    this.ozet = $('#duraklatma-ozet');
    this.acik = false;
    this.olaylar = {};

    for (const d of $$('.duraklatma-dugmeler .dugme')) {
      d.addEventListener('click', () => {
        ses.arayuz(d.dataset.eylem === 'devam' ? 'sec' : 'gez');
        this.olaylar.eylem?.(d.dataset.eylem);
      });
      d.addEventListener('mouseenter', () => ses.arayuz('gez'));
    }
  }

  ac(bilgi = {}) {
    this.acik = true;
    this.ozet.innerHTML = '';
    const satirlar = [
      ['DALGA', bilgi.dalga ?? '—'],
      ['ETKİSİZ', bilgi.kill ?? 0],
      ['SIZAN', bilgi.sizan ?? 0],
      ['PARA', sayiBicim(oyun.kunye.para) + ' ₺'],
      ['SÜRE', sureBicim(bilgi.sure ?? 0)]
    ];
    for (const [etiket, deger] of satirlar) {
      this.ozet.append(el('span', {}, etiket + ' ', el('b', { metin: String(deger) })));
    }
    katmanGoster(this.kok, true);
  }

  kapat() {
    this.acik = false;
    katmanGoster(this.kok, false);
  }
}

/* ------------------------------------------------------------
   Görev sonu ekranı
   ------------------------------------------------------------ */
export class GorevSonu {
  constructor() {
    this.kok = $('#gorev-sonu');
    this.baslik = $('#gs-baslik');
    this.altBaslik = $('#gs-alt-baslik');
    this.istatistik = $('#gs-istatistik');
    this.olaylar = {};
    for (const d of $$('.gs-dugmeler .dugme')) {
      d.addEventListener('click', () => {
        ses.arayuz('sec');
        this.olaylar.eylem?.(d.dataset.eylem);
      });
      d.addEventListener('mouseenter', () => ses.arayuz('gez'));
    }
  }

  ac({ basarili, baslik, altBaslik, istatistikler, yenidenMetni = 'TEKRAR DENE' }) {
    this.baslik.textContent = baslik;
    this.baslik.classList.toggle('basarisiz', !basarili);
    this.altBaslik.textContent = altBaslik ?? '';
    const yeniden = this.kok.querySelector('.gs-dugmeler [data-eylem="yeniden"]');
    if (yeniden) yeniden.textContent = yenidenMetni;
    this.istatistik.innerHTML = '';
    for (const [etiket, deger] of istatistikler) {
      this.istatistik.append(el('div', { class: 'sat' },
        el('span', { metin: etiket }),
        el('b', { metin: String(deger) })
      ));
    }
    katmanGoster(this.kok, true);
    ses.arayuz(basarili ? 'satin' : 'hata');
  }

  kapat() { katmanGoster(this.kok, false); }
}

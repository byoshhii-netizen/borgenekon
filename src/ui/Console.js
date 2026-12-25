import { LISTE } from '../core/Hileler.js';
import { el } from '../core/Utils.js';

function hileKonsolTusu(ev) {
  return ev.code === 'Minus' || ev.code === 'NumpadSubtract' || ev.key === '-';
}

export class OyunKonsolu {
  constructor({ kullanilabilir, komut, acildi, kapandi }) {
    this.kullanilabilir = kullanilabilir;
    this.komut = komut;
    this.acildi = acildi;
    this.kapandi = kapandi;
    this.acik = false;

    this.katman = document.createElement('div');
    this.katman.id = 'oyun-konsolu';
    this.katman.setAttribute('aria-hidden', 'true');

    this.panel = document.createElement('div');
    this.panel.className = 'oyun-konsol-panel';

    this.girdi = document.createElement('input');
    this.girdi.className = 'oyun-konsol-girdi';
    this.girdi.type = 'text';
    this.girdi.autocomplete = 'off';
    this.girdi.spellcheck = false;
    this.girdi.setAttribute('aria-label', 'Konsol komutu');
    this.cikti = document.createElement('div');
    this.cikti.className = 'oyun-konsol-cikti';
    this.cikti.setAttribute('aria-live', 'polite');
    this.cikti.hidden = true;
    this.panel.append(this.girdi);
    this.panel.append(this.cikti);
    this.katman.append(this.panel);
    document.body.append(this.katman);

    this._globalTus = (ev) => {
      if (this.acik) {
        if (hileKonsolTusu(ev) && !this.girdi.value) {
          ev.preventDefault();
          ev.stopPropagation();
          ev.stopImmediatePropagation();
          this.kapat();
        }
        return;
      }
      if (!hileKonsolTusu(ev) || !this.kullanilabilir()) return;
      ev.preventDefault();
      ev.stopPropagation();
      ev.stopImmediatePropagation();
      this.ac();
    };
    this._girdiTusu = (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        const deger = this.girdi.value.trim();
        this.girdi.value = '';
        this.bildir('');
        if (deger) this.komut(deger);
        return;
      }
      if (ev.key === 'Escape' || (hileKonsolTusu(ev) && !this.girdi.value)) {
        ev.preventDefault();
        ev.stopPropagation();
        this.kapat();
        return;
      }
      ev.stopPropagation();
    };
    this._katmanTik = (ev) => {
      if (!ev.composedPath().includes(this.panel)) this.kapat();   // tıklanan satır yeniden çizilmiş olabilir
    };

    window.addEventListener('keydown', this._globalTus, true);
    this.girdi.addEventListener('keydown', this._girdiTusu);
    this.katman.addEventListener('click', this._katmanTik);
  }

  ac() {
    if (this.acik) return;
    this.acik = true;
    this.katman.classList.add('aktif');
    this.katman.setAttribute('aria-hidden', 'false');
    this.girdi.value = '';
    this.bildir('');
    this.acildi?.();
    requestAnimationFrame(() => this.girdi.focus());
  }

  /** Ana parolayla açılan tam liste. */
  panelGoster(h) {
    this.liste?.remove(); const k = this.liste = el('div', { class: 'hile-liste' }); this.panel.append(k); this.panel.classList.add('genis'); let s = null;
    for (const q of LISTE) {
      if (q.grup) { s = el('section', {}, el('h3', { metin: q.grup })); k.append(s); continue; }
      const acik = h.acikMi(q), tek = !!q.is;
      const d = el('button', { type: 'button', class: acik ? 'acik' : '', onClick: () => { if (q.ek && tek) { this.girdi.value = q.kod + ' '; this.girdi.focus(); return; } this.komut(q.kod); const y = this.liste?.scrollTop ?? 0; this.panelGoster(h); this.liste.scrollTop = y; } }, [el('b', { metin: q.ad }), el('i', { metin: tek ? (q.ek ? 'yaz' : 'uygula') : acik ? 'açık' : 'kapalı' }), el('code', { metin: q.kod + (q.ek ? ` ${q.ek}` : '') }), q.not ? el('small', { metin: q.not }) : null]);
      s.append(d);
    }
  }

  bildir(metin, tur = '') {
    this.cikti.textContent = metin;
    this.cikti.className = `oyun-konsol-cikti${tur ? ` ${tur}` : ''}`;
    this.cikti.hidden = !metin;
  }

  kapat() {
    if (!this.acik) return;
    this.acik = false;
    this.liste?.remove(); this.liste = null; this.panel.classList.remove('genis');
    this.katman.classList.remove('aktif');
    this.katman.setAttribute('aria-hidden', 'true');
    this.girdi.blur();
    this.kapandi?.();
  }
}

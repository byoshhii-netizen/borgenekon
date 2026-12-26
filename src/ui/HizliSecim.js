/* ============================================================
   HizliSecim.js — TEK SORULUK SEÇİM

   "Nereye gitsin?", "Hangi sığınağa?" gibi tek sorular için.
   Oyun durmaz, konuşma sahnesi açılmaz: altta kısa bir liste
   belirir. Rakamla, tekerlekle ya da tıklayarak seçilir.
   ============================================================ */
import { el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun, DURUM } from '../core/GameState.js';

export class HizliSecim {
  constructor(cephe) { this.c = cephe; this.acik = false; this.kok = el('div', { id: 'hizli-secim', role: 'dialog', 'aria-label': 'Seçim' }); document.body.append(this.kok); }
  /** @param {{baslik, secenekler, vazgec}} o  baslik/secenekler: değer ya da işlev */
  ac(o) { this.o = o; this.acik = true; this.i = 0; this.c.girdi.kilidiBirak(); this._yaz(); this.kok.classList.add('acik'); ses.arayuz('ac'); }
  kapat(sessiz = false) { if (!this.acik) return; this.acik = false; this.kok.classList.remove('acik'); if (!sessiz) ses.arayuz('geri'); const c = this.c; if (c.aktif && !c.bitti && oyun.durum === DURUM.OYUN) c.girdi.kilitle(); }
  _d(q) { return typeof q === 'function' ? q() : q; }
  _yaz() {
    this.L = this._d(this.o.secenekler); this.kok.replaceChildren(el('h3', { metin: this._d(this.o.baslik) }), el('div', {}, ...this.L.map((s, i) => el('button', { type: 'button', class: (i === this.i ? 'aktif ' : '') + (s.ayar ? 'ayar ' : '') + (s.tehlike ? 'tehlike' : ''), disabled: !!s.kapali, onClick: () => this._sec(i) }, [el('kbd', { metin: String((i + 1) % 10) }), el('b', { metin: s.ad }), ...(s.not ? [el('small', { metin: s.not })] : [])]))), el('button', { type: 'button', class: 'vazgec', onClick: () => { this.o.vazgec?.(); this.kapat(); }, metin: 'Vazgeç' }));
  }
  _sec(i) { const s = this.L[i]; if (!s || s.kapali) { ses.arayuz('hata'); return; } ses.arayuz('sec'); if (s.ayar) { s.is(); this.i = i; this._yaz(); return; } this.kapat(true); s.is?.(); }
  girdi(g) {
    for (let n = 1; n <= 10; n++) if (g.bubasildi.has('Digit' + (n % 10)) || g.bubasildi.has('Numpad' + (n % 10))) { this._sec(n - 1); return; }
    const y = g.bubasildi.has('ArrowDown') || g.bubasildi.has('KeyS') ? 1 : g.bubasildi.has('ArrowUp') || g.bubasildi.has('KeyW') ? -1 : 0; if (y) { this.i = (this.i + y + this.L.length) % this.L.length; ses.arayuz('gez'); this._yaz(); } if (g.bubasildi.has('Enter') || g.eylemBasildi('etkilesim')) this._sec(this.i);
  }
}

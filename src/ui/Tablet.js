/* ============================================================
   Tablet.js — HARP TABLETİ

   Harita, telsiz ve karargâh (J) ayrı ayrı pencere değil, elde
   tutulan tek tabletin üç uygulamasıdır. Biri açılınca oyuncu
   tableti kaldırır, ekran açılır, sayfa ekranın içine oturur;
   üstteki çubuktan öbürüne geçilir, kapatınca tablet iner.
   Masa başında (makam odası, sığınak) aynı görünüm masanın kendi
   ekranındadır, tablet çıkmaz.
   ============================================================ */
import { el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { MOBIL } from '../core/Donanim.js';
import { TabletModeli } from '../weapons/TabletModel.js';

/* sağ kenardaki sütun: ekranın sağ üstünde duran durum paneli burada yaşar */
const YAN = 236;

const ORAN = 0.835, CUBUK = 38;
const UYG = [['harita', 'Harita'], ['radar', 'Radar'], ['telsiz', 'Telsiz'], ['makam', 'Karargâh']];

export class Tablet {
  constructor(cephe) {
    this.c = cephe; this.m = new TabletModeli(cephe.motor.silahSahnesi); this.k = null; this.bos = 0; this._w = 0;
    this.saatY = el('time'); this.pilY = el('i'); this.dugme = {}; this.durumY = el('span', { class: 'tb-bag' }, el('b'), 'Şifreli bağ');
    this.cubuk = el('div', { id: 'tablet-cubuk', role: 'toolbar', 'aria-label': 'Tablet' }, this.durumY, el('nav', {}, ...UYG.map(([k, ad]) => (this.dugme[k] = el('button', { type: 'button', onClick: () => this.gec(k) }, ad)))), el('div', { class: 'tb-sag' }, el('span', { class: 'tb-cek' }, el('i'), el('i'), el('i'), el('i')), el('span', { class: 'tb-pil' }, this.pilY), this.saatY, el('button', { type: 'button', class: 'tb-in', title: 'Tableti indir', onClick: () => this.indir() }, 'İndir')));
    this.cam = el('div', { id: 'tablet-cam', 'aria-hidden': 'true' }); this.yan = el('aside', { id: 'tablet-yan', 'aria-label': 'Durum' }); this.yanAlt = el('div', { class: 'ty-alt' }); if (!MOBIL) { const q = document.querySelector('.hud-sag-ust'); if (q) this.yan.append(q); this.yan.append(this.yanAlt); document.documentElement.style.setProperty('--tb-yan', YAN / ORAN + 'px'); } document.body.append(this.cubuk, this.yan, this.cam);
  }
  /** Tablette şu an hangi uygulama açık? */
  get acikUyg() { const c = this.c; return c.radar?.acik ? 'radar' : c.harita.buyukAcik ? 'harita' : c.telsiz.acik && !c.telsiz.tekSefer ? 'telsiz' : c.makam.acik && !c.makam.masada ? 'makam' : null; }
  get gorunur() { return this.m.o > 0; }
  _kapat(k) { const c = this.c; if (k === 'radar') c.radar.kapat(); else if (k === 'harita') c.harita.buyukKapat(); else if (k === 'telsiz') c.telsiz.kapat(); else if (k === 'makam') c.makam.kapat(); }
  indir() { this._kapat(this.acikUyg); const c = this.c; if (c.aktif && !c.bitti) c.girdi.kilitle(); }
  gec(k) {
    const c = this.c, s = this.acikUyg; if (s === k) return; c.girdi.kilitEngel = true; this._kapat(s); if (k === 'radar') c.radar.ac(); else if (k === 'harita') c.harita.buyukAc(); else if (k === 'telsiz') c.telsiz.ac(c.ordu); else c.makam.ac(); c.girdi.kilitEngel = false; c.girdi.kilidiBirak(); ses.arayuz('sec'); this._isaretle(k); this._ilk();
  }
  /** Sayfa ilk göründüğünde bir kez parlayarak açılır. */
  _ilk() { document.body.classList.add('tablet-ilk'); clearTimeout(this._it); this._it = setTimeout(() => document.body.classList.remove('tablet-ilk'), 280); }
  _isaretle(k) { for (const [q] of UYG) this.dugme[q].classList.toggle('aktif', q === k); if (k) this.dugme.makam.dataset.not = this.c.devlet?.okunmamis || ''; }
  _yerlestir() {
    const W = innerWidth, H = innerHeight; if (W === this._w && H === this._h) return; this._w = W; this._h = H; const w = W * ORAN, h = H * ORAN, s = document.documentElement.style; s.setProperty('--tb-x', (W - w) / 2 + 'px'); s.setProperty('--tb-y', (H - h) / 2 + 'px'); s.setProperty('--tb-w', w + 'px'); s.setProperty('--tb-h', h + 'px'); s.setProperty('--tb-o', ORAN); s.setProperty('--tb-c', CUBUK + 'px'); s.setProperty('--tb-ih', (h - CUBUK) / ORAN + 'px');
  }
  guncelle(dt) {
    if (MOBIL) return; const c = this.c, k = this.acikUyg; if (k) { this.bos = 0; if (k !== this.k) { this.k = k; this._isaretle(k); } } else if (this.k && (this.bos += dt) > 0.05) this.k = null; const ac = !!this.k; if (!ac && this.m.o <= 0) { if (this._acik) this._bitir(); return; }
    if (!this._acik) { this._acik = true; this._yerlestir(); document.body.classList.add('tabletli', 'tablet-kalkiyor'); if (!c.filo.binili && !c.pilot.binili) { this._silah = !c._telsizElde; c.tecizhat.aktif?.kaldir(); } ses.esya?.('tablet'); c.motor.yalnizSilah = this.m.kok; } this._yerlestir();
    this.m.guncelle(dt, ac, c.motor.silahKamerasi, ORAN, c.zaman); const hz = ac && this.m.o >= 0.93; if (hz !== this._hz) { this._hz = hz; document.body.classList.toggle('tablet-hazir', hz); document.body.classList.toggle('tablet-kalkiyor', !hz); if (hz) this._ilk(); }
    if (hz && (this._s = (this._s ?? 0) - dt) <= 0) { this._s = 0.5; this.saatY.textContent = c.dunya.zaman?.saatMetni ?? ''; const g = ((c.dunya.zaman?.saat ?? 12) / 24); this.pilY.style.width = Math.round(96 - g * 34) + '%'; this.durumY.classList.toggle('kesik', !!c.nukleer?.empS); this._gokYaz(); }
  }
  /** Sütunun dibi: gökte son olanlar (bkz. modes/HavaDefteri.js). */
  _gokYaz() { const L = this.c.havaDefteri?.son?.(7) ?? []; const im = L.map((q) => q.no).join(); if (im === this._gi) return; this._gi = im; this.yanAlt.replaceChildren(...(L.length ? [el('h4', { metin: 'Gökyüzü' }), ...L.map((q) => el('p', { class: q.tur }, el('time', { metin: q.saat }), q.m))] : [])); }
  _bitir() { this._acik = false; this._hz = false; document.body.classList.remove('tabletli', 'tablet-kalkiyor', 'tablet-hazir'); this.c.motor.yalnizSilah = null; if (this._silah && !this.c._telsizElde && !this.c.bitti) this.c.tecizhat.yenidenKus(); this._silah = false; }
  sifirla() { this.k = null; this.m.o = 0; this.m.kok.visible = false; if (this._acik) { this._silah = false; this._bitir(); } }
}

/* ============================================================
   BicakKasasi.js — KASA AÇMA EKRANI

   Bıçak fotoğrafları şerit hâlinde kayar, ortadaki çizgide durur.
   Ne çıkacağı şerit dönmeden bellidir; şerit yalnız gösterir.
   Oran cephanelikte yazan orandır. Yalnız oyun parasıyla açılır.
   ============================================================ */
import { el, sayiBicim, paraYaz } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { BICAKLAR, KASA, KASA_BOS, NADIRLIK, kasadanCikan } from '../weapons/BicakTurleri.js';
import { vitrin } from './Vitrin.js';

const ADET = 44, DUR = 37, SURE = 5600, FOTO = { en: 340, boy: 170, aci: -0.18, egim: 0.05 };
/* hızlı başlar, uzun uzun yavaşlar */
const yavas = (t) => 1 - (1 - t) ** 4.2;

export class BicakKasasi {
  constructor(kap) { this.kap = kap; this.olaylar = {}; this.acik = false; }
  /** Parası ödenmiş bir kasa açar. */
  ac() {
    if (this.acik) return; this.acik = true; const k = this.cikan = kasadanCikan(), bos = KASA_BOS[k], v = vitrin(), foto = (a) => (KASA_BOS[a] ? v.resim(KASA_BOS[a].model, [], { ...FOTO, aci: -0.4, egim: 0.18 }) : v.resim('bicak:' + a, [], FOTO)); if (bos) { this.vardi = false; this.olaylar.erzak?.(bos.etki); } else { this.vardi = oyun.bicakSahip(k); if (!this.vardi) oyun.bicakAl(k); else oyun.paraEkle(Math.round(BICAKLAR[k].fiyat * KASA.iade), 'kasa'); }
    const kart = (a) => { const E = KASA_BOS[a]; if (E) { const d = el('div', { class: 'bk-kart erzak' }, el('img', { alt: '', src: foto(a) }), el('span', { metin: E.ad })); d.style.setProperty('--n', '#6c756f'); return d; } const b = BICAKLAR[a], d = el('div', { class: 'bk-kart' }, el('img', { alt: '', src: foto(a) }), el('span', { metin: b.ad })); d.style.setProperty('--n', NADIRLIK[b.nadir].renk); return d; };
    this.serit = el('div', { class: 'bk-serit' }, ...Array.from({ length: ADET }, (_, i) => kart(i === DUR ? k : kasadanCikan()))); this.pen = el('div', { class: 'bk-pencere' }, this.serit); this.son = el('div', { class: 'bk-son' });
    this.kok = el('div', { class: 'bk', onClick: () => { if (this.dur) return; this.t0 = Math.min(this.t0, performance.now() - SURE * 0.9); } }, this.pen, this.son); this.kap.append(this.kok); const K = this.serit.children[1].offsetLeft - this.serit.children[0].offsetLeft, g = this.serit.children[0].offsetWidth, hedef = DUR * K + g / 2 + (Math.random() - 0.5) * g * 0.72, orta = this.pen.clientWidth / 2; this.t0 = performance.now(); this.dur = false; let son = -1;
    const kare = () => { if (!this.acik) return; const t = Math.min(1, (performance.now() - this.t0) / SURE), x = yavas(t) * hedef, i = Math.floor(x / K); this.serit.style.transform = `translate3d(${orta - x}px,0,0)`; if (i !== son) { son = i; ses.arayuz('gez'); } if (t < 1) requestAnimationFrame(kare); else this._bitti(); }; requestAnimationFrame(kare);
  }
  _bitti() {
    if (this.dur) return; this.dur = true; const k = this.cikan, bos = KASA_BOS[k], b = bos ?? BICAKLAR[k], n = bos ? { ad: 'Boş çıktı', renk: '#8d978f' } : NADIRLIK[b.nadir]; this.serit.children[DUR].classList.add('cikan'); this.kok.classList.add('bitti'); ses.arayuz(bos ? 'geri' : b.nadir > 1 ? 'satin' : 'sec');
    const dug = (m, f, c = '') => el('button', { type: 'button', class: 'dugme ' + c, metin: m, onClick: (e) => { e.stopPropagation(); f(); } }), iade = Math.round((b.fiyat ?? 0) * KASA.iade); const D = bos ? [] : [dug('Kuşan', () => { this.kapat(); this.olaylar.kusan?.(k); }, 'birincil')]; if (oyun.kunye.para >= KASA.fiyat) D.push(dug(`Bir kasa daha, ${paraYaz(KASA.fiyat)}`, () => { this.kapat(); this.olaylar.tekrar?.(); })); D.push(dug('Kapat', () => this.kapat()));
    this.son.style.setProperty('--n', n.renk); this.son.replaceChildren(el('span', { class: 'bk-nadir', metin: n.ad }), el('h3', { metin: b.ad }), el('p', { metin: this.vardi ? `Bu bıçak sende vardı. ${paraYaz(iade)} geri verildi.` : bos ? 'Bu kutuda bıçak yokmuş. Çantana kondu, afiyet olsun.' : b.aciklama }), el('div', { class: 'bk-dugmeler' }, ...D)); if (!bos) this.olaylar.cikti?.(k);
  }
  kapat() { if (!this.acik) return; this.acik = false; this.kok.remove(); this.olaylar.kapandi?.(); }
}

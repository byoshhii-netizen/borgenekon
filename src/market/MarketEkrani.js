/* ============================================================
   MarketEkrani.js — ANA MENÜDEKİ MARKET

   Üç bölüm: Kasalar, Bıçaklarım, BorParası. Kasa üç boyutlu
   durur; açılırken sarsılır, kapağı kalkar, şerit döner, çıkan
   bıçak ortada döner. Ne çıkacağı şerit dönmeden bellidir.
   Şanslar kasanın yanında açıkça yazar.
   Sahadaki cephanelikten de aynı ekran açılır.
   ============================================================ */
import { el, kistir, sayiBicim } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { BICAKLAR, BICAK_SIRASI } from '../weapons/BicakTurleri.js';
import { NADIR, kasadanCek, ogeBilgi, oranlar } from './MarketVeri.mjs';
import { market, marketYukle } from './Market.js';
import { vitrin } from '../ui/Vitrin.js';

const ADET = 46, DUR = 39, SURE = 6200, FOTO = { en: 340, boy: 170, aci: -0.18, egim: 0.05 }, KASA_FOTO = { en: 340, boy: 210, aci: -0.46, egim: 0.24 }, yavas = (t) => 1 - (1 - t) ** 4.4, yum = (t) => { t = kistir(t, 0, 1); return t * t * (3 - 2 * t); };
const BP = '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1l7.800 4.500v9L10 19l-7.800-4.500v-9zM7 6v8h3.700c1.700 0 2.800-.9 2.800-2.300 0-.9-.5-1.600-1.300-1.900.6-.3 1-.9 1-1.600C13.200 6.800 12.100 6 10.500 6zm1.700 1.400h1.600c.7 0 1.100.3 1.100.9s-.4.9-1.100.9H8.700zm0 3.100h1.900c.8 0 1.200.4 1.200 1s-.4 1-1.200 1H8.700z"/></svg>';
const bpYazi = (n, c = '') => { const s = el('span', { class: 'mk2-bp ' + c }); s.innerHTML = BP; s.append(el('b', { metin: sayiBicim(n) })); return s; }, yuzde = (y) => '%' + (y >= 10 ? y.toFixed(0) : y >= 1 ? y.toFixed(1) : y.toFixed(2)).replace('.', ',');
const BOLUM = [['kasalar', 'Kasalar'], ['bicaklar', 'Bıçaklarım'], ['bp', 'BorParası']];

export class MarketEkrani {
  constructor() { this.acik = false; this.dur = true; this.bolum = 'kasalar'; this.olaylar = {}; this._tus = (e) => { if (!this.acik) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (this.is) { this._atla(); return; } if (this.sonuc) { this._sonucKapat(); return; } this.kapat(); } else if (e.code === 'Enter' && this.bolum === 'kasalar' && !this.is) { e.preventDefault(); this.kok.querySelector('.mk2-ana')?.click(); } }; }
  _kur() {
    this.para = el('div', { class: 'mk2-para' }); this.sekme = el('nav', { class: 'mk2-sekme', 'aria-label': 'Market bölümleri' }, ...BOLUM.map(([k, a]) => el('button', { type: 'button', 'data-k': k, metin: a, onClick: () => { if (this.is) return; ses.arayuz('gez'); this._git(k); } }))); this.sol = el('div', { class: 'mk2-sol' }); this.alan = el('div', { class: 'mk2-alan' }); this.sag = el('div', { class: 'mk2-sag' }); this.ust = el('div', { class: 'mk2-ust' });
    this.kok = el('section', { id: 'market2', class: 'mk2', 'aria-label': 'Market' }, el('header', {}, el('h2', { metin: 'Market' }), this.sekme, this.para, el('button', { type: 'button', class: 'mk2-kapat', metin: 'Kapat', onClick: () => this.kapat() })), this.alan, this.sol, this.sag, this.ust); document.body.append(this.kok); window.addEventListener('keydown', this._tus, true);
  }
  ac(o = {}) { if (this.acik) return; if (!this.kok) this._kur(); this.olaylar = o; this.acik = true; this.dur = true; this.vit = vitrin(); this.kok.classList.add('acik'); document.body.classList.add('market-acik'); this.vit.ac({ kay: [0, 0.10], oran: 0.34, izgara: 0, renk: 0x59655c, sallan: 0.16, alan: this.alan }); this.secKasa ??= market.v.kasalar.find((k) => k.acik)?.k; this._git(this.bolum); ses.arayuz('sec'); marketYukle(true).then(() => { if (this.acik && !this.is) this._git(this.bolum); }); }
  kapat() { if (!this.acik || this.is) return; this.acik = false; this.sonuc = null; this.ust.replaceChildren(); this.kok.classList.remove('acik', 'aciliyor', 'cikti'); document.body.classList.remove('market-acik'); this.vit.kapat(); ses.arayuz('geri'); this.olaylar.kapandi?.(); }
  _paraYaz() { this.para.replaceChildren(bpYazi(oyun.kunye.bp ?? 0), el('span', { metin: sayiBicim(oyun.kunye.para ?? 0) + ' ₺' })); }
  _git(k) { this.bolum = k; this.vit.hKay.x = k === 'bp' ? 0.20 : 0; for (const b of this.sekme.children) b.classList.toggle('secili', b.dataset.k === k); this.kok.dataset.bolum = k; this._paraYaz(); this.sol.replaceChildren(); this.sag.replaceChildren(); ({ kasalar: () => this._kasalar(), bicaklar: () => this._bicaklar(), bp: () => this._bpSayfa() })[k](); }

  /* ---------------- kasalar ---------------- */
  _kasalar() {
    const L = market.v.kasalar.filter((q) => q.acik); if (!L.length) { this.sag.append(el('p', { metin: 'Şu an satışta kasa yok.' })); this.vit.koy('kutu:kasa:Boş:#5a625c'); return; } if (!L.some((q) => q.k === this.secKasa)) this.secKasa = L[0].k;
    this.sol.append(...L.map((q) => { const im = el('img', { alt: '' }), d = el('button', { type: 'button', class: 'mk2-kasa' + (q.k === this.secKasa ? ' secili' : ''), 'data-k': q.k, stil: { '--r': q.renk }, onClick: () => { ses.arayuz('gez'); this.secKasa = q.k; for (const x of this.sol.children) x.classList.toggle('secili', x.dataset.k === q.k); this._kasaGoster(); } }, im, el('b', { metin: q.ad }), bpYazi(q.bp)); this.vit.resimIste(im, `kutu:kasa:${q.ad}:${q.renk}`, [], KASA_FOTO); return d; })); this._kasaGoster();
  }
  get kasa() { return market.v.kasalar.find((q) => q.k === this.secKasa); }
  _kasaGoster() {
    const q = this.kasa, y = this.vit.koy(`kutu:kasa:${q.ad}:${q.renk}`); this.vit.odakla(null); this.vit.hAci = -0.42; this.vit.hEgim = 0.20; this.vit.serbest = 1e9; if (y.kapak) y.kapak.rotation.x = 0; const O = oranlar(q), yeter = (oyun.kunye.bp ?? 0) >= q.bp;
    this.sag.replaceChildren(el('h3', { metin: q.ad + ' kasası' }), el('p', { metin: q.not }), el('div', { class: 'mk2-icerik' }, ...O.sort((a, b) => ogeBilgi(b[0]).nadir - ogeBilgi(a[0]).nadir || a[1] - b[1]).map(([o, p]) => { const B = ogeBilgi(o), im = B.tur === 'bicak' ? el('img', { alt: '' }) : el('i', { class: 'mk2-oge-' + B.tur, metin: B.tur === 'para' ? '₺' : 'BP' }), d = el('div', { stil: { '--r': B.renk }, class: B.tur === 'bicak' && oyun.bicakSahip(o) ? 'var' : '' }, im, el('b', { metin: B.ad }), el('small', { metin: B.tur === 'bicak' ? NADIR[B.nadir].ad + (oyun.bicakSahip(o) ? ', sende var' : '') : 'Teselli' }), el('span', { metin: yuzde(p) })); if (B.tur === 'bicak') this.vit.resimIste(im, 'bicak:' + o, [], FOTO); return d; })),
      el('div', { class: 'mk2-alt' }, el('button', { type: 'button', class: 'mk2-ana', disabled: !yeter, onClick: () => this._ac() }, el('span', { metin: yeter ? 'Kasayı aç' : 'BorParan yetmiyor' }), bpYazi(q.bp)), el('small', { metin: `Sende olan bıçak çıkarsa kasa bedelinin %${market.v.iade}'${[...'69'].includes(String(market.v.iade).at(-1)) ? 'u' : [...'0'].includes(String(market.v.iade).at(-1)) ? 'ı' : 'i'} geri döner.` })));
  }
  /* ---------------- açılış ---------------- */
  _ac() {
    const q = this.kasa; if (this.is || !oyun.bpHarca(q.bp)) { ses.arayuz('hata'); return; } this._paraYaz(); this.dur = false; const cik = kasadanCek(q), B = ogeBilgi(cik); let ek = null;
    if (B.tur === 'bicak') { if (oyun.bicakSahip(cik)) { ek = Math.round(q.bp * market.v.iade / 100); oyun.bpEkle(ek); } else oyun.bicakAl(cik); } else if (B.tur === 'bp') oyun.bpEkle(B.n); else oyun.paraEkle(B.n, 'kasa'); oyun.kaydet?.(); this.is = { q, cik, B, ek, a: 'kasa', t0: performance.now(), i: -1 }; this.kok.classList.add('aciliyor'); this.vit.hUzak = 0.82; this.vit.sallan = 0; ses.arayuz('satin');
    const kart = (o) => { const b = ogeBilgi(o), d = el('div', { class: 'mk2-kart', stil: { '--r': b.renk } }, b.tur === 'bicak' ? el('img', { alt: '', src: this.vit.resim('bicak:' + o, [], FOTO) }) : el('i', { class: 'mk2-oge-' + b.tur, metin: b.tur === 'para' ? '₺' : 'BP' }), el('span', { metin: b.ad })); return d; };
    this.serit = el('div', { class: 'mk2-serit' }, ...Array.from({ length: ADET }, (_, i) => kart(i === DUR ? cik : kasadanCek(q)))); this.pen = el('div', { class: 'mk2-pencere' }, this.serit); this.ust.replaceChildren(this.pen); this.ust.onclick = () => this._atla(); requestAnimationFrame(() => this._kare());
  }
  _atla() { const s = this.is; if (!s) return; if (s.a === 'serit') s.t0 = Math.min(s.t0, performance.now() - SURE * 0.92); }
  _kare() {
    const s = this.is; if (!s || !this.acik) return; const t = (performance.now() - s.t0) / 1000, v = this.vit, k = v.yuk?.kapak;
    if (s.a === 'kasa') { /* sarsılır, mandallar atar, kapak kalkar */ const g = kistir(t / 0.95, 0, 1), sars = g < 1 ? Math.sin(t * 58) * 0.05 * g * g : 0; v.hAci = -0.42 + sars; v.aci = v.hAci; v.masa.position.y += Math.abs(sars) * 0.05; if (g >= 1 && !s.tik) { s.tik = true; ses.isabet?.('metal'); } const a = yum((t - 1.0) / 0.75); if (k) k.rotation.x = -a * 1.95; this.kok.style.setProperty('--isik', String(a)); if (t > 1.55) { s.a = 'serit'; s.t0 = performance.now(); this.kok.classList.add('seritte'); const C = this.serit.children; s.K = C[1].offsetLeft - C[0].offsetLeft; s.g = C[0].offsetWidth; s.hedef = DUR * s.K + s.g / 2 + (Math.random() - 0.5) * s.g * 0.70; s.orta = this.pen.clientWidth / 2; } }
    else { const u = Math.min(1, t * 1000 / SURE), x = yavas(u) * s.hedef, i = Math.floor(x / s.K); this.serit.style.transform = `translate3d(${s.orta - x}px,0,0)`; if (i !== s.i) { s.i = i; ses.arayuz('gez'); } if (u >= 1) { setTimeout(() => this._bitti(), 420); this.serit.children[DUR].classList.add('cikan'); return; } }
    requestAnimationFrame(() => this._kare());
  }
  _bitti() {
    const s = this.is; if (!s) return; this.is = null; this.dur = true; this.sonuc = s; const { B, cik, q, ek } = s, v = this.vit, b = BICAKLAR[cik]; this.kok.classList.remove('aciliyor', 'seritte'); this.kok.classList.add('cikti'); this.kok.style.setProperty('--isik', '0'); this.kok.style.setProperty('--n', B.renk); this._paraYaz(); if (B.tur === 'bicak') { v.koy('bicak:' + cik); v.hUzak = 1; v.aci = -2.4; v.hAci = 0; v.serbest = 0; v.sallan = 0.55; } else v.yuk?.kapak && (v.yuk.kapak.rotation.x = -1.95); ses.arayuz(B.nadir > 1 ? 'satin' : 'sec');
    const D = []; if (B.tur === 'bicak') D.push(el('button', { type: 'button', class: 'mk2-ana', metin: 'Kuşan', onClick: (e) => { e.stopPropagation(); this._kusan(cik); this._sonucKapat(); } })); if ((oyun.kunye.bp ?? 0) >= q.bp) D.push(el('button', { type: 'button', class: 'mk2-dugme', onClick: (e) => { e.stopPropagation(); this._sonucKapat(); this._ac(); } }, 'Bir tane daha', bpYazi(q.bp))); D.push(el('button', { type: 'button', class: 'mk2-dugme', metin: 'Tamam', onClick: (e) => { e.stopPropagation(); this._sonucKapat(); } }));
    this.ust.onclick = null; this.ust.replaceChildren(el('div', { class: 'mk2-sonuc' }, el('span', { metin: B.tur === 'bicak' ? NADIR[B.nadir].ad : 'Teselli' }), el('h3', { metin: B.ad }), el('p', { metin: ek !== null ? `Bu bıçak sende vardı. ${ek} BorParası geri verildi.` : B.tur === 'bicak' ? b.aciklama : 'Cebine kondu.' }), el('div', {}, ...D)));
  }
  _sonucKapat() { this.sonuc = null; this.ust.replaceChildren(); this.kok.classList.remove('cikti'); this.vit.sallan = 0.16; this._git(this.bolum); }
  _kusan(k) { oyun.kunye.bicak = k; oyun.kaydet?.(); this.olaylar.kusan?.(k); ses.arayuz('sec'); }

  /* ---------------- bıçaklarım ---------------- */
  _bicaklar() {
    const L = [...BICAK_SIRASI].sort((a, b) => oyun.bicakSahip(b) - oyun.bicakSahip(a) || BICAKLAR[b].nadir - BICAKLAR[a].nadir), bel = oyun.kunye.bicak ?? 'sungu'; this.secB = L.includes(this.secB) ? this.secB : bel; const n = L.filter((k) => oyun.bicakSahip(k)).length;
    this.sol.append(el('p', { class: 'mk2-sayi', metin: `${n} / ${L.length} bıçak` }), ...L.map((k) => { const b = BICAKLAR[k], im = el('img', { alt: '' }), d = el('button', { type: 'button', class: 'mk2-bicak' + (oyun.bicakSahip(k) ? '' : ' yok') + (k === this.secB ? ' secili' : ''), 'data-k': k, stil: { '--r': NADIR[b.nadir].renk }, onClick: () => { ses.arayuz('gez'); this.secB = k; for (const x of this.sol.children) x.classList?.toggle('secili', x.dataset.k === k); this._bicakGoster(); } }, im, el('b', { metin: b.ad }), k === bel ? el('em', { metin: 'Belinde' }) : null); this.vit.resimIste(im, 'bicak:' + k, [], FOTO); return d; })); this._bicakGoster();
  }
  _bicakGoster() {
    const k = this.secB, b = BICAKLAR[k], sahip = oyun.bicakSahip(k), bel = (oyun.kunye.bicak ?? 'sungu') === k, O = market.v.kasalar.filter((q) => q.acik && q.icerik.some(([o]) => o === k)); this.vit.koy('bicak:' + k); this.vit.odakla(null); this.vit.hAci = 0; this.vit.hEgim = 0; this.vit.serbest = 0; this.vit.sallan = 0.5;
    this.sag.replaceChildren(...[el('span', { class: 'mk2-nadir', metin: NADIR[b.nadir].ad, stil: { color: NADIR[b.nadir].renk } }), el('h3', { metin: b.ad }), el('p', { metin: b.aciklama }), el('p', { class: 'mk2-not', metin: 'Sahada bıçak elindeyken X ile çevirirsin.' }), O.length && !sahip ? el('div', { class: 'mk2-nerede' }, el('b', { metin: 'Çıktığı kasalar' }), ...O.map((q) => el('button', { type: 'button', stil: { '--r': q.renk }, onClick: () => { this.secKasa = q.k; this._git('kasalar'); } }, el('span', { metin: q.ad }), el('i', { metin: yuzde(oranlar(q).find(([o]) => o === k)[1]) })))) : null, el('div', { class: 'mk2-alt' }, el('button', { type: 'button', class: 'mk2-ana', disabled: !sahip || bel, metin: bel ? 'Belinde' : sahip ? 'Kuşan' : 'Sende yok', onClick: () => { this._kusan(k); this._git('bicaklar'); } }))].filter(Boolean));
  }

  /* ---------------- BorParası ---------------- */
  _bpSayfa() {
    const z = market.v.kazanc; this.vit.koy('kutu:kasa:BorParası:#d9a73a'); this.vit.hAci = -0.42; this.vit.hEgim = 0.2; this.vit.serbest = 1e9;
    this.sol.append(el('p', { class: 'mk2-uyari', metin: 'TL ile BorParası alımı şimdilik kapalı.' }), el('div', { class: 'mk2-paketler' }, ...market.v.paketler.map((p) => el('div', { class: 'mk2-paket', 'aria-disabled': 'true' }, bpYazi(p.bp, 'buyuk'), el('b', { metin: p.tl.toLocaleString('tr-TR', { minimumFractionDigits: p.tl % 1 ? 2 : 0 }) + ' TL' }), el('span', { metin: 'Kapalı' })))));
    this.sag.append(el('h3', { metin: 'Oynayarak kazan' }), el('p', { metin: 'BorParası bugün yalnız oynayarak kazanılır.' }), el('dl', { class: 'mk2-kazanc' }, ...[['Baskını püskürtmek', z.baskin], ['Görev bitirmek', z.gorev], ['Günün ilk girişi', z.gunluk]].map(([a, n]) => el('div', {}, el('dt', { metin: a }), el('dd', {}, bpYazi(n))))));
  }
}
let EKRAN = null; export const marketEkrani = () => (EKRAN ??= new MarketEkrani());

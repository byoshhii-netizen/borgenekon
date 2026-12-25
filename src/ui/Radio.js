/* ============================================================
   Radio.js — ORDU TELSİZİ

   Tam ekran harekât masası. Solda mangalar, ortada harita, sağda
   emirler. Seçili mangalara mesafe sınırı olmadan emir verilir:
     · Haritaya bas: nokta. Basılı tutup sürükle: bakılacak yön.
     · Shift ile basılırsa durak eklenir, sırayla gidilir.
     · Sağ tuşla harita kayar, tekerlekle yaklaşır.
   Oyun arkada akmaya devam eder.
   ============================================================ */

import * as THREE from 'three';
import { $, el, katmanGoster, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { FUZELER, FUZE_SIRASI } from '../entities/FuzeModel.js';
import { ORDU_EMIRLERI, DUZENLER, MANGALAR, duzenYerleri, emirBul } from '../entities/Ordu.js';

/* yalnız telsizden verilir: rampada teknisyen ister */
const FUZE_EMRI = { k: 'fuze', ad: 'FÜZE DESTEĞİ İSTE', not: 'Teknisyenli rampadan, gösterdiğin yere', isaret: true, renk: '#ff8b5a' };
const SAF = [...ORDU_EMIRLERI.slice(0, 4), FUZE_EMRI, ...ORDU_EMIRLERI.slice(4)], emirAl = (k) => (k === 'fuze' ? FUZE_EMRI : emirBul(k)), ARALIK = [['Sıkı', 2.2], ['Normal', 3.2], ['Açık', 5.4]];
const d2 = (s) => el('div', { class: s });
/** Düzenin küçük şeması. */
export function duzenSimgesi(k, n = 7, b = 34) {
  const Y = duzenYerleri(k, n, 1), X = Y.map((y) => y[0]), Z = Y.map((y) => y[1]), ox = (Math.min(...X) + Math.max(...X)) / 2, oz = (Math.min(...Z) + Math.max(...Z)) / 2, u = Math.max(Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z), 1), s = (b - 9) / u, N = 'http://www.w3.org/2000/svg', g = document.createElementNS(N, 'svg');
  g.setAttribute('viewBox', `0 0 ${b} ${b}`); g.setAttribute('aria-hidden', 'true'); for (const [x, z] of Y) { const c = document.createElementNS(N, 'circle'); c.setAttribute('cx', b / 2 + (x - ox) * s); c.setAttribute('cy', b / 2 - (z - oz) * s); c.setAttribute('r', 2.5); g.append(c); } return g;
}

export class TelsizMenusu {
  constructor() {
    this.panel = $('#telsiz-panel'); this.acik = false; this.olaylar = {}; this.emir = 'git'; this.kosar = false; this.ayri = true; this.gor = { x: 0, z: 10, o: 2.6 }; this.duraklar = []; this.kayit = [];
    $('#telsiz-kisayol').addEventListener('click', () => this.olaylar.ac?.()); this._tus = (e) => this._tusIsle(e); this._hareket = (e) => this._surukle(e); this._birak = (e) => this._birakti(e);
  }

  /** @param {import('../entities/Ordu.js').Ordu} ordu */
  ac(ordu) {
    if (this.acik) return; this.ordu = ordu; this.c = ordu.c; this.acik = true; this.duraklar = []; this._kur(); katmanGoster(this.panel, true); const o = this.c.oyuncu.konum; if (!this._acildi || Math.hypot(this.gor.x - o.x, this.gor.z - o.z) > 260) { this.gor.x = kistir(o.x, -60, 60); this.gor.z = o.z - 18; } this._acildi = true;
    window.addEventListener('keydown', this._tus, true); window.addEventListener('mousemove', this._hareket); window.addEventListener('mouseup', this._birak); this._yazSay = 0; ses.telsiz(true);
  }
  kapat() {
    if (!this.acik) return; this.acik = false; this.sur = null; katmanGoster(this.panel, false); window.removeEventListener('keydown', this._tus, true); window.removeEventListener('mousemove', this._hareket); window.removeEventListener('mouseup', this._birak); if (this.panel.contains(document.activeElement)) document.activeElement.blur?.(); ses.telsiz(false); this.olaylar.kapandi?.();
  }

  _kur() {
    const D = (ad, f, s = '', ek) => el('button', { type: 'button', class: s, onClick: f }, ek ? [el('b', { metin: ad }), el('small', { metin: ek })] : ad);
    this.mangaY = d2('ot-mangalar'); this.uyeY = d2('ot-uyeler'); this.emirY = d2('ot-emirler'); this.duzenY = d2('ot-duzenler'); this.fuzeY = d2('ot-fuzeler'); this.araY = d2('ot-secim'); this.kayitY = d2('ot-kayit'); this.durumY = d2('ot-durum'); this.ipucu = el('p', { class: 'ot-ipucu' });
    this.tuval = el('canvas'); this.tuval.addEventListener('mousedown', (e) => this._bas(e)); this.tuval.addEventListener('contextmenu', (e) => e.preventDefault()); this.tuval.addEventListener('mouseleave', () => { this.imlec = null; });
    this.tuval.addEventListener('wheel', (e) => { e.preventDefault(); const a = this._yer(e); this.gor.o = kistir(this.gor.o * (e.deltaY < 0 ? 1.17 : 0.855), 0.45, 11); const b = this._yer(e); this.gor.x += a.x - b.x; this.gor.z += a.z - b.z; this._sinirla(); }, { passive: false });
    const git = (x, z, o) => () => { this.gor = { x, z, o }; ses.arayuz('gez'); }, p = this.c.oyuncu.konum;
    this.panel.replaceChildren(
      el('header', { class: 'ot-ust' }, el('h2', { metin: 'Ordu telsizi' }), this.durumY, D('Kapat', () => this.kapat(), 'ot-kapat')),
      el('section', { class: 'ot-sol' }, el('h3', { metin: 'Mangalar' }), this.mangaY, this.uyeY),
      el('section', { class: 'ot-orta' }, this.tuval, el('nav', { class: 'ot-yerler' }, D('Buradayım', git(p.x, p.z, 3)), D('Cephe', git(0, 4, 2.6)), D('Kasaba', git(0, 215, 2)), D('Havalimanı', git(0, 390, 1.8)), D('Geçit', git(0, -230, 1.8)), D('Volkarya', git(0, -590, 1.15))), this.ipucu, this.kayitY),
      el('section', { class: 'ot-sag' }, el('h3', { metin: 'Emir' }), this.emirY, this.fuzeY, el('h3', { metin: 'Düzen' }), this.duzenY, this.araY));
    this._emirYaz(); this._fuzeYaz(); this._duzenYaz(); this._mangaYaz(true); this._ipucuYaz(); this._kayitYaz();
  }
  _emirYaz() { this.emirY.replaceChildren(...SAF.map((e) => el('button', { type: 'button', class: (e.isaret && this.emir === e.k ? 'aktif' : ''), onClick: () => this._emirSec(e) }, [el('b', { metin: e.ad }), el('small', { metin: e.not })]))); }
  _emirSec(e) { if (e.isaret) { this.emir = e.k; this._fuzeYaz(); this.duraklar = []; ses.arayuz('gez'); this._emirYaz(); this._ipucuYaz(); } else this._gonder(e.k, null); }
  /** Füze desteği seçiliyken hangi rampadan isteneceği. */
  _fuzeYaz() {
    const F = this.c.fuzeler, ac = this.emir === 'fuze'; this.fuzeY.replaceChildren(); if (!ac || !F) return; const L = FUZE_SIRASI.filter((k) => FUZELER[k].ucus !== 'hava'); const hz = (k) => F.rampa[k].teknisyen && F.rampa[k].durum === 'hazir'; if (!this.fuze || !hz(this.fuze)) this.fuze = L.find(hz) ?? null;
    this.fuzeY.append(...L.map((k) => { const r = F.rampa[k]; return el('button', { type: 'button', class: this.fuze === k ? 'aktif' : '', disabled: !r.teknisyen, onClick: () => { this.fuze = k; ses.arayuz('gez'); this._fuzeYaz(); this._ipucuYaz(); } }, [el('b', { metin: FUZELER[k].ad }), el('small', { metin: !r.teknisyen ? 'teknisyen yok' : r.durum === 'hazir' ? 'hazır' : r.durum === 'dolum' ? 'doluyor' : 'meşgul' })]); }));
  }
  _fuzeIste(n) { const F = this.c.fuzeler; if (!this.fuze) { ses.arayuz('hata'); this.yaz('Teknisyenli ve dolu rampa yok. Kışlada teknisyen yetiştirip atış masasından görevlendir.'); return; } const e = F.istek(this.fuze, n.x, n.z); if (e) { ses.arayuz('hata'); this.yaz(e); return; } ses.arayuz('sec'); ses.telsiz(true); setTimeout(() => ses.telsiz(false), 500); this.yaz(`Füze desteği: ${FUZELER[this.fuze].ad}, ${this.c.harita._izgaraReferansi(n.x, n.z)} karesi.`); this._fuzeYaz(); this._yazSay = 0; }
  _duzenYaz() {
    const O = this.ordu; this.duzenY.replaceChildren(...DUZENLER.map((d) => el('button', { type: 'button', title: d.not, class: O.duzen === d.k ? 'aktif' : '', onClick: () => { O.duzen = d.k; ses.arayuz('gez'); this._duzenYaz(); } }, [duzenSimgesi(d.k), el('span', { metin: d.ad })])));
    const s = (ad, L) => el('div', {}, [el('span', { metin: ad }), ...L.map(([t, a, f]) => el('button', { type: 'button', class: a ? 'aktif' : '', metin: t, onClick: () => { f(); ses.arayuz('gez'); this._duzenYaz(); } }))]);
    this.araY.replaceChildren(s('Aralık', ARALIK.map(([t, v]) => [t, O.aralik === v, () => { O.aralik = v; }])), s('Tempo', [['Yürüyüş', !this.kosar, () => { this.kosar = false; }], ['Koşar adım', this.kosar, () => { this.kosar = true; }]]), s('Birlik', [['Manga manga', this.ayri, () => { this.ayri = true; }], ['Tek parça', !this.ayri, () => { this.ayri = false; }]]));
  }
  _mangaYaz(zorla) {
    const O = this.ordu, S = MANGALAR.map((m) => { const U = O.uyeler(m.no), h = U.filter((a) => O.uygun(a)); return { m, U, h }; }), im = S.map((s) => s.U.map((a) => a.ad + a.durumMetni + Math.round(a.can / a.enFazlaCan * 5)).join()).join('|') + [...O.secili]; if (!zorla && im === this._im) return; this._im = im;
    this.mangaY.replaceChildren(...S.map(({ m, U, h }) => { const g = h.find((a) => a.orduG), t = h.some((a) => a.hedefDusman); return el('button', { type: 'button', class: O.secili.has(m.no) ? 'aktif' : '', stil: { '--mr': m.renk }, onClick: () => this._sec(m.no) }, [el('kbd', { metin: String(m.no) }), el('b', { metin: m.ad }), el('span', { metin: `${h.length}/${U.length}` }), el('small', { class: t ? 'temas' : '', metin: t ? 'Temasta' : g ? this._harekatAdi(g.orduG) : h.length ? 'Serbest, hattı tutuyor' : 'Hazır asker yok' })]); }));
    const L = S.filter((s) => O.secili.has(s.m.no)).flatMap((s) => s.U.map((a) => [a, s.m]));
    this.uyeY.replaceChildren(...L.map(([a, m]) => el('div', { class: 'ot-uye' + (a.durumKodu !== 'gorevde' ? ' disi' : ''), stil: { '--mr': m.renk } }, [el('b', { metin: a.ad }), el('small', { metin: `${a.sinifAdi ?? a.tur.ad}, ${(a.durumMetni ?? '').toLocaleLowerCase('tr-TR')}` }), el('i', {}, el('s', { stil: { width: kistir(a.can / a.enFazlaCan, 0, 1) * 100 + '%' } })),
      el('span', {}, [el('button', { type: 'button', metin: 'Bul', onClick: () => { this.gor.x = a.konum.x; this.gor.z = a.konum.z; this.gor.o = Math.max(this.gor.o, 4); } }), a.cagirilabilir ? el('button', { type: 'button', metin: 'Yanıma çağır', onClick: () => { this.ordu.birak(a); this.olaylar.cagir?.(a); } }) : null, el('button', { type: 'button', metin: `${m.no % 4 + 1}. gruba`, title: 'Mangasını değiştir', onClick: () => { a.manga = m.no % 4 + 1; ses.arayuz('gez'); this._mangaYaz(true); } })])])));
    if (!L.length) this.uyeY.append(el('p', { metin: O.secili.size ? 'Bu grupta asker yok. Kışladan asker alabilirsin.' : 'Emir vermek için en az bir manga seç.' }));
  }
  _harekatAdi(g) { return { git: g.vardi ? 'Yerinde, mevzide' : 'İlerliyor', taarruz: g.vardi ? 'Hedefi aldı' : 'Taarruzda', ates: 'Baskı ateşinde', savun: g.vardi ? 'Mevzide' : 'Mevziye gidiyor', takip: 'Peşinde', cekil: g.vardi ? 'Geri hatta' : 'Çekiliyor' }[g.tur] ?? 'Görevde'; }
  _sec(n) { const S = this.ordu.secili; if (n === 0) S.size === 4 ? S.clear() : [1, 2, 3, 4].forEach((i) => S.add(i)); else S.has(n) ? S.delete(n) : S.add(n); ses.arayuz('gez'); this._mangaYaz(true); }
  _ipucuYaz() { const e = emirAl(this.emir); this.ipucu.textContent = this.duraklar.length ? `${this.duraklar.length} durak eklendi. Son noktaya Shift olmadan bas, emir gitsin.` : this.emir === 'fuze' ? (this.fuze ? `${FUZELER[this.fuze].ad} nereye düşsün? Haritaya bas.` : 'Hazır rampa yok: teknisyen ve dolu füze gerekir.') : this.emir === 'ates' ? 'Ateş edilecek yere bas.' : `${e.ad.toLocaleLowerCase('tr-TR').replace(/^./, (h) => h.toLocaleUpperCase('tr-TR'))}: noktaya bas, yön için sürükle. Shift ile durak ekle.`; }
  _kayitYaz() { this.kayitY.replaceChildren(...this.kayit.slice(0, 4).map((k) => el('p', {}, [el('time', { metin: k.s }), ' ' + k.t]))); }
  yaz(t) { this.kayit.unshift({ s: this.c?.dunya.zaman?.saatMetni ?? '', t }); this.kayit.length = Math.min(8, this.kayit.length); if (this.acik) this._kayitYaz(); }

  _tusIsle(e) {
    const k = e.code; if (k === 'Escape' || k === 'Digit6' || k === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); if (k === 'Escape' && (this.duraklar.length || this.sur)) { this.duraklar = []; this.sur = null; this._ipucuYaz(); return; } this.kapat(); return; }
    const d = /^Digit([1-5])$/.exec(k); if (d) { this._sec(+d[1] % 5); e.preventDefault(); } if (k === 'KeyQ' || k === 'KeyE') { const i = DUZENLER.findIndex((x) => x.k === this.ordu.duzen); this.ordu.duzen = DUZENLER[(i + (k === 'KeyE' ? 1 : DUZENLER.length - 1)) % DUZENLER.length].k; ses.arayuz('gez'); this._duzenYaz(); } e.stopPropagation();
  }
  _yer(e) { const r = this.tuval.getBoundingClientRect(); return { x: this.gor.x + (e.clientX - r.left - r.width / 2) / this.gor.o, z: this.gor.z + (e.clientY - r.top - r.height / 2) / this.gor.o }; }
  _sinirla() { this.gor.x = kistir(this.gor.x, -260, 260); this.gor.z = kistir(this.gor.z, -860, 500); }
  _bas(e) { e.preventDefault(); document.activeElement?.blur?.(); if (e.button === 0) { const p = this._yer(e); this.sur = { tip: 'nokta', p, son: p }; } else this.sur = { tip: 'kay', x: e.clientX, y: e.clientY }; }
  _surukle(e) { this.imlec = e.target === this.tuval ? this._yer(e) : null; const s = this.sur; if (!s) return; if (s.tip === 'kay') { this.gor.x -= (e.clientX - s.x) / this.gor.o; this.gor.z -= (e.clientY - s.y) / this.gor.o; s.x = e.clientX; s.y = e.clientY; this._sinirla(); } else s.son = this._yer(e); }
  _yon(s) { const dx = s.son.x - s.p.x, dz = s.son.z - s.p.z; if (Math.hypot(dx, dz) * this.gor.o < 14) { const M = this.ordu.mevcut([...this.ordu.secili]); if (!M.length) return 0; let x = 0, z = 0; for (const a of M) { x += a.konum.x; z += a.konum.z; } const b = this.duraklar.at(-1)?.nokta; x = b ? b.x : x / M.length; z = b ? b.z : z / M.length; return Math.atan2(-(s.p.x - x), -(s.p.z - z)); } return Math.atan2(-dx, -dz); }
  _birakti(e) {
    const s = this.sur; this.sur = null; if (!s || s.tip !== 'nokta') return; if (this.emir === 'fuze') { this._fuzeIste(s.p); return; } const n = new THREE.Vector3(s.p.x, 0, s.p.z), yon = this._yon(s);
    if (e.shiftKey && this.emir !== 'ates') { this.duraklar.push({ nokta: n, yon }); ses.arayuz('gez'); this._ipucuYaz(); return; } this._gonder(this.emir, n, yon);
  }
  _gonder(k, n, yon) {
    const O = this.ordu, M = O.mevcut([...O.secili]); if (!M.length) { ses.arayuz('hata'); this.yaz('Seçili mangalarda emir alacak asker yok.'); return; } let kuyruk = [], ilk = n, y = yon; if (this.duraklar.length && n) { const T = [...this.duraklar, { nokta: n, yon }]; ilk = T[0].nokta; y = T[0].yon; kuyruk = T.slice(1); } this.duraklar = [];
    const tesis = k === 'taarruz' && n && !kuyruk.length ? this.c.dunya.ulke?.tesisler.find((t) => t.can > 0 && t.can < 1e8 && Math.hypot(t.konum.x - n.x, t.konum.z - n.z) < t.r + 4) : null;
    O.topluEmir(M, k, { nokta: ilk, yon: y, kuyruk, kosar: this.kosar, ayri: this.ayri, tesis }); O.cevap(M, k); ses.arayuz('sec'); ses.telsiz(true); setTimeout(() => ses.telsiz(false), 500);
    const ad = O.secili.size === 4 ? 'Bütün birlik' : MANGALAR.filter((m) => O.secili.has(m.no)).map((m) => m.ad).join(', '), kare = n ? this.c.harita._izgaraReferansi(n.x, n.z) : '', t = emirBul(k).ad.toLocaleLowerCase('tr-TR'); this.yaz(`${ad}: ${t}${kare ? ', ' + kare + ' karesi' : ''}${tesis ? `, hedef ${tesis.ad.toLocaleLowerCase('tr-TR')}` : ''}.`); this._ipucuYaz(); this._yazSay = 0;
  }

  guncelle(dt) {
    if (!this.acik) return; if ((this._yazSay -= dt) <= 0) { this._yazSay = 0.5; this._mangaYaz(); if (this.emir === 'fuze') this._fuzeYaz(); const d = this.c.dalgalar.aktifDusmanlar.filter((x) => x.canli && !x.garnizon), M = this.ordu.mevcut([1, 2, 3, 4]); this.durumY.textContent = `${this.c.dunya.zaman?.saatMetni ?? ''}   ${M.length} asker emirde   ${d.length ? 'Sınırda temas var' : 'Hat sakin'}`; }
    if ((this._cs = (this._cs ?? 0) - dt) > 0) return; this._cs = 1 / 30; this._ciz();
  }
  _ciz() {
    const T = this.tuval, k = Math.min(devicePixelRatio || 1, 2), W = Math.round(T.clientWidth * k), H = Math.round(T.clientHeight * k); if (!W) return; if (T.width !== W || T.height !== H) { T.width = W; T.height = H; } const g = T.getContext('2d'), o = this.gor.o * k, h = this.c.harita, O = this.ordu;
    h.tabloCiz(g, W, H, { x: this.gor.x, z: this.gor.z, olcek: o, dpr: k, dusman: this.c.dalgalar.aktifDusmanlar, sade: true }); g.save(); g.translate(W / 2 - this.gor.x * o, H / 2 - this.gor.z * o); g.lineCap = g.lineJoin = 'round';
    /* manga renkleri: her askerin altında halka */
    for (const m of MANGALAR) for (const a of O.uyeler(m.no)) { if (!a.sahadaMi) continue; g.strokeStyle = m.renk; g.globalAlpha = O.secili.has(m.no) ? 1 : 0.35; g.lineWidth = 2.2 * k; g.beginPath(); g.arc(a.konum.x * o, a.konum.z * o, 12.5 * k, 0, 7); g.stroke(); } g.globalAlpha = 1;
    /* yürüyen harekâtlar */
    for (const G of O.harekatlar) { const r = emirBul(G.tur)?.renk ?? '#fff'; if (G.tur === 'ates') { this._halka(g, G.alan, o, k, 8.5, r); g.strokeStyle = r; g.globalAlpha = 0.35; g.lineWidth = 1.4 * k; for (const a of G.uyeler) { g.beginPath(); g.moveTo(a.konum.x * o, a.konum.z * o); g.lineTo(G.alan.x * o, G.alan.z * o); g.stroke(); } g.globalAlpha = 1; continue; } if (G.tur === 'takip') continue; const P = [G.cipa, ...(G.vardi ? [] : G.yol.slice(G.i)), ...G.kuyruk.map((q) => q.nokta)]; this._yolCiz(g, P, o, k, r); this._ok(g, P.at(-1), G.kuyruk.at(-1)?.yon ?? G.sonYaw ?? G.yaw, o, k, r); }
    const e = emirAl(this.emir), s = this.sur?.tip === 'nokta' ? this.sur : this.imlec ? { p: this.imlec, son: this.imlec, uc: true } : null; if (this.duraklar.length || s) {
      const P = [...this.duraklar.map((q) => q.nokta), ...(s ? [s.p] : [])]; if (this.duraklar.length) this._yolCiz(g, P, o, k, '#fff'); for (const q of this.duraklar) this._ok(g, q.nokta, q.yon, o, k, '#fff');
      if (s) { g.globalAlpha = s.uc ? 0.55 : 1; if (this.emir === 'fuze') this._halka(g, s.p, o, k, FUZELER[this.fuze ?? 'sahbaz'].R, e.renk); else if (this.emir === 'ates') this._halka(g, s.p, o, k, 8.5, e.renk); else { const y = this._yon(s), M = O.mevcut([...O.secili]); for (const [G, c] of O.dagilim(M, y, this.ayri)) { const S = Math.sin(y), C = Math.cos(y); g.fillStyle = MANGALAR[G[0].manga - 1]?.renk ?? e.renk; for (const [a, b] of duzenYerleri(O.duzen, G.length, O.aralik)) { const x = s.p.x + C * (a + c.yan) - S * (b + c.ileri), z = s.p.z - S * (a + c.yan) - C * (b + c.ileri); g.beginPath(); g.arc(x * o, z * o, Math.max(3 * k, 0.45 * o), 0, 7); g.fill(); } } this._ok(g, s.p, y, o, k, e.renk); } g.globalAlpha = 1; }
    } g.restore();
  }
  _halka(g, p, o, k, r, c) { g.strokeStyle = c; g.lineWidth = 2.4 * k; g.setLineDash([7 * k, 5 * k]); g.beginPath(); g.arc(p.x * o, p.z * o, r * o, 0, 7); g.stroke(); g.setLineDash([]); g.beginPath(); for (const [x, y] of [[1, 0], [0, 1]]) { g.moveTo(p.x * o - x * 8 * k, p.z * o - y * 8 * k); g.lineTo(p.x * o + x * 8 * k, p.z * o + y * 8 * k); } g.stroke(); }
  _yolCiz(g, P, o, k, c) { for (const [w, r] of [[5 * k, 'rgba(6,9,7,.6)'], [2.3 * k, c]]) { g.lineWidth = w; g.strokeStyle = r; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p.x * o, p.z * o) : g.moveTo(p.x * o, p.z * o))); g.stroke(); } }
  _ok(g, p, y, o, k, c) { g.save(); g.translate(p.x * o, p.z * o); g.rotate(-y); for (const [w, r] of [[6 * k, 'rgba(6,9,7,.7)'], [2.8 * k, c]]) { g.lineWidth = w; g.strokeStyle = r; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -30 * k); g.moveTo(-7 * k, -22 * k); g.lineTo(0, -30 * k); g.lineTo(7 * k, -22 * k); g.stroke(); } g.restore(); }
}

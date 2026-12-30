/* ============================================================
   Arayuz.js — ÇEVRİMİÇİ EKRANLAR

   Durum köşesi, yazışma, oyuncu listesi (tablet), telsiz tuş
   takımı, depo, garaj, general, sıhhiye çağrısı, ölüm ekranı.
   Açılan her pencere fareyi serbest bırakır, kapanınca geri verir.
   ============================================================ */
import { el, kistir, sayiBicim } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { ULKELER, MESLEK, rutbe } from './Veri.mjs';
import { KONUSMA } from './GeneralSozu.js';

const P = (n) => sayiBicim(Math.round(n)) + ' ₺', SURE = (s) => (s < 3600 ? `${Math.max(1, Math.round(s / 60))} dk` : `${(s / 3600).toFixed(s < 36000 ? 1 : 0).replace('.', ',')} saat`);
const KN = { yakin: 'Yakın', telsiz: 'Telsiz', ulke: 'Ülke', genel: 'Genel' };

export class Arayuz {
  constructor(mod) {
    this.m = mod; this.pencere = null; this.kanal = 'yakin'; this.cagrilar = new Map(); const D = (o, ...c) => el('div', o, ...c); this.kok = D({ id: 'cv-ui' }); document.body.append(this.kok);
    this.durum = D({ id: 'cv-durum' }, this.ruY = D({ class: 'cv-rutbe' }, this.ruA = el('b'), this.ruC = el('span', { class: 'cv-cubuk' }, el('i'))), this.telY = D({ class: 'cv-tel' }, el('kbd'), this.telF = el('b'), this.telA = el('span'))); this.kok.append(this.durum);
    this.konusan = D({ id: 'cv-konusan' }); this.kok.append(this.konusan); this.sohbet = D({ id: 'cv-sohbet' }, this.akis = D({ class: 'cs-akis', role: 'log', 'aria-live': 'polite' })); this.kok.append(this.sohbet); this._yazismaKur();
    this.olum = D({ id: 'cv-olum', hidden: true }, el('span', { metin: 'Öldün' }), this.olN = el('small'), D({}, this.olD = el('button', { type: 'button', metin: 'Sığınakta doğ', onClick: () => { this.m.hat.yolla('dog'); } }), this.olM = el('button', { type: 'button', metin: 'Sıhhiye çağır', onClick: () => { this.m.hat.yolla('medik'); this.olM.disabled = true; setTimeout(() => { this.olM.disabled = false; }, 15000); } }))); this.kok.append(this.olum); this.duyuruY = D({ id: 'cv-duyuru', role: 'status' }); this.kok.append(this.duyuruY); this.akinY = D({ id: 'cv-akin', hidden: true }); this.kok.append(this.akinY); this.ilY = D({ id: 'cv-iletken', hidden: true }); this.kok.append(this.ilY); this._yazT = setInterval(() => this._solan(), 1000);
  }
  goster(v) { this.kok.classList.toggle('acik', v); const q = document.querySelector('.hud-sag-ust'), t = [...document.querySelectorAll('.hud-sol-alt .bagir-kisayol')].find((n) => n.querySelector('kbd')?.textContent === 'Tab')?.lastChild; if (v) q?.append(this.durum); else this.kok.append(this.durum); if (t) t.textContent = v ? ' OYUNCULAR' : ' BAĞIR'; if (!v) { this.kapat(); this.yazKapat(); } }
  get acik() { return !!this.pencere || !this.yz.hidden; }
  /** Esc: açık olan kapanır. @returns {boolean} */
  esc() { if (!this.yz.hidden) this.yazKapat(); else if (this.pencere) this.kapat(); else return false; return true; }

  /* ---------------- durum köşesi ---------------- */
  durumYaz() {
    const s = this.m.sen, R = rutbe(s.ulke, s.rutbe); this.ruA.textContent = R.ad; this.ruC.firstChild.style.transform = `scaleX(${R.xp > 0 ? kistir(s.xp / R.xp, 0, 1) : 1})`; this.ruC.classList.toggle('dolu', R.xp > 0 && s.xp >= R.xp); this.telY.firstChild.textContent = this.m.tusAd('telsiz'); this.telF.textContent = s.telsizYasak ? 'Telsiz yasak' : s.frekans ? s.frekans.replace(/(\d{3})/, '$1.') : 'Telsiz kapalı'; this.telA.textContent = s.frekans && this.m.telsiz?.f === s.frekans ? `${this.m.telsiz.ad ? this.m.telsiz.ad + ', ' : ''}${this.m.telsiz.L.length} kişi` : '';
  }
  sesDurum() { const S = this.m.ses, d = S.tel ? 'tel' : S.yakin ? (S.konusuyor ? 'kon' : 'acik') : ''; if (d !== this._sd) { this._sd = d; this.telY.dataset.ses = d; } }
  konusanlar(L) { const im = L.map((k) => k.id + (k.tel ? 't' : 'y')).join(); if (im === this._km) return; this._km = im; this.konusan.replaceChildren(...L.slice(0, 5).map((k) => el('div', { class: k.tel ? 'tel' : 'yakin' }, el('i'), el('b', { metin: k.ad }), el('span', { metin: k.tel ? 'telsiz' : 'yakında' })))); }

  /* ---------------- yazışma ---------------- */
  /** T: yazışma penceresi. Üstte defter, altında kime yazdığın ve yazı kutusu. */
  _yazismaKur() {
    const kapat = () => this.yazKapat(), dur = (e) => e.stopPropagation(); this.gir = el('input', { type: 'text', maxlength: '160', 'aria-label': 'Mesaj', autocomplete: 'off', spellcheck: 'false' }); this.kanalD = Object.keys(KN).map((k) => el('button', { type: 'button', role: 'tab', 'data-k': k, metin: KN[k], onClick: () => { this.kanal = k; this._kanalYaz(); ses.arayuz('gez'); this.gir.focus(); } }));
    this.yz = el('section', { id: 'cv-yazisma', hidden: true, role: 'dialog', 'aria-label': 'Yazışma' }, el('header', {}, el('h2', { metin: 'Yazışma' }), this.yzS = el('span'), el('button', { type: 'button', class: 'cv-x', 'aria-label': 'Kapat', title: 'Kapat (Esc)', metin: '×', onClick: kapat })), this.defY = el('div', { class: 'yz-defter', role: 'log', tabindex: '-1' }), el('nav', { role: 'tablist', 'aria-label': 'Kime' }, ...this.kanalD), el('form', { onSubmit: (e) => { e.preventDefault(); this._yolla(); } }, this.gir, el('button', { type: 'submit', class: 'cv-ana', metin: 'Gönder' })), this.yzA = el('p'));
    this.yzP = el('div', { id: 'cv-yazisma-zemin', hidden: true, onMousedown: kapat }); this.kok.append(this.yzP, this.yz);
    this.gir.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); this.yazKapat(); } else if (e.key === 'Tab') { e.preventDefault(); const L = Object.keys(KN); this.kanal = L[(L.indexOf(this.kanal) + (e.shiftKey ? L.length - 1 : 1)) % L.length]; this._kanalYaz(); } }); this.gir.addEventListener('keyup', dur); this._defterCiz();
  }
  yaz() { if (this.pencere || !this.m.acik || !this.yz.hidden) return; this.yz.hidden = this.yzP.hidden = false; this.sohbet.hidden = true; this._kanalYaz(); this.yzS.textContent = this._damga(this.m.gun, this.m.D.zaman.saat); this.defY.scrollTop = 1e7; this.m.fareBirak(true); ses.arayuz('ac'); setTimeout(() => { if (!this.yz.hidden) { this.gir.value = ''; this.gir.focus(); this.defY.scrollTop = 1e7; } }, 20); }
  yazKapat() { if (this.yz.hidden) return; this.yz.hidden = this.yzP.hidden = true; this.sohbet.hidden = false; this.gir.value = ''; this.gir.blur(); this.kapS = performance.now(); this.m.fareAl(); }
  _kanalYaz() { const s = this.m.sen; for (const b of this.kanalD) { const v = b.dataset.k === this.kanal; b.classList.toggle('secili', v); b.setAttribute('aria-selected', String(v)); } this.gir.placeholder = 'Mesajını yaz, Enter ile gönder'; this.yzA.textContent = this.kanal === 'telsiz' ? (s?.frekans ? `${s.frekans.replace(/(\d{3})/, '$1.')} frekansındaki herkes duyar.` : 'Telsizin kapalı. 6 ile açıp bir frekansa bağlan.') : this.kanal === 'yakin' ? 'Yakınındakiler görür.' : this.kanal === 'ulke' ? `${ULKELER[s?.ulke]?.ad ?? 'Ülken'} tarafındaki herkes görür.` : 'Sunucudaki herkes görür.'; }
  _yolla() { const m = this.gir.value.trim(); if (m) this.m.hat.yolla('yazi', { k: this.kanal, m }); this.yazKapat(); }
  /* defter: oyun günü ve saatiyle; sekme kapanana kadar durur, çevrimiçinden çıkmak silmez */
  _damga(g, s) { const d = Math.floor((s ?? 0) * 60) % 1440; return `${g ?? 1}. gün ${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`; }
  get defter() { if (!this._def) { try { this._def = JSON.parse(sessionStorage.getItem('borgenekon.yazisma') ?? '[]'); } catch { this._def = []; } } return this._def; }
  deftereYaz(o) { const yerel = this.m.D.zaman.saat, fark = Math.abs((o.s ?? yerel) - yerel), q = { g: o.g ?? this.m.gun ?? 1, s: fark < 1 ? yerel : o.s, k: o.k, u: o.ulke, r: rutbe(o.ulke, o.rutbe).ad, ad: o.ad, m: o.m, b: o.id === this.m.sen?.id ? 1 : 0 }; this.defter.push(q); if (this.defter.length > 600) this.defter.shift(); try { sessionStorage.setItem('borgenekon.yazisma', JSON.stringify(this.defter)); } catch { /* yer yok: bellekte durur */ } const alt = this.defY.scrollHeight - this.defY.scrollTop - this.defY.clientHeight < 40; this.defY.querySelector('.bos')?.remove(); this.defY.append(this._satirY(q)); while (this.defY.children.length > 600) this.defY.firstChild.remove(); if (alt) this.defY.scrollTop = 1e7; }
  _satirY(q) { return el('p', { 'data-k': q.k, class: q.b ? 'ben' : '' }, el('time', { metin: this._damga(q.g, q.s) }), el('i', { metin: KN[q.k] ?? '' }), el('b', { metin: `${q.r} ${q.ad}` }), el('span', { metin: q.m })); }
  _defterCiz() { this.defY.replaceChildren(...(this.defter.length ? this.defter.map((q) => this._satirY(q)) : [el('p', { class: 'bos', metin: 'Henüz yazışma yok. İlk sözü sen söyle.' })])); }
  satir(o) { const r = o.id ? rutbe(o.ulke, o.rutbe).ad : '', n = el('p', { 'data-k': o.k }, o.k !== 'yakin' && KN[o.k] ? el('span', { metin: KN[o.k] }) : null, o.ad ? el('b', { metin: `${r} ${o.ad}: ` }) : null, o.m); n._t = performance.now(); this.akis.append(n); while (this.akis.children.length > 60) this.akis.firstChild.remove(); this.akis.scrollTop = 1e6; }
  _solan() { const t = performance.now(); for (const n of this.akis.children) n.classList.toggle('eski', t - n._t > 14000); }

  /* ---------------- bildirimler ---------------- */
  duyuru(m, k = '') { this.duyuruY.textContent = m; this.duyuruY.className = 'gor ' + k; clearTimeout(this._dt); this._dt = setTimeout(() => { this.duyuruY.className = ''; }, 7000); ses.arayuz(k === 'tehlike' ? 'hata' : 'bildirim'); }
  akin(m, sn, dost) { this.akinY.hidden = !m; if (m) { this.akinY.className = dost ? 'dost' : ''; this.akinY.replaceChildren(el('b', { metin: m }), el('span', { metin: sn })); } }
  olumAc(o) { this.olum.hidden = false; this.olN.textContent = o.metin ?? ''; this.medikYaz(o.medik ?? 0); this.olD.textContent = this.m.sen.ulke === 'bagimsiz' ? 'Kulübende doğ' : 'Sığınakta doğ'; this.kapat(); this.m.fareBirak(); }
  medikYaz(n) { this.olM.hidden = !(n > 0); }
  olumKapat() { this.olum.hidden = true; this.m.fareAl(); }

  /* ---------------- pencereler ---------------- */
  _ac(ad, icerik, sinif = '') { this.kapat(true); const k = this.pencere = el('section', { class: 'cv-pencere ' + sinif, role: 'dialog', 'aria-label': ad }, icerik); k.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); this.kapat(); } e.stopPropagation(); }); k.addEventListener('keyup', (e) => e.stopPropagation()); this.kok.append(k); this.m.fareBirak(); ses.arayuz('ac'); k.tabIndex = -1; k.focus({ preventScroll: true }); return k; }
  kapat(sessiz = false) { if (!this.pencere) return; this.kapS = performance.now(); const p = this.pencere; this.pencere = null; this._listeT && clearInterval(this._listeT); this._listeT = null; p.kapandi?.(); p.remove(); if (!sessiz) { ses.arayuz('geri'); this.m.fareAl(); } }
  _bas(ad, alt = '') { return el('header', {}, el('h2', { metin: ad }), alt ? el('p', { metin: alt }) : null, el('button', { type: 'button', class: 'cv-kapa', 'aria-label': 'Kapat', metin: '×', onClick: () => this.kapat() })); }

  /** Tablette oyuncu listesi */
  liste() { const g = el('div', { class: 'cl-govde' }), k = this._ac('Oyuncular', el('div', { class: 'cl-tablet' }, this._bas('Oyuncular'), g), 'liste'); this._lg = g; this._lb = k.querySelector('header'); this.m.hat.yolla('liste'); this._listeT = setInterval(() => this.m.hat.yolla('liste'), 3000); }
  listeYaz(o) {
    if (!this._lg?.isConnected) return; const G = this._lg, U = Object.keys(ULKELER), top = G.scrollTop; this._lb.querySelector('p')?.remove(); this._lb.querySelector('h2').after(el('p', { metin: `${o.L.length} / ${o.en} kişi` })); const N = []; for (const u of U) { const L = o.L.filter((q) => q.ulke === u).sort((a, b) => b.rutbe - a.rutbe || a.ad.localeCompare(b.ad, 'tr')); if (!L.length) continue; N.push(el('h3', { stil: { '--u': ULKELER[u].renk2 } }, ULKELER[u].ad, el('span', { metin: String(L.length) }))); for (const q of L) { const im = el('img', { alt: '', class: 'cl-yuz' }); im.src = this.m.yuzler.al(q, im); N.push(el('div', { class: 'cl-kisi' + (q.id === this.m.sen.id ? ' ben' : '') + (q.olu ? ' olu' : '') }, im, el('div', {}, el('b', { metin: `${q.ad} ${q.soyad}` }), el('span', { metin: `${rutbe(q.ulke, q.rutbe).ad} · ${MESLEK[q.meslek]?.ad ?? ''}` })), el('span', { class: 'cl-sure', metin: SURE(q.sure) }), el('span', { class: 'cl-ping' + (q.ping > 150 ? ' kotu' : q.ping > 80 ? ' orta' : ''), metin: `${q.ping} ms` }), q.id === this.m.sen.id ? el('span', { class: 'cl-sus' }) : el('button', { type: 'button', class: 'cl-sus', metin: this.m.ses.sessizler?.has(q.id) ? 'Sesi aç' : 'Sustur', onClick: (e) => { const S = (this.m.ses.sessizler ??= new Set()); S.has(q.id) ? S.delete(q.id) : S.add(q.id); e.target.textContent = S.has(q.id) ? 'Sesi aç' : 'Sustur'; } }))); } } G.replaceChildren(...N); G.scrollTop = top;
  }
  telsizGeldi() { this.durumYaz(); }

  /** Karşındakine para ver. */
  ver(kime) { const s = this.m.sen, B = el('div', { class: 'cd-govde' }); this._ac('Ver', el('div', { class: 'cv-kart' }, this._bas(`${kime.ad}, para ver`, P(s.para)), B), 'canta'); for (const n of [100, 500, 2000, 10000]) B.append(el('button', { type: 'button', class: 'cd-urun esya', disabled: s.para < n, onClick: () => { this.m.hat.yolla('ver', { id: kime.id, k: 'para', n }); this.kapat(); } }, el('b', { metin: P(n) }), el('span', { metin: 'Ver' }))); }

  /** Sağ tık: karşındakinin kartı */
  kisi(q) { this._kk = q.id; const s = this.m.sen, K = this._ac(q.ad, el('div', { class: 'cv-kart dar' }, this._bas(q.ad, `${rutbe(q.kimlik.ulke, q.kimlik.rutbe).ad}, ${ULKELER[q.kimlik.ulke].ad}`), this._ki = el('div', { class: 'ck-icerik' })), 'kisi'); void K; void s; this.m.hat.yolla('bak', { id: q.id }); this._kisiCiz(q, null); }
  bakGeldi(o) { const q = this.m.oyuncular.get(o.id); if (q && this._kk === o.id && this.pencere?.classList.contains('kisi')) this._kisiCiz(q, o); }
  _kisiCiz(q, o) { const s = this.m.sen, I = this._ki, M = []; if (o?.ust) { const u = o.enXp > 0 ? kistir(o.xp / o.enXp, 0, 1) : 1; M.push(el('div', { class: 'ck-cubuk' }, el('span', { metin: 'Rütbe çubuğu' }), el('div', {}, el('i', { stil: { transform: `scaleX(${u})` } })), el('b', { metin: o.enXp > 0 ? `${Math.round(u * 100)}%` : 'En üst rütbe' }))); if (o.enXp > 0) M.push(el('button', { type: 'button', class: 'cv-ana', disabled: !o.terfi, metin: o.terfi ? `${rutbe(q.kimlik.ulke, q.kimlik.rutbe + 1).ad} yap` : 'Çubuk dolunca terfi verebilirsin', onClick: () => { this.m.hat.yolla('terfi', { id: q.id }); this.kapat(); } })); } if (o) M.push(el('p', { metin: `${MESLEK[o.meslek]?.ad ?? ''} · Toplam ${SURE(o.sure ?? 0)}` })); if (q.kimlik.olu) M.push(el('button', { type: 'button', metin: s.meslek === 'sihhiye' ? 'Tedavi et' : 'Ayağa kaldır', onClick: () => { this.kapat(); this.m.kaldir(q); } })); else M.push(el('button', { type: 'button', metin: 'Para ver', onClick: () => this.ver({ id: q.id, ad: q.ad }) })); I.replaceChildren(...M); }

  /** Yetkili general: oyunu öğretir, komşuları anlatır */
  general(yol = null) { const s = this.m.sen, K = KONUSMA(s, this.m), d = yol ? K.konular.find((q) => q.k === yol) : null; this._ac('General', el('div', { class: 'cv-kart' }, this._bas(K.ad, ULKELER[s.ulke].ad), el('p', { class: 'cg-soz', metin: d ? d.cevap : K.selam }), el('div', { class: 'cg-soru' }, K.konular.filter((q) => q !== d).map((q) => el('button', { type: 'button', metin: q.soru, onClick: () => this.general(q.k) })), el('button', { type: 'button', class: 'cg-son', metin: 'Emredersiniz', onClick: () => this.kapat() }))), 'general'); this.m.ses.seslendir(d ? d.cevap : K.selam, { id: 0, ad: K.ad, gor: { ses: 0.82 } }, false); }

  /** Sıhhiyeciye gelen çağrı */
  cagri(o) { this.cagrilar.set(o.id, { ...o, t: performance.now() }); this.m.bilgi(`${o.ad} yaralı, ${o.u} metre ötede`, 'kotu'); }
  iletken(ic) { this.ilY.hidden = !ic; if (ic && this._il !== ic) this.ilY.textContent = ic; this._il = ic; }
  yikim() { clearInterval(this._yazT); this.kok.remove(); }
}
void ayarlar;

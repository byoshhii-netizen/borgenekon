/* ============================================================
   Arayuz.js — ÇEVRİMİÇİ EKRANLAR

   Durum köşesi, mevki çubuğu, yazışma, basılı tutunca görünen
   oyuncu tablosu, general, kişi kartı, doğuş haritası. Açılan her
   pencere fareyi serbest bırakır, kapanınca geri verir; oyuncu
   tablosu bırakmaz, tuşu salınca kaybolur.
   ============================================================ */
import { el, kistir, sayiBicim } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { ULKELER, MESLEK, rutbe } from './Veri.mjs';
import { KONUSMA } from './GeneralSozu.js';
import { UR, mevkiOzeti } from './HaritaKatmani.js';

const P = (n) => sayiBicim(Math.round(n)) + ' ₺', SURE = (s) => (s < 3600 ? `${Math.max(1, Math.round(s / 60))} dk` : `${(s / 3600).toFixed(s < 36000 ? 1 : 0).replace('.', ',')} saat`);
const KN = { yakin: 'Yakın', telsiz: 'Telsiz', ulke: 'Ülke', genel: 'Genel' };

export class Arayuz {
  constructor(mod) {
    this.m = mod; this.pencere = null; this.kanal = 'yakin'; this.cagrilar = new Map(); const D = (o, ...c) => el('div', o, ...c); this.kok = D({ id: 'cv-ui' }); document.body.append(this.kok);
    this.durum = D({ id: 'cv-durum' }, this.ruY = D({ class: 'cv-rutbe' }, this.ruA = el('b'), this.ruC = el('span', { class: 'cv-cubuk' }, el('i'))), this.telY = D({ class: 'cv-tel' }, el('kbd'), this.telF = el('b'), this.telA = el('span')), this.mikY = D({ class: 'cv-mik' }, el('kbd'), this.mikD = el('i', {}, el('u')), this.mikA = el('span'))); this.kok.append(this.durum);
    this.konusan = D({ id: 'cv-konusan' }); this.kok.append(this.konusan); this.sohbet = D({ id: 'cv-sohbet' }, this.akis = D({ class: 'cs-akis', role: 'log', 'aria-live': 'polite' })); this.kok.append(this.sohbet); this._yazismaKur();
    this.olum = D({ id: 'cv-olum', hidden: true }, el('header', {}, el('h2', { metin: 'Vuruldun' }), this.olN = el('p')), D({ class: 'do-govde' }, this.olL = el('div', { class: 'do-liste', role: 'listbox', 'aria-label': 'Nerede doğacaksın' }), this.olT = el('canvas', { class: 'do-harita', 'aria-hidden': 'true' })), el('footer', {}, this.olM = el('button', { type: 'button', metin: 'Sıhhiye çağır', onClick: () => { this.m.hat.yolla('medik'); this.olM.disabled = true; setTimeout(() => { this.olM.disabled = false; }, 15000); } }), this.olD = el('button', { type: 'button', class: 'cv-ana', onClick: () => this._dog() }))); this.olT.addEventListener('click', (e) => this._dogusTikla(e)); this.kok.append(this.olum);
    this.bolY = D({ id: 'cv-mevki', hidden: true }, el('b'), el('i', {}, el('u')), el('span')); this.kok.append(this.bolY); this.tabY = el('section', { id: 'cv-tablo', hidden: true, 'aria-label': 'Oyuncular' }); this.kok.append(this.tabY); window.addEventListener('mousedown', this._tabTik = () => { if (!this.tabY.hidden && !this.tabF) { this.tabF = true; this.tabY.classList.add('fareli'); this.m.fareBirak(); } }, true);
    this.harY = D({ id: 'bh-mevki' }); this.duyuruY = D({ id: 'cv-duyuru', role: 'status' }); this.kok.append(this.duyuruY); this.akinY = D({ id: 'cv-akin', hidden: true }); this.kok.append(this.akinY); this.ilY = D({ id: 'cv-iletken', hidden: true }); this.kok.append(this.ilY); this._yazT = setInterval(() => this._solan(), 1000);
  }
  goster(v) { this.kok.classList.toggle('acik', v); const q = document.querySelector('.hud-sag-ust'), t = [...document.querySelectorAll('.hud-sol-alt .bagir-kisayol')].find((n) => n.querySelector('kbd')?.textContent === 'Tab')?.lastChild; if (v) q?.append(this.durum); else this.kok.append(this.durum); if (t) t.textContent = v ? ' OYUNCULAR' : ' BAĞIR'; if (!v) { this.kapat(); this.yazKapat(); this.tablo(false); this.bolgeYaz(null); this.olum.hidden = true; clearInterval(this._dT); } }
  get acik() { return !!this.pencere || !this.yz.hidden; }
  /** Esc: açık olan kapanır. @returns {boolean} */
  esc() { if (!this.yz.hidden) this.yazKapat(); else if (this.pencere) this.kapat(); else return false; return true; }

  /* ---------------- durum köşesi ---------------- */
  durumYaz() {
    const s = this.m.sen, R = rutbe(s.ulke, s.rutbe); this.ruA.textContent = R.ad; this.ruC.firstChild.style.transform = `scaleX(${R.xp > 0 ? kistir(s.xp / R.xp, 0, 1) : 1})`; this.ruC.classList.toggle('dolu', R.xp > 0 && s.xp >= R.xp); this.mikY.firstChild.textContent = this.m.tusAd('cvYakin'); this.telY.firstChild.textContent = this.m.tusAd('telsiz'); this.telF.textContent = s.telsizYasak ? 'Telsiz yasak' : s.frekans ? s.frekans.replace(/(\d{3})/, '$1.') : 'Telsiz kapalı'; this.telA.textContent = s.frekans && this.m.telsiz?.f === s.frekans ? `${this.m.telsiz.ad ? this.m.telsiz.ad + ', ' : ''}${this.m.telsiz.L.length} kişi` : '';
  }
  sesDurum() {
    const S = this.m.ses, d = `${S.tel ? 't' : ''}${S.yakin ? (S.konusuyor ? 'k' : 'a') : ''}`; if (d !== this._sd) { this._sd = d; this.telY.classList.toggle('canli', S.tel); this.mikY.dataset.ses = S.yakin ? 'acik' : 'kapali'; this.mikA.textContent = S.yakin ? 'Mikrofon açık' : 'Mikrofon kapalı'; } if (S.yakin || S.tel) this.mikD.firstChild.style.transform = `scaleX(${kistir(S.duzey * 9, 0, 1).toFixed(2)})`;
  }
  /* ---------------- mevki çubuğu: içindeyken üstte ---------------- */
  bolgeYaz(b) {
    const y = this.bolY, im = b ? `${b.id}|${b.sahip}|${b.kim}|${Math.round(b.g)}|${b.cek}` : ''; if (im === this._bi) return; this._bi = im; y.hidden = !b; if (!b) return; const biz = this.m.sen.ulke, c = UR[b.sahip] ?? UR[b.kim] ?? '#cfd3ca', A = (u) => ULKELER[u]?.ad ?? ''; y.style.setProperty('--u', c); y.classList.toggle('cekisme', b.cek); const [ad, i, s] = y.children; ad.textContent = b.ad; i.firstChild.style.transform = `scaleX(${b.g / 100})`;
    s.textContent = b.sahip === biz ? (b.cek ? 'Bizde, düşman içeride' : b.g < 99 ? 'Bizde, toparlanıyor' : 'Bizde') : b.sahip ? (b.g < 99 ? `${A(b.sahip)} elinde, kırılıyor` : `${A(b.sahip)} elinde`) : b.kim ? (b.kim === biz ? 'Alıyoruz' : `${A(b.kim)} alıyor`) : biz === 'bagimsiz' ? 'Sahipsiz' : 'Sahipsiz, içinde durursan alırsın';
  }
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
  /* ---------------- doğuş: haritadan yer seç ---------------- */
  olumAc(o) { this.olum.hidden = false; this.olN.textContent = o.metin ?? ''; this.medikYaz(o.medik ?? 0); this.kapat(); this.m.fareBirak(); this._dyer = null; this._dz = performance.now(); this.dogusTazele(); clearInterval(this._dT); this._dT = setInterval(() => this._dogusCiz(), 120); this._dogusCiz(); }
  _dogulur() { const s = this.m.sen, ev = s.konum ? null : null; void ev; return [{ id: null, ad: s.ulke === 'bagimsiz' ? 'Kulüben' : 'Ana sığınak', not: s.ulke === 'bagimsiz' ? 'Güvenli' : 'Her zaman açık', acik: true }, ...(s.ulke === 'bagimsiz' ? [] : [...this.m.bolge.values()].filter((b) => b.sahip === s.ulke).map((b) => ({ id: b.id, ad: b.ad, not: b.cek ? 'Çatışma var' : 'Bizde', acik: !b.cek, b })))]; }
  dogusTazele() { this._harYaz(); if (!this.olum || this.olum.hidden) return; const L = this._dogulur(); if (!L.some((q) => q.id === this._dyer && q.acik)) this._dyer = null; this.olL.replaceChildren(...L.map((q) => el('button', { type: 'button', role: 'option', 'aria-selected': String(q.id === this._dyer), class: q.id === this._dyer ? 'secili' : '', disabled: !q.acik, onClick: () => { this._dyer = q.id; ses.arayuz('gez'); this.dogusTazele(); } }, el('b', { metin: q.ad }), el('span', { metin: q.not })))); }
  _dogusOlcek() { const T = this.olT; return Math.min(T.clientWidth / 1900, T.clientHeight / 2150); }
  _dogusCiz() {
    if (this.olum.hidden) { clearInterval(this._dT); return; } const k = this._dyer === null ? 0 : Math.ceil((5000 - (performance.now() - this._dz)) / 1000), ad = this._dogulur().find((q) => q.id === this._dyer)?.ad ?? ''; this.olD.disabled = k > 0; this.olD.textContent = k > 0 ? `${ad}, ${k} sn` : `${ad} noktasında doğ`.replace('Kulüben noktasında', 'Kulübende').replace('Ana sığınak noktasında', 'Ana sığınakta');
    const T = this.olT, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(T.clientWidth * d), H = Math.round(T.clientHeight * d); if (!W) return; if (T.width !== W || T.height !== H) { T.width = W; T.height = H; } const g = T.getContext('2d'), o = this._dogusOlcek() * d, mx = -620, mz = -520; this.m.c.harita.tabloCiz(g, W, H, { x: mx, z: mz, olcek: o, dpr: d, dusman: [], sade: true, katman: { yer: false, hat: false, izgara: false, egri: false, birlik: true } }); const b = this._dyer && this.m.bolge.get(this._dyer), e = b ?? this.m.evNokta?.(); if (e) { const t = performance.now() * 0.004; g.strokeStyle = '#f2ffb8'; g.lineWidth = 2.5 * d; g.beginPath(); g.arc(W / 2 + (e.x - mx) * o, H / 2 + (e.z - mz) * o, (13 + 3 * Math.sin(t)) * d, 0, 7); g.stroke(); }
  }
  _dogusTikla(e) { const r = this.olT.getBoundingClientRect(), o = this._dogusOlcek(), x = (e.clientX - r.left - r.width / 2) / o - 620, z = (e.clientY - r.top - r.height / 2) / o - 520; let en, u = 90; for (const q of this._dogulur()) { const p = q.b ?? this.m.evNokta?.(); if (!p || !q.acik) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < u) { u = d; en = q; } } if (en) { this._dyer = en.id; ses.arayuz('gez'); this.dogusTazele(); } }
  _dog() { this.m.hat.yolla('dog', this._dyer ? { yer: this._dyer } : {}); }
  /** Büyük haritanın yanı: kim kaç mevki tutuyor. */
  _harYaz() { const H = document.getElementById('buyuk-harita'); if (!H || !this.harY) return; if (!this.harY.isConnected) H.append(this.harY); this.harY.replaceChildren(...mevkiOzeti(this.m).map((q) => el('div', { stil: { '--u': q.renk } }, el('b', { metin: q.ad }), el('span', { metin: `${q.n} mevki` })))); }
  medikYaz(n) { this.olM.hidden = !(n > 0); }
  olumKapat() { this.olum.hidden = true; clearInterval(this._dT); this.m.fareAl(); }

  /* ---------------- pencereler ---------------- */
  _ac(ad, icerik, sinif = '') { this.kapat(true); const k = this.pencere = el('section', { class: 'cv-pencere ' + sinif, role: 'dialog', 'aria-label': ad }, icerik); k.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); this.kapat(); } e.stopPropagation(); }); k.addEventListener('keyup', (e) => e.stopPropagation()); this.kok.append(k); this.m.fareBirak(); ses.arayuz('ac'); k.tabIndex = -1; k.focus({ preventScroll: true }); return k; }
  kapat(sessiz = false) { if (!this.pencere) return; this.kapS = performance.now(); const p = this.pencere; this.pencere = null; p.kapandi?.(); p.remove(); if (!sessiz) { ses.arayuz('geri'); this.m.fareAl(); } }
  _bas(ad, alt = '') { return el('header', {}, el('h2', { metin: ad }), alt ? el('p', { metin: alt }) : null, el('button', { type: 'button', class: 'cv-kapa', 'aria-label': 'Kapat', metin: '×', onClick: () => this.kapat() })); }

  /* ---------------- oyuncu tablosu: Tab basılıyken ---------------- */
  /** Fareyi bırakmaz, yürümen sürer. Basılıyken bir kez tıklarsan imleç çıkar, birini susturabilirsin. */
  tablo(v) { if (v === !this.tabY.hidden) return; this.tabY.hidden = !v; document.body.classList.toggle('cv-tablolu', v); clearInterval(this._tabT); if (v) { this._tabloCiz(this._son ?? { L: [], en: 0 }); this.m.hat.yolla('liste'); this._tabT = setInterval(() => this.m.hat.yolla('liste'), 2500); } else if (this.tabF) { this.tabF = false; this.tabY.classList.remove('fareli'); this.m.fareAl(); } }
  listeYaz(o) { this._son = o; if (!this.tabY.hidden) this._tabloCiz(o); }
  _tabloCiz(o) {
    const s = this.m.sen, S = (this.m.ses.sessizler ??= new Set()), B = Object.fromEntries(mevkiOzeti(this.m).map((q) => [q.u, q.n])), kol = (u) => {
      const L = o.L.filter((q) => q.ulke === u).sort((a, b) => b.rutbe - a.rutbe || b.les - a.les || a.ad.localeCompare(b.ad, 'tr')); return el('div', { class: 'tb-kol' + (u === s.ulke ? ' biz' : ''), stil: { '--u': UR[u] ?? '#cfd3ca' } }, el('header', {}, el('h3', { metin: ULKELER[u].ad }), el('span', { metin: u === 'bagimsiz' ? `${L.length} kişi` : `${B[u]} mevki, ${L.length} kişi` })),
        el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col', metin: 'Oyuncu' }), el('th', { scope: 'col', title: 'Vurduğu oyuncu / asker', metin: 'Vurdu' }), el('th', { scope: 'col', metin: 'Öldü' }), el('th', { scope: 'col', metin: 'Ping' }))), el('tbody', {}, ...(L.length ? L.map((q) => { const im = el('img', { alt: '' }); im.src = this.m.yuzler.al(q, im); return el('tr', { class: (q.id === s.id ? 'ben' : '') + (q.olu ? ' olu' : '') }, el('td', {}, im, el('div', {}, el('b', { metin: `${q.ad} ${q.soyad}` }), el('span', { metin: `${rutbe(q.ulke, q.rutbe).ad}, ${MESLEK[q.meslek]?.ad ?? 'er'}` })), q.id === s.id ? null : el('button', { type: 'button', metin: S.has(q.id) ? 'Sesi aç' : 'Sustur', onClick: (e) => { S.has(q.id) ? S.delete(q.id) : S.add(q.id); e.target.textContent = S.has(q.id) ? 'Sesi aç' : 'Sustur'; } })), el('td', { metin: `${q.les ?? 0} / ${q.npcLes ?? 0}` }), el('td', { metin: String(q.olum ?? 0) }), el('td', { class: q.ping > 150 ? 'kotu' : q.ping > 80 ? 'orta' : '', metin: String(q.ping) })); }) : [el('tr', {}, el('td', { colspan: '4', class: 'bos', metin: 'Kimse yok' }))])))); };
    const U = Object.keys(UR).sort((a, b) => (b === s.ulke) - (a === s.ulke)), bag = o.L.some((q) => q.ulke === 'bagimsiz'); this.tabY.replaceChildren(el('div', { class: 'tb-ust' }, el('b', { metin: `${o.L.length} / ${o.en || 90} oyuncu` }), el('span', { metin: `${this.m.gun ?? 1}. gün` }), el('small', { metin: 'Tıklarsan imleç çıkar' })), el('div', { class: 'tb-kollar' + (bag ? ' dort' : '') }, ...U.map(kol), bag ? kol('bagimsiz') : null));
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
  yikim() { clearInterval(this._yazT); clearInterval(this._tabT); clearInterval(this._dT); window.removeEventListener('mousedown', this._tabTik, true); this.harY.remove(); this.kok.remove(); }
}
void ayarlar;

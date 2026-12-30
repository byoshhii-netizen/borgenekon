/* ============================================================
   FuzeMasasi.js — ATIŞ MASASI (füze üssü)

   Solda yedi füze: resmi, rampasının durumu, depodaki sayısı.
   Ortada harita: tıkla, hedefi oturt; ya da koordinatı yaz.
   Sağda seçili füzenin künyesi, ekibi ve ateşleme düğmesi.
   ============================================================ */
import { KUVVETLER } from '../modes/Kuvvet.js';
import { $, el, kistir, katmanGoster, sayiBicim, paraYaz } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { FUZELER, FUZE_SIRASI } from '../entities/FuzeModel.js';
import { KURSLAR } from '../entities/Fuzeler.js';
import { vitrin } from './Vitrin.js';

const DURUM = { hazir: 'Hazır', bos: 'Boş', dolum: 'Doluyor', kalkis: 'Kalkıyor', sayim: 'Geri sayım', atis: 'Ateşlendi', inis: 'İniyor' };
const D = (metin, f, sinif = '', ek = {}) => el('button', { type: 'button', class: sinif, metin, onClick: f, ...ek });

export class FuzeMasasi {
  constructor() { this.kok = $('#fuze-masasi'); this.acik = false; this.olaylar = {}; this.sec = 'sahbaz'; this.gor = { x: 0, z: -30, o: 2.2 }; this.hedef = null; this.izle = true; this.cift = false; this.on = null; this.fark = 1; this._hareket = (e) => this._surukle(e); this._birak = (e) => this._birakti(e); this._tus = (e) => this._tusla(e); }

  ac(cephe, k = null) {
    if (this.acik) return; this.c = cephe; this.F = cephe.fuzeler; this.acik = true; if (k) this.sec = k; this._kur(); katmanGoster(this.kok, true); window.addEventListener('mousemove', this._hareket); window.addEventListener('mouseup', this._birak); window.addEventListener('keydown', this._tus, true); this.F.degisti = () => this._yaz(); ses.arayuz('ac'); this._yaz();
  }
  kapat() { if (!this.acik) return; this.acik = false; this.sur = null; this.F.degisti = null; katmanGoster(this.kok, false); window.removeEventListener('mousemove', this._hareket); window.removeEventListener('mouseup', this._birak); window.removeEventListener('keydown', this._tus, true); if (this.kok.contains(document.activeElement)) document.activeElement.blur?.(); ses.arayuz('geri'); this.olaylar.kapandi?.(); }

  _kur() {
    this.liste = el('div', { class: 'fm-liste' }); this.sagY = el('div', { class: 'fm-sag' }); this.tuval = el('canvas'); this.ipucu = el('p', { class: 'ot-ipucu' }); this.gunY = el('div', { class: 'ot-kayit' }); const git = (x, z, o) => () => { this.gor = { x, z, o }; ses.arayuz('gez'); };
    this.xG = el('input', { type: 'number', step: 1, 'aria-label': 'Doğu batı koordinatı' }); this.zG = el('input', { type: 'number', step: 1, 'aria-label': 'Kuzey güney koordinatı' }); for (const g of [this.xG, this.zG]) { g.addEventListener('input', () => { const x = Number(this.xG.value), z = -Number(this.zG.value); if (this.xG.value !== '' && this.zG.value !== '' && Number.isFinite(x) && Number.isFinite(z)) { this.hedef = { x, z }; this._sagYaz(); } }); }
    this.tuval.addEventListener('mousedown', (e) => { e.preventDefault(); document.activeElement?.blur?.(); this.sur = { x: e.clientX, y: e.clientY, b: e.button, oynadi: false }; }); this.tuval.addEventListener('contextmenu', (e) => e.preventDefault()); this.tuval.addEventListener('wheel', (e) => { e.preventDefault(); const a = this._yer(e); this.gor.o = kistir(this.gor.o * (e.deltaY < 0 ? 1.17 : 0.855), 0.22, 11); const b = this._yer(e); this.gor.x += a.x - b.x; this.gor.z += a.z - b.z; }, { passive: false });
    this.kok.replaceChildren(el('header', { class: 'ot-ust' }, el('h2', { metin: 'Atış masası' }), this.durum = el('div', { class: 'ot-durum' }), D('Kapat', () => this.kapat(), 'ot-kapat')), this.liste,
      el('section', { class: 'ot-orta' }, this.tuval, el('nav', { class: 'ot-yerler' }, D('En yakın düşman', () => this._dusmanBul()), D('Hat', git(0, 10, 2.6)), D('Kasaba', git(0, 215, 2.4)), D('Geçit', git(0, -230, 1.8)), D('Drenova', git(0, -1210, 1.2)), D('Üs', git(178, 160, 3))), el('div', { class: 'fm-koor' }, el('span', { metin: 'Doğu' }), this.xG, el('span', { metin: 'Kuzey' }), this.zG, this.kare = el('b')), this.ipucu, this.gunY), this.sagY);
    this.satir = {}; const v = vitrin(); for (const k of FUZE_SIRASI) { const F = FUZELER[k], img = el('img', { alt: '' }), dr = el('span'), st = el('small'), cb = el('i'); const d = el('button', { type: 'button', onClick: () => this._listeBas(k) }, img, el('b', { metin: F.ad }), dr, st, cb); this.satir[k] = { d, dr, st, cb }; this.liste.append(d); v?.resimIste(img, 'fuze:' + k, [], { en: 300, boy: 90, aci: -0.5, egim: 0.12 }); }
  }

  /** Eşli atışta listeye basmak önce öndekini, sonra arkadakini seçer. */
  _listeBas(k) {
    if (this.cift) { const hv = this.F.F(k).ucus === 'hava'; if (hv) { ses.arayuz('hata'); this._ip('Gökbörü eşli atılmaz.'); return; } if (this.siradaki === 'on') { if (k === this.sec) this.sec = this.on ?? this._baska(k); this.on = k; this.siradaki = 'ard'; } else { if (k === this.on) this.on = this.sec; this.sec = k; this.siradaki = 'on'; } } else this.sec = k; ses.arayuz('gez'); this._yaz();
  }
  _baska(k) { return FUZE_SIRASI.find((q) => q !== k && q !== 'gokboru' && this.F.rampa[q].durum === 'hazir' && this.c.kuvvet.acik(q)) ?? FUZE_SIRASI.find((q) => q !== k && q !== 'gokboru'); }
  _ciftAc(a) { this.cift = a; if (a) { if (this.F.F(this.sec).ucus === 'hava') this.sec = this._baska('gokboru'); this.on = this._baska(this.sec); this.siradaki = 'on'; } ses.arayuz('sec'); this._yaz(); }
  /** Eşli atış bölümü. */
  _ciftY(h) {
    const F = this.F, a = this.on, b = this.sec, e = !h ? 'Haritadan bir hedef seç.' : [a, b].map((k) => (!this.c.kuvvet.acik(k) ? `${F.F(k).ad} rampası kurulmadı.` : F.rampa[k].durum !== 'hazir' ? `${F.F(k).ad} rampası hazır değil.` : F.engel(k, h.x, h.z, { dost: false }))).find(Boolean), sans = Math.exp(-(((this.fark - 1) / 0.85) ** 2)), kart = (rol, k, ad) => el('button', { type: 'button', class: 'fm-es' + (this.siradaki === rol ? ' sirada' : ''), onClick: () => { this.siradaki = rol; ses.arayuz('gez'); this._yaz(); } }, el('i', { metin: rol === 'on' ? '1' : '2' }), el('b', { metin: F.F(k).ad }), el('small', { metin: ad }));
    const y = el('output', { metin: '' }), n = el('p', { class: 'fm-not' }), yaz = () => { const s = Math.exp(-(((this.fark - 1) / 0.85) ** 2)); y.textContent = `${this.fark.toFixed(1).replace('.', ',')} sn`; n.textContent = s > 0.85 ? 'En iyi aralık. Savunma öndekine dönmüşken arkadaki gelir, delme umudu var.' : this.fark < 0.4 ? 'Çok yakın. İkisini tek hedef gibi karşılarlar.' : s > 0.35 ? 'İdare eder. Bir saniyeye yaklaştır.' : 'Çok uzun. Savunma toparlanıp arkadakine de döner.'; }; void sans; yaz();
    return [el('div', { class: 'fm-esli' }, kart('on', a, 'Önden düşecek'), kart('ard', b, 'Arkadan süzülecek')), el('label', { class: 'fm-fark' }, el('span', { metin: 'Aradaki süre' }), Object.assign(el('input', { type: 'range', min: 0, max: 3, step: 0.1, 'aria-label': 'Aradaki süre' }), { value: this.fark, oninput: (q) => { this.fark = Number(q.target.value); yaz(); } }), y), n, ...(e ? [el('p', { class: 'fm-not kotu', metin: e })] : []), el('div', { class: 'fm-ates' }, D('İKİSİNİ ATEŞLE', () => this._ates(), 'dugme birincil', { disabled: !!e }), el('label', {}, [Object.assign(el('input', { type: 'checkbox' }), { checked: this.izle, onchange: (q) => { this.izle = q.target.checked; } }), 'Arkadakini izle'])), ...(h && h.z < -920 ? [el('p', { class: 'fm-not', metin: this.c.kalkan.ozet })] : [])];
  }

  /* ---------------- yazılar ---------------- */
  _yaz() {
    if (!this.acik) return; for (const k of FUZE_SIRASI) { const s = this.satir[k], r = this.F.rampa[k]; s.d.classList.toggle('aktif', k === this.sec); s.d.classList.toggle('onde', this.cift && k === this.on); s.d.dataset.es = this.cift ? (k === this.on ? '1' : k === this.sec ? '2' : '') : ''; const kl = !this.c.kuvvet.acik(k); s.d.classList.toggle('kilitli', kl); s.dr.textContent = kl ? 'Kurulmadı' : DURUM[r.durum]; s.dr.className = 'fm-d ' + r.durum; s.st.textContent = `${r.tip ? this.F.F(k).ad + ' yüklü, ' : ''}Depoda ${this.F.stok[r.sonraki ?? k] ?? 0}${r.teknisyen ? ' · ' + r.teknisyen.ad : ''}`; }
    this.gunY.replaceChildren(...this.F.gunluk.slice(0, 4).map((g) => el('p', { class: g.tur }, [el('time', { metin: g.saat }), ' ' + g.m]))); this._sagYaz();
  }
  _sagYaz() {
    const k = this.sec, F = this.F.F(k), r = this.F.rampa[k], hava = F.ucus === 'hava', p = r.yer.konum, h = this.hedef, u = h ? Math.hypot(h.x - p.x, h.z - p.z) : null, engel = hava ? null : h ? this.F.engel(k, h.x, h.z, { dost: false }) : 'Haritadan bir hedef seç.', dost = h && !hava && !engel ? this.F.engel(k, h.x, h.z) : null;
    const satir = (L) => el('dl', { class: 'kn-kunye' }, ...L.map(([a, b]) => el('div', {}, el('dt', { metin: a }), el('dd', { metin: b })))), hazir = r.durum === 'hazir';
    if (!this.cift && !this.c.kuvvet.acik(k)) { const q = KUVVETLER.find((x) => x.k === k); this.sagY.replaceChildren(el('span', { class: 'kn-ust', metin: F.sinif }), el('h3', { metin: F.ad }), el('p', { metin: F.tanim }), el('p', { class: 'fm-not uyari', metin: 'Bu rampa henüz kurulmadı.' }), D(`Rampayı kur · ${paraYaz(q.fiyat)}`, () => { const e = this.c.kuvvet.al(k); if (e) { ses.arayuz('hata'); this._ip(e); } this._yaz(); }, 'dugme birincil', { disabled: oyun.kunye.para < q.fiyat })); return; }
    const mod = el('div', { class: 'fm-mod', role: 'group' }, D('Tek füze', () => this._ciftAc(false), this.cift ? '' : 'aktif'), D('Eşli atış', () => this._ciftAc(true), this.cift ? 'aktif' : ''));
    if (this.cift) { this.sagY.replaceChildren(mod, el('h3', { metin: 'Eşli atış' }), el('p', { metin: 'İki füze aynı hedefe gider, biri az önce düşer. Savunma ona bakarken öteki arkasından gelir.' }), ...this._ciftY(h)); this._koor(h); return; }
    this.sagY.replaceChildren(mod, el('span', { class: 'kn-ust', metin: F.sinif }), el('h3', { metin: F.ad }), el('p', { metin: F.tanim }),
      satir([['Menzil', F.menzil > 2300 ? 'Bütün harita' : F.menzil + ' m'], ['Tesir alanı', F.R + ' m'], ['Bir atımda', F.adet > 1 ? F.adet + ' füze' : hava ? '4 atımlık yük' : 'tek füze'], ...(u ? [['Hedefe uzaklık', Math.round(u) + ' m']] : [])]),
      ...(hava ? [el('p', { class: 'fm-not', metin: r.teknisyen ? 'Teknisyen başında, sınırı geçen uçağı kendisi düşürür. İstersen sen de atarsın.' : 'Gelen uçağı ve füzeyi kendisi karşılar. Teknisyen koyarsan daha çabuk dolar, istersen sen de atarsın.' }), ...this._gokboru(r)] : [el('p', { class: 'fm-not' + (engel ? ' kotu' : dost ? ' uyari' : ''), metin: engel ?? dost ?? 'Hedef uygun.' }), el('div', { class: 'fm-ates' }, D(hazir ? 'ATEŞLE' : DURUM[r.durum], () => this._ates(), 'dugme birincil', { disabled: !hazir || !!engel }), el('label', {}, [Object.assign(el('input', { type: 'checkbox' }), { checked: this.izle, onchange: (e) => { this.izle = e.target.checked; } }), 'Füzeyi izle'])), ...(h && !engel ? [D('Hazır rampaların hepsi birden', () => { const n = this.F.salvo(h.x, h.z); ses.arayuz(n ? 'sec' : 'hata'); this._ip(n ? `${n} rampa sırayla kalkıyor, aynı anda düşecekler.` : 'Hazır rampa yok.'); this._yaz(); }, 'dugme')] : []), ...(h && h.z < -920 ? [el('p', { class: 'fm-not', metin: this.c.kalkan.ozet })] : [])]),
      el('div', { class: 'fm-iki' }, D(r.durum === 'bos' ? 'Rampayı doldur' : r.durum === 'dolum' ? 'Doluyor…' : 'Rampa dolu', () => { const e = this.F.yukle(k); if (e) this._ip(e); }, 'dugme', { disabled: r.durum !== 'bos' || !this.F.stok[r.sonraki ?? k] }), D(this.c.fabrika.bekleyen(r.sonraki ?? k) ? `Fabrikada ${this.c.fabrika.bekleyen(r.sonraki ?? k)} tane var, bir daha ısmarla` : `Fabrikaya ısmarla · ${paraYaz(F.fiyat)}`, () => { const e = this.F.satinAl(k, r.sonraki ?? null); if (e) { ses.arayuz('hata'); this._ip(e); } this._yaz(); }, 'dugme', { disabled: oyun.kunye.para < F.fiyat })),
      D('Geliştir, yeni füze tasarla', () => { const c = this.c; this.kapat(); c.makam.ozk = k; c.makam.ac('arge', true); }, 'dugme'), el('h4', { metin: 'Ekip' }), ...this._ekip(k));
    this._koor(h);
  }
  _koor(h) {
    this.xG !== document.activeElement && (this.xG.value = h ? Math.round(h.x) : ''); this.zG !== document.activeElement && (this.zG.value = h ? Math.round(-h.z) : ''); this.kare.textContent = h ? this.c.harita._izgaraReferansi(h.x, h.z) : '';
  }
  /** Gökbörü: hedefe kilitle ya da kamerasından elle götür. */
  _gokboru(r) {
    const H = this.F.havaHedefleri(), h = r.durum === 'hazir', at = (e) => { if (e) { ses.arayuz('hata'); this._ip(e); return false; } ses.arayuz('sec'); return true; }; return [el('div', { class: 'fm-ates' }, D(h ? 'ELLE ATEŞLE' : DURUM[r.durum], () => { const e = this.F.rampa.gokboru.durum !== 'hazir' ? 'Rampa hazır değil.' : null; if (!at(e)) return; this.kapat(); this.F.gokboruElle(); }, 'dugme birincil', { disabled: !h })), el('p', { metin: 'Füzenin kamerasından bakar, fareyle yönlendirirsin. Tıklayınca patlar.' }),
      ...H.map((q) => D(`${q.ad}, ${Math.round(q.u)} m · ${q.var ? 'kilitle ve ateşle' : 'menzil dışı'}`, () => { if (at(this.F.gokboruKilit(q.a))) this._yaz(); }, 'dugme', { disabled: !h || !q.var })), H.length ? null : el('p', { class: 'fm-not', metin: 'Şu an havada düşman yok.' })].filter(Boolean);
  }
  _ekip(k) {
    const F = this.F, r = F.rampa[k], T = F.uzmanlar.filter((u) => u.tur === 'teknisyen'), K = F.uzmanlar.filter((u) => u.tur === 'koordinator'), sec = (L, simdi, f) => { const s = el('select', {}, el('option', { value: '', metin: 'Kimse yok' }), ...L.map((u) => el('option', { value: u.ad, metin: u.ad + (u.yer && u !== simdi ? ` (${u.yer === 'salon' ? 'salonda' : FUZELER[u.yer].ad})` : '') }))); s.value = simdi?.ad ?? ''; s.addEventListener('change', () => { ses.arayuz('sec'); f(L.find((u) => u.ad === s.value) ?? null); this._yaz(); }); return s; };
    const C = [el('label', { class: 'fm-sec' }, [el('span', { metin: `${FUZELER[k].ad} teknisyeni` }), sec(T, r.teknisyen, (u) => { if (u) F.gorevVer(u, k); else if (r.teknisyen) F.gorevVer(r.teknisyen, null); })]), el('label', { class: 'fm-sec' }, [el('span', { metin: 'Atış koordinatörü' }), sec(K, F.koordinator, (u) => { if (u) F.gorevVer(u, 'salon'); else if (F.koordinator) F.gorevVer(F.koordinator, null); })])];
    if (F.koordinator) C.push(el('label', { class: 'fm-oto' }, [Object.assign(el('input', { type: 'checkbox' }), { checked: F.otoAcik, onchange: (e) => { F.otoAcik = e.target.checked; } }), 'Baskında kendisi atış açsın'])); if (!F.uzmanlar.length) C.push(el('p', { class: 'fm-not', metin: F.kurslar.length ? '' : 'Henüz teknisyen yok. Alttaki düğmeyle kışladan hemen iste.' }));
    C.push(el('div', { class: 'fm-iki' }, D('Teknisyen iste', () => { F.uzmanGonder('teknisyen', 1); ses.arayuz('sec'); this._yaz(); }, 'dugme'), F.bosRampa > 1 ? D(`Boş ${F.bosRampa} rampaya iste`, () => { F.uzmanGonder('teknisyen', F.bosRampa); ses.arayuz('sec'); this._yaz(); }, 'dugme') : F.koordinator ? '' : D('Koordinatör iste', () => { F.uzmanGonder('koordinator', 1); ses.arayuz('sec'); this._yaz(); }, 'dugme')));
    for (const q of F.kurslar) C.push(el('p', { class: 'fm-not', metin: `${q.ad} kursta, ${KURSLAR[q.tur].ad.toLocaleLowerCase('tr-TR')}: ${Math.ceil(q.kalan)} sn` })); return C;
  }
  /** Bize en çok sokulmuş düşmanı ya da zırhlıyı haritada ortalar, hedef diye işaretler. */
  _dusmanBul() {
    const L = [...this.c.dalgalar.aktifDusmanlar.filter((d) => d.canli && !d.garnizon).map((d) => d.konum), ...(this.c.isgal?.birlik ?? []).filter((d) => d.canli).map((d) => d.konum), ...this.c.filo.liste.filter((a) => a.volk && a.canli).map((a) => a.p)]; if (!L.length) { ses.arayuz('hata'); this._ip('Sahada düşman görünmüyor.'); return; }
    const p = L.reduce((a, b) => (b.z > a.z ? b : a)), G = L.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 14), x = G.reduce((s, q) => s + q.x, 0) / G.length, z = G.reduce((s, q) => s + q.z, 0) / G.length; this.gor = { x, z, o: 4.2 }; this.hedef = { x, z }; ses.arayuz('sec'); this._sagYaz();
  }
  _ip(m) { this._ipS = 3; this.ipucu.textContent = m; }
  _ates() { const h = this.hedef; if (!h) return; if (this.cift) { const e = this.F.ikili(this.on, this.sec, h.x, h.z, { fark: this.fark, izle: this.izle }); if (e) { ses.arayuz('hata'); this._ip(e); return; } ses.arayuz('sec'); if (this.izle) this.kapat(); else this._yaz(); return; } const e = this.F.ates(this.sec, h.x, h.z, { izle: this.izle }); if (e) { ses.arayuz('hata'); this._ip(e); return; } ses.arayuz('sec'); if (this.izle) this.kapat(); }

  /* ---------------- fare, tuş ---------------- */
  _yer(e) { const r = this.tuval.getBoundingClientRect(); return { x: this.gor.x + (e.clientX - r.left - r.width / 2) / this.gor.o, z: this.gor.z + (e.clientY - r.top - r.height / 2) / this.gor.o }; }
  _surukle(e) { this.imlec = e.target === this.tuval ? this._yer(e) : null; const s = this.sur; if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (!s.oynadi && Math.hypot(dx, dy) < 5) return; s.oynadi = true; this.gor.x = kistir(this.gor.x - dx / this.gor.o, -1530, 290); this.gor.z = kistir(this.gor.z - dy / this.gor.o, -1530, 540); s.x = e.clientX; s.y = e.clientY; }
  _birakti(e) { const s = this.sur; this.sur = null; if (!s || s.oynadi || e.target !== this.tuval) return; const p = this._yer(e); this.hedef = { x: p.x, z: p.z }; ses.arayuz('sec'); this._sagYaz(); }
  _tusla(e) { if (e.target?.tagName === 'INPUT' && e.target.type === 'number' && e.code !== 'Escape' && e.code !== 'Enter') { e.stopPropagation(); return; } const n = Number(e.key); if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.kapat(); } else if (n >= 1 && n <= FUZE_SIRASI.length) { this._listeBas(FUZE_SIRASI[n - 1]); e.preventDefault(); e.stopPropagation(); } else if (e.code === 'Enter') { e.preventDefault(); this._ates(); } }

  guncelle(dt) {
    if (!this.acik) return; if ((this._s = (this._s ?? 0) - dt) <= 0) { this._s = 0.25; for (const k of FUZE_SIRASI) { const r = this.F.rampa[k], u = r.durum === 'dolum' ? r.t / this.F.dolumSure(r) : r.durum === 'hazir' ? 1 : 0; this.satir[k].cb.style.width = kistir(u, 0, 1) * 100 + '%'; this.satir[k].dr.textContent = DURUM[r.durum] + (r.durum === 'dolum' ? ` ${Math.ceil(this.F.dolumSure(r) - r.t)} sn` : ''); } const d = this.c.dalgalar.aktifDusmanlar.filter((x) => x.canli && !x.garnizon).length; this.durum.textContent = `${this.c.dunya.zaman?.saatMetni ?? ''}   ${paraYaz(oyun.kunye.para)}   ${d ? d + ' düşman sınırda' : 'Hat sakin'}`; const im = this.F.kurslar.length + '|' + FUZE_SIRASI.map((k) => this.F.rampa[k].durum).join(); if (im !== this._im || this.F.kurslar.length) { this._im = im; if (!this.sagY.contains(document.activeElement) || document.activeElement.tagName === 'BUTTON') this._sagYaz(); } if ((this._ipS = (this._ipS ?? 0) - 0.25) <= 0) this.ipucu.textContent = 'Hedef için haritaya bas. Sürükle: kaydır. Tekerlek: yaklaş.'; }
    if ((this._cs = (this._cs ?? 0) - dt) > 0) return; this._cs = 1 / 30; this._ciz();
  }
  _ciz() {
    const T = this.tuval, k = Math.min(devicePixelRatio || 1, 2), W = Math.round(T.clientWidth * k), H = Math.round(T.clientHeight * k); if (!W) return; if (T.width !== W || T.height !== H) { T.width = W; T.height = H; } const g = T.getContext('2d'), o = this.gor.o * k, F = this.F.F(this.sec), r = this.F.rampa[this.sec].yer.konum;
    this.c.harita.tabloCiz(g, W, H, { x: this.gor.x, z: this.gor.z, olcek: o, dpr: k, dusman: this.c.dalgalar.aktifDusmanlar, sade: true, dusmanGoster: true }); g.save(); g.translate(W / 2 - this.gor.x * o, H / 2 - this.gor.z * o); g.lineCap = 'round';
    if (F.menzil < 1900) { g.setLineDash([9 * k, 7 * k]); g.strokeStyle = 'rgba(214,227,154,.75)'; g.lineWidth = 2 * k; g.beginPath(); g.arc(r.x * o, r.z * o, F.menzil * o, 0, 7); g.stroke(); g.setLineDash([]); }
    for (const [h, a] of [[this.imlec, 0.5], [this.hedef, 1]]) { if (!h || F.ucus === 'hava') continue; g.globalAlpha = a; const x = h.x * o, y = h.z * o, R = (F.R + (F.dagilim > 5 ? F.dagilim : 0)) * o; g.fillStyle = 'rgba(255,106,74,.20)'; g.strokeStyle = '#ff6a4a'; g.lineWidth = 2.4 * k; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.stroke(); g.beginPath(); for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + p * 5 * k, y + q * 5 * k); g.lineTo(x + p * 16 * k, y + q * 16 * k); } g.stroke(); if (a === 1) { g.strokeStyle = 'rgba(255,214,74,.9)'; g.setLineDash([3 * k, 7 * k]); g.beginPath(); g.moveTo(r.x * o, r.z * o); g.quadraticCurveTo((r.x + h.x) / 2 * o + 40 * k, (r.z + h.z) / 2 * o - 60 * k, x, y); g.stroke(); g.setLineDash([]); } } g.globalAlpha = 1;
    g.fillStyle = '#ffd24a'; g.strokeStyle = 'rgba(6,9,7,.9)'; g.lineWidth = 2 * k; for (const m of this.F.ucan) { g.save(); g.translate(m.p.x * o, m.p.z * o); g.rotate(Math.atan2(m.yon.x, -m.yon.z)); g.beginPath(); g.moveTo(0, -9 * k); g.lineTo(5 * k, 7 * k); g.lineTo(-5 * k, 7 * k); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.restore();
  }
}

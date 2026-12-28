/* ============================================================
   Dokunmatik.js — TELEFON VE TABLET KUMANDASI

   Oyunun hiçbir parçası telefonda olduğunu bilmez: buradaki her
   düğme, Ayarlar'daki tuşu basılmış gibi gösterir. Klavyede ne
   çalışıyorsa parmakla da odur.

   Ekranın sol yarısı yürüme çubuğu (nereye dokunursan orada
   belirir; sonuna kadar itince koşar), sağ yarısı bakış. Ateş
   düğmesi basılıyken parmak kaydırılırsa bakış da döner.

   Düğme takımı duruma göre değişir: yaya, araç, helikopter, uçak,
   nokta işaretleme. Harita, telsiz, atölye gibi fareyle yazılmış
   ekranlarda dokunuş fareye çevrilir; iki parmak tekerlek, basılı
   tutmak sağ tıktır.
   ============================================================ */
import { $, el, kistir } from './Utils.js';
import { ayarlar } from './Settings.js';
import { MOBIL } from './Donanim.js';

const S = (ic) => `<svg viewBox="0 0 48 48" aria-hidden="true">${ic}</svg>`;
const SIMGE = {
  ates: S('<path d="M17 41V21c0-7 3-13 7-16 4 3 7 9 7 16v20zM17 34h14M17 21h14"/>'),
  nisan: S('<circle cx="24" cy="24" r="13"/><path d="M24 4v12M24 32v12M4 24h12M32 24h12"/>'),
  sarjor: S('<path d="M15 8h14l4 28-14 4zM17 15h14M18 22h14M19 29h14"/>'),
  zipla: S('<path d="M12 30 24 18l12 12M12 40l12-12 12 12M24 6v6"/>'),
  egil: S('<circle cx="30" cy="12" r="4.5"/><path d="M27 19 17 27l9 5-3 10M17 27l-7 1M26 32l8 1 1 9"/>'),
  bicak: S('<path d="M8 40l10-10M15 27l6 6M18 30 38 7c3 6 1 12-3 16l-13 11"/>'),
  duraklat: S('<path d="M17 11v26M31 11v26"/>'),
  canta: S('<path d="M13 18c0-7 4-11 11-11s11 4 11 11v22H13zM13 27h22M20 27v6h8v-6M20 7V4h8v3"/>'),
  telsiz: S('<path d="M16 18h16v24H16zM20 18V5M21 24h6M21 29h6M21 34h2M26 34h2M36 12c2 2 2 5 0 7M40 9c4 4 4 9 0 13"/>'),
  bagir: S('<path d="M8 20v8h7l14 9V11L15 20zM34 18c3 3 3 9 0 12M39 13c6 6 6 16 0 22"/>'),
  makam: S('<rect x="7" y="12" width="34" height="24" rx="2"/><path d="M8 14l16 13 16-13"/>'),
  diger: S('<circle cx="12" cy="24" r="2.5"/><circle cx="24" cy="24" r="2.5"/><circle cx="36" cy="24" r="2.5"/>'),
  atolye: S('<path d="M6 20h28v7H22l-3 9h-7l3-9H6zM34 22h8M28 20v-5h-8v5"/>'),
  mod: S('<path d="M10 36V20M18 36V14M26 36V14M34 36V14"/>'),
  heli: S('<path d="M6 11h32M22 11v6M12 25c0-5 4-8 10-8h4c6 0 9 5 9 10 0 3-2 4-5 4H18c-4 0-6-2-6-6zM12 24 3 20M16 37h20M20 31v6M30 31v6"/>'),
  sihhiye: S('<path d="M7 14h34v25H7zM17 14V9h14v5M24 20v13M17.5 26.5h13"/>'),
  jet: S('<path d="M24 5c2 3 3 7 3 12l15 11v4l-15-4v8l5 4v3l-8-2-8 2v-3l5-4v-8L6 32v-4l15-11c0-5 1-9 3-12z"/>'),
  fren: S('<circle cx="24" cy="24" r="14"/><path d="M24 15v11M24 32v1"/>'),
  kamera: S('<path d="M6 15h9l3-5h12l3 5h9v24H6z"/><circle cx="24" cy="26" r="7"/>'),
  in: S('<path d="M26 8H10v32h16M20 24h21M34 16l8 8-8 8"/>'),
  asker: S('<circle cx="16" cy="15" r="5"/><circle cx="33" cy="15" r="5"/><path d="M6 38c0-9 4-13 10-13s10 4 10 13M28 27c1-1 3-2 5-2 6 0 9 4 9 13"/>'),
  direksiyon: S('<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="4"/><path d="M8 24h12M28 24h12M24 28v12"/>'),
  korna: S('<path d="M6 21v6h8l18 10V11L14 21zM37 19c3 3 3 7 0 10"/>'),
  yuksel: S('<path d="M10 28 24 14l14 14M10 40h28"/>'),
  alcal: S('<path d="M10 14l14 14 14-14M10 40h28"/>'),
  bomba: S('<path d="M24 44c-6-5-8-11-8-18s3-11 8-14c5 3 8 7 8 14s-2 13-8 18zM17 5l7 6 7-6M24 5v7"/>'),
  roket: S('<path d="M8 40l8-8M14 26l8 8 17-17c3-3 3-7 3-11-4 0-8 0-11 3zM14 26H7l6-7h7M22 34v7l7-6v-7"/>'),
  inis: S('<path d="M6 40h36M8 14l7 2 5 8 16 5c4 1 6 4 5 6L12 26z"/>'),
  alev: S('<path d="M24 5c2 8 11 12 11 23a11 11 0 0 1-22 0c0-5 3-8 5-11 1 4 3 5 4 5 2-5 0-11 2-17zM24 42c-3 0-5-3-5-6s3-4 5-8c2 4 5 5 5 8s-2 6-5 6z"/>'),
  teker: S('<path d="M24 5v17M17 5h14M24 12l9 8"/><circle cx="24" cy="32" r="10"/><circle cx="24" cy="32" r="3.5"/>'),
  degis: S('<path d="M9 18a16 16 0 0 1 28-4M39 30a16 16 0 0 1-28 4M37 5v10H27M11 43V33h10"/>'),
  takla: S('<path d="M5 38h20a13 13 0 1 0-13-13c0 5 3 9 7 11M25 38h18M37 32l6 6-6 6"/>'),
  isildak: S('<path d="M24 6v10M24 32v10M6 24h10M32 24h10M11 11l7 7M30 30l7 7M37 11l-7 7M18 30l-7 7"/>'),
  onay: S('<path d="M9 25l10 10 20-23"/>'),
  vazgec: S('<path d="M12 12l24 24M36 12 12 36"/>')
};

/* ad: ekrandaki yer (CSS), t: Ayarlar'daki eylem ya da doğrudan tuş kodu, a: açma-kapama, s: sürüklenince bakış, tut: uzun basınca başka tuş */
const TAKIM = {
  yaya: [
    { k: 'ates', y: 'ates', t: 'Mouse0', s: 1, ad: 'Ateş' }, { k: 'ates', y: 'ates2', t: 'Mouse0', s: 1, ad: 'Sol elle ateş' }, { k: 'nisan', y: 'nisan', t: 'Mouse2', a: 1, s: 1, ad: 'Nişan al' }, { k: 'sarjor', y: 'sarjor', t: 'sarjorDegistir', ad: 'Şarjör değiştir' },
    { k: 'zipla', y: 'zipla', t: 'zipla', s: 1, ad: 'Zıpla' }, { k: 'egil', y: 'egil', t: 'egil', tut: 'yat', ad: 'Eğil, basılı tut: yat' }, { k: 'bicak', y: 'bicak', t: 'bicakHizli', tut: 'bicakCevir', ad: 'Bıçakla, basılı tut: çevir' }
  ],
  arac: [{ k: 'fren', y: 'nisan', t: 'zipla', ad: 'Fren' }, { k: 'kamera', y: 'yan1', t: 'KeyC', ad: 'Kamera' }, { k: 'in', y: 'yan2', t: 'etkilesim', ad: 'İn' }, { k: 'asker', y: 'yan3', t: 'KeyB', ad: 'Asker bindir, indir' }, { k: 'direksiyon', y: 'yan4', t: 'KeyG', ad: 'Direksiyonu askere ver' }, { k: 'korna', y: 'yan5', t: 'KeyT', ad: 'Korna' }],
  heli: [{ k: 'ates', y: 'ates', t: 'Mouse0', s: 1, ad: 'Makineli' }, { k: 'roket', y: 'nisan', t: 'Mouse2', s: 1, ad: 'Roket' }, { k: 'yuksel', y: 'zipla', t: 'zipla', s: 1, ad: 'Yüksel' }, { k: 'alcal', y: 'sarjor', t: 'kos', s: 1, ad: 'Alçal' }, { k: 'in', y: 'yan2', t: 'etkilesim', ad: 'İn' }, { k: 'asker', y: 'yan3', t: 'KeyB', ad: 'Asker bindir, indir' }, { k: 'isildak', y: 'yan4', t: 'KeyX', ad: 'Işıldak' }],
  jet: [{ k: 'ates', y: 'ates', t: 'Mouse0', s: 1, ad: 'Top' }, { k: 'bomba', y: 'nisan', t: 'Mouse2', s: 1, ad: 'Seçili yükü at' }, { k: 'alev', y: 'zipla', t: 'kos', s: 1, ad: 'Art yakıcı' }, { k: 'fren', y: 'sarjor', t: 'zipla', s: 1, ad: 'Hava freni' }, { k: 'degis', y: 'egil', t: 'KeyE', ad: 'Silah değiştir' }, { k: 'teker', y: 'bicak', t: 'KeyG', ad: 'Tekerler' }, { k: 'inis', y: 'yan1', t: 'KeyL', ad: 'Otomatik iniş' }, { k: 'in', y: 'yan2', t: 'etkilesim', ad: 'İn, atla' }, { k: 'takla', y: 'yan3', t: 'KeyZ', ad: 'Takla' }, { k: 'isildak', y: 'yan4', t: 'KeyX', ad: 'Işıldak' }, { k: 'kamera', y: 'yan5', t: 'KeyV', ad: 'Kamera' }],
  yolcu: [{ k: 'direksiyon', y: 'ates', t: 'KeyG', ad: 'Kumandayı al' }, { k: 'onay', y: 'nisan', t: 'harita', ad: 'Haritadan yer göster' }, { k: 'in', y: 'yan2', t: 'etkilesim', ad: 'İn' }, { k: 'asker', y: 'yan3', t: 'KeyB', ad: 'Asker bindir, indir' }],
  akkor: [{ k: 'ates', y: 'ates', t: 'Mouse0', s: 1, ad: 'Ateş' }, { k: 'ates', y: 'ates2', t: 'Mouse0', s: 1, ad: 'Sol elle ateş' }, { k: 'nisan', y: 'nisan', t: 'Mouse2', a: 1, s: 1, ad: 'Yakınlaştır' }, { k: 'sarjor', y: 'sarjor', t: 'sarjorDegistir', ad: 'Yeni tambur' }, { k: 'in', y: 'yan2', t: 'etkilesim', ad: 'Bırak' }],
  havan: [{ k: 'bomba', y: 'ates', t: 'Mouse0', ad: 'At' }, { k: 'kamera', y: 'nisan', t: 'Mouse2', ad: 'Yukarıdan bak' }, { k: 'in', y: 'yan2', t: 'etkilesim', ad: 'Bırak' }],
  isaret: [{ k: 'onay', y: 'ates', t: 'Mouse0', ad: 'Buraya' }, { k: 'vazgec', y: 'nisan', t: 'Escape', ad: 'Vazgeç' }],
  izle: [{ k: 'vazgec', y: 'nisan', t: 'Space', ad: 'Geri dön' }]
};
const TOP = [{ k: 'ates', y: 'ates', t: 'Mouse0', s: 1, ad: 'Top' }, { k: 'mod', y: 'sarjor', t: 'Mouse2', s: 1, ad: 'Makineli' }], FUZELI = [{ k: 'yuksel', y: 'ates', t: 'KeyR', ad: 'Kur, topla' }, { k: 'roket', y: 'sarjor', t: 'harita', ad: 'Hedef göster' }], MAKINELI = [{ k: 'ates', y: 'ates', t: 'Mouse0', s: 1, ad: 'Makineli' }];
const UST = [{ k: 'duraklat', t: 'Escape', ad: 'Duraklat' }, { k: 'canta', t: 'canta', ad: 'Çanta' }, { k: 'telsiz', t: '#telsiz', ad: 'Telsiz' }, { k: 'makam', t: 'makam', ad: 'Masa' }, { k: 'bagir', t: 'gorevListesi', a: 1, ad: 'Bağır' }, { k: 'diger', t: '#diger', ad: 'Diğer' }];
const DIGER = [{ k: 'atolye', t: 'silahBirak', ad: 'Silah atölyesi' }, { k: 'mod', t: 'atesModu', ad: 'Atış modu' }, { k: 'heli', t: 'havaDestegi', ad: 'Helikopter desteği' }, { k: 'jet', t: 'ucakDestegi', ad: 'Uçak desteği' }, { k: 'sihhiye', t: 'sihhiyeCagir', ad: 'Sıhhiye çağır' }];
/* fareyle yazılmış, sürüklenen alanlar */
const FARELI = '.katman canvas, .komuta canvas, .atolye canvas, .canta canvas, #at-alan, #cn-alan, #market-alan, .market-alan, #bh-canvas';

export class Dokunmatik {
  constructor(ana) {
    this.ana = ana; this.g = ana.girdi; this.takim = null; this.dugmeler = []; this.bakis = null; this.cubukT = null; const k = this.kok = el('div', { id: 'dokunmatik' }); this.cubuk = el('div', { class: 'dk-cubuk' }, [el('i')]); this.alan = el('div', { class: 'dk-alan' }); this.sag = el('div', { class: 'dk-takim' }); this.ust = el('div', { class: 'dk-ust' }); this.dig = el('div', { class: 'dk-diger' }); k.append(this.alan, this.cubuk, this.sag, this.ust, this.dig); document.body.append(k);
    for (const d of UST) this.ust.append(this._dugme(d)); for (const d of DIGER) { const b = this._dugme(d); b.append(el('span', { metin: d.ad })); this.dig.append(b); }
    const A = this.alan, P = { passive: false }; A.addEventListener('touchstart', (e) => this._alanBas(e), P); A.addEventListener('touchmove', (e) => this._alanGit(e), P); for (const t of ['touchend', 'touchcancel']) A.addEventListener(t, (e) => this._alanBirak(e), P);
    /* göstergeler dokunma alanının altında kalır; üstlerine düşen parmak onlara gider */
    this.gost = [[$('#etkilesim'), 'etkilesim'], [$('#hud-harita'), 'harita'], [$('#envanter-seridi'), null]].filter((q) => q[0]);
    this._farele(); this._tam = () => { this._tamEkran(); }; window.addEventListener('touchend', this._tam, { passive: true }); this._yukle();
  }
  _yukle() { document.body.classList.add('mobil'); const m = $('#fuze-izle'); m?.addEventListener('touchstart', () => { this.bas('Space'); setTimeout(() => this.birak('Space'), 60); }); }
  _tamEkran() { try { const u = window.parent.document, d = u.documentElement; if (u.fullscreenElement || !d.requestFullscreen) return; d.requestFullscreen({ navigationUI: 'hide' }).then(() => window.parent.screen.orientation?.lock?.('landscape')).catch(() => {}); } catch { /* çerçeve dışında */ } }

  /* ---------------- tuş ---------------- */
  _kod(t) { return /^[a-z]/.test(t) ? ayarlar.al(t) : t; }
  bas(t) { const g = this.g, k = this._kod(t); if (!k) return; if (k.startsWith('Mouse')) { const n = Number(k.slice(5)); g.fareBasili.add(n); g.bubasildi.add(k); g.yay('fare-indi', n); } else { if (!g.basili.has(k)) { g.basili.add(k); g.bubasildi.add(k); g.yay('tus-indi', k); } } }
  birak(t) { const g = this.g, k = this._kod(t); if (!k) return; if (k.startsWith('Mouse')) { const n = Number(k.slice(5)); if (!g.fareBasili.has(n)) return; g.fareBasili.delete(n); g.bubirakildi.add(k); g.yay('fare-kalkti', n); } else { if (!g.basili.has(k)) return; g.basili.delete(k); g.bubirakildi.add(k); g.yay('tus-kalkti', k); } }
  _dugme(d) { const b = el('button', { type: 'button', class: 'dk-b ' + (d.y ? 'dk-' + d.y : ''), 'aria-label': d.ad }); b.innerHTML = SIMGE[d.k]; this._bagla(b, d); return b; }
  _bagla(b, d) {
    const P = { passive: false }; let id = null, x = 0, y = 0, z = 0, uzun = false; const bit = () => { clearTimeout(z); id = null; if (!d.a) { b.classList.remove('basili'); if (uzun) this.birak(d.tut); else if (d.tut) { this.bas(d.t); setTimeout(() => this.birak(d.t), 60); } else this.birak(d.t); } };
    b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); if (id !== null) return; const t = e.changedTouches[0]; id = t.identifier; x = t.clientX; y = t.clientY; uzun = false; if (d.t[0] === '#') { this._ozel(d.t); return; } if (d.a) { const v = !b.classList.contains('basili'); b.classList.toggle('basili', v); v ? this.bas(d.t) : this.birak(d.t); return; } b.classList.add('basili'); if (d.tut) { z = setTimeout(() => { uzun = true; this.bas(d.tut); }, 330); return; } this.bas(d.t); if (b.closest('.dk-diger')) this.dig.classList.remove('acik'); }, P);
    b.addEventListener('touchmove', (e) => { e.preventDefault(); if (!d.s) return; for (const t of e.changedTouches) if (t.identifier === id) { this._bak(t.clientX - x, t.clientY - y); x = t.clientX; y = t.clientY; } }, P);
    for (const n of ['touchend', 'touchcancel']) b.addEventListener(n, (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) bit(); }, P);
  }
  _ozel(t) { if (t === '#diger') { this.dig.classList.toggle('acik'); return; } const c = this.ana.cephe; const tik = () => { this.bas('Mouse0'); setTimeout(() => this.birak('Mouse0'), 60); }; if (c?._telsizElde) tik(); else { this.bas('telsiz'); setTimeout(() => this.birak('telsiz'), 60); setTimeout(() => { if (c?._telsizElde) tik(); }, 520); } }
  _hepsiniBirak() { for (const k of [...this.g.basili]) this.birak(k); for (const n of [...this.g.fareBasili]) this.birak('Mouse' + n); for (const b of this.kok.querySelectorAll('.basili')) b.classList.remove('basili'); this.g.cubuk = null; this.cubukT = this.bakis = null; if (this.gosT) { this.gosT.n.classList.remove('basili'); this.gosT = null; } this.cubuk.classList.remove('acik'); this.dig.classList.remove('acik'); this._kos(false); }

  /* ---------------- yürüme çubuğu, bakış ---------------- */
  _kos(v) { if (v === !!this._kosar) return; this._kosar = v; v ? this.bas('kos') : this.birak('kos'); }
  /** Parmak bir göstergenin üstünde mi? Basılı tutma da çalışır (cephane almak gibi). */
  _gosterge(t) { for (const [n, tus] of this.gost) { const r = n.getBoundingClientRect(); if (!r.width || t.clientX < r.left - 6 || t.clientX > r.right + 6 || t.clientY < r.top - 6 || t.clientY > r.bottom + 6 || n.classList.contains('gizli') || getComputedStyle(n).visibility === 'hidden') continue; let k = tus; if (!k) { const i = [...n.children].findIndex((y) => { const q = y.getBoundingClientRect(); return t.clientX >= q.left - 2 && t.clientX <= q.right + 2; }); if (i < 0) continue; k = 'yuva' + (i + 1); } n.classList.add('basili'); this.bas(k); this.gosT = { id: t.identifier, k, n }; return true; } return false; }
  _alanBas(e) { e.preventDefault(); this.dig.classList.remove('acik'); for (const t of e.changedTouches) { if (!this.gosT && this._gosterge(t)) continue; if (t.clientX < innerWidth * 0.42 && !this.cubukT) { this.cubukT = { id: t.identifier, x: t.clientX, y: t.clientY }; this.cubuk.style.transform = `translate(${t.clientX}px,${t.clientY}px)`; this.cubuk.classList.add('acik'); this._it(0, 0); } else if (!this.bakis) this.bakis = { id: t.identifier, x: t.clientX, y: t.clientY }; } }
  _alanGit(e) {
    e.preventDefault(); for (const t of e.changedTouches) {
      if (this.cubukT?.id === t.identifier) { const R = 66; let x = t.clientX - this.cubukT.x, y = t.clientY - this.cubukT.y, u = Math.hypot(x, y); if (u > R * 1.7) { const a = (u - R * 1.7) / u; this.cubukT.x += x * a; this.cubukT.y += y * a; this.cubuk.style.transform = `translate(${this.cubukT.x}px,${this.cubukT.y}px)`; x = t.clientX - this.cubukT.x; y = t.clientY - this.cubukT.y; u = Math.hypot(x, y); } const m = Math.min(1, u / R), k = u ? m / u : 0; this._it(x * k, y * k); this._kos(this.takim === 'yaya' && u > R * 1.25 && y < -u * 0.5); }
      else if (this.bakis?.id === t.identifier) { this._bak(t.clientX - this.bakis.x, t.clientY - this.bakis.y); this.bakis.x = t.clientX; this.bakis.y = t.clientY; }
    }
  }
  _alanBirak(e) { e.preventDefault(); for (const t of e.changedTouches) { if (this.gosT?.id === t.identifier) { this.gosT.n.classList.remove('basili'); this.birak(this.gosT.k); this.gosT = null; } if (this.cubukT?.id === t.identifier) { this.cubukT = null; this.g.cubuk = null; this.cubuk.classList.remove('acik'); this._kos(false); } if (this.bakis?.id === t.identifier) this.bakis = null; } }
  _it(x, y) { const olu = 0.14, u = Math.hypot(x, y), k = u < olu ? 0 : (u - olu) / (1 - olu) / u; this.g.cubuk = { x: x * k, z: y * k }; this.cubuk.firstChild.style.transform = `translate(${x * 52}px,${y * 52}px)`; }
  /** Yavaş hareket ince, hızlı hareket geniş döner; nişan düşmanın üstündeyken ağırlaşır. */
  _bak(dx, dy) { const u = Math.hypot(dx, dy), k = (1.15 + Math.min(1.5, u * 0.07)) * (this._yapis ?? 1); this.g.fare.dx += dx * k; this.g.fare.dy += dy * k * 0.82; }
  _yapisHesap() { const c = this.ana.cephe, o = c?.oyuncu; this._yapis = 1; if (!o || this.takim !== 'yaya') return; const y = o.ileriVektor, k = this.ana.motor.kamera.position; for (const d of c.dalgalar.aktifDusmanlar) { if (!d.canli) continue; const x = d.konum.x - k.x, h = d.konum.y + 1.1 - k.y, z = d.konum.z - k.z, u = Math.hypot(x, h, z); if (u > 160) continue; const n = (x * y.x + h * y.y + z * y.z) / u; if (n > Math.cos(Math.min(0.09, 0.018 + 0.9 / u))) { this._yapis = 0.5; return; } } }

  /* ---------------- fareyle yazılmış ekranlar ---------------- */
  _farele() {
    let t0 = null, uzun = 0, iki = 0; const yolla = (n, t, b, x = {}) => { const o = { bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY, button: b, buttons: n === 'mouseup' ? 0 : b === 2 ? 2 : 1, movementX: t.mx ?? 0, movementY: t.my ?? 0, ...x }; (t0?.h ?? window).dispatchEvent(n === 'wheel' ? new WheelEvent('wheel', o) : new MouseEvent(n, o)); }; const P = { passive: false, capture: true };
    document.addEventListener('touchstart', (e) => { const h = e.target.closest?.(FARELI); if (!h || this.kok.contains(e.target)) return; e.preventDefault(); if (e.touches.length === 2) { clearTimeout(uzun); if (t0?.bas) yolla('mouseup', e.touches[0], 0); if (t0) t0.bas = false; const [a, b] = e.touches; iki = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); return; } const t = e.changedTouches[0]; t0 = { h: e.target, id: t.identifier, x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, bas: true, git: false }; yolla('mousemove', t, 0); yolla('mousedown', t, 0); uzun = setTimeout(() => { if (!t0 || t0.git) return; yolla('mouseup', t, 0); t0.bas = false; yolla('mousedown', t, 2); yolla('contextmenu', t, 2); yolla('mouseup', t, 2); navigator.vibrate?.(12); }, 480); }, P);
    document.addEventListener('touchmove', (e) => { if (!t0) return; e.preventDefault(); if (e.touches.length === 2 && iki) { const [a, b] = e.touches, u = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (Math.abs(u - iki) > 26) { yolla('wheel', { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }, 0, { deltaY: u > iki ? -100 : 100 }); iki = u; } return; } for (const t of e.changedTouches) if (t.identifier === t0.id) { if (Math.hypot(t.clientX - t0.sx, t.clientY - t0.sy) > 9) { t0.git = true; clearTimeout(uzun); } if (t0.bas) yolla('mousemove', { clientX: t.clientX, clientY: t.clientY, mx: t.clientX - t0.x, my: t.clientY - t0.y }, 0); t0.x = t.clientX; t0.y = t.clientY; } }, P);
    for (const n of ['touchend', 'touchcancel']) document.addEventListener(n, (e) => { if (!t0) return; for (const t of e.changedTouches) if (t.identifier === t0.id) { clearTimeout(uzun); if (t0.bas) { yolla('mouseup', t, 0); if (!t0.git) yolla('click', t, 0); } t0 = null; iki = 0; } }, P);
  }

  /* ---------------- her kare ---------------- */
  guncelle() {
    const c = this.ana.cephe, g = this.g, acik = g.kilitli && c?.aktif && !c.bitti; let t = null, a = null; if (acik) { a = c.filo?.binili; t = c._fuzeIzle ? 'izle' : c._isaretKipi ? 'isaret' : c.pilot?.binili ? (c.pilot.oto === 'tasi' ? 'yolcu' : c.pilot.binili.tip) : a ? 'arac' : c.agir?.basinda ? c.agir.basinda.tur : 'yaya'; } const im = t === 'arac' ? 'arac' + a.tip + (c.filo.rol ?? '') : t; if (im !== this._im) { this._im = im; this._hepsiniBirak(); this.takim = t; this.kok.classList.toggle('acik', !!t); this.kok.dataset.takim = t ?? ''; this.sag.replaceChildren(...(t ? [...TAKIM[t], ...(t === 'arac' ? (a.T.tur === 'tank' ? TOP : a.m.kule ? MAKINELI : a.T.fuze ? FUZELI : []) : [])].map((d) => this._dugme(d)) : [])); }
    if (!t) return; if ((this._n = (this._n ?? 0) + 1) % 5 === 0) this._yapisHesap(); if (t === 'yaya') { const n = this.sag.querySelector('.dk-nisan'); if (n?.classList.contains('basili') && !g.fareBasili.has(2)) n.classList.remove('basili'); const b = this.ust.children[3]; if (b.classList.contains('basili') && !g.basili.has(ayarlar.al('gorevListesi'))) b.classList.remove('basili'); }
  }
}
export const dokunmatikGerek = () => MOBIL;
void kistir;

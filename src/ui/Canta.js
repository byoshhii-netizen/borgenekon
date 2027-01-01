/* ============================================================
   BORGENEKON — ÇANTA  (")
   Solda çantanın gözleri, altta elin altındaki beş yuva, sağda
   seçili eşyanın kendisi ve künyesi.

   Sürükle bırak:  göz → yuva   kuşan (yuvadaki çantaya döner)
                   yuva → göz   çantaya kaldır
                   yuva → yuva  yer değiştir
                   göz → göz    sırasını değiştir
                   → dışarı     çantadan bırak
   Çift tık: silahı kendi yuvasına al / eşyayı kullan.
   Sayı tuşu: fare altındakini o yuvaya koy.

   Tarayıcının kendi sürükle-bırakı kullanılmaz: tam ekranda hayalet
   resim titriyor, bırakınca ESC sanılabiliyordu.
   ============================================================ */

import { $, el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { SILAHLAR } from '../weapons/WeaponRegistry.js';
import { cantaTanim, KORU } from '../weapons/CantaEsya.js';
import { ALETLER, Tecizhat, YUVA_SIRASI } from '../weapons/Loadout.js';
import { vitrin } from './Vitrin.js';
import { KUCUK } from '../weapons/Icons.js';
import { SINIF_ADI, silahKunyesi } from './SilahOlcut.js';

const SUZGEC = [['hepsi', 'Hepsi', () => true], ['silah', 'Silahlar', (k) => ['atesli', 'kesici'].includes(SILAHLAR[k.anahtar]?.tur)], ['erzak', 'Erzak', (k) => SILAHLAR[k.anahtar]?.tur === 'kullanilir'], ['esya', 'Teçhizat', (k) => k.tur === 'esya']];
const FOTO = { en: 300, boy: 130 };

export class Canta {
  constructor() {
    this.kok = $('#canta'); this.acik = false; this.olaylar = {}; this.suzgec = 'hepsi'; this.secili = null; this.ustunde = null; this._su = null;
    $('#cn-kapat').addEventListener('click', () => this.kapat());
    $('#cn-suzgec').replaceChildren(...SUZGEC.map(([a, ad]) => el('button', { type: 'button', 'data-s': a, metin: ad, onClick: () => { this.suzgec = a; ses.arayuz('gez'); this._ciz(); } })));
    this.kok.addEventListener('pointerdown', (e) => this._bas(e));
    this.kok.addEventListener('contextmenu', (e) => e.preventDefault());
    this.kok.addEventListener('dblclick', (e) => { const y = this._yer(e.target); if (y) this._cift(y); });
    this.kok.addEventListener('pointerover', (e) => { this.ustunde = this._yer(e.target); });
    this._git = (e) => this._surukle(e); this._bit = (e) => this._birak(e); this._tus = (e) => this._tusla(e);
  }

  ac(cephe) {
    if (this.acik) return false;
    this.c = cephe; this.tz = cephe.tecizhat; /* her askerin yanında duran alet */ if (!this.tz.nerede('olcer')) this.tz.canta.push({ tur: 'esya', anahtar: 'olcer', adet: 1 }); if (!this.tz.nerede('durbun')) this.tz.canta.push({ tur: 'esya', anahtar: 'durbun', adet: 1 }); { const Kr = cephe.koruyucu, C = this.tz.canta; KORU.k = Kr; for (const [a, v] of [['rad_giysi', Kr.giysi !== 'yok'], ['rad_maske', Kr.maske !== 'yok']]) { const i = C.findIndex((k) => k.anahtar === a); if (v && i < 0) C.push({ tur: 'esya', anahtar: a, adet: 1 }); else if (!v && i >= 0) C.splice(i, 1); } } this.acik = true; this.vit = vitrin();
    this.vit.ac({ kay: [0.60, 0.36], oran: 0.27, izgara: 0, renk: 0x434a42, sallan: 0.2, alan: $('#cn-alan') });
    this.kok.style.display = 'block'; void this.kok.offsetWidth; this.kok.classList.remove('gizli');
    window.addEventListener('pointermove', this._git); window.addEventListener('pointerup', this._bit); window.addEventListener('pointercancel', this._bit); window.addEventListener('keydown', this._tus, true);
    this.secili = { yuva: this.tz.aktifYuva || 1 }; this._ciz(); ses.arayuz('ac'); return true;
  }
  kapat() {
    if (!this.acik) return; this.acik = false; this._hayaletSil(); this.vit?.kapat();
    if (this.kok.contains(document.activeElement)) document.activeElement.blur?.();
    this.kok.classList.add('gizli'); this.kok.style.display = 'none';
    window.removeEventListener('pointermove', this._git); window.removeEventListener('pointerup', this._bit); window.removeEventListener('pointercancel', this._bit); window.removeEventListener('keydown', this._tus, true);
    ses.arayuz('geri'); this.olaylar.kapandi?.();
  }

  /* ---------------- içerik ---------------- */
  _kayit(y) { if (!y) return null; if (y.yuva) { const s = this.tz.yuvalar.get(y.yuva); return s ? this.tz._kaydaCevir(s) : null; } return this.tz.canta[y.goz] ?? null; }
  _tanim(k) { return SILAHLAR[k.anahtar] ?? cantaTanim(k.anahtar); }
  _sayi(k) { const t = SILAHLAR[k.anahtar]; if (!t) return k.adet > 1 ? '×' + k.adet : ''; if (t.tur === 'atesli') return `${k.sarjordaki} / ${k.yedek}`; if (t.tur === 'kullanilir') return '×' + Tecizhat.adet(k); return ''; }

  _tas(k, ek) {
    const d = el('div', { class: 'cn-goz' + (k ? '' : ' bos'), ...ek }); if (!k) return d;
    const t = this._tanim(k), img = el('img', { alt: '', draggable: 'false' }); d.append(img, el('span', { class: 'cg-ad', metin: t.ad }), el('span', { class: 'cg-sayi', metin: this._sayi(k) }));
    this.vit.resimIste(img, t.model ?? (k.anahtar === 'bicak' ? 'bicak:' + (oyun.kunye.bicak ?? 'sungu') : k.anahtar), t.model ? [] : oyun.takiliAl(k.anahtar), t.model ? { ...FOTO, aci: -0.4, egim: 0.18 } : FOTO); return d;
  }

  _ciz() {
    const C = this.tz.canta, [, , uy] = SUZGEC.find((s) => s[0] === this.suzgec), iz = $('#cn-izgara'), kay = iz.scrollTop;
    for (const b of $('#cn-suzgec').children) b.classList.toggle('aktif', b.dataset.s === this.suzgec);
    $('#cn-sayac').textContent = C.length ? `${C.length} çeşit eşya` : 'Çanta boş';
    const G = C.map((k, i) => (uy(k) ? this._tas(k, { 'data-goz': i }) : null)).filter(Boolean), bos = Math.max(0, 20 - G.length) + ((5 - Math.max(20, G.length) % 5) % 5);
    iz.replaceChildren(...G, ...Array.from({ length: bos }, () => this._tas(null, {}))); iz.scrollTop = kay;
    $('#cn-yuvalar').replaceChildren(...YUVA_SIRASI.map((no) => { const s = this.tz.yuvalar.get(no), d = this._tas(s ? this.tz._kaydaCevir(s) : null, { 'data-yuva': no }); d.append(el('kbd', { metin: String(no) })); d.classList.toggle('elde', no === this.tz.aktifYuva); return d; }));
    if (!this._kayit(this.secili)) this.secili = null; this._sec(this.secili);
    this.olaylar.degisti?.();
  }

  _sec(y) {
    this.secili = y; for (const d of this.kok.querySelectorAll('.cn-goz')) d.classList.toggle('secili', !!y && (y.yuva ? Number(d.dataset.yuva) === y.yuva : d.dataset.goz === String(y.goz)));
    const k = this._kayit(y), kap = $('#cn-kunye'); if (!k) { kap.replaceChildren(el('p', { metin: 'Bir göze tıkla; ne olduğunu burada görürsün.' })); return; }
    const t = this._tanim(k), s = SILAHLAR[k.anahtar], D = [];
    this.vit.odakla(null); this.vit.koy(t.model ?? (k.anahtar === 'bicak' ? 'bicak:' + (oyun.kunye.bicak ?? 'sungu') : k.anahtar), t.model ? [] : oyun.takiliAl(k.anahtar));
    if (!y.yuva) D.push(el('button', { class: 'dugme birincil', type: 'button', metin: s ? `${s.yuva}. yuvaya al` : t.dugme ?? 'Kullan', disabled: !s && !t.kullan, onClick: () => this._cift(y) }), t.gorev ? '' : el('button', { class: 'dugme', type: 'button', metin: 'Bırak', onClick: () => this._at(y.goz) }));
    else D.push(el('button', { class: 'dugme birincil', type: 'button', metin: 'Çantaya kaldır', onClick: () => this._cift(y) }));
    kap.replaceChildren(el('span', { class: 'kn-ust', metin: s ? SINIF_ADI[s.sinif] ?? { yakin: 'Yakın dövüş', icecek: 'İçecek', sihhiye: 'Sıhhiye', tutun: 'Tütün' }[s.sinif] ?? '' : t.sinif }), el('h3', { metin: t.ad }), el('p', { metin: t.aciklama ?? '' }),
      ...(s?.tur === 'atesli' ? [el('dl', { class: 'kn-kunye' }, ...[['Şarjörde', String(k.sarjordaki)], ['Yedek', String(k.yedek)], ...silahKunyesi(k.anahtar, oyun.takiliAl(k.anahtar)).slice(0, 3)].map(([a, b]) => el('div', {}, el('dt', { metin: a }), el('dd', { metin: b }))))] : []), el('div', { class: 'cn-dugmeler' }, ...D.filter(Boolean)));
  }

  /* ---------------- işlemler ---------------- */
  _yer(n) { const d = n?.closest?.('.cn-goz'); if (!d) return null; if (d.dataset.yuva) return { yuva: Number(d.dataset.yuva) }; if (d.dataset.goz !== undefined) return { goz: Number(d.dataset.goz) }; return { goz: null }; }
  _bitti(y, s = 'sec') { ses.arayuz(s); this.secili = y; this.ustunde = null; this._ciz(); }
  _cift(y) {
    const k = this._kayit(y); if (!k) return; if (y.yuva) { this.tz.cantayaKoy(y.yuva); this._bitti({ goz: this.tz.canta.length - 1 }); return; }
    const s = SILAHLAR[k.anahtar]; if (s) { this.tz.yuvayaKoy(s.yuva, y.goz); this._bitti({ yuva: s.yuva }); return; }
    const t = cantaTanim(k.anahtar), c = t.kullan?.(this.c); if (c === true) { this.tz.esyaAl(k.anahtar); this._soyle(t.ad + ' kullanıldı'); this._bitti(this.tz.canta[y.goz] === k ? y : null); } else if (c) { ses.arayuz('hata'); this._soyle(c); }
  }
  _at(i) { const k = this.tz.canta[i]; if (!k) return; const t = this._tanim(k); if (t.gorev) { this._soyle('Bunu bırakamazsın'); ses.arayuz('hata'); return; } this.tz.birak(i); this._soyle(t.ad + (SILAHLAR[k.anahtar]?.tur === 'atesli' ? ' cephaneliğe bırakıldı' : ' bırakıldı')); this._bitti(null, 'geri'); }
  _soyle(m) { const n = $('#cn-bildirim'); n.textContent = m; n.classList.remove('goster'); void n.offsetWidth; n.classList.add('goster'); }

  _koy(a, b) {
    if (a.yuva && b.yuva) { if (this.tz.yuvaDegis(a.yuva, b.yuva)) this._bitti({ yuva: b.yuva }); return; }
    if (a.yuva) { /* yuvadan dolu göze: ele alınabiliyorsa yer değiştir */
      const h = this.tz.canta[b.goz]; if (h?.tur === 'silah' || ALETLER.includes(h?.anahtar)) { this.tz.yuvayaKoy(a.yuva, b.goz); this._bitti({ goz: b.goz }); } else { this.tz.cantayaKoy(a.yuva); this._bitti({ goz: this.tz.canta.length - 1 }); } return;
    }
    if (b.yuva) { const k = this.tz.canta[a.goz]; if (k?.tur !== 'silah' && !ALETLER.includes(k?.anahtar)) { ses.arayuz('hata'); this._soyle('Bu ele alınmaz, çantadan kullanılır'); return; } this.tz.yuvayaKoy(b.yuva, a.goz); this._bitti({ yuva: b.yuva }); return; }
    const C = this.tz.canta, [k] = C.splice(a.goz, 1), n = b.goz === null ? C.length : b.goz; C.splice(n, 0, k); this._bitti({ goz: C.indexOf(k) }, 'gez');
  }

  /* ---------------- fare ---------------- */
  _bas(e) { if (e.button !== 0) return; const d = e.target.closest?.('.cn-goz'), y = this._yer(d); if (!y || !this._kayit(y)) return; e.preventDefault(); this._su = { y, d, x: e.clientX, z: e.clientY, h: null }; ses.arayuz('gez'); this._sec(y); }
  _surukle(e) {
    const s = this._su; if (!s) return; if (!s.h) { if (Math.hypot(e.clientX - s.x, e.clientY - s.z) < 6) return; s.h = s.d.cloneNode(true); s.h.className = 'cn-goz cn-hayalet'; s.h.style.width = s.d.offsetWidth + 'px'; s.h.style.height = s.d.offsetHeight + 'px'; this.kok.append(s.h); s.d.classList.add('tasinan'); this.kok.classList.add('surukleniyor'); }
    s.h.style.transform = `translate(${e.clientX - s.d.offsetWidth / 2}px,${e.clientY - s.d.offsetHeight / 2}px)`;
    const h = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.cn-goz') ?? null; if (h !== s.ust) { s.ust?.classList.remove('hedef'); h?.classList.add('hedef'); s.ust = h; }
  }
  _birak(e) {
    const s = this._su; if (!s) return; this._su = null; if (!s.h) return; this._hayaletSil(s); if (e.type === 'pointercancel') return;
    const n = document.elementFromPoint(e.clientX, e.clientY), b = this._yer(n); if (b) { this._koy(s.y, b); return; }
    if (n?.closest?.('#cn-izgara')) { this._koy(s.y, { goz: null }); return; } if (n?.closest?.('#cn-at')) { if (s.y.yuva) { this.tz.cantayaKoy(s.y.yuva); this._at(this.tz.canta.length - 1); } else this._at(s.y.goz); }
  }
  _hayaletSil(s = this._su) { s?.h?.remove(); s?.d?.classList.remove('tasinan'); s?.ust?.classList.remove('hedef'); this.kok.classList.remove('surukleniyor'); if (s === this._su) this._su = null; }
  _tusla(e) {
    if (!this.acik) return; const n = Number(e.key); if (n >= 1 && n <= 5) { e.preventDefault(); e.stopPropagation(); const y = this._kayit(this.ustunde) ? this.ustunde : this.secili; if (this._kayit(y)) this._koy(y, { yuva: n }); }
    else if (e.code === 'Delete' && this.secili && !this.secili.yuva) this._at(this.secili.goz);
  }
}

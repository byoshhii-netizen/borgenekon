/* ============================================================
   KomutaMasasi.js — KOMUTA SIĞINAĞININ EKRANLARI

     Harekât   — canlı harita: asker seç, yer göster, emir yayınla
     Kameralar — sekiz gerçek görüntü; çevir, yakınlaştır, gece/ısı
     Kadro     — yorgunluk, kesim, istirahat, eğitim, takviye
     Havan     — kolay: hazır plan; zor: cetvelle elle nişan
     Dinleme   — frekansı bul, şifreyi çöz, baskını önceden öğren
     Tesis     — enerji, yakıt, tel engeli, ikmal

   Masa açıkken dünya çizilmez, yalnız kameralar çizilir; oyun
   durmaz. İş mantığı modes/Karargah.js içindedir.
   ============================================================ */

import * as THREE from 'three';
import { $, el, kistir, sayiBicim } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { cekim, kameraMalzemesi } from '../core/Cekim.js';
import { KESIMLER, kesimBul } from '../entities/Taktik.js';
import { ENERJI, HAKLAR } from '../modes/Karargah.js';


/** Telsizden yayınlanabilecek toplu emirler. */
export const YAYIN_EMIRLERI = [
  {
    anahtar: 'hattaTutun', ad: 'Hatta tutunun',
    ozet: 'Mevzide kalın, geri çekilme yok',
    soz: 'Bütün birimler, hatta tutunun! Mevziyi terk etmek yok.',
    etki: { siper: 0.2, atesGucu: 1.0, dayaniklilik: 1.15 }
  },
  {
    anahtar: 'atesSerbest', ad: 'Ateş serbest',
    ozet: 'Menzile giren her hedefe ateş',
    soz: 'Ateş serbest! Menzile gireni vurun.',
    etki: { siper: -0.15, atesGucu: 1.35, dayaniklilik: 0.9 }
  },
  {
    anahtar: 'sipereGec', ad: 'Sipere geçin',
    ozet: 'Ateşi kesin, siperde kalın, kayıp azalır',
    soz: 'Sipere girin! Kafanızı çıkarmayın.',
    etki: { siper: 0.6, atesGucu: 0.55, dayaniklilik: 1.5 }
  },
  {
    anahtar: 'kanatSar', ad: 'Kanattan sar',
    ozet: 'Yarısı kanattan dolaşır, riskli, etkili',
    soz: 'Sağ kanat, dolanın! Ateşle destekleyin!',
    etki: { siper: -0.3, atesGucu: 1.55, dayaniklilik: 0.78 }
  },
  {
    anahtar: 'geriCekil', ad: 'İkinci hatta çekil',
    ozet: 'Sığınak hattına çekilir, hat açılır',
    soz: 'İkinci hatta çekilin! Sığınakları tutun.',
    etki: { siper: 0.45, atesGucu: 0.6, dayaniklilik: 1.3, cekil: true }
  },
  {
    anahtar: 'yaralilariTopla', ad: 'Yaralıları topla',
    ozet: 'Sıhhiyeciler öne alınır, kayıplar azalır',
    soz: 'Sıhhiye, yaralıları toplayın!',
    etki: { siper: 0.1, atesGucu: 0.8, dayaniklilik: 1.1, sihhiye: true }
  }
];

const SEKMELER = [['harita', 'Harekât'], ['kamera', 'Kameralar'], ['kadro', 'Kadro'], ['havan', 'Havan'], ['dinleme', 'Dinleme'], ['tesis', 'Tesis']];
const dugme = (ad, f, sinif = '', ek = null) => el('button', { type: 'button', class: sinif, onClick: f }, ek ? [el('b', { metin: ad }), el('small', { metin: ek })] : ad);
const cubuk = (oran, sinif = '') => el('i', { class: 'km-cubuk ' + sinif }, el('s', { stil: { width: kistir(oran, 0, 1) * 100 + '%' } }));
const buyuk = (t) => (t ?? '').toLocaleLowerCase('tr-TR').replace(/^./, (h) => h.toLocaleUpperCase('tr-TR'));
const V = new THREE.Vector3();

export class KomutaMasasi {
  constructor() {
    this.kok = $('#komuta'); this.acik = false; this.sekme = 'harita'; this.kanal = 0; this.kip = 'normal'; this.sonEmir = null; this.olaylar = {};
    this.secili = null; this.gorunum = { x: 0, z: 18, o: 1 }; this.nisan = { istikamet: 0, hak: 1, yukselis: 60, hedef: null }; this.dinleme = { f: 150, kay: 0 };
    this._tus = (ev) => this._tusIsle(ev); this._basili = new Set(); this._birak = (ev) => this._basili.delete(ev.code);
  }

  /** @param {object} baglam {birlik, dalgalar, dunya, takvim, oyuncu, harita, karargah, motor} */
  ac(baglam) {
    if (!this.kok || this.acik) return false;
    this.b = this.baglam = baglam; this.acik = true; this.k = baglam.karargah; if (this.sekme === 'telsiz') this.sekme = 'harita';
    this.kok.style.display = 'block'; this.kok.setAttribute('aria-hidden', 'false'); this._ciz(); void this.kok.offsetWidth; this.kok.classList.remove('gizli');
    window.addEventListener('keydown', this._tus, true); window.addEventListener('keyup', this._birak, true); baglam.motor.komuta = (R) => this._cizim(R); ses.arayuz('sec'); return true;
  }
  kapat() {
    if (!this.acik) return; this.acik = false; this._sesKes(); this._basili.clear(); this.b.motor.komuta = null;
    if (this.kok.contains(document.activeElement)) document.activeElement.blur?.();
    this.kok.classList.add('gizli'); this.kok.setAttribute('aria-hidden', 'true'); clearTimeout(this._gizleme); this._gizleme = setTimeout(() => { if (!this.acik) this.kok.style.display = 'none'; }, 220);
    window.removeEventListener('keydown', this._tus, true); window.removeEventListener('keyup', this._birak, true); ses.arayuz('geri'); this.olaylar.kapandi?.();
  }

  _tusIsle(ev) {
    if (!this.acik) return; const yaz = ev.target?.tagName === 'INPUT';
    if (['Escape', 'KeyF', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.code) && !(yaz && ev.code.startsWith('Arrow'))) ev.preventDefault();
    this._basili.add(ev.code); const i = SEKMELER.findIndex((s) => s[0] === this.sekme);
    if (ev.code === 'KeyQ' || ev.code === 'KeyE') this._git(SEKMELER[(i + (ev.code === 'KeyE' ? 1 : 5)) % 6][0]);
    const d = /^Digit([1-8])$/.exec(ev.code); if (!d) return; ev.preventDefault(); const n = +d[1] - 1;
    if (this.sekme === 'harita' && YAYIN_EMIRLERI[n]) this._emirYayinla(YAYIN_EMIRLERI[n]); else if (this.sekme === 'kamera') this._kanalSec(n);
  }
  _git(s) { if (s === this.sekme) return; this.sekme = s; ses.arayuz('gez'); this._ciz(); }
  yenile() { this._kirli = true; }

  /* ------------------------------------------------------------ */
  _ciz() {
    const b = this.b, tk = b.takvim; this._sesKes(); this._kirli = false; this._canli = []; this._ekran = null; this._kucuk = null; this._tuval = null;
    const ust = el('header', { class: 'km-ust' }, el('h2', { metin: 'KOMUTA SIĞINAĞI' }), el('nav', { class: 'km-sekmeler', role: 'tablist' }, SEKMELER.map(([k, ad]) => el('button', { type: 'button', role: 'tab', class: this.sekme === k ? 'aktif' : '', 'aria-selected': String(this.sekme === k), onClick: () => this._git(k) }, ad))),
      this._ozet = el('div', { class: 'km-ozet' }));
    const govde = this.govde = el('div', { class: 'km-govde km-' + this.sekme });
    this._gunlukYeri = el('div', { class: 'km-gunluk', role: 'log' });
    this.kok.replaceChildren(ust, govde, this._gunlukYeri, el('footer', { class: 'at-alt' }, el('button', { type: 'button', onClick: () => this.kapat() }, [el('kbd', { metin: 'F' }), ' Masadan kalk']), el('span', {}, [el('kbd', { metin: 'Q' }), el('kbd', { metin: 'E' }), ' Sekme'])));
    void tk; this['_' + this.sekme](govde); this._ozetYaz(); this._gunlukYaz();
  }
  _ozetYaz() {
    const b = this.b, k = this.k, d = b.dalgalar, sah = b.birlik.askerler.filter((a) => a.sahadaMi).length, L = [['Gün', buyuk(b.takvim?.gunAdi)], ['Saat', b.dunya.zaman?.saatMetni ?? ''], ['Hatta', sah + ' asker'], ['Temas', this._gorulen?.size ? this._gorulen.size + ' düşman' : 'yok'], ['Yakıt', '%' + Math.round(k.yakit)]];
    if (d.dalgaDurumu === 'ara') L.push(['Baskına', Math.ceil(d.araSuresi) + ' sn']);
    this._ozet.replaceChildren(...L.map(([a, c]) => el('div', {}, [el('span', { metin: a }), el('b', { metin: c })])));
  }
  _gunlukYaz() { const L = this.k.gunluk.slice(0, 3); this._gunlukYeri.replaceChildren(...L.map((g) => el('p', { class: g.tur }, [el('time', { metin: g.saat }), ' ' + g.metin]))); }

  /** Oyun döngüsü her karede çağırır. */
  guncelle(dt) {
    if (!this.acik) return; this._sn = (this._sn ?? 0) - dt; this._yarim = (this._yarim ?? 0) - dt; const K = this._basili;
    if (this._yarim <= 0) { this._yarim = 0.5; this._gorulenleriBul(); this._ozetYaz(); }
    if (this._kirli) { this._kirli = false; this._gunlukYaz(); if (['kadro', 'tesis', 'havan'].includes(this.sekme) || (this.sekme === 'dinleme' && this._dinlemeAsama !== this._asama())) this._ciz(); }
    if (this.sekme === 'kamera') { const c = this.k.alet.kameralar[this.kanal], h = dt * 0.9 / Math.sqrt(c.yakin); const sag = (K.has('ArrowRight') || K.has('KeyD')) - (K.has('ArrowLeft') || K.has('KeyA')), as = (K.has('ArrowDown') || K.has('KeyS')) - (K.has('ArrowUp') || K.has('KeyW')); if (sag || as) this._cevir(sag * h, as * h * 0.6); else if (c.elle > 0) c.elle = 3; }
    if (this._kareSay = ((this._kareSay ?? 0) + 1) % 2) return; for (const f of this._canli ?? []) f(dt * 2);
  }
  /** Düşman haritada ancak bir asker ya da kamera görüyorsa çıkar. */
  _gorulenleriBul() {
    const S = this._gorulen = new Set(); for (const a of this.b.birlik.askerler) if (a.hedefDusman?.canli) S.add(a.hedefDusman);
    const say = this.k.duzey('kamera'); this.k.alet.kameralar.forEach((c, i) => { if (!say || c.saglam <= 0 || (say < 2 && i > 3)) return; for (const d of this.b.dalgalar.aktifDusmanlar) if (Math.hypot(d.konum.x - c.konum.x, d.konum.z - c.konum.z) < 62) S.add(d); }); for (const d of this.b.dalgalar.aktifDusmanlar) if (d.konum.z > 4) S.add(d);
  }

  /* ================= HAREKÂT ================= */
  _haritaTuval(sinif, ciz, tikla) {
    const t = el('canvas', { class: sinif }), sar = el('div', { class: 'km-tuval' }, t); this._tuval = t; let sur = null; const g = this.gorunum;
    const olcek = () => t.clientWidth / 240 * g.o, dunya = (ev) => { const r = t.getBoundingClientRect(); return { x: g.x + (ev.clientX - r.left - r.width / 2) / olcek(), z: g.z + (ev.clientY - r.top - r.height / 2) / olcek() }; };
    t.addEventListener('mousedown', (ev) => { sur = { x: ev.clientX, y: ev.clientY, oynadi: false, sag: ev.button === 2 }; }); t.addEventListener('contextmenu', (ev) => ev.preventDefault());
    t.addEventListener('mousemove', (ev) => { this._imlec = dunya(ev); if (!sur) return; const dx = ev.clientX - sur.x, dy = ev.clientY - sur.y; if (!sur.oynadi && Math.hypot(dx, dy) < 5) return; sur.oynadi = true; g.x = kistir(g.x - dx / olcek(), -170, 170); g.z = kistir(g.z - dy / olcek(), -170, 230); sur.x = ev.clientX; sur.y = ev.clientY; });
    t.addEventListener('mouseup', (ev) => { if (sur && !sur.oynadi) tikla(dunya(ev), ev, sur.sag); sur = null; }); t.addEventListener('mouseleave', () => { sur = null; this._imlec = null; });
    t.addEventListener('wheel', (ev) => { ev.preventDefault(); const a = dunya(ev); g.o = kistir(g.o * (ev.deltaY < 0 ? 1.15 : 0.87), 0.55, 5); const c = dunya(ev); g.x += a.x - c.x; g.z += a.z - c.z; }, { passive: false });
    this._canli.push(() => { const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(t.clientWidth * k), H = Math.round(t.clientHeight * k); if (!W) return; if (t.width !== W || t.height !== H) { t.width = W; t.height = H; } const c = t.getContext('2d'), o = olcek() * k; this.b.harita.tabloCiz(c, W, H, { x: g.x, z: g.z, olcek: o, dpr: k, dusman: [...(this._gorulen ?? [])], dusmanGoster: true, secili: this.secili }); c.save(); c.translate(W / 2 - g.x * o, H / 2 - g.z * o); ciz(c, o, k); c.restore(); });
    return sar;
  }
  _harita(g) {
    const b = this.b, k = this.k;
    const sar = this._haritaTuval('km-harita', (c, o, d) => { for (const a of b.birlik.askerler) if (a.sahadaMi && a.emirNoktasi && a.emir === 'konumlan') { c.strokeStyle = 'rgba(214,227,154,.8)'; c.lineWidth = 1.5 * d; c.setLineDash([5 * d, 4 * d]); c.beginPath(); c.moveTo(a.konum.x * o, a.konum.z * o); c.lineTo(a.emirNoktasi.x * o, a.emirNoktasi.z * o); c.stroke(); c.setLineDash([]); c.strokeRect(a.emirNoktasi.x * o - 5 * d, a.emirNoktasi.z * o - 5 * d, 10 * d, 10 * d); } }, (p, ev, sag) => {
      let en = null, m = 9 / this.gorunum.o; for (const a of b.birlik.askerler) if (a.sahadaMi) { const u = Math.hypot(a.konum.x - p.x, a.konum.z - p.z); if (u < m) { m = u; en = a; } }
      if (sag && this.secili) { b.birlik.emriKaldir(this.secili); this.secili.dinleniyor = false; k.not(`${this.secili.ad} kendi düzenine döndü.`); this.secili = null; } else if (en) { this.secili = en === this.secili ? null : en; ses.arayuz('gez'); }
      else if (this.secili?.sahadaMi) { const n = new THREE.Vector3(p.x, 0, Math.max(3.5, p.z)); n.y = b.dunya.yukseklik(n.x, n.z); b.birlik.emirVer(this.secili, 'konumlan', n, Math.PI); this.secili.dinleniyor = false; ses.telsiz?.(true); setTimeout(() => ses.telsiz?.(false), 500); k.not(`${this.secili.ad}: ${b.harita._izgaraReferansi(n.x, n.z)} karesini tutacak.`); this.secili = null; }
      this._seciliYaz();
    });
    const kes = el('div', { class: 'km-kesimler' }); this._seciliYer = el('p', { class: 'km-secili' });
    this._canli.push(() => { if (this._sn > 0) return; this._sn = 0.6; const T = b.birlik.akil.tehdit; kes.replaceChildren(...KESIMLER.map((q) => { const bizim = b.birlik.askerler.filter((a) => a.sahadaMi && kesimBul(a.konum.x) === q).length, onlar = [...(this._gorulen ?? [])].filter((d) => kesimBul(d.konum.x) === q).length, or = onlar / Math.max(0.6, bizim * 1.6); void T; return el('button', { type: 'button', class: or > 1.1 ? 'kotu' : '', title: 'Haritada göster', onClick: () => { this.gorunum.x = q.x; this.gorunum.z = 8; this.gorunum.o = 2.2; } }, [el('b', { metin: q.ad }), el('span', { metin: `${bizim} asker, ${onlar} düşman, tel ${Math.ceil(k.tel[q.x])}/3` }), cubuk(or / 1.6)]); })); });
    const em = el('div', { class: 'km-emirler' }, YAYIN_EMIRLERI.map((e, i) => el('button', { type: 'button', class: b.birlik.yayinEmri?.anahtar === e.anahtar ? 'aktif' : '', onClick: () => this._emirYayinla(e) }, [el('kbd', { metin: String(i + 1) }), el('b', { metin: e.ad }), el('small', { metin: e.ozet })])));
    g.append(sar, el('aside', { class: 'km-yan' }, [this._seciliYer, el('h3', { metin: 'Kesimler' }), kes, el('div', { class: 'km-sira' }, [dugme('Eşit dağıt', () => k.dengele()), dugme('Serbest bırak', () => k.serbestBirak())]), el('h3', { metin: 'Telsizden emir' }), em])); this._seciliYaz(); this._sn = 0;
  }
  _seciliYaz() { if (!this._seciliYer) return; const a = this.secili; this._seciliYer.textContent = a ? `${a.kimlik?.tamAd ?? a.ad} seçildi. Haritada gideceği yere tıkla; sağ tık emri kaldırır.` : 'Bir askere tıkla, sonra tutacağı yeri göster.'; }
  _emirYayinla(e) { this.sonEmir = e; this.olaylar.emirYayinlandi?.(e); ses.arayuz('bildirim'); this.k.not(`Bütün birliğe: ${e.ad}.`); for (const [i, d] of [...(this.govde.querySelectorAll('.km-emirler button') ?? [])].entries()) d.classList.toggle('aktif', YAYIN_EMIRLERI[i] === e); }

  /* ================= KAMERALAR ================= */
  _acikMi(i) { const d = this.k.duzey('kamera'); return d >= 2 || (d === 1 && i < 4); }
  _kanalSec(i) { if (i > 7) return; this.kanal = i; this.olaylar.kanalDegisti?.(i); ses.arayuz('gez'); this._kucuk?.forEach((q, n) => q.classList.toggle('aktif', n === i)); this._kamYaz?.(); }
  _cevir(dx, dy) { const c = this.k.alet.kameralar[this.kanal]; c.elle = 6; c.donus = kistir(c.donus + dx, -1.15, 1.15); c.dikey = kistir(c.dikey + dy, -0.32, 0.5); }
  _kamera(g) {
    const k = this.k, L = k.alet.kameralar, osd = el('canvas'), ek = this._ekran = el('div', { class: 'km-ekran' }, osd); let sur = null;
    ek.addEventListener('mousedown', (e) => { sur = [e.clientX, e.clientY]; }); ek.addEventListener('mousemove', (e) => { if (!sur) return; const h = 1.1 / L[this.kanal].yakin / ek.clientWidth; this._cevir(-(e.clientX - sur[0]) * h, -(e.clientY - sur[1]) * h); sur = [e.clientX, e.clientY]; }); const br = () => { sur = null; }; ek.addEventListener('mouseup', br); ek.addEventListener('mouseleave', br);
    ek.addEventListener('wheel', (e) => { e.preventDefault(); const c = L[this.kanal]; c.yakin = kistir(c.yakin * (e.deltaY < 0 ? 1.18 : 0.85), 1, 8); c.elle = 6; }, { passive: false });
    this._kucuk = L.map((c, i) => el('button', { type: 'button', class: i === this.kanal ? 'aktif' : '', onClick: () => this._kanalSec(i) }, [el('kbd', { metin: String(i + 1) }), el('b', { metin: c.ad })]));
    const alt = el('div', { class: 'km-kamalt' }), kip = (a, ad) => dugme(ad, () => { if (a !== 'normal' && k.duzey('kamera') < 3) { k.not('Gece görüşü ve ısı için kameralara üç birim güç ver.', 'kotu'); ses.arayuz('hata'); return; } this.kip = a; this._kamYaz(); }, this.kip === a ? 'aktif' : '');
    this._kamYaz = () => { const c = L[this.kanal]; if (this.kip !== 'normal' && k.duzey('kamera') < 3) this.kip = 'normal'; alt.replaceChildren(kip('normal', 'Gündüz'), kip('gece', 'Gece görüşü'), kip('isi', 'Isı'), el('span', { class: 'bosluk' }), c.saglam > 0 ? dugme('Ortaya havan at', () => { const n = this._yerBak(); if (n) k.planliAtis(n.x, n.z); else k.not('Kamera yere bakmıyor.', 'kotu'); }) : dugme('Kamerayı onar', () => { k.kameraOnar(c); this._kamYaz(); }), dugme('Haritaya işaretle', () => { const n = this._yerBak(); if (n) { this.b.harita.isaretEkle(n.x, n.z); k.not(`İşaretlendi: ${this.b.harita._izgaraReferansi(n.x, n.z)}.`); } })); }; this._kamYaz();
    this._canli.push(() => this._osd(osd));
    g.append(el('div', { class: 'km-kamsol' }, [ek, alt]), el('div', { class: 'km-kanallar' }, this._kucuk));
  }
  /** Ekran ortasının değdiği yer. */
  _yerBak() { const c = this.k.alet.kameralar[this.kanal], b = this.k.alet.bakis(c, V).clone().sub(c.konum).normalize(), p = c.konum.clone(); if (b.y > -0.01) return null; for (let i = 0; i < 220; i++) { p.addScaledVector(b, 1); if (p.y < this.b.dunya.yukseklik(p.x, p.z)) return p; } return null; }
  _osd(t) {
    const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(t.clientWidth * k), H = Math.round(t.clientHeight * k); if (!W) return; if (t.width !== W || t.height !== H) { t.width = W; t.height = H; } const g = t.getContext('2d'), c = this.k.alet.kameralar[this.kanal], acik = this._acikMi(this.kanal) && c.saglam > 0; g.clearRect(0, 0, W, H);
    const yaz = (m, x, y, r = '#eef2ea', h = 'left', p = 17) => { g.font = `600 ${p * k}px "Saira Condensed"`; g.textAlign = h; g.textBaseline = 'middle'; g.lineWidth = 3 * k; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(m, x * k, y * k); g.fillStyle = r; g.fillText(m, x * k, y * k); }, w = W / k, h = H / k;
    if (!acik) { yaz(c.onarim ? `Onarılıyor, ${Math.ceil(c.onarim)} sn` : c.saglam <= 0 ? 'Görüntü yok: kamera vuruldu' : 'Görüntü yok: kameraya güç verilmiyor', w / 2, h / 2, '#fff', 'center', 24); return; }
    /* hareket algılama: gerçek konumlar, gerçek görüş hattı */
    const cam = this._kam ??= new THREE.PerspectiveCamera(); cam.fov = 58 / c.yakin; cam.aspect = w / h; cam.near = 0.1; cam.far = 400; cam.updateProjectionMatrix(); cam.position.copy(c.konum); cam.lookAt(this.k.alet.bakis(c, V)); cam.updateMatrixWorld(true); this._gor ??= new Map(); const simdi = performance.now();
    const kutu = (d, renk) => { V.copy(d.konum); V.y += 0.95; const u = V.distanceTo(c.konum); if (u > 95) return; V.project(cam); if (V.z > 1 || Math.abs(V.x) > 1 || Math.abs(V.y) > 1) return; let q = this._gor.get(d); if (!q || simdi > q.t) { const G = d.konum.clone(); G.y += 1.3; this._gor.set(d, q = { t: simdi + 250, g: this.b.dunya.gorusAcikMi(c.konum, G) }); } if (!q.g) return; const x = (V.x * 0.5 + 0.5) * W, y = (0.5 - V.y * 0.5) * H, b = H / (2 * Math.tan(cam.fov * Math.PI / 360) * u) * 1.05, e = b * 0.5, s = Math.min(8 * k, e * 0.6); g.strokeStyle = renk; g.lineWidth = 1.6 * k; g.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + i * e, y + j * b - j * s); g.lineTo(x + i * e, y + j * b); g.lineTo(x + i * e - i * s, y + j * b); } g.stroke(); if (b > 9 * k) yaz(Math.round(u) + ' m', x / k, (y - b) / k - 9, renk, 'center', 13); };
    for (const d of this.b.dalgalar.aktifDusmanlar) kutu(d, '#ff7a66'); for (const a of this.b.birlik.askerler) if (a.sahadaMi) kutu(a, '#9bd4f7');
    yaz(`${this.kanal + 1}  ${c.ad}`, 18, 22, '#fff', 'left', 20); yaz(this.b.dunya.zaman?.saatMetni ?? '', w - 18, 22, '#fff', 'right', 20); const yon = Math.round(((c.yon + c.donus) * 180 / Math.PI + 360) % 360); yaz(`${yon}°   ${c.yakin.toFixed(1).replace('.', ',')} kat`, 18, h - 20); const n = this._yerBak(); yaz(n ? `${this.b.harita._izgaraReferansi(n.x, n.z)}, ${Math.round(n.distanceTo(c.konum))} m` : '', w - 18, h - 20, '#eef2ea', 'right'); if (simdi % 1400 < 900) { g.fillStyle = '#ff3b28'; g.beginPath(); g.arc((w - 78) * k, 22 * k, 5 * k, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.4 * k; g.beginPath(); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(W / 2 + x * 7 * k, H / 2 + y * 7 * k); g.lineTo(W / 2 + x * 19 * k, H / 2 + y * 19 * k); } g.stroke();
  }

  /** Motor, dünya yerine bunu çizer. */
  _cizim(R) {
    const C = cekim(this.b.motor), L = this.k.alet.kameralar; R.setRenderTarget(null); const eski = this._renk ??= new THREE.Color(), a = R.getClearAlpha(); R.getClearColor(eski); R.setClearColor(0x0a0d0b, 1); R.clear(true, true, true);
    if (this.sekme === 'kamera' && this._ekran) {
      this._mal ??= kameraMalzemesi(null); const U = this._mal.uniforms, z = performance.now() / 1000, gece = this.b.dunya.zaman?.geceOrani ?? 0; U.uZ.value = z % 1000; U.uCiz.value = 1; this._no = (this._no ?? 0) + 1;
      const bas = (h, r, i) => { U.t.value = h.texture; U.uGece.value = this.kip === 'gece' && this.k.duzey('kamera') > 2 ? 1 : 0; U.uIsi.value = this.kip === 'isi' && this.k.duzey('kamera') > 2 ? 1 : 0; U.uParazit.value = this._acikMi(i) && L[i].saglam > 0 ? (this.k.duzey('kamera') < 2 ? 0.35 : 0) : 2; U.uPoz.value = this.b.motor.render.toneMappingExposure; C.yapistir(this._mal, r); };
      const cek = (h, i) => { const c = L[i]; if (!this._acikMi(i) || c.saglam <= 0) return; C.cek(h, c.konum, this.k.alet.bakis(c, V), 58 / c.yakin, this.kip === 'isi' && this.k.duzey('kamera') > 2 ? [...this.b.birlik.askerler, ...this.b.dalgalar.dusmanlar].filter((q) => q.kok.visible).map((q) => q.kok) : null); }; void gece;
      const r = this._ekran.getBoundingClientRect(), en = Math.min(1280, Math.round(r.width / 16) * 16), H = C.kanal(9, en, Math.round(en * r.height / r.width)); cek(H, this.kanal); bas(H, r, this.kanal);
      /* küçük kanallar sırayla: kare başına en çok bir çekim */
      const ara = 3; if (this._no % ara === 0 || this._no < 24) { const i = (this._sira = ((this._sira ?? -1) + 1) % 8); cek(C.kanal(i, 256, 144), i); } this._kucuk.forEach((q, i) => bas(C.kanal(i, 256, 144), q.getBoundingClientRect(), i));
    }
    R.setClearColor(eski, a);
  }
  /** Dünyanın ayrıntısı bu noktanın çevresinde açılır (çim, ışık, gölge). */
  get gozKonumu() { return this.acik && this.sekme === 'kamera' ? this.k.alet.kameralar[this.kanal].konum : null; }

  /* ================= KADRO ================= */
  _kadro(g) {
    const b = this.b, k = this.k, L = b.birlik.askerler.filter((a) => a.durumKodu !== 'sehit'), S = [null, ...KESIMLER.map((q) => q.k)], ad = (q) => (q ? KESIMLER.find((c) => c.k === q).ad : 'Serbest');
    const satir = (a) => { const saha = a.durumKodu === 'gorevde', i = S.indexOf(a.kesim ?? null), y = a.yorgunluk ?? 0, durum = a.dinleniyor ? 'İstirahatte' : a.isi === 'tel' ? 'Tel çekiyor' : buyuk(a.durumMetni.split(' · ')[0]);
      const c = [cubuk(a.can / a.enFazlaCan, 'can'), cubuk(y, y > 0.65 ? 'kotu' : 'yor')], d = el('span', { metin: durum }); this._canli.push(() => { c[0].firstChild.style.width = kistir(a.can / a.enFazlaCan, 0, 1) * 100 + '%'; c[1].firstChild.style.width = (a.yorgunluk ?? 0) * 100 + '%'; });
      return el('div', { class: 'km-er' + (saha ? '' : ' yok') }, [el('div', {}, [el('b', { metin: a.kimlik?.tamAd ?? a.ad }), el('small', { metin: buyuk(a.sinifAdi) })]), d, c[0], c[1], el('span', { metin: a.yetenek >= 1.28 ? 'Usta' : a.yetenek >= 1.12 ? 'İyi' : 'Normal' }),
        el('div', { class: 'km-sec' }, [dugme('‹', () => { k.kesimVer(a, S[(i + 5) % 6]); this._ciz(); }), el('b', { metin: ad(a.kesim) }), dugme('›', () => { k.kesimVer(a, S[(i + 1) % 6]); this._ciz(); })]), el('div', { class: 'km-is' }, saha ? [dugme(a.dinleniyor ? 'Hatta dön' : 'Dinlendir', () => { k.dinlendir(a); this._ciz(); }), dugme('Eğit, 600 ₺', () => { k.egit(a); this._ciz(); })] : [])]); };
    g.append(el('div', { class: 'km-tablo' }, [el('div', { class: 'km-er bas' }, ['Asker', 'Durum', 'Can', 'Yorgunluk', 'Atış', 'Kesim', ''].map((t) => el('span', { metin: t }))), ...L.map(satir)]),
      el('aside', { class: 'km-yan' }, [el('p', { class: 'km-not', metin: 'Yorgun asker daha geç ve daha isabetsiz ateş eder. Hepsini birden dinlendirirsen hat boş kalır.' }), dugme('Kışladan takviye iste', () => { k.takviyeIste(); this._ciz(); }, 'genis', `${b.birlik.adaylar.filter((a) => a.gorev === 'aday').length} asker hazır bekliyor`), dugme('Kesimlere eşit dağıt', () => { k.dengele(); this._ciz(); }, 'genis', 'Kolay yol: her açıklığa asker koyar'), dugme('Kesimleri kaldır', () => { k.serbestBirak(); this._ciz(); }, 'genis', 'Birlik düşmana göre kendi kayar'), dugme('En yorgun ikisini dinlendir', () => { [...L].filter((a) => a.durumKodu === 'gorevde' && !a.dinleniyor).sort((p, q) => (q.yorgunluk ?? 0) - (p.yorgunluk ?? 0)).slice(0, 2).forEach((a) => k.dinlendir(a, true)); this._ciz(); }, 'genis')])); void sayiBicim;
  }

  /* ================= HAVAN ================= */
  _havan(g) {
    const k = this.k, n = this.nisan, h = k.alet.havan.konum;
    const sar = this._haritaTuval('km-harita', (c, o, d) => {
      const X = h.x * o, Z = h.z * o; c.lineWidth = d; c.font = `600 ${13 * d}px "Saira Condensed"`; c.textAlign = 'center'; c.textBaseline = 'middle'; const yaz = (t, x, y, r = '#fff') => { c.lineWidth = 3 * d; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(t, x, y); c.fillStyle = r; c.fillText(t, x, y); };
      for (let m = 25; m <= 150; m += 25) { c.lineWidth = d; c.strokeStyle = m % 50 ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(X, Z, m * o, 0, 7); c.stroke(); yaz(m + ' m', X + m * o * Math.sin(0.09), Z - m * o * Math.cos(0.09)); }
      for (let a = 0; a < 360; a += 10) { const s = Math.sin(a * Math.PI / 180), q = -Math.cos(a * Math.PI / 180), R = 125; c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = d; c.beginPath(); c.moveTo(X + s * (R - 4) * o, Z + q * (R - 4) * o); c.lineTo(X + s * R * o, Z + q * R * o); c.stroke(); if (a > 270 || a < 90 || !(a % 30)) yaz(a + '°', X + s * (R + 5) * o, Z + q * (R + 5) * o, '#e4eeb4'); }
      const a = n.istikamet * Math.PI / 180, m = k.menzil(n.hak, n.yukselis); c.strokeStyle = '#d6e39a'; c.lineWidth = 2 * d; c.beginPath(); c.moveTo(X, Z); c.lineTo(X + Math.sin(a) * 150 * o, Z - Math.cos(a) * 150 * o); c.stroke(); void m;
      c.fillStyle = '#d6e39a'; c.beginPath(); c.arc(X, Z, 6 * d, 0, 7); c.fill(); if (n.hedef) { const x = n.hedef.x * o, z = n.hedef.z * o; c.strokeStyle = '#ff6a55'; c.lineWidth = 2 * d; c.beginPath(); c.arc(x, z, 9 * d, 0, 7); c.moveTo(x - 15 * d, z); c.lineTo(x + 15 * d, z); c.moveTo(x, z - 15 * d); c.lineTo(x, z + 15 * d); c.stroke(); yaz('Hedef', x, z - 22 * d); }
      k.atislar.forEach((q, i) => { c.globalAlpha = 1 - i * 0.14; c.strokeStyle = '#ffb35c'; c.lineWidth = 2 * d; const x = q.x * o, z = q.z * o; c.beginPath(); c.moveTo(x - 6 * d, z - 6 * d); c.lineTo(x + 6 * d, z + 6 * d); c.moveTo(x + 6 * d, z - 6 * d); c.lineTo(x - 6 * d, z + 6 * d); c.stroke(); yaz(i ? '' : 'Son düşen', x, z + 15 * d, '#ffb35c'); c.globalAlpha = 1; });
      for (const q of k.ucan) yaz(`Havada, ${Math.ceil(q.kalan)} sn`, X, Z - 18 * d, '#ffb35c');
    }, (p) => { n.hedef = p; ses.arayuz('sec'); });
    const degis = (ad, oku, adimlar, uygula) => { const d = el('b', { metin: oku() }); return el('div', { class: 'km-ayar' }, [el('span', { metin: ad }), el('div', {}, [...adimlar.filter((a) => a < 0).map((a) => dugme(String(a).replace('-', '−').replace('.', ','), () => { uygula(a); d.textContent = oku(); ses.arayuz('gez'); })), d, ...adimlar.filter((a) => a > 0).map((a) => dugme('+' + String(a).replace('.', ','), () => { uygula(a); d.textContent = oku(); ses.arayuz('gez'); }))])]); };
    const satir = []; for (let y = 45; y <= 85; y += 5) satir.push(el('tr', {}, [el('th', { metin: y + '°' }), ...HAKLAR.map((_, i) => el('td', { metin: Math.round(k.menzil(i, y)) }))]));
    const R = ['kuzeye', 'kuzeydoğuya', 'doğuya', 'güneydoğuya', 'güneye', 'güneybatıya', 'batıya', 'kuzeybatıya'], ruz = el('p', { class: 'km-not' }), at = dugme('Ateş', () => { if (!k.atis(n.istikamet, n.hak, n.yukselis)) { ses.arayuz('hata'); return; } ses.arayuz('dalga'); }, 'genis ates'), kalan = el('p', { class: 'km-not' });
    this._canli.push(() => { const t = k.ucusSuresi(n.hak, n.yukselis), s = k.suruklenme(t); ruz.textContent = `Rüzgâr ${k.ruzgar.hiz.toFixed(1).replace('.', ',')} m/sn, ${R[Math.round(k.ruzgar.yon / 45) % 8]} esiyor. Mermi ${t.toFixed(0)} sn havada kalır, yaklaşık ${Math.round(Math.hypot(s.x, s.z))} m o yana kayar.`; kalan.textContent = `${k.mermi} mermi var. ${k.dolum > 0 ? `Dolduruluyor, ${Math.ceil(k.dolum)} sn.` : 'Havan hazır.'}`; at.disabled = k.dolum > 0 || k.mermi <= 0; });
    g.append(sar, el('aside', { class: 'km-yan' }, [kalan, el('h3', { metin: 'Kolay: hazır plan' }), el('p', { class: 'km-not', metin: 'Mürettebat kendi nişan alır, mermi yaklaşık 9 metre dağılır.' }), el('div', { class: 'km-plan' }, KESIMLER.map((q) => dugme(q.ad, () => { if (!k.planliAtis(q.x, -26)) ses.arayuz('hata'); }))), dugme('Haritadaki hedefe at', () => { if (!n.hedef) { k.not('Önce haritada hedefe tıkla.', 'kotu'); return; } if (!k.planliAtis(n.hedef.x, n.hedef.z)) ses.arayuz('hata'); }, 'genis'),
      el('h3', { metin: 'Zor: elle nişan' }), el('p', { class: 'km-not', metin: 'Halkadan yönü, çemberlerden mesafeyi oku. Mesafeyi cetvelde bul, rüzgârı düş. Doğru hesapta mermi 2 metreye düşer.' }),
      degis('İstikamet', () => n.istikamet.toFixed(1).replace('.', ',') + '°', [-10, -1, -0.5, 0.5, 1, 10], (a) => { n.istikamet = (n.istikamet + a + 360) % 360; }), degis('Barut hakkı', () => HAKLAR[n.hak].ad, [-1, 1], (a) => { n.hak = kistir(n.hak + a, 0, 2); }), degis('Yükseliş', () => n.yukselis.toFixed(1).replace('.', ',') + '°', [-5, -1, -0.5, 0.5, 1, 5], (a) => { n.yukselis = kistir(n.yukselis + a, 45, 85); }), ruz, at,
      el('table', { class: 'km-cetvel' }, [el('caption', { metin: 'Menzil cetveli (metre)' }), el('tr', {}, [el('th', { metin: '' }), ...HAKLAR.map((q) => el('th', { metin: q.ad }))]), ...satir])]));
  }

  /* ================= DİNLEME ================= */
  _asama() { const y = this.k.yayin; return !y.metin ? 'yok' : y.cozuldu ? 'cozuldu' : y.kilit >= 1 ? 'sifre' : 'arama'; }
  _dinleme(g) {
    const k = this.k, y = k.yayin, D_ = this.dinleme, as = this._dinlemeAsama = this._asama(), t = el('canvas', { class: 'km-spektrum', width: 1200, height: 420 }), f = el('b', { class: 'km-frekans' }), guc = cubuk(0, 'can'), bilgi = el('p', { class: 'km-not' });
    const sur = el('input', { type: 'range', min: 138, max: 172, step: 0.05, value: D_.f, 'aria-label': 'Frekans', onInput: (e) => { D_.f = +e.target.value; } }), oyna = (a) => { D_.f = kistir(Math.round((D_.f + a) * 20) / 20, 138, 172); sur.value = D_.f; ses.arayuz('gez'); };
    const c = t.getContext('2d'); c.fillStyle = '#06120c'; c.fillRect(0, 0, 1200, 420);
    this._canli.push((dt) => {
      const s = k.sinyal(D_.f), W = 1200, orta = D_.f; f.textContent = D_.f.toFixed(2).replace('.', ',') + ' MHz'; guc.firstChild.style.width = s * 100 + '%';
      c.drawImage(t, 0, 140, W, 278, 0, 142, W, 278); c.fillStyle = '#071711'; c.fillRect(0, 0, W, 140); c.strokeStyle = '#8fe0a8'; c.lineWidth = 1.6; c.beginPath(); const im = this._sat ??= c.createImageData(W, 2), g2 = k.duzey('dinleme');
      for (let x = 0; x < W; x++) { const fr = orta - 4 + x / W * 8, u = (fr - y.frekans) / 0.17, yb = y.metin && !y.cozuldu ? Math.exp(-u * u) * (0.55 + 0.45 * Math.sin(performance.now() / 90)) * (g2 > 1 ? 1 : 0.62) : 0, sah = Math.exp(-(((fr * 7.3) % 5 - 2.5) ** 2) * 9) * 0.2, v = g2 ? kistir(0.1 + Math.random() * 0.13 + yb * 0.75 + sah * (0.6 + Math.random() * 0.4), 0, 1) : 0; if (!(x % 2)) c.lineTo(x, 134 - v * 122); for (let r = 0; r < 2; r++) { const i = (r * W + x) * 4; im.data[i] = v * v * 255; im.data[i + 1] = 28 + v * 215; im.data[i + 2] = 40 + v * 70; im.data[i + 3] = 255; } }
      c.stroke(); c.putImageData(im, 0, 140); c.fillStyle = 'rgba(228,238,180,.9)'; c.fillRect(W / 2 - 1, 0, 2, 140); c.font = '600 17px "Saira Condensed"'; c.textAlign = 'center'; c.fillStyle = 'rgba(200,225,205,.8)'; for (let q = Math.ceil(orta - 4); q <= orta + 4; q++) c.fillText(q, (q - orta + 4) / 8 * W, 16);
      this._cizirti(g2 ? 1 - s : 0, s); if (as !== 'arama') return; y.kilit = kistir(y.kilit + (s > 0.62 ? dt / 3.5 : -dt / 6), 0, 1); bilgi.textContent = !g2 ? 'Alıcıya güç verilmiyor. Tesis sekmesinden dinlemeye güç ver.' : s > 0.62 ? `Yayın yakalandı, frekansta kal: %${Math.round(y.kilit * 100)}` : s > 0.05 ? 'Yakınsın. İnce ayarla tam üstüne gel.' : 'Yayın, ekranda yanıp sönen parlak çizgidir. Bandı tara.'; if (y.kilit >= 1) { k.not('Yayın kaydedildi. Metin şifreli.', 'iyi'); this._ciz(); }
    });
    const sag = el('aside', { class: 'km-yan' });
    if (as === 'yok') sag.append(el('p', { class: 'km-not', metin: 'Düşman telsizi sessiz. Yeni bir baskın hazırlanınca konuşmaya başlar.' }));
    if (as === 'arama') sag.append(el('h3', { metin: 'Yayını bul' }), bilgi, el('p', { class: 'km-not', metin: 'Yakaladığın yayın, gelecek baskının asıl yönünü söyler. Güçlü alıcı işi kolaylaştırır.' }));
    if (as === 'sifre') { const m = el('p', { class: 'km-sifre' }), n = el('b'), yz = () => { m.textContent = k.sifreli(D_.kay); n.textContent = String(D_.kay); }; yz(); sag.append(el('h3', { metin: 'Şifreyi çöz' }), el('p', { class: 'km-not', metin: 'Her harf alfabede aynı sayıda kaydırılmış. Halkayı çevir, metin okunur olunca onayla.' }), m, el('div', { class: 'km-ayar' }, [el('span', { metin: 'Anahtar' }), el('div', {}, [dugme('−1', () => { D_.kay = (D_.kay + 25) % 26; yz(); }), n, dugme('+1', () => { D_.kay = (D_.kay + 1) % 26; yz(); })])]), dugme('Metin doğru, onayla', () => { if (k.coz(D_.kay)) this._ciz(); else ses.arayuz('hata'); }, 'genis')); }
    if (as === 'cozuldu') sag.append(el('h3', { metin: 'Çözülen metin' }), el('p', { class: 'km-sifre', metin: y.metin }), el('dl', { class: 'kn-kunye' }, [['Asıl kuvvet', k.istihbarat?.asil], ['Oyalama', k.istihbarat?.oyalama], ['Mevcut', k.istihbarat?.sayi + ' kişi']].map(([a, b]) => el('div', {}, [el('dt', { metin: a }), el('dd', { metin: String(b ?? '') })]))));
    g.append(el('div', { class: 'km-radyo' }, [t, el('div', { class: 'km-ayarsira' }, [f, dugme('−1', () => oyna(-1)), dugme('−0,05', () => oyna(-0.05)), sur, dugme('+0,05', () => oyna(0.05)), dugme('+1', () => oyna(1))]), el('div', { class: 'km-sinyal' }, [el('span', { metin: 'Sinyal' }), guc])]), sag);
  }
  /** Telsiz cızırtısı: sinyal yaklaştıkça ıslık belirir. */
  _cizirti(g, s) { const c = ses.ctx, cik = ses.kanallar?.arayuz; if (!c || !cik) return; if (!this._rad) { const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = c.createBufferSource(); n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8; const gn = c.createGain(); gn.gain.value = 0; n.connect(f).connect(gn).connect(cik); const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 640; const go = c.createGain(); go.gain.value = 0; o.connect(go).connect(cik); n.start(); o.start(); this._rad = { n, o, gn, go }; } const t = c.currentTime; this._rad.gn.gain.setTargetAtTime(g * 0.05, t, 0.06); this._rad.go.gain.setTargetAtTime(s * s * 0.035 * (Math.sin(t * 13) > 0 ? 1 : 0.15), t, 0.02); }
  _sesKes() { const r = this._rad; if (!r) return; this._rad = null; try { r.n.stop(); r.o.stop(); r.gn.disconnect(); r.go.disconnect(); } catch { /* zaten kapalı */ } }

  /* ================= TESİS ================= */
  _tesis(g) {
    const k = this.k, y = () => this._ciz();
    const guc = el('div', { class: 'km-liste' }, Object.entries(ENERJI).map(([a, e]) => { const n = k.enerji[a]; return el('div', { class: 'km-guc' }, [el('b', { metin: e.ad }), el('span', { metin: e.kat[n] }), el('div', { class: 'km-birim' }, [dugme('−', () => { k.enerjiVer(a, -1) ? ses.arayuz('gez') : ses.arayuz('hata'); y(); }), ...e.kat.slice(1).map((_, i) => el('i', { class: i < n ? 'dolu' : '' })), dugme('+', () => { k.enerjiVer(a, 1) ? ses.arayuz('sec') : ses.arayuz('hata'); y(); })])]); }));
    const yak = cubuk(k.yakit / 100, k.yakit < 18 ? 'kotu' : 'can'); this._canli.push(() => { yak.firstChild.style.width = k.yakit + '%'; });
    const tel = el('div', { class: 'km-liste' }, KESIMLER.map((q) => { const is = k.isler.find((i) => i.x === q.x), n = Math.ceil(k.tel[q.x]); return el('div', { class: 'km-guc' }, [el('b', { metin: q.ad }), el('span', { metin: is ? `${is.asker.ad} çalışıyor` : n ? `${n} kat, sağlamlık %${Math.round(k.tel[q.x] / n * 100)}` : 'Engel yok' }), el('div', { class: 'km-birim' }, [...[0, 1, 2].map((i) => el('i', { class: i < n ? 'dolu' : '' })), dugme('Tel çek', () => { k.telCek(q.x); y(); })])]); }));
    const al = (t, ad, ek) => dugme(ad, () => { k.ikmalAl(t) ? ses.arayuz('satin') : ses.arayuz('hata'); y(); }, 'genis', ek);
    g.append(el('section', {}, [el('h3', { metin: 'Jeneratör' }), el('p', { class: 'km-not', metin: `${k.guc} birim kullanılıyor, jeneratör ${k.kapasite} birim verebiliyor. Hepsine birden yetmez.` }), yak, el('div', { class: 'km-sira' }, [el('span', { metin: `Yakıt %${Math.round(k.yakit)}, ${k.bidon} bidon var` }), dugme('Bidon boşalt', () => { k.yakitDok() ? ses.arayuz('sec') : (k.not('Dolu bidon kalmadı.', 'kotu'), ses.arayuz('hata')); y(); })]), guc]),
      el('section', {}, [el('h3', { metin: 'Tel engeli' }), el('p', { class: 'km-not', metin: `${k.malzeme} top tel var. Tel düşmanı ateş altında bekletir, geçen her düşman biraz bozar.` }), tel]),
      el('section', {}, [el('h3', { metin: 'İkmal' }), el('p', { class: 'km-not', metin: `Paran ${sayiBicim(oyun.kunye.para)} ₺. Her sabah az miktarda ücretsiz ikmal gelir.` }), al('mermi', '6 havan mermisi, 900 ₺', `Elinde ${k.mermi} var`), al('malzeme', '4 top jiletli tel, 500 ₺', `Elinde ${k.malzeme} var`), al('bidon', '2 bidon mazot, 350 ₺', `Elinde ${k.bidon} var`)]));
  }
}

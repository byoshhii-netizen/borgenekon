/* ============================================================
   Radio.js — ORDU TELSİZİ

   Üç adım: kim, ne yapsın, nereye.
     KİM    Haritada askere bas ya da çevresine kutu çiz; soldaki
            listeden tek tek, manga manga ya da hazır takımla da
            seçilir. Seçim kendiliğinden bozulmaz.
     NE     Sağdaki emir. Yer istemeyen emir hemen gider.
     NEREYE Yer isteyen emirde haritaya basılır; basılı tutup
            sürüklemek bakılacak yönü verir.

   Kestirmeler: askeri tutup sürüklemek onu oraya gönderir (seçili
   ise bütün seçimi), sağ tık seçilenleri gösterilen yere yollar.
   Shift ya da "Durak ekle" ile sıralı duraklar verilir.
   Oyun arkada akmaya devam eder.
   ============================================================ */

import * as THREE from 'three';
import { $, el, katmanGoster, kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { MOBIL } from '../core/Donanim.js';
import { KOL_TIP, KOL_ARA, KOL_HIZ } from '../modes/AracEmir.js';
import { FUZELER, FUZE_SIRASI } from '../entities/FuzeModel.js';
import { DUZENLER, MANGALAR, EN_COK_MANGA, mangaBul, mangaNolari, duzenYerleri, emirBul } from '../entities/Ordu.js';

/* yer: haritadan nokta ister */
const EMIRLER = [
  { k: 'yanima', ad: 'Yanıma çağır', not: 'Nerede olursa olsun yanına gelir', renk: '#b8d9a0' },
  { k: 'takip', ad: 'Beni takip et', not: 'Seçili dizilişle peşinden gelir', renk: '#b8d9a0' },
  { k: 'git', ad: 'Şuraya yerleştir', not: 'Birlikte yürür, orada mevzilenir', yer: true, renk: '#8fc27a' },
  { k: 'tek', ad: 'Tek tek yerleştir', not: 'Her askerin yerini ayrı göster', yer: true, renk: '#8fc27a' },
  { k: 'savun', ad: 'Burayı savun', not: 'Siperlere dağılır, yeri bırakmaz', yer: true, renk: '#7ab3d9' },
  { k: 'taarruz', ad: 'Taarruz', not: 'Çarpışarak ilerler', yer: true, renk: '#e0745a' },
  { k: 'ates', ad: 'Şuraya ateş aç', not: '25 saniye baskı ateşi', yer: true, renk: '#e0b45a' },
  { k: 'bin', ad: 'Araca bin', not: 'Seçili araca, yoksa en yakın boş araca', renk: '#d3b98a' },
  { k: 'dur', ad: 'Araç dursun', not: 'Seçili araçlar olduğu yerde bekler', renk: '#a0a69a' },
  { k: 'cekil', ad: 'Geri çekil', not: 'Koşarak ikinci hatta döner', renk: '#c9b48a' },
  { k: 'serbest', ad: 'Serbest bırak', not: 'Kendi görevine döner', renk: '#a0a69a' }
];
const DIGER = [{ k: 'ateskes', ad: 'Ateş kes' }, { k: 'serbestates', ad: 'Ateş serbest' }, { k: 'selam', ad: 'Selam dur' }, { k: 'siginak', ad: 'Sığınağa gir' }];
const DESTEK = [{ k: 'fuze', ad: 'Füze', yer: true, renk: '#ff8b5a' }, { k: 'heli', ad: 'Helikopter', yer: true, renk: '#ff8b5a' }, { k: 'ucak', ad: 'F-16', yer: true, renk: '#ff8b5a' }, { k: 'al', ad: 'Gel bizi al', renk: '#9fd0f5' }, { k: 'htakip', ad: 'Heli: beni takip et', renk: '#9fd0f5' }, { k: 'hin', ad: 'Heli: şuraya in', yer: true, renk: '#9fd0f5' }, { k: 'hdon', ad: 'Heli: üsse dön', renk: '#9fd0f5' }];
/** Yer istemeyen devlet emirleri: general, sığınaklar (bkz. modes/Siginma.js, ui/Makam.js). */
const DEVLET = [{ k: 'halkgir', ad: 'Halk sığınağa', f: (c) => c.siginma.halkGir(), var: (c) => ['yok', 'cik'].includes(c.siginma.halk), ok: 'Görevliler halkı sığınağa topluyor.' }, { k: 'gelgen', ad: 'General yanıma gelsin', f: (c) => c.generalCagri.cagir(), var: (c) => !!c.generalCagri && !c.generalCagri.aktif, ok: 'General yola çıkıyor.' }, { k: 'gendon', ad: 'General dönsün', f: (c) => (c.generalCagri.don(), null), var: (c) => c.generalCagri?.aktif, ok: 'General yerine dönüyor.' }, { k: 'halkcik', ad: 'Halk çıkabilir', f: (c) => c.siginma.halkCik(), var: (c) => c.siginma.halk === 'iceride', ok: 'Sığınağın kapısı açılıyor.' }, { k: 'askergir', ad: 'Ordu sığınağa', f: (c) => c.siginma.askerGir(), var: (c) => c.siginma.asker === 'yok', ok: 'Bütün birlik ana sığınağa çekiliyor.' }, { k: 'askercik', ad: 'Ordu göreve', f: (c) => c.siginma.askerCik(), var: (c) => c.siginma.asker !== 'yok', ok: 'Askerler hatta dönüyor.' }];
const HELISOZ = new Set(['al', 'htakip', 'hin', 'hdon']);
const EMIR = Object.fromEntries([...EMIRLER, ...DIGER, ...DESTEK].map((e) => [e.k, e])), DESTEKMI = (k) => k === 'fuze' || k === 'heli' || k === 'ucak' || HELISOZ.has(k);
/** Araçların da anladığı emirler. */
const ARACLIK = new Set(['yanima', 'takip', 'git', 'cekil', 'serbest', 'bin', 'dur']);
const ARALIK = [['Sıkı', 2.2], ['Normal', 3.2], ['Açık', 5.4]], TAKIM_SINIRI = 6;
const d2 = (s) => el('div', { class: s }), buyuk = (t) => t.replace(/^./, (h) => h.toLocaleUpperCase('tr-TR')), kucuk = (t) => t.toLocaleLowerCase('tr-TR');
/** Rütbesiz ad: terfi edince değişmez, takımlar bununla tutulur. */
const kimlik = (a) => a.ad.replace(/^(?:(?:\S+\.\s+)+|ER\s+)/, ''), ISIM = new Map(), isim = (a) => { const k = kimlik(a); let v = ISIM.get(k); if (!v) ISIM.set(k, v = kucuk(k).split(' ').map(buyuk).join(' ')); return v; };

/** Düzenin küçük şeması. */
export function duzenSimgesi(k, n = 7, b = 34) {
  const Y = duzenYerleri(k, n, 1), X = Y.map((y) => y[0]), Z = Y.map((y) => y[1]), ox = (Math.min(...X) + Math.max(...X)) / 2, oz = (Math.min(...Z) + Math.max(...Z)) / 2, u = Math.max(Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z), 1), s = (b - 9) / u, N = 'http://www.w3.org/2000/svg', g = document.createElementNS(N, 'svg');
  g.setAttribute('viewBox', `0 0 ${b} ${b}`); g.setAttribute('aria-hidden', 'true'); for (const [x, z] of Y) { const c = document.createElementNS(N, 'circle'); c.setAttribute('cx', b / 2 + (x - ox) * s); c.setAttribute('cy', b / 2 - (z - oz) * s); c.setAttribute('r', 2.5); g.append(c); } return g;
}

export class TelsizMenusu {
  constructor() {
    this.arac = new Set(); this.panel = $('#telsiz-panel'); this.acik = false; this.olaylar = {}; this.emir = null; this.kosar = false; this.ayri = true; this.gor = { x: 0, z: 10, o: 4 }; this.duraklar = []; this.kayit = []; this.durakli = false; this.kaydir = false; this.takim = -1; this.ayrinti = false;
    $('#telsiz-kisayol').addEventListener('click', () => this.olaylar.ac?.()); this._tus = (e) => this._tusIsle(e); this._hareket = (e) => this._surukle(e); this._birak = (e) => this._birakti(e);
  }

  /** @param {import('../entities/Ordu.js').Ordu} ordu */
  ac(ordu) {
    if (this.acik) return; this.panel.classList.toggle('yer-sec', !!this.tekSefer); this.ordu = ordu; this.c = ordu.c; this.acik = true; this.emir = null; this.duraklar = []; this._kur(); katmanGoster(this.panel, true); const o = this.c.oyuncu.konum; if (!this._acildi || Math.hypot(this.gor.x - o.x, this.gor.z - o.z) > 260) { this.gor.x = kistir(o.x, -60, 60); this.gor.z = o.z - 14; } this._acildi = true;
    window.addEventListener('keydown', this._tus, true); window.addEventListener('mousemove', this._hareket); window.addEventListener('mouseup', this._birak); this._yazSay = 0; ses.telsiz(true);
  }
  /** Tab halkasından: yalnız harita açılır, yer seçilince kapanır. */
  yerSec(ordu, L, k) { if (this.acik || !L.length) return false; this._eskiSec = [...ordu.kisiler]; this._kos = this.kosar; ordu.kisiler.clear(); for (const a of L) ordu.kisiler.add(a); this.tekSefer = true; this.ac(ordu); const o = this.c.oyuncu.konum; this.gor = { x: o.x, z: o.z - 10, o: 6 }; this._emirSec(EMIR[k]); return true; }
  kapat() {
    if (!this.acik) return; this.acik = false; if (this.tekSefer) { this.tekSefer = false; const S = this.ordu.kisiler; S.clear(); for (const a of this._eskiSec ?? []) S.add(a); } this.sur = null; katmanGoster(this.panel, false); window.removeEventListener('keydown', this._tus, true); window.removeEventListener('mousemove', this._hareket); window.removeEventListener('mouseup', this._birak); if (this.panel.contains(document.activeElement)) document.activeElement.blur?.(); ses.telsiz(false); this.olaylar.kapandi?.();
  }

  /* ---------------- seçim ---------------- */
  /** Seçili askerler; şehit düşen kendiliğinden çıkar. */
  get secililer() { const S = this.ordu.kisiler; for (const a of S) if (!a.canli || a.durumKodu === 'sehit' || !this.ordu.birlik?.askerler.includes(a)) S.delete(a); return [...S]; }
  get herkes() { return mangaNolari().flatMap((n) => this.ordu.uyeler(n)); }
  sec(L, kip = 'yerine') { const S = this.ordu.kisiler; if (kip === 'yerine') S.clear(); for (const a of L) kip === 'cikar' ? S.delete(a) : S.add(a); this._secildi(); }
  /** Seçili, şoförü olan araçlar. */
  get araclar() { const L = this.c?.aracEmir?.liste ?? []; for (const a of this.arac) if (!L.includes(a)) this.arac.delete(a); return [...this.arac]; }
  aracCevir(a) { this.arac.has(a) ? this.arac.delete(a) : this.arac.add(a); this._secildi(); }
  aracYerSec(ordu, L, k) { if (this.acik || !L.length) return false; this._eskiSec = [...ordu.kisiler]; ordu.kisiler.clear(); this.arac = new Set(L); this.tekSefer = true; this.ac(ordu); const a = L[0]; this.gor = { x: a.p.x, z: a.p.z - 10, o: 4 }; this._emirSec(EMIR[k]); return true; }
  _cevir(a) { const S = this.ordu.kisiler; S.has(a) ? S.delete(a) : S.add(a); this._secildi(); }
  /** Bütünü seçiliyse bırakır, değilse seçer. */
  _toplu(L) { if (!L.length) { ses.arayuz('hata'); return; } this.sec(L, L.every((a) => this.ordu.kisiler.has(a)) ? 'cikar' : 'ekle'); }
  _secildi() { if (this.emir === 'tek') this.emir = null; ses.arayuz('gez'); this._kisiYaz(true); this._aracListe(true); this._emirYaz(); this._altYaz(); }

  /* ---------------- kurulum ---------------- */
  _kur() {
    const D = this._dugme; this.kisaY = d2('ot-kisa'); this.takimY = d2('ot-takim'); this.kisiY = d2('ot-kisiler'); this.mangayaY = d2('ot-mangaya'); this.aracLY = d2('ot-kisiler ot-araclar'); this.kolY = d2('ot-secim ot-kol'); this.emirY = d2('ot-emirler'); this.digerY = d2('ot-diger'); this.ictY = d2('ot-secim ot-kol'); this.destekY = d2('ot-destek'); this.fuzeY = d2('ot-fuzeler'); this.duzenY = d2('ot-duzenler'); this.araY = d2('ot-secim'); this.kayitY = d2('ot-kayit'); this.durumY = d2('ot-durum'); this.altY = d2('ot-alt'); this.cagirY = d2('ot-cagir'); this.devletY = d2('ot-devlet'); this.aracY = d2('ot-arac');
    this.tuval = el('canvas'); this.tuval.addEventListener('mousedown', (e) => this._bas(e)); this.tuval.addEventListener('contextmenu', (e) => e.preventDefault()); this.tuval.addEventListener('mouseleave', () => { this.imlec = null; });
    this.tuval.addEventListener('wheel', (e) => { e.preventDefault(); const a = this._yer(e); this._yaklas(e.deltaY < 0 ? 1.17 : 0.855); const b = this._yer(e); this.gor.x += a.x - b.x; this.gor.z += a.z - b.z; this._sinirla(); }, { passive: false });
    const git = (x, z, o) => () => { this.gor = { x, z, o }; ses.arayuz('gez'); }, p = this.c.oyuncu.konum;
    this.panel.replaceChildren(
      el('header', { class: 'ot-ust' }, el('h2', { metin: 'Telsiz' }), this.durumY, D('Kapat', () => this.kapat(), 'ot-kapat')),
      el('section', { class: 'ot-sol' }, el('h3', { metin: 'Yanıma asker gönderin' }), this.cagirY, el('h3', { metin: 'Kim' }), this.kisaY, this.takimY, this.kisiY, this.mangayaY, this.aracLY),
      el('section', { class: 'ot-orta' }, this.tuval, el('nav', { class: 'ot-yerler' }, D('Buradayım', git(p.x, p.z, 4)), D('Cephe', git(0, 4, 2.6)), D('Kasaba', git(0, 215, 2)), D('Havalimanı', git(0, 390, 1.8)), D('Geçit', git(0, -230, 1.8)), D('Volkarya', git(0, -1210, 1.15))), this.aracY, this.kayitY, this.altY),
      el('section', { class: 'ot-sag' }, el('h3', { metin: 'General' }), this.devletY, el('h3', { metin: 'Ne yapsın' }), this.emirY, this.digerY, this.ictY, el('h3', { metin: 'Destek iste' }), this.destekY, this.fuzeY, el('h3', { metin: 'Diziliş' }), this.duzenY, this.araY, this.kolY));
    this._aracListe(true); this._ictimaYaz(); this._cagirYaz(); this._devletYaz(); this._kisaYaz(); this._aracYaz(); this._emirYaz(); this._destekYaz(); this._duzenYaz(); this._kisiYaz(true); this._altYaz(); this._kayitYaz();
  }
  /** Seçim gerekmez: en yakındaki boş askerler koşup gelir. */
  _cagirYaz() { const D = this._dugme; this.cagirY.replaceChildren(...[2, 4, 8].map((n) => D(`${n} asker`, () => this._yanima(n))), D('Hepsi', () => this._yanima(99))); }
  _yanima(n) {
    const o = this.c.oyuncu.konum, L = this.herkes.filter((a) => this.ordu.uygun(a) && !a._bs && !(a.orduG?.tur === 'takip')).sort((a, b) => !!a.hedefDusman - !!b.hedefDusman || a.konum.distanceToSquared(o) - b.konum.distanceToSquared(o)).slice(0, n); if (!L.length) { ses.arayuz('hata'); this.yaz('Şu an gelebilecek asker yok.'); return; }
    this.ordu.emir(L, 'takip', { kosar: true }); this.ordu.cevap(L, 'takip'); ses.arayuz('sec'); this._mandal(); this.yaz(L.length === 1 ? `${isim(L[0])} yanına geliyor.` : `${L.length} asker yanına geliyor, en yakını ${Math.round(L[0].konum.distanceTo(o))} metre uzakta.`); this._kisiYaz(true);
  }
  /** Generale emir. Tufan masadan verilir: hedefi orada seçilir, orada bir kez daha sorulur. */
  _devletYaz() {
    const c = this.c, D = (ad, not, f, s = '') => el('button', { type: 'button', class: s, onClick: f }, [el('b', { metin: ad }), ...(not ? [el('small', { metin: not })] : [])]), n = c.devlet.okunmamis, im = [c.generalCagri?.hal, c.siginma.halk, c.siginma.asker, c.nukleer.durum, n].join(); if (im === this._vim && this.devletY.children.length) return; this._vim = im;
    this.devletY.replaceChildren(...DEVLET.filter((e) => e.var(c)).map((e) => D(e.ad, '', () => { const h = e.f(c); if (h) { ses.arayuz('hata'); this.yaz(h); return; } ses.arayuz('sec'); this._mandal(); this.yaz(e.ok); this._devletYaz(); })), D('Nükleer emri', c.nukleer.durum, () => { this.kapat(); c.makam.ac('tufan'); }, 'tehlike'), D('Masam', n ? `${n} yeni mektup` : 'Mektuplar, füzeler, ülke', () => { this.kapat(); c.makam.ac(); }));
  }
  /** Şoförü olan araçlar ve kolonun gidişi. */
  _aracListe(zorla) {
    const E = this.c.aracEmir, L = E?.liste ?? [], S = this.arac; void this.araclar; const im = L.map((a) => a.ad + a.no + E.durum(a) + S.has(a) + a.koltuk.arka.length).join() + E?.tip + E?.ara + E?.hiz; if (!zorla && im === this._aim) return; this._aim = im; const D = this._dugme;
    this.aracLY.replaceChildren(...(L.length ? [el('h3', { metin: 'Araçlar' }), el('div', { class: 'ot-kisa' }, D('Hepsi', () => { if (L.every((a) => S.has(a))) S.clear(); else for (const a of L) S.add(a); this._secildi(); }), D('Bırak', () => { S.clear(); this._secildi(); })), ...L.map((a) => el('button', { type: 'button', class: 'ot-er' + (S.has(a) ? ' secili' : ''), stil: { '--mr': '#8fbcd9' }, onClick: () => this.aracCevir(a) }, [el('i'), el('b', { metin: `${a.ad} ${a.no}` }), el('small', { metin: `${isim(a.koltuk.surucu)}, ${E.durum(a)}${a.koltuk.arka.length ? `, ${a.koltuk.arka.length} asker` : ''}` })]))] : []));
    const s = (ad, B) => el('div', {}, [el('span', { metin: ad }), ...B.map(([t, a, f]) => el('button', { type: 'button', class: a ? 'aktif' : '', metin: t, onClick: () => { f(); ses.arayuz('gez'); this._aracListe(true); } }))]); this.kolY.replaceChildren(...(L.length ? [el('h3', { metin: 'Araç kolonu' }), s('Gidiş', KOL_TIP.map((q) => [q.ad, E.tip === q.k, () => { E.tip = q.k; }])), s('Ara', KOL_ARA.map(([t, v]) => [t, E.ara === v, () => { E.ara = v; }])), s('Hız', KOL_HIZ.map(([t, v]) => [t, E.hiz === v, () => { E.hiz = v; }]))] : []));
  }
  _dugme(ad, f, s = '', ek) { return el('button', { type: 'button', class: s, onClick: f }, ek ? [el('b', { metin: ad }), el('small', { metin: ek })] : ad); }
  _kisaYaz() {
    const O = this.ordu, D = this._dugme, o = this.c.oyuncu.konum;
    this.kisaY.replaceChildren(D('Hepsi', () => this.sec(this.herkes)), D('Yakındakiler', () => { const L = this.herkes.filter((a) => O.uygun(a) && a.konum.distanceTo(o) < 45); if (L.length) this.sec(L); else { ses.arayuz('hata'); this.yaz('45 metre içinde asker yok.'); } }), D('Boştakiler', () => this.sec(this.herkes.filter((a) => O.uygun(a) && !a.orduG && !a.hedefDusman))), D('Bırak', () => this.sec([])));
  }
  _aracYaz() { const D = this._dugme; this.aracY.replaceChildren(D('Seç', () => { this.kaydir = false; ses.arayuz('gez'); this._aracYaz(); }, this.kaydir ? '' : 'aktif'), D('Kaydır', () => { this.kaydir = true; ses.arayuz('gez'); this._aracYaz(); }, this.kaydir ? 'aktif' : ''), D('+', () => this._yaklas(1.35), 'kare'), D('−', () => this._yaklas(0.74), 'kare')); this.tuval.style.cursor = this.kaydir ? 'grab' : ''; }

  /* ---------------- sol: kişiler, takımlar ---------------- */
  _kisiYaz(zorla) {
    const O = this.ordu, S = O.kisiler, L = this.secililer, M = MANGALAR.map((m) => [m, O.uyeler(m.no)]), im = M.map(([, U]) => U.map((a) => a.ad + a.durumMetni + Math.round(a.can / a.enFazlaCan * 5) + (a.orduG?.tur ?? '') + !!a.hedefDusman).join()).join('|') + L.length; if (!zorla && im === this._im) return; this._im = im; const kay = this.kisiY.scrollTop;
    if (this.kisiY.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; const say = (m, U) => { const f = (n) => (ev) => { ev.stopPropagation(); if (!O.mangaBoyu(m.no, n)) { ses.arayuz('hata'); return; } ses.arayuz('gez'); this._kisiYaz(true); }, S = [0, 4, 6, 8, 10, 12, 16, 20], sin = el('button', { type: 'button', class: 'mg-sinir', title: 'En çok kaç asker olsun', metin: m.sinir ? `en çok ${m.sinir}` : 'sınırsız', onClick: () => { O.mangaSinir(m.no, S[(S.findIndex((x) => x >= m.sinir) + 1) % S.length] ?? 0); ses.arayuz('gez'); this._kisiYaz(true); } }), ad = el('input', { type: 'text', maxLength: 18, value: m.ad, 'aria-label': 'Manga adı' }); ad.addEventListener('change', () => { O.mangaAdla(m.no, ad.value); ad.blur(); this._kisiYaz(true); }); return el('div', { class: 'ot-manga-ayar', stil: { '--mr': m.renk } }, [ad, el('button', { type: 'button', metin: '−', title: 'Bir asker çıkar', onClick: f(-1) }), el('b', { metin: String(U.length) }), el('button', { type: 'button', metin: '+', title: 'Bir asker ekle', onClick: f(1) }), sin, MANGALAR.length > 1 ? el('button', { type: 'button', class: 'mg-sil', metin: 'Dağıt', title: 'Askerleri öbür mangalara geçer', onClick: () => { O.mangaSil(m.no); this.mgDuzen = 0; ses.arayuz('geri'); this._kisiYaz(true); } }) : null]); };
    this.kisiY.replaceChildren(...M.flatMap(([m, U]) => {
      const n = U.filter((a) => S.has(a)).length;
      return [el('button', { type: 'button', class: 'ot-manga' + (n === U.length ? ' secili' : n ? ' kismen' : ''), stil: { '--mr': m.renk }, onClick: () => this._toplu(U) }, [el('i'), el('b', { metin: m.ad }), el('span', { metin: n ? `${n}/${U.length}` : m.sinir ? `${U.length} / ${m.sinir}` : String(U.length) }), el('em', { class: 'mg-kalem' + (this.mgDuzen === m.no ? ' aktif' : ''), title: 'Adını ve sayısını değiştir', metin: 'Düzenle', onClick: (ev) => { ev.stopPropagation(); this.mgDuzen = this.mgDuzen === m.no ? 0 : m.no; ses.arayuz('gez'); this._kisiYaz(true); } })]), ...(this.mgDuzen === m.no ? [say(m, U)] : []),
        ...U.map((a) => el('button', { type: 'button', class: 'ot-er' + (S.has(a) ? ' secili' : '') + (O.uygun(a) ? '' : ' disi'), stil: { '--mr': m.renk }, onClick: () => this._cevir(a) }, [el('i'), el('b', { metin: isim(a) }), el('small', { class: a.hedefDusman ? 'temas' : '', metin: `${buyuk(kucuk(a.sinifAdi ?? a.tur.ad))}, ${this._halYaz(a)}` }), el('s', {}, el('u', { stil: { width: kistir(a.can / a.enFazlaCan, 0, 1) * 100 + '%' } }))]))];
    }), ...(MANGALAR.length < EN_COK_MANGA ? [el('button', { type: 'button', class: 'ot-manga-yeni', metin: 'Yeni manga kur', onClick: () => { const m = O.mangaEkle(); if (m) { this.mgDuzen = m.no; for (const a of this.secililer) { a.manga = m.no; delete m.bos; } ses.arayuz('sec'); this._kisiYaz(true); } } })] : [])); this.kisiY.scrollTop = kay; if (!this.kisiY.children.length) this.kisiY.append(el('p', { metin: 'Birlikte asker yok. Kışladan asker alabilirsin.' }));
    this._takimYaz();
    this.mangayaY.replaceChildren(...(L.length ? [el('span', { metin: 'Mangasını değiştir' }), ...MANGALAR.map((m) => el('button', { type: 'button', metin: m.ad.slice(0, 10), title: m.ad, stil: { '--mr': m.renk }, onClick: () => { for (const a of this.secililer) a.manga = m.no; ses.arayuz('sec'); this._kisiYaz(true); } }))] : []));
  }
  _halYaz(a) { if (!this.ordu.uygun(a)) return kucuk(a.durumMetni ?? ''); if (a.hedefDusman) return 'çatışmada'; const g = a.orduG; if (g) return { git: g.vardi ? 'yerinde' : 'ilerliyor', taarruz: g.vardi ? 'hedefi aldı' : 'taarruzda', ates: 'baskı ateşinde', savun: g.vardi ? 'mevzide' : 'mevziye gidiyor', takip: 'peşinde', cekil: g.vardi ? 'geri hatta' : 'çekiliyor' }[g.tur] ?? 'görevde'; return kucuk(a.durumMetni ?? 'hatta'); }
  /** Kendi kurduğun gruplar: kaydet, adını yaz, tek dokunuşla çağır. */
  _takimYaz() {
    if (this.takimY.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; const T = this.ordu.takimlar, D = this._dugme, L = this.secililer, uye = (t) => this.herkes.filter((a) => t.kisiler.includes(kimlik(a))), ayni = (t) => { const U = uye(t); return U.length === L.length && U.every((a) => this.ordu.kisiler.has(a)); }; if (this.takim >= T.length) this.takim = -1; const t = T[this.takim];
    this.takimY.replaceChildren(...T.map((q, i) => D(`${q.ad} (${uye(q).length})`, () => { this.takim = i; this.sec(uye(q)); }, L.length && ayni(q) ? 'aktif' : '')), ...(L.length && T.length < TAKIM_SINIRI && !T.some(ayni) ? [D('Takım yap', () => { T.push({ ad: `Takım ${T.length + 1}`, kisiler: L.map(kimlik) }); this.takim = T.length - 1; ses.arayuz('sec'); this._takimYaz(); const n = this.takimY.querySelector('input'); if (!MOBIL) { n?.focus(); n?.select(); } }, 'yeni')] : []));
    if (t && L.length) { const n = el('input', { type: 'text', maxLength: 16, value: t.ad, 'aria-label': 'Takım adı' }); n.addEventListener('change', () => { t.ad = n.value.trim() || t.ad; n.blur(); this._takimYaz(); }); this.takimY.append(el('div', { class: 'ot-takim-duzen' }, [n, ...(ayni(t) ? [] : [D('Bu seçimle değiştir', () => { t.kisiler = this.secililer.map(kimlik); ses.arayuz('sec'); this._takimYaz(); })]), D('Sil', () => { T.splice(this.takim, 1); this.takim = -1; ses.arayuz('geri'); this._takimYaz(); })])); }
  }

  /* ---------------- sağ: emirler, destek, diziliş ---------------- */
  _emirYaz() {
    const ab = this.araclar.length, bos = !this.secililer.length && !ab, D = (e, k) => el('button', { type: 'button', class: (this.emir === e.k ? 'aktif' : '') + (bos || (!this.secililer.length && !ARACLIK.has(e.k)) || (e.k === 'dur' && !ab) || (e.k === 'bin' && !this.secililer.length) ? ' sonuk' : ''), stil: { '--er': e.renk ?? '#a0a69a' }, onClick: () => this._emirSec(e) }, k ? [el('b', { metin: e.ad }), el('small', { metin: e.not })] : e.ad);
    this.emirY.replaceChildren(...EMIRLER.map((e) => D(e, true))); this.digerY.replaceChildren(...DIGER.map((e) => D(e, false)));
  }
  /** İçtima: seçili askerler, seçim yoksa bütün birlik. */
  _ictimaYaz() { const I = this.c.ictima, D = this._dugme; if (!I) return; const var_ = I.L?.length; this.ictY.replaceChildren(el('h3', { metin: `İçtima, bugünkü terfi ${Math.min(3, I.bugun)}/3` }), el('div', {}, ...I.S.map((s, i) => D(s.ad, () => { const L = this.secililer, h = I.topla(i, L.length ? L : null); if (h) { ses.arayuz('hata'); this.yaz(h); return; } ses.arayuz('sec'); this._mandal(); this.yaz(`${L.length ? `${L.length} asker` : 'Bütün birlik'} ${kucuk(s.ad)} sahasında içtimaya toplanıyor.`); this._ictimaYaz(); }, var_ && I.no === i ? 'aktif' : '')), ...(var_ ? [D('Dağıl', () => { I.bitir(); ses.arayuz('sec'); this.yaz('İçtima dağıldı.'); this._ictimaYaz(); })] : []))); }
  _emirSec(e) {
    if (!DESTEKMI(e.k) && !this.secililer.length && !(this.araclar.length && ARACLIK.has(e.k) && e.k !== 'bin')) { ses.arayuz('hata'); this.uyar = 1.6; this._altYaz(); return; }
    if (this.emir === e.k) { this._vazgec(); return; } this.duraklar = []; if (HELISOZ.has(e.k) && !e.yer) { this.emir = null; const h = this.olaylar.destek?.(e.k); if (h) { ses.arayuz('hata'); this.yaz(h); return; } ses.arayuz('sec'); this._mandal(); this.yaz({ al: 'Helikopter yola çıktı. Yanındaki düzlüğe inecek.', htakip: 'Helikopter tepende seni izleyecek.', hdon: 'Helikopter üsse dönüyor.' }[e.k]); this._emirYaz(); this._destekYaz(); this._altYaz(); return; } if (!e.yer) { this.emir = null; this._gonder(e.k, null); return; }
    this.emir = e.k; this.kaydir = false; if (e.k === 'tek') { this.sira = this.secililer.filter((a) => this.ordu.uygun(a)); if (!this.sira.length) { this.emir = null; ses.arayuz('hata'); this.yaz('Seçilenler şu an emir alamıyor.'); } } ses.arayuz('sec'); this._aracYaz(); this._emirYaz(); this._destekYaz(); this._altYaz();
  }
  _vazgec() { if (this.tekSefer) { ses.arayuz('geri'); this.kapat(); return; } this.emir = null; this.duraklar = []; this.sur = null; ses.arayuz('geri'); this._emirYaz(); this._destekYaz(); this._altYaz(); }
  /** Telsizden atılabilecek her şey: üsteki rampalar ve sahada kurulu füze araçları. */
  _fuzeler() {
    const F = this.c.fuzeler, Y = this.c.fuzeAraclari; return [...Y.kurulular.filter((a) => a.T.fuze.k !== 'gokboru').map((a) => ({ k: 'a' + a.fz.id, ad: Y.ad(a), R: Y.R(a), var: true, hazir: !a.fz.is && a.fz.kalan > 0, hal: !a.fz.is && a.fz.kalan > 0 ? 'hazır' : 'doluyor', at: (n) => Y.engel(a, n.x, n.z) ?? Y.ates(a, n.x, n.z) })), ...FUZE_SIRASI.filter((k) => FUZELER[k].ucus !== 'hava').map((k) => { const r = F.rampa[k]; return { k, ad: FUZELER[k].ad, R: FUZELER[k].R, var: !!r.teknisyen, hazir: r.teknisyen && r.durum === 'hazir', hal: !r.teknisyen ? 'teknisyen yok' : r.durum === 'hazir' ? 'hazır' : r.durum === 'dolum' ? 'doluyor' : 'meşgul', at: (n) => F.istek(k, n.x, n.z) }; })];
  }
  get _fz() { return this._fuzeler().find((q) => q.k === this.fuze); }
  _destekYaz() {
    const L = this._fuzeler(), hz = (k) => L.find((q) => q.k === k)?.hazir; if (!this.fuze || !hz(this.fuze)) this.fuze = L.find((q) => q.hazir)?.k ?? null;
    const hal = (k) => (k === 'fuze' ? (this.fuze ? 'hazır' : 'hazır rampa yok') : this.olaylar.destekDurum?.(k) ?? ''), im = this.emir + L.map((q) => q.k + q.hal) + this.fuze + hal('heli') + hal('ucak') + hal('al') + hal('hdon'); if (im === this._dim && this.destekY.children.length) return; this._dim = im;
    this.destekY.replaceChildren(...DESTEK.map((e) => { const h = hal(e.k); return el('button', { type: 'button', class: (this.emir === e.k ? 'aktif' : '') + (h === 'hazır' ? '' : ' sonuk'), onClick: () => this._emirSec(e) }, [el('b', { metin: e.ad }), el('small', { metin: h })]); }));
    this.fuzeY.replaceChildren(...(this.emir !== 'fuze' ? [] : L.map((q) => el('button', { type: 'button', class: this.fuze === q.k ? 'aktif' : '', disabled: !q.var, onClick: () => { this.fuze = q.k; ses.arayuz('gez'); this._destekYaz(); this._altYaz(); } }, [el('b', { metin: q.ad }), el('small', { metin: q.hal })]))));
  }
  _destekIste(k, n) {
    let e = null; if (k === 'fuze') { if (!this.fuze) e = 'Hazır füze yok. Bir füze aracı kur ya da rampaya teknisyen görevlendir.'; else e = this._fz.at(n); } else e = this.olaylar.destek?.(k, new THREE.Vector3(n.x, this.c.dunya.yukseklik(n.x, n.z), n.z)) ?? null;
    if (e) { ses.arayuz('hata'); this.yaz(e); return; } ses.arayuz('sec'); this._mandal(); this.yaz(k === 'hin' ? `Helikopter ${this._kare(n)} karesine inecek.` : `${k === 'fuze' ? this._fz?.ad ?? 'Füze' : EMIR[k].ad} isteği ${this._kare(n)} karesine iletildi.`); this.emir = null; this._emirYaz(); this._destekYaz(); this._altYaz();
  }
  _duzenYaz() {
    const O = this.ordu; this.duzenY.replaceChildren(...DUZENLER.map((d) => el('button', { type: 'button', title: d.not, class: O.duzen === d.k ? 'aktif' : '', onClick: () => { O.duzen = d.k; ses.arayuz('gez'); this._duzenYaz(); } }, [duzenSimgesi(d.k), el('span', { metin: d.ad })])));
    const s = (ad, L) => el('div', {}, [el('span', { metin: ad }), ...L.map(([t, a, f]) => el('button', { type: 'button', class: a ? 'aktif' : '', metin: t, onClick: () => { f(); ses.arayuz('gez'); this._duzenYaz(); } }))]);
    this.araY.replaceChildren(s('Aralık', ARALIK.map(([t, v]) => [t, O.aralik === v, () => { O.aralik = v; }])), s('Tempo', [['Yürüyüş', !this.kosar, () => { this.kosar = false; }], ['Koşar adım', this.kosar, () => { this.kosar = true; }]]), s('Mangalar', [['Ayrı dizilsin', this.ayri, () => { this.ayri = true; }], ['Tek parça', !this.ayri, () => { this.ayri = false; }]]));
  }

  /* ---------------- haritanın altı: şimdi ne yapılacak ---------------- */
  _altYaz() {
    const D = this._dugme, e = EMIR[this.emir], L = this.secililer, ad = L.length > 3 ? `${L.length} asker` : L.map(isim).join(', '); let m, B = []; const AR = this.araclar, an = AR.length > 2 ? `${AR.length} araç` : AR.map((a) => `${a.ad} ${a.no}`).join(', ');
    if (!e) m = L.length || AR.length ? `Seçili: ${[ad, an].filter(Boolean).join(' ve ')}` : 'Askere ya da araca bas, çevresine kutu çiz';
    else if (e.k === 'tek') m = `${isim(this.sira[0])} nereye? (${this.sira.length} kişi kaldı)`; else if (e.k === 'fuze') m = this.fuze ? `${this._fz?.ad ?? 'Füze'} nereye düşsün?` : 'Hazır füze yok: füze aracı kur ya da rampaya teknisyen ver'; else if (DESTEKMI(e.k)) m = `${e.ad} nereyi vursun?`; else m = this.duraklar.length ? `${this.duraklar.length} durak eklendi, sıradakini göster` : `${[ad, an].filter(Boolean).join(' ve ')}: ${e.k === 'ates' ? 'nereye ateş etsin?' : 'nereye? Sürükleyerek yön de verebilirsin'}`;
    if (e) { if (['git', 'savun', 'taarruz'].includes(e.k)) { B.push(D('Durak ekle', () => { this.durakli = !this.durakli; ses.arayuz('gez'); this._altYaz(); }, this.durakli ? 'aktif' : '')); if (this.duraklar.length) B.push(D('Gönder', () => { const s = this.duraklar.pop(); this._gonder(this.emir, s.nokta, s.yon); })); } B.push(D('Vazgeç', () => this._vazgec())); }
    else if (L.length) B = [D('Haritada göster', () => { let x = 0, z = 0; for (const a of L) { x += a.konum.x; z += a.konum.z; } this.gor.x = x / L.length; this.gor.z = z / L.length; this.gor.o = Math.max(this.gor.o, 3.2); this._sinirla(); ses.arayuz('gez'); })];
    this.altY.className = 'ot-alt' + (this.uyar > 0 ? ' uyari' : ''); this.altY.replaceChildren(el('p', { metin: this.uyar > 0 ? 'Önce asker seç' : m }), ...B);
  }
  _kayitYaz() { this.kayitY.replaceChildren(...this.kayit.slice(0, 3).map((k) => el('p', {}, [el('time', { metin: k.s }), ' ' + k.t]))); }
  yaz(t) { this.kayit.unshift({ s: this.c?.dunya.zaman?.saatMetni ?? '', t }); this.kayit.length = Math.min(8, this.kayit.length); if (this.acik) this._kayitYaz(); }

  /* ---------------- tuşlar ve fare ---------------- */
  _tusIsle(e) {
    const k = e.code; if (e.target?.tagName === 'INPUT') { e.stopPropagation(); if (k === 'Enter' || k === 'Escape') { e.preventDefault(); e.target.blur(); } return; }
    if (k === 'Escape' || k === 'Digit6' || k === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); if (k === 'Escape' && (this.emir || this.sur)) { this._vazgec(); return; } this.kapat(); return; }
    const d = /^Digit([0-9])$/.exec(k); if (d) { const n = +d[1]; if (n === 0) this.sec([]); else if (n === 9) this._toplu(this.herkes); else if (n !== 6 && MANGALAR[n - 1]) this._toplu(this.ordu.uyeler(MANGALAR[n - 1].no)); e.preventDefault(); }
    if (k === 'KeyQ' || k === 'KeyE') { const i = DUZENLER.findIndex((x) => x.k === this.ordu.duzen); this.ordu.duzen = DUZENLER[(i + (k === 'KeyE' ? 1 : DUZENLER.length - 1)) % DUZENLER.length].k; ses.arayuz('gez'); this._duzenYaz(); }
    const u = 60 / this.gor.o, y = { KeyW: [0, -u], KeyS: [0, u], KeyA: [-u, 0], KeyD: [u, 0], ArrowUp: [0, -u], ArrowDown: [0, u], ArrowLeft: [-u, 0], ArrowRight: [u, 0] }[k]; if (y) { this.gor.x += y[0]; this.gor.z += y[1]; this._sinirla(); e.preventDefault(); } e.stopPropagation();
  }
  get _css() { const r = this.tuval.getBoundingClientRect(); return r.width / (this.tuval.clientWidth || r.width || 1); }
  _yer(e) { const r = this.tuval.getBoundingClientRect(), o = this.gor.o * this._css; return { x: this.gor.x + (e.clientX - r.left - r.width / 2) / o, z: this.gor.z + (e.clientY - r.top - r.height / 2) / o }; }
  _yaklas(c) { this.gor.o = kistir(this.gor.o * c, 0.22, 14); }
  _sinirla() { this.gor.x = kistir(this.gor.x, -1530, 290); this.gor.z = kistir(this.gor.z, -1530, 540); }
  /** İmlecin altındaki asker. */
  _asker(p) { let en = null, u = (MOBIL ? 26 : 16) / this.gor.o; for (const a of this.herkes) { if (!a.sahadaMi) continue; const d = Math.hypot(a.konum.x - p.x, a.konum.z - p.z); if (d < u) { u = d; en = a; } } return en; }
  /** İmlecin altındaki araç. */
  _aracAl(p) { let en = null, u = (MOBIL ? 28 : 18) / this.gor.o; for (const a of this.c.aracEmir?.liste ?? []) { const d = Math.max(0, Math.hypot(a.p.x - p.x, a.p.z - p.z) - 2); if (d < u) { u = d; en = a; } } return en; }
  _bas(e) {
    e.preventDefault(); document.activeElement?.blur?.(); const p = this._yer(e); if (e.button !== 0 || this.kaydir) { this.sur = { tip: 'kay', x: e.clientX, y: e.clientY, yol: 0, sag: e.button === 2, p }; return; }
    if (this.emir) { this.sur = { tip: 'nokta', p, son: p }; return; } const a = this._asker(p), ar = a ? null : this._aracAl(p); this.sur = a ? { tip: 'asker', a, p, son: p } : ar ? { tip: 'arac', a: ar, p, son: p } : { tip: 'kutu', p, son: p };
  }
  _surukle(e) {
    this.imlec = e.target === this.tuval ? this._yer(e) : null; const s = this.sur; if (!s) return;
    if (s.tip === 'kay') { const dx = e.clientX - s.x, dy = e.clientY - s.y; s.yol += Math.abs(dx) + Math.abs(dy); const o = this.gor.o * this._css; this.gor.x -= dx / o; this.gor.z -= dy / o; s.x = e.clientX; s.y = e.clientY; this._sinirla(); return; }
    s.son = this._yer(e); if (Math.hypot(s.son.x - s.p.x, s.son.z - s.p.z) * this.gor.o > (MOBIL ? 16 : 7)) s.oynadi = true;
  }
  /** Emri kimin alacağı: tutulan asker seçiliyse bütün seçim. */
  _alanlar(s) { return s?.tip === 'asker' && !this.ordu.kisiler.has(s.a) ? [s.a] : this.emir === 'tek' ? this.sira.slice(0, 1) : this.secililer; }
  _yon(s, L) { const dx = s.son.x - s.p.x, dz = s.son.z - s.p.z; if (s.tip !== 'nokta' || Math.hypot(dx, dz) * this.gor.o < 14) { const h = s.tip === 'asker' ? s.son : s.p; if (!L.length) return 0; let x = 0, z = 0; for (const a of L) { x += a.konum.x; z += a.konum.z; } const b = this.duraklar.at(-1)?.nokta; x = b ? b.x : x / L.length; z = b ? b.z : z / L.length; return Math.atan2(-(h.x - x), -(h.z - z)); } return Math.atan2(-dx, -dz); }
  _birakti(e) {
    const s = this.sur; this.sur = null; if (!s) return; const O = this.ordu, S = O.kisiler;
    if (s.tip === 'kay') { if (s.sag && s.yol < 5 && !MOBIL) { if (this.emir) this._vazgec(); else if (this.secililer.length || this.araclar.length) this._gonder('git', new THREE.Vector3(s.p.x, 0, s.p.z), this._yon({ tip: 'sag', p: s.p, son: s.p }, this.secililer)); } return; }
    if (s.tip === 'kutu') { if (!s.oynadi) return; const x0 = Math.min(s.p.x, s.son.x), x1 = Math.max(s.p.x, s.son.x), z0 = Math.min(s.p.z, s.son.z), z1 = Math.max(s.p.z, s.son.z), L = this.herkes.filter((a) => a.sahadaMi && a.konum.x > x0 && a.konum.x < x1 && a.konum.z > z0 && a.konum.z < z1); const AL = (this.c.aracEmir?.liste ?? []).filter((a) => a.p.x > x0 && a.p.x < x1 && a.p.z > z0 && a.p.z < z1); if (!e.shiftKey) this.arac.clear(); for (const a of AL) this.arac.add(a); if (L.length || !e.shiftKey || AL.length) this.sec(L, e.shiftKey ? 'ekle' : 'yerine'); return; }
    if (s.tip === 'arac') { if (!s.oynadi) { this.aracCevir(s.a); return; } const L = this.arac.has(s.a) ? this.araclar : [s.a]; this._aracGonder('git', L, new THREE.Vector3(s.son.x, 0, s.son.z), null); return; }
    if (s.tip === 'asker') { if (!s.oynadi) { this._cevir(s.a); return; } const L = this._alanlar(s); this._gonder('git', new THREE.Vector3(s.son.x, 0, s.son.z), this._yon(s, L), L); return; }
    if (DESTEKMI(this.emir)) { this._destekIste(this.emir, s.p); return; } const n = new THREE.Vector3(s.p.x, 0, s.p.z), L = this._alanlar(s), yon = this._yon(s, L);
    if (this.emir === 'tek') { const a = this.sira.shift(); O.emir([a], 'git', { nokta: n, yon, kosar: this.kosar }); ses.arayuz('sec'); if (!this.sira.length) { this.emir = null; O.cevap([a], 'git'); this._mandal(); this.yaz('Herkes yerini aldı.'); this._emirYaz(); } this._altYaz(); this._yazSay = 0; return; }
    if ((e.shiftKey || this.durakli) && this.emir !== 'ates') { this.duraklar.push({ nokta: n, yon }); ses.arayuz('gez'); this._altYaz(); return; } this._gonder(this.emir, n, yon);
  }

  /* ---------------- emrin gidişi ---------------- */
  _mandal() { ses.telsiz(true); setTimeout(() => ses.telsiz(false), 500); }
  _kare(n) { return this.c.harita._izgaraReferansi(n.x, n.z); }
  /** Bütün mangalar tam seçiliyse yan yana dizilir; karışık seçim tek gruptur. */
  _ayriMi(L) { return this.ayri && mangaNolari().every((n) => { const U = this.ordu.uyeler(n).filter((a) => this.ordu.uygun(a)), k = U.filter((a) => L.includes(a)).length; return !k || k === U.length; }); }
  _aracGonder(k, L, n, yon, kuyruk = []) {
    const E = this.c.aracEmir, m = E.emir(L, k, n, yon, kuyruk); if (!m) return 0; ses.arayuz('sec'); this._mandal(); const ad = m > 2 ? `${m} araç` : L.map((a) => `${a.ad} ${a.no}`).join(', '); this.yaz(`${ad}: ${kucuk(EMIR[k].ad)}${n ? `, ${this._kare(n)} karesi` : ''}${m > 1 && ['git', 'takip', 'yanima'].includes(k) ? `, ${kucuk(KOL_TIP.find((q) => q.k === E.tip).ad)}` : ''}.`); this._aracListe(true); return m;
  }
  /** Seçili askerler seçili araçlara, araç seçilmemişse en yakın boş araca biner. */
  _bindir(M) {
    const F = this.c.filo, A = this.araclar.length ? this.araclar : F.liste.filter((a) => !a.volk && a.canli && !a.yok && !a.ters && !a.senaryo); let kal = M.filter((s) => !s.arac && !F.binecek.some((q) => q.s === s)), n = 0; const D = new Map(); for (const s of kal) { const a = A.filter((q) => F.bos(q) > 0 && s.konum.distanceTo(q.p) < 160).sort((x, y) => s.konum.distanceToSquared(x.p) - s.konum.distanceToSquared(y.p))[0]; if (!a) continue; const i = D.get(a) ?? 0; D.set(a, i + 1); F._cagir(s, a, i, 'arka', true); const q = F.binecek.at(-1); if (q) q.t = -Math.max(0, s.konum.distanceTo(a.p) - 30) / 3.4; s.orduHiz = 1.5; n++; }
    if (!n) { ses.arayuz('hata'); this.yaz('Yakında boş yeri olan araç yok.'); return; } ses.arayuz('sec'); this._mandal(); this.yaz(`${n} asker ${D.size > 1 ? `${D.size} araca` : [...D.keys()][0].ad + ' aracına'} biniyor.`);
  }
  _gonder(k, n, yon, kim = null) {
    if (!kim && this.araclar.length && ARACLIK.has(k) && k !== 'bin') { const T = [...this.duraklar, ...(n ? [{ nokta: n, yon }] : [])], i = T.shift(); this._aracGonder(k, this.araclar, i?.nokta ?? null, i?.yon ?? null, T); if (!this.secililer.length || k === 'dur') { this.duraklar = []; this.durakli = false; this.emir = null; this._emirYaz(); this._destekYaz(); this._altYaz(); this._yazSay = 0; if (this.tekSefer) setTimeout(() => this.kapat(), 420); return; } }
    if (k === 'bin') { this.emir = null; this._bindir(this.secililer.filter((a) => this.ordu.uygun(a))); this._emirYaz(); this._altYaz(); return; } if (k === 'dur') return;
    const O = this.ordu, L = kim ?? this.secililer, M = L.filter((a) => O.uygun(a)); if (!M.length) { ses.arayuz('hata'); this.yaz('Seçilenler şu an emir alamıyor.'); return; } let kuyruk = [], ilk = n, y = yon; if (this.duraklar.length && n) { const T = [...this.duraklar, { nokta: n, yon }]; ilk = T[0].nokta; y = T[0].yon; kuyruk = T.slice(1); } this.duraklar = []; this.durakli = false; this.emir = null;
    let tesis = null; if (k === 'yanima') this.olaylar.cagir?.(M); else { tesis = k === 'taarruz' && n && !kuyruk.length ? this.c.dunya.ulke?.tesisler.find((t) => t.can > 0 && t.can < 1e8 && Math.hypot(t.konum.x - n.x, t.konum.z - n.z) < t.r + 4) : null; O.topluEmir(M, k, { nokta: ilk, yon: y, kuyruk, kosar: this.kosar, ayri: this._ayriMi(M), tesis }); O.cevap(M, k); }
    ses.arayuz('sec'); this._mandal(); const ad = M.length === this.herkes.length ? 'Bütün birlik' : M.length > 3 ? `${M.length} asker` : M.map(isim).join(', '); this.yaz(`${ad}: ${kucuk(EMIR[k].ad)}${n ? `, ${this._kare(n)} karesi` : ''}${tesis ? `, hedef ${kucuk(tesis.ad)}` : ''}.`); this._emirYaz(); this._destekYaz(); this._altYaz(); this._yazSay = 0; if (this.tekSefer) setTimeout(() => this.kapat(), 420);
  }

  guncelle(dt) {
    if (!this.acik) return; if (this.uyar > 0 && (this.uyar -= dt) <= 0) this._altYaz();
    if ((this._yazSay -= dt) <= 0) { this._yazSay = 0.5; this._kisiYaz(); this._aracListe(); this._destekYaz(); this._devletYaz(); const d = this.c.dalgalar.aktifDusmanlar.some((x) => x.canli && !x.garnizon), M = this.ordu.mevcut(mangaNolari()); this.durumY.textContent = `${this.c.dunya.zaman?.saatMetni ?? ''}   ${M.length} asker emirde   ${d ? 'Sınırda temas var' : 'Hat sakin'}`; if (this.emir === 'tek') { const n = this.sira.length; this.sira = this.sira.filter((a) => this.ordu.uygun(a)); if (!this.sira.length) this.emir = null; if (this.sira.length !== n) { this._emirYaz(); this._altYaz(); } } }
    if ((this._cs = (this._cs ?? 0) - dt) > 0) return; this._cs = 1 / 30; this._ciz();
  }

  /* ---------------- harita ---------------- */
  _ciz() {
    const T = this.tuval, k = Math.min(devicePixelRatio || 1, 2), W = Math.round(T.clientWidth * k), H = Math.round(T.clientHeight * k); if (!W) return; if (T.width !== W || T.height !== H) { T.width = W; T.height = H; } const g = T.getContext('2d'), o = this.gor.o * k, h = this.c.harita, O = this.ordu, S = O.kisiler, s0 = this.sur;
    h.tabloCiz(g, W, H, { x: this.gor.x, z: this.gor.z, olcek: o, dpr: k, dusman: this.c.dalgalar.aktifDusmanlar, sade: true }); g.save(); g.translate(W / 2 - this.gor.x * o, H / 2 - this.gor.z * o); g.lineCap = g.lineJoin = 'round';
    /* yürüyen emirler: yalnız seçiliyi ilgilendiren parlak */
    for (const G of O.harekatlar) { const r = emirBul(G.tur)?.renk ?? '#fff'; g.globalAlpha = G.uyeler.some((a) => S.has(a)) ? 1 : 0.4; if (G.tur === 'ates') { this._halka(g, G.alan, o, k, 8.5, r); g.strokeStyle = r; g.globalAlpha *= 0.4; g.lineWidth = 1.4 * k; for (const a of G.uyeler) { g.beginPath(); g.moveTo(a.konum.x * o, a.konum.z * o); g.lineTo(G.alan.x * o, G.alan.z * o); g.stroke(); } continue; } if (G.tur === 'takip') continue; const P = [G.cipa, ...(G.vardi ? [] : G.yol.slice(G.i)), ...G.kuyruk.map((q) => q.nokta)]; if (P.length > 1) this._yolCiz(g, P, o, k, r); if (!G.vardi) this._ok(g, P.at(-1), G.kuyruk.at(-1)?.yon ?? G.sonYaw ?? G.yaw, o, k, r); } g.globalAlpha = 1;
    /* şoförü olan araçlar: seçilenin çevresinde çerçeve, önünde yolu */
    { const uz = this.imlec && !this.emir && !s0 ? this._aracAl(this.imlec) : null; for (const a of this.c.aracEmir?.liste ?? []) { const x = a.p.x * o, y = a.p.z * o, sc = this.arac.has(a), r = Math.max(13 * k, a.T.d * 0.62 * o); if (!sc && a !== uz) continue; g.save(); g.translate(x, y); g.rotate(-a.yaw); for (const [w, c] of [[5.4 * k, 'rgba(6,9,7,.75)'], [2.6 * k, sc ? '#fff' : '#8fbcd9']]) { g.lineWidth = w; g.strokeStyle = c; g.strokeRect(-r * 0.62, -r, r * 1.24, r * 2); } g.restore(); if (a === uz || this.arac.size <= 6) this._etiket(g, `${a.ad} ${a.no}`, x, y + r + 14 * k, k); } if (s0?.tip === 'arac' && s0.oynadi) { this._yolCiz(g, [s0.a.p, s0.son], o, k, '#8fbcd9'); this._halka(g, s0.son, o, k, 4, '#8fbcd9'); } }
    /* askerler: manga renginde halka, seçili olan dolu ve beyaz kuşaklı */
    const K = s0?.tip === 'kutu' && s0.oynadi ? [Math.min(s0.p.x, s0.son.x), Math.max(s0.p.x, s0.son.x), Math.min(s0.p.z, s0.son.z), Math.max(s0.p.z, s0.son.z)] : null, uz = this.imlec && !this.emir && !s0 ? this._asker(this.imlec) : null, az = S.size <= 8 && !K;
    for (const m of MANGALAR) for (const a of O.uyeler(m.no)) {
      if (!a.sahadaMi) continue; const x = a.konum.x * o, y = a.konum.z * o, sc = S.has(a) || (K && a.konum.x > K[0] && a.konum.x < K[1] && a.konum.z > K[2] && a.konum.z < K[3]); g.beginPath(); g.arc(x, y, (sc ? 14 : 12) * k, 0, 7); if (sc) { g.globalAlpha = 0.35; g.fillStyle = m.renk; g.fill(); g.globalAlpha = 1; g.lineWidth = 5.4 * k; g.strokeStyle = 'rgba(6,9,7,.75)'; g.stroke(); g.lineWidth = 2.8 * k; g.strokeStyle = '#fff'; g.stroke(); } else { g.globalAlpha = a === uz ? 1 : 0.55; g.lineWidth = 2.2 * k; g.strokeStyle = m.renk; g.stroke(); g.globalAlpha = 1; }
      if ((a === uz || (sc && az)) && o <= 4.4 * k) this._etiket(g, isim(a), x, y + 27 * k, k);
    }
    if (K) { g.fillStyle = 'rgba(255,255,255,.10)'; g.strokeStyle = '#fff'; g.lineWidth = 1.6 * k; g.beginPath(); g.rect(K[0] * o, K[2] * o, (K[1] - K[0]) * o, (K[3] - K[2]) * o); g.fill(); g.stroke(); }
    /* gidilecek yerin önizlemesi */
    const tut = s0?.tip === 'asker' && s0.oynadi, e = tut ? EMIR.git : EMIR[this.emir], s = tut ? { ...s0, p: s0.son, tip: 'asker' } : s0?.tip === 'nokta' ? s0 : e && this.imlec ? { tip: 'nokta', p: this.imlec, son: this.imlec, uc: true } : null;
    if (e && (this.duraklar.length || s)) {
      const P = [...this.duraklar.map((q) => q.nokta), ...(s ? [s.p] : [])], L = this._alanlar(tut ? s0 : s).filter((a) => O.uygun(a)); if (this.duraklar.length) this._yolCiz(g, P, o, k, '#fff'); for (const q of this.duraklar) this._ok(g, q.nokta, q.yon, o, k, '#fff');
      if (s) { g.globalAlpha = s.uc ? 0.7 : 1; if (this.emir === 'fuze') this._halka(g, s.p, o, k, this._fz?.R ?? 10, e.renk); else if (DESTEKMI(this.emir)) this._halka(g, s.p, o, k, 13, e.renk); else if (this.emir === 'ates') this._halka(g, s.p, o, k, 8.5, e.renk); else {
        const y = this._yon(tut ? s0 : s, L), C = Math.cos(y), N = Math.sin(y); if (tut) this._yolCiz(g, [s0.a.konum, s.p], o, k, 'rgba(255,255,255,.7)');
        for (const [G, c] of L.length ? O.dagilim(L, y, this._ayriMi(L)) : []) { g.fillStyle = L.length > 1 ? mangaBul(G[0].manga ?? 1).renk : '#fff'; for (const [a, b] of duzenYerleri(O.duzen, G.length, O.aralik)) { const x = s.p.x + C * (a + c.yan) - N * (b + c.ileri), z = s.p.z - N * (a + c.yan) - C * (b + c.ileri); g.beginPath(); g.arc(x * o, z * o, Math.max(4 * k, 0.45 * o), 0, 7); g.fill(); } }
        this._ok(g, s.p, y, o, k, e.renk); if (this.emir === 'tek' && this.sira[0]) this._etiket(g, isim(this.sira[0]), s.p.x * o, s.p.z * o + 22 * k, k);
      } g.globalAlpha = 1; }
    } g.restore();
  }
  _etiket(g, t, x, y, k) { g.font = `600 ${13 * k}px "Saira Condensed","Bahnschrift","Arial Narrow",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4 * k; g.strokeStyle = 'rgba(6,9,7,.85)'; g.strokeText(t, x, y); g.fillStyle = '#fff'; g.fillText(t, x, y); }
  _halka(g, p, o, k, r, c) { g.strokeStyle = c; g.lineWidth = 2.4 * k; g.setLineDash([7 * k, 5 * k]); g.beginPath(); g.arc(p.x * o, p.z * o, r * o, 0, 7); g.stroke(); g.setLineDash([]); g.beginPath(); for (const [x, y] of [[1, 0], [0, 1]]) { g.moveTo(p.x * o - x * 8 * k, p.z * o - y * 8 * k); g.lineTo(p.x * o + x * 8 * k, p.z * o + y * 8 * k); } g.stroke(); }
  _yolCiz(g, P, o, k, c) { for (const [w, r] of [[5 * k, 'rgba(6,9,7,.6)'], [2.3 * k, c]]) { g.lineWidth = w; g.strokeStyle = r; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p.x * o, p.z * o) : g.moveTo(p.x * o, p.z * o))); g.stroke(); } }
  _ok(g, p, y, o, k, c) { g.save(); g.translate(p.x * o, p.z * o); g.rotate(-y); for (const [w, r] of [[6 * k, 'rgba(6,9,7,.7)'], [2.8 * k, c]]) { g.lineWidth = w; g.strokeStyle = r; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -30 * k); g.moveTo(-7 * k, -22 * k); g.lineTo(0, -30 * k); g.lineTo(7 * k, -22 * k); g.stroke(); } g.restore(); }
}

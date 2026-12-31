/* ============================================================
   BORGENEKON — CEPHANELİK
   Solda raf (silahın gerçek fotoğrafıyla), ortada silahın kendisi
   (fareyle döner), sağda künyesi ve elindekiyle karşılaştırması.
   ============================================================ */

import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { $, el, katmanGoster, sayiBicim, paraYaz, bpYaz } from '../core/Utils.js';
import { SILAHLAR, TAKVIYELER, TAKVIYE_YUVALARI, ESYALAR, uyumluTakviyeler, silahiHesapla } from '../weapons/WeaponRegistry.js';
import { vitrin } from './Vitrin.js';
import { marketEkrani } from '../market/MarketEkrani.js';
import { market } from '../market/Market.js';
import { BICAKLAR, BICAK_SIRASI, NADIRLIK, bicakBp } from '../weapons/BicakTurleri.js';
import { OlcutCubuklari, SINIF_ADI, silahKunyesi, etkiListesi, PARCA_KARESI } from './SilahOlcut.js';

const RAFLAR = [
  { anahtar: 'silah', ad: 'Silahlar' }, { anahtar: 'bicak', ad: 'Bıçaklar' }, { anahtar: 'patlayici', ad: 'Patlayıcılar' }, { anahtar: 'takviye', ad: 'Silah parçaları' }, { anahtar: 'cephane', ad: 'Cephane' },
  { anahtar: 'erzak', ad: 'Sağlık ve erzak' }, { anahtar: 'tecizhat', ad: 'Koruma' }
];
/* Raftaki sıra: sınıf sınıf */
const SATILIK = ['m416', 'mpt76', 'akm', 'scarH', 'g3a7', 'sar109t', 'aug', 'mp5', 'vektor', 'pompali', 'm249', 'pkm', 'knt76', 'm24', 'barrett', 'rpg7', 'sapan', 'glock19', 'magnum', 'revolver'];
/* Eşyanın vitrindeki üç boyutlu karşılığı */
const MODEL = {
  cephane_tufek: 'fisek:standart', cephane_tabanca: 'fisek:tabanca', cephane_762: 'fisek:agirMermi', cephane_pdw: 'fisek:sessizMermi', cephane_50: 'fisek:zirhDelici', cephane_fisek: 'fisek:sacma', cephane_tam: 'kutu:cephane', roket_rpg7: 'roket:rpg7', roket_sapan: 'roket:sapan',
  cay_bardagi: 'cay', kahve_fincani: 'kahve', sihhiye_paketi: 'sargi', sigara_paket: 'sigara', saglik_paketi: 'kutu:saglik', zirh_hafif: 'kutu:zirh', zirh_agir: 'kutu:zirhAgir', rad_giysi: 'kutu:giysi', rad_maske: 'kutu:maske', rad_filtre: 'kutu:filtre'
};
const ERZAK = ['cay_bardagi', 'kahve_fincani', 'sihhiye_paketi', 'sigara_paket', 'saglik_paketi'];
const KUCUK_FOTO = { en: 300, boy: 130 };
/* elle atılanlar: tanesi kaç para, bir alışta kaç tane */
const PATLAYICI = [['elbombasi', 110, 4], ['molotof', 150, 3], ['dinamit', 260, 3], ['c4', 520, 2], ['mayin', 480, 2], ['mayinp', 190, 3]];

export class Market {
  constructor() {
    this.kok = $('#market');
    this.liste = $('#market-liste');
    this.aktifSekme = 'silah';
    this.acik = false;
    this.tecizhat = null;
    this.oyuncu = null;
    this.olaylar = {};
    this.secili = {};                    // raf -> seçili satır
    this.parcaSilahi = null;
    this.cubuk = new OlcutCubuklari();
    this._raflariKur();
    /* kasalar ayrı ekranda açılır (market/MarketEkrani.js); kapanınca cephanelik kaldığı raftan sürer */
    this.kasa = marketEkrani();
    $('#market-kapat')?.addEventListener('click', () => this.kapat());
    window.addEventListener('keydown', (e) => this._tus(e));
  }

  _raflariKur() {
    $('#market-sekmeler').replaceChildren(...RAFLAR.map((r) => el('button', { class: 'ck-raf', type: 'button', 'data-raf': r.anahtar, metin: r.ad, onClick: () => { ses.arayuz('gez'); this._rafAc(r.anahtar); } })));
  }
  _tus(e) {
    if (!this.acik || this.kasa.acik) return; const i = this._satirlar?.findIndex((s) => s.id === this.secili[this.aktifSekme]) ?? -1;
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); const y = this._satirlar[(i + (e.code === 'ArrowDown' ? 1 : -1) + this._satirlar.length) % this._satirlar.length]; if (y) { ses.arayuz('gez'); this._sec(y.id); y.d.scrollIntoView({ block: 'nearest' }); } }
    else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { e.preventDefault(); const k = RAFLAR.findIndex((r) => r.anahtar === this.aktifSekme); ses.arayuz('gez'); this._rafAc(RAFLAR[(k + (e.code === 'ArrowRight' ? 1 : -1) + RAFLAR.length) % RAFLAR.length].anahtar); }
    else if (e.code === 'Enter') { e.preventDefault(); $('#market-al')?.click(); }
  }

  /* ------------------------------------------------------------ */
  ac(tecizhat, oyuncu) {
    this.tecizhat = tecizhat;
    this.oyuncu = oyuncu;
    this.acik = true;
    this.vit = vitrin();
    this.vit.ac({ kay: [0.045, 0.06], oran: 0.44, izgara: 0, renk: 0x46504a, sallan: 0.22, alan: $('#market-alan') });
    katmanGoster(this.kok, true);
    this._rafAc(this.aktifSekme);
    ses.arayuz('sec');
  }

  kapat() {
    if (!this.acik) return; if (this.kasa.acik) { this.kasa.kapat(); return; }
    this.acik = false;
    this.vit?.kapat();
    katmanGoster(this.kok, false);
    ses.arayuz('geri');
    this.olaylar.kapandi?.();
  }

  ciz() { if (this.acik) this._rafAc(this.aktifSekme); }

  _rafAc(raf) {
    this.aktifSekme = raf; for (const d of $('#market-sekmeler').children) d.classList.toggle('aktif', d.dataset.raf === raf);
    $('#market-para').textContent = paraYaz(oyun.kunye.para); $('#market-bp').replaceChildren(bpYaz(oyun.kunye.bp ?? 0)); this._satirlar = []; this.liste.replaceChildren(); $('#market-silahlar').replaceChildren();
    ({ silah: () => this._silahRafi(), bicak: () => this._bicakRafi(), patlayici: () => this._patlayiciRafi(), takviye: () => this._parcaRafi(), cephane: () => this._esyaRafi((k, e) => e.tur === 'sarf' && !ERZAK.includes(k)), erzak: () => this._esyaRafi((k) => ERZAK.includes(k)), tecizhat: () => this._esyaRafi((k, e) => e.tur !== 'sarf') })[raf]();
    if (!this._satirlar.some((s) => s.id === this.secili[raf])) this.secili[raf] = this._satirlar[0]?.id; if (this.secili[raf]) this._sec(this.secili[raf]);
  }

  _satir(id, { ad, alt, durum, foto, ac }) {
    const img = el('img', { alt: '' }), d = el('button', { class: 'ck-satir', type: 'button', onClick: () => { ses.arayuz('gez'); this._sec(id); }, onDblclick: () => $('#market-al')?.click() }, img, el('span', { class: 'cs-ad', metin: ad }), el('span', { class: 'cs-alt' }, alt), durum ? el('span', { class: 'cs-durum', metin: durum }) : null);
    this.liste.append(d); this.vit.resimIste(img, ...foto); this._satirlar.push({ id, d, ac });
  }
  _sec(id) { this.secili[this.aktifSekme] = id; for (const s of this._satirlar) { s.d.classList.toggle('secili', s.id === id); if (s.id === id) s.ac(); } }

  /** Sağ taraf. dugme: {metin, is, kapali} */
  _kunye({ ust, ad, aciklama, kunye = [], olcut = null, etki = null, not = '', alt = 'İkmal karşılıksızdır', dugme }) {
    const k = $('#market-kunye'); k.replaceChildren(el('span', { class: 'kn-ust', metin: ust }), el('h3', { metin: ad }), el('p', { metin: aciklama }));
    if (etki) k.append(etki); if (olcut) { k.append(this.cubuk.kok); this.cubuk.yaz(...olcut); }
    if (kunye.length) k.append(el('dl', { class: 'kn-kunye' }, ...kunye.map(([a, b]) => el('div', {}, el('dt', { metin: a }), el('dd', { metin: b })))));
    if (not) k.append(el('p', { class: 'kn-not', metin: not }));
    k.append(el('div', { class: 'kn-alt' }, el('button', { class: 'dugme birincil', id: 'market-al', type: 'button', disabled: !!dugme.kapali, onClick: () => { if (dugme.is() === false) { ses.arayuz('hata'); return; } if (this.kasa.acik) return; ses.arayuz('satin'); this.olaylar.satinAlindi?.(ad); if (dugme.sonuc !== null) this._alindi(dugme.sonuc ?? 'Alındı'); this._rafAc(this.aktifSekme); } }, dugme.metin), el('span', {}, alt)));
  }
  _alindi(m) { if (!m) return; const n = $('#market-bildirim'); n.textContent = m; n.classList.remove('goster'); void n.offsetWidth; n.classList.add('goster'); }

  /* ---------------- bıçaklar ve kasa ---------------- */
  _bicakKusan(k) { oyun.kunye.bicak = k; oyun.kaydet(); const T = this.tecizhat; if (!T) return; if (!T.takviyeleriUygula('bicak', []) && !T.nerede('bicak')) T.ver('bicak'); this.olaylar.envanterDegisti?.(); }
  _kasaAc() { this.vit.kapat(); this.kasa.bolum = 'kasalar'; this.kasa.ac({ kusan: (k) => this._bicakKusan(k), kapandi: () => { if (!this.acik) return; this.vit.ac({ kay: [0.045, 0.06], oran: 0.44, izgara: 0, renk: 0x46504a, sallan: 0.22, alan: $('#market-alan') }); this.secili.bicak = oyun.kunye.bicak ?? 'sungu'; this._rafAc('bicak'); } }); return true; }
  _bicakRafi() {
    this.liste.append(el('div', { class: 'ck-baslik', metin: 'Kasa' })); this._satir('kasa', { ad: 'Bıçak kasaları', alt: `${market.v.kasalar.filter((q) => q.acik).length} çeşit, BorParası ile`, durum: '', foto: ['kutu:kasa:Borgenekon:#d9a73a', [], { ...KUCUK_FOTO, aci: -0.4, egim: 0.2 }], ac: () => this._kasaGoster() }); let n = -1;
    for (const k of BICAK_SIRASI.filter((q) => !BICAKLAR[q].kasalik || oyun.bicakSahip(q)).sort((a, b) => BICAKLAR[a].nadir - BICAKLAR[b].nadir)) { const b = BICAKLAR[k], sahip = oyun.bicakSahip(k); if (b.nadir !== n) { n = b.nadir; const h = el('div', { class: 'ck-baslik', metin: NADIRLIK[n].ad }); h.style.color = NADIRLIK[n].renk; this.liste.append(h); } this._satir(k, { ad: b.ad, alt: sahip ? 'Senin' : bpYaz(bicakBp(b)), durum: (oyun.kunye.bicak ?? 'sungu') === k ? 'Belinde' : '', foto: ['bicak:' + k, [], KUCUK_FOTO], ac: () => this._bicakGoster(k) }); }
  }
  _kasaGoster() { this.vit.odakla(null); this.vit.koy('kutu:kasa:Borgenekon:#d9a73a'); const L = market.v.kasalar.filter((q) => q.acik); this._kunye({ ust: 'Kasa', ad: 'Bıçak kasaları', aciklama: 'Her kasanın bıçakları ve şansları ayrıdır. Hepsi BorParası ile açılır.', kunye: L.map((q) => [q.ad, `${q.bp} BorParası`]), alt: 'BorParası baskın püskürtünce ve görev bitince gelir', dugme: { metin: 'Kasalara bak', kapali: !L.length, sonuc: null, is: () => this._kasaAc() } }); }
  _bicakGoster(k) {
    const b = BICAKLAR[k], s = SILAHLAR.bicak, sahip = oyun.bicakSahip(k), bel = (oyun.kunye.bicak ?? 'sungu') === k, bp = bicakBp(b), para = (oyun.kunye.bp ?? 0) >= bp; this.vit.odakla(null); this.vit.koy('bicak:' + k); const hz = b.savurma ?? s.savurmaSuresi;
    this._kunye({ ust: NADIRLIK[b.nadir].ad, ad: b.ad, aciklama: b.aciklama, kunye: [['Hasar', String(b.hasar ?? s.hasar)], ['Savurma', `${hz.toFixed(2).replace('.', ',')} sn`], ['Uzanma', `${(b.menzil ?? s.menzil).toFixed(2).replace('.', ',')} m`]], not: 'Elindeyken X ile çevirirsin.', alt: sahip ? 'Sende' : 'Doğrudan alım yalnız BorParası ile olur. Kasadan da çıkabilir.',
      dugme: { metin: bel ? 'Belinde' : sahip ? 'Kuşan' : para ? ['Satın al', bpYaz(bp)] : ['BorParan yetmiyor', bpYaz(bp)], kapali: bel || !sahip && !para, sonuc: `${b.ad} kuşanıldı`, is: () => { if (!sahip) { if (!oyun.bpHarca(bp)) return false; oyun.bicakAl(k); } this._bicakKusan(k); return true; } } });
  }
  _patlayiciRafi() {
    for (const [k, f, n] of PATLAYICI) { const s = SILAHLAR[k], top = f * n, elde = () => { const y = this.tecizhat?.nerede(k); if (!y) return 0; const q = y.no ? this.tecizhat.yuvalar.get(y.no) : this.tecizhat.canta[y.i]; return (q.sarjordaki ?? 0) + (q.yedek ?? 0); };
      this._satir(k, { ad: s.ad, alt: `${n} tanesi ${paraYaz(top)}`, durum: elde() ? `${elde()} tane` : '', foto: [k, [], { ...KUCUK_FOTO, aci: -0.5, egim: 0.1 }], ac: () => { const para = oyun.kunye.para >= top; this.vit.odakla(null); this.vit.koy(k); this._kunye({ ust: 'Patlayıcı', ad: s.ad, aciklama: s.aciklama, kunye: [['Çantanda', `${elde()} tane`]], alt: `Paran ${paraYaz(oyun.kunye.para)}`, dugme: { metin: para ? `${n} tane al, ${paraYaz(top)}` : 'Paran yetmiyor', kapali: !para, sonuc: `${n} ${s.ad.toLocaleLowerCase('tr-TR')} alındı`, is: () => { if (!oyun.paraHarca(top)) return false; this.tecizhat?.ver(k, { adet: n }); this.olaylar.envanterDegisti?.(); return true; } } }); } }); }
  }

  /* ---------------- raflar ---------------- */
  _silahRafi() {
    let sinif = null;
    /* aynı sınıf bir arada dursun */
    const S = SATILIK.filter((a) => SILAHLAR[a]), sira = [...new Set(S.map((a) => SILAHLAR[a].sinif))];
    for (const a of S.sort((x, y) => sira.indexOf(SILAHLAR[x].sinif) - sira.indexOf(SILAHLAR[y].sinif))) {
      const s = SILAHLAR[a]; if (!s) continue; if (s.sinif !== sinif) { sinif = s.sinif; this.liste.append(el('div', { class: 'ck-baslik', metin: SINIF_ADI[sinif] ?? sinif })); }
      const elde = !!this.tecizhat?.nerede(a)?.no, sahip = oyun.silahSahip(a), takili = oyun.takiliAl(a);
      this._satir(a, { ad: s.ad, alt: s.ucretli && !sahip ? paraYaz(s.fiyat) : silahKunyesi(a)[0][1], durum: elde ? 'Elinde' : this.tecizhat?.nerede(a) ? 'Çantanda' : sahip ? 'Sende' : '', foto: [a, takili, KUCUK_FOTO], ac: () => this._silahGoster(a) });
    }
  }
  _silahGoster(a) {
    const s = SILAHLAR[a], takili = oyun.takiliAl(a), eldeki = [this.tecizhat?.yuvalar.get(s.yuva)].find((q) => q && !q.alet), elde = !!this.tecizhat?.nerede(a)?.no, sahip = oyun.silahSahip(a), ucret = s.ucretli && !sahip ? s.fiyat : 0, yeter = oyun.kunye.para >= ucret, kl = !sahip && this.olaylar.kilit?.(a); this.vit.odakla(null); this.vit.koy(a, takili);
    const kiyas = eldeki && !elde && SILAHLAR[eldeki.anahtar]?.tur === 'atesli' ? silahiHesapla(eldeki.anahtar, oyun.takiliAl(eldeki.anahtar)) : null;
    this._kunye({ ust: SINIF_ADI[s.sinif] ?? s.sinif, ad: s.ad, aciklama: s.aciklama ?? '', olcut: [silahiHesapla(a, takili), kiyas], kunye: silahKunyesi(a, takili), not: kiyas ? `Renkli farklar elindeki ${SILAHLAR[eldeki.anahtar].ad} ile karşılaştırmadır.` : elde ? `Parçalarını değiştirmek için oyunda Y'ye bas.` : '',
      alt: ucret ? `Paran ${paraYaz(oyun.kunye.para)}` : 'İkmal karşılıksızdır',
      dugme: { metin: kl ? kl : elde ? 'Elinde' : sahip ? 'Kuşan' : ucret ? (yeter ? `Satın al, ${paraYaz(ucret)}` : 'Paran yetmiyor') : 'Al ve kuşan', kapali: elde || !yeter || !!kl, sonuc: `${s.ad} kuşanıldı`, is: () => { if (ucret && !oyun.paraHarca(ucret)) return false; oyun.silahAl(a); this.tecizhat?.ver(a, { kusan: true }); } } });
  }

  _parcaRafi() {
    const S = oyun.kunye.sahipSilahlar.filter((a) => uyumluTakviyeler(a).length); if (!S.includes(this.parcaSilahi)) this.parcaSilahi = S.includes(this.tecizhat?.aktif?.anahtar) ? this.tecizhat.aktif.anahtar : S[0];
    const a = this.parcaSilahi; if (!a) { this.liste.append(el('div', { class: 'ck-baslik', metin: 'Parça takılabilecek silahın yok' })); return; }
    $('#market-silahlar').replaceChildren(...S.map((x) => el('button', { type: 'button', class: x === a ? 'aktif' : '', metin: SILAHLAR[x].ad, onClick: () => { ses.arayuz('gez'); this.parcaSilahi = x; this._rafAc('takviye'); } })));
    this.vit.koy(a, oyun.takiliAl(a)); const N = this.vit.yuk.noktalar ?? {};
    for (const y of TAKVIYE_YUVALARI) {
      const P = uyumluTakviyeler(a).filter((t) => t.yuva === y.anahtar); if (!P.length) continue; this.liste.append(el('div', { class: 'ck-baslik', metin: { optik: 'Optik', namlu: 'Namlu ucu', altray: 'Alt ray', sarjor: 'Şarjör', dipcik: 'Dipçik', mermi: 'Fişek' }[y.anahtar] }));
      for (const t of P) {
        const sahip = oyun.takviyeSahip(a, t.anahtar), takili = oyun.takiliAl(a).includes(t.anahtar);
        this._satir(a + '/' + t.anahtar, { ad: t.ad, alt: SILAHLAR[a].ad + ' için', durum: takili ? 'Takılı' : sahip ? 'Sende' : '', foto: t.yuva === 'mermi' ? ['fisek:' + t.anahtar, [], { ...KUCUK_FOTO, egim: 0.16 }] : [a, [t.anahtar], { ...KUCUK_FOTO, odak: N[t.yuva], yakin: PARCA_KARESI[t.yuva], aci: -0.34, egim: 0.1 }], ac: () => this._parcaGoster(a, t) });
      }
    }
  }
  _parcaGoster(a, t) {
    const simdi = oyun.takiliAl(a), sahip = oyun.takviyeSahip(a, t.anahtar), takili = simdi.includes(t.anahtar), yeni = [...simdi.filter((x) => TAKVIYELER[x]?.yuva !== t.yuva), t.anahtar];
    if (t.yuva === 'mermi') { this.vit.odakla(null); this.vit.koy('fisek:' + t.anahtar); } else { this.vit.koy(a, yeni); this.vit.odakla(this.vit.yuk.noktalar?.[t.yuva], 0.6); }
    this._kunye({ ust: SILAHLAR[a].ad + ' için', ad: t.ad, aciklama: t.aciklama, etki: etkiListesi(t), olcut: [silahiHesapla(a, yeni), silahiHesapla(a, simdi)],
      dugme: { metin: takili ? 'Takılı' : sahip ? 'Tak' : 'Al ve tak', kapali: takili, sonuc: `${t.ad} takıldı`, is: () => { oyun.takviyeAl(a, t.anahtar); oyun.takiliAyarla(a, yeni); this.tecizhat?.takviyeleriUygula(a, yeni); } } });
  }

  _esyaRafi(sec) {
    for (const [k, e] of Object.entries(ESYALAR)) {
      if (!sec(k, e)) continue; const Kr = this.olaylar.koruyucu, m = MODEL[k] ?? 'kutu:cephane';
      const ucret = ERZAK.includes(k) || e.ucretli ? Math.round(e.fiyat * (this.olaylar.fiyatK?.() ?? 1) / 5) * 5 : 0, stok = this.olaylar.stok?.(k) ?? null, ac = () => {
        const para = oyun.kunye.para >= ucret, silahYok = e.silah && !this.tecizhat?.nerede(e.silah), yok = stok !== null && stok <= 0; this.vit.odakla(null); this.vit.koy(m);
        this._kunye({ ust: e.tur !== 'sarf' ? 'Koruma' : ERZAK.includes(k) ? 'Sağlık ve erzak' : 'Cephane', ad: e.ad, aciklama: e.aciklama, kunye: [...(stok !== null ? [['Rafta', stok > 0 ? `${stok} paket` : 'Kalmadı']] : []), ...this._esyaKunyesi(e)], not: yok ? 'Fabrika birazdan yenisini yapar. Masadan (J) büyütürsen daha hızlı dolar.' : '', alt: ucret ? `Paran ${paraYaz(oyun.kunye.para)}` : 'İkmal karşılıksızdır',
          dugme: { metin: yok ? 'Rafta kalmadı' : silahYok ? 'Önce silahını al' : Kr && e.etki.koruyucu ? Kr.marketDugme(e.etki.koruyucu) : ucret ? (para ? `Satın al, ${paraYaz(ucret)}` : 'Paran yetmiyor') : 'Al', kapali: yok || silahYok || !!ucret && !para, sonuc: Kr && e.etki.koruyucu && e.etki.koruyucu !== 'filtre' ? '' : `${e.ad} alındı`, is: () => { if (yok || ucret && !oyun.paraHarca(ucret)) return false; this.olaylar.stokDus?.(k); this._esyaUygula(e); return true; } } });
      };
      this._satir(k, { ad: e.ad, alt: ucret ? paraYaz(ucret) : e.tur !== 'sarf' ? 'Koruma' : ERZAK.includes(k) ? 'Erzak' : 'Cephane', durum: stok !== null ? (stok > 0 ? `${stok} kaldı` : 'Bitti') : '', foto: [m, [], { ...KUCUK_FOTO, aci: -0.4, egim: 0.18 }], ac });
    }
  }
  _esyaKunyesi(e) {
    const t = e.etki ?? {}, Y = this.tecizhat?.yuvalar, L = [], Kr = this.olaylar.koruyucu, hal = { yok: 'Sende yok', cantada: 'Çantanda', ustte: 'Üstünde' }; if (t.koruyucu && Kr) return t.koruyucu === 'giysi' ? [['Durumu', hal[Kr.giysi]], ['Tek başına', '%40 korur'], ['Maskeyle', '%94 korur']] : t.koruyucu === 'maske' ? [['Durumu', hal[Kr.maske]], ['Filtresi', `%${Math.ceil(Kr.filtre * 100)}`], ['Tek başına', '%65 korur'], ['Giysiyle', '%94 korur']] : [['Yanındaki yedek', `${Kr.yedek} filtre`], ['Takılı olan', Kr.maske === 'yok' ? 'Maske yok' : `%${Math.ceil(Kr.filtre * 100)}`]];
    if (t.cephane) for (const [a, n] of Object.entries(t.cephane)) { const s = [...(Y?.values() ?? [])].find((x) => x.anahtar === a); L.push([SILAHLAR[a]?.ad ?? a, s ? `${s.sarjordaki + s.yedek} fişeğin var, +${n}` : `+${n}`]); }
    if (t.can && this.oyuncu) L.push(['Canın', `${Math.round(this.oyuncu.can)} / ${this.oyuncu.enFazlaCan ?? 100}`]); if (t.zirh && this.oyuncu) L.push(['Üstündeki zırh', String(Math.round(this.oyuncu.zirh ?? 0))], ['Verdiği', `${t.zirh} puan`]); return L.slice(0, 6);
  }
  /* ---------------- etki uygulama ---------------- */
  _esyaUygula(esya) {
    const e = esya.etki ?? {};
    if (e.koruyucu) { this.olaylar.koruyucu?.market(e.koruyucu); return; }
    if (e.cephaneTam) this.tecizhat?.cephaneyiTamamla();
    if (e.cephane) {
      for (const [silah, miktar] of Object.entries(e.cephane)) {
        this.tecizhat?.cephaneEkle(silah, miktar);
      }
    }
    if (e.can && this.oyuncu) this.oyuncu.canVer(e.can);
    /* Üstündeki yelek daha sağlamsa yenisi çantaya girer. */
    if (e.zirh && this.oyuncu && (this.oyuncu.zirh ?? 0) >= e.zirh) { this.tecizhat?.ver(e.zirh >= 100 ? 'zirh_agir' : 'zirh_hafif'); this.olaylar.etkiUygulandi?.(esya); return; }
    if (e.zirh && this.oyuncu) this.oyuncu.zirhVer(e.zirh);
    if (e.hareketCarpan && this.oyuncu) {
      this.oyuncu.zirhHareketCarpani = 1 + e.hareketCarpan;
    }
    if (e.icecek) {
      this.tecizhat?.ver(e.icecek.tur, { adet: e.icecek.adet ?? 1 });
    }
    if (e.sargi) this.tecizhat?.ver('sargi', { adet: e.sargi });
    if (e.sigara) this.tecizhat?.ver('sigara', { adet: e.sigara });
    this.olaylar?.envanterDegisti?.();
    if (e.havaDestegi && this.oyuncu) {
      /* Hava desteği artık satılmaz; süre sayacıyla gelir.
         Eski kayıtlarda kalan ürün için sayaç doldurulur. */
      this.olaylar?.havaSayaciDoldur?.();
    }
    this.olaylar.etkiUygulandi?.(esya);
  }
}

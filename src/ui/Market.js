/* ============================================================
   BORGENEKON — CEPHANELİK
   Solda raf (silahın gerçek fotoğrafıyla), ortada silahın kendisi
   (fareyle döner), sağda künyesi ve elindekiyle karşılaştırması.
   ============================================================ */

import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { $, el, katmanGoster, sayiBicim } from '../core/Utils.js';
import { SILAHLAR, TAKVIYELER, TAKVIYE_YUVALARI, ESYALAR, uyumluTakviyeler, silahiHesapla } from '../weapons/WeaponRegistry.js';
import { vitrin } from './Vitrin.js';
import { OlcutCubuklari, SINIF_ADI, silahKunyesi, etkiListesi, PARCA_KARESI } from './SilahOlcut.js';

const RAFLAR = [
  { anahtar: 'silah', ad: 'Silahlar' }, { anahtar: 'takviye', ad: 'Silah parçaları' }, { anahtar: 'cephane', ad: 'Cephane' },
  { anahtar: 'erzak', ad: 'Sağlık ve erzak' }, { anahtar: 'tecizhat', ad: 'Koruma' }
];
/* Raftaki sıra: sınıf sınıf */
const SATILIK = ['m416', 'mpt76', 'akm', 'scarH', 'g3a7', 'sar109t', 'aug', 'mp5', 'vektor', 'pompali', 'm249', 'knt76', 'm24', 'barrett', 'glock19', 'magnum'];
/* Eşyanın vitrindeki üç boyutlu karşılığı */
const MODEL = {
  cephane_tufek: 'fisek:standart', cephane_tabanca: 'fisek:tabanca', cephane_762: 'fisek:agirMermi', cephane_pdw: 'fisek:sessizMermi', cephane_50: 'fisek:zirhDelici', cephane_fisek: 'fisek:sacma', cephane_tam: 'kutu:cephane',
  cay_bardagi: 'cay', kahve_fincani: 'kahve', sihhiye_paketi: 'sargi', sigara_paket: 'sigara', saglik_paketi: 'kutu:saglik', zirh_hafif: 'kutu:zirh', zirh_agir: 'kutu:zirhAgir'
};
const ERZAK = ['cay_bardagi', 'kahve_fincani', 'sihhiye_paketi', 'sigara_paket', 'saglik_paketi'];
const KUCUK_FOTO = { en: 300, boy: 130 };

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
    $('#market-kapat')?.addEventListener('click', () => this.kapat());
    window.addEventListener('keydown', (e) => this._tus(e));
  }

  _raflariKur() {
    $('#market-sekmeler').replaceChildren(...RAFLAR.map((r) => el('button', { class: 'ck-raf', type: 'button', 'data-raf': r.anahtar, metin: r.ad, onClick: () => { ses.arayuz('gez'); this._rafAc(r.anahtar); } })));
  }
  _tus(e) {
    if (!this.acik) return; const i = this._satirlar?.findIndex((s) => s.id === this.secili[this.aktifSekme]) ?? -1;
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
    if (!this.acik) return;
    this.acik = false;
    this.vit?.kapat();
    katmanGoster(this.kok, false);
    ses.arayuz('geri');
    this.olaylar.kapandi?.();
  }

  ciz() { if (this.acik) this._rafAc(this.aktifSekme); }

  _rafAc(raf) {
    this.aktifSekme = raf; for (const d of $('#market-sekmeler').children) d.classList.toggle('aktif', d.dataset.raf === raf);
    $('#market-para').textContent = sayiBicim(oyun.kunye.para) + ' ₺'; this._satirlar = []; this.liste.replaceChildren(); $('#market-silahlar').replaceChildren();
    ({ silah: () => this._silahRafi(), takviye: () => this._parcaRafi(), cephane: () => this._esyaRafi((k, e) => e.tur === 'sarf' && !ERZAK.includes(k)), erzak: () => this._esyaRafi((k) => ERZAK.includes(k)), tecizhat: () => this._esyaRafi((k, e) => e.tur !== 'sarf') })[raf]();
    if (!this._satirlar.some((s) => s.id === this.secili[raf])) this.secili[raf] = this._satirlar[0]?.id; if (this.secili[raf]) this._sec(this.secili[raf]);
  }

  _satir(id, { ad, alt, durum, foto, ac }) {
    const img = el('img', { alt: '' }), d = el('button', { class: 'ck-satir', type: 'button', onClick: () => { ses.arayuz('gez'); this._sec(id); }, onDblclick: () => $('#market-al')?.click() }, img, el('span', { class: 'cs-ad', metin: ad }), el('span', { class: 'cs-alt', metin: alt }), durum ? el('span', { class: 'cs-durum', metin: durum }) : null);
    this.liste.append(d); this.vit.resimIste(img, ...foto); this._satirlar.push({ id, d, ac });
  }
  _sec(id) { this.secili[this.aktifSekme] = id; for (const s of this._satirlar) { s.d.classList.toggle('secili', s.id === id); if (s.id === id) s.ac(); } }

  /** Sağ taraf. dugme: {metin, is, kapali} */
  _kunye({ ust, ad, aciklama, kunye = [], olcut = null, etki = null, not = '', dugme }) {
    const k = $('#market-kunye'); k.replaceChildren(el('span', { class: 'kn-ust', metin: ust }), el('h3', { metin: ad }), el('p', { metin: aciklama }));
    if (etki) k.append(etki); if (olcut) { k.append(this.cubuk.kok); this.cubuk.yaz(...olcut); }
    if (kunye.length) k.append(el('dl', { class: 'kn-kunye' }, ...kunye.map(([a, b]) => el('div', {}, el('dt', { metin: a }), el('dd', { metin: b })))));
    if (not) k.append(el('p', { class: 'kn-not', metin: not }));
    k.append(el('div', { class: 'kn-alt' }, el('button', { class: 'dugme birincil', id: 'market-al', type: 'button', metin: dugme.metin, disabled: !!dugme.kapali, onClick: () => { ses.arayuz('satin'); dugme.is(); this.olaylar.satinAlindi?.(ad); this._alindi(dugme.sonuc ?? 'Alındı'); this._rafAc(this.aktifSekme); } }), el('span', { metin: 'İkmal karşılıksızdır' })));
  }
  _alindi(m) { const n = $('#market-bildirim'); n.textContent = m; n.classList.remove('goster'); void n.offsetWidth; n.classList.add('goster'); }

  /* ---------------- raflar ---------------- */
  _silahRafi() {
    let sinif = null;
    /* aynı sınıf bir arada dursun */
    const S = SATILIK.filter((a) => SILAHLAR[a]), sira = [...new Set(S.map((a) => SILAHLAR[a].sinif))];
    for (const a of S.sort((x, y) => sira.indexOf(SILAHLAR[x].sinif) - sira.indexOf(SILAHLAR[y].sinif))) {
      const s = SILAHLAR[a]; if (!s) continue; if (s.sinif !== sinif) { sinif = s.sinif; this.liste.append(el('div', { class: 'ck-baslik', metin: SINIF_ADI[sinif] ?? sinif })); }
      const elde = this.tecizhat?.yuvalar.get(s.yuva)?.anahtar === a, sahip = oyun.silahSahip(a), takili = oyun.takiliAl(a);
      this._satir(a, { ad: s.ad, alt: silahKunyesi(a)[0][1], durum: elde ? 'Elinde' : sahip ? 'Sende' : '', foto: [a, takili, KUCUK_FOTO], ac: () => this._silahGoster(a) });
    }
  }
  _silahGoster(a) {
    const s = SILAHLAR[a], takili = oyun.takiliAl(a), eldeki = this.tecizhat?.yuvalar.get(s.yuva), elde = eldeki?.anahtar === a, sahip = oyun.silahSahip(a); this.vit.odakla(null); this.vit.koy(a, takili);
    const kiyas = eldeki && !elde && SILAHLAR[eldeki.anahtar]?.tur === 'atesli' ? silahiHesapla(eldeki.anahtar, oyun.takiliAl(eldeki.anahtar)) : null;
    this._kunye({ ust: SINIF_ADI[s.sinif] ?? s.sinif, ad: s.ad, aciklama: s.aciklama ?? '', olcut: [silahiHesapla(a, takili), kiyas], kunye: silahKunyesi(a, takili), not: kiyas ? `Renkli farklar elindeki ${SILAHLAR[eldeki.anahtar].ad} ile karşılaştırmadır.` : elde ? `Parçalarını değiştirmek için oyunda Y'ye bas.` : '',
      dugme: { metin: elde ? 'Elinde' : sahip ? 'Kuşan' : 'Al ve kuşan', kapali: elde, sonuc: `${s.ad} kuşanıldı`, is: () => { oyun.silahAl(a); this.tecizhat?.yuvaKur(s.yuva, a, oyun.takiliAl(a)); this.tecizhat?.gec(s.yuva, true); } } });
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
      if (!sec(k, e)) continue; const m = MODEL[k] ?? 'kutu:cephane';
      this._satir(k, { ad: e.ad, alt: e.tur === 'zirh' ? 'Koruma' : ERZAK.includes(k) ? 'Erzak' : 'Cephane', durum: '', foto: [m, [], { ...KUCUK_FOTO, aci: -0.4, egim: 0.18 }], ac: () => { this.vit.odakla(null); this.vit.koy(m); this._kunye({ ust: e.tur === 'zirh' ? 'Koruma' : ERZAK.includes(k) ? 'Sağlık ve erzak' : 'Cephane', ad: e.ad, aciklama: e.aciklama, kunye: this._esyaKunyesi(e), dugme: { metin: 'Al', sonuc: `${e.ad} alındı`, is: () => this._esyaUygula(e) } }); } });
    }
  }
  _esyaKunyesi(e) {
    const t = e.etki ?? {}, Y = this.tecizhat?.yuvalar, L = [];
    if (t.cephane) for (const [a, n] of Object.entries(t.cephane)) { const s = [...(Y?.values() ?? [])].find((x) => x.anahtar === a); L.push([SILAHLAR[a]?.ad ?? a, s ? `${s.sarjordaki + s.yedek} fişeğin var, +${n}` : `+${n}`]); }
    if (t.can && this.oyuncu) L.push(['Canın', `${Math.round(this.oyuncu.can)} / ${this.oyuncu.enFazlaCan ?? 100}`]); if (t.zirh && this.oyuncu) L.push(['Üstündeki zırh', String(Math.round(this.oyuncu.zirh ?? 0))], ['Verdiği', `${t.zirh} puan`]); return L.slice(0, 6);
  }
  /* ---------------- etki uygulama ---------------- */
  _esyaUygula(esya) {
    const e = esya.etki ?? {};
    if (e.cephaneTam) this.tecizhat?.cephaneyiTamamla();
    if (e.cephane) {
      for (const [silah, miktar] of Object.entries(e.cephane)) {
        this.tecizhat?.cephaneEkle(silah, miktar);
      }
    }
    if (e.can && this.oyuncu) this.oyuncu.canVer(e.can);
    if (e.zirh && this.oyuncu) this.oyuncu.zirhVer(e.zirh);
    if (e.hareketCarpan && this.oyuncu) {
      this.oyuncu.zirhHareketCarpani = 1 + e.hareketCarpan;
    }
    if (e.icecek) {
      /* Çay / kahve envantere girer: 5. yuva (sarf). */
      const a = e.icecek.tur;
      let yuva = this.tecizhat?.yuvalar.get(5);
      if (!yuva || yuva.anahtar !== a) {
        yuva = this.tecizhat?.yuvaKur(5, a);
        if (this.tecizhat) {
          this.tecizhat.sarfSirasi =
            [...new Set([...(this.tecizhat.sarfSirasi ?? []), a, 'sigara'])];
        }
      }
      if (yuva) {
        yuva.sarjordaki = 1;
        yuva.yedek = Math.min(yuva.tanim.enFazlaYedek,
          (yuva.yedek ?? 0) + (e.icecek.adet ?? 1));
      }
      this.olaylar?.envanterDegisti?.();
    }
    if (e.sargi) {
      /* Sıhhiye paketi envantere girer: 5. yuva (sarf). */
      let yuva = this.tecizhat?.yuvalar.get(5);
      if (!yuva || yuva.anahtar !== 'sargi') {
        yuva = this.tecizhat?.yuvaKur(5, 'sargi');
        if (this.tecizhat) {
          this.tecizhat.sarfSirasi = [...new Set([...(this.tecizhat.sarfSirasi ?? []), 'sargi', 'sigara'])];
        }
      }
      if (yuva) {
        yuva.sarjordaki = 1;
        yuva.yedek = Math.min(yuva.tanim.enFazlaYedek, (yuva.yedek ?? 0) + e.sargi);
      }
      this.olaylar?.envanterDegisti?.();
    }
    if (e.sigara) {
      // paket envantere girer; 5. yuvada Zarlement
      let yuva = this.tecizhat?.yuvalar.get(5);
      if (!yuva || yuva.anahtar !== 'sigara') {
        yuva = this.tecizhat?.yuvaKur(5, 'sigara');
        if (this.tecizhat) {
          this.tecizhat.sarfSirasi = [...new Set([...(this.tecizhat.sarfSirasi ?? []), 'sigara', 'sargi'])];
        }
      }
      if (yuva) {
        yuva.sarjordaki = Math.min(20, (yuva.sarjordaki ?? 0) + Math.min(20, e.sigara));
        yuva.yedek = Math.min(yuva.tanim.enFazlaYedek,
          (yuva.yedek ?? 0) + Math.max(0, e.sigara - 20));
      }
    }
    if (e.havaDestegi && this.oyuncu) {
      /* Hava desteği artık satılmaz; süre sayacıyla gelir.
         Eski kayıtlarda kalan ürün için sayaç doldurulur. */
      this.olaylar?.havaSayaciDoldur?.();
    }
    this.olaylar.etkiUygulandi?.(esya);
  }
}

/* ============================================================
   BORGENEKON — cephane ve ikmal marketi
   Sekmeler: cephane · silahlar · takviyeler · teçhizat
   ============================================================ */

import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { $, el, katmanGoster, sayiBicim, kistir, buyukTR } from '../core/Utils.js';
import { SILAHLAR, TAKVIYELER, ESYALAR, uyumluTakviyeler } from '../weapons/WeaponRegistry.js';
import { ESYA_IKONLARI, KUCUK } from '../weapons/Icons.js';

const SEKMELER = [
  { anahtar: 'cephane', ad: 'CEPHANE VE SARF' },
  { anahtar: 'silah', ad: 'SİLAHLAR' },
  { anahtar: 'takviye', ad: 'TAKVİYELER' },
  { anahtar: 'tecizhat', ad: 'TEÇHİZAT' }
];

/* Markette satılan ek silahlar (ileride genişleyecek) */
const SINIF_ADI = {
  tufek: 'PİYADE TÜFEĞİ',
  karabina: 'KARABİNA',
  tabanca: 'TABANCA',
  keskinNisanci: 'KESKİN NİŞANCI',
  nisanciTufegi: 'NİŞANCI TÜFEĞİ',
  hafifMakineli: 'HAFİF MAKİNELİ',
  makineli: 'MAKİNELİ TÜFEK',
  pompali: 'POMPALI TÜFEK',
  yakin: 'YAKIN DÖVÜŞ'
};

const SATILIK_SILAHLAR = {
  m416: { fiyat: 0, aciklama: 'Birliğin standart tüfeği. Zaten senin.' },
  glock19: { fiyat: 0, aciklama: 'Yedek tabancan. Zaten senin.' },
  akm: {},
  sar109t: {},
  mp5: {},
  pompali: {},
  mpt76: {},
  aug: {},
  scarH: {},
  g3a7: {},
  vektor: {},
  magnum: {},
  knt76: {},
  m24: {},
  m249: {},
  barrett: {}
};

export class Market {
  constructor() {
    this.kok = $('#market');
    this.govde = $('#market-govde');
    this.sekmeKutu = $('#market-sekmeler');
    this.paraEtiket = $('#market-para');
    this.altMetin = $('#market-alt');
    this.aktifSekme = 'cephane';
    this.acik = false;
    this.tecizhat = null;
    this.oyuncu = null;
    this.olaylar = {};

    this._sekmeleriKur();
    $('#market-kapat')?.addEventListener('click', () => this.kapat());
  }

  _sekmeleriKur() {
    this.sekmeKutu.innerHTML = '';
    for (const s of SEKMELER) {
      const d = el('button', {
        class: 'ayar-sekme' + (s.anahtar === this.aktifSekme ? ' aktif' : ''),
        metin: s.ad,
        onClick: () => {
          this.aktifSekme = s.anahtar;
          for (const x of this.sekmeKutu.children) x.classList.remove('aktif');
          d.classList.add('aktif');
          ses.arayuz('gez');
          this.ciz();
        },
        onMouseenter: () => ses.arayuz('gez')
      });
      this.sekmeKutu.append(d);
    }
  }

  /* ------------------------------------------------------------ */
  ac(tecizhat, oyuncu) {
    this.tecizhat = tecizhat;
    this.oyuncu = oyuncu;
    this.acik = true;
    katmanGoster(this.kok, true);
    this.ciz();
    ses.arayuz('sec');
  }

  kapat() {
    if (!this.acik) return;
    this.acik = false;
    katmanGoster(this.kok, false);
    ses.arayuz('geri');
    this.olaylar.kapandi?.();
  }

  /* ------------------------------------------------------------ */
  ciz() {
    this.paraEtiket.textContent = sayiBicim(oyun.kunye.para) + ' ₺';
    this.govde.innerHTML = '';

    const kartlar = {
      cephane: () => this._cephaneKartlari(),
      silah: () => this._silahKartlari(),
      takviye: () => this._takviyeKartlari(),
      tecizhat: () => this._tecizhatKartlari()
    }[this.aktifSekme]?.() ?? [];

    for (const k of kartlar) this.govde.append(k);

    const notlar = {
      cephane: 'Komutanın notu: Cephane almadan hatta dönme asker.',
      silah: 'Satın aldığın silah doğrudan kuşanılır. Takviyeleri ayrı sekmeden ekleyebilirsin.',
      takviye: 'Takviyeler kalıcıdır; bir kez aldığında silahında kalır.',
      tecizhat: 'Zırh hasarın büyük bölümünü emer ama hareketini biraz yavaşlatır.'
    };
    this.altMetin.textContent = notlar[this.aktifSekme] ?? '';
  }

  /* ---------------- kart üreticisi ---------------- */
  _kart({ ad, tur, ikonHtml, aciklama, fiyat, ozellikler, durum, satinAl, dugmeMetin = 'AL', bedava = false }) {
    /* İkmal bedava: cephanelikten ve bakkaldan alınan her şey
       karşılıksız verilir. Oyuncu para biriktirmek için değil,
       hatta kalmak için oynuyor. */
    const gercekFiyat = 0;
    const yeterli = true;
    const kart = el('div', { class: 'market-kart' },
      el('div', { class: 'mk-ust' },
        el('div', { class: 'mk-ikon', html: ikonHtml ?? '' }),
        el('div', {},
          el('div', { class: 'mk-ad', metin: ad }),
          el('div', { class: 'mk-tur', metin: tur })
        )
      ),
      el('div', { class: 'mk-aciklama', metin: aciklama })
    );

    if (ozellikler) {
      const kutu = el('div', { class: 'mk-ozellik' });
      for (const [etiket, oran] of Object.entries(ozellikler)) {
        kutu.append(el('div', { class: 'mk-oz-satir' },
          el('span', { metin: etiket }),
          el('div', { class: 'mk-oz-bar' }, el('i', { stil: { width: (kistir(oran, 0, 1) * 100) + '%' } }))
        ));
      }
      kart.append(kutu);
    }

    const alt = el('div', { class: 'mk-alt' });
    if (durum === 'sahip') {
      alt.append(
        el('div', { class: 'mk-fiyat', metin: '—' }),
        el('button', { class: 'mk-dugme sahip', metin: 'SAHİPSİN', disabled: true })
      );
    } else if (durum === 'kilitli') {
      alt.append(
        el('div', { class: 'mk-fiyat', metin: 'İKMAL' }),
        el('button', { class: 'mk-dugme', metin: 'ÖNCE ALT SEVİYE', disabled: true })
      );
    } else {
      alt.append(
        el('div', { class: 'mk-fiyat', metin: 'İKMAL' }),
        el('button', {
          class: 'mk-dugme', metin: dugmeMetin, disabled: !yeterli,
          onClick: () => {
            /* ücret alınmaz */
            ses.arayuz('satin');
            satinAl?.();
            this.ciz();
            this.olaylar.satinAlindi?.(ad);
          },
          onMouseenter: () => ses.arayuz('gez')
        })
      );
    }
    kart.append(alt);
    return kart;
  }

  /* ---------------- sekmeler ---------------- */
  _cephaneKartlari() {
    const liste = [];
    for (const [anahtar, e] of Object.entries(ESYALAR)) {
      if (e.tur !== 'sarf') continue;
      liste.push(this._kart({
        ad: e.ad,
        tur: 'SARF MALZEMESİ',
        ikonHtml: ESYA_IKONLARI[e.ikon],
        aciklama: e.aciklama,
        fiyat: e.fiyat,
        satinAl: () => this._esyaUygula(e)
      }));
    }
    return liste;
  }

  _silahKartlari() {
    const liste = [];
    for (const [anahtar, satis] of Object.entries(SATILIK_SILAHLAR)) {
      const s = SILAHLAR[anahtar];
      if (!s) continue;
      const sahip = oyun.silahSahip(anahtar);
      liste.push(this._kart({
        ad: s.ad,
        tur: SINIF_ADI[s.sinif] ?? buyukTR(s.sinif),
        ikonHtml: KUCUK[s.ikon],
        aciklama: satis.aciklama ?? s.aciklama,
        fiyat: satis.fiyat ?? s.fiyat,
        ozellikler: s.ozellikler ? {
          'HASAR': s.ozellikler.hasar,
          'ATIŞ HIZI': s.ozellikler.atisHizi,
          'İSABET': s.ozellikler.isabet,
          'DENGE': 1 - s.ozellikler.geriTepme
        } : null,
        durum: null,
        dugmeMetin: sahip ? 'KUŞAN' : 'AL',
        bedava: sahip,
        satinAl: () => {
          oyun.silahAl(anahtar);
          // satın alınan silahı hemen kuşan
          const yuva = SILAHLAR[anahtar].yuva;
          this.tecizhat?.yuvaKur(yuva, anahtar, oyun.takiliAl(anahtar));
          this.tecizhat?.gec(yuva, true);
        }
      }));
    }
    return liste;
  }

  _takviyeKartlari() {
    const liste = [];
    const sahipSilahlar = oyun.kunye.sahipSilahlar;
    /* Markette parça SATIN ALINIR; takıp çıkarma Y atölyesinde
       yapılır (bir yuvada aynı anda tek parça durur). */
    for (const silahAd of sahipSilahlar) {
      for (const t of uyumluTakviyeler(silahAd)) {
        const sahip = oyun.takviyeSahip(silahAd, t.anahtar);
        liste.push(this._kart({
          ad: t.ad,
          tur: (SILAHLAR[silahAd]?.ad ?? '') + ' İÇİN',
          ikonHtml: ESYA_IKONLARI[t.ikon],
          aciklama: t.aciklama + '  ·  Takmak için Y atölyesini aç.',
          fiyat: t.fiyat,
          durum: sahip ? 'sahip' : null,
          dugmeMetin: 'SATIN AL',
          satinAl: () => {
            oyun.takviyeAl(silahAd, t.anahtar);
            const yuva = SILAHLAR[silahAd]?.yuva;
            if (yuva && this.tecizhat) {
              this.tecizhat.takviyeleriUygula(silahAd, oyun.takiliAl(silahAd));
            }
          }
        }));
      }
    }
    if (!liste.length) {
      liste.push(el('div', { class: 'market-kart' },
        el('div', { class: 'mk-aciklama', metin: 'Şu an takılabilir takviye yok.' })
      ));
    }
    return liste;
  }

  _tecizhatKartlari() {
    const liste = [];
    for (const [anahtar, e] of Object.entries(ESYALAR)) {
      if (e.tur === 'sarf') continue;
      liste.push(this._kart({
        ad: e.ad,
        tur: e.tur === 'zirh' ? 'KORUMA' : 'TEÇHİZAT',
        ikonHtml: ESYA_IKONLARI[e.ikon],
        aciklama: e.aciklama,
        fiyat: e.fiyat,
        satinAl: () => this._esyaUygula(e)
      }));
    }
    return liste;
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

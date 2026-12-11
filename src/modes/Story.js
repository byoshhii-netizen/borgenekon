/* ============================================================
   BORGENEKON — HİKÂYE MODU
   Harekât günlüğü: bölümler sırayla açılır. Her bölüm bir
   brifing sineması ve hedefi olan bir harekâttan oluşur.
   Bu yapı sonraki bölümler ve çok oyunculu mod için
   genişletilebilir biçimde kurulmuştur.
   ============================================================ */

import { ses } from '../core/Audio.js';
import { oyun, DURUM } from '../core/GameState.js';
import { bekle } from '../core/Utils.js';

export const BOLUMLER = [
  {
    anahtar: 'b1',
    ad: 'BÖLÜM 1 — İLK NÖBET',
    aciklama: 'Sınır hattına ilk intikal. Üç dalga boyunca hattı tut.',
    hedef: { dalga: 3 },
    gerekli: null,
    yer: 'SINIR HATTI · İLERİ KARAKOL — 06:12',
    brifing: [
      ['KOMUTAN', 'Merhaba asker! Hoş geldin. Bugün senin ilk nöbetin.'],
      ['KOMUTAN', 'Burası ileri karakol. Arkamızdaki köy, karşımızdaki de sınır. Basit.'],
      ['KOMUTAN', 'Gece boyunca karşı tarafta hareketlilik oldu. Üç dalga bekliyoruz. Hattı tutarsan bu nöbet biter.']
    ],
    cevaplar: [
      { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' },
      { metin: 'Üç dalga ne kadar sürer?', deger: 'sure' }
    ],
    cevapKarsiligi: {
      sure: ['KOMUTAN', 'Beş dakika da sürer, yirmi dakika da. Dalga bitmeden yenisi gelmez; aradaki süreyi ikmal için kullan.']
    },
    kapanis: ['KOMUTAN', 'Hattı tut asker. Yanımdan ayrılma dediğimde markete git, ihtiyacını karşıla.']
  },
  {
    anahtar: 'b2',
    ad: 'BÖLÜM 2 — MESKÛN MAHAL',
    aciklama: 'Açık meskûn mahalde temizlik harekâtı. Yapım aşamasında.',
    hedef: { dalga: 6 },
    gerekli: 'b1',
    yapimda: true
  },
  {
    anahtar: 'b3',
    ad: 'BÖLÜM 3 — GECE BASKINI',
    aciklama: 'Gece görüşüyle sızma hattı savunması. Yapım aşamasında.',
    hedef: { dalga: 9 },
    gerekli: 'b2',
    yapimda: true
  },
  {
    anahtar: 'b4',
    ad: 'BÖLÜM 4 — HÜCRE SORUMLUSU',
    aciklama: 'Hücre sorumlusunun geçişini engelle. Yapım aşamasında.',
    hedef: { dalga: 12 },
    gerekli: 'b3',
    yapimda: true
  }
];

export class HikayeModu {
  constructor({ diyalog, hud, cephe }) {
    this.diyalog = diyalog;
    this.hud = hud;
    this.cephe = cephe;
    this.olaylar = {};
    this.aktifBolum = null;
  }

  _bolumDurumu(b) {
    const tamam = oyun.kunye.tamamlananBolumler.includes(b.anahtar);
    const kilitli = b.gerekli ? !oyun.kunye.tamamlananBolumler.includes(b.gerekli) : false;
    return { tamam, kilitli };
  }

  /** Bölüm listesini gösterir; seçilen bölümü başlatır. */
  async menuAc() {
    oyun.durumaGec(DURUM.SINEMATIK);
    this.hud.goster(false);
    this.diyalog.ac({ yer: 'HAREKÂT GÜNLÜĞÜ', portre: 'yok' });

    const liste = BOLUMLER.map((b) => {
      const d = this._bolumDurumu(b);
      return {
        anahtar: b.anahtar,
        ad: b.ad,
        aciklama: b.yapimda ? b.aciklama : b.aciklama,
        kilitli: d.kilitli || !!b.yapimda,
        tamam: d.tamam
      };
    });

    const secim = await this.diyalog.bolumListesi(liste);
    if (!secim) {
      this.diyalog.kapat();
      this.olaylar.anaMenu?.();
      return;
    }
    const bolum = BOLUMLER.find((b) => b.anahtar === secim);
    if (!bolum || bolum.yapimda) {
      this.diyalog.kapat();
      this.olaylar.anaMenu?.();
      return;
    }
    await this.bolumBaslat(bolum);
  }

  async bolumBaslat(bolum) {
    this.aktifBolum = bolum;
    ses.muzik('gerilim');
    this.diyalog.ac({ yer: bolum.yer ?? '', portre: 'komutan' });

    const devam = await this.diyalog.bolumKarti({
      etiket: 'HİKÂYE MODU',
      ad: bolum.ad,
      aciklama: bolum.aciklama,
      dugmeler: [
        { metin: 'BRİFİNGE GEÇ', deger: 'devam', birincil: true },
        { metin: 'GERİ', deger: 'geri' }
      ]
    });
    if (devam === 'geri') {
      this.diyalog.kapat();
      await this.menuAc();
      return;
    }

    /* --- brifing --- */
    for (const [konusan, metin] of bolum.brifing ?? []) {
      const s = await this.diyalog.konus(konusan, metin);
      if (s === 'atla') break;
    }

    if (bolum.cevaplar) {
      let secim = await this.diyalog.cevapSor(bolum.cevaplar);
      while (secim !== 'tamam' && bolum.cevapKarsiligi?.[secim]) {
        const [k, m] = bolum.cevapKarsiligi[secim];
        const s = await this.diyalog.konus(k, m);
        if (s === 'atla') break;
        secim = await this.diyalog.cevapSor([
          { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' }
        ]);
      }
    }

    if (bolum.kapanis) {
      await this.diyalog.konus(bolum.kapanis[0], bolum.kapanis[1]);
    }

    this.diyalog.kapat();

    /* --- harekâtı başlat --- */
    this.olaylar.harekatBaslat?.({
      mod: 'hikaye',
      bolum,
      hedef: bolum.hedef
    });
  }

  /** Bölüm tamamlandığında çağrılır. */
  bolumTamamlandi(bolumAnahtari) {
    if (!oyun.kunye.tamamlananBolumler.includes(bolumAnahtari)) {
      oyun.kunye.tamamlananBolumler.push(bolumAnahtari);
      oyun.kaydet();
    }
  }
}

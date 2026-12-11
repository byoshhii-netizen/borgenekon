/* ============================================================
   BORGENEKON — hesap ve ilerleme API'si

   Uçlar:
     GET    /api/hesap            · oturum durumu
     POST   /api/hesap/kayit      · yeni hesap
     POST   /api/hesap/giris      · giriş
     POST   /api/hesap/cikis      · çıkış (bu cihaz)
     POST   /api/hesap/cikis-hepsi· tüm cihazlardan çıkış
     POST   /api/hesap/sifre      · şifre değiştir
     POST   /api/hesap/sil        · hesabı sil
     GET    /api/ilerleme         · buluttaki künye + ayarlar
     PUT    /api/ilerleme         · künye + ayarları yaz
   ============================================================ */

'use strict';

const express = require('express');
const vt = require('./veritabani');
const kimlik = require('./kimlik');

const router = express.Router();

/* ------------------------------------------------------------
   Basit hız sınırı (tek örnek için bellek içi)
   ------------------------------------------------------------ */
function hizSiniri({ pencereMs, enFazla, ad }) {
  const kovalar = new Map();
  setInterval(() => {
    const simdi = Date.now();
    for (const [k, v] of kovalar) if (simdi > v.sifirlama) kovalar.delete(k);
  }, pencereMs).unref?.();

  return (istek, cevap, sonraki) => {
    const anahtar = ad + '|' + (istek.ip || 'bilinmeyen');
    const simdi = Date.now();
    let kova = kovalar.get(anahtar);
    if (!kova || simdi > kova.sifirlama) {
      kova = { sayac: 0, sifirlama: simdi + pencereMs };
      kovalar.set(anahtar, kova);
    }
    kova.sayac++;
    if (kova.sayac > enFazla) {
      const kalan = Math.ceil((kova.sifirlama - simdi) / 1000);
      cevap.set('Retry-After', String(kalan));
      return cevap.status(429).json({
        hata: 'COK_FAZLA_DENEME',
        mesaj: `Çok fazla deneme yapıldı. ${kalan} saniye sonra tekrar dene.`
      });
    }
    sonraki();
  };
}

/* Sınırlar IP başınadır. Aynı evden/okuldan birden çok kişi
   oynayabilir (NAT arkasında hepsi tek IP görünür), bu yüzden
   kaba kuvveti durduracak kadar sıkı ama normal kullanımı
   engellemeyecek kadar geniş tutuldu. Ortam değişkeniyle
   değiştirilebilir. */
const sayi = (ad, varsayilan) => Number(process.env[ad]) || varsayilan;

const girisSiniri = hizSiniri({
  pencereMs: 10 * 60 * 1000, enFazla: sayi('SINIR_GIRIS', 40), ad: 'giris'
});
const kayitSiniri = hizSiniri({
  pencereMs: 60 * 60 * 1000, enFazla: sayi('SINIR_KAYIT', 25), ad: 'kayit'
});
const yazmaSiniri = hizSiniri({
  pencereMs: 60 * 1000, enFazla: sayi('SINIR_YAZMA', 180), ad: 'yazma'
});

/* ------------------------------------------------------------
   Yardımcılar
   ------------------------------------------------------------ */
function vtYok(cevap) {
  return cevap.status(503).json({
    hata: 'VERITABANI_YOK',
    mesaj: 'Sunucuda veritabanı tanımlı değil. Oyun misafir kipinde oynanabilir.'
  });
}

function hataYakala(fn) {
  return (istek, cevap, sonraki) => Promise.resolve(fn(istek, cevap, sonraki)).catch((e) => {
    if (e && e.kod === 'VERITABANI_YOK') return vtYok(cevap);
    console.error('[api] beklenmeyen hata:', e);
    cevap.status(500).json({ hata: 'SUNUCU_HATASI', mesaj: 'Sunucuda bir sorun oluştu.' });
  });
}

/** Oturumu çözer; istek.kullanici'yı doldurur (yoksa null). */
const oturumCoz = hataYakala(async (istek, cevap, sonraki) => {
  istek.kullanici = null;
  if (!vt.baglantiVarMi()) return sonraki();
  const jeton = istek.cookies?.[kimlik.CEREZ];
  if (jeton) istek.kullanici = await kimlik.oturumdanKullanici(jeton);
  sonraki();
});

function girisGerek(istek, cevap, sonraki) {
  if (!vt.baglantiVarMi()) return vtYok(cevap);
  if (!istek.kullanici) {
    return cevap.status(401).json({ hata: 'GIRIS_GEREKLI', mesaj: 'Önce giriş yapmalısın.' });
  }
  sonraki();
}

function kullaniciCevabi(k) {
  return {
    id: String(k.id),
    kullaniciAdi: k.kullaniciAdi ?? k.kullanici_adi,
    olusturma: k.olusturma,
    sonGiris: k.sonGiris ?? k.son_giris ?? null
  };
}

router.use(oturumCoz);

/* ------------------------------------------------------------
   Oturum durumu
   ------------------------------------------------------------ */
router.get('/hesap', (istek, cevap) => {
  cevap.json({
    hesapAcik: vt.baglantiVarMi(),
    kullanici: istek.kullanici ? kullaniciCevabi(istek.kullanici) : null
  });
});

/* ------------------------------------------------------------
   Kayıt
   ------------------------------------------------------------ */
router.post('/hesap/kayit', kayitSiniri, hataYakala(async (istek, cevap) => {
  if (!vt.baglantiVarMi()) return vtYok(cevap);
  const { kullaniciAdi, sifre } = istek.body || {};

  const adHata = kimlik.kullaniciAdiKontrol(kullaniciAdi);
  if (adHata) return cevap.status(400).json({ hata: 'GECERSIZ_AD', mesaj: adHata });
  const sifreHata = kimlik.sifreKontrol(sifre);
  if (sifreHata) return cevap.status(400).json({ hata: 'GECERSIZ_SIFRE', mesaj: sifreHata });

  try {
    const { kullanici, jeton } = await kimlik.kullaniciOlustur(
      kullaniciAdi, sifre, istek.get('user-agent')
    );
    kimlik.cerezYaz(cevap, jeton);
    cevap.status(201).json({ kullanici: kullaniciCevabi(kullanici) });
  } catch (e) {
    if (e.kod === 'AD_ALINMIS' || e.code === '23505') {
      return cevap.status(409).json({
        hata: 'AD_ALINMIS', mesaj: 'Bu kullanıcı adı alınmış. Başka bir ad dene.'
      });
    }
    throw e;
  }
}));

/* ------------------------------------------------------------
   Giriş
   ------------------------------------------------------------ */
router.post('/hesap/giris', girisSiniri, hataYakala(async (istek, cevap) => {
  if (!vt.baglantiVarMi()) return vtYok(cevap);
  const { kullaniciAdi, sifre } = istek.body || {};
  const sonuc = await kimlik.girisDogrula(kullaniciAdi, sifre, istek.get('user-agent'));
  if (!sonuc) {
    return cevap.status(401).json({
      hata: 'GIRIS_BASARISIZ', mesaj: 'Kullanıcı adı veya şifre hatalı.'
    });
  }
  kimlik.cerezYaz(cevap, sonuc.jeton);
  cevap.json({ kullanici: kullaniciCevabi(sonuc.kullanici) });
}));

/* ------------------------------------------------------------
   Çıkış
   ------------------------------------------------------------ */
router.post('/hesap/cikis', hataYakala(async (istek, cevap) => {
  const jeton = istek.cookies?.[kimlik.CEREZ];
  if (jeton && vt.baglantiVarMi()) await kimlik.oturumKapat(jeton);
  kimlik.cerezSil(cevap);
  cevap.status(204).end();
}));

router.post('/hesap/cikis-hepsi', girisGerek, hataYakala(async (istek, cevap) => {
  await kimlik.tumOturumlariKapat(istek.kullanici.id);
  kimlik.cerezSil(cevap);
  cevap.status(204).end();
}));

/* ------------------------------------------------------------
   Şifre değiştirme
   ------------------------------------------------------------ */
router.post('/hesap/sifre', girisGerek, girisSiniri, hataYakala(async (istek, cevap) => {
  const { eskiSifre, yeniSifre } = istek.body || {};
  const sifreHata = kimlik.sifreKontrol(yeniSifre);
  if (sifreHata) return cevap.status(400).json({ hata: 'GECERSIZ_SIFRE', mesaj: sifreHata });

  const hata = await kimlik.sifreDegistir(istek.kullanici.id, eskiSifre, yeniSifre);
  if (hata === 'SIFRE_YANLIS') {
    return cevap.status(401).json({ hata: 'SIFRE_YANLIS', mesaj: 'Mevcut şifre hatalı.' });
  }
  if (hata) return cevap.status(400).json({ hata, mesaj: 'Şifre değiştirilemedi.' });

  /* Şifre değişti: bu cihaz dışındaki tüm oturumlar düşsün. */
  await kimlik.tumOturumlariKapat(istek.kullanici.id);
  const { jeton } = await kimlik.girisDogrula(
    istek.kullanici.kullaniciAdi, yeniSifre, istek.get('user-agent')
  );
  kimlik.cerezYaz(cevap, jeton);
  cevap.status(204).end();
}));

/* ------------------------------------------------------------
   Hesap silme
   ------------------------------------------------------------ */
router.post('/hesap/sil', girisGerek, girisSiniri, hataYakala(async (istek, cevap) => {
  const { sifre, onay } = istek.body || {};
  if (onay !== 'HESABIMI SİL') {
    return cevap.status(400).json({
      hata: 'ONAY_GEREKLI', mesaj: 'Onay kutusuna tam olarak "HESABIMI SİL" yazmalısın.'
    });
  }
  const dogru = await kimlik.sifreDogruMu(istek.kullanici.id, sifre);
  if (!dogru) return cevap.status(401).json({ hata: 'SIFRE_YANLIS', mesaj: 'Şifre hatalı.' });
  await kimlik.hesabiSil(istek.kullanici.id);
  kimlik.cerezSil(cevap);
  cevap.status(204).end();
}));

/* ------------------------------------------------------------
   İlerleme
   ------------------------------------------------------------ */
const EN_FAZLA_ILERLEME = 128 * 1024;   // bayt

function nesneMi(x) {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}

router.get('/ilerleme', girisGerek, hataYakala(async (istek, cevap) => {
  const s = await vt.sorgu(
    'SELECT kunye, ayarlar, surum, guncelleme FROM ilerlemeler WHERE kullanici_id = $1',
    [istek.kullanici.id]
  );
  if (!s.rowCount) {
    return cevap.json({ kunye: null, ayarlar: null, surum: 0, guncelleme: null, bos: true });
  }
  const r = s.rows[0];
  const bos = !r.kunye || Object.keys(r.kunye).length === 0;
  cevap.json({
    kunye: bos ? null : r.kunye,
    ayarlar: r.ayarlar && Object.keys(r.ayarlar).length ? r.ayarlar : null,
    surum: r.surum,
    guncelleme: r.guncelleme,
    bos
  });
}));

router.put('/ilerleme', girisGerek, yazmaSiniri, hataYakala(async (istek, cevap) => {
  const { kunye, ayarlar, temelSurum } = istek.body || {};
  if (!nesneMi(kunye)) {
    return cevap.status(400).json({ hata: 'GECERSIZ_VERI', mesaj: 'Künye nesnesi gerekli.' });
  }
  const boyut = Buffer.byteLength(JSON.stringify({ kunye, ayarlar: ayarlar ?? {} }));
  if (boyut > EN_FAZLA_ILERLEME) {
    return cevap.status(413).json({ hata: 'COK_BUYUK', mesaj: 'Kayıt verisi çok büyük.' });
  }

  const sonuc = await vt.islem(async (ist) => {
    const mevcut = await ist.query(
      'SELECT surum FROM ilerlemeler WHERE kullanici_id = $1 FOR UPDATE',
      [istek.kullanici.id]
    );
    const suAnki = mevcut.rowCount ? mevcut.rows[0].surum : 0;

    /* Sürüm denetimi: istemci eski bir sürümün üstüne yazmaya
       çalışıyorsa (başka cihazda oynanmış) çakışma bildirilir. */
    if (typeof temelSurum === 'number' && temelSurum < suAnki) {
      return { cakisma: true, surum: suAnki };
    }

    const yeni = suAnki + 1;
    await ist.query(
      `INSERT INTO ilerlemeler (kullanici_id, kunye, ayarlar, surum, guncelleme)
       VALUES ($1, $2::jsonb, $3::jsonb, $4, now())
       ON CONFLICT (kullanici_id) DO UPDATE
         SET kunye = EXCLUDED.kunye,
             ayarlar = EXCLUDED.ayarlar,
             surum = EXCLUDED.surum,
             guncelleme = now()`,
      [istek.kullanici.id, JSON.stringify(kunye), JSON.stringify(ayarlar ?? {}), yeni]
    );
    return { cakisma: false, surum: yeni };
  });

  if (sonuc.cakisma) {
    const s = await vt.sorgu(
      'SELECT kunye, ayarlar, surum, guncelleme FROM ilerlemeler WHERE kullanici_id = $1',
      [istek.kullanici.id]
    );
    return cevap.status(409).json({
      hata: 'CAKISMA',
      mesaj: 'Bu hesap başka bir cihazda güncellenmiş.',
      sunucu: s.rows[0]
    });
  }
  cevap.json({ surum: sonuc.surum, guncelleme: new Date().toISOString() });
}));

/* Sekme kapanırken navigator.sendBeacon ile gelen son kayıt.
   Beacon yanıtı okunamaz, bu yüzden sürüm çakışması aranmaz:
   amaç yalnızca son saniyedeki ilerlemenin kaybolmaması. */
router.post('/ilerleme-beacon', girisGerek, yazmaSiniri, hataYakala(async (istek, cevap) => {
  const { kunye, ayarlar } = istek.body || {};
  if (!nesneMi(kunye)) return cevap.status(204).end();
  const boyut = Buffer.byteLength(JSON.stringify({ kunye, ayarlar: ayarlar ?? {} }));
  if (boyut > EN_FAZLA_ILERLEME) return cevap.status(204).end();

  await vt.sorgu(
    `INSERT INTO ilerlemeler (kullanici_id, kunye, ayarlar, surum, guncelleme)
     VALUES ($1, $2::jsonb, $3::jsonb, 1, now())
     ON CONFLICT (kullanici_id) DO UPDATE
       SET kunye = EXCLUDED.kunye,
           ayarlar = EXCLUDED.ayarlar,
           surum = ilerlemeler.surum + 1,
           guncelleme = now()`,
    [istek.kullanici.id, JSON.stringify(kunye), JSON.stringify(ayarlar ?? {})]
  );
  cevap.status(204).end();
}));

module.exports = router;

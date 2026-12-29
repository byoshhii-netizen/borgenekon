/* ============================================================
   BORGENEKON — üretim sunucusu (Railway)

   Hem oyunu (statik dosyalar) hem hesap API'sini tek portta
   servis eder. Railway PORT ve DATABASE_URL değişkenlerini
   kendisi verir.

   Yerelde çalıştırmak için:
     DATABASE_URL=postgres://... npm start
   Veritabanı vermezsen oyun yine açılır, yalnızca hesap
   sistemi kapalı olur (misafir kipi).
   ============================================================ */

'use strict';

const path = require('path');
const express = require('express');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const vt = require('./veritabani');
const api = require('./api');
const cevrimici = require('./cevrimici').kur(path.join(__dirname, '..'));

const KOK = path.join(__dirname, '..');
const PORT = Number(process.env.PORT) || 8731;

const uygulama = express();

/* Railway proxy arkasında: gerçek IP ve https bilgisi için. */
uygulama.set('trust proxy', 1);
uygulama.disable('x-powered-by');

/* Çevrimiçi mod ve yönetim paneli (server/cevrimici). Gövdeyi kendi
   okuduğu için öbür katmanlardan önce durur. */
uygulama.use((istek, cevap, sonraki) => { if (!cevrimici.isle(istek, cevap)) sonraki(); });

uygulama.use(compression());
uygulama.use(cookieParser());
uygulama.use(express.json({ limit: '256kb' }));

/* ------------------------------------------------------------
   Güvenlik başlıkları
   ------------------------------------------------------------ */
uygulama.use((istek, cevap, sonraki) => {
  cevap.set('X-Content-Type-Options', 'nosniff');
  cevap.set('Referrer-Policy', 'same-origin');
  cevap.set('X-Frame-Options', 'SAMEORIGIN');
  sonraki();
});

/* ------------------------------------------------------------
   API
   ------------------------------------------------------------ */
uygulama.use('/api', api);

/* ------------------------------------------------------------
   Sürüm damgası
   Oyuncunun hangi yapıyı çalıştırdığını tek bakışta görmek için.
   src/main.js'in değişiklik zamanı yapı kimliği olarak kullanılır:
   her dağıtımda kendiliğinden değişir.
   ------------------------------------------------------------ */

/* src/ altındaki en yeni değişiklik zamanı: hangi dosyayı
   güncellersek güncelleyelim damga değişsin. Eskiden yalnız
   main.js'e bakıyordu; şehir eklendiğinde damga değişmedi ve
   "hiçbir şey gelmemiş" sanıldı. */
function enYeniKaynak(kok) {
  const fs = require('fs');
  const path = require('path');
  let enYeni = 0;
  const gez = (dizin, derinlik) => {
    if (derinlik > 4) return;
    let liste;
    try { liste = fs.readdirSync(dizin, { withFileTypes: true }); } catch { return; }
    for (const g of liste) {
      const tam = path.join(dizin, g.name);
      if (g.isDirectory()) gez(tam, derinlik + 1);
      else if (/\.(js|css|html)$/i.test(g.name)) {
        try { const t = fs.statSync(tam).mtimeMs; if (t > enYeni) enYeni = t; } catch { /* yoksay */ }
      }
    }
  };
  gez(path.join(kok, 'src'), 0);
  gez(path.join(kok, 'styles'), 0);
  try { const t = fs.statSync(path.join(kok, 'index.html')).mtimeMs; if (t > enYeni) enYeni = t; } catch { /* yoksay */ }
  return enYeni;
}

uygulama.get('/surum', (istek, cevap) => {
  cevap.set('Cache-Control', 'no-store');
  const t = enYeniKaynak(KOK);
  if (!t) return cevap.json({ yapi: null, damga: 'BILINMIYOR' });
  let muzik = [];
  try {
    muzik = require('fs').readdirSync(path.join(KOK, 'ses'))
      .filter((a) => /\.(mp3|ogg|wav)$/i.test(a));
  } catch { /* ses klasörü yok */ }
  cevap.json({
    yapi: new Date(t).toISOString(),
    damga: Math.floor(t / 1000).toString(36).toUpperCase(),
    muzik,
    kok: require('fs').readdirSync(KOK).filter((a) => /\.mp3$/i.test(a))
  });
});

uygulama.get('/saglik', async (istek, cevap) => {
  let veritabani = 'kapali';
  if (vt.baglantiVarMi()) {
    try { await vt.sorgu('SELECT 1'); veritabani = 'acik'; }
    catch { veritabani = 'hata'; }
  }
  cevap.json({ durum: 'ayakta', veritabani, zaman: new Date().toISOString() });
});

/* ------------------------------------------------------------
   Statik dosyalar
   Yalnızca oyunun ihtiyacı olan klasörler açılır; server/ ve
   node_modules/ dışarıya verilmez.
   ------------------------------------------------------------ */
const statikAyar = {
  etag: true,
  lastModified: true,
  index: false,
  setHeaders(cevap, dosya) {
    // vendor (three.js) uzun önbellek, oyun kodu HİÇ önbelleğe alınmaz
    if (dosya.includes(`${path.sep}vendor${path.sep}`)) {
      cevap.set('Cache-Control', 'public, max-age=604800, immutable');
    } else {
      /* HATA: 'max-age=0, must-revalidate' tarayıcının aynı
         gezinti içinde BELLEK önbelleğinden sunmasına izin
         veriyordu. Sunucuya yeni kod atılıyor, oyuncu sayfayı
         yeniliyor ama ES modülleri eski hâliyle çalışmaya devam
         ediyordu: "pushladım ama hiçbir şey değişmedi".
         'no-cache' her istekte doğrulamayı zorunlu kılar. */
      cevap.set('Cache-Control', 'no-cache, must-revalidate');
    }
  }
};

for (const klasor of ['src', 'styles', 'vendor', 'assets']) {
  uygulama.use('/' + klasor, express.static(path.join(KOK, klasor), statikAyar));
}

const KOK_DOSYALAR = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/favicon.svg': 'favicon.svg',
  '/arkaplan.png': 'arkaplan.png',
  '/siren.mp3': 'siren.mp3'
};

for (const [yol, dosya] of Object.entries(KOK_DOSYALAR)) {
  uygulama.get(yol, (istek, cevap) => {
    cevap.set('Cache-Control', 'no-cache');
    cevap.sendFile(path.join(KOK, dosya), (e) => {
      if (e) cevap.status(404).end();
    });
  });
}

/* Müzikler kökte durur (mainmüzik.mp3, müziknükleer.mp3). Adı
   büyük küçük harfe ve ü yazımına bakmadan bulunur. */
const sade = (a) => a.normalize('NFC').toLocaleLowerCase('tr-TR').replace(/ü/g, 'u');
uygulama.get(/\.mp3$/i, (istek, cevap, sonraki) => {
  let ad; try { ad = decodeURIComponent(istek.path.slice(1)); } catch { return sonraki(); }
  if (/[\\/]/.test(ad)) return sonraki();
  let dosya = null; try { dosya = require('fs').readdirSync(KOK).find((d) => /\.mp3$/i.test(d) && sade(d) === sade(ad)); } catch { /* yoksay */ }
  if (!dosya) return sonraki();
  cevap.set('Cache-Control', 'no-cache'); cevap.sendFile(path.join(KOK, dosya), (e) => { if (e && !cevap.headersSent) cevap.status(404).end(); });
});

/* Bilinmeyen yol.
   Uzantılı istekler (bir .css, .js, .png) bulunamadıysa DÜZGÜN
   404 döner. Eskiden bunlara da index.html dönüyordu; tarayıcı
   "MIME type text/html" hatası verip asıl sorunu gizliyordu. */
uygulama.use((istek, cevap) => {
  if (istek.path.startsWith('/api/')) {
    return cevap.status(404).json({ hata: 'BULUNAMADI' });
  }
  if (/\.[a-z0-9]{2,5}$/i.test(istek.path)) {
    return cevap.status(404).type('text/plain').send('Bulunamadı: ' + istek.path);
  }
  cevap.set('Cache-Control', 'no-cache');
  cevap.sendFile(path.join(KOK, 'index.html'), (e) => {
    if (e) cevap.status(404).end();
  });
});

/* ------------------------------------------------------------
   Açılış
   ------------------------------------------------------------ */
async function basla() {
  try {
    await vt.hazirla();
  } catch (e) {
    console.error('[sunucu] veritabanı hazırlanamadı:', e.message);
    console.error('[sunucu] oyun misafir kipinde servis edilmeye devam edecek.');
  }

  const sunucu = uygulama.listen(PORT, () => {
    console.log(`[sunucu] BORGENEKON ayakta · port ${PORT}`);
    console.log(`[sunucu] hesap sistemi: ${vt.baglantiVarMi() ? 'açık' : 'kapalı (DATABASE_URL yok)'}`);
  });

  cevrimici.ac(sunucu, PORT).catch((e) => console.error('[çevrimiçi] açılamadı:', e.message));

  const kapat = async (sinyal) => {
    console.log(`[sunucu] ${sinyal} alındı, kapanıyor…`);
    await cevrimici.kapat().catch(() => {});
    sunucu.close(async () => {
      await vt.kapat().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 8000).unref();
  };
  process.on('SIGTERM', () => kapat('SIGTERM'));
  process.on('SIGINT', () => kapat('SIGINT'));
}

if (require.main === module) basla();

module.exports = { uygulama, basla };

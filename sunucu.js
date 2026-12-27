/* ============================================================
   BORGENEKON — basit yerel geliştirme sunucusu
   Kullanım: node sunucu.js [port]
   Harici bağımlılık yoktur; yalnızca Node.js çekirdeği.
   ============================================================ */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.argv[2]) || 8731;
const KOK = __dirname;

/* Gerçek şehir haritası ilk açılışta bir kez, arka planda iner. */
let harita = null;
try { harita = require('./server/sehirIndir.js'); } catch (e) { console.log('  [harita] ' + e.message); }

const TURLER = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};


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

const sunucu = http.createServer((istek, cevap) => {
  let yol = decodeURIComponent(istek.url.split('?')[0]);
  if (yol === '/' || yol === '') yol = '/index.html';

  /* Samsun ve Murmansk'ın gerçek haritası iniyor mu? */
  if (yol === '/harita-durum') {
    cevap.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    cevap.end(JSON.stringify(harita ? harita.durum : { calisiyor: false, yok: true })); return;
  }

  /* Yapı damgası: üretim sunucusunda da aynı uç var. Oyuncunun
     hangi sürümü çalıştırdığı ana menüde yazsın diye. */
  if (yol === '/surum') {
    let govde = { yapi: null, damga: 'BILINMIYOR' };
    const t = enYeniKaynak(KOK);
    if (t) {
      let muzik = [];
      try {
        muzik = fs.readdirSync(path.join(KOK, 'ses'))
          .filter((a) => /\.(mp3|ogg|wav)$/i.test(a));
      } catch { /* ses klasörü yok */ }
      govde = {
        yapi: new Date(t).toISOString(),
        damga: Math.floor(t / 1000).toString(36).toUpperCase(),
        muzik
      };
    }
    cevap.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    cevap.end(JSON.stringify(govde));
    return;
  }

  // dizin dışına çıkmayı engelle
  const tamYol = path.normalize(path.join(KOK, yol));
  if (!tamYol.startsWith(KOK)) {
    cevap.writeHead(403); cevap.end('Yasak'); return;
  }

  fs.readFile(tamYol, (hata, veri) => {
    if (hata) {
      cevap.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      cevap.end('<h1>404</h1><p>Dosya bulunamadi: ' + yol + '</p>');
      return;
    }
    const uzanti = path.extname(tamYol).toLowerCase();
    cevap.writeHead(200, {
      'Content-Type': TURLER[uzanti] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    cevap.end(veri);
  });
});

sunucu.listen(PORT, '127.0.0.1', () => {
  console.log('');
  console.log('  BORGENEKON yerel sunucusu calisiyor');
  console.log('  http://localhost:' + PORT + '/index.html');
  console.log('');
  console.log('  Kapatmak icin Ctrl+C');
  if (!process.env.HARITA_INDIRME) harita?.indir().catch((e) => console.log('  [harita] ' + e.message));
});

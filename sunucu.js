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

/* çevrimiçi mod ve yönetim paneli: bu bilgisayarda denemek için */
const cevrimici = (() => { try { const c = require('./server/cevrimici').kur(KOK); c.yerel = true; return c; } catch (e) { console.log('  cevrimici kapali: ' + e.message); return null; } })();

const sunucu = http.createServer((istek, cevap) => {
  if (cevrimici?.isle(istek, cevap)) return;
  let yol = decodeURIComponent(istek.url.split('?')[0]);
  if (yol === '/' || yol === '') yol = '/index.html';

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
        muzik,
        kok: fs.readdirSync(KOK).filter((a) => /\.mp3$/i.test(a))
      };
    }
    cevap.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    cevap.end(JSON.stringify(govde));
    return;
  }

  /* kayıtlar ve sunucu kodu dışarı verilmez */
  if (/^[\\/]+(veri|server|node_modules|\.)/i.test(path.posix.normalize(yol))) { cevap.writeHead(404); cevap.end(); return; }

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
    /* müzik aralıklı istenir: başa sarabilsin diye parça parça verilir */
    const ar = /^bytes=(\d+)-(\d*)$/.exec(istek.headers.range ?? '');
    if (ar && Number(ar[1]) < veri.length) {
      const b = Number(ar[1]), e = Math.min(veri.length - 1, ar[2] ? Number(ar[2]) : veri.length - 1);
      cevap.writeHead(206, { 'Content-Type': TURLER[uzanti] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${b}-${e}/${veri.length}`, 'Cache-Control': 'no-cache' });
      cevap.end(veri.subarray(b, e + 1)); return;
    }
    cevap.writeHead(200, {
      'Accept-Ranges': 'bytes',
      'Content-Type': TURLER[uzanti] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    cevap.end(veri);
  });
});

sunucu.listen(PORT, '127.0.0.1', () => {
  cevrimici?.ac(sunucu, PORT).catch((e) => console.log('  cevrimici acilamadi: ' + e.message));
  console.log('');
  console.log('  BORGENEKON yerel sunucusu calisiyor');
  console.log('  http://localhost:' + PORT + '/index.html');
  console.log('');
  console.log('  Kapatmak icin Ctrl+C');
});

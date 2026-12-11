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

const sunucu = http.createServer((istek, cevap) => {
  let yol = decodeURIComponent(istek.url.split('?')[0]);
  if (yol === '/' || yol === '') yol = '/index.html';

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
});

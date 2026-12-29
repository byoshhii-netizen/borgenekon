/* ============================================================
   ws.js — KÜÇÜK WEBSOCKET SUNUCUSU

   Ek paket istemez: RFC 6455'in oyuna gereken kadarı. Metin ve ikili
   ileti, parça birleştirme, ping/pong, kapanış, boy ve hız sınırı.
   ============================================================ */
'use strict';
const crypto = require('crypto');
const { EventEmitter } = require('events');
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', EN_BOY = 64 * 1024, EN_BIRIKIM = 1024 * 1024;

class Baglanti extends EventEmitter {
  constructor(soket, istek) {
    super(); this.s = soket; this.istek = istek; this.acik = true; this.tampon = Buffer.alloc(0); this.parca = null; this.parcaTur = 0; this.sonPong = Date.now();
    soket.setNoDelay(true); soket.on('data', (d) => { try { this._veri(d); } catch { this.kapat(1002); } }); soket.on('close', () => this._bitti()); soket.on('error', () => this._bitti()); soket.on('end', () => this._bitti());
  }
  _bitti() { if (!this.acik) return; this.acik = false; this.s.destroy(); this.emit('kapandi'); }
  _veri(d) {
    this.tampon = this.tampon.length ? Buffer.concat([this.tampon, d]) : d; if (this.tampon.length > EN_BIRIKIM) { this.kapat(1009); return; }
    for (;;) {
      const t = this.tampon; if (t.length < 2) return; const son = t[0] & 128, tur = t[0] & 15, maske = t[1] & 128; let u = t[1] & 127, o = 2; if (t[0] & 112 || !maske) { this.kapat(1002); return; }
      if (u === 126) { if (t.length < 4) return; u = t.readUInt16BE(2); o = 4; } else if (u === 127) { if (t.length < 10) return; if (t.readUInt32BE(2)) { this.kapat(1009); return; } u = t.readUInt32BE(6); o = 10; } if (u > EN_BOY) { this.kapat(1009); return; } if (t.length < o + 4 + u) return;
      const m = t.subarray(o, o + 4), v = Buffer.from(t.subarray(o + 4, o + 4 + u)); for (let i = 0; i < u; i++) v[i] ^= m[i & 3]; this.tampon = t.subarray(o + 4 + u);
      if (tur >= 8) { if (!son || u > 125) { this.kapat(1002); return; } if (tur === 8) { this.kapat(u >= 2 ? v.readUInt16BE(0) : 1000); return; } if (tur === 9) this._yaz(10, v); else if (tur === 10) this.sonPong = Date.now(); continue; }
      if (tur === 0) { if (!this.parca) { this.kapat(1002); return; } this.parca.push(v); this.parcaBoy += u; if (this.parcaBoy > EN_BOY) { this.kapat(1009); return; } if (son) { const b = Buffer.concat(this.parca), k = this.parcaTur; this.parca = null; this._ileti(k, b); } continue; }
      if (tur !== 1 && tur !== 2) { this.kapat(1002); return; } if (!son) { this.parca = [v]; this.parcaTur = tur; this.parcaBoy = u; continue; } this._ileti(tur, v); if (!this.acik) return;
    }
  }
  _ileti(tur, v) { if (tur === 1) this.emit('metin', v.toString('utf8')); else this.emit('ikili', v); }
  _yaz(tur, v) {
    if (!this.acik || this.s.destroyed) return false; const u = v.length, b = u < 126 ? Buffer.allocUnsafe(2) : u < 65536 ? Buffer.allocUnsafe(4) : Buffer.allocUnsafe(10); b[0] = 128 | tur; if (u < 126) b[1] = u; else if (u < 65536) { b[1] = 126; b.writeUInt16BE(u, 2); } else { b[1] = 127; b.writeUInt32BE(0, 2); b.writeUInt32BE(u, 6); }
    /* yavaş alıcı: birikmişse atla (konum), çok birikmişse kopar */ if (this.s.writableLength > EN_BIRIKIM * 2) { this.kapat(1013); return false; } this.s.cork(); this.s.write(b); this.s.write(v); this.s.uncork(); return true;
  }
  get doygun() { return this.s.writableLength > 96 * 1024; }
  metin(m) { return this._yaz(1, Buffer.from(m, 'utf8')); }
  json(o) { return this.metin(JSON.stringify(o)); }
  ikili(b) { return this._yaz(2, b); }
  ping() { this._yaz(9, Buffer.alloc(0)); }
  kapat(kod = 1000, neden = '') { if (!this.acik) return; const n = Buffer.from(neden, 'utf8').subarray(0, 120), b = Buffer.alloc(2 + n.length); b.writeUInt16BE(kod >= 1000 && kod < 5000 && ![1005, 1006].includes(kod) ? kod : 1000, 0); n.copy(b, 2); this._yaz(8, b); this.acik = false; this.s.end(); setTimeout(() => this.s.destroy(), 800).unref(); this.emit('kapandi'); }
}
/** http sunucusuna takılır. yol: yalnız bu adres yükseltilir. */
function bagla(sunucu, yol, izin, gelen) {
  sunucu.on('upgrade', async (istek, soket, bas) => {
    if ((istek.url || '').split('?')[0] !== yol) return; const red = (k) => { soket.write(`HTTP/1.1 ${k}\r\nConnection: close\r\n\r\n`); soket.destroy(); }; soket.on('error', () => soket.destroy());
    const an = istek.headers['sec-websocket-key']; if (!an || istek.headers['sec-websocket-version'] !== '13' || !/^[A-Za-z0-9+/]{22}==$/.test(an)) { red('400 Bad Request'); return; }
    /* başka sitelerin sayfaları bu kapıyı kullanamaz */ const kaynak = istek.headers.origin; if (kaynak) { let h = ''; try { h = new URL(kaynak).host; } catch { /* bozuk */ } if (h !== istek.headers.host && h !== istek.headers['x-forwarded-host']) { red('403 Forbidden'); return; } }
    let kim; try { kim = await izin(istek); } catch { kim = null; } if (kim === null) { red('403 Forbidden'); return; } if (soket.destroyed) return;
    const k = crypto.createHash('sha1').update(an + GUID).digest('base64'); soket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${k}\r\n\r\n`); soket.setTimeout(0); const b = new Baglanti(soket, istek); gelen(b, kim); if (bas?.length) b._veri(bas);
  });
}
module.exports = { bagla, Baglanti };

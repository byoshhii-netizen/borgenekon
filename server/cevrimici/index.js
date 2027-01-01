/* ============================================================
   index.js — ÇEVRİMİÇİ KAPISI

   Var olan http sunucusuna takılır (Railway: server/index.js,
   yerel: sunucu.js). Oyuncunun kim olduğunu oyunun kendi hesap
   ucundan (/api/hesap) öğrenir; yönetim panelini /lulubadumdum
   adresinde açar.
   ============================================================ */
'use strict';
const path = require('path'), crypto = require('crypto'), http = require('http');
const { bagla } = require('./ws'), { Depo } = require('./depo'), { Oyun } = require('./oyun'), { Yonetim } = require('./yonetim'), { Muzik } = require('./muzik');
const YOL = '/cevrimici';

const ipAl = (istek) => { const x = String(istek.headers['x-forwarded-for'] ?? '').split(',').map((s) => s.trim()).filter(Boolean); return (process.env.RAILWAY_ENVIRONMENT && x.length ? x[x.length - 1] : istek.socket.remoteAddress) || ''; };

class Cevrimici {
  constructor(kok) { this.kok = kok; this.hazir = false; this.neden = 'Çevrimiçi açılıyor, birazdan dene.'; }
  async ac(sunucu, port) {
    /* tek anahtar: src/cevrimici/Acik.mjs */ if (!(await import('../../src/cevrimici/Acik.mjs')).ACIK) { this.neden = 'Çevrimiçi şimdilik kapalı.'; await this._yalnizPanel(); console.log('[çevrimiçi] kapalı, market paneli açık'); return; }
    this.port = port; bagla(sunucu, YOL, (i) => this._kim(i), (b, kim) => this.oyun.gir(b, kim)); const V = await import('../../src/cevrimici/Veri.mjs'), dene = async (n = 0) => {
      const d = new Depo(this.kok); try { await d.ac(); } catch (e) { this.neden = 'Kayıt sunucusuna ulaşılamıyor.'; console.error('[çevrimiçi] kapalı:', e.message); setTimeout(() => dene(n + 1), Math.min(60000, 4000 * (n + 1))).unref(); return; }
      this.depo = d; this.oyun = new Oyun(d, V); this.M = await import('../../src/market/MarketVeri.mjs'); this.muzik = new Muzik(d, this.kok); this.yonetim = new Yonetim(this.oyun, d, V, this.M, this.muzik); this.hazir = true; console.log('[çevrimiçi] açık');
    }; await dene();
  }
  /** Çevrimiçi kapalıyken yalnız kayıt ve yönetim paneli (market) çalışır. */
  async _yalnizPanel(n = 0) {
    const d = new Depo(this.kok); try { await d.ac(); } catch (e) { console.error('[market] kayıt açılamadı:', e.message); setTimeout(() => this._yalnizPanel(n + 1), Math.min(60000, 4000 * (n + 1))).unref(); return; }
    this.depo = d; this.M = await import('../../src/market/MarketVeri.mjs'); this.muzik = new Muzik(d, this.kok); this.yonetim = new Yonetim(null, d, null, this.M, this.muzik);
  }
  /** Bağlanan kim: hesabı varsa hesabı; hesap sistemi olmayan yerel sunucuda cihaz anahtarı. */
  async _kim(istek, kapaliyken = false) {
    if (!this.hazir && !kapaliyken) return null; const ip = ipAl(istek), h = await this._hesap(istek.headers.cookie ?? ''); if (h?.kullanici) return { id: 'h' + (h.kullanici.id ?? String(h.kullanici.kullaniciAdi).toLocaleLowerCase('tr')), ad: h.kullanici.kullaniciAdi, ip };
    if (h?.hesapAcik) return null; const a = new URL(istek.url, 'http://x').searchParams.get('c'); if (!a || !/^[a-f0-9]{32}$/.test(a)) return null; return { id: 'c' + crypto.createHash('sha256').update(a).digest('hex').slice(0, 24), ad: 'misafir', ip };
  }
  /** Oyunun kendi hesap ucuna, oyuncunun çereziyle sorulur. Ulaşılamazsa kapı açılmaz. */
  _hesap(cerez) {
    if (this.yerel) return Promise.resolve(null); return new Promise((ol, red) => { const r = http.get({ host: '127.0.0.1', port: this.port, path: '/api/hesap', headers: { cookie: cerez, accept: 'application/json' }, timeout: 5000 }, (c) => { let s = ''; c.setEncoding('utf8'); c.on('data', (d) => { s += d; if (s.length > 1e5) r.destroy(); }); c.on('end', () => { if (c.statusCode !== 200) { red(new Error('hesap ' + c.statusCode)); return; } try { ol(JSON.parse(s)); } catch (e) { red(e); } }); }); r.on('error', red); r.on('timeout', () => r.destroy(new Error('hesap zaman aşımı'))); });
  }
  /** http isteği: bizimse true döner. */
  isle(istek, cevap) {
    const yol = (istek.originalUrl ?? istek.url).split('?')[0]; if (yol === YOL + '/durum') { cevap.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); cevap.end(JSON.stringify(this.hazir ? { acik: true, oyuncu: [...this.oyun.L.values()].filter((p) => p.hazir).length, enCok: this.oyun.ayar.enCok, ad: this.oyun.ayar.ad } : { acik: false, neden: this.neden })); return true; }
    /* hile paneli: yalnız yöneticinin açtığı kişide çıkar */ if (yol === YOL + '/hile') { const v = (o) => { cevap.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); cevap.end(JSON.stringify(o)); }; this._kim(istek, true).then((k) => { if (!k || !this.depo) { v({ izin: false }); return; } const a = 'kisi:' + k.id, e = this.depo.al(a), t = Date.now(); if (!e || t - e.son > 600000 || e.ad !== k.ad) this.depo.yaz(a, { ad: k.ad, son: t }); v({ izin: !!this.depo.al('hile:' + k.id) }); }).catch(() => v({ izin: false })); return true; }
    if (yol === YOL + '/market') { cevap.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); cevap.end(JSON.stringify(this.M ? this.M.marketDuzelt(this.depo?.al('market')) : {})); return true; }
    if (yol === YOL + '/muzik') { cevap.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); cevap.end(JSON.stringify(this.muzik?.acik() ?? {})); return true; } if (yol.startsWith(YOL + '/muzik/')) { if (!this.muzik) { cevap.writeHead(503); cevap.end(); } else this.muzik.ver(istek, cevap, yol.slice((YOL + '/muzik/').length)); return true; }
    if (yol !== '/lulubadumdum' && !yol.startsWith('/lulubadumdum/')) return false; if (!this.yonetim) { cevap.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' }); cevap.end(this.neden); return true; } this.yonetim.isle(istek, cevap, yol, ipAl(istek)); return true;
  }
  async kapat() { if (!this.depo) return; this.hazir = false; this.oyun?.kapat(); await this.depo.kapat(); }
}
/** Tek satırla takılır: const cevrimici = kur(KOK); ...isle; ...ac(sunucu, PORT) */
const kur = (kok = path.join(__dirname, '..', '..')) => new Cevrimici(kok);
module.exports = { kur };

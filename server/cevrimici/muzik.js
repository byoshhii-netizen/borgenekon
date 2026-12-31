/* ============================================================
   muzik.js — MÜZİK DEPOSU

   Yönetim panelinden konan parçalar. Her yer (menü, nükleer …)
   için bir kayıt: kaynak, ses düzeyi, açık mı. Parçanın kendisi
   veritabanı varsa ayrı satırda, yoksa veri/muzik klasöründe durur.
   Bağlantıyla eklenen parça bir kez indirilir; oyuncular onu hep
   bu sunucudan dinler.
   ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), dns = require('dns').promises, net = require('net'), http = require('http'), https = require('https');
const YERLER = { menu: 'Ana menü', nukleer: 'Nükleer serpinti', saha: 'Sahada, sakinken', baskin: 'Baskın sırasında', esir: 'Esirken ve sürgünde', ihanet: 'Yönetim düşünce' };
const EN = 20 * 1024 * 1024;

/** İçeriğe bakarak tür; uzantıya ve sunucunun dediğine güvenilmez. */
function tur(b) {
  if (b.length < 1024) return null; const s = b.toString('latin1', 0, 12);
  if (s.startsWith('ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'audio/mpeg'; if (s.startsWith('OggS')) return 'audio/ogg'; if (s.startsWith('RIFF') && s.slice(8) === 'WAVE') return 'audio/wav'; if (s.slice(4, 8) === 'ftyp') return 'audio/mp4'; if (s.startsWith('fLaC')) return 'audio/flac'; return null;
}
/** Sunucunun kendi ağına çıkan adresler alınmaz. */
function icAdres(ip) {
  if (net.isIPv6(ip)) { const a = ip.toLowerCase(), m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(a); if (m) return icAdres(m[1]); return !/^[23]/.test(a) || a.startsWith('2001:db8') || a.startsWith('2002:') || a.startsWith('2001:0:') || a.startsWith('2001::'); }
  const [a, b, c] = ip.split('.').map(Number); return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || (b === 0 && c < 3))) || (a === 198 && (b === 18 || b === 19));
}
async function indir(adres, kalan = 4) {
  let u; try { u = new URL(adres); } catch { throw new Error('Bağlantı geçersiz.'); } if (!/^https?:$/.test(u.protocol) || u.username || u.password) throw new Error('Bağlantı http ya da https olmalı.');
  if (/(^|\.)(youtube\.com|youtu\.be|spotify\.com|soundcloud\.com)$/i.test(u.hostname)) throw new Error('Bu site parçayı dosya olarak vermiyor. Sonu .mp3 ya da .ogg olan doğrudan bir bağlantı gerekir.');
  const ad = u.hostname.replace(/^\[|\]$/g, ''), L = net.isIP(ad) ? [{ address: ad, family: net.isIP(ad) }] : await dns.lookup(ad, { all: true }).catch(() => { throw new Error('Site bulunamadı.'); }); if (!L.length || L.some((q) => icAdres(q.address))) throw new Error('Bu adrese gidilemez.');
  /* bakılan adrese bağlanılır: iki sorgu arasında adres değiştirilemez */ const q = L[0];
  return new Promise((ol, red) => {
    const r = (u.protocol === 'https:' ? https : http).get(u, { timeout: 15000, headers: { 'user-agent': 'Borgenekon', accept: 'audio/*' }, lookup: (h, o, g) => (o?.all ? g(null, [q]) : g(null, q.address, q.family)) }, (c) => {
      if (c.statusCode >= 300 && c.statusCode < 400 && c.headers.location) { c.resume(); if (!kalan) { red(new Error('Bağlantı çok fazla yönlendiriyor.')); return; } indir(new URL(c.headers.location, u).href, kalan - 1).then(ol, red); return; }
      if (c.statusCode !== 200) { c.resume(); red(new Error(`Site dosyayı vermedi (${c.statusCode}).`)); return; } const P = []; let n = 0; c.on('data', (d) => { n += d.length; if (n > EN) { r.destroy(); red(new Error('Dosya 20 MB sınırını aşıyor.')); return; } P.push(d); }); c.on('end', () => ol(Buffer.concat(P))); c.on('error', red);
    }); const son = setTimeout(() => r.destroy(new Error('Dosya zamanında inmedi.')), 90000); r.on('close', () => clearTimeout(son)); r.on('timeout', () => r.destroy(new Error('Site yanıt vermedi.'))); r.on('error', (e) => red(new Error(/Site|Dosya/.test(e.message) ? e.message : 'Siteye ulaşılamadı.')));
  });
}

class Muzik {
  constructor(depo, kok) { this.d = depo; this.dizin = path.join(kok, 'veri', 'muzik'); this.bellek = new Map(); }
  get ayar() { return this.d.al('muzik') ?? {}; }
  /** Herkese giden kısa döküm. */
  acik() { const o = {}; for (const [k, v] of Object.entries(this.ayar)) if (YERLER[k]) o[k] = { s: v.ses ?? 1, k: v.kapali ? 1 : 0, v: v.surum ?? null }; return o; }
  panel() { const A = this.ayar; return { L: Object.entries(YERLER).map(([k, ad]) => ({ k, ad, ses: 1, kapali: false, ...(A[k] ?? {}) })) }; }
  _yaz(k, o) { const A = { ...this.ayar }; A[k] = { ...(A[k] ?? {}), ...o }; this.d.yaz('muzik', A); }
  ayarla(k, v) { if (!Object.hasOwn(YERLER, k)) throw new Error('Böyle bir yer yok.'); const o = {}; if (v.ses !== undefined) { const s = Number(v.ses); if (!Number.isFinite(s)) throw new Error('Ses düzeyi geçersiz.'); o.ses = Math.max(0, Math.min(3, s)); } if (v.kapali !== undefined) o.kapali = !!v.kapali; this._yaz(k, o); }
  async koy(k, b, ad) {
    if (!Object.hasOwn(YERLER, k)) throw new Error('Böyle bir yer yok.'); if (b.length > EN) throw new Error('Dosya 20 MB sınırını aşıyor.'); const t = tur(b); if (!t) throw new Error('Bu bir ses dosyası değil (mp3, ogg, wav, m4a, flac olur).');
    if (this.d.havuz) { await this.d.havuz.query('CREATE TABLE IF NOT EXISTS muzik (yer text PRIMARY KEY, tur text NOT NULL, veri bytea NOT NULL)'); await this.d.havuz.query('INSERT INTO muzik (yer, tur, veri) VALUES ($1, $2, $3) ON CONFLICT (yer) DO UPDATE SET tur = $2, veri = $3', [k, t, b]); } else { fs.mkdirSync(this.dizin, { recursive: true }); fs.writeFileSync(path.join(this.dizin, k), b); }
    this.bellek.set(k, b); this._yaz(k, { surum: Date.now().toString(36), tur: t, dosya: String(ad ?? '').slice(0, 120), boy: b.length, kapali: false }); await this.d.bosalt();
  }
  async linkten(k, adres) { if (!Object.hasOwn(YERLER, k)) throw new Error('Böyle bir yer yok.'); const b = await indir(String(adres ?? '').trim().slice(0, 2000)); await this.koy(k, b, decodeURIComponent(new URL(adres).pathname.split('/').pop() || 'bağlantı')); }
  async sil(k) { if (!Object.hasOwn(YERLER, k)) throw new Error('Böyle bir yer yok.'); this.bellek.delete(k); if (this.d.havuz) await this.d.havuz.query('DELETE FROM muzik WHERE yer = $1', [k]).catch(() => {}); else try { fs.unlinkSync(path.join(this.dizin, k)); } catch { /* yok */ } const A = { ...this.ayar }; if (A[k]) { const { ses, kapali } = A[k]; A[k] = { ses, kapali }; } this.d.yaz('muzik', A); await this.d.bosalt(); }
  async _al(k) { let b = this.bellek.get(k); if (b) return b; if (this.d.havuz) { const r = await this.d.havuz.query('SELECT veri FROM muzik WHERE yer = $1', [k]); b = r.rows[0]?.veri; } else try { b = fs.readFileSync(path.join(this.dizin, k)); } catch { /* yok */ } if (b) this.bellek.set(k, b); return b ?? null; }
  /** Parçayı aralıklı okumayla verir. */
  async ver(i, c, k) {
    try {
      const A = Object.hasOwn(YERLER, k) ? this.ayar[k] : null, b = A?.surum ? await this._al(k) : null; if (!b) { c.writeHead(404); c.end(); return; }
      const H = { 'Content-Type': A.tur, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' }, m = /^bytes=(\d*)-(\d*)$/.exec(i.headers.range ?? ''); let a = 0, z = b.length - 1, kod = 200;
      if (m && (m[1] || m[2])) { if (m[1]) { a = +m[1]; if (m[2]) z = Math.min(z, +m[2]); } else a = Math.max(0, b.length - +m[2]); if (a > z) { c.writeHead(416, { 'Content-Range': `bytes */${b.length}` }); c.end(); return; } kod = 206; H['Content-Range'] = `bytes ${a}-${z}/${b.length}`; } H['Content-Length'] = z - a + 1; c.writeHead(kod, H); c.end(i.method === 'HEAD' ? undefined : b.subarray(a, z + 1));
    } catch (e) { console.error('[müzik]', e.message); if (!c.headersSent) c.writeHead(500); c.end(); }
  }
}
module.exports = { Muzik, EN, icAdres };

/* ============================================================
   depo.js — ÇEVRİMİÇİ KAYITLAR

   DATABASE_URL varsa PostgreSQL'de tek tablo (anahtar → belge);
   yoksa veri/cevrimici.json dosyası. Yazmalar biriktirilir.
   ============================================================ */
'use strict';
const fs = require('fs'), path = require('path');

class Depo {
  constructor(kok) { this.dosya = path.join(kok, 'veri', 'cevrimici.json'); this.m = new Map(); this.kirli = new Set(); this.havuz = null; this.t = null; }
  async ac() {
    const url = process.env.DATABASE_URL; if (url) try { const { Pool } = require('pg'), ic = /\.railway\.internal|localhost|127\.0\.0\.1/.test(url), tls = process.env.PGSSLMODE; this.havuz = new Pool({ connectionString: url, max: 3, ssl: tls === 'disable' || (!tls && ic) ? false : { rejectUnauthorized: false } }); await this.havuz.query('CREATE TABLE IF NOT EXISTS cevrimici (anahtar text PRIMARY KEY, veri jsonb NOT NULL, guncel timestamptz NOT NULL DEFAULT now())'); const r = await this.havuz.query('SELECT anahtar, veri FROM cevrimici'); for (const s of r.rows) this.m.set(s.anahtar, s.veri); console.log(`[çevrimiçi] veritabanı açık, ${this.m.size} kayıt`); } catch (e) { /* veritabanı varken ona ulaşılamazsa BOŞ kayıtla açılmaz: yoksa ilk şifre yeniden geçerli olurdu */ await this.havuz?.end().catch(() => {}); this.havuz = null; throw e; }
    if (!url) try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(this.dosya, 'utf8')))) this.m.set(k, v); } catch (e) { if (e.code !== 'ENOENT') throw e; /* ilk açılış */ }
    this.t = setInterval(() => this.bosalt().catch(() => {}), 4000); this.t.unref(); return this;
  }
  al(k) { return this.m.get(k); }
  yaz(k, v) { this.m.set(k, v); this.kirli.add(k); }
  sil(k) { this.m.delete(k); this.kirli.add(k); }
  *hepsi(on) { for (const [k, v] of this.m) if (k.startsWith(on)) yield [k.slice(on.length), v]; }
  async bosalt() {
    if (!this.kirli.size || this._surer) return; this._surer = true; const L = [...this.kirli]; this.kirli.clear();
    try {
      if (this.havuz) for (const k of L) { if (this.m.has(k)) await this.havuz.query('INSERT INTO cevrimici (anahtar, veri, guncel) VALUES ($1, $2, now()) ON CONFLICT (anahtar) DO UPDATE SET veri = $2, guncel = now()', [k, JSON.stringify(this.m.get(k))]); else await this.havuz.query('DELETE FROM cevrimici WHERE anahtar = $1', [k]); }
      else { fs.mkdirSync(path.dirname(this.dosya), { recursive: true }); const g = this.dosya + '.yeni'; fs.writeFileSync(g, JSON.stringify(Object.fromEntries(this.m)), { mode: 0o600 }); fs.renameSync(g, this.dosya); }
    } catch (e) { for (const k of L) this.kirli.add(k); console.error('[çevrimiçi] kayıt yazılamadı:', e.message); } finally { this._surer = false; }
  }
  async kapat() { clearInterval(this.t); await this.bosalt(); await this.havuz?.end().catch(() => {}); }
}
module.exports = { Depo };

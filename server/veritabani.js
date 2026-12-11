/* ============================================================
   BORGENEKON — PostgreSQL bağlantısı ve tablo göçleri

   Railway, veritabanını DATABASE_URL ortam değişkeni ile verir.
   Değişken yoksa sunucu "veritabanısız kip"te açılır: oyun yine
   servis edilir, yalnızca hesap uç noktaları 503 döner. Böylece
   yerelde veritabanı kurmadan da çalıştırabilirsin.
   ============================================================ */

'use strict';

const { Pool } = require('pg');

let havuz = null;
let hazirSozu = null;

/** Railway'in iç ağı TLS istemez; dışarıdan bağlanırken gerekir. */
function sslAyari(url) {
  const mod = (process.env.PGSSLMODE || '').toLowerCase();
  if (mod === 'disable') return false;
  if (mod === 'require' || mod === 'no-verify') return { rejectUnauthorized: false };
  if (/localhost|127\.0\.0\.1|\.railway\.internal/i.test(url)) return false;
  return { rejectUnauthorized: false };
}

function baglantiVarMi() {
  return !!process.env.DATABASE_URL;
}

function havuzuAl() {
  if (!baglantiVarMi()) return null;
  if (havuz) return havuz;
  const url = process.env.DATABASE_URL;
  havuz = new Pool({
    connectionString: url,
    ssl: sslAyari(url),
    max: Number(process.env.PG_HAVUZ) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });
  havuz.on('error', (e) => console.error('[vt] havuz hatası:', e.message));
  return havuz;
}

/** Tek sorgu. Veritabanı yoksa açıklayıcı hata fırlatır. */
async function sorgu(metin, parametreler = []) {
  const h = havuzuAl();
  if (!h) {
    const e = new Error('VERITABANI_YOK');
    e.kod = 'VERITABANI_YOK';
    throw e;
  }
  return h.query(metin, parametreler);
}

/** Bir işlemi tek transaction içinde çalıştırır. */
async function islem(geriCagri) {
  const h = havuzuAl();
  if (!h) {
    const e = new Error('VERITABANI_YOK');
    e.kod = 'VERITABANI_YOK';
    throw e;
  }
  const istemci = await h.connect();
  try {
    await istemci.query('BEGIN');
    const sonuc = await geriCagri(istemci);
    await istemci.query('COMMIT');
    return sonuc;
  } catch (e) {
    try { await istemci.query('ROLLBACK'); } catch { /* yoksay */ }
    throw e;
  } finally {
    istemci.release();
  }
}

/* ------------------------------------------------------------
   Göçler — her açılışta çalışır, varsa dokunmaz
   ------------------------------------------------------------ */
const GOCLER = [
  `CREATE TABLE IF NOT EXISTS kullanicilar (
     id            BIGSERIAL PRIMARY KEY,
     kullanici_adi TEXT        NOT NULL,
     ad_kucuk      TEXT        NOT NULL UNIQUE,
     sifre_hash    TEXT        NOT NULL,
     olusturma     TIMESTAMPTZ NOT NULL DEFAULT now(),
     son_giris     TIMESTAMPTZ
   )`,

  `CREATE TABLE IF NOT EXISTS oturumlar (
     id            BIGSERIAL PRIMARY KEY,
     kullanici_id  BIGINT      NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
     jeton_hash    TEXT        NOT NULL UNIQUE,
     olusturma     TIMESTAMPTZ NOT NULL DEFAULT now(),
     son_kullanim  TIMESTAMPTZ NOT NULL DEFAULT now(),
     bitis         TIMESTAMPTZ NOT NULL,
     tarayici      TEXT
   )`,

  `CREATE INDEX IF NOT EXISTS oturum_kullanici_dizini ON oturumlar(kullanici_id)`,
  `CREATE INDEX IF NOT EXISTS oturum_bitis_dizini ON oturumlar(bitis)`,

  `CREATE TABLE IF NOT EXISTS ilerlemeler (
     kullanici_id BIGINT      PRIMARY KEY REFERENCES kullanicilar(id) ON DELETE CASCADE,
     kunye        JSONB       NOT NULL DEFAULT '{}'::jsonb,
     ayarlar      JSONB       NOT NULL DEFAULT '{}'::jsonb,
     surum        INTEGER     NOT NULL DEFAULT 0,
     guncelleme   TIMESTAMPTZ NOT NULL DEFAULT now()
   )`
];

async function gocleriUygula() {
  if (!baglantiVarMi()) {
    console.warn('[vt] DATABASE_URL tanımlı değil — hesap sistemi kapalı, oyun misafir kipinde çalışacak.');
    return false;
  }
  for (const g of GOCLER) await sorgu(g);
  // süresi dolmuş oturumları temizle
  await sorgu('DELETE FROM oturumlar WHERE bitis < now()');
  console.log('[vt] veritabanı hazır.');
  return true;
}

/** Açılışta bir kez; aynı anda birden çok çağrı gelirse tek sefer çalışır. */
function hazirla() {
  if (!hazirSozu) hazirSozu = gocleriUygula();
  return hazirSozu;
}

async function kapat() {
  if (havuz) { await havuz.end(); havuz = null; }
}

module.exports = { sorgu, islem, hazirla, kapat, baglantiVarMi };

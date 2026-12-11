/* ============================================================
   BORGENEKON — kimlik doğrulama

   · Şifreler bcrypt ile hash'lenir, hiçbir yerde açık tutulmaz.
   · Oturum jetonu 32 rastgele bayttır; veritabanında yalnızca
     SHA-256 özeti durur, çerezde asıl jeton bulunur. Veritabanı
     sızsa bile jetonlar kullanılamaz.
   · Çerez httpOnly + SameSite=Lax; üretimde Secure.
   · "Çıkış yapmadıkça açık kalsın" isteği için ömür uzun
     tutulur, her kullanımda tazelenir.
   ============================================================ */

'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const vt = require('./veritabani');

const CEREZ = 'borgenekon_oturum';
const OTURUM_GUN = Number(process.env.OTURUM_GUN) || 180;
const BCRYPT_TUR = Number(process.env.BCRYPT_TUR) || 11;

/* ---------------- doğrulama kuralları ---------------- */
const AD_DESENI = /^[a-zA-Z0-9_]{3,20}$/;

function kullaniciAdiKontrol(ad) {
  if (typeof ad !== 'string') return 'Kullanıcı adı gerekli.';
  const t = ad.trim();
  if (!AD_DESENI.test(t)) {
    return 'Kullanıcı adı 3-20 karakter olmalı; yalnızca harf, rakam ve alt çizgi kullanılabilir.';
  }
  return null;
}

function sifreKontrol(sifre) {
  if (typeof sifre !== 'string') return 'Şifre gerekli.';
  if (sifre.length < 8) return 'Şifre en az 8 karakter olmalı.';
  if (sifre.length > 200) return 'Şifre çok uzun.';
  if (!/[a-zA-Z]/.test(sifre) || !/[0-9]/.test(sifre)) {
    return 'Şifre en az bir harf ve bir rakam içermeli.';
  }
  return null;
}

/* Var olmayan kullanıcı için karşılaştırılacak gerçek bir hash.
   Bir kez üretilir, sonra önbellekten verilir. */
let _sahteHashSozu = null;
function sahteHash() {
  if (!_sahteHashSozu) _sahteHashSozu = bcrypt.hash('borgenekon-bos-hesap', BCRYPT_TUR);
  return _sahteHashSozu;
}

/* ---------------- jeton ---------------- */
function jetonUret() {
  return crypto.randomBytes(32).toString('base64url');
}
function jetonOzeti(jeton) {
  return crypto.createHash('sha256').update(jeton).digest('hex');
}

/* ---------------- çerez ---------------- */
function uretimMi() {
  return process.env.NODE_ENV === 'production' || !!process.env.RAILWAY_ENVIRONMENT;
}

function cerezYaz(cevap, jeton) {
  cevap.cookie(CEREZ, jeton, {
    httpOnly: true,
    sameSite: 'lax',
    secure: uretimMi(),
    maxAge: OTURUM_GUN * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

function cerezSil(cevap) {
  cevap.clearCookie(CEREZ, { httpOnly: true, sameSite: 'lax', secure: uretimMi(), path: '/' });
}

/* ---------------- hesap işlemleri ---------------- */
async function kullaniciOlustur(kullaniciAdi, sifre, tarayici) {
  const ad = kullaniciAdi.trim();
  const hash = await bcrypt.hash(sifre, BCRYPT_TUR);
  return vt.islem(async (ist) => {
    const varMi = await ist.query(
      'SELECT 1 FROM kullanicilar WHERE ad_kucuk = $1', [ad.toLowerCase()]
    );
    if (varMi.rowCount) {
      const e = new Error('AD_ALINMIS');
      e.kod = 'AD_ALINMIS';
      throw e;
    }
    const k = await ist.query(
      `INSERT INTO kullanicilar (kullanici_adi, ad_kucuk, sifre_hash, son_giris)
       VALUES ($1, $2, $3, now())
       RETURNING id, kullanici_adi, olusturma`,
      [ad, ad.toLowerCase(), hash]
    );
    await ist.query('INSERT INTO ilerlemeler (kullanici_id) VALUES ($1)', [k.rows[0].id]);
    const jeton = await oturumAc(ist, k.rows[0].id, tarayici);
    return { kullanici: k.rows[0], jeton };
  });
}

async function girisDogrula(kullaniciAdi, sifre, tarayici) {
  const ad = String(kullaniciAdi || '').trim().toLowerCase();
  const sonuc = await vt.sorgu(
    'SELECT id, kullanici_adi, sifre_hash, olusturma FROM kullanicilar WHERE ad_kucuk = $1',
    [ad]
  );
  const satir = sonuc.rows[0];
  /* Kullanıcı yoksa da bcrypt çalıştır: "bu ad var mı" bilgisi
     cevap süresinden sızmasın. */
  const hash = satir ? satir.sifre_hash : await sahteHash();
  const uydu = await bcrypt.compare(String(sifre || ''), hash).catch(() => false);
  if (!satir || !uydu) return null;

  const jeton = await vt.islem(async (ist) => {
    await ist.query('UPDATE kullanicilar SET son_giris = now() WHERE id = $1', [satir.id]);
    return oturumAc(ist, satir.id, tarayici);
  });
  return {
    kullanici: { id: satir.id, kullanici_adi: satir.kullanici_adi, olusturma: satir.olusturma },
    jeton
  };
}

async function oturumAc(ist, kullaniciId, tarayici) {
  const jeton = jetonUret();
  await ist.query(
    `INSERT INTO oturumlar (kullanici_id, jeton_hash, bitis, tarayici)
     VALUES ($1, $2, now() + ($3 || ' days')::interval, $4)`,
    [kullaniciId, jetonOzeti(jeton), String(OTURUM_GUN), (tarayici || '').slice(0, 200)]
  );
  return jeton;
}

/** Çerezdeki jetondan kullanıcıyı bulur; yoksa null. */
async function oturumdanKullanici(jeton) {
  if (!jeton) return null;
  const sonuc = await vt.sorgu(
    `SELECT o.id AS oturum_id, k.id, k.kullanici_adi, k.olusturma, k.son_giris
       FROM oturumlar o
       JOIN kullanicilar k ON k.id = o.kullanici_id
      WHERE o.jeton_hash = $1 AND o.bitis > now()`,
    [jetonOzeti(jeton)]
  );
  const s = sonuc.rows[0];
  if (!s) return null;
  // kullanıldıkça ömrü tazelensin
  vt.sorgu(
    `UPDATE oturumlar
        SET son_kullanim = now(), bitis = now() + ($2 || ' days')::interval
      WHERE id = $1`,
    [s.oturum_id, String(OTURUM_GUN)]
  ).catch(() => { /* tazeleme başarısız olsa da oturum geçerli */ });
  return {
    oturumId: s.oturum_id,
    id: s.id,
    kullaniciAdi: s.kullanici_adi,
    olusturma: s.olusturma,
    sonGiris: s.son_giris
  };
}

async function oturumKapat(jeton) {
  if (!jeton) return;
  await vt.sorgu('DELETE FROM oturumlar WHERE jeton_hash = $1', [jetonOzeti(jeton)]);
}

async function tumOturumlariKapat(kullaniciId) {
  await vt.sorgu('DELETE FROM oturumlar WHERE kullanici_id = $1', [kullaniciId]);
}

async function sifreDegistir(kullaniciId, eskiSifre, yeniSifre) {
  const s = await vt.sorgu('SELECT sifre_hash FROM kullanicilar WHERE id = $1', [kullaniciId]);
  if (!s.rowCount) return 'KULLANICI_YOK';
  const uydu = await bcrypt.compare(String(eskiSifre || ''), s.rows[0].sifre_hash).catch(() => false);
  if (!uydu) return 'SIFRE_YANLIS';
  const hash = await bcrypt.hash(yeniSifre, BCRYPT_TUR);
  await vt.sorgu('UPDATE kullanicilar SET sifre_hash = $1 WHERE id = $2', [hash, kullaniciId]);
  return null;
}

async function sifreDogruMu(kullaniciId, sifre) {
  const s = await vt.sorgu('SELECT sifre_hash FROM kullanicilar WHERE id = $1', [kullaniciId]);
  if (!s.rowCount) return false;
  return bcrypt.compare(String(sifre || ''), s.rows[0].sifre_hash).catch(() => false);
}

async function hesabiSil(kullaniciId) {
  // oturumlar ve ilerleme ON DELETE CASCADE ile gider
  await vt.sorgu('DELETE FROM kullanicilar WHERE id = $1', [kullaniciId]);
}

module.exports = {
  CEREZ,
  kullaniciAdiKontrol,
  sifreKontrol,
  cerezYaz,
  cerezSil,
  kullaniciOlustur,
  girisDogrula,
  oturumdanKullanici,
  oturumKapat,
  tumOturumlariKapat,
  sifreDegistir,
  sifreDogruMu,
  hesabiSil
};

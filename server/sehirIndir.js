/* ============================================================
   sehirIndir.js — GERÇEK ŞEHİR HARİTALARINI İNDİRİR

   Samsun (OMÜ–Canik) ve Murmansk'ın gerçek haritası:
     · yapı, sokak, kıyı, park, su, sokak adı : OpenStreetMap
     · haritada çizilmemiş evler              : Microsoft Building
                                                Footprints
     · tepeler ve yokuşlar                    : Terrain Tiles
   Oyun ilk açıldığında bir kez, arka planda iner; sonuç
   assets/sehir/<ad>.json dosyasına yazılır ve bir daha inmez.
   Yeniden indirmek için o dosyayı silmek yeter.

   İşin kendisi src/sehir/HaritaCekirdek.cjs dosyasındadır; burası
   ağı, dosyayı ve uydu izlerini sağlar.

   Harita verisi © OpenStreetMap katkıcıları (ODbL).
   Dış bağımlılık yoktur; yalnız Node.js çekirdeği.
   ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https'), zlib = require('zlib'), readline = require('readline');

const { SURUM, izdusum, donustur, hazirla, bekle } = require('../src/sehir/HaritaCekirdek.cjs');
const DIZIN = path.join(__dirname, '..', 'assets', 'sehir');
/* liste adresi zamanla değişiyor: güncel olanı projenin kendi sayfasından okunur */
const MS_SAYFA = 'https://raw.githubusercontent.com/microsoft/GlobalMLBuildingFootprints/main/README.md', MS_YEDEK = 'https://bfppub.blob.core.windows.net/%24web/2026-11-12/dataset-links.csv';
const durum = { calisiyor: false, sehir: '', asama: '', oran: 0, hata: '' };

/* ---------------- ağ ---------------- */
function istek(url, { govde = null, sure = 240000, akis = false, kalan = 5 } = {}) {
  return new Promise((tamam, hata) => {
    const u = new URL(url), r = https.request(u, { method: govde ? 'POST' : 'GET', headers: { 'User-Agent': 'BORGENEKON-oyun/2.6 (tek kullanici, harita bir kez iner)', Accept: '*/*', ...(govde ? { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(govde) } : {}) } }, (c) => {
      if (c.statusCode >= 300 && c.statusCode < 400 && c.headers.location && kalan > 0) { c.resume(); istek(new URL(c.headers.location, u).href, { govde, sure, akis, kalan: kalan - 1 }).then(tamam, hata); return; }
      if (c.statusCode !== 200) { c.resume(); hata(new Error('HTTP ' + c.statusCode + ' ' + u.host)); return; }
      if (akis) { tamam(c); return; }
      const p = []; c.on('data', (d) => p.push(d)); c.on('end', () => tamam(Buffer.concat(p))); c.on('error', hata);
    });
    r.setTimeout(sure, () => r.destroy(new Error('zaman aşımı ' + u.host))); r.on('error', hata); if (govde) r.write(govde); r.end();
  });
}

/* ---------------- Microsoft yapı izleri ---------------- */
async function msIndir(B, iz) {
  const Z = 9, n = 2 ** Z, Q = new Set(), U = B.ulke === 'tr' ? 'Turkey' : 'Russia';
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 6; j++) { const [la, lo] = iz.geri(B.xMin + (B.xMax - B.xMin) * i / 12, iz.zMin + (iz.zMax - iz.zMin) * j / 6), s = Math.sin(la * Math.PI / 180), X = Math.floor((lo + 180) / 360 * n), Y = Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n); let q = ''; for (let b = Z - 1; b >= 0; b--) q += ((X >> b) & 1) + ((Y >> b) & 1) * 2; Q.add(q); }
  let adres = MS_YEDEK; try { const a = (await istek(MS_SAYFA, { sure: 30000 })).toString().match(/https:\/\/[^\s)>"`]*dataset-links\.csv/g) ?? []; adres = a.sort((p, q) => (q.match(/\d{4}-\d\d-\d\d/)?.[0] ?? '').localeCompare(p.match(/\d{4}-\d\d-\d\d/)?.[0] ?? ''))[0] ?? adres; } catch { /* yedek adres */ }
  const L = (await istek(adres, { sure: 90000 })).toString().split('\n').map((s) => s.trim().split(',')).filter((s) => s.length > 3 && s[0].startsWith(U) && Q.has(s[1])), R = [];
  for (const [i, s] of L.entries()) {
    durum.asama = `haritada eksik evler ${i + 1}/${L.length}`; const c = await istek(s[2], { akis: true, sure: 120000 }), rl = readline.createInterface({ input: c.pipe(zlib.createGunzip()), crlfDelay: Infinity });
    for await (const t of rl) { const k = t.indexOf('[[['); if (k < 0) continue; const e = t.indexOf(',', k), lo = +t.slice(k + 3, e), la = parseFloat(t.slice(e + 1)); const [x, z] = iz.dunya(la, lo); if (x < B.xMin || x > B.xMax || z < iz.zMin || z > iz.zMax) continue; try { const g = JSON.parse(t); R.push({ h: g.properties?.height ?? -1, P: g.geometry.coordinates[0].map(([o, a]) => iz.dunya(a, o)) }); } catch { /* bozuk satır */ } }
  }
  return R;
}

/* ---------------- sıra ---------------- */
const dosya = (k) => path.join(DIZIN, k + '.json');
function hazirMi(k) { try { const f = fs.openSync(dosya(k), 'r'), b = Buffer.alloc(24); fs.readSync(f, b, 0, 24, 0); fs.closeSync(f); return b.toString().includes('"surum":' + SURUM); } catch { return false; } }
async function indir({ sessiz = false } = {}) {
  if (durum.calisiyor) return; const B = JSON.parse(fs.readFileSync(path.join(DIZIN, 'bolgeler.json'), 'utf8')), L = Object.keys(B).filter((k) => !hazirMi(k)); if (!L.length) return; durum.calisiyor = true; durum.hata = '';
  const yaz = (s) => { if (!sessiz) console.log('  [harita] ' + s); };
  for (const k of L) {
    try {
      durum.sehir = B[k].ad; yaz(`${B[k].ad} haritası indiriliyor (bir kez iner, birkaç dakika sürer; oyunu oynayabilirsin)`); const sa = setInterval(() => yaz(`${B[k].ad}: ${durum.asama}  %${Math.round(durum.oran * 100)}`), 15000);
      try {
        const s = await hazirla(B[k], { getir: istek, coz: (v) => zlib.inflateSync(v), durum, uydu: msIndir, yaz }); fs.writeFileSync(dosya(k) + '.yeni', JSON.stringify(s)); fs.renameSync(dosya(k) + '.yeni', dosya(k)); yaz(`${B[k].ad} hazır: ${s.sayim.osm} haritadan, ${s.sayim.uydu} uydudan, ${s.sayim.dolgu} tamamlanan yapı`);
      } finally { clearInterval(sa); }
    } catch (e) { durum.hata = B[k].ad + ': ' + e.message; yaz(`${B[k].ad} indirilemedi (${e.message}). İnternet bağlantısını kontrol et; oyunu bir dahaki açışında yeniden dener.`); }
  }
  durum.calisiyor = false; durum.asama = '';
}
module.exports = { indir, durum, donustur, izdusum, hazirMi };
if (require.main === module) indir().then(() => process.exit(0));

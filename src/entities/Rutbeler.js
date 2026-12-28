/* ============================================================
   Rutbeler.js — ERDEN ALBAYA

   On sekiz rütbe. Asker sicil puanıyla ilerler: düşman, hizmet
   süresi, dayandığı baskın, kurtardığı arkadaş, aldığı yara.
     kendiliğinden  puanı iyice aşıp bekleme süresini doldurunca
     senin elinle   yanına git, F, "Rütbesini yükselt". Sicili
                    tutmazsa Genelkurmay geri çevirir.
   Art arda terfi olmaz: her rütbenin bir bekleme süresi vardır.
   Rütbe arttıkça isabet, can ve kılık düzelir; kılık birkaç
   dakika sonra değişir.
   ============================================================ */
import { kistir, rastgeleSec } from '../core/Utils.js';

/* p: gereken sicil puanı, b: önceki rütbede geçmesi gereken süre (sn), g: garnizonun ilk dağılımındaki ağırlık, s: sınıf (0 er, 1 uzman, 2 astsubay, 3 subay) */
export const RUTBELER = [
  { anahtar: 'er', kisa: 'ER', ad: 'ER', s: 0, p: 0, b: 0, g: 46 }, { anahtar: 'onbasi', kisa: 'ONB.', ad: 'ONBAŞI', s: 0, p: 45, b: 120, g: 24 }, { anahtar: 'cavus', kisa: 'ÇVŞ.', ad: 'ÇAVUŞ', s: 0, p: 110, b: 180, g: 13 },
  { anahtar: 'uzmanOnb', kisa: 'UZM. ONB.', ad: 'UZMAN ONBAŞI', s: 1, p: 190, b: 220, g: 6 }, { anahtar: 'uzmanCvs', kisa: 'UZM. ÇVŞ.', ad: 'UZMAN ÇAVUŞ', s: 1, p: 285, b: 260, g: 5 },
  { anahtar: 'astsubay', kisa: 'ASTSB. ÇVŞ.', ad: 'ASTSUBAY ÇAVUŞ', s: 2, p: 400, b: 300, g: 3 }, { anahtar: 'astsbKC', kisa: 'ASTSB. KD. ÇVŞ.', ad: 'ASTSUBAY KIDEMLİ ÇAVUŞ', s: 2, p: 530, b: 330, g: 0 }, { anahtar: 'astsbUC', kisa: 'ASTSB. ÜÇVŞ.', ad: 'ASTSUBAY ÜSTÇAVUŞ', s: 2, p: 680, b: 360, g: 0 }, { anahtar: 'astsbKU', kisa: 'ASTSB. KD. ÜÇVŞ.', ad: 'ASTSUBAY KIDEMLİ ÜSTÇAVUŞ', s: 2, p: 850, b: 390, g: 0 }, { anahtar: 'astsbBC', kisa: 'ASTSB. BÇVŞ.', ad: 'ASTSUBAY BAŞÇAVUŞ', s: 2, p: 1040, b: 420, g: 0 }, { anahtar: 'astsbKB', kisa: 'ASTSB. KD. BÇVŞ.', ad: 'ASTSUBAY KIDEMLİ BAŞÇAVUŞ', s: 2, p: 1250, b: 450, g: 0 },
  { anahtar: 'astegmen', kisa: 'ASTĞM.', ad: 'ASTEĞMEN', s: 3, p: 1480, b: 480, g: 1 }, { anahtar: 'tegmen', kisa: 'TĞM.', ad: 'TEĞMEN', s: 3, p: 1740, b: 510, g: 0 }, { anahtar: 'ustegmen', kisa: 'ÜTĞM.', ad: 'ÜSTEĞMEN', s: 3, p: 2030, b: 540, g: 0 }, { anahtar: 'yuzbasi', kisa: 'YZB.', ad: 'YÜZBAŞI', s: 3, p: 2350, b: 600, g: 0 }, { anahtar: 'binbasi', kisa: 'BNB.', ad: 'BİNBAŞI', s: 3, p: 2700, b: 660, g: 0 }, { anahtar: 'yarbay', kisa: 'YB.', ad: 'YARBAY', s: 3, p: 3100, b: 720, g: 0 }, { anahtar: 'albay', kisa: 'ALB.', ad: 'ALBAY', s: 3, p: 3550, b: 800, g: 0 }
].map((r, i) => ({ ...r, sira: i + 1, agirlik: r.g }));
export const SINIFLAR = ['Erbaş ve er', 'Uzman erbaş', 'Astsubay', 'Subay'];
const PUAN = { oldurme: 14, dakika: 3.5, baskin: 9, kurtarma: 24, yara: 12, zirhli: 60 };

export const yeniSicil = (r) => ({ oldurme: 0, sure: 0, baskin: 0, kurtarma: 0, yara: 0, zirhli: 0, ek: r?.p ?? 0, son: 0, red: 0, say: 0 });
export const sicilPuani = (a) => { const s = a.sicil; return Math.round(s.ek + s.oldurme * PUAN.oldurme + s.sure / 60 * PUAN.dakika + s.baskin * PUAN.baskin + s.kurtarma * PUAN.kurtarma + s.yara * PUAN.yara + s.zirhli * PUAN.zirhli); };
export const sonrakiRutbe = (a) => RUTBELER[(a.kimlik?.rutbe?.sira ?? 1)] ?? null;

/** Rütbe kartı: nerede, ne eksik, istersen kabul ederler mi? */
export function rutbeDurumu(a) {
  const r = RUTBELER.find((q) => q.anahtar === a.kimlik.rutbe.anahtar) ?? RUTBELER[0], n = RUTBELER[r.sira] ?? null, p = sicilPuani(a); if (!n) return { r, n: null, p, oran: 1, uygun: false, sebep: 'En üst rütbede.' };
  const oran = kistir((p - r.p) / (n.p - r.p), 0, 1), gecen = a.sicil.sure - a.sicil.son, bek = Math.max(0, n.b - gecen), red = Math.max(0, a.sicil.red - a.sicil.sure), eksik = Math.max(0, n.p - p);
  return { r, n, p, oran, bek, red, eksik, uygun: !eksik && !bek && !red, sans: bek || red ? 0 : !eksik ? 1 : oran > 0.72 ? 0.3 : 0, sebep: red ? `Az önce geri çevrildi. ${Math.ceil(red / 60)} dakika sonra yeniden sorulur.` : bek ? `Bu rütbede en az ${Math.ceil(n.b / 60)} dakika durmalı, ${Math.ceil(bek / 60)} dakikası var.` : eksik ? `Sicilinde ${eksik} puan eksik, yaklaşık ${Math.ceil(eksik / PUAN.oldurme)} düşman.` : 'Sicili tamam.' };
}

/** Kılık: 0 acemi … 5 üst subay. Beden kalıbı, başlık, renk. */
export const kilikSeviyesi = (r) => (r.sira >= 16 ? 5 : r.sira >= 12 ? 4 : r.sira >= 6 ? 3 : r.sira >= 4 ? 2 : r.sira >= 2 ? 1 : 0);
export function kilik(g0, tur, sv, varyant = 0) {
  const g = { ...g0, renkler: { ...g0.renkler } }, agir = tur.silah === 'makineli', v = varyant % 6, sargi = ['#8a8266', '#5f6349', '#9a8a68', '#4d4f45', '#7a6f58', '#66583f'][v];
  /* Aynı rütbede altı ayrı adam: yüz, başlık, atkı, gözlük birlikte değişir. */
  if (sv === 0) { g.kalip = agir ? 'zirh' : 'hafif'; g.baslik = 'kask'; g.ozellik = ''; Object.assign(g.renkler, { ust: '#666a50', alt: '#5a5d47', yelek: '#4d5139', bot: '#2c241b', eldiven: '#3a3a2e' }); }
  else if (sv === 1) { g.kalip = agir ? 'agir' : 'zirh'; g.baslik = v === 3 ? 'bonnie' : 'kask'; g.ozellik = v % 2 ? 'atki' : ''; }
  else if (sv === 2) { g.kalip = agir ? 'agir' : 'zirh'; g.baslik = v === 2 || v === 5 ? 'bonnie' : 'kask'; g.ozellik = [g.baslik === 'kask' && v !== 1 ? 'balistik' : '', v % 2 === 0 || v === 5 ? 'atki' : ''].filter(Boolean).join(' '); Object.assign(g.renkler, { ust: '#59604a', alt: '#4b513f', yelek: '#33392b', eldiven: '#23261f' }); }
  else if (sv === 3) { g.kalip = agir ? 'agir' : 'zirh'; g.baslik = v % 3 === 0 ? 'askerBere' : v === 5 ? 'bonnie' : 'kask'; g.ozellik = [g.baslik === 'kask' ? 'balistik' : '', v !== 0 && v !== 4 ? 'atki' : ''].filter(Boolean).join(' '); Object.assign(g.renkler, { ust: '#545c46', alt: '#444b3a', yelek: '#282d23', bot: '#15110d', eldiven: '#191b17', kayis: '#1a1a15', arma: '#8a1d1f', bere: '#22324a' }); }
  else if (sv === 4) { g.kalip = 'zirh'; g.baslik = 'askerBere'; g.ozellik = v % 2 ? 'atki' : ''; Object.assign(g.renkler, { ust: '#5a634b', alt: '#4a523f', yelek: '#23281f', bot: '#100d0a', eldiven: '#14150f', kayis: '#14140f', arma: '#a8231f', bere: '#1d2c44' }); }
  else { g.kalip = 'hafif'; g.baslik = 'askerBere'; g.ozellik = ''; Object.assign(g.renkler, { ust: '#626b52', alt: '#525a45', yelek: '#3a4132', bot: '#0d0b09', kayis: '#2a2118', arma: '#b8242a', bere: '#6b1a20' }); }
  g.renkler.sargi = sargi;
  return g;
}

/** Yükleme ekranında yontulacak kılıklar. */
export function kilikGorunumleri(turler, sec) { const M = new Map(); for (const t of ['er', 'onbasi', 'makineli', 'nisanci']) for (let v = 0; v < 6; v++) for (let s = 0; s < 6; s++) { const g0 = sec(turler[t], 'dost', t, v), g = kilik(g0, turler[t], s, g0.yuz ?? 0); M.set(JSON.stringify(g), g); } return [...M.values()]; }

/** Omuz işareti (SVG): V şeritler, çubuklar, yıldızlar. */
export function rutbeIsareti(r) {
  const A = '#e0b95a', K = '#c8392b', n = r.sira; let s = ''; const v = (y, c) => `<path d="M8 ${y} 32 ${y + 13} 56 ${y}v7L32 ${y + 20} 8 ${y + 7}z" fill="${c}"/>`, yil = (x, y, q = 7) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, u = i % 2 ? q * 0.42 : q; d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * u).toFixed(1)} ${(y + Math.sin(a) * u).toFixed(1)}`; } return `<path d="${d}z" fill="${A}"/>`; };
  if (n === 1) s = '<rect x="14" y="44" width="36" height="5" fill="#8d8a7a"/>'; else if (n <= 3) for (let i = 0; i < n - 1; i++) s += v(20 + i * 12, K); else if (n <= 5) { for (let i = 0; i < n - 3; i++) s += v(22 + i * 12, A); s += '<rect x="8" y="58" width="48" height="4" fill="' + A + '"/>'; } else if (n <= 11) { const k = n - 6, V3 = 1 + Math.floor(k / 2); for (let i = 0; i < V3; i++) s += v(18 + i * 11, A); if (k % 2) s += `<rect x="8" y="${18 + V3 * 11 + 12}" width="48" height="4" fill="${A}"/>`; s += `<circle cx="32" cy="12" r="4" fill="${A}"/>`; }
  else if (n <= 15) { const k = n - 12; if (k === 0) s = `<rect x="14" y="36" width="36" height="6" fill="${A}"/>`; else for (let i = 0; i < k; i++) s += yil(32, 36 + (i - (k - 1) / 2) * 16, 8); } else { const k = n - 15; s = `<path d="M16 58q16 8 32 0M16 52q-6-12 2-22M48 52q6-12-2-22" stroke="${A}" stroke-width="3" fill="none"/>`; for (let i = 0; i < k; i++) s += yil(32, 40 - i * 13, 7); }
  return `<svg viewBox="0 0 64 72" aria-hidden="true"><path d="M4 8 32 2l28 6v62H4z" fill="${['#4b5138', '#424a35', '#343c31', '#2a3140'][r.s]}" stroke="#14160f" stroke-width="2"/>${s}</svg>`;
}
export const RUTBE_SOZ = { kabul: ['Sağ olun komutanım! Yüzünüzü kara çıkarmam.', 'Emredersiniz komutanım. Hakkını vereceğim.', 'Annem duysa ağlar komutanım. Sağ olun!', 'Vatan sağ olsun komutanım!'], red: ['Canınız sağ olsun komutanım. Biraz daha pişelim.', 'Haklılar komutanım, daha yolum var.', 'Olsun komutanım. Çalışırım.'], oto: ['Rütbem gelmiş komutanım!', 'Genelkurmay\'dan kâğıt geldi. Terfi etmişim.'] };
export const sozSec = (k) => rastgeleSec(RUTBE_SOZ[k]);

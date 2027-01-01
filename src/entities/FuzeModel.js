/* ============================================================
   FuzeModel.js — FÜZELER VE RAMPALARI (yalnız görünüm)

   Füzeler dik modellenir: burun +Y, dip y = 0. Rampalar üç
   parçalıdır: duran kaide (dünyaya gömülür), dönen tabla ve
   kalkan kol. Kol açısı 0 iken füze yatay, −Z'ye bakar.

   Bütün adlar, ölçüler ve parçalar oyun içindir; gerçek bir
   sistemin tarifi değildir.
   ============================================================ */

import { pahli } from '../world/Kaporta.js';
import { yuzey, panel, menfez, sandik, hat, hortum, buat, bidon, zar } from '../world/Greeble.js';
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, atlasCiz, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { teker } from '../world/Araclar.js';

const PI = Math.PI;

/** Künyeler. R: tesir yarıçapı (m), tur: uçuş biçimi, adet: bir atımda çıkan. */
export const FUZELER = {
  dolu: { ad: 'DOLU', sinif: 'Çoklu roket', adet: 12, ara: 0.32, R: 8.5, hasar: 190, dagilim: 15, menzil: 480, ucus: 'roket', dolum: 34, fiyat: 900, L: 2.6, r: 0.105, tanim: 'On iki roket arka arkaya çıkar, geniş bir alanı birden döver. Kalabalık baskınların ilacı. Menzili kısadır, dağıttığı yeri seçmez.' },
  sahbaz: { ad: 'ŞAHBAZ', sinif: 'Güdümlü taktik füze', adet: 2, ara: 1.1, R: 10.5, hasar: 330, dagilim: 1.4, menzil: 810, ucus: 'roket', dolum: 40, fiyat: 1500, L: 4.6, r: 0.25, tanim: 'İki güdümlü füze, işaretlediğin noktanın iki metre çevresine iner. Hattımıza yakın hedeflerde en güvenlisi budur.' },
  kesisleme: { ad: 'KEŞİŞLEME', sinif: 'Alçak uçan seyir füzesi', adet: 1, ara: 0, R: 13, hasar: 620, dagilim: 0.6, menzil: 2200, ucus: 'seyir', dolum: 55, fiyat: 2800, L: 5.6, r: 0.29, tanim: 'Araziyi yalayarak gider, sıradağın arasından süzülür. Uçaksavara görünmez, tek tesisi nokta atışıyla vurur.' },
  alaz: { ad: 'ALAZ', sinif: 'Yakıcı füze', adet: 1, ara: 0, R: 17, hasar: 260, dagilim: 3, menzil: 1270, ucus: 'balistik', dolum: 50, fiyat: 2300, L: 5.2, r: 0.42, yangin: 16, tanim: 'Düştüğü yeri on altı saniye ateşe verir. Geçit ağzına atarsan arkadan gelen de yürüyemez.' },
  zelzele: { ad: 'ZELZELE', sinif: 'Sığınak delici', adet: 1, ara: 0, R: 11, hasar: 1700, dagilim: 0.8, menzil: 2200, ucus: 'balistik', dolum: 75, fiyat: 3600, L: 8.4, r: 0.5, tanim: 'Çelik uçlu ağır gövde önce toprağı deler, sonra patlar. Beton tesisler için. Yer sarsıntısı kasabadan duyulur.' },
  tulpar: { ad: 'TULPAR', sinif: 'Balistik füze', adet: 1, ara: 0, R: 27, hasar: 950, dagilim: 4, menzil: 2200, ucus: 'balistik', dolum: 95, fiyat: 5800, L: 11.2, r: 0.6, tanim: 'Filonun en büyüğü. Bulutların üstüne çıkar, sesinden hızlı iner. Drenova\'nın öbür ucuna yetişir. Yakınında dost bırakma.' },
  gokboru: { ad: 'GÖKBÖRÜ', sinif: 'Hava savunma füzesi', adet: 1, ara: 0, R: 9, hasar: 4000, dagilim: 0, menzil: 700, ucus: 'hava', dolum: 14, fiyat: 1900, L: 3.7, r: 0.16, yuk: 4, tanim: 'Yer hedefi vurmaz. Başında teknisyen varsa sınırı geçen uçağı ve helikopteri kendisi kilitler, dört atımlıktır.' }
};
export const FUZE_SIRASI = Object.keys(FUZELER);
/** Yalnız çevrimiçi füze tesisinde yapılanlar: üsteki rampalara girmez. */
export const TESIS_YENI = { samyeli: { ad: 'SAMYELİ', L: 7.2, r: 0.44, ucus: 'balistik' }, poyraz: { ad: 'POYRAZ', L: 11.8, r: 0.72, ucus: 'balistik' } };

const dik = (metin, zemin, yazi, h = 420) => atlasCiz('fzyazi' + metin + zemin + h, 72, h, (c, w, b) => { c.fillStyle = zemin; c.fillRect(0, 0, w, b); c.save(); c.translate(w / 2, b / 2); c.rotate(-PI / 2); c.fillStyle = yazi; c.font = '800 46px "Saira Condensed", "Arial Narrow", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(metin, 0, 3, b - 20); c.restore(); });
const uyari = () => atlasCiz('fzuyari', 128, 64, (c, w, b) => { c.fillStyle = '#e6e3d6'; c.fillRect(0, 0, w, b); c.fillStyle = '#b3261c'; c.fillRect(0, 0, w, 14); c.fillStyle = '#222'; c.font = '700 13px Arial'; c.textAlign = 'center'; c.fillText('DOKUNMA', w / 2, 32); c.font = '9px Arial'; c.fillText('KAPAK AÇIKKEN YAKLAŞMA', w / 2, 46); c.fillText('KALDIRMA NOKTASI ▼', w / 2, 58); });
const amblem = () => atlasCiz('fzamblem', 96, 96, (c, w) => { c.fillStyle = '#b3261c'; c.beginPath(); c.arc(48, 48, 46, 0, 7); c.fill(); c.strokeStyle = '#e2b64a'; c.lineWidth = 5; c.beginPath(); c.arc(48, 48, 38, 0, 7); c.stroke(); c.fillStyle = '#e2b64a'; c.translate(48, 48); for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.beginPath(); c.moveTo(-7, -14); c.lineTo(0, -34); c.lineTo(7, -14); c.fill(); } c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); });

/** Gövde + sivri burun. ek: renkler, bantlar */
function govde(K, { L, r, burun, renk, uc, kuyruk = 0.78, dip = 0.05, s = 28, kat = 'saten' }) {
  const g = L - burun, U = [];
  for (let i = 0; i <= 9; i++) { const t = i / 9; U.push([Math.max(0.002, r * (1 - t ** 1.95) ** 0.86), g + burun * t]); }
  K.torna([[r * kuyruk, 0], [r * kuyruk, dip * 0.4], [r, dip * L], [r, g * 0.5], [r, g]], 0, 0, 0, kat, renk, { s });
  const k = Math.max(1, Math.round(9 * 0.62)); K.torna(U.slice(0, k + 1), 0, 0, 0, kat, renk, { s }); K.torna(U.slice(k), 0, 0, 0, kat, uc ?? renk, { s });
  /* lüle: içi karanlık çan */
  K.torna([[r * 0.30, 0.10 * r * 4], [r * 0.40, 0.02], [r * 0.62, -r * 0.5], [r * 0.66, -r * 0.5], [r * 0.46, 0.0], [r * 0.46, 0.05]], 0, 0, 0, 'metal', 0x4a4744, { s: 22 }); K.silindir(r * 0.42, r * 0.42, 0.01, 0, 0.03, 0, 'duz', 0x0c0b0a, { s: 18 }); K.silindir(r * kuyruk, r * kuyruk, 0.012, 0, 0.004, 0, 'metal', 0x3a3a38, { s });
}
/** Panel çizgisi / renkli kuşak */
const kusak = (K, r, y, h, renk, kat = 'saten') => K.torna([[r * 1.0015, y - h / 2], [r * 1.006 + 0.0015, y - h / 2 + 0.002], [r * 1.006 + 0.0015, y + h / 2 - 0.002], [r * 1.0015, y + h / 2]], 0, 0, 0, kat, renk, { s: 28 });
const kanatlar = (K, n, r, y, P, kal, renk, { aci = 0, kat = 'saten' } = {}) => { for (let i = 0; i < n; i++) { K.it(0, y, 0, aci + i * PI * 2 / n); K.profil(P.map(([a, b]) => [r * 0.94 + a, b]), kal, 0, 0, 0, kat, renk); K.cubuk([r * 0.97, P[0][1], 0], [r * 0.97, P[P.length - 1][1], 0], kal * 1.1, kat, renk, { s: 6 }); K.cek(); } };
function ayrinti(K, r, y0, y1, ad, yaziRenk, zemin, renk) {
  const o = r + 0.004, w = Math.min(r * 0.62, 0.34), u = Math.min((y1 - y0) * 0.62, w * 5.8);
  for (const s of [0, PI]) { K.it(0, 0, 0, s); K.yaprak(w, u, 0, (y0 + y1) / 2, o * 0.985 + 0.012, 'atlas', 0xffffff, { uv: dik(ad, zemin, yaziRenk) }); K.cek(); }
  if (r > 0.2) for (const s of [PI / 2, -PI / 2]) { K.it(0, 0, 0, s); K.yaprak(w * 1.1, w * 0.55, 0, y0 + (y1 - y0) * 0.2, o + 0.006, 'atlas', 0xffffff, { uv: uyari() }); K.yaprak(w * 1.05, w * 1.05, 0, y0 + (y1 - y0) * 0.78, o + 0.006, 'atlas', 0xffffff, { uv: amblem() }); K.cek(); }
  /* kablo oluğu, bakım kapakları, cıvata halkası */
  K.it(0, 0, 0, PI / 4); K.kutu(r * 0.16, (y1 - y0) * 0.94, r * 0.12, 0, (y0 + y1) / 2, r * 1.01, 'saten', renk); K.cek();
  for (const [a, t] of [[-PI / 4, 0.3], [PI * 0.75, 0.62], [-PI * 0.75, 0.45]]) { K.it(0, y0 + (y1 - y0) * t, 0, a); K.kutu(r * 0.5, r * 0.7, 0.012, 0, 0, r * 0.985, 'saten', renk, { dip: 0.8 }); for (const p of [-1, 1]) for (const q of [-1, 1]) K.kure(r * 0.03, p * r * 0.2, q * r * 0.29, r * 0.99 + 0.008, 'metal', 0x8b8b84, { s: 6 }); K.cek(); }
  for (const y of [y0 + 0.03 * (y1 - y0), y1 - 0.02 * (y1 - y0)]) for (let i = 0; i < 16; i++) { const a = i * PI / 8; K.kure(r * 0.028, Math.sin(a) * r * 1.0, y, Math.cos(a) * r * 1.0, 'metal', 0x77766f, { s: 5 }); }
}

const YESIL = 0x5b6244, KUM = 0xb9a981, GRI = 0xa7aba6, BEYAZ = 0xe4e2d8, KOYU = 0x33362f, KIRMIZI = 0xb3261c, SARI = 0xd9a92e;
/* ---------------- komşuların füzeleri: kendi biçimi, kendi harfi ---------------- */
export const YABANCI = {
  vk_sever: { L: 6.6, r: 0.42, ad: 'СЕВЕР-9', u: 'volk' }, vk_vyuga: { L: 8.6, r: 0.62, ad: 'ВЬЮГА', u: 'volk' }, vk_grad: { L: 2.6, r: 0.10, ad: 'ГРАД-М', u: 'volk' },
  ks_asife: { L: 6.2, r: 0.40, ad: 'عاصفة ٣', u: 'kas' }, ks_sihap: { L: 2.2, r: 0.09, ad: 'شهاب', u: 'kas' }
};
const yUyari = (u) => atlasCiz('fyuyari' + u, 128, 64, (c, w, b) => { c.fillStyle = u === 'volk' ? '#d9691e' : '#d8c48a'; c.fillRect(0, 0, w, b); c.fillStyle = '#14181a'; c.fillRect(0, 0, w, 12); c.textAlign = 'center'; c.font = '700 17px Arial'; c.fillText(u === 'volk' ? 'НЕ ТРОГАТЬ' : 'خطر', w / 2, 34); c.font = '700 11px Arial'; c.fillText(u === 'volk' ? 'ОПАСНО · 9К-114' : 'لا تلمس', w / 2, 53); });
const yIsaret = (u) => atlasCiz('fyis' + u, 96, 96, (c, w) => { c.fillStyle = u === 'volk' ? '#33434b' : '#a8925f'; c.fillRect(0, 0, w, w); c.translate(48, 48); if (u === 'volk') { c.rotate(PI / 4); c.fillStyle = '#d9691e'; c.fillRect(-29, -29, 58, 58); c.fillStyle = '#1b2429'; c.fillRect(-21, -21, 42, 42); c.fillStyle = '#ece7da'; c.fillRect(-9, -9, 18, 18); } else { c.beginPath(); c.moveTo(0, -40); c.lineTo(38, 28); c.lineTo(-38, 28); c.closePath(); c.fillStyle = '#1c1c1a'; c.fill(); c.fillStyle = '#d8c48a'; c.beginPath(); c.arc(0, 8, 11, 0, 7); c.fill(); } });
function yabanciCiz(K, k) {
  const { L, r, ad, u } = YABANCI[k], V = u === 'volk', G = V ? 0x33434b : 0xa8925f, K2 = V ? 0x222d33 : 0x5d5138, T = 0xd9691e; const yz = (y0, y1) => { const h = Math.min(y1 - y0, r * 7.4), w = Math.max(r * 0.92, 0.05); for (const s of [0, PI]) { K.it(0, 0, 0, s); K.yaprak(w, h, 0, (y0 + y1) / 2, r * 1.012, 'atlas', 0xffffff, { uv: dik(ad, V ? '#33434b' : '#a8925f', V ? '#ef8a3c' : '#1c1a14') }); K.cek(); } if (r > 0.2) for (const s of [PI / 2, -PI / 2]) { K.it(0, 0, 0, s); K.yaprak(r * 1.1, r * 0.55, 0, y0 + 0.2, r * 1.012, 'atlas', 0xffffff, { uv: yUyari(u) }); K.yaprak(r * 1.0, r * 1.0, 0, y1 - 0.4, r * 1.012, 'atlas', 0xffffff, { uv: yIsaret(u) }); K.cek(); } };
  if (V && r > 0.2) { /* iki basamaklı kesik koni burun, kısa kuyruk etekleri, kafes dümen */ const n = L * 0.30; K.torna([[r * 0.62, 0], [r * 0.80, 0.10], [r * 1.02, 0.42], [r, 0.70], [r, L - n], [r * 0.74, L - n * 0.62], [r * 0.70, L - n * 0.55], [r * 0.26, L - n * 0.10], [r * 0.12, L - 0.02], [0.001, L]], 0, 0, 0, 'saten', G, { s: 32 }); K.torna([[r * 0.60, 0.02], [r * 0.44, 0.22], [0.001, 0.24]], 0, 0, 0, 'duz', 0x0c0d0e, { s: 24 }); kusak(K, r, L - n - 0.06, 0.10, T); kusak(K, r, L - n - 0.26, 0.03, 0xe8e4d6); kusak(K, r, 0.86, 0.05, K2); kusak(K, r, L * 0.42, 0.02, K2); K.torna([[r * 0.235, 0], [r * 0.12, n * 0.09]], 0, L - n * 0.10, 0, 'saten', T, { s: 20 }); kanatlar(K, 4, r, 0.05, [[0, 0], [r * 0.95, 0.02], [r * 0.95, 0.24], [r * 0.4, 0.62], [0, 0.95]], 0.035, K2, { aci: PI / 4 }); K.it(0, 0, 0, PI / 4); for (const s of [-1, 1]) K.kutu(r * 0.14, L * 0.50, r * 0.10, 0, L * 0.42, s * r, 'saten', K2); K.cek(); for (let i = 0; i < 12; i++) { const a = i * PI / 6; K.kure(r * 0.035, Math.sin(a) * r, L - n - 0.14, Math.cos(a) * r, 'metal', 0x8b9296, { s: 5 }); } if (k === 'vk_vyuga') { kusak(K, r, L * 0.60, 0.16, 0xd8b52e); kusak(K, r, L * 0.60 + 0.2, 0.02, 0x111414); kusak(K, r, L * 0.60 - 0.2, 0.02, 0x111414); } yz(0.98, L * 0.58); return; }
  if (r > 0.2) { /* sade uzun boru, sivri burun, geniş üçgen kanat, elle boyanmış şeritler */ const n = L * 0.24; K.torna([[r * 0.70, 0], [r * 0.92, 0.22], [r, 0.5], [r, L - n], [r * 0.86, L - n * 0.72], [r * 0.50, L - n * 0.32], [r * 0.10, L - 0.04], [0.001, L]], 0, 0, 0, 'saten', G, { s: 28 }); K.torna([[r * 0.68, 0.02], [r * 0.5, 0.2], [0.001, 0.22]], 0, 0, 0, 'duz', 0x0c0d0e, { s: 22 }); kusak(K, r, L - n - 0.04, 0.16, 0x2c4a34); kusak(K, r, L - n - 0.26, 0.05, 0x1c1a14); kusak(K, r, 0.72, 0.12, 0x2c4a34); for (const y of [L * 0.3, L * 0.55]) kusak(K, r, y, 0.018, K2); kanatlar(K, 4, r, 0.02, [[0, 0], [r * 1.75, -0.10], [r * 1.75, 0.10], [0, 1.35]], 0.03, 0x2c4a34); K.cubuk([0, L - 0.05, 0], [0, L + 0.32, 0], 0.014, 'metal', 0x8b8e8a, { s: 6 }); yz(1.45, L * 0.68); return; }
  govde(K, { L, r, burun: 0.42, renk: G, uc: V ? T : 0x7a2f22, s: 16 }); kusak(K, r, L - 0.5, 0.05, V ? T : 0x2c4a34); for (const y of [0.5, 1.4]) kusak(K, r, y, 0.02, K2); kanatlar(K, V ? 6 : 4, r, 0.02, [[0, 0], [0.10, -0.02], [0.10, 0.14], [0, 0.28]], 0.008, K2); yz(0.7, L - 0.7);
}
/** Tek füzeyi K'nin bulunduğu yere, dik olarak çizer. */
export function fuzeCiz(K, k) {
  if (k === 'baslik') return baslikCiz(K); if (YABANCI[k]) return yabanciCiz(K, k);
  const { L, r, ad } = FUZELER[k] ?? TESIS_YENI[k];
  if (k === 'dolu') { govde(K, { L, r, burun: 0.42, renk: YESIL, uc: KIRMIZI, s: 16 }); for (const y of [0.5, 1.5]) kusak(K, r, y, 0.02, KOYU); kusak(K, r, L - 0.5, 0.06, SARI); kanatlar(K, 4, r, 0.02, [[0, 0], [0.09, -0.02], [0.09, 0.14], [0, 0.26]], 0.008, KOYU); return; }
  if (k === 'sahbaz') {
    govde(K, { L, r, burun: 1.05, renk: GRI, uc: 0x23262a }); ayrinti(K, r, 0.7, 3.4, ad, '#1c1f22', '#a7aba6', 0x969a95); kusak(K, r, 0.62, 0.05, KOYU); kusak(K, r, 3.46, 0.08, SARI); kusak(K, r, 2.0, 0.012, 0x6b6e6a);
    kanatlar(K, 4, r, 0.05, [[0, 0], [0.42, -0.04], [0.42, 0.22], [0, 0.72]], 0.022, 0x7d817c); kanatlar(K, 4, r, 2.45, [[0, 0], [0.24, 0.12], [0.24, 0.26], [0, 0.42]], 0.016, 0x7d817c, { aci: PI / 4 }); K.kure(0.07, 0, L - 0.05, 0, 'parlak', 0x101418, { s: 12 }); return;
  }
  if (k === 'kesisleme') {
    govde(K, { L, r, burun: 0.75, renk: 0x6f7f86, uc: 0x8b979c, kuyruk: 0.7 }); ayrinti(K, r, 0.9, 4.6, ad, '#e9ece8', '#6f7f86', 0x5f6e75); kusak(K, r, 0.85, 0.05, KOYU); kusak(K, r, 4.7, 0.05, KIRMIZI);
    /* karın hava alığı, açılan uzun kanatlar, kuyruk */
    K.it(0, 1.5, 0, 0); K.kutu(r * 1.1, 1.1, r * 0.7, 0, 0.2, -r * 1.05, 'saten', 0x5f6e75, { daralt: 0.25 }); K.kutu(r * 0.8, 0.05, r * 0.46, 0, 0.76, -r * 1.08, 'duz', 0x0c0d0e); K.cek();
    for (const s of [-1, 1]) { K.it(0, 2.75, r * 0.3, 0); K.profil([[s * r * 0.8, 0], [s * 1.55, -0.32], [s * 1.55, -0.12], [s * r * 0.8, 0.42]], 0.04, 0, 0, 0, 'saten', 0x5f6e75); K.cek(); } kanatlar(K, 4, r, 0.06, [[0, 0], [0.38, -0.05], [0.38, 0.16], [0, 0.44]], 0.02, 0x5f6e75, { aci: PI / 4 }); return;
  }
  if (k === 'alaz') {
    govde(K, { L, r, burun: 0.95, renk: KUM, uc: 0x7a3a22 }); ayrinti(K, r, 0.7, 3.9, ad, '#5a2616', '#b9a981', 0xa6976f); kusak(K, r, 4.05, 0.16, 0xc9551f); kusak(K, r, 0.6, 0.06, KOYU); for (let i = 0; i < 3; i++) kusak(K, r, 1.2 + i * 0.95, 0.014, 0x7f7355);
    kanatlar(K, 4, r, 0.05, [[0, 0], [0.5, -0.05], [0.5, 0.36], [0, 0.95]], 0.034, 0xa6976f); kanatlar(K, 4, r, 3.0, [[0, 0], [0.2, 0.1], [0.2, 0.3], [0, 0.5]], 0.022, 0xa6976f, { aci: PI / 4 }); return;
  }
  if (k === 'zelzele') {
    govde(K, { L, r, burun: 1.5, renk: 0x4d5348, uc: 0x9a9c98, kat: 'saten' }); ayrinti(K, r, 1.6, 6.4, ad, '#e8e2c9', '#4d5348', 0x43483f); kusak(K, r, 1.45, 0.08, SARI); kusak(K, r, 6.7, 0.26, 0x2a2d28); kusak(K, r, 6.95, 0.05, SARI); for (let i = 0; i < 4; i++) kusak(K, r, 2.4 + i * 1.05, 0.016, 0x2f332c);
    /* çelik delici uç */ K.torna([[0.17, L - 0.62], [0.11, L - 0.3], [0.05, L + 0.05], [0.002, L + 0.22]], 0, 0, 0, 'metal', 0xc3c6c2, { s: 20 });
    kanatlar(K, 4, r, 0.05, [[0, 0], [0.62, -0.08], [0.62, 0.5], [0, 1.35]], 0.05, 0x3c4138); return;
  }
  if (k === 'samyeli') {
    /* salkım başlıklı: boğumlu kabuk, yarılma dikişleri, iki kat kanat */
    govde(K, { L: L - 2.1, r, burun: 0.5, renk: 0x8b8468, uc: 0x8b8468 }); K.torna([[r * 0.9, L - 2.55], [r * 1.16, L - 2.25], [r * 1.18, L - 0.95], [r * 0.95, L - 0.45], [r * 0.5, L - 0.12], [0.002, L]], 0, 0, 0, 'saten', 0xc98a35, { s: 32 });
    for (let i = 0; i < 6; i++) { K.it(0, 0, 0, i * PI / 3); K.kutu(0.022, 1.36, 0.03, 0, L - 1.6, r * 1.175, 'duz', 0x2a2620); K.kutu(0.10, 0.14, 0.05, 0, L - 2.2, r * 1.17, 'metal', 0x9a9c96); K.kutu(0.10, 0.10, 0.05, 0, L - 1.0, r * 1.15, 'metal', 0x9a9c96); K.cek(); } kusak(K, r * 1.18, L - 1.6, 0.10, KOYU);
    ayrinti(K, r, 0.9, 4.1, ad, '#f3e3b8', '#8b8468', 0x776f55); kusak(K, r, 0.75, 0.08, KOYU); kusak(K, r, 4.3, 0.14, SARI); for (const y of [1.7, 2.5, 3.3]) kusak(K, r, y, 0.014, 0x635c46);
    kanatlar(K, 4, r, 0.05, [[0, 0], [0.52, -0.06], [0.46, 0.34], [0, 0.95]], 0.034, 0x6f684f); kanatlar(K, 4, r, 3.55, [[0, 0], [0.24, 0.05], [0.24, 0.22], [0, 0.44]], 0.022, 0x6f684f, { aci: PI / 4 }); return;
  }
  if (k === 'poyraz') {
    /* ağır gövde, dört yan itki, üç başlıklı burun */
    K.torna([[r * 0.88, 0], [r, 0.3], [r, 7.6], [r * 0.985, 7.75], [r * 1.05, 8.0], [r * 1.05, 9.5], [r * 0.7, 10.0]], 0, 0, 0, 'saten', 0x3a474e, { s: 38 }); K.torna([[r * 0.7, 10.0], [r * 0.3, 10.06], [0.002, 10.08]], 0, 0, 0, 'metal', 0x7d8486, { s: 30 });
    for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; K.it(Math.sin(a) * r * 0.44, 9.75, Math.cos(a) * r * 0.44); const U = []; for (let q = 0; q <= 9; q++) { const t = q / 9; U.push([Math.max(0.002, r * 0.40 * (1 - t ** 1.9) ** 0.85), 0.45 + 1.6 * t]); } K.torna([[r * 0.30, 0], [r * 0.40, 0.12], [r * 0.40, 0.45]], 0, 0, 0, 'saten', 0xdfe3e2, { s: 24 }); K.torna(U.slice(0, 7), 0, 0, 0, 'saten', 0xdfe3e2, { s: 24 }); K.torna(U.slice(6), 0, 0, 0, 'saten', 0xc23a24, { s: 24 }); K.cek(); }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; K.it(Math.sin(a) * r * 1.22, 0, Math.cos(a) * r * 1.22, a); K.torna([[0.13, 0], [0.19, 0.1], [0.19, 3.3], [0.14, 3.7], [0.05, 3.95], [0.002, 4.0]], 0, 0, 0, 'saten', 0xdfe3e2, { s: 20 }); K.torna([[0.06, 0.02], [0.13, -0.26], [0.145, -0.26], [0.09, 0.04]], 0, 0, 0, 'metal', 0x4a4744, { s: 16 }); for (const y of [0.6, 2.9]) K.kutu(0.16, 0.14, 0.2, 0, y, -0.2, 'metal', 0x7d8486); K.torna([[0.191, 3.0], [0.194, 3.02], [0.194, 3.16], [0.191, 3.18]], 0, 0, 0, 'saten', 0xc23a24, { s: 20 }); K.cek(); }
    K.torna([[r * 0.3, 0.24], [r * 0.42, 0.02], [r * 0.7, -0.46], [r * 0.74, -0.46], [r * 0.5, 0], [r * 0.5, 0.1]], 0, 0, 0, 'metal', 0x4a4744, { s: 26 }); K.silindir(r * 0.86, r * 0.86, 0.02, 0, 0.01, 0, 'metal', 0x33332f, { s: 28 });
    ayrinti(K, r, 4.2, 7.4, ad, '#eef2f2', '#3a474e', 0x2f3a40); for (const [y, h, c] of [[0.8, 0.1, SARI], [4.15, 0.04, 0x222b30], [6.0, 0.02, 0x222b30], [7.6, 0.1, 0xc23a24]]) kusak(K, r, y, h, c); kusak(K, r * 1.05, 8.7, 0.5, 0x2f3a40); kusak(K, r * 1.05, 9.1, 0.05, SARI);
    kanatlar(K, 4, r, 0.05, [[0, 0.05], [0.7, -0.1], [0.7, 0.5], [0, 1.5]], 0.055, 0x2f3a40); return;
  }
  if (k === 'tulpar') {
    /* iki kademe: alt kademe kalın, ara halka, üst kademe */
    K.torna([[r * 0.9, 0], [r, 0.25], [r, 6.6], [r * 0.99, 6.7], [r * 0.82, 7.15]], 0, 0, 0, 'saten', BEYAZ, { s: 34 }); K.it(0, 7.15, 0); govde(K, { L: L - 7.15, r: r * 0.82, burun: 1.7, renk: BEYAZ, uc: KIRMIZI, s: 34 }); K.cek();
    K.torna([[r * 0.3, 0.24], [r * 0.42, 0.02], [r * 0.7, -0.42], [r * 0.74, -0.42], [r * 0.5, 0], [r * 0.5, 0.1]], 0, 0, 0, 'metal', 0x4a4744, { s: 26 }); K.silindir(r * 0.88, r * 0.88, 0.02, 0, 0.01, 0, 'metal', 0x33332f, { s: 28 });
    ayrinti(K, r, 0.9, 6.4, ad, '#b3261c', '#e4e2d8', 0xcfcdc2); kusak(K, r, 0.75, 0.12, KOYU); for (const y of [2.4, 4.4]) kusak(K, r, y, 0.02, 0x8b8a82); kusak(K, r, 6.55, 0.1, KOYU);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; K.kutu(0.05, 0.4, 0.05, Math.sin(a) * r * 0.94, 6.92, Math.cos(a) * r * 0.94, 'metal', 0x6b6b64, { ry: a, rx: -0.4 }); } for (let i = 0; i < 4; i++) { K.it(0, 0, 0, PI / 4 + i * PI / 2); K.kutu(0.2, 0.55, 0.14, 0, 0.3, r * 0.98, 'saten', 0x3a3d38); K.cek(); }
    /* dama kuşak: uçuşta dönüşü gösterir */ for (let i = 0; i < 8; i++) { const a = i * PI / 4; if (i % 2) continue; K.it(0, 5.6, 0, a); K.profil([[-r * 0.38, -0.3], [r * 0.38, -0.3], [r * 0.38, 0.3], [-r * 0.38, 0.3]], 0.01, 0, 0, r * 0.935, 'saten', KOYU); K.cek(); }
    kanatlar(K, 4, r, 0.05, [[0, 0.05], [0.6, -0.1], [0.6, 0.45], [0, 1.2]], 0.05, 0xcfcdc2, { aci: PI / 4 }); return;
  }
  govde(K, { L, r, burun: 0.75, renk: BEYAZ, uc: 0x2c3238, s: 20 }); kusak(K, r, 0.45, 0.04, KOYU); kusak(K, r, 2.6, 0.05, 0x2f6a9a); kusak(K, r, 1.5, 0.012, 0x8b8a82); K.yaprak(r * 1.1, 0.9, 0, 1.9, r + 0.008, 'atlas', 0xffffff, { uv: dik(ad, '#e4e2d8', '#23415a') });
  kanatlar(K, 4, r, 0.03, [[0, 0], [0.2, -0.02], [0.2, 0.2], [0, 0.4]], 0.014, 0xcfcdc2); kanatlar(K, 4, r, 1.1, [[0, 0], [0.13, 0.3], [0.13, 0.7], [0, 0.95]], 0.01, 0xcfcdc2);
}

/** Tesisteki füze: TUFAN. Başlığı takılana kadar burnu düz kapaklıdır. */
export const TUFAN = { L: 12.4, r: 0.86, govde: 9.3 };
export function tufanCiz(K, bas = false) {
  const { r, govde: G } = TUFAN; if (bas) { baslikCiz(K); return; }
  K.torna([[r * 0.9, 0], [r, 0.3], [r, G - 0.35], [r * 0.93, G - 0.1], [r * 0.9, G]], 0, 0, 0, 'saten', 0x23262a, { s: 36 }); K.torna([[r * 0.9, G], [r * 0.5, G + 0.02], [0.001, G + 0.03]], 0, 0, 0, 'metal', 0x8b8d88, { s: 32 });
  K.torna([[r * 0.3, 0.24], [r * 0.42, 0.02], [r * 0.7, -0.5], [r * 0.74, -0.5], [r * 0.5, 0], [r * 0.5, 0.1]], 0, 0, 0, 'metal', 0x4a4744, { s: 26 }); K.silindir(r * 0.88, r * 0.88, 0.02, 0, 0.01, 0, 'metal', 0x33332f, { s: 28 });
  ayrinti(K, r, 1.0, 8.2, 'TUFAN', '#f0ece0', '#23262a', 0x2f3338); for (const [y, h, c] of [[0.85, 0.12, SARI], [3.1, 0.02, 0x4a4e52], [5.6, 0.02, 0x4a4e52], [8.45, 0.3, SARI], [8.8, 0.05, 0xe6e3d6]]) kusak(K, r, y, h, c);
  for (let i = 0; i < 10; i++) { const a = i * PI / 5; K.it(0, 8.45, 0, a); K.profil([[-0.16, -0.15], [0.0, -0.15], [0.16, 0.15], [0.0, 0.15]], 0.01, 0, 0, r * 0.995, 'saten', 0x1a1b1c); K.cek(); }
  kanatlar(K, 4, r, 0.05, [[0, 0.05], [0.8, -0.1], [0.8, 0.6], [0, 1.6]], 0.07, 0x2f3338, { aci: PI / 4 });
}
/** Başlık tek başına: dip y = 0. */
function baslikCiz(K) {
  const r = TUFAN.r * 0.9, U = []; for (let i = 0; i <= 12; i++) { const t = i / 12; U.push([Math.max(0.002, r * (1 - t ** 2.1) ** 0.8), 0.75 + 2.35 * t]); }
  K.torna([[r * 0.4, 0], [r, 0.01], [r, 0.75]], 0, 0, 0, 'saten', 0xe6e3d6, { s: 36 }); K.torna(U.slice(0, 9), 0, 0, 0, 'saten', 0xe6e3d6, { s: 36 }); K.torna(U.slice(8), 0, 0, 0, 'parlak', 0xb3261c, { s: 32 }); kusak(K, r, 0.2, 0.1, SARI); kusak(K, r, 0.66, 0.03, KOYU);
  for (let i = 0; i < 18; i++) { const a = i * PI / 9; K.kure(0.022, Math.sin(a) * r, 0.08, Math.cos(a) * r, 'metal', 0x77766f, { s: 6 }); }
  for (const s of [0, PI]) { K.it(0, 0, 0, s); K.yaprak(0.42, 0.42, 0, 0.44, r + 0.006, 'atlas', 0xffffff, { uv: atomUV() }); K.cek(); }
}
export const atomUV = () => atlasCiz('atomisaret', 128, 128, (c, w) => { c.fillStyle = '#e0b52e'; c.fillRect(0, 0, w, w); c.strokeStyle = '#1a1b1c'; c.lineWidth = 5; c.strokeRect(5, 5, w - 10, w - 10); c.translate(64, 66); c.fillStyle = '#1a1b1c'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 44, -PI / 6 - PI / 2 + i * PI * 2 / 3, PI / 6 - PI / 2 + i * PI * 2 / 3); c.arc(0, 0, 15, PI / 6 - PI / 2 + i * PI * 2 / 3, -PI / 6 - PI / 2 + i * PI * 2 / 3, true); c.closePath(); c.fill(); } c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); });

/** Kurucu çizimini gruba çevirir. */
export function parca(ciz, { golge = true, ad = 'fuze' } = {}) { const g = new THREE.Group(), K = new Kurucu(KATMAN); ciz(K); K.bitir(g, yapiMalzemeleri(), { ad, golge, golgesiz: ['atlas', 'isik', 'cam'] }); return g; }
/* Her atışta yeniden çizilmez: bir kez kurulur, ağı ortak kullanılır. */
const FUZE_KALIP = new Map();
export function fuzeGrubu(k) { let g = FUZE_KALIP.get(k); if (!g) { g = parca((K) => fuzeCiz(K, k), { ad: 'fuze-' + k }); g.traverse((n) => { if (n.geometry) n.geometry.userData.ortak = true; }); FUZE_KALIP.set(k, g); } return g.clone(true); }
/** Füzeyi bırakır: ortak ağa dokunmaz, boyanmış kopyayı siler. */
export const fuzeSil = (g) => g.traverse((n) => { if (n.geometry && !n.geometry.userData.ortak) n.geometry.dispose(); });

/* ============================================================
   Rampalar. dur(K): dünyaya gömülen kısım; tabla(K), kol(K):
   hareketli. yuva: koldaki füze yerleri [x, y] (kol uzayı), ileri: dip z'si
   ============================================================ */
const G1 = 0x5f6650, G2 = 0x4c5341, DM = 0x3b3f3a;
const piston = (K, a, b) => { { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); void L; for (const p of [a, b]) { K.silindir(0.075, 0.075, 0.2, p[0], p[1], p[2], 'metal', 0x8b8d86, { rz: PI / 2, s: 14 }); K.silindir(0.04, 0.04, 0.26, p[0], p[1], p[2], 'metal', 0x3b3f3a, { rz: PI / 2, s: 6 }); } K.boru([[a[0] + 0.08, a[1], a[2]], [a[0] + 0.15, a[1] - 0.12, a[2] + 0.1], [(a[0] + b[0]) / 2 + 0.1, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]], 0.014, 'duz', 0x17191a, { s: 7 }); } K.cubuk(a, b, 0.07, 'metal', 0x4c5341, { s: 9 }); const m = a.map((v, i) => v + (b[i] - v) * 0.5); K.cubuk(m, b, 0.045, 'metal', 0xc9ccc6, { s: 9 }); };
function sasi(K, u, w = 2.3) {
  K.kutu(w * 0.42, 0.26, u, 0, 0.92, 0, 'metal', DM); K.kutu(w, 0.12, u, 0, 1.1, 0, 'saten', G1); const n = u > 7 ? [-u / 2 + 0.9, -u / 2 + 2.2, u / 2 - 2.2, u / 2 - 0.9] : [-u / 2 + 0.9, u / 2 - 0.9];
  for (const z of n) for (const s of [-1, 1]) { teker(K, s * (w / 2 - 0.2), 0.56, z, 0.56, 0.36, 0x59604c, true); K.kutu(0.5, 0.06, 1.24, s * (w / 2 - 0.22), 1.2, z, 'saten', G2); }
  for (const z of [-u / 2 + 0.15, u / 2 - 0.15]) for (const s of [-1, 1]) { K.kutu(0.14, 0.14, 0.9, s * (w / 2 + 0.3), 0.95, z, 'metal', DM, { ry: PI / 2 }); K.cubuk([s * (w / 2 + 0.7), 0.95, z], [s * (w / 2 + 0.7), 0.1, z], 0.07, 'metal', 0xb9bcb6, { s: 9 }); K.silindir(0.24, 0.27, 0.08, s * (w / 2 + 0.7), 0.05, z, 'metal', DM, { s: 14 }); }
  for (const s of [-1, 1]) { yuzey(K, { x: s * w / 2, y: 1.1, z: 0, ry: s * PI / 2, g: u - 0.4, h: 0.12, tohum: u, yog: 0.3, renk: G1, kenar: G2 }); for (const q of [-1, 0, 1]) sandik(K, s * (w / 2 - 0.22), 0.74, q * Math.min(1.05, u * 0.12), Math.min(0.98, u * 0.115), 0.5, 0.46, { renk: G1, kenar: G2, ry: s * PI / 2 }); hortum(K, [s * 0.4, 0.9, -u * 0.3], [s * 0.4, 0.9, u * 0.3], { n: 3, sark: 0.12 }); K.kutu(0.5, 0.5, 1.1, s * (w / 2 - 0.3), 0.78, 0, 'saten', G2); K.kutu(0.04, 0.03, 0.5, s * (w / 2 - 0.04), 0.8, 0, 'metal', 0x9a9c96); } K.kutu(0.16, 0.1, 0.03, -w / 2 + 0.2, 1.0, u / 2 + 0.01, 'isik', 0xff4a32); K.kutu(0.16, 0.1, 0.03, w / 2 - 0.2, 1.0, u / 2 + 0.01, 'isik', 0xff4a32);
}
/** Rampanın yanına giden boru, kablo kanalı, kumanda dolabı, aydınlatma, takoz ve boş kasalar. */
function saha(K, g, d, t = 3) {
  const x = g / 2 - 0.55, z = d / 2 - 0.6; for (const s of [-1, 1]) { K.kutu(0.28, 0.05, d - 1.2, s * (g / 2 - 0.35), 0.165, 0, 'metal', 0x6d716a); for (let q = -d / 2 + 1; q < d / 2 - 0.8; q += 0.5) K.kutu(0.24, 0.012, 0.02, s * (g / 2 - 0.35), 0.196, q, 'metal', DM); }
  K.it(-x, 0.14, -z, 0); pahli(K, 0.9, 1.35, 0.45, 0, 0.68, 0, 'saten', G1, { pah: 0.03 }); K.it(0, 0.7, 0.225, 0); panel(K, -0.21, 0.02, 0.40, 1.2, 0, { renk: G1, kenar: G2 }); panel(K, 0.21, 0.02, 0.40, 1.2, 0, { renk: G1, kenar: G2 }); K.cek(); K.it(0.45, 0.7, 0, PI / 2); menfez(K, 0, 0.25, 0.3, 0.4, 0, { renk: G2 }); K.cek(); K.torna([[0.06, 0], [0.08, 0.02], [0.08, 0.1], [0.05, 0.12]], 0.3, 1.35, 0, 'isik', 0xffa030, { s: 14 }); K.cek();
  hat(K2(K, -x + 0.7, 0.16, -z + 0.2), [[0, 0], [g * 0.5 - 1.3, 0], [g * 0.5 - 1.3, d * 0.3]], 0.05, 0.05, { renk: 0x6a5a34, ara: 0.9, vana: true }); K.cek(); hat(K2(K, -x + 0.7, 0.16, -z + 0.4), [[0, 0], [g * 0.5 - 1.1, 0], [g * 0.5 - 1.1, d * 0.26]], 0.03, 0.03, { renk: 0x8a1f18, ara: 0.9 }); K.cek();
  /* direk lamba, megafon */ K.cubuk([x, 0.1, -z], [x, 3.6, -z], 0.055, 'metal', 0x6d736f, { r2: 0.04, s: 12 }); for (const s of [-1, 1]) { K.it(x + s * 0.22, 3.55, -z, 0, 0.6); pahli(K, 0.3, 0.2, 0.12, 0, 0, 0, 'saten', DM, { pah: 0.02 }); K.kutu(0.26, 0.16, 0.01, 0, 0, 0.064, 'isik', 0xfff0cf, { alfa: 0.4 }); K.cek(); } K.cubuk([x - 0.3, 3.55, -z], [x + 0.3, 3.55, -z], 0.025, 'metal', 0x6d736f); K.torna([[0.03, 0], [0.05, 0.12], [0.13, 0.3], [0.14, 0.31]], x, 2.9, -z, 'saten', 0x8d948f, { rx: PI / 2, s: 20 }); buat(K2(K, x, 1.5, -z), 0, 0, 0.05, 0.2, 0.28); K.cek();
  /* sandıklar, takozlar, yangın tüpü, varil */ const r = zar(t); for (let i = 0; i < 3; i++) sandik(K, x - 0.2 - (i % 2) * 0.1, 0.14 + 0.2 + (i > 1 ? 0.42 : 0), z - 0.3 - (i % 2) * 1.05, 0.95, 0.4, 0.5, { renk: i % 2 ? 0x6b7050 : G1, kenar: G2, ry: PI / 2 + (r() - 0.5) * 0.2 }); for (const s of [0, 1]) K.profil([[0, 0], [0.34, 0], [0, 0.22]], 0.2, -x + s * 0.5, 0.14, z, 'saten', SARI, { ry: s * 0.4 }); K.torna([[0.08, 0], [0.09, 0.02], [0.09, 0.42], [0.05, 0.5], [0.025, 0.53], [0.025, 0.58]], -x + 0.1, 0.14, 0.4, 'parlak', 0xb3261c, { s: 18 }); K.boru([[-x + 0.1, 0.69, 0.4], [-x + 0.22, 0.6, 0.42], [-x + 0.21, 0.35, 0.44]], 0.012, 'duz', 0x17191a, { s: 6 }); bidon(K, -x + 0.05, 0.14, 0.95, { ry: 0.5, renk: 0x6a5a34 });
}
const K2 = (K, x, y, z) => { K.it(x, y, z, 0, -PI / 2); return K; };
const beton = (K, g, d, dilim = 4) => { if (g >= 6) saha(K, g, d, g * d); K.kutu(g, 0.4, d, 0, -0.06, 0, 'beton', 0xa39f93, { atla: 'alt' }); for (let q = -g / 2 + dilim; q < g / 2 - 0.1; q += dilim) K.kutu(0.05, 0.01, d, q, 0.141, 0, 'duz', 0x77746a); };

export const RAMPALAR = {
  dolu: { dinlen: 0.06, atis: 0.86, sure: 3.2, pivot: [0, 1.62, 1.5], ileri: 0.08, carp: [2.6, 3, 8.6],
    dur(K) { sasi(K, 8.4); K.kutu(2.1, 1.35, 1.6, 0, 1.75, 3.2, 'saten', G1); K.kutu(1.9, 0.5, 0.03, 0, 2.05, 4.01, 'parlak', 0x4f6a74); for (const s of [-1, 1]) { K.kutu(0.03, 0.5, 0.9, s * 1.06, 2.05, 3.3, 'parlak', 0x4f6a74); K.kutu(0.08, 0.3, 0.16, s * 1.2, 2.1, 3.8, 'saten', DM); } K.kutu(2.2, 0.22, 0.2, 0, 1.05, 4.15, 'metal', DM); },
    tabla(K) { K.silindir(0.85, 0.95, 0.3, 0, 1.3, 1.5, 'metal', DM, { s: 24 }); for (const s of [-1, 1]) K.kutu(0.14, 0.7, 0.9, s * 0.95, 1.62, 1.5, 'saten', G1); K.kutu(0.5, 0.4, 0.5, 1.25, 1.5, 1.7, 'saten', G2); },
    kol(K) { K.kutu(1.9, 0.12, 3.2, 0, -0.02, -0.9, 'saten', G2); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = (i - 1.5) * 0.4, y = 0.24 + j * 0.36; K.silindir(0.15, 0.15, 3.1, x, y, -0.95, 'saten', G1, { rx: PI / 2, s: 16, acik: true }); K.silindir(0.142, 0.142, 3.1, x, y, -0.95, 'duz', 0x141412, { rx: PI / 2, s: 14, acik: true }); K.simit(0.148, 0.014, x, y, -2.5, 'metal', 0x8b8d86, { s: 16 }); } for (const z of [-2.3, -1.2, 0.2]) { K.kutu(1.78, 0.06, 0.08, 0, 1.17, z, 'metal', DM); for (const s of [-1, 1]) K.kutu(0.06, 1.2, 0.08, s * 0.86, 0.58, z, 'metal', DM); } piston(K, [0.6, -0.05, -0.8], [0.6, -0.7, 0.0]); },
    yuva: Array.from({ length: 12 }, (_, i) => [((i % 4) - 1.5) * 0.4, 0.24 + ((i / 4) | 0) * 0.36]) },
  sahbaz: { dinlen: 0.0, atis: 0.92, sure: 3.6, pivot: [0, 1.95, 0.7], ileri: 0.9, carp: [2.6, 2.6, 4.6],
    dur(K) { beton(K, 7, 9); K.torna([[1.35, 0.1], [1.3, 0.35], [0.95, 0.5], [0.9, 0.95]], 0, 0, 0, 'saten', G2, { s: 26 }); for (let i = 0; i < 12; i++) { const a = i * PI / 6; K.silindir(0.05, 0.05, 0.08, Math.sin(a) * 1.18, 0.4, Math.cos(a) * 1.18, 'metal', 0x9a9c96, { s: 6 }); } K.kutu(0.7, 1.1, 0.5, 2.6, 0.7, 2.8, 'saten', G1); K.kutu(0.5, 0.3, 0.02, 2.6, 0.95, 3.06, 'parlak', 0x20323a); K.boru([[2.3, 0.2, 2.8], [1.6, 0.16, 2.0], [0.9, 0.3, 0.8]], 0.05, 'duz', 0x1e1e1c); },
    tabla(K) { K.silindir(0.88, 0.95, 0.24, 0, 1.05, 0, 'metal', DM, { s: 26 }); for (const s of [-1, 1]) K.profil([[-0.55, 0], [1.0, 0], [0.95, 0.9], [0.4, 0.95]], 0.14, s * 0.32, 1.15, 0, 'saten', G1, { ry: -PI / 2 }); K.kutu(0.6, 0.5, 0.7, 0, 1.35, -0.6, 'saten', G2); },
    kol(K) { K.kutu(0.3, 0.3, 4.6, 0, 0, -1.5, 'saten', G1); for (const s of [-1, 1]) { K.kutu(0.16, 0.16, 4.4, s * 0.52, 0.02, -1.4, 'metal', DM); for (const z of [0.5, -1.4, -3.2]) { K.kutu(1.2, 0.12, 0.14, 0, -0.02, z, 'saten', G2); K.kutu(0.3, 0.1, 0.16, s * 0.52, 0.1, z, 'metal', 0x8b8d86); } } K.silindir(0.16, 0.16, 0.9, 0, 0, 0, 'metal', 0x9a9c96, { rz: PI / 2, s: 14 }); piston(K, [0, -0.15, -1.3], [0, -0.75, -0.3]); },
    yuva: [[-0.52, 0.42], [0.52, 0.42]] },
  kesisleme: { dinlen: 0.0, atis: 0.62, sure: 4.2, pivot: [0, 1.55, 3.0], ileri: 0.2, carp: [2.6, 3.2, 9],
    dur(K) { sasi(K, 9); K.kutu(1.2, 0.8, 1.2, 0, 1.55, 3.9, 'saten', G2); K.kutu(0.9, 0.3, 0.02, 0, 1.7, 4.51, 'duz', 0x20221f); },
    tabla(K) { for (const s of [-1, 1]) K.kutu(0.16, 0.8, 0.8, s * 0.82, 1.5, 3.0, 'saten', G1); },
    kol(K) { const u = 6.2, w = 1.3, z = -u / 2 + 0.3; for (const s of [-1, 1]) { K.kutu(0.06, w, u, s * w / 2, w / 2, z, 'saten', G1); K.kutu(w + 0.1, 0.06, u, 0, w / 2 + s * w / 2, z, 'saten', G1); for (let q = 0; q < 6; q++) { K.kutu(0.05, w, 0.08, s * (w / 2 + 0.05), w / 2, 0.1 - q * 1.18, 'saten', G2); K.kutu(w + 0.14, 0.05, 0.08, 0, w / 2 + s * (w / 2 + 0.05), 0.1 - q * 1.18, 'saten', G2); } } K.kutu(w, w, 0.05, 0, w / 2, 0.28, 'saten', G2); for (const s of [-1, 1]) K.kutu(0.04, w - 0.1, u - 0.1, s * (w / 2 - 0.05), w / 2, z, 'duz', 0x1c1d1a); for (const s of [-1, 1]) piston(K, [s * 0.5, -0.05, -2.6], [s * 0.5, -0.5, -0.6]); },
    kapak: { pivot: [0, 1.36, -5.92], ac: 1.9, ciz(K) { K.kutu(1.36, 1.36, 0.08, 0, -0.68, 0, 'saten', G1); K.kutu(0.9, 0.06, 0.06, 0, -0.68, -0.06, 'metal', DM); K.kutu(0.06, 0.9, 0.06, 0, -0.68, -0.06, 'metal', DM); K.yaprak(0.5, 0.25, 0.3, -0.3, -0.045, 'atlas', 0xffffff, { ry: PI, uv: uyari() }); } },
    yuva: [[0, 0.65]], kanatGizle: true },
  alaz: { dinlen: 0.0, atis: 1.08, sure: 4.4, pivot: [0, 2.0, 1.2], ileri: 1.1, carp: [2.8, 2.8, 5.4],
    dur(K) { beton(K, 7.5, 10); K.kutu(2.6, 0.5, 3.6, 0, 0.35, 0.6, 'saten', G2, { daralt: 0.1 }); for (const s of [-1, 1]) for (const z of [-1, 2.2]) { K.kutu(0.9, 0.16, 0.5, s * 1.6, 0.22, z, 'metal', DM); K.silindir(0.09, 0.09, 0.2, s * 1.8, 0.34, z, 'metal', 0x9a9c96, { s: 8 }); } K.kutu(0.7, 1.2, 0.5, -2.9, 0.74, 3, 'saten', G1); K.boru([[-2.6, 0.2, 3], [-1.8, 0.16, 2.2], [-1.0, 0.4, 1.4]], 0.06, 'duz', 0x1e1e1c); },
    tabla(K) { K.silindir(1.0, 1.1, 0.26, 0, 0.72, 0.6, 'metal', DM, { s: 26 }); for (const s of [-1, 1]) K.profil([[-0.5, 0], [1.4, 0], [1.3, 1.25], [0.8, 1.3]], 0.18, s * 0.62, 0.84, 0.0, 'saten', G1, { ry: -PI / 2 }); },
    kol(K) { K.kutu(0.7, 0.34, 5.2, 0, 0, -1.5, 'saten', G1); for (const s of [-1, 1]) K.kutu(0.1, 0.16, 5.0, s * 0.24, 0.24, -1.5, 'metal', DM); for (const z of [0.6, -0.8, -2.4, -3.8]) { K.kutu(1.0, 0.1, 0.18, 0, 0.18, z, 'saten', G2); K.simit(0.47, 0.035, 0, 0.72, z, 'metal', 0x6d716a, { s: 22, yay: PI, rz: PI }); } K.silindir(0.2, 0.2, 1.5, 0, 0, 0, 'metal', 0x9a9c96, { rz: PI / 2, s: 16 }); piston(K, [0, -0.17, -1.6], [0, -1.0, -0.3]); },
    yuva: [[0, 0.72]] },
  zelzele: { dinlen: 0.0, atis: PI / 2, sure: 6.5, pivot: [0, 1.15, 0.9], ileri: 0.0, carp: [2.4, 2.4, 9], dik: true,
    dur(K) { dikeyKaide(K, 9.5, 0x55594c); }, kol(K) { sirt(K, 7.6, 0.5, G1); }, yuva: [[0, 0.72]], dipZ: -0.35 },
  tulpar: { dinlen: 0.0, atis: PI / 2, sure: 8, pivot: [0, 1.3, 0.9], ileri: 0.0, carp: [2.6, 2.6, 11.5], dik: true,
    dur(K) { dikeyKaide(K, 12.6, 0x6a6e60); }, kol(K) { sirt(K, 10.2, 0.6, 0x8b8f80); }, yuva: [[0, 0.85]], dipZ: -0.35 },
  gokboru: { dinlen: 0.12, atis: 0.9, sure: 1.6, pivot: [0, 1.85, 0.2], ileri: 0.2, carp: [2.6, 2.6, 3.4],
    dur(K) { beton(K, 6, 6); K.torna([[1.2, 0.1], [1.15, 0.3], [0.8, 0.45], [0.75, 1.0]], 0, 0, 0, 'saten', G2, { s: 24 }); K.cubuk([2.3, 0, -1.8], [2.3, 3.4, -1.8], 0.09, 'metal', 0x6d736f, { s: 8 }); },
    tabla(K) { K.silindir(0.78, 0.84, 0.22, 0, 1.1, 0, 'metal', DM, { s: 24 }); for (const s of [-1, 1]) K.kutu(0.14, 0.95, 0.7, s * 1.02, 1.62, 0.1, 'saten', G1); K.kutu(2.2, 0.14, 0.9, 0, 1.2, 0.1, 'saten', G1); K.kutu(0.5, 0.4, 0.4, 0, 1.45, 0.4, 'saten', G2); },
    kol(K) { for (const s of [-1, 1]) for (const q of [0, 1]) { const x = s * 0.46, y = 0.0 + q * 0.56; for (const [w, h, dx, dy] of [[0.5, 0.04, 0, 0.24], [0.5, 0.04, 0, -0.24], [0.04, 0.5, 0.24, 0], [0.04, 0.5, -0.24, 0]]) K.kutu(w, h, 3.9, x + dx, y + dy, -1.5, 'saten', G1); for (const z of [0.3, -1.4, -3.2]) K.kutu(0.56, 0.56, 0.06, x, y, z, 'saten', G2, { atla: 'on,arka' }); } K.silindir(0.13, 0.13, 2.1, 0, 0.28, 0, 'metal', 0x9a9c96, { rz: PI / 2, s: 12 }); },
    yuva: [[-0.46, 0], [0.46, 0], [-0.46, 0.56], [0.46, 0.56]] }
};
function dikeyKaide(K, u, renk) {
  beton(K, 9, u + 5); K.kutu(3.0, 0.3, 3.0, 0, 0.26, 0.9, 'metal', 0x45483f); for (let i = 0; i < 4; i++) { K.it(0, 0.4, 0.9, i * PI / 2); K.kutu(0.22, 0.5, 0.5, 0, 0.2, 0.95, 'metal', DM); K.cek(); }
  /* alev saptırıcı oluk */ K.profil([[-1.2, 0], [1.2, 0], [0, 0.75]], 2.4, 0, 0.2, 3.1, 'beton', 0x6f6c62, { ry: PI / 2 }); K.kutu(2.6, 0.02, 3.2, 0, 0.15, 4.6, 'duz', 0x2a2825);
  /* yatak ayakları */ for (const z of [-u * 0.35, -u * 0.62]) { for (const s of [-1, 1]) K.cubuk([s * 0.9, 0.1, z], [s * 0.45, 0.95, z], 0.09, 'metal', 0x5f6650, { s: 8 }); K.kutu(1.3, 0.14, 0.24, 0, 0.98, z, 'metal', DM); }
  /* bakım kulesi */ const kx = 2.5, h = u * 0.86; for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([kx + s * 0.8, 0, 0.9 + q * 0.8], [kx + s * 0.8, h, 0.9 + q * 0.8], 0.06, 'metal', renk, { s: 7 });
  for (let y = 2.2; y < h; y += 2.2) { K.kutu(1.7, 0.06, 1.7, kx, y, 0.9, 'metal', 0x6d716a); K.kutu(0.9, 0.05, 0.9, kx - 1.2, y, 0.9, 'metal', 0x6d716a); for (const s of [-1, 1]) { K.kutu(1.7, 0.04, 0.04, kx, y + 0.95, 0.9 + s * 0.82, 'metal', SARI); K.cubuk([kx - 0.8, y - 2.2, 0.9 + s * 0.8], [kx + 0.8, y, 0.9 + s * 0.8], 0.03, 'metal', renk, { s: 5 }); } K.kutu(0.04, 0.04, 1.7, kx + 0.82, y + 0.95, 0.9, 'metal', SARI); K.kutu(0.2, 0.1, 0.1, kx - 0.5, y + 1.7, 0.2, 'isik', 0xfff0cf); }
  for (let y = 0.3; y < h; y += 0.32) K.kutu(0.4, 0.03, 0.03, kx + 0.5, y, 1.76, 'metal', 0x9a9c96); K.kure(0.12, kx, h + 0.2, 0.9, 'isik', 0xff3a2a, { s: 10 });
  K.kutu(0.8, 1.2, 0.5, -3.2, 0.74, 3.4, 'saten', G1); K.boru([[-3.0, 0.2, 3.4], [-2, 0.16, 2.6], [-1.2, 0.3, 1.4]], 0.07, 'duz', 0x1e1e1c);
}
function sirt(K, u, r, renk) {
  for (const s of [-1, 1]) K.kutu(0.14, 0.2, u, s * r * 0.8, -0.02, -u / 2 + 0.3, 'saten', renk); for (let i = 0; i <= Math.round(u / 0.9); i++) { const z = 0.3 - i * 0.9; K.kutu(r * 1.7, 0.1, 0.1, 0, -0.02, z, 'saten', renk); if (z - 0.9 > -u + 0.2) K.cubuk([-r * 0.8, -0.02, z], [r * 0.8, -0.02, z - 0.9], 0.03, 'metal', renk, { s: 5 }); }
  for (const z of [-u * 0.2, -u * 0.55, -u * 0.86]) { K.simit(r * 1.05, 0.05, 0, r + 0.24, z, 'metal', 0xd9a92e, { s: 26, yay: PI * 1.1, rz: PI * 0.95 }); K.kutu(0.3, 0.24, 0.2, 0, 0.1, z, 'metal', DM); }
  K.silindir(0.2, 0.2, r * 2.4, 0, 0, 0, 'metal', 0x9a9c96, { rz: PI / 2, s: 16 }); for (const s of [-1, 1]) piston(K, [s * r * 0.8, -0.1, -u * 0.34], [s * r * 0.8, -0.85, -0.6]);
}
/** Kolun ve tablanın iki yanına dizilen ayrıntılar: [genişlik yarısı, y, z orta, uzunluk, yükseklik] */
const EK_KOL = { dolu: [0.955, 0.0, -0.9, 3.0, 0.12], sahbaz: [0.155, 0, -1.5, 4.4, 0.28], kesisleme: [0.68, 0.65, -2.8, 5.8, 1.1], alaz: [0.355, 0, -1.5, 5.0, 0.32], gokboru: [0.72, 0.28, -1.5, 3.7, 0.9] }, EK_TABLA = { dolu: [1.03, 1.62, 1.5, 0.8, 0.62], alaz: [0.72, 1.35, 0.5, 1.2, 0.7], gokboru: [1.10, 1.62, 0.1, 0.62, 0.85], kesisleme: [0.91, 1.5, 3.0, 0.7, 0.7] };
const yanlar = (K, E, t) => { if (E) for (const s of [-1, 1]) yuzey(K, { x: s * E[0], y: E[1], z: E[2], ry: s * PI / 2, g: E[3], h: E[4], tohum: t + s * 3, yog: 1.25, renk: G1, kenar: G2 }); };
/** Bir rampanın hareketli iskeleti. */
export function rampaGrubu(k) {
  const T = RAMPALAR[k], F = FUZELER[k], kok = new THREE.Group(), tabla = new THREE.Group(), kol = new THREE.Group(); kok.name = 'rampa-' + k;
  if (T.tabla) tabla.add(parca((K) => { K.it(-T.pivot[0], 0, -T.pivot[2]); T.tabla(K); yanlar(K, EK_TABLA[k], 31); K.cek(); }, { ad: 'rampa' })); tabla.position.set(T.pivot[0], 0, T.pivot[2]); kol.position.set(0, T.pivot[1], 0); kol.add(parca((K) => { T.kol(K); yanlar(K, EK_KOL[k], 17); if (k === 'dolu') for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = (i - 1.5) * 0.4, y = 0.24 + j * 0.36; K.simit(0.153, 0.012, x, y, 0.55, 'metal', 0x8b8d86, { s: 18, k: 6 }); K.boru([[x + 0.05, y - 0.1, 0.6], [x + 0.1, y - 0.16, 0.74], [x * 0.7, 0.05, 0.8]], 0.009, 'duz', 0x17191a, { s: 5, n: 12 }); } }, { ad: 'rampa' })); tabla.add(kol); kok.add(tabla);
  let kapak = null; if (T.kapak) { kapak = new THREE.Group(); kapak.position.set(...T.kapak.pivot); kapak.add(parca(T.kapak.ciz, { ad: 'rampa' })); kol.add(kapak); }
  const yuk = T.yuva.map(([x, y]) => { const f = fuzeGrubu(k); f.rotation.x = -PI / 2; f.position.set(x, y, T.dipZ ?? T.ileri); kol.add(f); return f; }); kol.rotation.x = T.dinlen; void F; return { kok, tabla, kol, kapak, yuk, T };
}

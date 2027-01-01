/* ============================================================
   Urunler.js — RAF ÜRÜNLERİ

   Market, bakkal, eczane rafları eskiden rastgele renkli
   kutulardı. Burada her ürünün adı, markası, ambalajı ve
   etiketi var. Markaların tamamı uydurmadır.
   ============================================================ */

import * as THREE from 'three';
import { yerlestir } from '../core/Kurucu.js';
import { atlasCiz } from './YapiMalzeme.js';

/* s: kutu | sise | teneke | paket | kavanoz | rulo ; o: [en, boy, derin] (m) */
const U = (ad, marka, z, y, s, o, sim) => ({ ad, marka, z, y, s, o, sim });
export const URUNLER = {
  cay: U('SİYAH ÇAY', 'SINIRBOYU', '#8e1f1c', '#f6e2a2', 'paket', [0.13, 0.2, 0.08], 'yaprak'),
  kahve: U('TÜRK KAHVESİ', 'KÖZDE', '#3b2115', '#e9c27a', 'paket', [0.1, 0.15, 0.06], 'fincan'),
  seker: U('KÜP ŞEKER', 'PANCARCI', '#1f5a9a', '#ffffff', 'kutu', [0.18, 0.1, 0.1], 'kare'),
  un: U('BUĞDAY UNU', 'TOKDEĞİRMEN', '#efe7d2', '#a5371f', 'paket', [0.16, 0.26, 0.1], 'basak'),
  makarna: U('BURGU MAKARNA', 'HASATLI', '#1d3f86', '#ffd44a', 'paket', [0.15, 0.21, 0.07], 'dalga'),
  pirinc: U('PİLAVLIK PİRİNÇ', 'KEKLİKLİ', '#2f7a43', '#ffffff', 'paket', [0.14, 0.2, 0.08], 'basak'),
  bulgur: U('KÖY BULGURU', 'BOZKIRCA', '#c98a2b', '#3b2412', 'paket', [0.14, 0.2, 0.08], 'basak'),
  mercimek: U('KIRMIZI MERCİMEK', 'ÜÇTEPELİ', '#c4501f', '#fff1d8', 'paket', [0.14, 0.19, 0.08], 'nokta'),
  yag: U('AYÇİÇEK YAĞI', 'GÜNEBAKANLI', '#f1c21b', '#7a3a08', 'sise', [0.11, 0.3, 0.11], 'gunes'),
  zeytinyagi: U('ZEYTİNYAĞI', 'DALINDAN', '#5d6b22', '#f4ecc0', 'teneke', [0.14, 0.24, 0.1], 'yaprak'),
  salca: U('DOMATES SALÇASI', 'KIZILBAHÇE', '#c01d18', '#ffe9b0', 'konserve', [0.1, 0.12, 0.1], 'daire'),
  bezelye: U('BEZELYE KONSERVE', 'TARLABAŞLI', '#2d7d3a', '#f7f3c8', 'konserve', [0.085, 0.11, 0.085], 'nokta'),
  ton: U('TON BALIĞI', 'DERİNSU', '#164a78', '#e6f0f5', 'konserve', [0.09, 0.045, 0.09], 'balik'),
  tursu: U('KARIŞIK TURŞU', 'FIÇICI', '#6f7d28', '#ffffff', 'kavanoz', [0.1, 0.16, 0.1], 'yaprak'),
  bal: U('ÇİÇEK BALI', 'ARIKOVANLI', '#e09a1d', '#4a2606', 'kavanoz', [0.085, 0.12, 0.085], 'petek'),
  recel: U('VİŞNE REÇELİ', 'KIZILBAHÇE', '#7e1230', '#ffe4e0', 'kavanoz', [0.085, 0.12, 0.085], 'daire'),
  zeytin: U('SİYAH ZEYTİN', 'DALINDAN', '#26231f', '#d8c68a', 'kavanoz', [0.095, 0.14, 0.095], 'nokta'),
  biskuvi: U('KAKAOLU BİSKÜVİ', 'ÇITIRIK', '#5a2c14', '#ffd98c', 'kutu', [0.2, 0.07, 0.06], 'daire'),
  cikolata: U('FINDIKLI ÇİKOLATA', 'FINDIKKALE', '#4b1d5e', '#f5c95a', 'kutu', [0.09, 0.17, 0.018], 'kare'),
  kraker: U('TUZLU KRAKER', 'ÇITIRIK', '#c93024', '#fff3c4', 'kutu', [0.17, 0.12, 0.05], 'dalga'),
  cips: U('PATATES CİPSİ', 'KITIRDAK', '#e6b418', '#a81b16', 'poset', [0.17, 0.24, 0.08], 'dalga'),
  lokum: U('FISTIKLI LOKUM', 'SARAYCIK', '#b13a63', '#fff0d8', 'kutu', [0.2, 0.05, 0.14], 'kare'),
  gazoz: U('GAZOZ', 'KÖZLÜPINAR', '#2b8f6b', '#ffffff', 'sise', [0.065, 0.24, 0.065], 'kabarcik'),
  kola: U('KOLA', 'KARAGÖL', '#8c1111', '#ffffff', 'sise', [0.085, 0.3, 0.085], 'kabarcik'),
  su: U('KAYNAK SUYU', 'SERİNCEM', '#2f86c4', '#ffffff', 'sise', [0.08, 0.29, 0.08], 'dalga'),
  meyvesuyu: U('KAYISI NEKTARI', 'MEYVELİK', '#ee8a1f', '#ffffff', 'kutu', [0.08, 0.2, 0.065], 'daire'),
  sut: U('GÜNLÜK SÜT', 'BEYAZOVA', '#f2f4f6', '#1c5aa6', 'kutu', [0.085, 0.21, 0.07], 'inek'),
  yogurt: U('KÖY YOĞURDU', 'BEYAZOVA', '#e9eef2', '#1c5aa6', 'kova', [0.17, 0.14, 0.17], 'inek'),
  ayran: U('YAYIK AYRANI', 'BEYAZOVA', '#d8e6ee', '#174a86', 'konserve', [0.07, 0.11, 0.07], 'kabarcik'),
  peynir: U('BEYAZ PEYNİR', 'BEYAZOVA', '#f4f1e4', '#a5371f', 'teneke', [0.17, 0.1, 0.17], 'inek'),
  deterjan: U('ÇAMAŞIR TOZU', 'KÖPÜKLÜ', '#1669b8', '#fff36b', 'kutu', [0.2, 0.28, 0.1], 'kabarcik'),
  bulasik: U('BULAŞIK SIVISI', 'PIRILTI', '#3aa655', '#ffffff', 'sise', [0.075, 0.25, 0.05], 'kabarcik'),
  sabun: U('DEFNE SABUNU', 'HAMAMCI', '#7a8f4a', '#fffbe0', 'kutu', [0.1, 0.05, 0.07], 'yaprak'),
  kagit: U('TUVALET KÂĞIDI', 'PAMUKÇA', '#c9dff0', '#2a5c8f', 'poset', [0.24, 0.24, 0.2], 'nokta'),
  kolonya: U('LİMON KOLONYASI', 'BAYRAMLIK', '#d9d13f', '#2c5a24', 'sise', [0.07, 0.2, 0.05], 'daire'),
  sampuan: U('ŞAMPUAN', 'PIRILTI', '#7b3fa0', '#ffffff', 'sise', [0.075, 0.21, 0.045], 'dalga'),
  dismacunu: U('DİŞ MACUNU', 'İNCİBEYAZ', '#cc2030', '#ffffff', 'kutu', [0.19, 0.045, 0.04], 'dalga'),
  pil: U('KALIN PİL', 'GÜRPİL', '#1c1c1c', '#f0b51c', 'kutu', [0.09, 0.12, 0.03], 'simsek'),
  /* eczane */
  agrikesici: U('AĞRI KESİCİ', 'ŞİFACAN', '#ffffff', '#c02b2b', 'kutu', [0.11, 0.06, 0.03], 'arti'),
  sargi: U('SARGI BEZİ', 'ŞİFACAN', '#e8f1ee', '#1f7a5a', 'kutu', [0.09, 0.09, 0.06], 'arti'),
  surup: U('ÖKSÜRÜK ŞURUBU', 'NEFESLİK', '#f5efe0', '#7a3d9a', 'kutu', [0.07, 0.14, 0.06], 'arti'),
  vitamin: U('C VİTAMİNİ', 'ZİNDE', '#f39a1e', '#ffffff', 'kutu', [0.06, 0.13, 0.06], 'gunes'),
  krem: U('EL KREMİ', 'YUMUŞACIK', '#f3c7d3', '#8a2450', 'kutu', [0.14, 0.05, 0.04], 'dalga'),
  tentur: U('TENTÜRDİYOT', 'ŞİFACAN', '#5a2a12', '#ffffff', 'sise', [0.05, 0.11, 0.05], 'arti'),
  /* kırtasiye */
  defter: U('ÇİZGİLİ DEFTER', 'HECE', '#2a6db0', '#ffffff', 'kutu', [0.16, 0.22, 0.012], 'dalga'),
  boya: U('KURU BOYA', 'GÖKKUŞAĞI', '#e2492f', '#fff59a', 'kutu', [0.18, 0.09, 0.02], 'dalga'),
  /* Volkarya */
  votka: U('ВОДКА', 'ДРЕНОВА', '#eef2f2', '#1d4a86', 'sise', [0.078, 0.29, 0.078], 'simsek'),
  kvas: U('ХЛЕБНЫЙ КВАС', 'БОЧКА', '#6a3a14', '#f4d48a', 'sise', [0.085, 0.27, 0.085], 'kabarcik'),
  bors: U('БОРЩ', 'СТОЛОВАЯ', '#8a1526', '#ffe9d8', 'kavanoz', [0.1, 0.16, 0.1], 'daire'),
  karaekmek: U('ЧЁРНЫЙ ХЛЕБ', 'КОЛОС', '#4a2c18', '#e9c98a', 'kutu', [0.2, 0.11, 0.1], 'basak'),
  lahana: U('КАПУСТА', 'ПОГРЕБ', '#c9d08a', '#3b5a1e', 'kavanoz', [0.1, 0.17, 0.1], 'yaprak'),
  balik: U('ШПРОТЫ', 'СЕВЕР', '#1d3a4a', '#e9c25a', 'konserve', [0.11, 0.045, 0.11], 'balik'),
  volkcay: U('ЧАЙ', 'САМОВАР', '#1f4a3a', '#f0d48a', 'paket', [0.11, 0.18, 0.07], 'fincan'),
  karabugday: U('ГРЕЧКА', 'КОЛОС', '#b98a4a', '#3b2110', 'paket', [0.14, 0.2, 0.08], 'nokta'),
  /* Kasraq */
  hurma: U('تمر', 'الواحة', '#5a2c14', '#ecc98a', 'kutu', [0.2, 0.07, 0.14], 'yaprak'),
  nar: U('عصير رمان', 'البستان', '#9a1a2c', '#ffe2d2', 'sise', [0.075, 0.25, 0.075], 'daire'),
  zahter: U('زعتر', 'الجبل', '#55662c', '#f2e8c2', 'paket', [0.11, 0.17, 0.06], 'yaprak'),
  susam: U('سمسم', 'الطاحونة', '#d9b87a', '#4a2c12', 'paket', [0.13, 0.19, 0.08], 'nokta'),
  nohut: U('حمص', 'السوق', '#c98a2b', '#fff3d2', 'konserve', [0.095, 0.12, 0.095], 'nokta'),
  kasyag: U('زيت زيتون', 'الجبل', '#6a7a2a', '#f4ecc0', 'teneke', [0.14, 0.24, 0.1], 'yaprak'),
  kascay: U('شاي بالنعناع', 'القافلة', '#1f5a55', '#e9d9a8', 'kutu', [0.12, 0.15, 0.07], 'fincan'),
  kasbal: U('عسل', 'الواحة', '#d99a24', '#4a2606', 'kavanoz', [0.085, 0.12, 0.085], 'petek'),
  kitap: U('MASAL KİTABI', 'HECE', '#3a8f62', '#ffeaa8', 'kutu', [0.15, 0.21, 0.025], 'gunes')
};

const isle = (u) => (c, w, h) => {
  c.fillStyle = u.z; c.fillRect(0, 0, w, h);
  /* simge alanı */
  c.save(); c.globalAlpha = 0.95; c.fillStyle = u.y; c.strokeStyle = u.y; c.lineWidth = w * 0.03;
  const X = w / 2, Y = h * 0.66, R = Math.min(w, h) * 0.2;
  switch (u.sim) {
    case 'yaprak': for (let i = -1; i <= 1; i++) { c.save(); c.translate(X, Y + R); c.rotate(i * 0.6); c.beginPath(); c.ellipse(0, -R, R * 0.36, R, 0, 0, 7); c.fill(); c.restore(); } break;
    case 'basak': for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { c.beginPath(); c.ellipse(X + s * R * 0.32, Y - R + i * R * 0.42, R * 0.32, R * 0.16, s * -0.7, 0, 7); c.fill(); } c.fillRect(X - 1, Y - R, 2, R * 2.2); break;
    case 'gunes': c.beginPath(); c.arc(X, Y, R * 0.55, 0, 7); c.fill(); for (let i = 0; i < 12; i++) { c.save(); c.translate(X, Y); c.rotate(i * Math.PI / 6); c.beginPath(); c.moveTo(-R * 0.14, -R * 0.65); c.lineTo(R * 0.14, -R * 0.65); c.lineTo(0, -R * 1.15); c.fill(); c.restore(); } break;
    case 'daire': c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); c.globalAlpha = 0.35; c.fillStyle = u.z; c.beginPath(); c.arc(X + R * 0.25, Y - R * 0.25, R * 0.5, 0, 7); c.fill(); break;
    case 'nokta': for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(X + (i % 3 - 1) * R * 0.75, Y + (Math.floor(i / 3) - 1) * R * 0.75, R * 0.3, 0, 7); c.fill(); } break;
    case 'kare': for (let i = 0; i < 6; i++) c.fillRect(X + (i % 3 - 1.5) * R * 0.8 + 2, Y + (Math.floor(i / 3) - 1) * R * 0.8 + 2, R * 0.72, R * 0.72); break;
    case 'dalga': for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(w * 0.15 + i * w * 0.035, Y + (k - 1) * R * 0.6 + Math.sin(i * 0.9) * R * 0.2); c.stroke(); } break;
    case 'kabarcik': for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(X + Math.sin(i * 2.4) * R * 1.1, Y + Math.cos(i * 1.7) * R, R * (0.14 + (i % 3) * 0.1), 0, 7); c.fill(); } break;
    case 'petek': for (let i = 0; i < 7; i++) { const a = i * Math.PI / 3, q = i ? R * 0.72 : 0; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(X + Math.cos(a) * q + Math.cos(k * Math.PI / 3) * R * 0.36, Y + Math.sin(a) * q + Math.sin(k * Math.PI / 3) * R * 0.36); c.fill(); } break;
    case 'balik': c.beginPath(); c.ellipse(X, Y, R, R * 0.45, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(X + R * 0.8, Y); c.lineTo(X + R * 1.4, Y - R * 0.4); c.lineTo(X + R * 1.4, Y + R * 0.4); c.fill(); break;
    case 'fincan': c.beginPath(); c.arc(X, Y, R * 0.7, 0, Math.PI); c.fill(); c.beginPath(); c.arc(X + R * 0.75, Y + R * 0.18, R * 0.25, 0, 7); c.stroke(); c.fillRect(X - R, Y + R * 0.75, R * 2, R * 0.14); break;
    case 'inek': c.beginPath(); c.ellipse(X, Y, R * 1.1, R * 0.7, 0, 0, 7); c.fill(); c.fillStyle = u.z; c.beginPath(); c.ellipse(X - R * 0.3, Y - R * 0.1, R * 0.35, R * 0.25, 0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(X + R * 0.45, Y + R * 0.15, R * 0.25, R * 0.2, 0, 0, 7); c.fill(); break;
    case 'simsek': c.beginPath(); c.moveTo(X + R * 0.2, Y - R); c.lineTo(X - R * 0.5, Y + R * 0.15); c.lineTo(X, Y + R * 0.15); c.lineTo(X - R * 0.2, Y + R); c.lineTo(X + R * 0.5, Y - R * 0.2); c.lineTo(X, Y - R * 0.2); c.fill(); break;
    default: c.fillRect(X - R * 0.22, Y - R * 0.8, R * 0.44, R * 1.6); c.fillRect(X - R * 0.8, Y - R * 0.22, R * 1.6, R * 0.44);
  }
  c.restore();
  /* marka bandı */
  c.fillStyle = u.y; c.fillRect(0, h * 0.1, w, h * 0.2);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  let p = h * 0.16; do { c.font = `900 ${p}px Arial`; p *= 0.94; } while (c.measureText(u.marka).width > w * 0.9 && p > 5);
  c.fillStyle = u.z; c.fillText(u.marka, w / 2, h * 0.205);
  p = h * 0.12; do { c.font = `700 ${p}px Arial`; p *= 0.94; } while (c.measureText(u.ad).width > w * 0.9 && p > 5);
  c.fillStyle = u.y; c.fillText(u.ad, w / 2, h * 0.39);
  c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, h * 0.94, w, h * 0.06);
};
const etiket = (k) => { const u = URUNLER[k], w = 120, h = Math.max(48, Math.min(150, Math.round(w * u.o[1] / u.o[0]))); return atlasCiz('u|' + k, w, h, isle(u)); };
const hex = (s) => parseInt(s.slice(1), 16);

/** Tek ürün: K üzerinde (x, y=taban, z), ön yüzü +Z. */
export function urunKoy(K, ad, x, y, z, ry = 0) {
  const u = URUNLER[ad]; if (!u) return;
  const [g, h, d] = u.o, uv = etiket(ad), r = hex(u.z);
  K.it(x, y, z, ry);
  if (u.s === 'sise') {
    const cam = ad === 'su' ? 0x9fc9dd : ad === 'yag' ? 0xe5b93a : ad === 'kola' ? 0x24100c : ad === 'votka' ? 0xcfe0e2 : ad === 'nar' ? 0x6a0e1c : ad === 'kvas' ? 0x4a260c : ad === 'gazoz' ? 0x3a8a68 : ad === 'tentur' ? 0x3a1a0c : r;
    K.torna([[0.001, 0], [g / 2, 0.004], [g / 2, h * 0.62], [g * 0.44, h * 0.7], [g * 0.17, h * 0.84], [g * 0.17, h * 0.93], [0.001, h * 0.93]], 0, 0, 0, 'parlak', cam, { s: 7 });
    K.silindir(g * 0.2, g * 0.2, h * 0.07, 0, h * 0.965, 0, 'saten', hex(u.y), { s: 8 });
    K.yaprak(g * 0.98, h * 0.36, 0, h * 0.34, g / 2 + 0.002, 'atlas', 0xffffff, { uv });
  } else if (u.s === 'konserve') {
    K.silindir(g / 2, g / 2, h, 0, h / 2, 0, 'saten', r, { s: 8 });
    K.silindir(g / 2 + 0.002, g / 2 + 0.002, 0.006, 0, h - 0.003, 0, 'metal', 0xc9c9c2, { s: 10 });
    K.yaprak(g * 0.92, h * 0.86, 0, h / 2, g / 2 + 0.002, 'atlas', 0xffffff, { uv });
  } else if (u.s === 'kavanoz') {
    K.silindir(g / 2, g / 2 * 0.96, h * 0.82, 0, h * 0.41, 0, 'parlak', new THREE.Color(r).multiplyScalar(0.8).getHex(), { s: 10 });
    K.silindir(g * 0.44, g * 0.44, h * 0.16, 0, h * 0.9, 0, 'saten', hex(u.y), { s: 10 });
    K.yaprak(g * 0.9, h * 0.5, 0, h * 0.4, g / 2 + 0.002, 'atlas', 0xffffff, { uv });
  } else if (u.s === 'kova') {
    K.silindir(g / 2, g * 0.43, h, 0, h / 2, 0, 'saten', r, { s: 12 });
    K.silindir(g / 2 + 0.005, g / 2 + 0.005, 0.014, 0, h, 0, 'saten', hex(u.y), { s: 12 });
    K.yaprak(g * 0.8, h * 0.7, 0, h * 0.48, g * 0.487, 'atlas', 0xffffff, { uv });
  } else if (u.s === 'poset') {
    K.kure(1, 0, h / 2, 0, 'saten', r, { o: [g / 2, h / 2 * 0.98, d / 2], s: 8 });
    K.kutu(g * 0.9, h * 0.05, 0.004, 0, h * 0.98, 0, 'saten', r).kutu(g * 0.9, h * 0.05, 0.004, 0, h * 0.03, 0, 'saten', r);
    K.yaprak(g * 0.72, h * 0.72, 0, h / 2, d / 2 * 0.97, 'atlas', 0xffffff, { uv });
  } else {
    K.kutu(g, h, d, 0, h / 2, 0, 'saten', r, { atla: 'alt', daralt: u.s === 'paket' ? 0.06 : 0 });
    K.yaprak(g * (u.s === 'paket' ? 0.94 : 1), h, 0, h / 2, d / 2 + 0.0012, 'atlas', 0xffffff, { uv, rx: u.s === 'paket' ? -0.012 : 0 });
  }
  K.cek();
}

/**
 * Bir raf gözünü doldurur: ürünler sıralı, önde etiket,
 * arkada derinlik, arada satılmış boşluklar.
 */
export function rafDoldur(K, x0, x1, y, z, adlar, { sira = 1, derin = 0.3, rnd = Math.random, yuk = 0.34, bosluk = 0.1 } = {}) {
  let x = x0, i = 0;
  while (i < 60) {
    const ad = adlar[i % adlar.length], u = URUNLER[ad]; i++;
    const [g, h, d] = u.o, adet = Math.max(1, Math.min(4, Math.round(0.42 / g)));
    for (let k = 0; k < adet; k++) {
      if (x + g > x1) return;
      if (rnd() > bosluk) {
        const kat = h * 2 < yuk && u.s !== 'sise' && u.s !== 'poset' ? 2 : 1;
        for (let s = 0; s < Math.min(sira, Math.floor(derin / d) || 1); s++) for (let q = 0; q < kat; q++) {
          /* arka sıradakiler seçilmez: düz kutu yeter */
          if (s) K.kutu(g * 0.92, h * 0.9, d * 0.9, x + g / 2, y + q * h + h * 0.45, z - d / 2 - s * (d + 0.008), 'saten', hex(u.z), { atla: 'alt,arka' });
          else urunKoy(K, ad, x + g / 2, y + q * h, z - d / 2, (rnd() - 0.5) * 0.08);
        }
      }
      x += g + 0.012;
    }
    x += 0.02;
  }
}

/** Meyve sebze kasası. */
export const SEBZE = {
  domates: [0xc62a1c, 0.042], elma: [0xb9331f, 0.042], yesilelma: [0x8fae3a, 0.042], portakal: [0xe57f1a, 0.045], limon: [0xe8cf38, 0.034],
  patates: [0xa78353, 0.045], sogan: [0xb8793b, 0.042], biber: [0x3f7d2a, 0.035], patlican: [0x3a1c46, 0.05], salatalik: [0x3e6f2c, 0.035],
  havuc: [0xe0701c, 0.03], seftali: [0xe59a5c, 0.043], uzum: [0x5c2a5c, 0.016], nar: [0xa82a35, 0.05], lahana: [0x9fbf6a, 0.1], karpuz: [0x2e5a2a, 0.14]
};
export function sebzeKasasi(K, tur, x, y, z, { g = 0.5, d = 0.34, ry = 0, rx = 0, rnd = Math.random, fiyat = null } = {}) {
  const [renk, r] = SEBZE[tur];
  K.it(x, y, z, ry, rx);
  for (const [w, dd, px, pz] of [[g, 0.014, 0, d / 2], [g, 0.014, 0, -d / 2], [0.014, d, g / 2, 0], [0.014, d, -g / 2, 0]]) for (const yy of [0.04, 0.11]) K.kutu(w, 0.05, dd, px, yy, pz, 'ahsap', 0xc79f63);
  for (const s of [-1, 1]) for (const q of [-1, 1]) K.kutu(0.03, 0.16, 0.03, s * (g / 2 - 0.02), 0.08, q * (d / 2 - 0.02), 'ahsap', 0xb98f55);
  K.kutu(g - 0.02, 0.09, d - 0.02, 0, 0.055, 0, 'duz', new THREE.Color(renk).multiplyScalar(0.4).getHex(), { atla: 'alt' });
  const nx = Math.max(1, Math.floor((g - 0.03) / (r * 2))), nz = Math.max(1, Math.floor((d - 0.03) / (r * 2))), uzun = tur === 'biber' || tur === 'patlican' || tur === 'salatalik' || tur === 'havuc';
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const q = 0.86 + rnd() * 0.3, c = new THREE.Color(renk).multiplyScalar(q).getHex();
    K.kure(r * (0.92 + rnd() * 0.12), (i - (nx - 1) / 2) * r * 2 + (rnd() - 0.5) * r * 0.3, 0.1 + r * 0.55 + Math.sin((i + 0.5) / nx * Math.PI) * 0.03 + rnd() * 0.012, (k - (nz - 1) / 2) * r * 2, 'saten', c, { s: r < 0.02 ? 5 : 7, o: uzun ? [0.62, 0.62, 1.7] : [1, 0.94, 1], ry: rnd() * 0.6 });
  }
  if (fiyat) {
    const uv = atlasCiz('f|' + tur + fiyat, 96, 64, (c, w, h) => { c.fillStyle = '#f6efcf'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1b'; c.textAlign = 'center'; c.font = 'bold 15px Arial'; c.fillText(ADLAR[tur] ?? tur.toUpperCase(), w / 2, 20); c.fillStyle = '#b21d17'; c.font = '900 27px Arial'; c.fillText(fiyat + ' ₺', w / 2, 50); });
    K.cubuk([0, 0.12, -d / 2 + 0.02], [0, 0.34, -d / 2 + 0.02], 0.005, 'metal', 0x8c8c84, { s: 4 });
    K.yaprak(0.15, 0.1, 0, 0.36, -d / 2 + 0.028, 'atlas', 0xffffff, { uv });
  }
  K.cek();
}
const ADLAR = { domates: 'DOMATES', elma: 'ELMA', yesilelma: 'YEŞİL ELMA', portakal: 'PORTAKAL', limon: 'LİMON', patates: 'PATATES', sogan: 'SOĞAN', biber: 'BİBER', patlican: 'PATLICAN', salatalik: 'SALATALIK', havuc: 'HAVUÇ', seftali: 'ŞEFTALİ', uzum: 'ÜZÜM', nar: 'NAR', lahana: 'LAHANA', karpuz: 'KARPUZ' };
void yerlestir;

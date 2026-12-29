/* ============================================================
   BORGENEKON — tüfek ustası
   Birinci şahıs uzun namlulu silahların gövdeleri. Her silahın
   KENDİ tarifi vardır: alıcı, kundak, dipçik, şarjör ve nişan
   takımı ayrı profillerden çizilir. Eskiden hepsi tek şablondan
   çıkıyordu; kabza ile şarjör iç içe giriyor, arpacık namlunun
   üstünde havada duruyordu.

   Eksen: +X namlu yönü, y = 0.005 namlu ekseni, metre.
   Kabza merkezi (TABAN) bütün silahlarda aynı tutuşa göredir.
   ============================================================ */

import * as THREE from 'three';
import { pahliKutu, yanProfil, torna, ray } from './Shapes.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { elYonu } from './El.js';
import { Serit } from './Serit.js';

const EKSEN = 0.005;

/* Tutuşlar: sağ el kabzayı sağdan sarar, işaret parmağı tetikte;
   sol el kundağı alttan avuçlar. Parmak açıları radyan
   [kök, orta, uç, yana]. */
export const KABZA = {
  aci: elYonu([0.955, -0.27, -0.10], [0.06, 0.16, 1]),
  parmakBukumu: [[0.30, 0.95, 0.45, 0.05], [1.00, 1.42, 0.86], [1.04, 1.44, 0.88], [1.08, 1.44, 0.88]],
  basparmakBukumu: [0.32, 0.05, 0.42, 0.30]
};
const KUNDAK = {
  parmakBukumu: [[0.62, 0.98, 0.42, 0.05], [0.72, 1.04, 0.44, 0.01], [0.82, 1.06, 0.44, -0.02], [0.92, 1.06, 0.44, -0.05]],
  basparmakBukumu: [-0.22, -0.42, 0.12, 0.12]
};

/* Destek eli kundağa ÇAPRAZ oturur: avuç kundağın altında ve hafif
   solunda, bilekten boğumlara giden eksen önkolun geldiği yöne yakın.
   Eskiden parmaklar namluya dik uzanıyor, önkol arkadan geldiği için
   bilek yetmiş derece yana kırılıyor, el yamuk duruyordu.
     KAVIS  : elin kundak çevresinde alttan sola kayması
     ILERI  : avuç ekseninin namlu yönündeki payı */
const KAVIS = 0.34, ILERI = 0.70;
export function kundakTut(x, alt, yari, { kavis = KAVIS, ileri = ILERI } = {}) {
  const c = Math.cos(kavis), s = Math.sin(kavis), yan = Math.sqrt(1 - ileri * ileri), uz = yari + 0.0155, k = 0.006;
  return { ...KUNDAK, aci: elYonu([ileri, -s * yan, c * yan], [0, -c, -s]), konum: new THREE.Vector3(x - 0.012 * ileri, alt + yari - c * uz + s * k, -s * uz - c * k * 1.6) };
}

let MAL = null;
export function tufekMalzemeleri() {
  if (MAL) return MAL;
  const m = (renk, puruz, metal, yuzey) => silahYuzeyi(
    new THREE.MeshStandardMaterial({ color: renk, roughness: puruz, metalness: metal }), yuzey);
  MAL = {
    celik: m(0x5a6064, 0.40, 0.80, { tane: 0.1, asinma: 0.36 }),
    koyu: m(0x35393c, 0.50, 0.60, { tane: 0.14, asinma: 0.26 }),
    aluminyum: m(0x50555a, 0.50, 0.58, { tane: 0.16, asinma: 0.26 }),
    polimer: m(0x33373a, 0.74, 0.04, { tane: 0.4 }),
    haki: m(0x4a4a34, 0.8, 0.04, { tane: 0.38 }),
    kum: m(0x8a7858, 0.76, 0.05, { tane: 0.34, asinma: 0.05 }),
    ahsap: m(0x5a3016, 0.5, 0.02, { tane: 0.06, lif: 1 }),
    bakalit: m(0x5e2614, 0.42, 0.04, { tane: 0.1, lif: 0.25 }),
    arduvaz: m(0x2c3b43, 0.72, 0.05, { tane: 0.4, asinma: 0.04 }), turuncu: m(0x9a4a1c, 0.7, 0.04, { tane: 0.3 }), bez: m(0x8f7c55, 0.98, 0, { tane: 0.7 }), bez2: m(0x5a3226, 0.98, 0, { tane: 0.7 }), eskiAhsap: m(0x6b4526, 0.78, 0.02, { tane: 0.16, lif: 1 }), eskiCelik: m(0x4c4a46, 0.62, 0.66, { tane: 0.3, asinma: 0.75 }),
    kaucuk: m(0x121314, 0.95, 0, { tane: 0.3 }),
    parlak: m(0xa8adb0, 0.26, 0.92, { tane: 0.05 }),
    pirinc: m(0xc09a3a, 0.3, 0.9, { tane: 0.05 }),
    isaretAk: new THREE.MeshStandardMaterial({ color: 0xe8e6dc, roughness: 0.6 }), isaretKirmizi: new THREE.MeshStandardMaterial({ color: 0xc2301e, roughness: 0.6 }),
    bosluk: new THREE.MeshBasicMaterial({ color: 0x050607 })
  };
  return MAL;
}

/* ------------------------------------------------------------
   Parça takımı
   ------------------------------------------------------------ */
export class Usta {
  constructor(hedef) { this.g = hedef; }
  p(noktalar, d, mal, x = 0, y = 0, z = 0, pah = 0.0035) { const m = yanProfil(noktalar, d, mal, x, y, z, pah); this.g.add(m); return m; }
  k(g, y, d, mal, x = 0, yy = 0, z = 0, pah = 0.002, rz = 0) { const m = pahliKutu(g, y, d, mal, x, yy, z, pah); m.rotation.z = rz; this.g.add(m); return m; }
  t(profil, mal, x = 0, y = 0, z = 0, dilim = 20) { const m = torna(profil, mal, x, y, z, dilim); this.g.add(m); return m; }
  boru(x0, x1, r, mal, y = EKSEN, z = 0, dilim = 18) { return this.t([[0, 0.0001], [0, r], [x1 - x0, r], [x1 - x0, 0.0001]], mal, x0, y, z, dilim); }
  ray(x0, x1, y, mal, z = 0, donus = 0, gen = 0.021) {
    const r = ray(x1 - x0, mal, { genislik: gen });
    r.position.set(x0, y, z); r.rotation.x = donus; this.g.add(r); return r;
  }
  /** z = ±derinlik/2 yüzlerinde koyu yarıklar */
  yarik(xs, y, g, h, d, mal, rz = 0) { for (const x of xs) for (const s of [1, -1]) this.k(g, h, 0.0016, mal, x, y, s * d / 2, 0.0005, rz); }
  /** Pim ya da yarık başlı cıvata: çevresinde ince yuva, ortasında çentik. */
  civata(x, y, d, mal, r = 0.0042) { for (const s of [1, -1]) { const m = new THREE.Mesh(CIVATA(r), mal); m.position.set(x, y, s * d / 2); this.g.add(m); const h = new THREE.Mesh(HALKACIK(r), MAL.bosluk); h.position.set(x, y, s * (d / 2 + 0.0006)); if (s < 0) h.rotation.y = Math.PI; this.g.add(h); this.k(r * 1.5, r * 0.26, 0.0006, MAL.bosluk, x, y, s * (d / 2 + 0.00155), 0.0001, x * 90 + y * 40); } }
  /** İki yüzde ince dikiş çizgisi (parçaların birleştiği yer). */
  dikis(x0, x1, y, d, k = 0.0011) { for (const s of [1, -1]) this.k(x1 - x0, k, 0.0008, MAL.bosluk, (x0 + x1) / 2, y, s * d / 2, 0.0002); }
  /** Yüzeyden hafifçe kabaran pahlı plaka. */
  plaka(n, z, mal, kal = 0.0022) { for (const s of [1, -1]) this.p(n, kal, mal, 0, 0, s * z, 0.0009); }
}
const HALKACIKLAR = new Map();
const HALKACIK = (r) => { if (!HALKACIKLAR.has(r)) HALKACIKLAR.set(r, new THREE.RingGeometry(r, r * 1.22, 14)); return HALKACIKLAR.get(r); };
const CIVATALAR = new Map();
const CIVATA = (r) => { if (!CIVATALAR.has(r)) CIVATALAR.set(r, new THREE.CylinderGeometry(r, r, 0.003, 16).rotateX(Math.PI / 2)); return CIVATALAR.get(r); };

/* ---------- ortak küçük takımlar ---------- */
export function kabza(u, x, mal, M, { egim = 0.3, sivri = false } = {}) {
  /* sırtta avuç oyuğu, önde parmak kavisleri */
  const n = [[-0.021, 0.018], [0.021, 0.02], [0.0245, -0.004], [0.0185, -0.021], [0.021, -0.036], [0.0155, -0.053], [0.018, -0.07], [0.013, -0.092],
    [-0.024, -0.096], [-0.0285, -0.07], [-0.0235, -0.036], [-0.0275, -0.004]];
  const g = new THREE.Group(), v = new Usta(g);
  v.p(n, sivri ? 0.031 : 0.034, mal, 0, 0, 0, 0.007);
  /* baklava tırtık: çapraz küçük dişler */
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) for (const s of [1, -1]) v.k(0.0044, 0.0044, 0.0016, mal, -0.0135 + k * 0.0068 + (i % 2) * 0.0034 - i * 0.0004, -0.014 - i * 0.0074, s * (sivri ? 0.0154 : 0.0169), 0.0008, Math.PI / 4);
  for (const s of [1, -1]) { v.k(0.036, 0.0012, 0.0008, MAL.bosluk, -0.003, -0.0065, s * (sivri ? 0.0155 : 0.017), 0.0002); v.k(0.034, 0.0012, 0.0008, MAL.bosluk, -0.005, -0.084, s * (sivri ? 0.0155 : 0.017), 0.0002); }
  v.k(0.034, 0.005, 0.028, M.koyu, -0.0055, -0.0965, 0, 0.0015, 0.1);
  g.position.set(x, -0.046, 0); g.rotation.z = egim - 0.42;
  u.g.add(g);
}
export function tetikTakimi(u, x, M, mal, kare = false) {
  const y = -0.046;
  if (kare) {
    u.k(0.066, 0.0055, 0.015, mal, x + 0.002, y - 0.029, 0, 0.0015);
    u.k(0.0055, 0.031, 0.015, mal, x + 0.034, y - 0.014, 0, 0.0015);
  } else {
    const e = [], ic = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; e.push([Math.cos(a) * 0.035, Math.sin(a) * 0.031]); ic.unshift([Math.cos(a) * 0.0305, Math.sin(a) * 0.0265]); }
    u.p([...e, ...ic], 0.013, mal, x + 0.001, y + 0.002, 0, 0.0014);
  }
}
/** düz veya kavisli şarjör: orta çizgi boyunca süpürülür */
function sarjorYap(g, { x, y, boy, en = 0.052, enUc = en, kavis = 0, kal = 0.024, egim = 0, mal, M, oluk = 3, taban = true, pencere = false }) {
  const u = new Usta(g), n = 9, on = [], arka = [], yer = (t) => [x + Math.sin(egim) * boy * t + kavis * t * t, y - Math.cos(egim) * boy * t];
  for (let i = 0; i <= n; i++) {
    const t = i / n, [cx, cy] = yer(t), a = egim + Math.atan2(2 * kavis * t, boy), h = (en + (enUc - en) * t) / 2;
    on.push([cx + Math.cos(a) * h, cy + Math.sin(a) * h]); arka.unshift([cx - Math.cos(a) * h, cy - Math.sin(a) * h]);
  }
  u.p([...on, ...arka], kal, mal, 0, 0, 0, 0.003);
  /* kaburga olukları */
  for (let k = 0; k < oluk; k++) {
    const kay = (k - (oluk - 1) / 2) * en * 0.27, L = [], R = [];
    for (let i = 1; i <= n - 1; i++) {
      const t = i / n, [cx, cy] = yer(t), a = egim + Math.atan2(2 * kavis * t, boy);
      L.push([cx + Math.cos(a) * (kay + 0.0022), cy + Math.sin(a) * kay]); R.unshift([cx + Math.cos(a) * (kay - 0.0022), cy + Math.sin(a) * kay]);
    }
    u.p([...L, ...R], kal + 0.003, mal, 0, 0, 0, 0.0008);
  }
  if (pencere) for (let i = 0; i < 4; i++) { const [cx, cy] = yer(0.3 + i * 0.16); for (const s of [1, -1]) u.k(0.004, 0.0075, 0.0016, M.pirinc, cx + en * 0.36, cy, s * (kal / 2 + 0.0004), 0.0004); }
  if (taban) { const [cx, cy] = yer(1), a = egim + Math.atan2(2 * kavis, boy); u.k(enUc + 0.008, 0.012, kal + 0.007, M.koyu, cx + Math.sin(a) * 0.004, cy - Math.cos(a) * 0.004, 0, 0.003, a); }
  /* ağızda görünen fişek */
  const [ax, ay] = yer(0);
  u.t([[0, 0.0055], [0.034, 0.0055], [0.038, 0.0036], [0.054, 0.0006]], M.pirinc, ax - 0.022, ay + 0.004, 0, 10);
}

/* AR dipçiği: tampon tüpü + üçgen gövde */
function teleskopik(u, x, mal, M) {
  u.boru(x - 0.17, x, 0.0145, M.celik, EKSEN + 0.004);
  for (let i = 0; i < 5; i++) u.k(0.006, 0.004, 0.012, M.koyu, x - 0.03 - i * 0.02, EKSEN - 0.011, 0, 0.001);
  u.t([[0, 0.019], [0.009, 0.019]], M.koyu, x - 0.012, EKSEN + 0.004);
  u.p([[-0.112, 0.029], [0.012, 0.029], [0.022, 0.02], [0.022, -0.012], [-0.012, -0.02], [-0.05, -0.05], [-0.075, -0.078], [-0.112, -0.086]], 0.035, mal, x - 0.112, EKSEN, 0, 0.0055);
  u.p([[-0.086, -0.014], [-0.02, -0.014], [-0.044, -0.036], [-0.086, -0.06]], 0.0365, M.bosluk, x - 0.112, EKSEN, 0, 0.001);
  u.k(0.1, 0.012, 0.043, mal, x - 0.16, EKSEN + 0.022, 0, 0.004);
  for (let i = 0; i < 6; i++) u.k(0.016, 0.0055, 0.035, M.kaucuk, x - 0.23, EKSEN + 0.022 - i * 0.0205, 0, 0.0015);
  u.k(0.012, 0.122, 0.034, M.kaucuk, x - 0.227, EKSEN - 0.028, 0, 0.004);
  return x - 0.24;
}
function sabitDipcik(u, x, mal, M, { boy = 0.25, dus = 0.05, yukseklik = 0.12, boyun = 0.05, delik = false, yanak = false, d = 0.042 } = {}) {
  const y = EKSEN;
  u.p([[0.004, 0.022], [0.004, 0.022 - boyun], [-boy * 0.3, -boyun * 0.62 - dus * 0.3], [-boy, -yukseklik + 0.02 - dus * 0.35], [-boy, 0.02 - dus * 0.35], [-boy * 0.4, 0.024 - dus * 0.1]], d, mal, x, y, 0, 0.0075);
  u.p([[-0.012, -yukseklik + 0.018], [0, -yukseklik + 0.02], [0, 0.021], [-0.012, 0.019]], d, M.kaucuk, x - boy - 0.001, y - dus * 0.35, 0, 0.004);
  if (delik) u.p([[-boy * 0.42, -0.012], [-boy * 0.8, -0.02], [-boy * 0.8, -0.072], [-boy * 0.45, -0.04]], d + 0.0016, M.bosluk, x, y, 0, 0.001);
  if (yanak) { u.k(boy * 0.5, 0.022, 0.034, mal, x - boy * 0.58, y + 0.029 - dus * 0.2, 0, 0.007); for (const s of [0.4, 0.76]) u.boru(x - boy * s - 0.004, x - boy * s + 0.004, 0.006, M.celik, y + 0.02); }
  for (const s of [1, -1]) u.k(0.018, 0.005, 0.003, M.celik, x - boy * 0.72, y - 0.052 - dus * 0.35, s * d * 0.4, 0.001);
  return x - boy - 0.014;
}

function kundakRayli(u, x0, x1, mal, M, { ust = true, kesit = 0.021, d = 0.046, yarikSay = 5, alt = true, yan = true } = {}) {
  const b = x1 - x0, y = EKSEN + 0.004;
  /* sekizgen kesit: üç iç içe kutu pahları doğal verir */
  u.k(b, kesit * 1.5, d, mal, x0 + b / 2, y, 0, 0.006); u.k(b, kesit * 2.15, d * 0.66, mal, x0 + b / 2, y, 0, 0.006);
  const e = b / yarikSay;
  if (yan) for (let i = 0; i < yarikSay; i++) for (const s of [1, -1]) {
    u.k(e * 0.62, 0.0085, 0.002, M.bosluk, x0 + (i + 0.5) * e, y, s * d / 2, 0.0008);
    u.k(e * 0.5, 0.005, 0.002, M.bosluk, x0 + (i + 0.5) * e, y + kesit * 0.83, s * d * 0.375, 0.0006);
  }
  if (ust) u.ray(x0, x1 - 0.004, y + kesit * 1.075 + 0.002, M.koyu);
  if (alt) u.ray(x0 + b * 0.2, x1 - 0.01, y - kesit * 1.075 - 0.002, M.koyu, 0, Math.PI, 0.018);
  u.t([[0, d * 0.4], [0.006, d * 0.4], [0.008, d * 0.33]], M.koyu, x1 - 0.002, y, 0, 8);
}

function agizlik(u, x, M, tip = 'kafes', r = 0.011) {
  if (tip === 'fren') {
    u.k(0.052, r * 2.3, r * 3.4, M.koyu, x + 0.026, EKSEN, 0, 0.004); u.yarik([x + 0.016, x + 0.036], EKSEN, 0.009, r * 1.6, r * 3.4 + 0.001, M.bosluk);
    return x + 0.052;
  }
  if (tip === 'egik') {                                  // AK ağızlığı
    u.p([[0, -r], [0, r], [0.026, r], [0.04, -r * 0.3], [0.04, -r]], r * 1.9, M.koyu, x, EKSEN, 0, 0.003); return x + 0.034;
  }
  if (tip === 'yok') { u.t([[0, r], [0.012, r], [0.014, r * 0.6]], M.koyu, x, EKSEN); return x + 0.014; }
  u.t([[0, r * 0.94], [0.004, r * 1.12], [0.05, r * 1.12], [0.054, r * 0.95], [0.054, 0.0055]], M.koyu, x, EKSEN);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, m = u.k(0.032, 0.0035, 0.0035, M.bosluk, x + 0.031, EKSEN + Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03, 0.0006); m.rotation.x = -a; }
  return x + 0.054;
}
const namlu = (u, x0, x1, r, M) => { const b = x1 - x0; u.t([[0, r * 1.28], [b * 0.12, r * 1.28], [b * 0.15, r], [b * 0.94, r * 0.92], [b, r * 0.92]], M.celik, x0, EKSEN); };

/* AR alıcısı (alt + üst); şarjör kuyusu, sürgü yardımcısı, pimler */
function arAlici(u, M, { alt, ust, arka = -0.115, on = 0.105, kuyu = 0.047, ustY = 0.054 }) {
  u.p([[arka, 0.004], [arka, -0.02], [arka + 0.03, -0.034], [-0.012, -0.036], [0.018, -0.04], [0.02, -0.064], [0.02 + kuyu + 0.014, -0.066], [on - 0.018, -0.02], [on - 0.004, 0.004]], 0.035, alt, 0, 0, 0, 0.0035);
  u.p([[0.017, -0.036], [0.015, -0.071], [0.083, -0.073], [0.078, -0.036]], 0.0395, alt, 0, 0, 0, 0.003);
  u.p([[arka, 0.002], [arka, ustY - 0.012], [arka + 0.012, ustY], [on, ustY], [on, -0.004], [on - 0.03, -0.004]], 0.037, ust, 0, 0, 0, 0.004);
  u.ray(arka + 0.004, on, ustY + 0.002, M.koyu);
  /* sürgü yardımcısı, kovan deflektörü, kapak */
  u.t([[0, 0.0085], [0.02, 0.0085], [0.022, 0.006]], M.koyu, -0.072, 0.024, 0.021, 12);
  u.p([[-0.012, 0.006], [0.008, 0.013], [0.008, -0.012], [-0.004, -0.012]], 0.008, ust, -0.024, 0.028, 0.02, 0.0015);
  u.k(0.062, 0.021, 0.0015, M.bosluk, 0.022, 0.024, 0.0186, 0.0004);
  u.k(0.052, 0.013, 0.0022, M.parlak, 0.02, 0.0255, 0.0186, 0.0006);
  for (const [x, y] of [[arka + 0.012, -0.008], [on - 0.014, -0.008], [-0.045, -0.02], [-0.02, -0.02]]) u.civata(x, y, 0.036, M.koyu);
  /* üst-alt gövde dikişi, sürgü kanalı kabartması, şarjör ağzı çerçevesi ve kaburgaları */
  u.dikis(arka + 0.002, on - 0.022, 0.0022, 0.0374);
  u.plaka([[arka + 0.03, 0.040], [arka + 0.036, 0.046], [on - 0.012, 0.046], [on - 0.006, 0.040], [on - 0.012, 0.0365], [arka + 0.036, 0.0365]], 0.0184, ust, 0.0024);
  u.plaka([[arka + 0.012, 0.012], [arka + 0.017, 0.017], [-0.03, 0.017], [-0.026, 0.012], [-0.03, 0.0085], [arka + 0.017, 0.0085]], 0.0184, ust, 0.0018);
  u.k(0.070, 0.0045, 0.0425, alt, 0.049, -0.0705, 0, 0.0016);
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) u.k(0.0022, 0.022, 0.0016, alt, 0.030 + i * 0.0095, -0.055, s * 0.0198, 0.0006, 0.06);
  u.plaka([[0.012, -0.012], [0.012, -0.032], [0.02, -0.036], [0.04, -0.036], [0.044, -0.030], [0.040, -0.012]], 0.0180, alt, 0.0016);
  for (const [x, r] of [[-0.080, 0.0016], [-0.066, 0.0016], [-0.054, 0.0016]]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.0008, 10).rotateX(Math.PI / 2), x < -0.07 ? MAL.isaretAk : MAL.isaretKirmizi); n.position.set(x, -0.0015, -0.0181); u.g.add(n); }
  u.k(0.02, 0.006, 0.004, M.celik, -0.062, -0.012, 0.0195, 0.0014, 0.25); u.k(0.02, 0.006, 0.004, M.celik, -0.062, -0.012, -0.0195, 0.0014, 0.25);
  u.k(0.011, 0.014, 0.005, M.celik, 0.028, -0.024, 0.0195, 0.0015); u.k(0.009, 0.026, 0.005, M.celik, 0.024, -0.016, -0.0195, 0.0015);
}
/* demir nişangâh: gez delikli, arpacık kulaklı; ikisi de RAYA oturur */
function demirNisan(u, xGez, yGez, xArp, yArp, yuk, M) {
  const v = u;
  v.k(0.02, yuk - yGez - 0.007, 0.02, M.koyu, xGez, (yuk + yGez - 0.007) / 2, 0, 0.002);
  const h = new THREE.Mesh(HALKA, M.koyu); h.rotation.y = Math.PI / 2; h.position.set(xGez, yuk, 0); v.g.add(h);
  for (const s of [1, -1]) v.k(0.01, 0.02, 0.0035, M.koyu, xGez, yuk - 0.004, s * 0.0135, 0.001);
  v.k(0.02, Math.max(0.004, yuk - yArp - 0.016), 0.018, M.koyu, xArp, (yuk - 0.016 + yArp) / 2, 0, 0.002);
  for (const s of [1, -1]) v.k(0.012, 0.03, 0.003, M.koyu, xArp, yuk - 0.004, s * 0.0115, 0.001, 0);
  v.k(0.003, 0.0165, 0.0022, M.koyu, xArp, yuk - 0.0085, 0, 0.0004);
}
const HALKA = new THREE.TorusGeometry(0.0085, 0.0022, 8, 20);

function bipodAyak(u, x, y, M, acik = false) {
  u.k(0.022, 0.014, 0.034, M.koyu, x, y, 0, 0.002);
  for (const s of [1, -1]) {
    if (acik) { const m = u.k(0.011, 0.17, 0.011, M.celik, x + 0.006, y - 0.085, s * 0.045, 0.002, 0.06); m.rotation.x = s * 0.32; }
    else { u.k(0.17, 0.0095, 0.0095, M.celik, x + 0.09, y - 0.004, s * 0.017, 0.002); u.k(0.02, 0.014, 0.013, M.kaucuk, x + 0.18, y - 0.004, s * 0.017, 0.003); }
  }
}

/* ------------------------------------------------------------
   Tarifler
   Dönüş: {kabzaX, sarjor, kundakX, kundakAlt, namluUcu, rayY,
           gez:[x,y], arp:[x,y], nisanY, pencere:[x,y], arka}
   ------------------------------------------------------------ */
const TARIFLER = {
  mpt76(u, M, o) {
    arAlici(u, M, { alt: M.haki, ust: M.haki, arka: -0.125, on: 0.115, kuyu: 0.05 });
    kundakRayli(u, 0.116, 0.36, M.haki, M, { yarikSay: 6 });
    namlu(u, 0.35, o.uc ?? 0.47, 0.0098, M); u.k(0.026, 0.03, 0.022, M.koyu, 0.385, 0.016, 0, 0.003);
    kabza(u, -0.062, M.polimer, M); tetikTakimi(u, -0.015, M, M.haki, true);
    return { arka: o.dipcik ? 0 : teleskopik(u, -0.125, M.haki, M), dipX: -0.125, dipMal: M.haki, kabzaX: -0.062, kundakX: 0.24, kundakAlt: -0.018, namluUcu: 0.47, rayY: 0.058, gez: [-0.095, 0.061], arp: [0.335, 0.039], nisanY: 0.094, pencere: [0.022, 0.025],
      sarjor: { x: 0.049, y: -0.05, boy: 0.125, en: 0.06, enUc: 0.057, kavis: 0.012, egim: 0.05, kal: 0.027, mal: M.koyu, oluk: 3 } };
  },
  scarH(u, M, o) {
    /* tek parça alüminyum üst gövde kundağa kadar uzanır */
    u.p([[-0.13, 0.0], [-0.13, 0.05], [-0.12, 0.058], [0.27, 0.058], [0.285, 0.046], [0.285, -0.01], [0.26, -0.018], [0.11, -0.018], [0.1, 0.0]], 0.042, M.kum, 0, 0, 0, 0.005);
    u.p([[-0.118, 0.0], [-0.12, -0.022], [-0.085, -0.036], [0.018, -0.038], [0.014, -0.066], [0.09, -0.068], [0.096, 0.0]], 0.037, M.kum, 0, 0, 0, 0.004);
    u.ray(-0.12, 0.27, 0.06, M.koyu);
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) u.k(0.02, 0.009, 0.002, M.bosluk, 0.13 + i * 0.031, 0.03, s * 0.0212, 0.0008);
    for (const s of [1, -1]) u.ray(0.12, 0.27, 0.006, M.koyu, s * 0.022, s * Math.PI / 2, 0.017);
    u.ray(0.13, 0.27, -0.021, M.koyu, 0, Math.PI, 0.017);
    u.k(0.065, 0.02, 0.0015, M.bosluk, 0.022, 0.03, 0.0213, 0.0004); u.k(0.05, 0.012, 0.002, M.parlak, 0.018, 0.031, 0.0213, 0.0006);
    u.k(0.09, 0.0075, 0.0015, M.bosluk, 0.07, 0.044, 0.0213, 0.0004);
    for (const [x, y] of [[-0.1, 0.012], [0.09, 0.012], [-0.045, -0.02], [0.24, 0.045]]) u.civata(x, y, 0.043, M.koyu);
    namlu(u, 0.285, o.uc ?? 0.44, 0.0102, M); u.k(0.034, 0.03, 0.024, M.koyu, 0.31, 0.02, 0, 0.003);
    kabza(u, -0.062, M.kum, M); tetikTakimi(u, -0.015, M, M.kum, true);
    let arka = 0;
    if (!o.dipcik) {
      u.k(0.018, 0.062, 0.036, M.koyu, -0.139, 0.02, 0, 0.003);
      u.p([[0, 0.046], [0, -0.006], [-0.06, -0.012], [-0.16, -0.062], [-0.2, -0.078], [-0.2, 0.036], [-0.18, 0.046]], 0.038, M.kum, -0.147, 0, 0, 0.007);
      u.k(0.11, 0.024, 0.034, M.kum, -0.245, 0.058, 0, 0.007); u.k(0.012, 0.118, 0.037, M.kaucuk, -0.351, -0.02, 0, 0.004);
      u.p([[-0.08, 0.022], [-0.155, 0.022], [-0.155, -0.03], [-0.08, 0.0]], 0.0395, M.bosluk, -0.147, 0, 0, 0.001);
      arka = -0.357;
    }
    return { arka, dipX: -0.132, dipMal: M.kum, kabzaX: -0.062, kundakX: 0.2, kundakAlt: -0.024, namluUcu: 0.44, rayY: 0.062, gez: [-0.095, 0.065], arp: [0.258, 0.065], nisanY: 0.098, pencere: [0.022, 0.03], agiz: 'fren', kurma: [0.08, 0.044, -1],
      sarjor: { x: 0.052, y: -0.05, boy: 0.12, en: 0.062, enUc: 0.06, kavis: 0.006, egim: 0.04, kal: 0.028, mal: M.kum, oluk: 2 } };
  },
  sar109t(u, M, o) {
    /* 9 mm kompakt: ince şarjör, kısa ray kundak */
    arAlici(u, M, { alt: M.polimer, ust: M.aluminyum, arka: -0.105, on: 0.09, kuyu: 0.03 });
    kundakRayli(u, 0.091, 0.235, M.aluminyum, M, { yarikSay: 4, d: 0.043 });
    namlu(u, 0.23, o.uc ?? 0.285, 0.0085, M);
    kabza(u, -0.062, M.polimer, M); tetikTakimi(u, -0.015, M, M.polimer, true);
    return { arka: o.dipcik ? 0 : teleskopik(u, -0.105, M.polimer, M), dipX: -0.105, dipMal: M.polimer, kabzaX: -0.062, kundakX: 0.17, kundakAlt: -0.018, namluUcu: 0.285, rayY: 0.058, gez: [-0.078, 0.061], arp: [0.215, 0.039], nisanY: 0.094, pencere: [0.02, 0.025],
      sarjor: { x: 0.047, y: -0.05, boy: 0.15, en: 0.036, enUc: 0.034, kavis: 0.014, egim: 0.05, kal: 0.022, mal: M.polimer, oluk: 1, pencere: true } };
  },
  akm(u, M, o) {
    /* preslenmiş sac alıcı, kaburgalı toz kapağı */
    u.p([[-0.135, 0.02], [-0.135, -0.03], [-0.12, -0.036], [0.105, -0.036], [0.13, -0.022], [0.13, 0.02]], 0.033, M.celik, 0, 0, 0, 0.0025);
    u.p([[-0.135, 0.018], [-0.13, 0.036], [-0.112, 0.045], [0.066, 0.047], [0.078, 0.04], [0.078, 0.018]], 0.031, M.celik, 0, 0, 0, 0.008);
    for (let i = 0; i < 6; i++) u.k(0.0045, 0.006, 0.026, M.celik, -0.1 + i * 0.024, 0.0465, 0, 0.002);
    u.k(0.05, 0.026, 0.03, M.celik, 0.106, 0.036, 0, 0.004); u.k(0.04, 0.007, 0.022, M.koyu, 0.1, 0.052, 0, 0.002, 0.08);
    u.k(0.08, 0.015, 0.0015, M.bosluk, 0.03, 0.024, 0.0168, 0.0004); u.k(0.06, 0.012, 0.004, M.parlak, 0.028, 0.0245, 0.0162, 0.001);
    u.k(0.086, 0.0085, 0.0025, M.koyu, -0.03, 0.013, 0.0182, 0.001, -0.06); u.k(0.012, 0.016, 0.005, M.koyu, 0.01, 0.005, 0.0195, 0.0015);
    for (const [x, y] of [[-0.12, -0.015], [-0.075, -0.024], [-0.03, -0.024], [0.09, -0.01], [0.115, -0.01]]) u.civata(x, y, 0.034, M.koyu, 0.0032);
    u.plaka([[-0.118, -0.006], [-0.112, 0.0], [-0.052, 0.0], [-0.046, -0.006], [-0.052, -0.012], [-0.112, -0.012]], 0.0162, M.celik, 0.0016); u.dikis(-0.133, 0.078, 0.0175, 0.0334); u.plaka([[0.034, -0.012], [0.03, -0.034], [0.082, -0.034], [0.078, -0.012]], 0.0162, M.celik, 0.0018);
    for (const [x, y] of [[-0.1, -0.028], [0.06, -0.028], [0.1, 0.004]]) u.civata(x, y, 0.0335, M.celik, 0.0024);
    /* ahşap kundak: alt oluklu, üst astar */
    u.p([[0.13, 0.012], [0.13, -0.028], [0.17, -0.036], [0.26, -0.032], [0.3, -0.022], [0.3, 0.012]], 0.044, M.ahsap, 0, 0, 0, 0.009);
    u.yarik([0.215], -0.008, 0.11, 0.006, 0.044, M.koyu);
    u.p([[0.14, 0.024], [0.14, 0.05], [0.17, 0.055], [0.26, 0.053], [0.285, 0.046], [0.285, 0.024]], 0.036, M.ahsap, 0, 0, 0, 0.008);
    u.k(0.016, 0.052, 0.034, M.celik, 0.306, 0.008, 0, 0.003); u.boru(0.283, 0.4, 0.0085, M.celik, 0.036);
    namlu(u, 0.12, o.uc ?? 0.52, 0.0088, M);
    u.p([[-0.018, -0.014], [-0.022, 0.044], [0.0, 0.044], [0.02, 0.012], [0.02, -0.014]], 0.02, M.celik, 0.4, 0.002, 0, 0.003);
    u.p([[-0.02, -0.014], [-0.012, 0.03], [-0.014, 0.05], [0.004, 0.05], [0.01, 0.024], [0.016, -0.014]], 0.02, M.celik, 0.486, 0.002, 0, 0.003);
    u.boru(0.32, 0.5, 0.0028, M.parlak, -0.014);
    kabza(u, -0.07, M.ahsap, M, { egim: 0.24 }); tetikTakimi(u, -0.02, M, M.celik);
    return { arka: o.dipcik ? 0 : sabitDipcik(u, -0.133, M.ahsap, M, { boy: 0.235, dus: 0.075, yukseklik: 0.118, boyun: 0.05 }), dipX: -0.135, dipMal: M.ahsap, kabzaX: -0.07, kundakX: 0.22, kundakAlt: -0.034, namluUcu: 0.52, rayY: 0.055, gez: [0.085, 0.052], arp: [0.486, 0.05], nisanY: 0.078, pencere: [0.03, 0.024], agiz: 'egik', kurma: [0.05, 0.026, 1], akGez: true,
      sarjor: { x: 0.052, y: -0.03, boy: 0.165, en: 0.06, enUc: 0.054, kavis: 0.075, egim: 0.12, kal: 0.026, mal: M.bakalit, oluk: 3 } };
  },
  mp5(u, M, o) {
    u.boru(-0.12, 0.115, 0.0205, M.celik, 0.018); u.k(0.215, 0.022, 0.033, M.celik, -0.005, 0.0, 0, 0.004);
    for (const s of [1, -1]) u.k(0.18, 0.004, 0.002, M.koyu, -0.01, 0.018, s * 0.0202, 0.0008);
    u.boru(0.06, 0.225, 0.0115, M.celik, 0.041); u.t([[0, 0.013], [0.01, 0.013]], M.koyu, 0.217, 0.041);
    u.k(0.055, 0.0065, 0.002, M.bosluk, 0.17, 0.043, -0.0113, 0.0006);
    /* tetik gövdesi: tek parça polimer */
    u.p([[-0.115, -0.006], [-0.115, -0.026], [-0.085, -0.04], [0.02, -0.04], [0.03, -0.028], [0.03, -0.006]], 0.034, M.polimer, 0, 0, 0, 0.005);
    u.k(0.05, 0.042, 0.03, M.celik, 0.055, -0.024, 0, 0.004);
    u.k(0.05, 0.016, 0.0015, M.bosluk, 0.03, 0.02, 0.0206, 0.0004); u.k(0.036, 0.01, 0.002, M.parlak, 0.028, 0.02, 0.0204, 0.0006);
    u.p([[0.088, 0.024], [0.088, -0.02], [0.105, -0.034], [0.21, -0.032], [0.222, -0.022], [0.222, 0.024]], 0.043, M.polimer, 0, 0, 0, 0.011);
    u.yarik([0.12, 0.14, 0.16, 0.18, 0.2], -0.006, 0.004, 0.026, 0.0435, M.koyu, 0.15);
    namlu(u, 0.215, o.uc ?? 0.275, 0.0085, M); for (let i = 0; i < 3; i++) u.k(0.012, 0.006, 0.026, M.celik, 0.252, EKSEN, 0, 0.0015).rotation.x = i * 1.047;
    const ko = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0028, 8, 22), M.koyu); ko.rotation.y = Math.PI / 2; ko.position.set(0.222, 0.069, 0); u.g.add(ko);
    u.k(0.012, 0.018, 0.012, M.koyu, 0.222, 0.049, 0, 0.002);
    kabza(u, -0.062, M.polimer, M, { egim: 0.34 }); tetikTakimi(u, -0.016, M, M.polimer);
    let arka = 0;
    if (!o.dipcik) {
      u.k(0.016, 0.05, 0.04, M.koyu, -0.126, 0.008, 0, 0.004);
      for (const s of [1, -1]) u.boru(-0.29, -0.06, 0.0052, M.celik, 0.02, s * 0.0215, 10);
      u.p([[0, 0.034], [-0.014, 0.034], [-0.02, -0.074], [-0.006, -0.078], [0.004, -0.02]], 0.044, M.polimer, -0.288, 0, 0, 0.005);
      arka = -0.31;
    }
    return { arka, dipX: -0.125, dipMal: M.polimer, kabzaX: -0.062, kundakX: 0.155, kundakAlt: -0.032, namluUcu: 0.275, rayY: 0.041, gez: [-0.092, 0.036], arp: [0.222, 0.056], nisanY: 0.069, pencere: [0.03, 0.02], agiz: 'yok', kurma: [0.165, 0.043, -1], hkGez: true,
      sarjor: { x: 0.056, y: -0.034, boy: 0.165, en: 0.037, enUc: 0.034, kavis: 0.055, egim: 0.06, kal: 0.022, mal: M.celik, oluk: 1 } };
  },
  g3a7(u, M, o) {
    u.boru(-0.14, 0.14, 0.022, M.celik, 0.016); u.k(0.27, 0.028, 0.036, M.celik, -0.002, -0.006, 0, 0.004);
    for (const s of [1, -1]) u.k(0.24, 0.0045, 0.002, M.koyu, -0.005, 0.017, s * 0.0218, 0.0008);
    u.boru(0.08, 0.31, 0.0115, M.celik, 0.041);
    u.p([[-0.118, -0.012], [-0.118, -0.03], [-0.085, -0.044], [0.02, -0.044], [0.032, -0.03], [0.032, -0.012]], 0.036, M.haki, 0, 0, 0, 0.005);
    u.k(0.066, 0.042, 0.032, M.celik, 0.066, -0.03, 0, 0.004);
    u.k(0.066, 0.018, 0.0015, M.bosluk, 0.036, 0.02, 0.0221, 0.0004); u.k(0.05, 0.011, 0.002, M.parlak, 0.034, 0.02, 0.0218, 0.0006);
    u.p([[0.12, 0.022], [0.12, -0.022], [0.135, -0.033], [0.3, -0.026], [0.31, -0.014], [0.31, 0.022]], 0.047, M.haki, 0, 0, 0, 0.012);
    for (let i = 0; i < 6; i++) u.yarik([0.15 + i * 0.026], 0.012, 0.014, 0.0065, 0.0475, M.bosluk);
    u.yarik([0.15, 0.176, 0.202, 0.228, 0.254, 0.28], -0.01, 0.004, 0.02, 0.0478, M.koyu);
    namlu(u, 0.3, o.uc ?? 0.5, 0.0095, M);
    const ko = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0028, 8, 22), M.koyu); ko.rotation.y = Math.PI / 2; ko.position.set(0.318, 0.073, 0); u.g.add(ko);
    u.k(0.014, 0.03, 0.014, M.koyu, 0.318, 0.046, 0, 0.002);
    kabza(u, -0.066, M.haki, M); tetikTakimi(u, -0.018, M, M.haki);
    return { arka: o.dipcik ? 0 : sabitDipcik(u, -0.14, M.haki, M, { boy: 0.23, dus: 0.02, yukseklik: 0.125, boyun: 0.052 }), dipX: -0.14, dipMal: M.haki, kabzaX: -0.066, kundakX: 0.215, kundakAlt: -0.03, namluUcu: 0.5, rayY: 0.041, gez: [-0.105, 0.037], arp: [0.318, 0.058], nisanY: 0.073, pencere: [0.036, 0.02], kurma: [0.25, 0.043, -1], hkGez: true,
      sarjor: { x: 0.066, y: -0.042, boy: 0.12, en: 0.06, enUc: 0.058, kavis: 0.004, egim: 0.06, kal: 0.026, mal: M.celik, oluk: 2 } };
  },
  vektor(u, M, o) {
    /* namlu ekseni alçak, gövde kabzanın önünde aşağı iner */
    u.p([[-0.12, 0.0], [-0.12, 0.046], [-0.108, 0.054], [0.12, 0.054], [0.136, 0.04], [0.136, -0.016], [0.112, -0.06], [0.094, -0.088], [0.03, -0.088], [0.022, -0.05], [-0.03, -0.036], [-0.1, -0.034]], 0.041, M.polimer, 0, 0, 0, 0.006);
    u.p([[0.036, -0.02], [0.112, -0.02], [0.1, -0.054], [0.086, -0.078], [0.036, -0.078]], 0.0425, M.koyu, 0, 0, 0, 0.002);
    u.ray(-0.11, 0.125, 0.056, M.koyu); u.k(0.05, 0.016, 0.0015, M.bosluk, 0.03, 0.02, 0.0208, 0.0004); u.k(0.036, 0.009, 0.002, M.parlak, 0.028, 0.02, 0.0206, 0.0006);
    for (const s of [1, -1]) { u.k(0.07, 0.004, 0.002, M.koyu, -0.06, 0.03, s * 0.0206, 0.0006); u.k(0.018, 0.02, 0.003, M.koyu, 0.115, 0.02, s * 0.0206, 0.001); }
    for (const [x, y] of [[-0.105, 0.012], [0.02, -0.03], [0.105, 0.002], [0.05, -0.066]]) u.civata(x, y, 0.043, M.celik);
    namlu(u, 0.13, o.uc ?? 0.215, 0.0085, M); u.t([[0, 0.0165], [0.012, 0.0165], [0.014, 0.013]], M.koyu, 0.134, EKSEN);
    u.ray(0.1, 0.136, -0.018, M.koyu, 0, Math.PI, 0.017);
    kabza(u, -0.062, M.polimer, M); tetikTakimi(u, -0.012, M, M.polimer, true);
    let arka = 0;
    if (!o.dipcik) {
      u.k(0.016, 0.046, 0.036, M.koyu, -0.127, 0.018, 0, 0.003);
      u.p([[0, 0.036], [0, 0.016], [-0.15, 0.01], [-0.176, -0.056], [-0.19, -0.056], [-0.19, 0.036]], 0.03, M.polimer, -0.13, 0, 0, 0.005);
      u.k(0.012, 0.1, 0.034, M.kaucuk, -0.324, -0.01, 0, 0.004); arka = -0.33;
    }
    return { arka, dipX: -0.122, dipMal: M.polimer, kabzaX: -0.062, kundakX: 0.075, kundakAlt: -0.09, namluUcu: 0.215, rayY: 0.058, gez: [-0.085, 0.061], arp: [0.105, 0.061], nisanY: 0.094, pencere: [0.03, 0.02], agiz: 'yok', kurma: [0.07, 0.036, -1], solY: -0.05,
      sarjor: { x: 0.062, y: -0.07, boy: 0.135, en: 0.034, enUc: 0.033, kavis: 0.0, egim: 0.1, kal: 0.023, mal: M.koyu, oluk: 1, pencere: true } };
  },
  aug(u, M, o) {
    /* tek parça kabuk: şarjör kabzanın arkasında */
    u.p([[-0.27, 0.036], [-0.272, -0.072], [-0.258, -0.08], [-0.2, -0.062], [-0.09, -0.05], [-0.075, -0.036], [0.06, -0.034], [0.085, -0.026], [0.105, -0.008], [0.105, 0.03], [0.06, 0.044], [-0.1, 0.05], [-0.2, 0.05]], 0.044, M.haki, 0, 0, 0, 0.01);
    u.k(0.014, 0.112, 0.044, M.kaucuk, -0.277, -0.02, 0, 0.004); u.k(0.052, 0.02, 0.0016, M.bosluk, -0.16, 0.014, 0.0222, 0.0005); u.k(0.04, 0.012, 0.002, M.parlak, -0.16, 0.014, 0.022, 0.0006);
    for (const s of [1, -1]) { u.k(0.2, 0.0035, 0.0016, M.koyu, -0.12, 0.033, s * 0.0222, 0.0005); u.k(0.05, 0.03, 0.0016, M.koyu, -0.235, -0.02, s * 0.0222, 0.0006); }
    u.k(0.17, 0.032, 0.032, M.koyu, 0.06, 0.036, 0, 0.005); u.boru(0.1, 0.2, 0.0125, M.celik, 0.03);
    namlu(u, 0.09, o.uc ?? 0.36, 0.0092, M); u.k(0.03, 0.04, 0.034, M.koyu, 0.105, 0.014, 0, 0.004); u.k(0.036, 0.034, 0.024, M.koyu, 0.19, 0.014, 0, 0.003);
    if (!o.kabzaVar) { const kb = u.t([[0, 0.013], [0.02, 0.0145], [0.075, 0.0125], [0.088, 0.0135], [0.09, 0.004]], M.haki, 0.19, -0.006, 0, 14); kb.rotation.z = -Math.PI / 2 - 0.12; }
    kabza(u, -0.03, M.haki, M, { egim: 0.3 });
    /* bütün eli saran korkuluk */
    u.p([[-0.03, -0.036], [0.088, -0.024], [0.092, -0.05], [0.05, -0.128], [0.0, -0.138], [-0.052, -0.134], [-0.05, -0.126], [-0.002, -0.129], [0.044, -0.121], [0.08, -0.05], [0.076, -0.036], [-0.03, -0.044]], 0.014, M.haki, 0, 0, 0, 0.003);
    u.ray(-0.04, 0.135, 0.054, M.koyu);
    return { arka: -0.284, dipX: null, kabzaX: -0.03, kundakX: 0.19, kundakAlt: -0.012, namluUcu: 0.36, rayY: 0.057, gez: [-0.02, 0.06], arp: [0.12, 0.06], nisanY: 0.094, pencere: [-0.16, 0.014], kurma: [0.15, 0.044, -1], bullpup: true,
      sarjor: { x: -0.145, y: -0.045, boy: 0.125, en: 0.056, enUc: 0.054, kavis: 0.018, egim: 0.02, kal: 0.026, mal: M.haki, oluk: 2 } };
  },
  /* VK-9: Volkarya piyadesinin şarjörü kabzanın ardında ana tüfeği */
  vk9(u, M, o) {
    u.p([[-0.288, 0.034], [-0.292, -0.066], [-0.276, -0.078], [-0.226, -0.058], [-0.10, -0.052], [-0.082, -0.036], [0.07, -0.032], [0.118, -0.022], [0.132, -0.004], [0.132, 0.03], [0.09, 0.046], [-0.12, 0.052], [-0.236, 0.050]], 0.045, M.arduvaz, 0, 0, 0, 0.009);
    u.p([[-0.268, 0.022], [-0.262, -0.044], [-0.13, -0.034], [-0.02, -0.018], [0.05, -0.012], [0.07, 0.014], [-0.03, 0.034], [-0.22, 0.036]], 0.0495, M.koyu, 0, 0, 0, 0.004);
    u.k(0.016, 0.116, 0.046, M.kaucuk, -0.297, -0.018, 0, 0.005); for (let i = 0; i < 6; i++) u.k(0.0035, 0.052, 0.0505, M.arduvaz, -0.252 + i * 0.013, -0.008, 0, 0.0008); u.k(0.056, 0.021, 0.0016, M.bosluk, -0.158, 0.017, 0.0252, 0.0005); u.k(0.042, 0.013, 0.002, M.parlak, -0.157, 0.017, 0.0248, 0.0006);
    for (const [x, y] of [[-0.21, 0.03], [-0.09, 0.034], [-0.10, -0.036], [0.04, 0.022], [0.10, 0.006]]) u.civata(x, y, 0.0505, M.celik, 0.0036); u.dikis(-0.27, 0.11, 0.0385, 0.0456); u.k(0.03, 0.010, 0.0505, M.turuncu, -0.02, 0.022, 0, 0.001);
    /* el kundağı: eğik havalandırma */ u.p([[0.126, -0.018], [0.258, -0.013], [0.270, -0.004], [0.270, 0.028], [0.258, 0.040], [0.126, 0.044]], 0.047, M.celik, 0, 0, 0, 0.006); u.yarik([0.146, 0.168, 0.190, 0.212, 0.234], 0.014, 0.0095, 0.034, 0.0475, M.bosluk, 0.28); u.k(0.12, 0.004, 0.03, M.koyu, 0.196, -0.0175, 0, 0.001, 0.03);
    namlu(u, 0.24, o.uc ?? 0.42, 0.0095, M); u.k(0.016, 0.026, 0.014, M.celik, 0.31, 0.03, 0, 0.002); u.boru(0.18, 0.31, 0.0062, M.celik, 0.034);
    kabza(u, -0.024, M.arduvaz, M, { egim: 0.3 }); tetikTakimi(u, 0.034, M, M.arduvaz);
    /* taşıma kolu: üstü raylı */ u.p([[-0.112, 0.046], [-0.090, 0.046], [-0.078, 0.080], [0.086, 0.080], [0.100, 0.042], [0.122, 0.042], [0.104, 0.092], [-0.090, 0.092]], 0.018, M.koyu, 0, 0, 0, 0.003); u.ray(-0.076, 0.086, 0.094, M.koyu); u.boru(0.128, 0.140, 0.0062, M.celik, 0.032, -0.030);
    return { arka: -0.305, dipX: null, kabzaX: -0.024, kundakX: 0.196, kundakAlt: -0.018, namluUcu: 0.42, rayY: 0.097, gez: [-0.06, 0.099], arp: [0.075, 0.099], nisanY: 0.133, pencere: [-0.157, 0.017], kurma: [0.15, 0.033, -1], bullpup: true, agiz: 'kafes', sarjor: { x: -0.152, y: -0.046, boy: 0.135, en: 0.058, enUc: 0.052, kavis: -0.010, egim: -0.02, kal: 0.026, mal: M.koyu, oluk: 2 } };
  },
  /* VK-S: iskelet dipçikli nişancı tüfeği */
  vks(u, M, o) {
    u.p([[-0.128, 0.026], [-0.128, -0.026], [-0.112, -0.038], [0.104, -0.038], [0.130, -0.022], [0.130, 0.026]], 0.036, M.celik, 0, 0, 0, 0.003); u.p([[-0.126, 0.022], [-0.118, 0.040], [-0.10, 0.050], [0.10, 0.050], [0.114, 0.038], [0.118, 0.022]], 0.033, M.koyu, 0, 0, 0, 0.007); for (let i = 0; i < 5; i++) u.k(0.004, 0.006, 0.028, M.celik, -0.08 + i * 0.034, 0.0495, 0, 0.002);
    u.k(0.084, 0.017, 0.0016, M.bosluk, 0.034, 0.020, 0.0182, 0.0004); u.k(0.064, 0.012, 0.004, M.parlak, 0.032, 0.0205, 0.0176, 0.001); u.k(0.09, 0.009, 0.0026, M.koyu, -0.02, 0.006, 0.0192, 0.001, -0.05); for (const [x, y] of [[-0.11, -0.012], [-0.05, -0.026], [0.09, -0.012], [0.115, 0.004]]) u.civata(x, y, 0.0372, M.koyu, 0.0034);
    /* ince uzun el kundağı: yandan altı pencere */ u.p([[0.128, -0.024], [0.16, -0.031], [0.33, -0.022], [0.345, -0.008], [0.345, 0.034], [0.32, 0.046], [0.128, 0.050]], 0.043, M.arduvaz, 0, 0, 0, 0.010); u.yarik([0.170, 0.198, 0.226, 0.254, 0.282, 0.310], 0.010, 0.018, 0.0095, 0.0432, M.bosluk, 0.12); u.k(0.012, 0.062, 0.036, M.celik, 0.350, 0.010, 0, 0.003); u.boru(0.35, 0.47, 0.0078, M.celik, 0.036); u.k(0.024, 0.040, 0.018, M.celik, 0.455, 0.022, 0, 0.003);
    namlu(u, 0.13, o.uc ?? 0.62, 0.0092, M); u.p([[-0.012, -0.012], [-0.012, 0.028], [0.0, 0.032], [0.010, 0.012], [0.012, -0.012]], 0.016, M.celik, 0.575, 0.012, 0, 0.003); u.ray(-0.10, 0.09, 0.058, M.koyu); u.k(0.05, 0.020, 0.008, M.celik, -0.02, 0.040, -0.021, 0.002);
    kabza(u, -0.074, M.arduvaz, M, { egim: 0.24 }); tetikTakimi(u, -0.022, M, M.celik); let arka = 0;
    if (!o.dipcik) { /* başparmak delikli iskelet dipçik */ u.p([[-0.126, 0.020], [-0.126, -0.034], [-0.16, -0.036], [-0.20, -0.052], [-0.33, -0.098], [-0.352, -0.096], [-0.352, 0.012], [-0.33, 0.026], [-0.20, 0.024]], 0.036, M.arduvaz, 0, 0, 0, 0.008); u.p([[-0.176, -0.004], [-0.19, -0.028], [-0.31, -0.066], [-0.318, -0.012], [-0.30, -0.002]], 0.0372, M.bosluk, 0, 0, 0, 0.001); u.k(0.13, 0.024, 0.034, M.kaucuk, -0.245, 0.034, 0, 0.008); u.k(0.014, 0.114, 0.037, M.kaucuk, -0.358, -0.041, 0, 0.004); arka = -0.365; }
    return { arka, dipX: -0.126, dipMal: M.arduvaz, kabzaX: -0.074, kundakX: 0.235, kundakAlt: -0.028, namluUcu: 0.62, rayY: 0.061, gez: [-0.08, 0.062], arp: [0.575, 0.048], nisanY: 0.098, pencere: [0.034, 0.020], agiz: 'kafes', kurma: [0.05, 0.022, 1], sarjor: { x: 0.052, y: -0.032, boy: 0.085, en: 0.074, enUc: 0.070, kavis: 0.012, egim: 0.05, kal: 0.027, mal: M.koyu, oluk: 3 } };
  },
  /* KS-47: Kasraq'ın elden düşme tüfeği; bezle sarılı, telle bağlı */
  kas47(u, M, o) {
    u.p([[-0.135, 0.02], [-0.135, -0.03], [-0.12, -0.036], [0.105, -0.036], [0.13, -0.022], [0.13, 0.02]], 0.033, M.eskiCelik, 0, 0, 0, 0.0025); u.p([[-0.135, 0.018], [-0.13, 0.036], [-0.112, 0.045], [0.066, 0.047], [0.078, 0.04], [0.078, 0.018]], 0.031, M.eskiCelik, 0, 0, 0, 0.008); for (let i = 0; i < 4; i++) u.k(0.006, 0.006, 0.026, M.eskiCelik, -0.092 + i * 0.036, 0.0465, 0, 0.002);
    u.k(0.05, 0.026, 0.03, M.eskiCelik, 0.106, 0.036, 0, 0.004); u.k(0.04, 0.007, 0.022, M.koyu, 0.1, 0.052, 0, 0.002, 0.08); u.k(0.08, 0.015, 0.0015, M.bosluk, 0.03, 0.024, 0.0168, 0.0004); u.k(0.06, 0.012, 0.004, M.parlak, 0.028, 0.0245, 0.0162, 0.001); u.k(0.086, 0.0085, 0.0025, M.eskiCelik, -0.03, 0.013, 0.0182, 0.001, -0.06);
    for (const [x, y] of [[-0.12, -0.015], [-0.075, -0.024], [-0.03, -0.024], [0.09, -0.01], [0.115, -0.01]]) u.civata(x, y, 0.034, M.koyu, 0.0032); u.plaka([[-0.10, 0.006], [-0.094, 0.012], [-0.040, 0.012], [-0.034, 0.006], [-0.040, 0.0], [-0.094, 0.0]], 0.0162, M.eskiCelik, 0.0016);
    u.p([[0.13, 0.012], [0.13, -0.028], [0.17, -0.036], [0.26, -0.032], [0.3, -0.022], [0.3, 0.012]], 0.044, M.eskiAhsap, 0, 0, 0, 0.009); u.p([[0.14, 0.024], [0.14, 0.05], [0.17, 0.055], [0.26, 0.053], [0.285, 0.046], [0.285, 0.024]], 0.036, M.eskiAhsap, 0, 0, 0, 0.008);
    /* bez sargı: el kundağının ortasında kat kat, ucu sarkar */ for (let i = 0; i < 8; i++) { const x = 0.176 + i * 0.0115, m = u.p([[-0.0075, -0.0365], [0.0075, -0.0365], [0.0085, 0.0], [0.0075, 0.0575], [-0.0075, 0.0575], [-0.0085, 0.0]], 0.0505 - (i % 2) * 0.0022, i === 5 ? M.bez2 : M.bez, x, 0, 0, 0.005); m.rotation.z = (i % 2 ? 0.10 : -0.08); } u.k(0.012, 0.075, 0.0022, M.bez, 0.250, -0.066, 0.021, 0.0008, 0.22); u.k(0.010, 0.055, 0.0022, M.bez2, 0.238, -0.058, 0.022, 0.0008, -0.12);
    u.k(0.016, 0.052, 0.034, M.eskiCelik, 0.306, 0.008, 0, 0.003); u.boru(0.283, 0.4, 0.0085, M.eskiCelik, 0.036); namlu(u, 0.12, o.uc ?? 0.52, 0.0088, M);
    u.p([[-0.018, -0.014], [-0.022, 0.044], [0.0, 0.044], [0.02, 0.012], [0.02, -0.014]], 0.02, M.eskiCelik, 0.4, 0.002, 0, 0.003); u.p([[-0.02, -0.014], [-0.012, 0.03], [-0.014, 0.05], [0.004, 0.05], [0.01, 0.024], [0.016, -0.014]], 0.02, M.eskiCelik, 0.486, 0.002, 0, 0.003); u.boru(0.32, 0.5, 0.0028, M.parlak, -0.014);
    kabza(u, -0.07, M.eskiAhsap, M, { egim: 0.24 }); tetikTakimi(u, -0.02, M, M.eskiCelik); for (let i = 0; i < 4; i++) u.k(0.040, 0.010, 0.036, i === 1 ? M.bez2 : M.bez, -0.082 - i * 0.004, -0.060 - i * 0.012, 0, 0.004, -0.24); let arka = 0; if (!o.dipcik) { arka = sabitDipcik(u, -0.133, M.eskiAhsap, M, { boy: 0.235, dus: 0.075, yukseklik: 0.118, boyun: 0.05 }); for (let i = 0; i < 5; i++) u.k(0.013, 0.082 + i * 0.004, 0.046 - (i % 2) * 0.002, i === 3 ? M.bez2 : M.bez, -0.255 - i * 0.0125, -0.022 - i * 0.004, 0, 0.005, 0.14 + (i % 2) * 0.05); }
    return { arka, dipX: -0.135, dipMal: M.eskiAhsap, kabzaX: -0.07, kundakX: 0.22, kundakAlt: -0.034, namluUcu: 0.52, rayY: 0.055, gez: [0.085, 0.052], arp: [0.486, 0.05], nisanY: 0.078, pencere: [0.03, 0.024], agiz: 'egik', kurma: [0.05, 0.026, 1], akGez: true, sarjor: { x: 0.052, y: -0.03, boy: 0.165, en: 0.06, enUc: 0.054, kavis: 0.075, egim: 0.12, kal: 0.026, mal: M.eskiCelik, oluk: 3 } };
  },
  /* KS-R: uzun namlulu, çatal ayaklı, yetmiş beş fişeklik şarjörüyle hafif makineli */
  kasr(u, M, o) {
    u.p([[-0.140, 0.02], [-0.140, -0.032], [-0.122, -0.040], [0.110, -0.040], [0.138, -0.024], [0.138, 0.02]], 0.037, M.eskiCelik, 0, 0, 0, 0.003); u.p([[-0.138, 0.018], [-0.13, 0.038], [-0.112, 0.048], [0.070, 0.050], [0.084, 0.042], [0.084, 0.018]], 0.033, M.eskiCelik, 0, 0, 0, 0.008); u.k(0.052, 0.028, 0.032, M.eskiCelik, 0.112, 0.037, 0, 0.004); u.k(0.046, 0.007, 0.024, M.koyu, 0.106, 0.055, 0, 0.002, 0.08);
    u.k(0.08, 0.015, 0.0015, M.bosluk, 0.03, 0.024, 0.0188, 0.0004); u.k(0.06, 0.012, 0.004, M.parlak, 0.028, 0.0245, 0.0182, 0.001); for (const [x, y] of [[-0.124, -0.015], [-0.07, -0.027], [-0.02, -0.027], [0.094, -0.012], [0.12, -0.006]]) u.civata(x, y, 0.038, M.koyu, 0.0034);
    u.p([[0.138, 0.012], [0.138, -0.030], [0.18, -0.040], [0.30, -0.036], [0.34, -0.024], [0.34, 0.012]], 0.050, M.eskiAhsap, 0, 0, 0, 0.010); u.p([[0.146, 0.024], [0.146, 0.052], [0.18, 0.058], [0.30, 0.056], [0.325, 0.048], [0.325, 0.024]], 0.040, M.eskiAhsap, 0, 0, 0, 0.008); u.yarik([0.19, 0.23, 0.27], 0.040, 0.026, 0.006, 0.0402, M.bosluk);
    u.k(0.016, 0.054, 0.038, M.eskiCelik, 0.346, 0.008, 0, 0.003); u.boru(0.32, 0.47, 0.0088, M.eskiCelik, 0.037); namlu(u, 0.13, o.uc ?? 0.70, 0.0112, M); u.p([[-0.018, -0.014], [-0.022, 0.046], [0.0, 0.046], [0.02, 0.012], [0.02, -0.014]], 0.02, M.eskiCelik, 0.47, 0.002, 0, 0.003); u.p([[-0.02, -0.014], [-0.012, 0.03], [-0.014, 0.054], [0.004, 0.054], [0.01, 0.024], [0.016, -0.014]], 0.02, M.eskiCelik, 0.655, 0.002, 0, 0.003);
    kabza(u, -0.075, M.eskiAhsap, M, { egim: 0.24 }); tetikTakimi(u, -0.024, M, M.eskiCelik); let arka = 0; if (!o.dipcik) { arka = sabitDipcik(u, -0.138, M.eskiAhsap, M, { boy: 0.25, dus: 0.05, yukseklik: 0.135, boyun: 0.052 }); for (let i = 0; i < 4; i++) u.k(0.014, 0.090, 0.047, i % 3 === 1 ? M.bez2 : M.bez, -0.27 - i * 0.013, -0.018 - i * 0.003, 0, 0.005, 0.12); }
    return { arka, dipX: -0.14, dipMal: M.eskiAhsap, kabzaX: -0.075, kundakX: 0.245, kundakAlt: -0.038, namluUcu: 0.70, rayY: 0.058, gez: [0.09, 0.055], arp: [0.655, 0.054], nisanY: 0.082, pencere: [0.03, 0.024], agiz: 'egik', kurma: [0.05, 0.026, 1], akGez: true, bipod: 0.60, sarjor: { x: 0.052, y: -0.034, boy: 0.225, en: 0.062, enUc: 0.056, kavis: 0.115, egim: 0.12, kal: 0.028, mal: M.eskiCelik, oluk: 4 } };
  },
  m249(u, M, o) {
    u.p([[-0.15, 0.014], [-0.15, -0.03], [-0.13, -0.044], [0.1, -0.044], [0.135, -0.03], [0.15, 0.014]], 0.05, M.celik, 0, 0, 0, 0.004);
    /* besleme kapağı ve tepsi */
    u.k(0.24, 0.006, 0.05, M.celik, -0.02, 0.0135, 0, 0.001); u.k(0.1, 0.007, 0.075, M.celik, 0.02, 0.018, -0.012, 0.002);
    for (const [x, y] of [[-0.13, 0.0], [-0.13, -0.025], [0.12, -0.012], [0.03, -0.034], [0.085, 0.03]]) u.civata(x, y, 0.054, M.celik, 0.005);
    u.k(0.085, 0.022, 0.0016, M.bosluk, 0.03, -0.01, 0.0254, 0.0005);
    u.p([[0.15, 0.01], [0.145, -0.032], [0.165, -0.04], [0.31, -0.036], [0.32, -0.024], [0.32, 0.01]], 0.05, M.polimer, 0, 0, 0, 0.009);
    u.yarik([0.18, 0.2, 0.22, 0.24, 0.26, 0.28], -0.016, 0.005, 0.03, 0.0505, M.koyu);
    for (let i = 0; i < 7; i++) u.k(0.012, 0.005, 0.036, M.koyu, 0.17 + i * 0.022, 0.031, 0, 0.0012); u.k(0.16, 0.014, 0.03, M.koyu, 0.235, 0.024, 0, 0.004);
    namlu(u, 0.14, o.uc ?? 0.52, 0.0115, M); u.k(0.03, 0.036, 0.026, M.celik, 0.35, 0.0, 0, 0.003); u.boru(0.16, 0.36, 0.009, M.celik, -0.018);
    /* taşıma kolu */
    u.k(0.012, 0.074, 0.012, M.celik, 0.13, 0.046, 0.016, 0.002); u.k(0.1, 0.02, 0.02, M.polimer, 0.16, 0.088, 0.016, 0.006);
    kabza(u, -0.075, M.polimer, M); tetikTakimi(u, -0.03, M, M.celik);
    return { arka: o.dipcik ? 0 : sabitDipcik(u, -0.15, M.polimer, M, { boy: 0.24, dus: 0.03, yukseklik: 0.125, boyun: 0.055, delik: true }), dipX: -0.15, dipMal: M.polimer, kabzaX: -0.075, kundakX: 0.235, kundakAlt: -0.038, namluUcu: 0.52, rayY: 0.064, gez: [0.125, 0.044], arp: [0.35, 0.018], nisanY: 0.098, pencere: [0.03, -0.01], kurma: [0.05, -0.002, 1],
      kapak: { x: 0.106, y: 0.02, kur: (v) => { v.p([[-0.254, -0.004], [-0.248, 0.024], [-0.216, 0.038], [-0.046, 0.04], [-0.006, 0.024], [0.002, -0.004]], 0.052, M.koyu, 0, 0, 0, 0.007); v.ray(-0.216, -0.051, 0.042, M.koyu); v.k(0.09, 0.004, 0.03, M.parlak, -0.08, -0.006, 0, 0.001); v.k(0.02, 0.012, 0.03, M.celik, -0.252, 0.004, 0, 0.003); } },
      serit: { yol: [[-0.062, -0.030], [-0.030, -0.044], [0.004, -0.046], [0.0225, -0.030], [0.0245, 0], [0.022, 0.030], [0.004, 0.040], [-0.03, 0.044]], besle: 0.62, x: -0.005, boy: 0.057, r: 0.0048, adim: 0.0118, bos: 5 },
      sarjor: { kutu: true, x: 0.035, y: -0.05 }, bipod: 0.33 };
  },
  pompali(u, M, o) {
    u.p([[-0.105, 0.026], [-0.115, 0.004], [-0.105, -0.03], [0.06, -0.034], [0.1, -0.034], [0.108, 0.026], [0.09, 0.034], [-0.07, 0.034]], 0.038, M.celik, 0, 0, 0, 0.006);
    u.k(0.075, 0.022, 0.0016, M.bosluk, 0.045, 0.008, 0.0193, 0.0006); u.k(0.066, 0.016, 0.002, M.parlak, 0.043, 0.008, 0.019, 0.0008);
    u.k(0.07, 0.007, 0.02, M.bosluk, 0.055, -0.0345, 0, 0.001);
    for (const [x, y] of [[-0.075, -0.016], [-0.03, -0.018], [0.012, -0.014]]) u.civata(x, y, 0.039, M.koyu);
    u.ray(-0.075, 0.06, 0.036, M.koyu);
    u.t([[0, 0.0135], [0.02, 0.0125], [0.345, 0.0115], [0.345, 0.0135], [0.36, 0.0135], [0.36, 0.0095]], M.celik, 0.104, 0.012); u.k(0.33, 0.004, 0.008, M.koyu, 0.27, 0.028, 0, 0.001);
    u.t([[0, 0.0125], [0.29, 0.0125], [0.292, 0.0145], [0.312, 0.0145], [0.32, 0.008]], M.celik, 0.1, -0.02); u.k(0.014, 0.05, 0.03, M.koyu, 0.402, -0.004, 0, 0.004);
    for (let i = 0; i < 5; i++) { u.boru(-0.055 + i * 0.024 - 0.0001, -0.055 + i * 0.024 + 0.0001, 0.001, M.koyu, 0.0); const f = u.t([[0, 0.0098], [0.012, 0.0098], [0.013, 0.009], [0.058, 0.009], [0.06, 0.005]], i % 2 ? M.fisek : M.fisek, 0, 0, 0, 12); f.rotation.z = Math.PI / 2; f.position.set(-0.05 + i * 0.024, -0.036, -0.03); }
    u.k(0.13, 0.022, 0.008, M.polimer, -0.002, -0.002, -0.022, 0.002);
    kabza(u, -0.072, M.polimer, M); tetikTakimi(u, -0.026, M, M.koyu);
    return { arka: o.dipcik ? 0 : sabitDipcik(u, -0.108, M.polimer, M, { boy: 0.245, dus: 0.045, yukseklik: 0.122, boyun: 0.05 }), dipX: -0.108, dipMal: M.polimer, kabzaX: -0.072, kundakX: 0.24, kundakAlt: -0.04, namluUcu: 0.464, rayY: 0.038, gez: [-0.055, 0.041], arp: [0.45, 0.026], nisanY: 0.074, pencere: [0.045, 0.008], agiz: 'yok', pompa: [0.24, -0.02], susY: 0.012, kurmaYok: true };
  },
  m24(u, M, o) {
    /* av tüfeği kütüğü: kabza kütüğün devamı */
    u.p([[-0.15, 0.004], [-0.155, -0.03], [-0.12, -0.05], [-0.085, -0.058], [0.0, -0.05], [0.09, -0.044], [0.34, -0.03], [0.36, -0.02], [0.36, 0.004]], 0.05, M.haki, 0, 0, 0, 0.011);
    u.boru(-0.12, 0.11, 0.0185, M.celik, 0.014); u.k(0.08, 0.018, 0.02, M.bosluk, 0.03, 0.026, 0.009, 0.004); u.boru(-0.02, 0.09, 0.0095, M.parlak, 0.018, 0.004);
    namlu(u, 0.1, o.uc ?? 0.6, 0.0125, M);
    u.ray(-0.115, 0.1, 0.036, M.koyu); for (const x of [-0.09, 0.08]) u.k(0.026, 0.008, 0.02, M.koyu, x, 0.032, 0, 0.002);
    /* sürgü kolu */
    u.boru(-0.125, -0.085, 0.0095, M.parlak, 0.014);
    u.p([[0, 0.004], [0.007, 0.004], [0.004, -0.05], [-0.004, -0.05]], 0.008, M.parlak, -0.095, 0.01, 0.026, 0.002); const top = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 14, 10), M.koyu); top.position.set(-0.096, -0.044, 0.03); u.g.add(top);
    kabza(u, -0.084, M.haki, M, { egim: 0.12 }); tetikTakimi(u, -0.03, M, M.koyu); u.k(0.085, 0.006, 0.026, M.koyu, 0.045, -0.049, 0, 0.002, 0.05);
    return { arka: o.dipcik ? 0 : sabitDipcik(u, -0.13, M.haki, M, { boy: 0.265, dus: 0.045, yukseklik: 0.13, boyun: 0.056, yanak: true, d: 0.046 }), dipX: -0.13, dipMal: M.haki, kabzaX: -0.084, kundakX: 0.24, kundakAlt: -0.036, namluUcu: 0.6, rayY: 0.038, gez: [-0.09, 0.041], arp: [0.58, 0.02], nisanY: 0.074, pencere: [0.03, 0.026], agiz: 'yok', kurmaYok: true, bipod: 0.325,
      sarjor: { x: 0.052, y: -0.046, boy: 0.045, en: 0.07, enUc: 0.068, kavis: 0, egim: 0.03, kal: 0.026, mal: M.koyu, oluk: 0, taban: true } };
  },
  knt76(u, M, o) {
    arAlici(u, M, { alt: M.haki, ust: M.haki, arka: -0.125, on: 0.115, kuyu: 0.05 });
    kundakRayli(u, 0.116, 0.42, M.haki, M, { yarikSay: 8, d: 0.045 });
    namlu(u, 0.41, o.uc ?? 0.58, 0.0112, M);
    kabza(u, -0.062, M.polimer, M); tetikTakimi(u, -0.015, M, M.haki, true);
    let arka = 0;
    if (!o.dipcik) {
      u.boru(-0.18, -0.125, 0.0145, M.celik, EKSEN + 0.004);
      u.p([[0.03, 0.03], [0.03, -0.012], [-0.04, -0.026], [-0.09, -0.07], [-0.15, -0.09], [-0.15, 0.016], [-0.13, 0.03]], 0.038, M.haki, -0.18, 0, 0, 0.007);
      u.p([[-0.03, 0.004], [-0.11, 0.004], [-0.11, -0.056], [-0.05, -0.016]], 0.0396, M.bosluk, -0.18, 0, 0, 0.001);
      u.k(0.11, 0.018, 0.036, M.haki, -0.235, 0.05, 0, 0.006); for (const x of [-0.27, -0.2]) u.boru(x - 0.004, x + 0.004, 0.0055, M.celik, 0.036);
      u.k(0.016, 0.126, 0.037, M.kaucuk, -0.338, -0.03, 0, 0.004); u.boru(-0.332, -0.318, 0.009, M.celik, -0.03); arka = -0.346;
    }
    return { arka, dipX: -0.125, dipMal: M.haki, kabzaX: -0.062, kundakX: 0.26, kundakAlt: -0.018, namluUcu: 0.58, rayY: 0.058, gez: [-0.095, 0.061], arp: [0.39, 0.039], nisanY: 0.094, pencere: [0.022, 0.025], bipod: 0.37,
      sarjor: { x: 0.049, y: -0.05, boy: 0.095, en: 0.06, enUc: 0.058, kavis: 0.004, egim: 0.04, kal: 0.027, mal: M.koyu, oluk: 3 } };
  },
  barrett(u, M, o) {
    /* iki yarım sac gövde, boydan boya hafifletme delikleri */
    u.p([[-0.2, 0.052], [-0.2, 0.004], [0.27, 0.004], [0.29, 0.02], [0.29, 0.046], [0.27, 0.056], [-0.18, 0.056]], 0.048, M.aluminyum, 0, 0, 0, 0.005);
    u.p([[-0.2, 0.004], [-0.2, -0.03], [-0.16, -0.042], [0.02, -0.044], [0.12, -0.044], [0.2, -0.03], [0.255, -0.018], [0.27, 0.004]], 0.046, M.aluminyum, 0, 0, 0, 0.005);
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.002, 14).rotateX(Math.PI / 2), M.bosluk); m.position.set(0.12 + i * 0.024, 0.034, s * 0.0238); u.g.add(m); }
    u.k(0.1, 0.03, 0.0016, M.bosluk, 0.045, 0.03, 0.0242, 0.0006); u.k(0.08, 0.022, 0.002, M.parlak, 0.04, 0.03, 0.0238, 0.0008);
    for (const [x, y] of [[-0.18, -0.01], [-0.14, 0.02], [0.1, -0.014], [0.23, -0.004], [-0.06, 0.02]]) u.civata(x, y, 0.05, M.celik, 0.005);
    u.ray(-0.18, 0.28, 0.059, M.koyu);
    u.t([[0, 0.0195], [0.1, 0.0185], [0.11, 0.0155], [0.4, 0.0135], [0.41, 0.0135]], M.celik, 0.285, 0.022); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; const m = u.k(0.24, 0.004, 0.003, M.koyu, 0.52, 0.022 + Math.cos(a) * 0.0148, Math.sin(a) * 0.0148, 0.001); m.rotation.x = -a; }
    kabza(u, -0.082, M.polimer, M); tetikTakimi(u, -0.036, M, M.koyu);
    u.k(0.13, 0.026, 0.04, M.polimer, -0.13, 0.07, 0, 0.008); u.k(0.03, 0.125, 0.044, M.kaucuk, -0.214, 0.0, 0, 0.006); u.p([[-0.2, -0.03], [-0.13, -0.036], [-0.15, -0.056], [-0.2, -0.07]], 0.03, M.koyu, 0, 0, 0, 0.004);
    return { arka: -0.23, dipX: null, kabzaX: -0.082, kundakX: 0.21, kundakAlt: -0.03, namluUcu: 0.69, rayY: 0.062, gez: [-0.1, 0.065], arp: [0.26, 0.065], nisanY: 0.098, pencere: [0.045, 0.03], agiz: 'ok', bipod: 0.24, bipodY: -0.03, susY: 0.022, kurma: [0.09, 0.028, 1],
      sarjor: { x: 0.052, y: -0.036, boy: 0.095, en: 0.098, enUc: 0.096, kavis: 0, egim: 0.03, kal: 0.03, mal: M.koyu, oluk: 3 } };
  }
};

/* ------------------------------------------------------------
   Nişangâhlar
   ------------------------------------------------------------ */
function refleks(g, x, taban, yuk, holo, M, lensler) {
  const u = new Usta(g), uz = holo ? 0.085 : 0.05, w = holo ? 0.046 : 0.036, h = holo ? 0.036 : 0.036, t = 0.0045;
  u.k(uz, 0.01, w * 0.8, M.koyu, x, taban + 0.006, 0, 0.002);
  u.k(uz * 0.9, Math.max(0.006, yuk - h / 2 - taban - 0.008), w * 0.72, M.koyu, x, (yuk - h / 2 + taban + 0.008) / 2, 0, 0.003);
  if (holo) {
    /* kutu gövde + koruyucu kemer */
    u.k(uz * 0.62, 0.02, w, M.koyu, x - uz * 0.16, yuk - h / 2 - 0.006, 0, 0.003);
    for (const s of [1, -1]) u.p([[-0.024, -h / 2 - 0.004], [-0.012, h / 2 + 0.004], [0.016, h / 2 + 0.004], [0.022, -h / 2 - 0.004]], t, M.koyu, x + uz * 0.14, yuk, s * (w / 2), 0.0012);
    u.k(0.03, t, w + t, M.koyu, x + uz * 0.165, yuk + h / 2 + 0.004, 0, 0.001);
  } else {
    /* kısa tüp */
    u.t([[0, h / 2 + 0.0005], [0, h / 2 + 0.005], [uz, h / 2 + 0.005], [uz, h / 2 + 0.0005], [0, h / 2 + 0.0005]], M.koyu, x - uz / 2, yuk, 0, 28);
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0085, 0.012, 14).rotateX(Math.PI / 2), M.koyu); t2.position.set(x, yuk, h / 2 + 0.01); g.add(t2);
    u.k(0.012, 0.007, 0.012, M.celik, x + 0.004, yuk + h / 2 + 0.006, 0, 0.002);
  }
  const camMal = new THREE.MeshStandardMaterial({ color: 0x9fd8e8, roughness: 0.05, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide });
  const cam = new THREE.Mesh(holo ? new THREE.PlaneGeometry(w - 0.004, h) : new THREE.CircleGeometry(h / 2, 26), camMal);
  cam.rotation.y = Math.PI / 2; cam.position.set(x + uz * 0.16, yuk, 0); cam.userData.birlestirme = false; g.add(cam); lensler.push(cam);
  const nMal = new THREE.MeshBasicMaterial({ color: holo ? 0xff5533 : 0xff3322, transparent: true, depthTest: false, side: THREE.DoubleSide, toneMapped: false });
  const isaret = (geo) => { const n = new THREE.Mesh(geo, nMal); n.rotation.y = Math.PI / 2; n.position.set(x + uz * 0.15, yuk, 0); n.renderOrder = 6; n.userData.birlestirme = false; g.add(n); };
  isaret(new THREE.CircleGeometry(holo ? 0.0009 : 0.0011, 14));
  if (holo) { isaret(new THREE.RingGeometry(0.0074, 0.0082, 40)); for (let i = 0; i < 4; i++) isaret(new THREE.PlaneGeometry(0.0007, 0.003).translate(0, 0.0094, 0).rotateZ(i * Math.PI / 2)); }
}

/* [x, y, yarı genişlik, yazı boyu, satırlar] — marka adları kurgudur */
const YAZILAR = {
  m416: [-0.074, 0.027, 0.0188, 0.062, ['BGN-416  CAL 5,56x45', 'SN 416-02871']], mpt76: [-0.078, 0.027, 0.0188, 0.066, ['MPT-76  CAL 7,62x51', 'SN T0624-04417']], knt76: [-0.078, 0.027, 0.0188, 0.066, ['KNT-76  CAL 7,62x51', 'SN T0624-01190']],
  sar109t: [-0.066, 0.027, 0.0188, 0.056, ['SAR 109T  CAL 9x19', 'SN 109-33052']], scarH: [-0.07, 0.022, 0.0213, 0.07, ['AĞIR PİYADE  7,62x51', 'SN SC-70418']], akm: [-0.088, 0.006, 0.0168, 0.05, ['7,62x39  1974', 'KB 3908 İZ']],
  vk9: [-0.075, 0.018, 0.0251, 0.056, ['VK-9  5,45x39', 'DRN 0417-88']], vks: [-0.09, -0.006, 0.0186, 0.06, ['VK-S  7,62x54', 'DRN 1162-03']], kas47: [-0.088, 0.006, 0.0168, 0.05, ['كسرق ٤٧', 'RML 0093']], kasr: [-0.09, -0.004, 0.0190, 0.052, ['كسرق ر', 'RML 0412']],
  mp5: [-0.078, -0.001, 0.0168, 0.05, ['KAL. 9 mm x 19', 'SN 62-C338104']], g3a7: [-0.085, -0.004, 0.0184, 0.06, ['G3A7  KAL. 7,62x51', 'MKE  SN 554120']], vektor: [-0.07, 0.012, 0.0209, 0.06, ['VEKTÖR PDW  .45', 'SN VK-20417']],
  pkm: [-0.105, -0.012, 0.0234, 0.062, ['7,62x54R  PKM', 'SN 79-44170']], m249: [-0.085, -0.008, 0.0254, 0.066, ['PARA  5,56 MM  M249', 'SN 249-10882']], pompali: [-0.045, 0.012, 0.0194, 0.06, ['12 KAL.  76 MM', 'SN P-88210']], barrett: [-0.13, 0.006, 0.0243, 0.075, ['BARRETT  .50 BMG', 'SN M82-4471']], aug: [0.03, 0.006, 0.0224, 0.055, ['AUG A3  5,56 MM', 'SN 903SA417']]
};
const YAZI_MAL = new Map();
function yaziMal(ad, L) {
  if (YAZI_MAL.has(ad)) return YAZI_MAL.get(ad); const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.textBaseline = 'middle'; g.font = '600 44px "Arial Narrow", Arial'; const yaz = (r, k) => { g.fillStyle = r; L.forEach((t, i) => { g.font = i ? '500 34px "Arial Narrow", Arial' : '600 44px "Arial Narrow", Arial'; g.fillText(t, 8 + k, 38 + i * 50 + k, 496); }); };
  yaz('rgba(0,0,0,.75)', 0); yaz('rgba(214,216,210,.62)', 1.6); const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 8; d.generateMipmaps = true;
  const m = new THREE.MeshStandardMaterial({ map: d, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); YAZI_MAL.set(ad, m); return m;
}

/**
 * Uzun namlulu silahı kurar. Dönüş sözleşmesi eski modelle aynıdır
 * (Weapon.js, atölye ve market değişmeden çalışır).
 */
export function tufekKur(ad, ayar, takviyeler, { durbunYap }) {
  const M = tufekMalzemeleri();
  M.fisek ??= silahYuzeyi(new THREE.MeshStandardMaterial({ color: 0x8e2a1c, roughness: 0.6 }), {});
  const t = new Set(takviyeler), kok = new THREE.Group(), sabit = new THREE.Group(), u = new Usta(sabit);
  kok.name = ad;
  kok.add(sabit);
  const ekDip = t.has('katlanirDipcik') ? 'katlanir' : t.has('hafifDipcik') ? 'hafif' : t.has('agirDipcik') ? 'agir' : null;
  const T = TARIFLER[ad](u, M, { dipcik: !!ekDip, kabzaVar: t.has('dikeyKabza') || t.has('acililKabza') });
  const by = T.susY ?? EKSEN;

  /* ---- dipçik takviyeleri ---- */
  if (ekDip && T.dipX != null) {
    const x = T.dipX;
    if (ekDip === 'hafif') T.arka = teleskopik(u, x, M.polimer, M);
    else if (ekDip === 'agir') T.arka = sabitDipcik(u, x + 0.004, T.dipMal, M, { boy: 0.24, dus: 0.02, yukseklik: 0.13, boyun: 0.05, yanak: true, d: 0.046 });
    else {
      u.k(0.02, 0.05, 0.034, M.koyu, x - 0.008, 0.006, 0, 0.003);
      for (const y of [0.024, -0.012]) u.boru(x - 0.19, x - 0.014, 0.0055, M.celik, y);
      u.p([[0.004, 0.034], [-0.01, 0.034], [-0.016, -0.074], [0.0, -0.076]], 0.036, M.kaucuk, x - 0.192, 0, 0, 0.004); T.arka = x - 0.21;
    }
  }

  /* ---- namlu ucu ---- */
  let uc = T.namluUcu;
  if (t.has('agirNamlu')) { u.t([[0, 0.0145], [0.09, 0.0145], [0.094, 0.012]], M.celik, uc - 0.1, by); }
  let namluUc;
  const eskiY = EKSEN;
  if (t.has('susturucu')) {
    u.t([[0, 0.014], [0.01, 0.0195], [0.018, 0.0205], [0.172, 0.0205], [0.18, 0.0185], [0.18, 0.006]], M.koyu, uc - 0.004, by, 0, 26);
    for (let i = 0; i < 9; i++) u.t([[0, 0.0207], [0.002, 0.0213], [0.004, 0.0207]], M.koyu, uc + 0.03 + i * 0.012, by, 0, 26);
    namluUc = uc + 0.18;
  } else {
    const v = new THREE.Group(), w = new Usta(v);
    if (T.agiz === 'ok' && !t.has('alevGizleyen')) {
      /* Barrett ok ucu freni */
      w.p([[0, -0.015], [0, 0.015], [0.03, 0.017], [0.075, 0.012], [0.075, -0.012], [0.03, -0.017]], 0.05, M.koyu, uc, eskiY, 0, 0.004);
      w.yarik([uc + 0.024, uc + 0.05], eskiY, 0.012, 0.016, 0.051, M.bosluk); namluUc = uc + 0.075;
    } else namluUc = agizlik(w, uc, M, t.has('frenNamlu') ? 'fren' : t.has('alevGizleyen') ? 'kafes' : (T.agiz ?? 'kafes'));
    v.position.y = by - eskiY; sabit.add(v);
  }

  /* ---- kundak altı takviyeleri ---- */
  const kx = T.kundakX, ka = T.kundakAlt;
  if (t.has('dikeyKabza')) {
    u.k(0.036, 0.012, 0.026, M.koyu, kx + 0.03, ka - 0.006, 0, 0.002);
    const d = u.t([[0, 0.0135], [0.02, 0.0125], [0.04, 0.014], [0.06, 0.0125], [0.08, 0.0145], [0.084, 0.006]], M.polimer, kx + 0.03, ka - 0.01, 0, 16); d.rotation.z = -Math.PI / 2;
  } else if (t.has('acililKabza')) {
    u.p([[-0.034, 0.004], [0.034, 0.004], [0.03, -0.012], [0.008, -0.038], [-0.008, -0.042], [-0.02, -0.018]], 0.026, M.polimer, kx + 0.03, ka - 0.006, 0, 0.005);
  }
  if (t.has('lazer')) {
    u.k(0.056, 0.022, 0.018, M.koyu, kx + 0.04, EKSEN + 0.008, 0.034, 0.003);
    const g = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 12), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); g.rotation.y = Math.PI / 2; g.position.set(kx + 0.0686, EKSEN + 0.008, 0.034); kok.add(g);
  }
  if (t.has('elFeneri')) {
    u.t([[0, 0.009], [0.05, 0.009], [0.06, 0.013], [0.078, 0.013], [0.078, 0.011]], M.koyu, kx + 0.01, EKSEN + 0.002, -0.036, 18); u.k(0.024, 0.01, 0.014, M.koyu, kx + 0.03, EKSEN + 0.004, -0.026, 0.002);
    const g = new THREE.Mesh(new THREE.CircleGeometry(0.0108, 16), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); g.rotation.y = Math.PI / 2; g.position.set(kx + 0.0875, EKSEN + 0.002, -0.036); kok.add(g);
  }
  if (T.bipod || t.has('bipod') || ayar.bipod) bipodAyak(u, (T.bipod ?? kx + 0.05), (T.bipodY ?? ka) - 0.006, M, false);

  /* ---- hareketli parçalar ---- */
  const tetik = new THREE.Group();
  new Usta(tetik).p([[-0.004, 0.004], [0.004, 0.004], [0.0045, -0.008], [0.0085, -0.02], [0.0055, -0.022], [-0.0005, -0.01]], 0.007, M.celik, 0, 0, 0, 0.0012);
  tetik.position.set(T.kabzaX + 0.044, -0.046, 0);
  kok.add(tetik);

  const surgu = new THREE.Group();                 // kovan atma penceresindeki sürgü
  new Usta(surgu).k(0.03, 0.009, 0.004, M.parlak, T.pencere[0] + 0.004, T.pencere[1], (T.bullpup ? 0.0225 : 0.0186) * (T.solAtis ? -1 : 1), 0.001);
  kok.add(surgu);

  const kurmaKolu = new THREE.Group(), kk = new Usta(kurmaKolu);
  if (T.kurma) { const [x, y, s] = T.kurma; kk.k(0.013, 0.011, 0.024, M.koyu, x, y, s * 0.029, 0.003); kk.k(0.012, 0.013, 0.012, M.koyu, x, y, s * 0.043, 0.004); }
  else if (!T.kurmaYok) { kk.k(0.03, 0.007, 0.012, M.koyu, -0.112, 0.045, 0, 0.0015); kk.k(0.011, 0.009, 0.044, M.koyu, -0.13, 0.045, 0, 0.002); }
  kok.add(kurmaKolu);

  const sarjor = new THREE.Group(), sj = T.sarjor;
  if (T.pompa) {
    const [x, y] = T.pompa, v = new Usta(sarjor);
    v.t([[0, 0.0135], [0, 0.021], [0.008, 0.0225], [0.122, 0.0225], [0.13, 0.021], [0.13, 0.0135]], M.polimer, x - 0.065, y, 0, 22);
    for (let i = 0; i < 9; i++) v.t([[0, 0.0222], [0.0025, 0.0238], [0.005, 0.0222]], M.koyu, x - 0.052 + i * 0.0125, y, 0, 22);
  } else if (sj.kutu) {
    const v = new Usta(sarjor);
    v.k(0.13, 0.105, 0.078, M.haki, sj.x, sj.y - 0.055, sj.z ?? -0.004, 0.006); v.k(0.136, 0.012, 0.084, M.haki, sj.x, sj.y - 0.008, sj.z ?? -0.004, 0.003); v.k(0.03, 0.02, 0.006, M.celik, sj.x, sj.y - 0.02, (sj.z ?? -0.004) + 0.043, 0.001);
    for (const x of [-0.035, 0, 0.035]) v.k(0.006, 0.08, 0.081, M.haki, sj.x + x, sj.y - 0.056, sj.z ?? -0.004, 0.002);
    if (sj.renk) v.k(0.05, 0.02, 0.0795, M.kum, sj.x + 0.02, sj.y - 0.075, -0.004, 0.001);
  } else if (t.has('davulSarjor')) {
    const v = new Usta(sarjor), y = sj.y - 0.09;
    v.k(sj.en, 0.075, sj.kal, sj.mal, sj.x, sj.y - 0.028, 0, 0.003);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 32).rotateX(Math.PI / 2), M.koyu); d.position.set(sj.x + 0.008, y - 0.015, 0); sarjor.add(d);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; v.k(0.014, 0.004, 0.0535, M.polimer, sj.x + 0.008 + Math.cos(a) * 0.04, y - 0.015 + Math.sin(a) * 0.04, 0, 0.001, a); }
  } else {
    sarjorYap(sarjor, { ...sj, M, boy: sj.boy * (t.has('genisSarjor') ? 1.38 : 1), kavis: sj.kavis * (t.has('genisSarjor') ? 1.8 : 1) });
  }
  kok.add(sarjor);

  /* ---- nişan takımı ---- */
  const nisanGrup = new THREE.Group(), durbunLensleri = [];
  let durbunVar = false, nisanY = T.nisanY;
  const opt = t.has('durbun8x') ? 8 : t.has('durbun4x') ? 4 : t.has('durbun2x') ? 2 : 0;
  const nokta = t.has('holografik') ? 'holo' : t.has('kirmiziNokta') ? 'nokta' : null;
  const optX = T.optX ?? (T.bullpup ? 0.03 : -0.01);
  if (!opt && nokta) {
    durbunVar = true; nisanY = T.rayY + (nokta === 'holo' ? 0.046 : 0.044);
    refleks(nisanGrup, optX + 0.02, T.rayY, nisanY, nokta === 'holo', M, durbunLensleri);
  } else if (opt || ayar.optik === 'durbun') {
    durbunVar = true;
    const b = opt || ayar.optikBuyutme || 4, buyuk = b >= 6;
    const r = buyuk ? 0.0165 : b < 2.2 ? 0.0225 : 0.0150, y = T.rayY + r * (b < 2.2 ? 1.2 : 1.46) + (buyuk ? 0.016 : 0.013);
    const d = durbunYap({ x: optX, y, boy: buyuk ? 0.185 : b < 2.2 ? 0.05 : 0.13, r, buyutme: b, kaideYuksek: y - r - T.rayY + 0.004, artiGoster: true });
    nisanGrup.add(d.grup); durbunLensleri.push(...(d.lensler ?? [])); nisanY = d.merkezY;
  } else if (T.akGez) {
    const v = new Usta(nisanGrup), [gx, gy] = T.gez, [ax, ay] = T.arp;
    v.k(0.05, 0.005, 0.014, M.koyu, gx - 0.012, gy + 0.012, 0, 0.001, 0.16);
    for (const s of [1, -1]) v.k(0.006, 0.014, 0.006, M.koyu, gx - 0.036, nisanY - 0.004, s * 0.0062, 0.0008);
    v.k(0.006, 0.006, 0.012, M.koyu, gx - 0.036, nisanY - 0.011, 0, 0.0008);
    for (const s of [1, -1]) v.k(0.01, 0.03, 0.003, M.celik, ax - 0.004, ay + 0.014, s * 0.0095, 0.001); v.k(0.003, 0.028, 0.0024, M.koyu, ax - 0.004, nisanY - 0.0135, 0, 0.0004);
  } else if (T.hkGez) {
    const v = new Usta(nisanGrup), [gx, gy] = T.gez, [ax] = T.arp;
    v.k(0.026, 0.014, 0.022, M.koyu, gx, gy + 0.006, 0, 0.002); const h = nisanY - gy - 0.012;
    const tambur = v.t([[0, 0.012], [0.012, 0.012]], M.koyu, gx - 0.006, gy + h / 2 + 0.004, 0, 18); tambur.scale.y = 1;
    v.k(0.008, Math.max(0.004, h - 0.006), 0.014, M.koyu, gx, gy + 0.01 + h / 2, 0, 0.001);
    const hh = new THREE.Mesh(HALKA, M.koyu); hh.rotation.y = Math.PI / 2; hh.position.set(gx, nisanY, 0); nisanGrup.add(hh);
    v.k(0.003, 0.016, 0.0022, M.koyu, ax, nisanY - 0.0085, 0, 0.0004);
  } else demirNisan(new Usta(nisanGrup), T.gez[0], T.gez[1], T.arp[0], T.arp[1], nisanY, M);
  kok.add(nisanGrup);

  /* ---- şeritli silah: arkadan açılan besleme kapağı ve yürüyen şerit ---- */
  let kapak = null, serit = null;
  if (T.kapak) { kapak = new THREE.Group(); T.kapak.kur(new Usta(kapak)); kapak.position.set(T.kapak.x, T.kapak.y, 0); kok.add(kapak); if (durbunVar) { nisanGrup.position.set(-T.kapak.x, -T.kapak.y, 0); kapak.add(nisanGrup); } }
  if (T.serit) { serit = new Serit({ ...T.serit, mal: { kovan: M.pirinc, cekirdek: M.bakir ??= silahYuzeyi(new THREE.MeshStandardMaterial({ color: 0xa5603a, roughness: 0.36, metalness: 0.85 }), { tane: 0.05 }), bakla: M.bakla ??= new THREE.MeshStandardMaterial({ color: 0x3a3f42, roughness: 0.44, metalness: 0.8 }) } }); kok.add(serit.grup); }

  /* ---- gövdeye kazınmış yazılar: marka, çap, seri, emniyet ---- */
  const YZ = YAZILAR[ad]; if (YZ) { const mal = yaziMal(ad, YZ[4]); for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(YZ[3], YZ[3] / 4), mal); q.position.set(YZ[0], YZ[1], s * YZ[2]); if (s < 0) q.rotation.y = Math.PI; q.renderOrder = 2; sabit.add(q); } }

  /* ---- birleştirme: onlarca parça, grup başına birkaç ağ ---- */
  for (const g of [sabit, tetik, surgu, kurmaKolu, sarjor, nisanGrup, ...(kapak && !durbunVar ? [kapak] : [])]) grubuBirlestir(g, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } });

  const namluNoktasi = new THREE.Object3D(); namluNoktasi.position.set(namluUc + 0.01, by, 0); kok.add(namluNoktasi);
  const kovanNoktasi = new THREE.Object3D(); kovanNoktasi.position.set(T.pencere[0], T.pencere[1] + 0.006, T.solAtis ? -0.03 : 0.03); kok.add(kovanNoktasi);
  kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });

  return {
    grup: kok, namluNoktasi, kovanNoktasi,
    hareketli: { tetik, surgu, sarjor, kurmaKolu, nisanGrup, durbunLensleri, kapak, serit, kurmaYeri: T.kurma, seritYan: T.serit ? Math.sign(T.serit.yol[1][1]) : 0 },
    elTutuslari: {
      sag: { ...KABZA, konum: new THREE.Vector3(T.kabzaX - 0.012, -0.052, 0.030) },
      sol: kundakTut(kx, T.solY !== undefined ? T.solY - 0.044 : ka, 0.024)
    },
    durbunVar, nisanYuksekligi: nisanY,
    /* silah menüsündeki okların değdiği yerler (model uzayı) */
    noktalar: {
      optik: [optX + 0.02, durbunVar ? nisanY - 0.006 : T.rayY + 0.002], namlu: [(uc + namluUc) / 2, by],
      altray: [kx + 0.03, ka - (t.has('dikeyKabza') ? 0.05 : 0.012)], sarjor: T.pompa ? [T.pompa[0], T.pompa[1]] : [sj.x + 0.01, sj.y - 0.055],
      dipcik: [(T.arka ?? -0.2) * 0.62 + (T.dipX ?? -0.11) * 0.38, -0.002], mermi: [T.pencere[0], T.pencere[1]]
    },
    olcu: { arka: T.arka ?? -0.3, uc: namluUc, namluBas: T.pencere[0], namluY: by, ust: T.rayY }
  };
}

/** Bixi (PKM): şerit sağdan girer, kovan soldan çıkar; gaz borusu namlunun altında, dipçik oymalı ceviz. */
TARIFLER.pkm = (u, M, o) => {
  u.p([[-0.172, 0.012], [-0.172, -0.030], [-0.156, -0.041], [0.092, -0.041], [0.128, -0.034], [0.150, -0.020], [0.150, 0.012]], 0.046, M.celik, 0, 0, 0, 0.003);
  for (const [a, b, y] of [[-0.150, -0.045, -0.004], [0.062, 0.135, -0.004]]) u.plaka([[a, y - 0.013], [a + 0.006, y + 0.007], [b - 0.006, y + 0.007], [b, y - 0.013], [b - 0.006, y - 0.019], [a + 0.006, y - 0.019]], 0.0232, M.celik, 0.0022);
  u.dikis(-0.17, 0.148, 0.0118, 0.0462); for (const [x, y] of [[-0.162, 0.0], [-0.120, -0.034], [-0.03, -0.035], [0.045, -0.035], [0.118, -0.028], [0.140, 0.004], [-0.162, -0.028]]) u.civata(x, y, 0.047, M.koyu, 0.0038);
  /* kovan penceresi solda, kapağı yaylı */ u.k(0.062, 0.017, 0.0016, M.bosluk, 0.022, -0.012, -0.0232, 0.0004); u.k(0.066, 0.005, 0.004, M.koyu, 0.022, -0.0015, -0.0245, 0.001);
  /* besleme tepsisi ve ağızları */ u.k(0.27, 0.006, 0.046, M.koyu, -0.018, 0.0135, 0, 0.001); u.k(0.078, 0.008, 0.094, M.celik, 0.030, 0.0125, 0, 0.002); for (const x of [-0.012, 0.072]) u.k(0.006, 0.018, 0.024, M.celik, x, 0.020, 0.036, 0.0015);
  /* namlu, oluklar, değiştirme kolu */ u.t([[0, 0.0175], [0.05, 0.0175], [0.054, 0.0135], [0.34, 0.0118], [0.40, 0.0108], [0.44, 0.0108]], M.celik, 0.146, EKSEN); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, m = u.k(0.15, 0.0022, 0.0034, M.bosluk, 0.285, EKSEN + Math.cos(a) * 0.0128, Math.sin(a) * 0.0128, 0.0004); m.rotation.x = -a; }
  u.k(0.022, 0.026, 0.026, M.koyu, 0.162, 0.018, 0, 0.003); u.k(0.010, 0.048, 0.010, M.celik, 0.168, 0.048, -0.017, 0.002, -0.2); u.k(0.098, 0.017, 0.018, M.ahsap, 0.192, 0.074, -0.019, 0.006); u.k(0.104, 0.006, 0.008, M.celik, 0.190, 0.072, -0.019, 0.001);
  /* gaz borusu, regülatör, bilezikler */ u.boru(0.146, 0.440, 0.0118, M.celik, -0.024, 0, 20); u.t([[0, 0.0145], [0.012, 0.0145], [0.012, 0.0118]], M.koyu, 0.226, -0.024); u.t([[0, 0.0135], [0.004, 0.016], [0.018, 0.016], [0.022, 0.012], [0.03, 0.012], [0.032, 0.007]], M.koyu, 0.428, -0.024, 0, 12); u.p([[-0.014, -0.034], [-0.014, 0.012], [-0.006, 0.020], [0.010, 0.020], [0.016, 0.010], [0.016, -0.034]], 0.026, M.celik, 0.420, 0, 0, 0.003); u.k(0.016, 0.034, 0.018, M.celik, 0.232, -0.008, 0, 0.002);
  /* alt siper: el burayı tutar, gaz borusunun sıcağını keser */ u.p([[0.156, -0.014], [0.156, -0.040], [0.170, -0.048], [0.292, -0.045], [0.302, -0.036], [0.302, -0.014]], 0.040, M.polimer, 0, 0, 0, 0.007); for (let i = 0; i < 7; i++) u.k(0.005, 0.0024, 0.036, M.koyu, 0.174 + i * 0.0185, -0.0472 + i * 0.0003, 0, 0.0006); u.yarik([0.176, 0.196, 0.216, 0.236, 0.256, 0.276], -0.026, 0.010, 0.006, 0.0402, M.bosluk);
  /* temizleme harbisi, askı halkaları */ u.boru(0.306, 0.545, 0.0026, M.celik, -0.040, 0.010, 8); u.k(0.02, 0.004, 0.016, M.celik, 0.40, -0.046, 0, 0.001);
  kabza(u, -0.075, M.bakalit, M); tetikTakimi(u, -0.03, M, M.celik); u.k(0.022, 0.007, 0.006, M.koyu, -0.066, -0.028, -0.025, 0.002, 0.4);
  if (!o.dipcik) {
    /* oymalı ceviz dipçik: üst kol, alt kol, taban */ u.p([[0, 0.016], [0, -0.016], [-0.05, -0.018], [-0.225, -0.030], [-0.225, 0.010], [-0.08, 0.019]], 0.036, M.ahsap, -0.172, 0, 0, 0.0085); u.p([[-0.004, -0.014], [-0.004, -0.036], [-0.040, -0.044], [-0.205, -0.106], [-0.225, -0.108], [-0.225, -0.078], [-0.120, -0.048], [-0.045, -0.022]], 0.034, M.ahsap, -0.172, 0, 0, 0.0085); u.p([[-0.196, 0.006], [-0.196, -0.108], [-0.232, -0.116], [-0.236, 0.012]], 0.040, M.ahsap, -0.172, 0, 0, 0.0075);
    u.p([[0, -0.118], [-0.008, -0.114], [-0.008, 0.012], [0, 0.014]], 0.042, M.celik, -0.405, 0, 0, 0.002); u.k(0.05, 0.004, 0.030, M.celik, -0.386, 0.017, 0, 0.001); for (const y of [-0.02, -0.085]) u.t([[0, 0.004], [0.0015, 0.0034]], M.koyu, -0.4145, y, 0, 10); u.civata(-0.36, -0.055, 0.040, M.celik, 0.006);
  }
  return { arka: o.dipcik ? 0 : -0.415, dipX: -0.172, dipMal: M.ahsap, kabzaX: -0.075, kundakX: 0.235, kundakAlt: -0.047, namluUcu: 0.585, rayY: 0.060, gez: [0.128, 0.046], arp: [0.545, 0.018], nisanY: 0.092, pencere: [0.022, -0.012], solAtis: true, kurma: [-0.045, -0.018, 1], bipod: 0.372, bipodY: -0.036,
    kapak: { x: 0.106, y: 0.018, kur: (v) => { v.p([[-0.274, -0.002], [-0.270, 0.016], [-0.240, 0.030], [-0.150, 0.034], [-0.040, 0.036], [-0.004, 0.022], [0.004, -0.002]], 0.047, M.celik, 0, 0, 0, 0.006); for (const s of [1, -1]) { v.k(0.10, 0.0035, 0.006, M.koyu, -0.085, 0.030, s * 0.017, 0.001, 0.02); v.k(0.058, 0.012, 0.002, M.koyu, -0.200, 0.012, s * 0.0235, 0.0008); } v.k(0.030, 0.014, 0.034, M.koyu, -0.268, 0.004, 0, 0.004); v.ray(-0.150, -0.045, 0.040, M.koyu); v.k(0.074, 0.010, 0.064, M.celik, -0.076, 0.002, 0, 0.002); v.k(0.09, 0.004, 0.026, M.parlak, -0.076, -0.005, 0, 0.001); v.t([[0, 0.005], [0.05, 0.005]], M.koyu, -0.025, 0, 0, 10).rotation.set(0, Math.PI / 2, 0); } },
    serit: { yol: [[-0.060, 0.034], [-0.034, 0.041], [-0.004, 0.044], [0.0165, 0.036], [0.0225, 0.018], [0.0225, 0], [0.021, -0.030], [0.008, -0.042], [-0.018, -0.045], [-0.055, -0.043]], besle: 0.55, x: -0.012, boy: 0.077, r: 0.0060, adim: 0.0142, bos: 6 },
    sarjor: { kutu: true, x: 0.030, y: -0.050, z: 0.010, renk: true } };
};

/** M416: kısa namlulu, ince kundaklı standart piyade tüfeği. */
TARIFLER.m416 = (u, M, o) => {
  arAlici(u, M, { alt: M.aluminyum, ust: M.aluminyum, arka: -0.112, on: 0.102, kuyu: 0.044 });
  kundakRayli(u, 0.103, 0.325, M.aluminyum, M, { yarikSay: 6, d: 0.044 });
  namlu(u, 0.32, o.uc ?? 0.42, 0.009, M); u.k(0.026, 0.028, 0.02, M.koyu, 0.345, 0.018, 0, 0.003);
  kabza(u, -0.062, M.polimer, M); tetikTakimi(u, -0.015, M, M.aluminyum, true);
  return { arka: o.dipcik ? 0 : teleskopik(u, -0.112, M.polimer, M), dipX: -0.112, dipMal: M.polimer, kabzaX: -0.062, kundakX: 0.22, kundakAlt: -0.018, namluUcu: 0.42, rayY: 0.058, gez: [-0.085, 0.061], arp: [0.305, 0.039], nisanY: 0.094, pencere: [0.022, 0.025],
    sarjor: { x: 0.048, y: -0.05, boy: 0.125, en: 0.05, enUc: 0.048, kavis: 0.034, egim: 0.05, kal: 0.024, mal: M.polimer, oluk: 3, pencere: true } };
};

/* ------------------------------------------------------------
   Tabanca (Glock 19 ve büyütülmüş hâli)
   ------------------------------------------------------------ */
export function tabancaKur(takviyeler = [], { buyuk = false } = {}) {
  const M = tufekMalzemeleri(), t = new Set(takviyeler), bore = 0.03, ACI = -0.37;
  const kok = new THREE.Group(), sabit = new THREE.Group(), u = new Usta(sabit), govde = M.polimer, kizak = buyuk ? M.parlak : M.koyu;
  kok.name = buyuk ? 'magnum' : 'glock19';
  if (buyuk) kok.scale.set(1.22, 1.18, 1.15);
  kok.add(sabit);

  /* gövde: toz kapağı, kunduz kuyruğu ve kabza tek siluet */
  u.p([[0.104, 0.016], [0.106, 0.004], [0.098, 0.0], [0.032, -0.003], [-0.014, -0.01], [-0.02, -0.018], [-0.0245, -0.036], [-0.0345, -0.052], [-0.0375, -0.066],
    [-0.0475, -0.08], [-0.051, -0.094], [-0.059, -0.112], [-0.1, -0.1], [-0.0965, -0.078], [-0.084, -0.045], [-0.0715, -0.016], [-0.0725, 0.0], [-0.076, 0.009], [-0.062, 0.016]], 0.028, govde, 0, 0, 0, 0.006);
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) u.k(0.027, 0.0024, 0.0014, M.koyu, -0.052 - i * 0.0042, -0.032 - i * 0.0108, s * 0.0143, 0.0005, ACI);
  for (let i = 0; i < 3; i++) u.k(0.008, 0.0035, 0.02, M.koyu, 0.058 + i * 0.014, -0.0005, 0, 0.0008);
  /* tetik korkuluğu */
  u.p([[0.036, 0.0], [0.038, -0.03], [0.03, -0.036], [-0.012, -0.034], [-0.022, -0.026], [-0.021, -0.02], [-0.01, -0.0285], [0.026, -0.031], [0.0315, -0.026], [0.03, 0.0]], 0.014, govde, 0, 0, 0, 0.0018);
  u.k(0.016, 0.0055, 0.004, M.celik, -0.012, 0.0115, 0.0142, 0.001); u.k(0.008, 0.006, 0.005, M.celik, -0.024, -0.0135, 0.0142, 0.001);
  for (const [x, y] of [[-0.002, 0.006], [-0.052, 0.004], [0.03, 0.007]]) u.civata(x, y, 0.0288, M.celik, 0.0019);

  /* sürgü: pahlı üst, çapraz tırtıklar, kovan penceresi */
  const surgu = new THREE.Group(), v = new Usta(surgu);
  v.p([[-0.061, 0.0165], [-0.061, 0.041], [-0.057, 0.0445], [0.108, 0.0445], [0.1135, 0.039], [0.1135, 0.0215], [0.108, 0.0165]], 0.0255, kizak, 0, 0, 0, 0.0036);
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) v.k(0.0022, 0.02, 0.0012, M.bosluk, -0.053 + i * 0.0052, 0.03, s * 0.0128, 0.0004, -0.14);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) v.k(0.0022, 0.018, 0.0012, M.bosluk, 0.085 + i * 0.0052, 0.03, s * 0.0128, 0.0004, -0.14);
  v.k(0.034, 0.013, 0.012, M.bosluk, 0.03, 0.0395, 0.0075, 0.001); v.k(0.031, 0.01, 0.011, M.parlak, 0.0305, 0.039, 0.0066, 0.002);
  v.t([[0, 0.0072], [0.0035, 0.0072], [0.0035, 0.0048], [0.0005, 0.0046]], M.celik, 0.1115, bore, 0, 18); v.t([[0, 0.0045], [0.0025, 0.0045]], M.bosluk, 0.1115, bore, 0, 14);
  v.t([[0, 0.0042], [0.002, 0.0042]], M.celik, 0.1125, 0.0205, 0, 12);
  /* nişangâh: U gez, beyaz noktalı arpacık */
  const beyaz = M.beyaz ?? (M.beyaz = new THREE.MeshBasicMaterial({ color: 0xe9ece4 }));
  for (const s of [1, -1]) { v.k(0.009, 0.0085, 0.0075, M.koyu, -0.05, 0.0485, s * 0.0065, 0.0008); v.k(0.0006, 0.0022, 0.0022, beyaz, -0.0548, 0.0496, s * 0.0062, 0.0002); }
  v.k(0.009, 0.004, 0.02, M.koyu, -0.05, 0.0455, 0, 0.0008);
  v.k(0.0075, 0.009, 0.0035, M.koyu, 0.1, 0.0482, 0, 0.0006); v.k(0.0006, 0.0024, 0.0024, beyaz, 0.0959, 0.0505, 0, 0.0002);
  kok.add(surgu);

  const tetik = new THREE.Group(), w = new Usta(tetik);
  w.p([[-0.003, 0.002], [0.005, 0.002], [0.0045, -0.01], [0.0085, -0.021], [0.0055, -0.0225], [-0.0005, -0.011]], 0.0075, M.koyu, 0, 0, 0, 0.001);
  w.k(0.002, 0.012, 0.003, M.celik, 0.0052, -0.011, 0, 0.0005);
  tetik.position.set(0.002, -0.006, 0);
  kok.add(tetik);

  /* şarjör */
  const sarjor = new THREE.Group(), y = new Usta(sarjor), ek = t.has('genisSarjor') ? 0.045 : 0;
  sarjor.position.set(-0.04, -0.004, 0); sarjor.rotation.z = ACI;
  y.k(0.029, 0.106 + ek, 0.0215, M.celik, 0, -0.058 - ek / 2, 0, 0.003);
  if (ek) y.k(0.036, ek, 0.026, M.koyu, 0, -0.118 - ek / 2 + 0.006, 0, 0.003);
  y.k(0.046, 0.009, 0.029, M.koyu, 0.001, -0.1175 - ek, 0, 0.003, 0.05);
  y.t([[0, 0.0048], [0.018, 0.0048], [0.026, 0.0015]], M.pirinc, -0.012, -0.002, 0, 12);
  kok.add(sarjor);

  const sus = t.has('susturucu');
  if (sus) {
    u.t([[0, 0.009], [0.006, 0.0155], [0.012, 0.0165], [0.122, 0.0165], [0.128, 0.015], [0.128, 0.005]], M.koyu, 0.115, bore, 0, 26);
    for (let i = 0; i < 6; i++) u.t([[0, 0.0166], [0.0018, 0.0172], [0.0036, 0.0166]], M.koyu, 0.135 + i * 0.01, bore, 0, 26);
  }
  for (const g of [sabit, surgu, tetik, sarjor]) grubuBirlestir(g, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } });
  const namluNoktasi = new THREE.Object3D(); namluNoktasi.position.set(sus ? 0.25 : 0.122, bore, 0); kok.add(namluNoktasi);
  const kovanNoktasi = new THREE.Object3D(); kovanNoktasi.position.set(0.03, bore + 0.012, 0.016); kok.add(kovanNoktasi);
  kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });
  return {
    grup: kok, namluNoktasi, kovanNoktasi, hareketli: { tetik, surgu, sarjor },
    elTutuslari: {
      sag: { ...KABZA, konum: new THREE.Vector3(-0.036, -0.034, 0.028) },
      sol: { konum: new THREE.Vector3(-0.022, -0.050, -0.036), aci: elYonu([0.92, -0.30, 0.25], [0.12, -0.10, -1]), parmakBukumu: [[0.95, 1.05, 0.5], [0.98, 1.05, 0.5], [1.0, 1.05, 0.5], [1.0, 1.05, 0.5]], basparmakBukumu: [0.05, 0.1, 0.1, 0.05] }
    },
    nisanYuksekligi: 0.0525,
    noktalar: { optik: [-0.03, 0.05], namlu: [sus ? 0.18 : 0.113, bore], altray: [0.07, 0.002], sarjor: [-0.078, -0.105], dipcik: [-0.07, 0.01], mermi: [0.03, 0.04] },
    olcu: { arka: -0.076, uc: sus ? 0.243 : 0.1135, namluBas: 0.03, namluY: bore, ust: 0.0445 }
  };
}

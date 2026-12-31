/* ============================================================
   BORGENEKON — beden atölyesi

   Asker, düşman ve sivil gövdeleri burada yontulur. Eskiden her
   karakter ~77 kutudan kuruluyor, birleştirmeden sonra bile 35-40
   ayrı çizim çağrısı ediyordu. Artık:

     · gövde + kafa = tek SkinnedMesh, tek malzeme
     · silah        = tek ağ
     · üç ayrıntı seviyesi (yakın / orta / uzak) yalnız geometri
       değiştirir, malzeme ve iskelet aynı kalır
     · aynı kalıbı kullanan karakterler aynı geometriyi paylaşır

   Model +Z'ye bakar, ölçü metredir. Eklem noktaları ISKELET'te.
   ============================================================ */

import * as THREE from 'three';
import { S, yont, aynala, parca, yumusak } from '../core/Yontu.js';
import { bedenYuzeyi } from '../core/Yuzey.js';
import { ayarlar } from '../core/Settings.js';
import { BOLGE, E as GOZ_Y, yuzTanimi, yuzYontusu, yuzParcalari, ag as yuzeyAg } from './Yuz.js';

/* Eklem noktaları — Enemy.js grupları bu ölçülerle kurulur. */
export const ISKELET = {
  omuzX: 0.192, omuzY: 1.44, ustKol: 0.28, altKol: 0.27,
  kalcaX: 0.1, kalcaY: 0.86, ustBacak: 0.42, kafaY: 1.605
};
/* Kemik sırası */
export const KEMIK = {
  govde: 0, kafa: 1,
  sagOmuz: 2, sagDirsek: 3, sagEl: 4, solOmuz: 5, solDirsek: 6, solEl: 7,
  sagKalca: 8, sagDiz: 9, solKalca: 10, solDiz: 11
};

const B = BOLGE;
/* bölge -> [kamuflaj payı, pürüz] */
const YUZEY = {
  [B.TEN]: [0, 0.62], [B.UST]: [1, 0.95], [B.ALT]: [1, 0.95], [B.YELEK]: [0, 0.9], [B.YELEK2]: [0, 0.92],
  [B.KAYIS]: [0, 0.88], [B.BOT]: [0, 0.71], [B.TABAN]: [0, 0.9], [B.METAL]: [0, 0.4], [B.ELDIVEN]: [0, 0.86],
  [B.SARGI]: [0, 0.97], [B.SAC]: [0, 0.53], [B.KASK]: [1, 0.86], [B.KIRMIZI]: [0, 0.8], [B.GOZ]: [0, 0.12],
  [B.IRIS]: [0, 0.15], [B.MASKE]: [0, 0.95], [B.DUDAK]: [0, 0.57], [B.SIYAH]: [0, 0.55], [B.ORTU]: [0, 0.95], [B.BERE]: [0, 0.95],
  [B.GOMLEK]: [0, 0.94], [B.ONLUK]: [0, 0.96], [B.AGIZ]: [0, 0.8], [B.CAM]: [0, 0.08], [B.ARMA]: [0, 0.8]
};

/* Ayrıntı: 0 yakın · 1 orta · 2 uzak · 3 burun buruna. Izgara gözü (metre): */
const AYRINTI = [1, 1.75, 3.1, 1], IZGARA = { govde: [0.0205, 0.0340, 0.0620, 0.0155], kol: [0.0162, 0.0280, 0.0510, 0.0125], bacak: [0.0205, 0.0350, 0.0630, 0.0152], el: [0.0092, 0.0200, 0.0360, 0.0076], yuz: [0.0072, 0.0130, 0.0270, 0.0050], bas: [0.0098, 0.0176, 0.0312, 0.0076] };
export const BEDEN_LOD = AYRINTI.length;

const kr = (f, g = 0.0035, s = 62) => S.kirisik(f, g, s);
const cift = (fn) => { fn(1); fn(-1); };

/* ------------------------------------------------------------
   GÖVDE
   ------------------------------------------------------------ */
function govdeParcalari(tip) {
  const p = [];
  const ek = (f, k, b, x) => p.push({ f, k, b, ...x });
  const sivil = tip.startsWith('sivil'), entari = tip === 'sivilEntari', kadin = tip === 'sivilKadin' || entari, cocuk = tip === 'sivilCocuk';
  const en = entari ? 0.98 : kadin ? 0.88 : cocuk ? 0.86 : 1;

  /* göğüs, omuz kuşağı, bel */
  ek(kr(S.elips(0, 1.315, -0.004, 0.176 * en, 0.165, 0.121), 0.003, 48), 0.05, B.UST);
  ek(S.kapsul(-0.158 * en, 1.422, -0.012, 0.158 * en, 1.422, -0.012, 0.056), 0.05, B.UST);
  /* sırt-boyun kası: omuz çizgisi boyundan kola eğimle iner */
  cift((s) => ek(S.kapsul(s * 0.03, 1.508, -0.026, s * 0.17 * en, 1.446, -0.014, 0.053, 0.044), 0.045, B.UST));
  ek(S.elips(0, 1.36, 0.052, 0.128 * en, 0.075, 0.056), 0.045, B.UST);
  ek(kr(S.elips(0, 1.12, 0, 0.152 * en, 0.16, 0.112), 0.004, 70), 0.05, B.UST);
  ek(S.kapsul(0, 1.43, -0.02, 0, sivil ? 1.485 : 1.51, -0.012, 0.075, 0.06), 0.05, B.UST);
  if (kadin) {
    /* uzun pardösü: etek aşağı doğru açılır */
    const et = kr(S.kapsul(0, 0.95, 0, 0, entari ? 0.24 : 0.3, 0, entari ? 0.178 : 0.168, entari ? 0.192 : 0.205), entari ? 0.008 : 0.006, 30);
    ek((a, b, c) => Math.max(et(a, b, c * (1.32 - 0.3 * yumusak(0.95, 0.3, b))), (entari ? 0.17 : 0.27) - b), 0.04, B.UST);
    if (!entari) ek(S.elips(0, 1.33, 0.07, 0.115, 0.06, 0.05), 0.04, B.UST);
  } else {
    /* ceket eteği, kalça */
    ek(kr(S.elips(0, sivil ? 0.95 : 0.965, -0.002, 0.162 * en, sivil ? 0.115 : 0.088, 0.124), 0.004, 52), 0.045, B.UST);
    ek(S.elips(0, 0.885, -0.006, 0.138 * en, 0.09, 0.102), 0.012, B.ALT);
    if (sivil) ek((a, b, c) => Math.max(S.elips(0, 0.96, -0.002, 0.196 * en, 0.26, 0.136)(a, b, c), 0.865 - b), 0.05, B.UST);
  }
  /* yaka: sivilde gömlek yakası, askerde ceketin kendi yakası */
  const yk = sivil && !cocuk ? B.GOMLEK : B.UST;
  ek(S.don(S.bant(0, 1.525, -0.006, 0.066, 0.068, 0.017, 0.007), 0, 1.525, 0, 0.18), 0.008, yk);
  if (yk === B.UST) cift((s) => ek(S.kapsul(s * 0.042, 1.512, 0.050, 0, 1.480, 0.064, 0.008), 0.012, B.UST));

  if (!sivil) {
    /* kemer, toka, kılıf */
    ek(S.bant(0, 1.005, -0.001, 0.157, 0.119, 0.02, 0.005), 0.003, B.KAYIS);
    ek(S.kutu(0, 1.005, 0.126, 0.026, 0.019, 0.007, 0.004), 0.002, B.METAL);
  } else if (tip === 'sivil') {
    /* düğme, yaka ve cep giysiEkleri'nde */
  } else if (tip === 'sivilYelek') {
    /* örgü ya da kumaş yelek: gövdeyi kaplar, kolu açık bırakır (bkz. GOVDE_BOYA) */
    ek(S.elips(0, 1.24, 0.0, 0.172, 0.21, 0.124), 0.03, B.UST);
  }

  if (tip === 'zirh' || tip === 'agir') {
    /* plaka taşıyıcı: ön/arka plaka, bel sargısı, omuz askıları */
    ek(S.don(S.kutu(0, 1.3, 0.112, 0.124, 0.135, 0.024, 0.016), 0, 1.3, 0.112, -0.06), 0.008, B.YELEK);
    ek(S.kutu(0, 1.3, -0.126, 0.135, 0.16, 0.026, 0.02), 0.016, B.YELEK);
    ek(S.bant(0, 1.19, 0, 0.172, 0.13, 0.066, 0.008), 0.01, B.YELEK2);
    cift((s) => {
      ek(S.kapsul(s * 0.092, 1.42, 0.106, s * 0.1, 1.496, -0.02, 0.02), 0.008, B.YELEK);
      ek(S.kapsul(s * 0.1, 1.496, -0.02, s * 0.092, 1.43, -0.122, 0.02), 0.008, B.YELEK);
    });
    /* şarjör cepleri */
    for (const x of [-0.088, 0, 0.088]) {
      ek(S.kutu(x, 1.2, 0.155 - Math.abs(x) * 0.18, 0.036, 0.062, 0.025, 0.006), 0.0015, B.YELEK2);
      ek(S.kutu(x, 1.254, 0.159 - Math.abs(x) * 0.18, 0.039, 0.017, 0.027, 0.005), 0.001, B.YELEK);
    }
    /* göğüs paneli + molle şeritleri */
    ek(S.kutu(0, 1.385, 0.144, 0.098, 0.022, 0.007, 0.003), 0.002, B.YELEK2);
    ek(S.kutu(0, 1.335, 0.142, 0.115, 0.006, 0.005, 0.002), 0.001, B.KAYIS);
    ek(S.kutu(-0.168, 1.18, 0.02, 0.024, 0.062, 0.044, 0.01), 0.004, B.YELEK2);
    ek(S.kutu(0.17, 1.21, 0.03, 0.022, 0.076, 0.028, 0.008), 0.004, B.SIYAH);     // telsiz
    /* sırt çantası */
    const c = tip === 'agir' ? 1.3 : 1;
    ek(S.kutu(0, 1.29, -0.185, 0.108 * c, 0.135 * c, 0.05 * c, 0.03), 0.01, B.YELEK2);
    ek(S.kutu(0, 1.24, -0.185 - 0.05 * c, 0.075 * c, 0.07 * c, 0.022, 0.015), 0.004, B.YELEK);
    if (tip === 'agir') {
      ek(S.kapsul(-0.13, 1.5, -0.2, 0.13, 1.5, -0.2, 0.055), 0.008, B.SARGI);     // rulo mat
      cift((s) => ek(S.kutu(s * 0.1, 1.5, -0.2, 0.01, 0.062, 0.062, 0.006), 0.001, B.KAYIS));
    }
  } else if (tip === 'hucum') {
    /* göğüs askısı: iki kayış + üç şarjörlük kuşak, gevşek ve eski */
    ek(S.bant(0, 1.235, 0, 0.174, 0.128, 0.034, 0.007), 0.008, B.YELEK);
    cift((s) => {
      ek(S.kapsul(s * 0.082, 1.26, 0.118, s * 0.102, 1.48, 0.0, 0.013), 0.006, B.KAYIS);
      ek(S.kapsul(s * 0.102, 1.48, -0.01, -s * 0.05, 1.25, -0.128, 0.013), 0.006, B.KAYIS);
    });
    for (const x of [-0.086, 0, 0.086]) {
      ek(S.kutu(x, 1.225, 0.147 - Math.abs(x) * 0.18, 0.034, 0.072, 0.023, 0.007), 0.0015, B.YELEK);
      ek(S.kutu(x, 1.29, 0.15 - Math.abs(x) * 0.18, 0.036, 0.018, 0.026, 0.006), 0.001, B.YELEK2);
    }
    ek(S.kutu(-0.17, 0.985, -0.03, 0.04, 0.065, 0.055, 0.016), 0.004, B.YELEK2);
  } else if (tip === 'hafif') {
    /* hafif teçhizat: bel kütüklükleri ve çapraz askı */
    cift((s) => {
      ek(S.kapsul(s * 0.075, 1.02, 0.12, s * 0.1, 1.48, 0.0, 0.012), 0.005, B.KAYIS);
      ek(S.kapsul(s * 0.1, 1.48, -0.01, s * 0.06, 1.02, -0.125, 0.012), 0.005, B.KAYIS);
      ek(S.kutu(s * 0.1, 1.0, 0.105, 0.04, 0.052, 0.028, 0.008), 0.002, B.YELEK);
      ek(S.kutu(s * 0.1, 1.035, 0.108, 0.043, 0.014, 0.03, 0.006), 0.001, B.YELEK2);
    });
    cift((s) => {                                                       // göğüs cepleri
      ek(S.kutu(s * 0.075, 1.34, 0.108, 0.046, 0.05, 0.014, 0.008), 0.006, B.UST);
      ek(S.kutu(s * 0.075, 1.385, 0.11, 0.048, 0.014, 0.016, 0.005), 0.002, B.UST);
    });
    ek(S.elips(0.17, 0.985, -0.05, 0.045, 0.075, 0.05), 0.004, B.YELEK2);           // matara
  } else if (tip === 'bomba') {
    ek(S.bant(0, 1.25, 0, 0.18, 0.134, 0.115, 0.01), 0.012, B.YELEK);
    cift((s) => ek(S.kapsul(s * 0.1, 1.38, 0.1, s * 0.102, 1.49, -0.02, 0.018), 0.008, B.YELEK));
    for (let i = 0; i < 5; i++) {
      const x = -0.112 + i * 0.056;
      ek(S.kapsul(x, 1.18, 0.158 - x * x * 3.2, x, 1.32, 0.158 - x * x * 3.2, 0.0225), 0.002, B.KIRMIZI);
    }
    ek(S.kutu(0, 1.25, 0.172, 0.13, 0.009, 0.012, 0.004), 0.002, B.SIYAH);
  }
  return p;
}

/* Yontudan sonra bölge değiştiren kurallar: yelek kesimi, omuz yaması, fermuar şeridi. */
const GOVDE_BOYA = {
  sivilYelek: (b, x, y) => (b === B.UST && y < 1.50 && Math.abs(x) < 0.150 - Math.max(0, y - 1.36) * 0.35 ? B.YELEK : b)
};

/* Kol: +X tarafı yontulur, diğeri aynalanır. */
function kolParcalari(tip, eldiven = tip === 'zirhKol') {
  const ince = tip === 'kadinKol' ? 0.0065 : tip === 'cocukKol' ? 0.0060 : 0, p = [], ek = (f, k, b) => p.push({ f: ince ? (u, v, w) => f(u, v, w) + (v < 0.95 ? ince * 0.4 : ince) : f, k, b });
  const x = ISKELET.omuzX, sivri = tip === 'sivilKol' || tip === 'kadinKol';
  const sivali = tip === 'sivaliKol' || tip === 'cocukKol', el = eldiven ? B.ELDIVEN : B.TEN;
  ek(S.elips(x - 0.016, 1.428, -0.008, 0.0545, 0.0560, 0.0570), 0.038, B.UST);
  ek(kr(S.kapsul(x + 0.001, 1.390, -0.004, x + 0.005, 1.17, -0.002, 0.0480, 0.0400), 0.0030, 61), 0.035, B.UST);
  ek(S.elips(x + 0.004, 1.295, 0.010, 0.0440, 0.0620, 0.0440), 0.030, B.UST);
  if (sivali) {
    ek(S.kapsul(x + 0.004, 1.115, 0, x + 0.003, 0.915, 0, 0.0370, 0.0265), 0.018, B.TEN); ek(S.elips(x + 0.006, 1.075, 0.004, 0.0380, 0.0480, 0.0355), 0.020, B.TEN); ek(S.kapsul(x + 0.005, 1.20, -0.002, x + 0.004, 1.135, 0, 0.0420, 0.0430), 0.012, B.UST);
    ek(kr(S.bant(x + 0.004, 1.13, 0, 0.05, 0.05, 0.022, 0.008), 0.003, 90), 0.008, B.UST);
  } else {
    ek(kr(S.kapsul(x + 0.004, 1.17, 0, x + 0.003, 0.935, 0, 0.0415, 0.0310), 0.0030, 83), 0.02, B.UST);
    ek(S.elips(x + 0.006, 1.095, 0.004, 0.0405, 0.0560, 0.0385), 0.022, B.UST);
    ek(S.bant(x + 0.003, 0.925, 0, 0.034, 0.036, 0.014, 0.005), 0.004, B.UST);
  }
  if (tip === 'zirhKol') {
    ek(S.elips(x + 0.006, 1.165, -0.03, 0.044, 0.055, 0.034), 0.006, B.KAYIS);        // dirseklik
    ek(S.kutu(x + 0.058, 1.36, -0.004, 0.01, 0.042, 0.04, 0.007), 0.004, B.UST);      // kol cebi
  }
  if (sivri) ek(S.elips(x + 0.004, 1.16, -0.004, 0.0425, 0.0480, 0.0425), 0.02, B.UST);
  /* bilek */
  ek(S.kapsul(x + 0.003, 0.93, 0, x + 0.003, 0.885, 0, 0.026, 0.024), 0.01, el);
  if (el === B.ELDIVEN) ek(S.bant(x + 0.003, 0.9, 0, 0.027, 0.031, 0.013, 0.004), 0.003, B.KAYIS);
  return p;
}

/* El: yarı kapalı, avuç içe (-X) bakar, parmaklar -Y'den içe kıvrılır. */
/* Parmak biçimleri: [ilk açı, boğum artışı] × 4 parmak, başparmak uçları. */
const EL_BICIM = {
  yari:   { p: [[0.42, 0.92], [0.42, 0.92], [0.42, 0.92], [0.42, 0.92]] },
  /* selam: parmaklar bitişik ve düz, başparmak avucun kenarında */
  duz:    { p: [[0.03, 0.02], [0.02, 0.02], [0.02, 0.02], [0.04, 0.02]], z: [0.0265, 0.0088, -0.0090, -0.0258], bas: [[-0.004, 0.028, 0.030], [-0.008, 0.066, 0.041], [-0.009, 0.096, 0.040]] },
  /* sigara: işaret ve orta parmak uzun, öbürleri avuca döner */
  sigara: { p: [[0.16, 0.20], [0.12, 0.22], [0.62, 0.80], [0.74, 0.86]], z: [0.0305, 0.0080, -0.0105, -0.028], bas: [[-0.006, 0.030, 0.032], [-0.026, 0.056, 0.044], [-0.046, 0.078, 0.030]] },
  /* yumruk: çakmak, paket, kabza */
  yumruk: { p: [[0.95, 1.10], [0.98, 1.12], [1.0, 1.12], [1.02, 1.12]], bas: [[-0.006, 0.030, 0.032], [-0.026, 0.050, 0.046], [-0.046, 0.066, 0.040]] },
  /* bardak: geniş, yarım kavrama */
  kavra:  { p: [[0.55, 0.62], [0.55, 0.62], [0.58, 0.62], [0.62, 0.62]], bas: [[-0.006, 0.030, 0.032], [-0.030, 0.052, 0.050], [-0.058, 0.066, 0.044]] },
  /* rüzgâra karşı siper avuç */
  siper:  { p: [[0.24, 0.26], [0.22, 0.26], [0.22, 0.26], [0.24, 0.28]], z: [0.0265, 0.0088, -0.0090, -0.0258], bas: [[-0.004, 0.028, 0.031], [-0.016, 0.062, 0.044], [-0.026, 0.090, 0.040]] }
};
export const EL_BICIMLERI = Object.keys(EL_BICIM);
function elParcalari(eldiven, bicim = 'yari') {
  const D = EL_BICIM[bicim]; const p = [], b = eldiven ? B.ELDIVEN : B.TEN, x = ISKELET.omuzX + 0.003, y = 0.89;
  const ek = (f, k = 0.008, r = b) => p.push({ f, k, b: r });
  ek(S.elips(x, y - 0.012, 0, 0.021, 0.034, 0.027), 0.012);
  ek(S.kutu(x, y - 0.052, 0, 0.0135, 0.036, 0.039, 0.012), 0.014);
  if (eldiven) ek(S.kutu(x + 0.013, y - 0.055, 0, 0.005, 0.026, 0.032, 0.004), 0.004, B.KAYIS);
  const boy = [[0.036, 0.04, 0.037, 0.03], [0.026, 0.029, 0.027, 0.021], [0.021, 0.022, 0.021, 0.017]];
  (D.z ?? [0.029, 0.0098, -0.0095, -0.028]).forEach((z, i) => {
    let a = D.p[i][0], fx = x, fy = y - 0.084;
    for (let t = 0; t < 3; t++) {
      const l = boy[t][i], nx = fx - Math.sin(a) * l, ny = fy - Math.cos(a) * l, r = 0.0098 - i * 0.0004 - t * 0.0007;
      ek(S.kapsul(fx, fy, z, nx, ny, z, r, r * 0.95), 0.004);
      fx = nx; fy = ny; a += D.p[i][1];
    }
  });
  if (D.bas) { const [u, v, w] = D.bas; ek(S.kapsul(x + u[0], y - u[1], u[2], x + v[0], y - v[1], v[2], 0.0128, 0.0108), 0.01); ek(S.kapsul(x + v[0], y - v[1], v[2], x + w[0], y - w[1], w[2], 0.0106, 0.009), 0.005); return p; }
  ek(S.kapsul(x - 0.006, y - 0.03, 0.032, x - 0.022, y - 0.056, 0.05, 0.0128, 0.0108), 0.01);
  ek(S.kapsul(x - 0.022, y - 0.056, 0.05, x - 0.045, y - 0.072, 0.045, 0.0106, 0.009), 0.005);
  return p;
}

function bacakParcalari(tip) {
  const p = [], ek = (f, k, b) => p.push({ f, k, b }), x = ISKELET.kalcaX;
  const sivil = tip.startsWith('sivil');
  ek(kr(S.kapsul(x - 0.004, 0.875, 0, x, 0.47, 0.008, 0.0820, sivil ? 0.0590 : 0.0610), 0.0035, 47), 0.04, B.ALT);
  ek(S.elips(x - 0.018, 0.895, -0.046, 0.0770, 0.0800, 0.0690), 0.04, B.ALT);
  ek(kr(S.kapsul(x, 0.46, 0.008, x, sivil ? 0.1 : 0.26, -0.008, sivil ? 0.0590 : 0.0610, 0.0530), 0.0040, 57), 0.02, B.ALT);
  ek(S.elips(x + 0.002, 0.355, -0.020, 0.0600, 0.0850, 0.0600), 0.03, B.ALT);
  if (sivil) {
    ek(S.kapsul(x, 0.13, -0.006, x, 0.06, -0.004, 0.036, 0.036), 0.01, B.SIYAH);
    ek(S.elips(x, 0.035, 0.0, 0.043, 0.042, 0.056), 0.02, B.BOT);
    ek(S.elips(x, 0.026, 0.085, 0.043, 0.034, 0.085), 0.02, B.BOT);
    ek(S.kutu(x, 0.0, 0.045, 0.043, 0.011, 0.118, 0.01), 0.003, B.TABAN);
    return p;
  }
  /* paça bota oturur, kargo cebi */
  ek(kr(S.elips(x, 0.262, -0.01, 0.0680, 0.0400, 0.0710), 0.005, 90), 0.014, B.ALT);
  ek(S.kutu(x + 0.083, 0.665, 0, 0.018, 0.082, 0.064, 0.012), 0.008, B.ALT);
  ek(S.kutu(x + 0.086, 0.738, 0, 0.019, 0.02, 0.068, 0.008), 0.002, B.ALT);
  if (tip === 'zirhBacak') {
    ek(S.elips(x, 0.455, 0.058, 0.054, 0.07, 0.03), 0.006, B.KAYIS);
    ek(S.bant(x, 0.41, 0.004, 0.068, 0.07, 0.008, 0.003), 0.002, B.KAYIS);
  }
  /* bot */
  ek(S.kapsul(x, 0.245, -0.008, x, 0.085, -0.006, 0.0480, 0.0440), 0.012, B.BOT); ek(S.bant(x, 0.238, -0.008, 0.0500, 0.0520, 0.0120, 0.0050), 0.004, B.BOT);
  ek(S.elips(x, 0.055, -0.002, 0.048, 0.058, 0.06), 0.02, B.BOT);
  ek(S.elips(x, 0.042, 0.086, 0.05, 0.045, 0.09), 0.025, B.BOT);
  ek(S.elips(x, 0.036, 0.13, 0.044, 0.035, 0.044), 0.015, B.BOT);
  ek(S.kutu(x, 0.002, 0.050, 0.0425, 0.0145, 0.122, 0.030), 0.003, B.TABAN);
  ek(S.kutu(x, 0.008, -0.05, 0.043, 0.021, 0.034, 0.008), 0.003, B.TABAN);
  return p;
}

/* ------------------------------------------------------------
   KAFA — üç yüz × başlık
   ------------------------------------------------------------ */
const KD = 0.008;            // kafanın iskelet yüksekliğine kaydırması

/** Başın üstündekiler: saç, miğfer, bere, örtü, maske. Yüzün kendisi Yuz.js'te. */
function basParcalari(baslik, ozellik) {
  const p = [], Y = (y) => y + KD, zy = 0, ek = (f, k, b = B.TEN, x) => p.push({ f, k, b, ...x });

  if (ozellik.includes('atki')) {
    /* boyna dolanmış keten atkı: üst üste iki tur, önde sarkan kat, yanda uç */
    ek(kr(S.don(S.bant(0, 1.545, -0.006, 0.0790, 0.0840, 0.0150, 0.0150), 0, 1.545, 0, 0.16, 0.10), 0.0050, 78), 0.012, B.SARGI);
    ek(kr(S.don(S.bant(0, 1.516, 0.000, 0.0930, 0.0960, 0.0130, 0.0170), 0, 1.516, 0, 0.24, -0.12), 0.0055, 66), 0.012, B.SARGI);
    ek(kr(S.kapsul(-0.050, 1.505, 0.078, 0.046, 1.488, 0.092, 0.0240, 0.0200), 0.0045, 84), 0.018, B.SARGI);
    ek(kr(S.elips(0.006, 1.462, 0.098, 0.0560, 0.0420, 0.0170), 0.0045, 90), 0.020, B.SARGI); ek(kr(S.kapsul(0.058, 1.480, 0.090, 0.074, 1.372, 0.126, 0.0190, 0.0230), 0.0040, 96), 0.012, B.SARGI);
  }
  const maskeli = ozellik.includes('maske');
  if (maskeli) {
    ek(S.elips(0, Y(1.607), 0.022, 0.073, 0.054, 0.092), 0.012, B.MASKE);
    ek(kr(S.bant(0, Y(1.548), -0.002, 0.066, 0.07, 0.03, 0.012), 0.003, 110), 0.02, B.MASKE);
  }

  if (baslik === 'kask') {
    /* balistik miğfer: önde alnı açar, yanda ve ensede iner */
    const dis = S.elips(0, Y(1.722), -0.012, 0.112, 0.112, 0.134);
    ek((a, b, c) => Math.max(dis(a, b, c),
      Y(1.708) - 0.042 * yumusak(0.055, -0.03, c) - 0.012 * yumusak(0.07, 0.1, Math.abs(a)) - b), 0.004, B.KASK);
    ek(S.kutu(0, Y(1.757), 0.118, 0.02, 0.018, 0.012, 0.005), 0.004, B.SIYAH);        // dürbün ayağı
    cift((s) => {
      ek(S.kutu(s * 0.108, Y(1.722), -0.006, 0.007, 0.011, 0.05, 0.004), 0.003, B.SIYAH);   // yan ray
      ek(S.kapsul(s * 0.086, Y(1.69), 0.03, s * 0.05, Y(1.588), 0.046, 0.0045), 0.003, B.KAYIS);
      ek(S.kapsul(s * 0.086, Y(1.68), -0.04, s * 0.06, Y(1.6), 0.03, 0.0045), 0.003, B.KAYIS);
    });
    ek(S.kapsul(-0.032, Y(1.572) - zy, 0.062, 0.032, Y(1.572) - zy, 0.062, 0.006), 0.004, B.KAYIS);
  } else if (baslik === 'bere') {
    /* örgü bere */
    const t = S.elips(0, Y(1.732), -0.016, 0.087, 0.083, 0.103);
    ek((a, b, c) => Math.max(kr(t, 0.0018, 240)(a, b, c), Y(1.722) - b), 0.004, B.BERE);
    ek(kr(S.bant(0, Y(1.73), -0.014, 0.083, 0.1, 0.017, 0.007), 0.0015, 300), 0.004, B.BERE);
  } else if (baslik === 'askerBere') {
    ek(S.don(S.bant(0, Y(1.744), -0.012, 0.079, 0.097, 0.008, 0.004), 0, Y(1.744), 0, 0.08), 0.002, B.SIYAH);
    ek(S.don(S.elips(0, Y(1.768), -0.012, 0.086, 0.032, 0.103), 0, Y(1.76), 0, 0.08, 0.05), 0.02, B.BERE);
    ek(S.don(S.elips(-0.03, Y(1.782), -0.014, 0.094, 0.024, 0.104), -0.02, Y(1.782), 0, 0.1, 0.28), 0.03, B.BERE);
    ek(S.kutu(0.036, Y(1.773), 0.083, 0.011, 0.013, 0.006, 0.003), 0.002, B.METAL);
  } else if (baslik === 'bonnie') {
    /* geniş siperli arazi şapkası: yıkanmış bez, dalgalı siper, halka şerit */
    const t = kr(S.elips(0, Y(1.742), -0.014, 0.0885, 0.0610, 0.1065), 0.0016, 120); ek((a, b, c) => Math.max(t(a, b, c), Y(1.722) - b, b - Y(1.7965) - 0.004 * Math.sin(a * 60)), 0.010, B.KASK);
    ek(S.bant(0, Y(1.734), -0.014, 0.0880, 0.1055, 0.0085, 0.0040), 0.003, B.YELEK2);
    cift((s) => { ek(S.kapsul(s * 0.078, Y(1.700), 0.004, s * 0.040, Y(1.575), 0.050, 0.0022), 0.002, B.KAYIS); });
  } else if (baslik === 'poşu') {
    ek(kr(S.elips(0, Y(1.737), -0.014, 0.09, 0.07, 0.107), 0.0032, 130), 0.006, B.SARGI);
    ek(kr(S.elips(0, Y(1.61), 0.016, 0.079, 0.05, 0.094), 0.0026, 150), 0.012, B.SARGI);
    ek(kr(S.bant(0, Y(1.54), 0, 0.082, 0.086, 0.028, 0.017), 0.005, 100), 0.022, B.SARGI);
    ek(kr(S.elips(-0.055, 1.49, 0.075, 0.035, 0.075, 0.022), 0.003, 120), 0.02, B.SARGI);
    ek(kr(S.kapsul(-0.01, Y(1.7), -0.12, 0.01, Y(1.53), -0.13, 0.03, 0.022), 0.003, 120), 0.02, B.SARGI);
  } else if (baslik === 'kasket') {
    ek(S.elips(0, Y(1.754), -0.006, 0.09, 0.046, 0.11), 0.01, B.BERE);
    ek(S.bant(0, Y(1.735), -0.014, 0.08, 0.097, 0.012, 0.004), 0.006, B.BERE);
    ek(S.don(S.elips(0, Y(1.733), 0.098, 0.062, 0.007, 0.04), 0, Y(1.733), 0.098, 0.2), 0.006, B.BERE);
  } else if (baslik === 'basortu') {
    ek(kr(S.elips(0, Y(1.703), -0.017, 0.0915, 0.1060, 0.1180), 0.0014, 60), 0.01, B.ORTU);
    /* yüz açıklığı */
    p.push({ f: S.elips(0, Y(1.652), 0.125, 0.0600, 0.0800, 0.1100), k: 0.008, b: B.TEN, oy: 1 });
    const kapa = p.splice(p.length - 2, 2);
    ek((a, b, c) => { const o = kapa[0].f(a, b, c), d = -kapa[1].f(a, b, c); return Math.max(o, d); }, 0.004, B.ORTU);
    /* çenenin ALTINDAN bağlanır; eskiden ağzı örtüyordu */
    ek(kr(S.elips(0, Y(1.545), -0.004, 0.07, 0.04, 0.074), 0.002, 90), 0.012, B.ORTU);
    ek(kr(S.elips(0, 1.485, 0.01, 0.15, 0.06, 0.105), 0.003, 70), 0.04, B.ORTU);
  } else if (baslik === 'uzunSac' || baslik === 'topuz') {
    /* kadın saçı: tepeden ayrık, kulakları örter */
    const t = kr(S.elips(0, Y(1.712), -0.024, 0.086, 0.096, 0.104), 0.0026, 150);
    ek((a, b, c) => Math.max(t(a, b, c), Y(1.668) + 0.066 * yumusak(-0.004, 0.07, c + Math.abs(a) * 0.12) - b), 0.006, B.SAC);
    cift((s) => ek(kr(S.kapsul(s * 0.076, Y(1.7), 0.018, s * 0.078, Y(1.6), -0.016, 0.018, 0.02), 0.0024, 160), 0.018, B.SAC));
    if (baslik === 'topuz') { ek(kr(S.elips(0, Y(1.715), -0.135, 0.043, 0.041, 0.035), 0.003, 190), 0.014, B.SAC); ek(S.elips(0, Y(1.65), -0.075, 0.062, 0.05, 0.034), 0.02, B.SAC); }
    else ek(kr(S.elips(0, Y(1.565), -0.082, 0.083, 0.125, 0.04), 0.003, 150), 0.03, B.SAC);
  } else if (baslik === 'takke') {
    const t = S.elips(0, Y(1.742), -0.014, 0.084, 0.058, 0.099);
    ek((a, b, c) => Math.max(t(a, b, c), Y(1.735) - b), 0.004, B.BERE);
  }
  return p;
}

/* Numaralı gözlük: tel çerçeve, saplar, köprü. */
function gozlukParcalari(ozellik, kaba) {
  const L = [], m = (x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz));
  if (ozellik.includes('gozluk')) {
    const cerceve = new THREE.TorusGeometry(0.021, 0.0017, 5, kaba ? 10 : 20), sap = new THREE.BoxGeometry(0.0022, 0.004, 0.1);
    cift((s) => {
      L.push(parca(cerceve, B.SIYAH, m(s * 0.0325, 1.67 + KD, 0.101, 1.06, 0.86)));
      L.push(parca(sap, B.SIYAH, m(s * 0.0765, 1.674 + KD, 0.048)));
      L.push(parca(new THREE.BoxGeometry(0.024, 0.004, 0.0024), B.SIYAH, m(s * 0.0655, 1.674 + KD, 0.099)));
    });
    L.push(parca(new THREE.BoxGeometry(0.012, 0.0028, 0.0024), B.SIYAH, m(0, 1.675 + KD, 0.1035)));
  }
  return L;
}

/* ------------------------------------------------------------
   Sivil kıyafetin ince işi: gömlek patı ve düğmeler, yaka uçları,
   cep, esnaf önlüğü. Yontma ızgarasından küçük oldukları için ayrı
   parçadır; gövdenin yüzeyine ölçülerek oturtulur.
   ------------------------------------------------------------ */
function giysiEkleri(tip, ozellik, ag0) {
  const L = [], P = ag0.pos, n = P.length / 3;
  /* (x,y) noktasında kumaşın en öndeki derinliği */
  const on = (x, y) => {
    let z = -1;
    for (let i = 0; i < n; i++) if (Math.abs(P[i * 3] - x) < 0.016 && Math.abs(P[i * 3 + 1] - y) < 0.016 && P[i * 3 + 2] > z) z = P[i * 3 + 2];
    return z;
  };
  /* gövdeye oturan kumaş paneli: sınır(u) yarım en, y0..y1 */
  const panel = (yarim, y0, y1, bolge, kal, nx = 8, ny = 14, orta = () => 0) => {
    const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, sut = [];
    for (let j = 0; j <= ny; j++) {
      const y = y1 + (y0 - y1) * (j / ny), e = yarim(y);
      for (let i = 0; i <= nx; i++) {
        const x = orta(y) + (i / nx * 2 - 1) * e, q = j * (nx + 1) + i;
        let z = on(x, y);
        if (z < 0.02 || y < 0.93) z = Math.max(z, (sut[i] ?? 0.1) - 0.0012);   // belden aşağı düz iner
        if (sut[i] !== undefined) z = Math.max(z, sut[i] * 0.5 + z * 0.5);
        sut[i] = z; p.setXYZ(q, x, y, z + kal);
      }
    }
    g.computeVertexNormals();
    L.push(parca(g, bolge, new THREE.Matrix4()));
  };
  const kutu = (g, h, d, x, y, z, b, rz = 0, rx = 0) => L.push(parca(new THREE.BoxGeometry(g, h, d), b,
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1))));
  const dugme = (x, y, b) => L.push(parca(new THREE.CylinderGeometry(0.0062, 0.0062, 0.004, 8).rotateX(Math.PI / 2), b, new THREE.Matrix4().makeTranslation(x, y, on(x, y) + 0.004)));
  const onluk = ozellik.includes('onluk'), kadin = tip === 'sivilKadin';
  if (onluk) {
    panel((y) => (y > 1.13 ? 0.088 + (1.4 - y) * 0.1 : 0.165), kadin ? 0.55 : 0.62, 1.4, B.ONLUK, 0.012, 10, 16);
    const z = on(0, 1.02) + 0.018; kutu(0.15, 0.075, 0.004, 0, 1.0, z, B.ONLUK); kutu(0.15, 0.006, 0.006, 0, 1.037, z + 0.001, B.KAYIS);
    cift((s) => { for (let i = 0; i < 5; i++) { const u = i / 4, x = s * (0.08 - u * 0.02), y = 1.4 + u * 0.1; kutu(0.014, 0.032, 0.004, x, y, Math.max(0.03, on(x, y)) + 0.004, B.ONLUK, 0, -0.55 - u * 0.5); } });
  } else if (tip !== 'sivilCocuk') {
    /* açık yaka: gömlek göğüste üçgen görünür, altı ilikli */
    panel((y) => Math.max(0.004, (y - 1.27) * 0.27), 1.27, 1.5, B.GOMLEK, 0.007, 8, 12);
    cift((s) => panel((y) => 0.012 + 0.012 * Math.sin(Math.PI * Math.min(1, (y - 1.26) / 0.27)), 1.26, 1.5, B.YELEK, 0.013, 3, 12, (y) => s * (0.014 + (y - 1.27) * 0.3)));
    for (let i = 0; i < 4; i++) dugme(0, 1.23 - i * 0.075, B.SIYAH);
    kutu(0.052, 0.006, 0.005, 0.082, 1.34, on(0.082, 1.34) + 0.003, B.YELEK, 0, -0.1);
    if (!kadin) cift((s) => kutu(0.075, 0.012, 0.006, s * 0.09, 1.0, on(s * 0.09, 1.0) + 0.003, B.YELEK, s * 0.12));
  } else {
    /* çizgili kazak */
    for (const y of [1.33, 1.25, 1.17]) panel(() => 0.12, y - 0.018, y + 0.018, B.GOMLEK, 0.004, 8, 1);
  }
  return L;
}

/* ------------------------------------------------------------
   Asker teçhizatı: yontma ızgarasının tutamadığı keskin parçalar.
   Şarjör ağızları, telsiz ve anteni, su hortumu, turnike, tokalar,
   arma, kemer kütükleri, bacak kılıfı; başta kulaklık, mikrofon,
   dürbün ayağı, balistik gözlük. Hepsi gövde ağına gömülür.
   ------------------------------------------------------------ */
function techizatEkleri(tip, kaba) {
  const G = [], BC = [], Q = new THREE.Quaternion(), E = new THREE.Euler(), V1 = new THREE.Vector3(1, 1, 1), at = (L, g, b, x, y, z, rx = 0, ry = 0, rz = 0) => L.push(parca(g, b, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V1)));
  /* pahlı kutu: ön yüzü biraz dar, ışık kenarından kırılır */
  const pah = (g, h, d, p = 0.18) => { const q = Math.min(g, h) * p, s = new THREE.Shape([[-g / 2 + q, -h / 2], [g / 2 - q, -h / 2], [g / 2, -h / 2 + q], [g / 2, h / 2 - q], [g / 2 - q, h / 2], [-g / 2 + q, h / 2], [-g / 2, h / 2 - q], [-g / 2, -h / 2 + q]].map(([a, b]) => new THREE.Vector2(a, b))); const e = new THREE.ExtrudeGeometry(s, { depth: d * 0.72, bevelEnabled: !kaba, bevelThickness: d * 0.14, bevelSize: q * 0.4, bevelOffset: -q * 0.4, bevelSegments: 1 }); e.translate(0, 0, -d * 0.36); return e; };
  const kutu = (L, g, h, d, b, x, y, z, rx, ry, rz) => at(L, pah(g, h, d), b, x, y, z, rx, ry, rz), sil = (L, r, h, b, x, y, z, rx, ry, rz, r2 = r) => at(L, new THREE.CylinderGeometry(r2, r, h, kaba ? 7 : 12), b, x, y, z, rx, ry, rz), hort = (L, P, r, b, n = 18) => L.push(parca(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), kaba ? 8 : n, r, kaba ? 4 : 6), b));
  const zirh = tip === 'zirh' || tip === 'agir';
  if (zirh) {
    for (const x of [-0.088, 0, 0.088]) { const z = 0.158 - Math.abs(x) * 0.18; kutu(G, 0.050, 0.034, 0.020, B.SIYAH, x, 1.283, z, -0.06, x * 1.6, 0); kutu(G, 0.044, 0.006, 0.024, B.TABAN, x, 1.300, z, -0.06, x * 1.6, 0); hort(G, [[x - 0.02, 1.266, z + 0.026], [x, 1.310, z + 0.018], [x + 0.02, 1.266, z + 0.026]], 0.0022, B.KAYIS, 10); kutu(G, 0.012, 0.024, 0.006, B.KAYIS, x, 1.222, z + 0.026, 0, x * 1.6, 0); }
    /* göğüs: harita cebi, arma, isimlik */ kutu(G, 0.115, 0.052, 0.018, B.YELEK2, 0.024, 1.366, 0.150, -0.10); kutu(G, 0.105, 0.006, 0.006, B.KAYIS, 0.024, 1.384, 0.160, -0.10); kutu(G, 0.044, 0.028, 0.005, B.ARMA, -0.074, 1.372, 0.152, -0.12, -0.12); kutu(G, 0.016, 0.012, 0.004, B.METAL, -0.074, 1.372, 0.156, -0.12, -0.12);
    /* omuz askıları: ped, toka, turnike, su hortumu */ cift((s) => { for (let i = 0; i < 4; i++) { const u = i / 3; kutu(G, 0.046, 0.030, 0.016, B.YELEK2, s * (0.096 + u * 0.004), 1.435 + Math.sin(u * Math.PI * 0.55) * 0.083, 0.112 - u * 0.105, -0.35 - u * 1.05); } kutu(G, 0.034, 0.022, 0.010, B.SIYAH, s * 0.094, 1.418, 0.128, -0.2); for (const y of [1.165, 1.215]) { kutu(G, 0.016, 0.026, 0.052, B.SIYAH, s * 0.182, y, 0.055); } });
    sil(G, 0.0115, 0.066, B.TABAN, -0.103, 1.452, 0.110, 0, 0, Math.PI / 2 + 0.1); sil(G, 0.0128, 0.010, B.KAYIS, -0.103, 1.452, 0.110, 0, 0, Math.PI / 2 + 0.1); hort(G, [[0.112, 1.31, 0.128], [0.120, 1.40, 0.128], [0.116, 1.475, 0.068], [0.106, 1.525, -0.04], [0.085, 1.47, -0.15]], 0.0062, B.SIYAH);
    /* telsiz: gövde, düğmeler, anten, bas-konuş kablosu */ kutu(G, 0.040, 0.115, 0.034, B.SIYAH, 0.182, 1.245, 0.062, 0, 0.5); for (const q of [-0.009, 0.009]) sil(G, 0.0062, 0.018, B.TABAN, 0.182 + q, 1.312, 0.062 - q * 0.5); sil(G, 0.0036, 0.30, B.SIYAH, 0.196, 1.452, 0.028, -0.22, 0, -0.06, 0.0018); hort(G, [[0.178, 1.31, 0.07], [0.15, 1.36, 0.13], [0.10, 1.40, 0.142], [0.082, 1.35, 0.15]], 0.0025, B.SIYAH, 14); kutu(G, 0.026, 0.034, 0.016, B.SIYAH, 0.080, 1.335, 0.158);
    /* yan ve sırt: ilk yardım, el bombaları, çanta kayışları */ kutu(G, 0.052, 0.085, 0.062, B.YELEK2, -0.196, 1.195, -0.004, 0, Math.PI / 2); kutu(G, 0.026, 0.026, 0.004, B.ARMA, -0.222, 1.21, -0.004, 0, -Math.PI / 2); for (const z of [0.075, 0.118]) { sil(G, 0.0175, 0.052, B.KASK, 0.150 - (z - 0.075) * 0.7, 1.125, z, 0, 0, 0, 0.0165); sil(G, 0.007, 0.018, B.METAL, 0.150 - (z - 0.075) * 0.7, 1.160, z); }
    const c = tip === 'agir' ? 1.3 : 1; cift((s) => { kutu(G, 0.018, 0.22 * c, 0.008, B.KAYIS, s * 0.062 * c, 1.285, -0.238 * c + (c > 1 ? 0.03 : 0)); kutu(G, 0.026, 0.018, 0.012, B.SIYAH, s * 0.062 * c, 1.33, -0.242 * c + (c > 1 ? 0.03 : 0)); }); kutu(G, 0.05, 0.016, 0.02, B.KAYIS, 0, 1.445 + (c - 1) * 0.13, -0.19);
  }
  if (tip === 'hucum') { for (const x of [-0.086, 0, 0.086]) { const z = 0.147 - Math.abs(x) * 0.18; kutu(G, 0.044, 0.030, 0.020, B.SIYAH, x, 1.312, z, -0.05, x * 1.5); kutu(G, 0.010, 0.040, 0.007, B.KAYIS, x, 1.262, z + 0.026, 0, x * 1.5); sil(G, 0.005, 0.007, B.METAL, x, 1.245, z + 0.030, Math.PI / 2); } cift((s) => kutu(G, 0.024, 0.030, 0.008, B.METAL, s * 0.094, 1.36, 0.108, -0.2)); sil(G, 0.0175, 0.052, B.KASK, 0.156, 1.215, 0.072); sil(G, 0.007, 0.018, B.METAL, 0.156, 1.25, 0.072); }
  if (!kaba || tip !== 'bomba') { /* dik yaka */ const g = new THREE.LatheGeometry([[0.094, -0.022], [0.0845, 0.002], [0.0775, 0.028], [0.0725, 0.0315], [0.069, 0.027], [0.070, 0]].map(([r, y]) => new THREE.Vector2(r, y)), kaba ? 12 : 24, 0.32, Math.PI * 2 - 0.64); g.scale(0.98, 1, 1.02); at(G, g, B.UST, 0, 1.527, -0.016, 0.24); }
  if (tip === 'hafif') { cift((s) => { sil(G, 0.0062, 0.006, B.METAL, s * 0.1, 1.034, 0.142, Math.PI / 2); kutu(G, 0.020, 0.026, 0.007, B.METAL, s * 0.086, 1.20, 0.122, -0.05); kutu(G, 0.048, 0.010, 0.006, B.METAL, s * 0.176, 1.492, -0.012, 0, 0, s * -0.42); }); for (let i = 0; i < 5; i++) sil(G, 0.0055, 0.004, B.SIYAH, 0, 1.42 - i * 0.082, 0.124 - Math.abs(1.3 - (1.42 - i * 0.082)) * 0.09, Math.PI / 2); kutu(G, 0.05, 0.013, 0.004, B.ARMA, 0.075, 1.408, 0.121, -0.12); }
  /* kemer: arka ve yan kütükler, atık şarjör torbası */ if (zirh || tip === 'hucum') { kutu(G, 0.062, 0.070, 0.036, B.YELEK2, -0.126, 0.992, -0.092, 0, 2.4); kutu(G, 0.075, 0.095, 0.050, B.YELEK2, -0.176, 0.955, 0.012, 0, Math.PI / 2, 0.05); kutu(G, 0.070, 0.050, 0.030, B.YELEK2, 0.0, 1.0, -0.132, 0, Math.PI); }
  /* sağ uyluk: tabanca kılıfı */ if (zirh) { kutu(BC, 0.082, 0.120, 0.014, B.SIYAH, 0.196, 0.745, 0.012, 0, Math.PI / 2); kutu(BC, 0.044, 0.135, 0.030, B.SIYAH, 0.212, 0.735, 0.016, 0.10, Math.PI / 2); kutu(BC, 0.030, 0.070, 0.026, B.TABAN, 0.214, 0.822, -0.012, 0, Math.PI / 2, 0.38); for (const y of [0.70, 0.785]) { const t = new THREE.TorusGeometry(0.090, 0.0065, kaba ? 4 : 6, kaba ? 12 : 22); t.scale(1, 1, 2.0); at(BC, t, B.KAYIS, 0.099, y, 0.003, Math.PI / 2); } }
  return { G, BC };
}
/** Bot: dil, çapraz bağcık, kuşgözü, burun ve topuk kapağı, dişli taban. */
function botEkleri(s) {
  const L = [], X = s * ISKELET.kalcaX, tup = (P, r, b, n = 6) => L.push(parca(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), n, r, 5), b)), kt = (g, h, d, b, x, y, z, rx = 0, ry = 0) => L.push(parca(new THREE.BoxGeometry(g, h, d), b, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(1, 1, 1))));
  /* boğazdan buruna inen ön çizgi */ const on = (t) => (t < 0.62 ? [0.232 - t / 0.62 * 0.122, 0.0425 + t * 0.010] : [0.110 - (t - 0.62) / 0.38 * 0.026, 0.0487 + (t - 0.62) / 0.38 * 0.046]);
  for (let i = 0; i < 8; i++) { const [y, z] = on(i / 7), [y2, z2] = on(Math.min(1, (i + 1) / 7)), w = 0.017 + i * 0.0006; if (i < 7) for (const q of [1, -1]) tup([[X - q * w, y, z - 0.006], [X, (y + y2) / 2, (z + z2) / 2 + 0.0055], [X + q * w, y2, z2 - 0.006]], 0.0019, B.TABAN); for (const q of [1, -1]) kt(0.006, 0.006, 0.004, B.METAL, X + q * (w + 0.002), y, z - 0.0055, i > 4 ? -0.9 : 0, q * 0.5); }
  for (const q of [1, -1]) tup([[X, 0.236, 0.047], [X + q * 0.016, 0.243, 0.050], [X + q * 0.022, 0.226, 0.046], [X + q * 0.006, 0.222, 0.049]], 0.0018, B.TABAN, 9);
  /* taban dişleri */ for (let i = 0; i < 9; i++) for (const q of [1, -1]) { const z = -0.070 + i * 0.0275, g = 0.0405 - Math.max(0, z - 0.09) * 0.34 - Math.max(0, -0.045 - z) * 0.3; kt(0.012, 0.016, 0.017, B.TABAN, X + q * g, 0.0005, z); }
  return L;
}
/** Başta taşınanlar: kask donanımı, arazi şapkasının siperi, balistik gözlük. */
function basEkleri(baslik, ozellik, kaba) {
  const L = [], Q = new THREE.Quaternion(), E = new THREE.Euler(), at = (g, b, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => L.push(parca(g, b, new THREE.Matrix4().compose(new THREE.Vector3(x, y + KD, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)))), kt = (g, h, d) => new THREE.BoxGeometry(g, h, d), n = kaba ? 10 : 20;
  if (baslik === 'bonnie') { /* siper: iki yüzlü dalgalı halka, dikiş halkaları */
    const no = kaba ? 20 : 44, yz = (e, u) => { const r = 0.082 + u * 0.070, x = Math.sin(e) * r * 0.95, z = Math.cos(e) * r * 1.06 - 0.014, y = 1.7255 - u * (0.0215 + 0.0125 * Math.cos(e * 2)) + u * u * 0.0045 * Math.sin(e * 5 + 0.7) + u * u * 0.003 * Math.sin(e * 9); return [x, y, z]; };
    const hal = (k) => yuzeyAg(no, kaba ? 2 : 5, (a, v) => { const [x, y, z] = yz(a * Math.PI * 2, v); return [x, y + KD + k * 0.0021, z]; }, B.KASK, k > 0); L.push(hal(1), hal(-1)); L.push(yuzeyAg(no, 2, (a, v) => { const [x, y, z] = yz(a * Math.PI * 2, 1), t = v * Math.PI; return [x * (1 + 0.012 * Math.sin(t)), y + KD + 0.0026 * Math.cos(t), (z + 0.014) * (1 + 0.012 * Math.sin(t)) - 0.014]; }, B.YELEK2, true)); if (!kaba) for (let i = 0; i < 9; i++) { const e = i / 9 * Math.PI * 2 + 0.2; at(kt(0.006, 0.019, 0.005), B.KASK, Math.sin(e) * 0.0915, 1.734, Math.cos(e) * 0.1090 - 0.014, 0, e); }
  }
  if (baslik === 'kask') {
    cift((s) => { /* kulaklık */ at(new THREE.CylinderGeometry(0.0285, 0.0335, 0.026, n), B.SIYAH, s * 0.092, 1.662, -0.006, 0, 0, s * -Math.PI / 2, 1, 1, 1.22); at(new THREE.TorusGeometry(0.029, 0.0065, 6, n), B.TABAN, s * 0.081, 1.662, -0.006, 0, Math.PI / 2, 0, 1.2, 1, 1); at(kt(0.008, 0.026, 0.030), B.KASK, s * 0.107, 1.664, -0.006); at(kt(0.006, 0.05, 0.008), B.SIYAH, s * 0.104, 1.702, -0.006, 0, 0, s * 0.12); /* yan ray vidaları */ for (const z of [-0.045, 0.036]) at(new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 6), B.METAL, s * 0.1155, 1.722, z, 0, 0, Math.PI / 2); });
    L.push(parca(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.094, 1.648, 0.016], [-0.088, 1.618, 0.058], [-0.062, 1.603, 0.090], [-0.030, 1.603, 0.106]].map(([x, y, z]) => new THREE.Vector3(x, y + KD, z))), kaba ? 6 : 14, 0.0024, 5), B.SIYAH)); at(new THREE.SphereGeometry(0.0082, 8, 6), B.TABAN, -0.026, 1.603, 0.106, 0, 0, 0, 1.5, 1, 0.9);
    /* dürbün ayağı, pil kutusu, ışık çubuğu, kılıf lastiği */ at(kt(0.034, 0.044, 0.010), B.SIYAH, 0, 1.762, 0.1235, -0.42); at(kt(0.020, 0.018, 0.022), B.SIYAH, 0, 1.777, 0.131, -0.42); at(kt(0.052, 0.034, 0.024), B.YELEK2, 0, 1.752, -0.142, 0.42); at(kt(0.030, 0.012, 0.020), B.SIYAH, 0, 1.834, -0.03, 0.05); { const t = new THREE.TorusGeometry(1, 0.028, 5, kaba ? 16 : 34); t.scale(0.1135, 0.1345, 0.13); t.rotateX(Math.PI / 2); at(t, B.KAYIS, 0, 1.738, -0.012); }
  }
  if (ozellik.includes('balistik')) {
    /* tek parça sarma cam: çerçeve + lens */ const lens = new THREE.CylinderGeometry(0.0765, 0.0715, 0.041, kaba ? 10 : 22, 1, true, -0.92, 1.84); { /* lens alttan açılır, burun üstünde kesik; üstten alta renk geçişi */ const v = lens.attributes.position; for (let i = 0; i < v.count; i++) if (v.getY(i) < 0) { const x = Math.abs(v.getX(i)); v.setY(i, v.getY(i) + 0.013 * Math.exp(-((x / 0.011) ** 2)) + 0.012 * yumusak(0.040, 0.066, x)); } lens.computeVertexNormals(); } at(lens, B.CAM, 0, 1.6725, 0.0365, 0, 0, 0, 1, 1, 0.98); const ust = new THREE.TorusGeometry(0.0765, 0.0024, 5, kaba ? 10 : 22, 1.86); ust.rotateX(Math.PI / 2); ust.rotateY(-Math.PI / 2 + 0.93); at(ust, B.SIYAH, 0, 1.6935, 0.0365, 0, 0, 0, 1, 1, 0.98); cift((s) => at(kt(0.0032, 0.009, 0.078), B.SIYAH, s * 0.0705, 1.682, 0.045, 0, s * -0.16)); at(kt(0.012, 0.010, 0.010), B.SIYAH, 0, 1.660, 0.110);
  }
  return L;
}

/* ------------------------------------------------------------
   Kemik ağırlıkları
   ------------------------------------------------------------ */
const AGIRLIK = {
  govde: () => [[KEMIK.govde, 1]],
  etek: (x, y) => {
    const t = 0.62 * yumusak(0.95, 0.5, y), s = yumusak(-0.07, 0.07, x);
    return [[KEMIK.govde, 1 - t], [KEMIK.sagKalca, t * s], [KEMIK.solKalca, t * (1 - s)]];
  },
  kafa: (x, y, z) => { const t = yumusak(1.535, 1.6, y + Math.max(0, z) * 0.38); return [[KEMIK.kafa, t], [KEMIK.govde, 1 - t]]; },
  kol: (o, d) => (x, y) => {
    const g = 0.7 * yumusak(0.165, 0.125, Math.abs(x)) * yumusak(1.36, 1.42, y), t = yumusak(1.2, 1.12, y);
    return [[KEMIK.govde, g], [o, (1 - g) * (1 - t)], [d, (1 - g) * t]];
  },
  el: (d, e) => (x, y) => { const t = yumusak(0.905, 0.88, y); return [[d, 1 - t], [e, t]]; },
  bacak: (k, d) => (x, y) => {
    const g = 0.75 * yumusak(0.83, 0.94, y), t = yumusak(0.5, 0.39, y);
    return [[KEMIK.govde, g], [k, (1 - g) * (1 - t)], [d, (1 - g) * t]];
  }
};

const AGLAR = new Map();
function ag(anahtar, uret) {
  let a = AGLAR.get(anahtar);
  if (!a) { a = uret(); AGLAR.set(anahtar, a); }
  return a;
}

/* ------------------------------------------------------------
   Kalıplar: hangi kıyafet hangi parçalardan oluşur
   ------------------------------------------------------------ */
const KALIPLAR = {
  zirh:       { govde: 'zirh', kol: 'zirhKol', bacak: 'zirhBacak' },
  agir:       { govde: 'agir', kol: 'zirhKol', bacak: 'zirhBacak' },
  hafif:      { govde: 'hafif', kol: 'duzKol', bacak: 'duzBacak' },
  hucum:      { govde: 'hucum', kol: 'sivaliKol', bacak: 'duzBacak' },
  bomba:      { govde: 'bomba', kol: 'duzKol', bacak: 'duzBacak' },
  sivil:      { govde: 'sivil', kol: 'sivilKol', bacak: 'sivilBacak' },
  sivilYelek: { govde: 'sivilYelek', kol: 'sivaliKol', bacak: 'sivilBacak' },
  sivilKadin: { govde: 'sivilKadin', kol: 'kadinKol', bacak: 'sivilBacak' },
  sivilEntari: { govde: 'sivilEntari', kol: 'sivilKol', bacak: 'sivilBacak' },
  sivilCocuk: { govde: 'sivilCocuk', kol: 'cocukKol', bacak: 'sivilBacak' }
};

function parcalariTopla(kalip, baslik, yuz, ozellik, lod) {
  const q = KALIPLAR[kalip] ?? KALIPLAR.hafif, kaba = lod === 1 || lod === 2, tl = lod === 3 ? 0 : lod, L = [];
  const ekle = (m, w) => L.push({ m, w });
  ekle(ag(`g|${q.govde}|${lod}`, () => yont(govdeParcalari(q.govde), [-0.27, q.govde === 'sivilKadin' || q.govde === 'sivilEntari' ? 0.12 : 0.74, -0.33, 0.27, 1.6, 0.24], IZGARA.govde[lod], { boya: GOVDE_BOYA[q.govde] })),
    q.govde === 'sivilKadin' || q.govde === 'sivilEntari' ? AGIRLIK.etek : AGIRLIK.govde);
  const eldiven = eldivenli(kalip, ozellik), kol = ag(`k|${q.kol}|${eldiven}|${lod}`, () => yont(kolParcalari(q.kol, eldiven), [0.09, 0.84, -0.11, 0.3, 1.55, 0.11], IZGARA.kol[lod]));
  ekle(kol, AGIRLIK.kol(KEMIK.sagOmuz, KEMIK.sagDirsek));
  ekle(ag(`ka|${q.kol}|${eldiven}|${lod}`, () => aynala(kol)), AGIRLIK.kol(KEMIK.solOmuz, KEMIK.solDirsek));
  const el = ag(`e|${eldiven}|${lod}`, () => yont(elParcalari(eldiven), [0.08, 0.7, -0.07, 0.26, 0.93, 0.09], IZGARA.el[lod]));
  ekle(el, AGIRLIK.el(KEMIK.sagDirsek, KEMIK.sagEl));
  ekle(ag(`ea|${eldiven}|${lod}`, () => aynala(el)), AGIRLIK.el(KEMIK.solDirsek, KEMIK.solEl));
  const bacak = ag(`b|${q.bacak}|${lod}`, () => yont(bacakParcalari(q.bacak), [-0.03, -0.05, -0.18, 0.24, 1.01, 0.22], IZGARA.bacak[lod]));
  ekle(bacak, AGIRLIK.bacak(KEMIK.sagKalca, KEMIK.sagDiz));
  ekle(ag(`ba|${q.bacak}|${lod}`, () => aynala(bacak)), AGIRLIK.bacak(KEMIK.solKalca, KEMIK.solDiz));
  /* Kafa yontusu yalnız kendisini ilgilendiren özelliklerle anılır;
     önlük ya da gözlük için yeniden yontulmaz. */
  const ko = ['kadin', 'cocuk', 'maske', 'atki'].filter((x) => ozellik.includes(x)).join(' ');
  /* Yüz bir kez yontulur, her başlık onu paylaşır; başlık ayrı ağdır. */
  const yt = yuzTanimi(yuz, ko), yk = ko.includes('cocuk') ? 'c' : ko.includes('kadin') ? 'k' : yuz >= 1000 ? (yuz - 1000) % 10 : yuz, ykk = yuz >= 1000 && yk !== 'k' ? `${yk}k${Math.floor((yuz - 1000) / 10) % 10}` : yk, sacli = baslik === 'yok' && !ko.includes('kadin'), kodlu = (m) => L.push({ m, w: AGIRLIK.kafa, yuz: yt });
  kodlu(ag(`y|${yk}|${sacli}|${lod}`, () => yont(yuzYontusu(yt, sacli), [-0.11, 1.44, -0.13, 0.11, 1.82, 0.125], IZGARA.yuz[lod])));
  if (lod !== 2) for (const e of ag(`ye|${ykk}|${tl}`, () => yuzParcalari(yt, { kaba: kaba }))) kodlu(e);
  { const bas = basParcalari(baslik, ko); if (bas.length) ekle(ag(`h|${baslik}|${ko}|${lod}`, () => yont(bas, [-0.18, ko.includes('atki') ? 1.33 : 1.42, -0.19, 0.18, 1.9, 0.18], IZGARA.bas[lod])), AGIRLIK.kafa); }
  if (lod !== 2 && ozellik.includes('gozluk')) for (const e of gozlukParcalari(ozellik, kaba)) ekle(e, AGIRLIK.kafa);
  if (lod !== 2 && !q.govde.startsWith('sivil')) {
    const T = ag(`t|${q.govde}|${tl}`, () => techizatEkleri(q.govde, kaba)); for (const e of T.G) ekle(e, AGIRLIK.govde); for (const e of T.BC) ekle(e, AGIRLIK.bacak(KEMIK.sagKalca, KEMIK.sagDiz));
    if (!kaba) for (const s of [1, -1]) for (const e of ag(`bt|${s}`, () => botEkleri(s))) ekle(e, s > 0 ? AGIRLIK.bacak(KEMIK.sagKalca, KEMIK.sagDiz) : AGIRLIK.bacak(KEMIK.solKalca, KEMIK.solDiz));
  }
  if (lod !== 2 && (baslik === 'kask' || baslik === 'bonnie' || ozellik.includes('balistik'))) for (const e of basEkleri(baslik, ozellik, kaba)) ekle(e, AGIRLIK.kafa);
  if (lod !== 2 && q.govde.startsWith('sivil')) {
    const G = L[0].m, on = ozellik.includes('onluk');
    for (const e of ag(`x|${q.govde}|${on}|${lod}`, () => giysiEkleri(q.govde, on ? 'onluk' : '', G))) ekle(e, AGIRLIK.etek);
  }
  return L;
}

/* ------------------------------------------------------------
   Kalıp geometrisi: konum/normal/ağırlık paylaşılır,
   yalnız renk dizisi türe özeldir.
   ------------------------------------------------------------ */
const eldivenli = (kalip, ozellik) => !/ciplakEl/.test(ozellik ?? '') && ((KALIPLAR[kalip] ?? KALIPLAR.hafif).kol === 'zirhKol' || /eldivenli/.test(ozellik ?? ''));
const EL_GEO = new Map();
/** Belirli bir biçimde duran tek el; ön kolun ucuna, bileğin yerine takılır (bilek orijinde). */
export function elGeometrisi(t, bicim, sol = false, lod = 0) {
  const eld = eldivenli(t.kalip, t.ozellik), r = t.renkler, sv = t.kalip.startsWith('sivil'), an = [bicim, sol, lod, eld, sv, eld ? r.eldiven : r.bas, r.kayis].join('|'); let g = EL_GEO.get(an); if (g) return g;
  const h = ag(`eb|${bicim}|${eld}|${lod}`, () => yont(elParcalari(eld, bicim), [0.08, 0.66, -0.07, 0.26, 0.93, 0.09], IZGARA.el[lod])), m = sol ? ag(`eba|${bicim}|${eld}|${lod}`, () => aynala(h)) : h, n = m.pos.length / 3, pal = paletYap(r, sv), P = new Float32Array(m.pos), R = new Uint8Array(n * 3), Y = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { P[i * 3] -= sol ? -ISKELET.omuzX : ISKELET.omuzX; P[i * 3 + 1] -= 0.89; const c = pal[m.bol[i]], a = m.bol[i] === B.TEN ? 0.5 + m.ao[i] * 0.5 : m.ao[i]; R[i * 3] = Math.min(255, c.r * a * 255); R[i * 3 + 1] = Math.min(255, c.g * a * 255); R[i * 3 + 2] = Math.min(255, c.b * a * 255); Y[i * 2 + 1] = YUZEY[m.bol[i]][1]; }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(m.nor), 3)); g.setAttribute('color', new THREE.BufferAttribute(R, 3, true)); g.setAttribute('aYuzey', new THREE.BufferAttribute(Y, 2)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(m.ind) : new Uint16Array(m.ind), 1)); g.computeBoundingSphere(); EL_GEO.set(an, g); return g;
}
const TASLAKLAR = new Map();
function taslak(kalip, baslik, yuz, ozellik, desen, lod, gri = 0) {
  const anahtar = [kalip, baslik, yuz, ozellik, desen, lod, gri].join('|');
  let t = TASLAKLAR.get(anahtar);
  if (t) return t;
  const L = parcalariTopla(kalip, baslik, yuz, ozellik, lod);
  let n = 0, m = 0;
  for (const { m: a } of L) { n += a.pos.length / 3; m += a.ind.length; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), bol = new Uint8Array(n), ao = new Float32Array(n);
  const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), yz = new Float32Array(n * 2);
  const ind = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  const erkek = !/kadin|cocuk/.test(ozellik ?? ''), kisaSac = erkek && ['kask', 'bere', 'askerBere', 'kasket', 'takke', 'bonnie'].includes(baslik) ? 1 : 0, asker = !kalip.startsWith('sivil') ? 1 : 0;
  let o = 0, q = 0;
  for (const { m: a, w, yuz: yt } of L) {
    const c = a.pos.length / 3, kod = yt ? -(1 + yt.kil + 8 * yt.gz + 32 * ((kisaSac || baslik === 'kel' ? 1 : 0) + 2 * gri + 4 * asker + 8 * (baslik === 'yok' && !/kadin/.test(ozellik ?? '') ? 1 : 0) + 16 * (a.kulak ? 1 : 0))) : 0;
    pos.set(a.pos, o * 3); nor.set(a.nor, o * 3); bol.set(a.bol, o); ao.set(a.ao, o);
    for (let i = 0; i < c; i++) {
      const g = w(a.pos[i * 3], a.pos[i * 3 + 1], a.pos[i * 3 + 2]), k = (o + i) * 4;
      for (let j = 0; j < g.length; j++) { si[k + j] = g[j][0]; sw[k + j] = Math.round(g[j][1] * 255); }
      const y = YUZEY[a.bol[i]];
      if (kod) { yz[(o + i) * 2] = kod; yz[(o + i) * 2 + 1] = y[1]; continue; }
      yz[(o + i) * 2] = desen === 'tam' || (desen === 'alt' && a.bol[i] === B.ALT) ? y[0] : 0; yz[(o + i) * 2 + 1] = a.bol[i] === B.YELEK && kalip.startsWith('sivil') ? 0.95 : y[1];
    }
    for (let i = 0; i < a.ind.length; i++) ind[q++] = a.ind[i] + o;
    o += c;
  }
  t = {
    n, bol, ao,
    nitelik: {
      position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 3),
      skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true),
      aYuzey: new THREE.BufferAttribute(yz, 2)
    },
    ind: new THREE.BufferAttribute(ind, 1)
  };
  TASLAKLAR.set(anahtar, t);
  return t;
}

function paletYap(r, sivil) {
  const ten = new THREE.Color(r.bas), c = (h) => new THREE.Color(h);
  /* üniforma: gün ışığında solmuş bez; koyu ve doygun yeşil oyuncak asker gibi duruyordu */
  const bez = (h, k = 1.34) => { const q = c(h); if (sivil) return q; const l = q.r * 0.3 + q.g * 0.59 + q.b * 0.11; return q.lerp(new THREE.Color(l * 1.06, l, l * 0.84), 0.30).multiplyScalar(k); };
  /* siyaha yakın teçhizat gölgede leke gibi duruyordu: tozlu bez tonuna çekilir */
  const koyuAc = (q) => (sivil ? q : q.lerp(c('#75765f'), 0.20 * Math.max(0, 1 - (q.r + q.g + q.b) / 0.45)));
  return {
    [B.TEN]: ten, [B.UST]: bez(r.ust), [B.ALT]: bez(r.alt), [B.YELEK]: koyuAc(bez(r.yelek, 1.2)), [B.YELEK2]: koyuAc(bez(r.yelek, 0.95)),
    [B.KAYIS]: c(r.kayis ?? '#26251d'), [B.BOT]: c(r.bot ?? (sivil ? '#2a2119' : '#201b15')), [B.TABAN]: c('#0f0e0c'),
    [B.METAL]: c('#8a7a4e'), [B.ELDIVEN]: c(r.eldiven ?? '#2f3127'), [B.SARGI]: c(r.sargi ?? '#7b735c'),
    [B.SAC]: c(r.sac ?? '#19130e'), [B.KASK]: bez(r.kask ?? r.ust), [B.KIRMIZI]: c('#7a2a1c'), [B.GOZ]: c('#8d857a'),
    [B.IRIS]: c('#1c120b'), [B.MASKE]: c(r.maske ?? '#1b1c1e'), [B.DUDAK]: ten.clone().multiply(c('#e6b3aa')),
    [B.SIYAH]: c('#141516'), [B.ORTU]: c(r.ortu ?? '#7a5a60'), [B.BERE]: c(r.bere ?? r.yelek),
    [B.GOMLEK]: c(r.gomlek ?? '#cfc7b6'), [B.ONLUK]: c(r.onluk ?? '#e4ded0'), [B.AGIZ]: ten.clone().multiplyScalar(0.3),
    [B.CAM]: c(r.cam ?? '#2a3230'), [B.ARMA]: c(r.arma ?? '#6e191b')
  };
}

const GEOMETRILER = new Map();
/**
 * Türün boyanmış geometrisi.
 * @param {{kalip,baslik,yuz,ozellik,renkler}} t
 * @param {number} lod 0 yakın · 1 orta · 2 uzak
 */
export function bedenGeometrisi(t, lod = 0) {
  const r = t.renkler;
  const anahtar = [t.kalip, t.baslik, t.yuz, t.ozellik, t.desen, lod, JSON.stringify(r)].join('|');
  let g = GEOMETRILER.get(anahtar);
  if (g) return g;
  const sac = new THREE.Color(r.sac ?? '#19130e'), gri = sac.r + sac.g + sac.b > 0.55 ? 1 : 0;
  const s = taslak(t.kalip, t.baslik, t.yuz, t.ozellik, t.desen, lod, gri), renk = new Uint8Array(s.n * 3), palet = paletYap(r, t.kalip.startsWith('sivil'));
  for (let i = 0; i < s.n; i++) {
    const c = palet[s.bol[i]], a = s.bol[i] === B.TEN ? 0.5 + s.ao[i] * 0.5 : s.ao[i];
    renk[i * 3] = Math.min(255, c.r * a * 255); renk[i * 3 + 1] = Math.min(255, c.g * a * 255); renk[i * 3 + 2] = Math.min(255, c.b * a * 255);
  }
  g = new THREE.BufferGeometry();
  for (const [ad, n] of Object.entries(s.nitelik)) g.setAttribute(ad, n);
  g.setAttribute('color', new THREE.BufferAttribute(renk, 3, true));
  g.setIndex(s.ind);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.5);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.6, 0, -0.6), new THREE.Vector3(0.6, 1.95, 0.9));
  GEOMETRILER.set(anahtar, g);
  return g;
}

/* Ton varyantları: birbirine benzer ama aynı olmayan altı üniforma. */
const TONLAR = [0xffffff, 0xf2ead8, 0xe6eadc, 0xd8d2c4, 0xfff6e6, 0xdfe4ea];
export const TON_SAYISI = TONLAR.length;
const MALZEMELER = [];
export function bedenMalzemesi(ton = 0) {
  return MALZEMELER[ton] ?? (MALZEMELER[ton] = bedenYuzeyi(new THREE.MeshStandardMaterial({
    color: TONLAR[ton], vertexColors: true, roughness: 0.9, metalness: 0, emissive: ISI ? 0xffffff : 0x000000, emissiveIntensity: ISI
  }), !!ayarlar.sade));
}
let ISI = 0;
/** Isıl kamera: canlılar parlar. */
export function bedenIsisi(v) { ISI = v; for (const m of MALZEMELER) if (m) { m.emissive.setHex(v ? 0xffffff : 0); m.emissiveIntensity = v; } }

/**
 * Yükleme ekranında bütün kalıpları önceden yontar. Pahalı olan
 * yontmadır; parçalar hazır olunca bir karakterin geometrisini
 * birleştirmek 1-3 ms sürer, oyun içinde takılma yapmaz.
 */
export function* bedenleriHazirla(turler) {
  const gorulen = new Set();
  for (const t of turler) {
    const a = [t.kalip, t.baslik, t.yuz, t.ozellik].join('|');
    if (gorulen.has(a)) continue;
    gorulen.add(a);
    for (let lod = 0; lod < BEDEN_LOD; lod++) parcalariTopla(t.kalip, t.baslik, t.yuz, t.ozellik, lod);
    yield;
  }
}

export function bedenleriBosalt() {
  for (const g of GEOMETRILER.values()) g.dispose();
  for (const m of MALZEMELER) m?.dispose();
  GEOMETRILER.clear(); TASLAKLAR.clear(); AGLAR.clear(); MALZEMELER.length = 0;
}

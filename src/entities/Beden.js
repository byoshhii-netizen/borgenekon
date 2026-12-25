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

/* Bölgeler: renk ve yüzey tipi köşe başına buradan boyanır. */
const B = {
  TEN: 0, UST: 1, ALT: 2, YELEK: 3, YELEK2: 4, KAYIS: 5, BOT: 6, TABAN: 7, METAL: 8,
  ELDIVEN: 9, SARGI: 10, SAC: 11, KASK: 12, KIRMIZI: 13, GOZ: 14, IRIS: 15, MASKE: 16,
  DUDAK: 17, SIYAH: 18, ORTU: 19, BERE: 20, GOMLEK: 21, ONLUK: 22, AGIZ: 23, CAM: 24, ARMA: 25
};
/* bölge -> [kamuflaj payı, pürüz] */
const YUZEY = {
  [B.TEN]: [0, 0.62], [B.UST]: [1, 0.95], [B.ALT]: [1, 0.95], [B.YELEK]: [0, 0.9], [B.YELEK2]: [0, 0.92],
  [B.KAYIS]: [0, 0.88], [B.BOT]: [0, 0.6], [B.TABAN]: [0, 0.9], [B.METAL]: [0, 0.4], [B.ELDIVEN]: [0, 0.86],
  [B.SARGI]: [0, 0.97], [B.SAC]: [0, 0.85], [B.KASK]: [1, 0.86], [B.KIRMIZI]: [0, 0.8], [B.GOZ]: [0, 0.25],
  [B.IRIS]: [0, 0.15], [B.MASKE]: [0, 0.95], [B.DUDAK]: [0, 0.55], [B.SIYAH]: [0, 0.55], [B.ORTU]: [0, 0.95], [B.BERE]: [0, 0.95],
  [B.GOMLEK]: [0, 0.94], [B.ONLUK]: [0, 0.96], [B.AGIZ]: [0, 0.8], [B.CAM]: [0, 0.08], [B.ARMA]: [0, 0.8]
};

/* Yakın / orta / uzak ayrıntı: hücre boyu çarpanı */
const AYRINTI = [1, 1.75, 3.1];
export const BEDEN_LOD = AYRINTI.length;

const kr = (f, g = 0.0035, s = 62) => S.kirisik(f, g, s);
const cift = (fn) => { fn(1); fn(-1); };

/* ------------------------------------------------------------
   GÖVDE
   ------------------------------------------------------------ */
function govdeParcalari(tip) {
  const p = [];
  const ek = (f, k, b, x) => p.push({ f, k, b, ...x });
  const sivil = tip.startsWith('sivil'), kadin = tip === 'sivilKadin', cocuk = tip === 'sivilCocuk';
  const en = kadin ? 0.88 : cocuk ? 0.86 : 1;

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
    const et = kr(S.kapsul(0, 0.95, 0, 0, 0.3, 0, 0.168, 0.205), 0.006, 30);
    ek((a, b, c) => Math.max(et(a, b, c * (1.32 - 0.3 * yumusak(0.95, 0.3, b))), 0.27 - b), 0.04, B.UST);
    ek(S.elips(0, 1.33, 0.07, 0.115, 0.06, 0.05), 0.04, B.UST);
  } else {
    /* ceket eteği, kalça */
    ek(kr(S.elips(0, sivil ? 0.95 : 0.965, -0.002, 0.162 * en, sivil ? 0.115 : 0.088, 0.124), 0.004, 52), 0.045, B.UST);
    ek(S.elips(0, 0.885, -0.006, 0.138 * en, 0.09, 0.102), 0.012, B.ALT);
    if (sivil) ek((a, b, c) => Math.max(S.elips(0, 0.96, -0.002, 0.196 * en, 0.26, 0.136)(a, b, c), 0.865 - b), 0.05, B.UST);
  }
  /* yaka: sivilde gömlek yakası, askerde ceketin kendi yakası */
  const yk = sivil && !cocuk ? B.GOMLEK : B.UST;
  ek(S.don(S.bant(0, 1.525, -0.006, 0.066, 0.068, 0.017, 0.007), 0, 1.525, 0, 0.18), 0.008, yk);
  if (yk === B.UST) cift((s) => ek(S.kapsul(s * 0.042, 1.515, 0.058, 0, 1.475, 0.072, 0.013), 0.008, B.UST));

  if (!sivil) {
    /* kemer, toka, kılıf */
    ek(S.bant(0, 1.005, -0.001, 0.157, 0.119, 0.02, 0.005), 0.003, B.KAYIS);
    ek(S.kutu(0, 1.005, 0.126, 0.026, 0.019, 0.007, 0.004), 0.002, B.METAL);
  } else if (tip === 'sivil') {
    /* düğme, yaka ve cep giysiEkleri'nde */
  } else if (tip === 'sivilYelek') {
    ek(S.elips(0, 1.24, 0.0, 0.176, 0.21, 0.126), 0.004, B.YELEK);
    cift((s) => ek(S.kapsul(s * 0.1, 1.4, 0.09, s * 0.105, 1.485, -0.02, 0.022), 0.02, B.YELEK));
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

/* Kol: +X tarafı yontulur, diğeri aynalanır. */
function kolParcalari(tip) {
  const p = [], ek = (f, k, b) => p.push({ f, k, b });
  const x = ISKELET.omuzX, sivri = tip === 'sivilKol';
  const sivali = tip === 'sivaliKol', el = tip === 'zirhKol' ? B.ELDIVEN : B.TEN;
  ek(S.elips(x - 0.018, 1.42, -0.008, 0.057, 0.06, 0.06), 0.035, B.UST);
  ek(kr(S.kapsul(x, 1.405, -0.004, x + 0.006, 1.17, 0, 0.0515, 0.0445), 0.0036, 61), 0.035, B.UST);
  if (sivali) {
    ek(S.kapsul(x + 0.004, 1.17, 0, x + 0.003, 0.915, 0, 0.043, 0.029), 0.018, B.TEN);
    ek(kr(S.bant(x + 0.004, 1.13, 0, 0.05, 0.05, 0.022, 0.008), 0.003, 90), 0.008, B.UST);
  } else {
    ek(kr(S.kapsul(x + 0.004, 1.17, 0, x + 0.003, 0.935, 0, 0.0455, 0.035), 0.0034, 83), 0.02, B.UST);
    ek(S.bant(x + 0.003, 0.925, 0, 0.034, 0.036, 0.014, 0.005), 0.004, B.UST);
  }
  if (tip === 'zirhKol') {
    ek(S.elips(x + 0.006, 1.165, -0.03, 0.044, 0.055, 0.034), 0.006, B.KAYIS);        // dirseklik
    ek(S.kutu(x + 0.058, 1.36, -0.004, 0.01, 0.042, 0.04, 0.007), 0.004, B.UST);      // kol cebi
  }
  if (sivri) ek(S.elips(x + 0.004, 1.16, 0, 0.05, 0.05, 0.05), 0.02, B.UST);
  /* bilek */
  ek(S.kapsul(x + 0.003, 0.93, 0, x + 0.003, 0.885, 0, 0.026, 0.024), 0.01, el);
  if (el === B.ELDIVEN) ek(S.bant(x + 0.003, 0.9, 0, 0.027, 0.031, 0.013, 0.004), 0.003, B.KAYIS);
  return p;
}

/* El: yarı kapalı, avuç içe (-X) bakar, parmaklar -Y'den içe kıvrılır. */
function elParcalari(eldiven) {
  const p = [], b = eldiven ? B.ELDIVEN : B.TEN, x = ISKELET.omuzX + 0.003, y = 0.89;
  const ek = (f, k = 0.008, r = b) => p.push({ f, k, b: r });
  ek(S.elips(x, y - 0.012, 0, 0.021, 0.034, 0.027), 0.012);
  ek(S.kutu(x, y - 0.052, 0, 0.0135, 0.036, 0.039, 0.012), 0.014);
  if (eldiven) ek(S.kutu(x + 0.013, y - 0.055, 0, 0.005, 0.026, 0.032, 0.004), 0.004, B.KAYIS);
  const boy = [[0.036, 0.04, 0.037, 0.03], [0.026, 0.029, 0.027, 0.021], [0.021, 0.022, 0.021, 0.017]];
  [0.029, 0.0098, -0.0095, -0.028].forEach((z, i) => {
    let a = 0.42, fx = x, fy = y - 0.084;
    for (let t = 0; t < 3; t++) {
      const l = boy[t][i], nx = fx - Math.sin(a) * l, ny = fy - Math.cos(a) * l, r = 0.0098 - i * 0.0004 - t * 0.0007;
      ek(S.kapsul(fx, fy, z, nx, ny, z, r, r * 0.95), 0.004);
      fx = nx; fy = ny; a += 0.92;
    }
  });
  ek(S.kapsul(x - 0.006, y - 0.03, 0.032, x - 0.022, y - 0.056, 0.05, 0.0128, 0.0108), 0.01);
  ek(S.kapsul(x - 0.022, y - 0.056, 0.05, x - 0.045, y - 0.072, 0.045, 0.0106, 0.009), 0.005);
  return p;
}

function bacakParcalari(tip) {
  const p = [], ek = (f, k, b) => p.push({ f, k, b }), x = ISKELET.kalcaX;
  const sivil = tip.startsWith('sivil');
  ek(kr(S.kapsul(x - 0.004, 0.875, 0, x, 0.47, 0.008, 0.088, sivil ? 0.062 : 0.068), 0.003, 47), 0.04, B.ALT);
  ek(S.elips(x - 0.016, 0.89, -0.048, 0.082, 0.082, 0.074), 0.04, B.ALT);
  ek(kr(S.kapsul(x, 0.46, 0.008, x, sivil ? 0.1 : 0.26, -0.008, sivil ? 0.062 : 0.067, 0.058), 0.0036, 57), 0.02, B.ALT);
  if (sivil) {
    ek(S.kapsul(x, 0.13, -0.006, x, 0.06, -0.004, 0.036, 0.036), 0.01, B.SIYAH);
    ek(S.elips(x, 0.035, 0.0, 0.043, 0.042, 0.056), 0.02, B.BOT);
    ek(S.elips(x, 0.026, 0.085, 0.043, 0.034, 0.085), 0.02, B.BOT);
    ek(S.kutu(x, 0.0, 0.045, 0.043, 0.011, 0.118, 0.01), 0.003, B.TABAN);
    return p;
  }
  /* paça bota oturur, kargo cebi */
  ek(kr(S.elips(x, 0.262, -0.01, 0.079, 0.052, 0.083), 0.005, 90), 0.014, B.ALT);
  ek(S.kutu(x + 0.083, 0.665, 0, 0.018, 0.082, 0.064, 0.012), 0.008, B.ALT);
  ek(S.kutu(x + 0.086, 0.738, 0, 0.019, 0.02, 0.068, 0.008), 0.002, B.ALT);
  if (tip === 'zirhBacak') {
    ek(S.elips(x, 0.455, 0.058, 0.054, 0.07, 0.03), 0.006, B.KAYIS);
    ek(S.bant(x, 0.41, 0.004, 0.068, 0.07, 0.008, 0.003), 0.002, B.KAYIS);
  }
  /* bot */
  ek(S.kapsul(x, 0.245, -0.008, x, 0.085, -0.006, 0.053, 0.049), 0.012, B.BOT);
  ek(S.elips(x, 0.055, -0.002, 0.048, 0.058, 0.06), 0.02, B.BOT);
  ek(S.elips(x, 0.042, 0.086, 0.05, 0.045, 0.09), 0.025, B.BOT);
  ek(S.elips(x, 0.036, 0.13, 0.044, 0.035, 0.044), 0.015, B.BOT);
  ek(S.kutu(x, 0.002, 0.052, 0.048, 0.0145, 0.13, 0.012), 0.003, B.TABAN);
  ek(S.kutu(x, 0.008, -0.05, 0.043, 0.021, 0.034, 0.008), 0.003, B.TABAN);
  return p;
}

/* ------------------------------------------------------------
   KAFA — üç yüz × başlık
   ------------------------------------------------------------ */
const YUZLER = [
  { ce: 1.06, bu: 1.08, el: 1.08, yz: 1.02, biyik: 1.1, sakal: 0 },
  { ce: 0.98, bu: 1.2, el: 0.95, yz: 1.05, biyik: 0, sakal: 0 },
  { ce: 1.14, bu: 0.98, el: 1.14, yz: 0.99, biyik: 0.7, sakal: 1 }
];
const KD = 0.008;            // kafanın iskelet yüksekliğine kaydırması

function kafaParcalari(baslik, yuz, ozellik) {
  const q = YUZLER[yuz], p = [], Y = (y) => y + KD;
  const kadin = ozellik.includes('kadin'), cocuk = ozellik.includes('cocuk');
  const ce = kadin ? 0.84 : cocuk ? 0.86 : q.ce, bu = kadin || cocuk ? 0.8 : q.bu, zy = cocuk ? -0.004 : (q.yz - 1) * 0.05;
  const ek = (f, k, b = B.TEN, x) => p.push({ f, k, b, ...x });

  ek(S.elips(0, Y(1.705), -0.014, 0.077, 0.089, 0.092), 0.03);
  ek(S.elips(0, Y(1.652), 0.022, 0.0625, 0.083, 0.061), 0.03);
  ek(S.elips(0, Y(1.604) - zy, 0.03, 0.0465 * ce, 0.034, 0.05), 0.03);
  ek(S.elips(0, Y(1.581) - zy, 0.068, 0.0175 * ce, 0.016, 0.016), 0.025);
  cift((s) => {
    ek(S.kapsul(s * 0.058 * ce, Y(1.632), -0.002, s * 0.03 * ce, Y(1.59) - zy, 0.052, 0.02, 0.014), 0.03);
    ek(S.elips(s * 0.045, Y(1.652), 0.052, 0.0225, 0.0145 * q.el, 0.0205), 0.026);
    ek(S.kapsul(s * 0.010, Y(1.6915), 0.0855, s * 0.047, Y(1.6935), 0.0655, 0.0092, 0.0100), 0.014);
    if (!kadin && !cocuk) { ek(S.kapsul(s * 0.018, Y(1.638), 0.0905, s * 0.031, Y(1.606) - zy, 0.074, 0.0042, 0.0055), 0.012); ek(S.elips(s * 0.051 * ce, Y(1.611), 0.012, 0.017, 0.024, 0.026), 0.022); }
    ek(S.elips(s * 0.0765, Y(1.663), -0.004, 0.0085, 0.029, 0.0165), 0.006);
    ek(S.elips(s * 0.0318, Y(1.674), 0.0945, 0.019, 0.0125, 0.019), 0.011, B.TEN, { oy: 1 });
    ek(S.elips(s * 0.0318, Y(1.6735), 0.0705, 0.0149, 0.0175, 0.0125), 0.004);
    ek(S.kapsul(s * 0.003, Y(1.6166), 0.086, s * 0.021, Y(1.6124), 0.0745, 0.0052, 0.0028), 0.005);
  });
  ek(S.kapsul(0, Y(1.686), 0.083, 0, Y(1.6455), 0.104, 0.0072 * bu, 0.0098 * bu), 0.013);
  ek(S.elips(0, Y(1.642), 0.103, 0.0145 * bu, 0.009 * bu, 0.0105 * bu), 0.008);
  ek(S.kapsul(-0.011, Y(1.606), 0.0832, 0.011, Y(1.606), 0.0832, 0.0056), 0.008);
  ek(S.kapsul(0, Y(1.63), -0.024, 0, 1.47, -0.022, 0.047, 0.053), 0.03);              // boyun
  if (!kadin && !cocuk) {
    /* Sakal ve bıyık burada yalnız dolgunluk; kılı boya ve ayrı parça verir (yontma ızgarası kenarını tırtıklı bırakıyordu). */
    if (q.sakal) ek(S.elips(0, Y(1.590) - zy, 0.036, 0.0485 * ce, 0.034, 0.05), 0.02);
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
    ek(kr(S.elips(0, Y(1.703), -0.022, 0.09, 0.104, 0.11), 0.0014, 60), 0.01, B.ORTU);
    /* yüz açıklığı */
    p.push({ f: S.elips(0, Y(1.655), 0.1, 0.056, 0.078, 0.062), k: 0.008, b: B.TEN, oy: 1 });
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
  } else if (baslik === 'kel') {
    ek(kr(S.bant(0, Y(1.672), -0.03, 0.074, 0.082, 0.032, 0.004), 0.0018, 200), 0.008, B.SAC);
  } else if (baslik === 'takke') {
    const t = S.elips(0, Y(1.742), -0.014, 0.084, 0.058, 0.099);
    ek((a, b, c) => Math.max(t(a, b, c), Y(1.735) - b), 0.004, B.BERE);
  } else {
    /* saç */
    const s = kr(S.elips(0, Y(1.713), -0.019, 0.081, 0.09, 0.1), 0.0022, 190);
    ek((a, b, c) => Math.max(s(a, b, c), Y(1.69) + 0.044 * yumusak(-0.01, 0.075, c) - 0.03 * yumusak(-0.02, -0.08, c) - b), 0.004, B.SAC);
  }
  return p;
}

/* Göz küreleri ve kaşlar: SDF çözünürlüğünden bağımsız, hep net. */
function yuzEkleri(ozellik, kaba, baslik, yuz) {
  const er = !/kadin|cocuk/.test(ozellik), tup = (P, r, bo, sy = 1) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(([x, y, z]) => new THREE.Vector3(x, (y + KD) / sy, z))), kaba ? 6 : 14, r, kaba ? 4 : 7); g.scale(1, sy, 1); g.computeVertexNormals(); L.push(parca(g, bo)); };
  const L = [], m = (x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz));
  const goz = new THREE.SphereGeometry(0.0138, kaba ? 6 : 12, kaba ? 4 : 8);
  const iris = new THREE.SphereGeometry(0.0080, kaba ? 5 : 10, kaba ? 3 : 6);
  const kapakUst = new THREE.SphereGeometry(0.0151, kaba ? 6 : 14, 6, 0, Math.PI * 2, 0, 1.26).rotateX(0.20);
  const kapakAlt = new THREE.SphereGeometry(0.0149, kaba ? 6 : 14, 5, 0, Math.PI * 2, 0, 1.17).rotateX(Math.PI - 0.12);
  cift((s) => {
    L.push(parca(goz, B.GOZ, m(s * 0.0318, 1.6735 + KD, 0.0692)));
    L.push(parca(iris, B.IRIS, m(s * 0.0314, 1.6738 + KD, 0.0811, 1, 1, 0.36)));
    /* üst ve alt göz kapağı: donuk bakış bunlarla kayboluyor */
    L.push(parca(kapakUst, B.TEN, m(s * 0.0318, 1.6735 + KD, 0.0692)));
    L.push(parca(kapakAlt, B.TEN, m(s * 0.0318, 1.6735 + KD, 0.0692)));
    if (!ozellik.includes('kadin')) tup([[s * 0.0125, 1.6900, 0.0905], [s * 0.026, 1.6942, 0.0868], [s * 0.039, 1.6940, 0.0770], [s * 0.0500, 1.6890, 0.0635]], 0.0036, B.SAC, 1.25);
    else tup([[s * 0.0135, 1.6925, 0.0885], [s * 0.027, 1.6975, 0.0858], [s * 0.039, 1.6970, 0.0768], [s * 0.0485, 1.6915, 0.0650]], 0.0022, B.SAC, 1.1);
  });
  if (er && YUZLER[yuz].biyik && !ozellik.includes('maske')) { const k = YUZLER[yuz].biyik; cift((s) => { tup([[0, 1.6238, 0.0905], [s * 0.012, 1.6228, 0.0900], [s * 0.0225, 1.6180, 0.0838], [s * 0.0300, 1.6085, 0.0745]], 0.0040 + 0.0008 * k, B.SAC, 1.1); tup([[s * 0.002, 1.6200, 0.0915], [s * 0.012, 1.6188, 0.0895], [s * 0.021, 1.6150, 0.0838]], 0.0034, B.SAC, 1.1); }); }
  /* kulak: kepçe, iç çukur, meme */
  if (!['kask', 'basortu', 'uzunSac', 'topuz', 'poşu'].includes(baslik)) cift((s) => {
    const ke = new THREE.TorusGeometry(0.0155, 0.0040, kaba ? 4 : 7, kaba ? 9 : 18); ke.scale(1, 1.62, 1); ke.rotateY(Math.PI / 2); ke.rotateX(-0.14); L.push(parca(ke, B.TEN, m(s * 0.0825, 1.664 + KD, -0.004, 1, 1, 1, s * -0.10)));
    const ic = new THREE.SphereGeometry(1, kaba ? 6 : 10, kaba ? 4 : 7), a = parca(ic, B.TEN, m(s * 0.0775, 1.664 + KD, -0.004, 0.0052, 0.0225, 0.0135)); a.ao.fill(0.55); L.push(a); L.push(parca(ic, B.TEN, m(s * 0.0800, 1.6455 + KD, 0.0005, 0.0042, 0.0072, 0.0068)));
  });
  /* Dudaklar ayrı parçadır: yontma ızgarası bu kadar ince bir hattı
     tutamıyor, renk yanağa taşıp kızıl leke bırakıyordu. */
  const du = new THREE.SphereGeometry(1, kaba ? 8 : 16, kaba ? 5 : 8), kd = ozellik.includes('kadin') ? 1.12 : ozellik.includes('cocuk') ? 0.86 : 1;
  L.push(parca(du, B.DUDAK, m(0, 1.6142 + KD, 0.0826, 0.0205 * kd, 0.0036 * kd, 0.0092)));
  L.push(parca(du, B.DUDAK, m(0, 1.6072 + KD, 0.0824, 0.0172 * kd, 0.0048 * kd, 0.0096)));
  L.push(parca(du, B.AGIZ, m(0, 1.611 + KD, 0.0838, 0.0192 * kd, 0.0011, 0.0092)));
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
    /* göğüs: harita cebi, arma, isimlik */ kutu(G, 0.115, 0.052, 0.018, B.YELEK2, 0.024, 1.366, 0.150, -0.10); kutu(G, 0.105, 0.006, 0.006, B.KAYIS, 0.024, 1.384, 0.160, -0.10); kutu(G, 0.044, 0.028, 0.005, B.ARMA, -0.074, 1.372, 0.143, -0.12, -0.12); kutu(G, 0.016, 0.012, 0.004, B.METAL, -0.074, 1.372, 0.147, -0.12, -0.12);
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
/** Başta taşınanlar: kask donanımı ve balistik gözlük. */
function basEkleri(baslik, ozellik, kaba) {
  const L = [], Q = new THREE.Quaternion(), E = new THREE.Euler(), at = (g, b, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => L.push(parca(g, b, new THREE.Matrix4().compose(new THREE.Vector3(x, y + KD, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)))), kt = (g, h, d) => new THREE.BoxGeometry(g, h, d), n = kaba ? 10 : 20;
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
  kafa: (x, y) => { const t = yumusak(1.535, 1.6, y); return [[KEMIK.kafa, t], [KEMIK.govde, 1 - t]]; },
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
  sivilKadin: { govde: 'sivilKadin', kol: 'sivilKol', bacak: 'sivilBacak' },
  sivilCocuk: { govde: 'sivilCocuk', kol: 'sivaliKol', bacak: 'sivilBacak' }
};

function parcalariTopla(kalip, baslik, yuz, ozellik, lod) {
  const q = KALIPLAR[kalip] ?? KALIPLAR.hafif, c = AYRINTI[lod], L = [];
  const ekle = (m, w) => L.push({ m, w });
  ekle(ag(`g|${q.govde}|${lod}`, () => yont(govdeParcalari(q.govde), [-0.27, q.govde === 'sivilKadin' ? 0.12 : 0.74, -0.33, 0.27, 1.6, 0.24], 0.0205 * c)),
    q.govde === 'sivilKadin' ? AGIRLIK.etek : AGIRLIK.govde);
  const kol = ag(`k|${q.kol}|${lod}`, () => yont(kolParcalari(q.kol), [0.09, 0.84, -0.11, 0.3, 1.55, 0.11], 0.0165 * c));
  ekle(kol, AGIRLIK.kol(KEMIK.sagOmuz, KEMIK.sagDirsek));
  ekle(ag(`ka|${q.kol}|${lod}`, () => aynala(kol)), AGIRLIK.kol(KEMIK.solOmuz, KEMIK.solDirsek));
  const eldiven = q.kol === 'zirhKol';
  const el = ag(`e|${eldiven}|${lod}`, () => yont(elParcalari(eldiven), [0.08, 0.7, -0.07, 0.26, 0.93, 0.09], 0.0086 * (lod ? c * 1.35 : 1)));
  ekle(el, AGIRLIK.el(KEMIK.sagDirsek, KEMIK.sagEl));
  ekle(ag(`ea|${eldiven}|${lod}`, () => aynala(el)), AGIRLIK.el(KEMIK.solDirsek, KEMIK.solEl));
  const bacak = ag(`b|${q.bacak}|${lod}`, () => yont(bacakParcalari(q.bacak), [-0.03, -0.05, -0.18, 0.24, 1.01, 0.22], 0.0205 * c));
  ekle(bacak, AGIRLIK.bacak(KEMIK.sagKalca, KEMIK.sagDiz));
  ekle(ag(`ba|${q.bacak}|${lod}`, () => aynala(bacak)), AGIRLIK.bacak(KEMIK.solKalca, KEMIK.solDiz));
  /* Kafa yontusu yalnız kendisini ilgilendiren özelliklerle anılır;
     önlük ya da gözlük için yeniden yontulmaz. */
  const ko = ['kadin', 'cocuk', 'maske'].filter((x) => ozellik.includes(x)).join(' ');
  ekle(ag(`h|${baslik}|${yuz}|${ko}|${lod}`, () => yont(kafaParcalari(baslik, yuz, ko), [-0.17, 1.42, -0.18, 0.17, 1.9, 0.17], 0.0084 * (lod ? c * 1.2 : 1))), AGIRLIK.kafa);
  if (lod < 2) for (const e of yuzEkleri(ozellik, lod > 0, baslik, yuz)) ekle(e, AGIRLIK.kafa);
  if (lod < 2 && !q.govde.startsWith('sivil')) {
    const T = ag(`t|${q.govde}|${lod}`, () => techizatEkleri(q.govde, lod > 0)); for (const e of T.G) ekle(e, AGIRLIK.govde); for (const e of T.BC) ekle(e, AGIRLIK.bacak(KEMIK.sagKalca, KEMIK.sagDiz));
  }
  if (lod < 2 && (baslik === 'kask' || ozellik.includes('balistik'))) for (const e of basEkleri(baslik, ozellik, lod > 0)) ekle(e, AGIRLIK.kafa);
  if (lod < 2 && q.govde.startsWith('sivil')) {
    const G = L[0].m, on = ozellik.includes('onluk');
    for (const e of ag(`x|${q.govde}|${on}|${lod}`, () => giysiEkleri(q.govde, on ? 'onluk' : '', G))) ekle(e, AGIRLIK.etek);
  }
  return L;
}

/* ------------------------------------------------------------
   Kalıp geometrisi: konum/normal/ağırlık paylaşılır,
   yalnız renk dizisi türe özeldir.
   ------------------------------------------------------------ */
const TASLAKLAR = new Map();
function taslak(kalip, baslik, yuz, ozellik, desen, lod) {
  const anahtar = [kalip, baslik, yuz, ozellik, desen, lod].join('|');
  let t = TASLAKLAR.get(anahtar);
  if (t) return t;
  const L = parcalariTopla(kalip, baslik, yuz, ozellik, lod);
  let n = 0, m = 0;
  for (const { m: a } of L) { n += a.pos.length / 3; m += a.ind.length; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), bol = new Uint8Array(n), ao = new Float32Array(n);
  const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), yz = new Float32Array(n * 2);
  const ind = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  let o = 0, q = 0;
  for (const { m: a, w } of L) {
    const c = a.pos.length / 3;
    pos.set(a.pos, o * 3); nor.set(a.nor, o * 3); bol.set(a.bol, o); ao.set(a.ao, o);
    for (let i = 0; i < c; i++) {
      const g = w(a.pos[i * 3], a.pos[i * 3 + 1], a.pos[i * 3 + 2]), k = (o + i) * 4;
      for (let j = 0; j < g.length; j++) { si[k + j] = g[j][0]; sw[k + j] = Math.round(g[j][1] * 255); }
      const y = YUZEY[a.bol[i]];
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
  return {
    [B.TEN]: ten, [B.UST]: bez(r.ust), [B.ALT]: bez(r.alt), [B.YELEK]: bez(r.yelek, 1.2), [B.YELEK2]: bez(r.yelek, 0.92),
    [B.KAYIS]: c(r.kayis ?? '#26251d'), [B.BOT]: c(r.bot ?? (sivil ? '#2a2119' : '#201b15')), [B.TABAN]: c('#0f0e0c'),
    [B.METAL]: c('#8a7a4e'), [B.ELDIVEN]: c(r.eldiven ?? '#2f3127'), [B.SARGI]: c(r.sargi ?? '#7b735c'),
    [B.SAC]: c(r.sac ?? '#19130e'), [B.KASK]: bez(r.kask ?? r.ust), [B.KIRMIZI]: c('#7a2a1c'), [B.GOZ]: c('#8d857a'),
    [B.IRIS]: c('#1c120b'), [B.MASKE]: c(r.maske ?? '#1b1c1e'), [B.DUDAK]: ten.clone().multiply(c('#eec0b4')),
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
  const s = taslak(t.kalip, t.baslik, t.yuz, t.ozellik, t.desen, lod), renk = new Uint8Array(s.n * 3);
  const palet = paletYap(r, t.kalip.startsWith('sivil')), erkek = !/kadin|cocuk/.test(t.ozellik ?? ''), sakalli = YUZLER[t.yuz ?? 0]?.sakal, kisaSac = erkek && ['kask', 'bere', 'askerBere', 'kasket', 'takke'].includes(t.baslik), KP = s.nitelik.position.array;
  for (let i = 0; i < s.n; i++) {
    const c = palet[s.bol[i]], a = s.ao[i];
    if (s.bol[i] === B.TEN && KP[i * 3 + 1] > 1.54) {
      /* yüz boyası: göz çukuru, yanak ve burun kızarıklığı, sakal/sakal gölgesi, ensede kısa saç */
      const x = Math.abs(KP[i * 3]), y = KP[i * 3 + 1] - KD, z = KP[i * 3 + 2], on = yumusak(0.02, 0.07, z), cn = (m, w) => ((m) / w) ** 2, aa = 0.58 + a * 0.42;
      const gz = on * Math.exp(-cn(x - 0.032, 0.019) - cn(y - 1.678, 0.011)), yn = on * Math.exp(-cn(x - 0.046, 0.018) - cn(y - 1.646, 0.017)), br = on * Math.exp(-cn(x, 0.014) - cn(y - 1.645, 0.014));
      const ust = 1.618 + 0.040 * yumusak(0.030, 0.066, x), sb = erkek ? yumusak(-0.012, 0.012, z) * yumusak(ust + 0.008, ust - 0.008, y) * yumusak(1.556, 1.580, y) : 0, sk = sb * (sakalli ? 0.86 : 0.24);
      const en = kisaSac ? yumusak(0.030, 0.004, z - (y - 1.68) * 0.5) * yumusak(1.628, 1.664, y - z * 0.18) * (x > 0.0782 ? 0 : 0.80) : 0, k = 1 - gz * 0.26, kz = (yn * 0.55 + br * 0.6) * 0.30, h = Math.max(sk, en), q = 1 - h, S0 = palet[B.SAC], t = 1.25;
      renk[i * 3] = Math.min(255, (c.r * k * (1 + kz * 0.25) * q + S0.r * t * h) * aa * 255); renk[i * 3 + 1] = Math.min(255, (c.g * k * (1 - kz * 0.45) * q + S0.g * t * h) * aa * 255); renk[i * 3 + 2] = Math.min(255, (c.b * k * (1 - kz * 0.35) * q + S0.b * t * h) * aa * 255); continue;
    }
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
    color: TONLAR[ton], vertexColors: true, roughness: 0.9, metalness: 0
  }), !!ayarlar.sade));
}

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

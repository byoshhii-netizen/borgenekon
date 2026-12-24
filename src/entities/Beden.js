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
  DUDAK: 17, SIYAH: 18, ORTU: 19, BERE: 20
};
/* bölge -> [kamuflaj payı, pürüz] */
const YUZEY = {
  [B.TEN]: [0, 0.62], [B.UST]: [1, 0.95], [B.ALT]: [1, 0.95], [B.YELEK]: [0, 0.9], [B.YELEK2]: [0, 0.92],
  [B.KAYIS]: [0, 0.88], [B.BOT]: [0, 0.6], [B.TABAN]: [0, 0.9], [B.METAL]: [0, 0.4], [B.ELDIVEN]: [0, 0.86],
  [B.SARGI]: [0, 0.97], [B.SAC]: [0, 0.85], [B.KASK]: [1, 0.86], [B.KIRMIZI]: [0, 0.8], [B.GOZ]: [0, 0.25],
  [B.IRIS]: [0, 0.15], [B.MASKE]: [0, 0.95], [B.DUDAK]: [0, 0.55], [B.SIYAH]: [0, 0.55], [B.ORTU]: [0, 0.95], [B.BERE]: [0, 0.95]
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
  ek(kr(S.elips(0, 1.315, -0.004, 0.168 * en, 0.165, 0.118), 0.003, 48), 0.05, B.UST);
  ek(S.kapsul(-0.158 * en, 1.422, -0.012, 0.158 * en, 1.422, -0.012, 0.056), 0.05, B.UST);
  /* sırt-boyun kası: omuz çizgisi boyundan kola eğimle iner */
  cift((s) => ek(S.kapsul(s * 0.03, 1.5, -0.024, s * 0.165 * en, 1.442, -0.014, 0.05, 0.042), 0.04, B.UST));
  ek(S.elips(0, 1.36, 0.052, 0.128 * en, 0.075, 0.056), 0.045, B.UST);
  ek(kr(S.elips(0, 1.12, 0, 0.152 * en, 0.16, 0.112), 0.004, 70), 0.05, B.UST);
  ek(S.kapsul(0, 1.43, -0.02, 0, 1.51, -0.012, 0.075, 0.06), 0.05, B.UST);
  if (kadin) {
    /* uzun pardösü: etek aşağı doğru açılır */
    ek(kr(S.kapsul(0, 0.98, 0, 0, 0.36, 0, 0.13, 0.19), 0.006, 30), 0.05, B.UST);
    ek(S.elips(0, 1.33, 0.07, 0.115, 0.06, 0.05), 0.04, B.UST);
  } else {
    /* ceket eteği, kalça */
    ek(kr(S.elips(0, sivil ? 0.95 : 0.965, -0.002, 0.162 * en, sivil ? 0.115 : 0.088, 0.124), 0.004, 52), 0.045, B.UST);
    ek(S.elips(0, 0.885, -0.006, 0.138 * en, 0.09, 0.102), 0.012, B.ALT);
  }
  /* yaka */
  ek(S.don(S.bant(0, 1.525, -0.006, 0.066, 0.068, 0.017, 0.007), 0, 1.525, 0, 0.18), 0.008, B.UST);
  cift((s) => ek(S.kapsul(s * 0.042, 1.515, 0.058, 0, 1.475, 0.072, 0.013), 0.008, B.UST));

  if (!sivil) {
    /* kemer, toka, kılıf */
    ek(S.bant(0, 1.005, -0.001, 0.157, 0.119, 0.02, 0.005), 0.003, B.KAYIS);
    ek(S.kutu(0, 1.005, 0.126, 0.026, 0.019, 0.007, 0.004), 0.002, B.METAL);
  } else if (tip === 'sivil') {
    /* düğmeli ceket ön hattı */
    ek(S.kutu(0, 1.2, 0.115, 0.007, 0.22, 0.006, 0.003), 0.01, B.YELEK);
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
  ek(S.elips(x - 0.016, 1.424, -0.008, 0.062, 0.062, 0.064), 0.03, B.UST);
  ek(kr(S.kapsul(x, 1.405, -0.004, x + 0.006, 1.17, 0, 0.056, 0.048), 0.003, 61), 0.035, B.UST);
  if (sivali) {
    ek(S.kapsul(x + 0.004, 1.17, 0, x + 0.003, 0.915, 0, 0.043, 0.029), 0.018, B.TEN);
    ek(kr(S.bant(x + 0.004, 1.13, 0, 0.05, 0.05, 0.022, 0.008), 0.003, 90), 0.008, B.UST);
  } else {
    ek(kr(S.kapsul(x + 0.004, 1.17, 0, x + 0.003, 0.935, 0, 0.048, 0.037), 0.0028, 83), 0.02, B.UST);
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
  ek(kr(S.elips(x, 0.25, -0.008, 0.073, 0.044, 0.077), 0.004, 90), 0.012, B.ALT);
  ek(S.kutu(x + 0.083, 0.665, 0, 0.018, 0.082, 0.064, 0.012), 0.008, B.ALT);
  ek(S.kutu(x + 0.086, 0.738, 0, 0.019, 0.02, 0.068, 0.008), 0.002, B.ALT);
  if (tip === 'zirhBacak') {
    ek(S.elips(x, 0.455, 0.058, 0.054, 0.07, 0.03), 0.006, B.KAYIS);
    ek(S.bant(x, 0.41, 0.004, 0.068, 0.07, 0.008, 0.003), 0.002, B.KAYIS);
  }
  /* bot */
  ek(S.kapsul(x, 0.245, -0.008, x, 0.085, -0.006, 0.05, 0.047), 0.012, B.BOT);
  ek(S.elips(x, 0.055, -0.002, 0.048, 0.058, 0.06), 0.02, B.BOT);
  ek(S.elips(x, 0.04, 0.082, 0.047, 0.042, 0.084), 0.025, B.BOT);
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
  const kadin = ozellik === 'kadin', cocuk = ozellik === 'cocuk';
  const ce = kadin ? 0.84 : cocuk ? 0.86 : q.ce, bu = kadin || cocuk ? 0.8 : q.bu, zy = cocuk ? -0.004 : (q.yz - 1) * 0.05;
  const ek = (f, k, b = B.TEN, x) => p.push({ f, k, b, ...x });

  ek(S.elips(0, Y(1.705), -0.014, 0.0745, 0.089, 0.092), 0.03);
  ek(S.elips(0, Y(1.652), 0.022, 0.0595, 0.085, 0.061), 0.03);
  ek(S.elips(0, Y(1.604) - zy, 0.03, 0.0465 * ce, 0.034, 0.05), 0.03);
  ek(S.elips(0, Y(1.581) - zy, 0.068, 0.0175 * ce, 0.016, 0.016), 0.025);
  cift((s) => {
    ek(S.kapsul(s * 0.058 * ce, Y(1.632), -0.002, s * 0.03 * ce, Y(1.59) - zy, 0.052, 0.02, 0.014), 0.03);
    ek(S.elips(s * 0.042, Y(1.65), 0.053, 0.021, 0.015 * q.el, 0.02), 0.03);
    ek(S.kapsul(s * 0.012, Y(1.692), 0.083, s * 0.045, Y(1.694), 0.064, 0.0085, 0.0095), 0.016);
    ek(S.elips(s * 0.0765, Y(1.663), -0.004, 0.0085, 0.029, 0.0165), 0.006);
    ek(S.elips(s * 0.0318, Y(1.674), 0.0945, 0.019, 0.0125, 0.019), 0.011, B.TEN, { oy: 1 });
    ek(S.elips(s * 0.0318, Y(1.6735), 0.0705, 0.0149, 0.0175, 0.0125), 0.004);
    ek(S.kapsul(s * 0.003, Y(1.6166), 0.086, s * 0.021, Y(1.6124), 0.0745, 0.0052, 0.0028), 0.005, B.DUDAK);
  });
  ek(S.kapsul(0, Y(1.686), 0.083, 0, Y(1.6455), 0.104, 0.0072 * bu, 0.0098 * bu), 0.013);
  ek(S.elips(0, Y(1.642), 0.103, 0.0145 * bu, 0.009 * bu, 0.0105 * bu), 0.008);
  ek(S.kapsul(-0.011, Y(1.606), 0.0832, 0.011, Y(1.606), 0.0832, 0.0056), 0.008, B.DUDAK);
  ek(S.kapsul(0, Y(1.63), -0.024, 0, 1.47, -0.022, 0.047, 0.053), 0.03);              // boyun
  if (!kadin && !cocuk) {
    if (q.biyik) cift((s) => ek(S.kapsul(s * 0.003, Y(1.6262), 0.0945, s * 0.024, Y(1.6195), 0.0795,
      0.0058 + 0.0016 * q.biyik, 0.0044), 0.006, B.SAC));
    if (q.sakal) {
      ek(S.elips(0, Y(1.592) - zy, 0.036, 0.0495 * ce, 0.033, 0.05), 0.008, B.SAC);
      cift((s) => ek(S.kapsul(s * 0.0605 * ce, Y(1.65), 0.008, s * 0.036, Y(1.595) - zy, 0.048, 0.013, 0.015), 0.012, B.SAC));
    }
  }

  const maskeli = ozellik === 'maske';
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
    ek(S.bant(0, Y(1.69), -0.03, 0.074, 0.083, 0.026, 0.003), 0.006, B.SAC);
  } else if (baslik === 'basortu') {
    ek(kr(S.elips(0, Y(1.703), -0.022, 0.09, 0.104, 0.11), 0.0014, 60), 0.01, B.ORTU);
    /* yüz açıklığı */
    p.push({ f: S.elips(0, Y(1.655), 0.1, 0.056, 0.078, 0.062), k: 0.008, b: B.TEN, oy: 1 });
    const kapa = p.splice(p.length - 2, 2);
    ek((a, b, c) => { const o = kapa[0].f(a, b, c), d = -kapa[1].f(a, b, c); return Math.max(o, d); }, 0.004, B.ORTU);
    ek(kr(S.elips(0, Y(1.56), 0.012, 0.074, 0.05, 0.082), 0.002, 90), 0.02, B.ORTU);
    ek(kr(S.elips(0, 1.485, 0.01, 0.15, 0.06, 0.105), 0.003, 70), 0.04, B.ORTU);
  } else {
    /* saç */
    const s = kr(S.elips(0, Y(1.713), -0.019, 0.081, 0.09, 0.1), 0.0022, 190);
    ek((a, b, c) => Math.max(s(a, b, c), Y(1.69) + 0.044 * yumusak(-0.01, 0.075, c) - 0.03 * yumusak(-0.02, -0.08, c) - b), 0.004, B.SAC);
  }
  if (baslik === 'kask' || baslik === 'bere' || baslik === 'askerBere') {
    ek(S.bant(0, Y(1.69), -0.032, 0.0725, 0.081, 0.024, 0.003), 0.006, B.SAC);
  }
  return p;
}

/* Göz küreleri ve kaşlar: SDF çözünürlüğünden bağımsız, hep net. */
function yuzEkleri(ozellik, kaba) {
  const L = [], m = (x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz));
  const goz = new THREE.SphereGeometry(0.0138, kaba ? 6 : 12, kaba ? 4 : 8);
  const iris = new THREE.SphereGeometry(0.0074, kaba ? 5 : 10, kaba ? 3 : 6);
  const kapakUst = new THREE.SphereGeometry(0.0149, kaba ? 6 : 12, 5, 0, Math.PI * 2, 0, 1.3).rotateX(0.17);
  const kapakAlt = new THREE.SphereGeometry(0.0147, kaba ? 6 : 12, 4, 0, Math.PI * 2, 0, 1.12).rotateX(Math.PI - 0.06);
  const kas = new THREE.CapsuleGeometry(0.0034, 0.024, 2, 6).rotateZ(Math.PI / 2);
  cift((s) => {
    L.push(parca(goz, B.GOZ, m(s * 0.0318, 1.6735 + KD, 0.0716)));
    L.push(parca(iris, B.IRIS, m(s * 0.0318, 1.6725 + KD, 0.0832, 1, 1, 0.42)));
    /* üst ve alt göz kapağı: donuk bakış bunlarla kayboluyor */
    L.push(parca(kapakUst, B.TEN, m(s * 0.0318, 1.6735 + KD, 0.0716)));
    L.push(parca(kapakAlt, B.TEN, m(s * 0.0318, 1.6735 + KD, 0.0716)));
    if (ozellik !== 'kadin') L.push(parca(kas, B.SAC, m(s * 0.032, 1.6975 + KD, 0.0805, 1, 1.15, 1, s * -0.12)));
  });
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
  ekle(ag(`h|${baslik}|${yuz}|${ozellik}|${lod}`, () => yont(kafaParcalari(baslik, yuz, ozellik), [-0.17, 1.42, -0.18, 0.17, 1.9, 0.17], 0.0084 * (lod ? c * 1.2 : 1))), AGIRLIK.kafa);
  if (lod < 2) for (const e of yuzEkleri(ozellik, lod > 0)) ekle(e, AGIRLIK.kafa);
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
      yz[(o + i) * 2] = desen === 'tam' || (desen === 'alt' && a.bol[i] === B.ALT) ? y[0] : 0; yz[(o + i) * 2 + 1] = y[1];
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

const koyult = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
function paletYap(r, sivil) {
  const ten = new THREE.Color(r.bas), c = (h) => new THREE.Color(h);
  return {
    [B.TEN]: ten, [B.UST]: c(r.ust), [B.ALT]: c(r.alt), [B.YELEK]: c(r.yelek), [B.YELEK2]: koyult(r.yelek, 0.74),
    [B.KAYIS]: c(r.kayis ?? '#26251d'), [B.BOT]: c(r.bot ?? (sivil ? '#2a2119' : '#201b15')), [B.TABAN]: c('#0f0e0c'),
    [B.METAL]: c('#8a7a4e'), [B.ELDIVEN]: c(r.eldiven ?? '#2f3127'), [B.SARGI]: c(r.sargi ?? '#7b735c'),
    [B.SAC]: c(r.sac ?? '#19130e'), [B.KASK]: c(r.kask ?? r.ust), [B.KIRMIZI]: c('#7a2a1c'), [B.GOZ]: c('#b9b0a2'),
    [B.IRIS]: c('#1c120b'), [B.MASKE]: c(r.maske ?? '#1b1c1e'), [B.DUDAK]: ten.clone().multiply(c('#e8b5a8')),
    [B.SIYAH]: c('#141516'), [B.ORTU]: c(r.ortu ?? '#7a5a60'), [B.BERE]: c(r.bere ?? r.yelek)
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
  const palet = paletYap(r, t.kalip.startsWith('sivil'));
  for (let i = 0; i < s.n; i++) {
    const c = palet[s.bol[i]], a = s.ao[i];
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
  })));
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

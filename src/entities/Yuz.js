/* ============================================================
   Yuz.js — İNSAN YÜZÜ

   Kafatası, elmacık, çene, burun ince ızgarada yontulur; göz küresi,
   göz kapakları, dudaklar ve kulak kendi eğrisinden örülür. Kaş kılı,
   sakal, kirpik gölgesi, alın çizgisi, gözenek ve iris burada değil,
   gölgelendiricide piksel piksel boyanır (core/Yuzey.js): yüzün
   kodu ten köşelerinde taşınır.

   Ölçüler göz çizgisine göredir (E). Model +Z'ye bakar.
   ============================================================ */
import * as THREE from 'three';
import { S, alanYap, parca, yont } from '../core/Yontu.js';

/* Bölgeler: renk ve yüzey tipi köşe başına buradan boyanır. */
export const BOLGE = {
  TEN: 0, UST: 1, ALT: 2, YELEK: 3, YELEK2: 4, KAYIS: 5, BOT: 6, TABAN: 7, METAL: 8,
  ELDIVEN: 9, SARGI: 10, SAC: 11, KASK: 12, KIRMIZI: 13, GOZ: 14, IRIS: 15, MASKE: 16,
  DUDAK: 17, SIYAH: 18, ORTU: 19, BERE: 20, GOMLEK: 21, ONLUK: 22, AGIZ: 23, CAM: 24, ARMA: 25
};
const B = BOLGE;
export const E = 1.6815;          // göz çizgisi
export const GOZ_X = 0.0318, GOZ_Z = 0.0665, GOZ_R = 0.0126;

/* ce çene eni · cb çene boyu · bu burun eni · bk burun kemeri · el elmacık · ka kaş kemeri · ya yanak dolgunluğu
   du dudak · kil: 0 tıraşlı 1 bıyık 2 dolu sakal 3 kısa sakal 4 kirli 5 uzun sakal · gz iris 0 kahve 1 ela 2 mavi-gri */
export const YUZLER = [
  { ce: 1.02, cb: 1.00, bu: 1.08, bk: 1.0, el: 1.05, ka: 1.1, ya: 1.00, du: 0.95, kil: 1, gz: 0 },
  { ce: 0.97, cb: 1.03, bu: 0.96, bk: 0.4, el: 1.00, ka: 0.8, ya: 0.96, du: 1.05, kil: 0, gz: 1 },
  { ce: 1.08, cb: 1.02, bu: 1.12, bk: 0.8, el: 1.10, ka: 1.3, ya: 1.02, du: 0.92, kil: 2, gz: 0 },
  { ce: 1.05, cb: 0.98, bu: 1.00, bk: 0.2, el: 1.12, ka: 1.0, ya: 0.92, du: 1.00, kil: 3, gz: 2 },
  { ce: 1.12, cb: 1.06, bu: 1.04, bk: 0.6, el: 1.02, ka: 1.4, ya: 0.98, du: 0.90, kil: 4, gz: 1 },
  { ce: 1.04, cb: 1.05, bu: 1.16, bk: 1.2, el: 1.08, ka: 1.2, ya: 1.04, du: 0.95, kil: 5, gz: 0 }
];
const KADIN = { ce: 0.86, cb: 0.94, bu: 0.80, bk: 0.1, el: 0.98, ka: 0.15, ya: 1.02, du: 1.22, kil: 6, gz: 0 };
const COCUK = { ce: 0.84, cb: 0.86, bu: 0.78, bk: 0, el: 0.92, ka: 0, ya: 1.12, du: 1.0, kil: 7, gz: 0 };
/** Oyuncunun kurduğu yüz: 1000 + kalıp + 10·kıl + 100·göz */
const OZEL = new Map(), ozelYuz = (n) => { let q = OZEL.get(n); if (!q) { const s = n - 1000, z = s % 10, kil = Math.floor(s / 10) % 10, gz = Math.floor(s / 100) % 10; q = z === 9 ? { ...KADIN, gz } : { ...YUZLER[z % YUZLER.length], kil, gz }; OZEL.set(n, q); } return q; };
export const yuzTanimi = (yuz, ozellik = '') => (yuz >= 1000 ? ozelYuz(yuz) : ozellik.includes('cocuk') ? COCUK : ozellik.includes('kadin') ? KADIN : YUZLER[yuz % YUZLER.length] ?? YUZLER[0]);
const cift = (fn) => { fn(1); fn(-1); };

/** Ten: kafa, boyun. yont() parçaları. */
export function yuzYontusu(q, sac = false) {
  const p = [], ek = (f, k, x) => p.push({ f, k, b: B.TEN, ...x }), cy = -0.099 * q.cb, erkek = q.kil < 6;
  /* kafatası, alın, şakak */
  ek(S.elips(0, E + 0.036, -0.018, 0.0755, 0.0865, 0.0945), 0.02);
  ek(S.elips(0, E + 0.040, 0.028, 0.0600, 0.0500, 0.0560), 0.03);
  ek(S.elips(0, E - 0.012, 0.010, 0.0640, 0.0600, 0.0660), 0.03);
  /* üst çene, ağız kabarıklığı */
  ek(S.elips(0, E - 0.036, 0.034, 0.0500 * q.ya, 0.0480, 0.0480), 0.022);
  ek(S.elips(0, E - 0.0585, 0.0630, 0.0285, 0.0215, 0.0225), 0.018);
  /* alt çene: köşe, gövde, çene ucu */
  ek(S.elips(0, E - 0.074 * q.cb, 0.028, 0.0440 * q.ce, 0.0330, 0.0460), 0.022);
  cift((s) => {
    ek(S.kapsul(s * 0.0500, E - 0.040, -0.006, s * 0.0465 * q.ce, E - 0.071 * q.cb, 0.002, 0.0125, 0.0115), 0.022);
    ek(S.kapsul(s * 0.0465 * q.ce, E - 0.071 * q.cb, 0.002, s * 0.0130 * q.ce, E + cy, 0.0650, 0.0115, 0.0120), 0.020);
    /* elmacık kemiği ve yayı */
    ek(S.elips(s * 0.0430 * q.el, E - 0.0225, 0.0560, 0.0170, 0.0100, 0.0165), 0.022);
    ek(S.kapsul(s * 0.0500 * q.el, E - 0.0190, 0.0420, s * 0.0640, E - 0.0110, 0.0020, 0.0085, 0.0075), 0.020);
    /* yanak eti: burun yanından ağız köşesine */
    ek(S.elips(s * 0.0320 * q.ya, E - 0.0460, 0.0560, 0.0190, 0.0230, 0.0170), 0.022);
    /* kaş kemeri */
    ek(S.kapsul(s * 0.0110, E + 0.0150, 0.0830 + 0.001 * q.ka, s * 0.0440, E + 0.0175, 0.0650 + 0.0012 * q.ka, 0.0068 + 0.0014 * q.ka, 0.0070 + 0.0010 * q.ka), 0.013);
    /* göz çukuru, göz kapağının yastığı */
    ek(S.elips(s * 0.0325, E - 0.0010, 0.0960, 0.0195, 0.0125, 0.0170), 0.0100, { oy: 1 });
    ek(S.elips(s * GOZ_X, E, GOZ_Z - 0.006, 0.0165, 0.0140, 0.0120), 0.0060);
    /* göz altı torbası */
    ek(S.kapsul(s * 0.0210, E - 0.0135, 0.0800, s * 0.0400, E - 0.0125, 0.0715, 0.0030, 0.0026), 0.0080);
    /* burun kanadı */
    ek(S.elips(s * 0.0118 * q.bu, E - 0.0365, 0.0925, 0.0066 * q.bu, 0.0066, 0.0088), 0.0050);
  });
  /* burun: kök, kemer, sırt, uç, orta direk */
  ek(S.kapsul(0, E + 0.0080, 0.0800, 0, E - 0.0120, 0.0920 + 0.0022 * q.bk, 0.0068, 0.0062 * (0.6 + 0.4 * q.bu)), 0.0095);
  ek(S.kapsul(0, E - 0.0120, 0.0920 + 0.0022 * q.bk, 0, E - 0.0310, 0.1035, 0.0062 * (0.6 + 0.4 * q.bu), 0.0074 * q.bu), 0.0070);
  ek(S.elips(0, E - 0.0325, 0.1035, 0.0094 * q.bu, 0.0082, 0.0090), 0.0050);
  ek(S.elips(0, E - 0.0385, 0.0945, 0.0040, 0.0045, 0.0085), 0.0040);
  cift((s) => ek(S.elips(s * 0.0062 * q.bu, E - 0.0425, 0.0975, 0.0032, 0.0036, 0.0050), 0.0022, { oy: 1 }));
  /* dudak altı çukuru, çene ucu */
  ek(S.elips(0, E - 0.0805 * q.cb, 0.0905, 0.0150, 0.0055, 0.0085), 0.0080, { oy: 1 });
  ek(S.elips(0, E + cy + 0.003, 0.0700, 0.0175 * q.ce, 0.0130, 0.0135), 0.0130);
  /* sakal ve saç hacmi tenle kaynaşır, kılı gölgelendirici çizer */
  const kr = S.kirisik;
  if (q.kil === 2 || q.kil === 5) { const u = q.kil === 5 ? 1 : 0; ek(kr(S.elips(0, E - 0.0980 * q.cb - u * 0.013, 0.0600, 0.0300 * q.ce, 0.0190 + u * 0.016, 0.0270), 0.0012, 230), 0.018); cift((s) => { ek(kr(S.kapsul(s * 0.0530, E - 0.0420, 0.0100, s * 0.0480 * q.ce, E - 0.0740 * q.cb, 0.0120, 0.0110, 0.0135), 0.0010, 230), 0.020); ek(kr(S.kapsul(s * 0.0480 * q.ce, E - 0.0740 * q.cb, 0.0120, s * 0.0170, E - 0.0990 * q.cb - u * 0.006, 0.0640, 0.0140, 0.0150 + u * 0.003), 0.0012, 230), 0.020); }); }
  if (q.kil === 3) cift((s) => ek(S.kapsul(s * 0.0470 * q.ce, E - 0.0720 * q.cb, 0.0060, s * 0.0140, E - 0.0990 * q.cb, 0.0655, 0.0122, 0.0128), 0.020));
  if (q.kil === 1 || q.kil === 2 || q.kil === 5) cift((s) => { ek(S.kapsul(s * 0.0020, E - 0.0480, 0.0865, s * 0.0170, E - 0.0505, 0.0825, 0.0046, 0.0044), 0.0060); ek(S.kapsul(s * 0.0170, E - 0.0505, 0.0825, s * 0.0285, E - 0.0610, 0.0700, 0.0044, 0.0036), 0.0070); });
  if (sac) { ek(kr(S.elips(0, E + 0.0420, -0.0220, 0.0775, 0.0880, 0.0975), 0.0016, 170), 0.014); ek(kr(S.elips(0.008, E + 0.0900, 0.0260, 0.0560, 0.0330, 0.0500), 0.0026, 190), 0.016); }
  /* boyun: gövde, yan kaslar, gırtlak */
  ek(S.kapsul(0, E - 0.045, -0.026, 0, 1.46, -0.022, erkek ? 0.0500 : 0.0420, erkek ? 0.0560 : 0.0470), 0.022);
  if (q.kil !== 7) cift((s) => ek(S.kapsul(s * 0.0520, E - 0.050, -0.018, s * 0.0120, 1.475, 0.030, 0.0115, 0.0095), 0.016));
  if (erkek) ek(S.elips(0, E - 0.1300, 0.0265, 0.0090, 0.0110, 0.0085), 0.0120);
  return p;
}

/** Izgarayı tutan yüzey: u sütun, v satır; f(u,v) -> [x,y,z]. */
export function ag(nu, nv, f, b, ters = false) {
  const g = new THREE.BufferGeometry(), P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; if (ters) I.push(a, c, a + 1, a + 1, c, c + 1); else I.push(a, a + 1, c, a + 1, c + 1, c); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return parca(g, b);
}
/* Göz aralığı: u köşeden köşeye -1..1 (iç → dış), dönen: yükseklik (metre) */
const ustKenar = (u, q) => (q.kil === 6 ? 0.0058 : q.kil === 7 ? 0.0064 : 0.0041) * Math.pow(Math.max(0, 1 - u * u), 0.62) * (1 - 0.16 * u) + 0.0010 * u;
const altKenar = (u) => -0.0046 * Math.pow(Math.max(0, 1 - u * u), 0.72) * (1 + 0.12 * u) + 0.0010 * u;

/** Göz, kapak, kirpik, dudak, kulak. @returns yont biçiminde parçalar */
export function yuzParcalari(q, { kaba = false, kulak = true } = {}) {
  const alan = alanYap(yuzYontusu(q)), yuzey = (x, y) => { let a = 0.13, b = 0.02; for (let z = 0.13; z > 0.02; z -= 0.004) if (alan(x, y, z) < 0) { b = z; a = z + 0.004; break; } for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (alan(x, y, m) < 0) b = m; else a = m; } return b; };
  const L = [], n = kaba ? 8 : 18, R = GOZ_R, M = new THREE.Matrix4();
  cift((s) => {
    L.push(parca(new THREE.SphereGeometry(R, kaba ? 8 : 18, kaba ? 6 : 12), B.GOZ, M.makeTranslation(s * GOZ_X, E, GOZ_Z)));
    /* kapak: kenardan başlar, göz küresini sarar, çukurun derisine gömülür */
    const EN = 0.0146, kapak = (ust) => ag(n, kaba ? 3 : 7, (a, v) => {
      const u = a * 2 - 1, x = u * EN, k = ust ? ustKenar(u, q) : altKenar(u), y1 = ust ? 0.0150 : -0.0140, y = k + (y1 - k) * v, r = R + 0.0011 + 0.0007 * Math.sin(Math.min(1, v * 3) * Math.PI) - (v === 0 ? 0.0010 : 0);
      const xr = x * (1 + v * 0.10), d = r * r - xr * xr * 0.62 - y * y, z = d > 0 ? Math.sqrt(d) : 0, z0 = GOZ_Z + z - Math.max(0, u * u - 0.72) * 0.004, t = Math.max(0, (v - 0.35) / 0.65), w = t * t * (3 - 2 * t); return [s * (GOZ_X + xr), E + y, w > 0 ? z0 + (yuzey(GOZ_X + xr, E + y) - 0.0006 * w - z0) * w : z0];
    }, B.TEN, ust ? s > 0 : s < 0);
    L.push(kapak(true), kapak(false));
    /* kirpik dipleri ve göz pınarı */
    const cizgi = (ust, r) => { const P = []; for (let i = 0; i <= 8; i++) { const u = i / 4 - 1, x = u * 0.0142, y = ust ? ustKenar(u, q) : altKenar(u), d = (R + 0.0012) ** 2 - x * x * 0.62 - y * y; P.push(new THREE.Vector3(s * (GOZ_X + x), E + y + (ust ? 0.0001 : -0.0002), GOZ_Z + Math.sqrt(Math.max(0, d)) - Math.max(0, u * u - 0.72) * 0.004)); } return parca(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), kaba ? 7 : 16, r, 4), B.AGIZ); };
    if (!kaba) { L.push(cizgi(true, q.kil === 6 ? 0.00085 : 0.00060)); L.push(cizgi(false, 0.00030)); }
    if (kulak) for (const k of kulakYap(s, kaba)) L.push({ ...k, kulak: true });
  });
  /* dudaklar: Eros yayı, dolgun alt dudak, köşelere doğru incelir */
  const yM = E - 0.0605, en = 0.0262 * (q.kil === 6 ? 0.90 : q.kil === 7 ? 0.76 : 0.96), zK = new Map(), zM = (u) => { const k = Math.round(u * 40); let z = zK.get(k); if (z === undefined) zK.set(k, z = yuzey(u * en * 0.985, yM) - 0.0004); return z; }, kose = (u) => 0.0009 * u * u, zf = (u) => Math.max(0, 1 - u * u);
  const ustD = (u) => q.du * 0.0050 * Math.pow(zf(u), 0.75) * (1 + 0.20 * Math.exp(-(((Math.abs(u) - 0.20) / 0.13) ** 2)) - 0.12 * Math.exp(-((u / 0.09) ** 2))), altD = (u) => q.du * 0.0066 * Math.pow(zf(u), 0.62);
  const dudak = (ust) => ag(kaba ? 10 : 24, kaba ? 3 : 6, (a, v) => { const u = a * 2 - 1, h = ust ? ustD(u) : altD(u), y = yM + kose(u) - (ust ? 0 : 0.0005) + (ust ? 1 : -1) * h * v, z = zM(u) + (ust ? 0.0022 : 0.0032) * q.du * zf(u) * Math.sin(Math.PI * (0.14 + 0.80 * v)) - 0.0020 * v * v - (v === 0 ? 0.0020 : 0); return [u * en, y, v > 0.99 ? yuzey(u * en, y) - 0.0006 : z]; }, B.DUDAK, !ust);
  L.push(dudak(true), dudak(false)); return L;
}
/** Kulak kepçesi: dış kıvrım, iç kıvrım, meme, kanal çukuru. */
const KULAK = {};
function kulakYap(s, kaba) {
  const k = KULAK[kaba ? 1 : 0] ??= (() => {
    const p = [], ek = (f, r, x) => p.push({ f, k: r, b: B.TEN, ...x }), tur = (P, r, k0) => { for (let i = 1; i < P.length; i++) ek(S.kapsul(...P[i - 1], ...P[i], r, r), k0); };
    /* yerel: x dışa, y yukarı, z öne; kök (0,0,0) kanal ağzı */
    ek(S.elips(0.0035, 0.004, -0.007, 0.0040, 0.0270, 0.0150), 0.003); ek(S.elips(0.0040, -0.0235, 0.0005, 0.0042, 0.0085, 0.0068), 0.006);
    tur([[0.0040, 0.0060, 0.0100], [0.0070, 0.0200, 0.0085], [0.0085, 0.0300, -0.0020], [0.0095, 0.0270, -0.0140], [0.0100, 0.0140, -0.0215], [0.0090, -0.0010, -0.0205], [0.0070, -0.0140, -0.0130], [0.0050, -0.0230, -0.0040]], 0.0026, 0.0022);
    tur([[0.0070, 0.0180, -0.0060], [0.0078, 0.0070, -0.0120], [0.0070, -0.0060, -0.0105], [0.0062, -0.0130, -0.0040]], 0.0021, 0.0028);
    ek(S.elips(0.0060, -0.0020, 0.0060, 0.0030, 0.0050, 0.0030), 0.003); ek(S.elips(0.0085, 0.0000, -0.0025, 0.0060, 0.0085, 0.0062), 0.003, { oy: 1 });
    return yont(p, [-0.006, -0.036, -0.028, 0.017, 0.037, 0.016], kaba ? 0.0062 : 0.0030);
  })();
  const m = new THREE.Matrix4().compose(new THREE.Vector3(s * 0.0700, E - 0.0100, 0.0020), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.14, s * -0.30, 0)), new THREE.Vector3(1, 1, 1)), pos = k.pos.slice(), nor = k.nor.slice(), ind = k.ind.slice(), v = new THREE.Vector3(), N3 = new THREE.Matrix3().getNormalMatrix(m);
  if (s < 0) { for (let i = 0; i < pos.length; i += 3) { pos[i] *= -1; nor[i] *= -1; } for (let i = 0; i < ind.length; i += 3) { const t = ind[i]; ind[i] = ind[i + 1]; ind[i + 1] = t; } }
  for (let i = 0; i < pos.length; i += 3) { v.fromArray(pos, i).applyMatrix4(m).toArray(pos, i); v.fromArray(nor, i).applyMatrix3(N3).normalize().toArray(nor, i); } return [{ ...k, pos, nor, ind }];
}

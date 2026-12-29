/* ============================================================
   BORGENEKON — KOMANDO SÜNGÜ BIÇAĞI ve oyunları

   Namlu gerçek bir bıçak kesitidir: kalın sırt, taşlanmış yüz,
   ayrı açıyla bilenmiş ağız. Balçaktaki halka eski süngülerin
   namlu halkasıdır; işaret parmağı ondan geçince bıçak parmağın
   çevresinde fırıl fırıl döner (çekiş, F ile gösteri, boşta
   beklerken oyalanma).

   Eskiden bıçak elin içinden dik geçen düz bir levhaydı, bilek
   doksan derece kırık duruyordu ve "çevirme" bıçağın havada
   takla atmasıydı.

   Eksen: +X uç, +Y sırt, -Y ağız. Kabza merkezi orijinde.
   ============================================================ */

import * as THREE from 'three';
import { pahliKutu, yanProfil, torna } from './Shapes.js';
import { tufekMalzemeleri } from './TufekUstasi.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { BICAKLAR, bicakModeli } from './BicakTurleri.js';
import { KOREO } from './BicakKoleksiyon.js';
import { oyun } from '../core/GameState.js';
import { ses } from '../core/Audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HALKA = V(0.0715, -0.0275, 0);          // dönüş merkezi (balçak halkası)

/* ---------- namlu ---------- */
const X0 = 0.070, X1 = 0.262;
const SIRT = [[0, 0.0135], [0.55, 0.0135], [0.60, 0.0130], [0.72, 0.0095], [0.86, 0.0068], [1, 0.0050]];
const AGIZ = [[0, -0.0150], [0.10, -0.0158], [0.45, -0.0160], [0.68, -0.0148], [0.84, -0.0100], [0.94, -0.0035], [1, 0.0042]];
const egriOku = (L, t) => { for (let i = 1; i < L.length; i++) if (t <= L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i], u = (t - a) / (c - a), s = u * u * (3 - 2 * u); return b + (d - b) * (s * 0.4 + u * 0.6); } return L[L.length - 1][1]; };

/** Üç ayrı yüz takımı: sırt-gövde, taşlanmış yüz, ağız. */
function namluGeo() {
  const n = 64, kes = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = X0 + (X1 - X0) * t, s = egriOku(SIRT, t); let a = egriOku(AGIZ, t);
    /* balçağa yakın kısa testere: kayış ve ip keser */
    if (t > 0.05 && t < 0.27) a += Math.abs(Math.sin((t - 0.05) / 0.22 * Math.PI * 7)) * 0.0021;
    const kal = 0.0026 * (1 - t * 0.45) * Math.min(1, (1 - t) * 9 + 0.12), taslama = s - (s - a) * (t < 0.6 ? 0.30 : 0.30 - (t - 0.6) * 0.35), dudak = a + Math.min(0.0024, (s - a) * 0.2);
    kes.push({ x, s, a, kal, g: taslama, d: dudak, kd: 0.0008 * Math.min(1, (1 - t) * 6 + 0.1) });
  }
  const yap = (f) => { const p = []; const dort = (A, B, C, D) => p.push(...A, ...B, ...C, ...A, ...C, ...D); for (let i = 0; i < n; i++) f(kes[i], kes[i + 1], dort); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals(); return g; };
  const iki = (f) => (A, B, q) => { f(A, B, (a, b, c, d) => q(a, b, c, d), 1); f(A, B, (a, b, c, d) => q(d, c, b, a), -1); };
  return {
    govde: yap((A, B, q) => { iki((a, b, w, s) => w([a.x, a.g, s * a.kal], [b.x, b.g, s * b.kal], [b.x, b.s, s * b.kal], [a.x, a.s, s * a.kal]))(A, B, q); q([A.x, A.s, A.kal], [B.x, B.s, B.kal], [B.x, B.s, -B.kal], [A.x, A.s, -A.kal]); }),
    yuz: yap(iki((a, b, w, s) => w([a.x, a.d, s * a.kd], [b.x, b.d, s * b.kd], [b.x, b.g, s * b.kal], [a.x, a.g, s * a.kal]))),
    agiz: yap(iki((a, b, w, s) => w([a.x, a.a, 0], [b.x, b.a, 0], [b.x, b.d, s * b.kd], [a.x, a.d, s * a.kd])))
  };
}

let MAL = null, NAMLU = null;
export function bicakYap(tip = null) {
  tip = BICAKLAR[tip] ? tip : BICAKLAR[oyun.kunye.bicak] ? oyun.kunye.bicak : 'sungu';
  if (tip !== 'sungu') {
    const kok = new THREE.Group(), s = new THREE.Group(); kok.name = 'bicak'; kok.add(s); const m = bicakModeli(tip, s, kok), h = m.h ?? {}, uc = new THREE.Object3D(); uc.position.set(...m.uc); kok.add(uc);
    /* oynayan parçalar kendi içinde birleşir */ const birles = (g) => { const alt = g.children.filter((n) => n.isGroup); for (const n of alt) { birles(n); g.remove(n); } grubuBirlestir(g, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } }); if (alt.length) g.add(...alt); }; birles(s); if (h.namluG) birles(h.namluG);
    kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });
    return { grup: kok, namluNoktasi: uc, kovanNoktasi: null, tip, halka: m.halka, hareketli: h, elTutuslari: { sag: { konum: EL_KONUM.clone(), aci: EL_ACI.clone(), parmakBukumu: KAVRA.p, basparmakBukumu: KAVRA.b }, sol: null }, nisanYuksekligi: 0 };
  }
  const T = tufekMalzemeleri();
  MAL ??= {
    kapli: silahYuzeyi(new THREE.MeshStandardMaterial({ color: 0x34393d, roughness: 0.46, metalness: 0.66 }), { tane: 0.10, asinma: 0.42 }),
    tasli: silahYuzeyi(new THREE.MeshStandardMaterial({ color: 0xaab2b8, roughness: 0.30, metalness: 0.86 }), { tane: 0.03, asinma: 0.05 }),
    keskin: new THREE.MeshStandardMaterial({ color: 0xf2f6f8, roughness: 0.12, metalness: 0.9 }),
    g10: silahYuzeyi(new THREE.MeshStandardMaterial({ color: 0x3b3f34, roughness: 0.86, metalness: 0.03 }), { tane: 0.62 }),
    ip: new THREE.MeshStandardMaterial({ color: 0x565b3e, roughness: 0.96 })
  };
  NAMLU ??= namluGeo();
  const kok = new THREE.Group(); kok.name = 'bicak';
  const s = new THREE.Group(); kok.add(s);
  const ek = (m) => { s.add(m); return m; };
  ek(new THREE.Mesh(NAMLU.govde, MAL.kapli)); ek(new THREE.Mesh(NAMLU.yuz, MAL.tasli)); ek(new THREE.Mesh(NAMLU.agiz, MAL.keskin));
  /* kan oluğu */
  for (const y of [1, -1]) { ek(pahliKutu(0.096, 0.0030, 0.0008, T.bosluk, 0.133, 0.0088, y * 0.00252, 0.0004)); }
  /* sırtta başparmak tırtığı */
  for (let i = 0; i < 6; i++) ek(pahliKutu(0.0014, 0.0016, 0.0050, MAL.kapli, 0.0785 + i * 0.0028, 0.0139, 0, 0.0003));

  /* balçak + halka */
  ek(yanProfil([[-0.0045, 0.0215], [0.0010, 0.0245], [0.0050, 0.0205], [0.0050, -0.0165], [0.0010, -0.0190], [-0.0045, -0.0160]], 0.0165, MAL.kapli, 0.0655, 0, 0, 0.0018));
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.0025, 10, 30), MAL.kapli); h.position.copy(HALKA); h.scale.z = 1.35; ek(h);
  ek(pahliKutu(0.012, 0.0070, 0.0062, MAL.kapli, 0.0662, -0.0178, 0, 0.0012));

  /* kabza: tam boy çelik, iki yanında pütürlü yanaklar, parmak kavisleri */
  const dis = [[0.060, 0.0140], [0.040, 0.0158], [0.010, 0.0166], [-0.020, 0.0158], [-0.044, 0.0142], [-0.060, 0.0158], [-0.066, 0.0110], [-0.066, -0.0100], [-0.060, -0.0162],
    [-0.050, -0.0146], [-0.040, -0.0120], [-0.030, -0.0142], [-0.021, -0.0152], [-0.011, -0.0124], [-0.001, -0.0150], [0.008, -0.0158], [0.018, -0.0126], [0.028, -0.0150], [0.036, -0.0156], [0.047, -0.0122], [0.060, -0.0138]];
  ek(yanProfil(dis, 0.0052, MAL.kapli, 0, 0, 0, 0.0008));
  const ic = dis.map(([x, y]) => [x * 0.965, y * 0.90]);
  for (const y of [1, -1]) {
    ek(yanProfil(ic, 0.0092, MAL.g10, 0, 0, y * 0.0070, 0.0034));
    for (let i = 0; i < 9; i++) { const m = pahliKutu(0.0016, 0.0225, 0.0012, T.kaucuk, -0.036 + i * 0.0088, 0.0004, y * 0.01165, 0.0004); m.rotation.z = 0.42; ek(m); }
    for (const x of [-0.052, 0.050]) { const c = torna([[0, 0.0030], [0.0012, 0.0030], [0.0016, 0.0018]], T.parlak, 0, 0, 0, 12); c.rotation.y = y > 0 ? -Math.PI / 2 : Math.PI / 2; c.position.set(x, 0.0004, y * 0.0114); ek(c); }
  }
  /* topuz: cam kırma ucu ve kordon deliği */
  ek(yanProfil([[-0.004, 0.0150], [0.006, 0.0138], [0.006, -0.0138], [-0.004, -0.0150], [-0.0085, -0.0070], [-0.0115, -0.0014], [-0.0115, 0.0014], [-0.0085, 0.0070]], 0.0150, MAL.kapli, -0.070, 0, 0, 0.0016));
  grubuBirlestir(s, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } });

  /* bilek kordonu: hareketle savrulur */
  const kordon = new THREE.Group(); kordon.position.set(-0.0765, -0.004, 0);
  const egri = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-0.012, -0.010, 0.003), V(-0.016, -0.030, 0.001), V(-0.013, -0.052, -0.002)]);
  kordon.add(new THREE.Mesh(new THREE.TubeGeometry(egri, 14, 0.0016, 6), MAL.ip));
  const boncuk = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.0085, 10), T.pirinc); boncuk.position.set(-0.0132, -0.049, -0.0018); kordon.add(boncuk);
  for (const q of [-1, 1]) { const u = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0015, 0.020, 5), MAL.ip); u.position.set(-0.0132 + q * 0.0016, -0.0625, 0); u.rotation.z = q * 0.10; kordon.add(u); }
  kok.add(kordon);

  const namluNoktasi = new THREE.Object3D(); namluNoktasi.position.set(X1, 0, 0); kok.add(namluNoktasi);
  kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });

  return {
    grup: kok, namluNoktasi, kovanNoktasi: null, tip, halka: HALKA, hareketli: { kordon },
    elTutuslari: { sag: { konum: EL_KONUM.clone(), aci: EL_ACI.clone(), parmakBukumu: KAVRA.p, basparmakBukumu: KAVRA.b }, sol: null },
    nisanYuksekligi: 0
  };
}

/* ------------------------------------------------------------
   TUTUŞ — parmak açıları kabza yüzeyine göre sayısal çözüldü:
   uçlar kabzaya değer, hiçbir boğum içinden geçmez.
   ------------------------------------------------------------ */
const KAVRA = { p: [[0.66, 1.13, 1.05, -0.078], [0.88, 1.30, 1.04, 0.08], [0.87, 1.42, 0.82, 0.04], [0.63, 1.34, 0.70, -0.013]], b: [0.05, 0.033, 0.116, 0.366] };
/* halka işaret parmağında, öbür parmaklar yumruk, başparmak çekik */
const CEVIR = { p: [[0.24, 0.62, 0.42, 0], [1.38, 1.62, 1.0, 0.03], [1.42, 1.66, 1.0, 0.02], [1.40, 1.6, 0.95, 0]], b: [0.30, -0.34, 0.55, 0.50] };
const ACIK = { p: [[0.20, 0.42, 0.25, 0.04], [0.24, 0.50, 0.30, 0], [0.30, 0.56, 0.32, -0.03], [0.36, 0.60, 0.36, -0.08]], b: [-0.15, -0.35, 0.15, 0.10] };

/* iki parmak ile başparmak arasında: kelebeğin duran kanadı */
const KISKAC = { p: [[0.72, 0.95, 0.55, 0], [0.70, 1.0, 0.6, 0], [0.18, 0.40, 0.25, 0], [0.10, 0.34, 0.22, -0.06]], b: [0.16, 0.02, 0.20, 0.34] };

const BIR = V(1, 1, 1);
const SAP_ELDE = new THREE.Matrix4().compose(V(0.0264, -0.028, 0.0125), new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.6779, -0.0262, 1.3696)), BIR);
const EL_M = SAP_ELDE.clone().invert(), EL_KONUM = V(0, 0, 0), EL_Q = new THREE.Quaternion();
EL_M.decompose(EL_KONUM, EL_Q, V(0, 0, 0));
const EL_ACI = new THREE.Euler().setFromQuaternion(EL_Q);

/* Bel duruşu: el, önkolun DÜMDÜZ devamıdır (bilek açısı sıfır);
   bıçak o elin içinde nasıl duruyorsa öyle çıkar. Ayarlanan yalnız
   iki şey var: dirseğin yeri ve kolun kendi ekseninde dönüklüğü.
   Eskiden namlu yönü elle veriliyor, bilek ona uymak için kırılıyordu. */
export const BICAK_KONUM = V(0.118, -0.118, -0.300);
const DIRSEK = V(0.300, -0.300, 0.060), ONKOL = BICAK_KONUM.clone().sub(DIRSEK).normalize(), DONUK = 0.46;
const EL_DURUS = new THREE.Quaternion().setFromAxisAngle(ONKOL, DONUK).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(V(0, 0, 0), ONKOL.clone().negate(), V(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2))));
export const BICAK_ACI = new THREE.Euler().setFromQuaternion(EL_DURUS.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(SAP_ELDE)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2)));

/* ------------------------------------------------------------
   Hareket kütüphanesi: [an, x, y, z, rx, ry, rz] (kamera uzayı,
   yumruğun çevresinde). Aralar yumuşak eğriyle doldurulur.
   ------------------------------------------------------------ */
/* Savuruşta kareler açı değil YÖN olarak yazılır: önkol nereye
   uzanıyor, namlu nereyi gösteriyor. Dönüş bundan hesaplanır. */
const NAMLU0 = V(1, 0, 0).applyMatrix4(new THREE.Matrix4().extractRotation(SAP_ELDE)).applyQuaternion(EL_DURUS);
const cerceve = (n, k) => { const x = n.clone().normalize(), z = V(0, 0, 0).crossVectors(x, k).normalize(); return new THREE.Matrix4().makeBasis(x, V(0, 0, 0).crossVectors(z, x), z); };
const TABAN = cerceve(NAMLU0, ONKOL).invert();
const kare = (t, x, y, z, onkol, namlu) => [t, x, y, z, 0, 0, 0, new THREE.Quaternion().setFromRotationMatrix(cerceve(V(...namlu), V(...onkol)).multiply(TABAN))];
const BOS = (t) => [t, 0, 0, 0, 0, 0, 0, new THREE.Quaternion()];
const SAVUR = [
  /* sağ üstten sola */
  [BOS(0), kare(0.20, 0.07, 0.060, 0.03, [-0.20, 0.55, -0.80], [0.20, 0.90, -0.40]), kare(0.35, -0.05, 0.020, -0.14, [-0.60, 0.20, -0.75], [-0.30, 0.30, -0.90]), kare(0.50, -0.17, -0.025, -0.07, [-0.85, -0.05, -0.55], [-0.95, -0.22, -0.10]), kare(0.64, -0.17, -0.040, -0.03, [-0.80, 0.02, -0.60], [-0.96, -0.16, 0.05]), BOS(1)],
  /* soldan geri sağa, elin tersiyle */
  [BOS(0), kare(0.22, -0.19, 0.005, 0.00, [-0.90, 0.15, -0.45], [-0.93, 0.30, 0.20]), kare(0.37, -0.03, 0.025, -0.16, [-0.70, 0.12, -0.72], [-0.25, 0.10, -0.96]), kare(0.52, 0.10, 0.015, -0.06, [-0.25, 0.15, -0.95], [0.60, 0.20, -0.76]), kare(0.66, 0.10, -0.005, -0.02, [-0.28, 0.22, -0.92], [0.45, 0.30, -0.80]), BOS(1)]
];
const SAPLA = [BOS(0), kare(0.26, 0.03, 0.020, 0.08, [-0.55, 0.30, -0.78], [-0.42, 0.62, -0.66]), kare(0.40, -0.085, 0.035, -0.19, [-0.55, 0.24, -0.80], [-0.40, 0.30, -0.87]), kare(0.50, -0.088, 0.030, -0.20, [-0.42, 0.50, -0.75], [-0.40, 0.28, -0.87]), kare(0.64, -0.05, 0.02, -0.08, [-0.48, 0.42, -0.77], [-0.60, 0.38, -0.70]), BOS(1)];
/* gösteri: el kalkar, parmakta üç tur; bilek döner, iki yüz görünür;
   havaya atılır, bir buçuk tur, yakalanır */
const GOSTERI = [[0, 0, 0, 0, 0, 0, 0], [0.09, -0.055, 0.062, -0.01, 0.10, 0.05, 0.20], [0.36, -0.060, 0.070, -0.01, 0.12, 0.08, 0.16], [0.44, -0.075, 0.055, 0.00, -0.10, 0.35, 0.25], [0.53, -0.080, 0.055, 0.00, -0.12, 0.55, 0.30],
  [0.61, -0.070, 0.035, 0.00, -0.05, -0.30, -0.70], [0.70, -0.070, 0.035, 0.00, 0.00, -0.42, -0.78], [0.76, -0.045, 0.020, 0.00, 0.00, -0.10, 0.05], [0.80, -0.045, 0.045, 0.00, 0.05, 0, 0.05], [0.90, -0.040, 0.030, 0.00, 0.0, 0, 0.05], [0.93, -0.035, 0.010, 0.00, 0.0, 0, 0], [1, 0, 0, 0, 0, 0, 0]];
const OYALAN = [[0, 0, 0, 0, 0, 0, 0], [0.2, -0.02, 0.03, 0, 0.05, 0.03, 0.12], [0.8, -0.02, 0.03, 0, 0.05, 0.03, 0.10], [1, 0, 0, 0, 0, 0, 0]];

function oku(L, t, c) {
  let i = 1; while (i < L.length - 1 && t > L[i][0]) i++;
  const a = L[i - 1], b = L[i], once = L[Math.max(0, i - 2)], son = L[Math.min(L.length - 1, i + 1)], sure = b[0] - a[0], u = Math.min(1, Math.max(0, (t - a[0]) / sure));
  const u2 = u * u, u3 = u2 * u;
  for (let k = 0; k < 6; k++) {
    const m0 = i > 1 ? (b[k + 1] - once[k + 1]) / (b[0] - once[0]) * sure : 0, m1 = i < L.length - 1 ? (son[k + 1] - a[k + 1]) / (son[0] - a[0]) * sure : 0;
    c[k] = (2 * u3 - 3 * u2 + 1) * a[k + 1] + (u3 - 2 * u2 + u) * m0 * 0.8 + (-2 * u3 + 3 * u2) * b[k + 1] + (u3 - u2) * m1 * 0.8;
  }
  /* yönle yazılmış kareler en kısa yoldan döner */
  if (b[7]) DONUS.copy(a[7]).slerp(b[7], u2 * (3 - 2 * u)); else DONUS.setFromEuler(DONUS_E.set(c[3], c[4], c[5]));
  return c;
}
const DONUS = new THREE.Quaternion(), DONUS_E = new THREE.Euler();
const yum = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const DQ = new THREE.Quaternion(), AVUC_N = V(0, -1, 0).applyQuaternion(EL_DURUS);
/* önkol ekseninde kaç radyan dönünce avuç yukarı bakar */
const AVUC_ACI = (() => { const a = AVUC_N.clone().addScaledVector(ONKOL, -AVUC_N.dot(ONKOL)).normalize(), u = V(0, 1, 0).addScaledVector(ONKOL, -ONKOL.y).normalize(); return Math.atan2(V(0, 0, 0).crossVectors(a, u).dot(ONKOL), a.dot(u)); })();
const X_ = V(1, 0, 0), Y_ = V(0, 1, 0), Z_ = V(0, 0, 1), TUR = Math.PI * 2, pen = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a))), kem = (a, b, c, d, x) => yum(a, b, x) * (1 - yum(c, d, x));
const KALK = [[0, 0, 0, 0, 0, 0, 0], [0.09, -0.060, 0.060, -0.01, 0.08, 0.05, 0.14], [0.50, -0.070, 0.064, -0.01, 0.10, 0.08, 0.10], [0.90, -0.060, 0.056, 0, 0.05, 0.03, 0.08], [1, 0, 0, 0, 0, 0, 0]];
/* ============================================================
   HER BIÇAĞIN KENDİ ÇEVİRMESİ
   goster(o, p, c): X gösterisi · cek(o, p, c): kuşanırken ve boşta beklerken
   ============================================================ */
const HAREKET = {
  /* düğme, bilek savurması, kapalı fırıldak */
  sustali: {
    goster(o, p, c) {
      oku(KALK, p, c); const kap = Math.PI * (yum(0.06, 0.15, p) * (1 - yum(0.215, 0.232, p)) + yum(0.36, 0.44, p) * (1 - yum(0.765, 0.782, p))); o._ac(kap); o._tik(p, 0.215, 0.765, 0.48, 0.58); c[5] += kem(0.19, 0.225, 0.23, 0.33, p) * -0.55 + kem(0.72, 0.77, 0.78, 0.88, p) * -0.7; c[3] += kem(0.20, 0.23, 0.24, 0.34, p) * 0.3;
      if (p > 0.44 && p < 0.72) { const w = kem(0.44, 0.49, 0.67, 0.72, p), t = pen(0.46, 0.70, p); o._halkada(w, (t * t * (3 - 2 * t)) * TUR * 3); } else o._don(X_, 0, kem(0.05, 0.09, 0.16, 0.22, p) * 0.35 + kem(0.35, 0.39, 0.42, 0.44, p) * 0.3);
    },
    cek(o, p, c, bos) { const a = bos ? kem(0.10, 0.34, 0.66, 0.70, p) : 1 - yum(0.40, 0.46, p); o._ac(a * Math.PI); o._don(X_, 0, a * 0.3); c[5] += kem(0.3, 0.44, 0.46, 0.8, p) * -0.35; }
  },
  /* yükseğe üç takla; iniş halkadan, iki tur */
  atma: {
    goster(o, p, c) {
      oku([[0, 0, 0, 0, 0, 0, 0], [0.10, -0.050, -0.012, 0, -0.06, 0, -0.10], [0.17, -0.055, 0.050, 0, 0.14, 0, 0.10], [0.44, -0.050, 0.004, 0, 0, 0, 0.05], [0.50, -0.055, -0.020, 0, -0.05, 0, 0.05], [0.60, -0.060, 0.060, -0.01, 0.10, 0.05, 0.15], [0.88, -0.055, 0.050, 0, 0.05, 0, 0.1], [1, 0, 0, 0, 0, 0, 0]], p, c); o._tik(p, 0.17, 0.58, 0.68);
      if (p > 0.15 && p < 0.47) { const t = pen(0.15, 0.47, p); o._havada(4 * t * (1 - t) * 1.75, -t * TUR * 3, yum(0, 0.10, t) * (1 - yum(0.90, 1, t))); } else if (p > 0.53) { const t = pen(0.55, 0.88, p); o._halkada(kem(0.53, 0.59, 0.86, 0.93, p), (1 - (1 - t) ** 1.8) * TUR * 3); } else o._don(X_, 0, 0);
    },
    cek(o, p) { const t = 1 - (1 - p) ** 2; o._halkada(1 - yum(0.78, 1, p), -t * TUR * 2); }
  },
  /* kapan, açıl, dön: kanatlar ters yöne savrulur */
  kelebek: {
    goster(o, p, c) {
      oku([[0, 0, 0, 0, 0, 0, 0], [0.07, -0.060, 0.050, -0.01, 0.10, 0.06, 0.10], [0.17, -0.068, 0.066, 0, 0.12, 0.10, -0.34], [0.27, -0.060, 0.050, 0, 0.05, 0.05, 0.30], [0.40, -0.072, 0.070, 0, 0.12, 0.12, -0.10], [0.56, -0.066, 0.048, 0, 0, -0.20, 0.32], [0.66, -0.060, 0.066, 0, 0.12, 0.15, -0.38], [0.76, -0.060, 0.040, 0, 0, 0, 0.25], [0.88, -0.040, 0.046, 0, 0.05, 0, 0.05], [1, 0, 0, 0, 0, 0, 0]], p, c);
      /* namlu ve öbür kanat: [an, namlu, kanat] (yarım tur) */ const K = [[0, 0, 0], [0.07, 0, 0], [0.155, 1, -1], [0.185, 1, -1], [0.255, 0, 0], [0.285, 0, 0.10], [0.345, 0, 1], [0.41, 1, -1], [0.44, 1, -1], [0.505, 0, 0], [0.62, 0, 0], [0.68, 1, -1], [0.715, 0.35, 0.2], [0.76, 1, -1], [0.825, 0, 0], [1, 0, 0]]; let i = 1; while (i < K.length - 1 && p > K[i][0]) i++; const a = K[i - 1], b = K[i], t = yum(a[0], b[0], p); const n = a[1] + (b[1] - a[1]) * t, k = a[2] + (b[2] - a[2]) * t; o._ac(n * Math.PI * 0.985, k * Math.PI * 0.985); o._tik(p, 0.10, 0.21, 0.38, 0.47, 0.64, 0.79);
      const ac = Math.min(1, kem(0.05, 0.09, 0.82, 0.88, p)); if (p > 0.50 && p < 0.625) { const u = pen(0.505, 0.62, p); o._halkada(kem(0.50, 0.525, 0.60, 0.625, p), u * u * (3 - 2 * u) * TUR * 2); } else o._don(X_, 0, ac * 0.62, { poz: KISKAC });
    },
    cek(o, p, c, bos) { const q = bos ? pen(0.12, 0.9, p) : p, n = bos ? kem(0.02, 0.36, 0.5, 0.82, q) : 1 - yum(0.18, 0.62, q); o._ac(n * Math.PI * 0.985, -n * Math.PI * 0.985); o._don(X_, 0, kem(bos ? 0 : -0.1, 0.05, 0.78, 0.96, p) * 0.62, { poz: KISKAC }); c[5] += Math.sin(q * TUR) * 0.22; }
  },
  /* açık avuçta kendi ekseninde yuvarlanır, sonra tek ağır takla */
  avci: {
    goster(o, p, c) {
      oku([[0, 0, 0, 0, 0, 0, 0], [0.12, -0.070, 0.030, -0.02, 0, 0, 0], [0.50, -0.075, 0.034, -0.02, 0, 0, 0], [0.60, -0.050, 0.020, 0, 0, 0, -0.12], [0.67, -0.050, 0.060, 0, 0.12, 0, 0.12], [0.86, -0.045, 0.012, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0]], p, c); o._avucUst(kem(0.03, 0.15, 0.46, 0.60, p) * 0.94); o._tik(p, 0.20, 0.32, 0.66);
      if (p < 0.60) { const t = pen(0.13, 0.50, p), w = kem(0.06, 0.14, 0.49, 0.57, p); o._don(X_, (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2) * TUR * 3, w, { yuk: 0.018 * w + Math.sin(t * Math.PI) * 0.012, yan: Math.sin(t * TUR) * 0.018 }); } else if (p > 0.65 && p < 0.88) { const t = pen(0.65, 0.88, p); o._havada(4 * t * (1 - t) * 1.15, t * TUR, yum(0, 0.14, t) * (1 - yum(0.86, 1, t))); } else o._don(X_, 0, 0);
    },
    cek(o, p) { const t = pen(0.10, 0.86, p); o._havada(4 * t * (1 - t) * 0.62, t * TUR, yum(0, 0.16, t) * (1 - yum(0.84, 1, t))); }
  },
  /* pervane: açık avucun üstünde yatay döner */
  hancer: {
    goster(o, p, c) {
      oku([[0, 0, 0, 0, 0, 0, 0], [0.13, -0.075, 0.020, -0.03, 0, 0, 0], [0.45, -0.080, 0.034, -0.03, 0, 0, 0], [0.72, -0.070, 0.024, -0.02, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0]], p, c); o._avucUst(kem(0.02, 0.14, 0.76, 0.92, p)); o._tik(p, 0.18, 0.27, 0.36, 0.45, 0.54, 0.63);
      const t = pen(0.13, 0.78, p), w = kem(0.06, 0.15, 0.76, 0.86, p), e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; const n = o._pn ??= V(0, -1, 0).applyQuaternion(EL_Q); o._don(n, e * TUR * 6, w, { yuk: 0.026 * w + Math.sin(t * Math.PI) * 0.030, m: V(0.012, 0, 0) });
    },
    cek(o, p) { const n = o._pn ??= V(0, -1, 0).applyQuaternion(EL_Q), t = 1 - (1 - p) ** 2; o._don(n, t * TUR * 2, 1 - yum(0.80, 1, p), { yuk: 0.030 * (1 - yum(0.7, 1, p)) }); }
  },
  /* ağır başlı: bir tur, namlusunu gösterir, iki tur daha */
  tanto: {
    goster(o, p, c) {
      oku([[0, 0, 0, 0, 0, 0, 0], [0.14, -0.070, 0.055, 0, 0.05, 0, 0.12], [0.28, -0.030, 0.105, -0.05, 0.05, 0.06, 0.10], [0.56, -0.020, 0.112, -0.05, 0, 0.14, 0.14], [0.68, -0.070, 0.060, 0, 0, 0.05, -0.20], [0.80, -0.040, 0.030, -0.02, 0, 0, 0.25], [1, 0, 0, 0, 0, 0, 0]], p, c); o._tik(p, 0.20, 0.66);
      if (p < 0.62) { const w = kem(0.12, 0.16, 0.22, 0.26, p); o._don(Z_, -TUR * yum(0.13, 0.25, p), w, { m: V(-0.004, 0, 0) }); if (p > 0.26) { /* namlu enine tutulur, ışık ağzındaki dalgadan akar */ const e = Math.sin(pen(0.28, 0.60, p) * TUR) * 0.42; o.g.quaternion.setFromAxisAngle(X_, e); } } else { const t = yum(0.62, 0.79, p); o._don(Z_, TUR * t * 2, kem(0.62, 0.65, 0.75, 0.80, p), { m: V(-0.004, 0, 0) }); }
    },
    cek(o, p) { const t = yum(0.10, 0.90, p); o._don(Z_, Math.PI * (1 + t), kem(0.05, 0.25, 0.70, 0.95, p), { m: V(-0.004, 0, 0) }); }
  },
  /* koca çember: kol da ağırlığın peşinden gider */
  kukri: {
    goster(o, p, c) {
      const t = pen(0.14, 0.66, p), e = t ** 1.5 * (1 - t * 0.0), a = e * TUR * 2; oku([[0, 0, 0, 0, 0, 0, 0], [0.12, -0.050, 0.030, 0, -0.10, 0, 0.35], [0.66, -0.060, 0.050, 0, 0, 0, 0], [0.80, -0.055, 0.020, -0.03, 0, 0, -0.25], [1, 0, 0, 0, 0, 0, 0]], p, c); const k = kem(0.10, 0.20, 0.62, 0.74, p); c[0] += Math.sin(a) * 0.030 * k; c[1] += Math.cos(a) * 0.026 * k; DONUS.multiply(DQ.setFromAxisAngle(Z_, Math.sin(a) * 0.22 * k)); o._tik(p, 0.30, 0.50, 0.62, 0.76);
      if (p < 0.70) o._halkada(kem(0.09, 0.15, 0.64, 0.70, p), a); else { const q = pen(0.72, 0.90, p); o._don(X_, q * q * (3 - 2 * q) * TUR, kem(0.71, 0.75, 0.86, 0.90, p), { yuk: Math.sin(q * Math.PI) * 0.05 }); }
    },
    cek(o, p) { const t = p * p * (3 - 2 * p); o._halkada(1 - yum(0.76, 1, p), t * TUR); }
  },
  /* bir ileri bir geri, ekseni yalpalar */
  iskelet: {
    goster(o, p, c) {
      oku(KALK, p, c); const f = (a, b, n) => { const t = pen(a, b, p); return t * t * (3 - 2 * t) * n * TUR; }, a = f(0.08, 0.32, 2.5) - f(0.34, 0.58, 3) + f(0.60, 0.88, 3.5), w = kem(0.05, 0.10, 0.86, 0.94, p); o._halkada(w, a); const y = Math.sin(pen(0.10, 0.86, p) * TUR * 2) * 0.55 * w; DONUS.multiply(DQ.setFromAxisAngle(Y_, y)); c[4] += y * 0.2; c[0] += Math.sin(p * TUR * 2) * 0.012 * w; o._tik(p, 0.18, 0.42, 0.50, 0.68, 0.78);
    },
    cek(o, p) { const f = (a, b, n) => { const t = pen(a, b, p); return t * t * (3 - 2 * t) * n * TUR; }; o._halkada(kem(-0.1, 0.02, 0.80, 1, p), f(0, 0.45, 1.5) - f(0.48, 0.92, 2.5)); }
  },
  /* pençe: durmadan döner, hızlanır, tersine geçer, yan yatar */
  karambit: {
    goster(o, p, c) {
      oku([[0, 0, 0, 0, 0, 0, 0], [0.08, -0.070, 0.066, -0.01, 0.10, 0.10, 0.05], [0.36, -0.085, 0.080, 0, 0.05, 0.35, 0.10], [0.50, -0.080, 0.070, 0, -0.20, 0.10, -0.25], [0.74, -0.075, 0.078, 0, 0.18, -0.35, 0.10], [0.90, -0.050, 0.050, 0, 0.05, 0, 0.05], [1, 0, 0, 0, 0, 0, 0]], p, c);
      const t = pen(0.05, 0.50, p), u = pen(0.50, 0.90, p), a = (t * t * 0.7 + t * 0.3) * TUR * 4.5 - (1 - (1 - u) ** 2.2) * TUR * 4.5; o._halkada(kem(0.04, 0.09, 0.87, 0.95, p), a); o._tik(p, 0.14, 0.24, 0.32, 0.39, 0.45, 0.55, 0.61, 0.68, 0.76);
    },
    cek(o, p) { const t = 1 - (1 - p) ** 1.9; o._halkada(1 - yum(0.80, 1, p), -t * TUR * 3); }
  },
  /* elin sırtından aşar: avuçtan çıkar, sırttan dolanır, avuca iner */
  yatagan: {
    goster(o, p, c) {
      oku([[0, 0, 0, 0, 0, 0, 0], [0.10, -0.070, 0.050, -0.01, 0.05, 0, 0.05], [0.30, -0.075, 0.040, -0.01, 0, 0, 0], [0.52, -0.075, 0.056, -0.01, 0.05, 0.10, 0.05], [0.76, -0.095, 0.070, 0.01, 0, 0.50, 0.18], [0.88, -0.070, 0.050, 0, 0, 0.20, 0.05], [1, 0, 0, 0, 0, 0, 0]], p, c); o._tik(p, 0.18, 0.40, 0.70);
      const tur = (a, b) => pen(a, b, p), t = p < 0.40 ? tur(0.12, 0.39) : tur(0.40, 0.65), w = kem(0.09, 0.14, 0.63, 0.68, p);
      if (p < 0.66) { /* elin çevresinde halka yol */ const f = (t * t * (3 - 2 * t)) * TUR, m = o._elM ??= EL_KONUM.clone().multiplyScalar(0.9), n = o._pn ??= V(0, -1, 0).applyQuaternion(EL_Q), y = o._py ??= V(0, 0, 1).applyQuaternion(EL_Q), R = 0.052; o._don(X_, f, w); o.g.position.copy(n).multiplyScalar((Math.cos(f) - 1) * R).addScaledVector(y, Math.sin(f) * R * 1.05); o.g.quaternion.multiply(DQ.setFromAxisAngle(Y_, Math.sin(f) * 0.18)); void m; }
      else { const q = pen(0.66, 0.90, p); o._don(X_, Math.sin(q * Math.PI) * 0.5, 0); }
    },
    cek(o, p) { const f = yum(0.05, 0.92, p) * TUR, n = o._pn ??= V(0, -1, 0).applyQuaternion(EL_Q), y = o._py ??= V(0, 0, 1).applyQuaternion(EL_Q); o._don(X_, f, 1 - yum(0.8, 1, p)); o.g.position.copy(n).multiplyScalar((Math.cos(f) - 1) * 0.05).addScaledVector(y, Math.sin(f) * 0.054); }
  }
};

/* ============================================================
   KOREOGRAFİ — KOREO tablosundaki parçaları oynatır.
   Her parça kendi el yolunu da getirir; yol tablodan bir kez
   kurulur, aralar yumuşak eğriyle dolar.
   ============================================================ */
const YOL = { H: [[-0.066, 0.066, -0.01, 0.10, 0.08, 0.12]], T: [[-0.050, 0.030, 0, 0, 0, 0.18], [-0.056, 0.056, -0.01, 0.06, 0.12, -0.10]], A: [[-0.052, -0.010, 0, -0.06, 0, -0.08], [-0.052, 0.050, 0, 0.12, 0, 0.10], [-0.050, 0.004, 0, 0, 0, 0.04]], P: [[-0.078, 0.028, -0.03, 0, 0, 0]], Y: [[-0.074, 0.032, -0.02, 0, 0, 0]], R: [[-0.060, 0.052, 0, 0.05, 0, 0.16]], S: [[-0.074, 0.044, -0.01, 0.03, 0.04, 0.04]], D: [[-0.066, 0.058, -0.01, 0.08, 0.16, 0.06]], K: [[-0.050, 0.036, -0.04, 0, 0, 0.04]], F: [[-0.074, 0.066, 0, 0.06, 0.20, 0.10]], G: [[-0.028, 0.104, -0.05, 0.04, 0.10, 0.12]] };
const yolKur = (L, tip) => { let t = 0; for (const c of tip) t = (t * 31 + c.charCodeAt(0)) % 997; const s = () => { t = (t * 37 + 11) % 997; return t / 997 - 0.5; }, Y = [[0, 0, 0, 0, 0, 0, 0]]; for (const [k, a, b] of L) { const n = YOL[k]; n.forEach((q, i) => { const u = n.length === 1 ? 0.45 : k === 'A' ? [0, 0.12, 0.96][i] : i / (n.length - 1) * 0.8 + 0.1; Y.push([a + (b - a) * u, q[0] + s() * 0.012, q[1] + s() * 0.014, q[2], q[3] + s() * 0.12, q[4] + s() * 0.22, q[5] + s() * 0.20]); }); } Y.push([1, 0, 0, 0, 0, 0, 0]); return Y; };
const PARCA = {
  H(o, t, w, n) { o._halkada(w, (t * t * (3 - 2 * t) * 0.65 + t * 0.35) * TUR * n); },
  R(o, t, w, n) { o._don(Z_, t * t * (3 - 2 * t) * TUR * n, w, { m: V(-0.004, 0, 0) }); },
  T(o, t, w) { const a = (yum(0, 0.30, t) - yum(0.70, 1, t)) * Math.PI; o._don(Z_, a, w * (0.35 + 0.65 * Math.abs(Math.sin(a))), { m: V(-0.004, 0, 0), yuk: Math.abs(Math.sin(a)) * 0.016 }); },
  A(o, t, w, n, h = 1) { o._havada(4 * t * (1 - t) * h, -t * TUR * n, yum(0, 0.12, t) * (1 - yum(0.88, 1, t))); },
  P(o, t, w, n) { const e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2, k = o._pn ??= V(0, -1, 0).applyQuaternion(EL_Q); o._don(k, (e * 0.7 + t * 0.3) * TUR * n, w, { yuk: 0.026 * w + Math.sin(t * Math.PI) * 0.022, m: V(0.012, 0, 0) }); },
  Y(o, t, w, n) { o._don(X_, t * t * (3 - 2 * t) * TUR * n, w, { yuk: 0.018 * w + Math.sin(t * Math.PI) * 0.012, yan: Math.sin(t * TUR) * 0.020 }); },
  S(o, t, w) { const f = t * t * (3 - 2 * t) * TUR, n = o._pn ??= V(0, -1, 0).applyQuaternion(EL_Q), y = o._py ??= V(0, 0, 1).applyQuaternion(EL_Q); o._don(X_, f, w); o.g.position.copy(n).multiplyScalar((Math.cos(f) - 1) * 0.052).addScaledVector(y, Math.sin(f) * 0.055); o.g.quaternion.multiply(DQ.setFromAxisAngle(Y_, Math.sin(f) * 0.18)); },
  D(o, t, w, n) { /* boğum boğum: her adımda yarım tur, arada duraklar */ const ad = n * 2, u = t * ad, i = Math.min(ad - 1, Math.floor(u)), f = u - i, e = f * f * (3 - 2 * f), git = i % 2 ? 1 - e : e, y = o._py ??= V(0, 0, 1).applyQuaternion(EL_Q); o._don(X_, (i + e) * Math.PI, w, { yuk: 0.010 * w + Math.sin(f * Math.PI) * 0.014 }); o.g.position.addScaledVector(y, (git - 0.5) * 0.034 * w); o.g.quaternion.multiply(DQ.setFromAxisAngle(Z_, Math.sin(f * Math.PI) * 0.35 * w)); },
  K(o, t, w) { /* namlu göğe dikilir, avucun üstünde durur */ const d = yum(0, 0.26, t) * (1 - yum(0.78, 1, t)), y = Math.sin(t * 23) * 0.05 * (1 - t) + Math.sin(t * 9) * 0.05; o.g.quaternion.setFromUnitVectors(X_, o._yuk ??= V(0, 1, 0)); const q = o._dq ??= new THREE.Quaternion(), yk = o._yukari(); q.setFromUnitVectors(X_, yk.normalize()); o.g.quaternion.identity().slerp(q, d); o.g.quaternion.multiply(DQ.setFromAxisAngle(Z_, y * d)).multiply(DQ.setFromAxisAngle(X_, t * TUR * d)); const n = o._pn ??= V(0, -1, 0).applyQuaternion(EL_Q); o.g.position.copy(n).multiplyScalar(0.022 * d).addScaledVector(o._yukari(), 0.066 * d); o._tutus(KAVRA, ACIK, w); },
  F(o, t, w, n) { o._halkada(w, t * TUR * n); const y = Math.sin(t * TUR * n * 0.5) * 0.75 * w; DONUS.multiply(DQ.setFromAxisAngle(Y_, y)); o.c[0] += Math.sin(t * TUR * n * 0.5) * 0.034 * w; o.c[1] += Math.sin(t * TUR * n) * 0.012 * w; },
  G(o, t) { o.g.quaternion.setFromAxisAngle(X_, Math.sin(t * TUR) * 0.55); o.g.position.set(0, 0, 0); o._tutus(KAVRA, KAVRA, 0); }
};
for (const [tip, L] of Object.entries(KOREO)) {
  const Y = yolKur(L, tip), T = []; for (const [k, a, b, n = 1] of L) if (k !== 'G') { const m = Math.max(1, Math.min(4, Math.round(Math.abs(n)))); for (let i = 0; i < m; i++) T.push(a + (b - a) * (i + 0.5) / m); if (k === 'A') T.push(b - 0.005); }
  const ilk = L.find((q) => 'HRYPS'.includes(q[0])) ?? ['R', 0, 1, 1];
  HAREKET[tip] = {
    goster(o, p, c) { oku(Y, p, c); o._tik(p, ...T); let av = 0; for (const [k, a, b, n, g] of L) { const kn = 0.028; if (k === 'P' || k === 'Y' || k === 'K') av = Math.max(av, kem(a - 0.03, a + kn, b - kn, b + 0.03, p) * (k === 'Y' ? 0.94 : 1)); if (p >= a && p < b) { o._on = true; PARCA[k](o, pen(a, b, p), k === 'A' ? 1 : kem(a, a + Math.min(kn, (b - a) * 0.25), b - Math.min(kn, (b - a) * 0.25), b, p), n, g); } } if (av > 0.002) o._avucUst(av); if (!L.some(([, a, b]) => p >= a && p < b)) o._don(X_, 0, 0); },
    cek(o, p, c, bos) { const k = ilk[0], n = Math.max(1, Math.min(2, Math.abs(Math.round(ilk[3] || 1)))) * Math.sign(ilk[3] || 1), w = bos ? kem(0, 0.14, 0.82, 1, p) : 1 - yum(0.80, 1, p); if (k === 'P' || k === 'Y') o._avucUst(w * 0.9); PARCA[k](o, bos ? yum(0.04, 0.94, p) : 1 - (1 - p) ** 2, w, n); }
  };
}

/* ------------------------------------------------------------ */
export class BicakOyunu {
  constructor(silah) {
    this.s = silah; this.el = silah.eller.sag; this.g = silah.model.grup; this.kordon = silah.model.hareketli.kordon; this.H = silah.model.halka; this.tip = silah.model.tip; this.par = silah.model.hareketli; this.sure = BICAKLAR[this.tip].sure;
    this.c = [0, 0, 0, 0, 0, 0]; this.bosta = 0; this.cekis = 1; this.oyalan = 0;
    this._m = new THREE.Matrix4(); this._n = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._qa = new THREE.Quaternion(); this._qb = new THREE.Quaternion();
    this._p = V(0, 0, 0); this._pa = V(0, 0, 0); this._pb = V(0, 0, 0); this._o = V(0, 0, 0); this._e = new THREE.Euler(); this._sal = new THREE.Vector2(); this._salH = new THREE.Vector2(); this._son = V(0, 0, 0);
    this.el.dirsek.copy(DIRSEK);
    this._halkaKur();
  }

  /** Halkanın geçtiği parmak: çevirme duruşunda işaretin orta boğumu. */
  _halkaKur() {
    this.el.parmaklariAyarla(CEVIR.p, CEVIR.b);
    const G = this.el.grup; G.updateMatrix(); this._zincir ??= [];
    const k = this.el.parmaklar[0].eklemler, M = new THREE.Matrix4();
    let z = []; for (let n = k[1]; n && n !== G; n = n.parent) z.unshift(n);
    for (const n of z) { n.updateMatrix(); M.multiply(n.matrix); }
    M.premultiply(G.matrix);                                      // el -> model uzayı
    const uc = V(0.013, 0, 0).applyMatrix4(M), yon = V(1, 0, 0).transformDirection(M);
    this.parmak = uc; this.eksenQ = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), yon);
    /* kavrama duruşuna (birim dönüş) en yakın başlangıç açısı */
    let en = 9, a0 = 0; const q = new THREE.Quaternion(), z1 = new THREE.Quaternion(), bir = new THREE.Quaternion();
    for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2; q.copy(this.eksenQ).multiply(z1.setFromAxisAngle(V(0, 0, 1), a)); const d = q.angleTo(bir); if (d < en) { en = d; a0 = a; } }
    this.a0 = a0; this._tutus(KAVRA, KAVRA, 0);
  }

  _tutus(A, B, t) {
    const k = (a, b) => a + (b - a) * t;
    this.el.parmaklariAyarla(A.p.map((f, i) => f.map((v, j) => k(v, B.p[i][j]))), A.b.map((v, j) => k(v, B.b[j])));
  }

  /** Bıçak parmakta: w=0 kavranmış, w=1 halkada; aci tur açısı. */
  _halkada(w, aci) {
    const qz = this._qb.setFromAxisAngle(this._o.set(0, 0, 1), this.a0 + aci); this._qa.copy(this.eksenQ).multiply(qz);
    this._pa.copy(this.H).applyQuaternion(this._qa).negate().add(this.parmak);
    this._q.identity().slerp(this._qa, w); this._p.set(0, 0, 0).lerp(this._pa, w);
    this.g.quaternion.copy(this._q); this.g.position.copy(this._p);
    this._tutus(KAVRA, CEVIR, w);
  }
  /** Havaya atış: h yükseklik oranı, tur açısı, w el açıklığı. */
  _havada(h, aci, w) { this.g.quaternion.setFromAxisAngle(this._o.set(0, 0, 1), aci); this.g.position.set(0.02 * h, 0, 0).addScaledVector(this._yukari(), 0.135 * h); this._tutus(KAVRA, ACIK, w); }
  /** Eksen çevresinde dönüş: merkez noktası avuçta kalır, yuk kadar avuçtan ayrılır. ac: el açıklığı. */
  _don(eksen, aci, ac = 1, { m = null, yuk = 0, yan = 0, poz = ACIK } = {}) { const g = this.g; g.quaternion.setFromAxisAngle(this._o.copy(eksen).normalize(), aci); const n = this._pb.set(0, -1, 0).applyQuaternion(EL_Q); g.position.copy(n).multiplyScalar(yuk); g.position.x += yan; if (m) g.position.add(this._pa.copy(m).applyQuaternion(g.quaternion).negate()).add(m); this._tutus(KAVRA, poz, ac); }
  /** Önkol kendi ekseninde döner, avuç göğe bakar (w: 0-1). */
  _avucUst(w) { DONUS.premultiply(DQ.setFromAxisAngle(ONKOL, AVUC_ACI * w)); }
  _tik(p, ...L) { for (let i = 0; i < L.length; i++) if (this._onceP < L[i] && p >= L[i]) ses.savur('bicak', null, 0.5); }
  _yukari() { const t = this.s.modelKok; t.updateWorldMatrix(true, false); return this._pb.set(0, 1, 0).applyQuaternion(this._qb.setFromRotationMatrix(this._n.extractRotation(t.matrixWorld)).invert()); }

  /** Kelebeğin kanadı ve sustalının namlusu: a namlu, b öbür kanat (0 = açık). */
  _ac(a, b = -a) { const h = this.par; if (h.namluG) h.namluG.rotation.z = a; if (h.kanat) h.kanat.rotation.z = b; }
  birak() { this.cekis = 1; this.oyalan = 0; this.bosta = 0; }

  guncelle(dt) {
    const s = this.s, c = this.c; c.fill(0); DONUS.identity(); let islendi = false;
    if (s.cekiliyor && s.cekmeIlerleme < dt * 4 && this.cekis >= 1) { this.cekis = 0; this.oyalan = 0; this.bosta = 0; }
    if (!s.denetliyor) this._onceP = 0;
    if (s.savuruyor) {
      this.birak();
      const p = Math.min(1, Math.max(0, s.savurmaIlerleme || 0));
      oku(s.savurmaAgir ? SAPLA : SAVUR[s.savurmaSagMi ? 0 : 1], p, c);
    } else if (s.denetliyor) {
      this.birak(); islendi = true;
      const p = Math.min(1, Math.max(0, s.denetleIlerleme || 0)), G = HAREKET[this.tip]; if (G) { islendi = G.goster(this, p, c) !== false; this._onceP = p; } else oku(GOSTERI, p, c);
      if (G) { /* kendi hareketi yukarıda işlendi */ }
      else if (p < 0.40) { const t = Math.min(1, Math.max(0, (p - 0.05) / 0.31)), y = t < 0.5 ? 2 * t * t * (1.5 - t) * 1 : 1 - 2 * (1 - t) ** 2 * (0.5 + t); this._halkada(yum(0, 0.055, p) * (1 - yum(0.355, 0.40, p)), (y * 0.55 + t * 0.45) * Math.PI * 8); }
      else if (p > 0.775 && p < 0.925) { const t = (p - 0.775) / 0.15; this._havada(4 * t * (1 - t), t * Math.PI * 4, yum(0, 0.15, t) * (1 - yum(0.86, 1, t))); }
      else islendi = false;
    } else if (this.cekis < 1) {
      /* çekiş: kından çıkar çıkmaz parmakta iki tur, avuca oturur */
      this.cekis = Math.min(1, this.cekis + dt / 0.82); const p = this.cekis, G = HAREKET[this.tip]?.cek; islendi = p < 0.94;
      if (islendi && G) G(this, p / 0.94, c); else if (islendi) { const t = 1 - (1 - p / 0.94) ** 2.1; this._halkada(1 - yum(0.76, 0.94, p), t * Math.PI * 6); }
      const k = 1 - yum(0.70, 1, p); c[1] = 0.035 * k; DONUS.setFromEuler(DONUS_E.set(0, 0, 0.18 * k));
    } else if (this.oyalan > 0) {
      const p = 1 - this.oyalan; this.oyalan = Math.max(0, this.oyalan - dt / 1.35); oku(OYALAN, p, c); islendi = p < 0.96; const G = HAREKET[this.tip]?.cek;
      if (islendi && G) G(this, p / 0.96, c, true); else if (islendi) { const t = yum(0.06, 0.92, p); this._halkada(yum(0, 0.12, p) * (1 - yum(0.86, 0.96, p)), t * Math.PI * 4); }
    } else {
      this.bosta += dt; if ((s._kosuOran ?? 0) > 0.2) this.bosta = 0;
      if (this.bosta > 11) { this.bosta = -4 - Math.random() * 6; this.oyalan = 1; }
    }
    if (!islendi) { this.g.quaternion.identity(); this.g.position.set(0, 0, 0); if (this._bozuk) { this._tutus(KAVRA, KAVRA, 0); this._ac(0, 0); } }
    this._bozuk = islendi;

    /* savuruş kökte, yumruğun çevresinde döner */
    const K = s.kok, t = s.tasiyici.position; this._q.copy(DONUS);
    K.quaternion.copy(this._q); K.position.copy(t).applyQuaternion(this._q).negate().add(t); K.position.x += c[0]; K.position.y += c[1]; K.position.z += c[2];

    /* dirsek elin ardından gelir: savururken bilek değil kol döner */
    const w = Math.min(1, this._q.angleTo(this._qa.identity()) * 2.2) * 0.86; this._pa.copy(ONKOL).applyQuaternion(this._q).multiplyScalar(-0.46).add(this._o.copy(BICAK_KONUM).add(this._pb.set(c[0], c[1], c[2])));
    this.el.dirsek.copy(DIRSEK).lerp(this._pa, w); { const d = this.el.dirsek; d.z = Math.max(0.045, d.z); d.x = Math.max(0.15, d.x); d.y = Math.min(-0.19, d.y); }     // dirsek hep sağ altta, kadrajın dışında

    if (!this.kordon) return;
    /* kordon: elin ivmesiyle savrulan sarkaç */
    const y = this._p.copy(t).add(K.position); const vx = (y.x - this._son.x) / Math.max(dt, 1e-3), vy = (y.y - this._son.y) / Math.max(dt, 1e-3); this._son.copy(y);
    this._salH.x += (-this._sal.x * 95 - this._salH.x * 7 - vx * 34) * dt; this._salH.y += (-this._sal.y * 95 - this._salH.y * 7 - vy * 26 + (islendi ? 60 : 0)) * dt;
    this._sal.x = Math.max(-1.3, Math.min(1.3, this._sal.x + this._salH.x * dt)); this._sal.y = Math.max(-1.3, Math.min(1.3, this._sal.y + this._salH.y * dt));
    this.kordon.rotation.set(this._sal.x, 0, this._sal.y);
  }
}

/* ============================================================
   RoketModel.js — OMUZDAN ATILAN İKİ ROKETATAR (görünüm)

   rpg7   çelik boru, ceviz ısı siperi, huni ağızlı arka; roket
          namlunun ucunda durur, atılınca boş boru kalır
   sapan  kapaklı kalın kovan, solunda hedefleme kutusu; atınca
          kovan bütünüyle değişir
   Uçan roketin gövdesi de buradan çıkar (kanatlar açık).
   +X ileri, birim metre. Oyun eşyasıdır, işleyişi gösterilmez.
   ============================================================ */
import * as THREE from 'three';
import { Usta, kabza, tetikTakimi, KABZA, kundakTut, tufekMalzemeleri } from './TufekUstasi.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { silahYuzeyi } from '../core/Yuzey.js';

const PI = Math.PI, E = 0.005, AGIZ = 0.300;
let M = null;
const mal = () => M ??= (() => {
  const T = tufekMalzemeleri(), m = (r, p, e, y) => silahYuzeyi(new THREE.MeshStandardMaterial({ color: r, roughness: p, metalness: e }), y ?? {});
  const yaz = (f, w = 512, h = 128) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: d, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }); };
  return { ...T, ceviz: m(0x4c2812, 0.46, 0.02, { tane: 0.06, lif: 1 }), zeytin: m(0x3d4030, 0.62, 0.12, { tane: 0.14, asinma: 0.10 }), zeytinK: m(0x2c2f25, 0.7, 0.1, { tane: 0.2 }), sari: m(0xcaa234, 0.6, 0.05), bakir: m(0xa5603a, 0.36, 0.85, { tane: 0.05 }), kum2: m(0x6d6a4c, 0.72, 0.06, { tane: 0.26, asinma: 0.06 }),
    cam: new THREE.MeshStandardMaterial({ color: 0x1c3b46, roughness: 0.06, metalness: 0.4, emissive: 0x06161c }), ekran: new THREE.MeshBasicMaterial({ color: 0x79c08a }),
    y1: yaz((c, w, h) => { c.fillStyle = '#d9d2ae'; c.font = '700 54px "Arial Narrow",Arial'; c.fillText('PG-85  T.İ.', 12, 58); c.font = '600 32px "Arial Narrow",Arial'; c.fillText('PARTİ 7-22', 12, 104); }),
    y2: yaz((c, w, h) => { c.fillStyle = '#d7cf9f'; c.font = '800 66px "Arial Narrow",Arial'; c.fillText('SAPAN', 12, 66); c.font = '600 30px "Arial Narrow",Arial'; c.fillText('GÜDÜMLÜ OMUZ FÜZESİ  130 MM', 12, 110); c.fillStyle = '#c99a2a'; c.fillRect(260, 20, 236, 12); }),
    alev: new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.4, 1.2), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }) };
})();
const yazi = (u, m, x, y, z, w, h) => { for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, s * z); if (s < 0) q.rotation.y = PI; u.g.add(q); } };

/** Roketin kendisi. Orijin: savaş başlığının borunun ağzına oturduğu yer. */
export function roketGovde(tur, { ucan = false } = {}) {
  const T = mal(), g = new THREE.Group(), u = new Usta(g);
  if (tur === 'rpg7') {
    u.t([[0, 0.0001], [0, 0.0195], [0.026, 0.0200], [0.040, 0.0225], [0.062, 0.0400], [0.070, 0.0425], [0.132, 0.0425], [0.140, 0.0415], [0.238, 0.0225], [0.246, 0.0195], [0.262, 0.0190], [0.268, 0.0150], [0.282, 0.0135], [0.286, 0.0090], [0.300, 0.0085], [0.304, 0.0001]], T.zeytin, 0, E, 0, 40);
    u.t([[0, 0.0427], [0.006, 0.0429], [0.012, 0.0427]], T.celik, 0.128, E, 0, 40); u.t([[0, 0.0428], [0.005, 0.0430], [0.010, 0.0428]], T.sari, 0.082, E, 0, 40); u.t([[0, 0.0192], [0.003, 0.0206], [0.013, 0.0206], [0.016, 0.0192]], T.celik, 0.248, E, 0, 24); u.t([[0, 0.0092], [0.014, 0.0088]], T.bakir, 0.286, E, 0, 18);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; u.t([[0, 0.0001], [0, 0.0036], [0.004, 0.0030], [0.005, 0.0001]], T.bosluk, 0.022, E + Math.cos(a) * 0.0215, Math.sin(a) * 0.0215, 8); }
    yazi(u, T.y1, 0.106, E, 0.0432, 0.050, 0.0125);
    /* itki borusu ve kuyruk */ u.t([[0, 0.0001], [0, 0.0145], [0.010, 0.0172], [0.250, 0.0172], [0.262, 0.0195]], T.kum2, -0.262, E, 0, 24); for (const x of [-0.240, -0.120, -0.020]) u.t([[0, 0.0173], [0.002, 0.0182], [0.008, 0.0182], [0.010, 0.0173]], T.koyu, x, E, 0, 24);
    if (ucan) for (let i = 0; i < 4; i++) { const k = new THREE.Group(), v = new Usta(k); v.p([[-0.250, 0.014], [-0.170, 0.014], [-0.205, 0.100], [-0.245, 0.104]], 0.0024, T.celik, 0, 0, 0, 0.0006); k.rotation.x = i * PI / 2 + PI / 4; k.position.y = E; g.add(k); }
  } else {
    u.t([[-0.42, 0.0001], [-0.42, 0.036], [-0.40, 0.044], [-0.12, 0.044], [0.10, 0.047], [0.28, 0.047], [0.33, 0.043], [0.37, 0.034], [0.40, 0.020], [0.412, 0.0001]], T.zeytinK, 0, E, 0, 36); u.t([[0, 0.0475], [0.012, 0.0475]], T.sari, 0.20, E, 0, 36); u.t([[0, 0.0345], [0.018, 0.030], [0.036, 0.0185], [0.044, 0.0001]], T.cam, 0.370, E, 0, 28);
    if (ucan) for (const [x, b, n] of [[-0.40, 0.115, 4], [-0.02, 0.105, 4]]) for (let i = 0; i < n; i++) { const k = new THREE.Group(), v = new Usta(k); v.p([[x, 0.040], [x + 0.10, 0.040], [x + 0.045, b], [x + 0.005, b]], 0.003, T.koyu, 0, 0, 0, 0.0008); k.rotation.x = i * PI / 2 + PI / 4; k.position.y = E; g.add(k); }
  }
  grubuBirlestir(g, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } });
  let alev = null; if (ucan) { alev = new THREE.Mesh(new THREE.ConeGeometry(tur === 'rpg7' ? 0.045 : 0.07, 0.75, 14, 1, true).rotateZ(PI / 2).translate(-0.375, 0, 0), T.alev); alev.visible = false; alev.position.set(tur === 'rpg7' ? -0.27 : -0.42, E, 0); g.add(alev); }
  g.traverse((n) => { if (n.isMesh) n.raycast = () => {}; }); return { g, alev };
}

/** Birinci şahıs modeli. hareketli.yuk: doldurulurken elle taşınan parça. */
export function roketatarYap(tur) {
  const T = mal(), kok = new THREE.Group(), sabit = new THREE.Group(), yuk = new THREE.Group(), u = new Usta(sabit); kok.name = tur; kok.add(sabit, yuk); const h = { yuk }; let ek;
  if (tur === 'rpg7') {
    /* boru: ağız bileziği, gövde, arka hazne, huni */
    u.t([[0, 0.0200], [0, 0.0262], [0.004, 0.0275], [0.016, 0.0275], [0.020, 0.0238], [0.42, 0.0238], [0.43, 0.0262], [0.445, 0.0262]], T.celik, AGIZ - 0.445, E, 0, 36); u.t([[0, 0.0276], [0.010, 0.0276]], T.koyu, AGIZ - 0.012, E, 0, 36);
    { const ic = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.0205, 0.34, 24, 1, true).rotateZ(PI / 2), new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.8, side: THREE.BackSide })); ic.position.set(AGIZ - 0.17, E, 0); h.ic = ic; kok.add(ic); const dp = new THREE.Mesh(new THREE.CircleGeometry(0.0205, 24).rotateY(PI / 2), T.bosluk); dp.position.set(AGIZ - 0.33, E, 0); kok.add(dp); }
    /* ceviz ısı siperi, iki yarım, çelik kuşaklar */ u.t([[0, 0.0245], [0.004, 0.0325], [0.020, 0.0345], [0.255, 0.0345], [0.271, 0.0325], [0.275, 0.0245]], T.ceviz, -0.430, E, 0, 40); for (const x of [-0.412, -0.300, -0.182]) { u.t([[0, 0.0346], [0.0015, 0.0358], [0.0125, 0.0358], [0.014, 0.0346]], T.celik, x, E, 0, 40); u.k(0.012, 0.010, 0.010, T.koyu, x + 0.007, E - 0.037, 0, 0.002); } u.dikis(-0.424, -0.162, E, 0.0692, 0.0014);
    u.t([[0, 0.0540], [0.004, 0.0565], [0.014, 0.0540], [0.080, 0.0350], [0.094, 0.0330], [0.150, 0.0330], [0.176, 0.0262], [0.190, 0.0250]], T.celik, -0.620, E, 0, 40); { const k = new THREE.Mesh(new THREE.CircleGeometry(0.050, 32).rotateY(-PI / 2), T.bosluk); k.position.set(-0.612, E, 0); kok.add(k); }
    /* kabza, tetik, arka tutamak */ u.p([[-0.052, -0.014], [-0.050, -0.040], [-0.012, -0.050], [0.052, -0.048], [0.062, -0.030], [0.062, -0.014]], 0.030, T.koyu, 0, 0, 0, 0.004); kabza(u, -0.008, T.ceviz, T, { sivri: true }); tetikTakimi(u, 0.036, T, T.celik); u.k(0.010, 0.022, 0.008, T.celik, -0.040, -0.024, 0, 0.002, -0.5); u.civata(0.045, -0.036, 0.031, T.koyu, 0.0042); u.civata(-0.028, -0.034, 0.031, T.koyu, 0.0036);
    { const t = new THREE.Group(), v = new Usta(t); v.k(0.0055, 0.020, 0.0065, T.parlak, 0, -0.008, 0, 0.002); t.position.set(0.036, -0.046, 0); h.tetik = t; kok.add(t); }
    u.k(0.026, 0.012, 0.024, T.koyu, -0.128, -0.026, 0, 0.003); kabza(u, -0.120, T.ceviz, T, { sivri: true, egim: 0.42 });
    /* açılır gez ve arpacık */ u.k(0.030, 0.008, 0.016, T.koyu, 0.205, 0.030, 0, 0.002); u.k(0.006, 0.046, 0.005, T.koyu, 0.210, 0.056, 0, 0.001); u.t([[0, 0.0080], [0.005, 0.0080], [0.005, 0.0062], [0, 0.0062]], T.koyu, 0.2075, 0.080, 0, 18); u.k(0.040, 0.008, 0.018, T.koyu, 0.020, 0.030, 0, 0.002); u.k(0.004, 0.052, 0.014, T.koyu, 0.012, 0.058, 0, 0.001); u.k(0.0045, 0.012, 0.004, T.bosluk, 0.012, 0.074, 0, 0.0004);
    /* solda optik: gövde, mercek yuvası, lastik göz siperi */ { const og = new THREE.Group(), u = new Usta(og); og.scale.set(0.74, 0.62, 0.62); og.position.set(0.010, 0.018, -0.020); sabit.add(og); u.k(0.050, 0.030, 0.026, T.koyu, -0.030, 0.012, -0.036, 0.003); u.p([[-0.095, 0.020], [-0.098, 0.066], [-0.080, 0.080], [0.020, 0.080], [0.046, 0.066], [0.046, 0.030], [0.020, 0.018]], 0.040, T.koyu, 0, 0, -0.064, 0.006); u.k(0.070, 0.004, 0.0016, T.celik, -0.026, 0.064, -0.0845, 0.0006); u.civata(-0.074, 0.034, 0.170, T.celik, 0.005); u.civata(0.026, 0.034, 0.170, T.celik, 0.005); u.t([[0, 0.0001], [0, 0.017], [0.024, 0.019], [0.028, 0.0165]], T.koyu, 0.042, 0.050, -0.064, 28); u.t([[0, 0.0155], [0.001, 0.0001]], T.cam, 0.0702, 0.050, -0.064, 24); u.t([[0, 0.020], [0.010, 0.0235], [0.034, 0.018], [0.044, 0.016]], T.kaucuk, -0.136, 0.052, -0.064, 28); u.t([[0, 0.0001], [0.0015, 0.0165]], T.cam, -0.126, 0.052, -0.064, 24); for (const x of [-0.060, 0.010]) u.t([[0, 0.0001], [0, 0.0075], [0.010, 0.0070], [0.011, 0.0001]], T.koyu, x, 0.086, -0.064, 14); }
    /* kayış halkaları ve kayış */ for (const x of [0.150, -0.450]) u.k(0.012, 0.012, 0.016, T.koyu, x, E - 0.030, 0.006, 0.002); { const e = new THREE.CatmullRomCurve3([[0.150, -0.036, 0.008], [0.05, -0.120, 0.020], [-0.16, -0.165, 0.024], [-0.36, -0.110, 0.018], [-0.450, -0.036, 0.008]].map((q) => new THREE.Vector3(...q))), m = new THREE.Mesh(new THREE.TubeGeometry(e, 40, 0.0055, 5), T.haki); m.scale.z = 1; sabit.add(m); }
    const r = roketGovde('rpg7'); yuk.add(r.g); yuk.position.x = AGIZ; h.yukYeri = new THREE.Vector3(AGIZ, 0, 0);
    ek = { uc: AGIZ + 0.02, y: E, sol: kundakTut(0.168, E - 0.0275, 0.0275), tasi: kundakTut(0.100, E - 0.0425, 0.0425), nisan: [0.050, -0.060], arka: -0.60, on: AGIZ + 0.30 };
  } else {
    const Y = 0.064, r0 = 0.0600; const v = new Usta(yuk);
    /* atılıp yenilenen kovan */ v.t([[0, r0], [0.94, r0]], T.zeytin, -0.52, Y, 0, 44); for (const x of [-0.36, -0.12, 0.10, 0.30]) v.t([[0, r0], [0.003, r0 + 0.004], [0.017, r0 + 0.004], [0.020, r0]], T.zeytinK, x, Y, 0, 44);
    for (const [x, s] of [[-0.575, 1], [0.410, -1]]) { v.t([[0, 0.0001], [0, 0.066], [0.006, 0.074], [0.056, 0.074], [0.064, 0.066], [0.064, 0.0600]], T.kaucuk, x, Y, 0, 44); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, q = v.k(0.046, 0.006, 0.012, T.kaucuk, x + 0.031, Y + Math.cos(a) * 0.0755, Math.sin(a) * 0.0755, 0.002); q.rotation.x = -a; } void s; }
    yazi(v, T.y2, -0.02, Y + 0.004, r0 + 0.0012, 0.19, 0.0475); v.t([[0, r0 + 0.0004], [0.014, r0 + 0.0004]], T.sari, 0.355, Y, 0, 44);
    /* omuz yastığı, kabza takımı */ u.p([[-0.250, 0.000], [-0.250, -0.012], [-0.200, -0.030], [-0.120, -0.030], [-0.080, -0.012], [-0.080, 0.000]], 0.074, T.kaucuk, 0, 0.012, 0, 0.007); u.p([[-0.052, 0.012], [-0.052, -0.038], [-0.012, -0.050], [0.056, -0.048], [0.074, -0.030], [0.128, -0.022], [0.128, 0.012]], 0.036, T.polimer, 0, 0, 0, 0.005); kabza(u, -0.008, T.polimer, T); tetikTakimi(u, 0.036, T, T.polimer, true); u.yarik([0.084, 0.096, 0.108, 0.120], -0.004, 0.005, 0.018, 0.037, T.bosluk);
    { const t = new THREE.Group(), q = new Usta(t); q.k(0.0055, 0.020, 0.0065, T.koyu, 0, -0.008, 0, 0.002); t.position.set(0.036, -0.046, 0); h.tetik = t; kok.add(t); }
    /* solda hedefleme kutusu: mercekler, ekran, tutamak */ { const og = new THREE.Group(), u = new Usta(og); og.scale.set(0.84, 0.70, 0.70); og.position.set(0.02, 0.016, -0.036); sabit.add(og);
    u.p([[-0.110, 0.020], [-0.110, 0.128], [-0.092, 0.140], [0.066, 0.140], [0.096, 0.120], [0.096, 0.026], [0.080, 0.014], [-0.094, 0.014]], 0.092, T.zeytinK, 0, 0, -0.118, 0.008); u.k(0.070, 0.040, 0.024, T.koyu, 0.000, 0.062, -0.066, 0.003);
    u.t([[0, 0.0001], [0, 0.029], [0.020, 0.030], [0.024, 0.026]], T.koyu, 0.092, 0.092, -0.128, 32); u.t([[0, 0.0255], [0.0012, 0.0001]], T.cam, 0.1165, 0.092, -0.128, 28); u.t([[0, 0.0001], [0, 0.013], [0.014, 0.013], [0.016, 0.011]], T.koyu, 0.092, 0.042, -0.108, 22); u.t([[0, 0.0108], [0.001, 0.0001]], T.cam, 0.1085, 0.042, -0.108, 20);
    u.p([[-0.140, 0.052], [-0.140, 0.120], [-0.108, 0.128], [-0.108, 0.044]], 0.066, T.kaucuk, 0, 0, -0.112, 0.008); { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.046, 0.040).rotateY(-PI / 2), T.ekran); e.position.set(-0.1492, 0.086, -0.112); og.add(e); h.ekran = e; }
    for (const [y, m] of [[0.120, T.sari], [0.104, T.koyu], [0.088, T.koyu], [0.072, T.isaretKirmizi]]) u.k(0.010, 0.008, 0.0016, m, -0.082, y, -0.1645, 0.0006); u.yarik([-0.040, -0.024, -0.008, 0.008, 0.024, 0.040], 0.110, 0.006, 0.028, 0.001, T.bosluk); for (const x of [-0.05, -0.034, -0.018, -0.002, 0.014, 0.030]) u.k(0.006, 0.040, 0.0016, T.bosluk, x, 0.086, -0.1642, 0.0004); }
    h.yukYeri = new THREE.Vector3();
    ek = { uc: 0.47, y: Y, sol: kundakTut(0.200, Y - r0 - 0.003, r0 + 0.003, { kavis: 0.55 }), tasi: null, nisan: [0.077, -0.114], arka: -0.57, on: 0.47 };
  }
  for (const g of [sabit, yuk, h.tetik]) grubuBirlestir(g, { koru: h.ekran ? [h.ekran] : [], geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } });
  const namlu = new THREE.Object3D(); namlu.position.set(ek.uc, ek.y, 0); kok.add(namlu); kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });
  return { grup: kok, namluNoktasi: namlu, kovanNoktasi: null, roketatar: tur, hareketli: h, elTutuslari: { sag: { ...KABZA, konum: new THREE.Vector3(-0.020, -0.052, 0.030) }, sol: ek.sol, tasi: ek.tasi ?? ek.sol }, nisanYuksekligi: ek.nisan[0], nisanYana: ek.nisan[1], noktalar: { mermi: [ek.on - 0.1, ek.y] }, olcu: { arka: ek.arka, uc: ek.on, namluBas: 0.05, namluY: ek.y, ust: 0.09 } };
}

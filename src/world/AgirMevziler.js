/* ============================================================
   AgirMevziler.js — AKKOR UÇAKSAVAR VE HAVAN MEVZİLERİ (görünüm ve yer)

   Akkor: çift döner namlulu, radarlı uçaksavar. Çatal döner, silah
   muylusunda kalkar iner.

   Havanın tabanı yere oturur; boru küresinde döner, ön ayaklar
   boru kalktıkça açılıp kapanır.

   Yerel eksen: +Z namlu yönü. Mevzi kuzeye (−Z) bakar.
   Adlar ve ölçüler oyun içindir, gerçek bir silahın tarifi değildir.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from './YapiMalzeme.js';
import { donatim } from './Mimar.js';
import { pahli } from './Kaporta.js';
import { elYap, elYonu } from '../weapons/El.js';
import * as E from './Esya.js';

const PI = Math.PI, HK = 0x4a5238, KY = 0x24282a, CK = 0x181b1c;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const parca = (ciz, ad) => { const K = new Kurucu(KATMAN), g = new THREE.Group(); ciz(K); K.bitir(g, yapiMalzemeleri(), { ad, golgesiz: ['atlas', 'cam'] }); g.name = ad; g.traverse((n) => { n.userData.birlestirme = false; n.raycast = () => {}; }); return g; };

/** Yerler: [x, z] istenen nokta; boş yer aranır. bak: sıfır yönü (0 = kuzey). */
const AKKORLAR = [[-51, 13, -0.42], [10.8, 15.5, -0.42], [51, 13, 0.42]], HAVANLAR = [[-34, 30], [36, 32]];

/* ---------------- AKKOR ----------------
   İki yanda altışar namlulu döner top, ortada nişan camı ve ateş
   bilgisayarı, arkada dönen radar. Namlu demetleri, tamburlar ve
   radar ayrı parçadır; hareketleri entities/AgirSilah.js verir. */
export const AKKOR = { muylu: 1.20, x: 0.33, agiz: [0.33, 0, 1.56], goz: [0, 0.315, -0.96], cam: [0, 0.318, -0.10], tambur: 600 };
export function akkorModeli() {
  const kok = new THREE.Group(), cik = { kok }; kok.name = 'akkor'; const ZR = 0x3d4632, ZA = 0x4c573d, GR = 0x2b2f31, KR = 0x15181a, SR = 0xc9a43a;
  /* kaide: dört ayaklı döküm tabla, dişli çember, kablolar */
  kok.add(parca((K) => {
    K.torna([[0.40, 0.03], [0.44, 0.05], [0.44, 0.10], [0.36, 0.13], [0.23, 0.17], [0.205, 0.22], [0.195, 0.52], [0.235, 0.56], [0.25, 0.60], [0.25, 0.645], [0.21, 0.655]], 0, 0, 0, 'saten', ZR, { s: 40 }); for (let i = 0; i < 4; i++) { K.it(0, 0, 0, PI / 4 + i * PI / 2); pahli(K, 0.16, 0.075, 0.44, 0, 0.06, 0.52, 'saten', ZR, { pah: 0.018 }); K.torna([[0.10, 0], [0.11, 0.008], [0.11, 0.028], [0.07, 0.042]], 0, 0.0, 0.72, 'metal', GR, { s: 22 }); K.torna([[0.022, 0], [0.024, 0.004], [0.024, 0.075], [0.034, 0.08], [0.034, 0.105], [0.02, 0.112]], 0, 0.035, 0.72, 'metal', KR, { s: 6 }); K.profil([[0, 0], [0.24, 0], [0, 0.26]], 0.022, 0, 0.13, 0.20, 'saten', ZR, { ry: -PI / 2 }); K.cek(); }
    for (let i = 0; i < 16; i++) K.torna([[0.010, 0], [0.010, 0.010], [0.004, 0.013]], Math.sin(i * PI / 8) * 0.40, 0.10, Math.cos(i * PI / 8) * 0.40, 'metal', KR, { s: 6 }); for (let i = 0; i < 48; i++) { const a = i * PI / 24; K.kutu(0.012, 0.030, 0.012, Math.sin(a) * 0.252, 0.605, Math.cos(a) * 0.252, 'metal', GR, { ry: a }); }
    pahli(K, 0.20, 0.24, 0.10, 0, 0.36, -0.235, 'saten', ZA, { pah: 0.012 }); K.kutu(0.14, 0.09, 0.004, 0, 0.40, -0.287, 'saten', SR); for (let i = 0; i < 5; i++) K.kutu(0.13, 0.006, 0.006, 0, 0.275 + i * 0.013, -0.287, 'metal', KR); for (const q of [-1, 1]) K.boru([[q * 0.06, 0.25, -0.26], [q * 0.10, 0.12, -0.36], [q * 0.22, 0.03, -0.56], [q * 0.40, 0.025, -0.74]], 0.014, 'duz', 0x111312, { s: 8 });
  }, 'akkor-kaide'));
  const kule = cik.kule = new THREE.Group(); kule.position.y = 0.655; kok.add(kule);
  kule.add(parca((K) => {
    K.torna([[0.245, 0], [0.26, 0.012], [0.26, 0.055], [0.19, 0.075]], 0, 0, 0, 'saten', ZA, { s: 36 }); pahli(K, 0.30, 0.05, 0.34, 0, 0.09, -0.02, 'saten', ZA, { pah: 0.014 });
    /* çatal: iki yana açılan kalın kollar, muylu yatakları */ for (const s of [-1, 1]) { K.profil([[-0.15, 0.10], [0.13, 0.10], [0.085, 0.36], [0.075, 0.55], [0.045, 0.62], [-0.045, 0.62], [-0.075, 0.55], [-0.095, 0.36]], 0.046, s * 0.158, 0, 0, 'saten', ZA, { ry: PI / 2 }); K.torna([[0.062, 0], [0.066, 0.006], [0.066, 0.030], [0.045, 0.040], [0.020, 0.042]], s * 0.178, 0.545, 0, 'metal', GR, { rz: -s * PI / 2, s: 26 }); for (let i = 0; i < 6; i++) K.torna([[0.007, 0], [0.007, 0.006], [0.002, 0.008]], s * 0.205, 0.545 + Math.cos(i * PI / 3) * 0.052, Math.sin(i * PI / 3) * 0.052, 'metal', KR, { rz: -s * PI / 2, s: 6 }); K.kutu(0.006, 0.10, 0.07, s * 0.184, 0.27, -0.01, 'metal', GR); }
    /* arkadaki direk: radar burada döner */ K.cubuk([-0.13, 0.10, -0.10], [-0.64, 0.16, -0.16], 0.024, 'saten', ZA, { s: 12 }); K.cubuk([-0.64, 0.15, -0.16], [-0.64, 0.58, -0.16], 0.024, 'saten', ZA, { s: 14 }); K.torna([[0.034, 0], [0.038, 0.006], [0.038, 0.05], [0.028, 0.06]], -0.64, 0.56, -0.16, 'metal', GR, { s: 20 }); K.boru([[-0.625, 0.56, -0.16], [-0.60, 0.4, -0.14], [-0.60, 0.2, -0.14], [-0.15, 0.13, -0.09]], 0.008, 'duz', 0x111312, { s: 7 });
  }, 'akkor-catal'));
  const radar = cik.radar = new THREE.Group(); radar.scale.setScalar(0.74); radar.position.set(-0.64, 0.62, -0.16); kule.add(radar); radar.add(parca((K) => { K.torna([[0.024, 0], [0.024, 0.05]], 0, 0, 0, 'metal', GR, { s: 14 }); pahli(K, 0.52, 0.115, 0.055, 0, 0.10, 0, 'saten', 0xb9bcae, { pah: 0.020 }); K.kutu(0.47, 0.075, 0.004, 0, 0.10, 0.029, 'saten', 0x8c9084); pahli(K, 0.12, 0.06, 0.07, 0, 0.09, -0.045, 'saten', ZA, { pah: 0.012 }); }, 'akkor-radar'));
  const silah = cik.silah = new THREE.Group(); silah.position.y = AKKOR.muylu - 0.655; kule.add(silah);
  silah.add(parca((K) => {
    /* mil ve orta gövde: ateş bilgisayarı */ K.torna([[0.036, -0.30], [0.036, 0.30]], 0, 0, 0, 'metal', GR, { rz: PI / 2, s: 20 }); pahli(K, 0.205, 0.17, 0.40, 0, 0.055, -0.13, 'saten', ZA, { pah: 0.022 }); pahli(K, 0.15, 0.05, 0.20, 0, 0.155, -0.15, 'saten', ZR, { pah: 0.014 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) K.kutu(0.004, 0.09, 0.010, s * 0.103, 0.055, -0.24 + i * 0.03, 'metal', KR);
    /* gösterge ve kabzalar */ pahli(K, 0.215, 0.135, 0.030, 0, 0.075, -0.345, 'saten', KR, { pah: 0.012, rx: 0.10 }); for (const s of [-1, 1]) { K.boru([[s * 0.03, 0.03, -0.34], [s * 0.075, 0.045, -0.385], [s * 0.095, 0.045, -0.43], [s * 0.095, 0.03, -0.455]], 0.012, 'metal', GR, { s: 10 }); K.boru([[s * 0.03, -0.04, -0.32], [s * 0.075, -0.075, -0.385], [s * 0.095, -0.085, -0.43], [s * 0.095, -0.080, -0.455]], 0.012, 'metal', GR, { s: 10 }); K.torna([[0.013, 0], [0.019, 0.006], [0.0172, 0.03], [0.0192, 0.06], [0.0172, 0.095], [0.013, 0.102]], s * 0.095, -0.076, -0.455, 'duz', 0x14171a, { s: 18 }); for (let i = 0; i < 6; i++) K.torna([[0.0188, 0], [0.0196, 0.002], [0.0188, 0.004]], s * 0.095, -0.064 + i * 0.013, -0.455, 'duz', 0x0c0e10, { s: 16 }); K.torna([[0.008, 0], [0.008, 0.006], [0.004, 0.008]], s * 0.095, 0.026, -0.455, 'saten', 0xb5342b, { s: 12 }); }
    /* nişan camının çerçevesi */ for (const s of [-1, 1]) K.boru([[s * 0.075, 0.17, -0.10], [s * 0.112, 0.215, -0.10], [s * 0.112, 0.385, -0.10], [s * 0.092, 0.41, -0.10]], 0.0055, 'metal', KR, { s: 8 }); K.cubuk([-0.094, 0.41, -0.10], [0.094, 0.41, -0.10], 0.0055, 'metal', KR, { s: 8 }); K.torna([[0.026, 0], [0.030, 0.004], [0.030, 0.05], [0.024, 0.06]], 0, 0.175, -0.10, 'metal', KR, { rx: PI / 2, s: 20 });
    /* sağda kamera küresi */ K.cubuk([0.17, 0.05, 0.16], [0.17, 0.13, 0.16], 0.020, 'saten', ZA, { s: 14 }); K.kure(0.060, 0.17, 0.175, 0.16, 'saten', ZR, { s: 26 }); K.torna([[0.034, 0], [0.038, 0.004], [0.038, 0.014], [0.030, 0.016]], 0.17, 0.182, 0.206, 'metal', KR, { rx: PI / 2, s: 22 }); K.torna([[0.016, 0], [0.018, 0.003], [0.018, 0.012]], 0.17, 0.140, 0.202, 'metal', KR, { rx: PI / 2, s: 18 });
    for (const s of [-1, 1]) { const x = s * AKKOR.x;
      /* döner top gövdesi: motor, rulman yatağı, besleyici */ K.torna([[0.001, -0.412], [0.040, -0.410], [0.052, -0.40], [0.070, -0.385], [0.074, -0.27], [0.092, -0.25], [0.096, -0.10], [0.096, 0.14], [0.108, 0.155], [0.108, 0.20], [0.090, 0.22], [0.080, 0.30], [0.066, 0.315]], x, 0, 0, 'saten', GR, { rx: PI / 2, s: 34 }); for (let i = 0; i < 7; i++) K.torna([[0.0742, 0], [0.079, 0.002], [0.079, 0.006], [0.0742, 0.008]], x, 0, -0.375 + i * 0.014, 'metal', KR, { rx: PI / 2, s: 30 }); pahli(K, 0.13, 0.11, 0.17, x, -0.085, -0.02, 'saten', ZA, { pah: 0.014 }); pahli(K, 0.075, 0.05, 0.20, x + s * 0.075, 0.055, -0.02, 'saten', ZA, { pah: 0.012 }); for (let i = 0; i < 8; i++) K.torna([[0.007, 0], [0.007, 0.007], [0.002, 0.009]], x + Math.cos(i * PI / 4) * 0.098, Math.sin(i * PI / 4) * 0.098, 0.20, 'metal', KR, { rx: PI / 2, s: 6 });
      /* yan zırh, uyarı şeridi */ K.profil([[-0.34, -0.12], [0.10, -0.15], [0.27, -0.05], [0.27, 0.10], [0.12, 0.17], [-0.26, 0.17], [-0.34, 0.10]], 0.012, x + s * 0.135, 0, 0, 'saten', ZA, { ry: PI / 2 }); for (let i = 0; i < 4; i++) K.kutu(0.003, 0.018, 0.030, x + s * 0.1425, 0.135, -0.22 + i * 0.052, 'saten', i % 2 ? 0x1a1c1a : SR, { rx: 0.5 }); for (const [y, z] of [[0.11, -0.28], [0.12, 0.13], [-0.09, -0.28], [-0.10, 0.10]]) K.torna([[0.009, 0], [0.009, 0.005], [0.003, 0.007]], x + s * 0.141, y, z, 'metal', KR, { rz: -s * PI / 2, s: 6 }); K.cubuk([x + s * 0.09, 0.03, -0.12], [x + s * 0.135, 0.03, -0.12], 0.014, 'metal', GR); K.cubuk([x + s * 0.09, -0.02, 0.12], [x + s * 0.135, -0.02, 0.12], 0.014, 'metal', GR);
      /* fişek oluğu: tamburdan besleyiciye */ for (let i = 0; i < 6; i++) K.kutu(0.085, 0.012, 0.105, x, -0.150 - i * 0.017, -0.02 + i * 0.004, 'metal', i % 2 ? GR : KR); }
  }, 'akkor-govde'));
  /* tamburlar */
  cik.tambur = [-1, 1].map((s) => { const g = parca((K) => { K.torna([[0.001, -0.155], [0.120, -0.155], [0.150, -0.145], [0.155, -0.13], [0.155, 0.13], [0.150, 0.145], [0.120, 0.155], [0.001, 0.155]], 0, 0, 0, 'saten', ZA, { rx: PI / 2, s: 38 }); for (const z of [-0.09, 0, 0.09]) K.torna([[0.155, -0.006], [0.160, -0.003], [0.160, 0.003], [0.155, 0.006]], 0, 0, z, 'saten', ZR, { rx: PI / 2, s: 38 }); for (const z of [-0.156, 0.156]) { for (let i = 0; i < 6; i++) K.kutu(0.018, 0.10, 0.006, Math.sin(i * PI / 3) * 0.075, Math.cos(i * PI / 3) * 0.075, z, 'saten', ZR, { rz: -i * PI / 3 }); K.torna([[0.030, -0.008], [0.034, -0.004], [0.034, 0.004], [0.030, 0.008]], 0, 0, z, 'metal', GR, { rx: PI / 2, s: 18 }); } K.kutu(0.09, 0.045, 0.003, 0, 0.156, 0.045, 'saten', SR, { rx: PI / 2 }); }, 'akkor-tambur'); g.position.set(s * AKKOR.x, -0.40, 0.01); g.userData.y = -0.40; silah.add(g); return g; });
  /* namlu demetleri */
  cik.nam = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * AKKOR.x, 0, 0.30); g.add(parca((K) => { K.torna([[0.020, 0], [0.020, 1.16]], 0, 0, 0, 'metal', KR, { rx: PI / 2, s: 14 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3, x = Math.cos(a) * 0.046, y = Math.sin(a) * 0.046; K.torna([[0.0170, 0], [0.0170, 0.34], [0.0145, 0.36], [0.0140, 1.24], [0.0165, 1.245], [0.0165, 1.265], [0.0078, 1.265], [0.0078, 1.18]], x, y, 0, 'metal', 0x4a4f53, { rx: PI / 2, s: 14 }); } for (const z of [0.05, 0.46, 0.84, 1.17]) K.torna([[0.040, -0.012], [0.069, -0.012], [0.072, -0.008], [0.072, 0.008], [0.069, 0.012], [0.040, 0.012]], 0, 0, z, 'metal', GR, { rx: PI / 2, s: 28 }); }, 'akkor-namlu')); silah.add(g); return g; });
  /* cam ve gösterge */
  const cam = new THREE.Mesh(new THREE.PlaneGeometry(0.215, 0.185), new THREE.MeshPhysicalMaterial({ color: 0x9fd0b8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide })); cam.position.set(...AKKOR.cam); cam.userData.birlestirme = false; cam.raycast = () => {}; silah.add(cam);
  const cz = document.createElement('canvas'); cz.width = 256; cz.height = 160; const dk = new THREE.CanvasTexture(cz); dk.colorSpace = THREE.SRGBColorSpace; const ek = new THREE.Mesh(new THREE.PlaneGeometry(0.180, 0.1125), new THREE.MeshBasicMaterial({ map: dk, toneMapped: false })); ek.position.set(0, 0.080, -0.363); ek.rotation.set(0.10, PI, 0, 'YXZ'); ek.userData.birlestirme = false; ek.raycast = () => {}; silah.add(ek);
  /** Gösterge: mermi, ısı, izlenen uçak. */
  cik.ekran = (v) => { const im = `${v.mermi}|${Math.round(v.isi * 20)}|${v.hedef}|${v.dol > 0 ? 1 : 0}|${v.oto ? 1 : 0}`; if (im === cik._im) return; cik._im = im; const c = cz.getContext('2d'), Y = '#9dffb0'; c.fillStyle = '#04110a'; c.fillRect(0, 0, 256, 160); c.strokeStyle = 'rgba(157,255,176,.16)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, i * 20 + 0.5); c.lineTo(256, i * 20 + 0.5); c.stroke(); } c.fillStyle = Y; c.font = '600 58px monospace'; c.fillText(String(v.mermi).padStart(3, '0'), 14, 60); c.font = '600 19px monospace'; c.fillText(v.dol > 0 ? 'TAMBUR' : v.isi > 0.92 ? 'SOGU' : 'HAZIR', 142, 34); c.fillText(v.hedef ? v.hedef + ' m' : 'HAVA BOS', 142, 58); c.strokeStyle = Y; c.lineWidth = 2; c.strokeRect(14, 86, 228, 20); c.fillStyle = v.isi > 0.75 ? '#ff6b4a' : Y; c.fillRect(17, 89, 222 * Math.min(1, v.isi), 14); c.fillStyle = Y; c.font = '600 17px monospace'; c.fillText('ISI', 14, 132); c.fillText(v.oto ? 'OTOMATIK' : 'ELLE', 142, 132); dk.needsUpdate = true; };
  cik.ekran({ mermi: AKKOR.tambur, isi: 0, hedef: 0, dol: 0, oto: true });
  cik.eg = new THREE.Group(); cik.eg.rotation.y = -PI / 2; silah.add(cik.eg); cik.golgele = () => kok.traverse((n) => { if (n.isMesh && n !== cam && n !== ek) { n.castShadow = true; n.receiveShadow = true; } }); cik.golgele(); return cik;
}
/** Kabzadaki eller; yalnız başına geçilince kurulur. */
export function akkorElleri(m) {
  const g = new THREE.Group(); m.eg.add(g); const L = {};
  for (const [t, s] of [['sag', 1], ['sol', -1]]) { const e = elYap(t); e.grup.rotation.copy(elYonu([0.93, -0.30, -s * 0.18], [0.02, s * 0.10, s * 1])); e.grup.position.set(-0.468, -0.022, s * (0.095 + 0.030)); e.parmaklariAyarla([[0.55, 1.05, 0.5, 0.03], [0.98, 1.22, 0.62], [1.02, 1.24, 0.62], [1.05, 1.24, 0.62]], [0.10, -0.25, 0.25, 0.2]); g.add(e.grup); L[t] = e; }
  g.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; n.raycast = () => {}; } }); return { g, ...L };
}

/* ---------------- HAVAN ---------------- */
export const HAVAN = { L: 1.30, dip: 0.10, bilezik: 0.86, ayak: [0.30, 0.66] };
export function havanModeli() {
  const kok = new THREE.Group(), cik = { kok, yukselis: 60 }; kok.name = 'havan-topu';
  /* taban: kaburgalı döner tabla; yerde durur, yönle birlikte döner */
  kok.add(parca((K) => { K.torna([[0.36, 0], [0.38, 0.015], [0.37, 0.045], [0.20, 0.062], [0.10, 0.09], [0.075, 0.095], [0.001, 0.085]], 0, 0, 0, 'metal', HK, { s: 34 }); for (let i = 0; i < 8; i++) K.kutu(0.022, 0.034, 0.26, Math.sin(i * PI / 4) * 0.22, 0.060, Math.cos(i * PI / 4) * 0.22, 'metal', HK, { ry: i * PI / 4, rx: 0.12 }); for (const s of [-1, 1]) K.simit(0.045, 0.009, s * 0.37, 0.05, 0, 'metal', KY, { ry: PI / 2, s: 14 }); }, 'havan-taban'));
  const boru = cik.boru = new THREE.Group(); boru.position.y = HAVAN.dip; kok.add(boru); const n = cik.namlu = parca((K) => {
    const L = HAVAN.L; K.kure(0.034, 0, 0, 0, 'metal', KY, { s: 14 }); K.torna([[0.030, 0.02], [0.058, 0.035], [0.064, 0.06], [0.064, 0.115], [0.056, 0.13], [0.054, 0.30], [0.0525, L - 0.05], [0.060, L - 0.045], [0.060, L - 0.004], [0.057, L], [0.0445, L], [0.0435, L - 0.35], [0.001, L - 0.36]], 0, 0, 0, 'metal', HK, { s: 26 }); K.torna([[0.0432, L - 0.34], [0.0438, L - 0.002]], 0, 0, 0, 'duz', 0x0a0c0b, { s: 24 }); for (let i = 0; i < 9; i++) K.torna([[0.0555, 0], [0.060, 0.004], [0.060, 0.010], [0.0555, 0.014]], 0, 0.16 + i * 0.021, 0, 'metal', HK, { s: 24 });
    /* bilezik, geri tepme yayları, yatay ayar çarkı */ const b = HAVAN.bilezik; K.torna([[0.054, b - 0.035], [0.074, b - 0.03], [0.074, b + 0.03], [0.054, b + 0.035]], 0, 0, 0, 'metal', KY, { s: 24 }); for (const s of [-1, 1]) K.torna([[0.018, -0.16], [0.020, -0.155], [0.020, 0.0], [0.018, 0.005]], s * 0.058, b, 0.070, 'metal', KY, { s: 12 }); K.kutu(0.24, 0.032, 0.036, 0, b - 0.10, 0.098, 'metal', KY); K.cubuk([-0.12, b - 0.10, 0.098], [-0.20, b - 0.10, 0.098], 0.009, 'metal', KY); K.simit(0.034, 0.006, -0.20, b - 0.10, 0.098, 'metal', KY, { ry: PI / 2, s: 16 });
    /* nişan dürbünü (solda) */ K.kutu(0.05, 0.03, 0.03, 0.085, b, 0.03, 'metal', KY); K.torna([[0.024, 0], [0.027, 0.004], [0.027, 0.022], [0.020, 0.028]], 0.125, b - 0.02, 0.03, 'saten', HK, { s: 18 }); K.kutu(0.036, 0.095, 0.036, 0.125, b + 0.055, 0.03, 'saten', HK); K.torna([[0.013, 0], [0.017, 0.004], [0.017, 0.10], [0.020, 0.105], [0.020, 0.125]], 0.125, b + 0.095, -0.045, 'saten', HK, { rx: PI / 2 - 0.5, s: 14 });
  }, 'havan-namlu'); boru.add(n);
  /* ayaklar: bir metrelik çubuk, her yükselişte bilezikle pençe arasına gerilir */
  cik.ayak = [-1, 1].map((s) => { const a = parca((K) => { K.torna([[0.013, 0], [0.013, 0.62], [0.019, 0.63], [0.019, 1.0]], 0, 0, 0, 'metal', HK, { s: 12 }); }, 'havan-ayak'), p = parca((K) => { K.torna([[0.045, 0], [0.050, 0.006], [0.040, 0.018], [0.018, 0.024], [0.014, 0.05]], 0, 0, 0, 'metal', KY, { s: 14 }); K.kutu(0.010, 0.07, 0.05, 0, -0.03, 0, 'metal', KY); }, 'havan-pence'); p.position.set(s * HAVAN.ayak[0], 0.03, HAVAN.ayak[1]); kok.add(a, p); return { a, s }; });
  cik.kiris = parca((K) => { K.cubuk([-0.5, 0, 0], [0.5, 0, 0], 0.010, 'metal', KY); }, 'havan-kiris'); kok.add(cik.kiris);
  const A = V(0, 0, 0), B = V(0, 0, 0), Y = V(0, 1, 0);
  /** Borunun yerden açısı (derece). */
  cik.egim = (d) => { cik.yukselis = d; const r = PI / 2 - d * PI / 180; boru.rotation.x = r; const c = Math.cos(r), sn = Math.sin(r), b = HAVAN.bilezik - 0.10; for (const { a, s } of cik.ayak) { A.set(s * 0.05, HAVAN.dip + b * c - 0.098 * sn, b * sn + 0.098 * c); B.set(s * HAVAN.ayak[0], 0.06, HAVAN.ayak[1]).sub(A); a.position.copy(A); a.scale.set(1, B.length(), 1); a.quaternion.setFromUnitVectors(Y, B.normalize()); } A.set(0.05, HAVAN.dip + b * c - 0.098 * sn, b * sn + 0.098 * c); B.set(HAVAN.ayak[0], 0.06, HAVAN.ayak[1]).lerp(A, 0.42); cik.kiris.position.set(0, B.y, B.z); cik.kiris.scale.x = Math.abs(B.x) * 2; };
  cik.agiz = (o = V(0, 0, 0)) => boru.localToWorld(o.set(0, HAVAN.L, 0)); cik.egim(60); kok.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); return cik;
}
/** Havan mermisi: burun +Y, kuyruk kanatlı. */
export function havanMermisi() { return parca((K) => { K.torna([[0.001, 0], [0.013, 0.004], [0.013, 0.085], [0.022, 0.10], [0.040, 0.155], [0.0425, 0.20], [0.0425, 0.225], [0.034, 0.285], [0.020, 0.325]], 0, 0, 0, 'saten', 0x59613f, { s: 18 }); K.torna([[0.020, 0.325], [0.018, 0.345], [0.009, 0.372], [0.001, 0.376]], 0, 0, 0, 'metal', 0xb08a3a, { s: 14 }); for (let i = 0; i < 8; i++) K.kutu(0.0018, 0.055, 0.028, Math.sin(i * PI / 4) * 0.026, 0.032, Math.cos(i * PI / 4) * 0.026, 'metal', KY, { ry: i * PI / 4 }); for (const y of [0.196, 0.207]) K.torna([[0.0428, y], [0.0435, y + 0.002], [0.0435, y + 0.005], [0.0428, y + 0.007]], 0, 0, 0, 'metal', KY, { s: 18 }); }, 'havan-mermi'); }

/* ---------------- MEVZİLER ---------------- */
/** Kum torbalı yarım ay: açık ağzı arkada. */
const hilal = (b, K, R, kat, a0, a1, n, z0 = 0, bak = 0) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, y = Math.min(0.12, b.arazi(Math.sin(a + bak) * R, -Math.cos(a + bak) * R + z0) ?? 0) - 0.03; for (let q = 0; q < kat; q++) E.kumTorbasi(K, Math.sin(a) * R + (q % 2) * 0.05, y + q * 0.155, -Math.cos(a) * R + z0, -a + (q % 2) * 0.09, 1, 1); } };

export function agirMevzileriKur(S, yer, havan0) {
  const L = [], AR = S.arazi;
  for (const [ix, iz, bak] of AKKORLAR) {
    const [x, z] = yer(ix, iz, 2.7), y = AR.yukseklik(x, z);
    donatim(S, x, z, (b, K) => { K.it(0, 0, 0, -bak); hilal(b, K, 2.0, 4, -1.65, 1.65, 13, 0, bak); b.carp(0, 0.36, -1.75, 2.9, 0.72, 0.5, null, K); for (const s of [-1, 1]) { b.carp(s * 1.72, 0.36, -0.75, 0.5, 0.72, 1.9, null, K); } b.carp(0, 0.5, 0, 0.42, 1.0, 0.42); K.cek(); E.cephaneSandigi(b, 1.05, 0.95, 0.4 - bak, { K, y: 0 }); E.cephaneSandigi(b, -1.15, 0.75, -0.3 - bak, { K, y: 0 }); for (let i = 0; i < 9; i++) K.torna([[0.001, 0], [0.012, 0], [0.012, 0.09], [0.008, 0.105], [0.008, 0.115]], -0.35 + (i * 0.37 % 0.8), 0.018, 0.25 + (i * 0.53 % 0.7), 'metal', 0xb08a3a, { rz: PI / 2, ry: i * 1.7, s: 8 }); }, { ad: 'akkor-mevzisi', gorus: 60 });
    const m = akkorModeli(); m.kok.position.set(x, y, z); m.kok.rotation.y = PI - bak; S.nesne.add(m.kok); L.push({ tur: 'akkor', m, konum: V(x, y, z), bak });
  }
  { const m = havanModeli(); m.kok.position.copy(havan0); S.nesne.add(m.kok); m.kok.rotation.y = PI; L.push({ tur: 'havan', m, konum: havan0.clone(), bak: 0, komuta: true }); }
  for (const [ix, iz] of HAVANLAR) {
    const [x, z] = yer(ix, iz, 3.0), y = AR.yukseklik(x, z);
    donatim(S, x, z, (b, K) => { hilal(b, K, 2.35, 3, -1.9, 1.9, 17); b.carp(0, 0.3, -2.15, 3.2, 0.6, 0.5); for (const s of [-1, 1]) b.carp(s * 2.1, 0.3, -0.4, 0.5, 0.6, 2.8); K.silindir(0.62, 0.66, 0.05, 0, 0.0, 0, 'tahta', 0x6d5b3e, { s: 24 }); E.cephaneSandigi(b, 1.35, 0.9, 0.35, { K, y: 0 }); E.cephaneSandigi(b, -1.4, 0.7, -0.25, { K, y: 0 }); for (let i = 0; i < 6; i++) { K.it(-1.0 + i * 0.13, 0.01, 1.25, i); K.torna([[0.001, 0], [0.013, 0.004], [0.013, 0.085], [0.040, 0.155], [0.0425, 0.225], [0.020, 0.325], [0.001, 0.37]], 0, 0, 0, 'saten', 0x59613f, { s: 14 }); K.cek(); } K.kutu(1.0, 0.05, 0.26, -0.68, 0.0, 1.25, 'tahta', 0x7a6440); }, { ad: 'havan-mevzisi', gorus: 60 });
    const m = havanModeli(); m.kok.position.set(x, y + 0.02, z); m.kok.rotation.y = PI; S.nesne.add(m.kok); L.push({ tur: 'havan', m, konum: V(x, y, z), bak: 0 });
  }
  return L;
}

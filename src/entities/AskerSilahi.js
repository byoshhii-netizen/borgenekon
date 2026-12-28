/* ============================================================
   BORGENEKON — askerlerin elindeki silahlar
   Her silah tek ağ, köşe renkli, bütün karakterlerce ortak.
   +Z namlu yönü, y = 0 namlu ekseni; köken tetiğin üstü.
   ============================================================ */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { yanProfilGeo, pahliKutuGeo, tornaGeo } from '../weapons/Shapes.js';
import { silahYuzeyi } from '../core/Yuzey.js';

const CELIK = 0x2b2e30, KOYU = 0x151718, POLIMER = 0x26282a, AHSAP = 0x6e3f1e, HAKI = 0x47452f, CAM = 0x20303a;

/* Parçalar +X ileri kurulur (Shapes ile aynı), sonda +Z'ye çevrilir. */
class Tezgah {
  constructor() { this.l = []; }
  _ekle(g, renk, x, y, z, rz = 0) {
    g = g.index ? g.toNonIndexed() : g.clone();
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    const n = g.attributes.position.count, c = new THREE.Color(renk), d = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { d[i * 3] = c.r; d[i * 3 + 1] = c.g; d[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(d, 3));
    g.deleteAttribute('uv');
    this.l.push(g);
    return this;
  }
  profil(n, d, renk, x = 0, y = 0, rz = 0) { return this._ekle(yanProfilGeo(n, d, 0.004), renk, x, y, 0, rz); }
  kutu(g, y, d, renk, x, yy, z = 0, rz = 0) { return this._ekle(pahliKutuGeo(g, y, d, 0.003), renk, x, yy, z, rz); }
  torna(p, renk, x, y, z = 0, dilim = 10) { return this._ekle(tornaGeo(p, dilim), renk, x, y, z); }
  bitir() { const g = mergeGeometries(this.l, false); g.rotateY(-Math.PI / 2); g.computeBoundingSphere(); return g; }
}

const kabza = (t, x, renk) => t.profil([[-0.024, 0.045], [0.022, 0.045], [0.018, -0.02], [0.004, -0.075], [-0.034, -0.07], [-0.03, -0.01]], 0.034, renk, x, -0.075);
const korkuluk = (t, x) => t.kutu(0.062, 0.005, 0.014, KOYU, x, -0.07).kutu(0.005, 0.034, 0.014, KOYU, x + 0.03, -0.055).kutu(0.005, 0.024, 0.006, CELIK, x + 0.004, -0.052, 0, 0.2);

const KALIPLAR = {
  /* düşman piyadesi: ahşap kundaklı, kavisli şarjörlü */
  ak: () => {
    const t = new Tezgah();
    t.profil([[-0.13, -0.036], [0.13, -0.036], [0.15, -0.02], [0.15, 0.016], [-0.13, 0.016]], 0.036, CELIK);
    t.profil([[-0.13, 0.014], [-0.115, 0.04], [0.09, 0.044], [0.11, 0.03], [0.11, 0.014]], 0.032, KOYU);
    t.profil([[0.15, -0.03], [0.27, -0.036], [0.33, -0.026], [0.33, 0.004], [0.15, 0.01]], 0.044, AHSAP);
    t.profil([[0.16, 0.024], [0.31, 0.022], [0.31, 0.046], [0.16, 0.048]], 0.034, AHSAP);
    t.torna([[0, 0.009], [0.27, 0.0085], [0.27, 0.0125], [0.31, 0.012]], CELIK, 0.32, 0.004);
    t.kutu(0.026, 0.044, 0.02, CELIK, 0.36, 0.02).kutu(0.014, 0.052, 0.018, CELIK, 0.56, 0.032).kutu(0.04, 0.014, 0.024, KOYU, 0.13, 0.05);
    t.profil([[-0.024, 0], [0.024, 0], [0.034, -0.06], [0.062, -0.125], [0.094, -0.178], [0.054, -0.196], [0.018, -0.14], [-0.014, -0.066]], 0.026, 0x3a2a1e, 0.065, -0.034);
    kabza(t, -0.07, AHSAP); korkuluk(t, -0.02);
    t.profil([[-0.13, 0.012], [-0.13, -0.034], [-0.25, -0.05], [-0.37, -0.088], [-0.378, 0.0], [-0.25, 0.006]], 0.036, AHSAP);
    t.kutu(0.01, 0.092, 0.036, KOYU, -0.38, -0.044);
    return { geo: t.bitir(), kabza: [-0.082, -0.09], on: [0.235, -0.034], namlu: 0.64 };
  },
  /* bizim piyade: raylı, teleskopik dipçikli milli tüfek */
  piyade: () => {
    const t = new Tezgah();
    t.profil([[-0.12, 0.0], [-0.12, 0.034], [0.12, 0.034], [0.135, 0.02], [0.135, -0.016], [0.0, -0.016]], 0.038, HAKI);
    t.profil([[-0.12, -0.04], [0.02, -0.04], [0.03, -0.058], [0.09, -0.058], [0.1, -0.014], [-0.12, -0.0]], 0.034, POLIMER);
    t.kutu(0.2, 0.054, 0.046, HAKI, 0.24, 0.008);
    t.kutu(0.45, 0.01, 0.022, KOYU, 0.11, 0.041);
    for (let i = 0; i < 4; i++) t.kutu(0.026, 0.012, 0.05, KOYU, 0.18 + i * 0.042, 0.01);
    t.torna([[0, 0.0095], [0.16, 0.009], [0.16, 0.0135], [0.215, 0.013]], KOYU, 0.34, 0.006);
    t.profil([[-0.026, 0], [0.026, 0], [0.034, -0.08], [0.046, -0.135], [-0.002, -0.142], [-0.016, -0.08]], 0.025, POLIMER, 0.06, -0.05);
    kabza(t, -0.062, POLIMER); korkuluk(t, -0.012);
    t.torna([[0, 0.014], [0.12, 0.014]], KOYU, -0.24, 0.01);
    t.profil([[-0.3, -0.065], [-0.285, 0.034], [-0.17, 0.034], [-0.17, -0.004], [-0.235, -0.018]], 0.036, HAKI);
    t.kutu(0.014, 0.11, 0.036, KOYU, -0.302, -0.016);
    t.kutu(0.06, 0.014, 0.03, KOYU, 0.02, 0.05).kutu(0.05, 0.036, 0.005, KOYU, 0.025, 0.074, 0.017).kutu(0.05, 0.036, 0.005, KOYU, 0.025, 0.074, -0.017);
    t.kutu(0.05, 0.005, 0.038, KOYU, 0.025, 0.093).kutu(0.002, 0.03, 0.03, CAM, 0.045, 0.074).kutu(0.008, 0.026, 0.01, KOYU, 0.33, 0.055);
    /* yakından bakınca: ön kabza, lazer kutusu, kurma kolu, boş kovan yuvası, namlu ağzı freni, kayış */
    t.profil([[-0.014, 0], [0.014, 0], [0.012, -0.062], [-0.012, -0.066]], 0.024, POLIMER, 0.285, -0.018); t.kutu(0.055, 0.022, 0.026, 0x5a5744, 0.285, 0.056).kutu(0.006, 0.012, 0.012, 0x7a1f1a, 0.314, 0.056); t.kutu(0.05, 0.022, 0.004, KOYU, 0.03, 0.012, -0.02).kutu(0.02, 0.01, 0.02, CELIK, -0.06, 0.03, 0.022);
    for (const x of [0.505, 0.522, 0.539]) t.kutu(0.006, 0.03, 0.03, KOYU, x, 0.006); for (let i = 0; i < 5; i++) t.kutu(0.004, 0.012, 0.036, CELIK, 0.056 + i * 0.006, -0.075 - i * 0.022, 0, 0.12);
    { const P = [[-0.27, -0.05], [-0.18, -0.13], [-0.05, -0.175], [0.08, -0.17], [0.19, -0.11], [0.26, -0.03]]; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i]; t.kutu(Math.hypot(c - a, d - b) + 0.006, 0.004, 0.026, 0x3c3a28, (a + c) / 2, (b + d) / 2, 0.022, Math.atan2(d - b, c - a)); } }
    return { geo: t.bitir(), kabza: [-0.072, -0.09], on: [0.235, -0.018], namlu: 0.56 };
  },
  makineli: () => {
    const t = new Tezgah();
    t.profil([[-0.16, -0.042], [0.14, -0.042], [0.17, -0.02], [0.17, 0.02], [-0.16, 0.02]], 0.05, CELIK);
    t.profil([[-0.15, 0.018], [-0.13, 0.055], [0.1, 0.058], [0.14, 0.018]], 0.054, KOYU);
    t.kutu(0.17, 0.05, 0.05, POLIMER, 0.255, -0.01);
    t.torna([[0, 0.013], [0.36, 0.0115], [0.36, 0.017], [0.42, 0.015]], KOYU, 0.17, 0.018);
    for (let i = 0; i < 6; i++) t.kutu(0.012, 0.012, 0.034, KOYU, 0.2 + i * 0.026, 0.036);
    t.kutu(0.12, 0.012, 0.018, KOYU, 0.18, 0.085).kutu(0.01, 0.045, 0.014, KOYU, 0.13, 0.062).kutu(0.02, 0.04, 0.014, CELIK, 0.5, 0.045);
    t.kutu(0.13, 0.11, 0.09, HAKI, 0.03, -0.1);
    for (let i = 0; i < 5; i++) t.kutu(0.012, 0.018, 0.05, 0xb08a2a, -0.01 + i * 0.016, 0.012, 0.036);
    for (const s of [-1, 1]) t.kutu(0.24, 0.012, 0.01, CELIK, 0.35, -0.022, s * 0.022, 0.05);
    kabza(t, -0.09, POLIMER); korkuluk(t, -0.045);
    t.profil([[-0.16, 0.024], [-0.16, -0.036], [-0.25, -0.05], [-0.38, -0.092], [-0.385, 0.024]], 0.042, POLIMER);
    t.kutu(0.012, 0.118, 0.042, KOYU, -0.388, -0.034);
    return { geo: t.bitir(), kabza: [-0.1, -0.09], on: [0.26, -0.04], namlu: 0.6 };
  },
  nisanci: () => {
    const t = new Tezgah();
    t.profil([[-0.15, -0.034], [0.12, -0.034], [0.15, -0.02], [0.15, 0.024], [-0.15, 0.026]], 0.038, CELIK);
    t.profil([[-0.15, -0.012], [0.42, -0.006], [0.42, -0.034], [0.18, -0.052], [0.02, -0.052], [-0.15, -0.046]], 0.046, HAKI);
    t.torna([[0, 0.0125], [0.42, 0.0095], [0.42, 0.017], [0.49, 0.017]], KOYU, 0.15, 0.008);
    t.profil([[-0.024, 0], [0.026, 0], [0.032, -0.075], [-0.018, -0.075]], 0.028, KOYU, 0.07, -0.046);
    kabza(t, -0.075, HAKI); korkuluk(t, -0.028);
    t.profil([[-0.15, 0.012], [-0.15, -0.045], [-0.25, -0.052], [-0.4, -0.096], [-0.405, 0.004], [-0.33, 0.022], [-0.2, 0.022]], 0.04, HAKI);
    t.kutu(0.014, 0.104, 0.04, KOYU, -0.41, -0.046);
    t.torna([[0, 0.02], [0.04, 0.02], [0.06, 0.0145], [0.2, 0.0145], [0.24, 0.024], [0.29, 0.024]], KOYU, -0.13, 0.078, 0, 14);
    t.kutu(0.016, 0.036, 0.024, CELIK, -0.045, 0.045).kutu(0.016, 0.036, 0.024, CELIK, 0.055, 0.045);
    t.kutu(0.018, 0.018, 0.018, KOYU, 0.005, 0.1).kutu(0.04, 0.01, 0.012, CELIK, -0.06, 0.014, 0.034);
    for (const s of [-1, 1]) t.kutu(0.2, 0.01, 0.01, CELIK, 0.33, -0.046, s * 0.02, 0.04);
    return { geo: t.bitir(), kabza: [-0.086, -0.09], on: [0.24, -0.04], namlu: 0.65 };
  }
};

/* ---- Volkarya silahları: bizimkilerden de eski sızıcılarınkinden de ayrı aile ---- */
const PET = 0x24343c, TURU = 0xb8561a, GRI = 0x5b666b;
Object.assign(KALIPLAR, {
  /* VK-9: şarjörü kabzanın arkasında, kısa boylu ana tüfek */
  vk9: () => {
    const t = new Tezgah();
    t.profil([[-0.34, -0.03], [-0.34, 0.05], [0.12, 0.056], [0.17, 0.03], [0.17, -0.012], [0.02, -0.03], [-0.1, -0.052], [-0.2, -0.052]], 0.044, PET); t.kutu(0.012, 0.1, 0.044, KOYU, -0.345, 0.008); t.kutu(0.16, 0.05, 0.042, GRI, 0.22, 0.012);
    for (let i = 0; i < 4; i++) t.kutu(0.018, 0.024, 0.046, KOYU, 0.17 + i * 0.034, 0.014);
    t.torna([[0, 0.0095], [0.17, 0.009], [0.17, 0.015], [0.23, 0.014]], KOYU, 0.29, 0.014); t.profil([[-0.03, 0], [0.03, 0], [0.024, -0.12], [-0.05, -0.115]], 0.026, KOYU, -0.17, -0.045); t.kutu(0.05, 0.012, 0.028, TURU, -0.19, -0.152);
    kabza(t, -0.02, PET); korkuluk(t, 0.03); t.kutu(0.2, 0.012, 0.014, KOYU, 0.02, 0.098).kutu(0.012, 0.045, 0.014, KOYU, -0.07, 0.076).kutu(0.012, 0.045, 0.014, KOYU, 0.11, 0.076); t.torna([[0, 0.019], [0.03, 0.019], [0.05, 0.015], [0.11, 0.015], [0.13, 0.021], [0.16, 0.021]], KOYU, -0.06, 0.122, 0, 12);
    return { geo: t.bitir(), kabza: [-0.03, -0.09], on: [0.2, -0.014], namlu: 0.53 };
  },
  /* VK-3: komandonun susturuculu kısa makinelisi */
  vk3: () => {
    const t = new Tezgah(); t.profil([[-0.14, -0.026], [-0.14, 0.036], [0.16, 0.036], [0.18, 0.02], [0.18, -0.02], [0.0, -0.026]], 0.04, PET); t.torna([[0, 0.021], [0.004, 0.024], [0.2, 0.024], [0.205, 0.018]], KOYU, 0.18, 0.006, 0, 14); t.profil([[-0.018, 0], [0.018, 0], [0.024, -0.17], [-0.014, -0.17]], 0.024, KOYU, 0.075, -0.022); t.kutu(0.04, 0.012, 0.027, TURU, 0.08, -0.19);
    kabza(t, -0.06, PET); korkuluk(t, -0.012); for (const s of [-1, 1]) t.kutu(0.2, 0.008, 0.006, CELIK, -0.24, 0.018, s * 0.016); t.kutu(0.012, 0.09, 0.036, KOYU, -0.345, -0.01); t.profil([[-0.03, 0], [0.03, 0], [0.018, -0.07], [-0.018, -0.07]], 0.026, PET, 0.14, -0.022); t.kutu(0.05, 0.03, 0.03, KOYU, 0.02, 0.054).kutu(0.003, 0.02, 0.02, 0xc24a1a, 0.047, 0.056);
    return { geo: t.bitir(), kabza: [-0.07, -0.09], on: [0.14, -0.06], namlu: 0.4 };
  },
  /* VK-60: üstten tamburlu ağır makineli */
  vk60: () => {
    const t = new Tezgah(); t.profil([[-0.18, -0.045], [0.16, -0.045], [0.2, -0.02], [0.2, 0.03], [-0.18, 0.034]], 0.056, PET); t.torna([[0, 0.02], [0.3, 0.02], [0.3, 0.013], [0.42, 0.013], [0.42, 0.022], [0.5, 0.019]], KOYU, 0.2, 0.012, 0, 12); for (let i = 0; i < 9; i++) t.kutu(0.01, 0.052, 0.052, KOYU, 0.23 + i * 0.03, 0.012);
    t.torna([[-0.035, 0.001], [-0.035, 0.085], [0.035, 0.085], [0.035, 0.001]], GRI, 0.02, 0.105, 0, 18); t.kutu(0.05, 0.04, 0.04, KOYU, 0.02, 0.045); t.kutu(0.075, 0.03, 0.02, TURU, 0.02, 0.19); t.kutu(0.13, 0.014, 0.02, KOYU, 0.17, 0.08).kutu(0.012, 0.05, 0.014, KOYU, 0.115, 0.055);
    kabza(t, -0.1, PET); korkuluk(t, -0.05); t.profil([[-0.18, 0.03], [-0.18, -0.038], [-0.28, -0.055], [-0.4, -0.09], [-0.4, 0.03]], 0.044, PET); for (const s of [-1, 1]) t.kutu(0.26, 0.012, 0.012, CELIK, 0.4, -0.03, s * 0.026, 0.05);
    return { geo: t.bitir(), kabza: [-0.11, -0.09], on: [0.27, -0.03], namlu: 0.72 };
  },
  /* RV-7 roketatar: omuzda taşınan tüp, ucunda turuncu başlık */
  roketatar: () => {
    const t = new Tezgah(); t.torna([[-0.5, 0.062], [-0.44, 0.04], [0.42, 0.036], [0.42, 0.044], [0.46, 0.044]], PET, 0, 0.03, 0, 16); t.torna([[0, 0.03], [0.04, 0.058], [0.13, 0.054], [0.25, 0.008], [0.26, 0.001]], TURU, 0.46, 0.03, 0, 16); for (const x of [-0.2, 0.05, 0.3]) t.torna([[0, 0.042], [0.02, 0.042]], KOYU, x, 0.03, 0, 16);
    kabza(t, -0.04, PET); korkuluk(t, 0.01); t.profil([[-0.02, 0], [0.024, 0], [0.018, -0.1], [-0.02, -0.1]], 0.03, PET, 0.2, -0.004); t.kutu(0.1, 0.05, 0.03, KOYU, 0.0, 0.1, 0.03).kutu(0.003, 0.03, 0.022, 0x8a2a1a, 0.052, 0.1, 0.03);
    return { geo: t.bitir(), kabza: [-0.05, -0.09], on: [0.2, -0.06], namlu: 0.74 };
  }
});

let MAL = null;
const HAZIR = new Map();
/* Ellerin silah uzayındaki duruşu. Avuç/parmak eksenleri Beden.js
   eline göredir: parmaklar -Y, avuç içi sağda -X, solda +X. */
const taban = (yon, avuc, isaret) => {
  const y = new THREE.Vector3(...yon).normalize().negate();
  const x = new THREE.Vector3(...avuc).multiplyScalar(-isaret);
  x.addScaledVector(y, -x.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
};
const EL_SAG = taban([-0.18, -0.35, 1], [-1, 0, -0.1], 1);
const EL_SOL = taban([0.62, 0.05, 0.8], [0, 1, 0], -1);

/**
 * @param {'tufek'|'makineli'|'nisanci'} tip
 * @param {boolean} dost bizim birlik mi
 */
export function askerSilahi(tip, dost) {
  const ad = tip === 'tufek' ? (dost ? 'piyade' : 'ak') : tip;
  let h = HAZIR.get(ad);
  if (!h) { h = KALIPLAR[ad](); HAZIR.set(ad, h); }
  MAL ??= silahYuzeyi(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.42 }), { asinma: 0.16 });
  const silah = new THREE.Group();
  const ag = new THREE.Mesh(h.geo, MAL);
  ag.castShadow = true;
  silah.add(ag);
  const namlu = new THREE.Object3D();
  namlu.position.set(0, 0.006, h.namlu);
  silah.add(namlu);
  /* bilek hedefi = tutuş noktası - döndürülmüş avuç payı */
  const bilek = (n, q, isaret) => new THREE.Vector3(0, n[1], n[0]).sub(new THREE.Vector3(-isaret * 0.03, -0.075, 0).applyQuaternion(q));
  return { silah, ag, namlu, tutusSag: bilek(h.kabza, EL_SAG, 1), tutusSol: bilek(h.on, EL_SOL, -1), elSag: EL_SAG, elSol: EL_SOL };
}

export function askerSilahMalzemesi() { askerSilahi('tufek', true); return MAL; }

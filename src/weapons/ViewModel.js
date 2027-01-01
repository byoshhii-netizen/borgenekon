/* ============================================================
   BORGENEKON — birinci şahıs silah modelleri (view model)
   Tüm modeller parça parça, elle, prosedürel olarak kurulur.
   Hiçbir harici model dosyası kullanılmaz.
   ============================================================ */

import { revolverYap } from './Revolver.js';
import { durbunYap } from './Durbun.js';
import * as THREE from 'three';
import { pahliKutu, torna } from './Shapes.js';
import { tufekKur } from './TufekUstasi.js';
import { glockKur, magnumKur } from './Tabancalar.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { varliklar } from '../core/Assets.js';
import { sargiYap, sigaraYap } from './ElEsyalari.js';
import { cayYap, kahveYap, votkaYap } from './Icecek.js';
import { bicakYap } from './Bicak.js';
import { patlayiciYap } from './PatlayiciModel.js';
import { roketatarYap } from './RoketModel.js';

export { elYap } from './El.js';
export { cayYap, kahveYap, votkaYap, sargiYap, sigaraYap };

/* ------------------------------------------------------------
   Paylaşılan malzemeler
   ------------------------------------------------------------ */
let MAL = null;
function malzemeler() {
  if (MAL) return MAL;
  MAL = {
    silahCelik: new THREE.MeshStandardMaterial({ color: 0x2a2e31, roughness: 0.38, metalness: 0.88 }),
    silahKoyu: new THREE.MeshStandardMaterial({ color: 0x1a1d1f, roughness: 0.46, metalness: 0.8 }),
    polimer: new THREE.MeshStandardMaterial({ color: 0x33383a, roughness: 0.74, metalness: 0.08 }),
    polimerHaki: new THREE.MeshStandardMaterial({ color: 0x31352a, roughness: 0.84, metalness: 0.05 }),
    namlu: new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: 0.3, metalness: 0.95 }),
    pirinc: new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.32, metalness: 0.92 }),
    cam: new THREE.MeshPhysicalMaterial({
      color: 0x6fa8c8, roughness: 0.08, metalness: 0.1,
      transparent: true, opacity: 0.42, clearcoat: 1
    }),
    bicakCelik: new THREE.MeshStandardMaterial({ color: 0xc9d2d8, roughness: 0.24, metalness: 0.46 }),
    bicakKabza: new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.88, metalness: 0.04 }),
    ten: new THREE.MeshStandardMaterial({ color: 0xb98a63, roughness: 0.72, metalness: 0.02 }),
    eldiven: new THREE.MeshStandardMaterial({ color: 0x3a3f31, roughness: 0.82, metalness: 0.04 }),
    eldivenSirt: new THREE.MeshStandardMaterial({ color: 0x23261d, roughness: 0.9, metalness: 0.03 }),
    eldivenPed: new THREE.MeshStandardMaterial({ color: 0x151712, roughness: 0.62, metalness: 0.12 }),
    elSargi: new THREE.MeshStandardMaterial({ color: 0x57513f, roughness: 0.97, metalness: 0.01 }),
    eldivenKayis: new THREE.MeshStandardMaterial({ color: 0x4b5139, roughness: 0.94, metalness: 0.02 }),
    eldivenAvuc: new THREE.MeshStandardMaterial({ color: 0x5e4c37, roughness: 0.9, metalness: 0.03 }),
    durbunGovde: new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.44, metalness: 0.62 }),
    durbunHalka: new THREE.MeshStandardMaterial({ color: 0x33383c, roughness: 0.36, metalness: 0.84 }),
    durbunKaucuk: new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.94, metalness: 0.02, side: THREE.DoubleSide }),
    durbunCam: new THREE.MeshPhysicalMaterial({
      color: 0x8fd0e8, roughness: 0.04, metalness: 0.2, transparent: true,
      opacity: 0.55, clearcoat: 1, emissive: 0x16303c, emissiveIntensity: 0.6
    }),
    bakalit: new THREE.MeshStandardMaterial({ color: 0x8a4a22, roughness: 0.62, metalness: 0.06 }),
    kabzaPolimer: new THREE.MeshStandardMaterial({ color: 0x25282a, roughness: 0.86, metalness: 0.05 }),
    nisanKirmizi: new THREE.MeshBasicMaterial({ color: 0xff4a2e })
  };
  /* kumaş ve deri ayrıntısı: eller düz plastik gibi durmasın */
  for (const a of ['eldiven', 'eldivenSirt', 'eldivenAvuc', 'elSargi', 'eldivenKayis', 'bicakKabza']) silahYuzeyi(MAL[a], { tane: 0.42 });
  silahYuzeyi(MAL.ten, { tane: 0.12 });
  silahYuzeyi(MAL.bicakCelik, { tane: 0.05, asinma: 0.08 }); silahYuzeyi(MAL.durbunGovde, { tane: 0.14, asinma: 0.2 }); silahYuzeyi(MAL.durbunHalka, { tane: 0.1, asinma: 0.3 }); silahYuzeyi(MAL.durbunKaucuk, { tane: 0.3 });
  return MAL;
}

/* kısa yardımcılar */
const kutu = (g, y, d, mal, x = 0, yy = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(g, y, d), mal);
  m.position.set(x, yy, z);
  return m;
};
const silindir = (ustR, altR, y, mal, segment = 14) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(ustR, altR, y, segment), mal);
  return m;
};
const kapsul = (r, boy, mal, seg = 8) =>
  new THREE.Mesh(new THREE.CapsuleGeometry(r, boy, 3, seg), mal);

/** Uçları kapalı olmayan silindir — dürbün gövdesi içi görünsün. */
const acikSilindir = (ustR, altR, y, mal, segment = 18) =>
  new THREE.Mesh(new THREE.CylinderGeometry(ustR, altR, y, segment, 1, true), mal);

/** Dürbün artı teli (merkezi saydam, çizgileri koyu). */
/* ============================================================
   M416
   ============================================================ */
export function m416Yap(takviyeler = []) {
  return tufekKur('m416', {}, takviyeler, { durbunYap });
}

/* ============================================================
   GLOCK 19
   ============================================================ */
export function glock19Yap(takviyeler = [], secenek = {}) {
  return secenek.buyuk ? magnumKur(takviyeler) : glockKur(takviyeler);
}

/* ============================================================
   EL (yumruk) — silah yerine iki el
   ============================================================ */
export function yumrukYap() {
  const kok = new THREE.Group();
  kok.name = 'yumruk';
  const namluNoktasi = new THREE.Object3D();
  namluNoktasi.position.set(0.1, 0, 0);
  kok.add(namluNoktasi);
  return {
    grup: kok,
    namluNoktasi,
    kovanNoktasi: null,
    hareketli: {},
    elTutuslari: { sag: null, sol: null },
    nisanYuksekligi: 0,
    yumruk: true
  };
}

/* ============================================================
   FABRİKA
   ============================================================ */
/* ============================================================
   PARAMETRİK TÜFEK — MPT-76, SAR 109T, AKM, M24, pompalı
   Gövde +X yönünde kurulur; namlu ekseni y = 0.
   ============================================================ */

export function tufekVaryantiYap(ad, ayar, takviyeler = []) {
  return tufekKur(ad, ayar, takviyeler, { durbunYap });
}

/* Varyant tanımları */
/* Gövde ölçüleri ve biçimleri TufekUstasi.js'teki tariflerdedir;
   burada yalnız fabrika çıkışı donanımı yazar. */
export const TUFEK_VARYANTLARI = {
  vk9: { optik: 'durbun', optikBuyutme: 1.5 }, vks: { optik: 'durbun', optikBuyutme: 6 }, kas47: {}, kasr: { bipod: true }, vk3: {}, vk60: {}, kasdrg: { optik: 'durbun', optikBuyutme: 4 },
  mpt76: {}, sar109t: {}, akm: {}, pompali: {}, mp5: {}, vektor: {}, scarH: {}, g3a7: {},
  m24: { optik: 'durbun', optikBuyutme: 8, bipod: true },
  aug: { optik: 'durbun', optikBuyutme: 1.5 },
  m249: { bipod: true }, pkm: { bipod: true },
  barrett: { optik: 'durbun', optikBuyutme: 10, bipod: true },
  knt76: { optik: 'durbun', optikBuyutme: 6 }
};

export function modelYap(silahAnahtari, takviyeler = []) {
  if (silahAnahtari.startsWith('bicak:')) return bicakYap(silahAnahtari.slice(6));
  switch (silahAnahtari) {
    case 'm416': return m416Yap(takviyeler);
    case 'glock19': return glock19Yap(takviyeler);
    case 'cay': return cayYap();
    case 'kahve': return kahveYap();
    case 'votka': return votkaYap();
    case 'sargi': return sargiYap();
    case 'sigara': return sigaraYap();
    case 'vk9': case 'vks': case 'kas47': case 'kasr': case 'vk3': case 'vk60': case 'kasdrg':
    case 'mpt76': case 'sar109t': case 'akm': case 'm24': case 'pompali':
    case 'mp5': case 'vektor': case 'scarH': case 'g3a7': case 'aug':
    case 'm249': case 'pkm': case 'barrett': case 'knt76':
      return tufekVaryantiYap(silahAnahtari, TUFEK_VARYANTLARI[silahAnahtari], takviyeler);
    case 'molotof': case 'elbombasi': case 'dinamit': case 'c4': case 'mayin': case 'mayinp': return patlayiciYap(silahAnahtari);
    case 'rpg7': case 'sapan': return roketatarYap(silahAnahtari);
    case 'revolver': return revolverYap();
    case 'magnum': return glock19Yap(takviyeler, { buyuk: true });
    case 'bicak': return bicakYap();
    case 'el': return yumrukYap();
    default: return yumrukYap();
  }
}

export function malzemeleriBosalt() {
  if (!MAL) return;
  for (const m of Object.values(MAL)) m.dispose?.();
  MAL = null;
}

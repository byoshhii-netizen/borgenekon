/* ============================================================
   BORGENEKON — birinci şahıs silah modelleri (view model)
   Tüm modeller parça parça, elle, prosedürel olarak kurulur.
   Hiçbir harici model dosyası kullanılmaz.
   ============================================================ */

import * as THREE from 'three';
import { pahliKutu, torna } from './Shapes.js';
import { tufekKur, tabancaKur } from './TufekUstasi.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { varliklar } from '../core/Assets.js';
import { cayYap, kahveYap, sargiYap, sigaraYap } from './ElEsyalari.js';
import { elYonu } from './El.js';

export { elYap } from './El.js';
export { cayYap, kahveYap, sargiYap, sigaraYap };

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
    durbunKaucuk: new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.96, metalness: 0.02 }),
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
  silahYuzeyi(MAL.bicakCelik, { tane: 0.05, asinma: 0.08 });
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
let ARTI_DOKU = null;
function durbunArtiDokusu() {
  if (ARTI_DOKU) return ARTI_DOKU;
  const b = 256;
  const c = document.createElement('canvas');
  c.width = c.height = b;
  const g = c.getContext('2d');
  const m = b / 2;
  g.clearRect(0, 0, b, b);

  // dış halka (cam kenarı kararması)
  const grad = g.createRadialGradient(m, m, b * 0.3, m, m, m * 0.98);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.72, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(6,8,8,0.92)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(m, m, m, 0, Math.PI * 2); g.fill();

  // artı tel
  g.strokeStyle = 'rgba(12,14,12,.95)';
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(m, b * 0.08); g.lineTo(m, m - 16); g.stroke();
  g.beginPath(); g.moveTo(m, m + 16); g.lineTo(m, b * 0.92); g.stroke();
  g.beginPath(); g.moveTo(b * 0.08, m); g.lineTo(m - 16, m); g.stroke();
  g.beginPath(); g.moveTo(m + 16, m); g.lineTo(b * 0.92, m); g.stroke();

  // mil çentikleri
  g.lineWidth = 3;
  for (let i = 1; i <= 4; i++) {
    const y = m + i * 20;
    const w = i % 2 === 0 ? 14 : 8;
    g.beginPath(); g.moveTo(m - w, y); g.lineTo(m + w, y); g.stroke();
  }
  // merkez nokta
  g.fillStyle = 'rgba(190,40,24,.95)';
  g.beginPath(); g.arc(m, m, 3.4, 0, Math.PI * 2); g.fill();

  ARTI_DOKU = new THREE.CanvasTexture(c);
  ARTI_DOKU.colorSpace = THREE.SRGBColorSpace;
  return ARTI_DOKU;
}


/* ============================================================
   DÜRBÜN — ortak yapıcı
   Eksen +X. Çanlar, tamburlar, montaj halkaları ve lastik göz
   siperiyle silüeti belirgindir; eskiden tüp silahla aynı koyu
   renkte düz bir boru olduğu için uzaktan hiç seçilmiyordu.
   ============================================================ */
function durbunYap({
  x = 0, y = 0.112, boy = 0.17, r = 0.019,
  buyutme = 4, kaideYuksek = 0.018, artiGoster = true
} = {}) {
  const M = malzemeler();
  const g = new THREE.Group();
  const lensler = [];
  const on = x + boy / 2;        // objektif tarafı (+X, namlu yönü)
  const arka = x - boy / 2;      // okülar tarafı (göz)
  const rObj = r * 1.46;
  const rOk = r * 1.30;

  /* --- ana tüp --- */
  const tup = acikSilindir(r, r, boy, M.durbunGovde, 24);
  tup.rotation.z = Math.PI / 2;
  tup.position.set(x, y, 0);
  g.add(tup);

  /* iç astar: tüpün içi delik görünmesin */
  const astar = acikSilindir(r * 0.94, r * 0.94, boy * 0.99,
    new THREE.MeshBasicMaterial({ color: 0x06080a, side: THREE.BackSide }), 20);
  astar.rotation.z = Math.PI / 2;
  astar.position.set(x, y, 0);
  g.add(astar);

  /* --- gövde üzerinde açık renk bilezik: siyah üstünde okunur --- */
  const bilezik = silindir(r * 1.06, r * 1.06, 0.012, M.durbunHalka, 20);
  bilezik.rotation.z = Math.PI / 2;
  bilezik.position.set(x + boy * 0.06, y, 0);
  g.add(bilezik);

  /* --- objektif çanı --- */
  const canOn = silindir(rObj, r, 0.046, M.durbunGovde, 22);
  canOn.rotation.z = -Math.PI / 2;
  canOn.position.set(on + 0.023, y, 0);
  g.add(canOn);
  const objHalka = new THREE.Mesh(new THREE.TorusGeometry(rObj * 0.98, 0.0035, 7, 22), M.durbunHalka);
  objHalka.rotation.y = Math.PI / 2;
  objHalka.position.set(on + 0.046, y, 0);
  g.add(objHalka);
  /* güneşlik */
  const gunes = acikSilindir(rObj * 0.99, rObj * 0.99, 0.028, M.durbunGovde, 22);
  gunes.rotation.z = Math.PI / 2;
  gunes.position.set(on + 0.060, y, 0);
  g.add(gunes);

  /* --- okülar çanı + lastik göz siperi --- */
  const canArka = silindir(rOk, r, 0.04, M.durbunGovde, 20);
  canArka.rotation.z = Math.PI / 2;
  canArka.position.set(arka - 0.020, y, 0);
  g.add(canArka);
  const siper = acikSilindir(rOk * 1.05, rOk * 1.14, 0.03, M.durbunKaucuk, 20);
  siper.rotation.z = Math.PI / 2;
  siper.position.set(arka - 0.052, y, 0);
  g.add(siper);
  const siperDudak = new THREE.Mesh(
    new THREE.TorusGeometry(rOk * 1.14, 0.0042, 7, 20), M.durbunKaucuk);
  siperDudak.rotation.y = Math.PI / 2;
  siperDudak.position.set(arka - 0.067, y, 0);
  g.add(siperDudak);

  /* --- büyütme halkası (tırtıklı) --- */
  const buyutmeHalka = silindir(r * 1.16, r * 1.16, 0.016, M.durbunHalka, 22);
  buyutmeHalka.rotation.z = Math.PI / 2;
  buyutmeHalka.position.set(arka + 0.004, y, 0);
  g.add(buyutmeHalka);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.add(kutu(0.014, 0.0022, 0.0022, M.durbunGovde,
      arka + 0.004, y + Math.cos(a) * r * 1.17, Math.sin(a) * r * 1.17));
  }

  /* --- tamburlar: yükseliş (üst), rüzgâr (yan), paralaks (karşı) --- */
  const tambur = (yon) => {
    const tg = new THREE.Group();
    const govde = silindir(r * 0.62, r * 0.68, 0.014, M.durbunGovde, 14);
    tg.add(govde);
    const kapak = silindir(r * 0.56, r * 0.60, 0.016, M.durbunHalka, 14);
    kapak.position.y = 0.014;
    tg.add(kapak);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      tg.add(kutu(0.0018, 0.014, 0.0018, M.durbunGovde,
        Math.cos(a) * r * 0.58, 0.014, Math.sin(a) * r * 0.58));
    }
    const ust = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.40, r * 0.40, 0.004, 12),
      M.durbunKaucuk);
    ust.position.y = 0.023;
    tg.add(ust);
    tg.position.set(x + 0.004, y, 0);
    if (yon === 'ust') { /* varsayılan */ }
    else if (yon === 'sag') { tg.rotation.x = Math.PI / 2; }
    else { tg.rotation.x = -Math.PI / 2; }
    return tg;
  };
  g.add(tambur('ust'));
  g.add(tambur('sag'));
  if (buyutme >= 6) g.add(tambur('sol'));

  /* --- montaj halkaları ve kaide --- */
  for (const dx of [-boy * 0.26, boy * 0.26]) {
    const halka = new THREE.Mesh(new THREE.TorusGeometry(r * 1.10, 0.005, 7, 20), M.durbunHalka);
    halka.rotation.y = Math.PI / 2;
    halka.position.set(x + dx, y, 0);
    g.add(halka);
    /* iki yarım halkayı birleştiren cıvatalar */
    for (const dz of [-1, 1]) {
      const civata = silindir(0.0026, 0.0026, 0.012, M.durbunHalka, 8);
      civata.rotation.x = Math.PI / 2;
      civata.position.set(x + dx, y - r * 0.9, dz * r * 1.02);
      g.add(civata);
    }
    /* ayak */
    g.add(kutu(0.020, kaideYuksek, r * 1.5, M.durbunGovde,
      x + dx, y - r - kaideYuksek / 2 + 0.004, 0));
  }

  /* --- camlar --- */
  const camMal = new THREE.MeshBasicMaterial({
    color: 0x9fd4f0, transparent: true, opacity: 0.16,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false
  });
  const onLens = new THREE.Mesh(new THREE.CircleGeometry(rObj * 0.9, 22), camMal);
  onLens.rotation.y = Math.PI / 2;
  onLens.position.set(on + 0.044, y, 0);
  onLens.renderOrder = 1;
  g.add(onLens); lensler.push(onLens);

  const arkaLens = new THREE.Mesh(new THREE.CircleGeometry(rOk * 0.88, 22), camMal);
  arkaLens.rotation.y = -Math.PI / 2;
  arkaLens.position.set(arka - 0.038, y, 0);
  arkaLens.renderOrder = 1;
  g.add(arkaLens); lensler.push(arkaLens);

  /* --- artı tel --- */
  if (artiGoster) {
    const arti = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.92, 24),
      new THREE.MeshBasicMaterial({
        map: durbunArtiDokusu(), transparent: true,
        depthWrite: false, side: THREE.DoubleSide, toneMapped: false
      })
    );
    arti.rotation.y = -Math.PI / 2;
    arti.position.set(x - boy * 0.1, y, 0);
    arti.renderOrder = 2;
    g.add(arti);
  }

  return { grup: g, lensler, merkezY: y, ustY: y + r * 1.2 + 0.022 };
}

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
  return tabancaKur(takviyeler, secenek);
}

/* ============================================================
   SAVAŞ BIÇAĞI
   ============================================================ */
export function bicakYap() {
  const M = malzemeler();
  const kok = new THREE.Group();
  kok.name = 'bicak';

  /* ---------- bıçak gövdesi: daralan profil ---------- */
  const bicakSekli = new THREE.Shape();
  /* clip-point: karnı kavisli, sırtı uca doğru oyuk */
  bicakSekli.moveTo(0, -0.013);
  bicakSekli.lineTo(0.13, -0.0135);
  bicakSekli.quadraticCurveTo(0.205, -0.0125, 0.24, 0.009);
  bicakSekli.quadraticCurveTo(0.2, 0.0085, 0.172, 0.017);
  bicakSekli.lineTo(0.0, 0.017);
  bicakSekli.lineTo(0, -0.013);
  const bicakGeo = new THREE.ExtrudeGeometry(bicakSekli, {
    depth: 0.0048, bevelEnabled: true, bevelSize: 0.0016, bevelThickness: 0.0012, bevelSegments: 2
  });
  bicakGeo.translate(0, 0, -0.0024);
  const bicakMesh = new THREE.Mesh(bicakGeo, M.bicakCelik);
  bicakMesh.position.set(0.03, 0, 0);
  kok.add(bicakMesh);

  // kan oluğu (fuller)
  const oluk = kutu(0.15, 0.004, 0.0012, M.bicakKabza, 0.105, 0.006, 0.0028);
  kok.add(oluk);
  const oluk2 = oluk.clone(); oluk2.position.z = -0.0028;
  kok.add(oluk2);

  // testere dişleri (sırt)
  for (let i = 0; i < 11; i++) {
    const dis = new THREE.Mesh(
      new THREE.ConeGeometry(0.0042, 0.009, 4),
      M.bicakCelik
    );
    dis.position.set(0.085 + i * 0.0105, 0.021, 0);
    dis.rotation.z = -Math.PI / 2 - 0.3;
    kok.add(dis);
  }

  // kesici kenar parlaklığı
  const kenar = kutu(0.13, 0.0018, 0.0052, new THREE.MeshStandardMaterial({
    color: 0xeef4f8, roughness: 0.12, metalness: 0.4
  }), 0.095, -0.0132, 0);
  kok.add(kenar);

  /* ---------- balçak (guard) ---------- */
  const balcak = kutu(0.016, 0.062, 0.022, M.silahCelik, 0.028, 0.002, 0);
  kok.add(balcak);
  // alt tırnak
  const tirnak = kutu(0.01, 0.018, 0.016, M.silahCelik, 0.044, -0.03, 0);
  kok.add(tirnak);

  /* ---------- kabza ---------- */
  const kabza = silindir(0.0165, 0.015, 0.098, M.bicakKabza, 14);
  kabza.rotation.z = Math.PI / 2;
  kabza.position.set(-0.032, 0.001, 0);
  kok.add(kabza);
  // sargı halkaları
  for (let i = 0; i < 8; i++) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.0163, 0.0022, 5, 14), M.bicakKabza);
    h.rotation.y = Math.PI / 2;
    h.position.set(-0.072 + i * 0.0125, 0.001, 0);
    kok.add(h);
  }
  // kabza dibi (pommel)
  const dip = silindir(0.018, 0.0135, 0.016, M.silahCelik, 12);
  dip.rotation.z = Math.PI / 2;
  dip.position.set(-0.0855, 0.001, 0);
  kok.add(dip);
  // askı deliği
  /* askı deliği topuzun yan yüzünde: avuç içinde kaybolmasın */
  const delik = new THREE.Mesh(new THREE.TorusGeometry(0.0048, 0.0017, 5, 10), M.silahCelik);
  delik.rotation.x = Math.PI / 2;
  delik.position.set(-0.084, -0.012, 0);
  kok.add(delik);

  const namluNoktasi = new THREE.Object3D();
  namluNoktasi.position.set(0.265, 0, 0);
  kok.add(namluNoktasi);

  kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });

  return {
    grup: kok,
    namluNoktasi,
    kovanNoktasi: null,
    hareketli: {},
    elTutuslari: {
      // Çekiç kavraması: sap X ekseninde olduğu için avuç Y
      // çevresinde 90° döner, parmaklar sapın etrafından dolanır.
      sag: {
        konum: new THREE.Vector3(-0.046, 0.017, 0.029),
        aci: elYonu([0.62, -0.78, 0], [0, 0.10, 1]),
        kavrama: 1.0, basKavrama: 1.0
      },
      sol: null
    },
    nisanYuksekligi: 0
  };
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
  mpt76: {}, sar109t: {}, akm: {}, pompali: {}, mp5: {}, vektor: {}, scarH: {}, g3a7: {},
  m24: { optik: 'durbun', optikBuyutme: 8, bipod: true },
  aug: { optik: 'durbun', optikBuyutme: 2 },
  m249: { bipod: true },
  barrett: { optik: 'durbun', optikBuyutme: 10, bipod: true },
  knt76: { optik: 'durbun', optikBuyutme: 6 }
};

export function modelYap(silahAnahtari, takviyeler = []) {
  switch (silahAnahtari) {
    case 'm416': return m416Yap(takviyeler);
    case 'glock19': return glock19Yap(takviyeler);
    case 'cay': return cayYap();
    case 'kahve': return kahveYap();
    case 'sargi': return sargiYap();
    case 'sigara': return sigaraYap();
    case 'mpt76': case 'sar109t': case 'akm': case 'm24': case 'pompali':
    case 'mp5': case 'vektor': case 'scarH': case 'g3a7': case 'aug':
    case 'm249': case 'barrett': case 'knt76':
      return tufekVaryantiYap(silahAnahtari, TUFEK_VARYANTLARI[silahAnahtari], takviyeler);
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

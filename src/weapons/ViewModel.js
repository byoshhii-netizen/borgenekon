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
import { rastgele } from '../core/Utils.js';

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
   EL
   Eklemli parmaklar: kavrama ve yumruk için açı değiştirilebilir.
   ============================================================ */
export function elYap(taraf = 'sag', eldivenli = true, secenekler = {}) {
  const M = malzemeler();
  const deri = eldivenli ? M.eldiven : M.ten;
  const sirtMal = eldivenli ? M.eldivenSirt : M.ten;
  const pedMal = eldivenli ? M.eldivenPed : M.ten;
  const avucMal = eldivenli ? M.eldivenAvuc : M.ten;
  const isaret = taraf === 'sag' ? 1 : -1;
  const sargi = !!secenekler.sargi;       // yumruk: bileğe bandaj

  const kok = new THREE.Group();
  kok.name = 'el-' + taraf;

  const kure = (rx, ry, rz, mal, x = 0, y = 0, z = 0, seg = 12) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.max(6, seg - 4)), mal);
    m.scale.set(rx, ry, rz);
    m.position.set(x, y, z);
    return m;
  };

  /* ---------------- avuç ---------------- */
  const avuc = new THREE.Group();

  /* Çekirdek: kutu değil, yastık biçimli elipsoit. Eski kutu
     avuç köşeli görünüyordu; el bu yüzden "biçimsiz" duruyordu. */
  const avucGovde = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), deri);
  avucGovde.name = 'el-avuc-govde';
  avucGovde.scale.set(0.038, 0.0158, 0.038);
  avucGovde.position.set(0.002, 0, 0);
  avuc.add(avucGovde);

  /* El sırtı plakası — eldivenin koyu kumaşı, hafif kavisli */
  const sirt = kure(0.033, 0.0062, 0.0335, sirtMal, 0.004, 0.0108, 0, 14);
  avuc.add(sirt);

  /* Avuç içi takviye yaması (açık renk deri) */
  const avucYama = kure(0.028, 0.0042, 0.029, avucMal, 0.004, -0.0138, isaret * 0.002, 12);
  avuc.add(avucYama);

  /* Tenar (başparmak yastığı) ve hipotenar (serçe yastığı) */
  avuc.add(kure(0.021, 0.0135, 0.0145, deri, 0.002, -0.004, isaret * 0.026, 10));
  avuc.add(kure(0.025, 0.0115, 0.0115, deri, -0.004, -0.003, -isaret * 0.028, 10));

  /* ---------------- parmaklar ---------------- */
  const parmaklar = [];
  const parmakBoylari = [
    { boy: [0.036, 0.026, 0.019], r: 0.0112, z: 0.0245, y: 0.0045, acilim: 0.10 },  // işaret
    { boy: [0.039, 0.029, 0.020], r: 0.0116, z: 0.0082, y: 0.0055, acilim: 0.03 },  // orta
    { boy: [0.036, 0.027, 0.019], r: 0.0108, z: -0.0082, y: 0.0040, acilim: -0.04 }, // yüzük
    { boy: [0.029, 0.021, 0.016], r: 0.0096, z: -0.0245, y: 0.0015, acilim: -0.12 }  // serçe
  ];
  parmakBoylari.forEach((p, i) => {
    /* Boğum topu: parmaklar artık kutunun kenarından değil,
       gerçek bir boğumdan çıkıyor. */
    const bogum = kure(p.r * 1.15, p.r * 1.12, p.r * 1.08, deri,
      0.033, p.y, isaret * p.z, 10);
    avuc.add(bogum);
    /* Eldiven boğum pedi (askerî eldiven) */
    if (eldivenli) {
      const ped = kure(p.r * 0.95, p.r * 0.5, p.r * 0.86, pedMal,
        0.033, p.y + p.r * 0.78, isaret * p.z, 8);
      avuc.add(ped);
    }

    const kokEklem = new THREE.Group();
    kokEklem.position.set(0.034, p.y, isaret * p.z);
    kokEklem.rotation.y = isaret * p.acilim;
    let ebeveyn = kokEklem;
    const eklemler = [];
    p.boy.forEach((boy, k) => {
      const eklem = new THREE.Group();
      if (k > 0) eklem.position.x = p.boy[k - 1];
      const r1 = p.r * (1 - k * 0.1);
      const falanks = new THREE.Mesh(
        new THREE.CapsuleGeometry(r1, Math.max(0.004, boy - r1 * 1.6), 3, 8), deri);
      falanks.rotation.z = Math.PI / 2;
      falanks.position.x = boy / 2;
      eklem.add(falanks);
      /* boğum düğümü — parmak eklemi kıvrılınca kopuk görünmesin */
      if (k < 2) {
        const d = kure(r1 * 1.02, r1 * 1.02, r1 * 0.98, deri, boy, 0, 0, 8);
        eklem.add(d);
      } else if (eldivenli) {
        /* tırnak yerine eldiven ucu dikişi */
        const uc = kure(r1 * 0.92, r1 * 0.9, r1 * 0.88, sirtMal, boy * 0.92, 0, 0, 8);
        eklem.add(uc);
      }
      ebeveyn.add(eklem);
      ebeveyn = eklem;
      eklemler.push(eklem);
    });
    avuc.add(kokEklem);
    parmaklar.push({ kok: kokEklem, eklemler });
  });

  /* ---------------- başparmak ---------------- */
  /* Başparmak avucun yan-altından çıkar, ele doğru 55° açıyla
     yerleşir; CS tarzı kavramalarda sapın üstüne biner. */
  const basKok = new THREE.Group();
  basKok.position.set(0.004, -0.007, isaret * 0.030);
  basKok.rotation.y = isaret * -0.62;
  basKok.rotation.z = -0.30;
  basKok.rotation.x = isaret * 0.22;

  const bas0 = new THREE.Group();                 // metakarp
  const bas0M = new THREE.Mesh(new THREE.CapsuleGeometry(0.0138, 0.016, 3, 9), deri);
  bas0M.rotation.z = Math.PI / 2; bas0M.position.x = 0.013;
  bas0.add(bas0M);
  basKok.add(bas0);

  const bas1 = new THREE.Group();
  bas1.position.x = 0.026;
  const bas1M = new THREE.Mesh(new THREE.CapsuleGeometry(0.0126, 0.013, 3, 9), deri);
  bas1M.rotation.z = Math.PI / 2; bas1M.position.x = 0.0125;
  bas1.add(bas1M);
  bas1.add(kure(0.0128, 0.0128, 0.0122, deri, 0.025, 0, 0, 8));
  bas0.add(bas1);

  const bas2 = new THREE.Group();
  bas2.position.x = 0.025;
  const bas2M = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.010, 3, 9), deri);
  bas2M.rotation.z = Math.PI / 2; bas2M.position.x = 0.010;
  bas2.add(bas2M);
  if (eldivenli) bas2.add(kure(0.0102, 0.0098, 0.0096, sirtMal, 0.019, 0, 0, 8));
  bas1.add(bas2);
  avuc.add(basKok);

  const basparmak = { kok: basKok, eklemler: [bas1, bas2], metakarp: bas0 };

  avuc.rotation.x = isaret * 0.06;
  kok.add(avuc);

  /* ---------------- bilek ve manşet ---------------- */
  /* Manşet avuçla birlikte DÖNMEZ: önkolun devamıdır. */
  const bilek = new THREE.Group();
  bilek.add(kure(0.019, 0.0138, 0.021, deri, -0.030, 0, 0, 10));
  const manset = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0202, 0.0184, 0.028, 14), sirtMal);
  manset.rotation.z = Math.PI / 2;
  manset.position.set(-0.050, 0, 0);
  bilek.add(manset);
  /* cırt cırt kayış + toka */
  const kayis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0218, 0.0218, 0.010, 14), M.eldivenKayis);
  kayis.rotation.z = Math.PI / 2;
  kayis.position.set(-0.042, 0, 0);
  bilek.add(kayis);
  const toka = kutu(0.011, 0.007, 0.013, M.eldivenPed, -0.042, 0.0205, isaret * 0.003);
  bilek.add(toka);
  /* manşet ağzı */
  const agiz = new THREE.Mesh(new THREE.TorusGeometry(0.0200, 0.0026, 6, 16), M.eldivenPed);
  agiz.rotation.y = Math.PI / 2;
  agiz.position.set(-0.0638, 0, 0);
  bilek.add(agiz);

  if (sargi) {
    /* Yumruk modu: bileğe sarılı bandaj halkaları */
    for (let i = 0; i < 8; i++) {
      const h = new THREE.Mesh(
        new THREE.TorusGeometry(0.0204 + i * 0.0003, 0.0042, 6, 14), M.elSargi);
      h.rotation.y = Math.PI / 2;
      h.rotation.x = 0.07;
      h.position.set(-0.033 - i * 0.0058, 0, 0);
      bilek.add(h);
    }
  }
  kok.add(bilek);

  /* ---------------- parmak açı ayarı ---------------- */
  function parmaklariAyarla(bukmeler, basMiktar = 0.6) {
    parmaklar.forEach((p, i) => {
      const miktar = bukmeler[i] ?? 0;
      p.eklemler[0].rotation.z = -1.05 * miktar;
      p.eklemler[1].rotation.z = -1.25 * miktar;
      p.eklemler[2].rotation.z = -0.75 * miktar;
    });
    basparmak.eklemler[0].rotation.z = -0.55 * basMiktar;
    basparmak.eklemler[1].rotation.z = -0.7 * basMiktar;
    basparmak.kok.rotation.z = -0.30 - 0.25 * basMiktar;
  }
  function kavra(miktar = 1, basMiktar = miktar) {
    parmaklariAyarla(parmaklar.map((_, i) => miktar * (1 + i * 0.04)), basMiktar);
  }
  kavra(0.25);

  function avucAcisi(x = 0, y = 0, z = 0) {
    avuc.rotation.set(x, y, z);
  }

  kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.receiveShadow = false; } });
  return { grup: kok, avuc, avucGovde, bilek, parmaklar, basparmak,
           kavra, parmaklariAyarla, avucAcisi };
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
        konum: new THREE.Vector3(-0.044, 0.010, -0.031),
        aci: new THREE.Euler(0, 0, 0.05),
        avucAci: new THREE.Euler(0, -Math.PI / 2, -0.08),
        kavrama: 1.06, basKavrama: 0.92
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

/* ============================================================
   ZARLEMENT — sigara paketi ve tek dal
   +X ileri. Paket kapalıyken elde, dal çıkınca parmak arasında.
   ============================================================ */
/* ============================================================
   ÇAY — ince belli bardak, tabak ve kaşık
   ------------------------------------------------------------
   Bardak torna (lathe) ile gerçek "ince belli" profilinden
   çıkarılır: tabandan yukarı daralan bel, sonra dışa açılan
   ağız. Cam saydam, çay içeride ayrı bir gövde; içtikçe seviye
   düşer. Üstünde buhar.
   ============================================================ */
export function cayYap() {
  const kok = new THREE.Group();
  kok.name = 'cay';

  const camMal = new THREE.MeshPhysicalMaterial({
    color: 0xdfeaf0, roughness: 0.04, metalness: 0,
    transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0.03,
    side: THREE.DoubleSide
  });
  /* "tavşan kanı": koyu kiremit, hafif saydam */
  const cayMal = new THREE.MeshPhysicalMaterial({
    color: 0x7a2c08, roughness: 0.08, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.05
  });
  const tabakMal = new THREE.MeshStandardMaterial({
    color: 0xe8e4dc, roughness: 0.34, metalness: 0.04
  });
  const altinMal = new THREE.MeshStandardMaterial({
    color: 0xc9a243, roughness: 0.3, metalness: 0.85
  });
  const kasikMal = new THREE.MeshStandardMaterial({
    color: 0xb9bcc0, roughness: 0.22, metalness: 0.9
  });

  /* --- ince belli bardak profili (metre) --- */
  const B = [
    [0.000, 0.0215], [0.004, 0.0225], [0.010, 0.0205],
    [0.020, 0.0172], [0.030, 0.0158], [0.040, 0.0170],
    [0.052, 0.0205], [0.064, 0.0238], [0.076, 0.0258], [0.083, 0.0262]
  ];
  const bardak = torna(B.map(([y, r]) => [y, r]), camMal, 0, 0, 0, 24);
  bardak.rotation.z = Math.PI / 2;     // torna ekseni +X -> +Y
  bardak.userData.birlestirme = false;
  kok.add(bardak);
  /* ağız halkası (altın yaldız) */
  const yaldiz = new THREE.Mesh(
    new THREE.TorusGeometry(0.0262, 0.0012, 5, 24), altinMal);
  yaldiz.rotation.x = Math.PI / 2;
  yaldiz.position.y = 0.082;
  kok.add(yaldiz);

  /* --- çay: içeride, seviyesi değişen gövde --- */
  const cayGrup = new THREE.Group();
  const cayGovde = torna(
    B.slice(0, 9).map(([y, r]) => [y, Math.max(0.001, r - 0.0022)]),
    cayMal, 0, 0, 0, 20);
  cayGovde.rotation.z = Math.PI / 2;
  cayGovde.userData.birlestirme = false;
  cayGrup.add(cayGovde);
  const yuzey = new THREE.Mesh(new THREE.CircleGeometry(0.0232, 20), cayMal);
  yuzey.rotation.x = -Math.PI / 2;
  yuzey.position.y = 0.0735;
  yuzey.userData.birlestirme = false;
  cayGrup.add(yuzey);
  kok.add(cayGrup);

  /* --- tabak --- */
  const tabak = torna([
    [0.000, 0.0], [0.000, 0.052], [0.004, 0.054], [0.006, 0.052],
    [0.006, 0.030], [0.009, 0.028], [0.009, 0.0]
  ], tabakMal, 0, -0.009, 0, 24);
  tabak.rotation.z = Math.PI / 2;
  kok.add(tabak);
  /* tabak kenarında ince yaldız */
  const tYaldiz = new THREE.Mesh(
    new THREE.TorusGeometry(0.0505, 0.0009, 5, 26), altinMal);
  tYaldiz.rotation.x = Math.PI / 2;
  tYaldiz.position.y = -0.0045;
  kok.add(tYaldiz);

  /* --- kaşık --- */
  const kasik = new THREE.Group();
  const sap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.0022, 0.0055), kasikMal);
  sap.position.set(0.022, 0, 0);
  kasik.add(sap);
  const kepce = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), kasikMal);
  kepce.scale.set(1.25, 0.34, 0.85);
  kepce.position.set(-0.008, -0.0012, 0);
  kasik.add(kepce);
  kasik.position.set(0.012, -0.0035, 0.03);
  kasik.rotation.y = -0.5;
  kasik.rotation.z = 0.06;
  kok.add(kasik);

  /* --- buhar --- */
  const buharMal = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.085,
    depthWrite: false, toneMapped: false
  });
  const buhar = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.005 + i * 0.0022, 7, 6), buharMal);
    b.position.set(0, 0.092 + i * 0.017, 0);
    b.userData.birlestirme = false;
    buhar.add(b);
  }
  kok.add(buhar);

  const namluNoktasi = new THREE.Object3D();
  namluNoktasi.position.set(0, 0.09, 0);
  kok.add(namluNoktasi);

  return {
    grup: kok, namluNoktasi, kovanNoktasi: null,
    nisanYuksekligi: 0.05, durbunVar: false, icecek: true,
    hareketli: {
      sivi: cayGrup, siviYuzey: yuzey, buhar, kasik,
      tetik: null, surgu: null, sarjor: null, kurmaKolu: null,
      nisanGrup: new THREE.Group(), durbunLensleri: []
    },
    elTutuslari: {
      /* Bardak sıcaktır: tabağı avuçla taşınır, bardak baş ve
         işaret parmağıyla belinden tutulur. El, bardağın SAĞ
         yanından gelir. */
      sag: {
        konum: new THREE.Vector3(0.0, 0.004, 0.052),
        aci: new THREE.Euler(0, -0.12, 0.0),
        parmakBukumu: [0.55, 0.62, 0.72, 0.78],
        basparmakBukumu: 0.55
      },
      sol: null
    }
  };
}

/* ============================================================
   TÜRK KAHVESİ — fincan, tabak, köpük ve lokum
   ============================================================ */
export function kahveYap() {
  const kok = new THREE.Group();
  kok.name = 'kahve';

  const porselen = new THREE.MeshStandardMaterial({
    color: 0xf2eee6, roughness: 0.22, metalness: 0.03
  });
  const altinMal = new THREE.MeshStandardMaterial({
    color: 0xc9a243, roughness: 0.28, metalness: 0.88
  });
  const kahveMal = new THREE.MeshStandardMaterial({
    color: 0x2c1a10, roughness: 0.3, metalness: 0.05
  });
  const kopukMal = new THREE.MeshStandardMaterial({
    color: 0x8a6136, roughness: 0.72, metalness: 0.02
  });
  const lokumMal = new THREE.MeshStandardMaterial({
    color: 0xe7c9d4, roughness: 0.82, metalness: 0.0
  });

  /* fincan: dibi dar, ağzı geniş */
  const F = [
    [0.000, 0.0], [0.000, 0.019], [0.003, 0.0205],
    [0.018, 0.0235], [0.036, 0.0272], [0.046, 0.0282], [0.046, 0.0262],
    [0.004, 0.0178], [0.004, 0.0]
  ];
  const fincan = torna(F, porselen, 0, 0, 0, 22);
  fincan.rotation.z = Math.PI / 2;
  kok.add(fincan);
  const agiz = new THREE.Mesh(new THREE.TorusGeometry(0.0282, 0.0012, 5, 22), altinMal);
  agiz.rotation.x = Math.PI / 2;
  agiz.position.y = 0.046;
  kok.add(agiz);

  /* kulp */
  const kulp = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0032, 6, 14, Math.PI * 1.35), porselen);
  kulp.rotation.y = Math.PI / 2;
  kulp.rotation.z = -0.35;
  kulp.position.set(0.0315, 0.027, 0);
  kok.add(kulp);

  /* kahve + köpük */
  const sivi = new THREE.Group();
  const kahveGovde = torna(
    F.slice(1, 6).map(([y, r]) => [y, Math.max(0.001, r - 0.0022)]),
    kahveMal, 0, 0, 0, 18);
  kahveGovde.rotation.z = Math.PI / 2;
  sivi.add(kahveGovde);
  const kopuk = new THREE.Mesh(new THREE.CircleGeometry(0.0255, 20), kopukMal);
  kopuk.rotation.x = -Math.PI / 2;
  kopuk.position.y = 0.0405;
  sivi.add(kopuk);
  kok.add(sivi);

  /* tabak + lokum */
  const tabak = torna([
    [0.000, 0.0], [0.000, 0.047], [0.004, 0.049], [0.006, 0.047],
    [0.006, 0.026], [0.009, 0.024], [0.009, 0.0]
  ], porselen, 0, -0.009, 0, 22);
  tabak.rotation.z = Math.PI / 2;
  kok.add(tabak);
  const lokum = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.016), lokumMal);
  lokum.position.set(0.0, -0.0, 0.034);
  lokum.rotation.y = 0.4;
  kok.add(lokum);

  const buharMal = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.075,
    depthWrite: false, toneMapped: false
  });
  const buhar = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.0048 + i * 0.0022, 7, 6), buharMal);
    b.position.set(0, 0.056 + i * 0.016, 0);
    b.userData.birlestirme = false;
    buhar.add(b);
  }
  kok.add(buhar);

  const namluNoktasi = new THREE.Object3D();
  namluNoktasi.position.set(0, 0.055, 0);
  kok.add(namluNoktasi);

  return {
    grup: kok, namluNoktasi, kovanNoktasi: null,
    nisanYuksekligi: 0.04, durbunVar: false, icecek: true,
    hareketli: {
      sivi, siviYuzey: kopuk, buhar, kasik: null,
      tetik: null, surgu: null, sarjor: null, kurmaKolu: null,
      nisanGrup: new THREE.Group(), durbunLensleri: []
    },
    elTutuslari: {
      sag: {
        konum: new THREE.Vector3(0.0, 0.002, 0.048),
        aci: new THREE.Euler(0, -0.12, 0.0),
        parmakBukumu: [0.6, 0.68, 0.76, 0.8],
        basparmakBukumu: 0.6
      },
      sol: null
    }
  };
}

/* ============================================================
   SIHHİYE PAKETİ — elde taşınan sargı seti
   +X ileri. Sağ tık basılıyken sarma animasyonu oynar.
   ============================================================ */
export function sargiYap() {
  const M = malzemeler();
  const kok = new THREE.Group();
  kok.name = 'sargi';

  const bezMal = new THREE.MeshStandardMaterial({
    color: 0xe6e0d2, roughness: 0.93, metalness: 0.01
  });
  const bezGolge = new THREE.MeshStandardMaterial({
    color: 0xcfc7b4, roughness: 0.95, metalness: 0.01
  });
  const kilifMal = new THREE.MeshStandardMaterial({
    color: 0x3c4436, roughness: 0.88, metalness: 0.04
  });
  const haciMal = new THREE.MeshBasicMaterial({ color: 0xc8302a });

  /* ---- kılıf (kapalı hâl) ---- */
  const kilif = new THREE.Group();
  kilif.add(pahliKutu(0.088, 0.062, 0.034, kilifMal, 0, 0, 0, 0.006));
  // kayış
  kilif.add(pahliKutu(0.092, 0.012, 0.036, M.silahKoyu, 0, 0.018, 0, 0.003));
  // kırmızı haç
  const dikey = new THREE.Mesh(new THREE.PlaneGeometry(0.009, 0.03), haciMal);
  dikey.position.set(0.004, 0, 0.0172);
  kilif.add(dikey);
  const yatay = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.009), haciMal);
  yatay.position.set(0.004, 0, 0.0172);
  kilif.add(yatay);
  kok.add(kilif);

  /* ---- sargı rulosu (sarma sırasında görünür) ---- */
  const rulo = new THREE.Group();
  const govde = torna([
    [0, 0.0], [0.002, 0.021], [0.030, 0.021], [0.032, 0.0]
  ], bezMal, -0.016, 0, 0, 16);
  govde.rotation.z = Math.PI / 2;      // ekseni dikey dursun
  rulo.add(govde);
  /* sarım çizgileri */
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(
      new THREE.TorusGeometry(0.0212, 0.0016, 5, 16), bezGolge);
    c.rotation.x = Math.PI / 2;
    c.position.set(0, -0.012 + i * 0.008, 0);
    rulo.add(c);
  }
  /* açılmış uç */
  const uc = pahliKutu(0.055, 0.0016, 0.026, bezMal, 0.03, -0.006, 0, 0.0006);
  uc.rotation.z = -0.22;
  rulo.add(uc);
  rulo.visible = false;
  kok.add(rulo);

  const namluNoktasi = new THREE.Object3D();
  namluNoktasi.position.set(0.05, 0, 0);
  kok.add(namluNoktasi);

  return {
    grup: kok,
    namluNoktasi,
    kovanNoktasi: null,
    nisanYuksekligi: 0.02,
    durbunVar: false,
    sargi: true,
    hareketli: { kilif, rulo, tetik: null, surgu: null, sarjor: null,
      kurmaKolu: null, nisanGrup: new THREE.Group(), durbunLensleri: [] },
    elTutuslari: {
      sag: {
        konum: new THREE.Vector3(-0.012, -0.03, 0.012),
        aci: new THREE.Euler(0, 0.9, 0.35),
        parmakBukumu: [0.95, 1.0, 1.05, 1.05],
        basparmakBukumu: 0.8
      },
      sol: {
        konum: new THREE.Vector3(0.03, -0.028, -0.03),
        aci: new THREE.Euler(0.2, -0.85, -0.3),
        parmakBukumu: [0.9, 0.95, 1.0, 1.0],
        basparmakBukumu: 0.75
      }
    }
  };
}

export function sigaraYap() {
  const M = malzemeler();
  const kok = new THREE.Group();
  kok.name = 'sigara';

  /* ---- paket ---- */
  const paket = new THREE.Group();
  paket.rotation.y = -Math.PI / 2;
  /* Paketin ağırlık merkezi avucun içine gelsin: eskiden kutunun
     ortası elin 5-6 cm üstünde kalıyordu, paket havada duruyor
     gibi görünüyordu. */
  paket.position.set(0.004, -0.030, 0);
  const tuval = document.createElement('canvas');
  tuval.width = 256; tuval.height = 256;
  const c = tuval.getContext('2d');
  // koyu lacivert-bordo paket
  const gr = c.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#1d2430'); gr.addColorStop(0.55, '#141a24'); gr.addColorStop(1, '#0d1118');
  c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  // altın şerit
  c.fillStyle = '#c0a052'; c.fillRect(0, 96, 256, 7);
  c.fillRect(0, 150, 256, 3);
  // arma
  c.strokeStyle = '#c0a052'; c.lineWidth = 5;
  c.beginPath(); c.arc(128, 66, 30, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#c0a052';
  c.beginPath(); c.moveTo(128, 46); c.lineTo(140, 80); c.lineTo(116, 80); c.closePath(); c.fill();
  // marka
  c.fillStyle = '#e8dfc4'; c.textAlign = 'center';
  c.font = 'bold 34px Georgia';
  c.fillText('ZARLEMENT', 128, 134);
  c.fillStyle = '#8d8straight'; 
  c.fillStyle = '#8d8570'; c.font = '15px Arial';
  c.fillText('20 ADET FİLTRELİ', 128, 172);
  // uyarı bandı
  c.fillStyle = '#e9e4d6'; c.fillRect(10, 196, 236, 48);
  c.strokeStyle = '#11131a'; c.lineWidth = 3; c.strokeRect(10, 196, 236, 48);
  c.fillStyle = '#11131a'; c.font = 'bold 17px Arial';
  c.fillText('SİGARA İÇMEK ÖLDÜRÜR', 128, 226);
  const doku = new THREE.CanvasTexture(tuval);
  doku.colorSpace = THREE.SRGBColorSpace;

  const paketMal = new THREE.MeshBasicMaterial({
    map: doku, color: 0xffffff, toneMapped: false
  });
  const paketYan = new THREE.MeshStandardMaterial({ color: 0x151b25, roughness: 0.72 });
  const kutuGeo = new THREE.BoxGeometry(0.055, 0.088, 0.028);
  const kutu = new THREE.Mesh(kutuGeo, [paketYan, paketYan, paketYan, paketYan, paketMal, paketYan]);
  paket.add(kutu);
  // açılan kapak
  const kapak = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.022, 0.028), paketYan);
  kapak.position.set(0, 0.055, -0.012);
  paket.add(kapak);
  // içindeki dallar
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.03, 6), M.kagit ?? paketYan);
    d.position.set(-0.016 + i * 0.011, 0.055, 0.004);
    paket.add(d);
  }
  kok.add(paket);

  /* ---- tek dal ---- */
  const dal = new THREE.Group();
  const kagitMal = new THREE.MeshStandardMaterial({ color: 0xeae4d6, roughness: 0.92 });
  const filtreMal = new THREE.MeshStandardMaterial({ color: 0xc19a5c, roughness: 0.94 });
  const kulMal = new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 1 });
  const korMal = new THREE.MeshBasicMaterial({ color: 0xff5a1e });

  const govde = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.062, 10), kagitMal);
  govde.rotation.z = Math.PI / 2;
  govde.position.x = 0.006;
  dal.add(govde);
  const filtre = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.026, 10), filtreMal);
  filtre.rotation.z = Math.PI / 2;
  filtre.position.x = -0.038;
  dal.add(filtre);
  // yanan uç
  const kul = new THREE.Mesh(new THREE.CylinderGeometry(0.0053, 0.0045, 0.013, 10), kulMal);
  kul.rotation.z = Math.PI / 2;
  kul.position.x = 0.0435;
  dal.add(kul);
  const kor = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0038, 0.005, 10), korMal);
  kor.rotation.z = Math.PI / 2;
  kor.position.x = 0.0505;
  dal.add(kor);
  /* Dal modelin köküne DEĞİL, elin işaret parmağına bağlanır
     (Silah._elleriKur yapar). Eskiden sabit bir noktada duruyordu;
     el hareket ettikçe sigara havada asılı kalıyor, parmaklardan
     bir karış uzakta duruyordu. Artık parmakla birlikte hareket
     eder. Buradaki konum, parmağın orta boğumuna göre yereldir. */
  /* y, parmak yarıçapının (11 mm) altında kalırsa sigara
     parmağın İÇİNDE kalıyor ve görünmüyordu: avuç tarafına
     15 mm indirildi, iki parmağın tam arasına oturuyor. */
  /* Sigara iki parmağın ARASINA, parmak sırtı hizasına oturur:
     y=0 iken parmakların içinde kalıp görünmüyordu, y=-0.015 iken
     avucun altına düşüp "havada" duruyordu. +y, sırt tarafı. */
  dal.position.set(0.046, 0.005, 0);
  dal.rotation.set(0, 0, -0.06);
  dal.scale.setScalar(1.0);
  dal.visible = false;
  /* Grafta görünmesi için bir yere eklenmeli; el bulunana kadar
     kökte durur, Silah onu parmağa taşır. */
  kok.add(dal);

  kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });

  return {
    grup: kok,
    namluNoktasi: (() => { const o = new THREE.Object3D(); o.position.set(0.05, 0, 0); kok.add(o); return o; })(),
    kovanNoktasi: (() => { const o = new THREE.Object3D(); kok.add(o); return o; })(),
    hareketli: { paket, dal, kor, kul, govde },
    dalEleBaglanir: true,
    sigara: true,
    elTutuslari: {
      /* Dal tutuşu: işaret ve orta parmak hafif kapalı, yüzük ve
         serçe avuca toplanmış, başparmak serbest. Sigaranın
         kendisi işaret parmağının orta boğumuna bağlıdır. */
      sag: {
        konum: new THREE.Vector3(-0.004, -0.018, 0),
        aci: new THREE.Euler(0, 1.05, 0.5),
        avucAci: new THREE.Euler(0.10, 0, 0.05),
        parmakBukumu: [0.46, 0.52, 1.14, 1.20],
        basparmakBukumu: 0.34,
        kavrama: 0.8, basKavrama: 0.4
      },
      /* Paket tutuşu: dört parmak kutunun arkasından sarar,
         başparmak önden bastırır. */
      paket: {
        konum: new THREE.Vector3(-0.004, -0.030, 0.004),
        aci: new THREE.Euler(0, 0, 0),
        avucAci: new THREE.Euler(0, 0, 0.12),
        parmakBukumu: [0.96, 1.0, 1.0, 0.96],
        basparmakBukumu: 1.05
      }
    },
    nisanYuksekligi: 0.05
  };
}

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

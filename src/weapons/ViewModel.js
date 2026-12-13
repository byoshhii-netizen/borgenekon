/* ============================================================
   BORGENEKON — birinci şahıs silah modelleri (view model)
   Tüm modeller parça parça, elle, prosedürel olarak kurulur.
   Hiçbir harici model dosyası kullanılmaz.
   ============================================================ */

import * as THREE from 'three';
import {
  pahliKutu, yanProfil, torna, namlu as namluSekli, boru as boruSekli,
  delikSirasi, ray as rayYap, tutusCizgileri
} from './Shapes.js';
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
  const M = malzemeler();
  const kok = new THREE.Group();
  kok.name = 'm416';

  const durbun2x = takviyeler.includes('durbun2x');
  const durbun4x = takviyeler.includes('durbun4x');
  const susturucu = takviyeler.includes('susturucu');
  const kabza = takviyeler.includes('dikeyKabza');
  const agirNamlu = takviyeler.includes('agirNamlu');
  const genisSarjor = takviyeler.includes('genisSarjor');

  /* ---------- alt alıcı (lower receiver) ---------- */
  const alt = new THREE.Group();
  alt.add(kutu(0.30, 0.056, 0.048, M.polimer, 0, 0, 0));
  // şarjör kuyusu
  alt.add(kutu(0.072, 0.052, 0.046, M.polimer, 0.02, -0.044, 0));
  // tetik korkuluğu
  const korkuluk = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.0055, 6, 16, Math.PI * 1.15),
    M.polimer
  );
  korkuluk.rotation.x = Math.PI / 2;
  korkuluk.rotation.z = -0.35;
  korkuluk.position.set(-0.035, -0.036, 0);
  alt.add(korkuluk);
  // tetik
  const tetik = new THREE.Group();
  const tetikM = kutu(0.009, 0.026, 0.009, M.silahCelik, 0, -0.012, 0);
  tetikM.rotation.z = 0.16;
  tetik.add(tetikM);
  tetik.position.set(-0.038, -0.028, 0);
  alt.add(tetik);
  // emniyet/mod seçici
  const secici = silindir(0.0075, 0.0075, 0.012, M.silahCelik, 10);
  secici.rotation.z = Math.PI / 2;
  secici.position.set(-0.058, -0.004, 0.026);
  alt.add(secici);
  const seciciKol = kutu(0.024, 0.006, 0.005, M.silahCelik, -0.068, -0.004, 0.03);
  alt.add(seciciKol);
  // şarjör mandalı
  alt.add(kutu(0.012, 0.012, 0.008, M.silahCelik, 0.058, -0.016, 0.027));
  kok.add(alt);

  /* ---------- kabza ---------- */
  const kabzaGrup = new THREE.Group();
  const kabzaGovde = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.125, 0.042),
    M.polimerHaki
  );
  kabzaGovde.position.set(-0.062, -0.088, 0);
  kabzaGovde.rotation.z = 0.33;
  kabzaGrup.add(kabzaGovde);
  // kabza kaymazlıkları
  for (let i = 0; i < 5; i++) {
    const cizik = kutu(0.004, 0.056, 0.044, M.silahKoyu, -0.045 - i * 0.011, -0.07 - i * 0.012, 0);
    cizik.rotation.z = 0.33;
    kabzaGrup.add(cizik);
  }
  // kabza dibi
  const kabzaDip = kutu(0.05, 0.012, 0.04, M.silahKoyu, -0.084, -0.146, 0);
  kabzaDip.rotation.z = 0.33;
  kabzaGrup.add(kabzaDip);
  kok.add(kabzaGrup);

  /* ---------- üst alıcı (upper receiver) ---------- */
  const ust = new THREE.Group();
  ust.add(kutu(0.30, 0.05, 0.046, M.silahCelik, 0, 0.052, 0));
  // taşıma rayı (picatinny) — dişler
  for (let i = 0; i < 22; i++) {
    ust.add(kutu(0.0062, 0.008, 0.038, M.silahKoyu, -0.14 + i * 0.0132, 0.081, 0));
  }
  ust.add(kutu(0.30, 0.006, 0.042, M.silahCelik, 0, 0.0765, 0));
  // boşaltma penceresi
  const pencere = kutu(0.042, 0.026, 0.004, M.silahKoyu, 0.052, 0.05, 0.0235);
  ust.add(pencere);
  // toz kapağı
  const tozKapak = kutu(0.044, 0.024, 0.004, M.silahCelik, 0.052, 0.05, 0.026);
  ust.add(tozKapak);
  // ileri itme düğmesi
  ust.add(silindir(0.008, 0.008, 0.01, M.silahCelik, 10)
    .translateX(0.088).translateY(0.042).translateZ(0.025));
  // kurma kolu (şarjör arkası)
  const kurmaKolu = new THREE.Group();
  kurmaKolu.add(kutu(0.05, 0.016, 0.014, M.silahKoyu, -0.14, 0.064, 0));
  kurmaKolu.add(kutu(0.014, 0.022, 0.05, M.silahKoyu, -0.165, 0.064, 0));
  ust.add(kurmaKolu);
  kok.add(ust);

  /* ---------- el kundağı ---------- */
  const kundak = new THREE.Group();
  const kundakGovde = kutu(0.215, 0.054, 0.05, M.polimerHaki, 0.255, 0.026, 0);
  kundak.add(kundakGovde);
  // M-LOK delikleri (yan)
  for (let i = 0; i < 7; i++) {
    for (const zz of [0.0255, -0.0255]) {
      kundak.add(kutu(0.018, 0.009, 0.004, M.silahKoyu, 0.17 + i * 0.027, 0.03, zz));
    }
  }
  // havalandırma delikleri (üst)
  for (let i = 0; i < 6; i++) {
    const delik = silindir(0.006, 0.006, 0.006, M.silahKoyu, 10);
    delik.position.set(0.18 + i * 0.03, 0.0525, 0.014);
    kundak.add(delik);
    const delik2 = delik.clone(); delik2.position.z = -0.014;
    kundak.add(delik2);
  }
  // alt ray
  for (let i = 0; i < 10; i++) {
    kundak.add(kutu(0.0062, 0.007, 0.03, M.silahKoyu, 0.19 + i * 0.0132, -0.004, 0));
  }
  kok.add(kundak);

  /* ---------- gaz bloğu + namlu ---------- */
  const namluGrup = new THREE.Group();
  const namluBoy = agirNamlu ? 0.17 : 0.12;
  const namluDis = silindir(agirNamlu ? 0.012 : 0.0098, agirNamlu ? 0.013 : 0.0105, namluBoy, M.namlu, 16);
  namluDis.rotation.z = Math.PI / 2;
  namluDis.position.set(0.365 + namluBoy / 2, 0.026, 0);
  namluGrup.add(namluDis);

  // gaz bloğu
  const gazBlok = kutu(0.035, 0.034, 0.03, M.silahCelik, 0.372, 0.034, 0);
  namluGrup.add(gazBlok);
  const gazTupu = silindir(0.0045, 0.0045, 0.18, M.namlu, 8);
  gazTupu.rotation.z = Math.PI / 2;
  gazTupu.position.set(0.28, 0.048, 0);
  namluGrup.add(gazTupu);

  // namlu ucu
  const uc = new THREE.Group();
  if (susturucu) {
    const sus = silindir(0.021, 0.022, 0.16, M.silahKoyu, 18);
    sus.rotation.z = Math.PI / 2;
    sus.position.set(0.08, 0, 0);
    uc.add(sus);
    for (let i = 0; i < 7; i++) {
      const halka = new THREE.Mesh(new THREE.TorusGeometry(0.0215, 0.0022, 5, 16), M.silahCelik);
      halka.rotation.y = Math.PI / 2;
      halka.position.set(0.025 + i * 0.019, 0, 0);
      uc.add(halka);
    }
    uc.position.set(0.365 + namluBoy, 0.026, 0);
  } else {
    const alevGizleyici = silindir(0.0145, 0.0125, 0.058, M.silahKoyu, 14);
    alevGizleyici.rotation.z = Math.PI / 2;
    alevGizleyici.position.set(0.029, 0, 0);
    uc.add(alevGizleyici);
    // yarıklar
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const yarik = kutu(0.03, 0.004, 0.004, M.namlu, 0.034, Math.sin(a) * 0.012, Math.cos(a) * 0.012);
      uc.add(yarik);
    }
    uc.position.set(0.365 + namluBoy, 0.026, 0);
  }
  namluGrup.add(uc);
  kok.add(namluGrup);

  const namluNoktasi = new THREE.Object3D();
  namluNoktasi.position.set(0.365 + namluBoy + (susturucu ? 0.17 : 0.06), 0.026, 0);
  kok.add(namluNoktasi);

  const kovanNoktasi = new THREE.Object3D();
  kovanNoktasi.position.set(0.052, 0.05, 0.03);
  kok.add(kovanNoktasi);

  /* ---------- dipçik ---------- */
  const dipcik = new THREE.Group();
  // dipçik tüpü (gerçek M416 oranlarına yakın uzunlukta)
  const tup = silindir(0.016, 0.016, 0.26, M.silahCelik, 12);
  tup.rotation.z = Math.PI / 2;
  tup.position.set(-0.262, 0.02, 0);
  dipcik.add(tup);
  // ayarlı gövde
  const dipGovde = kutu(0.14, 0.072, 0.046, M.polimerHaki, -0.352, 0.016, 0);
  dipcik.add(dipGovde);
  // yanak dayama
  const yanak = kutu(0.13, 0.024, 0.052, M.polimer, -0.346, 0.056, 0);
  dipcik.add(yanak);
  // omuz plakası
  const plaka = kutu(0.018, 0.1, 0.052, M.silahKoyu, -0.424, 0.008, 0);
  dipcik.add(plaka);
  // kauçuk pedi
  const ped = kutu(0.014, 0.09, 0.048, new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.95 }), -0.436, 0.008, 0);
  dipcik.add(ped);
  // uzunluk ayar çentikleri
  for (let i = 0; i < 6; i++) {
    dipcik.add(kutu(0.007, 0.009, 0.022, M.silahKoyu, -0.2 - i * 0.03, -0.006, 0));
  }
  // kayış halkası
  const halka = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 5, 12), M.silahCelik);
  halka.rotation.x = Math.PI / 2;
  halka.position.set(-0.398, -0.028, 0.02);
  dipcik.add(halka);
  kok.add(dipcik);

  /* ---------- şarjör ---------- */
  const sarjor = new THREE.Group();
  const sarjorBoy = genisSarjor ? 0.165 : 0.115;
  // kavisli şarjör: birkaç dilim
  const dilim = 6;
  for (let i = 0; i < dilim; i++) {
    const t = i / (dilim - 1);
    const d = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, sarjorBoy / dilim + 0.003, 0.042),
      M.polimerHaki
    );
    d.position.set(0.016 + t * t * 0.028, -0.07 - i * (sarjorBoy / dilim), 0);
    d.rotation.z = -t * 0.34;
    sarjor.add(d);
  }
  // şarjör dibi
  const sarjorDip = kutu(0.04, 0.012, 0.046, M.silahKoyu, 0.016 + 0.028, -0.072 - sarjorBoy, 0);
  sarjorDip.rotation.z = -0.34;
  sarjor.add(sarjorDip);
  // gözetleme delikleri
  for (let i = 0; i < 3; i++) {
    sarjor.add(kutu(0.004, 0.012, 0.044, M.silahKoyu, 0.02 + i * 0.008, -0.095 - i * 0.03, 0));
  }
  kok.add(sarjor);

  /* ---------- nişan sistemi ---------- */
  const nisanGrup = new THREE.Group();
  const durbunLensleri = [];
  if (durbun4x || durbun2x) {
    const buyuk = durbun4x;
    const d = durbunYap({
      x: buyuk ? -0.012 : 0.008,
      y: 0.118,
      boy: buyuk ? 0.168 : 0.112,
      r: buyuk ? 0.0205 : 0.017,
      buyutme: buyuk ? 4 : 2,
      kaideYuksek: 0.02,
      artiGoster: true
    });
    nisanGrup.add(d.grup);
    durbunLensleri.push(...d.lensler);
  } else {
    /* Katlanır arka gez: gerçek M416'daki gibi delikli (diopter)
       tip. İçinden bakılabildiği için nişan alırken görüşü
       kapatmaz. */
    const gez = new THREE.Group();
    gez.add(kutu(0.016, 0.024, 0.03, M.silahKoyu, -0.1, 0.088, 0));     // kaide
    const apertur = new THREE.Mesh(new THREE.TorusGeometry(0.0092, 0.0024, 6, 18), M.silahKoyu);
    apertur.rotation.y = Math.PI / 2;
    apertur.position.set(-0.1, 0.112, 0);
    gez.add(apertur);
    // apertür kulakçıkları
    for (const zz of [0.0135, -0.0135]) {
      gez.add(kutu(0.006, 0.026, 0.005, M.silahKoyu, -0.1, 0.108, zz));
    }
    nisanGrup.add(gez);

    /* Arpacık: koruma kulakları arasında ince iğne. */
    const arpacik = new THREE.Group();
    arpacik.add(kutu(0.014, 0.03, 0.012, M.silahKoyu, 0.345, 0.09, 0));  // kaide
    for (const zz of [0.012, -0.012]) {
      arpacik.add(kutu(0.007, 0.034, 0.005, M.silahKoyu, 0.345, 0.104, zz));
    }
    const igne = silindir(0.0019, 0.0024, 0.026, M.silahCelik, 6);
    igne.position.set(0.345, 0.1, 0);
    arpacik.add(igne);
    nisanGrup.add(arpacik);
  }
  kok.add(nisanGrup);

  /* ---------- dikey kabza ---------- */
  if (kabza) {
    const dk = new THREE.Group();
    const dkGovde = silindir(0.016, 0.019, 0.08, M.polimer, 12);
    dkGovde.position.set(0.26, -0.044, 0);
    dkGovde.rotation.z = 0.1;
    dk.add(dkGovde);
    for (let i = 0; i < 4; i++) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0025, 5, 14), M.silahKoyu);
      h.rotation.x = Math.PI / 2;
      h.position.set(0.26, -0.026 - i * 0.016, 0);
      dk.add(h);
    }
    kok.add(dk);
  }

  /* ---------- bipod ayağı (ağır namlu) ---------- */
  if (agirNamlu) {
    for (const yon of [-1, 1]) {
      const ayak = silindir(0.004, 0.004, 0.07, M.silahCelik, 6);
      ayak.position.set(0.33, -0.03, yon * 0.02);
      ayak.rotation.z = 0.2;
      ayak.rotation.x = yon * 0.35;
      kok.add(ayak);
    }
  }

  kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });

  return {
    grup: kok,
    namluNoktasi,
    kovanNoktasi,
    hareketli: { tetik, surgu: tozKapak, sarjor, kurmaKolu, nisanGrup, durbunLensleri },
    elTutuslari: {
      // Sağ el: tabanca kabzasını saran kavrama. Avuç X çevresinde
      // 90° döner ki parmaklar dikey kabzanın etrafından dolansın.
      // Avuç kabzanın ARKA yüzüne oturur, parmaklar öne uzanıp
      // sola doğru kıvrılarak kabzayı sarar. Kabza ekseni dikey
      // olduğu için sarma düzlemi XZ: avuç X çevresinde 90° döner.
      sag: {
        konum: new THREE.Vector3(-0.062, -0.076, 0.013),
        aci: new THREE.Euler(0.04, -0.08, 0.26),
        avucAci: new THREE.Euler(Math.PI / 2, 0, 0.30),
        kavrama: 1.0, basKavrama: 0.75
      },
      /* Sol el: el kundağı X ekseninde yatay bir boru olduğu için
         sarma düzlemi YZ'dir — avuç Y çevresinde 90° döner.
         Avuç sol yanda, parmaklar karşıya uzanıp aşağı kıvrılır. */
      sol: {
        konum: new THREE.Vector3(0.246, 0.016, -0.040),
        aci: new THREE.Euler(0, 0.1, 0.42),
        avucAci: new THREE.Euler(0, -Math.PI / 2, -0.25),
        kavrama: 0.95, basKavrama: 0.55
      }
    },
    durbunVar: durbun2x || durbun4x,
    nisanYuksekligi: 0.112
  };
}

/* ============================================================
   GLOCK 19
   ============================================================ */
export function glock19Yap(takviyeler = [], { buyuk = false } = {}) {
  const M = malzemeler();
  const kok = new THREE.Group();
  kok.name = buyuk ? 'magnum' : 'glock19';
  const susturucu = takviyeler.includes('susturucu');
  const genisSarjor = takviyeler.includes('genisSarjor');

  /* Ölçüler gerçek Glock 19 oranlarına göre (m):
     toplam boy 0.187, sürgü 0.174, kabza düşümü 0.112,
     namlu ekseni y = 0.030. Kabza 22° geriye yatık:
     üst kısım namlu altında, dipçik ARKADA kalır. */
  const KABZA_ACI = -0.37;              // +Y'yi +X'e yatırır → üst ön, dip arka
  const bore = 0.030;
  /* Magnum, Glock gövdesinin büyütülmüş ve ağırlaştırılmış hâli:
     aynı iskelet, daha iri ölçek ve paslanmaz çelik görünümü. */
  if (buyuk) kok.scale.set(1.22, 1.18, 1.15);

  /* ---------- çerçeve (polimer alt gövde) ---------- */
  const cerceve = new THREE.Group();
  // toz kapağı (namlu altı, ince)
  cerceve.add(kutu(0.112, 0.019, 0.024, M.polimer, 0.052, bore - 0.026, 0));
  // alıcı arka gövde (tetik üstü)
  cerceve.add(kutu(0.072, 0.024, 0.026, M.polimer, -0.032, bore - 0.028, 0));
  // altındaki aksesuar rayı
  for (let i = 0; i < 3; i++) {
    cerceve.add(kutu(0.0075, 0.005, 0.018, M.silahKoyu, 0.048 + i * 0.015, bore - 0.038, 0));
  }
  // tetik korkuluğu (öne doğru açık halka)
  const korkuluk = new THREE.Mesh(
    new THREE.TorusGeometry(0.0235, 0.0045, 6, 18, Math.PI * 1.3),
    M.polimer
  );
  korkuluk.rotation.x = Math.PI / 2;
  korkuluk.rotation.z = -0.62;
  korkuluk.position.set(-0.004, -0.022, 0);
  cerceve.add(korkuluk);
  // korkuluk ön düzlüğü
  cerceve.add(kutu(0.02, 0.008, 0.022, M.polimer, 0.018, -0.035, 0));
  kok.add(cerceve);

  /* ---------- kabza ---------- */
  const kabza = new THREE.Group();
  kabza.position.set(-0.040, -0.004, 0);
  kabza.rotation.z = KABZA_ACI;
  // ana gövde (aşağı doğru hafif daralır)
  const kabzaGovde = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.112, 0.030), M.polimer);
  kabzaGovde.position.set(0, -0.062, 0);
  kabza.add(kabzaGovde);
  // arka kavis (beavertail'den dipçiğe)
  const arka = kapsul(0.0125, 0.096, M.polimer, 10);
  arka.position.set(-0.017, -0.058, 0);
  arka.scale.z = 1.1;
  kabza.add(arka);
  // ön parmak oyukları
  for (let i = 0; i < 3; i++) {
    const oyuk = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 8), M.silahKoyu);
    oyuk.rotation.x = Math.PI / 2;
    oyuk.position.set(0.019, -0.03 - i * 0.026, 0);
    kabza.add(oyuk);
  }
  // kaymazlık dokusu (yan yüzler)
  for (let i = 0; i < 5; i++) {
    for (const zz of [0.0155, -0.0155]) {
      kabza.add(kutu(0.03, 0.004, 0.003, M.silahKoyu, 0, -0.03 - i * 0.017, zz));
    }
  }
  // beavertail (el arkası koruması)
  const beaver = kutu(0.03, 0.012, 0.026, M.polimer, -0.012, 0.012, 0);
  kabza.add(beaver);
  // şarjör dipliği
  const dip = kutu(0.042, 0.011, 0.032, M.silahKoyu, 0.002, -0.122, 0);
  kabza.add(dip);
  // şarjör çıkarma mandalı
  kabza.add(kutu(0.012, 0.016, 0.006, M.silahCelik, 0.016, -0.004, 0.017));
  kok.add(kabza);

  /* ---------- tetik ---------- */
  const tetik = new THREE.Group();
  const tetikM = kutu(0.008, 0.024, 0.009, M.silahKoyu, 0, -0.011, 0);
  tetikM.rotation.z = 0.12;
  tetik.add(tetikM);
  tetik.add(kutu(0.0035, 0.019, 0.004, M.silahCelik, 0.003, -0.011, 0));
  tetik.position.set(-0.006, -0.018, 0);
  kok.add(tetik);

  /* ---------- sürgü ---------- */
  const surgu = new THREE.Group();
  // ana gövde
  surgu.add(kutu(0.174, 0.026, 0.026, M.silahCelik, 0.028, bore, 0));
  // üst düzlük (pah)
  surgu.add(kutu(0.174, 0.006, 0.018, M.silahKoyu, 0.028, bore + 0.014, 0));
  // arka tırtıklar
  for (let i = 0; i < 8; i++) {
    for (const zz of [0.0135, -0.0135]) {
      surgu.add(kutu(0.0045, 0.02, 0.003, M.silahKoyu, -0.034 - i * 0.0085, bore, zz));
    }
  }
  // ön tırtıklar
  for (let i = 0; i < 4; i++) {
    for (const zz of [0.0135, -0.0135]) {
      surgu.add(kutu(0.004, 0.018, 0.003, M.silahKoyu, 0.072 + i * 0.0085, bore, zz));
    }
  }
  // boşaltma penceresi
  surgu.add(kutu(0.032, 0.016, 0.004, M.silahKoyu, 0.04, bore + 0.004, 0.0135));
  // namlu ağzı
  const namluUcu = silindir(0.0085, 0.0085, 0.016, M.namlu, 14);
  namluUcu.rotation.z = Math.PI / 2;
  namluUcu.position.set(0.112, bore, 0);
  surgu.add(namluUcu);
  // gez (beyaz U) ve arpacık (yeşil nokta)
  const gez = kutu(0.011, 0.009, 0.024, M.silahKoyu, -0.049, bore + 0.018, 0);
  surgu.add(gez);
  const beyaz = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.4 });
  for (const zz of [0.0075, -0.0075]) {
    surgu.add(kutu(0.004, 0.007, 0.0035, beyaz, -0.049, bore + 0.0205, zz));
  }
  const arpacik = kutu(0.007, 0.011, 0.007, M.silahKoyu, 0.1, bore + 0.018, 0);
  surgu.add(arpacik);
  surgu.add(kutu(0.005, 0.005, 0.004, M.nisanKirmizi, 0.1, bore + 0.022, 0));
  // sürgü tutucu
  surgu.add(kutu(0.03, 0.006, 0.004, M.silahCelik, -0.02, bore - 0.015, 0.014));
  kok.add(surgu);

  /* ---------- susturucu ---------- */
  if (susturucu) {
    const sus = silindir(0.018, 0.019, 0.125, M.silahKoyu, 16);
    sus.rotation.z = Math.PI / 2;
    sus.position.set(0.182, bore, 0);
    kok.add(sus);
    for (let i = 0; i < 5; i++) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.002, 5, 14), M.silahCelik);
      h.rotation.y = Math.PI / 2;
      h.position.set(0.14 + i * 0.021, bore, 0);
      kok.add(h);
    }
  }

  const namluNoktasi = new THREE.Object3D();
  namluNoktasi.position.set(susturucu ? 0.25 : 0.122, bore, 0);
  kok.add(namluNoktasi);

  const kovanNoktasi = new THREE.Object3D();
  kovanNoktasi.position.set(0.04, bore + 0.006, 0.02);
  kok.add(kovanNoktasi);

  /* ---------- şarjör (reload animasyonu için ayrı) ---------- */
  const sarjor = new THREE.Group();
  sarjor.position.set(-0.040, -0.004, 0);
  sarjor.rotation.z = KABZA_ACI;
  const boy = genisSarjor ? 0.155 : 0.108;
  const sGovde = new THREE.Mesh(new THREE.BoxGeometry(0.028, boy, 0.026), M.silahKoyu);
  sGovde.position.set(0, -0.06 - (boy - 0.108) * 0.5, 0);
  sarjor.add(sGovde);
  const sDip = kutu(0.04, 0.009, 0.03, M.polimer, 0.002, -0.118 - (boy - 0.108), 0);
  sarjor.add(sDip);
  kok.add(sarjor);

  kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });

  return {
    grup: kok,
    namluNoktasi,
    kovanNoktasi,
    hareketli: { tetik, surgu, sarjor },
    elTutuslari: {
      /* Sağ el kabzayı sarar: kabza ekseni (0,-1,0)'ın KABZA_ACI
         kadar döndürülmüş hâli; avuç X çevresinde 90° döner. */
      sag: {
        konum: new THREE.Vector3(-0.0245, -0.048, 0.012),
        aci: new THREE.Euler(0.03, -0.05, KABZA_ACI + 0.06),
        avucAci: new THREE.Euler(Math.PI / 2, 0, 0.26),
        kavrama: 1.0, basKavrama: 0.78
      },
      /* Sol el destek: sağ elin parmaklarını alttan/dıştan sarar. */
      sol: {
        konum: new THREE.Vector3(-0.034, -0.076, -0.034),
        aci: new THREE.Euler(0.05, -0.04, KABZA_ACI + 0.1),
        avucAci: new THREE.Euler(Math.PI / 2, 0, 0.30),
        kavrama: 0.9, basKavrama: 0.55
      }
    },
    nisanYuksekligi: bore + 0.021
  };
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
  bicakSekli.moveTo(0, -0.012);
  bicakSekli.lineTo(0.20, -0.010);
  bicakSekli.lineTo(0.235, 0.0);
  bicakSekli.lineTo(0.205, 0.016);
  bicakSekli.lineTo(0.0, 0.019);
  bicakSekli.lineTo(0, -0.012);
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
  const kenar = kutu(0.2, 0.0018, 0.0052, new THREE.MeshStandardMaterial({
    color: 0xeef4f8, roughness: 0.12, metalness: 0.4
  }), 0.125, -0.0115, 0);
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

/* ============================================================
   GÖVDE SİLUETLERİ
   ------------------------------------------------------------
   Bütün tüfekler tek bir şablondan, yalnızca birkaç sayı
   değiştirilerek üretiliyordu; hepsi aynı kutuya benziyordu.
   Artık her silah ailesinin KENDİ yan profili var. Siluet
   buradan çıkıyor: AK'ın eğik dipçik kuyruğu, HK'nın yuvarlak
   alıcı tüpü, bullpup'ın uzun kabuğu, keskin nişancının kalın
   kütüğü hepsi ayrı çokgen.
   Koordinatlar: +x ileri, y=0 namlu ekseni, metre.
   ============================================================ */
const GOVDE_SILUET = {
  /* --- AR ailesi: düz üst, öne doğru alçalan ön, şarjör ağzı --- */
  ar: (B) => {
    const h = B / 2;
    return {
      ust: [[-h, 0.012], [-h, 0.062], [h * 0.62, 0.062], [h, 0.05], [h, 0.012]],
      alt: [[-h * 0.98, -0.042], [-h * 0.1, -0.042], [0.02, -0.052],
        [h * 0.55, -0.052], [h * 0.9, -0.03], [h * 0.9, 0.014], [-h * 0.98, 0.014]],
      ustD: 0.044, altD: 0.048, rayBas: -h + 0.006, rayBoy: B * 0.96
    };
  },
  /* --- AK: arkası eğik, toz kapağı kavisli, gaz blogu belirgin --- */
  ak: (B) => {
    const h = B / 2;
    return {
      ust: [[-h, -0.004], [-h * 0.86, 0.052], [h * 0.1, 0.058],
        [h * 0.62, 0.044], [h, 0.038], [h, -0.004]],
      alt: [[-h, -0.04], [h * 0.2, -0.04], [h * 0.42, -0.052],
        [h * 0.86, -0.052], [h, -0.026], [h, 0.012], [-h, 0.012]],
      ustD: 0.042, altD: 0.046, rayBas: null
    };
  },
  /* --- HK: silindirik alıcı, ayrı tetik mahfazası --- */
  hk: (B) => {
    const h = B / 2;
    return {
      ust: [[-h, 0.006], [-h, 0.046], [-h * 0.2, 0.052], [h * 0.5, 0.05],
        [h, 0.04], [h, 0.006]],
      alt: [[-h * 0.9, -0.046], [h * 0.05, -0.046], [h * 0.2, -0.05],
        [h * 0.72, -0.05], [h * 0.95, -0.022], [h * 0.95, 0.01], [-h * 0.9, 0.01]],
      ustD: 0.046, altD: 0.05, rayBas: -h + 0.01, rayBoy: B * 0.55, yuvarlakUst: true
    };
  },
  /* --- Bullpup: uzun tek kabuk, kabza önde --- */
  bullpup: (B) => {
    const h = B / 2;
    return {
      ust: [[-h, -0.03], [-h, 0.055], [-h * 0.1, 0.062], [h * 0.5, 0.056],
        [h, 0.042], [h, -0.012], [h * 0.3, -0.03]],
      alt: [[-h * 0.2, -0.05], [h * 0.4, -0.05], [h * 0.62, -0.04],
        [h * 0.62, 0.012], [-h * 0.2, 0.012]],
      ustD: 0.05, altD: 0.046, rayBas: -h * 0.5, rayBoy: B * 0.5
    };
  },
  /* --- Makineli: yüksek besleme kapağı, kalın gövde --- */
  lmg: (B) => {
    const h = B / 2;
    return {
      ust: [[-h, 0.004], [-h, 0.072], [-h * 0.1, 0.082], [h * 0.55, 0.074],
        [h, 0.05], [h, 0.004]],
      alt: [[-h, -0.05], [h * 0.1, -0.05], [h * 0.3, -0.058],
        [h * 0.8, -0.058], [h, -0.03], [h, 0.012], [-h, 0.012]],
      ustD: 0.056, altD: 0.054, rayBas: -h + 0.01, rayBoy: B * 0.5
    };
  },
  /* --- Keskin nişancı: kalın kütük, uzun kaide --- */
  keskin: (B) => {
    const h = B / 2;
    return {
      ust: [[-h, 0.004], [-h, 0.05], [-h * 0.5, 0.056], [h * 0.45, 0.054],
        [h, 0.034], [h, 0.004]],
      alt: [[-h, -0.05], [h * 0.3, -0.05], [h * 0.55, -0.062],
        [h * 0.88, -0.062], [h, -0.028], [h, 0.012], [-h, 0.012]],
      ustD: 0.05, altD: 0.054, rayBas: -h + 0.008, rayBoy: B * 0.92
    };
  },
  /* --- Hafif makinalı tabanca (Vektor): eğik üst, kompakt --- */
  smg: (B) => {
    const h = B / 2;
    return {
      ust: [[-h, 0.008], [-h, 0.05], [h * 0.3, 0.056], [h, 0.034], [h, 0.008]],
      alt: [[-h * 0.9, -0.044], [h * 0.1, -0.044], [h * 0.3, -0.05],
        [h * 0.9, -0.05], [h, -0.024], [h, 0.012], [-h * 0.9, 0.012]],
      ustD: 0.05, altD: 0.052, rayBas: -h + 0.006, rayBoy: B * 0.9
    };
  },
  /* --- Pompalı: ince alıcı, altta fişek tüpü --- */
  pompa: (B) => {
    const h = B / 2;
    return {
      ust: [[-h, 0.004], [-h, 0.048], [h * 0.4, 0.05], [h, 0.04], [h, 0.004]],
      alt: [[-h, -0.044], [h * 0.3, -0.044], [h * 0.6, -0.05],
        [h, -0.03], [h, 0.012], [-h, 0.012]],
      ustD: 0.046, altD: 0.048, rayBas: null
    };
  }
};

export function tufekVaryantiYap(ad, ayar, takviyeler = []) {
  const M = malzemeler();
  const kok = new THREE.Group();
  kok.name = ad;

  const {
    aliciBoy = 0.30,          // alıcı uzunluğu
    namluBoy = 0.26,          // alıcıdan sonraki namlu
    kundakBoy = 0.20,         // el kundağı
    dipcik = 'teleskopik',    // teleskopik | sabit | ahsap | katlanir
    govdeMal = 'celik',       // celik | ahsap | polimer
    sarjorTip = 'duz',        // duz | muz | tup | yok
    sarjorBoy = 0.115,
    optik = null,             // null | 'durbun' | 'nisangah'
    optikBuyutme = 4,
    bipod = false,
    pompa = false,
    kulp = false,             // taşıma kulpu
    renk = null,
    govdeTip = 'ar',          // ar | ak | hk | bullpup | lmg | keskin | smg | pompa
    kundakTip = null,         // ray | ahsap | boru | kafes | delikli | kabuk | pompa
    namluCap = 0.0105,        // namlu kök yarıçapı
    gazBoru = true,           // üstte gaz silindiri
    kurmaTaraf = 1            // kurma kolu +z / -z
  } = ayar;
  const siluet = (GOVDE_SILUET[govdeTip] ?? GOVDE_SILUET.ar)(aliciBoy);
  const kundakK = kundakTip ?? (govdeMal === 'ahsap' ? 'ahsap' : 'ray');

  const anaMal = govdeMal === 'ahsap'
    ? new THREE.MeshStandardMaterial({ color: renk ?? 0x6b4423, roughness: 0.8, metalness: 0.03 })
    : (govdeMal === 'polimer' ? M.polimerHaki : M.silahCelik);

  /* ---------- takviyeler ----------
     Her parça modelde de görünür: atölyede (Y) taktığın şey
     silahın üstünde anında belirir. */
  const t = new Set(takviyeler);
  const ekOptik = t.has('durbun8x') ? { tur: 'durbun', b: 8 }
    : t.has('durbun4x') ? { tur: 'durbun', b: 4 }
    : t.has('durbun2x') ? { tur: 'durbun', b: 2 }
    : t.has('holografik') ? { tur: 'holo', b: 1 }
    : t.has('kirmiziNokta') ? { tur: 'nokta', b: 1 }
    : null;
  const ekSusturucu = t.has('susturucu');
  const ekAlevGizleyen = t.has('alevGizleyen');
  const ekFren = t.has('frenNamlu');
  const ekAgirNamlu = t.has('agirNamlu');
  const ekKabza = t.has('dikeyKabza');
  const ekAciliKabza = t.has('acililKabza');
  const ekLazer = t.has('lazer');
  const ekFener = t.has('elFeneri');
  const ekBipod = t.has('bipod') || bipod;
  const ekDavul = t.has('davulSarjor');
  const ekGenisSarjor = t.has('genisSarjor');
  const ekHafifDipcik = t.has('hafifDipcik');
  const ekAgirDipcik = t.has('agirDipcik');
  const ekKatlanir = t.has('katlanirDipcik');

  const aliciX = 0;
  const kabzaX = govdeTip === 'bullpup'
    ? aliciX + aliciBoy * 0.1 : aliciX - aliciBoy * 0.2;

  /* ---------- alt alıcı (yan profilden) ---------- */
  const alt = new THREE.Group();
  alt.add(yanProfil(siluet.alt, siluet.altD, M.polimer, aliciX, 0, 0, 0.0035));
  const korkuluk = new THREE.Mesh(
    new THREE.TorusGeometry(0.027, 0.0055, 6, 16, Math.PI * 1.15), M.polimer);
  korkuluk.rotation.x = Math.PI / 2;
  korkuluk.rotation.z = -0.35;
  korkuluk.position.set(aliciX - aliciBoy * 0.12, -0.048, 0);
  alt.add(korkuluk);
  const tetik = new THREE.Group();
  const tetikM = pahliKutu(0.009, 0.026, 0.009, M.silahCelik, 0, -0.012, 0, 0.0018);
  tetikM.rotation.z = 0.16;
  tetik.add(tetikM);
  tetik.position.set(aliciX - aliciBoy * 0.13, -0.04, 0);
  alt.add(tetik);
  /* emniyet mandalı + şarjör mandalı */
  const emniyet = torna([[0, 0.004], [0.004, 0.009], [0.012, 0.009], [0.014, 0.006]],
    M.silahCelik, aliciX - aliciBoy * 0.22, -0.016, siluet.altD * 0.5, 10);
  emniyet.rotation.y = -Math.PI / 2;
  alt.add(emniyet);
  alt.add(pahliKutu(0.012, 0.014, 0.008, M.silahKoyu,
    aliciX + aliciBoy * 0.12, -0.03, siluet.altD * 0.52, 0.002));
  kok.add(alt);

  /* ---------- kabza ---------- */
  const kabzaGrup = new THREE.Group();
  // kabzaX yukarıda tanımlandı
  /* Kabza da yan profilden: avuç oyuğu ve topuk belli olsun. */
  const kabzaProfil = [
    [-0.026, 0.055], [0.026, 0.055], [0.030, 0.012], [0.020, -0.03],
    [0.014, -0.062], [-0.016, -0.066], [-0.030, -0.03], [-0.032, 0.014]
  ];
  const kabzaGovde = yanProfil(kabzaProfil, 0.042, M.kabzaPolimer, 0, -0.1, 0, 0.005);
  kabzaGovde.rotation.z = 0.33;
  kabzaGovde.position.x = kabzaX;
  kabzaGrup.add(kabzaGovde);
  const tutus = tutusCizgileri(M.silahKoyu, {
    adet: 5, boy: 0.058, aralik: 0.0115, kalinlik: 0.0028, derinlik: 0.0445,
    aci: 0.33, x: kabzaX - 0.022, y: -0.108, z: 0
  });
  kabzaGrup.add(tutus);
  kok.add(kabzaGrup);

  /* ---------- üst alıcı: her ailenin kendi profili ---------- */
  const ust = new THREE.Group();
  let tozKapak = null;        // sürgü animasyonu bunu oynatır
  let kurmaKolu = null;
  ust.add(yanProfil(siluet.ust, siluet.ustD, anaMal, aliciX, 0, 0, 0.004));
  /* HK ailesinde alıcı silindirik: profilin üstüne yarım tüp. */
  if (siluet.yuvarlakUst) {
    const tup = boruSekli(aliciBoy * 0.96, siluet.ustD * 0.5, siluet.ustD * 0.42,
      anaMal, aliciX - aliciBoy * 0.48, 0.028, 0, 16);
    ust.add(tup);
  }
  /* üst ray — yalnız rayı olan ailelerde */
  if (siluet.rayBas !== null && siluet.rayBas !== undefined) {
    const r = rayYap(siluet.rayBoy ?? aliciBoy * 0.9, M.silahKoyu, { genislik: 0.021 });
    const ustY = Math.max(...siluet.ust.map((n) => n[1]));
    r.position.set(aliciX + siluet.rayBas, ustY + 0.002, 0);
    ust.add(r);
  }
  /* AK toz kapağı: üstte kavisli kabuk */
  if (govdeTip === 'ak') {
    tozKapak = boruSekli(aliciBoy * 0.62, 0.028, 0.025, anaMal,
      aliciX - aliciBoy * 0.34, 0.034, 0, 14);
    ust.add(tozKapak);
    /* arpacık kaidesi ve gez kulakları */
    ust.add(pahliKutu(0.016, 0.02, 0.03, M.silahCelik, aliciX + aliciBoy * 0.4, 0.05, 0, 0.002));
  }
  /* kurma kolu — ailesine göre yanda ya da üstte */
  kurmaKolu = new THREE.Group();
  if (govdeTip === 'hk') {
    /* HK'nın meşhur sol öndeki kurma tüpü ve kolu */
    kurmaKolu.add(pahliKutu(0.03, 0.012, 0.012, M.silahCelik,
      aliciX + aliciBoy * 0.62, 0.052, -0.03 * kurmaTaraf, 0.003));
    ust.add(pahliKutu(0.1, 0.016, 0.014, M.silahCelik,
      aliciX + aliciBoy * 0.44, 0.052, -0.026 * kurmaTaraf, 0.003));
  } else if (govdeTip !== 'bullpup') {
    kurmaKolu.add(pahliKutu(0.03, 0.011, 0.014, M.silahCelik,
      aliciX + aliciBoy * 0.3, 0.046, 0.028 * kurmaTaraf, 0.003));
  }
  ust.add(kurmaKolu);
  if (!tozKapak) {
    tozKapak = pahliKutu(0.05, 0.026, 0.005, M.silahKoyu,
      aliciX + aliciBoy * 0.16, 0.038, siluet.ustD * 0.52, 0.0015);
    ust.add(tozKapak);
  }
  /* taşıma kulpu (M249 / AUG) */
  if (kulp) {
    const kBoy = aliciBoy * 0.42;
    const kX = aliciX + aliciBoy * 0.02;
    const ustY = Math.max(...siluet.ust.map((n) => n[1]));
    ust.add(pahliKutu(kBoy, 0.013, 0.022, M.polimer, kX, ustY + 0.044, 0, 0.004));
    for (const dx of [-kBoy / 2 + 0.008, kBoy / 2 - 0.008]) {
      ust.add(pahliKutu(0.012, 0.042, 0.02, M.polimer, kX + dx, ustY + 0.022, 0, 0.003));
    }
  }
  kok.add(ust);

  /* ---------- el kundağı: tipe göre ayrı ---------- */
  const kundakX = aliciBoy / 2 + kundakBoy / 2;
  const kundakBas = aliciBoy / 2;
  if (kundakK === 'ahsap') {
    /* AKM: alt kundak + üst ahşap astar, ikisi de konik */
    kok.add(yanProfil([
      [-kundakBoy / 2, -0.03], [kundakBoy * 0.1, -0.034], [kundakBoy / 2, -0.022],
      [kundakBoy / 2, 0.016], [-kundakBoy / 2, 0.022]
    ], 0.05, anaMal, kundakX, -0.004, 0, 0.005));
    kok.add(yanProfil([
      [-kundakBoy * 0.44, 0.03], [kundakBoy * 0.4, 0.028],
      [kundakBoy * 0.4, 0.05], [-kundakBoy * 0.44, 0.052]
    ], 0.042, anaMal, kundakX, 0, 0, 0.004));
  } else if (kundakK === 'delikli') {
    /* M249 / G3: delikli çelik namlu kılıfı */
    kok.add(boruSekli(kundakBoy, 0.031, 0.027, anaMal, kundakBas, 0.004, 0, 16));
    for (const zz of [1, -1]) {
      const d = delikSirasi(M.silahKoyu, {
        adet: Math.max(3, Math.floor(kundakBoy / 0.026)), baslangic: kundakBas + 0.022,
        aralik: 0.026, yariCap: 0.008, yuksek: 0.004, derinlik: 0.062
      });
      d.position.z = 0;
      if (zz > 0) kok.add(d);
    }
    kok.add(pahliKutu(kundakBoy * 0.9, 0.01, 0.024, M.silahKoyu,
      kundakX, 0.036, 0, 0.002));
  } else if (kundakK === 'kabuk') {
    /* Bullpup: kundak gövdenin devamı, tek parça polimer kabuk */
    kok.add(yanProfil([
      [-kundakBoy / 2, -0.03], [kundakBoy / 2, -0.024],
      [kundakBoy / 2, 0.03], [-kundakBoy / 2, 0.04]
    ], 0.046, M.polimerHaki, kundakX, 0.004, 0, 0.005));
  } else if (kundakK === 'pompa') {
    kok.add(boruSekli(kundakBoy * 0.72, 0.026, 0.021, M.polimer,
      kundakX - kundakBoy * 0.36, -0.03, 0, 14));
  } else if (kundakK === 'boru') {
    /* MP5 tarzı: ince, yuvarlak, altta kayış halkası */
    kok.add(boruSekli(kundakBoy, 0.026, 0.022, M.polimer, kundakBas, 0.004, 0, 16));
    kok.add(torna([[0, 0.027], [0.008, 0.03], [0.012, 0.027]], M.silahKoyu,
      kundakBas + kundakBoy * 0.8, 0.004, 0, 12));
  } else {
    /* Modern serbest yüzen ray kundak: sekizgen gövde + yan raylar */
    const kundakGeo = new THREE.CylinderGeometry(0.029, 0.027, kundakBoy, 8);
    const k = new THREE.Mesh(kundakGeo, M.polimer);
    k.rotation.z = Math.PI / 2;
    k.rotation.x = Math.PI / 8;
    k.position.set(kundakX, 0.005, 0);
    kok.add(k);
    for (const zz of [0.028, -0.028]) {
      const r = rayYap(kundakBoy * 0.86, M.silahKoyu, { genislik: 0.012, yukseklik: 0.007 });
      r.rotation.x = zz > 0 ? -Math.PI / 2 : Math.PI / 2;
      r.position.set(kundakBas + kundakBoy * 0.07, 0.005, zz);
      kok.add(r);
    }
    const ustR = rayYap(kundakBoy * 0.9, M.silahKoyu, { genislik: 0.02 });
    ustR.position.set(kundakBas + kundakBoy * 0.05, 0.032, 0);
    kok.add(ustR);
  }

  /* ---------- namlu ---------- */
  const namluX = aliciBoy / 2 + kundakBoy;
  const gercekNamluBoy = namluBoy * (ekAgirNamlu ? 1.3 : 1);
  /* Düz silindir yerine torna profilli namlu: kök bileziği,
     gaz bloğu kademesi ve konik ağız. */
  const kok_ = ekAgirNamlu ? namluCap * 1.3 : namluCap;
  const namluBoru = namluSekli(gercekNamluBoy, M.namlu, kok_, kok_ * 0.82,
    { bilezik: govdeTip === 'ak' ? [0.18, 0.72] : [0.26], dilim: 14 });
  namluBoru.position.set(namluX, 0.005, 0);
  kok.add(namluBoru);
  /* gaz bloğu / arpacık kaidesi */
  if (govdeTip === 'ak' || govdeTip === 'ar' || govdeTip === 'lmg') {
    const gb = pahliKutu(0.028, 0.034, 0.026, M.silahCelik,
      namluX + gercekNamluBoy * 0.3, 0.016, 0, 0.003);
    kok.add(gb);
  }
  if (govdeTip === 'ak') {
    /* AK'ın alâmetifarikası: namlunun ÜSTÜNDEKİ gaz borusu ve
       öne eğik arpacık kulesi. */
    kok.add(torna([[0, 0.0105], [kundakBoy * 0.62, 0.0105]], M.silahCelik,
      kundakBas + kundakBoy * 0.3, 0.034, 0, 12));
    const arpacik = pahliKutu(0.022, 0.046, 0.024, M.silahCelik,
      namluX + gercekNamluBoy * 0.84, 0.026, 0, 0.003);
    arpacik.rotation.z = -0.22;
    kok.add(arpacik);
    kok.add(torna([[0, 0.0032], [0.03, 0.0032]], M.silahKoyu,
      namluX + gercekNamluBoy * 0.84, 0.05, 0, 8));
  }

  /* ---------- namlu ucu takviyesi ---------- */
  const namluUcu = namluX + gercekNamluBoy;
  if (ekSusturucu) {
    const sus = silindir(0.024, 0.024, 0.19, M.silahKoyu, 12);
    sus.rotation.z = Math.PI / 2;
    sus.position.set(namluUcu + 0.095, 0.005, 0);
    kok.add(sus);
    for (let i = 0; i < 7; i++) {
      const halka = new THREE.Mesh(new THREE.TorusGeometry(0.0245, 0.0022, 5, 14), M.silahCelik);
      halka.rotation.y = Math.PI / 2;
      halka.position.set(namluUcu + 0.02 + i * 0.025, 0.005, 0);
      kok.add(halka);
    }
  } else if (ekFren) {
    const fren = silindir(0.021, 0.021, 0.07, M.silahCelik, 10);
    fren.rotation.z = Math.PI / 2;
    fren.position.set(namluUcu + 0.035, 0.005, 0);
    kok.add(fren);
    for (let i = 0; i < 3; i++) {
      for (const zz of [0.019, -0.019]) {
        kok.add(kutu(0.008, 0.026, 0.006, M.silahKoyu, namluUcu + 0.014 + i * 0.019, 0.005, zz));
      }
    }
  } else if (ekAlevGizleyen) {
    const ag = silindir(0.019, 0.016, 0.062, M.silahKoyu, 10);
    ag.rotation.z = Math.PI / 2;
    ag.position.set(namluUcu + 0.031, 0.005, 0);
    kok.add(ag);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      kok.add(kutu(0.05, 0.004, 0.004, M.silahCelik,
        namluUcu + 0.034, 0.005 + Math.sin(a) * 0.016, Math.cos(a) * 0.016));
    }
  } else {
    const agizlik = silindir(0.017, 0.015, 0.05, M.silahKoyu, 10);
    agizlik.rotation.z = Math.PI / 2;
    agizlik.position.set(namluUcu + 0.02, 0.005, 0);
    kok.add(agizlik);
    for (let i = 0; i < 3; i++) {
      kok.add(kutu(0.006, 0.02, 0.018, M.silahKoyu, namluUcu + 0.005 + i * 0.014, 0.017, 0));
    }
  }

  /* ---------- alt ray takviyeleri ---------- */
  if (ekKabza) {
    const kb = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.085, 8), M.polimerHaki);
    kb.position.set(kundakX + kundakBoy * 0.12, -0.062, 0);
    kok.add(kb);
    kok.add(kutu(0.04, 0.016, 0.03, M.silahKoyu, kundakX + kundakBoy * 0.12, -0.022, 0));
  } else if (ekAciliKabza) {
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.028), M.polimerHaki);
    kb.position.set(kundakX + kundakBoy * 0.1, -0.038, 0);
    kb.rotation.z = -0.55;
    kok.add(kb);
    kok.add(kutu(0.04, 0.014, 0.03, M.silahKoyu, kundakX + kundakBoy * 0.12, -0.022, 0));
  }
  if (ekLazer) {
    const kutuL = kutu(0.05, 0.022, 0.022, M.silahKoyu, kundakX - kundakBoy * 0.1, -0.012, 0.035);
    kok.add(kutuL);
    const goz = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 10),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a }));
    goz.rotation.y = Math.PI / 2;
    goz.position.set(kundakX - kundakBoy * 0.1 + 0.026, -0.012, 0.035);
    kok.add(goz);
  }
  if (ekFener) {
    const f = silindir(0.016, 0.016, 0.07, M.silahKoyu, 10);
    f.rotation.z = Math.PI / 2;
    f.position.set(kundakX + kundakBoy * 0.2, -0.004, -0.038);
    kok.add(f);
    const cam = new THREE.Mesh(new THREE.CircleGeometry(0.014, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
    cam.rotation.y = Math.PI / 2;
    cam.position.set(kundakX + kundakBoy * 0.2 + 0.036, -0.004, -0.038);
    kok.add(cam);
  }

  /* ---------- gaz borusu / pompa ---------- */
  if (pompa) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, kundakBoy * 0.7, 10), M.polimer);
    p.rotation.z = Math.PI / 2;
    p.position.set(kundakX, -0.03, 0);
    kok.add(p);
    for (let i = 0; i < 6; i++) {
      const o = new THREE.Mesh(new THREE.TorusGeometry(0.0235, 0.0025, 5, 12), M.silahKoyu);
      o.rotation.y = Math.PI / 2;
      o.position.set(kundakX - kundakBoy * 0.3 + i * (kundakBoy * 0.12), -0.03, 0);
      kok.add(o);
    }
  } else if (gazBoru && kundakK !== 'ray' && kundakK !== 'kabuk') {
    const gaz = torna([[0, 0.0088], [kundakBoy * 0.88, 0.0088]], M.silahCelik,
      kundakBas + kundakBoy * 0.06, 0.034, 0, 10);
    kok.add(gaz);
  }

  /* ---------- dipçik ---------- */
  const dipX = -aliciBoy / 2;
  const dipcikTip = ekKatlanir ? 'katlanir'
    : ekHafifDipcik ? 'teleskopik'
    : ekAgirDipcik ? 'sabit' : dipcik;
  if (ekAgirDipcik) {
    kok.add(kutu(0.05, 0.095, 0.056, M.polimer, dipX - 0.2, -0.01, 0));
  }
  if (dipcikTip === 'teleskopik') {
    /* Tampon tüpü + üstüne geçen kızak gövde + yanak dayaması */
    kok.add(torna([[0, 0.0145], [0.012, 0.016], [0.13, 0.0145]], M.silahCelik,
      dipX - 0.125, 0.012, 0, 12));
    kok.add(yanProfil([
      [-0.058, -0.03], [0.055, -0.016], [0.055, 0.03], [-0.058, 0.036]
    ], 0.05, M.polimerHaki, dipX - 0.095, 0.006, 0, 0.005));
    /* omuz pedi: kaucuk, hafif açılı */
    const ped = yanProfil([
      [-0.012, -0.055], [0.011, -0.05], [0.011, 0.05], [-0.012, 0.055]
    ], 0.05, M.durbunKaucuk ?? M.silahKoyu, dipX - 0.152, -0.004, 0, 0.004);
    ped.rotation.z = -0.07;
    kok.add(ped);
    kok.add(pahliKutu(0.1, 0.02, 0.038, M.polimer, dipX - 0.09, 0.042, 0, 0.005));
  } else if (dipcikTip === 'katlanir') {
    for (const zz of [0.019, -0.019]) {
      kok.add(torna([[0, 0.006], [0.15, 0.006]], M.silahCelik, dipX - 0.15, 0.012, zz, 8));
    }
    kok.add(pahliKutu(0.016, 0.014, 0.05, M.silahCelik, dipX - 0.016, 0.012, 0, 0.003));
    const ped = yanProfil([
      [-0.011, -0.045], [0.01, -0.04], [0.01, 0.04], [-0.011, 0.045]
    ], 0.05, M.durbunKaucuk ?? M.silahKoyu, dipX - 0.152, 0.006, 0, 0.004);
    kok.add(ped);
  } else if (dipcikTip === 'yok') {
    /* Bullpup: dipçik alıcının kendisi; sırt plakası + yanaklık */
    const ped = yanProfil([
      [-0.014, -0.05], [0.012, -0.046], [0.012, 0.05], [-0.014, 0.056]
    ], 0.048, M.durbunKaucuk ?? M.silahKoyu, dipX - 0.012, 0.004, 0, 0.004);
    kok.add(ped);
    kok.add(pahliKutu(0.11, 0.026, 0.042, M.polimerHaki, dipX + 0.05, 0.07, 0, 0.006));
  } else {
    /* Sabit / ahşap: boyun daralır, dipçik arkaya doğru alçalır */
    const ahsapMi = govdeMal === 'ahsap';
    const dipProfil = ahsapMi
      ? [[-0.09, -0.056], [0.088, -0.014], [0.088, 0.03], [-0.09, 0.026], [-0.09, 0.03]]
      : [[-0.09, -0.052], [0.088, -0.02], [0.088, 0.034], [-0.09, 0.034]];
    const govde = yanProfil(dipProfil, 0.048, anaMal, dipX - 0.088, -0.012, 0, 0.006);
    govde.rotation.z = ahsapMi ? -0.1 : -0.05;
    kok.add(govde);
    const ped = yanProfil([
      [-0.011, -0.056], [0.01, -0.05], [0.01, 0.05], [-0.011, 0.056]
    ], 0.048, M.durbunKaucuk ?? M.silahKoyu, dipX - 0.178, -0.02, 0, 0.004);
    ped.rotation.z = -0.05;
    kok.add(ped);
    kok.add(pahliKutu(0.09, 0.018, 0.038, ahsapMi ? anaMal : M.polimer,
      dipX - 0.075, 0.036, 0, 0.005));
  }

  /* ---------- şarjör ---------- */
  const sarjor = new THREE.Group();
  /* Şarjörün üst kenarı, alt alıcının içinde kalacak kadar
     yukarıda başlar: eskiden dört ayrı dilimden kuruluyor,
     aralarında boşluk oluyor ve silahtan KOPUK duruyordu.
     Artık tek parça, gerçek kavisiyle. */
  const sarjorUst = -0.034;
  const sarjorX = aliciX + (govdeTip === 'ak' ? 0.012 : 0.02);
  if (sarjorTip === 'muz') {
    /* Muz şarjör: öne doğru kavislenen tek gövde. */
    const L = sarjorBoy, on = [], arka = [];
    const bas = 0.027, uc = 0.023;
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      const y = sarjorUst - t * L;
      const kay = t * t * 0.078;            // kavis
      const g = bas + (uc - bas) * t;
      on.push([kay + g, y]);
      arka.push([kay - g, y]);
    }
    const muzMal = govdeTip === 'ak' ? M.bakalit : M.polimerHaki;
    sarjor.add(yanProfil([...on, ...arka.reverse()], 0.044, muzMal,
      sarjorX, 0, 0, 0.004));
    sarjor.add(pahliKutu(0.054, 0.011, 0.048, M.silahKoyu,
      sarjorX + 0.05, sarjorUst - L - 0.004, 0, 0.003));
    /* yan kaburga çizgileri */
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      const c = pahliKutu(0.046, 0.006, 0.047, M.silahKoyu,
        sarjorX + t * t * 0.078, sarjorUst - t * L, 0, 0.002);
      c.rotation.z = -0.12 - t * 0.3;
      sarjor.add(c);
    }
  } else if (sarjorTip === 'kutu') {
    /* Makineli tüfek: 100 fişeklik kutu şarjör ve fişek şeridi. */
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.085), M.polimerHaki);
    k.position.set(aliciX + 0.03, -0.102, 0);
    sarjor.add(k);
    sarjor.add(kutu(0.136, 0.012, 0.09, M.silahKoyu, aliciX + 0.03, -0.158, 0));
    for (let i = 0; i < 6; i++) {
      sarjor.add(kutu(0.012, 0.016, 0.008, M.pirinc ?? M.silahCelik,
        aliciX - 0.02 + i * 0.013, -0.046, 0.018));
    }
  } else if (sarjorTip === 'tup') {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, kundakBoy + 0.1, 10), M.silahCelik);
    t.rotation.z = Math.PI / 2;
    t.position.set(kundakX + 0.02, -0.03, 0);
    sarjor.add(t);
  } else if (ayar.bullpup) {
    /* Bullpup: şarjör kabzanın ARKASINDA (eskiden önünde
       çiziliyordu, silah bullpup gibi durmuyordu). */
    const bx = kabzaX - 0.085;
    sarjor.add(yanProfil([
      [-0.026, sarjorUst], [0.026, sarjorUst],
      [0.023, sarjorUst - sarjorBoy], [-0.023, sarjorUst - sarjorBoy]
    ], 0.044, M.polimerHaki, bx, 0, 0, 0.004));
    sarjor.add(pahliKutu(0.054, 0.011, 0.048, M.silahKoyu,
      bx, sarjorUst - sarjorBoy - 0.004, 0, 0.003));
  } else if (ekDavul) {
    /* davul şarjör */
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.05, 16), M.polimerHaki);
    d.rotation.x = Math.PI / 2;
    d.position.set(aliciX + 0.024, -0.13, 0);
    sarjor.add(d);
    sarjor.add(kutu(0.05, 0.07, 0.046, M.polimerHaki, aliciX + 0.02, -0.085, 0));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      sarjor.add(kutu(0.012, 0.012, 0.052, M.silahKoyu,
        aliciX + 0.024 + Math.cos(a) * 0.05, -0.13 + Math.sin(a) * 0.05, 0));
    }
  } else if (sarjorTip !== 'yok') {
    /* Düz şarjör: hafif öne eğik, aşağı doğru daralan tek gövde. */
    const uzun = sarjorBoy * (ekGenisSarjor ? 1.45 : 1);
    const g = yanProfil([
      [-0.027, sarjorUst], [0.027, sarjorUst],
      [0.030, sarjorUst - uzun], [-0.022, sarjorUst - uzun]
    ], 0.046, M.polimerHaki, sarjorX, 0, 0, 0.004);
    g.rotation.z = -0.07;
    sarjor.add(g);
    const taban = pahliKutu(0.058, 0.011, 0.05, M.silahKoyu,
      sarjorX + uzun * 0.07 + 0.004, sarjorUst - uzun - 0.004, 0, 0.003);
    taban.rotation.z = -0.07;
    sarjor.add(taban);
    const c = pahliKutu(0.05, 0.005, 0.048, M.silahKoyu,
      sarjorX + 0.006, sarjorUst - uzun * 0.55, 0, 0.002);
    c.rotation.z = -0.07;
    sarjor.add(c);
  }
  kok.add(sarjor);

  /* ---------- nişangâh / dürbün ---------- */
  let nisanGrup = new THREE.Group();
  let durbunVar = false;
  let nisanYuksekligi = 0.098;
  const durbunLensleri = [];
  const etkinOptik = ekOptik ? ekOptik.tur : (optik === 'durbun' ? 'durbun' : null);
  const etkinBuyutme = ekOptik ? ekOptik.b : optikBuyutme;

  if (etkinOptik === 'nokta' || etkinOptik === 'holo') {
    /* Refleks / holografik nişangâh: büyütmesiz, geniş pencere. */
    durbunVar = true;
    const yuk = 0.118;
    const x = aliciX + 0.01;
    const genis = etkinOptik === 'holo';
    /* HATA: gövde DOLU bir kutuydu. Nişan alınca kameranın tam
       önünde duran bu kutu ekranı siyah kaplıyordu — pencereden
       hiçbir şey görünmüyordu. Gerçek bir refleks nişangâhı gibi
       AÇIK bir çerçeve olarak kuruluyor: üst/alt/iki yan çıta,
       ortası boş. */
    const uzun = genis ? 0.085 : 0.055;   // ileri-geri derinlik
    const genW = genis ? 0.050 : 0.042;   // pencere genişliği
    const cerceve = 0.007;
    // üst ve alt çıta
    nisanGrup.add(kutu(uzun, cerceve, genW + cerceve * 2, M.silahKoyu, x, yuk + 0.026, 0));
    nisanGrup.add(kutu(uzun, cerceve, genW + cerceve * 2, M.silahKoyu, x, yuk - 0.026, 0));
    // iki yan çıta
    for (const zz of [1, -1]) {
      nisanGrup.add(kutu(uzun, 0.052, cerceve, M.silahKoyu,
        x, yuk, zz * (genW / 2 + cerceve / 2)));
    }
    // kaide
    nisanGrup.add(kutu(uzun, 0.022, genW + cerceve * 2, M.silahKoyu, x, yuk - 0.040, 0));
    // ayar tamburu
    const tambur = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8), M.silahCelik ?? M.silahKoyu);
    tambur.rotation.x = Math.PI / 2;
    tambur.position.set(x + uzun * 0.2, yuk + 0.016, genW / 2 + 0.010);
    nisanGrup.add(tambur);
    /* pencere camı */
    const camMal = new THREE.MeshStandardMaterial({
      color: 0x9fd8e8, roughness: 0.05, metalness: 0.1,
      transparent: true, opacity: 0.22, depthWrite: false,
      side: THREE.DoubleSide
    });
    camMal.userData.tekillestirme = false;
    const cam = new THREE.Mesh(
      new THREE.PlaneGeometry(genW, 0.046), camMal);
    cam.rotation.y = Math.PI / 2;
    cam.position.set(x - uzun * 0.5 + 0.004, yuk, 0);
    cam.userData.birlestirme = false;
    nisanGrup.add(cam);
    durbunLensleri.push(cam);
    /* kırmızı nokta / holo retikül */
    const nokMal = new THREE.MeshBasicMaterial({
      color: etkinOptik === 'holo' ? 0xff5533 : 0xff3322,
      transparent: true, opacity: 0.98, depthTest: false,
      side: THREE.DoubleSide, toneMapped: false
    });
    nokMal.userData.tekillestirme = false;
    const nok = new THREE.Mesh(new THREE.CircleGeometry(etkinOptik === 'holo' ? 0.0026 : 0.0022, 12), nokMal);
    nok.rotation.y = Math.PI / 2;
    nok.position.set(x - uzun * 0.5 + 0.003, yuk, 0);
    nok.renderOrder = 6;
    nok.userData.birlestirme = false;
    nisanGrup.add(nok);
    if (genis) {
      const halkaMal = nokMal.clone();
      halkaMal.userData.tekillestirme = false;
      const halka = new THREE.Mesh(new THREE.RingGeometry(0.0082, 0.0096, 24), halkaMal);
      halka.rotation.y = Math.PI / 2;
      halka.position.copy(nok.position);
      halka.renderOrder = 6;
      halka.userData.birlestirme = false;
      nisanGrup.add(halka);
    }
    nisanYuksekligi = yuk;
  } else if (etkinOptik === 'durbun') {
    durbunVar = true;
    const optikBuyutmeGercek = etkinBuyutme;
    const buyuk = optikBuyutmeGercek >= 6;
    const d = durbunYap({
      x: aliciX + 0.015,
      y: 0.126,
      boy: buyuk ? 0.215 : 0.175,
      r: buyuk ? 0.0225 : 0.019,
      buyutme: optikBuyutmeGercek,
      kaideYuksek: 0.024,
      artiGoster: true
    });
    nisanGrup.add(d.grup);
    if (d.lensler) durbunLensleri.push(...d.lensler);
    nisanYuksekligi = d.merkezY;
  } else {
    // demir nişangâh: arka diyopter + ön arpacık
    const yuk = 0.09;
    const halka = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0035, 6, 14), M.silahKoyu);
    halka.rotation.y = Math.PI / 2;
    halka.position.set(aliciX - aliciBoy * 0.38, yuk, 0);
    nisanGrup.add(halka);
    nisanGrup.add(kutu(0.012, 0.02, 0.026, M.silahKoyu, aliciX - aliciBoy * 0.38, yuk - 0.022, 0));
    const arpacik = kutu(0.008, 0.03, 0.007, M.silahKoyu, namluX + namluBoy * 0.7, yuk - 0.004, 0);
    nisanGrup.add(arpacik);
    for (const zz of [0.013, -0.013]) {
      nisanGrup.add(kutu(0.008, 0.032, 0.005, M.silahKoyu, namluX + namluBoy * 0.7, yuk - 0.004, zz));
    }
    nisanYuksekligi = yuk;
  }
  kok.add(nisanGrup);

  if (kulp) {
    kok.add(kutu(0.1, 0.012, 0.022, M.silahKoyu, aliciX + 0.02, 0.098, 0));
    for (const x of [aliciX - 0.025, aliciX + 0.065]) {
      kok.add(kutu(0.014, 0.034, 0.02, M.silahKoyu, x, 0.082, 0));
    }
  }

  if (ekBipod) {
    for (const yon of [-1, 1]) {
      const ayak = silindir(0.005, 0.005, 0.1, M.silahCelik, 6);
      ayak.position.set(kundakX + kundakBoy * 0.3, -0.055, yon * 0.02);
      ayak.rotation.z = 0.15;
      ayak.rotation.x = yon * 0.34;
      kok.add(ayak);
    }
  }

  const namluNoktasi = new THREE.Object3D();
  namluNoktasi.position.set(
    namluUcu + (ekSusturucu ? 0.20 : (ekFren ? 0.08 : 0.05)), 0.005, 0);
  kok.add(namluNoktasi);
  const kovanNoktasi = new THREE.Object3D();
  kovanNoktasi.position.set(aliciX + aliciBoy * 0.16, 0.038, 0.03);
  kok.add(kovanNoktasi);

  kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });

  return {
    grup: kok,
    namluNoktasi,
    kovanNoktasi,
    hareketli: { tetik, surgu: tozKapak, sarjor, kurmaKolu, nisanGrup, durbunLensleri },
    elTutuslari: {
      sag: {
        konum: new THREE.Vector3(aliciX - aliciBoy * 0.2, -0.088, 0.013),
        aci: new THREE.Euler(0.04, -0.08, 0.26),
        avucAci: new THREE.Euler(Math.PI / 2, 0, 0.30),
        kavrama: 1.0, basKavrama: 0.75
      },
      sol: {
        konum: new THREE.Vector3(kundakX, 0.012, -0.042),
        aci: new THREE.Euler(0, 0.1, 0.42),
        avucAci: new THREE.Euler(0, -Math.PI / 2, -0.25),
        kavrama: 0.95, basKavrama: 0.55
      }
    },
    durbunVar,
    nisanYuksekligi
  };
}

/* Varyant tanımları */
export const TUFEK_VARYANTLARI = {
  /* --- MPT-76: millî piyade tüfeği, AR benzeri ama daha uzun --- */
  mpt76: { govdeTip: 'ar', aliciBoy: 0.31, namluBoy: 0.26, kundakBoy: 0.22,
           dipcik: 'teleskopik', govdeMal: 'celik', kundakTip: 'ray',
           sarjorTip: 'duz', sarjorBoy: 0.135, namluCap: 0.0112, optik: null },

  /* --- SAR 109T: kompakt, polimer gövde --- */
  sar109t: { govdeTip: 'ar', aliciBoy: 0.26, namluBoy: 0.17, kundakBoy: 0.17,
             dipcik: 'teleskopik', govdeMal: 'polimer', kundakTip: 'ray',
             sarjorTip: 'duz', sarjorBoy: 0.115, namluCap: 0.0098, optik: null },

  /* --- AKM: ahşap kundak, eğik dipçik, muz şarjör, gaz borusu --- */
  akm: { govdeTip: 'ak', aliciBoy: 0.29, namluBoy: 0.26, kundakBoy: 0.19,
         dipcik: 'ahsap', govdeMal: 'ahsap', renk: 0x6b4423, kundakTip: 'ahsap',
         sarjorTip: 'muz', sarjorBoy: 0.16, namluCap: 0.0108,
         gazBoru: true, optik: null },

  /* --- M24: avcı tipi kütük, kalın namlu, bipod --- */
  m24: { govdeTip: 'keskin', aliciBoy: 0.30, namluBoy: 0.34, kundakBoy: 0.22,
         dipcik: 'sabit', govdeMal: 'celik', kundakTip: 'ahsap',
         sarjorTip: 'duz', sarjorBoy: 0.07, namluCap: 0.0135,
         gazBoru: false, optik: 'durbun', optikBuyutme: 8, bipod: true },

  /* --- Pompalı: alıcı ince, altta fişek tüpü, pompa kundağı --- */
  pompali: { govdeTip: 'pompa', aliciBoy: 0.24, namluBoy: 0.26, kundakBoy: 0.22,
             dipcik: 'sabit', govdeMal: 'celik', kundakTip: 'pompa',
             sarjorTip: 'tup', namluCap: 0.0145, gazBoru: false,
             optik: null, pompa: true },

  /* --- MP5: HK alıcı tüpü, pençe kundak, eğik şarjör --- */
  mp5: { govdeTip: 'hk', aliciBoy: 0.24, namluBoy: 0.12, kundakBoy: 0.15,
         dipcik: 'teleskopik', govdeMal: 'celik', kundakTip: 'boru',
         sarjorTip: 'muz', sarjorBoy: 0.16, namluCap: 0.0092,
         gazBoru: false, kurmaTaraf: -1, optik: null },

  /* --- Vektor: kompakt polimer, katlanır dipçik --- */
  vektor: { govdeTip: 'smg', aliciBoy: 0.22, namluBoy: 0.10, kundakBoy: 0.14,
            dipcik: 'katlanir', govdeMal: 'polimer', kundakTip: 'ray',
            sarjorTip: 'duz', sarjorBoy: 0.175, namluCap: 0.0088,
            gazBoru: false, optik: null },

  /* --- SCAR-H: AR gövde, katlanır dipçik, uzun ray --- */
  scarH: { govdeTip: 'ar', aliciBoy: 0.30, namluBoy: 0.24, kundakBoy: 0.21,
           dipcik: 'katlanir', govdeMal: 'polimer', kundakTip: 'ray',
           sarjorTip: 'duz', sarjorBoy: 0.14, namluCap: 0.0118, optik: null },

  /* --- G3: HK alıcı, geniş delikli kundak, sabit dipçik --- */
  g3a7: { govdeTip: 'hk', aliciBoy: 0.32, namluBoy: 0.28, kundakBoy: 0.20,
          dipcik: 'sabit', govdeMal: 'celik', kundakTip: 'delikli',
          sarjorTip: 'duz', sarjorBoy: 0.15, namluCap: 0.0118,
          gazBoru: false, kurmaTaraf: -1, optik: null },

  /* --- AUG: bullpup kabuk, taşıma kulpu, kabza önde --- */
  aug: { govdeTip: 'bullpup', aliciBoy: 0.34, namluBoy: 0.22, kundakBoy: 0.10,
         dipcik: 'yok', govdeMal: 'polimer', renk: 0x5a6246, kundakTip: 'kabuk',
         sarjorTip: 'duz', sarjorBoy: 0.13, namluCap: 0.0102,
         gazBoru: false, kulp: true, optik: 'durbun', optikBuyutme: 2,
         bullpup: true },

  /* --- M249: yüksek besleme kapağı, delikli kılıf, kutu şarjör --- */
  m249: { govdeTip: 'lmg', aliciBoy: 0.34, namluBoy: 0.30, kundakBoy: 0.20,
          dipcik: 'sabit', govdeMal: 'celik', kundakTip: 'delikli',
          sarjorTip: 'kutu', sarjorBoy: 0.14, namluCap: 0.0128,
          optik: null, bipod: true, kulp: true },

  /* --- Barrett: çok uzun gövde, hafifletme delikleri, ağır namlu --- */
  barrett: { govdeTip: 'keskin', aliciBoy: 0.46, namluBoy: 0.46, kundakBoy: 0.16,
             dipcik: 'sabit', govdeMal: 'celik', kundakTip: 'ray',
             sarjorTip: 'duz', sarjorBoy: 0.12, namluCap: 0.0168,
             gazBoru: false, optik: 'durbun', optikBuyutme: 10, bipod: true,
             hafifletme: true },

  /* --- KNT-76: nişancı tüfeği, uzun ray, orta kalın namlu --- */
  knt76: { govdeTip: 'keskin', aliciBoy: 0.32, namluBoy: 0.32, kundakBoy: 0.20,
           dipcik: 'sabit', govdeMal: 'celik', kundakTip: 'ray',
           sarjorTip: 'duz', sarjorBoy: 0.13, namluCap: 0.0125,
           optik: 'durbun', optikBuyutme: 6 }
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

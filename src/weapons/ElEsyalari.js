/* ============================================================
   ElEsyalari.js — ELDE TAŞINAN KÜÇÜK ŞEYLER
   Çay, Türk kahvesi, sigara, sargı.

   Eskiden bardak tek elin üstünde havada duruyor, sigara
   parmakların içinden yamuk çıkıyordu. Şimdi:
     · tabak sol avuçta, bardak sağ elin iki parmağı arasında;
       içerken yalnız bardak ağza kalkar, tabak yerinde kalır
     · sigara işaret ve orta parmağın arasında, filtre avuç
       (ağız) tarafında, köz dışarıda; elle birlikte hareket eder

   Eksen: +X ileri, +Y yukarı, +Z sağ. Ölçüler metredir.
   ============================================================ */

import * as THREE from 'three';
import { elYonu } from './El.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const M = (renk, puruz, metal = 0, ek = {}) => new THREE.MeshStandardMaterial({ color: renk, roughness: puruz, metalness: metal, ...ek });
/** Y eksenli torna: [yarıçap, yükseklik] noktaları. */
const torna = (p, mal, seg = 32) => new THREE.Mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg), mal);
const koy = (ag, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { ag.position.set(x, y, z); ag.rotation.set(rx, ry, rz); return ag; };

function tuvalDoku(g, y, ciz) {
  const t = document.createElement('canvas'); t.width = g; t.height = y;
  ciz(t.getContext('2d'), g, y);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4;
  return d;
}
const CIZIM = new Map();
const doku = (ad, g, y, ciz) => { if (!CIZIM.has(ad)) CIZIM.set(ad, tuvalDoku(g, y, ciz)); return CIZIM.get(ad); };

/* ---------------- ortak: buhar ---------------- */
function buharYap(y0, n = 3, guc = 0.2) {
  const d = doku('buhar', 64, 128, (c) => {
    for (let i = 0; i < 26; i++) {
      const t = i / 26, x = 32 + Math.sin(t * 7) * 9, r = 5 + t * 13;
      const g = c.createRadialGradient(x, 122 - t * 112, 0, x, 122 - t * 112, r);
      const a = 0.16 * Math.sin(Math.min(1, t * 1.15) * Math.PI);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 128);
    }
  });
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.030 + i * 0.006, 0.075),
      new THREE.MeshBasicMaterial({ map: d, transparent: true, opacity: guc * 4 - i * 0.1, depthWrite: false, toneMapped: false }));
    koy(m, 0, y0 + 0.036 + i * 0.006, 0, 0, -Math.PI / 2 + (i - 1) * 0.5, 0);
    m.renderOrder = 6;
    g.add(m);
  }
  return g;
}

const bosHareket = (ek) => ({ tetik: null, surgu: null, sarjor: null, kurmaKolu: null, nisanGrup: new THREE.Group(), durbunLensleri: [], ...ek });
const isaretNoktasi = (kok, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); kok.add(o); return o; };
const sonlandir = (kok) => kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.receiveShadow = false; n.frustumCulled = false; } });

/* Tabağı alttan taşıyan sol avuç: her iki içecekte aynı. */
const TABAK_ELI = {
  konum: V(-0.040, -0.030, -0.036),
  aci: elYonu([0.76, 0.04, 0.65], [0.04, -1, 0.02]),
  parmakBukumu: [[0.10, 0.30, 0.22, 0.05], [0.06, 0.30, 0.22], [0.10, 0.34, 0.24], [0.20, 0.42, 0.26, -0.04]],
  basparmakBukumu: [-0.34, 0.10, 0.10, 0.10]
};

/* ============================================================
   ÇAY — ince belli bardak, kırmızı-beyaz tabak, kaşık, şeker
   ============================================================ */
export function cayYap() {
  const kok = new THREE.Group(); kok.name = 'cay';
  const cam = new THREE.MeshPhysicalMaterial({ color: 0xcfe0e2, roughness: 0.05, transparent: true, opacity: 0.10, clearcoat: 0.6, clearcoatRoughness: 0.04, envMapIntensity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const camKalin = new THREE.MeshPhysicalMaterial({ color: 0xe6f2f4, roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 });
  const altin = M(0xd2a645, 0.24, 0.9), celik = M(0xc9ccd0, 0.18, 0.92);

  /* ---- kadeh: sağ elle birlikte kalkan parça ---- */
  const kadeh = new THREE.Group(); kok.add(kadeh);
  const dis = [[0.0175, 0.0055], [0.0212, 0.0075], [0.0232, 0.0130], [0.0236, 0.0190], [0.0222, 0.0275], [0.0196, 0.0365], [0.0180, 0.0440],
    [0.0179, 0.0500], [0.0190, 0.0575], [0.0212, 0.0660], [0.0236, 0.0745], [0.0252, 0.0815], [0.0258, 0.0880]];
  const bardak = torna(dis, cam, 40); bardak.renderOrder = 4; kadeh.add(bardak);
  /* kalın dip: ışığı toplayan boncuk */
  kadeh.add(torna([[0, 0], [0.0168, 0], [0.0186, 0.0022], [0.0172, 0.0055], [0, 0.0070]], camKalin, 32));
  /* dudak kalınlığı + yaldız */
  kadeh.add(koy(new THREE.Mesh(new THREE.TorusGeometry(0.0255, 0.00085, 8, 44), camKalin), 0, 0.0880, 0, Math.PI / 2));
  kadeh.add(koy(new THREE.Mesh(new THREE.TorusGeometry(0.0251, 0.00062, 6, 44), altin), 0, 0.0818, 0, Math.PI / 2));
  /* cama vuran ışık çizgisi */
  const isilti = new THREE.Mesh(new THREE.LatheGeometry(dis.map(([r, y]) => new THREE.Vector2(r + 0.0002, y)), 6, 3.95, 0.34),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }));
  isilti.renderOrder = 5; kadeh.add(isilti);

  /* çay: dipte koyu tavşan kanı, yüzeye doğru kehribar */
  const sivi = new THREE.Group(); sivi.position.y = 0.0072; kadeh.add(sivi);
  const ic = dis.slice(1, 12).map(([r, y]) => [r - 0.0012, y - 0.0072]).filter(([, y]) => y < 0.0690);
  const cg = new THREE.LatheGeometry([[0, 0.0002], ...ic, [ic[ic.length - 1][0], 0.0690]].map(([r, y]) => new THREE.Vector2(r, y)), 36);
  const yr = cg.attributes.position, cr = new Float32Array(yr.count * 3), a = new THREE.Color(0x5a0d02), b = new THREE.Color(0xb8420a), c = new THREE.Color();
  for (let i = 0; i < yr.count; i++) { c.lerpColors(a, b, Math.pow(yr.getY(i) / 0.069, 1.6)); cr.set([c.r, c.g, c.b], i * 3); }
  cg.setAttribute('color', new THREE.BufferAttribute(cr, 3));
  sivi.add(new THREE.Mesh(cg, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, envMapIntensity: 0.3, emissive: 0x5a1400, emissiveIntensity: 0.5 })));
  const yuzey = koy(new THREE.Mesh(new THREE.CircleGeometry(0.0216, 32), new THREE.MeshPhysicalMaterial({
    map: doku('cayYuz', 128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 6, 64, 64, 64);
      r.addColorStop(0, '#8d2606'); r.addColorStop(0.72, '#a63609'); r.addColorStop(0.92, '#d9771f'); r.addColorStop(1, '#f0ad55');
      g.fillStyle = r; g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(255,226,170,.5)';
      for (let i = 0; i < 15; i++) { const t = i * 0.42, q = 55 - (i % 3) * 3; g.beginPath(); g.arc(64 + Math.cos(t) * q, 64 + Math.sin(t) * q, 1 + (i % 3) * 0.7, 0, 7); g.fill(); }
    }), roughness: 0.05, clearcoat: 1 })), 0, 0.0690, 0, -Math.PI / 2);
  sivi.add(yuzey);
  const buhar = buharYap(0.086); kadeh.add(buhar);

  /* ---- tabak: klasik kırmızı beyaz çay tabağı ---- */
  const tabakMal = M(0xffffff, 0.22, 0, { side: THREE.DoubleSide, map: doku('cayTabak', 512, 512, (g) => {
    g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, 512, 512);
    g.translate(256, 256);
    for (let i = 0; i < 24; i++) {
      g.rotate(Math.PI / 12); g.fillStyle = i % 2 ? '#c3202a' : '#f6f3ec';
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 232, -Math.PI / 24, Math.PI / 24); g.fill();
    }
    g.fillStyle = '#f6f3ec'; g.beginPath(); g.arc(0, 0, 168, 0, 7); g.fill();
    g.strokeStyle = '#c9a24a'; g.lineWidth = 5;
    for (const r of [236, 166, 104]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    g.fillStyle = '#c3202a';
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.arc(136, 0, 6, 0, 7); g.fill(); }
  }) });
  const tabak = torna([[0, -0.0010], [0.0225, -0.0010], [0.0245, 0.0008], [0.0265, 0.0008], [0.0340, 0.0004], [0.0450, 0.0040], [0.0545, 0.0092], [0.0555, 0.0104],
    [0.0545, 0.0100], [0.0440, 0.0018], [0.0330, -0.0024], [0.0270, -0.0042], [0.0250, -0.0062], [0.0225, -0.0062], [0.0225, -0.0040], [0, -0.0036]], tabakMal, 48);
  { /* üstten izdüşüm */
    const p = tabak.geometry.attributes.position, u = tabak.geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / 0.118, 0.5 + p.getZ(i) / 0.118);
  }
  kok.add(tabak);

  /* ---- kaşık ve iki kesme şeker ---- */
  const kasik = new THREE.Group();
  const sapEgri = new THREE.CatmullRomCurve3([V(0.006, 0.0008, 0), V(0.020, 0.0052, 0), V(0.045, 0.0072, 0), V(0.074, 0.0078, 0)]);
  const sap = new THREE.Mesh(new THREE.TubeGeometry(sapEgri, 14, 0.0013, 6), celik); sap.scale.z = 1.5; kasik.add(sap);
  kasik.add(koy(new THREE.Mesh(new THREE.SphereGeometry(0.0022, 8, 6), celik), 0.075, 0.0078, 0));
  const kepce = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xc9ccd0, 0.18, 0.92, { side: THREE.DoubleSide }));
  kepce.scale.set(1.35, 0.36, 0.86); kepce.position.y = 0.0022; kasik.add(kepce);
  koy(kasik, 0.028, 0.0040, 0.030, 0, 1.02, 0); kok.add(kasik);
  const seker = M(0xfbfaf5, 0.75);
  kok.add(koy(new THREE.Mesh(new THREE.BoxGeometry(0.0125, 0.0085, 0.0095), seker), 0.036, 0.0072, -0.014, 0, 0.5, -0.14));
  kok.add(koy(new THREE.Mesh(new THREE.BoxGeometry(0.0125, 0.0085, 0.0095), seker), 0.0385, 0.0082, 0.0005, 0.1, -0.2, -0.18));

  sonlandir(kok);
  return {
    grup: kok, namluNoktasi: isaretNoktasi(kok, 0, 0.09, 0), kovanNoktasi: null,
    nisanYuksekligi: 0.05, durbunVar: false, icecek: true,
    hareketli: bosHareket({ sivi, siviYuzey: null, buhar, kasik, kadeh, agizY: 0.030 }),
    elTutuslari: {
      /* baş, işaret ve orta parmak bardağı dudağının altından tutar */
      sag: {
        baglan: 'kadeh', kiskac: V(0, 0.0735, 0), konum: V(0, 0, 0),
        aci: elYonu([0.36, -0.30, -0.88], [0.62, 0.78, 0.02]),
        parmakBukumu: [[0.62, 0.62, 0.42, 0.02], [0.66, 0.66, 0.44], [0.92, 0.92, 0.50], [1.02, 0.98, 0.52]],
        basparmakBukumu: [0.10, 0.12, 0.22, 0.24]
      },
      sol: TABAK_ELI
    }
  };
}

/* ============================================================
   TÜRK KAHVESİ — çini desenli fincan, köpük, lokum
   ============================================================ */
export function kahveYap() {
  const kok = new THREE.Group(); kok.name = 'kahve';
  const altin = M(0xd2a645, 0.22, 0.92), porselen = M(0xf7f4ec, 0.16, 0);
  const cini = doku('cini', 1024, 256, (g) => {
    g.fillStyle = '#f7f4ec'; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#16467e'; g.fillRect(0, 34, 1024, 7); g.fillRect(0, 214, 1024, 7);
    g.fillStyle = '#c9a24a'; g.fillRect(0, 46, 1024, 3); g.fillRect(0, 206, 1024, 3);
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(64 + i * 128, 128);
      /* yaprak kıvrımları */
      g.strokeStyle = '#1d7f8c'; g.lineWidth = 6;
      for (const y of [-1, 1]) { g.beginPath(); g.moveTo(0, 58); g.bezierCurveTo(y * 58, 46, y * 56, -6, y * 26, -14); g.stroke();
        g.fillStyle = '#1d7f8c'; g.beginPath(); g.ellipse(y * 40, 8, 7, 17, y * 0.7, 0, 7); g.fill(); }
      /* çiçek */
      g.fillStyle = '#b3261e';
      g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(-30, 24, -24, -20, -17, -46); g.quadraticCurveTo(-8, -26, 0, -52); g.quadraticCurveTo(8, -26, 17, -46); g.bezierCurveTo(24, -20, 30, 24, 0, 34); g.fill();
      g.fillStyle = '#f0c65a'; g.beginPath(); g.ellipse(0, 4, 4, 15, 0, 0, 7); g.fill();
      g.fillStyle = '#16467e'; g.beginPath(); g.arc(64, 0, 8, 0, 7); g.fill(); g.beginPath(); g.arc(64, 40, 4, 0, 7); g.fill(); g.beginPath(); g.arc(64, -40, 4, 0, 7); g.fill();
      g.restore();
    }
  });
  const kadeh = new THREE.Group(); kok.add(kadeh);
  /* dış yüz (desenli), iç yüz, ayak */
  const disP = [[0.0165, 0.0030], [0.0212, 0.0062], [0.0252, 0.0125], [0.0278, 0.0210], [0.0292, 0.0310], [0.0302, 0.0420], [0.0312, 0.0500]];
  const dis = torna(disP, M(0xffffff, 0.15, 0, { map: cini }), 44);
  { const p = dis.geometry.attributes.position, u = dis.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, p.getY(i) / 0.050); }
  kadeh.add(dis);
  kadeh.add(torna([[0.0312, 0.0500], [0.0303, 0.0504], [0.0292, 0.0420], [0.0266, 0.0200], [0.0190, 0.0070], [0, 0.0060]], M(0xf7f4ec, 0.16, 0, { side: THREE.DoubleSide }), 40));
  kadeh.add(torna([[0, 0.0012], [0.0150, 0.0012], [0.0158, 0], [0.0176, 0], [0.0180, 0.0024], [0.0165, 0.0032]], porselen, 32));
  kadeh.add(koy(new THREE.Mesh(new THREE.TorusGeometry(0.0309, 0.00075, 6, 44), altin), 0, 0.0502, 0, Math.PI / 2));
  /* kulp: kulağa benzer, sağa bakar */
  const ke = new THREE.CatmullRomCurve3([V(0, 0.0420, 0.0296), V(0, 0.0455, 0.0385), V(0, 0.0395, 0.0482), V(0, 0.0270, 0.0478), V(0, 0.0160, 0.0370), V(0, 0.0140, 0.0262)]);
  const kulp = new THREE.Mesh(new THREE.TubeGeometry(ke, 26, 0.0023, 8), porselen); kulp.scale.x = 1.35; kadeh.add(kulp);

  /* kahve + köpük */
  const sivi = new THREE.Group(); sivi.position.y = 0.0070; kadeh.add(sivi);
  sivi.add(torna([[0, 0.0002], [0.0180, 0.0010], [0.0256, 0.0130], [0.0282, 0.0320], [0.0287, 0.0365]], M(0x24130a, 0.3), 32));
  const kopuk = koy(new THREE.Mesh(new THREE.CircleGeometry(0.0288, 36), M(0xffffff, 0.62, 0, { map: doku('kopuk', 256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    r.addColorStop(0, '#8a5a30'); r.addColorStop(0.55, '#9a6a3b'); r.addColorStop(0.86, '#7b4a24'); r.addColorStop(1, '#4a2a14');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    let t = 7; const R = () => ((t = (t * 16807) % 2147483647) / 2147483647);
    g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? 'rgba(196,146,92,.5)' : 'rgba(82,44,18,.45)'; g.beginPath(); g.arc(128 + (R() - 0.5) * 60, 128 + (R() - 0.5) * 60, 24 + R() * 70, R() * 6, R() * 6 + 1.6); g.stroke(); }
    for (let i = 0; i < 230; i++) { const a = R() * 7, q = Math.sqrt(R()) * 122, u = 1 + R() * R() * 6; g.fillStyle = R() < 0.5 ? 'rgba(214,170,116,.6)' : 'rgba(70,38,16,.5)'; g.beginPath(); g.arc(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, u, 0, 7); g.fill(); }
  }) })), 0, 0.0365, 0, -Math.PI / 2);
  sivi.add(kopuk);
  const buhar = buharYap(0.050, 3, 0.17); kadeh.add(buhar);

  /* tabak */
  const tabakMal = M(0xffffff, 0.16, 0, { side: THREE.DoubleSide, map: doku('kahveTabak', 512, 512, (g) => {
    g.fillStyle = '#f7f4ec'; g.fillRect(0, 0, 512, 512); g.translate(256, 256);
    const h = (r, w, k) => { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    h(236, 9, '#c9a24a'); h(222, 5, '#16467e'); h(150, 5, '#16467e'); h(142, 3, '#c9a24a');
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6);
      g.fillStyle = '#b3261e'; g.beginPath(); g.moveTo(212, 0); g.quadraticCurveTo(190, -20, 164, 0); g.quadraticCurveTo(190, 20, 212, 0); g.fill();
      g.save(); g.rotate(Math.PI / 12); g.fillStyle = '#1d7f8c'; g.beginPath(); g.ellipse(186, 0, 18, 6, 0, 0, 7); g.fill(); g.restore(); }
  }) });
  const tabak = torna([[0, -0.0008], [0.0200, -0.0008], [0.0215, 0.0008], [0.0300, 0.0008], [0.0450, 0.0050], [0.0565, 0.0100], [0.0572, 0.0108],
    [0.0560, 0.0104], [0.0440, 0.0028], [0.0300, -0.0022], [0.0240, -0.0058], [0.0215, -0.0058], [0.0215, -0.0036], [0, -0.0034]], tabakMal, 48);
  { const p = tabak.geometry.attributes.position, u = tabak.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / 0.122, 0.5 + p.getZ(i) / 0.122); }
  kok.add(tabak);
  /* çifte kavrulmuş lokum: pudra şekerli, fıstıklı */
  const lm = M(0xf3dfe0, 0.92), fm = M(0x6f8d34, 0.8);
  for (const [x, z, a] of [[0.030, -0.026, 0.4], [0.0395, -0.0120, -0.3]]) {
    const l = koy(new THREE.Mesh(new THREE.BoxGeometry(0.0145, 0.0120, 0.0145, 2, 2, 2), lm), x, 0.0090, z, 0, a, -0.10);
    const p = l.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - 0.10 * (Math.abs(p.getX(i) / 0.00725) + Math.abs(p.getY(i) / 0.006) + Math.abs(p.getZ(i) / 0.00725) - 1) * 0.5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    l.geometry.computeVertexNormals(); kok.add(l);
    for (let i = 0; i < 3; i++) kok.add(koy(new THREE.Mesh(new THREE.SphereGeometry(0.0013, 6, 5), fm), x - 0.004 + i * 0.0038, 0.0152, z + (i % 2 ? 0.003 : -0.003)));
  }

  sonlandir(kok);
  return {
    grup: kok, namluNoktasi: isaretNoktasi(kok, 0, 0.055, 0), kovanNoktasi: null,
    nisanYuksekligi: 0.04, durbunVar: false, icecek: true,
    hareketli: bosHareket({ sivi, siviYuzey: null, buhar, kasik: null, kadeh, agizY: 0.108 }),
    elTutuslari: {
      /* kulp baş ve işaret parmağı arasında, orta parmak alttan destek */
      sag: {
        baglan: 'kadeh', kiskac: V(0, 0.0330, 0.0490), kiskacTek: true, konum: V(0, 0, 0),
        aci: elYonu([0.52, -0.14, -0.84], [0.74, 0.62, 0.28]),
        parmakBukumu: [[0.72, 1.05, 0.62, 0.02], [0.86, 1.20, 0.66], [1.02, 1.24, 0.62], [1.08, 1.22, 0.60]],
        basparmakBukumu: [0.20, 0.05, 0.42, 0.34]
      },
      sol: TABAK_ELI
    }
  };
}

/* ============================================================
   SIHHİYE PAKETİ — sol elde kılıf, sağ elde sargı rulosu
   ============================================================ */
export function sargiYap() {
  const kok = new THREE.Group(); kok.name = 'sargi';
  const kilif = new THREE.Group(), rulo = new THREE.Group();
  const kumas = M(0x565c42, 0.94), koyu = M(0x2c2f24, 0.85), bez = M(0xece6d8, 0.96), golge = M(0xcfc7b4, 0.96);
  /* şişkin kanvas kese */
  const g = new THREE.BoxGeometry(0.034, 0.084, 0.108, 4, 8, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 0.042, z = p.getZ(i) / 0.054, s = (1 - y * y) * (1 - z * z);
    p.setX(i, p.getX(i) * (0.62 + 0.55 * s) + Math.sin(y * 9 + z * 5) * 0.0007);
    p.setY(i, p.getY(i) * (1 - 0.06 * z * z)); p.setZ(i, p.getZ(i) * (1 - 0.06 * y * y));
  }
  g.computeVertexNormals(); kilif.add(new THREE.Mesh(g, kumas));
  kilif.add(koy(new THREE.Mesh(new THREE.BoxGeometry(0.0390, 0.0030, 0.0960), koyu), 0, 0.018, 0));
  kilif.add(koy(new THREE.Mesh(new THREE.BoxGeometry(0.0430, 0.0560, 0.0120), koyu), 0, 0.006, 0));
  kilif.add(koy(new THREE.Mesh(new THREE.BoxGeometry(0.0060, 0.0150, 0.0190), M(0x15160f, 0.5)), -0.0215, -0.004, 0));
  const etiket = doku('sihhiye', 128, 128, (c) => { c.fillStyle = '#f2efe6'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = '#c0261f'; c.fillRect(50, 20, 28, 88); c.fillRect(20, 50, 88, 28); });
  kilif.add(koy(new THREE.Mesh(new THREE.CircleGeometry(0.0150, 28), M(0xffffff, 0.8, 0, { map: etiket })), -0.0196, 0.0010, 0.0290, 0, -Math.PI / 2));
  koy(kilif, 0.012, 0.004, -0.030, 0, 0.12, 0.12); kok.add(kilif);

  /* rulo: sarmal kesitli, ucu açılmış bez */
  rulo.add(torna([[0.0055, -0.030], [0.0225, -0.030], [0.0235, -0.028], [0.0235, 0.028], [0.0225, 0.030], [0.0055, 0.030], [0.0055, -0.030]], bez, 28));
  for (let i = 0; i < 5; i++) for (const y of [-0.0302, 0.0302]) rulo.add(koy(new THREE.Mesh(new THREE.TorusGeometry(0.0080 + i * 0.0032, 0.0005, 4, 24), golge), 0, y, 0, Math.PI / 2));
  const sg = new THREE.PlaneGeometry(0.16, 0.058, 18, 1), sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) { const t = (sp.getX(i) + 0.08) / 0.16; sp.setXYZ(i, t * 0.14, sp.getY(i), -0.0235 - Math.sin(t * 3.0) * 0.022 + t * 0.03); }
  sg.computeVertexNormals(); rulo.add(koy(new THREE.Mesh(sg, M(0xece6d8, 0.96, 0, { side: THREE.DoubleSide })), 0, 0, 0, 0, 0.5));
  rulo.visible = false; koy(rulo, 0.03, 0.02, 0.02); 
  const tasiyici = new THREE.Group(); tasiyici.add(rulo); kok.add(tasiyici);

  sonlandir(kok);
  return {
    grup: kok, namluNoktasi: isaretNoktasi(kok, 0.05, 0, 0), kovanNoktasi: null,
    nisanYuksekligi: 0.02, durbunVar: false, sargi: true,
    hareketli: bosHareket({ kilif, rulo }),
    elTutuslari: {
      sag: {
        konum: V(0.030, 0.030, 0.086), aci: elYonu([0.10, -0.16, -0.98], [0.62, 0.76, 0.05]),
        parmakBukumu: [[0.72, 0.80, 0.40], [0.74, 0.82, 0.40], [0.78, 0.84, 0.42], [0.84, 0.84, 0.42]], basparmakBukumu: [0.22, 0, 0.30, 0.24]
      },
      sol: {
        konum: V(0.046, -0.030, -0.052), aci: elYonu([0.08, 0.74, 0.66], [1, -0.06, -0.10]),
        parmakBukumu: [[0.62, 0.72, 0.36], [0.64, 0.74, 0.36], [0.68, 0.74, 0.36], [0.74, 0.74, 0.36]], basparmakBukumu: [0.10, 0, 0.30, 0.24]
      }
    }
  };
}

/* ============================================================
   ZARLEMENT — sigara paketi ve tek dal
   ============================================================ */
const TEL_N = 24, TEL_BOY = 0.21;
/* Durgun havada duman önce düz bir tel gibi çıkar, bir karış
   yukarıda kıvrılıp dağılır. İki şerit, 24'er düğüm; her karede
   yeniden yazılır. El oynayınca üst kısmı geride kalır. */
function dumanTeli() {
  const g = new THREE.Group(), doku_ = doku('duman-teli', 32, 4, (c) => { const q = c.createLinearGradient(0, 0, 32, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 32, 4); });
  const mal = new THREE.MeshBasicMaterial({ map: doku_, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  for (let s = 0; s < 2; s++) {
    const G = new THREE.BufferGeometry(), uv = new Float32Array(TEL_N * 4), I = []; for (let i = 0; i < TEL_N; i++) { uv.set([0, i / TEL_N, 1, i / TEL_N], i * 4); if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TEL_N * 6), 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TEL_N * 8), 4)); G.setIndex(I); const m = new THREE.Mesh(G, mal); m.renderOrder = 6; g.add(m);
  }
  g.matrixAutoUpdate = false; const U = new THREE.Vector3(), W = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(); let gec = null, t = 0;
  /** kor: közün yeri (kamera uzayı); ust: kamera uzayında gökyüzü yönü; isik 0-1 */
  g.guncelle = (dt, kor, ust, isik, guc = 1) => {
    t += dt; (gec ??= kor.clone()).lerp(kor, 1 - Math.exp(-3.2 * dt)); if (gec.distanceTo(kor) > 0.25) gec.copy(kor); g.matrix.copy(g.parent.matrixWorld).invert(); g.matrixWorldNeedsUpdate = true;
    g.children.forEach((m, s) => {
      const p = m.geometry.attributes.position, c = m.geometry.attributes.color, f = s * 2.3; for (let i = 0; i < TEL_N; i++) {
        const u = i / (TEL_N - 1), h = u * u * 0.35 * TEL_BOY + u * TEL_BOY * 0.65, k = u * u * (3 - 2 * u), nk = (q) => { const a = q * TEL_BOY; return [Math.sin(a * 34 - t * 1.7 + f) * 0.021 * q * q + Math.sin(a * 71 - t * 2.9 + f * 2) * 0.009 * q * q * q, Math.cos(a * 29 - t * 1.4 + f) * 0.010 * q * q]; }, [dx, dz] = nk(u);
        W.copy(kor).addScaledVector(ust, h); W.x += dx + (gec.x - kor.x) * k * 1.6 + s * 0.0006; W.z += dz + (gec.z - kor.z) * k; W.y += (gec.y - kor.y) * k * 0.8; if (i === 0) Z.copy(ust); else { Z.subVectors(W, Y); if (Z.lengthSq() < 1e-10) Z.copy(ust); } Y.copy(W); U.crossVectors(Z, W).normalize().multiplyScalar(0.0011 + u * 0.0085 + (s ? u * 0.006 : 0));
        p.setXYZ(i * 2, W.x - U.x, W.y - U.y, W.z - U.z); p.setXYZ(i * 2 + 1, W.x + U.x, W.y + U.y, W.z + U.z); const a = Math.min(1, u * 9) * (1 - u) ** 1.35 * (s ? 0.26 : 0.5) * guc, r = 0.34 + isik * 0.56; c.setXYZW(i * 2, r, r, r * 1.03, a); c.setXYZW(i * 2 + 1, r, r, r * 1.03, a);
      } p.needsUpdate = c.needsUpdate = true;
    });
  };
  g.visible = false; return g;
}
export function sigaraYap() {
  const kok = new THREE.Group(); kok.name = 'sigara';
  const kagit = M(0xf3efe5, 0.92), filtre = M(0xffffff, 0.92, 0, { map: doku('filtre', 64, 32, (c) => {
    c.fillStyle = '#c98f4e'; c.fillRect(0, 0, 64, 32); for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? 'rgba(240,205,150,.6)' : 'rgba(140,88,40,.45)'; c.fillRect((i * 37) % 64, (i * 23) % 32, 2, 1); }
  }) });

  /* ---- paket: ön yüz -X'e (oyuncuya) bakar ---- */
  const paket = new THREE.Group(); kok.add(paket);
  const yuz = (ust) => doku('paket' + ust, 256, 384, (c) => {
    const gr = c.createLinearGradient(0, 0, 256, 384); gr.addColorStop(0, '#8d1f1c'); gr.addColorStop(1, '#5c1012');
    c.fillStyle = gr; c.fillRect(0, 0, 256, 384);
    c.fillStyle = '#f1ead8'; c.beginPath(); c.moveTo(0, 0); c.lineTo(256, 0); c.lineTo(256, 92); c.lineTo(128, 168); c.lineTo(0, 92); c.closePath(); c.fill();
    c.strokeStyle = '#caa24a'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 104); c.lineTo(128, 180); c.lineTo(256, 104); c.stroke();
    c.fillStyle = '#caa24a'; c.beginPath(); c.arc(128, 84, 24, 0, 7); c.fill(); c.fillStyle = '#5c1012'; c.font = 'bold 34px Georgia'; c.textAlign = 'center'; c.fillText('Z', 128, 96);
    c.fillStyle = '#f1ead8'; c.font = 'bold 36px Georgia'; c.fillText('ZARLEMENT', 128, 232);
    c.font = '16px Arial'; c.fillText('20 FİLTRELİ SİGARA', 128, 258);
    c.fillStyle = '#111'; c.fillRect(0, 280, 256, 104); c.fillStyle = '#fff'; c.fillRect(6, 286, 244, 92); c.fillStyle = '#111'; c.font = 'bold 25px Arial'; c.fillText('SİGARA', 128, 320); c.fillText('ÖLDÜRÜR', 128, 352);
  });
  const yanM = M(0x741719, 0.55), on = M(0xffffff, 0.5, 0, { map: yuz('a') }), folyo = M(0xd8d2c2, 0.35, 0.6);
  /* kutu: +x arka, -x ön */
  paket.add(new THREE.Mesh(new THREE.BoxGeometry(0.0225, 0.070, 0.055), [on, on, folyo, yanM, yanM, yanM]));
  const kapak = new THREE.Group(); kapak.position.set(0.0112, 0.035, 0);
  kapak.add(koy(new THREE.Mesh(new THREE.BoxGeometry(0.0227, 0.0200, 0.0552), M(0xf1ead8, 0.55)), -0.0112, 0.0100, 0));
  kapak.rotation.z = -1.75; paket.add(kapak);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) {
    if (i === 3 && k === 0) continue;                         // çekilen dalın boşluğu
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.0039, 0.0039, 0.016, 10), filtre);
    paket.add(koy(d, -0.0050 + k * 0.0092, 0.0400 + (i === 2 && k === 0 ? 0.0055 : 0), -0.0213 + i * 0.0085));
  }
  koy(paket, 0, 0, 0, 0.10, 0.10, 0.06);

  /* ---- dal: +Y köz, -Y filtre; işaret parmağının kemiğine bağlanır ---- */
  const dal = new THREE.Group();
  const r = 0.0040;
  const govde = koy(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.050, 14), kagit), 0, 0.017, 0); dal.add(govde);
  dal.add(koy(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.024, 14), filtre), 0, -0.020, 0));
  dal.add(koy(new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.00028, 4, 16), M(0xcaa24a, 0.4, 0.8)), 0, -0.0072, 0, Math.PI / 2));
  const kor = koy(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 1.0, 0.0034, 14), new THREE.MeshBasicMaterial({ color: 0xff5a1e, toneMapped: false })), 0, 0.0437, 0); dal.add(kor);
  /* kül: düzensiz, hafif sarkık */
  const kg = new THREE.CylinderGeometry(r * 0.80, r * 0.97, 0.0110, 10, 4), kp = kg.attributes.position;
  for (let i = 0; i < kp.count; i++) { const y = kp.getY(i), k = 1 + Math.sin(i * 12.9) * 0.10; kp.setXYZ(i, kp.getX(i) * k + (y + 0.0055) * 0.10, y, kp.getZ(i) * k); }
  kg.computeVertexNormals();
  const kul = koy(new THREE.Mesh(kg, M(0x8f8b86, 1)), 0, 0.0508, 0); dal.add(kul);
  /* köz dumanı: ince, kıvrılarak yükselen iki tel (bkz. DUMAN_TELI) */
  const duman = dumanTeli(); kok.add(duman);
  dal.visible = false; kok.add(dal);

  sonlandir(kok);
  return {
    grup: kok, namluNoktasi: isaretNoktasi(kok, 0.05, 0, 0), kovanNoktasi: isaretNoktasi(kok, 0, 0, 0),
    hareketli: { paket, dal, kor, kul, govde, duman }, dalEleBaglanir: true, sigara: true,
    elTutuslari: {
      /* Sigara işaretle orta parmağın arasında: parmaklar hafif
         kıvrık, yüzük ve serçe toplanmış, köz dışarı bakar. */
      sag: {
        konum: V(-0.012, -0.022, 0.034),
        aci: elYonu([0.16, 0.42, -0.88], [0.80, 0.50, 0.34]),
        parmakBukumu: [[0.20, 0.42, 0.26, 0.050], [0.34, 0.46, 0.30, -0.050], [0.66, 0.78, 0.46, -0.03], [0.84, 0.80, 0.46, -0.08]],
        basparmakBukumu: [0.10, 0.10, 0.26, 0.22]
      },
      /* Paket avucun içinde: dört parmak arkadan dolanıp sol kenara
         oturur, başparmak ön yüzün sağından bastırır. Açılar elle
         değil, el ağının köşeleri pakete girmeyecek biçimde arandı. */
      paket: {
        konum: V(0.032, -0.021, 0.035),
        aci: new THREE.Euler(1.989, 0.306, -1.563),
        parmakBukumu: [[0.192, 0.861, 1.174, -0.120], [0.274, 1.197, 1.213, -0.099], [0.286, 1.348, 0.433, 0.048], [0.502, 0.608, 0.737, 0.116]],
        basparmakBukumu: [0.291, -0.331, 0.855, 0.166]
      }
    },
    nisanYuksekligi: 0.05
  };
}

/* ============================================================
   ElEsyalari.js — ELDE TAŞINAN KÜÇÜK ŞEYLER
   Sigara, sargı (çay ve kahve: Icecek.js).

   Eskiden bardak tek elin üstünde havada duruyor, sigara
   parmakların içinden yamuk çıkıyordu. Şimdi:
     · sigara işaret ve orta parmağın arasında, filtre avuç
       (ağız) tarafında, köz dışarıda; elle birlikte hareket eder

   Eksen: +X ileri, +Y yukarı, +Z sağ. Ölçüler metredir.
   ============================================================ */

import * as THREE from 'three';
import { elYonu } from './El.js';
import { mantar } from './Paket.js';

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

const bosHareket = (ek) => ({ tetik: null, surgu: null, sarjor: null, kurmaKolu: null, nisanGrup: new THREE.Group(), durbunLensleri: [], ...ek });
const isaretNoktasi = (kok, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); kok.add(o); return o; };
const sonlandir = (kok) => kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.receiveShadow = false; n.frustumCulled = false; } });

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
  /* kâğıt: ince boyuna damar, eşit aralıklı yanma halkaları */
  const kagit = M(0xffffff, 0.86, 0, { map: doku('sigara-kagit', 128, 256, (c) => { c.fillStyle = '#f4f1e8'; c.fillRect(0, 0, 128, 256); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${i % 2 ? '205,196,176' : '255,255,255'},${Math.random() * 0.22})`; c.fillRect(Math.random() * 128, Math.random() * 256, 1, 20 + Math.random() * 90); } for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(196,186,164,.20)'; c.fillRect(0, i * 8.6, 128, 1.4); } }) }), filtre = mantar();

  /* ---- dal: +Y köz, -Y filtre; işaret parmağının kemiğine bağlanır ---- */
  const dal = new THREE.Group();
  const r = 0.0040;
  const govde = koy(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.050, 14), kagit), 0, 0.017, 0); dal.add(govde);
  dal.add(koy(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.024, 14), filtre), 0, -0.020, 0));
  dal.add(koy(new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.00028, 4, 16), M(0xd9ab4a, 0.22, 1)), 0, -0.0072, 0, Math.PI / 2));
  /* yanmamış uçta kıyılmış tütün görünür */ const tutun = koy(new THREE.Mesh(new THREE.CircleGeometry(r * 0.97, 18), M(0xffffff, 1, 0, { map: doku('tutun', 64, 64, (c) => { c.fillStyle = '#6b4520'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { c.save(); c.translate(Math.random() * 64, Math.random() * 64); c.rotate(Math.random() * 6); c.fillStyle = ['#a87438', '#4a2c12', '#c28e4c', '#2e1a0a'][i % 4]; c.fillRect(-5, -0.8, 10, 1.6); c.restore(); } }) })), 0, 0.0421, 0, -Math.PI / 2); dal.add(tutun);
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
    hareketli: { dal, kor, kul, govde, duman }, dalEleBaglanir: true, sigara: true,
    elTutuslari: {
      /* Sigara işaretle orta parmağın arasında: parmaklar hafif
         kıvrık, yüzük ve serçe toplanmış, köz dışarı bakar. */
      sag: {
        konum: V(-0.012, -0.022, 0.034),
        aci: elYonu([0.16, 0.42, -0.88], [0.80, 0.50, 0.34]),
        parmakBukumu: [[0.20, 0.42, 0.26, 0.050], [0.34, 0.46, 0.30, -0.050], [0.66, 0.78, 0.46, -0.03], [0.84, 0.80, 0.46, -0.08]],
        basparmakBukumu: [0.10, 0.10, 0.26, 0.22]
      }
    },
    nisanYuksekligi: 0.05
  };
}

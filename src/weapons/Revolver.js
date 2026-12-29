/* ============================================================
   Revolver.js — KIRAT .45

   Nikel kaplı, tek hareketli toplu tabanca. Kaplama yer yer
   sararmış, kenarlar açılmış; kabza cevizdendir. Horoz atıştan
   sonra başparmakla kurulur, top altıda bir döner. Doldururken
   yan kapak açılır, kovanlar itici çubukla tek tek düşer, fişekler
   tek tek sürülür: tabancanın acelesi yoktur.

   Eksen: +X namlu, +Y üst, +Z sağ. Topun ekseni AY yüksekliğinde.
   ============================================================ */
import * as THREE from 'three';
import { Usta, tufekMalzemeleri, KABZA } from './TufekUstasi.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { silahYuzeyi } from '../core/Yuzey.js';
import { elYonu } from './El.js';
import { ses } from '../core/Audio.js';
import { kistir, yaklas, rastgele, isaretliRastgele } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, NY = 0.0400, AY = 0.0275, TX = 0.0145, TB = 0.0410, TR = 0.0212, YR = 0.0126, ALTI = PI / 3;
const yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let MAL = null;
function malzeme() {
  if (MAL) return MAL; const m = (renk, p, mt, y, ek = {}) => silahYuzeyi(new THREE.MeshStandardMaterial({ color: renk, roughness: p, metalness: mt, ...ek }), y);
  return (MAL = { nikel: m(0xbfc0ba, 0.23, 1, { tane: 0.05, asinma: 0.16 }, { envMapIntensity: 1.25 }), sirt: m(0xa9aaa4, 0.40, 1, { tane: 0.1, asinma: 0.3 }), parlak: m(0xd8d8d2, 0.13, 1, { tane: 0.02, asinma: 0.08 }, { envMapIntensity: 1.3 }), koyu: m(0x3a3b3b, 0.42, 0.9, { tane: 0.1, asinma: 0.3 }), bosluk: new THREE.MeshStandardMaterial({ color: 0x070707, roughness: 0.9 }), ceviz: m(0x35190c, 0.44, 0.02, { tane: 0.05, lif: 1 }), pirinc: m(0xc79a45, 0.26, 1, { tane: 0.04 }), kursun: m(0x6d6a66, 0.55, 0.6, { tane: 0.1 }) });
}
/** Yivli top: arka tabanı ortada, altı oyuk, altı yiv. */
function topGeo() {
  const n = 144, D = [[-0.0205, 0.94], [-0.0195, 1], [-0.0100, 1], [-0.0040, 1], [0.0020, 1], [0.0110, 1], [0.0178, 1], [0.0200, 0.972], [0.0205, 0.93]], p = [], I = [], w = n + 1;
  const oluk = (x) => { const t = kistir((x + 0.0060) / 0.0075, 0, 1); return Math.sqrt(1 - (1 - t) ** 2) * 0.0056; };
  for (const [x, k] of D) for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, u = Math.abs(((a / ALTI + 0.5) % 1) - 0.5) * 2, y = Math.max(0, 1 - ((1 - u) / 0.46) ** 2); /* yivler oyukların arasında */ const r = TR * k - (y > 0 ? Math.sqrt(y) * oluk(x) : 0); p.push(x, Math.cos(a) * r, Math.sin(a) * r); }
  for (let j = 0; j < D.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  for (const [j, s] of [[0, 1], [D.length - 1, -1]]) { const c = p.length / 3; p.push(D[j][0], 0, 0); const b = p.length / 3; for (let i = 0; i <= n; i++) { const q = (j * w + i) * 3; p.push(p[q], p[q + 1], p[q + 2]); } for (let i = 0; i < n; i++) s > 0 ? I.push(c, b + i + 1, b + i) : I.push(c, b + i, b + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Fişek: ucu +X. */
function fisekYap(M, bos = false) { const g = new THREE.Group(), u = new Usta(g); u.t([[-0.0150, 0.0001], [-0.0150, 0.0064], [-0.0140, 0.0064], [-0.0138, 0.0057], [0.0085, 0.0056], [0.0085, bos ? 0.0050 : 0.0052], ...(bos ? [[-0.004, 0.0048], [-0.004, 0.0001]] : [])], M.pirinc, 0, 0, 0, 18); if (!bos) u.t([[0.0085, 0.0052], [0.0125, 0.0050], [0.0165, 0.0036], [0.0178, 0.0018], [0.0179, 0.0001]], M.kursun, 0, 0, 0, 18); return g; }
/** Kabza: sapan sapı gibi kavisli; kesiti yumurta. */
function kabzaGeo() {
  const E = [[-0.0410, 0.0010, 0.0130, 0.0112], [-0.0470, -0.0130, 0.0140, 0.0118], [-0.0520, -0.0290, 0.0150, 0.0124], [-0.0590, -0.0470, 0.0158, 0.0130], [-0.0690, -0.0650, 0.0168, 0.0136], [-0.0800, -0.0815, 0.0186, 0.0142], [-0.0880, -0.0930, 0.0200, 0.0146], [-0.0915, -0.0975, 0.0190, 0.0138], [-0.0925, -0.0990, 0.0150, 0.0104], [-0.0928, -0.0994, 0.0001, 0.0001]], n = 36, p = [], I = [];
  const c = new THREE.CatmullRomCurve3(E.slice(0, 8).map(([x, y]) => V(x, y))), yn = (i) => { const t = c.getTangent(Math.min(1, i / 7)); return V(-t.y, t.x).normalize(); };
  E.forEach(([x, y, a, b], j) => { const k = yn(j); for (let i = 0; i <= n; i++) { const q = i / n * PI * 2, s = Math.cos(q), z = Math.sin(q), e = Math.sign(s) * Math.abs(s) ** 0.86 * a; p.push(x + k.x * e, y + k.y * e, Math.sign(z) * Math.abs(z) ** 0.80 * b * (s > 0 ? 0.94 : 1)); } });
  for (let j = 0; j < E.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function yaziDokusu() {
  const t = document.createElement('canvas'); t.width = 1024; t.height = 256; const c = t.getContext('2d'); c.clearRect(0, 0, 1024, 256); c.fillStyle = 'rgba(20,20,18,.78)'; c.textBaseline = 'middle'; c.font = '600 54px Georgia, serif'; c.letterSpacing = '8px'; c.fillText('KIRAT  .45', 30, 64); c.font = '400 34px Georgia, serif'; c.letterSpacing = '5px'; c.fillText('KORHARTU HARBİYE FABRİKASI', 30, 140); c.font = '600 46px Georgia, serif'; c.fillText('N° 1418', 30, 208);
  const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: d, transparent: true, roughness: 0.7, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 });
}

export function revolverYap() {
  const M = malzeme(), kok = new THREE.Group(), sabit = new THREE.Group(), u = new Usta(sabit); kok.name = 'revolver'; kok.add(sabit);
  /* gövde: üst köprü, arka duvar, alt çerçeve; topun yeri açıktır */
  u.p([[-0.0140, 0.0470], [-0.0095, 0.0506], [0.0395, 0.0508], [0.0455, 0.0496], [0.0455, 0.0060], [0.0400, 0.0012], [-0.0230, 0.0012], [-0.0400, 0.0060], [-0.0420, 0.0150], [-0.0330, 0.0235], [-0.0300, 0.0340], [-0.0235, 0.0440]], 0.0150, M.nikel, 0, 0, 0, 0.0030);
  /* top yuvası yanlardan görünür: iki yanda gövde topun gerisinde kalkan olur */
  for (const s of [1, -1]) { const k = u.t([[0, 0.0195], [0.0040, 0.0208], [0.0085, 0.0208], [0.0100, 0.0200]], M.nikel, -0.0175, AY, 0, 48); k.visible = s > 0; }
  u.p([[-0.0300, 0.0330], [-0.0300, 0.0100], [-0.0090, 0.0068], [-0.0090, 0.0450]], 0.0330, M.nikel, 0, 0, 0, 0.0075); u.p([[0.0372, 0.0480], [0.0372, 0.0100], [0.0455, 0.0080], [0.0490, 0.0484], [0.0440, 0.0500]], 0.0185, M.nikel, 0, 0, 0, 0.0035);
  /* üst oluk gez */ u.k(0.0440, 0.0014, 0.0026, M.bosluk, 0.0060, 0.0506, 0, 0.0003);
  /* namlu: hafif konik, bilezikli dibi, ağzı içe dönük */
  u.t([[0, 0.0098], [0.0040, 0.0100], [0.0060, 0.0092], [0.1180, 0.0080], [0.1205, 0.0076], [0.1210, 0.0060], [0.1195, 0.0052]], M.nikel, 0.0470, NY, 0, 40); u.t([[0, 0.0056], [0.0010, 0.0056], [0.0010, 0.0001]], M.bosluk, 0.1655, NY, 0, 24);
  /* itici çubuk yuvası: sağ altta */ const iy = NY - 0.0128, iz = 0.0052; u.boru(0.0480, 0.1370, 0.0046, M.nikel, iy, iz, 22); u.t([[0, 0.0046], [0.0030, 0.0038], [0.0040, 0.0010]], M.nikel, 0.1370, iy, iz, 22); u.k(0.0560, 0.0022, 0.0012, M.bosluk, 0.0960, iy, iz + 0.0044, 0.0003); u.civata(0.1240, iy + 0.0045, 0.0130, M.koyu, 0.0014);
  /* arpacık: yarım ay */ { const s = new THREE.Shape(); s.moveTo(-0.0110, 0); s.absarc(0, 0, 0.0110, PI, 0, true); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.0018, bevelEnabled: true, bevelSize: 0.0002, bevelThickness: 0.0002, bevelSegments: 1, curveSegments: 18 }); g.translate(0, 0, -0.0009); g.scale(1, 0.92, 1); const m = new THREE.Mesh(g, M.nikel); m.position.set(0.1560, NY + 0.0074, 0); sabit.add(m); }
  /* top mili ve yan vidalar */ u.boru(0.0400, 0.0560, 0.0032, M.parlak, AY, 0, 16); for (const [x, y, r] of [[-0.0170, 0.0068, 0.0030], [-0.0040, 0.0048, 0.0026], [0.0320, 0.0060, 0.0026], [-0.0320, 0.0150, 0.0030]]) for (const s of [1, -1]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.0012, 20).rotateX(PI / 2), M.koyu); v.position.set(x, y, s * (x < -0.01 ? 0.0168 : 0.0076)); sabit.add(v); const q = u.k(r * 1.8, 0.0006, 0.0004, M.bosluk, x, y, s * ((x < -0.01 ? 0.0168 : 0.0076) + 0.0006), 0.0001, 0.5); void q; }
  /* tetik korkuluğu: yassı çubuktan bükülmüş */ { const c = new THREE.CatmullRomCurve3([V(0.0390, 0.0010), V(0.0370, -0.0120), V(0.0270, -0.0225), V(0.0110, -0.0252), V(-0.0050, -0.0222), V(-0.0150, -0.0130), V(-0.0190, -0.0010)]), g = new THREE.TubeGeometry(c, 44, 0.0021, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 2.3); g.computeVertexNormals(); sabit.add(new THREE.Mesh(g, M.nikel)); u.k(0.0600, 0.0038, 0.0098, M.nikel, 0.0100, 0.0008, 0, 0.0012); }
  /* kabza ve sırt demiri */ sabit.add(new THREE.Mesh(kabzaGeo(), M.ceviz)); { const c = new THREE.CatmullRomCurve3([V(-0.0330, 0.0205), V(-0.0480, 0.0125), V(-0.0605, -0.0020), V(-0.0680, -0.0220), V(-0.0760, -0.0410), V(-0.0880, -0.0600), V(-0.1010, -0.0770), V(-0.1080, -0.0880)]), g = new THREE.TubeGeometry(c, 50, 0.0026, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 3.5); g.computeVertexNormals(); const m = new THREE.Mesh(g, M.sirt); sabit.add(m); }
  for (const s of [1, -1]) { const y = new THREE.Mesh(new THREE.CylinderGeometry(0.0030, 0.0030, 0.0014, 18).rotateX(PI / 2), M.parlak); y.position.set(-0.0650, -0.0500, s * 0.0131); sabit.add(y); }
  const yz = yaziDokusu(), pl = new THREE.Mesh(new THREE.PlaneGeometry(0.0520, 0.0130), yz); pl.position.set(0.0890, NY + 0.0005, -0.00935); pl.rotation.set(0, PI + 0.012, 0); const pl2 = pl.clone(); pl2.position.z = 0.00935; pl2.rotation.set(0, -0.012, 0); 

  /* top: ayrı döner */ const top = new THREE.Group(); top.position.set(TX, AY, 0); const tg = new THREE.Mesh(topGeo(), M.nikel); top.add(tg); const yuva = []; for (let i = 0; i < 6; i++) { const a = i * ALTI, y = Math.cos(a) * YR, z = Math.sin(a) * YR, on = new THREE.Mesh(new THREE.CircleGeometry(0.0058, 20).rotateY(PI / 2), M.bosluk); on.position.set(0.0207, y, z); top.add(on); const f = new THREE.Group(); f.position.set(0.0008, y, z); f.add(fisekYap(M)); const uc = f.children[0]; uc.position.x = -0.0065; top.add(f); yuva.push(f); }
  { const c = new Usta(top); c.t([[-0.0212, 0.0060], [-0.0232, 0.0048], [-0.0240, 0.0001]], M.parlak, 0, 0, 0, 24); c.t([[0.0205, 0.0052], [0.0222, 0.0040], [0.0225, 0.0001]], M.parlak, 0, 0, 0, 24); } kok.add(top);
  /* horoz: kuyruğu geriye kıvrık, tırtıklı */ const horoz = new THREE.Group(), hu = new Usta(horoz); hu.p([[-0.0030, -0.0060], [0.0060, -0.0040], [0.0085, 0.0120], [0.0070, 0.0215], [0.0010, 0.0245], [-0.0060, 0.0238], [-0.0140, 0.0262], [-0.0205, 0.0315], [-0.0228, 0.0300], [-0.0190, 0.0225], [-0.0120, 0.0165], [-0.0070, 0.0090]], 0.0068, M.nikel, 0, 0, 0, 0.0016); hu.k(0.0110, 0.0022, 0.0098, M.nikel, -0.0165, 0.0272, 0, 0.0008, -0.62); for (let i = 0; i < 5; i++) hu.k(0.0007, 0.0010, 0.0096, M.koyu, -0.0130 - i * 0.0018, 0.0268 + i * 0.0013, 0, 0.0002, -0.62); hu.t([[0, 0.0014], [0.0040, 0.0008], [0.0044, 0.0001]], M.koyu, 0.0070, 0.0190, 0, 10); horoz.position.set(-0.0310, 0.0180, 0); kok.add(horoz);
  const tetik = new THREE.Group(), w = new Usta(tetik); w.p([[-0.0030, 0.0030], [0.0040, 0.0030], [0.0048, -0.0060], [0.0090, -0.0160], [0.0066, -0.0180], [0.0010, -0.0110], [-0.0016, -0.0040]], 0.0062, M.parlak, 0, 0, 0, 0.0010); tetik.position.set(0.0050, -0.0010, 0); kok.add(tetik);
  /* yükleme kapağı: sağ arkada, menteşesi altta */ const kapak = new THREE.Group(), ku = new Usta(kapak); ku.p([[-0.0040, 0], [0.0040, 0], [0.0046, 0.0100], [0.0020, 0.0145], [-0.0030, 0.0145], [-0.0046, 0.0090]], 0.0042, M.parlak, 0, 0, 0, 0.0014); kapak.position.set(-0.0135, 0.0190, 0.0150); kok.add(kapak);
  /* itici çubuk başı */ const cubuk = new THREE.Group(), cu = new Usta(cubuk); cu.boru(0, 0.0500, 0.0016, M.parlak, 0, 0, 10); cu.t([[0, 0.0001], [0.0004, 0.0038], [0.0024, 0.0040], [0.0040, 0.0020]], M.parlak, 0.0480, -0.0030, 0.0016, 16); cubuk.position.set(0.0860, iy, iz + 0.0036); kok.add(cubuk);
  for (const g of [sabit, horoz, tetik, kapak, cubuk]) grubuBirlestir(g, { geometrileriAt: false, golge: { castShadow: false, receiveShadow: false } }); sabit.add(pl, pl2);
  /* elde gelen fişek ve düşen kovanlar */ const elF = fisekYap(M); elF.visible = false; kok.add(elF); const bosL = Array.from({ length: 6 }, () => { const b = fisekYap(M, true); b.visible = false; b.userData = { v: V(), w: V() }; kok.add(b); return b; });
  const namluNoktasi = new THREE.Object3D(); namluNoktasi.position.set(0.1700, NY, 0); kok.add(namluNoktasi); kok.traverse((n) => { if (n.isMesh) { n.castShadow = false; n.frustumCulled = false; } });
  const surgu = new THREE.Group(), sarjor = new THREE.Group(); kok.add(sarjor); void surgu;
  return {
    grup: kok, namluNoktasi, kovanNoktasi: null, hareketli: { tetik, sarjor, revolver: { top, yuva, horoz, kapak, cubuk, elF, bosL, aci: 0, hedef: 0, an: 9 } },
    elTutuslari: {
      sag: { ...KABZA, konum: V(-0.0420, -0.0350, 0.0270) },
      sol: { konum: V(-0.0300, -0.0530, -0.0350), aci: elYonu([0.92, -0.30, 0.25], [0.12, -0.10, -1]), parmakBukumu: [[0.95, 1.05, 0.5], [0.98, 1.05, 0.5], [1.0, 1.05, 0.5], [1.0, 1.05, 0.5]], basparmakBukumu: [0.05, 0.1, 0.1, 0.05] }
    },
    nisanYuksekligi: NY + 0.0182, noktalar: { optik: [0.0060, 0.0530], namlu: [0.1100, NY], altray: [0.07, 0.002], sarjor: [0.0145, AY], dipcik: [-0.07, -0.04], mermi: [0.0145, AY] }, olcu: { arka: -0.108, uc: 0.168, namluBas: 0.047, namluY: NY, ust: 0.053 }
  };
}

/* ---------------- hareket ---------------- */
const A_DESTEK = new THREE.Quaternion().setFromEuler(elYonu([0.55, 0.62, 0.56], [0.10, 0.62, -0.78])), A_FISEK = new THREE.Quaternion().setFromEuler(elYonu([0.72, 0.52, 0.46], [0.20, 0.55, -0.81])), TUT_F = { p: [[0.62, 0.86, 0.40, 0.02], [0.78, 1.02, 0.50, 0.01], [1.02, 1.12, 0.52, 0], [1.14, 1.12, 0.52, 0]], b: [0.20, 0.02, 0.36, 0.26] }, ITER = { p: [[0.18, 0.30, 0.18, 0.02], [0.92, 1.08, 0.50, 0], [1.06, 1.12, 0.52, 0], [1.14, 1.12, 0.52, 0]], b: [0.10, 0.05, 0.22, 0.20] };
/** Dolum akışı (0-1). */
export const DOLUM = { yat: 0.09, ac: 0.12, at0: 0.16, at1: 0.40, sur0: 0.45, sur1: 0.87, kapa: 0.90, don: 0.97 };
/** Dolarken tabancanın aldığı duruş: [konum], [açı]. */
export function revolverPozu(p) { const D = DOLUM, g = yum(0, D.yat, p) * (1 - yum(D.kapa, 1, p)), dik = yum(D.at0 - 0.05, D.at0, p) * (1 - yum(D.at1, D.sur0, p)), it = p > D.at0 && p < D.at1 ? Math.sin((p - D.at0) / (D.at1 - D.at0) * 6 * PI * 2) : 0; return [[-0.082 * g, (0.052 + 0.020 * dik) * g, 0.050 * g], [(0.10 + 0.62 * dik) * g + it * 0.012 * dik, 0.46 * g, 0.62 * g - 0.20 * dik]]; }

export class RevolverOyunu {
  constructor(s) { this.s = s; this.h = s.model.hareketli.revolver; this.pz = { p: TUT_F.p.map((d) => d.slice()), b: TUT_F.b.slice() }; this.q = new THREE.Quaternion(); this.v = V(); this.n = -1; this.aktif = false; }
  /** Atış: horoz düşer; sonra kurulur, top bir yuva döner. */
  atis() { const h = this.h; h.an = 0; h.dondu = false; }
  _don(n = 1) { const h = this.h; h.hedef += ALTI * n; }
  _parmak(el, P, dt) { P.p.forEach((d, i) => { for (let k = 0; k < 4; k++) this.pz.p[i][k] = yaklas(this.pz.p[i][k], d[k] ?? 0, 18, dt); }); P.b.forEach((v, k) => { this.pz.b[k] = yaklas(this.pz.b[k], v, 18, dt); }); el.parmaklariAyarla(this.pz.p, this.pz.b); }
  guncelle(dt) {
    const s = this.s, h = this.h, D = DOLUM, dol = s.sarjorDegistiriyor, p = dol ? kistir(s.sarjorIlerleme, 0, 1) : 0; h.an += dt;
    /* horoz ve top */ const kur = yum(0.13, 0.27, h.an), bosta = h.an < 0.13 ? 0 : kur; if (h.an < 9 && kur > 0.35 && !h.dondu && !dol) { h.dondu = true; this._don(); ses.isabet && ses.arayuz?.('tik'); } const hz = dol ? 0.34 * yum(0.02, 0.08, p) * (1 - yum(D.kapa, 0.95, p)) + 0.80 * yum(0.95, 1, p) : h.an < 0.13 ? 0 : 0.80 * bosta; h.horoz.rotation.z = yaklas(h.horoz.rotation.z, hz, h.an < 0.05 ? 90 : 30, dt); h.aci = yaklas(h.aci, h.hedef, 26, dt); h.top.rotation.x = h.aci;
    /* atılmış yuvalar boş kovan gösterir; dolarken yuvalar tek tek değişir */ const el = s.eller?.sol, t = s.model.elTutuslari.sol; for (const b of h.bosL) if (b.visible) { b.userData.v.y -= 2.6 * dt; b.position.addScaledVector(b.userData.v, dt); b.rotation.x += b.userData.w.x * dt; b.rotation.z += b.userData.w.z * dt; if (b.position.y < -0.5) b.visible = false; }
    if (!el) return false; const E = el.grup;
    if (!dol) { if (this.n !== -1) { this.n = -1; for (const f of h.yuva) f.visible = true; h.kapak.rotation.x = 0; h.elF.visible = false; h.cubuk.position.x = 0.086; } if (!this.aktif) return false; const y = 1 - Math.exp(-14 * dt); E.position.lerp(t.konum, y); this.q.setFromEuler(t.aci); E.quaternion.slerp(this.q, y); this._parmak(el, { p: t.parmakBukumu, b: t.basparmakBukumu }, dt); if (E.position.distanceTo(t.konum) < 0.004) { this.aktif = false; E.position.copy(t.konum); E.rotation.copy(t.aci); s._parmaklariKur(el, t); } return true; }
    if (!this.aktif) this.aktif = true; h.kapak.rotation.x = yum(D.yat, D.ac, p) * (1 - yum(D.sur1, D.kapa, p)) * 1.75;
    const kapakYeri = this.v.set(TX - 0.0205, AY + Math.cos(ALTI) * YR, Math.sin(ALTI) * YR); let P = TUT_F; const H = V(), Q = new THREE.Quaternion().copy(A_DESTEK);
    if (p < D.at1) {
      const f = kistir((p - D.at0) / (D.at1 - D.at0), 0, 0.9999) * 6, i = p < D.at0 ? -1 : f | 0, k = f % 1, it = p < D.at0 ? 0 : yum(0.05, 0.42, k) * (1 - yum(0.52, 0.90, k)); h.cubuk.position.x = 0.086 - it * 0.036; if (i >= 0 && k > 0.40 && this.n !== i) { this.n = i; const b = h.bosL[i]; b.visible = true; b.position.copy(kapakYeri).add(V(-0.012, 0, 0)); b.rotation.set(0, 0, 0); b.userData.v.set(-0.55 + isaretliRastgele(0.1), -0.05, 0.10 + isaretliRastgele(0.08)); b.userData.w.set(isaretliRastgele(6), 0, rastgele(4, 14)); h.yuva[((Math.round(-h.hedef / ALTI) + 1 + i) % 6 + 6) % 6].visible = false; ses.arayuz?.('tik'); } if (i >= 0 && k > 0.72 && this.d1 !== i) { this.d1 = i; this._don(); }
      const g = yum(0.02, D.at0, p); H.copy(t.konum).lerp(V(h.cubuk.position.x + 0.050 - 0.030, 0.0060, -0.0500), g); this.q.setFromEuler(t.aci); Q.copy(this.q).slerp(A_DESTEK, g); P = g > 0.5 ? ITER : { p: t.parmakBukumu, b: t.basparmakBukumu }; h.elF.visible = false; if (i < 0) for (const q of h.yuva) q.visible = true;
    } else if (p < D.sur1 + 0.004) {
      const f = kistir((p - D.sur0) / (D.sur1 - D.sur0), 0, 0.9999) * 6, i = p < D.sur0 ? 0 : f | 0, k = p < D.sur0 ? 0 : f % 1, gel = k < 0.52 ? yum(0, 0.46, k) : 1 - yum(0.70, 1, k), sok = yum(0.46, 0.62, k); const uz = V(-0.085, -0.135, -0.090), giris = V(kapakYeri.x - 0.0330 + sok * 0.0250, kapakYeri.y, kapakYeri.z); H.copy(uz).lerp(giris, gel); H.y += Math.sin(gel * PI) * 0.012; h.elF.visible = p >= D.sur0 && k < 0.66; h.elF.position.copy(H); h.elF.rotation.set(0, 0, (1 - gel) * 0.9); if (k > 0.62 && this.d2 !== i) { this.d2 = i; h.yuva[((Math.round(-h.hedef / ALTI) + 1) % 6 + 6) % 6].visible = true; this._don(); ses.paket?.('cek'); }
      H.add(V(-0.0560, -0.0210, 0.0130)); Q.copy(A_FISEK);
    } else { const g = yum(D.sur1, D.don, p); H.copy(V(-0.12, -0.13, -0.07)).lerp(t.konum, g); this.q.setFromEuler(t.aci); Q.copy(A_FISEK).slerp(this.q, g); P = { p: t.parmakBukumu, b: t.basparmakBukumu }; h.elF.visible = false; this.d1 = this.d2 = -1; for (const f of h.yuva) f.visible = true; }
    E.position.lerp(H, 1 - Math.exp(-30 * dt)); E.quaternion.slerp(Q, 1 - Math.exp(-22 * dt)); this._parmak(el, P, dt); return true;
  }
}

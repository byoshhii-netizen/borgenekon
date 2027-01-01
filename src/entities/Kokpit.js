/* ============================================================
   Kokpit.js — ARAÇ İÇİ: sürücünün gördüğü her şey

   Tip başına ölçüler, direksiyonu tutan eller, ibreler ve kurulum
   buradadır; çizimin kendisi AracIci.js'tedir. Kabin ilk binişte
   kurulur, aynı tipteki araçlar aynı ağı paylaşır.

   Ölçüler sürücü gözüne göredir (E). Burun +Z, sürücü +X'te.
   ============================================================ */
import { COL_KOKPIT } from './ColAraclari.js';
import { ZIRHLI_KOKPIT } from './ZirhliAraclar.js';
import * as THREE from 'three';
import { elYap } from '../weapons/El.js';
import { direksiyonCiz, gosterge, ibreleriKur, icCiz, icParca, onGovde, oturusKur } from './AracIci.js';

const PI = Math.PI;
/**
 * E göz; w iç genişlik; on göğüslüğün sürücüye uzaklığı; cam ön cam dibi;
 * alt göğüslük üstünün gözden aşağısı; ust ön camın üst kenarı [z, y];
 * dir direksiyon: [ileri, aşağı, yarıçap, yatıklık]; kaput [z0, y0, z1, y1, genişlik]
 */
export const KOKPITLER = {
  araba: { E: [0.36, 1.19, 0.06], w: 1.36, on: 0.62, cam: 0.90, alt: 0.265, ust: [0.36, 1.405], dir: [0.47, 0.335, 0.185, 0.42], kaput: [0.96, 0.915, 1.98, 0.80, 1.5], yer: 0.29, kol: 'sivil' },
  kamyonet: { E: [0.38, 1.50, 0.78], w: 1.42, on: 0.52, cam: 0.72, alt: 0.33, ust: [1.20, 1.82], dir: [0.42, 0.40, 0.195, 0.58], kaput: [1.46, 1.085, 2.12, 0.96, 1.5], yer: 0.66, kol: 'sivil' },
  minibus: { E: [0.48, 1.62, 1.18], w: 1.62, on: 0.56, cam: 0.92, alt: 0.40, ust: [1.70, 2.0], dir: [0.42, 0.47, 0.215, 0.95], kaput: null, yer: 0.72, kol: 'sivil', kisa: true },
  kamyon: { E: [0.48, 2.13, 1.60], w: 1.94, on: 0.50, cam: 0.68, alt: 0.40, ust: [2.17, 2.46], dir: [0.42, 0.46, 0.225, 0.86], kaput: [2.32, 1.67, 3.18, 1.565, 2.06], yer: 1.2, kol: 'asker', ordu: true },
  tir: { E: [0.55, 2.62, 1.92], w: 2.26, on: 0.62, cam: 1.30, alt: 0.46, ust: [2.78, 3.0], dir: [0.46, 0.50, 0.235, 0.92], kaput: null, yer: 1.4, kol: 'asker', ordu: true },
  cip: { E: [0.33, 1.60, -0.16], w: 1.30, on: 0.60, cam: 0.80, alt: 0.40, ust: [0.36, 1.90], dir: [0.43, 0.40, 0.19, 0.60], kaput: [0.70, 1.16, 1.98, 1.03, 1.36], yer: 0.62, kol: 'asker', ordu: true }
};
Object.assign(KOKPITLER, COL_KOKPIT, ZIRHLI_KOKPIT); KOKPITLER.yagmur = KOKPITLER.pikap;
/* füze araçları tırın kabinini 1,9 m ileride taşır */
for (const [k, z] of [['gokperde', 1.9], ['yildiran', 1.9], ['saganak', 1.0]]) { const t = KOKPITLER.tir; KOKPITLER[k] = { ...t, E: [t.E[0], t.E[1], t.E[2] + z], ust: [t.ust[0] + z, t.ust[1]], komuta: true }; }

/* Direksiyonun yüksekliği göstergeye göre: kadranlar simidin üst boşluğundan okunur. */
for (const t of new Set(Object.values(KOKPITLER))) { t.on = Math.max(t.on, Math.min(0.60, t.cam - 0.10)); t.dir = [...t.dir]; const D = t.dir, r = D[2]; D[0] = Math.min(D[0], t.on - 0.13); D[3] = Math.min(D[3], Math.asin(Math.min(0.95, Math.max(0.15, (t.on - 0.075 - D[0]) / r)))); const g = gosterge(t), c = Math.atan((t.E[1] - g.y) / (g.z - t.E[2])); D[1] = r * Math.cos(D[3]) + (D[0] + r * Math.sin(D[3])) * Math.tan(c - 0.125); }

/* Direksiyonu tutan eller: silahtaki eldivenli elin aynısı (weapons/El.js).
   Duruş, simidin çemberine göre arandı: parmaklar dıştan dolanıp
   arkaya kapanır, başparmak önde simit boyunca uzanır, deri simide
   gömülmez. Çerçeve: X teğet (yukarı), Y dışarı, Z surücüden öteye. */
const TUT = { k: [-0.002, -0.002, -0.042], a: [-1.079, -1.501, -0.315], p: [[0.825, 1.214, 0.907, 0.082], [0.937, 1.414, 0.719, 0.009], [0.911, 1.216, 1.005, -0.094], [0.711, 1.126, 0.372, -0.152]], b: [0.054, -0.005, -0.472, 0.983] };
export class SurucuElleri {
  constructor(sahne) { this.kok = new THREE.Group(); this.kok.name = 'surucu-eller'; this.kok.visible = false; sahne.add(this.kok); this.sahne = sahne; this.el = {}; for (const t of ['sag', 'sol']) { const e = this.el[t] = elYap(t); e.parmaklariAyarla(TUT.p, TUT.b); e.grup.matrixAutoUpdate = false; this.kok.add(e.grup); } this.F = new THREE.Matrix4().compose(new THREE.Vector3(...TUT.k), new THREE.Quaternion().setFromEuler(new THREE.Euler(...TUT.a)), new THREE.Vector3(1, 1, 1)); this.B = new THREE.Matrix4(); this.S1 = new THREE.Matrix4().makeScale(-1, 1, 1); this.S2 = new THREE.Matrix4().makeScale(1, 1, -1); this.w = new THREE.Vector3(); this.t = { sag: 1, sol: 1 }; }
  /** ic: kokpitGuncelle'nin nesnesi; gor: {sag, sol} hangi el direksiyonda; dt */
  guncelle(arac, ic, gor, dt) {
    if (this.kok.parent !== ic.kolon) ic.kolon.add(this.kok); this.kok.visible = true; const h = ic.dir.rotation.z, kay = 0.85 * Math.tanh(h / 1.05), r = ic.r, E = ic.E; ic.kolon.updateWorldMatrix(true, false);
    for (const t of ['sag', 'sol']) { const e = this.el[t], hd = gor[t] ? 1 : 0; this.t[t] += (hd - this.t[t]) * Math.min(1, dt * 9); const u = this.t[t]; e.grup.visible = u > 0.03; if (!e.grup.visible) continue; const a = (t === 'sag' ? PI - 0.36 + kay : PI - 0.36 - kay), c = Math.cos(a), s = Math.sin(a), cek = (1 - u) * 0.34; this.B.set(s, c, 0, c * r + c * cek * 0.3, -c, s, 0, s * r - cek * 0.9, 0, 0, 1, -cek * 0.5, 0, 0, 0, 1); const M = e.grup.matrix.multiplyMatrices(this.B, this.F); if (t === 'sol') M.premultiply(this.S1).multiply(this.S2); e.grup.matrix.decompose(e.grup.position, e.grup.quaternion, e.grup.scale); e.grup.updateMatrixWorld(true); const yan = t === 'sag' ? -1 : 1; e.kolBagla(arac.dunya(E[0] + yan * 0.29, E[1] - 0.50, E[2] + 0.06, this.w)); e.grup.updateMatrixWorld(true); }
  }
  kapat() { this.kok.visible = false; this.t.sag = this.t.sol = 1; this.sahne.add(this.kok); }
}
export const SIRALAR = { araba: [[-0.72, 1.16, 0]], cip: [[-1.02, 1.16, 0], [-1.62, 1.1, 0]], minibus: [[0.10, 1.3, -0.08], [-0.75, 1.3, -0.08], [-1.60, 1.4, 0]], samum: [[-0.52, 1.5, 0]], rys: [[-0.52, 1.5, 0], [-1.42, 1.5, 0]], akrep: [[0.62, 1.6, 0], [-0.28, 1.6, 0], [-1.18, 1.6, 0]], diken: [[0.12, 1.5, 0], [-0.78, 1.5, 0], [-1.68, 1.5, 0]] };
/** Koltukların yeri; oturan da (Koltuklar.js) aynı ölçüye oturur. */
const OT = new Map();
export function oturusu(tip) { if (!KOKPITLER[tip]) return null; if (!OT.has(tip)) OT.set(tip, oturusKur(KOKPITLER[tip], SIRALAR[tip], tip)); return OT.get(tip); }

/* Dışarıdan camların ardında görünen iç: aynı göğüslük ve koltuklar, seyrek
   ağla. Tip başına bir kez kurulur, araçlar aynı geometriyi paylaşır. */
const DIS = new Map();
function disKur(tip, t) {
  let g = DIS.get(tip); if (!g) { const [ex, ey, ez] = t.E, [f, a, r, eg] = t.dir; g = icParca((K) => { icCiz(K, tip, { ...t, ot: oturusu(tip), sira: SIRALAR[tip], dis: true, w: t.w - 0.06, cam: t.cam - (tip === 'minibus' ? 0.24 : tip === 'kamyon' ? 0.20 : 0.05), on: Math.min(t.on, t.cam - (tip === 'kamyon' ? 0.34 : 0.14)) }); K.it(ex, ey - a, ez + f, 0, eg); K.simit(r, 0.0145, 0, 0, 0, 'deri', 0x1c1d20, { s: 26, k: 6 }); K.silindir(0.055, 0.062, 0.03, 0, 0, 0, 'yumusak', 0x1f2124, { rx: PI / 2, s: 16 }); for (const q of [0.05, PI - 0.05, PI * 1.5]) K.cubuk([Math.cos(q) * 0.05, Math.sin(q) * 0.05, 0], [Math.cos(q) * r, Math.sin(q) * r, 0], 0.011, 'plastik', 0x232528, { s: 6 }); K.cek(); }, 'arac-dis-ic', [t.yer, ey - t.alt]); DIS.set(tip, g); }
  const n = new THREE.Group(); n.name = 'arac-dis-ic'; for (const m of g.children) { const q = new THREE.Mesh(m.geometry, m.material); q.name = m.name; q.castShadow = false; q.receiveShadow = true; q.raycast = () => {}; q.userData.birlestirme = false; q.matrixAutoUpdate = false; n.add(q); } return n;
}

/* İç kamera kabini: ilk binişte kurulur, aynı tipte araçlar paylaşır. */
const IC = new Map();
const kopya = (g) => { const n = new THREE.Group(); n.name = g.name; for (const m of g.children) { const q = new THREE.Mesh(m.geometry, m.material); q.name = m.name; q.castShadow = false; q.receiveShadow = m.receiveShadow; q.raycast = () => {}; q.userData.birlestirme = false; n.add(q); } return n; };
/** @returns {{kokpit, kolon, dir, r, E, ibreler}} hepsi `kokpit` altında */
export function kokpitKur(tip) {
  const t = KOKPITLER[tip]; if (!t) return null; const [ex, ey, ez] = t.E, [f, a, r, eg] = t.dir, kokpit = new THREE.Group(), kolon = new THREE.Group(), dir = new THREE.Group(); kokpit.name = 'arac-kokpit'; dir.name = 'direksiyon'; kolon.position.set(ex, ey - a, ez + f); kolon.rotation.x = eg; kolon.add(dir); kokpit.add(kolon); kokpit.visible = false;
  return { disIc: t.acik ? null : disKur(tip, t), kokpit, kolon, dir, r, E: t.E, tip, t, ibreler: null, enHiz: 180 };
}
/** İçeri ilk kez bakılınca: kabin, direksiyon, ibreler ve gövdenin gerçek ön yüzü. */
export function kokpitHazirla(k, govde) {
  if (k.ibreler) return; const { tip, t } = k; let c = IC.get(tip); if (!c) IC.set(tip, (c = { ic: icParca((K) => icCiz(K, tip, { ...t, ot: oturusu(tip), sira: SIRALAR[tip] }), 'arac-kokpit', [t.yer, t.E[1] - t.alt]), dir: icParca((K) => direksiyonCiz(K, k.r, t.ordu), 'direksiyon') })); k.kokpit.add(kopya(c.ic)); k.dir.add(...kopya(c.dir).children); const I = ibreleriKur(t); k.kokpit.add(I.g); k.ibreler = I.L; if (govde) k.kokpit.add(onGovde(govde, t)); k.kokpit.updateMatrixWorld(true);
}
/** Direksiyon, eller ve ibreler. don: ön teker açısı, v: m/sn */
export function kokpitGuncelle(k, don, v, gaz) {
  if (!k.ibreler) return; const h = -don * 4.2; k.dir.rotation.z = h; const aci = (u) => PI * 0.75 - Math.min(1, u) * PI * 1.5, hz = Math.abs(v) * 3.6; k.ibreler[0].rotation.z = aci(hz / k.enHiz); const dv = 0.14 + Math.min(0.72, (hz % 34) / 34 * 0.42 + Math.abs(gaz) * 0.24); k.dv = (k.dv ?? dv) + (dv - (k.dv ?? dv)) * 0.08; k.ibreler[1].rotation.z = aci(k.dv);
}

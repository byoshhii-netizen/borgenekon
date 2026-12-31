/* ============================================================
   HeliMurettebat.js — KOKPİTTEKİ İKİ PİLOT

   Askerle aynı yontma beden, oturma duruşunda bir kez pişirilir:
   sağ el levyede, sol el kolektifte, ayaklar pedalda. Başında
   uçuş kaskı, güneş siperi ve mikrofon vardır.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { pisir } from './OturanEr.js';
import { bedenMalzemesi } from './Beden.js';
import { malzemeler } from './HavaAraclari.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TIP = {
  bizim: { kask: 0x4f5540, serit: 0xb9b79c, g: { kalip: 'hafif', baslik: 'kel', yuz: 3, ozellik: 'eldivenli atki', desen: 'yok', renkler: { ust: '#4a5138', alt: '#4a5138', yelek: '#2f3324', bas: '#b98a68', eldiven: '#23251d', atki: '#3a3f2c', kask: '#4a5138' } } },
  jet: { kask: 0xb9bdb8, serit: 0xa51820, maske: true, g: { kalip: 'hafif', baslik: 'kel', yuz: 3, ozellik: 'eldivenli', desen: 'yok', renkler: { ust: '#4b5340', alt: '#4b5340', yelek: '#33372a', bas: '#b98a68', eldiven: '#23251d', kask: '#4a5138' } } },
  karga: { kask: 0x20282c, serit: 0xd9691e, maske: true, g: { kalip: 'hafif', baslik: 'kel', yuz: 5, ozellik: 'eldivenli', desen: 'yok', renkler: { ust: '#3a454b', alt: '#343e44', yelek: '#1f262a', bas: '#d0a184', eldiven: '#1f2123', kask: '#343c40' } } },
  volk: { kask: 0xb9bdb6, serit: 0x7a1f1a, g: { kalip: 'hafif', baslik: 'kel', yuz: 5, ozellik: 'eldivenli', desen: 'yok', renkler: { ust: '#4d5a63', alt: '#46525b', yelek: '#2a3136', bas: '#d0a184', eldiven: '#1f2123', kask: '#4d5a63' } } }
};
const KASK = new Map();
function kaskYap(t) { let g = KASK.get(t); if (g) return g; g = new THREE.Group(); const k = new Kurucu(), T = TIP[t], koyu = 0x1b1d19; k.kure(0.150, 0, 0.055, -0.012, 'boya', T.kask, { o: [0.98, 1.02, 1.10], s: 26 }); k.simit(0.128, 0.012, 0, 0.012, -0.018, 'mat', koyu, { rx: PI / 2 + 0.28, s: 26 }); /* siper yuvası ve cam */ k.kure(0.154, 0, 0.070, 0.004, 'boya', T.kask, { o: [0.90, 0.62, 1.07], s: 22 }); k.kure(0.138, 0, 0.022, 0.030, 'vizor', 0x14171a, { o: [0.93, 0.52, 0.98], s: 24 }); k.kutu(0.030, 0.006, 0.20, 0, 0.206, -0.02, 'boya', T.serit); for (const s of [-1, 1]) { k.silindir(0.044, 0.048, 0.034, s * 0.140, -0.010, -0.012, 'mat', koyu, { rz: PI / 2, s: 18 }); k.boru([[s * 0.142, -0.045, 0.0], [s * 0.125, -0.085, 0.05], [s * 0.05, -0.108, 0.125]], 0.0042, 'mat', koyu, { s: 5, n: 10 }); } k.kutu(0.036, 0.018, 0.016, 0.030, -0.106, 0.132, 'mat', koyu); if (T.maske) { k.kure(0.062, 0, -0.078, 0.108, 'mat', 0x23262a, { o: [1.05, 1.0, 0.95], s: 16 }); k.silindir(0.026, 0.032, 0.05, 0, -0.105, 0.160, 'mat', 0x15171a, { rx: PI / 2 - 0.4, s: 14 }); k.boru([[0, -0.115, 0.17], [0.03, -0.20, 0.17], [0.10, -0.32, 0.12], [0.15, -0.46, 0.08]], 0.017, 'mat', 0x2a2d30, { s: 8, n: 18 }); } k.bitir(g, malzemeler(), { ad: 'pilot-kask', golge: false }); KASK.set(t, g); return g; }
/** @param {Array} yerler koltuklar, heli uzayında [x, kalça y, z] */
export function murettebat(grup, sal, dunya, yerler, tip = 'bizim', { bacak = [-1.30, 0.62], sag = V(-0.03, 0.54, 0.30), sol = V(0.30, 0.47, 0.27) } = {}) {
  return yerler.map(([x, y, z], i) => { const r = pisir('biz', dunya, null, `pilot|${tip}|${bacak}`, { gorunum: TIP[tip].g, eller: { sag, sol }, bacak, lod: 1 }), g = new THREE.Group(), m = new THREE.Mesh(r.y, bedenMalzemesi(i)); m.raycast = () => {}; m.castShadow = false; m.receiveShadow = true; m.userData.birlestirme = false; g.add(m); const h = kaskYap(tip).clone(); h.position.copy(r.bas.p); h.quaternion.copy(r.bas.q); g.add(h); g.name = 'heli-pilot'; g.position.set(-z, y - 0.52, x); sal.add(g); return g; });
}
/** Jet pilotu: modelin söylediği koltuğa oturur. */
export function jetPilotu(M, dunya) { if (M._mur || !M.pilotYeri) return M; M._mur = true; const sal = new THREE.Object3D(); sal.rotation.y = PI / 2; M.grup.add(sal); M.pilotlar = murettebat(M.grup, sal, dunya, M.pilotYeri, M.pilotTip, { bacak: [-1.18, 0.62], sag: V(-0.24, 0.60, 0.34), sol: V(0.24, 0.58, 0.34) }); M.grup.userData.pilotlar = M.pilotlar; const [x, y] = M.pilotYeri[0]; M.grup.userData.goz = M.goz ?? [x + 0.24, y + 0.80, 0]; return M; }

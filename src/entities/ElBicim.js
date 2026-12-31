/* ============================================================
   ElBicim.js — bedenin elleri iş yaparken

   Yontma bedenin eli tek biçimdedir (yarı kapalı). Selamda düz,
   sigarada iki parmağı uzun, çakmakta yumruk olması gerekir.
   elSec() o karede bilekten itibaren doğru biçimli eli takar;
   canlandırma her karenin başında elBirak() ile eskiye döndürür.

   elKoy() eli bir noktaya götürür: parmakların ve avucun baktığı
   yön verilir, elin içindeki tutma noktası tam hedefe oturur.
   ============================================================ */
import * as THREE from 'three';
import { bedenMalzemesi, elGeometrisi } from './Beden.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), T = V(), KUCUK = 1e-3;

/** Elin içindeki tutma noktaları (sağ el, bilek orijinde; sol elde x aynalanır). */
export const TUT = {
  bilek: V(0, 0, 0),
  avuc: V(-0.034, -0.088, 0.004),
  dal: V(-0.030, -0.128, 0.0190),        /* işaretle orta parmağın arası */
  uc: V(-0.022, -0.158, 0.012)
};

export function elBirak(k) {
  const L = k._elB; if (!L) return; for (const y of ['sag', 'sol']) { const n = L[y]; if (n?.visible) { n.visible = false; k.kollar[y].el.scale.setScalar(1); } } k._elBs = false;
}
/** O karede eli istenen biçimde gösterir. */
export function elSec(k, kol, bicim) {
  if (k._lod === 2 || !k.gorunum || !k.kollar?.[kol]) return; const K = k.kollar[kol], L = k._elB ??= {}; let n = L[kol];
  if (!n) { n = L[kol] = new THREE.Mesh(undefined, k.beden.material); n.castShadow = false; n.raycast = () => {}; n.frustumCulled = false; K.dirsek.add(n); }
  const lod = k._lod === 0 || k._lod === 3 ? k._lod : 1, g = elGeometrisi(k.gorunum, bicim, kol === 'sol', lod); if (n.geometry !== g) n.geometry = g; if (n.material !== k.beden.material) n.material = k.beden.material ?? bedenMalzemesi(0);
  n.visible = true; n.position.copy(K.el.position); n.quaternion.copy(K.el.quaternion); K.el.scale.setScalar(KUCUK); k._elBs = true;
}
/** Bilek dönüşü: parmaklar p yönüne, avuç a yönüne bakar (gövde uzayı). */
export function elDonus(kol, p, a, q = new THREE.Quaternion()) {
  Y.copy(p).normalize().negate(); X.copy(a).multiplyScalar(kol === 'sag' ? -1 : 1); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); return q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
/** Tutma noktası hedefe gelecek bilek yeri. */
export function bilekYeri(kol, hedef, q, tut = TUT.avuc, d = V()) { T.copy(tut); if (kol === 'sol') T.x *= -1; return d.copy(hedef).sub(T.applyQuaternion(q)); }

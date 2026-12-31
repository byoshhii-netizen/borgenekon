/* ============================================================
   Isabet.js — MERMİ YALNIZ GÖVDEYE DEĞERSE SAYILIR

   Eskiden her askerin çevresinde ayakta duran dört kutu ve kalın
   bir silindir vardı: çömelenin başının üstüne, koşanın yanına
   sıkılan mermi de "isabet" sayılıyordu. Artık ışın, ekranda
   görünen bedenin kendi üçgenlerine sorulur.

   Kaplama ağını her atışta yeniden bükmek pahalı olurdu. Bunun
   yerine üçgenler kemiklere bir kez dağıtılır; ışın her kemiğin
   duruş uzayına çevrilir, kemiğin kutusuna değmiyorsa geçilir.
   Çömelme, yatma, koşma, düşme kendiliğinden hesaba katılır.
   ============================================================ */
import * as THREE from 'three';

const ONBELLEK = new WeakMap(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), O = new THREE.Vector3(), Y = new THREE.Vector3();
/** Kemik sırası Enemy._modelKur ile aynıdır. */
const BOLGE = ['govde', 'kafa', 'kol', 'kol', 'kol', 'kol', 'kol', 'kol', 'bacak', 'bacak', 'bacak', 'bacak'];

/** Ağın üçgenlerini kemiklere böler: [{ k, kutu, u: Float32Array(9n) }]. */
function bol(g) {
  const v = ONBELLEK.get(g); if (v) return v; const P = g.attributes.position, S = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index, n = I ? I.count : P.count, K = BOLGE.map(() => []), ag = new Float64Array(16);
  for (let i = 0; i < n; i += 3) {
    ag.fill(0); const q = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j)); for (const a of q) for (let j = 0; j < 4; j++) { const w = W.getComponent(a, j); if (w > 0) ag[S.getComponent(a, j)] += w; }
    /* eklemdeki üçgen iki kemiğe de yazılır: dirsek, diz arasında boşluk kalmaz */ let en = 0; for (let b = 0; b < BOLGE.length; b++) if (ag[b] > en) en = ag[b]; for (let b = 0; b < BOLGE.length; b++) if (ag[b] > 0 && (ag[b] === en || ag[b] > 1.05)) for (const a of q) K[b].push(P.getX(a), P.getY(a), P.getZ(a));
  }
  const L = []; K.forEach((d, k) => { if (!d.length) return; const u = new Float32Array(d), kutu = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < u.length; i += 3) for (let j = 0; j < 3; j++) { if (u[i + j] < kutu[j]) kutu[j] = u[i + j]; if (u[i + j] > kutu[j + 3]) kutu[j + 3] = u[i + j]; } L.push({ k, kutu, u }); });
  ONBELLEK.set(g, L); return L;
}
function kutuda(k, o, y, en) {
  let a = 0, b = en; for (let j = 0; j < 3; j++) { const p = j === 0 ? o.x : j === 1 ? o.y : o.z, d = j === 0 ? y.x : j === 1 ? y.y : y.z; if (Math.abs(d) < 1e-9) { if (p < k[j] || p > k[j + 3]) return false; continue; } let t = (k[j] - p) / d, s = (k[j + 3] - p) / d; if (t > s) { const q = t; t = s; s = q; } if (t > a) a = t; if (s < b) b = s; if (a > b) return false; } return true;
}
/** Möller–Trumbore, iki yüzlü. Dönen: en yakın t ya da Infinity. */
function enYakin(u, o, y, en) {
  let r = en; for (let i = 0; i < u.length; i += 9) {
    const ax = u[i], ay = u[i + 1], az = u[i + 2], ex = u[i + 3] - ax, ey = u[i + 4] - ay, ez = u[i + 5] - az, fx = u[i + 6] - ax, fy = u[i + 7] - ay, fz = u[i + 8] - az, px = y.y * fz - y.z * fy, py = y.z * fx - y.x * fz, pz = y.x * fy - y.y * fx, det = ex * px + ey * py + ez * pz; if (det > -1e-14 && det < 1e-14) continue;
    const c = 1 / det, tx = o.x - ax, ty = o.y - ay, tz = o.z - az, a = (tx * px + ty * py + tz * pz) * c; if (a < 0 || a > 1) continue; const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, b = (y.x * qx + y.y * qy + y.z * qz) * c; if (b < 0 || a + b > 1) continue; const t = (fx * qx + fy * qy + fz * qz) * c; if (t > 0 && t < r) r = t;
  } return r < en ? r : Infinity;
}

/**
 * Işın görünen bedene değiyor mu?
 * @param {THREE.SkinnedMesh} beden  @param {THREE.Object3D} kok  @param {THREE.BufferGeometry} g sorulacak ağ
 * @returns {{t:number, bolge:string}|null}
 */
export function bedenIsini(beden, kok, g, isin, uzak) {
  const S = beden.skeleton; if (!S || !g.attributes.skinIndex) return null; kok.updateWorldMatrix(true, false); kok.updateMatrixWorld(true); let en = Math.min(uzak, 1e6), bolge = null;
  for (const p of bol(g)) { const b = S.bones[p.k]; M.multiplyMatrices(b.matrixWorld, S.boneInverses[p.k]).multiply(beden.bindMatrix); if (Math.abs(M.determinant()) < 1e-9) continue; T.copy(M).invert(); O.copy(isin.origin).applyMatrix4(T); /* yön birim değil: t dünya metresi kalır */ const d = isin.direction, e = T.elements; Y.set(e[0] * d.x + e[4] * d.y + e[8] * d.z, e[1] * d.x + e[5] * d.y + e[9] * d.z, e[2] * d.x + e[6] * d.y + e[10] * d.z); if (!kutuda(p.kutu, O, Y, en)) continue; const t = enYakin(p.u, O, Y, en); if (t < en) { en = t; bolge = BOLGE[p.k]; } }
  return bolge ? { t: en, bolge } : null;
}

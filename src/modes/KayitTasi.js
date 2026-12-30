/* ============================================================
   BORGENEKON — KayitTasi.js
   s3.3'te komşu ülkeler 620 m öteye taşındı. Daha eski kayıtta
   orada duran araç, enkaz, asker ve oyuncu da birlikte taşınır;
   kimsenin ilerlemesi silinmez.
   ============================================================ */
import { ARA } from '../world/Terrain.js';

const X = (v) => (Number.isFinite(v) && v < ARA.x ? v - ARA.d : v), Z = (v) => (Number.isFinite(v) && v < ARA.z ? v - ARA.d : v);
export const tasiX = X, tasiZ = Z;
const cift = (L, i, j) => { if (Array.isArray(L)) for (const q of L) if (Array.isArray(q)) { q[i] = X(q[i]); q[j] = Z(q[j]); } };
const gez = (o, d) => { if (!o || typeof o !== 'object' || d > 7) return; if (Number.isFinite(o.x) && Number.isFinite(o.z)) { o.x = X(o.x); o.z = Z(o.z); } for (const k in o) gez(o[k], d + 1); };

export function eskiKaydiTasi(k) {
  if (!k || k.dunya === 2) return k; k.dunya = 2;
  gez(k, 0); cift(k.yikik, 0, 1); cift(k.enkaz?.L, 0, 1); cift(k.araclar?.a, 2, 3); cift(k.zirhli?.k, 1, 2); cift(k.nukleer?.r, 0, 1); k.kuru = null; if (k.hava?.k) cift([k.hava.k], 0, 2);
  return k;
}

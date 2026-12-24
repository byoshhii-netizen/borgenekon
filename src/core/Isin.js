/* ============================================================
   BORGENEKON — hızlı ışın testi
   Her mermi, arazinin 80 bin ve yapıların on binlerce üçgenini
   tek tek deniyordu: atış başına ~12 ms. Seri ateşte oyunun
   kasmasının asıl sebebi buydu. Büyük ağlara sınır kutusu ağacı
   (BVH) kurulur; aynı atış ~0,1 ms sürer.
   ============================================================ */

import * as THREE from 'three';

const YAPRAK = 8;

class Agac {
  constructor(geo) {
    const p = geo.attributes.position, ix = geo.index, n = (ix ? ix.count : p.count) / 3 | 0;
    const uc = this.uc = new Float32Array(n * 9), or = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) {
      const k = ix ? ix.getX(i) : i;
      uc[i * 3] = p.getX(k); uc[i * 3 + 1] = p.getY(k); uc[i * 3 + 2] = p.getZ(k);
    }
    for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) or[i * 3 + e] = (uc[i * 9 + e] + uc[i * 9 + 3 + e] + uc[i * 9 + 6 + e]) / 3;
    const sira = this.sira = Uint32Array.from({ length: n }, (_, i) => i);
    this.kutu = []; this.bilgi = [];                 // düğüm: kutu 6 sayı, bilgi [bas, adet] ya da [-sag, 0]
    const kur = (b, s) => {
      const d = this.bilgi.length / 2, k = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let i = b; i < s; i++) for (let v = 0; v < 9; v++) {
        const x = uc[sira[i] * 9 + v], e = v % 3;
        if (x < k[e]) k[e] = x; if (x > k[e + 3]) k[e + 3] = x;
      }
      this.kutu.push(...k); this.bilgi.push(b, s - b);
      if (s - b <= YAPRAK) return;
      let e = 0; for (let j = 1; j < 3; j++) if (k[j + 3] - k[j] > k[e + 3] - k[e]) e = j;
      const orta = (b + s) >> 1;
      sira.subarray(b, s).sort((x, y) => or[x * 3 + e] - or[y * 3 + e]);
      kur(b, orta);
      const sag = this.bilgi.length / 2;
      kur(orta, s);
      this.bilgi[d * 2] = sag; this.bilgi[d * 2 + 1] = 0;
    };
    kur(0, n);
    this.kutu = Float32Array.from(this.kutu); this.bilgi = Uint32Array.from(this.bilgi);
    this.yigin = new Uint32Array(64);
  }

  /** En yakın isabet: {t, u} ya da null. */
  ara(o, d, enUzak, ciftYuz) {
    const { kutu: K, bilgi: I, uc: U, sira, yigin: Y } = this;
    const ix = 1 / d.x, iy = 1 / d.y, iz = 1 / d.z;
    let en = enUzak, bul = -1, n = 1;
    Y[0] = 0;
    while (n > 0) {
      const g = Y[--n], k = g * 6;
      let a = (K[k] - o.x) * ix, b = (K[k + 3] - o.x) * ix, t0 = Math.min(a, b), t1 = Math.max(a, b);
      a = (K[k + 1] - o.y) * iy; b = (K[k + 4] - o.y) * iy; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
      a = (K[k + 2] - o.z) * iz; b = (K[k + 5] - o.z) * iz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
      if (t1 < Math.max(t0, 0) || t0 > en) continue;
      const adet = I[g * 2 + 1];
      if (adet === 0) { Y[n++] = g + 1; Y[n++] = I[g * 2]; continue; }
      for (let i = I[g * 2], s = i + adet; i < s; i++) {
        const q = sira[i] * 9;
        const e1x = U[q + 3] - U[q], e1y = U[q + 4] - U[q + 1], e1z = U[q + 5] - U[q + 2];
        const e2x = U[q + 6] - U[q], e2y = U[q + 7] - U[q + 1], e2z = U[q + 8] - U[q + 2];
        const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (ciftYuz ? Math.abs(det) < 1e-12 : det < 1e-12) continue;
        const inv = 1 / det, tx = o.x - U[q], ty = o.y - U[q + 1], tz = o.z - U[q + 2];
        const u = (tx * px + ty * py + tz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const rx = ty * e1z - tz * e1y, ry = tz * e1x - tx * e1z, rz = tx * e1y - ty * e1x;
        const v = (d.x * rx + d.y * ry + d.z * rz) * inv;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * rx + e2y * ry + e2z * rz) * inv;
        if (t > 1e-5 && t < en) { en = t; bul = sira[i]; }
      }
    }
    return bul < 0 ? null : { t: en, u: bul };
  }

  normal(i, h = new THREE.Vector3()) {
    const U = this.uc, q = i * 9;
    const ax = U[q + 3] - U[q], ay = U[q + 4] - U[q + 1], az = U[q + 5] - U[q + 2];
    const bx = U[q + 6] - U[q], by = U[q + 7] - U[q + 1], bz = U[q + 8] - U[q + 2];
    return h.set(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx).normalize();
  }
}

const TERS = new THREE.Matrix4(), ISIN = new THREE.Ray();

/** Hareketsiz, büyük bir ağın ışın testini hızlandırır. */
export function hizliIsin(ag, esik = 60) {
  if (!ag.isMesh || ag.isInstancedMesh || ag.isSkinnedMesh || Array.isArray(ag.material)) return;
  const g = ag.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3;
  if (n < esik || ag.raycast !== THREE.Mesh.prototype.raycast) return;
  let agac = null;
  ag.raycast = function (isin, sonuc) {
    agac ??= new Agac(this.geometry);
    TERS.copy(this.matrixWorld).invert();
    ISIN.copy(isin.ray).applyMatrix4(TERS);
    /* yapılar ölçeksizdir: yerel t = dünya mesafesi */
    const v = agac.ara(ISIN.origin, ISIN.direction, isin.far, this.material.side === THREE.DoubleSide);
    if (!v) return;
    const nokta = ISIN.at(v.t, new THREE.Vector3()).applyMatrix4(this.matrixWorld);
    const distance = isin.ray.origin.distanceTo(nokta);
    if (distance < isin.near || distance > isin.far) return;
    sonuc.push({ distance, point: nokta, object: this, face: { normal: agac.normal(v.u) } });
  };
}

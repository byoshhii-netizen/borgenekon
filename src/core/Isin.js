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
    /* Köşeler kopyalanmaz, geometrinin kendi dizisinden okunur
       (1,7 milyon üçgende 60 MB fark ediyor). */
    const uc = new Float32Array(n * 9), or = new Float32Array(n * 3);
    let P = p.array;
    if (p.isInterleavedBufferAttribute || !(P instanceof Float32Array)) { P = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); } }
    this.P = P; this.X = ix ? ix.array : null;
    for (let i = 0; i < n * 3; i++) {
      const k = (ix ? ix.array[i] : i) * 3;
      uc[i * 3] = P[k]; uc[i * 3 + 1] = P[k + 1]; uc[i * 3 + 2] = P[k + 2];
    }
    for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) or[i * 3 + e] = (uc[i * 9 + e] + uc[i * 9 + 3 + e] + uc[i * 9 + 6 + e]) / 3;
    /* Kurulum: üçgenler, kutunun uzun ekseninde ORTADAN ikiye ayrılır.
       Sıralama yapılmaz; 95 bin üçgenlik bir dükkân içi birkaç
       milisaniyede kurulur (sıralayan sürüm yarım saniye donduruyordu). */
    const sira = this.sira = new Uint32Array(n); for (let i = 0; i < n; i++) sira[i] = i;
    const enCok = Math.max(1, 2 * n), K = new Float32Array(enCok * 6), I = new Uint32Array(enCok * 2);
    let say = 0;
    const kur = (b, s, derin) => {
      const d = say++;
      let ax = Infinity, ay = Infinity, az = Infinity, bx = -Infinity, by = -Infinity, bz = -Infinity;
      for (let i = b; i < s; i++) {
        const q = sira[i] * 9;
        for (let v = q; v < q + 9; v += 3) {
          const x = uc[v], y = uc[v + 1], z = uc[v + 2];
          if (x < ax) ax = x; if (x > bx) bx = x; if (y < ay) ay = y; if (y > by) by = y; if (z < az) az = z; if (z > bz) bz = z;
        }
      }
      K[d * 6] = ax; K[d * 6 + 1] = ay; K[d * 6 + 2] = az; K[d * 6 + 3] = bx; K[d * 6 + 4] = by; K[d * 6 + 5] = bz;
      I[d * 2] = b; I[d * 2 + 1] = s - b;
      if (s - b <= YAPRAK || derin > 44) return;
      const gx = bx - ax, gy = by - ay, gz = bz - az, e = gx > gy && gx > gz ? 0 : gy > gz ? 1 : 2;
      const kes = e === 0 ? (ax + bx) / 2 : e === 1 ? (ay + by) / 2 : (az + bz) / 2;
      let l = b, r = s - 1;
      while (l <= r) { if (or[sira[l] * 3 + e] < kes) l++; else { const t = sira[l]; sira[l] = sira[r]; sira[r--] = t; } }
      if (l === b || l === s) l = (b + s) >> 1;        // hepsi aynı yarıda: eşit böl
      kur(b, l, derin + 1);
      const sag = say;
      kur(l, s, derin + 1);
      I[d * 2] = sag; I[d * 2 + 1] = 0;
    };
    kur(0, n, 0);
    this.kutu = K.slice(0, say * 6); this.bilgi = I.slice(0, say * 2);
    this.yigin = new Uint32Array(128);
  }

  /** En yakın isabet: {t, u} ya da null. */
  ara(o, d, enUzak, ciftYuz) {
    const { kutu: K, bilgi: I, P, X, sira, yigin: Y } = this;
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
        const q = sira[i] * 3, A = (X ? X[q] : q) * 3, B = (X ? X[q + 1] : q + 1) * 3, C = (X ? X[q + 2] : q + 2) * 3;
        const e1x = P[B] - P[A], e1y = P[B + 1] - P[A + 1], e1z = P[B + 2] - P[A + 2];
        const e2x = P[C] - P[A], e2y = P[C + 1] - P[A + 1], e2z = P[C + 2] - P[A + 2];
        const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (ciftYuz ? Math.abs(det) < 1e-12 : det < 1e-12) continue;
        const inv = 1 / det, tx = o.x - P[A], ty = o.y - P[A + 1], tz = o.z - P[A + 2];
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
    const { P, X } = this, q = i * 3, A = (X ? X[q] : q) * 3, B = (X ? X[q + 1] : q + 1) * 3, C = (X ? X[q + 2] : q + 2) * 3;
    const ax = P[B] - P[A], ay = P[B + 1] - P[A + 1], az = P[B + 2] - P[A + 2];
    const bx = P[C] - P[A], by = P[C + 1] - P[A + 1], bz = P[C + 2] - P[A + 2];
    return h.set(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx).normalize();
  }
}

const TERS = new THREE.Matrix4(), ISIN = new THREE.Ray(), KURE = new THREE.Sphere();

/** Hareketsiz, büyük bir ağın ışın testini hızlandırır. */
export function hizliIsin(ag, esik = 60) {
  if (!ag.isMesh || ag.isInstancedMesh || ag.isSkinnedMesh || Array.isArray(ag.material)) return;
  const g = ag.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3;
  if (n < esik || ag.raycast !== THREE.Mesh.prototype.raycast) return;
  let agac = null;
  g.boundingSphere ?? g.computeBoundingSphere();
  /** Yükleme ekranında önceden kurmak için. */
  ag.userData.isinHazirla = () => { agac ??= new Agac(ag.geometry); };
  ag.raycast = function (isin, sonuc) {
    /* Işının yanından bile geçmediği ağ için ağaç kurulmaz; görünmeyen
       (uzak dükkânın) içi mermi durdurmaz, dış duvarı zaten durdurur. */
    KURE.copy(this.geometry.boundingSphere).applyMatrix4(this.matrixWorld);
    if (!isin.ray.intersectsSphere(KURE)) return;
    for (let q = this; q; q = q.parent) if (!q.visible) return;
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

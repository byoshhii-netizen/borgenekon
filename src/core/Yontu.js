/* ============================================================
   BORGENEKON — yontu (SDF modelleme)

   Kutu ve silindirleri yan yana dizmek yerine gövdeler işaretli
   uzaklık alanı (SDF) olarak tarif edilir; parçalar birbirine
   yumuşakça kaynar, sonuç tek bir pürüzsüz yüzey ağına çevrilir.
   Kumaş kırışığı, kas geçişi, teçhizatın gövdeye oturması buradan
   gelir. Yöntem "Sahte Yüzler"deki gövde atölyesinden uyarlandı,
   parçalar ve ölçüler Borgenekon iskeletine göre yeniden yazıldı.

   Bir ağ bir kez üretilir ve bütün karakterlerce paylaşılır.
   ============================================================ */

const { sqrt, abs, min, max, sin, exp, hypot, floor, ceil } = Math;
export const sik = (x, a, b) => (x < a ? a : x > b ? b : x);
export const yumusak = (a, b, x) => { const t = sik((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------------- ilkeller: f(x,y,z) -> uzaklık ---------------- */
export const S = {
  elips: (x, y, z, rx, ry, rz) => {
    const ex = 1 / (rx * rx), ey = 1 / (ry * ry), ez = 1 / (rz * rz), r = min(rx, ry, rz);
    return (a, b, c) => {
      a -= x; b -= y; c -= z;
      const k1 = sqrt(a * a * ex * ex + b * b * ey * ey + c * c * ez * ez);
      if (k1 < 1e-9) return -r;
      const k0 = sqrt(a * a * ex + b * b * ey + c * c * ez);
      return k0 * (k0 - 1) / k1;
    };
  },
  kapsul: (ax, ay, az, bx, by, bz, r1, r2 = r1) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = 1 / (dx * dx + dy * dy + dz * dz);
    return (a, b, c) => {
      const px = a - ax, py = b - ay, pz = c - az;
      const t = sik((px * dx + py * dy + pz * dz) * l, 0, 1);
      const qx = px - t * dx, qy = py - t * dy, qz = pz - t * dz;
      return sqrt(qx * qx + qy * qy + qz * qz) - (r1 + (r2 - r1) * t);
    };
  },
  kutu: (x, y, z, hx, hy, hz, r = 0.005) => (a, b, c) => {
    const qx = abs(a - x) - hx + r, qy = abs(b - y) - hy + r, qz = abs(c - z) - hz + r;
    const mx = max(qx, 0), my = max(qy, 0), mz = max(qz, 0);
    return sqrt(mx * mx + my * my + mz * mz) + min(max(qx, qy, qz), 0) - r;
  },
  /** y eksenli eliptik bant: kemer, yaka, etek. */
  bant: (x, y, z, rx, rz, h, r = 0.006) => (a, b, c) => {
    a -= x; c -= z;
    const k0 = hypot(a / rx, c / rz), k1 = hypot(a / (rx * rx), c / (rz * rz));
    const d = k1 < 1e-9 ? -min(rx, rz) : k0 * (k0 - 1) / k1, q = abs(b - y) - h;
    return min(max(d, q), 0) + hypot(max(d, 0), max(q, 0)) - r;
  },
  /** f alanını (x,y,z) çevresinde X ve Z eksenlerinde yatırır. */
  don: (f, x, y, z, rx, rz = 0) => {
    const cx = Math.cos(-rx), sx = sin(-rx), cz = Math.cos(-rz), sz = sin(-rz);
    return (a, b, c) => {
      a -= x; b -= y; c -= z;
      const b1 = b * cx - c * sx, c1 = b * sx + c * cx;
      return f(a * cz - b1 * sz + x, a * sz + b1 * cz + y, c1 + z);
    };
  },
  /** Kumaş kırışığı: alanı düzensiz dalgalarla oynatır. */
  kirisik: (f, g, s) => (a, b, c) => f(a, b, c)
    + g * sin(b * s + sin(a * 34 + c * 21) * 1.7) * sin(a * 23 - c * 27 + 1.3)
};

/**
 * Parça listesini yüzey ağına çevirir (surface nets).
 * parca: {f, k: kaynaşma payı, b: bölge no, oy: oyma mı}
 * @returns {{pos,nor,bol,ao,ind}}
 */
export function yont(p, [x0, y0, z0, x1, y1, z1], h, oyna = 0.5) {
  /* Kaba hücrelerde yüzey kutunun kenarına değip açılmasın. */
  x0 -= h * 1.5; y0 -= h * 1.5; z0 -= h * 1.5; x1 += h * 1.5; y1 += h * 1.5; z1 += h * 1.5;
  const nx = ceil((x1 - x0) / h) + 1, ny = ceil((y1 - y0) / h) + 1, nz = ceil((z1 - z0) / h) + 1;
  const nxy = nx * ny;
  let L = p;
  const alan = (a, b, c) => {
    let d = 1e3;
    for (let i = 0; i < L.length; i++) {
      const q = L[i], k = q.k, e = q.f(a, b, c);
      if (q.oy) { const w = max(k - abs(d + e), 0) / k; d = max(d, -e) + w * w * k * 0.25; }
      else if (e < d + k) { const w = max(k - abs(d - e), 0) / k; d = min(d, e) - w * w * k * 0.25; }
    }
    return d;
  };
  /* Blok ayıklama: her blokta yalnız yakındaki parçalar hesaplanır. */
  const B = 4, bx = ceil(nx / B), by = ceil(ny / B), blok = new Array(bx * by * ceil(nz / B));
  const v = new Float32Array(nxy * nz), yari = h * B * 0.87;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const cx = x0 + (i + 1.5) * h, cy = y0 + (j + 1.5) * h, cz = z0 + (k + 1.5) * h;
    L = p;
    const d = alan(cx, cy, cz), bos = abs(d) > h * B * 1.7;
    if (!bos) {
      L = p.filter((q) => q.f(cx, cy, cz) < abs(d) + yari * 2.6 + q.k);
      blok[i / B + bx * (j / B + by * (k / B))] = L;
    }
    const ke = min(k + B, nz), je = min(j + B, ny), ie = min(i + B, nx);
    for (let c = k; c < ke; c++) for (let b = j; b < je; b++) for (let a = i; a < ie; a++) {
      v[a + nx * b + nxy * c] = bos ? d : alan(x0 + a * h, y0 + b * h, z0 + c * h);
    }
  }

  const no = new Int32Array(nxy * nz).fill(-1), P = [], ind = [], kose = new Float64Array(8);
  const KX = [0, 1, 0, 1, 0, 1, 0, 1], KY = [0, 0, 1, 1, 0, 0, 1, 1], KZ = [0, 0, 0, 0, 1, 1, 1, 1];
  const AD = KX.map((_, q) => KX[q] + KY[q] * nx + KZ[q] * nxy);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const t0 = i + nx * j + nxy * k;
    let m = 0;
    for (let q = 0; q < 8; q++) if (v[t0 + AD[q]] < 0) m |= 1 << q;
    if (m === 0 || m === 255) continue;
    for (let q = 0; q < 8; q++) kose[q] = v[t0 + AD[q]];
    let n = 0, sx = 0, sy = 0, sz = 0;
    for (let a = 0; a < 8; a++) for (let e = 0; e < 3; e++) {
      const b = a | (1 << e);
      if (b === a || ((m >> a & 1) === (m >> b & 1))) continue;
      const t = kose[a] / (kose[a] - kose[b]);
      sx += KX[a] + (e === 0 ? t : 0); sy += KY[a] + (e === 1 ? t : 0); sz += KZ[a] + (e === 2 ? t : 0);
      n++;
    }
    no[t0] = P.length / 3;
    P.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
  }
  const dort = (a, b, c, d, t) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (t) ind.push(a, c, b, a, d, c); else ind.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const t = i + nx * j + nxy * k, o = v[t] < 0;
    if (o !== v[t + 1] < 0) dort(no[t], no[t - nx], no[t - nx - nxy], no[t - nxy], !o);
    if (o !== v[t + nx] < 0) dort(no[t], no[t - nxy], no[t - nxy - 1], no[t - 1], !o);
    if (o !== v[t + nxy] < 0) dort(no[t], no[t - 1], no[t - 1 - nx], no[t - nx], !o);
  }

  const N = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(N * 3);
  const bol = new Uint8Array(N), ao = new Float32Array(N), e = h * 0.35;
  for (let i = 0; i < N; i++) {
    let a = pos[i * 3], b = pos[i * 3 + 1], c = pos[i * 3 + 2];
    L = blok[floor((a - x0) / h / B) + bx * (floor((b - y0) / h / B) + by * floor((c - z0) / h / B))] ?? p;
    const k1 = alan(a + e, b - e, c - e), k2 = alan(a - e, b - e, c + e);
    const k3 = alan(a - e, b + e, c - e), k4 = alan(a + e, b + e, c + e);
    let gx = k1 - k2 - k3 + k4, gy = -k1 - k2 + k3 + k4, gz = -k1 + k2 - k3 + k4;
    const gl = hypot(gx, gy, gz) || 1;
    gx /= gl; gy /= gl; gz /= gl;
    const kd = sik((k1 + k2 + k3 + k4) / 4, -h * oyna, h * oyna);
    a -= gx * kd; b -= gy * kd; c -= gz * kd;
    pos[i * 3] = a; pos[i * 3 + 1] = b; pos[i * 3 + 2] = c;
    nor[i * 3] = gx; nor[i * 3 + 1] = gy; nor[i * 3 + 2] = gz;
    let en = 1e9;
    for (let q = 0; q < L.length; q++) {
      if (L[q].oy) continue;
      const d = L[q].f(a, b, c) - (L[q].on ?? 0);
      if (d < en) { en = d; bol[i] = L[q].b; }
    }
    /* Oyuk kararması: alan normal boyunca ne kadar açılıyor? */
    L = p;
    ao[i] = 0.42 + 0.58 * sik(alan(a + gx * 0.035, b + gy * 0.035, c + gz * 0.035) / 0.033, 0, 1);
  }
  return { pos, nor, bol, ao, ind: new Uint32Array(ind) };
}

/** X'te aynalar; sarım yönünü düzeltir. */
export function aynala(m) {
  const pos = m.pos.slice(), nor = m.nor.slice(), ind = m.ind.slice();
  for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]; nor[i] = -nor[i]; }
  for (let i = 0; i < ind.length; i += 3) { const t = ind[i]; ind[i] = ind[i + 1]; ind[i + 1] = t; }
  return { ...m, pos, nor, ind };
}

/** Hazır three geometrisini aynı biçime sokar (göz, kaş, anten...). */
export function parca(geo, b, matris = null) {
  const g = geo.clone();
  if (matris) g.applyMatrix4(matris);
  const n = g.attributes.position.count;
  return {
    pos: new Float32Array(g.attributes.position.array), nor: new Float32Array(g.attributes.normal.array),
    bol: new Uint8Array(n).fill(b), ao: new Float32Array(n).fill(1),
    ind: g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i)
  };
}

/* ============================================================
   Kurucu.js — TOPLU GEOMETRİ KURUCUSU

   Eskiden her kutu ayrı bir Mesh olarak yaratılıyor, sonra
   birleştiriliyordu: binlerce geçici nesne, malzeme ve kopya.
   Kurucu parçaları DOĞRUDAN tek tamponlara yazar; malzeme başına
   bir ağ çıkar. Renk köşelere işlenir, böylece yüzlerce farklı
   renkte parça tek malzemeyi ve tek çizim çağrısını paylaşır.

   Yerel dönüşüm yığını (it / cek) sayesinde bir oda, bir raf, bir
   araba kendi yerel koordinatında tarif edilir.
   ============================================================ */

import * as THREE from 'three';

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3();
const RENK_ONBELLEK = new Map();
/** Onaltılık renk -> doğrusal [r,g,b] */
export function renkAl(h) {
  let r = RENK_ONBELLEK.get(h);
  if (!r) { _c.setHex(h); r = [_c.r, _c.g, _c.b]; RENK_ONBELLEK.set(h, r); }
  return r;
}

/** Yer değiştirme + dönüş (YXZ) + ölçek matrisi */
export const yerlestir = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, o = 1) =>
  new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')),
    typeof o === 'number' ? _s.set(o, o, o) : _s.set(...o));

/* Kutu yüzleri: normal, dört köşe (işaretler), uv eksenleri */
const YUZ = [
  { ad: 'sag', n: [1, 0, 0], k: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { ad: 'sol', n: [-1, 0, 0], k: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
  { ad: 'ust', n: [0, 1, 0], k: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { ad: 'alt', n: [0, -1, 0], k: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
  { ad: 'on', n: [0, 0, 1], k: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { ad: 'arka', n: [0, 0, -1], k: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] }
];
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];

class Kume {
  constructor() { this.n = 0; this.b = 256; this.pos = new Float32Array(768); this.nor = new Float32Array(768); this.col = new Float32Array(768); this.uv = new Float32Array(512); this.alf = new Uint8Array(256); this.ind = []; }
  yer(ek) {
    if (this.n + ek <= this.b) return;
    while (this.n + ek > this.b) this.b *= 2;
    const al = new Uint8Array(this.b); al.set(this.alf.subarray(0, this.n)); this.alf = al;
    for (const [k, w] of [['pos', 3], ['nor', 3], ['col', 3], ['uv', 2]]) { const y = new Float32Array(this.b * w); y.set(this[k].subarray(0, this.n * w)); this[k] = y; }
  }
}

export class Kurucu {
  /**
   * @param {object|null} katmanlar yüzey adı -> köşe alfa baytı. Verilirse
   *        o adla eklenen her parça tek 'yuzey' ağına yazılır; dokusunu
   *        gölgelendirici bu bayttan seçer (bkz. world/YapiMalzeme.js).
   */
  constructor(katmanlar = null) {
    this.katmanlar = katmanlar;
    this._alfa = 255;
    this.kumeler = new Map();
    this.m = new THREE.Matrix4();
    this._yigin = [];
  }

  /* ---------------- dönüşüm yığını ---------------- */
  it(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, o = 1) {
    this._yigin.push(this.m.clone());
    this.m.multiply(yerlestir(x, y, z, ry, rx, rz, o));
    return this;
  }
  itM(matris) { this._yigin.push(this.m.clone()); this.m.multiply(matris); return this; }
  cek() { this.m.copy(this._yigin.pop()); return this; }
  /** Yerel noktayı kök uzayına taşır. */
  nokta(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }

  _kume(mal, alfa) {
    const kt = this.katmanlar?.[mal];
    if (kt !== undefined) { mal = 'yuzey'; this._alfa = kt; } else this._alfa = alfa === undefined ? 255 : Math.round(alfa * 255);
    let k = this.kumeler.get(mal); if (!k) this.kumeler.set(mal, k = new Kume());
    return k;
  }

  /**
   * Kutu. Merkez (x,y,z), tam ölçüler (g,h,d).
   * ek: {ry, rx, rz, atla: 'alt,ust', dip: alt köşe karartması, tepe: üst karartma, daralt,
   *      yuz: {arka: renk}: tek yüze ayrı renk, kat: {arka: 'karo'}: tek yüze ayrı doku, alfa}
   */
  kutu(g, h, d, x, y, z, mal, renk = 0xffffff, ek = null) {
    if (g <= 0.0005 || h <= 0.0005 || d <= 0.0005) return this;
    const k = this._kume(mal, ek?.alfa), kAlfa = this._alfa; k.yer(24);
    let M = this.m;
    if (ek && (ek.ry || ek.rx || ek.rz)) M = _m.multiplyMatrices(this.m, yerlestir(x, y, z, ek.ry ?? 0, ek.rx ?? 0, ek.rz ?? 0));
    else M = _m.copy(this.m).multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    const e = M.elements, c0 = renkAl(renk), atla = ek?.atla ?? '', dip = ek?.dip ?? 1, tepe = ek?.tepe ?? 1, dr = ek?.daralt ?? 0;
    for (const f of YUZ) {
      if (atla && atla.includes(f.ad)) continue;
      const [nx, ny, nz] = f.n;
      let ax = e[0] * nx + e[4] * ny + e[8] * nz, ay = e[1] * nx + e[5] * ny + e[9] * nz, az = e[2] * nx + e[6] * ny + e[10] * nz;
      const l = 1 / (Math.hypot(ax, ay, az) || 1); ax *= l; ay *= l; az *= l;
      const n0 = k.n, c = ek?.yuz?.[f.ad] !== undefined ? renkAl(ek.yuz[f.ad]) : c0;
      const af = ek?.kat?.[f.ad] !== undefined ? this.katmanlar[ek.kat[f.ad]] : kAlfa;
      for (let i = 0; i < 4; i++) {
        const [sx, sy, sz] = f.k[i], w = sy > 0 ? 1 - dr : 1;
        const px = sx * g * 0.5 * w, py = sy * h * 0.5, pz = sz * d * 0.5 * w, o = k.n * 3;
        k.pos[o] = e[0] * px + e[4] * py + e[8] * pz + e[12];
        k.pos[o + 1] = e[1] * px + e[5] * py + e[9] * pz + e[13];
        k.pos[o + 2] = e[2] * px + e[6] * py + e[10] * pz + e[14];
        k.nor[o] = ax; k.nor[o + 1] = ay; k.nor[o + 2] = az;
        const t = sy > 0 ? tepe : dip;
        k.col[o] = c[0] * t; k.col[o + 1] = c[1] * t; k.col[o + 2] = c[2] * t;
        k.uv[k.n * 2] = UV[i][0]; k.uv[k.n * 2 + 1] = UV[i][1];
        k.alf[k.n] = af;
        k.n++;
      }
      k.ind.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3);
    }
    return this;
  }

  /**
   * Hazır BufferGeometry ekler. renk: sayı ya da
   * (x,y,z,nx,ny,nz) => [r,g,b] (yerel koordinat, doğrusal).
   */
  ekle(geo, mal, renk = 0xffffff, matris = null, alfa) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color, n = P.count;
    const k = this._kume(mal, alfa); k.yer(n);
    const M = matris ? _m.multiplyMatrices(this.m, matris) : _m.copy(this.m), e = M.elements;
    const nm = new THREE.Matrix3().getNormalMatrix(M).elements, f = typeof renk === 'function', c = f ? null : renkAl(renk), n0 = k.n;
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = N.getX(i), b = N.getY(i), d = N.getZ(i), o = k.n * 3;
      k.pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; k.pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; k.pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const ax = nm[0] * a + nm[3] * b + nm[6] * d, ay = nm[1] * a + nm[4] * b + nm[7] * d, az = nm[2] * a + nm[5] * b + nm[8] * d, l = 1 / (Math.hypot(ax, ay, az) || 1);
      k.nor[o] = ax * l; k.nor[o + 1] = ay * l; k.nor[o + 2] = az * l;
      const q = f ? renk(x, y, z, a, b, d) : c, cr = C ? C.getX(i) : 1, cg = C ? C.getY(i) : 1, cb = C ? C.getZ(i) : 1;
      k.col[o] = q[0] * cr; k.col[o + 1] = q[1] * cg; k.col[o + 2] = q[2] * cb;
      if (U) { k.uv[k.n * 2] = U.getX(i); k.uv[k.n * 2 + 1] = U.getY(i); }
      k.alf[k.n] = this._alfa;
      k.n++;
    }
    /* ters çevrilmiş (aynalanmış) dönüşümde sarım yönü düzeltilir */
    const ters = M.determinant() < 0, I = geo.index;
    const say = I ? I.count : n;
    for (let i = 0; i < say; i += 3) {
      const a = n0 + (I ? I.getX(i) : i), b = n0 + (I ? I.getX(i + 1) : i + 1), d = n0 + (I ? I.getX(i + 2) : i + 2);
      if (ters) k.ind.push(a, d, b); else k.ind.push(a, b, d);
    }
    return this;
  }

  /* ---------------- ilkeller ---------------- */
  /** Dünyada küçük çaplı parçaya fazla kenar verilmez: kapı kolu,
   *  meyve, bardak birkaç pikseldir ama kasabada binlercedir. */
  _kenar(s, r) { return this.katmanlar ? Math.min(s, r < 0.018 ? 5 : r < 0.045 ? 6 : r < 0.08 ? 8 : r < 0.16 ? 10 : 24) : s; }
  silindir(r1, r2, h, x, y, z, mal, renk, { rx = 0, ry = 0, rz = 0, s = 12, acik = false } = {}) {
    return this.ekle(silGeo(r1, r2, h, this._kenar(s, Math.max(r1, r2)), acik), mal, renk, yerlestir(x, y, z, ry, rx, rz));
  }
  kure(r, x, y, z, mal, renk, { o = [1, 1, 1], s = 12, ry = 0, rx = 0, rz = 0 } = {}) {
    return this.ekle(kureGeo(this._kenar(s, r * Math.max(...o) * 0.8)), mal, renk, yerlestir(x, y, z, ry, rx, rz, [r * o[0], r * o[1], r * o[2]]));
  }
  /** p: [[yarıçap, y], ...] */
  torna(p, x, y, z, mal, renk, { s = 18, rx = 0, ry = 0, rz = 0, o = 1 } = {}) {
    return this.ekle(new THREE.LatheGeometry(p.map(([r, h]) => new THREE.Vector2(r, h)), this._kenar(s, Math.max(...p.map((q) => q[0])) * (o[0] ?? o))), mal, renk, yerlestir(x, y, z, ry, rx, rz, o));
  }
  simit(R, r, x, y, z, mal, renk, { rx = 0, ry = 0, rz = 0, s = 18, k = 6, yay = Math.PI * 2 } = {}) {
    return this.ekle(new THREE.TorusGeometry(R, r, this.katmanlar && r < 0.02 ? Math.min(k, 4) : k, this._kenar(s, R), yay), mal, renk, yerlestir(x, y, z, ry, rx, rz));
  }
  /** İki nokta arası çubuk. */
  cubuk(a, b, r, mal, renk, { s = 6, r2 = r } = {}) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length();
    if (l < 1e-5) return this;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().divideScalar(l));
    return this.ekle(silGeo(r2, r, l, this._kenar(s, Math.max(r, r2)), false), mal, renk, new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), q, new THREE.Vector3(1, 1, 1)));
  }
  boru(noktalar, r, mal, renk, { s = 6, n = noktalar.length * 5, kapali = false } = {}) {
    const e = new THREE.CatmullRomCurve3(noktalar.map((p) => new THREE.Vector3(...p)), kapali);
    return this.ekle(new THREE.TubeGeometry(e, n, r, s, kapali), mal, renk);
  }
  /** XY düzleminde çokgen, Z boyunca d kalınlık (ortalı). */
  profil(nk, d, x, y, z, mal, renk, { rx = 0, ry = 0, rz = 0, delikler = [] } = {}) {
    const s = new THREE.Shape(nk.map(([a, b]) => new THREE.Vector2(a, b)));
    for (const q of delikler) s.holes.push(new THREE.Path(q.map(([a, b]) => new THREE.Vector2(a, b))));
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
    return this.ekle(g, mal, renk, yerlestir(x, y, z, ry, rx, rz));
  }
  /** Düz yüzey: g x h, +Z'ye bakar. uv: [u0,v0,u1,v1] atlas dilimi. */
  yaprak(g, h, x, y, z, mal, renk = 0xffffff, { rx = 0, ry = 0, rz = 0, uv = null, alfa } = {}) {
    const p = new THREE.PlaneGeometry(g, h);
    if (uv) { const u = p.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, uv[0] + u.getX(i) * (uv[2] - uv[0]), uv[1] + u.getY(i) * (uv[3] - uv[1])); }
    return this.ekle(p, mal, renk, yerlestir(x, y, z, ry, rx, rz), alfa);
  }
  loft(kesitler, mal, renk, ayar) { return this.ekle(loftGeo(kesitler, ayar), mal, renk); }
  kanat(kok, uc, mal, renk, ayar) { return this.ekle(kanatGeo(kok, uc, ayar), mal, renk); }

  /** Bütün parçaları matrisle dönüştürüp başka bir kurucuya ekler. */
  aktar(hedef, matris) {
    const e = matris.elements;                       // yalnız dönüş + taşıma
    for (const [mal, k] of this.kumeler) {
      if (!k.n) continue;
      let h = hedef.kumeler.get(mal); if (!h) hedef.kumeler.set(mal, h = new Kume());
      h.yer(k.n); const n0 = h.n;
      for (let i = 0; i < k.n; i++) {
        const o = i * 3, q = (n0 + i) * 3;
        for (const [d, w] of [['pos', 1], ['nor', 0]]) { const x = k[d][o], y = k[d][o + 1], z = k[d][o + 2]; for (let c = 0; c < 3; c++) h[d][q + c] = e[c] * x + e[4 + c] * y + e[8 + c] * z + e[12 + c] * w; }
        h.col[q] = k.col[o]; h.col[q + 1] = k.col[o + 1]; h.col[q + 2] = k.col[o + 2];
      }
      h.uv.set(k.uv.subarray(0, k.n * 2), n0 * 2); h.alf.set(k.alf.subarray(0, k.n), n0);
      for (const v of k.ind) h.ind.push(v + n0);
      h.n += k.n;
    }
    this.kumeler.clear();
  }

  ucgenSayisi() { let t = 0; for (const k of this.kumeler.values()) t += k.ind.length / 3; return t; }

  /**
   * Ağları üretir. malzemeler: {anahtar: Material}
   * @returns {THREE.Mesh[]}
   */
  bitir(ebeveyn, malzemeler, { golge = true, golgeAl = true, ad = 'kurucu', golgesiz = [] } = {}) {
    const L = [];
    for (const [anahtar, k] of this.kumeler) {
      if (!k.n) continue;
      const mal = malzemeler[anahtar];
      if (!mal) { console.warn('[kurucu] malzeme yok:', anahtar); continue; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(k.pos.slice(0, k.n * 3), 3));
      /* normal ve renk 8 bit yeter: bellek ve köşe okuma yükü yarıya iner */
      const nb = new Int8Array(k.n * 4), cb = new Uint8Array(k.n * 4);
      for (let i = 0; i < k.n; i++) {
        for (let q = 0; q < 3; q++) {
          nb[i * 4 + q] = Math.round(Math.max(-1, Math.min(1, k.nor[i * 3 + q])) * 127);
          /* karekök kodlama: koyu renklerde basamaklanma olmasın */
          cb[i * 4 + q] = Math.round(Math.sqrt(Math.max(0, Math.min(1, k.col[i * 3 + q]))) * 255);
        }
        cb[i * 4 + 3] = k.alf[i];
      }
      g.setAttribute('normal', new THREE.BufferAttribute(nb, 4, true));
      g.setAttribute('color', new THREE.BufferAttribute(cb, 4, true));
      if (mal.map || mal.emissiveMap || mal.userData.uvGerek) g.setAttribute('uv', new THREE.BufferAttribute(k.uv.slice(0, k.n * 2), 2));
      g.setIndex(k.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(k.ind), 1) : new THREE.BufferAttribute(new Uint16Array(k.ind), 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      const ag = new THREE.Mesh(g, mal);
      ag.name = ad + '-' + anahtar;
      ag.castShadow = golge && !mal.transparent && !golgesiz.includes(anahtar);
      ag.receiveShadow = golgeAl && !mal.isMeshBasicMaterial;
      ag.userData.birlestirme = false; ag.userData.golgeKorumali = ag.castShadow;
      ag.matrixAutoUpdate = false; ag.updateMatrix();
      ebeveyn.add(ag); L.push(ag);
    }
    this.kumeler.clear();
    return L;
  }
}

/* ---------------- ortak geometri önbelleği ---------------- */
const GEO = new Map();
const al = (k, f) => { let g = GEO.get(k); if (!g) GEO.set(k, g = f()); return g; };
const silGeo = (a, b, h, s, acik) => al(`s${a.toFixed(4)}|${b.toFixed(4)}|${h.toFixed(4)}|${s}|${acik}`, () => new THREE.CylinderGeometry(a, b, h, s, 1, acik));
const kureGeo = (s) => al('k' + s, () => new THREE.SphereGeometry(1, s, Math.max(5, Math.round(s * 0.65))));
export function kurucuOnbellegiBosalt() { for (const g of GEO.values()) g.dispose(); GEO.clear(); }

/**
 * Kesitlerden gövde (loft). kesit: [x, yMerkez, yarıEn, yukarı, aşağı, üs]
 * üs 2 = elips, büyüdükçe köşeli.
 */
/** ic: yüzler içeri bakar (boğaz, kanal). yar: [x0, x1, en] aralığında ortası açılır (kabinin geçtiği yer). */
export function loftGeo(K, { halka = 28, ara = 5, uc = true, z = 0, acik = null, ic = false, yar = null } = {}) {
  const cr = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  const R = [];
  for (let i = 0; i < K.length - 1; i++) for (let q = 0; q < ara; q++) {
    const t = q / ara, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)];
    R.push([0, 1, 2, 3, 4, 5].map((k) => { const v = cr(a[k] ?? 2.2, b[k] ?? 2.2, c[k] ?? 2.2, d[k] ?? 2.2, t); return k === 1 ? v : k === 0 ? v : Math.max(v, k === 5 ? 1.6 : 0.002); }));
  }
  R.push([0, 1, 2, 3, 4, 5].map((k) => K[K.length - 1][k] ?? 2.2));
  const n = R.length, P = [], U = [], I = [];
  /* acik: [başlangıç açısı, bitiş açısı] — cam gibi yarım kabuklar */
  const a0 = acik ? acik[0] : 0, a1 = acik ? acik[1] : Math.PI * 2, H = acik ? halka + 1 : halka;
  for (const [x, y, w, hu, hd, us] of R) for (let j = 0; j < H; j++) {
    const a = a0 + ((a1 - a0) * j) / halka, c = Math.cos(a), s = Math.sin(a), e = 2 / us;
    P.push(x, y + (s >= 0 ? hu : hd) * Math.sign(s) * Math.pow(Math.abs(s), e), z + w * Math.sign(c) * Math.pow(Math.abs(c), e));
    U.push(j / halka, 0);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < (acik ? halka : halka); j++) {
    const j1 = acik ? j + 1 : (j + 1) % halka, a = i * H + j, b = i * H + j1, c = (i + 1) * H + j, d = (i + 1) * H + j1;
    /* X azalan ya da artan kesitlerde dışa bakan sarım */
    if (K[1][0] > K[0][0]) I.push(a, b, d, a, d, c); else I.push(a, d, b, a, c, d);
  }
  if (uc && !acik) for (const [i, on] of [[0, true], [n - 1, false]]) {
    const m = P.length / 3; P.push(R[i][0], R[i][1], z); U.push(0, 0);
    for (let j = 0; j < halka; j++) { const a = i * H + j, b = i * H + (j + 1) % halka, y = (K[1][0] > K[0][0]) === on; if (y) I.push(m, b, a); else I.push(m, a, b); }
  }
  /* halka açısı +Z'den +Y'ye döner: yukarıdaki sarım içe bakıyordu,
     gövdeler tersyüz görünüyordu. Yüzler dışa çevrilir. */
  if (!ic) for (let i = 0; i < I.length; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; }
  if (yar) {
    const [x0, x1, en] = yar, D = (i) => P[i * 3] > x0 && P[i * 3] < x1, S = (i) => (P[i * 3 + 2] - z < 0 ? -1 : 1), J = [];
    for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; if ((D(a) || D(b) || D(c)) && (S(a) !== S(b) || S(b) !== S(c))) continue; J.push(a, b, c); }
    I.length = 0; for (const v of J) I.push(v); for (let i = 0; i < P.length / 3; i++) if (D(i) && Math.abs(P[i * 3 + 2] - z) < en) P[i * 3 + 2] = z + S(i) * en;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

/**
 * Kanat / dümen: kök ve uç kesiti arasında profil.
 * kesit: {o:[x,y,z] hücum kenarı, c: veter (−X yönü), t: kalınlık, n:[0,1,0] kalınlık yönü}
 */
export function kanatGeo(kok, uc, { n = 9 } = {}) {
  const P = [], I = [], kes = (k) => {
    const N = k.n ?? [0, 1, 0], L = [];
    const h = (t) => k.t * (1.48 * Math.sqrt(t) - 0.63 * t - 1.76 * t * t + 1.42 * t * t * t - 0.51 * t * t * t * t);
    for (let i = 0; i <= n; i++) { const t = Math.pow(i / n, 1.5); L.push([t, h(t)]); }
    for (let i = n - 1; i > 0; i--) { const t = Math.pow(i / n, 1.5); L.push([t, -h(t)]); }
    return L.map(([t, y]) => [k.o[0] - t * k.c + N[0] * y, k.o[1] + N[1] * y, k.o[2] + N[2] * y]);
  };
  const A = kes(kok), B = kes(uc), m = A.length;
  for (const q of [...A, ...B]) P.push(...q);
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; I.push(i, j, m + j, i, m + j, m + i); }
  const o = P.length / 3; P.push(uc.o[0] - uc.c * 0.4, uc.o[1], uc.o[2]);
  for (let i = 0; i < m; i++) I.push(o, m + i, m + (i + 1) % m);
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  /* sarım yönünü işaretli hacimden doğrula */
  let v = 0;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
  }
  if (v < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); }
  g.computeVertexNormals();
  return g;
}

/**
 * Köşe renkli malzeme. Kurucu renkleri karekök kodladığı için
 * gölgelendiricide kareye alınır.
 */
export function kurucuMalzeme(m) {
  const eski = m.onBeforeCompile;
  m.vertexColors = true;
  m.onBeforeCompile = (s, r) => {
    eski?.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR_ALPHA\nvColor.rgb *= vColor.rgb;\n#elif defined(USE_COLOR)\nvColor *= vColor;\n#endif');
  };
  const k = m.customProgramCacheKey?.bind(m);
  const ana = eski && m.customProgramCacheKey ? k() : '';
  m.customProgramCacheKey = () => 'kur' + ana;
  return m;
}

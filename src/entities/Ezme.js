/* ============================================================
   Ezme.js — AĞIR ARACIN ÖNÜNDE KALANLAR

   Tank önündekinin içinden süzülüp geçmez. Engelin boyuna,
   enine, neye benzediğine bakılır, ona göre davranılır:

     devril  ağaç, direk, lamba : dibinden kırılır, gidiş yönüne
                                  yatar, çarpan araç yavaşlar
     duvar   çit, bahçe duvarı  : panel hâlinde öne devrilir
     bduvar  evin duvarı        : gedik açılır, ev güç kaybeder;
                                  üçüncü dördüncü duvarda çöker
     ez      sandık, varil, park etmiş araba : paletin altında
                                  yassılır; hafif araç savurur
     tirman  kaya, basamak, kum torbası : üstünden aşılır
     sert    tank kapanı, sınır duvarı  : durdurur

   Görüntü ayrı model değildir: haritaya gömülü üçgenler yerinden
   sökülür, düşen parçanın kendisi olur. Yeni günde yerine konur.
   ============================================================ */
import * as THREE from 'three';
import { damga } from './Yikim.js';
import { ses } from '../core/Audio.js';
import { STATIK } from '../world/Araclar.js';
import { telKopar, telOnar } from '../world/Teller.js';
import { HAFIF_CIT } from '../world/Dolgu.js';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const M0 = new THREE.Matrix4().makeScale(0, 0, 0), ENCOK = 26, H = 6;
const orta = (k) => (k.mx !== undefined ? [k.mx, k.mz, k.yx, k.yz, k.aciY ?? 0] : [(k.min.x + k.max.x) / 2, (k.min.z + k.max.z) / 2, (k.max.x - k.min.x) / 2, (k.max.z - k.min.z) / 2, 0]);
const guc = (a) => (a.T.tur === 'tank' ? 3 : a.T.d > 5.5 ? 2 : 1);

export class Ezme {
  constructor(filo) { this.f = filo; this.c = filo.c; this.D = filo.D; this.L = []; this.yatan = []; this.dizin = null; this.sira = []; }
  get y() { return this.f.yikim; }

  /* ---------------- örnekli bitki ve kaya dizini ---------------- */
  _dizin() {
    if (this.dizin) return this.dizin; const D = this.dizin = new Map(), M = new THREE.Matrix4(), W = new THREE.Matrix4();
    this.D.kok.traverse((n) => { if (!n.isInstancedMesh || !/^(agac|cali|kaya|yol-kaya)/.test(n.name)) return; n.updateWorldMatrix(true, false); const tur = n.name.startsWith('agac') ? 'agac' : n.name === 'cali' ? 'cali' : 'kaya'; for (let i = 0; i < n.count; i++) { n.getMatrixAt(i, M); const e = W.multiplyMatrices(n.matrixWorld, M).elements, an = Math.floor(e[12] / H) * 4096 + Math.floor(e[14] / H); let l = D.get(an); if (!l) D.set(an, l = []); l.push({ n, i, tur, x: e[12], y: e[13], z: e[14] }); } });
    return D;
  }
  _yakin(x, z, r, tur) { const D = this._dizin(), O = []; for (let a = Math.floor((x - r) / H); a <= Math.floor((x + r) / H); a++) for (let b = Math.floor((z - r) / H); b <= Math.floor((z + r) / H); b++) for (const q of D.get(a * 4096 + b) ?? []) if (q.tur === tur && !q.yok && Math.hypot(q.x - x, q.z - z) < r) O.push(q); return O; }

  /** Çarpışma ızgarasında olmayan alçak tel çitler. */
  _hafifYakin(x, z) { let G = this._hafif; if (!G || G.n !== HAFIF_CIT.length) { G = this._hafif = new Map(); G.n = HAFIF_CIT.length; for (const k of HAFIF_CIT) { const an = Math.floor((k.min.x + k.max.x) / 24) * 4096 + Math.floor((k.min.z + k.max.z) / 24); (G.get(an) ?? G.set(an, []).get(an)).push(k); } } const cx = Math.floor(x / 12), cz = Math.floor(z / 12); let O = null; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = G.get((cx + i) * 4096 + cz + j); if (l) O = O ? O.concat(l) : l; } return O; }

  /* ---------------- sınıf ---------------- */
  _tur(k, a) {
    if (k._ez !== undefined && k._ezY === a.p.y >> 1) return k._ez; const [x, z, yx, yz] = orta(k), y0 = this.D.arazi.yukseklik(x, z), w = Math.min(yx, yz) * 2, L = Math.max(yx, yz) * 2, h = k.max.y - y0, alt = k.min.y - Math.max(y0, a.p.y); let t = null;
    const b = this.y?.liste.find((q) => !q.yikik && this.y._u(q, x, z) < 0.7); k._ezB = b ?? null; k._ezH = h;
    if (k.tel) t = 'duvar'; else if (k.sert) t = 'sert'; else if (h < 0.24 || alt > 2.2 || k.tavan) t = 'gec'; else if (k.temel) t = h < 1.15 ? 'tirman' : 'sert';
    else if (b) t = k.kapi || (w <= 0.75 && h > 1.2 && L < 16) ? 'bduvar' : L <= 2.8 && h <= 1.8 ? 'ez' : 'sert';
    else if (h > 1.7 && L < 1.4) t = 'devril'; else if (w <= 0.75 && h <= 3.6 && L <= 13.6) t = 'duvar';
    else if (L <= 4.5 && h <= 1.7 && this._yakin(x, z, 0.7, 'kaya').length) t = h < 1.3 ? 'tirman' : 'sert';
    else if (w <= 1.4 && h <= 1.6 && L > 2.8) t = 'torba'; else if (L <= 5.4 && w <= 2.4 && h <= 2.6) t = L <= 2.8 && h <= 1.7 ? 'ez' : 'araba'; else t = 'sert';
    k._ezY = a.p.y >> 1; return (k._ez = t);
  }

  /* ---------------- her karede, araç başına ---------------- */
  on(a, dt) {
    const T = a.T, hz = Math.abs(a.v), g = guc(a), s = Math.sin(a.yaw), c = Math.cos(a.yaw), yon = Math.sign(a.v) || 1, R = Math.hypot(T.g, T.d) / 2 + 0.6; a._tir ??= []; a._tir.length = 0; if (a.f.uzaklik(a.p) > 420) return;
    const ic = (x, z, r) => { const dx = x - a.p.x, dz = z - a.p.z, u = Math.abs(dx * c - dz * s) - T.g / 2, v = Math.abs(dx * s + dz * c) - T.d / 2; return Math.max(u, v) < r; };
    const yakin = this.D._izgara?.yakindakiler(a.p.x, a.p.z, R) ?? [], hafif = this._hafifYakin(a.p.x, a.p.z); for (const k of hafif ? [...yakin, ...hafif] : yakin) {
      if (k.pasif || !k.min || k.max.y < a.p.y + 0.1 || k.min.y > a.p.y + T.h) continue; const t = this._tur(k, a); if (t === 'gec' || t === 'sert') continue;
      if (t === 'tirman') { if (g > 1 || k._ezH < 0.45) a._tir.push(k); continue; }
      if (!this._degdi(a, k, s, c, 0.16)) continue; const [x, z, yx, yz] = orta(k), w = Math.min(yx, yz) * 2, U = Math.max(yx, yz) * 2;
      const olur = k.tel ? hz > (g === 3 ? 0.25 : 2) || (a.dayan ?? 0) > 0.35 /* dayanıp gaza basınca da yatar */ : g === 3 ? hz > 0.25 : g === 2 ? (t === 'devril' ? w < 0.8 && hz > 4 : t === 'duvar' ? w < 0.45 && hz > 5 : t === 'ez' ? hz > 1.6 : false) : t === 'devril' ? w <= 0.42 && k._ezH < 4.6 && hz > 9 : t === 'duvar' ? w < 0.2 && hz > 8 : t === 'ez' ? U < 1.35 && k._ezH < 1.25 && hz > 3.2 : false;
      if (!olur) continue; this._uygula(a, k, t, { x, z, yx, yz, w, U, hz, g, dx: s * yon, dz: c * yon });
    }
    /* çalılar paletin altında yatar */
    if (hz > 0.5) for (const q of this._yakin(a.p.x, a.p.z, R, 'cali')) if (!q.ezik && ic(q.x, q.z, 0.1)) this._yatir(q, s * yon, c * yon);
  }
  _degdi(a, k, s, c, pay) {
    /* araç kutusu ile engel kutusu: ayıran eksen */ const [x, z, yx, yz, e] = orta(k), dx = x - a.p.x, dz = z - a.p.z, ce = Math.cos(e), se = Math.sin(e), g = a.T.g / 2 + pay, d = a.T.d / 2 + pay, A = [[c, -s], [s, c], [ce, -se], [se, ce]];
    for (const [ex, ez] of A) { const u = Math.abs(dx * ex + dz * ez), r1 = g * Math.abs(c * ex - s * ez) + d * Math.abs(s * ex + c * ez), r2 = yx * Math.abs(ce * ex - se * ez) + yz * Math.abs(se * ex + ce * ez); if (u > r1 + r2) return false; } return true;
  }

  _uygula(a, k, t, o) {
    const P = this.c.patlama, y0 = this.D.arazi.yukseklik(o.x, o.z), kayit = { k, P: [], geri: null, b: null }; k.pasif = true;
    /* yavaşlama kütleye göre: tank ağaçta sendeler, kamyon neredeyse durur */
    const agir = t === 'bduvar' ? 0.52 : t === 'devril' ? kistir(0.08 + o.w * 0.35, 0.06, 0.34) : k.tel ? 0.035 : t === 'duvar' ? kistir(0.07 + o.w * 0.4, 0.06, 0.3) : t === 'araba' ? 0.30 : t === 'torba' ? 0.18 : 0.07, pay = o.g === 3 ? 1 : o.g === 2 ? 1.9 : 2.9; a.v *= 1 - Math.min(0.85, agir * pay); a.sars = Math.max(a.sars ?? 0, Math.min(1, agir * 2.2 * pay)); if (o.g < 3 && !k.tel) a.hasarAl(agir * pay * o.hz * (o.g === 2 ? 3 : 5), 'carpma');
    const agac = t === 'devril' ? this._yakin(o.x, o.z, 0.75, 'agac') : [];
    if (agac.length) this._agacDevir(agac, o, kayit, a);
    else if (t === 'bduvar') this._gedik(a, k, o, kayit);
    else { const g = this._kopar(k, t, o, y0, kayit); if (g) this._bedenEkle(g, t, o, y0, k, kayit); if (t === 'devril') { kayit.tel = telKopar(o.x, o.z, (x, z) => this.D.arazi.yukseklik(x, z)); if (o.w > 0.2) ses.isabet?.('metal', V(o.x, y0 + 1, o.z)); } }
    if (t === 'araba') { const s = STATIK.liste.find((q) => !q.arac && Math.hypot(q.x - o.x, q.z - o.z) < 1.4); if (s) { s.ezik = true; kayit.statik = s; } }
    const tas = t === 'duvar' ? (!k.tel && o.w > 0.16 ? 'beton' : 'toprak') : t === 'araba' ? 'metal' : 'toprak', n = t === 'araba' || t === 'duvar' ? 4 : 2; if (agac.length || t !== 'devril') for (let i = 0; i < n; i++) P.toz(o.x + isaretliRastgele(o.yx), y0 + 0.35, o.z + isaretliRastgele(o.yz), rastgele(1.4, 2.4), tas, { t: 0.5, hx: o.dx * 1.5, hz: o.dz * 1.5 });
    this._kirik(o.x, y0 + Math.min(1.2, k._ezH * 0.5), o.z, o, t === 'araba' ? 14 : k.tel ? 3 : t === 'duvar' ? 16 : 7); ses.isabet?.(k.tel || t === 'araba' || (t === 'ez' && o.g < 3) ? 'metal' : t === 'duvar' ? 'beton' : 'toprak', V(o.x, y0 + 0.8, o.z));
    (this.y.ezik ??= []).push(kayit); this._golge();
  }
  _golge() { const G = this.D.motor?.golge; G?.tazele(); if (G) G.uzakKirli = true; }
  _kirik(x, y, z, o, n) { const P = this.c.patlama; for (let i = 0; i < n; i++) { const h = rastgele(0.6, 2.2) + Math.min(5, o.hz * 0.35), yan = isaretliRastgele(1.8); P._e(x + isaretliRastgele(o.yx), y + isaretliRastgele(0.4), z + isaretliRastgele(o.yz), o.dx * h - o.dz * yan, rastgele(0.8, 3.2), o.dz * h + o.dx * yan, rastgele(5, 10), rastgele(0.035, 0.13), this.D.arazi.yukseklik(x + o.dx * h * 0.6, z + o.dz * h * 0.6) + 0.03, isaretliRastgele(12), Math.random()); } }

  /* ---------------- ağaç ---------------- */
  _agacDevir(A, o, kayit, a) {
    const q0 = A[0], M = new THREE.Matrix4(), g = new THREE.Group(), geri = []; q0.n.getMatrixAt(q0.i, M); const y0 = this.D.arazi.yukseklik(q0.x, q0.z); let boy = 5;
    for (const q of A) { const S = new THREE.Matrix4(); q.n.getMatrixAt(q.i, S); geri.push([q, S.clone()]); q.n.setMatrixAt(q.i, M0); q.n.instanceMatrix.needsUpdate = true; q.yok = true; const m = new THREE.Mesh(q.n.geometry, q.n.material); m.userData.ortak = true; S.setPosition(0, q.y - y0, 0); m.matrixAutoUpdate = false; m.matrix.copy(S); m.castShadow = true; m.receiveShadow = true; m.raycast = () => {}; g.add(m); q.n.geometry.boundingBox ?? q.n.geometry.computeBoundingBox(); boy = Math.max(boy, q.n.geometry.boundingBox.max.y * S.getMaxScaleOnAxis()); }
    g.position.set(q0.x, y0, q0.z); kayit.geri = () => { for (const [q, S] of geri) { q.n.setMatrixAt(q.i, S); q.n.instanceMatrix.needsUpdate = true; q.yok = false; } };
    this._ekle({ g, tip: 'devril', boy, tac: Math.min(1.9, boy * 0.24), o, yaprak: true }, kayit); ses.kirilma?.(V(q0.x, y0 + 1, q0.z)); void a;
  }
  /** Çalı: yerinde ezilir, bir daha kalkmaz. */
  _yatir(q, dx, dz) { const M = new THREE.Matrix4(), p = V(), r = new THREE.Quaternion(), s = V(); q.n.getMatrixAt(q.i, M); const eski = M.clone(); M.decompose(p, r, s); r.premultiply(new THREE.Quaternion().setFromAxisAngle(V(dz, 0, -dx), 0.9)); s.y *= 0.38; s.x *= 1.12; q.n.setMatrixAt(q.i, M.compose(p, r, s)); q.n.instanceMatrix.addUpdateRange?.(q.i * 16, 16); q.n.instanceMatrix.needsUpdate = true; q.ezik = true; (this.y.ezik ??= []).push({ k: {}, P: [], geri: () => { q.n.setMatrixAt(q.i, eski); q.n.instanceMatrix.needsUpdate = true; q.ezik = false; } }); }

  /* ---------------- haritaya gömülü parça ---------------- */
  /** Engelin üstündeki üçgenleri söker, kopyasını döndürür. Yarısı dışarıda kalan parçaya dokunulmaz. */
  _kopar(k, t, o, y0, kayit) {
    const [mx, mz, yx, yz, aci] = orta(k), ince = t === 'devril', c = Math.cos(aci), s = Math.sin(aci), R = ince ? 2.7 : 0, pay = t === 'araba' ? 0.35 : 0.22, ust = k.max.y + (ince ? 5 : t === 'araba' ? 0.9 : 0.7), alt = y0 - 1.4, Q = [], T = V();
    for (const { n, kutu } of this.y._aglar()) {
      const r = ince ? R : Math.hypot(yx, yz) + pay; if (kutu.max.x < mx - r || kutu.min.x > mx + r || kutu.max.z < mz - r || kutu.min.z > mz + r) continue; const G = n.geometry, P = G.attributes.position, I = G.index.array, N = P.count, { D, S: DS, W, t: dt } = damga(N), ana = new Map(), dis = new Set();
      const ic = (i) => { if (DS[i] === dt) return D[i]; DS[i] = dt; T.fromBufferAttribute(P, i).applyMatrix4(n.matrixWorld); W[i * 3] = T.x; W[i * 3 + 1] = T.y; W[i * 3 + 2] = T.z; const dx = T.x - mx, dz = T.z - mz; return (D[i] = T.y < ust && T.y > alt && (ince ? dx * dx + dz * dz < R * R : Math.abs(c * dx - s * dz) < yx + pay && Math.abs(s * dx + c * dz) < yz + pay) ? 1 : 0); };
      const bul = (i) => { let q = i; while (ana.get(q) !== q) q = ana.get(q); while (ana.get(i) !== q) { const w = ana.get(i); ana.set(i, q); i = w; } return q; }, UC = [];
      for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], d = I[i + 2]; if (a === b) continue; const u = ic(a) + ic(b) + ic(d); if (!u) continue; for (const q of [a, b, d]) if (!ana.has(q)) ana.set(q, q); const ra = bul(a); ana.set(bul(b), ra); ana.set(bul(d), ra); if (u < 3) dis.add(a); UC.push(i); }
      const kotu = new Set([...dis].map(bul)), K = new Map(); for (const i of UC) { const r2 = bul(I[i]); if (kotu.has(r2)) continue; let q = K.get(r2); if (!q) K.set(r2, q = { n, T: [], a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9] }); q.T.push(i); for (let e = 0; e < 3; e++) for (let f = 0; f < 3; f++) { const v = W[I[i + e] * 3 + f]; if (v < q.a[f]) q.a[f] = v; if (v > q.b[f]) q.b[f] = v; } }
      for (const q of K.values()) if (q.b[1] > y0 + 0.16) Q.push(q);
    }
    let S = Q; if (ince) {
      /* yalnız direğin gövdesine değen parçalar, zincirleme */ const e = 0.07, deg = (p, q) => p.a[0] < q.b[0] + e && p.b[0] > q.a[0] - e && p.a[1] < q.b[1] + e && p.b[1] > q.a[1] - e && p.a[2] < q.b[2] + e && p.b[2] > q.a[2] - e, cek = { a: [mx - 0.05, y0 + 0.6, mz - 0.05], b: [mx + 0.05, k.max.y - 0.2, mz + 0.05] };
      S = Q.filter((q) => deg(q, cek) && q.b[1] > y0 + 0.5); for (let i = 0; i < S.length; i++) for (const q of Q) if (!S.includes(q) && q.b[1] > y0 + 0.4 && deg(S[i], q)) S.push(q);
    } if (!S.length) return null;
    const g = new THREE.Group(), B = new Map(); g.position.set(mx, y0, mz); for (const q of S) { let l = B.get(q.n); if (!l) B.set(q.n, l = []); l.push(...q.T); }
    for (const [n, L] of B) { const G = n.geometry, I = G.index.array, say = new Map(), ID = [], sil = []; for (const i of L) { sil.push(i, I[i], I[i + 1], I[i + 2]); for (let e = 0; e < 3; e++) { const v = I[i + e]; let w = say.get(v); if (w === undefined) say.set(v, w = say.size); ID.push(w); } }
      const h = new THREE.BufferGeometry(); for (const [ad, t2] of Object.entries(G.attributes)) { const z = t2.itemSize, A = new t2.array.constructor(say.size * z); for (const [v, w] of say) for (let e = 0; e < z; e++) A[w * z + e] = t2.array[v * z + e]; h.setAttribute(ad, new THREE.BufferAttribute(A, z, t2.normalized)); } h.setIndex(ID); h.applyMatrix4(new THREE.Matrix4().makeTranslation(-mx, -y0, -mz).multiply(n.matrixWorld));
      for (let i = 0; i < sil.length; i += 4) I[sil[i]] = I[sil[i] + 1] = I[sil[i] + 2] = 0; G.index.needsUpdate = true; kayit.P.push({ n, sil }); const m = new THREE.Mesh(h, n.material); m.castShadow = n.castShadow; m.receiveShadow = true; m.raycast = () => {}; g.add(m); }
    return g;
  }
  _bedenEkle(g, t, o, y0, k, kayit) {
    const h = k.max.y - y0; if (t === 'devril') this._ekle({ g, tip: 'devril', boy: Math.max(h, 2), tac: 0.05, o }, kayit);
    else if (t === 'duvar') { /* panel alt kenarından öne yatar */ const n = o.yx < o.yz ? [Math.cos(k.aciY ?? 0), -Math.sin(k.aciY ?? 0)] : [Math.sin(k.aciY ?? 0), Math.cos(k.aciY ?? 0)], s = Math.sign(n[0] * o.dx + n[1] * o.dz) || 1; this._ekle({ g, tip: 'devril', boy: h, tac: Math.min(0.22, o.w * 0.5), o: { ...o, dx: n[0] * s, dz: n[1] * s }, hizli: 1.7, yassi: o.w > 0.16 ? 0.5 : 0 }, kayit); }
    else if (o.g === 3 || t === 'torba' || t === 'araba') this._ekle({ g, tip: 'ez', boy: h, o, son: t === 'araba' ? 0.34 : t === 'torba' ? 0.5 : 0.2 }, kayit);
    else this._ekle({ g, tip: 'savrul', boy: h, o, v: V(o.dx * o.hz * 0.75, 1.6 + o.hz * 0.16, o.dz * o.hz * 0.75), w: V(isaretliRastgele(4), isaretliRastgele(3), isaretliRastgele(4)) }, kayit);
  }
  /** Evin duvarında gedik: üstü sarkar, ev güç kaybeder. */
  _gedik(a, k, o, kayit) {
    const Y = this.y, b = k._ezB, y0 = this.D.arazi.yukseklik(o.x, o.z); kayit.b = b;
    if (k.kapi) { const q = (this.D.kapilar.kapilar ?? this.D.kapilar.liste ?? []).find((q2) => q2.kutu === k); if (q) { q.kok.visible = false; q.yikik = true; kayit.kapi = q; } } else { const g = this._kopar(k, 'duvar', o, y0, kayit); if (g) this._bedenEkle(g, 'duvar', o, y0, k, kayit); }
    for (let i = 0; i < 6; i++) this.c.patlama.toz(o.x + isaretliRastgele(o.yx + 0.5), y0 + rastgele(0.4, 2.4), o.z + isaretliRastgele(o.yz + 0.5), rastgele(2.2, 3.8), 'beton', { sure: 2.6, t: 0.7, hx: o.dx * 1.2, hz: o.dz * 1.2 });
    this._kirik(o.x, y0 + 1.4, o.z, o, 22); ses.isabet?.('beton', a.p); if (b && !b.yikik) Y._hasar(b, k.kapi ? 20 : b.enCan < 1100 ? b.enCan * 0.27 + 25 : 190, V(o.x, y0 + 1.2, o.z));
  }

  /* ---------------- düşen gövdeler ---------------- */
  _ekle(q, kayit) {
    q.t = 0; q.don = new THREE.Quaternion(); q.y0 = q.g.position.y; this.D.kok.add(q.g); this.D.motor?.golge?.hareketli.add(q.g); this.L.push(q); const eski = kayit.geri; kayit.geri = () => { eski?.(); this._sil(q); };
    if (q.tip === 'devril') { q.a = 0.05; q.w = kistir(q.o.hz * 0.30, 0.5, 2.2) * (q.hizli ?? 1); q.eks = V(q.o.dz, 0, -q.o.dx); const u = q.boy * 0.9, y1 = this.D.arazi.yukseklik(q.g.position.x + q.o.dx * u, q.g.position.z + q.o.dz * u); q.son = PI / 2 - Math.atan2(y1 - q.y0 + q.tac, u); }
    /* sahnede en çok bu kadar enkaz durur */ this.yatan.push(q); while (this.yatan.length > ENCOK) this._sil(this.yatan[0]);
  }
  _sil(q) { const i = this.L.indexOf(q); if (i >= 0) this.L.splice(i, 1); const j = this.yatan.indexOf(q); if (j >= 0) this.yatan.splice(j, 1); q.g.removeFromParent(); this.D.motor?.golge?.hareketli.delete(q.g); q.g.traverse((n) => { if (n.isMesh && !n.userData.ortak) n.geometry.dispose(); }); }
  guncelle(dt) {
    for (let i = this.L.length - 1; i >= 0; i--) {
      const q = this.L[i], g = q.g; q.t += dt; let bitti = false;
      if (q.tip === 'devril') { q.w += 9.8 * 1.35 / q.boy * Math.sin(Math.max(q.a, 0.06)) * dt * (q.hizli ?? 1); q.a += q.w * dt; if (q.a >= q.son) { q.a = q.son; if (q.w > 0.7 && !(q.sek > 1)) { if (!q.sek) this._yereVur(q); q.w *= -0.16; q.sek = (q.sek ?? 0) + 1; } else bitti = true; } g.quaternion.setFromAxisAngle(q.eks, q.a); if (q.yassi) g.scale.setScalar(1); }
      else if (q.tip === 'ez') { const u = Math.min(1, q.t / 0.28), e = 1 - (1 - u) ** 2; g.scale.set(1 + e * 0.14, 1 - e * (1 - q.son), 1 + e * 0.14); g.rotation.set(q.o.dz * 0.05 * e, 0, -q.o.dx * 0.05 * e); bitti = u >= 1; }
      else { q.v.y -= 9.8 * dt; g.position.addScaledVector(q.v, dt); g.rotation.x += q.w.x * dt; g.rotation.y += q.w.y * dt; g.rotation.z += q.w.z * dt; const y = this.D.zemin(g.position.x, g.position.y + 0.8, g.position.z) + Math.abs(Math.sin(g.rotation.x)) * q.boy * 0.22; if (g.position.y < y) { g.position.y = y; q.v.y = Math.abs(q.v.y) * 0.28; q.v.x *= 0.55; q.v.z *= 0.55; q.w.multiplyScalar(0.5); if (Math.abs(q.v.x) + Math.abs(q.v.z) < 0.5) bitti = true; } if (q.t > 5) bitti = true; }
      if (bitti) { this.L.splice(i, 1); g.updateMatrixWorld(true); this.D.motor?.golge?.hareketli.delete(g); this._golge(); }
    }
  }
  _yereVur(q) { const n = q.boy > 3 ? 7 : 3, p = q.g.position; for (let i = 1; i <= n; i++) { const u = q.boy * i / n * 0.95; this.c.patlama.toz(p.x + q.o.dx * u, q.y0 + 0.25, p.z + q.o.dz * u, rastgele(1.4, 2.4), 'toprak', { t: 0.55, hx: isaretliRastgele(1.4), hz: isaretliRastgele(1.4) }); } ses.isabet?.('toprak', V(p.x + q.o.dx * q.boy * 0.6, q.y0, p.z + q.o.dz * q.boy * 0.6)); if (this.f.uzaklik(p) < 30 && q.boy > 3) this.c.oyuncu.sarsintiEkle?.(0.25); }

  /** Üstünden aşılan engelin o noktadaki kotu; engel yoksa -sonsuz. */
  kot(a, x, z) {
    let en = -Infinity; for (const k of a._tir ?? []) { const [mx, mz, yx, yz, e] = orta(k), c = Math.cos(e), s = Math.sin(e), dx = x - mx, dz = z - mz, r = Math.max(Math.abs(c * dx - s * dz) / (yx + 0.5), Math.abs(s * dx + c * dz) / (yz + 0.5)); if (r >= 1) continue; const y0 = this.D.arazi.yukseklik(x, z), h = k.max.y - y0, y = y0 + h * (k.temel ? Math.min(1, (1 - r) * 5) : Math.sqrt(1 - r * r) * 0.94); if (y > en) en = y; } return en;
  }
  /** Yıkımın onarma listesi çağırır. */
  static geri(e, Y) { e.k.pasif = undefined; Y._geriYaz(e.P); e.geri?.(); if (e.tel) telOnar(e.tel); if (e.statik) e.statik.ezik = false; if (e.kapi) { e.kapi.kok.visible = true; e.kapi.yikik = false; e.k.pasif = e.kapi.acik; } }
}

/* ============================================================
   Dusme.js — ÖLENİN YERE DÜŞÜŞÜ

   Hazır duruş yoktur. İskelet on beş noktaya ayrılır; noktalar
   ağırlıkla düşer, kemik boylarıyla birbirine bağlıdır, zemine ve
   duvara çarpar, sürtünür, durur. Vuruş nereden geldiyse gövde o
   yana savrulur; dizler kendi yönünde bükülür, kaslar birden değil
   yarım saniyede boşalır. Kemikler bu noktalardan geri kurulur.
   Gövde durunca hesap biter: yatan birinin maliyeti yoktur.
   ============================================================ */
import * as THREE from 'three';
import { ISKELET as I } from './Beden.js';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YUK = V(0, 1, 0);
/* noktalar: 0 baş · 1 sağ omuz 2 sol omuz · 3 sağ kalça 4 sol kalça · 5-6 sağ dirsek, el · 7-8 sol · 9-10 sağ diz, bilek · 11-12 sol */
const R = [0.105, 0.105, 0.105, 0.115, 0.115, 0.050, 0.042, 0.050, 0.042, 0.066, 0.058, 0.066, 0.058], N = R.length, ALT = 0.42;
const KUTLE = [0.55, 1.5, 1.5, 1.7, 1.7, 0.5, 0.32, 0.5, 0.32, 0.9, 0.55, 0.9, 0.55], W = KUTLE.map((m) => 1 / m);
/* [a, b, sertlik] boy ilk duruştan okunur, uzuvlar iskeletten */
const BAG = [[1, 2], [3, 4], [1, 3], [2, 4], [1, 4], [2, 3], [0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [5, 6], [2, 7], [7, 8], [3, 9], [9, 10], [4, 11], [11, 12]];
/* birbirine bundan fazla yaklaşamayanlar: katlanma sınırı ve gövdenin içine girmeme */
const ARA = [[3, 10, 0.27], [4, 12, 0.27], [1, 6, 0.17], [2, 8, 0.17], [9, 11, 0.15], [10, 12, 0.12], [9, 1, 0.40], [11, 2, 0.40], [6, 3, 0.17], [8, 4, 0.17], [6, 4, 0.18], [8, 3, 0.18], [5, 3, 0.20], [7, 4, 0.20], [6, 0, 0.17], [8, 0, 0.17], [10, 0, 0.6], [12, 0, 0.6]];
const A = V(), B = V(), C = V(), D = V(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), M = new THREE.Matrix4(), X = V(), Y = V(), Z = V();
const tabanla = (d, on, o) => { Y.copy(d).negate(); Z.copy(on).addScaledVector(Y, -on.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(1, 0, 0).addScaledVector(Y, -Y.x); Z.normalize(); return o.setFromRotationMatrix(M.makeBasis(X.crossVectors(Y, Z), Y, Z)); };
const eklemler = (k) => [k.kafaGrup, k.kollar.sag.omuz, k.kollar.sag.dirsek, k.kollar.sag.el, k.kollar.sol.omuz, k.kollar.sol.dirsek, k.kollar.sol.el, k.bacaklar.sag.kalca, k.bacaklar.sag.diz, k.bacaklar.sol.kalca, k.bacaklar.sol.diz];

/** Yaşama dönen ya da havuzdan yeniden çıkan bedeni sıfırlar. */
export function dusmeSifirla(k) {
  if (!k._rd) { k._rd = undefined; return; } k._rd = undefined; for (const n of eklemler(k)) n.rotation.set(0, 0, 0); k.govde.position.set(0, 0, 0); k.govde.rotation.set(0, 0, 0); const s = k._yerSilah; if (s) { k._yerSilah = null; s.n.visible = s.g; k.govde.add(s.n); s.n.position.copy(s.p); s.n.rotation.copy(s.r); s.n.scale.setScalar(1); }
}

export class Dusme {
  constructor(k) {
    this.k = k; this.D = k.dunya; this.s = k.kok.scale.y || 1; this.t = 0; this.art = 0; this.bitti = false; this.sakin = 0; k.kok.updateMatrixWorld(true);
    const al = (n, x = 0, y = 0, z = 0) => n.localToWorld(V(x, y, z)), S = k.kollar, L = k.bacaklar;
    this.p = [al(k.kafaGrup, 0, 0.10, 0), al(S.sag.omuz), al(S.sol.omuz), al(L.sag.kalca), al(L.sol.kalca), al(S.sag.dirsek), al(S.sag.el), al(S.sol.dirsek), al(S.sol.el), al(L.sag.diz), al(L.sag.diz, 0, -ALT, 0), al(L.sol.diz), al(L.sol.diz, 0, -ALT, 0)];
    const s = this.s, dik = Math.hypot(I.omuzY - I.kalcaY, 0), bas = I.kafaY + 0.10; const boy = { '1,2': 2 * I.omuzX, '3,4': 2 * I.kalcaX, '1,3': Math.hypot(dik, I.omuzX - I.kalcaX), '2,4': Math.hypot(dik, I.omuzX - I.kalcaX), '1,4': Math.hypot(dik, I.omuzX + I.kalcaX), '2,3': Math.hypot(dik, I.omuzX + I.kalcaX), '0,1': Math.hypot(bas - I.omuzY, I.omuzX), '0,2': Math.hypot(bas - I.omuzY, I.omuzX), '0,3': bas - I.kalcaY, '0,4': bas - I.kalcaY, '1,5': I.ustKol, '2,7': I.ustKol, '5,6': I.altKol, '7,8': I.altKol, '3,9': I.ustBacak, '4,11': I.ustBacak, '9,10': ALT, '11,12': ALT };
    this.b = BAG.map(([a, b]) => [a, b, boy[a + ',' + b] * s, a === 0 && b > 2 ? 0.25 : 1]);
    /* kaslar: bacak ve gövde boyu ilk anda korunur, sonra bırakır; bir bacak öbüründen önce çözülür */
    const u = (a, b) => this.p[a].distanceTo(this.p[b]), pat = k._olumKaynak === 'patlama' || k._olumKaynak === 'hava', kafa = k.olumBolgesi === 'kafa', gec = kafa ? 0.10 : pat ? 0.02 : rastgele(0.22, 0.46), once = Math.random() < 0.5; this.kas = [[3, 10, u(3, 10), gec * (once ? 0.45 : 1)], [4, 12, u(4, 12), gec * (once ? 1 : 0.45)], [0, 3, u(0, 3), gec * 1.2]];
    this.onDiz = [V(), V()]; this.yoneL = Math.random() < 0.5 ? -1 : 1;
    /* ilk hız: yürüyüşü sürer, vuruş yediği yer itilir */
    const y = A.copy(k.olumYonu ?? YUK).setY(0); if (y.lengthSq() < 1e-4) y.set(isaretliRastgele(1), 0, isaretliRastgele(1)); y.normalize(); const h = 1 / 60, kosu = kistir(k._yuruHiz ?? 0, 0, 6), g = B.set(Math.sin(k.yaw ?? 0), 0, Math.cos(k.yaw ?? 0)), it = pat ? rastgele(3.2, 5.6) : kafa ? rastgele(1.0, 1.9) : rastgele(1.3, 2.4), yuk = pat ? rastgele(2.4, 4.4) : 0, don = isaretliRastgele(pat ? 3.4 : 1.5);
    const pay = kafa ? [2.6, 0.9, 0.9, 0.15, 0.15] : k.olumBolgesi === 'bacak' ? [0.3, 0.3, 0.3, 0.9, 0.9] : [1.1, 1.25, 1.25, 0.45, 0.45], or = C.copy(this.p[3]).lerp(this.p[4], 0.5).clone();
    this.o = this.p.map((p, i) => { const w = pat ? 1 : (pay[i] ?? (i < 9 ? 0.9 : 0.12)), v = V().copy(g).multiplyScalar(kosu * (i < 9 ? 1 : 0.75)).addScaledVector(y, it * w).addScaledVector(YUK, yuk * (0.8 + Math.random() * 0.4)); v.x += (p.z - or.z) * don; v.z -= (p.x - or.x) * don; v.x += isaretliRastgele(0.25); v.z += isaretliRastgele(0.25); return p.clone().addScaledVector(v, -h); });
    this._silahBirak(y, it); this.zem = this.p.map((p) => this._z(p)); this.kare = 0; k.govde.position.set(0, 0, 0); k.govde.rotation.set(0, 0, 0); this._kur();
  }
  _z(p) { return this.D.zemin(p.x, Math.max(p.y, (this.k.konum.y ?? 0) + 0.2) + 0.5, p.z); }
  /** Silah elden kayar, kendi başına düşer. */
  _silahBirak(y, it) {
    const k = this.k, n = k.silahTasiyici; if (!n || !n.parent || !k.kok.parent || !n.visible) return; k._yerSilah = { n, g: n.visible, p: n.position.clone(), r: n.rotation.clone() }; n.updateWorldMatrix(true, false); const m = n.matrixWorld.clone(), p = V(), q = new THREE.Quaternion(), o = V(); m.decompose(p, q, o); k.kok.parent.add(n); n.position.copy(p); n.quaternion.copy(q); n.scale.setScalar(this.s);
    this.sl = { n, v: V().copy(y).multiplyScalar(it * 0.45).add(V(isaretliRastgele(0.7), rastgele(0.1, 0.8), isaretliRastgele(0.7))), w: V(isaretliRastgele(3), isaretliRastgele(2), isaretliRastgele(3)), son: null, t: 0 };
  }
  _silah(dt) {
    const s = this.sl; if (!s || s.bit) return; const n = s.n; s.t += dt; if (!s.son) { s.v.y -= 9.8 * dt; n.position.addScaledVector(s.v, dt); n.rotateX(s.w.x * dt); n.rotateY(s.w.y * dt); n.rotateZ(s.w.z * dt); const z = this.D.zemin(n.position.x, n.position.y + 0.5, n.position.z);
      if (n.position.y < z + 0.09) { n.position.y = z + 0.05; const e = V(0, 0, 1).applyQuaternion(n.quaternion), yaw = Math.atan2(e.x, e.z); /* yan yatar */ s.son = new THREE.Quaternion().setFromAxisAngle(YUK, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1))); s.t = 0; s.v.multiplyScalar(0.35).setY(0); } }
    else { n.quaternion.slerp(s.son, 1 - Math.exp(-13 * dt)); n.position.addScaledVector(s.v, dt); s.v.multiplyScalar(Math.exp(-7 * dt)); n.position.y = this.D.zemin(n.position.x, n.position.y + 0.5, n.position.z) + 0.035; if (s.t > 0.8) s.bit = true; }
  }

  adim(dt) { if (this.bitti) return true; this.t += dt; this.art = Math.min(this.art + dt, 0.05); const h = 1 / 60; let n = 0; while (this.art >= h && n++ < 3) { this.art -= h; this._cozum(h); } this._silah(dt); if (n) this._kur(); if (this.t > 5 || (this.sakin > 34 && (!this.sl || this.sl.bit))) this.bitti = true; return this.bitti; }

  _cozum(h) {
    const P = this.p, O = this.o, s = this.s, kare = this.kare++; let hiz = 0;
    for (let i = 0; i < N; i++) { const p = P[i], o = O[i], vx = p.x - o.x, vy = p.y - o.y, vz = p.z - o.z, d = 0.992; o.copy(p); p.x += vx * d; p.y += vy * d - 9.8 * h * h; p.z += vz * d; hiz += Math.abs(vx) + Math.abs(vy) + Math.abs(vz); if ((i + kare) % 3 === 0) this.zem[i] = this._z(p); }
    this.sakin = hiz < 0.016 ? this.sakin + 1 : 0;
    /* havada dikili kalan uzuv dengede sayılmaz: yana devrilir */ if (this.t > 0.7 && kare % 4 === 0) for (const [u, d, b] of [[3, 9, 10], [4, 11, 12], [1, 5, 6], [2, 7, 8]]) { const y = Math.max(P[d].y - this.zem[d], P[b].y - this.zem[b]) - 0.24 * s; if (y > 0) { const w = u === 3 || u === 1 ? -1 : 1, f = Math.min(0.012, y * 0.05) * w; P[d].addScaledVector(this.x, f); P[b].addScaledVector(this.x, f * 1.6); this.sakin = 0; } }
    for (let tur = 0; tur < 9; tur++) {
      for (const [a, b, boy, k] of this.b) this._cek(a, b, boy, k);
      for (const [a, b, enAz] of ARA) { const u = P[a].distanceToSquared(P[b]), e = enAz * s; if (u < e * e) this._cek(a, b, e, 0.6); }
      if (tur < 4) { for (const [a, b, boy, sure] of this.kas) if (this.t < sure) { const k = 1 - this.t / sure; if (P[a].distanceTo(P[b]) < boy) this._cek(a, b, boy, 0.55 * k); } this._eklem(); }
      for (let i = 0; i < N; i++) { const p = P[i], y = this.zem[i] + R[i] * s; if (p.y < y) { p.y = y; const o = O[i], f = i < 5 ? 0.24 : 0.16; o.x += (p.x - o.x) * f; o.z += (p.z - o.z) * f; if (o.y > p.y) o.y = p.y + (o.y - p.y) * 0.1; else o.y = p.y; } }
    }
    /* duvar: gövde ve uzuv uçları sırayla sorulur */ const j = [1, 3, 0, 10, 4, 12, 2, 6, 8][kare % 9]; A.copy(P[j]); A.y -= 0.1; const x = A.x, z = A.z; this.D.carpismaCoz?.(A, R[j] + 0.05, 0.3, 0.1); if (A.x !== x || A.z !== z) { P[j].x = A.x; P[j].z = A.z; O[j].x = A.x; O[j].z = A.z; }
  }
  _cek(a, b, boy, k) { const p = this.p[a], q = this.p[b], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, u = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, wa = W[a], wb = W[b], f = (u - boy) / u * k / (wa + wb); p.x += dx * f * wa; p.y += dy * f * wa; p.z += dz * f * wa; q.x -= dx * f * wb; q.y -= dy * f * wb; q.z -= dz * f * wb; }
  /** Gövde yönleri: X sağdan sola, Y yukarı, Z ön. */
  _taban() { const P = this.p; this.x ??= V(); this.y ??= V(); this.z ??= V(); this.y.copy(P[1]).add(P[2]).sub(P[3]).sub(P[4]).normalize(); this.x.copy(P[2]).sub(P[1]).addScaledVector(A.copy(P[4]).sub(P[3]), 1.2); this.x.addScaledVector(this.y, -this.x.dot(this.y)).normalize(); this.z.crossVectors(this.x, this.y); }
  /** Diz geriye, dirsek öne kırılmaz; uyluk arkaya fazla gitmez. */
  _eklem() {
    this._taban(); const P = this.p, z = this.z, s = this.s;
    for (const [h, d, b, yon, az] of [[3, 9, 10, 1, 0.012], [4, 11, 12, 1, 0.012], [1, 5, 6, -1, 0.010], [2, 7, 8, -1, 0.010]]) { A.copy(P[h]).add(P[b]).multiplyScalar(0.5); const u = (B.copy(P[d]).sub(A).dot(z)) * yon; if (u < az * s) { const f = (az * s - u) * 0.30 * yon; P[d].addScaledVector(z, f); P[h].addScaledVector(z, -f * 0.25); P[b].addScaledVector(z, -f * 0.75); } }
    for (const [h, d] of [[3, 9], [4, 11]]) { const u = B.copy(P[d]).sub(P[h]).dot(z); if (u < -0.13 * s) P[d].addScaledVector(z, (-0.13 * s - u) * 0.4); const v = B.copy(P[d]).sub(P[h]).dot(this.y); if (v > 0.24 * s) P[d].addScaledVector(this.y, (0.24 * s - v) * 0.4); }
    /* baş omuzların üstünde kalır, öne ve arkaya sınırlı düşer */ A.copy(P[1]).add(P[2]).multiplyScalar(0.5); B.copy(P[0]).sub(A); const v = B.dot(z); if (Math.abs(v) > 0.15 * s) P[0].addScaledVector(z, (Math.sign(v) * 0.15 * s - v) * 0.5); const w = B.dot(this.x); if (Math.abs(w) > 0.13 * s) P[0].addScaledVector(this.x, (Math.sign(w) * 0.13 * s - w) * 0.5);
  }

  /** Noktalardan kemikler. Gövde grubu X'te aynalıdır: uzuv yönleri o uzayda yazılır. */
  _kur() {
    const k = this.k, P = this.p, s = this.s; this._taban(); const q = k.kok.quaternion.setFromRotationMatrix(M.makeBasis(this.x, this.y, this.z)); k.kok.position.copy(P[3]).add(P[4]).multiplyScalar(0.5).addScaledVector(this.y, -I.kalcaY * s); Q0.copy(q).invert();
    const yerel = (a, b, o) => { o.copy(P[b]).sub(P[a]).applyQuaternion(Q0); o.x = -o.x; return o.normalize(); }, yz = this.z.y;
    /* baş: yüzüstü yatarken yana döner */ yerel(1, 0, A); B.copy(P[1]).add(P[2]).multiplyScalar(0.5); A.copy(P[0]).sub(B).applyQuaternion(Q0); A.x = -A.x; A.normalize(); const yat = kistir(-yz * 1.4 - 0.2, 0, 1) * 1.15 * this.yoneL; tabanla(A.negate(), D.set(Math.sin(yat), 0, Math.cos(yat)), k.kafaGrup.quaternion);
    for (const [o, d, e, kol, i] of [[1, 5, 6, k.kollar.sag, 1], [2, 7, 8, k.kollar.sol, -1]]) { yerel(o, d, A); yerel(d, e, B); C.copy(B).addScaledVector(A, -B.dot(A)); const l = C.length(); C.multiplyScalar(kistir(l * 4, 0, 1) / (l || 1)); C.z += 0.16; C.x -= i * 0.10; tabanla(A, C, Q1); kol.omuz.quaternion.copy(Q1); C.copy(D.copy(A).negate()).multiplyScalar(kistir(l * 2, 0, 1) * 0.6).add(D.set(0, 0, 1).applyQuaternion(Q1)); tabanla(B, C, kol.dirsek.quaternion).premultiply(Q1.clone().invert()); kol.el.rotation.set(-0.22, i * 0.12, 0); }
    for (const [o, d, e, b, i] of [[3, 9, 10, k.bacaklar.sag, 1], [4, 11, 12, k.bacaklar.sol, -1]]) { yerel(o, d, A); yerel(d, e, B); C.copy(B).addScaledVector(A, -B.dot(A)).negate(); const l = C.length(); C.multiplyScalar(kistir(l * 3, 0, 1) / (l || 1)); C.z += 0.35; /* yüzüstünde ayak ucu yana düşer */ C.x += i * (0.12 + kistir(-yz, 0, 1) * 1.5 * (1 - kistir(l * 1.5, 0, 1)) + kistir(yz, 0, 1) * 0.35); tabanla(A, C, Q1); b.kalca.quaternion.copy(Q1); C.copy(D.set(0, 0, 1).applyQuaternion(Q1)).addScaledVector(A, kistir(l * 1.6, 0, 1) * 0.8); tabanla(B, C, b.diz.quaternion).premultiply(Q1.clone().invert()); }
    k.konum.x = k.kok.position.x + this.y.x * 0.9 * s; k.konum.z = k.kok.position.z + this.y.z * 0.9 * s;
  }
}

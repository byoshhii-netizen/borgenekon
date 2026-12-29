/* ============================================================
   Kirik.js — FIRLATILAN BARDAK, DÜŞEN TABAK

   Elden çıkan bardağın kendisi uçar: döner, içindekini saçar,
   çarptığı yerde dağılır. Dip ağırdır, kırılmadan yuvarlanır;
   kıymıklar seker, tınlar, yerde kalır. Tabak avuçtan kayar,
   kenarının üstünde vızıldayarak döner ve oturur.
   ============================================================ */
import * as THREE from 'three';
import { ses } from '../core/Audio.js';
import { rastgele, isaretliRastgele, kistir } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EN = 150, TABAK_EN = 8, M = new THREE.Matrix4(), O = V(), Q = new THREE.Quaternion(), P0 = V(), YUK = V(0, 1, 0), YOK = new THREE.Matrix4().makeScale(0, 0, 0);
/* üç ayrı kıymık: bardağın eğrisinden kopmuş, kalınlığı olan parçalar */
function kiymik(t) {
  const n = 3 + t, p = [], I = [], r = 0.024; const uc = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + Math.sin(i * 7 + t) * 0.4, u = 0.0085 * (0.7 + 0.5 * Math.abs(Math.sin(i * 3.1 + t * 2))); return [Math.cos(a) * u * (1 + t * 0.25), Math.sin(a) * u]; });
  for (const k of [0.0007, -0.0007]) for (const [x, y] of uc) p.push(x, r - Math.sqrt(r * r - x * x) + k, y); for (let i = 1; i < n - 1; i++) { I.push(0, i + 1, i); I.push(n, n + i, n + i + 1); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(i, j, n + i, j, n + j, n + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); const y = g.toNonIndexed(); y.computeVertexNormals(); return y;
}

export class Kiriklar {
  constructor(c) {
    this.c = c; this.D = c.dunya; this.u = []; this.t = []; this.k = []; this.i = 0; this.yer = []; const env = 1.4;
    this.mal = { cay: new THREE.MeshStandardMaterial({ color: 0xd8ebe6, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.44, envMapIntensity: env, side: THREE.DoubleSide }), kahve: new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.18, metalness: 0, side: THREE.DoubleSide }) };
    this.ag = {}; for (const tur of ['cay', 'kahve']) this.ag[tur] = [0, 1, 2].map((q) => { const m = new THREE.InstancedMesh(kiymik(q), this.mal[tur], EN / 3); m.name = 'kiymik'; m.frustumCulled = false; m.castShadow = false; m.raycast = () => {}; m.visible = false; for (let i = 0; i < EN / 3; i++) m.setMatrixAt(i, YOK); c.motor.sahne.add(m); return m; }); this.sira = { cay: 0, kahve: 0 };
  }
  /** Ucan bardak. kap: kadeh grubunun kopyası, dolu 0-1 */
  at(tur, kap, p, v, dolu) { kap.scale.setScalar(1.5); kap.position.copy(p); kap.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; n.raycast = () => {}; } }); this.c.motor.sahne.add(kap); this.u.push({ tur, kap, p: p.clone(), v: v.clone(), ek: V(isaretliRastgele(0.4), isaretliRastgele(0.3), isaretliRastgele(0.4)).add(P0.copy(v).setY(0).normalize().cross(YUK).negate().multiplyScalar(1.6)).normalize(), don: rastgele(9, 15), dolu, t: 0, dam: 0 }); }
  tabak(tur, kap, p, v) { /* ayaktaki adam görsün diye izmarit gibi gerçeğinden büyük */ kap.scale.setScalar(1.85); kap.position.copy(p); kap.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; n.raycast = () => {}; } }); this.c.motor.sahne.add(kap); this.t.push({ tur, kap, p: p.clone(), v: v.clone(), q: kap.quaternion.clone(), w: V(isaretliRastgele(4), 0, isaretliRastgele(4)), sek: 0, hal: 'dus', t: 0 }); }

  _sac(p, v, n, tur, s = 1) { const r = tur === 'cay' ? [0x7a2c0a, 0x9a4413] : [0x2a150a, 0x3c2112]; for (let i = 0; i < n; i++) this.c.balistik.parcacikEkle({ konum: p.clone(), hiz: v.clone().multiplyScalar(0.25).add(V(isaretliRastgele(1.6 * s), rastgele(0.3, 1.9) * s, isaretliRastgele(1.6 * s))), renk: new THREE.Color(r[i & 1]), boyut: rastgele(0.018, 0.045), sure: rastgele(0.35, 0.8), yercekimi: 1, surukleme: 0.5 }); }
  _kir(u, n) {
    this.c.motor.sahne.remove(u.kap); ses.kirilma?.(u.tur, u.p); if (u.dolu > 0.05) this._sac(u.p, u.v, Math.round(10 + 26 * u.dolu), u.tur, 1.2);
    const h = u.v.length(), y = P0.copy(u.v).addScaledVector(n, -u.v.dot(n)).multiplyScalar(0.32).clone(); for (let i = 0; i < 26; i++) { const s = this.sira[u.tur]; this.sira[u.tur] = (s + 1) % EN; const e = { tur: u.tur, a: s % 3, no: (s / 3) | 0, p: u.p.clone().addScaledVector(n, 0.02).add(V(isaretliRastgele(0.03), rastgele(0, 0.03), isaretliRastgele(0.03))), v: y.clone().addScaledVector(n, rastgele(0.5, 2.4)).add(V(isaretliRastgele(1), rastgele(0, 0.9), isaretliRastgele(1)).multiplyScalar(0.5 + h * 0.10)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)), w: V(isaretliRastgele(1), isaretliRastgele(1), isaretliRastgele(1)).normalize(), d: rastgele(8, 26), s: rastgele(1.1, 3.1), t: 0 }; this.k = this.k.filter((q) => !(q.tur === e.tur && q.a === e.a && q.no === e.no)); this.k.push(e); }
    for (const m of this.ag[u.tur]) m.visible = true;
  }

  guncelle(dt) {
    if (!this.u.length && !this.t.length && !this.k.length) return; const D = this.D, h = Math.min(dt, 0.05);
    for (let i = this.u.length - 1; i >= 0; i--) {
      const u = this.u[i]; u.t += h; O.copy(u.p); u.v.y -= 9.8 * h; u.p.addScaledVector(u.v, h); u.kap.position.copy(u.p); u.kap.quaternion.premultiply(Q.setFromAxisAngle(u.ek, u.don * h));
      if (u.dolu > 0.05 && (u.dam += h) > 0.018) { u.dam = 0; u.dolu *= 0.94; this._sac(u.p, u.v, 2, u.tur, 0.35); }
      const z = D.zemin(u.p.x, O.y + 0.3, u.p.z); let vur = null; if (u.p.y < z + 0.02) { u.p.y = z + 0.02; vur = YUK; } else { const L = u.p.distanceTo(O); this._is ??= new THREE.Raycaster(); this._is.set(O, P0.copy(u.v).normalize()); this._is.far = L + 0.05; const v = this._is.intersectObjects(D.isinHedefleri ?? [], false)[0]; if (v) { u.p.copy(v.point); vur = v.face ? v.face.normal.clone().transformDirection(v.object.matrixWorld) : YUK; } else for (const d of [...(this.c.dalgalar?.dusmanlar ?? []), ...(this.c.birlik?.askerler ?? [])]) if (d.canli && d.konum && u.t > 0.06 && Math.hypot(d.konum.x - u.p.x, d.konum.z - u.p.z) < 0.34 && u.p.y > d.konum.y && u.p.y < d.konum.y + 1.85) { vur = P0.copy(u.v).setY(0).normalize().negate().clone(); if (this.c.dalgalar.dusmanlar.includes(d)) { d.hasarAl?.(14, 'kafa', P0.copy(u.v).normalize().clone(), 'bardak'); d.sasirma = Math.max(d.sasirma ?? 0, 1.4); } break; } }
      if (vur || u.t > 6) { this._kir(u, vur ?? YUK); this.u.splice(i, 1); }
    }
    for (const e of [...this.t]) this._tabak(e, h);
    let yaz = false; for (let i = this.k.length - 1; i >= 0; i--) {
      const e = this.k[i]; e.t += h; yaz = true; e.v.y -= 9.8 * h; e.p.addScaledVector(e.v, h); e.q.premultiply(Q.setFromAxisAngle(e.w, e.d * h)); const z = D.zemin(e.p.x, e.p.y + 0.2, e.p.z) + 0.0016; let bit = false;
      if (e.p.y < z) { e.p.y = z; if (e.v.y < -0.7) { if (e.v.y < -1.6 && Math.random() < 0.3) ses.kirilma?.('tik', e.p); e.v.y *= -0.32; e.v.x *= 0.6; e.v.z *= 0.6; e.d *= 0.6; } else { /* yan yatar */ O.set(0, 1, 0).applyQuaternion(e.q); if (O.y < 0) O.negate(); e.q.premultiply(Q.setFromUnitVectors(O, YUK)); bit = true; } }
      this.ag[e.tur][e.a].setMatrixAt(e.no, M.compose(e.p, e.q, O.setScalar(e.s))); if (bit || e.t > 5) this.k.splice(i, 1);
    }
    if (yaz) for (const L of Object.values(this.ag)) for (const m of L) if (m.visible) m.instanceMatrix.needsUpdate = true;
  }
  /** Düşer, bir iki seker, kenarında döne döne oturur. */
  _tabak(e, h) {
    e.t += h; const D = this.D;
    if (e.hal === 'dus') { e.v.y -= 9.8 * h; e.p.addScaledVector(e.v, h); const w = e.w.length(); if (w > 0.01) e.q.premultiply(Q.setFromAxisAngle(P0.copy(e.w).multiplyScalar(1 / w), w * h)); const z = D.zemin(e.p.x, e.p.y + 0.3, e.p.z) + 0.012; if (e.p.y < z) { e.p.y = z; ses.kirilma?.('tabak', e.p); if (e.sek++ < 1 && e.v.y < -1.2) { e.v.y *= -0.30; e.v.x *= 0.5; e.v.z *= 0.5; e.w.multiplyScalar(0.6); } else { e.hal = 'don'; e.t = 0; e.ac = 0.55; e.f = 0; O.set(0, 1, 0).applyQuaternion(e.q); e.yaw = Math.atan2(O.x, O.z); } } }
    else if (e.hal === 'don') { /* Euler diski: açı azaldıkça tınlama hızlanır */ e.ac = Math.max(0, e.ac - h * (0.30 + (0.55 - e.ac) * 0.9)); e.f += h * (7 + 5.5 / Math.sqrt(e.ac + 0.02)); const a = e.ac * 0.9; e.q.setFromAxisAngle(P0.set(Math.cos(e.f), 0, Math.sin(e.f)), a).multiply(Q.setFromAxisAngle(YUK, e.yaw - e.f * 0.12)); e.p.y = D.zemin(e.p.x, e.p.y + 0.3, e.p.z) + 0.022 + Math.sin(a) * 0.10; if ((e.sn = (e.sn ?? 0) - h) < 0 && e.ac > 0.02) { e.sn = 0.05 + e.ac * 0.22; ses.kirilma?.('tikirti', e.p); } if (e.ac <= 0) { e.hal = 'yat'; this.t.splice(this.t.indexOf(e), 1); this.yer.push(e.kap); while (this.yer.length > TABAK_EN) this.yer.shift().removeFromParent(); } }
    e.kap.position.copy(e.p); e.kap.quaternion.copy(e.q);
  }
  temizle() { for (const u of [...this.u, ...this.t]) u.kap.removeFromParent(); for (const n of this.yer) n.removeFromParent(); this.u.length = this.t.length = this.k.length = this.yer.length = 0; for (const L of Object.values(this.ag)) for (const m of L) { m.visible = false; for (let i = 0; i < EN / 3; i++) m.setMatrixAt(i, YOK); m.instanceMatrix.needsUpdate = true; } }
}

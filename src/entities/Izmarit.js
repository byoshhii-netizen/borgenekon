/* ============================================================
   Izmarit.js — ATILAN SİGARA

   Fiskeyle fırlar, havada takla atar, yere vurunca kıvılcım
   saçıp seker, yuvarlanıp yatar. Közü bir süre yanar, ince ince
   tüter, sonra söner; izmarit core/Dokuntu.js'e geçer ve hep
   yerde kalır.

   Bütün izmaritler iki örnekli ağdadır (gövde, köz): kırk tanesi
   iki çizim. Malzemeleri ortaktır, atılınca bir şey yok edilmez.
   Gerçek boyunun iki katına yakındır: ayaktaki adam yerde görsün.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rastgele, isaretliRastgele } from '../core/Utils.js';

const EN = 40, R = 0.0062, YANMA = 34, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const M = new THREE.Matrix4(), O = V(), YOK = V(0, 0, 0), K = V(), E = V(), Q = new THREE.Quaternion(), YUK = V(0, 1, 0);
/** x ekseni boyunca: filtre (-), kâğıt, kül (+). */
function govde() {
  const p = (r0, r1, L, x, renk) => { const g = new THREE.CylinderGeometry(r1, r0, L, 10).toNonIndexed(); g.rotateZ(-Math.PI / 2); g.translate(x, 0, 0); const c = new THREE.Color(renk), n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = 0.9 + 0.1 * Math.sin(i * 7.3); C.set([c.r * t, c.g * t, c.b * t], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g; };
  return mergeGeometries([p(R * 1.04, R * 1.0, 0.036, -0.024, 0xcf9350), p(R * 1.05, R * 1.05, 0.003, -0.005, 0xcaa24a), p(R, R * 0.98, 0.032, 0.0125, 0xf1ece0), p(R * 0.98, R * 0.7, 0.012, 0.0345, 0x4a4642)]);
}

export class Izmaritler {
  constructor(c) {
    const motor = c.motor; this.c = c; this.D = c.dunya; this.L = []; this.sira = 0;
    this.g = new THREE.InstancedMesh(govde(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), EN); this.k = new THREE.InstancedMesh(new THREE.SphereGeometry(R * 0.98, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 1.5, 0.22), toneMapped: false }), EN);
    this.no = c.dokuntu.turEkle('izmarit', this.g.geometry, this.g.material, { olcek: new THREE.Vector3(1.02, 1.25, 1.25) }); this.g.name = 'izmarit'; this.k.name = 'izmarit-koz'; for (const n of [this.g, this.k]) { n.frustumCulled = false; n.castShadow = false; n.receiveShadow = n === this.g; n.raycast = () => {}; M.compose(O, Q.identity(), YOK); for (let i = 0; i < EN; i++) n.setMatrixAt(i, M); motor.sahne.add(n); }
  }
  get b() { return this.c.balistik; }
  /** p: çıktığı yer, v: hızı, boy 0.45-1: ne kadar içildiği, yanik: közü var mı */
  at(p, v, { boy = 0.8, yanik = true, takla = 1 } = {}) {
    const i = this.sira; this.sira = (this.sira + 1) % EN; if (this.L[i]) this._birak(this.L[i]); const yan = K.copy(v).setY(0).normalize().cross(YUK).negate(); const e = this.L[i] = { i, p: p.clone(), v: v.clone(), q: new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), v.clone().normalize()), ek: yan.clone().multiplyScalar(-1).add(V(isaretliRastgele(0.35), isaretliRastgele(0.35), isaretliRastgele(0.35))).normalize(), don: rastgele(17, 25) * takla, boy, yan: yanik ? YANMA * rastgele(0.8, 1.2) : 0, t: 0, yerde: false, duman: 0 };
    return e;
  }
  /** Söndü: hesaptan çıkar, yerdeki kalıcı parçalara geçer. */
  _birak(e) { K.set(1, 0, 0).applyQuaternion(e.son ?? e.q); this.c.dokuntu.ekle(this.no, e.p.x, e.p.y, e.p.z, Math.atan2(-K.z, K.x)); this.L[e.i] = null; M.compose(O.set(0, 0, 0), Q.identity(), YOK); this.g.setMatrixAt(e.i, M); this.k.setMatrixAt(e.i, M); }
  _kivilcim(p, n) { for (let i = 0; i < n; i++) this.b?.parcacikEkle({ konum: p.clone(), hiz: V(isaretliRastgele(1.1), rastgele(0.5, 1.7), isaretliRastgele(1.1)), renk: new THREE.Color(5, rastgele(1.2, 2.4), 0.3), boyut: rastgele(0.012, 0.026), sure: rastgele(0.18, 0.5), yercekimi: 0.7, surukleme: 0.6 }); }
  guncelle(dt, oyuncu) {
    if (!this.L.length) return; let yaz = false;
    for (const e of this.L) {
      if (!e) continue; if (e.bitti) { this._birak(e); yaz = true; continue; } e.t += dt; yaz = true;
      if (!e.yerde) {
        const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let s = 0; s < n && !e.yerde; s++) {
          E.copy(e.p); e.v.y -= 9.8 * h; e.v.multiplyScalar(1 - 0.35 * h); e.p.addScaledVector(e.v, h); e.q.premultiply(Q.setFromAxisAngle(e.ek, e.don * h));
          if (!(e._d = ((e._d ?? 0) + 1) % 4) && !this.D.gorusAcikMi(E, e.p)) { e.p.copy(E); e.v.x *= -0.28; e.v.z *= -0.28; }
          const y = this.D.zemin(e.p.x, E.y + 0.05, e.p.z) + R; if (e.p.y > y) continue; e.p.y = y; if (e.yan > 0 && e.v.y < -1) this._kivilcim(e.p, 7);
          if (e.v.y < -0.75) { e.v.y *= -0.34; e.v.x *= 0.58; e.v.z *= 0.58; e.don *= 0.62; } else { e.yerde = true; const a = Math.atan2(e.v.z, e.v.x) + isaretliRastgele(1.2), N = this.D.arazi.normal?.(e.p.x, e.p.z, V()) ?? YUK; e.son = new THREE.Quaternion().setFromUnitVectors(YUK, Math.abs(this.D.arazi.yukseklik(e.p.x, e.p.z) - e.p.y) < 0.08 ? N : YUK).multiply(new THREE.Quaternion().setFromAxisAngle(YUK, -a)); e.yat = 0; }
        }
        if (e.yan > 0 && (e.duman -= dt) <= 0) { e.duman = 0.03; this.b?.parcacikEkle({ konum: e.p.clone(), hiz: V(0, 0.12, 0), renk: new THREE.Color(0xbfbab0), boyut: 0.035, sure: 0.5, yercekimi: -0.05, surukleme: 1.5, saydam: 0.25 }); }
      } else {
        /* son yuvarlanma, sonra ince duman */ if (e.yat < 1) { e.yat = Math.min(1, e.yat + dt * 5); e.q.slerp(e.son, e.yat); e.p.x += e.v.x * dt * (1 - e.yat); e.p.z += e.v.z * dt * (1 - e.yat); e.p.y = this.D.zemin(e.p.x, e.p.y + 0.1, e.p.z) + R; }
        if (e.yan > 0) { e.yan -= dt; if ((e.duman -= dt) <= 0) { e.duman = rastgele(0.12, 0.2); if (!oyuncu || oyuncu.distanceToSquared(e.p) < 400) { K.set(0.036, 0.006, 0).applyQuaternion(e.q).add(e.p); this.b?.parcacikEkle({ konum: K.clone(), hiz: V(isaretliRastgele(0.03), rastgele(0.22, 0.34), isaretliRastgele(0.03)), renk: new THREE.Color(0xc9c5bc), boyut: rastgele(0.03, 0.055), sure: rastgele(1.2, 2.2), yercekimi: -0.03, surukleme: 0.8, saydam: 0.3 * Math.min(1, e.yan / 8) }); } } } else e.bitti = true;
      }
      O.set(e.boy * 1.25, 1.25, 1.25); this.g.setMatrixAt(e.i, M.compose(e.p, e.q, O)); const c = e.yan > 0 ? Math.min(1, e.yan / 6) * (0.86 + 0.14 * Math.sin(e.t * 7 + e.i)) : 0; K.set(0.0506 * e.boy, 0, 0).applyQuaternion(e.q).add(e.p); O.setScalar(c * 1.2); this.k.setMatrixAt(e.i, M.compose(K, e.q, O));
    }
    if (yaz) { this.g.instanceMatrix.needsUpdate = true; this.k.instanceMatrix.needsUpdate = true; }
  }
  temizle() { this.L.length = 0; this.sira = 0; M.compose(O.set(0, 0, 0), Q.identity(), YOK); for (let i = 0; i < EN; i++) { this.g.setMatrixAt(i, M); this.k.setMatrixAt(i, M); } this.g.instanceMatrix.needsUpdate = this.k.instanceMatrix.needsUpdate = true; }
}

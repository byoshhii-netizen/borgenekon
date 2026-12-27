/* ============================================================
   KatiKabuk.js — MODELİN GERÇEK ŞEKLİYLE ÇARPIŞMA

   Uçağın kanadı, helikopterin kuyruğu ve pervanesi, tankın
   namlusu tek bir kutuya sığmaz: kutu ya kanadın altını kapatır
   ya da içinden geçirir. Model bir kez çeyrek metrelik hücrelere
   işlenir; her hücre hangi yükseklikte dolu olduğunu 32 bitte
   taşır. Sorgu yalnız gövdenin çevresindeki birkaç hücreye bakar.
   ============================================================ */
import * as THREE from 'three';

const H = 0.25, D = 0.2, TERS = new THREE.Matrix4(), P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4();
export class KatiKabuk {
  /** kok: gövdenin kökü; atla(n): kabuğa girmeyecek dallar */
  constructor(kok, { atla = null } = {}) {
    this.kok = kok; this.h = new Map(); kok.updateWorldMatrix(true, true); N.copy(kok.matrixWorld).invert(); let y0 = 1e9; const L = [];
    const gez = (n) => { if (atla?.(n)) return; const p = n.isMesh && n.geometry?.attributes.position; if (p && !n.isInstancedMesh && !(n.material?.transparent && n.material.opacity < 0.2)) { M.multiplyMatrices(N, n.matrixWorld); const ix = n.geometry.index, s = ix ? ix.count : p.count; for (let i = 0; i + 2 < s; i += 3) { const v = [A, B, C]; for (let q = 0; q < 3; q++) v[q].fromBufferAttribute(p, ix ? ix.getX(i + q) : i + q).applyMatrix4(M); const u = Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)), k = Math.min(60, Math.ceil(u / 0.2)); for (let a = 0; a <= k; a++) for (let b = 0; b <= k - a; b++) { const s1 = a / k, s2 = b / k; P.copy(A).multiplyScalar(1 - s1 - s2).addScaledVector(B, s1).addScaledVector(C, s2); y0 = Math.min(y0, P.y); L.push(P.x, P.y, P.z); } } } for (const c of n.children) gez(c); };
    gez(kok); this.y0 = y0; this.r = 0; for (let i = 0; i < L.length; i += 3) { const k = (Math.floor(L[i] / H) + 512) * 1024 + Math.floor(L[i + 2] / H) + 512, b = Math.min(31, Math.floor((L[i + 1] - y0) / D)); this.h.set(k, (this.h.get(k) ?? 0) | (1 << b)); this.r = Math.max(this.r, Math.abs(L[i]), Math.abs(L[i + 2])); }
  }
  /** Gövdeyi iter; üstüne basılacak alçak yüzey varsa kotunu `ust`e yazar. @returns {boolean} itildi mi */
  coz(k, r, boy, adim = 0.45) {
    this.ust = -Infinity; const e = this.kok.matrixWorld.elements, dx = k.x - e[12], dz = k.z - e[14]; if (dx * dx + dz * dz > (this.r * 1.45 + r) ** 2) return false; TERS.copy(this.kok.matrixWorld).invert(); let oldu = false;
    for (let t = 0; t < 3; t++) {
      P.copy(k).applyMatrix4(TERS); const alt = P.y - this.y0, b0 = Math.max(0, Math.floor((alt + adim) / D)), b1 = Math.min(31, Math.floor((alt + boy) / D)); let maske = 0; for (let b = b0; b <= b1; b++) maske |= 1 << b; let bas = 0; for (let b = Math.max(0, Math.floor((alt - 0.5) / D)); b < b0; b++) bas |= 1 << b; const cx = Math.floor(P.x / H), cz = Math.floor(P.z / H), R = Math.ceil(r / H) + 1; let en = null, eu = r + H * 0.55, ix = 0, iz = 0;
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const v = this.h.get((cx + a + 512) * 1024 + cz + b + 512); if (!v) continue; const x = (cx + a + 0.5) * H - P.x, z = (cz + b + 0.5) * H - P.z, u = Math.hypot(x, z); if (u < r * 0.75 && v & bas && !(v & maske)) this.ust = Math.max(this.ust, 31 - Math.clz32(v & bas)); if (!(v & maske)) continue; if (u < eu) { const w = r + H * 0.55 - u; ix -= x / (u || 1) * w; iz -= z / (u || 1) * w; if (!en || u < en) en = u || 1e-3; } }
      if (en === null) break; const m = Math.hypot(ix, iz); if (m < 1e-4) break; const g = r + H * 0.55 - en; P.x += ix / m * g; P.z += iz / m * g; const y = k.y; P.applyMatrix4(this.kok.matrixWorld); k.x = P.x; k.z = P.z; k.y = y; oldu = true;
    }
    if (this.ust > -Infinity) { P.copy(k).applyMatrix4(TERS); P.y = this.y0 + (this.ust + 1) * D - 0.04; this.ust = P.applyMatrix4(this.kok.matrixWorld).y; } return oldu;
  }
}

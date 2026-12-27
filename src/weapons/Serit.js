/* ============================================================
   Serit.js — FİŞEK ŞERİDİ

   Makineli tüfekte şerit süs değildir: her atışta bir bakla
   ilerler, fişek tepsiye çıkar, boşalan baklalar öbür yandan
   sarkar. Sandıkta kaç fişek kaldıysa tırmanan da o kadardır.

   Yol, silahın enine düzleminde [y, z] noktalarıyla verilir;
   'besle' noktası namlunun arkasıdır.
   ============================================================ */
import * as THREE from 'three';

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), BIR = new THREE.Vector3(1, 1, 1), SIFIR = new THREE.Matrix4().makeScale(0, 0, 0), X = new THREE.Vector3(1, 0, 0);
const tornaX = (p, d = 10) => new THREE.LatheGeometry(p.map(([x, r]) => new THREE.Vector2(Math.max(r, 1e-5), x)), d).rotateZ(-Math.PI / 2);

/** Fişek geometrisi: kovan ve çekirdek. Uç +X. */
export function fisekGeo(boy, r) {
  const k = boy * 0.70, o = boy * 0.62;
  return { kovan: tornaX([[0, 0], [0, r * 1.12], [boy * 0.02, r * 1.12], [boy * 0.028, r * 0.93], [boy * 0.04, r], [o * 0.9, r * 0.95], [o, r * 0.66], [k, r * 0.64], [k, 0]]), cekirdek: tornaX([[k, r * 0.6], [k + boy * 0.10, r * 0.58], [k + boy * 0.21, r * 0.36], [boy, 0]]) };
}

export class Serit {
  /**
   * yol: [[y,z],...] sandıktan boş çıkışa · besle: yol üzerinde besleme oranı (0-1)
   * x: fişek tabanı · boy, r: fişek · adim: bakla aralığı · bos: sarkan boş bakla
   */
  constructor({ yol, besle, x, boy, r, adim, bos = 6, mal }) {
    this.egri = new THREE.CatmullRomCurve3(yol.map(([y, z]) => new THREE.Vector3(0, y, z)), false, 'centripetal'); this.L = this.egri.getLength(); this.sB = this.L * besle; this.x = x; this.adim = adim; this.bos = bos;
    this.n = Math.floor(this.sB / adim) + 2; this.grup = new THREE.Group(); this.grup.name = 'serit'; this.kay = 0; this.atilan = 99; const F = fisekGeo(boy, r), kur = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = false; q.raycast = () => {}; this.grup.add(q); return q; };
    this.kovan = kur(F.kovan, mal.kovan, this.n); this.uc = kur(F.cekirdek, mal.cekirdek, this.n);
    /* bakla: kovanı saran yarım bilezik, komşuya tutunan dil */ const b = new THREE.CylinderGeometry(r * 1.16, r * 1.16, boy * 0.34, 10, 1, true, 0.5, Math.PI * 2 - 1.0).rotateZ(-Math.PI / 2).translate(boy * 0.36, 0, 0); mal.bakla.side = THREE.DoubleSide; this.bakla = kur(b, mal.bakla, this.n + bos); this._son = ''; this.yaz(999);
  }
  _yer(s, cik) { const t = Math.min(1, Math.max(0, s / this.L)); this.egri.getPointAt(t, P); this.egri.getTangentAt(t, this._t ??= new THREE.Vector3()); Q.setFromAxisAngle(X, Math.atan2(this._t.z, this._t.y)); return cik.compose(P.setX(this.x), Q, BIR); }
  /** mermi: sandık + şeritte kalan; kay: 1 -> 0, son baklanın kalan yolu. gir: 0..1 yeni şerit sürülüyor. */
  yaz(mermi, kay = 0, gir = 1) {
    const im = mermi + '|' + kay.toFixed(3) + '|' + gir.toFixed(3) + '|' + Math.min(this.atilan, this.bos); if (im === this._son) return; this._son = im;
    for (let i = 0; i < this.n; i++) { const s = this.sB - (i + kay + (1 - gir) * this.n) * this.adim, var_ = i < mermi && s > 0 && !(i === 0 && kay > 0.96); const m = var_ ? this._yer(s, M4) : SIFIR; this.kovan.setMatrixAt(i, m); this.uc.setMatrixAt(i, m); this.bakla.setMatrixAt(i, m); }
    for (let j = 0; j < this.bos; j++) { const s = this.sB + (j + 1 - kay) * this.adim; this.bakla.setMatrixAt(this.n + j, j < this.atilan && gir >= 1 && s < this.L ? this._yer(s, M4) : SIFIR); }
    for (const q of [this.kovan, this.uc, this.bakla]) q.instanceMatrix.needsUpdate = true;
  }
}

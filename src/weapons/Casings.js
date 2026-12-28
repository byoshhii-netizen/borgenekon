/* ============================================================
   Casings.js — BOŞ KOVANLAR

   Fırlar, çınlayarak seker, yuvarlanıp yatar. Duran kovan
   core/Dokuntu.js'e geçer ve oyunun sonuna kadar yerde kalır.
   Burada yalnız havadakiler hesaplanır.
   ============================================================ */
import * as THREE from 'three';
import { ses } from '../core/Audio.js';
import { rastgele, isaretliRastgele } from '../core/Utils.js';
import { SILAHLAR } from './WeaponRegistry.js';

const YERCEKIMI = -17.5, EN = 96, YATIK = new THREE.Euler(0, 0, Math.PI / 2);
/** Tornadan kovan: tırnak yivi, omuz, ağız; içi karanlık. +Y ağız. */
function kovanGeo({ cap: r, boy: L }) {
  const boyun = L > r * 3.6 && r < 0.018, P = [[0, 0], [r, 0], [r * 1.02, L * 0.012], [r * 1.02, L * 0.03], [r * 0.86, L * 0.045], [r * 0.86, L * 0.065], [r, L * 0.085], [r * 0.97, L * (boyun ? 0.72 : 0.985)]]; if (boyun) P.push([r * 0.64, L * 0.84], [r * 0.63, L * 0.995]); const a = P.at(-1)[0]; P.push([a, L], [a * 0.9, L], [a * 0.88, L * 0.6], [0, L * 0.58]);
  const g = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y - L / 2)), 14); const p = g.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const h = Math.hypot(p.getX(i), p.getZ(i)), ic = p.getY(i) > L * 0.05 && h < a * 0.95 ? 0.12 : p.getY(i) < -L * 0.49 && h < r * 0.3 ? 0.55 : 1; C.set([ic, ic, ic], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
export class KovanYoneticisi {
  constructor(motor, dunya, dokuntu) {
    this.motor = motor; this.dunya = dunya; this.dok = dokuntu; this.havuzlar = new Map(); this.kok = new THREE.Group(); this.kok.name = 'kovanlar'; motor.sahne.add(this.kok); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._o = new THREE.Vector3(1, 1, 1);
    /* bütün türler baştan kurulur: ilk mermide malzeme derlenmez, kayıttaki kovanın türü bilinir */ for (const [k, t] of Object.entries(SILAHLAR)) if (t.kovan) this._havuz(k, t.kovan); this._havuz('akkor', { boy: 0.102, cap: 0.030, renk: 0xb58a2a }); /* eski kayıttaki doçka kovanı */ this._havuz('docka', { boy: 0.105, cap: 0.022, renk: 0xb58a2a });
  }
  _havuz(tur, K) {
    const anahtar = `${K.cap}/${K.boy}/${K.renk}`; let h = this.havuzlar.get(anahtar); if (h) return h; const geo = kovanGeo(K), mal = (this._mal ??= new Map()).get(K.renk) ?? new THREE.MeshStandardMaterial({ color: K.renk, roughness: 0.27, metalness: K.renk === 0xb02820 ? 0.05 : 0.94, vertexColors: true, side: THREE.DoubleSide }); this._mal.set(K.renk, mal); const n = new THREE.InstancedMesh(geo, mal, EN); n.instanceMatrix.setUsage(THREE.DynamicDrawUsage); n.frustumCulled = false; n.count = 0; this.kok.add(n);
    h = { n, L: [], no: this.dok.turEkle('k' + anahtar, geo, mal, { yat: YATIK, pay: K.cap }) }; this.havuzlar.set(anahtar, h); return h;
  }
  firlat(tur, K, konum, yonSag, yonUst, hiz = 1) {
    const h = this._havuz(tur, K); if (h.L.length >= EN) this._yatir(h, h.L.shift()); const v = new THREE.Vector3().addScaledVector(yonSag, rastgele(2.1, 3.4) * hiz).addScaledVector(yonUst, rastgele(1.3, 2.4) * hiz); v.x += isaretliRastgele(0.6); v.z += isaretliRastgele(0.6);
    h.L.push({ p: konum.clone(), v, a: new THREE.Euler(rastgele(0, 6.28), rastgele(0, 6.28), rastgele(0, 6.28)), d: new THREE.Vector3(isaretliRastgele(22), isaretliRastgele(22), isaretliRastgele(22)), r: K.cap, ses: 0 });
  }
  _yatir(h, d) { const y = this.dunya.zemin(d.p.x, d.p.y + 0.3, d.p.z); this.dok.ekle(h.no, d.p.x, Math.min(d.p.y, y + 0.02) < y - 0.3 ? d.p.y : y, d.p.z, rastgele(0, 6.28)); }
  guncelle(dt) {
    for (const h of this.havuzlar.values()) {
      if (!h.L.length) { if (h.n.count) h.n.count = 0; continue; }
      for (let i = h.L.length - 1; i >= 0; i--) { const d = h.L[i], y0 = d.p.y; d.v.y += YERCEKIMI * dt; d.p.addScaledVector(d.v, dt); d.a.x += d.d.x * dt; d.a.y += d.d.y * dt; d.a.z += d.d.z * dt; const z = this.dunya.zemin(d.p.x, y0 + 0.1, d.p.z) + d.r; if (d.p.y > z) continue; d.p.y = z; if (d.ses < 2 && d.v.y < -1.2) { ses.kovanCarpti(d.p); d.ses++; } if (d.v.y < -0.75) { d.v.y *= -0.34; d.v.x *= 0.62; d.v.z *= 0.62; d.d.multiplyScalar(0.55); } else { this._yatir(h, d); h.L.splice(i, 1); } }
      h.L.forEach((d, i) => { h.n.setMatrixAt(i, this._m.compose(d.p, this._q.setFromEuler(d.a), this._o)); }); h.n.count = h.L.length; h.n.instanceMatrix.needsUpdate = true;
    }
  }
  temizle() { for (const h of this.havuzlar.values()) { h.L.length = 0; h.n.count = 0; } }
  yikim() { this.motor.sahne.remove(this.kok); this.havuzlar.clear(); }
}

/* ============================================================
   Yansima.js — DÜZLEMSEL YANSIMA

   Yağmurdan sonra asfaltta, avluda, çamurlu yolda kalan su,
   önündeki binayı, ağacı, tankı ve askeri gerçekten yansıtır.
   Dünya, su düzleminin altına aynalanmış ikinci bir kameradan
   küçük bir hedefe çizilir; ıslak yüzeyler oradan okur
   (bkz. Ortam.js: yansit).

   Ucuz tutmak için: yakında birikinti yoksa hiç çizilmez; yalnız
   80 metre içindeki iri nesneler girer; arazi, ot, çakıl girmez;
   gölge haritası yeniden kurulmaz. Gök payı HDR haritadan gelir.
   ============================================================ */
import { sulariBul } from '../world/SuYuzeyi.js';
import * as THREE from 'three';
import { ayarlar } from './Settings.js';
import { MOBIL } from './Donanim.js';
import { ORTAM, BOS_DOKU } from './Ortam.js';
import { HEPSI } from './Ortme.js';

const ALMA = /^(arazi|dis-arazi|cimen|cali|camur|lastik|yol-|su-|patlama|yagmur|teller|ortme|kaya-karsi|duman|kivilcim)/;

export class Yansima {
  constructor(motor, dunya) {
    this.m = motor; this.D = dunya; this.guc = 0; this.t = 0; this.y = null; this.k = 0; this.sahne = new THREE.Scene(); this.sahne.matrixWorldAutoUpdate = false; this.sahne.matrixAutoUpdate = false; this.bos = this.sahne.children;
    this.kam = new THREE.PerspectiveCamera(); this.kam.matrixAutoUpdate = false; this.kam.matrixWorldAutoUpdate = false; this.kam.layers.mask = HEPSI & ~2; this.h = null;
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3(); this._c = new THREE.Vector3(); this._d = new THREE.Matrix4(); this._pl = new THREE.Plane(); this._q = new THREE.Vector4(); this._w = new THREE.Vector4(); this.liste = []; this.K = new THREE.Color();
  }
  _hedef() { const w = Math.max(64, Math.round(this.m.hedef.width * (ayarlar.sade ? 0.42 : 0.55))), h = Math.max(36, Math.round(this.m.hedef.height * (ayarlar.sade ? 0.42 : 0.55))); if (!this.h) this.h = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); else if (this.h.width !== w || this.h.height !== h) this.h.setSize(w, h); return this.h; }
  /** Yansıyacaklar saniyede bir seçilir. */
  _topla(p) {
    const L = [], G = this.m.golge?.hareketli, s = this._a, gez = (n, yakin) => {
      if (!n.visible) return; if (n.isLight) L.push(n);
      else if ((n.isMesh || n.isSkinnedMesh) && !ALMA.test(n.name) && n.renderOrder < 900) { if (n.isInstancedMesh) { if (n.name.startsWith('agac')) L.push(n); } else if (n.isSkinnedMesh) { s.setFromMatrixPosition(n.matrixWorld); if (s.distanceToSquared(p) < 900) L.push(n); } else { const g = n.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius * (n.matrixWorld.elements[0] ? n.matrixWorld.getMaxScaleOnAxis() : 1), u = s.copy(g.boundingSphere.center).applyMatrix4(n.matrixWorld).distanceTo(p) - r; if (u < 80 && r < 90 && (r > 1.1 || u < 16) && r / Math.max(u, 1) > 0.03) L.push(n); } }
      else if (n.isSprite) return;
      if (ALMA.test(n.name)) return; if (G?.has(n) && s.setFromMatrixPosition(n.matrixWorld).distanceToSquared(p) > 2500) return; for (const c of n.children) gez(c, yakin);
    }; gez(this.m.sahne, false); this.liste = L;
  }
  /** Yakında su var mı? */
  _gerek(p) { this.su = sulariBul(p.x, p.z, 30); if (this.su || ORTAM.uBirik.value > 0.05) return true; const c = this.D.camur; if (!c) return false; for (const q of c.parcalar) if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 26 ** 2) return true; return false; }

  ciz(kam, dt = 1 / 60) {
    const p = kam.position; if ((this.t -= dt) <= 0) { this.t = 0.9; this.ist = !MOBIL && ayarlar.al('duzlemselYansima') !== false && this.m.sonIslem.kis < 2 && !this.D.siginaktaMi?.(p.x, p.y, p.z) && p.y - this.D.arazi.yukseklik(p.x, p.z) < 26 && this._gerek(p); if (this.ist) this._topla(p); }
    this.guc += ((this.ist ? 1 : 0) - this.guc) * Math.min(1, dt * 3); if (this.guc < 0.02) { ORTAM.uPlanG.value = 0; return; } ORTAM.uPlanG.value = Math.min(1, this.guc * 1.05);
    /* sade görüntüde iki karede bir: eski görüntü kendi matrisiyle okunur, kaymaz */ if (ayarlar.sade && (this.k++ & 1) && this.h && this._son && this._son.distanceToSquared(p) < 1) return; (this._son ??= new THREE.Vector3()).copy(p);
    const a = this._a.set(0, 0, -1).transformDirection(kam.matrixWorld), x = p.x + a.x * 5, z = p.z + a.z * 5, yh = this.su && (sulariBul(p.x + a.x * 9, p.z + a.z * 9, 5) || !(ORTAM.uBirik.value > 0.05)) ? this.su.y : this.D.zemin(x, p.y, z) + 0.03; this.y = this.y === null || Math.abs(this.y - yh) > 1.5 ? yh : this.y + (yh - this.y) * 0.15; const y0 = this.y; if (p.y < y0 + 0.05) return;
    /* aynadaki kamera */ const v = this.kam, b = this._b.copy(p).add(a); v.position.set(p.x, 2 * y0 - p.y, p.z); v.up.set(0, 1, 0).applyQuaternion(kam.getWorldQuaternion(this._qt ??= new THREE.Quaternion())); v.up.y *= -1; b.y = 2 * y0 - b.y; v.up.multiplyScalar(-1); v.lookAt(b); v.updateMatrix(); v.matrixWorld.copy(v.matrix); v.matrixWorldInverse.copy(v.matrixWorld).invert(); v.projectionMatrix.copy(kam.projectionMatrix); v.near = kam.near; v.far = kam.far;
    const M = ORTAM.uPlanM.value; M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    /* su altı kesilir: yakın düzlem suyun üstüne yatırılır */ const P = v.projectionMatrix, pl = this._pl.setFromNormalAndCoplanarPoint(this._c.set(0, 1, 0), b.set(0, y0 - 0.02, 0)).applyMatrix4(v.matrixWorldInverse), c = this._w.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = P.elements, q = this._q; q.x = (Math.sign(c.x) + e[8]) / e[0]; q.y = (Math.sign(c.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14]; c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; v.projectionMatrixInverse.copy(P).invert();
    const R = this.m.render, h = this._hedef(), eski = R.getRenderTarget(), ak = R.getClearAlpha(), ac = R.autoClear, gz = this.m.golge; R.getClearColor(this.K); this.sahne.children = this.liste; this.sahne.fog = this.m.sahne.fog; this.sahne.environment = this.m.sahne.environment; ORTAM.uPlanT.value = BOS_DOKU; const pg = ORTAM.uPlanG.value; ORTAM.uPlanG.value = 0;
    void gz; R.setRenderTarget(h); R.setClearColor(0, 0); R.autoClear = false; R.clear(true, true, false); try { R.render(this.sahne, v); } finally { this.sahne.children = this.bos; R.autoClear = ac; R.setClearColor(this.K, ak); R.setRenderTarget(eski); ORTAM.uPlanT.value = h.texture; ORTAM.uPlanG.value = pg; }
  }
  yikim() { this.h?.dispose(); }
}

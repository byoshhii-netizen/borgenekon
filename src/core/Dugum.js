/* ============================================================
   Dugum.js — SAHNE AĞACINI UCUZA DOLAŞMAK

   three.js her karede sahnedeki BÜTÜN düğümlerin (5000+) matrisini
   yeniden kurar; görünmeyen karşı ülke, kapalı evlerin içi, hiç
   kıpırdamayan taş dahil. Eski işlemcide bu tek başına 5-6 ms'dir.

     · Görünmeyen dala girilmez; görünür olunca bir kez tazelenir.
     · Duran nesnenin yerel matrisi kurulmaz. Her karede bir avuç
       düğüm yoklanır; yeri gerçekten değişen kalıcı olarak
       hareketli sayılır.
   ============================================================ */
import * as THREE from 'three';
import { katmanYaz } from './Ortme.js';

const O = THREE.Object3D.prototype, ASIL = O.updateMatrixWorld;

function gez(n, zorla, kok) {
  if (n.visible === false) { n._uyudu = true; return; }
  if (n._uyudu) { n._uyudu = false; zorla = true; if (n._dur) n.updateMatrix(); }
  if (n.updateMatrixWorld !== ASIL && !kok) { n.updateMatrixWorld(zorla); return; }
  if (n.matrixAutoUpdate) n.updateMatrix();
  if (n.matrixWorldNeedsUpdate || zorla) {
    if (n.matrixWorldAutoUpdate) { if (n.parent === null) n.matrixWorld.copy(n.matrix); else n.matrixWorld.multiplyMatrices(n.parent.matrixWorld, n.matrix); }
    n.matrixWorldNeedsUpdate = false; zorla = true;
  }
  const L = n.children; for (let i = 0, l = L.length; i < l; i++) gez(L[i], zorla);
}

export class DugumYoneticisi {
  constructor(sahne) { this.sahne = sahne; this.L = []; this.i = 0; const Y = this; sahne.updateMatrixWorld = function (zorla) { Y.yokla(); gez(this, zorla, true); }; }
  /** Kökün altındaki her şey duruyor sayılır; kıpırdayan kendini belli eder. */
  durdur(kok) { kok.updateMatrixWorld(true); kok.traverse((n) => { if (n === kok || !n.matrixAutoUpdate || n._dur || n.isCamera || n.isLight || n.isSkinnedMesh || n.isBone) return; n.matrixAutoUpdate = false; n._dur = true; this.L.push(n); }); }
  yokla() {
    const L = this.L; let k = Math.min(140, L.length);
    while (k-- > 0) {
      if (this.i >= L.length) this.i = 0; const n = L[this.i], e = n.matrix.elements, p = n.position, s = n.scale;
      if (!n.parent) { L[this.i] = L.at(-1); L.pop(); if (!L.length) return; continue; }
      if (n.visible && (Math.abs(e[12] - p.x) + Math.abs(e[13] - p.y) + Math.abs(e[14] - p.z) > 1e-4 || this._dondu(n, e, s))) { n.matrixAutoUpdate = true; n._dur = false; n._ufakGizli = n._arka = false; n.layers.mask = 1; L[this.i] = L.at(-1); L.pop(); if (!L.length) return; continue; }
      this.i++;
    }
  }
  /* Ekranda birkaç pikselden küçük kalan parça çizilmez. Görünürlüğe
     dokunulmaz (onu oyun yönetiyor): parça, ana kameranın bakmadığı
     katmana alınır (bkz. Ortme.js); gölge ve güvenlik kameraları onu yine görür. */
  ufaklariGizle(kamera, boy, esik = 3) {
    const L = this.L; if (!L.length) return; const p = kamera.position, k = boy / (2 * Math.tan(kamera.fov * 0.00873)) * 2 / esik; let s = Math.min(this.acele > 0 ? 1600 : 320, L.length); if (this.acele > 0) this.acele--;
    while (s-- > 0) {
      this.u = ((this.u ?? 0) + 1) % L.length; const n = L[this.u]; if (!n.isMesh || n.isInstancedMesh || !n.geometry) continue;
      let r = n._ufak; if (r === undefined) { const g = n.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); r = n._ufak = g.boundingSphere.radius * n.matrixWorld.getMaxScaleOnAxis(); }
      if (!(r < 9)) continue; /* parça durur ama bağlı olduğu araç gider: merkez her yoklamada dünyadan okunur (fabrikadan çıkan kamyonun tekeri siliniyordu) */ (n._mer ??= new THREE.Vector3()).copy(n.geometry.boundingSphere.center).applyMatrix4(n.matrixWorld); const c = n._mer, sinir = r * k * (n._ufakGizli ? 1 : 1.12) + r, x = c.x - p.x, y = c.y - p.y, z = c.z - p.z;
      const g = x * x + y * y + z * z > sinir * sinir; if (g !== !!n._ufakGizli) { n._ufakGizli = g; katmanYaz(n); }
    }
  }
  _dondu(n, e, s) { const q = n.quaternion, x2 = q.x + q.x, y2 = q.y + q.y, z2 = q.z + q.z; return Math.abs(e[0] - (1 - (q.y * y2 + q.z * z2)) * s.x) + Math.abs(e[2] + (q.w * y2 - q.x * z2) * s.x) + Math.abs(e[5] - (1 - (q.x * x2 + q.z * z2)) * s.y) + Math.abs(e[6] - (q.y * z2 + q.w * x2) * s.y) + Math.abs(e[1] - (q.x * y2 + q.w * z2) * s.x) > 1e-4; }
}
/** Bilerek oynatılan parça (kapı, radar): ilk karesinden itibaren izlenir. */
export function kipirdar(n) { n.traverse((q) => { q.matrixAutoUpdate = true; if (q._dur) { q._dur = false; q._ufakGizli = q._arka = false; q.layers.mask = 1; } }); }
/** Saydam ve çift yüzlü malzeme iki kez değil bir kez çizilir. */
export function saydamlariTekle(...kokler) { for (const k of kokler) k.traverse((n) => { for (const m of [].concat(n.material ?? [])) if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; }); }

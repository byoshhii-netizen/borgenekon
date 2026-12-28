/* ============================================================
   Tutunan.js — BİR YERE TUTUNAN ELLER

   Silah tutmayan iki el dünyanın içinde durur: merdiven basamağını
   kavrar, sürünürken toprağa yapışır. Direksiyondaki kavrayışla
   aynı duruş kullanılır; kol dirsekten omuza bağlanır.

   yer(taraf, p, ileri, yukari, omuz)
     p      kavranan nokta (dünya)
     ileri  bakan kişiden kavranan şeye doğru
     yukari elin üstü; çubuk ikisine dik uzanır
   ============================================================ */
import * as THREE from 'three';
import { elYap } from './El.js';

const TUT = { k: [-0.002, -0.002, -0.042], a: [-1.079, -1.501, -0.315], p: [[0.825, 1.214, 0.907, 0.082], [0.937, 1.414, 0.719, 0.009], [0.911, 1.216, 1.005, -0.094], [0.711, 1.126, 0.372, -0.152]], b: [0.054, -0.005, -0.472, 0.983] };
const YER = { p: [[0.42, 0.62, 0.40, 0.10], [0.46, 0.66, 0.38, 0.02], [0.44, 0.60, 0.42, -0.07], [0.36, 0.52, 0.30, -0.16]], b: [0.02, -0.05, -0.22, 0.45] };
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();

export class TutunanEller {
  constructor(sahne) {
    this.kok = new THREE.Group(); this.kok.name = 'tutunan-eller'; this.kok.visible = false; sahne.add(this.kok); this.el = {}; this.durus = '';
    for (const t of ['sag', 'sol']) { const e = this.el[t] = elYap(t); e.grup.matrixAutoUpdate = false; this.kok.add(e.grup); }
    this.F = new THREE.Matrix4().compose(new THREE.Vector3(...TUT.k), new THREE.Quaternion().setFromEuler(new THREE.Euler(...TUT.a)), new THREE.Vector3(1, 1, 1)); this.B = new THREE.Matrix4(); this.S1 = new THREE.Matrix4().makeScale(-1, 1, 1); this.S2 = new THREE.Matrix4().makeScale(1, 1, -1); this.poz('cubuk');
  }
  poz(d) { if (this.durus === d) return; this.durus = d; const q = d === 'yer' ? YER : TUT; for (const t in this.el) this.el[t].parmaklariAyarla(q.p, q.b); }
  yer(t, p, ileri, yukari, omuz) {
    this.kok.visible = true; const e = this.el[t]; e.grup.visible = true; Z.copy(ileri).normalize(); X.crossVectors(yukari, Z).normalize(); Y.crossVectors(Z, X); this.B.makeBasis(X, Y, Z).setPosition(p); const M = e.grup.matrix.copy(this.B); if (t === 'sol') M.multiply(this.S1); M.multiply(this.F); if (t === 'sol') M.multiply(this.S2);
    M.decompose(e.grup.position, e.grup.quaternion, e.grup.scale); e.grup.updateMatrixWorld(true); e.kolBagla(omuz); e.grup.updateMatrixWorld(true);
  }
  gizle(t) { this.el[t].grup.visible = false; }
  kapat() { this.kok.visible = false; }
}

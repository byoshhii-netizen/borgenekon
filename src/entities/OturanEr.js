/* ============================================================
   OturanEr.js — KASADA OTURAN ERLER

   Tırın arkasındaki on altı asker on altı ayrı karakter değildir:
   bir er oturma duruşunda bir kez pişirilir, kasada örnek olarak
   çoğaltılır (kasa başına iki çizim). Er aşağı atlayınca örneği
   silinir, yerine gerçeği iner (bkz. Kapilar.dusman).
   ============================================================ */
import * as THREE from 'three';
import { Dusman } from './Enemy.js';
import { bedenGeometrisi, bedenMalzemesi } from './Beden.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PISMIS = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();

function pisir(tur, dunya) {
  let r = PISMIS.get(tur); if (r) return r; const d = new Dusman(tur, dunya, { zorlukCarpan: 1, dalga: 1 }); d.dogur(V()); d.konum.set(0, 0, 0); d.yaw = 0; d.hiz.set(0, 0, 0); d.kok.position.set(0, 0, 0); d.kok.rotation.set(0, 0, 0);
  const G = d.govde, b = d.bacaklar; G.position.set(0, -0.4, 0); G.rotation.set(0.10, 0, 0); for (const y of ['sol', 'sag']) { b[y].kalca.rotation.set(-1.38, 0, y === 'sag' ? 0.10 : -0.10); b[y].diz.rotation.set(1.46, 0, 0); } if (d.kafaGrup) d.kafaGrup.rotation.set(0.12, 0.1, 0);
  const t = d.silahTasiyici; if (t) { t.position.set(0.02, 0.86, 0.36); t.rotation.set(-1.32, 0, 0.12); } d.kok.updateMatrixWorld(true); d._koluHedefe?.('sag', V(0.10, 0.98, 0.33)); d._koluHedefe?.('sol', V(-0.07, 1.16, 0.34)); d.kok.updateMatrixWorld(true); d.beden.skeleton.update();
  const g = bedenGeometrisi(d.gorunum, 2), P = g.attributes.position, N = g.attributes.normal, n = P.count, p = new Float32Array(n * 3), m = new Float32Array(n * 3), a = V(), c = V(), s = d.beden; const eskiG = s.geometry; s.geometry = g;
  for (let i = 0; i < n; i++) { a.fromBufferAttribute(P, i); c.fromBufferAttribute(N, i).multiplyScalar(0.01).add(a); s.applyBoneTransform(i, a); s.applyBoneTransform(i, c); a.applyMatrix4(s.matrixWorld); c.applyMatrix4(s.matrixWorld); c.sub(a).normalize(); a.toArray(p, i * 3); c.toArray(m, i * 3); } s.geometry = eskiG;
  const y = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) if (!/^(position|normal|skin)/.test(k)) y.setAttribute(k, v); y.setAttribute('position', new THREE.BufferAttribute(p, 3)); y.setAttribute('normal', new THREE.BufferAttribute(m, 3)); y.setIndex(g.index); y.computeBoundingSphere();
  let sg = null, sm = null; const w = d._silahAg; if (w) { sg = (w.userData.uzak ?? w.geometry).clone().applyMatrix4(w.matrixWorld); sm = w.material; }
  r = { y, sg, sm }; PISMIS.set(tur, r); d.uykuyaAl?.(); d.kok.removeFromParent(); dunya.motor?.golge?.hareketli.delete(d.kok); return r;
}

/** Kasaya n er oturtur. Dönen nesne: say(n) ile azaltılır, kaldir() ile söküler. */
export function erOturt(a, n, tur, dunya) {
  const K = a.T.arka; if (!K?.length) return null; const r = pisir(tur, dunya), ust = a.T.dorsede && a.m.dorse ? a.m.dorse : a.m.sal, L = [], kap = Math.min(K.length, n); const kur = (g, mal) => { const q = new THREE.InstancedMesh(g, mal, K.length); q.castShadow = true; q.receiveShadow = true; q.raycast = () => {}; q.userData.birlestirme = false; q.name = 'oturan-er'; L.push(q); ust.add(q); return q; };
  const A = kur(r.y, bedenMalzemesi((Math.random() * 4) | 0)), B = r.sg ? kur(r.sg, r.sm) : null; K.forEach((y, i) => { const o = 0.96 + ((i * 37) % 7) * 0.012; M.compose(V(y[0], y[1] - 0.52, y[2] + ((i * 13) % 5 - 2) * 0.012), Q.setFromEuler(E.set(((i * 29) % 5 - 2) * 0.02, (y[3] ?? 0) + ((i * 17) % 7 - 3) * 0.05, 0)), V(o, o, o)); A.setMatrixAt(i, M); B?.setMatrixAt(i, M); });
  for (const q of L) { q.count = kap; q.instanceMatrix.needsUpdate = true; q.boundingSphere = new THREE.Sphere(V(0, 1.8, a.T.dorsede ? -5 : -1.5), a.T.dorsede ? 7 : 4); } return { say(k) { for (const q of L) q.count = Math.max(0, Math.min(K.length, k)); }, kaldir() { for (const q of L) { q.removeFromParent(); q.dispose(); } L.length = 0; } };
}

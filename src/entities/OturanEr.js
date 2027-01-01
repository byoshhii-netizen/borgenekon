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
import { ASKER_TURLERI } from './Friendly.js';
import { bacakCoz } from './AracIci.js';
import { bilekYeri, elDonus } from './ElBicim.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PISMIS = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();

/** dir: direksiyon merkezi (oturanın uzayında) ve yarıçapı; verilirse silahsız sürücü pişer. */
export function pisir(tur, dunya, dir = null, an = tur, oz = null) {
  let r = PISMIS.get(an); if (r) return r; const biz = tur === 'biz'; const d = new Dusman(biz ? 'er' : tur, dunya, { zorlukCarpan: 1, dalga: 1, ...(biz ? { turTanimi: ASKER_TURLERI.er, taraf: 'dost' } : null) }); d.dogur(V()); d.konum.set(0, 0, 0); d.yaw = 0; d.hiz.set(0, 0, 0); d.kok.position.set(0, 0, 0); d.kok.rotation.set(0, 0, 0); if (oz?.gorunum) d.gorunum = oz.gorunum;
  const G = d.govde, b = d.bacaklar; G.position.set(0, -0.4, 0); G.rotation.set(0.10, 0, 0); for (const y of ['sol', 'sag']) { b[y].kalca.rotation.set(-1.38, 0, y === 'sag' ? 0.10 : -0.10); b[y].diz.rotation.set(1.46, 0, 0); if (oz?.bacak) { b[y].kalca.rotation.x = oz.bacak[0]; b[y].diz.rotation.x = oz.bacak[1]; } } if (d.kafaGrup) d.kafaGrup.rotation.set(0.12, 0.1, 0); const ot = oz?.otur; if (ot) { const c = ot.rc, [ka, di] = dir?.[3] ? bacakCoz(ot.kal - oz.yer, c, 0.28) : ot.bacak; G.position.set(0, -0.4 + 0.86 * (1 - Math.cos(c)), 0.86 * Math.sin(c)); G.rotation.set(-c, 0, 0); for (const y of ['sol', 'sag']) { b[y].kalca.rotation.set(ka, 0, y === 'sag' ? 0.10 : -0.10); b[y].diz.rotation.set(di, 0, 0); } d.kafaGrup?.rotation.set(c * 0.8, 0.05, 0); }
  const t = d.silahTasiyici; if (oz?.eller) { if (t) t.visible = false; G.rotation.x = -0.04; d.kafaGrup.rotation.set(0.02, 0, 0); d.kok.updateMatrixWorld(true); for (const k of ['sag', 'sol']) { const h = oz.eller[k]; d._koluHedefe?.(k, V(h.x, h.y + 0.4, h.z)); } } else if (dir) { if (t) t.visible = false; d.kok.updateMatrixWorld(true); if (dir[3]) for (const [k, s] of [['sag', -1], ['sol', 1]]) { const h = V(dir[0] + s * dir[3] * 0.95, dir[1] + 0.05, dir[2] + 0.02); if (ot) { G.worldToLocal(h); const Qi = G.quaternion.clone().invert(), q = elDonus(k, V(-s * 0.2, 0.34, 1).applyQuaternion(Qi), V(-s, 0.06, 0.16).applyQuaternion(Qi)); d._koluHedefe?.(k, bilekYeri(k, h, q, V(-0.022, -0.082, 0.004)), q); } else d._koluHedefe?.(k, h); } else for (const [k, s] of [['sag', -1], ['sol', 1]]) d._koluHedefe?.(k, V(s * 0.13, 0.62, 0.40)); } else if (t) { t.position.set(0.02, 0.86, 0.36); t.rotation.set(-1.32, 0, 0.12); } d.kok.updateMatrixWorld(true); if (!dir && !oz?.eller) { d._koluHedefe?.('sag', V(0.10, 0.98, 0.33)); d._koluHedefe?.('sol', V(-0.07, 1.16, 0.34)); } d.kok.updateMatrixWorld(true); d.beden.skeleton.update();
  const g = bedenGeometrisi(d.gorunum, oz?.lod ?? 2), P = g.attributes.position, N = g.attributes.normal, n = P.count, p = new Float32Array(n * 3), m = new Float32Array(n * 3), a = V(), c = V(), s = d.beden; const eskiG = s.geometry; s.geometry = g;
  for (let i = 0; i < n; i++) { a.fromBufferAttribute(P, i); c.fromBufferAttribute(N, i).multiplyScalar(0.01).add(a); s.applyBoneTransform(i, a); s.applyBoneTransform(i, c); a.applyMatrix4(s.matrixWorld); c.applyMatrix4(s.matrixWorld); c.sub(a).normalize(); a.toArray(p, i * 3); c.toArray(m, i * 3); } s.geometry = eskiG;
  const y = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) if (!/^(position|normal|skin)/.test(k)) y.setAttribute(k, v); y.setAttribute('position', new THREE.BufferAttribute(p, 3)); y.setAttribute('normal', new THREE.BufferAttribute(m, 3)); y.setIndex(g.index); y.computeBoundingSphere();
  let sg = null, sm = null; const w = dir || oz?.eller ? null : d._silahAg; if (w) { sg = (w.userData.uzak ?? w.geometry).clone().applyMatrix4(w.matrixWorld); sm = w.material; }
  const bas = { p: d.kafaGrup.getWorldPosition(V()), q: d.kafaGrup.getWorldQuaternion(new THREE.Quaternion()) }; r = { y, sg, sm, bas }; PISMIS.set(an, r); d.uykuyaAl?.(); d.kok.removeFromParent(); dunya.motor?.golge?.hareketli.delete(d.kok); return r;
}

/** Kasaya n er oturtur. Dönen nesne: say(n) ile azaltılır, kaldir() ile söküler. */
export function erOturt(a, n, tur, dunya) {
  const K = a.T.arka; if (!K?.length) return null; const r = pisir(tur, dunya), ust = a.T.dorsede && a.m.dorse ? a.m.dorse : a.m.sal, L = [], kap = Math.min(K.length, n); const kur = (g, mal) => { const q = new THREE.InstancedMesh(g, mal, K.length); q.castShadow = true; q.receiveShadow = true; q.raycast = () => {}; q.userData.birlestirme = false; q.name = 'oturan-er'; L.push(q); ust.add(q); return q; };
  const A = kur(r.y, bedenMalzemesi((Math.random() * 4) | 0)), B = r.sg ? kur(r.sg, r.sm) : null; K.forEach((y, i) => { const o = 0.96 + ((i * 37) % 7) * 0.012; M.compose(V(y[0], y[1] - 0.52, y[2] + ((i * 13) % 5 - 2) * 0.012), Q.setFromEuler(E.set(((i * 29) % 5 - 2) * 0.02, (y[3] ?? 0) + ((i * 17) % 7 - 3) * 0.05, 0)), V(o, o, o)); A.setMatrixAt(i, M); B?.setMatrixAt(i, M); });
  for (const q of L) { q.count = kap; q.instanceMatrix.needsUpdate = true; q.boundingSphere = new THREE.Sphere(V(0, 1.8, a.T.dorsede ? -5 : -1.5), a.T.dorsede ? 7 : 4); } return { say(k) { for (const q of L) q.count = Math.max(0, Math.min(K.length, k)); }, kaldir() { for (const q of L) { q.removeFromParent(); q.dispose(); } L.length = 0; } };
}

const KOLTUK_TUR = (a) => (!a.volk ? 'biz' : (a.ulke ?? 'volk') === 'kas' || /^kas/.test(a.ulke ?? '') ? 'kasMilis' : 'piyade');
/** Direksiyondaki ve yanındaki, camdan görünsün diye. Gerçek askeri olan koltuğa karışmaz (yolcuGuncelle onu oturtur). */
export function koltuklariCiz(a, uzak, disKamera) {
  const T = a.T, K = a.koltuk; if (!T.surucu || T.tur === 'tank') return; const L = (a._koltukEr ??= {}), yak = uzak < 95 && a.canli && !a.ters;
  for (const [rol, y] of [['surucu', T.surucu], ['yolcu', T.yolcu]]) {
    const o = K[rol], var_ = yak && y && (o === 'npc' || (o === 'oyuncu' && disKamera && !a.f?.c?.benlik)); let m = L[rol]; if (!var_) { if (m) m.visible = false; continue; } const t = o === 'oyuncu' ? 'biz' : KOLTUK_TUR(a), dus = T.otur ? 0.59 : 0.52;
    if (!m || m.userData.t !== t) { m?.removeFromParent(); const kp = a.m.ic, w = kp?.kolon.position, dir = rol === 'surucu' && w ? [w.x - y[0], w.y - (y[1] - dus), w.z - y[2], kp.r] : [0, 0, 0, 0], r = pisir(t, a.D, dir, `${t}|${rol === 'surucu' ? a.tip ?? T.ad : 'yan' + (T.otur ? a.tip : '')}`, T.otur ? { otur: T.otur, yer: kp.t.yer } : null); m = L[rol] = new THREE.Mesh(r.y, bedenMalzemesi((Math.random() * 4) | 0)); m.name = 'koltuk-er'; m.userData.t = t; m.userData.birlestirme = false; m.raycast = () => {}; m.castShadow = false; m.receiveShadow = true; m.position.set(y[0], y[1] - dus, y[2]); a.m.sal.add(m); }
    m.visible = true;
  }
}

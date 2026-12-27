/* ============================================================
   Teller.js — HAVAİ HATLAR

   İnce tel uzakta bir pikselden dar kalır; üçgen olarak çizilince
   kimi pikselde görünür, kiminde görünmez ve hat noktalı duran bir
   çizgiye dönerdi. Burada her tel kameraya dönen bir şerittir:
   inceldiği yerde eni bir pikselde tutulur, onun yerine saydamlaşır.
   Bütün teller tek çizim çağrısıdır.
   ============================================================ */
import * as THREE from 'three';

const L = [];
/** @param {number[][]|THREE.Vector3[]} P dünya noktaları  @param {number} r yarıçap (m) */
export function telEkle(P, r = 0.014) { L.push({ P: P.map((p) => (p.isVector3 ? [p.x, p.y, p.z] : p)), r }); }
export const telSifirla = () => { L.length = 0; ag = null; };
let ag = null;
/** Direk devrildi: ucu o direğe bağlı teller yere sarkar. @returns onarım kaydı */
export function telKopar(x, z, yer) {
  if (!ag) return null; const A = ag.geometry.attributes.position, K = []; let o = 0;
  for (const t of L) { const n = t.P.length, u = Math.hypot(t.P[0][0] - x, t.P[0][2] - z) < 1.6 ? 0 : Math.hypot(t.P[n - 1][0] - x, t.P[n - 1][2] - z) < 1.6 ? 1 : -1; if (u >= 0) for (let i = 0; i < n; i++) { const k = u ? 1 - i / (n - 1) : i / (n - 1), [a, b, c] = t.P[i], y = yer(a, c) + 0.04, h = y + (b - y) * Math.max(0, (k - 0.45) / 0.55) ** 1.6; for (let e = 0; e < 2; e++) { const j = o + i * 2 + e; K.push(j, A.getY(j)); A.setY(j, Math.min(A.getY(j), h)); } } o += n * 2; }
  if (K.length) A.needsUpdate = true; return K;
}
export function telOnar(K) { if (!ag || !K.length) return; const A = ag.geometry.attributes.position; for (let i = 0; i < K.length; i += 2) A.setY(K[i], K[i + 1]); A.needsUpdate = true; }

export function telleriKur(kok, motor) {
  if (!L.length) return null; const p = [], y = [], k = [], I = [];
  for (const { P, r } of L) P.forEach((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], o = p.length / 3; for (const s of [-1, 1]) { p.push(...q); y.push(b[0] - a[0], b[1] - a[1], b[2] - a[2]); k.push(s * r); } if (i) I.push(o - 2, o - 1, o, o - 1, o + 1, o); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aYon', new THREE.Float32BufferAttribute(y, 3)); g.setAttribute('aYan', new THREE.Float32BufferAttribute(k, 1)); g.setIndex(I); g.computeBoundingSphere();
  const u = { uPx: { value: 0.001 } }, m = new THREE.MeshBasicMaterial({ color: 0x17191a, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aYon; attribute float aYan; uniform float uPx; varying float vTel;')
      .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); { vec3 e = (modelViewMatrix * vec4(aYon, 0.)).xyz, n = normalize(cross(e, mvPosition.xyz)); float r = abs(aYan), w = max(r, uPx * .75 * max(-mvPosition.z, .1)); vTel = min(1., r / w * 1.25); mvPosition.xyz += n * sign(aYan) * w; } gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTel;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vTel;');
  };
  m.customProgramCacheKey = () => 'tel'; const n = new THREE.Mesh(g, m); n.name = 'teller'; n.raycast = () => {}; n.castShadow = false; n.matrixAutoUpdate = false; n.userData.mermiGecirir = true;
  n.onBeforeRender = (R, s, kam) => { u.uPx.value = Math.tan((kam.fov ?? 60) * 0.00872665) / Math.max(120, (motor.hedef?.height ?? 720) * (motor.sonIslem?.oran.value ?? 1)); };
  kok.add(n); ag = n; return n;
}

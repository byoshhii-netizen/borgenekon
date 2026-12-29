/* ============================================================
   RoketIzi.js — ROKETİN ARDINDA KALAN DUMAN

   Kesintisiz bir şerittir: her noktası çıktığı anı taşır, yaşı
   ilerledikçe genişler, savrulur, delinir ve dağılır. Lülenin
   dibinde alevden aydınlanır. Bir iz tek çizimdir; roket gittikten
   sonra da havada asılı kalır.
   ============================================================ */
import * as THREE from 'three';

const N = 110, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class RoketIzi {
  constructor(sahne, D) {
    this.D = D; this.L = []; this.havuz = []; this.sahne = sahne; this.z = 0;
    this.u = { uZ: { value: 0 }, uI: { value: new THREE.Color(1, 1, 1) }, uR: { value: V(0.4, 0, 0.2) }, uSisR: { value: new THREE.Color(0.6, 0.65, 0.7) }, uSisY: { value: 0 } };
    this.mal = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aT; attribute vec3 aY; uniform float uZ; uniform vec3 uR; varying vec2 vU; varying float vA, vG, vS, vD;
        float h(float x){ return fract(sin(x * 91.7) * 43758.5); } float n(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)) - .5; }
        void main(){ float yas = uZ - aT.x; vA = yas; vU = vec2(aT.y, aT.z); vG = aT.w; vec3 p = position; float s = 1. - exp(-yas * .8); /* girdapla kıvrılır, rüzgârla kayar, hafif yükselir */ p += vec3(n(aT.y * .55 + 3.), n(aT.y * .47 + 31.) * .7, n(aT.y * .51 + 57.)) * s * 1.9 + uR * yas * .55; p.y += yas * .16;
          vec4 m = modelViewMatrix * vec4(p, 1.); vec3 y = normalize((modelViewMatrix * vec4(aY, 0.)).xyz), k = normalize(cross(y, m.xyz)); float g = aT.w * (.16 + 1.15 * (1. - exp(-yas * 1.5)) + yas * .12); m.xyz += k * aT.z * g; vD = -m.z; gl_Position = projectionMatrix * m; vS = g; }`,
      fragmentShader: `uniform float uZ, uSisY; uniform vec3 uI, uSisR; varying vec2 vU; varying float vA, vG, vS, vD;
        float h(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
        void main(){ if (vA < 0. || vA > 4.6) discard; vec2 q = vec2(vU.x * 1.1 / max(vS, .25), vU.y * 1.3); float a = n(q * 1.4 + 7.) * .5 + n(q * 3.1 - vA * .25) * .3 + n(q * 7.) * .2, r = abs(vU.y); float ince = smoothstep(1., .25, r + (a - .5) * .75), del = smoothstep(vA * .17 - .12, vA * .17 + .30, a);
          float al = ince * del * (1. - smoothstep(2.2, 4.6, vA)) * smoothstep(.0, .02, vA) * mix(.92, .50, smoothstep(.0, 1.4, vA)); if (al < .004) discard; float ust = .72 + .28 * vU.y * .5 + (a - .5) * .5; vec3 c = vec3(.80, .79, .77) * uI * (.62 + .55 * ust); c += vec3(2.6, 1.25, .42) * exp(-vA * 26.) * (1. - r); c = mix(c, uSisR, 1. - exp(-vD * vD * uSisY * uSisY)); gl_FragColor = vec4(c, al);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
  }
  /** Yeni iz; g: genişlik katsayısı */
  ac(g = 1) {
    let e = this.havuz.pop(); if (!e) { const geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(N * 6), 3), T = new THREE.BufferAttribute(new Float32Array(N * 8), 4), Y = new THREE.BufferAttribute(new Float32Array(N * 6), 3); for (const a of [P, T, Y]) a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', P); geo.setAttribute('aT', T); geo.setAttribute('aY', Y); const I = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(I); const m = new THREE.Mesh(geo, this.mal); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 3; m.name = 'roket-izi'; this.sahne.add(m); e = { m, P, T, Y }; }
    e.n = 0; e.yol = 0; e.g = g; e.son = null; e.bit = 0; e.acik = true; e.m.visible = false; this.L.push(e); return e;
  }
  /** Roketin lülesinin geçtiği yer. */
  nokta(e, p, y) {
    const d = e.son ? e.son.distanceTo(p) : 9; if (e.son && d < 0.05) return; const yeni = !e.son || e.ara === undefined || e.yol - e.ara > (e.n < 12 ? 0.6 : 2.4); if (e.son) e.yol += d; e.son = (e.son ?? V()).copy(p); if (yeni) { if (e.n >= N) { /* en eski düşer */ e.P.array.copyWithin(0, 6); e.T.array.copyWithin(0, 8); e.Y.array.copyWithin(0, 6); e.n = N - 1; } e.n++; e.ara = e.yol; }
    const i = e.n - 1, a = e.P.array, t = e.T.array, q = e.Y.array; for (let k = 0; k < 2; k++) { a.set([p.x, p.y, p.z], i * 6 + k * 3); q.set([y.x, y.y, y.z], i * 6 + k * 3); t.set([this.z, e.yol, k ? 1 : -1, e.g], i * 8 + k * 4); } e.P.needsUpdate = e.T.needsUpdate = e.Y.needsUpdate = true; e.m.geometry.setDrawRange(0, Math.max(0, e.n - 1) * 6); e.m.visible = e.n > 1;
  }
  kapat(e) { if (e) e.acik = false; }
  guncelle(dt) {
    if (!this.L.length) return; this.z += dt; this.u.uZ.value = this.z; const Z = this.D.zaman, ge = Z?.geceOrani ?? 0, s = this.sahne.fog; this.u.uI.value.setRGB(1.05 - ge * 0.98, 1.02 - ge * 0.94, 1 - ge * 0.88); if (s) { this.u.uSisR.value.copy(s.color); this.u.uSisY.value = s.density ?? 0; }
    for (let i = this.L.length - 1; i >= 0; i--) { const e = this.L[i]; if (e.acik) continue; e.bit += dt; if (e.bit > 4.7) { e.m.visible = false; e.ara = undefined; this.L.splice(i, 1); this.havuz.push(e); } }
  }
  temizle() { for (const e of this.L) { e.m.visible = false; e.ara = undefined; this.havuz.push(e); } this.L.length = 0; }
}

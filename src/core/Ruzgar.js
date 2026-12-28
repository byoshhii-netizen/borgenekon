/* ============================================================
   Ruzgar.js — ESİNTİ VE RÜZGÂRIN SAVURDUKLARI

   Rüzgâr düz bir sayı değildir: durulur, yükselir, vurur. Tek
   bir esinti değeri otu, ağacı, yağmuru, buharı ve savrulan
   yaprakla tozu birlikte oynatır. Parçacıklar ekran kartında
   yürür; işlemci hiçbirine dokunmaz.
   ============================================================ */
import * as THREE from 'three';
import { MOBIL } from './Donanim.js';
import { kistir } from './Utils.js';

export const YON = [0.86, 0.51];
const dal = (x) => Math.sin(x) * 0.5 + Math.sin(x * 2.17 + 1.3) * 0.3 + Math.sin(x * 4.63 + 4.1) * 0.2;

/** Zamana göre esinti: 0,45 dinlenme … 1,6 sağanak vuruşu. */
export function esinti(z, guc) { const v = dal(z * 0.23), s = Math.max(0, dal(z * 0.071 + 2.0)); return kistir(1 + v * (0.30 + guc * 0.22) + s * s * (0.35 + guc * 0.75), 0.45, 1.75); }

export class Savrulan {
  constructor(sahne) {
    this.u = { uZ: { value: 0 }, uKam: { value: new THREE.Vector3() }, uGuc: { value: 0 }, uYol: { value: 0 }, uTaban: { value: 0 }, uIsik: { value: new THREE.Color(1, 1, 1) }, uKuru: { value: 1 } };
    /* yaprak, ot kırığı, kâğıt: takla atarak yere yakın sürüklenir */ const n = MOBIL ? 90 : 260, g = new THREE.InstancedBufferGeometry(), R = new Float32Array(n * 4).map(() => Math.random()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, -0.45, 0.12, 1, 0, 0, 0, 0.45, 0.12], 3)); g.setIndex([0, 1, 3, 1, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 4)); g.instanceCount = n;
    this.yaprak = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: `attribute vec4 aR; uniform float uZ, uGuc, uYol, uTaban; uniform vec3 uKam; varying vec3 vC; varying float vN;
      void main(){ if (aR.x > uGuc) { gl_Position = vec4(2., 2., 2., 1.); return; } float hz = .7 + aR.y * .6; vec2 yn = vec2(${YON}); vec2 w = aR.xz * 52. + yn * uYol * hz + vec2(-yn.y, yn.x) * sin(uZ * (.7 + aR.w) + aR.x * 40.) * 1.4; w = mod(w - uKam.xz + 26., 52.) - 26. + uKam.xz; float zp = sin(uZ * (1.1 + aR.z * 1.7) + aR.w * 30.), y = uTaban + .12 + aR.w * aR.w * 3.4 + max(0., zp) * (.5 + aR.y) * (.4 + uGuc);
        float a = uZ * (5. + aR.x * 9.) * (.5 + uGuc) + aR.y * 40., b = uZ * (3. + aR.z * 7.) + aR.w * 20.; mat3 A = mat3(cos(a), 0., -sin(a), 0., 1., 0., sin(a), 0., cos(a)), B = mat3(1., 0., 0., 0., cos(b), sin(b), 0., -sin(b), cos(b)); vec3 q = A * B * (position * (.022 + aR.z * .034)); vec4 m = viewMatrix * vec4(vec3(w.x, y, w.y) + q, 1.); gl_Position = projectionMatrix * m;
        vC = aR.w < .55 ? mix(vec3(.30, .20, .07), vec3(.42, .33, .12), aR.y) : aR.w < .92 ? mix(vec3(.11, .15, .04), vec3(.24, .26, .08), aR.z) : vec3(.62, .60, .54); vN = .55 + .45 * abs((A * B * vec3(0., 0., 1.)).y); }`, fragmentShader: 'uniform vec3 uIsik; varying vec3 vC; varying float vN; void main(){ gl_FragColor = vec4(vC * vN * uIsik, 1.); }' }));
    /* toz perdesi: alçaktan geçen geniş ve silik bulutlar */ const k = MOBIL ? 10 : 30, g2 = new THREE.InstancedBufferGeometry(), Q = new Float32Array(k * 4).map(() => Math.random()); g2.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g2.setIndex([0, 1, 2, 0, 2, 3]); g2.setAttribute('aR', new THREE.InstancedBufferAttribute(Q, 4)); g2.instanceCount = k;
    this.toz = new THREE.Mesh(g2, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aR; uniform float uZ, uGuc, uYol, uTaban; uniform vec3 uKam; varying vec2 v; varying float vA, vR; void main(){ vec2 yn = vec2(${YON}), w = aR.xz * 90. + yn * uYol * (.8 + aR.y * .3); w = mod(w - uKam.xz + 45., 90.) - 45. + uKam.xz; float s = 3.2 + aR.w * 4.6; vec4 m = viewMatrix * vec4(w.x, uTaban + .5 + aR.w * 1.3, w.y, 1.); float d = -m.z; m.xy += position.xy * vec2(s * 1.8, s * .55); gl_Position = projectionMatrix * m; v = position.xy; vR = aR.x * 50.; float u = length(w - uKam.xz); vA = smoothstep(5., 15., d) * (1. - smoothstep(30., 45., u)) * uGuc * (.4 + aR.y * .6); }`, fragmentShader: `uniform vec3 uIsik; uniform float uZ, uKuru; varying vec2 v; varying float vA, vR; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ vec2 q = v * vec2(2.6, 1.1) + vR; float f = n(q - vec2(uZ * .9, 0.)) * .55 + n(q * 2.3 - vec2(uZ * 1.7, uZ * .2)) * .3 + n(q * 5.) * .15, a = smoothstep(1., .15, length(v)) * smoothstep(.36, .74, f) * vA * .17 * uKuru; if (a < .004) discard; gl_FragColor = vec4(vec3(.66, .56, .42) * uIsik, a); }` }));
    this.toz.renderOrder = 4; for (const m of [this.yaprak, this.toz]) { m.frustumCulled = false; m.visible = false; m.raycast = () => {}; m.name = 'savrulan'; sahne.add(m); }
  }
  /** es: esinti çarpanı; islak: 0-1 (yağışta toz kalkmaz) */
  guncelle(dt, kam, taban, guc, es, islak, isik, icerde) {
    const g = kistir((guc * es - 0.30) * 1.25, 0, 1); this.g = (this.g ?? 0) + (g - (this.g ?? 0)) * Math.min(1, dt * 1.5); const v = this.g > 0.02 && !icerde; this.yaprak.visible = v; this.toz.visible = v && islak < 0.5; if (!v) return; const u = this.u; u.uZ.value = (u.uZ.value + dt) % 900; u.uYol.value = (u.uYol.value + dt * (1.5 + guc * es * 8.5)) % 9360; u.uGuc.value = this.g; u.uKam.value.copy(kam); u.uTaban.value = taban; u.uKuru.value = 1 - islak; u.uIsik.value.copy(isik);
  }
  yikim() { for (const m of [this.yaprak, this.toz]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
}

/* ============================================================
   Şimşek: bulutta doğan, dallanan kırık çizgi. Bir çakışta bir
   kere kurulur, üç kez titrer, söner.
   ============================================================ */
export class SimsekCizgisi {
  constructor(sahne) { this.t = -1; this.u = { uG: { value: 0 } }; this.m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: this.u, vertexShader: 'attribute vec2 aK; varying vec2 vK; void main(){ vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uG; varying vec2 vK; void main(){ float a = 1. - abs(vK.x); float c = smoothstep(.72, .95, a), h = a * a * .30; gl_FragColor = vec4((vec3(1., .97, 1.) * c * 5. + vec3(.55, .62, 1.) * h) * uG * vK.y, 1.); }' })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 3; this.m.raycast = () => {}; sahne.add(this.m); }
  cak(kam, aci, guc) {
    const P = [], K = [], I = [], yan = [Math.cos(aci), Math.sin(aci)], u0 = 330 + Math.random() * 180, kol = (x, y, ey, kal, pr, dl) => { let px = x, py = y; const n = Math.max(4, Math.round((y - ey) / 9)); let ox = 0; const N = [[x, y]]; for (let i = 0; i < n; i++) { ox = ox * 0.55 + (Math.random() - 0.5) * 11; px += ox; py -= (y - ey) / n; N.push([px, py]); if (dl && Math.random() < 0.20 && i < n - 3) kol(px, py, py - 30 - Math.random() * 70, kal * 0.45, pr * 0.45, false); } N.forEach(([a, b], i) => { const [c, d] = N[Math.max(0, i - 1)], [e, f] = N[Math.min(n, i + 1)], tx = e - c, ty = f - d, u = Math.hypot(tx, ty) || 1, w = kal * (1 - i / n * 0.35), o = P.length / 3; P.push(a + ty / u * w, b - tx / u * w, 0, a - ty / u * w, b + tx / u * w, 0); K.push(-1, pr, 1, pr); if (i) I.push(o - 2, o - 1, o, o - 1, o + 1, o); }); }; kol(0, 330, -12, 2.6, 1, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); this.m.geometry.dispose(); this.m.geometry = g; this.m.position.set(kam.x + yan[0] * u0, 0, kam.z + yan[1] * u0); this.m.rotation.y = Math.atan2(kam.x - this.m.position.x, kam.z - this.m.position.z); this.t = 0; this.g = guc;
  }
  guncelle(dt) { if (this.t < 0) return; this.t += dt; const t = this.t; if (t > 0.42) { this.t = -1; this.m.visible = false; return; } this.m.visible = true; this.u.uG.value = this.g * Math.max(0, Math.exp(-t * 9) * (t < 0.05 ? 1 : 0.35) + 0.8 * Math.exp(-(((t - 0.13) / 0.03) ** 2)) + 0.5 * Math.exp(-(((t - 0.24) / 0.03) ** 2))); }
}

/* ============================================================
   UcakIzi.js — EGZOZ VE KANAT UCU GİRDABI

   Alev: lülenin ardında sesten hızlı çıkan gazın içinde art arda
   parlayan şok elmasları. Güç arttıkça uzar, art yakıcıda sıklaşır
   ve mavileşir; ucu turuncuya döner, titrer.

   Girdap: sert dönüşte kanat ucunda basınç düşer, havanın nemi
   yoğuşur; uçtan incecik beyaz iki ip çözülür, genişleyip dağılır.
   Çok sertleşince kanat kökünde de buhar perdesi açılır. Havadaki
   neme bağlıdır: yağmurlu günde hafif dönüşte bile görünür.
   ============================================================ */
import * as THREE from 'three';
import { kistir } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F = (x) => ({ value: x }), SAAT = F(0);
/* ---------------- şok elmaslı alev ---------------- */
/**
 * @param {number[][]} lule lüle ağızları (gövde uzayı, burun +X)   @param {number} r lüle yarıçapı
 */
export function alevKur(lule, r = 0.42) {
  const g = new THREE.Group(), u = { uGuc: F(0.5), uYak: F(0), uT: SAAT, uR: F(r) }; g.name = 'egzoz';
  const geo = new THREE.BufferGeometry(), P = [], I = []; for (let i = 0; i <= 14; i++) for (const s of [-1, 1]) P.push(i / 14, s, 0); for (let i = 0; i < 14; i++) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.boundingSphere = new THREE.Sphere(V(-5, 0, 0), 16);
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    /* eksen boyunca duran levha, kameraya kendi çevresinde döner */
    vertexShader: `uniform float uGuc, uYak, uR; varying vec2 vK; varying float vAr; void main(){ float boy = uR * (4.6 + 6.5 * uGuc + 21. * uYak); vec3 o = (modelViewMatrix * vec4(0., 0., 0., 1.)).xyz, e = normalize((modelViewMatrix * vec4(-1., 0., 0., 0.)).xyz); vec3 p = o + e * position.x * boy * length(modelViewMatrix[0].xyz), y = normalize(cross(e, -normalize(p))); vAr = abs(dot(e, normalize(p))); float w = uR * 1.5 * length(modelViewMatrix[0].xyz); p += y * position.y * w; vK = vec2(position.x * boy / uR, position.y * 1.5); gl_Position = projectionMatrix * vec4(p, 1.); }`,
    fragmentShader: `precision highp float; uniform float uGuc, uYak, uT, uR; varying vec2 vK; varying float vAr;
      float h1(float x){ return fract(sin(x * 91.7) * 43758.5); } float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)); }
      void main(){ float x = vK.x, r = abs(vK.y), boy = 4.6 + 6.5 * uGuc + 21. * uYak, t = x / boy; float dal = n1(x * 1.6 - uT * 34.) - .5 + (n1(x * 4.1 - uT * 61.) - .5) * .5; r += dal * .10 * t;
        /* huzme dışa taşar, sonra incelir; elmas aralığı lüle çapıyla ölçülür */ float ara = mix(1.55, 2.05, uYak), k = x / ara, son = exp(-k * mix(.21, .085, uYak)), z = abs(fract(k) - .5) * 2.;
        float zarf = mix(.94, .30, smoothstep(0., 1., t)) * (1. + .13 * cos(k * 6.2832) * son); float ic = smoothstep(zarf, zarf * .35, r), dis = smoothstep(zarf * 1.45, zarf * .6, r);
        float b = (fract(k) - .5), elmas = exp(-b * b * mix(16., 22., uYak) - r * r * mix(9., 10., uYak)) * son * smoothstep(.05, .5, k), disk = exp(-b * b * 90. - r * r * 26.) * son * smoothstep(.2, .6, k);
        float sol = pow(max(1. - t, 0.), mix(1.35, .8, uYak)), cek = smoothstep(0., .06, t + .02); vec3 mavi = vec3(.42, .55, 1.35), mor = vec3(.95, .52, 1.05), tur = vec3(1.5, .55, .14), ak = vec3(1.7, 1.45, 1.25);
        vec3 c = mix(mix(mor, mavi, uYak * .35), mix(tur, vec3(1.25, .42, .80), uYak * .8), smoothstep(.12, .85, t)) * ic * mix(.55, .40, uYak) + mix(tur, vec3(1.1, .36, .62), uYak * .8) * dis * .14 * (.4 + uYak); c += mix(ak, vec3(1.2, 1.35, 1.9), uYak * .5) * (elmas * mix(1.35, 2.3, uYak) + disk * mix(2.2, 3.6, uYak)) * (.35 + .65 * uYak + .25 * uGuc);
        float par = sol * cek * (.34 * uGuc + .90 * uYak) * (.92 + .08 * sin(uT * 91.)) * mix(1., .25, smoothstep(.75, 1., vAr)); gl_FragColor = vec4(c * par * 1.9, 1.); }` });
  /* arkadan bakınca kızıl lüle ağzı */ const dm = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: 'varying vec2 vK; void main(){ vK = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; uniform float uGuc, uYak, uT; varying vec2 vK; void main(){ float r = length(vK); float h = exp(-pow((r - .62) * 5., 2.)) * .5 + smoothstep(.9, .1, r); vec3 c = mix(vec3(1.5, .42, .10), vec3(1.6, 1.15, 1.35), smoothstep(.6, .0, r) * (.3 + uYak * .7)); gl_FragColor = vec4(c * h * smoothstep(1., .85, r) * (.25 * uGuc + 1.4 * uYak) * (.95 + .05 * sin(uT * 77.)), 1.); }' }), dg = new THREE.PlaneGeometry(r * 1.9, r * 1.9).rotateY(-Math.PI / 2);
  for (const [x, y, z] of lule) { const a = new THREE.Mesh(geo, m), d = new THREE.Mesh(dg, dm); a.position.set(x, y, z); d.position.set(x + 0.12, y, z); a.raycast = d.raycast = () => {}; a.userData.birlestirme = d.userData.birlestirme = false; g.add(a, d); }
  /** güç 0..1, art yakıcı 0..1 */ g.userData.ayar = (guc, yak) => { u.uGuc.value += (guc - u.uGuc.value) * 0.2; u.uYak.value += (yak - u.uYak.value) * 0.14; }; return g;
}

/* ---------------- kanat ucu girdabı ---------------- */
const N = 84, OMUR = 1.9;
class Girdap {
  constructor(nesne, sahne) {
    this.n = nesne; this.uc = this._uclar(nesne); this.v = V(); this.a = V(); this.p0 = null; this.guc = 0; const K = this.K = this.uc.length, n = N * K, P = this.P = new Float32Array(n * 6), Y = this.Y = new Float32Array(n * 6), B = this.B = new Float32Array(n * 6), I = []; for (let k = 0; k < K; k++) for (let i = 0; i < N - 1; i++) { const a = (k * N + i) * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    for (let i = 0; i < n * 2; i++) { B[i * 3] = -99; B[i * 3 + 1] = 0; B[i * 3 + 2] = i % 2 ? 1 : -1; } const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aYon', new THREE.BufferAttribute(Y, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aB', new THREE.BufferAttribute(B, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    this.m = new THREE.Mesh(g, (Girdap.mal ??= new THREE.ShaderMaterial({ uniforms: { uT: SAAT, uIsik: F(new THREE.Color(1, 1, 1)) }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec3 aYon, aB; uniform float uT; varying float vA, vS; void main(){ float y = uT - aB.x, u = clamp(y / ${OMUR.toFixed(1)}, 0., 1.); vec3 p = (viewMatrix * vec4(position, 1.)).xyz, e = (viewMatrix * vec4(aYon, 0.)).xyz; vec3 s = normalize(cross(e, -normalize(p)) + vec3(1e-5)); float w = abs(aB.z) * (.045 + .30 * sqrt(u)); p += s * sign(aB.z) * w * max(1., -p.z / 260.); vS = sign(aB.z); vA = aB.y * pow(1. - u, 1.5) * smoothstep(0., .02, u); gl_Position = projectionMatrix * vec4(p, 1.); }`,
      fragmentShader: 'precision mediump float; uniform vec3 uIsik; varying float vA, vS; void main(){ float k = 1. - vS * vS; float a = vA * (k * .55 + pow(k, 5.) * .6); if (a < .003) discard; gl_FragColor = vec4(uIsik, min(a, .85)); }' }))); this.m.frustumCulled = false; this.m.raycast = () => {}; this.m.visible = false; this.m.renderOrder = 1100; sahne.add(this.m);
  }
  /** En dıştaki köşeler kanat ucudur; ayrıca kanat kökünde iki yoğuşma noktası. */
  _uclar(n) { n.updateWorldMatrix(true, true); const t = new THREE.Matrix4().copy(n.matrixWorld).invert(), M = new THREE.Matrix4(), v = V(), en = [V(0, 0, 0), V(0, 0, 0)]; n.traverse((q) => { const p = q.isMesh && !/egzoz/.test(q.parent?.name ?? '') && q.geometry?.attributes.position; if (!p) return; M.multiplyMatrices(t, q.matrixWorld); for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(M); if (Math.abs(v.x) > 6) continue; if (v.z > en[0].z) en[0].copy(v); if (v.z < en[1].z) en[1].copy(v); } }); return [...en, V(1.4, 0.55, en[0].z * 0.24), V(1.4, 0.55, en[1].z * 0.24)]; }
  guncelle(dt, nem) {
    const W = this.n.matrixWorld, p = (this._p ??= V()).setFromMatrixPosition(W); if (!this.p0 || p.distanceToSquared(this.p0) > 4e4) { this.p0 = p.clone(); this.v.set(0, 0, 0); return; } if (dt < 1e-3) return; const v = (this._v ??= V()).subVectors(p, this.p0).divideScalar(dt), hiz = v.length(); this.p0.copy(p);
    const a = (this._a ??= V()).subVectors(v, this.v).divideScalar(dt); this.v.copy(v); if (hiz > 25) { a.addScaledVector(v, -a.dot(v) / (hiz * hiz)); a.y += 9.8; this.a.lerp(a, Math.min(1, dt * 7)); } else this.a.set(0, 9.8, 0);
    const G = this.a.length() / 9.8, h = kistir((G - 2.4 + nem * 1.5) / 3.2, 0, 1) * kistir((hiz - 45) / 30, 0, 1); this.guc += (h - this.guc) * Math.min(1, dt * 5); const t = SAAT.value; if (this.guc > 0.02) this.son = t; this.m.visible = t - (this.son ?? -9) < OMUR + 0.2; if (!this.m.visible) return;
    /* her şerit bir adım kayar, başa yeni nokta girer */ for (let k = 0; k < this.K; k++) { const b = k * N * 6, s = N * 6; for (const D of [this.P, this.Y, this.B]) D.copyWithin(b + 6, b, b + s - 6);
      const u = (this._u ??= V()).copy(this.uc[k]).applyMatrix4(W), g = k < 2 ? this.guc : Math.max(0, this.guc - 0.45) * 0.9, en = k < 2 ? 1 : 2.6; for (let q = 0; q < 2; q++) { const o = b + q * 3; this.P[o] = u.x; this.P[o + 1] = u.y; this.P[o + 2] = u.z; this.Y[o] = v.x / hiz; this.Y[o + 1] = v.y / hiz; this.Y[o + 2] = v.z / hiz; this.B[o] = t; this.B[o + 1] = g; this.B[o + 2] = q ? en : -en; } }
    for (const ad of ['position', 'aYon', 'aB']) this.g.attributes[ad].needsUpdate = true;
  }
}

/** Havadaki bütün jetlerin izleri. */
export class UcakIzleri {
  constructor(cephe) { this.c = cephe; this.M = new Map(); }
  guncelle(dt, zaman) {
    SAAT.value = zaman % 4096; const c = this.c, L = this._L ??= new Set(); L.clear(); for (const u of [c.havaDestegi?.ucus, ...(c.maresal?.jetler ?? [])]) if (u?.nesne?.visible && (u.havada || c.pilot?.binili?.nesne === u.nesne)) L.add(u.nesne); const b = c.pilot?.binili; if (b?.tip === 'jet' && b.nesne) L.add(b.nesne);
    const h = c.dunya.zaman?.aktifHava ?? {}, nem = kistir((h.bulut ?? 0.4) * 0.6 + (h.yagmur ?? 0) * 0.6, 0, 1), o = c.motor.kamera.position; if (Girdap.mal) { const f = c.motor.sis.color, g = c.dunya.zaman?.geceOrani ?? 0; Girdap.mal.uniforms.uIsik.value.setRGB(0.95 - 0.8 * g, 0.97 - 0.8 * g, 1 - 0.8 * g).lerp(f, 0.25); }
    for (const n of L) { if (n.position.distanceToSquared(o) > 1.2e6) continue; let g = this.M.get(n); if (!g) this.M.set(n, g = new Girdap(n, c.motor.sahne)); g.guncelle(dt, nem); } for (const [n, g] of this.M) if (!L.has(n)) { g.p0 = null; if (g.m.visible && SAAT.value - (g.son ?? -9) > OMUR) g.m.visible = false; }
  }
}

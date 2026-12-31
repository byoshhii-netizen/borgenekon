/* ============================================================
   InceDuman.js — sigara, namlu, izmarit, barut: İNCE DUMAN

   Eskiden bu dumanlar tek tek beyaz noktalardı; gece top gibi
   parlıyordu. Burada duman bir ŞERİTTİR: her tutam kendi yolunun
   teğetine uzar, komşusuyla üst üste biner. Kıvrılma, havanın
   içindeki tek bir akış alanından okunur; bu yüzden yükselen iplik
   kopmaz, yukarıda dağılıp solar. Ortam ışığını alır, geceleyin
   karanlıkta kalır. Hepsi tek çizim çağrısıdır; işlemciye yalnız
   doğuş anında birkaç satır veri yazmak düşer.
   ============================================================ */
import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';

const VS = `
  attribute vec4 aP, aV, aB, aR; uniform float uZ, uRuz; varying vec2 vUv; varying float vA, vS, vK, vU, vO; varying vec3 vR;
  vec3 yer(float y, float h) {
    float d = max(aB.z, .25), e = (1. - exp(-d * y)) / d; vec3 p = aP.xyz + aV.xyz * e; p.y += h * (y - e); p.x += uRuz * y * y * .10 / (1. + y * .6);
    /* tek akış alanı: aynı yerdeki iki tutam aynı yöne kıvrılır */
    float g = smoothstep(.05, 1.4, y) * (.010 + .055 * y); vec3 q = p * 1.0; float a = q.y * 8.5 - uZ * 1.9, b = q.y * 19. - uZ * 2.7 + q.x * 5.; p.x += g * (sin(a) + .45 * sin(b + 1.3)); p.z += g * (cos(a * .83 + 2.1) + .45 * cos(b * 1.1)); return p;
  }
  void main() {
    float y = uZ - aP.w, k = y / aV.w; if (k < 0. || k >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
    float h = aR.w < 0. ? 0. : fract(aR.w) * 2.; vec3 p = yer(y, h), n = yer(y + .07, h), e = n - p; float L = length(e); e = L > .0005 ? e / L : vec3(0., 1., 0.);
    vec3 g = normalize(cameraPosition - p), s = cross(e, g); float sl = length(s); s = sl > .05 ? s / sl : vec3(1., 0., 0.); vec3 u = cross(g, s);
    float b = mix(aB.x, aB.y, sqrt(k)), boy = max(b * 1.15, L * 2.2); vUv = position.xy; vO = boy / b; p += s * position.x * b + u * position.y * boy;
    vK = k; vS = fract(aP.w * 7.7); vR = aR.rgb; vec4 v = viewMatrix * vec4(p, 1.); vU = -v.z; vA = aB.w * smoothstep(0., .07, k) * pow(1. - k, 1.5) * smoothstep(.12, .45, vU); gl_Position = projectionMatrix * v;
  }`;
const FS = `
  uniform vec3 uIsik, uSisR; uniform float uSisY; varying vec2 vUv; varying float vA, vS, vK, vU, vO; varying vec3 vR;
  float hs(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); } float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
  void main() {
    vec2 q = vUv * 2.; float n = gn(vec2(vUv.x * 4.5 + vS * 31., vUv.y * vO * 2.6 + vS * 17.)) * .65 + gn(vec2(vUv.x * 11., vUv.y * vO * 6. - vK * 3.) + vS * 9.) * .35; q.x += (n - .5) * .7;
    float r = dot(q, q), a = exp(-r * 3.2) * smoothstep(1., .55, max(abs(vUv.x), abs(vUv.y)) * 2.) * mix(1., .35 + 1.3 * n, .75) * vA; if (a < .003) discard;
    vec3 c = vR * uIsik * (.72 + .5 * n); c = mix(c, uSisR, 1. - exp(-uSisY * uSisY * vU * vU)); gl_FragColor = vec4(c * a, a);
  }`;

export class InceDuman {
  constructor(sahne, isik) {
    this.n = ayarlar.sade ? 260 : 700; this.i = 0; this.z = 0; this.son = 0; const k = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = k.index; g.setAttribute('position', k.attributes.position); g.instanceCount = this.n; this.T = {};
    for (const a of ['aP', 'aV', 'aB', 'aR']) { const t = this.T[a] = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 4), 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, t); } this.T.aP.array.fill(-999);
    this.u = { uZ: { value: 0 }, uRuz: { value: 0.35 }, uIsik: isik.uIsik, uSisR: isik.uSisR, uSisY: isik.uSisY };
    this.ag = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.ag.frustumCulled = false; this.ag.renderOrder = 8; this.ag.name = 'ince-duman'; this.ag.raycast = () => {}; this.ag.visible = false; sahne.add(this.ag);
  }
  /** Eski parçacık çağrısının dilinden: boyut ve ömür aynı, görünüş duman. */
  ekle({ konum: p, hiz: h, renk: c, boyut, sure, yercekimi, surukleme }, ara = 0.13) {
    const kos = Math.min(1.9, Math.max(0, -17.5 * yercekimi / Math.max(0.6, surukleme))), N = ayarlar.sade ? 2 : 3, om = sure * 1.5 + 0.35, b = boyut * 0.42, al = boyut < 0.12 ? 0.20 : 0.17;
    for (let q = 0; q < N; q++) { const i = this.i = (this.i + 1) % this.n, o = i * 4, T = this.T, y = 0.88 + Math.random() * 0.24; T.aP.array.set([p.x, p.y, p.z, this.z + q * ara / N], o); T.aV.array.set([h.x * y, h.y * y, h.z * y, om * (0.8 + Math.random() * 0.4)], o); T.aB.array.set([b * 0.6 + 0.006, b * 1.6 + 0.075 * Math.sqrt(om), Math.max(0.6, surukleme), al], o); T.aR.array.set([c.r, c.g, c.b, Math.min(0.999, kos / 2)], o); }
    this.kirli = true; this.son = this.z + om * 1.25 + ara;
  }
  guncelle(dt, ruzgar = 0.35) { this.z += dt; this.u.uZ.value = this.z; this.u.uRuz.value = ruzgar; this.ag.visible = this.z < this.son; if (this.kirli) { this.kirli = false; for (const k in this.T) this.T[k].needsUpdate = true; } }
  temizle() { this.T.aP.array.fill(-999); this.T.aP.needsUpdate = true; this.son = 0; }
}

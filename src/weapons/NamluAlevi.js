/* ============================================================
   NamluAlevi.js — NAMLUDAN ÇIKAN GAZ VE PARLAMA

   Gerçek namlu alevi bir an görünür: ucunda beyaza yakın küçük
   bir çekirdek, alev gizleyenin yarıklarından fışkıran düzensiz
   diller, arkasından gri barut gazı. Her atış ayrı biçimdedir ve
   seri atışta çoğu sönük geçer. Resim dosyası yoktur, hepsi
   gölgelendiricide atışın kendi tohumundan çizilir.

     elde      silah sahnesinde, oyuncunun namlusunda
     dünyada   askerler, araçlar: hepsi tek çizimde
   ============================================================ */
import * as THREE from 'three';
import { rastgele, isaretliRastgele, kistir } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SURE = 0.048, GAZ = 0.42, DN = 28;
const GUR = /* glsl */`
float ah(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float an(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ah(i), ah(i + vec2(1, 0)), f.x), mix(ah(i + vec2(0, 1)), ah(i + vec2(1, 1)), f.x), f.y); }
float a3(vec2 p){ return an(p) * .55 + an(p * 2.3 + 7.) * .29 + an(p * 5.1 + 19.) * .16; }
/* sıcaklık -> renk: çekirdek beyaz, kıyı soluk sarı, yalnız en dış lif turuncu */
vec3 isi(float t){ return mix(mix(vec3(.62, .19, .035), vec3(1.55, .82, .34), smoothstep(.04, .34, t)), vec3(3.4, 2.75, 1.95), smoothstep(.30, .92, t)); }
/* karşıdan: yarıklardan çıkan diller */
float yildiz(vec2 p, float s){ float r = length(p), a = atan(p.y, p.x); vec2 c = vec2(cos(a), sin(a)); float d = an(c * 1.7 + s * 13.7), l = .20 + .95 * pow(smoothstep(.34, .92, d), 1.6); l *= .72 + .5 * an(c * 6. + s * 5.1); float g = 1. - smoothstep(.0, l, r + (a3(p * 7. + s * 31.) - .5) * .16); return max(g * g, exp(-r * r * 58.)); }
/* yandan: ileri püsküren koni */
float koni(vec2 u, float s){ float x = u.x, y = abs(u.y * 2. - 1.), w = mix(.20, .62, smoothstep(.0, .34, x)) * (1. - smoothstep(.30, 1., x)); w *= .62 + .75 * a3(vec2(x * 5. - s * 9., u.y * 3. + s * 17.)); float g = 1. - smoothstep(.0, max(w, .001), y); return g * g * smoothstep(.0, .03, x) * (1.12 - x); }`;

export class NamluAlevi {
  /** @param {THREE.Scene} silahSahnesi @param {THREE.Object3D} dunyaKok */
  constructor(silahSahnesi, dunyaKok) {
    this.kok = new THREE.Group(); this.kok.name = 'namlu-alevi'; this.kok.visible = false; silahSahnesi.add(this.kok); this.sahne = silahSahnesi; this.t = 9;
    const U = this.u = { uS: { value: 0 }, uG: { value: 0 } }, mal = (govde) => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vU; uniform float uS, uG;${GUR}\nvoid main(){ ${govde} gl_FragColor = vec4(isi(g) * smoothstep(.0, .16, g) * uG, 1.); }` });
    this.on = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mal('float g = yildiz(vU * 2. - 1., uS);')); this.kok.add(this.on);
    const yg = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0); this.yan = new THREE.Group(); const ym = mal('float g = koni(vU, uS);'); for (const a of [0, Math.PI / 2]) { const m = new THREE.Mesh(yg, ym); m.rotation.x = a; this.yan.add(m); } this.kok.add(this.yan); this.kok.traverse((n) => { n.frustumCulled = false; n.renderOrder = 6; });
    /* barut gazı: üç duman payı sırayla kullanılır */
    this.gaz = Array.from({ length: 3 }, () => { const u = { uS: { value: 0 }, uT: { value: 1 }, uI: { value: 1 } }, m = new THREE.Mesh(this.on.geometry, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: true, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vU; uniform float uS, uT, uI;${GUR}\nvoid main(){ vec2 p = vU * 2. - 1.; float r = length(p), d = a3(p * 2.1 + uS * 23. + vec2(0., -uT * 1.4)), a = smoothstep(1., .1, r + (d - .5) * .9) * smoothstep(uT * .62, uT * .62 + .5, d + .22) * (1. - uT) * (1. - uT); gl_FragColor = vec4(vec3(.42, .41, .39) * uI, a * .34); }` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; silahSahnesi.add(m); return { m, u, t: 1, v: V(), b: 1 }; }); this.gi = 0;
    /* dünyadaki namlular */
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.dP = new THREE.InstancedBufferAttribute(new Float32Array(DN * 4), 4); this.dY = new THREE.InstancedBufferAttribute(new Float32Array(DN * 4), 4); this.dP.setUsage(THREE.DynamicDrawUsage); this.dY.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.dP); g.setAttribute('aY', this.dY); g.instanceCount = 0;
    this.dm = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: 'attribute vec4 aP, aY; varying vec2 vU; varying float vS, vG, vY; void main(){ vU = position.xy; vS = fract(aY.w); vG = floor(aY.w) / 100.; vec4 a = modelViewMatrix * vec4(aP.xyz, 1.), b = modelViewMatrix * vec4(aP.xyz + aY.xyz * aP.w * 1.5, 1.); vec2 y = b.xy / -b.z - a.xy / -a.z; float l = length(y) * -a.z; vY = clamp(l / aP.w, 0., 1.5); vec2 d = l > .001 ? normalize(y) : vec2(1., 0.), q = vec2(-d.y, d.x); a.xy += d * (position.x * aP.w * (1. + vY * .5) + aP.w * vY * .8) + q * position.y * aP.w; gl_Position = projectionMatrix * a; }', fragmentShader: `varying vec2 vU; varying float vS, vG, vY;${GUR}\nvoid main(){ float g = yildiz(vU * vec2(1., 1. + vY * .55), vS); gl_FragColor = vec4(isi(g) * smoothstep(.0, .16, g) * vG, 1.); }` })); this.dm.frustumCulled = false; this.dm.renderOrder = 4; this.dm.visible = false; this.dm.raycast = () => {}; dunyaKok.add(this.dm); this.dL = []; this.dk = dunyaKok;
  }

  /** Eldeki silah ateş etti. yon: namlunun baktığı yön (silah sahnesinde). */
  at(p, yon, b = 1) {
    const seri = this.t < 0.16, gu = b * (seri ? (Math.random() < 0.38 ? rastgele(0.75, 1.1) : rastgele(0.25, 0.55)) : rastgele(0.8, 1.15)); this.t = 0; this.guc = gu; this.u.uS.value = Math.random(); const k = this.kok; k.visible = gu > 0.05; k.position.copy(p); k.quaternion.setFromUnitVectors(V(1, 0, 0), yon);
    const s = 0.15 * Math.sqrt(b) * rastgele(0.8, 1.2); this.on.scale.setScalar(s); this.on.position.set(0.012, 0, 0); this.on.quaternion.copy(k.quaternion).invert(); this.on.rotateZ(rastgele(0, 6.28)); this.yan.scale.set(s * rastgele(1.0, 1.7), s * 0.62, s * 0.62); this.yan.rotation.x = rastgele(0, 3.14);
    const g = this.gaz[this.gi = (this.gi + 1) % 3]; g.t = 0; g.b = Math.sqrt(b) * rastgele(0.8, 1.25); g.u.uS.value = Math.random(); g.m.position.copy(p).addScaledVector(yon, 0.03); g.v.copy(yon).multiplyScalar(rastgele(0.35, 0.65)).add(V(isaretliRastgele(0.05), rastgele(0.05, 0.12), 0)); g.m.rotation.z = rastgele(0, 6.28); g.m.visible = true;
  }
  /** Dünyadaki bir namlu. */
  dunya(p, yon, b = 1) { if (this.dL.length >= DN) this.dL.shift(); this.dL.push({ x: p.x, y: p.y, z: p.z, yx: yon.x, yy: yon.y, yz: yon.z, b: 0.17 * Math.sqrt(b) * rastgele(0.75, 1.25), g: rastgele(0.55, 1.1), s: Math.random() * 0.98, t: 0 }); }

  guncelle(dt, isik = 1) {
    this.t += dt; if (this.kok.visible) { const k = this.t < dt * 1.01 ? 1 : 1 - this.t / SURE; if (k <= 0) this.kok.visible = false; this.u.uG.value = Math.max(0, k) ** 1.5 * this.guc * 1.25; }
    for (const g of this.gaz) { if (!g.m.visible) continue; g.t += dt / GAZ; if (g.t >= 1) { g.m.visible = false; continue; } g.v.multiplyScalar(Math.exp(-5 * dt)); g.m.position.addScaledVector(g.v, dt); g.m.scale.setScalar((0.045 + 0.20 * Math.sqrt(g.t)) * g.b); g.u.uT.value = g.t; g.u.uI.value = 0.18 + 0.95 * kistir(isik, 0, 1); }
    const L = this.dL, P = this.dP.array, Y = this.dY.array; let n = 0; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; const k = 1 - q.t / 0.055; q.t += dt; if (k <= 0) { L.splice(i, 1); continue; } P.set([q.x, q.y, q.z, q.b], n * 4); Y.set([q.yx, q.yy, q.yz, Math.min(400, Math.floor(k * q.g * 170)) + q.s], n * 4); n++; } this.dm.visible = n > 0; this.dm.geometry.instanceCount = n; if (n) this.dP.needsUpdate = this.dY.needsUpdate = true;
  }
  yikim() { this.kok.removeFromParent(); this.dm.removeFromParent(); for (const g of this.gaz) { g.m.removeFromParent(); g.m.material.dispose(); } this.on.geometry.dispose(); this.on.material.dispose(); this.dm.geometry.dispose(); this.dm.material.dispose(); }
}

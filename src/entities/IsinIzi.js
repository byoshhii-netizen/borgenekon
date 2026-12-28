/* ============================================================
   IsinIzi.js — IŞIN GİBİ AKAN İZ MERMİSİ

   Akkor saniyede elli mermi atar; gökyüzünde ip gibi dizilen
   ışığı bu dosya çizer. Bütün izler tek çizim çağrısıdır ve
   hareketi ekran kartı hesaplar: mermi yalnız doğarken yazılır.
   ============================================================ */
import * as THREE from 'three';

const N = 320, HIZ = 720;
export class IsinIzi {
  constructor(kok) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
    const ek = (ad, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(ad, a); return a; }; this.aBas = ek('aBas', 3); this.aYon = ek('aYon', 3); this.aZ = ek('aZ', 3); /* doğuş, ömür, renk */ for (let i = 0; i < N; i++) this.aZ.setX(i, -99);
    this.u = { uT: { value: 0 }, uPx: { value: 0.0011 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `attribute vec3 aBas; attribute vec3 aYon; attribute vec3 aZ; uniform float uT; uniform float uPx; varying vec2 vP; varying float vR; varying float vS;
        void main() {
          float t = uT - aZ.x, L = 23.0 / ${HIZ.toFixed(1)}; vR = aZ.z;
          if (t < 0.0 || t > aZ.y + L) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          vec3 bas = aBas + aYon * ${HIZ.toFixed(1)} * min(t, aZ.y), son = aBas + aYon * ${HIZ.toFixed(1)} * max(0.0, t - L);
          vec3 k = mix(son, bas, position.x), g = cameraPosition - k; float d = length(g);
          float w = max(0.042, d * uPx * 1.7); vec3 yan = cross(aYon, g / d); float yl = length(yan); yan = yl > 1e-4 ? yan / yl : vec3(1.0, 0.0, 0.0);
          /* tam arkadan bakınca iz noktaya döner: ucu bir top gibi şişer */ k += yan * position.y * w + aYon * (position.x * 2.0 - 1.0) * w * 1.4;
          vec3 yk = normalize(cross(yan, g / d)); k += yk * (position.x * 2.0 - 1.0) * w * (1.0 - smoothstep(0.0, 0.22, yl));
          vP = vec2(position.x, position.y); vS = 1.0 - smoothstep(0.75, 1.0, t / (aZ.y + L)) * 0.5; gl_Position = projectionMatrix * viewMatrix * vec4(k, 1.0);
        }`,
      fragmentShader: `varying vec2 vP; varying float vR; varying float vS;
        void main() { float y = abs(vP.y), oz = smoothstep(0.34, 0.0, y), hl = pow(max(0.0, 1.0 - y), 2.2), b = smoothstep(0.0, 0.35, vP.x) * smoothstep(1.0, 0.94, vP.x) + 0.02;
          vec3 r = mix(vec3(1.0, 0.13, 0.03), vec3(0.15, 1.0, 0.32), vR); vec3 c = (r * hl * 1.5 + mix(vec3(1.0, 0.42, 0.18), vec3(0.5, 1.0, 0.55), vR) * oz * 2.1) * b * vS; gl_FragColor = vec4(c, 1.0); }`
    })); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.raycast = () => {}; this.m.userData.birlestirme = false; this.m.name = 'isin-izi'; this.m.visible = false; kok.add(this.m); this.i = 0; this.t = 0; this.son = 0;
  }
  /** bas noktasından yon doğrultusunda u metre gider. @returns varış süresi */
  at(bas, yon, u, renk = 0) { const i = this.i = (this.i + 1) % N, T = u / HIZ; this.aBas.setXYZ(i, bas.x, bas.y, bas.z); this.aYon.setXYZ(i, yon.x, yon.y, yon.z); this.aZ.setXYZ(i, this.t, T, renk); this.yeni = true; this.son = Math.max(this.son, this.t + T + 0.1); this.m.visible = true; return T; }
  guncelle(dt, kamera) {
    if (!this.m.visible) return; this.t += dt; this.u.uT.value = this.t; if (kamera) this.u.uPx.value = Math.tan(kamera.fov * Math.PI / 360) * 2 / innerHeight; if (this.yeni) { this.yeni = false; this.aBas.needsUpdate = this.aYon.needsUpdate = this.aZ.needsUpdate = true; } if (this.t > this.son) { this.m.visible = false; if (this.t > 500) { this.t = 0; this.son = 0; for (let i = 0; i < N; i++) this.aZ.setX(i, -99); this.aZ.needsUpdate = true; } }
  }
  sifirla() { this.m.visible = false; this.son = this.t; }
}

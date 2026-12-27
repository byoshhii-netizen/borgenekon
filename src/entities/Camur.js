/* ============================================================
   Camur.js — ARACA BULAŞAN, TEKERDEN FIŞKIRAN, YERDE KALAN ÇAMUR

     aracYuzeyi   her aracın kendi boyası: temizken göğü yansıtan
                  vernik; alta, eteğe ve lastiğe gürültüyle çamur
                  bulaşır, miktarı sürüldükçe artar, yağmurda akar
     CamurSacma   tekerleğin kopardığı topaklar: havada döner,
                  yere değince kaybolur (tek çizim çağrısı)
     LastikIzi    lastiğin ardında bıraktığı diş izi: halka tampon,
                  en eski iz en yeninin altında silinir
   ============================================================ */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { ORTAM, GOK_YANSIMA } from '../core/Ortam.js';
import { ayarlar } from '../core/Settings.js';
import { MOBIL } from '../core/Donanim.js';
import { kistir, rastgele } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const YAGIS = { value: 0 };

export function aracYuzeyi(kir = 0.3) {
  const ana = yapiMalzemeleri().yuzey, m = ana.clone(), U = m.userData.camur = { uCam: { value: kir }, uYr: { value: 0 }, uYagis: YAGIS };
  m.shadowSide = THREE.DoubleSide;
  m.onBeforeCompile = (s, R) => {
    ana.onBeforeCompile.call(m, s, R); Object.assign(s.uniforms, U, { uGokT: ORTAM.uGokT, uGokG: ORTAM.uGokG, uPlanT: ORTAM.uPlanT, uPlanM: ORTAM.uPlanM, uPlanG: ORTAM.uPlanG }); s.fragmentShader = '#define ARAC\n' + s.fragmentShader; s.vertexShader = '#define ARAC\n' + s.vertexShader;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uYr; varying vec4 vAk; varying float vAy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ mat4 aM = modelMatrix;\n#ifdef USE_INSTANCING\n aM = aM * instanceMatrix;\n#endif\n vAk = vec4(position, normalize(mat3(aM) * normal).y); vAy = (aM * vec4(position, 1.)).y - uYr; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
        uniform float uCam, uYagis; varying vec4 vAk; varying float vAy; float aCam;
        float ah(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float an3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(ah(i), ah(i + vec3(1,0,0)), f.x), mix(ah(i + vec3(0,1,0)), ah(i + vec3(1,1,0)), f.x), f.y), mix(mix(ah(i + vec3(0,0,1)), ah(i + vec3(1,0,1)), f.x), mix(ah(i + vec3(0,1,1)), ah(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GOK_YANSIMA)
      .replace('diffuseColor.rgb *= vColor.rgb;', /* glsl */`diffuseColor.rgb *= vColor.rgb; aCam = 0.;
        if (vAy < 2.1 && vViewPosition.z < 90.) { vec3 q = vAk.xyz; float a = an3(q * 5.), b = an3(q * 17.), c = an3(q * 46.), n = a * .5 + b * .32 + c * .18;
          float ust = .24 + uCam * .98, bant = smoothstep(ust + .28, ust - .22, vAy + (n - .5) * .95), alt = smoothstep(.25, -.65, vAk.w) * smoothstep(1.5, .7, vAy) * smoothstep(.25, .6, n + uCam * .35);
          float sic = smoothstep(.655, .705, c * .55 + b * .45) * smoothstep(1.9, .45, vAy + (1. - uCam) * .8), akik = smoothstep(.62, .70, an3(vec3(q.x * 13., q.y * 1.3, q.z * 13.))) * smoothstep(1.4, .5, vAy) * .55;
          aCam = clamp(max(max(bant, alt * .9), max(sic, akik * uCam)), 0., 1.) * smoothstep(.02, .22, uCam);
          vec3 cr = mix(vec3(.185, .132, .085), vec3(.092, .063, .038), clamp(uYagis + smoothstep(.6, .1, vAy) * .55, 0., 1.)) * (.68 + n * .66); diffuseColor.rgb = mix(diffuseColor.rgb, cr, aCam); }`)
      .replace(/float roughnessFactor = [^;]*;/, (t) => t + ' roughnessFactor = yF == 3 ? .20 : (yF == 1 ? .42 : roughnessFactor); roughnessFactor = mix(roughnessFactor, .82, aCam);')
      .replace('#include <opaque_fragment>', /* glsl */`{ float kat = yF == 3 ? 1. : (yF == 1 ? .50 : (yF == 2 ? .42 : 0.)); kat *= 1. - aCam;
          if (kat > .01) { vec3 v = normalize(vViewPosition); float f = .040 + .96 * pow(1. - clamp(dot(normal, v), 0., 1.), 5.); outgoingLight = mix(outgoingLight, gokYansi(reflect(-v, normal), yF == 3 ? .03 : .34), min(1., f * kat * (1. + uYagis * .5))); } }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'arac-yuzey'; return m;
}

/* ---------------- fışkıran topaklar ---------------- */
export class CamurSacma {
  constructor(dunya) {
    this.D = dunya; const n = this.n = MOBIL ? 48 : ayarlar.sade ? 120 : 240, g = mergeVertices(new THREE.IcosahedronGeometry(1, 1).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.66 + 0.30 * Math.sin(x * 3.1 + 1) * Math.sin(y * 3.7 + 2) + 0.34 * Math.abs(Math.sin(x * 5.1 + y * 4.3 + z * 6.7)); p.setXYZ(i, x * k * 1.25, y * k * 0.8, z * k); } g.computeVertexNormals();
    this.ag = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0 }), n); this.ag.frustumCulled = false; this.ag.castShadow = false; this.ag.receiveShadow = true; this.ag.raycast = () => {}; this.ag.name = 'camur-topak'; this.ag.visible = false; const c = new THREE.Color(); for (let i = 0; i < n; i++) { this.ag.setMatrixAt(i, M0); this.ag.setColorAt(i, c.setRGB(0.150, 0.104, 0.064).multiplyScalar(0.55 + Math.random() * 0.65)); }
    this.L = Array.from({ length: n }, () => ({ t: 0, p: V(), v: V(), e: V(), w: V(), o: 0, oz: 1 })); this.i = 0; this.sag = 0; dunya.kok.add(this.ag);
  }
  /** p: tekerin yere değdiği yer; yon: aracın gidişi; v: hız; bol: 0-1 */
  sac(p, yx, yz, v, bol, patinaj = 0) {
    const say = bol * (Math.min(Math.abs(v), 14) * 0.22 + patinaj * 2.0); let k = Math.floor(say) + (Math.random() < say % 1 ? 1 : 0); const s = Math.sign(v) || 1;
    while (k-- > 0) { const q = this.L[this.i++ % this.n], h = Math.min(Math.abs(v), 13) * rastgele(0.15, 0.55) + 0.8 + patinaj * 2.2, yan = rastgele(-1, 1); q.t = 2.4; q.o = (0.007 + Math.random() ** 3 * 0.046) * (0.7 + bol * 0.5); q.oz = rastgele(0.6, 1.5); q.p.set(p.x + rastgele(-0.12, 0.12), p.y + 0.05, p.z + rastgele(-0.12, 0.12)); q.v.set(-yx * s * h + yz * yan * 1.1, rastgele(1.3, 3.3) + Math.min(Math.abs(v), 12) * rastgele(0.05, 0.26) + patinaj, -yz * s * h - yx * yan * 1.1); q.e.set(Math.random() * 6, Math.random() * 6, 0); q.w.set(rastgele(-19, 19), rastgele(-14, 14), 0); this.sag = this.n; }
  }
  guncelle(dt) {
    if (this.sag <= 0) { if (this.ag.visible) this.ag.visible = false; return; } this.sag = 0; this.ag.visible = true;
    for (let i = 0; i < this.n; i++) { const q = this.L[i]; if (q.t <= 0) continue; q.t -= dt; q.v.y -= 9.8 * dt; q.v.multiplyScalar(1 - 0.35 * dt); q.p.addScaledVector(q.v, dt); q.e.addScaledVector(q.w, dt);
      if (q.v.y < 0 && q.p.y < this.D.zemin(q.p.x, q.p.y + 1, q.p.z)) q.t = 0; if (q.t <= 0) { this.ag.setMatrixAt(i, M0); continue; } this.sag++; this.ag.setMatrixAt(i, M1.compose(q.p, Q1.setFromEuler(E1.set(q.e.x, q.e.y, q.e.z)), S1.set(q.o * q.oz, q.o, q.o))); }
    this.ag.instanceMatrix.needsUpdate = true;
  }
}
const M0 = new THREE.Matrix4().makeScale(0, 0, 0), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(), S1 = V();

/* ---------------- yerde kalan diş izi ---------------- */
export class LastikIzi {
  constructor(dunya) {
    this.D = dunya; const n = this.n = MOBIL ? 160 : ayarlar.sade ? 480 : 900, g = this.g = new THREE.BufferGeometry(); this.P = new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage); this.Z = new THREE.BufferAttribute(new Float32Array(n * 16), 4).setUsage(THREE.DynamicDrawUsage); const N = new Float32Array(n * 12), I = new Uint16Array(n * 6); for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) N[i * 12 + k * 3 + 1] = 1; const a = i * 4; I.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i * 6); }
    g.setAttribute('position', this.P); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aIz', this.Z); g.setIndex(new THREE.BufferAttribute(I, 1)); this.u = { uT: { value: 0 } };
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { s.uniforms.uT = this.u.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aIz; varying vec4 vIz; varying vec2 vIp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIz = aIz; vIp = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          uniform float uT; varying vec4 vIz; varying vec2 vIp; vec2 iEg;
          float idis(vec2 q){ float a = abs(q.x), t = q.y * 6.4 + a * 5.2, k = abs(fract(t) - .5) * 2.; return max(smoothstep(.30, .52, k) * smoothstep(.66, .58, a), smoothstep(.34, .56, abs(fract(q.y * 6.4 + (q.x > 0. ? .5 : 0.)) - .5) * 2.) * smoothstep(.66, .72, a)) * smoothstep(1., .92, a); }`)
        .replace('#include <map_fragment>', `{ vec2 q = vIz.xy, e = vec2(.03, 0.); float u = length(vViewPosition), h = idis(q), hx = idis(q + e.xy) - idis(q - e.xy), hy = idis(q + e.yx) - idis(q - e.yx); vec2 dX = dFdx(q), dY = dFdy(q), wX = dFdx(vIp), wY = dFdy(vIp); float dt = wX.x * wY.y - wX.y * wY.x; dt = abs(dt) < 1e-9 ? 1e-9 : dt;
            vec2 gu = vec2(dX.x * wY.y - dY.x * wX.y, dY.x * wX.x - dX.x * wY.x) / dt, gs = vec2(dX.y * wY.y - dY.y * wX.y, dY.y * wX.x - dX.y * wY.x) / dt; float ya = smoothstep(26., 10., u); iEg = -(gu * hx * .16 + gs * hy) * .5 * ya;
            float yas = 1. - smoothstep(60., 95., uT - vIz.w), kn = smoothstep(1., .80, abs(q.x)); diffuseColor = vec4(vec3(.105, .074, .046) * mix(1., .55 + h * .7, ya), vIz.z * yas * kn * mix(.62, mix(.40, .92, h), ya)); if (diffuseColor.a < .01) discard; }`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(iEg.x, 1., iEg.y, 0.)).xyz);'); };
    m.customProgramCacheKey = () => 'lastik-izi'; this.ag = new THREE.Mesh(g, m); this.ag.frustumCulled = false; this.ag.receiveShadow = true; this.ag.raycast = () => {}; this.ag.name = 'lastik-izi'; this.ag.renderOrder = 1; this.ag.visible = false; this.i = 0; this.son = new WeakMap(); dunya.kok.add(this.ag);
  }
  _h(x, y, z) { return this.D.zemin(x, y + 1, z) + 0.018; }
  /** Bir teker için: nesne anahtarı, yer, sağ yön, yarı en, koyuluk. */
  bas(an, x, y, z, sx, sz, en, a) {
    let o = this.son.get(an); const sola = [x + sx * en, z + sz * en], saga = [x - sx * en, z - sz * en]; if (!o || Math.hypot(o.x - x, o.z - z) > 3) { this.son.set(an, { x, y, z, l: sola, r: saga, s: o?.s ?? 0, a: 0 }); return; } const u = Math.hypot(o.x - x, o.z - z); if (u < 0.42) return;
    const i = this.i++ % this.n, P = this.P.array, Z = this.Z.array, s1 = o.s + u, koy = (k, q, yy, e, s, al) => { P[i * 12 + k * 3] = q[0]; P[i * 12 + k * 3 + 1] = this._h(q[0], yy, q[1]); P[i * 12 + k * 3 + 2] = q[1]; Z[i * 16 + k * 4] = e; Z[i * 16 + k * 4 + 1] = s; Z[i * 16 + k * 4 + 2] = al; Z[i * 16 + k * 4 + 3] = this.u.uT.value; };
    koy(0, o.l, o.y, 1, o.s, o.a); koy(1, o.r, o.y, -1, o.s, o.a); koy(2, sola, y, 1, s1, a); koy(3, saga, y, -1, s1, a); this.P.addUpdateRange(i * 12, 12); this.Z.addUpdateRange(i * 16, 16); this.P.needsUpdate = this.Z.needsUpdate = true; this.sonAn = this.u.uT.value; this.ag.visible = true; this.g.setDrawRange(0, Math.min(this.i, this.n) * 6); o.x = x; o.y = y; o.z = z; o.l = sola; o.r = saga; o.s = s1 % 1000; o.a = a;
  }
  guncelle(dt) { this.u.uT.value += dt; if (this.ag.visible && this.u.uT.value - (this.sonAn ?? 0) > 96) this.ag.visible = false; }
}
void kistir;

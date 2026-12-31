/* ============================================================
   Patlama.js — PATLAMA

   Ateş topu elle boyanmadı: gerçek bir akışkan benzetimi (sıcak
   gazın genleşmesi, yükselmesi, soğuyup ise dönmesi) önceden
   hesaplandı ve karelere basıldı. Oyunda yalnız oynatılır.

   Bütün patlamalar İKİ çizim çağrısıdır:
     1. kartlar : ateş topu, toz, kıvılcım, parlama, şok halkası
     2. enkaz   : savrulan toprak ve metal
   Konum, dönüş, yerçekimi ekran kartında hesaplanır; işlemciye
   patlama başına bir kez, 60-70 satır veri yazmak düşer.
   ============================================================ */
import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { DUMAN_UNI, DUMAN_GLSL, PUF_ADIM } from '../core/Hacim.js';
import { ses } from '../core/Audio.js';
import { InceDuman } from './InceDuman.js';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';

const PI = Math.PI, TUR = { YER: 0, TOZ: 1, HAVA: 2, KIVILCIM: 3, PARLAMA: 4, HALKA: 5, DUMAN: 6, JET: 7 };
/** Zemine göre toz rengi. */
const TOZ = { toprak: [0.50, 0.41, 0.30], beton: [0.58, 0.56, 0.52], metal: [0.20, 0.18, 0.17] };

const VS = `
  attribute vec4 aP; attribute vec4 aV; attribute vec4 aB; attribute vec4 aR;
  uniform float uZ; uniform vec3 uSag, uUst;
  varying vec2 vUv; varying float vT, vK, vY, vU, vTo, vPay, vTh; varying vec3 vR;
  void main() {
    float y = uZ - aP.w, k = y / aV.w; vK = k; vT = aB.w; vY = y; vR = aR.rgb; vTo = aR.a;
    #ifdef HACIMLI
    if (vT < 5.5 || vT > 6.5) { gl_Position = vec4(2., 2., 2., 1.); return; }
    #elif defined(DUMANSIZ)
    if (vT > 5.5 && vT < 6.5) { gl_Position = vec4(2., 2., 2., 1.); return; }
    #endif
    vPay = max(.25, mix(aB.x, aB.y, .5) * .35); vTh = fract(aP.w * 3.13 + aP.x * .37 + aP.z * .71);
    if (k < 0. || k >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
    vec2 q = position.xy; vec3 p = aP.xyz, w; vUv = q + .5;
    if (vT > 6.5) { /* fışkıran toprak: dibi yerde kalan, ucu yaya giren sivri sütun */
      float t0 = y * .30; vec3 u1 = p + aV.xyz * (1. - exp(-y * 1.5)) / 1.5 - vec3(0., 4.9 * y * y * aB.z, 0.), u0 = p + aV.xyz * (1. - exp(-t0 * 1.5)) / 1.5 - vec3(0., 3.2 * t0 * t0, 0.); float s = position.y + .5; vec3 e = u1 - u0, g = cameraPosition - (u0 + u1) * .5, yn = normalize(cross(e + vec3(0., .001, 0.), g)); w = mix(u0, u1, s) + yn * position.x * mix(aB.y, aB.x, s) * (1. + k * .8); vUv.y = s;
    } else if (vT > 2.5 && vT < 3.5) {
      vec3 h = aV.xyz * exp(-y * .9) - vec3(0., 9.8 * y, 0.); p += aV.xyz * (1. - exp(-y * .9)) / .9 - vec3(0., 4.9 * y * y, 0.);
      vec3 e = normalize(h), s = normalize(cross(e, cameraPosition - p)); w = p + s * q.x * aB.x * 2. + e * q.y * (aB.x + length(h) * .035);
    } else if (vT > 4.5 && vT < 5.5) {
      float b = aB.y * sqrt(k); w = p + vec3(q.x * b, .3, q.y * b);
    } else {
      float s = 1. - exp(-y * aB.z); p += aV.xyz * s / max(aB.z, .001); float b = mix(aB.x, aB.y, vT < .5 || (vT > 1.5 && vT < 2.5) ? k : sqrt(k));
      vec3 ust = vec3(0., 1., 0.), g = normalize(cameraPosition - p); float dik = smoothstep(.55, .9, abs(g.y)); ust = normalize(mix(ust, uUst, dik)); vec3 sag = normalize(cross(ust, g));
      
      #ifdef HACIMLI
      b *= 1.42;
      #endif
      float en = b, boy = b, a = aB.w > 5.5 || (vT > .5 && vT < 1.5) ? fract(aP.w * 7.13 + aP.x) * .9 - .45 : 0., ay = fract(aP.w * 3.77 + aP.z * 1.7) < .5 ? -1. : 1.; vUv.x = ay > 0. ? vUv.x : 1. - vUv.x;
      if (vT < 1.5) { boy = b * 1.19; q.y += .5 - .03; a = 0.; }
      float c = cos(a), n = sin(a); q = mat2(c, -n, n, c) * q; w = p + sag * q.x * en + ust * q.y * boy;
    }
    vec4 v = viewMatrix * vec4(w, 1.); vU = -v.z; gl_Position = projectionMatrix * v;
  }`;
const FS = `
  uniform sampler2D uYer, uKart; uniform vec3 uIsik, uSisR; uniform float uSisY;
  varying vec2 vUv; varying float vT, vK, vY, vU, vTo, vPay, vTh; varying vec3 vR;
  #ifdef HACIMLI
  ${DUMAN_GLSL}
  #endif
  float hs(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
  float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
  vec3 oku(sampler2D d, float f, vec2 izg, float taban, vec2 uv) { float x = mod(f, izg.x), y = floor(f / izg.x) + taban; vec2 u = clamp(uv, .006, .994); return texture2D(d, vec2((x + u.x) / izg.x, 1. - (y + 1. - u.y) / izg.y)).rgb; }
  void main() {
    vec3 c = vec3(0.); float a = 0.; float yakin = smoothstep(.8, 4.5, vU);
    #ifdef HACIMLI
    { float g = smoothstep(0., .05, vK) * pow(1. - vK, 1.1) * vTo * yakin; if (g < .01) discard; vec4 d = puf((vUv - .5) * 2., vTh, vY, .35 + 1.25 * g, vR * 1.75) * min(1., g * 2.2) * yumusakUc(vU, vPay); if (d.a < .004) discard; float s = 1. - exp(-uSisY * uSisY * vU * vU); gl_FragColor = vec4(mix(d.rgb, uSisR * d.a, s), d.a); return; }
    #endif
    if (vT > 6.5) { float s = vUv.y, x = abs(vUv.x - .5) * 2., n = gn(vec2(vUv.x * 5. + vTo * 60., s * 6. - vK * 2.5)) * .6 + gn(vec2(vUv.x * 13., s * 17. - vK * 5.) + vTh * 30.) * .4; a = smoothstep(1., .25, x + (n - .5) * 1.1) * smoothstep(0., .08, s) * smoothstep(1.02, .55, s + (n - .5) * .5) * smoothstep(0., .04, vK) * pow(1. - vK, 1.3) * yakin * .96; c = vR * uIsik * (.45 + n * .75) * a; }
    else if (vT > 5.5) { vec2 q = (vUv - .5) * 2.; float r = length(q), n = gn(vUv * 3.6 + vTo * 40.) * .5 + gn(vUv * 8.3 - vK * 1.5) * .3 + gn(vUv * 17.) * .2; a = smoothstep(1., .1, r + (n - .5) * 1.25) * smoothstep(0., .06, vK) * pow(1. - vK, 1.25) * vTo * yakin; c = vR * uIsik * clamp(.5 + q.y * .38 + (n - .5) * .9, .16, 1.15) * a; }
    else if (vT < 2.5) {
      float son = vT < .5 ? 63. : 15., f = mix(vT < .5 ? 5. : 1.5, son, pow(vK, .571)), i = floor(f); vec2 iz = vT < .5 ? vec2(8., 8.) : vec2(8., 4.); float tb = vT > 1.5 ? 2. : 0.;
      vec3 A = vT < .5 ? oku(uYer, i, iz, 0., vUv) : oku(uKart, i, iz, tb, vUv), B = vT < .5 ? oku(uYer, min(i + 1., son), iz, 0., vUv) : oku(uKart, min(i + 1., son), iz, tb, vUv), m = mix(A, B, f - i);
      a = smoothstep(vT < .5 ? .15 : .03, .97, m.b) * (1. - smoothstep(.62, 1., vK)) * vTo * yakin * (vT < 1.5 ? smoothstep(.0, vT < .5 ? .07 : .2, vUv.y) : 1.); float l = pow(m.r, 2.6) * 1.55 + .035, h = m.g * m.g * 1.35 * (vT < .5 ? exp(-max(0., vY - .09) * 4.2) : 1.); /* gerçek patlayıcıda alev bir an görünür, gerisi toz ve istir */ if (vT < .5) l *= .62 + .55 * vUv.y;
      c = vR * l * uIsik * a * (1. - .82 * smoothstep(.0, .16, h)); c += vec3(h * 8.5, pow(h, 1.22) * 3.9, pow(h, 2.3) * 1.5) * yakin * vTo * (vT < .5 ? smoothstep(.0, .05, vUv.y) : 1.);
    } else if (vT < 3.5) { vec2 q = vUv - .5; float g = smoothstep(.5, .0, abs(q.x)) * smoothstep(.5, .1, abs(q.y)) * (1. - vK); c = mix(vec3(9., 2.4, .4), vec3(12., 8., 3.6), (1. - vK) * g) * g; a = 0.; }
    else if (vT < 4.5) { float r = length(vUv - .5) * 2., g = pow(max(0., 1. - r), 3.4) * 1.7 * (1. - vK) * (1. - vK); c = vR * g * 7.; a = 0.; }
    else { float r = length(vUv - .5) * 2., n = gn(vUv * 9. + vK * 2.) * .5 + gn(vUv * 23.) * .3; a = smoothstep(.62, .88, r + n * .12) * smoothstep(1., .9, r + n * .1) * pow(1. - vK, 1.6) * vTo; c = vR * uIsik * .9 * a; }
    if (max(a, max(c.r, c.g)) < .004) discard; float s = 1. - exp(-uSisY * uSisY * vU * vU); c = mix(c, uSisR * a, s); gl_FragColor = vec4(c, a);
  }`;

export class Patlama {
  constructor(motor, dunya) {
    this.m = motor; this.D = dunya; this.z = 0; this.son = 0; const sade = ayarlar.sade, n = this.n = sade ? 420 : 1100; this.i = 0;
    const kare = new THREE.PlaneGeometry(1, 1), g = this.geo = new THREE.InstancedBufferGeometry(); g.index = kare.index; g.setAttribute('position', kare.attributes.position); g.instanceCount = n;
    this.T = {}; for (const k of ['aP', 'aV', 'aB', 'aR']) { const t = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, t); this.T[k] = t; } this.T.aP.array.fill(-999);
    const bos = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); bos.needsUpdate = true;
    this.u = { uZ: { value: 0 }, uYer: { value: bos }, uKart: { value: bos }, uIsik: { value: new THREE.Color(1, 1, 1) }, uSag: { value: new THREE.Vector3() }, uUst: { value: new THREE.Vector3(0, 1, 0) }, uSisR: { value: new THREE.Color() }, uSisY: { value: 0 } };
    this.kart = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.kart.frustumCulled = false; this.kart.renderOrder = 9; this.kart.name = 'patlama'; this.kart.raycast = () => {}; motor.sahne.add(this.kart);
    /* duman tutamları ayrı, yarım çözünürlüklü hacim geçişinde çizilir; aynı örnek dizisini paylaşır */
    if (motor.hacim) { const mal = this.kart.material; mal.defines = { DUMANSIZ: 1 }; const d = mal.clone(); d.uniforms = Object.assign({}, this.u, DUMAN_UNI); d.defines = { HACIMLI: 1, PUF: PUF_ADIM }; d.depthTest = false; d.side = THREE.DoubleSide; this.tutam = new THREE.Mesh(g, d); this.tutam.frustumCulled = false; this.tutam.name = 'patlama-duman'; motor.hacim.dumanSahnesi.add(this.tutam); }
    const yuk = new THREE.TextureLoader(), al = (ad, k) => yuk.load(`assets/patlama/${ad}`, (t) => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; this.u[k].value = t; motor.render.initTexture?.(t); }); al(sade ? 'yer-k.jpg' : 'yer.jpg', 'uYer'); al(sade ? 'kart-k.jpg' : 'kart.jpg', 'uKart');
    this._enkazKur(sade ? 150 : 300); this.ince = new InceDuman(motor.sahne, this.u);
  }

  _enkazKur(n) {
    const k = new THREE.IcosahedronGeometry(1, 0), p = k.attributes.position; for (let i = 0; i < p.count; i++) { const h = 0.62 + 0.5 * Math.abs(Math.sin(p.getX(i) * 7 + p.getY(i) * 5 + p.getZ(i) * 9)); p.setXYZ(i, p.getX(i) * h, p.getY(i) * h * 0.7, p.getZ(i) * h); } k.computeVertexNormals();
    const g = this.eGeo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', p); g.setAttribute('normal', k.attributes.normal); g.instanceCount = n; this.en = n; this.ei = 0; this.E = {};
    for (const a of ['aP', 'aV', 'aB']) { const t = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, t); this.E[a] = t; } this.E.aP.array.fill(-999);
    this.eM = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: `
      attribute vec4 aP, aV, aB; uniform float uZ; varying vec3 vN; varying float vS, vU;
      void main() { float y = uZ - aP.w; if (y < 0. || y > aV.w) { gl_Position = vec4(2., 2., 2., 1.); return; }
        float b = aV.y, T = (b + sqrt(max(0., b * b + 19.6 * (aP.y - aB.y)))) / 9.8, t = min(y, T); vec3 p = aP.xyz + aV.xyz * t; p.y -= 4.9 * t * t;
        float a = aB.z * t, c = cos(a), s = sin(a); vec3 e = normalize(vec3(aV.z, .3, -aV.x)); mat3 M = mat3(c) + (1. - c) * outerProduct(e, e) + s * mat3(0., e.z, -e.y, -e.z, 0., e.x, e.y, -e.x, 0.);
        float o = aB.x * smoothstep(aV.w, aV.w - 1.2, y); vN = M * normal; vS = aB.w; vec4 v = viewMatrix * vec4(p + M * position * o, 1.); vU = -v.z; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform vec3 uIsik, uSisR; uniform float uSisY; varying vec3 vN; varying float vS, vU; void main() { float l = .32 + .68 * max(0., dot(normalize(vN), vec3(-.42, .78, .46))); vec3 c = mix(vec3(.10, .085, .07), vec3(.34, .30, .25), vS) * l * uIsik; gl_FragColor = vec4(mix(c, uSisR, 1. - exp(-uSisY * uSisY * vU * vU)), 1.); }` }));
    this.eM.frustumCulled = false; this.eM.name = 'patlama-enkaz'; this.eM.raycast = () => {}; this.m.sahne.add(this.eM);
  }

  _k(tur, x, y, z, hx, hy, hz, sure, b0, b1, sur, r, g, b, t = 1, gec = 0) { const i = (this.i = (this.i + 1) % this.n) * 4, T = this.T; T.aP.array.set([x, y, z, this.z + gec], i); T.aV.array.set([hx, hy, hz, sure], i); T.aB.array.set([b0, b1, sur, tur], i); T.aR.array.set([r, g, b, t], i); this.kirli = true; this.son = Math.max(this.son, this.z + gec + sure); }
  _e(x, y, z, hx, hy, hz, sure, boy, yer, don, acik) { const i = (this.ei = (this.ei + 1) % this.en) * 4, E = this.E; E.aP.array.set([x, y, z, this.z], i); E.aV.array.set([hx, hy, hz, sure], i); E.aB.array.set([boy, yer, don, acik], i); this.eKirli = true; this.eSon = Math.max(this.eSon ?? 0, this.z + sure); }

  /**
   * @param {THREE.Vector3} p merkez  @param {number} R etki yarıçapı (m)
   * @param {object} o {hava: havada mı, zemin: 'toprak'|'beton'|'metal', sessiz, kucuk}
   */
  patlat(p, R, { hava = false, zemin = 'toprak', sessiz = false, guc = 1 } = {}) {
    const goz = this.m.kamera.position, u = goz.distanceTo(p), oran = kistir(ayarlar.al('parcacikYogunlugu') ?? 1, 0.3, 1) * (u > 260 ? 0.35 : u > 140 ? 0.6 : 1), yer = this.D.yukseklik(p.x, p.z), havada = hava || p.y - yer > R * 0.5 + 3, y0 = havada ? p.y : p.y, c = TOZ[zemin] ?? TOZ.toprak, S = Math.sqrt(R / 9), W = R * 2.5, x = p.x, z = p.z, is = [0.215, 0.188, 0.162];
    if (!sessiz) setTimeout(() => ses.patlama(p, kistir(S * 1.35 * guc, 0.7, 2.4), zemin), Math.min(1500, u / 0.34));
    /* parlama */ this._k(TUR.PARLAMA, x, y0 + R * 0.25, z, 0, 0, 0, 0.16 + 0.05 * S, R * 3.6, R * 5.2, 0, 1, 0.70, 0.40); this._k(TUR.PARLAMA, x, y0 + R * 0.4, z, 0, R * 0.6, 0, 0.9 * S, R * 3.4, R * 2, 1, 0.42, 0.17, 0.05);
    if (havada) { for (let i = 0; i < 4; i++) { const a = i * 2.2 + Math.random(), u = i ? R * 0.42 : 0; this._k(TUR.HAVA, x + Math.cos(a) * u, y0 + isaretliRastgele(R * 0.3) * (i ? 1 : 0), z + Math.sin(a) * u, Math.cos(a) * u * 0.5, 0.6, Math.sin(a) * u * 0.5, (4.4 - i * 0.4) * S, W * (i ? 0.62 : 0.95), W * (i ? 0.95 : 1.25), 1, ...is, 1, i * 0.04); } }
    else {
      /* şok halkası ve yere yayılan toz */
      this._k(TUR.HALKA, x, y0, z, 0, 0, 0, 0.55 * S, 0, R * 6.5, 0, ...c.map((q) => q * 1.2), 0.5); const n = Math.round(10 * oran);
      for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + isaretliRastgele(0.3), v = rastgele(1.2, 2.3) * R; this._k(TUR.DUMAN, x + Math.cos(a) * R * 0.35, y0 + R * 0.10, z + Math.sin(a) * R * 0.35, Math.cos(a) * v, rastgele(0.2, 0.7), Math.sin(a) * v, rastgele(3.2, 5.6) * S, R * 0.35, R * rastgele(1.0, 1.7), 2.3, c[0] * 0.78, c[1] * 0.78, c[2] * 0.78, 0.62, 0.02); }
      /* sivri toprak fışkırmaları */ const j = Math.round((zemin === 'metal' ? 8 : 34) * oran); for (let i = 0; i < j; i++) { const a = Math.random() * 6.283, e = rastgele(0.45, 1.48), v = rastgele(1.9, 5.2) * R * (0.7 + 0.5 * Math.sin(e)), q = rastgele(0.26, 0.62); this._k(TUR.JET, x + Math.cos(a) * R * 0.12, y0 - R * 0.05, z + Math.sin(a) * R * 0.12, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v, rastgele(0.9, 1.9) * S, R * rastgele(0.05, 0.13), R * rastgele(0.16, 0.34), 0.8, c[0] * q, c[1] * q * 0.95, c[2] * q * 0.9, Math.random(), Math.random() * 0.03); }
      /* ardından tüten koyu sütun */ for (let i = 0; i < Math.round(9 * oran); i++) this._k(TUR.DUMAN, x + isaretliRastgele(R * 0.25), y0 + R * (0.3 + i * 0.12), z + isaretliRastgele(R * 0.25), 0.5 + isaretliRastgele(0.4), R * rastgele(0.30, 0.62), 0.3, rastgele(8, 16) * S, R * 0.5, R * rastgele(1.5, 2.6), 0.36, 0.13, 0.118, 0.105, 0.80, 0.18 + i * 0.22);
      /* asıl gövde: arkada büyük, önde biraz geç açılan ikinci */
      this._k(TUR.YER, x - R * 0.12, y0, z, 0, 0, 0, 5.4 * S, W * 0.92, W * 1.08, 1, ...is, 1, 0.03); this._k(TUR.YER, x + isaretliRastgele(R * 0.2), y0, z + isaretliRastgele(R * 0.2), 0, 0, 0, 5.2 * S, W * 0.98, W * 1.1, 1, ...is, 1); if (R > 12) this._k(TUR.YER, x + R * 0.4, y0, z - R * 0.3, 0, 0, 0, 6 * S, W * 0.7, W * 0.95, 1, ...is, 0.95, 0.09);
      /* fışkıran toprak: yay çizen, arkasında iz bırakan parçalar */
      const m = Math.round(6 * oran); for (let i = 0; i < m; i++) { const a = Math.random() * 6.283, v = rastgele(0.6, 1.1) * R, h = rastgele(1.1, 1.75) * R; for (let q = 1; q < 7; q++) { const t = q * 0.12 * S; this._k(TUR.DUMAN, x + Math.cos(a) * v * t, y0 + h * t - 4.9 * t * t, z + Math.sin(a) * v * t, 0, 0.35, 0, rastgele(1.2, 2.2) * S, R * 0.16, R * (0.62 - q * 0.05), 1, c[0] * 0.62, c[1] * 0.62, c[2] * 0.62, 0.9 - q * 0.08, t); } }
      /* tozun havada asılı kalanı */
      if (oran > 0.5) for (let i = 0; i < 3; i++) this._k(TUR.DUMAN, x + isaretliRastgele(R * 0.7), y0 + R * rastgele(0.35, 0.8), z + isaretliRastgele(R * 0.7), 0.5, 0.35, 0.2, 9 * S, R * 1.4, R * 3.0, 0.5, c[0] * 1.1, c[1] * 1.1, c[2] * 1.1, 0.4, 0.9);
    }
    const k = Math.round((zemin === 'metal' ? 130 : 84) * oran * (ayarlar.sade ? 0.45 : 1)); for (let i = 0; i < k; i++) { const a = Math.random() * 6.283, e = rastgele(0.05, 1.45), v = rastgele(1.2, 5.4) * R * (Math.random() < 0.2 ? 1.5 : 1); this._k(TUR.KIVILCIM, x, y0 + 0.4, z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v, rastgele(0.4, 1.9), rastgele(0.022, 0.060) * Math.max(1, S), 0, 0, 1, 1, 1); }
    const d = Math.round((havada ? 12 : 30) * oran); for (let i = 0; i < d; i++) { const a = Math.random() * 6.283, v = rastgele(0.3, 1.5) * R; this._e(x, y0 + 0.3, z, Math.cos(a) * v, rastgele(0.7, 2.0) * R, Math.sin(a) * v, rastgele(5, 9), rastgele(0.05, 0.2) * Math.min(2, S) * (Math.random() < 0.12 ? 2.2 : 1), this.D.yukseklik(x + Math.cos(a) * v * 1.6, z + Math.sin(a) * v * 1.6) + 0.04, isaretliRastgele(14), Math.random()); }
  }
  /** Kısa toz: iri merminin saplanması, yıkılan duvar, lastik tozu. */
  toz(x, y, z, R = 1.6, zemin = 'toprak', { sure = 1.6, hx = 0, hy = 0.8, hz = 0, t = 0.7 } = {}) { const c = TOZ[zemin] ?? TOZ.toprak; this._k(TUR.DUMAN, x, y + R * 0.2, z, hx, hy, hz, sure, R * 0.5, R * 1.25, 1.4, c[0] * 0.86, c[1] * 0.86, c[2] * 0.86, t); }
  /** Parçacık çağrılarından gelen iri duman: hacimli tutam. */
  bulut(p, h, c, boyut, sure, yercekimi = 0, surukleme = 1.4) { const y = Math.max(0, -17.5 * yercekimi / Math.max(0.6, surukleme)) * 0.6; this._k(TUR.DUMAN, p.x, p.y, p.z, h.x, h.y + y * surukleme * 0.5, h.z, sure * 1.25 + 0.3, boyut * 0.42, boyut * 1.15, Math.max(0.4, surukleme), c.r, c.g, c.b, 0.5); }
  /** Yanan araç, yapı: tek duman tutamı ve istenirse alev. */
  yanma(x, y, z, R, alev = true) { this._k(TUR.DUMAN, x + isaretliRastgele(R * 0.2), y + R * 0.5, z + isaretliRastgele(R * 0.2), 0.8, 2.6, 0.3, rastgele(4, 6), R * 0.6, R * 2.3, 0.35, 0.10, 0.095, 0.09, 0.8); if (alev) this._k(TUR.HAVA, x + isaretliRastgele(R * 0.3), y + R * 0.35, z + isaretliRastgele(R * 0.3), 0, 1.4, 0, rastgele(0.9, 1.4), R * 0.7, R * 1.1, 1, 0.25, 0.22, 0.2, 0.95); }
  /** Mühimmat tutuşması: kapaktan yukarı fışkıran basınçlı alev ve kıvılcım yağmuru. */
  fiskiran(p, yon, g = 1) { const y = rastgele(11, 19) * g; for (let i = 0; i < 2; i++) this._k(TUR.HAVA, p.x + yon.x * i * 0.7, p.y + yon.y * i * 0.7, p.z + yon.z * i * 0.7, yon.x * y + isaretliRastgele(1.2), yon.y * y, yon.z * y + isaretliRastgele(1.2), rastgele(0.45, 0.75), 0.7 * g, 2.5 * g, 1.6, 0.22, 0.2, 0.18, 0.95); this._k(TUR.PARLAMA, p.x + yon.x, p.y + yon.y * 1.5, p.z + yon.z, 0, 0, 0, 0.12, 9 * g, 8 * g, 0, 0.8, 0.42, 0.16); for (let i = 0; i < 5; i++) this._k(TUR.KIVILCIM, p.x, p.y, p.z, yon.x * y + isaretliRastgele(6), yon.y * y * rastgele(0.6, 1.3), yon.z * y + isaretliRastgele(6), rastgele(0.6, 1.8), rastgele(0.02, 0.05), 0, 0, 1, 1, 1); if (Math.random() < 0.4) this._k(TUR.DUMAN, p.x, p.y + 3, p.z, 0.9, 5, 0.4, rastgele(4, 7), 1.1, 4.6, 0.5, 0.09, 0.085, 0.08, 0.8, 0.2); }
  /** Top namlusu: öne püsküren alev ve duman. */
  namlu(p, yon, R = 1.4) { for (let i = 0; i < 3; i++) this._k(TUR.HAVA, p.x + yon.x * i * R * 0.5, p.y + yon.y * i * R * 0.5, p.z + yon.z * i * R * 0.5, yon.x * 9, yon.y * 9, yon.z * 9, 0.5 + i * 0.12, R * (0.9 - i * 0.12), R * 1.7, 3, 0.5, 0.47, 0.43, 0.9); this._k(TUR.PARLAMA, p.x, p.y, p.z, 0, 0, 0, 0.1, R * 5, R * 5, 0, 1, 0.75, 0.42); for (let i = 0; i < 4; i++) this._k(TUR.DUMAN, p.x, p.y, p.z, yon.x * (4 + i * 5) + isaretliRastgele(1), yon.y * 6 + 0.6, yon.z * (4 + i * 5) + isaretliRastgele(1), rastgele(1.4, 2.4), R * 0.5, R * 2, 2.4, 0.55, 0.53, 0.5, 0.45); }

  guncelle(dt) {
    this.ince.guncelle(dt, 0.35); this.z += dt; const u = this.u; u.uZ.value = this.z; this.kart.visible = this.z < this.son + 0.05; this.eM.visible = this.z < (this.eSon ?? 0); if (this.tutam) this.tutam.visible = this.kart.visible;
    if (this.kirli) { this.kirli = false; for (const k in this.T) this.T[k].needsUpdate = true; } if (this.eKirli) { this.eKirli = false; for (const k in this.E) this.E[k].needsUpdate = true; }
    /* ortam ışığını toz ve kan da okur: her kare yazılır */ const e = this.m.kamera.matrixWorld.elements; u.uUst.value.set(e[4], e[5], e[6]); const ge = this.D.zaman?.geceOrani ?? 0, g = 1 - ge * 0.93; u.uIsik.value.setRGB(g * 1.05, g, g * (0.93 + ge * 0.25)); const s = this.m.sahne.fog; if (s) { u.uSisR.value.copy(s.color); u.uSisY.value = s.density; }
  }
  temizle() { this.ince.temizle(); for (const k of [this.T, this.E]) { k.aP.array.fill(-999); k.aP.needsUpdate = true; } this.son = this.eSon = 0; }
}

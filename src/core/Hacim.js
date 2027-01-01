/* ============================================================
   Hacim.js — HAVANIN KENDİSİ: ışık hüzmesi, duman, hareket izi

   Dünya çizildikten sonra, silahtan önce, dünyanın derinliği
   elimizdeyken küçük çözünürlükte üç iş yapılır:

     duman   yarım çözünürlük. Her tutam düz bir resim değil,
             içinden ışın yürütülen bir küredir: güneşe bakan yanı
             aydınlık, içi kendi gölgesinde koyudur; duvara ve yere
             değdiği yerde kesilmez, erir.
     hüzme   dörtte bir. Güneşin gölge haritası boyunca yürünür:
             ağacın, binanın arasından süzülen ışık havada görünür.
             Gece sokak lambasının altında ışık konisi durur.
     hız     dörtte bir. Kameranın önceki karedeki yerine göre her
             pikselin yolu; son birleştirmede hareket bulanıklığı.

   Dar kartta adım sayısı azalır, yük artarsa sırayla kapanır.
   ============================================================ */
import * as THREE from 'three';
import { ayarlar } from './Settings.js';
import { MOBIL } from './Donanim.js';
import { ATMOS } from './Hafif.js';
import { ORTAM } from './Ortam.js';
import { hacimDokusu } from '../world/GokHarita.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', F = (x) => ({ value: x });
export const DUMAN_UNI = { uHacim: F(null), uGnY: F(new THREE.Vector3(0, 1, 0)), uGnR: F(new THREE.Color(1, 1, 1)), uGkR: F(new THREE.Color(0.5, 0.5, 0.5)), uSg: F(new THREE.Vector3(1, 0, 0)), uUs: F(new THREE.Vector3(0, 1, 0)), uGz: F(new THREE.Vector3(0, 0, 1)), uDerin: F(null), uDp: F(new THREE.Vector4(0.1, 1000, 1, 1)) };

/** Tek duman tutamı: q birim karede (-1..1). Dönen: çarpılmış renk, örtücülük. */
export const DUMAN_GLSL = /* glsl */`
precision highp sampler3D; uniform sampler3D uHacim; uniform vec3 uGnY, uGnR, uGkR, uSg, uUs, uGz; uniform highp sampler2D uDerin; uniform vec4 uDp;
float pufY(vec3 l, vec3 o){ float r = dot(l, l); if (r > 1.) return 0.; float n = textureLod(uHacim, l * .26 + o, 0.).r, e = textureLod(uHacim, l * .62 + o.zxy, 0.).g; return clamp((1. - sqrt(r)) * 1.55 + (n - .56) * 2.5 + (e - .62) * .95 - .16, 0., 1.); }
vec4 puf(vec2 q, float tohum, float yas, float yog, vec3 renk){
  float r2 = dot(q, q); if (r2 >= 1.) return vec4(0.); float z = sqrt(1. - r2), dt = 2. * z / float(PUF), gx = floor(mod(gl_FragCoord.x, 4.)), gy2 = floor(mod(gl_FragCoord.y, 4.)), js = fract((gx * 5. + gy2 * 11. + gx * gy2 * 3.) / 16. + tohum), T = 1.; vec3 C = vec3(0.), o = vec3(tohum * 7.13, tohum * 3.77 - yas * .16, tohum * 5.31);
  for (int i = 0; i < PUF; i++){ vec3 l = uSg * q.x + uUs * q.y + uGz * (z - (float(i) + js) * dt); float d = pufY(l, o); if (d < .01) continue;
    float s = pufY(l + uGnY * .30, o) + pufY(l + uGnY * .72, o) * .8, is = max(exp(-s * 1.9 * yog), exp(-s * .5) * .30); vec3 L = renk * (uGnR * is + uGkR * (.62 + .38 * l.y)); float a = 1. - exp(-d * dt * yog * 4.6); C += T * a * L; T *= 1. - a; if (T < .03) break; }
  return vec4(C, 1. - T); }
/* yere, duvara değerken erisin */
float yumusakUc(float vz, float pay){ float d = texture2D(uDerin, gl_FragCoord.xy * uDp.zw).x, z = uDp.x * uDp.y / (uDp.y - d * (uDp.y - uDp.x)); return clamp((z - vz) / pay, 0., 1.); }`;
export const PUF_ADIM = ayarlar.sade ? 5 : 7;

const ORTAK = /* glsl */`precision highp float; varying vec2 vUv; uniform highp sampler2D tDerin; uniform vec4 uPro; uniform float uOran; uniform mat4 uKam;
float uz(vec2 u){ float d = texture2D(tDerin, u).x; return uPro.z * uPro.w / (uPro.w - d * (uPro.w - uPro.z)); }`;
const HUZME = ORTAK + /* glsl */`
#include <packing>
uniform sampler2D tG, tU; uniform mat4 uG, uU; uniform vec3 uGun, uYon; uniform float uYog, uUzak; uniform vec4 uL[NL]; uniform vec3 uLr[NL];
float golge(vec3 p){ vec3 q = (uG * vec4(p, 1.)).xyz; if (all(greaterThan(q.xy, vec2(.01))) && all(lessThan(q.xy, vec2(.99)))) return step(q.z - .0012, unpackRGBAToDepth(textureLod(tG, q.xy, 0.))); q = (uU * vec4(p, 1.)).xyz; if (all(greaterThan(q.xy, vec2(0.))) && all(lessThan(q.xy, vec2(1.)))) return step(q.z - .002, unpackRGBAToDepth(textureLod(tU, q.xy, 0.))); return 1.; }
void main(){
  vec2 u = vUv * uOran; float z = min(uz(u), 400.); vec3 r = mat3(uKam) * vec3((vUv * 2. - 1.) * uPro.xy, -1.), o = uKam[3].xyz; float rl = length(r); vec3 y = r / rl; float L = z * rl;
  vec2 g = floor(mod(gl_FragCoord.xy, 4.)); float js = fract((g.x * 5. + g.y * 11. + g.x * g.y * 3.) / 16.); vec3 C = vec3(0.);
  if (uYog > .00002){ float c = dot(y, uYon), hg = .19 / pow(1.6400 - 1.6 * c, 1.5) * .42 + .035; if (hg > .03) { float son = min(L, uUzak), s = 0.;
      for (int i = 0; i < ADIM; i++){ /* yakında sık, uzakta seyrek */ float a = (float(i) + js) / float(ADIM), b = a * a * son; vec3 p = o + y * b; float d = uYog * exp(-max(p.y - o.y + 2., 0.) * .035) * 2. * a * son / float(ADIM); s += golge(p) * exp(-b * uYog * 1.4) * d; } C += uGun * s * hg; } }
  for (int i = 0; i < NL; i++){ if (uL[i].w < .01) continue; vec3 m = uL[i].xyz - o; float b = dot(m, y), h2 = dot(m, m) - b * b, R = uL[i].w; if (h2 > R * R) continue; float w = sqrt(R * R - h2), a0 = max(b - w, 0.), a1 = min(b + w, L); if (a1 <= a0) continue; float dt = (a1 - a0) / 7., s = 0.;
    for (int k = 0; k < 7; k++){ vec3 p = y * (a0 + (float(k) + js) * dt) - m; float d2 = dot(p, p), d = sqrt(d2), kn = smoothstep(.20, .92, -p.y / max(d, .01)); s += (kn + .10) / (d2 + .30) * smoothstep(R, R * .3, d); } C += uLr[i] * s * dt; }
  gl_FragColor = vec4(min(C, vec3(6.)), z);
}`;
/* Hacimli sis: çukurda yığılan, rüzgârla sürüklenen öbekler. Güneş gölge haritasından süzülür. rgb ışık, a geçirgenlik. */
const SIS = HUZME.slice(0, HUZME.indexOf('void main(){')) + /* glsl */`
precision highp sampler3D; uniform sampler3D uHacim; uniform vec3 uSisR; uniform vec4 uSs; uniform float uAn, uBas;
void main(){
  vec2 u = vUv * uOran; float zz = uz(u), z = min(zz, 420.); vec3 r = mat3(uKam) * vec3((vUv * 2. - 1.) * uPro.xy, -1.), o = uKam[3].xyz; float rl = length(r); vec3 y = r / rl; float L = z * rl, son = min(L, 340.);
  vec2 g = floor(mod(gl_FragCoord.xy, 4.)); float js = fract((g.x * 5. + g.y * 11. + g.x * g.y * 3.) / 16.), T = 1.; vec3 C = vec3(0.); float c = dot(y, uYon), hg = .0796 * (1. - .55) / pow(1.5476 - 1.48 * c, 1.5) + .045;
  for (int i = 0; i < SADIM; i++){ float a = (float(i) + js) / float(SADIM), t = son * a * a, dt = 2. * a * son / float(SADIM); vec3 p = o + y * t; if (p.y < -3.4) continue; float h = max(p.y - uSs.z, 0.), yg = exp(-h / uSs.y); if (yg < .004) continue;
    float n = textureLod(uHacim, p * vec3(.0085, .019, .0085) + vec3(uAn * .010, 0., uAn * .006), 0.).r * .7 + textureLod(uHacim, p * vec3(.031, .06, .031) - vec3(uAn * .014, uAn * .004, 0.), 0.).r * .3; float d = uSs.x * yg * mix(1., smoothstep(.34, .72, n) * 1.9, uSs.w) * smoothstep(uBas * .3, uBas, t);
    if (d < .00004) continue; float gl = golge(p), e = exp(-d * dt); vec3 I = uSisR * (.62 + .38 * smoothstep(0., uSs.y * 1.6, h)) * mix(.72, 1., gl) + uGun * hg * gl * 1.15; C += T * (1. - e) * I; T *= e; if (T < .015) { T = 0.; break; } }
  gl_FragColor = vec4(min(C, vec3(6.)), T);
}`;
/* yarım çözünürlüğe derinliğe bakarak büyütme: kenarda sis taşmaz, örnekleme deseni silinir */
const SISB = ORTAK + /* glsl */`uniform sampler2D tK; uniform vec2 uP; void main(){ vec2 u = vUv * uOran, m = vec2(uOran) - uP; float z0 = uz(u); vec4 t = vec4(0.); float w = 0.; vec2 k = (floor(u / uP) + .5) * uP; for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++){ vec2 q = clamp(k + (vec2(float(x), float(y)) - .5) * uP, uP * .5, m); float z = uz(q), s = 1. / (.02 + abs(z - z0) / (z0 * .06 + .15)); t += texture2D(tK, q) * s; w += s; } gl_FragColor = t / w; }`;
const SISE = `precision mediump float; varying vec2 vUv; uniform sampler2D tK; uniform float uOran; void main(){ gl_FragColor = texture2D(tK, vUv * uOran); }`;
const SIL = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D tK; uniform vec2 uP; uniform float uOran; void main(){ vec2 u = vUv * uOran, m = vec2(uOran) - uP; vec4 o = texture2D(tK, u); vec3 t = vec3(0.); float w = 0.; for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++){ vec4 s = texture2D(tK, min(u + vec2(float(x), float(y)) * uP, m)); float k = max(.03, 1. - abs(s.a - o.a) / (1. + o.a * .12)); t += s.rgb * k; w += k; } gl_FragColor = vec4(t / w, o.a); }`;
const EKLE = `precision mediump float; varying vec2 vUv; uniform sampler2D tK; uniform float uOran; void main(){ gl_FragColor = vec4(texture2D(tK, vUv * uOran).rgb, 0.); }`, UST = `precision mediump float; varying vec2 vUv; uniform sampler2D tK; uniform float uOran; uniform vec2 uP; void main(){ /* 4x4 kutu: örnekleme deseni tam silinir */ vec2 u = vUv * uOran, m = vec2(uOran) - uP; vec4 c = (texture2D(tK, min(u + uP * vec2(-.5, -.5), m)) + texture2D(tK, min(u + uP * vec2(1.5, -.5), m)) + texture2D(tK, min(u + uP * vec2(-.5, 1.5), m)) + texture2D(tK, min(u + uP * vec2(1.5, 1.5), m))) * .25; if (c.a < .002) discard; gl_FragColor = c; }`;
const HIZ = ORTAK + /* glsl */`uniform mat4 uEski; uniform float uKat; void main(){ vec2 u = vUv * uOran; float z = uz(u); if (z < 2.6){ gl_FragColor = vec4(0.); return; } z = min(z, 800.); vec3 p = (uKam * vec4(vec3((vUv * 2. - 1.) * uPro.xy, -1.) * z, 1.)).xyz; vec4 e = uEski * vec4(p, 1.); vec2 h = e.w > .05 ? vUv - (e.xy / e.w * .5 + .5) : vec2(0.); h *= uKat; float l = length(h); gl_FragColor = vec4(h * min(1., .030 / max(l, 1e-5)), 0., 1.); }`;

export class Hacim {
  constructor(motor) {
    this.m = motor; const S = motor.sonIslem, R = motor.render; this.S = S; this.dumanSahnesi = new THREE.Scene(); this.dumanSahnesi.matrixWorldAutoUpdate = true; const rt = (t = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(2, 2, { type: t, depthBuffer: false }); void R;
    this.dum = rt(); this.hz1 = rt(); this.hz2 = rt(); this.hiz = rt(); this.f1 = rt(); this.f2 = rt(); const NL = this.NL = Math.max(1, motor._isikHavuzu?.length ?? 4); this.L = Array.from({ length: NL }, () => new THREE.Vector4()); this.Lr = Array.from({ length: NL }, () => new THREE.Vector3());
    const M = (fs, u, ek = {}, d = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, defines: d, depthTest: false, depthWrite: false, toneMapped: false, ...ek }), ort = { tDerin: F(S.hedef.depthTexture), uPro: F(new THREE.Vector4()), uOran: S.oran, uKam: F(new THREE.Matrix4()) }; this.ort = ort;
    this.mH = M(HUZME, { ...ort, tG: F(null), tU: F(null), uG: F(new THREE.Matrix4()), uU: F(new THREE.Matrix4()), uGun: F(new THREE.Vector3()), uYon: F(new THREE.Vector3()), uYog: F(0), uUzak: F(70), uL: F(this.L), uLr: F(this.Lr) }, {}, { NL, ADIM: ayarlar.sade ? 9 : 16 });
    this.mS = M(SIL, { tK: F(this.hz1.texture), uP: F(new THREE.Vector2()), uOran: S.oran }); this.mE = M(EKLE, { tK: F(this.hz2.texture), uOran: S.oran }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }); this.mU = M(UST, { tK: F(this.dum.texture), uOran: S.oran, uP: F(new THREE.Vector2()) }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: true });
    this.mF = M(SIS, { ...this.mH.uniforms, uHacim: F(hacimDokusu()), uSisR: F(new THREE.Vector3()), uSs: F(new THREE.Vector4(0, 14, 0, 1)), uAn: F(0), uBas: F(2) }, {}, { NL, ADIM: 1, SADIM: ayarlar.sade ? 9 : 15 }); this.mFb = M(SISB, { ...ort, tK: F(this.f1.texture), uP: F(new THREE.Vector2()) }); this.mFe = M(SISE, { tK: F(this.f2.texture), uOran: S.oran }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, transparent: true });
    this.mV = M(HIZ, { ...ort, uEski: F(new THREE.Matrix4()), uKat: F(0) }); this.VP = new THREE.Matrix4(); this.eski = new THREE.Matrix4(); this.ep = new THREE.Vector3(); this.eq = new THREE.Quaternion(); DUMAN_UNI.uHacim.value = hacimDokusu(); DUMAN_UNI.uDerin.value = S.hedef.depthTexture; this.v = new THREE.Vector3(); this.boyG = 0;
  }
  _boyut() { const g = this.S.hedef.width, y = this.S.hedef.height; if (g === this.boyG && y === this.boyY) return; this.boyG = g; this.boyY = y; this.dum.setSize(Math.ceil(g / 2), Math.ceil(y / 2)); for (const h of [this.hz1, this.hz2, this.hiz, this.f1]) h.setSize(Math.ceil(g / 4), Math.ceil(y / 4)); this.f2.setSize(Math.ceil(g / 2), Math.ceil(y / 2)); this.mFb.uniforms.uP.value.set(1 / this.f1.width, 1 / this.f1.height); this.mS.uniforms.uP.value.set(1 / this.hz1.width, 1 / this.hz1.height); this.mU.uniforms.uP.value.set(1 / this.dum.width, 1 / this.dum.height); }
  /** Dünya çizildi, silah daha çizilmedi. */
  ciz(kam, dt) {
    this._boyut(); const S = this.S, m = this.m, R = m.render, o = S.oran.value, e = kam.projectionMatrix.elements, D = DUMAN_UNI, kis = S.kis, K = kam.matrixWorld.elements; this.ort.uPro.value.set(1 / e[0], 1 / e[5], kam.near, kam.far); this.ort.uKam.value.copy(kam.matrixWorld);
    /* --- duman --- */
    const du = this.dumanSahnesi.children.some((n) => n.visible); if (du) {
      const g = m.gunes, gk = m.gokIsigi; D.uSg.value.set(K[0], K[1], K[2]); D.uUs.value.set(K[4], K[5], K[6]); D.uGz.value.set(K[8], K[9], K[10]); D.uGnY.value.set(ATMOS[0], ATMOS[1], ATMOS[2]); D.uGnR.value.copy(g.color).multiplyScalar(g.intensity * 0.17); D.uGkR.value.copy(gk.color).multiplyScalar(gk.intensity * 0.20); D.uDp.value.set(kam.near, kam.far, 1 / this.dum.width, 1 / this.dum.height);
      S._dilim(this.dum); const ac = R.autoClear, ak = R.getClearAlpha(), kr = R.getClearColor(this._kr ??= new THREE.Color()).getHex(); R.setRenderTarget(this.dum); R.setClearColor(0, 0); R.autoClear = false; R.clear(true, false, false); R.render(this.dumanSahnesi, kam); R.setClearColor(kr, ak); R.autoClear = ac; S._ciz(this.mU, S.hedef);
    }
    /* --- hüzme --- */
    const U = this.mH.uniforms, gl = m.golge, sg = Math.max(ATMOS[4], ATMOS[5], ATMOS[6]); let la = 0; if (ayarlar.al('isikHuzmesi') !== false && kis < 3) {
      const P = m._isikHavuzu ?? []; for (let i = 0; i < this.NL; i++) { const l = P[i]; if (l && l.intensity > 0.05 && l.userData.dis) { this.L[i].set(l.position.x, l.position.y, l.position.z, Math.min(l.distance, 11)); this.Lr[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * 0.0021 * (1 + ORTAM.uIslak.value * 1.3)); la++; } else this.L[i].w = 0; }
      const by = this.v.set(-K[8], -K[9], -K[10]).dot(U.uYon.value.set(ATMOS[0], ATMOS[1], ATMOS[2])), al = 1 - Math.min(1, ATMOS[1] * 1.6), gunes = sg > 0.03 && by > -0.35 && gl?.on && gl.Uh && gl.uzakPoz && m.render.shadowMap.enabled && gl.son; U.uYog.value = gunes ? 0.0052 * (1 - 0.94 * (m.bulutDenizi?.k ?? 0)) * (1 + al * 1.5 + ORTAM.uIslak.value * 1.6) : 0;
      if (gunes || la) { if (gunes) { U.tG.value = gl.son.texture; U.tU.value = gl.Uh[gl.uzakNo].texture; U.uG.value.copy(m.gunes.shadow.matrix); U.uU.value.copy(gl.U.shadow.matrix); U.uGun.value.set(ATMOS[4], ATMOS[5], ATMOS[6]).multiplyScalar(1.55); }
        S._dilim(this.hz1); S._ciz(this.mH, this.hz1); S._dilim(this.hz2); S._ciz(this.mS, this.hz2); S._ciz(this.mE, S.hedef); }
    }
    /* --- hacimli sis: havaya, saate, ıslaklığa göre (bkz. Zaman.hacimSisi) --- */
    const sm = m.hacimSis ?? 0; this.sisK = (this.sisK ?? 0) + ((sm > 0.02 && kis < 3 ? sm : 0) - (this.sisK ?? 0)) * Math.min(1, (dt || 0.016) * 0.8); if (m.hacimSisHemen) { this.sisK = sm; m.hacimSisHemen = false; } if (this.sisK > 0.012 && gl?.on && gl.Uh && gl.uzakPoz && gl.son && ayarlar.al('hacimliSis') !== false) {
      const X = this.mF.uniforms, k = this.sisK, fr = m.sis.color; X.tG.value = gl.son.texture; X.tU.value = gl.Uh[gl.uzakNo].texture; X.uG.value.copy(m.gunes.shadow.matrix); X.uU.value.copy(gl.U.shadow.matrix); X.uYon.value.set(ATMOS[0], ATMOS[1], ATMOS[2]); X.uGun.value.set(ATMOS[4], ATMOS[5], ATMOS[6]).multiplyScalar(1.55); X.uSisR.value.set(fr.r, fr.g, fr.b); X.uSs.value.set(0.0035 * k + 0.030 * k * k, 5 + 17 * k, m.sisTaban ?? 0, 1 - 0.45 * k); X.uAn.value = (this.an = (this.an ?? 0) + (dt || 0.016) * (0.6 + (m.ruzgar ?? 0.3) * 2)) % 1000; X.uBas.value = m.icMekan ? 11 : 1.6;
      S._dilim(this.f1); S._ciz(this.mF, this.f1); S._dilim(this.f2); S._ciz(this.mFb, this.f2); S._ciz(this.mFe, S.hedef);
    }
    /* --- hız --- */
    this.VP.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); const fvD = Math.abs(kam.fov - (this._fv ?? kam.fov)) > 0.02; this._fv = kam.fov; const ist = m.pencere || fvD || kam.fov < 22 ? 0 : Number(ayarlar.al('hareketBulanikligi') ?? 0.5), p = this.v.set(K[12], K[13], K[14]), sic = p.distanceToSquared(this.ep) > 25 || !this.var; let g = 0; if (ist > 0.01 && kis < 3 && !sic && dt > 0.001) { const V = this.mV.uniforms; V.uEski.value.copy(this.eski); V.uKat.value = ist * Math.min(1.2, 0.0167 / dt); S._dilim(this.hiz); S._ciz(this.mV, this.hiz); g = 1; } this.eski.copy(this.VP); this.ep.copy(p); this.var = true; S.hizAyarla(g ? this.hiz.texture : null); void o; void sg;
  }
  yikim() { for (const h of [this.dum, this.hz1, this.hz2, this.hiz, this.f1, this.f2]) h.dispose(); }
}
export const hacimVar = !MOBIL;

/* ============================================================
   ZeminDoku.js — ARAZİNİN GERÇEK DOKULARI

   Altı zemin (toprak, kuru ot, yeşil ot, kaya, çakıl, çamur) yükleme
   ekranında ekran kartının kendisine çizdirilir: her biri
   1024x1024, döşenebilir, yükseklik ve kabartmasıyla birlikte.
   İşlemcide üretmek saniyeler sürerdi, burada birkaç
   milisaniyedir ve indirilecek dosya yoktur.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';

export const ZEMIN = { TOPRAK: 0, KURU: 1, YESIL: 2, KAYA: 3, CAKIL: 4, CAMUR: 5 };
const KAT = 6;

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const ORTAK = /* glsl */`
precision highp float; varying vec2 vUv; uniform float uKat;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21) + .1); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p){ float n = h1(p); return vec2(n, h1(p + n + 7.3)); }
float gn(vec2 u, float f){ vec2 p = u * f, i = floor(p), k = fract(p); k = k * k * (3. - 2. * k);
  return mix(mix(h1(mod(i, f)), h1(mod(i + vec2(1., 0.), f)), k.x), mix(h1(mod(i + vec2(0., 1.), f)), h1(mod(i + vec2(1., 1.), f)), k.x), k.y); }
float fb(vec2 u, float f){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += gn(u, f) * a; f *= 2.; a *= .5; u += .137; } return s / .97; }
/* hücre: x en yakın, y ikinci, z kimlik */
vec3 vor(vec2 u, float f){ vec2 p = u * f, i = floor(p), k = fract(p); float a = 9., b = 9., c = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)), r = h2(mod(i + g, f)); float d = length(g + r * .86 + .07 - k); if (d < a){ b = a; a = d; c = h1(mod(i + g, f) + 3.7); } else if (d < b) b = d; }
  return vec3(a, b, c); }
/* taşlar: üstte yuvarlak, dipte gölge */
vec4 tas(vec4 z, vec2 u, float f, float sik, vec3 r0, vec3 r1, float boy){
  vec3 v = vor(u + (gn(u, f * .5) - .5) * .02, f); if (h1(vec2(v.z, f)) > sik) return z;
  float r = boy * (.55 + .45 * fract(v.z * 7.7)), d = 1. - v.x / r; if (d < -.35) return z;
  if (d < 0.) { z.rgb *= mix(1., .62, smoothstep(-.35, 0., d)); return z; }
  float y = sqrt(max(0., 1. - (1. - d) * (1. - d))); vec3 c = mix(r0, r1, fract(v.z * 3.3)) * (.62 + .42 * y) * (.82 + .36 * gn(u, 128.));
  return vec4(c, z.a + .10 + y * .34); }
/* otlar: üst üste atılmış kıvrık yapraklar */
vec4 ot(vec4 z, vec2 u, float f, float no, vec3 r0, vec3 r1, float en, float yat){
  vec2 p = u * f, i = floor(p), k = fract(p);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(float(x), float(y)), c = mod(i + g, f), r = h2(c + no * 3.1); float a = h1(c + no * 1.7 + 9.) * 6.2832, t = h1(c + no + 21.);
    vec2 yn = vec2(cos(a), sin(a)), d = k - (g + r); float s = dot(d, yn); if (s < 0. || s > yat) continue;
    float q = s / yat, kv = (t - .5) * .5 * q * q, e = abs(dot(d, vec2(-yn.y, yn.x)) - kv), w = en * (1. - q * .85);
    if (e < w){ float yk = .25 + t * .5 + (1. - q) * .12 - e / w * .10; if (yk > z.a - .06){ vec3 cc = mix(r0, r1, fract(t * 5.3)) * (.55 + yk * .75) * (1. - .30 * e / w); z = vec4(cc, max(z.a, yk)); } }
    else if (e < w * 2.4 && z.a < .3) z.rgb *= .955;
  } return z; }`;
const FASET = /* glsl */`
/* kırık kaya: her hücre kendi yönüne yatmış düz bir yüzdür; x yükseklik, y kenara uzaklık, z kimlik */
vec3 faset(vec2 u, float f){ vec2 p = u * f, i = floor(p), k = fract(p), en = vec2(0.); float a = 9., b = 9., c = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)), r = h2(mod(i + g, f)), d = g + r * .9 + .05 - k; float m = dot(d, d); if (m < a){ b = a; a = m; en = d; c = h1(mod(i + g, f) + 5.1); } else if (m < b) b = m; }
  float o = c * 6.2832; return vec3(.5 + dot(en, vec2(cos(o), sin(o))) * .62 + (fract(c * 9.7) - .5) * .5, sqrt(b) - sqrt(a), c); }`;
const RENK = ORTAK + FASET + /* glsl */`
void main(){ vec2 u = vUv; float a = fb(u, 5.), b = fb(u + .31, 24.), c = gn(u, 200.); vec4 z;
  int k = int(uKat + .5);
  if (k == 0){ /* kuru, ezilmiş toprak */
    z = vec4(mix(vec3(.205, .150, .098), vec3(.300, .232, .158), a * .75 + b * .25) * (.80 + c * .30), .20 + a * .20 + b * .16);
    vec3 v = vor(u + (b - .5) * .035, 9.); float cat = smoothstep(.055, .0, v.y - v.x) * smoothstep(.50, .66, fb(u + .7, 3.)); z.rgb *= 1. - cat * .24; z.a -= cat * .12;
    z = tas(z, u, 46., .20, vec3(.26, .235, .20), vec3(.42, .385, .33), .40); z = tas(z, u + .37, 21., .10, vec3(.24, .215, .185), vec3(.37, .34, .29), .30);
    z = ot(z, u, 26., 1., vec3(.36, .285, .15), vec3(.27, .21, .12), .016, .85); }
  else if (k == 1){ /* bozkır otu */
    z = vec4(mix(vec3(.150, .110, .064), vec3(.225, .172, .100), a) * (.75 + c * .3), .08 + b * .10);
    for (int n = 0; n < 7; n++){ float f = float(n); z = ot(z, u + f * .117, 24. + f * 5., f + 2., vec3(.46, .365, .175), vec3(.285, .235, .110), .034, .95); } z.rgb *= .80 + a * .42; }
  else if (k == 2){ /* yeşil ot */
    z = vec4(mix(vec3(.060, .062, .028), vec3(.105, .098, .045), a) * (.7 + c * .4), .06 + b * .10);
    for (int n = 0; n < 8; n++){ float f = float(n); z = ot(z, u + f * .131, 26. + f * 5., f + 11., n == 3 ? vec3(.30, .27, .11) : vec3(.135, .190, .060), n == 5 ? vec3(.33, .28, .13) : vec3(.075, .125, .036), .040, .90); } z.rgb *= .78 + a * .46; }
  else if (k == 3){ /* kırılmış, tabakalı kaya */
    vec2 w = u + vec2(fb(u + .2, 4.) - .5, fb(u + .6, 4.) - .5) * .19 + vec2(b - .5, fb(u + .4, 20.) - .5) * .03; vec3 f1 = faset(w, 4.), f2 = faset(w + .37, 11.), f3 = faset(w + .71, 29.);
    float kt = fb(vec2(u.x + a * .10, u.y) * vec2(1., 4.), 4.), sirt = 1. - abs(fb(w + .5, 6.) * 2. - 1.);
    float s2 = 1. - abs(fb(w + .15, 13.) * 2. - 1.), yk = clamp(-.10 + f1.x * .26 + f2.x * .20 + f3.x * .12 + kt * .28 + (sirt - .3) * .34 + (s2 - .4) * .20 + (b - .5) * .12, 0., 1.);
    float yar = smoothstep(.045, .0, f1.y) * .55 * smoothstep(.52, .70, fb(u + .8, 5.)) + smoothstep(.04, .0, f2.y) * .30 * smoothstep(.45, .6, b); yk = max(0., yk - yar * .22);
    vec3 c0 = mix(vec3(.082, .076, .068), vec3(.232, .216, .190), clamp(yk * 1.25 + (f1.z - .5) * .22, 0., 1.)); c0 = mix(c0, vec3(.205, .162, .116), smoothstep(.50, .74, fb(u + .13, 3.)) * .60);
    z = vec4(c0 * (.82 + c * .26) * (1. - yar * .55), yk); float ls = smoothstep(.58, .74, fb(u + .9, 9.)) * smoothstep(.35, .6, yk); z.rgb = mix(z.rgb, vec3(.200, .205, .105) * (.8 + c * .4), ls * .42); }
  else if (k == 5){ /* ezilmiş, yoğrulmuş çamur */
    vec2 w = u + vec2(b - .5, fb(u + .7, 20.) - .5) * .05; vec3 v = vor(w, 13.), v2 = vor(w + .21, 34.); float t1 = 1. - smoothstep(.0, .62, v.x), t2 = 1. - smoothstep(.0, .6, v2.x), sr = fb(vec2(u.x * 1., u.y) + a * .06, 40.);
    float yk = .14 + a * .26 + t1 * t1 * .30 * step(.35, fract(v.z * 5.)) + t2 * t2 * .16 + sr * .14 + c * .03;
    z = vec4(mix(vec3(.082, .056, .034), vec3(.182, .130, .083), clamp(yk * 1.15 + (a - .5) * .5, 0., 1.)) * (.86 + c * .2), yk);
    z = tas(z, u, 38., .13, vec3(.150, .125, .098), vec3(.265, .230, .185), .34); z = tas(z, u + .45, 17., .07, vec3(.140, .118, .094), vec3(.245, .212, .172), .27); z = ot(z, u, 21., 31., vec3(.23, .185, .10), vec3(.16, .125, .07), .012, .8); }
  else { /* çakıl */
    z = vec4(mix(vec3(.185, .150, .108), vec3(.265, .222, .165), a) * (.75 + c * .35), .12 + b * .08);
    z = tas(z, u, 58., .85, vec3(.235, .20, .150), vec3(.40, .35, .275), .52); z = tas(z, u + .41, 30., .55, vec3(.215, .182, .138), vec3(.385, .335, .262), .46); z = tas(z, u + .73, 15., .20, vec3(.205, .176, .136), vec3(.345, .305, .245), .38); }
  gl_FragColor = vec4(sqrt(clamp(z.rgb, 0., 1.)), clamp(z.a, 0., 1.)); }`;
/* xy eğim, z boşluk kararması, w yükseklik */
const KABAR = /* glsl */`
precision highp float; precision highp sampler2DArray; varying vec2 vUv; uniform float uKat, uP; uniform sampler2DArray tR;
float y(vec2 o){ return textureLod(tR, vec3(vUv + o * uP, uKat), 0.).a; }
void main(){ float m = y(vec2(0.)); vec2 g = vec2(y(vec2(-1., 0.)) - y(vec2(1., 0.)), y(vec2(0., -1.)) - y(vec2(0., 1.))) * 2.6 + vec2(y(vec2(-3., 0.)) - y(vec2(3., 0.)), y(vec2(0., -3.)) - y(vec2(0., 3.))) * 1.1;
  float o = (y(vec2(5., 0.)) + y(vec2(-5., 0.)) + y(vec2(0., 5.)) + y(vec2(0., -5.)) + y(vec2(9., 9.)) + y(vec2(-9., -9.)) + y(vec2(-9., 9.)) + y(vec2(9., -9.))) / 8.;
  vec3 n = normalize(vec3(g, .55)); gl_FragColor = vec4(n.xy * .5 + .5, clamp(1. - (o - m) * 1.7, .35, 1.), m); }`;

let hazir = null;
/** @returns {{renk: THREE.Texture, kabar: THREE.Texture}} */
export function zeminDokulari(R) {
  if (hazir) return hazir;
  const n = { dusuk: 512, orta: 512, yuksek: 1024 }[ayarlar.al('dokuKalitesi')] ?? 1024;
  const yap = () => {
    const t = new THREE.WebGLArrayRenderTarget(n, n, KAT, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; t.texture.anisotropy = Math.min(8, Number(ayarlar.al('anizotropik')) || 4); return t;
  };
  const A = yap(), B = yap(), s = new THREE.Scene(), k = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new THREE.PlaneGeometry(2, 2);
  const m1 = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: RENK, uniforms: { uKat: { value: 0 } }, depthTest: false, depthWrite: false });
  const m2 = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: KABAR, uniforms: { uKat: { value: 0 }, uP: { value: 1 / n }, tR: { value: A.texture } }, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(g, m1); q.frustumCulled = false; s.add(q);
  const eski = R.getRenderTarget();
  for (const [h, m] of [[A, m1], [B, m2]]) {
    q.material = m;
    /* mip zinciri yalnız son katmandan sonra gerekir */
    for (let i = 0; i < KAT; i++) { h.texture.generateMipmaps = i === KAT - 1; m.uniforms.uKat.value = i; R.setRenderTarget(h, i); R.render(s, k); }
    R.setRenderTarget(null);
  }
  R.setRenderTarget(eski); g.dispose(); m1.dispose(); m2.dispose();
  return hazir = { renk: A.texture, kabar: B.texture };
}

/** Renk karosunu 2B tuval olarak verir (harita altlığı için). */
export function zeminDokuBirak() { hazir = null; }

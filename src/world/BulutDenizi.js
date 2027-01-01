/* ============================================================
   BulutDenizi.js — UÇAKTAN GÖRÜNEN GERÇEK BULUTLAR

   Yerden bakınca bulut gök haritasındadır (GokHarita.js). Uçak
   yükseldikçe o bulutlar silinir, yerine 430 ile 760 metre arasında
   duran hacimli katman gelir: altından bakılır, içinden geçilir,
   üstüne çıkılınca ufka kadar uzanan bir bulut denizi olur.

   Ucuz kalması için:
     - yalnız uçarken çizilir, yerde hiç çalışmaz
     - ekranın dörtte biri genişlikte hesaplanır; dört karede bir tur
       atan örnekler iki kat ince ızgarayı doldurur, önceki kareler
       yeni bakışa taşınır (ışın az, görüntü keskin ve pürüzsüz)
     - boş havada adım büyür, ışık yalnız bulutun içinde aranır
     - uçağın kenarı tam çözünürlükte kalır: katman, kendi uzaklığını
       derinlik olarak yazar, önündeki uçağı ekran kartı keser; alev,
       füze izi ve patlama bulutun üstüne, arkasındaki su altına düşer
   ============================================================ */
import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { MOBIL } from '../core/Donanim.js';
import { GOK_IZ, ORTAM } from '../core/Ortam.js';
import { kistir } from '../core/Utils.js';

/** Katmanın altı ve üstü (metre). */
export const KATMAN = { alt: 430, ust: 760 };
const F = (x) => ({ value: x }), yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const VS = 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/* 128 küp gürültü, ekran kartında dilim dilim pişer: R gövde (perlin-worley), G pamuk, B ince pamuk */
const PISIR = /* glsl */`
precision highp float; in vec2 vUv; layout(location = 0) out vec4 c; uniform float uZ;
vec3 h3(vec3 p, float n){ uvec3 q = uvec3(ivec3(mod(p, n))) * uvec3(1597334673u, 3812015801u, 2798796415u); uint a = (q.x ^ q.y ^ q.z); uvec3 r = a * uvec3(1597334673u, 3812015801u, 2798796415u); return vec3(r) / 4294967295.; }
float wor(vec3 p, float n){ p *= n; vec3 i = floor(p), f = p - i; float m = 1.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++){ vec3 o = vec3(float(x), float(y), float(z)), d = o + h3(i + o, n) - f; m = min(m, dot(d, d)); } return 1. - sqrt(m); }
float gr(vec3 i, vec3 f, vec3 o, float n){ return dot(h3(i + o, n) * 2. - 1., f - o); }
float per(vec3 p, float n){ p *= n; vec3 i = floor(p), f = p - i, s = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(mix(gr(i, f, vec3(0., 0., 0.), n), gr(i, f, vec3(1., 0., 0.), n), s.x), mix(gr(i, f, vec3(0., 1., 0.), n), gr(i, f, vec3(1., 1., 0.), n), s.x), s.y), mix(mix(gr(i, f, vec3(0., 0., 1.), n), gr(i, f, vec3(1., 0., 1.), n), s.x), mix(gr(i, f, vec3(0., 1., 1.), n), gr(i, f, vec3(1.), n), s.x), s.y), s.z); }
void main(){ vec3 p = vec3(vUv, uZ); float a = per(p, 4.) * .55 + per(p, 8.) * .28 + per(p, 16.) * .14; a = clamp(a * .9 + .5, 0., 1.); float w4 = wor(p, 4.), w8 = wor(p, 8.), w16 = wor(p, 16.), w32 = wor(p, 32.); float g = w4 * .625 + w8 * .25 + w16 * .125; c = vec4(clamp(g + (a - .5) * .9 , 0., 1.), w8 * .625 + w16 * .25 + w32 * .125, w16 * .62 + w32 * .38, 1.); }`;

const YURU = /* glsl */`
precision highp float; precision highp sampler3D;
in vec2 vUv; layout(location = 0) out vec4 cRenk; layout(location = 1) out vec4 cUzak;
uniform sampler3D uHacim; uniform sampler2D uGur, tGokA, tGokB;
uniform mat4 uTers; uniform vec4 uKay; uniform vec3 uKam, uGunesRenk, uGunesYon, uSisRenk, uTepeRenk, uUfukRenk, uAyYon;
uniform float uGunesGuc, uAyGuc, uOrtu, uKoyu, uAn, uKare, uGuc, uGecis, uUzak, uAlcak, uYuksek, uSik;
${GOK_IZ}
const float A0 = ${KATMAN.alt.toFixed(1)}, A1 = ${KATMAN.ust.toFixed(1)}, R0 = 620000.;
float yuk(vec3 p){ vec2 d = p.xz - uKam.xz; return p.y + dot(d, d) / (2. * R0); }
/* iri dağılım: bulut kümeleri ve aralarındaki açıklıklar */
float kume(vec2 q){ return textureLod(uGur, q * .0000165 * 1.7 + .13, 0.).r * .30 + textureLod(uGur, q * .0000610 + .41, 0.).r * .42 + textureLod(uGur, q.yx * .000173 + .07, 0.).r * .28; }
float yog(vec3 p, float ayr){
  float k = (yuk(p) - A0) / (A1 - A0); if (k <= 0. || k >= 1.) return 0.; vec3 q = p + vec3(uAn * 7., 0., uAn * 3.4);
  float iri = smoothstep(.30, .70, kume(q.xz)); float or = uOrtu + iri * .46 - .23;
  /* küme yoğunsa tepesi yükselir; taban düzdür */
  float tepe = mix(.30, .98, clamp(iri * 1.25 - .06 + uKoyu * .2, 0., 1.)), bic = smoothstep(0., .10, k) * (1. - smoothstep(tepe * .38, tepe, k));
  float n = textureLod(uHacim, q * vec3(1., 1.25, 1.) / 1460., 0.).r * .74 + textureLod(uHacim, q.zyx / 560. + .37, 0.).g * .26;
  float d = (n - .5) * 1.75 + .5 + or - 1.; d = d * bic - (1. - bic) * .16; if (d <= 0.) return d;
  /* kenar oyulur: önce yumru, sonra karnabahar; tabana yakın lif lif */
  if (ayr > .01){ vec3 o = q - vec3(0., uAn * 1.5, 0.); float e = textureLod(uHacim, o / 352., 0.).g, f = textureLod(uHacim, o.yzx / 171. + e * .03, 0.).b; e = clamp(e * .66 + f * .42, 0., 1.); e = mix(1. - e, e, smoothstep(.02, .20, k)); d -= (1. - e) * mix(.62, .16, min(1., d * 1.8)) * ayr; }
  return d;
}
float golge(vec3 p, vec3 s){ float o = 0., a = 16.; vec3 q = p; for (int i = 0; i < ISIK; i++){ q += s * a; o += max(yog(q, i < 1 ? 1. : 0.), 0.) * a; a *= 1.95; } return o; }
vec3 gok(vec3 y){ vec2 i = gokIz(y); return mix(textureLod(tGokA, i, 0.).rgb, textureLod(tGokB, i, 0.).rgb, uGecis); }
void main(){
  /* her karede iki katı ince ızgaranın dörtte biri */ vec2 uv = (floor(gl_FragCoord.xy) * 2. + uKay.xy + .5) * uKay.zw; vec4 u4 = uTers * vec4(uv * 2. - 1., 1., 1.); vec3 y = normalize(u4.xyz / u4.w - uKam);
  cRenk = vec4(0.); cUzak = vec4(uUzak, 0., 0., 1.);
  /* katmana giriş ve çıkış */
  float h = uKam.y, a = -y.y / 1., t0 = 0., t1 = uUzak, kes = 1. / (2. * R0) * dot(y.xz, y.xz);
  #define KES(H) { float c = h - H, b = y.y, ds = b * b - 4. * kes * c; if (ds < 0.) { r0 = r1 = -1.; } else { ds = sqrt(ds); float pay = -.5 * (b + (b < 0. ? -ds : ds)); r0 = c / pay; r1 = pay / max(kes, 1e-9); if (r0 > r1) { float g_ = r0; r0 = r1; r1 = g_; } } }
  float r0, r1; if (h > A1) { KES(A1) if (r1 <= 0.) return; t0 = max(r0, 0.); t1 = min(t1, r1); KES(A0) if (r0 > 0.) t1 = min(t1, r0); }
  else if (h < A0) { KES(A0) float g0 = r1; if (g0 <= 0.) return; t0 = r0 > 0. ? r0 : g0; KES(A1) t1 = min(t1, r1 > t0 ? r1 : t1); }
  else { KES(A1) if (r0 > 0.) t1 = min(t1, r0); else if (r1 > 0.) t1 = min(t1, r1); KES(A0) if (r0 > 0.) t1 = min(t1, r0); }
  if (t1 <= t0) return;
  vec3 gy = normalize(uGunesYon), isY = gy.y > -.04 ? normalize(vec3(gy.x, max(gy.y, .085), gy.z)) : normalize(uAyYon); float isG = gy.y > -.04 ? uGunesGuc : uAyGuc * .22; float mu = dot(y, isY);
  /* ışık: öne saçılan parlak kenar + geri saçılan yumuşak gövde */
  float on = .30 / pow(1.64 - 1.6 * clamp(mu, -1., 1.), 1.5), faz = mix(.62, on, .46) + .34 * pow(max(mu, 0.), 14.); faz = min(faz, 1.35);
  vec3 gun = uGunesRenk * isG * mix(3.1, .7, uKoyu) * (1. + uAlcak * 1.1), ust = gok(vec3(0., 1., 0.)) * .9 + uTepeRenk * .55, yan = gok(normalize(vec3(-gy.x, .16, -gy.z))) * .62 + uSisRenk * .16, alt = uSisRenk * .15 + uUfukRenk * .05;
  /* alçak güneşte aydınlık yüz gül pembesi, gölge mor */ { float l = dot(gun, vec3(.3, .55, .15)); gun = mix(gun, vec3(1.42, .80, .76) * l, uAlcak * .62); l = dot(ust, vec3(.3, .55, .15)); ust = mix(ust, vec3(1.08, .86, 1.44) * l * 1.25, uAlcak * .7); yan = mix(yan, vec3(1.30, .84, 1.10) * dot(yan, vec3(.3, .55, .15)), uAlcak * .6); }
  float js = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588 * mod(uKare, 64.), vec2(.06711056, .00583715))));
  float t = t0, gec = 1., orU = 0., orW = 0., ad; vec3 top = vec3(0.); int bos = 0; t += js * (10. + t0 * .016);
  for (int i = 0; i < ADIM; i++){
    if (t > t1 || gec < .012) break; ad = (9. + t * .0135) * SIK * uSik; vec3 p = uKam + y * t; float ayr = 1. - smoothstep(1800., 5200., t), d = yog(p, ayr);
    if (d > .004){
      float k = clamp((yuk(p) - A0) / (A1 - A0), 0., 1.), o = golge(p, isY) * .052, toz = 1. - exp(-d * 9.);
      float is = exp(-o) * .78 + exp(-o * .26) * .27 + exp(-o * .06) * .085; vec3 L = gun * is * faz * mix(.50, 1., toz) + mix(alt, mix(yan, ust, k * .6 + .2), smoothstep(.0, .55, k)) * (.42 + .58 * k) * mix(1., .72, toz);
      float s = min(d * 1.9, 1.) * .046 * ad * smoothstep(2., 30., t), g = exp(-s), w = gec * (1. - g); /* uzakta hava araya girer */ float pu = 1. - exp(-t * .000052); vec3 hv = gok(normalize(vec3(y.x, max(y.y, .012), y.z))); top += w * mix(L, hv, pu * pu * (3. - 2. * pu)); orU += t * w; orW += w; gec *= g; bos = 0;
    } else { bos++; ad *= d < -.10 ? 2.6 : bos > 2 ? 1.7 : 1.15; }
    t += ad;
  }
  /* ufuk çizgisi göğe karışır */ float a_ = 1. - gec, um = orW > 1e-4 ? orU / orW : t1; float sil = 1. - smoothstep(uUzak * .62, uUzak * .98, um); if (gec < .012) { top /= max(a_, .01); a_ = 1.; }
  /* katmanın altına bakan ışın: aşağısı gölgededir */ if (y.y < 0. && h > A0) { float go = (1. - a_) * uYuksek * mix(.34, .80, uAlcak) * smoothstep(0., .05, -y.y); vec3 kr = mix(uSisRenk * .22 + uTepeRenk * .42, uSisRenk * .07 + uTepeRenk * .62, uAlcak); top += kr * go; a_ += go; if (orW < 1e-4) um = t1 * .999; }
  vec4 c = vec4(top, a_) * uGuc * mix(.0, 1., sil);
  cRenk = c; cUzak = vec4(um, 0., 0., 1.);
}`;

/* çözme: iki kat ince ızgara. Bu karede hesaplanan nokta yeni gelir, ötekiler geçmişten taşınır. */
const COZ = /* glsl */`
precision highp float; in vec2 vUv; layout(location = 0) out vec4 cRenk; layout(location = 1) out vec4 cUzak; uniform sampler2D tR, tU, tEskiR, tEskiU; uniform mat4 uTers, uEskiVP; uniform vec3 uKam; uniform vec4 uKay; uniform vec2 uKucuk; uniform float uTaze;
void main(){
  ivec2 b = ivec2(gl_FragCoord.xy), q = b / 2, en = ivec2(uKucuk) - 1; bool yeni = b.x - q.x * 2 == int(uKay.x) && b.y - q.y * 2 == int(uKay.y);
  /* yeni örneklerin bu noktaya en yakın karışımı */ vec2 s = (vec2(b) - uKay.xy) * .5, i = floor(s), f = s - i; ivec2 a = ivec2(i); vec4 c0 = vec4(0.), mn = vec4(1e5), mx = vec4(0.); float u0 = 0., w0 = 0.;
  for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++){ ivec2 p = clamp(a + ivec2(x, y), ivec2(0), en); vec4 c = texelFetch(tR, p, 0); float w = max(0., 1. - abs(float(x) - f.x)) * max(0., 1. - abs(float(y) - f.y)); mn = min(mn, c); mx = max(mx, c); c0 += c * w; u0 += texelFetch(tU, p, 0).r * w * (c.a + .002); w0 += w * (c.a + .002); }
  u0 /= max(w0, 1e-5); vec4 u4 = uTers * vec4(vUv * 2. - 1., 1., 1.); vec3 y = normalize(u4.xyz / u4.w - uKam); vec4 c = c0;
  vec4 e4 = uEskiVP * vec4(uKam + y * u0, 1.); vec2 e = e4.xy / e4.w * .5 + .5;
  if (uTaze < .5 && e4.w > 0. && all(greaterThan(e, vec2(.001))) && all(lessThan(e, vec2(.999)))){ vec4 g = textureLod(tEskiR, e, 0.); vec4 pay = (mx - mn) * .25 + .01; g = clamp(g, mn - pay, mx + pay); /* hızlı geçen yakın bulutta geçmişe daha az güvenilir */ float fk = (abs(c0.g - g.g) + abs(c0.a - g.a)) / (c0.g + g.g + .04), hz = max(clamp(length(e - vUv) * 45. - .1, 0., 1.), smoothstep(.03, .14, fk)); c = mix(g, c0, mix(yeni ? .30 : .05, .32, hz)); u0 = mix(textureLod(tEskiU, e, 0.).r, u0, .25); }
  cRenk = c; cUzak = vec4(u0, 0., 0., 1.);
}`;

const BAS = /* glsl */`
precision highp float; in vec2 vUv; layout(location = 0) out vec4 cRenk; uniform sampler2D tR, tU; uniform vec2 uP; uniform vec4 uYf; uniform mat4 uTers; uniform vec3 uKam, uBak;
void main(){
  /* 9 örnekli yumuşak büyütme */ vec2 q = vUv / uP - .5, i = floor(q), f = q - i; vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2; vec2 p0 = (i - .5) * uP, p12 = (i + .5 + w2 / w12) * uP, p3 = (i + 2.5) * uP;
  vec4 c = textureLod(tR, vec2(p12.x, p0.y), 0.) * w12.x * w0.y + textureLod(tR, vec2(p0.x, p12.y), 0.) * w0.x * w12.y + textureLod(tR, p12, 0.) * w12.x * w12.y + textureLod(tR, vec2(p3.x, p12.y), 0.) * w3.x * w12.y + textureLod(tR, vec2(p12.x, p3.y), 0.) * w12.x * w3.y; c /= w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y; c = max(c, vec4(0.)); c.a = min(c.a, 1.); if (c.a < ESIK) discard;
  vec4 u4 = uTers * vec4(vUv * 2. - 1., 1., 1.); vec3 y = normalize(u4.xyz / u4.w - uKam); float z = clamp(textureLod(tU, vUv, 0.).r * dot(y, uBak), uYf.z * 1.01, uYf.w * .9995);
  gl_FragDepth = uYf.w / (uYf.w - uYf.z) * (1. - uYf.z / z); cRenk = c;
}`;

export class BulutDenizi {
  constructor(motor, gok) { this.m = motor; this.gok = gok; this.k = 0; this.kare = 0; this.taze = true; this.acik = false; motor.bulutDenizi = this; }
  _kur() {
    const u = this.gok.u, tost = ayarlar.tost, sade = ayarlar.sade; this.bol = MOBIL || tost ? 6 : sade ? 5 : 4; const ADIM = MOBIL || tost ? 30 : sade ? 42 : 60, SIK = MOBIL || tost ? '2.1' : sade ? '1.5' : '1.0', ISIK = MOBIL || tost ? 3 : 5;
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.h = [rt(), rt()]; this.n = rt();
    const M = (fs, uni, ek = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms: uni, depthTest: false, depthWrite: false, toneMapped: false, ...ek }), yf = this.yf = { value: new THREE.Vector4() }, ters = this.ters = { value: new THREE.Matrix4() }, kam = this.kamU = { value: new THREE.Vector3() }, kay = this.kay = { value: new THREE.Vector4() };
    const N = MOBIL || tost ? 64 : 128; this.hac = new THREE.WebGL3DRenderTarget(N, N, N, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); for (const q of ['wrapS', 'wrapT', 'wrapR']) this.hac.texture[q] = THREE.RepeatWrapping; this.pz = 0; this.p = M(PISIR, { uZ: F(0) });
    this.y = M(YURU, { uHacim: F(this.hac.texture), uGur: ORTAM.uGur, tGokA: u.tGokA, tGokB: u.tGokB, uGecis: u.uGecis, uTers: ters, uKay: kay, uKam: kam, uGunesRenk: u.uGunesRenk, uGunesYon: u.uGunesYon, uSisRenk: u.uSisRenk, uTepeRenk: u.uTepeRenk, uUfukRenk: u.uUfukRenk, uAyYon: u.uAyYon, uGunesGuc: u.uGunesGuc, uAyGuc: u.uAyGuc, uYuksek: u.uYuksek, uAlcak: F(0), uSik: F(1), uOrtu: F(0.5), uKoyu: F(0), uAn: F(0), uKare: F(0), uGuc: F(1), uUzak: F(tost ? 9000 : 17000) }, { defines: { ADIM, SIK, ISIK } });
    this.c = M(COZ, { tR: F(null), tU: F(null), tEskiR: F(null), tEskiU: F(null), uTers: ters, uEskiVP: { value: new THREE.Matrix4() }, uKam: kam, uKay: kay, uKucuk: { value: new THREE.Vector2() }, uTaze: F(1) });
    const bu = { tR: F(null), tU: F(null), uP: { value: new THREE.Vector2() }, uYf: yf, uTers: ters, uKam: kam, uBak: { value: new THREE.Vector3() } }, sonra = { depthTest: true, depthFunc: THREE.LessEqualDepth, transparent: true }; this.b = M(BAS, bu, { ...sonra, defines: { ESIK: '.003' }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); this.bd = M(BAS, bu, { ...sonra, defines: { ESIK: '.60' }, depthWrite: true, colorWrite: false });
    /* dünyanın içinde, saydam nesnelerden önce çizilir; yalnız ana kamera çizerken görünür */ this.perde = [this.b, this.bd].map((m, i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = -1e6 + i; q.raycast = () => {}; q.visible = false; q.matrixAutoUpdate = false; q.name = 'bulut-perde'; q.userData.birlestirme = false; this.m.sahne.add(q); return q; });
    this.sahne = new THREE.Scene(); this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.y); this.q.frustumCulled = false; this.sahne.add(this.q);
  }
  /** Gürültü küpü: kalkıştan sonra birkaç dilim birkaç dilim. */
  _pisir(n = 6) { const R = this.m.render, N = this.hac.depth; this.q.material = this.p; for (; n-- > 0 && this.pz < N; this.pz++) { this.p.uniforms.uZ.value = (this.pz + 0.5) / N; R.setRenderTarget(this.hac, this.pz); R.render(this.sahne, this.kam); } }
  /** Kare başına. ucus: oyuncu havadaki bir aracın içinde mi */
  guncelle(dt, kam, ucus) {
    const hedef = ucus && ayarlar.al('bulutDenizi') !== false ? yum(110, 330, kam.y) : 0; this.k += kistir(hedef - this.k, -dt * 0.8, dt * 0.8); if (this.k < 0.004 && !hedef) { this.k = 0; this.taze = true; } this.an = (this.an ?? 0) + dt; this.acik = this.k > 0.004;
    this.hazirla = ucus; this._ust = ucus ? yum(KATMAN.alt + 60, KATMAN.ust + 20, kam.y) : 0; this.gok.u.uYuksek.value = this.k * yum(250, 800, kam.y);
  }
  /** 0 katmanın altında, 1 üstünde. */
  get ustunde() { return this.k > 0 ? this._ust ?? 0 : 0; }
  /** Gök haritasındaki bulut bu oranda kalır. */
  get gokPayi() { return 1 - 0.97 * this.k; }
  boyut(g, y) { const w = Math.ceil(g / this.bol), h = Math.ceil(y / this.bol); if (this.n.width !== w || this.n.height !== h) { this.n.setSize(w, h); for (const r of this.h) r.setSize(w * 2, h * 2); this.taze = true; } }
  /** Dünyadan önce: katman kendi hedefinde hesaplanır. Dönen true ise perdeler dünya ile birlikte çizilir. */
  ciz(kamera, hedefRT) {
    if (!this.acik && !this.hazirla) return false; if (!this.h) this._kur(); const R = this.m.render, ac = R.autoClear; R.autoClear = false; if (this.pz < this.hac.depth) { this._pisir(this.hemen ? 999 : 6); if (this.pz < this.hac.depth || !this.acik) { R.setRenderTarget(hedefRT); R.autoClear = ac; return false; } } if (!this.acik) { R.setRenderTarget(hedefRT); R.autoClear = ac; return false; }
    this.boyut(hedefRT.width, hedefRT.height); const e = kamera.matrixWorld.elements, y = this.y.uniforms, c = this.c.uniforms, b = this.b.uniforms, p = this.kamU.value.set(e[12], e[13], e[14]); if (this._p0 && p.distanceToSquared(this._p0) > 3600) this.taze = true; (this._p0 ??= new THREE.Vector3()).copy(p);
    this.yf.value.set(0, 0, kamera.near, kamera.far); this.ters.value.copy(kamera.matrixWorld).multiply(kamera.projectionMatrixInverse); const [A, B] = this.h, n = this.n, hv = this.gok.ham ?? { b: 0.5, k: 0 }, s = [[0, 0], [1, 1], [1, 0], [0, 1]][this.kare % 4], gy = y.uGunesYon.value; this.kay.value.set(s[0], s[1], 1 / A.width, 1 / A.height);
    y.uOrtu.value = 0.65 + 0.11 * hv.b + 0.08 * hv.k; y.uKoyu.value = hv.k * (1 - 0.8 * (this._ust ?? 0)); y.uAlcak.value = 1 - yum(0.10, 0.42, gy.y); y.uSik.value = 1 + 0.22 * (this.m.sonIslem.kis ?? 0); y.uAn.value = this.an; y.uKare.value = this.kare++; y.uGuc.value = this.k;
    this.q.material = this.y; R.setRenderTarget(n); R.render(this.sahne, this.kam);
    c.tR.value = n.textures[0]; c.tU.value = n.textures[1]; c.tEskiR.value = B.textures[0]; c.tEskiU.value = B.textures[1]; c.uKucuk.value.set(n.width, n.height); c.uTaze.value = this.taze ? 1 : 0; this.taze = false; this.q.material = this.c; R.setRenderTarget(A); R.render(this.sahne, this.kam); c.uEskiVP.value.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse);
    b.tR.value = A.textures[0]; b.tU.value = A.textures[1]; b.uP.value.set(1 / A.width, 1 / A.height); b.uBak.value.set(-e[8], -e[9], -e[10]).normalize(); R.setRenderTarget(hedefRT); R.autoClear = ac; this.h.reverse(); return true;
  }
  goster(v) { for (const q of this.perde ?? []) q.visible = v; }
  yikim() { for (const r of [...(this.h ?? []), this.n, this.hac]) r?.dispose(); for (const m of [this.y, this.b, this.bd, this.c, this.p]) m?.dispose(); }
}

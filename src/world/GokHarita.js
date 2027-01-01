/* ============================================================
   GokHarita.js — HDR GÖKYÜZÜ HARİTASI

   Gökyüzü artık her pikselde, her karede hesaplanmaz. Hacimli
   bulutlarıyla birlikte 16 bitlik bir yarım küre haritasına
   pişirilir: kare başına ince bir dilim. Bir tur bitince eskisiyle
   yenisi yavaşça birbirine geçer; bulutlar akar, güneş kayar,
   hiçbir kare ağırlaşmaz.

     harita rgb  göğün ışınımı (güneş diski hariç)
     harita a    bulutun geçirgenliği: güneş, ay, yıldız bununla çarpılır

   Aynı harita küçültülüp bulanıklaştırılarak suyun, ıslak asfaltın,
   araç boyasının ve metalin yansıması olur (HDRI ışıklandırma).
   ============================================================ */
import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { MOBIL } from '../core/Donanim.js';
import { ORTAM } from '../core/Ortam.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** Döşenebilir 3B gürültü: R perlin-worley karışımı (bulutun gövdesi), G ince worley (kenarın pamuğu). */
export function hacimGurultusu(n = 48) {
  const v = new Uint8Array(n * n * n * 2); let t = 77123; const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
  const nokta = (k) => { const P = new Float32Array(k * k * k * 3); for (let i = 0; i < P.length; i++) P[i] = r(); return P; };
  const W = [[4, nokta(4)], [8, nokta(8)], [16, nokta(16)]], K = 8, D = new Float32Array(K * K * K); for (let i = 0; i < D.length; i++) D[i] = r();
  const worley = ([k, P], x, y, z) => { const a = x * k, b = y * k, c = z * k, i = a | 0, j = b | 0, l = c | 0; let m = 9; for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) for (let e = -1; e < 2; e++) { const o = (((i + q + k) % k) * k * k + ((j + w + k) % k) * k + ((l + e + k) % k)) * 3, dx = i + q + P[o] - a, dy = j + w + P[o + 1] - b, dz = l + e + P[o + 2] - c, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return 1 - Math.min(1, Math.sqrt(m)); };
  const s = (f) => f * f * (3 - 2 * f), deger = (x, y, z) => { const a = x * K, b = y * K, c = z * K, i = a | 0, j = b | 0, l = c | 0, f = s(a - i), g = s(b - j), h = s(c - l), o = (q, w, e) => D[((i + q) % K) * K * K + ((j + w) % K) * K + ((l + e) % K)]; const L = (p, q, k) => p + (q - p) * k; return L(L(L(o(0, 0, 0), o(1, 0, 0), f), L(o(0, 1, 0), o(1, 1, 0), f), g), L(L(o(0, 0, 1), o(1, 0, 1), f), L(o(0, 1, 1), o(1, 1, 1), f), g), h); };
  for (let k = 0, i = 0; k < n; k++) for (let j = 0; j < n; j++) for (let q = 0; q < n; q++, i += 2) { const x = q / n, y = j / n, z = k / n, a = worley(W[0], x, y, z), b = worley(W[1], x, y, z), c = worley(W[2], x, y, z), p = deger(x, y, z); v[i] = 255 * Math.min(1, Math.max(0, p * 0.42 + a * 0.44 + b * 0.24 - 0.06)); v[i + 1] = 255 * Math.min(1, b * 0.58 + c * 0.46); }
  const d = new THREE.Data3DTexture(v, n, n, n); d.format = THREE.RGFormat; d.type = THREE.UnsignedByteType; d.minFilter = d.magFilter = THREE.LinearFilter; d.wrapS = d.wrapT = d.wrapR = THREE.RepeatWrapping; d.unpackAlignment = 1; d.needsUpdate = true; return d;
}
let ortakHacim = null;
export const hacimDokusu = () => (ortakHacim ??= hacimGurultusu(MOBIL ? 32 : 48));

const PISIR = /* glsl */`
precision highp float; precision highp sampler3D;
varying vec2 vUv; uniform sampler3D uHacim; uniform sampler2D uGur;
uniform vec3 uUfukRenk, uTepeRenk, uGunesRenk, uGunesYon, uSisRenk, uAyYon; uniform float uGunesGuc, uAyGuc, uBulut, uBulutKoyu, uAn, uYuksek;
float gn(vec2 p){ return textureLod(uGur, p / 64., 0.).r; }
const float R0 = 60000., A0 = 1050., A1 = 2500.;
/* yer yuvarlaktır: ufka doğru bulut katmanı alçalır */
float kabuk(vec3 y, float h){ float b = R0 * y.y; return -b + sqrt(max(b * b + 2. * R0 * h + h * h, 0.)); }
float ortuG;
float yog(vec3 p, bool ince){
  float k = clamp((length(p + vec3(0., R0, 0.)) - R0 - A0) / (A1 - A0), 0., 1.); vec3 q = p + vec3(uAn * 11., 0., uAn * 5.);
  float iri = gn(q.xz * .0011) * .6 + gn(q.xz * .0031 + 9.) * .4;
  /* taban düz, tepe kabarık; kapalı havada katman yayılır */
  float bic = smoothstep(0., .10, k) * smoothstep(1., mix(.22, .55, uBulutKoyu), k), n = textureLod(uHacim, q * vec3(1., 1.25, 1.) / 6400., 0.).r * .60 + textureLod(uHacim, q.zyx / 2350. + .37, 0.).r * .26 + textureLod(uHacim, q / 1450. + .11, 0.).g * .16;
  float d = n * .72 + iri * .52 - ortuG; d = d * bic - (1. - bic) * .10; if (d <= 0.) return 0.;
  /* kenar iki kez oyulur: önce yumru, sonra pamuk; altta lif lif, üstte karnabahar */
  if (ince){ vec3 o = q + vec3(0., uAn * 4., 0.); float e = textureLod(uHacim, o / 980., 0.).g, f = textureLod(uHacim, o / 372. + e * .05, 0.).g; e = e * .64 + f * .36; e = mix(e, 1. - e * .85, clamp(.22 - k, 0., .22) * 2.6); d -= (1. - e) * mix(.34, .12, min(1., d * 2.2)); }
  return max(d, 0.) * mix(5.6, 6., uBulutKoyu);
}
/* Atmosfer: Rayleigh + Mie + ozon, güneş ışını boyunca tek saçılım. Yer yuvarlak, hava yükseldikçe incelir. */
const float YR = 6360e3, YA = 6430e3; const vec3 BR = vec3(5.8e-6, 13.5e-6, 33.1e-6), BO = vec3(.65e-6, 1.88e-6, .085e-6); const float BM = 5.5e-6;
float cik(vec3 o, vec3 y, float R){ float b = dot(o, y), c = dot(o, o) - R * R; return -b + sqrt(max(b * b - c, 0.)); }
vec3 atmosfer(vec3 y, vec3 s){
  vec3 o = vec3(0., YR + 300., 0.); float T = cik(o, y, YA), dt = T / 18.; vec3 R = vec3(0.), M = vec3(0.), dO = vec3(0.); float m = dot(y, s), g = .78;
  for (int i = 0; i < 18; i++){ /* yakında sık */ float a = (float(i) + .5) / 18., tt = T * a * a, h; dt = 2. * a * T / 18.; vec3 p = o + y * tt; h = length(p) - YR; vec3 yg = vec3(exp(-h / 8000.), exp(-h / 1250.), max(0., 1. - abs(h - 25000.) / 15000.)) * dt; dO += yg;
    float b = dot(p, s), c = dot(p, p) - YR * YR, dk = b * b - c; float gol = b < 0. ? smoothstep(-2e10, 6e10, -dk) : 1.; if (gol <= 0.) continue; float L = cik(p, s, YA), dl = L / 5.; vec3 lO = vec3(0.); for (int j = 0; j < 5; j++){ float q = length(p + s * (float(j) + .5) * dl) - YR; lO += vec3(exp(-max(q, 0.) / 8000.), exp(-max(q, 0.) / 1250.), max(0., 1. - abs(q - 25000.) / 15000.)) * dl; }
    vec3 t = exp(-(BR * (dO.x + lO.x) + BM * 1.1 * (dO.y + lO.y) + BO * (dO.z + lO.z))) * gol; R += t * yg.x; M += t * yg.y; }
  float fr = .0597 * (1. + m * m), fm = .1194 * (1. - g * g) * (1. + m * m) / ((2. + g * g) * pow(1. + g * g - 2. * g * m, 1.5)); return (R * BR * fr + M * BM * min(fm, 2.2)) * 21.;
}
void main(){
  vec2 c = (vUv - .5) / .47; float r2 = dot(c, c); vec3 yon = vec3(2. * c.x, 1. - r2, 2. * c.y) / (1. + r2); if (yon.y < -.075) { gl_FragColor = vec4(uSisRenk, 1.); return; }
  vec3 gy = normalize(uGunesYon); float y = max(yon.y, 0.), gd = max(dot(yon, gy), 0.);
  /* gök: Rayleigh benzeri koyulaşma, güneş çevresinde Mie halesi, ufukta toz */
  vec3 renk = mix(uUfukRenk, uTepeRenk, 1. - exp(-y * 3.4)); renk = mix(renk, uTepeRenk * .70, smoothstep(.45, 1., y) * .55); float pus = exp(-y * 9.); { /* saatin paleti tonu, fizik ise geçişi verir */ float gun = smoothstep(-.10, .06, gy.y) * (1. - uBulutKoyu * .75); if (gun > .002){ vec3 F = atmosfer(normalize(vec3(yon.x, max(yon.y, .004), yon.z)), normalize(vec3(gy.x, max(gy.y, -.03), gy.z))); F = F / (1. + dot(F, vec3(.33)) * .30); float lp = dot(uTepeRenk + uUfukRenk, vec3(.106, .357, .036)) + .001; renk = mix(renk, F * mix(1., clamp(lp * 3.2, .55, 1.25), .6), gun * .72); } } renk = mix(renk, uSisRenk, pus * .62);
  float mie = .0085 / pow(max(1.0056 - .150 * gd * 1.0 - .85 * gd, .004), 1.15); renk += uGunesRenk * uGunesGuc * mix(1., .05, uBulutKoyu * uBulutKoyu * uBulutKoyu) * (1. - .62 * uYuksek) * (min(mie, 1.5) * .15 + pow(gd, 6.) * .10 + pow(gd, 4.) * pus * .22);
  float gec = 1.;
  if (uBulut > .01 && yon.y > .004){
    ortuG = mix(.762, .35, clamp(uBulut * .62 + uBulutKoyu * .50, 0., 1.)); vec3 isY = gy.y > .02 ? gy : normalize(uAyYon); float isG = gy.y > .02 ? uGunesGuc : uAyGuc * .06;
    float t0 = kabuk(yon, A0), t1 = min(kabuk(yon, A1), t0 + 9000.), ad = (t1 - t0) / float(ADIMS), t = t0 + ad * (.25 + .5 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))))); vec3 top = vec3(0.); float orU = 0., orW = 0., kat = smoothstep(.03, .24, uBulut);
    float hg = mix(.72, .30 / pow(1.5625 - 1.5 * .75 * dot(yon, isY) * .92, 1.5) * .9, .62) + .55 * pow(gd, 24.); hg = mix(hg, .34, uBulutKoyu * uBulutKoyu);
    vec3 gok = mix(uTepeRenk * 1.15 + uSisRenk * .42, vec3(.20, .215, .24) * (.10 + uGunesGuc), uBulutKoyu), al = uSisRenk * .34 + uUfukRenk * .10, gun = uGunesRenk * isG * mix(2.7, .55, uBulutKoyu);
    /* kapalı havanın bulutu sıcak değil, kurşunidir */ { float gr = dot(al, vec3(.30, .55, .15)); al = mix(al, vec3(.94, .98, 1.04) * gr, uBulutKoyu * .8); } gun = mix(gun, vec3(dot(gun, vec3(.3, .55, .15))), uBulutKoyu * .55);
    if (kat > 0.) for (int i = 0; i < ADIMS; i++){
      vec3 p = yon * t; float d = yog(p, true) * kat;
      if (d > .001){
        /* güneşe doğru üç örnek: bulutun kendi gölgesi */ float o = 0., ls = 48.; vec3 q = p; for (int j = 0; j < 5; j++){ q += isY * ls; o += yog(q, j < 2) * ls; ls *= 1.75; }
        float k = clamp((length(p + vec3(0., R0, 0.)) - R0 - A0) / (A1 - A0), 0., 1.), od = o * .0105, is = exp(-od) * .82 + exp(-od * .24) * .30 + exp(-od * .05) * .06, toz = 1. - exp(-d * 3.2);
        vec3 L = gun * is * hg * mix(.55, 1., toz) + mix(al, gok, .25 + k * .75) * (.34 + k * .30); float s = d * ad * .0078, g = exp(-s); top += gec * (1. - g) * L; orU += t * gec * (1. - g); orW += gec * (1. - g); gec *= g; if (gec < .012) { gec = 0.; break; }
      }
      t += ad;
    }
    /* uzaktaki bulut havanın içinde erir */ if (orW > 0.) { float u = orU / orW, e = exp(-u * .000052); top = mix(uSisRenk * (1. - gec) * 1.04, top, e); }
    renk = renk * gec + top;
    /* yüksek tüy bulut */ vec2 uv = yon.xz / (yon.y + .10); vec2 w = uv * vec2(3.1, 9.7) * mat2(.8, .6, -.6, .8) + uAn * .012; float ty = gn(w) * .5 + gn(w * 2.3 + 5.) * .28 + gn(w * 5.1) * .16 + gn(w * 11.) * .06; ty = smoothstep(.56, .92, ty * .8 + gn(uv * 1.1 + 40.) * .28) * smoothstep(.02, .25, yon.y) * gec * (1. - uBulutKoyu) * .55; renk = mix(renk, uGunesRenk * (.20 + uGunesGuc * .80) + uSisRenk * .14, ty * .26); gec *= 1. - ty * .3;
  }
  gl_FragColor = vec4(max(renk, vec3(0.)), gec);
}`;
const KUCULT = `varying vec2 vUv; uniform sampler2D tK; uniform float uP; void main(){ vec4 c = vec4(0.); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += texture2D(tK, vUv + (vec2(float(x), float(y)) - 1.5) * uP); gl_FragColor = c / 16.; }`;

export class GokHarita {
  constructor(motor, gok) {
    this.m = motor; this.gok = gok; const n = this.n = MOBIL ? 512 : ayarlar.sade ? 1024 : 1536; this.dilim = MOBIL ? 8 : ayarlar.sade ? 8 : 12; this.y = 0; this.an = 0; this.k = 1; this.son = null; this.hazir = false;
    const rt = (g, ek = {}) => new THREE.WebGLRenderTarget(g, g, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...ek });
    this.A = rt(n); this.B = rt(n); this.C = rt(n); this.kucuk = rt(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const g = gok.u, M = (fs, u, d = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, defines: d, depthTest: false, depthWrite: false, toneMapped: false });
    this.D = {}; for (const a of ['uUfukRenk', 'uTepeRenk', 'uGunesRenk', 'uSisRenk']) this.D[a] = { value: new THREE.Color() }; for (const a of ['uGunesYon', 'uAyYon']) this.D[a] = { value: new THREE.Vector3() }; for (const a of ['uGunesGuc', 'uAyGuc', 'uBulut', 'uBulutKoyu', 'uYuksek', 'uAn']) this.D[a] = { value: 0 };
    this.pis = M(PISIR, { ...this.D, uHacim: { value: hacimDokusu() }, uGur: ORTAM.uGur }, { ADIMS: MOBIL ? 14 : ayarlar.sade ? 24 : 48 }); this.kuc = M(KUCULT, { tK: { value: null }, uP: { value: 1 / 1024 } });
    this.sahne = new THREE.Scene(); this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.dort = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pis); this.dort.frustumCulled = false; this.sahne.add(this.dort); this.uni = g;
  }
  _al() { for (const a in this.D) { if (a === 'uAn') continue; const v = this.uni[a].value; this.D[a].value?.copy ? this.D[a].value.copy(v) : (this.D[a].value = v); } this.D.uAn.value = this.an; }
  /** Işık ya da hava birden değişti mi (uyku, kayıt, hile)? */
  _sicradi() { const s = this.D, u = this.uni; if (!this.hazir) return true; return s.uGunesYon.value.dot(u.uGunesYon.value) < 0.997 || Math.abs(s.uBulut.value - u.uBulut.value) > 0.22 || Math.abs(s.uBulutKoyu.value - u.uBulutKoyu.value) > 0.22 || Math.abs(s.uGunesGuc.value - u.uGunesGuc.value) > 0.16; }
  _ciz(h, y0, y1, mal = this.pis) { const R = this.m.render, e = R.getRenderTarget(), ac = R.autoClear; this.dort.material = mal; h.viewport.set(0, 0, h.width, h.height); h.scissor.set(0, y0, h.width, y1 - y0); h.scissorTest = true; R.autoClear = false; R.setRenderTarget(h); R.render(this.sahne, this.kam); R.setRenderTarget(e); R.autoClear = ac; h.scissorTest = false; }
  _bitti() { this.kuc.uniforms.tK.value = this.C.texture; this.kuc.uniforms.uP.value = 1 / 1024; this._ciz(this.kucuk, 0, 256, this.kuc); ORTAM.uGokT.value = this.kucuk.texture; ORTAM.uGokG.value = 1; const t = this.A; this.A = this.B; this.B = this.C; this.C = t; this.y = 0; this.tur = (this.tur ?? 0) + 1; this._yaz(); }
  _yaz() { const u = this.uni; u.tGokA.value = this.A.texture; u.tGokB.value = this.B.texture; }
  guncelle(dt) {
    if (!this.m.render || ORTAM.uGur.value.image?.width < 8) return; this.an += dt; const u = this.uni;
    if (!this.hazir || this.hemen) { this._al(); this._ciz(this.C, 0, this.n); this._bitti(); this._es(); this.hazir = true; u.uGecis.value = 1; return; }
    /* saat ya da hava atladıysa bir düzine karede baştan pişirilir, bitince birden değişir */
    if (!this.acele && this._sicradi()) { this.acele = true; this.y = 0; }
    if (this.y === 0) this._al(); const y1 = Math.min(this.n, this.y + (this.acele ? Math.ceil(this.n / 12) : this.dilim)); this._ciz(this.C, this.y, y1); this.y = y1; if (this.acele) { if (this.y >= this.n) { this._bitti(); this._es(); this.acele = false; u.uGecis.value = 1; } return; } u.uGecis.value = Math.min(1, this.y / this.n);
    if (this.y >= this.n) { this._bitti(); u.uGecis.value = 0; }
  }
  /** Ani değişimde eski harita da yenisiyle doldurulur. */
  _es() { const R = this.m.render; this.kuc.uniforms.tK.value = this.B.texture; this.kuc.uniforms.uP.value = 0; this._ciz(this.A, 0, this.n, this.kuc); void R; }
  yikim() { for (const h of [this.A, this.B, this.C, this.kucuk]) h.dispose(); this.pis.dispose(); this.kuc.dispose(); }
}

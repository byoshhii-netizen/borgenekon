/* ============================================================
   UcakYuzeyi.js — UÇAN ARAÇLARIN BOYASI

   Kamuflaj, panel çizgileri, perçinler, solan boya, akan yağ ve
   aşınmış kenarlar gölgelendiricide, gövdenin kendi ölçüsünde
   (metre) çizilir: ne kadar yaklaşılsa keskin kalır, doku dosyası
   yoktur. Köşe rengi (1,0,1)·k olan yer "burası kamuflaj" demektir;
   k, oradaki koyuluktur (egzoz isi gibi). Başka renk aynen kalır.
   ============================================================ */
import * as THREE from 'three';

const GLSL = /* glsl */`
varying vec3 vUp, vUn; uniform vec3 uT0, uT1, uT2, uT3, uAlt; uniform vec4 uKm; float uyPuruz, uyH;
float uh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float un(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(uh(i), uh(i + vec3(1,0,0)), f.x), mix(uh(i + vec3(0,1,0)), uh(i + vec3(1,1,0)), f.x), f.y), mix(mix(uh(i + vec3(0,0,1)), uh(i + vec3(1,0,1)), f.x), mix(uh(i + vec3(0,1,1)), uh(i + vec3(1,1,1)), f.x), f.y), f.z); }
/* panel: en yakın çizgiye uzaklık (m), panelin kimliği, çizgi boyunca yer */
vec3 upanel(vec2 q){ float ry = .92, r = floor(q.y / ry), fy = fract(q.y / ry), kx = 1.7 + uh(vec3(r, 3., 1.)) * 1.1, x = q.x / kx + uh(vec3(r, 9., 2.)) * 7., c = floor(x), fx = fract(x); float id = uh(vec3(r, c, 5.)), sx = kx, sy = ry; vec2 k = vec2(0.);
  if (id > .42) { fx *= 2.; k.x = floor(fx); fx = fract(fx); sx *= .5; } float i2 = uh(vec3(r, c * 2. + k.x, 8.)); if (i2 > .58) { fy *= 2.; k.y = floor(fy); fy = fract(fy); sy *= .5; }
  float dx = min(fx, 1. - fx) * sx, dy = min(fy, 1. - fy) * sy; return vec3(min(dx, dy), uh(vec3(r * 3. + k.y, c * 5. + k.x, 11.)), dx < dy ? fy * sy : fx * sx); }
void uyBoya(inout vec3 c){
  vec3 P = vUp, N = normalize(vUn); float k = 1.; bool km = c.g < .003 && c.r > .01 && abs(c.r - c.b) < .02;
  if (km) {
    k = c.r; float o = uKm.y, w = fwidth(P.x + P.y + P.z) * o * .8 + .012;
    if (uKm.x < 1.5) { float a = un(vec3(P.x * o, P.y * o * 1.3 + 7., P.z * o * 1.3)) + (un(P * 7.) - .5) * .05, b = un(vec3(P.x * o * .8 + 31., P.y * o + 3., P.z * o + 11.)) + (un(P * 6. + 9.) - .5) * .05; c = mix(mix(uT0, uT2, smoothstep(.60 - w, .60 + w, b)), uT1, smoothstep(.55 - w, .55 + w, a)); if (N.y < -.4) c *= .84; }
    else { float a = abs(P.z) + P.y * .7, u = P.x * o, v = a * o * 1.25, k0 = 0., s = P.z < 0. ? .43 : 0.; k0 += floor(u * .92 + v * .39 + .17 + s) * 1.73; k0 += floor(u * -.55 + v * .83 + .17 + s) * 1.73; k0 += floor(u * .31 + v * -.95 + .17 + s) * 1.73; float id = uh(vec3(k0, k0 * .37 + 2., 5.)); c = id < .42 ? uT0 : id < .72 ? uT1 : id < .91 ? uT2 : uT3; }
    c = mix(c, uAlt, clamp((-N.y - .35) / .3, 0., 1.) * uKm.z); c *= k;
  }
  vec3 an = abs(N); vec2 q = an.y >= an.z ? P.xz : P.xy; float fw = max(length(dFdx(q)), length(dFdy(q))), yk = clamp(1.6 - fw * 60., 0., 1.); vec3 p = upanel(q); float ce = (1. - smoothstep(.0026, .0026 + max(fw * 1.2, .0016), p.x)) * clamp(.0075 / max(fw, 1e-5), 0., 1.);
  float g1 = un(P * vec3(1.3, 3., 3.)), g2 = un(P * 9.), g3 = un(P * 42.); float ton = (p.y - .5) * .085 + (g1 - .5) * .12 + (g2 - .5) * .05 + (g3 - .5) * .035 * yk; c *= 1. + ton;
  /* hava akışıyla geriye akan iz */ float akan = un(vec3(P.x * .55, q.y * 17., 4.)) * un(vec3(P.x * 1.7 + 9., q.y * 6., 8.)); c *= 1. - smoothstep(.34, .66, akan) * .20;
  c *= 1. - ce * .50;
  /* perçin sırası: çizginin iki santim içinde */ float yp = abs(p.x - .021), ys = abs(fract(p.z / .052) - .5) * .052, pr = 1. - smoothstep(.0030, .0030 + max(fw, .0009), length(vec2(yp, ys))); pr *= clamp(1.5 - fw * 260., 0., 1.); c *= 1. - pr * .22;
  /* boyası kalkmış kenar */ float as = smoothstep(.014, .0, p.x) * smoothstep(.66, .80, g2 * .6 + g3 * .4) * yk; c = mix(c, vec3(.34, .35, .36), as * .75);
  uyPuruz = (g2 - .5) * .16 + (p.y - .5) * .10 - as * .18 + ce * .2; uyH = -ce * .0022 + pr * .0007 + (g3 - .5) * .00016;
}`;
/**
 * @param {THREE.Material} m kurucuMalzeme'den geçmiş boya
 * @param {{tur?:'leke'|'kiymik', tonlar?:number[], olcek?:number, alt?:number, altK?:number}} o
 */
export function ucakYuzeyi(m, { tur = 'leke', tonlar = [0x808080], olcek = 0.6, alt = 0x8fa3ac, altK = 0 } = {}) {
  const R = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); }, T = [0, 1, 2, 3].map((i) => R(tonlar[Math.min(i, tonlar.length - 1)])), eski = m.onBeforeCompile, an = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    eski?.call(m, s, r); Object.assign(s.uniforms, { uT0: { value: T[0] }, uT1: { value: T[1] }, uT2: { value: T[2] }, uT3: { value: T[3] }, uAlt: { value: R(alt) }, uKm: { value: new THREE.Vector4(tur === 'leke' ? 1 : 2, olcek, altK * 1.6 > 1 ? 1 : altK * 1.6, 0) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vUp, vUn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position; vUn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <color_fragment>', '#include <color_fragment>\nuyBoya(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + uyPuruz, .12, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float d = dot(px, r1), hx = dFdx(uyH), hy = dFdy(uyH), sn = 1. / max(abs(hx) + abs(hy), 1e-5); float sinir = min(1., length(px) * .55 * sn); vec3 g = sign(d) * (hx * r1 + hy * r2) * sinir; normal = normalize(abs(d) * normal - g); }`);
  };
  m.customProgramCacheKey = () => 'uy' + (an ? an() : ''); return m;
}

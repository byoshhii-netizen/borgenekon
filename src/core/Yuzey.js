/* ============================================================
   BORGENEKON — yüzey ayrıntısı
   Düz renkli malzemeye, doku dosyası kullanmadan, nesne
   uzayındaki konumdan ayrıntı üretir: kumaş dokusu, kamuflaj
   deseni, metal aşınması, polimer pütürü. Tek gölgelendirici
   programı paylaşılır; parça başına ek çizim çağrısı yoktur.
   ============================================================ */

import { YUZ_GLSL, YUZ_KOSE } from './YuzGlsl.js';

const GURULTU = /* glsl */`
float yzH(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float yzN(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(yzH(i), yzH(i+vec3(1,0,0)), f.x), mix(yzH(i+vec3(0,1,0)), yzH(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(yzH(i+vec3(0,0,1)), yzH(i+vec3(1,0,1)), f.x), mix(yzH(i+vec3(0,1,1)), yzH(i+vec3(1,1,1)), f.x), f.y), f.z);
}`;

/**
 * Karakter kumaşı. Köşe başına `aYuzey` (x: kamuflaj payı,
 * y: pürüz) okur; ten, deri ve metal aynı malzemede yaşar.
 */
export function bedenYuzeyi(m, sade = false) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aYuzey; varying vec2 vYz; varying vec3 vYp; varying vec4 vYd;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYz = aYuzey; vYp = position;' + YUZ_KOSE);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', (sade ? '#define YZ_SADE\n' : '') + '#include <common>\nvarying vec2 vYz; varying vec3 vYp; varying vec4 vYd; float yzY; float yzR;' + GURULTU)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float yzUzak = clamp(1.6 - length(vViewPosition) * .06, 0., 1.);
        yzR = 0.; float yzYuz = 0., yzYy = 0.;
        if (vYz.x > .01) {
          /* kamuflaj: yatay uzanan iri yapraklar, üstünde dallar ve açık benekler */
          vec3 q = vYp * vec3(13., 19., 13.);
          float a = yzN(q) * .62 + yzN(q * 2.3 + 7.) * .38, b = yzN(q * 1.3 + 31.) * .6 + yzN(q * 2.9 + 11.) * .4, c = yzN(vYp * vec3(30., 74., 30.) + 3.) * .7 + yzN(vYp * vec3(90., 150., 90.)) * .3;
          vec3 d = diffuseColor.rgb, koyu = d * vec3(.46,.50,.42), acik = d * vec3(1.44,1.37,1.20), top = d * vec3(1.14,.88,.64);
          d = mix(d, acik, smoothstep(.53,.545, b)); d = mix(d, top, smoothstep(.565,.58, a)); d = mix(d, koyu, smoothstep(.425,.41, a)); d = mix(d, koyu * .62, smoothstep(.655,.67, c) * .85); d = mix(d, acik * 1.08, smoothstep(.30,.285, c) * .55);
          diffuseColor.rgb = mix(diffuseColor.rgb, d, vYz.x);
        } else if (vYz.x < -.5) {${YUZ_GLSL}}
        float yzT = smoothstep(.70, .60, vYz.y) * step(.605, vYz.y), yzB = step(.935, vYz.y), yzV = step(.895, vYz.y) * step(vYz.y, .925) * step(fwidth(vYz.y), .0004), yzKumas = step(.8, vYz.y) * yzUzak;
        if (yzYuz < .5) diffuseColor.rgb *= 1. + (yzN(vYp * 260.) - .5) * .20 * yzKumas + (yzN(vYp * 26.) - .5) * .13;
        yzY = 0.;
        #ifndef YZ_SADE
        if (yzYuz > .5) yzY = yzYy; else if (yzB > .5) {
          /* kumaş: çekme kırışıkları, dirsek diz ve belde sıklaşır; yakında bez dokusu */
          float ek = max(smoothstep(.12, .02, abs(vYp.y - 1.14)) * step(.15, abs(vYp.x)), max(smoothstep(.11, .02, abs(vYp.y - .47)), smoothstep(.09, .02, abs(vYp.y - .27)))); vec3 q = vYp * vec3(19., 10., 19.) + (yzN(vYp * 6.5) - .5) * 4., q2 = vYp * vec3(9., 30., 9.) + (yzN(vYp * 9. + 2.) - .5) * 5.; float a = mix(1. - abs(yzN(q) * 2. - 1.), 1. - abs(yzN(q2) * 2. - 1.), ek), b = 1. - abs(yzN(q * 2.3 + 5.) * 2. - 1.);
          float yk = .55 + .75 * (smoothstep(.13, .0, abs(vYp.y - 1.14)) * step(.15, abs(vYp.x)) + smoothstep(.14, .0, abs(vYp.y - .47)) + smoothstep(.09, .0, abs(vYp.y - 1.03)) + smoothstep(.10, .0, abs(vYp.y - .27)));
          yzY = (a * a * .0034 + b * b * .0013) * yk; diffuseColor.rgb *= mix(1., .80 + .34 * a * a + .10 * b, min(1., yk));
          vec2 w = fract(vec2(vYp.y * 118., (vYp.x + vYp.z) * 118.)); float iz = (step(.90, w.x) + step(.90, w.y)) * yzUzak * yzUzak; yzY += (yzN(vYp * 720.) - .5) * .00022 * yzUzak; diffuseColor.rgb *= 1. - iz * .05;
        } else if (yzV > .5) {
          /* teçhizat bezi: dikişli yatay kolonlar */
          float u = vYp.y / .0265, r = fract(u), k = smoothstep(.06, .16, r) * smoothstep(.70, .60, r), d = smoothstep(.40, .47, abs(fract((vYp.x + vYp.z * .6) / .036) - .5)); yzY = k * .0016 * (1. - d * .7) + (yzN(vYp * 520.) - .5) * .0003; diffuseColor.rgb *= .80 + .26 * k - .16 * d * k;
        } else if (yzT > .1) {
          /* ten: gözenek, damar altı kızarıklık */
          float p = yzN(vYp * 850.), g = yzN(vYp * 48.); yzY = (p - .5) * .00007 * yzUzak + (g - .5) * .00034; diffuseColor.rgb *= 1. + (g - .5) * vec3(.10, .20, .20) + (p - .5) * .06 * yzUzak;
        } else { yzY = (yzN(vYp * 300.) - .5) * .0004; }
        /* toz: paçada ve botta */ float tz = smoothstep(.42, .0, vYp.y) * (.30 + .5 * yzN(vYp * 14.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.21, .17, .115), tz * .45 * step(vYp.y, .5));
        #endif`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(vYz.y + yzR, .04, 1.);')
      /* gölgedeki insan kararmaz: yerden ve gökten dönen ışık, kenarda ince parıltı, tende kan rengi */
      .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
        { float kn = pow(1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.), 3.), tn = yzYuz + step(.605, vYz.y) * step(vYz.y, .65) * (1. - yzYuz); reflectedLight.indirectDiffuse *= vec3(1.55 + kn * 1.1) + min(tn, 1.) * vec3(.50, .26, .20); }`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        #ifndef YZ_SADE
        { vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition); float o = length(px) + length(py), k = clamp(1.25 - o * 70., 0., 1.) * step(fwidth(vYz.y), .0004); if (k > 0.) { vec2 dh = vec2(dFdx(yzY), dFdy(yzY)) * k; vec3 r1 = cross(py, normal), r2 = cross(normal, px); float d = dot(px, r1); normal = normalize(abs(d) * normal + sign(d) * (dh.x * r1 + dh.y * r2)); } }
        #endif`);
  };
  m.customProgramCacheKey = () => (sade ? 'beden6s' : 'beden6');
  return m;
}

/**
 * Silah yüzeyi. tane: ince pütür, asinma: kenar/yüzey aşınma payı,
 * lif: ahşap damarı. Köşe pahları `uv.x = 10 + pay` ile işaretlidir
 * (bkz. Shapes.js): boya oradan açılır, altından çıplak metal görünür.
 * Pütür, çizik ve damar yalnız renkte değil yüzey eğiminde de vardır:
 * ışık üstünde gezinir, parça düz plastik gibi durmaz.
 */
export function silahYuzeyi(m, { tane = 0.12, asinma = 0, lif = 0 } = {}) {
  const metal = m.metalness > 0.4 ? 1 : 0;
  m.onBeforeCompile = (s) => {
    s.uniforms.uYz = { value: [tane, asinma, lif, metal] };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vYp; varying float vYk;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYp = position; vYk = uv.x > 9.5 ? uv.x - 10. : 0.;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vYp; varying float vYk; uniform float uYz[4]; float yzP; float yzHh; float yzKn;' + GURULTU)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float yzI = yzN(vYp * 1150.), yzO = yzN(vYp * 420.), yzG = yzN(vYp * vec3(24., 46., 46.));
        diffuseColor.rgb *= 1. + (yzI - .5) * uYz[0] * .9 + (yzG - .5) * .16;
        yzHh = (yzI * .6 + yzO * .4) * uYz[0];
        /* kenar aşınması: pahta, düzensiz ama kenarı izleyen */
        float yzL = yzN(vYp * vec3(70., 160., 160.)) * .6 + yzN(vYp * vec3(260., 420., 420.)) * .4;
        yzKn = smoothstep(.30, .72, vYk * (.42 + yzL)) * min(1., uYz[1] * 3.);
        /* el değen yerlerde boyunca ince çizikler */
        float yzC = smoothstep(.80, .93, yzN(vec3(vYp.x * 26., vYp.y * 900. + vYp.x * 120., vYp.z * 60.))) * smoothstep(.5, .75, yzN(vYp * vec3(16., 30., 30.) + 9.)) * uYz[1];
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.5 + .03, vec3(.50, .485, .46), uYz[3]), clamp(yzKn * .85 + yzC * .30, 0., 1.));
        yzHh -= yzC * .35;
        if (uYz[2] > 0.) { float e = vYp.y * 60. + sin(vYp.x * 22. + vYp.z * 40.) * 1.6, l = yzN(vec3(vYp.x * 14., vYp.y * 260., vYp.z * 260.)) * .55 + yzN(vec3(vYp.x * 5., e, vYp.z * 60.)) * .65;
          float g = smoothstep(.62, .80, yzN(vec3(vYp.x * 9., vYp.y * 520., vYp.z * 520.)));
          diffuseColor.rgb *= mix(1., (.50 + l * .92) * (1. - g * .45), uYz[2]); yzHh += (l * .5 - g) * uYz[2] * .8;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.55, 1.35, 1.15), smoothstep(.35, .8, vYk * (.5 + yzL)) * .5); }
        yzP = (yzI - .5) * uYz[0] * .8 + (yzG - .5) * .14 - yzKn * .16 - yzC * .10;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + yzP, .08, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .92, yzKn * uYz[3]);')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        { vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition); float o = length(px) + length(py), k = clamp(1.4 - o * 900., 0., 1.);
          if (k > 0.) { vec2 dh = vec2(dFdx(yzHh), dFdy(yzHh)) * .00042 * k; vec3 r1 = cross(py, normal), r2 = cross(normal, px); float d = dot(px, r1); normal = normalize(abs(d) * normal + sign(d) * (dh.x * r1 + dh.y * r2)); } }`);
  };
  m.customProgramCacheKey = () => 'silah2';
  return m;
}

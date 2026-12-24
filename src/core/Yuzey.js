/* ============================================================
   BORGENEKON — yüzey ayrıntısı
   Düz renkli malzemeye, doku dosyası kullanmadan, nesne
   uzayındaki konumdan ayrıntı üretir: kumaş dokusu, kamuflaj
   deseni, metal aşınması, polimer pütürü. Tek gölgelendirici
   programı paylaşılır; parça başına ek çizim çağrısı yoktur.
   ============================================================ */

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
export function bedenYuzeyi(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aYuzey; varying vec2 vYz; varying vec3 vYp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYz = aYuzey; vYp = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vYz; varying vec3 vYp;' + GURULTU)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float yzUzak = clamp(1.6 - length(vViewPosition) * .06, 0., 1.);
        if (vYz.x > .01) {
          vec3 q = vYp * vec3(11., 7.5, 11.);
          float a = yzN(q) * .65 + yzN(q * 2.3 + 7.) * .35;
          float b = yzN(q * 1.35 + 31.) * .6 + yzN(q * 3.1 + 11.) * .4;
          vec3 koyu = diffuseColor.rgb * vec3(.50,.54,.46), acik = diffuseColor.rgb * vec3(1.42,1.36,1.22), top = diffuseColor.rgb * vec3(1.16,.90,.66);
          vec3 d = diffuseColor.rgb;
          d = mix(d, acik, smoothstep(.535,.555, b)); d = mix(d, top, smoothstep(.575,.595, a)); d = mix(d, koyu, smoothstep(.43,.41, a));
          diffuseColor.rgb = mix(diffuseColor.rgb, d, vYz.x);
        }
        float yzKumas = step(.8, vYz.y) * yzUzak;
        diffuseColor.rgb *= 1. + (yzN(vYp * 260.) - .5) * .22 * yzKumas + (yzN(vYp * 26.) - .5) * .16;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vYz.y;');
  };
  m.customProgramCacheKey = () => 'beden1';
  return m;
}

/**
 * Silah yüzeyi. tane: ince pütür, asinma: kenar/yüzey aşınma payı,
 * lif: ahşap damarı.
 */
export function silahYuzeyi(m, { tane = 0.12, asinma = 0, lif = 0 } = {}) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uYz = { value: [tane, asinma, lif] };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vYp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvYp = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vYp; uniform float uYz[3]; float yzP;' + GURULTU)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float yzI = yzN(vYp * 900.), yzG = yzN(vYp * vec3(38., 70., 70.));
        diffuseColor.rgb *= 1. + (yzI - .5) * uYz[0] * 1.6 + (yzG - .5) * .28;
        float yzA = smoothstep(.66, .84, yzN(vYp * vec3(60.,150.,150.)) * .55 + yzN(vYp * vec3(17.,31.,31.)) * .5) * uYz[1];
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.33,.31), yzA);
        if (uYz[2] > 0.) { float l = yzN(vec3(vYp.x * 14., vYp.y * 210., vYp.z * 210.)) * .6 + yzN(vec3(vYp.x * 5., vYp.y * 60. + sin(vYp.x * 22.) * 1.6, vYp.z * 60.)) * .6;
          diffuseColor.rgb *= mix(1., .46 + l * .95, uYz[2]); }
        yzP = (yzI - .5) * uYz[0] + (yzG - .5) * .16 - yzA * .12;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + yzP, .08, 1.);');
  };
  m.customProgramCacheKey = () => 'silah1';
  return m;
}

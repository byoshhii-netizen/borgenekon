/* ============================================================
   AracCami.js — ARAÇ VE UÇAK CAMI

   Dik bakınca hafif füme ve saydam, yana kaydıkça göğü yansıtan
   ince cam. İçerisi gerçekten görünür: koltuk, direksiyon, oturan
   kim ise o. Köşe rengi füme tonu, köşe alfası koyuluktur.
   Güneş parlaması ve gök yansıması çamurlu yolla aynı haritadan
   gelir (core/Ortam.js); ayrı bir çizim turu gerekmez.
   ============================================================ */
import * as THREE from 'three';
import { kurucuMalzeme } from '../core/Kurucu.js';
import { ORTAM, GOK_YANSIMA } from '../core/Ortam.js';

let M = null;
export function aracCami() {
  if (M) return M; M = kurucuMalzeme(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide })); M.name = 'araccam'; const an = M.onBeforeCompile;
  M.onBeforeCompile = (s, r) => {
    an.call(M, s, r); Object.assign(s.uniforms, { uGokT: ORTAM.uGokT, uGokG: ORTAM.uGokG, uPlanT: { value: ORTAM.uPlanT.value }, uPlanM: { value: new THREE.Matrix4() }, uPlanG: { value: 0 }, uIslak: ORTAM.uIslak, uGur: ORTAM.uGur });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCp; uniform float uIslak; uniform sampler2D uGur;').replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GOK_YANSIMA)
      .replace('#include <opaque_fragment>', `{ vec3 v = normalize(vViewPosition), n = normalize(normal); if (dot(n, v) < 0.) n = -n; float c = clamp(dot(n, v), 0., 1.), f = .045 + .955 * pow(1. - c, 5.);
        #ifdef USE_COLOR_ALPHA
        float ko = vColor.a > .99 ? .20 : vColor.a;
        #else
        float ko = .30;
        #endif
        float toz = textureLod(uGur, vCp.zy * .9 + vCp.x * .4, 0.).r * .6 + textureLod(uGur, vCp.xy * 3.1 + vCp.z, 0.).r * .4; toz = smoothstep(.42, .85, toz) * .09 * (1. - uIslak * .7);
        float icerden = gl_FrontFacing ? 1. : .35; vec3 g = min(gokYansi(reflect(-v, n), .03), vec3(1.9)) * icerden; vec3 fume = diffuseColor.rgb * .16 * (.4 + dot(outgoingLight, vec3(.33)));
        float a0 = clamp(ko * mix(1., .6, c) * mix(.55, 1., icerden), 0., 1.), ay = clamp(f * 1.35, 0., 1.) * icerden; vec3 sonuc = mix(fume, outgoingLight * .55 + vec3(.02), toz); a0 = max(a0, toz);
        float a = 1. - (1. - a0) * (1. - ay); outgoingLight = (sonuc * a0 * (1. - ay) + g * ay) / max(a, .001); diffuseColor.a = a; }
        #include <opaque_fragment>`);
  };
  const k = M.customProgramCacheKey?.bind(M); M.customProgramCacheKey = () => 'araccam' + (k ? k() : ''); return M;
}

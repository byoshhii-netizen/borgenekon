/* ============================================================
   SuYuzeyi.js — GERÇEK SU

   Oyundaki bütün sular buradan çıkar: göl, dere, vaha, kuyu, havuz,
   çeşme, yalak. Yüzey göğü, güneşi ve kıyısındaki ağacı, binayı
   yansıtır; tepeden bakınca dibi görünür, yandan bakınca ayna olur.
   Derinleştikçe koyulaşır, kıyıda ince köpük ve ıslak kum bırakır,
   rüzgârla kırışır, yağmurda halka halka damla alır.

     suEkle(S, {x, z, y, r | rx, rz, don, tur})   yuvarlak ya da oval
     suSerit(S, P, gen, y)                         dere
   tur: gol (dibi arazi) · havuz (dibi 'derin' metre) · atik (bulanık)
   Yazılan her su sulariBul ile bulunur; aynadaki kamera oradan bilir.
   ============================================================ */
import * as THREE from 'three';
import { ORTAM, GOK_YANSIMA, ISLAK_GLSL } from '../core/Ortam.js';

export const SULAR = [];
const M = {};
export function suMalzemesi(tur = 'gol') {
  if (M[tur]) return M[tur]; const gol = tur === 'gol', atik = tur === 'atik';
  const m = M[tur] = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0, transparent: !atik, depthWrite: atik, side: THREE.FrontSide }); m.envMapIntensity = 0; m.userData.yuzey = 'su';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ORTAM);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float derin; varying vec3 vSu; varying float vDer;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSu = (modelMatrix * vec4(position, 1.)).xyz; vDer = derin;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSu; varying float vDer; vec2 sEg; float sAlf, sKop;\n${ISLAK_GLSL}`)
      .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GOK_YANSIMA)
      .replace('#include <map_fragment>', /* glsl */`{ vec2 p = vSu.xz; float u = length(vViewPosition), t = uOz; vec3 v = normalize(vViewPosition); float dik = max(.16, dot(normalize(vNormal), v));
        ${gol ? 'float d = max(0., vSu.y - araziKot(p) + (on(p * .9) - .5) * .10);' : 'float d = vDer;'}
        /* rüzgâr kırışığı: üç ölçek, farklı yöne kayar; uzakta incesi söner */
        float r1 = smoothstep(260., 40., u), r2 = smoothstep(60., 8., u); const float e = .35; vec2 a = p * .42 + vec2(t * .23, t * .11), b = p * 1.35 + vec2(-t * .31, t * .42), c = p * 4.1 + vec2(t * .9, -t * .7);
        sEg = vec2(on(a + vec2(e, 0.)) - on(a - vec2(e, 0.)), on(a + vec2(0., e)) - on(a - vec2(0., e))) * ${gol ? '.11' : '.03'}
            + vec2(on(b + vec2(e, 0.)) - on(b - vec2(e, 0.)), on(b + vec2(0., e)) - on(b - vec2(0., e))) * ${gol ? '.075' : '.035'} * r1
            + vec2(on(c + vec2(e, 0.)) - on(c - vec2(e, 0.)), on(c + vec2(0., e)) - on(c - vec2(0., e))) * .045 * r2;
        /* esinti lekesi: kimi yer düz ayna, kimi yer pürüzlü */ float es = smoothstep(.34, .66, on(p * .045 + t * .02) * .7 + on(p * .17 - t * .03) * .3); sEg *= mix(.35, 1.25, es) * smoothstep(.0, .25, d + .05); if (uYagisG > .02) sEg += suDalga(p, uYagisG);
        vec3 yut = ${atik ? 'vec3(6.)' : 'exp(-vec3(1.55, .58, .44) * (d * (1. + 1. / dik) * .62))'}; vec3 dip = ${atik ? 'mix(vec3(.30, .36, .34), vec3(.44, .47, .42), on(p * .8 + t * .03))' : 'mix(vec3(.052, .088, .062), vec3(.012, .050, .056), smoothstep(.2, 2.6, d))'};
        /* kıyı köpüğü */ sKop = ${gol ? 'smoothstep(.17, .02, d + (on(p * 2.3 + t * .16) - .5) * .16) * smoothstep(.42, .66, on(p * 5.1 - t * .2) * .6 + on(p * 13.) * .4) * r1' : '0.'};
        diffuseColor.rgb = mix(dip, vec3(.62, .64, .60), sKop * .55); sAlf = ${atik ? '1.' : 'clamp(1. - dot(yut, vec3(.25, .45, .30)), 0., 1.)'}; sAlf = max(sAlf, sKop * .6); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(sEg.x, 0., sEg.y, 0.)).xyz * 1.2);')
      .replace('#include <opaque_fragment>', /* glsl */`{ vec3 v = normalize(vViewPosition); float nv = clamp(dot(normal, v), 0., 1.), f = .02 + .98 * pow(1. - nv, 5.); f = min(1., f * ${atik ? '.55' : '1.12'} + ${atik ? '.02' : '.015'});
          vec3 ya = yansit(reflect(-v, normal), .02, vSu, sEg); float al = max(sAlf, f); outgoingLight = outgoingLight * (sAlf / max(al, .001)) * (1. - f) + ya * f / max(al, .001) * mix(1., .6, sKop); diffuseColor.a = ${atik ? '1.' : 'al * ' + (gol ? 'smoothstep(-.02, .06, vSu.y - araziKot(vSu.xz) + .03)' : '1.')}; }
        #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'su-' + tur; return m;
}
function ekle(S, g, tur, derin, k) {
  const n = g.attributes.position.count; g.setAttribute('derin', new THREE.BufferAttribute(new Float32Array(n).fill(derin), 1)); const m = new THREE.Mesh(g, suMalzemesi(tur)); m.name = 'su-' + tur; m.position.set(k.x, k.y, k.z); m.renderOrder = 3; m.receiveShadow = true; m.castShadow = false; m.raycast = () => {}; m.matrixAutoUpdate = false; m.updateMatrix(); S.nesne.add(m); SULAR.push(k); return m;
}
export function suEkle(S, { x, z, y, r = 1, rx = r, rz = r, don = 0, tur = 'havuz', derin = 0.5, s = 36 }) {
  const g = new THREE.CircleGeometry(1, s, don); g.rotateX(-Math.PI / 2); g.scale(rx, 1, rz); return ekle(S, g, tur, derin, { x, y, z, rx, rz });
}
export function suDortgen(S, { x, z, y, g: w, d, aci = 0, derin = 0.4 }) { const q = new THREE.PlaneGeometry(w, d); q.rotateX(-Math.PI / 2); q.rotateY(aci); return ekle(S, q, 'havuz', derin, { x, y, z, rx: w / 2, rz: d / 2 }); }
/** Dere: orta çizgisi boyunca, iki kıyısı arazinin içine giren şerit. */
export function suSerit(S, P, gen, y) {
  const V = [], I = [], n = P.length; P.forEach(([x, z], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, px = -(b[1] - a[1]) / u, pz = (b[0] - a[0]) / u, w = typeof gen === 'function' ? gen(i / (n - 1)) : gen; V.push(x - P[0][0] + px * w, 0, z - P[0][1] + pz * w, x - P[0][0] - px * w, 0, z - P[0][1] - pz * w); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); } g.computeBoundingSphere(); return ekle(S, g, 'gol', 1, { x: P[0][0], y, z: P[0][1], rx: 0.1, rz: 0.1 });
}
/** (x, z) çevresinde pay metre içindeki su; yoksa null. */
export function sulariBul(x, z, pay = 0) { for (const k of SULAR) if (((x - k.x) / (k.rx + pay)) ** 2 + ((z - k.z) / (k.rz + pay)) ** 2 < 1) return k; return null; }

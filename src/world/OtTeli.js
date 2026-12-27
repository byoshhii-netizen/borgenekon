/* ============================================================
   OtTeli.js — TEL TEL OT

   Ot artık resimli kart değildir: her tel kendi eğimi, boyu ve
   kıvrımıyla gerçek bir üçgen şerittir. Bir "öbek" bir ızgara
   gözüne serpilmiş tellerdir; yan yana gelince tutam değil çayır
   görünür. Rüzgâr dalga dalga geçer, tel kökünden eğilir; oyuncu
   basınca yatar. Uzaktaki tel kalınlaşır ki pırpır etmesin.
   ============================================================ */
import * as THREE from 'three';
import { RUZGAR } from './Bitki.js';
import { ayarlar } from '../core/Settings.js';

const zar = (t) => { let s = t; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/**
 * @param {{n:number, yay:number, boy:number, en:number, seg?:number, tohum?:number, basak?:number}} o
 *   n tel sayısı, yay serpildiği yarıçap, seg 1 (uzak) ya da 2 (yakın, kıvrımlı), basak başaklı tel oranı
 */
export function otObegi({ n, yay, boy, en, seg = 2, tohum = 7, basak = 0 }) {
  const r = zar(tohum), P = [], N = [], C = [], Y = [], I = []; for (let i = 0; i < n; i++) {
    /* birkaç kökten çıkan demetler: çim tek tek dikilmez */ const kok = i % Math.max(2, Math.round(n / 5)), ka = kok * 2.399 + tohum, kr = Math.sqrt((kok + 0.5) / Math.max(2, n / 5)) * yay, x = Math.cos(ka) * kr + (r() - 0.5) * yay * 0.5, z = Math.sin(ka) * kr + (r() - 0.5) * yay * 0.5;
    const a = r() * 6.283, eg = 0.12 + r() * 0.55, h = boy * (0.45 + r() * 0.75), w = en * (0.7 + r() * 0.6), dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx, o = P.length / 3, ton = 0.82 + r() * 0.36, bs = r() < basak;
    const nok = (t, g, k) => { const e = eg * h * t * t, y = h * t * (1 - 0.16 * eg * t); P.push(x + dx * e + sx * g, y - 0.02, z + dz * e + sz * g); Y.push(sx * g, sz * g, t); const nx = dx * -0.35 * t, nz = dz * -0.35 * t, m = Math.hypot(nx, 1, nz); N.push(nx / m, 1 / m, nz / m); C.push(k * ton, r() * 0.0 + (bs && t > 0.7 ? 1 : 0), i / n); };
    if (seg === 1) { nok(0, -w, 0.52); nok(0, w, 0.52); nok(1, 0, 1.12); I.push(o, o + 1, o + 2); } else { nok(0, -w * 0.8, 0.40); nok(0, w * 0.8, 0.40); nok(0.52, -w, 0.86); nok(0.52, w, 0.86); nok(1, 0, 1.18); I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aTel', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aYan', new THREE.Float32BufferAttribute(Y, 3)); g.setIndex(I); return g;
}

/**
 * @param {{ad:string, R?:number, ic?:number, tur?:string}} o R görünme yarıçapı, ic iç boşluk; tur: 0 kuru 1 yeşil veren GLSL ifadesi
 */
export function otMalzemesi({ ad, R = 0, ic = 0, tur = 'aTur', kalin = 24 } = {}) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.userData.uni = { uMerkez: { value: new THREE.Vector2() }, uAyakY: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, RUZGAR, m.userData.uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uZaman, uEsinti, uAyakY; uniform vec2 uMerkez; attribute vec3 aTel, aYan; ${tur === 'aTur' ? 'attribute float aTur;' : ''} varying vec4 vOt;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; {
        vec3 bk = instanceMatrix[3].xyz; mat3 im = mat3(instanceMatrix); float ol = dot(im[0], im[0]), t = aYan.z, d = distance(bk.xz, uMerkez);
        ${R ? `float ku = clamp((${R.toFixed(1)} - d) * ${(5 / R).toFixed(3)}, 0., 1.)${ic ? ` * smoothstep(${(ic - 3).toFixed(1)}, ${(ic + 4).toFixed(1)}, d)` : ''}; /* kenarda seyrelir, sonra kısalır */ ku = min(ku, smoothstep(aTel.z * .7 - .08, aTel.z * .7 + .22, ku)); transformed.y = transformed.y * ku - (1. - ku) * .3;` : ''}
        transformed.xz += aYan.xy * clamp(cameraPosition.x * 0. + distance(cameraPosition, bk) / ${kalin.toFixed(1)} - 1., 0., 5.);
        vec3 wp = (instanceMatrix * vec4(transformed, 1.)).xyz; vec2 yn = vec2(.86, .51); float f = dot(wp.xz, yn), da = sin(f * .42 - uZaman * 2.1) * .5 + .5, db = sin(f * .13 - uZaman * .8 + wp.x * .06) * .5 + .5, tt = sin(uZaman * (4.2 + aTel.z * 3.) + aTel.z * 40. + bk.x);
        vec2 e = yn * (da * db * .75 + .14) * uEsinti * .62 + vec2(tt, -tt) * .045 * (.4 + uEsinti); vec2 u = wp.xz - uMerkez; float ay = smoothstep(.75, .15, length(u)) * smoothstep(1.2, .5, abs(wp.y - uAyakY)); e += u / (length(u) + .05) * ay * 1.3;
        float by = transformed.y * sqrt(ol); vec3 it = vec3(e.x, 0., e.y) * by * t * .9; transformed += (it * im) / ol; transformed.y -= min(.7, dot(e, e) * .5) * transformed.y * t; vOt = vec4(aTel.xy, ${tur}, t); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vOt;')
      .replace('#include <color_fragment>', `{ vec3 kuru = mix(vec3(.300, .225, .100), vec3(.520, .420, .215), vOt.w), yes = mix(vec3(.050, .078, .022), vec3(.185, .255, .062), vOt.w * vOt.w * .6 + vOt.w * .4); diffuseColor.rgb = mix(kuru, yes, vOt.z) * vOt.x; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.56, .45, .24), vOt.y * .8); }
      #ifdef USE_INSTANCING_COLOR
        diffuseColor.rgb *= vColor;
      #endif`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { /* ışık telin içinden geçer, uçlar parlar */ float ge = pow(max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * (.05 + ge * .30) * vOt.w; reflectedLight.indirectDiffuse *= .55 + .55 * vOt.w; }
        #endif`);
  };
  m.customProgramCacheKey = () => 'ot-tel-' + ad; m.userData.mermiGecirir = true; void ayarlar; return m;
}

/* ============================================================
   YolKenari.js — YOLUN VE DAĞIN KIYISI

   Çamur yolun iki yanına yuvarlanmış kaya, tekerleğin fırlattığı
   taş ve kenarda tutunan ot serpilir; yamaçlarda dibinde taş
   yığını olan iri kayalar durur. Hepsi örneklidir ve 48 metrelik
   öbeklere ayrılır: uzaktaki taş ve ot hiç çizilmez.

   Kayanın dokusu arazinin kendi kaya katmanıdır, üç yönden
   giydirilir; dibi toprağa bulanır, üstü yosun tutar.
   ============================================================ */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { tohumluRastgele, kistir } from '../core/Utils.js';
import { ayarlar } from '../core/Settings.js';
import { bitkiMalzemesi, otGeo, kartUV, KART } from './Bitki.js';

const OBEK = 48, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Düzlemlerle kesilmiş, yüzü pürüzlü kaya. */
function kayaGeo(tohum, ayr, bas = 0.72) {
  const r = tohumluRastgele(tohum), g = mergeVertices(new THREE.IcosahedronGeometry(1, ayr).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, K = Array.from({ length: 15 }, () => { const y = r() * 2 - 1, a = r() * 6.283, k = Math.sqrt(1 - y * y); return [Math.cos(a) * k, y, Math.sin(a) * k, 0.55 + r() * 0.34]; }), f = r() * 9;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (const [a, b, c, u] of K) { const t = x * a + y * b + z * c - u; if (t > 0) { x -= a * t * 0.95; y -= b * t * 0.95; z -= c * t * 0.95; } } const n = ayr > 1 ? 1 + Math.sin(x * 7 + f) * Math.sin(y * 8 + f * 2) * Math.sin(z * 6.4) * 0.07 + Math.sin(x * 17 + z * 13 + f) * Math.sin(y * 15) * 0.022 : 1; p.setXYZ(i, x * n, y * n * bas, z * n); }
  g.computeVertexNormals(); return g;
}
let kMal = null;
/** Haritadaki bütün kayaların ortak malzemesi. */
export function kayaMalzemesi(U) {
  if (kMal) return kMal; const m = kMal = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uZr = U.uZr; s.uniforms.uZk = U.uZk;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKp, vKn, vKy;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ mat4 kM = modelMatrix * instanceMatrix; vKp = (kM * vec4(position, 1.)).xyz; vKn = mat3(kM) * normal; float kO = length(instanceMatrix[0].xyz); vKy = vec3((mat3(kM) * position).y / kO, kO, instanceColor.r); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uZr, uZk; varying vec3 vKp, vKn, vKy; vec3 kEg; float kOrt;')
      .replace('#include <map_fragment>', /* glsl */`
        { vec3 n = normalize(vKn), a = pow(abs(n), vec3(5.)); a /= a.x + a.y + a.z; float o = vKy.y > .5 ? .36 : .9; vec3 q = vKp * o + vKy.z * 3.7; vec4 c = vec4(0.), k = vec4(0.); kEg = vec3(0.);
          vec2 dx, dy; vec3 qx = dFdx(q), qy = dFdy(q);
          if (a.x > .08) { c += textureGrad(uZr, vec3(q.zy, 3.), qx.zy, qy.zy) * a.x; k = textureGrad(uZk, vec3(q.zy, 3.), qx.zy, qy.zy); kEg += vec3(0., k.y * 2. - 1., k.x * 2. - 1.) * a.x; kOrt += k.z * a.x; }
          if (a.y > .08) { c += textureGrad(uZr, vec3(q.xz, 3.), qx.xz, qy.xz) * a.y; k = textureGrad(uZk, vec3(q.xz, 3.), qx.xz, qy.xz); kEg += vec3(k.x * 2. - 1., 0., k.y * 2. - 1.) * a.y; kOrt += k.z * a.y; }
          if (a.z > .08) { c += textureGrad(uZr, vec3(q.xy, 3.), qx.xy, qy.xy) * a.z; k = textureGrad(uZk, vec3(q.xy, 3.), qx.xy, qy.xy); kEg += vec3(k.xy * 2. - 1., 0.) * a.z; kOrt += k.z * a.z; }
          c /= max(a.x * step(.08, a.x) + a.y * step(.08, a.y) + a.z * step(.08, a.z), .01); vec3 r = c.rgb * c.rgb * mix(vec3(1.25, 1.20, 1.10), vec3(1.55, 1.48, 1.36), fract(vKy.z * 7.3));
          float yos = smoothstep(.45, .85, n.y + (c.a - .5) * .8) * step(.4, fract(vKy.z * 13.)) * step(.35, vKy.y); r = mix(r, vec3(.080, .092, .038) * (.6 + c.a), yos * .55);
          float dip = smoothstep(.02, -.42, vKy.x + (c.a - .5) * .35); r = mix(r, vec3(.120, .086, .055) * (.7 + c.a * .6), dip * .75); kOrt *= mix(1., .62, dip); diffuseColor.rgb = r; }`)
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(kEg, 0.)).xyz * 1.1);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= kOrt; reflectedLight.directDiffuse *= mix(1., kOrt, .5);');
  };
  m.customProgramCacheKey = () => 'yol-kaya'; return m;
}

export class YolKenari {
  /** @param bos (x,z,r) → orası boş mu */
  constructor(arazi, camur, bos) {
    this.A = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'yol-kenari'; this.obek = []; this.carpisanlar = []; this.siperler = []; const r = tohumluRastgele(40417), yog = kistir(Number(ayarlar.al('bitkiYogunlugu') ?? 0.6), 0, 1.4), L = { kaya: [], tas: [], ot: [] }, k = ayarlar.sade ? 0.62 : 1;
    const koy = (tur, x, z, o, don = r() * 6.283, oy = 1, yat = 0) => { const y = camur.yukseklik(x, z) ?? arazi.yukseklik(x, z); L[tur].push({ x, y, z, o, oy, don, yat, no: (r() * 3) | 0, t: r() }); return y; };
    for (const Y of camur.yollar) {
      const n = Y.Q.length, dag = Y.G > 3.2;
      for (let i = 4; i < n - 4; i++) for (const s of [-1, 1]) {
        const [qx, qz] = Y.Q[i], [nx, nz] = Y.N[i], at = (u) => [qx + nx * u * s + (r() - 0.5) * 0.4, qz + nz * u * s + (r() - 0.5) * 0.4];
        if (dag && r() < 0.050) { const o = 0.32 + r() * r() * 1.15, [x, z] = at(Y.G + 0.35 + o * 0.8 + r() * 1.8); if (bos(x, z, o + 0.2)) { this._kaya(koy, x, z, o, r); /* dibine dökülmüş taşlar */ for (let q = 0; q < 5 * k; q++) { const a = r() * 6.283, u = o * (0.8 + r() * 0.7); koy('tas', x + Math.cos(a) * u, z + Math.sin(a) * u, 0.05 + r() * 0.13); } } }
        if (r() < 0.62 * k) { const [x, z] = at(Y.G - 0.55 + r() * r() * 2.2); if (bos(x, z, 0.1)) koy('tas', x, z, 0.022 + r() * r() * 0.12); } if (r() < 0.10) { const [x, z] = at(r() * Y.G * 0.8); koy('tas', x, z, 0.018 + r() * 0.04); }
        for (let q = 0; q < 3; q++) if (r() < (0.22 + yog * 0.55) * (dag ? 1 : 0.6)) { const [x, z] = at(Y.G - 0.25 + r() * r() * 3.4); if (bos(x, z, 0.15)) koy('ot', x, z, 0.55 + r() * 0.75, undefined, 0.75 + r() * 0.7); }
      }
    }
    /* yamaç: iri kayalar, diplerinde döküntü */
    const m = Math.round(210 * (0.5 + yog * 0.6)); for (let i = 0; i < m; i++) { const z = -352 + r() * 132, x = (r() * 2 - 1) * 282, g = camur.yeri(x, z); if (g || !bos(x, z, 2.4)) continue; const e = arazi.egim(x, z); if (e < 0.03 || e > 0.55) continue; const o = 0.5 + r() * r() * 2.4; this._kaya(koy, x, z, o, r); for (let q = 0; q < 4 * k; q++) { const a = r() * 6.283, u = o * (0.9 + r()); koy('tas', x + Math.cos(a) * u, z + Math.sin(a) * u, 0.07 + r() * 0.2); } }
    this._kur(L);
  }
  _kaya(koy, x, z, o, r) {
    const y = koy('kaya', x, z, o, r() * 6.283, 0.75 + r() * 0.5, (r() - 0.5) * 0.5); if (o > 0.5) { const w = o * 0.72, b = new THREE.Box3(V(x - w, y - 0.6, z - w), V(x + w, y + o * 0.55, z + w)); this.carpisanlar.push(b); this.siperler.push({ konum: V(x, y, z), yuksek: o * 0.6 }); }
  }
  _kur(L) {
    const U = this.A.uni, mK = kayaMalzemesi(U), mO = bitkiMalzemesi({ esnek: 0.42 }), du = kartUV(KART.YESIL)[0] - kartUV(KART.KURU)[0], once = mO.onBeforeCompile; mO.onBeforeCompile = (s) => { once(s); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.x += step(.5, fract(instanceMatrix[3].x * 3.7 + instanceMatrix[3].z * 2.3)) * ${du.toFixed(6)};`); }; mO.customProgramCacheKey = () => 'yol-ot';
    const G = { kaya: [kayaGeo(3, 3), kayaGeo(17, 3), kayaGeo(29, 3)], tas: [kayaGeo(41, 1, 0.62), kayaGeo(53, 1, 0.62), kayaGeo(61, 1, 0.62)], ot: [otGeo()] }, UZ = ayarlar.sade ? { kaya: 210, tas: 34, ot: 46 } : { kaya: 320, tas: 62, ot: 80 };
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (const tur of ['kaya', 'tas', 'ot']) {
      const O = new Map(); for (const a of L[tur]) { const no = tur === 'ot' ? 0 : a.no, k = `${Math.floor(a.x / OBEK)},${Math.floor(a.z / OBEK)},${no}`; let l = O.get(k); if (!l) O.set(k, l = []); l.push(a); }
      for (const [k, l] of O) {
        const g = G[tur][Number(k.split(',')[2])], n = new THREE.InstancedMesh(g, tur === 'ot' ? mO : mK, l.length); let x = 0, z = 0;
        l.forEach((a, i) => { x += a.x; z += a.z; q.setFromEuler(e.set(a.yat, a.don, a.yat * 0.6)); const alt = tur === 'kaya' ? a.o * 0.20 : tur === 'tas' ? a.o * 0.22 : 0; n.setMatrixAt(i, M.compose(V(a.x, a.y + (tur === 'ot' ? -0.02 : alt - a.o * 0.08), a.z), q, V(a.o, a.o * a.oy, a.o))); n.setColorAt(i, tur === 'ot' ? c.setScalar(0.62 + a.t * 0.34) : c.setRGB(a.t, a.t, a.t)); });
        n.castShadow = tur === 'kaya'; n.userData.golgeKorumali = tur === 'kaya'; n.receiveShadow = true; n.raycast = () => {}; n.name = 'yol-' + tur; if (tur === 'ot') n.userData.mermiGecirir = true; n.computeBoundingSphere(); n.visible = false; this.nesne.add(n); this.obek.push({ n, x: x / l.length, z: z / l.length, u: (UZ[tur] + OBEK * 0.5) ** 2 });
      }
    }
    this.sayi = { kaya: L.kaya.length, tas: L.tas.length, ot: L.ot.length };
  }
  guncelle(k) { if (!k) return; for (const o of this.obek) o.n.visible = (o.x - k.x) ** 2 + (o.z - k.z) ** 2 < o.u; }
}

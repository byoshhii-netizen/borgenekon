/* ============================================================
   CamurYol.js — DAĞ GEÇİDİNİN VE KÖY YOLUNUN ÇAMURU

   Yol artık boyanmış bir şerit değil, gerçekten çökmüş zemindir.
   Tek bir yükseklik işlevi (kesit) hem çizilen ağı hem de
   tekerleğin bastığı yeri verir: araç oluğa oturur, tümsekte
   yatar, çukurda burnunu eğer.

     kesit   ortası kabarık sırt, iki derin tekerlek oluğu, oluğun
             iki yanında sıkışıp taşmış dudak, irili ufaklı çukur
     su      çukurun dibi su çizgisinin altındaysa birikinti olur;
             yüzeyi düzdür, göğü ve güneşi yansıtır
     diş     oluğun dibinde lastiğin zikzak izi, kabartma olarak

   Ağ, oluk çevresinde sık, kenarda seyrektir; uzakta dörtte bire
   iner. Telefonda oluk durur, köşe sayısı yarılanır.
   ============================================================ */
import * as THREE from 'three';
import { ARAZI_BOLME } from './Terrain.js';
import { ayarlar } from '../core/Settings.js';
import { kistir } from '../core/Utils.js';

const yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hs = (i, k) => { let h = (i * 374761393 + k * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Değer gürültüsü: [-1, 1]. */
export const gur = (x, z = 0) => { const i = Math.floor(x), k = Math.floor(z); let a = x - i, b = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return ((hs(i, k) * (1 - a) + hs(i + 1, k) * a) * (1 - b) + (hs(i, k + 1) * (1 - a) + hs(i + 1, k + 1) * a) * b) * 2 - 1; };

/** Göğün yansıması: ayrı doku yok, pusun ve göğün o anki renginden kurulur. Çamur, boya ve su ortak kullanır. */
export const GOK_YANSIMA = /* glsl */`
#ifndef BORG_YANSIMA
#define BORG_YANSIMA
#ifdef USE_FOG
vec3 gokYansi( vec3 r, float puruz ){
  vec3 y = ( vec4( r, 0. ) * viewMatrix ).xyz; float h = max( y.y, 0. );
  vec3 ufuk = mix( fogColor, uAtmos[ 2 ].rgb, .16 ), g = mix( ufuk * 1.10, uAtmos[ 2 ].rgb * 1.12 + fogColor * .16, pow( h, .52 ) );
  /* bulut: iki ölçekli yumuşak küme */
  vec2 b = y.xz / ( h + .16 ) * .9; float k = sin( b.x * 1.7 + sin( b.y * 1.3 ) * 1.1 ) * sin( b.y * 1.9 + sin( b.x * 1.1 + 2. ) ) * .5 + sin( b.x * 4.1 + b.y * 2.3 ) * .16; g = mix( g, fogColor * 1.35 + uAtmos[ 1 ].rgb * .30, smoothstep( .02, .55, k ) * .55 * smoothstep( .03, .2, h ) );
  g = mix( g, fogColor * vec3( .30, .29, .25 ), smoothstep( .10 + puruz * .1, .0, y.y ) );            /* ufuktaki tepeler */
  float s = max( dot( y, uAtmos[ 0 ].xyz ), 0. ), kes = mix( 900., 26., puruz ); return g + uAtmos[ 1 ].rgb * ( pow( s, kes ) * mix( 9., 1.6, puruz ) + pow( s, 9. ) * .20 );
}
#else
vec3 gokYansi( vec3 r, float puruz ){ return vec3( .5 ); }
#endif
#endif`;

const PARCA = 18;                                     // metre: bir ağ parçası
const OLUK = [-0.56, -0.44, -0.34, -0.25, -0.16, -0.05, 0.05, 0.16, 0.25, 0.34, 0.44, 0.56];

export class CamurYol {
  /** @param {{P:number[][], gen:number, su?:number}[]} yollar orta çizgiler */
  constructor(arazi, yollar) {
    this.A = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'camur-yol'; this.yollar = []; this.hucre = new Map(); this.parcalar = [];
    for (const y of yollar) this._cizgi(y);
    this.malzeme = this._malzeme(); for (const y of this.yollar) this._ag(y); this.agUcgen = this.parcalar.reduce((t, p) => t + p.g[0].index.count / 3, 0);
  }

  /* ---------------- orta çizgi ---------------- */
  _cizgi({ P, gen, su = 1 }) {
    /* köşeler yuvarlatılır, yarım metrede bir örnek alınır */
    const e = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), L = e.getLength(), n = Math.max(4, Math.round(L / 0.5)); e.arcLengthDivisions = n * 2; const Q = e.getSpacedPoints(n).map((p) => [p.x, p.z]);
    const y = { Q, G: gen / 2, L, n, su, no: this.yollar.length, N: null, serit: gen > 6.4 ? [-1.72, 1.72] : [0] }; y.N = Q.map((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n, i + 1)], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / u, (b[0] - a[0]) / u]; });
    this.yollar.push(y); Q.forEach((q, i) => { const a = Math.floor(q[0] / 4), b = Math.floor(q[1] / 4); for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) { const h = (a + j) * 4096 + b + k; let l = this.hucre.get(h); if (!l) this.hucre.set(h, l = []); if (l.length < 2 || l[l.length - 2] !== y || l[l.length - 1] !== i) l.push(y, i); } });
  }
  /** Noktanın yola göre yeri: {y: yol, s: yol boyu, u: orta çizgiden sapma}. Yolda değilse null. */
  yeri(x, z) {
    const l = this.hucre.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)); if (!l) return null; let en = null, ei = 0, m = 1e9;
    for (let k = 0; k < l.length; k += 2) { const q = l[k].Q[l[k + 1]], d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < m) { m = d; en = l[k]; ei = l[k + 1]; } }
    if (m > (en.G + 0.6) ** 2) return null; const q = en.Q[ei], N = en.N[ei], u = (x - q[0]) * N[0] + (z - q[1]) * N[1], t = (x - q[0]) * N[1] - (z - q[1]) * N[0]; if (Math.abs(u) > en.G) return null; const o = this._o ??= {}; o.y = en; o.s = ei * en.L / en.n + t; o.u = u; if (o.s < 0 || o.s > en.L) return null; return o;
  }

  /* ---------------- kesit ---------------- */
  /** @returns zemin kotuna eklenen yükseklik; this.d: en yakın oluğun eksenine uzaklık, this.su: suyun derinliği */
  kesit(y, s, u) {
    const a = Math.abs(u), n0 = y.no * 7, sk = y.serit.length > 1 ? 0.8 : 1; let d = 9, oluk = 0, dudak = 0;
    for (const c of y.serit) for (const w of [-0.93, 0.93]) {
      const q = u - c - w - this._sal(y, s, c, w) * sk, m = Math.abs(q); if (m < d) d = m; if (m > 0.95) continue;
      /* her oluğun derinliği ve eni kendi yolunca değişir; yer yer dolup kaybolur */
      const g = 0.095 + 0.105 * gur(s * 0.11 + c * 5, w * 3 + n0) + 0.045 * gur(s * 0.55, w + c + n0), en = 0.30 + 0.09 * gur(s * 0.21 + 7, w * 5 + c); oluk = Math.max(oluk, yum(en, en * 0.42, m) * Math.max(0.018, g));
      dudak = Math.max(dudak, Math.exp(-(((m - en - 0.10) / 0.13) ** 2)) * Math.max(0, 0.040 + 0.060 * gur(s * 0.8 + w * 9, c + n0) + 0.03 * gur(s * 2.3, w * 4)));
    }
    this.d = d; const uc = yum(0, 3.5, s) * yum(0, 3.5, y.L - s), kn = 0.35 * gur(s * 0.4, n0 + Math.sign(u) * 3), kenar = 1 - yum(y.G - 1.45 + kn, y.G - 0.05, a), taban = 0.185 + 0.050 * gur(s * 0.27, u * 0.6) + 0.034 * gur(s * 1.1 + 9, u * 1.3) + 0.016 * gur(s * 2.9, u * 3.1);
    /* çukur: yolun eni boyunca lekeler hâlinde, suyun toplandığı yer */ const ck = yum(0.10, 0.62, gur(s * 0.115 + 31, u * 0.34 + y.no * 5) + 0.22 * gur(s * 0.5, u)) * 0.105;
    let h = Math.max(0.03, taban - oluk - ck + dudak * Math.max(0, 1 - ck * 7)); const suK = 0.028 + 0.086 * yum(0.02, 0.62, gur(s * 0.083 + 3, u * 0.10 + y.no + 2)) * y.su - 0.030 * (1 - y.su); this.su = Math.max(0, suK - h) * kenar * uc; this.suKot = suK * kenar * uc - 0.035 * (1 - kenar * uc);
    return h * kenar * uc - 0.035 * (1 - kenar * uc);
  }
  /** Oluğun yana salınımı: iki teker birlikte gezer, biraz da ayrı. */
  _sal(y, s, c, w) { const n = y.no * 7 + c; return gur(s * 0.045, n + 3) * 0.27 + gur(s * 0.017, n + 9) * 0.22 + gur(s * 0.12, n + w * 4) * 0.07; }
  /** Fizik için: yoldaysa eklenen yükseklik, değilse 0. */
  ek(x, z) { const o = this.yeri(x, z); return o ? this.kesit(o.y, o.s, o.u) : 0; }
  /** Zemin kotu: arazi ağının üstüne kesit. */
  yukseklik(x, z) { const o = this.yeri(x, z); if (!o) return null; const y = this.kesit(o.y, o.s, o.u); return this._taban(x, z) + y; }
  /** 0 kuru … 1 su: lastiğin fışkırttığı çamurun miktarı buradan gelir. */
  islaklik(x, z) { const o = this.yeri(x, z); if (!o) return 0; this.kesit(o.y, o.s, o.u); return kistir(0.45 + (this.d < 0.3 ? 0.25 : 0) + this.su * 9, 0, 1); }

  /** Çizilen arazi ağının kotu (üç metrelik kare, iki üçgen). */
  _taban(x, z) {
    const A = this.A, s = A.boyut / ARAZI_BOLME, i = Math.floor((x + A.boyut / 2) / s), k = Math.floor((z + A.boyut / 2) / s), K = this._kose ??= new Map(), h = (a, b) => { const n = (i + a) * 8192 + k + b + 4096; let v = K.get(n); if (v === undefined) K.set(n, v = A.yukseklikHam((i + a) * s - A.boyut / 2, (k + b) * s - A.boyut / 2)); return v; };
    const u = (x + A.boyut / 2) / s - i, v = (z + A.boyut / 2) / s - k, a = h(0, 0), b = h(1, 0), c = h(0, 1), d = h(1, 1); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }

  /* ---------------- ağ ---------------- */
  _ag(y) {
    const say = Math.max(1, Math.round(y.L / PARCA)), sade = ayarlar.sade;
    for (let p = 0; p < say; p++) {
      const s0 = y.L * p / say, s1 = y.L * (p + 1) / say, o = y.Q[Math.round((s0 + s1) / 2 / y.L * y.n)], bx = o[0], bz = o[1], by = this._taban(bx, bz);
      const kur = (ds, seyrek) => {
        const nq = Math.max(2, Math.round((s1 - s0) / ds)), V = [], N = [], Y = [], I = []; let m = 0;
        for (let q = 0; q <= nq; q++) {
          const s = s0 + (s1 - s0) * q / nq, fi = Math.min(y.n - 1e-4, s / y.L * y.n), i = Math.floor(fi), t = fi - i, qx = y.Q[i][0] + (y.Q[i + 1][0] - y.Q[i][0]) * t, qz = y.Q[i][1] + (y.Q[i + 1][1] - y.Q[i][1]) * t; let nx = y.N[i][0] + (y.N[i + 1][0] - y.N[i][0]) * t, nz = y.N[i][1] + (y.N[i + 1][1] - y.N[i][1]) * t; const nl = Math.hypot(nx, nz); nx /= nl; nz /= nl;
          /* enine örnekler: oluklar sık, arası seyrek */
          const sk = y.serit.length > 1 ? 0.8 : 1, U = [-y.G, -y.G + 0.45, -y.G + 0.85]; for (const c of y.serit) for (const w of [-0.93, 0.93]) for (const e of seyrek ? [-0.48, -0.17, 0.17, 0.48] : OLUK) U.push(c + w + this._sal(y, s, c, w) * sk + e); for (const c of y.serit) U.push(c - 0.18, c + 0.18); if (y.serit.length > 1) U.push(-0.12, 0.12); U.push(y.G - 0.85, y.G - 0.45, y.G); U.sort((a, b) => a - b); m = U.length;
          for (const u0 of U) { const u = kistir(u0, -y.G, y.G), x = qx + nx * u, z = qz + nz * u, h = this.kesit(y, s, u), d = this.d, su = this.su, sy = this.suKot, h1 = this.kesit(y, s + 0.12, u) - this.kesit(y, s - 0.12, u), h2 = this.kesit(y, s, u + 0.045) - this.kesit(y, s, u - 0.045), a = this.A.normal(x, z, _n), gs = h1 / 0.24, gu = h2 / 0.09, tx = nz, tz = -nx;
            V.push(x - bx, this._taban(x, z) + (su > 0 ? sy : h) - by, z - bz); const w = 1 - yum(0, 0.012, su), ax = a.x / a.y - (gs * tx + gu * nx) * w, az = a.z / a.y - (gs * tz + gu * nz) * w, l = Math.hypot(ax, 1, az); N.push(ax / l, 1 / l, az / l); Y.push(d, s, su, y.G - Math.abs(u)); }
        }
        for (let q = 0; q < nq; q++) for (let k = 0; k + 1 < m; k++) { const a = q * m + k; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
        /* sarım: yüz yukarı baksın */ const e1 = new THREE.Vector3(V[3] - V[0], V[4] - V[1], V[5] - V[2]), e2 = new THREE.Vector3(V[m * 3] - V[0], V[m * 3 + 1] - V[1], V[m * 3 + 2] - V[2]); if (e1.cross(e2).y < 0) for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]];
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aYol', new THREE.Float32BufferAttribute(Y, 4)); g.setIndex(I); g.computeBoundingSphere(); return g;
      };
      const g = [kur(sade ? 0.75 : 0.42, false), kur(2.2, true)], n = new THREE.Mesh(g[1], this.malzeme); n.position.set(bx, by, bz); n.receiveShadow = true; n.castShadow = false; n.raycast = () => {}; n.name = 'camur'; n.matrixAutoUpdate = false; n.updateMatrix(); this.nesne.add(n); this.parcalar.push({ n, g, x: bx, z: bz });
    }
  }
  guncelle(k) { if (!k) return; const u = ayarlar.sade ? 1500 : 3600; for (const p of this.parcalar) { const m = (p.x - k.x) ** 2 + (p.z - k.z) ** 2, g = p.g[m < u ? 0 : 1]; if (p.n.geometry !== g) p.n.geometry = g; p.n.visible = m < 230000; } }

  /* ---------------- malzeme ---------------- */
  _malzeme() {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }), uni = this.uni = { uZr: this.A.uni.uZr, uZk: this.A.uni.uZk, uGur: this.A.uni.uGur, uYagis: { value: 0 }, uZ: { value: 0 } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aYol; varying vec4 vYol; varying vec3 vCy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYol = aYol; vCy = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
          precision highp sampler2DArray; uniform sampler2DArray uZr, uZk; uniform sampler2D uGur; uniform float uYagis, uZ; varying vec4 vYol; varying vec3 vCy;
          vec2 cEg; float cIslak, cSu, cOrt, cUz;
          float cn(vec2 p){ return textureLod(uGur, p * (1. / 64.), 0.).r; }
          /* lastik dişi: ortada zikzak, iki yanda omuz takozu. Yükseklik 0-1. */
          float dis(vec2 q){ float a = abs(q.x); if (a > .185) return 0.; float t = q.y * 6.4 + a * 5.2, k = abs(fract(t) - .5) * 2., o = abs(fract(q.y * 6.4 + a * 1.4) - .5) * 2.;
            float ic = smoothstep(.30, .52, k) * smoothstep(.115, .100, a) * smoothstep(.010, .024, a), om = smoothstep(.34, .56, o) * smoothstep(.118, .130, a) * smoothstep(.185, .165, a); return max(ic, om); }`)
        .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GOK_YANSIMA)
        .replace('#include <map_fragment>', /* glsl */`
          cUz = length(vViewPosition); vec2 p = vCy.xz; float l1 = cn(p * .31), l2 = cn(p * 1.7 + 11.), l3 = cn(p * 6.1 + 3.);
          /* kenar düz kesilmez: gürültüyle araziye dağılır */
          if (vYol.w < .10 + l2 * .62 + l3 * .26 - .1) discard;
          vec2 u1 = p * .46, dx = dFdx(u1), dy = dFdy(u1); vec4 c1 = textureGrad(uZr, vec3(u1, 5.), dx, dy), c2 = textureGrad(uZr, vec3(u1, 0.), dx, dy); c1.rgb *= c1.rgb; c2.rgb *= c2.rgb;
          vec2 u2 = mat2(.8, .6, -.6, .8) * p * .083; vec4 cg = texture(uZr, vec3(u2, 5.)); cg.rgb *= cg.rgb;
          cSu = smoothstep(.0008, .012, vYol.z); float dip = smoothstep(.34, .10, abs(vYol.x)), kuru = smoothstep(.40, .70, l1 * .62 + (1. - dip) * .30 + l2 * .22 - uYagis * .5) * smoothstep(1.9, .5, vYol.w - (1. - dip) * .55);
          vec3 r = mix(c1.rgb * 1.10, cg.rgb * 1.15, .42 * smoothstep(5., 40., cUz)); r = mix(r, c2.rgb * vec3(1.30, 1.25, 1.15), kuru * .85); r *= .82 + l1 * .42;
          cIslak = clamp((1. - kuru) * (.42 + dip * .34 + (.5 - c1.a) * .7 + (l2 - .5) * .5) + uYagis * .45 + smoothstep(.0, .004, vYol.z) * .6, 0., 1.);
          vec4 n1 = textureGrad(uZk, vec3(u1, 5.), dx, dy); float ya = clamp((46. - cUz) * .06, 0., 1.); cEg = (n1.xy * 2. - 1.) * ya * 1.15; cOrt = mix(1., n1.z, ya);
          /* diş izi: oluğun tabanında, iki lastik enince; eskisi yer yer silinmiş */
          float di = smoothstep(26., 12., cUz) * smoothstep(.20, .42, cn(p * .8 + 40.) + .10) * (1. - cSu);
          if (di > .01 && abs(vYol.x) < .2) { vec2 q = vec2(vYol.x, vYol.y), e = vec2(.006, 0.); float h0 = dis(q), hx = dis(q + e.xy) - dis(q - e.xy), hy = dis(q + e.yx) - dis(q - e.yx); vec2 dX = dFdx(q), dY = dFdy(q), wX = dFdx(p), wY = dFdy(p); float dt = wX.x * wY.y - wX.y * wY.x; dt = abs(dt) < 1e-9 ? 1e-9 : dt;
            vec2 gu = vec2(dX.x * wY.y - dY.x * wX.y, dY.x * wX.x - dX.x * wY.x) / dt, gs = vec2(dX.y * wY.y - dY.y * wX.y, dY.y * wX.x - dX.y * wY.x) / dt; cEg -= (gu * hx + gs * hy) * .62 * di; cOrt *= 1. - .42 * di * (1. - h0); r *= 1. - .22 * di * (1. - h0); cIslak = min(1., cIslak + .18 * di * (1. - h0)); }
          r *= 1. - cIslak * .46;
          /* su: bulanık, dibi görünür kıyıda */
          r = mix(r, mix(vec3(.060, .043, .027), vec3(.030, .024, .017), smoothstep(.0, .07, vYol.z)), cSu * .92); cEg *= 1. - cSu * .985; cOrt = mix(cOrt, 1., cSu);
          if (cSu > .01) { vec2 w = p * 3.1; cEg += (vec2(cn(w + uZ * .9), cn(w.yx + 17. - uZ * .8)) - .5) * .035 * cSu; if (uYagis > .02) for (int i = 0; i < 2; i++) { vec2 g = p * (3.4 + float(i) * 1.7) + float(i) * 7.3, c = floor(g); float t = fract(uZ * 1.3 + cn(c * 3.7) * 9.), d = length(fract(g) - .5); cEg += normalize(fract(g) - .5 + 1e-4) * sin((d - t * .5) * 60.) * smoothstep(.07, .0, abs(d - t * .5)) * (1. - t) * .35 * uYagis; } }
          diffuseColor.rgb = r;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.95, .46, cIslak), .07, cSu);')
        .replace('#include <normal_fragment_maps>', '{ vec3 nx = (viewMatrix * vec4(1., 0., 0., 0.)).xyz, nz = (viewMatrix * vec4(0., 0., 1., 0.)).xyz; normal = normalize(normal + nx * cEg.x + nz * cEg.y); }')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= cOrt; reflectedLight.directDiffuse *= mix(1., cOrt, .5) * (1. - cSu * .55);')
        .replace('#include <opaque_fragment>', /* glsl */`{ vec3 v = normalize(vViewPosition); float nv = clamp(dot(normal, v), 0., 1.), f = .02 + .98 * pow(1. - nv, 5.); vec3 y = reflect(-v, normal); float pz = mix(.62 - cIslak * .30, .0, cSu);
            outgoingLight = mix(outgoingLight, gokYansi(y, pz), clamp(mix(f * cIslak * cIslak * .62 + cIslak * .035, f * 1.05 + .045, cSu), 0., 1.) * mix(1., cOrt, .8)); }
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'camur-yol'; return m;
  }
}
const _n = new THREE.Vector3();

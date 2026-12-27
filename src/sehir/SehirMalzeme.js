/* ============================================================
   SehirMalzeme.js — BÜYÜK ŞEHRİN CEPHESİ VE ZEMİNİ

   Şehirde on binlerce yapı var; her pencereyi ağ olarak kurmak
   hiçbir ekran kartının kaldıracağı iş değil. Cephe pikselde
   kurulur: pencere duvara gerçekten gömülüdür (bakış açısıyla
   kenarı görünür), camın ardında derinliği olan bir oda, perde ve
   gece yanan ışık vardır. Sıva kiri, denizlik altı akıntısı, kat
   silmesi, dükkân vitrini, kepenk aynı yerde çizilir.

   Yıkım: her yapının hasarı küçük bir dokudadır. Cam kırılır, is
   ve dökülmüş sıva yayılır; çökünce gövde köşe köşe yere iner.
   ============================================================ */
import * as THREE from 'three';
import { ORTAM, GOK_YANSIMA, ISLAK_GLSL } from '../core/Ortam.js';
import { YAPI_UNI } from '../world/YapiMalzeme.js';

/** Yüzey numaraları (aE.w). */
export const YZ = { DUVAR: 0, SAGIR: 1, DUKKAN: 2, DUZDAM: 3, KIREMIT: 4, BETON: 5, METAL: 6, KORKULUK: 7, TENTE: 8, KURSUN: 9, TAS: 10, GUNES: 11, KAPI: 12 };
/** Cephe biçimi (aE.x). */
export const CEPHE = { DAIRE: 0, EV: 1, TICARI: 2, SANAYI: 3, RESMI: 4, TAS: 5, PANEL: 6, TUGLA: 7, UFAK: 9 };
export const HASAR_EN = 256;

const COKME = /* glsl */`
  { float eI = aE.z; ivec2 eK = ivec2(int(mod(eI, ${HASAR_EN}.)), int(eI / ${HASAR_EN}.)); vec4 eH = texelFetch(uHasar, eK, 0); vHs = eH.r; vCk = eH.g;
    if (eH.g > .001) { float t = eH.g, h = max(aD.y, 0.); vec3 r = fract(sin(vec3(dot(floor(position.xz * .3), vec2(12.9, 78.2)), dot(floor(position.xz * .3), vec2(39.3, 11.1)), floor(position.y * .3) * 7.1)) * 43758.5) - .5;
      float in2 = min(h, (t * t) * (h + 3.) * (1. + r.y * .35)); transformed.y -= in2 + step(.985, t) * 60.; transformed.xz += (r.xz * 1.6 + (eH.ba - .5) * 9.) * t * min(1., h * .12); } }`;

const hasarYok = () => { const d = new THREE.DataTexture(new Uint8Array(HASAR_EN * 4), HASAR_EN, 1); d.needsUpdate = true; return d; };

/* ------------------------------------------------------------ */
const CEPHE_GLSL = /* glsl */`
uniform float uGece; uniform sampler2D uHasar; varying vec4 vD; flat varying vec4 vE; flat varying vec2 vF; varying vec3 vYer, vNd; varying float vHs, vCk; float cPar; vec3 cIsik; float cCam;
float ch(vec2 p){ p = fract(p * vec2(123.34, 456.21) + .1); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 sivaRengi(float t, float bi){
  float a = fract(t * 7.31), b = fract(t * 23.7);
  if (bi == 6.) return a < .3 ? vec3(.46, .45, .42) : a < .5 ? vec3(.50, .44, .33) : a < .66 ? vec3(.36, .42, .46) : a < .82 ? vec3(.52, .50, .46) : vec3(.44, .35, .30);
  if (bi == 7.) return a < .6 ? vec3(.40, .20, .13) : vec3(.48, .38, .26);
  if (bi == 3.) return a < .4 ? vec3(.42, .44, .45) : a < .7 ? vec3(.24, .33, .40) : vec3(.48, .45, .38);
  if (bi == 5.) return vec3(.50, .46, .38);
  vec3 c = a < .20 ? vec3(.62, .57, .46) : a < .38 ? vec3(.66, .64, .59) : a < .50 ? vec3(.64, .49, .34) : a < .60 ? vec3(.60, .42, .33) : a < .70 ? vec3(.44, .50, .50) : a < .80 ? vec3(.62, .55, .32) : a < .90 ? vec3(.47, .46, .43) : vec3(.52, .56, .44);
  return c * (.86 + b * .24); }
/* odanın içi: bakış ışını dört duvarlı küçük odada nereye değer */
vec3 oda(vec2 p, vec3 rd, vec2 b, float der, float no, float isik){
  /* tam yatay bakışta bölme patlamasın */ rd.xy = mix(rd.xy, vec2(1e-4), vec2(lessThan(abs(rd.xy), vec2(1e-4)))); vec3 o = vec3(p, 0.), t3 = (vec3(sign(rd.xy) * b, der) - o) / rd; float t = min(min(t3.x, t3.y), t3.z); vec3 h = o + rd * t; float r = fract(no * 13.7);
  vec3 du = r < .4 ? vec3(.52, .47, .38) : r < .7 ? vec3(.44, .47, .46) : vec3(.55, .43, .35), c = t == t3.z ? du : t == t3.y ? (rd.y < 0. ? vec3(.26, .18, .12) : vec3(.62)) : du * .82;
  /* eşya: arka duvarda dolap, koltuk, tablo gölgeleri */ if (t == t3.z) { vec2 q = h.xy / b; float m = fract(no * 31.); c = mix(c, vec3(.17, .12, .08), step(abs(q.x - (m - .5)), .34) * step(q.y, -.18 + fract(no * 5.) * .6)); c = mix(c, vec3(.30, .32, .30), step(abs(q.x + .5 - m), .13) * step(abs(q.y - .34), .14)); }
  float za = 1. - h.z / der * .45; return clamp(c * za, 0., 1.) * mix(.085 + .10 * (1. - h.z / der), .95, isik); }
void cephe(inout vec3 renk, inout vec3 nrm){
  float bi = floor(vE.x + .5), kat = floor(vE.y), kpu = fract(vE.y), yz = floor(vE.w + .5), t = vF.y, u = vD.x, v = yz > 2.5 ? vD.z : vD.y, L = vF.x; cPar = 0.; cIsik = vec3(0.); cCam = 0.;
  vec2 fw = vec2(fwidth(u), fwidth(v)); float pix = max(fw.x, fw.y), uz = length(vViewPosition);
  float g1 = on(vec2(u, v) * .9 + t * 91.), g2 = on(vec2(u * 6., v * .35) + t * 37.), g3 = on(vec2(u, v) * 11. + 3.), g4 = on(vec2(u + t * 60., v) * .16);
  if (yz < 2.5) {
    vec3 si = sivaRengi(t, bi); float kh = bi == 3. ? 40. : 3.; vec3 c = si;
    if (bi == 7. || (bi == 5. && false)) { vec2 q = vec2(u / .25, v / .075); q.x += mod(floor(q.y), 2.) * .5; vec2 f = fract(q); float de = step(.06, f.x) * step(.14, f.y); float yk = smoothstep(.055, .018, pix); c *= mix(.90, mix(.62, .82 + ch(floor(q)) * .36, de), yk); }
    if (bi == 6.) { /* panel derzleri */ vec2 q = vec2(mod(u, 3.2), mod(v, 3.)), d = min(q, vec2(3.2, 3.) - q); float ge = max(.02, pix * .6); c *= 1. - .42 * smoothstep(ge * 1.6, ge * .6, min(d.x, d.y)) * smoothstep(.35, .06, pix); c *= .94 + ch(floor(vec2(u / 3.2, v / 3.)) + t) * .12; }
    if (bi == 3.) c *= .90 + .14 * sin(u * 21.) * smoothstep(.12, .03, pix);
    if (bi == 5.) { vec2 q = vec2(u / .9, v / .42); q.x += mod(floor(q.y), 2.) * .5; vec2 f = fract(q); c *= mix(.95, .80 + ch(floor(q)) * .30, smoothstep(.2, .05, pix)) * (1. - .3 * smoothstep(.2, .05, pix) * (1. - step(.03, f.x) * step(.06, f.y))); }
    c *= .82 + g1 * .20 + g3 * .16 * smoothstep(.10, .02, pix);
    /* dipteki sıçrama ve üstten inen kir */ c *= mix(vec3(1.), vec3(.56, .52, .46), smoothstep(1.5, .0, v + g1 * .8) * .7); c *= 1. - smoothstep(.54, .86, g2) * .22 * smoothstep(-1., 3., v); c *= .84 + .26 * g4;
    float H = kat * 3. + .5; bool zem = v < .0;
    if (zem) c = mix(c, vec3(.30, .28, .25) * (.8 + g1 * .4), .8);
    else if (yz == 2. && v < 3.1) {
      /* dükkân: vitrin, tabela, kepenk */
      float n = max(1., floor(L / 4.4 + .5)), bw = L / n, b = floor(u / bw), fu = (fract(u / bw) - .5) * bw, r = ch(vec2(b, t * 97.)), r2 = ch(vec2(b + 7., t * 53.)); vec3 tab = r2 < .25 ? vec3(.42, .05, .04) : r2 < .45 ? vec3(.05, .13, .30) : r2 < .6 ? vec3(.04, .22, .12) : r2 < .75 ? vec3(.55, .38, .05) : r2 < .9 ? vec3(.62, .60, .56) : vec3(.06);
      vec3 rd = normalize(vYer - cameraPosition), T = normalize(vec3(vNd.z, 0., -vNd.x)); vec3 lo = vec3(dot(rd, T), rd.y, max(.05, -dot(rd, vNd)));
      if (v > 2.45) { c = tab * (.75 + g3 * .3); /* harfe benzeyen kabartı: gerçek bir marka değil */ float yz2 = step(abs(v - 2.77), .15) * step(abs(fu), bw * .30) * step(.42, ch(floor(vec2(u / .16, v / .10)) + b)) * smoothstep(.12, .03, pix); c = mix(c, r2 < .75 ? vec3(.8, .78, .7) : vec3(.12, .10, .3), yz2); cIsik = c * uGece * step(.45, r) * .55; if (v > 3.02) c = si * .6; }
      else if (abs(fu) > bw * .5 - .16) c = si * .78;
      else if (r < .26) { c = vec3(.34, .35, .35) * (.78 + .22 * sin(v * 78.) * smoothstep(.05, .012, pix)) * (.8 + g1 * .3); cPar = .12; }
      else { vec2 p = vec2(fu, v - 1.3), q = p + lo.xy / lo.z * .18; if (abs(q.x) > bw * .5 - .18 || q.y > 1.12 || q.y < -1.05) c = si * .5; else { float ce = min(bw * .5 - .18 - abs(q.x), min(1.12 - q.y, q.y + 1.05)), or = abs(fract((q.x + bw) / 1.45) - .5) * 1.45; if (ce < .06 || or < .025) c = vec3(.13); else { float is = uGece * step(.35, r); c = oda(q, lo, vec2(bw * .5, 1.5), 5., r * 3.1, max(is, .10)) * mix(1.25, 1., is); cIsik = c * is * 1.1; cCam = 1.; cPar = 1.; if (vHs > .25) { cCam = 0.; c *= .4; cIsik *= 0.; } } } }
    }
    else if (yz != 1. && v < H - .35) {
      float bw0 = bi == 6. ? 3.2 : bi == 2. ? 2.2 : bi == 3. ? 6. : bi == 4. ? 2.9 : bi == 5. ? 4.2 : 3.1, n = floor(L / bw0 + (bi == 6. ? .15 : .5));
      if (n > 0. && L > 1.9) {
        float bw = L / n, b = floor(u / bw), f = floor(v / kh), id = ch(vec2(b + f * 17., t * 131.)), sut = ch(vec2(b, t * 71.)); vec2 p = vec2((fract(u / bw) - .5) * bw, v - f * kh - 1.55), hs = vec2(.62, .68);
        if (bi == 0.) { hs = sut < .30 ? vec2(.38, .50) : sut < .70 ? vec2(.80, .70) : vec2(1.02, .70); if (sut > .9) hs = vec2(.26, .28); } else if (bi == 1.) hs = sut < .4 ? vec2(.45, .55) : vec2(.62, .60); else if (bi == 2.) hs = vec2(bw * .5 - .07, 1.12); else if (bi == 3.) { hs = vec2(2.1, .55); p.y = v - 4.6; } else if (bi == 4.) hs = vec2(1.12, .82); else if (bi == 5.) { hs = vec2(.62, 1.7); p.y = v - 3.4; } else if (bi == 6.) hs = sut < .34 ? vec2(.52, .70) : sut < .72 ? vec2(.76, .70) : vec2(1.25, .95); else if (bi == 7.) hs = vec2(.62, .74); else if (bi == 9.) hs = vec2(0.);
        hs.x = min(hs.x, bw * .5 - .06); bool var = !(bi == 5. && (v > 6. || v < 1.)) && !(bi == 3. && ch(vec2(b, t)) < .35) && hs.x > .05;
        /* kat silmesi */ if (bi != 3. && bi != 5. && bi != 7. && fract(t * 5.) < .55) { float s = abs(v - f * kh - .04); c *= 1. - .16 * smoothstep(max(.05, pix), .0, s - .06) * smoothstep(.5, .1, pix); if (fract(t * 11.) < .5) c = mix(c, si * 1.16, step(s, .10) * smoothstep(.4, .08, pix)); }
        /* denizliğin altındaki akıntı */ float al = step(abs(p.x), hs.x + .05) * smoothstep(-hs.y - 1.2, -hs.y, p.y) * step(p.y, -hs.y); if (var) c *= 1. - al * smoothstep(.35, .75, on(vec2(u * 9., v * .5) + t * 11.)) * .34;
        float d = max(abs(p.x) - hs.x, abs(p.y) - hs.y); float yak = smoothstep(.55, .16, pix);
        float kpx = kpu > .02 ? abs(u - (kpu - .05) / .9 * L) : 9.; if (v < 2.9 && kpx < bw * .5 + .2) { var = false; if (kpx < .62 && v < 2.28) { float ce = min(.62 - kpx, 2.28 - v); vec3 kr = fract(t * 29.) < .5 ? vec3(.16, .085, .045) : vec3(.12, .13, .14); c = ce < .07 ? kr * .6 : v > 1.05 && abs(kpx - .28) < .19 && v < 2.0 ? vec3(.05, .07, .08) + vec3(.7, .5, .25) * uGece * .6 : kr * (.8 + g1 * .3); if (v > 1.05 && v < 2.0 && abs(kpx - .28) < .19) { cCam = .6; cPar = 1.; } } }
        if (var) {
          float is = uGece * step(id, bi == 2. || bi == 4. || bi == 3. ? .16 : .40) * step(vHs, .2);
          vec3 uzR = mix(si, mix(vec3(.10, .13, .15), vec3(.9, .62, .30) * 1.1, is), 4. * hs.x * hs.y / (bw * kh) * .9);
          if (yak > .01 && d < .07) {
            vec3 cw = c, rd = normalize(vYer - cameraPosition), T = normalize(vec3(vNd.z, 0., -vNd.x)), lo = vec3(dot(rd, T), rd.y, max(.05, -dot(rd, vNd)));
            if (d > 0.) { cw = p.y < -hs.y ? vec3(.58, .56, .52) * (.8 + g1 * .3) : (bi == 0. || bi == 1.) && fract(t * 3.) < .4 ? si * 1.18 : c * .94; }
            else {
              float de = bi == 2. ? .06 : .17; vec2 q = p + lo.xy / lo.z * de; float ic = max(abs(q.x) - hs.x, abs(q.y) - hs.y);
              if (ic > 0.) cw = si * (q.y > hs.y ? .34 : q.y < -hs.y ? .95 : .58);
              else { float cer = bi == 2. ? .035 : .06, orta = hs.x > .95 ? min(abs(q.x - hs.x * .36), abs(q.x + hs.x * .36)) : hs.x > .5 ? abs(q.x) : 1.; bool ahs = bi == 6. || bi == 7. ? id < .35 : bi == 1. && fract(t * 17.) < .4;
                if (vHs > .30 && ch(vec2(b, f) + t) < vHs * 1.3) { /* kırık cam: karanlık boşluk, kenarda dişler */ cw = oda(q, lo, vec2(bw * .5, 1.5), 4., id, 0.) * .5; if (ic > -.10 && fract(atan(q.y, q.x) * 5. + on(q * 30.) * 2.) < .35) { cw = vec3(.18, .22, .22); } }
                else if (ic > -cer || orta < .032) cw = (ahs ? vec3(.22, .12, .06) : bi == 2. ? vec3(.10, .11, .12) : vec3(.70, .70, .68)) * (.82 + g1 * .2);
                else { cw = oda(q, lo, vec2(bw * .5, 1.45), 3.8, id, is); /* perde, tül, güneşlik */ float pe = fract(id * 91.); vec2 z = q + lo.xy / lo.z * .16; float kv = .80 + .20 * sin(z.x * 44. + sin(z.x * 9.) * 2.); if (bi != 2.) { vec3 pr = pe < .3 ? vec3(.62, .58, .50) : pe < .5 ? vec3(.40, .28, .22) : pe < .62 ? vec3(.26, .32, .36) : vec3(.60); float kap = pe < .62 ? step(hs.x * (fract(id * 47.) * 1.1 - .1), abs(z.x)) : pe < .86 ? .55 : step(hs.y * (fract(id * 29.) * 2. - 1.), z.y); cw = mix(cw, pr * kv * mix(.30, 1.0, is), kap); }
                  cIsik = cw * is * vec3(1.35, 1.02, .66) * 1.25; cCam = 1.; cPar = 1.; } } }
            float k = smoothstep(pix, -pix, d - .055); c = mix(uzR, mix(c, cw, k), yak); cCam *= k * yak; cIsik *= k * yak; cIsik += uzR * is * (1. - yak) * .5 * 0.;
          } else if (yak < .99) { c = mix(uzR * (.92 + g1 * .16), c, yak); cIsik = vec3(.85, .56, .26) * is * (1. - yak) * 4. * hs.x * hs.y / (bw * kh) * .7; }
        }
      }
    }
    if (vHs > .02) { /* hasar: dökülen sıva, tuğla, is */ float n = on(vec2(u, v) * .55 + t * 13.) * .6 + on(vec2(u, v) * 2.7) * .4, k = smoothstep(1. - vHs * .85, 1.03 - vHs * .85, n); vec2 q = vec2(u / .25, v / .10); q.x += mod(floor(q.y), 2.) * .5; vec2 f = fract(q); vec3 tu = vec3(.34, .16, .10) * (.7 + ch(floor(q)) * .5) * mix(.55, 1., step(.07, f.x) * step(.12, f.y)); c = mix(c, tu, k); cCam *= 1. - k; cIsik *= 1. - k; c *= 1. - smoothstep(.35, .8, n + vHs * .3) * vHs * .55; }
    renk = c;
  }
  else if (yz == 3.) { renk = vec3(.24, .23, .215) * (.72 + on(vYer.xz * .45) * .5 + g3 * .1); renk = mix(renk, vec3(.12, .11, .10), smoothstep(.55, .85, on(vYer.xz * .23 + 9.)) * .38); if (fract(t * 9.) < .28) renk *= vec3(1.06, .88, .79); }
  else if (yz == 4.) { vec2 q = vec2(u / .26, v / .34); q.x += mod(floor(q.y), 2.) * .5; float yk = smoothstep(.13, .035, pix), oy = abs(fract(q.x) - .5) * 2.; renk = mix(vec3(.37, .13, .068), vec3(.29, .115, .07), fract(t * 3.7)) * (.74 + ch(floor(q)) * .40 * yk + .20 * (1. - yk)) * mix(.84, .60 + .52 * sqrt(max(0., 1. - oy * oy)) * smoothstep(0., .16, fract(q.y)), yk); renk = mix(renk, vec3(.13, .125, .085), smoothstep(.56, .80, on(vYer.xz * .33)) * .5); }
  else if (yz == 5.) renk = mix(sivaRengi(t, bi), vec3(.46, .44, .41), .55) * (.72 + g1 * .35);
  else if (yz == 6.) { renk = vec3(.52, .53, .52) * (.7 + g1 * .35); }
  else if (yz == 7.) { float cu = abs(fract(u / .115) - .5) * .115, yk = smoothstep(.09, .02, pix); if (v < .90 && v > .06 && cu > .011 && yk > .3) discard; renk = fract(t * 13.) < .5 ? vec3(.10, .105, .11) : vec3(.55); }
  else if (yz == 8.) { float r = fract(t * 19.); vec3 a = r < .3 ? vec3(.45, .06, .05) : r < .55 ? vec3(.05, .20, .12) : r < .8 ? vec3(.07, .14, .32) : vec3(.50, .34, .08); renk = mix(a, vec3(.68, .65, .58), step(.5, fract(u / .6)) * step(.45, fract(r * 7.))) * (.75 + g1 * .3); }
  else if (yz == 9.) renk = vec3(.25, .285, .30) * (.8 + g1 * .3) * (1. - .22 * smoothstep(.46, .5, abs(fract(u / 1.1) - .5)));
  else if (yz == 10.) renk = vec3(.60, .57, .50) * (.78 + g1 * .3);
  else if (yz == 11.) { vec2 q = abs(fract(vec2(u / .95, v / .12)) - .5); renk = mix(vec3(.02, .03, .055), vec3(.3), step(.47, q.x)); cCam = .8; cPar = 1.; }
  else renk = vec3(.20, .13, .08);
  if (uIslak > .01) renk *= 1. - uIslak * .28;
  renk = max(renk, vec3(0.));
}`;

export function cepheMalzemesi(moloz = false) {
  const uni = { uHasar: { value: hasarYok() } }, m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ORTAM, uni, { uGece: YAPI_UNI.uGece });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uHasar; attribute vec4 aD, aE; varying vec4 vD; flat varying vec4 vE; flat varying vec2 vF; varying vec3 vYer, vNd; varying float vHs, vCk;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = aD; vE = aE; vF = aD.zw; vNd = normal; vYer = position;' + COKME);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + ISLAK_GLSL + CEPHE_GLSL).replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GOK_YANSIMA)
      .replace('#include <color_fragment>', 'vec3 cN = vec3(0.); cephe(diffuseColor.rgb, cN);' + (moloz ? ' diffuseColor.rgb *= vec3(.62, .58, .53) * (.62 + on(vYer.xz * 1.7 + vYer.y) * .75); cIsik *= 0.; cCam = 0.;' : ''))
      .replace('#include <opaque_fragment>', /* glsl */`
        outgoingLight += cIsik;
        if (cCam > .01) { vec3 v = normalize(vViewPosition), n = normalize(normal + (viewMatrix * vec4(on(vYer.xz * .7 + vYer.y * .31) - .5, on(vec2(vYer.x + vYer.z, vYer.y) * .5) - .5, 0., 0.)).xyz * .035); float f = .045 + .955 * pow(1. - clamp(dot(n, v), 0., 1.), 5.); outgoingLight = mix(outgoingLight, gokYansi(reflect(-v, n), .02), min(.85, f + .10) * cCam); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sehir-cephe' + (moloz ? 'm' : ''); m.userData.uni = uni; m.side = THREE.FrontSide;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uHasar; attribute vec4 aD, aE; float vHs, vCk;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + COKME); }; d.customProgramCacheKey = () => 'sehir-golge'; m.userData.derinlik = d;
  return m;
}

/* ------------------------------------------------------------
   ZEMİN: karonun iki boyalı haritası vardır.
     uB1  r asfalt  g kaldırım (yarımken beton saha)  b yol boyası
     uB2  r yeşil   g su                              b kum/toprak yol
   Harita bulanıktır, kenar burada keskinleştirilir: uzaktan da
   yakından da bordür net durur.
   ------------------------------------------------------------ */
export function zeminMalzemesi(zr) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }), uni = { uZr: zr, uB1: { value: null }, uB2: { value: null }, uKr: { value: new THREE.Vector4(0, 0, 256, 1024) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ORTAM, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vYer, vNd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYer = position; vNd = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uZr; uniform sampler2D uB1, uB2; uniform vec4 uKr; varying vec3 vYer, vNd; float zSu, zNem; vec2 zE;\n' + ISLAK_GLSL)
      .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GOK_YANSIMA)
      .replace('#include <color_fragment>', /* glsl */`
        vec2 p = vYer.xz, u1 = (p - uKr.xy) / uKr.z; float zu = length(vViewPosition), px = max(length(dFdx(p)), length(dFdy(p)));
        vec4 b1 = texture2D(uB1, u1), b2 = texture2D(uB2, u1); float m = uKr.z / uKr.w, kes = clamp(m * .55 / max(px, m * .15), .0, 3.2);        /* haritanın pikseli kaç ekran pikseli */
        #define KS(x, e) clamp((x - e) * (1. + kes) + e, 0., 1.)
        float a = on(p * .031), b = on(p * .11 + 9.), c = on(p * .47 + 31.), d = on(p * 2.3), ka = on(p * 9.7), le = a * .5 + b * .33 + c * .17;
        float asf = KS(b1.r, .5), kal = KS(smoothstep(.55, .95, b1.g), .5) * (1. - asf), bet = smoothstep(.18, .42, b1.g) * (1. - asf) * (1. - kal), boy = KS(b1.b, .45) * asf, yes = KS(b2.r, .5), su = KS(b2.g, .5), kum = max(KS(b2.b, .5), smoothstep(1.05, .55, vYer.y) * (1. - asf));
        /* taban: bahçe toprağı ve ot */ vec2 uv = p * .42, uq = mat2(.8, .6, -.6, .8) * p * .067; float uz = smoothstep(9., 50., zu); vec2 dx = dFdx(p), dy = dFdy(p);
        #define KATMAN(i) mix(textureGrad(uZr, vec3(uv, i), dx * .42, dy * .42).rgb, textureGrad(uZr, vec3(uq, i), dx * .067, dy * .067).rgb, uz)
        float gy = clamp(smoothstep(.22, .50, le + (b - .5) * .3) * .92 + yes, 0., 1.), kuru = smoothstep(.56, .78, c * .5 + a * .5) * (.75 - yes * .5);
        vec3 z0 = KATMAN(0.), z1 = KATMAN(2.), z2 = KATMAN(1.); vec3 z = mix(z0 * z0, mix(z1 * z1, z2 * z2, kuru), gy) * vec3(1.42, 1.36, 1.24); z *= (.80 + le * .42) * mix(vec3(.86, .80, .74), vec3(.74, .86, .66), gy);
        float dik = 1. - normalize(vNd).y; if (dik > .12) { vec3 k = KATMAN(3.); z = mix(z, k * k * 1.3, smoothstep(.12, .24, dik + (c - .5) * .1) * (1. - max(kal, bet))); }
        z = mix(z, vec3(.52, .435, .30) * (.80 + d * .16 + ka * .22 + b * .12), kum); 
        vec3 bt = vec3(.285, .275, .25) * (.70 + b * .28 + d * .20 + ka * .14); { vec2 q = abs(fract(p / 4.) - .5) * 4.; bt *= 1. - .35 * smoothstep(1.97, 1.99, max(q.x, q.y)) * smoothstep(.12, .03, px); } z = mix(z, bt, bet * .85);
        /* kaldırım: kilit taşı, kirli derz, bordür */
        { vec2 q = p / vec2(.20, .10); q.x += mod(floor(q.y), 2.) * .5; vec2 f = fract(q); float yk = smoothstep(.055, .015, px), h = fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 43758.5); vec3 k = vec3(.335, .318, .29) * (.84 + b * .22 + d * .12); k = mix(k, k * vec3(1.10, .90, .82), step(.62, a)); k *= mix(.90, mix(.62, .86 + h * .22, step(.07, f.x) * step(.11, f.y)), yk); k = mix(k, vec3(.16, .15, .13), smoothstep(.62, .80, c) * .35); z = mix(z, k, kal); }
        /* bordür taşı */ float br = smoothstep(.10, .34, b1.r) * smoothstep(.62, .42, b1.r) * step(.4, b1.g + b1.r) * smoothstep(.55, .14, px); z = mix(z, vec3(.44, .43, .40) * (.8 + d * .3), br * .75 * step(uKr.w, 2000.) * step(500., uKr.w));
        /* asfalt: agrega, yama, çatlak, tekerlek izi */
        { vec3 s = vec3(.082, .082, .083) * (.80 + b * .26 + d * .14); s *= 1. + (ka - .5) * .55 * smoothstep(.10, .02, px); s = mix(s, s * .66, smoothstep(.60, .63, a * .6 + b * .4) * .8); float ct = abs(on(p * .9 + vec2(on(p * 3.1), on(p.yx * 3.1 + 7.)) * 1.5) - .5); s *= 1. - .42 * smoothstep(.022, .004, ct) * smoothstep(.09, .02, px) * smoothstep(.56, .66, on(p * .21 + 13.)); s = mix(s, vec3(.055), smoothstep(.76, .88, on(p * .83 + 5.)) * .22); z = mix(z, s, asf); }
        z = mix(z, vec3(.60, .59, .55) * (.75 + d * .3), boy * smoothstep(.20, .44, ka * .5 + c * .5 + .12));
        z = mix(z, vec3(.030, .050, .048), su); zE = vec2(on(p * 1.7) - .5, on(p.yx * 1.7 + 9.) - .5) * .16 * smoothstep(40., 8., zu) * (1. - asf * .6); zSu = su; zNem = 0.;
        if (uIslak > .01) { zNem = uIslak * mix(.55, 1., max(asf, kal)); z *= 1. - zNem * .42; if (uBirik > .01 && zu < 110.) { float q = birikinti(p) * smoothstep(110., 70., zu) * smoothstep(.02, .006, dik) * mix(.35, 1., asf); zSu = max(zSu, q); z = mix(z, vec3(.03, .03, .028), q * .7); } }
        if (zSu > .01) zE = suDalga(p, uYagisG);
        diffuseColor.rgb = z;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(zE.x, 0., zE.y, 0.)).xyz);')
      .replace('#include <opaque_fragment>', /* glsl */`{ float q = max(zSu, zNem * .55 * max(asf, kal * .6)); if (q > .02) { vec3 v = normalize(vViewPosition); float f = .02 + .98 * pow(1. - clamp(dot(normal, v), 0., 1.), 5.); outgoingLight = mix(outgoingLight, gokYansi(reflect(-v, normal), zSu > .3 ? .02 : .28), f * q); } }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sehir-zemin'; m.userData.uni = uni; return m;
}

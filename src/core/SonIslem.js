/* ============================================================
   SonIslem.js — GÖRÜNTÜNÜN SON HÂLİ

   Sıra:
     1. Dünya, derinliğiyle birlikte ara hedefe çizilir.
     2. Yarım çözünürlükte KÖŞE GÖLGESİ (GTAO: ufuk açısından
        hesaplanan ortam kapanması): kaya dibi, tekerlek arası,
        ot içi, saçak altı kararır; nesneler yere basar.
     3. Silah katmanı üste çizilir (köşe gölgesinden etkilenmez).
     4. Çeyrek çözünürlükten başlayan PARLAMA zinciri: güneş vuran
        metal, lamba, namlu alevi yumuşakça taşar.
     5. Birleştirme: pozlama, ACES film eğrisi, sıcak ışık / soğuk gölge.
     6. Ekran: kenar yumuşatma, KESKİNLEŞTİRME, tanecik, vinyet.

   Dinamik çözünürlük hedefin yalnız bir dilimini kullanır
   (uOran); buradaki her geçiş aynı dilime uyar, hiçbir doku
   oyun sırasında yeniden ayrılmaz.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from './Settings.js';

const VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/* ---------- 2: köşe gölgesi ---------- */
const AO_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform highp sampler2D tDerin;
uniform vec4 uPro;       // izdüşüm: 1/m00, 1/m11, yakın, uzak
uniform vec2 uPik;       // tam çözünürlük pikseli
uniform float uOran;
uniform float uGuc;
float uz(vec2 u){ float d = texture2D(tDerin, u).x; return uPro.z * uPro.w / (uPro.w - d * (uPro.w - uPro.z)); }
vec3 yer(vec2 u, float z){ return vec3((u / uOran * 2.0 - 1.0) * uPro.xy * z, -z); }
void main(){
  /* konum, derinliğin okunduğu pikselin TAM ortasından kurulur: yarım
     piksellik kayma, yandan bakılan duvarda dikey çizgiler yapıyordu */
  vec2 u = (floor(vUv * uOran / uPik) + 0.5) * uPik;
  float z = uz(u);
  if (z > 88.0){ gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0); return; }
  vec3 p = yer(u, z);
  vec2 ex = vec2(uPik.x * 2.0, 0.0), ey = vec2(0.0, uPik.y * 2.0);
  vec3 sag = yer(u + ex, uz(u + ex)) - p, sol = p - yer(u - ex, uz(u - ex));
  vec3 ust = yer(u + ey, uz(u + ey)) - p, alt = p - yer(u - ey, uz(u - ey));
  vec3 n = normalize(cross(abs(sag.z) < abs(sol.z) ? sag : sol, abs(ust.z) < abs(alt.z) ? ust : alt));
  /* GTAO (Jimenez 2016): her dilimde iki yöne yürünür, en yüksek ufuk
     bulunur; açıklık, normale göre kosinüs ağırlıklı kapalı biçimle
     toplanır. 4x4 tekrarlı dönüşün izini aynı boydaki yumuşatma siler. */
  vec2 g = floor(mod(gl_FragCoord.xy, 4.0));
  float si = mod(g.x * 5.0 + g.y * 11.0 + g.x * g.y * 3.0, 16.0), faz = si / 16.0, js = fract(si * 0.4375 + 0.13);
  vec3 v = normalize(-p); n = dot(n, v) < 0.0 ? -n : n;
  /* yarıçap: yakında 1,1 m; ekranda en çok altıda bir */
  float yc = clamp(1.1 / z / uPro.y * 0.5, 0.008, 0.17), ao = 0.0, top = 0.0;
  for (int i = 0; i < DILIM; i++){
    float a = (float(i) + faz) * 3.14159265 / float(DILIM); vec2 yn = vec2(cos(a), sin(a)), ek = yn * vec2(uPik.x / uPik.y, 1.0);
    vec3 dy = vec3(yn, 0.0), oy = dy - v * dot(dy, v), ax = normalize(cross(oy, v)), pn = n - ax * dot(n, ax); float pl = length(pn), cn = clamp(dot(pn, v) / max(pl, 1e-4), -1.0, 1.0), N = sign(dot(oy, pn)) * acos(cn);
    float h0 = cos(N + 1.5707963), h1 = cos(N - 1.5707963); h0 = -1.0; h1 = -1.0;
    for (int k = 0; k < ADIM; k++){
      float r = (float(k) + js) / float(ADIM); r = r * r * yc + 0.0022; vec2 d = ek * r * uOran;
      for (int q = 0; q < 2; q++){
        vec2 su = u + (q == 0 ? -d : d); su = clamp(su, vec2(0.0), vec2(uOran) - uPik); su = (floor(su / uPik) + 0.5) * uPik;
        vec3 w = yer(su, uz(su)) - p; float m = length(w), c = dot(w / max(m, 1e-4), v) - 0.012 - z * 0.0006; float dus = clamp(1.0 - (m - 0.55) / 0.9, 0.0, 1.0); c = mix(-1.0, c, dus);
        /* ince nesne (ot, tel) arkasını bütünüyle kapatmaz */ if (q == 0) h0 = c > h0 ? c : mix(h0, c, 0.12); else h1 = c > h1 ? c : mix(h1, c, 0.12);
      }
    }
    float t0 = N + max(-acos(clamp(h0, -1.0, 1.0)) - N, -1.5707963), t1 = N + min(acos(clamp(h1, -1.0, 1.0)) - N, 1.5707963);
    float sn = sin(N); ao += pl * 0.25 * ((cn + 2.0 * t0 * sn - cos(2.0 * t0 - N)) + (cn + 2.0 * t1 * sn - cos(2.0 * t1 - N))); top += pl;
  }
  ao = clamp(ao / max(top, 1e-3), 0.0, 1.0); ao = pow(ao, 1.35 * uGuc);
  ao = mix(ao, 1.0, smoothstep(45.0, 88.0, z));
  gl_FragColor = vec4(ao, z / 90.0, 0.0, 1.0);
}`;
/* derinliğe bakan 4x4 kutu: iz silinir, kenar taşmaz */
const AO_YUM = /* glsl */`
precision highp float;
varying vec2 vUv; uniform sampler2D tAo; uniform vec2 uAp; uniform float uOran;
void main(){
  vec2 u = vUv * uOran, m = vec2(uOran) - uAp; vec2 o = texture2D(tAo, u).rg; float t = 0.0, w = 0.0;
  for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++){
    vec2 s = texture2D(tAo, min(u + vec2(float(x), float(y)) * uAp, m)).rg;
    float k = max(0.02, 1.0 - abs(s.g - o.g) / (0.006 + o.g * 0.05)); t += s.r * k; w += k;
  }
  gl_FragColor = vec4(t / w, o.g, 0.0, 1.0);
}`;
const AO_CARP = /* glsl */`
precision mediump float;
varying vec2 vUv; uniform sampler2D tAo; uniform float uOran;
void main(){ float a = texture2D(tAo, vUv * uOran).r; gl_FragColor = vec4(mix(vec3(0.030, 0.034, 0.046), vec3(1.0), a * a * 0.35 + a * 0.65), 1.0); }`;

/* ---------- 4: parlama ---------- */
const PAR_IN = /* glsl */`
precision highp float;
varying vec2 vUv; uniform sampler2D tK; uniform vec2 uP; uniform float uOran; uniform float uIlk; uniform float uPozlama;
vec3 al(vec2 o){ return min(texture2D(tK, clamp(vUv * uOran + o * uP, vec2(0.0), vec2(uOran) - uP)).rgb, vec3(24.0)); }
void main(){
  vec3 c = al(vec2(0.0)) * 0.25 + (al(vec2(-1.0, -1.0)) + al(vec2(1.0, -1.0)) + al(vec2(-1.0, 1.0)) + al(vec2(1.0, 1.0))) * 0.125
         + (al(vec2(-2.0, 0.0)) + al(vec2(2.0, 0.0)) + al(vec2(0.0, -2.0)) + al(vec2(0.0, 2.0))) * 0.0625;
  if (uIlk > 0.5){ float L = max(c.r, max(c.g, c.b)) * uPozlama; c *= smoothstep(0.95, 3.0, L); }
  gl_FragColor = vec4(c, 1.0);
}`;
const PAR_CIK = /* glsl */`
precision mediump float;
varying vec2 vUv; uniform sampler2D tK; uniform vec2 uP; uniform float uOran;
vec3 al(vec2 o){ return texture2D(tK, clamp(vUv * uOran + o * uP, vec2(0.0), vec2(uOran) - uP * 0.5)).rgb; }
void main(){
  gl_FragColor = vec4((al(vec2(-1.0, -1.0)) + al(vec2(1.0, -1.0)) + al(vec2(-1.0, 1.0)) + al(vec2(1.0, 1.0))
    + 2.0 * (al(vec2(-1.0, 0.0)) + al(vec2(1.0, 0.0)) + al(vec2(0.0, -1.0)) + al(vec2(0.0, 1.0))) + 4.0 * al(vec2(0.0))) / 16.0, 1.0);
}`;

/* ---------- 5: birleştirme ---------- */
const BIRLESTIR = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tKaynak, tParlama, tHiz; uniform highp sampler2D tDerin; uniform vec2 uPx; uniform float uHiz, uSilah; uniform vec3 uKal, uGama, uKaz; uniform float uDoy;
uniform float uOran, uParlama, uParlaklik, uKontrast, uPozlama, uGece;
/* ACES (Hill'in RRT+ODT yaklaşıklığı): parlak, beyaza yumuşakça varır; gölge derin kalır. */
vec3 aces(vec3 c){
  c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
}
vec3 sRGB(vec3 d){ return mix(d * 12.92, 1.055 * pow(max(d, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), d)); }
void main(){
  vec2 u = vUv * uOran;
  vec3 c = texture2D(tKaynak, u).rgb;
  /* hareket bulanıklığı: kameranın yolu boyunca örnekler; eldeki silah ve araç içi keskin kalır */
  if (uHiz > 0.5){ vec2 h = texture2D(tHiz, u).xy * uOran; float l = length(h / uPx); if (l > 1.4 && (uSilah < 0.5 || texture2D(tDerin, u).x > 0.99999)){ float js = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))), w = 1.0;
      for (int i = 0; i < 5; i++){ vec2 q = clamp(u + h * ((float(i) + js) / 5.0 - 0.5), uPx, vec2(uOran) - uPx); float k = uSilah > 0.5 && textureLod(tDerin, q, 0.0).x < 0.99999 ? 0.0 : 1.0; c += textureLod(tKaynak, q, 0.0).rgb * k; w += k; } c /= w; } }
  c += texture2D(tParlama, u).rgb * uParlama;
  c *= uPozlama * uParlaklik;
  /* ışık sıcak, gölge soğuk: film eğrisinden ÖNCE, sahne ışığında ayrılır */
  float L = dot(c, vec3(0.2126, 0.7152, 0.0722)), is = smoothstep(0.10, 0.95, L), gl = 1.0 - smoothstep(0.0, 0.26, L), gd = 1.0 - uGece * 0.7;
  c *= mix(vec3(1.0), vec3(0.865, 0.985, 1.215), gl * 0.80 * gd);
  c *= mix(vec3(1.0), vec3(1.085, 1.005, 0.865), is * 0.85 * gd);
  c = aces(c * (1.46 + uGece * 1.5));
  L = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(L), c, mix(1.0, 0.74, uGece));
  c = sRGB(c);
  /* renk ayarı: gölge kaldırma, orta ton gaması, tepe kazancı, doygunluk (bkz. renkAyari) */
  c = pow(max(c * uKaz + uKal * (1.0 - c), vec3(0.0)), uGama); { float g = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(g), c, uDoy); }
  c = (c - 0.47) * (uKontrast * 1.07) + 0.47;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

/* ---------- 6: ekran ---------- */
const EKRAN = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tKaynak;
uniform vec2 uPiksel;
uniform vec4 uDurbun; uniform float uOran, uZaman, uTanecik, uVinyet, uFxaa, uKanDurumu, uKeskin, uBaygin, uDamla;
float dh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/* mercekteki damlalar: xy kırılma, z kenar gölgesi. Büyükleri ağırlaşıp aşağı süzülür. */
vec3 damlalar(vec2 p){ vec3 r = vec3(0.); for (int k = 0; k < 3; k++){ float o = k == 0 ? 9. : k == 1 ? 17. : 31.; vec2 q = p * o; float su = floor(q.x); float ak = k == 0 ? uZaman * .10 * (.4 + dh(vec2(su, 3.))) : 0.; q.y += ak + dh(vec2(su, 7.)); vec2 c = floor(q), f = fract(q) - .5; float a = dh(c + float(k) * 31.), om = fract(uZaman * (.05 + .07 * dh(c + 5.)) + dh(c + 9.)); if (a > uDamla * (k == 2 ? .34 : .16)) continue; vec2 m = (vec2(dh(c + 1.), dh(c + 2.)) - .5) * .5; vec2 d = (f - m) * vec2(1., k == 0 ? .74 : .9); float R = (.10 + .13 * dh(c + 4.)) * smoothstep(0., .06, om) * smoothstep(1., .72, om), u = length(d); if (u < R){ float t = u / R; r.xy += -d / max(u, 1e-4) * t * t * .045 / o * 9.; r.z += smoothstep(.55, 1., t) * .5 - smoothstep(.45, .0, length(d - vec2(-.3, .35) * R) / R) * .55; } } return r; }
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 oku(vec2 u){ return texture2D(tKaynak, min(u, vec2(uOran) - uPiksel * 0.5)).rgb; }
void main(){
  vec2 u = min(vUv * uOran, vec2(uOran) - uPiksel);
  /* dürbünden bakan göz tüpün dışını seçemez: orası odak dışı kalır */
  if (uDurbun.z > .01){ vec2 dk = (vUv - uDurbun.xy) * vec2(uPiksel.y / uPiksel.x, 1.); if (length(dk) > uDurbun.z){ float js = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) * 6.283, B = uDurbun.w * smoothstep(uDurbun.z * .8, uDurbun.z * 1.5, length(dk)) + .004; vec3 t = vec3(0.); for (int i = 0; i < 18; i++){ float a = js + float(i) * 2.39996, r = sqrt((float(i) + .5) / 18.) * B; t += texture2D(tKaynak, clamp(u + vec2(cos(a) * uPiksel.x / uPiksel.y, sin(a)) * r * uOran, vec2(0.), vec2(uOran) - uPiksel)).rgb; } gl_FragColor = vec4(t / 18. * .80, 1.); return; } }
  #ifdef TOST
  vec3 M = oku(u), N = M, S = M, E = M, W = M;
  #else
  vec3 M = oku(u), N = oku(u + vec2(0.0, uPiksel.y)), S = oku(u - vec2(0.0, uPiksel.y)),
       E = oku(u + vec2(uPiksel.x, 0.0)), W = oku(u - vec2(uPiksel.x, 0.0));
  #endif
  float lM = lum(M), lN = lum(N), lS = lum(S), lE = lum(E), lW = lum(W);
  float mn = min(lM, min(min(lN, lS), min(lE, lW))), mx = max(lM, max(max(lN, lS), max(lE, lW)));
  vec3 dm = vec3(0.); if (uDamla > .01){ dm = damlalar(vUv * vec2(uPiksel.y / uPiksel.x, 1.)); if (dm.x != 0. || dm.y != 0.){ u = clamp(u + dm.xy * uOran, vec2(0.), vec2(uOran) - uPiksel); M = oku(u); N = S = E = W = M; lN = lS = lE = lW = lM = lum(M); mn = mx = lM; } }
  vec3 c = M;
  float fark = mx - mn, esik = max(0.045, mx * 0.11);
  if (uFxaa > 0.5 && fark > esik){
    /* kenar: çapraz yöne göre dört örnekli yumuşatma */
    float lNE = lum(oku(u + uPiksel)), lSW = lum(oku(u - uPiksel)),
          lNW = lum(oku(u + vec2(-uPiksel.x, uPiksel.y))), lSE = lum(oku(u + vec2(uPiksel.x, -uPiksel.y)));
    vec2 d = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
    float az = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
    d = clamp(d / (min(abs(d.x), abs(d.y)) + az), -8.0, 8.0) * uPiksel;
    vec3 A = 0.5 * (oku(u + d * -0.1667) + oku(u + d * 0.1667));
    vec3 B = A * 0.5 + 0.25 * (oku(u - d * 0.5) + oku(u + d * 0.5));
    float lB = lum(B);
    c = (lB < mn || lB > mx) ? A : B;
  } else if (uKeskin > 0.001) {
    /* kenar olmayan yerde doku keskinleştirilir (taşma sınırlı) */
    vec3 k = M + (4.0 * M - N - S - E - W) * uKeskin;
    vec3 en = min(M, min(min(N, S), min(E, W))), cok = max(M, max(max(N, S), max(E, W)));
    c = clamp(k, en - 0.02, cok + 0.02);
  }
  c *= 1. - dm.z * .55;
  if (uBaygin > 0.002){
    /* baygınlık: görüntü ikiye ayrılır, bulanır, rengi çekilir, kenardan kararır */
    vec2 k = vec2(sin(uZaman * 0.9), cos(uZaman * 0.7) * 0.6) * 0.016 * uBaygin, b = uPiksel * 9.0 * uBaygin; vec3 t = oku(u + k) + oku(u - k); for (int i = 0; i < 8; i++){ float a = float(i) * 0.7854; vec2 y = vec2(cos(a), sin(a)); t += oku(u + k * 0.5 + y * b) + oku(u - k * 0.5 + y * b * 2.1); }
    c = mix(c, t / 18.0, min(1.0, uBaygin * 1.4)); c = mix(c, vec3(lum(c)) * vec3(0.96, 0.98, 1.04), uBaygin * 0.72); c *= 1.0 - uBaygin * 0.75 * smoothstep(0.18, 0.75, distance(vUv, vec2(0.5)));
  }
  if (uKanDurumu > 0.001){
    float d = distance(vUv, vec2(0.5)), gri = lum(c);
    c = mix(c, vec3(gri), uKanDurumu * 0.62);
    c = mix(c, vec3(0.34, 0.025, 0.015), uKanDurumu * smoothstep(0.22, 0.78, d) * 0.5);
    float nabiz = 0.5 + 0.5 * sin(uZaman * (5.0 + uKanDurumu * 5.0));
    float kapanma = mix(0.95, 0.20, uKanDurumu) - nabiz * uKanDurumu * 0.1;
    c *= mix(1.0, 1.0 - smoothstep(kapanma * 0.55, kapanma, d), uKanDurumu) * mix(1.0, 0.55, uKanDurumu);
  }
  if (uTanecik > 0.0005){
    float t = fract(sin(dot(floor(vUv * vec2(1920.0, 1080.0)) + fract(uZaman) * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    c += t * uTanecik * (1.0 - lum(c) * 0.6);
  }
  if (uVinyet > 0.001){ float d = distance(vUv, vec2(0.5)) * 1.414; c *= 1.0 - uVinyet * 0.72 * pow(d, 2.6); }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

/** Renk havaları: kal gölgeye eklenen, gama orta ton (1'den küçük açar), kaz parlak ton çarpanı. */
export const RENK_HAVASI = {
  fragman: { kal: [-0.004, 0.002, 0.012], gama: [0.985, 1.0, 1.03], kaz: [1.035, 1.0, 0.955], doy: 1.07, guc: 1 },
  dogal: { kal: [0, 0, 0], gama: [1, 1, 1], kaz: [1, 1, 1], doy: 1, guc: 0.45 },
  soguk: { kal: [-0.004, 0.004, 0.020], gama: [1.05, 1.0, 0.95], kaz: [0.965, 0.995, 1.035], doy: 0.84, guc: 1 },
  sicak: { kal: [0.010, 0.004, -0.004], gama: [0.95, 1.0, 1.06], kaz: [1.06, 1.01, 0.90], doy: 1.05, guc: 1 },
  solgun: { kal: [0.014, 0.014, 0.012], gama: [1.0, 1.0, 1.02], kaz: [0.98, 0.98, 0.95], doy: 0.62, guc: 0.8 }
};
const V = (x, y) => ({ value: new THREE.Vector2(x, y) }), F = (x) => ({ value: x });

export class SonIslem {
  constructor(motor) {
    this.motor = motor; const R = this.R = motor.render;
    const ucuz = R.extensions.has('EXT_color_buffer_float') && THREE.UnsignedInt101111Type
      ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: THREE.HalfFloatType };
    /* 32 bitlik ışık tamponu; derinlik köşe gölgesi için dokudur. */
    this.hedef = new THREE.WebGLRenderTarget(2, 2, { ...ucuz, depthBuffer: true, samples: 0 });
    this.hedef.depthTexture = new THREE.DepthTexture(2, 2, THREE.UnsignedIntType);
    this.hedef.texture.colorSpace = THREE.LinearSRGBColorSpace;
    const yan = (ek = {}) => new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, ...ek });
    this.ao = yan({ format: THREE.RGBAFormat, type: THREE.UnsignedByteType }); this.ao2 = yan({ format: THREE.RGBAFormat, type: THREE.UnsignedByteType });
    this.par = [4, 8, 16, 32].map((b) => ({ b, h: yan(ucuz) }));
    this.ldr = yan({ format: THREE.RGBAFormat, type: THREE.UnsignedByteType });

    const M = (fs, u, ek = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...ek });
    this.oran = F(1); this.poz = F(1);
    this.mAo = M(`#define DILIM ${ayarlar.sade ? 2 : 3}\n#define ADIM ${ayarlar.sade ? 3 : 4}\n` + AO_FS, { tDerin: F(this.hedef.depthTexture), uPro: { value: new THREE.Vector4() }, uPik: V(1, 1), uOran: this.oran, uGuc: F(1) });
    this.mAoY = M(AO_YUM, { tAo: F(this.ao.texture), uAp: V(1, 1), uOran: this.oran });
    this.mAoC = M(AO_CARP, { tAo: F(this.ao2.texture), uOran: this.oran }, { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
    this.mPi = M(PAR_IN, { tK: F(null), uP: V(1, 1), uOran: this.oran, uIlk: F(0), uPozlama: this.poz });
    this.mPc = M(PAR_CIK, { tK: F(null), uP: V(1, 1), uOran: this.oran }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mBir = M(BIRLESTIR, { tKaynak: F(this.hedef.texture), tParlama: F(this.par[0].h.texture), uOran: this.oran, uParlama: F(0.5), uParlaklik: F(1), uKontrast: F(1), uPozlama: this.poz, uGece: F(0), tHiz: F(null), tDerin: F(this.hedef.depthTexture), uPx: V(1, 1), uHiz: F(0), uSilah: F(1), uKal: { value: new THREE.Vector3() }, uGama: { value: new THREE.Vector3(1, 1, 1) }, uKaz: { value: new THREE.Vector3(1, 1, 1) }, uDoy: F(1) });
    this.malzeme = M((ayarlar.tost ? "#define TOST\n" : "") + EKRAN, { tKaynak: F(this.ldr.texture), uPiksel: V(1 / 1920, 1 / 1080), uOran: this.oran, uZaman: F(0), uTanecik: F(0.03), uVinyet: F(0.32), uFxaa: F(1), uKanDurumu: F(0), uBaygin: F(0), uDurbun: { value: new THREE.Vector4(.5, .5, 0., .03) }, uDamla: F(0), uKeskin: F(0.16) });

    this.sahne = new THREE.Scene(); this.kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.dortlu = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.malzeme); this.dortlu.frustumCulled = false; this.sahne.add(this.dortlu);
    this.aoAcik = true; this.parlamaAcik = true; this.kis = 0;       // kis: otomatik kalite kademesi
  }

  boyut(g, y) {
    this.hedef.setSize(g, y); this.ldr.setSize(g, y); for (const h of [this.ao, this.ao2]) h.setSize(Math.ceil(g / 2), Math.ceil(y / 2));
    for (const p of this.par) p.h.setSize(Math.max(2, Math.ceil(g / p.b)), Math.max(2, Math.ceil(y / p.b)));
    this.malzeme.uniforms.uPiksel.value.set(1 / g, 1 / y);
    this.mAo.uniforms.uPik.value.set(1 / g, 1 / y); this.mBir.uniforms.uPx.value.set(1 / g, 1 / y);
    this.mAoY.uniforms.uAp.value.set(1 / this.ao.width, 1 / this.ao.height);
  }

  hizAyarla(d) { const u = this.mBir.uniforms; u.uHiz.value = d ? 1 : 0; if (d) u.tHiz.value = d; }
  /** Renk ayarı: seçilen hava + saatin ve yağmurun kendi tonu. */
  renkAyari(hava, { yagis = 0, gece = 0, alcak = 0 } = {}) {
    const T = RENK_HAVASI[hava] ?? RENK_HAVASI.fragman, u = this.mBir.uniforms, y = yagis * T.guc, a = alcak * T.guc, g = gece * T.guc;
    u.uKal.value.set(T.kal[0] - y * 0.004 + a * 0.004, T.kal[1] + y * 0.002, T.kal[2] + y * 0.010 + g * 0.006);
    u.uGama.value.set(T.gama[0] + y * 0.05 - a * 0.03, T.gama[1] + y * 0.01, T.gama[2] - y * 0.04 + a * 0.05);
    u.uKaz.value.set(T.kaz[0] - y * 0.035 + a * 0.03, T.kaz[1] - y * 0.01, T.kaz[2] + y * 0.02 - a * 0.045); u.uDoy.value = T.doy * (1 - y * 0.20) * (1 + a * 0.06);
    /* SİHA gözcüsü: algılayıcı alacakaranlığın kızılını beyaza çeker */ const q = this.algilayici ?? 0; if (q > 0) { const s = Math.max(gece, alcak * 0.6) * q; u.uKaz.value.set(u.uKaz.value.x * (1 - 0.14 * s), u.uKaz.value.y * (1 + 0.10 * s), u.uKaz.value.z * (1 + 0.16 * s)); u.uDoy.value *= 1 - 0.42 * s; u.uGama.value.multiplyScalar(1 + 0.12 * s); u.uKaz.value.multiplyScalar(1 + 0.16 * s); }
  }

  _dilim(h, tam = false) {
    const o = tam ? 1 : this.oran.value, w = Math.max(2, Math.ceil(h.width * o)), y = Math.max(2, Math.ceil(h.height * o));
    h.viewport.set(0, 0, w, y); h.scissor.set(0, 0, w, y); h.scissorTest = o < 0.999;
  }
  _ciz(mal, h) { this.dortlu.material = mal; this.R.setRenderTarget(h); this.R.render(this.sahne, this.kamera); }

  /** Dünya çizildikten hemen sonra, silahtan önce. */
  koseGolgesi(kamera) {
    if (!this.aoAcik || this.kis > 2) return;
    const e = kamera.projectionMatrix.elements, u = this.mAo.uniforms;
    u.uPro.value.set(1 / e[0], 1 / e[5], kamera.near, kamera.far);
    this._dilim(this.ao);
    this._ciz(this.mAo, this.ao);
    this._dilim(this.ao2); this._ciz(this.mAoY, this.ao2);
    this._ciz(this.mAoC, this.hedef);
  }

  /** Silah da çizildikten sonra: parlama, renk, ekran. */
  bitir(kopya = null) {
    const P = this.par, i = this.mPi.uniforms, c = this.mPc.uniforms;
    const parla = this.parlamaAcik && this.kis < 4;
    this.mBir.uniforms.uParlama.value = parla ? 0.36 : 0;
    if (parla) {
      let kay = this.hedef;
      P.forEach((p, n) => {
        this._dilim(p.h); i.tK.value = kay.texture; i.uP.value.set(1 / kay.width, 1 / kay.height); i.uIlk.value = n ? 0 : 1;
        this._ciz(this.mPi, p.h); kay = p.h;
      });
      for (let n = P.length - 1; n > 0; n--) { c.tK.value = P[n].h.texture; c.uP.value.set(1 / P[n].h.width, 1 / P[n].h.height); this._ciz(this.mPc, P[n - 1].h); }
    }
    this._dilim(this.ldr);
    this._ciz(this.mBir, this.ldr);
    this._ciz(this.malzeme, kopya);
  }

  yikim() { for (const h of [this.hedef, this.ao, this.ao2, this.ldr, ...this.par.map((p) => p.h)]) h.dispose(); }
}

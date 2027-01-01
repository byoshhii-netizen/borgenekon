/* ============================================================
   YapiMalzeme.js — BÜTÜN YAPILARIN ORTAK MALZEMELERİ

   Eskiden her bina kendi sıvasını, ahşabını, demirini, camını
   ayrı malzeme olarak taşıyordu: bir köy evi 15-20 çizim çağrısı,
   kasaba yüzlerce. Artık sıva, taş, ahşap, kiremit... hepsi TEK
   doku dizisinin katmanlarıdır. Hangi katmanın okunacağını köşe
   renginin alfa baytı söyler; koca bir bina tek ağ, tek çağrıdır.

     alfa baytı = katman + 16 × bitim
     bitim: 0 mat · 1 saten (boya, ahşap cila) · 2 metal · 3 parlak

   Dört malzeme bütün yapılara yeter:
     yuzey  opak her şey
     cam    pencere, vitrin, bardak (köşe alfası = saydamlık)
     atlas  yazılı/resimli yüzeyler: tabela, etiket, afiş
     isik   kendi ışıyan yüzeyler: ampul, ekran, floresan
   ============================================================ */

import * as THREE from 'three';
import { yuzeyHam, yuzeyOlcek } from './YapiYuzey.js';
import { kurucuMalzeme } from '../core/Kurucu.js';
import { ayarlar } from '../core/Settings.js';
import { ORTAM, GOK_YANSIMA, ISLAK_GLSL } from '../core/Ortam.js';

const SIRA = ['duz', 'siva', 'tas', 'beton', 'ahsap', 'kiremit', 'sac', 'karo', 'asfalt', 'tugla', 'tahta', 'kumas', 'parke', 'boya', 'yaprak'];
const B = 16;
/** Yüzey adı -> alfa baytı */
export const KATMAN = {
  duz: 0, siva: 1, tas: 2, beton: 3, ahsap: 4, kiremit: 5, sac: 6 + B, karo: 7, asfalt: 8, tugla: 9, tahta: 10, kumas: 11, parke: 12, boya: 13, yaprak: 14,
  saten: 0 + B, metal: 0 + 2 * B, parlak: 0 + 3 * B,
  cila: 4 + B, fayans: 7 + 3 * B, boyaSac: 6 + 2 * B, mermer: 3 + 3 * B
};

/** Gündüz-gece uniformu: pencereler ve dış lambalar buna bakar. */
export const YAPI_UNI = { uGece: { value: 0 } };

function doku(kanal, srgb) {
  const n = ayarlar.dokuCozunurluk >= 512 ? 512 : 256, v = new Uint8Array(n * n * 4 * SIRA.length);
  SIRA.forEach((t, i) => {
    if (t === 'duz') {
      const q = v.subarray(0, n * n * 4);
      if (srgb) q.fill(255); else for (let k = 0; k < q.length; k += 4) { q[k] = q[k + 1] = 128; q[k + 2] = q[k + 3] = 255; }
    } else v.set(yuzeyHam(t, n)[kanal], i * n * n * 4);
  });
  const d = new THREE.DataArrayTexture(v, n, n, SIRA.length);
  d.format = THREE.RGBAFormat; d.type = THREE.UnsignedByteType;
  d.wrapS = d.wrapT = THREE.RepeatWrapping;
  d.magFilter = THREE.LinearFilter; d.minFilter = THREE.LinearMipmapLinearFilter; d.generateMipmaps = true;
  d.anisotropy = Math.min(8, Number(ayarlar.al('anizotropik')) || 2);
  if (srgb) d.colorSpace = THREE.SRGBColorSpace;
  d.needsUpdate = true;
  return d;
}

/* ------------------------------------------------------------
   Yazı / resim atlası: tabelalar, ürün etiketleri, afişler tek
   dokuda. ciz(g, en, boy, tuvalİşlevi) -> [u0, v0, u1, v1]
   ------------------------------------------------------------ */
class Atlas {
  constructor(n = 2048, m = 8192) {
    this.n = n; this.m = m; this.y = 0; this.raflar = []; this.bellek = new Map();
    this.tuval = document.createElement('canvas'); this.tuval.width = n; this.tuval.height = m;
    this.c = this.tuval.getContext('2d');
    this.c.fillStyle = '#777'; this.c.fillRect(0, 0, n, m);
    this.doku = new THREE.CanvasTexture(this.tuval);
    this.doku.colorSpace = THREE.SRGBColorSpace;
    this.doku.anisotropy = Math.min(8, Number(ayarlar.al('anizotropik')) || 2);
  }
  /** Aynı hücreyi yeniden boyar: onu okuyan bütün yüzeyler değişir. */
  yenidenCiz(anahtar, en, boy, isle) { const y = this.yerler?.get(anahtar); if (!y) return false; const { c } = this; c.save(); c.beginPath(); c.rect(y[0], y[1], en, boy); c.clip(); c.translate(...y); isle(c, en, boy); c.restore(); this.doku.needsUpdate = true; return true; }
  ciz(anahtar, en, boy, isle) {
    const v = this.bellek.get(anahtar);
    if (v) return v;
    /* boyuna en yakın rafa yerleştir; yoksa yeni raf aç */
    let R = null;
    for (const r of this.raflar) if (r.h >= boy && r.x + en <= this.n && (!R || r.h < R.h)) R = r;
    if ((!R || R.h > boy * 1.25) && this.y + boy <= this.m) { R = { y: this.y, h: boy, x: 0 }; this.raflar.push(R); this.y += boy; }
    if (!R) { console.warn('[atlas] doldu:', anahtar); return [0, 0, 0.01, 0.01]; }
    const { c, n, m } = this, px = R.x, py = R.y;
    c.save(); c.beginPath(); c.rect(px, py, en, boy); c.clip(); c.translate(px, py);
    isle(c, en, boy);
    c.restore();
    R.x += en;
    const p = 0.75, uv = [(px + p) / n, 1 - (py + boy - p) / m, (px + en - p) / n, 1 - (py + p) / m];
    this.bellek.set(anahtar, uv);
    this.doku.needsUpdate = true; (this.yerler ??= new Map()).set(anahtar, [px, py]);
    return uv;
  }
}

/* ------------------------------------------------------------
   YIPRANMA: pas, kir, dökülen sıva, yosun, yağmur ıslağı

   Ayrı doku yoktur; hepsi dünya konumundan okunan gürültüden
   kurulur, iki duvar birbirinin aynı lekeyi taşımaz. Yalnız dış
   cephe katmanları (sıva, taş, beton, tuğla, sac, ahşap, kiremit)
   yıpranır; evin içi boya katmanıdır, temiz kalır.
     kir      yerden sıçrayan toprak, saçaktan inen kara akıntı
     dökülme  gürültü eşiği maske olur, altından tuğla çıkar
     pas      sac levhada leke, betonda demirin altından inen iz
   ------------------------------------------------------------ */
const YIPRANMA = /* glsl */`
void yipran(inout vec3 r, int k, float u){
  bool ust = vYn.y > .82, dis = k == 1 || k == 2 || k == 3 || k == 9 || k == 6 || k == 4 || k == 10 || k == 5, yer = ust && (k == 8 || k == 3 || k == 7 || k == 12 || k == 2);
  if (u < ${ayarlar.sade ? '60.' : '110.'} && dis && !ust && vYn.y > -.5) {
    float ya = smoothstep(${ayarlar.sade ? '60., 34.' : '110., 70.'}, u), yk = smoothstep(${ayarlar.sade ? '16., 7.' : '30., 14.'}, u), a = abs(vYn.x) > abs(vYn.z) ? vYer.z + vYer.x * .13 : vYer.x + vYer.z * .13, y = vYer.y; vec2 p = vec2(a, y);
    float h = y - araziKot(vYer.xz), b = on(p * .37 + 3.), n1 = on(p * 1.45), n2 = on(p * 5.3 + 7.), n3 = yk > 0. ? on(p * 19. + 2.) : .5, n = b * .42 + n1 * .32 + n2 * .18 + n3 * .08;
    /* akıntı: enine sık, boyuna uzun gürültü */
    float ak = on(vec2(a * 7.1, y * .42)) * .55 + on(vec2(a * 2.3 + 9., y * .19)) * .45, akin = smoothstep(.50, .78, ak + (b - .5) * .34) * smoothstep(-.2, 1.2, h);
    float sic = smoothstep(1.05, .05, h + (n1 - .5) * .9 + (n2 - .5) * .35);
    if (k == 6) {
      /* sac: kenarından, dibinden ve çiziğinden paslanır */
      float ps = smoothstep(.55, .69, n + akin * .13 + sic * .16), cev = smoothstep(.47, .60, n + akin * .13 + sic * .16) * (1. - ps); vec3 pr = mix(vec3(.105, .040, .016), vec3(.300, .118, .040), n3 * .55 + n2 * .45);
      r = mix(r, r * vec3(.80, .62, .46), cev * ya * .8); r = mix(r, pr, ps * ya * .92); yPas = ps * ya; ySe = vec2(n3 - .5, n2 - .5) * .5 * ps * yk; r *= 1. - akin * .22 * ya;
    } else {
      if (k == 1) {
        /* dökülen sıva: eşik keskindir, kıyısında ince gölge; altı tuğla */
        float m = n + sic * .085 - .665, dk = smoothstep(.0, .012, m) * ya; if (m > -.03) { vec3 tg = texture(uDokular, vec3(p * ${(1 / yuzeyOlcek('tugla')).toFixed(5)}, 9.)).rgb * vec3(.40, .20, .135) * (.75 + n2 * .5); /* çölde sıvanın altı kerpiçtir */ if (vYer.x < -330. && vYer.z < 6.) tg = mix(vec3(.225, .155, .090), vec3(.300, .215, .130), on(p * 9.)) * (.72 + .5 * smoothstep(.0, .12, abs(fract(p.y * 6.2) - .5))); r = mix(r, tg, dk); float kn = smoothstep(.022, .0, abs(m + .004)) * yk; r *= 1. - kn * .35; ySe = vec2(on(p * 1.45 + vec2(.02, 0.)) - n1, on(p * 1.45 + vec2(0., .02)) - n1) * 14. * smoothstep(.03, .0, abs(m)) * yk; }
      }
      r *= mix(vec3(1.), vec3(.60, .57, .52), akin * .50 * ya); r *= 1. - (b - .42) * .30 * ya;
      vec3 tp = mix(vec3(.175, .130, .088), vec3(.105, .080, .055), n2); r = mix(r, tp * (.8 + n3 * .4), sic * .62 * ya * (k == 10 ? .5 : 1.));
      /* yosun: gölgede kalan kuzey dibinde */ float ys = smoothstep(.52, .70, n1 * .6 + n2 * .4) * smoothstep(1.7, .1, h) * smoothstep(.1, -.6, vYn.z) * smoothstep(.45, .62, b) * step(-330., vYer.x); r = mix(r, vec3(.070, .088, .030) * (.7 + n3 * .6), ys * .6 * ya);
      /* demir izi: seyrek sütunlarda, bir noktadan aşağı uzar */
      if (k != 4 && k != 10) { float c = floor(a * .85), q = on(vec2(c * 3.7, floor(vYer.x * .11 + vYer.z * .07) * 5.3)), x = fract(a * .85) - .5 + (q - .5) * .5, y0 = 1.3 + fract(q * 37.) * 3.4, s = h - y0; if (q > .62) { float iz = smoothstep(.055 + n2 * .05, .0, abs(x + (on(vec2(c, y * 2.7)) - .5) * .05)) * smoothstep(.04, -.05, s) * smoothstep(-1.5 - q, -.1, s); r = mix(r, vec3(.250, .098, .034), iz * .62 * ya); } }
    }
  } else if (u < 70. && k == 5) { float n = on(vYer.xz * 1.3 + vYer.y) * .5 + on(vYer.xz * 4.7) * .5; r *= 1. - smoothstep(.50, .80, n) * .34; r = mix(r, vec3(.115, .120, .070), smoothstep(.70, .82, n) * .55); }
  else if (yer && u < 90.) { float n = on(vYer.xz * .61) * .5 + on(vYer.xz * 2.9) * .32 + on(vYer.xz * 11.) * .18; r *= 1. - (n - .42) * .46 * smoothstep(90., 40., u); }
  /* ortam gölgesi: yere yakın yüzey, çevresindeki duvarın, çadırın, sandığın dibinde kararır */
  if (u < 130.) { float h = vYer.y - araziKot(vYer.xz); if (h > -1.2 && h < 1.6) { float tm = temas(vYer.xz) * smoothstep(1.6, .1, h) * smoothstep(-1.2, -.2, h); r *= 1. - tm * (ust ? .60 : .40); } if (dis && !ust) r *= mix(.64, 1., smoothstep(-.1, 1.15, h)); }
  if (uIslak > .01 && vYn.y > -.3) {
    float ac = ust ? acikHava(vYer) : acikHava(vYer + vec3(vYn.x, -.3, vYn.z) * .9), w = uIslak * ac * (ust ? 1. : .55); r *= 1. - w * (k == 0 ? .10 : .34); yCam = w * (ust ? .85 : .4);
    if (yer && ac > .5 && uBirik > .01) { ySu = birikinti(vYer.xz) * smoothstep(120., 80., u); r *= 1. - ySu * .42; if (ySu > .02) ySe = suDalga(vYer.xz, smoothstep(.3, .8, uIslak) * uYagisG) * ySu; }
  }
}`;

let ortak = null;
/** Tek kopya malzeme takımı. */
export function yapiMalzemeleri() {
  if (ortak) return ortak;
  const atlas = new Atlas();
  const yuzey = kurucuMalzeme(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0 }));
  /* Gölge haritasına döşemenin ÜST yüzü de yazılsın: yalnız arka
     yüz yazılınca güneş, tavanla duvarın birleştiği yerden içeri
     testere dişi gibi sızıyordu. */
  yuzey.shadowSide = THREE.DoubleSide;
  const uni = {
    uDokular: { value: doku('a', true) }, uKabartma: { value: doku('b', false) },
    uOlcek: { value: SIRA.map((t) => (t === 'duz' ? 1 : 1 / yuzeyOlcek(t))) }
  };
  const once = yuzey.onBeforeCompile;
  yuzey.onBeforeCompile = (s, r) => {
    once.call(yuzey, s, r);
    Object.assign(s.uniforms, uni, ORTAM);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uOlcek[${SIRA.length}];\nvarying vec2 vYU; varying vec3 vYT, vYB, vYer, vYn;`)
      /* doku dünya ölçüsünde giydirilir; çatı yüzünde sıra eğime uyar */
      .replace('#include <uv_vertex>', /* glsl */`#include <uv_vertex>
        { vec3 yP = (modelMatrix * vec4(position, 1.)).xyz, yH = normalize(mat3(modelMatrix) * normal), yN = abs(yH), yT, yB;
          if (yN.y > .62) { bool c = yN.x > yN.z + .08; yT = c ? vec3(0., 0., 1.) : vec3(1., 0., 0.); yB = c ? vec3(sign(-yH.x), 0., 0.) : vec3(0., 0., yN.z > .08 ? sign(-yH.z) : 1.); }
          else { yT = yN.x > yN.z ? vec3(0., 0., 1.) : vec3(1., 0., 0.); yB = vec3(0., 1., 0.); }
          vYer = yP; vYn = yH; int yK = int(color.a * 255. + .5) & 15;
          vYU = vec2(dot(yP, yT), dot(yP, yB)) * uOlcek[yK];
          vYT = (viewMatrix * vec4(yT, 0.)).xyz; vYB = (viewMatrix * vec4(yB, 0.)).xyz; }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uDokular, uKabartma;\nvarying vec2 vYU; varying vec3 vYT, vYB, vYer, vYn; float yCam, ySu, yPas; vec2 ySe;\n' + ISLAK_GLSL + YIPRANMA)
      .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GOK_YANSIMA)
      .replace('#include <map_fragment>', /* glsl */`
        int yA = int(vColor.a * 255. + .5), yK = yA & 15, yF = yA >> 4;
        diffuseColor *= texture(uDokular, vec3(vYU, float(yK)));`)
      .replace('#include <color_fragment>', /* glsl */`diffuseColor.rgb *= vColor.rgb; yCam = 0.; ySu = 0.; yPas = 0.; ySe = vec2(0.);
        #ifndef ARAC
        yipran(diffuseColor.rgb, yK, length(vViewPosition));
        #endif`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = yF == 0 ? .93 : (yF == 1 ? .6 : (yF == 2 ? .42 : .24)); roughnessFactor = mix(mix(roughnessFactor, .95, yPas), .06, ySu); if (yCam > .02) roughnessFactor = min(roughnessFactor, mix(roughnessFactor, .40, yCam));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = (yF == 2 ? .32 : 0.) * (1. - yPas);')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        if (yK > 0 && vViewPosition.z < ${ayarlar.sade ? '14.' : '32.'}) {
          vec2 kb = texture(uKabartma, vec3(vYU, float(yK))).xy * 2. - 1.;
          normal = normalize(normal + (vYT * kb.x + vYB * kb.y) * (yK == 2 ? .42 : .7) * clamp((${ayarlar.sade ? '14.' : '32.'} - vViewPosition.z) * .1, 0., 1.) * (1. - ySu));
        }
        #ifndef ARAC
        normal = normalize(normal + vYT * ySe.x + vYB * ySe.y);
        #endif`)
      .replace('#include <opaque_fragment>', /* glsl */`
        #ifndef ARAC
        if (ySu + yCam > .02) { vec3 v = normalize(vViewPosition); float f = .02 + .98 * pow(1. - clamp(dot(normal, v), 0., 1.), 5.); outgoingLight = mix(outgoingLight, yansit(reflect(-v, normal), mix(.30, 0., ySu), vYer, ySe), clamp(mix((f + .02) * yCam * .85, f + .035, ySu), 0., 1.)); }
        #endif
        #include <opaque_fragment>`);
  };
  yuzey.customProgramCacheKey = () => 'yapi-yuzey';

  /* Cam: köşe alfası saydamlık. Sarıya çalan cam "içeride ışık var"
     demektir; gece kendiliğinden yanar. */
  const cam = kurucuMalzeme(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.12, metalness: 0.3, transparent: true, side: THREE.DoubleSide, depthWrite: false
  }));
  cam.userData.mermiGecirir = true;
  const camOnce = cam.onBeforeCompile;
  cam.onBeforeCompile = (s, r) => {
    camOnce.call(cam, s, r);
    s.uniforms.uGece = YAPI_UNI.uGece;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGece;')
      .replace('#include <color_fragment>', `float yI = max(vColor.r - vColor.b, 0.) * uGece;
        diffuseColor.rgb *= mix(vColor.rgb, vec3(.3, .42, .5), step(.02, vColor.r - vColor.b) * (1. - uGece));
        diffuseColor.a = min(1., vColor.a + yI * .8);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .62, .27) * yI * 1.7;');
  };
  cam.customProgramCacheKey = () => 'yapi-cam';

  const yazi = kurucuMalzeme(new THREE.MeshStandardMaterial({ map: atlas.doku, roughness: 0.86, alphaTest: 0.45 }));
  /* Işıyan yüzey: alfa < 0,5 ise yalnız gece yanar (sokak lambası). */
  const isik = kurucuMalzeme(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const isikOnce = isik.onBeforeCompile;
  isik.onBeforeCompile = (s, r) => {
    isikOnce.call(isik, s, r);
    s.uniforms.uGece = YAPI_UNI.uGece;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGece;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb * (vColor.a < .5 ? mix(.20, 2.2, uGece) : 1.6);');
  };
  isik.customProgramCacheKey = () => 'yapi-isik';
  ortak = { yuzey, cam, atlas: yazi, isik, _atlas: atlas };
  return ortak;
}

/* ------------------------------------------------------------
   Atlas yardımcıları
   ------------------------------------------------------------ */
/** Tabela yazısı. @returns uv dilimi */
export function tabelaUV(metin, { alt = '', zemin = '#23302a', yazi = '#f3e6c0', kenar = '#c9a24a', en = 512, boy = 96, font = '700', sus = '' } = {}) {
  const A = yapiMalzemeleri()._atlas;
  return A.ciz('t|' + metin + alt + zemin + yazi + en + 'x' + boy, en, boy, (c) => {
    const g = c.createLinearGradient(0, 0, 0, boy);
    c.fillStyle = zemin; c.fillRect(0, 0, en, boy);
    g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
    c.fillStyle = g; c.fillRect(0, 0, en, boy);
    if (kenar) { c.strokeStyle = kenar; c.lineWidth = Math.max(2, boy * 0.035); c.strokeRect(boy * 0.06, boy * 0.06, en - boy * 0.12, boy - boy * 0.12); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    let p = boy * (alt ? 0.44 : 0.56);
    do { c.font = `${font} ${p}px "Arial Narrow", Arial, sans-serif`; p *= 0.95; } while (c.measureText(metin).width > en - boy * 0.6 && p > 8);
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText(metin, en / 2 + 2, boy * (alt ? 0.41 : 0.53) + 2);
    c.fillStyle = yazi; c.fillText(metin, en / 2, boy * (alt ? 0.41 : 0.53));
    if (alt) {
      let q = boy * 0.2;
      do { c.font = `600 ${q}px Arial, sans-serif`; q *= 0.95; } while (c.measureText(alt).width > en - boy * 0.6 && q > 6);
      c.fillStyle = kenar || yazi; c.fillText(alt, en / 2, boy * 0.76);
    }
    /* hava yemişlik */
    for (let i = 0; i < en / 14; i++) { c.fillStyle = `rgba(20,14,8,${Math.random() * 0.12})`; c.fillRect(Math.random() * en, Math.random() * boy, Math.random() * 16, Math.random() * 2.4); }
  });
}
/** Serbest çizim. */
export const atlasCiz = (ad, en, boy, f) => yapiMalzemeleri()._atlas.ciz(ad, en, boy, f);

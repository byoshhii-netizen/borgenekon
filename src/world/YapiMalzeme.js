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
  constructor(n = 2048, m = 5120) {
    this.n = n; this.m = m; this.y = 0; this.raflar = []; this.bellek = new Map();
    this.tuval = document.createElement('canvas'); this.tuval.width = n; this.tuval.height = m;
    this.c = this.tuval.getContext('2d');
    this.c.fillStyle = '#777'; this.c.fillRect(0, 0, n, m);
    this.doku = new THREE.CanvasTexture(this.tuval);
    this.doku.colorSpace = THREE.SRGBColorSpace;
    this.doku.anisotropy = Math.min(8, Number(ayarlar.al('anizotropik')) || 2);
  }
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
    this.doku.needsUpdate = true;
    return uv;
  }
}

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
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uOlcek[${SIRA.length}];\nvarying vec2 vYU; varying vec3 vYT, vYB;`)
      /* doku dünya ölçüsünde giydirilir; çatı yüzünde sıra eğime uyar */
      .replace('#include <uv_vertex>', /* glsl */`#include <uv_vertex>
        { vec3 yP = (modelMatrix * vec4(position, 1.)).xyz, yH = normalize(mat3(modelMatrix) * normal), yN = abs(yH), yT, yB;
          if (yN.y > .62) { bool c = yN.x > yN.z + .08; yT = c ? vec3(0., 0., 1.) : vec3(1., 0., 0.); yB = c ? vec3(sign(-yH.x), 0., 0.) : vec3(0., 0., yN.z > .08 ? sign(-yH.z) : 1.); }
          else { yT = yN.x > yN.z ? vec3(0., 0., 1.) : vec3(1., 0., 0.); yB = vec3(0., 1., 0.); }
          int yK = int(color.a * 255. + .5) & 15;
          vYU = vec2(dot(yP, yT), dot(yP, yB)) * uOlcek[yK];
          vYT = (viewMatrix * vec4(yT, 0.)).xyz; vYB = (viewMatrix * vec4(yB, 0.)).xyz; }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uDokular, uKabartma;\nvarying vec2 vYU; varying vec3 vYT, vYB;')
      .replace('#include <map_fragment>', /* glsl */`
        int yA = int(vColor.a * 255. + .5), yK = yA & 15, yF = yA >> 4;
        diffuseColor *= texture(uDokular, vec3(vYU, float(yK)));`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = yF == 0 ? .93 : (yF == 1 ? .6 : (yF == 2 ? .42 : .24));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = yF == 2 ? .32 : 0.;')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        if (yK > 0 && vViewPosition.z < ${ayarlar.sade ? '14.' : '32.'}) {
          vec2 kb = texture(uKabartma, vec3(vYU, float(yK))).xy * 2. - 1.;
          normal = normalize(normal + (vYT * kb.x + vYB * kb.y) * (yK == 2 ? .42 : .7) * clamp((${ayarlar.sade ? '14.' : '32.'} - vViewPosition.z) * .1, 0., 1.));
        }`);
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

  const yazi = kurucuMalzeme(new THREE.MeshStandardMaterial({ map: atlas.doku, roughness: 0.86 }));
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

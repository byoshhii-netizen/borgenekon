/* ============================================================
   Deniz.js — KARADENİZ (ve kuzeyde Kola Koyu)

   · Dalga: dört büyük dalga köşeyi gerçekten oynatır, üstünde
     iki ölçekte ince çırpıntı vardır; kıyıya yaklaşınca söner
   · Yansıma: ekran uzayında (SSR). Suyun gördüğü her piksel için
     yansıyan ışın, o karede çizilmiş görüntünün derinliğinde
     yürütülür: sahildeki binalar, ağaçlar, tepeler, gemi suya
     vurur. Işın ekrandan çıkarsa yerini HDR gökyüzü alır
   · Kırılma: sığ yerde dip görünür, derine indikçe renk koyulur
   · Köpük: kıyıda ve dalga tepesinde

   Su, dünya çizildikten sonra ayrı geçişte çizilir; görüntünün
   küçük bir kopyasını okur. Görünmüyorsa hiçbir bedeli yoktur.
   ============================================================ */
import * as THREE from 'three';
import { MOBIL } from '../core/Donanim.js';
import { ayarlar } from '../core/Settings.js';
import { ORTAM, GOK_YANSIMA } from '../core/Ortam.js';

const DALGA = /* glsl */`
/* yön, boy, genlik */
const vec4 DG[4] = vec4[4](vec4(.36, -.93, 31., .20), vec4(-.22, -.97, 17., .115), vec4(.74, -.67, 9.5, .055), vec4(-.62, -.78, 6.1, .034));
vec3 dalga(vec2 p, float z, float g, out vec2 e){ vec3 o = vec3(0.); e = vec2(0.); for (int i = 0; i < 4; i++) { vec2 d = DG[i].xy; d.y *= uYon; float k = 6.2832 / DG[i].z, w = sqrt(9.8 * k), f = dot(d, p) * k - w * z, a = DG[i].w * g; o.y += a * sin(f); o.xz += d * a * .75 * cos(f); e += d * a * k * cos(f); } return o; }`;

export class Deniz {
  constructor(M) {
    this.M = M; this.m = M.m; this.gorunur = false; this.sahne = new THREE.Scene(); this.sahne.matrixWorldAutoUpdate = false; this.kopya = null; this.oran = ayarlar.sade || MOBIL ? 0.4 : 0.6;
    /* kamera çevresinde halka halka genişleyen ağ */
    const H = MOBIL ? 54 : 88, D = MOBIL ? 72 : 120, P = [0, 0, 0], I = []; for (let i = 1; i <= H; i++) { const r = 1.1 * i + 2600 * (i / H) ** 4.4; for (let k = 0; k < D; k++) { const a = k / D * Math.PI * 2 + (i % 2) * Math.PI / D; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } } for (let k = 0; k < D; k++) I.push(0, 1 + (k + 1) % D, 1 + k); for (let i = 0; i + 1 < H; i++) for (let k = 0; k < D; k++) { const a = 1 + i * D + k, b = 1 + i * D + (k + 1) % D, c = a + D, d = b + D; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    this.uni = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]); Object.assign(this.uni, ORTAM, { uZ: { value: 0 }, uYon: { value: 1 }, uKam: { value: new THREE.Vector3() }, uKop: { value: null }, uKiyi: { value: null }, uKk: { value: new THREE.Vector4() }, uPr: { value: new THREE.Matrix4() }, uTp: { value: new THREE.Matrix4() }, uEk: { value: new THREE.Vector4(1, 1, 1, 1) }, uGn: { value: new THREE.Vector3(0, 1, 0) }, uGr: { value: new THREE.Color() }, uHr: { value: new THREE.Color() }, uRz: { value: 0.4 }, uAt: { value: 0 } });
    this.mal = new THREE.ShaderMaterial({ uniforms: this.uni, fog: true, side: THREE.DoubleSide, vertexShader: /* glsl */`
      uniform float uZ, uYon, uRz; uniform vec3 uKam; uniform sampler2D uKiyi; uniform vec4 uKk; varying vec3 vP; varying vec2 vE; varying float vS, vH;
      #include <fog_pars_vertex>
      ${DALGA}
      void main(){ vec3 p = position + vec3(uKam.x, 0., uKam.z); vec2 k = (p.xz - uKk.xy) * uKk.zw; float s = k.x < 0. || k.x > 1. ? -100. : k.y < 0. || k.y > 1. ? ((k.y > 1.) == (uYon > 0.) ? -100. : 100.) : textureLod(uKiyi, k, 0.).r * 255. - 128.; vS = s; float u = length(position.xz), g = (.55 + uRz * .9) * smoothstep(4., -46., s) * smoothstep(900., 120., u); vec2 e; vec3 d = dalga(p.xz, uZ, g, e); p += d; vE = e; vH = d.y; vP = p; vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`, fragmentShader: /* glsl */`
      precision highp float; uniform float uZ, uYon, uRz, uAt, uOz; uniform vec3 uKam, uGn, uGr, uHr; uniform sampler2D uKop, uGur; uniform mat4 uPr, uTp; uniform vec4 uEk; varying vec3 vP; varying vec2 vE; varying float vS, vH;
      #include <common>
      #include <fog_pars_fragment>
      ${GOK_YANSIMA}
      float n2(vec2 p){ return textureLod(uGur, p * (1. / 64.), 0.).r; }
      vec2 cirp(vec2 p, float b){ const float e = .35; vec2 a = p * b + vec2(uZ * .9, -uZ * .6 * uYon), c = p * b * 1.9 + vec2(-uZ * 1.3, uZ * .8); float h = n2(a) + n2(c) * .5; return vec2(n2(a + vec2(e, 0.)) + n2(c + vec2(e, 0.)) * .5 - h, n2(a + vec2(0., e)) + n2(c + vec2(0., e)) * .5 - h) / e; }
      /* görüntünün kopyası: rgb renk, a kameraya uzaklık (metre) */
      vec4 kop(vec2 u){ return textureLod(uKop, u * uEk.xy, 0.); }
      void main(){
        if (vS > 34.) discard; vec3 b = vP - cameraPosition; float uz = length(b); vec3 v = b / uz; float uzk = smoothstep(260., 20., uz), px = uz * .0016;
        vec2 e = vE + cirp(vP.xz, 1.7) * .17 * (.5 + uRz) * mix(.10, 1., smoothstep(420., 25., uz)) + cirp(vP.xz.yx, 6.3) * .11 * uzk * (.4 + uRz) + cirp(vP.xz, .23) * .16 * (.4 + uRz) * mix(.35, 1., smoothstep(1100., 150., uz)); vec3 n = normalize(vec3(-e.x, 1., -e.y)); bool alt = cameraPosition.y < vP.y - .02 && v.y > 0.; if (dot(n, -v) < .02) n = normalize(n - v * (.04 - dot(n, -v)) * (alt ? -1. : 1.));
        vec4 sp = uPr * vec4(vP, 1.); vec2 su = sp.xy / sp.w * .5 + .5; float ben = sp.w;
        /* kırılma: dibin rengi, suyun kalınlığı kadar soğurulur */
        vec2 ku = clamp(su + n.xz * .035 * min(1., 8. / ben), .001, .999); vec4 dp = kop(ku); if (dp.a < ben) { ku = su; dp = kop(su); } float kal = max(0., dp.a - ben); if (dp.a < ben) kal = .0; vec3 gu = uGr, gk = uHr; vec3 der = vec3(.010, .052, .058) * (gu * .30 * max(uGn.y, .0) + gk * 1.1), em = exp(-kal * vec3(.62, .22, .20)); vec3 su1 = mix(der, dp.rgb * vec3(.86, .96, .94), em);
        /* dalganın sırtından geçen ışık */ su1 += vec3(.012, .075, .062) * gu * smoothstep(.0, .5, vH + .06) * pow(max(dot(v, uGn), 0.), 3.) * .7;
        /* yansıma: ekran uzayında ışın */
        vec3 r = reflect(v, n); r.y = abs(r.y) + .004; r = normalize(r); vec3 yan = gokYansi((viewMatrix * vec4(r, 0.)).xyz, .012 + uRz * .02);
        ${ayarlar.al?.('denizYansima') === false ? '' : /* glsl */`{ float ad = max(.35, uz * .028), t = ad * (.6 + .4 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5)), on = 0., bul = 0.; vec2 hu = vec2(0.); for (int i = 0; i < ${MOBIL ? 14 : 30}; i++) { vec4 q = uPr * vec4(vP + r * t, 1.); if (q.w < .1) break; vec2 u = q.xy / q.w * .5 + .5; if (u.x < 0. || u.x > 1. || u.y > 1. || u.y < 0.) break; float d = kop(u).a, f = q.w - d; if (f > 0.) { if (f < ad * 2.2 + t * .10) { /* ikiye bölerek tam yerini bul */ float a = on, c = t; for (int k = 0; k < 5; k++) { float o = (a + c) * .5; vec4 z = uPr * vec4(vP + r * o, 1.); vec2 w = z.xy / z.w * .5 + .5; if (z.w > kop(w).a) { c = o; hu = w; } else a = o; } if (hu.x == 0.) hu = u; bul = 1.; } if (bul > 0.) break; } on = t; t += ad; ad *= 1.17; }
          if (bul > 0.) { vec2 k = smoothstep(vec2(0.), vec2(.10, .05), hu) * smoothstep(vec2(1.), vec2(.90, .92), hu); vec4 h = kop(hu); float g = k.x * k.y * step(h.a, 1500.); yan = mix(yan, h.rgb, g); } }`}
        float f = .02 + .98 * pow(1. - max(dot(n, -v), 0.), 5.); f = mix(f, f * .74, smoothstep(60., 600., uz)); vec3 c = mix(su1, yan, alt ? .25 : f);
        /* güneş pırıltısı */ float gp = pow(max(dot(r, uGn), 0.), mix(420., 90., smoothstep(20., 400., uz))); c += gu * gp * mix(3.2, .9, smoothstep(20., 400., uz)) * step(.0, uGn.y);
        /* köpük: kıyı dalgası, tepe, sığlık */ float g1 = n2(vP.xz * 2.3 + uZ * .25), g2 = n2(vP.xz * 7.1 - uZ * .4), g3 = n2(vP.xz * 19. + uZ * .7), k1 = sin(vS * .42 + uZ * .85 + g1 * 2.6) * .5 + .5, kp = smoothstep(-15., -3., vS) * smoothstep(.62, .98, k1 * .72 + g1 * .34) * .8; kp = max(kp, smoothstep(.16, .01, kal) * step(vS, 14.) * smoothstep(.30, .62, g1 * .5 + g2 * .5)); kp = max(kp, smoothstep(.16, .34, vH * (1. + uRz * .5)) * smoothstep(.52, .80, g1 * .6 + g2 * .45) * uRz); /* köpük ağ ağ dağılır, süt gibi örtmez */ kp *= smoothstep(.30, .72, g2 * .55 + g3 * .45 + kp * .22); c = mix(c, vec3(.80, .84, .84) * (gu * .28 * max(uGn.y, .15) + gk * .9), clamp(kp, 0., 1.) * .9 * smoothstep(700., 200., uz));
        gl_FragColor = vec4(c, 1.);
        #include <fog_fragment>
      }` });
    this.ag = new THREE.Mesh(g, this.mal); this.ag.frustumCulled = false; this.sahne.add(this.ag);
    /* kopyalama: renk ve doğrusal derinlik tek dokuda */
    this.kUni = { r: { value: null }, d: { value: null }, y: { value: new THREE.Vector2() }, o: { value: 1 } }; this.kMal = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.kUni, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'precision highp float; varying vec2 v; uniform highp sampler2D d; uniform sampler2D r; uniform vec2 y; uniform float o; void main(){ vec2 u = v * o; float z = textureLod(d, u, 0.).r; float m = z > .99999 ? 6e4 : y.x * y.y / (y.y - z * (y.y - y.x)); gl_FragColor = vec4(min(textureLod(r, u, 0.).rgb, vec3(24.)), m); }' }); this.kSahne = new THREE.Scene(); this.kSahne.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.kMal), { frustumCulled: false })); this.kKam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  _kiyiDoku(s) { if (s.kiyiT) return s.kiyiT; const S = s.sdf, a = new Uint8Array(S.v.length); for (let i = 0; i < a.length; i++) a[i] = S.v[i] + 128; const t = new THREE.DataTexture(a, S.nx, S.nz, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return (s.kiyiT = t); }
  guncelle(dt, zaman, kam, s) {
    this.s = s; if (!s) { this.gorunur = false; return; } const p = kam.position, u = this.uni; /* su yakınlarda mı: sekiz yöne bak */ this._t = (this._t ?? 0) - dt; if (this._t <= 0) { this._t = 0.6; let v = false; const yk = Math.max(0, p.y); for (let i = 0; i < 12 && !v; i++) for (const r of [30, 120, 300, 600, 950]) { const a = i / 12 * 6.283, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (s.kiyiUzak(x, z) < 0 || !s.icinde(x, z) && (z - (s.kiyi > 0 ? s.zMax : s.zMin)) * s.kiyi > 0) { v = true; break; } } void yk; this.gorunur = v; }
    u.uZ.value = zaman % 7200; u.uYon.value = s.kiyi; u.uKam.value.set(Math.round(p.x / 2) * 2, 0, Math.round(p.z / 2) * 2); u.uKiyi.value = this._kiyiDoku(s); const S = s.sdf; u.uKk.value.set(s.xMin - S.ad / 2, s.zMin - S.ad / 2, 1 / (S.nx * S.ad), 1 / (S.nz * S.ad)); u.uRz.value = this.M.D.zaman?.aktifHava?.ruzgar ?? 0.35;
  }
  /** Motor, dünyayı çizdikten hemen sonra çağırır. */
  ciz(kam, hedef, oran) {
    if (!this.gorunur || !this.s) return; const R = this.m.render, w = Math.max(64, Math.round(hedef.width * this.oran)), h = Math.max(36, Math.round(hedef.height * this.oran)), u = this.uni; if (!this.kopya || this.kopya.width !== w || this.kopya.height !== h) { this.kopya?.dispose(); this.kopya = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.kopya.texture.minFilter = this.kopya.texture.magFilter = THREE.NearestFilter; }
    const oto = R.autoClear, ha = R.shadowMap.autoUpdate; R.autoClear = false; this.kUni.r.value = hedef.texture; this.kUni.d.value = hedef.depthTexture; this.kUni.y.value.set(kam.near, kam.far); this.kUni.o.value = oran; R.setRenderTarget(this.kopya); R.render(this.kSahne, this.kKam);
    u.uKop.value = this.kopya.texture; u.uPr.value.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); u.uEk.value.set(1, 1, 1, 1); const g = this.m.gunes; u.uGn.value.copy(g.position).sub(g.target.position).normalize(); u.uGr.value.copy(g.color).multiplyScalar(g.intensity); u.uHr.value.copy(this.m.gokIsigi.color).multiplyScalar(this.m.gokIsigi.intensity * 0.45); this.sahne.fog = this.m.sahne.fog;
    R.setRenderTarget(hedef); R.render(this.sahne, kam); R.autoClear = oto; void ha;
  }
  /** Su yüzeyinin o andaki kotu (oyuncu ve araç için). */
  kot() { return 0; }
}

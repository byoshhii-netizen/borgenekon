/* ============================================================
   BORGENEKON — çizim motoru
   Renderer, sahne, kameralar, ışıklar, son işlem (post-process)
   ve ayarların uygulanması.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar, GOLGE_COZUNURLUK } from './Settings.js';
import { varliklar } from './Assets.js';
import { kistir, hataGoster } from './Utils.js';
import { golgelendiricileriHafiflet } from './Hafif.js';

golgelendiricileriHafiflet();

/* ---------- son işlem gölgelendiricisi ----------
   FXAA + parlaklık/kontrast + film taneciği + vinyet
   tek geçişte uygulanır.                              */
const SON_ISLEM_VERTEX = /* glsl */`
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const SON_ISLEM_FRAGMENT = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tKaynak;
uniform vec2  uPiksel;      // 1/çözünürlük
uniform float uOran;        // hedefin kullanılan dilimi (dinamik çözünürlük)
uniform float uZaman;
uniform float uParlaklik;
uniform float uKontrast;
uniform float uTanecik;
uniform float uVinyet;
uniform float uFxaa;
uniform float uKanDurumu;   // düşük canda kırmızı baskı
uniform float uPozlama;

/* Filmik ton eşleme. Sahne ara hedefe doğrusal çizildiği için
   three.js'in kendi ton eşlemesi HİÇ çalışmıyordu: güneş alan
   duvarlar düz beyaza patlıyor, saat sisteminin pozlama değerleri
   boşa gidiyordu. Orta tonlar korunur, parlaklar yumuşar. */
float egri(float x){ return (x * (2.35 * x + 0.10)) / (x * (2.20 * x + 0.72) + 0.16); }
vec3 filmik(vec3 x){
  x *= uPozlama * 1.12;
  /* Eğri çoğunlukla PARLAKLIĞA uygulanır: kanal kanal uygulanınca
     gölgelerdeki mavi eziliyor, şafakta toprak kıpkırmızı kesiliyordu. */
  float L = max(dot(x, vec3(0.2126, 0.7152, 0.0722)), 1e-5);
  vec3 a = x * (egri(L) / L);
  vec3 b = vec3(egri(x.r), egri(x.g), egri(x.b));
  return clamp(mix(a, b, 0.3), 0.0, 1.0);
}

vec3 fxaa(sampler2D tex, vec2 uv, vec2 piksel){
  vec3 rgbNW = texture2D(tex, uv + vec2(-1.0,-1.0)*piksel).rgb;
  vec3 rgbNE = texture2D(tex, uv + vec2( 1.0,-1.0)*piksel).rgb;
  vec3 rgbSW = texture2D(tex, uv + vec2(-1.0, 1.0)*piksel).rgb;
  vec3 rgbSE = texture2D(tex, uv + vec2( 1.0, 1.0)*piksel).rgb;
  vec3 rgbM  = texture2D(tex, uv).rgb;
  vec3 luma = vec3(0.299, 0.587, 0.114);
  float lNW = dot(rgbNW, luma), lNE = dot(rgbNE, luma);
  float lSW = dot(rgbSW, luma), lSE = dot(rgbSE, luma);
  float lM  = dot(rgbM , luma);
  float lMin = min(lM, min(min(lNW,lNE), min(lSW,lSE)));
  float lMax = max(lM, max(max(lNW,lNE), max(lSW,lSE)));
  vec2 dir = vec2(-((lNW+lNE)-(lSW+lSE)), ((lNW+lSW)-(lNE+lSE)));
  float dirReduce = max((lNW+lNE+lSW+lSE)*0.25*0.05, 0.0078125);
  float rcpDirMin = 1.0/(min(abs(dir.x),abs(dir.y))+dirReduce);
  dir = clamp(dir*rcpDirMin, vec2(-8.0), vec2(8.0))*piksel;
  vec3 rgbA = 0.5*(texture2D(tex, uv+dir*(1.0/3.0-0.5)).rgb +
                   texture2D(tex, uv+dir*(2.0/3.0-0.5)).rgb);
  vec3 rgbB = rgbA*0.5 + 0.25*(texture2D(tex, uv+dir*-0.5).rgb +
                               texture2D(tex, uv+dir* 0.5).rgb);
  float lB = dot(rgbB, luma);
  return (lB < lMin || lB > lMax) ? rgbA : rgbB;
}

float rastgele(vec2 co){
  return fract(sin(dot(co.xy, vec2(12.9898,78.233))) * 43758.5453);
}

/* Doğrusal ışık değerini ekranın sRGB aktarım eğrisine çevirir.
   Sahne bir ara hedefe doğrusal yazıldığı için bu dönüşüm
   burada, son adımda elle yapılmalıdır. */
vec3 sRGBeCevir(vec3 d){
  vec3 kesit = step(vec3(0.0031308), d);
  vec3 dusuk = d * 12.92;
  vec3 yuksek = 1.055 * pow(max(d, vec3(0.0)), vec3(1.0/2.4)) - 0.055;
  return mix(dusuk, yuksek, kesit);
}

void main(){
  vec2 kUv = min(vUv * uOran, vec2(uOran) - uPiksel);
  vec3 renk = (uFxaa > 0.5)
    ? fxaa(tKaynak, kUv, uPiksel)
    : texture2D(tKaynak, kUv).rgb;

  // parlaklık (doğrusal uzayda)
  renk = filmik(renk * uParlaklik);
  renk = mix(vec3(dot(renk, vec3(0.2126, 0.7152, 0.0722))), renk, 0.92);

  // doğrusal -> ekran (sRGB)
  renk = sRGBeCevir(max(renk, vec3(0.0)));

  // kontrast (ekran uzayında, orta griye göre)
  renk = (renk - 0.5) * uKontrast + 0.5;

  // düşük can: GÖZ KARARMASI — kenarlardan içeri kapanan karanlık,
  // renk solması, hafif kırmızı baskı ve nabızla daralan görüş
  if (uKanDurumu > 0.001){
    float d = distance(vUv, vec2(0.5));
    float gri = dot(renk, vec3(0.299,0.587,0.114));
    renk = mix(renk, vec3(gri), uKanDurumu*0.62);
    renk = mix(renk, vec3(0.34,0.025,0.015), uKanDurumu * smoothstep(0.22,0.78,d) * 0.5);
    // nabız: can azaldıkça hızlanır ve derinleşir
    float nabiz = 0.5 + 0.5*sin(uZaman * (5.0 + uKanDurumu*5.0));
    float kapanma = mix(0.95, 0.20, uKanDurumu) - nabiz * uKanDurumu * 0.1;
    float karart = 1.0 - smoothstep(kapanma*0.55, kapanma, d);
    renk *= mix(1.0, karart, uKanDurumu);
    renk *= mix(1.0, 0.55, uKanDurumu);
  }

  // film taneciği
  if (uTanecik > 0.001){
    float t = rastgele(vUv * (1.0 + fract(uZaman)*0.37)) - 0.5;
    renk += t * uTanecik;
  }

  // vinyet
  if (uVinyet > 0.001){
    float d = distance(vUv, vec2(0.5)) * 1.414;
    renk *= 1.0 - uVinyet * pow(d, 2.2);
  }

  gl_FragColor = vec4(clamp(renk, 0.0, 1.0), 1.0);
}`;

export class Motor {
  constructor(tuval) {
    this.tuval = tuval;
    this.saat = new THREE.Clock();
    this.calisiyor = false;
    this.guncelleyiciler = new Set();
    this.olcumler = { fps: 0, kareSuresi: 0, cizimCagri: 0, ucgen: 0 };
    this._fpsBirikim = 0; this._fpsKare = 0;
    this._kanDurumu = 0;
    this.silahGoster = true;
    this.dunyaGoster = true;
    this._sonKare = 0;
    this._hedefKareSuresi = 0;

    this._renderOlustur();
    this._sahneOlustur();
    this._sonIslemOlustur();
    this._olaylariBagla();
    this.ayarlariUygula();
  }

  /* ------------------------------------------------------------ */
  _renderOlustur() {
    try {
      this.render = new THREE.WebGLRenderer({
        canvas: this.tuval,
        antialias: false,          // MSAA render target üzerinden yapılır
        powerPreference: 'high-performance',
        stencil: false,
        alpha: false
      });
    } catch (e) {
      hataGoster('WebGL başlatılamadı', 'Tarayıcın WebGL 2 desteklemiyor ya da donanım hızlandırma kapalı olabilir.');
      throw e;
    }
    this.render.setClearColor(0x0a0f13, 1);
    // Bir karede birden fazla render() çağrısı var (dünya + silah
    // katmanı). Kendiliğinden temizleme açık kalırsa ikinci çağrı
    // dünyayı siler; temizlemeyi elle yönetiyoruz.
    this.render.autoClear = false;
    this.render.shadowMap.enabled = true;
    this.render.shadowMap.type = THREE.PCFSoftShadowMap;
    this.render.toneMapping = THREE.ACESFilmicToneMapping;
    this.render.toneMappingExposure = 1.05;
    this.render.outputColorSpace = THREE.SRGBColorSpace;
    this.render.info.autoReset = false;
    varliklar.hazirla(this.render);

    this.tuval.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.calisiyor = false;
      hataGoster('Grafik bağlamı kayboldu', 'Sürücü sıfırlanmış olabilir. Sayfayı yenile.');
    });
  }

  /* ------------------------------------------------------------
     Ortam haritası (PMREM)
     Metal ve pürüzsüz yüzeylerin yansıtacağı hiçbir şey yoktu;
     silahlar, miğferler, cam ve su "plastik" görünüyordu. Gökyüzü
     shader'ının KENDİSİNDEN küçük bir ortam haritası üretiliyor:
     ışık hangi saatteyse yansımalar da ona uyuyor.
     Her karede değil, gökyüzü rengi gözle görülür değiştiğinde
     (günde birkaç kez) yeniden üretilir — takılma yapmaz.
     ------------------------------------------------------------ */
  ortamHaritasiTazele(gokMalzeme, zorla = false) {
    if (!gokMalzeme || !this.render) return;
    if (ayarlar.al('ortamYansimasi') === false || (this._okKademe ?? 0) > 1) {
      if (this.sahne.environment) {
        this.sahne.environment = null;
        this.silahSahnesi.environment = null;
        this._ortamHedef?.dispose?.();
        this._ortamHedef = null;
        this._ortamImza = undefined;
      }
      return;
    }
    /* Ortam haritası oturumda BİR KEZ üretilir (değiştirmek bütün
       gölgelendiricileri yeniden derletir). Eskiden sabah altıdaki
       turuncu gökten alınıyor, bütün gün her duvarı pembeye
       boyuyordu; artık nötr bir gündüz göğüdür. Dünyada yalnızca
       metal ve cam yüzeylere verilir: mat yüzeyde hem görünmüyor
       hem her piksele dört doku okuması ekliyordu. */
    if (this._ortamKuruldu && !zorla) return;
    this._ortamKuruldu = true;
    try {
      this._pmrem ??= new THREE.PMREMGenerator(this.render);
      const sahne = new THREE.Scene();
      const geo = new THREE.SphereGeometry(10, 32, 20), p = geo.attributes.position, renk = new Float32Array(p.count * 3);
      const zem = new THREE.Color(0x6b5c45), uf = new THREE.Color(0xd9e0e4), tepe = new THREE.Color(0x4f83b8), gc = new THREE.Color();
      const gunes = new THREE.Vector3(-0.5, 0.62, 0.38).normalize(), v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).normalize();
        if (v.y < 0) gc.copy(uf).lerp(zem, Math.min(1, -v.y * 6)); else gc.copy(uf).lerp(tepe, Math.pow(v.y, 0.55));
        const g = Math.pow(Math.max(0, v.dot(gunes)), 60) * 14;
        renk.set([gc.r + g, gc.g + g * 0.94, gc.b + g * 0.82], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
      const kure = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false }));
      sahne.add(kure);
      const hedef = this._pmrem.fromScene(sahne, 0.02, 0.1, 60);
      this._ortamHedef?.dispose?.();
      this._ortamHedef = hedef;
      this.silahSahnesi.environment = hedef.texture;
      this.silahSahnesi.environmentIntensity = 0.62;
      this.yansimaVer(this.sahne);
      kure.geometry.dispose();
    } catch (e) {
      /* PMREM desteklenmiyorsa oyun yansımasız devam eder. */
      this._ortamImza = Infinity;
    }
  }

  /** Ağaçtaki metal ve cam malzemelere ortam haritasını takar. */
  yansimaVer(kok) {
    const doku = this._ortamHedef?.texture;
    if (!doku) return;
    this.yansiyanlar ??= new Set();
    kok.traverse((n) => {
      if (!n.isMesh) return;
      for (const m of Array.isArray(n.material) ? n.material : [n.material]) {
        if (!m?.isMeshStandardMaterial || this.yansiyanlar.has(m)) continue;
        if (m.metalness < 0.3 && !(m.isMeshPhysicalMaterial && m.roughness < 0.3)) continue;
        m.envMap = doku; m.envMapIntensity = 0.7; m.needsUpdate = true;
        this.yansiyanlar.add(m);
      }
    });
  }

  /** Gece yansımalar da söner. */
  yansimaGucu(k) {
    if (!this.yansiyanlar || Math.abs((this._yansimaK ?? -1) - k) < 0.02) return;
    this._yansimaK = k;
    for (const m of this.yansiyanlar) m.envMapIntensity = 0.7 * k;
  }

  /* ------------------------------------------------------------
     IŞIK BÜTÇESİ
     ------------------------------------------------------------
     ÖLÇÜLDÜ: sahnede 64 nokta ışığı vardı (sığınak, karakol,
     kışla, hastane, sokak lambaları, dükkân içleri...). three.js
     ileri (forward) çizim yapar: HER PİKSEL, sahnedeki BÜTÜN
     ışıkları tek tek hesaplar. 64 ışık, ekrandaki her piksel için
     64 aydınlatma hesabı demektir — oyunun asıl kasma sebebi
     buydu, ışıkların hiçbiri gözükmese bile.

     Çözüm: gerçek ışıklar sahneden toplanıp "sanal kaynak"
     listesine alınır. Sahnede SABİT SAYIDA (varsayılan 6) gerçek
     ışık kalır; bunlar her çeyrek saniyede kameraya en yakın
     kaynaklara atanır. Sayı sabit kaldığı için gölgelendirici
     yeniden derlenmez; maliyet 64 ışıktan 6 ışığa iner.
     ------------------------------------------------------------ */
  isikButcesiKur(kok, { adet = 6 } = {}) {
    const toplanan = [];
    kok.traverse((n) => {
      if (n.isPointLight && !n.userData.butceDisi) toplanan.push(n);
    });
    if (!toplanan.length) return;

    this._sanalIsiklar = this._sanalIsiklar ?? [];
    for (const l of toplanan) {
      const dunya = new THREE.Vector3();
      l.getWorldPosition(dunya);
      this._sanalIsiklar.push({
        konum: dunya,
        renk: l.color.clone(),
        guc: l.intensity,
        mesafe: l.distance || 14,
        sonum: l.decay ?? 2,
        dis: !!l.userData.dis,          // sokak lambası: gündüz sönük
        kaynak: l
      });
      l.parent?.remove(l);
    }

    if (!this._isikHavuzu) {
      this._isikHavuzu = [];
      for (let i = 0; i < adet; i++) {
        const l = new THREE.PointLight(0xffffff, 0, 14, 2);
        l.userData.butceDisi = true;
        l.visible = true;               // sayı SABİT: görünürlük kapatılmaz
        this.sahne.add(l);
        this._isikHavuzu.push(l);
      }
    }
    /* Son iki ışık anlık parlamalara ayrılır: namlu alevi ve
       patlama. Sahneye sonradan ışık EKLENMEZ — ışık sayısı bir
       kez bile değişse bütün gölgelendiriciler yeniden derlenir
       (ölçüm: ilk mermide 750 ms donma). */
    this.parlamaIsiklari ??= this._isikHavuzu.splice(-2, 2);
    /* Yüz yüze konuşurken karşıdakinin yüzünü açan yumuşak ışık;
       havuzun içinden ödünç alınır, ışık sayısını artırmaz. */
    this.sohbetIsigi = { konum: new THREE.Vector3(), renk: new THREE.Color(0xffe6c8), guc: 0, mesafe: 4.5, sonum: 1.6, dis: false };
    this._sanalIsiklar.push(this.sohbetIsigi);
    this._isikSayac = 0;
  }

  /** Kameraya en yakın kaynakları havuzdaki gerçek ışıklara atar. */
  isiklariTazele(dt, kameraKonumu, geceOrani = 1) {
    if (!this._isikHavuzu || !this._sanalIsiklar?.length) return;
    this._isikSayac = (this._isikSayac ?? 0) - dt;
    if (this._isikSayac > 0) return;
    this._isikSayac = 0.25;

    const k = kameraKonumu ?? this.kamera.position;
    const adaylar = [];
    for (const v of this._sanalIsiklar) {
      const guc = v.dis ? v.guc * geceOrani : v.guc;
      if (guc < 0.02) continue;
      const dx = v.konum.x - k.x, dy = v.konum.y - k.y, dz = v.konum.z - k.z;
      const u2 = dx * dx + dy * dy + dz * dz;
      /* menzilinin dışındaysa zaten hiç katkı vermez */
      const menzil = v.mesafe + 4;
      if (u2 > menzil * menzil) continue;
      adaylar.push({ v, u2, guc });
    }
    adaylar.sort((a, b) => a.u2 - b.u2);

    for (let i = 0; i < this._isikHavuzu.length; i++) {
      const l = this._isikHavuzu[i];
      const a = adaylar[i];
      if (!a) { l.intensity = 0; continue; }
      l.position.copy(a.v.konum);
      l.color.copy(a.v.renk);
      l.distance = a.v.mesafe;
      l.decay = a.v.sonum;
      /* uzaklaştıkça yumuşakça sön: ışık "patlayarak" girip çıkmasın */
      const u = Math.sqrt(a.u2);
      const solma = 1 - Math.max(0, (u - (a.v.mesafe - 3)) / 4);
      l.intensity = a.guc * Math.max(0, Math.min(1, solma));
    }
  }

  /* ------------------------------------------------------------
     GÖLGE BÜTÇESİ
     Küçük parçalar (korkuluk, bardak, tabela, mobilya) gölge
     haritasına yazılıyordu: 1240 gölge veren nesne, her karede
     ikinci bir tam geçiş demek. Gözle görülür katkısı olmayan
     küçük nesneler gölge vermez.
     ------------------------------------------------------------ */
  golgeButcesiKur(kok, { enAzBoy = 1.1 } = {}) {
    const kutu = new THREE.Box3();
    const boy = new THREE.Vector3();
    let kapatilan = 0, kalan = 0;
    /* Nokta/spot ışıkların gölgesi ayrı birer gölge haritası
       demektir; güneşin gölgesi zaten var. Kapatılır. */
    kok.traverse((n) => {
      if ((n.isPointLight || n.isSpotLight) && n.castShadow) n.castShadow = false;
    });
    kok.traverse((n) => {
      if (!n.isMesh || !n.castShadow) return;
      if (n.userData.golgeKorumali) { kalan++; return; }
      kutu.setFromObject(n);
      if (kutu.isEmpty()) { n.castShadow = false; kapatilan++; return; }
      kutu.getSize(boy);
      const enBuyuk = Math.max(boy.x, boy.y, boy.z);
      if (enBuyuk < enAzBoy) { n.castShadow = false; kapatilan++; }
      else kalan++;
    });
    return { kapatilan, kalan };
  }

  _sahneOlustur() {
    // --- dünya sahnesi ---
    this.sahne = new THREE.Scene();
    this.sis = new THREE.FogExp2(0xa9b4bd, 0.0016);
    this.sahne.fog = this.sis;

    this.kamera = new THREE.PerspectiveCamera(85, 1, 0.06, 2000);
    this.kamera.rotation.order = 'YXZ';

    // --- silah (view model) sahnesi: dünyadan ayrı, üstte çizilir ---
    this.silahSahnesi = new THREE.Scene();
    this.silahKamerasi = new THREE.PerspectiveCamera(60, 1, 0.002, 12);

    // --- ışıklar ---
    this.gunes = new THREE.DirectionalLight(0xffe2b8, 3.0);
    this.gunes.position.set(-120, 150, 90);
    this.gunes.castShadow = true;
    this.gunes.shadow.mapSize.set(2048, 2048);
    this.gunes.shadow.bias = -0.0006;
    this.gunes.shadow.normalBias = 0.035;
    this.sahne.add(this.gunes);
    this.sahne.add(this.gunes.target);

    this.gokIsigi = new THREE.HemisphereLight(0x9fc0dd, 0x6b5a42, 1.25);
    this.sahne.add(this.gokIsigi);

    this.dolguIsigi = new THREE.DirectionalLight(0x8fb4d8, 0.4);
    this.dolguIsigi.position.set(80, 60, -110);
    /* Sahneye EKLENMEZ: payı gök ışığının içinde hesaplanır
       (bkz. Hafif.js); ayrı yön ışığı her piksele yük bindiriyordu. */

    // Silah sahnesi ışıkları (dünyadan bağımsız, hep okunur dursun)
    const sIsik = new THREE.DirectionalLight(0xffffff, 2.3);
    sIsik.position.set(-0.6, 1.1, 1.4);
    this.silahSahnesi.add(sIsik);
    const sDolgu = new THREE.DirectionalLight(0xbcd4e8, 0.85);
    sDolgu.position.set(1.1, -0.4, -0.8);
    this.silahSahnesi.add(sDolgu);
    this.silahSahnesi.add(new THREE.AmbientLight(0x8898a4, 1.15));
  }

  _sonIslemOlustur() {
    this.hedef = new THREE.WebGLRenderTarget(2, 2, {
      /* 32 bitlik R11G11B10: 64 bitlik HalfFloat'ın yarı bant
         genişliği; tümleşik ekran kartlarında belirgin kazanç. */
      ...(this.render.extensions.has('EXT_color_buffer_float') && THREE.UnsignedInt101111Type
        ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat }
        : { type: THREE.HalfFloatType }),
      depthBuffer: true,
      samples: 0
    });
    // Ara hedef doğrusal tutulur; sRGB dönüşümü son işlem
    // gölgelendiricisinde elle yapılır.
    this.hedef.texture.colorSpace = THREE.LinearSRGBColorSpace;

    this.sonIslemSahnesi = new THREE.Scene();
    this.sonIslemKamerasi = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.sonIslemMalzemesi = new THREE.ShaderMaterial({
      vertexShader: SON_ISLEM_VERTEX,
      fragmentShader: SON_ISLEM_FRAGMENT,
      depthTest: false, depthWrite: false,
      uniforms: {
        tKaynak: { value: this.hedef.texture },
        uPiksel: { value: new THREE.Vector2(1 / 1920, 1 / 1080) },
        uZaman: { value: 0 },
        uParlaklik: { value: 1 },
        uKontrast: { value: 1 },
        uTanecik: { value: 0.03 },
        uVinyet: { value: 0.32 },
        uFxaa: { value: 1 },
        uKanDurumu: { value: 0 },
        uPozlama: { value: 1 },
        uOran: { value: 1 }
      }
    });
    const dortlu = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sonIslemMalzemesi);
    dortlu.frustumCulled = false;
    this.sonIslemSahnesi.add(dortlu);
  }

  _olaylariBagla() {
    this._boyutlandir = () => this.boyutGuncelle();
    window.addEventListener('resize', this._boyutlandir);
    window.addEventListener('orientationchange', this._boyutlandir);
    ayarlar.dinle('degisti', ({ anahtar }) => this.ayarlariUygula(anahtar));
    ayarlar.dinle('toplu', () => this.ayarlariUygula());
    document.addEventListener('fullscreenchange', () => {
      const tam = !!document.fullscreenElement;
      if (ayarlar.al('tamEkran') !== tam) ayarlar.ayarla('tamEkran', tam, true);
      tam ? this.klavyeyiKilitle() : this.klavyeKilidiniBirak();
      this.boyutGuncelle();
    });
  }

  /* ------------------------------------------------------------ */
  ayarlariUygula(degisenAnahtar = null) {
    const a = ayarlar.deger;

    // Görüş alanı
    this.kamera.fov = a.gorusAlani;
    this.kamera.far = a.gorusMesafesi;
    this.kamera.updateProjectionMatrix();

    // Sis
    const temelSis = 0.0014;
    this.sis.density = temelSis * (a.sisYogunlugu ?? 1);
    this.sahne.fog = (a.sisYogunlugu ?? 1) > 0.01 ? this.sis : null;

    // Gölgeler
    const coz = GOLGE_COZUNURLUK[a.golgeKalitesi] ?? 1024;
    this.render.shadowMap.enabled = coz > 0;
    // VSM yumuşak ama pahalı ve sızıntı yapıyor; ultra'da da
    // PCFSoft kullanıp çözünürlükle kalite veriyoruz.
    this.render.shadowMap.type = a.golgeKalitesi === 'dusuk'
      ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    if (coz > 0 && this.gunes.shadow.mapSize.x !== coz) {
      this.gunes.shadow.mapSize.set(coz, coz);
      this.gunes.shadow.map?.dispose();
      this.gunes.shadow.map = null;
    }
    this.gunes.castShadow = coz > 0;
    this.golgeMesafesiAyarla(a.golgeMesafesi);
    this._ortamImza = undefined;   // yansıma ayarı değişmiş olabilir

    // Son işlem
    const u = this.sonIslemMalzemesi.uniforms;
    u.uParlaklik.value = a.parlaklik;
    u.uKontrast.value = a.kontrast;
    u.uTanecik.value = a.sinematikCubuk ? 0.035 : 0;
    u.uFxaa.value = a.kenarYumusatma === 'fxaa' ? 1 : 0;

    // MSAA
    const ornek = ayarlar.msaaOrnek;
    if (this.hedef.samples !== ornek) {
      this.hedef.samples = ornek;
      this.hedef.dispose();
    }

    // Kare sınırı
    this._hedefKareSuresi = a.kareSiniri > 0 ? 1 / a.kareSiniri : 0;

    // Gölge yenileme sıklığı (kaç karede bir)
    this._golgeAraligi = Math.max(1, Number(a.golgeYenileme) || 3);

    // Tam ekran
    if (degisenAnahtar === 'tamEkran') {
      const istenen = a.tamEkran;
      if (istenen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (!istenen && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    }

    // Arayüz ölçeği
    document.documentElement.style.setProperty('--hud-olcek', a.hudOlcegi);
    const hud = document.getElementById('hud');
    if (hud) hud.style.transform = `scale(${a.hudOlcegi})`;
    if (hud) hud.style.transformOrigin = 'center center';

    // Nişangâh rengi
    document.documentElement.style.setProperty('--nisangah-renk', a.nisangahRengi);

    // Doku filtreleme
    const anizo = Math.min(Number(a.anizotropik) || 1, this.render.capabilities.getMaxAnisotropy?.() ?? 1);
    for (const dok of varliklar.dokular.values()) {
      if (dok.anisotropy !== anizo) { dok.anisotropy = anizo; dok.needsUpdate = true; }
    }

    this.boyutGuncelle();
  }

  /* ------------------------------------------------------------
     Klavye kilidi
     Tarayıcı, tam ekranda ESC'ye basıldığında tam ekranı kendiliğinden
     kapatır ve bunu engellemenin başka yolu yoktur. Keyboard Lock API
     ESC tuşunu sayfaya yönlendirir; böylece ESC duraklatma menüsünü
     açar, tam ekran bozulmaz. (Kullanıcı ESC'yi basılı tutarak yine
     çıkabilir — tarayıcının güvenlik kuralı.)
     ------------------------------------------------------------ */
  async klavyeyiKilitle() {
    try {
      if (navigator.keyboard?.lock) {
        await navigator.keyboard.lock(['Escape', 'F11']);
        this._klavyeKilitli = true;
      }
    } catch (e) {
      this._klavyeKilitli = false;   // desteklenmiyorsa sessizce geç
    }
  }

  klavyeKilidiniBirak() {
    try { navigator.keyboard?.unlock?.(); } catch {}
    this._klavyeKilitli = false;
  }

  get klavyeKilitli() { return !!this._klavyeKilitli; }

  boyutGuncelle() {
    const g = window.innerWidth, y = window.innerHeight;
    const olcek = kistir(ayarlar.al('cozunurlukOlcegi') ?? 1, 0.4, 2);
    const dpr = kistir(window.devicePixelRatio || 1, 1, 1.25);
    const carpan = olcek * dpr;

    const pg = Math.max(2, Math.floor(g * carpan));
    const py = Math.max(2, Math.floor(y * carpan));

    /* Aynı ölçüler yeniden uygulanmasın: setSize/ setSize + render
       hedefi yeniden ayırmak GPU tamponlarını baştan yaratıyor ve
       tek başına gözle görülür bir donma yapıyor. Ayarlar her
       değiştiğinde buraya giriliyor, çoğu zaman boyut aynı. */
    if (this._sonPg === pg && this._sonPy === py
        && this._sonG === g && this._sonY === y) {
      this.kamera.aspect = g / y;
      this.kamera.updateProjectionMatrix();
      this.silahKamerasi.aspect = g / y;
      this.silahKamerasi.updateProjectionMatrix();
      return;
    }
    this._sonPg = pg; this._sonPy = py;
    this._sonG = g; this._sonY = y;

    this.render.setPixelRatio(1);
    this.tuval.style.width = g + 'px';
    this.tuval.style.height = y + 'px';

    this.render.setSize(pg, py, false);
    this.hedef.setSize(pg, py);
    this.sonIslemMalzemesi.uniforms.uPiksel.value.set(1 / pg, 1 / py);

    this.kamera.aspect = g / y;
    this.kamera.updateProjectionMatrix();
    this.silahKamerasi.aspect = g / y;
    this.silahKamerasi.updateProjectionMatrix();
  }

  /* ------------------------------------------------------------
     Gölgelendirici ön derlemesi

     "Durduk yere takılma"nın en büyük sebeplerinden biri budur:
     bir malzeme sahnede İLK KEZ çizildiğinde WebGL o malzemenin
     gölgelendiricisini derler ve bağlar. Bu, ana iş parçacığını
     100-400 ms kilitleyebilir. İlk düşman göründüğünde, ilk
     patlama olduğunda, ilk kez bir binanın içine girildiğinde
     yaşanan donma tam olarak budur.

     Çözüm: sahne hazırken bütün malzemeleri önceden derle.
     Görünmez nesneler derlenmez, bu yüzden havuzdaki düşmanlar
     derleme süresince geçici olarak görünür yapılır.
     ------------------------------------------------------------ */
  async onDerle(geciciGorunur = []) {
    const gizlenecek = [];
    for (const n of geciciGorunur) {
      if (n && n.visible === false) { n.visible = true; gizlenecek.push(n); }
    }
    /* HATA: derleme, ekrana çizilecekmiş gibi yapılıyordu. Oysa
       sahne ara hedefe (this.hedef) çiziliyor ve three.js bunun
       için AYRI program üretir: önceden derlenenlerin hiçbiri
       kullanılmıyor, her malzeme oyun içinde ilk göründüğünde
       yeniden derleniyordu. */
    const eski = this.render.getRenderTarget();
    const derle = async () => {
      this.render.setRenderTarget(this.hedef);
      const isler = this.render.compileAsync
        ? [this.render.compileAsync(this.sahne, this.kamera), this.render.compileAsync(this.silahSahnesi, this.silahKamerasi)]
        : (this.render.compile(this.sahne, this.kamera), this.render.compile(this.silahSahnesi, this.silahKamerasi), []);
      this.render.setRenderTarget(eski);
      await Promise.all(isler);
    };
    try {
      await derle();
      this._isinmaKaresi();
    } catch (e) {
      console.warn('[motor] ön derleme yapılamadı', e);
    }
    for (const n of gizlenecek) n.visible = false;
  }

  /**
   * Görünür her şeyi, kameranın baktığı yere bakmadan, 8x8 piksellik
   * bir alana bir kez çizer: geometri ve dokular ekran kartına
   * yüklenir, gölge programları da derlenir. Köşeyi ilk dönüşte
   * yaşanan takılmalar yükleme ekranının arkasında kalır.
   */
  _isinmaKaresi() {
    const kirpilan = [], R = this.render;
    this.sahne.traverse((n) => { if (n.frustumCulled) { n.frustumCulled = false; kirpilan.push(n); } });
    const eski = R.getRenderTarget(), golge = R.shadowMap.needsUpdate;
    this.hedef.viewport.set(0, 0, this.hedef.width, this.hedef.height);
    this.hedef.scissorTest = true;
    this.hedef.scissor.set(0, 0, 8, 8);
    R.shadowMap.needsUpdate = true;
    R.setRenderTarget(this.hedef);
    R.render(this.sahne, this.kamera);
    R.render(this.silahSahnesi, this.silahKamerasi);
    this.hedef.scissorTest = false;
    R.setRenderTarget(eski);
    R.shadowMap.needsUpdate = golge;
    for (const n of kirpilan) n.frustumCulled = true;
  }

  /** Güncelleme geri çağrısı ekler: (dt, gecenSure) => void */
  guncelleyiciEkle(fn) { this.guncelleyiciler.add(fn); return () => this.guncelleyiciler.delete(fn); }

  /**
   * Gölge kamerasının kapsadığı mesafeyi değiştirir.
   * Gölge haritasının ÇÖZÜNÜRLÜĞÜNE dokunmaz: yalnızca izdüşüm
   * kutusunu daraltır. Bu yüzden ucuzdur ve takılma yapmaz.
   */
  golgeMesafesiAyarla(d) {
    this._golgeMesafesi = Math.max(20, d);
    const kam = this.gunes.shadow.camera;
    kam.left = -this._golgeMesafesi * 0.5; kam.right = this._golgeMesafesi * 0.5;
    kam.top = this._golgeMesafesi * 0.5; kam.bottom = -this._golgeMesafesi * 0.5;
    kam.near = 1; kam.far = this._golgeMesafesi * 2.6;
    kam.updateProjectionMatrix();
    this.render.shadowMap.needsUpdate = true;
  }

  /** Gölge kamerasını oyuncunun çevresine kaydırır. */
  golgeTakip(konum) {
    const d = this._golgeMesafesi ?? ayarlar.al('golgeMesafesi');
    this.gunes.target.position.copy(konum);
    this.gunes.position.set(
      konum.x - d * 0.55, konum.y + d * 0.72, konum.z + d * 0.42
    );
  }

  kanDurumu(deger) { this._kanDurumu = kistir(deger, 0, 1); }
  vinyet(deger) { this.sonIslemMalzemesi.uniforms.uVinyet.value = deger; }

  basla() {
    if (this.calisiyor) return;
    this.calisiyor = true;
    this.saat.getDelta();
    this._sonKare = performance.now();
    const dongu = (simdi) => {
      if (!this.calisiyor) return;
      this._cerceve = requestAnimationFrame(dongu);

      // kare sınırı
      if (this._hedefKareSuresi > 0) {
        const gecen = (simdi - this._sonKare) / 1000;
        if (gecen < this._hedefKareSuresi - 0.0012) return;
      }
      const dt = Math.min((simdi - this._sonKare) / 1000, 0.1);
      this._sonKare = simdi;
      this.kare(dt, simdi / 1000);
    };
    this._cerceve = requestAnimationFrame(dongu);
  }

  dur() {
    this.calisiyor = false;
    if (this._cerceve) cancelAnimationFrame(this._cerceve);
  }

  kare(dt, zaman) {
    // güncellemeler
    for (const fn of this.guncelleyiciler) {
      try { fn(dt, zaman); } catch (e) { console.error('Güncelleyici hatası:', e); }
    }

    /* Gölge haritası pahalı: her karede değil, üç karede bir
       yenilenir. Göze çarpmaz, kare süresini belirgin düşürür. */
    this._golgeKare = (this._golgeKare ?? 0) + 1;
    if (this.render.shadowMap.enabled) {
      this.render.shadowMap.autoUpdate = false;
      const aralik = this._golgeAraligi || 3;
      this.render.shadowMap.needsUpdate = (this._golgeKare % aralik) === 0;
    }

    const u = this.sonIslemMalzemesi.uniforms;
    u.uZaman.value = zaman;
    u.uKanDurumu.value = this._kanDurumu;
    u.uPozlama.value = this.render.toneMappingExposure;

    // 1) dünyayı hedefe çiz
    this.render.info.reset();
    this._oranUygula();
    this.render.setRenderTarget(this.hedef);
    this.render.clear(true, true, true);
    // Ana menü arka planı tam kapatıyorsa 3B sahneyi çizmeye gerek yok.
    if (this.dunyaGoster !== false) {
      this.render.render(this.sahne, this.kamera);
    }

    // 2) silah katmanını üste çiz (derinlik temizlenerek)
    //    Menüde ve sinematikte silah görünmez.
    if (this.silahGoster !== false) {
      this.render.clearDepth();
      this.render.render(this.silahSahnesi, this.silahKamerasi);
    }

    // 3) son işlem -> ekran
    this.render.setRenderTarget(null);
    this.render.clear(true, true, true);
    this.render.render(this.sonIslemSahnesi, this.sonIslemKamerasi);

    this._dinamikCozunurluk(dt);
    this._otomatikKalite(dt);

    // ölçümler
    this._fpsBirikim += dt; this._fpsKare++;
    if (this._fpsBirikim >= 0.5) {
      this.olcumler.fps = Math.round(this._fpsKare / this._fpsBirikim);
      this.olcumler.kareSuresi = (this._fpsBirikim / this._fpsKare) * 1000;
      this.olcumler.cizimCagri = this.render.info.render.calls;
      this.olcumler.ucgen = this.render.info.render.triangles;
      this._fpsBirikim = 0; this._fpsKare = 0;
    }
  }

  /* ------------------------------------------------------------
     DİNAMİK ÇÖZÜNÜRLÜK
     Hedef doku hiç yeniden ayrılmaz; yalnızca sol alt dilimine
     çizilir, son işlem o dilimi ekrana büyütür. Bu yüzden oran
     her an, donma olmadan değişebilir. Kare süresi hedefi aşınca
     küçülür, rahatlayınca adım adım geri büyür.
     ------------------------------------------------------------ */
  _oranUygula() {
    const o = this._oran ?? 1, g = this.hedef.width, y = this.hedef.height;
    const w = Math.max(2, Math.floor(g * o)), h = Math.max(2, Math.floor(y * o));
    this.hedef.viewport.set(0, 0, w, h);
    this.hedef.scissor.set(0, 0, w, h);
    this.hedef.scissorTest = o < 0.999;
    this.sonIslemMalzemesi.uniforms.uOran.value = o < 0.999 ? w / g : 1;
  }

  _dinamikCozunurluk(dt) {
    if (!ayarlar.al('otomatikKalite')) { this._oran = 1; return; }
    if (dt > 0.25) return;
    const hedef = 1 / Math.max(24, Math.min(Number(ayarlar.al('otomatikKaliteHedefi')) || 60, this._hedefKareSuresi > 0 ? 1 / this._hedefKareSuresi : 240));
    this._doOrt = (this._doOrt ?? hedef) * 0.92 + dt * 0.08;
    this._doSure = (this._doSure ?? 0) + dt;
    if (this._doSure < 0.5) return;
    this._doSure = 0;
    const o = this._oran ?? 1;
    if (this._doOrt > hedef * 1.18 && o > 0.6) {
      /* ne kadar geride kaldıysa o kadar küçül */
      this._oran = Math.max(0.6, o - Math.min(0.12, 0.04 + (this._doOrt / hedef - 1.18) * 0.12));
      this._doBekle = Math.min(30, (this._doBekle ?? 3) * (this._doYukseldi ? 1.8 : 1));
      this._doYukseldi = false; this._doRahat = 0;
    } else if (this._doOrt < hedef * 1.06 && o < 1) {
      this._doRahat = (this._doRahat ?? 0) + 0.5;
      if (this._doRahat >= (this._doBekle ?? 3)) { this._oran = Math.min(1, o + 0.05); this._doRahat = 0; this._doYukseldi = true; }
    }
  }

  /* ------------------------------------------------------------
     Otomatik performans ayarı
     Kare hızı düşerse kaliteyi kademe kademe kısar, rahatlayınca
     geri yükseltir. Kullanıcı ayarlarını kalıcı olarak bozmaz.
     ------------------------------------------------------------ */
  /* ------------------------------------------------------------
     Otomatik performans ayarı

     DİKKAT — buranın kendisi takılma sebebiydi: kademe değişimi
     render hedefini ve gölge haritasını yeniden ayırıyor, bu da
     tek başına 100-300 ms'lik bir donma demek. Eski eşikler çok
     hassastı (yarım saniye 30 FPS altı yetiyordu), her donma yeni
     bir kademe değişimini, o da yeni bir donmayı tetikliyordu;
     kademe 0 ile 4 arasında sürekli gidip geliyordu.

     Yeni kurallar:
      - Kademe değişiminden sonra 6 saniye SOĞUMA: zincir kırılır.
      - Yükleme / sekme donması gibi sıçrama kareleri ölçüme
        katılmaz (dt > 0,25 sn atılır).
      - Acil düşüş gerçekten sürekli olmalı: 2,5 sn boyunca
        kesintisiz 30 FPS altı.
      - Yükseltme için uzun ve rahat bir süre beklenir, böylece
        sınırda gidip gelme olmaz.
     ------------------------------------------------------------ */
  _otomatikKalite(dt) {
    if (!ayarlar.al('otomatikKalite')) {
      this._okAcilBirikim = 0;
      if (this._okKademe) this._okKademeUygula(0);
      return;
    }

    // soğuma: kademe değişiminden hemen sonra ölçüm yapma
    if (this._okSoguma > 0) {
      this._okSoguma -= dt;
      this._okAcilBirikim = 0;
      this._okSure = 0;
      return;
    }

    // sıçrama karesi (yükleme, sekme arkaya alınması, GC) sayılmaz
    if (dt > 0.25) {
      this._okAcilBirikim = 0;
      return;
    }

    const kademe = this._okKademe ?? 0;
    /* Hedef kare hızı ayardan gelir; eşikler ona göre kayar. */
    const hedefFps = Math.max(24, Number(ayarlar.al('otomatikKaliteHedefi')) || 60);
    const hedefSure = 1 / hedefFps;
    const acilSure = 1 / Math.max(20, hedefFps * 0.5);   // yarısının altı = acil
    const dusmeEsigi = hedefSure * 1.3;
    const yukselmeEsigi = hedefSure * 0.75;

    // sürekli hedefin yarısının altı: 2,5 saniye kesintisiz olmalı
    if (dt >= acilSure && kademe < 4) {
      this._okAcilBirikim = (this._okAcilBirikim ?? 0) + dt;
      if (this._okAcilBirikim >= 2.5) {
        this._okAcilBirikim = 0;
        this._okDusme = 0;
        this._okYukselme = 0;
        this._okKademeUygula(kademe + 1);
        return;
      }
    } else {
      this._okAcilBirikim = 0;
    }

    const ort = this._okOrt = (this._okOrt ?? dt) * 0.94 + dt * 0.06;
    this._okSure = (this._okSure ?? 0) + dt;
    if (this._okSure < 1) return;
    this._okSure = 0;

    if (ort > dusmeEsigi && kademe < 4) {
      this._okDusme = (this._okDusme ?? 0) + 1;
      this._okYukselme = 0;
      if (this._okDusme >= 4) { this._okDusme = 0; this._okKademeUygula(kademe + 1); }
    } else if (ort < yukselmeEsigi && kademe > 0) {
      this._okYukselme = (this._okYukselme ?? 0) + 1;
      this._okDusme = 0;
      if (this._okYukselme >= 12) { this._okYukselme = 0; this._okKademeUygula(kademe - 1); }
    } else {
      this._okDusme = 0; this._okYukselme = 0;
    }
  }

  _okKademeUygula(kademe) {
    const eski = this._okKademe ?? 0;
    if (kademe === eski) return;
    this._okKademe = kademe;
    // kademeler: 0 = dokunma, 4 = en hafif
    const golgeDus = [0, 0, 1, 2, 3][kademe] ?? 0;
    const sira = ['kapali', 'dusuk', 'orta', 'yuksek', 'ultra'];

    /* Kademe değişimi render hedefini yeniden ayırır: PAHALI
       (birkaç yüz milisaniye). Eskiden soğuma 6 saniyeydi ve
       sistem bir aşağı bir yukarı gidip her seferinde yeniden
       ayırma yapıyordu; oyuncunun gördüğü "durduk yere takılıp
       birkaç saniyede düzelme" büyük ölçüde buydu. Soğuma
       uzatıldı ve gölge haritası ARTIK YENİDEN BOYUTLANDIRILMIYOR
       (depth texture'ı yeniden ayırmak en pahalı adımdı). */
    this._okSoguma = 14;
    this._okOrt = 1 / 60;
    this._okAcilBirikim = 0;
    this._okDusme = 0;
    this._okYukselme = 0;

    /* ÖLÇÜLDÜ: boyutGuncelle() tek çağrıda 1059 ms sürüyor —
       render hedefi, derinlik tamponu ve son işlem malzemesi
       baştan ayrılıyor, ardından bütün gölgelendiriciler yeniden
       bağlanıyor. "Durduk yere takılıp birkaç saniyede düzelme"
       büyük ölçüde BUYDU: otomatik kalite kademe değiştirdikçe
       oyun bir saniye donuyordu.

       Otomatik kalite artık ÇÖZÜNÜRLÜĞE DOKUNMUYOR. Yalnızca
       yeniden ayırma gerektirmeyen şeyleri kısıyor: gölge
       mesafesi, gölgenin tamamen kapatılması, ortam yansıması.
       Bunlar bedava ve anında. Çözünürlük oyuncunun ayarında
       kalır; gerçekten yetmiyorsa oyuncuya bir kez söylenir. */
    if (kademe >= 3 && !this._olcekUyarisi) {
      this._olcekUyarisi = true;
      this.olaylar?.kaliteUyarisi?.();
    }

    /* ÖLÇÜLDÜ: sahne.environment'ı ya da gölgeyi AÇIP KAPATMAK
       malzeme tanımlarını (define) değiştirir; WebGL o anda
       sahnedeki BÜTÜN gölgelendiricileri yeniden derler. Tek bir
       render çağrısı 1,6 saniye sürüyordu. Otomatik kalite artık
       yeniden derleme tetikleyen hiçbir şeye dokunmuyor. */

    /* Gölge: çözünürlük DEĞİŞTİRİLMEZ (yeniden ayırma pahalı),
       bunun yerine gölge mesafesi kısaltılır — aynı kazancın
       büyük kısmını takılmasız verir. En ağır kademede gölge
       tamamen kapanır. */
    const temel = sira.indexOf(ayarlar.al('golgeKalitesi'));
    const kapali = (temel <= 0 && temel !== -1);
    /* shadowMap.enabled ve gunes.castShadow ÇALIŞIRKEN
       değiştirilmez: ikisi de tam yeniden derleme tetikler. */
    if (!kapali) {
      const mesafe = (Number(ayarlar.al('golgeMesafesi')) || 85)
        * [1, 0.85, 0.7, 0.55, 0.45][kademe];
      this.golgeMesafesiAyarla?.(mesafe);
    }

    this.olaylar?.emit?.('kaliteDegisti', kademe);
    if (kademe > 0) console.info('[BORGENEKON] otomatik performans kademesi:', kademe);
  }

  yikim() {
    this.dur();
    window.removeEventListener('resize', this._boyutlandir);
    this.hedef.dispose();
    this.render.dispose();
  }
}

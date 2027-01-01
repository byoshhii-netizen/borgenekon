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
import { SonIslem } from './SonIslem.js';
import { GolgeOnbellek } from './Golge.js';
import { DugumYoneticisi } from './Dugum.js';
import { AYRINTI_ORANI } from './Birlestir.js';
import { MOBIL } from './Donanim.js';

golgelendiricileriHafiflet();

/** Eldeki silahın ve kolun gece tabanı: dünyaya göre ne kadar okunur kalacağı. */
export const SILAH_ISIK = { taban: 0.055, yeralti: 0.12, yansimasiz: 0.42 };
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
    this.golge = new GolgeOnbellek(this);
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
    /* Hata denetimi her yeni programda ekran kartını bekletir (senkron
       sorgu); geliştirme adresinde açık, oyuncuda kapalıdır. */
    this.render.debug.checkShaderErrors = /[?&]denetle/.test(location.search);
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
    if (ayarlar.sade) adet = MOBIL ? 2 : 4;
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
    this.parlamaIsiklari ??= this._isikHavuzu.splice(ayarlar.sade ? -1 : -2, 2);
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
      l.position.copy(a.v.konum); l.userData.dis = a.v.dis;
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
    this.dugumler = new DugumYoneticisi(this.sahne);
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
    this.gunes.shadow.bias = -0.0004;
    this.gunes.shadow.normalBias = 0.06;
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
    this.silahSahnesi.add(sIsik); this._sI = sIsik;
    const sDolgu = new THREE.DirectionalLight(0xbcd4e8, 0.85);
    sDolgu.position.set(1.1, -0.4, -0.8);
    this.silahSahnesi.add(sDolgu);
    this.silahSahnesi.add(this._sGok = new THREE.HemisphereLight(0xc4d2dc, 0x8a7a62, 1.5)); this._sD = sDolgu;
  }

  /** Eldeki silah dünyanın güneşini alır: dönünce ışık namlunun üstünde gezer. Gölgede ve gece bile okunur kalır. */
  _silahIsigi() {
    const g = this.gunes, q = this._sQ ??= new THREE.Quaternion(), v = this._sV ??= new THREE.Vector3(); if (!this._sI) return; v.copy(g.position).sub(g.target.position).normalize().applyQuaternion(q.copy(this.kamera.quaternion).invert());
    /* arkadan gelen güneş silahı kapkara bırakmasın: biraz göze doğru çekilir */ v.z = Math.max(v.z, -0.15) + 0.35; v.y = Math.max(v.y, 0.25); this._sI.position.copy(v.normalize()); const G = this.gokIsigi, P = SILAH_ISIK, T = P.taban + (this._yeralti ? P.yeralti : 0) + /* yansıma kapalıyken (düşük ayar) gece silah ve kol simsiyah kalıyordu */ (ayarlar.al('ortamYansimasi') === false ? P.yansimasiz * (this.geceOrani ?? 0) : 0), E = this._sE ??= new THREE.Color(), W = this._sW ??= new THREE.Vector3();
    /* Silah sahnesi dünyanın ışık ölçüsünü birebir alır: güneş ya da ay, göğün rengi, yerin yansıması. */ this._sI.color.copy(g.color); this._sI.intensity = g.intensity * 0.82;
    /* yakındaki lambalar da kolu aydınlatır (dünyadaki havuzdan) */ E.setRGB(0, 0, 0); for (const l of this._isikHavuzu ?? []) { if (l.intensity < 0.02) continue; const d = l.getWorldPosition(W).distanceTo(this.kamera.position), m = l.distance || 14; if (d > m) continue; const y = l.intensity / (1 + d * d) * (1 - (d / m) ** 4) ** 2; E.r += l.color.r * y; E.g += l.color.g * y; E.b += l.color.b * y; }
    const L = this._sL ??= E.clone(); L.lerp(E, 0.12); const k = 0.95 * G.intensity, eL = L.r * 0.21 + L.g * 0.72 + L.b * 0.07, S = (G.color.r * 0.21 + G.color.g * 0.72 + G.color.b * 0.07) * G.intensity / 1.19;
    this._sGok.intensity = 1; this._sGok.color.setRGB(G.color.r * k + L.r * 1.2 + T * 0.92, G.color.g * k + L.g * 1.2 + T * 0.98, G.color.b * k + L.b * 1.2 + T * 1.1); this._sGok.groundColor.setRGB(G.groundColor.r * k + L.r * 0.4 + T * 0.6, G.groundColor.g * k + L.g * 0.4 + T * 0.55, G.groundColor.b * k + L.b * 0.4 + T * 0.5);
    this._sD.intensity = 1; this._sD.color.setRGB(G.color.r * k * 0.5 + L.r * 0.4 + T * 0.3, G.color.g * k * 0.5 + L.g * 0.4 + T * 0.3, G.color.b * k * 0.5 + L.b * 0.4 + T * 0.34); this.silahSahnesi.environmentIntensity = Math.min(0.74, 0.74 * S ** 0.8 + eL * 0.3 + T * 0.5);
  }

  _sonIslemOlustur() {
    this.sonIslem = new SonIslem(this);
    this.hedef = this.sonIslem.hedef;
    this.sonIslemMalzemesi = this.sonIslem.malzeme;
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
    this.kamera.far = a.gorusMesafesi; this._ayrintiKur();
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
      this.gunes.shadow.mapSize.set(coz, coz);   // haritalar: Golge.js
    }
    this.gunes.castShadow = coz > 0;
    if (this.golge) this.golge.U.castShadow = coz > 0;
    this.golgeMesafesiAyarla(a.golgeMesafesi);
    this._ortamImza = undefined;   // yansıma ayarı değişmiş olabilir

    // Son işlem
    const u = this.sonIslemMalzemesi.uniforms;
    const b = this.sonIslem.mBir.uniforms;
    b.uParlaklik.value = a.parlaklik;
    b.uKontrast.value = a.kontrast;
    this.sonIslem.aoAcik = a.koseGolgesi !== false;
    this.sonIslem.parlamaAcik = a.isikParlamasi !== false;
    u.uKeskin.value = 0.3 * (a.keskinlik ?? 0.55);
    u.uTanecik.value = a.sinematikCubuk ? 0.022 : 0;
    u.uFxaa.value = a.kenarYumusatma === 'fxaa' ? 1 : 0;

    // MSAA
    const ornek = ayarlar.msaaOrnek;
    if (this.hedef.samples !== ornek) {
      this.hedef.samples = ornek;
      this.hedef.dispose();
    }

    // Kare sınırı
    this._hedefKareSuresi = a.kareSiniri > 0 ? 1 / a.kareSiniri : 0;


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
        /* Tam ekranda harfler ve F tuşları da oyunundur: Ctrl+W, Ctrl+T,
           Ctrl+N tarayıcıya gitmez. Alt+Tab ve Windows tuşu serbesttir. */
        await navigator.keyboard.lock(['Escape', 'ControlLeft', 'ControlRight', 'ShiftLeft', 'Space', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((k) => (k.length === 1 ? 'Key' + k : k))
          .concat([...'0123456789'].map((k) => 'Digit' + k), Array.from({ length: 11 }, (_, i) => 'F' + (i + 1))));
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
    const olcek = Math.max(this.tamCoz ? 1 : 0, kistir(ayarlar.al('cozunurlukOlcegi') ?? 1, 0.4, 2)); /* tamCoz: SİHA kamerası küçültülmüş görüntüyle bakmasın */
    const dpr = MOBIL ? 1 : kistir(window.devicePixelRatio || 1, 1, 1.25);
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
    this.sonIslem.boyut(pg, py);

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
  /** yalniz: yalnız verilen kökler derlenir ve ısıtılır. Oyun akarken çağrılınca bütün dünyayı
      baştan sona çizdirmek (budama kapalı, milyonlarca üçgen) başlı başına bir takılmaydı. */
  async onDerle(geciciGorunur = [], yalniz = false) {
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
      const M = [];
      try { if (yalniz) for (const n of geciciGorunur) M.push(...(this.render.compile(n, this.kamera, this.sahne) ?? [])); else for (const [s, k] of [[this.sahne, this.kamera], [this.silahSahnesi, this.silahKamerasi]]) M.push(...(this.render.compile(s, k) ?? [])); }
      finally { this.render.setRenderTarget(eski); }
      await this._programBekle(new Set(M));
    };
    try {
      await derle();
      this._isinmaKaresi(yalniz ? geciciGorunur : null);
    } catch (e) {
      console.warn('[motor] ön derleme yapılamadı', e);
    } finally { for (const n of gizlenecek) n.visible = false; }
  }

  /**
   * Programlar bağlanana kadar bekler. three.js'in compileAsync'i burada
   * kullanılmaz: beklerken bir malzeme atılırsa (biten patlama, değişen
   * silah) "reading 'isReady'" hatasıyla ölüyor, sözü hiç tutulmuyordu.
   * O zaman geçici olarak açılan düşman modelleri sahnede açık kalıyor,
   * sonraki türler de hiç derlenmediği için çatışmada oyun takılıyordu.
   */
  async _programBekle(M, enCok = 9000) {
    const P = this.render.properties, son = performance.now() + enCok;
    for (;;) {
      for (const m of M) { const p = P.get(m).currentProgram; if (!p || p.isReady()) M.delete(m); }
      if (!M.size || performance.now() > son) return;
      await new Promise((c) => setTimeout(c, 12));
    }
  }

  /**
   * Görünür her şeyi, kameranın baktığı yere bakmadan, 8x8 piksellik
   * bir alana bir kez çizer: geometri ve dokular ekran kartına
   * yüklenir, gölge programları da derlenir. Köşeyi ilk dönüşte
   * yaşanan takılmalar yükleme ekranının arkasında kalır.
   */
  _isinmaKaresi(kokler = null) {
    const kirpilan = [], R = this.render, KAT9 = 9, maske = this.kamera.layers.mask;
    if (kokler) { for (const k of kokler) k?.traverse((n) => { n.layers.enable(KAT9); if (n.frustumCulled) { n.frustumCulled = false; kirpilan.push(n); } }); this.sahne.traverse((n) => { if (n.isLight) n.layers.enable(KAT9); }); this.kamera.layers.set(KAT9); }
    else this.sahne.traverse((n) => { if (n.frustumCulled) { n.frustumCulled = false; kirpilan.push(n); } });
    const eski = R.getRenderTarget(), _ = 0;
    this.hedef.viewport.set(0, 0, this.hedef.width, this.hedef.height);
    this.hedef.scissorTest = true;
    this.hedef.scissor.set(0, 0, 8, 8);
    R.setRenderTarget(this.hedef);
    R.render(this.sahne, this.kamera);
    if (kokler) { this.kamera.layers.mask = maske; for (const k of kokler) k?.traverse((n) => n.layers.disable(KAT9)); this.sahne.traverse((n) => { if (n.isLight) n.layers.disable(KAT9); }); } else R.render(this.silahSahnesi, this.silahKamerasi);
    this.hedef.scissorTest = false;
    R.setRenderTarget(eski);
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
    /* en dar yumuşaklık yerde altı santim; harita sıklaştıkça piksel sayısı artar */
    this.gunes.shadow.radius = Math.max(1.6, 0.06 * this.gunes.shadow.mapSize.x / this._golgeMesafesi);
    this.golge?.tazele();
  }

  /** Gölge haritası bu noktanın çevresini örter (bkz. Golge.js). */
  golgeTakip(konum) { (this._golgeMerkez ??= new THREE.Vector3()).copy(konum); }

  kanDurumu(deger) { this._kanDurumu = kistir(deger, 0, 1); }
  _pencereAc(p) { const R = this.render, h = this.hedef, v = h.viewport, r = this._pnR ??= new THREE.Color(), a = R.getClearAlpha(); this._pnT = h.scissorTest; R.getClearColor(r); h.scissorTest = false; R.setRenderTarget(h); R.setClearColor(0x05090b, 1); R.clear(); R.setClearColor(r, a); h.scissor.set(v.x + p.x * v.z, v.y + p.y * v.w, p.w * v.z, p.h * v.w); h.scissorTest = true; R.setRenderTarget(h); }
  _pencereKapa() { const h = this.hedef; h.scissorTest = this._pnT; h.scissor.copy(h.viewport); this.render.setRenderTarget(h); }
  /** Tablet, pencerenin dört yanına çizilir; ortası canlı görüntüdür. */
  _cevreCiz(p) { const R = this.render, h = this.hedef, v = h.viewport, L = [[0, 0, 1, p.y], [0, p.y + p.h, 1, 1 - p.y - p.h], [0, p.y, p.x, p.h], [p.x + p.w, p.y, 1 - p.x - p.w, p.h]], ac = R.autoClear, es = h.scissorTest; h.scissorTest = true; R.autoClear = false; for (const [x, y, w, b] of L) { if (w <= 0.001 || b <= 0.001) continue; h.scissor.set(v.x + x * v.z, v.y + y * v.w, w * v.z, b * v.w); R.setRenderTarget(h); R.render(this.silahSahnesi, this.silahKamerasi); } R.autoClear = ac; h.scissorTest = es; h.scissor.copy(v); R.setRenderTarget(h); }
  /** Dürbün tüpünün dışı bulanık. r: ekran yüksekliğine oran, 0 kapalı. */
  durbunBulanik(r, x = 0.5, y = 0.5) { this.sonIslemMalzemesi.uniforms.uDurbun.value.set(x, y, r, ayarlar.sade ? 0.014 : 0.030); }
  vinyet(deger) { this.sonIslemMalzemesi.uniforms.uVinyet.value = deger; }

  /** Ayarlar ekranı için: çalışan ekran kartı ve gerçek çözünürlük. */
  donanimBilgisi() {
    if (!this._gpuAd) {
      const gl = this.render.getContext(), u = gl.getExtension('WEBGL_debug_renderer_info');
      const ham = String(u ? gl.getParameter(u.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      this._gpuHam = ham; this._gpuAd = (/ANGLE \([^,]*, ?([^,]*?)( Direct3D| \(0x|, |\)$)/.exec(ham)?.[1] ?? ham).replace(/\(TM\)|\(R\)/g, '').trim();
    }
    const o = this._oran ?? 1;
    const km = this._gpuMs, is = this._islemci; return { ad: this._gpuAd, fps: this.olcumler.fps, sure: `işlemci ${is ? is.toFixed(1) : '–'} ms${km !== undefined ? `, ekran kartı ${km.toFixed(1)} ms` : ''}`, cozunurluk: `${Math.round(this.hedef.width * o)}×${Math.round(this.hedef.height * o)} çiziliyor`,
      tumlesik: /Intel.*(HD|UHD|Iris)|Radeon ?(Graphics|Vega \d+ Graphics)|Vega \d+ (Mobile )?Graphics/i.test(this._gpuHam) && !/Arc/i.test(this._gpuHam),
      yazilim: /SwiftShader|Basic Render|llvmpipe|Software/i.test(this._gpuHam) };
  }

  basla() {
    if (this.calisiyor) return;
    this.calisiyor = true;
    this.saat.getDelta();
    this._sonKare = performance.now();
    const dongu = (simdi) => {
      if (!this.calisiyor) return;
      this._cerceve = requestAnimationFrame(dongu);

      /* Kare sınırı ekranın tazelemesine BÖLÜNEREK uygulanır. 144 Hz
         ekranda "60 kare" demek kimi karenin 2, kiminin 3 tazeleme
         beklemesiydi: sayaç 60 derken görüntü titreyerek akıyordu. */
      const ara = simdi - (this._sonCerceve ?? simdi); this._sonCerceve = simdi;
      if (ara > 2 && ara < 40) this._tazeleme = Math.min((this._tazeleme ?? ara) * 1.02, (this._tazeleme ?? ara) * 0.97 + ara * 0.03);
      if (this._hedefKareSuresi > 0 && this._tazeleme) {
        const bol = Math.max(1, Math.round(this._hedefKareSuresi * 1000 / this._tazeleme - 0.12));
        this._bolSayac = (this._bolSayac ?? 0) + 1;
        if (this._bolSayac < bol && simdi - this._sonKare < this._hedefKareSuresi * 1000 - 1) return;
        this._bolSayac = 0;
      }
      const dt = Math.max(0, Math.min((simdi - this._sonKare) / 1000, 0.1));      // ilk karede saat geri gidebilir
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
    const bas = performance.now();
    // güncellemeler
    for (const fn of this.guncelleyiciler) {
      try { fn(dt, zaman); } catch (e) { console.error('Güncelleyici hatası:', e); }
    }

    const u = this.sonIslemMalzemesi.uniforms;
    u.uZaman.value = zaman % 1000;
    u.uKanDurumu.value = this._kanDurumu; u.uBaygin.value = this.bayginlik ?? 0; { const h = this.damlaHedef ?? 0; this._dml = (this._dml ?? 0) + (h - (this._dml ?? 0)) * Math.min(1, (this._cizDt ?? 0.016) * (h > (this._dml ?? 0) ? 0.35 : 0.6)); u.uDamla.value = this._dml; }
    this._cizDt = dt; this._saatBasla(); this.ciz(null); this._saatBitir();
    this._islemci = (this._islemci ?? 8) * 0.95 + Math.min(60, performance.now() - bas) * 0.05;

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

  /** Dünya + silah + son işlem. hedef null ise ekrana. */
  ciz(hedef = null) {
    const R = this.render, S = this.sonIslem;
    S.poz.value = R.toneMappingExposure;
    R.info.reset();
    this._oranUygula();
    R.setRenderTarget(this.hedef);
    R.clear(true, true, true);
    /* Komuta masası: dünya yerine güvenlik kameraları çizilir. */
    if (this.komuta && !hedef) { this.komuta(R); return; }
    /* Silah menüsü ve cephanelik: dünya yerine stüdyo çizilir. */
    if (this.vitrin && !hedef) {
      const g = S.mBir.uniforms.uGece.value, p = S.poz.value; S.mBir.uniforms.uGece.value = 0; S.poz.value = 1;
      S.hizAyarla(null); this.vitrin.ciz(R); S.bitir(null);
      S.mBir.uniforms.uGece.value = g; S.poz.value = p;
      return;
    }
    /* Menü arka planı ekranı kapatıyorsa 3B sahne çizilmez. */
    if (this.dunyaGoster !== false) {
      this.basUstuGizle?.() ? this.kamera.layers.disable(1) : this.kamera.layers.enable(1);      // isimler, can barları
      if (!hedef) { this.kamera.updateMatrixWorld(); this.kamera.matrixWorldInverse.copy(this.kamera.matrixWorld).invert(); this.yansima?.ciz(this.kamera, this._cizDt ?? 1 / 60); R.setRenderTarget(this.hedef); this.ortme?.guncelle(this.kamera); }
      /* radar sayfası: dünya yalnız sayfadaki pencereye çizilir (ui/RadarSayfa.js) */ const pn = !hedef && this.pencere; const bd = !hedef && !pn && this.bulutDenizi?.ciz(this.kamera, this.hedef) ? this.bulutDenizi : null; if (bd) bd.goster(true); if (pn) this._pencereAc(pn); R.render(this.sahne, this.kamera); if (bd) bd.goster(false); this.ortme?.bitir(); if (pn) this._pencereKapa();
      S.koseGolgesi(this.kamera); if (this.hacim && !hedef) this.hacim.ciz(this.kamera, this._cizDt ?? 1 / 60); else S.hizAyarla(null);
      R.setRenderTarget(this.hedef);
    }
    S.mBir.uniforms.uSilah.value = this.silahGoster !== false ? 1 : 0;
    if (this.silahGoster !== false) {
      R.clearDepth();
      this._silahIsigi(); const ys = this.yalnizSilah; let giz = null; if (ys) { giz = []; for (const n of this.silahSahnesi.children) if (n !== ys && !n.isLight && n.visible) { n.visible = false; giz.push(n); } } if (!hedef && this.pencere) this._cevreCiz(this.pencere); else R.render(this.silahSahnesi, this.silahKamerasi); if (giz) for (const n of giz) n.visible = true;
    }
    S.bitir(hedef);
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
    this.sonIslem.oran.value = o < 0.999 ? w / g : 1;
  }

  /* Ekran kartının bu kareye harcadığı gerçek süre (destekleyen
     tarayıcıda). Yük işlemcideyse çözünürlük düşürmek boşunadır:
     görüntü bozulur, oyun hızlanmaz. */
  _saatBasla() {
    if (this._sa === undefined) { const gl = this.render.getContext(); this._sa = gl.getExtension('EXT_disjoint_timer_query_webgl2') ?? null; this._sq = []; }
    if (!this._sa || this._sAcik || (this._sn = ((this._sn ?? 0) + 1) % 10)) return; const gl = this.render.getContext();
    for (let i = this._sq.length - 1; i >= 0; i--) { const q = this._sq[i]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) continue; { /* GPU_DISJOINT sorulmaz: getParameter kartın bitmesini bekletir, sapan değeri sınır eler */ const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; if (ms > 0 && ms < 400) this._gpuMs = (this._gpuMs ?? ms) * 0.8 + ms * 0.2; } gl.deleteQuery(q); this._sq.splice(i, 1); }
    if (this._sq.length > 4) return; this._sAcik = gl.createQuery(); gl.beginQuery(this._sa.TIME_ELAPSED_EXT, this._sAcik);
  }
  _saatBitir() { if (!this._sAcik) return; const gl = this.render.getContext(); gl.endQuery(this._sa.TIME_ELAPSED_EXT); this._sq.push(this._sAcik); this._sAcik = null; }

  _dinamikCozunurluk(dt) {
    if (!ayarlar.al('otomatikKalite')) { this._oran = 1; return; }
    if (dt > 0.25) return;
    const hedef = 1 / Math.max(24, Math.min(Number(ayarlar.al('otomatikKaliteHedefi')) || 60, this._hedefKareSuresi > 0 ? 1 / this._hedefKareSuresi : 240));
    this._doOrt = (this._doOrt ?? hedef) * 0.92 + dt * 0.08;
    this._doSure = (this._doSure ?? 0) + dt;
    if (this._doSure < 0.5) return;
    this._doSure = 0;
    const o = this._oran ?? 1, kart = this._gpuMs, olc = Math.max(0.4, ayarlar.al('cozunurlukOlcegi') ?? 1), taban = Math.min(1, (Number(ayarlar.al('enAzCozunurluk')) || 0.9) / olc);
    /* önce kalite kademeleri iner, çözünürlük en son ve en çok netlik korumasına kadar */ const EN_AZ = MOBIL ? Math.min(0.6, taban) : (this._okKademe ?? 0) < 3 ? Math.max(taban, 0.94) : this.tamCoz ? Math.max(taban, 0.85) : taban; if (o < taban) this._oran = taban;
    /* kart süresi biliniyorsa ona, bilinmiyorsa işlemcinin boşluğuna bakılır */
    const kartSucu = kart !== undefined ? kart > hedef * 820 : (this._islemci ?? 0) < hedef * 620;
    if (this._doOrt > hedef * 1.18 && o > EN_AZ && kartSucu) {
      /* ne kadar geride kaldıysa o kadar küçül */
      this._oran = Math.max(EN_AZ, o - Math.min(0.12, 0.04 + (this._doOrt / hedef - 1.18) * 0.12));
      this._doBekle = Math.min(30, (this._doBekle ?? 3) * (this._doYukseldi ? 1.8 : 1));
      this._doYukseldi = false; this._doRahat = 0;
    } else if (o < 1 && (kart !== undefined ? kart < hedef * 640 : this._doOrt < hedef * 1.06)) {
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
    if (dt >= acilSure && kademe < 6) {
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

    if (ort > dusmeEsigi && kademe < 6) {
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

  /** Uzaktaki ufak parçaların çizildiği uzaklık: seçilen ayar ile otomatik kademenin çarpımı. */
  _ayrintiKur() { AYRINTI_ORANI.k = ([1, 0.82, 0.66, 0.52, 0.42, 0.30, 0.20][this._okKademe ?? 0] ?? 0.2) * (ayarlar.tost ? 0.2 : ayarlar.sade ? (ayarlar.al('golgeKalitesi') === 'kapali' ? 0.74 : 0.86) : 1); }

  _okKademeUygula(kademe) {
    const eski = this._okKademe ?? 0;
    if (kademe === eski) return;
    this._okKademe = kademe;
    this.sonIslem.kis = kademe;          // köşe gölgesi ve parlama kademeyle kısılır
    this._ayrintiKur();      // uzaktaki ufak üçgenler ve ot telleri de
    // kademeler: 0 = dokunma, 4 = en hafif
    const golgeDus = [0, 0, 1, 2, 3, 4, 4][kademe] ?? 0;
    const sira = ['kapali', 'dusuk', 'orta', 'yuksek', 'ultra'];

    /* Kademe değişimi render hedefini yeniden ayırır: PAHALI
       (birkaç yüz milisaniye). Eskiden soğuma 6 saniyeydi ve
       sistem bir aşağı bir yukarı gidip her seferinde yeniden
       ayırma yapıyordu; oyuncunun gördüğü "durduk yere takılıp
       birkaç saniyede düzelme" büyük ölçüde buydu. Soğuma
       uzatıldı ve gölge haritası ARTIK YENİDEN BOYUTLANDIRILMIYOR
       (depth texture'ı yeniden ayırmak en pahalı adımdı). */
    this._okSoguma = kademe > eski ? 5 : 14;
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
        * ([1, 0.85, 0.7, 0.55, 0.45, 0.36, 0.28][kademe] ?? 0.28);
      this.golgeMesafesiAyarla?.(mesafe);
    }

    this.olaylar?.emit?.('kaliteDegisti', kademe);
    if (kademe > 0) console.info('[BORGENEKON] otomatik performans kademesi:', kademe);
  }

  yikim() {
    this.dur();
    window.removeEventListener('resize', this._boyutlandir);
    this.sonIslem.yikim();
    this.render.dispose();
  }
}

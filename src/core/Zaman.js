/* ============================================================
   BORGENEKON — zaman ve hava sistemi

   Oyun içinde akan bir saat, buna bağlı gün/gece aydınlatması
   ve dalgalara göre değişen hava durumu. Yağmur, sis, fırtına
   ve şimşek efektleri buradan sürülür.
   ============================================================ */

import * as THREE from 'three';
import { OlayYayici, kistir, karistir, rastgele, rastgeleSec, isaretliRastgele } from './Utils.js';
import { ayarlar } from './Settings.js';
import { ses } from './Audio.js';
import { ATMOS } from './Hafif.js';

/* ------------------------------------------------------------
   Gün içindeki aydınlatma anahtarları
   Saat sırayla artar; aradaki değerler karıştırılır.
   ------------------------------------------------------------ */
const GUN_ANAHTARLARI = [
  { saat: 0.0,  ad: 'GECE',        ufuk: 0x050810, tepe: 0x010308, gunes: 0x16294a, gunesGuc: 0.02,
    gokRenk: 0x0a1120, yerRenk: 0x030407, hemi: 0.052, sisRenk: 0x03050a, sisCarpan: 1.6,
    pozlama: 0.70, yildiz: 1.0, ayGuc: 1.0 },
  { saat: 4.6,  ad: 'ŞAFAK ÖNCESİ', ufuk: 0x171b2c, tepe: 0x04070f, gunes: 0x3f4466, gunesGuc: 0.08,
    gokRenk: 0x18203a, yerRenk: 0x090b10, hemi: 0.14, sisRenk: 0x0d1220, sisCarpan: 1.75,
    pozlama: 0.82, yildiz: 0.55, ayGuc: 0.6 },
  { saat: 6.2,  ad: 'ŞAFAK',       ufuk: 0xe08a4e, tepe: 0x24456c, gunes: 0xffc089, gunesGuc: 1.5,
    gokRenk: 0x7f9ec0, yerRenk: 0x5c4b33, hemi: 0.95, sisRenk: 0xcfa079, sisCarpan: 1.25,
    pozlama: 1.08, yildiz: 0.12, ayGuc: 0.12 },
  { saat: 8.0,  ad: 'SABAH',       ufuk: 0xc3cfd8, tepe: 0x3f7cb4, gunes: 0xffe9c4, gunesGuc: 3.7,
    gokRenk: 0x9cc0dd, yerRenk: 0x6f6148, hemi: 1.25, sisRenk: 0xc3cfd8, sisCarpan: 0.9,
    pozlama: 1.0, yildiz: 0, ayGuc: 0 },
  { saat: 12.5, ad: 'ÖĞLE',        ufuk: 0xb6cadb, tepe: 0x2f6cae, gunes: 0xfff3dc, gunesGuc: 4.2,
    gokRenk: 0xa8c8e4, yerRenk: 0x7d6e51, hemi: 1.45, sisRenk: 0xbdd0de, sisCarpan: 0.72,
    pozlama: 0.96, yildiz: 0, ayGuc: 0 },
  { saat: 16.8, ad: 'İKİNDİ',      ufuk: 0xdcbf96, tepe: 0x3b6ea4, gunes: 0xffd9a0, gunesGuc: 3.5,
    gokRenk: 0x9db9d4, yerRenk: 0x7a6343, hemi: 1.15, sisRenk: 0xd3bb9b, sisCarpan: 0.9,
    pozlama: 1.02, yildiz: 0, ayGuc: 0 },
  { saat: 19.2, ad: 'GÜN BATIMI',  ufuk: 0xc4542a, tepe: 0x192341, gunes: 0xff8f48, gunesGuc: 1.05,
    gokRenk: 0x56648c, yerRenk: 0x3b2c1f, hemi: 0.58, sisRenk: 0x9c5c38, sisCarpan: 1.3,
    pozlama: 1.02, yildiz: 0.22, ayGuc: 0.35 },
  { saat: 21.0, ad: 'AKŞAM',       ufuk: 0x241d2d, tepe: 0x060a16, gunes: 0x283153, gunesGuc: 0.1,
    gokRenk: 0x1a2438, yerRenk: 0x0a0c11, hemi: 0.16, sisRenk: 0x10141f, sisCarpan: 1.5,
    pozlama: 0.9, yildiz: 0.7, ayGuc: 0.85 },
  { saat: 24.0, ad: 'GECE',        ufuk: 0x050810, tepe: 0x010308, gunes: 0x16294a, gunesGuc: 0.02,
    gokRenk: 0x0b1424, yerRenk: 0x04060a, hemi: 0.085, sisRenk: 0x04070d, sisCarpan: 1.5,
    pozlama: 0.86, yildiz: 1.0, ayGuc: 1.0 }
];

/* ------------------------------------------------------------
   Hava durumları
   ------------------------------------------------------------ */
export const HAVA_DURUMLARI = {
  acik:     { ad: 'AÇIK',          ikon: '☀', bulut: 0.42, bulutKoyu: 0.05, isikCarpan: 1.0,  sisCarpan: 1.0,  yagmur: 0,    ruzgar: 0.25, simsek: 0 },
  parcali:  { ad: 'PARÇALI',       ikon: '⛅', bulut: 0.72, bulutKoyu: 0.3,  isikCarpan: 0.88, sisCarpan: 1.15, yagmur: 0,    ruzgar: 0.4,  simsek: 0 },
  kapali:   { ad: 'KAPALI',        ikon: '☁', bulut: 0.95, bulutKoyu: 0.72, isikCarpan: 0.52, sisCarpan: 1.6,  yagmur: 0,    ruzgar: 0.5,  simsek: 0 },
  sis:      { ad: 'SİSLİ',         ikon: '≋', bulut: 0.85, bulutKoyu: 0.5,  isikCarpan: 0.6,  sisCarpan: 3.6,  yagmur: 0,    ruzgar: 0.15, simsek: 0 },
  yagmur:   { ad: 'YAĞMURLU',      ikon: '☂', bulut: 1.0,  bulutKoyu: 0.85, isikCarpan: 0.42, sisCarpan: 2.3,  yagmur: 0.65, ruzgar: 0.7,  simsek: 0.06 },
  firtina:  { ad: 'FIRTINA',       ikon: '⚡', bulut: 1.0,  bulutKoyu: 1.0,  isikCarpan: 0.3,  sisCarpan: 3.0,  yagmur: 1.0,  ruzgar: 1.0,  simsek: 0.42 }
};

/* Dalga ilerledikçe havanın sertleşme olasılıkları */
function havaHavuzu(dalga) {
  if (dalga <= 2) return ['acik', 'acik', 'parcali'];
  if (dalga <= 5) return ['acik', 'parcali', 'parcali', 'kapali'];
  if (dalga <= 9) return ['parcali', 'kapali', 'kapali', 'sis', 'yagmur'];
  if (dalga <= 14) return ['kapali', 'sis', 'yagmur', 'yagmur', 'firtina'];
  return ['yagmur', 'firtina', 'firtina', 'kapali', 'sis'];
}

/* ============================================================ */
export class ZamanSistemi extends OlayYayici {
  /**
   * @param {Motor} motor
   * @param {Gokyuzu} gokyuzu
   */
  constructor(motor, gokyuzu) {
    super();
    this.motor = motor;
    this.gokyuzu = gokyuzu;

    this.saat = 6.2;                 // 0–24
    this.gun = 1;
    // 1 gerçek saniye = 0.3 oyun dakikası -> bir oyun günü ~80 dakika
    this.dakikaHizi = 0.3;
    this.duraklatildi = false;

    this.hava = 'acik';
    this.hedefHava = 'acik';
    this.havaGecis = 1;              // 0–1 karışım
    this.oncekiHava = 'acik';
    this.havaSayaci = rastgele(140, 260);

    this._simsekSayaci = rastgele(6, 18);
    this._simsekParlama = 0;
    this._gecici = new THREE.Color();
    this._gecici2 = new THREE.Color();

    this._yagmurKur();
    this.aniUygula();
  }

  /* ------------------------------------------------------------
     Yağmur parçacıkları (kamerayı takip eden kutu içinde)
     ------------------------------------------------------------ */
  _yagmurKur() {
    const adet = 7000;
    this.yagmurAdet = adet;
    const geo = new THREE.BufferGeometry();
    const konum = new Float32Array(adet * 3);
    const hiz = new Float32Array(adet);
    this.yagmurAlan = { g: 46, y: 26 };
    for (let i = 0; i < adet; i++) {
      konum[i * 3] = rastgele(-this.yagmurAlan.g, this.yagmurAlan.g);
      konum[i * 3 + 1] = rastgele(0, this.yagmurAlan.y);
      konum[i * 3 + 2] = rastgele(-this.yagmurAlan.g, this.yagmurAlan.g);
      hiz[i] = rastgele(0.75, 1.3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    geo.setAttribute('hizCarpan', new THREE.BufferAttribute(hiz, 1));

    this.yagmurMalzeme = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uYogunluk: { value: 0 },
        uRenk: { value: new THREE.Color(0x9fb4c4) },
        uUzunluk: { value: 1.0 }
      },
      vertexShader: /* glsl */`
        attribute float hizCarpan;
        varying float vAlfa;
        uniform float uYogunluk;
        void main(){
          vAlfa = uYogunluk * (0.35 + hizCarpan * 0.4);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = max(1.0, 130.0 * hizCarpan / max(-mv.z, 1.0));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        precision mediump float;
        varying float vAlfa;
        uniform vec3 uRenk;
        void main(){
          vec2 d = gl_PointCoord - vec2(0.5);
          // dikey ince damla
          float m = smoothstep(0.5, 0.0, abs(d.x) * 5.0) * smoothstep(0.55, 0.0, abs(d.y));
          if (m < 0.02) discard;
          gl_FragColor = vec4(uRenk, m * vAlfa);
        }`
    });

    this.yagmur = new THREE.Points(geo, this.yagmurMalzeme);
    this.yagmur.frustumCulled = false;
    this.yagmur.visible = false;
    this.yagmur.renderOrder = 5;
    this.motor.sahne.add(this.yagmur);

    /* şimşek ışığı */
    this.simsekIsigi = new THREE.DirectionalLight(0xcfe2ff, 0);
    this.simsekIsigi.position.set(60, 180, -120);
    /* Sahneye eklenmez: çakma anında gök ışığı parlatılır. */
  }

  /* ------------------------------------------------------------
     Saat
     ------------------------------------------------------------ */
  get saatMetni() {
    const s = Math.floor(this.saat) % 24;
    const d = Math.floor((this.saat - Math.floor(this.saat)) * 60);
    return `${String(s).padStart(2, '0')}:${String(d).padStart(2, '0')}`;
  }

  get geceMi() { return this.saat < 5.6 || this.saat > 19.8; }

  /** 0 = tam gündüz, 1 = tam gece. Sokak lambaları buna bakar. */
  get geceOrani() {
    const s = this.saat;
    if (s >= 7 && s <= 18.4) return 0;
    if (s <= 4.8 || s >= 20.6) return 1;
    if (s < 7) return Math.min(1, (7 - s) / 2.2);
    return Math.min(1, (s - 18.4) / 2.2);
  }
  get karanlikMi() { return this.saat < 6.6 || this.saat > 19.2; }

  get dilimAdi() {
    let a = GUN_ANAHTARLARI[0];
    for (const k of GUN_ANAHTARLARI) if (this.saat >= k.saat) a = k;
    return a.ad;
  }

  /** Saati doğrudan ayarlar (kayıttan yükleme / uyku). */
  saatiAyarla(saat, gun = null) {
    this.saat = ((saat % 24) + 24) % 24;
    if (gun !== null) this.gun = gun;
    this.aniUygula();
    this.yay('saat', { saat: this.saat, gun: this.gun });
  }

  /** Uyku: saati ilerletir, gün değişimini sayar. */
  uyu(saatSayisi) {
    const once = this.saat;
    this.saat += saatSayisi;
    while (this.saat >= 24) { this.saat -= 24; this.gun++; this.yay('gun', this.gun); }
    this.aniUygula();
    this.yay('uyandi', { once, sonra: this.saat, sure: saatSayisi });
    return this.saat;
  }

  /* ------------------------------------------------------------
     Hava
     ------------------------------------------------------------ */
  havaAyarla(tur, aninda = false) {
    if (!HAVA_DURUMLARI[tur]) return;
    if (tur === this.hedefHava) return;
    this.oncekiHava = this.hava;
    this.hedefHava = tur;
    this.havaGecis = aninda ? 1 : 0;
    if (aninda) { this.hava = tur; this.aniUygula(); }
    this.yay('hava', { tur, aninda });
  }

  /** Dalga değiştiğinde çağrılır: havayı dalgaya göre yeniden seç. */
  dalgaDegisti(dalga) {
    this.dalga = dalga;
    // her dalgada değil, belirli aralıklarla değişsin
    if (dalga % 3 !== 1 && Math.random() > 0.35) return;
    const havuz = havaHavuzu(dalga);
    const yeni = rastgeleSec(havuz);
    this.havaAyarla(yeni);
  }

  get havaBilgisi() {
    return HAVA_DURUMLARI[this.hedefHava] ?? HAVA_DURUMLARI.acik;
  }

  /* ------------------------------------------------------------
     Aydınlatma
     ------------------------------------------------------------ */
  _anahtarlariKaristir(saat) {
    let a = GUN_ANAHTARLARI[0], b = GUN_ANAHTARLARI[GUN_ANAHTARLARI.length - 1];
    for (let i = 0; i < GUN_ANAHTARLARI.length - 1; i++) {
      if (saat >= GUN_ANAHTARLARI[i].saat && saat <= GUN_ANAHTARLARI[i + 1].saat) {
        a = GUN_ANAHTARLARI[i]; b = GUN_ANAHTARLARI[i + 1]; break;
      }
    }
    const araliq = Math.max(0.0001, b.saat - a.saat);
    const t = kistir((saat - a.saat) / araliq, 0, 1);
    // yumuşak geçiş
    const ty = t * t * (3 - 2 * t);
    return { a, b, t: ty };
  }

  /** Güneşin gökyüzündeki yönü (06:00 doğu, 18:00 batı). */
  _gunesYonu(saat, hedef = new THREE.Vector3()) {
    const aci = ((saat - 6) / 12) * Math.PI;        // 0 → doğu, PI → batı
    const yukseklik = Math.sin(aci);
    const yatay = Math.cos(aci);
    return hedef.set(yatay * 0.82, yukseklik, 0.46).normalize();
  }

  _ayYonu(saat, hedef = new THREE.Vector3()) {
    const aci = ((saat + 12 - 6) / 12) * Math.PI;
    return hedef.set(Math.cos(aci) * 0.7, Math.sin(aci), -0.35).normalize();
  }

  /** Mevcut saat ve havayı tek karede uygular. */
  aniUygula() {
    this.havaGecis = 1;
    this.hava = this.hedefHava;
    this._uygula(1);
  }

  _uygula(karisimGucu = 1) {
    const { a, b, t } = this._anahtarlariKaristir(this.saat);
    const h1 = HAVA_DURUMLARI[this.oncekiHava] ?? HAVA_DURUMLARI.acik;
    const h2 = HAVA_DURUMLARI[this.hedefHava] ?? HAVA_DURUMLARI.acik;
    const hg = kistir(this.havaGecis, 0, 1);
    const hava = {
      bulut: karistir(h1.bulut, h2.bulut, hg),
      bulutKoyu: karistir(h1.bulutKoyu, h2.bulutKoyu, hg),
      isikCarpan: karistir(h1.isikCarpan, h2.isikCarpan, hg),
      sisCarpan: karistir(h1.sisCarpan, h2.sisCarpan, hg),
      yagmur: karistir(h1.yagmur, h2.yagmur, hg),
      ruzgar: karistir(h1.ruzgar, h2.ruzgar, hg),
      simsek: karistir(h1.simsek, h2.simsek, hg)
    };
    this.aktifHava = hava;

    const m = this.motor;
    const u = this.gokyuzu.u;
    const g = this._gecici, g2 = this._gecici2;

    /* --- gökyüzü renkleri --- */
    g.setHex(a.ufuk).lerp(g2.setHex(b.ufuk), t);
    // havaya göre doygunluğu düşür
    if (hava.bulutKoyu > 0.01) g.lerp(g2.setHex(0x59616a), hava.bulutKoyu * 0.55);
    u.uUfukRenk.value.copy(g);

    g.setHex(a.tepe).lerp(g2.setHex(b.tepe), t);
    if (hava.bulutKoyu > 0.01) g.lerp(g2.setHex(0x2b3238), hava.bulutKoyu * 0.6);
    u.uTepeRenk.value.copy(g);

    g.setHex(a.gunes).lerp(g2.setHex(b.gunes), t);
    u.uGunesRenk.value.copy(g);

    const gunesGuc = karistir(a.gunesGuc, b.gunesGuc, t);
    const etkinGunes = gunesGuc * hava.isikCarpan;
    u.uGunesGuc.value = kistir(etkinGunes / 3.5, 0, 1.2);
    u.uYildiz.value = karistir(a.yildiz, b.yildiz, t) * (1 - hava.bulut * 0.8);
    u.uAyGuc.value = karistir(a.ayGuc, b.ayGuc, t) * (1 - hava.bulut * 0.85);
    u.uBulut.value = hava.bulut;
    u.uBulutKoyu.value = hava.bulutKoyu;

    this._gunesYonu(this.saat, u.uGunesYon.value);
    this._ayYonu(this.saat, u.uAyYon.value);

    /* --- sahne ışıkları --- */
    m.gunes.color.copy(u.uGunesRenk.value);
    m.gunes.intensity = Math.max(0.02, etkinGunes);
    const yon = u.uGunesYon.value;
    // güneş ufkun altındaysa ay yönünden zayıf ışık
    if (yon.y < 0.02) {
      const ay = u.uAyYon.value;
      m.golge?.yon(ay); this._isikYon = ay;
      m.gunes.color.setHex(0x8fa8d6);
      m.gunes.intensity = Math.max(0.05, 0.35 * u.uAyGuc.value * hava.isikCarpan);
    } else {
      m.golge?.yon(yon); this._isikYon = yon;
    }

    g.setHex(a.gokRenk).lerp(g2.setHex(b.gokRenk), t);
    if (hava.bulutKoyu > 0.01) g.lerp(g2.setHex(0x4a5157), hava.bulutKoyu * 0.5);
    m.gokIsigi.color.copy(g);
    g.setHex(a.yerRenk).lerp(g2.setHex(b.yerRenk), t);
    m.gokIsigi.groundColor.copy(g);
    m.gokIsigi.intensity = karistir(a.hemi, b.hemi, t) * karistir(1, 0.78, hava.bulutKoyu);

    m.dolguIsigi.intensity = 0.14 + 0.3 * kistir(etkinGunes / 3, 0, 1);
    /* Dolgu ışığı gündüz topraktan seken sıcak ışıktır; gece aynı
       renkte kalınca köy kırmızımsı görünüyordu. Geceleri ay mavisi. */
    this._dolguGunduz ??= m.dolguIsigi.color.clone();
    /* Yansıma ortamı sabit ve sıcak tonludur; geceyi kızıla boyayan
       oydu. Güneşle birlikte kısılır, yerini gök ve ay ışığı alır. */
    const gun = kistir(gunesGuc / 1.5, 0, 1);
    m.yansimaGucu?.(karistir(0.12, 1, gun));
    m.gokIsigi.intensity *= karistir(8.5, 1.55, gun);
    if (yon.y < 0.02) m.gunes.intensity *= 3.2;
    m.dolguIsigi.color.setHex(0x6d8cc4).lerp(this._dolguGunduz, kistir(etkinGunes / 0.9, 0, 1));

    /* --- sis --- */
    g.setHex(a.sisRenk).lerp(g2.setHex(b.sisRenk), t);
    if (hava.bulutKoyu > 0.01) g.lerp(g2.setHex(0x6b7278), hava.bulutKoyu * 0.5);
    m.sis.color.copy(g);
    this._temelSis = karistir(a.sisCarpan, b.sisCarpan, t) * hava.sisCarpan;
    m.sis.density = 0.0013 * this._temelSis * (ayarlar.al('sisYogunlugu') ?? 1) * (m.sisKat ?? 1);

    /* --- hava perspektifi ve gök: ufuk pusla aynı renge oturur --- */
    const iy = this._isikYon, sg = kistir(etkinGunes / 3, 0, 1);
    ATMOS.set([iy.x, iy.y, iy.z, 1], 0);
    ATMOS.set([u.uGunesRenk.value.r * 0.62 * sg, u.uGunesRenk.value.g * 0.50 * sg, u.uGunesRenk.value.b * 0.34 * sg, 0], 4);
    ATMOS.set([u.uTepeRenk.value.r, u.uTepeRenk.value.g, u.uTepeRenk.value.b, 0], 8);
    u.uSisRenk.value.copy(m.sis.color);
    m.sonIslem.mBir.uniforms.uGece.value = 1 - gun;

    /* --- pozlama --- */
    /* Gece göz karanlığa alışır: mevzi ve siluetler seçilebilsin. */
    m.render.toneMappingExposure = karistir(a.pozlama, b.pozlama, t) * karistir(2.1, 1, gun);

    /* --- yağmur --- */
    const yogunluk = hava.yagmur * (ayarlar.al('parcacikYogunlugu') ?? 1);
    this.yagmurMalzeme.uniforms.uYogunluk.value = yogunluk;
    this.yagmur.visible = yogunluk > 0.02;
    this.yagmurMalzeme.uniforms.uRenk.value.setHex(this.karanlikMi ? 0x7f94a6 : 0xaebecb);
  }

  /* ------------------------------------------------------------
     Kare güncellemesi
     ------------------------------------------------------------ */
  guncelle(dt, zaman, kameraKonumu) {
    if (!this.duraklatildi) {
      // 1 gerçek saniye = dakikaHizi oyun dakikası
      this.saat += (dt * this.dakikaHizi * (ayarlar.al('zamanHizi') ?? 1)) / 60;
      while (this.saat >= 24) { this.saat -= 24; this.gun++; this.yay('gun', this.gun); }

      /* hava geçişi */
      if (this.havaGecis < 1) {
        this.havaGecis = Math.min(1, this.havaGecis + dt / 14);
        if (this.havaGecis >= 1) this.hava = this.hedefHava;
      }

      /* kendiliğinden hava değişimi */
      this.havaSayaci -= dt;
      if (this.havaSayaci <= 0) {
        this.havaSayaci = rastgele(180, 340);
        this.dalgaDegisti(this.dalga ?? 1);
      }
    }

    this._uygula();
    this.gokyuzu.guncelle(dt, zaman, kameraKonumu);

    /* --- yağmur hareketi --- */
    if (this.yagmur.visible && kameraKonumu) {
      this._yagmurGuncelle(dt, kameraKonumu);
    }

    /* --- şimşek --- */
    this._simsekGuncelle(dt, kameraKonumu);
    if (this.simsekIsigi.intensity > 0) this.motor.gokIsigi.intensity += this.simsekIsigi.intensity * 0.5;
  }

  _yagmurGuncelle(dt, kameraKonumu) {
    const p = this.yagmur.geometry.attributes.position;
    const h = this.yagmur.geometry.attributes.hizCarpan;
    const a = this.yagmurAlan;
    const dizi = p.array;
    const ruzgar = (this.aktifHava?.ruzgar ?? 0.3);
    const dusus = 26 + ruzgar * 16;
    const kayma = ruzgar * 7;

    // kutu kamerayı takip etsin
    this.yagmur.position.set(
      Math.round(kameraKonumu.x), Math.round(kameraKonumu.y), Math.round(kameraKonumu.z)
    );

    for (let i = 0; i < this.yagmurAdet; i++) {
      const k = i * 3;
      const hc = h.array[i];
      dizi[k + 1] -= dusus * hc * dt;
      dizi[k] += kayma * dt;
      if (dizi[k + 1] < -6) {
        dizi[k] = rastgele(-a.g, a.g);
        dizi[k + 1] = a.y + rastgele(0, 6);
        dizi[k + 2] = rastgele(-a.g, a.g);
      }
      if (dizi[k] > a.g) dizi[k] -= a.g * 2;
    }
    p.needsUpdate = true;
  }

  _simsekGuncelle(dt, kameraKonumu) {
    const olasilik = this.aktifHava?.simsek ?? 0;
    if (olasilik <= 0.001) {
      this.simsekIsigi.intensity = 0;
      return;
    }

    if (this._simsekParlama > 0) {
      this._simsekParlama -= dt;
      // iki kademeli çakma
      const t = this._simsekParlama / this._simsekSure;
      const kuvvet = t > 0.72 ? (1 - (t - 0.72) / 0.28)
        : (t > 0.5 ? 0.25 : Math.max(0, t / 0.5) * 0.9);
      this.simsekIsigi.intensity = kuvvet * 9 * this._simsekGucu;
      if (this._simsekParlama <= 0) {
        this.simsekIsigi.intensity = 0;
      }
      return;
    }

    this._simsekSayaci -= dt * olasilik * 2.2;
    if (this._simsekSayaci <= 0) {
      this._simsekSayaci = rastgele(5, 22) / Math.max(0.15, olasilik);
      this._simsekSure = rastgele(0.28, 0.5);
      this._simsekParlama = this._simsekSure;
      this._simsekGucu = rastgele(0.6, 1.4);
      const aci = rastgele(0, Math.PI * 2);
      this.simsekIsigi.position.set(
        (kameraKonumu?.x ?? 0) + Math.cos(aci) * 220,
        190,
        (kameraKonumu?.z ?? 0) + Math.sin(aci) * 220
      );
      const simsekKonumu = this.simsekIsigi.position.clone();
      const simsekGucu = this._simsekGucu;
      this.yay('simsek', { guc: this._simsekGucu });
      // gök gürültüsü biraz gecikmeli
      const gecikme = rastgele(900, 3200);
      setTimeout(() => {
        if (this.motor?.calisiyor) ses.patlama(simsekKonumu, 0.55 + simsekGucu * 0.3);
      }, gecikme);
    }
  }

  /* ------------------------------------------------------------
     Kayıt
     ------------------------------------------------------------ */
  kayitVerisi() {
    return { saat: this.saat, gun: this.gun, hava: this.hedefHava };
  }
  kayittanYukle(v) {
    if (!v) return;
    if (typeof v.saat === 'number') this.saat = kistir(v.saat, 0, 24);
    if (typeof v.gun === 'number') this.gun = v.gun;
    if (v.hava && HAVA_DURUMLARI[v.hava]) {
      this.hava = this.hedefHava = this.oncekiHava = v.hava;
    }
    this.aniUygula();
  }

  yikim() {
    this.motor.sahne.remove(this.yagmur);
    this.motor.sahne.remove(this.simsekIsigi);
    this.yagmur.geometry.dispose();
    this.yagmurMalzeme.dispose();
  }
}

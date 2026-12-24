/* ============================================================
   BORGENEKON — girilebilir yapılar ve yer altı sığınakları

   Her yapı kapı boşluğu, pencereleri, iç bölmeleri ve mobilyası
   olan gerçek bir hacimdir. Çarpışma kutuları duvar duvar
   üretildiği için kapıdan girilir, duvardan geçilmez.
   Sığınaklara rampadan inilir; içeride yatak ve cephane vardır.
   ============================================================ */

import * as THREE from 'three';
import { varliklar } from '../core/Assets.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { rastgele, rastgeleTam, tohumluRastgele, kistir } from '../core/Utils.js';
import { SIGINAK_LISTESI, SIGINAK_ODA, CUKUR } from './BunkerAlanlari.js';
import { yuzeyVer, yuzeyleriVer } from './YapiYuzey.js';
import { SiginakKapisi } from './BunkerKapisi.js';
import { KomutaOdasi } from './KomutaOdasi.js';

/* ------------------------------------------------------------
   Yapı yerleşimi
   tur: 'ev' | 'depo' | 'karakol'
   ------------------------------------------------------------ */
/* aci: yapının Y eksenindeki dönüşü (radyan).
   Köyün elle kurulmuş hâli korunsun diye küçük bir sapma bırakıldı;
   eskiden 0,22 – 0,35 rad (13–20°) idi, binalar yan yatmış gibi
   görünüyordu. 0,05 rad ≈ 3°: doğal, ama yamuk değil. */
/* Yerleşim denetlendi: hiçbir yapı pistin, karakolun, deponun ya da
   sığınak çukurunun üstüne binmez (eskiden 70,46'daki depo helikopter
   pistine, 48,24'teki ev doğu karakoluna giriyordu). */
export const YAPI_LISTESI = [
  { x: -46, z: 34, g: 12, d: 10, aci: 0.022,  kat: 2, tur: 'ev',      yatak: true,  renk: 0xc6b596, cati: 'duz' },
  { x: -18, z: 44, g: 10, d: 9,  aci: -0.040, kat: 1, tur: 'ev',      yatak: true,  renk: 0xb9c0b4, cati: 'kiremit' },
  { x: 16,  z: 34, g: 14, d: 11, aci: 0.030,  kat: 2, tur: 'karakol', yatak: true,  renk: 0xc4b896, cati: 'duz' },
  { x: 67,  z: 21, g: 10, d: 9,  aci: -0.026, kat: 1, tur: 'ev',      yatak: false, renk: 0xbfa483, cati: 'kiremit' },
  { x: -44, z: 52, g: 12, d: 10, aci: 0.048,  kat: 1, tur: 'depo',    yatak: false, renk: 0xa89f8c, cati: 'sac' },
  { x: -78, z: 52, g: 11, d: 10, aci: -0.052, kat: 2, tur: 'ev',      yatak: true,  renk: 0xb7a98f, cati: 'kiremit' },
  { x: -8,  z: 16, g: 9,  d: 8,  aci: 0.014,  kat: 1, tur: 'depo',    yatak: false, renk: 0xb3a68d, cati: 'sac' }
];

const KAT_YUKSEK = 3.2;
const DUVAR = 0.3;

export class Yapilar {
  constructor(arazi, tohum = 9182) {
    this.arazi = arazi;
    this.rnd = tohumluRastgele(tohum);
    this.nesne = new THREE.Group();
    this.nesne.name = 'yapilar';
    this.carpisanlar = [];
    this.siperler = [];
    this.etkilesimler = [];     // {tur, konum, metin, veri}
    this.isikKaynaklari = [];   // gece yanan iç ışıklar
    this.siginakGirisleri = [];
    this.siginakKapilari = [];
    this.komutaOdasi = null;
    this.icZeminler = [];

    this._malzemeler();
    for (const y of YAPI_LISTESI) this._yapiKur(y);
    for (const s of SIGINAK_LISTESI) this._siginakKur(s);
    /* Yapı yapı değil, bölge bölge: aynı malzemeli duvarlar bütün
       köy için tek çağrıda çizilir. */
    grubuBirlestir(this.nesne, { golge: { castShadow: true, receiveShadow: true } });
  }

  _malzemeler() {
    this.mal = {
      siva: new THREE.MeshStandardMaterial({
        map: varliklar.betonDokusu(), roughness: 0.94, metalness: 0.02, color: 0xbdb3a1
      }),
      sivaIc: new THREE.MeshStandardMaterial({
        map: varliklar.betonDokusu(), roughness: 0.96, metalness: 0.01, color: 0x8e8779,
        side: THREE.DoubleSide
      }),
      siginakBeton: new THREE.MeshStandardMaterial({
        map: (() => {
          const d = varliklar.betonDokusu().clone();
          d.needsUpdate = true;
          d.wrapS = d.wrapT = THREE.RepeatWrapping;
          d.repeat.set(5, 5);
          return d;
        })(),
        roughness: 0.97, metalness: 0.0, color: 0x79756d
      }),
      siginakZemin: new THREE.MeshStandardMaterial({
        map: (() => {
          const d = varliklar.betonDokusu().clone();
          d.needsUpdate = true;
          d.wrapS = d.wrapT = THREE.RepeatWrapping;
          d.repeat.set(6, 6);
          return d;
        })(),
        roughness: 1.0, metalness: 0.0, color: 0x4f4b45
      }),
      beton: new THREE.MeshStandardMaterial({
        map: varliklar.betonDokusu(), roughness: 0.95, metalness: 0.02, color: 0x8f8a80
      }),
      tasTemel: new THREE.MeshStandardMaterial({
        map: varliklar.kayaDokusu(), roughness: 0.97, metalness: 0.01, color: 0x6d675c
      }),
      ahsap: new THREE.MeshStandardMaterial({ color: 0x6a5134, roughness: 0.9, metalness: 0.02 }),
      ahsapKoyu: new THREE.MeshStandardMaterial({ color: 0x3e2f1d, roughness: 0.92, metalness: 0.02 }),
      metal: new THREE.MeshStandardMaterial({
        map: varliklar.metalDokusu(), roughness: 0.66, metalness: 0.72, color: 0x5f666b
      }),
      kiremit: new THREE.MeshStandardMaterial({ color: 0x7a3f2c, roughness: 0.88, metalness: 0.02 }),
      yatakKumas: new THREE.MeshStandardMaterial({ color: 0x4d5440, roughness: 0.95 }),
      yastik: new THREE.MeshStandardMaterial({ color: 0xaba291, roughness: 0.95 }),
      karanlik: new THREE.MeshBasicMaterial({ color: 0x07090a }),
      /* Cam İKİ YÜZLÜ: tek yüzlü düzlem, arkadan bakıldığında
         ışın testinde görünmüyordu — mermi bazen geçiyor bazen
         geçmiyordu. `mermiGecirir` ile de tutarlı hâle getirildi:
         pencere bir açıklıktır, mermiyi hep geçirir. */
      cam: new THREE.MeshStandardMaterial({
        color: 0x27343c, roughness: 0.15, metalness: 0.4,
        transparent: true, opacity: 0.45, side: THREE.DoubleSide
      })
    };
    this.mal.cam.userData.mermiGecirir = true;
    Object.assign(this.mal, {
      cerceve: new THREE.MeshStandardMaterial({ color: 0x8a8272, roughness: 0.7 }),
      kepenk: new THREE.MeshStandardMaterial({ color: 0x4d6152, roughness: 0.82 }),
      sacCati: new THREE.MeshStandardMaterial({ color: 0x7d827c, roughness: 0.6, metalness: 0.35 }),
      demir: new THREE.MeshStandardMaterial({ color: 0x35383a, roughness: 0.55, metalness: 0.6 }),
      siginakDemir: new THREE.MeshStandardMaterial({ color: 0x7a6a35, roughness: 0.6, metalness: 0.4 }),
      zemin: new THREE.MeshStandardMaterial({ color: 0x9a8a72, roughness: 0.8 })
    });
    this.mal.siginakBeton.color.setHex(0x857f73);
    this.mal.siginakZemin.color.setHex(0x77726a);
    this.mal.sivaIc.color.setHex(0xc2b9a4);
    yuzeyleriVer(this.mal, {
      siva: 'siva', sivaIc: 'siva', siginakBeton: 'beton', siginakZemin: 'beton', beton: 'beton', tasTemel: 'tas',
      ahsap: 'ahsap', ahsapKoyu: 'ahsap', kiremit: 'kiremit', sacCati: 'sac', kepenk: 'ahsap', zemin: 'karo'
    });
    /* Her evin sıva rengi kendine ait: köy tek kalıptan çıkmış
       gibi durmasın. */
    this._sivalar = new Map();
    this.sivaAl = (renk) => {
      if (!this._sivalar.has(renk)) {
        this._sivalar.set(renk, yuzeyVer(new THREE.MeshStandardMaterial({ color: renk, roughness: 0.94 }), 'siva'));
      }
      return this._sivalar.get(renk);
    };
  }

  /* ------------------------------------------------------------
     Yardımcılar
     ------------------------------------------------------------ */
  _ayakIziYukseklikleri(x, z, g, d, aci) {
    let min = Infinity, max = -Infinity;
    const adimX = Math.max(1, Math.ceil(g / 2));
    const adimZ = Math.max(1, Math.ceil(d / 2));
    const c = Math.cos(aci), s = Math.sin(aci);
    for (let i = 0; i <= adimX; i++) {
      const lx = -g / 2 + (g * i) / adimX;
      for (let k = 0; k <= adimZ; k++) {
        const lz = -d / 2 + (d * k) / adimZ;
        const wx = x + lx * c + lz * s;
        const wz = z - lx * s + lz * c;
        const y = this.arazi.yukseklik(wx, wz);
        min = Math.min(min, y);
        max = Math.max(max, y);
      }
    }
    return { min, max };
  }

  /**
   * Yerel (döndürülmüş) kutuyu çarpışma listesine ekler.
   * min/max dünya hizalı kaba kutudur (geniş aşama). Kutu çeyrek
   * dönüşün katı değilse DÖNÜŞ BİLGİSİ de yazılır; çözüm o zaman
   * kutunun kendi ekseninde yapılır. Aksi hâlde ince bir duvar,
   * kaba kutuya şişip oda içini görünmez duvarla doldurur.
   */
  _carpisan(grup, yerelMerkez, boyut, yerelAciY = 0) {
    const m = new THREE.Vector3(yerelMerkez.x, yerelMerkez.y, yerelMerkez.z);
    grup.localToWorld(m);
    const aci = grup.rotation.y + yerelAciY;
    const c = Math.abs(Math.cos(aci)), s = Math.abs(Math.sin(aci));
    const gx = boyut.x * c + boyut.z * s;
    const gz = boyut.x * s + boyut.z * c;
    const kutu = {
      min: new THREE.Vector3(m.x - gx / 2, m.y - boyut.y / 2, m.z - gz / 2),
      max: new THREE.Vector3(m.x + gx / 2, m.y + boyut.y / 2, m.z + gz / 2)
    };
    // çeyrek dönüşten sapma var mı? (0, ±90, 180° ise AABB zaten birebir)
    const sapma = Math.abs(Math.sin(2 * aci));
    if (sapma > 2e-3) {
      kutu.aciY = aci;
      kutu.mx = m.x; kutu.mz = m.z;
      kutu.yx = boyut.x / 2; kutu.yz = boyut.z / 2;
    }
    this.carpisanlar.push(kutu);
  }

  /**
   * Kapı/pencere boşluklu duvar üretir.
   * bosluklar: [{merkez, genislik, altY, ustY}] (duvar yerel x ekseninde)
   */
  _bosluklupDuvar(grup, { uzunluk, yukseklik, kalinlik, konum, aciY, bosluklar = [], mal }) {
    const parcalar = [];
    const sirali = [...bosluklar].sort((a, b) => a.merkez - b.merkez);
    let imlec = -uzunluk / 2;

    for (const b of sirali) {
      const sol = b.merkez - b.genislik / 2;
      if (sol > imlec + 0.02) {
        parcalar.push({ x: (imlec + sol) / 2, g: sol - imlec, altY: 0, ustY: yukseklik });
      }
      // boşluğun altı ve üstü
      if (b.altY > 0.02) parcalar.push({ x: b.merkez, g: b.genislik, altY: 0, ustY: b.altY });
      if (b.ustY < yukseklik - 0.02) parcalar.push({ x: b.merkez, g: b.genislik, altY: b.ustY, ustY: yukseklik });
      imlec = b.merkez + b.genislik / 2;
    }
    if (imlec < uzunluk / 2 - 0.02) {
      parcalar.push({ x: (imlec + uzunluk / 2) / 2, g: uzunluk / 2 - imlec, altY: 0, ustY: yukseklik });
    }

    const kok = new THREE.Group();
    kok.position.copy(konum);
    kok.rotation.y = aciY;
    for (const p of parcalar) {
      const yuk = p.ustY - p.altY;
      if (yuk <= 0.02 || p.g <= 0.02) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(p.g, yuk, kalinlik), mal ?? this._duvarMal ?? this.mal.siva);
      m.position.set(p.x, p.altY + yuk / 2, 0);
      m.castShadow = true; m.receiveShadow = true;
      kok.add(m);
    }
    grup.add(kok);

    // çarpışma: her dolu parça için (yalnızca geçilebilir yükseklikteyse)
    for (const p of parcalar) {
      const yuk = p.ustY - p.altY;
      if (yuk <= 0.02 || p.g <= 0.02) continue;
      // yerden yüksekte kalan lento parçaları yürümeyi engellemesin diye
      // yalnızca alt kenarı 1.9 m'nin altındaysa çarpışma ekle
      if (p.altY > 1.95) continue;
      const yerel = new THREE.Vector3(p.x, p.altY + yuk / 2, 0).applyEuler(new THREE.Euler(0, aciY, 0)).add(konum);
      this._carpisan(grup, yerel, new THREE.Vector3(p.g, yuk, kalinlik + 0.1), aciY);
    }
    return kok;
  }

  /* ------------------------------------------------------------
     Yapı
     ------------------------------------------------------------ */
  _yapiKur(tanim) {
    const { x, z, g, d, aci, kat, tur, yatak } = tanim;
    this._duvarMal = this.sivaAl(tanim.renk ?? 0xbdb3a1);
    const araziYukseklikleri = this._ayakIziYukseklikleri(x, z, g, d, aci);
    const taban = araziYukseklikleri.min - 0.12;
    const zy = (araziYukseklikleri.max - taban) + 0.14;

    const grup = new THREE.Group();
    grup.position.set(x, taban, z);
    grup.rotation.y = aci;
    grup.updateMatrixWorld(true);

    /* --- temel ---
       HATA: temel sabit 1,12 m iniyordu. Yamaç kenarına oturan
       yapıda zemin hemen dışarıda 3-4 m düşünce binanın ALTI
       açıkta kalıyor, yapı havada duruyormuş gibi görünüyordu.
       Artık ayak izinin 3 m DIŞINDAKİ arazi de ölçülüp temel
       oraya kadar indiriliyor. */
    const genisAyak = this._ayakIziYukseklikleri(x, z, g + 6, d + 6, aci);
    const temelAlt = Math.min(-1.12, (genisAyak.min - taban) - 0.9);
    const temelUst = zy - 0.15;
    const temel = new THREE.Mesh(
      new THREE.BoxGeometry(g + 0.5, temelUst - temelAlt, d + 0.5), this.mal.tasTemel
    );
    temel.position.y = (temelAlt + temelUst) / 2;
    temel.receiveShadow = true;
    grup.add(temel);

    /* --- zemin döşemesi (araziyi tamamen örter) --- */
    const dosemeKalin = zy + 0.4;
    const zemin = new THREE.Mesh(new THREE.BoxGeometry(g, dosemeKalin, d), this.mal.zemin);
    zemin.position.y = zy - dosemeKalin / 2;
    zemin.receiveShadow = true;
    grup.add(zemin);

    const icYukseklik = KAT_YUKSEK - 0.3;
    // kapılar geniş: giriş çıkış takılmadan olsun
    const kapiG = 2.0, kapiY = 2.35;

    /* --- duvarlar (zemin kat) --- */
    // ön duvar (+Z): kapı + iki pencere
    this._bosluklupDuvar(grup, {
      uzunluk: g, yukseklik: icYukseklik, kalinlik: DUVAR,
      konum: new THREE.Vector3(0, zy, d / 2 - DUVAR / 2), aciY: 0,
      bosluklar: [
        { merkez: -g * 0.22, genislik: kapiG, altY: 0, ustY: kapiY },
        { merkez: g * 0.18, genislik: 1.5, altY: 1.0, ustY: 2.25 },
        ...(g > 11 ? [{ merkez: g * 0.38, genislik: 1.2, altY: 1.0, ustY: 2.25 }] : [])
      ]
    });
    // arka duvar (-Z): pencere + arka kapı
    this._bosluklupDuvar(grup, {
      uzunluk: g, yukseklik: icYukseklik, kalinlik: DUVAR,
      konum: new THREE.Vector3(0, zy, -d / 2 + DUVAR / 2), aciY: 0,
      bosluklar: [
        { merkez: g * 0.26, genislik: kapiG, altY: 0, ustY: kapiY },
        { merkez: -g * 0.2, genislik: 1.4, altY: 1.1, ustY: 2.3 }
      ]
    });
    // sağ duvar (+X)
    this._bosluklupDuvar(grup, {
      uzunluk: d, yukseklik: icYukseklik, kalinlik: DUVAR,
      konum: new THREE.Vector3(g / 2 - DUVAR / 2, zy, 0), aciY: Math.PI / 2,
      bosluklar: [{ merkez: 0, genislik: 1.5, altY: 1.05, ustY: 2.3 }]
    });
    // sol duvar (-X)
    this._bosluklupDuvar(grup, {
      uzunluk: d, yukseklik: icYukseklik, kalinlik: DUVAR,
      konum: new THREE.Vector3(-g / 2 + DUVAR / 2, zy, 0), aciY: Math.PI / 2,
      bosluklar: [
        { merkez: -d * 0.22, genislik: 1.3, altY: 1.05, ustY: 2.3 },
        ...(tur === 'depo' ? [{ merkez: d * 0.2, genislik: 1.8, altY: 0, ustY: 2.4 }] : [])
      ]
    });

    /* --- iç bölme duvarı --- */
    if (g > 10) {
      this._bosluklupDuvar(grup, {
        uzunluk: d - DUVAR * 2, yukseklik: icYukseklik, kalinlik: 0.22,
        konum: new THREE.Vector3(g * 0.08, zy, 0), aciY: Math.PI / 2,
        bosluklar: [{ merkez: d * 0.18, genislik: 1.8, altY: 0, ustY: 2.2 }],
        mal: this.mal.sivaIc
      });
    }

    /* --- kapı kanatları (açık) --- */
    for (const [kx, kz, kr] of [[-g * 0.22, d / 2 - 0.1, -1.46], [g * 0.26, -d / 2 + 0.1, 1.46]]) {
      const kanat = new THREE.Mesh(new THREE.BoxGeometry(kapiG * 0.92, kapiY - 0.1, 0.06), this.mal.ahsapKoyu);
      // kanat neredeyse duvara yapışık durur, geçişi daraltmaz
      kanat.position.set(kx + Math.sin(kr) * kapiG * 0.48, zy + (kapiY - 0.1) / 2,
        kz + (kz > 0 ? 1 : -1) * Math.abs(Math.cos(kr)) * kapiG * 0.46);
      kanat.rotation.y = kr;
      kanat.castShadow = true;
      grup.add(kanat);
    }

    /* --- eşik: dışarıdan içeri yumuşak basamak --- */
    for (const [kx, kz] of [[-g * 0.22, d / 2], [g * 0.26, -d / 2]]) {
      const yon = kz > 0 ? 1 : -1;
      const esikYuk = Math.max(0.06, zy - 0.02);
      for (let i = 0; i < 2; i++) {
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(kapiG + 0.7, esikYuk * (1 - i * 0.45) + 0.08, 0.5),
          this.mal.beton
        );
        b.position.set(kx, (esikYuk * (1 - i * 0.45) + 0.08) / 2 - 0.04,
          kz + yon * (0.3 + i * 0.5));
        b.receiveShadow = true;
        grup.add(b);
      }
    }

    /* --- pencereler ve kapı kasaları ---
       Her boşluğun kendi ölçüsüyle: eskiden camlar sabit 1,2 m
       boyundaydı, açıklığa uymuyor, üçüncü pencere ve bütün üst
       kat camsız kalıyordu. */
    const on = d / 2 - DUVAR / 2, yanX = g / 2 - DUVAR / 2;
    const pencereler = [
      [g * 0.18, 1.0, 2.25, on, 1.5, 0], [-g * 0.2, 1.1, 2.3, -on, 1.4, Math.PI],
      [yanX, 1.05, 2.3, 0, 1.5, Math.PI / 2], [-yanX, 1.05, 2.3, -d * 0.22, 1.3, -Math.PI / 2]
    ];
    if (g > 11) pencereler.push([g * 0.38, 1.0, 2.25, on, 1.2, 0]);
    for (const [px, alt, ust, pz, pg, pr] of pencereler) this._pencere(grup, px, zy + alt, pz, pg, ust - alt, pr, tur !== 'depo');
    this._kapiKasasi(grup, -g * 0.22, zy, on, kapiG, kapiY);
    this._kapiKasasi(grup, g * 0.26, zy, -on, kapiG, kapiY);

    /* --- üst kat ve çatı --- */
    const catiY = zy + icYukseklik;
    if (kat > 1) {
      // kat döşemesi (merdiven boşluğu bırakılır)
      const dosemeA = new THREE.Mesh(new THREE.BoxGeometry(g, 0.26, d * 0.58), this.mal.beton);
      dosemeA.position.set(0, catiY + 0.13, -d * 0.21);
      dosemeA.castShadow = dosemeA.receiveShadow = true;
      grup.add(dosemeA);
      this._carpisan(grup, new THREE.Vector3(0, catiY + 0.13, -d * 0.21), new THREE.Vector3(g, 0.26, d * 0.58));

      // merdiven
      const basamakSayi = 11;
      for (let i = 0; i < basamakSayi; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 0.3), this.mal.ahsap);
        b.position.set(g * 0.3, zy + 0.08 + i * (icYukseklik / basamakSayi), d * 0.3 - i * 0.3);
        b.castShadow = b.receiveShadow = true;
        grup.add(b);
        this._carpisan(grup, b.position.clone(), new THREE.Vector3(1.25, 0.16, 0.3));
      }

      // üst kat duvarları (daha az boşluk)
      this._bosluklupDuvar(grup, {
        uzunluk: g, yukseklik: icYukseklik * 0.92, kalinlik: DUVAR,
        konum: new THREE.Vector3(0, catiY + 0.26, d / 2 - DUVAR / 2), aciY: 0,
        bosluklar: [{ merkez: 0, genislik: 1.6, altY: 0.9, ustY: 2.2 }]
      });
      this._bosluklupDuvar(grup, {
        uzunluk: g, yukseklik: icYukseklik * 0.92, kalinlik: DUVAR,
        konum: new THREE.Vector3(0, catiY + 0.26, -d / 2 + DUVAR / 2), aciY: 0,
        bosluklar: [{ merkez: -g * 0.2, genislik: 1.4, altY: 0.95, ustY: 2.2 }]
      });
      this._bosluklupDuvar(grup, {
        uzunluk: d, yukseklik: icYukseklik * 0.92, kalinlik: DUVAR,
        konum: new THREE.Vector3(g / 2 - DUVAR / 2, catiY + 0.26, 0), aciY: Math.PI / 2,
        bosluklar: [{ merkez: 0, genislik: 1.4, altY: 0.95, ustY: 2.2 }]
      });
      this._bosluklupDuvar(grup, {
        uzunluk: d, yukseklik: icYukseklik * 0.92, kalinlik: DUVAR,
        konum: new THREE.Vector3(-g / 2 + DUVAR / 2, catiY + 0.26, 0), aciY: Math.PI / 2,
        bosluklar: [{ merkez: 0, genislik: 1.4, altY: 0.95, ustY: 2.2 }]
      });
    }

    if (kat > 1) {
      const u = catiY + 0.26;
      this._pencere(grup, 0, u + 0.9, on, 1.6, 1.3, 0, true);
      this._pencere(grup, -g * 0.2, u + 0.95, -on, 1.4, 1.25, Math.PI, true);
      this._pencere(grup, yanX, u + 0.95, 0, 1.4, 1.25, Math.PI / 2, true);
      this._pencere(grup, -yanX, u + 0.95, 0, 1.4, 1.25, -Math.PI / 2, true);
    }

    const ustY = kat > 1 ? catiY + 0.26 + icYukseklik * 0.92 : catiY;
    this.icZeminler.push({
      x, z, aci, yarimG: g / 2 - DUVAR, yarimD: d / 2 - DUVAR,
      y: taban + zy, tavan: taban + zy + icYukseklik
    });

    /* --- düz çatı + korkuluk --- */
    const cati = new THREE.Mesh(new THREE.BoxGeometry(g + 0.4, 0.3, d + 0.4), this.mal.beton);
    cati.position.y = ustY + 0.15;
    cati.castShadow = cati.receiveShadow = true;
    grup.add(cati);
    this._carpisan(grup, new THREE.Vector3(0, ustY + 0.15, 0), new THREE.Vector3(g + 0.4, 0.3, d + 0.4));

    this._catiKur(grup, tanim, ustY + 0.3);

    /* --- iç mobilya --- */
    this._icDoseme(grup, tanim, icYukseklik, zy);

    /* --- dış kaplama detayı: taş kaide + sıva çatlakları --- */
    const kaide = new THREE.Mesh(new THREE.BoxGeometry(g + 0.26, 0.85, d + 0.26), this.mal.tasTemel);
    kaide.position.y = zy - 0.2;
    kaide.receiveShadow = true;
    grup.add(kaide);

    /* --- çarpışma: dış duvar hattı zaten eklendi; çatı kenarı --- */
    this.siperler.push({ konum: new THREE.Vector3(x, taban, z + d / 2 + 1.2), yuksek: 1.4 });
    this.siperler.push({ konum: new THREE.Vector3(x, taban, z - d / 2 - 1.2), yuksek: 1.4 });

    /* --- gece iç ışığı --- */
    const isik = new THREE.PointLight(0xffc98a, 0, 13, 2);
    isik.position.set(x, taban + zy + 2.1, z);
    this.nesne.add(isik);
    this.isikKaynaklari.push(isik);

    grubuBirlestir(grup, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(grup);
  }

  /** Kasalı, kayıtlı, camlı pencere; istenirse açık kepenkli. */
  _pencere(grup, x, y, z, g, h, donus, kepenk) {
    const k = new THREE.Group();
    k.position.set(x, y, z);
    k.rotation.y = donus;
    const kutu = (a, b, c, mal, px, py, pz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), mal);
      m.position.set(px, py, pz);
      m.castShadow = true;
      k.add(m);
      return m;
    };
    const M = this.mal, t = 0.07;
    kutu(g, t, 0.12, M.cerceve, 0, t / 2, 0.02); kutu(g, t, 0.12, M.cerceve, 0, h - t / 2, 0.02);
    kutu(t, h, 0.12, M.cerceve, -g / 2 + t / 2, h / 2, 0.02); kutu(t, h, 0.12, M.cerceve, g / 2 - t / 2, h / 2, 0.02);
    kutu(0.045, h, 0.07, M.cerceve, 0, h / 2, 0.02); kutu(g, 0.04, 0.06, M.cerceve, 0, h * 0.68, 0.02);
    kutu(g + 0.3, 0.09, 0.26, M.beton, 0, -0.03, DUVAR / 2 + 0.05);         // denizlik
    kutu(g + 0.36, 0.16, 0.07, M.beton, 0, h + 0.07, DUVAR / 2 + 0.03);     // lento
    const cam = new THREE.Mesh(new THREE.PlaneGeometry(g - t, h - t), M.cam);
    cam.position.set(0, h / 2, 0.01);
    k.add(cam);
    if (kepenk) {
      for (const s of [-1, 1]) {
        const px = s * (g / 2 + g / 4 + 0.03);
        kutu(g / 2, h, 0.05, M.kepenk, px, h / 2, DUVAR / 2 + 0.05);
        for (let i = 0; i < 4; i++) kutu(g / 2 - 0.1, 0.035, 0.03, M.ahsapKoyu, px, h * (0.16 + i * 0.226), DUVAR / 2 + 0.085);
      }
    }
    grup.add(k);
  }

  _kapiKasasi(grup, x, y, z, g, h) {
    const M = this.mal, yon = Math.sign(z);
    for (const [a, b, px, py] of [[0.12, h, -g / 2 + 0.04, h / 2], [0.12, h, g / 2 - 0.04, h / 2], [g + 0.2, 0.14, 0, h - 0.02]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, DUVAR + 0.12), M.ahsapKoyu);
      m.position.set(x + px, y + py, z);
      m.castShadow = true;
      grup.add(m);
    }
    /* küçük beton saçak */
    const sacak = new THREE.Mesh(new THREE.BoxGeometry(g + 0.9, 0.12, 0.9), M.beton);
    sacak.position.set(x, y + h + 0.22, z + yon * 0.5);
    sacak.castShadow = true;
    grup.add(sacak);
  }

  /** Çatı: korkuluklu düz dam, kırma kiremit ya da eğimli sac. */
  _catiKur(grup, tanim, y) {
    const { g, d, cati, tur } = tanim, M = this.mal;
    const ekle = (geo, mal, px, py, pz, rx = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mal);
      m.position.set(px, py, pz); m.rotation.set(rx, 0, rz);
      m.castShadow = m.receiveShadow = true;
      grup.add(m);
      return m;
    };
    const kutu = (a, b, c, mal, ...k) => ekle(new THREE.BoxGeometry(a, b, c), mal, ...k);

    if (cati === 'kiremit') {
      /* gerçek kırma çatı: iki yamuk, iki üçgen yüz */
      const G = g / 2 + 0.55, D = d / 2 + 0.55, h = Math.min(G, D) * 0.5, s = Math.max(0.4, G - D);
      const n = [[-G, 0, D], [G, 0, D], [G, 0, -D], [-G, 0, -D], [-s, h, 0], [s, h, 0]];
      const yuz = [[0, 1, 5], [0, 5, 4], [2, 3, 4], [2, 4, 5], [1, 2, 5], [3, 0, 4]];
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(yuz.flat().flatMap((i) => n[i]), 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(yuz.length * 6), 2));
      geo.computeVertexNormals();
      ekle(geo, M.kiremit, 0, y + 0.06, 0);
      kutu(G * 2, 0.1, D * 2, M.ahsapKoyu, 0, y + 0.02, 0);
      kutu(s * 2 + 0.2, 0.12, 0.24, M.kiremit, 0, y + h + 0.06, 0);
      kutu(0.6, 1.5, 0.6, this._duvarMal, g * 0.24, y + h * 0.75, -d * 0.16);
      kutu(0.76, 0.1, 0.76, M.beton, g * 0.24, y + h * 0.75 + 0.78, -d * 0.16);
    } else {
      /* korkuluk + harpuşta */
      const K = 0.2, G = g + 0.4, D = d + 0.4;
      for (const [px, pz, a, c] of [[0, D / 2 - K / 2, G, K], [0, -D / 2 + K / 2, G, K], [G / 2 - K / 2, 0, K, D], [-G / 2 + K / 2, 0, K, D]]) {
        kutu(a, 0.62, c, this._duvarMal, px, y + 0.31, pz);
        kutu(a + 0.1, 0.08, c + 0.1, M.beton, px, y + 0.66, pz);
      }
      if (cati === 'sac') {
        kutu(g + 0.1, 0.08, d + 0.5, M.sacCati, 0, y + 0.72, 0, 0.055);
      } else {
        /* damda su deposu, anten, merdiven evi */
        const depo = ekle(new THREE.CylinderGeometry(0.55, 0.55, 1.25, 16), M.sacCati, -g * 0.28, y + 1.05, -d * 0.24);
        depo.rotation.z = 0;
        for (const s of [-1, 1]) kutu(0.08, 0.45, 1.0, M.demir, -g * 0.28 + s * 0.36, y + 0.22, -d * 0.24);
        ekle(new THREE.CylinderGeometry(0.025, 0.035, 2.6, 6), M.demir, g * 0.34, y + 1.3, d * 0.28);
        for (let i = 0; i < 4; i++) kutu(0.9 - i * 0.16, 0.025, 0.025, M.demir, g * 0.34, y + 1.7 + i * 0.24, d * 0.28);
        kutu(1.7, 1.5, 1.9, this._duvarMal, g * 0.3, y + 0.75, -d * 0.26);
        kutu(1.9, 0.1, 2.1, M.beton, g * 0.3, y + 1.55, -d * 0.26);
      }
    }
    /* yağmur olukları */
    for (const [px, pz] of [[-g / 2 - 0.07, d / 2 - 0.25], [g / 2 + 0.07, -d / 2 + 0.25]]) {
      const boy = y - 0.4;
      ekle(new THREE.CylinderGeometry(0.05, 0.05, boy, 7), M.demir, px, boy / 2 + 0.2, pz);
    }
    if (tur === 'karakol') {
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const t = ekle(new THREE.CapsuleGeometry(0.2, 0.42, 3, 7), M.yastik, s * g * 0.18 + (i - 1.5) * 0.66, y + 0.86, d / 2, 0, Math.PI / 2);
        t.scale.y = 1;
      }
    }
  }

  /* ------------------------------------------------------------
     İç döşeme: yatak, masa, sandık, raf
     ------------------------------------------------------------ */
  _icDoseme(grup, tanim, icYukseklik, zy) {
    const { g, d, yatak, tur } = tanim;

    if (yatak) {
      const ykonum = new THREE.Vector3(-g * 0.26, zy, -d * 0.26);
      const yGrup = new THREE.Group();
      yGrup.position.copy(ykonum);
      yGrup.rotation.y = Math.PI / 2;

      // karyola
      const cerceve = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.28, 1.0), this.mal.ahsapKoyu);
      cerceve.position.y = 0.3;
      cerceve.castShadow = cerceve.receiveShadow = true;
      yGrup.add(cerceve);
      // şilte
      const silte = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.2, 0.92), this.mal.yatakKumas);
      silte.position.y = 0.53;
      silte.castShadow = true;
      yGrup.add(silte);
      // yastık
      const yastik = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.7), this.mal.yastik);
      yastik.position.set(-0.68, 0.68, 0);
      yGrup.add(yastik);
      // ayaklar
      for (const [bx, bz] of [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]]) {
        const ayak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.1), this.mal.ahsapKoyu);
        ayak.position.set(bx, 0.16, bz);
        yGrup.add(ayak);
      }
      grup.add(yGrup);

      const dunyaKonum = ykonum.clone();
      grup.localToWorld(dunyaKonum);
      this.etkilesimler.push({
        tur: 'yatak', konum: dunyaKonum, yaricap: 2.4, yaw: (tanim.aci ?? 0),
        metin: 'UYU'
      });
      this._carpisan(grup, new THREE.Vector3(ykonum.x, zy + 0.3, ykonum.z), new THREE.Vector3(1.1, 0.75, 2.1));
    }

    // masa + sandalye
    const masa = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.85), this.mal.ahsap);
    masa.position.set(g * 0.2, zy + 0.78, d * 0.2);
    masa.castShadow = masa.receiveShadow = true;
    grup.add(masa);
    for (const [mx, mz] of [[-0.65, -0.33], [0.65, -0.33], [-0.65, 0.33], [0.65, 0.33]]) {
      const ayak = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), this.mal.ahsap);
      ayak.position.set(g * 0.2 + mx, zy + 0.39, d * 0.2 + mz);
      grup.add(ayak);
    }
    this._carpisan(grup, new THREE.Vector3(g * 0.2, zy + 0.45, d * 0.2), new THREE.Vector3(1.6, 0.9, 0.95));

    // sandıklar
    for (let i = 0; i < 3; i++) {
      const sx = -g * 0.3 + i * 0.95, sz = d * 0.3;
      const s = rastgele(0.5, 0.75);
      const sandik = new THREE.Mesh(new THREE.BoxGeometry(s * 1.3, s, s * 0.9), this.mal.ahsap);
      sandik.position.set(sx, zy + s / 2, sz);
      sandik.rotation.y = rastgele(-0.3, 0.3);
      sandik.castShadow = sandik.receiveShadow = true;
      grup.add(sandik);
    }

    // duvar rafı
    const raf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.4), this.mal.ahsap);
    raf.position.set(0, zy + 1.7, -d / 2 + 0.45);
    grup.add(raf);

    // depo ise variller
    if (tur === 'depo') {
      for (let i = 0; i < 4; i++) {
        const varil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 12), this.mal.metal);
        varil.position.set(-g * 0.28 + i * 0.78, zy + 0.45, -d * 0.3);
        varil.castShadow = true;
        grup.add(varil);
      }
    }

    // tavan kirişleri
    for (let i = 0; i < 4; i++) {
      const kiris = new THREE.Mesh(new THREE.BoxGeometry(g - 0.4, 0.16, 0.18), this.mal.ahsapKoyu);
      kiris.position.set(0, zy + icYukseklik - 0.12, -d * 0.32 + i * (d * 0.64 / 3));
      grup.add(kiris);
    }
  }

  /* ------------------------------------------------------------
     Yer altı sığınağı
     ------------------------------------------------------------ */
  _siginakKur(tanim) {
    const { x, z, aci, yatak, derinlik } = tanim;
    const no = tanim.no ?? (this.siginakKapilari.length + 1);
    const O = SIGINAK_ODA;
    const Y = O.yanOda;
    const yuzey = this.arazi.yukseklikHam(x, z);
    const dip = yuzey - derinlik;

    const grup = new THREE.Group();
    grup.position.set(x, dip, z);
    grup.rotation.y = aci;
    grup.updateMatrixWorld(true);

    const beton = this.mal.siginakBeton;
    const zeminMal = this.mal.siginakZemin;
    const odaG = O.uzunluk, odaD = O.genislik, odaY = O.yukseklik;
    const kapiG = O.koridorGen, kapiY = 2.25;
    const kor0 = O.baslangic - 1.9;
    const odaX0 = O.baslangic;
    const odaMerkez = odaX0 + odaG / 2;
    const yanX0 = odaX0 + Y.baslangicX;
    const yanMerkez = yanX0 + Y.uzunluk / 2;

    const kutu = (g, y, d, mal, px, py, pz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(g, y, d), mal);
      m.position.set(px, py, pz);
      m.castShadow = m.receiveShadow = true;
      grup.add(m);
      return m;
    };
    const carp = (px, py, pz, sx, sy, sz) =>
      this._carpisan(grup, new THREE.Vector3(px, py, pz), new THREE.Vector3(sx, sy, sz));

    /* ================= çukur dibi ve giriş =================
       HATA: çukur yalnızca arazi ağını aşağı çekiyordu. Arazi
       ızgarası kaba olduğu için kenarlar testere gibi kırılıyor,
       yukarıdan bakınca açılı kara dilimler ve toprağın içinden
       çıkan beton parçaları görünüyordu — oyuncunun "yapı
       bozulması" dediği şey buydu. Çukur artık beton istinat
       duvarıyla kaplanıyor: ham arazi kesiti hiçbir yerden
       görünmüyor, giriş de bilinçli bir mimariye dönüşüyor. */
    const istinat = this.mal.siginakBeton, demir = this.mal.siginakDemir;
    const cukurG = CUKUR.arka + CUKUR.on, orta = (CUKUR.on - CUKUR.arka) / 2;
    const K2 = CUKUR.duvar, bG = CUKUR.merdivenGen;
    const platform = new THREE.Mesh(new THREE.BoxGeometry(cukurG + K2, 0.3, CUKUR.yan * 2 + K2), zeminMal);
    platform.position.set(orta, -0.1, 0);
    platform.receiveShadow = true;
    grup.add(platform);

    /* --- istinat duvarları: zeminden 35 cm yukarıda biter --- */
    const duvarY = derinlik + 0.75, duvarM = duvarY / 2 - 0.4, tepe = derinlik + 0.35;
    const duvar = (g, d, px, pz) => {
      kutu(g, duvarY, d, istinat, px, duvarM, pz);
      kutu(g + 0.12, 0.1, d + 0.12, this.mal.beton, px, tepe + 0.05, pz);
      /* korkuluk payı da engeldir: çukura düşülmez */
      carp(px, (tepe + 0.65) / 2, pz, g, tepe + 0.65, d);
    };
    const yanParca = (CUKUR.yan * 2 - bG) / 2 + K2;
    for (const yon of [-1, 1]) {
      duvar(K2, yanParca, -CUKUR.arka - K2 / 2, yon * (bG / 2 + yanParca / 2));
      duvar(cukurG + K2, K2, orta + K2 / 2, yon * (CUKUR.yan + K2 / 2));
      /* korkuluk */
      const L = cukurG, rz = yon * (CUKUR.yan + K2 / 2);
      for (let i = 0; i < 7; i++) kutu(0.06, 0.62, 0.06, demir, -CUKUR.arka + i * (L / 6), tepe + 0.38, rz);
      kutu(L, 0.05, 0.05, demir, orta, tepe + 0.68, rz);
      kutu(L, 0.04, 0.04, demir, orta, tepe + 0.4, rz);
      /* portal yanı */
      const g2 = CUKUR.yan - (kapiG + 1.1) / 2;
      if (g2 > 0.2) duvar(K2, g2, CUKUR.on + K2 / 2, yon * ((kapiG + 1.1) / 2 + g2 / 2));
    }

    /* --- merdiven: dışarı doğru YUKARI çıkar ---
       Basamakların eğimi, zemin fonksiyonundaki rampayla birebir
       aynıdır; oyuncu basamağa takılmaz, havada da yürümez. */
    const bSay = Math.round(derinlik / 0.2), bEn = CUKUR.merdiven / bSay;
    for (let i = 0; i < bSay; i++) {
      const y = derinlik * (i + 0.5) / bSay;
      const h = Math.min(y + 0.4, 0.9);
      kutu(bEn + 0.02, h, bG, istinat, -CUKUR.arka - (i + 0.5) * bEn, y - h / 2, 0);
      if (i % 2 === 0) kutu(0.05, 0.025, bG - 0.2, demir, -CUKUR.arka - i * bEn - 0.03, y + 0.004, 0);
    }
    const mX = -CUKUR.arka - K2 - (CUKUR.merdiven - K2) / 2;
    for (const yon of [-1, 1]) {
      const pz = yon * (bG / 2 + 0.2);
      kutu(CUKUR.merdiven - K2, duvarY, 0.4, istinat, mX, duvarM, pz);
      kutu(CUKUR.merdiven - K2, 0.1, 0.5, this.mal.beton, mX, tepe + 0.05, pz);
      carp(mX, (tepe + 0.55) / 2, pz, CUKUR.merdiven - K2, tepe + 0.55, 0.4);
      const kol = kutu(Math.hypot(CUKUR.merdiven, derinlik), 0.055, 0.055, demir,
        -CUKUR.arka - CUKUR.merdiven / 2, derinlik / 2 + 0.95, yon * (bG / 2 - 0.08));
      kol.rotation.z = -Math.atan2(derinlik, CUKUR.merdiven);
    }

    // portal
    const portalY = 3.2;
    for (const yon of [-1, 1]) {
      kutu(1.8, portalY, 0.55, beton, kor0 + 0.9, portalY / 2, yon * (kapiG / 2 + 0.28));
      carp(kor0 + 0.9, portalY / 2, yon * (kapiG / 2 + 0.28), 1.8, portalY, 0.55);
    }
    kutu(2.0, portalY - kapiY, kapiG + 1.1, beton, kor0 + 0.9, kapiY + (portalY - kapiY) / 2, 0);
    // beton saçak
    kutu(1.1, 0.3, kapiG + 2.2, beton, kor0 - 0.2, portalY - 0.15, 0);

    // tabela
    const tuval = document.createElement('canvas');
    tuval.width = 256; tuval.height = 64;
    const tg = tuval.getContext('2d');
    tg.fillStyle = '#1b1d17'; tg.fillRect(0, 0, 256, 64);
    tg.strokeStyle = '#d9b05a'; tg.lineWidth = 3; tg.strokeRect(4, 4, 248, 56);
    tg.fillStyle = '#f2d79a'; tg.font = 'bold 30px Arial'; tg.textAlign = 'center';
    tg.fillText(no + ' NUMARALI SIĞINAK', 128, 28);
    tg.fillStyle = tanim.merkez ? '#ffd86b' : '#c9b98a';
    tg.font = 'bold 19px Arial';
    tg.fillText(tanim.ad ?? 'MEVZİ', 128, 52);
    const tDoku = new THREE.CanvasTexture(tuval);
    tDoku.colorSpace = THREE.SRGBColorSpace;
    const tabela = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.52),
      new THREE.MeshBasicMaterial({ map: tDoku }));
    tabela.position.set(kor0 - 0.03, 2.7, 0);
    tabela.rotation.y = -Math.PI / 2;
    tabela.userData.birlestirme = false;
    grup.add(tabela);

    /* ================= çelik kapı =================
       Eskiden giriş ağzı toprakla kaplı şekilsiz bir kütleydi.
       Yerine gerçek, iki kanatlı sığınak kapısı: normalde açık,
       F ile kapanır, mermi yiyince parçalanır. */
    const kapiX = kor0 + 1.75;
    const kapi = new SiginakKapisi(grup, this.mal, {
      x: kapiX, kapiG, kapiY, no, aci,
      dunyaKonum: new THREE.Vector3(
        x + Math.sin(aci) * kapiX, dip, z + Math.cos(aci) * kapiX)
    });
    kapi.taban = dip;
    kapi.ad = tanim.ad ?? 'MEVZİ';
    kapi.merkez = !!tanim.merkez;
    this.siginakKapilari.push(kapi);

    /* ========== merkez sığınak: komuta mevkii ========== */
    if (tanim.merkez) {
      const ko = new KomutaOdasi(grup, this.mal, {
        odaMerkez, odaD,
        dunyaKonum: new THREE.Vector3(x, dip, z), aci
      });
      this.komutaOdasi = ko;
      for (const e of ko.etkilesimler) this.etkilesimler.push(e);
      for (const k of ko.carpisanlar) {
        carp(ko.kok.position.x + k.lx, k.y / 2, ko.kok.position.z + k.lz,
          k.g, k.y, k.d);
      }
    }

    /* ================= koridor ================= */
    const korUzun = odaX0 - kor0;
    kutu(korUzun + 0.6, 0.3, kapiG + 0.6, zeminMal, kor0 + korUzun / 2, -0.15, 0);
    kutu(korUzun + 0.6, 0.4, kapiG + 1.1, beton, kor0 + korUzun / 2, kapiY + 0.2, 0);
    carp(kor0 + korUzun / 2, kapiY + 0.2, 0, korUzun + 0.6, 0.4, kapiG + 1.1);
    for (const yon of [-1, 1]) {
      kutu(korUzun, kapiY + 0.4, 0.4, beton, kor0 + korUzun / 2, (kapiY + 0.4) / 2, yon * (kapiG / 2 + 0.2));
      carp(kor0 + korUzun / 2, (kapiY + 0.4) / 2, yon * (kapiG / 2 + 0.2), korUzun, kapiY + 0.4, 0.4);
    }

    /* ================= ana galeri ================= */
    kutu(odaG + 1.0, 0.4, odaD + 1.0, zeminMal, odaMerkez, -0.2, 0);
    kutu(odaG + 1.0, 0.6, odaD + 1.0, beton, odaMerkez, odaY + 0.3, 0);
    carp(odaMerkez, odaY + 0.3, 0, odaG + 1.0, 0.6, odaD + 1.0);

    // yan duvarlar (yan oda ağızları boş bırakılır)
    for (const yon of [-1, 1]) {
      const zDuv = yon * (odaD / 2 + 0.2);
      // ön parça
      const onUz = yanX0 - odaX0;
      kutu(onUz, odaY, 0.4, beton, odaX0 + onUz / 2, odaY / 2, zDuv);
      carp(odaX0 + onUz / 2, odaY / 2, zDuv, onUz, odaY, 0.4);
      // arka parça
      const arkaBas = yanX0 + Y.uzunluk;
      const arkaUz = (odaX0 + odaG) - arkaBas;
      kutu(arkaUz, odaY, 0.4, beton, arkaBas + arkaUz / 2, odaY / 2, zDuv);
      carp(arkaBas + arkaUz / 2, odaY / 2, zDuv, arkaUz, odaY, 0.4);
      // ağzın üstü (lento)
      kutu(Y.uzunluk, odaY - 2.3, 0.4, beton, yanMerkez, 2.3 + (odaY - 2.3) / 2, zDuv);
    }
    // arka duvar + gözetleme yarığı
    kutu(0.5, odaY, odaD + 1.0, beton, odaX0 + odaG + 0.25, odaY / 2, 0);
    carp(odaX0 + odaG + 0.25, odaY / 2, 0, 0.5, odaY, odaD + 1.0);
    // ön duvar (koridor ağzı hariç)
    for (const yon of [-1, 1]) {
      const gen = (odaD + 1.0 - kapiG) / 2;
      kutu(0.4, odaY, gen, beton, odaX0 - 0.2, odaY / 2, yon * (kapiG / 2 + gen / 2));
      carp(odaX0 - 0.2, odaY / 2, yon * (kapiG / 2 + gen / 2), 0.4, odaY, gen);
    }

    /* ================= yan odalar ================= */
    const yanIsimler = ['CEPHANELİK', 'REVİR'];
    for (let yi = 0; yi < 2; yi++) {
      const yon = yi === 0 ? -1 : 1;
      const yanY = odaY - 0.35;
      const zMerkez = yon * (odaD / 2 + Y.derinlik / 2);
      // zemin + tavan
      kutu(Y.uzunluk + 0.8, 0.4, Y.derinlik + 0.6, zeminMal, yanMerkez, -0.2, zMerkez);
      kutu(Y.uzunluk + 0.8, 0.5, Y.derinlik + 0.6, beton, yanMerkez, yanY + 0.25, zMerkez);
      carp(yanMerkez, yanY + 0.25, zMerkez, Y.uzunluk + 0.8, 0.5, Y.derinlik + 0.6);
      // dış duvar
      const disZ = yon * (odaD / 2 + Y.derinlik + 0.2);
      kutu(Y.uzunluk + 0.8, yanY, 0.4, beton, yanMerkez, yanY / 2, disZ);
      carp(yanMerkez, yanY / 2, disZ, Y.uzunluk + 0.8, yanY, 0.4);
      // yan duvarlar
      for (const ux of [-1, 1]) {
        const px = yanMerkez + ux * (Y.uzunluk / 2 + 0.2);
        kutu(0.4, yanY, Y.derinlik + 0.4, beton, px, yanY / 2, zMerkez);
        carp(px, yanY / 2, zMerkez, 0.4, yanY, Y.derinlik + 0.4);
      }
      // tabela
      const yt = document.createElement('canvas');
      yt.width = 256; yt.height = 56;
      const yc = yt.getContext('2d');
      yc.fillStyle = '#1b1d17'; yc.fillRect(0, 0, 256, 56);
      yc.strokeStyle = '#8fa06a'; yc.lineWidth = 2; yc.strokeRect(3, 3, 250, 50);
      yc.fillStyle = '#dbe3bf'; yc.font = 'bold 22px Arial'; yc.textAlign = 'center';
      yc.fillText(yanIsimler[yi], 128, 37);
      const yd = new THREE.CanvasTexture(yt);
      yd.colorSpace = THREE.SRGBColorSpace;
      const ytab = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.33),
        new THREE.MeshBasicMaterial({ map: yd }));
      ytab.position.set(yanMerkez, 2.45, yon * (odaD / 2 + 0.02));
      ytab.rotation.y = yon > 0 ? Math.PI : 0;
      ytab.userData.birlestirme = false;
      grup.add(ytab);

      if (yi === 0) {
        /* cephanelik: raflar, sandıklar, mermi kasaları */
        for (let r = 0; r < 2; r++) {
          kutu(Y.uzunluk - 1.2, 0.1, 0.6, this.mal.metal,
            yanMerkez, 0.95 + r * 0.85, zMerkez - yon * (Y.derinlik / 2 - 0.45));
          for (let i = 0; i < 6; i++) {
            kutu(0.6, 0.38, 0.42, this.mal.ahsapKoyu,
              yanMerkez - Y.uzunluk / 2 + 0.9 + i * 0.75, 1.2 + r * 0.85,
              zMerkez - yon * (Y.derinlik / 2 - 0.45));
          }
        }
        for (let i = 0; i < 4; i++) {
          kutu(0.9, 0.55, 0.65, this.mal.ahsap,
            yanMerkez - 1.6 + i * 1.1, 0.42, zMerkez + yon * 1.1);
        }
      } else {
        /* revir: sedye, ecza dolabı, lamba */
        const sedye = kutu(2.0, 0.12, 0.85, this.mal.metal, yanMerkez - 0.9, 0.62, zMerkez + yon * 0.9);
        kutu(1.9, 0.16, 0.78, this.mal.yatakKumas, yanMerkez - 0.9, 0.76, zMerkez + yon * 0.9);
        kutu(0.42, 0.12, 0.6, this.mal.yastik, yanMerkez - 1.72, 0.9, zMerkez + yon * 0.9);
        for (const sx of [-1.75, -0.05]) {
          for (const sz of [-0.35, 0.35]) {
            kutu(0.08, 0.6, 0.08, this.mal.metal, yanMerkez + sx, 0.3, zMerkez + yon * 0.9 + sz);
          }
        }
        // ecza dolabı
        kutu(1.1, 1.5, 0.45, this.mal.metal, yanMerkez + 1.5, 0.75, zMerkez - yon * (Y.derinlik / 2 - 0.4));
        const hac = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.02),
          new THREE.MeshBasicMaterial({ color: 0xcf3b2a }));
        hac.position.set(yanMerkez + 1.5, 1.2, zMerkez - yon * (Y.derinlik / 2 - 0.62));
        grup.add(hac);
        const hac2 = hac.clone();
        hac2.rotation.z = Math.PI / 2;
        grup.add(hac2);
      }
    }

    /* ================= destek kirişleri ================= */
    for (let i = 0; i < 5; i++) {
      const kx = odaX0 + 1.5 + i * 3.0;
      for (const yon of [-1, 1]) {
        kutu(0.24, odaY, 0.24, this.mal.ahsapKoyu, kx, odaY / 2, yon * (odaD / 2 - 0.45));
      }
      kutu(0.22, 0.22, odaD - 0.7, this.mal.ahsapKoyu, kx, odaY - 0.22, 0);
    }

    /* ================= gözetleme yarığı (arka duvar) ================= */
    const yarikY = 1.55;
    kutu(0.55, 0.42, 2.4, this.mal.metal, odaX0 + odaG + 0.25, yarikY, 0);
    // dışarı bakan ışık hissi
    const yarik = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.34),
      new THREE.MeshBasicMaterial({ color: 0x2b3a46 }));
    yarik.position.set(odaX0 + odaG - 0.02, yarikY, 0);
    yarik.rotation.y = Math.PI / 2;
    grup.add(yarik);
    // yarık önünde kum torbası ve dürbün
    for (let i = 0; i < 6; i++) {
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.5, 3, 7), this.mal.yastik);
      t.rotation.z = Math.PI / 2;
      t.position.set(odaX0 + odaG - 0.75, 0.3 + Math.floor(i / 3) * 0.46, (i % 3) * 0.8 - 0.8);
      t.castShadow = true;
      grup.add(t);
    }

    /* ================= ana galeri döşemesi ================= */
    // telsiz masası
    kutu(2.2, 0.1, 0.95, this.mal.ahsap, odaX0 + 2.0, 0.82, odaD / 2 - 0.9);
    kutu(0.55, 0.36, 0.4, this.mal.metal, odaX0 + 1.5, 1.05, odaD / 2 - 0.9);
    const antenB = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 1.1, 5), this.mal.metal);
    antenB.position.set(odaX0 + 1.75, 1.6, odaD / 2 - 0.9);
    grup.add(antenB);
    // harita panosu
    const pano = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xbfb496, roughness: 0.92 }));
    pano.position.set(odaX0 + 2.0, 1.85, odaD / 2 + 0.18);
    pano.rotation.y = Math.PI;
    grup.add(pano);

    // soba ve boru
    const soba = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.37, 0.85, 12), this.mal.metal);
    soba.position.set(odaX0 + odaG - 2.2, 0.42, -odaD / 2 + 0.9);
    soba.castShadow = true;
    grup.add(soba);
    const boru = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 8), this.mal.metal);
    boru.position.set(odaX0 + odaG - 2.2, 1.85, -odaD / 2 + 0.9);
    grup.add(boru);

    // ranzalar
    if (yatak) {
      for (let r = 0; r < 2; r++) {
        const bx = odaX0 + odaG - 4.6 + r * 2.4;
        const bz = -odaD / 2 + 1.0;
        for (let kat = 0; kat < 2; kat++) {
          const yk = 0.42 + kat * 0.95;
          kutu(2.0, 0.12, 0.95, this.mal.metal, bx, yk, bz);
          kutu(1.9, 0.16, 0.88, this.mal.yatakKumas, bx, yk + 0.14, bz);
          kutu(0.44, 0.13, 0.66, this.mal.yastik, bx - 0.66, yk + 0.26, bz);
        }
        for (const sx of [-0.95, 0.95]) {
          for (const sz of [-0.42, 0.42]) {
            kutu(0.07, 2.0, 0.07, this.mal.metal, bx + sx, 1.0, bz + sz);
          }
        }
        if (r === 0) {
          const dk = new THREE.Vector3(bx, 0.6, bz);
          grup.localToWorld(dk);
          this.etkilesimler.push({
            tur: 'yatak', konum: dk, yaricap: 2.4, metin: 'UYU', yaw: aci, siginak: true
          });
        }
      }
    }

    // masa ve sandalyeler (ortada)
    kutu(2.4, 0.1, 1.1, this.mal.ahsap, odaMerkez + 1.2, 0.8, 0.4);
    for (let i = 0; i < 4; i++) {
      const sn = kutu(0.6, 0.5, 0.55, this.mal.ahsap,
        odaMerkez + 0.2 + (i % 2) * 2.0, 0.4, (i < 2 ? -0.9 : 1.7));
      sn.rotation.y = rastgele(-0.25, 0.25);
    }
    // variller
    for (let i = 0; i < 3; i++) {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.92, 12), this.mal.metal);
      v.position.set(odaX0 + 1.1, 0.46, -odaD / 2 + 0.85 + i * 0.8);
      v.castShadow = true;
      grup.add(v);
    }

    /* ================= aydınlatma ================= */
    this.siginakLambalari = this.siginakLambalari ?? [];
    const lambaNokta = [
      { x: kor0 + korUzun / 2, y: kapiY - 0.25, z: 0, g: 11, m: 6 },
      { x: odaX0 + 2.4, y: odaY - 0.3, z: 0, g: 14, m: 10 },
      { x: odaMerkez, y: odaY - 0.3, z: 0, g: 14, m: 10 },
      { x: odaX0 + odaG - 2.4, y: odaY - 0.3, z: 0, g: 14, m: 10 },
      { x: yanMerkez, y: odaY - 0.7, z: -(odaD / 2 + Y.derinlik / 2), g: 11, m: 7 },
      { x: yanMerkez, y: odaY - 0.7, z: (odaD / 2 + Y.derinlik / 2), g: 11, m: 7 }
    ];
    for (const ln of lambaNokta) {
      const yerel = new THREE.Vector3(ln.x, ln.y, ln.z);
      const dunyaK = yerel.clone(); grup.localToWorld(dunyaK);
      const l = new THREE.PointLight(0xffc48f, ln.m, ln.g, 2);
      l.position.copy(dunyaK);
      this.nesne.add(l);
      this.siginakLambalari.push(l);
      const amp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xffdcae }));
      amp.position.copy(yerel);
      grup.add(amp);
      const kablo = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 5), this.mal.metal);
      kablo.position.set(ln.x, ln.y + 0.17, ln.z);
      grup.add(kablo);
    }

    this.siginakGirisleri.push(new THREE.Vector3(x, yuzey, z));

    grubuBirlestir(grup, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(grup);
  }


  /* ------------------------------------------------------------
     Dışarıdan kullanım
     ------------------------------------------------------------ */

  /** Oyuncunun yakınındaki etkileşim noktası. */
  etkilesimBul(konum) {
    let enIyi = null, enIyiMesafe = Infinity;
    for (const e of this.etkilesimler) {
      if (e.pasif) continue;
      const m = konum.distanceTo(e.konum);
      if (m < e.yaricap && m < enIyiMesafe) { enIyiMesafe = m; enIyi = e; }
    }
    /* sığınak kapısı: F ile aç/kapa */
    for (const k of this.siginakKapilari) {
      if (k.kirik) continue;
      const m = konum.distanceTo(k.dunyaKonum);
      if (m < 3.4 && m < enIyiMesafe) {
        enIyiMesafe = m;
        enIyi = {
          tur: 'siginakKapisi', kapi: k, konum: k.dunyaKonum,
          yaricap: 3.4, metin: `${k.no} NUMARALI SIĞINAK · ${k.durumMetni}`
        };
      }
    }
    return enIyi;
  }

  /** Kapı animasyonları ve kapalı kapıların çarpışması. */
  kapilariGuncelle(dt) {
    let degisti = false;
    for (const k of this.siginakKapilari) {
      const onceki = k.oran > 0.12;
      k.guncelle(dt);
      if ((k.oran > 0.12) !== onceki) degisti = true;
    }
    return degisti;
  }

  /** Kapalı kapıların engel kutuları. */
  kapiCarpisanlari() {
    const liste = [];
    for (const k of this.siginakKapilari) {
      const c = k.carpisanVer(k.taban ?? 0);
      if (c) liste.push(c);
    }
    return liste;
  }

  /** Mermi isabetinde kapıya hasar. */
  kapiVur(nokta, hasar) {
    for (const k of this.siginakKapilari) {
      if (k.acik || k.kirik) continue;
      if (nokta.distanceTo(k.dunyaKonum) > 2.6) continue;
      return { kapi: k, parcalandi: k.hasarAl(hasar) };
    }
    return null;
  }

  /** Zemin kotunu, içinde bulunulan yapının döşemesine yükseltir. */
  zemin(x, y, z) {
    for (const oda of this.icZeminler) {
      const dx = x - oda.x, dz = z - oda.z;
      const c = Math.cos(oda.aci), s = Math.sin(oda.aci);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) >= oda.yarimG || Math.abs(lz) >= oda.yarimD) continue;
      if (y > oda.tavan) continue;
      return oda.y;
    }
    return null;
  }

  /** Gece iç ışıklarını yakar. */
  /**
   * Yalnızca oyuncuya yakın ışıklar açık kalsın.
   * İleri (forward) işleyicide her ışık tüm gölgelendiricilere
   * eklendiği için bu, kare süresini belirgin düşürür.
   */
  yakinIsiklariYonet(konum, enFazlaIsik = 4) {
    const hepsi = this._tumIsiklar ?? (this._tumIsiklar = [
      ...(this.isikKaynaklari ?? []).map((i) => ({ isik: i, bina: true })),
      ...(this.siginakLambalari ?? []).map((i) => ({ isik: i, bina: false }))
    ]);
    if (!hepsi.length) return;
    this._isikSayac = (this._isikSayac ?? 0) + 1;
    if (this._isikSayac % 10 !== 0) return;       // 10 karede bir yeter

    const adaylar = [];
    for (const h of hepsi) {
      if (h.bina && !this._binaIsiklariAcik) { h.isik.visible = false; continue; }
      const d2 = h.isik.position.distanceToSquared(konum);
      if (d2 > 2500) { h.isik.visible = false; continue; }   // 50 m
      adaylar.push({ h, d2 });
    }
    adaylar.sort((a, b) => a.d2 - b.d2);
    for (let i = 0; i < adaylar.length; i++) {
      adaylar[i].h.isik.visible = i < enFazlaIsik;
    }
  }

  isiklariAyarla(acik, siddet = 7) {
    this._binaIsiklariAcik = acik;
    for (const i of this.isikKaynaklari) {
      i.visible = acik;
      i.intensity = acik ? siddet : 0;
    }
  }

  yikim() {
    this.nesne.traverse((n) => n.geometry?.dispose?.());
    for (const m of Object.values(this.mal)) m.dispose?.();
  }
}

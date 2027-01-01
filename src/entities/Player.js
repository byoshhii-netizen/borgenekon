/* ============================================================
   BORGENEKON — oyuncu
   Birinci şahıs hareket, kamera, can/zırh, etkileşim ve
   silah bağlamının kurulması.
   ============================================================ */

import { HILE } from '../core/HileDurumu.js';
import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { kistir, karistir, yaklas, rastgele, isaretliRastgele } from '../core/Utils.js';

const YERCEKIMI = -22;
const GOZ_YUKSEKLIK = 1.68;
const YATIK_YUKSEKLIK = 0.42;
const EGILMIS_YUKSEKLIK = 1.08;
const YARICAP = 0.4;

export class Oyuncu {
  constructor(motor, dunya, girdi) {
    this.motor = motor;
    this.dunya = dunya;
    this.girdi = girdi;

    this.konum = new THREE.Vector3();
    this.hiz = new THREE.Vector3();
    this.bakis = { yaw: 0, pitch: 0 };
    this.gozYuksekligi = GOZ_YUKSEKLIK;
    this.egilmeOrani = 0;
    this.yerde = true;
    this.kosuyor = false;
    this.yatiyor = false;
    this.yatmaOrani = 0;
    this.yanEgim = 0;
    this.nefesTutuyor = false;

    this.enFazlaCan = 100;
    this.can = 100;
    this.zirh = 0;
    this.enFazlaZirh = 0;
    this.sonHasarZamani = -99;
    this.olu = false;
    this.dokunulmaz = false;
    this.havaDestegiHakki = 0;

    /* kamera sarsıntısı */
    this.sarsinti = 0;
    this.sarsintiFaz = 0;
    this._adimBirikim = 0;
    this._egilmeTik = false;
    this._kosmaTik = false;

    /* geri tepme (silahtan gelir) */
    this.geriTepmeDikey = 0;
    this.geriTepmeYatay = 0;

    this.carpismaGecici = new THREE.Vector3();
    this.ileriVektor = new THREE.Vector3();
    this.sagVektor = new THREE.Vector3();
    this.ustVektor = new THREE.Vector3(0, 1, 0);
  }

  /* ------------------------------------------------------------ */
  dogur(konum, yaw = 0) {
    this.konum.copy(konum);
    this.konum.y = this.dunya.yukseklik(konum.x, konum.z);
    this.hiz.set(0, 0, 0);
    this.bakis.yaw = yaw;
    this.bakis.pitch = 0;
    this.can = this.enFazlaCan;
    this.olu = false;
    this.cokme = null;
    this.uyku = null;
    this.yatiyor = false;
    this.yatmaOrani = 0;
    this.yanEgim = 0;
    this.cokmeRoll = 0;
    this.egilmekIstiyor = false;
    this.nefesTutuyor = false;
    this.kosuyor = false;
    this.egilmeOrani = 0;
    this.gozYuksekligi = GOZ_YUKSEKLIK;
  }

  get kameraKonumu() {
    return new THREE.Vector3(this.konum.x, this.konum.y + this.gozYuksekligi, this.konum.z);
  }

  get yatayHiz() {
    return Math.hypot(this.hiz.x, this.hiz.z);
  }

  /* ------------------------------------------------------------
     Bakış
     ------------------------------------------------------------ */
  bakisGuncelle(dt) {
    const g = this.girdi;
    if (!g.kilitli) return;

    const nisanOrani = this.aktifSilah?.nisanOrani ?? 0;
    const hassasiyet = ayarlar.al('fareHassasiyeti') * 0.0022;
    const durbunCarpan = karistir(1, ayarlar.al('durbunHassasiyeti'), nisanOrani);
    const nefesCarpan = this.nefesTutuyor ? 0.45 : 1;

    const dx = g.fare.dx * hassasiyet * durbunCarpan * nefesCarpan;
    const dy = g.fare.dy * hassasiyet * durbunCarpan * nefesCarpan
      * (ayarlar.al('dikeyTers') ? -1 : 1);

    this.bakis.yaw -= dx;
    this.bakis.pitch -= dy;
    this.bakis.pitch = kistir(this.bakis.pitch, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.02);
  }

  /* ------------------------------------------------------------
     Hareket
     ------------------------------------------------------------ */
  /** Hile: duvardan geçerek uçuş. */
  _hayaletGuncelle(dt) {
    const g = this.girdi, v = g.hareketVektoru(), hiz = (g.eylem('kos') ? 34 : 11) * Math.max(1, HILE.hiz), y = this.bakis.yaw, p = this.bakis.pitch, ileri = -v.z;
    this.konum.x += (-Math.sin(y) * Math.cos(p) * ileri + Math.cos(y) * v.x) * hiz * dt; this.konum.z += (-Math.cos(y) * Math.cos(p) * ileri - Math.sin(y) * v.x) * hiz * dt;
    this.konum.y += (Math.sin(p) * ileri + (g.eylem('zipla') ? 1 : 0) - (g.eylem('egil') ? 1 : 0)) * hiz * dt; const t = this.dunya.arazi.yukseklik(this.konum.x, this.konum.z) - 6; if (this.konum.y < t) this.konum.y = t; this.konum.y = Math.min(160, this.konum.y);
    this.hiz.set(0, 0, 0); this.yerde = true; this.kosuyor = false; this.yatiyor = false; this.egilmekIstiyor = false; this.egilmeOrani = this.yatmaOrani = this.yanEgim = 0; this.gozYuksekligi = GOZ_YUKSEKLIK; this.basamakOfset = 0; this.dunya.oyuncuSiniriUygula(this.konum);
  }

  hareketGuncelle(dt) {
    if (HILE.hayalet) return this._hayaletGuncelle(dt);
    const g = this.girdi;

    /* --- eğilme --- */
    const egilmeTutma = ayarlar.al('egilmeTutma');
    if (egilmeTutma) {
      this.egilmekIstiyor = g.eylem('egil');
    } else if (g.eylemBasildi('egil')) {
      this.egilmekIstiyor = !this.egilmekIstiyor;
    }

    /* --- yere yatma (Z) --- */
    if (g.eylemBasildi('yat')) {
      if (this.yatiyor) this._kalkmayaBasla();
      else if (this.yerde) { this.yatiyor = true; this.egilmekIstiyor = false; ses.arayuz('tik'); }
    }
    // yatarken Space de kaldırır (zıplamaz)
    if (this.yatiyor && g.eylemBasildi('zipla')) { this._kalkmayaBasla(); }

    /* --- yana yaslanma (Q / E) --- */
    let yanIstek = 0;
    if (!this.yatiyor) {
      if (g.eylem('yanSol')) yanIstek -= 1;
      if (g.eylem('yanSag')) yanIstek += 1;
    }
    // duvara girmesin: yaslanacağı yer boş mu?
    if (yanIstek !== 0) {
      const yon = yanIstek;
      const c = Math.cos(this.bakis.yaw), sn = Math.sin(this.bakis.yaw);
      const sagX = c * yon, sagZ = -sn * yon;
      const dene = this._yanDeneme ?? (this._yanDeneme = new THREE.Vector3());
      dene.set(this.konum.x + sagX * 0.75, this.konum.y, this.konum.z + sagZ * 0.75);
      const once = dene.clone();
      this.dunya.carpismaCoz(dene, 0.3, this.gozYuksekligi, 0);
      if (dene.distanceToSquared(once) > 0.02) yanIstek = 0;
    }
    this.yanEgim = yaklas(this.yanEgim ?? 0, yanIstek, 8, dt);
    if (Math.abs(this.yanEgim) < 0.004) this.yanEgim = 0;

    /* --- koşma --- */
    const kosmaTutma = ayarlar.al('kosmaTutma');
    let kosmakIstiyor;
    if (kosmaTutma) kosmakIstiyor = g.eylem('kos');
    else {
      if (g.eylemBasildi('kos')) this._kosmaAcik = !this._kosmaAcik;
      kosmakIstiyor = this._kosmaAcik;
    }

    this.nefesTutuyor = g.eylem('yatBekle') && (this.aktifSilah?.nisanOrani ?? 0) > 0.5;
    /* çay/kahve sakinliği zamanla söner */
    if (this.sakinlikSure > 0) {
      this.sakinlikSure -= dt;
      if (this.sakinlikSure <= 0) this.sakinlik = 0;
    } else if (this.sakinlik) {
      this.sakinlik = Math.max(0, this.sakinlik - dt * 0.1);
    }

    /* --- giriş vektörü --- */
    const girdiVek = g.hareketVektoru();
    const ileriMi = girdiVek.z < -0.1;
    /* Koşu: arazi engebesinde "yerde" bayrağı bir kare bile düşse
       koşu kesiliyor, silah duruşu zıplıyordu. Kısa bir hoşgörü
       (coyote) süresi ile koşu kararlı hâle getirildi. */
    if (this.yerde) this._yerdeHosgoru = 0.28;
    else this._yerdeHosgoru = Math.max(0, (this._yerdeHosgoru ?? 0) - dt);
    const yerdeSayilir = this.yerde || this._yerdeHosgoru > 0;

    const kosabilir = kosmakIstiyor && ileriMi && !this.egilmekIstiyor
      && !this.yatiyor && yerdeSayilir && Math.abs(girdiVek.x) < 0.92
      && !(this.aktifSilah?.nisanda);

    // açılırken anında, kapanırken 0.12 sn gecikmeli: titreme olmaz
    if (kosabilir) { this.kosuyor = true; this._kosuBirak = 0.12; }
    else {
      this._kosuBirak = Math.max(0, (this._kosuBirak ?? 0) - dt);
      if (this._kosuBirak <= 0) this.kosuyor = false;
    }

    /* --- hız hedefi --- */
    const zorluk = ayarlar.zorluk;
    const silahCarpan = this.aktifSilah?.tanim.hareketCarpan ?? 1;
    const zirhCarpan = this.zirhHareketCarpani ?? 1;
    let temelHiz = 4.35;
    if (this.kosuyor) temelHiz = 7.1;
    if (this.egilmekIstiyor) temelHiz = 2.05;
    if (this.yatiyor) temelHiz = 1.25;
    const nisanYavas = karistir(1, 0.58, this.aktifSilah?.nisanOrani ?? 0);
    const hedefHiz = temelHiz * nisanYavas * silahCarpan * zirhCarpan * HILE.hiz;

    /* --- yön dünyaya çevir ---
       Kamera yaw = 0 iken -Z yönüne bakar. Buna göre:
         ileri (-Z yerel) -> dünyada (-sin yaw, -cos yaw)
         sağ   (+X yerel) -> dünyada ( cos yaw, -sin yaw)
       girdiVek.z ileri için -1 olduğundan dönüşüm:
         x = gx*cos + gz*sin
         z = -gx*sin + gz*cos                                   */
    const sinYaw = Math.sin(this.bakis.yaw), cosYaw = Math.cos(this.bakis.yaw);
    const istekX = girdiVek.x * cosYaw + girdiVek.z * sinYaw;
    const istekZ = -girdiVek.x * sinYaw + girdiVek.z * cosYaw;

    const hedefVx = istekX * hedefHiz;
    const hedefVz = istekZ * hedefHiz;

    const ivme = this.yerde ? 13 : 3.2;
    this.hiz.x = yaklas(this.hiz.x, hedefVx, ivme, dt);
    this.hiz.z = yaklas(this.hiz.z, hedefVz, ivme, dt);

    /* --- zıplama --- */
    if (this.yerde && g.eylemBasildi('zipla') && !this.egilmekIstiyor) {
      this.hiz.y = 7.3 * Math.sqrt(HILE.zipla);
      this.yerde = false;
    }

    /* --- yerçekimi --- */
    this.hiz.y += YERCEKIMI * dt;
    if (this.hiz.y < -58) this.hiz.y = -58;

    /* --- konum --- */
    this.konum.x += this.hiz.x * dt;
    this.konum.z += this.hiz.z * dt;
    const ayakY = this.konum.y, basiyordu = this.yerde && this.hiz.y <= 0;
    this.konum.y += this.hiz.y * dt;

    /* --- zemin ---
       Üst kat döşemesi, masa, sandık gibi kutuların üstü de zemindir.
       Eskiden yalnız arazi ve zemin kat döşemesi sayılıyordu: kutu
       üstünde duran oyuncu her karede bir santim düşüp geri kalkıyor,
       bina içinde görüntü titriyordu. */
    let zemin = this.dunya.zemin(this.konum.x, basiyordu ? ayakY : this.konum.y, this.konum.z);
    const ust = this.dunya.ustYuzey(this.konum.x, this.konum.z, Math.max(zemin, this.konum.y - (basiyordu ? 0.42 : 0.02)), ayakY + 0.012, YARICAP);
    if (ust > zemin) zemin = ust;
    /* Basamak ya da yokuş aşağı: havada kalıp düşmek yerine zemini izle. */
    if (basiyordu && this.konum.y > zemin && ayakY - zemin < 0.42) { const f = ayakY - zemin; if (f > 0.05) this.basamakOfset = Math.min(0.5, (this.basamakOfset ?? 0) + f); this.konum.y = zemin; }
    if (this.konum.y <= zemin) {
      if (!this.yerde && this.hiz.y < -11) {
        // düşme hasarı
        const hasar = Math.max(0, (-this.hiz.y - 11) * 3.4);
        if (hasar > 1 && HILE.zipla === 1) this.hasarAl(hasar, null, 'dusme');
        this.sarsintiEkle(kistir(hasar / 30, 0.1, 1));
      }
      this.konum.y = zemin;
      this.hiz.y = 0;
      this.yerde = true;
    } else {
      this.yerde = false;
    }

    /* --- çarpışma --- */
    const oncekiY = this.konum.y;
    // küçük engelleri (kum torbası, sandık, duvar dibi) aşma
    const basamak = this.yerde && !this.egilmekIstiyor ? 0.68 : 0.22;
    const ustu = this.dunya.makineCoz?.(this.konum, YARICAP, this.gozYuksekligi + 0.12) ?? -Infinity; this.dunya.citCoz?.(this.konum); this.dunya.carpismaCoz(this.konum, YARICAP, this.gozYuksekligi, basamak);
    if (this.konum.y < oncekiY - 0.001 && this.hiz.y > 0) this.hiz.y = 0;   // tavana çarptı
    if (this.konum.y > oncekiY + 0.02) {
      // ani sıçramayı görsel olarak yumuşat
      this.basamakOfset = (this.basamakOfset ?? 0) - (this.konum.y - oncekiY);
      this.hiz.y = Math.max(this.hiz.y, 0);
      this.yerde = true;
    }
    this.dunya.oyuncuSiniriUygula(this.konum);
    // çarpışma sonrası zemine otur
    const zemin2 = this.dunya.zemin(this.konum.x, this.konum.y, this.konum.z);
    if (ustu > zemin2 && this.hiz.y <= 0.5 && this.konum.y < ustu + 0.08) { this.konum.y = ustu; this.hiz.y = 0; this.yerde = true; } else if (this.konum.y < zemin2) { this.konum.y = zemin2; this.hiz.y = 0; this.yerde = true; }

    /* --- basamak yumuşatma --- */
    this.basamakOfset = yaklas(this.basamakOfset ?? 0, 0, 11, dt);
    if (Math.abs(this.basamakOfset) < 0.002) this.basamakOfset = 0;

    /* --- göz yüksekliği (eğilme + yatma) --- */
    this.egilmeOrani = yaklas(this.egilmeOrani, this.egilmekIstiyor ? 1 : 0, 11, dt);
    this.yatmaOrani = yaklas(this.yatmaOrani ?? 0, this.yatiyor ? 1 : 0, 6.5, dt);
    if (this.yatmaOrani < 0.003) this.yatmaOrani = 0;
    const ayaktaYukseklik = karistir(GOZ_YUKSEKLIK, EGILMIS_YUKSEKLIK, this.egilmeOrani);
    this.gozYuksekligi = karistir(ayaktaYukseklik, YATIK_YUKSEKLIK, this.yatmaOrani);

    /* --- adım sesleri --- */
    if (this.yerde && this.yatayHiz > 0.6) {
      const adimAraligi = this.kosuyor ? 0.33 : (this.egilmekIstiyor ? 0.72 : 0.47);
      this._adimBirikim += dt * (this.yatayHiz / 4.35);
      if (this._adimBirikim >= adimAraligi) {
        this._adimBirikim = 0;
        ses.adim(this.kosuyor, this.kameraKonumu);
      }
    } else {
      this._adimBirikim = Math.min(this._adimBirikim, 0.3);
    }
  }

  /* ------------------------------------------------------------
     Kamera
     ------------------------------------------------------------ */
  /* ------------------------------------------------------------
     Oturma, uzanma. s: {esya, konum, yaw, goz, yat}
     ------------------------------------------------------------ */
  otur(s) {
    if (this.oturma || this.olu) return; this.oturma = { ...s, once: this.konum.clone(), bas: this.konum.clone(), goz0: this.gozYuksekligi, yaw0: this.bakis.yaw, t: 0 };
    this.hiz.set(0, 0, 0); this.kosuyor = false; this.yatiyor = false; this.egilmekIstiyor = false; this.egilmeOrani = this.yatmaOrani = this.yanEgim = 0; this.sakinlikVer(0.4);
  }
  kalk() { const s = this.oturma; if (!s) return; this.oturma = null; this.konum.copy(s.once); this.gozYuksekligi = GOZ_YUKSEKLIK; }
  _oturmaGuncelle(dt) {
    const s = this.oturma, g = this.girdi, v = g.hareketVektoru(); s.t += dt; const a = kistir(s.t / 0.55, 0, 1), e = a * a * (3 - 2 * a); this.konum.lerpVectors(s.bas, s.konum, e); this.konum.y = s.once.y; this.gozYuksekligi = karistir(s.goz0, s.goz, e); this.hiz.set(0, 0, 0); this.yerde = true;
    if (a < 1) { const f = Math.atan2(Math.sin(s.yaw - s.yaw0), Math.cos(s.yaw - s.yaw0)); this.bakis.yaw = s.yaw0 + f * e; } else { this.bakisGuncelle(dt); if (s.bagdas ? g.eylemBasildi('zipla') : v.x || v.z || g.eylemBasildi('zipla')) return s.bagdas ? this.hareket?.kalk() : this.kalk(); }
    /* çatışma varken dinlenilmez */
    if (a >= 1 && !(s.c?.dalgalar?.aktifSayi > 0)) { this.can = Math.min(this.enFazlaCan, this.can + dt * (s.yat ? 5 : 2)); this.dayaniklilik !== undefined && (this.dayaniklilik = Math.min(this.enFazlaDayaniklilik ?? 100, this.dayaniklilik + dt * 12)); }
  }

  kameraGuncelle(dt, zaman) {
    const kam = this.motor.kamera;

    /* geri tepme kameraya eklenir */
    const silah = this.aktifSilah;
    const gtDikey = (silah?.geriTepmeDikey ?? 0) * 0.0115;
    const gtYatay = (silah?.geriTepmeYatay ?? 0) * 0.0115;

    /* sarsıntı */
    this.sarsinti = yaklas(this.sarsinti, 0, 5.2, dt);
    this.sarsintiFaz += dt * 34;
    const sarsintiSiddeti = this.sarsinti * (ayarlar.al('ekranSarsintisi') ?? 1);
    const sx = Math.sin(this.sarsintiFaz * 1.7) * sarsintiSiddeti * 0.03;
    const sy = Math.cos(this.sarsintiFaz * 2.3) * sarsintiSiddeti * 0.03;
    const sz = Math.sin(this.sarsintiFaz * 0.9) * sarsintiSiddeti * 0.02;

    /* yürüme salınımı */
    const hareketSiddeti = kistir(this.yatayHiz / 4.35, 0, 1.6);
    this._bobFaz = (this._bobFaz ?? 0) + dt * (this.kosuyor ? 12.5 : 8.6) * hareketSiddeti;
    const nisanAzalt = 1 - (silah?.nisanOrani ?? 0) * 0.82;
    const bobY = Math.abs(Math.sin(this._bobFaz)) * 0.028 * hareketSiddeti * nisanAzalt;
    const bobX = Math.sin(this._bobFaz * 0.5) * 0.022 * hareketSiddeti * nisanAzalt;
    const bobRoll = Math.sin(this._bobFaz * 0.5) * 0.012 * hareketSiddeti * nisanAzalt;

    const k = this.kameraKonumu;
    // yana yaslanma: kamera gövdenin yanına kayar
    const ye = this.yanEgim ?? 0;
    const c = Math.cos(this.bakis.yaw), sn = Math.sin(this.bakis.yaw);
    const yanX = c * ye * 0.56, yanZ = -sn * ye * 0.56;
    kam.position.set(
      k.x + sx + bobX * 0.4 + yanX,
      k.y + sy + bobY + (this.basamakOfset ?? 0) - Math.abs(ye) * 0.1,
      k.z + sz + yanZ
    );
    kam.rotation.set(
      this.bakis.pitch + gtDikey + sy * 0.4,
      this.bakis.yaw + gtYatay + sx * 0.4,
      bobRoll + sz * 0.5 + this._egimYatirma(dt) - (this.yanEgim ?? 0) * 0.3 + (this.cokmeRoll ?? 0) + (this.sarhosRoll ?? 0)
    );

    this.fovKare(silah, dt);
  }

  /** Görüş açısı: nişan alırken daralır. Helikopterin arkasında otururken de çağrılır. */
  fovKare(silah, dt) {
    const kam = this.motor.kamera;
    const temelFov = ayarlar.al('gorusAlani');
    const nisanFov = silah?.etkinNisanFov ?? silah?.tanim.nisanFov ?? temelFov;
    const kosuFov = this.kosuyor ? 3.5 : 0;
    let hedefFov = karistir(temelFov + kosuFov, Math.min(nisanFov, temelFov), silah?.nisanOrani ?? 0);
    if (this.sohbetBakisi) hedefFov = Math.min(hedefFov, 46);
    if (Math.abs(kam.fov - hedefFov) > 0.01) {
      kam.fov = yaklas(kam.fov, hedefFov, 13, dt);
      kam.updateProjectionMatrix();
    }

    /* Silah kamerası ayrı bir görüş açısı kullanır.
       YAKIN DÜZLEM SABİT: eskiden nişan alırken 0.15'e çekiliyordu,
       bu da kundağı/dipçiği kesip silahı "parçalanmış, kayıyor"
       gösteriyordu. Dipçik zaten kameranın arkasında kaldığı için
       kesmeye gerek yok. */
    const silahKam = this.motor.silahKamerasi;
    const nisan = silah?.nisanOrani ?? 0;
    // Nişanda iki ayrı kamera aynı FOV'u kullanmalı; aksi halde dürbün
    // dünya görüntüsüne göre farklı ölçekte kalıp nişangâhtan kayar.
    /* Silah kamerası dünya FOV'una kilitliydi; 10x dürbünde
       model de 10 kat büyüyüp ekranı kaplıyordu. 26 derecenin
       altına inmez — o noktadan sonra zaten dürbün ekranı
       devreye girip model gizleniyor. */
    const silahHedefFov = Math.max(26, karistir(60, this.motor.kamera.fov, nisan));
    if (silahKam.near !== 0.012) { silahKam.near = 0.012; silahKam.updateProjectionMatrix(); }
    if (Math.abs(silahKam.fov - silahHedefFov) > 0.01) {
      silahKam.fov = yaklas(silahKam.fov, silahHedefFov, 13, dt);
      silahKam.updateProjectionMatrix();
    }

    /* yön vektörleri */
    kam.getWorldDirection(this.ileriVektor);
    this.sagVektor.crossVectors(this.ileriVektor, this.ustVektor).normalize();

    /* ses dinleyicisi */
    ses.dinleyiciGuncelle(kam.position, this.ileriVektor, this.ustVektor, this.dunya);
  }

  _egimYatirma(dt) {
    // yana hareket ederken hafif kamera yatması
    const g = this.girdi.hareketVektoru();
    const hedef = -g.x * 0.016 * (1 - (this.aktifSilah?.nisanOrani ?? 0) * 0.7);
    this._yatma = yaklas(this._yatma ?? 0, hedef, 7, dt);
    return this._yatma;
  }

  /** Yatarken kalkmayı dener: tepede yer varsa kalkar. */
  _kalkmayaBasla() {
    const dene = this.konum.clone();
    const once = dene.clone();
    this.dunya.carpismaCoz(dene, 0.42, GOZ_YUKSEKLIK, 0);
    if (dene.distanceToSquared(once) > 0.05) {
      this.uyari = 'ÜSTÜNDE YER YOK';
      return false;
    }
    this.yatiyor = false;
    ses.arayuz('tik');
    return true;
  }

  sarsintiEkle(miktar) {
    this.sarsinti = Math.min(2.4, this.sarsinti + miktar);
  }

  /* ------------------------------------------------------------
     Can / hasar
     ------------------------------------------------------------ */
  hasarAl(miktar, kaynak = null, tur = 'mermi') {
    if (this.olu || this.dokunulmaz || miktar <= 0) return;
    /* araçlar kapalıdır: mermiyi sac yer, içeridekine geçmez; yakın patlama biraz sarsar */
    const ar = this.arac?.binili; if (ar) { ar.hasarAl(miktar, tur); if (tur === 'mermi' || tur === 'patlama' || tur === 'yanma') miktar *= tur === 'mermi' || ar.T.tur === 'tank' || ar.T.tur === 'hava' ? 0 : 0.1; if (miktar < 0.5) return; }
    this.sonHasarZamani = performance.now() / 1000; this.sonVuran = { tur, kaynak: kaynak?.clone?.() ?? null };

    let kalan = miktar;
    if (this.zirh > 0) {
      const zirhEmilim = Math.min(this.zirh, kalan * 0.68);
      this.zirh -= zirhEmilim;
      kalan -= zirhEmilim;
    }
    this.can = Math.max(0, this.can - kalan);
    oyun.oturum.hasarAlinan += miktar;

    this.sarsintiEkle(kistir(miktar / 26, 0.08, 0.9));
    this._hasarYonu = kaynak
      ? new THREE.Vector3().subVectors(kaynak, this.konum).normalize()
      : null;
    this.olayHasar?.({ miktar, kaynak, tur, yon: this._hasarYonu });

    if (this.can <= 0 && !this.olu) {
      this.olu = true;
      this.cokmeyeBasla(this._hasarYonu ? (this._hasarYonu.x > 0 ? -1 : 1) : null, tur === 'patlama' || tur === 'nukleer' || tur === 'carpma' ? 'patlama' : tur === 'radyasyon' || tur === 'yanma' ? 'zehir' : 'mermi');
      this.olayOldu?.();
    }
  }

  /**
   * Çay/kahve sakinleştirir: nefes salınımı ve el titremesi bir
   * süre azalır. 0..1 arası değer, zamanla söner.
   */
  sakinlikVer(miktar = 0.2) {
    this.sakinlik = Math.min(1, (this.sakinlik ?? 0) + miktar);
    this.sakinlikSure = Math.max(this.sakinlikSure ?? 0, 45);
  }

  canVer(miktar) {
    this.can = Math.min(this.enFazlaCan, this.can + miktar);
  }
  zirhVer(miktar) {
    this.enFazlaZirh = Math.max(this.enFazlaZirh, miktar);
    this.zirh = Math.min(this.enFazlaZirh, this.zirh + miktar);
  }

  canYenilenmeGuncelle(dt) {
    if (!ayarlar.al('canYenilenme') || this.olu) return;
    const simdi = performance.now() / 1000;
    const bekleme = 5.4 / (ayarlar.zorluk.canYenilenmeHiz || 1);
    if (simdi - this.sonHasarZamani < bekleme) return;
    if (this.can >= this.enFazlaCan) return;
    this.can = Math.min(this.enFazlaCan, this.can + 11 * ayarlar.zorluk.canYenilenmeHiz * dt);
  }

  /* ------------------------------------------------------------
     Silah bağlamı
     ------------------------------------------------------------ */
  silahBaglami(zaman, ekstra = {}) {
    const kam = this.motor.kamera;
    const kamKonum = kam.position;
    const namluDunya = new THREE.Vector3()
      .copy(kamKonum)
      .addScaledVector(this.ileriVektor, 0.78)
      .addScaledVector(this.sagVektor, 0.1)
      .addScaledVector(this.ustVektor, -0.09);
    const kovanDunya = new THREE.Vector3()
      .copy(kamKonum)
      .addScaledVector(this.ileriVektor, 0.42)
      .addScaledVector(this.sagVektor, 0.19)
      .addScaledVector(this.ustVektor, -0.07);

    return {
      zaman,
      konum: kamKonum.clone(),
      bakisYonu: this.ileriVektor.clone(),
      sagYon: this.sagVektor.clone(),
      ustYon: this.ustVektor.clone(),
      namluDunyaKonumu: namluDunya,
      kovanDunyaKonumu: kovanDunya,
      hareketHizi: this.yatayHiz,
      kosuyor: this.kosuyor,
      yatiyor: this.yatiyor,
      yatmaOrani: this.yatmaOrani ?? 0,
      yanEgim: this.yanEgim ?? 0,
      egilmeOrani: this.egilmeOrani ?? 0,
      havada: !this.yerde,
      dikeyHiz: this.hiz.y,
      nefesTutuyor: this.nefesTutuyor,
      sakinlik: this.sakinlik ?? 0,
      fareDx: this.girdi.fare.dx,
      fareDy: this.girdi.fare.dy,
      ...ekstra
    };
  }

  /* ------------------------------------------------------------
     Uyku duruşu — 1. şahıstan yatma / tavana bakma / kalkma
     ------------------------------------------------------------ */
  /**
   * Yatağa girer: kenarına oturur, yana devrilir, başını yastığa koyar.
   * @param {object} y Esya.yataklar kaydı   @param {boolean} hemen doğrudan yatıyor
   */
  yatagaYat(y, hemen = false) {
    const D = this.dunya, bas = y.bas, ayak = y.ayak, dx = ayak.x - bas.x, dz = ayak.z - bas.z, L = Math.hypot(dx, dz), ax = dx / L, az = dz / L, ayakYaw = Math.atan2(-ax, -az);
    /* boş yan: duvara dayalı tarafa inilmez */ let yan = y.yan[0], en = -1e9; for (const q of y.yan) { const p = new THREE.Vector3(q.x, D.zemin(q.x, bas.y, q.z), q.z), k = p.clone(); D.carpismaCoz(k, 0.3, 1.7, 0.3); const n = -Math.hypot(k.x - q.x, k.z - q.z) * 6 - Math.abs(p.y - (bas.y - y.ust)) * 4 - (hemen ? 0 : p.distanceTo(this.konum) * 0.4); if (n > en) { en = n; yan = p.clone(); yan.cikis = k; } }
    const yer = yan.y, sx = yan.x - y.orta.x, sz = yan.z - y.orta.z, m = Math.hypot(sx, sz) || 1, yx = sx / m, yz = sz / m, disYaw = Math.atan2(-yx, -yz), fark = (h, k) => { let f = (h - k) % (Math.PI * 2); if (f > Math.PI) f -= Math.PI * 2; if (f < -Math.PI) f += Math.PI * 2; return k + f; };
    const kam = this.motor?.kamera?.position ?? this.kameraKonumu, y0 = this.bakis.yaw, y1 = fark(disYaw, y0), y2 = fark(ayakYaw, y1), don = Math.sign(y2 - y1) || 1, or = y.orta;
    const N = [[0, kam.x, kam.y, kam.z, y0, this.bakis.pitch, 0], [0.8, yan.x, yer + 1.55, yan.z, y1, -0.35, 0], [1.4, or.x + yx * 0.30, bas.y + 0.66, or.z + yz * 0.30, y1, -0.22, 0], [2.05, (or.x + bas.x) / 2 + yx * 0.14, bas.y + 0.44, (or.z + bas.z) / 2 + yz * 0.14, y1 + (y2 - y1) * 0.55, 0.35, -don * 0.55], [2.7, bas.x, bas.y + 0.17, bas.z, y2, 1.12, 0]];
    this.yanEgim = 0; this.cokmeRoll = 0; this.hiz.set(0, 0, 0); this.kosuyor = this.yatiyor = this.egilmekIstiyor = false; this.egilmeOrani = this.yatmaOrani = 0; this.uyku = { yol: N, t: hemen ? 9 : 0, asama: hemen ? 'uyudu' : 'yatiyor', yer, cikis: yan.cikis }; this._uykuGuncelle(0);
  }
  /** Yatak yoksa olduğu yere uzanır. */
  uykuyaYat(konum, yonYaw) {
    if (konum) this.konum.copy(konum); const p = this.konum, g = yonYaw ?? this.bakis.yaw, yer = this.dunya.zemin(p.x, p.y + 0.3, p.z), y0 = this.bakis.yaw; this.yanEgim = this.cokmeRoll = 0; this.hiz.set(0, 0, 0); this.kosuyor = this.yatiyor = this.egilmekIstiyor = false;
    this.uyku = { t: 0, asama: 'yatiyor', yer, cikis: p.clone(), yol: [[0, p.x, p.y + this.gozYuksekligi, p.z, y0, this.bakis.pitch, 0], [0.7, p.x, yer + 0.9, p.z, y0, -0.3, 0], [1.6, p.x, yer + 0.3, p.z, g, 1.1, 0]] };
  }
  uykudanKalk() {
    const u = this.uyku; if (!u || u.asama === 'kalkiyor') return; const N = u.yol, son = N[N.length - 1], c = u.cikis; u.asama = 'kalkiyor'; u.t = 0;
    const T = N.length > 3 ? [[0, ...son.slice(1)], [0.75, ...N[3].slice(1, 6), N[3][6] * 0.6], [1.35, ...N[2].slice(1)], [1.7, N[2][1], N[2][2] - 0.05, N[2][3], N[2][4], -0.5, 0], [2.45, c.x, u.yer + GOZ_YUKSEKLIK, c.z, N[2][4], 0, 0]] : [[0, ...son.slice(1)], [0.6, son[1], u.yer + 0.8, son[3], son[4], -0.2, 0.1], [1.15, c.x, u.yer + GOZ_YUKSEKLIK, c.z, son[4], 0, 0]]; u.yol = T;
  }

  get uykuda() { return !!this.uyku; }

  _anahtarda(N, t, Q) { let i = 1; while (i < N.length - 1 && t > N[i][0]) i++; const a = N[i - 1], b = N[i], u = kistir((t - a[0]) / (b[0] - a[0]), 0, 1), e = b.duz ? u * u : u * u * (3 - 2 * u); for (let k = 1; k < a.length; k++) Q[k] = a[k] + (b[k] - a[k]) * e; return Q; }

  _uykuGuncelle(dt) {
    const u = this.uyku; u.t += dt; const Q = this._anahtarda(u.yol, u.t, this._uQ ??= []), soluk = u.asama === 'uyudu' ? Math.sin(performance.now() / 1000 * 1.3) * 0.006 : 0; this.konum.set(Q[1], u.yer, Q[3]); this.gozYuksekligi = Q[2] - u.yer + soluk; this.bakis.yaw = Q[4]; this.bakis.pitch = Q[5]; this.cokmeRoll = Q[6];
    if (u.t >= u.yol[u.yol.length - 1][0]) { if (u.asama === 'yatiyor') u.asama = 'uyudu'; else if (u.asama === 'kalkiyor') { this.uyku = null; this.cokmeRoll = 0; this.gozYuksekligi = GOZ_YUKSEKLIK; this.konum.y = this.dunya.zemin(this.konum.x, u.yer + 0.3, this.konum.z); } }
  }

  /* ------------------------------------------------------------
     Yere yığılma. Her satır: [an, göz yüksekliği, eğim, yatma, dönme, geri]
     ------------------------------------------------------------ */
  cokmeyeBasla(yon = null, tur = 'mermi') {
    if (this.cokme) return; const s = yon ?? (Math.random() < 0.5 ? -1 : 1), g = this.gozYuksekligi, p = this.bakis.pitch, k = g / GOZ_YUKSEKLIK; const D = (...L) => { L.duz = true; return L; };
    const YOL = {
      mermi: [[0, g, p, 0, 0, 0], [0.14, g * 0.97, p + 0.13, 0.10 * s, 0.10 * s, 0.10], [0.42, g * 0.93, p * 0.5 - 0.22, -0.05 * s, 0.04 * s, 0.16], D(0.86, 0.88 * k, -0.62, 0.06 * s, 0, 0.10), [1.02, 0.82 * k, -0.74, 0.02 * s, 0, 0.08], [1.72, 0.86 * k, -0.50, -0.07 * s, -0.06 * s, 0.02], D(2.24, 0.22, -0.16, 1.20 * s, -0.22 * s, -0.42), [2.36, 0.27, -0.12, 1.12 * s, -0.24 * s, -0.44], [2.62, 0.155, -0.02, 1.36 * s, -0.28 * s, -0.46]],
      patlama: [[0, g, p, 0, 0, 0], [0.16, g + 0.18, 0.42, 0.32 * s, 0.2 * s, 0.7], [0.46, g * 0.98, 0.86, 0.72 * s, 0.7 * s, 1.9], D(0.80, 0.22, 1.18, 0.42 * s, 1.0 * s, 2.7), [0.94, 0.34, 1.02, 0.30 * s, 1.05 * s, 2.9], [1.18, 0.16, 1.14, 0.36 * s, 1.08 * s, 3.0], [2.6, 0.155, 0.92, 0.50 * s, 1.16 * s, 3.0]],
      bayilma: [[0, g, p, 0, 0, 0], [0.55, g * 0.93, -0.42, 0.12 * s, 0.05, 0], [1.05, g * 0.90, -0.16, -0.16 * s, -0.05, 0.05], D(1.52, 0.90, -0.55, 0.08 * s, 0, 0.05), [1.66, 0.84, -0.66, 0.04 * s, 0, 0.05], [2.3, 0.88, 0.05, -0.10 * s, 0, 0.12], D(2.86, 0.20, 0.86, 0.40 * s, 0.14 * s, 0.6), [2.98, 0.26, 0.78, 0.34 * s, 0.15 * s, 0.62], [3.3, 0.16, 0.92, 0.42 * s, 0.16 * s, 0.63]],
      zehir: [[0, g, p, 0, 0, 0], [0.7, g * 0.86, -0.55, 0.14 * s, 0, 0], D(1.2, 0.86, -0.70, 0, 0, -0.1), [2.1, 0.62, -0.95, -0.10 * s, 0, -0.3], D(2.7, 0.18, -0.30, 1.05 * s, 0.1, -0.6), [2.95, 0.15, -0.12, 1.28 * s, 0.1, -0.62]]
    };
    const N = YOL[tur] ?? YOL.mermi; this.cokme = { t: 0, N, tur, yaw: this.bakis.yaw, geri: 0, vur: N.filter((q) => q.duz).map((q) => q[0]) }; this.hiz.set(0, 0, 0); this.kosuyor = false; this.donuk = null;
  }

  _cokmeGuncelle(dt) {
    const c = this.cokme; c.t += dt; const N = c.N, Q = this._anahtarda(N, c.t, this._cQ ??= []), son = N[N.length - 1][0], r = Math.max(0, c.t - son), kal = r > 0 ? Math.exp(-r * 0.35) : 0; this.gozYuksekligi = Q[1] + (r > 0 ? Math.sin(r * 2.1) * 0.006 * kal : 0); this.bakis.pitch = Q[2] + (r > 0 ? Math.sin(r * 2.1 + 0.6) * 0.012 * kal : 0); this.cokmeRoll = Q[3]; this.bakis.yaw = c.yaw + Q[4];
    const d = Q[5] - c.geri; if (Math.abs(d) > 1e-4) { c.geri = Q[5]; this.konum.x += Math.sin(this.bakis.yaw) * d; this.konum.z += Math.cos(this.bakis.yaw) * d; this.dunya.carpismaCoz(this.konum, 0.34, 0.9, 0.3); }
    if (c.vur.length && c.t >= c.vur[0]) { c.vur.shift(); const yer = !c.vur.length; this.sarsintiEkle(yer ? 0.9 : 0.4); ses.yereYigil?.(yer ? 1 : 0.55); }
    const z = this.dunya.zemin(this.konum.x, this.konum.y + 0.2, this.konum.z); this.konum.y = this.konum.y - z > 0.6 ? Math.max(z, this.konum.y - (c.dv = (c.dv ?? 0) + 9.8 * dt) * dt) : z; c.bitti = c.t >= son;
  }
  /** Donakalır: bakışı ağır ağır verilen noktaya kayar. */
  _donukGuncelle(dt) { const d = this.donuk, h = d.hedef; d.t += dt; this.hiz.set(0, 0, 0); const k = this.kameraKonumu, dx = h.x - k.x, dy = h.y - k.y, dz = h.z - k.z, u = Math.hypot(dx, dz); let f = (Math.atan2(-dx, -dz) - this.bakis.yaw) % (Math.PI * 2); if (f > Math.PI) f -= Math.PI * 2; if (f < -Math.PI) f += Math.PI * 2; const e = 1 - Math.exp(-dt * 1.9); this.bakis.yaw += f * e; this.bakis.pitch += (kistir(Math.atan2(dy, Math.max(u, 0.6)), -0.95, 0.5) + Math.sin(d.t * 3.4) * 0.012 - this.bakis.pitch) * e; this.gozYuksekligi = yaklas(this.gozYuksekligi, GOZ_YUKSEKLIK * 0.93 + Math.sin(d.t * 3.1) * 0.012, 2, dt); this.cokmeRoll = Math.sin(d.t * 1.7) * 0.02; const z = this.dunya.zemin(this.konum.x, this.konum.y + 0.3, this.konum.z); this.konum.y = z; }

  guncelle(dt, zaman) {
    if (this.cokme) {
      this._cokmeGuncelle(dt);
      this.kameraGuncelle(dt, zaman);
      return;
    }
    if (this.donuk) { this._donukGuncelle(dt); this.kameraGuncelle(dt, zaman); return; }
    if (this.uyku) {
      this._uykuGuncelle(dt);
      this.kameraGuncelle(dt, zaman);
      return;
    }
    if (this.ozel) { if (!this.olu) { this.ozel.guncelle(this, dt); this.canYenilenmeGuncelle(dt); return; } this.ozel.bitir(); }
    if (this.arac && !this.olu) { this.arac.oyuncuGuncelle(this, dt); this.canYenilenmeGuncelle(dt); return; }
    if (this.oturma && !this.olu) { this._oturmaGuncelle(dt); this.canYenilenmeGuncelle(dt); this.kameraGuncelle(dt, zaman); return; }
    if (!this.olu) {
      this.bakisGuncelle(dt);
      this.hareketGuncelle(dt);
      this.canYenilenmeGuncelle(dt);
    } else {
      // ölüm: kamerayı yere indir
      this.gozYuksekligi = yaklas(this.gozYuksekligi, 0.42, 4, dt);
      this.hiz.x = yaklas(this.hiz.x, 0, 6, dt);
      this.hiz.z = yaklas(this.hiz.z, 0, 6, dt);
    }
    this.kameraGuncelle(dt, zaman);
  }
}

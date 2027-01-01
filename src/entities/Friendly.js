/* ============================================================
   BORGENEKON — dost askerler (birlik)

   Düşman modelini ve iskeletini yeniden kullanır; ayrı yapay
   zekâ ile devriye gezer, mevzilenir, düşmana ateş eder.

   Bu dosyadaki başlıca sistemler:

     · Kimlik     — her askerin kendine ait rütbesi, adı ve soyadı
                    vardır; aynı isim iki kez üretilmez.
     · Emirler    — sığınağa gönder, koruma, konumlandır (işaret
                    edilen noktaya ve bakılan yöne), selam dur,
                    kalıcı selam, selamı boz.
     · Şehadet    — asker vurulunca ya ağır yaralanır ya da şehit
                    düşer. Yaralıyı sıhhiye ekibi sedyeyle sahra
                    hastanesine taşır, orada tedavi görür ve
                    tekrar göreve döner.
     · Aday asker — kışladan çıkıp kapının önünde sıraya dizilen,
                    oyuncunun F ile birliğine katabileceği
                    askerler.
   ============================================================ */

import { durusPozu } from './Duruslar.js';
import { yolla, kurtar, yurumeZemini, siginaktanCikar } from './Yuruyus.js';
import { siginakYolu, siginakAlani } from '../world/YolAgi.js';
import { mangaBul, komutBirak } from './Ordu.js';
import * as THREE from 'three';
import { Dusme, dusmeSifirla } from './Dusme.js';
import { HILE } from '../core/HileDurumu.js';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { Dusman, seriArasi } from './Enemy.js';
import { selamPozu } from './Devinim.js';
import { RUTBELER, yeniSicil, kilik, kilikSeviyesi, rutbeDurumu, sicilPuani, sonrakiRutbe } from './Rutbeler.js';
import { AskerTaktik, HattinAkli, siperiBirak } from './Taktik.js';
import { kistir, rastgele, rastgeleTam, rastgeleSec, yaklas } from '../core/Utils.js';

const ETIKET_YON = new THREE.Vector3();
let dostIsaretiDokusu = null;
function dostIsaretiOlustur() {
  if (!dostIsaretiDokusu) {
    /* ince, aşağı bakan ok başı: dost olduğunu söyler, göze batmaz */
    const tuval = document.createElement('canvas');
    tuval.width = tuval.height = 64;
    const c = tuval.getContext('2d');
    c.lineJoin = 'miter';
    c.beginPath(); c.moveTo(12, 20); c.lineTo(32, 32); c.lineTo(52, 20); c.lineTo(32, 48); c.closePath();
    c.strokeStyle = 'rgba(6,12,10,.75)'; c.lineWidth = 7; c.stroke();
    c.fillStyle = '#9fd0b4'; c.fill();
    dostIsaretiDokusu = new THREE.CanvasTexture(tuval);
    dostIsaretiDokusu.colorSpace = THREE.SRGBColorSpace;
  }
  return dostIsaretiDokusu;
}

/* Etiket renkleri askerin durumuna göre değişir. */
const ETIKET_RENKLERI = {
  gorevde:   { kenar: '#90d17b', yazi: '#e0edcf', alt: null },
  aday:      { kenar: '#d9b05a', yazi: '#f3e6c6', alt: 'ORDUYA KATILMAYI BEKLİYOR' },
  yarali:    { kenar: '#d8762f', yazi: '#f6dcc0', alt: 'YARALI' },
  tasiniyor: { kenar: '#d8762f', yazi: '#f6dcc0', alt: 'SEDYEDE' },
  tedavide:  { kenar: '#6ec8ff', yazi: '#d5ecfb', alt: 'TEDAVİDE' },
  sehit:     { kenar: '#8d2f2f', yazi: '#efc9c9', alt: 'KAYIP' },
  selamda:   { kenar: '#e2b857', yazi: '#f6e9c6', alt: 'SELAM DURUYOR' }
};

function askerIsimEtiketiOlustur(ad, durum = 'gorevde', manga = null) {
  let renk = ETIKET_RENKLERI[durum] ?? ETIKET_RENKLERI.gorevde; if (manga && !renk.alt) renk = { ...renk, alt: manga.ad.toLocaleUpperCase('tr-TR'), kenar: manga.renk };
  const tuval = document.createElement('canvas');
  tuval.width = 384;
  tuval.height = renk.alt ? 92 : 64;
  const c = tuval.getContext('2d');
  /* kutu ve çerçeve yok: yazının kendi gölgesi yeter */
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 6; c.shadowOffsetY = 1;
  const yaz = (m, y, p, r) => { c.font = `600 ${p}px "Bahnschrift", "Arial Narrow", Arial`; c.fillStyle = r; c.fillText(m, 192, y, 372); c.fillText(m, 192, y, 372); };
  yaz(ad, renk.alt ? 30 : 32, 27, renk.yazi);
  if (renk.alt) yaz(renk.alt, 66, 18, renk.kenar);
  const doku = new THREE.CanvasTexture(tuval);
  doku.colorSpace = THREE.SRGBColorSpace;
  return doku;
}

/* ============================================================
   Kimlik üretimi — rütbe + ad + soyad
   Her asker benzersizdir; aynı isim iki kez verilmez.
   ============================================================ */
const ADLAR = [
  'MURAT', 'SELİM', 'BARAN', 'KEMAL', 'YUSUF', 'EMRE', 'HAKAN', 'TOLGA',
  'MERT', 'DENİZ', 'ONUR', 'SERKAN', 'BURAK', 'OKTAY', 'CENK', 'VOLKAN',
  'ERCAN', 'TUNCAY', 'SİNAN', 'FATİH', 'UFUK', 'ALPER', 'KAAN', 'TAYFUN',
  'ORHAN', 'BERKAY', 'SADIK', 'NECATİ', 'RECEP', 'İLHAN', 'MUSTAFA', 'ALİ',
  'HASAN', 'HÜSEYİN', 'İBRAHİM', 'OSMAN', 'YAVUZ', 'ERTUĞRUL', 'BİLAL',
  'SAVAŞ', 'ATİLLA', 'CEMİL', 'HALİL', 'RAMAZAN', 'ŞAHİN', 'TARIK',
  'UMUT', 'YAŞAR', 'ZEKİ', 'ADEM', 'BORA', 'ÇAĞRI', 'DOĞAN', 'EROL',
  'FERHAT', 'GÖKHAN', 'HAYATİ', 'İSMAİL', 'KADİR', 'LEVENT', 'METİN',
  'NURİ', 'OĞUZ', 'POLAT', 'RIZA', 'SEFER', 'TEOMAN', 'ÜMİT', 'VEYSEL',
  'YILMAZ', 'ZAFER', 'ARDA', 'BATUHAN', 'CEM', 'DURSUN', 'ENGİN'
];
const SOYADLAR = [
  'YILDIZ', 'DEMİR', 'KAYA', 'ÇELİK', 'ŞAHİN', 'YILMAZ', 'KURT', 'ASLAN',
  'DOĞAN', 'ÖZTÜRK', 'ARSLAN', 'KOÇ', 'ÇETİN', 'ERDOĞAN', 'KILIÇ', 'TAŞ',
  'AYDIN', 'POLAT', 'ÖZKAN', 'GÜNEŞ', 'KARA', 'AKSOY', 'BULUT', 'TEKİN',
  'BOZKURT', 'YAVUZ', 'SOYLU', 'ERGİN', 'AYDOĞAN', 'BAYRAK', 'DURMAZ',
  'KORKMAZ', 'ŞİMŞEK', 'TOPÇU', 'ULUSOY', 'VAROL', 'YAĞMUR', 'ZENGİN',
  'ALTIN', 'BAŞAR', 'CANBAZ', 'DALKIRAN', 'EKİNCİ', 'FIRAT', 'GÜRSOY',
  'HAZAR', 'IŞIK', 'KALE', 'MERCAN', 'NAZLI', 'ORHUN', 'PAMUK', 'SARP'
];

/* Rütbeler entities/Rutbeler.js dosyasındadır; eski ad, kullananlar için durur. */
export const ASKER_RUTBELERI = RUTBELER;
export { RUTBELER };

function rutbeSec(enAzSira = 1) {
  const uygun = ASKER_RUTBELERI.filter((r) => r.sira >= enAzSira);
  let toplam = 0;
  for (const r of uygun) toplam += r.agirlik;
  let x = Math.random() * toplam;
  for (const r of uygun) { x -= r.agirlik; if (x <= 0) return r; }
  return uygun[0];
}

/* Üretilmiş bütün isimler — tekrar olmasın diye tutulur. */
const KULLANILAN_ISIMLER = new Set();

/**
 * Yeni bir asker kimliği üretir.
 * @param {object} secenek
 * @param {string} secenek.rutbeAnahtari belirli bir rütbe isteniyorsa
 */
export function askerKimligiUret({ rutbeAnahtari = null } = {}) {
  const rutbe = rutbeAnahtari
    ? (ASKER_RUTBELERI.find((r) => r.anahtar === rutbeAnahtari) ?? ASKER_RUTBELERI[0])
    : rutbeSec();

  let ad, soyad, tam;
  let deneme = 0;
  do {
    ad = rastgeleSec(ADLAR);
    soyad = rastgeleSec(SOYADLAR);
    tam = ad + ' ' + soyad;
    deneme++;
  } while ((KULLANILAN_ISIMLER.has(tam) || ad === soyad) && deneme < 300);

  /* Bütün birleşimler tükenirse (çok uzun oyunlarda) sonuna
     künye numarası eklenir; yine de iki asker aynı adı taşımaz. */
  if (KULLANILAN_ISIMLER.has(tam)) {
    let n = 2;
    while (KULLANILAN_ISIMLER.has(tam + ' ' + n)) n++;
    tam = tam + ' ' + n;
  }
  KULLANILAN_ISIMLER.add(tam);

  return {
    rutbe, ad, soyad,
    tamAd: rutbe.kisa + ' ' + tam,
    sicil: String(rastgeleTam(100000, 999999))
  };
}

/** Kayıttan dönen bir ismi "kullanılmış" olarak işaretler. */
export function askerAdiniAyirt(tamAd) {
  if (!tamAd) return;
  const parcalar = tamAd.split(' ');
  KULLANILAN_ISIMLER.add(parcalar.slice(parcalar[0].endsWith('.') ? 1 : 1).join(' '));
  KULLANILAN_ISIMLER.add(tamAd);
}

/* Dost asker türleri — düşman şablonunu kullanır ama
   üniforma renkleri ve donanımı bizim birliğin. */
export const ASKER_TURLERI = {
  er: {
    ad: 'ER',
    can: 135, hiz: 3.6, odul: 0,
    atisAraligi: [0.65, 1.2], hasar: 14, menzil: 74, isabet: 1.06,
    renkler: { ust: '#5c6349', alt: '#4a5040', yelek: '#39402f', bas: '#9a7a5a' },
    baslik: 'kask', yelek: true, olcek: 1.0,
    silah: 'tufek', dost: true
  },
  onbasi: {
    ad: 'ONBAŞI',
    can: 165, hiz: 3.4, odul: 0,
    atisAraligi: [0.58, 1.05], hasar: 16, menzil: 82, isabet: 1.22,
    renkler: { ust: '#565e44', alt: '#454b3b', yelek: '#333a2b', bas: '#96765a' },
    baslik: 'kask', yelek: true, olcek: 1.05,
    silah: 'tufek', dost: true
  },
  makineli: {
    ad: 'MAKİNELİ NİŞANCI',
    can: 195, hiz: 2.7, odul: 0,
    atisAraligi: [0.38, 0.72], hasar: 13, menzil: 88, isabet: 0.97,
    renkler: { ust: '#4f5741', alt: '#3f4537', yelek: '#2d3427', bas: '#8e7152' },
    baslik: 'kask', yelek: true, olcek: 1.12,
    silah: 'makineli', dost: true
  },
  nisanci: {
    ad: 'KESKİN NİŞANCI',
    can: 120, hiz: 3.0, odul: 0,
    atisAraligi: [2.0, 3.2], hasar: 46, menzil: 170, isabet: 1.5,
    renkler: { ust: '#59604a', alt: '#474d3d', yelek: '#353b2d', bas: '#93755a' },
    baslik: 'bere', yelek: false, olcek: 1.0,
    silah: 'nisanci', dost: true
  },
  /* Sıhhiyeci: silahsız, yaralıyı sedyeyle taşır. */
  sihhiyeci: {
    ad: 'SIHHİYE ERİ',
    can: 140, hiz: 3.9, odul: 0,
    atisAraligi: [1.4, 2.4], hasar: 8, menzil: 40, isabet: 0.8,
    renkler: { ust: '#6a7055', alt: '#4f5544', yelek: '#d9d4c6', bas: '#9a7a5a' },
    baslik: 'bere', yelek: true, olcek: 1.0,
    silah: 'yok', dost: true
  }
};

export const GOREV = {
  NOBET: 'nobet',
  DEVRIYE: 'devriye',
  MEVZI: 'mevzi',
  CATISMA: 'catisma',
  DINLENME: 'dinlenme',
  YANINA: 'yanina',
  /* --- oyuncunun verdiği emirler --- */
  BEKLE: 'bekle',        // telsizle çağrıldı, oyuncunun yanında kalır
  SIGINAK: 'siginak',    // sığınağa çekilir ve orada bekler
  KORUMA: 'koruma',      // oyuncuyu takip eder, korur
  KONUMLAN: 'konumlan',  // verilen noktayı tutar
  SELAM: 'selam',        // hazır ol / selam dur
  ORDU: 'ordu',          // manga hâlinde harekât (bkz. Ordu.js)
  /* --- kışla / hastane --- */
  ADAY: 'aday',          // kışla önünde sırada bekliyor
  KISLADAN_CIK: 'kisladanCik',
  HATTA_KOS: 'hattaKos', // orduya katıldı, sınıra koşuyor
  SIHHIYE: 'sihhiye',    // sedye ekibi görevi
  TEDAVI: 'tedavi'       // hastanede yatıyor
};

/* Emirle verilen görevler kendiliğinden bırakılmaz. */
const EMIR_GOREVLERI = new Set([
  GOREV.BEKLE, GOREV.SIGINAK, GOREV.KORUMA, GOREV.KONUMLAN, GOREV.SELAM, GOREV.ORDU
]);

/* Askerin "sahada savaşan" sayıldığı görevler. */
const SAHA_GOREVLERI = new Set([
  GOREV.NOBET, GOREV.DEVRIYE, GOREV.MEVZI, GOREV.CATISMA, GOREV.DINLENME,
  GOREV.YANINA, GOREV.BEKLE, GOREV.SIGINAK, GOREV.KORUMA, GOREV.KONUMLAN,
  GOREV.SELAM, GOREV.HATTA_KOS, GOREV.ORDU
]);

/* ------------------------------------------------------------ */
export class Asker extends Dusman {
  constructor(turAnahtari, dunya, {
    nobetNoktasi = null, devriyeYolu = null, kimlik = null, aday = false
  } = {}) {
    super(turAnahtari, dunya, {
      zorlukCarpan: 1, dalga: 1, taraf: 'dost',
      turTanimi: ASKER_TURLERI[turAnahtari] ?? ASKER_TURLERI.er
    });
    this.enFazlaCan = this.tur.can;
    this.can = this.enFazlaCan;
    this.nobetNoktasi = nobetNoktasi ? nobetNoktasi.clone() : null;
    this.devriyeYolu = devriyeYolu;
    this.yolIndis = 0;
    this.gorev = aday ? GOREV.ADAY : (this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET);
    this.gorevSure = 0;
    this.hedefDusman = null;
    this.atesSayaci = rastgele(0.4, 1.4);
    this.konusmaSayaci = rastgele(8, 30);
    this.taktik = new AskerTaktik(this);
    this.kesim = null;          // komuta masasından elle atanan kesim
    this.savunma = null;        // o an tutulan savunma yeri
    this.yorgunluk = 0; this.yetenek = 1;

    /* --- kimlik --- */
    this.kimlik = kimlik ?? askerKimligiUret();
    this.ad = this.kimlik.tamAd; this.sicil = yeniSicil(this.kimlik.rutbe); this._kilikGiy(kilikSeviyesi(this.kimlik.rutbe)); this._rutbeGucu();

    /* --- durum --- */
    this.durumKodu = aday ? 'aday' : 'gorevde';
    this.tedaviKalan = 0;
    this._selamAktif = false;
    this._selamKalici = false;
    this._selamOrani = 0;

    this.dostIsareti = new THREE.Sprite(new THREE.SpriteMaterial({
      map: dostIsaretiOlustur(), transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, opacity: 0.8
    }));
    this.dostIsareti.userData.basUstu = true;
    this.dostIsareti.position.set(0, 2.12, 0);
    this.dostIsareti.scale.set(0.024, 0.024, 1);
    this.kok.add(this.dostIsareti);

    this.isimEtiketi = new THREE.Sprite(new THREE.SpriteMaterial({
      map: askerIsimEtiketiOlustur(this.ad, this.durumKodu), transparent: true, depthTest: true, depthWrite: false, sizeAttenuation: false
    }));
    this.isimEtiketi.userData.basUstu = true;
    this.isimEtiketi.position.set(0, 2.2, 0);
    this.isimEtiketi.center.set(0.5, 0);
    this.isimEtiketi.scale.set(0.2, 0.033, 1);
    this.isimEtiketi.visible = false;
    this.kok.add(this.isimEtiketi);
    /* 1. katman: konuşurken ve güvenlik kamerasında görünmez */
    this.dostIsareti.layers.set(1); this.isimEtiketi.layers.set(1);
    this._etiketDurumu = this.durumKodu;
  }

  /* ---------------- rütbe ---------------- */
  /** Kılık rütbeyle değişir; sıhhiye ve özel kişiler kendi kıyafetinde kalır. */
  _kilikGiy(sv) { if (!['er', 'onbasi', 'makineli', 'nisanci'].includes(this.turAnahtari)) return; this._gor0 ??= this.gorunum; this.kilikSv = sv; this.gorunum = kilik(this._gor0, this.tur, sv, this._gor0.yuz ?? 0); this._lod = -1; }
  /** Rütbenin getirdiği tecrübe: can ve isabet. */
  _rutbeGucu() { const n = (this.kimlik.rutbe.sira ?? 1) - 1; if (n > 18) return; const k = 1 + Math.min(0.55, n * 0.036), t = this._canTaban ??= this.enFazlaCan, o = this.can / this.enFazlaCan; this.enFazlaCan = Math.round(t * k); this.can = this.enFazlaCan * o; this.tecrube = 1 + Math.min(0.4, n * 0.028); }
  /** Yeni rütbeyi yazar. Kıyafet hemen değil, birkaç dakika sonra değişir. */
  rutbeVer(r) { const k = this.kimlik, S = this.sicil, eski = k.rutbe, bas = this.ad.startsWith(eski.kisa) ? eski.kisa.length + 1 : 0, p = sicilPuani(this); k.rutbe = r; k.tamAd = this.ad = r.kisa + ' ' + this.ad.slice(bas); if (p < r.p) S.ek += r.p - p; S.son = S.sure; S.say++; this._rutbeGucu(); if (kilikSeviyesi(r) !== this.kilikSv) this._kilikT = rastgele(100, 220); this._etiketDurumu = null; this._etiketiTazele?.(); }

  /* ---------------- kimlik ve durum ---------------- */
  get rutbeAdi() { return this.kimlik?.rutbe?.ad ?? this.tur.ad; }

  /** Askerin muharebe sınıfı (rütbeden ayrı). */
  get sinifAdi() {
    return {
      er: 'PİYADE', onbasi: 'PİYADE',
      makineli: 'MAKİNELİ NİŞANCI', nisanci: 'KESKİN NİŞANCI',
      sihhiyeci: 'SIHHİYE'
    }[this.turAnahtari] ?? (this.tur?.ad ?? 'PİYADE');
  }

  /** Telsizde ve etkileşim yazısında görünen durum metni. */
  get durumMetni() {
    switch (this.durumKodu) {
      case 'sehit': return 'ŞEHİT';
      case 'yarali': return 'YARALI · SIHHİYE BEKLİYOR';
      case 'tasiniyor': return 'SEDYEYLE TAŞINIYOR';
      case 'tedavide': return 'HASTANEDE TEDAVİDE';
      case 'aday': return 'KIŞLADA · ORDUYA KATILMAYI BEKLİYOR';
      default: break;
    }
    if (this._selamAktif) return this._selamKalici ? 'KALICI SELAMDA' : 'SELAM DURUYOR';
    if (this.savunma && (this.gorev === GOREV.DEVRIYE || this.gorev === GOREV.DINLENME)) return this._hatta ? 'MEVZİYE KOŞUYOR' : 'MEVZİDE';
    if (this.emir === GOREV.ORDU && this.orduG && this.gorev !== GOREV.CATISMA) { const g = this.orduG; return g.tur === 'takip' ? 'PEŞİNDE' : g.tur === 'ates' ? 'BASKI ATEŞİNDE' : g.vardi ? 'MEVZİDE' : g.tur === 'taarruz' ? 'TAARRUZDA' : g.tur === 'cekil' ? 'ÇEKİLİYOR' : 'İNTİKALDE'; }
    const adlar = {
      [GOREV.NOBET]: 'NÖBETTE', [GOREV.DEVRIYE]: 'DEVRİYEDE',
      [GOREV.CATISMA]: 'TEMASTA', [GOREV.DINLENME]: 'DİNLENİYOR',
      [GOREV.YANINA]: 'YOLDA', [GOREV.BEKLE]: 'YANINDA BEKLİYOR',
      [GOREV.SIGINAK]: 'SIĞINAKTA', [GOREV.KORUMA]: 'KORUMANDA',
      [GOREV.KONUMLAN]: 'MEVZİDE', [GOREV.SELAM]: 'SELAMDA',
      [GOREV.HATTA_KOS]: 'HATTA KOŞUYOR', [GOREV.SIHHIYE]: 'SIHHİYE GÖREVİNDE'
    };
    return adlar[this.gorev] ?? 'GÖREVDE';
  }

  get korunuyor() { return this.taktik?.korunuyor && (this.comelme ?? 0) > 0.5; }

  /** Düşman ateşi ya da patlama bu askere isabet etti. */
  _vuran(hasar, yer, kaynak = 'dusman') {
    if (!this.canli || this.durumKodu !== 'gorevde') return;
    const dayan = this.yayinEtkisi?.dayaniklilik ?? 1, siper = this.selamDuruyor ? 1.5 : this.taktik.korunuyor ? 0.5 : 1, yon = this._vuranYon ??= new THREE.Vector3();
    yon.subVectors(this.konum, yer ?? this.konum).setY(0).normalize(); this.taktik.sonVurulma = 0; this.bastirmaUygula?.(0.35);
    const s = this.hasarAl(hasar * siper / dayan, Math.random() < 0.05 && !this.taktik.korunuyor ? 'kafa' : 'govde', yon, kaynak); this._birlik?._sonuc(this, s);
  }

  /** Telsizden çağrılabilir mi? */
  get cagirilabilir() {
    return this.durumKodu === 'gorevde' && this.canli;
  }

  /** Sahada savaşan asker mi? */
  get sahadaMi() {
    return this.canli && this.durumKodu === 'gorevde' && SAHA_GOREVLERI.has(this.gorev);
  }

  _etiketiTazele() {
    const durum = this.durumKodu === 'gorevde' && this._selamAktif
      ? 'selamda' : this.durumKodu;
    if (durum === this._etiketDurumu && this._etiketManga === this.manga) return;
    this._etiketDurumu = durum;
    const eski = this.isimEtiketi.material.map;
    const mg = durum === 'gorevde' && this.manga ? mangaBul(this.manga) : null; this._etiketManga = this.manga;
    this.isimEtiketi.material.map = askerIsimEtiketiOlustur(this.ad, durum, mg);
    this.isimEtiketi.material.needsUpdate = true;
    eski?.dispose?.();
    const altVar = !!ETIKET_RENKLERI[durum]?.alt || !!mg;
    this.isimEtiketi.scale.set(0.2, altVar ? 0.048 : 0.033, 1);
  }

  dogur(konum) {
    super.dogur(konum);
    this.gorev = this.durumKodu === 'aday'
      ? GOREV.ADAY
      : (this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET);
    this.yaw = 0;
  }

  /* ============================================================
     Selam
     ============================================================ */
  /**
   * Selam durdurur.
   * @param {boolean} kalici true ise "selamı boz" denene kadar
   *        bozulmaz; false ise oyuncu uzaklaşınca selam biter.
   */
  selamDur(kalici = false) {
    this._selamAktif = true;
    this._selamKalici = !!kalici;
    this._selamSure = 0;
    this.hedefDusman = null;
    this.hiz.set(0, 0, 0);
    this._etiketiTazele();
  }

  /** Selamı bozar, asker eski görevine döner. */
  selamiBoz() {
    if (!this._selamAktif) return false;
    this._selamAktif = false;
    this._selamKalici = false;
    this._selamSure = 0;
    if (this.gorev === GOREV.SELAM) {
      this.gorev = this._selamOncesi ?? (this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET);
      this.emir = EMIR_GOREVLERI.has(this.gorev) ? this.gorev : null;
      this.gorevSure = 0;
    }
    this._etiketiTazele();
    return true;
  }

  get selamDuruyor() { return !!this._selamAktif; }

  /* ============================================================
     Hasar, yaralanma ve şehadet
     ============================================================ */
  hasarAl(miktar, bolge = 'govde', yon = null, kaynakSilah = 'm416') {
    if (!this.canli || this.durumKodu !== 'gorevde') {
      return { oldurdu: false, hasar: 0 };
    }
    if (HILE.birlik || !Number.isFinite(miktar) || miktar <= 0) return { oldurdu: false, hasar: 0 };

    const uygulanan = Math.min(this.can, miktar);
    this.can = Math.max(0, this.can - uygulanan);
    this.vuruldu = 0.18;
    this.sonGoruldu = 0;

    if (this.can > 0) return { oldurdu: false, hasar: uygulanan, bolge };

    /* Can bitti. Şehit sistemi kapalıysa asker ayakta kalır. */
    if (ayarlar.al('sehitSistemi') === false) {
      this.can = Math.max(1, this.enFazlaCan * 0.2);
      return { oldurdu: false, hasar: uygulanan, bolge };
    }

    /* Kafadan isabet ve patlama doğrudan şehadetle biter;
       diğerlerinde askerin ağır yaralı kalma ihtimali vardır. */
    const dogrudanOlum = bolge === 'kafa' || kaynakSilah === 'hava'
      || Math.random() < (kaynakSilah === 'patlama' ? 0.34 : 0.2);

    if (dogrudanOlum) this.sehitOl(yon, bolge);
    else this.agirYaralan(yon, bolge);

    return { oldurdu: true, hasar: uygulanan, bolge, sehit: dogrudanOlum };
  }

  /** Asker şehit düştü: yere serilir, bir daha kalkmaz. */
  sehitOl(yon = null, bolge = 'govde') {
    if (this.durumKodu === 'sehit') return; siperiBirak(this);
    this.durumKodu = 'sehit';
    this.can = 0;
    this.oldur(yon, bolge, 'dost');
    this.isimEtiketi.visible = false;
    this._etiketiTazele();
  }

  /** Asker ağır yaralandı: yere düşer, sıhhiye bekler. */
  agirYaralan(yon = null, bolge = 'govde') {
    if (this.durumKodu !== 'gorevde') return;
    siperiBirak(this); this.savunma = null; this.comelme = this.comelHedef = 0;
    this.durumKodu = 'yarali'; this.sicil.yara++;
    this.can = 1;
    this.canli = false;              // yapay zekâ ve hedefleme dışı
    this.hedefDusman = null;
    this.hiz.set(0, 0, 0);
    this._selamAktif = false;
    this._yaralanmaYonu = yon ? yon.clone() : new THREE.Vector3(0, 0, 1);
    this._yaralanmaZamani = 0; dusmeSifirla(this); this._olumKaynak = null; this.olumBolgesi = bolge;
    this._devrilmeEksen = new THREE.Vector3(
      this._yaralanmaYonu.z, 0, -this._yaralanmaYonu.x).normalize();
    if (this._devrilmeEksen.lengthSq() < 0.01) this._devrilmeEksen.set(1, 0, 0);
    this.canBariGrup.visible = false;
    this.isimEtiketi.visible = false;
    this._etiketiTazele();
  }

  /** Sedyeye alındı. */
  sedyeyeAlindi() {
    if (this.durumKodu !== 'yarali') return false;
    this.durumKodu = 'tasiniyor';
    this._etiketiTazele();
    return true;
  }

  /** Hastaneye yatırıldı. */
  hastaneyeYatir(yatak, sure = 95) {
    this.durumKodu = 'tedavide';
    this.tedaviKalan = sure;
    this.tedaviYatagi = yatak;
    if (yatak) {
      yatak.dolu = true;
      this.konum.copy(yatak.konum);
      this.kok.position.copy(this.konum);
    }
    this._etiketiTazele();
  }

  /** Tedavi bitti, göreve dönüyor. */
  gorevaDon(kapi = null) {
    /* yatağın dibinden değil, hastanenin kapısından yola çıkar */
    if (kapi) { this.konum.copy(kapi); this.konum.y = yurumeZemini(this, kapi.x, kapi.y + 0.5, kapi.z); this.kok.position.copy(this.konum); }
    if (this.tedaviYatagi) { this.tedaviYatagi.dolu = false; this.tedaviYatagi = null; }
    dusmeSifirla(this);
    this.durumKodu = 'gorevde';
    this.canli = true;
    this.can = this.enFazlaCan;
    this.durum = 'yaklasiyor';
    this.olumZamani = 0;
    this.kok.visible = true;
    this.kok.quaternion.identity();
    this.kok.rotation.set(0, this.yaw, 0);
    this.gorev = GOREV.HATTA_KOS;
    this.gorevSure = 0;
    this.emir = null;
    this._etiketiTazele();
  }

  /* ============================================================
     Güncelleme
     ============================================================ */
  /** Aracı artık yok (kayıttan dönüldü, araç kaldırıldı): asker bulunduğu yerde ayağa alınır. */
  aractanAl() {
    this.arac = null; this.aracRol = null; this.aracNo = -1; this._otA = null; this.durumKodu = 'gorevde'; const D = this.dunya, k = this.konum;
    if (D) { const q = D.yolAgi?.acikYer?.(k.x, k.z, 14, true) ?? k; k.set(q.x, D.yukseklik(q.x, q.z), q.z); }
    this.kok.visible = true; this.kok.rotation.set(0, this.yaw, 0); this.kok.position.copy(k); if (this.govde) { this.govde.position.y = 0; this.govde.rotation.set(0, 0, 0); } this._takiliSure = 0;
  }

  guncelle(dt, baglam) {
    if (this._rd && (this.canli || this.durumKodu === 'tasiniyor' || this.durumKodu === 'tedavide')) dusmeSifirla(this);
    if (this._dusuyor || this._ceset) return;      // radyasyonda öldü, bkz. modes/Kayiplar.js
    /* --- hizmet dışı durumlar --- */
    if (this.durumKodu === 'yarali') return this._yaraliGuncelle(dt, baglam);
    if (this.durumKodu === 'tasiniyor') return this._tasinmaGuncelle(dt, baglam);
    if (this.durumKodu === 'aracta') { const f = this.arac?.f; if (f && !this.arac.yok) return f.yolcuGuncelle(this, dt); this.aractanAl(); }
    if (this.durumKodu === 'tedavide') return this._tedaviGuncelle(dt, baglam);

    if (!this.canli) {
      this.dostIsareti.visible = false;
      this._etiketGorunurluk(baglam, true);
      this._olumAnimasyonu(dt);
      return;
    }

    this.gorevSure += dt;
    const dusmanlar = baglam.dusmanlar ?? [];

    /* --- selam duruyorsa çatışmaya girmez --- */
    const selamda = this._selamAktif;

    /* --- en yakın görülebilir düşmanı bul --- */
    if (!selamda) {
      this._taramaSayac = (this._taramaSayac ?? 0) - dt;
      if (this._taramaSayac <= 0) {
        this._taramaSayac = rastgele(0.25, 0.5);
        this.hedefDusman = this._dusmanAra(dusmanlar);
        /* ateş kes: ancak burun buruna gelince; düzgün intikalde de uzak hedefe takılmaz */
        if (this.hedefDusman) { const u = this.hedefDusman.konum.distanceTo(this.konum), g = this.orduG; if ((this.atesKes && u > 9) || (g && !g.vardi && (g.tur === 'git' || g.tur === 'takip' || g.tur === 'cekil') && u > (g.tur === 'cekil' ? 14 : 34) && (this.taktik.sonVurulma ?? 99) > 3)) this.hedefDusman = null; }
      }
      if (this.hedefDusman && !this.hedefDusman.canli) this.hedefDusman = null;
    } else {
      this.hedefDusman = null;
    }

    /* sigara molasında: olduğu yerde durur, yalnız etrafa bakar (SigaraMolasi.js) */
    if (this._sm && !this.hedefDusman) { this.hiz.set(0, 0, 0); this.taktik.sonVurulma += dt; this.yorgunluk = Math.max(0, (this.yorgunluk ?? 0) - dt * 2); this._etiketGorunurluk(baglam); this.kok.position.copy(this.konum); this.kok.rotation.set(0, this.yaw, 0); this._animasyonLOD(dt, baglam.zaman ?? 0, baglam.kamera ? this.konum.distanceTo(baglam.kamera.position) : 20); return; }
    /* ceza ve içtima duruşu: yerinden oynamaz (Duruslar.js) */
    if (this._durus && !this.hedefDusman && !this._selamAktif) { this.hiz.set(0, 0, 0); { const y = this._durus.yon; if (y !== undefined) { const f = Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)); this.yaw += kistir(f, -dt * 3.2, dt * 3.2); } } this.taktik.sonVurulma += dt; this._etiketGorunurluk(baglam); this.kok.position.copy(this.konum); this.kok.rotation.set(0, this.yaw, 0); const u = baglam.kamera ? this.konum.distanceTo(baglam.kamera.position) : 20; if (u < 130 || (this._durK = (this._durK ?? 0) + 1) % 6 === 0) { this._animasyonLOD(dt, baglam.zaman ?? 0, u); durusPozu(this, this._durus, u < 130 ? dt : dt * 6); } return; }
    /* sakin geçen her saniye yarasını toparlar, yorgunluğunu alır */
    this.taktik.sonVurulma += this.hedefDusman ? 0 : dt;
    if (this.taktik.sonVurulma > 7 && this.can < this.enFazlaCan) this.can = Math.min(this.enFazlaCan, this.can + dt * (this.hedefDusman ? 1.6 : 4.5));
    if (this.hedefDusman) this.taktik.guncelle(dt, baglam);
    else { this.taktik.birak(); this.comelHedef = !(this._bs && this.gizli) && ((this.emir === GOREV.KONUMLAN && !this._ict && !this.ceza && !this._muh && !this._yanK && !this._kovala && !this._izde) || (this.orduG?.vardi && this.orduG.tur !== 'takip')) && Math.hypot(this.hiz.x, this.hiz.z) < 0.2 ? 0.9 : 0; }

    if (this.hedefDusman) {
      if (this.gorev !== GOREV.CATISMA) { this.gorev = GOREV.CATISMA; this.gorevSure = 0; }
    } else if (this.gorev === GOREV.CATISMA) {
      /* Çatışma bitti: emir verilmişse ONA döner, yoksa günlük
         düzenine. */
      this.gorev = this.emir && !this._cagriBekliyor
        ? this.emir
        : (this._cagriBekliyor ? GOREV.YANINA
          : (this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET));
      this.gorevSure = 0;
    }

    /* --- oyuncunun yanına vardı mı? --- */
    if (this.gorev === GOREV.YANINA && baglam.oyuncu
        && this.konum.distanceTo(baglam.oyuncu.konum) < 3.2) {
      this.gorev = GOREV.BEKLE;
      this.emir = GOREV.BEKLE;
      this.bekleNoktasi = this.konum.clone();
      this.gorevSure = 0;
      this._cagriBekliyor = false;
      /* Çağrılan asker geldiğinde selam durur: komutanın
         karşısına selamla çıkar. */
      if (this._gelisteSelam) {
        this._gelisteSelam = false;
        this.selamDur(false);
      }
      baglam.dostCevap?.(this);
    }

    /* Oyuncu bölgeden uzaklaşırsa bekleyen asker görevine döner. */
    if (this.gorev === GOREV.BEKLE) this.bekleNoktasi ??= this.konum.clone();
    if (this.gorev === GOREV.BEKLE && baglam.oyuncu && this.bekleNoktasi) {
      if (baglam.oyuncu.konum.distanceTo(this.bekleNoktasi) > 34) {
        this.emir = null;
        this.bekleNoktasi = null;
        this.gorev = this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET;
        this.gorevSure = 0;
      }
    }

    let hedef = this._hedefNoktaSec(dt, baglam); const yard = this._yardim && this._yardimEt(dt, baglam); if (yard) hedef = yard;
    if (this.siginakIzni && this.gorev !== GOREV.SIGINAK) hedef = this._siginaktanCik(hedef);
    else if (!this.siginakIzni && this.gorev !== GOREV.SIGINAK) this._siginakNo = undefined;
    if (this.siginakIzni) this._siginakKapisiniAc();
    hedef = yolla(this, hedef, dt);

    /* --- hareket --- */
    const yon = this._yonV ?? (this._yonV = new THREE.Vector3());
    yon.subVectors(hedef, this.konum); yon.y = 0;
    const uzaklik = yon.length();
    const sohbette = this.sohbette && !this.hedefDusman;
    const durmali = selamda || sohbette || this.gorev === GOREV.ADAY;
    if (!durmali && uzaklik > (this._yl?.r || this.siginakIzni ? 0.12 : this.gorev === GOREV.ORDU ? 0.35 : 0.6)) {
      yon.divideScalar(uzaklik);
      let hiz = this.tur.hiz;
      if (this._yanK?.hal === 'cekil') hiz *= 1.9;
      else if (this._ict && !this._ictV) hiz *= 1.75;
      else if (this._infYol) hiz *= 0.8;
      else if (this._kovala) hiz *= 1.5;
      else if (this._yardim) hiz *= 1.6;
      else if (this.gorev === GOREV.CATISMA) hiz *= this.taktik.hiz;
      else if (this.savunma && this._hatta) hiz *= 1.4;
      else if (this.gorev === GOREV.DEVRIYE) hiz *= 0.62;
      else if (this.gorev === GOREV.HATTA_KOS) hiz *= 1.55;   // koşar adım
      else if (this.gorev === GOREV.ORDU) hiz *= this.orduHiz ?? 1;
      else if (this.gorev === GOREV.SIGINAK) hiz *= this.siginakIzni ? 1.1 : 1.6;
      this.hiz.x = yaklas(this.hiz.x, yon.x * hiz, 6, dt);
      this.hiz.z = yaklas(this.hiz.z, yon.z * hiz, 6, dt);
    } else {
      this.hiz.x = yaklas(this.hiz.x, 0, 9, dt);
      this.hiz.z = yaklas(this.hiz.z, 0, 9, dt);
    }

    this.konum.x += this.hiz.x * dt;
    this.konum.z += this.hiz.z * dt;
    this.dunya.carpismaCoz(this.konum, 0.42, 1.7, 0.55);
    this.konum.y = yurumeZemini(this, this.konum.x, this.konum.y, this.konum.z);
    this.kok.position.copy(this.konum);

    this._takilmayiCoz(dt, baglam);

    { const o = baglam?.oyuncu?.konum; const m = o ? o.distanceToSquared(this.konum) : 400, g = this.canli && this.durumKodu === 'gorevde' && m > 100 && m < 10000; /* duvarın, tepenin arkasındaki asker işaretlenmez */ if (g) { const an = performance.now(), kam = baglam?.kamera ?? this.dunya.motor?.kamera; if (kam && !(an < (this._diT ?? 0))) { this._diT = an + 260 + Math.random() * 160; this._diA = this.dunya.gorusAcikMi(kam.position, ETIKET_YON.set(this.konum.x, this.konum.y + 1.55, this.konum.z)); } } this.dostIsareti.visible = g && this._diA === true; }
    this._etiketGorunurluk(baglam);

    /* --- bakış --- */
    if (this.hedefDusman) {
      const d = this.hedefDusman.konum;
      this.hedefYaw = Math.atan2(d.x - this.konum.x, d.z - this.konum.z);
      this._bakisYaw = this.hedefYaw;
      const yatay = Math.hypot(d.x - this.konum.x, d.z - this.konum.z);
      this._bakisEgim = -Math.atan2((d.y + 1.3) - (this.konum.y + 1.6), Math.max(yatay, 0.4));
      this._nisanEgim = this._bakisEgim;
      this.oyuncuyuGoruyor = true;      // animasyonda ateş duruşu
      this.durum = 'ates';
    } else {
      if ((selamda || sohbette) && baglam.oyuncu) {
        /* Selam duran ya da konuşan asker komutana döner. */
        const o = baglam.oyuncu.konum;
        this.hedefYaw = Math.atan2(o.x - this.konum.x, o.z - this.konum.z);
      } else if (this.bakisYaw !== undefined && this.gorev === GOREV.KONUMLAN
                 && uzaklik <= 0.9 && this.emirBakisi !== undefined) {
        /* Konumlandırılan asker, işaretlerken bakılan yöne döner. */
        this.hedefYaw = this.emirBakisi;
      } else if (this.gorev === GOREV.ORDU && uzaklik <= 0.7 && this.emirBakisi !== undefined) {
        this.hedefYaw = this.emirBakisi;
      } else if (this.gorev === GOREV.KONUMLAN && uzaklik <= 0.9
                 && this.emirBakisi !== undefined) {
        this.hedefYaw = this.emirBakisi;
      } else if (this.gorev === GOREV.ADAY && this.adayBakisi !== undefined) {
        this.hedefYaw = this.adayBakisi;
      } else if (uzaklik > 0.6) {
        this.hedefYaw = Math.atan2(yon.x, yon.z);
      }
      this._bakisYaw = this.hedefYaw;
      this._bakisEgim = 0; this._nisanEgim = 0;
      this.oyuncuyuGoruyor = false;
      this.durum = (!durmali && uzaklik > 0.6) ? 'yaklasiyor' : 'bekliyor';
    }
    const fark = ((this.hedefYaw - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    this.yaw += fark * Math.min(1, dt * 6);
    this.kok.rotation.y = this.yaw;

    /* --- ateş ---
       Eskiden sabit aralıklarla, sonsuz mermiyle, tek düze ateş
       ediyorlardı. Artık 3-5 mermilik seriler, seriler arası
       nefeslenme ve şarjör değiştirme var; bastırılmışken ise
       başını kaldıramaz. */
    this.bastirilma = Math.max(0, (this.bastirilma ?? 0) - dt * 0.3);
    if (this.sarjorDegistiriyor > 0) {
      this.sarjorDegistiriyor -= dt;
      if (this.sarjorDegistiriyor <= 0) this.sarjorKalan = 22 + Math.floor(Math.random() * 10);
    } else if (this.hedefDusman && this.taktik.atesEder) {
      this.atesSayaci -= dt;
      if (this.atesSayaci <= 0) {
        const bastirilmis = (this.bastirilma ?? 0) > 0.42;
        const yeniSeri = !((this._sr ?? 0) > 1); this.atesSayaci = seriArasi(this, this.tur.atisAraligi) * (bastirilmis ? 1.9 : 1);
        if (--this.sarjorKalan <= 0) {
          this.sarjorDegistiriyor = rastgele(2.2, 3.4);
          ses.sarjor?.('cikar', this.konum);
        } else if (!this._yardim && yeniSeri && baglam.elBombasi?.(this, this.hedefDusman)) { this.atesSayaci = 1.4; }
        else if (this._gorusVarMi()) {
          this._atesEtDusmana(this.hedefDusman, baglam);
        }
      }
    }

    /* --- muharebe sesleri / komutlar --- */
    this.konusmaSayaci -= dt;
    if (this.konusmaSayaci <= 0) {
      this.konusmaSayaci = rastgele(12, 40);
    }

    this._animasyonLOD(dt, baglam.zaman ?? 0,
      this.konum.distanceTo(baglam.kamera?.position ?? this.konum));
    /* Selam duruşu animasyondan SONRA uygulanır: _animasyon
       kolları her karede silah tutuşuna göre yeniden kuruyor. */
    this._selamiIsle(dt, baglam);
    this._canBariGuncelle(baglam, dt);
  }

  /** Düşen arkadaşının yanına koşar, diz çöküp sarar. @returns yürünecek nokta ya da null */
  _yardimEt(dt, baglam) {
    const y = this._yardim, v = this._yardimV ??= new THREE.Vector3(); if (y.durumKodu !== 'yarali' || this.can < this.enFazlaCan * 0.3 || this._selamAktif) { this._yardim = null; y._saran = null; this.comelHedef = 0; return null; }
    const dx = this.konum.x - y.konum.x, dz = this.konum.z - y.konum.z, u = Math.hypot(dx, dz) || 1; if (u > 1.35) { this.comelHedef = 0; this._yardimT = 0; if ((this._yardimS = (this._yardimS ?? 0) + dt) > 14) { this._yardim = null; y._saran = null; y._sarilamaz = 20; return null; } return v.set(y.konum.x + dx / u * 0.95, 0, y.konum.z + dz / u * 0.95); }
    this.comelHedef = 1; this.hedefYaw = Math.atan2(-dx, -dz); this._yardimT = (this._yardimT ?? 0) + dt; if (this._yardimT > 4.6) { this._yardim = null; y._saran = null; y._ilkYardim = 0; this.sicil.kurtarma++; y.gorevaDon(); y.can = y.enFazlaCan * 0.42; y.yaraliDonus = true; y.gorev = y.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET; y.taktik._cekildi = false; this.comelHedef = 0; }
    return v.copy(this.konum);
  }

  /* ---------------- hizmet dışı durumlar ---------------- */
  _yaraliGuncelle(dt, baglam) {
    this._yaralanmaZamani = (this._yaralanmaZamani ?? 0) + dt;
    this.dostIsareti.visible = false;
    this._etiketGorunurluk(baglam, true);
    /* Yere devrilme animasyonu; şehitten farkı yerin içine
       kaymaması ve etiketinin "YARALI" olmasıdır. */
    if (this._rd === undefined) { const kam = this.dunya.motor?.kamera?.position; this.olumYonu = this._yaralanmaYonu ?? this.olumYonu; this._rd = kam && this.kok.visible && this.kok.parent && kam.distanceToSquared(this.konum) < 14400 && this._yaralanmaZamani < 1 ? new Dusme(this) : null; }
    if (this._rd) { this._rd.adim(dt); if (this._rd.bitti) { const s = Math.sin(this._yaralanmaZamani * 2.1); this.govde.rotation.z = s * 0.018; this.kafaGrup.rotation.z += Math.cos(this._yaralanmaZamani * 0.8) * 0.0006; } return; }
    const t = Math.min(1, this._yaralanmaZamani / 1.0);
    const aci = (Math.PI / 2) * (1 - Math.pow(1 - t, 2.6));
    const eksen = this._devrilmeEksen ?? new THREE.Vector3(1, 0, 0);
    const yQ = this._yaraliQ ?? (this._yaraliQ = new THREE.Quaternion());
    this.kok.quaternion.setFromAxisAngle(eksen, aci);
    yQ.setFromAxisAngle(YUKARI, this.yaw);
    this.kok.quaternion.premultiply(yQ);
    /* can çekilirken hafif kıpırdanır */
    if (this.govde) {
      this.govde.rotation.z = Math.sin(this._yaralanmaZamani * 2.1) * 0.05 * t;
    }
  }

  _tasinmaGuncelle(dt, baglam) {
    /* Konum ve duruş sedye ekibi tarafından verilir; burada
       yalnızca etiket ve küçük bir sarsıntı işlenir. */
    this.dostIsareti.visible = false;
    this._etiketGorunurluk(baglam, true);
    this._tasinmaFaz = (this._tasinmaFaz ?? 0) + dt * 5;
    if (this.govde) this.govde.rotation.z = Math.sin(this._tasinmaFaz) * 0.03;
  }

  _tedaviGuncelle(dt, baglam) {
    this.tedaviKalan -= dt;
    this.dostIsareti.visible = false;
    this._etiketGorunurluk(baglam, true);
    /* Yatakta sırtüstü yatar. */
    const yQ = this._yaraliQ ?? (this._yaraliQ = new THREE.Quaternion());
    const eksen = this._devrilmeEksen ?? new THREE.Vector3(1, 0, 0);
    this.kok.quaternion.setFromAxisAngle(eksen, Math.PI / 2);
    yQ.setFromAxisAngle(YUKARI, this.yaw);
    this.kok.quaternion.premultiply(yQ);
    /* nefes alıp verme */
    this._nefesFaz = (this._nefesFaz ?? 0) + dt * 1.3;
    if (this.govde) this.govde.position.y = Math.sin(this._nefesFaz) * 0.012;
  }

  /**
   * Ad ancak yanına varınca okunur: ona bakıyorsan 9 metre, yerde yatan ya da
   * sedyedeki için 13 metre. Dürbün ve nişangâh bunu uzatmaz; araya duvar girerse yazı çıkmaz.
   * @param yatan yaralı, sedyede, şehit
   */
  _etiketGorunurluk(baglam, yatan = false) {
    const mod = ayarlar.al('askerIsimleri') ?? 'yakin', E = this.isimEtiketi, o = baglam?.oyuncu?.konum; this._etiketiTazele();
    if (mod === 'kapali' || !o) { E.visible = false; return; }
    const dx = this.konum.x - o.x, dz = this.konum.z - o.z, u2 = dx * dx + dz * dz, en = mod === 'hep' ? 30 : yatan ? 13 : 9; if (u2 > en * en || Math.abs(this.konum.y - o.y) > 5) { E.visible = false; return; }
    const kam = baglam.kamera ?? this.dunya.motor?.kamera; if (mod !== 'hep' && kam) { /* aynı anda on isim olmasın: baktığın okunur */ kam.getWorldDirection(ETIKET_YON); const u = Math.sqrt(u2) + 0.001, m = Math.hypot(ETIKET_YON.x, ETIKET_YON.z) || 1; if ((dx * ETIKET_YON.x + dz * ETIKET_YON.z) / u / m < (u < 2.5 ? 0.6 : 0.95)) { E.visible = false; return; } }
    const an = performance.now(); if (u2 > 6 && kam && !(an - (this._etT ?? -1e9) < 350)) { this._etT = an; this._etA = this.dunya.gorusAcikMi(kam.position, ETIKET_YON.set(this.konum.x, this.konum.y + (yatan ? 0.7 : 1.7), this.konum.z)); } E.visible = u2 <= 6 || this._etA !== false;
  }

  /* ------------------------------------------------------------
     Rota takibi

     Uzun mesafeler (kışladan sınıra gitmek gibi) yerel kaçınmayla
     yürünemiyor; asker ilk duvarda takılıp kalıyordu. Uzun bir
     hedef verildiğinde dünyadan A* ile gerçek bir rota istenir ve
     ara noktalar sırayla takip edilir.
     ------------------------------------------------------------ */
  rotaKur(hedef, zorlaRota = false) {
    this.rota = null;
    this.rotaIndis = 0; this._ince = false;
    if (!hedef) return false;
    if (this.konum.distanceTo(hedef) < 14) return false;   // kısa yol: düz git
    /* Dar arama kutusu (pay 26) kışlanın arkasındaki acemileri
       kapana kıstırıyordu: binanın etrafından dolaşan koridor
       kutunun DIŞINDA kalıyor, A* "yol yok" diyor ve acemi
       olduğu yerde takılıyordu. Kutu genişletildi. */
    const yol = this.dunya.yolBul?.(this.konum, hedef,
      { hucre: 3, pay: 62, enFazlaHucre: 40000, zorla: !!zorlaRota });
    if (!yol || !yol.length) return false;
    this.rota = yol;
    this.rotaIndis = 0;
    return true;
  }

  rotayiTemizle() { this.rota = null; this.rotaIndis = 0; this._ince = false; }

  /** Rotadaki sıradaki ara nokta; rota bittiyse null. */
  _rotaNoktasi(sonHedef) {
    if (!this.rota) return null;
    if (sonHedef && !this._ince && this.rota[this.rota.length - 1].distanceToSquared(sonHedef) > 9) {
      this.rotayiTemizle();
      return null;
    }
    while (this.rotaIndis < this.rota.length) {
      const n = this.rota[this.rotaIndis];
      const dx = n.x - this.konum.x, dz = n.z - this.konum.z;
      if (dx * dx + dz * dz > (this._ince ? 0.5 : 2.6 * 2.6)) return n;
      this.rotaIndis++;
    }
    this.rotayiTemizle();
    return null;
  }

  _takilmayiCoz(dt, baglam) {
    /* Saniyede bir bakılır: yürümek isteyip yol alamıyorsa takılıdır.
       (Kare başına bakmak 144 Hz ekranda yürüyeni de takılı sayıyordu.) */
    this._izSure = (this._izSure ?? 0) + dt; if (Math.hypot(this.hiz.x, this.hiz.z) > 0.5) this._izIstek = (this._izIstek ?? 0) + dt;
    if (this._izSure < 1) { if (!(this._takiliSure > 1)) return; }
    else { const yol = Math.hypot(this.konum.x - (this._sonX ?? 1e9), this.konum.z - (this._sonZ ?? 1e9)); this._takiliSure = this._izIstek > 0.7 && yol < 0.55 ? 1.3 : 0; if (!this._takiliSure) this._rotaYenileme = Math.max(0, (this._rotaYenileme ?? 0) - 0.34); this._sonX = this.konum.x; this._sonZ = this.konum.z; this._izSure = this._izIstek = 0; }
    const takilabilir = this.gorev === GOREV.DEVRIYE || this.gorev === GOREV.YANINA
      || this.gorev === GOREV.KORUMA || this.gorev === GOREV.SIGINAK
      || this.gorev === GOREV.KONUMLAN || this.gorev === GOREV.HATTA_KOS || this.gorev === GOREV.CATISMA || this.gorev === GOREV.ORDU;
    /* Üst üste takılıyorsa rotayı baştan hesapla: başka bir
       asker ya da araç yolu kapatmış olabilir. */
    /* Rotası OLMAYAN ama takılan asker de yeniden rota istesin:
       eskiden yalnız rotası olanlar yeniden hesaplıyordu, rotasız
       kalan acemi duvara dayanıp hiç kurtulamıyordu. */
    if (this._takiliSure > 1.0 && takilabilir) {
      this._rotaYenileme = (this._rotaYenileme ?? 0) + 1;
      if (this._rotaYenileme <= 4) {
        const varis = this.gorev === GOREV.CATISMA ? this.taktik.yer : this.savunma ?? this.emirNoktasi ?? this.nobetNoktasi;
        this.rotayiTemizle();
        /* kaba ızgara ince duvarı görmez: ikinci denemede kapı
           aralığını seçen ince rota istenir */
        if (varis && this.rotaKur(varis)) {
          this._takiliSure = 0;
          return;
        }
      } else { this.rotayiTemizle(); if (this._rotaYenileme > 6) this._rotaYenileme = 0; }
    }
    if (this._takiliSure > 1.2 && takilabilir) {
      if ((this.gorev === GOREV.YANINA || this.gorev === GOREV.KORUMA) && baglam.oyuncu) {
        this._takilmaNoktasi = this._engeldenGecisNoktasi(baglam.oyuncu.konum);
      } else if (this.gorev === GOREV.SIGINAK || this.gorev === GOREV.KONUMLAN
                 || this.gorev === GOREV.HATTA_KOS || this.savunma || this.gorev === GOREV.CATISMA) {
        this._takilmaNoktasi = this._engeldenGecisNoktasi((this.gorev === GOREV.CATISMA ? this.taktik.yer : this.savunma) ?? this.emirNoktasi ?? this.konum);
      } else {
        const merkez = this.konum.clone();
        this.devriyeYolu = [merkez,
          new THREE.Vector3(merkez.x + rastgele(-5, 5), 0, merkez.z + rastgele(-5, 5)),
          new THREE.Vector3(merkez.x + rastgele(-5, 5), 0, merkez.z + rastgele(-5, 5))];
        this.yolIndis = 1;
      }
      this._takiliSure = 0;
      this._takilmaSayisi = (this._takilmaSayisi ?? 0) + 1;
    }
    if ((this._takilmaSayisi ?? 0) >= 3) {
      this._takilmaSayisi = 0;
      this._sikismayiCoz();
    }
  }

  /** Sıkışan askeri çevresindeki en yakın açık noktaya taşır. */
  /** Emir kalkınca geldiği yoldan çıkar: kapı, çukur, merdiven. */
  _siginaktanCik(hedef) {
    const s = siginakAlani(this.konum.x, this.konum.z); if (!s && this.konum.y > this.dunya.arazi.yukseklikHam(this.konum.x, this.konum.z) - 0.4) { this.siginakIzni = false; return hedef; }
    const Y = siginakYolu(this._siginakNo ?? s?.no ?? 1), h = this._cikV ??= new THREE.Vector3(); let i = Math.min(this._sgAdim ?? 5, Y.length - 1);
    if (Math.hypot(Y[i].x - this.konum.x, Y[i].z - this.konum.z) < 1.1) { if (i === 0) { this.siginakIzni = false; this._siginakNo = undefined; return hedef; } i--; }
    this._sgAdim = i; return h.copy(Y[i]);
  }
  _siginakKapisiniAc() { for (const k of this.dunya.yapilar.siginakKapilari ?? []) if (!k.acik && !k.kirik && k.dunyaKonum.distanceToSquared(this.konum) < 6) k.degistir(); }

  _sikismayiCoz() { if (!kurtar(this)) return false; this._takilmaNoktasi = null; this._takiliSure = 0; return true; }

  /**
   * Selam duruşunu kollara işler. Dusman.guncelle kolları her
   * karede silah tutuşuna göre ayarladığı için, selam ondan
   * SONRA uygulanmalı — yoksa hemen eziliyor.
   *
   * · Geçici selam: oyuncu uzaklaşınca kendiliğinden bozulur.
   * · Kalıcı selam: yalnızca "selamı boz" emriyle biter.
   */
  _selamiIsle(dt, baglam) {
    const hedefOran = this._selamAktif ? 1 : 0;

    /* Geçici selamda oyuncu uzaklaşırsa selam bozulur. */
    if (this._selamAktif && !this._selamKalici && baglam?.oyuncu) {
      const uzak = this.konum.distanceTo(baglam.oyuncu.konum);
      if (uzak > 11) {
        this._selamAktif = false;
        this._etiketiTazele();
        if (this.gorev === GOREV.SELAM) {
          this.gorev = this._selamOncesi ?? (this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET);
          this.emir = EMIR_GOREVLERI.has(this.gorev) ? this.gorev : null;
          this.gorevSure = 0;
        }
      }
    }

    this._selamOrani = yaklas(this._selamOrani ?? 0, hedefOran, 6, dt);
    const o = this._selamOrani;
    if (o < 0.002) return;

    selamPozu(this, o);      // silah aşağıda, sağ el alında (bkz. Devinim.js)
  }

  /**
   * Hedef seçimi. Eskiden körü körüne EN YAKIN düşmana ateş
   * ediliyordu; bir nişancı 200 m'den adam biçerken asker
   * yanındaki ölmek üzere olan ere sıkıyordu. Artık tehdit
   * puanı hesaplanır: yakınlık, canının azlığı, hattı geçmiş
   * olması ve bombacı olması ağırlık taşır.
   */
  _dusmanAra(dusmanlar) {
    let enIyi = null, enYuksek = 0;
    const menzil2 = this.tur.menzil * this.tur.menzil;
    const goz = this._gozV ?? (this._gozV = new THREE.Vector3());
    goz.copy(this.konum); goz.y += 1.55;
    if (this._zorla) return null;      // başa geçen hainlerin emrinde, istemeye istemeye
    for (const d of dusmanlar) {
      if (!d.canli) continue;
      const dx = d.konum.x - this.konum.x, dz = d.konum.z - this.konum.z;
      const m2 = dx * dx + dz * dz;
      if (m2 > menzil2) continue;
      /* Habersiz nöbetçiye uzaktan ateş açıp baskını bozma:
         ilk mermi komutanındır. */
      if (d.nobet && m2 > 196) continue;
      const m = Math.sqrt(m2);
      let puan = 100 / (8 + m);
      if (d.tur?.intihar) puan *= 3.2;                       // bombacı önce
      if (d.can < d.enFazlaCan * 0.35) puan *= 1.6;          // bitmek üzere
      if (d.konum.z > this.konum.z) puan *= 1.8;             // hattı geçmiş
      if (d._kisi) { if (d._kisi.asker === this) puan *= 1.7; else if (!d._kisi.asker && m < 60) puan *= 1.35; }   // bana ya da komutana nişan alan
      if (d.tur?.roket || d.tur?.silah === 'makineli') puan *= 1.3;
      if ((d._pesinde ?? 0) > 2 && d !== this.hedefDusman) puan *= 0.6;       // herkes aynı adama sıkmasın
      if (d === this.hedefDusman) puan *= 1.35;              // hedef değiştirme
      if (puan <= enYuksek) continue;
      const hedef = this._hedefV ?? (this._hedefV = new THREE.Vector3());
      hedef.copy(d.konum); hedef.y += 1.3;
      if (!this.dunya.gorusAcikMi(goz, hedef)) continue;
      enYuksek = puan; enIyi = d;
    }
    return enIyi;
  }

  _engeldenGecisNoktasi(hedef) {
    const baslangicAcisi = Math.atan2(hedef.x - this.konum.x, hedef.z - this.konum.z);
    const acilar = [0, -0.5, 0.5, -1, 1, -1.55, 1.55, -2.2, 2.2, Math.PI];
    const goz = this._gozV ?? (this._gozV = new THREE.Vector3());
    const adayGozu = this._adayGozV ?? (this._adayGozV = new THREE.Vector3());
    goz.copy(this.konum).setY(this.konum.y + 1.2);
    let enIyi = null;
    let enIyiPuan = Infinity;

    for (const uzaklik of [2.8, 4.4, 6]) {
      for (const fark of acilar) {
        const x = this.konum.x + Math.sin(baslangicAcisi + fark) * uzaklik;
        const z = this.konum.z + Math.cos(baslangicAcisi + fark) * uzaklik;
        const aday = new THREE.Vector3(x, yurumeZemini(this, x, this.konum.y, z), z);
        const beklenen = aday.clone();
        this.dunya.carpismaCoz(aday, 0.42, 1.7, 0.55);
        const itme = Math.hypot(aday.x - beklenen.x, aday.z - beklenen.z);
        if (itme > 1.15 || Math.hypot(aday.x - this.konum.x, aday.z - this.konum.z) < 1.8) continue;

        adayGozu.copy(aday).setY(aday.y + 1.2);
        const gorusAcik = this.dunya.gorusAcikMi(goz, adayGozu);
        const hedefMesafe = Math.hypot(hedef.x - aday.x, hedef.z - aday.z);
        const puan = hedefMesafe + itme * 2 + uzaklik * 0.12 + Math.abs(fark) * 0.3
          + (gorusAcik ? 0 : 2.5);
        if (puan < enIyiPuan) {
          enIyiPuan = puan;
          enIyi = aday.clone();
        }
      }
    }
    return enIyi;
  }

  _hedefNoktaSec(dt, baglam) {
    const h = this._hV ?? (this._hV = new THREE.Vector3());
    switch (this.gorev) {
      case GOREV.ADAY:
        return h.copy(this.adayNoktasi ?? this.konum);

      case GOREV.HATTA_KOS: {
        if (this._takilmaNoktasi) {
          if (Math.hypot(this.konum.x - this._takilmaNoktasi.x,
            this.konum.z - this._takilmaNoktasi.z) > 0.8) return h.copy(this._takilmaNoktasi);
          this._takilmaNoktasi = null;
        }
        const varis = this.emirNoktasi ?? this.nobetNoktasi ?? this.konum;
        /* Rota kurulamadıysa ısrarla yeniden dene; yoksa asker
           duvarın dibinde hiç yola çıkamadan kalıyordu. */
        if (!this.rota && this.konum.distanceTo(varis) > 16) {
          this._rotaDeneme = (this._rotaDeneme ?? 0) - dt;
          if (this._rotaDeneme <= 0) { this._rotaDeneme = 1.5; this.rotaKur(varis); }
        }
        /* Uzun yol: A* rotasını takip et. */
        const ara = this._rotaNoktasi(varis);
        if (ara) return h.copy(ara);
        const esik = this._adayYerlesiyor ? 1.2 : 2.4;
        if (this.konum.distanceTo(varis) < esik) {
          if (this._adayYerlesiyor) {
            /* Kışladan çıkan aday sırasına vardı: hazır ol durur. */
            this._adayYerlesiyor = false;
            this.gorev = GOREV.ADAY;
            this.emirNoktasi = null;
            this.gorevSure = 0;
          } else {
            /* Hatta vardı: normal nöbet düzenine geçer. */
            this.gorev = this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET;
            this.gorevSure = 0;
            baglam.hattaVardi?.(this);
          }
        }
        return h.copy(varis);
      }

      case GOREV.YANINA: {
        if (this._takilmaNoktasi) {
          if (Math.hypot(this.konum.x - this._takilmaNoktasi.x,
            this.konum.z - this._takilmaNoktasi.z) > 0.8) return h.copy(this._takilmaNoktasi);
          this._takilmaNoktasi = null;
        }
        const oyuncu = baglam.oyuncu?.konum;
        if (!oyuncu) return h.copy(this.konum);
        /* Oyuncu uzaktaysa (telsizle kışladan çağrıldı) rota kur. */
        if (!this.rota && this.konum.distanceTo(oyuncu) > 26) this.rotaKur(oyuncu);
        if (this.rota) {
          const ara = this._rotaNoktasi(null);
          if (ara && this.konum.distanceTo(oyuncu) > 12) return h.copy(ara);
          this.rotayiTemizle();
        }
        const aci = Math.atan2(this.konum.x - oyuncu.x, this.konum.z - oyuncu.z);
        return h.set(oyuncu.x + Math.sin(aci) * 2.2, 0, oyuncu.z + Math.cos(aci) * 2.2);
      }
      case GOREV.CATISMA: {
        if (this._takilmaNoktasi) { if (Math.hypot(this.konum.x - this._takilmaNoktasi.x, this.konum.z - this._takilmaNoktasi.z) > 0.8) return h.copy(this._takilmaNoktasi); this._takilmaNoktasi = null; }
        return this.taktik.hedef(h);
      }
      case GOREV.DEVRIYE: {
        /* Baskın var: devriye biter, tutulacak kesime koşulur. */
        if (this.savunma) {
          const u = Math.hypot(this.konum.x - this.savunma.x, this.konum.z - this.savunma.z); this._hatta = u > 5;
          if (this._takilmaNoktasi) { if (Math.hypot(this.konum.x - this._takilmaNoktasi.x, this.konum.z - this._takilmaNoktasi.z) > 0.8) return h.copy(this._takilmaNoktasi); this._takilmaNoktasi = null; }
          if (u > 18 && !this.rota) { this._rotaDeneme = (this._rotaDeneme ?? 0) - dt; if (this._rotaDeneme <= 0) { this._rotaDeneme = 1.6; this.rotaKur(this.savunma); } }
          const ara = this._rotaNoktasi(this.savunma); return h.copy(ara ?? this.savunma);
        }
        this._hatta = false;
        const yol = this.devriyeYolu;
        if (!yol || !yol.length) return h.copy(this.nobetNoktasi ?? this.konum);
        const nokta = yol[this.yolIndis % yol.length];
        if (this.konum.distanceTo(nokta) < 2.2) {
          this.yolIndis++;
          if (Math.random() < 0.3) { this.gorev = GOREV.DINLENME; this.gorevSure = 0; }
        }
        return h.copy(nokta);
      }
      case GOREV.DINLENME: {
        if (this.savunma || this.gorevSure > rastgele(3, 9)) {
          this.gorev = this.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET;
          this.gorevSure = 0;
        }
        return h.copy(this.konum);
      }

      /* ---- emirle verilen görevler ---- */
      case GOREV.BEKLE: {
        if (this._takilmaNoktasi) return h.copy(this._takilmaNoktasi);
        return h.copy(this.bekleNoktasi ?? this.konum);
      }

      case GOREV.KORUMA: {
        if (this._takilmaNoktasi) {
          if (Math.hypot(this.konum.x - this._takilmaNoktasi.x,
            this.konum.z - this._takilmaNoktasi.z) > 0.8) return h.copy(this._takilmaNoktasi);
          this._takilmaNoktasi = null;
        }
        const o = baglam.oyuncu?.konum;
        if (!o) return h.copy(this.konum);
        const uzak = this.konum.distanceTo(o);
        if (uzak < 3.0) return h.copy(this.konum);
        const aci = Math.atan2(this.konum.x - o.x, this.konum.z - o.z);
        const yan = (this._korumaYani ??= Math.random() < 0.5 ? -0.5 : 0.5);
        return h.set(
          o.x + Math.sin(aci + yan) * 2.8, 0,
          o.z + Math.cos(aci + yan) * 2.8
        );
      }

      case GOREV.SIGINAK: {
        /* Sığınağa tek yol vardır: merdiven, çukur, çelik kapı. */
        const Y = siginakYolu(this._siginakNo ??= siginakSec(this.emirNoktasi ?? this.konum));
        if (!this.siginakIzni) { if (Math.hypot(Y[0].x - this.konum.x, Y[0].z - this.konum.z) > 2.1) return h.copy(Y[0]); this.siginakIzni = true; this._sgAdim = 1; }
        const son = Y.length - 1, q = h.copy(Y[Math.min(this._sgAdim, son)]);
        if (this._sgAdim >= son) { const i = (this._sgSira ??= Math.floor(Math.random() * 9)) % 9; const e = Y[son], d = Y[son - 1], ux = (e.x - d.x) / 2.9, uz = (e.z - d.z) / 2.9; q.set(e.x + ux * (i % 3) * 1.5 - uz * ((i / 3 | 0) - 1) * 1.6, 0, e.z + uz * (i % 3) * 1.5 + ux * ((i / 3 | 0) - 1) * 1.6); }
        else if (Math.hypot(q.x - this.konum.x, q.z - this.konum.z) < 0.9) this._sgAdim++;
        return q;
      }
      case GOREV.ORDU: return h.copy(this.emirNoktasi ?? this.konum);
      case GOREV.KONUMLAN: {
        if (this._takilmaNoktasi) {
          if (Math.hypot(this.konum.x - this._takilmaNoktasi.x,
            this.konum.z - this._takilmaNoktasi.z) > 0.8) return h.copy(this._takilmaNoktasi);
          this._takilmaNoktasi = null;
        }
        const varis = this.emirNoktasi ?? this.konum;
        const ara = this._rotaNoktasi(varis);
        if (ara) return h.copy(ara);
        return h.copy(varis);
      }

      case GOREV.SELAM:
        return h.copy(this.konum);

      default: {
        const n = this.nobetNoktasi ?? this.konum;
        return h.copy(n);
      }
    }
  }

  /** Araya duvar girdiyse boşa sıkmaz (saniyede üç kez bakılır). */
  _gorusVarMi() {
    const n = this.gorevSure; if (n >= (this._gorusZaman ?? 0) - 0.35 && n < (this._gorusZaman ?? 0)) return this._gorusSonuc; this._gorusZaman = n + 0.3;
    const a = this._gozV ??= new THREE.Vector3(), b = this._hedefV ??= new THREE.Vector3(); a.copy(this.konum); a.y += 1.5; b.copy(this.hedefDusman.konum); b.y += 1.2; return (this._gorusSonuc = this.dunya.gorusAcikMi(a, b));
  }

  _atesEtDusmana(dusman, baglam) {
    if (this.tur.silah === 'yok') return;
    const namlu = this._namluV ?? (this._namluV = new THREE.Vector3());
    if (this.namluNoktasi) this.namluNoktasi.getWorldPosition(namlu);
    else namlu.copy(this.konum).setY(this.konum.y + 1.45);
    ses.atis('tufek', namlu); this._geriTepme = 1;
    baglam.dostAtesi?.(this, namlu, dusman);

    const mesafe = this.konum.distanceTo(dusman.konum);
    const mesafeCezasi = kistir(1 - (mesafe / this.tur.menzil) * 0.5, 0.35, 1);
    const bastirmaCezasi = 1 - (this.bastirilma ?? 0) * 0.6;
    const yayinGucu = this.yayinEtkisi?.atesGucu ?? 1;
    /* Koşan hedefi vurmak zordur. */
    const hedefHizi = Math.hypot(dusman.hiz?.x ?? 0, dusman.hiz?.z ?? 0);
    const hareketCezasi = hedefHizi > 2.4 ? 0.74 : 1;
    const sans = kistir(0.46 * this.tur.isabet * mesafeCezasi
      * bastirmaCezasi * hareketCezasi * (this.tecrube ?? 1) * (this.itibarK ?? 1) * yayinGucu * (1 - (dusman.comelme ?? 0) * 0.45) * (this.yetenek ?? 1) * (1 - (this.yorgunluk ?? 0) * 0.42), 0.05, 0.95) * (this._ajan ? ((this._ajan.u === 'kas') === (dusman.tur?.ulke === 'kas') ? 0.12 : 1) : 1);
    /* Mermi düşmanı ıskalasa bile yakınından geçer: onu da bastırır. */
    if (Math.random() < 0.55) dusman.bastirmaUygula?.(rastgele(0.25, 0.7));
    if (Math.random() < sans) {
      const hasar = this.tur.hasar * rastgele(0.85, 1.2);
      const sonuc = dusman.hasarAl(hasar, Math.random() < 0.12 ? 'kafa' : 'govde', null, 'm416');
      if (sonuc?.oldurdu) baglam.dostOldurdu?.(this, dusman);
    }
  }

  yikim() {
    this.isimEtiketi.material.map?.dispose?.();
    this.isimEtiketi.material.dispose();
    super.yikim();
  }
}

const YUKARI = new THREE.Vector3(0, 1, 0);

/* ============================================================
   Sedye ekibi

   İki sıhhiyeci ve aralarında bir sedye. Hastaneden çıkar,
   yaralının yanına gider, sedyeye alır, hastaneye götürür.
   ============================================================ */
/** Noktaya en yakın sığınağın numarası. */
export function siginakSec(p) { let en = 1, u = 1e9; for (const no of [1, 2, 3]) { const y = siginakYolu(no)[0], d = (y.x - p.x) ** 2 + (y.z - p.z) ** 2; if (d < u) { u = d; en = no; } } return en; }

/** Sedye ekibinin gidebileceği en ileri nokta: çitin hemen önü. */
const SEDYE_SINIRI = -14;

class SedyeEkibi {
  constructor(birlik, yarali) {
    this.birlik = birlik;
    this.dunya = birlik.dunya;
    this.yarali = yarali;
    this.asama = 'gidis';
    this.sure = 0;
    this.bitti = false;

    const cikis = birlik.hastaneKapisi();
    this.sihhiyeciler = [];
    for (let i = 0; i < 2; i++) {
      const s = new Asker('sihhiyeci', this.dunya, {
        kimlik: askerKimligiUret({ rutbeAnahtari: 'er' })
      });
      s.ad = 'SIH. ' + s.kimlik.ad + ' ' + s.kimlik.soyad;
      s._etiketDurumu = null;
      s.gorev = GOREV.SIHHIYE;
      s.durumKodu = 'gorevde';
      s.dogur(new THREE.Vector3(
        cikis.x + (i === 0 ? -0.9 : 0.9), cikis.y, cikis.z
      ));
      s.dostIsareti.visible = false;
      this.sihhiyeciler.push(s);
    }

    this.sedye = this._sedyeModeli();
    this.sedye.visible = false;
    this.dunya.motor?.sahne.add(this.sedye);
    this.dunya.motor?.golge?.hareketli.add(this.sedye);

    /* Ekibin ortak konumu ve yönü. */
    this.merkez = cikis.clone();
    this.yon = 0;
  }

  _sedyeModeli() {
    const g = new THREE.Group();
    const bez = new THREE.MeshStandardMaterial({ color: 0x4e5540, roughness: 0.96 });
    const boru = new THREE.MeshStandardMaterial({ color: 0x9aa0a3, roughness: 0.42, metalness: 0.6 });
    for (const dx of [-0.32, 0.32]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.1, 7), boru);
      p.rotation.x = Math.PI / 2;
      p.position.set(dx, 0, 0);
      g.add(p);
    }
    const yuzey = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 1.75), bez);
    g.add(yuzey);
    // kızıl ay
    const isaret = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xa8302a, roughness: 0.85 }));
    isaret.position.set(0, 0.03, -0.7);
    g.add(isaret);
    g.traverse((n) => { if (n.isMesh) n.castShadow = true; });
    return g;
  }

  guncelle(dt, baglam) {
    if (this.bitti) return;
    this.sure += dt;

    const hastane = this.birlik.hastaneKapisi();
    let hedef;
    /* yaralıyı bir başkası sardıysa sedye boş döner */ if (this.asama === 'gidis' && this.yarali.durumKodu !== 'yarali') { this.asama = 'bos'; this._rota = null; } if (this.asama === 'bos' && this.merkez.distanceTo(hastane) < 2.6) { this.bitti = true; this.temizle(); return; }
    if (this.asama === 'gidis') hedef = this.yarali.konum;
    else if (this.asama === 'alma') hedef = this.merkez;
    else hedef = hastane;

    /* --- ekip merkezini hedefe yürüt --- */
    const uzak = Math.hypot(hedef.x - this.merkez.x, hedef.z - this.merkez.z);
    /* duvarın içinden değil, yoldan giderler */
    if (this._rotaAsama !== this.asama && uzak > 6) { this._rotaDene = (this._rotaDene ?? 0) - dt; if (this._rotaDene <= 0) { this._rotaDene = 0.7; const r = this.dunya.yolBul?.(this.merkez, hedef, { hucre: 3, pay: 30, enFazlaHucre: 12000 }); if (r?.length) { this._rota = r; this._rotaNo = 0; this._rotaAsama = this.asama; } } }
    let ara = hedef; if (this._rotaAsama === this.asama && this._rota) { while (this._rotaNo < this._rota.length && Math.hypot(this._rota[this._rotaNo].x - this.merkez.x, this._rota[this._rotaNo].z - this.merkez.z) < 1.2) this._rotaNo++; ara = this._rota[this._rotaNo] ?? hedef; }
    const adx = ara.x - this.merkez.x, adz = ara.z - this.merkez.z, au = Math.hypot(adx, adz) || 1, dx = adx / au * Math.max(uzak, 0.01), dz = adz / au * Math.max(uzak, 0.01);
    const hiz = this.asama === 'donus' ? 3.4 : 4.8;
    if (uzak > 0.4) {
      this.merkez.x += (dx / uzak) * hiz * dt;
      this.merkez.z += (dz / uzak) * hiz * dt;
      const hedefYon = Math.atan2(dx, dz);
      const fark = ((hedefYon - this.yon + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      this.yon += fark * Math.min(1, dt * 4);
    }
    this.merkez.y = yurumeZemini(this, this.merkez.x, this.merkez.y, this.merkez.z);

    /* --- iki sıhhiyeciyi sedyenin iki ucuna yerleştir --- */
    const ileriX = Math.sin(this.yon), ileriZ = Math.cos(this.yon);
    const tasiyor = this.asama === 'donus';
    for (let i = 0; i < 2; i++) {
      const s = this.sihhiyeciler[i];
      const isaret = i === 0 ? 1 : -1;
      if (tasiyor) {
        /* Taşırken biri önde biri arkada. */
        s.konum.set(
          this.merkez.x + ileriX * isaret * 1.05, 0,
          this.merkez.z + ileriZ * isaret * 1.05
        );
      } else {
        /* Yürürken yan yana. */
        s.konum.set(
          this.merkez.x + ileriZ * isaret * 0.8, 0,
          this.merkez.z - ileriX * isaret * 0.8
        );
      }
      s.konum.y = yurumeZemini(this, s.konum.x, s.konum.y, s.konum.z);
      s.kok.position.copy(s.konum);
      s.yaw = this.yon;
      s.kok.rotation.y = s.yaw;
      s.hiz.set(uzak > 0.4 ? ileriX * hiz : 0, 0, uzak > 0.4 ? ileriZ * hiz : 0);
      s.durum = uzak > 0.4 ? 'yaklasiyor' : 'bekliyor';
      s._bakisYaw = s.yaw;
      s._animasyon(dt, baglam.zaman ?? 0);
      /* Taşırken kollar aşağıda ve önde: sedye saplarını tutar. */
      if (tasiyor && s.kollar) {
        for (const yon of ['sol', 'sag']) {
          const k = s.kollar[yon];
          k.omuz.rotation.set(-0.42, 0, yon === 'sag' ? -0.1 : 0.1);
          k.dirsek.rotation.x = -0.2;
        }
      }
      s._etiketGorunurluk(baglam);
    }

    /* --- aşama geçişleri --- */
    if (this.asama === 'gidis' && this.merkez.distanceTo(this.yarali.konum) < 2.2) {
      this.asama = 'alma';
      this.sure = 0;
      this.merkez.copy(this.yarali.konum);
      this.merkez.y = yurumeZemini(this, this.merkez.x, this.merkez.y, this.merkez.z);
      this.yarali.sedyeyeAlindi();
    } else if (this.asama === 'alma') {
      if (this.sure > 1.9) {
        this.asama = 'donus';
        this.sure = 0;
        this.sedye.visible = true;
      }
    } else if (this.asama === 'donus' && this.merkez.distanceTo(hastane) < 2.6) {
      this._teslimEt();
      return;
    }

    /* --- sedye ve üzerindeki yaralı --- */
    if (this.asama === 'donus') {
      this.sedye.position.set(this.merkez.x, this.merkez.y + 0.82, this.merkez.z);
      this.sedye.rotation.y = this.yon;
      /* Yaralı sedyenin üstünde sırtüstü yatar. */
      const y = this.yarali;
      y.konum.set(this.merkez.x, this.merkez.y + 0.9, this.merkez.z);
      y.kok.position.copy(y.konum);
      const q = y._yaraliQ ?? (y._yaraliQ = new THREE.Quaternion());
      y.kok.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
      q.setFromAxisAngle(YUKARI, this.yon);
      y.kok.quaternion.premultiply(q);
      y.yaw = this.yon;
    }
  }

  _teslimEt() {
    const yatak = this.birlik.bosYatak();
    this.yarali.yaw = 0;
    this.yarali.hastaneyeYatir(yatak, rastgele(70, 130));
    if (!yatak) {
      /* Yatak yoksa hastane kapısının önünde tedavi görür. */
      const k = this.birlik.hastaneKapisi();
      this.yarali.konum.copy(k);
      this.yarali.kok.position.copy(k);
    }
    this.birlik.olaylar.hastaneyeGirdi?.(this.yarali);
    this.bitti = true;
    this.temizle();
  }

  temizle() {
    for (const s of this.sihhiyeciler) s.yikim();
    this.sihhiyeciler.length = 0;
    this.sedye.parent?.remove(this.sedye);
    this.sedye.traverse((n) => {
      n.geometry?.dispose?.();
      if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose?.());
      else n.material?.dispose?.();
    });
  }
}

/* ============================================================
   Birlik — dost askerleri kurar ve günceller
   ============================================================ */
export class Birlik {
  constructor(dunya, { adet = 8 } = {}) {
    this.dunya = dunya;
    this.askerler = [];
    this.adaylar = [];
    this.sedyeEkipleri = [];
    this.olaylar = {};
    this._adaySayaci = 4;
    this.akil = new HattinAkli(this);
    this._nobetNoktalari = [
      new THREE.Vector3(-46, 0, 8), new THREE.Vector3(-18, 0, 6),
      new THREE.Vector3(16, 0, 6), new THREE.Vector3(44, 0, 9),
      new THREE.Vector3(-62, 0, 12), new THREE.Vector3(62, 0, 12),
      new THREE.Vector3(-32, 0, 14), new THREE.Vector3(30, 0, 14),
      new THREE.Vector3(0, 0, 10), new THREE.Vector3(-8, 0, 18),
      new THREE.Vector3(8, 0, 18), new THREE.Vector3(-54, 0, 20)
    ];
    this._kur(adet);
  }

  /* ---------------- kurulum ---------------- */
  _kur(adet) {
    const d = this.dunya;
    const z = (x, zz) => d.yukseklik(x, zz);

    const nobetler = this._nobetNoktalari.slice(0, 11);
    const yollar = [
      [new THREE.Vector3(-30, 0, 30), new THREE.Vector3(10, 0, 26),
       new THREE.Vector3(34, 0, 36), new THREE.Vector3(2, 0, 44), new THREE.Vector3(-34, 0, 40)],
      [new THREE.Vector3(26, 0, 52), new THREE.Vector3(52, 0, 44),
       new THREE.Vector3(48, 0, 24), new THREE.Vector3(22, 0, 32)]
    ];

    const turler = ['er', 'er', 'onbasi', 'makineli', 'nisanci', 'er', 'er', 'onbasi', 'er', 'er', 'makineli', 'er', 'onbasi', 'er', 'nisanci', 'er', 'er', 'onbasi'];
    for (let i = 0; i < adet; i++) {
      const tur = turler[i % turler.length];
      const nobetci = i < nobetler.length;
      const nobet = nobetci ? nobetler[i].clone() : null;
      const yol = nobetci
        ? [nobet.clone(),
          new THREE.Vector3(nobet.x + rastgele(-4, 4), 0, nobet.z + rastgele(-4, 4)),
          new THREE.Vector3(nobet.x + rastgele(-5, 5), 0, nobet.z + rastgele(-5, 5)),
          new THREE.Vector3(nobet.x + rastgele(-3, 3), 0, nobet.z + rastgele(-3, 3))]
          .map((p) => new THREE.Vector3(p.x, z(p.x, p.z), p.z))
        : yollar[(i - nobetler.length) % yollar.length]
          .map((p) => new THREE.Vector3(p.x, z(p.x, p.z), p.z));
      if (nobet) nobet.y = z(nobet.x, nobet.z);

      /* Makineli ve keskin nişancı daha kıdemli olur. */
      const rutbeAnahtari = tur === 'nisanci' ? 'uzmanCvs'
        : (tur === 'makineli' ? 'cavus' : (tur === 'onbasi' ? 'onbasi' : null));
      const a = new Asker(tur, d, {
        nobetNoktasi: nobet, devriyeYolu: yol,
        kimlik: askerKimligiUret({ rutbeAnahtari })
      });
      a.dogur(nobet ?? yol[0]);
      this.askerler.push(a);
    }
  }

  /* ---------------- kışla ve hastane bağlantıları ---------------- */
  get tesisler() { return this.dunya.tesisler ?? null; }
  hastaneKapisi() {
    return this.tesisler?.hastaneKapisi
      ?? new THREE.Vector3(30, this.dunya.yukseklik(30, 110), 110);
  }
  bosYatak() { return this.tesisler?.bosYatak?.() ?? null; }

  /* ============================================================
     Aday askerler — kışla kapısından çıkıp sıraya dizilirler
     ============================================================ */
  _adayUret({ kapi = null, tur = null } = {}) {
    const t = this.tesisler;
    if (!t?.siraYeri || this.kirli) return null;

    /* Boş sıra yeri bul. */
    const dolu = new Set(this.adaylar.map((a) => a.siraNo));
    let siraNo = 0; while (dolu.has(siraNo)) siraNo++;      // sınır yok: arka sıralar uzar

    const turler = ['er', 'er', 'er', 'onbasi', 'makineli', 'nisanci'];
    tur ??= rastgeleSec(turler);
    /* Kışladan çıkan herkes erdir; üstü sahada kazanılır. */
    const aday = new Asker(tur, this.dunya, { aday: true, kimlik: askerKimligiUret({ rutbeAnahtari: 'er' }) });
    aday.siraNo = siraNo;
    aday.adayNoktasi = t.siraYeri(siraNo);
    /* Kapıya dönük dizilir (kapı -z yönünde). */
    aday.adayBakisi = Math.PI;
    aday.gorev = GOREV.KISLADAN_CIK;

    /* Kapının biraz içinden çıkar. */
    const okuldan = !!kapi; kapi ??= t.kislaKapisi;
    aday.dogur(new THREE.Vector3(
      kapi.x + rastgele(-0.7, 0.7), kapi.y, kapi.z - (okuldan ? 0 : 1.6)
    ));
    /* Kapıdan çıkıp yerine yürüsün: geçici olarak koşu görevi. */
    aday.gorev = GOREV.HATTA_KOS;
    aday.emirNoktasi = aday.adayNoktasi.clone();
    aday._adayYerlesiyor = true; if (okuldan) aday.rotaKur(aday.adayNoktasi, true);
    this.adaylar.push(aday);
    this.olaylar.adayGeldi?.(aday);
    return aday;
  }

  /** Hizmet süresi, kıyafet değişimi ve kendiliğinden terfi. */
  _sicilGuncelle(dt) {
    if ((this._sicT = (this._sicT ?? 0) + dt) < 1) return; const g = this._sicT; this._sicT = 0; this._terT = (this._terT ?? 25) - g;
    for (const a of this.askerler) { if (a.durumKodu === 'sehit') continue; a.sicil.sure += g; if (a._kilikT > 0 && (a._kilikT -= g) <= 0) a._kilikGiy(kilikSeviyesi(a.kimlik.rutbe)); }
    if (this._terT > 0) return; this._terT = 20; let en = null, u = 0;
    for (const a of this.askerler) { if (a.durumKodu !== 'gorevde' || !a.sicil) continue; const d = rutbeDurumu(a); if (!d.n || !d.uygun) continue; const f = d.p - d.n.p; if (a.sicil.sure - a.sicil.son > d.n.b * 1.5 && f >= u) { u = f; en = a; } }
    if (en) { en.rutbeVer(sonrakiRutbe(en)); this._terT = 45; this.olaylar.terfi?.(en, true); }
  }
  /** Oyuncunun terfi teklifi. Döner: { oldu, sebep } */
  terfiTeklif(a) {
    const d = rutbeDurumu(a); if (!d.n) return { oldu: false, sebep: d.sebep }; if (this.olaylar.takdir?.()) { a.rutbeVer(d.n); this.olaylar.terfi?.(a, false); return { oldu: true }; } if (d.bek || d.red) return { oldu: false, sebep: d.sebep };
    if (Math.random() < d.sans) { a.rutbeVer(d.n); this.olaylar.terfi?.(a, false); return { oldu: true }; }
    a.sicil.red = a.sicil.sure + 150; return { oldu: false, geri: true, sebep: d.eksik ? `Genelkurmay sicilini yetersiz buldu. ${d.eksik} puanı eksik.` : d.sebep };
  }
  baskinSicili() { for (const a of this.askerler) if (a.canli && a.durumKodu === 'gorevde') a.sicil.baskin++; }

  _adaylariGuncelle(dt, baglam) {
    const t = this.tesisler;
    if (!t) return;

    /* Yeni aday üretimi: sıra dolana kadar aralıklarla. */
    this._adaySayaci -= dt;
    if (this._adaySayaci <= 0) {
      /* İlk birkaç aday hızlı çıkar ki oyuncu kışlaya vardığında
         sıra boş olmasın; sonrakiler daha seyrek gelir. */
      /* Kışla sırayı üç kişinin altına düşürmez; gerisi okuldan mezun olur (modes/Okul.js). */
      this._adaySayaci = rastgele(4, 7);
      if (this.adaylar.length < 3) this._adayUret();
    }

    /* Kasaba işgal edilirken acemiler kışlaya kapanır: silahsız sayılırlar. */
    const kapali = !!baglam.kislaKapali, bg = kapali ? { ...baglam, dusmanlar: [] } : baglam;
    const kam = baglam.kamera?.position; this._adKare = (this._adKare ?? 0) + 1; let ai = 0;
    for (const aday of this.adaylar) {
      /* yerinde bekleyen uzak aday her karede hesaplanmaz: sıra uzasa da kare uzamaz */
      if (aday.gorev === GOREV.ADAY && !kapali && kam) { const m = aday.konum.distanceToSquared(kam), ara = m > 14400 ? 24 : m > 2500 ? 8 : m > 400 ? 2 : 1; aday._bdt = (aday._bdt ?? 0) + dt; if ((this._adKare + ai++) % ara) continue; aday.guncelle(Math.min(0.25, aday._bdt), bg); aday._bdt = 0; } else
      aday.guncelle(dt, bg); if (kapali) { aday.hedefDusman = null; aday.kok.visible = false; } else if (!aday.kok.visible && aday.canli) aday.kok.visible = true;
      /* Sıradaki aday tam noktasına otursun (kaymasın). */
      if (aday.gorev === GOREV.ADAY && aday.adayNoktasi
          && aday.konum.distanceToSquared(aday.adayNoktasi) > 0.04) {
        aday.konum.lerp(aday.adayNoktasi, Math.min(1, dt * 3));
        aday.konum.y = this.dunya.zemin(aday.konum.x, aday.konum.y, aday.konum.z);
        aday.kok.position.copy(aday.konum);
      }
    }
  }

  /** Oyuncunun yakınındaki aday asker. */
  yakindakiAday(konum, menzil = 4.0, uygun = null) {
    let enIyi = null, enIyiMesafe = menzil * menzil;
    for (const a of this.adaylar) {
      if (a.gorev !== GOREV.ADAY) continue;
      const dx = a.konum.x - konum.x, dz = a.konum.z - konum.z;
      const m = dx * dx + dz * dz;
      if (m < enIyiMesafe && (!uygun || uygun(a))) { enIyiMesafe = m; enIyi = a; }
    }
    return enIyi;
  }

  /**
   * Adayı orduya katar: sıradan çıkar, birliğe yazılır ve
   * koşarak sınır hattındaki boş nöbet yerine gider.
   */
  orduyaKat(aday) {
    const i = this.adaylar.indexOf(aday);
    if (i < 0) return false;
    this.adaylar.splice(i, 1);

    const nobet = this._bosNobetNoktasi();
    aday.durumKodu = 'gorevde';
    aday.siraNo = -1;
    aday.adayNoktasi = null;
    aday.adayBakisi = undefined;
    aday.nobetNoktasi = nobet.clone();
    aday.devriyeYolu = [
      nobet.clone(),
      new THREE.Vector3(nobet.x + rastgele(-4, 4), 0, nobet.z + rastgele(-4, 4)),
      new THREE.Vector3(nobet.x + rastgele(-5, 5), 0, nobet.z + rastgele(-5, 5))
    ].map((p) => new THREE.Vector3(p.x, this.dunya.yukseklik(p.x, p.z), p.z));
    aday.emirNoktasi = nobet.clone();
    aday.gorev = GOREV.HATTA_KOS;
    aday.gorevSure = 0;
    aday._adayYerlesiyor = false;
    aday._takilmaNoktasi = null;
    aday._takiliSure = 0;
    /* Kışladan sınıra 90 metre var: gerçek rota çıkar. */
    aday.rotaKur(nobet, true);   // tek seferlik olay: bütçeyi bekleme
    aday._etiketiTazele();

    this.askerler.push(aday);
    this.dunya.isinHedefleri?.push(aday.kok);
    this.olaylar.orduyaKatildi?.(aday);
    return true;
  }

  /** Sınır hattında en az askerin bulunduğu nöbet noktası. */
  _bosNobetNoktasi() {
    let enIyi = this._nobetNoktalari[0], enAz = Infinity;
    for (const n of this._nobetNoktalari) {
      let sayi = 0;
      for (const a of this.askerler) {
        if (!a.nobetNoktasi) continue;
        if (a.nobetNoktasi.distanceToSquared(n) < 36) sayi++;
      }
      if (sayi < enAz) { enAz = sayi; enIyi = n; }
    }
    const p = enIyi.clone();
    p.x += rastgele(-2.5, 2.5);
    p.z += rastgele(-2, 2);
    p.y = this.dunya.yukseklik(p.x, p.z);
    return p;
  }

  /* ============================================================
     Şehitlik, sıhhiye ve hastane
     ============================================================ */
  /** Yaralıyı en yakındaki sağlam arkadaşı sarar; sedye ancak kimse yoksa ya da ortalık durulunca gelir. */
  _sariciSec(dt, baglam) {
    this._sarT = (this._sarT ?? 0) - dt; if (this._sarT > 0) return; this._sarT = 0.7; const E = baglam?.dusmanlar ?? [];
    for (const y of this.askerler) {
      if (y.durumKodu !== 'yarali' || y._saran || (y._yaralanmaZamani ?? 0) < 1.6) continue; if (y._sarilamaz > 0) { y._sarilamaz -= 0.7; continue; } if (this.sedyeEkipleri.some((e) => e.yarali === y)) continue;
      if (E.some((d) => d.konum.distanceToSquared(y.konum) < 150)) continue; let en = null, u = 26 * 26;
      for (const a of this.askerler) { if (!a.canli || a.durumKodu !== 'gorevde' || a._yardim || a._selamAktif || a.siginakIzni || a.can < a.enFazlaCan * 0.45 || (a.bastirilma ?? 0) > 0.6) continue; const m = a.konum.distanceToSquared(y.konum); if (m < u) { u = m; en = a; } }
      if (en) { en._yardim = y; en._yardimT = en._yardimS = 0; y._saran = en; }
    }
  }
  _yaralilariYonet(dt, baglam) {
    this._sariciSec(dt, baglam);
    /* Sedye ekipleri */
    for (let i = this.sedyeEkipleri.length - 1; i >= 0; i--) {
      const e = this.sedyeEkipleri[i];
      e.guncelle(dt, baglam);
      if (e.bitti) this.sedyeEkipleri.splice(i, 1);
    }

    /* Sedye ekibi sınırın öte yanına geçmez. Orada düşeni yanındaki
       arkadaşı yerinde sarar, kendi ayağıyla döner; yanında kimse
       yoksa kan kaybından gider. */
    for (const a of this.askerler) {
      if (a.durumKodu !== 'yarali' || a.konum.z > SEDYE_SINIRI) continue;
      a._ilkYardim = (a._ilkYardim ?? 0) + dt; if (a._ilkYardim < 16) continue;
      const p = baglam?.oyuncu?.konum, yakin = this.askerler.some((q) => q !== a && q.canli && q.durumKodu === 'gorevde' && q.konum.distanceToSquared(a.konum) < 2600) || (p && p.distanceToSquared(a.konum) < 2600);
      if (yakin) { a._ilkYardim = 0; a.gorevaDon(); a.can = a.enFazlaCan * 0.4; a.yaraliDonus = true; } else if (a._ilkYardim > 55) { a._ilkYardim = 0; a.durumKodu = 'gorevde'; a.canli = true; a.sehitOl(a._yaralanmaYonu); }
    }

    /* Sıhhiye bekleyen yaralı var mı? Aynı anda en fazla iki
       ekip yola çıkar; aksi hâlde yoğun dalgalarda sahada
       onlarca sıhhiyeci birikirdi. */
    if (this.kirli) return; const sivil = baglam?.halk?.yaralilar?.find((s) => !s._saran && !this.sedyeEkipleri.some((e) => e.yarali === s)); if (this.sedyeEkipleri.length >= (sivil ? 3 : 2)) return;
    this._sihhiyeSayaci = (this._sihhiyeSayaci ?? 0) - dt;
    if (this._sihhiyeSayaci > 0) return;

    const yarali = this.askerler.find((a) => a.durumKodu === 'yarali' && !a._saran && (a._yaralanmaZamani ?? 0) > 5 && a.konum.z > SEDYE_SINIRI
      && !this.sedyeEkipleri.some((e) => e.yarali === a)) ?? (sivil && sivil._yt > 2 ? sivil : null);
    if (!yarali) return;
    this._sihhiyeSayaci = 6;
    const ekip = new SedyeEkibi(this, yarali);
    this.sedyeEkipleri.push(ekip);
    this.olaylar.sihhiyeYolda?.(yarali);
  }

  _tedavileriYonet(dt) {
    for (const a of this.askerler) {
      if (a.durumKodu !== 'tedavide') continue;
      if (a.tedaviKalan > 0) continue;
      a.gorevaDon(this.hastaneKapisi());
      a.emirNoktasi = this._bosNobetNoktasi();
      a.nobetNoktasi = a.emirNoktasi.clone();
      a.rotaKur(a.emirNoktasi);
      this.olaylar.tedaviBitti?.(a);
    }
  }

  /** Tedavi gören en yakın asker (hâl hatır sormak için). */
  yakindakiTedavidekiAsker(konum, menzil = 3.6, uygun = null) {
    let enIyi = null, enIyiMesafe = menzil * menzil;
    for (const a of this.askerler) {
      if (a.durumKodu !== 'tedavide') continue;
      const dx = a.konum.x - konum.x, dz = a.konum.z - konum.z;
      const m = dx * dx + dz * dz;
      if (m < enIyiMesafe && (!uygun || uygun(a))) { enIyiMesafe = m; enIyi = a; }
    }
    return enIyi;
  }

  /* ============================================================
     Güncelleme
     ============================================================ */
  guncelle(dt, baglam) {
    this._yayiniGuncelle(dt);
    this.akil.guncelle(dt, baglam.dusmanlar ?? []); if ((this._pes = (this._pes ?? 0) - dt) <= 0) { this._pes = 0.4; for (const d of baglam.dusmanlar ?? []) d._pesinde = 0; for (const a of this.askerler) if (a.hedefDusman) a.hedefDusman._pesinde = (a.hedefDusman._pesinde ?? 0) + 1; }
    /* bir askerin hatası bütün kareyi durdurmasın */
    for (const a of this.askerler) { a._birlik = this; try { a.guncelle(dt, baglam); } catch (e) { if (!a._hataYazildi) { a._hataYazildi = true; console.error('Asker güncellenemedi:', a.ad, a.durumKodu, e); } if (a.durumKodu === 'aracta') a.aractanAl(); } }
    this._adaylariGuncelle(dt, baglam); this._sicilGuncelle(dt);
    if (ayarlar.al('sehitSistemi') !== false) {
      this._yaralilariYonet(dt, baglam);
      this._tedavileriYonet(dt);
    }
  }

  /* ------------------------------------------------------------
     TELSİZ YAYINI
     Merkez sığınaktaki masadan verilen toplu emir. Birliğin
     ateş gücünü, siper kullanımını ve dayanıklılığını değiştirir;
     oyuncu sahada olmasa bile baskının sonucunu etkiler.
     ------------------------------------------------------------ */
  yayinEmriVer(emir) {
    this.yayinEmri = emir;
    this.yayinSuresi = 95;        // saniye: emir bu süre yürürlükte
    for (const a of this.askerler) {
      if (!a.sahadaMi) continue;
      a.yayinEtkisi = emir.etki;
      /* Emrin davranışa doğrudan yansıyan kısımları */
      if (emir.etki.cekil) this.emirVer(a, 'siginak');
      else if (emir.anahtar === 'sipereGec') a.bastirmaUygula?.(0.8);
      else if (emir.anahtar === 'atesSerbest') { a.bastirilma = 0; a._seriKalan = 6; }
      else if (emir.anahtar === 'kanatSar') {
        a.bastirilma = 0;
        if (Math.random() < 0.5 && a.nobetNoktasi) {
          const yon = Math.random() < 0.5 ? -1 : 1;
          a.emirNoktasi = a.nobetNoktasi.clone();
          a.emirNoktasi.x += yon * (16 + Math.random() * 14);
          a.rotaKur?.(a.emirNoktasi);
        }
      }
    }
  }

  /** Yayın süresi dolunca etki kalkar. */
  _yayiniGuncelle(dt) {
    if (!this.yayinEmri) return;
    this.yayinSuresi -= dt;
    if (this.yayinSuresi > 0) return;
    this.yayinEmri = null;
    for (const a of this.askerler) a.yayinEtkisi = null;
  }

  /** Bir isabetin sonucu: haber ver. Mermileri düşman gerçekten atar. */
  _sonuc(a, s) {
    if (!s.oldurdu) { if (s.hasar) this.olaylar.vuruldu?.(a); return; }
    if (s.sehit) this.olaylar.sehitDustu?.(a); else this.olaylar.agirYaralandi?.(a);
  }

  /* ============================================================
     Emirler
     ============================================================ */
  /**
   * Askere emir ver.
   * @param {Asker} asker
   * @param {string} anahtar siginak|koruma|konumlan|selam|kaliciSelam|selamBoz
   * @param {THREE.Vector3|null} nokta hedef nokta
   * @param {number|null} bakis konumlandırmada bakılacak yön (yaw)
   */
  emirVer(asker, anahtar, nokta = null, bakis = null) {
    if (!asker || asker.durumKodu !== 'gorevde') return false;
    if (!asker.canli) return false; komutBirak(asker);

    if (anahtar === 'selamBoz') return asker.selamiBoz();

    asker.hedefDusman = null;
    asker._takilmaNoktasi = null;
    asker._takiliSure = 0;
    asker._cagriBekliyor = false; asker.savunma = null; asker.orduG = null; asker.atesKes = false; asker.dinleniyor = false;
    asker.gorevSure = 0;

    switch (anahtar) {
      case 'siginak':
        asker.selamiBoz();
        asker.emir = GOREV.SIGINAK;
        asker.gorev = GOREV.SIGINAK;
        asker.emirNoktasi = (nokta ?? asker.konum).clone();
        asker._siginakNo = asker.siginakIzni ? asker._siginakNo : siginakSec(asker.emirNoktasi);
        asker.bekleNoktasi = null;
        break;
      case 'koruma':
        asker.selamiBoz();
        asker.emir = GOREV.KORUMA;
        asker.gorev = GOREV.KORUMA;
        asker.emirNoktasi = null;
        asker.bekleNoktasi = null;
        break;
      case 'konumlan':
        asker.selamiBoz();
        asker.emir = GOREV.KONUMLAN;
        asker.gorev = GOREV.KONUMLAN;
        asker.emirNoktasi = (nokta ?? asker.konum).clone();
        asker.emirBakisi = (bakis === null || bakis === undefined) ? undefined : bakis;
        asker.bekleNoktasi = null;
        asker.rotaKur(asker.emirNoktasi);
        break;
      case 'selam':
        asker._selamOncesi = asker.gorev;
        asker.gorev = GOREV.SELAM;
        asker.selamDur(false);
        break;
      case 'kaliciSelam':
        asker._selamOncesi = EMIR_GOREVLERI.has(asker.gorev) ? asker.gorev
          : (asker.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET);
        asker.gorev = GOREV.SELAM;
        asker.selamDur(true);
        break;
      default:
        return false;
    }
    asker.hiz.set(0, 0, 0);
    return true;
  }

  /** Emri kaldır, askeri günlük düzenine döndür. */
  emriKaldir(asker) {
    if (!asker) return; komutBirak(asker);
    asker.rotayiTemizle(); asker.orduG = null; asker.atesKes = false;
    asker.selamiBoz();
    asker.emir = null;
    asker.emirNoktasi = null;
    asker.emirBakisi = undefined;
    asker.bekleNoktasi = null;
    asker.gorev = asker.devriyeYolu ? GOREV.DEVRIYE : GOREV.NOBET;
    asker.gorevSure = 0;
  }

  /** Oyuncuya en yakın GÖREVDEKİ asker (menzil içindeyse). */
  yakindakiAsker(konum, menzil = 4.2, uygun = null) {
    let enIyi = null, enIyiMesafe = menzil * menzil;
    for (const a of this.askerler) {
      if (!a.canli || a.durumKodu !== 'gorevde') continue;
      const dx = a.konum.x - konum.x, dz = a.konum.z - konum.z;
      const m = dx * dx + dz * dz;
      if (m < enIyiMesafe && (!uygun || uygun(a))) { enIyiMesafe = m; enIyi = a; }
    }
    return enIyi;
  }

  /**
   * Telsizle çağır. Çatışmada olsa bile gelir; geldiğinde
   * komutanın karşısında selam durur.
   */
  yaninaCagir(asker, oyuncuKonumu = null) {
    if (!asker?.cagirilabilir) return false;
    asker.selamiBoz(); asker.orduG = null;
    asker.hedefDusman = null;
    asker.gorev = GOREV.YANINA;
    asker.gorevSure = 0;
    asker._cagriBekliyor = true;
    asker._gelisteSelam = true;        // varınca selam duracak
    asker.emir = GOREV.BEKLE;
    asker._takilmaNoktasi = null;
    asker._takiliSure = 0;
    asker.hiz.set(0, 0, 0);
    asker.rotayiTemizle();
    /* Uzaktaysa (kışlada, hastanede) rota çıkar. */
    if (oyuncuKonumu) asker.rotaKur(oyuncuKonumu);
    return true;
  }

  get yasayan() { return this.askerler.filter((a) => a.canli); }
  /** Telsizde listelenecek askerler: şehitler hariç. */
  get telsizListesi() {
    return this.askerler.filter((a) => a.durumKodu !== 'sehit');
  }
  get sehitSayisi() {
    return this.askerler.filter((a) => a.durumKodu === 'sehit').length;
  }

  /* ============================================================
     Harekât kaydı
     ============================================================ */
  durumuVer() {
    const yaz = (a) => ({
      t: a.turAnahtari,
      ad: a.ad,
      rut: a.kimlik?.rutbe?.anahtar ?? 'er',
      x: Math.round(a.konum.x * 100) / 100,
      y: Math.round(a.konum.y * 100) / 100,
      z: Math.round(a.konum.z * 100) / 100,
      r: Math.round(a.yaw * 1000) / 1000,
      c: Math.round(a.can),
      d: a.durumKodu === 'aracta' ? 'gorevde' : a.durumKodu,      // araçtaki asker kayıttan yaya döner
      g: a.gorev,
      e: a.emir ?? null, sc: a.sicil, kv: a.kilikSv, kt: a._kilikT > 0 ? Math.round(a._kilikT) : undefined,
      sel: a._selamAktif ? (a._selamKalici ? 2 : 1) : 0,
      ted: Math.round(a.tedaviKalan ?? 0),
      no: a.nobetNoktasi ? [a.nobetNoktasi.x, a.nobetNoktasi.z] : null,
      em: a.emirNoktasi ? [a.emirNoktasi.x, a.emirNoktasi.z] : null,
      eb: a.emirBakisi ?? null,
      cs: a._ceset ? 1 : undefined, mg: a.manga ?? 0, ks: a.kesim ?? null, ye: a.yetenek ?? 1, yo: Math.round(a.yorgunluk ?? 0)
    });
    return {
      s: 1,
      askerler: this.askerler.map(yaz),
      adaylar: this.adaylar.filter((a) => a.gorev === GOREV.ADAY).map((a) => ({
        ...yaz(a), sira: a.siraNo
      }))
    };
  }

  durumuYukle(k) {
    if (!k?.askerler?.length) return false;

    /* Eski askerlerin kökleri ışın hedefi listesinde kalmasın;
       sahneden silinmiş nesneye mermi çarpıyor gibi görünürdü. */
    const eskiKokler = new Set([
      ...this.askerler.map((a) => a.kok),
      ...this.adaylar.map((a) => a.kok)
    ]);
    const hedefler = this.dunya.isinHedefleri;
    if (Array.isArray(hedefler)) {
      for (let i = hedefler.length - 1; i >= 0; i--) {
        if (eskiKokler.has(hedefler[i])) hedefler.splice(i, 1);
      }
    }

    for (const a of this.askerler) a.yikim();
    this.askerler.length = 0;
    for (const a of this.adaylar) a.yikim();
    this.adaylar.length = 0;
    for (const e of this.sedyeEkipleri) e.temizle();
    this.sedyeEkipleri.length = 0;

    const kur = (v, aday) => {
      const tur = ASKER_TURLERI[v.t] ? v.t : 'er';
      const kimlik = askerKimligiUret({ rutbeAnahtari: v.rut });
      const a = new Asker(tur, this.dunya, { aday, kimlik });
      if (v.ad) { a.ad = v.ad; a.kimlik.tamAd = v.ad; askerAdiniAyirt(v.ad); }
      if (v.sc) a.sicil = { ...a.sicil, ...v.sc }; if (v.kv !== undefined && v.kt) { a._kilikGiy(v.kv); a._kilikT = v.kt; }
      a._etiketDurumu = null;
      const nokta = new THREE.Vector3(v.x, v.y, v.z);
      a.dogur(nokta);
      a.konum.set(v.x, v.y, v.z);
      a.kok.position.copy(a.konum);
      a.yaw = v.r ?? 0;
      a.hedefYaw = a.yaw;
      a.kok.rotation.y = a.yaw;
      if (v.no) {
        a.nobetNoktasi = new THREE.Vector3(v.no[0], this.dunya.yukseklik(v.no[0], v.no[1]), v.no[1]);
        a.devriyeYolu = [
          a.nobetNoktasi.clone(),
          new THREE.Vector3(a.nobetNoktasi.x + rastgele(-4, 4), 0, a.nobetNoktasi.z + rastgele(-4, 4)),
          new THREE.Vector3(a.nobetNoktasi.x + rastgele(-5, 5), 0, a.nobetNoktasi.z + rastgele(-5, 5))
        ].map((p) => new THREE.Vector3(p.x, this.dunya.yukseklik(p.x, p.z), p.z));
      }
      if (v.em) {
        a.emirNoktasi = new THREE.Vector3(v.em[0], this.dunya.yukseklik(v.em[0], v.em[1]), v.em[1]);
      }
      if (v.eb !== null && v.eb !== undefined) a.emirBakisi = v.eb;
      a.manga = v.mg || undefined; if (v.e === 'ordu') { v.e = a.emir = 'konumlan'; v.g = a.gorev = 'konumlan'; }
      a.kesim = v.ks ?? null; a.yetenek = v.ye ?? 1; a.yorgunluk = v.yo ?? 0;
      a.arac = null; a.durumKodu = v.d === 'aracta' ? 'gorevde' : v.d ?? 'gorevde';
      a.gorev = v.g ?? GOREV.NOBET;
      a.emir = v.e ?? null;
      a.can = Math.max(1, Math.min(v.c ?? a.enFazlaCan, a.enFazlaCan));
      a.tedaviKalan = v.ted ?? 0;

      /* Durum kodlarına göre canlılık ve duruş. */
      if (a.durumKodu === 'sehit') {
        a.canli = false;
        a.oldur(null, 'govde', 'dost');
        a.olumZamani = 6; if (v.cs) { a._ceset = true; a.kok.visible = false; }
      } else if (a.durumKodu === 'yarali' || a.durumKodu === 'tasiniyor') {
        /* Taşınma yarıda kalmış olabilir: yaralı olarak devam
           eder, sıhhiye yeniden gelir. */
        a.durumKodu = 'gorevde';
        a.agirYaralan(null, 'govde');
        a._yaralanmaZamani = 2;
      } else if (a.durumKodu === 'tedavide') {
        a.canli = false;
        const yatak = this.bosYatak();
        a.durumKodu = 'gorevde';
        a.hastaneyeYatir(yatak, Math.max(5, a.tedaviKalan || 40));
      } else {
        a.canli = true;
      }

      if (a.gorev === GOREV.SIGINAK && siginakAlani(v.x, v.z)) { a.siginakIzni = true; a._siginakNo = siginakAlani(v.x, v.z).no; a._sgAdim = 5; a.konum.y = v.y; } else siginaktanCikar(a);
      if (v.sel === 2) a.selamDur(true);
      else if (v.sel === 1) a.selamDur(false);

      a._etiketiTazele();
      return a;
    };

    for (const v of k.askerler) this.askerler.push(kur(v, false));
    for (const v of (k.adaylar ?? [])) {
      const a = kur(v, true);
      a.durumKodu = 'aday';
      a.gorev = GOREV.ADAY;
      a.siraNo = v.sira ?? 0;
      const t = this.tesisler;
      a.adayNoktasi = t?.siraYeri?.(a.siraNo) ?? a.konum.clone();
      a.adayBakisi = Math.PI;
      a._etiketiTazele();
      this.adaylar.push(a);
    }

    for (const a of this.askerler) this.dunya.isinHedefleri?.push(a.kok);
    return true;
  }

  temizle() {
    for (const a of this.askerler) a.yikim();
    this.askerler.length = 0;
    for (const a of this.adaylar) a.yikim();
    this.adaylar.length = 0;
    for (const e of this.sedyeEkipleri) e.temizle();
    this.sedyeEkipleri.length = 0;
  }
}

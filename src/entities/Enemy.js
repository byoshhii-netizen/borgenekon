/* ============================================================
   BORGENEKON — düşman (terörist sızma unsuru)
   Prosedürel insan modeli, çeşitlenen görünüm, can barı,
   isabet bölgeleri ve durum tabanlı yapay zekâ.
   ============================================================ */

import { GORUS } from '../core/Ortam.js';
import { kurtar as kurtarma, yaralanirMi, kanSuresi } from './DusmanSihhiye.js';
import { yolla, kurtar, yurumeZemini } from './Yuruyus.js';
import { HILE } from '../core/HileDurumu.js';
import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { varliklar } from '../core/Assets.js';
import { kistir, karistir, yaklas, rastgele, rastgeleTam, rastgeleSec, isaretliRastgele, gauss } from '../core/Utils.js';
import { gecitX } from '../world/Terrain.js';
import { SIZMA_Z, SINIR_Z } from '../world/World.js';
import { ISKELET, TON_SAYISI, bedenGeometrisi, bedenMalzemesi, bedenleriBosalt } from './Beden.js';
import { firlatPozu } from './Pozlar.js';
import { canlandir, yuzCanlandir, yuzKemigi } from './Devinim.js';
import { Dusme, dusmeSifirla } from './Dusme.js';
import { askerSilahi, askerSilahMalzemesi } from './AskerSilahi.js';
import { siperBul, siperiBirak, hedefKisiSec } from './Taktik.js';
import { KAS_TURLERI } from './KasraqTurleri.js';

const hizDur = (d) => Math.hypot(d.hedefNokta.x - d.konum.x, d.hedefNokta.z - d.konum.z) < 1.6 || d.durumSuresi > 5;

/* Ölüm animasyonunda paylaşılan sabit eksen (ayırma yapmamak için). */
const OLUM_Y_EKSEN = new THREE.Vector3(0, 1, 0);
/* Ters kinematik ara değişkenleri: her karede yeniden yaratılmaz. */
const IK_D = new THREE.Vector3(), IK_B = new THREE.Vector3();
const IK_X = new THREE.Vector3(), IK_Y = new THREE.Vector3(), IK_Z = new THREE.Vector3();
const IK_M = new THREE.Matrix4(), IK_Q = new THREE.Quaternion();
const IK_E = new THREE.Quaternion(), IK_F = new THREE.Quaternion();
const ISIN_M = new THREE.Vector3();
const IKAZ_GEO = new THREE.SphereGeometry(0.02, 8, 6);
const CAN_BARI_GEO = new THREE.PlaneGeometry(0.66, 0.06);

function canBariMalzemesi(renk, elit) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uOran: { value: 1 }, uRenk: { value: new THREE.Color(renk) }, uElit: { value: elit ? 1 : 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uOran, uElit; uniform vec3 uRenk;
      void main(){
        vec2 p = (vUv - .5) * vec2(.66, .06), q = abs(p);
        vec4 c = vec4(0.);
        if (uElit > .5 && q.y > .024) c = vec4(.75, .48, .095, .7);
        if (q.x < .31 && q.y < .021) c = vec4(.004, .005, .006, .55);
        if (q.x < .29 && q.y < .012 && p.x + .29 < uOran * .58) c = vec4(uRenk, .9);
        if (c.a < .01) discard;
        gl_FragColor = c;
        #include <colorspace_fragment>
      }`
  });
}

/* ------------------------------------------------------------
   Düşman türleri — benzer ama birbirinden ayrışan tasarımlar
   ------------------------------------------------------------ */
export const DUSMAN_TURLERI = {
  sizici: {
    ad: 'SIZICI',
    can: 100, hiz: 3.5, odul: 150,
    atisAraligi: [1.1, 2.0], hasar: 9, menzil: 48, isabet: 1.0,
    renkler: { ust: '#4a4636', alt: '#3b3a2e', yelek: '#2f2c22', bas: '#6b6352' },
    baslik: 'bere', yelek: false, olcek: 1.0,
    silah: 'tufek'
  },
  kesif: {
    ad: 'KEŞİF ERİ',
    can: 78, hiz: 4.6, odul: 190,
    atisAraligi: [0.8, 1.5], hasar: 7, menzil: 38, isabet: 0.88,
    renkler: { ust: '#51503c', alt: '#38402f', yelek: '#2a2f22', bas: '#5f5a49' },
    baslik: 'poşu', yelek: false, olcek: 0.95,
    silah: 'tufek'
  },
  agirSilah: {
    ad: 'AĞIR SİLAHÇI',
    can: 185, hiz: 2.5, odul: 320,
    atisAraligi: [1.6, 2.6], hasar: 14, menzil: 58, isabet: 0.92,
    renkler: { ust: '#3d4038', alt: '#2f332c', yelek: '#1f2420', bas: '#4e4a40' },
    baslik: 'kask', yelek: true, olcek: 1.12,
    silah: 'makineli'
  },
  keskinNisanci: {
    ad: 'KESKİN NİŞANCI',
    can: 92, hiz: 2.9, odul: 380,
    atisAraligi: [2.6, 4.0], hasar: 32, menzil: 150, isabet: 1.35,
    renkler: { ust: '#46503a', alt: '#333a2b', yelek: '#272c20', bas: '#575344' },
    baslik: 'poşu', yelek: false, olcek: 1.0,
    silah: 'nisanci'
  },
  bombaci: {
    ad: 'BOMBACI',
    can: 130, hiz: 5.2, odul: 420,
    atisAraligi: [9, 9], hasar: 0, menzil: 3.2, isabet: 1,
    renkler: { ust: '#5a3f33', alt: '#3a2f27', yelek: '#6b2318', bas: '#5b4336' },
    baslik: 'bere', yelek: true, olcek: 1.05,
    silah: 'yok', intihar: true, patlamaHasar: 62, patlamaYaricap: 7.5
  },
  komutan: {
    ad: 'HÜCRE SORUMLUSU',
    can: 260, hiz: 3.2, odul: 760,
    atisAraligi: [1.0, 1.7], hasar: 13, menzil: 62, isabet: 1.18,
    renkler: { ust: '#2f3a30', alt: '#272b25', yelek: '#1a1f1b', bas: '#44483c' },
    baslik: 'kask', yelek: true, olcek: 1.08,
    silah: 'tufek', elit: true
  },
  /* ---- Volkarya düzenli ordusu: sızıcı değil, tabur tabur gelir ---- */
  piyade: {
    ad: 'VOLKARYA PİYADESİ', ordu: true,
    can: 128, hiz: 3.8, odul: 210,
    atisAraligi: [0.75, 1.35], hasar: 11, menzil: 64, isabet: 1.14,
    renkler: { ust: '#4a5a64', alt: '#36444d', yelek: '#232f37', bas: '#6b6352' },
    baslik: 'kask', yelek: true, olcek: 1.0, silah: 'vk9'
  },
  komando: {
    ad: 'DAĞ KOMANDOSU', ordu: true,
    can: 138, hiz: 5.1, odul: 330,
    atisAraligi: [0.5, 1.0], hasar: 9, menzil: 46, isabet: 1.2,
    renkler: { ust: '#6d7a80', alt: '#4e5b62', yelek: '#1f2a31', bas: '#5f5a49' },
    baslik: 'bere', yelek: true, olcek: 1.0, silah: 'vk3'
  },
  roketci: {
    ad: 'ROKETÇİ', ordu: true,
    can: 110, hiz: 3.0, odul: 420,
    atisAraligi: [4.8, 7.4], hasar: 44, menzil: 82, isabet: 1.0,
    renkler: { ust: '#4a5a64', alt: '#36444d', yelek: '#5a3a22', bas: '#5b4336' },
    baslik: 'kask', yelek: true, olcek: 1.04, silah: 'roketatar', roket: true
  },
  zirhli: {
    ad: 'ZIRHLI HÜCUM ERİ', ordu: true,
    can: 330, hiz: 2.5, odul: 560,
    atisAraligi: [0.7, 1.3], hasar: 13, menzil: 60, isabet: 1.02,
    renkler: { ust: '#26323a', alt: '#1f2a31', yelek: '#11181d', bas: '#44483c' },
    baslik: 'kask', yelek: true, olcek: 1.14, silah: 'vk60'
  },
  ...KAS_TURLERI,
  subay: {
    ad: 'VOLKARYA GENERALİ', ordu: true,
    can: 280, hiz: 3.2, odul: 2600,
    atisAraligi: [0.9, 1.5], hasar: 13, menzil: 52, isabet: 1.2,
    renkler: { ust: '#23414f', alt: '#1b323d', yelek: '#d9691e', bas: '#44483c' },
    baslik: 'bere', yelek: false, olcek: 1.05, silah: 'vk3', elit: true
  }
};

export const DURUM = {
  YAKLASIYOR: 'yaklasiyor',
  SIPERDE: 'siperde',
  ATES: 'ates',
  KOSUYOR: 'kosuyor',
  SALDIRI: 'saldiri',
  OLU: 'olu'
};

/* Yüz ve üniforma tonu: düşmanlar birbirine benzer ama aynı değil. */
const VARYANT_SAYISI = TON_SAYISI;
const TEN_TONLARI = ['#a87c5c', '#936a4c', '#b3896a'];
const DOST_TEN = ['#ae8261', '#b98d6b', '#9c7352', '#b48662', '#a67a59', '#8f6748'], SAC_RENK = ['#19130e', '#2b1d12', '#120e0b', '#3a2817', '#1f1711', '#241a12'];

/**
 * Türün hangi kıyafet kalıbı, başlık ve yüzle yontulacağı.
 * Aynı görünüm bir kez üretilir, bütün karakterler paylaşır.
 */
export function gorunumSec(tur, taraf, turAnahtari, varyant = 0) {
  if (tur.gorunum) { const { kalip, baslik, ozellik = '', desen = 'yok', yuz, ...renk } = tur.gorunum(varyant); return { kalip, baslik, ozellik, desen, yuz: /maske/.test(ozellik) ? [1, 4][varyant % 2] : yuz, renkler: { ...tur.renkler, ...renk } }; }
  let kalip, baslik = tur.baslik, ozellik = '', desen = 'tam', renkler_ = null;
  if (taraf === 'sivil') {
    desen = 'yok';
    kalip = { kadin: 'sivilKadin', cocuk: 'sivilCocuk', esnaf: 'sivilYelek', isci: 'sivilYelek' }[turAnahtari] ?? 'sivil';
    ozellik = turAnahtari === 'kadin' ? 'kadin' : turAnahtari === 'cocuk' ? 'cocuk' : '';
    if (baslik === 'bere' && turAnahtari !== 'isci') baslik = 'kasket';
  } else if (taraf === 'dost') {
    kalip = tur.silah === 'makineli' ? 'agir' : tur.yelek ? 'zirh' : 'hafif';
    if (baslik === 'bere') baslik = 'askerBere'; if (baslik === 'kask' && varyant % 3) ozellik = 'balistik';
  } else {
    kalip = tur.intihar ? 'bomba' : tur.silah === 'makineli' || tur.silah === 'vk60' ? 'agir' : tur.yelek ? 'zirh'
      : tur.silah === 'nisanci' ? 'hafif' : 'hucum';
    desen = tur.yelek ? 'tam' : 'alt';
    if (baslik === 'bere' && varyant % 2 === 0) ozellik = 'maske';
    if (baslik === 'kask' && !(tur.ordu && varyant % 3 === 0)) ozellik = varyant % 2 ? 'maske balistik' : 'maske';
    if (tur.ordu && baslik === 'bere') { baslik = 'askerBere'; ozellik = turAnahtari === 'komando' && varyant % 2 ? 'maske' : ''; renkler_ = turAnahtari === 'subay' ? '#d9691e' : '#15303d'; }
  }
  const renkler = { ...tur.renkler };
  let yuz = varyant % 6; if (/maske/.test(ozellik)) yuz = [1, 4][varyant % 2]; /* kapalı yüzde kalıp boşa çoğalmasın */ if (taraf === 'dusman' && !tur.ordu && !ozellik && varyant % 3 === 1) ozellik = 'atki';
  if (tur.kisi) {
    /* Adı olan sivil: yüz kartındaki tarif gövdeye de işlenir. */
    const k = tur.kisi, kadin = !!k.kadin;
    baslik = { kasket: 'kasket', onlukkep: 'kasket', bere: 'bere', esarp: 'basortu', fes: 'takke' }[k.baslik]
      ?? (kadin ? (k.cocuk || k.yasli || k.gozluk ? 'topuz' : 'uzunSac') : k.sacTip === 2 ? 'kel' : 'yok');
    if (kadin && !k.cocuk) kalip = 'sivilKadin';
    ozellik = [k.cocuk ? 'cocuk' : '', kadin ? 'kadin' : '', k.gozluk ? 'gozluk' : '', k.onluk || k.baslik === 'onlukkep' ? 'onluk' : ''].filter(Boolean).join(' ');
    yuz = k.sakal ? 2 : k.biyik ? 0 : 1;
    renkler.sac = k.yasli ? '#a8a39a' : (k.sac ?? '#19130e');
    renkler.bere = k.baslik === 'onlukkep' || k.baslik === 'fes' ? '#e6e2d8' : k.renk;
    renkler.ortu = k.renk;
    /* resmî görevli: kamuflaj ya da düz üniforma, bere */
    if (k.asker) { if (!kadin || k.asker === true || k.pantolon) kalip = 'hafif'; desen = k.asker === 'duz' ? 'yok' : 'tam'; baslik = k.bere ? 'askerBere' : baslik; renkler.bere = k.bere ?? renkler.bere; renkler.alt = k.alt ?? renkler.ust; }
  }
  if (turAnahtari === 'emekli' && !tur.kisi) renkler.sac = '#8d8780';
  if (taraf === 'dost') renkler.bere = tur.bere ?? (turAnahtari === 'sihhiyeci' ? '#5c1f26' : '#22324a');
  /* Tür renklerindeki 'bas' gri-yeşildi; yüzler ölü gibi duruyordu. */
  if (renkler_) renkler.bere = renkler_;
  if (taraf === 'dost' && !tur.kisi) { renkler.bas = DOST_TEN[varyant % 6]; renkler.sac = SAC_RENK[varyant % 6]; }
  if (taraf === 'dusman') renkler.bas = TEN_TONLARI[varyant % TEN_TONLARI.length];
  return { kalip, baslik, ozellik, desen, yuz: tur.yuz ?? yuz, renkler };
}

/** Oyunda görülebilecek bütün görünümler (yükleme ekranı ısıtması). */
export function butunGorunumler(haritalar) {
  const hepsi = new Map();
  for (const [taraf, harita] of haritalar) {
    for (const [ad, tur] of Object.entries(harita)) {
      for (let v = 0; v < VARYANT_SAYISI; v++) {
        const g = gorunumSec(tur, taraf, ad, v);
        hepsi.set(JSON.stringify(g), g);
      }
    }
  }
  return [...hepsi.values()];
}

/** Uzaktan yakına bütün ayrıntı düzeylerini yeni görünümle değiştirir. */
export function gorunumDegistir(k, tur, turAnahtari) {
  k.gorunum = gorunumSec(tur, k.taraf, turAnahtari, 0);
  k._lod = -1;
  k.beden.geometry = bedenGeometrisi(k.gorunum, 2);
}

/** Karakterlerin paylaştığı malzemeler: gölgelendirici ön ısıtması. */
export function karakterMalzemeleriniUret() {
  return [bedenMalzemesi(0), askerSilahMalzemesi()];
}

/**
 * Gerçek adam tek tek, eşit aralıkla sıkmaz: kısa seri, nefes, yeni seri.
 * Uzun vadede atılan mermi sayısı aynıdır.
 */
export function seriArasi(k, [a, b]) {
  const o = (a + b) / 2; if (o > 0.9 || k.tur.roket) return rastgele(a, b); const m = ['makineli', 'vk60', 'kasr'].includes(k.tur.silah);
  if ((k._sr = (k._sr ?? 0) - 1) > 0) { const s = m ? rastgele(0.085, 0.115) : rastgele(0.11, 0.17); k._srB = (k._srB ?? 0) + o - s; return s; }
  k._sr = m ? 4 + Math.floor(Math.random() * 6) : 1 + Math.floor(Math.random() * 4); const n = (k._srB ?? 0) + rastgele(a, b); k._srB = 0; return n * rastgele(0.8, 1.2);
}

/* ============================================================ */
export class Dusman {
  constructor(turAnahtari, dunya, { zorlukCarpan = 1, dalga = 1, turTanimi = null, taraf = 'dusman' } = {}) {
    this.turAnahtari = turAnahtari;
    this.taraf = taraf;
    this.tur = turTanimi ?? DUSMAN_TURLERI[turAnahtari] ?? DUSMAN_TURLERI.sizici;
    this.dunya = dunya;
    this.dalga = dalga;

    const z = ayarlar.zorluk;
    /* Can DALGA İLE ARTMAZ (bkz. zorluguAyarla). */
    this.enFazlaCan = this.tur.can * z.dusmanCan;
    this.can = this.enFazlaCan;
    this.canli = true;
    this.olumZamani = 0; this.yaraliD = false; this._kalkti = false; this._kalkis = 0; this._kurtar = this._saranD = null; this.donuk = 0;
    this.sizdi = false;

    this.konum = new THREE.Vector3();
    this.hiz = new THREE.Vector3();
    this.yaw = 0;
    this.hedefYaw = 0;
    this.durum = DURUM.YAKLASIYOR;
    this.durumSuresi = 0;
    this.atesSayaci = rastgele(0.6, 2.2);
    this.hedefNokta = new THREE.Vector3();
    this.siper = null;
    /* --- muharebe davranışı --- */
    this.bastirilma = 0;          // 0..1, ateş altında kalma
    this.sarjorKalan = 18 + Math.floor(Math.random() * 10);
    this.sarjorDegistiriyor = 0;  // saniye
    this.yurumeFazi = rastgele(0, 6.28);
    this.oyuncuyuGoruyor = false;
    this.sonGoruldu = 0;
    this.sasirma = 0;
    this.vuruldu = 0;
    this._canBariYon = new THREE.Vector3();
    this._canBariBakis = new THREE.Vector3();
    this._canBariRenk = new THREE.Color();

    this.hizCarpan = rastgele(0.92, 1.08);
    this.boyCarpan = this.tur.olcek * rastgele(0.96, 1.05);

    this._modelKur();
    this._canBariKur();
    this._kutularKur();
  }

  /* ------------------------------------------------------------
     Model
     ------------------------------------------------------------ */
  _modelKur() {
    const I = ISKELET;
    const varyant = rastgeleTam(0, VARYANT_SAYISI - 1);
    this.gorunum = gorunumSec(this.tur, this.taraf, this.turAnahtari, varyant);

    this.kok = new THREE.Group();
    this.kok.name = 'dusman-' + this.turAnahtari;

    /* --- iskelet ---
       Grupların adları ve hiyerarşisi eskisiyle aynı: animasyon,
       selam, sedye ve oturma kodu değişmeden çalışır.
       Gövde X'te aynalı: model +Z'ye bakarken "sağ" taraf gerçekten
       sağda olsun. Eskiden bütün askerler solaktı ve selamı sol
       elle veriyordu. */
    this.govde = new THREE.Group();
    this.govde.scale.x = -1;
    this.kok.add(this.govde);

    this.kafaGrup = new THREE.Group();
    this.kafaGrup.position.y = I.kafaY;
    this.govde.add(this.kafaGrup);

    this.kollar = {};
    this.bacaklar = {};
    for (const yon of ['sag', 'sol']) {
      const i = yon === 'sag' ? 1 : -1;
      const omuz = new THREE.Group();
      omuz.position.set(i * I.omuzX, I.omuzY, 0);
      const dirsek = new THREE.Group();
      dirsek.position.y = -I.ustKol;
      const el = new THREE.Group();
      el.position.y = -I.altKol;
      dirsek.add(el); omuz.add(dirsek); this.govde.add(omuz);
      this.kollar[yon] = { omuz, dirsek, el };

      const kalca = new THREE.Group();
      kalca.position.set(i * I.kalcaX, I.kalcaY, 0);
      const diz = new THREE.Group();
      diz.position.y = -I.ustBacak;
      kalca.add(diz); this.govde.add(kalca);
      this.bacaklar[yon] = { kalca, diz };
    }

    /* --- beden: tek kaplama ağ --- */
    const { sag, sol } = this.kollar, bs = this.bacaklar;
    this.beden = new THREE.SkinnedMesh(bedenGeometrisi(this.gorunum, 2), bedenMalzemesi(varyant));
    this.beden.castShadow = this.beden.receiveShadow = true;
    this.beden.boundingSphere = this.beden.geometry.boundingSphere;
    this.beden.boundingBox = this.beden.geometry.boundingBox;
    this.govde.add(this.beden);
    this.kok.updateMatrixWorld(true);
    this.beden.bind(new THREE.Skeleton([
      this.govde, this.kafaGrup, sag.omuz, sag.dirsek, sag.el, sol.omuz, sol.dirsek, sol.el,
      bs.sag.kalca, bs.sag.diz, bs.sol.kalca, bs.sol.diz, this._yuzKemik = yuzKemigi()
    ])); this._yuzKemik.matrixWorld.elements[0] = 0; /* ters matris birimken alındı; bundan sonra yalnız veri */
    this._lod = 2;

    /* --- silah: gövdeye bağlı, eller IK ile kavrar --- */
    if (this.tur.silah !== 'yok') {
      const h = askerSilahi(this.tur.silah, this.taraf === 'dost');
      this.silahTasiyici = new THREE.Group();
      this.silahTasiyici.add(h.silah);
      this.govde.add(this.silahTasiyici);
      this.silahNesnesi = h.silah;
      this._silahAg = h.ag;
      this._tutusSag = h.tutusSag; this._tutusSol = h.tutusSol;
      this._elSag = h.elSag; this._elSol = h.elSol;
      this.namluNoktasi = h.namlu;
    }

    if (this.tur.intihar) {
      this.ikazIsigi = new THREE.Mesh(IKAZ_GEO, new THREE.MeshBasicMaterial({ color: 0xff2200 }));
      this.ikazIsigi.position.set(0.1, 1.36, 0.165);
      this.govde.add(this.ikazIsigi);
    }

    this._golgeAglar = this._silahAg ? [this.beden, this._silahAg] : [this.beden];
    this.kok.scale.setScalar(this.boyCarpan);
    this.dunya.motor?.sahne.add(this.kok);
    this.dunya.motor?.golge?.hareketli.add(this.kok);
  }

  /** Uzaklığa göre gövde ayrıntısı (yalnız geometri değişir). */
  _ayrintiSec(uzaklik2) {
    uzaklik2 *= GORUS.k * GORUS.k;
    const c = ayarlar.al('gorusMesafesi') < 400 ? 0.6 : 1;
    const lod = uzaklik2 < 40 && c === 1 && !ayarlar.sade ? 3 : uzaklik2 < 210 * c ? 0 : uzaklik2 < 1500 * c ? 1 : 2;
    if (lod === this._lod) return;
    this._lod = lod;
    this.beden.geometry = bedenGeometrisi(this.gorunum, lod); const g = this._silahAg; if (g?.userData.uzak) g.geometry = lod === 0 || lod === 3 ? g.userData.yakin : g.userData.uzak;
  }

  /**
   * İki kemikli ters kinematik. Hedef, gövde yerel uzayında
   * BİLEĞİN gideceği yerdir. Dirsek aşağı-dışa bakar; istenirse
   * el, silahın tutuş açısına oturtulur.
   */
  _koluHedefe(kolAdi, hedefYerel, elYonu = null, dirsekYonu = null) {
    const kol = this.kollar[kolAdi];
    if (!kol) return;
    const L1 = ISKELET.ustKol, L2 = ISKELET.altKol;
    const d = IK_D.copy(hedefYerel).sub(kol.omuz.position);
    let u = d.length();
    if (u < 1e-4) return;
    d.divideScalar(u);
    u = kistir(u, 0.1, L1 + L2 - 0.006);

    const cosA = kistir((L1 * L1 + u * u - L2 * L2) / (2 * L1 * u), -1, 1);
    const sinA = Math.sqrt(1 - cosA * cosA);
    /* dirseğin bakacağı yön, kola dik bileşeni */
    const b = dirsekYonu ? IK_B.copy(dirsekYonu) : IK_B.set(kolAdi === 'sag' ? 0.75 : -0.6, -1, -0.35);
    b.addScaledVector(d, -b.dot(d)).normalize();
    const y = IK_Y.copy(d).multiplyScalar(-cosA).addScaledVector(b, -sinA);
    const z = IK_Z.copy(b).negate();
    z.addScaledVector(y, -z.dot(y)).normalize();
    kol.omuz.quaternion.setFromRotationMatrix(IK_M.makeBasis(IK_X.crossVectors(y, z), y, z));
    const cosT = kistir((L1 * L1 + L2 * L2 - u * u) / (2 * L1 * L2), -1, 1);
    kol.dirsek.rotation.set(-(Math.PI - Math.acos(cosT)), 0, 0);
    if (elYonu) {
      IK_Q.copy(kol.omuz.quaternion).multiply(kol.dirsek.quaternion).invert();
      kol.el.quaternion.copy(IK_Q).multiply(elYonu);
    }
  }

  /* ------------------------------------------------------------
     Can barı
     ------------------------------------------------------------ */
  _canBariKur() {
    this.canBariGrup = new THREE.Group();
    this.canBariGrup.name = 'can-bari';
    this.canBariGrup.position.y = 2.05;

    /* Zemin, dolgu ve çerçeve tek dörtgende çizilir (3 çağrı → 1). */
    this.canBariMal = canBariMalzemesi(this.taraf === 'dost' ? 0x4fa36b : 0xd84a32, !!this.tur.elit);
    const ag = new THREE.Mesh(CAN_BARI_GEO, this.canBariMal);
    ag.renderOrder = 999;
    this.canBariGrup.add(ag);
    this.kok.add(this.canBariGrup);
    this.canBariGrup.traverse((n) => n.layers.set(1));
  }

  /* ------------------------------------------------------------
     İsabet kutuları
     ------------------------------------------------------------ */
  _kutularKur() {
    const b = this.boyCarpan;
    // yerel (model uzayı) kutular
    this.kutular = [
      { bolge: 'kafa', min: new THREE.Vector3(-0.12, 1.59, -0.13), max: new THREE.Vector3(0.12, 1.86, 0.13) },
      { bolge: 'govde', min: new THREE.Vector3(-0.25, 0.8, -0.18), max: new THREE.Vector3(0.25, 1.56, 0.19) },
      { bolge: 'kol', min: new THREE.Vector3(-0.38, 1.0, -0.16), max: new THREE.Vector3(0.38, 1.5, 0.16) },
      { bolge: 'bacak', min: new THREE.Vector3(-0.24, 0.0, -0.18), max: new THREE.Vector3(0.24, 0.86, 0.18) }
    ].map((k) => ({
      bolge: k.bolge,
      min: k.min,          // model uzayı (ölçek kök nesnede)
      max: k.max,
      kutu: new THREE.Box3()
    }));
    this._tersMatris = new THREE.Matrix4();
    this._yerelIsin = new THREE.Ray();
    this._kesisim = new THREE.Vector3();
    this._kapsulAlt = new THREE.Vector3();
    this._kapsulYon = new THREE.Vector3();
    this._kapsulNokta = new THREE.Vector3();
    this._isinNokta = new THREE.Vector3();
    this._kapsulFark = new THREE.Vector3();
  }

  /**
   * Işın kesişimi. Model uzayına çevirip kutularla test eder.
   * @returns {{nokta, normal, mesafe, bolge}|null}
   */
  isinKesisimi(isin, kaynak) {
    if (!this.canli) return null;
    // kaba küre testi
    const merkez = ISIN_M.copy(this.konum);
    merkez.y += 1.0 * this.boyCarpan;
    const kureR = 1.35 * this.boyCarpan;
    const fark = merkez.sub(isin.ray.origin);
    const izdusum = fark.dot(isin.ray.direction);
    if (izdusum < -kureR) return null;
    const dik2 = fark.lengthSq() - izdusum * izdusum;
    if (dik2 > kureR * kureR) return null;

    // model uzayına çevir
    this.kok.updateWorldMatrix(true, false);
    this._tersMatris.copy(this.kok.matrixWorld).invert();
    this._yerelIsin.copy(isin.ray).applyMatrix4(this._tersMatris);

    let enIyi = null;
    const siraliBolgeler = ['kafa', 'govde', 'kol', 'bacak'];
    for (const bolgeAdi of siraliBolgeler) {
      const k = this.kutular.find((x) => x.bolge === bolgeAdi);
      if (!k) continue;
      k.kutu.set(k.min, k.max);
      const nokta = this._yerelIsin.intersectBox(k.kutu, this._kesisim);
      if (!nokta) continue;
      const dunyaNokta = nokta.clone().applyMatrix4(this.kok.matrixWorld);
      const mesafe = dunyaNokta.distanceTo(isin.ray.origin);
      if (mesafe > isin.far) continue;
      if (!enIyi || mesafe < enIyi.mesafe - 0.08) {
        enIyi = {
          nokta: dunyaNokta,
          normal: isin.ray.direction.clone().negate(),
          mesafe, bolge: bolgeAdi
        };
      }
    }
    if (!enIyi) {
      const taban = this._kapsulAlt.set(
        this.konum.x,
        this.konum.y + 0.18 * this.boyCarpan,
        this.konum.z
      );
      const uzunluk = 1.52 * this.boyCarpan;
      const eksen = this._kapsulYon.set(0, uzunluk, 0);
      const kaynakVektor = this._kapsulFark.subVectors(isin.ray.origin, taban);
      const yon = isin.ray.direction;
      const b = yon.dot(eksen);
      const d = yon.dot(kaynakVektor);
      const e = eksen.dot(kaynakVektor);
      const payda = uzunluk * uzunluk - b * b;
      let segmentOrani = payda > 1e-8
        ? THREE.MathUtils.clamp((e - b * d) / payda, 0, 1)
        : THREE.MathUtils.clamp(e / (uzunluk * uzunluk), 0, 1);
      const segmentNoktasi = this._kapsulNokta.copy(taban).addScaledVector(eksen, segmentOrani);
      const isinMesafesi = Math.max(0, yon.dot(this._kapsulFark.copy(segmentNoktasi).sub(isin.ray.origin)));
      const isinNoktasi = this._isinNokta.copy(isin.ray.origin).addScaledVector(yon, isinMesafesi);
      const yaricap = 0.31 * this.boyCarpan;
      if (isinMesafesi <= isin.far && isinNoktasi.distanceToSquared(segmentNoktasi) <= yaricap * yaricap) {
        const yukseklik = segmentOrani * 1.52;
        enIyi = {
          nokta: isinNoktasi.clone(),
          normal: yon.clone().negate(),
          mesafe: isinMesafesi,
          bolge: yukseklik > 1.38 ? 'kafa' : yukseklik < 0.62 ? 'bacak' : 'govde'
        };
      }
    }
    return enIyi;
  }

  /* ------------------------------------------------------------
     Doğma / hasar / ölüm
     ------------------------------------------------------------ */
  dogur(konum) {
    this.konum.copy(konum);
    this.konum.y = yurumeZemini(this, konum.x, konum.y, konum.z);
    this.kok.position.copy(this.konum); this._gecen = null; this._yl = null; this.siginakIzni = false;
    this.canli = true; this._doz = 0; this._sinir = null; this._dusuyor = false;
    this.can = this.enFazlaCan;
    this.durum = DURUM.YAKLASIYOR;
    /* Havuzdan yeniden kullanılan düşmanda da sıfırlanmalı;
       yoksa bastırılma NaN'a düşüp bütün davranışı bozuyor. */
    this.bastirilma = 0;
    this.sarjorKalan = 18 + Math.floor(Math.random() * 10);
    this.sarjorDegistiriyor = 0;
    this._oncekiX = konum.x; this._oncekiZ = konum.z;
    this._kacinmaSure = 0; this._kacinmaYon = 1; this._takiliSure = 0;
    this._gorus = false; this._gorusSayac = 0;
    this._tikanma = 0; this._zorlaGecis = false; this._sonZ = konum.z; this._ilerlemeSayac = 0;
    this._cikisRota = null; this._yersiz = 0; this._denemeNo = 0; this._izX = undefined;
    this.nobet = null; this.yeniAlarm = false; this.sizmaz = false; this.olay = null; this._kusatmaHedefi = null;
    this.gecit = undefined; this.garnizon = null; this.gorevYeri = null; this.ustHedef = null; this.isgalci = false; this.geriCekil = this.uzakta = false; this._yuklen = 0; this.toplan = null; this._kisi = null; this.comelme = this.comelHedef = 0; this._yavas = 0; siperiBirak(this);
    this.kok.visible = true;
    this.kok.rotation.set(0, 0, 0);
    this.yaw = Math.PI;  // kuzeye (bizim tarafa) bakıyor
    this._hedefSec();
  }

  /* ------------------------------------------------------------
     Nöbet — senaryo düşmanı oyuncuyu fark edene kadar habersizdir.
     Dar bir alanda ağır ağır volta atar; önündekini görür,
     arkasındakini duymazsa görmez.
     ------------------------------------------------------------ */
  nobeteAl(gorus = 34) {
    this.nobet = {
      x: this.konum.x, z: this.konum.z, gorus,
      dur: rastgele(0.5, 4), fark: 0
    };
    this.yaw = this.hedefYaw = Math.random() * Math.PI * 2;
    this.hedefNokta.copy(this.konum);
  }

  /** Nöbet bozulur: bundan sonra olağan savaş davranışı. */
  alarmVer() {
    if (!this.nobet) return;
    this.nobet = null;
    this.yeniAlarm = true;
    this.durum = DURUM.YAKLASIYOR;
    this.durumSuresi = 0;
    this.atesSayaci = rastgele(0.5, 1.1);   // ilk mermi yüzünü dönünce
    this._hedefSec();
  }

  _ipYaw() { const g = this.dunya.depo.bayrakKonumu; return Math.atan2(g.x - this.konum.x, g.z - this.konum.z); }
  _nobetGuncelle(dt, oyuncu, mesafe, goruyor, gece) {
    const n = this.nobet;
    const o = oyuncu.konum;
    const m = mesafe || 1;
    const on = (Math.sin(this.yaw) * (o.x - this.konum.x)
              + Math.cos(this.yaw) * (o.z - this.konum.z)) / m;
    let gorus = n.gorus * (gece ? 0.58 : 1);
    if ((oyuncu.egilmeOrani ?? 0) > 0.5) gorus *= 0.62;
    if ((oyuncu.yatmaOrani ?? 0) > 0.5) gorus *= 0.5;
    const fark = goruyor && ((on > 0.34 && mesafe < gorus) || mesafe < 4.5);
    /* Yakındaki hemen, uzaktaki bir an sonra fark edilir. */
    n.fark = fark ? n.fark + dt * (1.1 + 2.4 * (1 - mesafe / gorus)) : Math.max(0, n.fark - dt * 0.7);
    if (n.fark > 0.75) { if (fark) this._alg = { f: 1.2, yer: o.clone(), t: 0, s: 0, u: 0, g: true, ara: 0, gor: 0.6 }; this.alarmVer(); return; }

    n.dur -= dt;
    const u = Math.hypot(this.hedefNokta.x - this.konum.x, this.hedefNokta.z - this.konum.z);
    if (n.dur <= 0 && u < 0.6) {
      n.dur = rastgele(3, 8);
      n.yuru = 6;
      const a = Math.random() * Math.PI * 2, r = rastgele(1.5, 4.5);
      this.hedefNokta.set(n.x + Math.sin(a) * r, this.konum.y, n.z + Math.cos(a) * r);
    }
    /* Duvara denk gelen hedefte ısrar etme. */
    n.yuru = (n.yuru ?? 0) - dt;
    if (n.yuru < 0) this.hedefNokta.copy(this.konum);
  }

  hasarAl(miktar, bolge = 'govde', yon = null, kaynakSilah = 'm416') {
    if (!this.canli) return { oldurdu: false, hasar: 0 };
    if (!Number.isFinite(miktar) || miktar <= 0) return { oldurdu: false, hasar: 0 };
    const uygulanan = Math.min(this.can, miktar);
    this.can = Math.max(0, this.can - uygulanan);
    this.vuruldu = 0.18;
    this.sasirma = Math.min(1, this.sasirma + 0.3);
    this.sonGoruldu = 0;
    if (this.nobet) this.alarmVer();

    // vurulunca: sipere kaç, kanat değiştir, bastırma ateşine geç
    if (this.can > 0) {
      const canOran = this.can / this.enFazlaCan;
      if (!this._akil && this.durum === DURUM.YAKLASIYOR && Math.random() < 0.62) this._sipereGit();
      // canı azaldıysa kanadı değiştirip dolanmaya çalışır
      if (canOran < 0.5 && Math.random() < 0.35) {
        this._kusatmaYon = -(this._kusatmaYon ?? 1);
        this._kusatmaAcisi = rastgele(0.6, 1.3) * this._kusatmaYon;
        this._kusatmaHedefi = null;
      }
      // bir sonraki atışını hızlandır (karşılık verir)
      this.atesSayaci = Math.min(this.atesSayaci, rastgele(0.15, 0.45));
    }

    if (this.can <= 0) {
      this.oldur(yon, bolge, kaynakSilah); if (yaralanirMi(this, bolge, kaynakSilah)) { this.yaraliD = true; this.yaraliT = 0; this._kan = kanSuresi(); if (this.silahTasiyici) this._silah0 = { p: this.silahTasiyici.position.clone(), r: this.silahTasiyici.rotation.clone() }; }
      return { oldurdu: true, hasar: uygulanan, bolge };
    }
    return { oldurdu: false, hasar: uygulanan, bolge };
  }

  oldur(yon = null, bolge = 'govde', kaynakSilah = 'm416') {
    if (!this.canli) return;
    this.canli = false; this.yaraliD = false; if (this._kurtar) { this._kurtar._saranD = null; this._kurtar = null; }
    this.durum = DURUM.OLU;
    this.olumZamani = 0;
    this.olumYonu = yon ? yon.clone() : new THREE.Vector3(0, 0, 1);
    this.olumBolgesi = bolge; this._olumKaynak = kaynakSilah; this._olumPoz = null; dusmeSifirla(this);
    this.canBariGrup.visible = false;
    this.hiz.set(0, 0, 0);
    // devrilme yönü
    this._devrilmeEksen = new THREE.Vector3(this.olumYonu.z, 0, -this.olumYonu.x).normalize();
    if (this._devrilmeEksen.lengthSq() < 0.01) this._devrilmeEksen.set(1, 0, 0);
    this._devrilmeHizi = rastgele(2.6, 4.2);
  }

  /* ------------------------------------------------------------
     Yapay zekâ
     ------------------------------------------------------------ */
  /**
   * Yürümek isteyip üç saniyedir yerinde sayıyorsa yerel kaçınma
   * yetmiyor demektir (yıkıntı içi, bina odası, duvar cebi):
   * dünyadan gerçek bir çıkış rotası istenir ve o izlenir.
   */
  _takilmayiIzle(dt, istek) {
    if (istek < 0.5 || this.durum === DURUM.ATES || this.durum === DURUM.SIPERDE) { this._izSayac = 0; this._izX = undefined; return; }
    this._izSayac = (this._izSayac ?? 0) + dt;
    if (this._izSayac < 1) return;
    this._izSayac = 0;
    const yol = Math.hypot(this.konum.x - (this._izX ?? 1e9), this.konum.z - (this._izZ ?? 1e9));
    this._izX = this.konum.x; this._izZ = this.konum.z;
    this._yersiz = yol < 0.7 ? (this._yersiz ?? 0) + 1 : Math.max(0, (this._yersiz ?? 0) - 1);
    if (this._yersiz < 3) return;
    this._yersiz = 0; this._denemeNo = (this._denemeNo ?? 0) + 1;
    if (this._yl) { this._yl.r = null; this._yl.b = 0; }
    /* Önce başka yöne; olmadıysa gövdenin sığdığı yakın yere; en son,
       oyuncu görmüyorken dışarıdaki en yakın açıklığa. */
    if (this._denemeNo % 3 === 1) { this._hedefSec(); this.hedefNokta.x += isaretliRastgele(10); }
    else if (this._denemeNo % 3 === 2) kurtar(this);
    else { const oy = this.dunya.motor?.kamera?.position; if (!oy || oy.distanceTo(this.konum) > 26) { const y = this.dunya.yolAgi.acikYer(this.konum.x, this.konum.z, 14, true); if (y) { this.konum.copy(y); this._gecen = null; this.hiz.set(0, 0, 0); } } this._hedefSec(); }
  }

  _hedefSec() {
    /* Kendi ülkesini koruyan birlik sınıra koşmaz: gördüğünü sarar,
       kimse kalmadıysa yerine döner. */
    const yer = this.garnizon ?? this.gorevYeri;      // baskıncı da belli bir yere gider (maden, konvoy, senaryo)
    if (yer) {
      const t = this._kisi?.konum; if (t && t.distanceTo(yer) < 95 && this.konum.distanceTo(t) < 120) { this._kusatmaPlani({ konum: t }); this.hedefNokta.copy(this._kusatmaHedefi); } else this.hedefNokta.copy(yer); return;
    }
    /* hattı geçen ya da savunma çözülünce: doğruca gönder */
    if (this.ustHedef && this.konum.z > SINIR_Z - 2 && !this._kusatmaHedefi) { this.hedefNokta.copy(this.ustHedef); return; }
    if (this.geriCekil) { /* önce geçidin ağzı, sonra yol boyunca kuzey */ const z = this.konum.z > -150 ? -170 : this.konum.z - 45; this.hedefNokta.set(this.konum.z > -150 ? this.konum.x * 0.7 : gecitX(z) + isaretliRastgele(5), 0, z); this.hedefNokta.y = yurumeZemini(this, this.hedefNokta.x, this.konum.y, z); return; }
    // sınırı geçme noktası, sonra sızma çizgisi
    if (this.konum.z < SINIR_Z - 2) {
      if (this.toplan && !this.toplan.bitti) this.hedefNokta.copy(this.toplan.yer);
      else this.dunya.gecisNoktasi(this.gecit ?? this.konum.x, this.hedefNokta);
    } else if (this._kusatmaHedefi) {
      this.hedefNokta.copy(this._kusatmaHedefi);
    } else {
      /* Dış gedikten giren de boş araziye koşmaz: önce üssün
         içine yönelir, sonra gerideki yola. */
      const ic = Math.abs(this.konum.x) > 52 && this.konum.z < 40;
      this.hedefNokta.set(
        (ic ? this.konum.x * 0.5 : this.konum.x) + isaretliRastgele(14),
        0, ic ? 34 + isaretliRastgele(8) : SIZMA_Z + 6
      );
      this.hedefNokta.y = yurumeZemini(this, this.hedefNokta.x, this.konum.y, this.hedefNokta.z);
    }
  }

  /**
   * Kuşatma: oyuncuya doğrudan yürümek yerine yandan dolan.
   * Her düşman kendi kanadını seçer, böylece grup açılır.
   */
  _kusatmaPlani(oyuncu) {
    /* HATA: yalnız _kusatmaYon'a bakılıyordu. Sınırı geçmeden
       yaralanan düşmanda yön atanmış ama mesafe atanmamış oluyor,
       konumu NaN'a düşüyor, görünmez ve vurulmaz hâle geliyordu:
       baskın o yüzden bir türlü bitmiyordu. */
    if (this._kusatmaMesafe === undefined) {
      this._kusatmaYon ??= Math.random() < 0.5 ? -1 : 1;
      this._kusatmaAcisi = rastgele(0.55, 1.25) * this._kusatmaYon;
      this._kusatmaMesafe = rastgele(14, 30);
    }
    const o = oyuncu.konum;
    const dx = this.konum.x - o.x, dz = this.konum.z - o.z;
    const m = Math.hypot(dx, dz) || 1;
    const a = Math.atan2(dx, dz) + this._kusatmaAcisi * 0.4;
    const hedefM = Math.max(this._kusatmaMesafe * 0.6, Math.min(m - 6, this._kusatmaMesafe));
    const h = this._kusatmaHedefi ?? (this._kusatmaHedefi = new THREE.Vector3());
    h.set(o.x + Math.sin(a) * hedefM, 0, o.z + Math.cos(a) * hedefM);
    h.y = yurumeZemini(this, h.x, this.konum.y, h.z);
    return h;
  }

  /**
   * Yakınından mermi geçti: asker bastırılır.
   * @param {number} siddet 0..1
   */
  bastirmaUygula(siddet, kaynak = null) {
    if (!this.canli) return;
    this.bastirilma = Math.min(1, this.bastirilma + siddet * 0.55);
    if (kaynak) this._sonBastiran = kaynak;
    if (this.nobet && siddet > 0.15) this.alarmVer();
    /* Ateş altında kalan asker açıktaysa derhal sipere atar. */
    if (!this._akil && this.bastirilma > 0.5 && this.durum !== DURUM.SIPERDE && Math.random() < 0.5) {
      this._sipereGit();
    }
  }

  _sipereGit() {
    /* Tehdide karşı gerçekten koruyan, boş bir siper; sürekli geri
       kaçıp ilerlemeyi unutmasın diye arama birkaç saniyede bir. */
    if (this._siperBekle > 0) return;
    this._siperBekle = rastgele(2.5, 5);
    const t = this._kisi?.konum; if (!t) return;
    const s = siperBul(this.dunya, this, t, { merkez: this.konum, azami: this.can < this.enFazlaCan * 0.4 ? 26 : 15, enAz: 8, zUst: this.konum.z < SINIR_Z - 1 ? SINIR_Z - 2 : 1e9, zAlt: this.konum.z > SINIR_Z ? SINIR_Z + 2 : -1e9 });
    if (s) {
      siperiBirak(this); this._siperim = s.siper; s.siper._sahip = this;
      this.siper = s.siper;
      this.hedefNokta.copy(s.yer);
      this.durum = DURUM.SIPERDE;
      this.durumSuresi = 0; this._siperKal = rastgele(2.4, 5);
    }
  }

  _gorusVar(oyuncu, dt) {
    const oyuncuKonum = oyuncu.konum;
    const mesafe = this.konum.distanceTo(oyuncuKonum);
    if (mesafe > this.tur.menzil * 1.5) { this._gorus = false; return false; }

    // pahalı test: saniyede ~6 kez
    this._gorusSayac = (this._gorusSayac ?? 0) - dt;
    if (this._gorusSayac > 0) return this._gorus ?? false;
    this._gorusSayac = rastgele(0.13, 0.2);

    const goz = this._gozNokta ?? (this._gozNokta = new THREE.Vector3());
    goz.copy(this.konum); goz.y += 1.55 * this.boyCarpan;
    const hedef = this._hedefGoz ?? (this._hedefGoz = new THREE.Vector3());
    hedef.copy(oyuncuKonum); hedef.y += (oyuncu.gozYuksekligi ?? 1.62) * 0.85;
    this._gorus = this.dunya.gorusAcikMi(goz, hedef);
    return this._gorus;
  }

  /**
   * Engele takılmayı çözer: ilerlemek isteyip ilerleyemiyorsa
   * bir süre yana kayar (engelin etrafından dolanır).
   */
  /** Bir yön gerçekten açık mı? Kısa mesafede görüş hattı testi. */
  _yonAcikMi(yonX, yonZ, mesafe = 2.6) {
    const a = this._bakA ?? (this._bakA = new THREE.Vector3());
    const b = this._bakB ?? (this._bakB = new THREE.Vector3());
    a.set(this.konum.x, this.konum.y + 0.9, this.konum.z);
    b.set(this.konum.x + yonX * mesafe, this.konum.y + 0.9, this.konum.z + yonZ * mesafe);
    return this.dunya.gorusAcikMi(a, b);
  }

  _engelKacinma(dt, hedefeYon) {
    const gercek = Math.hypot(this.konum.x - this._oncekiX, this.konum.z - this._oncekiZ) / Math.max(dt, 1e-4);
    const istenen = Math.hypot(this.hiz.x, this.hiz.z);
    this._oncekiX = this.konum.x; this._oncekiZ = this.konum.z;

    const sag = this._kacSag ?? (this._kacSag = new THREE.Vector3());

    if (this._kacinmaSure > 0) {
      this._kacinmaSure -= dt;
    } else if (istenen > 0.8 && gercek < istenen * 0.4) {
      this._takiliSure = (this._takiliSure ?? 0) + dt;
      if (this._takiliSure > 0.3) {
        /* Yazı tura atmak yerine İKİ YANI DA YOKLA; açık olanı seç.
           Eskiden rastgele seçtiği için duvar boyunca ileri geri
           sekip saçma yerlerde dolaşıyordu. */
        const solAcik = this._yonAcikMi(-hedefeYon.z, hedefeYon.x);
        const sagAcik = this._yonAcikMi(hedefeYon.z, -hedefeYon.x);
        if (solAcik && !sagAcik) this._kacinmaYon = 1;
        else if (sagAcik && !solAcik) this._kacinmaYon = -1;
        else if (!solAcik && !sagAcik) {
          /* iki yan da kapalı: geri çekil */
          this._kacinmaYon = this._kacinmaYon ?? 1;
          this._geriSure = 0.5;
        } else if (this._kacinmaYon === undefined || this._kacinmaSure <= 0) {
          this._kacinmaYon = Math.random() < 0.5 ? 1 : -1;
        }
        this._kacinmaSure = rastgele(1.1, 2.0);
        this._takiliSure = 0;
        this._uzunTakilma = (this._uzunTakilma ?? 0) + 1;
      }
    } else {
      this._takiliSure = Math.max(0, (this._takiliSure ?? 0) - dt * 2);
      this._uzunTakilma = Math.max(0, (this._uzunTakilma ?? 0) - dt * 0.4);
    }

    if (this._geriSure > 0) {
      this._geriSure -= dt;
      hedefeYon.multiplyScalar(-0.6);
      sag.set(-hedefeYon.z, 0, hedefeYon.x).multiplyScalar(this._kacinmaYon);
      hedefeYon.addScaledVector(sag, 1.0).normalize();
      return;
    }

    if (this._kacinmaSure > 0) {
      sag.set(-hedefeYon.z, 0, hedefeYon.x).multiplyScalar(this._kacinmaYon);
      hedefeYon.addScaledVector(sag, 1.45).normalize();
    }

    /* Son çare: arka arkaya 4 kez takıldıysa gerçekten sıkışmıştır.
       En yakın açık noktaya kaydır. */
    if ((this._uzunTakilma ?? 0) >= 4) {
      this._uzunTakilma = 0;
      this._sikismayiCoz();
    }
  }

  /** Sıkışan düşmanı çevresindeki en yakın açık noktaya taşır. */
  _sikismayiCoz() { if (kurtar(this)) { this._kacinmaSure = 0; this._takiliSure = 0; return true; } return false; }

  guncelle(dt, baglam) {
    if (this._rd && this.canli) dusmeSifirla(this);
    const { zaman } = baglam; if (this._dusuyor) return;

    if (!this.canli) {
      if (this._siperim) siperiBirak(this);
      if (this._kisi?.asker) { this._kisi.asker._nisanAlan = Math.max(0, (this._kisi.asker._nisanAlan ?? 1) - 1); this._kisi = null; }
      if (this.yaraliD) { this.yaraliT += dt; if (this.yaraliT > this._kan) this.sonNefes(); else { this.olumZamani = Math.min(this.olumZamani, 5); this._olumAnimasyonu(dt); this._kivran(dt); return; } }
      this._olumAnimasyonu(dt);
      return;
    }
    if (this._kalkis > 0) { this._kalkis -= dt; this._dogrul(); return; }
    if (this.donuk > 0) { this.donuk -= dt; this.atesEdiyor = false; return; }
    /* Hedef yalnız oyuncu değil: görüş hattındaki en tehlikeli asker */
    const oyuncu = this.nobet ? baglam.oyuncu : hedefKisiSec(this, dt, baglam);
    this._hedefKisi2 = oyuncu; this._siperBekle = (this._siperBekle ?? 0) - dt; this._yavas = Math.max(0, (this._yavas ?? 0) - dt);

    this.vuruldu = Math.max(0, this.vuruldu - dt);
    this.sasirma = Math.max(0, this.sasirma - dt * 0.6);
    this.durumSuresi += dt;
    /* Bastırma yavaş söner: ateş kesilince asker hemen
       toparlanmaz, birkaç saniye siperde kalır. */
    this.bastirilma = Math.max(0, this.bastirilma - dt * 0.33);
    if (this.sarjorDegistiriyor > 0) {
      this.sarjorDegistiriyor -= dt;
      if (this.sarjorDegistiriyor <= 0) {
        this.sarjorKalan = 18 + Math.floor(Math.random() * 12);
      }
    }
    const bastirilmis = this.bastirilma > 0.42;

    const oyuncuKonum = oyuncu.konum;
    const mesafe = this.konum.distanceTo(oyuncuKonum);
    this.oyuncuyuGoruyor = !oyuncu.hayal && this._gorusVar(oyuncu, dt) && !(HILE.gorunmez && oyuncu === baglam.oyuncu);
    if (this.nobet) {
      this._nobetGuncelle(dt, oyuncu, mesafe, this.oyuncuyuGoruyor,
        this.dunya.zaman?.karanlikMi);
      if (this.nobet) this.oyuncuyuGoruyor = false;
    }
    const nobette = !!this.nobet; if (this._halat && this._ipte) { /* gönderin dibinde, ipe asılı */ this.durum = DURUM.YAKLASIYOR; this.comelHedef = 0; this.atesEdiyor = false; this.hiz.set(0, 0, 0); this.yaw += Math.atan2(Math.sin(this._ipYaw() - this.yaw), Math.cos(this._ipYaw() - this.yaw)) * Math.min(1, dt * 6); this._animasyonLOD(dt, zaman, mesafe); this.kok.position.copy(this.konum); this.kok.rotation.y = this.yaw; this._canBariGuncelle(baglam, dt); return; }
    const akil = nobette || this.tur.intihar || this.tur.silah === 'yok' || this._kurtar || this.olay ? null : baglam.manga?.yonet(this, dt, oyuncu, mesafe) ?? null;

    /* ---- durum geçişleri ---- */
    const kurtariyor = !!this._kurtar && !nobette && kurtarma(this, dt);
    if (akil) { /* durumu manga aklı yazdı (MangaAkli.js) */
    } else if (nobette) {
      this.durum = DURUM.YAKLASIYOR;
    } else if (kurtariyor) {
      this.durum = DURUM.YAKLASIYOR; this.durumSuresi = 0;
    } else if (this.tur.intihar) {
      // bombacı: doğruca oyuncuya koşar
      this.durum = DURUM.SALDIRI;
      if (!oyuncu.bos) this.hedefNokta.copy(oyuncuKonum); else if (this.konum.distanceTo(this.hedefNokta) < 3.2 || !this._yurB) { this._yurB = true; this._hedefSec(); }
      if (mesafe < this.tur.menzil) {
        this._patla(baglam);
        return;
      }
    } else if (this.durum === DURUM.SIPERDE) {
      // siperden bastırma ateşi: görüş olmasa bile ara ara ateş eder
      if (this.oyuncuyuGoruyor && this.sarjorDegistiriyor <= 0) {
        this.atesSayaci -= dt;
        if (this.atesSayaci <= 0) {
          /* Siperden kısa seri: bastırılmışsa daha seyrek ve
             daha isabetsiz ateş eder — başını kaldıramıyor. */
          this.atesSayaci = rastgele(this.tur.atisAraligi[0], this.tur.atisAraligi[1])
            * (bastirilmis ? 1.6 : 0.75);
          this._atesEt(baglam, mesafe);
        }
      }
      /* Bastırılmışken siperden çıkmaz. */
      if (!bastirilmis && !(this.sarjorDegistiriyor > 0) && this.durumSuresi > (this._siperKal ?? 3)) {
        this.durum = DURUM.YAKLASIYOR;
        this.durumSuresi = 0;
        this._hedefSec();
      }
    } else if (this.oyuncuyuGoruyor && !this._zorlaGecis && mesafe < this.tur.menzil && this.durum !== DURUM.ATES) {
      if (Math.random() < 0.85) {
        this.durum = DURUM.ATES;
        this.durumSuresi = 0;
        /* Açıkta durup ateş etmek yerine önce sipere girer.
           Eskiden bu ihtimal %45'ti; askerler düzlükte dikilip
           birbiri ardına vuruluyordu. */
        if (Math.random() < 0.88) this._sipereGit();
      }
    } else if (this.durum === DURUM.ATES) {
      if (!this.oyuncuyuGoruyor || mesafe > this.tur.menzil * 1.2 || this.durumSuresi > rastgele(2.2, 4.5)) {
        this.durum = DURUM.YAKLASIYOR;
        this.durumSuresi = 0;
        this._hedefSec();
      }
    }

    if (akil) { if (this.toplan && !this.toplan.bitti) this.toplan.bitti = true; } else this._toplanmayiIsle(dt, baglam);
    /* çömelme: siperde eğilir, uzaktan ateşte diz çöker */
    this.comelHedef = akil ? akil.comel : nobette ? 0 : this.durum === DURUM.SIPERDE && hizDur(this) ? (bastirilmis || this.sarjorDegistiriyor > 0 || !this.oyuncuyuGoruyor ? 1 : 0.15) : this.durum === DURUM.ATES && mesafe > 24 && this.hizCarpan > 1 ? 0.85 : 0;

    /* ---- kuşatma: sınırı geçtiyse oyuncuyu yandan sar ---- */
    if (!akil && !nobette && !kurtariyor && !this.geriCekil && (this.garnizon || this.gorevYeri || this.konum.z > SINIR_Z - 1) && !this._zorlaGecis && this.tur.silah !== 'yok' && mesafe < 62) {
      this._kusatmaSayac = (this._kusatmaSayac ?? 0) - dt;
      if (this._kusatmaSayac <= 0) {
        this._kusatmaSayac = rastgele(1.2, 2.4);
        this._kusatmaPlani(oyuncu);
        if (this.durum === DURUM.YAKLASIYOR) this.hedefNokta.copy(this._kusatmaHedefi);
      }
    } else {
      this._kusatmaHedefi = null;
    }

    /* ---- hedef tazeleme ---- */
    if (!akil && !nobette && !kurtariyor && this.durum !== DURUM.SIPERDE && !this.toplan?.bekliyor && this.konum.distanceTo(this.hedefNokta) < 3.2) this._hedefSec();

    /* ---- ilerleme denetimi: tellerin arkasında takılıp kalmasın ---- */
    if (akil || this.toplan?.bekliyor) this._tikanma = 0;
    else if (!nobette && !this.garnizon && !this.geriCekil && this.konum.z < SINIR_Z - 1) {
      this._ilerlemeSayac = (this._ilerlemeSayac ?? 0) + dt;
      if (this._ilerlemeSayac > 1) {
        const kazanc = this.konum.z - (this._sonZ ?? this.konum.z);
        this._sonZ = this.konum.z;
        this._ilerlemeSayac = 0;
        if (kazanc < 0.35) this._tikanma = (this._tikanma ?? 0) + 1;
        else this._tikanma = 0;
      }
      // İki denetim aralığı boyunca ilerleyemiyorsa geçidi yeniden bul.
      if ((this._tikanma ?? 0) >= 2) {
        this.dunya.gecisNoktasi(this.gecit ?? this.konum.x, this.hedefNokta);
        this.durum = DURUM.YAKLASIYOR;
        this._zorlaGecis = true; if (this.toplan) this.toplan.bitti = true;
      }
      if (this._zorlaGecis && this.konum.z > SINIR_Z - 1.5) {
        this._zorlaGecis = false;
        this._tikanma = 0;
      }
    } else {
      this._tikanma = 0;
      this._zorlaGecis = false;
    }

    /* ---- hareket ---- */
    const hedefeYon = (this._hedefeYonV ?? (this._hedefeYonV = new THREE.Vector3()))
      .subVectors(yolla(this, this.hedefNokta, dt), this.konum);
    hedefeYon.y = 0;
    const hedefMesafe = hedefeYon.length();
    if (hedefMesafe > 0.001) hedefeYon.divideScalar(hedefMesafe);

    if (!nobette && !this._yl?.r) this._engelKacinma(dt, hedefeYon);

    /* --- birbirinden ayrışma ---
       Düşmanlar tek sıra hâlinde üst üste binip aynı noktaya
       yığılıyor, toplu hedef oluyorlardı. Yakındaki arkadaşını
       iten küçük bir kuvvet yayılmayı sağlar. */
    const komsular = baglam.dusmanlar;
    if (!nobette && komsular && komsular.length > 1) {
      this._ayrismaSayac = (this._ayrismaSayac ?? 0) - dt;
      if (this._ayrismaSayac <= 0) {
        this._ayrismaSayac = 0.25;
        const it = this._itmeV ?? (this._itmeV = new THREE.Vector3());
        it.set(0, 0, 0);
        let sayi = 0;
        for (const k of komsular) {
          if (k === this || !k.canli) continue;
          const dx = this.konum.x - k.konum.x, dz = this.konum.z - k.konum.z;
          const u2 = dx * dx + dz * dz;
          if (u2 > 6.25 || u2 < 1e-4) continue;    // 2.5 m
          const u = Math.sqrt(u2);
          it.x += dx / u * (2.5 - u);
          it.z += dz / u * (2.5 - u);
          if (++sayi >= 4) break;
        }
        this._ayrismaKuvvet = it.clone().multiplyScalar(0.55);
      }
      if (this._ayrismaKuvvet) {
        hedefeYon.x += this._ayrismaKuvvet.x;
        hedefeYon.z += this._ayrismaKuvvet.z;
        const u = Math.hypot(hedefeYon.x, hedefeYon.z);
        if (u > 0.001) { hedefeYon.x /= u; hedefeYon.z /= u; }
      }
    }

    let hizCarpani = 1;
    if (this.durum === DURUM.ATES) hizCarpani = this.comelHedef > 0.5 ? 0 : 0.22;
    if (this.durum === DURUM.SIPERDE) hizCarpani = hizDur(this) ? 0 : 1.25;
    if (this.durum === DURUM.SALDIRI) hizCarpani = 1.25;
    /* Ateş altındaki asker koşarak açığa çıkmaz; ya sipere
       atılır ya da sürünerek ilerler. */
    if (nobette) hizCarpani = hedefMesafe > 0.5 ? 0.3 : 0; if (akil) hizCarpani = akil.hiz;
    if (bastirilmis && !akil) hizCarpani *= this.durum === DURUM.SIPERDE ? 1 : 0.42;
    if (kurtariyor) { hizCarpani = this._kurtarT > 0 ? 0 : 1.2; this.comelHedef = this._kurtarT > 0 ? 1 : 0; if (this._kurtarT > 0) this.hedefYaw = Math.atan2(this._kurtar.konum.x - this.konum.x, this._kurtar.konum.z - this.konum.z); }
    if (this._yavas > 0) hizCarpani *= 0.38;       // tel örgüye takıldı
    if (this.toplan?.bekliyor && this.durum === DURUM.YAKLASIYOR) hizCarpani = 0;
    // dalga ilerledikçe hızlanma
    const dalgaHiz = 1 + Math.min(0.42, (this.dalga - 1) * 0.022);

    const hedefHiz = this.tur.hiz * this.hizCarpan * hizCarpani * dalgaHiz;
    this.hiz.x = yaklas(this.hiz.x, hedefeYon.x * hedefHiz, 6, dt);
    this.hiz.z = yaklas(this.hiz.z, hedefeYon.z * hedefHiz, 6, dt);

    // yan kaçınma (zikzak) — vurulmayı zorlaştırır
    if (!akil && !nobette && !kurtariyor && (this.durum === DURUM.SALDIRI || this.bastirilma > 0.25) && (this.durum === DURUM.YAKLASIYOR || this.durum === DURUM.SALDIRI)) {
      const zikzak = Math.sin(zaman * 1.9 + this.yurumeFazi * 3) * 0.9;
      const sag = (this._sagV ?? (this._sagV = new THREE.Vector3()))
        .set(-hedefeYon.z, 0, hedefeYon.x);
      this.hiz.addScaledVector(sag, zikzak * dt * 7);
    }

    const eskiX = this.konum.x, eskiZ = this.konum.z;
    this.konum.x += this.hiz.x * dt;
    this.konum.z += this.hiz.z * dt;
    /* Arazi değil ZEMİN: bina/karakol döşemesi, sığınak tabanı ve
       pist de hesaba katılır. Düşman eskiden binanın içinde arazi
       kotunda yürüdüğü için döşemenin içine gömülüyordu. */
    this.konum.y = yurumeZemini(this, this.konum.x, this.konum.y, this.konum.z);
    /* basamak payı: eşik, bordür ve alçak engeller düşmanı
       kilitlemesin (dostlarda zaten 0.55 kullanılıyordu) */
    this.dunya.carpismaCoz(this.konum, 0.42 * this.boyCarpan, 1.8 * this.boyCarpan, 0.55);
    /* Saldıran düşman üst kata çıkmaz: merdivene denk gelen damda
       korkuluğun ardında mahsur kalıyor ve baskın bitmiyordu. */
    if (this.konum.y > -30 && this.konum.y - this.dunya.yukseklik(this.konum.x, this.konum.z) > 1.4) {
      this.konum.x = eskiX; this.konum.z = eskiZ;
      this.konum.y = yurumeZemini(this, eskiX, this.konum.y - 0.6, eskiZ);
      this.hiz.set(0, 0, 0);
    }

    if (!nobette) this._takilmayiIzle(dt, hizCarpani);

    /* ---- sızma kontrolü ---- */
    if (!this.sizdi && !this.sizmaz && this.konum.z > SIZMA_Z) {
      this.sizdi = true;
      baglam.sizmaOldu?.(this);
    }

    /* ---- yön ---- */
    if (akil ? akil.yuz : this.durum === DURUM.ATES || this.durum === DURUM.SALDIRI) {
      this.hedefYaw = Math.atan2(oyuncuKonum.x - this.konum.x, oyuncuKonum.z - this.konum.z);
    } else if (Math.hypot(this.hiz.x, this.hiz.z) > 0.3) {
      this.hedefYaw = Math.atan2(this.hiz.x, this.hiz.z);
    }
    // açı farkını kısa yoldan kapat
    let fark = this.hedefYaw - this.yaw;
    while (fark > Math.PI) fark -= Math.PI * 2;
    while (fark < -Math.PI) fark += Math.PI * 2;
    this.yaw += fark * Math.min(1, dt * 7);

    /* ---- ateş ---- */
    if (akil ? akil.ates : this.durum === DURUM.ATES && this.oyuncuyuGoruyor && !this._zorlaGecis && this.tur.silah !== 'yok') {
      this.atesSayaci -= dt;
      if (this.atesSayaci <= 0) {
        this._atesEt(baglam, mesafe);
        this.atesSayaci = seriArasi(this, this.tur.atisAraligi) / (1 + Math.min(0.5, (this.dalga - 1) * 0.02));
      }
    }

    /* ---- bakış / nişan ---- */
    if (this.oyuncuyuGoruyor) {
      const d = this._bakisV ?? (this._bakisV = new THREE.Vector3());
      d.subVectors(oyuncuKonum, this.konum);
      this._bakisYaw = Math.atan2(d.x, d.z);
      const yatay = Math.hypot(d.x, d.z);
      this._bakisEgim = -Math.atan2((oyuncuKonum.y + 1.5) - (this.konum.y + 1.6), Math.max(yatay, 0.4));
      this._nisanEgim = this._bakisEgim;
    } else {
      this._bakisYaw = this.yaw;
      this._bakisEgim = 0;
      this._nisanEgim = 0;
    }

    /* ---- görünürlük ve gölge maliyeti ---- */
    this._lodSayac = (this._lodSayac ?? 0) - dt;
    if (this._lodSayac <= 0) {
      this._lodSayac = 0.25;
      const kam = baglam.kamera?.position;
      if (kam) {
        const d2 = this.konum.distanceToSquared(kam) * (GORUS.k < 1 ? 0.12 : 1);
        const golge = d2 < 2025;            // 45 m
        if (this._golgeAcik !== golge) {
          this._golgeAcik = golge;
          for (const n of this._golgeAglar) n.castShadow = golge;
        }
        const gorunur = d2 < (baglam.cizimMesafesi ?? 400) ** 2;
        if (this.kok.visible !== gorunur) this.kok.visible = gorunur;
        this._ayrintiSec(d2);
      }
    }

    /* ---- animasyon ---- */
    this._animasyonLOD(dt, zaman, baglam.kamera ? this.konum.distanceTo(baglam.kamera.position) : mesafe);

    /* ---- sahne güncelleme ---- */
    this.kok.position.copy(this.konum);
    this.kok.rotation.y = this.yaw;

    /* ---- can barı ---- */
    this._canBariGuncelle(baglam, dt);
  }

  /**
   * Baskın düzeni: gruplar geçidin önünde siper alıp birbirini
   * bekler, sonra birlikte yüklenir. Tek tek gelen hedef olmaz.
   */
  _toplanmayiIsle(dt, baglam) {
    const t = this.toplan; if (!t || t.bitti) return;
    const u = Math.hypot(t.yer.x - this.konum.x, t.yer.z - this.konum.z);
    if (u < 18 && (t.yakin = (t.yakin ?? 0) + dt) > 9 && !t.bekliyor) { t.bekliyor = true; t.sure = 0; }     // toplanma yeri kapalıysa bulunduğu yerde bekler
    if (u < 4 || t.bekliyor) {
      if (!t.bekliyor) { t.bekliyor = true; t.sure = 0; } t.sure += dt;
      let hazir = 0, yolda = 0; for (const d of baglam.dusmanlar ?? []) if (d.canli && d.toplan?.grup === t.grup) d.toplan.bekliyor ? hazir++ : yolda++;
      if (!yolda || hazir >= t.grup.gerek || t.sure > 13 || t.grup.yuklen) { t.grup.yuklen = true; t.bitti = true; t.bekliyor = false; this.durum = DURUM.YAKLASIYOR; this._hedefSec(); }
    }
  }

  _atesEt(baglam, mesafe) {
    const z = ayarlar.zorluk;
    const oyuncu = this._hedefKisi2 ?? baglam.oyuncu, asker = oyuncu.asker;
    if (this.tur.roket) {
      const n = new THREE.Vector3(); this.namluNoktasi ? this.namluNoktasi.getWorldPosition(n) : n.copy(this.konum).setY(this.konum.y + 1.5);
      const h = oyuncu.konum.clone(); h.y += 0.3; if (baglam.roketAt?.(this, n, h)) this._geriTepme = 1; return;
    }
    /* Şarjör: belli sayıda atıştan sonra siperde doldurur.
       Eskiden sonsuz mermiyle kesintisiz ateş ediyorlardı. */
    if (this.sarjorDegistiriyor > 0) return;
    if (--this.sarjorKalan <= 0) {
      this.sarjorDegistiriyor = rastgele(2.0, 3.2);
      if (!this._akil && this.durum !== DURUM.SIPERDE) this._sipereGit();
      ses.sarjor?.('cikar', this.konum);
      return;
    }

    // namlu alevi ve ses
    const namluDunya = new THREE.Vector3();
    if (this.namluNoktasi) this.namluNoktasi.getWorldPosition(namluDunya);
    else namluDunya.copy(this.konum).setY(this.konum.y + 1.4);
    ses.atis(/nisanci|kasdrg/.test(this.tur.silah) ? 'keskin' : /makineli|kasr$/.test(this.tur.silah) ? 'makineli' : 'agir', namluDunya);
    baglam.dusmanAtesi?.(this, namluDunya, asker ?? null);
    this._geriTepme = 1;

    // isabet olasılığı: zorluk × tür × mesafe × hareket
    const temel = z.dusmanIsabet * this.tur.isabet;
    const mesafeCezasi = kistir(1 - (mesafe / this.tur.menzil) * 0.55, 0.3, 1);
    const hareketCezasi = oyuncu.yatayHiz > 3 ? 0.72 : 1;
    const egilmeCezasi = oyuncu.egilmeOrani > 0.6 ? 0.78 : 1;
    // yere yatan oyuncu çok daha küçük hedef
    const yatmaCezasi = 1 - (oyuncu.yatmaOrani ?? 0) * 0.45;
    const dalgaBonus = 1 + Math.min(0.85, (this.dalga - 1) * 0.035);
    /* askerin yanından geçen her mermi onu biraz daha sindirir */
    if (asker) asker.bastirmaUygula?.(rastgele(0.10, 0.34));
    /* Ateş altındaki asker nişan alamaz. */
    const bastirmaCezasi = 1 - this.bastirilma * 0.62;
    const sans = kistir(temel * mesafeCezasi * hareketCezasi * egilmeCezasi
      * yatmaCezasi * dalgaBonus * bastirmaCezasi * (asker ? 0.62 : 1), 0.03, 0.95);

    if (Math.random() < sans && !HILE.kor) {
      const hasar = this.tur.hasar * z.dusmanHasar * rastgele(0.85, 1.18)
        * (1 + Math.min(0.9, (this.dalga - 1) * 0.04));
      oyuncu.hasarAl(hasar, this.konum.clone(), 'mermi');
    } else if (!asker) {
      // ıskalayan mermi sesi (yakından geçti)
      baglam.iskaladi?.(this);
    }
  }

  _patla(baglam) {
    const oyuncu = baglam.oyuncu;
    for (const a of baglam.askerler ?? []) { if (!a.canli || a.durumKodu !== 'gorevde') continue; const u = a.konum.distanceTo(this.konum), R = this.tur.patlamaYaricap ?? 7; if (u < R) a._vuran?.((this.tur.patlamaHasar ?? 55) * 1.5 * (1 - u / R) * ayarlar.zorluk.dusmanHasar * (a.korunuyor ? 0.5 : 1), this.konum, 'patlama'); }
    const mesafe = this.konum.distanceTo(oyuncu.konum);
    const yaricap = this.tur.patlamaYaricap ?? 7;
    if (mesafe < yaricap) {
      const dususe = 1 - kistir(mesafe / yaricap, 0, 1);
      const hasar = (this.tur.patlamaHasar ?? 55) * dususe * ayarlar.zorluk.dusmanHasar;
      oyuncu.hasarAl(hasar, this.konum.clone(), 'patlama');
      oyuncu.sarsintiEkle(1.6 * dususe);
    }
    ses.patlama(this.konum, 1.1);
    baglam.patlama?.(this.konum.clone(), yaricap);
    this.can = 0;
    this.oldur(new THREE.Vector3(0, 1, 0), 'govde', 'patlama');
    this.kok.visible = false;
  }

  _animasyon(dt, zaman) {
    /* Dost ve siviller kendi güncelleme döngüsünü kullanır;
       ayrıntı ve gölge seçimi hepsine uysun diye burada yapılır. */
    const kam = this.dunya.motor?.kamera;
    if (kam && (this._ayrintiKare = (this._ayrintiKare ?? rastgeleTam(0, 12)) + 1) % 12 === 0) {
      const u2 = this.konum.distanceToSquared(kam.position);
      this._ayrintiSec(u2);
      const golge = u2 < 2025;
      if (golge !== this._golgeAcik) {
        this._golgeAcik = golge;
        for (const n of this._golgeAglar) n.castShadow = golge;
      }
    }
    canlandir(this, dt, zaman);    if (this._halat && this._ipte) { const p = zaman * 3.4, H = (this._bmH ??= new THREE.Vector3()); for (const [k, i, f] of [['sag', 1, 0], ['sol', -1, Math.PI]]) this._koluHedefe(k, H.set(i * 0.05, 1.42 + 0.30 * Math.sin(p + f), 0.36)); } if (this._bombaK > 0) { this._bombaK -= dt; firlatPozu(this, 1 - Math.max(0, this._bombaK) / 0.95); } if (this._lod === 0 || this._lod === 3) yuzCanlandir(this, dt, kam);
  }

  _animasyonLOD(dt, zaman, mesafe) {
    if (!this.kok.visible) {
      this._animasyonBirikim = 0;
      return;
    }

    const aralik = mesafe > 100 ? 1 / 12 : mesafe > 42 ? 1 / 20 : 0;
    if (!aralik) {
      this._animasyonBirikim = 0;
      this._animasyon(dt, zaman);
      return;
    }

    this._animasyonBirikim = (this._animasyonBirikim ?? 0) + dt;
    if (this._animasyonBirikim >= aralik) {
      this._animasyon(this._animasyonBirikim, zaman);
      this._animasyonBirikim = 0;
    }
  }

  /**
   * Düşüş: tahta gibi devrilmek yerine dizler boşalır, gövde çöker,
   * sonra yere serilir. Dört ayrı düşüş vardır; patlama savurur.
   */
  _olumAnimasyonu(dt) {
    this._yuzKemik.matrixWorld.elements[0] = yaklas(this._yuzKemik.matrixWorld.elements[0], this.yaraliD || this.durumKodu === 'yarali' ? 0.5 : 0.93, 5, dt);
    this.olumZamani += dt;
    /* yakındaysa gerçek düşüş (Dusme.js); uzakta görülmeyen için hazır devrilme yeter */
    if (!this.yaraliD) {
      if (this._rd === undefined) { const kam = this.dunya.motor?.kamera?.position, u = kam ? kam.distanceToSquared(this.konum) : 0; this._rd = u < 14400 && this.kok.visible && !this._olumPoz?.uzak ? new Dusme(this) : null; if (this._rd && this.olumZamani > 3) for (let i = 0; i < 200 && !this._rd.adim(1 / 60); i++); }
      if (this._rd) { this._rd.adim(dt); if (this.olumZamani > 42) this.kok.position.y -= dt * 0.12; return; }
    }
    let P = this._olumPoz;
    if (!P) {
      const r = Math.random, pat = this._olumKaynak === 'patlama' || this._olumKaynak === 'hava', bas = this.olumBolgesi === 'kafa', kosu = kistir((this._yuruHiz ?? 0) / 3.4, 0, 1), y = this.olumYonu ?? OLUM_Y_EKSEN;
      /* diz: önce çöküş payı; sav: savrulma; bur: düşerken dönme; sure: yere varış */
      P = this._olumPoz = pat ? { diz: 0.15, sav: rastgele(1.6, 3.2), yuk: rastgele(0.7, 1.5), bur: isaretliRastgele(2.6), sure: 0.85 } : bas ? { diz: 0.9, sav: 0.1, yuk: 0, bur: isaretliRastgele(0.7), sure: 0.95 } : kosu > 0.5 ? { diz: 0.5, sav: 0.9 * kosu, yuk: 0, bur: isaretliRastgele(0.9), sure: 0.8 } : r() < 0.5 ? { diz: 0.8, sav: 0.15, yuk: 0, bur: isaretliRastgele(1.2), sure: 1.15 } : { diz: 0.3, sav: 0.45, yuk: 0, bur: isaretliRastgele(0.5), sure: 0.8 };
      P.x = y.x; P.z = y.z; P.son = [rastgele(-0.5, 0.15), rastgele(-0.9, 0.1), rastgele(0.1, 1.1), rastgele(0.1, 1.3), rastgele(-2.4, 0.6), rastgele(-2.2, 0.6), rastgele(-1.3, -0.1), rastgele(-1.3, -0.1), rastgele(0.1, 0.8), rastgele(0.1, 0.8), isaretliRastgele(0.8)]; P.yaw = this.yaw; P.s0 = 0;
    }
    const t = Math.min(1, this.olumZamani / P.sure), cok = kistir(this.olumZamani / (P.sure * 0.42), 0, 1) * P.diz * (1 - kistir((t - 0.45) / 0.5, 0, 1)), dev = kistir((t - P.diz * 0.24) / (1 - P.diz * 0.24), 0, 1), seker = t >= 1 ? Math.exp(-(this.olumZamani - P.sure) * 9) * Math.sin((this.olumZamani - P.sure) * 22) * 0.05 : 0;
    const aci = (Math.PI / 2) * (dev * dev * (1.25 - 0.25 * dev) - seker); this.yaw = P.yaw + P.bur * (1 - (1 - t) ** 2);
    /* savrulma: duvarın içine girmez */
    if (P.sav && t < 1) { const s = P.sav * (1 - (1 - t) ** 2), d = s - P.s0; P.s0 = s; this.konum.x += P.x * d; this.konum.z += P.z * d; this.dunya.carpismaCoz(this.konum, 0.4, 0.9, 0.3); this.konum.y = yurumeZemini(this, this.konum.x, this.konum.y, this.konum.z); }
    const eksen = this._devrilmeEksen ?? (this._devrilmeEksen = new THREE.Vector3(1, 0, 0)), yQ = this._olumQ ?? (this._olumQ = new THREE.Quaternion()); this.kok.quaternion.setFromAxisAngle(eksen, aci); yQ.setFromAxisAngle(OLUM_Y_EKSEN, this.yaw); this.kok.quaternion.premultiply(yQ);
    this.kok.position.copy(this.konum); if (P.yuk) this.kok.position.y += Math.sin(Math.min(1, t * 1.15) * Math.PI) * P.yuk * (t < 0.87 ? 1 : 0); this.kok.position.y += 0.13 * dev;
    /* eklemler gevşer, yerde rastgele bir duruşta kalır */
    if (this.olumZamani < P.sure + 0.6) {
      const k = Math.min(1, dt * 7), S = P.son, B = this.bacaklar, K = this.kollar, git = (n, h) => { n.rotation.x += (h - n.rotation.x) * k; };
      git(B.sol.kalca, cok ? -0.95 * cok : S[0]); git(B.sag.kalca, cok ? -0.75 * cok : S[1]); git(B.sol.diz, cok ? 2.12 * cok : S[2]); git(B.sag.diz, cok ? 1.98 * cok : S[3]); B.sol.kalca.rotation.z += (-S[8] * 0.6 * dev - B.sol.kalca.rotation.z) * k; B.sag.kalca.rotation.z += (S[9] * 0.6 * dev - B.sag.kalca.rotation.z) * k;
      git(K.sol.omuz, dev > 0.25 ? S[4] : -0.5); git(K.sag.omuz, dev > 0.25 ? S[5] : -0.3); git(K.sol.dirsek, S[6]); git(K.sag.dirsek, S[7]); K.sol.omuz.rotation.z += (-S[8] - K.sol.omuz.rotation.z) * k; K.sag.omuz.rotation.z += (S[9] - K.sag.omuz.rotation.z) * k; if (this.kafaGrup) { this.kafaGrup.rotation.y += (S[10] - this.kafaGrup.rotation.y) * k; git(this.kafaGrup, 0.35 - dev * 0.5); }
      this.govde.position.y += (-0.46 * cok - this.govde.position.y) * k; this.govde.rotation.x += (0.42 * cok - this.govde.rotation.x) * k;
      if (this.silahTasiyici) { const s = this.silahTasiyici; s.position.y += (0.55 - s.position.y) * k * 0.7; s.rotation.x += (0.9 - s.rotation.x) * k * 0.6; s.position.z += (0.5 - s.position.z) * k * 0.6; }
    }
    // yerin içine kayma (bir süre sonra)
    if (this.olumZamani > 42) { this.konum.y -= dt * 0.35; this.kok.position.copy(this.konum); }
  }

  _canBariGuncelle(baglam, dt = 0) {
    this._canBariSayac = (this._canBariSayac ?? 0) - dt;
    if (this._canBariSayac > 0) return;
    this._canBariSayac = 0.1;

    if (this.sohbette) { this.canBariGrup.visible = false; this._canBariSayac = 0; return; }
    const mod = ayarlar.al('dusmanCanBari');
    if (mod === 'kapali' || (this.taraf === 'dost' && this.can >= this.enFazlaCan)) { this.canBariGrup.visible = false; return; }

    const kamera = baglam.kamera;
    const mesafe = this.konum.distanceTo(kamera.position);
    let gorunur = mesafe < 110;

    if (mod === 'nisanda') {
      // yalnızca nişangâhın yakınındaysa
      const yon = this._canBariYon.subVectors(this.konum, kamera.position).normalize();
      const bakis = this._canBariBakis;
      kamera.getWorldDirection(bakis);
      gorunur = gorunur && yon.dot(bakis) > 0.985;
    }

    this.canBariGrup.visible = gorunur;
    if (!gorunur) return;

    const oran = kistir(this.can / this.enFazlaCan, 0, 1);
    this.canBariMal.uniforms.uOran.value = oran;
    // renk: yeşil -> sarı -> kırmızı
    const renk = this._canBariRenk;
    if (oran > 0.5) renk.setHSL(karistir(0.08, 0.33, (oran - 0.5) * 2) , 0.72, 0.48);
    else renk.setHSL(karistir(0.0, 0.08, oran * 2), 0.8, 0.46);
    this.canBariMal.uniforms.uRenk.value.copy(renk);

    // mesafeyle ölçekle (hep okunur kalsın)
    const olcek = kistir(mesafe / 30, 0.5, 2.1);
    this.canBariGrup.scale.setScalar(olcek / this.boyCarpan);
    this.canBariGrup.position.y = (2.0 + olcek * 0.06) / this.boyCarpan;

    // kameraya dön (billboard): ebeveynin yaw'ı iptal edilip
    // kameraya bakan açı uygulanır
    const kameraAci = Math.atan2(
      kamera.position.x - this.konum.x,
      kamera.position.z - this.konum.z
    );
    this.canBariGrup.rotation.y = kameraAci - this.yaw;
  }

  /** Yaralı: yerde döner, eli yarasında, bacağı çeker. */
  _kivran(dt) {
    if (this.olumZamani < 1.6 || !this.kok.visible) return; const t = this.yaraliT, k = Math.min(1, dt * 5), git = (n, h) => { n.rotation.x += (h - n.rotation.x) * k; }, s = Math.sin(t * 1.7), B = this.bacaklar, K = this.kollar;
    git(B.sol.kalca, -0.55 + s * 0.28); git(B.sol.diz, 1.05 + Math.sin(t * 1.3) * 0.35); git(B.sag.kalca, -0.12 + Math.sin(t * 0.9) * 0.10); git(B.sag.diz, 0.3); git(K.sag.omuz, -0.75); git(K.sag.dirsek, -1.9 + s * 0.06); git(K.sol.omuz, -0.35 + Math.sin(t * 1.1) * 0.3); git(K.sol.dirsek, -0.9); this.govde.rotation.z = s * 0.07;
  }
  /** Kan kaybından ya da yeni bir mermiyle ölür. */
  sonNefes() { if (!this.yaraliD) return; this.yaraliD = false; this.olumZamani = Math.max(this.olumZamani, 2.5); if (this._saranD) { this._saranD._kurtar = null; this._saranD = null; } }
  /** Arkadaşı sardı: yavaşça doğrulur, zayıf canla döner. */
  ayagaKaldir() {
    this.yaraliD = false; dusmeSifirla(this); this._kalkti = true; this.canli = true; this.can = this.enFazlaCan * 0.45; this.durum = DURUM.YAKLASIYOR; this.durumSuresi = 0; this.olumZamani = 0; this._olumPoz = null; this._kalkis = this._kalkisT = 1.5; this._kalkQ = (this._kalkQ ?? new THREE.Quaternion()).copy(this.kok.quaternion); this.canBariGrup.visible = !this._canBariKapali; this.hiz.set(0, 0, 0); this.govde.rotation.z = 0; if (this.silahTasiyici && this._silah0) { this.silahTasiyici.position.copy(this._silah0.p); this.silahTasiyici.rotation.copy(this._silah0.r); } this._hedefSec();
  }
  _dogrul() { const u = 1 - Math.max(0, this._kalkis) / this._kalkisT, e = u * u * (3 - 2 * u), q = (this._dikQ ??= new THREE.Quaternion()).setFromAxisAngle(OLUM_Y_EKSEN, this.yaw); this.kok.quaternion.copy(this._kalkQ).slerp(q, e); this.kok.position.copy(this.konum); this.kok.position.y += 0.13 * (1 - e); for (const t of ['sol', 'sag']) { this.bacaklar[t].kalca.rotation.x *= 0.94; this.bacaklar[t].diz.rotation.x *= 0.95; } if (this._kalkis <= 0) this.kok.rotation.set(0, this.yaw, 0); }

  temizlensinMi() {
    /* yerde yatan bir süre kalır; oyuncu uzaktaysa ya da hatta yer kalmadıysa erken kalkar */
    if (this.canli || this.yaraliD || this.olumZamani < 14) return false; if (this.olumZamani > 46) return true; const o = this.dunya.motor?.kamera?.position; return !!o && o.distanceToSquared(this.konum) > 3600;
  }

  /** Havuza alınırken: sahneden gizle, güncellemeyi durdur. */
  uykuyaAl() {
    dusmeSifirla(this); this._mermi = null; this._silahAlindi = false; this._akil = null; this._mng = null; this._sayT = false; this._halat = this._ipte = false; this._sancak = undefined;
    this.kok.visible = false;
    this.canBariGrup.visible = false;
    this.canli = false;
    this.sizdi = false;
    this.hiz.set(0, 0, 0);
  }

  /** Havuzdan çıkarken yeni dalganın zorluğuna uyarla. */
  zorluguAyarla(zorlukCarpan, dalga) {
    const z = ayarlar.zorluk;
    this.dalga = dalga;
    /* Can DALGA İLE ARTMAZ: ilk dalgadaki değerde kalır.
       Zorluk tırmanışı artık yalnızca sayı, isabet ve hasarla
       sağlanıyor — yoksa ileri dalgalarda düşmanlar şarjör
       boşaltsan bile ölmüyordu. */
    this.enFazlaCan = this.tur.can * z.dusmanCan;
    this.can = this.enFazlaCan;
    this.olumZamani = 0; this.yaraliD = false; this._kalkti = false; this._kalkis = 0; this._kurtar = this._saranD = null; this.donuk = 0;
    this.sizdi = false;
    this.vuruldu = 0;
    this.sasirma = 0;
    this.durumSuresi = 0;
    this.atesSayaci = rastgele(0.6, 2.2);
    this.siper = null;
    this._dusus = 0;
    this._olumEgim = 0;
    dusmeSifirla(this); if (this.kok) { this.kok.rotation.set(0, 0, 0); this.kok.scale.setScalar(this.boyCarpan); }
    this.canBariGrup.visible = true;
  }

  yikim() {
    this.kok.parent?.remove(this.kok);
    this.canBariMal.dispose();
    this.beden.skeleton.dispose();
  }
}

export function dusmanMalzemeleriniBosalt() { bedenleriBosalt(); }

export { DURUM as DUSMAN_DURUM };

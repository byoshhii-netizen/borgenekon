/* ============================================================
   BORGENEKON — silah denetleyicisi
   Ateş etme, şarjör değiştirme, nişan alma, geri tepme,
   saçılma, sallanma, çekme/kaldırma ve yakın dövüş animasyonu.
   ============================================================ */

import { delmeGucu } from './Ballistics.js';
import { SilahHissi } from './SilahHissi.js';
import { Yay } from '../entities/GovdeHissi.js';
import { ATIS_SURE, atisKoluAl, atisKoluYaz } from './AtisKolu.js';
import { sapanEkrani } from './RoketModel.js';
import { RevolverOyunu, revolverPozu } from './Revolver.js';
import { icecekCiz, kadehiKaldir, kadehiFirlat, FIRLAT } from './Icecek.js';
import { PaketOyunu } from './Paket.js';
import { AN, Degisim, degisimPozu, kosuPozu } from './Degisim.js';
import { HILE } from '../core/HileDurumu.js';
import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { SOL_HALKA, SOL_UZAK } from './PatlayiciModel.js';
import { silahiHesapla, ATIS_MODU, bolgeHasari } from './WeaponRegistry.js';
import { modelYap } from './ViewModel.js';
import { CakmakOyunu } from './Cakmak.js';
import { BicakOyunu, BICAK_KONUM, BICAK_ACI } from './Bicak.js';
import { BICAKLAR } from './BicakTurleri.js';
import { oyun } from '../core/GameState.js';
import { elYap, elYonu } from './El.js';
import { kistir, karistir, yaklas, rastgele, isaretliRastgele, gauss } from '../core/Utils.js';

/* Kalça (bel) ve nişan konumları */
/* Silah gövdesi +X yönünde modellenir ve taşıyıcıda +Y çevresinde
   90° döndürülür; bu yüzden dipçik taşıyıcının +Z tarafında kalır.
   Taşıyıcı yeterince ileri alınmazsa dipçik merceğin içine girer. */
const BEL_KONUM = new THREE.Vector3(0.168, -0.162, -0.50);
const BEL_ACI = new THREE.Euler(0.02, -0.075, 0.015);
/* Koşu duruşu: silah SOLA doğru yatırılır (namlu sol-aşağı),
   dipçik sağ koltukaltına gelir. */
/* k: yer farkı, a: açı farkı, s: kolun adımla salınımı */
const KOSU_HAFIF = {
  bicak: { k: [0.012, -0.045, 0.035], a: [-0.10, 0.10, 0.04], s: 0.042 }, el: { k: [0, -0.03, 0.03], a: [-0.04, 0, 0], s: 0.02 },
  icecek: { k: [0, -0.02, 0.02], a: [0, 0, 0], s: 0.008 }, sigara: { k: [0.005, -0.03, 0.02], a: [-0.05, 0.04, 0.02], s: 0.024 }
};

/* Yumruk duruşunda ellerin model uzayındaki temel konumları */
const YUMRUK_SAG = new THREE.Vector3(0.470, -0.142, 0.160);
const YUMRUK_SOL = new THREE.Vector3(0.555, -0.128, -0.145);
/* Gard: boğumlar ileri ve yukarı, başparmak içeride */
const YUMRUK_ACI_SAG = elYonu([0.86, 0.44, -0.26], [-0.40, 0.80, 0.45]);
const YUMRUK_ACI_SOL = elYonu([0.86, 0.44, 0.26], [-0.40, 0.80, -0.45]);

/** Sigara fiskesi: kurulma, bırakma, elin yerine dönmesi (sn). */
/** Öksürük nöbetinin vuruşları, saniye. */
export const OKSURUK = [0, 0.33, 0.62, 0.98, 1.25, 1.58, 1.87, 2.23];
const FISKE = { yuk: 0.26, birak: 0.315, son: 0.66 };
const yumus = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** @returns {[number, number]} kurulma ve savrulma payı (0-1) */
const fiske = (t) => { const a = yumus((t - FISKE.yuk) / 0.065); return [yumus(t / FISKE.yuk) * (1 - a), a * (1 - yumus((t - 0.40) / 0.24))]; };

export class Silah {
  constructor(anahtar, motor, { takviyeler = [], baslangicMermi = null } = {}) {
    this.anahtar = anahtar;
    this.motor = motor;
    this.tanim = silahiHesapla(anahtar, takviyeler); if (anahtar === 'bicak') { const b = BICAKLAR[oyun.kunye.bicak]; if (b && oyun.kunye.bicak !== 'sungu') this.tanim = { ...this.tanim, ad: b.ad.toLocaleUpperCase('tr-TR'), tamAd: b.ad.toLocaleUpperCase('tr-TR'), hasar: b.hasar ?? this.tanim.hasar, savurmaSuresi: b.savurma ?? this.tanim.savurmaSuresi, menzil: b.menzil ?? this.tanim.menzil, aciklama: b.aciklama }; }

    /* ---- durum ---- */
    this.sarjordaki = baslangicMermi ?? this.tanim.sarjor;
    this.yedek = this.tanim.yedekSarjor ?? 0;
    this.atisModuIndeks = 0;
    this.atisModu = this.tanim.atisModlari[0];
    this.atesEdiyor = false;
    this.sarjorDegistiriyor = false;
    this.sarjorIlerleme = 0;
    this.sarjorSuresi = 0;
    this.nisanda = false;
    this.nisanOrani = 0;        // 0 bel, 1 nişan
    this.cekiliyor = false;
    this.cekmeIlerleme = 0;
    this.sonAtes = -999;
    this.patlamaKalan = 0;
    this.sacilma = this.tanim.sacilma.bel;
    this.sacilmaBirikimi = 0;
    this._cekmeSuresi = 0;
    this._sarjorGecen = 0;
    this._savurmaGecen = 0;
    this._denetGecen = 0;
    this._boslukta = 0;
    this.savuruyor = false;
    this.savurmaIlerleme = 0;
    this.savurmaVurdu = false;
    this.denetliyor = false;      // silahı inceleme animasyonu
    this.denetleIlerleme = 0;
    this.hazir = false;

    /* ---- model ---- */
    this.kok = new THREE.Group();
    this.kok.name = 'silah-kok-' + anahtar;
    this.tasiyici = new THREE.Group();
    this.modelKok = new THREE.Group();
    this.modelKok.rotation.y = Math.PI / 2;   // modelin +X ekseni -Z yönüne baksın
    // Ekranda makul bir yer kaplasın diye birinci şahıs ölçeği
    this.gorselOlcek = anahtar === 'el' ? 0.82 : (anahtar === 'bicak' ? 0.92 : 0.86);
    this.modelKok.scale.setScalar(this.gorselOlcek);

    this.model = modelYap(anahtar, takviyeler);
    this.modelKok.add(this.model.grup);
    this.tasiyici.add(this.modelKok);
    this.kok.add(this.tasiyici);

    this._elleriKur();
    if (this.model.sigara) { this.cakmak = new CakmakOyunu(this); this.paketOyunu = new PaketOyunu(this); }
    this._konumlariHesapla();
    if (anahtar === 'bicak') this.bicakOyunu = new BicakOyunu(this);

    this.kok.visible = false;
    motor.silahSahnesi.add(this.kok);

    /* ---- geri tepme birikimi (kamera için) ---- */
    this.geriTepmeDikey = 0;
    this.geriTepmeYatay = 0;
    this.gorselGeri = 0;
    this.gorselDonus = 0;
    this.sallanma = new THREE.Vector2();
    this.yurumeFazi = 0;
    this._patlamaSayac = 0;
    this._sonSesZamani = 0;
  }

  /** El bombası: sol el gelir, halkayı tutar, pimi çeker, ekrandan çıkar. */
  _pimCek(P, h, dt) {
    const once = P.pim ?? 0; P.pim = P.tut ? Math.min(1, once + dt / 0.62) : P.at > 0.2 ? 1 : 0; const p = P.pim, t = this.model.elTutuslari.sol, el = this.eller?.sol, y = (a, b) => { const u = Math.min(1, Math.max(0, (p - a) / (b - a))); return u * u * (3 - 2 * u); }; if (!t || !el) return;
    const gel = y(0, 0.40), cek = y(0.46, 0.66), git = y(0.70, 1); t.konum.copy(SOL_UZAK).lerp(SOL_HALKA, gel); t.konum.z -= cek * 0.085; t.konum.x -= cek * 0.012; t.konum.lerp(SOL_UZAK, git); el.grup.position.copy(t.konum); el.grup.visible = p > 0.001 && p < 0.999;
    h.pim.position.set(-cek * 0.012, 0, -cek * 0.085); h.pim.visible = p < 0.78 && !(P.at > 0 && P.firlatti && P.at > 0.2); if (p > 0.78 && P.tut) h.pim.visible = false; h.mandal.visible = !P.firlatti || P.at <= 0.2; if (once < 0.48 && p >= 0.48) ses.pim?.();
  }

  /* ------------------------------------------------------------
     Eller
     ------------------------------------------------------------ */
  _elleriKur() {
    const t = this.model.elTutuslari ?? {};
    this.eller = {};

    if (this.model.yumruk) {
      /* Boksör duruşu: eller kameranın önünde, sağ el geride
         (vuruş eli), sol el ileride korumada. Model uzayında
         +X ileriyi gösterir. */
      const SIKI = [[1.52, 1.84, 1.15], [1.52, 1.82, 1.10], [1.50, 1.80, 1.10], [1.46, 1.76, 1.05]];
      for (const [taraf, konum, aci] of [['sag', YUMRUK_SAG, YUMRUK_ACI_SAG], ['sol', YUMRUK_SOL, YUMRUK_ACI_SOL]]) {
        const el = elYap(taraf);
        el.grup.position.copy(konum);
        el.grup.rotation.copy(aci);
        el.parmaklariAyarla(SIKI, [0.28, 0.26, 0.80, 0.85]);
        this.modelKok.add(el.grup);
        this.eller[taraf] = el;
      }
      return;
    }

    for (const taraf of ['sag', 'sol']) {
      const tutus = this.model.sigara && taraf === 'sag'
        ? t.sag
        : t[taraf];
      if (!tutus) continue;
      const el = elYap(taraf);
      el.grup.position.copy(tutus.konum);
      el.grup.rotation.copy(tutus.aci);
      if (tutus.avucAci) el.avucAcisi(tutus.avucAci.x, tutus.avucAci.y, tutus.avucAci.z);
      this._parmaklariKur(el, tutus);
      /* Bardak gibi elle birlikte kalkan parçaya bağlı eller */
      const ana = tutus.baglan ? this.model.hareketli[tutus.baglan] : null;
      (ana ?? this.modelKok).add(el.grup); el.grup.name = 'el-' + taraf;
      if (tutus.kiskac) { el.kiskacla(tutus.kiskac, !tutus.kiskacTek); tutus.konum.copy(el.grup.position); }
      if (this.model.sigara && taraf === 'sag') {
        this._sigaraPoz = JSON.parse(JSON.stringify({ p: tutus.parmakBukumu, b: tutus.basparmakBukumu }));
        this._daliEleBagla(el);
      }
      this.eller[taraf] = el;
    }
  }

  _parmaklariKur(el, tutus) {
    if (tutus.parmakBukumu) el.parmaklariAyarla(tutus.parmakBukumu, tutus.basparmakBukumu ?? 0.6);
    else el.kavra(tutus.kavrama ?? 0.9, tutus.basKavrama ?? 0.6);
  }

  /**
   * Sigara dalını elin işaret parmağına taşır.
   * parmaklar[0] işaret parmağı, eklemler[1] orta boğumdur;
   * sigara iki parmağın arasına gelsin diye orta parmağa doğru
   * kaydırılır.
   */
  _daliEleBagla(el) {
    const dal = this.model.hareketli?.dal;
    if (!dal || !el?.parmaklar?.length) return;
    /* İşaret parmağının ORTA boğumu: sigara, orta parmakla arasında
       kalan boşluğa oturur. Kemiğin +Y'si parmak sırtıdır; dalın
       filtresi avuç (ağız), közü dış tarafta kalır. */
    const bogum = el.parmaklar[0]?.eklemler?.[1];
    if (!bogum) return;
    const taraf = el.taraf === 'sol' ? -1 : 1;
    dal.position.set(0.0125, 0.004, taraf * 0.0128);
    dal.rotation.set(taraf * 0.05, 0, -0.16);
    bogum.add(dal);
  }

  /* ------------------------------------------------------------
     ZARLEMENT — sigara mekaniği
     Sol tık: paketten dal çıkar; basılı tutunca içer.
     Sağ tık: fiskeyle atar (el geri çekilir, parmak çarpar,
     dal takla atarak gider; bkz. entities/Izmarit.js).
     ------------------------------------------------------------ */
  sigaraGuncelle(dt, baglam) {
    const h = this.model.hareketli;
    if (!h?.dal) return null;
    const g = baglam.girdi;
    const s = this._sg ?? (this._sg = {
      dalVar: false, yandi: false, icme: 0, nefes: 0, atmaBar: 0, bitmis: 0, oksuruk: 0
    });
    let olay = null;

    const solBasili = !!baglam.atesBasili;
    const sagBasili = !!baglam.nisanBasili;

    /* --- dal çıkar --- */
    if (!s.dalVar) {
      if (!this.paketOyunu) h.dal.visible = false;
      if (baglam.atesTetik && (this.sarjordaki ?? 0) > 0) {
        s.dalVar = true; s.oks = 0; s.yandi = false; s.icme = 0; s.nefes = 0; s.bitmis = 0; s.atmaBar = 0;
        this.sarjordaki--; this.paketOyunu?.basla(this.sarjordaki);
        olay = { tur: 'dalCikti', kalan: this.sarjordaki };
      }
      this._sigaraDurum = { dalVar: false, nefes: 0, atmaBar: 0 };
      return olay;
    }

    if (!this.paketOyunu?.aktif) h.dal.visible = !s.firladi;

    /* --- yakma: çakmak ucu tutuşturana kadar içilmez --- */
    if (!s.yandi && (!this.paketOyunu?.aktif || this.paketOyunu.ck) && (!this.cakmak || this.cakmak.yandi)) { s.yandi = true; olay = { tur: 'yandi' }; }

    /* --- içme --- */
    if (solBasili && s.yandi && s.bitmis < 1 && !s.at && !(s.oks > 0) && !this.paketOyunu?.aktif) {
      s.icme += dt;
      s.nefes = Math.min(1, s.nefes + dt / 2.6);     // gösterge yok: ciğer doldukça göz kararır (Frontline._sigaraEtki)
      s.bitmis = Math.min(1, s.bitmis + dt * (0.085 + 0.05 * s.nefes));      // altı yedi nefeste biter; derin çekince çabuk
      // kor parlar
      if (h.kor) h.kor.material.color.setRGB(1, 0.42 + Math.sin(s.icme * 9) * 0.1, 0.1);
      if (s.nefes >= 1) {
        /* fazla kaçtı: iki büklüm öksürür, toparlanınca dalı fırlatır */
        s.nefes = 0; s.oks = 2.45; olay = { tur: 'bogulma' };
      }
    } else {
      if (s.nefes > 0) {
        // nefesi bıraktı: duman
        if (s.nefes > 0.15) olay = { tur: 'duman', guc: s.nefes };
        s.nefes = 0;
      }
      if (h.kor) h.kor.material.color.setRGB(0.85, 0.24, 0.05);
      if (s.yandi && !s.at) s.bitmis = Math.min(1, s.bitmis + dt * 0.0045);      // elde dururken de yanar
    }
    this._dalBoyu(s, h, dt); if (s.oks > 0 && (s.oks -= dt) <= 0) { s.oks = 0; if (!s.at) { s.at = 1e-4; s.firladi = false; } }

    /* --- atma --- */
    /* dal tükenince de aynı fiskeyle gider */
    if (s.dalVar && !s.at && !(s.oks > 0) && (sagBasili || s.bitmis >= 1) && !this.cakmak?.aktif && !this.paketOyunu?.aktif) { s.at = 1e-4; s.firladi = false; s.nefes = 0; }
    if (s.at) {
      s.at += dt; s.atmaBar = Math.min(1, s.at / FISKE.yuk);
      if (!s.firladi && s.at >= FISKE.birak) { s.firladi = true; h.dal.visible = false; olay = { tur: 'atildi' }; }
      if (s.at >= FISKE.son) { s.dalVar = false; s.firladi = false; s.at = 0; s.atmaBar = 0; }
    }

    if (h.kor) {
      const korParlakligi = s.yandi ? (s.korI = yaklas(s.korI ?? 0.8, s.nefes > 0 ? 1.15 + Math.sin(s.icme * 11) * 0.08 : 0.5 + Math.sin((this._sgT ?? 0) * 1.9) * 0.05, s.nefes > 0 ? 6 : 1.6, dt)) : 0.2 + 1.5 * (this.cakmak?.koz ?? 1);
      h.kor.material.color.setRGB(korParlakligi, korParlakligi * 0.42, 0.08);
    }

    this._sigaraDurum = { dalVar: s.dalVar, nefes: s.nefes, atmaBar: s.atmaBar, bitmis: s.bitmis, oks: s.oks ?? 0 };
    return olay;
  }

  /** Dal içildikçe filtreye doğru kısalır; közle kül onunla iner, silkelenince kül düşer. */
  _dalBoyu(s, h, dt) {
    if (!h.govde) return; const boy = s.dalVar ? 1 - Math.pow(s.bitmis, 0.95) * 0.90 : 1, L = 0.050 * boy, uc = -0.008 + L; h.govde.scale.y = Math.max(0.02, boy); h.govde.position.y = -0.008 + L / 2;
    const silk = (this._kulS ?? 1) < 0; s.kul = silk ? 0.12 : Math.min(1, (s.kul ?? 0.1) + dt * (s.nefes > 0 ? 0.30 : 0.035)); if (h.kor) h.kor.position.y = uc + 0.0017; if (h.kul) { h.kul.scale.y = 0.25 + s.kul * 0.95; h.kul.position.y = uc + 0.0034 + 0.0055 * h.kul.scale.y; }
  }

  get sigaraDurum() { return this._sigaraDurum ?? null; }

  /* ------------------------------------------------------------
     SIHHİYE PAKETİ — sargı mekaniği
     Sağ tık BASILI: yara sarılır, bar dolar. Bar dolunca can
     gelir ve bir paket harcanır. Bar dolmadan bırakılırsa ya da
     koşulursa sarma geri sarılır, paket harcanmaz.
     ------------------------------------------------------------ */
  sargiGuncelle(dt, baglam) {
    const t = this.tanim;
    const s = this._sr ?? (this._sr = { bar: 0, sariyor: false });
    const sagBasili = !!baglam.nisanBasili;
    const kosuyor = (baglam.hareketHizi ?? 0) > 3.4;
    const kalan = (this.sarjordaki ?? 0) + (this.yedek ?? 0);
    let olay = null;

    if (sagBasili && kalan > 0 && !kosuyor
        && (baglam.can ?? 100) < (baglam.enFazlaCan ?? 100) - 0.5) {
      s.sariyor = true;
      s.bar = Math.min(1, s.bar + dt / (t.sargiSure ?? 4.2));
      if (s.bar >= 1) {
        s.bar = 0;
        s.sariyor = false;
        if (this.sarjordaki > 0) this.sarjordaki--;
        else this.yedek = Math.max(0, (this.yedek ?? 0) - 1);
        olay = { tur: 'sarildi', can: t.sargiCan ?? 55, kalan: this.sarjordaki + (this.yedek ?? 0) };
      }
    } else {
      if (s.sariyor && s.bar > 0.05) {
        olay = { tur: 'yarida', sebep: kosuyor ? 'kosu' : 'birakildi' };
      }
      s.sariyor = false;
      s.bar = Math.max(0, s.bar - dt * 1.9);
    }
    /* Görsel: sarma başlayınca kılıf iner, rulo çıkar. */
    const h = this.model.hareketli ?? {};
    if (h.kilif && h.rulo) {
      const acik = s.bar > 0.01;
      h.kilif.visible = !acik;
      h.rulo.visible = acik;
      if (acik) {
        /* rulo dönerek sarılır */
        h.rulo.rotation.y = s.bar * Math.PI * 5.2;
        h.rulo.position.y = Math.sin(s.bar * Math.PI * 7) * 0.006;
      }
    }
    this._sargiDurum = { bar: s.bar, sariyor: s.sariyor, kalan };
    return olay;
  }

  get sargiDurum() { return this._sargiDurum ?? null; }

  /* ------------------------------------------------------------
     İÇECEK — çay / kahve
     Sağ tık BASILI: yudumlanır. Her tamamlanan yudumda bardağın
     seviyesi düşer; bardak bitince bir sonraki bardağa geçilir.
     ------------------------------------------------------------ */
  icecekGuncelle(dt, baglam) {
    const t = this.tanim;
    const d = this._ic ?? (this._ic = { bar: 0, kalanYudum: t.yudumSayisi ?? 5, kaldirma: 0 });
    const sagBasili = !!baglam.nisanBasili;
    const kosuyor = (baglam.hareketHizi ?? 0) > 3.4;
    const kalanBardak = (this.sarjordaki ?? 0) + (this.yedek ?? 0);
    let olay = null;

    /* sol tık basılı: kol geriye açılır, çubuk dolunca bardak gider */
    const F = d.fir ??= { bar: 0, an: -1 }; if (F.an >= 0) {
      F.an += dt; d.kaldirma = Math.max(0, d.kaldirma - dt * 4); if (!F.gitti && F.an >= FIRLAT.birak) { F.gitti = true; olay = { tur: 'firlat', dolu: Math.max(0, (d.kalanYudum - d.bar) / (t.yudumSayisi ?? 5)) }; } if (!F.tabak && F.an >= FIRLAT.tabak) { F.tabak = true; olay = { tur: 'tabak' }; }
      if (F.an >= FIRLAT.son) { F.an = -1; F.bar = 0; F.gitti = F.tabak = false; d.bar = 0; d.kalanYudum = t.yudumSayisi ?? 5; if (this.sarjordaki > 0) this.sarjordaki--; else this.yedek = Math.max(0, (this.yedek ?? 0) - 1); olay = { tur: 'atildi', kalan: this.sarjordaki + (this.yedek ?? 0) }; }
      this._icecekDurum = { ...(this._icecekDurum ?? {}), bar: 0, kaldirma: d.kaldirma, firlat: 0 }; return olay;
    }
    const kur = !!baglam.atesBasili && !sagBasili && kalanBardak > 0 && d.kaldirma < 0.05; F.bar = kur ? Math.min(1, F.bar + dt / 0.85) : Math.max(0, F.bar - dt * 3.2); if (F.bar >= 1) { F.an = 0; ses.arayuz('sec'); }

    if (sagBasili && !kosuyor && kalanBardak > 0) {
      d.bar = Math.min(1, d.bar + dt / (t.yudumSure ?? 1.2));
      d.kaldirma = Math.min(1, d.kaldirma + dt * 3.4);
      if (d.bar >= 1) {
        d.bar = 0;
        d.kalanYudum--;
        olay = { tur: 'yudum', can: t.yudumCan ?? 4, kalanYudum: d.kalanYudum };
        if (d.kalanYudum <= 0) {
          d.kalanYudum = t.yudumSayisi ?? 5;
          if (this.sarjordaki > 0) this.sarjordaki--;
          else this.yedek = Math.max(0, (this.yedek ?? 0) - 1);
          olay = { tur: 'bitti', can: t.yudumCan ?? 4,
            kalan: this.sarjordaki + (this.yedek ?? 0) };
        }
      }
    } else {
      d.bar = Math.max(0, d.bar - dt * 1.6);
      d.kaldirma = Math.max(0, d.kaldirma - dt * 2.6);
    }

    const toplam = t.yudumSayisi ?? 5, doluluk = Math.max(0, (d.kalanYudum - d.bar) / toplam);
    this._icecekDurum = {
      bar: d.bar, kaldirma: d.kaldirma, doluluk,
      kalanYudum: d.kalanYudum, kalanBardak, firlat: F.bar
    };
    return olay;
  }

  get icecekDurum() { return this._icecekDurum ?? null; }

  /** Model uzayında silahın EN ARKA x'i (genelde negatif: dipçik). */
  _modelArkaUcu() {
    if (this._arkaUc !== undefined) return this._arkaUc;
    this._arkaUc = NaN;
    const g = this.model?.grup;
    if (!g) return NaN;
    const ebeveyn = g.parent;
    try {
      if (ebeveyn) ebeveyn.remove(g);
      g.updateMatrixWorld(true);
      const kutu = new THREE.Box3().setFromObject(g);
      if (!kutu.isEmpty() && Number.isFinite(kutu.min.x)) this._arkaUc = kutu.min.x;
    } catch { /* ölçülemedi: eski sabit mesafe kullanılır */ }
    if (ebeveyn) ebeveyn.add(g);
    return this._arkaUc;
  }

  _konumlariHesapla() {
    this.belKonum = BEL_KONUM.clone();
    this.belAci = BEL_ACI.clone();

    /* Sigara: silah gibi değil, elde tutulur — daha içeride,
       ortaya yakın ve ağza doğru kalkabilecek konumda. */
    /* İçecek (çay / kahve): sağ elde, bel hizasında, tabağıyla
       birlikte. Yudumlarken ağza doğru kalkar. */
    if (this.model.icecek) {
      this.belKonum.set(0.004, -0.142, -0.318);
      this.belAci.set(0.10, 0, 0);
    }
    if (this.model.sigara) {
      /* Sigara elde tutulur: el, ekranın sağ alt üçte birinde
         rahatça görünsün. Eskiden çok aşağıdaydı, parmaklar
         kadrajın dışına taşıyordu. */
      this.belKonum.set(0.112, -0.128, -0.345);
      this.belAci.set(0, 0, 0);
      this.nisanKonum = this.belKonum.clone();
      this.nisanAci = this.belAci.clone();
      this.tasiyici.position.copy(this.belKonum);
      this.tasiyici.rotation.copy(this.belAci);
      return;
    }

    if (this.model.patlayici) { const c4 = this.anahtar === 'c4' || this.anahtar.startsWith('mayin'); this.belKonum.set(c4 ? 0.135 : 0.150, -0.135, -0.370); this.belAci.set(0.06, c4 ? 0.10 : 0.22, -0.08); }
    if (this.tanim.nisanAlabilir) {
      /* Nişan alırken gez/dürbün tam ekran merkezine gelmeli.
         Model (x,y,z) -> taşıyıcı (z, y, -x) olduğundan nişan
         yüksekliğini y'den düşmek ve x'i sıfırlamak yeterlidir. */
      /* Nişan mesafesi silaha göre ayarlanır: dipçik merceğin
         önünde kalırsa ekranı kaplar, bu yüzden silah yeterince
         ileri alınıp dipçik yakın düzlemin arkasına itilir. */
      const h = (this.model.nisanYuksekligi ?? 0.08) * this.gorselOlcek;
      // Dürbünde göz merceğe daha yakın durur; sight picture
      // ekranda yeterince büyük görünsün.
      let mesafe = this.model.durbunVar ? 0.22 : (this.tanim.nisanMesafe ?? 0.22);
      /* HATA: nişan mesafesi her silahta sabitti. Dipçiği kısa
         silahlarda (MP5, Vektor, SCAR-H, AUG) dipçiğin ucu tam
         kameranın üstüne geliyor, yakın düzlemde kesilip ekranı
         siyah bir kütle hâlinde kaplıyordu: ne gez ne de kırmızı
         nokta görünüyordu. Artık modelin en arka noktası ölçülüp
         silah, dipçik kameranın GERİSİNDE kalacak kadar geri
         çekiliyor (nişan mesafesi küçülüyor). */
      const arka = this._modelArkaUcu();
      if (this.model.roketatar) mesafe = this.tanim.nisanMesafe; else if (Number.isFinite(arka)) {
        const ustSinir = -arka * this.gorselOlcek - 0.062;
        mesafe = kistir(Math.min(mesafe, ustSinir), 0.14, 0.34);
      }
      this.nisanKonum = new THREE.Vector3(-(this.model.nisanYana ?? 0) * this.gorselOlcek, -h, -mesafe);
      this.nisanAci = new THREE.Euler(0, 0, 0);
    } else {
      this.nisanKonum = this.belKonum.clone();
      this.nisanAci = this.belAci.clone();
    }

    if (this.model.roketatar) { const s = this.anahtar === 'sapan'; this.belKonum.set(s ? 0.200 : 0.180, s ? -0.205 : -0.132, -0.42); this.belAci.set(0.03, s ? -0.05 : -0.06, 0.01); }
    if (this.anahtar === 'bicak') {
      /* Modelin +X ekseni, kökteki 90° Y dönüşüyle ileri bakar. */
      this.belKonum.copy(BICAK_KONUM);
      this.belAci.copy(BICAK_ACI);
      this.nisanKonum.copy(this.belKonum);
      this.nisanAci.copy(this.belAci);
    }
    if (this.anahtar === 'el') {
      this.belKonum.set(0.0, -0.025, 0.01);
      this.belAci.set(0, 0, 0);
      this.nisanKonum.copy(this.belKonum);
      this.nisanAci.copy(this.belAci);
    }

    this.tasiyici.position.copy(this.belKonum);
    this.tasiyici.rotation.copy(this.belAci);
  }

  /* ------------------------------------------------------------
     Çekme / kaldırma
     ------------------------------------------------------------ */
  cek() {
    this.kok.visible = true;
    this.cekiliyor = true;
    this.cekmeIlerleme = 0;
    this.hazir = false;
    this.atesEdiyor = false;
    this.nisanda = false;
    ses.sarjor('kurma');
  }

  /**
   * Silahı sıfırdan kuşanır. Ölüm, uyku ve sığınakta uyanma gibi
   * oyun döngüsünün DURDUĞU anlardan sonra çağrılır: o süre boyunca
   * guncelle() çalışmadığı için geri tepme, sürgü, sallanma ve
   * taşıyıcı dönüşümü ölüm anındaki hâlde donup kalıyor, silah
   * "tutukluk yapmış" gibi yarım duruşta açılıyordu. Burada ARTIK
   * görsel durum da tamamen sıfırlanıyor ve duruş anında yerine
   * oturtuluyor.
   */
  yenidenKus() {
    this.kok.visible = true;
    this.cekiliyor = true;
    this.cekmeIlerleme = 0;
    this.hazir = false;
    this.atesEdiyor = false;
    this._tekliBekliyor = false;
    this.nisanda = false;
    this.nisanOrani = 0;
    this.sarjorDegistiriyor = false;
    this.sarjorIlerleme = 0;
    this._sarjorSesAsamasi = 0;
    this.bosSarjorMuydu = false;
    this.patlamaKalan = 0;
    this.savuruyor = false;
    this.savurmaIlerleme = 0;
    this.denetliyor = false;
    this.denetleIlerleme = 0;
    this.savurmaVurdu = false;
    this.sonAtes = -999;
    this.durusuSifirla();
  }

  /** Geri tepme / sallanma / hareketli parçaları ve duruşu sıfırla. */
  durusuSifirla() {
    this.geriTepmeDikey = 0;
    this.geriTepmeYatay = 0;
    this.gorselGeri = 0;
    this.gorselDonus = 0;
    this._surguGeri = 0;
    this._kosuOran = 0;
    this.sallanma.set(0, 0);
    this.sacilma = this.tanim.sacilma.bel;
    this.sacilmaBirikimi = 0;
    this._cekmeSuresi = 0;
    this._sarjorGecen = 0;
    this._savurmaGecen = 0;
    this._denetGecen = 0;
    this._boslukta = 0;
    /* Görev saati sıfırlandığında (ölüp doğma, yeni görev)
       bekleyen silahlar atış hızı kilidinde kalmasın. */
    this.sonAtes = -1e9;

    // taşıyıcıyı doğrudan bel duruşuna oturt (yumuşatma beklemesin)
    if (this.belKonum) this.tasiyici.position.copy(this.belKonum);
    if (this.belAci) this.tasiyici.rotation.copy(this.belAci);

    // hareketli parçaları yerine al
    const h = this.model?.hareketli ?? {};
    if (h.surgu) h.surgu.position.x = 0;
    if (h.kurmaKolu) h.kurmaKolu.position.x = 0;
    if (h.tetik) h.tetik.rotation.z = 0;
    if (h.sarjor) {
      h.sarjor.visible = true;
      h.sarjor.position.y = 0;
      h.sarjor.rotation.z = 0;
    }
    if (this.modelKok) this.modelKok.visible = true;
  }

  kaldir() {
    this.kok.visible = false;
    this.hazir = false;
    this.atesEdiyor = false;
    this._tekliBekliyor = false;
    this.nisanda = false;
    this.nisanOrani = 0;
    this.sarjorDegistiriyor = false;
    this.sarjorIlerleme = 0;
    this.savuruyor = false;
    this.savurmaIlerleme = 0;
    this.denetliyor = false;
    this.denetleIlerleme = 0;
    /* Yarım kalmış çekme animasyonu silahı bir daha hazır
       etmiyordu; kaldırırken de temizlenir. */
    this.cekiliyor = false;
    this.cekmeIlerleme = 0;
  }

  /* ------------------------------------------------------------
     Ateş
     ------------------------------------------------------------ */
  get mermiVar() { return this.tanim.sarjorsuz || this.sarjordaki > 0; }
  get sarjorDolu() { return this.sarjordaki >= this.tanim.sarjor; }
  get yedekVar() { return this.yedek > 0; }

  /** Tetik çekildi (tek kare). */
  tetikBasildi(baglam) {
    if (!this.hazir) return;
    if (this.tanim.tur !== 'atesli') { this._savur(baglam); return; }
    if (this.atisModu === 'PATLAMALI') {
      if (this.patlamaKalan <= 0) this.patlamaKalan = 3;
    }
    this.atesEdiyor = true;
    this._atesDene(baglam, true);
  }

  tetikBirakildi() {
    this.atesEdiyor = false;
    if (this.atisModu === 'TEKLI') this._tekliBekliyor = false;
  }

  tetikTutuluyor(baglam) {
    if (!this.hazir || this.tanim.tur !== 'atesli') return;
    if (this.atisModu === 'OTOMATIK' && ayarlar.al('otomatikAtes')) {
      this._atesDene(baglam, false);
    } else if (this.atisModu === 'PATLAMALI' && this.patlamaKalan > 0) {
      this._atesDene(baglam, false);
    }
  }

  _atesDene(baglam, ilkBasim) {
    const simdi = baglam.zaman;
    /* Görev saati sıfırlanmış olabilir (ölüp yeniden doğmak, yeni
       görev). O zaman sonAtes gelecekte kalır ve silah dakikalarca
       "atış hızı kilidinde" takılı durur — oyuncuya sebepsiz
       tutukluk gibi görünür. Saat geriye sardıysa kilidi düşür. */
    if (simdi < this.sonAtes) this.sonAtes = -1e9;
    if (this.sarjorDegistiriyor || this.cekiliyor) return;
    if (simdi - this.sonAtes < this.tanim.atisAraligi) return;
    if (this.atisModu === 'TEKLI' && !ilkBasim) return;

    if (!this.mermiVar) {
      if (ilkBasim) {
        ses.kuruTetik();
        if (ayarlar.al('otomatikSarjor')) this.sarjorDegistir();
      }
      return;
    }

    this.sonAtes = simdi;
    if (!HILE.mermi) this.sarjordaki--;
    if (this.atisModu === 'PATLAMALI') this.patlamaKalan--;

    /* ---- saçılma ---- */
    const s = this.tanim.sacilma;
    const hareketCarpan = kistir(baglam.hareketHizi / 4.6, 0, 1);
    const temelSacilma = karistir(s.bel, s.nisan, this.nisanOrani)
      + s.hareket * hareketCarpan * (1 - this.nisanOrani * 0.6)
      + (baglam.havada ? 2.6 : 0);
    // duruş: yatarken silah yere dayanır, saçılma belirgin düşer
    const durusAzalt = 1 - (baglam.yatmaOrani ?? 0) * 0.6 - (baglam.egilmeOrani ?? 0) * 0.18;
    const toplam = Math.min((temelSacilma + this.sacilmaBirikimi) * durusAzalt, s.enFazla) * (HILE.tepmesiz ? 0 : 1);

    /* ---- yön ---- */
    const yon = baglam.bakisYonu.clone();
    /* Koşarken silah yana ve yukarı kalkıktır: mermi ekranın ortasına
       değil, namlunun O AN baktığı yere gider. */
    const kosu = kistir(((this._kosuOran ?? 0) - 0.06) / 0.4, 0, 1);
    if (kosu > 0 && !HILE.tepmesiz) { this.modelKok.updateWorldMatrix(true, false); const nm = new THREE.Vector3(1, 0, 0).transformDirection(this.modelKok.matrixWorld).applyQuaternion(this.motor.kamera.quaternion); yon.lerp(nm, kosu).normalize(); }
    if (toplam > 0.001) {
      const aci = (toplam * Math.PI / 180);
      const sapmaX = gauss(0, aci * 0.5);
      const sapmaY = gauss(0, aci * 0.5);
      const sag = new THREE.Vector3().crossVectors(yon, new THREE.Vector3(0, 1, 0)).normalize();
      const ust = new THREE.Vector3().crossVectors(sag, yon).normalize();
      yon.addScaledVector(sag, sapmaX).addScaledVector(ust, sapmaY).normalize();
    }

    this.sacilmaBirikimi = (this.sacilmaBirikimi ?? 0) + s.atesBuyume * durusAzalt;

    /* ---- geri tepme ---- */
    const gt = this.tanim.geriTepme;
    const nisanAzalt = HILE.tepmesiz ? 0 : karistir(1, 0.68, this.nisanOrani);
    this.geriTepmeDikey += gt.dikey * nisanAzalt * rastgele(0.85, 1.15);
    this.geriTepmeYatay += gt.yatay * nisanAzalt * isaretliRastgele(1);
    (this.his ??= new SilahHissi(this)).atis(HILE.tepmesiz ? gt.kick * 0.4 : gt.kick, this.nisanOrani);

    /* ---- ses ---- */
    /* her silahın kendi sesi var (bkz. SesBankasi.SILAH) */
    const susturuculu = this.tanim.sesCarpan < 0.6; ses.atis(this.anahtar, baglam.konum, susturuculu); if (!susturuculu) baglam.atesDuyuldu?.(this);

    this.revolver?.atis();
    /* ---- namlu alevi ---- */
    const alevBuyukluk = (this.tanim.namluAlev ?? 1) * (this.tanim.alevCarpan ?? 1);
    const yerel = new THREE.Vector3();
    this.kok.updateMatrixWorld(true);
    this.model.namluNoktasi.getWorldPosition(yerel);
    // silah sahnesi kameraya göre; yerel koordinat yeterli
    const dunyaNokta = baglam.namluDunyaKonumu ? baglam.namluDunyaKonumu : baglam.konum;
    baglam.balistik?.namluAlevi(yerel, alevBuyukluk, dunyaNokta, new THREE.Vector3(1, 0, 0).applyQuaternion(this.model.namluNoktasi.getWorldQuaternion(new THREE.Quaternion())));

    /* ---- kovan ---- */
    if (this.tanim.kovan && this.model.kovanNoktasi) {
      const kovanDunya = baglam.kovanDunyaKonumu ?? baglam.konum;
      const sagYon = baglam.sagYon ?? new THREE.Vector3(1, 0, 0);
      const ustYon = baglam.ustYon ?? new THREE.Vector3(0, 1, 0);
      baglam.kovanlar?.firlat(this.anahtar, this.tanim.kovan, kovanDunya, sagYon, ustYon,
        this.tanim.ses === 'tabanca' ? 0.85 : 1);
    }

    /* ---- sürgü animasyonu ---- */
    this._surguGeri = 1;

    if (this.model.roketatar) { baglam.roketAt?.(this, yon); if (this.sarjordaki === 0 && this.yedek > 0 && ayarlar.al('otomatikSarjor')) setTimeout(() => { if (!this.sarjorDegistiriyor) this.sarjorDegistir(); }, 700); return; }

    /* ---- isabet ---- */
    let vurus = null;
    const sacma = this.tanim.sacmaAdet ?? 0;
    if (sacma > 1) {
      // pompalı: saçma konisi
      const koni = (this.tanim.sacmaKoni ?? 3.2) * Math.PI / 180
        * karistir(1, 0.72, this.nisanOrani);
      const sagY = new THREE.Vector3().crossVectors(yon, new THREE.Vector3(0, 1, 0)).normalize();
      const ustY = new THREE.Vector3().crossVectors(sagY, yon).normalize();
      for (let i = 0; i < sacma; i++) {
        const a = (i / sacma) * Math.PI * 2 + rastgele(0, 1.2);
        const r = Math.sqrt(Math.random()) * koni;
        const sy = yon.clone()
          .addScaledVector(sagY, Math.cos(a) * r)
          .addScaledVector(ustY, Math.sin(a) * r)
          .normalize();
        const v = baglam.balistik?.atesEt(baglam.konum, sy, {
          menzil: 120, dusmanlar: baglam.dusmanlar ?? [], izSiz: i > 0, guc: 0.3, sessiz: i > 2
        });
        if (v && !vurus) vurus = v;
      }
    } else {
      vurus = baglam.balistik?.atesEt(baglam.konum, yon, {
        menzil: 700, guc: delmeGucu(this.tanim),
        dusmanlar: baglam.dusmanlar ?? []
      });
    }

    baglam.atesSonucu?.({
      silah: this,
      yon, vurus,
      baslangic: baglam.konum.clone(),
      namluDunya: dunyaNokta
    });

    if (this.sarjordaki === 0 && ayarlar.al('otomatikSarjor')) {
      setTimeout(() => { if (!this.sarjorDegistiriyor) this.sarjorDegistir(); }, 120);
    }
  }

  /* ------------------------------------------------------------
     Yakın dövüş
     ------------------------------------------------------------ */
  _savur(baglam, agir = false) {
    if (this.savuruyor) return;
    this.savuruyor = true;
    this.savurmaAgir = agir;      // sağ tık: ağır saplama
    this.denetliyor = false; this.denetleIlerleme = 0;
    this.savurmaIlerleme = 0;
    this.savurmaVurdu = false;
    this.savurmaSagMi = (this._savurmaSayac = (this._savurmaSayac ?? 0) + 1) % 2 === 1;
    ses.savur(this.anahtar === 'bicak' ? 'bicak' : 'yumruk', baglam.konum);
  }

  /* ------------------------------------------------------------
     Şarjör
     ------------------------------------------------------------ */
  sarjorDegistir() {
    if (this.tanim.sarjorsuz || this.tanim.tur === 'kullanilir') return false;
    if (this.sarjorDegistiriyor || this.cekiliyor) return false;
    if (this.sarjorDolu || !this.yedekVar) return false;
    this.sarjorDegistiriyor = true;
    this.sarjorIlerleme = 0;
    this.bosSarjorMuydu = this.sarjordaki === 0;
    const sure = this.bosSarjorMuydu
      ? this.tanim.reloadSure?.bos : this.tanim.reloadSure?.dolu;
    /* Süre tanımsız/0 ise ilerleme NaN olur ve şarjör değişimi
       hiç bitmez: silah sonsuza dek kilitli kalır. */
    this.sarjorSuresi = Number.isFinite(sure) && sure > 0 ? sure : 1.8;
    this.atesEdiyor = false;
    this.nisanda = false;
    ses.sarjor('cikar');
    this._sarjorSesAsamasi = 0;
    return true;
  }

  _sarjorBitti() {
    const eksik = this.tanim.sarjor - this.sarjordaki;
    const verilecek = Math.min(eksik, this.yedek);
    this.sarjordaki += verilecek;
    this.yedek -= verilecek;
    this.sarjorDegistiriyor = false;
    this.sarjorIlerleme = 0;
  }

  /** Cephane ekle. */
  cephaneEkle(miktar) {
    const enFazla = this.tanim.enFazlaYedek ?? 9999;
    const once = this.yedek;
    this.yedek = Math.min(enFazla, this.yedek + miktar);
    return this.yedek - once;
  }
  cephaneyiTamamla() {
    const enFazla = this.tanim.enFazlaYedek ?? 0;
    this.yedek = enFazla;
    this.sarjordaki = this.tanim.sarjor;
  }

  /* ------------------------------------------------------------
     Atış modu
     ------------------------------------------------------------ */
  atisModuDegistir() {
    if (this.tanim.atisModlari.length < 2) return null;
    this.atisModuIndeks = (this.atisModuIndeks + 1) % this.tanim.atisModlari.length;
    this.atisModu = this.tanim.atisModlari[this.atisModuIndeks];
    this.patlamaKalan = 0;
    ses.arayuz('gez');
    return ATIS_MODU[this.atisModu]?.ad ?? this.atisModu;
  }

  /** Atölye duruşunu açar/kapatır. */
  atolyeDurusu(acik) {
    this.atolyede = !!acik;
    if (acik) {
      this.denetliyor = false;
      this.denetleIlerleme = 0;
      /* Nişan alırken Y'ye basılınca dürbün ekranı açık kalıyor
         ve atölyenin üstünü SİMSİYAH kaplıyordu. Nişan sıfırlanır. */
      this.nisanda = false;
      this.nisanOrani = 0;
      this.nisanHedef = 0;
      this._durbunEkraniKapat?.();
    }
  }

  denetle() {
    if (this.denetliyor || (this.tanim.tur !== 'atesli' && this.anahtar !== 'bicak'
        && this.anahtar !== 'el')) return;
    this.denetliyor = true;
    this.denetleIlerleme = 0;
    if (this.anahtar === 'bicak') ses.arayuz('gez');
    else ses.sarjor('tak');
  }

  /* ------------------------------------------------------------
     Kendini onarma

     Silahın "tutukluk yapması" bir oyun mekaniği değil; her zaman
     bir durum hatasıdır: yarım kalmış bir animasyon, NaN'a dönmüş
     bir ilerleme ya da geriye sarmış görev saati. Bunlar oyunun
     döngüsü durup devam ettiğinde (uyku, ölüm, duraklatma, sekme
     arkaya alınması) oluşabiliyor. Burada her kare ucuz bir
     denetim yapılır ve takılmış ne varsa serbest bırakılır.
     ------------------------------------------------------------ */
  _durumuDenetle(dt, baglam) {
    // görev saati geriye sardı: atış hızı kilidini düşür
    if (baglam && Number.isFinite(baglam.zaman) && baglam.zaman < this.sonAtes) {
      this.sonAtes = -1e9;
    }

    // çekme (kuşanma) animasyonu
    if (this.cekiliyor) {
      if (!Number.isFinite(this.cekmeIlerleme)) this.cekmeIlerleme = 1;
      this._cekmeSuresi = (this._cekmeSuresi ?? 0) + dt;
      if (this._cekmeSuresi > 3) {          // 0,42 sn sürmeli
        this.cekiliyor = false;
        this.cekmeIlerleme = 1;
        this.hazir = true;
      }
    } else {
      this._cekmeSuresi = 0;
    }

    // şarjör değişimi
    if (this.sarjorDegistiriyor) {
      if (!Number.isFinite(this.sarjorIlerleme)) this.sarjorIlerleme = 1;
      if (!Number.isFinite(this.sarjorSuresi) || this.sarjorSuresi <= 0) {
        this.sarjorSuresi = 1.8;
      }
      this._sarjorGecen = (this._sarjorGecen ?? 0) + dt;
      if (this._sarjorGecen > this.sarjorSuresi * 3 + 2) this._sarjorBitti();
    } else {
      this._sarjorGecen = 0;
    }

    // savurma ve denetleme de takılabilir
    if (this.savuruyor) {
      if (!Number.isFinite(this.savurmaIlerleme)) this.savurmaIlerleme = 1;
      this._savurmaGecen = (this._savurmaGecen ?? 0) + dt;
      if (this._savurmaGecen > 3) { this.savuruyor = false; this.savurmaIlerleme = 0; }
    } else {
      this._savurmaGecen = 0;
    }
    if (this.denetliyor) {
      this._denetGecen = (this._denetGecen ?? 0) + dt;
      if (this._denetGecen > 4) { this.denetliyor = false; this.denetleIlerleme = 0; }
    } else {
      this._denetGecen = 0;
    }

    /* Görünür ama hazır değil ve hiçbir animasyon sürmüyorsa
       silah boşlukta kalmış demektir: hazır et. */
    if (!this.hazir && !this.cekiliyor && this.kok.visible) {
      this._boslukta = (this._boslukta ?? 0) + dt;
      if (this._boslukta > 1.2) { this.hazir = true; this._boslukta = 0; }
    } else {
      this._boslukta = 0;
    }
  }

  /* ------------------------------------------------------------
     Güncelleme
     ------------------------------------------------------------ */
  guncelle(dt, baglam) {
    this._durumuDenetle(dt, baglam);

    /* ---- çekme animasyonu ---- */
    if (this.cekiliyor) {
      this.cekmeIlerleme += dt / 0.42;
      if (this.cekmeIlerleme >= 1) {
        this.cekmeIlerleme = 1;
        this.cekiliyor = false;
        this.hazir = true;
      }
    }

    if (this.bicakOyunu && this.nisanda) {
      if (this.hazir && !this.savuruyor) this._savur(baglam, true);
      this.nisanda = false;
    }

    /* ---- nişan ---- */
    const nisanIstek = this.nisanda && !this.sarjorDegistiriyor && !this.savuruyor
      && !baglam.kosuyor && this.tanim.nisanAlabilir;
    const hiz = 1 / Math.max(0.05, this.tanim.nisanSuresi ?? 0.2);
    /* omuza alış: yavaş kalkar, yavaş oturur */ const NY = (this._nisanY ??= new Yay(1, 1)); NY.w = hiz * 3.7; if (Math.abs(NY.x - this.nisanOrani) > 0.02) { NY.x = this.nisanOrani; NY.v = 0; } this.nisanOrani = kistir(NY.adim(dt, nisanIstek ? 1 : 0), 0, 1); if (Math.abs(this.nisanOrani - (nisanIstek ? 1 : 0)) < 0.0015) { NY.x = this.nisanOrani = nisanIstek ? 1 : 0; NY.v = 0; }

    /* ---- şarjör ---- */
    if (this.sarjorDegistiriyor) {
      this.sarjorIlerleme += dt / this.sarjorSuresi;
      // ses aşamaları
      if (this._sarjorSesAsamasi === 0 && this.sarjorIlerleme > (this.model.hareketli?.serit ? 0.42 : AN.tak)) {
        ses.sarjor('tak'); this._sarjorSesAsamasi = 1;
      }
      if (this._sarjorSesAsamasi === 1 && this.bosSarjorMuydu && this.sarjorIlerleme > AN.kur) {
        ses.sarjor('kurma'); this._sarjorSesAsamasi = 2;
      }
      if (this.sarjorIlerleme >= 1) this._sarjorBitti();
    }

    /* ---- savurma ---- */
    if (this.savuruyor) {
      const sure = (this.tanim.savurmaSuresi ?? 0.45) * (this.savurmaAgir ? 1.75 : 1);
      this.savurmaIlerleme += dt / sure;
      if (!this.savurmaVurdu && this.savurmaIlerleme > 0.32) {
        this.savurmaVurdu = true;
        baglam.yakinVurus?.(this);
      }
      if (this.savurmaIlerleme >= 1) {
        this.savuruyor = false;
        this.savurmaIlerleme = 0;
      }
    }

    /* ---- denetleme ---- */
    if (this.denetliyor) {
      this.denetleIlerleme += dt / (this.bicakOyunu?.sure ?? 1.6);
      if (this.denetleIlerleme >= 1) {
        this.denetliyor = false;
        this.denetleIlerleme = 0;
      }
    }

    /* ---- patlamalı mod: başlayan seri kendi kendine tamamlanır ---- */
    if (this.atisModu === 'PATLAMALI' && this.patlamaKalan > 0) {
      this._atesDene(baglam, false);
    }

    /* ---- saçılma soğuması ---- */
    this.sacilmaBirikimi = Math.max(0, (this.sacilmaBirikimi ?? 0) - this.tanim.sacilma.soguma * dt);

    /* ---- geri tepme toparlanması ---- */
    const t = this.tanim.geriTepme.toparlanma;
    this.geriTepmeDikey = yaklas(this.geriTepmeDikey, 0, t, dt);
    this.geriTepmeYatay = yaklas(this.geriTepmeYatay, 0, t * 0.85, dt);
    this.gorselGeri = yaklas(this.gorselGeri, 0, 11, dt);
    this.gorselDonus = yaklas(this.gorselDonus, 0, 9, dt);
    this._surguGeri = Math.max(0, (this._surguGeri ?? 0) - dt * 22);

    /* ---- sallanma (sway) ---- */
    const hedefSallanmaX = kistir(-baglam.fareDx * 0.0016, -0.035, 0.035);
    const hedefSallanmaY = kistir(-baglam.fareDy * 0.0016, -0.035, 0.035);
    this.sallanma.x = yaklas(this.sallanma.x, hedefSallanmaX, 7, dt);
    this.sallanma.y = yaklas(this.sallanma.y, hedefSallanmaY, 7, dt);

    /* ---- yürüme salınımı (bob) ---- */
    const hareketSiddeti = kistir(baglam.hareketHizi / 4.6, 0, 1.2);
    this.yurumeFazi = baglam.govde ? baglam.govde.f : this.yurumeFazi + dt * (baglam.kosuyor ? 13 : 9) * hareketSiddeti;
    const bobX = Math.sin(this.yurumeFazi) * 0.014 * hareketSiddeti * (1 - this.nisanOrani * 0.78);
    const bobY = Math.abs(Math.cos(this.yurumeFazi)) * 0.011 * hareketSiddeti * (1 - this.nisanOrani * 0.78);

    /* ---- nefes ----
       Çay/kahve içtikten sonra el titremesi bir süre azalır. */
    const sakin = 1 - Math.min(0.6, baglam.sakinlik ?? 0);
    const nefes = baglam.zaman * 1.35;
    const nefesX = Math.sin(nefes) * 0.0022 * sakin * (1 - this.nisanOrani * 0.55) * (baglam.nefesTutuyor ? 0.15 : 1);
    const nefesY = Math.sin(nefes * 1.7) * 0.0026 * sakin * (1 - this.nisanOrani * 0.55) * (baglam.nefesTutuyor ? 0.15 : 1);

    this._donusumUygula(dt, baglam, { bobX, bobY, nefesX, nefesY, hareketSiddeti });
    this._parcaAnimasyonu(dt, baglam);
  }

  _donusumUygula(dt, baglam, { bobX, bobY, nefesX, nefesY, hareketSiddeti }) {
    const hedefKonum = new THREE.Vector3();
    const hedefAci = new THREE.Euler();

    // bel <-> nişan arası
    hedefKonum.copy(this.belKonum).lerp(this.nisanKonum, this.nisanOrani);
    hedefAci.set(
      karistir(this.belAci.x, this.nisanAci.x, this.nisanOrani),
      karistir(this.belAci.y, this.nisanAci.y, this.nisanOrani),
      karistir(this.belAci.z, this.nisanAci.z, this.nisanOrani)
    );

    // koşu duruşu — hedefe yumuşak geçer (kare kare zıplamaz)
    /* Koşu duruşu hedefi İKİLİ olmalı. Eskiden hareketSiddeti ile
       çarpılıyordu; hız gürültüsü duruşu her karede oynatıp silahı
       titretiyordu. Yumuşatmayı aşağıdaki yaklas() yapıyor. */
    const kosuHedef = (baglam.kosuyor && hareketSiddeti > 0.25) ? (1 - this.nisanOrani) : 0;
    this._kosuOran = yaklas(this._kosuOran ?? 0, kosuHedef, 7, dt);
    const kosuOran = this._kosuOran;
    const KD = this.anahtar === 'bicak' ? KOSU_HAFIF.bicak : this.anahtar === 'el' ? KOSU_HAFIF.el : this.model.icecek ? KOSU_HAFIF.icecek : this.model.sigara || this.model.patlayici || this.anahtar === 'sargi' ? KOSU_HAFIF.sigara : null;
    if (kosuOran > 0.001 && KD) {
      /* Tek elle tutulan şeyler tüfek gibi yana devrilmez: el kendi
         duruşunu korur, kol adımla birlikte ileri geri işler. */
      const s = Math.sin(this.yurumeFazi), k = kosuOran;
      hedefKonum.x += (KD.k[0] + s * KD.s * 0.45) * k; hedefKonum.y += (KD.k[1] + Math.abs(s) * KD.s * 0.5) * k; hedefKonum.z += (KD.k[2] + s * KD.s) * k;
      hedefAci.x += (KD.a[0] + s * KD.s * 1.6) * k; hedefAci.y += KD.a[1] * k; hedefAci.z += (KD.a[2] + s * KD.s * 0.8) * k;
    } else if (kosuOran > 0.001) {
      kosuPozu(this.yurumeFazi, this.tanim.sinif === 'tabanca', hedefKonum, hedefAci, kosuOran * (this.sarjorDegistiriyor ? 0.25 : 1));
    }

    // sigara: içerken ağza kalkar
    /* İçecek (çay / kahve): sağ elde, bel hizasında, tabağıyla
       birlikte. Yudumlarken ağza doğru kalkar. */
    if (this.model.icecek) {
      this.belKonum.set(0.004, -0.142, -0.318);
      this.belAci.set(0.10, 0, 0);
    }
    if (this.model.sigara) {
      const d = this._sigaraDurum;
      const kalk = d?.nefes > 0 ? 1 : 0;
      this._sigaraKalk = yaklas(this._sigaraKalk ?? 0, kalk, 14, dt);
      const k = this._sigaraKalk;
      hedefKonum.x = karistir(hedefKonum.x, 0.058, k);
      hedefKonum.y = karistir(hedefKonum.y, -0.070, k);
      hedefKonum.z = karistir(hedefKonum.z, -0.205, k);
      hedefAci.x = karistir(hedefAci.x, 0.10, k);
      hedefAci.y = karistir(hedefAci.y, 0.16, k);
    }

    // yere yatma: silah aşağı ve içeri alınır
    const yat = baglam.yatmaOrani ?? 0;
    if (yat > 0.001) {
      hedefKonum.y -= 0.055 * yat;
      hedefKonum.z += 0.045 * yat;
      hedefAci.x += 0.1 * yat;
    }
    // yana yaslanma: silah gövdeyle birlikte yatar
    const yan = baglam.yanEgim ?? 0;
    if (Math.abs(yan) > 0.001) {
      hedefKonum.x -= yan * 0.045;
      hedefAci.z += yan * 0.16;
    }

    // şarjör değiştirme animasyonu
    if (this.sarjorDegistiriyor && this.model.hareketli?.serit) {
      /* şeritli: silah yatık kalkar, iş üstten görünür */ const p = this.sarjorIlerleme, k = Math.min(1, p / 0.08) * Math.min(1, (1 - p) / 0.08), e = k * k * (3 - 2 * k), v = Math.exp(-(((p - 0.795) / 0.02) ** 2));
      hedefKonum.x -= 0.035 * e; hedefKonum.y += (-0.015 - v * 0.012) * e; hedefKonum.z -= 0.05 * e; hedefAci.x += 0.20 * e; hedefAci.y += 0.30 * e; hedefAci.z += 0.34 * e;
    } else if (this.sarjorDegistiriyor && this.model.roketatar) {
      /* namlu içeri ve aşağı iner, roket ekranın ortasında takılır */ const p = this.sarjorIlerleme, k = Math.min(1, p / 0.16) * Math.min(1, (1 - p) / 0.16), e = k * k * (3 - 2 * k), s = this.anahtar === 'sapan', it = Math.exp(-(((p - 0.66) / 0.03) ** 2));
      hedefKonum.x -= (s ? 0.02 : 0.075) * e; hedefKonum.y -= (s ? 0.05 : 0.055) * e; hedefKonum.z -= ((s ? 0.04 : 0.02) - it * 0.022) * e; hedefAci.x -= 0.16 * e; hedefAci.y += (s ? 0.30 : 0.62) * e; hedefAci.z += (s ? 0.30 : 0.12) * e;
    } else if (this.sarjorDegistiriyor) {
      const [k, a] = this.model.hareketli.revolver ? revolverPozu(this.sarjorIlerleme) : degisimPozu(this.sarjorIlerleme, this.bosSarjorMuydu, this.degisim?.pompa, this.degisim?.tabanca); hedefKonum.x += k[0]; hedefKonum.y += k[1]; hedefKonum.z += k[2]; hedefAci.x += a[0]; hedefAci.y += a[1]; hedefAci.z += a[2];
    }

    /* elle atılan: kol geri gerilir, savrulur, yenisi alttan gelir */
    if (this.model.patlayici && this.atis) {
      const P = this.atis; const eb = this.anahtar === 'elbombasi'; P.kur = yaklas(P.kur, P.tut && (!eb || P.pim > 0.62) ? 1 : 0, P.tut ? (eb ? 6.5 : 9) : 16, dt); if (P.at > 0) P.at = Math.max(0, P.at - dt / (this.anahtar === 'c4' ? 0.62 : ATIS_SURE)); P.bas = Math.max(0, (P.bas ?? 0) - dt * 3.2); const h = this.model.hareketli, k = P.kur, a = P.at, sav = a > 0.62 ? (1 - a) / 0.38 : a > 0 ? Math.max(0, (a - 0.30) / 0.32) : 0, alt = a > 0 && a < 0.34 ? Math.sin(a / 0.34 * Math.PI) : 0, c4 = this.anahtar === 'c4', var_ = (this.sarjordaki ?? 0) + (this.yedek ?? 0) > 0;
      if (c4) { hedefKonum.z -= 0.20 * sav; hedefKonum.y += 0.03 * sav; hedefKonum.x -= 0.07 * sav; hedefAci.x -= 0.35 * sav; hedefKonum.y -= 0.20 * alt; } else if (P.tut && P.kur > 0.5 && !P._ger) { P._ger = true; ses.savur?.(false); } if (!P.tut) P._ger = false; if (P.bas > 0) { hedefKonum.y += 0.035 * P.bas; hedefKonum.z -= 0.03 * P.bas; hedefAci.x += 0.12 * P.bas; }
      h.govde.visible = P.firlatti ? a <= (c4 ? 0.20 : 0.40) && var_ : var_ || a > 0; if (a <= 0) P.firlatti = false; if (eb) this._pimCek(P, h, dt); if (h.alev) h.alev.visible = !!P.tut || (a > 0.8 && !P.firlatti); if (h.kLamba) h.kLamba.visible = P.bas > 0 || this.tutulsun;
    }

    // çekme animasyonu
    if (this.cekmeIlerleme < 1) {
      const p = 1 - this.cekmeIlerleme;
      const e = p * p;
      hedefKonum.y -= 0.34 * e;
      hedefKonum.z += 0.12 * e;
      hedefAci.x -= 0.7 * e;
      hedefAci.z += 0.4 * e;
    }

    /* ---- içecek: kadeh ağza kalkar, tabak sol elde bekler ---- */
    if (this.model.icecek && this.model.hareketli.kadeh) {
      const a = this._icecekDurum?.kaldirma ?? 0, k = a * a * (3 - 2 * a);
      hedefKonum.y -= 0.045 * k; hedefKonum.z -= 0.02 * k;
      kadehiKaldir(this, dt); kadehiFirlat(this, hedefKonum, hedefAci);
    }

    /* ---- atölye duruşu ----
       Y atölyesi açıkken silah ekranın ortasına kaldırılır ve
       yan profilden gösterilir: taktığın parçaları görebilesin. */
    if (this.atolyede) {
      this._atolyeOran = Math.min(1, (this._atolyeOran ?? 0) + dt * 4);
    } else if (this._atolyeOran) {
      this._atolyeOran = Math.max(0, this._atolyeOran - dt * 4);
    }
    if (this._atolyeOran > 0.001) {
      const a = this._atolyeOran;
      /* Hedefi tamamen değiştir: nefes/yürüme salınımı karışmasın. */
      hedefKonum.x = karistir(hedefKonum.x, -0.01, a);
      hedefKonum.y = karistir(hedefKonum.y, 0.015, a);
      hedefKonum.z = karistir(hedefKonum.z, -0.86, a);   // kameradan uzak
      hedefAci.x = karistir(hedefAci.x, 0.05, a);
      hedefAci.y = karistir(hedefAci.y, -1.30, a);       // yan profil
      hedefAci.z = karistir(hedefAci.z, 0.03, a);
    }

    // denetleme animasyonu
    if (this.denetliyor) {
      const p = this.denetleIlerleme;
      const kavis = Math.sin(p * Math.PI);
      if (this.anahtar !== 'bicak') {
        hedefKonum.x -= 0.09 * kavis;
        hedefKonum.y -= 0.03 * kavis;
        hedefKonum.z += 0.1 * kavis;
        hedefAci.y += 1.15 * kavis;
        hedefAci.z += 0.25 * kavis;
      }
    }

    // savurma animasyonu (yumruk; bıçağınki Bicak.js'te)
    if (this.savuruyor && !this.bicakOyunu) {
      const p = this.savurmaIlerleme;
      const yon = this.savurmaSagMi ? 1 : -1;
      // hazırlık (0-0.3) -> vuruş (0.3-0.55) -> dönüş
      let ileri, aci;
      if (p < 0.3) {
        const t = p / 0.3;
        ileri = -0.1 * t;
        aci = 0.7 * t * yon;
      } else if (p < 0.55) {
        const t = (p - 0.3) / 0.25;
        ileri = karistir(-0.1, 0.34, t * t);
        aci = karistir(0.7 * yon, -0.55 * yon, t);
      } else {
        const t = (p - 0.55) / 0.45;
        ileri = karistir(0.34, 0, t);
        aci = karistir(-0.55 * yon, 0, t);
      }
      hedefKonum.z -= ileri;
      hedefKonum.x += aci * 0.1;
      hedefKonum.y += Math.sin(p * Math.PI) * 0.06;
      hedefAci.y += aci * 0.9;
      hedefAci.z += aci * 0.5;
      hedefAci.x -= Math.sin(p * Math.PI) * 0.35;
    }

    // geri tepme (görsel)
    hedefKonum.z += this.gorselGeri;
    hedefAci.x -= this.gorselGeri * 2.1;
    hedefAci.z += this.gorselDonus * 0.6;

    // sallanma, bob, nefes
    /* silahın kütlesi, adımı, nefesi yumuşatmanın üstüne biner: SilahHissi.js */ void bobX; void bobY; void nefesX; void nefesY;

    /* sigara: nefes çekerken el ağza gelir */
    if (this.model.sigara) { const n = this._sg?.dalVar && this._sg.nefes > 0 ? 1 : 0; this._agz = yaklas(this._agz ?? 0, n, 5.5, dt); const k = this._agz; if (k > 0.004) this._agzaGotur(k * k * (3 - 2 * k), hedefKonum, hedefAci);
      /* öksürük: el ağızdan uzaklaşır, her nöbette sarsılır */ const ok = this._sg?.oks > 0 ? 1 : 0; this._okE = yaklas(this._okE ?? 0, ok, 7, dt); if (this._okE > 0.004) { const z = this._okE, t = 2.45 - (this._sg?.oks ?? 0), v = OKSURUK.reduce((a, b) => a + (t > b ? Math.exp(-(t - b) * 9) : 0), 0); hedefKonum.x += 0.035 * z; hedefKonum.y -= (0.070 + 0.030 * v) * z; hedefKonum.z += (0.020 + 0.018 * v) * z; hedefAci.x += (0.12 + 0.10 * v) * z; hedefAci.z -= 0.16 * z; }
      /* fiske: bilek içeri kurulur, sonra dışarı ve yukarı savrulur */ const at = this._sg?.at ?? 0; if (at) { const [y, f] = fiske(at); hedefKonum.x += -0.050 * y + 0.060 * f; hedefKonum.y += 0.030 * y + 0.050 * f; hedefKonum.z += 0.035 * y - 0.050 * f; hedefAci.z += 0.42 * y - 0.55 * f; hedefAci.y += 0.38 * y - 0.42 * f; hedefAci.x += -0.10 * y + 0.24 * f; } }

    // zıplama / düşme tepkisi

    /* dal dudaktayken koşu ve dönüş onu ağızdan çıkarmaz */
    if (this.paketOyunu?.aktif) { const k = 0.9; hedefKonum.lerp(this.belKonum, k); hedefAci.x += (this.belAci.x - hedefAci.x) * k; hedefAci.y += (this.belAci.y - hedefAci.y) * k; hedefAci.z += (this.belAci.z - hedefAci.z) * k; }

    const yumusakHiz = this.savuruyor ? 34 : 18; const his = (this.his ??= new SilahHissi(this)); his.al(this.tasiyici); atisKoluAl(this.tasiyici);
    this.tasiyici.position.lerp(hedefKonum, 1 - Math.exp(-yumusakHiz * dt));
    this.tasiyici.rotation.x = yaklas(this.tasiyici.rotation.x, hedefAci.x, yumusakHiz, dt);
    this.tasiyici.rotation.y = yaklas(this.tasiyici.rotation.y, hedefAci.y, yumusakHiz, dt);
    this.tasiyici.rotation.z = yaklas(this.tasiyici.rotation.z, hedefAci.z, yumusakHiz, dt);
    /* elle atış: savuruş yumuşatmanın üstüne biner; bırakınca parmaklar açılır */
    this._atisD = null; if (this.model.patlayici && this.atis && this.anahtar !== 'c4') { const P = this.atis; this._atisD = atisKoluYaz(this.tasiyici, P, baglam.zaman ?? 0); const tt = this.model.elTutuslari?.sag, ac = P.firlatti && P.at > 0.40 ? Math.min(1, (0.83 - P.at) / 0.10) : 0; if (this.eller?.sag && tt?.parmakBukumu && (ac > 0 || this._atAc > 0)) { this._atAc = Math.max(0, ac); this.eller.sag.parmaklariAyarla(tt.parmakBukumu.map((b) => b.map((q, i) => (i < 3 ? q * (1 - 0.72 * this._atAc) : q))), (tt.basparmakBukumu ?? [0.2, 0, 0.3, 0.3]).map((q) => q * (1 - 0.8 * this._atAc))); } }
    if (!this.atolyede) his.yaz(this.tasiyici, dt, baglam, this.nisanOrani);
  }

  /**
   * Dalı ağza götürür: taşıyıcı öyle döner ki filtrenin dibi dudağa
   * (ekranın altına) girsin, közü ileri baksın. El dalı tuttuğu yerden gelir.
   */
  _agzaGotur(k, konum, aci) {
    const g = this._agzG ??= { D: new THREE.Matrix4(), dq: new THREE.Quaternion(), q: new THREE.Quaternion(), h: new THREE.Quaternion(), a: new THREE.Vector3(), p: new THREE.Vector3(), s: new THREE.Vector3(), yon: new THREE.Vector3(-0.05, 0.30, -1).normalize(), e: new THREE.Euler() };
    const dal = this.model.hareketli.dal; dal.updateWorldMatrix(true, false); g.D.copy(this.tasiyici.matrixWorld).invert().multiply(dal.matrixWorld); g.D.decompose(g.p, g.dq, g.s);
    g.q.setFromEuler(g.e.copy(aci)); g.a.set(0, 1, 0).applyQuaternion(g.dq).applyQuaternion(g.q); g.h.setFromUnitVectors(g.a, g.yon).multiply(g.q);
    g.p.set(0, -0.032, 0).applyMatrix4(g.D).applyQuaternion(g.h); g.s.set(0.005, -0.052, -0.055).sub(g.p);
    konum.lerp(g.s, k); g.e.setFromQuaternion(g.q.slerp(g.h, k), aci.order ?? 'XYZ'); aci.set(g.e.x, g.e.y, g.e.z);
  }

  /* ------------------------------------------------------------
     Dürbün büyütmesi (nişan alırken fare tekerleği)

     Oyuncu nişandayken tekerlek silah değiştirmez, büyütmeyi
     ayarlar. Değişken büyütmeli optiklerde (2x ve üstü) gerçek
     dürbünlerdeki gibi kademesiz yakınlaşma sağlar.
     ------------------------------------------------------------ */
  durbunZoomYapabilir() {
    return this.nisanOrani > 0.45 && (this.tanim.buyutme ?? 1) > 1.2;
  }

  /** Değişmeyen taban nişan FOV'u (zoom buna göre ölçülür). */
  get _nisanFovTemel() {
    if (this.__fovTemel === undefined) {
      this.__fovTemel = this.tanim.nisanFovEnCok ?? this.tanim.nisanFov ?? 55;
    }
    return this.__fovTemel;
  }

  /** Tekerlek zoom'u uygulanmış etkin nişan FOV'u. */
  get etkinNisanFov() {
    return this._durbunFov ?? this.tanim.nisanFov ?? 55;
  }

  /**
   * HATA: eskiden yeni FOV doğrudan this.tanim.nisanFov'a
   * yazılıyordu. Tanım bir sonraki hesapta yeniden üretilince
   * nisanFovEnCok da aynı değere eşitleniyor, büyütme oranı
   * HER ZAMAN 1.0x çıkıyor ve ekrana üst üste "BÜYÜTME 1.0x"
   * bildirimleri yığılıyordu. Artık tanım hiç değiştirilmiyor.
   * @param {number} yon +1 yakınlaş, -1 uzaklaş
   */
  durbunZoomDegistir(yon) {
    const temel = this._nisanFovTemel;
    const enAz = Math.max(4, this.tanim.nisanFovEnAz ?? temel / 3);
    const simdi = this._durbunFov ?? temel;
    /* Oransal adım: yüksek büyütmede ince, düşükte kaba. */
    this._durbunFov = kistir(simdi * (yon > 0 ? 0.84 : 1 / 0.84), enAz, temel);
    return this.durbunBuyutmesi;
  }

  /** Etkin büyütme (HUD için): optik büyütmesi × tekerlek zoom'u. */
  get durbunBuyutmesi() {
    const temel = this._nisanFovTemel;
    return (this.tanim.buyutme ?? 1) * (temel / Math.max(1, this.etkinNisanFov));
  }

  /** Roketatar: sol el roketi (Sapan'da dolu kovanı) alttan getirir, takar, çevirip oturtur. */
  _roketDoldur(dt, h) {
    const p = this.sarjorDegistiriyor ? kistir(this.sarjorIlerleme, 0, 1) : -1, yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, Y = h.yukYeri, rpg = this.anahtar === 'rpg7', el = this.eller?.sol, tut = this.model.elTutuslari.sol, tasi = this.model.elTutuslari.tasi;
    if (p < 0) { h.yuk.position.copy(Y); h.yuk.rotation.x = 0; h.yuk.visible = rpg ? this.sarjordaki > 0 : true; if (h.ekranYaz) sapanEkrani(h, this.sarjordaki > 0 ? this.kilitDurum ?? 'hazir' : 'bos', this.kilitOran ?? 0); if (el) { el.grup.position.lerp(tut.konum, 1 - Math.exp(-13 * dt)); if (this._solBozuk) { this._solBozuk = false; el.grup.rotation.copy(tut.aci); this._parmaklariKur(el, tut); } } return; }
    /* duraklar: [an, ileri, yukarı, yana, dönüş] */ const D = this._rkD ??= rpg ? [[0.10, 0.16, -0.62, -0.16, -0.5], [0.34, 0.34, -0.16, -0.05, -0.5], [0.46, 0.285, 0, 0, -1.1], [0.64, 0, 0, 0, -1.1], [0.76, 0, 0, 0, 0], [1, 0, 0, 0, 0]] : [[0.06, 0, 0, 0, 0], [0.11, 0, 0.012, 0, 0.18], [0.15, 0.03, 0.045, -0.03, 0.22], [0.34, 0.12, -0.66, 0.10, -0.9], [0.52, 0.15, 0.075, -0.02, -0.40], [0.60, 0.10, 0.050, 0, -0.10], [0.67, 0.004, 0.006, 0, 0], [0.70, 0, 0, 0, 0], [1, 0, 0, 0, 0]];
    let i = 1; while (i < D.length - 1 && p > D[i][0]) i++; const a = D[i - 1], b = D[i], t = yum(a[0], b[0], p), g = (k) => karistir(a[k], b[k], t), x = g(1), y = g(2), z = g(3); h.yuk.visible = rpg ? p > 0.09 : true; h.yuk.position.set(Y.x + x, Y.y + y, Y.z + z); h.yuk.rotation.x = g(4); if (h.ekranYaz) sapanEkrani(h, p > 0.74 ? 'hazir' : 'bos'); if (!rpg && this.bosSarjorMuydu !== false) { /* boş kovan düşer, yenisi sağ alttan gelir */ if (p > 0.15 && !this._kvn) { this._kvn = true; this.kovanDustu?.(); } if (p < 0.05) this._kvn = false; h.yuk.visible = p < 0.15 || p > 0.34; }
    const tak = rpg ? 0.62 : 0.67; if (p > tak && !this._rkSes) { this._rkSes = true; ses.sarjor('tak'); } else if (p < 0.5) this._rkSes = false;
    if (!el) return; const k = rpg ? yum(0.02, 0.10, p) * (1 - yum(0.80, 0.94, p)) : 1, e = el.grup.position, yx = rpg ? x + Y.x : x, q = rpg ? Math.sin(kistir((p - 0.80) / 0.14, 0, 1) * Math.PI) * 0.05 : 0; e.set(karistir(tut.konum.x, tasi.konum.x + yx, k), karistir(tut.konum.y, tasi.konum.y + y, k) - q, karistir(tut.konum.z, tasi.konum.z + z, k)); el.kavra(karistir(0.78, 0.72, k)); this._solBozuk = true;
  }

  /**
   * Şeritli makineli: kapak arkadan kalkar, boş sandık iner, yenisi takılır,
   * şerit tepsiye yatırılır, kapak kapanır, kurma kolu çekilir.
   */
  _seritliDegisim(dt, h) {
    const p = this.sarjorDegistiriyor ? kistir(this.sarjorIlerleme, 0, 1) : -1, yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, S = h.serit, el = this.eller?.sol, tut = this.model.elTutuslari.sol;
    const ac = p < 0 ? 0 : yum(0.05, 0.13, p) * (1 - yum(0.755, 0.795, p)); h.kapak.rotation.z = p < 0 ? yaklas(h.kapak.rotation.z, 0, 24, dt) : -1.22 * ac;
    if (p < 0) {
      this._srt = Math.max(0, (this._srt ?? 0) - dt / 0.055); if (this._atilanSay !== this.sarjordaki) { if (this.sarjordaki < (this._atilanSay ?? 0)) { this._srt = 1; S.atilan++; } this._atilanSay = this.sarjordaki; }
      S.yaz(this.sarjordaki, this._srt); h.sarjor.visible = true; h.sarjor.position.set(0, 0, 0); h.sarjor.rotation.z = 0; if (el) { el.grup.position.lerp(tut.konum, 1 - Math.exp(-13 * dt)); if (this._solBozuk) { this._solBozuk = false; this._parmaklariKur(el, tut); } } return;
    }
    const in_ = yum(0.16, 0.30, p), cik = yum(0.35, 0.50, p), y = p < 0.33 ? -0.34 * in_ : -0.34 * (1 - cik); h.sarjor.position.set(p < 0.33 ? -0.05 * in_ : -0.05 * (1 - cik), y, 0); h.sarjor.rotation.z = -0.35 * (p < 0.33 ? in_ : 1 - cik); h.sarjor.visible = p < 0.31 || p > 0.35;
    if (p < 0.14) S.yaz(this.sarjordaki, 0); else if (p < 0.52) S.yaz(0, 0, 0); else { S.atilan = 0; S.yaz(99, 0, Math.max(0.001, yum(0.52, 0.70, p))); } this._atilanSay = this.tanim.sarjor; this._srt = 0;
    if (p > 0.77 && !this._kapakSes) { this._kapakSes = true; ses.sarjor('tak'); } else if (p < 0.5) this._kapakSes = false;
    if (!el) return; const z = h.seritYan || 1, K = h.kurmaYeri ?? [-0.04, -0.01, 1], bos = this.bosSarjorMuydu, kc = bos && p > 0.86 && p < 0.955 ? Math.sin((p - 0.86) / 0.095 * Math.PI) : 0; h.kurmaKolu.position.x = -kc * 0.06;
    /* sol elin durakları: [an, x, y, z] */ const D = [[0, tut.konum.x, tut.konum.y, tut.konum.z], [0.05, -0.150, 0.075, -0.030], [0.13, -0.085, 0.235, -0.030], [0.17, 0.030, -0.140, -0.020], [0.30, -0.030, -0.480, -0.020], [0.35, -0.030, -0.480, -0.020], [0.50, 0.030, -0.140, -0.020], [0.54, 0.020, -0.045, z * 0.062], [0.70, 0.020, 0.045, -z * 0.010], [0.735, -0.085, 0.235, -0.020], [0.795, -0.110, 0.085, -0.020], [0.855, K[0], K[1] + 0.006, K[2] * 0.075], [0.905, K[0] - 0.06 * (bos ? 1 : 0), K[1] + 0.006, K[2] * 0.075], [0.955, K[0], K[1] + 0.006, K[2] * 0.075], [1, tut.konum.x, tut.konum.y, tut.konum.z]];
    let i = 1; while (i < D.length - 1 && p > D[i][0]) i++; const a = D[i - 1], b = D[i], t = yum(a[0], b[0], p); el.grup.position.set(karistir(a[1], b[1], t), karistir(a[2], b[2], t), karistir(a[3], b[3], t)); el.kavra(p > 0.16 && p < 0.51 ? 0.62 : 0.86); this._solBozuk = true;
  }

  _parcaAnimasyonu(dt, baglam) {
    this.bicakOyunu?.guncelle(dt);
    const h = this.model.hareketli ?? {};
    /* Dürbün ekranı: 4x ve üstü her optikte açılır — eskiden
       yalnızca tek bir takviyeye bağlıydı, diğer dürbünlü
       silahlarda içinden bakılamıyordu. */
    /* HATA: dürbün ekranı yalnızca 4x ve üstünde, üstelik ancak
       nişan oranı 0.82'yi geçince açılıyordu. Silah kamerası
       nişan alırken dünya FOV'una kilitlendiği için 2x bir
       nişangâhta (ya da tekerlekle yakınlaştırılmış herhangi bir
       optikte) MODEL dev gibi büyüyor, ekranı kocaman siyah bir
       halka kaplıyordu. Artık ETKİN büyütmeye bakılıyor ve eşik
       düşürüldü: büyüten her optikte içinden bakılır. */
    const etkinBuyutme = this.durbunBuyutmesi;
    const durbunlu = this.tanim.durbunEkrani || etkinBuyutme >= 2.2;
    const durbunEkraniAcik = durbunlu && this.nisanOrani > 0.6;
    this.modelKok.visible = !durbunEkraniAcik;

    if (this.model.sigara && this.eller?.sag) {
      const po = this.paketOyunu, poz = this.model.elTutuslari.sag; po?.guncelle(dt);
      if (po?.sagda) { const h = this.model.hareketli; if (h.duman) h.duman.visible = false; const kz = this.cakmak?.koz ?? 1, y = po.aktif && kz > 0.02 && !!this.cakmak?.aktif || !!this._sg?.yandi; h.kor.visible = y; h.kul.visible = false; this.cakmak?.guncelle(dt, baglam); if (y && h.duman && kz > 0.6 && po.aktif) { h.duman.visible = true; h.dal.updateWorldMatrix(true, false); const e = baglam.bakisPitch ?? 0; h.duman.guncelle(dt, (this._korY ??= new THREE.Vector3()).set(0, 0.048, 0).applyMatrix4(h.dal.matrixWorld), (this._ustY ??= new THREE.Vector3()).set(0, Math.cos(e), Math.sin(e)), baglam.isikOrani ?? 0.8, 0.8); } }
      else {
        const el = this.eller.sag;
        const hiz = 14;
        const yumu = 1 - Math.exp(-hiz * dt);
        el.grup.position.lerp(poz.konum, yumu);
        el.grup.rotation.x = yaklas(el.grup.rotation.x, poz.aci.x, hiz, dt);
        el.grup.rotation.y = yaklas(el.grup.rotation.y, poz.aci.y, hiz, dt);
        el.grup.rotation.z = yaklas(el.grup.rotation.z, poz.aci.z, hiz, dt);
        const P = this._sigaraPoz;
        poz.parmakBukumu.forEach((d, i) => d.forEach((v, k) => { P.p[i][k] = yaklas(P.p[i][k], v, hiz, dt); }));
        poz.basparmakBukumu.forEach((v, k) => { P.b[k] = yaklas(P.b[k], v, hiz, dt); });
        /* durgunken nefes alır: parmaklar kıpırdar, arada külünü silkeler */
        const tt = this._sgT = (this._sgT ?? 0) + dt, dalda = !!this._sg?.dalVar, n = Math.sin(tt * 1.35);
        if (dalda && (this._kulS = (this._kulS ?? 7) - dt) <= -0.42) this._kulS = 8 + Math.random() * 9;
        const silk = dalda && this._kulS < 0 ? Math.sin(-this._kulS / 0.42 * Math.PI * 2) : 0;
        /* fiske: işaret ve orta parmak kıvrılıp başparmağa yaslanır, sonra birden açılır */ const at = this._sg?.at ?? 0, [fy, ff] = at ? fiske(at) : [0, 0]; el.parmaklariAyarla(P.p.map((d, i) => d.map((v, k) => (k === 3 ? v : v + (i < 2 ? fy * [0.42, 0.50, 0.26][k] - ff * [0.24, 0.40, 0.22][k] : 0) + (Math.sin(tt * 0.83 + i * 0.75 + k * 0.5) * 0.020 + n * 0.012) * (1 + k * 0.4) + (i < 2 && k === 0 ? silk * 0.10 : 0)))), P.b.map((v, k) => v + fy * [0.30, -0.10, 0.34, 0.20][k] - ff * [0.05, 0, 0.12, 0.10][k] + Math.sin(tt * 0.71 + k) * 0.018 - (k === 2 ? Math.abs(silk) * 0.16 : 0)));
        el.grup.position.y += n * 0.00045; el.grup.rotation.z += n * 0.0011 + silk * 0.004;
        const du = this.model.hareketli.duman; const yanik = dalda && !!this._sg.yandi && !this._sg.firladi, kz = this.cakmak?.koz ?? 1; this.model.hareketli.kul.visible = yanik && !this.cakmak?.aktif; if (dalda && !yanik && kz < 0.02) this.model.hareketli.kor.material.color.setRGB(0.20, 0.12, 0.055); else this.model.hareketli.kor.visible = true; this.cakmak?.guncelle(dt, baglam); if (du) { du.visible = yanik; if (yanik) { this.model.hareketli.dal.updateWorldMatrix(true, false); const kr = (this._korY ??= new THREE.Vector3()).set(0, (this.model.hareketli.kul?.position.y ?? 0.05) + 0.006, 0).applyMatrix4(this.model.hareketli.dal.matrixWorld), e = baglam.bakisPitch ?? 0; du.guncelle(dt, kr, (this._ustY ??= new THREE.Vector3()).set(0, Math.cos(e), Math.sin(e)), baglam.isikOrani ?? 0.8, this._sg.nefes > 0 ? 0.45 : 1); } }
      }
    }

    if (h.durbunLensleri) {
      const lensGizli = this.nisanOrani > 0.55;
      for (const lens of h.durbunLensleri) lens.visible = !lensGizli;
    }

    // tetik
    if (h.tetik) {
      const cekili = this.atesEdiyor && this.mermiVar && !this.sarjorDegistiriyor;
      h.tetik.rotation.z = yaklas(h.tetik.rotation.z, cekili ? -0.35 : 0, 26, dt);
    }

    // sürgü geri gitme
    if (h.surgu) {
      const geri = this._surguGeri ?? 0;
      const mesafe = this.model.surguYolu ?? 0.016;
      h.surgu.position.x = -geri * mesafe;
      // boş şarjörde sürgü açık kalsın
      if (this.sarjordaki === 0 && !this.sarjorDegistiriyor && this.model.surguYolu) {
        h.surgu.position.x = -mesafe * 0.82;
      }
    }

    // kurma kolu
    if (h.kurmaKolu && !(this.sarjorDegistiriyor && this.degisim)) h.kurmaKolu.position.x = yaklas(h.kurmaKolu.position.x, 0, 20, dt);

    if (this.model.icecek) icecekCiz(this, dt, baglam);
    if (h.serit) { this._seritliDegisim(dt, h); this.kollariBagla(); return; }
    if (this.model.roketatar) { this._roketDoldur(dt, h); this.kollariBagla(); return; }

    /* şarjör ve sol el: Degisim.js */
    if (h.revolver) { (this.revolver ??= new RevolverOyunu(this)).guncelle(dt); this.kollariBagla(); return; }
    if (h.sarjor && this.eller?.sol && !this.savuruyor) { this.degisim ??= new Degisim(this); this.degisim.guncelle(dt); }
    else if (this.eller?.sol && !this.savuruyor) { const t = this.model.elTutuslari?.sol; if (t) this.eller.sol.grup.position.lerp(t.konum, 1 - Math.exp(-16 * dt)); }

    // yumruk: vuran el öne çıkar
    if (this.model.yumruk && this.eller?.sag) {
      const vuran = this.savurmaSagMi ? this.eller.sag : this.eller.sol;
      const bekleyen = this.savurmaSagMi ? this.eller.sol : this.eller.sag;
      const temelSag = YUMRUK_SAG;
      const temelSol = YUMRUK_SOL;
      if (this.savuruyor) {
        const p = this.savurmaIlerleme;
        let ileri;
        if (p < 0.28) ileri = -0.06 * (p / 0.28);
        else if (p < 0.5) ileri = karistir(-0.06, 0.28, (p - 0.28) / 0.22);
        else ileri = karistir(0.28, 0, (p - 0.5) / 0.5);
        const hedef = (this.savurmaSagMi ? temelSag : temelSol).clone();
        hedef.x += ileri;
        vuran.grup.position.lerp(hedef, 1 - Math.exp(-30 * dt));
        bekleyen.grup.position.lerp(this.savurmaSagMi ? temelSol : temelSag, 1 - Math.exp(-14 * dt));
      } else {
        this.eller.sag.grup.position.lerp(temelSag, 1 - Math.exp(-12 * dt));
        this.eller.sol.grup.position.lerp(temelSol, 1 - Math.exp(-12 * dt));
      }
    }
    this.kollariBagla();
  }

  /** Önkollar ekran dışındaki dirseklere uzanır (her kare). */
  kollariBagla() {
    if (!this.modelKok.visible) return;
    this.eller?.sag?.kolBagla(this._atisD ?? null);
    this.eller?.sol?.kolBagla();
  }

  /* ------------------------------------------------------------
     HUD verisi
     ------------------------------------------------------------ */
  hudVerisi() {
    return {
      ad: this.tanim.ad,
      ikon: this.tanim.ikon,
      takili: this.tanim.takviyeler ?? [],
      sarjor: this.tanim.sarjorsuz ? '∞' : this.sarjordaki,
      yedek: this.tanim.sarjorsuz ? '—' : this.tanim.paket ? 'dal' : this.yedek,
      bos: !this.tanim.sarjorsuz && this.sarjordaki === 0,
      atisModu: ATIS_MODU[this.atisModu]?.ad ?? '',
      sarjorDegistiriyor: this.sarjorDegistiriyor,
      sarjorIlerleme: this.sarjorIlerleme,
      nisanOrani: this.nisanOrani, kosuOrani: this._kosuOran ?? 0,
      durbunEkrani: (this.tanim.durbunEkrani || this.durbunBuyutmesi >= 2.2)
        && this.nisanOrani > 0.6,
      buyutme: this.durbunBuyutmesi,
      durbunAyarlanabilir: (this.tanim.buyutme ?? 1) > 1.2,
      sacilma: Math.min(
        karistir(this.tanim.sacilma.bel, this.tanim.sacilma.nisan, this.nisanOrani)
        + (this.sacilmaBirikimi ?? 0),
        this.tanim.sacilma.enFazla
      )
    };
  }

  yikim() {
    this.motor.silahSahnesi.remove(this.kok);
    this.kok.traverse((n) => n.geometry?.dispose?.());
  }
}

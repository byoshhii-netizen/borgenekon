/* ============================================================
   BORGENEKON — silah denetleyicisi
   Ateş etme, şarjör değiştirme, nişan alma, geri tepme,
   saçılma, sallanma, çekme/kaldırma ve yakın dövüş animasyonu.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { silahiHesapla, ATIS_MODU, bolgeHasari } from './WeaponRegistry.js';
import { modelYap, elYap } from './ViewModel.js';
import { kistir, karistir, yaklas, rastgele, isaretliRastgele, gauss } from '../core/Utils.js';

/* Kalça (bel) ve nişan konumları */
/* Silah gövdesi +X yönünde modellenir ve taşıyıcıda +Y çevresinde
   90° döndürülür; bu yüzden dipçik taşıyıcının +Z tarafında kalır.
   Taşıyıcı yeterince ileri alınmazsa dipçik merceğin içine girer. */
const BEL_KONUM = new THREE.Vector3(0.168, -0.162, -0.50);
const BEL_ACI = new THREE.Euler(0.02, -0.075, 0.015);
/* Koşu duruşu: silah SOLA doğru yatırılır (namlu sol-aşağı),
   dipçik sağ koltukaltına gelir. */
const KOSU_KONUM = new THREE.Vector3(0.10, -0.235, -0.44);
const KOSU_ACI = new THREE.Euler(-0.2, 0.62, -0.42);

/* Yumruk duruşunda ellerin model uzayındaki temel konumları */
const YUMRUK_SAG = new THREE.Vector3(0.44, -0.135, 0.125);
const YUMRUK_SOL = new THREE.Vector3(0.53, -0.105, -0.118);

export class Silah {
  constructor(anahtar, motor, { takviyeler = [], baslangicMermi = null } = {}) {
    this.anahtar = anahtar;
    this.motor = motor;
    this.tanim = silahiHesapla(anahtar, takviyeler);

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
    this.gorselOlcek = anahtar === 'el' ? 0.82 : (anahtar === 'bicak' ? 0.78 : 0.86);
    this.modelKok.scale.setScalar(this.gorselOlcek);

    this.model = modelYap(anahtar, takviyeler);
    this.modelKok.add(this.model.grup);
    this.tasiyici.add(this.modelKok);
    this.kok.add(this.tasiyici);

    this._elleriKur();
    this._konumlariHesapla();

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
      /* Sıkı yumruk: parmak uçları avuç içine girsin diye kavrama
         1'in üstünde verilir. Bileğe de sargı eklenir. */
      const SIKI = [1.34, 1.4, 1.38, 1.32];
      const sag = elYap('sag', true, { sargi: true });
      sag.grup.position.copy(YUMRUK_SAG);
      sag.grup.rotation.set(0.05, 0.58, 0.46);
      sag.parmaklariAyarla(SIKI, 1.05);
      this.modelKok.add(sag.grup);

      const sol = elYap('sol', true, { sargi: true });
      sol.grup.position.copy(YUMRUK_SOL);
      sol.grup.rotation.set(-0.05, -0.54, 0.42);
      sol.parmaklariAyarla(SIKI, 1.05);
      this.modelKok.add(sol.grup);

      this.eller.sag = sag;
      this.eller.sol = sol;
      return;
    }

    for (const taraf of ['sag', 'sol']) {
      /* Sol (destek) el silahın ucunda havada duruyor gibi
         görünüyordu; ateşli silahlarda yalnızca kabzayı tutan
         sağ el çizilir. */
      if (taraf === 'sol' && this.tanim.tur === 'atesli') continue;
      const tutus = this.model.sigara && taraf === 'sag'
        ? (t.paket ?? t[taraf])
        : t[taraf];
      if (!tutus) continue;
      const el = elYap(taraf);
      el.grup.position.copy(tutus.konum);
      el.grup.rotation.copy(tutus.aci);
      // Avuç, önkoldan bağımsız döner: parmak sarma düzlemi
      // kabzanın eksenine dik gelsin diye.
      if (tutus.avucAci) {
        el.avucAcisi(tutus.avucAci.x, tutus.avucAci.y, tutus.avucAci.z);
      }
      if (tutus.parmakBukumu) {
        el.parmaklariAyarla(tutus.parmakBukumu, tutus.basparmakBukumu ?? 0.6);
      } else {
        el.kavra(tutus.kavrama ?? 0.9, tutus.basKavrama ?? 0.6);
      }
      if (this.model.sigara && taraf === 'sag') {
        this._sigaraElBukum = [...(tutus.parmakBukumu ?? [0.8, 0.85, 0.9, 0.95])];
        this._sigaraBasparmakBukum = tutus.basparmakBukumu ?? 0.85;
        /* Sigara dalını İŞARET PARMAĞININ orta boğumuna bağla.
           Böylece el nereye giderse sigara da oraya gider; eskiden
           model köküne sabitlenmişti ve avuçtan kopuk, havada
           duruyordu. */
        this._daliEleBagla(el);
      }
      this.modelKok.add(el.grup);
      this.eller[taraf] = el;
    }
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
    const isaretParmak = el.parmaklar[0];
    /* eklemler[0] = ilk (proksimal) boğum. Sigara iki parmağın
       KÖKÜNDE sıkışır, uçları arasında değil: böylece yanan uç
       parmak uçlarının ötesine taşar ve ekranda görünür. */
    const bogum = isaretParmak?.eklemler?.[0];
    if (!bogum) return;
    const taraf = el.grup.name === 'el-sol' ? -1 : 1;
    dal.position.z = -taraf * 0.0082;      // işaret ve orta parmağın tam ortası
    bogum.add(dal);
  }

  /* ------------------------------------------------------------
     ZARLEMENT — sigara mekaniği
     Sol tık: paketten dal çıkar; basılı tutunca içer.
     Sağ tık basılı 0.65 sn: dalı yere atar.
     ------------------------------------------------------------ */
  sigaraGuncelle(dt, baglam) {
    const h = this.model.hareketli;
    if (!h?.dal) return null;
    const g = baglam.girdi;
    const s = this._sg ?? (this._sg = {
      dalVar: false, icme: 0, nefes: 0, atmaBar: 0, bitmis: 0, oksuruk: 0
    });
    let olay = null;

    const solBasili = !!baglam.atesBasili;
    const sagBasili = !!baglam.nisanBasili;

    /* --- dal çıkar --- */
    if (!s.dalVar) {
      h.dal.visible = false;
      h.paket.visible = true;
      if (baglam.atesTetik && (this.sarjordaki ?? 0) > 0) {
        s.dalVar = true; s.icme = 0; s.nefes = 0; s.bitmis = 0; s.atmaBar = 0;
        this.sarjordaki--;
        olay = { tur: 'dalCikti', kalan: this.sarjordaki };
      }
      this._sigaraDurum = { dalVar: false, nefes: 0, atmaBar: 0 };
      return olay;
    }

    h.dal.visible = true;
    h.paket.visible = false;

    /* --- içme --- */
    if (solBasili && s.bitmis < 1) {
      s.icme += dt;
      s.nefes = Math.min(1, s.nefes + dt / 2.0);     // 2 sn'de bar dolar
      s.bitmis = Math.min(1, s.bitmis + dt * 0.06);
      // kor parlar
      if (h.kor) h.kor.material.color.setRGB(1, 0.42 + Math.sin(s.icme * 9) * 0.1, 0.1);
      if (s.nefes >= 1) {
        // fazla kaçtı
        s.dalVar = false; s.nefes = 0; s.atmaBar = 0;
        h.dal.visible = false; h.paket.visible = true;
        olay = { tur: 'bogulma' };
      }
    } else {
      if (s.nefes > 0) {
        // nefesi bıraktı: duman
        if (s.nefes > 0.15) olay = { tur: 'duman', guc: s.nefes };
        s.nefes = 0;
      }
      if (h.kor) h.kor.material.color.setRGB(0.85, 0.24, 0.05);
    }

    /* --- atma --- */
    if (sagBasili && s.dalVar) {
      s.atmaBar = Math.min(1, s.atmaBar + dt / 0.65);
      if (s.atmaBar >= 1) {
        s.dalVar = false; s.atmaBar = 0; s.nefes = 0;
        h.dal.visible = false; h.paket.visible = true;
        olay = { tur: 'atildi' };
      }
    } else if (s.atmaBar > 0) {
      s.atmaBar = Math.max(0, s.atmaBar - dt * 1.6);
    }

    /* --- dal tükendi --- */
    if (s.bitmis >= 1 && s.dalVar) {
      s.dalVar = false;
      h.dal.visible = false; h.paket.visible = true;
      olay = olay ?? { tur: 'bitti' };
    }
    if (h.kor) {
      const korParlakligi = 1 - s.bitmis * 0.6;
      h.kor.material.color.setRGB(korParlakligi, korParlakligi * 0.42, 0.08);
    }

    this._sigaraDurum = { dalVar: s.dalVar, nefes: s.nefes, atmaBar: s.atmaBar, bitmis: s.bitmis };
    return olay;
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

    /* Görsel: bardak ağza kalkar, sıvı seviyesi düşer, buhar
       seviyeyle birlikte alçalır. */
    const h = this.model.hareketli ?? {};
    const toplam = t.yudumSayisi ?? 5;
    const doluluk = Math.max(0, (d.kalanYudum - d.bar) / toplam);
    if (h.sivi) {
      h.sivi.scale.y = Math.max(0.04, doluluk);
      h.sivi.visible = doluluk > 0.02 && kalanBardak > 0;
    }
    if (h.siviYuzey) {
      /* yüzey, gövdeyle birlikte alçalır */
      h.siviYuzey.position.y = (h.siviYuzey.userData.y0
        ?? (h.siviYuzey.userData.y0 = h.siviYuzey.position.y)) * Math.max(0.04, doluluk);
    }
    if (h.buhar) {
      h.buhar.visible = doluluk > 0.25 && kalanBardak > 0;
      h.buhar.position.y = -(1 - doluluk) * 0.03;
      for (let i = 0; i < h.buhar.children.length; i++) {
        const b = h.buhar.children[i];
        const f = (baglam.zaman ?? 0) * 0.9 + i * 1.4;
        b.position.x = Math.sin(f) * 0.006;
        b.position.z = Math.cos(f * 0.7) * 0.005;
      }
    }
    this._icecekDurum = {
      bar: d.bar, kaldirma: d.kaldirma, doluluk,
      kalanYudum: d.kalanYudum, kalanBardak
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
      this.belKonum.set(0.105, -0.175, -0.345);
      this.belAci.set(-0.12, 0.42, 0.10);
    }
    if (this.model.sigara) {
      /* Sigara elde tutulur: el, ekranın sağ alt üçte birinde
         rahatça görünsün. Eskiden çok aşağıdaydı, parmaklar
         kadrajın dışına taşıyordu. */
      this.belKonum.set(0.040, -0.052, -0.315);
      this.belAci.set(-0.34, 0.70, 0.24);
      this.nisanKonum = this.belKonum.clone();
      this.nisanAci = this.belAci.clone();
      this.tasiyici.position.copy(this.belKonum);
      this.tasiyici.rotation.copy(this.belAci);
      return;
    }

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
      if (Number.isFinite(arka)) {
        const ustSinir = -arka * this.gorselOlcek - 0.062;
        mesafe = kistir(Math.min(mesafe, ustSinir), 0.14, 0.34);
      }
      this.nisanKonum = new THREE.Vector3(0, -h, -mesafe);
      this.nisanAci = new THREE.Euler(0, 0, 0);
    } else {
      this.nisanKonum = this.belKonum.clone();
      this.nisanAci = this.belAci.clone();
    }

    if (this.anahtar === 'bicak') {
      /* Modelin +X ekseni, kökteki 90° Y dönüşüyle ileri bakar. */
      this.belKonum.set(0.125, -0.13, -0.30);
      this.belAci.set(0.3, 0.28, -0.08);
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
    this.sarjordaki--;
    if (this.atisModu === 'PATLAMALI') this.patlamaKalan--;

    /* ---- saçılma ---- */
    const s = this.tanim.sacilma;
    const hareketCarpan = kistir(baglam.hareketHizi / 4.6, 0, 1);
    const temelSacilma = karistir(s.bel, s.nisan, this.nisanOrani)
      + s.hareket * hareketCarpan * (1 - this.nisanOrani * 0.6)
      + (baglam.havada ? 2.6 : 0);
    // duruş: yatarken silah yere dayanır, saçılma belirgin düşer
    const durusAzalt = 1 - (baglam.yatmaOrani ?? 0) * 0.6 - (baglam.egilmeOrani ?? 0) * 0.18;
    const toplam = Math.min((temelSacilma + this.sacilmaBirikimi) * durusAzalt, s.enFazla);

    /* ---- yön ---- */
    const yon = baglam.bakisYonu.clone();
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
    const nisanAzalt = karistir(1, 0.68, this.nisanOrani);
    this.geriTepmeDikey += gt.dikey * nisanAzalt * rastgele(0.85, 1.15);
    this.geriTepmeYatay += gt.yatay * nisanAzalt * isaretliRastgele(1);
    this.gorselGeri += gt.kick;
    this.gorselDonus += gt.kick * rastgele(-1.4, 1.4);

    /* ---- ses ---- */
    const sesTuru = this.tanim.ses === 'tabanca' ? 'tabanca' : 'tufek';
    if (this.tanim.sesCarpan < 0.6) {
      // susturuculu: daha kısık, farklı karakter
      ses.sarjor('kurma', baglam.konum);
      ses.isabet('metal', baglam.konum);
    } else {
      ses.atis(sesTuru, baglam.konum);
    }

    /* ---- namlu alevi ---- */
    const alevBuyukluk = (this.tanim.namluAlev ?? 1) * (this.tanim.alevCarpan ?? 1);
    const yerel = new THREE.Vector3();
    this.kok.updateMatrixWorld(true);
    this.model.namluNoktasi.getWorldPosition(yerel);
    // silah sahnesi kameraya göre; yerel koordinat yeterli
    const dunyaNokta = baglam.namluDunyaKonumu ? baglam.namluDunyaKonumu : baglam.konum;
    baglam.balistik?.namluAlevi(yerel, alevBuyukluk, dunyaNokta);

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
          menzil: 120, dusmanlar: baglam.dusmanlar ?? [], izSiz: i > 0
        });
        if (v && !vurus) vurus = v;
      }
    } else {
      vurus = baglam.balistik?.atesEt(baglam.konum, yon, {
        menzil: 700,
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
  _savur(baglam) {
    if (this.savuruyor) return;
    this.savuruyor = true;
    this.savurmaIlerleme = 0;
    this.savurmaVurdu = false;
    this.savurmaSagMi = (this._savurmaSayac = (this._savurmaSayac ?? 0) + 1) % 2 === 1;
    ses.savur(this.anahtar === 'bicak' ? 'bicak' : 'yumruk', baglam.konum);
  }

  /* ------------------------------------------------------------
     Şarjör
     ------------------------------------------------------------ */
  sarjorDegistir() {
    if (this.tanim.sarjorsuz) return false;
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

    /* ---- nişan ---- */
    const nisanIstek = this.nisanda && !this.sarjorDegistiriyor && !this.savuruyor
      && !baglam.kosuyor && this.tanim.nisanAlabilir;
    const hiz = 1 / Math.max(0.05, this.tanim.nisanSuresi ?? 0.2);
    this.nisanOrani = yaklas(this.nisanOrani, nisanIstek ? 1 : 0, hiz * 2.4, dt);

    /* ---- şarjör ---- */
    if (this.sarjorDegistiriyor) {
      this.sarjorIlerleme += dt / this.sarjorSuresi;
      // ses aşamaları
      if (this._sarjorSesAsamasi === 0 && this.sarjorIlerleme > 0.42) {
        ses.sarjor('tak'); this._sarjorSesAsamasi = 1;
      }
      if (this._sarjorSesAsamasi === 1 && this.bosSarjorMuydu && this.sarjorIlerleme > 0.78) {
        ses.sarjor('kurma'); this._sarjorSesAsamasi = 2;
      }
      if (this.sarjorIlerleme >= 1) this._sarjorBitti();
    }

    /* ---- savurma ---- */
    if (this.savuruyor) {
      const sure = this.tanim.savurmaSuresi ?? 0.45;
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
      this.denetleIlerleme += dt / (this.anahtar === 'bicak' ? 1.25 : 1.6);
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
    this.yurumeFazi += dt * (baglam.kosuyor ? 13 : 9) * hareketSiddeti;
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
    if (kosuOran > 0.001) {
      hedefKonum.lerp(KOSU_KONUM, kosuOran * 0.85);
      hedefAci.x = karistir(hedefAci.x, KOSU_ACI.x, kosuOran * 0.85);
      hedefAci.y = karistir(hedefAci.y, KOSU_ACI.y, kosuOran * 0.85);
      hedefAci.z = karistir(hedefAci.z, KOSU_ACI.z, kosuOran * 0.85);
    }

    // sigara: içerken ağza kalkar
    /* İçecek (çay / kahve): sağ elde, bel hizasında, tabağıyla
       birlikte. Yudumlarken ağza doğru kalkar. */
    if (this.model.icecek) {
      this.belKonum.set(0.105, -0.175, -0.345);
      this.belAci.set(-0.12, 0.42, 0.10);
    }
    if (this.model.sigara) {
      const d = this._sigaraDurum;
      const kalk = d?.nefes > 0 ? 1 : 0;
      this._sigaraKalk = yaklas(this._sigaraKalk ?? 0, kalk, 14, dt);
      const k = this._sigaraKalk;
      hedefKonum.x = karistir(hedefKonum.x, 0.035, k);
      hedefKonum.y = karistir(hedefKonum.y, -0.06, k);
      hedefKonum.z = karistir(hedefKonum.z, -0.2, k);
      hedefAci.z = karistir(hedefAci.z, -0.35, k);
      hedefAci.y = karistir(hedefAci.y, 0.75, k);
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
    if (this.sarjorDegistiriyor) {
      const p = this.sarjorIlerleme;
      const kavis = Math.sin(Math.min(p, 1) * Math.PI);
      hedefKonum.y -= 0.14 * kavis;
      hedefKonum.x += 0.045 * kavis;
      hedefKonum.z += 0.03 * kavis;
      hedefAci.x += 0.42 * kavis;
      hedefAci.z += 0.5 * kavis;
      hedefAci.y -= 0.3 * kavis;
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

    /* ---- içecek: ağza kaldırma ---- */
    if (this.tanim.sinif === 'icecek' && this._icecekDurum?.kaldirma > 0.001) {
      const a = this._icecekDurum.kaldirma;
      hedefKonum.x = karistir(hedefKonum.x, -0.045, a);
      hedefKonum.y = karistir(hedefKonum.y, -0.075, a);
      hedefKonum.z = karistir(hedefKonum.z, -0.26, a);
      hedefAci.x = karistir(hedefAci.x, -0.5, a);
      hedefAci.y = karistir(hedefAci.y, 0.3, a);
      hedefAci.z = karistir(hedefAci.z, -0.55, a);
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
      if (this.anahtar === 'bicak') {
        /* Dönüş bıçağın KENDİSİNE uygulanır (_bicakCevir); taşıyıcı
           yalnızca eli havaya kaldırıp indirir. Eskiden taşıyıcı
           dönüyordu, el de bıçakla birlikte takla atıyordu. */
        hedefKonum.x -= 0.05 * kavis;
        hedefKonum.y += 0.13 * kavis;
        hedefKonum.z += 0.05 * kavis;
        hedefAci.x += 0.16 * kavis;
        hedefAci.y += 0.22 * kavis;
      } else {
        hedefKonum.x -= 0.09 * kavis;
        hedefKonum.y -= 0.03 * kavis;
        hedefKonum.z += 0.1 * kavis;
        hedefAci.y += 1.15 * kavis;
        hedefAci.z += 0.25 * kavis;
      }
    }

    // savurma animasyonu (bıçak / yumruk)
    if (this.savuruyor) {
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
    hedefKonum.x += this.sallanma.x * (1 - this.nisanOrani * 0.72) + bobX + nefesX;
    hedefKonum.y += this.sallanma.y * (1 - this.nisanOrani * 0.72) + bobY + nefesY;
    hedefAci.y += this.sallanma.x * 0.9 * (1 - this.nisanOrani * 0.72);
    hedefAci.x += this.sallanma.y * 0.9 * (1 - this.nisanOrani * 0.72);
    hedefAci.z += this.sallanma.x * 1.1 * (1 - this.nisanOrani * 0.72);

    // zıplama / düşme tepkisi
    if (baglam.dikeyHiz !== undefined) {
      hedefKonum.y -= kistir(baglam.dikeyHiz * 0.012, -0.06, 0.06);
    }

    const yumusakHiz = this.savuruyor ? 34 : 18;
    this.tasiyici.position.lerp(hedefKonum, 1 - Math.exp(-yumusakHiz * dt));
    this.tasiyici.rotation.x = yaklas(this.tasiyici.rotation.x, hedefAci.x, yumusakHiz, dt);
    this.tasiyici.rotation.y = yaklas(this.tasiyici.rotation.y, hedefAci.y, yumusakHiz, dt);
    this.tasiyici.rotation.z = yaklas(this.tasiyici.rotation.z, hedefAci.z, yumusakHiz, dt);
  }

  /* ------------------------------------------------------------
     BIÇAK ÇEVİRME — CS:GO tarzı
     Bıçak modeli ELDEN bağımsız döner: el `modelKok`a, bıçak
     `model.grup`a bağlı olduğu için yalnızca bıçak takla atar.
     Dönüş yumuşatmadan GEÇMEZ; sert ve okunur olur.
     ------------------------------------------------------------ */
  _bicakCevir(dt) {
    if (this.anahtar !== 'bicak' || !this.model?.grup) return;
    const g = this.model.grup;
    const el = this.eller?.sag;
    const yumusak = (t) => t * t * (3 - 2 * t);
    let aciZ = 0, aciX = 0, kavrama = null;

    if (this.denetliyor) {
      /* 0-0.12 havaya at · 0.12-0.80 iki tam takla · 0.80-1 yakala */
      const p = kistir(this.denetleIlerleme, 0, 1);
      if (p < 0.12) {
        aciZ = yumusak(p / 0.12) * 0.35;
        kavrama = 1.06 - (p / 0.12) * 0.7;
      } else if (p < 0.8) {
        const t = (p - 0.12) / 0.68;
        aciZ = 0.35 + yumusak(t) * (Math.PI * 4 - 0.35);
        aciX = Math.sin(t * Math.PI) * 0.9;
        kavrama = 0.36;
      } else {
        const t = (p - 0.8) / 0.2;
        aciZ = Math.PI * 4 - yumusak(t) * Math.PI * 4;
        kavrama = 0.36 + yumusak(t) * 0.7;
      }
      /* takla sırasında bıçak elin biraz önünde durur */
      g.position.x = Math.sin(Math.min(1, p / 0.8) * Math.PI) * 0.035;
    } else if (this.cekiliyor && this.cekmeIlerleme < 1) {
      /* çekiş: tek hızlı takla */
      const p = kistir(this.cekmeIlerleme, 0, 1);
      aciZ = Math.PI * 2 * (1 - (1 - p) * (1 - p));
      kavrama = 0.45 + p * 0.61;
      g.position.x = 0;
    } else if (this.savuruyor) {
      /* savururken hafif yuvarlanma */
      aciX = Math.sin(kistir(this.savurmaIlerleme, 0, 1) * Math.PI)
        * (this.savurmaSagMi ? 0.55 : -0.55);
      g.position.x = 0;
    } else {
      g.position.x = yaklas(g.position.x, 0, 16, dt);
    }

    g.rotation.z = Number.isFinite(aciZ) ? aciZ : 0;
    g.rotation.x = Number.isFinite(aciX) ? aciX : 0;
    if (el && kavrama !== null) {
      el.kavra(kistir(kavrama, 0.3, 1.1), kistir(kavrama, 0.3, 1.0));
      this._bicakKavrandi = false;
    } else if (el && !this._bicakKavrandi) {
      el.kavra(1.06, 0.92);
      this._bicakKavrandi = true;
    }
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

  _parcaAnimasyonu(dt, baglam) {
    this._bicakCevir(dt);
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
      const poz = this._sg?.dalVar
        ? this.model.elTutuslari.sag
        : this.model.elTutuslari.paket;
      if (poz) {
        const el = this.eller.sag;
        const hiz = 14;
        const yumu = 1 - Math.exp(-hiz * dt);
        el.grup.position.lerp(poz.konum, yumu);
        el.grup.rotation.x = yaklas(el.grup.rotation.x, poz.aci.x, hiz, dt);
        el.grup.rotation.y = yaklas(el.grup.rotation.y, poz.aci.y, hiz, dt);
        el.grup.rotation.z = yaklas(el.grup.rotation.z, poz.aci.z, hiz, dt);
        el.avucAcisi(
          yaklas(el.avuc.rotation.x, poz.avucAci.x, hiz, dt),
          yaklas(el.avuc.rotation.y, poz.avucAci.y, hiz, dt),
          yaklas(el.avuc.rotation.z, poz.avucAci.z, hiz, dt)
        );
        this._sigaraElBukum = this._sigaraElBukum.map((b, i) =>
          yaklas(b, poz.parmakBukumu[i], hiz, dt));
        this._sigaraBasparmakBukum = yaklas(
          this._sigaraBasparmakBukum, poz.basparmakBukumu, hiz, dt);
        el.parmaklariAyarla(this._sigaraElBukum, this._sigaraBasparmakBukum);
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
      const mesafe = this.anahtar === 'glock19' ? 0.028 : 0.016;
      h.surgu.position.x = -geri * mesafe;
      // boş şarjörde sürgü açık kalsın
      if (this.sarjordaki === 0 && !this.sarjorDegistiriyor && this.anahtar === 'glock19') {
        h.surgu.position.x = -mesafe * 0.82;
      }
    }

    // kurma kolu
    if (h.kurmaKolu && this.sarjorDegistiriyor && this.bosSarjorMuydu) {
      const p = this.sarjorIlerleme;
      const cek = p > 0.74 && p < 0.9 ? Math.sin((p - 0.74) / 0.16 * Math.PI) : 0;
      h.kurmaKolu.position.x = -cek * 0.055;
    } else if (h.kurmaKolu) {
      h.kurmaKolu.position.x = yaklas(h.kurmaKolu.position.x, 0, 20, dt);
    }

    // şarjör düşme/takma
    if (h.sarjor) {
      if (this.sarjorDegistiriyor) {
        const p = this.sarjorIlerleme;
        if (p < 0.34) {
          const t = p / 0.34;
          h.sarjor.position.y = -t * 0.3;
          h.sarjor.rotation.z = -t * 0.5;
          h.sarjor.visible = true;
        } else if (p < 0.5) {
          h.sarjor.visible = false;
        } else {
          const t = kistir((p - 0.5) / 0.3, 0, 1);
          h.sarjor.visible = true;
          h.sarjor.position.y = -(1 - t) * 0.26;
          h.sarjor.rotation.z = -(1 - t) * 0.42;
        }
      } else {
        h.sarjor.visible = true;
        h.sarjor.position.y = yaklas(h.sarjor.position.y, 0, 22, dt);
        h.sarjor.rotation.z = yaklas(h.sarjor.rotation.z, 0, 22, dt);
      }
    }

    // eller: şarjör değiştirirken sol el şarjöre gider
    if (this.eller?.sol && this.sarjorDegistiriyor) {
      const p = this.sarjorIlerleme;
      const kavis = Math.sin(Math.min(p, 1) * Math.PI);
      const t = this.model.elTutuslari?.sol;
      if (t) {
        this.eller.sol.grup.position.set(
          karistir(t.konum.x, 0.03, kavis),
          karistir(t.konum.y, -0.2, kavis),
          karistir(t.konum.z, 0.02, kavis)
        );
        this.eller.sol.kavra(karistir(0.78, 1, kavis));
      }
    } else if (this.eller?.sol && !this.savuruyor) {
      const t = this.model.elTutuslari?.sol;
      if (t) {
        this.eller.sol.grup.position.lerp(t.konum, 1 - Math.exp(-16 * dt));
      }
    }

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
  }

  /* ------------------------------------------------------------
     HUD verisi
     ------------------------------------------------------------ */
  hudVerisi() {
    return {
      ad: this.tanim.ad,
      ikon: this.tanim.ikon,
      sarjor: this.tanim.sarjorsuz ? '∞' : this.sarjordaki,
      yedek: this.tanim.sarjorsuz ? '—' : this.yedek,
      bos: !this.tanim.sarjorsuz && this.sarjordaki === 0,
      atisModu: ATIS_MODU[this.atisModu]?.ad ?? '',
      sarjorDegistiriyor: this.sarjorDegistiriyor,
      sarjorIlerleme: this.sarjorIlerleme,
      nisanOrani: this.nisanOrani,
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

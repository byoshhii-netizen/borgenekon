/* ============================================================
   BORGENEKON — giriş noktası
   Yükleme akışı, menü yönlendirmesi, mod yönetimi ve
   ana oyun döngüsü.
   ============================================================ */

import { ACIK } from './cevrimici/Acik.mjs';
import { Ortme } from './core/Ortme.js';
import { Yansima } from './core/Yansima.js';
import { Hacim, hacimVar } from './core/Hacim.js';
import { saydamlariTekle } from './core/Dugum.js';
import { Hileler } from './core/Hileler.js';
import { HILE } from './core/HileDurumu.js';
import { hileSor } from './cevrimici/Baglanti.js';
import * as THREE from 'three';

import { ayarlar } from './core/Settings.js';
import { ses } from './core/Audio.js';
import './core/SesSahne.js';
import { oyun, DURUM } from './core/GameState.js';
import { Motor } from './core/Engine.js';
import { Girdi } from './core/Input.js';
import { varliklar } from './core/Assets.js';
import { $, bekle, kareBekle, hataGoster, katmanGoster, sureBicim } from './core/Utils.js';

import { Dunya } from './world/World.js';
import { HUD } from './ui/HUD.js';
import { Harita } from './ui/Minimap.js';
import { Market } from './ui/Market.js';
import { Diyalog } from './ui/Dialogue.js';
import { AyarMenusu } from './ui/SettingsMenu.js';
import { OyunKonsolu } from './ui/Console.js';
import { YuklemeEkrani, AnaMenu, DuraklatmaMenusu, GorevSonu } from './ui/Menus.js';
import { hesap, HESAP_DURUMU } from './core/Hesap.js';
import { HesapMenusu } from './ui/HesapMenusu.js';
import { MenuSahnesi } from './ui/MenuSahnesi.js';
import { vitrin } from './ui/Vitrin.js';
import { marketEkrani } from './market/MarketEkrani.js';
import { bpGunluk, marketYukle } from './market/Market.js';
import { DUSMAN_TURLERI, butunGorunumler, gorunumSec } from './entities/Enemy.js';
import { kilikGorunumleri } from './entities/Rutbeler.js';
import { ASKER_TURLERI } from './entities/Friendly.js';
import { halkGorunumleri } from './entities/Civilian.js';
import { MOBIL } from './core/Donanim.js';
import { bedenleriHazirla } from './entities/Beden.js';
import { elleriHazirla } from './weapons/El.js';
import { CepheModu } from './modes/Frontline.js';
import { HikayeModu } from './modes/Story.js';

/* Oyuncunun sahada sayıldığı durumlar: tarayıcı kısayolları kapalı */
const OYUNDA = new Set([DURUM.OYUN, DURUM.MARKET, DURUM.HARITA, DURUM.SINEMATIK]);

class Oyun {
  constructor() {
    this.motor = null;
    this.dunya = null;
    this.girdi = null;
    this.cephe = null;
    this.hikaye = null;
    this.konsol = null;
    this._konsolDevamEtsin = false;
    this.zamanToplam = 0;
  }

  /* ============================================================
     Yükleme
     ============================================================ */
  async baslat() {
    this.yukleme = new YuklemeEkrani();

    try {
      await this.yukleme.ilerlemeAyarla(0.04);
      await bekle(120);

      /* --- motor --- */
      await this.yukleme.ilerlemeAyarla(0.12);
      this.motor = new Motor($('#sahne'));
      await bekle(60);

      /* --- girdi --- */
      this.girdi = new Girdi($('#sahne')); this.girdi.oyunda = () => oyun.durum === DURUM.OYUN && !!this.cephe?.aktif && !this.cephe.bitti && !this.cephe.diyalog?.aktif; this.girdi.imlecGerek = () => (oyun.durum === DURUM.OYUN ? this._ekranAcik() : [DURUM.ANA_MENU, DURUM.AYARLAR, DURUM.KUNYE, DURUM.DURAKLATILDI, DURUM.GOREV_SONU].includes(oyun.durum));
      if (MOBIL) { const { Dokunmatik } = await import('./core/Dokunmatik.js'); this.dokunmatik = new Dokunmatik(this); }
      await this.yukleme.ilerlemeAyarla(0.2);

      /* --- dokular --- */
      await this.yukleme.ilerlemeAyarla(0.3);
      await kareBekle();
      await kareBekle();
      varliklar.kayaDokusu();
      varliklar.betonDokusu();
      await kareBekle();
      varliklar.metalDokusu();
      varliklar.telOrguDokusu();
      varliklar.namluAlevi();
      varliklar.dumanSprite();
      varliklar.mermiDeligi();
      varliklar.kanSprite();
      await this.yukleme.ilerlemeAyarla(0.44);
      await kareBekle();

      /* --- dünya --- */
      await this.yukleme.ilerlemeAyarla(0.5);
      await kareBekle();
      this.dunya = new Dunya(this.motor, { tohum: 20261205 });
      this.motor.dugumler.durdur(this.dunya.kok); (this.motor.ortme = new Ortme(this.motor)).kur(this.dunya.kok); this.motor.yansima = new Yansima(this.motor, this.dunya); if (hacimVar) this.motor.hacim = new Hacim(this.motor);
      await this.yukleme.ilerlemeAyarla(0.68);
      await kareBekle();

      /* --- karakter kalıpları ---
         Bütün asker, düşman ve sivil gövdeleri burada yontulur;
         oyun içinde ilk temasta model üretimi yapılmaz. */
      let _son = performance.now();
      for (const _ of bedenleriHazirla([...butunGorunumler([
        ['dusman', DUSMAN_TURLERI], ['dost', ASKER_TURLERI]
      ]), ...kilikGorunumleri(ASKER_TURLERI, gorunumSec), ...halkGorunumleri()])) {
        if (performance.now() - _son > 40) { await kareBekle(); _son = performance.now(); }
      }

      /* Mermi ağaçları: hepsi burada kurulur, ilk atış takılmaz. */
      for (const n of this.dunya.isinHedefleri) {
        n.userData.isinHazirla?.();
        if (performance.now() - _son > 40) { await kareBekle(); _son = performance.now(); }
      }

      elleriHazirla();
      await kareBekle();

      /* --- arayüz --- */
      await this.yukleme.ilerlemeAyarla(0.76);
      this.vitrin = vitrin(this.motor);
      this.hud = new HUD(this.motor);
      this.diyalog = new Diyalog();
      this.market = new Market();
      this.ayarMenusu = new AyarMenusu(this.girdi);
      this.anaMenu = new AnaMenu();
      this.duraklatma = new DuraklatmaMenusu();
      this.gorevSonu = new GorevSonu();
      this.hesapMenusu = new HesapMenusu();
      await kareBekle();

      /* --- oynanış --- */
      await this.yukleme.ilerlemeAyarla(0.86);
      await kareBekle();
      this.cephe = new CepheModu({
        motor: this.motor, dunya: this.dunya, girdi: this.girdi,
        hud: this.hud, harita: null, market: this.market, diyalog: this.diyalog
      });
      this.harita = new Harita(this.dunya, this.cephe.oyuncu);
      this.cephe.harita = this.harita;

      this.hikaye = new HikayeModu({
        diyalog: this.diyalog, hud: this.hud, cephe: this.cephe
      });
      this.hileler = new Hileler(this); this.cephe.takil.hileler = this.hileler;
      this.konsol = new OyunKonsolu({
        kullanilabilir: () => this.cephe?.aktif && !this.cephe.bitti
          && [DURUM.OYUN, DURUM.DURAKLATILDI].includes(oyun.durum) && this._hileIzni(),
        komut: (komut) => this._hileKomutu(komut),
        acildi: () => this._hileKonsoluAcildi(),
        kapandi: () => this._hileKonsoluKapandi()
      });

      await this.yukleme.ilerlemeAyarla(0.94);
      this._olaylariBagla();
      await kareBekle();

      /* Bütün dünya malzemelerinin gölgelendiricilerini yükleme
         ekranının arkasında derle: oyun içinde yeni bir nesne ilk
         kez göründüğünde yaşanan donma kalkıyor. */
      await this.yukleme.ilerlemeAyarla(0.97);
      saydamlariTekle(this.motor.sahne, this.motor.silahSahnesi);
      await this.motor.onDerle();
      await kareBekle();

      await this.yukleme.ilerlemeAyarla(1);
      await bekle(200);

      /* --- kamerayı menü için konumlandır --- */
      this._menuKamerasi();
      this.motor.basla();
      this.motor.guncelleyiciEkle((dt, zaman) => this.kare(dt, zaman));

      this.yukleme.kapat();

      /* --- hesap: sunucu var mı, oturum açık mı? --- */
      this._hesabiKur();
      hesap.baslat().then(() => this._hesapArayuzunuTazele())
        .then(() => (hesap.girisliMi ? this._buluttanYukle() : null))
        .catch((e) => console.warn('[hesap] başlatılamadı', e));

      oyun.durumaGec(DURUM.ANA_MENU);
      this.anaMenu.ac();
      this._sesIzininiBagla();
      oyun.kunye.ilkGirisYapildi = true;
      oyun.kaydet();

    } catch (e) {
      hataGoster('Oyun başlatılamadı', e);
      console.error(e);
    }
  }

  /* ============================================================
     Hesap ve bulut kaydı
     ============================================================ */
  _hesabiKur() {
    /* Kayıt kaynağı: buluta ne gönderileceğini oyun belirler. */
    hesap.kaynagiBagla(() => ({
      kunye: oyun.kunyeKopyasi(),
      ayarlar: ayarlar.kopyasi()
    }));
    oyun.bulutuBagla(hesap);
    ayarlar.bulutuBagla(hesap);

    hesap.dinle('degisti', () => this._hesapArayuzunuTazele());
    hesap.dinle('oturum-dustu', () => {
      this.anaMenu.yakindaBildir('OTURUM KAPANDI',
        'Hesabından çıkış yapılmış. İlerlemen bu cihazda saklanmaya devam ediyor.');
      this._hesapArayuzunuTazele();
    });
    hesap.dinle('cakisma', (sunucu) => {
      /* Hesap başka bir cihazda oynanmış: buluttaki daha yeni
         kayıt alınır, oyuncunun iki cihazdaki ilerlemesi
         çakışıp kaybolmasın. */
      if (!sunucu) return;
      oyun.kunyeyiDegistir(sunucu.kunye);
      if (sunucu.ayarlar) ayarlar.bulutuUygula(sunucu.ayarlar);
      this.anaMenu.kunyeGuncelle();
      this.anaMenu.yakindaBildir('BULUT KAYDI GÜNCELLENDİ',
        'Bu hesap başka bir cihazda oynanmış; en güncel ilerleme yüklendi.');
    });

    /* giriş / çıkış sonrası akış */
    this.hesapMenusu.olaylar.girisYapildi = async (yeniHesapMi) => {
      await this._girisSonrasi(yeniHesapMi);
    };
    this.hesapMenusu.olaylar.cikisYapildi = async () => {
      this._misafireDon();
    };
    this.hesapMenusu.olaylar.hesapSilindi = async () => {
      this._misafireDon();
      this.anaMenu.yakindaBildir('HESAP SİLİNDİ',
        'Buluttaki ilerlemen kaldırıldı. Misafir kaydınla devam ediyorsun.');
    };
    this.hesapMenusu.olaylar.kapandi = () => {
      this._hesapArayuzunuTazele();
      this.anaMenu.kunyeGuncelle();
    };

    $('#menu-hesap-rozeti')?.addEventListener('click', () => {
      if (!this.hesapMenusu.ac()) {
        this.anaMenu.yakindaBildir('HESAP SİSTEMİ KAPALI',
          'Oyun sunucuya bağlı değil. İlerlemen bu cihazda saklanıyor.');
      }
    });
  }

  /** Giriş veya kayıt sonrası: buluttaki kayıt mı, cihazdaki mi? */
  async _girisSonrasi() {
    /* Misafir ilerlemesi bir kenara alınır; çıkışta geri gelir. */
    hesap.misafirYedegiAl(oyun.kunyeKopyasi(), ayarlar.kopyasi());

    let bulut = null;
    try { bulut = await hesap.ilerlemeyiGetir(); }
    catch (e) { console.warn('[hesap] bulut kaydı okunamadı', e); }

    if (bulut && !bulut.bos && bulut.kunye) {
      /* Hesapta kayıt var: onu yükle. */
      oyun.kunyeyiDegistir(bulut.kunye);
      if (bulut.ayarlar) ayarlar.bulutuUygula(bulut.ayarlar);
      this.anaMenu.yakindaBildir('HOŞ GELDİN, ' + (hesap.kullanici?.kullaniciAdi || '').toUpperCase(),
        'Kaldığın yerden devam ediyorsun.');
    } else {
      /* Hesap boş: cihazdaki ilerleme hesaba aktarılır. */
      await hesap.hemenKaydet();
      this.anaMenu.yakindaBildir('HESABA BAĞLANDIN',
        'Bu cihazdaki ilerlemen hesabına aktarıldı.');
    }

    this.anaMenu.kunyeGuncelle();
    this._hesapArayuzunuTazele();
    this._ayarlariYenidenUygula();
  }

  /** Çıkışta misafir kaydına dön. */
  _misafireDon() {
    const yedek = hesap.misafirYedeginiOku();
    oyun.kunyeyiDegistir(yedek.kunye ?? {});
    if (yedek.ayarlar) ayarlar.bulutuUygula(yedek.ayarlar);
    hesap.misafirYedeginiSil();
    this.anaMenu.kunyeGuncelle();
    this._hesapArayuzunuTazele();
    this._ayarlariYenidenUygula();
  }

  /** Buluttan gelen ayarları motora ve arayüze işler. */
  _ayarlariYenidenUygula() {
    try {
      this.motor?.ayarlariUygula?.();
      this.ayarMenusu?.tazele?.();
    } catch (e) { console.warn('[hesap] ayarlar uygulanamadı', e); }
  }

  /** Açılışta oturum zaten açıksa buluttaki kaydı getir. */
  async _buluttanYukle() {
    try {
      const bulut = await hesap.ilerlemeyiGetir();
      if (bulut && !bulut.bos && bulut.kunye) {
        oyun.kunyeyiDegistir(bulut.kunye);
        if (bulut.ayarlar) ayarlar.bulutuUygula(bulut.ayarlar);
        this._ayarlariYenidenUygula();
      } else {
        await hesap.hemenKaydet();
      }
      this.anaMenu.kunyeGuncelle();
    } catch (e) {
      console.warn('[hesap] bulut kaydı alınamadı', e);
    }
    this._hesapArayuzunuTazele();
  }

  /** Menüdeki hesap rozetini ve satırını günceller. */
  _hesapArayuzunuTazele() {
    const rozet = $('#menu-hesap-rozeti');
    const ad = $('#mhr-ad');
    const alt = $('#mhr-alt');
    const menuAlt = $('#menu-hesap-alt');
    if (!rozet) return;

    const o = hesap.ozet();
    rozet.classList.toggle('girisli', hesap.girisliMi);
    rozet.classList.toggle('cevrimdisi', !hesap.hesapVarMi);

    if (!hesap.hesapVarMi) {
      ad && (ad.textContent = "GENELKURMAY BAŞKANI");
      alt && (alt.textContent = 'İlerleme bu bilgisayarda saklanıyor');
      menuAlt && (menuAlt.textContent = 'Oyun sunucuya bağlı değil. İlerlemen bu bilgisayarda saklanıyor.');
      return;
    }
    if (hesap.girisliMi) {
      const k = o.kullanici?.kullaniciAdi ?? '';
      ad && (ad.textContent = k.toUpperCase());
      const durumMetni = {
        bekleme: 'Bulut kaydı açık',
        yaziliyor: 'Kaydediliyor…',
        hata: 'Bağlantı yok · cihazda tutuluyor',
        kapali: 'Çevrimdışı'
      }[o.senkronDurumu] || 'Bulut kaydı açık';
      alt && (alt.textContent = durumMetni);
      menuAlt && (menuAlt.textContent = k + ' · ' + durumMetni);
    } else {
      ad && (ad.textContent = 'MİSAFİR');
      alt && (alt.textContent = 'Giriş yap, ilerlemen buluta kaydedilsin');
      menuAlt && (menuAlt.textContent = 'Giriş yap; ilerlemen her bilgisayarda seninle gelsin.');
    }
  }

  _sesIzininiBagla() {
    const ilkEtkilesim = () => {
      window.removeEventListener('pointerdown', ilkEtkilesim, true);
      window.removeEventListener('keydown', ilkEtkilesim, true);
      ses.baslat();
      if (this.anaMenu.acik) ses.muzik('menu');
      else if (oyun.durum === DURUM.OYUN) ses.muzik('cephe');
    };
    window.addEventListener('pointerdown', ilkEtkilesim, true);
    window.addEventListener('keydown', ilkEtkilesim, true);
  }

  /* ============================================================
     Olay bağlantıları
     ============================================================ */
  _olaylariBagla() {
    /* --- ana menü --- */
    this.anaMenu.olaylar.eylem = (eylem) => {
      switch (eylem) {
        case 'cephe': this.cepheBaslat(); break;
        case 'hikaye':
          this.hikayeBaslat();
          break;
        case 'takilma': this.takilmacaBaslat(); break;
        case 'online': if (ACIK) this.cephe.online.menuden(this); break;
        case 'egitim': this.cephe._egitimIste = true; this.cepheBaslat(false); break;
        case 'hesap':
          if (!this.hesapMenusu.ac()) {
            this.anaMenu.yakindaBildir('HESAP SİSTEMİ KAPALI',
              'Oyun sunucuya bağlı değil. İlerlemen bu cihazda saklanıyor.');
          }
          break;
        case 'ayarlar':
          oyun.durumaGec(DURUM.AYARLAR);
          this.ayarMenusu.ac();
          break;
        case 'market': marketEkrani().ac({ kapandi: () => { this.anaMenu._detayYaz(); } }); break;
        case 'kunye':
          oyun.durumaGec(DURUM.KUNYE);
          this.anaMenu.kunyeEkraniGoster();
          break;
      }
    };

    this.ayarMenusu.olaylar.donanim = () => this.motor.donanimBilgisi();
    this.ayarMenusu.olaylar.ilerleme = () => { const k = oyun.kunye, n = (v) => Math.round(v ?? 0).toLocaleString('tr-TR'); return { hesap: hesap.girisliMi ? hesap.kullanici?.kullaniciAdi : null, veriler: [['para', n(k.para) + ' ₺'], ['BorParası', n(k.bp)], ['etkisiz düşman', n(k.toplamKill)], ['silah', n(k.sahipSilahlar?.length)], ['bıçak', n(k.bicaklar?.length)], ['oyun süresi', `${n((k.toplamSure ?? 0) / 60)} dk`]] }; };
    /* Önce bulut, sonra cihaz: bulut silinemezse hiçbir şey silinmez.
       Sayfa yenilenir ki bellekte eski harekâttan hiçbir iz kalmasın. */
    this.ayarMenusu.olaylar.ilerlemeSil = async () => { const bos = oyun.bosKunye(); bos.ilkGirisYapildi = true; await hesap.ilerlemeyiSil(bos, ayarlar.kopyasi()); ayarlar.kaydet(); oyun.ilerlemeyiSil(); window.removeEventListener('beforeunload', this.cephe._oyunKapanirkenUyar); setTimeout(() => location.reload(), 700); };
    this.anaMenu.olaylar.kunyeKapandi = () => oyun.durumaGec(DURUM.ANA_MENU);

    this.ayarMenusu.olaylar.kapandi = () => {
      if (oyun.oncekiDurum === DURUM.DURAKLATILDI || this.cephe.duraklatildi) {
        oyun.durumaGec(DURUM.DURAKLATILDI);
        this.duraklatma.ac(this._duraklatmaBilgisi());
      } else {
        oyun.durumaGec(DURUM.ANA_MENU);
      }
    };

    /* --- duraklatma --- */
    this.cephe.olaylar.duraklat = () => this.duraklat();
    this.motor.olaylar = this.motor.olaylar ?? {};
    this.motor.olaylar.kaliteUyarisi = () => {
      this.hud?.bildirim('PERFORMANS DÜŞÜK',
        'Ayarlar → Görüntü → Çözünürlük ölçeğini düşürmeyi dene', 'uyari', 6000, 'kalite');
    };
    this.duraklatma.olaylar.eylem = (eylem) => {
      switch (eylem) {
        case 'devam': this.devamEt(); break;
        case 'ayarlar':
          this.duraklatma.kapat();
          oyun.durumaGec(DURUM.AYARLAR);
          this.ayarMenusu.ac();
          break;
        case 'anamenu':
          this.duraklatma.kapat();
          this.anaMenuyeDon();
          break;
      }
    };

    /* --- market kapanışı (duraklatmadan açıldıysa) --- */
    const eskiKapandi = this.market.olaylar.kapandi;
    this.market.olaylar.kapandi = () => {
      if (this.cephe.duraklatildi) {
        oyun.durumaGec(DURUM.DURAKLATILDI);
        this.duraklatma.ac(this._duraklatmaBilgisi());
      } else {
        eskiKapandi?.();
      }
    };

    /* --- görev sonu --- */
    this.cephe.olaylar.gorevSonu = (veri) => {
      this._sonSonuc = veri;
      this.gorevSonu.ac(veri);
      this.anaMenu.kunyeGuncelle();
    };
    this.cephe.olaylar.bolumTamamlandi = (anahtar) => {
      this.hikaye.bolumTamamlandi(anahtar);
    };
    this.cephe.olaylar.olumEylem = (eylem) => { this._sonSonuc = { basarili: false }; this.gorevSonu.olaylar.eylem(eylem); };
    this.gorevSonu.olaylar.eylem = (eylem) => {
      this.gorevSonu.kapat();
      const bolum = this.cephe.bolum;
      const yataktanDogur = this.cephe.sehitOldu;
      this.cephe.bitirVeTemizle();
      if (eylem === 'yeniden') {
        /* Bölüm bittiyse doğrudan sıradakinin brifingine geç;
           başarısızsa son kontrol noktasından devam et. */
        const sonraki = this._sonSonuc?.basarili && bolum?.sonraki
          ? this.hikaye.bolumBul(bolum.sonraki) : null;
        if (sonraki) {
          this._menuGizle();
          oyun.durumaGec(DURUM.SINEMATIK);
          this.hikaye.bolumBaslat(sonraki);
        } else if (bolum) this.cephe.basla({
          sinematik: false, hedef: bolum.hedef, mod: 'hikaye', bolum, yataktanDogur,
          devam: !this._sonSonuc?.basarili
        });
        else if (yataktanDogur) this.cephe.basla({ sinematik: false, yataktanDogur: true });
        else this.cepheBaslat(false);
      } else {
        this.anaMenuyeDon();
      }
    };

    /* --- hikâye --- */
    this.hikaye.olaylar.anaMenu = () => this.anaMenuyeDon();
    this.hikaye.olaylar.harekatBaslat = ({ hedef, bolum, devam }) => {
      this._menuGizle();
      this._tamEkranSagla();
      this.cephe.basla({ sinematik: false, hedef, mod: 'hikaye', bolum, baslik: bolum.ad, devam });
    };

    /* --- tarayıcı kısayolları oyundayken kapalı ---
       Eğilme Ctrl, ileri W: Ctrl+W sekmeyi kapatıyordu. Sahadayken
       Ctrl, Alt ve F tuşlu hiçbir kısayol tarayıcıya geçmez. */
    this.girdi.kisayolKapali = () => OYUNDA.has(oyun.durum);

    /* --- genel tuşlar --- */
    window.addEventListener('keydown', (ev) => {
      if (ev.code === 'F11') {
        ev.preventDefault();
        ayarlar.ayarla('tamEkran', !ayarlar.al('tamEkran'));
      }
      /* menülerde ESC geri gider */
      if (ev.code === 'Escape') {
        if (this.ayarMenusu.acik) { this.ayarMenusu.kapat(); return; }
        if (this.market.acik) { this.market.kapat(); return; }
        if (oyun.durum === DURUM.KUNYE) {
          katmanGoster('kunye-ekrani', false);
          oyun.durumaGec(DURUM.ANA_MENU);
          return;
        }
      }
    });

    /* --- fare kilidi kaybolursa duraklat --- */
    /* Telefonda kilit anında bırakılır, panel ondan sonra açılır: karar,
       açan işlem bittikten sonra verilir. Yoksa panelin üstüne
       duraklatma menüsü biniyordu. */
    this.girdi.dinle('kilit-degisti', (kilitli) => { if (!kilitli) queueMicrotask(() => {
      if (this.girdi.kilitli) return;
      if (oyun.durum !== DURUM.OYUN) return;
      if (!this.cephe.aktif || this.cephe.bitti) return;
      /* Oyun içi bir panel açıksa fare kilidi bilerek bırakılmıştır;
         duraklatma menüsü açılmamalı. Emir menüsü bu listede
         yoktu: askerin menüsünde bir şeye tıklayınca ESC menüsü
         de açılıyor, oyun "buga giriyordu". */
      /* Silah atölyesi (Y) bu listede YOKTU: atölye fare kilidini
         bilerek bırakıyor, bu dinleyici de hemen duraklatma
         menüsünü açıyordu. */
      if (this.konsol?.acik) return;
      if (this._ekranAcik() || this.cephe._fuzeIzle || this.cephe.diyalog?.aktif || this.cephe._isaretKipi || this.cephe._raporda) return;
      this.duraklat();
    }); });

    /* --- kilit kurulamazsa veya kaybolursa: ekrana tıklayarak geri al --- */
    this.girdi.dinle('kilit-hatasi', () => {
      this.hud?.bildirim('OYUNA DÖNMEK İÇİN EKRANA TIKLA', '', 'uyari');
    });
    $('#sahne').addEventListener('click', () => {
      if (oyun.durum === DURUM.OYUN && this.cephe?.aktif && !this.cephe.bitti
          && !this.girdi.kilitli && !this._ekranAcik()) {
        this._tamEkranSagla();
        this.girdi.kilitle();
      }
    });

    /* --- sekme değişiminde duraklat --- */
    /* Çevrimiçinde sekme arkaya geçse de oyun sürer: çizim durur, dünya yürür. */
    setInterval(() => { const c = this.cephe; if (!document.hidden || !c?.online?.acik || !c.aktif) { this._arka = 0; return; } const s = performance.now(); let g = Math.min(1.2, (s - (this._arka || s - 100)) / 1000); this._arka = s; for (; g > 0.01; g -= 0.1) { const d = Math.min(0.1, g); this._arkaZ = (this._arkaZ ?? this.zamanToplam ?? 0) + d; try { this._kare(d, this._arkaZ); } catch (e) { console.error('Arka plan karesi:', e); } } }, 250);
    document.addEventListener('visibilitychange', () => {
      if (this.cephe?.online?.acik) { if (document.hidden) oyun.kaydiBosalt?.(); return; }
      if (!ayarlar.al('arkaPlandaDurdur')) return;
      if (document.hidden) {
        if (oyun.durum === DURUM.OYUN) this.duraklat();
        /* Çizimi tamamen durdur: arka planda GPU ve pil boşa
           harcanmasın, geri dönüşte ilk karede birikmiş iş
           yüzünden takılma olmasın. */
        this.motor.dur();
        oyun.kaydiBosalt?.();
      } else if (!this.motor.calisiyor) {
        this.motor.basla();
      }
    });

    /* --- ayar değişimi: silahları yenile --- */
    ayarlar.dinle('degisti', ({ anahtar }) => {
      if (anahtar === 'bitkiYogunlugu') {
        // dekor yoğunluğu değişti — yeniden üretmek pahalı; bilgi ver
        this.hud?.bildirim('BİTKİ YOĞUNLUĞU', 'Sonraki harekâtta uygulanacak');
      }
    });
  }

  /** İlk açılışta (ve bu sürüme ilk geçişte) kaliteyi ekran kartına
      göre seçer. Oyuncu elle bir şey değiştirdiyse dokunmaz. */
  _duraklatmaBilgisi() {
    const c = this.cephe, z = this.dunya.zaman, A = c.birlik?.askerler ?? [], o = oyun.oturum;
    const mod = c.online.acik ? 'Çevrimiçi' : c.serbestMod ? 'Takılmaca' : c.bolum ? 'Hikâye' : `${c.takvim?.gun ?? 1}. gün`;
    return {
      baslik: `${mod}, saat ${z.saatMetni ?? ''}`,
      canli: c.online.acik, hedef: c.online.acik ? 'Oyun arkada devam ediyor, seni görebilir ve vurabilirler.' : c.hedefMetni?.() ?? '',
      kill: o.kill, sizan: o.sizan, kafa: o.kafa,
      asker: A.filter((a) => a.canli && !a.yarali).length, yarali: A.filter((a) => a.canli && a.yarali).length,
      isabet: o.atilanMermi ? '%' + Math.round(oyun.isabetOrani) : '—',
      sure: (performance.now() - o.baslangic) / 1000,
      haritaCiz: (t) => this.harita.durumHaritasi?.(t)
    };
  }

  /** İmleç isteyen bir ekran açık mı? Duraklatma, fare kilidi ve tıklama aynı listeye bakar. */
  _ekranAcik() {
    const c = this.cephe, o = c?.online; if (!c) return true;
    return !!(this.konsol?.acik || this.harita?.buyukAcik || this.market?.acik || this.ayarMenusu?.acik || c.telsiz?.acik || c.emirCarki?.acik || c.atolye?.acik || c.canta?.acik || c.fuzeMasasi?.acik || c.aracAtis?.acik || c.aracSiparis?.acik
      || c.komutaMasasi?.acik || c.makam?.acik || c.radar?.acik || c.siha?.menuAcik || c.hizliSecim?.acik || c.siginakOyunu?.acik || c.sicilKarti?.acik || c.tusluTel?.acik || document.querySelector('.ad-sor')
      || (o?.acik && (o.ui.acik || o.yarat.acik || !o.ui.olum.hidden)));
  }
  /** Tire tuşu: panel yalnız yöneticinin izin verdiği kişide açılır. Her basışta sunucuya sorulur; izin kalkarsa açık hileler de düşer. */
  _hileIzni() {
    const O = this.cephe?.online; if (O?.acik) return !!O.sen?.hile;
    const t = performance.now(); if (t - (this._hiT ?? -1e9) > 700) { this._hiT = t; const eski = !!this._hileVar; hileSor().then((v) => { this._hileVar = v; if (v && !eski && !this.konsol.acik && this.cephe?.aktif && oyun.durum === DURUM.OYUN && !this.cephe.online?.acik && performance.now() - t < 4000) this.konsol.ac(); else if (!v && eski) this.hileIzniKalkti(); }); }
    return !!this._hileVar;
  }
  hileIzniKalkti() { this.konsol?.kapat(); for (const k of Object.keys(HILE)) if (k !== 'dalgaYok' || !this.cephe?.online?.acik) HILE[k] = typeof HILE[k] === 'number' ? 1 : false; if (this.cephe && !this.cephe.serbestMod) this.cephe.oyuncu.dokunulmaz = false; }
  _hileKonsoluAcildi() {
    this.girdi.basili.clear();
    this.girdi.bubasildi.clear();
    this.girdi.bubirakildi.clear();
    this._konsolDevamEtsin = oyun.durum === DURUM.OYUN;
    if (this._konsolDevamEtsin) {
      oyun.durumaGec(DURUM.DURAKLATILDI);
      this.cephe.duraklat();
    }
    this.girdi.kilidiBirak();
  }

  _hileKonsoluKapandi() {
    if (!this._konsolDevamEtsin) return;
    this._konsolDevamEtsin = false;
    if (!this.cephe?.aktif || this.cephe.bitti) return;
    oyun.durumaGec(DURUM.OYUN);
    this.cephe.devamEt();
  }

  _hileKomutu(girdi) {
    const s = this.hileler.calistir(girdi); if (!s) return;          // bilinmeyen komut: hiç ses etme
    if (s.panel) { this.konsol.panelGoster(this.hileler); return; }
    const m = s.tek ? s.metin : `${s.ad}: ${s.acik ? 'açık' : 'kapalı'}${s.metin ? ', ' + s.metin : ''}`;
    this.konsol?.bildir(m, s.acik ? 'basari' : 'pasif');
    this.cephe?.hud?.bildirim(s.tek ? s.ad.toLocaleUpperCase('tr-TR') : s.acik ? 'HİLE AÇIK' : 'HİLE KAPALI', s.tek ? s.metin : s.ad, s.acik ? 'basari' : '');
  }

  /* ============================================================
     Mod geçişleri
     ============================================================ */
  _menuGizle() {
    this.menuSahnesi?.kapat();
    this.anaMenu.kapat();
    katmanGoster('kunye-ekrani', false);
  }

  async cepheBaslat(sinematik = true) {
    this._menuGizle();
    this._tamEkranSagla();
    oyun.durumaGec(DURUM.SINEMATIK);
    await this.cephe.basla({ sinematik, mod: 'cephe' });
  }

  /** Hikâye henüz açık değil: yalnız "yakında" ekranı gelir. */
  hikayeBaslat() { this.anaMenu.hikayeYakinda(); }

  async takilmacaBaslat() {
    this._menuGizle();
    this._tamEkranSagla();
    await this.cephe.basla({ sinematik: false, mod: 'takilma', dalgalarAcik: false, baslik: 'TAKILMACA' });
  }

  duraklat() {
    if (!this.cephe.aktif || this.cephe.bitti) return;
    if (oyun.durum === DURUM.DURAKLATILDI) return;
    this.cephe.duraklat();
    oyun.durumaGec(DURUM.DURAKLATILDI);
    this.duraklatma.ac(this._duraklatmaBilgisi());
  }

  /**
   * Ayarda tam ekran açıksa ve tarayıcı tam ekrandan düşmüşse geri alır.
   * (Keyboard Lock desteklemeyen tarayıcılarda ESC tam ekranı kapatır;
   * oyuna dönüşte kullanıcı tıklaması olduğu için burada geri açılabilir.)
   */
  _tamEkranSagla() {
    if (MOBIL || !ayarlar.al('tamEkran')) return;      // telefonda tam ekranı Dokunmatik.js dış sayfaya açtırır
    if (document.fullscreenElement) {
      this.motor.klavyeyiKilitle();
      return;
    }
    document.documentElement.requestFullscreen?.()
      .then(() => this.motor.klavyeyiKilitle())
      .catch(() => {});
  }

  devamEt() {
    this.duraklatma.kapat();
    this._tamEkranSagla();
    oyun.durumaGec(DURUM.OYUN);
    this.cephe.devamEt();
  }

  anaMenuyeDon() {
    this.cephe.bitirVeTemizle();
    this.harita.buyukKapat();
    this.market.kapat();
    this.duraklatma.kapat();
    this.gorevSonu.kapat();
    this.diyalog.kapat();
    this.hud.goster(false);
    this._menuKamerasi();
    oyun.durumaGec(DURUM.ANA_MENU);
    this.anaMenu.ac();
  }

  /* ============================================================
     Menünün canlı arka planı (MenuSahnesi.js)
     ============================================================ */
  _menuKamerasi() {
    (this.menuSahnesi ??= new MenuSahnesi(this)).ac(); marketYukle().then(() => { const b = bpGunluk(); if (b) this.anaMenu.yakindaBildir?.(`+${b.n} BORPARASI`, b.m + '. Marketten kasa açabilirsin.'); });
  }

  /* ============================================================
     Ana döngü
     ============================================================ */
  /* Kare yarıda kesilse bile fare ve tuş birikimi temizlenir; yoksa bakış
     her karede biraz daha döner, oyuncu kendi çevresinde fırıldak olur. */
  kare(dt, zaman) { this.girdi.imlecBak(); try { this._kare(dt, zaman); } finally { this.girdi.kareSonu(); } }
  _kare(dt, zaman) {
    this.zamanToplam = zaman;

    /* Silah ve dünya katmanları yalnızca sahada çizilir;
       menü ve sinematikte GPU boşa çalışmasın. */
    const sahada = !!((oyun.oyunSahnesiAcikMi || this.cephe._brifing || this.cephe.online?.acik && oyun.durum === DURUM.AYARLAR /* çevrimiçinde hiçbir ekran dünyayı durdurmaz */) && this.cephe.aktif);
    this.motor.silahGoster = sahada && !this.cephe.oyuncu?.sohbetBakisi && (!this.motor.silahGizle || !!this.motor.yalnizSilah);
    const menude = !sahada && this.menuSahnesi?.acik;
    /* harekât haritası ekranı tümüyle kaplar: arkasındaki dünya boşuna çizilmesin */
    const haritada = sahada && this.harita.buyukAcik && !this.motor.yalnizSilah && !this.cephe.tablet?._acik && !!document.body.classList.contains('mobil'); if (haritada) this.motor.silahGoster = false;
    this.motor.dunyaGoster = (sahada && !haritada) || menude;
    if (this.vitrin.acik) this.vitrin.guncelle(dt);
    this.dokunmatik?.guncelle();

    if (sahada) {
      this.cephe.guncelle(Math.min(0.1, dt * HILE.zaman), zaman); this.cephe.pilot?.sonKare(Math.min(0.1, dt * HILE.zaman)); this.cephe.radar?.sonKare(Math.min(0.1, dt * HILE.zaman)); this.cephe.elDurbun?.sonKare(Math.min(0.1, dt * HILE.zaman));
      this.hileler.guncelle(dt);
    } else if (menude) {
      this.menuSahnesi.guncelle(dt, zaman);
    } else {
      this.motor.vinyet(0.42);
      this.motor.kanDurumu(0);
    }
  }
}

/* ============================================================
   Başlat
   ============================================================ */
const oyunMotoru = new Oyun();
/* sekme kapanırken cephe harekâtını kaydet */
window.addEventListener('beforeunload', (ev) => {
  try { oyunMotoru.cephe?._oturumKaydet?.(true); oyun.kaydiBosalt?.(); } catch (e) { /* yok say */ }
});
window.addEventListener('pagehide', () => {
  try { oyunMotoru.cephe?._oturumKaydet?.(true); oyun.kaydiBosalt?.(); } catch (e) { /* yok say */ }
});

window.BORGENEKON = oyunMotoru;      // hata ayıklama için
window.THREE_DBG = THREE;
window.OYUN_DBG = oyun;

/* ------------------------------------------------------------
   Sürüm damgası
   "Pushladım ama değişmedi" durumunu tek bakışta ayırt etmek
   için: sunucunun bildirdiği yapı damgası konsola ve ana menüye
   yazılır. Damga değişmiyorsa tarayıcı eski kodu çalıştırıyordur.
   ------------------------------------------------------------ */
(async () => {
  const yaz = (damga, kaynak) => {
    console.info('%c[BORGENEKON] yapı ' + damga + '  (' + kaynak + ')',
      'color:#e2b857;font-weight:700;font-size:13px');
    const yer = document.getElementById('surum-damgasi');
    if (yer) yer.textContent = 'YAPI ' + damga;
  };
  /* 1) Sunucunun /surum ucu (hem Railway hem BORGENEKON.bat). */
  try {
    const c = await fetch('surum', { cache: 'no-store' });
    if (c.ok) {
      const v = await c.json();
      /* Hangi müzik dosyaları var: olmayanı hiç istemeyiz. */
      if (Array.isArray(v.muzik)) globalThis.__BORGENEKON_MUZIK = v.muzik;
      if (Array.isArray(v.kok)) globalThis.__BORGENEKON_KOK_MUZIK = [...v.kok, ...(v.muzik ?? []).map((a) => 'ses/' + a)];
      yaz(v.damga, v.yapi ?? 'sunucu');
      return;
    }
  } catch { /* uç yok: alta düş */ }
  /* 2) Ucu olmayan sunucularda (python -m http.server) main.js'in
     Last-Modified başlığından damga üret. Böylece damga HER
     kurulumda çalışır: eski kod mu çalışıyor, yeni mi, bir
     bakışta görülür. */
  try {
    const c = await fetch('src/main.js?d=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
    const lm = c.headers.get('last-modified');
    const t = lm ? Date.parse(lm) : NaN;
    if (Number.isFinite(t)) {
      yaz(Math.floor(t / 1000).toString(36).toUpperCase(), new Date(t).toISOString());
      return;
    }
  } catch { /* yoksay */ }
  yaz('YEREL', 'damga alınamadı');
})();
import('./entities/Enemy.js').then((m) => { window.DUSMAN_SINIF = m.Dusman; });

window.addEventListener('error', (ev) => {
  hataGoster('Beklenmeyen hata', ev.error ?? ev.message);
});
window.addEventListener('unhandledrejection', (ev) => {
  hataGoster('İşlenmeyen hata', ev.reason);
});

oyunMotoru.baslat();

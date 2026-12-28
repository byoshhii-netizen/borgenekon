/* ============================================================
   BORGENEKON — hesap ve bulut kaydı (istemci tarafı)

   Oyun hesapsız da oynanır: ilerleme tarayıcıda durur. Giriş
   yapıldığında aynı ilerleme buluta taşınır ve o andan sonra
   her değişiklik sunucuya da yazılır. Başka bir bilgisayardan
   giriş yapınca oyuncu kaldığı yerden devam eder.

   Tasarım kuralları:
   · Yerel kayıt ASLA kapatılmaz. Sunucu erişilemezse oyun
     kesintisiz sürer, bağlantı gelince biriken değişiklik
     tek seferde gönderilir.
   · Yazma istekleri geciktirilir (debounce): her mermi için
     istek atılmaz.
   · Sekme kapanırken bekleyen kayıt sendBeacon ile gönderilir.
   ============================================================ */

import { OlayYayici } from './Utils.js';

const MISAFIR_YEDEK = 'borgenekon.misafir.kunye.v1';
const MISAFIR_AYAR_YEDEK = 'borgenekon.misafir.ayarlar.v1';
const SON_HESAP = 'borgenekon.sonHesap.v1';

const GECIKME_MS = 2500;        // yazma geciktirme
const YENIDEN_DENE_MS = 15000;  // başarısız yazmayı yeniden deneme

export const HESAP_DURUMU = {
  BILINMIYOR: 'bilinmiyor',     // sunucuya daha sorulmadı
  KAPALI: 'kapali',             // sunucuda hesap sistemi yok (yerel dosya / vt yok)
  MISAFIR: 'misafir',
  GIRISLI: 'girisli'
};

class HesapYoneticisi extends OlayYayici {
  constructor() {
    super();
    this.durum = HESAP_DURUMU.BILINMIYOR;
    this.kullanici = null;
    this.surum = 0;
    this.sonSenkron = null;
    this.senkronDurumu = 'bekleme';   // bekleme | yaziliyor | hata | kapali
    this.sonHata = null;

    this._zamanlayici = null;
    this._yazmaSuruyor = false;
    this._tekrarBekliyor = false;
    this._kaynak = null;              // () => ({kunye, ayarlar})

    this._sayfaKapanisiBagla();
  }

  /* ---------------- kurulum ---------------- */
  /**
   * @param {() => {kunye:object, ayarlar:object}} kaynak
   *        Anlık kayıt verisini üreten geri çağrı.
   */
  kaynagiBagla(kaynak) { this._kaynak = kaynak; }

  get girisliMi() { return this.durum === HESAP_DURUMU.GIRISLI; }
  get hesapVarMi() { return this.durum !== HESAP_DURUMU.KAPALI; }

  /** Son giriş yapılan kullanıcı adı (giriş kutusunu doldurmak için). */
  get sonKullaniciAdi() {
    try { return localStorage.getItem(SON_HESAP) || ''; } catch { return ''; }
  }

  /* ---------------- ağ yardımcıları ---------------- */
  async _istek(yol, secenek = {}) {
    const cevap = await fetch(yol, {
      credentials: 'same-origin',
      headers: secenek.govde ? { 'Content-Type': 'application/json' } : undefined,
      method: secenek.yontem || 'GET',
      body: secenek.govde ? JSON.stringify(secenek.govde) : undefined
    });
    let veri = null;
    if (cevap.status !== 204) {
      veri = await cevap.json().catch(() => null);
    }
    if (!cevap.ok) {
      const e = new Error(veri?.mesaj || 'Sunucuya ulaşılamadı.');
      e.kod = veri?.hata || ('HTTP_' + cevap.status);
      e.durumKodu = cevap.status;
      e.veri = veri;
      throw e;
    }
    return veri;
  }

  /* ---------------- oturum ---------------- */
  /** Açılışta çağrılır: sunucuda hesap sistemi var mı, oturum açık mı? */
  async baslat() {
    // file:// ile açıldıysa sunucu yok
    if (location.protocol === 'file:') {
      this._durumAyarla(HESAP_DURUMU.KAPALI);
      return this.durum;
    }
    try {
      const v = await this._istek('/api/hesap');
      if (!v?.hesapAcik) {
        this._durumAyarla(HESAP_DURUMU.KAPALI);
        return this.durum;
      }
      if (v.kullanici) {
        this.kullanici = v.kullanici;
        this._durumAyarla(HESAP_DURUMU.GIRISLI);
      } else {
        this.kullanici = null;
        this._durumAyarla(HESAP_DURUMU.MISAFIR);
      }
    } catch {
      // sunucuya ulaşılamadı: oyun misafir gibi çalışsın
      this._durumAyarla(HESAP_DURUMU.KAPALI);
    }
    return this.durum;
  }

  _durumAyarla(yeni) {
    if (this.durum === yeni) { this.yay('degisti', this.ozet()); return; }
    this.durum = yeni;
    if (yeni === HESAP_DURUMU.KAPALI) this.senkronDurumu = 'kapali';
    this.yay('degisti', this.ozet());
  }

  ozet() {
    return {
      durum: this.durum,
      kullanici: this.kullanici,
      senkronDurumu: this.senkronDurumu,
      sonSenkron: this.sonSenkron,
      sonHata: this.sonHata
    };
  }

  /* ---------------- kayıt / giriş ---------------- */
  async kayitOl(kullaniciAdi, sifre) {
    const v = await this._istek('/api/hesap/kayit', {
      yontem: 'POST', govde: { kullaniciAdi, sifre }
    });
    this.kullanici = v.kullanici;
    this._sonHesabiYaz(v.kullanici.kullaniciAdi);
    this._durumAyarla(HESAP_DURUMU.GIRISLI);
    return v.kullanici;
  }

  async girisYap(kullaniciAdi, sifre) {
    const v = await this._istek('/api/hesap/giris', {
      yontem: 'POST', govde: { kullaniciAdi, sifre }
    });
    this.kullanici = v.kullanici;
    this._sonHesabiYaz(v.kullanici.kullaniciAdi);
    this._durumAyarla(HESAP_DURUMU.GIRISLI);
    return v.kullanici;
  }

  async cikisYap(hepsi = false) {
    try {
      await this._istek(hepsi ? '/api/hesap/cikis-hepsi' : '/api/hesap/cikis', { yontem: 'POST' });
    } catch { /* çevrimdışıysa bile yerelde çıkış yapılsın */ }
    this.kullanici = null;
    this.surum = 0;
    this.sonSenkron = null;
    this._zamanlayiciyiIptal();
    this._durumAyarla(HESAP_DURUMU.MISAFIR);
  }

  async sifreDegistir(eskiSifre, yeniSifre) {
    await this._istek('/api/hesap/sifre', { yontem: 'POST', govde: { eskiSifre, yeniSifre } });
  }

  async hesabiSil(sifre, onay) {
    await this._istek('/api/hesap/sil', { yontem: 'POST', govde: { sifre, onay } });
    this.kullanici = null;
    this.surum = 0;
    this._zamanlayiciyiIptal();
    this._durumAyarla(HESAP_DURUMU.MISAFIR);
  }

  _sonHesabiYaz(ad) {
    try { localStorage.setItem(SON_HESAP, ad); } catch { /* yoksay */ }
  }

  /* ---------------- misafir yedeği ----------------
     Giriş yapılmadan önceki yerel ilerleme bir kenara alınır;
     çıkış yapınca geri yüklenir. Böylece hesaba girmek
     misafir kaydını yok etmez. */
  misafirYedegiAl(kunye, ayarlar) {
    try {
      localStorage.setItem(MISAFIR_YEDEK, JSON.stringify(kunye));
      localStorage.setItem(MISAFIR_AYAR_YEDEK, JSON.stringify(ayarlar ?? {}));
    } catch { /* yoksay */ }
  }

  misafirYedeginiOku() {
    try {
      const k = localStorage.getItem(MISAFIR_YEDEK);
      const a = localStorage.getItem(MISAFIR_AYAR_YEDEK);
      return {
        kunye: k ? JSON.parse(k) : null,
        ayarlar: a ? JSON.parse(a) : null
      };
    } catch { return { kunye: null, ayarlar: null }; }
  }

  misafirYedeginiSil() {
    try {
      localStorage.removeItem(MISAFIR_YEDEK);
      localStorage.removeItem(MISAFIR_AYAR_YEDEK);
    } catch { /* yoksay */ }
  }

  /* ---------------- ilerleme ---------------- */
  /** Buluttaki kaydı getirir. */
  async ilerlemeyiGetir() {
    const v = await this._istek('/api/ilerleme');
    this.surum = v.surum ?? 0;
    return v;
  }

  /**
   * Hesabın buluttaki ilerlemesini boş künyeyle değiştirir. Sürüm
   * gönderilmez: başka cihazda daha yeni kayıt olsa da silinir.
   * Olmazsa hata fırlatır, çağıran hiçbir şeyi silmez.
   */
  async ilerlemeyiSil(kunye, ayarlar) {
    this._zamanlayiciyiIptal(); if (!this.girisliMi) return;
    const v = await this._istek('/api/ilerleme', { yontem: 'PUT', govde: { kunye, ayarlar } });
    this.surum = v?.surum ?? this.surum; this._kaynak = null;      // bundan sonra eski veri gitmesin
  }

  /** Hemen yaz (giriş sonrası ilk aktarım gibi kritik anlarda). */
  async hemenKaydet() {
    this._zamanlayiciyiIptal();
    return this._yaz();
  }

  /** Değişiklik oldu: biraz bekleyip gönder. */
  kaydetPlanla() {
    if (!this.girisliMi || !this._kaynak) return;
    this._zamanlayiciyiIptal();
    this._zamanlayici = setTimeout(() => { this._yaz(); }, GECIKME_MS);
  }

  _zamanlayiciyiIptal() {
    if (this._zamanlayici) { clearTimeout(this._zamanlayici); this._zamanlayici = null; }
  }

  async _yaz() {
    if (!this.girisliMi || !this._kaynak) return null;
    if (this._yazmaSuruyor) {
      // yazma sürerken yeni istek geldi: bitince bir kez daha yaz
      this._tekrarBekliyor = true;
      return null;
    }
    this._yazmaSuruyor = true;
    this.senkronDurumu = 'yaziliyor';
    this.yay('degisti', this.ozet());

    try {
      const { kunye, ayarlar } = this._kaynak();
      const v = await this._istek('/api/ilerleme', {
        yontem: 'PUT', govde: { kunye, ayarlar, temelSurum: this.surum }
      });
      this.surum = v.surum;
      this.sonSenkron = new Date();
      this.senkronDurumu = 'bekleme';
      this.sonHata = null;
      this.yay('degisti', this.ozet());
      this.yay('kaydedildi', { surum: this.surum });
      return v;
    } catch (e) {
      if (e.kod === 'CAKISMA') {
        /* Başka cihaz daha yeni: sunucudakini al, oyunu ona göre
           tazele. Veri kaybı yerine birleşme tercih edilir. */
        this.senkronDurumu = 'bekleme';
        this.surum = e.veri?.sunucu?.surum ?? this.surum;
        this.yay('cakisma', e.veri?.sunucu ?? null);
        return null;
      }
      if (e.kod === 'GIRIS_GEREKLI') {
        this.kullanici = null;
        this._durumAyarla(HESAP_DURUMU.MISAFIR);
        this.yay('oturum-dustu');
        return null;
      }
      this.senkronDurumu = 'hata';
      this.sonHata = e.mesaj || 'Bulut kaydı yapılamadı.';
      this.yay('degisti', this.ozet());
      // bağlantı gelince yeniden dene
      if (!this._tekrarBekliyor) {
        this._zamanlayici = setTimeout(() => { this._yaz(); }, YENIDEN_DENE_MS);
      }
      return null;
    } finally {
      this._yazmaSuruyor = false;
      if (this._tekrarBekliyor) {
        this._tekrarBekliyor = false;
        this.kaydetPlanla();
      }
    }
  }

  /* ---------------- sekme kapanışı ----------------
     Bekleyen bir yazma varken sekme kapanırsa kayıp olmasın. */
  _sayfaKapanisiBagla() {
    const gonder = () => {
      if (!this.girisliMi || !this._kaynak || !this._zamanlayici) return;
      this._zamanlayiciyiIptal();
      try {
        const { kunye, ayarlar } = this._kaynak();
        const govde = JSON.stringify({ kunye, ayarlar, temelSurum: this.surum });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/ilerleme-beacon',
            new Blob([govde], { type: 'application/json' }));
        }
      } catch { /* yoksay */ }
    };
    window.addEventListener('pagehide', gonder);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        // görünürlük kaybında normal yolla yaz (beacon'a göre güvenilir)
        if (this._zamanlayici) { this._zamanlayiciyiIptal(); this._yaz(); }
      }
    });
  }
}

export const hesap = new HesapYoneticisi();

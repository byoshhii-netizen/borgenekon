/* ============================================================
   BORGENEKON — oyun durumu ve asker künyesi
   Durum makinesi + kalıcı ilerleme (para, rütbe, envanter)
   ============================================================ */

import { OlayYayici, derinBirlestir, SERBEST } from './Utils.js';
/* Hesap katmanı sonradan bağlanır (döngüsel içe aktarmayı
   önlemek için doğrudan import edilmez). */
let _bulut = null;

const KAYIT = 'borgenekon.kunye.v1';

export const DURUM = {
  YUKLENIYOR: 'yukleniyor',
  ANA_MENU: 'ana-menu',
  AYARLAR: 'ayarlar',
  KUNYE: 'kunye',
  SINEMATIK: 'sinematik',
  OYUN: 'oyun',
  DURAKLATILDI: 'duraklatildi',
  MARKET: 'market',
  HARITA: 'harita',
  GOREV_SONU: 'gorev-sonu'
};

export const RUTBELER = [
  { ad: 'ER', esik: 0 },
  { ad: 'ONBAŞI', esik: 25 },
  { ad: 'ÇAVUŞ', esik: 70 },
  { ad: 'ASTSUBAY', esik: 150 },
  { ad: 'ÜSTEĞMEN', esik: 280 },
  { ad: 'YÜZBAŞI', esik: 450 },
  { ad: 'BİNBAŞI', esik: 700 },
  { ad: 'ALBAY', esik: 1100 }
];

const VARSAYILAN_KUNYE = {
  para: 0,
  bp: 0,                       // BorParası: şimdilik hiçbir yerden kazanılmaz
  toplamKill: 0,
  toplamKafa: 0,
  rekorDalga: 0,
  rekorKill: 0,
  oynananGorev: 0,
  toplamSure: 0,
  sahipSilahlar: ['m416', 'glock19'],
  sahipEsyalar: [],
  bicak: 'sungu', bicaklar: ['sungu'],   // elindeki ve sahip olunan bıçaklar
  takviyeler: {},           // silahAdi -> SAHİP OLUNAN eklenti anahtarları
  takili: {},               // silahAdi -> O AN TAKILI olanlar (yuva başına tek)
  tamamlananBolumler: [],
  hikayeNoktasi: null,         // {anahtar, adim}: bölüm içi kontrol noktası
  egitimGorulduMu: false,
  ilkGirisYapildi: false,
  cepheBrifingiGoruldu: false,
  korhartuBrifingi: false,         // yeni başkan brifingi
  cepheOturumu: null          // yarıda kalan cephe harekâtı
};

class OyunDurumu extends OlayYayici {
  constructor() {
    super();
    this.durum = DURUM.YUKLENIYOR;
    this.oncekiDurum = null;
    this.kunye = structuredClone(VARSAYILAN_KUNYE);
    this.aktifMod = null;        // 'cephe' | 'hikaye' | 'egitim'
    this.oturum = this._yeniOturum();
    this.yukle();
  }

  _yeniOturum() {
    return {
      kill: 0, kafa: 0, bicak: 0, yumruk: 0,
      sizan: 0, dalga: 1, para: 0, hasarVerilen: 0, hasarAlinan: 0,
      atilanMermi: 0, isabet: 0, baslangic: 0, sure: 0,
      havaDestegi: 0,
      /* birlik kayıpları ve asker alımı */
      sehit: 0, yarali: 0, alinanAsker: 0
    };
  }

  /* ---------------- durum geçişleri ---------------- */
  durumaGec(yeni, veri = null) {
    if (this.durum === yeni) return;
    this.oncekiDurum = this.durum;
    this.durum = yeni;
    this.yay('durum', { yeni, onceki: this.oncekiDurum, veri });
  }

  get oyundaMi() {
    return this.durum === DURUM.OYUN;
  }
  get oyunSahnesiAcikMi() {
    return [DURUM.OYUN, DURUM.DURAKLATILDI, DURUM.MARKET, DURUM.HARITA, DURUM.GOREV_SONU].includes(this.durum);
  }

  /* ---------------- para ---------------- */
  paraEkle(miktar, sebep = '') {
    if (SERBEST.acik) return; if (SERBEST.ag) { SERBEST.ag.ekle(miktar, sebep); return; }
    this.kunye.para += miktar;
    this.oturum.para += miktar;
    this.yay('para', { miktar, toplam: this.kunye.para, sebep });
    this.kaydetPlanla();
  }

  /** BorParası: doğrudan bıçak alımında geçer. Kazandıran bir yer yok; ekleyecek olan bpEkle'yi çağırır. */
  bpEkle(miktar) { this.kunye.bp = (this.kunye.bp ?? 0) + miktar; this.yay('para', { miktar: 0, toplam: this.kunye.para, bp: this.kunye.bp }); this.kaydetPlanla(); }
  bpHarca(miktar) { if (SERBEST.acik) return true; if ((this.kunye.bp ?? 0) < miktar) return false; this.bpEkle(-miktar); return true; }
  paraHarca(miktar) {
    if (SERBEST.acik) return true; if (SERBEST.ag) return SERBEST.ag.harca(miktar);
    if (this.kunye.para < miktar) return false;
    this.kunye.para -= miktar;
    this.yay('para', { miktar: -miktar, toplam: this.kunye.para });
    this.kaydetPlanla();
    return true;
  }

  /* ---------------- rütbe ---------------- */
  get rutbe() {
    let r = RUTBELER[0];
    for (const x of RUTBELER) if (this.kunye.toplamKill >= x.esik) r = x;
    return r;
  }
  get sonrakiRutbe() {
    return RUTBELER.find((x) => this.kunye.toplamKill < x.esik) ?? null;
  }

  /* ---------------- envanter ---------------- */
  silahSahip(ad) { return this.kunye.sahipSilahlar.includes(ad); }
  silahAl(ad) {
    if (!this.silahSahip(ad)) {
      this.kunye.sahipSilahlar.push(ad); SERBEST.ag?.silah(ad);
      this.yay('envanter', { tur: 'silah', ad });
      this.kaydet();
    }
  }
  bicakSahip(k) { return k === 'sungu' || (this.kunye.bicaklar ?? []).includes(k); }
  bicakAl(k) { (this.kunye.bicaklar ??= ['sungu']); if (!this.kunye.bicaklar.includes(k)) this.kunye.bicaklar.push(k); this.kaydet(); }
  esyaSahip(ad) { return this.kunye.sahipEsyalar.includes(ad); }
  esyaAl(ad) {
    if (!this.esyaSahip(ad)) {
      this.kunye.sahipEsyalar.push(ad);
      this.yay('envanter', { tur: 'esya', ad });
      this.kaydet();
    }
  }
  takviyeSahip(silah, ek) { return (this.kunye.takviyeler[silah] ?? []).includes(ek); }

  /**
   * O an silaha TAKILI parçalar (atölyede seçilenler).
   * Eski kayıtlarda `takili` yoktu: sahip olunan parçalardan
   * yuva başına birer tane seçilerek bir kerelik göç yapılır.
   */
  takiliAl(silah) {
    if (!this.kunye.takili) this.kunye.takili = {};
    if (this.kunye.takili[silah]) return this.kunye.takili[silah];
    const sahip = this.kunye.takviyeler?.[silah] ?? [];
    this.kunye.takili[silah] = [...sahip];
    return this.kunye.takili[silah];
  }

  /** Takılı parça listesini ayarlar (yuva başına tek parça). */
  takiliAyarla(silah, liste) {
    if (!this.kunye.takili) this.kunye.takili = {};
    this.kunye.takili[silah] = [...liste];
    this.yay('envanter', { tur: 'takili', silah, liste });
    this.kaydetPlanla();
  }
  takviyeAl(silah, ek) {
    if (!this.kunye.takviyeler[silah]) this.kunye.takviyeler[silah] = [];
    if (!this.kunye.takviyeler[silah].includes(ek)) {
      this.kunye.takviyeler[silah].push(ek);
      this.yay('envanter', { tur: 'takviye', silah, ek });
      this.kaydet();
    }
  }

  /* ---------------- oturum ---------------- */
  gorevBasladi(mod) {
    this.aktifMod = mod;
    this.oturum = this._yeniOturum();
    this.oturum.baslangic = performance.now();
    this.kunye.oynananGorev++;
    this.yay('gorev-basladi', { mod });
  }

  gorevBitti(basarili) {
    const o = this.oturum;
    o.sure = (performance.now() - o.baslangic) / 1000;
    this.kunye.toplamSure += o.sure;
    this.kunye.toplamKill += o.kill;
    this.kunye.toplamKafa += o.kafa;
    this.kunye.rekorDalga = Math.max(this.kunye.rekorDalga, o.dalga);
    this.kunye.rekorKill = Math.max(this.kunye.rekorKill, o.kill);
    this.kaydet();
    this.yay('gorev-bitti', { basarili, oturum: { ...o } });
  }

  /**
   * Para artık anında gelmiyor: komutana teslim edilene kadar
   * "bekleyen hesap" olarak birikir.
   */
  oldurmeKaydet({ kafa = false, silah = 'm416', odul = 0 } = {}) {
    this.oturum.kill++;
    if (kafa) this.oturum.kafa++;
    if (silah === 'bicak') this.oturum.bicak++;
    if (silah === 'el') this.oturum.yumruk++;
    this.bekleyenKill = (this.bekleyenKill ?? 0) + 1;
    this.bekleyenOdul = (this.bekleyenOdul ?? 0) + odul;
    this.yay('oldurme', { kafa, silah, odul, bekleyen: this.bekleyenOdul });
  }

  /** Komutana teslim: biriken hesabı öder ve sıfırlar. */
  hesabiKapat() {
    const kill = this.bekleyenKill ?? 0;
    const odul = Math.round(this.bekleyenOdul ?? 0);
    this.bekleyenKill = 0;
    this.bekleyenOdul = 0;
    if (odul > 0) this.paraEkle(odul, 'komutan');
    return { kill, odul };
  }

  get bekleyenHesap() {
    return { kill: this.bekleyenKill ?? 0, odul: Math.round(this.bekleyenOdul ?? 0) };
  }

  /* ---------------- kayıt ----------------
     Yerel kayıt her zaman yapılır; giriş yapılmışsa bulut
     kaydı ayrıca planlanır (gecikmeli, toplu). */
  kaydet() {
    if (SERBEST.acik || SERBEST.ag || this.silindi) return;      // takılmacada olan takılmacada kalır; silinen geri yazılmaz
    this._bekleyenKayit = false;
    try { localStorage.setItem(KAYIT, JSON.stringify(this.kunye)); }
    catch (e) { console.warn('Künye kaydedilemedi', e); }
    _bulut?.kaydetPlanla?.();
  }

  /**
   * Gecikmeli kayıt.
   *
   * localStorage.setItem + JSON.stringify ana iş parçacığını
   * KİLİTLER. Künye büyüdükçe (harekât kaydı, düşman konumları)
   * bu tek çağrı 10-40 ms sürebiliyor; oyun ortasında yapılınca
   * gözle görülür bir takılma oluyordu. Kayıt artık tarayıcının
   * boş anına bırakılır ve aradaki istekler tek yazmada birleşir.
   */
  kaydetPlanla() {
    if (this._bekleyenKayit) return;
    this._bekleyenKayit = true;
    const yaz = () => {
      if (!this._bekleyenKayit) return;
      this.kaydet();
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(yaz, { timeout: 2500 });
    } else {
      setTimeout(yaz, 180);
    }
  }

  /** Bekleyen kayıt varsa hemen yaz (sayfa kapanışı vb.). */
  kaydiBosalt() { if (this._bekleyenKayit) this.kaydet(); }
  yukle() {
    try {
      const ham = localStorage.getItem(KAYIT);
      if (ham) derinBirlestir(this.kunye, JSON.parse(ham));
    } catch (e) { console.warn('Künye okunamadı', e); }
  }

  /** Bulut katmanını bağlar (main.js açılışta çağırır). */
  bulutuBagla(bulut) { _bulut = bulut; }

  /** Künyenin ham kopyası — buluta gönderilecek veri. */
  kunyeKopyasi() { return structuredClone(this.kunye); }

  /**
   * Buluttan gelen künyeyi uygular. Yerel kayda da yazılır ama
   * tekrar buluta gönderilmez (döngü olmasın).
   * @param {object} veri
   */
  kunyeyiDegistir(veri) {
    this.kunye = structuredClone(VARSAYILAN_KUNYE);
    if (veri) derinBirlestir(this.kunye, veri);
    try { localStorage.setItem(KAYIT, JSON.stringify(this.kunye)); }
    catch (e) { console.warn('Künye kaydedilemedi', e); }
    this.yay('kunye-degisti', { kaynak: 'bulut' });
  }
  /* ---------------- yarıda kalan cephe harekâtı ---------------- */
  oturumKaydet(veri, hemen = false) {
    this.kunye.cepheOturumu = veri;
    if (hemen) this.kaydet();
    else this.kaydetPlanla();
  }
  oturumTemizle() {
    if (!this.kunye.cepheOturumu) return;
    this.kunye.cepheOturumu = null;
    this.kaydet();
  }
  get devamEdenOturum() { return this.kunye.cepheOturumu; }

  /** Boş bir künye: ilerleme silinirken buluta bu yazılır. */
  bosKunye() { return structuredClone(VARSAYILAN_KUNYE); }
  /**
   * İlerlemeyi siler. Ardından sayfa yenilenir; arada kapanış kaydı
   * eski ilerlemeyi geri yazmasın diye kayıt kapanır.
   */
  ilerlemeyiSil() {
    this.kunye = this.bosKunye(); this.kunye.ilkGirisYapildi = true;
    localStorage.setItem(KAYIT, JSON.stringify(this.kunye));
    this.silindi = true;
  }

  /** İsabet oranı yüzdesi. */
  get isabetOrani() {
    const o = this.oturum;
    return o.atilanMermi > 0 ? (o.isabet / o.atilanMermi) * 100 : 0;
  }
}

export const oyun = new OyunDurumu();

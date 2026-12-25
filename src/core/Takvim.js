/* ============================================================
   Takvim.js — HUDUT TAKVİMİ

   Oyun artık "1. dalga, 2. dalga" diye saymıyor. Sınırda gün
   gün yaşanıyor: Pazartesi, Salı, Çarşamba… Bazı günler temas
   olmuyor, bazı günler bir, bazı günler iki baskın geliyor.

   Sessiz günler oyunun nefes aldığı yerdir: kasabaya iner,
   çayını içer, askerinle konuşur, sığınağını toparlarsın.

   Gün programı GÜN NUMARASINDAN üretilir (deterministik):
   aynı kayıt her açılışta aynı takvimi verir, kaydedilecek
   fazladan bir şey yoktur.
   ============================================================ */

export const GUNLER = [
  'PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA', 'CUMARTESİ', 'PAZAR'
];

/** Gün numarasından sabit, tekrarlanabilir karma. */
function karma(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >>> 15;
  x = (x * 2246822519) >>> 0;
  x ^= x >>> 13;
  x = (x * 3266489917) >>> 0;
  x ^= x >>> 16;
  /* HATA: `^=` işaretli 32 bit tamsayı döndürür; son satırda
     x negatif kalabiliyordu. Negatif karma, karıştırma
     indeksini eksiye düşürüp listeye `undefined` yazıyordu —
     takvimde boş günler çıkıyordu. */
  return (x >>> 0) / 4294967296;
}

export class Takvim {
  constructor() {
    this.gun = 1;
    this.gunlukDalga = 0;     // bugün kaçıncı baskın verildi
    this.duyuruldu = false;   // günün bittiği oyuncuya söylendi mi
    this.baskinVar = false;
  }

  get gunAdi() { return GUNLER[(this.gun - 1) % 7]; }
  get hafta() { return Math.floor((this.gun - 1) / 7) + 1; }

  get baslik() {
    return this.hafta > 1
      ? `${this.gunAdi} · ${this.hafta}. HAFTA`
      : this.gunAdi;
  }

  /**
   * O gün kaç baskın gelecek: 0, 1 ya da 2.
   *
   * Saf rastgelelik kötü bir takvim veriyordu — arka arkaya
   * sekiz sessiz gün çıkabiliyordu. Bunun yerine HER HAFTAYA
   * sabit bir karne verilir (kaç sessiz, kaç tek, kaç çift
   * baskınlı gün) ve günler hafta numarasına göre karıştırılır.
   * Böylece ritim tutar: her haftada mutlaka nefes alınacak bir
   * gün ve mutlaka zorlu bir gün olur.
   */
  dalgaSayisi(gun = this.gun) {
    if (gun <= 2) return 1;
    const hafta = Math.floor((gun - 1) / 7) + 1;
    const gunIndis = (gun - 1) % 7;

    /* Hafta karnesi: [sessiz, tek, çift] gün sayıları. */
    let sessiz = 2, cift = 1;
    if (hafta >= 2) { sessiz = 2; cift = 2; }
    if (hafta >= 4) { sessiz = 1; cift = 3; }
    if (hafta >= 7) { sessiz = 1; cift = 4; }
    const tek = 7 - sessiz - cift;

    const liste = [];
    for (let i = 0; i < sessiz; i++) liste.push(0);
    for (let i = 0; i < tek; i++) liste.push(1);
    for (let i = 0; i < cift; i++) liste.push(2);

    /* hafta numarasına göre deterministik karıştırma */
    for (let i = liste.length - 1; i > 0; i--) {
      const j = Math.floor(karma(hafta * 101 + i * 7) * (i + 1));
      const t = liste[i]; liste[i] = liste[j]; liste[j] = t;
    }
    return liste[gunIndis];
  }

  /** Bugün temas var mı? */
  get bugunTemasVar() { return this.dalgaSayisi() > 0; }

  /** Bugünkü baskınların hepsi verildi mi? */
  get gunTamamlandi() { return this.gunlukDalga >= this.dalgaSayisi(); }

  get kalanDalga() { return Math.max(0, this.dalgaSayisi() - this.gunlukDalga); }

  /**
   * Oyuncuya gösterilen durum. Kaç baskın kaldığını ve ne zaman
   * geleceğini SÖYLEMEZ: hat sakindir, ta ki siren çalana kadar.
   */
  get durumMetni() {
    if (this.baskinVar) return 'HAT TEMASTA';
    if (!this.duyuruldu) return 'HAT SAKİN';
    return this.dalgaSayisi() === 0 ? 'TEMAS YOK, DİNLENEBİLİRSİN' : 'GÜN TAMAMLANDI, DİNLENEBİLİRSİN';
  }

  /** Sessiz günlerde istihbaratın notu. */
  get sessizGunNotu() {
    const notlar = [
      'Karşı taraf bugün kıpırdamıyor. Telsizde ses yok.',
      'Keşif kolu döndü: hatta hareket görülmedi.',
      'Hava muhalefeti var, bugün geçiş beklenmiyor.',
      'Karşıda ikmal günü. Bugün rahatız.',
      'Devriyeler temiz döndü. Günü değerlendir.'
    ];
    return notlar[Math.floor(karma(this.gun * 13 + 1) * notlar.length)];
  }

  /** Bir baskın tamamlandı. */
  dalgaBitti() { this.gunlukDalga++; }

  /** Yeni güne geç (uyuyunca). @returns {object} yeni günün özeti */
  gunuBitir() {
    this.gun++;
    this.gunlukDalga = 0; this.duyuruldu = false;
    return {
      gun: this.gun, gunAdi: this.gunAdi, baslik: this.baslik,
      dalga: this.dalgaSayisi(), durum: this.durumMetni
    };
  }

  durumuVer() { return { gun: this.gun, gunlukDalga: this.gunlukDalga, duyuruldu: this.duyuruldu }; }

  durumuYukle(d) {
    if (!d) return;
    this.gun = Math.max(1, d.gun ?? 1);
    this.gunlukDalga = Math.max(0, d.gunlukDalga ?? 0);
    this.duyuruldu = d.duyuruldu ?? this.gunTamamlandi;
  }
}

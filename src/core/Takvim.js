/* ============================================================
   Takvim.js — HUDUT TAKVİMİ

   Oyun "1. dalga, 2. dalga" diye saymaz; günler geçer. Günün
   hedefi, baskın kotası ya da "gün tamamlandı"sı yoktur: gece
   yarısı gün döner, ikmal gelir, karşı taraf toparlanır.
   Baskınlar araya rastgele girer (bkz. Spawner.js).
   ============================================================ */

export const GUNLER = [
  'PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA', 'CUMARTESİ', 'PAZAR'
];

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

  /** Saatin altında yazan durum. Baskının ne zaman geleceğini söylemez. */
  get durumMetni() { return this.ozel ?? (this.baskinVar ? 'HAT TEMASTA' : this.ateskes ? 'ATEŞKES' : 'HAT SAKİN'); }

  /** Bir baskın tamamlandı. */
  dalgaBitti() { this.gunlukDalga++; }

  /** Yeni güne geç (uyuyunca). @returns {object} yeni günün özeti */
  gunuBitir() {
    this.gun++;
    this.gunlukDalga = 0; this.duyuruldu = false;
    return {
      gun: this.gun, gunAdi: this.gunAdi, baslik: this.baslik,
      durum: this.durumMetni
    };
  }

  durumuVer() { return { gun: this.gun, ateskes: !!this.ateskes }; }

  durumuYukle(d) {
    if (!d) return;
    this.gun = Math.max(1, d.gun ?? 1);
    this.ateskes = !!d.ateskes;
  }
}

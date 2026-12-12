/* ============================================================
   BORGENEKON — gecikme (ping) ölçümü

   Oyun sunucusuna gidiş-dönüş süresini ölçer. Hesap sistemi
   açıksa /api/hesap uç noktası, değilse sayfanın kendisi
   yoklanır; her iki durumda da ölçülen şey ağ gecikmesidir.

   Dosyadan (file://) açıldıysa ağ yoktur: "YEREL" döner.
   ============================================================ */

const EN_FAZLA_ORNEK = 8;

class GecikmeOlcer {
  constructor() {
    this.sonMs = null;         // son ölçüm (ms)
    this.ortalamaMs = null;    // son ölçümlerin ortalaması
    this.sapma = 0;            // jitter: ölçümler arası dalgalanma
    this.durum = 'bilinmiyor'; // bilinmiyor | yerel | olculuyor | tamam | hata
    this._ornekler = [];
    this._surdurulen = false;
    this._sayac = 0;
    this._yerelMi = (typeof location !== 'undefined' && location.protocol === 'file:');
    if (this._yerelMi) this.durum = 'yerel';
  }

  /** Oyun döngüsünden çağrılır; aralık saniye cinsindendir. */
  guncelle(dt, aralik = 5) {
    if (this._yerelMi) return;
    this._sayac -= dt;
    if (this._sayac > 0) return;
    this._sayac = Math.max(1, aralik);
    this.olc();
  }

  /** Tek bir ölçüm yapar. */
  async olc() {
    if (this._surdurulen || this._yerelMi) return this.sonMs;
    this._surdurulen = true;
    if (this.durum === 'bilinmiyor') this.durum = 'olculuyor';

    const baslangic = performance.now();
    try {
      /* Önbelleğe takılmasın diye her isteğe benzersiz bir
         parametre eklenir; yanıt gövdesi okunmaz, yalnızca
         başlıkların dönüş süresi ölçülür. */
      const yol = '/api/hesap?ping=' + Date.now();
      const cevap = await fetch(yol, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { 'X-Borgenekon-Ping': '1' }
      });
      /* Gövdeyi okumadan bağlantıyı kapat: ölçüm gidiş-dönüş
         süresi olsun, indirme süresi değil. */
      cevap.body?.cancel?.().catch?.(() => {});
      this._kaydet(performance.now() - baslangic);
      this.durum = 'tamam';
    } catch (e) {
      /* Sunucu yoksa sayfanın kendisini yokla: statik barındırmada
         da bir gecikme değeri gösterebilelim. */
      try {
        const yedekBas = performance.now();
        await fetch(location.pathname + '?ping=' + Date.now(), {
          method: 'HEAD', cache: 'no-store'
        });
        this._kaydet(performance.now() - yedekBas);
        this.durum = 'tamam';
      } catch (e2) {
        this.durum = 'hata';
        this.sonMs = null;
        this.ortalamaMs = null;
      }
    } finally {
      this._surdurulen = false;
    }
    return this.sonMs;
  }

  _kaydet(ms) {
    this.sonMs = Math.round(ms);
    this._ornekler.push(this.sonMs);
    if (this._ornekler.length > EN_FAZLA_ORNEK) this._ornekler.shift();
    const toplam = this._ornekler.reduce((a, b) => a + b, 0);
    this.ortalamaMs = Math.round(toplam / this._ornekler.length);
    let sapmaToplam = 0;
    for (const o of this._ornekler) sapmaToplam += Math.abs(o - this.ortalamaMs);
    this.sapma = Math.round(sapmaToplam / this._ornekler.length);
  }

  /** Göstergede yazacak metin. */
  get metin() {
    if (this._yerelMi) return 'YEREL';
    if (this.durum === 'hata') return 'YOK';
    if (this.sonMs === null) return '—';
    return this.sonMs + ' ms';
  }

  /** Göstergenin rengi için kaba bir sınıflandırma. */
  get sinif() {
    if (this._yerelMi || this.sonMs === null) return '';
    if (this.sonMs < 70) return '';
    if (this.sonMs < 160) return 'orta';
    return 'kotu';
  }
}

export const gecikme = new GecikmeOlcer();

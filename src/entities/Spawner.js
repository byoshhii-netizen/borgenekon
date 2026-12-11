/* ============================================================
   BORGENEKON — dalga ve doğma yöneticisi
   Dalga ilerledikçe düşman sayısı, türü ve agresifliği artar.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { Dusman, DUSMAN_TURLERI } from './Enemy.js';
import { kistir, rastgele, rastgeleSec } from '../core/Utils.js';

/* Dalga bileşimi: hangi dalgadan sonra hangi tür görünür */
const TUR_KILIDI = {
  sizici: 1,
  kesif: 2,
  agirSilah: 3,
  bombaci: 4,
  keskinNisanci: 5,
  komutan: 7
};

/* Türlerin görülme ağırlığı (dalgaya göre) */
function turAgirliklari(dalga) {
  const a = {};
  if (dalga >= TUR_KILIDI.sizici) a.sizici = Math.max(0.6, 10 - dalga * 0.62);
  if (dalga >= TUR_KILIDI.kesif) a.kesif = 3 + dalga * 0.24;
  if (dalga >= TUR_KILIDI.agirSilah) a.agirSilah = 1.4 + dalga * 0.38;
  if (dalga >= TUR_KILIDI.bombaci) a.bombaci = 0.9 + dalga * 0.24;
  if (dalga >= TUR_KILIDI.keskinNisanci) a.keskinNisanci = 0.8 + dalga * 0.22;
  if (dalga >= TUR_KILIDI.komutan) a.komutan = dalga % 4 === 0 ? 3.4 : 0.6 + dalga * 0.08;
  return a;
}

function agirlikliSec(agirliklar) {
  let toplam = 0;
  for (const v of Object.values(agirliklar)) toplam += v;
  let r = Math.random() * toplam;
  for (const [k, v] of Object.entries(agirliklar)) {
    r -= v;
    if (r <= 0) return k;
  }
  return Object.keys(agirliklar)[0] ?? 'sizici';
}

export class DalgaYoneticisi {
  constructor(dunya, motor) {
    this.dunya = dunya;
    this.motor = motor;
    this.dusmanlar = [];
    this.dalga = 0;
    this.dalgaDurumu = 'bekleme';   // 'bekleme' | 'aktif' | 'ara'
    this.araSuresi = 0;
    this.dogacakKalan = 0;
    this.dogmaSayaci = 0;
    this.dalgaToplam = 0;
    this.oldurulen = 0;
    this.sizan = 0;
    this.aktifSinir = 26;           // aynı anda sahnede en fazla düşman
    this.olaylar = {};
    this.toplamDogan = 0;
    this.duraklatildi = false;
    this._gecici = new THREE.Vector3();
  }

  /* ------------------------------------------------------------
     Dalga planı
     ------------------------------------------------------------ */
  dalgaPlani(dalga) {
    const z = ayarlar.zorluk;
    const temel = 6 + Math.floor(dalga * 2.4) + Math.floor(Math.pow(dalga, 1.45) * 0.65);
    const adet = Math.max(5, Math.round(temel * z.spawnCarpan));
    /* Dalga arası sessizlik: nöbet tutmaya, markete gitmeye,
       mevzi almaya yetecek kadar — ama oyuncuyu bekletmeyecek
       kadar kısa. Eskiden ilk dalgalarda 40-165 saniyeye kadar
       çıkabiliyordu (2,5 dakikaya yakın ölü bekleme); şimdi en
       kötü ihtimalle yarım dakika. */
    const enAz = kistir(13 - dalga * 0.3, 6, 13);
    const enCok = kistir(30 - dalga * 0.9, 14, 30);
    const araSure = rastgele(enAz, enCok);
    const dogmaAraligi = kistir(2.4 - dalga * 0.105, 0.28, 2.4);
    /* Zorluk gerçekten tırmansın: can, isabet ve hasar dalga ile
       birlikte belirgin artar; 15. dalgadan sonra ayrı bir basamak. */
    const temelCarpan = 1 + (dalga - 1) * 0.085 + Math.pow(Math.max(0, dalga - 10), 1.45) * 0.03;
    const zorlukCarpan = Math.min(temelCarpan, 7.5);
    return { adet, araSure, dogmaAraligi, zorlukCarpan };
  }

  /** Kayıttan dönüşte belirli bir dalgadan devam et. */
  baslatDalgadan(dalga, { oldurulen = 0, sizan = 0, kalan = null } = {}) {
    this.dalga = Math.max(1, dalga) - 1;
    this.sizan = sizan;
    this.oldurulen = oldurulen;
    this.toplamDogan = 0;
    this.sonrakiDalgayaGec(4.5);
    if (kalan !== null) {
      this.dogacakKalan = Math.max(1, Math.min(kalan, this.plan.adet));
    }
  }

  baslat() {
    this.dalga = 0;
    this.sizan = 0;
    this.oldurulen = 0;
    this.toplamDogan = 0;
    this.sonrakiDalgayaGec(2.5);
  }

  sonrakiDalgayaGec(gecikme = null) {
    this.dalga++;
    this.plan = this.dalgaPlani(this.dalga);
    this.dogacakKalan = this.plan.adet;
    this.dalgaToplam = this.plan.adet;
    this.dalgaDurumu = 'ara';
    this.araSuresi = gecikme ?? this.plan.araSure;
    this.baskinSaati = null;      // baskın hangi oyun saatinde başlayacak
    this.olaylar.dalgaHazirlaniyor?.(this.dalga, this.araSuresi, this.plan);
  }

  /* ---------------- düşman havuzu ----------------
     Her doğumda ~80 mesh + malzeme üretmek kare atlamalarına
     yol açıyordu; ölenleri saklayıp yeniden kullanıyoruz. */
  _havuzaKoy(d) {
    if (!this._havuz) this._havuz = new Map();
    const dizi = this._havuz.get(d.turAnahtari) ?? [];
    if (dizi.length >= 8) { d.yikim(); return; }   // havuz da sınırsız olmasın
    d.uykuyaAl();
    dizi.push(d);
    this._havuz.set(d.turAnahtari, dizi);
  }

  _havuzdanAl(tur) {
    const dizi = this._havuz?.get(tur);
    return dizi && dizi.length ? dizi.pop() : null;
  }

  /**
   * Havuzu ÖN ISIT. Bir düşman ~80 mesh demek; ilk temasta iki üç
   * düşmanın aynı karede yaratılması gözle görülür bir donma
   * yapıyor. Görev başlarken, brifing ekranının arkasında, kare
   * kare birkaç düşman önceden kurulur.
   * @param {string[]} turler
   * @param {number} adet her tür için kaç tane
   */
  async onIsit(turler = ['sizici', 'kesif', 'agirSilah'], adet = 2) {
    if (!this._havuz) this._havuz = new Map();
    for (const tur of turler) {
      if (!DUSMAN_TURLERI[tur]) continue;
      const dizi = this._havuz.get(tur) ?? [];
      while (dizi.length < adet) {
        const d = new Dusman(tur, this.dunya, { zorlukCarpan: 1, dalga: 1 });
        d.uykuyaAl();
        dizi.push(d);
        // her düşmanı ayrı kareye bırak: tek karede yığılmasın
        await new Promise((c) => requestAnimationFrame(() => c()));
      }
      this._havuz.set(tur, dizi);
    }
  }

  _dusmanDogur() {
    const agirliklar = turAgirliklari(this.dalga);
    const tur = agirlikliSec(agirliklar);
    let d = this._havuzdanAl(tur);
    if (d) {
      d.zorluguAyarla(this.plan.zorlukCarpan, this.dalga);
    } else {
      d = new Dusman(tur, this.dunya, {
        zorlukCarpan: this.plan.zorlukCarpan,
        dalga: this.dalga
      });
    }
    this.dunya.dogmaNoktasi(this._gecici);
    d.dogur(this._gecici);
    this.dusmanlar.push(d);
    this.toplamDogan++;
    this.olaylar.dogdu?.(d);
    return d;
  }

  get aktifDusmanlar() {
    return this.dusmanlar.filter((d) => d.canli);
  }
  get aktifSayi() {
    let n = 0;
    for (const d of this.dusmanlar) if (d.canli) n++;
    return n;
  }

  /* ------------------------------------------------------------
     Güncelleme
     ------------------------------------------------------------ */
  guncelle(dt, baglam) {
    if (this.duraklatildi) {
      // uyku sırasında düşmanlar da bekler
      return;
    }
    /* --- dalga akışı --- */
    if (this.dalgaDurumu === 'ara') {
      this.araSuresi -= dt;
      this.olaylar.araSayaci?.(Math.max(0, this.araSuresi));
      if (this.araSuresi <= 0) {
        this.dalgaDurumu = 'aktif';
        this.dogmaSayaci = 0;
        this.olaylar.dalgaBasladi?.(this.dalga, this.plan);
      }
    } else if (this.dalgaDurumu === 'aktif') {
      if (this.dogacakKalan > 0) {
        this.dogmaSayaci -= dt;
        if (this.dogmaSayaci <= 0 && this.aktifSayi < this.aktifSinir) {
          // küçük gruplar hâlinde doğsun
          const grup = Math.min(this.dogacakKalan, 1 + (Math.random() < 0.38 ? 1 : 0)
            + (this.dalga > 8 && Math.random() < 0.25 ? 1 : 0));
          for (let i = 0; i < grup; i++) {
            this._dusmanDogur();
            this.dogacakKalan--;
          }
          this.dogmaSayaci = this.plan.dogmaAraligi * rastgele(0.7, 1.3);
        }
      } else if (this.aktifSayi === 0) {
        this.olaylar.dalgaBitti?.(this.dalga);
        this.sonrakiDalgayaGec();
      }
    }

    /* --- düşmanlar --- */
    for (let i = this.dusmanlar.length - 1; i >= 0; i--) {
      const d = this.dusmanlar[i];
      d.guncelle(dt, baglam);
      if (d.temizlensinMi()) {
        this.dusmanlar.splice(i, 1);
        this._havuzaKoy(d);            // yok etme: yeniden kullan
      }
    }
  }

  /** Dövüş yoğunluğu (0-1) — müzik ve HUD için. */
  get yogunluk() {
    const yakin = this.aktifDusmanlar.length;
    return kistir(yakin / 12, 0, 1);
  }

  oldurmeKaydet(dusman) {
    this.oldurulen++;
  }
  sizmaKaydet() {
    this.sizan++;
  }

  /** Tüm düşmanları temizle (görev sonu / yeniden başlat). */
  temizle() {
    for (const d of this.dusmanlar) d.yikim();
    this.dusmanlar.length = 0;
    if (this._havuz) { for (const dizi of this._havuz.values()) for (const d of dizi) d.yikim(); this._havuz.clear(); }
    this.dalga = 0;
    this.dalgaDurumu = 'bekleme';
    this.sizan = 0;
    this.oldurulen = 0;
    this.toplamDogan = 0;
  }

  /** Hava desteği: alandaki düşmanlara hasar uygula. */
  alanHasari(merkez, yaricap, hasar, baglam) {
    const vurulanlar = [];
    for (const d of this.dusmanlar) {
      if (!d.canli) continue;
      const m = d.konum.distanceTo(merkez);
      if (m > yaricap) continue;
      const dususe = 1 - kistir(m / yaricap, 0, 1) * 0.65;
      const sonuc = d.hasarAl(hasar * dususe, 'govde',
        new THREE.Vector3().subVectors(d.konum, merkez).normalize(), 'hava');
      vurulanlar.push({ dusman: d, sonuc });
    }
    return vurulanlar;
  }
}

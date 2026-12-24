/* ============================================================
   Civilian.js — ŞEHİRLİLER

   Sınırın gerisindeki kasabada yaşayan siviller. Savaşa
   karışmazlar: yürürler, dururlar, konuşurlar, çay içerler.
   Gövde ve animasyon Dusman'dan devralınır (aynı karakter
   modeli, aynı iskelet) ama muharebe davranışının tamamı
   devre dışıdır.
   ============================================================ */

import * as THREE from 'three';
import { Dusman } from './Enemy.js';
import { rastgele, rastgeleTam, rastgeleSec, yaklas } from '../core/Utils.js';

/* ------------------------------------------------------------
   Sivil tipleri
   Kasabada görülen insanlar: esnaf, emekli, genç, kadın, çocuk.
   Hepsinin kıyafeti sade ve mahalleli; üniforma yok.
   ------------------------------------------------------------ */
export const SIVIL_TURLERI = {
  esnaf: {
    ad: 'ESNAF',
    can: 100, hiz: 1.25, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#6d6256', alt: '#3a3630', yelek: '#4a4238', bas: '#b08562' },
    baslik: 'bere', yelek: false, olcek: 1.0, silah: 'yok'
  },
  emekli: {
    ad: 'EMEKLİ',
    can: 100, hiz: 0.95, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#4e5056', alt: '#33343a', yelek: '#3c3e44', bas: '#a87f5d' },
    baslik: 'bere', yelek: false, olcek: 0.97, silah: 'yok'
  },
  genc: {
    ad: 'GENÇ',
    can: 100, hiz: 1.6, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#3f5a6b', alt: '#2f3540', yelek: '#38505e', bas: '#bb8a66' },
    baslik: 'yok', yelek: false, olcek: 1.02, silah: 'yok'
  },
  kadin: {
    ad: 'KADIN',
    can: 100, hiz: 1.3, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#6a4a52', alt: '#443039', yelek: '#5b3f46', bas: '#bd8f6b' },
    baslik: 'basortu', yelek: false, olcek: 0.95, silah: 'yok'
  },
  cocuk: {
    ad: 'ÇOCUK',
    can: 100, hiz: 1.9, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#7a5a3c', alt: '#3b3a33', yelek: '#6a4e34', bas: '#c29472' },
    baslik: 'yok', yelek: false, olcek: 0.74, silah: 'yok'
  },
  isci: {
    ad: 'İŞÇİ',
    can: 100, hiz: 1.35, odul: 0,
    atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0,
    renkler: { ust: '#5c5b3a', alt: '#3e3c2d', yelek: '#53522f', bas: '#ad8260' },
    baslik: 'bere', yelek: false, olcek: 1.04, silah: 'yok'
  }
};

/* ------------------------------------------------------------
   İsimler
   ------------------------------------------------------------ */
const ERKEK_AD = [
  'Mehmet', 'Hüseyin', 'Rıza', 'Necmettin', 'Şükrü', 'Cemil', 'Orhan',
  'Kadir', 'Yaşar', 'Bekir', 'Turgut', 'Sabri', 'Erdoğan', 'Nurettin',
  'Tahsin', 'Lütfü', 'Hikmet', 'Selahattin', 'Vedat', 'Hamdi', 'Muharrem',
  'Zekeriya', 'Fikret', 'Nazmi', 'Sadık', 'İlyas', 'Memduh', 'Cevdet'
];
const KADIN_AD = [
  'Hatice', 'Zehra', 'Sultan', 'Nazlı', 'Emine', 'Şerife', 'Gülten',
  'Hanife', 'Saadet', 'Nuriye', 'Fadime', 'Melek', 'Sabahat', 'Münevver',
  'Hayriye', 'Perihan', 'Hediye', 'Rukiye', 'Şaziye', 'Nebahat'
];
const COCUK_AD = [
  'Emir', 'Poyraz', 'Çınar', 'Kerem', 'Ömer', 'Elif', 'Zeynep',
  'Duru', 'Asya', 'Miraç', 'Bilal', 'Ayaz'
];
const SOYAD = [
  'Közlü', 'Tandıroğlu', 'Akpınar', 'Taşdelen', 'Yurdakul', 'Bozkurt',
  'Demirtaş', 'Karakuş', 'Çetinkaya', 'Üzümcü', 'Gökmen', 'Sarıca',
  'Kayalar', 'Orhun', 'Dağdeviren', 'Böğürtlen', 'Avcıoğlu', 'Gürleyen',
  'Alacalı', 'Kurtoğlu', 'Haydaroğlu', 'Mavikuş', 'Serinkaya', 'Tunçbilek'
];

const KULLANILAN = new Set();

/**
 * Benzersiz sivil kimliği üretir.
 * @param {string} tur SIVIL_TURLERI anahtarı
 */
export function sivilKimligiUret(tur) {
  const kadinMi = tur === 'kadin';
  const cocukMu = tur === 'cocuk';
  const havuz = cocukMu ? COCUK_AD : (kadinMi ? KADIN_AD : ERKEK_AD);
  let ad, soyad, tamAd, deneme = 0;
  do {
    ad = rastgeleSec(havuz);
    soyad = rastgeleSec(SOYAD);
    tamAd = ad + ' ' + soyad;
  } while (KULLANILAN.has(tamAd) && ++deneme < 120);
  KULLANILAN.add(tamAd);

  /* Hitap: yaşa ve cinsiyete göre mahalle âdeti. */
  let hitap = '';
  if (cocukMu) hitap = '';
  else if (tur === 'emekli') hitap = kadinMi ? 'Teyze' : 'Amca';
  else hitap = kadinMi ? 'Abla' : 'Abi';

  return { ad, soyad, tamAd, hitap, gorunenAd: hitap ? ad + ' ' + hitap : tamAd };
}

/* ------------------------------------------------------------
   Karakter çizgileri
   Her sivilin bir mizacı var; diyalogları buradan seçilir.
   ------------------------------------------------------------ */
export const MIZAÇLAR = {
  gevezeci: {
    ad: 'geveze',
    selam: [
      'Hoş geldin komutanım, otur bir çay iç bari.',
      'Gel gel, tam da senden bahsediyorduk.',
      'Allah allah, asker millet hiç durmaz mı yahu?'
    ],
    sohbet: [
      'Dün gece gümbürtüyü duydun mu? Bizim kedi sabaha kadar yatağın altından çıkmadı.',
      'Fırıncı Bekir yine ekmeği erken bitirdi. Sabah altıda gelmen lazım, altıda!',
      'Benim oğlan da askere gidecek seneye. Sen de ona bir akıl ver hele.',
      'Bu kasabada herkes herkesi bilir. Sen de üç güne bizden sayılırsın.'
    ],
    veda: ['Yolun açık olsun.', 'Hadi görüşürüz, çaya beklerim.']
  },
  suskun: {
    ad: 'suskun',
    selam: ['...', 'Hı.', 'Geçmiş olsun.'],
    sohbet: [
      'Çok konuşmam ben.',
      'Burası eskiden kalabalıktı. Şimdi bak.',
      'Sen işine bak, ben işime.'
    ],
    veda: ['Hı.', 'Eyvallah.']
  },
  sikayetci: {
    ad: 'şikâyetçi',
    selam: [
      'Geldin mi? Bir de sen dinle bakalım.',
      'Ooo, devlet kapısı ayağımıza geldi.'
    ],
    sohbet: [
      'Elektrik yine gitti dün. Üç saat mumla oturduk, üç saat.',
      'Su geliyor ama akmıyor. Akıyor ama bulanık. Sen bunu bir yaz bir yere.',
      'Belediye yolu yapacakmış. On iki senedir yapacakmış.',
      'Fiyatlar bir aldı başını gitti. Çayın parasını söylesem inanmazsın.'
    ],
    veda: ['Hadi bakalım, kolay gelsin.', 'Sen de dinlemedin zaten.']
  },
  babacan: {
    ad: 'babacan',
    selam: [
      'Gel evladım, gel. Yorulmuşsun.',
      'Eline sağlık oğlum, zor iş sizinki.'
    ],
    sohbet: [
      'Ben de askerliğimi hudut taburunda yaptım. Kırk altı sene oldu.',
      'Gece nöbetinde en zoru sessizliktir evladım. Ses olsa korkmazsın.',
      'Üşüme sakın. Üşüyen asker uyur, uyuyan asker vurulur.',
      'Anan baban var mı? Haber yolla ara sıra, merak ederler.'
    ],
    veda: ['Allah yardımcın olsun.', 'Kendine iyi bak evladım.']
  },
  esnafca: {
    ad: 'esnaf',
    selam: [
      'Buyur komutanım, ne alırdın?',
      'Hoş geldin, hoş geldin. Taze geldi bugün.'
    ],
    sohbet: [
      'Mal gelmiyor artık, yollar kapalı. Elimizde ne varsa o.',
      'Veresiye defterim şu kalınlıkta oldu, bak. Kimseye de hayır diyemiyorum.',
      'Asker gelirse dükkân şenlenir. Sizden para almam ben zaten, utandırma.',
      'Çay ocağını da biz işletiyoruz. İki kapı yan.'
    ],
    veda: ['Güle güle, yine bekleriz.', 'Sağ ol komutanım.']
  },
  cocukca: {
    ad: 'çocuk',
    selam: [
      'Abi abi! Senin silahın gerçek mi?',
      'Askerler geldi! Askerler geldi!'
    ],
    sohbet: [
      'Ben büyüyünce pilot olacağım. Uçak uçuracağım, tak tak tak.',
      'Dedem diyor ki sen bizi koruyormuşsun. Doğru mu?',
      'Bana bir madalya verir misin? Bir tane olsun.',
      'Topum bahçeye kaçtı. Köpek var orada, korkuyorum.'
    ],
    veda: ['Görüşürüz abi!', 'Yine gel ha!']
  }
};

const MIZAC_ANAHTARLARI = Object.keys(MIZAÇLAR);

/* ============================================================ */
export class Sehirli extends Dusman {
  /**
   * @param {string} turAnahtari SIVIL_TURLERI anahtarı
   * @param {object} dunya
   * @param {object} s {yol: THREE.Vector3[], duraklar: [], ev: THREE.Vector3}
   */
  constructor(turAnahtari, dunya, { yol = null, oturak = null } = {}) {
    super(turAnahtari, dunya, {
      zorlukCarpan: 1, dalga: 1, taraf: 'sivil',
      turTanimi: SIVIL_TURLERI[turAnahtari] ?? SIVIL_TURLERI.esnaf
    });

    this.turAnahtari = turAnahtari;
    this.kimlik = sivilKimligiUret(turAnahtari);
    this.ad = this.kimlik.gorunenAd;
    this.mizacAnahtari = turAnahtari === 'cocuk' ? 'cocukca'
      : turAnahtari === 'esnaf' ? 'esnafca'
      : turAnahtari === 'emekli' ? rastgeleSec(['babacan', 'sikayetci'])
      : rastgeleSec(MIZAC_ANAHTARLARI.filter((m) => m !== 'cocukca' && m !== 'esnafca'));
    this.mizac = MIZAÇLAR[this.mizacAnahtari];

    /* Sivil can barı ve düşman işareti taşımaz. */
    if (this.canBariGrup) this.canBariGrup.visible = false;
    this._canBariKapali = true;

    this.yol = yol;
    this.yolIndis = rastgeleTam(0, Math.max(0, (yol?.length ?? 1) - 1));
    this.oturak = oturak;
    this.durumSivil = oturak ? 'oturuyor' : 'yuruyor';
    this.bekleme = rastgele(0, 4);
    this.konusmaKilidi = 0;
    this.oyuncuyaDonuk = false;
    this._sonSoz = -1;
  }

  /** Sivillerde muharebe yok: hasar almazlar, ölmezler. */
  hasarAl() { return { oldurdu: false, hasar: 0 }; }
  bastirmaUygula() { /* siviller bastırılmaz */ }

  /** Oyuncu konuşmaya başlayınca durur ve döner. */
  konusmayaBasla(oyuncuKonum) {
    this.konusmaKilidi = 60;
    this.oyuncuyaDonuk = true;
    this._oyuncuKonum = oyuncuKonum;
  }

  konusmayiBitir() {
    this.konusmaKilidi = 0;
    this.oyuncuyaDonuk = false;
  }

  /**
   * Mizacına göre bir cümle seçer. Aynı cümleyi üst üste
   * söylemez.
   * @param {'selam'|'sohbet'|'veda'} tur
   */
  soz(tur = 'sohbet') {
    const liste = this.mizac[tur] ?? this.mizac.sohbet;
    if (!liste?.length) return '';
    if (liste.length === 1) return liste[0];
    let i;
    do { i = rastgeleTam(0, liste.length - 1); } while (i === this._sonSoz);
    this._sonSoz = i;
    return liste[i];
  }

  /**
   * HATA: Dusman._animasyon, silahı olmayan karakteri "intihar
   * bombacısı" sayıp kollarını BAŞININ ÜSTÜNE kaldırıyordu.
   * Siviller caddede elleri havada yürüyordu. Sivil kolları
   * burada doğal duruşa alınır.
   */
  _kollariDuzelt(dt, oturuyor) {
    const k = this.kollar;
    if (!k?.sag) return;
    if (oturuyor) {
      /* eller dizlerin üstünde */
      k.sag.omuz.rotation.set(-0.42, 0, 0.08);
      k.sol.omuz.rotation.set(-0.42, 0, -0.08);
      /* Dirsek öne bükülür (eksi yön); artı değer kolu GERİYE
         kırıyordu. */
      k.sag.dirsek.rotation.x = -0.95;
      k.sol.dirsek.rotation.x = -0.95;
    } else {
      const hiz = Math.hypot(this.hiz.x, this.hiz.z);
      const salinim = Math.sin(this.yurumeFazi) * Math.min(1, hiz / 1.4);
      k.sag.omuz.rotation.set(-salinim * 0.5, 0, 0.1);
      k.sol.omuz.rotation.set(salinim * 0.5, 0, -0.1);
      k.sag.dirsek.rotation.x = -0.22 - Math.max(0, salinim) * 0.35;
      k.sol.dirsek.rotation.x = -0.22 - Math.max(0, -salinim) * 0.35;
    }
    k.sag.el.rotation.set(0, 0, 0);
    k.sol.el.rotation.set(0, 0, 0);
  }

  /* ------------------------------------------------------------
     Güncelle — muharebe mantığı YOK
     ------------------------------------------------------------ */
  guncelle(dt, baglam) {
    if (!this.canli) return;

    if (this.konusmaKilidi > 0) {
      this.konusmaKilidi -= dt;
      if (this.konusmaKilidi <= 0) this.oyuncuyaDonuk = false;
    }

    const oturuyor = this.durumSivil === 'oturuyor';
    let hedefHiz = 0;

    if (this.oyuncuyaDonuk && this._oyuncuKonum) {
      /* Konuşurken durur ve oyuncuya döner. */
      this.hedefYaw = Math.atan2(
        this._oyuncuKonum.x - this.konum.x, this._oyuncuKonum.z - this.konum.z);
    } else if (oturuyor) {
      if (this.oturak?.yaw !== undefined) this.hedefYaw = this.oturak.yaw;
    } else if (this.yol?.length) {
      const hedef = this.yol[this.yolIndis];
      const dx = hedef.x - this.konum.x, dz = hedef.z - this.konum.z;
      const uzak = Math.hypot(dx, dz);
      if (uzak < 1.4) {
        this.bekleme -= dt;
        if (this.bekleme <= 0) {
          this.bekleme = rastgele(1.5, 7);
          this.yolIndis = (this.yolIndis + 1) % this.yol.length;
        }
      } else {
        hedefHiz = this.tur.hiz * this.hizCarpan;
        this.hedefYaw = Math.atan2(dx, dz);
        this.hiz.x = yaklas(this.hiz.x, (dx / uzak) * hedefHiz, 4, dt);
        this.hiz.z = yaklas(this.hiz.z, (dz / uzak) * hedefHiz, 4, dt);
      }
    }

    if (hedefHiz === 0) {
      this.hiz.x = yaklas(this.hiz.x, 0, 7, dt);
      this.hiz.z = yaklas(this.hiz.z, 0, 7, dt);
    }

    this.konum.x += this.hiz.x * dt;
    this.konum.z += this.hiz.z * dt;
    this.konum.y = this.dunya.zemin(this.konum.x, this.konum.y, this.konum.z);
    this.dunya.carpismaCoz(this.konum, 0.38 * this.boyCarpan, 1.7 * this.boyCarpan, 0.5);

    /* Oturan sivil sandalyeye yerleşir. Kök ayak hizasındadır;
       kalça oturağa gelsin diye 0.46 m indirilir. */
    if (oturuyor && this.oturak) {
      this.konum.x = this.oturak.konum.x;
      this.konum.z = this.oturak.konum.z;
      this.konum.y = this.oturak.konum.y - 0.46;
    }

    let fark = this.hedefYaw - this.yaw;
    while (fark > Math.PI) fark -= Math.PI * 2;
    while (fark < -Math.PI) fark += Math.PI * 2;
    this.yaw += fark * Math.min(1, dt * 5);

    this.kok.position.copy(this.konum);
    this.kok.rotation.y = this.yaw;
    this._animasyon(dt, baglam?.zaman ?? 0);
    this._kollariDuzelt(dt, oturuyor);

    /* Oturma duruşu: kalçalar öne, dizler bükülü, gövde alçak. */
    if (oturuyor && this.bacaklar?.sol) {
      this.govde.position.y = -0.40;
      this.bacaklar.sol.kalca.rotation.x = -1.35;
      this.bacaklar.sag.kalca.rotation.x = -1.35;
      this.bacaklar.sol.diz.rotation.x = 1.45;
      this.bacaklar.sag.diz.rotation.x = 1.45;
    }
  }
}


/* ============================================================
   Halk — kasabadaki sivillerin yöneticisi
   ============================================================ */
export class Halk {
  constructor(dunya, { sayi = 14 } = {}) {
    this.dunya = dunya;
    this.kasaba = dunya.kasaba ?? null;
    this.siviller = [];
    this.konusulan = null;
    if (!this.kasaba) return;

    const yol = this.kasaba.gezinmeYolu ?? [];
    const oturaklar = [...(this.kasaba.oturaklar ?? [])];
    /* Oturakların bir kısmı dolu olsun; hepsi değil. */
    const oturanSayi = Math.min(Math.floor(sayi * 0.4), oturaklar.length);

    const turler = ['esnaf', 'emekli', 'genc', 'kadin', 'cocuk', 'isci',
      'emekli', 'genc', 'kadin', 'isci', 'esnaf', 'cocuk', 'genc', 'emekli'];

    for (let i = 0; i < sayi; i++) {
      const tur = turler[i % turler.length];
      let oturak = null;
      if (i < oturanSayi && oturaklar.length) {
        oturak = oturaklar.splice(rastgeleTam(0, oturaklar.length - 1), 1)[0];
      }
      const kisi = new Sehirli(tur, dunya, {
        yol: oturak ? null : yol,
        oturak
      });
      const baslangic = oturak
        ? oturak.konum.clone()
        : (yol.length ? yol[rastgeleTam(0, yol.length - 1)].clone()
          : new THREE.Vector3(0, 0, 215));
      kisi.dogur(baslangic);
      if (oturak) {
        kisi.konum.copy(oturak.konum);
        kisi.yaw = oturak.yaw;
      }
      this.siviller.push(kisi);
      dunya.kok.add(kisi.kok);
    }
  }

  guncelle(dt, baglam) {
    for (const s of this.siviller) s.guncelle(dt, baglam);
  }

  /** Oyuncuya en yakın, konuşulabilir sivil. */
  yakindaki(konum, menzil = 2.8) {
    let enIyi = null, enKisa = menzil * menzil;
    for (const s of this.siviller) {
      const dx = s.konum.x - konum.x, dz = s.konum.z - konum.z;
      const m2 = dx * dx + dz * dz;
      if (m2 > enKisa) continue;
      enKisa = m2; enIyi = s;
    }
    return enIyi;
  }

  yikim() {
    for (const s of this.siviller) {
      this.dunya.kok.remove(s.kok);
      s.yikim?.();
    }
    this.siviller.length = 0;
  }
}

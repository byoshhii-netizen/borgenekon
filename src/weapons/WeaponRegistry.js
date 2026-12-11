/* ============================================================
   BORGENEKON — silah ve takviye tanımları
   Bütün sayısal denge değerleri burada toplanmıştır.
   ============================================================ */

export const ATIS_MODU = {
  OTOMATIK: { ad: 'OTOMATİK', kisa: 'OTO' },
  PATLAMALI: { ad: "3'LÜ PATLAMA", kisa: 'PTL' },
  TEKLI: { ad: 'TEK ATIŞ', kisa: 'TEK' }
};

/* ------------------------------------------------------------
   SİLAHLAR
   hasar       : gövde isabetinde temel hasar
   carpanlar   : bölgeye göre hasar çarpanı
   atisHizi    : dakikadaki atış (RPM)
   sarjor      : şarjör kapasitesi
   yedekSarjor : başlangıçta taşınan yedek mermi
   geriTepme   : {dikey, yatay, toparlanma, kick}
   sacilma     : {bel, nisan, hareket, atesBuyume, enFazla, soguma}
   reloadSure  : saniye (boş / dolu)
   mesafe      : hasarın düşmeye başladığı/bittiği mesafe
   ------------------------------------------------------------ */
export const SILAHLAR = {
  el: {
    ad: 'EL',
    tamAd: 'ÇIPLAK EL',
    sinif: 'yakin',
    tur: 'el',
    yuva: 1,
    ikon: 'el',
    hasar: 26,
    carpanlar: { kafa: 1.9, govde: 1, kol: 0.85, bacak: 0.8 },
    atisHizi: 110,
    menzil: 2.1,
    savurmaSuresi: 0.42,
    aciklama: 'Son çare. Sessiz, bedava ve her zaman yanında.',
    sarjor: Infinity,
    yedekSarjor: 0,
    sarjorsuz: true,
    atisModlari: ['TEKLI'],
    nisanAlabilir: false,
    geriTepme: { dikey: 0.4, yatay: 0.2, toparlanma: 9, kick: 0.012 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    ses: 'yumruk'
  },

  m416: {
    ad: 'M416',
    tamAd: 'M416 · 5.56×45 MM',
    sinif: 'tufek',
    tur: 'atesli',
    yuva: 2,
    ikon: 'm416',
    fiyat: 0,
    hasar: 33,
    carpanlar: { kafa: 2.35, govde: 1, kol: 0.82, bacak: 0.76 },
    atisHizi: 740,
    sarjor: 30,
    yedekSarjor: 210,
    enFazlaYedek: 420,
    reloadSure: { dolu: 2.05, bos: 2.65 },
    menzil: { tam: 70, dusus: 240, enAz: 0.52 },
    mermiHizi: 880,
    atisModlari: ['OTOMATIK', 'PATLAMALI', 'TEKLI'],
    nisanAlabilir: true,
    nisanFov: 52,
    nisanSuresi: 0.21,
    nisanMesafe: 0.34,
    geriTepme: { dikey: 1.12, yatay: 0.46, toparlanma: 7.2, kick: 0.028 },
    sacilma: { bel: 2.6, nisan: 0.38, hareket: 2.1, atesBuyume: 0.34, enFazla: 6.2, soguma: 4.6 },
    kovan: { boy: 0.047, cap: 0.0095, renk: 0xc9a227 },
    namluAlev: 1,
    aciklama: 'Birliğin standart piyade tüfeği. Dengeli geri tepme, yüksek atış hızı ve güvenilir hasar.',
    ozellikler: { hasar: 0.62, atisHizi: 0.8, isabet: 0.72, geriTepme: 0.62, hareket: 0.7 },
    ses: 'tufek'
  },

  glock19: {
    ad: 'GLOCK 19',
    tamAd: 'GLOCK 19 · 9×19 MM',
    sinif: 'tabanca',
    tur: 'atesli',
    yuva: 3,
    ikon: 'glock19',
    fiyat: 0,
    hasar: 24,
    carpanlar: { kafa: 2.1, govde: 1, kol: 0.8, bacak: 0.74 },
    atisHizi: 420,
    sarjor: 15,
    yedekSarjor: 100,
    enFazlaYedek: 260,
    reloadSure: { dolu: 1.45, bos: 1.95 },
    menzil: { tam: 26, dusus: 95, enAz: 0.42 },
    mermiHizi: 375,
    atisModlari: ['TEKLI', 'OTOMATIK'],
    nisanAlabilir: true,
    nisanFov: 60,
    nisanSuresi: 0.15,
    nisanMesafe: 0.30,
    geriTepme: { dikey: 1.55, yatay: 0.62, toparlanma: 9.5, kick: 0.034 },
    sacilma: { bel: 3.1, nisan: 0.6, hareket: 2.4, atesBuyume: 0.6, enFazla: 7.4, soguma: 6.2 },
    kovan: { boy: 0.019, cap: 0.0095, renk: 0xbf9a3a },
    namluAlev: 0.72,
    aciklama: 'Yedek tabanca. Hızlı çekilir, yakın mesafede can kurtarır.',
    ozellikler: { hasar: 0.42, atisHizi: 0.5, isabet: 0.6, geriTepme: 0.48, hareket: 0.92 },
    ses: 'tabanca'
  },

  mpt76: {
    ad: 'MPT-76',
    tamAd: 'MPT-76 · 7.62×51 MM',
    sinif: 'tufek', tur: 'atesli', yuva: 2, ikon: 'mpt76', fiyat: 3200,
    hasar: 46,
    carpanlar: { kafa: 2.4, govde: 1, kol: 0.85, bacak: 0.8 },
    atisHizi: 620, sarjor: 20, yedekSarjor: 140, enFazlaYedek: 350,
    reloadSure: { dolu: 2.25, bos: 2.9 },
    menzil: { tam: 95, dusus: 300, enAz: 0.6 },
    mermiHizi: 840,
    atisModlari: ['OTOMATIK', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 48, nisanSuresi: 0.25, nisanMesafe: 0.33,
    geriTepme: { dikey: 1.62, yatay: 0.58, toparlanma: 6.2, kick: 0.04 },
    sacilma: { bel: 3.0, nisan: 0.34, hareket: 2.4, atesBuyume: 0.46, enFazla: 6.8, soguma: 4.2 },
    kovan: { boy: 0.051, cap: 0.0118, renk: 0xc9a227 },
    namluAlev: 1.25,
    aciklama: 'Millî piyade tüfeği. 7.62 mm fişek, uzun menzilde yüksek durdurma gücü.',
    ozellikler: { hasar: 0.84, atisHizi: 0.66, isabet: 0.78, geriTepme: 0.42, hareket: 0.6 },
    ses: 'tufek'
  },

  sar109t: {
    ad: 'SAR 109T',
    tamAd: 'SAR 109T · 5.56×45 MM',
    sinif: 'karabina', tur: 'atesli', yuva: 2, ikon: 'sar109t', fiyat: 2100,
    hasar: 28,
    carpanlar: { kafa: 2.3, govde: 1, kol: 0.82, bacak: 0.76 },
    atisHizi: 860, sarjor: 30, yedekSarjor: 260, enFazlaYedek: 520,
    reloadSure: { dolu: 1.8, bos: 2.35 },
    menzil: { tam: 48, dusus: 180, enAz: 0.46 },
    mermiHizi: 790,
    atisModlari: ['OTOMATIK', 'PATLAMALI', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 56, nisanSuresi: 0.17, nisanMesafe: 0.32,
    geriTepme: { dikey: 0.92, yatay: 0.4, toparlanma: 8.4, kick: 0.022 },
    sacilma: { bel: 2.9, nisan: 0.42, hareket: 2.0, atesBuyume: 0.3, enFazla: 6.4, soguma: 5.2 },
    kovan: { boy: 0.045, cap: 0.0095, renk: 0xc9a227 },
    namluAlev: 0.95,
    aciklama: 'Kısa namlulu karabina. Yakın muharebede çevik, atış hızı yüksek.',
    ozellikler: { hasar: 0.5, atisHizi: 0.92, isabet: 0.64, geriTepme: 0.74, hareket: 0.88 },
    ses: 'tufek'
  },

  akm: {
    ad: 'AKM',
    tamAd: 'AKM · 7.62×39 MM (ELE GEÇİRİLMİŞ)',
    sinif: 'tufek', tur: 'atesli', yuva: 2, ikon: 'akm', fiyat: 1400,
    hasar: 39,
    carpanlar: { kafa: 2.2, govde: 1, kol: 0.84, bacak: 0.78 },
    atisHizi: 600, sarjor: 30, yedekSarjor: 210, enFazlaYedek: 420,
    reloadSure: { dolu: 2.4, bos: 3.0 },
    menzil: { tam: 58, dusus: 210, enAz: 0.5 },
    mermiHizi: 715,
    atisModlari: ['OTOMATIK', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 54, nisanSuresi: 0.26, nisanMesafe: 0.34,
    geriTepme: { dikey: 1.85, yatay: 0.86, toparlanma: 5.8, kick: 0.044 },
    sacilma: { bel: 3.6, nisan: 0.55, hareket: 3.0, atesBuyume: 0.58, enFazla: 8.2, soguma: 4.0 },
    kovan: { boy: 0.039, cap: 0.0113, renk: 0xb08b30 },
    namluAlev: 1.35,
    aciklama: 'Cepheden ele geçirilmiş tüfek. Sert vurur, sert teper. Ucuz ve dayanıklı.',
    ozellikler: { hasar: 0.74, atisHizi: 0.64, isabet: 0.5, geriTepme: 0.3, hareket: 0.66 },
    ses: 'tufek'
  },

  m24: {
    ad: 'M24',
    tamAd: 'M24 SWS · 7.62×51 MM',
    sinif: 'keskinNisanci', tur: 'atesli', yuva: 2, ikon: 'm24', fiyat: 4800,
    hasar: 118,
    carpanlar: { kafa: 2.6, govde: 1, kol: 0.9, bacak: 0.85 },
    atisHizi: 48, sarjor: 5, yedekSarjor: 50, enFazlaYedek: 100,
    reloadSure: { dolu: 2.9, bos: 3.5 },
    menzil: { tam: 420, dusus: 900, enAz: 0.85 },
    mermiHizi: 920,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 14, nisanSuresi: 0.4, nisanMesafe: 0.2,
    durbunEkrani: true,
    geriTepme: { dikey: 3.4, yatay: 0.7, toparlanma: 3.4, kick: 0.09 },
    sacilma: { bel: 6.5, nisan: 0.06, hareket: 6.0, atesBuyume: 2.4, enFazla: 11, soguma: 2.2 },
    kovan: { boy: 0.051, cap: 0.0118, renk: 0xc9a227 },
    namluAlev: 1.5,
    aciklama: 'Sürgülü keskin nişancı tüfeği. Tek isabetle hedefi düşürür; atış arası yavaştır.',
    ozellikler: { hasar: 1.0, atisHizi: 0.08, isabet: 1.0, geriTepme: 0.2, hareket: 0.42 },
    ses: 'nisanci'
  },

  pompali: {
    ad: 'POMPALI',
    tamAd: '12 KALİBRE POMPALI',
    sinif: 'pompali', tur: 'atesli', yuva: 2, ikon: 'pompali', fiyat: 1900,
    hasar: 20, sacmaAdet: 9, sacmaKoni: 3.4,
    carpanlar: { kafa: 1.6, govde: 1, kol: 0.9, bacak: 0.85 },
    atisHizi: 70, sarjor: 7, yedekSarjor: 70, enFazlaYedek: 150,
    reloadSure: { dolu: 2.6, bos: 3.2 },
    menzil: { tam: 12, dusus: 34, enAz: 0.12 },
    mermiHizi: 420,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 62, nisanSuresi: 0.2, nisanMesafe: 0.33,
    geriTepme: { dikey: 3.1, yatay: 0.9, toparlanma: 4.6, kick: 0.085 },
    sacilma: { bel: 7.5, nisan: 4.6, hareket: 8.5, atesBuyume: 0.5, enFazla: 12, soguma: 3.0 },
    kovan: { boy: 0.06, cap: 0.019, renk: 0xb02820 },
    namluAlev: 1.6,
    aciklama: 'Yakın mesafede saçma yağdırır. Dar alanda ve ev temizlemede öldürücü.',
    ozellikler: { hasar: 0.9, atisHizi: 0.12, isabet: 0.3, geriTepme: 0.24, hareket: 0.7 },
    ses: 'pompali'
  },

  sigara: {
    ad: 'ZARLEMENT',
    tamAd: 'ZARLEMENT · 20\'LİK PAKET',
    sinif: 'tutun', tur: 'kullanilir', yuva: 5, ikon: 'sigara', fiyat: 0,
    hasar: 0,
    atisHizi: 1, sarjor: 20, yedekSarjor: 0, enFazlaYedek: 350,
    reloadSure: { dolu: 0.9, bos: 0.9 },
    menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'],
    nisanAlabilir: false,
    hareketCarpan: 1.0,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Yirmilik paket. Sol tık basılı: içersin. Sağ tık basılı: atarsın. Fazla kaçırma.',
    ozellikler: { hasar: 0, atisHizi: 0.2, isabet: 0, geriTepme: 1, hareket: 1 },
    ses: 'yok'
  },

  bicak: {
    ad: 'BIÇAK',
    tamAd: 'KAMA BIÇAK',
    sinif: 'yakin',
    tur: 'kesici',
    yuva: 4,
    ikon: 'bicak',
    hasar: 68,
    carpanlar: { kafa: 2.6, govde: 1, kol: 0.9, bacak: 0.85 },
    atisHizi: 85,
    menzil: 2.6,
    savurmaSuresi: 0.5,
    arkadanOldur: true,
    sarjor: Infinity,
    yedekSarjor: 0,
    sarjorsuz: true,
    atisModlari: ['TEKLI'],
    nisanAlabilir: false,
    geriTepme: { dikey: 0.3, yatay: 0.5, toparlanma: 8, kick: 0.01 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Sessiz ve ölümcül. Arkadan vurulduğunda tek hamlede etkisiz bırakır.',
    ozellikler: { hasar: 0.9, atisHizi: 0.25, isabet: 1, geriTepme: 0.1, hareket: 1 },
    ses: 'bicak'
  }
};

/* ------------------------------------------------------------
   TAKVİYELER (silaha takılan eklentiler)
   ------------------------------------------------------------ */
export const TAKVIYELER = {
  durbun2x: {
    ad: '2x NİŞANGÂH', ikon: 'durbun', fiyat: 950,
    uyar: ['m416'],
    aciklama: 'Kısa menzilli büyütmeli nişangâh. Nişan alırken görüşü yakınlaştırır.',
    etki: { nisanFov: -14, nisanSuresi: 0.03, sacilmaNisan: -0.08 }
  },
  durbun4x: {
    ad: '4x DÜRBÜN', ikon: 'durbun', fiyat: 2200,
    uyar: ['m416'],
    gerekli: 'durbun2x',
    aciklama: 'Uzun menzil dürbünü. Nişan alırken ekran dürbün görüntüsüne geçer.',
    etki: { nisanFov: -30, nisanSuresi: 0.09, sacilmaNisan: -0.16, durbunEkrani: true }
  },
  susturucu: {
    ad: 'SES BASTIRICI', ikon: 'susturucu', fiyat: 1800,
    uyar: ['m416', 'glock19'],
    aciklama: 'Atış sesini ve namlu alevini azaltır; düşmanların seni fark etme mesafesini kısaltır.',
    etki: { sesCarpan: 0.45, alevCarpan: 0.3, fark: -0.45, hasar: -2 }
  },
  dikeyKabza: {
    ad: 'DİKEY KABZA', ikon: 'kabza', fiyat: 1150,
    uyar: ['m416'],
    aciklama: 'Dikey geri tepmeyi belirgin azaltır, yatayda hafif artış yapar.',
    etki: { geriTepmeDikey: -0.3, geriTepmeYatay: 0.05, sacilmaBel: -0.3 }
  },
  genisSarjor: {
    ad: 'GENİŞ ŞARJÖR', ikon: 'sarjor', fiyat: 1400,
    uyar: ['m416', 'glock19'],
    aciklama: 'Şarjör kapasitesini artırır, değiştirme süresini biraz uzatır.',
    etki: { sarjor: 0.6, reloadSure: 0.22 }
  },
  hizliReload: {
    ad: 'HIZLI ÇEKİM KOLU', ikon: 'sarjor', fiyat: 900,
    uyar: ['m416', 'glock19'],
    aciklama: 'Şarjör değiştirme süresini kısaltır.',
    etki: { reloadSure: -0.3 }
  },
  agirNamlu: {
    ad: 'AĞIR NAMLU', ikon: 'susturucu', fiyat: 1600,
    uyar: ['m416'],
    aciklama: 'Hasarı ve etkili menzili artırır; silahı ağırlaştırır.',
    etki: { hasar: 4, menzilTam: 25, nisanSuresi: 0.05, hareketCarpan: -0.05 }
  }
};

/* ------------------------------------------------------------
   MARKET SATIRLARI (silah dışı)
   ------------------------------------------------------------ */
export const ESYALAR = {
  cephane_tufek: {
    ad: 'TÜFEK CEPHANESİ', ikon: 'cephane', fiyat: 180, tur: 'sarf',
    aciklama: '90 adet 5.56 mm fişek. Tüfek yedeğine eklenir.',
    etki: { cephane: { m416: 90 } }
  },
  cephane_tabanca: {
    ad: 'TABANCA CEPHANESİ', ikon: 'cephane', fiyat: 110, tur: 'sarf',
    aciklama: '45 adet 9 mm fişek. Tabanca yedeğine eklenir.',
    etki: { cephane: { glock19: 45 } }
  },
  sigara_paket: {
    ad: 'ZARLEMENT (20\'LİK)', ikon: 'sigara', fiyat: 95, tur: 'sarf',
    aciklama: 'Bir paket Zarlement. Yirmi dal. Nöbet uzun, sen bilirsin.',
    etki: { sigara: 20 }
  },
  cephane_762: {
    ad: '7.62 MM CEPHANE', ikon: 'cephane', fiyat: 240, tur: 'sarf',
    aciklama: '80 adet 7.62 mm fişek. MPT-76, AKM ve M24 yedeğine eklenir.',
    etki: { cephane: { mpt76: 80, akm: 80, m24: 25 } }
  },
  cephane_fisek: {
    ad: '12 KALİBRE FİŞEK', ikon: 'cephane', fiyat: 190, tur: 'sarf',
    aciklama: '28 adet saçmalı fişek. Pompalı yedeğine eklenir.',
    etki: { cephane: { pompali: 28 } }
  },
  cephane_tam: {
    ad: 'TAM CEPHANE İKMALİ', ikon: 'cephane', fiyat: 420, tur: 'sarf',
    aciklama: 'Taşıdığın bütün silahların yedek mermilerini tamamlar.',
    etki: { cephaneTam: true }
  },
  saglik_paketi: {
    ad: 'SIHHİYE PAKETİ', ikon: 'saglik', fiyat: 260, tur: 'sarf',
    aciklama: 'Canını tamamen doldurur.',
    etki: { can: 999 }
  },
  zirh_hafif: {
    ad: 'HAFİF ÇELİK YELEK', ikon: 'zirh', fiyat: 700, tur: 'zirh',
    aciklama: '50 puan zırh. Hasar önce zırhtan düşer.',
    etki: { zirh: 50 }
  },
  zirh_agir: {
    ad: 'AĞIR BALİSTİK YELEK', ikon: 'zirh', fiyat: 1500, tur: 'zirh',
    aciklama: '100 puan zırh ve sırt plakası. Hareket hızını %4 düşürür.',
    etki: { zirh: 100, hareketCarpan: -0.04 }
  },
  /* HAVA DESTEĞİ artık satılmaz: cephede kendi kendine dolan bir
     bekleme süresiyle gelir, süre dolunca G ile çağrılır. */
};

/* ------------------------------------------------------------
   Takviyelerin silah istatistiklerine uygulanması
   ------------------------------------------------------------ */
export function silahiHesapla(silahAdi, takviyeler = []) {
  const temel = SILAHLAR[silahAdi];
  if (!temel) return null;
  const s = structuredClone(temel);
  s.anahtar = silahAdi;
  s.takviyeler = [...takviyeler];
  s.durbunEkrani = false;
  s.sesCarpan = 1;
  s.alevCarpan = 1;
  s.farkDegisim = 0;
  s.hareketCarpan = 1;

  for (const t of takviyeler) {
    const tk = TAKVIYELER[t];
    if (!tk) continue;
    const e = tk.etki ?? {};
    if (e.hasar) s.hasar += e.hasar;
    if (e.nisanFov) s.nisanFov = Math.max(8, (s.nisanFov ?? 55) + e.nisanFov);
    if (e.nisanSuresi) s.nisanSuresi = Math.max(0.06, (s.nisanSuresi ?? 0.2) + e.nisanSuresi);
    if (e.sacilmaNisan) s.sacilma.nisan = Math.max(0.05, s.sacilma.nisan + e.sacilmaNisan);
    if (e.sacilmaBel) s.sacilma.bel = Math.max(0.3, s.sacilma.bel + e.sacilmaBel);
    if (e.geriTepmeDikey) s.geriTepme.dikey = Math.max(0.2, s.geriTepme.dikey * (1 + e.geriTepmeDikey));
    if (e.geriTepmeYatay) s.geriTepme.yatay = s.geriTepme.yatay * (1 + e.geriTepmeYatay);
    if (e.sarjor) s.sarjor = Math.round(s.sarjor * (1 + e.sarjor));
    if (e.reloadSure && s.reloadSure) {
      s.reloadSure.dolu *= (1 + e.reloadSure);
      s.reloadSure.bos *= (1 + e.reloadSure);
    }
    if (e.menzilTam && s.menzil) s.menzil.tam += e.menzilTam;
    if (e.sesCarpan) s.sesCarpan *= e.sesCarpan;
    if (e.alevCarpan) s.alevCarpan *= e.alevCarpan;
    if (e.fark) s.farkDegisim += e.fark;
    if (e.hareketCarpan) s.hareketCarpan *= (1 + e.hareketCarpan);
    if (e.durbunEkrani) s.durbunEkrani = true;
  }
  s.atisAraligi = 60 / s.atisHizi;
  return s;
}

/** Mesafeye göre hasar düşüşü. */
export function mesafeHasari(silah, mesafe) {
  if (!silah.menzil || typeof silah.menzil === 'number') return silah.hasar;
  const { tam, dusus, enAz } = silah.menzil;
  if (mesafe <= tam) return silah.hasar;
  if (mesafe >= dusus) return silah.hasar * enAz;
  const t = (mesafe - tam) / (dusus - tam);
  return silah.hasar * (1 - t * (1 - enAz));
}

/** Vurulan bölgeye göre hasar. */
export function bolgeHasari(silah, bolge, mesafe) {
  const temel = mesafeHasari(silah, mesafe);
  const carpan = silah.carpanlar?.[bolge] ?? 1;
  return temel * carpan;
}

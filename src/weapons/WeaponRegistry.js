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
    sacilma: { bel: 1.35, nisan: 0.3, hareket: 1.16, atesBuyume: 0.17, enFazla: 3.1, soguma: 6.67 },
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
    yuva: 4,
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
    sacilma: { bel: 1.61, nisan: 0.48, hareket: 1.32, atesBuyume: 0.3, enFazla: 3.7, soguma: 8.99 },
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
    sacilma: { bel: 1.56, nisan: 0.27, hareket: 1.32, atesBuyume: 0.23, enFazla: 3.4, soguma: 6.09 },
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
    sacilma: { bel: 1.51, nisan: 0.34, hareket: 1.1, atesBuyume: 0.15, enFazla: 3.2, soguma: 7.54 },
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
    sacilma: { bel: 1.87, nisan: 0.44, hareket: 1.65, atesBuyume: 0.29, enFazla: 4.1, soguma: 5.8 },
    kovan: { boy: 0.039, cap: 0.0113, renk: 0xb08b30 },
    namluAlev: 1.35,
    aciklama: 'Cepheden ele geçirilmiş tüfek. Sert vurur, sert teper. Ucuz ve dayanıklı.',
    ozellikler: { hasar: 0.74, atisHizi: 0.64, isabet: 0.5, geriTepme: 0.3, hareket: 0.66 },
    ses: 'tufek'
  },

  /* ---- düşman cephaneliklerinden alınanlar ---- */
  vk9: {
    ad: 'VK-9',
    tamAd: 'VK-9 · 5.45×39 MM (VOLKARYA)',
    ganimet: true, sinif: 'tufek', tur: 'atesli', yuva: 2, ikon: 'aug', fiyat: 3600,
    hasar: 35,
    carpanlar: { kafa: 2.2, govde: 1, kol: 0.84, bacak: 0.78 },
    atisHizi: 720, sarjor: 30, yedekSarjor: 180, enFazlaYedek: 420,
    reloadSure: { dolu: 2.4, bos: 3.0 },
    menzil: { tam: 78, dusus: 260, enAz: 0.56 },
    mermiHizi: 900,
    atisModlari: ['OTOMATIK', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 54, nisanSuresi: 0.26, nisanMesafe: 0.34,
    geriTepme: { dikey: 1.22, yatay: 0.5, toparlanma: 6.8, kick: 0.030 },
    sacilma: { bel: 1.6, nisan: 0.24, hareket: 1.4, atesBuyume: 0.2, enFazla: 3.3, soguma: 6.4 },
    kovan: { boy: 0.039, cap: 0.0113, renk: 0xb08b30 },
    namluAlev: 1.35,
    aciklama: 'Volkarya piyadesinin ana tüfeği. Kısa, dengeli, sarsmaz; üstünde kendi dürbünü var.',
    ozellikler: { hasar: 0.66, atisHizi: 0.76, isabet: 0.74, geriTepme: 0.62, hareket: 0.78 },
    ses: 'tufek'
  },
  vks: {
    ad: 'VK-S',
    tamAd: 'VK-S · 7.62×54 MM (VOLKARYA NİŞANCISI)',
    ganimet: true, sinif: 'tufek', tur: 'atesli', yuva: 2, ikon: 'knt76', fiyat: 5200,
    hasar: 74,
    carpanlar: { kafa: 2.2, govde: 1, kol: 0.84, bacak: 0.78 },
    atisHizi: 260, sarjor: 10, yedekSarjor: 60, enFazlaYedek: 420,
    reloadSure: { dolu: 2.4, bos: 3.0 },
    menzil: { tam: 260, dusus: 640, enAz: 0.7 },
    mermiHizi: 830,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 22, nisanSuresi: 0.26, nisanMesafe: 0.24, durbunEkrani: true, buyutme: 6,
    geriTepme: { dikey: 2.5, yatay: 0.7, toparlanma: 4.6, kick: 0.062 },
    sacilma: { bel: 2.9, nisan: 0.08, hareket: 2.6, atesBuyume: 0.6, enFazla: 4.8, soguma: 4.2 },
    kovan: { boy: 0.039, cap: 0.0113, renk: 0xb08b30 },
    namluAlev: 1.35,
    aciklama: 'İskelet dipçikli yarı otomatik nişancı tüfeği. Uzakta tek atışta yıkar.',
    ozellikler: { hasar: 0.9, atisHizi: 0.3, isabet: 0.94, geriTepme: 0.34, hareket: 0.52 },
    ses: 'agir'
  },
  vk3: {
    ad: 'VK-3',
    tamAd: 'VK-3 · 9×39 MM SUSTURUCULU (VOLKARYA KOMANDOSU)',
    ganimet: true, susturuculu: true, sinif: 'hafifMakineli', tur: 'atesli', yuva: 2, ikon: 'sar109t', fiyat: 4200,
    hasar: 31,
    carpanlar: { kafa: 2.1, govde: 1, kol: 0.82, bacak: 0.76 },
    atisHizi: 760, sarjor: 30, yedekSarjor: 150, enFazlaYedek: 540,
    reloadSure: { dolu: 1.65, bos: 2.15 },
    menzil: { tam: 46, dusus: 150, enAz: 0.45 },
    mermiHizi: 310,
    atisModlari: ['OTOMATIK', 'PATLAMALI', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 58, nisanSuresi: 0.14, nisanMesafe: 0.31,
    geriTepme: { dikey: 0.62, yatay: 0.3, toparlanma: 10.5, kick: 0.016 },
    sacilma: { bel: 1.25, nisan: 0.32, hareket: 0.94, atesBuyume: 0.13, enFazla: 2.7, soguma: 8.99 },
    kovan: { boy: 0.019, cap: 0.0095, renk: 0xbf9a3a },
    namluAlev: 0.12,
    aciklama: 'Namlusu baştan susturuculu. Yerini belli etmez; siperin içinde bir öksürük kadar ses çıkarır.',
    ozellikler: { hasar: 0.4, atisHizi: 0.88, isabet: 0.72, geriTepme: 0.9, hareket: 0.95 },
    ses: 'tufek'
  },
  vk60: {
    ad: 'VK-60',
    tamAd: 'VK-60 · 7.62×54 MM TAMBURLU MAKİNELİ (VOLKARYA)',
    ganimet: true, sinif: 'makineli', tur: 'atesli', yuva: 2, ikon: 'mpt76', fiyat: 7200,
    hasar: 46,
    carpanlar: { kafa: 2.1, govde: 1, kol: 0.84, bacak: 0.8 },
    atisHizi: 600, sarjor: 100, yedekSarjor: 200, enFazlaYedek: 800,
    reloadSure: { dolu: 5.2, bos: 6.4 },
    menzil: { tam: 85, dusus: 280, enAz: 0.55 },
    mermiHizi: 900,
    atisModlari: ['OTOMATIK'],
    nisanAlabilir: true, nisanFov: 52, nisanSuresi: 0.42, nisanMesafe: 0.3,
    geriTepme: { dikey: 1.05, yatay: 0.72, toparlanma: 6.0, kick: 0.03 },
    sacilma: { bel: 2.7, nisan: 0.72, hareket: 3.08, atesBuyume: 0.11, enFazla: 3.9, soguma: 4.93 },
    kovan: { boy: 0.045, cap: 0.0095, renk: 0xc9a227 },
    namluAlev: 1.45,
    aciklama: 'Dilimli ceketi namluyu soğutur, alttaki tambur yüz fişek alır. Yürürken değil, yere yatınca iş görür.',
    ozellikler: { hasar: 0.6, atisHizi: 0.88, isabet: 0.4, geriTepme: 0.6, hareket: 0.3 },
    ses: 'tufek'
  },
  kasdrg: {
    ad: 'KS-D',
    tamAd: 'KS-D · 7.62×54 MM (KASRAQ NİŞANCISI)',
    ganimet: true, sinif: 'tufek', tur: 'atesli', yuva: 2, ikon: 'knt76', fiyat: 4600,
    hasar: 70,
    carpanlar: { kafa: 2.2, govde: 1, kol: 0.84, bacak: 0.78 },
    atisHizi: 260, sarjor: 10, yedekSarjor: 60, enFazlaYedek: 420,
    reloadSure: { dolu: 2.4, bos: 3.0 },
    menzil: { tam: 260, dusus: 640, enAz: 0.7 },
    mermiHizi: 830,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 26, nisanSuresi: 0.26, nisanMesafe: 0.24, durbunEkrani: true, buyutme: 4,
    geriTepme: { dikey: 2.5, yatay: 0.7, toparlanma: 4.6, kick: 0.062 },
    sacilma: { bel: 2.9, nisan: 0.08, hareket: 2.6, atesBuyume: 0.6, enFazla: 4.8, soguma: 4.2 },
    kovan: { boy: 0.039, cap: 0.0113, renk: 0xb08b30 },
    namluAlev: 1.35,
    aciklama: 'Ahşap iskelet dipçikli, namlusu bezle sarılı çöl nişancısı. Dört büyütür, kumda teklemez.',
    ozellikler: { hasar: 0.9, atisHizi: 0.3, isabet: 0.94, geriTepme: 0.34, hareket: 0.52 },
    ses: 'agir'
  },
  kas47: {
    ad: 'KS-47',
    tamAd: 'KS-47 · 7.62×39 MM (KASRAQ)',
    ganimet: true, sinif: 'tufek', tur: 'atesli', yuva: 2, ikon: 'akm', fiyat: 1200,
    hasar: 41,
    carpanlar: { kafa: 2.2, govde: 1, kol: 0.84, bacak: 0.78 },
    atisHizi: 580, sarjor: 30, yedekSarjor: 210, enFazlaYedek: 420,
    reloadSure: { dolu: 2.4, bos: 3.0 },
    menzil: { tam: 58, dusus: 210, enAz: 0.5 },
    mermiHizi: 715,
    atisModlari: ['OTOMATIK', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 54, nisanSuresi: 0.26, nisanMesafe: 0.34,
    geriTepme: { dikey: 2.05, yatay: 1.02, toparlanma: 5.4, kick: 0.047 },
    sacilma: { bel: 2.05, nisan: 0.52, hareket: 1.7, atesBuyume: 0.32, enFazla: 4.5, soguma: 5.4 },
    kovan: { boy: 0.039, cap: 0.0113, renk: 0xb08b30 },
    namluAlev: 1.35,
    aciklama: 'Elden ele dolaşmış, bezle sarılmış çöl tüfeği. Hiçbir kumda tutukluk yapmaz, omuzda durmaz.',
    ozellikler: { hasar: 0.74, atisHizi: 0.64, isabet: 0.5, geriTepme: 0.3, hareket: 0.66 },
    ses: 'tufek'
  },
  kasr: {
    ad: 'KS-R',
    tamAd: 'KS-R · 7.62×39 MM HAFİF MAKİNELİ (KASRAQ)',
    ganimet: true, sinif: 'tufek', tur: 'atesli', yuva: 2, ikon: 'pkm', fiyat: 3000,
    hasar: 40,
    carpanlar: { kafa: 2.2, govde: 1, kol: 0.84, bacak: 0.78 },
    atisHizi: 650, sarjor: 75, yedekSarjor: 225, enFazlaYedek: 450,
    reloadSure: { dolu: 3.2, bos: 3.9 },
    menzil: { tam: 58, dusus: 210, enAz: 0.5 },
    mermiHizi: 715,
    atisModlari: ['OTOMATIK', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 54, nisanSuresi: 0.36, nisanMesafe: 0.34,
    geriTepme: { dikey: 1.5, yatay: 0.9, toparlanma: 5.2, kick: 0.038 },
    sacilma: { bel: 2.4, nisan: 0.4, hareket: 2.3, atesBuyume: 0.16, enFazla: 4.2, soguma: 4.6 },
    kovan: { boy: 0.039, cap: 0.0113, renk: 0xb08b30 },
    namluAlev: 1.35,
    aciklama: 'Uzun namlu, çatal ayak, yetmiş beş fişek. Yere yatınca susmaz.',
    ozellikler: { hasar: 0.72, atisHizi: 0.7, isabet: 0.56, geriTepme: 0.46, hareket: 0.4 },
    ses: 'makineli'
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
    sacilma: { bel: 3.38, nisan: 0.05, hareket: 3.3, atesBuyume: 1.2, enFazla: 5.5, soguma: 3.19 },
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
    sacilma: { bel: 3.9, nisan: 3.68, hareket: 4.68, atesBuyume: 0.25, enFazla: 6.0, soguma: 4.35 },
    kovan: { boy: 0.06, cap: 0.019, renk: 0xb02820 },
    namluAlev: 1.6,
    aciklama: 'Yakın mesafede saçma yağdırır. Dar alanda ve ev temizlemede öldürücü.',
    ozellikler: { hasar: 0.9, atisHizi: 0.12, isabet: 0.3, geriTepme: 0.24, hareket: 0.7 },
    ses: 'pompali'
  },

  /* ============================================================
     YENİ SİLAHLAR
     Her biri kendi sınıfıyla farklı bir muharebe rolünü doldurur;
     takviye uyumu `sinif` üzerinden otomatik çalışır.
     ============================================================ */

  mp5: {
    ad: 'MP5A3',
    tamAd: 'MP5A3 · 9×19 MM',
    sinif: 'hafifMakineli', tur: 'atesli', yuva: 2, ikon: 'sar109t', fiyat: 1750,
    hasar: 24,
    carpanlar: { kafa: 2.1, govde: 1, kol: 0.82, bacak: 0.76 },
    atisHizi: 800, sarjor: 30, yedekSarjor: 270, enFazlaYedek: 540,
    reloadSure: { dolu: 1.65, bos: 2.15 },
    menzil: { tam: 34, dusus: 120, enAz: 0.4 },
    mermiHizi: 400,
    atisModlari: ['OTOMATIK', 'PATLAMALI', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 58, nisanSuresi: 0.14, nisanMesafe: 0.31,
    geriTepme: { dikey: 0.62, yatay: 0.3, toparlanma: 10.5, kick: 0.016 },
    sacilma: { bel: 1.25, nisan: 0.32, hareket: 0.94, atesBuyume: 0.13, enFazla: 2.7, soguma: 8.99 },
    kovan: { boy: 0.019, cap: 0.0095, renk: 0xbf9a3a },
    namluAlev: 0.7,
    aciklama: 'Hafif makineli tabanca. Dar alanda eşsiz: neredeyse geri tepmesiz, çok hızlı.',
    ozellikler: { hasar: 0.4, atisHizi: 0.88, isabet: 0.72, geriTepme: 0.9, hareket: 0.95 },
    ses: 'tufek'
  },

  vektor: {
    ad: 'VEKTÖR PDW',
    tamAd: 'VEKTÖR PDW · 4.6×30 MM',
    sinif: 'hafifMakineli', tur: 'atesli', yuva: 2, ikon: 'sar109t', fiyat: 2600,
    hasar: 21,
    carpanlar: { kafa: 2.3, govde: 1, kol: 0.84, bacak: 0.78 },
    atisHizi: 1100, sarjor: 40, yedekSarjor: 320, enFazlaYedek: 640,
    reloadSure: { dolu: 1.55, bos: 2.0 },
    menzil: { tam: 30, dusus: 110, enAz: 0.42 },
    mermiHizi: 690,
    atisModlari: ['OTOMATIK', 'PATLAMALI', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 58, nisanSuresi: 0.13, nisanMesafe: 0.3,
    geriTepme: { dikey: 0.5, yatay: 0.26, toparlanma: 12, kick: 0.013 },
    sacilma: { bel: 1.14, nisan: 0.29, hareket: 0.83, atesBuyume: 0.1, enFazla: 2.5, soguma: 10.15 },
    kovan: { boy: 0.03, cap: 0.0066, renk: 0xc9a227 },
    namluAlev: 0.6,
    aciklama: 'Zırh delici küçük kalibre, çılgın atış hızı. Yakın mesafede hiçbir şey dayanmaz.',
    ozellikler: { hasar: 0.34, atisHizi: 1.0, isabet: 0.76, geriTepme: 0.95, hareket: 0.98 },
    ses: 'tufek'
  },

  scarH: {
    ad: 'SCAR-H',
    tamAd: 'SCAR-H · 7.62×51 MM',
    sinif: 'tufek', tur: 'atesli', yuva: 2, ikon: 'mpt76', fiyat: 4100,
    hasar: 48,
    carpanlar: { kafa: 2.45, govde: 1, kol: 0.86, bacak: 0.8 },
    atisHizi: 600, sarjor: 20, yedekSarjor: 160, enFazlaYedek: 380,
    reloadSure: { dolu: 2.1, bos: 2.7 },
    menzil: { tam: 110, dusus: 330, enAz: 0.62 },
    mermiHizi: 870,
    atisModlari: ['OTOMATIK', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 46, nisanSuresi: 0.24, nisanMesafe: 0.33,
    geriTepme: { dikey: 1.5, yatay: 0.5, toparlanma: 6.8, kick: 0.038 },
    sacilma: { bel: 1.46, nisan: 0.24, hareket: 1.26, atesBuyume: 0.21, enFazla: 3.2, soguma: 6.67 },
    kovan: { boy: 0.051, cap: 0.0118, renk: 0xc9a227 },
    namluAlev: 1.2,
    aciklama: 'Muharebe tüfeği. MPT-76 kadar sert vurur ama daha kolay toparlanır.',
    ozellikler: { hasar: 0.86, atisHizi: 0.64, isabet: 0.84, geriTepme: 0.5, hareket: 0.62 },
    ses: 'tufek'
  },

  g3a7: {
    ad: 'G3A7',
    tamAd: 'G3A7 · 7.62×51 MM',
    sinif: 'tufek', tur: 'atesli', yuva: 2, ikon: 'mpt76', fiyat: 2400,
    hasar: 52,
    carpanlar: { kafa: 2.4, govde: 1, kol: 0.86, bacak: 0.8 },
    atisHizi: 550, sarjor: 20, yedekSarjor: 140, enFazlaYedek: 320,
    reloadSure: { dolu: 2.5, bos: 3.15 },
    menzil: { tam: 120, dusus: 360, enAz: 0.64 },
    mermiHizi: 800,
    atisModlari: ['OTOMATIK', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 46, nisanSuresi: 0.3, nisanMesafe: 0.34,
    geriTepme: { dikey: 2.1, yatay: 0.78, toparlanma: 5.2, kick: 0.052 },
    sacilma: { bel: 1.77, nisan: 0.29, hareket: 1.76, atesBuyume: 0.31, enFazla: 4.3, soguma: 5.22 },
    kovan: { boy: 0.051, cap: 0.0118, renk: 0xc9a227 },
    namluAlev: 1.4,
    aciklama: 'Eski ama ölümcül. Ağır tepmesine katlanabilene uzun menzilde tek atışta iş bitirir.',
    ozellikler: { hasar: 0.92, atisHizi: 0.56, isabet: 0.8, geriTepme: 0.26, hareket: 0.5 },
    ses: 'tufek'
  },

  aug: {
    ad: 'AUG A3',
    tamAd: 'AUG A3 · 5.56×45 MM (BULLPUP)',
    sinif: 'karabina', tur: 'atesli', yuva: 2, ikon: 'sar109t', fiyat: 3300,
    hasar: 31,
    carpanlar: { kafa: 2.35, govde: 1, kol: 0.82, bacak: 0.76 },
    atisHizi: 700, sarjor: 30, yedekSarjor: 240, enFazlaYedek: 480,
    reloadSure: { dolu: 1.9, bos: 2.4 },
    menzil: { tam: 78, dusus: 250, enAz: 0.54 },
    mermiHizi: 940,
    atisModlari: ['OTOMATIK', 'PATLAMALI', 'TEKLI'],
    nisanAlabilir: true, nisanFov: 44, nisanSuresi: 0.19, nisanMesafe: 0.3,
    geriTepme: { dikey: 0.82, yatay: 0.32, toparlanma: 8.8, kick: 0.024 },
    sacilma: { bel: 1.3, nisan: 0.19, hareket: 1.04, atesBuyume: 0.14, enFazla: 2.9, soguma: 7.83 },
    kovan: { boy: 0.045, cap: 0.0095, renk: 0xc9a227 },
    namluAlev: 1.0,
    aciklama: 'Bullpup yerleşim: uzun namlu, kısa silah. Dengeli, isabetli, entegre optikli.',
    ozellikler: { hasar: 0.58, atisHizi: 0.74, isabet: 0.9, geriTepme: 0.78, hareket: 0.8 },
    ses: 'tufek'
  },

  m249: {
    ad: 'M249 PARA',
    tamAd: 'M249 PARA · 5.56×45 MM (MAKİNELİ)',
    sinif: 'makineli', tur: 'atesli', yuva: 2, ikon: 'mpt76', fiyat: 5600,
    hasar: 32,
    carpanlar: { kafa: 2.1, govde: 1, kol: 0.84, bacak: 0.8 },
    atisHizi: 800, sarjor: 100, yedekSarjor: 400, enFazlaYedek: 800,
    reloadSure: { dolu: 5.2, bos: 6.4 },
    menzil: { tam: 85, dusus: 280, enAz: 0.55 },
    mermiHizi: 900,
    atisModlari: ['OTOMATIK'],
    nisanAlabilir: true, nisanFov: 52, nisanSuresi: 0.42, nisanMesafe: 0.3,
    geriTepme: { dikey: 1.05, yatay: 0.72, toparlanma: 6.0, kick: 0.03 },
    sacilma: { bel: 2.7, nisan: 0.72, hareket: 3.08, atesBuyume: 0.11, enFazla: 3.9, soguma: 4.93 },
    kovan: { boy: 0.045, cap: 0.0095, renk: 0xc9a227 },
    namluAlev: 1.45,
    aciklama: 'Hafif makineli. Yüz fişeklik kutu şarjör, bitmeyen bastırma ateşi. Yere yatınca sabitlenir.',
    ozellikler: { hasar: 0.6, atisHizi: 0.88, isabet: 0.4, geriTepme: 0.6, hareket: 0.3 },
    ses: 'tufek'
  },

  pkm: {
    ad: 'BİXİ (PKM)',
    tamAd: 'BİXİ · PKM 7.62×54R (ŞERİTLİ MAKİNELİ)',
    sinif: 'makineli', tur: 'atesli', yuva: 2, ikon: 'mpt76', fiyat: 6800,
    hasar: 47,
    carpanlar: { kafa: 2.2, govde: 1, kol: 0.88, bacak: 0.84 },
    atisHizi: 660, sarjor: 100, yedekSarjor: 400, enFazlaYedek: 800,
    reloadSure: { dolu: 5.6, bos: 6.6 },
    menzil: { tam: 120, dusus: 380, enAz: 0.62 },
    mermiHizi: 825,
    atisModlari: ['OTOMATIK'],
    nisanAlabilir: true, nisanFov: 50, nisanSuresi: 0.46, nisanMesafe: 0.3,
    geriTepme: { dikey: 1.28, yatay: 0.86, toparlanma: 5.6, kick: 0.036 },
    sacilma: { bel: 2.9, nisan: 0.62, hareket: 3.3, atesBuyume: 0.12, enFazla: 4.1, soguma: 4.8 },
    kovan: { boy: 0.054, cap: 0.0125, renk: 0xb58a2a },
    namluAlev: 1.6,
    aciklama: 'Şerit sağdan girer, boş kovan soldan çıkar. Kapağı kaldırıp yeni şeridi elle yatırırsın. Ağırdır, yere yatınca kaya gibi durur.',
    ozellikler: { hasar: 0.86, atisHizi: 0.7, isabet: 0.46, geriTepme: 0.46, hareket: 0.22 },
    ses: 'tufek'
  },

  barrett: {
    ad: 'BARRETT M82',
    tamAd: 'BARRETT M82 · 12.7×99 MM',
    sinif: 'keskinNisanci', tur: 'atesli', yuva: 2, ikon: 'm24', fiyat: 9200,
    hasar: 210,
    carpanlar: { kafa: 2.2, govde: 1, kol: 1.0, bacak: 0.95 },
    atisHizi: 55, sarjor: 10, yedekSarjor: 50, enFazlaYedek: 110,
    reloadSure: { dolu: 3.6, bos: 4.4 },
    menzil: { tam: 600, dusus: 1400, enAz: 0.9 },
    mermiHizi: 860,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 10, nisanSuresi: 0.55, nisanMesafe: 0.18,
    durbunEkrani: true,
    delici: true,
    geriTepme: { dikey: 5.2, yatay: 1.1, toparlanma: 2.6, kick: 0.14 },
    sacilma: { bel: 4.68, nisan: 0.04, hareket: 5.23, atesBuyume: 1.7, enFazla: 7.0, soguma: 2.61 },
    kovan: { boy: 0.099, cap: 0.0206, renk: 0xc9a227 },
    namluAlev: 2.1,
    aciklama: 'Ağır nişancı tüfeği. Yarı otomatik, duvar deler, isabet ettiği yerde iş bitirir. Taşıması ağır.',
    ozellikler: { hasar: 1.0, atisHizi: 0.1, isabet: 1.0, geriTepme: 0.05, hareket: 0.2 },
    ses: 'nisanci'
  },

  knt76: {
    ad: 'KNT-76',
    tamAd: 'KNT-76 · 7.62×51 MM (NİŞANCI)',
    sinif: 'nisanciTufegi', tur: 'atesli', yuva: 2, ikon: 'm24', fiyat: 5400,
    hasar: 78,
    carpanlar: { kafa: 2.55, govde: 1, kol: 0.88, bacak: 0.82 },
    atisHizi: 220, sarjor: 10, yedekSarjor: 90, enFazlaYedek: 200,
    reloadSure: { dolu: 2.3, bos: 2.95 },
    menzil: { tam: 260, dusus: 700, enAz: 0.78 },
    mermiHizi: 900,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 22, nisanSuresi: 0.32, nisanMesafe: 0.24,
    durbunEkrani: true,
    geriTepme: { dikey: 2.4, yatay: 0.52, toparlanma: 4.6, kick: 0.062 },
    sacilma: { bel: 2.6, nisan: 0.06, hareket: 2.53, atesBuyume: 0.55, enFazla: 4.75, soguma: 4.35 },
    kovan: { boy: 0.051, cap: 0.0118, renk: 0xc9a227 },
    namluAlev: 1.3,
    aciklama: 'Yarı otomatik nişancı tüfeği. M24 kadar vurmaz ama arka arkaya atar; hat tutmanın en temiz yolu.',
    ozellikler: { hasar: 0.95, atisHizi: 0.3, isabet: 0.96, geriTepme: 0.3, hareket: 0.48 },
    ses: 'nisanci'
  },

  magnum: {
    ad: 'MAGNUM .50',
    tamAd: 'ÇÖL KARTALI · .50 AE',
    sinif: 'tabanca', tur: 'atesli', yuva: 4, ikon: 'magnum', fiyat: 3100,
    hasar: 68,
    carpanlar: { kafa: 2.4, govde: 1, kol: 0.88, bacak: 0.82 },
    atisHizi: 200, sarjor: 7, yedekSarjor: 56, enFazlaYedek: 140,
    reloadSure: { dolu: 1.9, bos: 2.5 },
    menzil: { tam: 45, dusus: 140, enAz: 0.55 },
    mermiHizi: 470,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 54, nisanSuresi: 0.22, nisanMesafe: 0.3,
    geriTepme: { dikey: 3.8, yatay: 0.95, toparlanma: 5.0, kick: 0.1 },
    sacilma: { bel: 2.18, nisan: 0.4, hareket: 1.98, atesBuyume: 0.75, enFazla: 4.5, soguma: 5.8 },
    kovan: { boy: 0.033, cap: 0.0127, renk: 0xc9a227 },
    namluAlev: 1.8,
    aciklama: 'Elde taşınan top. İki el yeter, bileğin dayanırsa.',
    ozellikler: { hasar: 0.88, atisHizi: 0.24, isabet: 0.62, geriTepme: 0.12, hareket: 0.86 },
    ses: 'tabanca'
  },

  revolver: {
    ad: 'KIRAT .45',
    tamAd: 'KIRAT · .45 TOPLU TABANCA',
    sinif: 'tabanca', tur: 'atesli', yuva: 4, ikon: 'glock19', fiyat: 2600,
    hasar: 78,
    carpanlar: { kafa: 2.6, govde: 1, kol: 0.86, bacak: 0.80 },
    atisHizi: 145, sarjor: 6, yedekSarjor: 48, enFazlaYedek: 120,
    reloadSure: { dolu: 4.2, bos: 4.2 },
    menzil: { tam: 40, dusus: 150, enAz: 0.55 },
    mermiHizi: 300,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 52, nisanSuresi: 0.20, nisanMesafe: 0.30,
    geriTepme: { dikey: 4.4, yatay: 0.8, toparlanma: 5.4, kick: 0.115 },
    sacilma: { bel: 1.9, nisan: 0.22, hareket: 1.8, atesBuyume: 0.6, enFazla: 4, soguma: 6 },
    kovan: null,
    namluAlev: 1.7,
    aciklama: 'Nikel kaplı eski toplu. Altı fişek, her biri yeter. Horozunu her atışta başparmağın kurar.',
    ozellikler: { hasar: 0.92, atisHizi: 0.16, isabet: 0.78, geriTepme: 0.10, hareket: 0.90 },
    ses: 'agir'
  },

  /* ---- içecekler ----
     Sigara gibi 5. yuvada dururlar; 5'e basarak sırayla geçilir.
     Sağ tık BASILI tutunca yudumlanır. */
  cay: {
    ad: 'ÇAY', tamAd: 'ÇAY · İNCE BELLİ BARDAK', ikon: 'cay',
    sinif: 'icecek', tur: 'kullanilir', yuva: 5, fiyat: 0,
    hasar: 0, atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 6,
    reloadSure: { dolu: 0.6, bos: 0.6 },
    menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'], nisanAlabilir: false,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    ses: 'yok',
    hareketCarpan: 0.93,
    yudumSure: 1.1,          // bir yudum
    yudumSayisi: 5,          // bardak kaç yudumda biter
    yudumCan: 5,             // yudum başına can
    sakinlik: 0.22,          // el titremesi azalır
    aciklama: 'Demli, tavşan kanı. Sağ tık BASILI tut: yudumlarsın. Her yudum biraz can ve sakinlik verir, el titremesi azalır.',
    ozellikler: { hasar: 0, atisHizi: 0.2, isabet: 0, geriTepme: 1, hareket: 0.93 }
  },

  kahve: {
    ad: 'TÜRK KAHVESİ', tamAd: 'TÜRK KAHVESİ · ORTA ŞEKERLİ', ikon: 'kahve',
    sinif: 'icecek', tur: 'kullanilir', yuva: 5, fiyat: 0,
    hasar: 0, atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 6,
    reloadSure: { dolu: 0.6, bos: 0.6 },
    menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'], nisanAlabilir: false,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    ses: 'yok',
    hareketCarpan: 0.93,
    yudumSure: 1.35,
    yudumSayisi: 4,
    yudumCan: 4,
    sakinlik: 0.1,
    uyanıklık: 0.3,
    aciklama: 'Közde pişmiş, köpüklü. Yanında lokumu var. Yudumladıkça uyanık tutar; nişan toparlanması hızlanır.',
    ozellikler: { hasar: 0, atisHizi: 0.2, isabet: 0, geriTepme: 1, hareket: 0.93 }
  },

  votka: {
    ad: 'VOTKA', tamAd: 'VOTKA · KESME BARDAK', ikon: 'votka',
    sinif: 'icecek', tur: 'kullanilir', yuva: 5, fiyat: 0,
    hasar: 0, atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 6,
    reloadSure: { dolu: 0.6, bos: 0.6 },
    menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'], nisanAlabilir: false,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    ses: 'yok',
    hareketCarpan: 0.93,
    yudumSure: 0.9,
    yudumSayisi: 3,
    yudumCan: 3,
    alkol: 1,
    sakinlik: 0,
    aciklama: 'Volkarya usulü: kara ekmek, turşu, kesme bardak. İçini ısıtır, sonra dünyayı hafifçe sallar.',
    ozellikler: { hasar: 0, atisHizi: 0.2, isabet: 0, geriTepme: 1, hareket: 0.93 }
  },

  /* ---- sıhhiye paketi ----
     Sağ tık BASILI tutulunca sarılır, can yavaş yavaş gelir.
     Sigara gibi 5. yuvada durur; 5'e tekrar basınca sigarayla
     yer değiştirir. */
  sargi: {
    ad: 'SIHHİYE PAKETİ',
    tamAd: 'SIHHİYE PAKETİ · SARGI BEZİ',
    sinif: 'sihhiye', tur: 'kullanilir', yuva: 5, ikon: 'sargi', fiyat: 0,
    hasar: 0,
    atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 8,
    reloadSure: { dolu: 0.7, bos: 0.7 },
    menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'],
    nisanAlabilir: false,
    hareketCarpan: 0.96,
    sargiSure: 4.2,        // tam sarma süresi
    sargiCan: 55,          // bir paketin verdiği can
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Sağ tık BASILI tut: yarayı sararsın. Sarma bitmeden bırakırsan paket harcanmaz. Koşarken sarılmaz.',
    ozellikler: { hasar: 0, atisHizi: 0.2, isabet: 0, geriTepme: 1, hareket: 0.96 },
    ses: 'yok'
  },

  sigara: {
    ad: 'ZARLEMENT',
    tamAd: 'ZARLEMENT · 20\'LİK PAKET',
    sinif: 'tutun', tur: 'kullanilir', paket: true, yuva: 5, ikon: 'sigara', fiyat: 0,
    hasar: 0,
    atisHizi: 1, sarjor: 20, yedekSarjor: 0, enFazlaYedek: 350,
    reloadSure: { dolu: 0.9, bos: 0.9 },
    menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'],
    nisanAlabilir: false,
    hareketCarpan: 1.0,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Yirmilik paket. Sol tık basılı: içersin. Sağ tık: fiskeyle atarsın. Yirmisi bitince paket gider. Fazla kaçırma.',
    ozellikler: { hasar: 0, atisHizi: 0.2, isabet: 0, geriTepme: 1, hareket: 1 },
    ses: 'yok'
  },

  /* ---- elle atılanlar (bkz. entities/Patlayici.js) ---- */
  /* ---------- omuzdan atılan ---------- */
  rpg7: {
    ad: 'RPG-7',
    tamAd: 'RPG-7 · 85 MM ROKET',
    sinif: 'roketatar', tur: 'atesli', yuva: 2, ikon: 'm24', fiyat: 9500, ucretli: true,
    hasar: 320, carpanlar: { kafa: 1, govde: 1, kol: 1, bacak: 1 },
    atisHizi: 40, sarjor: 1, yedekSarjor: 2, enFazlaYedek: 8,
    reloadSure: { dolu: 3.9, bos: 3.9 }, menzil: { tam: 500, dusus: 900, enAz: 1 }, mermiHizi: 240,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 30, nisanSuresi: 0.42, nisanMesafe: 0.20, durbunEkrani: true, buyutme: 2.5,
    geriTepme: { dikey: 2.6, yatay: 0.9, toparlanma: 2.4, kick: 0.16 },
    sacilma: { bel: 1.6, nisan: 0.10, hareket: 2.6, atesBuyume: 0, enFazla: 4, soguma: 2 },
    namluAlev: 2.6, hareketCarpan: 0.88,
    aciklama: 'Omuzdan atılan roketatar. Aracı durdurur, duvarı indirir. Arkasından alev çıkar, arkanda kimse durmasın.',
    ozellikler: { hasar: 1, atisHizi: 0.05, isabet: 0.6, geriTepme: 0.4, hareket: 0.3 },
    ses: 'roket'
  },
  sapan: {
    ad: 'SAPAN',
    tamAd: 'SAPAN · 130 MM GÜDÜMLÜ FÜZE',
    sinif: 'roketatar', tur: 'atesli', yuva: 2, ikon: 'm24', fiyat: 26000, ucretli: true,
    hasar: 300, carpanlar: { kafa: 1, govde: 1, kol: 1, bacak: 1 },
    atisHizi: 30, sarjor: 1, yedekSarjor: 1, enFazlaYedek: 4,
    reloadSure: { dolu: 5.2, bos: 5.2 }, menzil: { tam: 700, dusus: 900, enAz: 1 }, mermiHizi: 205,
    atisModlari: ['TEKLI'],
    nisanAlabilir: true, nisanFov: 22, nisanSuresi: 0.6, nisanMesafe: 0.22, durbunEkrani: true, buyutme: 3.5,
    geriTepme: { dikey: 1.4, yatay: 0.5, toparlanma: 2.4, kick: 0.09 },
    sacilma: { bel: 1.4, nisan: 0.05, hareket: 2.2, atesBuyume: 0, enFazla: 4, soguma: 2 },
    namluAlev: 1.6, hareketCarpan: 0.82,
    aciklama: 'Güdümlü omuz füzesi. Nişan al, kutu kapanana kadar aracı ya da uçağı ortada tut, sonra bırak: füze yükselir, zırhlıya tepeden iner, uçağı kovalar.',
    ozellikler: { hasar: 1, atisHizi: 0.03, isabet: 1, geriTepme: 0.6, hareket: 0.15 },
    ses: 'roket'
  },

  molotof: {
    ad: 'MOLOTOF', tamAd: 'MOLOTOF KOKTEYLİ',
    sinif: 'patlayici', tur: 'kullanilir', yuva: 5, ikon: 'sargi', fiyat: 0,
    hasar: 55, atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 12,
    reloadSure: { dolu: 0.6, bos: 0.6 }, menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'], nisanAlabilir: false, hareketCarpan: 0.98,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Sol tıkı basılı tut, düşeceği yeri gör, bırak. Çarptığı yeri on bir saniye yakar; içinden geçen de yanar.',
    ozellikler: { hasar: 0.9, atisHizi: 0.2, isabet: 0.5, geriTepme: 1, hareket: 0.98 },
    ses: 'yok'
  },

  elbombasi: {
    ad: 'EL BOMBASI', tamAd: 'PARÇA TESİRLİ EL BOMBASI',
    sinif: 'patlayici', tur: 'kullanilir', yuva: 5, ikon: 'sargi', fiyat: 0,
    hasar: 160, atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 12,
    reloadSure: { dolu: 0.6, bos: 0.6 }, menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'], nisanAlabilir: false, hareketCarpan: 0.97,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Sol tıkı basılı tut: pim çekilir, düşeceği yer görünür. Bırakınca gider, seker, üç buçuk saniyede patlar. C ile silahını bırakmadan da atarsın.',
    ozellikler: { hasar: 0.9, atisHizi: 0.2, isabet: 0.5, geriTepme: 1, hareket: 0.97 },
    ses: 'yok'
  },

  dinamit: {
    ad: 'DİNAMİT', tamAd: 'DİNAMİT DEMETİ',
    sinif: 'patlayici', tur: 'kullanilir', yuva: 5, ikon: 'sargi', fiyat: 0,
    hasar: 300, atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 12,
    reloadSure: { dolu: 0.6, bos: 0.6 }, menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'], nisanAlabilir: false, hareketCarpan: 0.97,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Sol tıkı basınca fitil tutuşur, bırakınca atılır. Dört saniyede patlar; elinde fazla tutma.',
    ozellikler: { hasar: 0.9, atisHizi: 0.2, isabet: 0.5, geriTepme: 1, hareket: 0.97 },
    ses: 'yok'
  },

  c4: {
    ad: 'C4', tamAd: 'C4 · UZAKTAN KUMANDALI',
    sinif: 'patlayici', tur: 'kullanilir', yuva: 5, ikon: 'sargi', fiyat: 0,
    hasar: 460, atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 12,
    reloadSure: { dolu: 0.6, bos: 0.6 }, menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'], nisanAlabilir: false, hareketCarpan: 0.97,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Sol tık yakındaki duvara, araca yapıştırır, uzağa bakıyorsan atar. Sağ tık kumandaya basar, kurduklarının hepsi patlar.',
    ozellikler: { hasar: 0.9, atisHizi: 0.2, isabet: 0.5, geriTepme: 1, hareket: 0.97 },
    ses: 'yok'
  },

  mayin: {
    ad: 'TANKSAVAR', tamAd: 'TANKSAVAR MAYIN',
    sinif: 'patlayici', tur: 'kullanilir', yuva: 5, ikon: 'sargi', fiyat: 0,
    hasar: 460, atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 12,
    reloadSure: { dolu: 0.6, bos: 0.6 }, menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'], nisanAlabilir: false, hareketCarpan: 0.97,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Yere bak, sol tıkla kur. Kadranı basılı tutarak sonuna kadar çevir. Tank, tır, kamyonet geçince patlar.',
    ozellikler: { hasar: 0.9, atisHizi: 0.2, isabet: 0.5, geriTepme: 1, hareket: 0.97 },
    ses: 'yok'
  },

  mayinp: {
    ad: 'PİYADE MAYINI', tamAd: 'PİYADE MAYINI',
    sinif: 'patlayici', tur: 'kullanilir', yuva: 5, ikon: 'sargi', fiyat: 0,
    hasar: 460, atisHizi: 1, sarjor: 1, yedekSarjor: 0, enFazlaYedek: 12,
    reloadSure: { dolu: 0.6, bos: 0.6 }, menzil: { tam: 0, dusus: 0, enAz: 0 },
    atisModlari: ['TEKLİ'], nisanAlabilir: false, hareketCarpan: 0.97,
    geriTepme: { dikey: 0, yatay: 0, toparlanma: 8, kick: 0 },
    sacilma: { bel: 0, nisan: 0, hareket: 0, atesBuyume: 0, enFazla: 0, soguma: 1 },
    aciklama: 'Yere bak, sol tıkla kur. Kadranı çevir, üstünü ört. Üstüne basan herkese patlar, sana da.',
    ozellikler: { hasar: 0.9, atisHizi: 0.2, isabet: 0.5, geriTepme: 1, hareket: 0.97 },
    ses: 'yok'
  },

  bicak: {
    ad: 'BIÇAK',
    tamAd: 'KOMANDO SÜNGÜSÜ',
    sinif: 'yakin',
    tur: 'kesici',
    yuva: 3,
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
    aciklama: 'Halkalı balçaklı komando süngüsü. Sol tık savurur, sağ tık ağır saplar; arkadan tek hamlede etkisiz bırakır. F: parmakta çevir.',
    ozellikler: { hasar: 0.9, atisHizi: 0.25, isabet: 1, geriTepme: 0.1, hareket: 1 },
    ses: 'bicak'
  }
};

/* ------------------------------------------------------------
   TAKVİYELER (silaha takılan eklentiler)
   ------------------------------------------------------------ */
/* ============================================================
   TAKVİYELER — yuva tabanlı parça sistemi

   Her takviye bir YUVAYA takılır; bir yuvada aynı anda tek parça
   bulunur. Uyumluluk tek tek silah adıyla değil SINIFLA belirlenir,
   böylece yeni bir silah eklendiğinde bütün parçalar kendiliğinden
   uyumlu olur.

   etki alanları (hepsi isteğe bağlı):
     hasar, hasarCarpan            · gövde hasarı
     nisanFov, nisanSuresi         · nişan alma
     sacilmaNisan, sacilmaBel, sacilmaHareket
     geriTepmeDikey, geriTepmeYatay, toparlanma   (oransal)
     sarjor (oran), reloadSure (oran)
     menzilTam (metre), mermiHizi (oran)
     sesCarpan, alevCarpan, fark   · gizlilik
     hareketCarpan                 · koşu hızı (oransal)
     durbunEkrani, buyutme         · optik
     zirhDelme                     · zırh/siper delme
   ============================================================ */

/** Takviye yuvaları — atölyede bu sırayla listelenir. */
export const TAKVIYE_YUVALARI = [
  { anahtar: 'optik',  ad: 'OPTİK',       ikon: 'durbun' },
  { anahtar: 'namlu',  ad: 'NAMLU UCU',   ikon: 'susturucu' },
  { anahtar: 'altray', ad: 'ALT RAY',     ikon: 'kabza' },
  { anahtar: 'sarjor', ad: 'ŞARJÖR',      ikon: 'sarjor' },
  { anahtar: 'dipcik', ad: 'DİPÇİK',      ikon: 'kabza' },
  { anahtar: 'mermi',  ad: 'FİŞEK',       ikon: 'cephane' }
];

const TUFEKLER = ['tufek', 'karabina', 'hafifMakineli', 'makineli', 'nisanciTufegi', 'keskinNisanci', 'pompali'];
const UZUNLAR = ['tufek', 'karabina', 'hafifMakineli', 'makineli', 'nisanciTufegi', 'keskinNisanci'];

export const TAKVIYELER = {
  /* ---------------- OPTİK ---------------- */
  kirmiziNokta: {
    ad: 'KIRMIZI NOKTA', yuva: 'optik', ikon: 'durbun', fiyat: 850,
    uyarSinif: [...TUFEKLER, 'tabanca'],
    aciklama: 'Büyütmesiz refleks nişangâh. Hedefi hızlı bulur, görüş alanını daraltmaz.',
    etki: { nisanFov: -4, nisanSuresi: -0.015, sacilmaNisan: -0.06, buyutme: 1 }
  },
  holografik: {
    ad: 'HOLOGRAFİK NİŞANGÂH', yuva: 'optik', ikon: 'durbun', fiyat: 1450,
    uyarSinif: UZUNLAR,
    aciklama: 'Geniş pencereli holografik nişangâh. Hem hızlı hem net; iki gözle nişan alınır.',
    etki: { nisanFov: -8, nisanSuresi: -0.01, sacilmaNisan: -0.1, buyutme: 1 }
  },
  durbun2x: {
    ad: '2x NİŞANGÂH', yuva: 'optik', ikon: 'durbun', fiyat: 1100,
    uyarSinif: UZUNLAR,
    aciklama: 'Kısa menzilli büyütmeli nişangâh. Orta mesafede hedef ayırt etmeyi kolaylaştırır.',
    etki: { nisanFov: -14, nisanSuresi: 0.03, sacilmaNisan: -0.12, buyutme: 2 }
  },
  durbun4x: {
    ad: '4x DÜRBÜN', yuva: 'optik', ikon: 'durbun', fiyat: 2200,
    uyarSinif: UZUNLAR,
    aciklama: 'Uzun menzil dürbünü. Nişan alınca ekran dürbün görüntüsüne geçer.',
    etki: { nisanFov: -28, nisanSuresi: 0.09, sacilmaNisan: -0.18, durbunEkrani: true, buyutme: 4 }
  },
  durbun8x: {
    ad: '8x KESKİN NİŞANCI DÜRBÜNÜ', yuva: 'optik', ikon: 'durbun', fiyat: 3900,
    uyarSinif: ['nisanciTufegi', 'keskinNisanci', 'tufek'],
    aciklama: 'Yüksek büyütmeli dürbün. Uzaktan tek atışta iş bitirir, yakında kullanışsızdır.',
    etki: { nisanFov: -36, nisanSuresi: 0.2, sacilmaNisan: -0.22, sacilmaHareket: 1.4,
            durbunEkrani: true, buyutme: 8 }
  },

  /* ---------------- NAMLU UCU ---------------- */
  susturucu: {
    ad: 'SES BASTIRICI', yuva: 'namlu', ikon: 'susturucu', fiyat: 1800,
    uyarSinif: [...TUFEKLER, 'tabanca'],
    aciklama: 'Atış sesini ve namlu alevini azaltır; düşmanların seni fark etme mesafesini kısaltır.',
    etki: { sesCarpan: 0.45, alevCarpan: 0.25, fark: -0.45, hasarCarpan: -0.06, mermiHizi: -0.05 }
  },
  alevGizleyen: {
    ad: 'ALEV GİZLEYEN', yuva: 'namlu', ikon: 'susturucu', fiyat: 700,
    uyarSinif: UZUNLAR,
    aciklama: 'Namlu alevini kırar. Gece atışında ekranı kör etmez, geri tepmeyi hafifçe azaltır.',
    etki: { alevCarpan: 0.35, geriTepmeDikey: -0.07, fark: -0.1 }
  },
  frenNamlu: {
    ad: 'NAMLU FRENİ', yuva: 'namlu', ikon: 'susturucu', fiyat: 1250,
    uyarSinif: UZUNLAR,
    aciklama: 'Gazı yanlara yönlendirir: dikey tepme belirgin düşer, ses ve alev artar.',
    etki: { geriTepmeDikey: -0.26, toparlanma: 0.18, sesCarpan: 1.3, alevCarpan: 1.4, fark: 0.25 }
  },
  agirNamlu: {
    ad: 'AĞIR NAMLU', yuva: 'namlu', ikon: 'susturucu', fiyat: 1600,
    uyarSinif: UZUNLAR,
    aciklama: 'Uzun ve kalın namlu: hasar ve etkili menzil artar, silah ağırlaşır.',
    etki: { hasar: 5, menzilTam: 30, mermiHizi: 0.1, nisanSuresi: 0.06, hareketCarpan: -0.06 }
  },

  /* ---------------- ALT RAY ---------------- */
  dikeyKabza: {
    ad: 'DİKEY KABZA', yuva: 'altray', ikon: 'kabza', fiyat: 1150,
    uyarSinif: UZUNLAR,
    aciklama: 'Dikey geri tepmeyi belirgin azaltır, yatayda hafif artış yapar.',
    etki: { geriTepmeDikey: -0.3, geriTepmeYatay: 0.05, sacilmaBel: -0.3 }
  },
  acililKabza: {
    ad: 'AÇILI KABZA', yuva: 'altray', ikon: 'kabza', fiyat: 980,
    uyarSinif: UZUNLAR,
    aciklama: 'Silahı daha hızlı omuzlarsın; hareket hâlindeki saçılma düşer.',
    etki: { nisanSuresi: -0.04, sacilmaHareket: -0.5, geriTepmeYatay: -0.12 }
  },
  lazer: {
    ad: 'LAZER İŞARETLEYİCİ', yuva: 'altray', ikon: 'kabza', fiyat: 1300,
    uyarSinif: [...TUFEKLER, 'tabanca'],
    aciklama: 'Belden atışta isabeti belirgin artırır. Karanlıkta yerini de belli eder.',
    etki: { sacilmaBel: -0.9, fark: 0.2, lazer: true }
  },
  bipod: {
    ad: 'BİPOD', yuva: 'altray', ikon: 'kabza', fiyat: 1500,
    uyarSinif: ['makineli', 'nisanciTufegi', 'keskinNisanci', 'tufek'],
    aciklama: 'Yere yatıldığında silahı sabitler: tepme neredeyse yok olur.',
    etki: { geriTepmeDikey: -0.12, yatmaBonusu: 0.65, hareketCarpan: -0.04 }
  },
  elFeneri: {
    ad: 'SİLAH FENERİ', yuva: 'altray', ikon: 'kabza', fiyat: 600,
    uyarSinif: [...TUFEKLER, 'tabanca'],
    aciklama: 'Gece ve bina içinde önünü aydınlatır. Düşmanlar da seni görür.',
    etki: { fener: true, fark: 0.35 }
  },

  /* ---------------- ŞARJÖR ---------------- */
  genisSarjor: {
    ad: 'GENİŞ ŞARJÖR', yuva: 'sarjor', ikon: 'sarjor', fiyat: 1400,
    uyarSinif: [...TUFEKLER, 'tabanca'],
    aciklama: 'Şarjör kapasitesini artırır, değiştirmeyi biraz yavaşlatır.',
    etki: { sarjor: 0.6, reloadSure: 0.2, hareketCarpan: -0.02 }
  },
  davulSarjor: {
    ad: 'DAVUL ŞARJÖR', yuva: 'sarjor', ikon: 'sarjor', fiyat: 2600,
    uyarSinif: ['tufek', 'karabina', 'hafifMakineli', 'pompali'],
    aciklama: 'Kapasiteyi ikiye katlar. Ağırdır, değiştirmesi uzun sürer.',
    etki: { sarjor: 1.4, reloadSure: 0.55, hareketCarpan: -0.07, nisanSuresi: 0.04 }
  },
  hizliSarjor: {
    ad: 'HIZLI ÇEKİM KOLU', yuva: 'sarjor', ikon: 'sarjor', fiyat: 900,
    uyarSinif: [...TUFEKLER, 'tabanca'],
    aciklama: 'Şarjör değiştirme süresini belirgin kısaltır.',
    etki: { reloadSure: -0.32 }
  },

  /* ---------------- DİPÇİK ---------------- */
  hafifDipcik: {
    ad: 'HAFİF DİPÇİK', yuva: 'dipcik', ikon: 'kabza', fiyat: 850,
    uyarSinif: UZUNLAR,
    aciklama: 'İskelet dipçik: daha hızlı koşar, daha hızlı omuzlarsın. Tepme artar.',
    etki: { hareketCarpan: 0.08, nisanSuresi: -0.05, geriTepmeDikey: 0.14 }
  },
  agirDipcik: {
    ad: 'AĞIR DİPÇİK', yuva: 'dipcik', ikon: 'kabza', fiyat: 1050,
    uyarSinif: UZUNLAR,
    aciklama: 'Dolgulu dipçik: tepme emilir, toparlanma hızlanır. Ağırlaşırsın.',
    etki: { geriTepmeDikey: -0.22, toparlanma: 0.25, hareketCarpan: -0.07, nisanSuresi: 0.04 }
  },
  katlanirDipcik: {
    ad: 'KATLANIR DİPÇİK', yuva: 'dipcik', ikon: 'kabza', fiyat: 1200,
    uyarSinif: ['karabina', 'hafifMakineli', 'tufek'],
    aciklama: 'Dar alanda çevik: hareket ve nişan hızı artar, uzun menzilde dağılırsın.',
    etki: { hareketCarpan: 0.12, nisanSuresi: -0.07, sacilmaBel: 0.4, geriTepmeYatay: 0.1 }
  },

  /* ---------------- FİŞEK ---------------- */
  zirhDelici: {
    ad: 'ZIRH DELİCİ FİŞEK', yuva: 'mermi', ikon: 'cephane', fiyat: 2000,
    uyarSinif: TUFEKLER,
    aciklama: 'Çelik çekirdekli fişek. Yelekli düşmanlara ve ince siperlere işler.',
    etki: { zirhDelme: 0.55, mermiHizi: 0.12, hasarCarpan: -0.04 }
  },
  agirMermi: {
    ad: 'AĞIR FİŞEK', yuva: 'mermi', ikon: 'cephane', fiyat: 1700,
    uyarSinif: [...TUFEKLER, 'tabanca'],
    aciklama: 'Ağır çekirdek: hasar ve menzil artar, tepme de artar.',
    etki: { hasarCarpan: 0.14, menzilTam: 20, geriTepmeDikey: 0.16, mermiHizi: -0.06 }
  },
  sessizMermi: {
    ad: 'SES ALTI FİŞEK', yuva: 'mermi', ikon: 'cephane', fiyat: 1500,
    uyarSinif: [...TUFEKLER, 'tabanca'],
    aciklama: 'Ses altı hızda fişek. Susturucuyla birlikte neredeyse duyulmazsın; hasar düşer.',
    etki: { hasarCarpan: -0.18, sesCarpan: 0.55, fark: -0.3, mermiHizi: -0.3, menzilTam: -15 }
  }
};

/** Bir silaha hangi takviyelerin takılabileceğini verir. */
export function uyumluTakviyeler(silahAnahtari) {
  const s = SILAHLAR[silahAnahtari];
  if (!s || s.sarjorsuz || s.tur !== 'atesli') return [];
  return Object.entries(TAKVIYELER)
    .filter(([, t]) => (t.uyarSinif ?? []).includes(s.sinif))
    .map(([anahtar, t]) => ({ anahtar, ...t }));
}

/** Takviye listesini yuvalara dağıtır (yuva başına tek parça). */
export function yuvalaraDagit(takviyeler = []) {
  const yuvalar = {};
  for (const a of takviyeler) {
    const t = TAKVIYELER[a];
    if (!t) continue;
    yuvalar[t.yuva ?? 'diger'] = a;
  }
  return yuvalar;
}

/* ------------------------------------------------------------
   MARKET SATIRLARI (silah dışı)
   ------------------------------------------------------------ */
export const ESYALAR = {
  cephane_tufek: {
    ad: 'TÜFEK CEPHANESİ', ikon: 'cephane', fiyat: 180, tur: 'sarf',
    aciklama: '90 adet 5.56 mm fişek. Tüfek yedeğine eklenir.',
    etki: { cephane: { m416: 90, sar109t: 90, aug: 90, vk9: 90, m249: 120 } }
  },
  cephane_tabanca: {
    ad: 'TABANCA CEPHANESİ', ikon: 'cephane', fiyat: 110, tur: 'sarf',
    aciklama: '45 adet 9 mm fişek. Tabanca yedeğine eklenir.',
    etki: { cephane: { revolver: 24, glock19: 45, mp5: 90, magnum: 28 } }
  },
  cay_bardagi: {
    ad: 'ÇAY (3 BARDAK)', ikon: 'cay', fiyat: 60, tur: 'sarf',
    aciklama: 'Termosta demli çay. Elinin altına ya da çantana girer; sağ tık basılı tutarak yudumlarsın. Her yudum can ve sakinlik verir, el titremesi azalır.',
    etki: { icecek: { tur: 'cay', adet: 3 } }
  },

  kahve_fincani: {
    ad: 'TÜRK KAHVESİ (2 FİNCAN)', ikon: 'kahve', fiyat: 95, tur: 'sarf',
    aciklama: 'Közde pişmiş, orta şekerli. Yudumladıkça uyanık tutar.',
    etki: { icecek: { tur: 'kahve', adet: 2 } }
  },

  sihhiye_paketi: {
    ad: 'SIHHİYE PAKETİ (TAŞINIR)', ikon: 'sargi', fiyat: 320, tur: 'sarf',
    aciklama: 'Sargı bezi, turnike ve antiseptik. Yanında taşırsın; sağ tık BASILI tutarak yarayı sararsın. Erzak tuşuna yeniden basmak çantandaki sıradaki erzağı getirir.',
    etki: { sargi: 2 }
  },

  sigara_paket: {
    ad: 'ZARLEMENT (20\'LİK)', ikon: 'sigara', fiyat: 95, tur: 'sarf',
    aciklama: 'Bir paket Zarlement. Yirmi dal. Nöbet uzun, sen bilirsin.',
    etki: { sigara: 20 }
  },
  cephane_762: {
    ad: '7.62 MM CEPHANE', ikon: 'cephane', fiyat: 240, tur: 'sarf',
    aciklama: '80 adet 7.62 mm fişek. MPT-76, AKM, M24 ve Bixi yedeğine eklenir.',
    etki: { cephane: { mpt76: 80, akm: 80, kas47: 80, kasr: 100, vks: 30, m24: 25, pkm: 100, scarH: 80, g3a7: 80, knt76: 50 } }
  },
  cephane_pdw: {
    ad: '4.6 MM PDW CEPHANESİ', ikon: 'cephane', fiyat: 210, tur: 'sarf',
    aciklama: '120 adet 4.6×30 mm fişek. Vektör PDW yedeğine eklenir.',
    etki: { cephane: { vektor: 120 } }
  },
  cephane_50: {
    ad: '.50 KALİBRE CEPHANE', ikon: 'cephane', fiyat: 520, tur: 'sarf',
    aciklama: '20 adet 12.7×99 mm fişek. Barrett yedeğine eklenir.',
    etki: { cephane: { barrett: 20 } }
  },
  cephane_fisek: {
    ad: '12 KALİBRE FİŞEK', ikon: 'cephane', fiyat: 190, tur: 'sarf',
    aciklama: '28 adet saçmalı fişek. Pompalı yedeğine eklenir.',
    etki: { cephane: { pompali: 28 } }
  },
  roket_rpg7: {
    ad: 'RPG ROKETİ (2 ADET)', ikon: 'cephane', fiyat: 1400, tur: 'sarf', ucretli: true, silah: 'rpg7',
    aciklama: 'İki roket. RPG-7 yanındaysa yedeğine eklenir.',
    etki: { cephane: { rpg7: 2 } }
  },
  roket_sapan: {
    ad: 'SAPAN FÜZESİ (1 ADET)', ikon: 'cephane', fiyat: 3200, tur: 'sarf', ucretli: true, silah: 'sapan',
    aciklama: 'Kovanında bir güdümlü füze. Sapan yanındaysa yedeğine eklenir.',
    etki: { cephane: { sapan: 1 } }
  },
  cephane_tam: {
    ad: 'TAM CEPHANE İKMALİ', ikon: 'cephane', fiyat: 420, tur: 'sarf',
    aciklama: 'Taşıdığın bütün silahların yedek mermilerini tamamlar. Roketler ayrı satılır.',
    etki: { cephaneTam: true }
  },
  saglik_paketi: {
    ad: 'REVİR BAKIMI', ikon: 'saglik', fiyat: 260, tur: 'sarf',
    aciklama: 'Markette yerinde müdahale: canını anında tamamen doldurur. Yanında taşıyamazsın.',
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
  rad_giysi: {
    ad: 'RADYASYON GİYSİSİ', ikon: 'zirh', fiyat: 1200, tur: 'koruyucu',
    aciklama: 'Kauçuk kaplı sarı tulum, lastik eldiven ve çizme. Serpintiyi tenden uzak tutar. Tam koruma için gaz maskesiyle birlikte giyilir.',
    etki: { koruyucu: 'giysi' }
  },
  rad_maske: {
    ad: 'GAZ MASKESİ', ikon: 'zirh', fiyat: 650, tur: 'koruyucu',
    aciklama: 'Geniş vizörlü tam yüz maskesi. Zehirli havayı süzer, görüşünü biraz daraltır. M ile takar, M ile çıkarırsın.',
    etki: { koruyucu: 'maske' }
  },
  rad_filtre: {
    ad: 'MASKE FİLTRESİ (2 ADET)', ikon: 'zirh', fiyat: 220, tur: 'koruyucu',
    aciklama: 'Yedek filtre. Takılı olan dolunca kendiliğinden değişir. Biri serpintide yaklaşık on beş, ağırında dokuz dakika dayanır.',
    etki: { koruyucu: 'filtre' }
  }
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
  /* Yuva başına tek parça: aynı yuvadan iki takviye verilirse
     sonuncusu geçerli olur. */
  const yuvalar = yuvalaraDagit(takviyeler);
  s.takviyeYuvalari = yuvalar;
  s.takviyeler = Object.values(yuvalar);

  s.durbunEkrani = temel.durbunEkrani ?? false;
  s.buyutme = temel.buyutme ?? (temel.durbunEkrani ? 6 : 1);
  s.sesCarpan = temel.susturuculu ? 0.35 : 1;
  s.alevCarpan = 1;
  s.farkDegisim = 0;
  s.hareketCarpan = temel.hareketCarpan ?? 1;
  s.zirhDelme = temel.zirhDelme ?? 0;
  s.yatmaBonusu = 0;
  s.lazer = false;
  s.fener = false;

  let hasarCarpan = 1;

  for (const t of s.takviyeler) {
    const tk = TAKVIYELER[t];
    if (!tk) continue;
    const e = tk.etki ?? {};
    if (e.hasar) s.hasar += e.hasar;
    if (e.hasarCarpan) hasarCarpan *= (1 + e.hasarCarpan);
    if (e.nisanFov) s.nisanFov = Math.max(6, (s.nisanFov ?? 55) + e.nisanFov);
    if (e.nisanSuresi) s.nisanSuresi = Math.max(0.05, (s.nisanSuresi ?? 0.2) + e.nisanSuresi);
    if (e.sacilmaNisan) s.sacilma.nisan = Math.max(0.03, s.sacilma.nisan + e.sacilmaNisan);
    if (e.sacilmaBel) s.sacilma.bel = Math.max(0.25, s.sacilma.bel + e.sacilmaBel);
    if (e.sacilmaHareket) s.sacilma.hareket = Math.max(0.2, s.sacilma.hareket + e.sacilmaHareket);
    if (e.geriTepmeDikey) s.geriTepme.dikey = Math.max(0.15, s.geriTepme.dikey * (1 + e.geriTepmeDikey));
    if (e.geriTepmeYatay) s.geriTepme.yatay = Math.max(0.05, s.geriTepme.yatay * (1 + e.geriTepmeYatay));
    if (e.toparlanma) s.geriTepme.toparlanma *= (1 + e.toparlanma);
    if (e.sarjor) s.sarjor = Math.max(1, Math.round(s.sarjor * (1 + e.sarjor)));
    if (e.reloadSure && s.reloadSure) {
      s.reloadSure.dolu *= (1 + e.reloadSure);
      s.reloadSure.bos *= (1 + e.reloadSure);
    }
    if (e.menzilTam && s.menzil && typeof s.menzil === 'object') {
      s.menzil.tam = Math.max(5, s.menzil.tam + e.menzilTam);
    }
    if (e.mermiHizi) s.mermiHizi = Math.round((s.mermiHizi ?? 800) * (1 + e.mermiHizi));
    if (e.sesCarpan) s.sesCarpan *= e.sesCarpan;
    if (e.alevCarpan) s.alevCarpan *= e.alevCarpan;
    if (e.fark) s.farkDegisim += e.fark;
    if (e.hareketCarpan) s.hareketCarpan *= (1 + e.hareketCarpan);
    if (e.durbunEkrani) s.durbunEkrani = true;
    if (e.buyutme) s.buyutme = Math.max(s.buyutme, e.buyutme);
    if (e.zirhDelme) s.zirhDelme = Math.max(s.zirhDelme, e.zirhDelme);
    if (e.yatmaBonusu) s.yatmaBonusu = Math.max(s.yatmaBonusu, e.yatmaBonusu);
    if (e.lazer) s.lazer = true;
    if (e.fener) s.fener = true;
  }

  s.hasar = Math.max(1, s.hasar * hasarCarpan);
  s.atisAraligi = 60 / s.atisHizi;

  /* Dürbünle tekerlek büyütmesi için alt/üst sınır. */
  s.nisanFovEnAz = Math.max(5, (s.nisanFov ?? 55) / Math.max(1, s.buyutme * 0.55));
  s.nisanFovEnCok = Math.min(70, s.nisanFov ?? 55);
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

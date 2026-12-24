/* ============================================================
   BORGENEKON — HİKÂYE MODU
   Harekât günlüğü: bölümler sırayla açılır. Her bölüm bir
   brifing sineması ve hedefi olan bir harekâttan oluşur.
   Bu yapı sonraki bölümler ve çok oyunculu mod için
   genişletilebilir biçimde kurulmuştur.
   ============================================================ */

import { ses } from '../core/Audio.js';
import { oyun, DURUM } from '../core/GameState.js';
import { Senaryo, senaryoyuDenetle } from './Senaryo.js';

/* Bölümler Senaryo.js'in yürüttüğü adım listeleridir; konumlar
   [x, z] olarak dünya koordinatıdır (sınır z = 0, köy z > 0). */
export const BOLUMLER = [
  {
    anahtar: 'b1',
    ad: 'BÖLÜM 1 — İLK NÖBET',
    aciklama: 'Sınır hattına ilk intikal. Üç dalga boyunca hattı tut.',
    hedef: { dalga: 3 },
    gerekli: null,
    sonraki: 'b2',
    zorluk: 1,
    sonuc: 'İlk nöbetin bitti. Hat tutuldu.',
    yer: 'SINIR HATTI · İLERİ KARAKOL — 06:12',
    brifing: [
      ['KOMUTAN', 'Kapıyı ört, içerisi zor ısınıyor. Adın bende yazılı, yüzün değildi. Şimdi ikisi de tamam.'],
      ['KOMUTAN', 'Bu ilk nöbetin. İlk nöbette herkes iki şeyi merak eder: "Korkacak mıyım" ve "Anlaşılacak mı". Evet. İkisine de evet.'],
      ['KOMUTAN', 'Arkamızdaki köyde yirmi üç hane var. Önümüzde duvar, duvarın önünde sis. Sisin içinde de gece boyunca bir şeyler kıpırdadı.'],
      ['KOMUTAN', 'Üç dalga bekliyorum. Birincisi seni ölçer, ikincisi yanıltır, üçüncüsü niyetlidir. Üçüncüden sonra hâlâ ayaktaysan nöbet biter.']
    ],
    cevaplar: [
      { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' },
      { metin: 'Üç dalga ne kadar sürer?', deger: 'sure' },
      { metin: 'Benden önceki nöbetçiye ne oldu?', deger: 'once' },
      { metin: 'İlk nöbetinizi hatırlıyor musunuz?', deger: 'ilk' }
    ],
    cevapKarsiligi: {
      sure: [['KOMUTAN', 'Beş dakika da sürer, yirmi de. Saatine bakma, dalganın sonuna bak: ses birden kesilir, sonra kuşlar başlar.'], ['KOMUTAN', 'Kuşları duyunca şarjörünü doldur. O aranın adı ikmaldir, dinlenme değil.']],
      once: [['KOMUTAN', 'Terhis oldu. Neden herkes kötüsünü düşünür? Fırın açmış, geçen hafta bir koli kurabiye yolladı. Çoğu kırık geldi, hepsini yedik.']],
      ilk: [['KOMUTAN', 'Bir çalıya üç el ateş ettim. Sabah çalıdan özür diledim.'], ['KOMUTAN', 'Gülme. Yani gül. Gülen adamın eli gevşer, tetik ağır el istemez.']]
    },
    kapanis: ['KOMUTAN', 'Telsizin sesini kısma. İşaretleri takip et, gerisini kulağına ben söylerim. Hadi.'],
    adimlar: [
      { tip: 'zaman', saat: 6.2, hava: 'acik' },
      { tip: 'konus', metin: 'Ses veriyorum: bir, iki. Alıyorsan yürü. Ana geçidin gerisinde kum torbaları var, senden önce oturan çukurunu bırakmış.', ardindan: true },
      { tip: 'git', nokta: [8, 14], yaricap: 6, baslik: 'ANA GEÇİT MEVZİSİNE GEÇ', isaret: 'MEVZİ' },
      { tip: 'konus', metin: 'Yerin iyi. Torbanın arkasında kal, nefesini ver, yarısında tut, sonra bas. Şimdi... geliyorlar.' },
      { tip: 'saldiri', baslik: 'BİRİNCİ DALGAYI PÜSKÜRT', ust: 'BİRİNCİ DALGA', sonSoz: 'İkinci kol yolda olabilir',
        gruplar: [{ tur: 'sizici', adet: 5, ara: 2.6 }] },
      { tip: 'konus', metin: 'Elin titriyor mu? Titresin, isabetin titremedi. Şarjörlerini doldur; doğudaki gediğe kayıyorlar.' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'git', nokta: [52, 13], yaricap: 7, baslik: 'DOĞU GEDİĞİNE KAY', isaret: 'DOĞU GEDİĞİ' },
      { tip: 'saldiri', baslik: 'DOĞU GEDİĞİNİ KAPAT', ust: 'İKİNCİ DALGA', sonSoz: 'Doğu gediği temiz',
        gruplar: [{ tur: 'sizici', adet: 5, x: 58, ara: 2.2 }, { tur: 'kesif', adet: 2, x: 58, t: 7 }] },
      { tip: 'konus', metin: 'Dur, dur... Fazla kolay oldu bu. İkisi de yoklamaydı, asıl grup ana geçitten yükleniyor. Geri dön, koş!', ardindan: true },
      { tip: 'ikmal', kontrol: true },
      { tip: 'git', nokta: [8, 14], yaricap: 9, baslik: 'ANA GEÇİDE DÖN', isaret: 'ANA GEÇİT' },
      { tip: 'savun', nokta: [6, 15], yaricap: 26, sure: 60, baslik: 'GEÇİDİ TUT', sonSoz: 'Geçit bizde',
        gruplar: [
          { tur: 'sizici', adet: 6, x: 0, ara: 4 },
          { tur: 'kesif', adet: 4, t: 14, ara: 5 },
          { tur: 'agirSilah', adet: 1, x: 0, t: 32 }
        ] },
      { tip: 'konus', metin: 'Dinle. Duydun mu? Kuşlar başladı. İlk nöbetin bitti asker; kurabiyenin sağlam kalanını sana ayırdım.' }
    ]
  },
  {
    anahtar: 'b2',
    ad: 'BÖLÜM 2 — MESKÛN MAHAL',
    aciklama: 'Gece hattı delen bir grup köye yerleşti. İki askerle ev ev temizle, meydanı tut.',
    hedef: null,
    gerekli: 'b1',
    sonraki: 'b3',
    zorluk: 3,
    sonuc: 'Köy temizlendi, halk evine dönüyor.',
    yer: 'KÖY · BATI MAHALLESİ — 05:40',
    brifing: [
      ['KOMUTAN', 'Otur demeyeceğim, vakit yok. Gece batı gediğinden bir grup sızmış. Köpekler havlamış, kimse kalkmamış.'],
      ['KOMUTAN', 'Şimdi evlerdeler. Halkı arka yoldan çıkardık; terliğiyle gelen var, tenceresiyle gelen var. Bir ocak hâlâ yanıyor içeride.'],
      ['KOMUTAN', 'Yani girdiğin her odada birinin yarım kalmış sabahı olacak. Kapıyı kırmadan aç, köşeyi görmeden dönme.'],
      ['KOMUTAN', 'Yanına iki asker veriyorum. Batıdan gir, karakola kadar ev ev temizle. Sonra meydanı tut, çünkü onları almaya gelecekler.']
    ],
    cevaplar: [
      { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' },
      { metin: 'Bizi bekliyorlar mı?', deger: 'pusu' },
      { metin: 'Yanımdaki askerler kim?', deger: 'tim' },
      { metin: 'İçeride kalan olabilir mi?', deger: 'sivil' }
    ],
    cevapKarsiligi: {
      pusu: [['KOMUTAN', 'Hayır. Rahatlar; biri çay demlemiş, bacadan gördük. Seni görene ya da duyana kadar öyle kalırlar.'], ['KOMUTAN', 'Çömel, arkalarından dolan. Ses bastırıcın varsa bugün onun günü.']],
      tim: [['KOMUTAN', 'Biri bu köyde doğdu. Söylemedi, sicilinden gördüm. Kendi evinin önünden geçerken yavaşlarsa bir şey deme, omzuna dokun yeter.']],
      sivil: [['KOMUTAN', 'Saydık, eksik yok. Bir de kedi varmış, sarı. Çocuk ağladı onun için.'], ['KOMUTAN', 'Görev emrine yazamam ama... görürsen kapıyı açık bırak.']]
    },
    adimlar: [
      { tip: 'zaman', saat: 5.9, hava: 'parcali' },
      { tip: 'tim', adet: 2 },
      { tip: 'konus', metin: 'Tim arkanda, adımını sana uyduruyor. Yavaş yürürsen yavaş yürürler. Köyün batı girişinde toplanın.', ardindan: true },
      { tip: 'git', nokta: [-62, 62], yaricap: 6, baslik: 'BATI GİRİŞİNE ULAŞ', isaret: 'TOPLANMA' },
      { tip: 'konus', metin: 'İlk evlerin arasında geziyorlar, biri ıslık çalıyor. Islık durursa sen de dur.' },
      { tip: 'temizle', kontrol: true, baslik: 'BATI EVLERİNİ TEMİZLE', ipucu: 'Çömelirsen geç fark edilirsin', gorus: 28,
        gruplar: [
          { tur: 'sizici', adet: 2, yer: [-60, 44], yay: 4 },
          { tur: 'sizici', adet: 2, yer: [-37, 45], yay: 4 },
          { tur: 'kesif', adet: 1, yer: [-54, 30], yay: 3 }
        ] },
      { tip: 'konus', metin: 'Batı temiz. Ocağı da söndürmüşsünüz, sağ olun. Kalanlar karakolun çevresinde, içlerinde ağır silahçı var.', ardindan: true },
      { tip: 'ikmal', kontrol: true },
      { tip: 'git', nokta: [-6, 34], yaricap: 7, baslik: 'KARAKOLA YAKLAŞ', isaret: 'KÖY MEYDANI' },
      { tip: 'temizle', baslik: 'KARAKOL ÇEVRESİNİ TEMİZLE', gorus: 30,
        gruplar: [
          { tur: 'agirSilah', adet: 1, yer: [16, 24], yay: 3 },
          { tur: 'sizici', adet: 3, yer: [30, 34], yay: 5 },
          { tur: 'kesif', adet: 2, yer: [4, 45], yay: 4 }
        ] },
      { tip: 'konus', metin: 'Beklediğim oldu, arkadaşlarını almaya geliyorlar! Karakolun önünü tut. Bu köye bugün ikinci kez girilmeyecek.' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'savun', nokta: [6, 22], yaricap: 28, sure: 75, baslik: 'KARAKOLU SAVUN', sonSoz: 'Köy yeniden bizde',
        gruplar: [
          { tur: 'sizici', adet: 7, x: 0, ara: 4 },
          { tur: 'kesif', adet: 5, x: -58, t: 12, ara: 5 },
          { tur: 'agirSilah', adet: 2, x: 0, t: 26, ara: 12 },
          { tur: 'bombaci', adet: 1, t: 48 }
        ] },
      { tip: 'konus', metin: 'Köy bizde. Arka yola haber saldım; terliklerle dönüyorlar. Bir çocuk "kapım açık mı" diye soruyor.' }
    ]
  },
  {
    anahtar: 'b3',
    ad: 'BÖLÜM 3 — GECE BASKINI',
    aciklama: 'Zifiri karanlıkta sınırın öte yanına geç, keşif kollarını sustur, dönüşte hattı tut.',
    hedef: null,
    gerekli: 'b2',
    sonraki: 'b4',
    zorluk: 5,
    sonuc: 'Gece bitti, hat yerinde duruyor.',
    yer: 'BATI GEDİĞİ — 23:10',
    brifing: [
      ['KOMUTAN', 'Lambayı söndür. Gözün şimdiden alışsın; bu gece ay yok, karşı taraf da takvime bakmasını biliyor.'],
      ['KOMUTAN', 'Sınırın hemen ötesinde, yıkıntılarda iki keşif kolu var. Ellerinde fener değil ip var: arkadan gelen yüz kişi o ipi tutarak yürüyecek.'],
      ['KOMUTAN', 'İpi keseceksin. Sessizce. Yol gösterenleri kalmayan baskın, karanlıkta birbirine çarpan insanlardır, o kadar.'],
      ['KOMUTAN', 'Sonra koşarak dönecek ve hattı tutacaksın. Çünkü körlemesine de olsa gelecekler.']
    ],
    cevaplar: [
      { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' },
      { metin: 'Fark edilirsem?', deger: 'fark' },
      { metin: 'Karanlıkta yolumu nasıl bulacağım?', deger: 'yol' },
      { metin: 'Neden ben komutanım?', deger: 'neden' }
    ],
    cevapKarsiligi: {
      fark: [['KOMUTAN', 'O zaman çabuk ol. Karanlıkta gözleri kısa, seni ancak yakından seçerler. Ama tek bir silah sesi bütün vadiyi uyandırır.'], ['KOMUTAN', 'Uyanan vadi geri uyumaz.']],
      yol: [['KOMUTAN', 'Rüzgârı sol yanağında tut. Gidiş budur. Dönüşte sağ yanağına geçsin. Pusula bozulur, yanak bozulmaz.']],
      neden: [['KOMUTAN', 'Köyde bir kapıyı açık bırakmışsın. Raporda yoktu, sabah sarı bir kedi anlattı.'], ['KOMUTAN', 'Gürültü yapmadan doğru şeyi yapan adam lazım bu gece. O yüzden sen.']]
    },
    adimlar: [
      { tip: 'zaman', saat: 23.2, hava: 'parcali' },
      { tip: 'konus', metin: 'Batı gediğine in. Fener yok, konuşma yok. Ben de susuyorum artık, ihtiyaç olursa iki kere tıkla.', ardindan: true },
      { tip: 'git', nokta: [-58, 8], yaricap: 6, baslik: 'BATI GEDİĞİNE SOKUL', isaret: 'BATI GEDİĞİ' },
      { tip: 'konus', metin: '(Fısıltıyla) Birinci kol yıkıntının önünde. Eğil. Bıçak menziline kadar girebilirsin.' },
      { tip: 'temizle', kontrol: true, baslik: 'BİRİNCİ KEŞİF KOLU', ipucu: 'Bıçak ve ses bastırıcı duyulmaz', gorus: 30,
        gruplar: [{ tur: 'kesif', adet: 3, yer: [-54, -26], yay: 5 }] },
      { tip: 'temizle', kontrol: true, baslik: 'İKİNCİ KEŞİF KOLU', ipucu: 'Bıçak ve ses bastırıcı duyulmaz', gorus: 30,
        gruplar: [
          { tur: 'kesif', adet: 3, yer: [-24, -38], yay: 5 },
          { tur: 'keskinNisanci', adet: 1, yer: [-8, -32], yay: 3 }
        ] },
      { tip: 'konus', metin: 'İp koptu. Telsizlerinde herkes birbirine "neredesin" diyor. Şimdi körlemesine gelecekler; hatta dön, ana geçidi kapat!', ardindan: true },
      { tip: 'git', nokta: [6, 14], yaricap: 8, baslik: 'HATTA DÖN', isaret: 'ANA GEÇİT' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'savun', nokta: [6, 16], yaricap: 28, sure: 90, baslik: 'GECEYİ TUT', sonSoz: 'Birinci hücum kırıldı',
        gruplar: [
          { tur: 'sizici', adet: 9, x: 0, ara: 4 },
          { tur: 'kesif', adet: 6, t: 10, ara: 7 },
          { tur: 'agirSilah', adet: 3, x: 0, t: 24, ara: 14 },
          { tur: 'bombaci', adet: 2, x: 0, t: 45, ara: 16 }
        ] },
      { tip: 'zaman', saat: 4.6, hava: 'yagmur' },
      { tip: 'konus', metin: 'Yağmur bastırdı. Ayak sesini yağmura gömüyorlar, eski numara. Doğu gediğinden son bir kol yaklaşıyor.' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'git', nokta: [50, 13], yaricap: 8, baslik: 'DOĞU GEDİĞİNE KOŞ', isaret: 'DOĞU GEDİĞİ' },
      { tip: 'saldiri', baslik: 'SON KOLU DURDUR', ust: 'SAĞANAK ALTINDA', sonSoz: 'Gün ağarıyor',
        gruplar: [
          { tur: 'sizici', adet: 6, x: 58, ara: 2 },
          { tur: 'agirSilah', adet: 2, x: 58, t: 6, ara: 6 },
          { tur: 'bombaci', adet: 2, x: 58, t: 14, ara: 5 },
          { tur: 'keskinNisanci', adet: 1, x: 58, t: 9 }
        ] },
      { tip: 'zaman', saat: 6.1, hava: 'parcali' },
      { tip: 'konus', metin: 'Arkana dön, doğuya bak. ...Gördün mü? Biz buna mesai bitimi diyoruz. Kahvaltı benden.' }
    ]
  },
  {
    anahtar: 'b4',
    ad: 'BÖLÜM 4 — HÜCRE SORUMLUSU',
    aciklama: 'Bütün baskınları yöneten isim bu akşam sınırda. Geçmesine izin verme.',
    hedef: null,
    gerekli: 'b3',
    sonraki: null,
    zorluk: 7,
    sonuc: 'Hücre dağıldı. Bu hudut bir süre rahat uyuyacak.',
    yer: 'İLERİ KARAKOL — 17:20',
    brifing: [
      ['KOMUTAN', '* Masanın üstünde üç harita var. Üçünde de aynı el yazısı, aynı kırmızı ok.'],
      ['KOMUTAN', 'Üç baskını da aynı adam çizmiş. Okun ucunu hep sağa kıvırıyor, solak. Altı aydır yüzünü değil, elini tanıyorum.'],
      ['KOMUTAN', 'Bu akşam karşıdaki yıkıntılarda adamlarıyla buluşuyor. Yarın yeri değişecek, sonra adı da değişir. Yani ya bugün ya hiç.'],
      ['KOMUTAN', 'Üç asker seninle geliyor. Onu indirince iş bitmez; başsız kalan kovan sokmaya devam eder. Hepsi birden köye yürüyecek.'],
      ['KOMUTAN', 'Dönüş yolunu şimdiden ezberle. Zafer sarhoşluğuyla yolunu şaşıran çok adam gördüm.']
    ],
    cevaplar: [
      { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' },
      { metin: 'Onu nasıl tanırım?', deger: 'kim' },
      { metin: 'Sağ yakalama ihtimali var mı?', deger: 'sag' },
      { metin: 'Bu iş bitince ne olacak?', deger: 'sonra' }
    ],
    cevapKarsiligi: {
      kim: [['KOMUTAN', 'Kaskı ve ağır yeleği var, koruması yanından ayrılmaz. Göğsüne değil başına nişan al.'], ['KOMUTAN', 'Bir de el kol hareketi yapan odur. Emir veren adam duramaz.']],
      sag: [['KOMUTAN', 'Düşündüm. Dört koruma, açık arazi, on dakikamız var. İsteseydim de emretmezdim; bunun bedelini seninkiler öderdi.']],
      sonra: [['KOMUTAN', 'Bu hudut bir süre uyur. Köyde düğün var, iki kere ertelendi. Damat pantolonunu daraltmış, sonra geri bollatmış.'], ['KOMUTAN', 'Davetliyiz. Yani sağ dönmek emirdir.']]
    },
    adimlar: [
      { tip: 'zaman', saat: 17.4, hava: 'acik' },
      { tip: 'tim', adet: 3 },
      { tip: 'konus', metin: 'Güneş arkandayken geç, gözlerini kıssınlar. Ana geçitte son kez silahına bak; geri dönüp bakacak vaktin olmayacak.', ardindan: true },
      { tip: 'git', nokta: [2, 6], yaricap: 6, baslik: 'ANA GEÇİDE ULAŞ', isaret: 'ANA GEÇİT' },
      { tip: 'temizle', kontrol: true, baslik: 'DIŞ NÖBETÇİLERİ İNDİR', gorus: 34,
        gruplar: [
          { tur: 'sizici', adet: 3, yer: [12, -26], yay: 6 },
          { tur: 'keskinNisanci', adet: 1, yer: [36, -34], yay: 3 }
        ] },
      { tip: 'konus', metin: 'Dürbündeyim. Yıkıntının arkasında, eliyle sağa işaret ediyor... Sol eliyle. O. Koruması dört kişi. Şimdi!', ardindan: true },
      { tip: 'temizle', kontrol: true, baslik: 'HÜCRE SORUMLUSUNU ETKİSİZ KIL', isaret: 'HÜCRE', gorus: 36,
        gruplar: [
          { tur: 'komutan', adet: 1, yer: [26, -66], yay: 2 },
          { tur: 'agirSilah', adet: 2, yer: [18, -62], yay: 4 },
          { tur: 'sizici', adet: 2, yer: [35, -62], yay: 4 }
        ] },
      { tip: 'konus', metin: 'Düştü! Bütün telsizleri aynı anda bağırıyor. Hepsi üstünüze geliyor, köye çekil, arkana bakma!', ardindan: true },
      { tip: 'git', nokta: [6, 20], yaricap: 9, baslik: 'KÖYE ÇEKİL', isaret: 'KARAKOL' },
      { tip: 'zaman', saat: 19.6, hava: 'kapali' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'savun', nokta: [6, 22], yaricap: 30, sure: 100, baslik: 'SON HÜCUMU KIR', sonSoz: 'Hücre dağıldı',
        gruplar: [
          { tur: 'sizici', adet: 11, ara: 4 },
          { tur: 'kesif', adet: 7, t: 8, ara: 7 },
          { tur: 'agirSilah', adet: 4, x: 0, t: 20, ara: 14 },
          { tur: 'bombaci', adet: 3, t: 36, ara: 15 },
          { tur: 'keskinNisanci', adet: 2, t: 30, ara: 20 },
          { tur: 'komutan', adet: 1, x: 0, t: 70 }
        ] },
      { tip: 'konus', metin: '...Ses yok. Telsizde de yok. Haritayı katlıyorum asker; altı aydır ilk kez kenarları kalkmadı. Düğüne geç kalma.' }
    ]
  }
];

export class HikayeModu {
  constructor({ diyalog, hud, cephe }) {
    this.diyalog = diyalog;
    this.hud = hud;
    this.cephe = cephe;
    this.olaylar = {};
    this.aktifBolum = null;
    for (const b of BOLUMLER) for (const h of senaryoyuDenetle(b)) console.error('[hikâye] bölüm verisi hatalı:', h);
  }

  bolumBul(anahtar) { return BOLUMLER.find((b) => b.anahtar === anahtar) ?? null; }

  _bolumDurumu(b) {
    const tamam = oyun.kunye.tamamlananBolumler.includes(b.anahtar);
    const kilitli = b.gerekli ? !oyun.kunye.tamamlananBolumler.includes(b.gerekli) : false;
    return { tamam, kilitli };
  }

  /** Bölüm listesini gösterir; seçilen bölümü başlatır. */
  async menuAc() {
    oyun.durumaGec(DURUM.SINEMATIK);
    this.hud.goster(false);
    this.diyalog.ac({ yer: 'HAREKÂT GÜNLÜĞÜ', portre: 'yok' });

    const liste = BOLUMLER.map((b) => {
      const d = this._bolumDurumu(b);
      return {
        anahtar: b.anahtar,
        ad: b.ad,
        aciklama: b.aciklama,
        kilitli: d.kilitli || !!b.yapimda,
        tamam: d.tamam
      };
    });

    const secim = await this.diyalog.bolumListesi(liste);
    if (!secim) {
      this.diyalog.kapat();
      this.olaylar.anaMenu?.();
      return;
    }
    const bolum = BOLUMLER.find((b) => b.anahtar === secim);
    if (!bolum || bolum.yapimda) {
      this.diyalog.kapat();
      this.olaylar.anaMenu?.();
      return;
    }
    await this.bolumBaslat(bolum);
  }

  /** '* ' ile başlayan satır eylemdir: eğik ve sessiz yazılır. */
  _soyle(kim, metin) {
    const eylem = metin.startsWith('* ');
    return this.diyalog.konus(kim, eylem ? metin.slice(2) : metin, { eylem, perde: 0.62 });
  }

  async bolumBaslat(bolum) {
    this.aktifBolum = bolum;
    ses.muzik('gerilim');
    this.diyalog.ac({ yer: bolum.yer ?? '', portre: 'komutan' });

    const kayitli = Senaryo.kontrolNoktasi(bolum);
    const devam = await this.diyalog.bolumKarti({
      etiket: 'HİKÂYE MODU',
      ad: bolum.ad,
      aciklama: bolum.aciklama,
      dugmeler: [
        ...(kayitli > 0 ? [{ metin: 'KONTROL NOKTASINDAN SÜR', deger: 'kontrol', birincil: true }] : []),
        { metin: 'BRİFİNGE GEÇ', deger: 'devam', birincil: kayitli === 0 },
        { metin: 'GERİ', deger: 'geri' }
      ]
    });
    if (devam === 'geri') {
      this.diyalog.kapat();
      await this.menuAc();
      return;
    }

    if (devam === 'kontrol') {
      this.diyalog.kapat();
      this.olaylar.harekatBaslat?.({ mod: 'hikaye', bolum, hedef: bolum.hedef, devam: true });
      return;
    }

    /* --- brifing --- */
    for (const [konusan, metin] of bolum.brifing ?? []) {
      const s = await this._soyle(konusan, metin);
      if (s === 'atla') break;
    }

    if (bolum.cevaplar) {
      /* Her soru bir kez sorulabilir; oyuncu hazır olunca başlar. */
      const kalan = [...bolum.cevaplar];
      for (;;) {
        const secim = await this.diyalog.cevapSor(kalan);
        const cvp = bolum.cevapKarsiligi?.[secim];
        if (secim === 'tamam' || !cvp || this.diyalog._atlandi) break;
        kalan.splice(kalan.findIndex((x) => x.deger === secim), 1);
        for (const [k, m] of (Array.isArray(cvp[0]) ? cvp : [cvp])) if ((await this._soyle(k, m)) === 'atla') break;
      }
    }

    if (bolum.kapanis) {
      await this.diyalog.konus(bolum.kapanis[0], bolum.kapanis[1]);
    }

    this.diyalog.kapat();

    /* --- harekâtı başlat --- */
    this.olaylar.harekatBaslat?.({
      mod: 'hikaye',
      bolum,
      hedef: bolum.hedef
    });
  }

  /** Bölüm tamamlandığında çağrılır. */
  bolumTamamlandi(bolumAnahtari) {
    if (!oyun.kunye.tamamlananBolumler.includes(bolumAnahtari)) {
      oyun.kunye.tamamlananBolumler.push(bolumAnahtari);
      oyun.kaydet();
    }
  }
}

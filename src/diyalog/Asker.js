/* ============================================================
   Asker.js — SİPERDEKİ İNSANLAR

   Her askerin memleketi, mesleği, evi, uğuru, korkusu ve bir
   huyu var. Sicil numarasından türetilir: aynı asker her
   konuşmada aynı hayatı anlatır, yanındaki başka bir hayatı.
   Havuzlar birbirinden bağımsız seçildiği için iki askerin
   aynı çıkması yüz binde bir ihtimaldir.
   ============================================================ */

const karma = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

const MEMLEKET = [
  { s: 'Memleket neresi?', a: ['Rize komutanım. Yaylası sis, insanı inat.', 'Burada herkes güneşten şikâyetçi, ben yağmuru özlüyorum. Bizde yağmur başlayınca kimse kaçmaz, devam eder işine.', { s: [['Çay toplamışsındır.', ['Altı yaşımdan beri. Sırtımdaki bu teçhizat çay sepetinden hafif, valla.'], { yakin: 1 }], ['İnat burada işe yarar.', ['Yarıyor komutanım. Mevziyi de inattan bırakmıyorum.'], { yakin: 1 }]] }], y: ['Bugün hava kapandı biraz, içim açıldı.', 'Annem çay yollamış. Ocağın çayına da karşılaştırma yaptırdım, kavga çıktı.'] },
  { s: 'Nerelisin asker?', a: ['Urfalıyım. Acıyı da sıcağı da orada öğrendik.', 'Dedem derdi ki "gölge bulan şükretsin, gölge olan daha çok şükretsin." Burada gölge olmaya geldim.'], y: ['İsot yolladılar evden. Karavana artık karavana değil, düğün yemeği.', 'Bir çiğ köfte yoğurayım mı komutanım, moral olur?'] },
  { s: 'Sen nerenin çocuğusun?', a: ['Ispartalıyım. Mayısta bütün ovayı gül kokusu kaplar, sabahın dördünde toplanır.', 'O yüzden nöbete kolay alıştım. Dörtte uyanmak bana çiçek toplamak gibi geliyor. Sonra burnuma barut geliyor, hatırlıyorum.', { s: [['Bir gün o koku yine gelir.', ['Gelecek komutanım. Bahara bir şişe gülsuyu getiririm size.'], { yakin: 2 }], ['Barutla gül, zor karışım.', ['İkisi de sabah erken açıyor.'], { yakin: 1 }]] }], y: ['Evden gül reçeli geldi. Bir kaşık ekmeğin üstüne... Harp bitti sandım bir an.'] },
  { s: 'Memleketten haber var mı?', a: ['Vanlıyım komutanım. Haber çok, çünkü bizim ev on dört nüfus. Biri evlenir, biri doğar, biri küser.', 'Gölü özledim. Denizi görmeyen "göl işte" diyor. Göl değil o, içine gökyüzü düşmüş.'], y: ['Ablamın kızı olmuş. On beş olduk. Ev dar, gönül geniş.', 'Dün gece rüyamda gölü gördüm, uyanınca matarayı içmişim.'] },
  { s: 'Hangi şehirdensin?', a: ['İzmir. Evet, biliyorum, "İzmirli askerin burada ne işi var" diyecekler.', 'Kordon\'da akşam çekirdek çitlerken haber geldi. Paketi bitirmedim, cebime koydum. Hâlâ duruyor bir avuç.', { s: [['Ye o çekirdeği artık.', ['Olmaz komutanım. Döneceğim, aynı banka oturacağım, oradan devam edeceğim.'], { yakin: 2 }], ['Burada da yıldız çok.', ['Orada da vapur var. Ödeştik.'], { yakin: 1 }]] }], y: ['Çekirdek paketi nemlenmiş. Kuruttum. Emanet.'] },
  { s: 'Memleketini merak ettim.', a: ['Kars, komutanım. Kış bizde altı ay sürer, kalanı da hazırlık.', 'Burada "üşüdüm" diyene bakıyorum, kibarlığımdan susuyorum. Bizde kapı donar, pencereden çıkarsın.'], y: ['Bu sabah serindi. Çok serindi. Yani bana göre yazdı.', 'Gravyer geldi evden. Ortadaki delikleri de saydım, eksik yok.'] },
  { s: 'Köylü müsün, şehirli mi?', a: ['Çukurova\'dan geldim. Pamuk tarlasında büyüdüm; diz çökmeyi orada öğrendim, burada işe yaradı.', 'Toprağın kokusundan ne ekili olduğunu anlarım. Buranınki ekilmek istiyor komutanım. Yazık ediyoruz.', { s: [['Barış gelince ekersin.', ['İlk işim. Şu düzlük var ya, mısır kaldırır orası.'], { yakin: 2 }], ['Şimdilik biz bekleyelim, o da beklesin.', ['Toprak sabırlıdır komutanım. İnsandan çok.'], { yakin: 1 }]] }], y: ['Siperin kenarına iki mısır tanesi gömdüm. Biri çıktı. Üstüne basan olursa söyleyin, konuşacağım onunla.'] },
  { s: 'Nereden kopup geldin buraya?', a: ['İstanbul, Kasımpaşa. Gürültüde büyüdüm. İlk gece burada uyuyamadım; ses yok diye.', 'Sonra top sesi başladı, uyudum. Doktora anlatsam beni yatırır.'], y: ['Bugün mahalleden mektup geldi. Berberin kedisi doğurmuş, üç sayfa onu anlatmışlar.'] },
  { s: 'Hemşeri var mı burada?', a: ['Yok komutanım, Sinoplu bir ben varım. Sinoplu zaten azdır, az olduğu için de herkes akrabadır.', 'Babam balıkçı. "Deniz de hudut gibidir" derdi; "bakarsın boş, ama hep bir şey gelir."'], y: ['Babam kalkan tutmuş, fotoğrafını yollamış. Balık benden büyük. Yüzündeki gülümseme ikisinden de.'] },
  { s: 'Sivasın soğuğunu bilir misin?', a: ['Bilmez miyim komutanım, Divriği\'denim. Kapının oymasını dedemin dedesi taşa işlemiş derler, bizim evde herkes taştan anlar.', 'Şu siperi görüyor musunuz? Taşlarını ben dizdim. Harçsız. Yüz sene durur. Durmasın da, durur.'], y: ['Siperin köşesine küçük bir şey oydum. Bulursanız size kahve borçluyum.'] }
];

const MESLEK = [
  { s: 'Sivilde ne iş yapardın?', a: ['Pastacıydım. Düğün pastası yapardım, üç kat, beş kat.', 'Kum torbasını düzgün dizdiğimi söylediler geçen gün. Dizerim tabii, kat çıkmak benim işim.', { s: [['Birliğe bir pasta yapsana.', ['Un bulursanız, yumurta bulursanız, bir de fırın... Tamam, Fırıncı Bekir\'le konuşurum!'], { yakin: 2 }], ['Üstüne kim konacak peki?', ['Gelin damat yok komutanım, en tepeye sizi koyarız.'], { yakin: 1 }]] }], y: ['Bisküviden kule yaptım, dört kat. Dış cephesi reçel. Yıkıldı ama hatırası güzel.'] },
  { s: 'Asker olmadan önce?', a: ['Otobüs şoförüydüm. 34 numara, son durak mezarlık.', 'Her gün aynı yüzler. Bir teyze her sabah "günaydın kaptan" derdi. Şimdi biri "günaydın" deyince direksiyon arıyorum.'], y: ['Dün rüyamda herkes otobüsteydi, siz bile. Bileti olmayan bir tek düşmandı, bindirmedim.'] },
  { s: 'Mesleğin var mı?', a: ['Müzik öğretmeniydim komutanım. Flüt, mandolin, sabır.', 'Kulağım iyidir. Karşıdaki makineli tüfeğin sesi değişti bu hafta. Namlusunu değiştirdiler ya da başına yeni biri geçti; tek tek basıyor, acemi.', { s: [['Bunu niye söylemedin?', ['Söylüyorum ya komutanım. Nota gibi: sus işareti uzadıysa solist nefes alıyor. O arada geçilir.'], { yakin: 3 }], ['Bir şey çal da dinleyelim.', ['* Boş kovanın ağzına üflüyor. İnce, tuhaf bir ses; yanındaki asker başını çeviriyor.', 'Re bemol. İdare eder.'], { yakin: 2 }]] }], y: ['Kovanlardan gam yaptım. Sekiz kovan, bir oktav. "Mi" yok, onu arıyorum.', 'Makineli yine değişti. Bu seferki usta. Dikkatli olalım.'] },
  { s: 'Elin iş görüyor, ne ustasısın?', a: ['Saatçiyim. Dedeme kadar saatçi.', 'Birliğin saatlerini ben ayarlıyorum. Altı kişi, altı saniye fark. Kapattım o farkı. Birlikte kalkmak istiyorsak aynı saniyede kalkmalıyız.'], y: ['Kasabadaki kule iki dakika ileri. Çıkıp düzeltmek istedim, elektrikçi "minibüs kaçar" dedi. Haklı.', 'Saatinizi verin bir bakayım. ...On dört saniye geri. Komutan olduğunuz için bir şey demiyorum.'] },
  { s: 'Okudun mu sen?', a: ['Okuyorum komutanım. Okuyordum. Mimarlık üçüncü sınıf.', 'Sığınağı görünce ilk işim ölçü almak oldu. Betonu kim döktüyse helal olsun, ama kapıyı ters koymuş. Dışarı açılması lazımdı.', { s: [['Döndüğünde ne çizeceksin?', ['Pencereli bir ev. Çok pencereli. Burada penceresizlikten anladım ne işe yaradığını.'], { yakin: 2 }], ['Kapıyı rapora yazarım.', ['Yazmayın, alıştık. İçeri açılınca buyur ediyor gibi oluyor.'], { yakin: 1 }]] }], y: ['Evin planını tamamladım. Sığınak duvarında. Mutfak güneye bakıyor.'] },
  { s: 'Elindeki nasır tüfekten değil.', a: ['Değil komutanım, kürekten. Madenciydim. Yerin dört yüz metre altı.', 'Bana "sığınak dar değil mi" diyorlar. Orada ayakta duruyorum yahu, saray!'], y: ['Karanlıkta en çok neyi özlersin biliyor musunuz? Gölgeyi. Gölge varsa ışık vardır çünkü.'] },
  { s: 'Eskiden ne yapardın?', a: ['Veteriner teknisyeniydim. İnek doğurtmuşluğum var, kırk yedi tane.', 'Sıhhiye izinliyken iki kişiyi ben sardım. "Dur kızım, dur" demişim adama. Alışkanlık.', { s: [['Adam bir şey dedi mi?', ['Sakinleşti! O ses herkese işliyor komutanım.'], { yakin: 2 }], ['Bana öyle deme.', ['Emredersiniz. Ama yaralanmayın o zaman.'], { yakin: 1 }]] }], y: ['Çobanın köpeği topallıyordu, baktım. Diken. Çıkardım, elimi yaladı. Haftanın en iyi maaşı.'] },
  { s: 'Ne iş yapardın, anlat.', a: ['Gazetede düzeltmendim komutanım. Yanlış yazılanı bulurdum.', 'Alışkanlık işte; karşı tepeye bakıyorum, bir şey yanlışsa gözüme batıyor. Dün o çalının yeri değişmişti. Çalı yürümez.', { s: [['Kime bildirdin?', ['Onbaşıya. Bir el ateş ettirdi, çalı koşmaya başladı.'], { yakin: 2 }], ['İyi göz. Devam et.', ['Noktasına, virgülüne kadar komutanım.'], { yakin: 2 }]] }], y: ['Günlük emirde "teyakuz" yazmışlar. İki k ile olacak. Söylemedim. Ama çizdim.'] },
  { s: 'Sivil hayatta mesleğin?', a: ['Garson. Beş yıldızlı otelde. Aynı anda sekiz tabak taşırım.', 'Geçen baskında iki yaralı, bir tüfek, bir de telsiz taşıdım. Hiçbiri düşmedi. Şefim görse gözleri dolardı.'], y: ['Bugün karavanayı peçeteyle servis ettim. Kimse gülmedi, herkes dik oturdu. İnsan özlüyor demek.'] },
  { s: 'Buraya hangi işi bıraktın geldin?', a: ['Balon pilotluğu komutanım. Turist uçururdum, güneş doğarken.', 'Yukarıda ses kesilir. Sadece ateşin sesi kalır, bir de insanların nefesi. Kimse yüksekte kavga etmez.', { s: [['Buradan yukarı çıkmak ister miydin?', ['İsterdim. Ama önce iki tarafın da aşağıda uyuduğu bir sabah lazım.'], { yakin: 3 }], ['Rüzgârı okuyorsundur.', ['Okurum. Bugün batıdan, dört metre. Uzak atışta bir parmak sağ.'], { yakin: 2 }]] }], y: ['Rüzgâr doğuya döndü. Sis atarsak kendi gözümüze gelir, aklınızda olsun.'] },
  { s: 'Terzi misin sen, bu yama ne böyle güzel?', a: ['Çadırcıydım komutanım. Branda, halat, fırtına. Düğün çadırı kurardım.', 'Bir gece fırtınada üç yüz kişilik çadırı tek direkle tuttuk, gelin de tuttu. O düğünden sonra hiçbir şeyden korkmam dedim. Biraz abartmışım.'], y: ['Kamuflaj ağını yeniden gerdim. Artık rüzgârda ötmüyor. Fark ettiniz mi? Etmediyseniz iyi yapmışım.'] },
  { s: 'Bilgisayardan anlar mısın?', a: ['Oyun yapardım komutanım. Ciddiyim. İki kişilik ekip, bir oda, çok kahve.', 'Hep savaş oyunu istediler. "Gerçekçi olsun" dediler. Şimdi biliyorum: gerçekçi olsaydı kimse oynamazdı. Yüzde doksanı beklemek.'], y: ['Yeni oyunun konusunu buldum. Bir kasaba var, herkesle konuşuyorsun, kimse ölmüyor. Satmaz ama yapacağım.'] }
];

const EV = [
  { s: 'Bekleyenin var mı?', a: ['Kızım var, Defne. Dört yaşında. Telefonda "baba ne renksin bugün" diye soruyor.', 'Yeşil diyorum her gün. Dün "hep yeşil olma, mor ol" dedi. Mor bir iplik buldum, bakın, bileğimde.', { s: [['Çok yakışmış.', ['Söyleyeceğim. "Komutan onayladı" diyeceğim, okulda anlatır.'], { yakin: 3 }], ['Yarın ne renk olacaksın?', ['Sarı. Papatya var hendeğin orada.'], { yakin: 2 }]] }], y: ['Defne bugün turuncu dedi. Portakal kabuğu taktım miğfere. Vallahi taktım.', 'Defne ilk dişini düşürmüş. Fotoğrafta kocaman gülüyor, orası boş. En güzel boşluk.'] },
  { s: 'Evden mektup geliyor mu?', a: ['Geliyor. Annem yazıyor, babam altına tek satır ekliyor: "Annen doğru söylüyor."', 'On bir mektup oldu, on bir kere aynı satır. Sonuncusunda bir kelime değişmiş: "Annen doğru söylüyor. Özledi." Kimin özlediğini yazmamış.', { s: [['Sen anlamışsındır.', ['Anladım komutanım. Babam cimridir, kelimede bile.'], { yakin: 2 }], ['Cevap yazdın mı?', ['Yazdım. En alta "Babam haklı" dedim. Neyi haklı, o anlar.'], { yakin: 2 }]] }], y: ['On ikinci mektup geldi. Babam iki satır yazmış! Herhâlde hasta.'] },
  { s: 'Nişanlı mısın? Yüzük var.', a: ['Nişanlıyım. Dört yıldır. "Askerden dön, evleniriz" dedik; üç kere uzattım.', 'Son telefonda sessizlik oldu. "Orada mısın" dedim. "Hep buradayım, mesele de bu" dedi.', { s: [['Bu sefer uzatma. Git, evlen.', ['* Yüzüğü parmağında bir tur döndürüyor.', 'Bunu emir olarak alabilir miyim komutanım? Çünkü kendi başıma cesaret edemiyorum.', '> Emirdir.', 'Emredersiniz!'], { yakin: 4 }], ['Onu dinle, haklı.', ['Biliyorum. Haklı olduğu için telefonu kapatırken elim titriyor.'], { yakin: 2 }]] }], y: ['Yazdım komutanım: "Geliyorum." Tek kelime. Cevabı da tek kelimeydi: "Nihayet."'] },
  { s: 'Kardeşin var mı?', a: ['İkizim var. Aynı yüz, ayrı kafa. O deniz subayı.', 'Birimiz yaralansa öbürümüz hisseder derler. Geçen ay omzum ağrıdı sebepsiz. Aradım, valizi taşırken incitmiş. Valizi! Ben burada siper alıyorum!'], y: ['İkizim aradı: "Dün neden korktun" dedi. Söylemedim ki. Biliyor işte.'] },
  { s: 'Çocukluğundan bir şey anlat.', a: ['Yetiştirme yurdunda büyüdüm komutanım. Yirmi dört yatak, tek soba.', 'Kışlaya ilk girdiğimde herkes "alışamadım" dedi. Ben kapıyı açtım, "ooh" dedim, "ev."', { s: [['Burada ailen kalabalık.', ['Kalabalık. Kavgası da bol. Tam aile işte.'], { yakin: 3 }], ['Kimse yok mu dışarıda?', ['Hademe Rasim vardı. Bana ayakkabı bağlamayı o öğretti. Her postalımı bağladığımda selamlıyorum onu.'], { yakin: 3 }]] }], y: ['Rasim Amca\'yı buldum! Mektup yazmış, yazısı titrek. "Bağcıkların nasıl" diyor.'] },
  { s: 'Evde seni en çok kim özlüyor?', a: ['Kedi. Sonra eşim. Sırayı eşim söyledi.', 'Ceketimin üstünde yatıyormuş. Eşim de ceketi yıkamıyor, "kedi için" diyor. Kedi için tabii.'], y: ['Kedi ceketi bırakmış. Eşim almış. "Kedi bıraktı" diyor hâlâ.'] },
  { s: 'Ailen buraya gelmene ne dedi?', a: ['Babam asker emeklisi, gurur duydu. Annem asker emeklisinin karısı, ağladı.', 'Çantama bir kavanoz tuz koymuş. "Neden tuz" dedim. "Yemeğin tadı kaçarsa" dedi. Kavanoz bitmesin diye tuzsuz yiyorum.'], y: ['Tuzun yarısı duruyor. Yarısına kadar geldiysem öbür yarısına da gelirim.'] },
  { s: 'Baba olacakmışsın, doğru mu?', a: ['Doğru! Üç ay kaldı. Adını tartışıyoruz. Ben "Deniz" diyorum, eşim "Umut", kayınvalidem "kendi adım".', { s: [['Umut güzel.', ['Siz de mi? Dokuza bir oldu komutanım. Teslim oluyorum. Hayatta ilk ve son.'], { yakin: 2 }], ['Deniz güzel.', ['Hah! Yazıyorum: "Komutan Deniz dedi." Harp gücü geldi arkama.'], { yakin: 2 }], ['Önce sağlıkla gelsin.', ['Eşim de aynını söylüyor. Sonra "Umut" diyor.'], { yakin: 2 }]] }], y: ['Tekmeliyormuş artık. Telefonu karnına koydular, ben konuştum. "Hattı tut" dedim. Tekme attı.'] }
];

const UGUR = [
  { s: 'Miğferindeki o şey ne?', a: ['Düğme. Büyük ağabeyimin üniformasından. O sapasağlam döndü, düğme eksik.', '"Düğmeyi getir" dedi, "yoksa seni eve almam."'], y: ['Düğme yerinde. Her sabah parmağımla yokluyorum, sonra saatime bakıyorum.'] },
  { s: 'Boynundaki nedir?', a: ['Bir anahtar. Kapısı yıkıldı evin. Depremde. Anahtar bende kaldı.', 'Bir kapı kalmadı ama anahtar hâlâ onu açıyor komutanım, geceleri, uykuda.', { s: [['Yeni kapısını beraber takarız.', ['* Anahtarı avucunda sıkıp bırakıyor.', 'Menteşesi benden o zaman.'], { yakin: 4 }], ['İyi sakla onu.', ['Boynumdan çıkmadı on bir aydır.'], { yakin: 2 }]] }], y: ['Kışlanın dolabına denedim, uymadı. Sormayın, denedim işte.'] },
  { s: 'Uğurun var mı senin?', a: ['Sol çorap önce. Bir gün sağı giydim, matara delindi. O gün bugün.', 'Çavuş "saçmalık" dedi. Ertesi sabah baktım, o da önce solu giyiyor.'], y: ['Bugün iki çorap da sol çıktı. Çok güçlü hissediyorum.'] },
  { s: 'Cebinde ne taşıyorsun öyle, tıkırdıyor?', a: ['Misket. Yeşil gözlü. İlkokulda kazandım, kaybettiğim tek maçın rövanşında.', 'Beklerken avucumda çeviriyorum. Silahla değil misketle nişan almayı öğrendim ben; ikisi de nefesle.'], y: ['Emir diye bir velet kasabada misketime göz koydu. Oynadık. Hâlâ bende. ...Zor oldu.'] },
  { s: 'Defterinde ne yazıyor?', a: ['Kuşlar. Gördüğüm kuşları yazıyorum. Otuz bir tür oldu.', 'Dün bir çakırdoğan geçti, iki tarafın da üstünden. Kimse ateş etmedi. Yirmi saniye falan... herkes yukarı baktı.', { s: [['Ben de gördüm onu.', ['O zaman yanına yazıyorum: "Şahit: komutan."'], { yakin: 3 }], ['Kuş yerine karşıya bak.', ['Bakıyorum komutanım. Kuş havalanıyorsa altında biri var demektir.'], { yakin: 2 }]] }], y: ['Otuz iki! İbibik. Tam siperin üstüne kondu, komutan gibi baktı.', 'Bugün karşı sırttan kekliklerin hepsi birden kalktı. Bir şey yürüyor orada.'] },
  { s: 'Tüfeğine isim mi yazdın?', a: ['"Hanife." Anneannem. Az konuşurdu, hep doğruyu söylerdi, bir de sırtı serttir.', 'Tutukluk yapınca "Hanife Hanım kızmasın" diyorum, düzeliyor.'], y: ['Hanife bugün hiç tutukluk yapmadı. Yağladım çünkü. Anneannem de gül kremi sürerdi.'] },
  { s: 'Bu fotoğraf kim?', a: ['Bilmiyorum komutanım. İkinci el cüzdan aldım, içinden çıktı. Güleç bir amca.', 'Atmaya kıyamadım. Her baskından önce bakıyorum, o hep gülüyor. "Bir şey olmaz" der gibi.', { s: [['Belki biri onu arıyordur.', ['Ben de onu düşündüm. Dönünce ilan vereceğim: "Amcanız bende, iyi, hudutta."'], { yakin: 3 }], ['İyi seçmiş seni.', ['Değil mi? Ben de öyle diyorum.'], { yakin: 2 }]] }], y: ['Amcaya isim koyduk, bölükçe: Nihat. Nihat Amca\'nın selamı var.'] },
  { s: 'Niye hep aynı taşa oturuyorsun?', a: ['İlk gün buraya oturdum, bir şey olmadı. İkinci gün de. Yüz yirmi gündür bu taş benden memnun.', 'Biri oturursa kalkmasını beklerim, bir şey demem. Ama çok bakarım.'], y: ['Taş bugün sıcaktı, biri oturmuş. Şüphelerim var.'] }
];

const HUY = [
  { s: 'Geceleri nöbette ne düşünüyorsun?', a: ['Yemek. Sırayla. Pazartesi mantı, salı karnıyarık. Cuma özel, onu söylemem.', 'Böylece uyumuyorum, acıkıyorum. Aç adam uyumaz komutanım, taktik.'], y: ['Dün gece menüde kuzu tandır vardı. Üç saat sürdü, ağır pişirdim.'] },
  { s: 'Korktuğun oluyor mu?', a: ['Her gün. Ama şöyle bir şey buldum: korku önce mideye gelir, sonra dizlere. Mideden dize inene kadar yirmi saniyen var.', 'O yirmi saniyede ne yaparsan o oluyorsun.', { s: [['Güzel hesap. Bunu diğerlerine de anlat.', ['Anlattım. Şimdi herkes yirmiye kadar sayıyor, siper sayı dershanesi gibi.'], { yakin: 3 }], ['Ben de sayacağım.', ['Siz de mi? ...İyi geldi bunu duymak komutanım.'], { yakin: 3 }]] }], y: ['Dün on dörtte geçti. Ya alışıyorum ya da dizlerim kısaldı.'] },
  { s: 'Karşıdakileri düşünüyor musun hiç?', a: ['Düşünüyorum. Biri var, öğleden sonra hep aynı yerde öksürüyor. Kronik. Doktora gitse geçer.', 'Bazen "geçmiş olsun" diyesim geliyor. Demiyorum. Ama içimden diyorum, bir zararı yok herhâlde.', { s: [['Yok. İnsan kalmana yarar.', ['* Bir an susuyor.', 'Bunu yazacağım bir yere.'], { yakin: 4 }], ['Kafanı hatta tut.', ['Tutuyorum komutanım. Öksürüğün yeri de hat bilgisi: iki yüz seksen metre, sağ çıkıntı.'], { yakin: 2 }]] }], y: ['Öksüren üç gündür yok. İyileşti diyorum. Öyle diyorum.'] },
  { s: 'Arkadaşlarla aran nasıl?', a: ['İyi. Yan mevzideki horluyor. Ama öyle böyle değil; geçen gece karşı taraf ateş açtı, motor sandılar.', 'Yine de değişmem. Horlama durunca uyanıyorum, "iyi misin" diyorum. "İyiyim" diyor. Yine horluyor. Rahatlıyorum.'], y: ['Horlayan izne gitti. Üç gecedir uyuyamıyorum, çok sessiz.'] },
  { s: 'Boş vaktin olunca ne yaparsın?', a: ['Satranç. Taşları ekmek içinden yaptım, siyahları çaya batırdım.', 'Rakibim vezirimi yedi komutanım. Gerçekten yedi. Acıkmış.', { s: [['O zaman hükmen galipsin.', ['Tutanak tuttuk zaten!'], { yakin: 2 }], ['Taşları tahtadan yap bari.', ['Yaptım. Bu sefer de şahı kemirmiş fare.'], { yakin: 1 }]] }], y: ['Turnuva düzenledik, sekiz kişi. Sıhhiye kazandı. Hep o kazanıyor, elleri hiç titremiyor.'] },
  { s: 'Savaş bitince ilk ne yapacaksın?', a: ['Kapıyı çarpacağım komutanım. Evin kapısını. Şöyle güm diye.', 'Burada bütün kapıları usul usul kapatıyoruz ya... Çarpacağım, annem de bağıracak "kapıyı çarpma" diye. İşte o gün bitti demektir.'], y: ['Bugün sığınağın kapısı elimden kaçtı, güm etti. Hepimiz yere yattık. Demek daha vakti değil.'] },
  { s: 'En iyi günün hangisiydi burada?', a: ['Kar yağdığı gün. Ses kesildi. Kimse tetiğe dokunmadı, iki taraf da pencere önündeki çocuk gibi baktı.', 'Sonra biri kartopu attı. Bizden biri. Karşıdan da geldi bir tane. Yalan söylüyorsam bu mevzi başıma yıkılsın: karşıdan da geldi.', { s: [['İnanıyorum sana.', ['İnanan ilk kişisiniz. Çavuş "taş düşmüştür" dedi.'], { yakin: 4 }], ['Kim kazandı?', ['Biz. Ama onların atışı daha iyiydi.'], { yakin: 2 }]] }], y: ['Gökyüzü beyazladıkça kartopunu düşünüyorum.'] },
  { s: 'Türkü bilir misin?', a: ['Bilirim de söylemem, sesim kötü. Bir kere söyledim, telsizden "o nedir" diye sordular.', 'Ama mırıldanırım. Nöbette, içimden. Bazen yandaki de aynı yerden mırıldanıyor. Söylemeden anlaşıyoruz.'], y: ['Dün üç mevzi birden mırıldandık. Kimse başlatmadı. Kimse de bitirmedi.'] },
  { s: 'Yemekler nasıl, doğru söyle?', a: ['Doğrusunu mu? Kuru fasulye altı gündür var komutanım. İlk gün yemekti, üçüncü gün dosttu, altıncı gün komutan.', { s: [['Bir çaresine bakacağım.', ['Pilav da istemiyoruz! Yani isteriz. Ama yanında başka bir arkadaşı olsun.'], { yakin: 2 }], ['Ben de aynısını yiyorum.', ['Biliyoruz komutanım. Şikâyeti o yüzden kibar yapıyoruz.'], { yakin: 2 }]] }], y: ['Bugün mercimek çıktı! Ayağa kalkıp alkışladık. Aşçı ağladı.'] }
];

const RUTBELI = [
  { s: 'Adamların durumu nasıl çavuşum?', a: ['Uykusuzlar ama dikler. İki tanesi mektup bekliyor, bir tanesi mektuptan kaçıyor. Kaçana gözüm üstünde.', 'Bir emir verecekseniz kısa verin komutanım. Uzun emirde yorgun adam ortasını unutuyor.'], y: ['Mektuptan kaçan okudu sonunda. Kötü değilmiş. Bütün gece güldü.'] },
  { s: 'Hattın en zayıf yeri neresi sence?', a: ['Taş duvarın bittiği yer. Harita "geçilmez" diyor. Ben dün geçtim, denedim; yedi saniye.', { s: [['Oraya iki kişi koy.', ['Koydum bile. Emrinizi bekliyordum, siz de beni. Ortada buluştuk.'], { yakin: 2 }], ['Haritayı düzelt.', ['Düzelttim. Kurşun kalemle. Yarın yine değişir.'], { yakin: 1 }]] }], y: ['Yedi saniye dedim ya, dokuz yaptık. Tel çektik. İki saniye az değil komutanım.'] },
  { s: 'Kaç yıl oldu meslekte?', a: ['Gelenleri saymıyorum artık, gidenleri sayıyorum. Yüz altmış kişi terhis ettim. Yüz altmış kere el sıktım.', 'Hiçbirinin adını unutmadım. Bazılarını uyurken sayıyorum, koyun yerine.'], y: ['Yüz altmış birinci cuma günü gidiyor. Tıraş oldu, on kere aynaya baktı.'] }
];

const SELAM = {
  sabah: ['Günaydın komutanım. Gece sakindi, fazla sakindi.', 'Komutanım! Tekmil: mevzi yerinde, çay bitti.', 'Sabah sisi kalkıyor komutanım. En çok şimdi dikkat ediyorum.', 'Günaydın. Gözüm açık, öbürü de birazdan.'],
  gun: ['Buyurun komutanım.', 'Emredin komutanım. ...Emir değil mi? Sohbet mi? Oh.', 'Hoş geldiniz mevzime. Oturacak yer yok, ama manzara var.', 'Komutanım, eğilin biraz, orası açık.'],
  aksam: ['Akşamınız hayırlı olsun komutanım. Gölgeler uzadı, dikkat.', 'Işık gidiyor. Birazdan her çalı adam olur, her adam çalı.', 'Bir gün daha bitti komutanım. Çetele tutuyorum.'],
  gece: ['Parola? ...Komutanım! Affedersiniz, karanlıkta yüzünüz seçilmiyor.', 'Şşt. ...Tamam, rüzgârmış. Buyurun komutanım.', 'Ayaktayım komutanım. Ayakta uyumuyorum. Kontrol edebilirsiniz.', 'Yıldız çok bu gece. Kötü haber: biz de görünüyoruz.']
};
const SELAM_YAKIN = ['Komutanım, iyi ki geldiniz. Geçen konuştuğumuzu düşünüyordum.', 'Sizi görünce arkadaşlar "seninki geldi" diyor komutanım, kusura bakmayın.', 'Yerinizi ayırdım komutanım, şu torba artık sizin.'];
const VEDA = ['Sağ olun komutanım. Uğradığınız iyi oldu.', 'Emredersiniz. Yani... görüşürüz komutanım.', 'Başınızı alçak tutun giderken.', 'Mevzi bende, merak etmeyin.', 'Gözüm karşıda, aklım sizde komutanım.', 'Kolay gelsin. Bir dahakine çay getirin, pazarlık payım bu.'];

const TANIS = [
  (a) => [`${a.tamAd ?? a.ad}, emrinizde komutanım!`, { s: [['Rahat. Emir vermeye gelmedim, konuşmaya geldim.', ['...Konuşmaya mı?', '* Tüfeğini indiriyor, sonra nereye koyacağını bilemeyip tekrar alıyor.'], { yakin: 1 }], ['İsmini öğrenmek istedim.', ['Ezberlersiniz komutanım, sicilden kısa.'], { yakin: 1 }]] }],
  () => ['Bir kusurum mu var komutanım?', { s: [['Yok. Hâlini sormaya geldim.', ['Hâlimi... İyiyim. İyiyim komutanım. Sorulunca daha iyi oldum.'], { yakin: 2 }], ['Var: selam verirken gülüyorsun.', ['* Daha çok gülüyor.', 'Düzeltemedim onu komutanım, doğuştan.'], { yakin: 2 }]] }],
  () => ['Komutanım, siz benim mevzime ilk gelen subaysınız. Toplasaydım keşke.', '* Ayağıyla boş bir konserve kutusunu torbaların arkasına itiyor.', { s: [['Görmedim onu.', ['Neyi komutanım?', '> Aynen öyle.'], { yakin: 2 }], ['Mevzi temiz olur asker.', ['Olacak komutanım! Şu an oldu!'], { yakin: 1 }]] }],
  (a) => [`Ben ${a.ad ?? 'asker'}. Burada herkes bana lakapla sesleniyor ama size söylemem.`, { s: [['Söyle, aramızda kalsın.', ['..."Konserve." Bir keresinde açacaksız açtım. Dişle. Uzun hikâye.'], { yakin: 2 }], ['Peki, sormam.', ['Zaten öğrenirsiniz komutanım. Akşama kalmaz.'], { yakin: 1 }]] }],
  () => ['* Sen gelince ayağa kalkıyor, başını tavana vuruyor.', 'Hoş... ay. Hoş geldiniz komutanım.', { s: [['Otur otur. Miğfer bunun için var.', ['Miğferi yastık yapmıştım. Şimdi ikisini de kullanıyorum.'], { yakin: 2 }], ['İyi misin?', ['İyiyim. Mevzi de iyi. Kim daha sert, belli oldu.'], { yakin: 1 }]] }]
];

const olay = (c, h) => {
  const L = [];
  if (c.can < 50) L.push('Komutanım yaralısınız! Sıhhiye çağırayım mı? ...Bakışınızdan "hayır" anladım, ama ben yine de söyleyeceğim.', 'Kolunuz kanıyor komutanım. Bana "siper al" diyen adam siper almamış.');
  if (c.baskin) L.push('Birazdan yine gelecekler komutanım. Toprak dinliyorum, uzakta adım var.', 'Şimdi mi konuşacağız? Konuşalım. Bir gözüm sizde, öbürü tepede.');
  if (c.kayip > 1) L.push('Bugün mevziler seyrekleşti komutanım. Boş yerlere bakmamaya çalışıyorum.', 'Yandaki yatağı topladım. Eşyasını kutuya koydum. Adresini siz mi yazacaksınız?');
  if (c.dalga > 6) L.push(`${c.dalga}. dalga dediler. Ben beşten sonra saymayı bıraktım komutanım.`);
  if (c.kill > 30) L.push('Atışınızı gördüm bugün komutanım. Arkadaşlarla iddiaya girmiştim, iki konserve kazandım.');
  if (h.yakin > 5) L.push('Size bir şey diyeceğim komutanım: burada olduğunuz için daha az korkuyorum. Bu kadar.');
  return L.length ? L[Math.floor(Math.random() * L.length)] : null;
};

const sicilOf = (a) => a.kimlik?.sicil ?? a.kimlik?.tamAd ?? a.ad;
/* Karttaki yüz, sahadaki gövdeyle aynıdır (bkz. Beden.js yüz 0/1/2). */
const gorOf = (a, H, ek = {}) => { const g = a.gorunum ?? { yuz: H % 3, baslik: 'kask' }; return { baslik: g.baslik === 'kask' ? 'mig' : 'bere', renk: g.renkler?.bere ?? '#22324a', ust: '#4d5440', biyik: g.yuz === 0, sakal: g.yuz === 2, ...ek }; };

/** Askerin kalıcı kişiliği. Rütbesi yüksek olanlara astsubay konuları da eklenir. */
export function askerKisisi(a) {
  if (a._kisi) return a._kisi;
  const H = karma(sicilOf(a)), al = (L, n) => L[Math.floor(H / n) % L.length];
  const K = [['memleket', al(MEMLEKET, 1)], ['meslek', al(MESLEK, 11)], ['ev', al(EV, 137)], ['ugur', al(UGUR, 1201)], ['huy', al(HUY, 9973)]];
  const ikinci = HUY[(Math.floor(H / 9973) + 1 + H % (HUY.length - 1)) % HUY.length];
  const konular = K.map(([k, v]) => ({ k, ...v }));
  konular.push({ k: 'huy2', ac: 'huy', ...ikinci });
  if ((a.kimlik?.rutbe?.sira ?? 0) >= 3) konular.unshift({ k: 'rutbe', ...al(RUTBELI, 77) });
  return a._kisi = {
    k: 'asker:' + sicilOf(a), ad: a.tamAd ?? a.kimlik?.tamAd ?? a.ad, perde: 0.8 + (H % 40) / 100, gor: gorOf(a, H),
    tanis: al(TANIS, 5)(a), olay: (c, h) => (Math.random() < 0.6 ? olay(c, h) : null), konular, veda: VEDA,
    selam: Object.fromEntries(Object.entries(SELAM).map(([k, L]) => [k, [...L, ...SELAM_YAKIN.slice(0, 1)]]))
  };
}

/* ------------------------------------------------------------
   Hastane: yaralı asker. Doğru sözler iyileşmeyi hızlandırır.
   ------------------------------------------------------------ */
const YATAK = [
  { a: ['Komutanım! ...Kalkamıyorum, kusura bakmayın. Selamı yatarak versem?'], s: [['Yat aslanım yat. Selamın alındı.', ['Oh. İlk defa yatarak selam verdim, bütün bölük duyacak.'], { iyi: 14, yakin: 2 }], ['Mevzin seni bekliyor.', ['Bekletmem komutanım. Doktora "beni yavaş dikme" dedim.'], { iyi: 10, yakin: 1 }]] },
  { a: ['Hangi bacak vuruldu sorun bakalım.', '> Hangi bacak?', 'Sağlam olan! Öbürü zaten ağrıyordu. Şimdi eşitlendiler.'], s: [['Espri duruyorsa sen de duruyorsun.', ['Duruyorum komutanım. Oturuyorum yani. Yatıyorum.'], { iyi: 14, yakin: 2 }], ['Ağrın çok mu?', ['...Çok. Ama siz sorunca biraz geri çekildi.'], { iyi: 16, yakin: 2 }]] },
  { a: ['* Gözleri tavanda. Seni fark etmesi birkaç saniye sürüyor.', 'Komutanım, yanımdaki... Yanımdaki arkadaş iyi mi? Kimse söylemiyor.'], s: [['İyi. Seni sordu.', ['* Bütün yüzü gevşiyor.', 'Tamam. O zaman ben de iyiyim. Uyuyabilirim artık.'], { iyi: 20, yakin: 3 }], ['Öğrenip döneceğim sana.', ['Dönün ama komutanım. Kötüyse de dönün.'], { iyi: 12, yakin: 3 }]] },
  { a: ['Hemşire Perihan "bir daha gelirsen kendim vururum" dedi. Ciddi miydi sizce?'], s: [['Ciddiydi. Gelme bir daha.', ['Emredersiniz! İki taraftan da emir aldım.'], { iyi: 14, yakin: 1 }], ['Sana iyi bakıyorlar demek.', ['Dantelli çarşafta yatıyorum komutanım. Evde böyle çarşaf yok.'], { iyi: 12, yakin: 2 }]] },
  { a: ['Kurşunu çıkardılar. Cebime koydular hatıra diye. Alın bakın, küçücük. Bu kadarcık şey için bu kadar gürültü.'], s: [['Bunu anlatırsın torunlarına.', ['Büyüterek anlatacağım. Torun başına bir santim.'], { iyi: 16, yakin: 2 }], ['At onu, kurtul.', ['* Bir süre bakıyor, sonra pencereden fırlatıyor.', 'Hafifledim. Gerçekten hafifledim.'], { iyi: 18, yakin: 2 }]] },
  { a: ['Rüyamda hâlâ siperdeyim komutanım. Uyanınca yatak yumuşak geliyor, korkuyorum.'], s: [['Uyan ve etrafı say: pencere, lamba, kapı.', ['Pencere. Lamba. Kapı. ...Siz.', '* Nefesi yavaşlıyor.'], { iyi: 20, yakin: 3 }], ['Yanında biraz oturayım.', ['* Bir şey söylemiyorsunuz. Dışarıda bir sedye tekerleği gıcırdıyor, sonra o da susuyor.', 'Sağ olun komutanım.'], { iyi: 20, yakin: 4 }]] },
  { a: ['Doktor "şanslısın" dedi. İki santim sağda olsaymış... Ben de dedim ki: iki santim solda olsaymış hiç vurulmazdım.'], s: [['İki tarafı da haklı.', ['O yüzden ikimiz de sustuk.'], { iyi: 12, yakin: 1 }], ['O iki santimi iyi kullan.', ['* Bir an ciddileşiyor.', 'Kullanacağım komutanım. Söz.'], { iyi: 16, yakin: 3 }]] },
  { a: ['Sayım yaptım: tavanda kırk iki çatlak var. Biri haritaya benziyor. Bizim hattı buldum, sizi de koydum.'], s: [['Beni nereye koydun?', ['En öne. Yerinizi değiştireyim mi, orası biraz açık.'], { iyi: 15, yakin: 3 }], ['Kırk üçüncü çatlağı saymadan çıkarsın.', ['Kırk üçte kaldım zaten, onu kapı sayıyorum.'], { iyi: 14, yakin: 1 }]] }
];
const YATAK_KONU = [
  { k: 'nasil', s: 'Nasıl oldu, hatırlıyor musun?', a: ['Bir ses, sonra gökyüzü. Çok maviydi. "Ne güzel hava" dedim, sonra anladım yerde olduğumu.', 'Biri beni sürüklüyordu, sövüyordu. O kadar güzel sövdüğünü bilmiyordum. Hiç durmadı, ben de bayılamadım.'], y: ['Beni taşıyan geldi bugün. "Ağırmışsın" dedi. Elimi bırakmadı ama.'] },
  { k: 'ihtiyac', s: 'Bir isteğin var mı?', a: ['Var ama küçük. Pencereyi biraz açsanız. Hemşireler kapatıyor, "hava cereyan yapar" diye. Ben o cereyanı özledim.', '* Pencereyi iki parmak aralıyorsun. İçeri kuru ot ve biraz mazot kokusu giriyor.', 'Hah. Hudut.', { etki: { iyi: 12, yakin: 2 } }], y: ['Pencereyi yine kapatmışlar. ...Siz halledersiniz.'] },
  { k: 'eve', s: 'Eve haber verelim mi?', a: ['Vermeyin. Yani verin, ama "ayağını burktu" deyin.', { s: [['Tamam, ayağını burktu.', ['Hangi ayak derseniz sol deyin. Tutarlı olalım.'], { iyi: 12, yakin: 2 }], ['Doğrusunu sen yaz, ben yollarım.', ['* Uzun süre düşünüyor.', 'Haklısınız. Annem yalanı yazıdan anlar zaten. Kalem var mı?'], { iyi: 18, yakin: 3 }]] }], y: ['Annem cevap yazmış: "Ayağın iyi olsun. Omzun da." Omzu nereden bildi?'] }
];

export function hastaKisisi(a) {
  const H = karma(sicilOf(a)), y = YATAK[Math.floor(Math.random() * YATAK.length)];
  const ana = askerKisisi(a);
  return {
    k: 'hasta:' + sicilOf(a), ad: ana.ad, perde: ana.perde * 0.94, gor: gorOf(a, H, { baslik: undefined, sargi: true, ust: '#d6d2c6' }),
    tanis: [...y.a, { s: y.s }], selam: { her: ['Yine geldiniz komutanım! Koğuşta havam oldu.', 'Bugün daha iyiyim. Kaşığı kendim tuttum.', 'Şşt, yandaki uyuyor. ...Uyumuyormuş, dinliyormuş.'] },
    olay: () => [...y.a, { s: y.s }], konular: [...YATAK_KONU, ...ana.konular.slice(-3)],
    veda: ['Hatta görüşürüz komutanım.', 'Mevzimi kimseye vermeyin.', 'Geldiğiniz için sağ olun. Tavandaki haritaya ekledim sizi.', 'Ayakta karşılayacağım sizi bir dahakine.']
  };
}

/* ------------------------------------------------------------
   Kışla: aday mülakatı
   ------------------------------------------------------------ */
const NIYE = [
  ['Neden asker olmak istiyorsun?', ['Dürüst olayım mı komutanım? İşsizdim. Sonra kasabaya uğradım, bir çocuk bana "sen de mi bizi koruyacaksın" dedi.', 'Hayır diyemedim. Yani iş aramaya gelmiştim, iş beni buldu.']],
  ['Seni buraya ne getirdi?', ['Ağabeyim bu hattaydı. O döndü, ama hâlâ geceleri kalkıp pencereye bakıyor.', 'Baktığı yeri görmek istedim. Görürsem belki ona "tamam, orası bende" diyebilirim.']],
  ['Niye bu kapıdasın?', ['Köyümüz boşaltıldı komutanım. Evi kilitledik, anahtarı bana verdiler, "en genci sensin" diye.', 'Anahtarla ne yapacağımı düşündüm. Buraya geldim.']],
  ['Ailen biliyor mu burada olduğunu?', ['Biliyor. Annem üç gün konuşmadı, dördüncü gün çantamı hazırladı. İçinde altı çift çorap var. Altı!']],
  ['Bu işten ne bekliyorsun?', ['Bir şey beklemiyorum. Beklemekten yoruldum zaten. Üç yıl sınav bekledim, bir yıl cevap bekledim. Artık bir şey yapayım istiyorum.']],
  ['Daha önce ne yaptın hayatta?', ['Güreştim, kazanamadım. Okudum, bitiremedim. Sevdim, söyleyemedim. Burada bir şeyi sonuna kadar yapacağım.']]
];
const SINAV = [
  ['Yanındaki vurulursa ne yaparsın?', ['Koşarım.', '> Sen de vurulursan?', '...Önce siper alırım. Sonra ateşle örterim. Sonra koşarım.', '> Daha iyi.']],
  ['Karanlıkta bir ses duydun. Ne yaparsın?', ['Ateş ederim.', '> Ya bizdense?', 'Parola sorarım. ...Parola neydi?', '* Arkasındaki sıradan biri fısıldıyor. Duymazdan geliyorsun.']],
  ['Emrin yanlış olduğunu düşünürsen?', ['Söylerim komutanım. Sonra yaparım. Ama önce söylerim.']],
  ['En çok neden korkarsın?', ['Yılandan. ...Gülmeyin komutanım. Düşman beni görür, saklanır; yılan umursamıyor.']],
  ['Kaç gün uykusuz kalabilirsin?', ['İkizlerim var komutanım, sekiz aylık. Uyku mu? Buraya dinlenmeye geldim.']],
  ['Tüfek tuttun mu hiç?', ['Tuttum. Dedemin çiftesi. Bir kere ateşledim, ben bir yana gittim tüfek bir yana. İkimiz de ders aldık.']]
];
export function adayKisisi(a) {
  const H = karma(sicilOf(a)), n = NIYE[H % NIYE.length], q = SINAV[Math.floor(H / 7) % SINAV.length], ana = askerKisisi(a);
  return {
    k: 'aday:' + sicilOf(a), ad: ana.ad, perde: ana.perde, gor: gorOf(a, H, { baslik: undefined }),
    tanis: [`${ana.ad}, hazır komutanım! ...Yani hazır olmaya hazır.`], selam: { her: ['Hâlâ buradayım komutanım. Sıradan ayrılmadım.', 'Karar verdiniz mi komutanım?', 'Bekliyorum. Postalımı üç kere boyadım.'] },
    konular: [{ k: 'niye', s: n[0], a: [...n[1], { etki: { yakin: 1 } }] }, { k: 'sinav', s: q[0], a: [...q[1], { etki: { yakin: 1 } }] }, ...ana.konular.filter((x) => x.k === 'memleket' || x.k === 'meslek')],
    veda: ['Ben buradayım komutanım. Bir yere gitmiyorum.', 'Beklerim komutanım. Beklemeyi de öğrenmiş olurum.']
  };
}
export const ADAY_KABUL = [
  ['Hoş geldin aslanım. Mevzin hazır.', 'Emredersiniz! ...Bağırdım mı? Bağırdım. Emredersiniz!'],
  ['Eşyanı al, hatta gidiyoruz.', 'Eşyam sırtımda komutanım. Zaten bu kadardı.'],
  ['Kabul edildin. Yanındakinden ayrılma.', '* Yutkunuyor, sonra omuzlarını dikleştiriyor.', 'Pişman olmayacaksınız.'],
  ['Bundan sonra bizdensin.', 'Bizden... Bunu anneme aynen böyle yazacağım komutanım.']
];

/** Çalışırken / yanından geçilirken ağızdan çıkan kısa sözler. */
export const EMIR_CEVAP = {
  siginak: ['Sığınağa! Anlaşıldı!', 'Çekiliyorum komutanım, arkamı kollayın.', 'İçeri giriyorum. Çay varsa ses edin.'],
  koruma: ['Gölgeniz benim komutanım.', 'Siz yürüyün, ben bakarım.', 'Arkanızdayım. İki adım.'],
  konumlan: ['Orası bende komutanım!', 'Görüldü. Tutuyorum, kimse geçemez.', 'Şu nokta mı? Tamam, kök saldım.'],
  selam: ['Emredersiniz komutanım!', 'Hazır!'],
  kaliciSelam: ['Siz bozana kadar komutanım! ...Uzun sürmez değil mi?', 'Taş kesildim komutanım.'],
  selamBoz: ['Rahat komutanım. Kolum uyuşmuştu.', 'Oh. Sağ olun komutanım.'],
  emriKaldir: ['Mevzime dönüyorum.', 'Görevime dönüyorum komutanım.', 'Anlaşıldı, eski düzen.']
};

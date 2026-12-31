/* ============================================================
   Asker.js — HATTAKİ ASKERLER

   Her askerin memleketi, mesleği, evi, eşyası ve bir huyu var.
   Sicil numarasından türetilir: aynı asker her konuşmada aynı
   hayatı anlatır, yanındaki başka bir hayatı. Havuzlar
   birbirinden bağımsız seçildiği için iki askerin aynı çıkması
   yüz binde bir ihtimaldir. Erat ağzı: kısa, çekingen, bazen
   şikâyetçi, "paşam" bol.
   ============================================================ */

const karma = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

const MEMLEKET = [
  { s: 'Memleket neresi?', a: ['Çaybükü paşam, yayla tarafı.', 'Burası çok sıcak. Bizde şimdi yağmur yağıyordur.', { s: [['Çay var mı sizde?', ['Var paşam, bahçe var. Babam tek başına topluyor bu sene.'], { yakin: 1 }], ['Alışırsın sıcağa.', ['Üç ay oldu, alışamadım.']]] }], y: ['Annem çay yollamış, size de ayırdım bir paket.', 'Bugün hava kapalı, iyi geldi.'] },
  { s: 'Nerelisin?', a: ['Kızılbağ paşam, güneyin en sıcak ilçesi.', 'Yemekler tatsız burada. Evden isot istedim, yolda.'], y: ['İsot geldi! Ama kimseye vermeyeceğim, az.', 'Çiğ köfte yapalım mı bir gün paşam?'] },
  { s: 'Memleket nere?', a: ['Gülağzı paşam. Köyden.', 'Bizde gül toplanır, sabah dörtte kalkarız. O yüzden nöbet zor gelmiyor bana.'], y: ['Babam aradı. Gül bu sene para etmemiş.', 'Evden reçel geldi, buyurun yiyin.'] },
  { s: 'Evden haber var mı?', a: ['Var paşam. Göldibi köyündenim ben, ev kalabalık, her gün biri arıyor.', 'Ablamın düğünü var ay sonu. İzin istedim, belli değil daha.', { s: [['İznine ben bakarım.', ['Ciddi misiniz paşam? Çok sevinirim.'], { yakin: 3 }], ['Bu ara izin zor.', ['Biliyorum paşam. Olsun.'], { yakin: 1 }]] }], y: ['Düğünün videosunu yolladılar. Babam oynuyor, ilk defa gördüm.', 'Ablamlar iyiymiş paşam.'] },
  { s: 'Hangi şehirden geldin?', a: ['Mavikıyı paşam.', 'Arkadaşlar dalga geçiyor "sahil çocuğu" diye. Geçsinler, en iyi atışı ben yaptım.'], y: ['Deniz kokusu geliyor bazen bana. Yok tabii öyle bir şey.', 'Mavikıyılı bir arkadaş daha geldi, sevindim.'] },
  { s: 'Memleketin neresi senin?', a: ['Akdoruk paşam. Altı ay kar kalkmaz.', 'Kimse üşüdüğünü söylemesin bana, gülerim.'], y: ['Bugün biraz serindi paşam. Bana göre yani normaldi.', 'Evden peynir geldi, gelin yiyelim.'] },
  { s: 'Köyden mi geldin?', a: ['Evet paşam, Akova\'dan. Pamuk ekiyoruz, bir de mısır.', 'Buranın toprağı güzel. Boş duruyor yazık.'], y: ['Şuraya mısır diktim, siperin arkasına. Basmasınlar diye taş koydum.', 'Mısır çıktı paşam!'] },
  { s: 'Sen nerelisin?', a: ['Başkentten paşam, Altınkor\'dan. Limanın arka mahallesi.', 'İlk gece uyuyamadım. Çok sessizdi. Araba sesi yok, bir şey yok.'], y: ['Mahalleden arkadaşlar aradı, maçı anlattılar.', 'Köfte ekmek çekiyor canım paşam.'] },
  { s: 'Hemşerin var mı burada?', a: ['Yok paşam. Yelkenlikaya\'danım, bir ben varım.', 'Babam balıkçı. Bu mevsim denizde olur, telefon çekmez.'], y: ['Babam aradı sonunda. Balık bolmuş bu sene.', 'Dün balık çıktı karavanada. Konserve ama olsun.'] },
  { s: 'Nereden geldin?', a: ['Taşhan paşam.', 'Şu duvarı ben ördüm, gördünüz mü? Dedem taş ustasıydı, ondan öğrendim.', { s: [['Güzel örmüşsün.', ['Sağ olun paşam. Bir tane daha yapacağım şuraya.'], { yakin: 2 }], ['Biraz daha yükselt.', ['Taş lazım. Akşam toplarım.'], { yakin: 1 }]] }], y: ['Duvarı yükselttim paşam.', 'Taş bitti, çuval doldurdum mecbur.'] }
];

const MESLEK = [
  { s: 'Askerden önce ne iş yapıyordun?', a: ['Pastanede çalışıyordum paşam.', 'Mutfağa verseler olurdu ama nişancısın dediler, buraya geldim.'], y: ['Fırıncı Bekir\'le konuştum, izinliyken yardıma gideceğim.'] },
  { s: 'Mesleğin ne?', a: ['Şoförüm paşam. Belediye otobüsü.', 'Araç lazım olursa söyleyin, hepsini kullanırım.'], y: ['Bakım ekibi bir kamyonu verdi, çalıştırdım. Çok mutlu oldum.'] },
  { s: 'Sivilde ne yapıyordun?', a: ['Müzik öğretmeniydim paşam. Atanamadım, buraya geldim.', 'Kulağım iyidir. Karşıdaki makineli geçen haftaki değil, sesi başka.', { s: [['Emin misin?', ['Eminim paşam. Bu daha hızlı atıyor.'], { yakin: 2 }], ['Bir şey çalsana akşam.', ['Bağlama bulursak çalarım.'], { yakin: 1 }]] }], y: ['Bağlama bulduk! Bir teli yok ama idare ediyor.', 'Dün akşam söyledik biraz. Yukarıdan kızdılar.'] },
  { s: 'Elin yatkın, usta mısın?', a: ['Saat tamircisiyim paşam.', 'Herkesin saatini ben yapıyorum burada. Sizinki de bozulursa getirin.'], y: ['Dört saat tamir ettim bu hafta.', 'Pil kalmadı paşam, ikmalden istesek.'] },
  { s: 'Okuyor musun?', a: ['Mimarlık okuyordum paşam, üçüncü sınıf. Dondurdum.', 'Bitince döneceğim. Hoca "gel" dedi, yer ayırmış.'], y: ['Sığınağın planını çizdim, sıkılmayayım diye.', 'Kitap yollamışlar, okuyorum.'] },
  { s: 'Bu nasır nereden?', a: ['Madende çalışıyordum paşam. Karaocak\'ta.', 'Sığınak dar diyorlar ya, bana rahat geliyor.'], y: ['Kazma işi varsa bana verin paşam, alışığım.'] },
  { s: 'Ne iş yapardın?', a: ['Veteriner teknikeriyim paşam.', 'Çobanın köpeğine baktım geçen, ayağına diken batmıştı.'], y: ['Köpek iyileşmiş. Beni görünce geliyor.', 'Sıhhiyeye yardım ediyorum bazen. Sarmak aynı şey.'] },
  { s: 'Daha önce çalıştın mı bir yerde?', a: ['Gazetede çalıştım paşam, düzeltmendim. Yanlış yazıları buluyordum.', 'Şimdi de emirlerdeki yanlışları görüyorum, söylemiyorum tabii.'], y: ['Dünkü emirde iki yanlış vardı.', 'Karşıdaki çalı kaymış gibi geldi bana. Bakar mısınız?'] },
  { s: 'Sivil hayatta ne yapıyordun?', a: ['Garsondum. Mavikıyı\'da, otelde.', 'Dört dil biliyorum azar azar. "Hoş geldiniz, içecek ne alırsınız" kadar.'], y: ['Karavanayı ben dağıttım bugün. Kimse beklemedi.', 'Otel yazın yine çağırıyor.'] },
  { s: 'Buradan önce ne yapıyordun?', a: ['Balon uçuruyordum paşam. Peri Vadisi\'nde.', 'Rüzgârı iyi bilirim. Bugün batıdan esiyor, sis atarsanız bize gelir.', { s: [['İyi ki söyledin.', ['Bir işe yarasın paşam.'], { yakin: 2 }], ['Hiç düşen oldu mu?', ['Benimkinden olmadı. Tahtaya vuralım.'], { yakin: 1 }]] }], y: ['Rüzgâr döndü paşam, doğudan artık.'] },
  { s: 'Şu ağı kim gerdi?', a: ['Ben gerdim paşam. Çadırcıydım, branda işi yapardım.'], y: ['Ağı yeniledim. Uzaktan baktım, belli olmuyor.', 'Halat eskidi, yenisi lazım.'] },
  { s: 'Bilgisayardan anlar mısın?', a: ['Anlarım paşam, yazılımcıyım.', 'Kamera sistemi donuyor ya, bir bakayım dedim, elletmediler.', { s: [['Söylerim, baksınlar sana göstersinler.', ['Sağ olun. On dakikalık iş bence.'], { yakin: 2 }], ['Onu istihbarat hallediyor.', ['Halledememişler ama paşam.']]] }], y: ['Kameralara baktım. Kablo gevşekmiş.', 'Oyun yapıyorum boş vakitlerde, defterde.'] }
];

const EV = [
  { s: 'Evde bekleyen var mı?', a: ['Kızım var paşam, Defne. Dört yaşında.', 'Telefonda konuşmuyor, sadece nefes alıyor. "Baba" deyince kapatıyor.', { s: [['Alışır, konuşur.', ['İnşallah paşam.'], { yakin: 2 }], ['Fotoğrafı var mı?', ['Var, bakın. Bu geçen yaz.'], { yakin: 3 }]] }], y: ['Dün konuştu paşam! "Baba gel" dedi.', 'Dişi çıkmış, onu gösterdi.'] },
  { s: 'Mektup geliyor mu?', a: ['Geliyor paşam. Annem yazıyor, dört sayfa. Çoğu komşular.', 'Babam da en alta "kendine iyi bak" yazıyor. O kadar.'], y: ['Yeni mektup geldi. Komşu taşınmış.', 'Cevap yazamadım daha. Ne yazayım paşam, bir şey olmuyor ki desem, oluyor.'] },
  { s: 'Evli misin?', a: ['Nişanlıyım paşam. Dört sene oldu.', 'Kızın babası sinirlenmeye başladı. Haklı adam.', { s: [['Dönünce hemen evlen.', ['Öyle dedim ben de. Bu sefer gerçekten.'], { yakin: 3 }], ['Kız ne diyor?', ['"Sen bir gel de" diyor.'], { yakin: 2 }]] }], y: ['Salonu tutmuşlar paşam. Haziranda.', 'Davetiyeyi ben seçemedim, o seçti.'] },
  { s: 'Kardeşin var mı?', a: ['İkizim var, o da asker. Deniz kuvvetlerinde.', 'Annem ikimizi birden yolladı. Zor tabii.'], y: ['İkizim aradı, deniz tutuyormuş. Çok güldüm.'] },
  { s: 'Çocukken neredeydin?', a: ['Yurtta büyüdüm paşam.', 'O yüzden kalabalık koğuş bana normal. Tek başına uyuyamıyorum zaten.', { s: [['Burası da evin sayılır.', ['Öyle valla paşam.'], { yakin: 3 }], ['Arayan soran var mı?', ['Yurttan bir abi var, arıyor sağ olsun.'], { yakin: 2 }]] }], y: ['Yurttaki abi koli yollamış. İçinde çorap var, bir de sakız.'] },
  { s: 'Kimi özledin en çok?', a: ['Eşimi paşam. Bir de kediyi.', 'Kedi benim ceketin üstünde yatıyormuş.'], y: ['Eşim kedinin videosunu yolladı.', 'Kedi hastalanmış, aklım onda.'] },
  { s: 'Ailen ne dedi buraya gelince?', a: ['Babam bir şey demedi, emekli asker kendisi. Annem ağladı.', 'Şimdi her akşam yedide arıyorum. Aramazsam merak ediyor.'], y: ['Dün arayamadım, baskın vardı. Annem on iki kere aramış.', 'Aradım bugün, sesi iyiydi.'] },
  { s: 'Baba oluyormuşsun?', a: ['Evet paşam! Üç ay kaldı.', 'İsim bulamadık daha. Ben Deniz diyorum, hanım Umut diyor.', { s: [['Deniz güzel.', ['Dimi! Söyleyeceğim, "komutan da öyle dedi" diyeceğim.'], { yakin: 2 }], ['Umut daha güzel.', ['Siz de mi paşam...'], { yakin: 2 }], ['Sağlıkla gelsin de.', ['Âmin paşam.'], { yakin: 2 }]] }], y: ['Erkekmiş paşam!', 'İzin çıkarsa doğuma yetişirim belki.'] }
];

const UGUR = [
  { s: 'Kaskındaki ne o?', a: ['Düğme paşam. Abimindi. O da askerlik yaptı burada, sağ salim döndü.', 'Uğur diye taktım işte.'], y: ['Düğme düştü geçen, yarım saat aradım. Buldum.'] },
  { s: 'Boynunda ne var?', a: ['Anahtar paşam. Evin anahtarı.', 'Ev yıkıldı depremde. Anahtar kaldı bende, atamadım.', { s: [['Başın sağ olsun.', ['Sağ olun paşam. Bizimkiler çıktı, şükür.'], { yakin: 3 }], ['İyi yapmışsın.', ['Alışkanlık oldu, çıkarmıyorum.'], { yakin: 2 }]] }], y: ['Yeni ev yapılıyormuş. Temeli atmışlar.'] },
  { s: 'Uğurun var mı?', a: ['Önce sol çorabı giyerim paşam. Bir gün sağı giydim, matara delindi.', 'Saçma, biliyorum.'], y: ['Bugün de önce sol.', 'Çavuş da başladı, çaktırmadan yapıyor.'] },
  { s: 'Cebindeki ne, ses çıkarıyor?', a: ['Misket paşam. Çocukluktan.', 'Emir var ya kasabada, onunla oynadık geçen gün. Yendi beni.'], y: ['Misketimi Emir aldı. Rövanş var cumaya.'] },
  { s: 'Ne yazıyorsun deftere?', a: ['Kuşları yazıyorum paşam. Gördüklerimi.', 'Kuşlar bir anda kalkarsa altından biri geçiyor demek. Ona da bakıyorum yani.', { s: [['Akıllıca.', ['Dedem avcıydı, ondan.'], { yakin: 2 }], ['Kaç tane oldu?', ['Otuz bir.'], { yakin: 1 }]] }], y: ['Otuz iki oldu. İbibik gördüm.', 'Karşı sırttan keklikler kalktı sabah. Dikkat edelim.'] },
  { s: 'Tüfeğine ne yazdın?', a: ['"Hanife". Anneannemin adı paşam.', 'Yazmak yasak mıydı?', { s: [['Yok, kalsın.', ['Sağ olun paşam.'], { yakin: 2 }], ['Denetim gelirse silersin.', ['Tebeşirle yazdım zaten, çıkıyor.'], { yakin: 1 }]] }], y: ['Bugün hiç tutukluk yapmadı.', 'Yağladım, temizledim, hazır.'] },
  { s: 'O fotoğraf kimin?', a: ['Bilmiyorum paşam. İkinci el cüzdan aldım, içinden çıktı.', 'Atamadım. Duruyor işte.'], y: ['Çocuklar adını Nihat koydu. "Nihat Amca" diyorlar.'] },
  { s: 'Hep burada mı oturuyorsun?', a: ['Evet paşam. Yerim burası. Taş rahat, sırtım da duvarda.'], y: ['Biri yerime oturmuş bugün. Kalkmasını bekledim.', 'Altına minder koydum, daha iyi oldu.'] }
];

const HUY = [
  { s: 'Nöbette ne düşünüyorsun?', a: ['Yemek paşam. Annemin mantısını.', 'Sonra daha çok acıkıyorum, kötü oluyor.'], y: ['Dün karnıyarık düşündüm. Sabaha kadar.', 'Bugün gerçekten açım paşam.'] },
  { s: 'Korkuyor musun?', a: ['Korkuyorum paşam, yalan yok.', 'Ama başlayınca geçiyor. Beklerken kötü asıl.', { s: [['Ben de korkuyorum.', ['Gerçekten mi? İyi geldi bunu duymak.'], { yakin: 3 }], ['Yanındakine yakın dur.', ['Öyle yapıyorum paşam.'], { yakin: 2 }]] }], y: ['Bugün daha iyiyim.', 'Geçen baskında elim titremedi hiç.'] },
  { s: 'Karşıdakileri görüyor musun?', a: ['Görüyorum bazen. Biri var, hep öksürüyor. Gece sesi geliyor.', 'İki yüz metre falan. Sağdaki çıkıntının orada.', { s: [['Orayı not et.', ['Ettim paşam, çavuşa da söyledim.'], { yakin: 2 }], ['Seni görmesinler.', ['Kafamı çıkarmıyorum paşam.'], { yakin: 1 }]] }], y: ['Öksüren yok bu ara. Değiştiler herhâlde.', 'Dün iki kişiydi orada.'] },
  { s: 'Arkadaşlarla aran nasıl?', a: ['İyi paşam. Yanımdaki çok horluyor bir tek.', 'Kalkıp dürtüyorum, susuyor. Beş dakika sonra yine.'], y: ['Horlayan izne gitti. Rahat uyudum.', 'Geri geldi paşam...'] },
  { s: 'Boş kalınca ne yapıyorsunuz?', a: ['Satranç oynuyoruz paşam. Bir taş eksik, yerine mermi koyduk.', 'Boş kovan yani.'], y: ['Turnuva yaptık. Sıhhiye kazandı yine.', 'Kart da var ama çavuş kızıyor.'] },
  { s: 'Dönünce ilk ne yapacaksın?', a: ['Banyo paşam. Bir saat çıkmayacağım.', 'Sonra uyurum. İki gün falan.'], y: ['Duş çalıştı bugün, sıcak su bile vardı!', 'Terhise kırk gün kaldı paşam. Sayıyorum.'] },
  { s: 'Burada en iyi günün hangisiydi?', a: ['Kar yağdığında. Kartopu oynadık, çavuş da oynadı.', 'O gün hiç ses gelmedi karşıdan da.'], y: ['Yine yağsa paşam.'] },
  { s: 'Türkü biliyor musun?', a: ['Biliyorum da sesim kötü paşam. Telsize basılı kalmış bir gün, herkes duymuş.'], y: ['Yine söylettiler dün akşam.', 'Telsize dikkat ediyorum artık.'] },
  { s: 'Yemekler nasıl?', a: ['Doğrusunu mu söyleyeyim paşam? Altı gündür kuru fasulye.', { s: [['Konuşurum aşçıyla.', ['Çok sevinir herkes paşam.'], { yakin: 2 }], ['Ben de onu yiyorum.', ['Biliyorum paşam, ondan bir şey demedim.'], { yakin: 1 }]] }], y: ['Bugün tavuk vardı! İki kere aldım.', 'Yine fasulye paşam.'] }
];

const RUTBELI = [
  { s: 'Çocukların durumu nasıl?', a: ['Yorgunlar paşam. İki kişi hasta, ateşleri var, sığınağa yolladım.', 'Gerisi iyi. Mermi de yeter şimdilik.'], y: ['Hastalar düzeldi paşam.', 'İki kişi izne gitti, yerleri boş.'] },
  { s: 'En zayıf yerimiz neresi?', a: ['Sağ taraf paşam, duvarın bittiği yer. Oraya iki kişi koydum ama tel de çekmek lazım.', { s: [['Tel çektireyim.', ['Çok iyi olur paşam.'], { yakin: 2 }], ['İkisi yeter mi?', ['Gündüz yeter. Gece dört olsa iyi.'], { yakin: 1 }]] }], y: ['Teli çektik paşam.', 'Sağ taraf iyi. Şimdi solu düşünüyorum.'] },
  { s: 'Kaç senedir bu iştesin?', a: ['On bir sene paşam. Yedisi hudut.', 'Hanım "geri hizmete geç" diyor. Bakalım.'], y: ['Dilekçeyi yazdım. Vermedim daha.'] }
];

const SELAM = {
  sabah: ['Günaydın paşam.', 'Günaydın paşam, gece sakindi.', 'Paşam. Çay var, ister misiniz?'],
  gun: ['Buyurun paşam.', 'Paşam.', 'Hoş geldiniz paşam. Eğilin biraz, orası açık.', 'Emredin paşam.'],
  aksam: ['İyi akşamlar paşam.', 'Paşam, nöbeti yeni devraldım.', 'Hava karardı, dikkat ediyoruz.'],
  gece: ['Kim o? ...Paşam, pardon.', 'Paşam. Uyumuyorum, vallahi.', 'Sessiz bu gece paşam.']
};
const SELAM_YAKIN = ['Paşam, hoş geldiniz. Gelin oturun.'];
const VEDA = ['Sağ olun paşam.', 'Emredersiniz paşam.', 'Dikkat edin paşam.', 'Buradayım ben paşam.', 'Kolay gelsin paşam.', 'Yine gelin paşam.'];

const TANIS = [
  (a) => [`${a.tamAd ?? a.ad}, emredin paşam!`, { s: [['Rahat, konuşmaya geldim.', ['Peki paşam. Ne konuşacağız?'], { yakin: 1 }], ['Adını öğreneyim dedim.', ['Sağ olun paşam.'], { yakin: 1 }]] }],
  () => ['Paşam? Bir şey mi yaptım?', { s: [['Yok, hâlini sormaya geldim.', ['Oh. İyiyim paşam, sağ olun.'], { yakin: 2 }], ['Yok bir şey. Nasılsın?', ['İyiyim paşam.'], { yakin: 1 }]] }],
  () => ['Paşam hoş geldiniz. Burası biraz dağınık, kusura bakmayın.', { s: [['Önemli değil.', ['Toplarım hemen.'], { yakin: 1 }], ['Topla ama bir ara.', ['Emredersiniz paşam.'], { yakin: 1 }]] }],
  (a) => [`Ben ${a.ad ?? 'asker'} paşam. Yeni geldim, üç hafta oldu.`, { s: [['Alıştın mı?', ['Alışıyorum. Geceler zor biraz.'], { yakin: 2 }], ['Hoş geldin.', ['Hoş bulduk paşam.'], { yakin: 1 }]] }],
  () => ['Paşam, bir saniye, tüfeği toplayayım.', '* Aceleyle parçaları birleştiriyor.', { s: [['Acele etme.', ['Bitti bitti. Buyurun paşam.'], { yakin: 2 }], ['Temizliği sırayla yapın.', ['Öyle yapıyoruz paşam, sıra bendeydi.'], { yakin: 1 }]] }]
];

const olay = (c, h) => {
  const L = [];
  if (c.isgal === 'bos') L.push('Paşam kasabaya girmişler. Halk içeride, sığınakta. Çıkaralım şunları.'); else if (c.isgal === 'rehine') L.push('Paşam kasabayı almışlar! Gidelim mi, ne yapalım?', 'Paşam benim nişanlım kasabada. Ne olur bir şey yapalım.');
  else if (c.bayrakYok) L.push('Paşam bayrak... Bakamıyorum oraya.', 'Bayrağı geri alalım paşam. Ben gelirim.');
  if (c.sivilSehit?.length) L.push('Kasabadakileri duydum paşam. Yetişemedik.');
  if (c.can < 50) L.push('Paşam yaralısınız! Sıhhiyeyi çağırayım mı?', 'Kolunuz kanıyor paşam.');
  if (c.baskin) L.push('Paşam siper alın, geliyorlar!', 'Şu an pek konuşamayacağım paşam, sağı tutuyorum.');
  if (c.kayip > 1) L.push('Bugün kayıp verdik paşam. Moralim bozuk.', 'Yan yatak boş kaldı paşam.');
  if (c.kill > 30) L.push('Paşam gördüm sizi, iyi atıştı.');
  if (c.atomHazir) L.push('Paşam o rampadaki şey gerçek mi? Atılmayacak değil mi?');
  if (h.yakin > 5) L.push('Siz gelince iyi oluyor paşam. Öyle söylüyorlar yani, ben de öyle diyorum.');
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
  { a: ['Paşam! Kalkamıyorum, kusura bakmayın.'], s: [['Yat yat, kalkma.', ['Sağ olun paşam. Bacak biraz kötü.'], { iyi: 14, yakin: 2 }], ['Yerin duruyor, merak etme.', ['Kimseye vermeyin paşam, geleceğim.'], { iyi: 10, yakin: 1 }]] },
  { a: ['Paşam hoş geldiniz. Bacaktan vuruldum. Çıkardılar ama ağrıyor.'], s: [['Geçer, sıkma canını.', ['Geçsin de. Çok sıkıldım burada.'], { iyi: 14, yakin: 2 }], ['Doktora söyleyeyim, ağrı kesici versin.', ['Vallahi çok iyi olur.'], { iyi: 16, yakin: 2 }]] },
  { a: ['Paşam, yanımdaki arkadaş nasıl? Kimse bir şey söylemiyor bana.'], s: [['İyi, merak etme.', ['Oh. Şükür. Gece uyuyamadım.'], { iyi: 20, yakin: 3 }], ['Öğrenip söyleyeceğim.', ['Kötüyse de söyleyin ama.'], { iyi: 12, yakin: 3 }]] },
  { a: ['Perihan Hemşire çok kızıyor bana. Ayağa kalktım diye.'], s: [['Kalkma sen de.', ['Tuvalete gittim paşam ya!'], { iyi: 14, yakin: 1 }], ['Sözünü dinle, iyileşirsin.', ['Tamam paşam, dinliyorum.'], { iyi: 12, yakin: 2 }]] },
  { a: ['Bunu çıkardılar paşam, bakın. Mermi. Verdiler bana.'], s: [['Sakla, anlatırsın.', ['Anneme göstermem ama.'], { iyi: 16, yakin: 2 }], ['At gitsin.', ['Atayım mı? ...Atayım, haklısınız.'], { iyi: 18, yakin: 2 }]] },
  { a: ['Geceleri sıçrayarak uyanıyorum paşam. Hâlâ siperdeyim sanıyorum.'], s: [['Normal bu. Geçer.', ['Geçer mi? İnşallah.'], { iyi: 18, yakin: 3 }], ['Biraz oturayım yanında.', ['* Bir şey konuşmuyorsunuz. Birkaç dakika sonra gözleri kapanıyor.', 'Sağ olun paşam.'], { iyi: 20, yakin: 4 }]] },
  { a: ['Doktor "iki santim yanından geçmiş" dedi. Şanslıymışım.'], s: [['Şanslısın valla.', ['Kadayıf dağıtacağım çıkınca.'], { iyi: 12, yakin: 1 }], ['Bir dahakine eğil.', ['Eğilmiştim paşam!'], { iyi: 16, yakin: 3 }]] },
  { a: ['Ne zaman çıkacağım paşam? Her gün "yarın" diyorlar.'], s: [['İyileşince çıkarsın, acele etme.', ['Arkadaşlar orada, ben burada yatıyorum. Olmuyor.'], { iyi: 15, yakin: 3 }], ['Konuşurum doktorla.', ['Konuşun paşam, ne olur.'], { iyi: 14, yakin: 1 }]] }
];
const YATAK_KONU = [
  { k: 'nasil', s: 'Nasıl oldu, hatırlıyor musun?', a: ['Pek hatırlamıyorum. Yer değiştiriyordum, bir ses geldi, düştüm.', 'Biri beni çekti sürükleye sürükleye. Kim olduğunu sonra öğrendim.'], y: ['Beni taşıyan arkadaş geldi bugün. "Çok ağırsın" dedi.'] },
  { k: 'ihtiyac', s: 'Bir şey lazım mı?', a: ['Telefon paşam. Şarjım bitti, annem merak eder.', '* Şarj aletini bulup veriyorsun.', 'Sağ olun paşam, çok sağ olun.', { etki: { iyi: 12, yakin: 2 } }], y: ['Yok paşam, sağ olun. Uğradınız yeter.'] },
  { k: 'eve', s: 'Eve haber verildi mi?', a: ['Söylemeyin paşam. Ayağını burktu deyin.', { s: [['Tamam, öyle diyelim.', ['Sağ olun. Annem kalpten gider yoksa.'], { iyi: 12, yakin: 2 }], ['Sen kendin söyle, daha iyi.', ['...Haklısınız. Akşam ararım.'], { iyi: 18, yakin: 3 }]] }], y: ['Annemle konuştum. Ağladı biraz ama iyi.'] }
];

export function hastaKisisi(a) {
  const H = karma(sicilOf(a)), y = YATAK[Math.floor(Math.random() * YATAK.length)];
  const ana = askerKisisi(a);
  return {
    k: 'hasta:' + sicilOf(a), ad: ana.ad, perde: ana.perde * 0.94, gor: gorOf(a, H, { baslik: undefined, sargi: true, ust: '#d6d2c6' }),
    tanis: [...y.a, { s: y.s }], selam: { her: ['Yine geldiniz paşam, sağ olun.', 'Bugün daha iyiyim paşam.', 'Paşam hoş geldiniz.'] },
    olay: () => [...y.a, { s: y.s }], konular: [...YATAK_KONU, ...ana.konular.slice(-3)],
    veda: ['Hatta görüşürüz paşam.', 'Sağ olun geldiğiniz için.', 'Çocuklara selam söyleyin.']
  };
}

/* ------------------------------------------------------------
   Kışla: aday mülakatı
   ------------------------------------------------------------ */
const NIYE = [
  ['Neden asker olmak istiyorsun?', ['İş bulamadım paşam, doğrusu bu. Sonra düşündüm, burada bir işe yararım dedim.']],
  ['Seni buraya ne getirdi?', ['Abim buradaydı paşam. O döndü, ben geldim.']],
  ['Niye geldin?', ['Köyü boşalttılar paşam. Boş boş oturmaktansa geldim.']],
  ['Ailen biliyor mu?', ['Biliyor. Annem üç gün konuşmadı, sonra çantamı hazırladı.']],
  ['Emin misin?', ['Eminim paşam. Üç kere geri çevirdiler, dördüncüsü bu.']],
  ['Daha önce ne yaptın?', ['Okulu bıraktım, güreştim biraz, sonra inşaat. Burada kalmak istiyorum.']]
];
const SINAV = [
  ['Yanındaki vurulursa ne yaparsın?', ['Koşarım paşam.', '> Önce siper al, sonra koş.', 'Tamam. Önce siper.']],
  ['Karanlıkta ses duydun. Ne yaparsın?', ['Dur derim, parola sorarım.', '> Cevap gelmezse?', 'Yanımdakine haber veririm, sonra ateş ederim.']],
  ['Emir yanlış gelirse?', ['Sorarım paşam. Yine aynı şeyi derlerse yaparım.']],
  ['En çok neden korkarsın?', ['Yılandan paşam. Gülmeyin.']],
  ['Uykusuz kalabilir misin?', ['İki çocuğum var paşam, alışığım.']],
  ['Tüfek kullandın mı?', ['Dedemin av tüfeği vardı. Omzumu çürüttü ama öğrendim.']]
];
export function adayKisisi(a) {
  const H = karma(sicilOf(a)), n = NIYE[H % NIYE.length], q = SINAV[Math.floor(H / 7) % SINAV.length], ana = askerKisisi(a);
  return {
    k: 'aday:' + sicilOf(a), ad: ana.ad, perde: ana.perde, gor: gorOf(a, H, { baslik: undefined }),
    tanis: [`${ana.ad} paşam. Hazırım.`], selam: { her: ['Paşam, bekliyorum hâlâ.', 'Karar verdiniz mi paşam?', 'Buyurun paşam.'] },
    konular: [{ k: 'niye', s: n[0], a: [...n[1], { etki: { yakin: 1 } }] }, { k: 'sinav', s: q[0], a: [...q[1], { etki: { yakin: 1 } }] }, ...ana.konular.filter((x) => x.k === 'memleket' || x.k === 'meslek')],
    veda: ['Buradayım paşam.', 'Beklerim paşam.']
  };
}
export const ADAY_KABUL = [
  ['Tamam, geliyorsun. Eşyanı al.', 'Emredersiniz paşam! Hemen!'],
  ['Hoş geldin. Hatta gidiyoruz.', 'Sağ olun paşam. Eşyam hazır zaten.'],
  ['Kabul edildin. Yanındakinden ayrılma.', 'Ayrılmam paşam. Sağ olun.'],
  ['Oldu, bizdensin artık.', 'Sağ olun paşam. Annemi arayabilir miyim önce?']
];

/** Emir alınca ağızdan çıkan kısa sözler. */
export const EMIR_CEVAP = {
  siginak: ['Sığınağa, anlaşıldı!', 'Çekiliyorum paşam.', 'Tamam, içerideyim.'],
  koruma: ['Arkanızdayım paşam.', 'Yanınızdayım.', 'Tamam, ayrılmam.'],
  konumlan: ['Tamam paşam, orası bende.', 'Gördüm, gidiyorum.', 'Anlaşıldı, orayı tutuyorum.'],
  selam: ['Emredersiniz paşam!', 'Paşam!'],
  kaliciSelam: ['Emredersiniz paşam. Ne kadar duracağım?', 'Emredersiniz!'],
  selamBoz: ['Sağ olun paşam, kolum uyuşmuştu.', 'Sağ olun paşam.'],
  emriKaldir: ['Yerime dönüyorum paşam.', 'Anlaşıldı paşam.', 'Tamam, dönüyorum.']
};

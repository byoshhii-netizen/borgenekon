/* ============================================================
   AjanSozleri.js — İÇERİDEKİ YABANCI

   Düz veridir; işleten modes/Ajanlar.js'tir.
     MEMLEKET   künyede yazan yerler ve oraya dair doğru bilgiler
     YANLIS     ajanın aynı yer için söylediği, tutmayan söz
     IZ         davranışta açık veren anlar
     SORGU      sorguda verilen cevaplar
     DARBE      başa geçme senaryoları
     DUZEN      başa geçtikten sonra olanlar (iyi / kötü yüz)
     SERVIS     istihbarat servisinin anlattıkları
   ============================================================ */
/** [yer, doğru söz, yanlış söz] */
export const MEMLEKET = [
  ['Közlüpınar', 'Bizim Közlüpınar\'da pazar salı kurulur paşam. Bugün salı, anam tezgâh başındadır.', 'Bizim Közlüpınar\'da pazar cuma kurulur paşam. Kalabalık olur.'],
  ['Taşhisar', 'Taşhisar\'ın suyu kireçlidir paşam, çaydanlık bir ayda beyazlar.', 'Taşhisar\'ın suyu pamuk gibidir paşam, çaydanlık yıllarca tertemiz kalır.'],
  ['Kızılova', 'Kızılova\'da tren düdüğüyle uyanırdık paşam. İstasyon evin dibindeydi.', 'Kızılova sessizdir paşam. Orada tren falan geçmez.'],
  ['Söğütdere', 'Söğütdere\'de dere yazın kurur paşam, çocuklar yatağında top oynar.', 'Söğütdere\'de yazın dereye girerdik paşam, boyumuzu aşardı.'],
  ['Akçakavak', 'Akçakavak\'ta kavak kalmadı paşam, hepsini kestiler. Adı kaldı.', 'Akçakavak\'ın kavakları meşhurdur paşam, gölgesinde otururduk.'],
  ['Demirkapı', 'Demirkapı\'da düğün üç gün sürer paşam, üçüncü gün güreş tutulur.', 'Demirkapı\'da düğün bir akşam sürer paşam, herkes erken dağılır.'],
  ['Yassıtepe', 'Yassıtepe\'nin rüzgârı adamı devirir paşam. Çatıların üstünde taş vardır.', 'Yassıtepe\'de yaprak kıpırdamaz paşam, çukurda kalır.'],
  ['Suluova', 'Suluova\'nın pirinci iri olur paşam, çuvalı sırtımda taşıdım.', 'Suluova\'da tarla olmaz paşam, kayalıktır oralar.'],
  ['Eskihan', 'Eskihan\'da bir okul vardı paşam, tek sınıf. Öğretmen Nuri Bey\'di.', 'Eskihan\'da üç okul vardı paşam, ben ortancasına gittim.'],
  ['Karacaören', 'Karacaören\'in balı acımsıdır paşam, kestane balı.', 'Karacaören\'de arıcılık yapılmaz paşam, hava sert.']
];
/** Barajın altında kalan köy: künyede bu yazıyorsa kâğıt sahtedir. */
export const BATIK = ['Aşağıgöl', 'Yukarıgöl', 'Bentbaşı'];

export const IZ = {
  gece: ['Karanlıkta bir yerden kısa, kesik bir telsiz sesi geldi.', 'Birisi bir kibrit çaktı, iki kere söndürdü, bir kere daha çaktı.', 'Nöbet yerlerinden birinde bir an ışık yanıp söndü.'],
  dil: ['Saat kaç paşam? … Ha, sizde saat bir geri tabii. Yani… benim saatim geri kalmış.', 'Bizim orada bu dağa Veltik derler paşam. Yani… haritada öyle okumuştum bir yerde.', 'Hava soğudu paşam. Nehir donmuştur şimdi. Hangi nehir? Şey… televizyonda görmüştüm.', 'Sayın Mareşal… Yani paşam! Dil sürçmesi, affedin.', 'Ekmeği neden bıçakla kesiyorsunuz burada? … Yani kesiyoruz, alışkanlık işte.'],
  dilKas: ['Bu soğukta nasıl yaşanır paşam? … Yani bugün soğuk.', 'Çayı şekersiz mi içerler burada? … İçeriz. Evet, içeriz.', 'Kum fırtınası geliyor… Toz yani paşam, toz.', 'Batıya mı gidiyorsunuz paşam? Kaçak yoldan gitmeyin, o yol… Tehlikelidir diye duydum.'],
  merak: ['Paşam, bu gece karargâhta kim nöbetçi, sorabilir miyim?', 'Füze üssünün anahtarı hâlâ generalde mi duruyor paşam?', 'Paşam, yarın sınıra gidecek misiniz? Tek başınıza mı?', 'Sığınağın ikinci çıkışı nereye açılıyordu paşam, unuttum.', 'Mayın tarlasının haritası kimde paşam? Merak ettim.']
};
/** Masum askerin de sorduğu sıradan sorular: merak tek başına suç değildir. */
export const MASUM_MERAK = ['Paşam, izinler ne zaman açılır acaba?', 'Yarın yemekte ne var biliyor musunuz paşam?', 'Paşam, sizin de ayaklarınız üşüyor mu geceleri?', 'Füze atılırken uzaktan izleyebilir miyiz paşam?', 'Karargâhın arkasındaki kedi doğurmuş paşam, haberiniz var mı?', 'Paşam, sınırın ötesinde de ay böyle mi görünür?', 'Bu gece nöbet kimde paşam? Bende değildir inşallah.'];

export const SORGU = {
  ajan: ['Ben mi? Paşam, dört yıldır yanınızdayım. Kim ne dediyse yalan söylemiş. (Cevabı çok hazır geldi.)', 'Sorun paşam, ne isterseniz cevap veririm. (Gözünü hiç kırpmıyor.)', 'Künyem elinizde paşam. Orada ne yazıyorsa odur. (Künyesine bakmadan söyledi.)', 'Annemin adı… Ayşe paşam. Evet, Ayşe. (Bir an durdu.)', 'Gülünç bu paşam. (Gülüyor ama elleri cebinde.)'],
  masum: ['Paşam, ben size ne yaptım? (Gözleri doldu.)', 'Ne sorgusu paşam? Ben tuvaletten geliyorum!', 'Anamın adı Hatice, babamın Recep, köpeğin Karabaş. Başka ne sorun paşam?', 'Paşam, kim söyledi? Mutfaktaki Osman\'sa ona borcum var, ondandır.', 'Vallahi ben yapmadım! … Ne olmuş ki paşam?', 'Paşam, üzüldüm şimdi. Oturup konuşsaydınız anlatırdım.'],
  cozuldu: ['(Uzun bir sessizlik.) … Ne zaman anladınız?', 'Anamı öldürecekler paşam. Konuşursam anamı öldürecekler.', 'Adım o değil. Yıllardır kimse gerçek adımı sormadı.']
};

/* sart(g): g = {itibar, gun, ajan, guc, baris, savasta}. tutum: halka nasıl davranacakları. isaret: öncesinde duyulanlar. */
export const DARBE = [
  { k: 'yemek', tutum: 'kotu', isaret: ['Aşçı bu akşam değişmiş. Kimse nedenini bilmiyor.', 'Karargâhtaki nöbetçiler uyukluyor.'], an: 'Karargâhın yemeğine ilaç katılmış. Nöbetçiler uyuyorken kapıyı içeriden açtılar.' },
  { k: 'emir', tutum: 'iyi', isaret: ['Telsizden sizin sesinize benzeyen bir ses emir veriyor.', 'İki manga kimseye sormadan yer değiştirdi.'], an: 'Sahte bir emirle sadık birlikleri hattın ucuna yolladılar. Karargâh boş kalınca yürüdüler.' },
  { k: 'hasta', tutum: 'iyi', isaret: ['Generali iki gündür kimse görmedi. "Hasta" diyorlar.'], an: '"General hasta, yerine ben bakıyorum" dediler. Üçüncü günün sonunda kimse generali sormaz oldu.' },
  { k: 'matem', tutum: 'kotu', sart: (g) => g.itibar < 45, isaret: ['Kışlada adınız fısıltıyla geçiyor.', 'Bir duvara kireçle "yeter" yazılmış.'], an: 'Askerin öfkesini kullandılar. "Bizi o bu hâle getirdi" dediler, kalabalığın önüne geçtiler.' },
  { k: 'para', tutum: 'iyi', isaret: ['Birkaç çavuşun cebinde yeni banknotlar görülmüş.'], an: 'Üç çavuş ile bir yaveri satın aldılar. Anahtarlar el değiştirdi, tek kurşun sıkılmadı.' },
  { k: 'gecekolu', tutum: 'kotu', isaret: ['Köpekler susmuyor.', 'Elektrik iki kere gitti geldi.'], an: 'Elektriği kestiler, karanlıkta karargâha girdiler. Beş dakika silah sesi duyuldu, sonra ışıklar yandı.' },
  { k: 'baris', tutum: 'iyi', sart: (g) => g.baris, isaret: ['Meydanda "barış isteyenler" diye imza toplanıyor.', 'İmza masasının başındaki askeri kimse tanımıyor.'], an: '"Savaş bitti, asker evine dönsün" dediler. Alkışlandılar. Alkış bittiğinde koltukta oturuyorlardı.' },
  { k: 'sahtebaskin', tutum: 'kotu', isaret: ['Gözcüler sınırda hareket bildirdi, ama kimse bir şey görmedi.'], an: 'Uydurma bir baskın haberiyle herkesi mevziye yolladılar. Karargâhta yalnız kendileri kaldı.' },
  { k: 'mektup', tutum: 'iyi', isaret: ['Çarşıda sizin adınıza yazılmış bir mektup dolaşıyor.'], an: '"Başkan ülkeyi satıyor" diyen sahte bir mektup bastırdılar. Okuyanların yarısı inandı, yarısı sustu.' },
  { k: 'muhimmat', tutum: 'kotu', isaret: ['Cephaneliğin anahtarı bir saattir kayıp.', 'Birlik mermi istiyor, depo cevap vermiyor.'], an: 'Önce cephaneliği kilitlediler. Mermisi olmayan asker karşı koyamadı.' },
  { k: 'terfi', tutum: 'iyi', sart: (g) => g.guc > 6, isaret: ['Yeni terfi edenler her akşam aynı masada oturuyor.'], an: 'Terfi ettirdiğiniz adamlar birbirini terfi ettirdi. Emir zinciri bir sabah onların elindeydi.' },
  { k: 'hastane', tutum: 'kotu', isaret: ['Hastaneden "yer yok" cevabı geliyor, oysa yataklar boş.'], an: 'Sadık subayları birer birer hastaneye çağırdılar. Hiçbiri geri dönmedi, yerlerine yenileri oturdu.' },
  { k: 'radyo', tutum: 'iyi', isaret: ['Telsizde bir kanal sürekli meşgul.', 'Radyo marş çalıyor, kimse istememişti.'], an: 'Önce radyoyu aldılar. "Yönetim değişti" diye okudular. Herkes birbirine baktı, kimse yerinden kalkmadı.' },
  { k: 'cenaze', tutum: 'kotu', sart: (g) => g.itibar < 60, isaret: ['Dünkü cenazede tanımadık yüzler vardı.'], an: 'Bir şehit cenazesinin kalabalığında karargâhı sardılar. Tabuttan silah çıktı.' },
  { k: 'kapan', tutum: 'kotu', isaret: ['General sizi yazılı emirle karargâha çağırıyor. İmza biraz eğri.'], an: 'Generalin imzasını taklit ettiler, herkesi tek tek odaya çağırdılar. Giren çıkmadı.' },
  { k: 'usul', tutum: 'iyi', sart: (g) => g.gun > 8, isaret: ['Dilekçelerin altında artık sizin imzanız yok.', 'Kimse size rapor getirmiyor.'], an: 'Hiçbir şey olmadı. Haftalarca küçük işleri üstlendiler. Bir sabah büyük işler de onlarındı.' }
];

export const DUZEN = {
  iyi: ['Yeni yönetim ekmek fiyatını yarıya indirdi. Kuyrukta "fena değiller" diyenler var.', 'Okula yeni sıralar geldi. Sıraların altında yabancı bir fabrikanın damgası var.', 'Maaşlar iki kat ödendi. Asker parayı aldı, gözlerini kaçırdı.', 'Meydana çeşme yaptırdılar. Muhtar Cemal suyundan içmedi.', 'Hastaneye ilaç geldi. Doktor teşekkür mektubunu imzalamadı.', 'Sokak lambaları yandı. Bakkal Hüsnü "ışık güzel de, bizi mi izliyorlar" dedi.', 'Çocuklara şeker dağıttılar. Elif şekerini geri verdi.', 'Radyoda sizin adınız "eski yönetici" diye geçiyor. Kibarca.'],
  kotu: ['Gece sokağa çıkmak yasak. Fırıncı ekmeği öğlene yetiştiriyor.', 'Meydandaki kahvehaneyi kapattılar. Sandalyeleri yaktılar, ısınmak için.', 'Evlerden radyo toplanıyor. Muhtar kendisininkini ahıra gömmüş.', 'Ambardaki un kamyonlara yüklendi, sınıra doğru gitti.', 'Okulun tarih kitapları toplatıldı. Öğretmen dersi ezberden anlatıyor.', 'Her evden bir kişi kışlaya çağrıldı. Gidenler konuşmuyor.', 'Bir duvara sizin adınızı yazmışlar. Sabah boyandı, akşam yine yazıldı.', 'Tarlalar ekilmedi. Tohumu da aldılar.']
};
export const SERVIS = [
  (q) => `${q.ad} dosyasını açtık Başkanım. Gerçek adı ${q.gercek}. ${q.ulke} servisi onu ${q.yil} yıl önce yollamış.`, (q) => `Yatağının altından bir şifre defteri çıktı. ${q.ulke} alfabesiyle yazılmış, sayfalarında nöbet saatlerimiz var.`, (q) => `Künyesindeki ${q.memleket} doğru değil. Gerçek sahibi yıllar önce ölmüş bir çocukmuş.`, (q) => `Üç ayda bir aynı ağacın dibine mektup bırakıyormuş. Ağacı bulduk, mektuplar duruyordu.`, (q) => `Botunun topuğundan küçük bir verici çıktı. Yapımı ${q.ulke}.`, (q) => `Arkadaşları onu severmiş Başkanım. En zoru da bu, kimse inanmak istemiyor.`
];
export const SERVIS_KAC = [(n) => `Yazışmalarda ${n} ayrı imza var. Yani içeride hâlâ ${n} kişi olabilir.`, (n) => `Defterde "${n} kardeş" diye geçiyor. Biz bunu ${n} ajan diye okuyoruz.`, (n) => `Gelen para ${n} kişiye bölünmüş. Adları yok, yalnız işaretleri var.`];
export const SERVIS_IPUCU = [(q) => `Birinin künyesinde ${q.memleket} yazıyor. ${q.batik ? `O köy kırk yıldır baraj suyunun altında Başkanım.` : 'Ama o yerin insanı gibi konuşmuyormuş. Memleketini sordurun, dinleyin.'}`, (q) => `Atışlarını sayın. Birisi ${q.ulke} askerine hep ıskalıyor. Sicilinde görev süresi uzun, vurduğu düşman yok.`, () => 'Gece nöbetten ayrılıp tek başına uzaklaşan olursa arkasından bakın. Dönüşte botları ıslaktır.', () => 'Size karargâhın, füzenin, anahtarın yerini soran askere dikkat edin. Ama her soran ajan değildir.'];
export const GERCEK = { volk: ['Ruben Halst', 'Mikal Dorn', 'Anders Veil', 'Jost Karel', 'Teodor Lisk', 'Emil Brandt'], kas: ['Nadir el-Kum', 'Sâmi el-Vaha', 'Faris el-Sahra', 'Cabir el-Rimali', 'Tarık el-Bedr', 'Yunus el-Nahl'] };

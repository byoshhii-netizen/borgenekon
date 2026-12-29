/* ============================================================
   Kasabali.js — KÖZLÜPINAR'IN İNSANLARI

   On dört kişi. Gündelik konuşurlar: yarım cümle, soru, şikâyet,
   dedikodu. Süslü söz, özlü söz yok. Kasabanın başına gelen
   (işgal, kayıp, bayrak) herkesin ağzına düşer (bkz. HALK).
   Biçim için Sohbet.js'e bakın.
   ============================================================ */
const sec = (L) => L[Math.floor(Math.random() * L.length)];

/** O günün lafı. Önce en ağırı konuşulur. */
const ortam = (K) => (c) => {
  if (c.sivilSehit?.length && c.isgal === 'yara') return sec(K.kayip(c.sivilSehit));
  if (c.isgal === 'yara') return sec(K.talan);
  if (c.bayrakYok) return sec(K.bayrak);
  const L = [];
  if (c.can < 45) L.push(...K.yarali);
  if (c.baskin) L.push(...K.baskin);
  if (c.gece) L.push(...K.gece);
  if (c.kill > 25) L.push(...K.nam);
  if (c.atomHazir) L.push(...K.atom);
  if (c.fuzeAtilan > 2) L.push(...K.fuze);
  return L.length ? sec(L) : null;
};
const HALK = ortam({
  kayip: (S) => [`${S.at(-1)} gitti be Başkanım. Daha geçen gün konuşmuştuk.`, `${S.at(-1)}... Evinin önünden geçemiyorum. Işığı açık kalmış.`, 'Meydana taş koydular, adlarını yazdılar. Gördün mü?', 'Bizi yere oturttular saatlerce. Kimse bir şey diyemedi. Hâlâ aklımda.'],
  talan: ['Evi altüst etmişler. Televizyonu almışlar, ne yapacaksa.', 'Camı takmaya uğraşıyorum. Usta da bulunmuyor ki.', 'Kapıyı kırmışlar, içeri girip buzdolabını boşaltmışlar. Aç mıydılar nedir.', 'Çözdün ya bizi o gün... Allah razı olsun. Daha ne diyeyim.'],
  bayrak: ['Direğe baktın mı? Onların bayrağı duruyor orada. Ne zaman indireceksiniz?', 'Sabah kalktım, direkte başka bir şey sallanıyor. İçim çok kötü oldu.', 'Bayrağı bir çekin geri ya. Çocuklar soruyor.'],
  yarali: ['Dur, kolun kanıyor senin. Eczaneye uğrasana.', 'Yüzün bembeyaz olmuş. Otur bir, su getireyim.', 'Sen vurulmuşsun, farkında mısın? Hastane şurada.'],
  baskin: ['Yine başladı, duyuyor musun? Çocukları içeri aldık.', 'Sesler çok yakın bugün. Bir şey olmaz değil mi?', 'Sen burada ne yapıyorsun, orada patlıyor ortalık!'],
  gece: ['Bu saatte hayırdır? Bir şey mi oldu?', 'Herkes yattı. Ben de kapıyı kontrole çıktım.'],
  nam: ['Seni konuşuyorlar kahvede. İyi iş çıkarmışsın.', 'Geçen gece ilk defa doğru düzgün uyuduk. Eline sağlık.'],
  atom: ['Atom merkezinin oradaki şey doğru mu? Rampaya bomba koymuşsunuz diyorlar.', 'O füze orada mı duracak hep? Ben biraz korkuyorum açıkçası.'],
  fuze: ['Füzeler kalkınca camlar zangırdıyor. Haber verseniz bari.', 'Çocuk her füzede balkona koşuyor. Tutamıyorum.']
});
const COCUK = ortam({
  kayip: () => ['Abi o adamlar bir daha gelir mi?', 'Annem ağlıyor geceleri. Uyuyorum sanıyor.'], talan: ['Benim bisikleti almışlar abi. Niye alıyorlar ki, onlara küçük gelir.'], bayrak: ['Abi bayrak niye değişti? Bizimki nerede?'],
  yarali: ['Abi kolun kanıyor! Acıyor mu?'], baskin: ['Abi yine patlıyor! Annem masanın altına girin dedi.'], gece: ['Annem uyudum sanıyor, söyleme olur mu?'], nam: ['Okulda seni tanıyorum dedim, kimse inanmadı.'], atom: ['Abi büyük füzeyi gördün mü? Çok büyükmüş!'], fuze: ['Dün üç füze saydım! Üçüncüsünü Emir uydurdu.']
});

export const KASABALILAR = [
  {
    k: 'hikmet', ad: 'HİKMET AMCA', tur: 'emekli', perde: 0.78, ortam: HALK,
    gor: { yasli: true, biyik: true, baslik: 'kasket', renk: '#4a4438', ust: '#5c564a' },
    tanis: ['Sen yeni Başkansın galiba. Gel otur, gel.', 'Hikmet ben. Ben de askerdim, burada, sizin hatta. Emekli olunca da gitmedim, kaldım.', { s: [['Burada mı görev yaptın?', ['He ya, yedi sene. O zaman ne beton vardı ne kamera. Bir tel çekmiştik, o kadar.']], ['Memnun oldum amca.', ['Ben de. Bir ihtiyacın olursa sor, buraları iyi bilirim.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın. Kahvaltı yaptın mı?', 'Erkencisin bugün.'], gun: ['Hoş geldin, otur şöyle.', 'Ooo Başkanım. Nasıl gidiyor?'], aksam: ['Hava serinledi. İçeri girecektim ben de.', 'İyi akşamlar. Sakin mi hat?'], gece: ['Uyku tutmadı. Seni de mi tutmadı?'] },
    konular: [
      { k: 'hat', s: 'Eskiden baskınlar nereden gelirdi?', a: ['Herkes kapıya bakar, onlar kenardan gelir. O zaman da öyleydi, şimdi de öyledir.', 'Sen kapıya beş adam koyduysan kenarlara da iki üç tane koy. Boş bırakma.', { s: [['Kenarlar açık kalıyor, haklısın.', ['Bir de dere var, kuru dere. Oradan çok geldiler zamanında.'], { yakin: 1 }], ['Adam yetmiyor ki amca.', ['Bize de yetmezdi. Kışlaya git, bekleyen çocuklar vardır, al getir.']]] }], y: ['Kenarlara adam koydun mu?', 'Kuru dereyi unutma, dediydim ya.'] },
      { k: 'kopek', ac: 'hat', s: 'O zaman köpeğiniz var mıydı?', a: ['Vardı, Boran. Bir gece havladı, sus dedik. Meğer telin dibinde üç adam varmış.', 'O gece vuruldu hayvan. Karakolun arkasına gömdük. Hâlâ üzülürüm, dinlemedik çünkü.', { s: [['Çok üzüldüm amca.', ['Eh. Kaç sene oldu. Yine de aklına geliyor insanın.'], { yakin: 2 }], ['Biz de köpek alsak mı?', ['Alın. Kamera dediğin bozuluyor, köpek bozulmuyor.'], { yakin: 1 }]] }], y: ['Köpek işini düşündün mü?'] },
      { k: 'dizler', s: 'Dizlerin nasıl?', a: ['Kötü. Merdiven çıkamıyorum artık. Vedat krem verdi, sürüyorum ama pek fayda etmiyor.'], y: ['Aynı işte. Yaşlılık.'] },
      { k: 'sultan', s: 'Sultan Teyze oğlunu soruyormuş.', sart: (c, h) => h.konu.size > 1, a: ['Soruyor, her gün soruyor. İki aydır mektup gelmedi. İsmail Yurdakul, bizim kışladan çıktı.', 'Sen bir baktırsan? Telsizle falan sorulmuyor mu?', { s: [['Sordururum.', ['Sağ ol. Haber gelirse önce bana söyle, ben anlatırım kadına.'], { yakin: 1 }], ['Kayıtlar karışık, söz veremem.', ['Olsun, sen yine de bir sor.'], { yakin: 1 }]] }], y: ['İsmail\'den haber var mı?'] }
    ],
    veda: ['Hadi kolay gelsin.', 'Dikkat et kendine.', 'Yine gel, laflarız.']
  },
  {
    k: 'sultan', ad: 'SULTAN TEYZE', tur: 'kadin', perde: 1.22, ortam: HALK,
    gor: { kadin: true, yasli: true, baslik: 'esarp', renk: '#7a5a34', ust: '#5a4a52' },
    tanis: ['Hoş geldin oğlum. Aç mısın?', 'Sultan ben. Benim küçük de asker, İsmail. Sizin oralarda bir yerdeymiş.', { s: [['Haber alıyor musun?', ['Alamıyorum. Son mektup iki ay önceydi. Telefon da çekmiyormuş.'], { yakin: 1 }], ['Aç değilim teyze, sağ ol.', ['Yalan söyleme, yüzünden belli.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın oğlum. Kahvaltı ettin mi?'], gun: ['Gel gel, güneşte durma.', 'Hoş geldin yavrum.'], aksam: ['İyi akşamlar oğlum. Üşümüyor musun böyle?'], gece: ['Kapı sesi duydum da baktım. Sen miydin?'] },
    konular: [
      { k: 'yemek', s: 'Ne pişiriyorsun teyze, güzel kokuyor.', a: ['Gözleme. Peynirli. Al şunu, sıcakken ye.', { etki: { can: 12, yakin: 1 } }, { s: [['Eline sağlık, çok güzel.', ['Afiyet olsun. Bir tane daha vereyim mi?']], ['Parasını vereyim.', ['Aa, ayıp! Ne parası.'], { yakin: 1 }]] }], y: [['Mercimek var bugün. Bir tabak koyayım.', { etki: { can: 8 } }], 'Bugün bir şey yapmadım oğlum, halim yoktu.'] },
      { k: 'ismail', s: 'İsmail nasıl biri?', a: ['Sessizdir. Küçükken çok yaramazdı ama. Damdan düştü bir keresinde, kaşının üstünde izi var.', 'Yemek seçer. Orada ne yiyor bilmiyorum ki.', { s: [['Yemekler fena değil, merak etme.', ['Yiyor mudur? Yiyordur inşallah.'], { yakin: 1 }], ['Görürsem selamını söylerim.', ['Söyle. Bir de yazsın bana, iki satır yeter.'], { yakin: 2 }]] }], y: ['Dün rüyamda gördüm. İyiydi.', 'Postacı yine bir şey getirmedi.'] },
      { k: 'mektup', ac: 'ismail', s: 'Mektup yaz, ben göndereyim.', a: ['Yazdım zaten, postaneye veremedim. Al.', 'Kaybetme ama, olur mu?', { etki: { yakin: 3 } }, { s: [['Cebimde, kaybolmaz.', ['Allah razı olsun oğlum.']], ['Hatta sorup bulacağım onu.', ['Bulursan bir de yemek ver, zayıflamıştır.']]] }], y: ['Mektubu verdin mi? Daha vermediysen de olsun, acelesi yok.'] },
      { k: 'gurbet', s: 'Öbür oğulların ne yapıyor?', a: ['Rıfat fırında, Bekir\'in yanında. Büyük de inşaatta, uzakta. O arıyor arada.', 'Evlenecekmiş. Kızı daha görmedim.'], y: ['Büyük oğlan aradı dün. Bayrama gelecekmiş.'] }
    ],
    veda: ['Üstünü sıkı giy.', 'Dikkat et oğlum.', 'Acıkırsan gel, çekinme.']
  },
  {
    k: 'cemil', ad: 'CEMİL ABİ', tur: 'isci', perde: 0.92, ortam: HALK,
    gor: { biyik: true, baslik: 'bere', renk: '#3a4a5a', ust: '#5a5f3a' },
    tanis: ['Şu direğe yaslanma, kaçak var onda.', 'Cemil ben, belediyenin elektrikçisiyim. Tek başımayım, her yere ben koşuyorum.', { s: [['Kolay gelsin.', ['Sağ ol. Sizin orada elektrik nasıl, kesiliyor mu?']], ['Tamir etmeyecek misin?', ['Kablo bekliyorum. İki haftadır bekliyorum.']]] }],
    selam: { sabah: ['Günaydın. Gece kesildi mi sizde?'], gun: ['Selam. Şunu bir tutsana, iki dakika.', 'Hoş geldin. İş çok bugün.'], aksam: ['Sokak lambalarını açıyorum. İkisi yanmıyor yine.'], gece: ['Trafodan ses geliyor, ona bakmaya çıktım.'] },
    konular: [
      { k: 'kesinti', s: 'Elektrik niye bu kadar kesiliyor?', a: ['Hat eski. Bir de geçen hafta top düştü ovaya, iki direk gitti.', 'Yenisi gelene kadar idare ediyoruz. Aynı anda herkes ısıtıcı açınca atıyor.', { s: [['Bizden jeneratör istesene.', ['Verirler mi ki? Verirlerse çok iyi olur valla.'], { yakin: 1 }], ['Baskında ışıkları kapatabilir misin?', ['Kaparım. Trafodan tek şalter. Haber verin yeter.'], { yakin: 1 }]] }], y: ['Bugün kesinti yok, ellemeyin yeter.', 'Direkleri diktim. Kolum koptu.'] },
      { k: 'saat', s: 'Saat kulesine de sen mi bakıyorsun?', a: ['Ben bakıyorum. Haftada bir çıkıp kuruyorum. Yüz yirmi iki basamak.', 'İki dakika ileri. Düzeltmiyorum, millet minibüse yetişiyor.'], y: ['Dün çıktım, kurdum. Güvercinler pislemiş hep.'] },
      { k: 'fikret', s: 'Radyocu Fikret nasıl biri?', a: ['İyi çocuktur. Elektriği benim hattan kaçak çekiyor, biliyorum da ses etmiyorum.', 'Geçen baskını o duydu telsizden, herkesi uyandırdı. O yüzden ses etmiyorum zaten.'], y: ['Fikret yine bir şeyler duymuş, sorsana.'] },
      { k: 'maas', s: 'Maaşlar düzenli mi?', a: ['Yok ya. İki aydır yarım alıyorum. Muhtar "gelecek" diyor.', { s: [['Çayını ben ısmarlayayım. (5 ₺)', ['Eyvallah Başkanım.'], { para: -5, yakin: 1 }], ['Olur mu öyle şey.', ['Oluyor işte.']]] }], y: ['Maaş yattı sonunda. Tamamı değil ama yattı.'] }
    ],
    veda: ['Hadi, işe döneyim ben.', 'Görüşürüz Başkanım.', 'Kolay gelsin.']
  },
  {
    k: 'nazli', ad: 'NAZLI ÖĞRETMEN', tur: 'kadin', perde: 1.18, ortam: HALK,
    gor: { kadin: true, gozluk: true, sac: '#3b281a', ust: '#3f5a6a' },
    tanis: ['Merhaba. Çocuklar sizi camdan gördü, derse devam edemedik.', 'Nazlı ben, okulun öğretmeniyim. Bütün sınıflara ben giriyorum, başka öğretmen yok.', { s: [['Zor olmuyor mu?', ['Oluyor. Kırk bir çocuk var. Ama alıştım.'], { yakin: 1 }], ['Dersi böldüysem kusura bakmayın.', ['Yok canım. Zaten teneffüse az kalmıştı.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın. Birazdan zil çalacak.'], gun: ['Merhaba. Teneffüsteyiz.', 'Hoş geldiniz. Çocuklar yine sizi soruyordu.'], aksam: ['İyi akşamlar. Yazılı okuyorum, daha yarısındayım.'], gece: ['Işığı açık unuttum sandınız herhâlde. Yok, çalışıyorum.'] },
    konular: [
      { k: 'cocuklar', s: 'Çocuklar baskınlarda ne yapıyor?', a: ['Sıraların altına giriyoruz. İlk zamanlar ağlayan çok oluyordu, şimdi kendileri giriyor.', 'Alışmaları da kötü bir şey aslında.', { s: [['Okula iki asker koyayım mı?', ['Olur. Ama kapının dışında dursunlar, içeri silahla girmesinler.'], { yakin: 2 }], ['Siz iyi misiniz?', ['Ben mi? İyiyim. Yani, idare ediyorum.'], { yakin: 1 }]] }], y: ['Dün ses olmadı, çok rahat ders yaptık.'] },
      { k: 'ihtiyac', s: 'Okulun eksiği var mı?', a: ['Soba borusu delindi, sınıf duman oluyor. Bir de cam kırık.', { s: [['Borunun parasını vereyim. (40 ₺)', ['Gerçekten mi? Çok teşekkür ederim. Yarın Cemil Abi\'ye taktırırım.'], { para: -40, yakin: 3 }], ['Şu an elimden gelmez.', ['Olsun, sorduğunuz için sağ olun.']]] }], y: ['Boruyu taktık, sınıf ısındı sonunda.'] },
      { k: 'mektuplar', s: 'Çocuklar askerlere mektup yazıyormuş.', a: ['Evet, her cuma. Bir tanesi size: "Asker abi üşüyor musun, bizim sobanın yanı boş."', 'Yazım yanlışlarını düzeltmedim, öyle kalsın dedim.', { etki: { can: 4, yakin: 1 } }], y: ['Yenileri var, çıkarken vereyim.'] },
      { k: 'neden', s: 'Tayin istemediniz mi hiç?', ac: 'cocuklar', a: ['İstedim, çıktı da. Gidemedim. Ben gidince okul kapanıyordu.', 'Annem hâlâ kızıyor bana.'], y: ['Annem aradı yine, "dön" diyor.'] }
    ],
    veda: ['Görüşürüz, kolay gelsin.', 'Zil çaldı, gitmem lazım.', 'Dikkat edin.']
  },
  {
    k: 'emir', ad: 'EMİR', tur: 'cocuk', perde: 1.75, ortam: COCUK,
    gor: { cocuk: true, ust: '#b0632e', sacTip: 1 },
    tanis: ['Abi o gerçek tüfek mi?', { s: [['Gerçek. Dokunmak yok.', ['Tamam. Bakabilir miyim ama?']], ['Senin adın ne?', ['Emir. İkinci sınıfa gidiyorum.'], { yakin: 1 }]] }, 'Ben pilot olacağım. Havalimanındaki uçağı gördün mü sen?'],
    selam: { her: ['Abi! Abi naber?', 'Abi bugün uçak kalktı, gördün mü?', 'Koşu yarışı yapalım mı?'] },
    konular: [
      { k: 'parola', s: 'Parola ne?', a: ['Ne parolası? Haa, oyun mu? Dur, dur... "Kedi" olsun.', { etki: { yakin: 1 } }], s2: 'Kedi.', y: ['Doğru, geç!', 'Değişti, şimdi "köpek".'] },
      { k: 'pilot', s: 'Uçakları seviyor musun?', a: ['Çok! Şahin 07 var ya, onu pilotu bana el salladı. Yani bana gibi geldi.', { s: [['Kesin sana sallamıştır.', ['Dimi! Elif "yok" diyor.'], { yakin: 1 }], ['Piste girmek yok ama.', ['Girmiyorum ki. Telin oradan bakıyorum.']]] }], y: ['Bugün iki uçak saydım.', 'Kâğıttan uçak yaptım, dama kaçtı.'] },
      { k: 'top', s: 'Top oynamıyor musun?', a: ['Topum patladı. Babam alacak ama ne zaman bilmiyorum.', { s: [['Al, git yenisini al. (15 ₺)', ['Oha! Sağ ol abi! Anneee!'], { para: -15, yakin: 2 }], ['Belki tamir olur.', ['Olmaz, kocaman delik var.']]] }], y: ['Yeni topum var artık! Kaleci lazım, geçer misin?'] },
      { k: 'korku', s: 'Geceleri korkuyor musun?', ac: 'pilot', a: ['Yok. Biraz. Ses gelince annemin yanına gidiyorum.', { s: [['Ben de bazen korkuyorum.', ['Sen de mi? Asker korkar mı?'], { yakin: 2 }], ['Annenin yanı en iyisi.', ['Ama çok tekmeliyormuşum.'], { yakin: 1 }]] }], y: ['Dün gece ses gelmedi, kendi yatağımda uyudum.'] }
    ],
    veda: ['Görüşürüz abi!', 'Hadi ben kaçtım!', 'Yarın da gel!']
  },
  {
    k: 'elif', ad: 'ELİF', tur: 'cocuk', perde: 1.85, ortam: COCUK,
    gor: { cocuk: true, kadin: true, sac: '#5a3c22', ust: '#a8486a' },
    tanis: ['Bir dakika kıpırdama. Seni çiziyorum.', { s: [['Tamam, duruyorum.', ['Oldu. Ellerin biraz garip çıktı.', 'Ben Elif.'], { yakin: 1 }], ['Göster bakayım.', ['Olmaz, daha bitmedi.'], { yakin: 1 }]] }],
    selam: { her: ['Yine geldin.', 'Bak, saat kulesini çizdim.', 'Merhaba. Kalemin var mı?'] },
    konular: [
      { k: 'resim', s: 'Resim bitti mi?', a: ['Bitti. Al, senin olsun. Tüfeği çizemedim, o yüzden elin boş.', { etki: { can: 5 } }, { s: [['Çok güzel olmuş.', ['Sağ ol. Öğretmen de beğendi.'], { yakin: 2 }], ['Sığınağa asacağım.', ['Gerçekten mi? Tamam. Düz as ama.'], { yakin: 3 }]] }], y: ['Şimdi köpeği çiziyorum. Durmuyor ki.', 'Astın mı resmi?'] },
      { k: 'renk', s: 'Boyan var mı?', a: ['Mavi bitti. Gökyüzünü sarı yaptım mecbur.', { s: [['Kırtasiyeden al. (20 ₺)', ['Gerçekten mi? Teşekkür ederim!'], { para: -20, yakin: 3 }], ['Sarı da güzel olmuş.', ['Olmamış ama olsun.']]] }], y: ['Boya aldım! On iki renk.'] },
      { k: 'baba', s: 'Baban ne iş yapıyor?', ac: 'resim', a: ['Kamyon sürüyordu. Gitti, gelmedi. Annem gelecek diyor.', { s: [['Bakacağım, soracağım.', ['Tamam. Adı Halil.'], { yakin: 3 }], ['Annen haklıdır.', ['Hı hı.'], { yakin: 2 }]] }], y: ['Babamdan haber var mı?'] }
    ],
    veda: ['Güle güle.', 'Hadi ben eve gidiyorum.', 'Görüşürüz.']
  },
  {
    k: 'turgut', ad: 'ŞOFÖR TURGUT', tur: 'isci', perde: 0.88, ortam: HALK,
    gor: { biyik: true, baslik: 'kasket', renk: '#3a3a3a', ust: '#6a4a3a' },
    tanis: ['Yolcu musun? ...Yok, Başkanım bu. Kusura bakmayın, tanıyamadım.', 'Turgut ben. İl\'e minibüs çalıştırıyorum, günde iki sefer. Yol açık olursa tabii.', { s: [['Yol nasıl bu aralar?', ['Bozuk. Geçen hafta bir top düşmüş, çukuru dolandık geçtik.'], { yakin: 1 }], ['İşler nasıl?', ['Yolcu yok pek. Gidecek olan gitti zaten.']]] }],
    selam: { sabah: ['Günaydın. İlk sefer yarım saate kalkıyor.'], gun: ['Hoş geldin. Yolcu bekliyorum.', 'Selam Başkanım. Sıcak ha bugün.'], aksam: ['Son seferden döndüm. Yoruldum.'], gece: ['Lastiğe bakıyordum. Yarına kalmasın dedim.'] },
    konular: [
      { k: 'yol', s: 'Yolda garip bir şey gördün mü?', a: ['İkinci virajda taş dizmişler, üst üste. Bizimkiler yapmaz öyle şey.', 'İnmedim, elleme dedim kendi kendime. Devam ettim.', { s: [['İyi yapmışsın. Baktıracağım.', ['Baktır. Ama benden duyduğunu söyleme.'], { yakin: 2 }], ['Yine görürsen haber ver.', ['Veririm.']]] }], y: ['Taşları kaldırmışlar. Siz mi kaldırdınız?', 'Bugün yol boştu, bir şey yoktu.'] },
      { k: 'yolcu', s: 'Kimler gidip geliyor?', a: ['Hastaneye giden, okula giden. Bir de pazara mal getirenler.', 'Geçen biri keçi bindirdi. Olmaz dedim, çift bilet verdi, bindirdim mecbur.'], y: ['Bugün dolu gittim, şaşırdım.'] },
      { k: 'elifbaba', s: 'Elif\'in babasını tanır mıydın?', a: ['Halil\'i mi? Tanırdım tabii. O gün ben arkasındaydım, on dakika falan vardı aramızda.', 'Eski değirmeni geçtim, yol boş. Kamyon da yok, Halil de. Karısına ne diyeceğimi bilemedim.', { s: [['Değirmene ekip göndereceğim.', ['Gündüz gitsinler. Orası tekin değil.'], { yakin: 3 }], ['Konuşsan iyi olur Şerife Abla\'yla.', ['Biliyorum. Her gün yarın diyorum.'], { yakin: 2 }]] }], y: ['Hâlâ söyleyemedim Şerife\'ye.'] },
      { k: 'araba', s: 'Minibüs kaç yaşında?', a: ['Yirmi iki. Motoru iki kere indirdim. Yenisi nerede, parası nerede.'], y: ['Fren sesi yapıyor. Bakacağım bir ara.'] }
    ],
    veda: ['Hadi, kalkıyorum ben.', 'Yolun düşerse bin, para almam.', 'Görüşürüz Başkanım.']
  },
  {
    k: 'yasar', ad: 'ÇOBAN YAŞAR', tur: 'isci', perde: 0.82, ortam: HALK,
    gor: { sakal: true, baslik: 'bere', renk: '#6a5a42', ust: '#7a6a4e' },
    tanis: ['Selamünaleyküm.', 'Yaşar. Çobanım. Pek konuşmam ben.', { s: [['Dağda bir şey var mı?', ['Ayak izi var. Gece geçen oluyor.'], { yakin: 1 }], ['Kaç hayvan var?', ['Kırk yedi. Biri mayına bastı geçen hafta.']]] }],
    selam: { sabah: ['Sabah. Soğuktu yukarısı.'], gun: ['Selam.', 'He. Buyur.'], aksam: ['Hayvanı indirdim, eve gidiyorum.'], gece: ['Köpek havladı, ona baktım.'] },
    konular: [
      { k: 'iz', s: 'O izleri anlat.', a: ['Kuru derede. Beş altı kişi. Bot izi, ama sizin bot değil.', 'Gece geçmişler. Sabah gördüm.', { s: [['Nereye gidiyordu?', ['Karakola doğru. Sonra kaybettim, taşlık orası.'], { yakin: 2 }], ['Hemen haber verseydin.', ['Kime vereyim? Sana veriyorum işte.'], { yakin: 1 }]] }], y: ['Yeni iz yok.', 'Dün yine geçen olmuş. İki kişi.'] },
      { k: 'isik', s: 'Gece bir şey görüyor musun oradan?', ac: 'iz', a: ['Işık yakıyorlar karşıda. Yanıp sönüyor. Bizim tarafta da biri cevap veriyor gibi.', 'Fikret\'e söyledim, o da telsizde bir şey duymuş.'], y: ['Dün gece ışık yoktu.', 'Yine gördüm. On bir gibiydi.'] },
      { k: 'kopek', s: 'Köpeğin nerede?', a: ['Karabaş mı? Sürünün başında. O olmasa ben bir iş yapamam.'], y: ['Karabaş iyi. Ayağına diken battı, çıkardım.'] },
      { k: 'kayip', s: 'Mayın nerede patladı?', a: ['Üç ardıç var yukarıda, onun altında. Hep oradan geçerdik.', { s: [['Oraya bir daha gitme.', ['Gitmem de otun iyisi orada.'], { yakin: 2 }], ['İstihkâma söylerim, temizlerler.', ['İyi olur. Çocuklar da çıkıyor oraya.'], { yakin: 2 }]] }], y: ['Ot bitti aşağıda. Orayı temizlediler mi?'] }
    ],
    veda: ['Eyvallah.', 'Hadi.', 'Dereye bakın siz.']
  },
  {
    k: 'serife', ad: 'ŞERİFE ABLA', tur: 'kadin', perde: 1.12, ortam: HALK,
    gor: { kadin: true, baslik: 'esarp', renk: '#3f5a6a', ust: '#5a4452' },
    tanis: ['Bir haber mi var? Kocamdan mı?', { s: [['Yok abla, geçiyordum.', ['Asker görünce hep öyle sanıyorum. Kusura bakma.'], { yakin: 1 }], ['Kocan mı kayıp?', ['Halil. Kamyoncuydu. Beş ay oldu.'], { yakin: 1 }]] }, 'Şerife ben. Dikiş dikiyorum. Sizin çocukların yırtığını söküğünü de ben yapıyorum.'],
    selam: { sabah: ['Günaydın. Elif\'i okula yolladım.'], gun: ['Hoş geldin. Kolunun dikişi açılmış, gel dikeyim.', 'Buyur, dikiyordum ben de.'], aksam: ['İyi akşamlar. Işık varken bitireyim diyorum.'], gece: ['Uyuyamadım, oturdum dikiyorum.'] },
    konular: [
      { k: 'dikis', s: 'Şu söküğe bakar mısın?', a: ['Ver. İki dakikalık iş.', { etki: { can: 4, yakin: 1 } }, 'Al. Bu kumaş da çabuk yırtılıyor ha.'], y: ['Yine mi söktün? Ver bakayım.', 'Bugün altı pantolon geldi sizden.'] },
      { k: 'halil', s: 'Halil en son nereye gidiyordu?', a: ['İl\'e. Un yüklüydü. Akşama dönecekti.', 'Jandarmaya gittim, bakıyoruz dediler. Beş aydır bakıyorlar.', { s: [['Jandarma komutanıyla ben konuşurum.', ['Konuşur musun? Çok sevinirim.'], { yakin: 3 }], ['Umudunu kesme abla.', ['Kesmiyorum da... Elif soruyor, ne diyeyim.'], { yakin: 2 }]] }], y: ['Bir şey duydun mu?'] },
      { k: 'siparis', s: 'İş yetişiyor mu?', a: ['Yetişmiyor. Garnizon yirmi parka istedi, haftaya. Terzi Necmettin yarısını aldı, sağ olsun.'], y: ['Parkaların on dördü bitti.'] }
    ],
    veda: ['Dikkat et kendine.', 'Yırtarsan getir.', 'Hadi hayırlı günler.']
  },
  {
    k: 'orhan', ad: 'ORHAN', tur: 'genc', perde: 1.02, ortam: HALK,
    gor: { ust: '#3f5a6b', sacTip: 0 },
    tanis: ['Selam Başkanım. Siz yeni gelensiniz, değil mi?', 'Orhan ben. Havalimanında çalışıyorum, bagaj taşıyorum. Uçuş varsa tabii.', { s: [['Askere yazılmayı düşündün mü?', ['Düşündüm. Annem duymasın.'], { yakin: 1 }], ['İş nasıl?', ['Haftada üç gün. İdare eder.']]] }],
    selam: { sabah: ['Günaydın Başkanım.'], gun: ['Selam. Bugün uçuş yok, boşum.', 'Naber Başkanım?'], aksam: ['Eve gidiyordum ben de.'], gece: ['Uyku yok, dolaşıyorum.'] },
    konular: [
      { k: 'asker', s: 'Neden asker olmak istiyorsun?', a: ['Arkadaşlarımın yarısı sizde. Burada oturunca kendimi kötü hissediyorum.', { s: [['Kışlaya git, konuş.', ['Gideceğim. Anneme ne diyeceğimi bulayım önce.'], { yakin: 2 }], ['Acele etme, burada da lazımsın.', ['Herkes öyle diyor.'], { yakin: 1 }]] }], y: ['Anneme söyledim. Tabak fırlattı. Ama ıskaladı.'] },
      { k: 'melek', s: 'Eczaneye çok gidiyormuşsun.', a: ['Kim dedi? ...Tamam ya. Melek var orada, çalışan kız.', { s: [['Konuştun mu hiç?', ['Aspirin istedim. Dört kere.'], { yakin: 2 }], ['Bir çay ısmarla kıza.', ['Reddederse her gün önünden geçiyorum, nasıl geçeceğim?'], { yakin: 2 }]] }], y: ['Bugün o bana selam verdi. İlk o verdi yani.', 'Çaya çağırdım. "Olur" dedi. Olur dedi Başkanım!'] },
      { k: 'havaalani', s: 'Havalimanında neler oluyor?', a: ['Taarruz uçağı kalkınca bizi içeri alıyorlar. Bir kalkıyor, kulaklarım gidiyor.', 'Pilot Şahin 07 iyi adam. Kantinde görüyorum, tost söylüyor hep.'], y: ['Dün pisti temizledik, iki saat sürdü.'] }
    ],
    veda: ['Görüşürüz Başkanım.', 'Kolay gelsin.', 'Selam söyleyin çocuklara.']
  },
  {
    k: 'muhtar', ad: 'MUHTAR MUHARREM', tur: 'emekli', perde: 0.85, ortam: HALK,
    gor: { yasli: true, biyik: true, gozluk: true, ust: '#3a3f4a', sacTip: 2 },
    tanis: ['Hoş geldiniz Başkanım. Muharrem ben, muhtarım.', 'Bir derdiniz olursa bana gelin. Benim de size bir sürü derdim var, onu da söyleyeyim.', { s: [['Buyur, dinliyorum.', ['Su, yol, elektrik. Hangisinden başlayayım?'], { yakin: 1 }], ['Sonra konuşuruz muhtar.', ['Tamam, not aldım. Unutmam.']]] }],
    selam: { sabah: ['Günaydın Başkanım.'], gun: ['Buyurun Başkanım.', 'Hoş geldiniz. Ben de belediyeye geçiyordum.'], aksam: ['İyi akşamlar. Günün evrakı bitmedi daha.'], gece: ['Hayırdır Başkanım, bu saatte?'] },
    konular: [
      { k: 'su', s: 'Su meselesi ne oldu?', a: ['Depo çatladı. Tamir için adam istedik, gelmedi. Yukarı mahalleye tankerle taşıyoruz.', { s: [['Tamire katkım olsun. (60 ₺)', ['Allah razı olsun. Makbuz keseyim.'], { para: -60, yakin: 3 }], ['Garnizona yazı yazdın mı?', ['Yazdım. Üç kere. İkmal şubesi bakacakmış.']]] }], y: ['Depoyu yamadık. Şimdilik tutuyor.'] },
      { k: 'siginak', s: 'Baskında halk nereye gidecek?', a: ['Okulun bodrumu var, seksen kişi alır. Biz üç yüz kişiyiz.', { s: [['Kasabaya nöbetçi koyarım.', ['Koyun. Meydana iki kişi bile yeter, millet rahat eder.'], { yakin: 2 }], ['Evlerinde kalsınlar, camdan uzak.', ['Söylerim. Dinlerlerse.']]] }], y: ['Bodruma su koyduk, battaniye koyduk.'] },
      { k: 'giden', s: 'Kasabadan giden çok mu?', a: ['Otuz hane gitti. Geri gelen iki. Ama kalan da çok kaldı, onu da söyleyeyim.'], y: ['Bir aile daha döndü geçen gün.'] }
    ],
    veda: ['Kolay gelsin Başkanım.', 'Yazıyı unutmayın.', 'Allah yardımcınız olsun.']
  },
  {
    k: 'perihan', ad: 'HEMŞİRE PERİHAN', tur: 'kadin', perde: 1.15, ortam: HALK,
    gor: { kadin: true, sac: '#171310', ust: '#c9d6d2' },
    olay: (c) => (c.can < 45 ? ['Bir dakika, sen vurulmuşsun. Gel buraya, otur.', { etki: { can: 35 } }, 'Kanama durdu. Bugün o kolu zorlama.'] : null),
    tanis: ['Merhaba. Perihan, hastanede hemşireyim. Şu an moladayım, on dakikam var.', { s: [['Rahatsız etmeyeyim o zaman.', ['Yok, dur. Konuşacak insan arıyordum zaten.'], { yakin: 1 }], ['Yaralılar nasıl?', ['Ağırı yok şu an. Hepsi iyileşir.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın. Nöbetten çıktım, eve gidiyorum.'], gun: ['Merhaba. Bir şeyin yok değil mi?', 'Selam. Yaralı değilsin umarım.'], aksam: ['Nöbete gidiyorum ben.'], gece: ['Acil mi var?'] },
    konular: [
      { k: 'yarali', s: 'Bizim çocuklar nasıl?', a: ['İyiler. Biri sürekli "ben ne zaman çıkacağım" diyor. Çıkamaz daha.', 'Arada uğrayın yanlarına. Sizi görünce yemek yiyorlar.'], y: ['Uğradınız mı bugün? Uğrayın.'] },
      { k: 'malzeme', s: 'Malzeme yetiyor mu?', a: ['Sargı var, serum az. Bir de gece kesintide jeneratör geç devreye giriyor.', { s: [['Serum için bir şey yapayım. (50 ₺)', ['Çok iyi olur. Eczaneden aldırırım.'], { para: -50, yakin: 3 }], ['İkmale yazdırırım.', ['Yazdırın ama takip de edin, unutuyorlar.'], { yakin: 1 }]] }], y: ['Serum geldi. Teşekkür ederim.'] },
      { k: 'yorgun', s: 'Sen dinlenebiliyor musun?', a: ['Pek değil. Dört hemşireydik, iki kaldık.', { s: [['Kolay gelsin, zor iş.', ['Sağ ol. Zor.'], { yakin: 1 }], ['Bir gün izin al.', ['Kim bakacak onlara?'], { yakin: 1 }]] }], y: ['Dün altı saat uyudum. Rekor.'] }
    ],
    veda: ['Molam bitti, gideyim.', 'Yaralanma.', 'Görüşürüz.']
  },
  {
    k: 'fikret', ad: 'RADYOCU FİKRET', tur: 'genc', perde: 1.0, ortam: HALK,
    gor: { gozluk: true, sac: '#2a1c12', ust: '#5a4a6a', sacTip: 1 },
    tanis: ['Selam. Siz telsizden konuşan Başkansınız, sesinizden tanıdım.', 'Fikret ben. Amatör telsizciyim. Dinliyorum sadece, karışmıyorum yani.', { s: [['Askerî hattı dinlemek yasak, biliyorsun.', ['Biliyorum da... karşı tarafı da dinliyorum, işinize yarar diye.'], { yakin: 1 }], ['Karşıdan ne duyuyorsun?', ['Çoğu şifreli. Ama konuşma artınca ertesi gün bir şey oluyor.'], { yakin: 2 }]] }],
    selam: { sabah: ['Günaydın. Bütün gece dinledim, yatacağım şimdi.'], gun: ['Selam Başkanım. Anteni düzeltiyordum.', 'Hoş geldiniz.'], aksam: ['Akşam oldu, sinyal güzelleşti.'], gece: ['Tam zamanında geldiniz, dinliyorum şu an.'] },
    konular: [
      { k: 'sinyal', s: 'Yeni bir şey duydun mu?', a: (c) => [c.baskin ? 'Şu an çok konuşuyorlar. Bağırıyorlar yani.' : 'Dün gece sayı okudular. Hep aynı saatte okuyorlar, on birde.', 'Kaydettim. İstihbarattakiler istedi, verdim.', { etki: { para: 40, yakin: 2 } }, 'Size de biraz para verdiler, "Başkana ver" dediler.'], y: ['Bugün sessizler. Bu iyi mi kötü mü bilmiyorum.', 'Bir kadın sesi var yeni. Kodları o okuyor artık.'] },
      { k: 'muzik', s: 'Sadece bunları mı dinliyorsun?', a: ['Yok ya, müzik de var. Uzaktan bir istasyon çekiyor, gece on ikiden sonra.', 'Bir de kasaba radyosu yapsam diyorum. Kim ne arıyor, hangi yol kapalı falan.'], y: ['Radyoyu kurdum! Üç kişi dinliyor. Biri annem.'] },
      { k: 'yardim', s: 'Baskını önceden duyuyormuşsun.', a: ['Geçen sefer duydum, evet. Kapı kapı dolaştım. Kimse inanmadı ilk başta.', { s: [['Bir daha duyarsan bana da haber ver.', ['Tamam. Hangi frekanstan?'], { yakin: 2 }], ['İyi iş çıkarmışsın.', ['Sağ olun.'], { yakin: 1 }]] }], y: ['Bu ara bir şey yok, olursa ararım.'] }
    ],
    veda: ['Görüşürüz Başkanım.', 'Ben dinlemeye döneyim.', 'Kanalınız açık kalsın.']
  },
  {
    k: 'hayriye', ad: 'HAYRİYE NİNE', tur: 'kadin', perde: 1.05, ortam: HALK,
    gor: { kadin: true, yasli: true, baslik: 'esarp', renk: '#8a8478', ust: '#4a4a52' },
    tanis: ['Sen kimin oğlusun?', { s: [['Buralı değilim nine, askerim.', ['Haa. Asker. İyi. Benim kulak az duyuyor, yüksek konuş.'], { yakin: 1 }], ['Nasılsın nine?', ['Seksen sekiz oldum. Nasıl olayım?'], { yakin: 1 }]] }, 'Hayriye derler bana. Şu evde doğdum, hâlâ oradayım.'],
    selam: { her: ['Kim o? Haa sen misin.', 'Gel otur, ayakta durma.', 'Hava soğudu mu, bana mı öyle geliyor?'] },
    konular: [
      { k: 'eski', s: 'Eskiden burası nasıldı?', a: ['Kalabalıktı. Sınır falan bilmezdik, karşıya düğüne giderdik.', 'Karşıda teyzemin kızı vardı. Ne oldu bilmiyorum, elli senedir görmedim.'], y: ['Teyzemin kızının adı Vesile. Görürsen sor.'] },
      { k: 'gitmek', s: 'Kasabadan gitmeyi düşünmedin mi?', a: ['Torunum gel diyor. Apartmanda oturuyorlar, dördüncü kat. Ne yapacağım ben orada?', 'Tavuklarım var benim.'], y: ['Torun yine aradı. Tavukları sordum mu dedi, sormadı tabii.'] },
      { k: 'corap', s: 'Ne örüyorsun?', a: ['Çorap. Sizin için. Ayağın kaç?', { s: [['Kırk üç nine.', ['Kırk üç. Tamam. Al bunu, öbürü yarına.'], { can: 4, yakin: 2 }], ['Zahmet etme nine.', ['Ne zahmeti, boş mu durayım?'], { yakin: 1 }]] }], y: ['Beş çift oldu. Gelin alın.'] }
    ],
    veda: ['Hadi oğlum, güle güle.', 'Kapıyı ört giderken.', 'Yine gel.']
  }
];

/* ============================================================
   Esnaf.js — ÇARŞI ESNAFI

   Her dükkânın sahibi, malı, fiyatı ve lafı. `mal` satırları:
   {ad, f: fiyat, e: etki, soz: [satarken söyledikleri]}
   Dil gündeliktir: hoş geldin, ne lazım, işler kötü, hayırlı işler.
   ============================================================ */
const asker = (c) => (c.can < 45 ? 'Komutanım kan var kolunuzda. Oturun şuraya bir dakika.' : c.bayrakYok ? 'Bayrağı indirmişler, doğru mu? Millet çok kötü oldu.' : c.baskin ? 'Yine başladı dışarıda. Kepengi yarıya indireyim mi, ne yapayım?' : null);
/** Yağmadan sonra dükkân kapalıyken aynı esnafla konuşma. */
export const TALAN_ESNAF = (k) => ({
  k: k.k + ':talan', ad: k.ad, gor: k.gor, perde: k.perde,
  tanis: [{ s: [['Geçmiş olsun. Çok mu zarar var?', ['Raf kalmadı, kasa kalmadı. Ne bulduysa almışlar.', 'Bize bir şey yapmadılar ya, ona şükür. Mal yerine gelir.'], { yakin: 1 }], ['İyi misiniz?', ['İyiyiz, iyiyiz. Elim ayağım titriyor hâlâ ama.'], { yakin: 1 }]] }],
  selam: { her: ['Daha açamadık komutanım. Temizliyoruz.', 'Mal bekliyorum. Turgut getirecek yarın.', 'Camı taktık. Raflar kaldı.'] },
  konular: [{ k: 'yardim', s: 'Bir ihtiyacın var mı?', a: (c) => [{ s: [['Al şunu, işe yarar. (80 ₺)', ['Olur mu komutanım... Sağ olun. Borcum olsun.'], { para: -80, yakin: 3 }], ['İki asker yollayayım, yardım etsinler.', ['Yollayın valla. Şu dolabı tek başıma kaldıramıyorum.'], { yakin: 2 }]] }], y: ['Hallediyoruz yavaş yavaş.'] }, { k: 'nasil', s: 'Neler oldu burada?', a: ['Kapıyı kırıp girdiler. Bizi meydana götürdüler, yere oturttular.', 'Sonra sesler geldi, siz geldiniz. O kadar.'], y: ['Anlatmak istemiyorum komutanım, kusura bakma.'] }],
  veda: ['Birkaç güne açarız.', 'Sağ olun geldiğiniz için.']
});

export const ESNAF = {
  market: {
    k: 'market', ad: 'KASİYER GÜLTEN', tur: 'kadin', perde: 1.2, gor: { kadin: true, sac: '#5a3c22', ust: '#b5342b' },
    tanis: ['Hoş geldiniz.', 'Gülten ben. Bir şey bulamazsanız sorun, geçen hafta rafların yerini değiştirdik.', { s: [['Asker indirimi var mı?', ['Resmî olarak yok. Ama yuvarlarım.'], { yakin: 1 }], ['Tek başına mı çalışıyorsun?', ['Evet. Öbür arkadaş gitti, yerine kimse gelmedi.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın. Süt yeni geldi.'], gun: ['Hoş geldiniz.', 'Buyurun komutanım.'], aksam: ['Yarım saate kapatıyorum, acele etmeyin ama.'], gece: ['Kapalıyız aslında. Neyse, buyurun.'] }, ortam: asker,
    mal: [{ ad: 'Bisküvi ve süt', f: 18, e: { can: 14 }, soz: ['Tarihine baktım, taze.'] }, { ad: 'Konserve ve ekmek', f: 32, e: { can: 24 }, soz: ['Poşet vereyim mi?'] }, { ad: 'Buz gibi kola', f: 12, e: { can: 6 }, soz: ['En arkadan aldım, soğuk olsun diye.'] }, { ad: 'Kutu lokum (birliğe)', f: 60, e: { can: 10, yakin: 2, moral: 1 }, soz: ['Askerlere mi? Bir paket de benden olsun.'] }],
    konular: [
      { k: 'mal', s: 'Mal geliyor mu düzenli?', a: ['Haftada bir. Yol kapanınca hiç gelmiyor. Un, şeker, makarna hemen bitiyor.', 'Bebek bezi de yok şu an, soran çok.'], y: ['Dün kamyon geldi sonunda.', 'Bu hafta gelmedi. Raflar boşaldı.'] },
      { k: 'calan', s: 'Hırsızlık oluyor mu?', a: ['Emir arada çikolata alıp kaçıyor. Annesi ertesi gün parasını getiriyor.', 'Bir şey demiyorum, çocuk.'], y: ['Emir bu hafta para vererek aldı. Gurur duydum.'] },
      { k: 'panik', s: 'Baskında ne yapıyorsun?', a: ['Deponun orası sağlam, içeri alıyorum dükkândakileri. Geçen sefer on sekiz kişiydik.', 'Herkes una koşuyor önce. Niye un, ben de bilmiyorum.'], y: ['Depoya su koydum, ne olur ne olmaz.'] }
    ],
    veda: ['İyi günler.', 'Yine bekleriz.', 'Kolay gelsin.']
  },
  bakkal: {
    k: 'bakkal', ad: 'BAKKAL HÜSEYİN', tur: 'esnaf', perde: 0.84, gor: { yasli: true, biyik: true, gozluk: true, ust: '#6a5a3a', onluk: true },
    tanis: ['Hoş geldin. Ne lazım?', 'Hüseyin ben. Kırk senedir buradayım. Otur istersen, tabure orada.', { s: [['İşler nasıl amca?', ['Veresiye çok. Yazıyorum deftere, bakalım.'], { yakin: 1 }], ['Market açılınca zorlanmadın mı?', ['Zorlandım. Ama sigara, ekmek, sohbet. Onlar burada.'], { yakin: 1 }]] }],
    selam: { sabah: ['Hayırlı sabahlar. İlk müşteri sensin.'], gun: ['Buyur komutan.', 'Hoş geldin, serin içerisi.'], aksam: ['İyi akşamlar. Ne vereyim?'], gece: ['Yukarıda oturuyorum, ses duyunca indim.'] }, ortam: asker,
    mal: [{ ad: 'Helva ekmek', f: 15, e: { can: 15 }, soz: ['Bol koydum helvayı.'] }, { ad: 'Gazoz', f: 8, e: { can: 5 }, soz: ['Dur açayım.'] }, { ad: 'Bir paket sigara', f: 45, e: { esya: 'sigara' }, soz: ['Çok içme şunu ya.'] }, { ad: 'Peynir, zeytin, domates', f: 28, e: { can: 22 }, soz: ['Burada ye istersen, ekmek de vereyim.'] }],
    konular: [
      { k: 'defter', s: 'Borçlular ödüyor mu?', a: ['Kimi ödüyor, kimi kaçıyor. Cemil\'in borcu iki sayfa oldu.', { s: [['Hesabını ben kapatayım. (50 ₺)', ['Yok, olmaz. Duyarsa bozulur adam. Sağ ol ama.'], { yakin: 3 }], ['Sıkıştırsana biraz.', ['Sıkıştırsam ne olacak, maaş almıyor ki.'], { yakin: 1 }]] }], y: ['Cemil beş lira getirdi dün. Sonra on liralık aldı.'] },
      { k: 'market', s: 'Marketle aran nasıl?', a: ['İlk başta kızdım. Sonra sel oldu, Gülten geldi unumu taşıdı benimle. Kız iyi kız.'], y: ['Gülten\'de yoksa bana yolluyor, bende yoksa ona.'] },
      { k: 'tursu', s: 'Turşu kendi yapımın mı?', a: ['Hanımın. Al bir tane, tadına bak.', { etki: { can: 6, yakin: 1 } }], y: ['Bu sene acı oldu biraz.'] }
    ],
    veda: ['Hadi güle güle.', 'Yine uğra.', 'Kapıyı ört, soğuk giriyor.']
  },
  firin: {
    k: 'firin', ad: 'FIRINCI BEKİR', tur: 'esnaf', perde: 0.8, gor: { biyik: true, baslik: 'onlukkep', ust: '#e6e0d0' },
    tanis: ['Kapıyı ört kapıyı, hamur soğuyor.', 'Hoş geldin. Elim un, tokalaşamıyorum. Bekir ben.', { s: [['Kaçta kalkıyorsun?', ['Üçte. Alıştım artık.'], { yakin: 1 }], ['Mis gibi kokuyor.', ['Yeni çıktı. Sıcakken al bir tane.'], { yakin: 1 }]] }],
    selam: { sabah: ['Sıcak ekmek var, yeni çıktı!'], gun: ['Hoş geldin komutan.', 'Buyur, öğlen postası hazır.'], aksam: ['Az kaldı ekmek, acele et.'], gece: ['Hamur yoğuruyorum. Gir gir.'] }, ortam: asker,
    mal: [{ ad: 'Sıcak ekmek', f: 6, e: { can: 10 }, soz: ['Dikkat et, elin yanar.'] }, { ad: 'Simit', f: 5, e: { can: 7 }, soz: ['Al, bu da gevrek olanından.'] }, { ad: 'Kıymalı pide', f: 35, e: { can: 28 }, soz: ['Beş dakika bekle... Tamam, oldu.'] }, { ad: 'Birliğe yirmi ekmek', f: 90, e: { moral: 2, yakin: 2 }, soz: ['Yirmi beş koydum. Turgut bırakır size.'] }],
    konular: [
      { k: 'maya', s: 'Ekmeğin niye bu kadar güzel?', a: ['Mayası eski. Dedemden kalma, her gün besliyoruz. Depremde evden önce onu çıkardım, hanım hâlâ kızar.'], y: ['Bugün hamur iyi tuttu.'] },
      { k: 'sultanoglu', s: 'Rıfat burada mı çalışıyor?', a: ['Evet, içeride. İyi çocuk, eli hızlı. Kardeşi askerde diye morali bozuk.', 'Arada bir ekmek ayırıyor, İsmail gelirse diye. Akşam olunca kendi yiyor.'], y: ['Rıfat bugün izinli, annesine gitti.'] },
      { k: 'ates', s: 'Baskında fırın duruyor mu?', a: ['Durursa ekmek olmaz. Bir kere durdu, baca tıkandı. Sabah kapıda kuyruk, içeride ekmek yok. Bir daha olmasın diye odunu yedekli tutuyorum.'], y: ['Odun az kaldı. Turgut getirecek.'] }
    ],
    veda: ['Kapıyı ört!', 'Hadi afiyet olsun.', 'Güle güle komutan.']
  },
  kasap: {
    k: 'kasap', ad: 'KASAP DURMUŞ', tur: 'esnaf', perde: 0.72, gor: { biyik: true, ust: '#d8d2c6', onluk: true, sacTip: 2 },
    tanis: ['Buyur, hoş geldin.', 'Durmuş ben. Köfte mi istersin, sucuk mu? İkisi de taze.', { s: [['Hayvanı nereden alıyorsun?', ['Yaşar\'dan, bir de yukarı köyden. Hepsi buranın.'], { yakin: 1 }], ['İşler nasıl?', ['Et pahalı, millet kıyma alıyor yüz gram, iki yüz gram.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın. Et yeni geldi.'], gun: ['Gel komutan, hoş geldin.', 'Buyur.'], aksam: ['Bugün iyi sattık, az kaldı.'], gece: ['Dolabı temizliyordum.'] }, ortam: asker,
    mal: [{ ad: 'Köfte ekmek', f: 40, e: { can: 32 }, soz: ['Soğanlı mı? Soğanlı yaptım.'] }, { ad: 'Sucuk ekmek', f: 34, e: { can: 26 }, soz: ['Kendi sucuğum. Marketteki gibi değil.'] }, { ad: 'Birliğe kavurma', f: 120, e: { can: 15, moral: 3, yakin: 2 }, soz: ['Tenekeyi bitirince geri getirin ama.'] }],
    konular: [
      { k: 'kedi', s: 'Bu kedi senin mi?', a: ['Yok, kendi geliyor. Her gün aynı saatte. Vermezsem kapıda bağırıyor.'], y: ['Kedi doğurdu. Dört tane. Artık beşine veriyorum.'] },
      { k: 'gures', s: 'Güreşçiymişsin.', a: ['On sene güreştim. Belim gidince bıraktım. İki madalya var, içeride asılı.', { s: [['Bizim çocuklara öğretsene.', ['Olur, getir. Pazar günü boşum.'], { yakin: 2 }], ['Hâlâ iri yarısın.', ['Göbek o, göbek.'], { yakin: 1 }]] }], y: ['Pazar günü güreş var harman yerinde, gel.'] },
      { k: 'bicak', s: 'Kasaturamı biler misin?', a: ['Ver. Oo, körelmiş bu.', '* Masata üç beş kere vuruyor.', 'Al, dikkat et şimdi.', { etki: { yakin: 1 } }], y: ['Getir, bir daha bakayım.'] }
    ],
    veda: ['Hadi eyvallah.', 'Afiyet olsun.', 'Yine bekleriz komutan.']
  },
  eczane: {
    k: 'eczane', ad: 'ECZACI VEDAT', tur: 'esnaf', perde: 0.95, gor: { gozluk: true, yasli: true, ust: '#eef0ec', sacTip: 2 },
    tanis: ['Buyurun, hoş geldiniz.', 'Vedat ben. Hastanenin ilacı da benden gidiyor, sizin sargılar da.', { s: [['Sargı var mı?', ['Var. Fazla da almayın, hastaneye kalsın.'], { yakin: 1 }], ['Teşekkürler, bakınıyorum.', ['Tabii, buyurun.']]] }],
    selam: { sabah: ['Günaydın.'], gun: ['Hoş geldiniz komutanım.', 'Buyurun.'], aksam: ['Nöbetçi benim yine.'], gece: ['Zili duydum, geldim. Ne lazım?'] },
    olay: (c) => (c.can < 45 ? ['Oturun oturun. Melek, pansuman getir!', { etki: { can: 30 } }, 'Tamam. Bunu yarın değiştirtin.'] : null),
    mal: [{ ad: 'Sargı bezi', f: 40, e: { esya: 'sargi' }, soz: ['Sıkı sarın ama kolu morartmasın.'] }, { ad: 'Ağrı kesici ve vitamin', f: 25, e: { can: 25 }, soz: ['Tok karnına alın.'] }, { ad: 'Kalın yün çorap', f: 18, e: { can: 4, moral: 1, yakin: 1 }, soz: ['Ayağınızı kuru tutun, mantar olursunuz.'] }],
    konular: [
      { k: 'melek', s: 'Melek ne zamandır yanında?', a: ['İki sene oldu. Okulu bitirince gidecek, üzülüyorum şimdiden.', 'Bir de Orhan geliyor, sürekli aspirin alıyor. Başı ağrımıyor onun.'], y: ['Orhan bugün aspirin almadı, Melek\'le konuştu. Şükür.'] },
      { k: 'yokluk', s: 'Bulamadığın ilaç var mı?', a: ['İnsülin. Soğuk gelmesi lazım, yolda kalınca bozuluyor. Üç hastam var.', { s: [['Garnizon aracıyla getirtelim.', ['Yapabilir misiniz? İkmale söyleyin, çok büyük iş olur.'], { yakin: 3 }], ['Geçmiş olsun.', ['Sağ olun.']]] }], y: ['İnsülin geldi. Buzdolabına koydum hemen.'] },
      { k: 'ogut', s: 'Uyuyamıyorum bu aralar.', a: ['Kaç bardak çay içiyorsunuz? ...Belli. Akşam beşten sonra içmeyin.', 'Olmazsa gelin, hafif bir şey veririm.'], y: ['Uyuyabildiniz mi?'] }
    ],
    veda: ['Geçmiş olsun.', 'İyi günler.', 'Sağlıcakla.']
  },
  berber: {
    k: 'berber', ad: 'BERBER SELAHATTİN', tur: 'esnaf', perde: 1.0, gor: { biyik: true, ust: '#3f6a86', sacTip: 1 },
    tanis: ['Hoş geldiniz, sıra yok, buyurun geçin.', 'Selahattin. Asker tıraşı mı, normal mi?', { s: [['Kısa olsun yeter.', ['Üç numara vururum, on dakika.'], { yakin: 1 }], ['Tıraş değil, uğradım.', ['Otur o zaman, çay söyleyeyim.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın, ilk müşterisiniz.'], gun: ['Hoş geldiniz komutanım. Ense uzamış.', 'Buyurun.'], aksam: ['Kapatıyordum, neyse, geç otur.'], gece: ['Bu saatte tıraş mı?'] }, ortam: asker,
    mal: [{ ad: 'Saç sakal tıraşı', f: 30, e: { can: 10, moral: 1, yakin: 1 }, soz: ['* On beş dakika oturuyorsun. İyi geliyor.', 'Sıhhatler olsun.'] }, { ad: 'Sıcak havlu ve kolonya', f: 10, e: { can: 6 }, soz: ['Aç elini. Tamam.'] }],
    konular: [
      { k: 'haber', s: 'Ne var ne yok çarşıda?', a: (c) => ['Çaycıyla kahveci küs yine. Şeker yüzünden.', c.kill > 10 ? 'Sizi konuşuyorlar bir de. "İyi komutan" diyorlar.' : 'Sizi soruyorlar, "yeni komutan nasıl" diye. "Daha tıraşa gelmedi" dedim.'], y: ['Muhtarla kardeşi barışmış.', 'Dün bir yabancı geldi. Otel sordu. Burada otel mi var?'] },
      { k: 'kuscu', s: 'Kuş ötmüyor mu?', a: ['Patlamalardan sonra sustu. Yem yiyor ama ötmüyor. Veteriner "korkmuş" dedi.'], y: ['Sabah iki kere öttü! Sonra yine sustu.'] },
      { k: 'usta', s: 'Mesleği nereden öğrendin?', a: ['Askerde. Bölük berberi terhis oldu, bana verdiler makineyi. İlk hafta kimseyi tanınacak hâlde bırakmadım.'], y: ['Oğlan da öğreniyor. Kendi kafasında denedi.'] }
    ],
    veda: ['Sıhhatler olsun.', 'Yine bekleriz.', 'Selam söyleyin.']
  },
  terzi: {
    k: 'terzi', ad: 'TERZİ NECMETTİN', tur: 'esnaf', perde: 0.9, gor: { yasli: true, gozluk: true, ust: '#3a3a4a', sacTip: 2 },
    tanis: ['Hoş geldiniz. Bir saniye, iğneyi bırakayım.', 'Necmettin. Ceketinizin omzu düşük, onu bir alalım.', { s: [['Uğraşma, idare eder.', ['Olmaz, gözüm takılıyor.'], { yakin: 1 }], ['Ne kadar sürer?', ['Yarım saat.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın.'], gun: ['Buyurun komutanım.', 'Hoş geldiniz.'], aksam: ['Göz görmüyor bu saatte. Yarına bırakacağım.'], gece: ['Garnizonun parkaları, yetişmiyor.'] }, ortam: asker,
    mal: [{ ad: 'Üniforma tamiri', f: 25, e: { can: 5, moral: 1 }, soz: ['İçten diktim, belli olmaz.'] }, { ad: 'Yün atkı', f: 38, e: { can: 6, moral: 1, yakin: 1 }, soz: ['Hanım ördü. Sıcak tutar.'] }],
    konular: [
      { k: 'damatlik', s: 'Vitrindeki damatlık kimin?', a: ['Halil\'in kardeşinin. Halil kaybolunca düğünü ertelediler. Parasını verdi, almadı. Duruyor orada.'], y: ['Damat provaya geldi. Zayıflamış.'] },
      { k: 'serife', s: 'Şerife Abla\'yla mı çalışıyorsun?', a: ['O dikiyor, ben kesiyorum. Benden iyi diker, kendisine söyleme.'], y: ['Bu ay yirmi parka diktik ikimiz.'] },
      { k: 'moda', s: 'Gençler geliyor mu?', a: ['Nerede. Hepsi hazır alıyor. Paça kısaltmaya geliyorlar bir tek.'], y: ['Bugün beş paça kısalttım.'] }
    ],
    veda: ['Güle güle kullanın.', 'İyi günler.', 'Sökülürse getirin.']
  },
  manav: {
    k: 'manav', ad: 'MANAV RIZA', tur: 'esnaf', perde: 0.94, gor: { baslik: 'kasket', renk: '#3f5a3a', ust: '#6a7a4a', biyik: true },
    tanis: ['Gel gel, karpuz kesiyorum, tadına bak.', 'Rıza ben. Hepsi bizim tarla, dışarıdan mal almıyorum.', { s: [['Güzelmiş. Ne kadar?', ['Sana ucuz yaparız.'], { yakin: 1 }], ['Tarla hatta yakın mı?', ['Yakın. Yarısını ekemiyorum, mayın var diyorlar.'], { yakin: 1 }]] }],
    selam: { sabah: ['Taze geldi, tarladan şimdi topladım.'], gun: ['Buyur komutan, ne vereyim?', 'Hoş geldin.'], aksam: ['Akşam fiyatı, yarı yarıya.'], gece: ['Kasaları içeri alıyordum.'] }, ortam: asker,
    mal: [{ ad: 'İki elma, bir avuç üzüm', f: 12, e: { can: 12 }, soz: ['Yıkadım, yiyebilirsin.'] }, { ad: 'Dilim karpuz', f: 8, e: { can: 9 }, soz: ['Al peçete.'] }, { ad: 'Birliğe sebze kasası', f: 70, e: { moral: 2, yakin: 2 }, soz: ['Domates, biber, patlıcan. Üstüne maydanoz da koydum.'] }],
    konular: [
      { k: 'tarla', s: 'Mayınlı yer çok mu?', a: ['Kırmızı bez bağladılar, ondan ötesi yasak. En iyi toprak orada tabii.', { s: [['Temizletmeye çalışacağım.', ['Yap da ilk kasa senin.'], { yakin: 3 }], ['Sakın geçmeyin.', ['Geçmiyoruz, köpek bile geçmiyor.'], { yakin: 1 }]] }], y: ['Biraz temizlemişler, iki sıra daha ekebildim.'] },
      { k: 'fiyat', s: 'Her şey çok pahalı.', a: ['Mazot pahalı, ben ne yapayım. İnan bana da bir şey kalmıyor.'], y: ['Domates ucuzladı bu hafta.'] },
      { k: 'sarma', s: 'Asma yaprağı var mı?', a: ['Vardı, Bakkal Hüseyin aldı hepsini.'], y: ['Yaprak yarına gelir.'] }
    ],
    veda: ['Hadi afiyet olsun.', 'Bereket versin.', 'Yine gel komutan.']
  },
  kirtasiye: {
    k: 'kirtasiye', ad: 'KIRTASİYECİ SAADET', tur: 'kadin', perde: 1.14, gor: { kadin: true, yasli: true, gozluk: true, ust: '#5a6a7a', sac: '#b8b2a6' },
    tanis: ['Hoş geldiniz. Kalem mi bakıyorsunuz?', 'Saadet. Kütüphanedeydim, orası kapanınca burayı açtım. Kitaplar arkada, isteyene veriyorum.', { s: [['Bir roman alsam?', ['Alın, okuyunca getirin.'], { yakin: 1 }], ['Kütüphane niye kapandı?', ['Çatısı aktı, kimse yaptırmadı.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın. Çocuklar yeni gitti, ortalık dağınık.'], gun: ['Hoş geldiniz.', 'Buyurun.'], aksam: ['Kapatmadan yetiştiniz.'], gece: ['Kitaba dalmışım, saatin farkında değilim.'] }, ortam: asker,
    mal: [{ ad: 'Defter ve kalem (okula)', f: 30, e: { yakin: 2, moral: 1 }, soz: ['Nazlı Hanım\'a veririm ben. Çok sevinecek.'] }, { ad: 'Ödünç roman', f: 0, e: { can: 3, moral: 1 }, soz: ['Bu güzel, polisiye. Sonunu söylemeyeyim.'] }, { ad: 'Kartpostal', f: 6, e: { yakin: 1, moral: 1 }, soz: ['Pulu da içinde. Yazın, postaya ben veririm.'] }],
    konular: [
      { k: 'kitap', s: 'Askerler kitap alıyor mu?', a: ['Alıyorlar. Biri arıcılık kitabı aldı geçen. Mevzide arı mı besliyor, anlamadım.'], y: ['Arıcılık kitabı geri geldi. Üstüne çay dökmüş.'] },
      { k: 'yazi', s: 'Ne yazıyorsunuz oraya?', a: ['Günlük tutuyorum. Kasabada ne oldu ne bitti. Merak eden olur ileride diye.', { s: [['Beni de yazdınız mı?', ['Yazdım tabii. İyi şeyler yazdım, korkmayın.'], { yakin: 2 }], ['Okuyabilir miyim?', ['Olmaz. Herkes var içinde.'], { yakin: 1 }]] }], y: ['Bugüne daha bir şey yazmadım.'] },
      { k: 'elifboya', s: 'Elif için boya lazım.', a: ['Biliyorum, mavisi bitmiş. Ayırdım bir kutu. Annesi gelsin alsın, para istemiyorum.', { etki: { yakin: 2 } }], y: ['Elif aldı boyayı. Bana da resim getirdi.'] }
    ],
    veda: ['Kolay gelsin.', 'Kitabı unutmayın.', 'İyi günler.']
  },
  cayevi: {
    k: 'cayevi', ad: 'OCAKÇI ŞÜKRÜ', tur: 'esnaf', perde: 0.9, gor: { biyik: true, ust: '#7a5a3a', onluk: true },
    tanis: ['Hoş geldin komutan. Çay?', 'Şükrü ben. Demli mi olsun, açık mı?', { s: [['Demli.', ['Tamamdır. İlk çay benden.'], { yakin: 1 }], ['Açık olsun.', ['Peki. Hikmet Amca duymasın.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın, yeni demledim.'], gun: ['Hoş geldin, geç otur.', 'Buyur komutan.'], aksam: ['Akşam kalabalık, bak yer varsa otur.'], gece: ['Son demlik. İçer misin?'] }, ortam: asker,
    mal: [{ ad: 'Tavşan kanı çay', f: 5, e: { esya: 'cay', can: 6 }, soz: ['Buyur. Şeker orada.'] }, { ad: 'Közde Türk kahvesi', f: 12, e: { esya: 'kahve', can: 6 }, soz: ['Orta yaptım. Sıcak, dikkat et.'] }, { ad: 'Çay ve simit', f: 14, e: { esya: 'cay', can: 14 }, soz: ['Simit de taze.'] }, { ad: 'Herkese benden çay', f: 60, e: { yakin: 3, moral: 1, can: 6 }, soz: ['Beyler! Çaylar komutandan!'] }],
    konular: [
      { k: 'kus', s: 'Karşıdaki kahveciyle küs müsünüz?', a: ['Küsüz evet. "Benim şekeri aldın" dedi. Bir kase şeker ya, bir kase!'], y: ['Selam verdi dün. Aldım selamını, o kadar.', 'Barıştık. Yine küstük.'] },
      { k: 'duyum', s: 'Burada neler konuşuluyor?', a: (c) => [c.fuzeAtilan > 0 ? 'Füzeleri konuşuyorlar. Kimi sevindi kimi korktu.' : 'Hep aynı şey. "Bu gece gelirler mi, gelmezler mi."', 'Geçen biri geldi, tanımıyorum. Asker sayısını soruyordu. Bir şey demedim, haberiniz olsun.', { etki: { yakin: 1 } }], y: ['O adam bir daha gelmedi.', 'Futbol konuşuyorlar bugün. İyi iyi.'] },
      { k: 'ocak', s: 'Sabah kaçta açıyorsun?', a: ['Beşte. Fırıncı geliyor, çoban geliyor. Bir de sizin nöbetten çıkanlar.'], y: ['Tüp bitti bugün, odunla demledim.'] }
    ],
    veda: ['Eyvallah komutan.', 'Yine bekleriz.', 'Bardak masada kalsın.']
  },
  kiraathane: {
    k: 'kiraathane', ad: 'KIRAATHANECİ NURETTİN', tur: 'esnaf', perde: 0.82, gor: { yasli: true, sakal: true, ust: '#3f4a3a', baslik: 'fes' },
    tanis: ['Hoş geldiniz, buyurun geçin.', 'Nurettin. Burada kâğıt oynanır, tavla oynanır, kavga edilmez. O kadar.', { s: [['Bir el tavla atar mıyız?', ['Atarız ama ben fena oynarım, baştan söyleyeyim.'], { yakin: 1 }], ['Kahven meşhurmuş.', ['Öyle diyorlar. Bir tane yapayım.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın. Daha kimse yok.'], gun: ['Buyurun komutanım.', 'Hoş geldiniz.'], aksam: ['Kalabalık bugün. Şurası boş.'], gece: ['Kapatıyordum. Bir çay için de öyle gidin.'] }, ortam: asker,
    mal: [{ ad: 'Bir bardak çay', f: 5, e: { esya: 'cay', can: 6 }, soz: ['Afiyet olsun.'] }, { ad: 'Orta şekerli kahve', f: 12, e: { esya: 'kahve', can: 6 }, soz: ['Suyunu da getirdim.'] }, { ad: 'Oralet ve kurabiye', f: 10, e: { can: 10 }, soz: ['Portakallı kaldı bir tek.'] }],
    konular: [
      { k: 'seker', s: 'Şükrü\'yle ne oldu?', a: ['Şekerimi aldı, geri getirmedi. Yirmi sene önce de tepsimi almıştı.'], y: ['Tepsiyi getirdi! Şekeri getirmedi.'] },
      { k: 'okey', s: 'Kim iyi oynuyor burada?', a: ['Hikmet. Ama hile yapıyor. Herkes biliyor, bir şey demiyoruz.'], y: ['Dün Hikmet\'i yendiler. İki saat konuşmadı.'] },
      { k: 'tv', s: 'Televizyonda haber var mı?', a: ['Bizden hiç bahsetmiyorlar. İki dakika söylediler geçen, adımızı da yanlış söylediler.'], y: ['Yine bir şey demediler.'] }
    ],
    veda: ['Güle güle.', 'Yine buyurun.', 'Allah kolaylık versin.']
  },
  bufe: {
    k: 'bufe', ad: 'BÜFECİ İLYAS', tur: 'esnaf', perde: 1.08, gor: { sacTip: 1, ust: '#2f6a5a' },
    tanis: ['Buyur abi, ne vereyim?', 'Aa komutanım, pardon. İlyas ben.', { s: [['Simit var mı?', ['Var, sabahtan ama.'], { yakin: 1 }], ['Gazete geliyor mu?', ['Üç gün sonra geliyor. Eski haber yani.'], { yakin: 1 }]] }],
    selam: { her: ['Buyurun komutanım.', 'Hoş geldiniz. Soğuk bir şey?', 'Selam komutanım, naber?'] }, ortam: asker,
    mal: [{ ad: 'Simit', f: 5, e: { can: 7 }, soz: ['Al komutanım.'] }, { ad: 'Köpüklü gazoz', f: 8, e: { can: 5 }, soz: ['Soğuk, soğuk.'] }, { ad: 'Fındıklı çikolata', f: 10, e: { can: 6 }, soz: ['Son iki tane kalmıştı.'] }],
    konular: [
      { k: 'meydan', s: 'Meydanda ne var ne yok?', a: ['Bayram için sahne kuracaklardı, vazgeçtiler. Güvenlik diye.', 'Yazık oldu, çocuklar bekliyordu.'], y: ['Sessiz bugün. İş yok.'] },
      { k: 'hayal', s: 'Hep burada mı kalacaksın?', a: ['Yok ya. Para biriktiriyorum, şehirde bir yer açacağım. Tost falan.', { s: [['Açarsan gelirim.', ['Sana bedava komutanım.'], { yakin: 2 }], ['Burada da lazımsın.', ['Annem de öyle diyor.'], { yakin: 1 }]] }], y: ['Bir tost makinesi aldım. Başlangıç.'] },
      { k: 'goz', s: 'Dikkatini çeken biri oldu mu?', a: ['Dün bir araba geçti iki kere, camları siyah. Plakasını yazdım, bir yerdeydi... Hah, al.', { etki: { yakin: 2 } }], y: ['O araba yine geçmedi.'] }
    ],
    veda: ['Eyvallah komutanım.', 'Kolay gelsin.', 'Görüşürüz.']
  }
};

export const PAZARCI = {
  sebze: [
    { k: 'pz-zehra', ad: 'PAZARCI ZEHRA', tur: 'kadin', perde: 1.25, gor: { kadin: true, baslik: 'esarp', renk: '#a83a4a', ust: '#5a6a3a' },
      tanis: ['Gel komutanım gel, domates taze!', 'Zehra ben. Üç gündür buradayım, sesim gitti bağırmaktan.'], selam: { her: ['Buyur komutanım!', 'Geldin mi? Bak biberler çok güzel bugün.'] }, ortam: asker,
      mal: [{ ad: 'Domates, biber, ekmek arası', f: 14, e: { can: 14 }, soz: ['Tuz da attım.'] }, { ad: 'Kasa kasa sebze (birliğe)', f: 65, e: { moral: 2, yakin: 2 }, soz: ['Akşama yollarım sizin oraya.'] }],
      konular: [{ k: 'is', s: 'Satış nasıl?', a: ['Eh. Öğlene kadar iyi, sonra kimse kalmıyor. Baskın olur diye erken gidiyorlar.'], y: ['Bugün iyi sattım valla.'] }, { k: 'koy', s: 'Hangi köydensin?', a: ['Yukarı köyden. Eşeği satınca minibüsle geliyorum, Turgut kasaları tavana bağlıyor.'], y: ['Bir kasa düştü yolda bugün.'] }],
      veda: ['Bereket versin!', 'Yine gel komutanım!'] },
    { k: 'pz-sabri', ad: 'PAZARCI SABRİ', tur: 'emekli', perde: 0.76, gor: { yasli: true, sakal: true, baslik: 'kasket', renk: '#5a4a34', ust: '#6a5a42' },
      tanis: ['Patates, soğan. Başka bir şey yok bende.', 'Sabri ben.'], selam: { her: ['Hoş geldin.', 'Buyur evlat.'] }, ortam: asker,
      mal: [{ ad: 'Közlenmiş patates', f: 10, e: { can: 16 }, soz: ['Sıcak, sıcak. Elin yanmasın.'] }, { ad: 'Bir baş soğan', f: 3, e: { can: 3 }, soz: ['Soğanı ne yapacaksın? Neyse, al.'] }],
      konular: [{ k: 'patates', s: 'Bu sene hasat nasıl?', a: ['Kötü. Yağmur vakitsiz yağdı, yarısı çürüdü.'], y: ['Kalanı satıp bitireyim diyorum.'] }, { k: 'oglan', s: 'Tek başına mı geldin?', a: ['Oğlan gelecekti, uyuyakalmış. Yirmi beş yaşında adam.'], y: ['Bugün oğlan geldi. Şimdi de telefonla oynuyor.'] }],
      veda: ['Hadi sağ ol.', 'Güle güle.'] },
    { k: 'pz-ikizler', ad: 'KADİR İLE NAZMİ', tur: 'genc', perde: 1.04, gor: { sacTip: 0, ust: '#4a6a8a', biyik: true },
      tanis: ['Hoş geldin komutanım. Kadir ben, Nazmi arabada, uyuyor.'], selam: { her: ['Hoş geldin. Nazmi yok yine.', 'Buyur komutanım.'] }, ortam: asker,
      mal: [{ ad: 'Salatalık, tuz, limon', f: 6, e: { can: 7 }, soz: ['Soydum, tuzladım.'] }, { ad: 'Kocaman bir nar', f: 9, e: { can: 9 }, soz: ['Üstünü boyar, dikkat et.'] }],
      konular: [{ k: 'ikiz', s: 'İkiz misiniz?', a: ['Evet. Annem bile karıştırıyor. Askerde o benim yerime nöbet tuttu bir kere, kimse anlamadı.'], y: ['Nazmi uyandı, siftah yaptı, yine yattı.'] }, { k: 'yol', s: 'Yol nasıldı?', a: ['İki kere çevirdiler. Jandarma, kimlik sordu. Olsun, sorsunlar.'], y: ['Bugün rahat geldik.'] }],
      veda: ['Eyvallah komutanım.', 'Nazmi\'nin de selamı var.'] },
    { k: 'pz-hediye', ad: 'HEDİYE ANA', tur: 'kadin', perde: 1.0, gor: { kadin: true, yasli: true, baslik: 'esarp', renk: '#5a7a4a', ust: '#6a5a4a' },
      tanis: ['Gel yavrum. Mısır var, haşlanmış.', 'Hediye derler bana.'], selam: { her: ['Hoş geldin yavrum.', 'Yine mi zayıfladın sen?'] }, ortam: asker,
      mal: [{ ad: 'Haşlanmış mısır', f: 7, e: { can: 11 }, soz: ['Tuzunu az koydum.'] }, { ad: 'Kurutulmuş ıhlamur (birliğe)', f: 24, e: { can: 5, moral: 1, yakin: 1 }, soz: ['Boğazı ağrıyana kaynatın, iyi gelir.'] }],
      konular: [{ k: 'torun', s: 'Torunların var mı?', a: ['Dokuz tane. Üçü asker. Birine kızamıyorum artık, hepsi benden uzun.'], y: ['Torunlardan biri aradı bugün.'] }, { k: 'ihlamur', s: 'Ihlamuru nereden topluyorsun?', a: ['Bizim bahçede. Eskiden dere kenarından toplardık, oraya gidemiyoruz artık.'], y: ['Bu sene az oldu ıhlamur.'] }],
      veda: ['Allah korusun yavrum.', 'Hadi güle güle.'] }
  ],
  peynir: [
    { k: 'pz-nebahat', ad: 'NEBAHAT ABLA', tur: 'kadin', perde: 1.1, gor: { kadin: true, baslik: 'esarp', renk: '#e0d6c0', ust: '#6a4a3a' },
      tanis: ['Tadına bak bir, sonra alırsın. Al.', 'Nebahat ben. Peynir de bal da kendi malımız.'], selam: { her: ['Hoş geldin, bak bu yeni.', 'Buyur komutanım.'] }, ortam: asker,
      mal: [{ ad: 'Bal kaymak ekmek', f: 26, e: { can: 26 }, soz: ['Üstüne dökülmesin.'] }, { ad: 'Kalıp peynir', f: 38, e: { can: 18, moral: 1 }, soz: ['Beze sardım, serin yerde tut.'] }],
      konular: [{ k: 'ari', s: 'Arılar nasıl?', a: ['Patlamalardan sonra iki kovan kaçtı. Arı bile duramıyor.'], y: ['Bir kovan geri geldi, inanmazsın.'] }, { k: 'koca', s: 'Kocan nerede?', a: ['Hayvanların başında. Pazarı sevmiyor, "sen git" diyor.'], y: ['Bugün o da geldi. Yarım saat durdu, sıkıldı gitti.'] }],
      veda: ['Hadi afiyet olsun.', 'Bezi geri getir ha.'] },
    { k: 'pz-lutfu', ad: 'MANDIRACI LÜTFÜ', tur: 'emekli', perde: 0.8, gor: { yasli: true, biyik: true, baslik: 'kasket', renk: '#5a5a4a', ust: '#8a7a5a' },
      tanis: ['Ayran içer misin? Soğuk.', 'Lütfü. Kırk ineğim var, tanımadığım yok.'], selam: { her: ['Hoş geldin.', 'Gel, ayran koyayım.'] }, ortam: asker,
      mal: [{ ad: 'Köpüklü ayran', f: 6, e: { can: 8 }, soz: ['Buyur, bardağı bırak kalsın.'] }, { ad: 'Tereyağlı bazlama', f: 18, e: { can: 18 }, soz: ['Yağı bol sürdüm.'] }],
      konular: [{ k: 'sut', s: 'Sütü kime veriyorsun?', a: ['Yarısı size geliyor, garnizona. Parasını geç veriyorlar ama veriyorlar.'], y: ['Garnizon bu ay erken ödedi. Şaşırdım.'] }, { k: 'inek', s: 'Hayvanlar korkuyor mu?', a: ['Korkuyor tabii, sütten kesiliyorlar. Radyo açıyorum ahırda, biraz iyi geliyor.'], y: ['Radyo bozuldu, süt düştü yine.'] }],
      veda: ['Kolay gelsin.', 'Hadi eyvallah.'] }
  ],
  kumas: [{ k: 'pz-kumasci', ad: 'KUMAŞÇI TAHSİN', tur: 'esnaf', perde: 0.98, gor: { biyik: true, ust: '#7a4a7a', baslik: 'bere', renk: '#5a3a5a' },
    tanis: ['Buyurun, bakın, bakmak bedava.', 'Tahsin ben. Haftanın üç günü buradayım.'], selam: { her: ['Hoş geldiniz.', 'Battaniye geldi yeni, bakın isterseniz.'] }, ortam: asker,
    mal: [{ ad: 'İşlemeli mendil', f: 15, e: { yakin: 1, moral: 1 }, soz: ['Hediye mi? Paket yapayım.'] }, { ad: 'Kalın battaniye (birliğe)', f: 85, e: { moral: 2, yakin: 2 }, soz: ['Kalın bu, sığınakta iyi olur.'] }],
    konular: [{ k: 'dolas', s: 'Başka nerelere gidiyorsun?', a: ['Beş kasaba geziyorum. En çok burada satıyorum, inanır mısın. Başka gelen satıcı yok çünkü.'], y: ['Öbür kasabada hiç satamadım.'] }, { k: 'duy', s: 'Yollarda ne duyuyorsun?', a: ['Herkes sizi soruyor, "orası dayanıyor mu" diye. Dayanıyor diyorum.'], y: ['Yolda bir şey yoktu bu sefer.'] }],
    veda: ['Hayırlı işler.', 'Güle güle kullanın.'] }],
  bakir: [{ k: 'pz-bakirci', ad: 'BAKIRCI MEMDUH', tur: 'emekli', perde: 0.7, gor: { yasli: true, biyik: true, ust: '#5a3f2a', sacTip: 2 },
    tanis: ['Ha? Yüksek konuş, kulağım duymuyor. Elli sene çekiç salladım.', 'Memduh.'], selam: { her: ['Hoş geldin.', 'Efendim? Haa, sen misin.'] }, ortam: asker,
    mal: [{ ad: 'El dövme cezve', f: 55, e: { esya: 'kahve', moral: 1, yakin: 1 }, soz: ['İçinde kahvesi de hazır, dene.'] }, { ad: 'Matara kılıfı', f: 20, e: { can: 4, moral: 1 }, soz: ['Suyu serin tutar.'] }],
    konular: [{ k: 'kovan', s: 'Bu saksılar kovandan mı?', a: ['He, top kovanı. Çocuklar getiriyor. Saksı yapıyorum, çiçek ekiyorlar.', { s: [['Patlamamış olana dokunma sakın.', ['Biliyorum biliyorum. Getirene de kızdım.'], { yakin: 1 }], ['Güzel fikir.', ['Efendim? Haa. Sağ ol.'], { yakin: 1 }]] }], y: ['On dokuz tane oldu.'] }, { k: 'cirak', s: 'Çırağın yok mu?', a: ['Vardı, askere gitti. Sizdedir belki. Adı Yunus.'], y: ['Yunus mektup yazmış, "ustam kolum kuvvetlendi" diyor.'] }],
    veda: ['Hadi sağlıcakla.', 'Ne dedin? Haa, güle güle.'] }]
};

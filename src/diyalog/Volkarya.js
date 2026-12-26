/* ============================================================
   Volkarya.js — KARŞI ÜLKENİN İNSANLARI

   Drenova sokaklarında konuşulanlar ve hücredeki mareşal.
   Bağlamda c.y (yönetim: huzur, guven, erzak, direnis) ve
   c.politika bulunur; laf ona göre değişir. etki.sempati şehrin
   bize bakışını, etki.y yönetim göstergelerini oynatır.
   ============================================================ */
const K = (k, ad, perde, gor, x) => ({ k: 'v-' + k, ad, perde, tur: gor.kadin ? 'kadin' : 'isci', gor, ...x });
const iyi = (c) => (c.y?.guven ?? 40) > 55, kotu = (c) => (c.y?.direnis ?? 30) > 55;

export const VOLK_HALK = [
  K('petra', 'PETRA', 1.02, { kadin: true, ust: '#8a5a3a', sac: '#7a5a3a' }, {
    tanis: ['Fırın burası. Askersen kuyruğa gir, komutansan da gir.'], selam: { her: ['Yine mi siz? Ekmek sıcak.', (c) => (iyi(c) ? 'Gelin, size ayırdım bir tane.' : 'Ne istiyorsunuz?')] },
    konular: [
      { k: 'nasil', s: 'Şehir nasıl, Petra Hanım?', a: [(c) => (c.y?.erzak < 30 ? 'Aç. Kibar cevap mı istiyordunuz? Aç işte.' : kotu(c) ? 'Akşamları kapımı iki kere kilitliyorum. Birincisi sizin için, ikincisi size kızanlar için.' : 'Daha iyi. İnsanlar yine fiyata söylenmeye başladı, iyiye işarettir.'), { s: [['Bir ihtiyacın var mı?', ['Un, odun, bir de gece sokakta bağıran askerlerinizin susması.', { etki: { sempati: 3 } }]], ['Bize alışırsınız.', ['Alışmak kötü kelime, komutan. Dişi çekilen de alışıyor.', { etki: { sempati: -2 } }]]] }], y: ['Bildiğiniz gibi. Fırın yanıyor, ben buradayım.'] },
      { k: 'koca', s: 'Kocanızı duydum. Çok üzgünüm.', a: ['Üzgün olmanız onu getirmiyor ama... söyleyen ilk siz oldunuz.', 'Adı Marten\'di. Hamuru benden iyi yoğururdu, bunu ona hiç söylemedim.', { s: [['Şimdi söylediniz.', ['...Evet. Şimdi söyledim. Alın şu ekmeği, para istemem.', { etki: { sempati: 6, can: 10 } }]], ['Savaş bitsin diye uğraşıyorum.', ['Uğraşın. Hızlı uğraşın.', { etki: { sempati: 3 } }]]] }], y: ['Fotoğrafı orada. Selam verin geçerken.'] }],
    veda: ['Hadi, müşteri bekliyor.', 'Kapıyı kapatın, hamur üşür.'] }),
  K('saatci', 'SAATÇİ OSKAR', 0.8, { yasli: true, gozluk: true, ust: '#4a4a55', biyik: true }, {
    tanis: ['Oskar. Saatçiyim. Şehirde bir tek benim saatlerim doğru çalışıyor, gerisi propaganda.'], selam: { her: ['Saat kaç diye mi geldiniz?', 'Buyurun, dokunmayın yeter.'] },
    konular: [
      { k: 'saat', s: 'Meydandaki saat neden durmuş?', a: ['Siz geldiğinizde durdu. Kurmuyorum, sorarlarsa "bozuk" diyorum.', { s: [['Kursanız insanlar sevinir.', ['Sevinmek için erken. ...Ama belki yarın kurarım. Belki.', { etki: { sempati: 4 } }]], ['Emrediyorum, kurun.', ['Emirle kurulan saat geri kalır, komutan. Bilgi olsun.', { etki: { sempati: -4 } }]], ['Durduğu gibi kalsın.', ['Hah. Anlayan biri çıktı sonunda.', { etki: { sempati: 5 } }]]] }], y: [(c) => (iyi(c) ? 'Kurdum. Duymadınız mı, dokuzu vurdu.' : 'Hâlâ bozuk.')] },
      { k: 'vergi', s: 'İşler nasıl?', a: [(c) => (c.politika?.vergi === 'agir' ? 'Kazandığımın yarısını size veriyorum, öbür yarısını da size korkumdan harcayamıyorum.' : c.politika?.vergi === 'yok' ? 'Vergi yok dediler, inanmadım. Üç gün bekledim, gerçekten gelen olmadı. Garip insanlarsınız.' : 'Fena değil. Askerleriniz saatini kuma sokup sokup getiriyor, sağ olsunlar.')], y: ['Tik tak, komutan. İşler tik tak.'] }],
    veda: ['Saatinizi iki dakika geri almışlar, düzelttim.', 'Güle güle.'] }),
  K('mira', 'ÖĞRETMEN MİRA', 1.18, { kadin: true, ust: '#4a5a8a', sac: '#4a3322', gozluk: true }, {
    tanis: ['Merhaba. Mira Dolen. Çocukların önünde silahınızı indirirseniz sevinirim.'], selam: { her: ['Hoş geldiniz. Silah, lütfen.', 'Ders arası, konuşabiliriz.'] },
    konular: [
      { k: 'okul', s: 'Okul açık mı?', a: [(c) => (c.politika?.okul ? 'Açık. Otuz iki çocuk geldi, dördü sırf soba var diye. Olsun.' : 'Kapalı. Kapısında sizin nöbetçiniz var, kibar çocuk, ama nöbetçi.'), (c) => (c.politika?.okul ? 'Bir çocuk sordu: "Yeni komutan ödev verecek mi?" Hayır dedim, alkış koptu.' : 'Çocuklar sokakta kovan topluyor. Söyleyecek başka şeyim yok.')], y: [(c) => (c.politika?.okul ? 'Sınıf dolu, tebeşir yok.' : 'Açtığınız gün konuşalım.')] },
      { k: 'cocuk', s: 'Çocuklar bizden korkuyor mu?', a: ['Büyükler kadar değil. Dün teneffüste savaş oynuyorlardı. İki taraf da "Korhartu ben olacağım" diye kavga etti, çünkü kazanan sizsiniz.', { s: [['Buna üzüldüm.', ['Üzülmeniz iyi. Üzülmeyen birinin elinde olsaydık çok kötüydü.', { etki: { sempati: 5 } }]], ['Bir gün gelip onlarla konuşayım mı?', ['Silahsız gelin. Bir de soruya hazır gelin, çok soruyorlar.', { etki: { sempati: 6 } }]]] }], y: ['Hâlâ sizi oynuyorlar.'] }],
    veda: ['Zil çalıyor.', 'Görüşürüz.'] }),
  K('anton', 'DR. ANTON REİK', 0.86, { ust: '#e9ece8', gozluk: true, sacTip: 2 }, {
    tanis: ['Reik. Hastane bende. Sizinkileri de tedavi ediyorum, ayırmıyorum. Ayırsam uyuyamam.'], selam: { her: ['Yaralı mı var?', 'Çabuk olalım, sıra bekliyor.'] },
    konular: [
      { k: 'ihtiyac', s: 'Hastanenin neye ihtiyacı var?', a: ['Uykuya. Onu veremezsiniz. Kan, sargı bezi, mazot verebilirsiniz.', { s: [['Hepsi yarın burada olacak.', ['Bunu geçen komutan da demişti. Yine de teşekkür ederim, siz söylerken yere bakmadınız.', { etki: { sempati: 6, para: -1200 } }]], ['Elimizde de az var.', ['O zaman azı paylaşalım. Matematik basit.', { etki: { sempati: 1 } }]]] }], y: ['Sargı bezi yine bitti. Bitmek onun işi.'] },
      { k: 'yara', s: 'Şuna bir bakar mısın?', a: ['Oturun. ...Dikiş ister. Dişinizi sıkın, uyuşturucuyu çocuklara saklıyorum.', { etki: { can: 45, sempati: 2 } }], y: ['Gelin. Yine mi siz.', { etki: { can: 30 } }] }],
    veda: ['Sıradaki!', 'Bir daha gelmeyin. İyi anlamda.'] }),
  K('genc', 'LUKA', 1.08, { ust: '#3a3f4a', sacTip: 1 }, {
    tanis: ['Ne bakıyorsun? Yürüyorum işte. Yürümek yasak mı?'], selam: { her: ['Yine sen.', (c) => (kotu(c) ? 'Yakında burada olmayacaksınız.' : 'Selam. Yani... bir şey değil.')] },
    konular: [
      { k: 'kizgin', s: 'Bana kızgın gibisin.', a: ['Gibi değil. Abim hattaydı. Hangi hatta olduğunu bile söylemediler.', { s: [['Adını söyle, bulayım.', ['...Tomas. Tomas Reen. Sakın bulup kötü haber verme bana.', { etki: { sempati: 8 } }]], ['Benim de kardeşlerim vardı.', ['Hepinizin var bir hikâyesi, değil mi?', { etki: { sempati: 2 } }]], ['Sokakta dolaşma.', ['Ha. İşte bu, beklediğim cümle.', { etki: { sempati: -5, y: { direnis: 3 } } }]]] }], y: ['Hâlâ kızgınım. Sorman bir şey değiştirmiyor. Ama sor.'] },
      { k: 'is', s: 'İş arıyorsan bulurum.', ac: 'kizgin', a: ['Sizin için mi çalışacağım?', { s: [['Şehrin için. Yolları onaracaksın.', ['...Yevmiye ne kadar?', { etki: { sempati: 8, para: -200, y: { direnis: -4 } } }]], ['Petra çırak arıyor.', ['Petra bağırıyor ama. ...Tamam, yarın uğrarım.', { etki: { sempati: 7, y: { direnis: -3 } } }]]] }], y: ['Yoruldum bugün. İyi yoruldum.'] }],
    veda: ['Hadi git.', 'Neyse.'] }),
  K('nine', 'NİNE GRETA', 1.14, { kadin: true, yasli: true, ust: '#5a4a5a' }, {
    tanis: ['Kimsin sen evladım? Yeni postacı mı?'], selam: { her: ['Hah, postacı geldi.', 'Gel gel, ayakta kalma.'] },
    konular: [
      { k: 'postaci', s: 'Ben postacı değilim nine.', a: ['Biliyorum evladım. Asker olduğunu biliyorum. Ama postacı deyince insanın yüzü gülüyor, bak seninki de güldü.', 'Ben üç bayrak gördüm bu meydanda. Hepsini de rüzgâr eskitti.', { s: [['Bizimkini de eskitir mi?', ['Eskitir. Mesele bayrak eskirken insanların ne yaptığı.', { etki: { sempati: 5 } }]], ['Bir şeye ihtiyacın var mı?', ['Bir yumak yün. Kırmızı olsun. Torun çok büyüdü, kazak yetişmiyor.', { etki: { sempati: 5, para: -50 } }]]] }], y: ['Yün getirdin mi postacı?'] }],
    veda: ['Kapıyı çek evladım.', 'Üşütme.'] }),
  K('morn', 'BAŞKAN ILSA MORN', 1.06, { kadin: true, ust: '#3f6a4a', sac: '#8a8478', gozluk: true }, {
    tanis: ['Ilsa Morn. Mektuplaşmıştık. Yazınız sesinizden daha yumuşakmış.'], selam: { her: ['Hoş geldiniz. Bugün üç kriz var, hangisinden başlayalım?', 'Buyurun.'] },
    konular: [
      { k: 'durum', s: 'Şehrin durumunu özetleyin.', a: [(c) => `Huzur yüzde ${Math.round(c.y?.huzur ?? 50)}, güven yüzde ${Math.round(c.y?.guven ?? 40)}. Bu rakamları ben uyduruyorum, ama on yıldır uyduruyorum, tutuyor.`, (c) => (c.y?.erzak < 35 ? 'Ambar boşalıyor. Hafta sonunu çıkarmaz.' : kotu(c) ? 'Geceleri bodrumlarda toplanıyorlar. Kimler, sormayın. Bildiğimi anlarsınız.' : 'Şimdilik ayaktayız. Bu cümleyi çerçeveletebilirsiniz.')], y: [(c) => `Güven ${Math.round(c.y?.guven ?? 40)}. ${iyi(c) ? 'Fena değil.' : 'Düşük.'}`] },
      { k: 'tavsiye', s: 'Bana ne tavsiye edersiniz?', a: ['Askerleriniz selam versin. Bedava, hemen işe yarıyor.', (c) => (c.politika?.sokak ? 'Bir de şu sokağa çıkma yasağını kaldırın. İnsanlar yasaktan değil, karanlıktan korkuyor.' : 'Bir de okulla fırını hiç kapatmayın. Gerisini şehir kendi halleder.')], y: ['Aynı tavsiye. Selam verin.'] }],
    veda: ['Odam hep açık. Kilidi de sizde zaten.', 'Kolay gelsin.'] })
];

/** Hücredeki mareşal. */
export const mahkumKisi = (ad) => ({ k: 'mahkum', ad: ad.toLocaleUpperCase('tr-TR'), perde: 0.66, tur: 'isci', gor: { asker: 'duz', ust: '#4a5a66', yasli: true, biyik: true },
  tanis: ['Demek siz böyle görünüyorsunuz. Mektuplarda daha uzundunuz.', 'Oturun diyeceğim ama tek iskemle var, o da bende.'], selam: { her: ['Hoş geldiniz. Ev sahibi benim galiba, garip.', 'Yine mi siz? İyi. Gardiyan hep hava durumundan konuşuyor.'] },
  konular: [
    { k: 'nasil', s: 'Size iyi bakıyorlar mı?', a: ['Çay açık, gazete eski, battaniye kalın. Kendi subaylarımdan daha kibar davranıyorsunuz, bu biraz canımı sıkıyor.', { s: [['Çayı koyulaştırırız.', ['İşte buna minnettar kalırım.', { etki: { iliski: 4 } }]], ['Misafirsiniz.', ['Kapısı dışarıdan kilitlenen misafir. Ama kelime güzel, teşekkür ederim.', { etki: { iliski: 5 } }]]] }], y: ['Çay düzeldi. Gazete hâlâ eski.'] },
    { k: 'ordu', s: 'Ordunuz neden bu kadar direndi?', a: ['Çünkü onlara geri çekilecek bir yer olmadığını söyledim. Doğruydu da.', 'Siz de aynısını söylediniz kendi çocuklarınıza. İkimiz de doğruyu söyleyip bu hâle geldik.'], y: ['Artık ordum yok. Garip bir hafiflik var üstümde.'] },
    { k: 'bilgi', s: 'Direnişçilerin yerini söyleyin.', ac: 'nasil', a: ['Hayır.', { s: [['Kimseye zarar gelmeyecek, söz.', ['...Tabakhanenin bodrumu. Çoğu çocuk. Konuşun onlarla, bağırmayın.', { etki: { y: { direnis: -18 } } }]], ['O zaman çay yok.', ['Hah. Yirmi yıl siperde yattım, çaysız da yatarım.', { etki: { iliski: -6 } }]]] }], y: ['Bildiğimi söyledim.'] },
    { k: 'satranc', s: 'Tahtayı getirdim.', a: ['...Getirdiniz mi? Gerçekten?', 'Beyazlar bende. Hep bende. Dört ay önce yazmıştım: e4.', { s: [['(Otur, oyna)', ['İki saat oldu, fark etmediniz mi? Berabere. Yine berabere.', { etki: { iliski: 14, moral: 0.2 } }]]] }], y: ['Bir el daha mı? Vaktim bol.', { etki: { iliski: 3 } }] },
    { k: 'gelecek', s: 'Sizi ne yapayım?', ac: 'ordu', a: ['Beni asarsanız kahraman olurum, bırakırsanız ihtiyar. İkincisi size daha çok yarar.', { s: [['Şimdilik burada kalın.', ['Bir yere gittiğim yok.']], ['Evinize gönderiyorum.', ['Ceviz ağacım var bahçede. Bir gün gelirsiniz.', { etki: { mahkumBirak: 1, iliski: 30, sempati: 20 } }]]] }], y: ['Karar sizin. Ben çayımı içiyorum.'] }],
  veda: ['Kapıyı sizin adamınız kapatsın, ben alışamadım.', 'Yine gelin.'] });

/* ============================================================
   General.js — KARA KUVVETLERİ KOMUTANI

   Artık bize bağlı. Rapor verir, emir alır, itirazı varsa söyler
   ama son söz bizdedir. Kısa konuşur, gözünden bir şey kaçmaz.
   Emirleri işleten: modes/Frontline.js (_generalEmirleri).
   ============================================================ */
const sec = (L) => L[Math.floor(Math.random() * L.length)];

export const SELAMLAMA = {
  sabah: ['Günaydın Başkanım. Gece sakin geçti, raporlar masada.', 'Başkanım, erkencisiniz. Çay taze.', 'Günaydın. Dört nöbetçi değiştirdim, ikisi ayakta uyuyordu.'],
  gun: ['Buyurun Başkanım.', 'Başkanım, tam da size haber yollayacaktım.', 'Hoş geldiniz. Haritayı açayım mı?'],
  aksam: ['İyi akşamlar Başkanım. Oturun, ayakta kaldınız bütün gün.', 'Hoş geldiniz. Akşam raporu hazır.'],
  gece: ['Başkanım, siz de mi uyumadınız?', 'Bu saatte geldiyseniz ya iyi bir fikir var ya kötü bir haber.']
};
export const GENERAL_RAPOR = {
  bos: ['Hatta yeni bir şey yok. Bu cümleyi söylemeyi seviyorum.', 'Sakin. Fazla sakin derdim ama batıl inancım var, demiyorum.'],
  az: (n) => [`Son rapordan bu yana ${n} düşman durduruldu. Yokluyorlar sadece.`, `${n} kişi denedi, ${n} kişi durdu.`],
  cok: (n) => [`${n} düşman durduruldu Başkanım. Çocuklar iyi iş çıkardı, bilmenizi isterim.`, `Hatta ${n} düşman bıraktılar. Bizimkiler yorgun ama başları dik.`],
  sizan: (n) => `${n} tanesi hattı geçmiş. Nereden geçtiklerini buldum, orayı kapatıyorum.`,
  yarali: 'Başkanım, kolunuz kanıyor. İzninizle önce sıhhiyeyi çağırayım. ...Peki, inat edin.'
};
export const KASA = { var: (n) => [`Kasada ${n} lira birikti Başkanım. Emrederseniz ödeneğinize geçsin.`, `Hattın kazandırdığı ${n} lira. Sizin imzanızı bekliyor.`], yok: ['Kasa boş Başkanım. Asker maaşı dün çıktı.', 'Şu an aktaracak bir şey yok. Hat kazanınca kasa da kazanır.'], aktar: ['İmza burada, mühür burada. Aktarıldı.', 'Emredersiniz. Tamamdır.', 'Aktardım. Makbuzu yaverinize veririm.'] };

export const GENERAL = {
  k: 'general', ad: 'GENERAL', perde: 0.62,
  konular: [
    { k: 'durum', s: 'Durumu özetle.', a: (c) => [
      c.bayrakYok ? 'Bayrağımız inik Başkanım. Önce onu çekelim, sonra konuşalım. Bu hâlde konuşamıyorum.' : c.yonetimde ? 'Drenova bizde. Garip bir his, on iki yıldır karşıdan baktığım saat kulesine dün içeriden baktım. Küçükmüş.' : c.baris ? 'Barış var. Askerler ne yapacağını bilemedi, siperlere domates dikmişler. Dokunmadım.' : c.dalga > 8 ? 'Yükleniyorlar. Her seferinde biraz daha akıllı geliyorlar, karşıdaki adam öğreniyor.' : 'Hat sağlam. Volkarya yokluyor, asıl hamlesini saklıyor.',
      (c) => (c.korku > 60 ? 'Karşı taraf sizden çekiniyor. Mektuplarınız işe yarıyor, topçumdan çok korkutmuş olabilirsiniz.' : c.iliski > 20 ? 'Mektuplaşmalarınız sınırda konuşuluyor. Asker "savaş biter mi" diye soruyor. Ne diyeyim?' : 'Karşıyla aranız gergin. Hazırlıklı olalım.'),
      { s: [['Askerin morali?', ['İyi. Mektup gelince daha iyi. Posta kamyonunu tanktan önce onartıyorum artık.'], { yakin: 1 }], ['Sen ne yapardın?', ['Ben asker adamım, vururdum. O yüzden o koltukta siz oturuyorsunuz, ben değil.'], { yakin: 2 }], ['Hazır olun, yeter.', ['Hazırız Başkanım.'], { yakin: 1 }]] }],
      y: (c) => [c.fuzeAtilan > 0 ? 'Füzeler yerini buldu. Mühendislere çikolata yolladım, sizden diye.' : 'Füze üssü emrinizde. Teknisyen isterseniz Yüzbaşı İlker hemen yolluyor.', 'Hatta değişen bir şey yok Başkanım.', 'İstihbarat bir kamyon hareketi gördü, bakıyoruz.'] },
    { k: 'karsi', s: 'Karşıdaki mareşali tanıyor musun?', a: ['Bir kere karşılaştık. Yıkımdan hemen sonra, ateşkes görüşmesinde. Masanın altından ayağını sallıyordu, benim gibi.', 'Kötü bir adam değil Başkanım. İşi zorlaştıran da o.', { s: [['Kötü olsaydı kolaydı.', ['Çok kolaydı.'], { yakin: 3 }], ['Bana göre düşman.', ['Haklısınız. Ben yaşlanıyorum galiba.'], { yakin: 1 }]] }], y: ['Mektuplarını okuyorum, izninizle. Adam güzel yazıyor, sinir bozucu.'] },
    { k: 'kendi', s: 'Yıkımda neredeydin?', a: ['Teğmendim. Kuzey istasyonunda tren bekliyorduk. Tren gelmedi. Sonra istasyon da kalmadı.', 'On dokuz kişiydik, üçümüz yürüdük. Öbür ikisi Levent\'le Cevdet. O yüzden onlara az bağırıyorum.', { s: [['Bunu bilmiyordum.', ['Sormamıştınız. Kızmıyorum, kimse sormuyor.'], { yakin: 5 }], ['Hanımın nasıl?', ['İyi. "Artık yetkin de kalmamış, eve gel bari" diyor. Haklı.'], { yakin: 3 }]] }], y: ['Hanım yine aradı. "Başkanına selam" dedi.'] },
    { k: 'kayip', s: 'Kayıplar canımı sıkıyor.', ac: 'kendi', a: ['Sıksın Başkanım. Sıkmadığı gün o koltuktan kalkın.', 'Ailelere mektupları ben yazıyordum. İsterseniz artık siz yazın. Sizin elinizden gelmesi başka olur.', { s: [['Bundan sonra ben yazacağım.', ['...Sağ olun.'], { yakin: 5 }], ['Birlikte yazalım.', ['Olur. Çayı ben demlerim.'], { yakin: 4 }]] }], y: ['Mektuplar gitti. Bir anne cevap yazmış, size okuyamadım, boğazım düğümlendi.'] },
    { k: 'nuk', s: 'Tufan hakkında ne düşünüyorsun?', a: ['Emrederseniz uygularım. Ama sorduğunuz için söylüyorum: O düğmeye basan adam bir daha kendisi olmuyor.', 'Benim yerime siz basacaksınız. Bunu sizden almak isterdim, alamam.', { s: [['Umarım gerekmez.', ['Umarım.'], { yakin: 3 }], ['Gerekirse basarım.', ['Biliyorum. O yüzden koltukta siz varsınız.'], { yakin: 1 }]] }], y: ['Aynı şeyi düşünüyorum.'] }
  ],
  veda: ['Emredersiniz Başkanım.', 'Dikkat edin kendinize. Yedeğiniz yok.', 'Kapım açık, telsizim de.', 'Sağ olun Başkanım.']
};

/** Oyunun açılışı. */
export const GIRIS = [
  'Başkanım, hoş geldiniz. Sizi önce haritanın başına aldım, üçü de burada görünüyor diye.',
  'Şu taraf biziz. Korhartu. Karşıdaki sıradağın arkası Volkarya. Batıda, çölün ucunda bir de Kasraq var. Haritada başka ülke kalmadı. Büyük savaş hepsini sildi, üçümüzü unuttu.',
  { s: [['Ne kadar insan kaldı?', ['Bizde kırk bin. Onlarda da o kadar. İki büyük stadyum, Başkanım. İnsanlıktan kalan bu.']], ['Neden hâlâ savaşıyoruz?', ['Bunu size sormaya gelmiştim aslında. Dere bizde, demir onlarda. Biri "paylaşalım" demedikçe böyle gidiyor.']], ['(Uzun uzun bak)', ['Ben de ilk gün öyle bakmıştım.']]] },
  'Dün itibarıyla Genelkurmay Başkanı sizsiniz. Ordu, füzeler, kasaba, hazine, hepsi sizin imzanızla yürüyor. Ben dâhil.',
  { s: [['Senden ne bekleyebilirim?', ['Doğruyu söylerim. Hoşunuza gitmese de. Sonra ne derseniz onu yaparım.']], ['Karşı taraf ne istiyor?', ['Mareşal bugün size mektup yazacaktır. Yeni gelene hep yazar. Cevabınıza dikkat edin, her kelimeyi tartıyor. Yanlış bir cümleyle savaş da çıkar, doğru bir cümleyle barış da.']], ['Önce hattı görelim.', ['Beklediğim cevap buydu.']]] },
  'Masanız her yerde yanınızda. Mektupları, şehirleri, füzeleri oradan yönetirsiniz. Halk için kasabanın doğusunda, asker için köyün batısında sığınak var. Bir emrinize bakar.',
  { s: [['Halk bana güveniyor mu?', ['Bekliyorlar Başkanım. Güven sonradan geliyor. Dün muhtar "gelen gideni aratmasın da" dedi, bu iyi sayılır.']], ['Barış mümkün mü?', ['On iki yıldır soruyorum. Bu soruyu soran ilk başkan sizsiniz.']], ['Başlayalım.', ['Emredersiniz.']]] },
  'Hadi çıkalım. Çocuklar tüfekleri iki kere parlattı, görmezseniz üzülürler.'
];
void sec;

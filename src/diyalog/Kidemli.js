/* ============================================================
   Kidemli.js — KIDEMLİ ASTSUBAYIN AĞZI

   Her profilin açılışı, önerisi, ısrarı ve karşılığı kendi
   üslubundadır. `kayip`: konuşmayı kayıp tetiklediyse,
   `denge`: hat zayıf kaldığı için geldiyse kullanılır.
   ============================================================ */
export const PROFILLER = [
  {
    anahtar: 'sert', ad: 'SERT', perde: 0.7,
    kayip: ['Komutanım, dolandırmadan söyleyeceğim. Bugün iki kişinin yatağını topladım. Üçüncüyü toplamak istemiyorum.', 'Sizin haritanızda orası küçük bir ok. Benim gözümde o okun ucunda duran bir çocuk vardı.'],
    denge: ['Siz oradan "tutun" diyorsunuz, tutuyoruz. Neyle tuttuğumuzu soran yok ama.', 'Bu hat böyle giderse sabaha kalmaz komutanım. Bunu size söyleyen olmadıysa ben söylüyorum.'],
    oneri: ['Açıktaki mevzileri iki adım geri alın. İki adım! Toprak vermiş olmazsınız, adam kazanırsınız.', 'Yorulanı sığınağa, dinleneni hatta. Bu kadar. Yirmi yılda daha iyisini bulan olmadı.'],
    israr: ['Yirmi iki senedir bu huduttayım. Beş komutan uğurladım; üçünün elini sıktım, ikisinin arkasından baktım. Hangisi olacağınıza siz karar verin.', 'Bana kızabilirsiniz. Kızgın komutan, geç kalmış komutandan iyidir.'],
    kabul: ['* Bir an şaşırıyor. Tartışmaya hazırlanmış, cümlesi boşta kalıyor.', 'Emredersiniz. ...Sağ olun. Adamlara kendim söyleyeceğim, sizden duyduğumu da ekleyeceğim.'],
    notr: ['Değerlendirin. Ama çabuk değerlendirin; karşı taraf da değerlendiriyor şu an.'],
    sert: ['* Çenesi kilitleniyor.', 'Emredersiniz. Bu kelimeyi sizden önce de çok söyledim. Her seferinde ağırlığı değişiyor.'],
    asagilama: ['* Uzun uzun yüzüne bakıyor. Sonra miğferini eline alıyor.', 'Ben korkağım, tamam. O zaman korkmayan adamlarınızı sayın bakalım bu gece, kaç tane bulacaksınız.']
  },
  {
    anahtar: 'olcülü', ad: 'ÖLÇÜLÜ', perde: 0.88,
    kayip: ['Komutanım, müsaadeniz varsa iki dakika. Kayıp listesini getirdim; okumanız için değil, sırasına bakmanız için.', 'Rakamı biliyorsunuz. Yerini de söyleyeyim: hepsi aynı elli metrede.'],
    denge: ['Arz edeyim: sol kanat dolu, sağ kanat dolu görünüyor. Görünüyor, komutanım.', 'Bugün telsizde üç kere "takviye" kelimesi geçti. Üçünde de siz çatışmadaydınız, ben cevap verdim.'],
    oneri: ['Bir askeri kum torbasının arkasına değil, yanına koyun. Arkasındaki göremez, yanındaki uyarır.', 'Birini işaretleyip sağ çıkıntıya dikelim. Tek adam, ama doğru yerde. Kalanı zincirleme rahatlar.'],
    israr: ['Karşı gelmiyorum komutanım. Pusula da karşı gelmez, sadece gösterir.', 'Son sözüm değil, son notum: bunu konuştuğumuzu hatırlayacağız ikimiz de.'],
    kabul: ['Teşekkür ederim komutanım. Kâğıda yazmıştım zaten, imzanızı bekliyordu.', '* Cebinden dörde katlanmış bir kroki çıkarıyor. Köşeleri çok katlanmaktan yumuşamış.'],
    notr: ['Peki komutanım. Krokiyi masanıza bırakıyorum. Üstüne çay koymayın, tek nüsha.'],
    sert: ['Anlaşıldı komutanım.', '* Selam veriyor. Kusursuz, soğuk, kısa bir selam.'],
    asagilama: ['Bunu kayda geçmiyorum komutanım.', 'Ama unutacağımı da söylemiyorum.']
  },
  {
    anahtar: 'yorgun', ad: 'YORGUN', perde: 0.78,
    kayip: ['Komutanım... Oturabilir miyim? Ayakta söyleyince daha zor oluyor.', '* Yanına çöküyor. Ellerinde kurumuş çamur var, bir de çamur olmayan bir şey.', 'Sedyeyi ben taşıdım. Ağır değildi. En kötüsü de o.'],
    denge: ['Üç gecedir kimse uyumadı komutanım. Dün biri nöbette ağaca selam verdi.', 'Mermi var, adam var. Aradaki şey bitiyor. Ona ne denir bilmiyorum, ama bitiyor.'],
    oneri: ['Bir saat. Sırayla, her birine bir saat uyku. Hattı değil, gözleri doldurun önce.', 'Yanlarına gidin. Bir şey söylemeseniz de olur. Geçen gün birinin mevzisine uğramışsınız, iki gündür onu anlatıyor.'],
    israr: ['Ben kimseyi suçlamıyorum. Suçlayacak kadar uyumadım.', 'Olur da bir gün bana "yeter" derseniz komutanım, gücenmem. Ama o gün bugün değil.'],
    kabul: ['* Gözlerini kapatıyor, derin bir nefes.', 'Bunu duymaya yürüdüm buraya kadar. Dönüş yolu daha kısa sürecek.'],
    notr: ['Olur komutanım. Düşünün. Ben de biraz burada... Yok, gideyim. Oturursam kalkamam.'],
    sert: ['Haklısınız, işime bakayım.', '* Kalkarken dizine tutunuyor. Tutunduğunu görmeni istemiyor.'],
    asagilama: ['...', '* Bir şey demiyor. Çamurlu ellerine bakıyor, sonra gidiyor. Yavaş yavaş gidiyor.']
  },
  {
    anahtar: 'alayci', ad: 'İĞNELİ', perde: 1.0,
    kayip: ['Komutanım, müjde: mevzilerde artık yer sıkıntısı yok.', '* Gülümsemiyor. Söylediği şeye kendisi de kızgın.'],
    denge: ['Komutanım, karşı taraf teşekkürlerini iletti. Sağ kanadı açık bırakmışız, çok naziktik.', 'Hat bugün Sultan Teyze\'nin danteli gibi komutanım. Güzel, ama delikli.'],
    oneri: ['Şöyle bir çılgınlık yapalım: adamı düşmanın olduğu yere değil, olacağı yere koyalım.', 'Telsizle çağırın, işaretleyin, dikin. Üç hareket. Halayı bile daha zor.'],
    israr: ['Şaka yapıyorum komutanım. Şaka yapmazsam bağırırım, bağırırsam da haksız çıkarım.', 'Ben iğnelerim ama kopan düğmeyi de ben dikerim. Bilin istedim.'],
    kabul: ['Vay canına. Hazırlıksız yakaladınız. İki espri daha saklamıştım.', 'Emredersiniz komutanım. Bu sefer dalga geçmiyorum.'],
    notr: ['Değerlendirmek... Güzel kelime. Uzun da. Yarısında baskın olur.'],
    sert: ['Baş üstüne. İşime bakıyorum. İşim de size bakmaktı ya, neyse.'],
    asagilama: ['* İlk kez hiçbir şey bulamıyor söyleyecek.', 'Bunu espri sayardım komutanım. Siz de gülseydiniz.']
  },
  {
    anahtar: 'baba', ad: 'BABACAN', perde: 0.66,
    kayip: ['Evladım... Pardon. Komutanım. Alışkanlık, oğlum sizin yaşınızda.', 'O çocuğun annesine mektubu ben yazayım diye geldim. Siz imzalayın yeter. Bu işin de bir usulü var, ağır usul.'],
    denge: ['Komutanım, bir bardak çay koydum, için. Sonra size kötü bir şey söyleyeceğim.', 'Çocuklar size bakıyor komutanım. Siz haritaya bakıyorsunuz. Arada bir göz göze gelin.'],
    oneri: ['En genci en yaşlının yanına verin. Biri cesaret verir, öbürü akıl. Hangisi hangisini verir, o belli olmaz.', 'Sırtı dönük kimse kalmasın. Kurşundan değil, yalnızlıktan korkuyorlar.'],
    israr: ['Ben de bir komutana kafa tuttum gençken. Haklıydım. Ama geç haklıydım, işe yaramadı.', 'Kızmayın bana. Kızgınlık yorar, yolumuz uzun.'],
    kabul: ['* Elini omzuna koyuyor, sonra nerede olduğunu hatırlayıp çekiyor.', 'Aferin. Yani... emredersiniz komutanım.'],
    notr: ['Düşünün evladım. Düşünmek iyidir. Ama çayınız soğumasın, o beklemez.'],
    sert: ['* Yavaşça başını sallıyor.', 'Peki komutanım. Oğlum da böyle konuşurdu. Bir müddet.'],
    asagilama: ['Bunu babanıza söyler miydiniz?', '* Cevabını beklemeden bardağı alıp gidiyor. Bardak dolu.']
  }
];
export const CEVAP_SOZ = {
  kabul: ['Haklısın. Emri değiştiriyorum, birliği sipere çekiyorum.', 'Bunu benim görmem lazımdı. Dediğin gibi yapıyoruz.', 'Sen sahadasın, ben haritada. Bu sefer saha konuşsun.'],
  notr: ['Anlattıklarını dinledim. Değerlendireceğim.', 'Bir yere yazıyorum bunu. Önce şu dalgayı görelim.', 'Söz vermiyorum ama aklımda.'],
  sert: ['Burada emri ben veririm. Sen işine bak.', 'Bunun yeri de zamanı da burası değil asker.', 'Emir verildi. Konuşma bitti.'],
  asagilama: ['Yirmi sene durmuşsun da ne olmuş? Korkaklığına kılıf arama.', 'Korkuyorsan geriye git, patates soy.', 'Senin gibiler yüzünden bu hâldeyiz.']
};

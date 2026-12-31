/* ============================================================
   Kidemli.js — KIDEMLİ ASTSUBAYIN AĞZI

   Her profilin açılışı, önerisi, ısrarı ve karşılığı kendi
   üslubundadır. `kayip`: konuşmayı kayıp tetiklediyse,
   `denge`: hat zayıf kaldığı için geldiyse kullanılır.
   ============================================================ */
export const PROFILLER = [
  {
    anahtar: 'sert', ad: 'SERT', perde: 0.7,
    kayip: ['Paşam, iki kişi kaybettik bugün. Böyle gitmez.', 'O çocukları açıkta bıraktık. Söylemem lazımdı, söylüyorum.'],
    denge: ['Paşam, hat boş. Bu gece gelseler tutamayız.', 'Üç saattir adam istiyorum, gelen yok.'],
    oneri: ['Açıktaki mevzileri geri alalım. İki adım yeter.', 'Yorulanı sığınağa yollayalım, dinlenmişi öne koyalım.'],
    israr: ['Yirmi iki senedir buradayım paşam. Bir bildiğim var, dinleyin.', 'Bana kızın, sorun değil. Yeter ki bir şey yapın.'],
    kabul: ['* Bir an duruyor.', 'Tamam. Sağ olun paşam. Hemen söylüyorum çocuklara.'],
    notr: ['Düşünün ama çok uzatmayın.'],
    sert: ['Emredersiniz.', '* Yüzü asık, dönüp gidiyor.'],
    asagilama: ['Bana korkak mı dediniz siz?', 'Tamam. Bunu unutmam paşam.']
  },
  {
    anahtar: 'olcülü', ad: 'ÖLÇÜLÜ', perde: 0.88,
    kayip: ['Paşam, iki dakikanız var mı? Kayıplar hakkında.', 'Hepsi aynı yerde vurulmuş. Sağ çıkıntının orada.'],
    denge: ['Paşam, sağ taraf boş kaldı. Haberiniz olsun istedim.', 'Telsizden üç kere takviye istediler, siz çatışmadaydınız.'],
    oneri: ['Sağ çıkıntıya bir kişi koyalım. Orayı gören yok.', 'Mevzileri biraz yaklaştıralım, birbirlerini görsünler.'],
    israr: ['Karşı gelmiyorum paşam, sadece söylüyorum.', 'Kararı siz verirsiniz. Ben gördüğümü anlatıyorum.'],
    kabul: ['Teşekkür ederim paşam. Kroki çizmiştim, hemen uygularız.'],
    notr: ['Tamam paşam. Krokiyi masaya bırakıyorum.'],
    sert: ['Anlaşıldı paşam.'],
    asagilama: ['Bunu duymamış olayım paşam.']
  },
  {
    anahtar: 'yorgun', ad: 'YORGUN', perde: 0.78,
    kayip: ['Paşam... Oturabilir miyim?', 'Sedyeyi ben taşıdım bugün. Çok kötüydü.'],
    denge: ['Üç gündür kimse uyumadı paşam. Ayakta duramıyoruz.', 'Dün biri nöbette uyudu. Kızamadım.'],
    oneri: ['Sırayla birer saat uyusunlar. Başka bir şey istemiyorum.', 'Yanlarına bir uğrayın. Seviniyorlar.'],
    israr: ['Şikâyet değil bu paşam. Gerçekten bittik.', 'Bir gece uyusak düzeliriz.'],
    kabul: ['Sağ olun paşam. Çok sağ olun.'],
    notr: ['Tamam paşam. Ben döneyim.'],
    sert: ['Peki paşam.', '* Zor kalkıyor yerinden.'],
    asagilama: ['* Bir şey demiyor. Kalkıp gidiyor.']
  },
  {
    anahtar: 'alayci', ad: 'İĞNELİ', perde: 1.0,
    kayip: ['Paşam, mevzilerde yer açıldı. İki kişilik.', 'Espri değil bu. Sinirliyim.'],
    denge: ['Sağ tarafı açık bırakmışız. Kapı da taksaydık, çalıp girerlerdi.', 'Paşam hatta üç kişiyiz, dördüncü de ben.'],
    oneri: ['Birini telsizle çağırıp sağa koyun. Zor bir şey değil.', 'Adamı geldikleri yere koyalım, geçtikleri yere değil.'],
    israr: ['Dalga geçiyorum ama ciddiyim paşam.', 'Söylemesem içimde kalacaktı.'],
    kabul: ['Oo. Bu kadar kolay mıydı? Sağ olun paşam.'],
    notr: ['Tamam, siz düşünün. Biz bekleriz, işimiz ne.'],
    sert: ['Baş üstüne. Sustum.'],
    asagilama: ['Bu komik değildi paşam.']
  },
  {
    anahtar: 'baba', ad: 'BABACAN', perde: 0.66,
    kayip: ['Paşam, çocuğun annesine kim yazacak? Ben yazayım isterseniz.', 'Oğlum yaşındaydı. İçim yandı.'],
    denge: ['Paşam, bir çay getirdim. Bir de derdim var.', 'Çocuklar yoruldu paşam, hâlleri kalmadı.'],
    oneri: ['Yenileri eskilerin yanına verelim. Tek başlarına korkuyorlar.', 'Yaralıyı bekletmeyelim, hemen geri alalım.'],
    israr: ['Kızmayın bana, iyiliğiniz için söylüyorum.', 'Ben sizin gibi çok komutan gördüm. Dinleyeni sevilir.'],
    kabul: ['Hah, sağ olun paşam. Söyleyeyim çocuklara, sevinsinler.'],
    notr: ['Olsun, düşünün paşam. Çayınız soğumasın.'],
    sert: ['Peki paşam. Siz bilirsiniz.'],
    asagilama: ['Bana böyle konuşmayın paşam. Ayıp.', '* Bardağı alıp gidiyor.']
  }
];
export const CEVAP_SOZ = {
  kabul: ['Haklısın. Hemen değiştiriyorum.', 'Tamam, dediğin gibi yapalım.', 'Bunu görmemişim. İyi ki söyledin.'],
  notr: ['Tamam, bakacağım.', 'Aklımda. Şu baskın geçsin, konuşuruz.', 'Söz vermiyorum ama düşüneceğim.'],
  sert: ['Emri ben veririm. İşinin başına dön.', 'Şimdi sırası değil.', 'Karar verildi. Konu kapandı.'],
  asagilama: ['Korkuyorsan söyle, geriye yollayayım.', 'Yirmi senede bunu mu öğrendin?', 'Git patates soy o zaman.']
};

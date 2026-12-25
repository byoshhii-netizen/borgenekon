/* ============================================================
   Kidemli.js — KIDEMLİ ASTSUBAYIN AĞZI

   Her profilin açılışı, önerisi, ısrarı ve karşılığı kendi
   üslubundadır. `kayip`: konuşmayı kayıp tetiklediyse,
   `denge`: hat zayıf kaldığı için geldiyse kullanılır.
   ============================================================ */
export const PROFILLER = [
  {
    anahtar: 'sert', ad: 'SERT', perde: 0.7,
    kayip: ['Komutanım, iki kişi kaybettik bugün. Böyle gitmez.', 'O çocukları açıkta bıraktık. Söylemem lazımdı, söylüyorum.'],
    denge: ['Komutanım, hat boş. Bu gece gelseler tutamayız.', 'Üç saattir adam istiyorum, gelen yok.'],
    oneri: ['Açıktaki mevzileri geri alalım. İki adım yeter.', 'Yorulanı sığınağa yollayalım, dinlenmişi öne koyalım.'],
    israr: ['Yirmi iki senedir buradayım komutanım. Bir bildiğim var, dinleyin.', 'Bana kızın, sorun değil. Yeter ki bir şey yapın.'],
    kabul: ['* Bir an duruyor.', 'Tamam. Sağ olun komutanım. Hemen söylüyorum çocuklara.'],
    notr: ['Düşünün ama çok uzatmayın.'],
    sert: ['Emredersiniz.', '* Yüzü asık, dönüp gidiyor.'],
    asagilama: ['Bana korkak mı dediniz siz?', 'Tamam. Bunu unutmam komutanım.']
  },
  {
    anahtar: 'olcülü', ad: 'ÖLÇÜLÜ', perde: 0.88,
    kayip: ['Komutanım, iki dakikanız var mı? Kayıplar hakkında.', 'Hepsi aynı yerde vurulmuş. Sağ çıkıntının orada.'],
    denge: ['Komutanım, sağ taraf boş kaldı. Haberiniz olsun istedim.', 'Telsizden üç kere takviye istediler, siz çatışmadaydınız.'],
    oneri: ['Sağ çıkıntıya bir kişi koyalım. Orayı gören yok.', 'Mevzileri biraz yaklaştıralım, birbirlerini görsünler.'],
    israr: ['Karşı gelmiyorum komutanım, sadece söylüyorum.', 'Kararı siz verirsiniz. Ben gördüğümü anlatıyorum.'],
    kabul: ['Teşekkür ederim komutanım. Kroki çizmiştim, hemen uygularız.'],
    notr: ['Tamam komutanım. Krokiyi masaya bırakıyorum.'],
    sert: ['Anlaşıldı komutanım.'],
    asagilama: ['Bunu duymamış olayım komutanım.']
  },
  {
    anahtar: 'yorgun', ad: 'YORGUN', perde: 0.78,
    kayip: ['Komutanım... Oturabilir miyim?', 'Sedyeyi ben taşıdım bugün. Çok kötüydü.'],
    denge: ['Üç gündür kimse uyumadı komutanım. Ayakta duramıyoruz.', 'Dün biri nöbette uyudu. Kızamadım.'],
    oneri: ['Sırayla birer saat uyusunlar. Başka bir şey istemiyorum.', 'Yanlarına bir uğrayın. Seviniyorlar.'],
    israr: ['Şikâyet değil bu komutanım. Gerçekten bittik.', 'Bir gece uyusak düzeliriz.'],
    kabul: ['Sağ olun komutanım. Çok sağ olun.'],
    notr: ['Tamam komutanım. Ben döneyim.'],
    sert: ['Peki komutanım.', '* Zor kalkıyor yerinden.'],
    asagilama: ['* Bir şey demiyor. Kalkıp gidiyor.']
  },
  {
    anahtar: 'alayci', ad: 'İĞNELİ', perde: 1.0,
    kayip: ['Komutanım, mevzilerde yer açıldı. İki kişilik.', 'Espri değil bu. Sinirliyim.'],
    denge: ['Sağ tarafı açık bırakmışız. Kapı da taksaydık, çalıp girerlerdi.', 'Komutanım hatta üç kişiyiz, dördüncü de ben.'],
    oneri: ['Birini telsizle çağırıp sağa koyun. Zor bir şey değil.', 'Adamı geldikleri yere koyalım, geçtikleri yere değil.'],
    israr: ['Dalga geçiyorum ama ciddiyim komutanım.', 'Söylemesem içimde kalacaktı.'],
    kabul: ['Oo. Bu kadar kolay mıydı? Sağ olun komutanım.'],
    notr: ['Tamam, siz düşünün. Biz bekleriz, işimiz ne.'],
    sert: ['Baş üstüne. Sustum.'],
    asagilama: ['Bu komik değildi komutanım.']
  },
  {
    anahtar: 'baba', ad: 'BABACAN', perde: 0.66,
    kayip: ['Komutanım, çocuğun annesine kim yazacak? Ben yazayım isterseniz.', 'Oğlum yaşındaydı. İçim yandı.'],
    denge: ['Komutanım, bir çay getirdim. Bir de derdim var.', 'Çocuklar yoruldu komutanım, hâlleri kalmadı.'],
    oneri: ['Yenileri eskilerin yanına verelim. Tek başlarına korkuyorlar.', 'Yaralıyı bekletmeyelim, hemen geri alalım.'],
    israr: ['Kızmayın bana, iyiliğiniz için söylüyorum.', 'Ben sizin gibi çok komutan gördüm. Dinleyeni sevilir.'],
    kabul: ['Hah, sağ olun komutanım. Söyleyeyim çocuklara, sevinsinler.'],
    notr: ['Olsun, düşünün komutanım. Çayınız soğumasın.'],
    sert: ['Peki komutanım. Siz bilirsiniz.'],
    asagilama: ['Bana böyle konuşmayın komutanım. Ayıp.', '* Bardağı alıp gidiyor.']
  }
];
export const CEVAP_SOZ = {
  kabul: ['Haklısın. Hemen değiştiriyorum.', 'Tamam, dediğin gibi yapalım.', 'Bunu görmemişim. İyi ki söyledin.'],
  notr: ['Tamam, bakacağım.', 'Aklımda. Şu baskın geçsin, konuşuruz.', 'Söz vermiyorum ama düşüneceğim.'],
  sert: ['Emri ben veririm. İşinin başına dön.', 'Şimdi sırası değil.', 'Karar verildi. Konu kapandı.'],
  asagilama: ['Korkuyorsan söyle, geriye yollayayım.', 'Yirmi senede bunu mu öğrendin?', 'Git patates soy o zaman.']
};

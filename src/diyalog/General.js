/* ============================================================
   General.js — GENERALİN SÖZÜ

   Brifing ve rapor. Her adım atlanabilir; acele eden iki
   tıklamada geçer, dinlemek isteyen hattın hikâyesini öğrenir.
   ============================================================ */
const sec = (L) => L[Math.floor(Math.random() * L.length)];

export const SELAMLAMA = {
  sabah: ['Güneş doğdu, demek ki ikimiz de hâlâ buradayız. Gel.', 'Erken kalkmışsın. Ben yatmadım, o yüzden sana erken geliyor.'],
  gun: ['Gel asker. Harita güneşte ısınınca kenarları kalkıyor, tut şurasını.', 'Yaklaş. Yüksek sesle konuşmayı sevmem, yüksek sesle atılan yeterince şey var.'],
  aksam: ['Gölgeler uzuyor. Akşamları haritaya daha çok bakarım, gündüz araziye.', 'Otur. ...Oturmazsın, biliyorum. Ayakta dinle.'],
  gece: ['Geceleri telsiz daha dürüst olur. Gel, dinliyordum.', 'Uyumuyorsun. Ben de. Birimiz uyumalıydı.']
};

/* Hesap varken: hedef sayısına göre tepki */
export function hesapSozleri(kill, sizan, can) {
  const soru = sec(['Anlat. Hat ne diyor?', 'Rapor.', 'Yüzünden okunuyor ama sen yine de söyle.', 'Kısa anlat, eksik anlatma.']);
  const cevap = sec([`${kill} hedef, generalim. Hat yerinde.`, `Sayım ${kill}. Mühimmat düşük, moral yüksek.`, `${kill} unsur etkisiz. Bizim taraf dimdik ayakta.`]);
  const L = kill < 5 ? [`${kill}. Az değil. Sayıyı küçümseyen, arkasındaki geceyi bilmiyordur.`, 'Az atış, çok sabır. İkincisini daha çok severim.']
    : kill < 15 ? ['İyi iş. Karşı taraf bu akşam haritasını yeniden çizecek.', `${kill}... Telsizde sesleri değişmiş, şimdi anladım sebebini.`]
      : kill < 40 ? [`${kill} mi? Bir daha say. ...Peki, inanıyorum. Matarana su koysunlar.`, 'Bunu raporda yazınca Ankara\'dan arayıp "yanlışlık mı var" diyecekler. Yok diyeceğim.']
        : [`* Kalemini bırakıyor.`, `${kill}. Otuz bir yıllık meslek hayatımda bu rakamı iki kere duydum. İlkini söyleyen, bu hattın adını taşıyor.`];
  const ek = can < 45 ? 'Kolundan masama kan damlıyor. Önce hastane, sonra kahramanlık. Bu bir emirdir.'
    : sizan > 0 ? `${sizan} tanesi geçti ama. Geçen her adamın gideceği bir kapı var; o kapıyı düşün.` : sec(['Kimse geçmedi. Bu cümleyi kurmayı özlemişim.', 'Sızan yok. Bu gece kasabada lambalar sönmeden yanacak.']);
  return { soru, cevap, tepki: sec([0, 1]) && kill < 40 ? [L[1]] : L.slice(0, kill >= 40 ? 2 : 1), ek };
}
export const HESAPSIZ = ['Hesabın temiz. Ama buraya hesap için gelmedin, belli.', 'Yeni kayıt yok. Sor soracağını.', 'Defterde bekleyen bir şeyin yok. Aklında var ama.'];
export const ODEME = ['Hakkın bu. Fazlası da eksiği de yok.', 'Al. Bunu harca; savaşta biriktirilen para yaşlanmaz ama sahibi yaşlanır.', 'İmzaladım. Çarşıya uğra, esnaf da gün görsün.'];

export const GENERAL = {
  k: 'general', ad: 'GENERAL', perde: 0.62,
  konular: [
    { k: 'durum', s: 'Cephenin genel durumu nedir?', a: (c) => [
      c.dalga > 8 ? 'Ağır. Karşı taraf ihtiyatını sürmeye başladı. İhtiyat sürüyorsa ya kazanacağına inanıyor ya da kaybetmeye dayanamıyor. İkincisi daha tehlikeli.' : 'Yokluyorlar. Kapıyı itmiyorlar henüz, tokmağı deniyorlar. Asıl omuz sonra gelecek.',
      `Bugün ${c.gun ?? 1}. gün. Komşu karakol iki kere yardım istedi, birine yetiştik.`,
      { s: [['Yetişemediğimiz ne oldu?', ['Kendileri hallettiler. Sonra bana kızdılar. Haklılar. Komuta dediğin, hangi telefonu geç açacağını seçmektir.'], { yakin: 1 }], ['Takviye var mı?', ['Kâğıtta var. Kâğıt mermi durdurmuyor. O yüzden kışlaya gelen her gence kendin bak, kendin seç.']]] }],
      y: (c) => [`${c.dalga}. dalgadayız. Ritimleri değişti; aralar kısalıyor, sesler alçalıyor. Gece işine hazırlanıyorlar.`, 'Telsizleri iki saat sustu. Susan telsiz, yürüyen adam demektir.'] },
    { k: 'taktik', s: 'Hattı daha iyi nasıl tutarım?', a: ['Üç şey. Bir: geçit seni çağırır, kanarsın; asıl gelen kenardan gelir.', 'İki: askerini boş bırakma. Emir almayan adam kendi emrini uydurur. Birini korumana al, birini işaretlediğin yere dik, yorulanı sığınağa yolla.', 'Üç: ateş etmediğin on saniye, ettiğin on saniyeden kıymetlidir. Dinle, sonra bas.'],
      y: ['Sığınakların kapısını kapatmayı unutma. Açık kapı davetiyedir.', 'Işığı arkana alma. Seni gören, senden önce gölgeni görür.', 'Makineliyi susturmadan yer değiştirme. Sustu mu, yirmi adımın var.', 'Yaralını geri taşı. Yanındaki asker, arkada kalanı gördüğü gün savaşmayı bırakır.'] },
    { k: 'kasaba', s: 'Kasabada tuhaf şeyler konuşuluyor.', a: ['Anlat.', { s: (c, h) => [['Geceleri dağda ışık, telsizde sayılar.', ['* Haritayı çeviriyor, parmağı kuru dereye gidiyor.', 'Üç gecedir ben de bunu düşünüyordum. Bir çobanın gözü, bizim iki dürbünümüze bedel. Bunu getirdiğin iyi oldu.', { etki: { para: 60, yakin: 3 } }, 'İstihbarat ödeneğinden. Çobana koyun al, radyocuya anten. Kendine de bir çay.']], ['Tarihçi olduğunu söyleyen bir yabancı var.', ['Bu kasabanın tarihi iki sayfadır, birini ben yazdım. Tarihçi oraya bakmaz, mezarlığa bakar. O adamı bulursan kibar ol, ama uzağına oturma.', { etki: { yakin: 2 } }]], ['Eşek Kaymakam yine kayıpmış.', ['* Yüzünde hiçbir şey kıpırdamıyor. Uzun bir sessizlik.', 'Görevden alınmış mı, izinde mi?', '> ...Bilmiyoruz generalim.', 'Öğrenin. Bir makam boş kalmaz.'], { yakin: 3 }]] }], y: ['Kasabayı dinlemeye devam et. Siperden görünmeyen şeyleri fırıncılar bilir.'] },
    { k: 'kendi', s: 'Siz ne zamandır buradasınız generalim?', a: ['İlk gelişim teğmendim. Şu tepede bir ahlat ağacı vardı, altında harita okurdum. Ağacı top devirdi, haritayı ben ezberledim.', 'Bir köpeğimiz vardı o yıllardan önce, Boran. Çavuşu hâlâ kasabada yaşar, bastonuyla. Selam vermeye gittim bir gün; rütbeme değil, postalıma baktı.', { s: [['Çift düğüm mü dedi?', ['* İlk kez gülümsüyor. Kısacık.', 'Demek sana da söyledi.'], { yakin: 4 }], ['Neden burada kaldınız?', ['Beni üç kere yukarı çektiler. Üçünde de penceresi kapalı bir odaydı.'], { yakin: 2 }]] }], y: ['Emekliliğime dört ay var. Haritayı kime bırakacağımı düşünüyorum. ...Dik dur asker.'] },
    { k: 'kayip', s: 'Kayıpların ağırlığı nasıl taşınıyor?', ac: 'kendi', a: ['Taşınmıyor. Yanına alıyorsun, o kadar.', 'Çekmecemde bir defter var. Rakam yazmaz, isim yazar. Karar vermeden önce açarım. Bazen kararı değiştirir, bazen sadece beni.', { s: [['Benim de bir defterim olmalı.', ['* Çekmeceden boş, ince bir defter çıkarıp uzatıyor.', 'İnce olanı veriyorum. Dolmasın diye.'], { yakin: 4 }], ['Bugün hangi sayfadasınız?', ['Bugün açmadım. Bugün iyi bir gündü.'], { yakin: 2 }]] }], y: ['Defter nasıl? Boş mu? Boş defter, en iyi rapordur.'] }
  ],
  veda: ['Hattına dön. Ben haritada seni takip ediyorum.', 'Gidebilirsin. Matarayı doldur, önce onu.', 'Dağıl. ...Asker. Sağlam gel.', 'İşin var, benim de. Güzel bir gün sayılır.']
};

/** Oyunun açılış brifingi. Sohbet adımı biçiminde. */
export const GIRIS = [
  '* Çadırın içinde tek lamba. General haritaya eğilmiş; seni görünce başını kaldırmıyor, eliyle yanındaki yeri gösteriyor.',
  'Yeni komutan sensin. Dosyanı okudum. Dosyalar az şey söyler, o yüzden şuraya gel de haritaya bakışını göreyim.',
  { s: [['Emredersiniz generalim. Durum nedir?', ['Doğrudan konuya. İyi. Dosyanda bu yazmıyordu.']], ['(Selam dur)', ['Rahat. Bu hatta selam bol, uyku az. İkisini değiştirebilsek kazanırdık.']], ['Haritadaki şu kahve lekesi neresi generalim?', ['* Lekeye bakıyor, sonra sana.', 'Kuru dere. Dün gece döküldü. Garip olan şu: üç gecedir en çok oradan ses geliyor. Gözün iyiymiş.']]] },
  'Şu yeşil şerit bizim hattımız. Kırmızı kesikli çizgi geçilirse arkada karakol değil, bir kasaba var: Közlüpınar. Bir okul, bir fırın, bir de iki dakika ileri giden bir saat kulesi.',
  'Karşı taraf bir haftadır adam yığıyor. Geçitten gelecekler, çünkü kolay. Kenarlardan da gelecekler, çünkü sen geçide bakıyor olacaksın. Beş kişi geçerse bu hat düşmüş sayılır.',
  { s: [['Hattı tutacağım generalim.', ['"Tutacağım" deme. "Tutacağız" de. Orada tek başına değilsin; sabahları çayı demleyen, geceleri horlayan yirmi kişi var.']],
    ['Elimde ne var generalim?', ['Bir M416, bir tabanca, bir bıçak. Mühimmat cephanelikte, eksiğin ikmal dükkânında. Yaralanırsan hastane kışlanın yanında.', 'Bir de askerlerin var. Yanlarında dur, F ile konuş; emir ver ya da sadece hâllerini sor. İkincisi de işe yarar, denedim.']],
    ['Kasabadakiler neden gitmedi?', ['Gidenler oldu. Kalanlara sordum, fırıncı dedi ki: "Hamuru yoğurdum, kabarmasını bekliyorum." Ben de üstelemedim.', 'Vakit bulursan uğra. Kimi koruduğunu bilen asker, daha az ıskalar.']]] },
  'Etkisiz hâle getirdiğin her unsur deftere yazılır, yanıma geldikçe hesabını kapatırız. Parayı cebinde tutma, silahına ve adamlarına harca.',
  { s: [['Emredersiniz generalim.', ['Hadi bakalım.'], undefined], ['Bir tavsiyeniz var mı?', ['Var. Korktuğunda dur ve dinle. Cesaret gürültülü bir şey değildir; genellikle nefes sesidir.']]] },
  '* Lambayı biraz kısıyor. Uzakta, çok uzakta, bir motor sesi.',
  'Duydun mu? Başlıyor. Hattı tut asker. Arkanda uyuyan insanlar var.'
];

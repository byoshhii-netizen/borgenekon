/* ============================================================
   General.js — GENERALİN SÖZÜ

   Kısa konuşur, soru sorar, bazen terslenir. Her adım
   atlanabilir.
   ============================================================ */
const sec = (L) => L[Math.floor(Math.random() * L.length)];

export const SELAMLAMA = {
  sabah: ['Günaydın. Gel, otur.', 'Erkencisin. Çay var orada, al.'],
  gun: ['Gel. Ne oldu?', 'Hah, ben de seni soracaktım.'],
  aksam: ['İyi akşamlar. Bir durum mu var?', 'Gel gel, bitirdim zaten evrakı.'],
  gece: ['Uyumadın mı sen? Gel.', 'Bu saatte hayır olsun?']
};

export function hesapSozleri(kill, sizan, can) {
  const soru = sec(['Anlat bakalım.', 'Durum nedir?', 'Kaç tane?']);
  const cevap = sec([`${kill} tane komutanım.`, `Toplam ${kill}. Hat yerinde.`, `${kill} komutanım. Bizimkiler iyi.`]);
  const L = kill < 5 ? ['Tamam, güzel.', 'Az ama olsun. Sakin geçmiş demek ki.'] : kill < 15 ? ['İyi iş.', 'Güzel, güzel. Aferin.'] : kill < 40 ? [`${kill} mi? Ciddi misin?`, 'Oo. Çocuklara söyle, hepsine aferin.'] : [`${kill}... Bir daha söyle. ${kill} mi?`, 'Ne diyeyim sana ben. Helal olsun.'];
  const ek = can < 45 ? 'Kolun kanıyor. Buradan çıkınca doğru hastaneye, anlaşıldı mı?' : sizan > 0 ? `${sizan} tanesi geçmiş ama. Nereden geçtiler, bir bak oraya.` : sec(['Geçen de olmamış. Güzel.', 'Böyle devam edin.']);
  return { soru, cevap, tepki: kill < 40 ? [L[Math.random() < 0.5 ? 0 : 1]] : L, ek };
}
export const HESAPSIZ = ['Yeni bir şey yok sende. Ne soracaktın?', 'Buyur, dinliyorum.', 'Hesap kapalı zaten. Başka?'];
export const ODEME = ['Al, bu senin.', 'Paran bu. İkmale de uğra, eksiğini al.', 'İmzaladım. Hadi.'];

export const GENERAL = {
  k: 'general', ad: 'GENERAL', perde: 0.62,
  konular: [
    { k: 'durum', s: 'Genel durum nasıl komutanım?', a: (c) => [
      c.bayrakYok ? 'Bayrak onlarda, durum bu. Önce onu hallet, sonra konuşuruz.' : c.dalga > 8 ? 'Zorluyorlar. Asker yığıyorlar geçidin arkasına. Dikkatli olalım.' : 'Yokluyorlar bizi. Asıl yüklenmeyi daha yapmadılar.',
      'Garnizondaki istihbarata uğra, onlar daha iyi anlatır.',
      { s: [['Takviye gelecek mi?', ['İstedim, bekle dediler. Sen kışladan adam al şimdilik.'], { yakin: 1 }], ['Biz de onlara gitsek?', ['Gidebilirsin. Ama hattı boş bırakma. Birini başına koy, öyle git.'], { yakin: 1 }]] }],
      y: (c) => [c.fuzeAtilan > 0 ? 'Füzeleri iyi kullandın. Sivil yere atma da.' : 'Füze üssü boş duruyor, haberin olsun.', 'Dinleme ekibi bir şey bulursa ararım.', 'Bugün yeni bir şey yok.'] },
    { k: 'taktik', s: 'Bir önerin var mı komutanım?', a: ['Kapıya yığılma. Kenarları da tut, oradan geliyorlar.', 'Bir de yorulan askeri değiştir. Adam on saat ayakta kalınca göremiyor önünü.'],
      y: ['Sığınak kapılarını kapattır.', 'Makineliyi iyi yere koy, tepe olsun.', 'Havan boş durmasın, kullan.', 'Yaralıyı bekletme, hemen geri al.'] },
    { k: 'kasaba', s: 'Kasabada garip şeyler konuşuluyor.', a: ['Ne gibi?', { s: [['Geceleri dağda ışık görmüşler.', ['Kim görmüş? Çoban mı? ...Tamam, bunu yazıyorum.', { etki: { para: 60, yakin: 3 } }, 'Al, adama bir şeyler al benden.']], ['Bir yabancı asker sayısını soruyormuş.', ['Hangi gün? Eşkâli var mı? İstihbarata söyle bunu, hemen.', { etki: { para: 40, yakin: 2 } }]]] }], y: ['Kulağın çarşıda olsun, iyi oluyor.'] },
    { k: 'kendi', s: 'Siz ne zamandır buradasınız?', a: ['Teğmenken geldim ilk. Sonra gittim, döndüm. Toplasan on iki sene.', { s: [['Emekliliği düşünmüyor musunuz?', ['Düşünüyorum. Hanım her gün soruyor zaten.'], { yakin: 2 }], ['Hikmet Amca\'yı tanıyor musunuz?', ['Tanımam mı? Çavuşumdu. İlk hafta beni azarladı, ben teğmendim yahu.'], { yakin: 3 }]] }], y: ['Hanım yine aradı. "Bu yaz geliyor musun" diyor.'] },
    { k: 'kayip', s: 'Kayıplar canımı sıkıyor.', ac: 'kendi', a: ['Benim de sıkıyor. Alışılmıyor ona.', 'Ailelerine ben yazıyorum mektupları. Yaz desen yazamıyorum bazen, saatlerce oturuyorum.', { s: [['Birini ben yazayım komutanım.', ['...Olur. Sağ ol.'], { yakin: 4 }], ['Kolay gelsin.', ['Sağ ol asker.'], { yakin: 2 }]] }], y: ['Mektupları yolladım dün.'] }
  ],
  veda: ['Hadi, işine bak.', 'Tamam. Bir şey olursa ara.', 'Dikkat et kendine.', 'Çıkarken kapıyı çek.']
};

/** Oyunun açılış brifingi. */
export const GIRIS = [
  'Gel asker, gel. Yeni komutan sensin, değil mi?',
  { s: [['Evet komutanım.', ['İyi. Yol nasıldı? Neyse, haritaya bak.']], ['(Selam dur)', ['Rahat, rahat. Gel şuraya.']], ['Durum nedir komutanım?', ['Anlatacağım. Bak şimdi.']]] },
  'Şu bizim hat. Karşısı Volkarya. Arkamızda da Közlüpınar var, kasaba. Üç yüz kişi falan yaşıyor.',
  'Baskın yapıyorlar. Ne zaman geleceklerini bilmiyoruz, bazen gece, bazen öğlen. Geçerlerse kasabaya inerler.',
  { s: [['Kaç kişiyiz?', ['Hatta on sekiz. Kışlada bekleyenler var, istediğini al.']],
    ['Elimde ne var?', ['M416\'n, tabancan, bıçağın. Gerisini ikmalden alırsın. Yaralanırsan hastane kışlanın yanında.']],
    ['Ne yapmamı istiyorsunuz?', ['Hattı sana bırakıyorum. Nasıl biliyorsan öyle yap. İş istersen Garnizon\'daki harekât subayına git, onda hep iş vardır.']]] },
  'Füze üssü var, havalimanı var, hepsi emrinde. Yalnız atom merkezine bulaşma, orası başka.',
  { s: [['Emredersiniz.', ['Hadi bakalım.']], ['Neden, ne var orada?', ['Dedim ya, bulaşma. Merak eden herkes başıma iş açtı bugüne kadar.']]] },
  'Bir şey olursa telsizden ararım. Sen de ara. Hadi git, çocuklarla tanış.'
];

/* ============================================================
   Gundem.js — SOKAĞIN DİLİ

   Halk ülkenin hâlinden konuşur: güven düştüyse yüzüne söyler,
   barış olduysa sevinir, sığınaktaysa sığınağı anlatır. Her
   görüşmede değil, arada bir söylenir.
   ============================================================ */
import { sec } from './Sohbet.js';

const L = {
  siginakta: ['Burası sıcak tutuyor en azından Başkanım. Çocuklar uyudu.', 'Kaç gün kalırız burada? Tavuklar aklımda da.', 'Yanımda yatan adam horluyor Başkanım. Bombadan beter.'],
  radyasyon: ['Dışarıda hava bir tuhaf Başkanım. Ağzımda demir tadı var.', 'Çamaşırı içeri aldım. Öyle dediler.', 'Çocuklar neden dışarı çıkamıyoruz diye soruyor. Ne diyeyim?'],
  baris: ['Başkanım, gerçekten bitti mi? Dün gece ilk defa pencere açık uyudum.', 'Karşıdan bir tır demir gelmiş. Şoförü çay içti burada, bildiğin adam.', 'Oğlan "asker olmayacağım artık" dedi. Güldük, sonra ağladık.'],
  yonetimde: ['Drenova bizdeymiş artık Başkanım. Oradakiler de insan, unutmayın onları.', 'Kuzenim Drenova\'ya mal götürecekmiş. Dün düşmandı, bugün müşteri.', 'Karşıyı da siz yönetiyormuşsunuz. Allah kolaylık versin, bir muhtarlık zor.'],
  mahkum: ['Mareşal bizim sığınaktaymış diyorlar. Doğru mu Başkanım?', 'O mareşali bir görsem ne derdim bilmiyorum. Belki hiçbir şey.'],
  cokIyi: ['Başkanım, dün akşam evde sizi konuştuk. İyi konuştuk.', 'Bizim torun sizin resminizi çizmiş. Kulaklar biraz büyük olmuş.', 'Siz geldiniz geleli fırının önünde kimse kavga etmiyor.'],
  kotu: ['Açık söyleyeyim Başkanım, millet söyleniyor. Bilin istedim.', 'Ekmek sırası uzadı. Sizin masadan görünüyor mu orası?', 'Mektup yazdık size, cevap gelmedi. Belki gelmiştir, bilmiyorum.'],
  gergin: ['Karşı taraf yine sertleşmiş. Radyoda duyduk. Doğru mu?', 'Bodrumu temizledik Başkanım. Ne olur ne olmaz.'],
  olagan: ['Korhartu küçük yer Başkanım. Gelen giden belli oluyor.', 'Dedem anlatırdı, eskiden iki yüz ülke varmış. İnanmazdık.', 'Koca dünyadan iki memleket kalmış. Biri de biziz işte.']
};
/** Ülkenin hâline göre bir cümle; çoğu zaman hiçbir şey. */
export function gundem(c) {
  if (Math.random() > 0.5) return null; const A = [];
  if (c.siginakta) return sec(L.siginakta); if (c.radyasyon) A.push('radyasyon', 'radyasyon'); if (c.baris) A.push('baris', 'baris'); if (c.yonetimde) A.push('yonetimde'); if (c.mahkum) A.push('mahkum');
  if (c.halkGuven > 70) A.push('cokIyi', 'cokIyi'); if (c.halkGuven < 35) A.push('kotu', 'kotu', 'kotu'); if (!c.baris && !c.yonetimde && c.iliski < -40) A.push('gergin'); A.push('olagan'); return sec(L[sec(A)]);
}

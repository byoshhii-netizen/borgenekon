/* ============================================================
   Yetkili.js — RESMÎ BİNALARDAKİ İNSANLAR

   Garnizon Komutanlığı, Askerlik Şubesi, Jandarma, İstihbarat,
   füze üssü, atom merkezi ve kışladaki eğitim subayı. Her birinin
   gerçek bir işi var: görev verir, ikmal çıkarır, asker çağırır,
   bilgi satar, kurs açar (`yetkiliIsleri`). Konuşma dili gündelik.
   ============================================================ */
import { rastgeleSec, sayiBicim } from '../core/Utils.js';
import { oyun } from '../core/GameState.js';
import { KURSLAR } from '../entities/Fuzeler.js';
import { FUZELER, FUZE_SIRASI } from '../entities/FuzeModel.js';
import { PARCALAR, PARCA_SIRASI } from '../world/Nukleer.js';

const Y = (k, ad, perde, gor, x) => ({ k: 'y-' + k, ad, perde, tur: gor.kadin ? 'kadin' : 'isci', gor: { asker: 'duz', ust: '#4f5a40', ...gor }, ...x });
export const YETKILILER = {
  nobetci: Y('nobetci', 'NÖBETÇİ ONBAŞI', 0.95, { asker: true, bere: '#22324a', sacTip: 1 }, {
    tanis: ['Hoş geldiniz komutanım. Kimlik sormayayım, sizi tanıyorum.'], selam: { her: ['Buyurun komutanım.', 'Hoş geldiniz komutanım.'] },
    konular: [{ k: 'kim', s: 'Kim nerede oturuyor?', a: ['Harekât subayı aşağıda sağda, ikmal solda. Garnizon komutanı yukarıda.', 'Yanda şube var, sonra jandarma, en sonda istihbarat. Oraya girerken kapıyı çalın, kızıyorlar.'], y: ['Harekât sağda, ikmal solda, komutan yukarıda.'] }, { k: 'sikil', s: 'Sıkılmıyor musun burada?', a: ['Sıkılıyorum komutanım. Ama hattakiler duyarsa döver beni.'], y: ['Aynı komutanım. Gelen giden işte.'] }],
    veda: ['Kolay gelsin komutanım.', 'İyi günler komutanım.'] }),
  harekat: Y('harekat', 'YÜZBAŞI LEVENT', 0.88, { sacTip: 0, biyik: false }, {
    tanis: ['Hoş geldin. Levent ben, harekât.', 'Elimde yapılacak iş çok, adam yok. Boşsan bir şeyler verebilirim.'], selam: { her: ['Gel gel. İş mi istiyorsun?', 'Hoş geldin. Nasıl gitti?', 'Buyur otur.'] },
    konular: [{ k: 'mecbur', s: 'Bu görevler mecburi mi?', a: ['Yok canım. İstersen al, istemezsen alma. Alırsan parasını veririz.'], y: ['İstemezsen kalsın, başkası yapar.'] }, { k: 'ora', s: 'Karşıya nasıl geçiyorsunuz?', a: ['Geçidin kuzeyinden yol var. Gece gitmek daha iyi. Yanına da birkaç adam al, tek gidenin işi zor.'], y: ['Gece git, kalabalık gitme.'] }],
    veda: ['Tamam, kolay gelsin.', 'Haber et bana.'] }),
  ikmal: Y('ikmal', 'BAŞÇAVUŞ SEMRA', 1.12, { kadin: true, pantolon: true, sac: '#2b1d14' }, {
    tanis: ['Hoş geldiniz komutanım. Semra ben, ikmal bende.', 'Baştan söyleyeyim, herkes her şeyi istiyor, bende hepsinden az var.'], selam: { her: ['Buyurun komutanım.', 'Yine mi mermi komutanım?', 'Hoş geldiniz.'] },
    konular: [{ k: 'gec', s: 'Malzeme niye hep geç geliyor?', a: ['Kâğıdı üç yerden geçiyor komutanım. Ben imzalıyorum, yukarı gidiyor, oradan İl\'e. Yol da bozuk.'], y: ['Bu hafta kamyon geldi, rahatladık.'] }, { k: 'okul', s: 'Kasabadan istek geliyor mu?', a: ['Muhtar üç kere yazdı su deposu için. Gönderdim yazıyı, bekliyorum ben de.'], y: ['Muhtarın işi oldu sonunda.'] }],
    veda: ['Kolay gelsin komutanım.', 'İmza atın çıkarken.'] }),
  garnizonKomutani: Y('garnizon', 'ALBAY CEVDET', 0.7, { yasli: true, biyik: true }, {
    tanis: ['Gel evladım, otur. Hattaki sensin demek.', 'Cevdet ben. Garnizon komutanıyım. General senden bahsetti.'], selam: { her: ['Hoş geldin, otur.', 'Gel. Çay söyleyeyim mi?', 'Nasılsın, çocuklar nasıl?'] },
    konular: [{ k: 'general', s: 'General ne dedi hakkımda?', a: ['"İnatçı" dedi. O da inatçıdır, kötü bir şey değil yani.'], y: ['Generalle konuştum dün, seni sordu.'] }, { k: 'plan', s: 'Karşıya taarruz olacak mı?', a: ['Ankara karar verir ona. Ben hazırlık yap diyorum, o kadar. Sen de birliğini sağlam tut.'], y: ['Daha bir şey yok. Olursa duyarsın.'] }],
    veda: ['Hadi, yolun açık olsun.', 'Bir şey olursa gel.'] }),
  yaver: Y('yaver', 'ÜSTEĞMEN DENİZ', 1.16, { kadin: true, pantolon: true, sac: '#19130e' }, {
    tanis: ['Merhaba. Komutan içeride, müsait. Deniz ben, yaveri.'], selam: { her: ['Merhaba, buyurun.', 'Komutan müsait, girebilirsiniz.'] },
    konular: [{ k: 'is', s: 'Yaverlik zor mu?', a: ['Telefon zor. Günde yüz kere çalıyor. Yarısı yanlış numara.'], y: ['Bugün altmış kere çaldı, sakin gün.'] }], veda: ['İyi günler.', 'Kolay gelsin.'] }),
  subeMemuru: Y('subememur', 'MEMUR NAZMİYE', 1.18, { asker: false, kadin: true, gozluk: true, yasli: true, ust: '#6a4a52' }, {
    tanis: ['Sıra numarası aldınız mı? ...Ay, komutanım, kusura bakmayın.', 'Nazmiye ben. Yirmi senedir bu masadayım.'], selam: { her: ['Buyurun komutanım.', 'Hoş geldiniz.'] },
    konular: [{ k: 'basvuru', s: 'Başvuran çok mu?', a: ['Günde üç dört kişi. Yarısının evrakı eksik oluyor, geri yolluyorum. Ertesi gün yine geliyorlar.'], y: ['Bugün altı kişi geldi, şaşırdım.'] }], veda: ['İyi günler.', 'Güle güle.'] }),
  subeBaskani: Y('subebaskan', 'BİNBAŞI RECEP', 0.78, { biyik: true, sacTip: 2 }, {
    tanis: ['Hoş geldin. Recep. Adam lazımsa doğru yerdesin.'], selam: { her: ['Hoş geldin. Kaç kişi lazım?', 'Buyur otur.'] },
    konular: [{ k: 'nasil', s: 'Gelenler iyi mi?', a: ['İçlerinde çok iyi olan var. Korkup dönen de oluyor, kızmıyorum onlara. Kışlada konuş, gözün tutanı al.'], y: ['Bu grup iyiydi, bak istersen.'] }], veda: ['Kolay gelsin.', 'Selam söyle çocuklara.'] }),
  jandarmaKarakol: Y('jandarmaer', 'JANDARMA ASTSUBAY OYA', 1.12, { asker: true, kadin: true, sac: '#4a3322', ust: '#3f5560', bere: '#23415a' }, {
    tanis: ['Hoş geldiniz komutanım. Astsubay Oya. Bir şikâyetiniz mi var?'], selam: { her: ['Buyurun komutanım.', 'Hoş geldiniz.'] },
    konular: [{ k: 'olay', s: 'Kasabada olay var mı?', a: ['Tavuk çalınmış. Bir de iki komşu park yeri için kavga etti. Büyük bir şey yok yani.', 'Keşke hep böyle olsa.'], y: ['Tavuğu bulduk. Kendi kendine gitmiş.'] }, { k: 'halil', s: 'Kamyoncu Halil dosyası ne oldu?', a: ['Açık hâlâ. Değirmenin orada lastik izi bulduk, sonrası yok. Karısı her hafta geliyor.', { s: [['Oraya bir daha bakın.', ['Bakacağız komutanım, planladık.'], { yakin: 2 }], ['Ona karşı nazik olun.', ['Oluyoruz komutanım.'], { yakin: 1 }]] }], y: ['Yeni bir şey yok maalesef.'] }], veda: ['İyi günler komutanım.', 'Kolay gelsin.'] }),
  jandarmaKomutani: Y('jandarma', 'YÜZBAŞI MURAT', 0.86, { ust: '#3f5560', biyik: true }, {
    tanis: ['Hoş geldin. Murat. Kasabanın güvenliği bende.', 'Sen hattı tut, ben içeriyi. Böyle anlaşalım.'], selam: { her: ['Hoş geldin.', 'Buyur, ne var ne yok?'] },
    konular: [{ k: 'dusersek', s: 'Kasabaya girerlerse ne yapacaksınız?', a: ['On iki kişiyiz. Tutamayız, açık konuşayım. Ama halkı önceden bodruma indirebilirim, adam lazım, para lazım.'], y: ['Tatbikat yaptık geçen gün. Dört dakikada indiler.'] }], veda: ['Eyvallah.', 'Telsizim açık.'] }),
  istihbaratUzmani: Y('istuzman', 'UZMAN KAAN', 1.0, { asker: false, ust: '#3a4250', gozluk: true, sacTip: 0 }, {
    tanis: ['Kapıyı çaldınız mı? ...Tamam, sorun değil. Kaan ben.', 'Dinleme kayıtlarına bakıyorum, bir saniye.'], selam: { her: ['Hoş geldiniz.', 'Buyurun, müsaidim.'] },
    konular: [{ k: 'fikret', s: 'Radyocu Fikret size yardım ediyormuş.', a: ['Ediyor. Resmî değil tabii. Bizim cihazdan iyi çekiyor çocuğun anteni, utanıyorum.'], y: ['Fikret yine kayıt getirdi. İyi iş.'] }], veda: ['İyi çalışmalar.', 'Kapıyı kapatın lütfen.'] }),
  istihbaratMudur: Y('istmudur', 'MÜDÜR HALE', 1.08, { asker: false, kadin: true, sac: '#2b1d14', ust: '#2f3440' }, {
    tanis: ['Buyurun oturun. Hale ben.', 'Burada konuşulan burada kalsın, tamam mı?'], selam: { her: ['Hoş geldiniz.', 'Buyurun. Bir şey mi duydunuz?'] },
    konular: [{ k: 'maresal', s: 'Karşıdaki komutan nasıl biri?', a: ['Deniyor. Bir yerden giremezse öbür gün başka yerden giriyor. Aynı hatayı iki kere yapmıyor.', 'O yüzden siz de hep aynı düzende durmayın.'], y: ['Bu ara sinirli. Telsizde bağırıyor.'] }, { k: 'atom', s: 'Atom enstitüsünü biliyor musunuz?', a: ['Drenova\'nın kuzeydoğusunda. Etrafı kalabalık, içi değil. Gece girilir.', 'Bizim atom merkezindekiler oradan parça istiyor. Müdürle konuşun.'], y: ['Enstitüde nöbet aynı, değişmedi.'] }], veda: ['Görüşürüz.', 'Dikkatli olun.'] }),
  fuzeKomutan: Y('fuzekomutan', 'ALBAY SERKAN', 0.76, { gozluk: true, sacTip: 0 }, {
    tanis: ['Hoş geldin. Serkan. Füzeler bende.', 'Salon yan tarafta. Hedefi haritadan seçersin, basarsın, bu kadar.'], selam: { her: ['Hoş geldin.', 'Buyur. Atış mı var?'] },
    konular: [{ k: 'hangi', s: 'Hangi füzeyi ne zaman kullanayım?', a: ['Kalabalığa Dolu. Tek bina varsa Şahbaz ya da Kesişleme. Büyük tesis için Zelzele, Tulpar.', 'Gökbörü uçak için, ona sen karışma, kendi atar.'], y: ['Kalabalığa Dolu, binaya Şahbaz.'] }, { k: 'sivil', s: 'Şehre atılabiliyor mu?', a: ['Hayır. Mahalleye kilitlemiyor sistem, ben ayarladım. Tartışmam bunu.'], y: ['Dedim ya, mahalleye atmıyoruz.'] }, { k: 'adam', s: 'Rampalarda niye adam yok?', a: ['Yok çünkü yetişmiş adam yok. Kışlada Yüzbaşı İlker kurs veriyor, git ona. Teknisyen lazım, bir de koordinatör.'], y: ['Adam buldun mu bana?'] }], veda: ['Kolay gelsin.', 'Rampaya yaklaşma atışta.'] }),
  fuzeSubay: Y('fuzesubay', 'TEĞMEN AYLİN', 1.2, { asker: true, kadin: true, sac: '#4a3322', bere: '#23415a' }, {
    tanis: ['Hoş geldiniz komutanım! Aylin. Ekrana bakıyordum, duymadım sizi.'], selam: { her: ['Hoş geldiniz komutanım.', 'Ekran açık, buyurun komutanım.'] },
    konular: [{ k: 'nasil', s: 'Nasıl çalışıyor bu?', a: ['Haritada yeri işaretliyorsunuz, koordinat kendisi çıkıyor. Elle de yazabilirsiniz.', 'Rampa doluysa kol kalkıyor, on saniye falan. Bitince kameradan izliyoruz.'], y: ['Harita, işaret, ateş. Bu kadar komutanım.'] }, { k: 'korku', s: 'İlk atışını hatırlıyor musun?', a: ['Kulaklığı ters takmıştım. Üç gün çınladı.'], y: ['Artık kulaklığı düzgün takıyorum.'] }], veda: ['Kolay gelsin komutanım.', 'Görüşürüz komutanım.'] }),
  atomMudur: Y('atommudur', 'PROFESÖR ORHUN', 0.84, { asker: false, yasli: true, gozluk: true, ust: '#e4e6e0', sacTip: 2 }, {
    tanis: ['Buyurun buyurun. Yalnız hiçbir şeye dokunmayın.', 'Orhun ben. Altı senedir bunu bitirmeye uğraşıyoruz. Dört parça eksik.'], selam: { her: ['Hoş geldiniz.', 'Parça mı getirdiniz?', 'Buyurun, dokunmadan.'] },
    konular: [{ k: 'neden', s: 'Bunu gerçekten kullanacak mısınız?', a: ['Allah göstermesin. Hazır dursun, karşı taraf görsün, vazgeçsin. Ben öyle anlıyorum bu işi.', 'General de atılmasına izin vermez zaten.'], y: ['Dursun orada. Yeter.'] }, { k: 'niyeOra', s: 'Parçalar niye karşıda?', a: ['Onlar da aynısını yapıyor. Bazı parçaları biz yapamıyoruz, onlar yapmış. Durum bu.'], y: ['Bizde olsa sizi yormazdım.'] }], veda: ['Kolay gelsin.', 'Çıkarken kartı okutun.'] }),
  atomTeknisyen: Y('atomtek', 'MÜHENDİS EZGİ', 1.2, { asker: false, kadin: true, ust: '#dfe3e0', sac: '#19130e', gozluk: true }, {
    tanis: ['Merhaba. Ezgi. Eldiven var mı? Yoksa şuradan alın.'], selam: { her: ['Merhaba.', 'Hoş geldiniz. Getirdiniz mi?'] },
    konular: [{ k: 'yuva', s: 'Parçayı getirince ne yapacağım?', a: ['Şu masadaki yuvalara takıyorsunuz. Her parçanın yeri ayrı, yanlış yere girmiyor.', 'Dördü tamam olunca vinç alıp rampaya götürüyor. O kısmı ben yapıyorum.'], y: ['Yuvasına takın, gerisi bende.'] }], veda: ['Görüşürüz.', 'Dikkatli taşıyın lütfen.'] }),
  egitim: Y('egitim', 'YÜZBAŞI İLKER', 0.82, { asker: true, bere: '#5a2320', biyik: true }, {
    tanis: ['Hoş geldin. İlker, eğitim bende.', 'Füzeye adam yetiştiriyorum. Teknisyen de olur, koordinatör de.'], selam: { her: ['Hoş geldin. Adam mı lazım?', 'Buyur. Kurs sürüyor.', 'Gel, gel.'] },
    konular: [{ k: 'fark', s: 'Teknisyenle koordinatörün farkı ne?', a: ['Teknisyen rampada durur. Füzeyi yükler, sen telsizden isteyince atar.', 'Koordinatör salonda oturur. Baskın olunca sen istemeden hedef seçip attırır. İkisi birlikte çalışır.'], y: ['Teknisyen rampada, koordinatör salonda.'] }, { k: 'nereye', s: 'Kurs bitince ne olacak?', a: ['Füze üssüne geçerler. Sen de oradaki masadan kimin hangi rampada duracağını seçersin.'], y: ['Üste, atış masasından yerleştiriyorsun.'] }, { k: 'zor', s: 'Kursta zorlanan oluyor mu?', a: ['Oluyor. Biri matematikten kaçmış, askere gelmiş, karşısına koordinat çıkmış. Ama öğrendi.'], y: ['Bu grup iyi, hızlı öğreniyorlar.'] }], veda: ['Hadi kolay gelsin.', 'Bitince haber veririm.'] })
};
export const yetkiliKisi = (k) => YETKILILER[k] ?? null;
export const YETKILI_YERI = { nobetci: 'GARNİZON KOMUTANLIĞI', harekat: 'GARNİZON · HAREKÂT', ikmal: 'GARNİZON · İKMAL', garnizonKomutani: 'GARNİZON · KOMUTAN ODASI', yaver: 'GARNİZON', subeMemuru: 'ASKERLİK ŞUBESİ', subeBaskani: 'ASKERLİK ŞUBESİ', jandarmaKarakol: 'JANDARMA', jandarmaKomutani: 'JANDARMA', istihbaratUzmani: 'İSTİHBARAT', istihbaratMudur: 'İSTİHBARAT', fuzeKomutan: 'BOZKIR FÜZE ÜSSÜ', fuzeSubay: 'BOZKIR FÜZE ÜSSÜ', atomMudur: 'ATOM ARAŞTIRMA MERKEZİ', atomTeknisyen: 'ATOM ARAŞTIRMA MERKEZİ', egitim: 'KIŞLA · EĞİTİM' };

/* ------------------------------------------------------------
   İşler: konuşma menüsünün başındaki işlevli seçenekler
   ------------------------------------------------------------ */
const kucuk = (p) => PARCALAR[p].ad.toLocaleLowerCase('tr-TR'), basHarf = (m) => m[0].toLocaleUpperCase('tr-TR') + m.slice(1);
const TL = (n) => sayiBicim(n) + ' ₺';
const KESIM = (x) => (Math.abs(x) < 20 ? 'orta geçitten' : `${x < 0 ? 'batıdan' : 'doğudan'}${Math.abs(x) > 90 ? ', en uçtan' : ''}`);
async function sor(g, soru, L) { if (soru && (await g.soyle(soru)) === 'atla') return null; const c = await g.d.cevapSor([...L, { metin: 'Vazgeçtim.', deger: null }]); return g.d._atlandi ? null : c; }

export function yetkiliIsleri(k, c) {
  const S = c.yetkili ??= {}, gun = c.takvim.gun;
  const paraVer = async (g, n) => { if (oyun.paraHarca(n)) return true; await g.soyle(rastgeleSec(['Para yetmiyor komutanım.', 'O kadar yok sende. Sonra gel.'])); return false; };
  switch (k) {
    case 'harekat': return [{ metin: c.gorevler.simdi ? 'Aldığım görev hakkında...' : 'Bana göre bir iş var mı?', onemli: true, etiket: 'GÖREV', yap: async (g) => {
      const G = c.gorevler; if (G.simdi) { const s = await sor(g, `"${G.simdi.g.ad}" sende. Ne oldu?`, [{ metin: 'Uğraşıyorum hâlâ.', deger: 1 }, { metin: 'Yapamayacağım, bırakıyorum.', deger: 2 }]); if (s === 2) { G.birak(); await g.soyle('Tamam, canın sağ olsun. Başkasına veririm.'); } else if (s) await g.soyle('Kolay gelsin.'); return; }
      const L = G.teklif(3); if (!L.length) { await g.soyle('Şu an yok valla. Yarın uğra.'); return; } const q = await sor(g, 'Şunlar var. Hangisi?', L.map((x) => ({ metin: x.ad, deger: x, etiket: TL(x.odul) }))); if (!q) return; if ((await g.soyle(q.soz)) === 'atla') return 'bitir'; const e = await g.d.cevapSor([{ metin: 'Tamam, bende.', deger: 1, onemli: true }, { metin: 'Bu olmaz.', deger: 0 }]); if (e) { G.al(q); await g.soyle(rastgeleSec(['İyi. Dikkat et kendine.', 'Tamamdır, yazdım adını.', 'Sağ ol. Bitince parası hesabında.'])); } } }];
    case 'ikmal': return [{ metin: 'Bugünkü hakkımı alabilir miyim?', onemli: true, etiket: S.ikmal === gun ? 'ALINDI' : 'GÜNLÜK', yap: async (g) => {
      if (S.ikmal === gun) { await g.soyle('Bugün verdim ya komutanım. Yarın gelin.'); return; } S.ikmal = gun; c.tecizhat.cephaneyiTamamla(); c.tecizhat.ver('sargi', { adet: 2 }); c.tecizhat.ver('zirh_hafif'); if (c.karargah) { c.karargah.malzeme += 3; c.karargah.bidon += 1; } c.hud.envanteriGuncelle(c.tecizhat.seritVerisi()); c.hud.bildirim('İKMAL ALINDI', 'Mermi tamam · 2 sargı · 1 hafif yelek · sığınağa malzeme ve yakıt', 'basari', 5200, 'ikmal'); await g.soyle('Mermi, iki sargı, bir yelek. Malzemeyi sığınağa yolluyorum.'); } },
    { metin: 'Füze alalım.', etiket: 'SATIN AL', yap: async (g) => { const q = await sor(g, 'Hangisinden?', FUZE_SIRASI.map((f) => ({ metin: `${FUZELER[f].ad} (depoda ${c.fuzeler.stok[f]})`, deger: f, etiket: TL(FUZELER[f].fiyat) }))); if (!q) return; const h = c.fuzeler.satinAl(q); await g.soyle(h ?? 'Yazdım. Üsse bırakıyorlar.'); } }];
    case 'garnizonKomutani': return [{ metin: 'Hatta takviye lazım komutanım.', onemli: true, etiket: S.takviye === gun ? 'VERİLDİ' : 'GÜNLÜK', yap: async (g) => {
      if (S.takviye === gun) { await g.soyle('Bugünkünü verdim evladım. Yarın bakarız.'); return; } const A = c.birlik.adaylar.filter((a) => a.gorev === 'aday').slice(0, 3); let n = 0; for (const a of A) if (c.birlik.orduyaKat(a)) n++; if (!n) { await g.soyle('Kışla boş şu an. Şubeye uğra, Recep adam çağırsın.'); return; } S.takviye = gun; c.hud.bildirim('TAKVİYE', `${n} asker kışladan hatta çıktı`, 'basari', 4200, 'takviye'); await g.soyle(`${n} kişi yolluyorum. İyi bak onlara.`); } }];
    case 'subeBaskani': case 'subeMemuru': return [{ metin: 'Kışlaya yeni adam çağırabilir miyiz?', onemli: true, etiket: TL(300), yap: async (g) => { if (c.birlik.adaylar.length >= 8) { await g.soyle('Kışlanın önü dolu zaten. Önce onları al.'); return; } if (!(await paraVer(g, 300))) return; let n = 0; for (let i = 0; i < 4; i++) if (c.birlik._adayUret()) n++; c.hud.bildirim('YENİ ADAYLAR', `${n} kişi kışlaya geliyor`, 'basari', 4200, 'sube'); await g.soyle(k === 'subeMemuru' ? 'Aradım, geliyorlar. Evraklarını tamamlasınlar ama.' : 'Aradım. Birazdan kışlada olurlar.'); } }];
    case 'jandarmaKomutani': return [{ metin: 'Kasabaya devriye ve tahliye planı istiyorum.', onemli: true, etiket: c.isgal.devriye >= gun ? 'HAZIR' : TL(900), yap: async (g) => { if (c.isgal.devriye >= gun) { await g.soyle('Hazır zaten. Bir şey olursa halkı indiriyoruz.'); return; } if (!(await paraVer(g, 900))) return; c.isgal.devriye = gun + 3; c.hud.bildirim('TAHLİYE PLANI HAZIR', 'Üç gün boyunca baskında halkın çoğu okulun bodrumuna iner', 'basari', 5600, 'devriye'); await g.soyle('Tamam. Üç gün ekip çıkarırım. Bir şey olursa milleti okulun bodrumuna indiririz.'); } }];
    case 'istihbaratUzmani': case 'istihbaratMudur': return [{ metin: 'Sıradaki baskın hakkında ne biliyorsunuz?', onemli: true, etiket: S.bilgi === c.dalgalar.dalga ? '' : TL(500), yap: async (g) => {
      const d = c.dalgalar, p = d.plan; if (d.dalgaDurumu !== 'ara' || !p) { await g.soyle(d.dalgaDurumu === 'aktif' ? 'Baskın sürüyor şu an, neyi soruyorsun?' : 'Hiçbir hazırlık yok. Hiç ses çıkmıyor.'); return; } if (S.bilgi !== d.dalga && !(await paraVer(g, 500))) return; S.bilgi = d.dalga; const x = p.baskin?.asil ?? 0;
      await g.soyle(`Ne zaman gelecekleri belli değil. Ama ${KESIM(x)} gelecekler, ${Math.round(p.adet / 5) * 5} kişi civarı.`); if (p.general) await g.soyle(`Başlarında ${p.general} var. ${{ yigin: 'O hep yığar, tek yere yüklenir.', sizma: 'Sessiz gelir o. Kenarlara bakın.', ates: 'Önce topla döver, sonra yürür. Sığınaklar hazır olsun.' }[p.uslup] ?? ''}`); c.harita.isaretEkle(x, 0); } },
    { metin: 'Mareşalleri nerede şu an?', etiket: TL(800), yap: async (g) => { if (!(await paraVer(g, 800))) return; const M = c.maresal, yer = { saray: 'sarayda', kisla: 'kışlalarında', ucus: 'hava üssünde', meydan: 'meydanda, halkın içinde' }[M.yer]; await g.soyle(M.vekil > 0 ? 'Yerine biri bakıyor, asıl adam öldü. Şimdilik başsızlar.' : `Son gelen bilgiye göre ${yer}. Bir iki saate yer değiştirir, ona göre.`); } }];
    case 'fuzeKomutan': case 'fuzeSubay': return [{ metin: 'Atış masasını açalım.', onemli: true, etiket: 'ATIŞ', yap: async (g) => { await g.soyle(k === 'fuzeSubay' ? 'Hemen açıyorum komutanım.' : 'Aç Aylin, komutan bakacak.'); setTimeout(() => { if (!c.aktif || c.bitti) return; c.girdi.kilidiBirak(); c.fuzeMasasi.ac(c); }, 350); return 'bitir'; } }];
    case 'atomMudur': case 'atomTeknisyen': return [{ metin: 'Hangi parçalar eksik?', onemli: true, etiket: `${c.atomGorevi.takili} / 4`, yap: async (g) => { const D = c.atomGorevi.durum, E = PARCA_SIRASI.filter((p) => D[p] === 'dusman'), C = PARCA_SIRASI.filter((p) => D[p] === 'canta'); if (c.atomGorevi.asama === 2) { await g.soyle('Eksik yok. Rampada duruyor. General aradı, bağırdı bana da.'); return; } if (C.length) await g.soyle(`${basHarf(C.map(kucuk).join(', '))} sende. Yuvasına takabilirsin.`); if (E.length) { await g.soyle(`${basHarf(E.map(kucuk).join(', '))}. Hepsi Drenova'daki enstitüde.`); await g.soyle('Haritana işaretledim. Gece git, bir de sessiz ol.'); c.harita.isaretEkle(207, -640); } else if (!C.length) await g.soyle('Hepsi takıldı. Vinç çalışıyor.'); } }];
    case 'egitim': return Object.entries(KURSLAR).map(([t, K]) => ({ metin: `${K.ad} yetiştirelim.`, onemli: true, etiket: TL(K.fiyat), yap: async (g) => { const h = c.fuzeler.kursAc(t); if (h) { await g.soyle(h); return; } c.hud.bildirim('KURS BAŞLADI', `${K.ad} · bitince füze üssüne geçer`, 'basari', 4600, 'kurs'); await g.soyle(rastgeleSec(['Tamam, birini alıyorum. Bitince haber veririm.', 'İyi, aklımda biri var zaten. Bugün başlıyor.', 'Yazdım. Çok sürmez.'])); } }));
    default: return [];
  }
}

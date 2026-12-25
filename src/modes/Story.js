/* ============================================================
   BORGENEKON — HİKÂYE MODU
   Harekât günlüğü: bölümler sırayla açılır. Her bölüm bir
   brifing sineması ve hedefi olan bir harekâttan oluşur.
   Bu yapı sonraki bölümler ve çok oyunculu mod için
   genişletilebilir biçimde kurulmuştur.
   ============================================================ */

import { ses } from '../core/Audio.js';
import { oyun, DURUM } from '../core/GameState.js';
import { Senaryo, senaryoyuDenetle } from './Senaryo.js';

/* Bölümler Senaryo.js'in yürüttüğü adım listeleridir; konumlar
   [x, z] olarak dünya koordinatıdır (sınır z = 0, köy z > 0). */
export const BOLUMLER = [
  {
    anahtar: 'b1',
    ad: 'BÖLÜM 1 — İLK NÖBET',
    aciklama: 'Sınır hattına ilk intikal. Üç dalga boyunca hattı tut.',
    hedef: { dalga: 3 },
    gerekli: null,
    sonraki: 'b2',
    zorluk: 1,
    sonuc: 'İlk nöbetin bitti. Hat tutuldu.',
    yer: 'SINIR HATTI · İLERİ KARAKOL — 06:12',
    brifing: [
      ['KOMUTAN', 'Gel gel, kapıyı ört. Yeni gelen sensin değil mi?'],
      ['KOMUTAN', 'İlk nöbetin bu gece. Heyecanlısındır, normal. Ben de ilk gece sabaha kadar tuvalete gittim.'],
      ['KOMUTAN', 'Arkamızda köy var, yirmi üç hane. Önümüz sınır. Sis bastırdı, bir şey göremiyoruz ama ses var.'],
      ['KOMUTAN', 'Üç kere gelirler diye düşünüyorum. İlk ikisi yoklama olur, asıl üçüncüsü. Onu da atlatırsak tamam.']
    ],
    cevaplar: [
      { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' },
      { metin: 'Üç dalga ne kadar sürer?', deger: 'sure' },
      { metin: 'Benden önceki nöbetçiye ne oldu?', deger: 'once' },
      { metin: 'İlk nöbetinizi hatırlıyor musunuz?', deger: 'ilk' }
    ],
    cevapKarsiligi: {
      sure: [['KOMUTAN', 'Belli olmuyor. Beş dakika da sürer, yirmi dakika da.'], ['KOMUTAN', 'Ara verdiklerinde hemen şarjörünü doldur, oturma.']],
      once: [['KOMUTAN', 'Terhis oldu. Fırın açmış, geçen hafta kurabiye yolladı bize. İyi çocuktu.']],
      ilk: [['KOMUTAN', 'Çalıya ateş ettim. Üç el. Adam sandım.'], ['KOMUTAN', 'Gülme lan. Sen de yaparsın, görürsün.']]
    },
    kapanis: ['KOMUTAN', 'Telsizin açık kalsın, ben söylerim ne yapacağını. Hadi bakalım.'],
    adimlar: [
      { tip: 'zaman', saat: 6.2, hava: 'acik' },
      { tip: 'konus', metin: 'Bir iki, ses geliyor mu? Tamam. Ana geçidin arkasında kum torbaları var, oraya geç.', ardindan: true },
      { tip: 'git', nokta: [8, 14], yaricap: 6, baslik: 'ANA GEÇİT MEVZİSİNE GEÇ', isaret: 'MEVZİ' },
      { tip: 'konus', metin: 'İyi, orada kal. Kafanı çok çıkarma. Geliyorlar, hazır ol.' },
      { tip: 'saldiri', baslik: 'BİRİNCİ DALGAYI PÜSKÜRT', ust: 'BİRİNCİ DALGA', sonSoz: 'İkinci kol yolda olabilir',
        gruplar: [{ tur: 'sizici', adet: 5, ara: 2.6 }] },
      { tip: 'konus', metin: 'Aferin, iyiydi. Şarjörünü doldur, şimdi doğuya kayıyorlar.' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'git', nokta: [52, 13], yaricap: 7, baslik: 'DOĞU GEDİĞİNE KAY', isaret: 'DOĞU GEDİĞİ' },
      { tip: 'saldiri', baslik: 'DOĞU GEDİĞİNİ KAPAT', ust: 'İKİNCİ DALGA', sonSoz: 'Doğu gediği temiz',
        gruplar: [{ tur: 'sizici', adet: 5, x: 58, ara: 2.2 }, { tur: 'kesif', adet: 2, x: 58, t: 7 }] },
      { tip: 'konus', metin: 'Dur, dur! Asıl kalabalık ana geçitten geliyor. Geri dön, koş!', ardindan: true },
      { tip: 'ikmal', kontrol: true },
      { tip: 'git', nokta: [8, 14], yaricap: 9, baslik: 'ANA GEÇİDE DÖN', isaret: 'ANA GEÇİT' },
      { tip: 'savun', nokta: [6, 15], yaricap: 26, sure: 60, baslik: 'GEÇİDİ TUT', sonSoz: 'Geçit bizde',
        gruplar: [
          { tur: 'sizici', adet: 6, x: 0, ara: 4 },
          { tur: 'kesif', adet: 4, t: 14, ara: 5 },
          { tur: 'agirSilah', adet: 1, x: 0, t: 32 }
        ] },
      { tip: 'konus', metin: 'Tamam, bitti. Çekildiler. Aferin asker, gel, kurabiye kaldı, sana ayırdım.' }
    ]
  },
  {
    anahtar: 'b2',
    ad: 'BÖLÜM 2 — MESKÛN MAHAL',
    aciklama: 'Gece hattı delen bir grup köye yerleşti. İki askerle ev ev temizle, meydanı tut.',
    hedef: null,
    gerekli: 'b1',
    sonraki: 'b3',
    zorluk: 3,
    sonuc: 'Köy temizlendi, halk evine dönüyor.',
    yer: 'KÖY · BATI MAHALLESİ — 05:40',
    brifing: [
      ['KOMUTAN', 'Oturma, vakit yok. Gece batıdan bir grup sızmış, köye girmişler.'],
      ['KOMUTAN', 'Evlerin içindeler. Halkı arkadan çıkardık, terlikle geldi millet.'],
      ['KOMUTAN', 'Evler milletin evi, ona göre. Etrafı dağıtma. Köşeleri de dikkatli dön.'],
      ['KOMUTAN', 'Yanına iki asker veriyorum. Batıdan gir, karakola kadar temizle. Sonra meydanda bekle, yardıma gelirler onlara.']
    ],
    cevaplar: [
      { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' },
      { metin: 'Bizi bekliyorlar mı?', deger: 'pusu' },
      { metin: 'Yanımdaki askerler kim?', deger: 'tim' },
      { metin: 'İçeride kalan olabilir mi?', deger: 'sivil' }
    ],
    cevapKarsiligi: {
      pusu: [['KOMUTAN', 'Haberleri yok. Adamlar oturmuş çay içiyor. Seni görmedikçe kıpırdamazlar.'], ['KOMUTAN', 'Çömelerek git, arkalarından dolan. Susturucun varsa tak.']],
      tim: [['KOMUTAN', 'İyi çocuklar, güvenebilirsin. Biri bu köylü zaten, her sokağı bilir.']],
      sivil: [['KOMUTAN', 'Yok, saydık, hepsi çıktı. Bir tek çocuğun kedisi kalmış, sarı bir kedi.'], ['KOMUTAN', 'Görürsen kapıyı açık bırak da çıksın hayvan.']]
    },
    adimlar: [
      { tip: 'zaman', saat: 5.9, hava: 'parcali' },
      { tip: 'tim', adet: 2 },
      { tip: 'konus', metin: 'Çocuklar arkanda. Köyün batı girişinde toplanın.', ardindan: true },
      { tip: 'git', nokta: [-62, 62], yaricap: 6, baslik: 'BATI GİRİŞİNE ULAŞ', isaret: 'TOPLANMA' },
      { tip: 'konus', metin: 'İlk evlerin orada dolaşıyorlar. Yavaş git, ses yapma.' },
      { tip: 'temizle', kontrol: true, baslik: 'BATI EVLERİNİ TEMİZLE', ipucu: 'Çömelirsen geç fark edilirsin', gorus: 28,
        gruplar: [
          { tur: 'sizici', adet: 2, yer: [-60, 44], yay: 4 },
          { tur: 'sizici', adet: 2, yer: [-37, 45], yay: 4 },
          { tur: 'kesif', adet: 1, yer: [-54, 30], yay: 3 }
        ] },
      { tip: 'konus', metin: 'Batı tamam. Kalanlar karakolun orada, birinde ağır silah var, dikkat.', ardindan: true },
      { tip: 'ikmal', kontrol: true },
      { tip: 'git', nokta: [-6, 34], yaricap: 7, baslik: 'KARAKOLA YAKLAŞ', isaret: 'KÖY MEYDANI' },
      { tip: 'temizle', baslik: 'KARAKOL ÇEVRESİNİ TEMİZLE', gorus: 30,
        gruplar: [
          { tur: 'agirSilah', adet: 1, yer: [16, 24], yay: 3 },
          { tur: 'sizici', adet: 3, yer: [30, 34], yay: 5 },
          { tur: 'kesif', adet: 2, yer: [4, 45], yay: 4 }
        ] },
      { tip: 'konus', metin: 'Dediğim oldu, yardıma geliyorlar! Karakolun önünü tut, bırakma!' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'savun', nokta: [6, 22], yaricap: 28, sure: 75, baslik: 'KARAKOLU SAVUN', sonSoz: 'Köy yeniden bizde',
        gruplar: [
          { tur: 'sizici', adet: 7, x: 0, ara: 4 },
          { tur: 'kesif', adet: 5, x: -58, t: 12, ara: 5 },
          { tur: 'agirSilah', adet: 2, x: 0, t: 26, ara: 12 },
          { tur: 'bombaci', adet: 1, t: 48 }
        ] },
      { tip: 'konus', metin: 'Tamam, köy temiz. Haber verdim, millet dönüyor. Kediyi de bulmuşlar. Aferin.' }
    ]
  },
  {
    anahtar: 'b3',
    ad: 'BÖLÜM 3 — GECE BASKINI',
    aciklama: 'Zifiri karanlıkta sınırın öte yanına geç, keşif kollarını sustur, dönüşte hattı tut.',
    hedef: null,
    gerekli: 'b2',
    sonraki: 'b4',
    zorluk: 5,
    sonuc: 'Gece bitti, hat yerinde duruyor.',
    yer: 'BATI GEDİĞİ — 23:10',
    brifing: [
      ['KOMUTAN', 'Işığı söndür, gözün alışsın. Bu gece ay yok, zifiri karanlık.'],
      ['KOMUTAN', 'Karşıda, yıkıntıların orada iki keşif kolu var. Yol açıyorlar, arkadan kalabalık gelecek.'],
      ['KOMUTAN', 'O iki kolu indireceksin, sessizce. Yol gösteren olmazsa arkadakiler yolu bulamaz.'],
      ['KOMUTAN', 'Sonra hemen geri dön, hattı tut. Yine de gelirler çünkü.']
    ],
    cevaplar: [
      { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' },
      { metin: 'Fark edilirsem?', deger: 'fark' },
      { metin: 'Karanlıkta yolumu nasıl bulacağım?', deger: 'yol' },
      { metin: 'Neden ben komutanım?', deger: 'neden' }
    ],
    cevapKarsiligi: {
      fark: [['KOMUTAN', 'Karanlıkta seni yakından görürler ancak. Ama ateş edersen herkes uyanır.'], ['KOMUTAN', 'O zaman da çabuk ol, uzatma.']],
      yol: [['KOMUTAN', 'Ekranda işaretledim, onu takip et. Dönüşte de aynı yoldan gel.']],
      neden: [['KOMUTAN', 'Köydeki işi iyi yaptın, etrafı da dağıtmamışsın.'], ['KOMUTAN', 'Bu gece sessiz çalışacak adam lazım. Sen olursun dedim.']]
    },
    adimlar: [
      { tip: 'zaman', saat: 23.2, hava: 'parcali' },
      { tip: 'konus', metin: 'Batı gediğine in. Fener açma, konuşma. Lazım olursa telsize iki kere bas.', ardindan: true },
      { tip: 'git', nokta: [-58, 8], yaricap: 6, baslik: 'BATI GEDİĞİNE SOKUL', isaret: 'BATI GEDİĞİ' },
      { tip: 'konus', metin: '(Fısıltıyla) İlk kol yıkıntının önünde. Eğil, iyice yaklaş, bıçakla hallet.' },
      { tip: 'temizle', kontrol: true, baslik: 'BİRİNCİ KEŞİF KOLU', ipucu: 'Bıçak ve ses bastırıcı duyulmaz', gorus: 30,
        gruplar: [{ tur: 'kesif', adet: 3, yer: [-54, -26], yay: 5 }] },
      { tip: 'temizle', kontrol: true, baslik: 'İKİNCİ KEŞİF KOLU', ipucu: 'Bıçak ve ses bastırıcı duyulmaz', gorus: 30,
        gruplar: [
          { tur: 'kesif', adet: 3, yer: [-24, -38], yay: 5 },
          { tur: 'keskinNisanci', adet: 1, yer: [-8, -32], yay: 3 }
        ] },
      { tip: 'konus', metin: 'Oldu! Telsizde birbirlerine "neredesin" diyorlar. Şimdi hepsi gelecek, hatta dön, çabuk!', ardindan: true },
      { tip: 'git', nokta: [6, 14], yaricap: 8, baslik: 'HATTA DÖN', isaret: 'ANA GEÇİT' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'savun', nokta: [6, 16], yaricap: 28, sure: 90, baslik: 'GECEYİ TUT', sonSoz: 'Birinci hücum kırıldı',
        gruplar: [
          { tur: 'sizici', adet: 9, x: 0, ara: 4 },
          { tur: 'kesif', adet: 6, t: 10, ara: 7 },
          { tur: 'agirSilah', adet: 3, x: 0, t: 24, ara: 14 },
          { tur: 'bombaci', adet: 2, x: 0, t: 45, ara: 16 }
        ] },
      { tip: 'zaman', saat: 4.6, hava: 'yagmur' },
      { tip: 'konus', metin: 'Yağmur başladı, duyamıyoruz artık. Doğudan bir kol daha geliyor, dikkat!' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'git', nokta: [50, 13], yaricap: 8, baslik: 'DOĞU GEDİĞİNE KOŞ', isaret: 'DOĞU GEDİĞİ' },
      { tip: 'saldiri', baslik: 'SON KOLU DURDUR', ust: 'SAĞANAK ALTINDA', sonSoz: 'Gün ağarıyor',
        gruplar: [
          { tur: 'sizici', adet: 6, x: 58, ara: 2 },
          { tur: 'agirSilah', adet: 2, x: 58, t: 6, ara: 6 },
          { tur: 'bombaci', adet: 2, x: 58, t: 14, ara: 5 },
          { tur: 'keskinNisanci', adet: 1, x: 58, t: 9 }
        ] },
      { tip: 'zaman', saat: 6.1, hava: 'parcali' },
      { tip: 'konus', metin: 'Tamam, bitti, hava da aydınlanıyor. Gel hadi, kahvaltı benden.' }
    ]
  },
  {
    anahtar: 'b4',
    ad: 'BÖLÜM 4 — HÜCRE SORUMLUSU',
    aciklama: 'Bütün baskınları yöneten isim bu akşam sınırda. Geçmesine izin verme.',
    hedef: null,
    gerekli: 'b3',
    sonraki: null,
    zorluk: 7,
    sonuc: 'Hücre dağıldı. Hudut bir süre sakin.',
    yer: 'İLERİ KARAKOL — 17:20',
    brifing: [
      ['KOMUTAN', '* Masada üç harita açık. Komutan ayakta, elinde kalem.'],
      ['KOMUTAN', 'Üç baskını da aynı adam planlamış. Altı aydır arıyoruz, sonunda yerini bulduk.'],
      ['KOMUTAN', 'Bu akşam karşıdaki yıkıntılarda adamlarıyla buluşacak. Yarın kaybolur yine. Bugün almamız lazım.'],
      ['KOMUTAN', 'Üç asker veriyorum sana. Adam vurulunca iş bitmez ama, kalanlar köye yürür. Ona da hazır ol.'],
      ['KOMUTAN', 'Vurunca orada oyalanma, hemen geri dön.']
    ],
    cevaplar: [
      { metin: 'Emredersiniz komutanım.', deger: 'tamam', onemli: true, etiket: 'BAŞLA' },
      { metin: 'Onu nasıl tanırım?', deger: 'kim' },
      { metin: 'Sağ yakalama ihtimali var mı?', deger: 'sag' },
      { metin: 'Bu iş bitince ne olacak?', deger: 'sonra' }
    ],
    cevapKarsiligi: {
      kim: [['KOMUTAN', 'Kasklı, ağır yelekli olan o. Yanında hep koruma var. Kafasına nişan al.'], ['KOMUTAN', 'Emir veren o zaten, görünce anlarsın.']],
      sag: [['KOMUTAN', 'Düşündük onu. Dört koruması var, açık arazi. Çocukları tehlikeye atamam.']],
      sonra: [['KOMUTAN', 'Bir süre rahat ederiz. Köyde düğün var, iki kere ertelediler bunlar yüzünden.'], ['KOMUTAN', 'Biz de davetliyiz. Sağ salim dön yani.']]
    },
    adimlar: [
      { tip: 'zaman', saat: 17.4, hava: 'acik' },
      { tip: 'tim', adet: 3 },
      { tip: 'konus', metin: 'Ana geçitten geç. Geçmeden silahına, şarjörüne bir bak.', ardindan: true },
      { tip: 'git', nokta: [2, 6], yaricap: 6, baslik: 'ANA GEÇİDE ULAŞ', isaret: 'ANA GEÇİT' },
      { tip: 'temizle', kontrol: true, baslik: 'DIŞ NÖBETÇİLERİ İNDİR', gorus: 34,
        gruplar: [
          { tur: 'sizici', adet: 3, yer: [12, -26], yay: 6 },
          { tur: 'keskinNisanci', adet: 1, yer: [36, -34], yay: 3 }
        ] },
      { tip: 'konus', metin: 'Dürbünden görüyorum, yıkıntının arkasında. O. Dört koruması var. Şimdi!', ardindan: true },
      { tip: 'temizle', kontrol: true, baslik: 'HÜCRE SORUMLUSUNU ETKİSİZ KIL', isaret: 'HÜCRE', gorus: 36,
        gruplar: [
          { tur: 'komutan', adet: 1, yer: [26, -66], yay: 2 },
          { tur: 'agirSilah', adet: 2, yer: [18, -62], yay: 4 },
          { tur: 'sizici', adet: 2, yer: [35, -62], yay: 4 }
        ] },
      { tip: 'konus', metin: 'Vurdun! Vurdun onu! Hepsi üstünüze geliyor, köye çekil, çabuk!', ardindan: true },
      { tip: 'git', nokta: [6, 20], yaricap: 9, baslik: 'KÖYE ÇEKİL', isaret: 'KARAKOL' },
      { tip: 'zaman', saat: 19.6, hava: 'kapali' },
      { tip: 'ikmal', kontrol: true },
      { tip: 'savun', nokta: [6, 22], yaricap: 30, sure: 100, baslik: 'SON HÜCUMU KIR', sonSoz: 'Hücre dağıldı',
        gruplar: [
          { tur: 'sizici', adet: 11, ara: 4 },
          { tur: 'kesif', adet: 7, t: 8, ara: 7 },
          { tur: 'agirSilah', adet: 4, x: 0, t: 20, ara: 14 },
          { tur: 'bombaci', adet: 3, t: 36, ara: 15 },
          { tur: 'keskinNisanci', adet: 2, t: 30, ara: 20 },
          { tur: 'komutan', adet: 1, x: 0, t: 70 }
        ] },
      { tip: 'konus', metin: 'Tamam, bitti. Kimse kalmadı. Aferin size. Hadi gelin, düğüne geç kalıyoruz.' }
    ]
  }
];

export class HikayeModu {
  constructor({ diyalog, hud, cephe }) {
    this.diyalog = diyalog;
    this.hud = hud;
    this.cephe = cephe;
    this.olaylar = {};
    this.aktifBolum = null;
    for (const b of BOLUMLER) for (const h of senaryoyuDenetle(b)) console.error('[hikâye] bölüm verisi hatalı:', h);
  }

  bolumBul(anahtar) { return BOLUMLER.find((b) => b.anahtar === anahtar) ?? null; }

  _bolumDurumu(b) {
    const tamam = oyun.kunye.tamamlananBolumler.includes(b.anahtar);
    const kilitli = b.gerekli ? !oyun.kunye.tamamlananBolumler.includes(b.gerekli) : false;
    return { tamam, kilitli };
  }

  /** Bölüm listesini gösterir; seçilen bölümü başlatır. */
  async menuAc() {
    oyun.durumaGec(DURUM.SINEMATIK);
    this.hud.goster(false);
    this.diyalog.ac({ yer: 'HAREKÂT GÜNLÜĞÜ', portre: 'yok' });

    const liste = BOLUMLER.map((b) => {
      const d = this._bolumDurumu(b);
      return {
        anahtar: b.anahtar,
        ad: b.ad,
        aciklama: b.aciklama,
        kilitli: d.kilitli || !!b.yapimda,
        tamam: d.tamam
      };
    });

    const secim = await this.diyalog.bolumListesi(liste);
    if (!secim) {
      this.diyalog.kapat();
      this.olaylar.anaMenu?.();
      return;
    }
    const bolum = BOLUMLER.find((b) => b.anahtar === secim);
    if (!bolum || bolum.yapimda) {
      this.diyalog.kapat();
      this.olaylar.anaMenu?.();
      return;
    }
    await this.bolumBaslat(bolum);
  }

  /** '* ' ile başlayan satır eylemdir: eğik ve sessiz yazılır. */
  _soyle(kim, metin) {
    const eylem = metin.startsWith('* ');
    return this.diyalog.konus(kim, eylem ? metin.slice(2) : metin, { eylem, perde: 0.62 });
  }

  async bolumBaslat(bolum) {
    this.aktifBolum = bolum;
    ses.muzik('gerilim');
    this.diyalog.ac({ yer: bolum.yer ?? '', portre: 'komutan' });

    const kayitli = Senaryo.kontrolNoktasi(bolum);
    const devam = await this.diyalog.bolumKarti({
      etiket: 'HİKÂYE MODU',
      ad: bolum.ad,
      aciklama: bolum.aciklama,
      dugmeler: [
        ...(kayitli > 0 ? [{ metin: 'KONTROL NOKTASINDAN SÜR', deger: 'kontrol', birincil: true }] : []),
        { metin: 'BRİFİNGE GEÇ', deger: 'devam', birincil: kayitli === 0 },
        { metin: 'GERİ', deger: 'geri' }
      ]
    });
    if (devam === 'geri') {
      this.diyalog.kapat();
      await this.menuAc();
      return;
    }

    if (devam === 'kontrol') {
      this.diyalog.kapat();
      this.olaylar.harekatBaslat?.({ mod: 'hikaye', bolum, hedef: bolum.hedef, devam: true });
      return;
    }

    /* --- brifing --- */
    for (const [konusan, metin] of bolum.brifing ?? []) {
      const s = await this._soyle(konusan, metin);
      if (s === 'atla') break;
    }

    if (bolum.cevaplar) {
      /* Her soru bir kez sorulabilir; oyuncu hazır olunca başlar. */
      const kalan = [...bolum.cevaplar];
      for (;;) {
        const secim = await this.diyalog.cevapSor(kalan);
        const cvp = bolum.cevapKarsiligi?.[secim];
        if (secim === 'tamam' || !cvp || this.diyalog._atlandi) break;
        kalan.splice(kalan.findIndex((x) => x.deger === secim), 1);
        for (const [k, m] of (Array.isArray(cvp[0]) ? cvp : [cvp])) if ((await this._soyle(k, m)) === 'atla') break;
      }
    }

    if (bolum.kapanis) {
      await this.diyalog.konus(bolum.kapanis[0], bolum.kapanis[1]);
    }

    this.diyalog.kapat();

    /* --- harekâtı başlat --- */
    this.olaylar.harekatBaslat?.({
      mod: 'hikaye',
      bolum,
      hedef: bolum.hedef
    });
  }

  /** Bölüm tamamlandığında çağrılır. */
  bolumTamamlandi(bolumAnahtari) {
    if (!oyun.kunye.tamamlananBolumler.includes(bolumAnahtari)) {
      oyun.kunye.tamamlananBolumler.push(bolumAnahtari);
      oyun.kaydet();
    }
  }
}

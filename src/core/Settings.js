/* ============================================================
   BORGENEKON — ayar sistemi
   Şema tabanlı: her ayarın türü, varsayılanı, açıklaması ve
   performans etkisi burada tanımlıdır. Ayarlar menüsü bu
   şemadan otomatik üretilir.
   ============================================================ */

import { SINIF, SINIF_AYARI, KART, MOBIL } from './Donanim.js';
import { OlayYayici, derinBirlestir, kistir } from './Utils.js';

const KAYIT_ANAHTARI = 'borgenekon.ayarlar.v1';
const KARE_SINIRI_GECIS_ANAHTARI = 'borgenekon.performans.kare-siniri.v1';

/* ------------------------------------------------------------
   Şema
   tur: 'anahtar' | 'kaydirici' | 'secim' | 'tus'
   perf: 'dusuk' | 'orta' | 'yuksek'  (performans maliyeti)
   ------------------------------------------------------------ */
export const SEMA = {
  grafik: {
    etiket: 'GRAFİK',
    gruplar: [
      {
        ad: 'Görüntü',
        ayarlar: {
          yuzeyAyrintisi: {
            etiket: 'Işık ve yüzey hesabı', tur: 'secim', secenekler: [['tost', 'EN SADE'], ['sade', 'SADE'], ['tam', 'TAM']],
            varsayilan: 'tam', perf: 'yuksek',
            aciklama: 'Sade: piksel başına ışık, gölge ve zemin hesabı yarıdan aza iner; görüntü biraz düzleşir. 2-4 GB ekran kartlarında ve telefonda en çok hız kazandıran ayardır. En sade: yalnız düz güneş ışığı, desensiz zemin. Değişiklik oyunu yeniden açınca geçerli olur.'
          },
          cozunurlukOlcegi: {
            etiket: 'Çözünürlük ölçeği', tur: 'kaydirici',
            min: 0.5, max: 2, adim: 0.05,             varsayilan: 1,
            birim: 'x', perf: 'yuksek',
            aciklama: 'Oyunun hangi çözünürlükte çizildiğini belirler. 1.0 ekranının gerçek çözünürlüğüdür. Düşürmek performansı belirgin artırır; yükseltmek görüntüyü keskinleştirir (süper örnekleme).'
          },
          gorusAlani: {
            etiket: 'Görüş alanı (FOV)', tur: 'kaydirici',
            min: 60, max: 110, adim: 1, varsayilan: 85, birim: '°', perf: 'dusuk',
            aciklama: 'Dikey görüş açısı. Geniş değerler çevreyi daha fazla gösterir ama silahı küçültür ve kenarlarda bozulma yapar.'
          },
          tamEkran: {
            etiket: 'Tam ekran', tur: 'anahtar', varsayilan: false, perf: 'dusuk',
            aciklama: 'Oyunu tam ekrana alır. F11 ile de değiştirilebilir.'
          }
        }
      },
      {
        ad: 'Kalite',
        ayarlar: {
          hazirAyar: {
            etiket: 'Hazır kalite ayarı', tur: 'secim',
            secenekler: [['tost', 'TOST MAKİNESİ'], ['mobil', 'TELEFON'], ['patates', 'EN HAFİF'], ['dusuk', 'DÜŞÜK'], ['akici', 'AKICI'], ['orta', 'ORTA'], ['yuksek', 'YÜKSEK'], ['ultra', 'ULTRA'], ['ozel', 'ÖZEL']],
            varsayilan: 'orta', perf: 'yuksek',
            aciklama: 'Aşağıdaki kalite ayarlarını tek seferde uygular. TOST MAKİNESİ ekran kartı olmayan bilgisayarda bile akıcı oynatır: görüntü iyice sadeleşir, sis yaklaşır; tam etkisi için oyunu yeniden aç. EN HAFİF eski bilgisayar içindir: gölgeyi, parlamayı, uzak otu kapatır ama görüntüyü bulandırmaz. Herhangi bir ayarı elle değiştirirsen "ÖZEL" olur.'
          },
          gorusMesafesi: {
            etiket: 'Görüş mesafesi', tur: 'kaydirici',
            min: 150, max: 2000, adim: 50, varsayilan: 520, birim: ' m', perf: 'orta',
            aciklama: 'Nesnelerin çizildiği en uzak mesafe. Kısaltmak performansı artırır ama ufukta nesneler aniden belirir.'
          },
          dokuKalitesi: {
            etiket: 'Doku kalitesi', tur: 'secim',
            secenekler: [['dusuk', 'DÜŞÜK'], ['orta', 'ORTA'], ['yuksek', 'YÜKSEK']],
            varsayilan: 'yuksek', perf: 'orta',
            aciklama: 'Üretilen dokuların çözünürlüğü. Düşük değerler bellek kullanımını azaltır, zemin ve duvarlar bulanıklaşır.'
          },
          anizotropik: {
            etiket: 'Anizotropik filtreleme', tur: 'secim',
            secenekler: [[1, 'KAPALI'], [2, '2x'], [4, '4x'], [8, '8x'], [16, '16x']],
            varsayilan: 4, perf: 'dusuk',
            aciklama: 'Eğik açıyla bakılan yüzeylerin (zemin gibi) uzakta bulanıklaşmasını engeller. Maliyeti düşüktür, görsel kazancı yüksektir.'
          },
          kenarYumusatma: {
            etiket: 'Kenar yumuşatma', tur: 'secim',
            secenekler: [['kapali', 'KAPALI'], ['fxaa', 'FXAA'], ['msaa2', 'MSAA 2x'], ['msaa4', 'MSAA 4x']],
            varsayilan: 'fxaa', perf: 'orta',
            aciklama: 'Tırtıklı kenarları yumuşatır. FXAA hızlıdır ama hafif bulanıklık katar; MSAA daha keskin ama daha pahalıdır.'
          }
        }
      },
      {
        ad: 'Gölgeler',
        ayarlar: {
          golgeKalitesi: {
            etiket: 'Gölge kalitesi', tur: 'secim',
            secenekler: [['kapali', 'KAPALI'], ['dusuk', 'DÜŞÜK'], ['orta', 'ORTA'], ['yuksek', 'YÜKSEK'], ['ultra', 'ULTRA']],
            varsayilan: 'orta', perf: 'yuksek',
            aciklama: 'Orta ve üstünde güneşin gölge haritası 4096 pikseldir ve gölge, nesneden uzaklaştıkça yumuşar. Düşük, 1024 piksel ve sert kenarlıdır; performans sıkıntısında ilk burayı düşür.'
          },
          golgeMesafesi: {
            etiket: 'Gölge mesafesi', tur: 'kaydirici',
            min: 40, max: 400, adim: 10, varsayilan: 90, birim: ' m', perf: 'orta',
            aciklama: 'Keskin gölgelerin ne kadar uzağa kadar çizileceği. Uzak mesafe daha gerçekçidir ama gölge çözünürlüğünü aynı alana yayar.'
          },
          haritadaDusman: {
            etiket: 'Haritada düşman göster', tur: 'anahtar', varsayilan: false,
            aciklama: 'Kapalıyken düşmanlar mini haritada ve büyük haritada görünmez; temas bilgisini gözünle ve telsizle edinirsin. Gerçekçi oynanış için kapalı önerilir.'
          },
          ortamYansimasi: {
            etiket: 'Ortam yansıması (IBL)', tur: 'anahtar', varsayilan: true, perf: 'orta',
            aciklama: 'Metal, cam ve ıslak yüzeyler gökyüzünü yansıtır. Silahlara ve zırhlara belirgin derinlik katar; eski ekran kartlarında kare süresini bir miktar artırır.'
          },
          koseGolgesi: {
            etiket: 'Köşe gölgesi', tur: 'anahtar', varsayilan: true, perf: 'orta',
            aciklama: 'GTAO: duvar ve kaya diplerini, tekerlek aralarını, ot içlerini, saçak altlarını karartır; nesneler yere basar. Görüntüye en çok derinlik katan ayarlardan biridir.'
          }
        }
      },
      {
        ad: 'Dünya',
        ayarlar: {
          bitkiYogunlugu: {
            etiket: 'Bitki yoğunluğu', tur: 'kaydirici',
            min: 0, max: 1.5, adim: 0.05, varsayilan: 0.6, birim: 'x', perf: 'yuksek',
            aciklama: 'Çalı, ot ve kaya gibi dekor nesnelerinin yoğunluğu. Çok sayıda küçük nesne çizim çağrısı maliyetini artırır.'
          },
          sisYogunlugu: {
            etiket: 'Atmosferik sis', tur: 'kaydirici',
            min: 0, max: 2, adim: 0.1, varsayilan: 1, birim: 'x', perf: 'dusuk',
            aciklama: 'Uzaklığı okunur kılan hava perspektifi. Kapatmak ufku keskinleştirir ama mesafe hissini azaltır.'
          }
        }
      }
    ]
  },

  efektler: {
    etiket: 'EFEKTLER',
    gruplar: [
      {
        ad: 'Muharebe efektleri',
        ayarlar: {
          parcacikYogunlugu: {
            etiket: 'Parçacık yoğunluğu', tur: 'kaydirici',
            min: 0, max: 2, adim: 0.1, varsayilan: 0.8, birim: 'x', perf: 'orta',
            aciklama: 'Toz, kıvılcım, namlu alevi ve isabet efektlerinin miktarı.'
          },
          izBirakma: {
            etiket: 'Mermi izi', tur: 'anahtar', varsayilan: true, perf: 'dusuk',
            aciklama: 'Merminin havada bıraktığı ince ışık izi.'
          },
          isabetIzleri: {
            etiket: 'İsabet izleri', tur: 'anahtar', varsayilan: true, perf: 'orta',
            aciklama: 'Mermilerin yüzeylerde bıraktığı delik ve çatlak izleri sahnede kalır.'
          },
          kanEfekti: {
            etiket: 'Kan efektleri', tur: 'anahtar', varsayilan: true, perf: 'dusuk',
            aciklama: 'İsabet anında kan sıçraması parçacıkları.'
          }
        }
      },
      {
        ad: 'Kamera',
        ayarlar: {
          isikParlamasi: {
            etiket: 'Işık parlaması', tur: 'anahtar', varsayilan: true, perf: 'dusuk',
            aciklama: 'Güneş vuran metal, lamba ve namlu alevi çevresine yumuşakça taşar.'
          },
          keskinlik: {
            etiket: 'Görüntü keskinliği', tur: 'kaydirici',
            min: 0, max: 1, adim: 0.05, varsayilan: 0.55, birim: 'x', perf: 'dusuk',
            aciklama: 'Dokuları ve kenarları belirginleştirir; düşük çözünürlük ölçeğinde bulanıklığı geri alır.'
          },
          ekranSarsintisi: {
            etiket: 'Ekran sarsıntısı', tur: 'kaydirici',
            min: 0, max: 2, adim: 0.1, varsayilan: 1, birim: 'x', perf: 'dusuk',
            aciklama: 'Ateş etme, patlama ve hasar anlarında kameranın sarsılma şiddeti.'
          },
          renkHavasi: {
            etiket: 'Renk ayarı', tur: 'secim',
            secenekler: [['fragman', 'FRAGMAN'], ['dogal', 'DOĞAL'], ['soguk', 'SOĞUK'], ['sicak', 'SICAK'], ['solgun', 'SOLGUN']],
            varsayilan: 'fragman', perf: 'dusuk',
            aciklama: 'Görüntünün genel rengi. Saat ve yağmur kendi tonunu bunun üstüne ekler.'
          },
          hareketBulanikligi: {
            etiket: 'Hareket bulanıklığı', tur: 'kaydirici', min: 0, max: 1, adim: 0.1, varsayilan: 0.5, birim: 'x', perf: 'dusuk',
            aciklama: 'Hızlı dönüşte ve sürüşte çevre hafifçe izlenir; elindeki silah ve araç içi keskin kalır. 0 kapatır.'
          },
          bulutDenizi: {
            etiket: 'Uçuşta gerçek bulutlar', tur: 'anahtar', varsayilan: true, perf: 'orta',
            aciklama: 'Uçakla yükselince içinden geçilen, üstünde uçulan hacimli bulutlar. Yerdeyken hiç çalışmaz.'
          },
          isikHuzmesi: {
            etiket: 'Işık hüzmesi', tur: 'anahtar', varsayilan: true, perf: 'orta',
            aciklama: 'Ağaçların ve binaların arasından süzülen güneş, gece lambaların altındaki ışık havada görünür.'
          },
          hacimliSis: {
            etiket: 'Hacimli sis', tur: 'anahtar', varsayilan: true, perf: 'orta',
            aciklama: 'Sisli, yağmurlu havada ve sabah serininde yerde öbek öbek sürüklenen, güneşi içinden geçiren sis. Açık havada hiç çalışmaz.'
          },
          duzlemselYansima: {
            etiket: 'Su birikintisi yansıması', tur: 'anahtar', varsayilan: true, perf: 'yuksek',
            aciklama: 'Yağmurdan sonra asfaltta ve çamurda kalan su binaları, ağaçları, araçları yansıtır. Yakında su yoksa hiç çalışmaz.'
          },
          sinematikCubuk: {
            etiket: 'Film tanecikleri', tur: 'anahtar', varsayilan: true, perf: 'dusuk',
            aciklama: 'Görüntüye ince bir film taneciği dokusu ekler, dijital görüntüyü yumuşatır.'
          }
        }
      },
      {
        ad: 'Renk',
        ayarlar: {
          parlaklik: {
            etiket: 'Parlaklık', tur: 'kaydirici',
            min: 0.5, max: 1.8, adim: 0.05, varsayilan: 1, birim: 'x', perf: 'dusuk',
            aciklama: 'Genel görüntü parlaklığı. Ekranın karanlık görünüyorsa yükselt.'
          },
          kontrast: {
            etiket: 'Kontrast', tur: 'kaydirici',
            min: 0.6, max: 1.6, adim: 0.05, varsayilan: 1, birim: 'x', perf: 'dusuk',
            aciklama: 'Açık ve koyu alanlar arasındaki fark.'
          }
        }
      }
    ]
  },

  performans: {
    etiket: 'PERFORMANS',
    gruplar: [
      {
        ad: 'Kare yönetimi',
        ayarlar: {
          kareSiniri: {
            etiket: 'Kare sınırı', tur: 'secim',
            secenekler: [[0, 'SINIRSIZ'], [30, '30'], [45, '45'], [60, '60'], [75, '75'], [90, '90'], [120, '120'], [144, '144'], [165, '165'], [240, '240']],
            varsayilan: 60, perf: 'dusuk',
            aciklama: 'Saniyedeki en fazla kare sayısını sınırlar. Ekranının tazeleme hızına eşit bir sınır, dalgalanan kare hızından daha akıcı hissettirir; ısınmayı ve güç tüketimini de azaltır.'
          },
          otomatikKalite: {
            etiket: 'Otomatik performans ayarı', tur: 'anahtar',
            varsayilan: true, perf: 'yuksek',
            aciklama: 'Kare hızı düşerse önce gölge, ışık ve uzak ayrıntıyı, en son da çözünürlüğü kendiliğinden kısar, rahatladığında geri yükseltir. Çözünürlük, netlik korumasının altına inmez.'
          },
          enAzCozunurluk: {
            etiket: 'Netlik koruması', tur: 'kaydirici', min: 0.5, max: 1, adim: 0.05, varsayilan: 0.9, birim: 'x', perf: 'orta',
            aciklama: 'Otomatik ayar sıkışınca çözünürlüğü en çok buraya kadar indirir. Önce gölge, ışık ve uzak ayrıntı kısılır, çözünürlüğe en son dokunulur. 1.0 yaparsan hiç bulanıklaşmaz.'
          },
          otomatikKaliteHedefi: {
            etiket: 'Otomatik ayar hedefi', tur: 'secim',
            secenekler: [[30, '30 FPS'], [45, '45 FPS'], [60, '60 FPS'], [90, '90 FPS']],
            varsayilan: 60, perf: 'dusuk',
            aciklama: 'Otomatik performans ayarının tutturmaya çalışacağı kare hızı. Yüksek hedef daha agresif kalite düşürmesi demektir.'
          },
          arkaPlandaDurdur: {
            etiket: 'Sekme arkadayken duraklat', tur: 'anahtar',
            varsayilan: true, perf: 'dusuk',
            aciklama: 'Başka sekmeye geçtiğinde oyun çizim yapmayı bırakır. İşlemci ve pil tasarrufu sağlar, geri dönünce ilk karede takılma olmaz.'
          }
        }
      },
      {
        ad: 'Göstergeler',
        ayarlar: {
          performansGosterge: {
            etiket: 'Performans göstergesi', tur: 'secim',
            secenekler: [['kapali', 'KAPALI'], ['sade', 'SADECE FPS'], ['orta', 'FPS + KARE SÜRESİ'], ['detay', 'TAM DÖKÜM']],
            varsayilan: 'kapali', perf: 'dusuk',
            aciklama: 'Sol üstte kare hızı ve çizim istatistiklerini gösterir. "TAM DÖKÜM" çizim çağrısı, üçgen sayısı, bellek ve kalite kademesini de listeler.'
          },
          kareGrafigi: {
            etiket: 'Kare süresi grafiği', tur: 'anahtar', varsayilan: false, perf: 'dusuk',
            aciklama: 'Son birkaç saniyenin kare sürelerini küçük bir grafikte çizer. Takılmaların nerede olduğunu görmek için en iyi araç.'
          },
          pingGoster: {
            etiket: 'Gecikme (ping) göstergesi', tur: 'anahtar', varsayilan: false, perf: 'dusuk',
            aciklama: 'Oyun sunucusuna gidiş-dönüş süresini milisaniye olarak gösterir. Çevrimdışı oynanıyorsa "YEREL" yazar.'
          },
          pingAraligi: {
            etiket: 'Ping ölçüm aralığı', tur: 'secim',
            secenekler: [[2, '2 SANİYE'], [5, '5 SANİYE'], [10, '10 SANİYE'], [30, '30 SANİYE']],
            varsayilan: 5, perf: 'dusuk',
            aciklama: 'Gecikmenin kaç saniyede bir yeniden ölçüleceği. Sık ölçüm daha güncel ama biraz daha fazla ağ trafiği demektir.'
          },
          dusukKareUyarisi: {
            etiket: 'Düşük kare hızı uyarısı', tur: 'anahtar', varsayilan: false, perf: 'dusuk',
            aciklama: 'Kare hızı uzun süre düşük kalırsa ekranda kısa bir uyarı çıkar ve hangi ayarı düşürmen gerektiğini söyler.'
          }
        }
      }
    ]
  },

  ses: {
    etiket: 'SES',
    gruplar: [
      {
        ad: 'Ses seviyeleri',
        ayarlar: {
          anaSes: { etiket: 'Ana ses', tur: 'kaydirici', min: 0, max: 1, adim: 0.01, varsayilan: 0.8, birim: '%', yuzde: true, perf: 'dusuk', aciklama: 'Oyunun tüm seslerini birlikte ayarlar.' },
          efektSesi: { etiket: 'Efektler', tur: 'kaydirici', min: 0, max: 1, adim: 0.01, varsayilan: 0.9, birim: '%', yuzde: true, perf: 'dusuk', aciklama: 'Silah, patlama, adım ve çevre sesleri.' },
          muzikSesi: { etiket: 'Müzik', tur: 'kaydirici', min: 0, max: 1, adim: 0.01, varsayilan: 0.45, birim: '%', yuzde: true, perf: 'dusuk', aciklama: 'Menü ve harekât müziği.' },
          arayuzSesi: { etiket: 'Arayüz', tur: 'kaydirici', min: 0, max: 1, adim: 0.01, varsayilan: 0.7, birim: '%', yuzde: true, perf: 'dusuk', aciklama: 'Menü tıklama, geçiş ve bildirim sesleri.' },
          cvOku: { etiket: 'Çevrimiçi: yazıları seslendir', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Telsize yazılanı ve yakınındaki yazışmayı Türkçe ses okur. Yalnız doğal bir Türkçe ses varsa okur (Edge tarayıcısında vardır); yoksa telsiz cızırtısı duyulur, yazı ekranda kalır.' },
          diyalogSesi: { etiket: 'Diyalog', tur: 'kaydirici', min: 0, max: 1, adim: 0.01, varsayilan: 1, birim: '%', yuzde: true, perf: 'dusuk', aciklama: 'General ve telsiz konuşmaları.' }
        }
      },
      {
        ad: 'Müzikler',
        ayarlar: {
          menuMuzigi: { etiket: 'Ana menü müziği', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Başlat menüsünde alttan alttan çalan müzik. Dosyası: mainmüzik.mp3' },
          nukleerMuzigi: { etiket: 'Nükleer müziği', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Nükleer patlamadan sonra radyasyon yayıldığı sürece, nereden geldiği belli olmayan kısık müzik. Dosyası: müziknükleer.mp3' },
          vicdanSesi: { etiket: 'Ölüm ve baygınlık ambiyansı', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Vurulunca ve bayılınca duyulan karanlık uğultu, kalp atışı ve kulak çınlaması. Kapatınca yalnız darbe sesi kalır.' }
        }
      },
      {
        ad: 'Ses teknikleri',
        ayarlar: {
          dinamikAralik: {
            etiket: 'Dinamik aralık', tur: 'secim',
            secenekler: [['gece', 'GECE MODU'], ['tv', 'TELEVİZYON'], ['sinema', 'SİNEMA']],
            varsayilan: 'tv', perf: 'dusuk',
            aciklama: 'Yüksek ve kısık sesler arasındaki farkı belirler. Gece modu patlamaları bastırır, sinema modu en geniş aralığı verir.'
          },
          konumsalSes: {
            etiket: 'Konumsal ses (HRTF)', tur: 'anahtar', varsayilan: true, perf: 'orta',
            aciklama: 'Sesin hangi yönden geldiğini kulaklıkta çok daha net ayırt etmeni sağlar.'
          },
          silahYankisi: {
            etiket: 'Silah yankısı', tur: 'anahtar', varsayilan: true, perf: 'dusuk',
            aciklama: 'Atış sesinin açık arazide uzaktan geri dönen yankısı.'
          }
        }
      }
    ]
  },

  oynanis: {
    etiket: 'OYNANIŞ',
    gruplar: [
      {
        ad: 'Nişan alma',
        ayarlar: {
          fareHassasiyeti: { etiket: 'Fare hassasiyeti', tur: 'kaydirici', min: 0.05, max: 3, adim: 0.01, varsayilan: 1, birim: 'x', perf: 'dusuk', aciklama: 'Fareyi ne kadar hareket ettirdiğinde kameranın ne kadar döneceği.' },
          durbunHassasiyeti: { etiket: 'Dürbün hassasiyeti çarpanı', tur: 'kaydirici', min: 0.1, max: 1.5, adim: 0.05, varsayilan: 0.55, birim: 'x', perf: 'dusuk', aciklama: 'Nişan alırken (sağ tık) hassasiyetin kaçla çarpılacağı. Düşük değer uzak hedeflerde daha kararlı nişan verir.' },
          dikeyTers: { etiket: 'Dikey eksen ters', tur: 'anahtar', varsayilan: false, perf: 'dusuk', aciklama: 'Fareyi yukarı ittiğinde kamera aşağı baksın.' },
          nisanTutma: { etiket: 'Nişan almayı basılı tut', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Açık: sağ tuşu basılı tuttuğun sürece nişan alırsın. Kapalı: bir kez bas, nişanda kalır.' },
          egilmeTutma: { etiket: 'Eğilmeyi basılı tut', tur: 'anahtar', varsayilan: false, perf: 'dusuk', aciklama: 'Açık: Ctrl basılı olduğu sürece eğilirsin. Kapalı: bir kez bas, eğilmiş kalırsın.' },
          kosmaTutma: { etiket: 'Koşmayı basılı tut', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Açık: Shift basılı olduğu sürece koşarsın.' }
        }
      },
      {
        ad: 'Yardımlar',
        ayarlar: {
          otomatikSarjor: { etiket: 'Şarjör bitince otomatik doldur', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Son mermi bittiğinde şarjör kendiliğinden değiştirilir.' },
          isabetGostergesi: { etiket: 'İsabet göstergesi', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Vurduğunda nişangâhın ortasında kısa bir işaret çıkar.' },
          hasarSayilari: { etiket: 'Hasar sayıları', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Vurduğun hasar miktarı hedefin üzerinde yazar.' },
          dusmanCanBari: { etiket: 'Düşman can barı', tur: 'secim', secenekler: [['kapali', 'KAPALI'], ['nisanda', 'NİŞAN ALINCA'], ['hep', 'HER ZAMAN']], varsayilan: 'nisanda', perf: 'dusuk', aciklama: 'Düşmanların kafasının üstündeki can barının ne zaman görüneceği.' },
          dusmanIsareti: { etiket: 'Düşman yön göstergesi', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Hasar aldığında saldırının hangi yönden geldiğini gösterir.' },
          otomatikAtes: { etiket: 'Basılı tutarak ateş', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Otomatik silahlarda sol tuşu basılı tutmak ateşe devam eder.' },
          durbunTekerlek: {
            etiket: 'Dürbünde tekerlekle büyütme', tur: 'anahtar', varsayilan: true, perf: 'dusuk',
            aciklama: 'Nişan alırken fare tekerleği silah değiştirmek yerine dürbün büyütmesini ayarlar. Kapatırsan tekerlek her zaman silah değiştirir.'
          }
        }
      },
      {
        ad: 'Birlik',
        ayarlar: {
          askerIsimleri: {
            etiket: 'Asker isim etiketleri', tur: 'secim',
            secenekler: [['kapali', 'KAPALI'], ['yakin', 'YAKINDAYKEN'], ['hep', 'HER ZAMAN']],
            varsayilan: 'yakin', perf: 'dusuk',
            aciklama: 'Dost askerlerin başının üstünde rütbe ve isim yazısı. Yakındayken: yanına gidip bakınca, dokuz metreden sonra çıkmaz.'
          },
          emirBeklemeSuresi: {
            etiket: 'Emir menüsü bekleme süresi', tur: 'kaydirici',
            min: 0, max: 2, adim: 0.1, varsayilan: 0.35, birim: ' sn', perf: 'dusuk',
            aciklama: 'Bir askerin yanında kaç saniye durduktan sonra F emir menüsünü açsın. Cephane sandığı gibi başka etkileşimlerle karışmasını engeller.'
          },
          sehitSistemi: {
            etiket: 'Kayıp ve tedavi sistemi', tur: 'anahtar', varsayilan: true, perf: 'orta',
            aciklama: 'Dost askerler ağır yaralanabilir; sıhhiyeciler sedyeyle hastaneye taşır ve tedavi eder. Kapatılırsa askerler yaralanmaz.'
          }
        }
      },
      {
        ad: 'Zaman ve can',
        ayarlar: {
          zamanHizi: {
            etiket: 'Zaman akış hızı', tur: 'kaydirici',
            min: 0.25, max: 3, adim: 0.25, varsayilan: 1, birim: '×', perf: 'dusuk',
            aciklama: 'Oyun içi saatin akış hızı. 1× ≈ bir oyun günü 80 dakika.'
          },
          canYenilenme: { etiket: 'Can kendiliğinden dolsun', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Bir süre hasar almazsan canın yavaşça dolar.' },
          dostAtesi: { etiket: 'Dost ateşi', tur: 'anahtar', varsayilan: false, perf: 'dusuk', aciklama: 'Kendi birliğine isabet ettirdiğinde ceza alırsın.' }
        }
      }
    ]
  },

  arayuz: {
    etiket: 'ARAYÜZ',
    gruplar: [
      {
        ad: 'Nişangâh',
        ayarlar: {
          nisangahTuru: {
            etiket: 'Nişangâh türü', tur: 'secim',
            secenekler: [['artı', 'ARTI'], ['nokta', 'NOKTA'], ['daire', 'ÇEMBER'], ['kapali', 'KAPALI']],
            varsayilan: 'artı', perf: 'dusuk',
            aciklama: 'Ekran ortasındaki nişangâhın biçimi.'
          },
          nisangahRengi: {
            etiket: 'Nişangâh rengi', tur: 'secim',
            secenekler: [['#ffffff', 'BEYAZ'], ['#8bff6a', 'YEŞİL'], ['#ff5a3c', 'KIRMIZI'], ['#6ec8ff', 'MAVİ'], ['#e2b857', 'ALTIN']],
            varsayilan: '#ffffff', perf: 'dusuk',
            aciklama: 'Nişangâh rengi. Arazi rengine göre en görünür olanı seç.'
          }
        }
      },
      {
        ad: 'Ekran düzeni',
        ayarlar: {
          hudOlcegi: { etiket: 'Arayüz ölçeği', tur: 'kaydirici', min: 0.7, max: 1.4, adim: 0.05, varsayilan: 1, birim: 'x', perf: 'dusuk', aciklama: 'Tüm oyun içi arayüzün boyutu.' },
          ekranBilgisi: { etiket: 'Ekran bilgisi', tur: 'secim', secenekler: [['sade', 'GEREKİNCE'], ['tam', 'HER ZAMAN']], varsayilan: 'sade', perf: 'dusuk', aciklama: 'Gerekince: can yaralanınca, cephane ateş edince, tuş ipuçları oyuna girince ve Tab basılıyken görünür. Her zaman: hepsi hep durur.' },
          minimapGoster: { etiket: 'Küçük haritayı göster', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Sağ alttaki küçük harita.' },
          minimapDonsun: { etiket: 'Küçük harita seninle dönsün', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Açık: harita bakış yönüne göre döner. Kapalı: kuzey hep yukarıdadır.' },
          killAkisi: { etiket: 'Öldürme akışı', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Sağ üstte etkisiz hâle getirdiklerin ve kazandığın para listelenir.' },
          altyaziGoster: { etiket: 'Altyazılar', tur: 'anahtar', varsayilan: true, perf: 'dusuk', aciklama: 'Birlik telsizi ve asker konuşmalarının ekranda yazı olarak görünmesi.' }
        }
      },
      {
        ad: 'Diyalog',
        ayarlar: {
          diyalogHizi: {
            etiket: 'Diyalog yazma hızı', tur: 'secim',
            secenekler: [[12, 'YAVAŞ'], [24, 'NORMAL'], [45, 'HIZLI'], [90, 'ÇOK HIZLI'], [999, 'ANINDA']],
            varsayilan: 45, perf: 'dusuk',
            aciklama: 'General konuşmalarının harf harf yazılma hızı.'
          },
          brifingAtla: {
            etiket: 'Kısa brifingi otomatik geç', tur: 'anahtar', varsayilan: true, perf: 'dusuk',
            aciklama: 'Harekâta her girişte çıkan kısa general selamlaması kendiliğinden kapanır; tıklaman gerekmez.'
          }
        }
      }
    ]
  },

  kontroller: {
    etiket: 'KONTROLLER',
    gruplar: [
      {
        ad: 'Hareket',
        ayarlar: {
          ileri: { etiket: 'İleri', tur: 'tus', varsayilan: 'KeyW' },
          geri: { etiket: 'Geri', tur: 'tus', varsayilan: 'KeyS' },
          sol: { etiket: 'Sola', tur: 'tus', varsayilan: 'KeyA' },
          sag: { etiket: 'Sağa', tur: 'tus', varsayilan: 'KeyD' },
          zipla: { etiket: 'Zıpla', tur: 'tus', varsayilan: 'Space' },
          kos: { etiket: 'Koş', tur: 'tus', varsayilan: 'ShiftLeft' },
          egil: { etiket: 'Eğil', tur: 'tus', varsayilan: 'ControlLeft' },
          yat: { etiket: 'Yere yat / kalk', tur: 'tus', varsayilan: 'KeyZ' },
          yanSol: { etiket: 'Sola yaslan', tur: 'tus', varsayilan: 'KeyQ' },
          yanSag: { etiket: 'Sağa yaslan', tur: 'tus', varsayilan: 'KeyE' },
          yatBekle: { etiket: 'Nefesini tut', tur: 'tus', varsayilan: 'AltLeft' }
        }
      },
      {
        ad: 'Savaş',
        ayarlar: {
          sarjorDegistir: { etiket: 'Şarjör değiştir', tur: 'tus', varsayilan: 'KeyR' },
          atesModu: { etiket: 'Atış modu değiştir', tur: 'tus', varsayilan: 'KeyB' },
          silahBirak: { etiket: 'Silah atölyesi (parça tak/çıkar)', tur: 'tus', varsayilan: 'KeyY' },
          bicakHizli: { etiket: 'Hızlı bıçak', tur: 'tus', varsayilan: 'KeyV' },
          bombaHizli: { etiket: 'El bombası at (basılı tut, bırak)', tur: 'tus', varsayilan: 'KeyC' },
          bicakCevir: { etiket: 'Bıçağı çevir', tur: 'tus', varsayilan: 'KeyX' }
        }
      },
      {
        ad: 'Arayüz',
        ayarlar: {
          etkilesim: { etiket: 'Etkileşim', tur: 'tus', varsayilan: 'KeyF' },
          harita: { etiket: 'Büyük harita', tur: 'tus', varsayilan: 'KeyH' },
          hareketPaneli: { etiket: 'Hareket paneli (basılı tut)', tur: 'tus', varsayilan: 'AltLeft' },
          gorevListesi: { etiket: 'Yakındakilere bağır (basılı tut)', tur: 'tus', varsayilan: 'Tab' },
          havaDestegi: { etiket: 'Helikopter desteği / hedef işaretle', tur: 'tus', varsayilan: 'KeyG' },
          ucakDestegi: { etiket: 'Taarruz uçağı çağır', tur: 'tus', varsayilan: 'KeyU' },
          sihhiyeCagir: { etiket: 'Sıhhiye çağır', tur: 'tus', varsayilan: 'Semicolon' },
          telsiz: { etiket: 'Ordu telsizi', tur: 'tus', varsayilan: 'Digit6' },
          olcer: { etiket: 'Radyasyon ölçer', tur: 'tus', varsayilan: 'Digit7' },
          elDurbun: { etiket: 'Dürbün', tur: 'tus', varsayilan: 'Digit8' },
          olcerKose: { etiket: 'Ölçeri köşeye sabitle', tur: 'tus', varsayilan: 'KeyN' },
          maske: { etiket: 'Gaz maskesini tak / çıkar', tur: 'tus', varsayilan: 'KeyM' },
          makam: { etiket: 'Genelkurmay masası (mektuplar)', tur: 'tus', varsayilan: 'KeyJ' },
          canta: { etiket: 'Çanta', tur: 'tus', varsayilan: 'Backquote' }
        }
      },
      {
        ad: 'Çevrimiçi',
        ayarlar: {
          cvKonus: { etiket: 'Telsizden konuş (basılı tut)', tur: 'tus', varsayilan: 'KeyV' },
          cvYakin: { etiket: 'Mikrofonu aç / kapa (yakındakiler duyar)', tur: 'tus', varsayilan: 'IntlBackslash' },
          cvYazi: { etiket: 'Yazışma', tur: 'tus', varsayilan: 'KeyT' },
          cvListe: { etiket: 'Oyuncu listesi (basılı tut)', tur: 'tus', varsayilan: 'KeyI' }
        }
      },
      {
        ad: 'Envanter',
        ayarlar: {
          yuva1: { etiket: 'Birinci yuva', tur: 'tus', varsayilan: 'Digit1' },
          yuva2: { etiket: 'Birincil silah', tur: 'tus', varsayilan: 'Digit2' },
          yuva3: { etiket: 'Bıçak', tur: 'tus', varsayilan: 'Digit3' },
          yuva4: { etiket: 'İkincil silah', tur: 'tus', varsayilan: 'Digit4' },
          yuva5: { etiket: 'Sigara', tur: 'tus', varsayilan: 'Digit5' }
        }
      }
    ]
  }
};

/* Hazır kalite ayarları */
export const HAZIR_AYARLAR = {
  mobil: {
    yuzeyAyrintisi: 'sade', golgeKalitesi: 'dusuk', golgeMesafesi: 40, koseGolgesi: false, isikParlamasi: false, dokuKalitesi: 'dusuk', anizotropik: 1,
    kenarYumusatma: 'kapali', gorusMesafesi: 420, bitkiYogunlugu: 0.15, ortamYansimasi: false,
    parcacikYogunlugu: 0.4, isabetIzleri: true,
    izBirakma: true, sinematikCubuk: false, cozunurlukOlcegi: 0.9
  },
  /* Ekran kartı yok sayılır: ışık köşede hesaplanır, dünya yakında biter, görüntü küçük çizilip büyütülür. */
  tost: {
    yuzeyAyrintisi: 'tost', golgeKalitesi: 'kapali', golgeMesafesi: 40, koseGolgesi: false, isikParlamasi: false, dokuKalitesi: 'dusuk', anizotropik: 1,
    kenarYumusatma: 'kapali', gorusMesafesi: 190, bitkiYogunlugu: 0, ortamYansimasi: false,
    parcacikYogunlugu: 0.2, isabetIzleri: false,
    izBirakma: false, sinematikCubuk: false, cozunurlukOlcegi: 0.6
  },
  /* En eski makine: pahalı olan her şey kapanır, çözünürlük tam kalır. */
  patates: {
    yuzeyAyrintisi: 'sade', golgeKalitesi: 'kapali', golgeMesafesi: 40, koseGolgesi: false, isikParlamasi: false, dokuKalitesi: 'dusuk', anizotropik: 1,
    kenarYumusatma: 'fxaa', gorusMesafesi: 300, bitkiYogunlugu: 0.1, ortamYansimasi: false,
    parcacikYogunlugu: 0.3, isabetIzleri: false,
    izBirakma: false, sinematikCubuk: false, cozunurlukOlcegi: 1
  },
  /* 2-4 GB'lık kartlar: görüntünün taşıyıcısı (gölge, parlama, doku)
     durur, piksel başına hesap yarıya iner. */
  akici: {
    yuzeyAyrintisi: 'sade', golgeKalitesi: 'orta', golgeMesafesi: 64, koseGolgesi: true, isikParlamasi: true, dokuKalitesi: 'orta', anizotropik: 2,
    kenarYumusatma: 'fxaa', gorusMesafesi: 480, bitkiYogunlugu: 0.25, ortamYansimasi: true,
    parcacikYogunlugu: 0.6, isabetIzleri: true,
    izBirakma: true, sinematikCubuk: false, cozunurlukOlcegi: 1
  },
  dusuk: {
    yuzeyAyrintisi: 'sade', golgeKalitesi: 'dusuk', golgeMesafesi: 60, koseGolgesi: false, isikParlamasi: false, dokuKalitesi: 'dusuk', anizotropik: 1,
    kenarYumusatma: 'kapali', gorusMesafesi: 350, bitkiYogunlugu: 0.3, ortamYansimasi: false,
    parcacikYogunlugu: 0.4, isabetIzleri: false,
    izBirakma: false, sinematikCubuk: false, cozunurlukOlcegi: 1
  },
  orta: {
    yuzeyAyrintisi: 'tam', golgeKalitesi: 'orta', golgeMesafesi: 90, koseGolgesi: true, isikParlamasi: true, dokuKalitesi: 'yuksek', anizotropik: 4,
    kenarYumusatma: 'fxaa', gorusMesafesi: 520, bitkiYogunlugu: 0.6, ortamYansimasi: true,
    parcacikYogunlugu: 0.8, isabetIzleri: true,
    izBirakma: true, sinematikCubuk: true, cozunurlukOlcegi: 1
  },
  yuksek: {
    yuzeyAyrintisi: 'tam', golgeKalitesi: 'yuksek', golgeMesafesi: 120, koseGolgesi: true, isikParlamasi: true, dokuKalitesi: 'yuksek', anizotropik: 8,
    kenarYumusatma: 'fxaa', gorusMesafesi: 750, bitkiYogunlugu: 0.9, ortamYansimasi: true,
    parcacikYogunlugu: 1, isabetIzleri: true,
    izBirakma: true, sinematikCubuk: true, cozunurlukOlcegi: 1
  },
  ultra: {
    yuzeyAyrintisi: 'tam', golgeKalitesi: 'ultra', golgeMesafesi: 170, koseGolgesi: true, isikParlamasi: true, ortamYansimasi: true, dokuKalitesi: 'yuksek', anizotropik: 16,
    kenarYumusatma: 'msaa4', gorusMesafesi: 1100, bitkiYogunlugu: 1.3,
    parcacikYogunlugu: 1.6, isabetIzleri: true,
    izBirakma: true, sinematikCubuk: true, cozunurlukOlcegi: 1.25
  }
};

/* Tek zorluk vardır, ayarı yoktur: baskının gücünü oyun içindeki ilişki ve ilerleme belirler (modes/Itibar.js, Spawner.js). */
export const ZORLUK = Object.freeze({ dusmanHasar: 1.0, dusmanIsabet: 0.76, dusmanCan: 1.0, spawnCarpan: 1.0, sizmaSiniri: 10, oduCarpan: 1.0, canYenilenmeHiz: 1.0 });

/* Gölge haritası çözünürlükleri */
export const GOLGE_COZUNURLUK = { kapali: 0, dusuk: 1024, orta: 4096, yuksek: 4096, ultra: 4096 };
export const DOKU_COZUNURLUK = { dusuk: 256, orta: 512, yuksek: 1024 };

/* ------------------------------------------------------------ */

export class Ayarlar extends OlayYayici {
  constructor() {
    super();
    this.deger = {};
    this._duzBakis = new Map();   // anahtar -> {bolum, tanim}
    this._semaDuzlestir();
    this.varsayilanlaraDon(false);
    this.yukle();
    this._makineyeUydur();
    /* eski kayıtlarda çözünürlük kısık gelirdi: bir kereliğine tama çekilir */ try { if (!localStorage.getItem('borgenekon.netlik')) { localStorage.setItem('borgenekon.netlik', '1'); if (!MOBIL && this.deger.cozunurlukOlcegi < 1) { this.deger.cozunurlukOlcegi = 1; this.kaydet(); } } } catch { /* depo kapalı */ }
  }

  /** Bu bilgisayarda (ya da telefonda) ilk açılış: ekran kartının
      sınıfına göre başlangıç ayarı. Sonra oyuncunun seçimine karışılmaz. */
  _makineyeUydur() {
    const k = 'borgenekon.makine', im = 'v21|' + SINIF + '|' + KART.slice(0, 60);
    try {
      if (localStorage.getItem(k) === im) return; localStorage.setItem(k, im);
      if (SINIF === 2 || /SwiftShader|llvmpipe/i.test(KART) && !MOBIL) return;
      this.deger.hazirAyar = SINIF_AYARI; Object.assign(this.deger, HAZIR_AYARLAR[SINIF_AYARI]); if (SINIF === 0) this.deger.otomatikKaliteHedefi = 45; if (SINIF <= 1) this.deger.konumsalSes = false; this.kaydet();
    } catch { /* depo kapalı: varsayılan kalır */ }
  }
  /** Sade ışık yolu açık mı? Yalnız açılışta okunur. */
  get sade() { return (this._sade ??= this.deger.yuzeyAyrintisi !== 'tam'); }
  /** Tost makinesi: en sade ışık yolu. Yalnız açılışta okunur. */
  get tost() { return (this._tost ??= this.deger.yuzeyAyrintisi === 'tost'); }

  _semaDuzlestir() {
    for (const [bolumAdi, bolum] of Object.entries(SEMA)) {
      for (const grup of bolum.gruplar) {
        for (const [anahtar, tanim] of Object.entries(grup.ayarlar)) {
          this._duzBakis.set(anahtar, { bolum: bolumAdi, grup: grup.ad, tanim });
        }
      }
    }
  }

  /** Eski kayıttaki değer bugünkü türe uymayabilir (aç/kapa iken
      kaydırıcı olan ayar gibi): uymayan değer çevrilir ya da varsayılana döner. */
  _uydur(k, v) {
    const t = this.tanim(k);
    if (t.tur === 'kaydirici') { const n = v === true || v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? kistir(n, t.min, t.max) : t.varsayilan; }
    if (t.tur === 'anahtar') return typeof v === 'boolean' ? v : t.varsayilan;
    if (t.tur === 'secim') { const s = t.secenekler?.find(([d]) => String(d) === String(v)); return s ? s[0] : t.varsayilan; }
    return v;
  }

  tanim(anahtar) { return this._duzBakis.get(anahtar)?.tanim; }
  bolumu(anahtar) { return this._duzBakis.get(anahtar)?.bolum; }

  al(anahtar) { return this.deger[anahtar]; }

  /** Tek bir ayarı değiştirir ve dinleyicilere bildirir. */
  ayarla(anahtar, deger, sessiz = false) {
    const t = this.tanim(anahtar);
    if (!t) return;
    if (t.tur === 'kaydirici') deger = kistir(Number(deger), t.min, t.max);
    if (t.tur === 'anahtar') deger = !!deger;
    if (this.deger[anahtar] === deger) return;
    this.deger[anahtar] = deger;

    // Hazır ayar uygulanması
    if (anahtar === 'hazirAyar' && deger !== 'ozel' && HAZIR_AYARLAR[deger]) {
      for (const [k, v] of Object.entries(HAZIR_AYARLAR[deger])) {
        this.deger[k] = v;
      }
      if (!sessiz) this.yay('toplu', { anahtar });
    } else if (anahtar !== 'hazirAyar' && this._kaliteAnahtari(anahtar)) {
      // Elle kalite değiştirildi -> özel
      if (this.deger.hazirAyar !== 'ozel') {
        this.deger.hazirAyar = 'ozel';
        if (!sessiz) this.yay('toplu', { anahtar });
      }
    }

    if (!sessiz) this.yay('degisti', { anahtar, deger });
  }

  _kaliteAnahtari(a) {
    return Object.prototype.hasOwnProperty.call(HAZIR_AYARLAR.yuksek, a);
  }

  varsayilanlaraDon(bildir = true, sadeceBolum = null) {
    for (const [anahtar, { bolum, tanim }] of this._duzBakis) {
      if (sadeceBolum && bolum !== sadeceBolum) continue;
      this.deger[anahtar] = tanim.varsayilan;
    }
    if (bildir) { this.yay('toplu', { sifirlandi: sadeceBolum ?? 'hepsi' }); this.kaydet(); }
  }

  kaydet() {
    let tamam = true;
    try {
      localStorage.setItem(KAYIT_ANAHTARI, JSON.stringify(this.deger));
    } catch (e) {
      console.warn('Ayarlar kaydedilemedi:', e);
      tamam = false;
    }
    // giriş yapılmışsa ayarlar da buluta gider
    this._bulut?.kaydetPlanla?.();
    return tamam;
  }

  /** Bulut katmanını bağlar (main.js açılışta çağırır). */
  bulutuBagla(bulut) { this._bulut = bulut; }

  /** Buluta gönderilecek ayar kopyası. */
  kopyasi() { return { ...this.deger }; }

  /**
   * Buluttan gelen ayarları uygular ve yerele yazar.
   * Yalnızca bilinen anahtarlar alınır.
   */
  bulutuUygula(veri) {
    if (!veri || typeof veri !== 'object') return;
    for (const [k, v] of Object.entries(veri)) {
      if (this._duzBakis.has(k)) this.deger[k] = this._uydur(k, v);
    }
    if (HAZIR_AYARLAR[this.deger.hazirAyar]) Object.assign(this.deger, HAZIR_AYARLAR[this.deger.hazirAyar]);   // buluttaki eski içerik yenisini ezmesin
    try { localStorage.setItem(KAYIT_ANAHTARI, JSON.stringify(this.deger)); }
    catch (e) { console.warn('Ayarlar kaydedilemedi:', e); }
    this.yay('toplu', { kaynak: 'bulut' });
  }

  yukle() {
    try {
      const ham = localStorage.getItem(KAYIT_ANAHTARI);
      if (!ham) {
        localStorage.setItem(KARE_SINIRI_GECIS_ANAHTARI, '1');
        return;
      }
      const kayit = JSON.parse(ham);
      // Sadece bilinen anahtarları al (eski sürüm kalıntıları gelmesin)
      for (const [k, v] of Object.entries(kayit)) {
        if (this._duzBakis.has(k)) this.deger[k] = this._uydur(k, v);
      }
      /* 1.4 (s2.4.0): hazır ayarların içeriği değişti; hazır ayar kullanan
         oyuncu yeni içeriğini alır, elle ayarlayana dokunulmaz. */
      if (localStorage.getItem('borgenekon.ayar.surum') !== '14') {
        if (HAZIR_AYARLAR[this.deger.hazirAyar]) Object.assign(this.deger, HAZIR_AYARLAR[this.deger.hazirAyar]);
        localStorage.setItem('borgenekon.ayar.surum', '14');
      }
      /* s3.9.1: çanta " tuşuna geçti, oyuncu listesi I'ya; elle değiştirene dokunulmaz */
      if (localStorage.getItem('borgenekon.ayar.tus') !== '1') { if (this.deger.canta === 'KeyI') this.deger.canta = 'Backquote'; if (this.deger.cvListe === 'Backquote') this.deger.cvListe = 'KeyI'; localStorage.setItem('borgenekon.ayar.tus', '1'); this.kaydet(); }
      /* s3.10: mikrofon < tuşunda */ if (localStorage.getItem('borgenekon.ayar.mik') !== '1') { if (this.deger.cvYakin === 'Slash') this.deger.cvYakin = 'IntlBackslash'; localStorage.setItem('borgenekon.ayar.mik', '1'); this.kaydet(); }
      if (localStorage.getItem(KARE_SINIRI_GECIS_ANAHTARI) !== '1') {
        if (kayit.kareSiniri === 0) {
          this.deger.kareSiniri = 60;
          this.kaydet();
        }
        localStorage.setItem(KARE_SINIRI_GECIS_ANAHTARI, '1');
      }
    } catch (e) {
      console.warn('Ayar kaydı okunamadı:', e);
    }
  }

  /** Hesaplanmış yardımcılar */
  get zorluk() { return ZORLUK; }
  get golgeCozunurluk() { return GOLGE_COZUNURLUK[this.deger.golgeKalitesi] ?? 1024; }
  get dokuCozunurluk() { return DOKU_COZUNURLUK[this.deger.dokuKalitesi] ?? 512; }
  get msaaOrnek() {
    const k = this.deger.kenarYumusatma;
    return k === 'msaa4' ? 4 : (k === 'msaa2' ? 2 : 0);
  }
  sesSeviyesi(kanal) {
    const ana = this.deger.anaSes ?? 1;
    const harita = { efekt: 'efektSesi', muzik: 'muzikSesi', arayuz: 'arayuzSesi', diyalog: 'diyalogSesi' };
    return ana * (this.deger[harita[kanal]] ?? 1);
  }
}

export const ayarlar = new Ayarlar();

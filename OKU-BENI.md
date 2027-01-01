# BORGENEKON — Sınır Harekât Simülasyonu

Tarayıcıda çalışan, tamamen Türkçe, çok dosyalı 3B birinci şahıs nişancı oyunu.
Three.js r180 (MIT) üzerine kurulu; modeller ve dokular oyun çalışırken
prosedürel olarak üretilir, ses efektleri `assets/ses/` içindeki kayıtlardır.

---

## Nasıl başlatılır?

**`BORGENEKON.bat` dosyasına çift tıkla.** Hepsi bu.

Başlatıcı bilgisayarında Python ya da Node.js arar, küçük bir yerel sunucu
açar ve oyunu başlatır. Varsayılan tarayıcın Chrome, Edge ya da Brave ise
oyun sekme yerine **kendi penceresinde** açılır; böylece Ctrl+W, Ctrl+T gibi
tarayıcı kısayolları oyuna karışmaz. Kayıtların aynı yerde durur.

> `index.html` dosyasına doğrudan çift tıklamak **çalışmaz**. Tarayıcılar
> güvenlik gereği `file://` adresinden JavaScript modülü yüklemez. Yerel
> sunucu şart; `.bat` bunu senin için hallediyor.

İkisi de yoksa:
- Python kur → https://www.python.org/downloads (kurulumda **Add to PATH** işaretli olsun)
- veya Node.js kur → https://nodejs.org
- veya VS Code + **Live Server** eklentisiyle `index.html`'i aç

Oyun **internet gerektirmez**; Three.js `vendor/three/` klasöründe
değiştirilmeden, orijinal hâliyle duruyor.

---

## Kontroller

| Tuş | İşlev |
|---|---|
| `W A S D` | Hareket |
| `Shift` | Koş |
| `Ctrl` | Eğil |
| `Boşluk` | Zıpla |
| `Sol tık` | Ateş |
| `Sağ tık` | Nişan al (ADS) |
| `R` | Şarjör değiştir |
| `B` | Atış modu (otomatik / üçlü / tek) |
| `V` | Hızlı bıçak |
| Bıçakta `Sol tık` / `Sağ tık` / `X` | Kesik / ağır saplama / çevir |
| RPG-7, Sapan | `Sağ tık` dürbün, `Sol tık` ateş, `R` doldur. Sapan'da hedefi ortada tut, kutu kırmızı olunca kilitlidir |
| Merdivende | `F` tutun, `W` `S` çık in, `Shift` hızlı, `Sol tık` basılı kayarak in, `Q` `E` uzanıp bak, `F` bırak |
| Kule dürbününde | `Tekerlek` büyüt, `Sol tık` haritaya işaretle, `F` bırak |
| Molotof, dinamit | `Sol tık` basılı: düşeceği yer görünür, bırakınca atılır |
| C4 | `Sol tık` yapıştırır ya da atar, `Sağ tık` hepsini patlatır |
| AKKOR başında | Fareyle nişan, `Sol tık` ateş, `Sağ tık` yakınlaş, `R` yeni tambur, `F` bırak |
| Havan başında | Fareyle yön ve menzil, `Sol tık` at, `Sağ tık` yukarıdan bak, `F` bırak |
| `Y` | Silah masası: şema üstünde parça tak, çıkar, satın al |
| `Alt` | Nefesini tut (nişanda kamera sabitlenir) |
| `1` – `5` | Yuvalar: doluysa içindeki, boşsa çıplak el |
| `Tekerlek` | Silahlar arası geçiş (aynı sırayla) |
| `F` | Kapı aç/kapat, konuş, alışveriş yap, uyu, sandıktan al |
| `E` | Market / etkileşim (silah deposunun yanında) |
| `"` (1'in solundaki tuş) | Çanta: sürükleyip bırakarak ilk beş yuvayla değiştir |
| `H` | Harekât haritası, elindeki tablette |
| `G` | Bas: otomatik hava desteği · Basılı tut: haritada hedefleri işaretle |
| `Ş` | Telsizle sıhhiye çağır: yaralıysan sana, değilsen yaralılara gider |
| `Tab` basılı | Yakındaki askerlere bağır: fareyi emre it, tuşu bırak, yeri haritadan göster. Sol tık baktığın yeri seçer. Tekerlek düzeni, rakamlar mangayı değiştirir, `0` hepsi |
| Askerin yanında `F` | Emir listesi: konumlandır, selam, rütbe ve sicil, araç sür, konuş |
| `6`, sonra `Sol tık` | Ordu telsizi: haritadan bütün birliğe emir. Tablette açılır |
| `J` | Dışarıda tabletten, masa başında ekrandan genelkurmay masası: genel durum, emirler, mektuplar, ülke, füze geliştirme, Tufan |
| `M` | Gaz maskesini tak / çıkar |
| `7`, sonra `N` | Radyasyon ölçeri eline al, ekranın köşesine tuttur |
| Kışla önünde `Sağ tık` / `F` | Askeri doğrudan hatta yolla / nereye gideceğini sor |
| `F` (evde) | Televizyon, lamba, musluk, ocak, dolap, koltuk, yatak ve öbür eşyalar |
| `F` (aracın yanında) | Bin, in; araç devrildiyse sürünerek çık |
| `ESC` | Duraklatma menüsü |
| `F11` | Tam ekran |

Tüm tuşlar **Ayarlar → Kontroller** bölümünden değiştirilebilir.

### Araçta

| Tuş | Kara aracı | Helikopter | F-16 |
|---|---|---|---|
| `W A S D` | Sür | İleri, geri, yana | `W` `S` gaz, `A` `D` tono |
| Fare | Bak, kuleyi çevir | Yön | Yön; sınırsız döner |
| `Boşluk` / `Shift` | Fren / yok | Yüksel / alçal, kon | Fren / art yakıcı |
| `Sol tık` / `Sağ tık` | Tank topu / makineli | Makineli / roket | Top / seçili silah |
| `1`-`5`, tekerlek | yok | yok | Roket, bomba, ağır bomba, güdümlü füze, hava füzesi |
| `B` | Askerleri bindir, indir | Yerdeyken aynı | yok |
| `G` | Direksiyonu askere ver, sonra `H` ile yer göster | yok | Tekerleri aç, kapat |
| `X` / `Z` | yok | yok | Işıldak / takla |
| `L` | yok | yok | Otomatik iniş |
| `R` / `H` | Füze aracında kur, topla / hedef ekranı | yok | yok |
| `C` / `V` / `K` | Kamera / yok / korna | Arkada: `C` dışarıdan bak | Etrafa bak / kamera / yok |
| `F` | İn | Yerde in, havada atla | Yerde in, havada atla |

Düşmanın helikopteri **Kuzgun** ve uçağı **VJ-31 Karga** da aynı tuşlarla uçar. Drenova'daki
piste ya da hangara girip yanlarına git, `F` ile kaçır. Karga'yı bizim havalimanına indirirsen
(`L` kendisi indirir) senin olur; Kuzgun nereye konarsa orada bekler.

F-16'nın tekerleri sen karışmazsan kendiliğinden açılıp kapanır. `G` ile
kapatırsan inmeden önce açman gerekir; açmazsan gövde üstü iner ve hasar alır.
Pistte durunca bütün mühimmat yenilenir. Işıldak uçaksavarı 4,5 saniye şaşırtır.

### Çevrimiçi

Normal oyunun aynısı; farkı karşında gerçek oyuncuların ve ülkelerin arasında tutulan on dört mevkinin olması.
Mevkileri askerler tutar; baskın haber vermeden gelir (yönetim panelinde Savaş sayfasından kapatılır).

| Tuş | İşlev |
|---|---|
| `Tab` ya da `I` basılı | Oyuncu tablosu; bırakınca kapanır, tıklarsan imleç çıkar |
| `G` araçtayken | Direksiyon ile yan koltuk arasında geçiş |
| `6` | Telsiz: frekans, emir, füze / helikopter / uçak desteği |
| `J` | Masa: rütben, kuvvetler, para |
| `V` basılı | Telsizden konuş |
| `<` | Mikrofonu aç / kapat: 72 metreye kadar yakındakiler duyar |
| `-` | Hile paneli: yalnız yönetici izin verdiyse |
| `T` | Yazışma: defter, kanallar, yazı kutusu. `Esc` ya da × kapatır |
| Oyuncuya bakarken `Sağ tık` | Kartı: rütbe çubuğu, terfi, para ver |

Kalan bütün tuşlar normal oyundaki gibidir. Çevrimiçi ve admin paneli için Node kurulu olmalı
(`BORGENEKON.bat` kendisi bulur).

### Telefonda

Aynı adres telefondan açılınca dokunmatik kumanda gelir (`mobil.html`). Ekranın
solu yürüme çubuğu, sağı bakış. Haritada iki parmak yakınlaştırır, basılı tutmak
işaretler. Telefon yan tutulur.

---

## Oyun modları

### Serbest Mod
Hat, kasaba, garnizon, füze üssü, atom merkezi ve karşı ülke tek dünyadadır.
Gün hedefi ve baskın kotası yoktur; ne yapacağına sen karar verirsin. İş
istersen Garnizon Komutanlığı'ndaki harekât subayından görev alırsın.

- Baskınlar 45 saniye ile 8 dakika arasında rastgele gelir, zamanı söylenmez
- Gün gece yarısı döner; istediğin zaman uyuyabilirsin
- Vurulursan sığınakta uyanırsın, dünya olduğu gibi sürer
- Düşman sızınca oyun bitmez, bayrağa yönelir (aşağıda *Bayrak ve işgal*)

Düşman türleri: Sızıcı · Keşif Eri · Ağır Silahçı · Bombacı · Keskin Nişancı ·
Hücre Sorumlusu. Hepsi benzer ama birbirinden ayrışan model, renk, başlık ve
davranışa sahip.

### Hikâye Modu
Şimdilik kapalı: seçilince "Yakında" ekranı gelir.

### Takılmaca
Asker, halk, düşman, para ve görev yoktur. Bütün silahlar, parçalar, araçlar, rampalar, bombalar ve
Tufan açıktır. **J** masasındaki sayfadan ışınlanır, önüne araç getirir, uçağa biner, saati ve havayı
değiştirir, Volkarya'nın hava savunmasını, uçağını, helikopterini ve füzesini yönetirsin. Burada
yaptıkların asıl kayda yazılmaz (`modes/Takilmaca.js`).

## Proje yapısı

```
Borgenekon/
├── index.html              Sayfa iskeleti ve tüm arayüz katmanları
├── BORGENEKON.bat          Windows başlatıcı
├── sunucu.js               Bağımsız yerel sunucu (Node.js)
├── vendor/three/           Three.js r180 (MIT) — değiştirilmemiş
│   └── addons/utils/       BufferGeometryUtils (geometri birleştirme)
├── styles/
│   ├── base.css            Renk sistemi, tipografi, düğmeler, yükleme ekranı
│   ├── menu.css            Ana menü, ayarlar, market, harita, duraklatma
│   ├── hud.css             Oyun içi arayüz
│   └── dialogue.css        Sinematik diyalog ve bölüm kartları
└── src/
    ├── main.js             Giriş noktası, mod yönetimi, ana döngü
    ├── core/
    │   ├── Engine.js       Renderer, kameralar, ışık, son işlem, klavye kilidi
    │   ├── Birlestir.js    Hareketsiz geometrileri birleştirip çizim çağrısını düşürür
    │   ├── Settings.js     Şema tabanlı ayar sistemi + hazır kalite profilleri
    │   ├── Input.js        Klavye/fare, fare kilidi, tuş atama
    │   ├── Donanim.js · Dokunmatik.js   Ekran kartını tanıma; telefon kumandası
    │   ├── Dugum.js        Duran ve uzaktaki nesneleri hesaptan düşürür
    │   ├── Kurucu.js      Tek malzemede toplu model kurucusu (bina, eşya, hava aracı)
    │   ├── Hafif.js       Ucuz ışık hesabı
    │   ├── Isin.js        Mermi ışınları için sınır kutusu ağacı
    │   ├── Yagmur.js       Çatı ve duvar altına girmeyen yağmur, yerde sıçramalar
    │   ├── Audio.js        Ses motoru: kanallar, siren, müzik, yedek sentez sesler
    │   ├── SesBankasi.js   Silah, patlama, motor, adım, kapı kayıtları (assets/ses)
    │   ├── Assets.js       Prosedürel doku ve sprite üretimi
    │   ├── GameState.js    Durum makinesi, asker künyesi, kalıcı ilerleme
    │   └── Utils.js        Gürültü, havuz, olay yayıcı, DOM yardımcıları
    ├── world/
    │   ├── KoyYolu.js · BuyukSiginak.js   Yol ağı; halk ve kışla sığınağı
    │   ├── KomutaCadiri.js                Generalin çadırı
    │   ├── Terrain.js      Yükseklik alanı arazi
    │   ├── Sky.js          Gölgelendirici tabanlı gökyüzü ve güneş
    │   ├── BorderLine.js   Tel örgü, direkler, kuleler, tabelalar, projektörler
    │   ├── Props.js        Kayalar, çalılar, ağaçlar, yıkık yapılar, mevziler
    │   ├── Mimar.js        Duvar, kapı, pencere, merdiven, çatı yapı taşları
    │   ├── Kapilar.js      Çalışan bütün kapılar
    │   ├── YapiMalzeme.js  Yapı dokuları, cam ve tabela atlası
    │   ├── Esya.js · Urunler.js   Mobilya; market ve pazar ürünleri
    │   ├── ZeminDoku.js · Bitki.js   Arazi dokuları; ağaç, çalı
    │   ├── KomutaOdasi.js · KarargahAletleri.js   Masa, televizyon; kameralar, havan, tel engeli
    │   ├── AgirMevziler.js    AKKOR ve havan modelleri, kum torbalı mevziler
    │   ├── Kaporta.js         Kavisli sac: araç gövdesi, cam, far, çamurluk, teker
    │   ├── Evler.js · Dukkanlar.js · Sehir.js   Kasaba
    │   ├── AskeriYapilar.js · Siginak.js   Karargâh, kışla, hastane, sığınaklar
    │   ├── Araclar.js · Cimen.js   Park hâlindeki araçlar, çimen
    │   ├── Sancak.js       Bayrağın çizimi ve kumaşı
    │   ├── Depot.js        Silah deposu ve market noktası
    │   ├── YolAgi.js       Yürüme ızgarası: kapılar, yasak bölgeler, rota
    │   ├── EsyaKaydi.js · EsyaEtki.js   Evlerdeki eşyayı kullanmak
    │   ├── Meydan.js · Havalimani.js   Pist, hangar, kule; kasabanın havalimanı
    │   ├── DusmanUlke.js   Volkarya ve başkenti Drenova
    │   ├── Resmi.js        Garnizon, askerlik şubesi, jandarma, istihbarat
    │   ├── FuzeUssu.js     Bozkır Füze Üssü
    │   ├── Nukleer.js      Atom Araştırma Merkezi ve Drenova Atom Enstitüsü
    │   ├── DusmanCevre.js · DisArazi.js   Karşı ülkenin çevresi; havadan görünen dağlar
    │   ├── AracParki.js    Araç parkı
    │   ├── Cevre.js        Yol, tel örgü, nizamiye, kule, projektör
    │   └── World.js        Birleştirme, çarpışma, koruma bölgesi
    ├── weapons/
    │   ├── WeaponRegistry.js  Tüm denge değerleri, takviyeler, market eşyaları
    │   ├── ViewModel.js       Elle modellenmiş M416, Glock 19, bıçak, eller
    │   ├── TufekUstasi.js     Tüfek ve tabanca modelleri
    │   ├── Bicak.js           Bıçak tutuşu, çevirme, kesme, saplama hareketleri
    │   ├── BicakTurleri.js    On bir bıçak: modeller, fiyatlar, kasa oranları
    │   ├── Serit.js           Makineli tüfeğin yürüyen fişek şeridi
    │   ├── PatlayiciModel.js  Molotof, dinamit, C4
    │   ├── Weapon.js          Ateş, şarjör, nişan, geri tepme, animasyon
    │   ├── Ballistics.js      Işın atışı, mermi izi, isabet, kan, namlu alevi
    │   ├── Casings.js         Fırlayan ve yerde kalan boş kovanlar
    │   ├── Loadout.js         Beş yuva ve sınırsız çanta
    │   ├── CantaEsya.js       Yalnız çantada duran eşya: yelek, atom parçası
    │   └── Icons.js           HUD ve market siluetleri (SVG)
    ├── entities/
    │   ├── Player.js       Hareket, kamera, can/zırh, etkileşim
    │   ├── Beden.js        Karakter gövdeleri (yontulmuş tek ağ, 3 ayrıntı düzeyi)
    │   ├── AskerSilahi.js  Karakterlerin elindeki silahlar
    │   ├── Enemy.js        Model, isabet bölgeleri, can barı, yapay zekâ
    │   ├── Friendly.js     Bizim askerler, sedye ekibi, kadro
    │   ├── Taktik.js       Siper seçimi, hedef seçimi, birliğin ortak aklı
    │   ├── Spawner.js      Dalga planı ve zorluk eğrisi
    │   ├── Yuruyus.js      Yürüyenlerin ortak kuralı, duvar ve sığınak denetimi
    │   ├── Ordu.js         Mangalar, düzenler, toplu harekât
    │   ├── Ucus.js · SivilHava.js   Uçakların yolculuğu; yolcu seferleri
    │   ├── FuzeModel.js · Fuzeler.js   Yedi füze ve rampaları; atış, uçuş, uzmanlar
    │   ├── DusmanHava.js   Kuzgun helikopteri, roketler, uçaksavar
    │   ├── HavaKalkani.js  Volkarya hava savunması, on altı hâl
    │   ├── HavaAvi.js      Uçarken peşine takılan düşman
    │   ├── Arac.js · AracModel.js · AracYolu.js · AracFilosu.js   Kara araçları
    │   ├── IsinIzi.js         AKKOR mermilerinin ışın izi
    │   ├── Kapilar.js         Araca kapısından binme ve inme
    │   ├── Yuz.js             İnsan yüzü: yontu, göz, kapak, dudak, kulak
    │   ├── AgirSilah.js       AKKOR'un ve havanın başına geçme, ortak patlama
    │   ├── Patlayici.js       Molotof, dinamit, C4: atış, sekme, yangın, kumanda
    │   ├── Kokpit.js       Araçların içi: ön panel, göstergeler, direksiyon, eller
    │   ├── FuzeAraci.js · DusmanFuze.js   Gökperde, Yıldıran, Sağanak; düşman füzeleri
    │   ├── Garaj.js        Araç deposu: yeni aracı çıkarıp yerine park eder
    │   ├── Pilot.js        Helikopter ve uçak kullanmak
    │   ├── FuzeArge.js · MantarBulut.js   Füze geliştirme; Tufan'ın bulutu
    │   ├── Tahliye.js      Telsizle çağrılan helikopter: gelir, alır, götürür
    │   ├── ElBombasi.js    Askerlerimizin el bombası
    │   ├── JetUcus.js      F-16: uçuş, teker, silahlar, kamera
    │   ├── Yikim.js · Patlama.js   Yıkılan binalar; patlama
    │   └── AirSupport.js   Helikopter ve topçu desteği
    ├── diyalog/
    │   ├── Sohbet.js       Konuşma motoru: konular, seçenekler, hafıza
    │   ├── Kasabali.js     On dört kasabalı
    │   ├── Esnaf.js        Dükkân sahipleri, pazarcılar, ürün ve fiyatlar
    │   ├── Asker.js        Asker hayatları, hastane ve aday görüşmeleri
    │   ├── Yetkili.js      Resmî binalardaki görevliler ve yaptıkları işler
    │   ├── Mektuplar.js · Volkarya.js · Siginak.js · Gundem.js   Diplomasi; Drenova; sığınak; sokağın dili
    │   ├── General.js · Kidemli.js   Brifing, rapor, kıdemli uyarıları
    │   └── Avatar.js       Konuşan kişinin yüz çizimi
    ├── ui/
    │   ├── HUD.js          Can, silah kutusu, envanter, bildirim, hasar sayıları
    │   ├── Minimap.js      Küçük harita, harekât haritası, ortak harita çizimi
    │   ├── BagirCarki.js · Radio.js   Tab emir halkası; ordu telsizi
    │   ├── Makam.js · HizliSecim.js · SiginakOyunu.js   Genelkurmay masası; kısa seçim; satranç, dart
    │   ├── Canta.js        Çanta ekranı
    │   ├── FuzeMasasi.js   Atış masası: harita, koordinat, rampa, ekip
    │   ├── AracAtis.js     Füze aracının hedef ekranı
    │   ├── KomutaMasasi.js Komuta sığınağının altı ekranı
    │   ├── Vitrin.js · SilahOlcut.js   3B silah stüdyosu; silah ölçüleri
    │   ├── MenuSahnesi.js  Ana menünün canlı arka planı
    │   ├── Market.js       Cephane, silah, takviye, teçhizat sekmeleri
    │   ├── Dialogue.js     Komutan portresi, konuşma balonu, cevap seçenekleri
    │   ├── SettingsMenu.js Şemadan üretilen ayar arayüzü
    │   └── Menus.js        Yükleme, ana menü, duraklatma, görev sonu
    └── modes/
        ├── Frontline.js    Serbest mod oynanış döngüsü
        ├── Isgal.js        Bayrağın düşmesi, kasabanın işgali, esirler, geri alma
        ├── AtomGorevi.js   Tufan: dört parça, rampa, generalin ikazı
        ├── Gorevler.js     Harekât subayının verdiği isteğe bağlı görevler
        ├── Maresal.js      Volkarya ordusunu yöneten komutan
        ├── ZirhliOrdu.js   Düşman zırhlı kolları ve kasaba hücumu
        ├── Karargah.js     Enerji, havan, telsiz dinleme, tel engeli, kadro
        ├── UzakSavunma.js  Sen yokken hattın durumu ve telsiz raporları
        ├── Story.js        Hikâye bölümleri (şimdilik kapalı)
        └── Senaryo.js      Bölüm adımlarını yürüten akış motoru
```

---

## Ordu yönetimi

Birlik dört mangadır: 1., 2., 3. Manga ve Ağır Silah. Yeni gelen asker en küçük
mangaya yazılır, telsizden başka mangaya geçirilebilir.

- **Bağırarak (`Tab`)**: 160 metre içindekiler duyar. Emrin yeri haritadan gösterilir; sol tık baktığın yeri seçer.
- **Telsizle (`6`, sol tık)**: mesafe sınırı yok. Üç adım: kim, ne yapsın, nereye.
  - **Kim**: haritada askere bas ya da çevresine kutu çiz; listeden tek tek, manga
    manga (`1`-`4`, hepsi `5`, hiçbiri `0`) da seçilir. Seçimi "Takım yap" ile
    adlandırıp sakla, sonra tek dokunuşla çağır.
  - **Ne yapsın**: yanıma çağır, takip et, şuraya yerleştir, tek tek yerleştir,
    savun, taarruz, ateş aç, çekil. Askeri tutup sürüklemek onu oraya yollar;
    sağ tık seçilenleri gösterilen yere gönderir.
  - **Nereye**: haritaya bas, yön için sürükle. "Durak ekle" sıralı yol verir.
  - Füze, helikopter ve F-16 desteği de buradan, haritada nokta göstererek istenir.
  - **Gel bizi al:** helikopter yanındaki ilk düzlüğe iner. Bin (`F`), `1`-`4` ile durak seç ya da
    `H` ile haritadan göster. `G` kumandayı sana verir. Seni takip eden askerler de biner.
  - `Tab` halkasında `9`, emri yalnız telsizde seçtiklerine duyurur.
- **Emirler**: git, taarruz, ateş aç, mevzilen, takip et, çekil, ateş kes, ateş
  serbest, sığınağa gir, serbest bırak.
- **Düzenler**: avcı hattı, kama, kol, çift kol, yay, çember, dağınık.
- Volkarya'daki cephanelik, akaryakıt deposu, radar ya da telsiz direğine taarruz
  emri verirsen birlik oraya patlayıcı kurar.

## Volkarya

Sınırın kuzeyindeki geçitten sonra başlar; başkenti Drenova'dır. Ordusunu bir
mareşal yönetir: er, mühimmat, yakıt ve moral hesabı tutar, zayıf kesimi arar,
üç generalinden birini seçer, ihtiyatını baskın sürerken kaydırır, topçu, uçak ve
Kuzgun helikopteri kullanır, kamyonla asker yollar. Tesislerini vurmak elini
zayıflatır. Mareşali vurursan ordusu üç gün başsız kalır. Saray önündeki bayrağı
indirip kendi bayrağını çekersen üç gün ateşkes olur.

## Araçlar ve zırhlı savaş

Garnizonun önündeki parkta iki tank, tır, iki kamyon, iki cip, bir araba ve üç
füze aracı durur. Yol kenarındaki ve evlerin önündeki araba, minibüs, kamyonet ve
traktörlere de binilir. Vurulan aracın yenisi parkın yanındaki **araç deposundan**
çıkar: kapı açılır, araç kendi yerine kadar gidip park eder. Parka çekilen araç
onarılır, mermisi dolar. Pistteki helikopter ve havalimanındaki uçak da öyle.

### Füze araçları

| Araç | İş | Menzil |
|---|---|---|
| Gökperde | Hava savunma, dört füze. Kurulunca gelen füze, uçak ve helikopteri kendisi vurur | 460 m |
| Yıldıran | Tek ağır balistik füze | Bütün harita |
| Sağanak | On iki roketlik salvo | 430 m |

Aracı istediğin yere sür, dur, `R` ile kur, `H` ile hedefi haritada göster. Tekrar
`R` toplar; kuruluyken yürümez. Kurulu araca telsizden (`6`) de atış istenir.

Düşman da füze atar. Siren çalar, düşeceği yer haritada işaretlenir. Gökperde ya da
rampadaki Gökbörü havada vurabilir. Drenova'daki cephaneliği yıkarsan atamaz.
Karşı tarafın yapıları, mareşallik dahil, bomba ve füzeyle yıkılır.

Top, roket, bomba ve füze binaları yıkar; yıkılanlar ertesi gün onarılır.
İkinci baskından sonra düşman tank, cip ve kamyon dolusu askerle de gelir. Bazen
hattı yarıp doğruca kasabaya iner ve halkı esir alır; tankları durdurmak ya da
kamyonları yolda vurmak bunu önler.

## Bayrak ve işgal

Hattı geçen düşman göndere gider. Hatta yeterince askerin varken bayrağa
dokunamaz; savunma iyice zayıflarsa bayrağımızı indirip kendininkini çeker.
Ardından bir kol yavaş yavaş Közlüpınar'a iner, halkı meydanda esir tutar.
Beklersen kayıp olur. Esirin yanına gidip `F` ile bağını tek tek çözebilir ya da
kasabayı temizleyip meydanda hepsini birden çözebilirsin.
Müdahale etmezsen talan edip giderler. Göndere gidip `F` ile onların bayrağını
indir, bizimkini çek. Jandarma komutanından tahliye planı alırsan halkın çoğu
bodruma iner ve kayıp olmaz.

## Füze üssü

Kasabanın kuzeydoğusunda, yedi rampa: Dolu, Şahbaz, Kesişleme, Alaz, Zelzele,
Tulpar ve uçaklara karşı Gökbörü. Atış salonundaki masadan ya da rampanın
panosundan hedefi haritada işaretle veya koordinatını yaz.

- Kışlanın önündeki eğitim subayı **teknisyen** ve **koordinatör** yetiştirir.
  Teknisyen rampada durur, telsizden (`6`) istenen atışı yapar; koordinatör
  salonda oturur, baskında hedefi kendisi seçer.
- Kendi sahamıza da atılır: düşman hattı geçtiyse masadaki **En yakın düşman**
  düğmesi yerini bulup işaretler. Dost ya da sivil yakındaysa masa uyarır;
  telsizden istenen atış onların üstüne açılmaz.

## Atom merkezi

Kasabanın kuzeybatısında. Dört parça Drenova Atom Enstitüsü'ndedir; al, montaj
salonundaki yuvalarına tak. Başlık rampaya yerleşir ve orada kalır: general
atışa izin vermez. Karşı taraf bir süre baskın yapmaz.

## Garnizon caddesi

| Kim | Ne işe yarar |
|---|---|
| Harekât subayı | Görev verir |
| İkmal başçavuşu | Günde bir kez mermi, sargı, yelek; füze satar |
| Garnizon komutanı | Günde bir kez kışladan hatta takviye yollar |
| Askerlik şubesi | Kışlaya yeni aday çağırır |
| Jandarma komutanı | Üç günlük tahliye planı |
| İstihbarat | Sıradaki baskının yönü ve gücü, mareşalin yeri |

## Havalimanı

Kasabanın güneyindedir, doğu sokağından gidilir. Taarruz uçağı (`U`) hangardan
çıkar, taksi yapar, kalkar, görevden dönüp iner. Yolcu uçağı da aynı pisti
kullanır; pist doluysa öbürü bekler.

---

## Komuta sığınağı

1 numaralı sığınaktaki harita masasında, telsizde ya da televizyonda `F`.
Masadayken oyun sürer. `Q` / `E` ekranlar arasında geçer.

| Ekran | Kolay | Zor |
|---|---|---|
| Harekât | Telsizden toplu emir, eşit dağıtım | Askeri tek tek seçip tutacağı yeri göstermek |
| Kameralar | Sekiz canlı kanal arasında geçmek | Çevirip yakınlaştırarak havana hedef bulmak |
| Kadro | En yorgun ikisini dinlendirmek | Kesim, istirahat ve eğitimi elle yönetmek |
| Havan | Hazır plan | İstikamet, barut hakkı ve yükselişi cetvelden bulup rüzgârı düşmek |
| Dinleme | Bandı taramak | Yayının şifresini çözüp baskının asıl yönünü öğrenmek |
| Tesis | Yakıt ve ikmal | Yetmeyen gücü paylaştırmak, gediklere tel çekmek |

---

## Ayarlar

Dört bölüm, 50'den fazla ayar; hepsi kaydedilir.

- **Grafik** — çözünürlük ölçeği, kare sınırı, FOV, gölge kalitesi/mesafesi,
  doku kalitesi, anizotropik filtreleme, kenar yumuşatma (FXAA/MSAA),
  görüş mesafesi, bitki ve parçacık yoğunluğu, film taneciği, ekran sarsıntısı,
  kan efektleri, yerde kalan kovan sayısı, mermi izi, isabet izleri, sis,
  parlaklık, kontrast, hazır kalite profilleri (Düşük/Orta/Yüksek/Ultra/Özel)
- **Ses** — ana/efekt/müzik/arayüz/diyalog seviyeleri, dinamik aralık,
  konumsal ses (HRTF), silah yankısı
- **Oynanış** — fare hassasiyeti, dürbün çarpanı, dikey ters, basılı tut
  tercihleri, otomatik şarjör, isabet göstergesi, hasar sayıları, düşman can
  barı, yön göstergesi, zorluk (Er/Onbaşı/Uzman Çavuş/Komando), can yenilenmesi,
  nişangâh türü ve rengi, arayüz ölçeği, küçük harita, FPS göstergesi,
  diyalog hızı
- **Kontroller** — tüm tuşlar yeniden atanabilir, çakışma otomatik çözülür

Her ayarın yanında ne işe yaradığını ve performans maliyetini anlatan bir
açıklama paneli var.

---

## Sonraki adımlar için hazır altyapı

- `modes/Story.js` içindeki `BOLUMLER` dizisine yeni bölüm eklemek yeterli;
  adım türleri `modes/Senaryo.js` başında anlatılır
- `weapons/WeaponRegistry.js`'e yeni silah/takviye eklenince market ve
  envanter kendiliğinden güncellenir
- `entities/Enemy.js` içindeki `DUSMAN_TURLERI`'ne yeni tür eklemek yeterli
- Oyuncu durumu `core/GameState.js`'te tek yerde toplandığı için çok oyunculu
  katman buraya bağlanacak biçimde ayrılmış durumda
- Ana menüdeki **ÇOK OYUNCULU** girişi yer tutucu olarak duruyor

---

## Notlar

- **ESC ve tam ekran:** Tarayıcılar tam ekranda ESC'ye basıldığında tam ekranı
  kendiliğinden kapatır. Oyun, Keyboard Lock API ile ESC'yi kendi üzerine alır;
  böylece ESC duraklatma menüsünü açar, tam ekran bozulmaz. Desteklemeyen
  tarayıcılarda oyuna dönerken tam ekran otomatik geri alınır.
- **Bayrak:** Oyundaki bayrak gerçek bir devletin bayrağı değildir, Borgenekon
  için tasarlandı: al zemin, gönder yanında kilim bordürü, ortada sekiz köşeli
  yıldız içinde doğan güneş ve çift doruk. Tek yerden çizilir: `world/Sancak.js`.
- **Baskınların zamanı:** Bir baskın bitince yenisi rastgele bir süre sonra gelir
  (45 saniye ile 8 dakika arası). Süre hiçbir ekranda yazmaz.
- **Tarayıcı kısayolları:** Oyun içindeyken Ctrl ve Alt birleşimleri, F tuşları
  ve farenin yan tuşları tarayıcıya geçmez. Normal sekmede Chrome Ctrl+W, Ctrl+T
  ve Ctrl+N'yi kendine ayırır; orada sekme kapanmadan önce onay sorulur.
- **Performans:** Yapılar, ağaçlar, tel örgü ve depo gibi hareketsiz nesneler
  tek ağda birleştirilir; aktif ışıklar kullanılmadıklarında sahneden düşer.
  Takılma yaşarsan sırasıyla *Gölge kalitesi*, *Çözünürlük ölçeği* ve
  *Bitki yoğunluğu* ayarlarını düşür.

## Sürüm

**s3.10.0** — Çevrimiçinde savaş, ağırlığı olan hareket.
- **Askerler** (`server/cevrimici/npc.js`, `cevrimici/Npcler.js`): on dört mevki, onları tutan mangalar, nöbetçiler ve haber vermeden çıkan baskınlar. Karar sunucudadır; siper alır, yandan dolanır, el bombası ve roket atar, duvarın arkasını göremez.
- **Harita kaydı** (`server/cevrimici/harita.bin`, `arazi.js`): sunucunun bildiği yükseklik ve engeller. Dünyanın yapıları değişirse yeniden çıkarılmalıdır.
- **Mevkiler** (`cevrimici/Bolgeler.mjs`, `world/BolgeYapi.js`): köy, ocak, petrol sahası, radar, vaha... aralarında toprak yollar. Alınan yerde doğulur, on dakikada bir pay yatar.
- **Rütbe**: araçta ve uçakta sınır yok; yalnız Zelzele, Tulpar, Poyraz, Tufan ve tesisin uzaktan ateşi rütbe ister (`Veri.mjs`, YETKI).
- **Hile paneli**: `-` tuşu yalnız yönetim panelinde "Hile izni" verilen kişide açılır. Sunucu izni kendisi denetler.
- **Ses** (`cevrimici/SesHatti.js`): `<` mikrofonu açıp kapatır; yakın ses 72 metreye kadar uzaklığa, yöne ve duvara göre kısılır.
- **Arayüz**: Tab basılı tutunca oyuncu tablosu, mevki çubuğu, haritadan doğuş yeri seçme, haritada mevkiler ve kendi tarafın.
- **His** (`entities/GovdeHissi.js`, `weapons/SilahHissi.js`): tek adım sayacı kamerayı, silahı ve ayak sesini birleştirir; koşu adım adım açılır, silah yayla taşınır, geri tepme bir parça yukarıda kalır, yorulunca namlu gezinir.
- **Ekran bilgisi** (`ui/SakinHud.js`): can, cephane, tuş ipuçları gerekince görünür. Ayarlar'dan eski hâline döner.

**s3.9.2** — Araçların içi, emirler, uçuş alanı.
- **Tab emirleri:** hazır ol, rahat, şınav (sayısını sen seçersin). Ses 160 metreye ulaşır. Askerler verilen duruşu sonraki emre kadar bozmaz, çatışma çıkarsa bırakır.
- **İçtima:** basınca çıkan hata giderildi; içtimada, cezada ve emir altında kimse sigara içmez.
- **Araç içleri** baştan yapıldı (`entities/AracIci.js`): tek parça ön panel, çalışan göstergeler, direksiyon, koltuklar, kapılar, aynalar. Askerler koltuğa tam oturur, şoför simidi tutar. Çamurluk ve aynalar yenilendi.
- **Uçaklar:** F-16 ve Volkarya jetinin kabini (`entities/JetKabin.js`), hava alığı, füzeleri, askıları ve iniş takımı yenilendi; KUZGUN'un ön kabini de.
- **Uçuş alanı** haritanın yeni bölgelerini de kapsar; uçak ve SİHA oralarda geri döndürülmez.
- SİHA mühimmatı kanada kendi askısıyla bağlanır. Yeşil asker işaretleri duvar arkasından görünmez.
- **Tuşlu telefon** yüzden daha uzakta durur; tuşlarına ve ekranına imleçle basılır.

**s3.9.1** — Uçakta film gibi gökyüzü.
- **Bulut denizi** (`world/BulutDenizi.js`): uçakla yükselince içinden geçilen, üstünde uçulan hacimli bulutlar. Günbatımında gül rengi, öğlen beyaz, gece ay ışığında. Katman 430-760 metre arasında, F-16'nın tavanı 1500 metre oldu. Yalnız uçarken çalışır; Ayarlar, Görüntü, "Uçuşta gerçek bulutlar" ile kapanır.
- **Art yakıcı:** uzun, boncuk boncuk parlayan alev. `V` ile gelen son kamera **film kamerası**: uçağın çevresinde süzülür.
- **Güneş** artık göğün kızardığı saatte batar (19.05); eskiden bir saat önce kayboluyordu.
- **K yalnız araç kornası.** Dışarıdan bakış kamerası kalktı. Çanta `"` tuşunda, çevrimiçi oyuncu listesi `I` ve `Tab`.
- Selam dururken silah ve öbür el görünmez. Yerinden ayrılan araçların tekeri kaybolmaz. Sigaranın turuncu ışığı kısıldı.

**s3.9.0** — Ajanlar, esirlik, yönetim.
- **Siper ve mermi:** İçinden geçilen duvar, kaya, sandık, enkaz kalmasın diye haritanın tamamı tarandı, yaklaşık 4.500 engel eklendi. Mermi türüne göre deler: ince tahta ve sac geçer, tuğla tüfeği durdurur. Roket ve bomba siperi türüne göre parçalar. Kerpiç evler de yıkılır. Bozuk yollar ve eğimler düzeltildi.
- **Asker işleri:** Üç içtima alanı (telsiz, İçtima). Her gün üç terfi zorunlu. Askere sağ tık: şınav, tek ayak, ağaca selam (sayısını sen belirlersin), astır, kurşuna dizdir. Alana gidince `F` uygula, `C` vazgeç. İnfaz anı gösterilmez, ekran kararır. Suçsuzu öldürtürsen itibar düşer. General telsizden çağrılır: yakınsa yürür, uzaksa helikopter bırakır, sen uzaklaşınca döner.
- **Ajanlar:** Kasraq ve Volkarya orduya adam sızdırır; küçük açıklarından anlaşılır, istihbarat servisi izleri birleştirir. Çoğalırlarsa yönetimi ele geçirebilirler.
- **Esirlik ve sürgün:** Düşman topraklarında, yanında asker yokken düşersen esir olursun: hücre, generalle uzun konuşma, birkaç gece, sonra Kasraq'taki kulübe. Eşyaların sandıkta. Elinde tuşlu telefon (kendi ekranından kullanılır) ve kâğıt harita (`H`). Kalan vatansever askerlerle buluş, karargâhı temizle, masadan telsizi ve tableti al: yönetim yeniden sende.
- **Mektup ve olaylar:** 67 yeni mektup (14 dallanan hikâye) ve 15 yeni olay. Verdiğin cevap sonrasını değiştirir.
- **Alınan ülkeyi yönetmek:** Tablette Drenova ve Rimal sayfaları. 14 yapı (beşi fabrika) iskelesiyle gerçekten dikilir; beş alanda yatırım, yedi yasa, göç politikası, eski mahalleyi yıkıp yeniden kurma.
- **Yabancı çarşılar:** Drenova'da market ve halk sığınağı kantini (borş, votka, kvas), Rimal'de bakkal ve çarşı tezgâhları (hurma, pide, naneli çay). Silah, mermi ve sigara da satarlar.
- **Düşman:** Daha uzaktan görür ve vurur, ince siperin arkasına da sıkar. Baskınlar dördüncü beşinci dalgadan sonra yardımsız tutulamaz.

**s3.8.0** — Araçlar. Her ülkenin kendi araçları: Korhartu'da DİKEN 4x4, BOZOK paletli, BALYOZ obüs; Volkarya'da RYS, BİZON 8x8, MEDVED, MOLOT obüs, LOS kamyon (üstleri Kiril); Kasraq'ta SAMUM, AKREP 6x6, YAĞMUR roketli kamyonet, DEVE kamyon (kendi yazısıyla). Komşuların füzeleri de kendi biçiminde ve kendi harfinde. Kızılova Araç Tesisi (kasabanın batısı, maden yolu): garajda yer boşalınca kendiliğinden araç yapar; garajdaki masadan F ile sipariş verilir, araç tesisten kendi gelir. Şoförü olan araçlar telsizden yönetilir: yanıma gel, takip et, şuraya git, dur; birden çoğu konvoy, yan yana ya da kama gider. Şoförün başında F: asker bindir, haritadan yer göster, takip et. Araçta K korna: öndeki askerler kenara çekilip selam durur, sonra yerine döner. Yürüyen askerler dizilişini bozmaz.

**s3.7.0** — Uçaklar ve AZİZ. F-16 baştan yapıldı: gerçek kokpit, çalışan ekranlar, ağırlığı olan uçuş (art yakıcı, G, tutunma kaybı). Volkarya'nın kendi uçağı, helikopteri ve İHA'ları var; üstleri Kiril yazılı. AZİZ: atom tesisinde yapılır (parçalar Kasraq'tan, ilişkiye göre bedava ya da paralı), F-16'ya yüklenir, bırakınca paraşütle iner, 60 saniye sonra patlar. T ile koruma uçağı alınır. İlişkiler çok bozulursa Volkarya da nükleer atar: 4 dakika sayım, 5 saniye kala patlar, füze yolda düşürülebilir. SİHA'da V ile dış bakışa geçince uçağı kendin sürersin, bombalar arttı. Telsizde helikoptere "beni takip et", "şuraya in", "üsse dön".

**s3.6.0** — Büyük liste, birinci bölüm.
- **El bombası** (`weapons/ElBombaModel.js`): dilimli dökme demir gövde, aşınmış sarı kuşak, kırmızı conta, uzun mandal, büyük halka.
- **Eller** (`entities/ElBicim.js`, `Beden.elGeometrisi`): dışarıdan görünen bedenlerde el biçimi işe göre değişir (düz selam eli, sigara, yumruk, bardak). Genelkurmay Başkanı eldivenli.
- **Selam** (`modes/Selamlik.js`): asker yanından geçerken selam durur; selam emri itibara bakmaz. Hitap "paşam".
- **Askerin sigarası** (`entities/SigaraMolasi.js`): anahtar duruşlarla yeniden yazıldı; baş artık eğilip kalmaz.
- **Sigara** (`weapons/ElEsyalari.js`): taneli köz, kavruk kâğıt halkası, katmanlı kül, çekince parlayan ışıma, tül gibi duman.
- **KARAKUŞ** (`entities/HeliKabin.js`, `HeliMurettebat.js`): kabin ve kokpit baştan; karşılıklı koltuklar, içeride oturulur; altı namlulu kapı makinelisi; gerçek beden pilotlar; dönüşe göre iz bırakan pervane (`HavaAraclari.rotorDisk`). Göreve giderken ve dönerken hızı yola göre, ağır.
- **Müzik** (`server/cevrimici/muzik.js`, panelde Müzik sayfası): altı yer için dosya yükleme, bağlantıdan alma, ses düzeyi (0-300), aç/kapa. Nükleer müziği yükseltildi.

**s3.5.1** — İsimler, isabet, derin nefes.
- **İsabet** (`entities/Isabet.js`): mermi artık gövdenin görünen üçgenlerine bakar; yanından, omuz üstünden, bacak arasından geçen mermi saymaz. Eski kutu ve silindirler kaldırıldı. Düşman, dost ve çevrimiçi oyuncu aynı hesabı kullanır.
- **İsimler** (`entities/Friendly.js` `_etiketGorunurluk`): ayaktaki askerin adı 9 metreden yakında ve ona bakınca, yaralı, sedyedeki ve şehidinki 13 metreden yakında ve ona bakınca okunur. Dürbün mesafeyi uzatmaz, duvar arkasından görünmez. Ayarlar'daki "Hep" seçeneği en çok 30 metre.
- **Sigara** (`weapons/Weapon.js`, `Frontline._sigaraEtki`): nefes barı kalktı. Uzun çekince göz kararır, karakter öksürür, sigarayı fırlatır; görüş birkaç saniyede açılır.

**s3.5.0** — Gözlük, saat, dürbün, füze kilidi.
- **Güneş gözlüğü** (`weapons/Gozluk.js`): Alt çarkında "Gözlüğü çıkar / tak". Yüze tam oturan yeni model; takınca dünya camın bal rengine boyanır, göz alıştıkça (yaklaşık yedi saniye) normale döner; çıkarınca ışık kısa bir an kamaştırır. Seçim kayıtta durur. Yalnız tek kişilik modlarda.
- **Füze kilidi** (`entities/HedefKilidi.js`): füze araçlarının ekranında ve füze üssünün atış masasında iki kip: *Hedefe kilitlen* (araç, manga, pistteki uçak; hedef yürürse füze peşinden döner, güdümsüz DOLU ve SAĞANAK gideceği yere çıkar) ve *Konuma at* (harita, koordinat, bilinen yerler). Gökperde'nin de ekranı var: havadaki uçağı, füzeyi seçip kendin atarsın.
- Kol saatinde on iki rakam ve içte 24 saat halkası (`weapons/El.js` kadranDokusu). Saate bakarken Alt çarkı açılır.
- Dürbün iki elle, avuç borunun üstünde kavranır. Genelkurmay Başkanı'nın ense tıraşı düzgün iner, saç kasketten taşmaz (`core/YuzGlsl.js`). Araç parkındaki yakıt tankı toprak yolun girişinden kenara alındı.

**s3.4.5** — Araçta kendi karakterin araçla aynı karede yerleşir; hızlanınca kabinin arkasından kasaya taşmaz (`Frontline.guncelle`: `benlik`, `filo`dan sonra). Duraklatma menüsünden "Harekâtı yeniden başlat" kaldırıldı.

**s3.4.4** — Araçta füze atıp izledikten sonra eller ve silah ekrana gelmez (`Frontline.silahGizliMi`). Saate bakış: sağ el yok, cama dokunulmaz; kol sen indirene kadar durur (sol tık, tekerlek, silah tuşu ya da Alt). Drenova'nın içinde havada asılı duran göl harita dışına taşındı (`world/DisArazi.js` OVA). Düşük grafik ayarında gece el, silah ve araçlar simsiyah kalmaz.

**s3.4.3** — Baskın takılmaları (`entities/MangaAkli.js`): çekilen askerler hattın kuzeyinde bir noktada dönüp durmaz, geçidi yürüyüp gider ve gözden uzakta sahneden kalkar (`_gidenler`); hiç çatışmamış manga geri dönmez; duvarın önünde yirmi beş saniye yol alamayan manga kol kol gediğe yüklenir (`_cakildi`). Kayıttan açılan baskının komutası kaldığı yerden sürer (`modes/Maresal.js`). Şafakta ve gün batımında yer ile silah kapkara kalmaz (`core/Zaman.js`).

**s3.4.2** — Selamda, şınavda, bağdaşta ve dış kamerada bedenin artık araçtakiyle aynı Genelkurmay Başkanı (`modes/Benlik.js` `baskanTak`); çevrimiçinde kurduğun karakter yalnız çevrimiçinde görünür. Dürbün ve radyasyon ölçer gerçek birer el eşyası: çantadan 1–5 yuvalarından birine sürükle ya da üstündeyken rakama bas, sonra o rakamla ya da tekerlekle eline al (`weapons/Loadout.js` `Alet`). 7 ve 8 kısayolları durur; ikinci basış silahına döndürür. Yuvadaki alet kayda girer.

**s3.4.1** — Kuvvetler kilitsiz: tank, helikopter, uçak, yedi rampa ve atom programı ilk günden emrinde, para istemez (`modes/Kuvvet.js`). Yeni oyun dolu rampalarla başlar; eski kayıtta kilitli kalmış rampalar bir kere doldurulur. Çevrimiçinde rütbe düzeni durur.

**s3.4.0** — Nakliye helikopteri, ülke silahları, manga aklı, canlı radar.
- **KARAKUŞ** (`entities/NakliyeHeli.js`, `HeliUcus.js`, `HeliArka.js`, `HeliPano.js`): arkası yanlardan açık helikopter. G arkaya oturur, askerler sırayla biner, pilot emirle uçar, kapı makinelisi kullanılır, arkada çantadaki her şey serbesttir. Çevrimiçinde de binilir.
- **Kendi bedenin** (`modes/Benlik.js`): araçlarda ve helikopterde görünürsün; normal oyunda Genelkurmay Başkanı, çevrimiçinde kurduğun karakter.
- **Silahlar** (`weapons/UlkeSilahlari.js`, `Tabancalar.js`, `modes/SavasAlani.js`): VK-3, VK-60, KS-DRG; Glock ve Magnum baştan. Ölenler on beş dakika yerde kalır, silahı mermisiyle alınır (yalnız normal oyunda).
- **Düşman** (`entities/MangaAkli.js`, `modes/Isgal.js`): manga siperden sipere sıçrar, bastırır, yandan dolanır, bomba atar, çok kayıp verince çekilir. Sancak dört aşamada alınır, her aşamada durdurulur.
- **Radar** (`modes/HavaDefteri.js`, `ui/RadarSayfa.js`): tablette dördüncü sayfa. Gökteki her şey, canlı görüntü (takip, gözcü, hedef, ısıl) ve saatli hava defteri. Dünya yalnız sayfadaki pencereye çizilir (`Engine.pencere`).
- **Dürbün** (`weapons/ElDurbunu.js`): çantada hazır, 8 ile ele alınır; 4-20 kat, uzaklık, yön, işaretleme, gece görüşü. Tüfek dürbünleri tüpün içinden bakılır gibi (`ui/Durbun.js`).
- **Elle atış** (`weapons/AtisKolu.js`, `Pozlar.firlatPozu`): omuz üstü, kolun tamamıyla. Saate bakma (`weapons/SaatBakisi.js`) hareket panelinde.
- **F tuşu** (`modes/Etkilesim.js`): birden çok iş varsa baktığın seçilir, öbürleri altında yazar, tekerlek değiştirir.
- **Bataryalarımız** (`entities/OzSavunma.js`): isabette patlar, yanar, 210 saniyede onarılır.
- **Tost makinesi** ayarı (`ayarlar.tost`): sis yaklaşır, zemin karolara bölünür, ışık en sade yoldan hesaplanır, görüntü 0,6 ölçekle çizilir. Zemin karoları "sade" yüzeyde de açıktır.
- **Düzelen**: yeni oyunda önceki oyunun serpintisi, kuruyan ağacı, cesedi kalmaz; baskıncılar yolda ölmez; uçuş kamerası makineye bağlıdır; çevrimiçi konumlar bütün haritayı kapsar (`Veri.mjs`, eski istemci ile yeni sunucu uyuşmaz); duman ve patlama baştan; sigara ağza gelir.

**s3.3.0** — Ülkeler birbirinden 620 m daha uzak: arada yayla, geçit yolu ve korular var (world/Terrain.js, ARA); eski kayıtlar kendiliğinden taşınır (modes/KayitTasi.js), füze menzilleri yeni uzaklığa göre. Ağaçlar baştan yapıldı: kabuklu gövde, dallar, sürgün yaprakları (world/Agac.js); radyasyonda yaprak sararıp dökülür, bombanın düştüğü yerde ağaç kalmaz (modes/Kuruma.js). Hatta, yaylada, Volkarya'da ve Kasraq'ta kum torbası, tel kafes, bariyer, yanık araç, toprak set gibi siperler (world/Siperlik.js). Her binanın enkazı kendine göre (entities/Moloz.js). Altta Türkçe yön şeridi (ui/Pusula.js), sağ üst panel tabletin her sayfasında. Haritalar bütün dünyaya kayar. Tank kulesi, boş kasabada rehin, çevrimiçi şınav, hikâyeye ters yer adları düzeldi.
**s3.2.3** — Çevrimiçi füze tesisi, elle nükleer.
- **Füze tesisi** (`world/FuzeTesisi.js`, `cevrimici/Tesis.js`, `server/cevrimici/tesis.js`): çevrimiçinde arsa yok, yerinde her ülkenin bir tesisi var (Korhartu eski arsada, Volkarya havaalanının batısında, Kasraq surların doğusunda). Holde füze yapılır, depodan arabayla rampaya itilir, portal vinç yükler, rütbesi yeten ateşler. Altı rampa yeri: ikisi kurulu gelir, dördü kurdurulur. Düşman patlaması rampayı kırar, onarılır. İki yeni füze: Samyeli (dokuz parça), Poyraz (üç başlık). Ödenek ülkenin ortak kasasıdır.
- **Tesis rütbeleri** (`Veri.mjs`: YETKI, TESIS_FUZE): Er taşır, yükler, onarır. Üstçavuş üretim başlatır (ağır füzede Asteğmen, Teğmen, Üsteğmen). Üsteğmen Dolu; Yüzbaşı Şahbaz, Alaz, Samyeli; Binbaşı Keşişleme, Zelzele; Albay Tulpar, Poyraz ateşler. Yeni rampayı Yüzbaşı kurdurur, masadan uzaktan ateşi Albay verir. Öbür ülkelerde aynı basamaktaki rütbeler.
- **Nükleer, yerinde** (`AtomGorevi.js`): kürsüde emir ve onay yok. Hedefi gir, iki anahtarı çevir, kapak açılınca düğmeye bas. Masadan emir verme eskisi gibi.
- **SİHA tekerlekleri** kalkınca kendiliğinden kapanır, inişte açılır; `G` ile elle de olur, açıkken uçak yavaşlar. **Kendi aracımız** patlayınca ödül yok (`AracFilosu.js`, `oyun.js`).
**s3.2.2** — Bütün araçlar tel çiti devirir: çit altışar metrelik panellere bölündü, yalnız çarptığın yer yatar (`Ezme.js`, `tel`). Ana yolu kapatan torba duvarı ve yola taşan uçaksavar kenara alındı. SİHA: uçak önce yürür, kamera sonra oturur (sarsıntı bitti), `V` ya da `C` dışarıdan gösterir, görüntü tam çözünürlükte ve sissiz, istasyon haritada ve masadaki SİHA sayfasında, düşman askeri uçağa ateş açar. El bombası: 5. yuvada ya da `C` basılı tut bırak, pim ve mandal, markette dördü 440 ₺. Ateşleme odası baştan (`AtesOdasi.js`). Silahın ve kolun ışığı gökyüzünden ve yakındaki lambadan gelir. Çevrimiçinde Esc, ayarlar ve arka plandaki sekme dünyayı durdurmaz. Arsada baştan kurma yok, 6 seviye aynı arsada.
**s3.2.1** — Çevrimiçi düzeltmeleri.
- **İmleç** (`core/Input.js`: imlecGerek, `main.js`: _ekranAcik): duraklatma, tıklama ve fare kilidi tek listeye bakar. Ekran açılınca imleç gelir, kapanınca fare oyuna döner; çevrimiçi pencereler artık duraklatma menüsünü tetiklemez.
- **Yazışma** (`T`): defter, dört kanal, yazı kutusu. Yazılanlar oyun günü ve saatiyle sekme kapanana kadar durur. `O` ve eski `G` kısayolu kalktı.
- **Karakterin**: hareket panelinde kurduğun karakter görünür ve en ince ayrıntısıyla çizilir (önceden en kaba hâli çiziliyordu); normal oyunda da odur.
- **Hareketler ağda**: selam, bağdaş ve şınavı herkes görür.
- **Araç koltukları**: kimin nerede oturduğunu sunucu söyler. Direksiyon doluysa yana ya da arkaya oturulur; `G` boş direksiyona geçer. İçindekiler dışarıdan görünür.
- **Dost ateşi** açık: aynı ülkeden olan da yaralanır, kendi askerini düşüren 800 ₺ öder. Panelden kapatılabilir.

**s3.2.0** — Çevrimiçi yeniden açık: normal oyunun aynısı, rütbelere bölünmüş.
- **Aynı oyun** (`modes/Cevrimici.js`): çanta, telsiz tableti, masa, cephanelik, arsa, araçlar, uçaklar, rampalar normal oyundakilerdir; ağ katmanı üstüne biner. Dört taraf açık, yapay asker ve kendiliğinden akın yok (akın admin panelinden başlatılabilir).
- **Rütbe** (`cevrimici/Veri.mjs`: YETKI, ARAC_YETKI): cip ve kamyon herkese, zırhlı, helikopter, savaş uçağı, rampalar ve Tufan sırayla açılır. Sınırlar sunucuda da denetlenir.
- **Telsiz** (`cevrimici/AgTelsizi.js`): aynı ekran, karşısında gerçek oyuncular; frekans, emir ve haritadan destek.
- **Gökyüzü** (`cevrimici/Gok.js`): başkasının uçağı, helikopteri, insansızı ve füzesi görünür, vurulabilir.
- **Görünüm s3.1.3'teki hâline döndü**: ana menü, ayarlar, duraklatma, masa, telsiz, çanta, cephanelik, komuta ve saha göstergeleri. s3.1.4'ün `styles/masa.css`, `styles/yuz.css` ve `assets/resim/` dosyaları artık kullanılmaz, silinebilir. Para, Füze fabrikası ve Kuvvet sayfaları eski görünümle çizilir.

**s3.1.4** — Arsa, kolay para, bütün ekranların yeni yüzü.
- **Arsan** (`world/Arsa.js`, `modes/Tycoon.js`): hattın doğusunda. Yeşil kareye bas, makine insin; altın kareye bas, kasa cebine geçsin. Üç hat (bor, petrol, zırh), 22 parça; ilk ocak bedava. Kayaya `F` ile vurmak da para eder. Hepsi kurulunca aynı arsa altın kareden (ya da masadaki Para sayfasından) 6. seviyeye kadar gelişir; hiçbir şey sökülmez.
- **Maden, petrol, çay, Zarlement**: kendiliğinden çalışır. İşçi, vardiya, bakım ve bütçe kalktı; tek düğme "Büyüt". Yağma cebinden para götürmez, tesis kendini onarır. Füze sipariş verince ödenir, vazgeçilirse geri gelir.
- **Ekranlar** (`styles/masa.css`, `styles/yuz.css`, `assets/resim/`): ana menü, ayarlar, duraklatma, masa, telsiz, atış masası, komuta, çanta, cephanelik ve sahadaki göstergeler aynı dilde. Kart fotoğrafları oyunun içinden çekildi.

**s3.1.3** — İHA ve SİHA, market, hareket paneli, Akgöl, araç koltukları.
- **Hareket paneli** (`modes/Hareketler.js`, `entities/Pozlar.js`): `Alt` basılı. Asker selamı, şınav (sol tık basılı: in, bırak: kalk), bağdaş, normal hâl.
- **Market** (`market/`): ana menüde ve cephanelikte. Sekiz bıçak kasası, otuz yeni bıçak (`weapons/BicakKoleksiyon.js`), şanslar açık yazılır. BorParası oynayarak kazanılır; TL ile satış kapalıdır. Fiyat, şans ve içerik admin panelinin Market sayfasından ayarlanır.
- **Yer kontrol istasyonu** (`modes/Siha.js`, `entities/IhaModel.js`): havalimanında. MÜHÜR, TB2, KIZILELMA. Fare göz, sağ tık kilit, sol tık at, `T` ısıl, `V` görüntü, `R` tur, `X` ışıldak, `L` in, `F` bırak.
- **Volkarya insansızları** (`modes/VolkIha.js`): ORKAN, ZIPKIN sürüsü, TURNA gözcüsü. Kasraq'ta insansız uçak kalmadı; yerine çok namlulu roketleri var (`world/RoketArabasi.js`).
- **Akgöl ovası ve dış dünya** (`world/Akgol.js`, `world/DisArazi.js`): haritada boş köşe yok; çevrede köy, tarla, göl, yol.
- **Su** (`world/SuYuzeyi.js`): göl, vaha, kuyu, havuz ve çeşme gerçek su gibi yansır, derinleşir, kırışır.
- **Geniş ortam gölgesi** (`world/KoyYolu.js`: temasHaritasi): yapıların, çadırların, sandıkların dibi kararır; her kalite ayarında çalışır.
- **Araç koltukları** (`entities/Koltuklar.js`): her askerin kendi yeri vardır, kapıda sıraya girer, dolu yere binmez, içeriden görünür.
- **İtibar ve ilişki göstergeleri** baştan tasarlandı.

**s3.1.2** — Yeni istek listesinin ilk bölümü.
- **Hatalar**: haritanın güneybatısındaki siyah köşe, Kasraq hedefine "harita dışı" demesi, yerdeki siyah leke, eğitimde binilemeyen cip.
- **Menüler**: market, makam, çanta ve füze masası beklemeden açılır; eşya resimleri arkadan gelir.
- **Kol saati** (`weapons/El.js`): akrep, yelkovan ve saniye oyun saatini canlı gösterir.
- **Araç camları** (`world/AracCami.js`, `world/Kaporta.js`): camlar gerçekten saydam. İçeride koltuk, direksiyon ve oturan kişi görünür.
- **Uçak ve helikopterler** (`entities/UcakYuzeyi.js`, `entities/HavaAraclari.js`): panel çizgisi, perçin, solma ve keskin kamuflaj; yeni pilotlar.
- **Roketatar ve omuz füzesi** (`weapons/RoketModel.js`, `entities/RoketIzi.js`): yeni omuz füzesi modeli, doldurma, ateşleme, açılan kanatçıklar, duman izi.
- **Revolver** (`weapons/Revolver.js`): KIRAT .45, markette 2.600 ₺.
- **Namlu alevi** (`weapons/NamluAlevi.js`), **düşen bedenler** (`entities/Dusme.js`), **bardak fırlatma** (`entities/Kirik.js`), **askerlerin sigara molası** (`entities/SigaraMolasi.js`).

**s3.1.1** — Çevrimiçi kapalı, zarlement düzeltmeleri.
- Çevrimiçi mod devre dışı: kod ve kayıtlar yerinde, anahtarı `src/cevrimici/Acik.mjs`.
- Envanterde zarlement paketi yeniden görünür.
- Sigara ağza girer: yakarken ve içerken filtre görünmez.

**s3.1.0** — Kasraq ülkesi, eğitim bölümü, mayın, düşman silahları ve çevrimiçi mod.

- **Kasraq** (`world/KasraqUlke.js`, `modes/Kasraq.js`): Volkarya'nın batısında çöl ülkesi. Askeri dağınık, silahı elden düşme; gücü çok namlulu roketleri. Kendi generali, mektupları ve ilişki çubuğu var. Fethedilince camisinin adı değiştirilebilir.
- **Tüneller** (`modes/Tuneller.js`): ağızları her oyunda başka yerde ve haritada hiç görünmez. Füzeyle vurulana kadar durur.
- **Harita işaretleri** (`ui/HaritaEtiket.js`): kalıcıdır; `Sağ tık` ekler, üstüne tıklayınca düzenlenir, taşınır, silinir.
- **Mayın** (`modes/Mayin.js`): yere konur, kadranı çevrilir, gömülür, sökülür.
- **İtibar** (`modes/Itaat.js`, `diyalog/GeneralItibar.js`): düştükçe asker emri dinlemez, general soğur; çok düşükse nükleeri reddeder.
- **Mektuplar**: 213 mektup, altmış dördü duruma göre gelir. İki ülkeye ayrı yazılır.
- **Eğitim** (`modes/Egitim.js`): on altı adım, sonunda tatbikat. Yeni oyunda kendiliğinden açılır.
- **Araçlar**: silahlı kamyonetler, üç ordunun sekiz tekerlekli Tulgar'ı. Düşman askeri tırla gelir; boş aracı ve cephaneliği alınabilir.
- **Çevrimiçi** (`src/cevrimici`, `modes/Cevrimici.js`, `server/cevrimici`): karakter kurma, dört taraf, sığınak, lojman, sürgülü zırhlı kapılar, rütbe, para, telsiz ve yakın ses, yazıyı okuyan ses, araçlar, hava akınları.
- **Yönetim paneli** (`/lulubadumdum`): ilk giriş şifresi yalnız yeni şifre belirlemeye yarar. Sunucuyu yükler yüklemez gir ve kendi şifreni koy.

**s3.0.0** — Yeni eldiven ve silah dokusu, iki yeni tank, tablet, hava ve rüzgâr, ses, eşli füze atışı, en hafif ayar.

- **Eller ve silahlar** (`weapons/El.js`, `weapons/TufekUstasi.js`): siyah deri eldiven, dikiş ve kırışıklarıyla; kol kumaşı ince kamuflajlı. Silah metali güneşin yönüne göre parlar.
- **Şarjör ve koşu** (`weapons/Degisim.js`): şarjör çıkar, yenisi takılır, avuçla vurulur, kurma kolu çekilir; pompalıda fişekler tek tek girer. Koşarken silah gövdeye yaslanıp adımla sallanır.
- **Sigara** (`weapons/Paket.js`): paket sol ele gelir, kapağı açılır, dal çekilir, ağza götürülüp yakılır.
- **Çay ve kahve** (`weapons/Icecek.js`): ince belli bardak ve fincan baştan. İçindeki sıvı gerçek hacmiyle azalır, sallanınca çalkalanır, buharı tüter.
- **Tanklar** (`entities/Tanklar.js`): Korhartu'nun Kalkan'ı kamuflaj ağlı ve kafes zırhlı, Volkarya'nın Boran'ı insansız kuleli. Mühimmatı tutuşan tankın önce ağzından alev fışkırır, sonra kulesi uçar.
- **Tablet** (`weapons/TabletModel.js`, `ui/Tablet.js`): harita (`H`), telsiz (`6`) ve karargâh (`J`) dışarıda elindeki tabletten açılır; üstündeki sekmelerle aralarında geçilir. Masa başında `J` yine masanın ekranını açar.
- **Hava** (`core/Ruzgar.js`, `core/Yagmur.js`, `core/Zaman.js`): hava açık, bulutlu, yağmurlu, fırtınalı arasında yavaş yavaş geçer. Rüzgâr esintiyle gelir; ağacı yatırır, yaprak ve toz uçurur, sesi de onunla kabarır. Fırtınada şimşek düşer.
- **Sesler** (`core/SesBankasi.js`): atışın alt perdesi, yankısı, yanından geçen merminin şaklaması, patlamadan sonra dökülen taş toprak, teçhizat hışırtısı.
- **Eşli atış** (`entities/Fuzeler.js`, `ui/FuzeMasasi.js`): iki füzeyi birlikte seçip aralarındaki farkı ayarlarsın (en iyisi bir saniye). Hava savunma öndekine kilitlenince arkadaki geçebilir: 60 denemede tek füze hiç geçemedi, eşli atış kabaca dörtte bir geçti.
- **En hafif ayar** (`core/Settings.js`): Ayarlar › Görüntü › Hazır ayar. Gölge, parlama ve uzak ot kapanır, çözünürlük tam kalır. Otomatik ayar da artık önce bunları kısar; çözünürlük `Netlik koruması` sınırının altına inmez.
- **Hatalar**: general masanın içine gömülü duruyordu; çatışma sürerken askerler gelip soru soruyordu.

**s2.9.3** — Yeni karakterler, kapıdan binilen araçlar, AKKOR uçaksavarı, ilerlemeyi silme.

- **Karakterler** (`entities/Yuz.js`, `core/YuzGlsl.js`, `entities/Beden.js`): yüzler baştan yontuldu. Altı ayrı erkek yüzü, kadın ve çocuk yüzü var; göz küresi, kapak, dudak ve kulak ayrı örülür. Kaş kılı, sakal, bıyık, alın çizgisi, gözenek ve iris piksel piksel boyanır. Göz kırparlar, yakınına gelince gözüne bakarlar, altyazıda konuşanın ağzı oynar. Kamuflaj deseni, kollar, bacaklar, bağcıklı botlar yenilendi. Arazi şapkası ve boyun atkısı geldi; aynı rütbede altı ayrı adam görünür. Renk sınırları artık bıçak gibi keskin.
- **Asker silahları** (`entities/AskerSilahi.js`): sekiz silahın hepsi yeniden modellendi; uzaktan sade kopyası çizilir.
- **Kapılar** (`entities/Kapilar.js`): asker kapıya yürür, kolu tutar, kapıyı açar, oturur ve kapatır; inerken tersi. Kasaya arkadan tırmanır, tankta kapağı kaldırır. Sen de aynı yoldan binip inersin. Kapı gövdeden ilk kullanımda kesilir, kapalıyken ek yük getirmez. Devrilen ve patlayan araçtan çıkış eskisi gibi anidir. Helikopter ve uçakta kapı hareketi yoktur.
- **AKKOR** (`world/AgirMevziler.js`, `entities/AgirSilah.js`, `entities/IsinIzi.js`): doçkaların yerine çift namlu demetli uçaksavar. Saniyede elli mermi, kesintisiz ışın izi, önleme noktasını gösteren ekran. Başında kimse yokken yaklaşan düşman uçağına kendisi ateş eder.
- **Ayarlar**: kırmızı `İLERLEMEYİ SİL` bölümü. Düğmeyi iki saniye basılı tutunca o hesabın bulut ve tarayıcı kaydı sıfırlanır; sunucuya ulaşılamazsa hiçbir şey silinmez. Zorluk ayarı kaldırıldı.

**s2.9.2** — Ordu bölümü: okul, rütbe, itibar, mangalar, selam, asker şoförler.

- **Acemi Eğitim Okulu** (`world/AskeriOkul.js`, `modes/Okul.js`): kışlanın batısında. Derslikte başçavuş ders anlatır, atölyede tüfek sökülür. Dersini bitiren çıkar, kışlanın önünde sıraya girer. Kışlanın sınırı yoktur, sıralar arkaya uzar. Herkes er olarak başlar.
- **Rütbeler** (`entities/Rutbeler.js`, `ui/SicilKarti.js`): erden albaya on sekiz rütbe. Puan düşman, görev süresi, baskın, kurtarılan arkadaş ve yaradan gelir. Askerin yanında `F` › Rütbe ve sicil: teklif edersin, sicili tutmuyorsa geri çevrilir. Zamanla kendiliğinden de terfi eder. Her rütbenin bekleme süresi vardır, art arda terfi olmaz. Rütbeyle can ve isabet artar, birkaç dakika sonra üniforma değişir.
- **İtibar ve Volkarya ile ilişki** (`modes/Itibar.js`): sağ üstte iki çubuk, ayrıntısı masada (`J` › Ülke). İtibar mektup, karar, görev, konuşma ve askerle bağdan gelir; kendi askerini ya da bir sivili vurmak düşürür. Yüksekse fiyatlar iner, gönüllü artar, asker daha iyi vurur. İlişki iyiyse baskınlar seyrekleşir, bazıları iptal olur; uzun süre çok iyi kalırsa mareşal barış masası kurar ve savaş biter. Kötüyse baskın sık ve kalabalık olur.
- **Mangalar**: telsizde (`6`) her manganın yanında Düzenle var: adını yaz, asker ekle çıkar, sınır koy, dağıt; sekize kadar yeni manga kur. Askerin mangası adının altında yazar.
- **`Tab` emirleri haritadan**: emri seçip bırakınca harita açılır, yeri gösterirsin (sürüklersen yön de verirsin). `Tab` basılıyken sol tık, harita açmadan baktığın yeri seçer. Halkaya **Selam dur** eklendi.
- **Selam**: silah aşağıda sol elde, sağ el alında.
- **Hareketler** (`entities/Devinim.js`): yürüyüş, koşu, geri ve yan adım, yerinde dönüş, nişan, geri tepme, şarjör değiştirme, bakınma ve küçük jestler baştan yazıldı. Asker ve düşman artık kısa seriyle ateş eder; atılan mermi sayısı aynıdır.
- **Askere araç vermek** (`modes/AracGorevi.js`): `F` › Araç sür, aracın üstüne bak, sağ tıkla. Tank ve cip devriye gezer, baskında savunur, hasar alınca parka döner. Kamyon ve tır ikmal taşır; araba, kamyonet ve minibüs yaralıyı hastaneye götürür; füze aracı mevziye kurulur; helikopter ve F-16 pilotu baskında kendi kalkar. Araçtaki askere `F`: yanına bin, bekle, in.
- **Hata**: askerin kullandığı tankın makinelisi oyuncunun atışı sayılıyordu; dost vurunca "Ben ne yaptım" sahnesi açılıyordu.

**s2.9.1** — Fabrikalar, füzeler, kuleler.

- **Fabrikalar** (`world/Fabrikalar.js`, `modes/Fabrika.js`): kasabanın batısındaki yolda çay, Zarlement ve füze fabrikası. Bütçelerini masadan (`J` › Fabrikalar) ya da içerideki masadan verirsin; bütçe bitince bant durur. Cephanelik'teki çay, kahve ve Zarlement oradan gelir, kasaba da alır; üretim durursa raf boşalır. Rampalar yalnız fabrikadan çıkan füzeyle dolar.
- **Füze geliştirme** baştan yapıldı: elindekiler, yeni füzeler, kendi füzen, otomatik rampa. Her füzenin tek seviyesi ve tek düğmesi var. On sekiz yeni tip: bizim tasarımlar, gerçek füzeler (GMLRS, Bora, SOM, Tomahawk, Siper, İskender, Kinjal) ve hayal işi olanlar (Ayaz, Arı Kovanı, Gök Gürledi, Göktaşı, Karadelik; `entities/FuzeEtki.js`).
- **Kuleler** (`world/Kuleler.js`, `modes/Kule.js`): yirmi kule baştan yapıldı, merdivenle çıkılır. Tepede AKKOR ve mesafe ölçen ayaklı dürbün var.
- **Düşman yaralısı**: vurulan düşman bazen yere düşer; arkadaşı yetişirse sarıp kaldırır (`entities/DusmanSihhiye.js`). Yerdekine bir daha ateş edersen kalkamaz.
- **Moloz** gerçek engeldir: yıkılan binanın içinden geçilmez, siper alınır, üstüne tırmanılır.

**s2.9.0** — Büyük paketin ilk bölümü.

- **Roketatarlar** (`weapons/RoketModel.js`, `entities/Roketatar.js`): RPG-7 düz gider; **Sapan** nişandayken önündeki aracı ya da uçağı kilitler, zırhlıya tepeden iner, uçağı kovalar. İkisi de roketi de Cephanelik'ten parayla alınır. Arkadan çıkan alev arkada duranı yakar.
- **Araçlar titremez, zıplamaz.** Devrilen araç devrik kalır; `F` ile kemeri çözüp sürünerek çıkarsın (`modes/Surunme.js`).
- **Sigara** çektikçe kısalır, bitince izmarit kendiliğinden atılır.
- **Kilitler yalnız para**: hiçbir kuvvet, rampa ya da sistem gün beklemez. General yanına gidince parası yeten kuvvetleri sayar, "Al" deyip kurdurursun.
- **BorParası**: ekranda ve Cephanelik'te ayrı sayılır, bıçak doğrudan yalnız onunla alınır. Simgesi `bp.png`; ekranda küçültülmüş hâli `assets/bp.png` kullanılır. Kazandıran yer henüz yok, eklemek için `oyun.bpEkle(miktar)`.
- **Bıçak kasası** normal parayla açılır; içinden Zarlement, çay ya da kahve de çıkabilir. Cephanelik'teki erzak artık parayla.

**s2.8.3** — Sıhhiye çağrısı.

- **`Ş` ile sıhhiye**: telsizle istenir, sıhhiyeci koşarak gelir. Yaralıysan önce seni sarar (canın dolar, elin bir süre titremez), sonra 160 metre içindeki yaralılara geçer. Sen sağlamsan yerdeki askere ya da kasabalıya gider. Yaralı kimse yoksa gelmez. İşi bitince döner, 40 saniye sonra yeniden çağrılır. Vurulabilir (`modes/Sihhiye.js`).
- Yaralıyı başkası sararsa yola çıkmış sedye ekibi boş döner.
- Künye: yapım İsmail Demircan.

**s2.8.2** — Akıcılık.

- **Hata**: eski kayıttaki ayarın türü değişince ayarlar sayfası "toFixed" hatasıyla yarıda kalıyordu. Uymayan değer artık kendiliğinden düzelir.
- **Çim** karolara bölündü: arkada kalan çizilmez, yürürken yalnız değişen parça karta gider (`world/Cimen.js`). Kasaba daha küçük parçalara ayrıldı, uzaktaki ufak ayrıntı her büyük modelde kırpılır (`core/Birlestir.js`).
- **Takılmalar**: ısınma karesi bütün dünyayı değil yalnız yeni modeli çizer; araçlar ve insan gövdeleri yükleme ekranında hazırlanır; aynı patlamada yıkılanlar karelere dağıtılır; arayüz her karede sayfayı yeniden dizdirmez.
- **Kendi insanını vurmak**: göz kapanır, "Ben ne yaptım? O bizdendi." der, aynı yerde açılır. Üç buçuk saniye.
- Hurdalıklar kaldırıldı.

**s2.8.1** — Radyasyon giysisi ve gaz maskesi.

- **Askı**: bütün sığınaklarda iki sarı tulum, maskeler ve filtreler durur. `F` ile giyilir, yeniden `F` ile asılır. İkmal marketinde de "Koruma" rafındadır.
- **Maske**: `M` ile takılır, çıkarılır. Ekran vizörün içinden görünür: lastik çerçeve, nefesle buğu, yağmurda damla, boğuk ses (`ui/MaskeCami.js`).
- **Kollar**: giysi üstündeyken kamuflajın yerini sarı kol, bant ve siyah lastik eldiven alır (`weapons/El.js`).
- **Koruma**: giysi %40, maske %65, ikisi birlikte %94. Filtre serpintide 15, ağır serpintide 9 dakika dayanır; yedek varsa kendiliğinden değişir (`modes/Koruyucu.js`).

**s2.8.0** — Dolu bir dünya, yeni masa, Takılmaca.

- **Ülkeler dolduruldu**: tarla, bahçe, ağıl, çiftlik, sera, harabe, konteyner sahası, trafo, boru istasyonu, yarım inşaat, siper hattı, tank engeli, korugan, ağaçlık ve yüksek gerilim hattı kurallı bir üreteçle yerleşir (`world/Dolgu.js`). Bütün duvarlarda klima, boru, sayaç, kablo, lamba (`world/DuvarUstu.js`, `world/Greeble.js`). Füze araçları, rampalar ve bataryalar baştan ayrıntılandı.
- **Gökyüzü**: atmosfer saçılımı, hacimli bulut, havaya bağlı hacimli sis, her yerde ot; uçakta kanat ucu girdabı ve egzozda şok elmasları. Ton eşleme ACES.
- **J masası** yeniden tasarlandı: genel durum sayfası, solda bölümler, iki renk.
- **Ana menü**: alacakaranlık, varil ateşi, kül. İçinde saklı bir şey var.
- **Takılmaca** modu atış poligonunun yerine geldi. Hikâye "Yakında".
- **Araçlar** baştan yazıldı: süspansiyon, direksiyonu tutan eller, sürerken tek elle sigara. Tank topu, kanat ve pervaneler katı; insanlar ezilir, içlerinden geçilmez.
- **Ölüm, bayılma, uyku**: yeni sahne ve ses, sıhhiyeciler, yatakta yatıp yatakta kalkma.
- **Düşman algısı**: seni ancak görür, duyar ya da ateşinden anlarsa bulur (`entities/Algi.js`).
- **Bayrak ve anıt**: saraydaki bayrak inince ötekiler de birkaç dakikada değişir. Dikilitaş yıkılır, yerine üç Korhartu anıtından biri yaptırılır. Şehir boş kalırsa ülke yeniden kurulur, anıtını indirir (`modes/Direnis.js`, `modes/Anit.js`).
- **Radyasyon ölçer**: envanterde, **7** ile ele alınır, **N** ile ekranın köşesine tutturulur. Eski uyarı kalktı.
- **Müzik**: `müziknükleer.mp3` (serpinti sürerken) ve `mainmüzik.mp3` (ana menü) oyunun klasöründen okunur; Ayarlar'ın Müzikler bölümünden tek tek kapatılır.
- Dürbünler yeniden yapıldı. Sigara paketleri ayrı ayrı durur, biten paket gider. İzmarit ve kovan yerde kalır. Hayvanlar kaldırıldı.

**s2.7.0** — Maden, petrol ve gerçek bir savaş.

- **Kızıltepe Bor Madeni ve Karadere Petrol Sahası** (pistin güneyi, kasabadan yolla gidilir): basamaklı ocak, kırıcı, bantlar, fabrika, döner fırın, silolar; pompalar, sondaj kulesi, rafineri, tank sahası. Oyun başladığı andan itibaren para getirir (başta dakikada yaklaşık 740 ₺). İşçi, bakım, muhafız, ücret, vardiya ve büyütme: J, "Maden ve petrol" ya da tesisteki müdürün masası.
- Yağmacılar gelir. Tesisteki askerlerin çarpışır; kimse yoksa kasayı alırlar, işçi kaçar.
- Volkarya'nın demir dökümhanesi ve petrol sahası hava üssünün kuzeyinde. Vurulursa mermi ve yakıt üretemez.
- Volkarya mangalar hâlinde, topçu, uçak ve Kuzgun desteğiyle gelir; her üçüncü baskın büyük taarruzdur. Baskın dışında da hava akını yapar.
- İki tarafın hava savunması çalışır. Bizde dört sabit batarya (SİPER, GÖKPERDE) oyun başından beri kendiliğinden ateş eder.
- Görevler baştan yazıldı; 42 anlamsız senaryo kalktı. Yeni adımlar: `yagma`, `eskort`.
- Sigara: paket doğru tutulur, dal fiskeyle takla atarak gider, izmarit yerde tüter.
- "Cannot read properties of undefined (reading 'isReady')" hatası giderildi (`core/Engine.js`, `onDerle`).

Dosyalar: `world/SanayiAlani.js`, `world/SanayiParca.js`, `world/BizimBatarya.js`, `modes/Sanayi.js`, `entities/OzSavunma.js`, `entities/Izmarit.js`.

**s2.6.1** — Samsun, Murmansk ve deniz kaldırıldı; dünya eski sınırlarına döndü, oyun yine hiç internet istemez.
· **Çakmak**: kapağında Korhartu bayrağının kazınmış silüeti, gövdesinde bayrağın arması; iki yüzünde de (`src/weapons/Cakmak.js`).

**s2.6.0** — Eller, çanta ve F tuşu.
· **Eller**: örme sırtlı, deri avuçlu taktik eldiven; kamuflaj, dokuma ve dikiş piksel piksel çizilir.
· **Çanta**: "El" diye eşya yok; boş yuva seçilince eller gelir.
· **F tuşu**: duvarın, tavanın ya da kapalı kapının ardındakine erişilmez.

**s2.5.0** — Hava, su ve ağırlık. Gökyüzü hacimli bulutlarıyla HDR haritaya dilim dilim pişirilir
(`GokHarita.js`), yansımalar da oradan gelir. Yağmurdan sonra asfaltta ve çamurda kalan su çevresini
düzlemsel yansıtır (`Yansima.js`, `Ortam.js`), üç dört dakikada kurur. Güneş hüzmesi, gece lamba konisi,
ışın yürütülen hacimli duman ve hareket bulanıklığı tek geçiştedir (`Hacim.js`); renk ayarı saatle ve
yağmurla değişir. Dış duvarlar pas tutar, kirlenir, sıvası dökülür; evin içi temiz kalır
(`YapiMalzeme.js`: yipran). Zeminin gürültüsü piksel boyuna uyar, orta uzaklıkta iri ot tutamları durur.
Gölge PCSS ile engelden uzaklaştıkça açılır. Tank ağacı ve direği devirir, çiti ve duvarı yıkar, arabayı
ezer, kayaya tırmanır, evin içinden geçerse ev çöker (`Ezme.js`); yeni günde yerine konur. Geçit yolunun
ağzındaki yıkık ev kenara alındı, yol Volkarya kapısına ortadan girer. Binaların arkasında kalan çizilmez
(`Ortme.js`); birkaç piksellik parçaları eleyen kural artık gerçekten çalışır.

**s2.4.0** — Çamur ve ışık. Dağ prosedürel gürültüyle örtülür: dik yer kaya, düz yer çimen. Geçit ve köy
yolları çamurdur (`CamurYol.js`): derin tekerlek olukları, diş izleri, gökyüzünü yansıtan birikintiler;
yağmurda ıslanır. Kenarlara kaya, taş, ot serpilir (`YolKenari.js`). Araçlar dört tekerinin bastığı yere
göre yatar, gazda burnu kalkar, dönüşte dışa yaslanır; tekerlerden topak fışkırır, geçtiği yerde iz kalır,
altı ve lastikleri çamurlanır, yağmur yıkar (`Camur.js`). Güneş gölgesi 4096 ve yumuşaktır; her karede
yalnız kıpırdayanların değdiği dikdörtgenler yenilenir. Köşe gölgesi GTAO, renk eğrisi ACES; hafif
parlama, sıcak ışık, soğuk gölge, köşelerde kararma. Geceye ayrı pozlama verilir.

**s2.3.0** — Dışarıda kalanlar. Sigara artık çakmakla yakılır: kapak açılır, çark çakılır, uç tutuşur,
çakmak sallanıp söndürülür, kapağı kapanır; uç yanmadan içilmez (`Cakmak.js`). Ölüm ekranı neden
öldüğünü yazar: radyasyon, düşme, patlama, alev, göçük, araç, mermi ayrı ayrı. Serpinti altında
açıkta kimse sağ kalmaz (`Kayiplar.js`): kasabalı, asker, düşman, sürücü, sürü. Yakındaysan dizlerinin
üstüne çöküp serildiklerini görürsün; uzaktakiler yerde bulunur. Cesetler duran ağdır (`Ceset.js`),
yaşayan karakterden ucuz çizilir, kayda girer. Tufan kendi toprağımıza yakına atılırsa siren
kalkışta çalar, sığınağa yetişen kurtulur; çocuklar baştan içeri alınır. Hava temizlenince cenazeler
kaldırılır, gidenlerin yerine günler sonra başkaları gelir (`YeniGelen.js`).

**s2.2.0** — Çelik ve barut. Araçların hiçbirinin içinden geçilmez: park eden, yürüyen, hurdaya
dönen, dorse, yerdeki helikopter ve uçak. Bütün araçlar baştan çizildi; gövdeler artık kavisli
sacdan (`Kaporta.js`), camları fitilli, tekerleri bijonlu. Bixi (PKM) eklendi: şerit sağdan girer,
her atışta bir bakla yürür, şarjör değişirken kapak kalkar. AKKOR üç mevzide, havan üç mevzide
durur, F ile başına geçilir. Molotof, dinamit, C4 cephanelikte satılır. On yeni bıçak, her birinin
kendi çevirmesi vardır; parayla alınır ya da bıçak kasasından çıkar (yalnız oyun parası).

**s2.1.0** — Gökyüzü ve sonrası. Volkarya'nın hava savunması katmanlı çalışır: uzun menzilli
Kartal, orta menzilli Atmaca ve namlular. Tek füzeyi vururlar; salvo, yem füzesi, radarı ya da
elektriği susturmak savunmayı böler. Ülkenin on altı ayrı hâli savunmanın davranışını değiştirir.
Uçarken düşman uçağı, Kuzgun ve füze bataryaları gücü yetiyorsa peşine düşer; `X` ışıldaktır.
Yüz senaryoluk olay havuzu geldi: telsizden biri seslenir, yer ve gidişat her seferinde değişir.
Tank, helikopter, uçak, rampalar ve atom programı artık Makam › Kuvvet sayfasından parayla ve
gün geçtikçe açılır. Tufan'dan sonra radyasyon dört oyun günü sürer, ortalık enkazla dolar;
koruyucu giysili askerler toplar, `F` ile yardım edilir, yükleyici çağrılır. General ateşten
sonra kışla sığınağına iner. Duvar diplerine torba, sandık, kablo, moloz kondu; el ve parmaklar,
sigara dumanı, pus yenilendi. Savaş ortasındaki takılmalar (ilk tank, ilk düşman türü, yol
arama, kayıt) yükleme ekranına ya da karelere yayıldı.

**s2.0.0** — Korhartu ve Volkarya. Oyuncu Genelkurmay Başkanıdır; ordu, füzeler, hazine ve
diplomasi ona bağlıdır. `J` ile açılan masada 95 gelen mektup ve kendi yazdığın mektuplar
var, cevaba göre barış da olur savaş da çıkar. Drenova alınıp yönetilir, mareşal hücreye konur.
Şehrin doğusunda halk sığınağı, köyün batısında ana kışla sığınağı; emirle geri sayım
başlar, herkes ve hayvanlar içeri girer, kapı kapanır. Füzeler dört kademe geliştirilir, beş
yeni füze açılır, kendi füzen tasarlanır, rampalar kendisi dolar, Gökbörü elle uçurulur.
Tufan hedef seçilerek atılır, ardından serpinti kalır. Yollar tek ağa bağlandı, zemin,
asfalt ve duvar dokuları yenilendi, generalin çadırı ve konuşma ekranı baştan yapıldı.
Cip kapandı, kamyon ve tır kasasındaki askerler görünür, kameralar dayanıklı.

**s1.10.0** — Park etmiş araçlar ve uzak binalar daha az yük bindiriyor. Düşmanın
helikopteri ve uçağı baştan yapıldı, ikisi de kaçırılıp kullanılıyor. Telsizden helikopter
çağırma, bombadan yaralanan vatandaşlar ve sedyeciler geldi. Askerler yaralı arkadaşını
sarıyor, el bombası atıyor, sayıca eziliyorsa ikinci hatta çekiliyor. Vurulup düşme ve
sarsılma hareketleri yenilendi. Öldüğünde kimin vurduğu yazıyor; uyandığında hat
toparlanmış oluyor. Tanktan inince ekranda kalan yeşil halka giderildi.

**s1.9.0** — Karakterler baştan elden geçti: yüz, sakal, kulak, kask donanımı, balistik
gözlük, plaka taşıyıcı, telsiz, kılıf, kumaş kırışığı. Sürülüp kurulan üç füze aracı,
düşman füzeleri, araç deposu, baştan yapılan araç içleri, yol kenarındaki araçlara
binme, esirlerin bağını çözme, yağmur ve gök gürültüsü sesleri geldi. Yağmur
binaların içine girmiyor, düşman yapıları yıkılıyor, savaş sürerken yolcu uçağı
kalkmıyor. Bıçak çevirme `X` tuşuna taşındı.

**s1.8.0** — Uçak F-16 oldu; takla, tono, dalış serbest, art yakıcı, hava freni,
teker kumandası, ışıldak ve beş çeşit mühimmat geldi. Telsiz baştan: tek tek ya da
kutuyla asker seçme, tek tek yerleştirme, kayıtlı takımlar, yanına çağırma, hava
desteği. Yüksekten bakınca ufkun altında görünen çizgili perde giderildi.

**s1.7.2** — Araçta asker varken kaydedilen oyun geri açılınca her karede hata
veriyor, bakış fırıldak gibi dönüyordu; düzeltildi. Eski bozuk kayıtlar da açılır.

**s1.7.1** — Ses efektleri baştan: gerçek kayıtlı atışlar, her silahın kendi
sesi, açıkta ve içeride ayrı yankı, yeni patlama, motor, pervane, adım ve kapı.
Kışla ve araç parkı çevresindeki havada duran parçalar düzeltildi. Uçarken
oyuncunun canı gitmiyor. Füzeler kendi sahamıza da atılabiliyor.

**s1.7.0** — Sürülebilen tank, tır, kamyon, cip ve araba; asker taşıma, şoför,
haritadan yol. Helikopter ve uçak kullanma, bombalama. Yıkılan binalar, yeni
patlama. Düşmanın zırhlı kolları ve kasaba hücumu. Karşı ülkenin çevresi dolu.
Eski ekran kartları için ayrı, daha hafif görüntü yolu. Telefon kumandası.
Bildirimler teke indi, uçak duman izi bırakmıyor, sedye ekibi sınırı geçmiyor.

**s1.6.0** — Serbest mod: gün hedefi yok, hat düşünce oyun bitmiyor; bayrak,
işgal, esirler ve geri alma. Füze üssü, yedi füze, teknisyen ve koordinatör.
Atom merkezi ve karşı enstitü. Garnizon, askerlik şubesi, jandarma, istihbarat.
Sürükle bırak çanta. Bütün konuşmalar gündelik dille baştan yazıldı. Silah
modelleri, sol el ve koşu duruşları yenilendi; koşarken mermi namlunun baktığı
yere gider. Bayrak rüzgâra göre dalgalanır. Bina içi titremesi ve haritadaki
takılma giderildi.

**s1.5.0** — Volkarya: başkenti, mareşali, generalleri, uçakları ve yeni silahlı
birlikleriyle karşı ülke. Ordu yönetimi: `Tab` ile bağırarak, telsizle haritadan.
Kasabaya havalimanı; uçaklar pistten kalkıp iniyor. Evlerdeki eşya kullanılıyor.
Yürüyenler duvardan geçmiyor, sığınağa sızmıyor. Uçak gövdeleri düzeltildi.

**s1.4.0** — Baskınlar habersiz ve rastgele aralıklarla geliyor. Yeni bayrak.
Bıçak tutuşu ve silahlardaki sol el düzeltildi, saat kadranı bileğin içinde.
Oyun kendi penceresinde açılıyor, tarayıcı kısayolları oyuna karışmıyor.

**s1.3.0** — Yeni ışık, gölge ve arazi; sabit kare temposu. Bütün menüler
baştan: canlı ana menü, cephanelik, şemalı silah masası, duraklatma, ayarlar.
Kuşbakışı fotoğraflı harekât haritası. Komuta sığınağına altı ekran ve gerçek
kamera görüntüsü. Askerler ve düşman siper alır, eğilir, birbirini hedefler,
geri çekilir; baskının asıl yönü vardır. Kasabalı silah sesinden saklanır, gece
eve döner. Saat bileğin içinde, telsiz ve bıçak baştan, bıçak çevirme.

**s1.2.0** — Bütün yapılar baştan; içine girilen, eşyalı binalar ve çalışan
160 kapı. Kasabada on iki dükkân, pazar yeri ve alışveriş. Yüz yüze konuşma
sahnesi ile baştan yazılmış diyaloglar. Yeni eller, çay, kahve ve sigara; yeni
helikopter ve uçak. Daha ucuz ışık ve gölgelendirici, hızlı mermi hesabı.
Yıkıntıda takılıp dalgayı kilitleyen düşman, içeri sızan güneş ve toprağın
altında kalan sığınak sıhhiye paketi düzeltildi.

**s1.1.0** — Yeni asker, silah ve bina modelleri; dört bölümlük hikâye;
yol işaretleri; baskını kilitleyen takılma hataları ve ilk atış donması giderildi.

**s1.0.1** — Cephe modu, hikâye modu Bölüm 1, atış poligonu.
Düzeltmeler: hareket yönleri, zemine oturan yapılar, kavrama animasyonu,
içi görünen dürbünler, harekât haritası, çizim çağrısı optimizasyonu.

Ses kayıtlarının tamamı CC0'dır (telifsiz, izin ve isim gerektirmez): Kenney
(kenney.nl), OpenGameArt ve Freesound katkıcıları, `game-sound-effects` paketi
üzerinden. Patlama, motor ve pervane sesleri bu kayıtlarla hesaplanmış
katmanların birleşimidir.

Three.js, MIT lisansı altındadır; lisans metni `vendor/three/LICENSE`
dosyasındadır.

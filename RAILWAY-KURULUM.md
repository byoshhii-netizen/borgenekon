# BORGENEKON — Railway'e kurulum ve hesap sistemi

Bu belge oyunu Railway üzerinde yayına almanı ve PostgreSQL'li hesap
sistemini çalıştırmanı anlatır. Baştan sona 10-15 dakika sürer.

---

## 1. Ne eklendi?

| Dosya | İşi |
|---|---|
| `package.json` | Bağımlılıklar ve `npm start` |
| `server/index.js` | Express sunucu: oyunu ve API'yi aynı portta servis eder |
| `server/veritabani.js` | PostgreSQL havuzu ve tablo göçleri (açılışta otomatik) |
| `server/kimlik.js` | Şifre hash'leme, oturum jetonları, çerez |
| `server/api.js` | `/api/hesap/*` ve `/api/ilerleme` uçları |
| `src/core/Hesap.js` | İstemci tarafı hesap ve bulut senkronu |
| `src/ui/HesapMenusu.js` | Giriş / kayıt penceresi ve hesap ayarları |
| `styles/hesap.css` | Hesap arayüzü stilleri |
| `railway.json` | Railway derleme ve sağlık kontrolü ayarı |
| `ortam-degiskenleri.ornek.txt` | Ortam değişkeni şablonu (içeriğini `.env` olarak kopyala) |

`sunucu.js` olduğu gibi duruyor: `BORGENEKON.bat` ile çevrimdışı
oynamaya devam edebilirsin. O kipte hesap sistemi kapalıdır, menüde
**ÇEVRİMDIŞI** yazar ve ilerleme yalnızca o bilgisayarda tutulur.

---

## 2. Railway'de kurulum

### 2.1 Projeyi GitHub'a koy

Railway en kolay GitHub üzerinden çalışır.

```bash
cd C:\Users\user\Acro\Borgenekon
git init
git add .
git commit -m "Borgenekon: hesap sistemi ve sunucu"
```

Sonra GitHub'da boş bir depo aç ve:

```bash
git remote add origin https://github.com/KULLANICI_ADIN/borgenekon.git
git branch -M main
git push -u origin main
```

> `.gitignore` `node_modules`'ü ve `.env`'i dışarıda bırakır; onları
> göndermene gerek yok.

### 2.2 Railway projesi aç

1. [railway.com](https://railway.com) → **Login** (GitHub ile girmek en pratiği).
2. **New Project** → **Deploy from GitHub repo** → `borgenekon` deposunu seç.
3. Railway Nixpacks ile Node.js projesi olduğunu kendi anlar, `npm install`
   çalıştırır ve `npm start` ile açar.

### 2.3 PostgreSQL ekle

1. Aynı projenin içinde **New** (veya **Create**) → **Database** →
   **Add PostgreSQL**.
2. Birkaç saniyede veritabanı ayağa kalkar.

### 2.4 Değişkenleri bağla

Oyun servisine (veritabanına değil) tıkla → **Variables** sekmesi →
şunları ekle:

| Değişken | Değer |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `NODE_ENV` | `production` |
| `OTURUM_GUN` | `180` |

`${{Postgres.DATABASE_URL}}` yazımı Railway'in kendi referans sözdizimidir;
veritabanı servisinin adı farklıysa (`Postgres-xyz` gibi) onu kullan.
Değişkeni elle yazmak yerine **Variable Reference** menüsünden seçmek
en güvenlisi.

`PORT` **ekleme** — onu Railway kendisi verir.

### 2.5 Alan adını aç

Servis → **Settings** → **Networking** → **Generate Domain**.
Sana `borgenekon-production-xxxx.up.railway.app` gibi bir adres verir.
Oyun orada açılır.

### 2.6 Çalıştığını doğrula

Tarayıcıda `https://ADRESIN/saglik` aç. Şunu görmelisin:

```json
{"durum":"ayakta","veritabani":"acik","zaman":"..."}
```

`"veritabani":"kapali"` görüyorsan `DATABASE_URL` bağlanmamıştır;
`"hata"` görüyorsan bağlantı dizesi yanlıştır.

---

## 3. Tablolar

Sunucu her açılışta tabloları kendi kurar (`CREATE TABLE IF NOT EXISTS`),
elle SQL çalıştırmana gerek yok.

| Tablo | İçerik |
|---|---|
| `kullanicilar` | kullanıcı adı, bcrypt şifre özeti, açılış ve son giriş zamanı |
| `oturumlar` | oturum jetonunun SHA-256 özeti, bitiş zamanı, tarayıcı bilgisi |
| `ilerlemeler` | künye (para, silahlar, rütbe…) ve ayarlar, JSONB olarak + sürüm |

---

## 4. Hesap sistemi nasıl çalışıyor?

**Misafir kipi.** Hesapsız oynayabilirsin; ilerleme tarayıcıda durur.
Menünün sağ üstünde **MİSAFİR** yazar.

**Kayıt / giriş.** Kullanıcı adı (3-20 karakter, harf-rakam-alt çizgi) ve
şifre (en az 8 karakter, bir harf + bir rakam). Şifreler bcrypt ile
hash'lenir; ne veritabanında ne de kayıtlarda açık hâlde durmaz.

**İlk girişte aktarım.** Hesap boşsa o cihazdaki ilerlemen (para,
silahlar, takviyeler, rütbe, ayarlar) otomatik olarak hesaba yüklenir.
Hesapta zaten kayıt varsa buluttaki kayıt yüklenir.

**Sürekli kayıt.** Para kazandığında, silah aldığında, ayar
değiştirdiğinde kayıt buluta yazılır. İstekler toplanır (2,5 saniyelik
gecikme) ki her mermi için sunucuya gidilmesin. Sekmeyi kapatırken
bekleyen kayıt `sendBeacon` ile gönderilir.

**Oturum kalıcı.** Çıkış yapmadıkça o hesapta kalırsın; oturum her
kullanımda tazelenir (varsayılan 180 gün).

**Çıkış.** Misafir kaydına dönersin; hesabındaki ilerleme bulutta durur.
Tekrar giriş yapınca kaldığın yerden devam edersin.

**Birden çok cihaz.** Her kaydın bir sürüm numarası var. Başka bir
bilgisayarda oynanmışsa eski cihaz yazmaya çalıştığında sunucu çakışmayı
bildirir ve oyun buluttaki güncel kaydı yükler — ilerleme ezilmez.

**Çevrimdışı dayanıklılık.** Bağlantı giderse oyun kesilmez; ilerleme
yerelde tutulur ve bağlantı dönünce gönderilir. Hesap kartında
"Bağlantı yok — ilerleme cihazda tutuluyor" yazar.

---

## 5. Hesap ayarları

Menüde **HESAP** satırı veya sağ üstteki rozet:

- Kullanıcı adı, hesap açılış tarihi, bulut kaydının son durumu
- **ŞİMDİ KAYDET** — beklemeden buluta yaz
- **ŞİFREYİ DEĞİŞTİR** — değiştirince diğer cihazların oturumu kapanır
- **ÇIKIŞ YAP** / **TÜM CİHAZLARDAN ÇIK**
- **HESABI KALICI OLARAK SİL** — şifre + "HESABIMI SİL" onayı ister

---

## 6. Yerelde veritabanıyla çalıştırma

PostgreSQL kuruluysa:

```bash
cd C:\Users\user\Acro\Borgenekon
npm install
set DATABASE_URL=postgres://postgres:SIFREN@127.0.0.1:5432/borgenekon
set PGSSLMODE=disable
npm start
```

(PowerShell'de `set` yerine `$env:DATABASE_URL="..."`.)

Sonra `http://localhost:8731` aç.

Veritabanı olmadan da çalışır:

```bash
npm start
```

Bu durumda hesap uçları 503 döner, oyun misafir kipinde açılır.

---

## 7. Güvenlik notları

- Şifreler **bcrypt** (varsayılan 11 tur) ile hash'lenir.
- Oturum jetonu 32 rastgele bayt; veritabanında yalnızca **SHA-256
  özeti** tutulur. Veritabanı sızsa bile jetonlar kullanılamaz.
- Çerez `httpOnly` + `SameSite=Lax`, üretimde `Secure`.
- Giriş ve kayıt uçlarında IP başına hız sınırı var (giriş:
  10 dakikada 40, kayıt: saatte 25, bulut kaydı: dakikada 180).
  `SINIR_GIRIS`, `SINIR_KAYIT`, `SINIR_YAZMA` ile değiştirilir.
- Olmayan kullanıcı için de bcrypt karşılaştırması yapılır; "bu
  kullanıcı adı var mı" bilgisi cevap süresinden sızmaz.
- Kayıt verisi 128 KB ile sınırlı.
- `server/` ve `package.json` dışarıya servis edilmez.

**Bu bir oyun hesabı sistemidir.** Oyuncuların başka yerlerde
kullandıkları şifreyi buraya girmemesi iyi olur; istersen giriş
ekranına bu notu ekleyebiliriz.

---

## 8. Sık karşılaşılan sorunlar

**"veritabani":"kapali"** — `DATABASE_URL` tanımlı değil. Variables
sekmesinden referansı ekle, servis yeniden başlasın.

**`self signed certificate` hatası** — `PGSSLMODE=require` ekle.
Kod zaten Railway dışı bağlantılarda TLS'i açıyor ama zorlamak
istersen bu değişkeni kullan.

**Deploy başarılı ama sayfa boş** — tarayıcı konsoluna bak. Dosya
yolları büyük/küçük harfe duyarlıdır; Windows'ta çalışan bir yol
Linux'ta çalışmayabilir.

**Giriş yapınca ilerleme sıfırlandı** — hesap boşken cihazdaki
ilerleme aktarılır; hesapta zaten kayıt varsa o yüklenir. Misafir
kaydın silinmez, çıkış yapınca geri gelir.

**Railway uyku kipi** — ücretsiz planda servis bir süre istek almazsa
uyur, ilk açılış birkaç saniye sürer. Sağlık kontrolü `/saglik`
adresini kullanır.

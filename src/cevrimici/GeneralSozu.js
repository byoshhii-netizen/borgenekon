/* ============================================================
   GeneralSozu.js — ÜLKENİN YETKİLİ GENERALİ

   Çevrimiçindeki tek yapay kişidir. Yeni gelene işleri öğretir,
   komşularla ilişkiyi, mevkileri anlatır; emir vermez.
   ============================================================ */
import { ULKELER, rutbe, RUTBELER, IKMAL, YETKI } from './Veri.mjs';
const AD = { korhartu: 'General Selahattin Boran', volkarya: 'Mareşal Viktor Drenko', kasraq: 'General Harrak el-Rimali' };
const SELAM = { korhartu: (r, a) => `Hoş geldin ${r} ${a}. Bu sığınak senin de evin. Sor, anlatayım.`, volkarya: (r, a) => `${r} ${a}. Dik dur. Drenova disiplin ister, karşılığını da verir. Ne soracaksın?`, kasraq: (r, a) => `Gel otur ${r} ${a}. Çöl acele edeni sevmez. Neyi merak ediyorsun?` };
const KOMSU = {
  korhartu: 'Kuzeyde Volkarya var: düzenli ordusu, zırhlısı güçlü. Batıda Kasraq: silahı eski, ama insansızları gökten inmez. Sınır kapısını açık bırakan nöbetçi, düşmanı kendi eliyle içeri alır. Kapıyı geç, arkandan kapat.',
  volkarya: 'Güneyde Korhartu oturuyor. İnatçıdırlar, siperde iyi dövüşürler. Batıda Kasraq var, sözlerine güvenme, göklerine bak. İkisi birden gelirse geçidi tut. O kapı düşerse Drenova düşer.',
  kasraq: 'İki komşumuz da bizden zengin. Volkarya tankla, Korhartu sabırla gelir. Bizim gücümüz gökyüzü ve kum. Boğazdaki kapıyı tutarsan ikisi de bir şey yapamaz.'
};
export function KONUSMA(s, m) {
  const r = rutbe(s.ulke, s.rutbe).ad, R = RUTBELER[s.ulke], T = (k) => m.tusAd(k), dolu = s.xp >= rutbe(s.ulke, s.rutbe).xp && rutbe(s.ulke, s.rutbe).xp > 0, ik = IKMAL[s.ulke]; void ik;
  return { ad: AD[s.ulke] ?? 'General', selam: (SELAM[s.ulke] ?? SELAM.korhartu)(r, s.soyad), konular: [
    { k: 'basla', soru: 'Nereden başlayayım?', cevap: `${T('makam')} ile masanı aç, kendine bir görev seç: piyade, sıhhiyeci, hava savunmacı ya da ikmalci. Yukarıda araç parkı var, kamyona bin, hatta git. Silahını cephanelikten alırsın. İkmal deposundan sandık taşırsan ilk puanlarını toplarsın.` },
    { k: 'rutbe', soru: 'Nasıl terfi alırım?', cevap: dolu ? `Çubuğun dolmuş. Üstündeki birinin yanına git, seni o terfi ettirir. Kimse yoksa bekle, gelir.` : `Düşman düşürdükçe, yaralı kaldırdıkça, sandık taşıdıkça çubuğun dolar. Dolunca üst rütbeli biri yanına gelir, sağ tıklar, seni ${R[Math.min(R.length - 1, s.rutbe + 1)].ad} yapar. Rütben yükseldikçe zırh, araç ve kapı açılır.` },
    { k: 'telsiz', soru: 'Telsizi nasıl kullanırım?', cevap: `${T('telsiz')} ile tableti eline al, tıkla. Solda altı haneli frekansı yaz, bağlan. ${T('cvKonus')} tuşunu basılı tutup konuş. Mikrofonun yoksa ${T('cvYazi')} ile yaz, telsiz senin sesinle okur. ${R[YETKI.emir].ad} olunca haritadan emir de verirsin.` },
    { k: 'mevki', soru: 'Haritadaki bayraklar ne?', cevap: s.ulke === 'bagimsiz' ? 'Ülkeler o mevkiler için vuruşur. Sen bağımsızsın, dokunmazsan kimse sana ateş etmez; birini vurursan o ülkenin askeri dört dakika peşine düşer.' : 'Ülkelerin arasında on dört mevki var. İçinde düşmandan kalabalık durursan bayrak bize geçer, askerimiz gelip siperini kazar. Aldığımız yerde doğabilirsin, her on dakikada pay yatar. Gözünü açık tut: kimse sana baskın var demez. Haritada daire yanıp sönüyorsa orada çatışma vardır.' },
    { k: 'hava', soru: 'Füze ve uçak kimin emrinde?', cevap: `Araçlar, helikopter, uçak, SİHA herkesindir, rütben sorulmaz. Yalnız en ağır füzeler üst rütbelerindir, masandaki Kuvvet sayfasında yazar. Telsizden destek istersin, uçağı kendin de kaldırırsın. Üstüne bir şey geliyorsa sığınağa in, orası sağlamdır.` },
    { k: 'yarali', soru: 'Vurulursam ne olur?', cevap: `Düştüğün yerde kalırsın. Görevde sıhhiyeci varsa çağır, gelip seni kaldırır, bir şey kaybetmezsin. Yanındaki asker de kaldırabilir. Kimse yoksa sığınakta uyanırsın, cebinden biraz para eksilir.` },
    { k: 'ev', soru: 'Evim nerede?', cevap: `Lojmanda bir dairen var, haritada işaretli. Dolabında kıyafet, saç, sakal değiştirirsin.` },
    { k: 'para', soru: 'Parayı nasıl kazanırım?', cevap: 'Füze tesisinde iş hiç bitmez: rampaya füze yükle, vurulanı onar, her biri para eder. Sandık taşımak, yaralı kaldırmak, düşman düşürmek de öyle. Maaşın ayrıca yatar.' },
    { k: 'tesis', soru: 'Füze tesisi nasıl işler?', cevap: s.ulke === 'bagimsiz' ? 'Tesisler ülkelerindir, bağımsızın tesisi yok.' : `Haritada işaretli. Holde füze yapılır, depodan arabaya alırsın, iterek rampaya götürür yüklersin. Bunu herkes yapar. Üretimi ${R[YETKI.tesisUret].ad} başlatır, yeni rampayı ${R[YETKI.tesisKur].ad} kurdurur. Hafif füzeyi ${R[YETKI.dolu].ad}, en ağırını ${R[YETKI.poyraz].ad} ateşler. Ödenek kendiliğinden gelir, taşıdığın sandık da ekler.` },
    { k: 'komsu', soru: 'Komşularla aramız nasıl?', cevap: KOMSU[s.ulke] ?? '' },
    { k: 'kapi', soru: 'Kapılar kime açılır?', cevap: `Sınır kapıları bizim askere, karargâhın zırhlı kapısı ${R[4].ad} ve üstüne açılır. Düşman karargâhına girmek istersen kapıyı C4 ya da topla kıracaksın. İçeride kasa var, ama uzun sürer ve herkes duyar.` }
  ] };
}

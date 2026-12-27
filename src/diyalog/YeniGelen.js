/* ============================================================
   YeniGelen.js — GİDENLERİN YERİNE GELENLER

   Radyasyonda ölen geri gelmez. Hava temizlenip cenazeler
   kaldırıldıktan günler sonra çevre köylerden, uzaktaki
   akrabalardan birileri gelir: dükkânı biri açar, boş masaya
   biri atanır. Yeni adı, yeni yüzü vardır; eskisini tanımaz.
   ============================================================ */
const ERKEK = ['İSMAİL', 'KADİR', 'YUSUF', 'HALİL', 'RECEP', 'MEHMET', 'SİNAN', 'FERHAT', 'CELAL', 'TAHSİN', 'MÜMTAZ', 'ZEKİ', 'İLYAS', 'BAHRİ', 'NURİ', 'ŞÜKRÜ', 'VEYSEL', 'HAMDİ', 'KAZIM', 'REMZİ', 'OSMAN', 'ADEM', 'EKREM', 'SAMİ'];
const KADIN = ['ZEYNEP', 'HATİCE', 'GÜLSÜM', 'FADİME', 'MERYEM', 'SEVİM', 'NERMİN', 'ASİYE', 'TÜRKAN', 'EMİNE', 'FİLİZ', 'SONGÜL', 'NURAY', 'AYTEN'];
const SAC = ['#2a1d14', '#3b2a1c', '#4a3524', '#1c1510', '#5a4a3c'], UST = ['#4c5a62', '#6b5b46', '#5b4650', '#46553f', '#6a4a3a', '#4b4f66'];
const MESLEK = new Set(['KASİYER', 'BAKKAL', 'FIRINCI', 'KASAP', 'ECZACI', 'BERBER', 'TERZİ', 'MANAV', 'KIRTASİYECİ', 'ÇAYCI', 'KAHVECİ', 'BÜFECİ', 'PAZARCI', 'ŞOFÖR', 'ÇOBAN', 'MUHTAR', 'HEMŞİRE', 'RADYOCU', 'ÖĞRETMEN']);

/** @param {object} e ölen kişinin kartı  @param {number} t tohum */
export function yeniGelen(e, t, dukkan = false, resmi = false) {
  const kadin = !!e.gor?.kadin || e.tur === 'kadin', L = kadin ? KADIN : ERKEK, ilk = L[(t * 5 + 3) % L.length], soz = e.ad.split(' '), unvan = soz.find((s) => MESLEK.has(s)) ?? null, ad = unvan ? (unvan === 'ÖĞRETMEN' ? `${ilk} ÖĞRETMEN` : `${unvan} ${ilk}`) : resmi ? `${soz.slice(0, -1).join(' ')} ${ilk}`.trim() : ilk, kisa = ilk[0] + ilk.slice(1).toLocaleLowerCase('tr-TR');
  const gor = { ...e.gor, sac: SAC[t % SAC.length], ust: resmi || e.gor?.baslik === 'onlukkep' ? e.gor?.ust : UST[(t * 3) % UST.length], biyik: !kadin && t % 3 === 0, yasli: t % 4 === 0, gozluk: t % 5 === 0 }, k = `${e.k}-y${t % 97}`, tur = e.tur === 'cocuk' ? 'genc' : e.tur;
  const ortak = { ...e, k, ad, tur, gor, svg: undefined, perde: kadin ? 1.12 + (t % 5) * 0.03 : 0.78 + (t % 6) * 0.04, ortam: undefined };
  if (resmi) return { ...ortak,
    tanis: ['Başkanım. Daha dün geldim, masaya yeni oturdum.', `${kisa} ben. Benden öncekini tanımıyordum. Çekmecede gözlüğü duruyor, atamadım.`, { s: [['Kolay gelsin, zor iş.', ['Sağ olun. Alışırım.'], { yakin: 1 }], ['Eşyalarını ailesine yollatırım.', ['İyi olur Başkanım. Ben toplarım, siz birini gönderin yeter.'], { yakin: 2 }]] }],
    selam: { sabah: ['Günaydın Başkanım.'], gun: ['Buyurun Başkanım.', 'Hoş geldiniz. Dosyalara bakıyordum.'], aksam: ['Daha buradayım Başkanım, bitmedi iş.'], gece: ['Uyuyamadım, geldim çalışıyorum.'] },
    konular: [{ k: 'nasil', s: 'Alışabildin mi?', a: ['Yavaş yavaş. Her kâğıtta onun el yazısı var.', 'Bazen telefon ediyorlar, onu soruyorlar. Ne diyeceğimi bilemiyorum.'], y: ['Oluyor Başkanım, düzene girdi.', 'Bugün telefon az çaldı.'] }],
    veda: ['Sağ olun Başkanım.', 'Buradayım ben.'] };
  if (dukkan) return { ...ortak,
    tanis: ['Hoş geldiniz.', `${kisa} ben. Dükkân amcamındı, kapalı kalmasın dedik. Üç gün temizlik yaptım.`, { s: [['Başın sağ olsun.', ['Sağ olun. Dostlar sağ olsun.'], { yakin: 2 }], ['İyi yapmışsın açmakla.', ['İnsanlar bir şey soruyor kapıdan, ayıp oluyordu.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın. Yeni açtım daha.'], gun: ['Buyurun, hoş geldiniz.', 'Hoş geldiniz Başkanım.'], aksam: ['İyi akşamlar. Birazdan kapatacağım.'], gece: ['Kapalıyız ama buyurun.'] },
    konular: [
      { k: 'nereden', s: 'Nereden geldin?', a: ['Yukarı köyden. Rüzgâr bize hiç uğramadı, şansımıza.', 'Annem istemedi gelmemi. Haklıydı da, dükkân bekliyordu işte.'], y: ['Annem her akşam arıyor hâlâ.'] },
      { k: 'defter', s: 'Eski müşteriler geliyor mu?', a: ['Kalan geliyor. Defterde yirmi isim vardı, sekizine çizgi çektim.', 'Borçlarını sildim onların.'], y: ['Yeni gelenler var, onları yazmaya başladım.'] }
    ],
    veda: ['Yine bekleriz.', 'Kolay gelsin.'] };
  return { ...ortak,
    tanis: ['Merhaba. Buralı mısınız?', `${kisa} ben. Yeni taşındık, ev boştu. Kimindi diye sormadım.`, { s: [['Bir şeye ihtiyacınız var mı?', ['Soba lazımdı, komşu verdi. Sağ olun.'], { yakin: 1 }], ['Korkmadınız mı gelmeye?', ['Korktuk. Ama köyde de iş yoktu.'], { yakin: 1 }]] }],
    selam: { sabah: ['Günaydın.'], gun: ['Merhaba Başkanım.', 'İyi günler.'], aksam: ['İyi akşamlar. Hava güzel bu akşam.'], gece: ['Siz de mi uyuyamadınız?'] },
    konular: [
      { k: 'su', s: 'Su, elektrik tamam mı?', a: ['Suyu iki gün akıttık, öyle içtik. Elektrik gidip geliyor.'], y: ['Su düzeldi. Elektrik yine gitti dün.'] },
      { k: 'mezar', s: 'Mezarlığa çiçek koymuşlar.', a: ['Çocuklar koymuş. Hiçbirini tanımıyorlar, yine de götürmüşler.'], y: ['Bugün yine götürdüler.'] }
    ],
    veda: ['Görüşürüz.', 'Kendinize iyi bakın.'] };
}

/* ============================================================
   Veri.mjs — ÇEVRİMİÇİ KURALLARIN TEK KAYNAĞI

   Hem sunucu (server/cevrimici) hem tarayıcı aynı dosyayı okur:
   ülkeler, rütbeler, silahlar, eşyalar, yetki bölgeleri, ikili
   ileti biçimi. Bir kural değişecekse yalnız burada değişir.
   ============================================================ */
export const SURUM = 3;
export { BOLGELER, BOLGE_KOMSU, EV_AGZI, NOBET, BOLGE_YOL, NPC_NO, NPC_ULKE, npcUlke, npcGorunum, NPC_SILAH } from './Bolgeler.mjs';
export const ULKELER = {
  korhartu: { ad: 'Korhartu', kisa: 'KRH', renk: '#a51820', renk2: '#e9c46a', not: 'Köy, kasaba ve hudut hattı. Düzenli ordu, sağlam sığınaklar.', dogus: [[0, 14], [-1.5, 16], [1.5, 16], [0, 18]], merkez: [0, 60], telsiz: 'ASKERÎ EL TELSİZİ PRC-K', dil: 'tr' },
  volkarya: { ad: 'Volkarya', kisa: 'VLK', renk: '#1b3a4b', renk2: '#d9691e', not: 'Drenova şehri. Zırhlı birlikler, ağır topçu, taş binalar.', dogus: [[0, 14], [-1.5, 16], [1.5, 16], [0, 18]], merkez: [0, -1090], telsiz: 'VK-R3 BLOK TELSİZ', dil: 'tr' },
  kasraq: { ad: 'Kasraq', kisa: 'KSR', renk: '#1c1c1a', renk2: '#d8c48a', not: 'Rimal şehri. Çöl, tüneller, kamyonetler ve gökyüzündeki insansızlar.', dogus: [[0, 14], [-1.5, 16], [1.5, 16], [0, 18]], merkez: [-1240, -1220], telsiz: 'ÇÖL TELSİZİ (ELDEN DÜŞME)', dil: 'tr' },
  bagimsiz: { ad: 'Bağımsız', kisa: 'BĞM', renk: '#59564c', renk2: '#cfc9b6', not: 'Ülken yok, kulüben var. Bir AK, birkaç sigara, hurda bir araba, tuşlu bir telefon.', dogus: [[-216, 303]], merkez: [-216, 298], telsiz: 'TUŞLU TELEFON', dil: 'tr' }
};
export const SAVASAN = ['korhartu', 'volkarya', 'kasraq'];

/** Rütbeler: ad, dolması gereken çubuk (xp), saatlik maaş, yetki. */
const R = (L) => L.map(([ad, xp, maas], i) => ({ ad, xp, maas, yetki: i }));
export const RUTBELER = {
  korhartu: R([['Er', 300, 250], ['Onbaşı', 600, 320], ['Çavuş', 1000, 400], ['Üstçavuş', 1600, 500], ['Asteğmen', 2400, 620], ['Teğmen', 3400, 760], ['Üsteğmen', 4600, 920], ['Yüzbaşı', 6200, 1100], ['Binbaşı', 8400, 1350], ['Albay', 12000, 1700], ['General', 0, 2400]]),
  volkarya: R([['Nefer', 300, 250], ['Kıdemli Nefer', 600, 320], ['Manga Başı', 1000, 400], ['Başçavuş', 1600, 500], ['Subay Adayı', 2400, 620], ['Leytnant', 3400, 760], ['Üst Leytnant', 4600, 920], ['Kapitan', 6200, 1100], ['Mayor', 8400, 1350], ['Polkovnik', 12000, 1700], ['Mareşal', 0, 2400]]),
  kasraq: R([['Milis', 300, 220], ['Kıdemli Milis', 600, 290], ['Onluk Başı', 1000, 370], ['Yüzlük Başı', 1600, 470], ['Muhafız', 2400, 590], ['Muhafız Başı', 3400, 730], ['Reis', 4600, 900], ['Kum Reisi', 6200, 1080], ['Vaha Emiri', 8400, 1320], ['Konsey Üyesi', 12000, 1650], ['General', 0, 2400]]),
  bagimsiz: R([['Serseri', 400, 0], ['Avcı', 900, 0], ['Kaçakçı', 1800, 0], ['Paralı Asker', 3600, 0], ['Çöl Kurdu', 7000, 0], ['Efsane', 0, 0]])
};
export const rutbe = (ulke, no) => { const L = RUTBELER[ulke] ?? RUTBELER.bagimsiz; return L[Math.max(0, Math.min(L.length - 1, no | 0))]; };

/** Silahlar: hasar, dakikada atış, menzil, fiyat (0 = bedava verilir), rütbe */
export const SILAH = {
  el: { d: 14, h: 100, m: 2.4 }, bicak: { d: 60, h: 90, m: 2.8, f: 0 }, glock19: { d: 24, h: 420, m: 60, f: 600 }, magnum: { d: 58, h: 150, m: 80, f: 2200 },
  m416: { d: 29, h: 760, m: 260, f: 4800 }, mpt76: { d: 40, h: 620, m: 320, f: 5600 }, akm: { d: 36, h: 600, m: 240, f: 0 }, aug: { d: 30, h: 700, m: 260, f: 5200 }, g3a7: { d: 42, h: 560, m: 320, f: 5400 }, scarH: { d: 43, h: 560, m: 320, f: 7200 },
  sar109t: { d: 22, h: 860, m: 110, f: 2600 }, mp5: { d: 21, h: 820, m: 120, f: 2900 }, vektor: { d: 21, h: 1100, m: 110, f: 4200 }, pompali: { d: 88, h: 75, m: 34, f: 2400 },
  m249: { d: 29, h: 820, m: 320, f: 11000 }, pkm: { d: 38, h: 700, m: 360, f: 11500 }, knt76: { d: 72, h: 260, m: 560, f: 12500 }, m24: { d: 98, h: 50, m: 700, f: 9800 }, barrett: { d: 145, h: 60, m: 900, f: 26000 },
  revolver: { d: 62, h: 160, m: 90, f: 0 }, rpg7: { d: 0, h: 20, m: 420, f: 9500 }, sapan: { d: 0, h: 12, m: 420, f: 26000 },
  vk9: { d: 31, h: 720, m: 260, f: 4800, u: 'volkarya' }, vks: { d: 68, h: 260, m: 560, f: 9600, u: 'volkarya' }, kas47: { d: 36, h: 580, m: 240, f: 0, u: 'kasraq' }, kasr: { d: 35, h: 650, m: 300, f: 7800, u: 'kasraq' },
  vk3: { d: 28, h: 760, m: 150, f: 5200, u: 'volkarya' }, vk60: { d: 38, h: 600, m: 340, f: 11200, u: 'volkarya' }, kasdrg: { d: 66, h: 240, m: 520, f: 9200, u: 'kasraq' }
};
export const SILAH_NO = Object.keys(SILAH);
export const BOLGE_CARPAN = { kafa: 2.6, govde: 1, kol: 0.75, bacak: 0.7 };
/** Ülkenin askere verdiği ilk takım. */
export const ILK_TAKIM = {
  korhartu: { silah: ['mpt76', 'glock19', 'bicak'], esya: { telsiz: 1, sigara: 6, sargi: 2, su: 1, ekmek: 2 } }, volkarya: { silah: ['vk9', 'glock19', 'bicak'], esya: { telsiz: 1, sigara: 4, sargi: 2, su: 1, ekmek: 2 } }, kasraq: { silah: ['kas47', 'bicak'], esya: { telsiz: 1, sigara: 8, sargi: 2, su: 1, ekmek: 2 } }, bagimsiz: { silah: ['akm', 'bicak'], esya: { telefon: 1, sigara: 4, su: 1, ekmek: 1 } }
};
export const ESYA = {
  ekmek: { ad: 'Ekmek', f: 40, tok: 28, sure: 3 }, konserve: { ad: 'Konserve', f: 90, tok: 48, sure: 4 }, su: { ad: 'Su', f: 25, su: 40, sure: 2 }, cay: { ad: 'Çay', f: 15, su: 18, tok: 2, sure: 4 }, sigara: { ad: 'Sigara', f: 12, sure: 0 }, sargi: { ad: 'Sargı bezi', f: 120, can: 35, sure: 4 }, telsiz: { ad: 'Telsiz', f: 900 }, telefon: { ad: 'Tuşlu telefon', f: 300 }, mayin: { ad: 'Tanksavar mayın', f: 700 }, mayinp: { ad: 'Piyade mayını', f: 320 }, c4: { ad: 'C4', f: 1600 }, anahtar: { ad: 'Araba anahtarı', f: 0 }
};

/* ------------------------------------------------------------
   Yetki bölgeleri: zırhlı kapılar. r: en düşük rütbe
   ------------------------------------------------------------ */
export const KAPILAR = [
  { id: 'krh-kapi', ulke: 'korhartu', ad: 'Korhartu Hudut Kapısı', x: 0, z: 0, aci: 0, g: 13, r: 0, tur: 'sinir', can: 6000 },
  { id: 'krh-bati', ulke: 'korhartu', ad: 'Batı Kapısı', x: -58, z: 0, aci: 0, g: 8, r: 0, tur: 'sinir', can: 6000 },
  { id: 'krh-dogu', ulke: 'korhartu', ad: 'Doğu Kapısı', x: 58, z: 0, aci: 0, g: 8, r: 0, tur: 'sinir', can: 6000 },
  { id: 'krh-ucbati', ulke: 'korhartu', ad: 'Uç Batı Kapısı', x: -124, z: 0, aci: 0, g: 9, r: 0, tur: 'sinir', can: 6000 },
  { id: 'krh-ucdogu', ulke: 'korhartu', ad: 'Uç Doğu Kapısı', x: 124, z: 0, aci: 0, g: 9, r: 0, tur: 'sinir', can: 6000 },
  { id: 'vlk-kapi', ulke: 'volkarya', ad: 'Volkarya Sınır Kapısı', x: -2, z: -928, aci: 0, g: 13, r: 0, tur: 'sinir', can: 6000 },
  { id: 'ksr-kapi', ulke: 'kasraq', ad: 'Kasraq Sınır Kapısı', x: -930, z: -1091, aci: 1.5708, g: 11, r: 0, tur: 'sinir', can: 6000 },
  { id: 'krh-harekat', ulke: 'korhartu', ad: 'Harekât Karargâhı', x: -110, z: 145, aci: 0, g: 4.4, r: 0, tur: 'tesis', can: 9000 },
  { id: 'vlk-harekat', ulke: 'volkarya', ad: 'Volkarya Genelkurmayı', x: 94, z: -1165, aci: 0, g: 4.4, r: 0, tur: 'tesis', can: 9000 },
  { id: 'ksr-harekat', ulke: 'kasraq', ad: 'Konsey Kalesi', x: -1180, z: -1114, aci: 0, g: 4.4, r: 0, tur: 'tesis', can: 9000 }
];
/** Araç, uçak, helikopter, silah: herkese açık. Rütbe yalnız bir şehri yerle bir eden füzelerde aranır. */
export const YETKI = { cip: 0, siha: 0, tb2: 0, zirhli: 0, heli: 0, ucak: 0, fuzearac: 0, pilot: 0, kizilelma: 0, dolu: 0, gokboru: 0, sahbaz: 0, alaz: 0, kesisleme: 0, zelzele: 4, tulpar: 6, tufan: 9, emir: 0, fuze: 0, samyeli: 0, poyraz: 7, tesisUret: 0, tesisKur: 0, tesisUzak: 4 };
export const yetkiVar = (k, ulke, r) => (YETKI[k] ?? 0) <= (ulke === 'bagimsiz' ? r * 2 : r);
/** Telsizden istenen destek: bekleme (sn) */
export const DESTEK = { fuze: { ad: 'Füze', bek: 90 }, heli: { ad: 'Helikopter', bek: 120 }, ucak: { ad: 'Uçak', bek: 150 } };
export const EMIR = { gel: 'Yanıma gelin', git: 'Buraya gidin', savun: 'Burayı savunun', saldir: 'Buraya saldırın', cekil: 'Buraya çekilin' };
/** Üç ülkenin parkları: araçlar baştan oradadır, binen sürer; rütbe sorulmaz. */
/** Sürücüden başka kaç kişi biner */
export const ARAC_KAP = { araba: 3, kamyonet: 4, cip: 5, pikapbos: 5, pikap: 2, kamyon: 9, tir: 17, tulgar: 9, kalkan: 4, gokperde: 2, yildiran: 2, saganak: 2, diken: 9, rys: 7, samum: 5, bozok: 7, medved: 7, bizon: 9, akrep: 9, balyoz: 5, molot: 5, yagmur: 2, los: 9, deve: 9 };
export const ARAC_CAN = { araba: 300, kamyonet: 340, cip: 420, pikapbos: 360, pikap: 420, kamyon: 700, tir: 900, tulgar: 1700, kalkan: 2600, gokperde: 900, yildiran: 900, saganak: 900, diken: 1100, rys: 900, samum: 640, bozok: 1900, medved: 1800, bizon: 1500, akrep: 1050, balyoz: 1900, molot: 1800, yagmur: 380, los: 720, deve: 600 };
const P_ = (ulke, L) => L.map(([k, x, z, yaw = 0]) => ({ k, x, z, yaw, ulke }));
export const PARK = [
  ...P_('korhartu', [['kalkan', -57, 84], ['kalkan', -51.6, 84], ['tir', -45.6, 79], ['kamyon', -39.4, 84.5], ['kamyon', -35, 84.5], ['cip', -30.8, 85.5], ['cip', -27.6, 85.5], ['araba', -21.6, 84.8], ['gokperde', -82, 90], ['yildiran', -76, 90], ['saganak', -70, 90.6], ['tulgar', -63.6, 90.4], ['tulgar', -63.6, 79.6]].map(([k, x, z]) => [k, x, z, 3.1416])),
  ...P_('volkarya', [...['medved', 'kalkan', 'kalkan', 'bizon', 'molot', 'araba', 'bizon', 'rys', 'rys'].map((k, i) => [k, -34 + (i - 4) * 5.66, -1279]), ...[0, 1].map((i) => ['tir', -142.7 + i * 4.6, -1178]), ...[0, 1, 2].map((i) => ['los', -141.5 + i * 5, -1142])]),
  ...P_('kasraq', [...[0, 1, 2, 3, 4, 5].map((i) => [['pikap', 'samum', 'yagmur', 'pikap', 'samum', 'pikap'][i], -1390 + (i % 3) * 5.2, -1196 + (i > 2 ? 9 : 0)]), ...[0, 1, 2].map((i) => [i === 1 ? 'deve' : 'pikapbos', -1390 + i * 5.2, -1176]), ['akrep', -1372, -1194], ['akrep', -1372, -1180]]),
  ...P_('bagimsiz', [['araba', -202, 308, 1.57], ['kamyonet', -202, 313, 1.57]])
];
/** Başkasının uçurduğu hava aracı: ARAC iletisinde kimlik = bu + oyuncu no */
export const UCUS_NO = 60000;
/** Araçların çıktığı garajlar. */
export const ARACLAR = {
  araba: { ad: 'Hurda araba', f: 0 }, cip: { ad: 'Cip', f: 6000 }, pikapbos: { ad: 'Kamyonet', f: 4500 }, pikap: { ad: 'Uçaksavarlı kamyonet', f: 14000 }, kamyon: { ad: 'Askerî kamyon', f: 9000 }, tulgar: { ad: 'Tulgar 8x8', f: 34000 }, kalkan: { ad: 'Tank', f: 60000 }
};

/* ------------------------------------------------------------
   Görünüm: karakter yaratma seçenekleri
   ------------------------------------------------------------ */
export const GORUNUM = {
  ten: ['#e0b592', '#cfa07a', '#b98d6b', '#a67a59', '#8f6748', '#7a5233', '#5f3f28'], goz: ['Kahve', 'Ela', 'Mavi', 'Yeşil'], gozRenk: ['#4a2c17', '#7a6a34', '#7f9bb0', '#5f8a4c'],
  sacRenk: ['#120d0a', '#2b1d12', '#4a2f18', '#7a5228', '#b08a4a', '#8a3a1c', '#8d8780', '#dcd6ca'], sac: ['Kazınmış', 'Kısa', 'Topuz', 'Uzun'], kil: ['Tıraşlı', 'Bıyık', 'Dolu sakal', 'Kısa sakal', 'Kirli sakal', 'Uzun sakal'],
  yuz: ['Köşeli', 'İnce', 'Yuvarlak', 'Uzun', 'Sert', 'Yaşlı'], ustRenk: ['#59633f', '#4a5a64', '#8b7a57', '#2e2c27', '#6d6256', '#3f5a6b', '#7a4a38', '#d8d0bc', '#51503c', '#6a4a52'], altRenk: ['#464f32', '#36444d', '#5a5340', '#23221f', '#3a3630', '#2f3540', '#4b4a3a', '#7d7050']
};
/** Kıyafetler: sivil herkese, askerî ülkesine ve rütbesine göre. */
export const KIYAFET = {
  sivil: { ad: 'Mont', kalip: 'sivil' }, yelekli: { ad: 'Yelek', kalip: 'sivilYelek' }, entari: { ad: 'Entari', kalip: 'sivilEntari' }, pardosu: { ad: 'Pardösü', kalip: 'sivilKadin' },
  gunluk: { ad: 'Günlük üniforma', kalip: 'hafif', asker: 1, r: 0 }, hucum: { ad: 'Hücum yeleği', kalip: 'hucum', asker: 1, r: 0 }, zirh: { ad: 'Plaka taşıyıcı', kalip: 'zirh', asker: 1, r: 0 }, agir: { ad: 'Ağır zırh', kalip: 'agir', asker: 1, r: 0 }
};
export const BASLIK = { yok: { ad: 'Yok' }, kasket: { ad: 'Kasket' }, bere: { ad: 'Yün bere' }, 'poşu': { ad: 'Poşu' }, takke: { ad: 'Takke' }, basortu: { ad: 'Örtü' }, askerBere: { ad: 'Bere', asker: 1, r: 0 }, bonnie: { ad: 'Arazi şapkası', asker: 1, r: 0 }, kask: { ad: 'Miğfer', asker: 1, r: 0 } };
export const AKSESUAR = { gozluk: 'Gözlük', maske: 'Kar maskesi', atki: 'Atkı' };
const sinir = (v, n) => Math.max(0, Math.min(n - 1, v | 0));
/** Gelen görünümü temizler: yalnız bilinen değerler kalır. */
export function gorunumDuzelt(g = {}, ulke = 'bagimsiz', rtb = 0) {
  const G = GORUNUM, kadin = !!g.kadin, k = KIYAFET[g.kiyafet], b = BASLIK[g.baslik], ok = (q) => q && (!q.asker || (ulke !== 'bagimsiz' && rtb >= (q.r ?? 0)));
  if (kadin && !(g.sac >= 2)) g = { ...g, sac: 3 };
  return { kadin, ten: sinir(g.ten, G.ten.length), goz: sinir(g.goz, G.goz.length), sacRenk: sinir(g.sacRenk, G.sacRenk.length), sac: sinir(g.sac, G.sac.length), kil: kadin ? 0 : sinir(g.kil, G.kil.length), yuz: sinir(g.yuz, G.yuz.length), boy: Math.max(0.93, Math.min(1.07, Number(g.boy) || 1)), ses: Math.max(0.7, Math.min(1.35, Number(g.ses) || (kadin ? 1.18 : 0.95))), ust: sinir(g.ust, G.ustRenk.length), alt: sinir(g.alt, G.altRenk.length), kiyafet: ok(k) ? g.kiyafet : 'sivil', baslik: ok(b) ? g.baslik : 'yok', aks: Array.isArray(g.aks) ? g.aks.filter((a) => AKSESUAR[a]).slice(0, 3) : [] };
}

/* ------------------------------------------------------------
   İkili ileti: konum 13 bayt
   ------------------------------------------------------------ */
export const ILETI = { DURUM: 1, TOPLU: 2, SES: 3, PING: 4, PONG: 5, ARAC: 6 };
export const BAYRAK = { kos: 1, egil: 2, yat: 4, nisan: 8, ates: 16, konus: 32, telsiz: 64, sigara: 128, arac: 256, olu: 512, sargi: 1024, icecek: 2048, silahsiz: 4096, selam: 8192, bagdas: 16384, sinav: 32768, /* ikisi bir arada olmaz: saate bakmak */ saat: 40960 };
/* dünya ortalanır: x -1677..437, y ±655, z -1553..561 */ const OX = -620, OZ = -496, KX = 31, KY = 50;
const s16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v)));
export function durumYaz(dv, o, q) { dv.setInt16(o, s16((q.x - OX) * KX), true); dv.setInt16(o + 2, s16(q.y * KY), true); dv.setInt16(o + 4, s16((q.z - OZ) * KX), true); dv.setUint16(o + 6, Math.round((((q.yaw % 6.283185) + 6.283185) % 6.283185) / 6.283185 * 65535), true); dv.setInt8(o + 8, Math.max(-127, Math.min(127, Math.round(q.pitch / 1.6 * 127)))); dv.setUint16(o + 9, q.f, true); dv.setUint8(o + 11, q.s); return o + 12; }
export function durumOku(dv, o, q = {}) { q.x = dv.getInt16(o, true) / KX + OX; q.y = dv.getInt16(o + 2, true) / KY; q.z = dv.getInt16(o + 4, true) / KX + OZ; q.yaw = dv.getUint16(o + 6, true) / 65535 * 6.283185; q.pitch = dv.getInt8(o + 8) / 127 * 1.6; q.f = dv.getUint16(o + 9, true); q.s = dv.getUint8(o + 11); return q; }
export const DURUM_BOY = 12;

/** Telsiz: altı haneli frekans. */
export const frekansGecerli = (f) => /^\d{6}$/.test(String(f));
/** Mikrofon en çok bu kadar uzaktan duyulur (m); yaklaştıkça açılır. */
export const YAKIN_SES = 72, YAZI_MENZIL = 45;
/** Konuşanın u metre öteden sesi: [kazanç, üst kesim Hz]. İki metreye kadar tam, sonra hava tizini yer. */
export const sesUzakligi = (u) => { const k = Math.max(0, 1 - u / YAKIN_SES), g = (u < 2 ? 1 : 1 / (1 + ((u - 2) / 7) ** 1.25)) * Math.min(1, k * 2.4); return [g, 700 + 15300 * Math.exp(-u / 17)]; };
export const FREKANS_ILK = { korhartu: '100100', volkarya: '200200', kasraq: '300300', bagimsiz: '000000' };

/** Araç durumu: 15 bayt */
export const ARAC_BOY = 15;
export function aracYaz(dv, o, id, q) { dv.setUint16(o, id, true); dv.setInt16(o + 2, s16((q.x - OX) * KX), true); dv.setInt16(o + 4, s16(q.y * KY), true); dv.setInt16(o + 6, s16((q.z - OZ) * KX), true); dv.setUint16(o + 8, Math.round((((q.yaw % 6.283185) + 6.283185) % 6.283185) / 6.283185 * 65535), true); dv.setInt8(o + 10, Math.max(-127, Math.min(127, q.egim * 100))); dv.setInt8(o + 11, Math.max(-127, Math.min(127, q.yatis * 100))); dv.setInt8(o + 12, Math.max(-127, Math.min(127, q.v * 3))); dv.setInt16(o + 13, Math.round(((q.kule ?? 0) % 6.283185) * 5000), true); return o + 15; }
export function aracOku(dv, o, q = {}) { q.id = dv.getUint16(o, true); q.x = dv.getInt16(o + 2, true) / KX + OX; q.y = dv.getInt16(o + 4, true) / KY; q.z = dv.getInt16(o + 6, true) / KX + OZ; q.yaw = dv.getUint16(o + 8, true) / 65535 * 6.283185; q.egim = dv.getInt8(o + 10) / 100; q.yatis = dv.getInt8(o + 11) / 100; q.v = dv.getInt8(o + 12) / 3; q.kule = dv.getInt16(o + 13, true) / 5000; return q; }
/** Hava akınları: türü, canı, hızı, ödülü */
export const HAVA = { cerad: { ad: 'Cerad sürüsü', can: 60, sure: 30, n: [4, 8], para: 350, xp: 40, R: 7, h: 62, y: 34 }, baz: { ad: 'Baz insansızı', can: 760, sure: 46, n: [1, 1], para: 3200, xp: 260, R: 9, h: 80, y: 105 }, ucak: { ad: 'Taarruz uçağı', can: 520, sure: 22, n: [1, 3], para: 2600, xp: 220, R: 9, h: 78, y: 70 }, heli: { ad: 'Taarruz helikopteri', can: 640, sure: 44, n: [1, 2], para: 2400, xp: 210, R: 7, h: 60, y: 40 }, fuze: { ad: 'Balistik füze', can: 240, sure: 26, n: [1, 3], para: 2900, xp: 240, R: 11, h: 96, y: 220 } };
/** Akındaki i. aracın t (0-1) anındaki yeri: her tarayıcı aynı hesabı yapar. */
export function havaYeri(a, i, t, o = {}) {
  const n = a.n, k = i - (n - 1) / 2, H = a.H[i % a.H.length], dx = H[0] - a.P[0], dz = H[1] - a.P[1], L = Math.hypot(dx, dz) || 1, yx = -dz / L, yz = dx / L, T = HAVA[a.tur]; let u = Math.max(0, Math.min(1, t));
  if (a.tur === 'fuze') { o.x = a.P[0] + dx * u + yx * k * 26 * (1 - u); o.z = a.P[1] + dz * u + yz * k * 26 * (1 - u); o.y = H[2] + Math.sin(Math.PI * Math.min(1, u * 0.985 + 0.015)) * T.y * 1.5; }
  else if (a.tur === 'cerad') { const s = Math.sin(u * 19 + i * 1.7) * 16 * (1 - u); o.x = a.P[0] + dx * u + yx * (k * 13 * (1 - u) + s); o.z = a.P[1] + dz * u + yz * (k * 13 * (1 - u) + s); o.y = H[2] + (u > 0.93 ? T.y * (1 - u) / 0.07 : T.y + Math.sin(u * 23 + i) * 3); }
  else if (a.tur === 'heli') { const g = Math.min(1, u / 0.42), d = u > 0.8 ? (u - 0.8) / 0.2 : 0; o.x = a.P[0] + dx * (g * 0.86 - d * 0.86) + yx * (k * 30 + Math.sin(u * 14 + i) * 9 * (g >= 1 ? 1 : 0)); o.z = a.P[1] + dz * (g * 0.86 - d * 0.86) + yz * (k * 30 + Math.sin(u * 14 + i) * 9 * (g >= 1 ? 1 : 0)); o.y = H[2] + T.y; }
  else { const w = u * 1.9; o.x = a.P[0] + dx * w + yx * k * 34; o.z = a.P[1] + dz * w + yz * k * 34; o.y = H[2] + T.y + Math.abs(w - 1) * 46; }
  return o;
}
/** Vuruşun yapıldığı an (0-1). */
export const havaVurus = (tur) => (tur === 'ucak' ? 0.526 : tur === 'baz' ? 0.526 : tur === 'heli' ? 0.6 : 1);
export const MESLEK = { asker: { ad: 'Piyade', not: 'Cephede savaşır.' }, sihhiye: { ad: 'Sıhhiyeci', not: 'Düşenleri kaldırır, çağrılara koşar. Her kurtarış para ve çubuk kazandırır.' }, hava: { ad: 'Hava savunmacı', not: 'Gökten gelene karşı durur, düşürdüğünden bir buçuk kat kazanır.' }, ikmal: { ad: 'İkmalci', not: 'Depodan hatta sandık taşır.' } };
/** İkmal işi: alınacak ve bırakılacak yerler. */
export const IKMAL = { korhartu: [[-92, 84], [14, 12]], volkarya: [[-146, -1034], [14, -950]], kasraq: [[-1218, -1288], [-950, -1082]], bagimsiz: [[-228, 304], [-150, 60]] };

/* ------------------------------------------------------------
   Lojman: her ülkenin askerî evi. Kapıdan giren kendi dairesine çıkar.
   ------------------------------------------------------------ */
export const LOJMAN = { korhartu: [-50, 78, 0], volkarya: [-124, -1054, 0], kasraq: [-1262, -1288, 0], bagimsiz: [-216, 298, 0] };
/** Büyük sığınakların yer üstü ağızları: [x, z, yön]. Salon ilk ağzın altındadır. */
export const SIGINAK_AGZI = { korhartu: [[86, 80, 0], [34, 116, 0]], volkarya: [[-40, -1132, 0], [42, -1152, 0]], kasraq: [[-1322, -1186, 0], [-1354, -1158, 0]] };
export const GARAJ = { korhartu: [-74, 97, 3.1416], volkarya: [-108, -1026, 0], kasraq: [-1242, -1260, 0], bagimsiz: [-202, 306, 0] };
/** Atış alanları: [x, z, yön] */
export const ATIS_ALANI = { korhartu: [-204, 101, 0], volkarya: [194, -1148, 0], kasraq: [-1322, -1260, 0] };

/* ------------------------------------------------------------
   Füze tesisi: her ülkenin bir tane. Ödenek, depo, üretim ve
   rampalar sunucudadır (server/cevrimici/tesis.js).
   ------------------------------------------------------------ */
/** Yer: orta nokta, yön. Kapı yerel batıda. */
export const TESIS = { korhartu: { ad: 'Kartal Yuvası Füze Tesisi', x: 114.5, z: 72, aci: 0 }, volkarya: { ad: 'Şahinkaya Füze Tesisi', x: -202, z: -1310, aci: 3.14159265 }, kasraq: { ad: 'Kum Fırtınası Füze Tesisi', x: -1096, z: -1274, aci: 0 } };
export const TESIS_BOY = { g: 46, d: 58 };
/** Rampa yerleri (yerel): burun −z'ye bakar */
export const TESIS_RAMPA = [[-14.5, 7], [0, 7], [14.5, 7], [-14.5, 21.5], [0, 21.5], [14.5, 21.5]];
export const TESIS_AYAR = { kasa: 24000, kasaEn: 80000, dakika: 1500, depo: 8, sira: 6, rampaFiyat: 12000, rampaSn: 30, yukleSn: 14, kalkisSn: 9, can: 1400 };
/** f: ödenekten çıkan, sn: üretim, R/h: patlama, n: başlık sayısı, yay: dağılma, T: uçuş biçimi */
export const TESIS_FUZE = {
  dolu: { ad: 'DOLU', not: 'On iki roket, geniş alan', f: 900, sn: 25, R: 7, h: 130, n: 12, yay: 15, menzil: 610, T: 'roket' },
  sahbaz: { ad: 'ŞAHBAZ', not: 'İsabetli, küçük alan', f: 1500, sn: 35, R: 10, h: 260, n: 1, yay: 0, menzil: 1350, T: 'roket' },
  alaz: { ad: 'ALAZ', not: 'Düştüğü yeri yakar', f: 2300, sn: 45, R: 14, h: 220, n: 1, yay: 0, yangin: 14, menzil: 1450, T: 'balistik' },
  samyeli: { ad: 'SAMYELİ', not: 'Tepede açılır, dokuz parça yağar', f: 2600, sn: 50, R: 8, h: 170, n: 9, yay: 24, menzil: 1550, T: 'balistik', yeni: true },
  kesisleme: { ad: 'KEŞİŞLEME', not: 'Yere yakın uçar, tam isabet', f: 2800, sn: 55, R: 12, h: 320, n: 1, yay: 0, menzil: 2500, T: 'seyir' },
  zelzele: { ad: 'ZELZELE', not: 'Toprağı deler, kapı ve beton kırar', f: 3600, sn: 65, R: 11, h: 420, n: 1, yay: 0, menzil: 2500, T: 'balistik', delici: true },
  tulpar: { ad: 'TULPAR', not: 'Uzun menzil, büyük patlama', f: 5800, sn: 85, R: 25, h: 420, n: 1, yay: 0, menzil: 2700, T: 'balistik' },
  poyraz: { ad: 'POYRAZ', not: 'En ağırı, üç başlık yan yana iner', f: 9000, sn: 110, R: 20, h: 440, n: 3, yay: 30, menzil: 2900, T: 'balistik', yeni: true }
};
/** Kim ne yapar? Atışta rütbe, füzenin kendi yetkisidir; üretimde ondan üç basamak aşağısı. */
export const tesisUretR = (k) => Math.max(YETKI.tesisUret, (YETKI[k] ?? 0) - 3);
/** Yerelden dünyaya */
export const tesisYer = (u, x, z) => { const T = TESIS[u], c = Math.cos(T.aci), s = Math.sin(T.aci); return [T.x + x * c + z * s, T.z - x * s + z * c]; };
export const tesisIcinde = (u, x, z, pay = 3) => { const T = TESIS[u]; if (!T) return false; const c = Math.cos(T.aci), s = Math.sin(T.aci), a = x - T.x, b = z - T.z; return Math.abs(a * c - b * s) < TESIS_BOY.g / 2 + pay && Math.abs(a * s + b * c) < TESIS_BOY.d / 2 + pay; };
/** Rampadan ayrıldıktan sonra düşene kadar geçen süre (sn) */
export const tesisSure = (k, d) => { const q = TESIS_FUZE[k]; return q.T === 'balistik' ? 5 + d / 92 : q.T === 'seyir' ? 3 + d / 70 : 1.6 + d / 82; };
/** Başlıkların düştüğü yerler: her tarayıcı ve sunucu aynı hesabı yapar. */
export function tesisVurus(k, x, z, no) { const q = TESIS_FUZE[k], L = []; let s = (no * 48271 + 11) % 2147483647; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); for (let i = 0; i < q.n; i++) { if (!i && k !== 'dolu') { L.push([x, z, 0]); continue; } const a = i / q.n * 6.283 + r() * 0.8, u = q.yay * (0.35 + r() * 0.65); L.push([x + Math.cos(a) * u, z + Math.sin(a) * u, i * (k === 'dolu' ? 0.32 : k === 'poyraz' ? 0.55 : 0.14)]); } return L; }

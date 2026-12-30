/* ============================================================
   FuzeArge.js — FÜZE GELİŞTİRME

   Bozkır Füze Üssü'nün mühendisleri. Üç iş yaparlar:
     seviye     her füze üç seviye atlar: menzil, güç, isabet ve
                dolum birlikte artar
     yeni füze  on sekiz tasarım: bizimkiler, gerçek füzeler ve
                hayal işi olanlar (FuzeEtki.js); geliştirilen
                tip fabrikada üretilir, uygun rampaya yüklenir
     tasarım    gövde, başlık, güdüm, motor, renk ve ad seçilip
                kendi füzeni yaparsın
   Bir de otomatik yükleyici: rampaları teknisyensiz doldurur.

   Değerler oyunun kurgusudur.
   ============================================================ */
import { FUZELER, FUZE_SIRASI } from './FuzeModel.js';
import { oyun } from '../core/GameState.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';

export const DALLAR = [
  { k: 'menzil', ad: 'Menzil', birim: (F) => (F.menzil > 2300 ? 'bütün harita' : Math.round(F.menzil) + ' m') }, { k: 'guc', ad: 'Güç', birim: (F) => Math.round(F.hasar) + ' tesir' }, { k: 'isabet', ad: 'İsabet', birim: (F) => (F.dagilim ? `${F.dagilim.toFixed(1)} m sapma` : 'tam isabet') }, { k: 'dolum', ad: 'Dolum', birim: (F) => Math.round(F.dolum) + ' sn' }
];
/** Yeni füzeler: hangi rampadan atıldığı (rampa) ve temel füzeden farkı. */
export const YENILER = {
  /* bizim mühendislerin */
  bozkurt: { ad: 'BOZKURT', sinif: 'Hızlı güdümlü füze', tur: 'yerli', rampa: 'sahbaz', bedel: 28000, sure: 90, fark: { hasar: 560, R: 12.5, menzil: 1430, dagilim: 0.8, fiyat: 2300, hizK: 0.62 }, renk: 0x3f5f78, tanim: 'Şahbaz\'ın iki katı hızlısı. Kaçan zırhlıyı yakalar, uçaksavar yetişemez.' },
  yem: { ad: 'YEM', sinif: 'Aldatma roketi', tur: 'yerli', rampa: 'dolu', bedel: 18000, sure: 70, fark: { hasar: 8, R: 2.5, menzil: 2100, dagilim: 34, fiyat: 1100, yem: true }, renk: 0xd8d2bd, tanim: 'Patlayıcısı yok. Radarda on iki ayrı füze gibi görünür, savunma onlara döner. Asıl füzeyi hemen ardından at.' },
  firtina: { ad: 'FIRTINA', sinif: 'Yakıcı çoklu roket', tur: 'yerli', rampa: 'dolu', bedel: 34000, sure: 110, fark: { hasar: 150, R: 8, dagilim: 19, yangin: 7, fiyat: 1700 }, renk: 0xa8562a, tanim: 'On iki roketin her biri düştüğü yeri yakar. Bir vadiyi baştan sona ateşe verir.' },
  karayel: { ad: 'KARAYEL', sinif: 'Susturucu seyir füzesi', tur: 'yerli', rampa: 'kesisleme', bedel: 46000, sure: 130, fark: { hasar: 420, R: 16, emp: 120, fiyat: 4200 }, renk: 0x2f3338, tanim: 'Patladığı yerde elektriği keser. Radar, telsiz ve uçaklar bir süre çalışmaz.' },
  yildirim: { ad: 'YILDIRIM', sinif: 'Çok hızlı delici', tur: 'yerli', rampa: 'zelzele', bedel: 62000, sure: 150, fark: { hasar: 2900, R: 13, hizK: 0.42, dagilim: 0.4, fiyat: 6200 }, renk: 0xd9d6cb, tanim: 'Sesi hedefe düştükten sonra gelir. Betonun altındakini bulur.' },
  anka: { ad: 'ANKA', sinif: 'Çok başlıklı balistik', tur: 'yerli', rampa: 'tulpar', bedel: 90000, sure: 180, fark: { hasar: 760, R: 19, salkim: 5, yayilim: 34, fiyat: 9800 }, renk: 0x7a1f1a, tanim: 'Tepede beşe ayrılır. Her parçası ayrı bir yere iner.' },
  /* gerçek dünyadan */
  gmlrs: { ad: 'GMLRS', sinif: 'Güdümlü çoklu roket', tur: 'gercek', rampa: 'dolu', bedel: 55000, sure: 110, fark: { hasar: 320, R: 9, dagilim: 3.2, menzil: 1550, fiyat: 3400 }, renk: 0x6b6f55, tanim: 'HIMARS\'ın roketi. Dolu gibi dağılmaz, on ikisi de aynı avluya iner.' },
  bora: { ad: 'BORA', sinif: 'Kısa menzilli balistik', tur: 'gercek', rampa: 'alaz', bedel: 70000, sure: 130, fark: { hasar: 1150, R: 19, menzil: 2200, dagilim: 1.6, yangin: 0, hizK: 0.72, fiyat: 5400 }, renk: 0xc9c3ae, tanim: 'Alaz rampasından kalkar, yakmaz, vurur. Drenova\'ya kadar yetişir.' },
  som: { ad: 'SOM', sinif: 'Seyir füzesi', tur: 'gercek', rampa: 'kesisleme', bedel: 78000, sure: 130, fark: { hasar: 1100, R: 15, dagilim: 0.2, hizK: 0.82, fiyat: 5200 }, renk: 0x8d9aa0, tanim: 'Alçaktan süzülür, pencereden girer. Tek tesis için birebir.' },
  tomahawk: { ad: 'TOMAHAWK', sinif: 'Ağır seyir füzesi', tur: 'gercek', rampa: 'kesisleme', bedel: 110000, sure: 160, fark: { hasar: 1750, R: 19, dagilim: 0.3, fiyat: 8200 }, renk: 0xd5d8d4, tanim: 'Yavaş gelir ama yarım ton getirir. Fabrika, radar, sığınak ayırmaz.' },
  siper: { ad: 'SİPER', sinif: 'Uzun menzilli hava savunma', tur: 'gercek', rampa: 'gokboru', bedel: 85000, sure: 140, fark: { menzil: 1470, hasar: 6000, R: 12, fiyat: 3600 }, renk: 0xe4e2d8, tanim: 'Gökbörü rampasına yüklenir. Uçağı daha sınıra varmadan karşılar.' },
  iskander: { ad: 'İSKENDER', sinif: 'Taktik balistik füze', tur: 'gercek', rampa: 'zelzele', bedel: 140000, sure: 180, fark: { hasar: 3600, R: 21, hizK: 0.55, dagilim: 0.8, fiyat: 11500 }, renk: 0x5b6244, tanim: 'Yolda kıvrıldığı için savunma tutamaz. Düştüğü yerde bina kalmaz.' },
  kinjal: { ad: 'KİNJAL', sinif: 'Hipersonik füze', tur: 'gercek', rampa: 'tulpar', bedel: 190000, sure: 220, fark: { hasar: 4200, R: 24, hizK: 0.30, dagilim: 0.6, fiyat: 16000 }, renk: 0xe6e3d6, tanim: 'Sesin on katı hızla gelir. Siren çalmaya vakit kalmaz.' },
  /* hayal işi */
  ayaz: { ad: 'AYAZ', sinif: 'Dondurucu başlık', tur: 'hayal', rampa: 'alaz', bedel: 95000, sure: 150, fark: { hasar: 120, R: 18, yangin: 0, dagilim: 1.5, ozel: 'ayaz', fiyat: 6800 }, renk: 0x9fd3e6, tanim: 'Çevresini buz keser. Donan asker de zırhlı da on altı saniye yerinden kıpırdamaz.' },
  suru: { ad: 'ARI KOVANI', sinif: 'Dağılan sürü', tur: 'hayal', rampa: 'sahbaz', bedel: 120000, sure: 160, fark: { hasar: 330, R: 6.5, menzil: 1550, dagilim: 1, ozel: 'suru', parcaN: 9, cekim: 55, fiyat: 6400 }, renk: 0xd9a92e, tanim: 'Tepede küçük küçük ayrılır, her biri kendine ayrı bir düşman seçer.' },
  zeus: { ad: 'GÖK GÜRLEDİ', sinif: 'Yıldırım başlığı', tur: 'hayal', rampa: 'kesisleme', bedel: 150000, sure: 180, fark: { hasar: 520, R: 10, ozel: 'simsek', carpma: 18, cekim: 70, fiyat: 9400 }, renk: 0x3a4f9a, tanim: 'Düştüğü yere gökten on sekiz yıldırım çağırır. Yetmiş metre içinde kimi görürse.' },
  goktasi: { ad: 'GÖKTAŞI', sinif: 'Kinetik çarpma', tur: 'hayal', rampa: 'zelzele', bedel: 180000, sure: 200, fark: { hasar: 6500, R: 30, hizK: 0.36, dagilim: 0.3, yangin: 14, alevli: true, fiyat: 18000 }, renk: 0x3a2a20, tanim: 'Patlayıcısı yok, hızı var. Alev alev iner, yeri oyar.' },
  karadelik: { ad: 'KARADELİK', sinif: 'Girdap başlığı', tur: 'hayal', rampa: 'tulpar', bedel: 260000, sure: 260, fark: { hasar: 5200, R: 22, dagilim: 0.5, ozel: 'girdap', cekim: 46, fiyat: 26000 }, renk: 0x1a1024, tanim: 'Üç saniye boyunca çevresindeki herkesi havaya kaldırıp ortasına çeker, sonra çöker.' }
};
export const TURLER = { yerli: 'Bizim tasarımlar', gercek: 'Gerçek füzeler', hayal: 'Hayal işi' };
export const PARCALAR_T = {
  govde: [{ k: 'hafif', ad: 'Hafif gövde', not: 'Şahbaz rampası, çabuk dolar', rampa: 'sahbaz', bedel: 4000 }, { k: 'orta', ad: 'Orta gövde', not: 'Alaz rampası, dengeli', rampa: 'alaz', bedel: 8000 }, { k: 'agir', ad: 'Ağır gövde', not: 'Tulpar rampası, büyük başlık taşır', rampa: 'tulpar', bedel: 15000 }],
  baslik: [{ k: 'parca', ad: 'Parça tesirli', not: 'Kalabalığa', bedel: 2000, R: 1.25, h: 0.9 }, { k: 'delici', ad: 'Delici', not: 'Betona', bedel: 4000, R: 0.8, h: 2.1 }, { k: 'yakici', ad: 'Yakıcı', not: 'On iki saniye yanar', bedel: 4000, R: 1.05, h: 0.8, yangin: 12 }, { k: 'salkim', ad: 'Salkım', not: 'Dört parçaya bölünür', bedel: 7000, R: 0.8, h: 0.75, salkim: 4 }, { k: 'susturucu', ad: 'Susturucu', not: 'Elektriği keser', bedel: 8000, R: 1, h: 0.5, emp: 110 }],
  gudum: [{ k: 'kaba', ad: 'Basit güdüm', not: 'Beş metre sapar', bedel: 0, d: 5 }, { k: 'iyi', ad: 'Hassas güdüm', not: 'Bir metre sapar', bedel: 4000, d: 1 }, { k: 'goz', ad: 'Kameralı güdüm', not: 'Tam isabet', bedel: 9000, d: 0.2 }],
  motor: [{ k: 'kati', ad: 'Katı yakıt', not: 'Ucuz', bedel: 0, m: 1, v: 1 }, { k: 'cift', ad: 'Çift kademe', not: 'Bütün haritaya yetişir', bedel: 5000, m: 2.4, v: 0.85 }, { k: 'hiz', ad: 'Hız motoru', not: 'İki kat hızlı', bedel: 9000, m: 1.6, v: 0.5 }]
};
const T0 = { hafif: { R: 11, h: 380 }, orta: { R: 15, h: 520 }, agir: { R: 23, h: 900 } };
export const OTO = [{ ad: 'Otomatik yükleyici', not: 'Boşalan rampayı depodan kendisi doldurur', bedel: 15000 }, { ad: 'Otomatik ikmal', not: 'Depo boşalınca füzeyi fabrikaya kendisi ısmarlar', bedel: 26000 }, { ad: 'Hızlı raylar', not: 'Bütün dolumlar üçte bir kısalır', bedel: 34000 }];

export class FuzeArge {
  constructor(fuzeler) { this.f = fuzeler; this.c = fuzeler.c; this.sifirla(); }
  sifirla() { this.kademe = Object.fromEntries(FUZE_SIRASI.map((k) => [k, { menzil: 0, guc: 0, isabet: 0, dolum: 0 }])); this.acik = {}; this.ozel = []; this.is = null; this.oto = 0; this.otoAl = true; this._on = {}; }

  /** Yeni ya da kendi füzen: tanımı. */
  tip(k) { return YENILER[k] ?? this.ozel.find((o) => o.k === k) ?? null; }
  /** Rampaya uygun, açılmış tipler. */
  uygun(r) { return [...Object.entries(YENILER).filter(([k, y]) => y.rampa === r && this.acik[k]).map(([k, y]) => ({ k, ...y })), ...this.ozel.filter((o) => o.rampa === r)]; }
  /** Yükseltmeler ve rampadaki tip işlenmiş değerler. */
  deger(k, tip = null) {
    const g = this.kademe[k], an = k + '|' + (tip ?? '') + '|' + (g ? g.menzil * 64 + g.guc * 16 + g.isabet * 4 + g.dolum : 0) + '|' + this.oto; const on = this._on[an]; if (on) return on; const t = tip ? this.tip(tip) : null, F = { ...FUZELER[k], ...(t ? { ad: t.ad, sinif: t.sinif, tanim: t.tanim, ...t.fark, tip, renk: t.renk } : {}) };
    if (g) { F.menzil = F.ucus === 'hava' ? F.menzil * (1 + g.menzil * 0.12) : Math.min(3000, F.menzil * (1 + g.menzil * 0.18)); F.hasar *= 1 + g.guc * 0.22; F.R *= 1 + g.guc * 0.07; F.dagilim *= 1 - g.isabet * 0.28; F.dolum *= 1 - g.dolum * 0.17; } if (this.oto >= 3) F.dolum *= 0.67; return (this._on[an] = F);
  }
  bedel(k, dal) { const n = this.kademe[k][dal]; return n >= 3 ? null : Math.round(FUZELER[k].fiyat * (1.6 + n * 1.5) / 100) * 100; }
  /** Füzenin seviyesi: dört dalın en düşüğü (0..3). */
  seviye(k) { const g = this.kademe[k]; return Math.min(...DALLAR.filter((d) => d.k !== 'isabet' || FUZELER[k].dagilim).map((d) => g[d.k])); }
  seviyeBedel(k) { const n = this.seviye(k); if (n >= 3) return null; return Math.round(FUZELER[k].fiyat * (6 + n * 6.5) / 500) * 500; }
  /** Bir sonraki seviyenin değerleri (ekran karşılaştırması için). */
  sonraki(k) { const n = this.seviye(k), g = this.kademe[k]; if (n >= 3) return null; const o = { ...g }; for (const d in g) g[d] = Math.max(g[d], n + 1); const F = { ...this.deger(k) }; Object.assign(g, o); return F; }
  seviyeAtla(k) { const b = this.seviyeBedel(k); if (b === null) return 'Son seviyede.'; const n = this.seviye(k), s = 60 + n * 45; return this._basla({ t: 's', k, n: n + 1, s, top: s, ad: `${FUZELER[k].ad} ${n + 2}. seviye` }, b); }
  sure(k, dal) { return 40 + this.kademe[k][dal] * 35; }
  _basla(is, bedel) { if (this.is) return `Mühendisler meşgul: ${this.is.ad}.`; if (!oyun.paraHarca(bedel)) return 'Paran yetmiyor.'; this.is = is; ses.arayuz('satin'); this.f.not(`${is.ad} üzerinde çalışma başladı.`); this.f.degisti?.(); this.c._oturumKaydet?.(); return null; }
  yukselt(k, dal) { const b = this.bedel(k, dal); if (b === null) return 'Son kademede.'; const s = this.sure(k, dal); return this._basla({ t: 'y', k, dal, s, top: s, ad: `${FUZELER[k].ad} ${DALLAR.find((d) => d.k === dal).ad.toLocaleLowerCase('tr-TR')}` }, b); }
  arastir(k) { const Y = YENILER[k]; if (this.acik[k]) return 'Zaten hazır.'; return this._basla({ t: 'n', k, s: Y.sure, top: Y.sure, ad: Y.ad }, Y.bedel); }
  otoKur() { const o = OTO[this.oto]; if (!o) return 'Hepsi kurulu.'; return this._basla({ t: 'o', s: 60, top: 60, ad: o.ad }, o.bedel); }
  /** Tasarımın değerleri; ekran da bunu gösterir. */
  hesapla(t) { const bul = (g, k) => PARCALAR_T[g].find((p) => p.k === k), g = bul('govde', t.govde), b = bul('baslik', t.baslik), d = bul('gudum', t.gudum), m = bul('motor', t.motor), A = T0[g.k]; return { rampa: g.rampa, bedel: g.bedel + b.bedel + d.bedel + m.bedel, fark: { R: +(A.R * b.R).toFixed(1), hasar: Math.round(A.h * b.h), dagilim: d.d, menzil: Math.min(3000, Math.round(FUZELER[g.rampa].menzil * m.m)), hizK: m.v, fiyat: Math.round((1200 + (g.bedel + b.bedel + d.bedel + m.bedel) * 0.16) / 100) * 100, ...(b.yangin ? { yangin: b.yangin } : {}), ...(b.salkim ? { salkim: b.salkim, yayilim: 20 } : {}), ...(b.emp ? { emp: b.emp } : {}) }, tanim: `${g.ad}, ${b.ad.toLocaleLowerCase('tr-TR')} başlık, ${d.ad.toLocaleLowerCase('tr-TR')}, ${m.ad.toLocaleLowerCase('tr-TR')}.` }; }
  tasarla(t) { if (this.ozel.length >= 6) return 'En çok altı tasarım saklanır, birini sil.'; const ad = (t.ad || '').trim().slice(0, 14).toLocaleUpperCase('tr-TR'); if (ad.length < 2) return 'Füzene bir ad ver.'; const h = this.hesapla(t); return this._basla({ t: 't', s: 80, top: 80, ad, tas: { k: 'oz' + Date.now().toString(36), ad, sinif: 'Kendi tasarımın', rampa: h.rampa, fark: h.fark, renk: t.renk, tanim: h.tanim } }, h.bedel); }
  sil(k) { this.ozel = this.ozel.filter((o) => o.k !== k); for (const r of Object.values(this.f.rampa)) { if (r.tip === k) r.tip = null; if (r.sonraki === k) r.sonraki = null; } this._on = {}; this.f.degisti?.(); }

  guncelle(dt) {
    const I = this.is; if (I && (I.s -= dt * (HILE.fuzeSinirsiz ? 25 : 1)) <= 0) { this.is = null; const H = this.c.hud; if (I.t === 's') { for (const d in this.kademe[I.k]) this.kademe[I.k][d] = Math.max(this.kademe[I.k][d], I.n); H.bildirim(`${FUZELER[I.k].ad} ${I.n + 1}. SEVİYE`, 'Güç, menzil, isabet ve dolum arttı', 'basari', 5200, 'arge'); } else if (I.t === 'y') { this.kademe[I.k][I.dal]++; H.bildirim(`${FUZELER[I.k].ad} GELİŞTİRİLDİ`, `${DALLAR.find((d) => d.k === I.dal).ad} ${this.kademe[I.k][I.dal]}. kademe`, 'basari', 5200, 'arge'); } else if (I.t === 'n') { this.acik[I.k] = 1; this.f.stok[I.k] = 2; H.bildirim(`${I.ad} HAZIR`, `${FUZELER[YENILER[I.k].rampa].ad} rampasından atılır, depoda iki tane var. Fabrikada üretilir`, 'basari', 7000, 'arge'); } else if (I.t === 'o') { this.oto++; H.bildirim(`${I.ad.toLocaleUpperCase('tr-TR')} KURULDU`, OTO[this.oto - 1].not, 'basari', 6000, 'arge'); } else { this.ozel.push(I.tas); this.f.stok[I.tas.k] = 1; H.bildirim(`${I.ad} DOĞDU`, `${FUZELER[I.tas.rampa].ad} rampasından atılır, ilki depoda`, 'basari', 7000, 'arge'); } this._on = {}; this.f.not(`${I.ad} tamam.`, 'iyi'); this.f.degisti?.(); this.c._oturumKaydet?.(); }
    if (this.oto < 1 || (this._o = (this._o ?? 0) - dt) > 0) return; this._o = 1.5; for (const k of FUZE_SIRASI) { const r = this.f.rampa[k]; if (r.durum !== 'bos') continue; const a = r.sonraki && this.tip(r.sonraki) ? r.sonraki : k; if ((this.f.stok[a] ?? 0) > 0) this.f.yukle(k); else if (this.oto >= 2 && this.otoAl && !this.c.fabrika.bekleyen(a) && oyun.kunye.para > this.deger(k, a === k ? null : a).fiyat * 2) { if (!this.f.satinAl(k, a === k ? null : a, true)) this.f.yukle(k); } }
  }
  durumuVer() { return { k: this.kademe, a: this.acik, o: this.ozel, i: this.is, t: this.oto, l: this.otoAl }; }
  durumuYukle(d) { this.sifirla(); if (!d) return; for (const k of FUZE_SIRASI) Object.assign(this.kademe[k], d.k?.[k]); this.acik = { ...d.a }; this.ozel = d.o ?? []; this.is = d.i ?? null; this.oto = d.t ?? 0; this.otoAl = d.l ?? true; }
}

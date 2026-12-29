/* ============================================================
   KasraqTurleri.js — ÇÖL ÜLKESİNİN İNSANLARI

   Ordusu düzenli değildir: eldeki neyse giyilir, tüfek elden düşme.
   Asıl gücü havadaki insansız araçlardır; onları süren operatör en
   değerli askeridir. Her türün kılığı gorunum alanında yazar.
   ============================================================ */
const DOLAMA = ['#b9a684', '#7c2f26', '#2b2a27', '#8d7a56', '#d9d2c0', '#4d5b3c'], TEN = ['#8c623f', '#7a5233', '#9a6e49', '#6b4529', '#85593a', '#94683f'], SAC = ['#120d0a', '#1a120d', '#0f0b09', '#241812', '#15100c', '#5a524a'];
const giy = (o) => (v) => ({ yuz: [2, 5, 3, 2, 1, 5][v % 6], bas: TEN[v % 6], sac: SAC[v % 6], sargi: DOLAMA[v % 6], ...(typeof o === 'function' ? o(v) : o) });
const KUM = ['#8b7a57', '#75694e', '#9a8a66', '#5d5846', '#84704c', '#6c6a50'];

export const KAS_TURLERI = {
  kasMilis: { ad: 'KASRAQ MİLİSİ', ulke: 'kas', can: 96, hiz: 4.0, odul: 170, atisAraligi: [1.0, 2.1], hasar: 10, menzil: 52, isabet: 0.86, renkler: { ust: '#8b7a57', alt: '#5a5340', yelek: '#4a4030', bas: TEN[0], sargi: '#b9a684' }, baslik: 'poşu', yelek: false, olcek: 1, silah: 'kas47',
    gorunum: giy((v) => ({ kalip: 'hucum', baslik: v % 5 === 4 ? 'bere' : 'poşu', ozellik: v % 5 === 4 ? 'maske' : v % 2 ? 'atki' : '', desen: ['alt', 'yok', 'yok', 'alt', 'yok', 'tam'][v % 6], ust: KUM[v % 6], alt: ['#5a5340', '#33322e', '#6b6248', '#4b4a3a', '#7d7050', '#5d5a42'][v % 6] })) },
  kasMakineli: { ad: 'KASRAQ MAKİNELİCİSİ', ulke: 'kas', can: 130, hiz: 3.1, odul: 300, atisAraligi: [1.5, 2.6], hasar: 12, menzil: 60, isabet: 0.84, renkler: { ust: '#75694e', alt: '#4b4a3a', yelek: '#3c3527', bas: TEN[1] }, baslik: 'poşu', yelek: false, olcek: 1.05, silah: 'kasr',
    gorunum: giy((v) => ({ kalip: 'hucum', baslik: 'poşu', ozellik: 'atki', desen: v % 2 ? 'tam' : 'alt', ust: KUM[(v + 2) % 6] })) },
  kasRoketci: { ad: 'KASRAQ ROKETÇİSİ', ulke: 'kas', can: 100, hiz: 3.5, odul: 380, atisAraligi: [4.6, 7.2], hasar: 42, menzil: 80, isabet: 0.95, roket: true, renkler: { ust: '#6c6a50', alt: '#4a4636', yelek: '#5a3a22', bas: TEN[2] }, baslik: 'poşu', yelek: false, olcek: 1, silah: 'kasrpg',
    gorunum: giy((v) => ({ kalip: 'hucum', baslik: 'poşu', ozellik: '', desen: 'alt', ust: KUM[(v + 4) % 6] })) },
  kasNisanci: { ad: 'KASRAQ NİŞANCISI', ulke: 'kas', can: 86, hiz: 3.2, odul: 360, atisAraligi: [2.6, 4.2], hasar: 34, menzil: 150, isabet: 1.2, renkler: { ust: '#9a8a66', alt: '#7d7050', yelek: '#6b5c3e', bas: TEN[3] }, baslik: 'poşu', yelek: false, olcek: 0.98, silah: 'kasdrg',
    gorunum: giy((v) => ({ kalip: 'hafif', baslik: 'poşu', ozellik: 'atki', desen: 'yok', ust: KUM[(v + 1) % 6], sargi: ['#b9a684', '#a08d68', '#8d7a56'][v % 3] })) },
  /* sırtında telsiz, elinde kumanda: insansız araçları o sürer */
  kasOperator: { ad: 'İNSANSIZ ARAÇ OPERATÖRÜ', ulke: 'kas', can: 105, hiz: 3.8, odul: 620, atisAraligi: [1.0, 1.8], hasar: 9, menzil: 44, isabet: 0.95, operator: true, renkler: { ust: '#4f5648', alt: '#3b3d33', yelek: '#25261f', bas: TEN[4] }, baslik: 'bere', yelek: true, olcek: 1, silah: 'kas47',
    gorunum: giy((v) => ({ kalip: 'zirh', baslik: v % 2 ? 'bonnie' : 'poşu', ozellik: 'gozluk', desen: 'tam', ust: '#7a6f54', alt: '#6b6248', yelek: '#2c2b24' })) },
  /* sarayın muhafızı: ülkenin tek düzenli birliği */
  kasMuhafiz: { ad: 'KASR MUHAFIZI', ulke: 'kas', can: 175, hiz: 3.6, odul: 440, atisAraligi: [0.6, 1.2], hasar: 12, menzil: 60, isabet: 1.16, renkler: { ust: '#2e2c27', alt: '#23221f', yelek: '#141412', bas: TEN[0], bere: '#6d1a1a' }, baslik: 'askerBere', yelek: true, olcek: 1.05, silah: 'kas47',
    gorunum: giy((v) => ({ kalip: 'zirh', baslik: v % 3 ? 'askerBere' : 'kask', ozellik: v % 3 ? (v % 2 ? 'atki' : '') : 'maske', desen: 'yok', ust: '#2e2c27', alt: '#23221f', bere: '#6d1a1a', sargi: '#2b2a27' })) },
  kasGeneral: { ad: 'GENERAL', ulke: 'kas', can: 300, hiz: 3.0, odul: 4200, atisAraligi: [0.9, 1.5], hasar: 14, menzil: 50, isabet: 1.2, elit: true, renkler: { ust: '#6b6040', alt: '#5a5136', yelek: '#8a6a2a', bas: TEN[2], bere: '#6d1a1a' }, baslik: 'askerBere', yelek: false, olcek: 1.05, silah: 'kas47',
    gorunum: giy({ yuz: 5, kalip: 'hafif', baslik: 'askerBere', ozellik: 'gozluk', desen: 'yok', ust: '#6b6040', alt: '#5a5136', bere: '#6d1a1a', sac: '#4a433c', kayis: '#6a4a1c' }) }
};

/* Halkı: uzun entari, dolama, örtü */
const siv = (o) => ({ can: 100, hiz: 1.25, odul: 0, atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0, yelek: false, olcek: 1, silah: 'yok', ulke: 'kas', ...o });
const ENT = ['#d8d0bc', '#b8a98a', '#8f8a7c', '#c9c2b2', '#7b8478', '#a38c68'];
export const KAS_SIVIL = {
  kasEsnaf: siv({ ad: 'ÇARŞI ESNAFI', renkler: { ust: '#d8d0bc', alt: '#d8d0bc', yelek: '#5a3a2a', bas: TEN[1] }, baslik: 'takke', gorunum: giy((v) => ({ kalip: 'sivilEntari', baslik: v % 2 ? 'takke' : 'poşu', ozellik: '', desen: 'yok', ust: ENT[v % 6], alt: ENT[v % 6], bere: '#e8e2d2' })) }),
  kasIhtiyar: siv({ ad: 'İHTİYAR', hiz: 0.9, olcek: 0.97, renkler: { ust: '#c9c2b2', alt: '#c9c2b2', yelek: '#6a5a44', bas: TEN[0] }, baslik: 'poşu', gorunum: giy((v) => ({ yuz: 5, sac: '#b8b2a6', kalip: 'sivilEntari', baslik: 'poşu', ozellik: '', desen: 'yok', ust: ENT[(v + 3) % 6], alt: ENT[(v + 3) % 6], sargi: ['#e4dece', '#c8b894', '#7c2f26'][v % 3] })) }),
  kasGenc: siv({ ad: 'GENÇ', hiz: 1.6, renkler: { ust: '#4f6a72', alt: '#3a3a36', yelek: '#3a3a36', bas: TEN[4] }, baslik: 'yok', gorunum: giy((v) => ({ yuz: [1, 3, 0][v % 3], kalip: 'sivil', baslik: v % 3 ? 'yok' : 'poşu', ozellik: '', desen: 'yok', ust: ['#4f6a72', '#7a4a38', '#5c6a4a', '#8a8272', '#3d4a5c', '#6e5a3a'][v % 6], alt: '#3a3a36' })) }),
  kasNobetci: siv({ ad: 'KASR NÖBETÇİSİ', olcek: 1.04, silah: 'kas47', renkler: { ust: '#2e2c27', alt: '#23221f', yelek: '#141412', bas: TEN[0], bere: '#6d1a1a' }, baslik: 'askerBere', gorunum: giy({ kalip: 'zirh', baslik: 'askerBere', ozellik: '', desen: 'yok', ust: '#2e2c27', alt: '#23221f', bere: '#6d1a1a' }) }),
  kasKadin: siv({ ad: 'KADIN', hiz: 1.15, olcek: 0.95, renkler: { ust: '#26242a', alt: '#26242a', yelek: '#26242a', bas: TEN[2], ortu: '#1d1c22' }, baslik: 'basortu', gorunum: giy((v) => ({ yuz: 1, kalip: 'sivilKadin', baslik: 'basortu', ozellik: 'kadin', desen: 'yok', ust: ['#26242a', '#3a2a34', '#2a3438', '#4a3a2c', '#2e2e26', '#33283a'][v % 6], alt: ['#26242a', '#3a2a34', '#2a3438', '#4a3a2c', '#2e2e26', '#33283a'][v % 6], ortu: ['#1d1c22', '#4a2f3c', '#2a4048', '#5c4a34', '#1f1f1b', '#3a2c46'][v % 6] })) }),
  kasCocuk: siv({ ad: 'ÇOCUK', hiz: 1.9, olcek: 0.74, renkler: { ust: '#b98a4a', alt: '#5a5648', yelek: '#5a5648', bas: TEN[4] }, baslik: 'yok', gorunum: giy((v) => ({ yuz: 1, kalip: 'sivilCocuk', baslik: 'yok', ozellik: 'cocuk', desen: 'yok', ust: ['#b98a4a', '#6a8a8a', '#a05a4a', '#8a9a5a', '#c8b890', '#5a6a9a'][v % 6], alt: '#5a5648' })) })
};

/** Çölün bağırışları: [Arapça, altyazı] */
export const KAS_SOZ = {
  temas: [['عدو أمامنا!', 'Önümüzde düşman var!'], ['هناك، هناك!', 'Orada, orada!'], ['تحركوا يسارًا!', 'Sola yayılın!'], ['احذروا القناص!', 'Nişancıya dikkat!'], ['لا تتركوه يقترب!', 'Yaklaştırmayın!']],
  dron: [['أطلقوا الطائرة!', 'Uçağı kaldırın!'], ['الجراد في السماء!', 'Cerad havada!'], ['ارفعوا المسيّرة!', 'İnsansızı kaldırın!']],
  kac: [['انسحبوا إلى النفق!', 'Tünele çekilin!'], ['تراجعوا!', 'Geri çekilin!']],
  yarali: [['أصبت!', 'Vuruldum!'], ['ساعدوني!', 'Yardım edin!']],
  tunel: [['من هنا، بسرعة!', 'Buradan, çabuk!'], ['أغلقوا الفتحة!', 'Kapağı kapatın!']]
};

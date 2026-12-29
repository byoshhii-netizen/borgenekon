/* ============================================================
   MarketVeri.mjs — KASALAR, BORPARASI VE ORANLAR

   Oyun da sunucu da aynı tabloyu okur. Yönetim panelinde bir şey
   değiştirilmediyse VARSAYILAN geçerlidir; panelden gelen her
   değer marketDuzelt'ten geçer, bilinmeyen alan içeri giremez.

   Öge adı: bıçak anahtarı, 'para:2000' (₺) ya da 'bp:40'.
   Şans: ağırlıktır; yüzde, toplama bölünerek çıkar.
   ============================================================ */
export const NADIR = [{ ad: 'Sıradan', renk: '#a9b3ad' }, { ad: 'Nadir', renk: '#6fa8dc' }, { ad: 'Değerli', renk: '#c48be0' }, { ad: 'Efsane', renk: '#f0b34a' }];
/** Bıçak: [ad, nadirlik]. weapons/BicakTurleri.js ile aynı olmalı (test eder). */
export const BICAK_KUNYE = {
  sustali: ['Sustalı', 0], atma: ['Fırlatma bıçağı', 0], kelebek: ['Kelebek', 1], avci: ['Avcı', 1], hancer: ['Çift ağızlı hançer', 1], tanto: ['Tanto', 2], kukri: ['Kukri', 2], iskelet: ['İskelet', 2], karambit: ['Pençe', 3], yatagan: ['Yatağan hançer', 3],
  caki: ['Çoban çakısı', 0], sef: ['Aşçıbaşı', 0], satir: ['Satır', 0], fileto: ['Balıkçı', 0], falcata: ['Falçata', 0], siperci: ['Siperci', 0], kurtagzi: ['Kurt ağzı', 0],
  bozkir: ['Bozkır', 1], akinci: ['Akıncı', 1], yarimay: ['Yarım ay', 1], dalgic: ['Dalgıç', 1], orak: ['Orak', 1], kama: ['Kama', 1], kancali: ['Kancalı', 1], mizrak: ['Mızrak ucu', 1], pusula: ['Pusula', 1], tirtik: ['Orman', 1],
  kobra: ['Yılan dili', 2], buzul: ['Buzul', 2], kor: ['Kor', 2], gece: ['Gece yarısı', 2], kiraz: ['Kiraz çiçeği', 2], akrep: ['Akrep', 2], teber: ['Teber', 2], ejder: ['Ejder', 2],
  catal: ['Çatal uç', 3], simsek: ['Şimşek', 3], bor: ['Bor kristali', 3], hilal: ['Hilal', 3], gokboru: ['Gök börü', 3]
};
const K = (k, ad, bp, renk, not, icerik) => ({ k, ad, bp, renk, not, acik: true, icerik });
export const VARSAYILAN = {
  /* TL fiyatları örnektir: satış kapalı, ödeme bağlı değil */ paketler: [{ bp: 100, tl: 30 }, { bp: 250, tl: 65 }, { bp: 600, tl: 140 }, { bp: 1400, tl: 290 }, { bp: 3200, tl: 590 }, { bp: 7000, tl: 1150 }],
  kazanc: { ilk: 150, gunluk: 40, baskin: 12, gorev: 30 }, iade: 40,
  kasalar: [
    K('karavana', 'Karavana', 50, '#7d8a5c', 'Yemekhane ile koğuştan toplama. Ucuz, dürüst.', [['caki', 17], ['sef', 17], ['fileto', 15], ['satir', 14], ['falcata', 15], ['para:1500', 12], ['akinci', 5], ['yarimay', 4], ['kiraz', 1]]),
    K('siper', 'Siper', 80, '#8a7348', 'Hatta iş gören bıçaklar.', [['siperci', 19], ['kurtagzi', 19], ['atma', 14], ['sustali', 14], ['avci', 10], ['kancali', 9], ['tirtik', 9], ['iskelet', 4], ['karambit', 2]]),
    K('derin', 'Derin su', 110, '#2f7f8c', 'Dalgıçların dolabından.', [['fileto', 24], ['dalgic', 22], ['pusula', 20], ['kancali', 16], ['bp:60', 8], ['buzul', 7], ['simsek', 3]]),
    K('bozkir', 'Bozkır', 150, '#b06a35', 'At sırtında taşınanlar.', [['bozkir', 20], ['akinci', 20], ['kama', 17], ['mizrak', 16], ['orak', 11], ['kukri', 7], ['teber', 6], ['yatagan', 2], ['gokboru', 1]]),
    K('zehir', 'Zehir', 200, '#5f9a3a', 'Dokunan pişman olur.', [['orak', 20], ['kelebek', 20], ['hancer', 18], ['kancali', 15], ['kobra', 11], ['akrep', 11], ['karambit', 4], ['catal', 1]]),
    K('atesbuz', 'Ateş ile buz', 260, '#c4482a', 'Bir yanı yakar, öbür yanı dondurur.', [['pusula', 20], ['tirtik', 20], ['mizrak', 18], ['kor', 16], ['buzul', 16], ['ejder', 6], ['simsek', 4]]),
    K('gece', 'Gece nöbeti', 320, '#6a3fa8', 'Karanlıkta parlayanlar.', [['kelebek', 20], ['hancer', 18], ['gece', 16], ['kiraz', 16], ['tanto', 13], ['iskelet', 8], ['hilal', 5], ['karambit', 4]]),
    K('borgenekon', 'Borgenekon', 600, '#d9a73a', 'Damarın en dibinden. Boş çıkmaz.', [['ejder', 20], ['kobra', 18], ['kor', 17], ['teber', 15], ['catal', 7], ['yatagan', 6], ['hilal', 5], ['simsek', 5], ['gokboru', 4], ['bor', 3]])
  ]
};
const say = (v, a, b, y) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : y; }, yazi = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
export const ogeGecerli = (o) => typeof o === 'string' && (Object.hasOwn(BICAK_KUNYE, o) || /^(para|bp):[1-9]\d{0,6}$/.test(o));
/** Gelen düzeni temizler; eksik kalan yer varsayılandan dolar. */
export function marketDuzelt(y) {
  const D = VARSAYILAN; if (!y || typeof y !== 'object') return structuredClone(D); const gor = new Set();
  const paketler = (Array.isArray(y.paketler) ? y.paketler : D.paketler).slice(0, 12).map((p) => ({ bp: Math.round(say(p?.bp, 1, 1e6, 100)), tl: Math.round(say(p?.tl, 0, 1e6, 0) * 100) / 100 })), z = y.kazanc ?? {}, kazanc = {}; for (const k of Object.keys(D.kazanc)) kazanc[k] = Math.round(say(z[k], 0, 1e5, D.kazanc[k]));
  const kasalar = (Array.isArray(y.kasalar) ? y.kasalar : D.kasalar).slice(0, 40).map((q, i) => { let k = yazi(q?.k, 24).toLowerCase().replace(/[^a-z0-9]/g, '') || 'kasa' + (i + 1); while (gor.has(k)) k += i; gor.add(k); const ic = new Map(); for (const o of Array.isArray(q?.icerik) ? q.icerik.slice(0, 60) : []) if (Array.isArray(o) && ogeGecerli(o[0])) { const s = Math.round(say(o[1], 0, 1e6, 0) * 1000) / 1000; if (s > 0) ic.set(o[0], s); } return { k, ad: yazi(q?.ad, 28) || 'Kasa', bp: Math.round(say(q?.bp, 1, 1e6, 100)), renk: /^#[0-9a-f]{6}$/i.test(q?.renk) ? q.renk.toLowerCase() : '#7d8a5c', not: yazi(q?.not, 120), acik: q?.acik !== false && ic.size > 0, icerik: [...ic] }; });
  return { paketler, kazanc, iade: Math.round(say(y.iade, 0, 100, D.iade)), kasalar };
}
/** [[öge, yüzde], …] büyükten küçüğe */
export function oranlar(kasa) { const t = kasa.icerik.reduce((a, [, s]) => a + s, 0) || 1; return kasa.icerik.map(([o, s]) => [o, s / t * 100]).sort((a, b) => b[1] - a[1]); }
export function kasadanCek(kasa, r = Math.random()) { const L = kasa.icerik, t = L.reduce((a, [, s]) => a + s, 0); r *= t; for (const [o, s] of L) { r -= s; if (r < 0) return o; } return L[L.length - 1][0]; }
/** Ögenin görünen adı ve rengi. */
export function ogeBilgi(o) { const b = BICAK_KUNYE[o]; if (b) return { tur: 'bicak', ad: b[0], nadir: b[1], renk: NADIR[b[1]].renk }; const [t, n] = o.split(':'); return { tur: t, n: Number(n), ad: t === 'bp' ? `${Number(n).toLocaleString('tr-TR')} BorParası` : `${Number(n).toLocaleString('tr-TR')} ₺`, nadir: 0, renk: '#8d978f' }; }

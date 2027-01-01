/* ============================================================
   YabanciCarsi.js — DRENOVA VE RİMAL'DE ALIŞVERİŞ YERLERİ

   Drenova: köşe marketi ve halk sığınağının kantini. Raflarda
   votka, borş, kara ekmek; yazılar Kiril.
   Rimal: dükkân ve çarşıdaki tezgâhlar. Hurma, nar suyu, zahter,
   susam; yazılar çöl harfleriyle.
   İkisinin de arka duvarında silah rafı, tezgâhın altında sigara.
   Satış modes/YabanciPazar.js'tedir.
   ============================================================ */
import * as THREE from 'three';
import { Yapi, donatimBitir, zeminKaydi } from './Mimar.js';
import { dukkanKur } from './Dukkanlar.js';
import { rafDoldur, urunKoy, sebzeKasasi } from './Urunler.js';
import { atlasCiz } from './YapiMalzeme.js';
import * as E from './Esya.js';

const PI = Math.PI;
export const YER = { volkMarket: { x: 38, z: -1183, aci: 0 }, volkSiginak: { x: 24, z: -1218, aci: 0 }, kasMarket: { x: -1226, z: -1300, aci: 0 } };
const VU = ['votka', 'kvas', 'bors', 'karaekmek', 'lahana', 'balik', 'volkcay', 'karabugday'], KU = ['hurma', 'nar', 'zahter', 'susam', 'nohut', 'kasyag', 'kascay', 'kasbal'];
const hex = (k) => new THREE.Color(k).getHex();

/** Duvardaki silah rafı ve altında cephane. */
function silahKosesi(b, x, z, ry, n = 5) { E.tufekRafi(b, x, z, ry, n); }
function banko(b, x, z, ry, g, uste, renk) { E.tezgah(b, x, z, ry, g, { renk, uste }); }
/** Kazan: içinde borş. Ocağın üstünde tüter. */
export function borsKazani(K, x, y, z, o = 1) { K.torna([[0.02, 0], [0.19 * o, 0.01], [0.2 * o, 0.04], [0.2 * o, 0.26 * o], [0.215 * o, 0.27 * o], [0.19 * o, 0.27 * o], [0.185 * o, 0.1]], x, y, z, 'parlak', 0x2f5a8a, { s: 30 }); K.silindir(0.186 * o, 0.186 * o, 0.01, x, y + 0.235 * o, z, 'parlak', 0x8a1526, { s: 26 }); K.kure(1, x + 0.05, y + 0.245 * o, z + 0.03, 'saten', 0xf4f0e6, { o: [0.05, 0.016, 0.04], s: 10 }); for (let i = 0; i < 9; i++) K.kure(0.012, x + Math.cos(i * 2.3) * 0.11, y + 0.242 * o, z + Math.sin(i * 2.3) * 0.11, 'duz', i % 2 ? 0x4f7a2a : 0xc4502a, { s: 6 }); for (const s of [-1, 1]) K.simit(0.04, 0.009, x + s * 0.215 * o, y + 0.2 * o, z, 'metal', 0x3b3f42, { s: 12, k: 6 }); K.cubuk([x + 0.08, y + 0.2, z - 0.05], [x + 0.24, y + 0.42, z - 0.12], 0.008, 'metal', 0xb9bdba, { s: 6 }); }
const bardakSira = (K, x, y, z, n) => { for (let i = 0; i < n; i++) K.torna([[0.018, 0], [0.019, 0.004], [0.022, 0.07], [0.0205, 0.07], [0.0175, 0.008]], x + (i % 4) * 0.06, y, z + (i >> 2) * 0.06, 'parlak', 0xb9cfd2, { s: 12 }); };
function levha(b, K, m, y, z, metin, zemin, yazi) { K.yaprak(1.5, 0.3, m, y, z, 'atlas', 0xffffff, { uv: atlasCiz('yb|' + metin, 300, 60, (c, w, h) => { c.fillStyle = zemin; c.fillRect(0, 0, w, h); c.strokeStyle = yazi; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = yazi; c.font = '900 30px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(metin, w / 2, h / 2 + 2); }) }); }

/** Ortak dükkân içi: iki yüzlü raflar, duvar rafları, banko, silah köşesi. */
function icKur(b, { g, d, h }, U, { kas, serit, renk, ad }) {
  const K = b.i, R = (a) => [0, 1, 2, 3].map((i) => [U[(a + i) % 8], U[(a + i + 3) % 8], U[(a + i * 2 + 1) % 8]]);
  E.gondol(b, -g + 2.0, 0.35, PI / 2, R(0), { g: 3.2, serit }); E.gondol(b, -g + 0.24, 0.2, PI / 2, R(2), { g: 4.2, tek: true, h: 2.0, serit });
  for (let i = 0; i < 2; i++) E.raf(b, -g + 1.3 + i * 1.75, -d + 0.2, 0, { g: 1.7, h: 2.3, d: 0.38, n: 5, icerik: (Q, y, k, gg) => rafDoldur(Q, -gg / 2, gg / 2, y, 0.17, R(i * 3 + k)[k % 4], { sira: 2 }) });
  /* banko: kasa, terazi, ikram */ const bx = g - 1.75, bz = 0.3;
  banko(b, bx, bz, -PI / 2, 3.0, (Q, y) => { E.yazarkasa(Q, -1.1, y, 0, 0); E.terazi(Q, 1.15, y, -0.05); if (kas) { E.caydanlik(Q, 0.5, y, -0.05, 1, 0xb08a3e); for (let i = 0; i < 4; i++) E.cayBardagi(Q, 0.05 + (i % 2) * 0.1, y, -0.05 + (i >> 1) * 0.1, i < 2); Q.torna([[0.02, 0], [0.16, 0.01], [0.19, 0.05], [0.17, 0.05], [0.15, 0.02]], -0.4, y, 0.02, 'metal', 0xb08a3e, { s: 24 }); for (let i = 0; i < 22; i++) Q.kure(1, -0.4 + Math.cos(i * 2.4) * 0.11 * Math.sqrt(i / 22), y + 0.045 + (22 - i) * 0.0022, 0.02 + Math.sin(i * 2.4) * 0.11 * Math.sqrt(i / 22), 'parlak', i % 3 ? 0x4a2210 : 0x6a3416, { o: [0.022, 0.012, 0.013], ry: i, s: 7 }); } else { borsKazani(Q, 0.45, y, -0.02, 0.85); bardakSira(Q, -0.15, y, -0.08, 6); urunKoy(Q, 'votka', -0.35, y, -0.1); urunKoy(Q, 'votka', -0.47, y, -0.05); E.ekmek(Q, 0.02, y, 0.16, 0.2); } }, renk);
  silahKosesi(b, g - 1.7, -d + 0.24, 0, 7); E.cephaneSandigi(b, g - 0.55, -d + 0.95, -PI / 2); b.isik(g - 1.7, 1.9, -d + 1.1, { guc: 3.2, menzil: 4, renk: 0xffe2b8 }); E.tabure(b, g - 1.05, 1.5);
  for (let i = 0; i < 2; i++) { E.bank(b, -g + 1.0 + i * 1.05, d - 0.6, 0, { g: 0.9 }); sebzeKasasi(K, kas ? ['portakal', 'domates'][i] : ['patates', 'elma'][i], -g + 1.0 + i * 1.05, 0.46, d - 0.6, { g: 0.8, d: 0.5, rx: 0.16 }); }
  E.cuval(b, -g + 3.4, d - 0.6, 0.3); E.cuval(b, -g + 3.9, d - 0.55, 1.2, { renk: 0x9a8258 });
  for (const x of [-2.4, 2.0]) E.lamba(b, x, h, 0.2, { floresan: !kas, guc: 8, menzil: 10, ry: PI / 2, ...(kas ? { renk: 0xffc27a, ciplak: true } : {}) });
  b.etkilesim('yabanciCarsi', bx - 0.9, 0, bz, 2.5, 'ALIŞVERİŞ YAP', { carsi: ad }); (b.sahip.saticilar ??= []).push({ konum: b.dunya(bx + 0.72, 0, bz + 0.2), yaw: -PI / 2 + b.aci, carsi: ad });
}

/** Ülkenin kendi grubuna kurulur: görünürlük ve yıkım onunla yürür. */
export function yabanciCarsi(S) {
  if (S.kasraqMi) {
    const q = YER.kasMarket; dukkanKur(S, { tur: 'kasmarket', x: q.x, z: q.z, aci: q.aci, g: 10, d: 7.6, h: 3.3, kat: 1, no: 2, kapiG: 1.3, renk: 0xc9ab78, icRenk: 0xdcc79c, dograma: 0x4f6f6a, etekTur: 'siva', etekRenk: 0x8f7048, zemin: 'duz', zeminRenk: 0xa58a5e, cati: 'duz', tabela: 'بقالة الرمال', altYazi: 'RİMAL BAKKALI', tabelaRenk: '#3a1512', tabelaYazi: '#e9d9b0', tabelaKenar: '#c8a263', tente: 0x2f6f74, tente2: 0xe0d2ae, acikYazi: 'مفتوح' }, (b, k) => icKur(b, k, KU, { kas: true, serit: 0x2f6f74, renk: 0x7a5a38, ad: 'kas' })); S.yolAlanlari.push(zeminKaydi(q.x, q.z, 0, 6.4, 6.4, 0, 0));
    /* çarşı tezgâhları: her biri başka mal */ for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = -1150 - i * 8.6, z = -1220 + s * 8.4, t = ((s > 0 ? 7 : 0) + i) % 7; S.etkilesimler.push({ tur: 'yabanciCarsi', konum: new THREE.Vector3(x, 3.4, z - s * 1.6), yaricap: 2.4, metin: 'TEZGÂHA BAK', carsi: 'kas', raf: ['yemek', 'yemek', 'sarf', 'yemek', 'sarf', 'silah', 'sarf'][t] }); }
    donatimBitir(S, { ad: 'kas-pazar', gorus: 60 }); return;
  }
  { const q = YER.volkMarket; dukkanKur(S, { tur: 'volkmarket', x: q.x, z: q.z, aci: q.aci, g: 10.6, d: 8, h: 3.5, kat: 2, no: 1, kapiG: 1.5, renk: 0xa7a9a3, icRenk: 0xd9dcd2, dograma: 0x23414f, etekTur: 'tas', etekRenk: 0x5f6c70, zemin: 'karo', zeminRenk: 0xb9bdb6, tabela: 'ПРОДУКТЫ', altYazi: 'DRENOVA HALK MARKETİ', tabelaRenk: '#15303d', tabelaYazi: '#ece7da', tabelaKenar: '#d9691e', tente: 0x23414f, tente2: 0xd9691e, acikYazi: 'ОТКРЫТО' }, (b, k) => icKur(b, k, VU, { kas: false, serit: 0xd9691e, renk: 0x5f6c70, ad: 'volk' })); S.yolAlanlari.push(zeminKaydi(q.x, q.z, 0, 6.6, 6.4, 0, 0)); }
  /* halk sığınağı: toprağa gömülü kemer, kalın kapı, içeride kantin */
  const { x, z, aci } = YER.volkSiginak, g = 13, d = 8.4, h = 2.9, y = S.arazi.yukseklik(x, z), b = new Yapi(S, { x, z, aci, g, d, y: y + 0.2, ad: 'volksiginak', gorus: 40 }), K = b.d, I = b.i, W = { dis: 0x8f938c, ic: 0xa9ada2, tur: 'beton', icTur: 'boya', k: 0.5 };
  b.temel({ tur: 'beton', renk: 0x7d807a, zemin: 'beton', zeminRenk: 0x85877f, tavan: h }); b.kat(0, h, { on: [{ tur: 'kapi', m: 0, g: 1.5, ust: 2.2, kanat: 'celik', renk: 0x4a5a5f, kasaRenk: 0x3a4549 }], arka: [], sag: [], sol: [] }, W); b.basamak(0, d / 2 + 0.02, 0, 2.2, { tur: 'beton', renk: 0x8a8c85 });
  K.kutu(g + 0.5, 0.5, d + 0.5, 0, h + 0.25, 0, 'beton', 0x8a8d86); b.carp(0, h + 0.25, 0, g, 0.5, d, { tavan: true });
  /* üstü toprak, üç yanı şev: kesit dışarıda kalır, içeri taşmaz */ const OT = 0x464b2e, OT2 = 0x4e5434, H = h + 0.52, uy = g + 0.5; K.profil([[-d / 2 - 0.25, 0], [d / 2 + 0.25, 0], [d / 2 - 0.5, 0.5], [d / 4, 0.82], [-d / 4, 0.86], [-d / 2 + 0.2, 0.5]], uy, 0, H, 0, 'duz', OT, { ry: PI / 2 }); for (const s of [-1, 1]) K.profil([[0, -0.4], [s * 3.0, -0.4], [s * 1.9, 1.1], [s * 0.7, H - 0.5], [0, H + 0.1]], d + 0.5, s * (g / 2 + 0.25), 0, 0, 'duz', s > 0 ? OT : OT2); K.profil([[0, -0.4], [3.0, -0.4], [1.9, 1.1], [0.7, H - 0.5], [0, H + 0.1]], uy + 1.2, 0, 0, -d / 2 - 0.25, 'duz', OT2, { ry: PI / 2 });
  /* ot tutamları */ { let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 90; i++) { const X = (r() - 0.5) * uy, Z = (r() - 0.5) * (d - 1.4), Y = H + 0.62 + (1 - Math.abs(Z) / (d / 2)) * 0.2; for (let q = 0; q < 4; q++) K.cubuk([X, Y - 0.1, Z], [X + (r() - 0.5) * 0.3, Y + 0.12 + r() * 0.2, Z + (r() - 0.5) * 0.3], 0.012, 'duz', q % 2 ? 0x6b7038 : 0x565f30, { s: 3, r2: 0.002 }); } }
  for (const s of [-1, 1]) b.carp(s * (g / 2 + 1.0), 1.0, 0, 1.6, 2.2, d); b.carp(0, 1.0, -d / 2 - 1.0, g, 2.2, 1.5);
  for (const s of [-1, 1]) { K.kutu(0.5, 3.3, 1.9, s * 1.55, 1.35, d / 2 + 0.9, 'beton', 0x868982, { dip: 0.8 }); b.carp(s * 1.55, 1.35, d / 2 + 0.9, 0.5, 3.3, 1.9); } K.kutu(3.7, 0.3, 2.0, 0, 3.05, d / 2 + 0.95, 'beton', 0x8f928b); b.tabela(K, 0, 3.55, d / 2 + 1.9, 3.0, 0.62, 'УБЕЖИЩЕ', { alt: 'HALK SIĞINAĞI', boy: 100, zemin: '#15303d', yazi: '#ece7da', kenar: '#d9691e' }); K.cubuk([4, h + 1, -1], [4, h + 2.3, -1], 0.14, 'sac', 0x5f6c70, { s: 12 }); K.torna([[0.3, 0], [0.02, 0.2]], 4, h + 2.3, -1, 'sac', 0x59605f, { s: 14 });
  const G = g / 2 - 0.5, Dd = d / 2 - 0.5; /* ranzalar, sıra, kantin */
  for (let i = 0; i < 4; i++) E.ranza(b, -G + 0.7 + i * 1.5, -Dd + 1.05, 0, { sandik: i % 2 === 0 }); for (const X of [-4.0, -1.7]) { E.masa(b, X, 1.9, 0, { g: 1.5, d: 0.75, renk: 0x6b5a44, ust: (Q, yy) => { E.tabak(Q, -0.35, yy, 0.1); Q.torna([[0.02, 0], [0.07, 0.008], [0.095, 0.05], [0.088, 0.05], [0.06, 0.014]], 0.1, yy, -0.05, 'parlak', 0xe6e3da, { s: 22 }); Q.silindir(0.082, 0.082, 0.006, 0.1, yy + 0.04, -0.05, 'parlak', 0x8a1526, { s: 20 }); Q.kure(1, 0.12, yy + 0.045, -0.04, 'saten', 0xf4f0e6, { o: [0.022, 0.008, 0.018], s: 8 }); urunKoy(Q, 'votka', 0.5, yy, 0.1, 0.3); bardakSira(Q, 0.3, yy, 0.14, 2); E.ekmek(Q, -0.15, yy, -0.2, 0.4); } }); E.bank(b, X, 1.15, 0, { g: 1.5 }); E.bank(b, X, 2.65, 0, { g: 1.5 }); }
  banko(b, G - 1.7, 0.4, -PI / 2, 2.8, (Q, yy) => { borsKazani(Q, 0.75, yy, -0.02, 1); borsKazani(Q, 0.22, yy, -0.04, 0.8); bardakSira(Q, -0.35, yy, -0.05, 8); for (let i = 0; i < 4; i++) urunKoy(Q, 'votka', -0.95 + i * 0.11, yy, -0.08 + (i % 2) * 0.06); E.ekmek(Q, -0.6, yy, 0.17, 0.1); }, 0x59605f);
  E.raf(b, G - 0.2, 0.4, -PI / 2, { g: 2.6, h: 2.2, d: 0.36, n: 5, icerik: (Q, yy, k, gg) => rafDoldur(Q, -gg / 2, gg / 2, yy, 0.16, [['votka', 'votka', 'kvas'], ['bors', 'lahana'], ['karaekmek', 'karabugday'], ['votka', 'balik'], ['volkcay', 'bors']][k % 5], { sira: 2 }) }); E.soba(b, 0.6, -Dd + 0.6, h); levha(b, I, -3, 2.2, -Dd + 0.02, 'ТИШЕ! ДЕТИ СПЯТ', '#ece7da', '#7a2a22'); levha(b, I, 3.4, 2.3, -Dd + 0.02, 'СТОЛОВАЯ', '#15303d', '#ece7da');
  for (const X of [-3.6, 0, 3.6]) E.lamba(b, X, h, 0.4, { guc: 7, menzil: 8, ciplak: true, renk: 0xffce8f });
  b.etkilesim('yabanciCarsi', G - 2.6, 0, 0.4, 2.3, 'KANTİNE BAK', { carsi: 'volk', raf: 'yemek' }); (S.saticilar ??= []).push({ konum: b.dunya(G - 0.95, 0, 0.6), yaw: -PI / 2 + aci, carsi: 'volk', kantin: true }); b.bitir(); S.yolAlanlari.push(zeminKaydi(x, z, 0, 8.5, 7, 0, 0)); donatimBitir(S, { ad: 'volk-pazar', gorus: 60 });
}
void hex;

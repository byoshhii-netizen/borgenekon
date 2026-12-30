/* ============================================================
   DusmanCevre.js — DRENOVA'NIN ÇEVRESİ

   Surun önü, iki yanı ve arkası bomboş ovaydı. Buraya sınırdan
   surlara kadar uzanan bir memleket kurulur:

     geçit    : telgraf hattı, karşı karakol, yanık araçlar
     sur önü  : tank kapanları, siperler, beton korugan, tel
     batı     : Karsk köyü (dört ev, ambar, kuyu), tarlalar
     doğu     : devlet çiftliği, silolar, seralar
     güney    : demiryolu, istasyon, yük katarı, zırhlı parkı
     çevre    : orman öbekleri, obüs bataryası, su kulesi

   Ağır hiçbir şey yoktur: hepsi karolara gömülür, içi olmayan
   yapılar kabuktur, ağaçlar tek çağrıda çizilir.
   ============================================================ */
import * as THREE from 'three';
import { donatim, zeminKaydi, yatir } from './Mimar.js';
import { evKur } from './Evler.js';
import { agacEkle } from './Bitki.js';
import { gecitX, gecitte } from './Terrain.js';
import { telEkle } from './Teller.js';
import { yolSerit, telOrgu } from './Cevre.js';
import * as A from './Araclar.js';

const PI = Math.PI, BET = 0x9a9c98, BETK = 0x7b7f7d, KAY = 0x3c444b, TUR = 0xc9621f, SAC = 0x5f6c70;
const TB = { zemin: '#15303d', yazi: '#ece7da', kenar: '#d9691e' };
/** Zırhlı parkı: karşı ordunun araçları buradan çıkar. */
export const ZIRHLI_PARK = { x: -34, z: -1270, yaw: 0 };
/** Sevkiyat alanı: asker tırları kışlanın doğusunda, yola bakar. */
export const SEVK_ALANI = { x: -135.5, z: -1164, g: 20, d: 60 };
/** Volkarya'nın araçlarının durduğu yerler (bkz. entities/UlkeFilosu.js). */
export const VOLK_PARK = [...['kamyon', 'kalkan', 'kalkan', 'tulgar', 'kalkan', 'kalkan', 'tulgar', 'cip', 'cip'].map((tip, i) => ({ tip, x: ZIRHLI_PARK.x + (i - 4) * 5.66, z: ZIRHLI_PARK.z - 9, yaw: 0 })), ...[0, 1, 2, 3].map((i) => ({ tip: 'tir', x: SEVK_ALANI.x - 7.2 + i * 4.6, z: SEVK_ALANI.z - 14, yaw: 0 })), ...[0, 1, 2].map((i) => ({ tip: 'kamyon', x: SEVK_ALANI.x - 6 + i * 5, z: SEVK_ALANI.z + 22, yaw: 0 }))];
const rnd = (() => { let s = 7741; return () => (s = (s * 16807) % 2147483647) / 2147483647; });

/** Karşı ülkenin çevresinde yer düzlükleri: arazi bitmeden çağrılır. */
export const CEVRE_DUZLUK = [{ x: -60, z: -1248, yarimG: 172, yarimD: 5, gecis: 14, y: 3 }];

/* ---------------- küçük parçalar ---------------- */
/** Ekili tarla: araziye oturan saban izi sıraları. */
function tarla(S, x, z, g, d, aci, renk, h = 0.22, ara = 1.6) {
  const n = Math.floor(d / ara); for (let p = 0; p * 7 < n; p++) donatim(S, x + Math.sin(aci) * ((p * 7 + 3) * ara - d / 2), z + Math.cos(aci) * ((p * 7 + 3) * ara - d / 2), (b, K) => {
    for (let i = 0; i < 7 && p * 7 + i < n; i++) { const w = (i - 3) * ara, V = [], I = [], m = Math.max(2, Math.round(g / 7)); for (let q = 0; q <= m; q++) { const u = -g / 2 + g * q / m; for (const [e, y] of [[-0.62, -0.06], [0, h], [0.62, -0.06]]) V.push(u, b.arazi(u, w + e) + y, w + e); if (q < m) { const a = q * 3; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); G.setIndex(I); G.computeVertexNormals(); if (G.attributes.normal.getY(1) < 0) { for (let q = 0; q < I.length; q += 3) [I[q + 1], I[q + 2]] = [I[q + 2], I[q + 1]]; G.setIndex(I); G.computeVertexNormals(); } K.ekle(G, 'duz', renk[(i + p) % renk.length]); }
  }, { aci, ad: 'tarla' });
}
/** Yuvarlak saman balyası. */
const balya = (b, K, x, z, r) => { K.silindir(0.72, 0.72, 1.25, x, b.arazi(x, z) + 0.68, z, 'duz', 0xb89a55, { rx: PI / 2, ry: r, s: 14 }); b.carp(x, b.arazi(x, z) + 0.6, z, 1.3, 1.3, 1.3); };
/** Beton tank kapanı sırası. */
function kapan(S, x0, x1, z) {
  for (let x = x0; x < x1; x += 12) donatim(S, x + 6, z, (b, K) => { for (let i = 0; i < 6; i++) for (let r = 0; r < 2; r++) { const X = -5 + i * 2 + r, Z = r * 2.1 - 1, y = b.arazi(X, Z); K.torna([[0.72, -0.3], [0.62, 0.1], [0.3, 0.95], [0.001, 1.02]], X, y, Z, 'beton', r ? BET : BETK, { s: 4, ry: PI / 4 }); b.carp(X, y + 0.4, Z, 0.8, 1, 0.8, { sert: true }); } S.siperler.push({ konum: b.dunya(0, 0, -2.4), yuksek: 0.9 }); }, { ad: 'kapan' });
}
/** Beton korugan: mazgallı, arkadan girişli kabuk. */
function korugan(S, x, z, aci) {
  donatim(S, x, z, (b, K) => {
    K.kutu(5.4, 2.0, 4.4, 0, 0.7, 0, 'beton', BET, { daralt: 0.14, dip: 0.75 }); K.kutu(5.0, 0.5, 4.0, 0, 1.9, 0, 'beton', BETK, { daralt: 0.2 }); K.kutu(3.2, 0.34, 0.2, 0, 1.15, 2.02, 'duz', 0x101312); K.kutu(3.6, 0.12, 0.4, 0, 1.4, 2.06, 'beton', BETK); K.kutu(0.9, 1.5, 0.1, 0, 0.75, -2.12, 'saten', 0x33454e);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let q = 0; q < 3; q++) K.kure(1, s * (1.3 + i * 0.62), 0.05 + q * 0.2 + b.arazi(s * 2.4, 3.1), 3.0 + (q % 2) * 0.1, 'kumas', 0xa8946c, { o: [0.36, 0.13, 0.24], s: 8 });
    K.silindir(0.05, 0.05, 1.3, 0.5, 1.15, 2.5, 'saten', 0x23261f, { rx: PI / 2, s: 8 }); b.carp(0, 0.9, 0, 5.2, 2.6, 4.2); S.siperler.push({ konum: b.dunya(0, 0, -3), yuksek: 2 }, { konum: b.dunya(3.4, 0, 0), yuksek: 2 });
  }, { aci, ad: 'korugan', yik: [5.4, 4.6, 1400] });
}
/** Zikzak siper: toprak set ve torba. */
function siper(S, x, z, aci, n = 3) {
  donatim(S, x, z, (b, K) => { for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * 4.4, Z = i % 2 ? 0.9 : 0, y = b.arazi(X, Z); K.kutu(4.6, 0.95, 1.1, X, y + 0.2, Z, 'duz', 0x6f6246, { daralt: 0.45, ry: i % 2 ? 0.12 : -0.12 }); for (let q = 0; q < 7; q++) K.kure(1, X - 2 + q * 0.66, y + 0.72, Z, 'kumas', 0xa8946c, { o: [0.38, 0.13, 0.25], s: 8, ry: 0.1 * (q % 3) }); b.carp(X, y + 0.45, Z, 4.4, 0.95, 0.9); S.siperler.push({ konum: b.dunya(X, 0, -1.3), yuksek: 0.95 }); } }, { aci, ad: 'siper' });
}
/** Ahşap ambar: kapısı açık boyalı kabuk. */
function ambar(S, x, z, aci, renk = 0x7a3a2a, g = 9, d = 13) {
  donatim(S, x, z, (b, K) => {
    K.kutu(g + 0.4, 0.8, d + 0.4, 0, -0.15, 0, 'tas', 0x6d6a60); K.profil([[-g / 2, 0.2], [g / 2, 0.2], [g / 2, 3.8], [g * 0.28, 6.0], [0, 7.0], [-g * 0.28, 6.0], [-g / 2, 3.8]], d, 0, 0, 0, 'tahta', renk);
    for (const s of [-1, 1]) { const a = Math.atan2(2.2, g * 0.22); K.kutu(Math.hypot(2.2, g * 0.22) + 0.35, 0.12, d + 0.9, s * g * 0.4, 4.85, 0, 'boyaSac', KAY, { rz: -s * a }); const c = Math.atan2(1.0, g * 0.28); K.kutu(Math.hypot(1.0, g * 0.28) + 0.2, 0.12, d + 0.9, s * g * 0.145, 6.58, 0, 'boyaSac', KAY, { rz: -s * c }); }
    for (const q of [1, -1]) { K.kutu(3.6, 3.5, 0.08, 0, 1.95, q * (d / 2 + 0.03), 'tahta', 0x4a3a2c); for (const e of [-1, 1]) { K.kutu(1.7, 3.3, 0.06, e * 0.87, 1.95, q * (d / 2 + 0.09), 'tahta', renk); K.cubuk([e * 0.1, 0.4, q * (d / 2 + 0.14)], [e * 1.64, 3.5, q * (d / 2 + 0.14)], 0.05, 'ahsap', 0xd9d3bf, { s: 4 }); } K.kutu(1.2, 1.1, 0.06, 0, 5.0, q * (d / 2 + 0.05), 'tahta', 0x3a2c20); }
    b.carp(0, 2.5, 0, g, 5.4, d); S.siperler.push({ konum: b.dunya(0, 0, d / 2 + 1.5), yuksek: 2 }, { konum: b.dunya(g / 2 + 1.2, 0, 0), yuksek: 2 });
  }, { aci, ad: 'ambar', yik: [g, d, 620] });
}
/** Sac silo. */
function silo(b, K, x, z, r = 2.3, h = 8.5) { const y = b.arazi(x, z); K.silindir(r + 0.2, r + 0.3, 0.8, x, y, z, 'beton', BETK, { s: 20 }); K.silindir(r, r, h, x, y + 0.3 + h / 2, z, 'sac', 0xb4b9b6, { s: 22 }); for (let i = 1; i < 6; i++) K.simit(r + 0.01, 0.035, x, y + 0.3 + h * i / 6, z, 'metal', 0x8d9391, { rx: PI / 2, s: 22, k: 4 }); K.torna([[r + 0.15, 0], [0.4, 1.3], [0.4, 1.7], [0.001, 1.75]], x, y + 0.3 + h, z, 'saten', 0x9aa09d, { s: 22 }); for (let i = 0; i < 22; i++) K.kutu(0.4, 0.03, 0.03, x, y + 0.6 + i * 0.38, z + r + 0.1, 'metal', 0x6d7476); b.carp(x, y + 3, z, r * 1.8, 8, r * 1.8); }
/** Yanmış araç: isli kasa, eğik duruş. */
function yanik(S, x, z, aci, tur) {
  donatim(S, x, z, (b, K) => { K.it(0, 0.0, 0, 0, 0.03, 0.05); const n = K; if (tur === 'kamyon') A.askeriKamyon(n, ''); else A.binek(n, 0x3a302a, ''); K.cek(); const e = tur === 'kamyon' ? 3.2 : 2.4; for (let i = 0; i < 9; i++) { const X = (rn() - 0.5) * 5, Z = (rn() - 0.5) * e * 2.4; K.kutu(0.2 + rn() * 0.5, 0.05, 0.2 + rn() * 0.4, X, b.arazi(X, Z) + 0.04, Z, 'saten', 0x1d1a18, { ry: rn() * 6, rx: 0.1 }); } b.carp(0, 1, 0, 2.2, 2, tur === 'kamyon' ? 6.4 : 4.4); S.siperler.push({ konum: b.dunya(1.9, 0, 0), yuksek: 1.6 }); }, { aci, ad: 'enkaz' });
}
let rn = rnd();

export function dusmanCevreKur(S, Y0) {
  rn = rnd(); const ar = S.arazi, agac = (x, z, o, t) => { if (z < -1417 && Math.abs(x) < 214 /* maden ve petrol sahası */ || ar.egim(x, z) > 0.62 || gecitte(x, z, 3.2)) return; const y = ar.yukseklik(x, z); agacEkle(x, y - 0.12 - ar.egim(x, z) * 0.35, z, o, t, rn() * 6.28); S.carpisanlar.push(new THREE.Box3(new THREE.Vector3(x - 0.3, y - 1, z - 0.3), new THREE.Vector3(x + 0.3, y + 4, z + 0.3))); };
  const orman = (cx, cz, g, d, n, t = [3, 3, 1]) => { for (let i = 0; i < n; i++) agac(cx + (rn() - 0.5) * g, cz + (rn() - 0.5) * d, 0.8 + rn() * 0.75, t[(rn() * t.length) | 0]); };

  /* ---------- geçit boyunca telgraf hattı ---------- */
  { const P = []; for (let z = -64; z > -988; z -= 27) P.push([gecitX(z) + 8.5, z]); let on = null; for (const [x, z] of P) { const y = ar.yukseklik(x, z); donatim(S, x, z, (b, K) => { K.cubuk([0, -0.5, 0], [0.06, 7.2, 0], 0.13, 'ahsap', 0x5a4a38, { r2: 0.09, s: 8 }); K.kutu(1.8, 0.11, 0.11, 0.05, 6.7, 0, 'ahsap', 0x5a4a38); for (const e of [-0.8, 0.8]) K.silindir(0.045, 0.06, 0.16, e, 6.84, 0, 'saten', 0xdfe6e0, { s: 8 }); if (on) for (const e of [-0.8, 0.8]) { const [px, py, pz] = on, L = []; for (let i = 0; i <= 10; i++) { const t = i / 10; L.push(b.dunya((px - x) * t + e, 6.93 + (py - y) * t - Math.sin(t * PI) * 0.85, (pz - z) * t)); } telEkle(L, 0.013); } b.carp(0, 2, 0, 0.3, 4, 0.3); }, { y, ad: 'telgraf' }); on = [x, y, z]; } }
  /* karşı karakol */
  { const z = -232, x = gecitX(z); for (const s of [-1, 1]) { siper(S, x + s * 13, z + 9, 0, 3); } korugan(S, x + 15, z - 4, 0);
    donatim(S, x - 11, z - 3, (b, K) => { K.kutu(5, 0.7, 4, 0, -0.1, 0, 'beton', BETK); K.kutu(4.6, 2.6, 3.6, 0, 1.45, 0, 'boyaSac', SAC); K.kutu(5.2, 0.16, 4.3, 0, 2.85, 0, 'boyaSac', KAY); K.kutu(0.95, 2.0, 0.06, 1.3, 1.25, 1.83, 'saten', 0x33454e); K.kutu(1.5, 0.8, 0.05, -0.8, 1.7, 1.82, 'parlak', 0x6f8a96); b.tabela(K, 0, 2.55, 1.86, 3.6, 0.34, 'SINIR KARAKOLU 3', { ...TB, lamba: false }); b.carp(0, 1.4, 0, 4.7, 2.8, 3.7); S.siperler.push({ konum: b.dunya(0, 0, -2.8), yuksek: 2 }); b.isik(1.3, 2.5, 2.4, { guc: 14, menzil: 12, dis: true }); }, { ad: 'karakol3', yik: [5, 4, 260] });
    S._direkBayrak(x - 6.4, z + 1, 6.5); donatim(S, x + 5.2, z + 4, (b, K) => { for (const s of [-1, 1]) K.cubuk([s * 1.4, -0.3, 0], [s * 1.4, 2.7, 0], 0.06, 'metal', 0x4a5256); b.tabela(K, 0, 2.2, 0, 3.2, 0.9, 'DUR · VOLKARYA', { ...TB, lamba: false }); b.carp(0, 1, 0, 3, 2, 0.2); }, { ad: 'levha' }); }
  for (const [z, s, a, t] of [[-118, 7, 0.5, 'kamyon'], [-171, -7.5, 1.9, 'b'], [-292, 8.5, 2.6, 'kamyon'], [-938, -8, 0.7, 'b']]) yanik(S, gecitX(z) + s, z, a, t);
  for (const [z, s] of [[-140, -13], [-196, 14], [-262, -14]]) siper(S, gecitX(z) + s, z, s > 0 ? 0.3 : -0.3, 2);

  /* ---------- sur önü: kapanlar, siper, korugan, tel ---------- */
  kapan(S, -112, -16, -969); kapan(S, 18, 114, -969); for (const s of [-1, 1]) { korugan(S, s * 32, -977, 0); korugan(S, s * 84, -977, 0); siper(S, s * 58, -975, 0, 4); telOrgu(S, s * 18, -964, s * 118, -964, { h: 1.7 }); }

  /* ---------- batı: Karsk köyü ---------- */
  yolSerit(S, [[-90, -1036], [-128, -1038], [-176, -1030]], 5.5, { renk: 0x8a7b5e, cizgi: false, mal: 'duz' }); yolSerit(S, [[-190, -1090], [-186, -1060], [-176, -1030], [-172, -1004]], 5.0, { renk: 0x8a7b5e, cizgi: false, mal: 'duz' });
  [[-140, -1024, 0, 1, 'tahta', 0x6d5a48], [-158, -1020, 0, 1, 'tas', 0x8a7a62], [-146, -1051, PI, 1, 'tahta', 0x5a5f5a], [-164, -1048, PI, 2, 'tas', 0x7a6a5a]].forEach(([x, z, a, kat, tur, renk], i) => { evKur(S, { x, z, aci: a, g: 9, d: 8.4, kat, tur, renk, cati: 'besik', egim: 1.05, catiRenk: [KAY, 0x4a3f3a][i % 2], ay: i % 2 ? 1 : -1, no: 21 + i, kepenk: [0x7a3a2a, 0x23414f][i % 2], ad: 'karskev' }); (S.evKapilari ??= []).push(new THREE.Vector3(x, Y0, z + (a ? -6.5 : 6.5))); });
  ambar(S, -186, -1016, 0.3, 0x5a4a38, 8, 11); donatim(S, -152, -1036.4, (b, K) => { const y = b.arazi(0, 0); K.silindir(0.95, 1.0, 1.0, 0, y + 0.35, 0, 'tas', 0x8a857a, { s: 16 }); K.silindir(0.72, 0.72, 0.02, 0, y + 0.8, 0, 'parlak', 0x1c2b30, { s: 16 }); for (const s of [-1, 1]) K.kutu(0.13, 2.2, 0.13, s * 0.9, y + 1.2, 0, 'ahsap', 0x6d5a48); K.cubuk([-1, y + 2.1, 0], [1, y + 2.1, 0], 0.07, 'ahsap', 0x6d5a48); for (const s of [-1, 1]) K.kutu(1.3, 0.07, 1.5, s * 0.52, y + 2.6, 0, 'tahta', 0x4a3f3a, { rz: -s * 0.6 }); b.carp(0, y + 0.5, 0, 1.9, 1.4, 1.9); }, { ad: 'kuyu' });
  donatim(S, -128, -1022, (b, K) => { for (const s of [-1, 1]) K.cubuk([s * 1.2, -0.3, 0], [s * 1.2, 2.3, 0], 0.05, 'metal', 0x4a5256); b.tabela(K, 0, 1.9, 0, 2.8, 0.7, 'KARSK', { ...TB, lamba: false }); }, { aci: 0.4, ad: 'levha' });
  donatim(S, -174, -1041, (b, K) => { K.it(0, b.arazi(0, 0) + 0.02, 0); A.traktor(K, 0x3f5a4a); K.cek(); b.carp(0, 1, 0, 1.8, 2, 3.4); }, { aci: 1.9 });
  tarla(S, -194, -1066, 26, 20, 0.12, [0x5f6a34, 0x55612f]); tarla(S, -160, -1071, 34, 20, 0, [0x9a8648, 0x8f7c42], 0.34, 1.3); tarla(S, -128, -1005, 26, 15, 0, [0x6a5638, 0x5f4d32], 0.16); donatim(S, -150, -1008, (b, K) => { for (const [x, z, r] of [[-5, 0, 0.3], [-2.4, 1.2, 1.1], [3, -1.4, 0.2], [6.4, 0.6, 2.0]]) balya(b, K, x, z, r); });

  /* ---------- doğu: devlet çiftliği ---------- */
  yolSerit(S, [[90, -1036], [126, -1038], [168, -1030], [190, -1044]], 5.5, { renk: 0x8a7b5e, cizgi: false, mal: 'duz' }); ambar(S, 140, -1018, 0, 0x7a3a2a); ambar(S, 158, -1018, 0, 0x7a3a2a); donatim(S, 180, -1017, (b, K) => { for (const [x, z] of [[-3, 0], [3, 0], [-3, -6.4], [3, -6.4]]) silo(b, K, x, z); K.cubuk([-3, 10.6, 0], [3, 10.6, 0], 0.18, 'metal', 0x6d7476); K.cubuk([3, 10.6, 0], [3, 10.6, -6.4], 0.18, 'metal', 0x6d7476); }, { ad: 'silo', yik: [11.5, 12, 700] });
  for (let i = 0; i < 3; i++) donatim(S, 134 + i * 12, -1058, (b, K) => { const g = 8, u = 17; K.kutu(g + 0.3, 0.5, u + 0.3, 0, 0.05, 0, 'beton', BETK); for (let q = 0; q <= 6; q++) { const z = -u / 2 + q * u / 6, P = []; for (let k = 0; k <= 8; k++) { const a = k * PI / 8; P.push([Math.cos(a) * g / 2, 0.3 + Math.sin(a) * 3.0, z]); } K.boru(P, 0.04, 'metal', 0xc9cdc9, { s: 5 }); } const P = []; for (let k = 0; k <= 10; k++) { const a = k * PI / 10; P.push([Math.cos(a) * g / 2, 0.3 + Math.sin(a) * 2.96]); } K.profil(P, u, 0, 0, 0, 'saten', 0xc3d0cc); b.carp(0, 1.4, 0, g, 3, u); }, { ad: 'sera', yik: [8.4, 17.4, 180] });
  donatim(S, 172, -1036, (b, K) => { yatir(b, K, 1.7, 4.5); A.kamyonet(K, 0x5f6c70, 'saman', 'VK 5071'); K.cek(); b.carp(0, 1, 0, 2, 2, 4.8); }, { aci: 1.4 }); tarla(S, 188, -1066, 30, 24, 0, [0x9a8648, 0x8f7c42], 0.34, 1.3); tarla(S, 140, -1000, 34, 12, 0, [0x5f6a34, 0x6a7440]);

  /* ---------- su kulesi, obüs bataryası, eğitim parkuru ---------- */
  donatim(S, 92, -1260, (b, K) => { for (let i = 0; i < 6; i++) { const a = i * PI / 3; K.cubuk([Math.cos(a) * 3.0, -0.4, Math.sin(a) * 3.0], [Math.cos(a) * 2.0, 13, Math.sin(a) * 2.0], 0.15, 'metal', 0x6d7476, { s: 7 }); const c = a + PI / 3; for (const y of [4, 8.6]) { const r = 3.0 - y / 13; K.cubuk([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(c) * r, y, Math.sin(c) * r], 0.07, 'metal', 0x6d7476, { s: 5 }); } } K.torna([[0.001, 12.4], [1.6, 12.9], [3.3, 14.2], [3.4, 18], [0.6, 19.6], [0.001, 19.7]], 0, 0, 0, 'saten', 0xb4b9b6, { s: 26 }); K.silindir(3.44, 3.44, 0.8, 0, 16.2, 0, 'saten', TUR, { s: 26, acik: true }); K.cubuk([0, 0, 0], [0, 12.6, 0], 0.22, 'metal', 0x6d7476); b.carp(0, 3, 0, 4.4, 6, 4.4); }, { y: Y0, ad: 'sukulesi', yik: [7, 7, 520] });
  for (let i = 0; i < 4; i++) { const x = -196 + i * 15, z = -1266 - (i % 2) * 7; donatim(S, x, z, (b, K) => { const R = 0x4a5a5f; for (let q = 0; q < 12; q++) { const a = q / 12 * PI * 1.5 - PI * 0.25; for (let k = 0; k < 3; k++) K.kure(1, Math.cos(a) * 3.4, b.arazi(Math.cos(a) * 3.4, Math.sin(a) * 3.4) + 0.12 + k * 0.2, Math.sin(a) * 3.4, 'kumas', 0xa8946c, { o: [0.55, 0.13, 0.25], ry: -a - PI / 2, s: 7 }); } const y = b.arazi(0, 0); for (const s of [-1, 1]) { A.teker(K, s * 0.95, y + 0.55, 0, 0.55, 0.26, 0x4a5256, true); K.cubuk([s * 0.3, y + 0.6, -0.3], [s * 1.3, y + 0.12, -3.2], 0.1, 'saten', R, { s: 7 }); K.kutu(0.9, 1.1, 0.06, s * 0.62, y + 1.2, 0.35, 'saten', R, { rx: 0.1 }); } K.kutu(0.7, 0.4, 1.2, 0, y + 0.95, 0, 'saten', R); K.cubuk([0, y + 1.1, -0.6], [0, y + 3.0, 3.9], 0.13, 'saten', R, { r2: 0.09, s: 12 }); K.cubuk([0, y + 2.92, 3.7], [0, y + 3.08, 4.1], 0.15, 'saten', 0x2f3432, { s: 12 }); for (let q = 0; q < 6; q++) K.silindir(0.08, 0.08, 0.7, -2.2 + (q % 3) * 0.2, y + 0.1 + (q > 2 ? 0.17 : 0), -1.4, 'metal', 0xb08d4a, { rx: PI / 2, s: 10 }); b.carp(0, y + 0.8, 0, 2.2, 1.7, 2.6); S.siperler.push({ konum: b.dunya(0, 0, -3.8), yuksek: 0.9 }); }, { ad: 'obus' }); }

  /* ---------- demiryolu ---------- */
  const rz = -1248; for (let x = -226; x < 106; x += 14) donatim(S, x + 7, rz, (b, K) => { const y = (q) => b.arazi(q, 0); K.profil([[-2.0, -0.35], [2.0, -0.35], [1.35, 0.16], [-1.35, 0.16]], 14.02, 0, y(0), 0, 'duz', 0x6f6a60, { ry: PI / 2 }); for (let q = -6.6; q < 7; q += 0.7) K.kutu(0.24, 0.13, 2.4, q, y(0) + 0.2, 0, 'ahsap', 0x4a3d30); for (const s of [-1, 1]) { K.kutu(14.02, 0.13, 0.07, 0, y(0) + 0.33, s * 0.72, 'metal', 0x8b8178); } }, { ad: 'ray' });
  const vagon = (x, tur) => donatim(S, x, rz, (b, K) => { const y = 0.42 + b.arazi(0, 0); for (const s of [-1, 1]) for (const e of [-0.55, 0.55]) for (const q of [-0.72, 0.72]) K.silindir(0.42, 0.42, 0.1, s * 3.4 + e * 1.1, y + 0.4, q, 'metal', 0x4a4540, { rx: PI / 2, s: 16 }); K.kutu(10.2, 0.32, 2.5, 0, y + 0.95, 0, 'saten', 0x2f3432); for (const s of [-1, 1]) K.kutu(0.8, 0.14, 0.2, s * 5.4, y + 0.95, 0, 'metal', 0x3a3f3e);
    if (tur === 'sarnic') { K.silindir(1.25, 1.25, 9.2, 0, y + 2.4, 0, 'saten', 0x4a5256, { rz: PI / 2, s: 22 }); K.kutu(9.3, 0.3, 2.52, 0, y + 2.4, 0, 'saten', TUR); K.silindir(0.5, 0.5, 0.5, 0, y + 3.75, 0, 'saten', 0x3a4044, { s: 14 }); } else if (tur === 'lok') { K.kutu(9.8, 1.7, 2.3, 0, y + 1.95, 0, 'saten', 0x2f4a55); K.kutu(3.0, 1.3, 2.5, -2.8, y + 3.2, 0, 'saten', 0x2f4a55); K.kutu(3.2, 0.14, 2.7, -2.8, y + 3.9, 0, 'saten', KAY); for (const s of [-1, 1]) { K.kutu(2.3, 0.75, 0.04, -2.8, y + 3.3, s * 1.27, 'parlak', 0x6f8a96); K.kutu(9.82, 0.22, 0.03, 0, y + 1.7, s * 1.16, 'saten', TUR); for (let q = 0; q < 5; q++) K.kutu(0.8, 0.9, 0.03, 0.2 + q * 0.95, y + 2.1, s * 1.16, 'saten', 0x22343c); } K.kure(0.16, 4.92, y + 2.4, 0, 'isik', 0xfff2d2, { s: 10 }); } else if (tur === 'acik') { for (const s of [-1, 1]) K.kutu(9.9, 1.2, 0.09, 0, y + 1.7, s * 1.2, 'saten', 0x5a3f2c); for (const s of [-1, 1]) K.kutu(0.09, 1.2, 2.4, s * 4.95, y + 1.7, 0, 'saten', 0x5a3f2c); K.kutu(9.7, 0.5, 2.2, 0, y + 1.8, 0, 'duz', 0x26241f, { daralt: 0.25 }); } else { K.kutu(9.9, 2.5, 2.44, 0, y + 2.35, 0, 'tahta', 0x6a3f2c); K.kutu(10.1, 0.16, 2.7, 0, y + 3.66, 0, 'boyaSac', KAY); for (const s of [-1, 1]) { K.kutu(2.2, 2.2, 0.06, 0, y + 2.3, s * 1.25, 'tahta', 0x55321f); K.kutu(0.06, 2.2, 0.08, -1.1, y + 2.3, s * 1.28, 'metal', 0x3a3f3e); } } b.carp(0, y + 1.9, 0, 10.4, 3.6, 2.5); }, { ad: 'vagon', yik: [10.6, 2.7, 340] });
  ['lok', 'kapali', 'kapali', 'sarnic', 'acik', 'kapali'].forEach((t, i) => vagon(-66 - i * 11.6, t)); vagon(96, 'acik');
  donatim(S, -96, -1240.5, (b, K) => { K.kutu(44, 1.0, 5.2, 0, 0.35, 0, 'beton', BET, { atla: 'alt' }); K.kutu(44, 0.02, 0.35, 0, 0.862, -2.3, 'saten', 0xd9b23a); for (let i = 0; i < 6; i++) { K.cubuk([-18 + i * 7.2, 0.8, 0], [-18 + i * 7.2, 4.1, 0], 0.09, 'metal', 0x4a5256); K.kutu(7.3, 0.12, 4.6, -18 + i * 7.2, 4.2, 0, 'boyaSac', KAY, { rx: 0.05 }); b.carp(-18 + i * 7.2, 2, 0, 0.2, 4, 0.2); } b.tabela(K, 0, 3.6, -0.1, 6, 0.6, 'DRENOVA YÜK İSTASYONU', { ...TB, lamba: false }); S.icZeminler.push(zeminKaydi(-96, -1240.5, 0, 22, 2.6, Y0 + 0.86, Y0 + 3, { acik: true })); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.kutu(2.4, 0.24, 0.5, s * 23.1, 0.1 + i * 0.26, 0, 'beton', BETK, { daralt: 0 }); for (let i = 0; i < 9; i++) { K.kutu(1.1, 0.8, 0.8, -12 + (i % 5) * 1.5, 1.26 + (i > 4 ? 0.82 : 0), 1.4, 'tahta', 0x4f5a45); } b.carp(-9, 1.6, 1.4, 7.4, 1.8, 0.9); }, { y: Y0, ad: 'peron' });

  /* ---------- zırhlı parkı ---------- */
  { const { x, z } = ZIRHLI_PARK; for (const q of [-1, 0, 1]) donatim(S, x + q * 17, z, (b, K) => { K.kutu(17.02, 0.24, 30, 0, -0.06, 0, 'beton', 0x7d817c, { atla: 'alt' }); for (let i = 0; i < 3; i++) K.kutu(0.14, 0.006, 8, -5.6 + i * 5.6, 0.064, -9, 'saten', 0xd9b23a); }, { y: Y0, ad: 'park' });
    for (const q of [-1, 1]) donatim(S, x + q * 13, z - 10.5, (b, K) => { for (const s of [-1, 1]) for (const e of [-4.4, 4.4]) K.cubuk([s * 12.2, 0, e], [s * 12.2, 4.6, e], 0.12, 'metal', 0x4a5256); K.kutu(25.4, 0.16, 10, 0, 4.75, 0, 'boyaSac', KAY, { rx: 0.04 }); K.kutu(25, 3.6, 0.12, 0, 1.9, -4.8, 'boyaSac', SAC); b.carp(0, 1.9, -4.8, 25, 3.8, 0.3); for (const s of [-1, 1]) b.carp(s * 12.2, 2, 4.4, 0.3, 4, 0.3); b.isik(0, 4.2, 0, { guc: 18, menzil: 16, dis: true, renk: 0xdfe9ff }); }, { y: Y0, ad: 'sundurma', yik: [25.6, 10.4, 380] });
    { const { x: X, z: Z, g, d } = SEVK_ALANI; for (const q of [-1, 0, 1]) donatim(S, X, Z + q * d / 3, (b, K) => { K.kutu(g, 0.24, d / 3 + 0.02, 0, -0.06, 0, 'beton', 0x7d817c, { atla: 'alt' }); if (q < 1) for (let i = 0; i < 5; i++) K.kutu(0.13, 0.006, d / 3 - 2, -9.5 + i * 4.6, 0.064, 0, 'saten', 0xd9b23a); for (const s of [-1, 1]) { if (q) continue; K.cubuk([s * (g / 2 - 0.3), 0, 0], [s * (g / 2 - 0.3), 7.2, 0], 0.09, 'metal', 0x4a5256); K.kutu(0.9, 0.16, 0.34, s * (g / 2 - 0.8), 7.2, 0, 'metal', 0x3a4044); b.carp(s * (g / 2 - 0.3), 3, 0, 0.25, 6, 0.25); } if (!q) b.isik(0, 7, 0, { guc: 22, menzil: 22, dis: true, renk: 0xdfe9ff }); }, { y: Y0, ad: 'sevk-alani' }); yolSerit(S, [[X + g / 2, Z + 16], [-122, Z + 16]], 7, { cizgi: false }); S.yolAlanlari.push(zeminKaydi(X, Z, 0, g / 2, d / 2, 0, 0)); }
    yolSerit(S, [[x, z + 15], [-40, -1236]], 7, { cizgi: false }); S.yolAlanlari.push(zeminKaydi(x, z, 0, 26, 15, 0, 0)); S.noktalar.zirhli = new THREE.Vector3(x, Y0, z + 8); }

  /* ---------- orman ve kaya ---------- */
  orman(-222, -1020, 34, 70, 15); orman(228, -1020, 34, 80, 15); orman(-226, -1140, 30, 120, 20); orman(232, -1160, 30, 120, 18); orman(-150, -1310, 60, 30, 9, [3, 1, 2]); orman(190, -1325, 50, 26, 7); orman(-120, -1435, 180, 26, 14); orman(110, -1435, 180, 26, 14); orman(-70, -950, 60, 14, 6); orman(80, -950, 60, 14, 6); orman(-60, -170, 60, 90, 9, [2, 3]); orman(70, -190, 60, 90, 9, [2, 3]);
  for (let i = 0; i < 9; i++) agac(-128 - i * 6.5, -1080, 0.85 + rn() * 0.2, 1); for (let i = 0; i < 8; i++) agac(130 + i * 7, -1080, 0.85 + rn() * 0.2, 1);
}

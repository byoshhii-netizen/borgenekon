/* ============================================================
   Evler.js — İÇİ DÖŞELİ, HER ODASINA GİRİLEN EVLER

   Köydeki ve kasabadaki evler aynı plan mantığından çıkar ama
   hiçbiri ötekinin kopyası değildir: ayna, kat, cephe, çatı,
   cumba/balkon, renk ve eşya takımı tariften gelir.

   Plan (dışarıdan bakınca, ön cephe +Z):
     sol ön  : salon (dış kapı buraya açılır)
     sol arka: yatak odası
     sağ     : mutfak; iki katlıysa merdiven sağ duvarda
     üst kat : sofa, büyük oda, küçük oda, balkon ya da cumba
   ============================================================ */

import { Yapi, YON } from './Mimar.js';
import * as E from './Esya.js';
import { esyaYaz } from './EsyaKaydi.js';

const PI = Math.PI, KT = 0.28;
const TAKIM = [
  { koltuk: 0x7b4a3a, perde: 0xb5683c, yatak: 0x7c3b34, mutfak: 0xb9c4b0, ic: 0xe6dcc6 },
  { koltuk: 0x3f5a52, perde: 0x5a7a6a, yatak: 0x34556b, mutfak: 0xd0b48a, ic: 0xdfe0cf },
  { koltuk: 0x8a6a34, perde: 0x8f3a34, yatak: 0x5f4a72, mutfak: 0x8fa9b4, ic: 0xead9bd },
  { koltuk: 0x5a4a6a, perde: 0x3f5f86, yatak: 0x86602c, mutfak: 0xc98a72, ic: 0xd9d6cc }
];

/**
 * @param {object} S sahip (arazi, nesne, carpisanlar, icZeminler, etkilesimler)
 * @param {object} t {x,z,aci,g,d,kat,renk,cati,ay,tur,kepenk,kapiRenk,arkaKapi,ust:'balkon'|'cumba'|null,no,uyku,sacak,etek}
 */
export function evKur(S, t) {
  const { g, d, kat = 1, ay = 1, no = 0 } = t, T = TAKIM[no % 4], h = 3.0, KAL = 0.24, H = h + KAL;
  const b = new Yapi(S, { x: t.x, z: t.z, aci: t.aci ?? 0, g, d, ad: t.ad ?? 'ev', y: t.y ?? null, gorus: 26 });
  const X = (v) => v * ay, sagY = ay * PI / 2, solY = -sagY;
  const dis = t.renk ?? 0xd8c9aa, tur = t.tur ?? 'siva', kp = t.kepenk ?? null, kr = t.kapiRenk ?? 0x8a6238;
  const sove = tur === 'siva' ? 0xf0e7d4 : 0xc9bfa8, etek = { h: 0.55, tur: 'tas', renk: t.etek ?? 0x8b8375 };
  const O = { dis, ic: T.ic, tur, etek: tur === 'tas' ? null : etek, k: KT };
  const P = (m, w = 1.2, ek = {}) => ({ tur: 'pencere', m, g: w, alt: 0.95, ust: 2.2, kepenk: kp, sove, perde: T.perde, isikli: ((no * 7 + Math.round(m * 10)) & 3) !== 0, ...ek });
  const cift = kat > 1, px = X(g * 0.08), kapiX = -g * 0.22;
  const duvarX = g / 2 - KT;                       // iç yüz
  b.temel({ tur: 'tas', renk: t.etek ?? 0x8b8375, zemin: 'ahsap', zeminRenk: 0xa07c52, tavan: h });

  /* ---------------- zemin kat duvarları ---------------- */
  const onAc = [{ tur: 'kapi', m: X(kapiX), g: 1.12, ust: 2.42, tepe: 0.34, renk: kr, sacak: t.sacak ?? 'kiremit', lamba: true, lambaX: ay * 0.95 }, P(X(g * 0.24), 1.35, { cicek: no % 2 ? 1 + no : 0 })];
  if (g > 10.5) onAc.push(P(X(-g * 0.4), 0.8));
  const arkaAc = [P(X(g * 0.24), 1.2)];             // arka duvarda x ters döner
  if (t.arkaKapi !== false) arkaAc.push({ tur: 'kapi', m: -X(g * 0.26), g: 1.02, ust: 2.12, renk: kr, sacak: t.sacak ?? 'kiremit', kanat: 'ahsap' });
  const sagAc = cift ? [P(0, 0.7, { alt: 1.5, ust: 2.2, perde: null })] : [P(d * 0.2, 1.1), ...(t.arkaKapi === false ? [P(-d * 0.3, 0.5, { alt: 1.55, ust: 2.15, perde: null, kepenk: null })] : [])];
  const solAc = [P(d * 0.24, 1.2), P(-d * 0.24, 1.2)];
  b.duvar({ ...O, x: 0, z: d / 2 - KT / 2, yon: YON.on, uzun: g, h, ac: onAc });
  b.duvar({ ...O, x: 0, z: -d / 2 + KT / 2, yon: YON.arka, uzun: g, h, ac: arkaAc });
  /* yan duvar ekseni: sağda X arkaya, solda öne akar; mesafeler işaretle düzeltilir */
  const yanDuvar = (s, ac, y, hh, o = O) => b.duvar({ ...o, x: s * (g / 2 - KT / 2), z: 0, yon: s > 0 ? YON.sag : YON.sol, uzun: d - 2 * KT, h: hh, y, ac: ac.map((a) => ({ ...a, m: s > 0 ? -a.m : a.m })) });
  yanDuvar(ay, sagAc, 0, h); yanDuvar(-ay, solAc, 0, h);
  b.basamak(X(kapiX), d / 2 + 0.02, 0, 1.9);
  if (t.arkaKapi !== false) b.basamak(X(g * 0.26), -d / 2 - 0.02, PI, 1.5, { sahanlik: 0.7 });

  /* ---------------- iç bölmeler ---------------- */
  const IC = { dis: T.ic, ic: T.ic, tur: 'boya', k: 0.14, dip: 0.94 }, zb = -d * 0.06;
  const oda = (m, w = 1.06, ek = {}) => ({ tur: 'kapi', m, g: w, ust: 2.08, kanat: 'oda', renk: 0xa5825a, sinir: 1.5, ...ek });
  /* salon-mutfak duvarı: öne yakın kemerli açıklık, arkada oda kapısı yok */
  b.duvar({ ...IC, x: px, z: 0, yon: YON.sag, uzun: d - 2 * KT, h, ac: [{ tur: 'bos', m: cift ? -(d / 2 - KT - 3.35) : -d * 0.2, g: 1.25, ust: 2.2, kasa: 0x946b42 }] });
  const solIc = -g / 2 + KT, odaG = g * 0.08 + g / 2 - KT - 0.07, odaMx = X(solIc + odaG / 2);
  b.duvar({ ...IC, x: odaMx, z: zb, yon: YON.on, uzun: odaG, h, ac: [oda(X(odaG / 2 - 0.82))] });

  /* ---------------- salon ---------------- */
  const I = b.i, sx = X(solIc);
  const salonZ = (d / 2 - KT + zb) / 2 + 0.0;
  E.koltuk(b, sx + X(0.46), salonZ + 0.05, sagY, { renk: T.koltuk, g: Math.min(2.0, d * 0.22) });
  E.hali(b, X(solIc + 1.75), salonZ, 1.5, 2.0, no, 0);
  E.masa(b, X(solIc + 1.75), salonZ, PI / 2, { g: 0.95, d: 0.5, h: 0.42, ust: (K, y) => { K.kutu(0.5, 0.004, 0.3, 0, y + 0.003, 0, 'kumas', 0xf3ecd8); E.cayBardagi(K, 0.14, y + 0.005, 0.06); E.cayBardagi(K, -0.2, y + 0.005, -0.07); E.tabak(K, -0.02, y + 0.005, 0.02, 0.08, 0xb98a3a); } });
  E.tv(b, X(g * 0.08 - 0.07 - 0.3), d * 0.2 + Math.max(1.35, d * 0.15), -sagY, {});
  E.saat(I, X(solIc + 0.9), 2.05, zb + 0.072, 0); E.cerceve(I, X(solIc + 1.9), 1.75, zb + 0.072, 0, 0.62, 0.46, no); esyaYaz(b, I, 'saat', [X(solIc + 0.9), 2.05, zb + 0.09]); esyaYaz(b, I, 'cerceve', [X(solIc + 1.9), 1.75, zb + 0.09], { no });
  E.saksi(b, X(solIc + 0.35), d / 2 - KT - 0.4, { boy: 0.62 });
  for (let i = 0; i < 4; i++) I.kutu(0.05, 0.02, 0.06, X(kapiX + 0.95 + i * 0.14), 1.75, d / 2 - KT - 0.03, 'metal', 0x9a8c60);
  I.kutu(0.62, 0.09, 0.02, X(kapiX + 1.16), 1.76, d / 2 - KT - 0.012, 'cila', 0x7a5a36); I.kutu(0.3, 0.7, 0.1, X(kapiX + 1.02), 1.38, d / 2 - KT - 0.07, 'kumas', 0x46503a, { daralt: 0.3 });
  E.lamba(b, X(solIc + odaG / 2), h, salonZ, { renk: T.perde, guc: 5.5, menzil: 9 });

  /* ---------------- yatak odası ---------------- */
  const yz = (zb - d / 2 + KT) / 2;
  E.karyola(b, X(-g * 0.26), -d / 2 + KT + 1.06, 0, { renk: T.yatak, cift: odaG > 4.6 });
  if (t.uyku) b.etkilesim('yatak', X(-g * 0.26), 0, -d / 2 + KT + 1.15, 2.2, 'UYU', { yaw: b.aci });
  E.gardirop(b, X(solIc + odaG - 0.36), yz - 0.35, -sagY, { g: Math.min(1.5, d * 0.17), renk: 0x8a643a });
  I.kutu(0.42, 0.45, 0.36, X(-g * 0.26 - 0.98), 0.225, -d / 2 + KT + 0.3, 'cila', 0x8a643a); I.kutu(0.36, 0.14, 0.01, X(-g * 0.26 - 0.98), 0.33, -d / 2 + KT + 0.485, 'cila', 0x6b4c2e);
  I.torna([[0.06, 0], [0.05, 0.02], [0.015, 0.03], [0.015, 0.16], [0.001, 0.16]], X(-g * 0.26 - 0.98), 0.45, -d / 2 + KT + 0.3, 'metal', 0xb9a36a, { s: 10 }); I.torna([[0.11, 0], [0.06, 0.13]], X(-g * 0.26 - 0.98), 0.58, -d / 2 + KT + 0.3, 'kumas', 0xe9cf9a, { s: 12 });
  E.hali(b, X(-g * 0.26 + 0.2), zb - 0.85, 1.7, 0.9, no + 2);
  E.cerceve(I, X(-g * 0.26 + 1.25), 1.7, -d / 2 + KT + 0.004, 0, 0.5, 0.38, no + 3);
  E.lamba(b, X(-g * 0.26), h, yz, { ciplak: no % 2 === 0, isik: false });

  /* ---------------- mutfak / merdiven ---------------- */
  const mutG = g / 2 - KT - g * 0.08 - 0.07, mox = X(g * 0.08 + 0.07);
  let delik = null, mer = null;
  if (cift) {
    const mz = Math.min(2.6, d / 2 - KT - 0.95), mx = X(duvarX - 0.6);
    mer = { x: mx, z: mz, yon: PI, g: 1.05, h: H };
    delik = b.merdiven({ ...mer, korkuluk: ay });      // yon=π: yerel +X dünya -X
    E.mutfak(b, mox + X(0.31), d / 2 - KT - 0.95, sagY, { g: 1.8, renk: T.mutfak, pencere: -1 });
    I.kutu(0.9, 0.9, 0.7, mx, 0.45, mz - 3.4, 'cila', 0x8a643a); I.kutu(0.02, 0.1, 0.03, mx - X(0.46), 0.5, mz - 3.3, 'metal', 0xc2ab6a);
  } else {
    E.mutfak(b, X(duvarX - 0.31), d * 0.2, -sagY, { g: 2.4, renk: T.mutfak, pencere: 2 });
    E.buzdolabi(b, X(duvarX - 0.34), d * 0.2 - 1.6, -sagY);
  }
  if (cift) E.buzdolabi(b, mox + X(0.34), d / 2 - KT - 2.24, sagY);
  E.masa(b, mox + X(mutG * (cift ? 0.34 : 0.32)), cift ? -d * 0.19 : -d * 0.02, PI / 2, { g: 1.1, d: 0.72, ortu: [0xd9e2d0, 0xe6d6c4, 0xcfdbe2, 0xe9e2b8][no % 4], ust: (K, y) => { E.ekmek(K, 0.28, y, 0.05, 0.3, 0.9); E.tabak(K, -0.25, y, 0.12, 0.11, 0x2c2a22); E.tabak(K, -0.2, y, -0.17, 0.1, 0xe9e4cc); E.cayBardagi(K, 0.05, y, -0.2); K.torna([[0.001, 0], [0.05, 0], [0.075, 0.1], [0.04, 0.17], [0.05, 0.22]], 0.02, y, 0.05, 'parlak', 0x9fb8c0, { s: 12 }); } });
  const mtx = mox + X(mutG * (cift ? 0.34 : 0.32)), mtz = cift ? -d * 0.19 : -d * 0.02;
  E.sandalye(b, mtx, mtz + 0.82, PI); E.sandalye(b, mtx, mtz - 0.82, 0); 
  E.lamba(b, mtx, h, mtz, { guc: 4.5, menzil: 8, renk: 0xe8e2d0 });
  if (t.arkaKapi === false && !cift) {
    /* banyo: arka köşe */
    const bg = Math.min(mutG - 0.1, 2.2), bd = 1.75, bx = X(duvarX - bg / 2), bz = -d / 2 + KT + bd / 2;
    b.duvar({ ...IC, x: bx, z: -d / 2 + KT + bd, yon: YON.on, uzun: bg, h, k: 0.1, icTur: 'fayans', ic: 0xdfeaea, ac: [oda(X(-bg / 2 + 0.62), 1.02)] });
    b.duvar({ ...IC, x: X(duvarX - bg), z: bz, yon: ay > 0 ? YON.sol : YON.sag, uzun: bd, h, k: 0.1, icTur: 'fayans', ic: 0xdfeaea });
    I.kutu(bg - 0.06, 0.012, bd - 0.06, bx, 0.007, bz, 'karo', 0xc9d2d0);
    E.alaturka(b, X(duvarX - 0.4), bz - bd / 2 + 0.38, 0); E.lavabo(b, X(duvarX - bg + 1.2), bz - bd / 2 + 0.24, 0);
  }

  /* ---------------- üst katlar ---------------- */
  for (let q = 1; q < kat; q++) {
    const y = q * H;
    b.doseme(y, { delik, zeminRenk: 0xa07c52, tavanRenk: 0xe2dccd, g: g + 0.02, d: d + 0.02 });
    b.d.kutu(g + 0.1, 0.12, 0.05, 0, y - 0.1, d / 2 + 0.025, 'siva', sove); b.d.kutu(g + 0.1, 0.12, 0.05, 0, y - 0.1, -d / 2 - 0.025, 'siva', sove);
    for (const s of [-1, 1]) b.d.kutu(0.05, 0.12, d, s * (g / 2 + 0.025), y - 0.1, 0, 'siva', sove);
    const OU = { ...O, etek: null, y }, cum = t.ust === 'cumba' && q === 1, bal = t.ust === 'balkon' || (t.ust && q > 1);
    const cg = Math.min(3.0, g * 0.3), cx = X(-g * 0.2);
    const on = [P(X(g * 0.24), 1.3)];
    if (cum) on.push({ tur: 'bos', m: cx, g: cg - 0.5, ust: 2.35, kasa: 0x946b42 });
    else if (bal) on.push({ tur: 'kapi', m: cx, g: 1.08, ust: 2.15, kanat: 'camli', renk: 0xe6e0d2, kasaRenk: 0xe6e0d2 }, P(cx - X(1.35), 1.0));
    else on.push(P(cx, 1.3), ...(g > 10.5 ? [P(X(-g * 0.4), 0.8)] : []));
    b.duvar({ ...OU, x: 0, z: d / 2 - KT / 2, yon: YON.on, uzun: g, h, ac: on });
    b.duvar({ ...OU, x: 0, z: -d / 2 + KT / 2, yon: YON.arka, uzun: g, h, ac: [P(X(g * 0.24), 1.2), P(-X(g * 0.3), 1.0)] });
    yanDuvar(ay, [P(0, 0.9, { alt: 1.2, ust: 2.2, perde: null })], y, h, { ...O, etek: null }); yanDuvar(-ay, solAc, y, h, { ...O, etek: null });
    /* bölmeler */
    b.duvar({ ...IC, y, x: px, z: 0, yon: YON.sag, uzun: d - 2 * KT, h, ac: [oda(-d * 0.24), oda(d * 0.27)] });
    b.duvar({ ...IC, y, x: odaMx, z: zb, yon: YON.on, uzun: odaG, h });
    /* boşluk korkuluğu */
    if (delik) { const kx = delik.x - X(delik.g / 2 + 0.02), z1 = delik.z + delik.d / 2, z0 = delik.z - delik.d / 2 + 0.95; b.korkuluk([[X(duvarX) , z1 + 0.03], [kx, z1 + 0.03], [kx, z0]], y, { tur: 'cila', renk: 0x946b42, h: 0.92, eng: q === kat - 1 }); }
    if (q < kat - 1) b.merdiven({ ...mer, y, korkuluk: ay });
    /* balkon */
    if (cum) {
      const cd = 0.85, cz = d / 2 + cd / 2;
      b.d.kutu(cg, 0.2, cd + 0.06, cx, y - 0.1, cz - 0.03, 'tahta', 0x946b42); b.carp(cx, y - 0.1, cz, cg, 0.2, cd, { tavan: true });
      for (const s of [-1, 0, 1]) b.d.profil([[0, 0], [cd, 0], [cd, -0.12], [0.1, -0.75], [0, -0.75]], 0.12, cx + s * (cg / 2 - 0.12), y - 0.2, d / 2, 'cila', 0x7a5836, { ry: -PI / 2 });
      const OC = { ...OU, tur: 'tahta', dis: t.cumbaRenk ?? 0x8a5f38, k: 0.12 }, cp = (m, w) => P(m, w, { kepenk: null, sove: 0x7a5836, alt: 0.75, ust: 2.15 });
      b.duvar({ ...OC, x: cx, z: d / 2 + cd - 0.06, yon: 0, uzun: cg, h, ac: [cp(-cg * 0.23, cg * 0.36), cp(cg * 0.23, cg * 0.36)] });
      for (const s of [-1, 1]) b.duvar({ ...OC, x: cx + s * (cg / 2 - 0.06), z: d / 2 + (cd - 0.12) / 2, yon: s * PI / 2, uzun: cd - 0.12, h, ac: [cp(0, 0.42)] });
      b.d.kutu(cg + 0.24, 0.1, cd + 0.2, cx, y + h - 0.02, cz + 0.04, 'tahta', 0x7a5836);
      if (q === kat - 1 || kat > 2) b.d.kutu(cg + 0.3, 0.06, cd + 0.36, cx, y + h + 0.13, cz + 0.06, 'kiremit', 0xa9654c, { rx: 0.2 });
      E.sedir(b, cx, d / 2 + 0.4 - 0.1, PI, { y, g: cg - 0.75, renk: T.koltuk, desen: no });
    } else if (bal) {
      const bg = Math.min(4.2, g * 0.42), bd = 1.35, bx = cx - X(0.35);
      b.d.kutu(bg, 0.18, bd, bx, y - 0.11, d / 2 + bd / 2, 'beton', 0xbdb5a5, { kat: { ust: 'karo' } }); b.carp(bx, y - 0.11, d / 2 + bd / 2, bg, 0.18, bd, { tavan: true });
      for (const s of [-1, 1]) b.d.profil([[0, 0], [bd * 0.8, 0], [0, -0.5]], 0.14, bx + s * (bg / 2 - 0.3), y - 0.2, d / 2, 'beton', 0xb0a898, { ry: -PI / 2 });
      const a = bg / 2 - 0.04, zz = d / 2 + bd - 0.05; b.korkuluk([[bx - a, d / 2 + 0.03], [bx - a, zz], [bx + a, zz], [bx + a, d / 2 + 0.03]], y - 0.02, { h: 0.98 });
      camasir(b, bx - a + 0.1, bx + a - 0.1, y + 1.62, d / 2 + bd * 0.62, no);
      E.saksi(b, bx + X(a - 0.3), d / 2 + bd - 0.32, { y: y - 0.02, h: 0.24, boy: 0.4 }); E.tabure(b, bx - X(a - 0.4), d / 2 + 0.5, { y: y - 0.02 });
    }
    /* üst kat eşyası: büyük oda (ön), yatak odası (arka) */
    E.sedir(b, sx + X(0.4), salonZ, sagY, { y, g: Math.min(2.4, d * 0.27), renk: T.yatak, desen: no + 1 }); E.hali(b, X(solIc + 1.9), salonZ, 1.7, 2.3, no + 1, 0, y);
    E.masa(b, X(solIc + 1.9), salonZ, 0, { y, g: 0.7, d: 0.7, h: 0.36, ust: (K, yy) => { K.torna([[0.001, 0], [0.24, 0.004], [0.27, 0.02], [0.001, 0.012]], 0, yy, 0, 'metal', 0xc08a4a, { s: 18 }); E.caydanlik(K, 0, yy + 0.015, 0, 0.8); E.cayBardagi(K, 0.17, yy + 0.015, 0.05); E.cayBardagi(K, -0.12, yy + 0.015, 0.14); } });
    E.raf(b, X(g * 0.08 - 1.4), zb + 0.24, 0, { y, g: 1.3, h: 1.8, d: 0.3, n: 4, icerik: (K, yy, k, gg) => kitaplar(K, yy, gg, k + no) }); esyaYaz(b, I, 'kitap', [X(g * 0.08 - 1.4), y + 1.15, zb + 0.34]);
    E.karyola(b, X(-g * 0.26), -d / 2 + KT + 1.06, 0, { y, renk: T.perde, cift: odaG > 4.6 }); E.gardirop(b, X(solIc + 0.34), yz + 0.15, sagY, { y, g: 1.3, renk: 0x946b42 });
    I.kutu(0.9, 0.5, 0.5, X(g * 0.08 - 0.75), y + 0.25, -d / 2 + KT + 0.3, 'cila', 0x6b4c2e); I.kutu(0.92, 0.05, 0.52, X(g * 0.08 - 0.75), y + 0.52, -d / 2 + KT + 0.3, 'cila', 0x8a643a);
    E.lamba(b, X(solIc + odaG / 2), y + h, salonZ, { renk: T.perde, guc: 5, menzil: 8 }); E.lamba(b, X(-g * 0.26), y + h, yz, { ciplak: true, isik: false }); E.lamba(b, mox + X(mutG * 0.32), y + h, 0, { ciplak: true, guc: 4, menzil: 7, isik: true });
    E.cerceve(I, mox + X(0.004), y + 1.7, 0, sagY, 0.6, 0.45, no + 2); E.hali(b, mox + X(mutG * 0.28), 0, 1.1, 2.6, no + 3, 0, y);
    I.kutu(0.36, 0.78, 1.1, mox + X(0.19), y + 0.39, 0, 'cila', 0x8a643a); I.kutu(0.4, 0.03, 1.14, mox + X(0.2), y + 0.795, 0, 'mermer', 0xd8d2c4); E.saksi(b, mox + X(0.2), 0.3, { y: y + 0.81, h: 0.18, boy: 0.34 }); b.carp(mox + X(0.19), y + 0.4, 0, 0.36, 0.8, 1.1);
  }

  /* ---------------- çatı ---------------- */
  const cy = (kat - 1) * H + h, renkC = t.catiRenk ?? [0xa9654c, 0x9f5c46, 0xb07355, 0x95584a][no % 4];
  if (t.cati === 'duz') {
    b.duzCati(cy, { renk: dis, tur }); b.suDeposu(-g * 0.3, -d * 0.24, { renk: [0x3f6fa0, 0x8c8f8a][no % 2] }); b.gunesEnerjisi(X(g * 0.16), -d * 0.16, b.aci > 1 ? 0 : PI); b.canakAnten(X(g * 0.38), d * 0.3, 0.6);
  } else if (t.cati === 'besik') { b.besikCati(cy, { duvar: dis, tur, renk: renkC, egim: t.egim ?? 0.42, mal: t.catiMal ?? 'kiremit' }); b.baca(X(g * 0.22), -d * 0.16, { h: 0.9 }); b.antenDirek(X(-g * 0.3), 0.1); }
  else { b.kirmaCati(cy, { renk: renkC }); b.baca(X(g * 0.2), -d * 0.14, { h: 0.95 }); if (no % 2) b.canakAnten(X(-g * 0.2), d * 0.3, 0.4); else b.antenDirek(X(-g * 0.12), 0); }
  b.inis(X(g / 2 + 0.06), d / 2 - 0.16, cy, ay); b.inis(X(-g / 2 - 0.06), -d / 2 + 0.16, cy, -ay);

  /* ---------------- cephe ayrıntısı ---------------- */
  const D = b.d;
  D.it(0, 0, d / 2, 0); b.sayac(D, X(-g / 2 + 0.45), 0.0); D.cek();
  D.it(X(g / 2), 0, 0, sagY); if (no % 3 !== 1) b.klima(D, X(d * (cift ? 0.32 : -0.16)), 2.3, 0); D.cek();
  /* ön köşe taşları */
  if (tur === 'siva' && t.koseTas !== false) for (const s of [-1, 1]) for (let i = 0; i * 0.42 < cy - 0.2; i++) { const w = i % 2 ? 0.34 : 0.24; D.kutu(w, 0.36, 0.03, s * (g / 2 - w / 2 + 0.015), 0.8 + i * 0.42, d / 2 + 0.013, 'tas', 0xb3a78f); D.kutu(0.03, 0.36, 0.58 - w, s * (g / 2 + 0.013), 0.8 + i * 0.42, d / 2 - (0.58 - w) / 2 + 0.013, 'tas', 0xb3a78f); if (0.8 + (i + 1) * 0.42 > cy - 0.1) break; }
  t.ek?.(b, X);
  S.siperler?.push({ konum: b.dunya(0, 0, d / 2 + 1.2), yuksek: 1.4 }, { konum: b.dunya(0, 0, -d / 2 - 1.2), yuksek: 1.4 });
  return b.bitir();
}

export function kitaplar(K, y, g, tohum = 0) {
  let x = -g / 2 + 0.05, i = tohum * 7;
  while (x < g / 2 - 0.08) {
    i++; const v = ((i * 37) % 23) / 23, w = 0.022 + v * 0.03, hh = 0.19 + ((i * 11) % 7) / 7 * 0.08;
    if (i % 13 === 0) { x += 0.12; continue; }
    K.kutu(w, hh, 0.17, x + w / 2, y + hh / 2, 0.02, 'saten', [0x7e2a24, 0x2f4a6a, 0x3f5c3a, 0xb08a3a, 0x4a3a56, 0xc9c0a4][i % 6]); K.kutu(w * 0.8, 0.02, 0.002, x + w / 2, y + hh * 0.75, 0.106, 'saten', 0xe6d9a8); x += w + 0.003;
  }
}
export function camasir(b, x0, x1, y, z, no = 0) {
  const K = b.d; K.cubuk([x0, y, z], [x1, y, z], 0.005, 'duz', 0xd8d4c8, { s: 4 });
  let x = x0 + 0.15, i = no; const R = [0xe8e4da, 0x7fa0b8, 0xb5463a, 0xd9c06a, 0x5f7a55, 0xd6a8b0];
  while (x < x1 - 0.35) { i++; const w = 0.32 + (i % 3) * 0.12, h = 0.45 + ((i * 5) % 4) * 0.12; K.kutu(w, h, 0.012, x + w / 2, y - h / 2, z, 'kumas', R[i % 6], { rx: ((i % 5) - 2) * 0.03, dip: 0.92 }); for (const s of [0.15, 0.85]) K.kutu(0.012, 0.05, 0.02, x + w * s, y, z, 'ahsap', 0xc9a060); x += w + 0.08; }
}

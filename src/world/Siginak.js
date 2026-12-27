/* ============================================================
   Siginak.js — YER ALTI SIĞINAĞI

   Yerel eksen: grup kökü çukurun merkezi, y=0 sığınak tabanı,
   +X içeriye doğru. Çukur → portal → çelik kapı → ana galeri →
   iki yanda çelik kapılı yan odalar (cephanelik, revir).
   Ölçüler BunkerAlanlari.js'ten gelir; arazi çukuru, iç zemin
   ve ses aynı sayılara bakar.
   ============================================================ */

import * as THREE from 'three';
import { Yapi, YON } from './Mimar.js';
import * as E from './Esya.js';
import { SiginakKapisi } from './BunkerKapisi.js';
import { KomutaOdasi } from './KomutaOdasi.js';
import { SIGINAK_ODA, CUKUR } from './BunkerAlanlari.js';
import { grubuBirlestir } from '../core/Birlestir.js';

const PI = Math.PI, BT = 0xa9a596, BK = 0x8b8779, DM = 0xb08a34, YS = 0x7f8c6c;

export function siginakKur(S, t) {
  const { x, z, aci, yatak, derinlik } = t, no = t.no, O = SIGINAK_ODA, Yo = O.yanOda;
  const dip = S.arazi.yukseklikHam(x, z) - derinlik;
  const b = new Yapi(S, { x, z, aci, g: 1, d: 1, y: dip, ad: 'siginak' + no, gorus: 26, cukur: 0 }), K = b.d, I = b.i;
  const oG = O.uzunluk, oD = O.genislik, oY = O.yukseklik, x0 = O.baslangic, x1 = x0 + oG, om = x0 + oG / 2;
  const kG = 2.6, kY = 2.25, kor0 = O.baslangic - 1.9, yx0 = x0 + Yo.baslangicX, yx1 = yx0 + Yo.uzunluk, ym = (yx0 + yx1) / 2, kapiX = kor0 + 0.62;
  const kt = (g, h, d, px, py, pz, r = BT, ek = null, mal = 'beton') => { K.kutu(g, h, d, px, py, pz, mal, r, ek); };
  const ktc = (g, h, d, px, py, pz, r, ek, c) => { kt(g, h, d, px, py, pz, r, ek); b.carp(px, py, pz, g, h, d, c); };

  /* ---------- çukur: taban, istinat duvarları, korkuluk ---------- */
  const cG = CUKUR.arka + CUKUR.on, cm = (CUKUR.on - CUKUR.arka) / 2, k2 = CUKUR.duvar, bG = CUKUR.merdivenGen;
  kt(cG + k2, 0.3, CUKUR.yan * 2 + k2, cm, -0.14, 0, 0x8f8a7c, null, 'parke');
  const dY = derinlik + 0.75, dM = dY / 2 - 0.4, tepe = derinlik + 0.35;
  const duvar = (g, d, px, pz) => { kt(g, dY, d, px, dM, pz, BT, { dip: 0.62 }); kt(g + 0.14, 0.1, d + 0.14, px, tepe + 0.05, pz, 0xbab4a4); b.carp(px, (tepe + 0.65) / 2, pz, g, tepe + 0.65, d); };
  const yp = (CUKUR.yan * 2 - bG) / 2 + k2;
  for (const s of [-1, 1]) {
    duvar(k2, yp, -CUKUR.arka - k2 / 2, s * (bG / 2 + yp / 2)); duvar(cG + k2, k2, cm + k2 / 2, s * (CUKUR.yan + k2 / 2));
    b.korkuluk([[-CUKUR.arka, s * (CUKUR.yan + k2 / 2)], [CUKUR.on, s * (CUKUR.yan + k2 / 2)]], tepe + 0.1, { h: 0.72, renk: DM, tip: 'yatay', eng: false });
    b.korkuluk([[-CUKUR.arka - k2 / 2, s * (bG / 2 + 0.1)], [-CUKUR.arka - k2 / 2, s * CUKUR.yan]], tepe + 0.1, { h: 0.72, renk: DM, tip: 'yatay', eng: false });
    const g2 = CUKUR.yan - (kG / 2 + 0.95); if (g2 > 0.2) duvar(k2, g2 + 0.06, CUKUR.on + k2 / 2, s * (CUKUR.yan - g2 / 2 + 0.03));
    /* istinat duvarı ayakları, drenaj borusu, kum torbası */
    for (let i = 0; i < 4; i++) K.kutu(0.3, derinlik + 0.1, 0.24, -CUKUR.arka + 1.4 + i * 3.2, derinlik / 2, s * (CUKUR.yan - 0.1), 'beton', BK, { dip: 0.65, daralt: 0.25 });
    for (let i = 0; i < 3; i++) K.silindir(0.05, 0.05, 0.1, -CUKUR.arka + 3 + i * 3.2, 0.5, s * (CUKUR.yan - 0.02), 'duz', 0x2a2723, { rx: PI / 2, s: 9 });
  }
  K.kutu(0.5, 0.02, CUKUR.yan * 2 - 0.4, -CUKUR.arka + 0.6, 0.02, 0, 'metal', 0x4b4b46); for (let i = 0; i < 30; i++) K.kutu(0.44, 0.024, 0.03, -CUKUR.arka + 0.6, 0.022, -CUKUR.yan + 0.4 + i * 0.29, 'duz', 0x1a1a18);

  /* ---------- merdiven: zemin fonksiyonundaki eğimle birebir ---------- */
  const bn = Math.round(derinlik / 0.2), be = CUKUR.merdiven / bn;
  for (let i = 0; i < bn; i++) { const y = derinlik * (i + 0.5) / bn, h = Math.min(y + 0.4, 0.9), px = -CUKUR.arka - (i + 0.5) * be; kt(be + 0.02, h, bG, px, y - h / 2, 0, 0xaaa494, { dip: 0.7 }); K.kutu(0.05, 0.02, bG - 0.1, px + be / 2 - 0.03, y + 0.004, 0, 'metal', i % 2 ? 0x6b6656 : DM); }
  const mX = -CUKUR.arka - k2 - (CUKUR.merdiven - k2) / 2;
  for (const s of [-1, 1]) {
    const pz = s * (bG / 2 + 0.2), L = CUKUR.merdiven - k2;
    kt(L, dY, 0.4, mX, dM, pz, BT, { dip: 0.62 }); kt(L, 0.1, 0.5, mX, tepe + 0.05, pz, 0xbab4a4); b.carp(mX, (tepe + 0.55) / 2, pz, L, tepe + 0.55, 0.4);
    const ez = s * (bG / 2 - 0.1); K.cubuk([-CUKUR.arka, 0.95, ez], [-CUKUR.arka - CUKUR.merdiven, derinlik + 0.95, ez], 0.028, 'metal', DM, { s: 9 }); K.cubuk([-CUKUR.arka, 0.55, ez], [-CUKUR.arka - CUKUR.merdiven, derinlik + 0.55, ez], 0.018, 'metal', DM, { s: 7 });
    for (let i = 0; i <= 5; i++) { const u = i / 5; K.cubuk([-CUKUR.arka - u * CUKUR.merdiven, u * derinlik, ez], [-CUKUR.arka - u * CUKUR.merdiven, u * derinlik + 0.96, ez], 0.022, 'metal', DM, { s: 8 }); }
    b.korkuluk([[-CUKUR.arka - k2, pz], [-CUKUR.arka - CUKUR.merdiven, pz]], tepe + 0.1, { h: 0.6, renk: DM, tip: 'yatay', eng: false });
  }

  /* ---------- portal ---------- */
  const pY = 3.25, yan = 0.95, pL = x0 - 0.1 - kor0;
  for (const s of [-1, 1]) {
    const pz = s * (kG / 2 + yan / 2); ktc(pL, pY, yan, kor0 + pL / 2, pY / 2, pz, BT, { dip: 0.7 });
    K.kutu(0.18, pY + 0.12, yan + 0.16, kor0 - 0.02, pY / 2, pz, 'beton', BK, { dip: 0.7 });
    for (let i = 0; i < 7; i++) K.kutu(0.012, 0.16, 0.2, kor0 - 0.116, 0.35 + i * 0.3, s * (kG / 2 + 0.13), 'saten', i % 2 ? 0x1c1c1a : 0xd9a52e);
  }
  kt(pL, pY - kY, kG + 0.02, kor0 + pL / 2, kY + (pY - kY) / 2, 0); b.carp(kor0 + pL / 2, kY + 0.3, 0, pL, 0.6, kG, { tavan: true });
  /* saçak + toprak örtü ağırlığı hissi veren dişler */
  K.kutu(1.5, 0.26, kG + 2.9, kor0 - 0.45, pY + 0.02, 0, 'beton', 0xb4ae9e); K.kutu(1.56, 0.07, kG + 2.96, kor0 - 0.45, pY + 0.18, 0, 'beton', 0x9a9586); for (const s of [-1, 1]) K.profil([[0, 0], [1.05, 0], [0, -0.75]], 0.24, kor0 - 0.1, pY - 0.11, s * (kG / 2 + 0.6), 'beton', BK, { ry: PI });
  K.it(kor0 - 0.11, 0, 0, -PI / 2); b.tabela(K, 0, 2.74, 0, 2.7, 0.5, no + ' NUMARALI SIĞINAK', { alt: t.ad, boy: 128, zemin: t.merkez ? '#6d1a16' : '#26301f', kenar: '#d9b05a', lamba: false }); K.cek();
  for (const s of [-1, 1]) { K.kutu(0.16, 0.1, 0.24, kor0 - 0.7, pY - 0.16, s * 0.9, 'saten', 0x3a3a36); K.kutu(0.12, 0.02, 0.2, kor0 - 0.7, pY - 0.215, s * 0.9, 'isik', 0xffdca8); }
  b.isik(kor0 - 0.9, 2.6, 0, { guc: 6, menzil: 9, dis: true });
  kt(pL + 0.4, 0.3, kG + 0.4, kor0 + pL / 2, -0.15, 0, 0x8b867a); K.kutu(0.3, 0.02, kG, kapiX, 0.008, 0, 'metal', 0x55554e);
  /* kapı kasası */
  for (const s of [-1, 1]) K.kutu(0.36, kY, 0.09, kapiX, kY / 2, s * (kG / 2 - 0.03), 'saten', 0x474e4a); K.kutu(0.36, 0.09, kG, kapiX, kY - 0.04, 0, 'saten', 0x474e4a);
  const kapi = new SiginakKapisi(b.grup, { x: kapiX, kapiG: kG - 0.14, kapiY: kY - 0.08, no });
  Object.assign(kapi, { ad: t.ad ?? 'MEVZİ', merkez: !!t.merkez }); S.carpisanlar.push(kapi.kutu);

  /* ---------- ana galeri kabuğu ---------- */
  kt(oG + 0.6, 0.3, oD + 0.6, om, -0.15, 0, 0x99948a, { atla: 'alt' }, 'karo'); kt(oG + 1, 0.4, oD + 1, om, oY + 0.2, 0, 0xb4b0a2); b.carp(om, oY + 0.2, 0, oG + 1, 0.4, oD + 1, { tavan: true });
  const DV = { dis: BK, ic: 0xc2beae, tur: 'beton', icTur: 'beton', k: 0.4, h: oY, dip: 0.75 }, cel = (m, g = 1.7) => ({ tur: 'kapi', ic: true, m, g, ust: 2.15, kanat: 'celik', renk: YS, kasaRenk: 0x59634a, cift: false, sinir: 1.55 });
  b.duvar({ ...DV, x: x0 - 0.2, z: 0, yon: YON.sol, uzun: oD, ac: [{ tur: 'bos', m: 0, g: kG, ust: kY }] });
  b.duvar({ ...DV, x: x1 + 0.2, z: 0, yon: YON.sag, uzun: oD + 0.8 });
  for (const s of [-1, 1]) {
    const yon = s > 0 ? 0 : PI, m = (ym - om) * s;
    b.duvar({ ...DV, x: om, z: s * (oD / 2 + 0.2), yon, uzun: oG, ac: [cel(m, 1.25)] });
    /* yan oda kabuğu */
    const yY = oY - 0.35, d = Yo.derinlik - 0.2, zm = s * (oD / 2 + 0.4 + d / 2); kt(Yo.uzunluk + 0.4, 0.3, d + 0.4, ym, -0.15, zm, 0x99948a, { atla: 'alt' }, 'karo'); kt(Yo.uzunluk + 0.8, 0.4, d + 0.6, ym, yY + 0.2, zm, 0xb4b0a2); b.carp(ym, yY + 0.2, zm, Yo.uzunluk + 0.8, 0.4, d + 0.6, { tavan: true });
    b.duvar({ ...DV, h: yY, x: ym, z: s * (oD / 2 + 0.4 + d + 0.2), yon, uzun: Yo.uzunluk + 0.8 }); for (const q of [-1, 1]) b.duvar({ ...DV, h: yY, x: ym + q * (Yo.uzunluk / 2 + 0.2), z: zm, yon: q > 0 ? YON.sag : YON.sol, uzun: d });
    /* yağlı boya kuşağı */
    for (const [a, c] of [[x0, ym - 0.72], [ym + 0.72, x1]]) { K.kutu(c - a, 1.05, 0.01, (a + c) / 2, 0.55, s * (oD / 2 - 0.004), 'saten', YS); K.kutu(c - a, 0.03, 0.014, (a + c) / 2, 1.08, s * (oD / 2 - 0.004), 'saten', 0xd9cf9a); }
    /* tavan altı: boru, kablo tavası */
    K.cubuk([x0, oY - 0.28, s * (oD / 2 - 0.2)], [x1, oY - 0.28, s * (oD / 2 - 0.2)], 0.06, 'metal', s > 0 ? 0x8a4a34 : 0x6f7f86, { s: 10 }); K.cubuk([x0, oY - 0.46, s * (oD / 2 - 0.13)], [x1, oY - 0.46, s * (oD / 2 - 0.13)], 0.03, 'metal', 0x8a8c84, { s: 8 });
    for (let i = 0; i < 6; i++) K.kutu(0.05, 0.36, 0.26, x0 + 1 + i * 2.6, oY - 0.3, s * (oD / 2 - 0.13), 'metal', 0x55554e, { daralt: 0 });
  }
  /* çelik tavan kirişleri + dikme */
  for (let i = 0; i < 5; i++) { const px = x0 + 1.5 + i * 3; K.kutu(0.2, 0.03, oD, px, oY - 0.22, 0, 'metal', 0x6a4a34); K.kutu(0.03, 0.2, oD, px, oY - 0.12, 0, 'metal', 0x6a4a34); for (const s of [-1, 1]) { K.kutu(0.18, oY - 0.2, 0.03, px, (oY - 0.2) / 2, s * (oD / 2 - 0.09), 'metal', 0x6a4a34, { dip: 0.7 }); K.kutu(0.03, oY - 0.2, 0.16, px, (oY - 0.2) / 2, s * (oD / 2 - 0.08), 'metal', 0x6a4a34, { dip: 0.7 }); } }
  /* havalandırma kanalı */
  K.kutu(oG - 1, 0.32, 0.44, om, oY - 0.4, 1.35, 'metal', 0x9aa09c); for (let i = 0; i < 6; i++) { K.kutu(0.05, 0.36, 0.48, x0 + 1.2 + i * 2.5, oY - 0.4, 1.35, 'metal', 0x7d837f); K.kutu(0.5, 0.012, 0.3, x0 + 2.3 + i * 2.5, oY - 0.565, 1.35, 'duz', 0x232622); }

  /* ---------- lambalar ---------- */
  const L = (px, py, pz, g, m, kafes = true) => { if (kafes) { K.kutu(0.7, 0.05, 0.16, px, py + 0.09, pz, 'saten', 0x59634a); K.kutu(0.6, 0.03, 0.07, px, py + 0.055, pz, 'isik', 0xffe6bc); for (let i = 0; i < 5; i++) K.kutu(0.01, 0.06, 0.15, px - 0.28 + i * 0.14, py + 0.05, pz, 'metal', 0x3a3d38); } return b.isik(px, py - 0.15, pz, { guc: m, menzil: g, renk: 0xffd0a0 }); };
  const lamba = [L(x0 + 2.4, oY - 0.33, -0.4, 13, 9), L(om, oY - 0.33, -0.4, 13, 9), L(x1 - 2.4, oY - 0.33, -0.4, 13, 9), L(ym, oY - 0.6, -(oD / 2 + 2.4), 9, 7), L(ym, oY - 0.6, oD / 2 + 2.4, 9, 7)];

  /* ---------- galeri eşyası ---------- */
  const zD = oD / 2;
  E.telsizMasasi(b, x0 + 1.6, zD - 0.45, PI); E.sandalye(b, x0 + 1.6, zD - 1.15, 0); E.haritaPanosu(I, x0 + 2.75, 1.85, zD - 0.004, PI, 0.9);
  E.tufekRafi(b, x0 + 1.15, -zD + 0.27, 0, 7); E.cephaneSandigi(b, x0 + 2.6, -zD + 0.32, 0, { kat: 2 });
  /* girişte hemen sağda: serpintiye çıkarken giyilen giysiler */ E.giysiAskisi(b, x1 - 3.4, -zD + 0.24, 0);
  /* arka: dinlenme köşesi, soba, gözetleme yarığı */
  E.soba(b, x1 - 1.0, -zD + 0.7, oY - 0.35, { ry: 0, renk: 0x3c3f36 }); I.kutu(0.06, 0.5, 2.3, x1 - 0.02, 1.7, 0.6, 'saten', 0x474e4a); I.kutu(0.07, 0.24, 2.0, x1 - 0.03, 1.7, 0.6, 'isik', 0x6f8fa6); for (let i = 0; i < 4; i++) I.kutu(0.09, 0.26, 0.04, x1 - 0.03, 1.7, -0.1 + i * 0.46, 'metal', 0x2c2f2c);
  E.kumTorbasi(I, x1 - 0.42, 0, 0.6, PI / 2, 4, 5); b.carp(x1 - 0.42, 0.4, 0.6, 0.36, 0.8, 2.2);
  I.it(x1 - 0.62, 0.86, 0.6, 0); I.cubuk([0, 0, 0], [0, 0.6, 0], 0.03, 'metal', 0x4b4f44); for (const s of [-1, 1]) I.silindir(0.045, 0.035, 0.32, 0.04, 0.66, s * 0.055, 'saten', 0x3e4633, { rz: PI / 2, s: 12 }); I.cek();
  if (yatak) {
    for (let r = 0; r < 2; r++) E.ranza(b, x1 - 4.6 + r * 1.6, zD - 1.06, PI, { sandik: false });
    b.etkilesim('yatak', x1 - 3.8, 0, zD - 1.5, 2.2, 'UYU', { yaw: aci, siginak: true });
    E.askerDolabi(b, x1 - 1.0, zD - 0.26, PI, 4);
  } else { E.cephaneSandigi(b, x1 - 1.2, zD - 0.35, PI, { kat: 3 }); E.cephaneSandigi(b, x1 - 2.3, zD - 0.35, PI, { kat: 2, yazi: '7.62×51  400 FŞ' }); E.varil(b, x1 - 3.3, zD - 0.45); E.varil(b, x1 - 3.95, zD - 0.45, { renk: 0x8a4a2a }); }
  /* yemek/dinlenme masası — merkezde komuta masasına yer açılır */
  const mt = t.merkez ? [x0 + 2.6, 0.3] : [om + 1.4, 0.0];
  if (!t.merkez) { E.masa(b, mt[0], mt[1], 0, { g: 2.2, d: 0.85, renk: 0x7c8864, ust: (Q, y) => { E.caydanlik(Q, -0.7, y, 0.05, 0.95); for (const [a, c] of [[0, 0.2], [0.4, -0.2], [-0.25, -0.22]]) E.cayBardagi(Q, a, y, c); Q.kutu(0.34, 0.03, 0.26, 0.75, y + 0.015, 0.05, 'cila', 0x8a5a30); E.ekmek(Q, 0.25, y, 0.15, 0.4, 0.9); for (let i = 0; i < 5; i++) Q.kutu(0.055, 0.002, 0.08, 0.05 + i * 0.05, y + 0.002 + i * 0.001, -0.05, 'saten', i % 2 ? 0xf2ead6 : 0xc9382e, { ry: i * 0.5 }); } }); E.bank(b, mt[0], 0.72, 0, { g: 2 }); E.bank(b, mt[0], -0.72, 0, { g: 2 }); }
  I.kutu(0.6, 0.85, 0.35, x1 - 0.25, 0.9, -1.5, 'saten', 0x6d756c); I.kutu(0.02, 0.7, 0.28, x1 - 0.56, 0.95, -1.5, 'saten', 0x8a9288); for (let i = 0; i < 6; i++) I.kutu(0.03, 0.07, 0.03, x1 - 0.58, 1.15 - Math.floor(i / 3) * 0.2, -1.58 + (i % 3) * 0.08, 'duz', 0x1a1a1a); I.kutu(0.012, 0.025, 0.025, x1 - 0.575, 1.24, -1.5, 'isik', 0x4fe07a);

  /* ---------- cephanelik (−Z) ---------- */
  const zc = -(oD / 2 + 0.4), dd = Yo.derinlik - 0.2;
  for (let i = 0; i < 3; i++) E.raf(b, yx0 + 0.95 + i * 1.62, zc - dd + 0.26, 0, { g: 1.55, h: 2.1, d: 0.46, demir: true, n: 4, icerik: (Q, y, k, gg) => { for (let j = 0; j < 3; j++) { Q.kutu(0.42, 0.27, 0.38, -gg / 2 + 0.25 + j * 0.47, y + 0.135, 0, 'saten', [0x59633f, 0x6a6440, 0x4f5a44][(j + k + i) % 3], { dip: 0.85 }); Q.kutu(0.24, 0.09, 0.004, -gg / 2 + 0.25 + j * 0.47, y + 0.14, 0.192, 'saten', 0xe6d690); } } });
  E.cephaneSandigi(b, yx0 + 0.32, zc - 1.0, PI / 2, { kat: 3 }); E.cephaneSandigi(b, yx0 + 0.32, zc - 2.1, PI / 2, { kat: 2, yazi: '7.62×51  400 FŞ' }); E.cephaneSandigi(b, yx1 - 0.32, zc - 0.9, -PI / 2, { kat: 2, renk: 0x6a6440, yazi: 'EL BOMBASI  24 AD' }); E.tufekRafi(b, yx1 - 0.26, zc - 2.25, -PI / 2, 7);
  /* ---------- revir (+Z) ---------- */
  const zr = oD / 2 + 0.4; E.hastaYatagi(b, ym - 0.9, zr + dd - 0.62, 0, { renk: 0x6b7150 }); E.ilacDolabi(b, yx1 - 0.28, zr + 1.25, -PI / 2); E.lavabo(b, yx1 - 0.26, zr + 2.7, -PI / 2); E.masa(b, yx0 + 0.42, zr + 1.3, PI / 2, { g: 1.1, d: 0.55, renk: 0xcfd3d0, ust: (Q, y) => { Q.kutu(0.9, 0.006, 0.4, 0, y + 0.004, 0, 'kumas', 0x7fb0a4); for (let i = 0; i < 6; i++) Q.kutu(0.012, 0.006, 0.15, -0.3 + i * 0.1, y + 0.012, 0, 'metal', 0xd7dad8); Q.torna([[0.001, 0], [0.06, 0.004], [0.09, 0.03]], 0.4, y, 0.05, 'metal', 0xcfd3d0, { s: 14 }); } });
  /* oda tabelaları */
  for (const [s, ad] of [[-1, 'CEPHANELİK'], [1, 'REVİR']]) { K.it(ym, 0, s * (oD / 2), s > 0 ? PI : 0); b.tabela(K, 0, 2.42, 0.0, 1.3, 0.24, ad, { lamba: false, zemin: s > 0 ? '#f1efe6' : '#6d1a16', yazi: s > 0 ? '#b01c18' : '#ffe9b0', kenar: s > 0 ? '#b01c18' : '#d9b05a' }); K.cek(); }
  /* yön okları (zeminde) */
  for (let i = 0; i < 4; i++) K.kutu(0.5, 0.004, 0.09, x0 + 0.8 + i * 1.1, 0.003, -0.4, 'saten', 0xd9b33a);

  b.bitir();
  /* ---------- komuta mevkii ---------- */
  let komuta = null;
  if (t.merkez) {
    komuta = new KomutaOdasi(b.grup, null, { odaMerkez: om, odaD: oD, dunyaKonum: new THREE.Vector3(x, dip, z), aci });
    for (const e of komuta.etkilesimler) S.etkilesimler.push(e);
    for (const k of komuta.carpisanlar) b.carp(komuta.kok.position.x + k.lx, k.y / 2, komuta.kok.position.z + k.lz, k.g, k.y, k.d, { esya: true });
    grubuBirlestir(komuta.kok, { golge: { castShadow: false, receiveShadow: true } });
    b.grup.updateMatrixWorld(true);
  }
  return { b, kapi, lamba, komuta };
}

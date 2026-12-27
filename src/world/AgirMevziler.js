/* ============================================================
   AgirMevziler.js — DOÇKA VE HAVAN MEVZİLERİ (görünüm ve yer)

   Doçka üç ayaklı sehpada durur: çatal döner, silah muylusunda
   kalkar iner; kapak, kurma kolu, mekanizma ve fişek şeridi ayrı
   parçadır (hareketleri entities/AgirSilah.js verir).

   Havanın tabanı yere oturur; boru küresinde döner, ön ayaklar
   boru kalktıkça açılıp kapanır.

   Yerel eksen: +Z namlu yönü. Mevzi kuzeye (−Z) bakar.
   Adlar ve ölçüler oyun içindir, gerçek bir silahın tarifi değildir.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from './YapiMalzeme.js';
import { donatim } from './Mimar.js';
import { pahli } from './Kaporta.js';
import { Serit } from '../weapons/Serit.js';
import { tufekMalzemeleri } from '../weapons/TufekUstasi.js';
import { elYap, elYonu } from '../weapons/El.js';
import * as E from './Esya.js';

const PI = Math.PI, HK = 0x4a5238, KY = 0x24282a, CL = 0x34393b, CK = 0x181b1c, OD = 0x6a4526;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const parca = (ciz, ad) => { const K = new Kurucu(KATMAN), g = new THREE.Group(); ciz(K); K.bitir(g, yapiMalzemeleri(), { ad, golgesiz: ['atlas', 'cam'] }); g.name = ad; g.traverse((n) => { n.userData.birlestirme = false; n.raycast = () => {}; }); return g; };

/** Yerler: [x, z] istenen nokta; boş yer aranır. bak: sıfır yönü (0 = kuzey). */
const DOCKALAR = [[-51, 13, -0.42], [10.8, 15.5, -0.42], [51, 13, 0.42]], HAVANLAR = [[-34, 30], [36, 32]];

/* ---------------- DOÇKA ---------------- */
export const DOCKA = { muylu: 1.18, agiz: [0, 0.03, 1.60], goz: [0, 0.235, -0.86] };
export function dockaModeli() {
  const kok = new THREE.Group(), cik = { kok }; kok.name = 'docka';
  /* üç ayak: arkada iki, önde bir; pençeleri toprağa gömülü */
  kok.add(parca((K) => {
    K.torna([[0.10, 0.62], [0.115, 0.64], [0.115, 0.70], [0.075, 0.74], [0.06, 0.98], [0.075, 1.0], [0.075, 1.03]], 0, 0, 0, 'metal', HK, { s: 20 });
    for (const [x, z] of [[0, 1.02], [-0.78, -0.62], [0.78, -0.62]]) { const u = Math.hypot(x, z), X = x / u, Z = z / u; K.cubuk([X * 0.09, 0.67, Z * 0.09], [x * 0.52, 0.36, z * 0.52], 0.034, 'metal', HK, { s: 10 }); K.cubuk([x * 0.48, 0.385, z * 0.48], [x, 0.06, z], 0.026, 'metal', HK, { s: 10 }); K.torna([[0.040, 0], [0.044, 0.01], [0.044, 0.06], [0.040, 0.07]], x * 0.5, 0.34, z * 0.5, 'metal', KY, { s: 12, rx: Z * 0.9, rz: -X * 0.9 }); K.it(x, 0.03, z, Math.atan2(x, z)); pahli(K, 0.17, 0.02, 0.15, 0, 0.005, 0, 'metal', KY, { pah: 0.006 }); K.kutu(0.13, 0.11, 0.012, 0, -0.03, 0.06, 'metal', KY, { rx: 0.35 }); K.cek(); }
    K.torna([[0.02, 0], [0.03, 0.01], [0.03, 0.05], [0.012, 0.07]], 0.10, 0.80, 0, 'metal', KY, { rz: -PI / 2, s: 10 }); K.cubuk([0.16, 0.74, 0], [0.16, 0.86, 0], 0.010, 'metal', KY);
  }, 'docka-sehpa'));
  const kule = cik.kule = new THREE.Group(); kule.position.y = 1.03; kok.add(kule);
  kule.add(parca((K) => {
    K.torna([[0.085, 0], [0.095, 0.01], [0.095, 0.045], [0.07, 0.055]], 0, 0, 0, 'metal', HK, { s: 20 });
    for (const s of [-1, 1]) { K.profil([[-0.075, 0.03], [0.075, 0.03], [0.045, 0.19], [0, 0.215], [-0.045, 0.19]], 0.016, s * 0.095, 0, 0, 'metal', HK, { ry: PI / 2 }); K.torna([[0.028, 0], [0.030, 0.005], [0.030, 0.02], [0.012, 0.028]], s * 0.100, 0.15, 0, 'metal', KY, { rz: -s * PI / 2, s: 12 }); }
    pahli(K, 0.21, 0.02, 0.13, 0, 0.055, 0, 'metal', HK, { pah: 0.006 });
    /* yükseliş dişlisi ve çarkı */ K.simit(0.062, 0.007, -0.155, 0.06, -0.04, 'metal', KY, { ry: PI / 2, s: 18 }); for (let i = 0; i < 3; i++) K.cubuk([-0.155, 0.06, -0.04], [-0.155, 0.06 + Math.cos(i * 2.1) * 0.06, -0.04 + Math.sin(i * 2.1) * 0.06], 0.004, 'metal', KY); K.cubuk([-0.09, 0.06, -0.04], [-0.17, 0.06, -0.04], 0.008, 'metal', KY); K.cubuk([-0.168, 0.115, -0.04], [-0.20, 0.115, -0.04], 0.010, 'ahsap', OD);
    /* fişek sandığı kolu */ K.kutu(0.12, 0.012, 0.18, 0.16, 0.045, 0.02, 'metal', KY);
  }, 'docka-catal'));
  const silah = cik.silah = new THREE.Group(); silah.position.y = DOCKA.muylu - 1.03; kule.add(silah);
  silah.add(parca((K) => {
    /* gövde: perçinli yan levhalar, arka blok */
    pahli(K, 0.112, 0.118, 0.66, 0, 0, 0.0, 'metal', CL, { pah: 0.010 }); for (const s of [-1, 1]) { pahli(K, 0.008, 0.070, 0.30, s * 0.058, -0.006, -0.14, 'metal', CL, { pah: 0.003 }); for (let i = 0; i < 7; i++) K.torna([[0.0062, 0], [0.005, 0.0035], [0.001, 0.004]], s * 0.056, 0.042, -0.28 + i * 0.085, 'metal', CK, { rz: -s * PI / 2, s: 8 }); for (let i = 0; i < 5; i++) K.torna([[0.0062, 0], [0.005, 0.0035], [0.001, 0.004]], s * 0.056, -0.046, -0.28 + i * 0.13, 'metal', CK, { rz: -s * PI / 2, s: 8 }); K.torna([[0.030, 0], [0.032, 0.004], [0.032, 0.016], [0.022, 0.02]], s * 0.056, -0.005, 0.0, 'metal', CK, { rz: -s * PI / 2, s: 14 }); }
    K.kutu(0.004, 0.026, 0.17, -0.0565, 0.022, 0.085, 'duz', 0x050606); /* mekanizma yarığı */ pahli(K, 0.100, 0.10, 0.05, 0, -0.004, -0.35, 'metal', CK, { pah: 0.012 }); K.kutu(0.12, 0.01, 0.20, 0, 0.062, 0.13, 'metal', CK);
    for (const z of [0.035, 0.225]) K.kutu(0.17, 0.03, 0.008, 0, 0.075, z, 'metal', CL);
    /* soğutma kanatlı namlu, geriye yaslı büyük ağız freni */
    K.torna([[0.050, 0], [0.052, 0.01], [0.052, 0.075], [0.040, 0.085], [0.029, 0.10], [0.027, 1.06], [0.025, 1.10]], 0, 0.03, 0.32, 'metal', CL, { rx: PI / 2, s: 20 }); for (let i = 0; i < 30; i++) K.torna([[0.028, 0], [0.0435, 0.003], [0.0435, 0.0085], [0.028, 0.0115]], 0, 0.03, 0.44 + i * 0.0225, 'metal', CL, { rx: PI / 2, s: 20 });
    K.torna([[0.026, 0], [0.034, 0.008], [0.034, 0.035], [0.029, 0.045], [0.046, 0.075], [0.060, 0.085], [0.060, 0.105], [0.040, 0.112], [0.040, 0.122], [0.054, 0.130], [0.054, 0.150], [0.034, 0.160], [0.0085, 0.160], [0.0085, 0.10]], 0, 0.03, 1.415, 'metal', CK, { rx: PI / 2, s: 22 });
    /* gaz borusu */ K.torna([[0.017, 0], [0.017, 0.62], [0.022, 0.63], [0.022, 0.70], [0.012, 0.72]], 0, -0.032, 0.32, 'metal', CL, { rx: PI / 2, s: 14 }); pahli(K, 0.05, 0.10, 0.045, 0, 0.0, 1.135, 'metal', CL, { pah: 0.010 }); K.torna([[0.013, 0], [0.016, 0.004], [0.016, 0.02], [0.007, 0.026]], 0, -0.033, 1.155, 'metal', CK, { rx: PI / 2, s: 10 });
    /* arpacık */ K.kutu(0.010, 0.085, 0.016, 0, 0.105, 1.30, 'metal', CK); K.simit(0.017, 0.0028, 0, 0.165, 1.30, 'metal', CK, { s: 18 }); K.cubuk([0, 0.146, 1.30], [0, 0.166, 1.30], 0.0016, 'metal', CK); K.torna([[0.030, 0], [0.032, 0.004], [0.032, 0.03], [0.030, 0.034]], 0, 0.03, 1.283, 'metal', CK, { rx: PI / 2, s: 16 });
    /* gez: merdiven, sürgü, delik */ K.kutu(0.034, 0.014, 0.05, 0, 0.066, -0.15, 'metal', CK); for (const s of [-1, 1]) K.kutu(0.0045, 0.10, 0.005, s * 0.014, 0.118, -0.135, 'metal', CK); K.kutu(0.032, 0.005, 0.005, 0, 0.166, -0.135, 'metal', CK); K.kutu(0.036, 0.012, 0.010, 0, 0.142, -0.135, 'metal', CK); for (const s of [-1, 1]) K.kutu(0.011, 0.018, 0.006, s * 0.0075, 0.156, -0.135, 'metal', CK);
    /* kürek kabza, tetik */ for (const s of [-1, 1]) { K.boru([[s * 0.03, 0.03, -0.36], [s * 0.075, 0.045, -0.385], [s * 0.095, 0.045, -0.43], [s * 0.095, 0.03, -0.455]], 0.010, 'metal', CK, { s: 8 }); K.boru([[s * 0.03, -0.04, -0.36], [s * 0.075, -0.075, -0.385], [s * 0.095, -0.085, -0.43], [s * 0.095, -0.080, -0.455]], 0.010, 'metal', CK, { s: 8 }); K.torna([[0.012, 0], [0.018, 0.006], [0.0165, 0.03], [0.0185, 0.06], [0.0165, 0.095], [0.012, 0.102]], s * 0.095, -0.076, -0.455, 'ahsap', OD, { s: 14 }); }
    pahli(K, 0.052, 0.024, 0.012, 0, 0.018, -0.392, 'metal', CK, { pah: 0.004 });
  }, 'docka-govde'));
  /* kapak: menteşesi önde, arkadan kalkar */
  const kapak = cik.kapak = new THREE.Group(); kapak.position.set(0, 0.064, 0.24); silah.add(kapak); kapak.add(parca((K) => { K.profil([[0, 0], [-0.02, 0.030], [-0.075, 0.046], [-0.235, 0.046], [-0.300, 0.026], [-0.325, 0.0]].map(([z, y]) => [z, y]), 0.094, 0, 0, 0, 'metal', CL, { ry: -PI / 2 }); for (const s of [-1, 1]) K.kutu(0.006, 0.010, 0.15, s * 0.030, 0.048, -0.155, 'metal', CK); K.torna([[0.008, -0.052], [0.008, 0.052]], 0, 0.004, 0, 'metal', CK, { rz: PI / 2, s: 10 }); pahli(K, 0.05, 0.022, 0.018, 0, 0.012, -0.328, 'metal', CK, { pah: 0.005 }); K.kutu(0.05, 0.006, 0.16, 0, -0.004, -0.13, 'metal', 0x8d9294); }, 'docka-kapak'));
  /* kurma kolu ve mekanizma (sağda) */
  cik.kurma = parca((K) => { K.cubuk([-0.058, -0.028, 0.02], [-0.098, -0.028, 0.02], 0.007, 'metal', CK); K.torna([[0.010, 0], [0.013, 0.005], [0.013, 0.035], [0.008, 0.042]], -0.092, -0.028, 0.02, 'metal', CK, { rz: PI / 2, s: 12 }); }, 'docka-kurma'); silah.add(cik.kurma);
  cik.surgu = parca((K) => { pahli(K, 0.006, 0.020, 0.075, -0.0568, 0.022, 0.125, 'metal', 0x9ba1a4, { pah: 0.002 }); }, 'docka-surgu'); silah.add(cik.surgu);
  /* sandık (solda, çatalın kolunda) */
  cik.sandik = parca((K) => { pahli(K, 0.115, 0.205, 0.215, 0.175, -0.085, 0.12, 'saten', HK, { pah: 0.012 }); pahli(K, 0.123, 0.016, 0.223, 0.175, 0.006, 0.12, 'saten', HK, { pah: 0.005 }); for (const z of [0.06, 0.18]) K.kutu(0.119, 0.18, 0.010, 0.175, -0.085, z, 'saten', 0x3c4430); K.kutu(0.004, 0.05, 0.10, 0.2335, -0.07, 0.12, 'saten', 0xc9b57a); K.boru([[0.236, -0.01, 0.08], [0.25, -0.01, 0.09], [0.25, -0.01, 0.15], [0.236, -0.01, 0.16]], 0.005, 'metal', CK); }, 'docka-sandik'); silah.add(cik.sandik);
  /* şerit: Serit +X'e bakar; −90 derece döndürülünce fişek namluya bakar, z+ sağa düşer */
  const M = tufekMalzemeleri(), sg = new THREE.Group(); sg.rotation.y = -PI / 2; silah.add(sg);
  cik.serit = new Serit({ yol: [[-0.02, -0.175], [0.045, -0.165], [0.085, -0.120], [0.083, -0.060], [0.078, 0], [0.066, 0.062], [0.02, 0.092], [-0.06, 0.098], [-0.15, 0.092]], besle: 0.44, x: 0.055, boy: 0.147, r: 0.0108, adim: 0.0262, bos: 7, mal: { kovan: M.pirinc, cekirdek: M.bakir ??= new THREE.MeshStandardMaterial({ color: 0xa5603a, roughness: 0.36, metalness: 0.85 }), bakla: M.bakla ??= new THREE.MeshStandardMaterial({ color: 0x3a3f42, roughness: 0.44, metalness: 0.8 }) } }); sg.add(cik.serit.grup);
  cik.eg = sg; cik.golgele = () => kok.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } }); cik.golgele(); return cik;
}
/** Kabzadaki eller; yalnız başına geçilince kurulur. */
export function dockaElleri(m) {
  const g = new THREE.Group(); m.eg.add(g); const L = {};
  for (const [t, s] of [['sag', 1], ['sol', -1]]) { const e = elYap(t); e.grup.rotation.copy(elYonu([0.93, -0.30, -s * 0.18], [0.02, s * 0.10, s * 1])); e.grup.position.set(-0.468, -0.022, s * (0.095 + 0.030)); e.parmaklariAyarla([[0.55, 1.05, 0.5, 0.03], [0.98, 1.22, 0.62], [1.02, 1.24, 0.62], [1.05, 1.24, 0.62]], [0.10, -0.25, 0.25, 0.2]); g.add(e.grup); L[t] = e; }
  g.traverse((n) => { if (n.isMesh) { n.frustumCulled = false; n.castShadow = false; n.raycast = () => {}; } }); return { g, ...L };
}

/* ---------------- HAVAN ---------------- */
export const HAVAN = { L: 1.30, dip: 0.10, bilezik: 0.86, ayak: [0.30, 0.66] };
export function havanModeli() {
  const kok = new THREE.Group(), cik = { kok, yukselis: 60 }; kok.name = 'havan-topu';
  /* taban: kaburgalı döner tabla; yerde durur, yönle birlikte döner */
  kok.add(parca((K) => { K.torna([[0.36, 0], [0.38, 0.015], [0.37, 0.045], [0.20, 0.062], [0.10, 0.09], [0.075, 0.095], [0.001, 0.085]], 0, 0, 0, 'metal', HK, { s: 34 }); for (let i = 0; i < 8; i++) K.kutu(0.022, 0.034, 0.26, Math.sin(i * PI / 4) * 0.22, 0.060, Math.cos(i * PI / 4) * 0.22, 'metal', HK, { ry: i * PI / 4, rx: 0.12 }); for (const s of [-1, 1]) K.simit(0.045, 0.009, s * 0.37, 0.05, 0, 'metal', KY, { ry: PI / 2, s: 14 }); }, 'havan-taban'));
  const boru = cik.boru = new THREE.Group(); boru.position.y = HAVAN.dip; kok.add(boru); const n = cik.namlu = parca((K) => {
    const L = HAVAN.L; K.kure(0.034, 0, 0, 0, 'metal', KY, { s: 14 }); K.torna([[0.030, 0.02], [0.058, 0.035], [0.064, 0.06], [0.064, 0.115], [0.056, 0.13], [0.054, 0.30], [0.0525, L - 0.05], [0.060, L - 0.045], [0.060, L - 0.004], [0.057, L], [0.0445, L], [0.0435, L - 0.35], [0.001, L - 0.36]], 0, 0, 0, 'metal', HK, { s: 26 }); K.torna([[0.0432, L - 0.34], [0.0438, L - 0.002]], 0, 0, 0, 'duz', 0x0a0c0b, { s: 24 }); for (let i = 0; i < 9; i++) K.torna([[0.0555, 0], [0.060, 0.004], [0.060, 0.010], [0.0555, 0.014]], 0, 0.16 + i * 0.021, 0, 'metal', HK, { s: 24 });
    /* bilezik, geri tepme yayları, yatay ayar çarkı */ const b = HAVAN.bilezik; K.torna([[0.054, b - 0.035], [0.074, b - 0.03], [0.074, b + 0.03], [0.054, b + 0.035]], 0, 0, 0, 'metal', KY, { s: 24 }); for (const s of [-1, 1]) K.torna([[0.018, -0.16], [0.020, -0.155], [0.020, 0.0], [0.018, 0.005]], s * 0.058, b, 0.070, 'metal', KY, { s: 12 }); K.kutu(0.24, 0.032, 0.036, 0, b - 0.10, 0.098, 'metal', KY); K.cubuk([-0.12, b - 0.10, 0.098], [-0.20, b - 0.10, 0.098], 0.009, 'metal', KY); K.simit(0.034, 0.006, -0.20, b - 0.10, 0.098, 'metal', KY, { ry: PI / 2, s: 16 });
    /* nişan dürbünü (solda) */ K.kutu(0.05, 0.03, 0.03, 0.085, b, 0.03, 'metal', KY); K.torna([[0.024, 0], [0.027, 0.004], [0.027, 0.022], [0.020, 0.028]], 0.125, b - 0.02, 0.03, 'saten', HK, { s: 18 }); K.kutu(0.036, 0.095, 0.036, 0.125, b + 0.055, 0.03, 'saten', HK); K.torna([[0.013, 0], [0.017, 0.004], [0.017, 0.10], [0.020, 0.105], [0.020, 0.125]], 0.125, b + 0.095, -0.045, 'saten', HK, { rx: PI / 2 - 0.5, s: 14 });
  }, 'havan-namlu'); boru.add(n);
  /* ayaklar: bir metrelik çubuk, her yükselişte bilezikle pençe arasına gerilir */
  cik.ayak = [-1, 1].map((s) => { const a = parca((K) => { K.torna([[0.013, 0], [0.013, 0.62], [0.019, 0.63], [0.019, 1.0]], 0, 0, 0, 'metal', HK, { s: 12 }); }, 'havan-ayak'), p = parca((K) => { K.torna([[0.045, 0], [0.050, 0.006], [0.040, 0.018], [0.018, 0.024], [0.014, 0.05]], 0, 0, 0, 'metal', KY, { s: 14 }); K.kutu(0.010, 0.07, 0.05, 0, -0.03, 0, 'metal', KY); }, 'havan-pence'); p.position.set(s * HAVAN.ayak[0], 0.03, HAVAN.ayak[1]); kok.add(a, p); return { a, s }; });
  cik.kiris = parca((K) => { K.cubuk([-0.5, 0, 0], [0.5, 0, 0], 0.010, 'metal', KY); }, 'havan-kiris'); kok.add(cik.kiris);
  const A = V(0, 0, 0), B = V(0, 0, 0), Y = V(0, 1, 0);
  /** Borunun yerden açısı (derece). */
  cik.egim = (d) => { cik.yukselis = d; const r = PI / 2 - d * PI / 180; boru.rotation.x = r; const c = Math.cos(r), sn = Math.sin(r), b = HAVAN.bilezik - 0.10; for (const { a, s } of cik.ayak) { A.set(s * 0.05, HAVAN.dip + b * c - 0.098 * sn, b * sn + 0.098 * c); B.set(s * HAVAN.ayak[0], 0.06, HAVAN.ayak[1]).sub(A); a.position.copy(A); a.scale.set(1, B.length(), 1); a.quaternion.setFromUnitVectors(Y, B.normalize()); } A.set(0.05, HAVAN.dip + b * c - 0.098 * sn, b * sn + 0.098 * c); B.set(HAVAN.ayak[0], 0.06, HAVAN.ayak[1]).lerp(A, 0.42); cik.kiris.position.set(0, B.y, B.z); cik.kiris.scale.x = Math.abs(B.x) * 2; };
  cik.agiz = (o = V(0, 0, 0)) => boru.localToWorld(o.set(0, HAVAN.L, 0)); cik.egim(60); kok.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); return cik;
}
/** Havan mermisi: burun +Y, kuyruk kanatlı. */
export function havanMermisi() { return parca((K) => { K.torna([[0.001, 0], [0.013, 0.004], [0.013, 0.085], [0.022, 0.10], [0.040, 0.155], [0.0425, 0.20], [0.0425, 0.225], [0.034, 0.285], [0.020, 0.325]], 0, 0, 0, 'saten', 0x59613f, { s: 18 }); K.torna([[0.020, 0.325], [0.018, 0.345], [0.009, 0.372], [0.001, 0.376]], 0, 0, 0, 'metal', 0xb08a3a, { s: 14 }); for (let i = 0; i < 8; i++) K.kutu(0.0018, 0.055, 0.028, Math.sin(i * PI / 4) * 0.026, 0.032, Math.cos(i * PI / 4) * 0.026, 'metal', KY, { ry: i * PI / 4 }); for (const y of [0.196, 0.207]) K.torna([[0.0428, y], [0.0435, y + 0.002], [0.0435, y + 0.005], [0.0428, y + 0.007]], 0, 0, 0, 'metal', KY, { s: 18 }); }, 'havan-mermi'); }

/* ---------------- MEVZİLER ---------------- */
/** Kum torbalı yarım ay: açık ağzı arkada. */
const hilal = (b, K, R, kat, a0, a1, n, z0 = 0, bak = 0) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, y = Math.min(0.12, b.arazi(Math.sin(a + bak) * R, -Math.cos(a + bak) * R + z0) ?? 0) - 0.03; for (let q = 0; q < kat; q++) E.kumTorbasi(K, Math.sin(a) * R + (q % 2) * 0.05, y + q * 0.155, -Math.cos(a) * R + z0, -a + (q % 2) * 0.09, 1, 1); } };

export function agirMevzileriKur(S, yer, havan0) {
  const L = [], AR = S.arazi;
  for (const [ix, iz, bak] of DOCKALAR) {
    const [x, z] = yer(ix, iz, 2.7), y = AR.yukseklik(x, z);
    donatim(S, x, z, (b, K) => { K.it(0, 0, 0, -bak); hilal(b, K, 2.0, 4, -1.65, 1.65, 13, 0, bak); b.carp(0, 0.36, -1.75, 2.9, 0.72, 0.5, null, K); for (const s of [-1, 1]) { b.carp(s * 1.72, 0.36, -0.75, 0.5, 0.72, 1.9, null, K); } b.carp(0, 0.5, 0, 0.42, 1.0, 0.42); K.cek(); E.cephaneSandigi(b, 1.05, 0.95, 0.4 - bak, { K, y: 0 }); E.cephaneSandigi(b, -1.15, 0.75, -0.3 - bak, { K, y: 0 }); for (let i = 0; i < 9; i++) K.torna([[0.001, 0], [0.012, 0], [0.012, 0.09], [0.008, 0.105], [0.008, 0.115]], -0.35 + (i * 0.37 % 0.8), 0.018, 0.25 + (i * 0.53 % 0.7), 'metal', 0xb08a3a, { rz: PI / 2, ry: i * 1.7, s: 8 }); }, { ad: 'docka-mevzisi', gorus: 60 });
    const m = dockaModeli(); m.kok.position.set(x, y, z); m.kok.rotation.y = PI - bak; S.nesne.add(m.kok); L.push({ tur: 'docka', m, konum: V(x, y, z), bak });
  }
  { const m = havanModeli(); m.kok.position.copy(havan0); S.nesne.add(m.kok); m.kok.rotation.y = PI; L.push({ tur: 'havan', m, konum: havan0.clone(), bak: 0, komuta: true }); }
  for (const [ix, iz] of HAVANLAR) {
    const [x, z] = yer(ix, iz, 3.0), y = AR.yukseklik(x, z);
    donatim(S, x, z, (b, K) => { hilal(b, K, 2.35, 3, -1.9, 1.9, 17); b.carp(0, 0.3, -2.15, 3.2, 0.6, 0.5); for (const s of [-1, 1]) b.carp(s * 2.1, 0.3, -0.4, 0.5, 0.6, 2.8); K.silindir(0.62, 0.66, 0.05, 0, 0.0, 0, 'tahta', 0x6d5b3e, { s: 24 }); E.cephaneSandigi(b, 1.35, 0.9, 0.35, { K, y: 0 }); E.cephaneSandigi(b, -1.4, 0.7, -0.25, { K, y: 0 }); for (let i = 0; i < 6; i++) { K.it(-1.0 + i * 0.13, 0.01, 1.25, i); K.torna([[0.001, 0], [0.013, 0.004], [0.013, 0.085], [0.040, 0.155], [0.0425, 0.225], [0.020, 0.325], [0.001, 0.37]], 0, 0, 0, 'saten', 0x59613f, { s: 14 }); K.cek(); } K.kutu(1.0, 0.05, 0.26, -0.68, 0.0, 1.25, 'tahta', 0x7a6440); }, { ad: 'havan-mevzisi', gorus: 60 });
    const m = havanModeli(); m.kok.position.set(x, y + 0.02, z); m.kok.rotation.y = PI; S.nesne.add(m.kok); L.push({ tur: 'havan', m, konum: V(x, y, z), bak: 0 });
  }
  return L;
}

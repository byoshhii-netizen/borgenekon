/* ============================================================
   Devinim.js — KARAKTERLERİN HAREKETİ

   Bütün askerler, düşmanlar ve siviller buradan canlanır:
     yürüyüş  basan ayak yerde kalır, kalkan ayak dizden bükülür;
              geri ve yan adım ayrıdır, dönerken ayak değiştirir
     gövde    kalkışta öne, duruşta geriye yatar, ağırlığını bir
              bacaktan öbürüne geçirir, soluk alır
     silah    yaylı taşınır: kaldırınca oturur, atınca teper,
              koşarken sallanır; herkesin kendi taşıyışı vardır
     şarjör   sol el boşu alır, yeleğe iner, doluyu takar, kurar
     boşta    çevreye bakar, miğferini düzeltir, alnını siler
   Yalnız sayı hesaplar; ağ, malzeme ya da nesne üretmez.
   ============================================================ */
import * as THREE from 'three';
import { kistir, karistir, rastgele, yaklas } from '../core/Utils.js';
import { elBirak, elSec } from './ElBicim.js';

const PI = Math.PI, V = () => new THREE.Vector3(), A1 = V(), A2 = V(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E1 = new THREE.Euler();
const yumusak = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, tepe = (a, b, x) => { const t = (x - a) / (b - a); return t <= 0 || t >= 1 ? 0 : Math.sin(t * PI); };
/* Rahat taşıma biçimleri: [x, y, z, dönüşler] */
const TASIMA = [[0.105, 1.15, 0.21, 0.50, -0.72, -0.12], [0.085, 1.19, 0.20, 0.36, -1.02, -0.06], [0.100, 1.10, 0.20, 0.94, -0.42, -0.10], [0.115, 1.17, 0.215, 0.62, -0.55, -0.20]], KOSU = [0.075, 1.20, 0.20, -0.18, -1.12, 0.10];
const NISAN = [0.118, 1.462, 0.255, 0, -0.10, 0.02];

function kur(k) {
  const r = Math.random; return (k._dv = { p: r(), v: 0, bas: 0, tas: Math.floor(r() * TASIMA.length), tasT: rastgele(8, 30), ag: 0, agH: r() < 0.5 ? 1 : -1, agT: rastgele(2, 7), bk: 0, bkH: 0, bkT: rastgele(1, 5), eg: 0, egH: 0, jest: 0, jestT: rastgele(6, 26), jestS: 0, jestK: 0, boy: rastgele(0.92, 1.09), sal: rastgele(0.8, 1.2), iv: 0, hv: 0, yatik: 0, s: [0.105, 1.15, 0.21, 0.5, -0.72, -0.12], h: [0, 0, 0, 0, 0, 0], sj: 0, sjT: 0, n: rastgele(0, 50), yaw: k.yaw, dn: 0, tep: 0 });
}

/** Bir bacağın döngüdeki yeri: [öne-arkaya -1..1, diz bükümü]. st: basma payı. */
function adim(p, st, kosu, out) {
  p -= Math.floor(p); if (p < st) { const t = p / st; out[0] = 1 - 2 * t; out[1] = karistir(0.17, 0.42, kosu) * tepe(0, 0.55, t) + karistir(0.24, 0.12, kosu) * yumusak(0.72, 1, t); }
  else { const t = (p - st) / (1 - st); out[0] = -1 + 2 * yumusak(0.05, 0.92, t) + 0.10 * tepe(0.7, 1, t); out[1] = karistir(0.24, 0.12, kosu) * (1 - yumusak(0, 0.2, t)) + karistir(0.98, 1.72, kosu) * tepe(-0.12, 0.90, t) ** 1.25; }
}
const LA = [0, 0];

export function canlandir(k, dt, zaman) {
  if (k._elBs) elBirak(k); /* geçen kare üstüne eklenen poz payı (atış, saate bakma) geri alınır; yoksa yumuşatma onu biriktirir */ if (k._ek) { const e = k._ek; k.govde.rotation.x -= e[0]; k.kafaGrup.rotation.x -= e[2]; k.kafaGrup.rotation.y -= e[3]; k._ek = null; }
  const d = k._dv ?? kur(k); dt = Math.min(dt, 0.1); const hx = k.hiz.x, hz = k.hiz.z, hiz = Math.hypot(hx, hz); d.v = yaklas(d.v, hiz, 10, dt); const v = d.v, s = Math.sin(k.yaw), c = Math.cos(k.yaw);
  /* hız, bakılan yöne göre: ileri ve yan */ const ile = hiz > 0.05 ? (hx * s + hz * c) / hiz : 1, yan = hiz > 0.05 ? -(hx * c - hz * s) / hiz : 0; d.iv = yaklas(d.iv, ile, 8, dt); d.hv = yaklas(d.hv, yan, 8, dt);
  /* yerinde dönüş: ayak değiştirir */ let don = k.yaw - d.yaw; don = Math.atan2(Math.sin(don), Math.cos(don)); d.yaw = k.yaw; d.dn = yaklas(d.dn, don / Math.max(dt, 1e-3), 9, dt); const cev = v < 0.35 ? kistir((Math.abs(d.dn) - 0.5) / 1.6, 0, 1) : 0;
  const yur = kistir(v / 0.9, 0, 1), kosu = kistir((v - 2.1) / 2.0, 0, 1), st = karistir(0.61, 0.38, kosu), adimBoy = (0.62 + v * 0.30 + kosu * 0.12) * d.boy; d.p += dt * (v > 0.06 ? v / (adimBoy * 2) : cev * 1.15); if (d.p > 1000) d.p -= 1000;
  k.yurumeFazi = d.p * PI * 2; const f = k.yurumeFazi, sal = Math.sin(f) * yur; k._yuruHiz = v;
  const a = k._atesDurusu = yaklas(k._atesDurusu ?? 0, k.durum === 'ates' || k.durum === 'siperde' ? 1 : 0, 6, dt); k.comelme = yaklas(k.comelme ?? 0, k.comelHedef ?? 0, 6, dt); const com = k.comelme * (1 - yur * 0.7), nz = (zaman ?? 0) + d.n, nefes = Math.sin(nz * (1.5 + v * 0.5)), yakin = k._lod !== 2;
  const bos = yur < 0.05 && a < 0.1 && com < 0.1;

  /* ---- ağırlık, bakınma, jest ---- */
  if ((d.agT -= dt) <= 0) { d.agT = rastgele(3.5, 11); d.agH = d.agH > 0 ? -rastgele(0.5, 1) : rastgele(0.5, 1); } d.ag = yaklas(d.ag, bos ? d.agH : 0, 1.7, dt);
  if ((d.bkT -= dt) <= 0) { const o = Math.random() < 0.35; d.bkT = o ? rastgele(1.5, 4) : rastgele(0.9, 3.4); d.bkH = o ? 0 : rastgele(-0.75, 0.75); d.egH = o ? 0 : rastgele(-0.10, 0.14); } const serbest = a < 0.3 && !k.sohbette && !k.oyuncuyaDonuk && !k._selamAktif ? (yur > 0.5 ? 0.45 : 1) : 0; d.bk = yaklas(d.bk, d.bkH * serbest, 4.2, dt); d.eg = yaklas(d.eg, d.egH * serbest, 4.2, dt);
  if ((d.tasT -= dt) <= 0) { d.tasT = rastgele(14, 45); if (yur < 0.5) d.tas = Math.floor(Math.random() * TASIMA.length); }

  /* ---- bacaklar ---- */
  const A = karistir(0.30 + v * 0.10, 0.70, kosu) * yur + cev * 0.10, L = 0.86; let alcal = 0; const egil = (0.02 + kosu * 0.20 + a * 0.10 + com * 0.16) + d.yatik * 0.5;
  for (const yon of ['sol', 'sag']) {
    const i = yon === 'sag' ? 1 : -1, b = k.bacaklar[yon]; adim(d.p + (i > 0 ? 0.5 : 0), st, kosu, LA); const w = yur + cev * 0.55; let x = -LA[0] * A * d.iv, z = LA[0] * A * d.hv * 0.85, diz = 0.05 + LA[1] * Math.min(1, w * 1.05) * (cev ? 0.7 : 1);
    /* dururken ağırlık bir bacakta, öbürü gevşek */ const bosta = kistir(-d.ag * i, 0, 1) * (1 - yur); diz += bosta * 0.30; x -= bosta * 0.17; z += i * (0.045 + bosta * 0.05);
    /* nişan: sol ayak önde, dizler kırık */ const on = i < 0 ? 1 : -0.62, na = a * (1 - yur * 0.8); x += -0.27 * na * on - 0.16 * na; diz += 0.34 * na; z += i * 0.075 * na;
    if (com > 0.01) { x = karistir(x, i < 0 ? -1.42 : 0.1, com); diz = karistir(diz, i < 0 ? 1.46 : 1.62, com); }
    /* diz bükülünce uyluk öne gelir ki ayak gövdenin altında kalsın */ x -= diz * 0.38 * (1 - com); b.kalca.rotation.set(x - egil * 0.75, 0, z); b.diz.rotation.x = diz; alcal = Math.max(alcal, (0.42 * Math.cos(x) + 0.44 * Math.cos(x + diz)) * Math.cos(z * 0.8));
  }
  const yay = kosu * yur * 0.035 * Math.max(0, Math.cos(f * 2 - 0.6)); /* koşuda kısa bir uçuş */

  /* ---- gövde ---- */
  const G = k.govde, ivme = kistir((hiz - v) * 0.9, -0.5, 0.6); d.yatik = yaklas(d.yatik, ivme * 0.24 * d.iv, 5, dt); G.position.y = Math.min(0, alcal - L) + yay + nefes * 0.0022;
  if (k.vuruldu > (k._vurOnce ?? 0)) { k._tv = 1; k._ty = (Math.random() < 0.5 ? -1 : 1) * rastgele(0.5, 1); } k._vurOnce = k.vuruldu; k._tv = Math.max(0, (k._tv ?? 0) - dt * 2.7); k._ty ??= 0; const tk = k._tv > 0 ? Math.sin(k._tv * k._tv * PI) : 0, viraj = kistir(d.dn * 0.030 * kosu, -0.16, 0.16); k._yat = yaklas(k._yat ?? 0, viraj, 6, dt);
  const eg = egil - tk * 0.26 - d.tep * 0.035 + nefes * 0.004; G.rotation.x = yaklas(G.rotation.x, eg, tk ? 20 : 12, dt); G.position.z = -L * Math.sin(G.rotation.x) * 0.75; G.rotation.y = tk * k._ty * 0.34 - Math.cos(f) * yur * karistir(0.075, 0.13, kosu) * (1 - a * 0.7); G.rotation.z = Math.sin(f) * yur * 0.026 + d.ag * 0.030 + k._yat + tk * k._ty * 0.08; G.position.x = -Math.sin(f) * 0.020 * yur + d.ag * 0.030;

  /* ---- baş ---- */
  if (k._bakisYaw !== undefined) { const fark = ((k._bakisYaw - k.yaw + PI * 3) % (PI * 2)) - PI, K = k.kafaGrup.rotation; K.y = yaklas(K.y, kistir(-fark + d.bk - G.rotation.y, -0.95, 0.95), 7, dt); K.z = yaklas(K.z, a * -0.16 - G.rotation.z * 0.7, 8, dt); K.x = yaklas(K.x, kistir((k._bakisEgim ?? 0) + d.eg - G.rotation.x * 0.8, -0.6, 0.6), 8, dt) + tk * 0.05; }

  if (k.tur.intihar) { for (const [y, i] of [['sag', 1], ['sol', -1]]) { k.kollar[y].omuz.rotation.set(-2.3 + i * sal * 0.25, 0, 0.2 * i); k.kollar[y].dirsek.rotation.x = -0.5; } if (k.ikazIsigi) k.ikazIsigi.material.color.setHex(Math.sin(zaman * 14) > 0 ? 0xff2200 : 0x330000); return; }
  if (k.tur.silah === 'yok' || !k.silahTasiyici) { kollariSalla(k, d, f, yur, kosu, nz); return; }

  /* ---- silah: hedef duruşa yayla gider ---- */
  const T = TASIMA[d.tas], S = d.s, H = d.h, kk = kosu * (1 - a), top = Math.sin(f * 2) * yur, sall = Math.sin(f) * yur; if (k._geriTepme >= 1) { k._geriTepme = 0.98; const g = k.tur.silah === 'makineli' ? 0.8 : k.tur.silah === 'nisanci' ? 1.9 : 1; H[2] -= 1.15 * g; H[1] += 0.22 * g; H[3] -= (1.5 + Math.random() * 0.9) * g; H[4] += (Math.random() - 0.45) * 0.9 * g; H[5] += (Math.random() - 0.5) * 0.9 * g; d.tep = Math.min(1.4, d.tep + 0.55 * g); } k._geriTepme = Math.max(0, (k._geriTepme ?? 0) - dt * 9); d.tep = Math.max(0, d.tep - dt * 5.5);
  /* şarjör değişimi */ const sj = k.sarjorDegistiriyor > 0; if (sj && !d.sjT) d.sjT = k.sarjorDegistiriyor; if (!sj) d.sjT = 0; const u = sj ? 1 - k.sarjorDegistiriyor / d.sjT : 0, si = sj ? yumusak(0, 0.12, u) * (1 - yumusak(0.9, 1, u)) : 0;
  const ara = a * (1 - si), sn = 0.55 + (k.bastirilma ?? 0) * 1.4, dal = [Math.sin(nz * 1.13) * 0.007 * sn + nefes * 0.006, Math.sin(nz * 0.83 + 1) * 0.008 * sn, 0];
  for (let i = 0; i < 6; i++) {
    let h = karistir(karistir(T[i], KOSU[i], kk), NISAN[i], ara); if (si) h = karistir(h, [0.10, 1.27, 0.235, -0.30, -0.42, 0.42][i], si);
    if (i === 0) h += sall * 0.014 * d.sal; else if (i === 1) h += top * 0.011 * (1 + kk) + nefes * 0.003 - com * 0; else if (i === 3) h += (k._nisanEgim ?? 0) * ara + dal[0] * a - top * 0.035 * (1 - a * 0.6) - G.rotation.x * a; else if (i === 4) h += dal[1] * a - sall * 0.07 * (1 - a) - G.rotation.y * a; else if (i === 5) h += sall * 0.03 - G.rotation.z * a;
    if (yakin && dt < 0.05) { const sr = i < 3 ? 210 : 170, sm = i < 3 ? 21 : 17; H[i] += ((h - S[i]) * sr - H[i] * sm) * dt; S[i] += H[i] * dt; if (Math.abs(S[i] - h) > 0.9) { S[i] = h; H[i] = 0; } } else { S[i] = yaklas(S[i], h, 9, dt); H[i] = 0; }
  }
  const t = k.silahTasiyici; t.position.set(S[0], S[1], S[2]); t.rotation.set(S[3], S[4], S[5]); t.updateMatrix(); const sag = (k._hSag ??= V()).copy(k._tutusSag).applyMatrix4(t.matrix), sol = (k._hSol ??= V()).copy(k._tutusSol).applyMatrix4(t.matrix); k._koluHedefe('sag', sag, Q1.copy(t.quaternion).multiply(k._elSag));
  /* ---- sol el: kundak, şarjör ya da jest ---- */
  Q2.copy(t.quaternion).multiply(k._elSol);
  if (si > 0) { A1.set(-0.02, -0.17, 0.07).applyMatrix4(t.matrix); A2.set(-0.165, 1.02, 0.155); const m = yumusak(0.06, 0.2, u) - yumusak(0.78, 0.9, u), y = yumusak(0.26, 0.40, u) - yumusak(0.48, 0.62, u); A1.lerp(A2, y); if (u > 0.68 && u < 0.92) { A2.set(-0.05, 0.05, -0.02).applyMatrix4(t.matrix); A1.lerp(A2, tepe(0.66, 0.94, u)); } sol.lerp(A1, m); }
  else if (bos && yakin) { if (d.jest) { d.jestS += dt; const w = d.jestS / d.jest, e = yumusak(0, 0.24, w) * (1 - yumusak(0.76, 1, w)), o = Math.sin(d.jestS * 9) * 0.012 * tepe(0.25, 0.75, w); /* 0 miğfer, 1 alın, 2 yelek, 3 ense */ const J = [[-0.115, 1.73 + o, 0.10], [-0.03 + o * 2.4, 1.70, 0.15], [-0.11, 1.33 + o, 0.17], [-0.10, 1.57 + o, -0.07]][d.jestK]; A1.set(J[0], J[1], J[2]); A1.applyAxisAngle(A2.set(0, 1, 0), d.jestK === 2 ? 0 : k.kafaGrup.rotation.y); sol.lerp(A1, e); E1.set(d.jestK === 2 ? -1.4 : -2.7, 0, d.jestK === 3 ? 0.3 : -0.5); Q2.slerp(Q1.setFromEuler(E1), e); if (d.jestK < 2) k.kafaGrup.rotation.x += e * 0.13; if (w >= 1) { d.jest = 0; d.jestT = rastgele(14, 48); } } else if ((d.jestT -= dt) <= 0) { d.jest = rastgele(1.9, 3.1); d.jestS = 0; d.jestK = Math.floor(Math.random() * 4); } }
  else d.jest = 0;
  k._koluHedefe('sol', sol, Q2);
}

/* ---------------- yüz: göz kırpma, bakış, konuşan ağız ---------------- */
/** Şu an kimin sözü yazıyor? Arayüz doldurur; ağzı oynayan odur. */
export const KONUSAN = { ad: '', bit: 0 };
/** Yüzün dört sayısını iskelet dokusunda taşıyan görünmez kemik. */
export function yuzKemigi() { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; b.updateMatrixWorld = b.updateWorldMatrix = () => {}; return b; }
export function yuzCanlandir(k, dt, kam) {
  const e = k._yuzKemik?.matrixWorld.elements; if (!e) return; const d = k._yz ??= { kt: rastgele(0.4, 4), k: 0, gx: 0, gy: 0, hx: 0, hy: 0, gt: 0, ag: 0, n: rastgele(0, 90), cift: false };
  /* kırpma: 0.15 sn, bazen art arda iki */ if (d.k > 0) { d.k -= dt; if (d.k <= 0) { d.cift = !d.cift && Math.random() < 0.18; d.kt = d.cift ? 0.10 : rastgele(1.8, 6.5); } } else if ((d.kt -= dt) <= 0) d.k = 0.17; const kr = d.k > 0 ? Math.sin(kistir(d.k / 0.17, 0, 1) * PI) : 0, kis = (k._atesDurusu ?? 0) * 0.20 + (k._tv ?? 0) * 0.7 + (k.uyuyor ? 1 : 0);
  e[0] = Math.min(1, Math.max(kr * 1.25, kis));
  /* bakış: yakındaysan ve önündeysen gözünün içine; yoksa çevreyi tarar */ if ((d.gt -= dt) <= 0) { d.gt = rastgele(0.5, 2.6); const K = k.konum, dx = kam ? kam.position.x - K.x : 0, dz = kam ? kam.position.z - K.z : 9, m = Math.hypot(dx, dz), yon = k.yaw + (k.kafaGrup?.rotation.y ?? 0); let a = Math.atan2(dx, dz) - yon; a = Math.atan2(Math.sin(a), Math.cos(a)); d.gor = m < 9 && Math.abs(a) < 0.75 && !(k._atesDurusu > 0.5) && Math.random() < 0.78; d.hx = rastgele(-0.0030, 0.0030); d.hy = rastgele(-0.0012, 0.0010); }
  if (d.gor && kam) { const K = k.konum, dx = kam.position.x - K.x, dz = kam.position.z - K.z, m = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - k.yaw - (k.kafaGrup?.rotation.y ?? 0); d.hx = kistir(Math.sin(a) * 0.0105, -0.0046, 0.0046); d.hy = kistir((kam.position.y - K.y - 1.66 * (k.boyCarpan ?? 1)) / Math.max(m, 0.5) * 0.0105 + (k.kafaGrup?.rotation.x ?? 0) * 0.0105, -0.0020, 0.0018); }
  const g = Math.min(1, dt * 26); d.gx += (d.hx - d.gx) * g; d.gy += (d.hy - d.gy) * g; e[2] = d.gx; e[3] = d.gy;
  /* ağız: sözü sürenin; sohbet edenler sırayla */ const t = performance.now(), sz = KONUSAN.bit > t && (KONUSAN.ad === k.ad || KONUSAN.ad === k.kimlik?.ad || KONUSAN.ad === k.kimlik?.gorunenAd) || k.sohbette && Math.sin(d.n + t * 0.00055) > 0.25; d.n += dt * 13; const h = sz ? 0.20 + 0.80 * Math.abs(Math.sin(d.n) * Math.sin(d.n * 0.37 + 1) + 0.35 * Math.sin(d.n * 2.3)) : k.durum === 'saldiri' || k._baginyor ? 0.8 : 0; d.ag += (h - d.ag) * Math.min(1, dt * 22); e[1] = Math.max(0.002, d.ag);
}

/** Silahsız kollar: karşı bacakla sallanır, dirsek gevşek, omuz geç kalır. */
export function kollariSalla(k, d, f, yur, kosu, nz) {
  const K = k.kollar, g = karistir(0.42, 0.78, kosu) * yur * d.sal; for (const [y, i] of [['sag', 1], ['sol', -1]]) { const q = Math.cos(f - 0.25) * i, n = Math.sin(nz * 0.9 + i) * 0.018; K[y].omuz.rotation.set(-q * g + n + 0.03, 0, i * (0.085 + kosu * 0.06 + (1 - yur) * 0.02)); K[y].dirsek.rotation.set(-0.16 - kosu * 1.25 - Math.max(0, q) * 0.42 * yur + n, 0, 0); K[y].el.rotation.set(-0.08, 0, 0); }
}

/* ---- selam: silah aşağıda sol elde, sağ el alında ---- */
const EL_S = (() => { const y = new THREE.Vector3(0.80, -0.56, 0.22).normalize(), n = new THREE.Vector3(0.18, -0.55, 0.80), x = n.addScaledVector(y, -n.dot(y)).normalize().negate(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))); })(), DIR = new THREE.Vector3(1, -0.42, 0.10), DIR0 = new THREE.Vector3(0.75, -1, -0.35), DIRK = V();
export function selamPozu(k, o) {
  const e = o * o * (3 - 2 * o), t = k.silahTasiyici, G = k.govde; G.rotation.x *= 1 - e; G.rotation.z *= 1 - e; G.rotation.y *= 1 - e; G.position.x *= 1 - e; G.position.z *= 1 - e; G.position.y = karistir(G.position.y, 0, e); for (const [y, i] of [['sag', 1], ['sol', -1]]) { const b = k.bacaklar[y]; b.kalca.rotation.x = karistir(b.kalca.rotation.x, 0, e); b.kalca.rotation.z = karistir(b.kalca.rotation.z, i * 0.012, e); b.diz.rotation.x = karistir(b.diz.rotation.x, 0.01, e); }
  k.kafaGrup.rotation.set(karistir(k.kafaGrup.rotation.x, -0.04, e), karistir(k.kafaGrup.rotation.y, 0, e), karistir(k.kafaGrup.rotation.z, 0, e)); const sag = A1.set(0.12, 1.0, 0.1); let q0 = null;
  if (t && k._tutusSag) { /* namlu yere bakar, silah bacağın yanında */ sag.copy(k._tutusSag).applyMatrix4(t.matrix); q0 = Q1.copy(t.quaternion).multiply(k._elSag); E1.set(1.50, 0.10, 0.04); Q2.setFromEuler(E1); const hq = Q2; A2.copy(k._tutusSol).applyQuaternion(hq); A2.set(-0.262 - A2.x, 0.915 - A2.y, 0.075 - A2.z); t.position.lerp(A2, e); t.quaternion.slerp(hq, e); t.updateMatrix(); const sol = (k._hSol ??= V()).copy(k._tutusSol).applyMatrix4(t.matrix); k._koluHedefe('sol', sol, Q2.copy(t.quaternion).multiply(k._elSol)); }
  else { const s = k.kollar.sol; s.omuz.rotation.set(0, 0, -0.06); s.dirsek.rotation.x = -0.06; }
  /* el, silahı bıraktıktan sonra kavisle alna çıkar */ A2.set(0.236, 1.668, 0.105); const y = sag.y; sag.lerp(A2, e); sag.x += Math.sin(e * PI) * 0.09; sag.z += Math.sin(e * PI) * 0.10; void y; k._koluHedefe('sag', sag, (q0 ?? Q1.identity()).slerp(EL_S, e), DIRK.lerpVectors(DIR0, DIR, e)); if (e > 0.25) elSec(k, 'sag', 'duz'); if (!t && e > 0.4) elSec(k, 'sol', 'duz');
}

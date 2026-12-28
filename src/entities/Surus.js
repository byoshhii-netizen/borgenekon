/* ============================================================
   Surus.js — ARAÇ FİZİĞİ

   Araç katı bir cisimdir: ağırlık merkezi, hızı, üç eksende
   dönüşü vardır. Yere yalnız tekerlekleriyle değer; her teker
   kendi yayı ve amortisörüyle zemini iter, lastiği de sürtünme
   çemberi kadar tutunur (gaz, fren ve viraj aynı tutunmayı
   paylaşır). Tümsekten geçince burun kalkar, sert virajda yatar,
   yokuşta ağırlık geri çeker, uçurumdan çıkarsa uçar.

   Eskiden araç dört noktadan ölçülen eğime "yapıştırılıyordu":
   dik yerde açı sınıra takılınca teker havada kalıyor, engebede
   titriyordu. O yol yalnız uzaktaki (110 m+) araçlarda durur.

   Kütle 1 alınır, bütün kuvvetler ivmedir. Gövde ekseni: +Z ön,
   +X sol, +Y yukarı. Adım 1/120 sn.
   ============================================================ */
import * as THREE from 'three';
import { kistir } from '../core/Utils.js';

const V = () => new THREE.Vector3(), G = 9.81, H = 1 / 120;
const X = V(), Y = V(), Z = V(), R = V(), W = V(), PV = V(), F = V(), TQ = V(), TOP = V(), FD = V(), LD = V(), N = V(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), T1 = V();
const sar = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function kur(a) {
  const T = a.T, I = a.izler, tank = T.tur === 'tank', K = []; if (tank) for (const x of [-I.x, I.x]) for (const z of [I.on, (I.on + I.ar) / 2 + (I.on - I.ar) / 6, (I.on + I.ar) / 2 - (I.on - I.ar) / 6, I.ar]) K.push({ x, z, on: z > 0 });
  else if (I.K.length >= 4) for (const t of I.K) K.push({ x: t.x, z: t.z, on: t.z > (I.on + I.ar) / 2, t }); else for (const x of [-I.x, I.x]) for (const z of [I.on, I.ar]) K.push({ x, z, on: z === I.on });
  const n = K.length, zc = K.reduce((s, k) => s + k.z, 0) / n, c0 = tank ? 0.14 : T.d > 6 ? 0.14 : 0.135, k = G / (n * c0), hc = tank ? 0.85 : 0.2 + T.h * 0.2, w = T.g, d = T.d, h = T.h * 0.8;
  return { K, n, zc, c0, k, hc, tank, cs: 2 * 0.58 * Math.sqrt(k / n), ca: 2 * 0.92 * Math.sqrt(k / n), I: [(h * h + d * d) / 12 * 1.15, (w * w + d * d) / 12 * 1.1, (w * w + h * h) / 12 * 1.9], q: new THREE.Quaternion(), v: V(), w: V(), com: V(), yuk: 0, ters: 0, temas: n, kay: 0, dik: 0 };
}
/** Durumu araçtan alır (ilk kez, uzaktan yaklaşınca, ışınlanınca). */
function esitle(a, S) { S.q.setFromEuler(E.set(-a.egim, a.yaw, -a.yatis)); S.v.set(Math.sin(a.yaw) * a.v, 0, Math.cos(a.yaw) * a.v); S.w.set(0, 0, 0); S.p0 = a.p.clone(); S.yaw0 = a.yaw; S.v0 = a.v; for (const k of S.K) k.h = undefined; }

/** @param {number} zem tutunma/hız çarpanı (asfalt 1) */
export function surusAdim(a, dt, zem) {
  const T = a.T, S = a.sd ??= kur(a), k = a.kum, tank = S.tank; if (!S.p0) esitle(a, S);
  /* dışarıdan değiştirilenler: ışınlanma, çevirme, "dur" emri */ const kay = a.p.distanceToSquared(S.p0); if (kay > 9 || Math.abs(sar(a.yaw - S.yaw0)) > 0.6) esitle(a, S); else { if (Math.abs(sar(a.yaw - S.yaw0)) > 1e-4) { Q.setFromAxisAngle(Y.set(0, 1, 0), a.yaw - S.yaw0); S.q.premultiply(Q); S.v.applyQuaternion(Q); } if (Math.abs(a.v - S.v0) > 1e-4) { Z.set(0, 0, 1).applyQuaternion(S.q); S.v.addScaledVector(Z, a.v - S.v0); } }
  /* direksiyon: el hızı sınırlı, hızlandıkça daralır */ const hiz = Math.abs(a.v), eb = tank ? k.don * T.don * (1 - 0.35 * Math.min(1, hiz / T.hiz)) : k.don * T.don * (1 - 0.74 * Math.min(1, hiz / (T.hiz * 0.85))), hd = (tank ? 3.2 : Math.abs(eb) < Math.abs(a.donus) || eb * a.donus < 0 ? 2.7 : 1.7) * dt; a.donus += kistir(eb - a.donus, -hd, hd);
  /* zemin: teker başına bir ölçüm, adımlar arasında eğimle taşınır */
  X.set(1, 0, 0).applyQuaternion(S.q); Y.set(0, 1, 0).applyQuaternion(S.q); Z.set(0, 0, 1).applyQuaternion(S.q); S.com.copy(a.p).addScaledVector(Y, S.hc).addScaledVector(Z, S.zc); const D = a.D, ay = D.arazi.yukseklik(S.com.x, S.com.z), usta = a._h(S.com.x, S.com.z) > ay + 0.06; if (usta) N.set(0, 1, 0); else D.arazi.normal(S.com.x, S.com.z, N); const gx = -N.x / Math.max(0.3, N.y), gz = -N.z / Math.max(0.3, N.y), cik = (0.7 + hiz * 0.42) * dt, bz = Math.hypot(Z.x, Z.z) || 1;
  for (const c of S.K) { const x = a.p.x + X.x * c.x + Z.x * c.z, z = a.p.z + X.z * c.x + Z.z * c.z; /* lastik iğne değildir: temas izinin ortalaması; küçük çakıl gövdeyi oynatmaz */ let h = a._h(x, z); if (hiz > 1) h = h * 0.5 + (a._h(x + Z.x / bz * 0.34, z + Z.z / bz * 0.34) + a._h(x - Z.x / bz * 0.34, z - Z.z / bz * 0.34)) * 0.25; /* kaldırım, basamak: teker tırmanır, fırlatmaz */ if (c.h !== undefined) { const b = c.h + gx * (x - c.gx) + gz * (z - c.gz); h = Math.min(h, b + cik); } c.h = h; c.gx = x; c.gz = z; }
  const top = T.hiz * zem, hed = k.gaz > 0 ? k.gaz * top : k.gaz * T.geri, mu0 = (tank ? 1.15 : zem > 0.95 ? 1.08 : 0.84) * (1 - 0.22 * (a._islak ?? 0)), adim = Math.max(1, Math.min(14, Math.round(dt / H))), h = dt / adim; let temas = 0, kayma = 0, yuk = 0; const yerden = S.com.y - S.hc - ay, basar = Y.y > 0.6 && yerden < 1.1 && !usta ? kistir(hiz / 12, 0, 1) * kistir(1.4 - yerden * 1.3, 0, 1) : 0;
  for (let s = 0; s < adim; s++) {
    X.set(1, 0, 0).applyQuaternion(S.q); Y.set(0, 1, 0).applyQuaternion(S.q); Z.set(0, 0, 1).applyQuaternion(S.q); TOP.set(0, -G, 0); /* tümsekte yola basar: sıçramayı kesen ek ağırlık, uçurumda yoktur */ if (basar) TOP.addScaledVector(N, -G * 0.55 * basar); TQ.set(0, 0, 0); const vz = S.v.dot(Z), err = hed - vz;
    /* motor, fren, boşta gidiş */ let iv = 0, fren = 0; if (k.el) fren = tank ? 7 : 6.5; else if (!k.gaz) fren = 0.45 + Math.abs(vz) * 0.03 + (tank ? 2.2 : 0); else if (hed * vz < 0 && Math.abs(vz) > 0.4) fren = tank ? 6 : 8.8; else if (Math.abs(vz) < Math.abs(hed)) { const u = Math.abs(vz) / T.hiz; iv = Math.sign(hed) * Math.min(Math.abs(err) * 3.5, T.ivme * (1.28 - 0.86 * u) * (0.55 + 0.45 * Math.abs(k.gaz))); /* yokuşta vites küçülür */ const yo = Z.y * Math.sign(hed); if (yo > 0) iv += Math.sign(hed) * G * yo * kistir(T.tirman / Math.max(0.05, Math.abs(Z.y)) - 0.25, 0, 0.92); } else fren = Math.min(3.2, (Math.abs(vz) - Math.abs(hed)) * 1.6);
    temas = 0; const mn = S.n; for (const c of S.K) {
      R.set(0, 0, 0).addScaledVector(X, c.x).addScaledVector(Y, -S.hc).addScaledVector(Z, c.z - S.zc); W.copy(S.com).add(R); const yer = c.h + gx * (W.x - c.gx) + gz * (W.z - c.gz), bas = S.c0 + (yer - W.y) * N.y; c.bas = bas; if (bas <= 0) { c.f = 0; continue; } temas++; PV.crossVectors(S.w, R).add(S.v); const vn = PV.dot(N); let f = S.k * bas - (vn < 0 ? S.cs : S.ca) * vn; const son = S.c0 * 2.5; if (bas > son) f += S.k * 5 * (bas - son) - (vn < 0 ? S.cs * 2 * vn : 0); f = kistir(f, 0, G * 7 / mn); c.f = f; TOP.addScaledVector(N, f); TQ.add(T1.crossVectors(R, F.copy(N).multiplyScalar(f)));
      const don = !tank && c.on ? a.donus : 0; FD.copy(Z).multiplyScalar(Math.cos(don)).addScaledVector(X, Math.sin(don)); FD.addScaledVector(N, -FD.dot(N)).normalize(); LD.crossVectors(N, FD); const vl = PV.dot(FD), vy = PV.dot(LD), el = k.el && !c.on && !tank, mu = mu0 * (el && Math.abs(vz) > 3 ? 0.52 : 1), en = mu * f; let fy = kistir(-vy / (mn * h) * 0.24, -en * 1.4, en * 1.4), fl = iv / mn; if (fren) fl += kistir(-vl / (mn * h) * 0.6, -fren / mn * (k.el && !tank ? (c.on ? 0.7 : 1.4) : 1), fren / mn * (k.el && !tank ? (c.on ? 0.7 : 1.4) : 1)); const m = Math.hypot(fy, fl); if (m > en) { const o = en / m; fy *= o; fl *= o; kayma += (1 - o) * f / G; }
      F.copy(FD).multiplyScalar(fl).addScaledVector(LD, fy); TOP.add(F); /* yana kuvvet biraz yukarıdan etki eder: arcade değil, ama devrilmek için sebep ister */ if (tank) { F.copy(FD).multiplyScalar(fl); R.addScaledVector(Y, S.hc * 0.75); TQ.add(T1.crossVectors(R, F)); } else { R.addScaledVector(Y, S.hc * 0.58); TQ.add(T1.crossVectors(R, F)); }
    }
    /* gövde köşeleri: devrilince, uçunca */ if (Y.y < 0.86 || temas < S.n * 0.5) for (let i = 0; i < 8; i++) { R.set(0, 0, 0).addScaledVector(X, (i & 1 ? 1 : -1) * T.g * 0.48).addScaledVector(Y, (i & 2 ? T.h * 0.9 : 0.32) - S.hc).addScaledVector(Z, (i & 4 ? 1 : -1) * T.d * 0.48 - S.zc); W.copy(S.com).add(R); const g = ay + gx * (W.x - S.com.x) + gz * (W.z - S.com.z) - W.y; if (g <= 0) continue; PV.crossVectors(S.w, R).add(S.v); const vn = PV.dot(N), f = kistir(g * 95 - vn * 5, 0, 55); F.copy(N).multiplyScalar(f); PV.addScaledVector(N, -vn); const u = PV.length(); if (u > 0.01) F.addScaledVector(PV, -Math.min(f * 0.55, u / h * 0.12) / u); TOP.add(F); TQ.add(T1.crossVectors(R, F)); yuk = Math.max(yuk, f); }
    /* paletli: dönüş iki paletin farkıdır */ if (tank && temas > 2) { const yw = S.w.dot(Y); TQ.addScaledVector(Y, (a.donus - yw) * S.I[1] * 9); }
    S.v.addScaledVector(TOP, h); S.v.multiplyScalar(1 - 0.0022 * S.v.length() * h); /* tork gövde ekseninde ataletle bölünür */ S.w.addScaledVector(X, TQ.dot(X) / S.I[0] * h).addScaledVector(Y, TQ.dot(Y) / S.I[1] * h).addScaledVector(Z, TQ.dot(Z) / S.I[2] * h); S.w.multiplyScalar(1 - (temas ? 0.9 : 0.25) * h); const wl = S.w.length(); if (wl > 7) S.w.multiplyScalar(7 / wl);
    S.com.addScaledVector(S.v, h); if (wl > 1e-6) { Q.setFromAxisAngle(T1.copy(S.w).multiplyScalar(1 / Math.max(1e-6, S.w.length())), S.w.length() * h); S.q.premultiply(Q).normalize(); }
  }
  X.set(1, 0, 0).applyQuaternion(S.q); Y.set(0, 1, 0).applyQuaternion(S.q); Z.set(0, 0, 1).applyQuaternion(S.q);
  /* yerin altına inmesin. Devrilen araç kendi kendine düzelmez: öyle kalır (bkz. Arac.devril) */ const taban = ay - 0.6; if (S.com.y < taban) { S.com.y = ay + S.hc; S.v.y = Math.max(0, S.v.y); } S.ters = Y.y < 0.42 && S.v.lengthSq() < 3 ? S.ters + dt : 0; if (S.ters > 1.1) a.devril();
  a.p.copy(S.com).addScaledVector(Y, -S.hc).addScaledVector(Z, -S.zc); E.setFromQuaternion(S.q); a.yaw += sar(E.y - a.yaw); a.egim = -E.x; a.yatis = -E.z; a.v = S.v.dot(Z); if (k.el && !k.gaz && temas && S.v.lengthSq() < 0.03 && Math.abs(Z.y) < 0.6) { S.v.multiplyScalar(0.5); a.v *= 0.5; }
  for (const c of S.K) if (c.t) { const y = kistir(c.bas - S.c0, -0.17, 0.15); c.t.k = (c.t.k ?? 0) + (y - (c.t.k ?? 0)) * Math.min(1, dt * 26); }
  /* sert iniş */ const hava = temas === 0; if (hava) S.havaS = (S.havaS ?? 0) + dt; else { if ((S.havaS ?? 0) > 0.55 && S.dv < -7) { a.sars = 1; a.hasarAl((-S.dv - 7) * 7, 'carpma'); } S.havaS = 0; } S.dv = S.v.y; S.temas = temas; S.kay = S.kay * 0.8 + kayma / adim * 0.2; S.p0.copy(a.p); S.yaw0 = a.yaw; S.v0 = a.v; return S;
}
/** Çarpma çözümünden sonra: itildiği yönde hızı kesilir, burnu döner. dx,dz itilme. */
export function surusCarpti(a, dx, dz, vOnce) {
  const S = a.sd; if (!S?.p0) return; const m = Math.hypot(dx, dz); if (m > 1e-4) { const nx = dx / m, nz = dz / m, vn = S.v.x * nx + S.v.z * nz; if (vn < 0) { S.v.x -= nx * vn * 1.12; S.v.z -= nz * vn * 1.12; const s = Math.sin(a.yaw), c = Math.cos(a.yaw), yan = nx * c - nz * s; S.w.y += kistir(yan * Math.sign(vOnce || 1) * Math.min(6, -vn) * 0.10, -0.9, 0.9); } }
  a.v = S.v.x * Math.sin(a.yaw) + S.v.z * Math.cos(a.yaw); S.p0.copy(a.p); S.yaw0 = a.yaw; S.v0 = a.v;
}

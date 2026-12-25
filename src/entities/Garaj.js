/* ============================================================
   Garaj.js — ARAÇ DEPOSUNDAN YENİ ARAÇ ÇIKMASI

   Kaybedilen aracın yenisi depodan kendi gelir: ikaz lambası
   döner, kapı kanat kanat yukarı kayar, araç karanlıktan çıkıp
   şeritten yürür, geri geri park yerine yanaşır, kapı kapanır.
   Kapı oyuncuya da açılır: yaya ya da araçla yaklaşınca kalkar,
   içerideyken açık kalır, uzaklaşınca iner. Engel kutusu kanatla
   birlikte yükselir; kapı açıkken geçişi tutan bir şey yoktur.

   Uzakta kimse bakmıyorsa araç doğrudan yerine konur.
   ============================================================ */
import * as THREE from 'three';
import { kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { PARK_YERLERI } from '../world/AracParki.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), sar = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yon = (y) => [Math.sin(y), Math.cos(y)];

export class Garaj {
  constructor(filo, G) { this.f = filo; this.c = filo.c; this.G = G; this.sira = []; this.is = null; this.kapi = 0; this.t = 0; }
  sifirla() { this.sira.length = 0; if (this.is) this.is.a.senaryo = null; this.is = null; this.kapi = 0; this._kapiYaz(0); }
  iste(no) { if (!this.sira.includes(no) && this.is?.no !== no) this.sira.push(no); }

  /** İçeriden park yerine: [x, z, yaw, ileri mi] örnekleri. */
  _yol(no) {
    const G = this.G, y = PARK_YERLERI[no], z0 = G.serit, uzun = y.x < -62, r = uzun ? 8.5 : 6.2, by = PI / 2 + 0.95, B = [y.x + r * 0.82, z0 - r * 0.16], L = []; const ek = (P, T0, Q, T1, geri) => { for (let i = L.length ? 1 : 0; i <= 26; i++) { const t = i / 26, a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = -2 * t ** 3 + 3 * t * t, d = t ** 3 - t * t, a1 = 6 * t * t - 6 * t, b1 = 3 * t * t - 4 * t + 1, c1 = -a1, d1 = 3 * t * t - 2 * t, dx = a1 * P[0] + b1 * T0[0] + c1 * Q[0] + d1 * T1[0], dz = a1 * P[1] + b1 * T0[1] + c1 * Q[1] + d1 * T1[1]; L.push([a * P[0] + b * T0[0] + c * Q[0] + d * T1[0], a * P[1] + b * T0[1] + c * Q[1] + d * T1[1], Math.atan2(dx, dz) + (geri ? PI : 0), geri]); } };
    const A = [G.ic.x, z0], M = [Math.max(G.agiz + 7, y.x - 5), z0]; ek(A, [M[0] - A[0], 0], M, [M[0] - A[0], 0], false); const m1 = Math.hypot(B[0] - M[0], B[1] - M[1]) || 1, [sx, sz] = yon(by); if (B[0] > M[0] + 1) ek(M, [m1, 0], B, [sx * m1, sz * m1], false); else { B[0] = M[0]; B[1] = M[1]; } const son = L.at(-1), [bx, bz] = yon(son[2]), m2 = Math.hypot(y.x - son[0], y.z - son[1]) * 1.15; ek([son[0], son[1]], [-bx * m2, -bz * m2], [y.x, y.z], [0, m2], true);
    let u = 0; for (let i = 0; i < L.length; i++) { if (i) u += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); L[i].push(u); } return L;
  }
  _kapiYaz(o) { const G = this.G, m = G.kapi, H = G.kapiH, n = m.count, h = H / n, M = this._m ??= new THREE.Matrix4(), q = this._q ??= new THREE.Quaternion(), e = this._eu ??= new THREE.Euler(); for (let i = 0; i < n; i++) { const s = (i + 0.5) * h + o * (H - 0.12), k = s - H; const y = k <= 0 ? s : H + 0.10, iceri = k <= 0 ? 0 : k, a = k <= -h * 0.5 ? 0 : kistir((k + h * 0.5) / h, 0, 1) * PI / 2; q.setFromEuler(e.set(-a, 0, 0)); M.compose(V(0, y, -iceri), q, V(1, 1, 1)); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; const K = G.kutu; K.min.y = G.y + o * H; K.pasif = o > 0.96; }
  _icinde(x, z, pay = 0) { const G = this.G; return x < G.agiz + pay && x > G.agiz - G.derin && Math.abs(z - G.serit) < G.yari; }
  /** Oyuncu (ya da bindiği araç) kapının önünde mi, içeride mi? */
  _oyuncuya() { const G = this.G, b = this.f.binili, p = b ? b.p : this.c.oyuncu.konum, r = (b ? b.T.d * 0.5 + 7 : 5.5) + (this.oyAc ? 2.5 : 0); this.oyIc = this._icinde(p.x, p.z, 0.5); this.oyAc = Math.abs(p.y - G.y) < 5 && (this.oyIc || Math.hypot(p.x - G.agiz, p.z - G.serit) < r); return this.oyAc; }
  /** İçeride ya da kapı ağzında kalan asker var mı? Kapı onların üstüne kapanmaz. */
  _askere(dt) { if ((this._as = (this._as ?? 0) - dt) > 0) return this.asAc; this._as = 0.3; return this.asAc = (this.c.birlik?.askerler ?? []).some((a) => a.canli && !a.arac && a.sahadaMi && this._icinde(a.konum.x, a.konum.z, 2.2)); }
  _yolBos(a, x, z) { const o = this.c.oyuncu; if (this.f.binili !== a && Math.hypot(o.konum.x - x, o.konum.z - z) < 3.4) return false; for (const b of this.f.liste) if (b !== a && !b.yok && Math.hypot(b.p.x - x, b.p.z - z) < (b.T.d + a.T.g) * 0.5 + 0.4) { if (b.parkNo !== undefined && !b.senaryo && Math.hypot(b.p.x - PARK_YERLERI[b.parkNo].x, b.p.z - PARK_YERLERI[b.parkNo].z) < 1.5) continue; return false; } return true; }

  guncelle(dt) {
    const G = this.G; if (!G) return; const uzak = this.f.uzaklik(G.yer), oy = this._oyuncuya() | this._askere(dt), dolu = !this.is && this.sira.length && this.f.liste.some((q) => !q.yok && this._icinde(q.p.x, q.p.z, 3));
    /* yeni araç ancak kapı kapalıyken ve içerisi boşken hazırlanır: kimsenin gözü önünde belirmez */
    if (dolu && uzak > 45) { this.f._parkaKoy(this.sira.shift()); return; }
    if (!this.is && this.sira.length && !dolu && (uzak > 230 || (this.kapi === 0 && !oy))) { const no = this.sira.shift(); if (uzak > 230) { this.f._parkaKoy(no); return; } const L = this._yol(no), a = this.f._parkaKoy(no); a.p.set(L[0][0], G.y, L[0][1]); a.yaw = a.dorseYaw = L[0][2]; a.senaryo = true; a.koltuk.surucu = 'npc'; a._zemin(1, true); a._yaz(0); this.is = { no, a, L, u: 0, v: 0, i: 0, t: 0, asama: 'ac', bek: 0 }; ses.isabet?.('metal', G.yer); }
    const S = this.is; const hd = oy || (S && S.asama !== 'kapat') || (!S && this.f.liste.some((q) => !q.yok && Math.abs(q.p.x - G.agiz) < q.T.d * 0.5 + 0.6 && Math.abs(q.p.z - G.serit) < 4)) ? 1 : 0, once = this.kapi; this.kapi = kistir(this.kapi + (hd ? dt / (oy ? 1.5 : 3.4) : -dt / 3.8), 0, 1); if (once !== this.kapi) { const w = this.kapi, k = w * w * (3 - 2 * w); this._kapiYaz(k); if (((w * 9) | 0) !== ((once * 9) | 0) && uzak < 90) ses.isabet?.('metal', G.yer); if ((once === 0 || once === 1) && uzak < 110) ses.kapi?.('demir', !!hd, G.yer); }
    if (G.lamba) { const yan = this.kapi > 0 && (this.kapi < 1 || !!S); G.lamba.visible = yan; if (yan) G.lamba.rotation.y += dt * 7; } if (!S) return; S.t += dt; const a = S.a; if (!a.canli || a.yok) { this.is = null; return; }
    if (S.asama === 'ac') { if (this.kapi >= 1 && S.t > 3.9) S.asama = 'yol'; this._koy(a, S, dt, 0); return; }
    const L = S.L, son = L.at(-1), geri = L[S.i][3], don = L.findIndex((q) => q[3]), ucu = geri ? son[4] : L[don - 1][4], kal = ucu - S.u, hiz = geri ? 2.6 : 5.2; const onde = L.find((q) => q[4] > S.u + 4.5) ?? son; const bos = this._yolBos(a, onde[0], onde[1]); S.bek = bos ? 0 : S.bek + dt; if (S.bek > 4 && S.bek - dt <= 4 && uzak < 80) ses.korna?.(a.p, a.T.d > 6); const h = bos ? Math.min(hiz, 0.35 + Math.sqrt(Math.max(0, kal) * 2.2)) : 0; S.v += kistir(h - S.v, -4 * dt, 2.2 * dt); S.u += S.v * dt;
    if (kal < 0.05 || S.u >= ucu) { S.u = ucu; S.v = 0; if (!geri) { S.dur = (S.dur ?? 0) + dt; if (S.dur > 0.7) { S.i = don; S.u += 0.02; } } else { a.senaryo = null; a.koltuk.surucu = null; a.v = 0; a.donus = 0; a.p.x = son[0]; a.p.z = son[1]; a.yaw = sar(son[2]); a.dorseYaw = a.yaw; this.is = null; return; } }
    while (S.i < L.length - 1 && L[S.i + 1][4] <= S.u) S.i++; this._koy(a, S, dt, geri ? -S.v : S.v); if (S.asama === 'yol' && S.u > a.T.d + 9) { S.asama = 'kapat'; }
  }
  _koy(a, S, dt, v) {
    const L = S.L, p = L[S.i], q = L[Math.min(L.length - 1, S.i + 1)], m = q[4] - p[4], t = m > 1e-4 ? kistir((S.u - p[4]) / m, 0, 1) : 0, d = sar(q[2] - p[2]), y0 = a.yaw; a.p.x = p[0] + (q[0] - p[0]) * t; a.p.z = p[1] + (q[1] - p[1]) * t; a.yaw = q[3] === p[3] ? p[2] + d * t : p[2]; a.v = v; const w = Math.abs(v) > 0.2 ? Math.atan(sar(a.yaw - y0) / Math.max(dt, 1e-3) / v * (a.T.ding ?? 3)) : 0; a.donus += (kistir(w, -0.6, 0.6) - a.donus) * Math.min(1, dt * 5); if (a.m.dorse) a.dorseYaw += sar(a.yaw - a.dorseYaw) * Math.min(1, Math.abs(v) * dt * 0.35);
    a._zemin(dt); a._ses(this.f.uzaklik(a.p), dt); a._yaz(this.f.uzaklik(a.p)); a.kare++;
  }
}

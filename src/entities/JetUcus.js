/* ============================================================
   JetUcus.js — F-16'YI OYUNCUNUN UÇURMASI

   Uçuş her eksende serbesttir: burun, kameranın baktığı yere
   döner; kamera dünyaya değil kendi eksenlerine göre çevrildiği
   için takla, ters uçuş ve dalış sınırsızdır. Yatışı, dönüşün
   gerektirdiği kadar uçak kendi verir; A/D basılı tutulunca tono
   atar, bırakılınca kendini düzeltir.

     W/S gaz     Shift art yakıcı     Boşluk hava freni
     G teker     X ışıldak            Z takla
     C etrafa bak  V kamera           1-5, tekerlek: silah
     L otomatik iniş                  F atla

   Burun önce döner, uçak ardından gelir: dönüşte hız vektörü burnun
   gerisinde kalır (hücum açısı), sürtünme artar, hız düşer. Dönüş
   kuvvetle sınırlıdır; en çevik hız 300-400 km/sa arasıdır. Uzun süre
   yüksek kuvvette göz kararır.

   Yer uyarısı pilot sersemlese bile çalışır: çarpmaya az kala
   burun kendiliğinden kalkar.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';
import { JetEkran } from './JetEkran.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, YUK = V(0, 1, 0);
const A = V(), B = V(), C = V(), D = V(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4();
/** Uçuş alanı: dağların görünen ucundan önce uçak kendisi döner. */
export const JET_SINIR = { x0: -2250, x1: 1050, z0: -2250, z1: 1280, y: 1500 };

/** Askıdaki yük. ara: iki atış arası, R/H: etki yarıçapı ve hasarı */
export const YUKLER = [
  { k: 'roket', ad: 'Roket', adet: 76, ara: 0.11 },
  { k: 'bomba', ad: 'Bomba', adet: 16, ara: 0.24 },
  { k: 'agir', ad: 'Ağır bomba', adet: 4, ara: 0.9 },
  { k: 'gudumlu', ad: 'Güdümlü füze', adet: 8, ara: 0.6 },
  { k: 'hava', ad: 'Hava füzesi', adet: 6, ara: 0.6 },
  { k: 'aziz', ad: 'AZİZ', adet: 0, ara: 3, ozel: true }
];
export const YUK_TAM = () => Object.fromEntries(YUKLER.map((y) => [y.k, y.adet]));
const KAMERA = [{ d: 19, h: 4.4 }, { d: 13.5, h: 3.1 }, { kokpit: true }, { burun: true }, { film: true }];
const ISILDAK = 24;
/** [başlangıç, bitiş, baktığı nokta]: ileri, yana, yukarı (metre) */
const FILM = [[[3, 27, 1], [-7, 25, 3.5], -3], [[-30, -9, 3], [-22, -5, 7], 4], [[20, -13, 4.5], [13, -17, 2], -1], [[-4, 15, -5.5], [5, 18, -3], -2], [[-15, 30, 11], [-4, 34, 7], -1]];

const pl_eskort = (p) => p.eskort?.degistir();
export class JetUcus {
  /** @param {import('./Pilot.js').Pilot} pilot */
  constructor(pilot) { this.p = pilot; this.c = pilot.c; this.q = new THREE.Quaternion(); this.f = V(1, 0, 0); this.ust = V(0, 1, 0); this.sag = V(0, 0, 1); this.hedefYon = V(1, 0, 0); this.kam = 0; this.sec = 'roket'; this.kilit = null; }

  /** Kokpite oturunca. yon: pistin yönü (+1/-1) */
  basla(yon) {
    this.f.set(yon, 0, 0); this.ust.set(0, 1, 0); this.w = this.rr = this.gaz = 0; this.yakici = this.fren = false; this.frenOr = 0; this.govde = false; this.teker = 1; this.tekerOr = 1; this.tekerEl = false; this.isildak = ISILDAK; this.isikSure = 0; this.takla = 0; this.kalkis = 0; this.cekis = 0; this.kac = 0; this.kilit = null; this.kilitT = 0; this.serbest = false; this.uyarT = 0; this.indi = false; this.toplan = 0; this.uyari = 0; this.dik = 0;
    const o = this.c.oyuncu; o.bakis.yaw = yon > 0 ? -PI / 2 : PI / 2; o.bakis.pitch = -0.1; this.sy = NaN;
  }

  /* ---------------- bakış ---------------- */
  /** Fareyi kameranın kendi eksenlerinde çevirir; o.bakis yalnız sonucu taşır. */
  bak(o, dt, kapali) {
    const q = this.q, g = this.c.girdi, a = this.p.binili; if (!(Math.abs(o.bakis.yaw - this.sy) < 1e-4 && Math.abs(o.bakis.pitch - this.sp) < 1e-4)) q.setFromEuler(E.set(o.bakis.pitch, o.bakis.yaw, 0, 'YXZ'));
    o.bakis.yaw = o.bakis.pitch = 0; o.bakisGuncelle(dt); let dx = o.bakis.yaw, dy = o.bakis.pitch; const T = g.basili, ok = (k) => !kapali && T.has(k);
    if (ok('ArrowUp')) dy -= 1.5 * dt; if (ok('ArrowDown')) dy += 1.5 * dt; if (ok('ArrowLeft')) dx += 1.3 * dt; if (ok('ArrowRight')) dx -= 1.3 * dt;
    if (this.takla > 0) { const s = Math.min(this.takla, 1.75 * dt); this.takla -= s; dy += s; this.cekis = 0.5; }
    if (Math.abs(dy) > dt * 0.25) this.cekis = 0.5; else this.cekis -= dt;
    const onceki = this.serbest; this.serbest = !this.p.oto && !a.yerde && ok('KeyC'); if (this.serbest && !onceki) this.hedefYon.copy(this.f); if (!this.serbest && onceki) this.toplan = 1;
    /* yana dönüş: düz uçuşta ufka göre, dikken kameranın kendi eksenine göre */ B.set(0, 1, 0).applyQuaternion(q); { const s = B.y, e = C.copy(B).addScaledVector(YUK, 3 * s * Math.abs(s)).normalize(); q.premultiply(Q.setFromAxisAngle(e, dx)).multiply(Q.setFromAxisAngle(A.set(1, 0, 0), dy)); }
    const yon = A.set(0, 0, -1).applyQuaternion(q), ust = B.set(0, 1, 0).applyQuaternion(q);
    /* ufka doğrulma: dik ya da ters çekişteyken karışmaz */
    { const w = C.copy(YUK).addScaledVector(yon, -yon.y), n = w.length(); if (n > 0.05) { w.divideScalar(n); const a = Math.atan2(D.crossVectors(ust, w).dot(yon), ust.dot(w)), hiz = ust.y < 0.1 && this.cekis > 0 ? 0 : 2.6 * n; q.premultiply(Q.setFromAxisAngle(yon, kistir(a, -hiz * dt, hiz * dt))); } }
    /* etrafa bakış bitince kamera burnun arkasına döner */
    if (this.toplan > 0) { const n = yon.angleTo(this.f); if (n < 0.06 || (this.toplan -= dt) <= 0) this.toplan = 0; else { D.crossVectors(yon, this.f); if (D.lengthSq() < 1e-5) D.copy(ust); q.premultiply(Q.setFromAxisAngle(D.normalize(), Math.min(n, Math.max(n * 6, 1.2) * dt))); } }
    else if (!this.serbest && !this.p.oto) { const n = yon.angleTo(this.f), en = a.yerde ? 1.5 : 2.1; if (n > en) { D.crossVectors(yon, this.f); if (D.lengthSq() < 1e-5) D.copy(ust); q.premultiply(Q.setFromAxisAngle(D.normalize(), n - en)); } }
    q.normalize(); yon.set(0, 0, -1).applyQuaternion(q); this.sy = o.bakis.yaw = Math.atan2(-yon.x, -yon.z); this.sp = o.bakis.pitch = Math.asin(kistir(yon.y, -1, 1)); this.p._yon.copy(yon); if (!this.serbest && !(this.toplan > 0)) this.hedefYon.copy(yon);
  }

  /* ---------------- uçuş ---------------- */
  guncelle(a, g, dt, kapali) {
    const pl = this.p, u = pl.U, v = kapali ? { x: 0, z: 0 } : g.hareketVektoru(), gz = pl._gaz !== undefined && pl._gaz !== null ? pl._gaz : -v.z; this.yakici = !kapali && !this.govde && g.eylem('kos'); this.fren = !kapali && g.eylem('zipla'); if (this.yakici) this.gaz = Math.min(1, this.gaz + dt * 2); this.gaz = kistir(this.gaz + gz * dt * 0.6, 0, 1); if (this.fren) this.gaz = Math.max(0, this.gaz - dt * 0.5); this.frenOr += ((this.fren ? 1 : 0) - this.frenOr) * Math.min(1, dt * 6); this.isikSure = Math.max(0, this.isikSure - dt); this.uyarT = Math.max(0, this.uyarT - dt);
    if (a.yerde) { if (!this._yerde(a, u, gz, v, dt)) return; } else if (!this._havada(a, u, v, dt)) return;
    this.tekerOr += kistir(this.teker - this.tekerOr, -dt * 0.62, dt * 0.62); this.sag.crossVectors(this.f, this.ust).normalize(); a.havadaMi = !a.yerde; const f = this.f;
    M4.makeBasis(f, A.crossVectors(this.sag, f), this.sag); u.nesne.quaternion.setFromRotationMatrix(M4); if (a.yerde && !this.govde) u.nesne.rotateZ(kistir((a.v - 40) / 90, 0, 0.13));
    pl.by = Math.atan2(-f.z, f.x); a.yaw = pl.by + PI / 2; if (a.yerde || !this.yol) (this.yol ??= V()).copy(f); pl.hz.copy(this.yol).multiplyScalar(a.v); if (a.yerde) { this.g = 1; this.hucum = 0; } u.p.copy(a.p); pl.gaz = this.gaz; u.takim?.uygula(this.tekerOr); u.yuzeyler?.(kistir((this.dik ?? 0) * 0.8, -1, 1), kistir(this.rr / 3, -1, 1), this.frenOr, kistir((v.x ?? 0) * 0.35, -0.4, 0.4));
    if (u.parasut) { const ac = !!(a.yerde && this.indi && this.fren && a.v > 9 && !this.govde); if (ac !== u.parasut.visible) u.parasut.visible = ac; }
    if (u.alev) { u.alev.visible = this.gaz > 0.12; u.alev.userData.ayar?.(this.gaz, this.yakici ? 1 : 0); } pl._ses?.(a.p, 0.15 + this.gaz * 0.6 + (this.yakici ? 0.3 : 0));
    if (a.yerde && !this.govde && a.v < 1 && pl._pist(a.p.x, a.p.z, 0) && (pl._ik = (pl._ik ?? 0) + dt) > 0.3) { pl._ik = 0; for (const y of YUKLER) if (!y.ozel) a.yuk[y.k] = Math.min(y.adet, a.yuk[y.k] + Math.ceil(y.adet / 12)); a.mermi = Math.min(a.T.mermi, a.mermi + 150); a.can = Math.min(a.enCan, a.can + 30); this.isildak = Math.min(ISILDAK, this.isildak + 2); }
  }

  _yerde(a, u, gz, v, dt) {
    const pl = this.p, f = this.f, k = pl._yon;
    if (this.govde) { a.v = Math.max(0, a.v - 17 * dt); this.gaz = 0; if (a.v > 3 && Math.random() < 0.8) { this._kivilcim(a.p, 2); if (Math.random() < 0.3) this.c.oyuncu.sarsintiEkle(0.12); } }
    else { const h = this.gaz * 92 + (this.yakici ? 50 : 0); a.v += ((h - a.v) * (this.gaz > 0.1 ? 0.135 : 0.5) - ((gz < 0 ? 9 : 0) + (this.fren ? 22 : 0)) * Math.min(1, a.v)) * dt; a.v = Math.max(0, a.v); }
    const hd = Math.atan2(k.x, k.z), yy = Math.atan2(f.x, f.z), d = this.govde ? 0 : kistir(Math.atan2(Math.sin(hd - yy), Math.cos(hd - yy)) * 1.2 - v.x * 0.5, -0.7, 0.7) * kistir(a.v / 6, 0, 1) * (a.v > 30 ? 0.35 : 1), y = yy + d * dt; f.set(Math.sin(y), 0, Math.cos(y)); this.ust.set(0, 1, 0); this.rr = this.dik = this.w = 0;
    a.p.addScaledVector(f, a.v * dt); a.p.y = pl.yer(a.p.x, a.p.y, a.p.z) + (this.govde ? 1.12 : u.teker);
    if (a.v > 64 && !this.fren && !this.govde && this.gaz > 0.35) { a.yerde = false; this.indi = false; f.y = 0.10; f.normalize(); this.kalkis = 2.6; this.teker = 1; this.tekerEl = false; }
    B.set(a.p.x, a.p.y - 1, a.p.z); const ox = B.x, oz = B.z; pl._coz(B, 2.2, 2.4, 0); if (Math.hypot(B.x - ox, B.z - oz) > 0.02) { a.p.x = B.x; a.p.z = B.z; if (a.v > 16) { pl.hasarAl(a, a.v * 9, 'carpma'); if (!pl.binili) return false; } a.v *= 0.4; } return true;
  }

  _havada(a, u, v, dt) {
    const pl = this.p, f = this.f, ust = this.ust, S = JET_SINIR, yer = pl.yer(a.p.x, a.p.y, a.p.z), agl = a.p.y - yer, pistte = pl._pist(a.p.x, a.p.z, 60) && a.v < 95, h = this._h ??= V(); h.copy(this.hedefYon);
    { const x = a.p.x < S.x0 ? 1 : a.p.x > S.x1 ? -1 : 0, z = a.p.z < S.z0 ? 1 : a.p.z > S.z1 ? -1 : 0; if (x || z) h.set(x, a.p.y < 120 ? 0.1 : -0.05, z).normalize(); if (a.p.y > S.y && h.y > -0.1) { h.y = -0.15; h.normalize(); } }
    if (this.kalkis > 0) { this.kalkis -= dt; if (h.y < 0.22) { h.y = 0.22; h.normalize(); } }
    /* hıza göre dönüş kabiliyeti: en çevik olduğu aralık 300-450 km/sa */
    const enH = Math.min(2.15 * kistir(a.v / 82, 0.28, 1), 172 / a.v + 0.06); this.kac = 0;
    if (!pistte && f.y < -0.03) { const R = a.v / enH, kayip = R * (1 - Math.sqrt(Math.max(0, 1 - f.y * f.y))); if (agl < kayip * 1.2 + a.v * 0.28 + 9) { const m = Math.hypot(f.x, f.z); if (m > 0.25) h.set(f.x / m, 0.35, f.z / m); else h.copy(ust).addScaledVector(YUK, 0.3); h.normalize(); this.kac = 1; } }
    if (!pistte && h.y < 0.8) { let en = -1; const m = Math.hypot(f.x, f.z) || 1; for (const s of [0.3, 0.6, 0.95, 1.35, 1.8, 2.3]) { const uz = s * a.v * m; if (uz < 6) continue; en = Math.max(en, (pl.yer(a.p.x + f.x / m * uz, 9999, a.p.z + f.z / m * uz) + 9 - a.p.y) / uz); } if (en > Math.max(h.y, f.y - 0.05) && en > -0.35) { const n = Math.hypot(h.x, h.z) || 1, y = Math.min(0.9, en + 0.12), t = Math.sqrt(1 - y * y); h.set(h.x / n * t, y, h.z / n * t); this.kac = 1; } }

    /* burnu hedefe en kısa yaydan çevir */
    const ang = h.angleTo(f), ek = C.crossVectors(f, h); if (ek.lengthSq() < 1e-6) ek.crossVectors(f, ust); ek.normalize(); const hed = Math.min(ang * 4.6, enH * (this.kac ? 1.5 : 1)); this.w += (hed - this.w) * Math.min(1, dt * (this.kac ? 11 : 7)); const t = D.copy(h).addScaledVector(f, -h.dot(f)); if (t.lengthSq() > 1e-8) t.normalize(); this.dik = t.dot(ust) * Math.min(1, this.w / enH);
    f.applyAxisAngle(ek, Math.min(ang, this.w * dt)).normalize(); ust.addScaledVector(f, -ust.dot(f)); if (ust.lengthSq() < 1e-6) ust.copy(YUK); ust.normalize();
    /* yatış: kaldırma kuvveti dönüşün içine baksın */
    const w0 = A.copy(YUK).addScaledVector(f, -f.y), wn = w0.length(), g = kistir(this.w / enH, 0, 1) * (this.teker && agl < 70 ? 1.1 : 3.8); if (wn > 1e-3) { const e = t.dot(w0) / wn; if (e < 0 && ust.dot(w0) > 0 && ang < 1.0) t.addScaledVector(w0, -e / wn * 0.94); } w0.addScaledVector(t, g); w0.addScaledVector(f, -w0.dot(f));
    let rr; if (Math.abs(v.x) > 0.25) rr = v.x * 3.7; else if (w0.lengthSq() > 0.01) { w0.normalize(); rr = kistir(Math.atan2(B.crossVectors(ust, w0).dot(f), ust.dot(w0)) * 4.4, -3.6, 3.6); } else rr = 0; this.rr += (rr - this.rr) * Math.min(1, dt * 8); ust.applyAxisAngle(f, this.rr * dt).normalize();

    /* hız: itki, yerçekimi, dönüşte sürtünme, fren, teker */
    const yol = this.yol ??= V().copy(f), tut = 1.05 + a.v / 30, onceki = yol.angleTo(f); yol.lerp(f, 1 - Math.exp(-tut * dt)).normalize(); const aci = this.hucum = Math.min(0.62, yol.angleTo(f)); void onceki;
    const itki = 4.5 + this.gaz * 21 + (this.yakici ? 22 : 0), dir = 0.00100 * (1 + this.teker * 0.8 + this.frenOr * 5.5); a.v += (itki - dir * a.v * a.v - 9.4 * f.y - a.v * aci * aci * 2.6 - this.w * a.v * 0.032) * dt; a.v = Math.max(24, a.v);
    /* tutunma kaybı: yavaşlayınca burun düşer, kanat titrer */ if (a.v < 46) { const q = (46 - a.v) / 22; f.y -= dt * q * 0.75; f.normalize(); yol.y -= dt * q * 0.55; yol.normalize(); if (!this.teker) { this.c.oyuncu.sarsintiEkle(0.02 * q); if ((this._svT = (this._svT ?? 0) - dt) <= 0 && agl > 12) { this._svT = 1.1; ses.arayuz('hata'); } } } this.savrul = a.v < 46 && !this.teker; a.p.addScaledVector(yol, a.v * dt);
    /* kuvvet */ const gg = 1 + this.w * a.v / 9.81 * 0.46 * Math.sign(this.dik || 1); this.g = (this.g ?? 1) + (gg - (this.g ?? 1)) * Math.min(1, dt * 6); this.gT = kistir((this.gT ?? 0) + (this.g > 7.2 ? dt * (this.g - 6.4) * 0.55 : -dt * 1.1), 0, 4); if (this.gT > 1.6) this.c._karart = Math.max(this.c._karart ?? 0, kistir((this.gT - 1.6) / 2.4, 0, 1) * 0.72);
    { const b = kistir((aci - 0.16) / 0.3, 0, 1) + kistir((a.v - 185) / 60, 0, 0.5); if (b > 0.02) this.c.oyuncu.sarsintiEkle(b * 0.03); }

    /* tekerler: oyuncu karışmadıkça kendisi açar kapar */
    const iner = this.kalkis <= 0 && pl._pist(a.p.x, a.p.z, 420) && a.v < 92 && agl < 70 && f.y < 0.05; if (!this.tekerEl) { if (iner && !this.teker) this._tekerCevir(1); else if (agl > 34 && this.teker && !iner && this.kalkis <= 0) this._tekerCevir(0); } else if (iner && !this.teker && this.uyarT <= 0) { this.uyarT = 2.2; ses.arayuz('hata'); this.uyari = 1; } if (this.teker) this.uyari = 0;
    const yn = pl.yer(a.p.x, a.p.y, a.p.z) + (this.tekerOr > 0.75 ? u.teker : 1.12);
    if (a.p.y <= yn) {
      if (!(pl._pist(a.p.x, a.p.z, 0) && f.y > -0.27 && ust.y > 0.72)) { pl.hasarAl(a, 9999, 'carpma'); return false; }
      const sert = -f.y * a.v; a.p.y = yn; a.yerde = true; this.indi = true; f.y = 0; f.normalize(); this.gaz = Math.min(this.gaz, 0.1); this.takla = 0;
      if (this.tekerOr > 0.75) { this.teker = 1; for (let i = 0; i < 4; i++) this.c.patlama.toz(a.p.x, yn - u.teker + 0.2, a.p.z + isaretliRastgele(2), 3, 'beton', { t: 0.4 }); ses.isabet?.('beton', a.p); if (sert > 9) pl.hasarAl(a, (sert - 9) * 22, 'carpma'); }
      else { this.govde = true; this.teker = 0; this._kivilcim(a.p, 14); ses.isabet?.('metal', a.p); this.c.oyuncu.sarsintiEkle(1); pl.hasarAl(a, a.enCan * 0.35 + sert * 14, 'carpma'); if (pl.binili) this.c.hud.altyazi('Tekerler kapalıydı, gövde üstü indik!', 2600); }
      return !!pl.binili;
    }
    { B.set(a.p.x, a.p.y - 0.8, a.p.z); const ox = B.x, oz = B.z; pl._coz(B, 1.6, 1.6, 0); if (Math.hypot(B.x - ox, B.z - oz) > 0.02) { this.c.yikim?.vur(a.p, 800); pl.hasarAl(a, 9999, 'carpma'); return false; } } return true;
  }

  _tekerCevir(n) { if (this.teker === n) return; this.teker = n; ses.kapi?.('demir', !!n, this.p.binili.p); }
  _kivilcim(p, n) { for (let i = 0; i < n; i++) this.c.balistik.parcacikEkle({ konum: V(p.x + isaretliRastgele(1.5), p.y - 0.95, p.z + isaretliRastgele(1.2)), hiz: V(-this.f.x * 6 + isaretliRastgele(5), rastgele(1, 5), -this.f.z * 6 + isaretliRastgele(5)), renk: new THREE.Color(0xffb04a), boyut: 0.22, sure: rastgele(0.3, 0.8), yercekimi: 1, surukleme: 0.4 }); }

  /* ---------------- tuşlar ---------------- */
  girdi(g) {
    const a = this.p.binili, t = (k) => g.bubasildi.has(k); if (this.p.oto) return;
    if (t('KeyT')) pl_eskort(this.p); if (t('KeyG')) { if (a.yerde) this.c.hud.altyazi('Yerdeyken tekerler kapanmaz.', 1300); else { this.tekerEl = true; this._tekerCevir(this.teker ? 0 : 1); } }
    if (t('KeyX') && !a.yerde && this.isildak > 0 && this.isikSure < 3) { this.isikSure = 4.5; if (!HILE.mermi) this.isildak -= 4; this._isildakAt(a); }
    if (t('KeyZ') && !a.yerde && this.takla <= 0 && a.v > 48) this.takla = PI * 2; if (t('KeyV')) { this.kam = (this.kam + 1) % KAMERA.length; ses.arayuz('gez'); }
    for (let i = 0; i < YUKLER.length; i++) if (t('Digit' + (i + 1))) this._sec(YUKLER[i].k); const tk = Math.sign(g.fare.tekerlek), don = tk || (t('KeyE') || t('KeyR') ? 1 : t('KeyQ') ? -1 : 0); if (don) { const i = YUKLER.findIndex((y) => y.k === this.sec); this._sec(YUKLER[(i + don + YUKLER.length) % YUKLER.length].k); }
  }
  _sec(k) { if (k === this.sec) return; this.sec = k; this.kilit = null; this.kilitT = 0; ses.arayuz('gez'); }
  _isildakAt(a) { for (let i = 0; i < 4; i++) setTimeout(() => { if (this.p.binili !== a) return; ses.isabet?.('metal', a.p); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) this.c.balistik.parcacikEkle({ konum: V().copy(a.p).addScaledVector(this.f, -5).addScaledVector(this.sag, s * 0.8), hiz: V().copy(this.p.hz).multiplyScalar(0.72).addScaledVector(this.sag, s * rastgele(9, 15)).addScaledVector(this.ust, -rastgele(3, 9)), renk: new THREE.Color(q ? 0xffd9a0 : 0xffffff), boyut: q ? 0.9 : 1.6, sure: rastgele(1.4, 2.4), yercekimi: 0.5, surukleme: 0.9 }); }, i * 170); }

  /* ---------------- silahlar ---------------- */
  /** Füze başlığının gördüğü hedef: en ortadaki. */
  _kilitBul(k, dt) {
    const c = this.c, hava = this.sec === 'hava', a = this.p.binili, L = []; if (!hava && this.sec !== 'gudumlu') { this.kilit = null; return; }
    if (hava) { for (const h of c.maresal.havaAraclari) if (h.havada && h.canli) L.push([h, h.p, 0.36, 1500]); }
    else { for (const h of c.filo.liste) if (h.volk && h.canli && !h.yok) L.push([h, h.p, 0.11, 1100]); for (const m of c.dunya.ulke?.ucaksavarlar ?? []) if (m.canli) L.push([m, m.konum, 0.09, 1100]); for (const t of c.dunya.ulke?.tesisler ?? []) if (t.can > 0 && t.can < 1e8) L.push([t, t.konum, 0.06, 1100]); for (const d of c.dalgalar.aktifDusmanlar) if (d.canli) L.push([d, d.konum, 0.05, 900]); }
    let en = null, u = 1e9; for (const [h, p, aci, men] of L) { A.copy(p).sub(a.p); const d = A.length(); if (d > men || d < 20) continue; const n = A.angleTo(k); if (n > aci) continue; const s = n / aci + (h === this.kilit?.h ? -0.35 : 0); if (s < u) { u = s; en = { h, p }; } }
    if (!en || en.h !== this.kilit?.h) { if (en) this.kilitT = 0; this.kilit = en; } else { const o = this.kilitT; this.kilitT += dt; if (o < 0.45 && this.kilitT >= 0.45) ses.arayuz('sec'); }
  }
  get kilitli() { return !!this.kilit && this.kilitT >= 0.45; }

  ates(a, g, dt, k) {
    const pl = this.p, bosluk = HILE.aracSaglam || HILE.mermi, y = YUKLER.find((q) => q.k === this.sec); if ((this._kt = (this._kt ?? 0) - dt) <= 0) { this._kilitBul(k, 0.06 - this._kt); this._kt = 0.06; }
    if (!(g.fareTusu(2) || pl._ates2)) return; if (pl.rk > 0) return; if (a.yuk[y.k] <= 0) { if (g.fareBasildi?.(2)) ses.arayuz('hata'); pl.rk = 0.35; return; } if (y.k === 'hava' && !this.kilitli) return;
    pl.sira ^= 1; const s = pl.sira ? 1 : -1, cik = (yan, asagi, ileri = 0) => V().copy(a.p).addScaledVector(this.sag, yan * s).addScaledVector(this.ust, asagi).addScaledVector(this.f, ileri); let ok = false;
    if (y.k === 'aziz') { const agl = a.p.y - pl.yer(a.p.x, a.p.y, a.p.z); if (agl < 130) { this.c.hud.altyazi('Çok alçak. Paraşüt açılsın diye 130 metrenin üstüne çık.', 2400); pl.rk = 0.8; return; } if (this.c.aziz?.birak(V().copy(a.p).addScaledVector(this.ust, -1.6), V().copy(pl.hz))) { a.yuk.aziz = 0; pl.rk = y.ara; this._sec('roket'); } return; }
    if (y.k === 'roket') { const p = cik(2.88, -0.6, 1.6), yn = V().copy(pl.nis).sub(p).normalize(); if (yn.angleTo(this.f) > 0.24) yn.copy(this.f); yn.x += isaretliRastgele(0.011); yn.y += isaretliRastgele(0.011); yn.z += isaretliRastgele(0.011); ok = pl._at('roket', p, yn.normalize().multiplyScalar(150).add(pl.hz)); if (ok) { this.c.patlama.namlu(p, yn.normalize(), 0.4); ses.atis('roket', p); } }
    else if (y.k === 'bomba' || y.k === 'agir') { ok = pl._at(y.k, cik(1.92, -1.1), V().copy(pl.hz).addScaledVector(this.ust, -3)); if (ok) ses.isabet?.('metal', a.p); }
    else { const p = cik(y.k === 'hava' ? 4.8 : 2.88, -0.7, 0.8), kl = this.kilitli ? this.kilit : null; ok = pl._at(y.k, p, V().copy(this.f).multiplyScalar(40).add(pl.hz), { hedef: kl, nokta: kl ? null : V().copy(pl.nis) }); if (ok) { this.c.patlama.namlu(p, V().copy(this.f), 0.7); ses.atis('roket', p); } }
    if (ok) { pl.rk = y.ara; if (!bosluk) a.yuk[y.k]--; }
  }

  get goz() { return this.p.U?.nesne?.userData.goz ?? null; }
  _kokpitte(v) { if (v === !!this._kk) return; this._kk = v; for (const q of (this._kN = v ? this.p.U?.nesne?.userData.pilotlar : this._kN) ?? []) q.visible = !v; document.body.classList.toggle('jet-kokpit', v); if (!v) { const k = this.c.motor.kamera; k.near = 0.5; k.updateProjectionMatrix(); } }
  /* ---------------- kamera ---------------- */
  kamera(kam, a, dt) {
    const T = KAMERA[this.p.oto ? 0 : KAMERA[this.kam].kokpit && !this.goz ? 3 : this.kam], pl = this.p, yon = A.set(0, 0, -1).applyQuaternion(this.q), ust = B.set(0, 1, 0).applyQuaternion(this.q);
    if (T.burun) { kam.position.copy(a.p).addScaledVector(this.f, 5.05).addScaledVector(this.ust, 1.02); const r = Math.atan2(C.crossVectors(ust, this.ust).dot(yon), ust.dot(this.ust)); kam.quaternion.copy(this.q).premultiply(Q.setFromAxisAngle(yon, r)); pl.kam0.copy(kam.position); return; }
    if (T.kokpit && this.goz && !this.p.oto) { const n = pl.U.nesne; n.updateMatrixWorld(true); kam.position.copy(n.localToWorld(D.set(...this.goz))); const y0 = Math.atan2(C.crossVectors(ust, this.ust).dot(yon), ust.dot(this.ust)); kam.quaternion.copy(this.q).premultiply(Q.setFromAxisAngle(yon, y0)); const s = 0.0009 + a.v * 0.000008 + (this.yakici ? 0.0014 : 0) + (this.hucum ?? 0) * 0.008; kam.position.addScaledVector(this.ust, Math.sin(pl.t * 57) * s + ((this.g ?? 1) - 1) * -0.004).addScaledVector(this.sag, Math.sin(pl.t * 43) * s * 0.7); pl.kam0.copy(kam.position); if (Math.abs(kam.near - 0.05) > 1e-4) { kam.near = 0.05; kam.updateProjectionMatrix(); } this._kokpitte(true); if (pl.U.nesne === pl.H.ucak) (this.ekran ??= new JetEkran(pl.H.ucak)).guncelle(dt, this, a, this.c); return; } this._kokpitte(false);
    /* film kamerası: uçağın çevresinde ağır ağır süzülen çekimler, dokuz saniyede bir açı değişir */
    if (T.film && !a.yerde) { const n = Math.floor((this._flT = (this._flT ?? 0) + dt) / 9) % FILM.length, t = (this._flT % 9) / 9, F_ = FILM[n], ix = (i) => F_[0][i] + (F_[1][i] - F_[0][i]) * t, yv = C.set(this.f.x, 0, this.f.z); if (yv.lengthSq() < 0.02) yv.copy(this.ust); yv.normalize(); const sg = D.set(-yv.z, 0, yv.x), hd = (this._flK ??= V()).copy(a.p).addScaledVector(yv, ix(0)).addScaledVector(sg, ix(1)); hd.y += ix(2); const zy = pl.yer(hd.x, a.p.y + 3, hd.z) + 1.5; if (hd.y < zy) hd.y = zy; hd.x += Math.sin(pl.t * 0.9) * 0.10; hd.y += Math.sin(pl.t * 1.3) * 0.08; kam.position.copy(hd); pl.kam0.copy(hd); const bk = (this._flB ??= V()).copy(a.p).addScaledVector(yv, F_[2]); M4.lookAt(hd, bk, YUK); kam.quaternion.setFromRotationMatrix(M4); return; }
    const d = (T.d ?? 19) + kistir((a.v - 50) * 0.030, -1.5, 5) + (this._ay = (this._ay ?? 0) + ((this.yakici ? 2.6 : 0) - this.frenOr * 1.6 - (this._ay ?? 0)) * Math.min(1, dt * 3)), hd = C.copy(a.p).addScaledVector(yon, -d).addScaledVector(ust, T.h ?? 4.4); const zy = pl.yer(hd.x, a.p.y + 3, hd.z) + 1.2; if (hd.y < zy) hd.y = zy;
    pl.kamIzle(a.p, hd, 7.5, dt); kam.position.copy(pl.kam0); kam.quaternion.copy(this.q); kam.rotateZ(-this.ust.dot(D.crossVectors(yon, ust)) * 0.12);
  }
}

/* ============================================================
   BORGENEKON — HeliUcus.js · HELİKOPTERİN UÇUŞU VE SİLAHI

   Makine yatarak gider: W burnu eğer, rotorun itkisi öne kayar,
   hız oradan gelir; bırakınca kendi kendini düzeltir, burnunu
   kaldırıp durur. Yana yatınca o yana kayar, giderken bakışını
   çevirirsen viraja yatar. Tuşlar aynı: W S A D, Boşluk, Shift.

   Silah: sol tık burnun altındaki top (nişanın baktığı yere
   döner), sağ tık seçili yük. 1 roket, 2 güdümlü füze. Güdümlü
   füze aracı kilitler; kilit yoksa nişan işaretini izler.
   ============================================================ */
import * as THREE from 'three';
import { kistir, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const HELI_YUK = [{ k: 'roket', ad: 'Roket' }, { k: 'gudumlu', ad: 'Güdümlü füze' }];

export class HeliUcus {
  constructor(p) { this.P = p; this.sec = 'roket'; this.nis = V(); this.nisU = null; this.kilit = null; this.kt = 0; this.sira = 0; }
  basla() { this.wx = this.wz = 0; this.kilit = null; this.kt = 0; this.sec = 'roket'; }

  /* ---------------- uçuş ---------------- */
  uc(a, g, dt, kapali, o) {
    const P = this.P, H = P.H, k_ = P._k(a), h = k_.nesne, v = kapali ? { x: 0, z: 0 } : g.hareketVektoru(), cik = !kapali && (g.eylem('zipla') || P._yuk > 0), in_ = !kapali && (g.eylem('kos') || P._yuk < 0), yb = o.bakis.yaw + Math.PI / 2; P.rotor = Math.min(1, P.rotor + dt * 0.42);
    const hazir = P.rotor > 0.72, gx = kistir(P._don ?? v.x, -1, 1), gz = kistir(P._gaz !== undefined && P._gaz !== null ? P._gaz : -v.z, -1, 1), hz = P.hz, yer = P.yer(a.p.x, a.p.y, a.p.z) + a.T.pay, agl = a.p.y - yer, ix = Math.cos(P.by), iz = -Math.sin(P.by), sx = -iz, sz = ix, il = hz.x * ix + hz.z * iz, ya = hz.x * sx + hz.z * sz, u = Math.hypot(hz.x, hz.z);
    /* burun bakışa döner; hızlıyken daha ağır */ const f = fark(yb, P.by), dk = a.yerde ? 0 : kistir(f * 2.0, -1, 1) * (1.45 - kistir(u / 90, 0, 0.55)); P.w = (P.w ?? 0) + (dk - (P.w ?? 0)) * Math.min(1, dt * 3.4); P.by += P.w * dt;
    if (a.yerde) { hz.multiplyScalar(Math.max(0, 1 - dt * 6)); a.p.y = yer; this.wx += -this.wx * dt * 4; this.wz += -this.wz * dt * 4; if (cik && hazir) { a.yerde = false; hz.y = 1.2; } }
    else {
      /* istenen yatış: + öne eğim, + sağa yatış */ const sn = P._sinirla(a), giris = gx || gz; let ie = gz > 0 ? gz * 0.40 : gz * 0.32, iy = gx * 0.46; if (sn) { const q = sn.x * ix + sn.z * iz, w = sn.x * sx + sn.z * sz; ie = q * 0.40; iy = w * 0.40; }
      /* el çekilince hızı kendi keser: burun kalkar, durur */ if (!sn && !gz) ie = kistir(-il * 0.034, -0.30, 0.30) * (giris ? 0.55 : 1); if (!sn && !gx) iy = kistir(-ya * 0.040, -0.34, 0.34);
      /* viraj yatışı */ iy += kistir(-P.w * il * 0.021, -0.55, 0.55); if (agl < 3.5) { const q = 0.35 + 0.65 * kistir(agl / 3.5, 0, 1); ie *= q; iy *= q; }
      /* gövde yatışı yaylı: ağır makine hafif geç cevap verir, az taşar */ const nf = 3.1, so = 0.80; this.ve = (this.ve ?? 0) + ((ie - this.wz) * nf * nf - 2 * so * nf * (this.ve ?? 0)) * dt; this.vy = (this.vy ?? 0) + ((iy - this.wx) * nf * nf - 2 * so * nf * (this.vy ?? 0)) * dt; this.wz += this.ve * dt; this.wx += this.vy * dt;
      const it = 9.81 * 1.42, ai = Math.tan(this.wz) * it, ay = Math.tan(this.wx) * it, sur = 0.045 + 0.0021 * u; hz.x += (ix * ai + sx * ay - hz.x * sur) * dt; hz.z += (iz * ai + sz * ay - hz.z * sur) * dt; /* yana kayış sönümü: giden makine burnunun baktığı yere döner */ const ks = kistir(u / 22, 0, 1) * 0.62 * dt; hz.x -= sx * ya * ks; hz.z -= sz * ya * ks; hz.x += ix * Math.abs(ya) * ks * 0.55 * Math.sign(il || 1); hz.z += iz * Math.abs(ya) * ks * 0.55 * Math.sign(il || 1);
      const yat = 1 - Math.cos(this.wz) * Math.cos(this.wx), tv = cik ? 10.5 : in_ ? -Math.min(11, 1.1 + agl * 0.62) : -yat * 6 + (agl < 6 ? (6 - agl) * 0.05 : 0); if (a.p.y > 430 && tv > 0) hz.y *= 0.9; else hz.y += (tv - hz.y) * Math.min(1, dt * 1.75);
      /* önündeki araziye çarpmasın */ if (u > 7) { const y1 = P.yer(a.p.x + hz.x * 1.2, a.p.y, a.p.z + hz.z * 1.2) + a.T.pay + 1.2; if (a.p.y < y1) hz.y = Math.max(hz.y, (y1 - a.p.y) * 2.2); }
      a.p.addScaledVector(hz, dt); P._carp(a, u); if (!P.binili) return; const y2 = P.yer(a.p.x, a.p.y, a.p.z) + a.T.pay;
      if (a.p.y <= y2) { const egx = (P.yer(a.p.x + 2, y2, a.p.z) - P.yer(a.p.x - 2, y2, a.p.z)) / 4, egz = (P.yer(a.p.x, y2, a.p.z + 2) - P.yer(a.p.x, y2, a.p.z - 2)) / 4, s = (-hz.y + hz.x * egx + hz.z * egz) / Math.hypot(1, egx, egz); a.p.y = y2; if (s > 9) { P.hasarAl(a, s * 14, 'carpma'); if (!P.binili) return; } if (Math.hypot(hz.x, hz.z) < 9 && (in_ || s > 0.2)) { a.yerde = true; P._toprak(a.p, 5); } hz.y = Math.max(0, hz.y); }
    }
    const t = P.t, tit = 0.0022 + (P.rotor < 0.95 && P.rotor > 0.15 ? 0.006 : 0) + kistir((u - 48) / 400, 0, 0.004) + (agl < 6 && !a.yerde ? 0.002 : 0); P.yunus = -this.wz; P.yatis = this.wx; a.havadaMi = !a.yerde; a.v = u; a.yaw = P.by + Math.PI / 2; h.position.copy(a.p); h.rotation.order = 'YZX'; h.rotation.set(this.wx + Math.sin(t * 1.3) * 0.006 + Math.sin(t * 27) * tit, P.by, -this.wz + Math.sin(t * 1.7) * 0.005 + Math.cos(t * 31) * tit); k_.don(dt, P.rotor); P._ses?.(a.p); this._toz(a, yer, agl, dt);
    if (a.yerde && (Math.hypot(a.p.x - H.parkNoktasi.x, a.p.z - H.parkNoktasi.z) < (a.ad === 'kuzgun' ? 30 : 9) || Math.hypot(a.p.x - k_.park.x, a.p.z - k_.park.z) < 9)) { a.can = Math.min(a.enCan, a.can + 40 * dt); if ((P._ik = (P._ik ?? 0) + dt) > 0.35) { P._ik = 0; a.roket = Math.min(a.T.roket, a.roket + 1); a.mermi = Math.min(a.T.mermi, a.mermi + 60); if ((this._gk = (this._gk ?? 0) + 1) % 6 === 0) a.gudumlu = Math.min(a.T.gudumlu ?? 4, (a.gudumlu ?? 0) + 1); } }
  }
  /** Pervane rüzgârı: yere yakınken halka hâlinde toz. */
  _toz(a, yer, agl, dt) { const P = this.P; if (agl > 10 || P.rotor < 0.6 || (this._tz = (this._tz ?? 0) - dt) > 0) return; this._tz = 0.06; const q = Math.random() * 6.28, r = 4.5 + Math.random() * 2, g = 1 - agl / 10; P.c.patlama.toz(a.p.x + Math.cos(q) * r, yer - a.T.pay + 0.1, a.p.z + Math.sin(q) * r, 3.4, 'toprak', { sure: 1.7, hx: Math.cos(q) * 12, hz: Math.sin(q) * 12, hy: 0.5, t: 0.32 * g }); }

  /* ---------------- nişan ---------------- */
  /** Kameranın gösterdiği yer. Hedefin arkasındaki toprağa değil, hedefin kendisine kilitlenir. */
  nisan(a, k, kam, uz) {
    const c = this.P.c, r = c.balistik.isin; r.set(kam.position, k); r.far = 900; const q = r.intersectObjects(this.P.D.isinHedefleri, false).find((x) => x.distance > uz + 4); let en = q ? q.distance : 900, h = null; const bak = (p, R, n) => { const w = A.copy(p).sub(kam.position), t = w.dot(k); if (t < uz + 3 || t > en + 6) return; const d = w.addScaledVector(k, -t).length(); if (d < R + t * 0.010) { en = t; h = n; this.nis.copy(p); } };
    for (const d of c.dalgalar.aktifDusmanlar) if (d.canli && d.konum) bak(B.set(d.konum.x, d.konum.y + 0.95, d.konum.z), 0.7, { h: d, p: d.konum, tur: 'er' }); for (const b of c.filo.liste) if (b.volk && b.canli && !b.yok) bak(B.copy(b.p).setY(b.p.y + 1.1), 2.4, { h: b, p: b.p, tur: 'arac' }); for (const j of c.maresal?.havaAraclari ?? []) if (j.canli && j.havada) bak(B.copy(j.p), 4, { h: j, p: j.p, tur: 'hava' });
    this.hedef = h; if (!h) { if (q) this.nis.copy(q.point); else this.nis.copy(kam.position).addScaledVector(k, 900); } this.nisU = h || q ? en : null;
  }
  /** Güdümlü için kilit: nişana en yakın araç ya da hava hedefi yarım saniye tutulunca. */
  _kilitle(k, kam, dt) {
    const c = this.P.c; if (this.sec !== 'gudumlu') { this.kilit = null; this.kt = 0; return; } let en = 0.075, h = null; const bak = (o, p) => { const w = A.copy(p).sub(kam.position), u = w.length(); if (u > 850) return; const e = w.divideScalar(u).angleTo(k); if (e < en) { en = e; h = { h: o, p }; } }; for (const b of c.filo.liste) if (b.volk && b.canli && !b.yok) bak(b, b.p); for (const j of c.maresal?.havaAraclari ?? []) if (j.canli && j.havada) bak(j, j.p); for (const j of c.dusmanFuze?.ucan ?? []) if (j.canli) bak(j, j.p);
    if (h && this.kilit?.h === h.h) this.kt += dt; else { this.kilit = h; this.kt = 0; } const t = this.kt > 0.5; if (h && t && !this._bip) ses.arayuz('sec'); this._bip = h && t;
  }
  get kilitli() { return !!this.kilit && this.kt > 0.5; }

  /* ---------------- ateş ---------------- */
  ates(a, g, dt, k) {
    const P = this.P, c = P.c, kam = c.motor.kamera, bosluk = HILE.aracSaglam || HILE.mermi; this.mg = Math.max(0, (this.mg ?? 0) - dt); this.rk = Math.max(0, (this.rk ?? 0) - dt); const uz = P.icKam ? 0 : a.T.kamera[0]; this.nisan(a, k, kam, uz); P.nis = this.nis; P.nisU = this.nisU; this._kilitle(k, kam, dt); this._topDon(a, dt);
    if ((g.fareTusu(0) || P._ates) && this.mg <= 0 && a.mermi > 0) {
      this.mg = 0.075; if (!bosluk) a.mermi--; const p = this._agiz(a), y = V().copy(this.nis).sub(p).normalize(), s = 0.0055; y.x += isaretliRastgele(s); y.y += isaretliRastgele(s); y.z += isaretliRastgele(s); y.normalize(); this._topMermi(p, y); if ((this._sa = (this._sa ?? 0) + 1) % 2) ses.atis('makineli', p); c.patlama.namlu?.(p, y, 0.32); c.oyuncu.sarsintiEkle(0.022);
    }
    if ((g.fareTusu(2) || P._ates2) && this.rk <= 0) {
      if (this.sec === 'roket') { if (a.roket > 0) { this.rk = 0.17; if (!bosluk) a.roket--; this._firlat(a, 'roket'); } else this._bosTik(); }
      else if ((a.gudumlu ?? 0) > 0) { this.rk = 0.9; if (!bosluk) a.gudumlu--; this._firlat(a, 'gudumlu'); } else this._bosTik();
    }
  }
  _bosTik() { this.rk = 0.4; ses.kuruTetik?.(); }
  _top(a) { return a.ad === 'heli' ? this.P.H.heliM?.top : null; }
  /** Burun topu nişana döner: yana 110°, aşağı 65°, yukarı 12°. */
  _topDon(a, dt) { const T = this._top(a); if (!T) return; const h = this.P._k(a).nesne; h.updateMatrixWorld(true); const y = h.worldToLocal(A.copy(this.nis)).sub(T.don.position), aci = kistir(Math.atan2(-y.z, y.x), -1.92, 1.92), eg = kistir(Math.atan2(y.y, Math.hypot(y.x, y.z)), -1.13, 0.21), q = Math.min(1, dt * 12); T.don.rotation.y += fark(aci, T.don.rotation.y) * q; T.egil.rotation.z += (eg - T.egil.rotation.z) * q; }
  _agiz(a) { const T = this._top(a); if (T) { T.namlu.updateWorldMatrix(true, false); return T.namlu.getWorldPosition(V()); } const by = this.P.by; return V(a.p.x + Math.cos(by) * 4.4, a.p.y - 1.1, a.p.z - Math.sin(by) * 4.4); }
  /** 20 mm: isabet eder, düştüğü yerde küçük patlar. */
  _topMermi(p, y) {
    const P = this.P, c = P.c, v = c.filo._isin(p, y, 900, null); let n = null; if (v?.arac) { const once = v.arac.canli; v.arac.hasarAl(v.arac.T.tur === 'tank' ? 26 : 62, 'agir'); c.balistik.isabetEfekti(v.nokta, y.clone().negate(), 'metal'); c.balistik.izEkle(p, v.nokta); if (once) c.hud.isabetIsareti(!v.arac.canli, false); n = v.nokta; }
    else { const r = c.balistik.atesEt(p, y, { menzil: 900, dusmanlar: c.dalgalar.dusmanlar }); c._atesSonucu({ silah: { tanim: { hasar: 58, ses: 'x', sinif: 'makineli' }, anahtar: 'makineli' }, yon: y, vurus: r, baslangic: p, namluDunya: p }); n = r?.nokta ?? null; }
    if (!n) return; c.patlama.toz(n.x, n.y + 0.1, n.z, 1.5, 'toprak', { sure: 1.0, hy: 1.4, t: 0.5 }); for (const q of c.dalgalar.alanHasari(n, 2.4, 26, {})) if (q.sonuc?.oldurdu) c._dusmanOldu(q.dusman, 'makineli', false); if (n.z < -920) c.maresal.vurus(n, 1.4, 14); c.yikim?.vur(n, 4);
  }
  _firlat(a, tur) {
    const P = this.P, c = P.c, h = P._k(a).nesne; this.sira ^= 1; h.updateMatrixWorld(true); const R = P.H.roketNoktalari, p = a.ad === 'heli' && R ? R[this.sira].clone().applyMatrix4(h.matrixWorld) : V(a.p.x + Math.sin(P.by) * 1.3 * (this.sira ? 1 : -1), a.p.y - 0.7, a.p.z + Math.cos(P.by) * 1.3 * (this.sira ? 1 : -1)); if (tur === 'gudumlu') p.y += 0.12;
    const burun = V(1, 0, 0).applyQuaternion(h.quaternion), y = V().copy(this.nis).sub(p).normalize(); /* roket burnun baktığı yerin çevresine gider; güdümlü sonra döner */ const en = tur === 'roket' ? 0.62 : 0.35, e = burun.angleTo(y); if (e > en) y.lerpVectors(burun, y, en / e).normalize(); const s = tur === 'roket' ? 0.007 : 0; y.x += isaretliRastgele(s); y.y += isaretliRastgele(s); y.z += isaretliRastgele(s); y.normalize();
    const ek = tur === 'gudumlu' ? (this.kilitli ? { hedef: this.kilit, nokta: V().copy(this.nis) } : { nokta: V().copy(this.nis), lazer: true }) : { iv: 210, tepe: 320, zemin: this.nis.clone() }; P._at(tur, p, V().copy(y).multiplyScalar(tur === 'roket' ? 120 : 70).addScaledVector(P.hz, 0.8), ek); c.patlama.namlu(p, y, tur === 'roket' ? 0.8 : 1.1); const D = c.fuzeler?.duman; for (let i = 0; i < 6; i++) D?.ekle(p.x - y.x * 1.6, p.y - y.y * 1.6, p.z - y.z * 1.6, -y.x * (8 + i * 4) + isaretliRastgele(2), -y.y * 8 + isaretliRastgele(2), -y.z * (8 + i * 4) + isaretliRastgele(2), 1.0 + i * 0.25, 1.1, 0.34); ses.atis('roket', p); c.oyuncu.sarsintiEkle(tur === 'roket' ? 0.10 : 0.2);
  }
  /** Uçan başlıklar için: lazerle güdülen, nişanı izler; arkasında duman. */
  yolda(b, dt) { const P = this.P; if (b.lazer && P.binili?.tip === 'heli' && this.sec === 'gudumlu') b.nokta.copy(this.nis); if (b.iv) { const v = b.h.length(); if (v < b.tepe) b.h.multiplyScalar(Math.min(b.tepe, v + b.iv * dt) / v); } const D = P.c.fuzeler?.duman; if (D && (b.dm = (b.dm ?? 0) - dt) <= 0) { b.dm = 0.022; const n = b.h.length() || 1; D.ekle(b.p.x, b.p.y, b.p.z, -b.h.x / n * 5 + isaretliRastgele(0.7), -b.h.y / n * 5 + isaretliRastgele(0.7), -b.h.z / n * 5 + isaretliRastgele(0.7), 0.55, 1.5, 0.30); D.ekle(b.p.x - b.h.x / n * 0.7, b.p.y - b.h.y / n * 0.7, b.p.z - b.h.z / n * 0.7, 0, 0, 0, 0.42, 0.05, 1); } }
  girdi(g, t) { let d = null; if (t('Digit1')) d = 'roket'; if (t('Digit2')) d = 'gudumlu'; if (g.fare.tekerlek) d = this.sec === 'roket' ? 'gudumlu' : 'roket'; if (d && d !== this.sec) { this.sec = d; this.kilit = null; this.kt = 0; ses.arayuz('gez'); this.P._panelYaz(true); } }
}

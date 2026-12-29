/* ============================================================
   Insansiz.js — KASRAQ'IN GÖKYÜZÜ

   Geri kalmış ülkenin elindeki tek ileri şey.
     BAZ    pistten kalkar, hattın çevresinde yüksekte döner; gözüne
            kestirdiğine güdümlü bomba bırakır, dört bombadan sonra döner
     CERAD  kızaktan fırlar, sürü hâlinde alçaktan gelir, hedefe dalar
     DÖRT   operatörün elinden kalkar, tepende asılı durur, bomba atar

   Hepsi vurulur: tüfekle, uçaksavarla, omuz füzesiyle, bataryayla.
   Kime saldıracaklarını modes/Kasraq.js söyler.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { INSANSIZ, insansizYap } from './InsansizModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, fark = (a) => Math.atan2(Math.sin(a), Math.cos(a)), A = V(), B = V();
const EN_COK = { baz: 3, cerad: 12, dort: 5 }, PIST = { x0: -700, x1: -540, z: -790 };
let KANIT = 0;

class Insansiz {
  constructor(M, tur) { this.M = M; this.c = M.c; this.D = M.D; this.tur = tur; this.T = INSANSIZ[tur]; this.ad = this.T.ad; this.nesne = insansizYap(tur); this.nesne.visible = false; this.nesne.traverse((n) => { if (n.isMesh) { n.userData.hava = this; n.userData.yuzey = 'metal'; n.castShadow = tur !== 'dort'; } }); this.D.kok.add(this.nesne); this.D.motor?.golge?.hareketli.add(this.nesne); this.p = V(); this.yon = V(0, 0, 1); this.hiz = V(); this.yaw = 0; this.yat = 0; this.egim = 0; this.canli = false; this.havada = false; this.no = ++KANIT; }
  get hazir() { return !this.canli && !this.dusen; }
  kaldir_(p, yaw, is) { this.can = this.enCan = this.T.can; { const H = this.c.maresal.havaAraclari, i = H.indexOf(this); if (is?.biz) { if (i >= 0) H.splice(i, 1); } else if (i < 0) H.push(this); } this.canli = this.havada = true; this.dusen = null; this.p.copy(p); this.yaw = yaw; this.yat = this.egim = 0; this.t = 0; this.is = is; this.v = this.tur === 'cerad' ? 14 : 2; this.nesne.visible = true; this._ozN = 0; this.ates = rastgele(2, 5); this.kalan = this.tur === 'baz' ? 4 : 3; this._yaz(0.016); }
  hasarAl(h) {
    if (!this.canli) return { oldurdu: false }; this.can -= h; if (this.can > 0) return { oldurdu: false }; this.canli = false; this._sus(); const p = this.p; this.M.dustu(this);
    if (this.tur === 'baz') { this.dusen = { hy: 0, d: rastgele(1.2, 2.6) * (Math.random() < 0.5 ? -1 : 1) }; this.c.havaDestegi._patlamaEfekti(p, 6, { hava: true }); return { oldurdu: true }; }
    this.havada = false; this.nesne.visible = false; if (this.tur === 'cerad') { this.c.havaDestegi._patlamaEfekti(p.clone(), 7, { hava: true }); if (p.y - this.D.yukseklik(p.x, p.z) < 7) this.M.patlat(p, 5, 40, this); } else { for (let i = 0; i < 7; i++) this.c.patlama.toz(p.x, p.y, p.z, 0.8, 'beton', { sure: 0.7, hx: isaretliRastgele(4), hz: isaretliRastgele(4), hy: rastgele(-1, 3), t: 0.4 }); ses.isabet?.('metal', p); }
    return { oldurdu: true };
  }
  _sus() { this.sm?.(); this.sm = null; }
  bitir() { this.canli = this.havada = false; this.dusen = null; this.nesne.visible = false; this._sus(); }
  /** Yumuşak yönelme: hedef yöne en çok w kadar döner. */
  _don(hx, hy, hz, w, dt) { const y = Math.atan2(hx, hz), f = fark(y - this.yaw), d = kistir(f, -w * dt, w * dt); this.yaw += d; this.yat += (kistir(-f * 1.1, -0.75, 0.75) - this.yat) * Math.min(1, dt * 2.4); const e = Math.atan2(hy, Math.hypot(hx, hz)); this.egim += kistir(e - this.egim, -w * dt * 0.9, w * dt * 0.9); return Math.abs(f); }
  _ileri(dt) { const c = Math.cos(this.egim); this.hiz.set(Math.sin(this.yaw) * c, Math.sin(this.egim), Math.cos(this.yaw) * c).multiplyScalar(this.v); this.p.addScaledVector(this.hiz, dt); }
  _yaz(dt) {
    const n = this.nesne; n.position.copy(this.p); n.rotation.set(-this.egim, this.yaw, this.yat); this._d = (this._d ?? 0) + dt * 46; for (const q of n.userData.per) q.rotation.y = this._d;
    const u = this.p.distanceTo(this.c.oyuncu.konum), M = this.tur === 'baz' ? 420 : this.tur === 'cerad' ? 330 : 80; if (u < M && !this.sm && this.canli) this.sm = ses.aracMotoru?.(this.p, { kalin: this.tur === 'baz' ? 1.35 : this.tur === 'cerad' ? 1.9 : 3.2, palet: false }); else if (u > M * 1.15 && this.sm) this._sus(); if (this.sm && (this._sk = !this._sk)) this.sm(this.p, this.tur === 'cerad' ? 1 : 0.75);
  }

  guncelle(dt) {
    if (this.dusen) { const q = this.dusen; q.hy -= 9 * dt; this.p.x += Math.sin(this.yaw) * this.v * 0.7 * dt; this.p.z += Math.cos(this.yaw) * this.v * 0.7 * dt; this.p.y += q.hy * dt; this.yat += q.d * dt; this.egim -= 0.4 * dt; this.nesne.position.copy(this.p); this.nesne.rotation.set(-this.egim, this.yaw, this.yat); this.c.patlama.yanma?.(this.p.x, this.p.y, this.p.z, 1.6, true); if (this.p.y < this.D.yukseklik(this.p.x, this.p.z) + 0.6) { this.M.patlat(this.p.clone(), 7, 60, this); this.havada = false; this.bitir(); } return; }
    if (!this.canli) return; this.t += dt; this[this.tur](dt); if (this.canli) this._yaz(dt);
  }

  /* ---------------- BAZ ---------------- */
  baz(dt) {
    const I = this.is, y0 = this.D.yukseklik(kistir(this.p.x, -920, 300), kistir(this.p.z, -900, 540)); if (I.hal === 'pist') { this.v = Math.min(44, this.v + dt * 7); this.p.x += Math.sin(this.yaw) * this.v * dt; this.p.z += Math.cos(this.yaw) * this.v * dt; this.p.y = y0 + 1.5; if (this.v > 34) { I.hal = 'git'; } return; }
    if (I.hal === 'in') { /* pistin batısından yaklaşır, teker koyar */ const P = I.t0 ? A.set(PIST.x1 - 10, y0 + 1.5, PIST.z) : A.set(-860, y0 + 60, PIST.z); if (!I.t0 && this.p.distanceTo(P) < 60) I.t0 = 1; B.copy(P).sub(this.p); if (I.t0) { this.v = Math.max(this.p.x > -690 ? 0 : 26, this.v - dt * 5); const h = kistir((-700 - this.p.x) * 0.3, 0, 60); this.p.y += (y0 + 1.5 + h - this.p.y) * Math.min(1, dt * 1.6); this.yaw += fark(PI / 2 + kistir((this.p.z - PIST.z) * 0.02, -0.5, 0.5) - this.yaw) * Math.min(1, dt * 1.4); this.yat *= 1 - dt; this.egim *= 1 - dt; this.p.x += Math.sin(this.yaw) * this.v * dt; this.p.z += Math.cos(this.yaw) * this.v * dt; if (this.v < 0.5 || this.p.x > PIST.x1) this.bitir(); return; } this._don(B.x, B.y, B.z, 0.5, dt); this._ileri(dt); return; }
    const m = I.merkez(), R = I.R ?? 120, H = I.H ?? 95; this.v += (this.T.hiz - this.v) * dt * 0.4; const dx = this.p.x - m.x, dz = this.p.z - m.z, u = Math.hypot(dx, dz), uzak = u > R * 1.7, a = Math.atan2(dx, dz) + (uzak ? 0 : 0.42), hx = uzak ? m.x : m.x + Math.sin(a) * R, hz = uzak ? m.z : m.z + Math.cos(a) * R, hy = Math.max(y0 + 45, m.y + H); B.set(hx - this.p.x, kistir(hy - this.p.y, -30, 30), hz - this.p.z); this._don(B.x, B.y, B.z, 0.46, dt); this._ileri(dt); if (I.hal === 'git' && !uzak) { I.hal = 'don'; I.basla = this.t; this.ates = rastgele(1.5, 4); I.geldi?.(this); }
    if (I.hal === 'don') { this.ates -= dt; if (this.ates <= 0) { const h = this.kalan > 0 ? I.hedef(this) : null; if (h) { this.kalan--; this.ates = rastgele(9, 15); this.M.bomba(this, h, I); } else this.ates = 2.5; } if (this.kalan <= 0 || this.t - I.basla > (I.sure ?? 110)) { I.hal = 'in'; I.bitti?.(this); } }
  }

  /* ---------------- CERAD ---------------- */
  cerad(dt) {
    const I = this.is, h = I.h; if (typeof I.canliMi === 'function' && !I.canliMi() && !I.dal) { I.h = h.clone?.() ?? h; } this.v = Math.min(this.T.hiz * (I.dal ? 1.35 : 1), this.v + dt * 16); const t = I.p?.() ?? h, dx = t.x - this.p.x, dz = t.z - this.p.z, u = Math.hypot(dx, dz), y0 = this.D.yukseklik(kistir(this.p.x, -920, 300), kistir(this.p.z, -900, 540)), on = this.D.yukseklik(kistir(this.p.x + Math.sin(this.yaw) * 45, -920, 300), kistir(this.p.z + Math.cos(this.yaw) * 45, -900, 540));
    if (!I.dal && u < 74) { I.dal = true; if (u < 200 && this.p.distanceTo(this.c.oyuncu.konum) < 120) ses.dusenMermi?.(t.clone?.() ?? t); } const s = I.dal ? 0 : Math.sin(this.t * 0.9 + this.no) * 22, hy = I.dal ? t.y - this.p.y : kistir(Math.max(y0, on) + (I.H ?? 34) + Math.sin(this.t * 0.7 + this.no) * 4 - this.p.y, -26, 34) * 1.4, c = Math.cos(this.yaw), q = Math.sin(this.yaw); this._don(dx + c * s, this.t < 1.4 ? 26 : hy, dz - q * s, I.dal ? 2.6 : 1.2, dt); this._ileri(dt);
    if (this.p.y < y0 + 0.9 || u < 2.6 && Math.abs(t.y - this.p.y) < 3.5 || this.t > 60) { const p = this.p.clone(); p.y = Math.max(p.y, y0 + 0.3); this.bitir(); this.M.vurdu(p, I); }
    else if (I.dal && (this._ck = !this._ck)) { B.copy(this.p).addScaledVector(this.hiz, dt * 2); if (!this.D.gorusAcikMi(this.p, B)) { const p = this.p.clone(); this.bitir(); this.M.vurdu(p, I); } }
  }

  /* ---------------- DÖRT PERVANELİ ---------------- */
  dort(dt) {
    const I = this.is, t = I.p?.(); if (!t || this.t > 46 || this.kalan <= 0 || I.sahip && !I.sahip.canli && this.t > 9) { this.p.y += dt * 5; this.p.x -= dt * 6; if (this.t > 60 || (this._kc = (this._kc ?? 0) + dt) > 7) this.bitir(); return; } const g = I.sap ??= V(isaretliRastgele(3), 0, isaretliRastgele(3)); if ((I.sy = (I.sy ?? 0) - dt) <= 0) { I.sy = rastgele(1.4, 3); g.set(isaretliRastgele(4.5), 0, isaretliRastgele(4.5)); }
    const zy = this.D.yukseklik(this.p.x, this.p.z), h = Math.max(t.y, zy) + 13 + Math.sin(this.t * 1.7) * 0.8; A.set(t.x + g.x - this.p.x, h - this.p.y, t.z + g.z - this.p.z); const u = Math.hypot(A.x, A.z); if (A.length() > 1) A.setLength(Math.min(this.T.hiz, A.length() * 1.3)); this.hiz.lerp(A, Math.min(1, dt * 2)); this.p.addScaledVector(this.hiz, dt); this.yaw += fark(Math.atan2(t.x - this.p.x, t.z - this.p.z) - this.yaw) * Math.min(1, dt * 2); this.egim = kistir(-(this.hiz.x * Math.sin(this.yaw) + this.hiz.z * Math.cos(this.yaw)) * 0.035, -0.5, 0.5); this.yat = kistir(-(this.hiz.x * Math.cos(this.yaw) - this.hiz.z * Math.sin(this.yaw)) * 0.035, -0.5, 0.5);
    this.ates -= dt; if (u < 6 && this.ates <= 0) { this.ates = rastgele(4, 6.5); this.kalan--; this.M.elBombasi(this, t); }
  }
}

export class Insansizlar {
  constructor(cephe, kasraq) { this.c = cephe; this.D = cephe.dunya; this.K = kasraq; this.L = []; this.B = []; this.sira = []; }
  sifirla() { for (const a of this.L) a.bitir(); for (const b of this.B) b.n.removeFromParent(); this.B.length = 0; this.sira.length = 0; }
  get havadakiler() { return this.L.filter((a) => a.havada && a.canli); }
  _al(tur) { let a = this.L.find((q) => q.tur === tur && q.hazir && !q.havada); if (!a) { if (this.L.filter((q) => q.tur === tur).length >= EN_COK[tur]) return null; a = new Insansiz(this, tur); this.L.push(a); this.c.maresal.havaAraclari.push(a); } return a; }

  /** BAZ pistten kalkar. is: {merkez:()=>V, hedef:(a)=>V|null, R, H, sure, geldi, biz} */
  baz(is) { const a = this._al('baz'); if (!a) return null; const y = this.D.yukseklik(PIST.x0, PIST.z); a.kaldir_(V(PIST.x0, y + 1.5, PIST.z), PI / 2, { hal: 'pist', ...is }); return a; }
  /** n CERAD sırayla fırlar. hedefler: V ya da {p:()=>V, canliMi} dizisi */
  cerad(n, hedefler, is = {}) { for (let i = 0; i < n; i++) this.sira.push({ t: i * rastgele(0.5, 0.95), i, h: hedefler[i % hedefler.length], is }); }
  dort(yer, is) { const a = this._al('dort'); if (!a) return null; a.kaldir_(yer.clone().setY(yer.y + 1.2), 0, is); return a; }

  bomba(a, h, I) { const p = a.p.clone(); p.y -= 1; this.c.havaDestegi.fuzeAt(p, a.hiz.clone().multiplyScalar(0.8), h.clone(), { yaricap: 8, hasar: I.biz ? 260 : 0, dusman: !I.biz }); if (!I.biz && h.distanceTo(this.c.oyuncu.konum) < 60) ses.dusenMermi?.(h); }
  elBombasi(a, h) { const n = new THREE.Mesh(this._bg ??= new THREE.CapsuleGeometry(0.035, 0.12, 3, 8), this._bm ??= new THREE.MeshStandardMaterial({ color: 0x4a5230, roughness: 0.6 })); n.position.copy(a.p); this.D.kok.add(n); this.B.push({ n, hy: -1, hx: (h.x - a.p.x) * 0.45, hz: (h.z - a.p.z) * 0.45, I: a.is }); }
  /** CERAD hedefini buldu. */
  vurdu(p, I) { if (I.biz) { this.c.havaDestegi._patlamaEfekti(p, 8.5); for (const v of this.c.dalgalar.alanHasari(p, 8.5, 190, {})) if (v.sonuc?.oldurdu) this.c._dusmanOldu(v.dusman, 'hava', false); this.c.filo?.alan?.(p, 8.5); if (p.z < -300 && p.x > -330) this.c.maresal.vurus(p, 9, 190); return; } this.patlat(p, 7.6, 84, null, I); }
  patlat(p, R, h, a) { if (a?.is?.biz) { this.c.havaDestegi._patlamaEfekti(p, R); return; } this.c._patlamaAdi = 'Kasraq insansızı'; this.c.maresal.patla(p, R, h); this.c._patlamaAdi = null; this.c.yikim?.vur?.(p, h * 5); this.c.filo?.alan?.(p, R); }
  dustu(a) { this.K.insansizDustu(a); }

  guncelle(dt) {
    for (let i = this.sira.length - 1; i >= 0; i--) { const s = this.sira[i]; if ((s.t -= dt) > 0) continue; this.sira.splice(i, 1); const a = this._al('cerad'); if (!a) continue; const k = this.D.kasraq.kizaklar[s.i % 5] ?? V(-560, 8, -768), h = s.h, V0 = h.isVector3; a.kaldir_(V(k.x, k.y + 1.6, k.z), 0, { ...s.is, h: V0 ? h : h.p(), p: V0 ? null : h.p, canliMi: h.canliMi }); a.egim = 0.42; const y = Math.atan2((V0 ? h : a.is.h).x - k.x, (V0 ? h : a.is.h).z - k.z); a.yaw = y; ses.fuzeKalkis?.(a.p, 0.35); }
    for (const a of this.L) if (a.canli || a.dusen) a.guncelle(dt);
    for (let i = this.B.length - 1; i >= 0; i--) { const b = this.B[i]; b.hy -= 9.8 * dt; b.n.position.x += b.hx * dt; b.n.position.z += b.hz * dt; b.n.position.y += b.hy * dt; b.n.rotation.x += dt * 5; const z = this.D.zemin(b.n.position.x, b.n.position.y + 0.8, b.n.position.z); if (b.n.position.y > z + 0.06) continue; b.n.removeFromParent(); this.B.splice(i, 1); if (b.I.biz) this.vurdu(b.n.position.clone(), b.I); else this.patlat(b.n.position.clone(), 4.6, 46); }
  }
}
void rastgeleSec;

/* ============================================================
   VolkIha.js — VOLKARYA'NIN İNSANSIZ UÇAKLARI

     ORKAN   büyük keşif ve taarruz uçağı. Drenova'da parktan çıkar,
             pistten kalkar, hattın üstünde yüksekte döner; gözüne
             kestirdiğine güdümlü bomba bırakır, bitince eve iner.
     ZIPKIN  katapulttan fırlayan küçük uçan kanat. Sürüyle, alçaktan
             gelir ve hedefe dalar.
     TURNA   sessiz gözcü. Tepende döner; seni ya da mangayı görürse
             gördüğü yeri topçusuna bildirir. Bildirmeden vur.

   Hepsi vurulur: tüfekle, uçaksavarla, omuz füzesiyle, bataryayla,
   Kızılelma'nın hava füzesiyle. Sahaları uçurulursa kalkamazlar.
   Kasraq'ta insansız uçak yoktur.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { HILE } from '../core/HileDurumu.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { IHA, ihaYap, kanatcikAc, muhimmatYap } from '../entities/IhaModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, fark = (a) => Math.atan2(Math.sin(a), Math.cos(a)), A = V(), B = V(), ILERI = V(0, 0, 1);
const EN_COK = { orkan: 2, zipkin: 12, turna: 2 }, PZ = -1388, PARK = [[112, -1363], [140, -1363]], KIZAK = [[-116, -1363], [-106, -1363], [-96, -1363], [-86, -1363], [-76, -1363]], ODUL = { orkan: 3200, zipkin: 420, turna: 900 }, DUSTU = { orkan: 'ORKAN DÜŞÜRÜLDÜ', zipkin: 'ZIPKIN DÜŞÜRÜLDÜ', turna: 'TURNA DÜŞÜRÜLDÜ' };
const yolu = (p) => [[p.x, -1350], [204, -1350], [215, -1359], [215, -1379], [204, PZ]];

class Ucan {
  constructor(M, tur) { this.M = M; this.c = M.c; this.D = M.D; this.tur = tur; this.T = IHA[tur]; this.ad = this.T.ad; const m = this.m = ihaYap(tur); this.nesne = m.grup; this.nesne.visible = false; this.nesne.traverse((n) => { if (n.isMesh) { n.userData.hava = this; n.userData.yuzey = 'metal'; n.castShadow = !n.material.transparent; } }); this.D.kok.add(this.nesne); this.D.motor?.golge?.hareketli.add(this.nesne); this.p = V(); this.hiz = V(); this.hz = this.hiz; this.yaw = this.yat = this.egim = 0; this.canli = this.havada = false; this.no = Math.random() * 40;
    if (tur === 'orkan') this.asili = m.aski.slice(0, 4).map((y) => { const g = muhimmatYap('bomba'); kanatcikAc(g, 0); g.rotation.y = PI / 2; g.position.copy(y); m.ic.add(g); return g; }); }
  get hazir() { return !this.canli && !this.dusen; }
  basla(p, yaw, is) { this.can = this.enCan = this.T.can; const H = this.c.maresal.havaAraclari; if (!H.includes(this)) H.push(this); this.canli = true; this.havada = !is.yerde; this.dusen = null; this.p.copy(p); this.yaw = yaw; this.yat = this.egim = 0; this.t = 0; this.is = is; this.v = this.tur === 'zipkin' ? 16 : 0; this.nesne.visible = true; this._ozN = 0; this.ates = rastgele(2, 5); this.kalan = 4; for (const g of this.asili ?? []) g.visible = true; this._takim(is.yerde ? 1 : 0); this._yaz(0.016); }
  _takim(w) { this.tk = w; for (const [g, tur, s] of this.m.takim) { if (tur === 'on') g.rotation.z = (1 - w) * 1.55; else g.rotation.x = s * (1 - w) * 1.5; g.visible = w > 0.03; } }
  hasarAl(h) {
    if (!this.canli) return { oldurdu: false }; this.can -= h; if (this.can > 0) return { oldurdu: false }; this.can = 0; this.canli = false; this._sus(); const p = this.p; this.M.dustu(this);
    if (this.tur !== 'zipkin' && this.havada) { this.dusen = { hy: 0, d: rastgele(1.2, 2.6) * (Math.random() < 0.5 ? -1 : 1) }; this.c.havaDestegi._patlamaEfekti(p, this.tur === 'orkan' ? 6 : 3, { hava: true }); return { oldurdu: true }; }
    const h0 = this.havada; this.havada = false; this.nesne.visible = false; this.c.havaDestegi._patlamaEfekti(p.clone(), 7, { hava: h0 }); if (h0 && p.y - this.D.yukseklik(p.x, p.z) < 7) this.M.patlat(p, 5, 40); return { oldurdu: true };
  }
  _sus() { this.sm?.(); this.sm = null; }
  bitir() { this.canli = this.havada = false; this.dusen = null; this.nesne.visible = false; this._sus(); }
  _don(hx, hy, hz, w, dt) { const f = fark(Math.atan2(hx, hz) - this.yaw); this.yaw += kistir(f, -w * dt, w * dt); this.yat += (kistir(-f * 1.1, -0.75, 0.75) - this.yat) * Math.min(1, dt * 2.4); const e = Math.atan2(hy, Math.hypot(hx, hz)); this.egim += kistir(e - this.egim, -w * dt * 0.9, w * dt * 0.9); return Math.abs(f); }
  _ileri(dt) { const c = Math.cos(this.egim); this.hiz.set(Math.sin(this.yaw) * c, Math.sin(this.egim), Math.cos(this.yaw) * c).multiplyScalar(this.v); this.p.addScaledVector(this.hiz, dt); }
  _yaz(dt) {
    const n = this.nesne; n.position.copy(this.p); n.rotation.set(-this.egim, this.yaw, this.yat); this._d = (this._d ?? 0) + dt * 48; for (const q of this.m.per) q.rotation.x = this._d;
    const u = this.p.distanceTo(this.c.oyuncu.konum), M = { orkan: 420, zipkin: 330, turna: 130 }[this.tur]; if (u < M && !this.sm && this.canli) this.sm = ses.aracMotoru?.(this.p, { kalin: { orkan: 1.35, zipkin: 1.9, turna: 2.8 }[this.tur], palet: false }); else if (u > M * 1.15 && this.sm) this._sus(); if (this.sm && (this._sk = !this._sk)) this.sm(this.p, this.tur === 'zipkin' ? 1 : 0.6);
  }
  guncelle(dt) {
    if (this.dusen) { const q = this.dusen; q.hy -= 9 * dt; this.p.x += Math.sin(this.yaw) * this.v * 0.7 * dt; this.p.z += Math.cos(this.yaw) * this.v * 0.7 * dt; this.p.y += q.hy * dt; this.yat += q.d * dt; this.egim -= 0.4 * dt; this.nesne.position.copy(this.p); this.nesne.rotation.set(-this.egim, this.yaw, this.yat); this.c.patlama.yanma?.(this.p.x, this.p.y, this.p.z, this.tur === 'orkan' ? 1.6 : 0.7, true); if (this.p.y < this.D.yukseklik(this.p.x, this.p.z) + 0.6) { this.M.patlat(this.p.clone(), this.tur === 'orkan' ? 7 : 3.5, this.tur === 'orkan' ? 60 : 25); this.bitir(); } return; }
    if (!this.canli) return; this.t += dt; this[this.tur](dt); if (this.canli) this._yaz(dt);
  }
  _y0() { return this.D.yukseklik(kistir(this.p.x, -1540, 300), kistir(this.p.z, -1520, 540)); }
  /** Yerde noktadan noktaya. @returns {boolean} yol bitti mi */
  _yuru(L, v, dt) { const n = L[0]; if (!n) return true; const dx = n[0] - this.p.x, dz = n[1] - this.p.z; if (Math.hypot(dx, dz) < Math.max(1.6, this.v * 0.35)) { L.shift(); return !L.length; } this.v += (v - this.v) * Math.min(1, dt * 1.2); this.yaw += kistir(fark(Math.atan2(dx, dz) - this.yaw), -0.9 * dt, 0.9 * dt); this.p.x += Math.sin(this.yaw) * this.v * dt; this.p.z += Math.cos(this.yaw) * this.v * dt; this.p.y = this.M.y + this.m.pay; this.yat = 0; this.egim = 0; return false; }

  /** ORKAN ve TURNA aynı yaşar: park, pist, tur, dönüş. */
  orkan(dt) {
    const I = this.is, T = this.T, y0 = this._y0(), kal = T.hiz * 0.72;
    if (I.hal === 'taksi') { if (this._yuru(I.yol, 8, dt)) { I.hal = 'pist'; this.yaw = -PI / 2; this.p.z = PZ; } return; }
    if (I.hal === 'pist') { this.v += dt * 6.5; this.yaw += fark(-PI / 2 - this.yaw) * Math.min(1, dt * 3); this.p.z += (PZ - this.p.z) * dt; this.p.x -= this.v * dt; if (this.v > kal * 0.85) this.egim = Math.min(0.14, this.egim + dt * 0.12); if (this.v > kal) { I.hal = 'git'; this.havada = true; } return; }
    if (this.tk > 0 && I.hal !== 'in') this._takim(Math.max(0, this.tk - dt * 0.5));
    if (I.hal === 'in') { const P = I.t0 ? A.set(-120, 0, PZ) : A.set(-1180, y0 + 75, PZ); if (!I.t0) { P.y = Math.max(P.y, this.M.y + 70); if (Math.hypot(this.p.x - P.x, this.p.z - P.z) < 70) I.t0 = 1; B.copy(P).sub(this.p); this._don(B.x, B.y, B.z, 0.5, dt); this._ileri(dt); return; }
      const h = kistir((-190 - this.p.x) * 0.2, 0, 90), hy = this.M.y + this.m.pay + h; if (this.tk < 1) this._takim(Math.min(1, this.tk + dt * 0.5)); this.v = Math.max(this.p.x > -170 ? 9 : T.hiz * 0.62, this.v - dt * 5); this.p.y += (hy - this.p.y) * Math.min(1, dt * 1.8); this.yaw += fark(PI / 2 + kistir((this.p.z - PZ) * 0.02, -0.5, 0.5) - this.yaw) * Math.min(1, dt * 1.6); this.yat *= 1 - Math.min(1, dt * 2); this.egim += ((h > 0 && h < 4 ? 0.07 : 0) - this.egim) * Math.min(1, dt * 2); this.hiz.set(Math.sin(this.yaw) * this.v, 0, Math.cos(this.yaw) * this.v); this.p.addScaledVector(this.hiz, dt); if (h <= 0 && this.p.y < this.M.y + this.m.pay + 0.6) this.havada = false; if (this.p.x > 190) { I.hal = 'park'; I.yol = [...yolu(this.park).reverse(), [this.park.x, this.park.z]]; } return; }
    if (I.hal === 'park') { if (this._yuru(I.yol, 8, dt)) { this.canli = false; this._sus(); this.M.parkEt(this); } return; }
    const m = I.merkez(), R = I.R, H = I.H; this.v += (T.hiz - this.v) * dt * 0.4; const dx = this.p.x - m.x, dz = this.p.z - m.z, u = Math.hypot(dx, dz), uzak = u > R * 1.7, a = Math.atan2(dx, dz) + (uzak ? 0 : 0.42), hx = uzak ? m.x : m.x + Math.sin(a) * R, hz = uzak ? m.z : m.z + Math.cos(a) * R, hy = Math.max(y0 + 45, m.y + H); B.set(hx - this.p.x, kistir(hy - this.p.y, -30, 30), hz - this.p.z); this._don(B.x, B.y, B.z, this.tur === 'turna' ? 0.7 : 0.46, dt); this._ileri(dt); if (I.hal === 'git' && !uzak) { I.hal = 'don'; I.basla = this.t; this.ates = this.tur === 'turna' ? rastgele(14, 20) : rastgele(1.5, 4); I.geldi?.(this); }
    if (I.hal === 'don') { this.ates -= dt; if (this.ates <= 0) { if (this.tur === 'turna') { this.kalan--; this.ates = rastgele(26, 40); if (!I.gordu(this)) this.ates = 6; } else { const h = this.kalan > 0 ? I.hedef(this) : null; if (h) { this.kalan--; this.ates = rastgele(9, 15); this.M.bomba(this, h); } else this.ates = 2.5; } } if (this.kalan <= 0 || this.t - I.basla > I.sure) I.hal = 'in'; }
  }
  turna(dt) { this.orkan(dt); }

  zipkin(dt) {
    const I = this.is; if (I.canliMi && !I.canliMi() && !I.dal) { I.p = null; } if (I.p) I.h = (I.hs ??= V()).copy(I.p()); const t = I.h; this.v = Math.min(this.T.hiz * (I.dal ? 1.35 : 1), this.v + dt * 16); const dx = t.x - this.p.x, dz = t.z - this.p.z, u = Math.hypot(dx, dz), y0 = this._y0(), on = this.D.yukseklik(kistir(this.p.x + Math.sin(this.yaw) * 45, -1540, 300), kistir(this.p.z + Math.cos(this.yaw) * 45, -1520, 540));
    if (!I.dal && u < 74) { I.dal = true; if (this.p.distanceTo(this.c.oyuncu.konum) < 120) ses.dusenMermi?.(t.clone()); } const s = I.dal ? 0 : Math.sin(this.t * 0.9 + this.no) * 22, hy = I.dal ? t.y - this.p.y : kistir(Math.max(y0, on) + 34 + Math.sin(this.t * 0.7 + this.no) * 4 - this.p.y, -26, 34) * 1.4, c = Math.cos(this.yaw), q = Math.sin(this.yaw); this._don(dx + c * s, this.t < 1.4 ? 26 : hy, dz - q * s, I.dal ? 2.6 : 1.2, dt); this._ileri(dt);
    let vur = this.p.y < y0 + 0.9 || u < 2.6 && Math.abs(t.y - this.p.y) < 3.5 || this.t > 60; if (!vur && I.dal && (this._ck = !this._ck)) { B.copy(this.p).addScaledVector(this.hiz, dt * 2); vur = !this.D.gorusAcikMi(this.p, B); } if (vur) { const p = this.p.clone(); p.y = Math.max(p.y, y0 + 0.3); this.bitir(); this.M.patlat(p, 7.6, 84); }
  }
}

export class VolkIha {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.L = []; this.B = []; this.sira = []; this.dron = this; this.sonraki = rastgele(300, 460); this.dustuN = 0; this.kuruldu = false; }
  get y() { return this._y ??= this.D.yukseklik(100, -1363) + 0.06; }
  get M() { return this.c.maresal; }
  get havadakiler() { return this.L.filter((a) => a.havada && a.canli); }
  sifirla() { for (const a of this.L) a.bitir(); for (const b of this.B) b.g.removeFromParent(); this.B.length = this.sira.length = 0; this.sonraki = rastgele(300, 460); this.dustuN = 0; if (this.kuruldu) for (const a of this.L) if (a.park) this.parkEt(a); }
  kayit() { return { s: Math.round(this.sonraki), n: this.dustuN }; }
  durumuYukle(k) { this.sifirla(); if (k) { this.sonraki = k.s ?? this.sonraki; this.dustuN = k.n ?? 0; } }

  /** Drenova'daki yeri: beş katapult, parkta iki ORKAN. */
  kur() {
    if (this.kuruldu) return; this.kuruldu = true; const g = new THREE.Group(), K = new Kurucu(KATMAN), Y = 0x4a5a5f, K2 = 0x343f43; for (const [x, z] of KIZAK) { K.it(x + 96, 0, z + 1363); /* dört tekerli römork, eğik ray, üstünde bekleyen uçak */ K.kutu(1.5, 0.16, 4.6, 0, 0.62, 0, 'metal', K2); for (const s of [-1, 1]) for (const q of [-1.5, 1.5]) { K.silindir(0.36, 0.36, 0.22, s * 0.82, 0.37, q, 'duz', 0x121312, { rz: PI / 2, s: 18 }); K.silindir(0.17, 0.17, 0.24, s * 0.82, 0.37, q, 'metal', 0x7d837b, { rz: PI / 2, s: 12 }); } K.kutu(1.1, 0.6, 1.1, 0, 0.98, -1.5, 'saten', Y); K.kutu(0.5, 0.05, 0.4, 0, 1.31, -1.5, 'saten', K2); K.it(0, 1.35, 0.2, 0, -0.30); K.kutu(0.22, 0.12, 5.4, 0, 0, 0, 'metal', Y); for (const s of [-1, 1]) K.kutu(0.05, 0.10, 5.4, s * 0.14, 0.10, 0, 'metal', 0x9aa09d); K.kutu(0.34, 0.16, 0.5, 0, 0.16, -1.7, 'saten', 0xb8862a); K.cek(); for (const s of [-1, 1]) { K.cubuk([s * 0.6, 0.7, 1.7], [s * 0.12, 1.75, 1.6], 0.045, 'metal', 0x7d837b); K.cubuk([s * 0.75, 0.6, 2.1], [s * 1.1, 0.04, 2.5], 0.04, 'metal', 0x7d837b); } K.cek(); }
    /* yer kabini */ K.it(16, 0, 3); K.kutu(4.6, 2.3, 2.2, 0, 1.5, 0, 'saten', Y); K.kutu(4.7, 0.1, 2.3, 0, 2.7, 0, 'saten', K2); K.kutu(0.9, 1.9, 0.05, 1.2, 1.35, 1.12, 'saten', K2); K.kutu(1.4, 0.6, 0.04, -0.9, 1.9, 1.12, 'parlak', 0x223036); K.cubuk([-2.9, 0, -0.6], [-2.9, 6.6, -0.6], 0.05, 'metal', 0x9aa09d); K.torna([[0.001, 0], [0.5, 0.08], [0.95, 0.32]], 0.9, 2.85, 0, 'saten', 0xc7cbc4, { rx: 0.9, s: 24 }); K.cek(); K.bitir(g, yapiMalzemeleri(), { ad: 'iha-sahasi', golgesiz: ['isik'] }); g.position.set(-96, this.y - 0.06, -1363); this.D.kok.add(g); this.saha = g;
    const k = (x, z, gx, gz, h) => this.D.carpisanEkle(new THREE.Box3(V(x - gx / 2, this.y, z - gz / 2), V(x + gx / 2, this.y + h, z + gz / 2))); for (const [x, z] of KIZAK) k(x, z, 1.7, 4.8, 1.8); k(-80, -1360, 4.7, 2.3, 2.8); PARK.forEach(([x, z]) => { const a = new Ucan(this, 'orkan'); a.park = { x, z }; this.L.push(a); this.parkEt(a); });
  }
  parkEt(a) { a.can = a.enCan = a.T.can; a.canli = a.havada = false; a.dusen = null; a.p.set(a.park.x, this.y + a.m.pay, a.park.z); a.yaw = 0; a.egim = a.yat = 0; a._takim(1); a.nesne.position.copy(a.p); a.nesne.rotation.set(0, 0, 0); a.nesne.visible = this.ayakta; for (const g of a.asili ?? []) g.visible = true; }
  get ayakta() { return this.M.ayakta('viha'); }
  _al(tur) { let a = this.L.find((q) => q.tur === tur && q.hazir); if (!a && this.L.filter((q) => q.tur === tur).length < EN_COK[tur]) { a = new Ucan(this, tur); this.L.push(a); } return a ?? null; }

  /* ---------------- saldırılar ---------------- */
  orkan() {
    const a = this._al('orkan'), c = this.c, K = c.kasraq; if (!a) return null; const x = isaretliRastgele(40); a.basla(V(a.park.x, this.y + a.m.pay, a.park.z), 0, { yerde: true, hal: 'taksi', yol: yolu(a.park), merkez: () => V(x, 10, 6), R: 150, H: 122, sure: 130, hedef: (q) => { const h = K._sec(K._hedefler()).p(); return h.distanceTo(q.p) < 330 ? h.clone().add(V(isaretliRastgele(4), 0, isaretliRastgele(4))) : null; }, geldi: () => c.hud.bildirim('ORKAN TEPEMİZDE', 'Yüksekte dönüyor. Açıkta durma, bataryalara iş düştü.', 'tehlike', 6500, 'orkan') }); return a;
  }
  zipkin(n) { const K = this.c.kasraq, L = K._hedefler(), H = Array.from({ length: Math.max(1, Math.ceil(n / 2)) }, () => K._sec(L)); for (let i = 0; i < n; i++) this.sira.push({ t: 0.4 + i * rastgele(0.6, 1), i, h: H[i % H.length] }); return n; }
  turna() {
    const a = this._al('turna'), c = this.c; if (!a) return null; a.park ??= { x: 90, z: -1363 }; a.basla(V(204, this.y + a.m.pay, PZ), -PI / 2, { yerde: true, hal: 'pist', merkez: () => V(kistir(c.oyuncu.konum.x, -60, 60), 10, kistir(c.oyuncu.konum.z, -20, 60)), R: 74, H: 74, sure: 150, geldi: () => c.hud.bildirim('TURNA TEPENDE', 'Topçusuna yer bildiriyor. Görmeden düşür.', 'uyari', 5600, 'turna'), gordu: (q) => { const o = c.oyuncu, acik = o.konum.z < 110 && o.konum.y > -20 && !o.olu && this.D.gorusAcikMi(q.p, V(o.konum.x, o.konum.y + 1.5, o.konum.z)), S = (c.birlik?.askerler ?? []).filter((s) => s.canli && s.sahadaMi && !s.siginakIzni); const h = acik ? o.konum.clone() : S.length ? rastgeleSec(S).konum.clone() : null; if (!h) return false; this.M.muhimmat = Math.max(0, this.M.muhimmat - 3); c.dusmanFuze.salvo(3, 'volk', { kucuk: true, h }); c.hud.altyazi(acik ? 'TELSİZ: Turna yerinizi verdi, roket geliyor! Yer değiştirin!' : 'TELSİZ: Turna mangayı gördü, roket geliyor!', 3600); return true; } }); a.is.parkGizle = true; return a;
  }
  /** Tür verilmezse kendi seçer. */
  saldir(tur = null, k = 1) {
    const c = this.c, g = c.takvim?.gun ?? 1; if (c.modAdi !== 'cephe' || !this.ayakta) return null; this.kur(); tur ??= rastgeleSec(['zipkin', 'zipkin', 'orkan', 'turna', 'turna'].filter((q) => q !== this._son)); this._son = tur;
    if (tur === 'zipkin') { this.zipkin(Math.min(12, Math.round((4 + Math.min(5, g)) * k))); this.M.muhimmat = Math.max(0, this.M.muhimmat - 5); c.hud.bildirim('ZIPKIN SÜRÜSÜ', 'Volkarya insansızları alçaktan geliyor, gökyüzünü tut', 'tehlike', 6200, 'zipkin'); setTimeout(() => c.aktif && !c.bitti && !ses.sirenCaliyor && ses.siren?.(V(0, 4, 30), 9), 5200); } else if (!this[tur]()) return null; return tur;
  }

  bomba(a, h) {
    const s = a.asili.filter((g) => g.visible).at(-1); if (!s) return; s.visible = false; const g = (this._bh ??= []).pop() ?? muhimmatYap('bomba'); s.updateWorldMatrix(true, false); g.position.setFromMatrixPosition(s.matrixWorld); g.visible = true; kanatcikAc(g, 0); this.c.motor.sahne.add(g); this.B.push({ g, p: g.position, v: a.hiz.clone().add(V(0, -2, 0)), h: h.clone(), y: a.hiz.clone().normalize(), t: 0 }); if (h.distanceTo(this.c.oyuncu.konum) < 60) ses.dusenMermi?.(h);
  }
  _bombalar(dt) {
    for (let i = this.B.length - 1; i >= 0; i--) { const b = this.B[i]; b.t += dt; const ac = kistir((b.t - 0.4) / 0.5, 0, 1); kanatcikAc(b.g, ac); if (b.t < 0.9) { b.v.y -= 9.8 * dt; b.y.lerp(A.copy(b.v).normalize(), Math.min(1, dt * 1.5)).normalize(); } else { const v = Math.min(135, b.v.length() + 28 * dt), d = A.copy(b.h).sub(b.p).normalize(), a = b.y.angleTo(d); if (a > 1e-4) b.y.lerp(d, Math.min(1, 1.7 * dt / a)).normalize(); b.v.copy(b.y).multiplyScalar(v); } b.p.addScaledVector(b.v, dt); b.g.quaternion.setFromUnitVectors(ILERI, b.y); const yy = this.D.yukseklik(b.p.x, b.p.z); B.copy(b.p).addScaledVector(b.v, -dt); if (b.p.y > yy + 0.2 && b.t < 14 && (b.t < 1 || this.D.gorusAcikMi(B, b.p))) continue; const p = b.p.clone(); p.y = Math.max(p.y, yy + 0.2); b.g.removeFromParent(); this._bh ??= []; this._bh.push(b.g); this.B.splice(i, 1); this.patlat(p, 8.6, 88); }
  }
  patlat(p, R, h) { const c = this.c; c._patlamaAdi = 'Volkarya insansızı'; this.M.patla(p, R, h); c._patlamaAdi = null; c.yikim?.vur?.(p, h * 5); c.filo?.alan?.(p, R); }
  dustu(a) { this.dustuN++; const p = ODUL[a.tur]; oyun.paraEkle?.(p, 'hava'); this.M.moral = kistir(this.M.moral - (a.tur === 'orkan' ? 3 : 0.4), 5, 100); this.c.hud.bildirim(DUSTU[a.tur], `+${p.toLocaleString('tr-TR')} ₺`, 'basari', 2800, 'insansiz'); if (a.tur === 'orkan') a.yok = 420; }
  /** Sahaya düşen bomba yerdekileri de vurur. */
  vurus(p, R) { for (const a of this.L) if (a.park && a.tur === 'orkan' && !a.havada && a.nesne.visible && Math.hypot(a.p.x - p.x, a.p.z - p.z) < R + 5) { a.canli = true; a.hasarAl(1e5); } }

  guncelle(dt) {
    const c = this.c; if (c.modAdi === 'cevrimici') return; if (!this.kuruldu) { if (c.aktif && (this._kb = (this._kb ?? 0) + dt) > 4) this.kur(); return; }
    for (let i = this.sira.length - 1; i >= 0; i--) { const s = this.sira[i]; if ((s.t -= dt) > 0) continue; this.sira.splice(i, 1); const a = this._al('zipkin'); if (!a) continue; const [x, z] = KIZAK[s.i % 5], h = s.h.p().clone(); a.basla(V(x, this.y + 2.1, z + 1.6), 0, { h, p: s.h.p, canliMi: s.h.canliMi }); a.egim = 0.34; ses.fuzeKalkis?.(a.p, 0.35); }
    for (const a of this.L) { if (a.canli || a.dusen) a.guncelle(dt); else if (a.yok > 0 && (a.yok -= dt) <= 0) this.parkEt(a); if (a.tur === 'turna' && !a.canli && !a.dusen && a.nesne.visible) a.nesne.visible = false; } this._bombalar(dt);
    if ((this._s = (this._s ?? 1) - dt) > 0) return; this._s = 1; { const v = this.ayakta; if (v !== this._ay) { this._ay = v; for (const a of this.L) if (a.park && a.tur === 'orkan' && !a.canli && !a.dusen && !(a.yok > 0)) a.nesne.visible = v; } }
    const M = this.M; if (c.modAdi !== 'cephe' || HILE.dalgaYok || c.isgal?.surer || c.uyuyor || M.ateskes > 0 || c.devlet?.yonetimde || c.devlet?.durum === 'baris' || (c.takvim?.gun ?? 1) < 2 && c.zaman < 420) return; this.sonraki -= c.dalgalar.dalgaDurumu === 'aktif' ? 1.3 : 0.8; if (this.sonraki <= 0) this.sonraki = this.saldir() ? rastgele(260, 420) : 60;
  }
}

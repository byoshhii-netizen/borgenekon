/* ============================================================
   DusmanHava.js — HAVA MUHAREBESİ

   · HeliUcus    : Kuzgun helikopteri; kalkar, yol alır, hatta
                   salınıp ateş eder ya da asker indirir, döner.
   · HavaSavunma : uçaksavar mevzileri; menzile giren karşı uçağa
                   izli mermi atar. İki taraf da aynı kuralı kullanır.
   · Roketler    : roketçinin ve helikopterin attığı güdümsüz roket.
   ============================================================ */

import * as THREE from 'three';
import { ses } from '../core/Audio.js';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';
import { fuzeYap } from './HavaAraclari.js';

const PI = Math.PI, sar = (a) => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };

const BIZDE = new Set(['oyuncu', 'bizde']);      // ele geçirildi: kendi görevini yapmaz
export class HeliUcus {
  constructor(model, { dunya, motor, park, can = 620 }) {
    Object.assign(this, { dunya, motor, parkYeri: park.clone(), enCan: can, can }); this.nesne = model.grup; this.rotor = model.rotor; this.teker = model.teker; this.nesne.rotation.order = 'YZX'; motor.sahne.add(this.nesne); motor.golge?.hareketli.add(this.nesne);
    this.p = this.nesne.position; this.hiz = new THREE.Vector3(); this.yaw = -PI / 2; this.olaylar = {}; this.rh = 0; this.parkEt();
  }
  get hazir() { return this.durum === 'park' && !this.dustu; } get havada() { return !BIZDE.has(this.durum) && this.durum !== 'park' && !this.dustu; } get canli() { return this.can > 0 && !this.dustu; }
  cevir(dt, r) { this.rh = r; this.rotor[0].rotation.y += dt * 32 * r; this.rotor[1].rotation.y -= dt * 32 * r; for (const q of this.rotor) q.userData.disk.visible = r > 0.5; }
  parkEt() { this.durum = 'park'; this.p.copy(this.parkYeri); this.p.y += this.teker; this.hiz.set(0, 0, 0); this.nesne.rotation.set(0, this.yaw, 0); this._ses?.(); this._ses = null; this.can = this.enCan; }
  /** g: {tur:'saldiri'|'indirme', hedef:()=>V3|null, yer:V3, sure, ates(h), indir()} */
  gorevVer(g) { if (!this.hazir) return false; this.g = g; this.durum = 'kalkis'; this.t = 0; this._ses = ses.helikopter?.(this.p); return true; }
  hasarAl(h) { if (!this.canli) return false; this.can -= h; if (this.can <= 0) { this.durum = 'dusuyor'; this.t = 0; this.olaylar.dusuyor?.(this); return true; } if (this.can < this.enCan * 0.35 && this.durum === 'gorev') { this.durum = 'donus'; this.olaylar.cekildi?.(this); } return false; }
  _git(dt, x, z, agl, hiz) { const dx = x - this.p.x, dz = z - this.p.z, u = Math.hypot(dx, dz), v = Math.min(hiz, u * 0.6), y = this.dunya.guvenliUcusKotu(this.p.x + this.hiz.x * 1.2, this.p.z + this.hiz.z * 1.2, agl, 8, 9); this.hiz.x += ((u ? dx / u * v : 0) - this.hiz.x) * Math.min(1, dt * 0.9); this.hiz.z += ((u ? dz / u * v : 0) - this.hiz.z) * Math.min(1, dt * 0.9); this.hiz.y += (kistir((y - this.p.y) * 0.8, -7, 9) - this.hiz.y) * Math.min(1, dt * 1.6); this.p.addScaledVector(this.hiz, dt); return u; }
  guncelle(dt, b) {
    if (this.dustu) { this.yenilemeSure -= dt; if (this.yenilemeSure <= 0) { this.dustu = false; this.nesne.visible = true; this.parkEt(); } return; }
    if (this.durum === 'oyuncu') return; const don = this.durum === 'park' || this.durum === 'bizde' ? 0 : 1; this.rh += (don - this.rh) * Math.min(1, dt * 0.8); if (this.rh > 0.01) this.cevir(dt, this.rh); if (this.durum === 'park' || this.durum === 'bizde') return;
    this.t += dt; const g = this.g; let bak = null;
    switch (this.durum) {
      case 'kalkis': if (this.t > 2.5) { this.p.y += dt * 5; if (this.p.y > this.parkYeri.y + 16) { this.durum = 'yol'; this.t = 0; } } break;
      case 'yol': { const y = g.yer, u = this._git(dt, y.x, y.z, g.avci ? Math.max(30, y.y - this.dunya.yukseklik(kistir(y.x, -1540, 300), kistir(y.z, -1520, 540))) : 34, g.avci ? 44 : 34); if (g.avci) g.hedef(); if (u < (g.avci ? 130 : 26) || this.t > 60) { this.durum = g.tur === 'indirme' ? 'inis' : 'gorev'; this.t = 0; this.ates = 1.5; } break; }
      case 'gorev': { const h = g.hedef?.(), a = this.t * 0.16; if (g.avci) { const q = a * 1.6; this._git(dt, g.yer.x + Math.sin(q) * 80, g.yer.z + Math.cos(q) * 80, kistir(g.yer.y - this.dunya.yukseklik(kistir(g.yer.x, -1540, 300), kistir(g.yer.z, -1520, 540)), 24, 240), 40); } else this._git(dt, g.yer.x + Math.sin(a) * 26, g.yer.z + Math.cos(a * 1.6) * 8, 26, 9); if (h) { bak = h; this.ates -= dt; if (this.ates <= 0) { this.ates = this._seri > 0 ? 0.13 : rastgele(1.6, 3.2); if (!(this._seri > 0)) this._seri = 9; this._seri--; g.ates?.(h, this); } } if (this.t > (g.sure ?? 26)) { this.durum = 'donus'; this.t = 0; } break; }
      case 'inis': {
        let y = this._ih ?? this.p.y; this._git(dt, g.yer.x, g.yer.z, 34, 8); const z = this.dunya.yukseklik(this.p.x, this.p.z) + 6.5; if (this.t > 2) y = Math.max(z, y - dt * 6.5); this._ih = this.p.y = y; this.hiz.y = 0;
        if (y <= z + 0.3) { this._bek = (this._bek ?? 0) + dt; if (this._bek > 0.8 && g.kalan > 0) { this._bek = 0; g.kalan--; g.indir?.(this.p); } else if (g.kalan <= 0 && this._bek > 1.2) { this._ih = this._bek = undefined; this.durum = 'donus'; this.t = 0; } } break;
      }
      case 'donus': { const u = this._git(dt, this.parkYeri.x, this.parkYeri.z, 36, 36); if (u < 4) { this.durum = 'kon'; this.t = 0; } break; }
      case 'kon': this.hiz.multiplyScalar(1 - Math.min(1, dt * 2)); this.p.x += (this.parkYeri.x - this.p.x) * dt; this.p.z += (this.parkYeri.z - this.p.z) * dt; this.p.y -= dt * 5; if (this.p.y <= this.parkYeri.y + this.teker) { this.parkEt(); return; } break;
      case 'dusuyor': this.hiz.y -= dt * 7; this.p.addScaledVector(this.hiz, dt); this.yaw += dt * 5; this.nesne.rotation.x = Math.sin(this.t * 3) * 0.4; for (let i = 0; i < 2; i++) b?.balistik?.parcacikEkle({ konum: this.p.clone(), hiz: new THREE.Vector3(isaretliRastgele(2), 2, isaretliRastgele(2)), renk: new THREE.Color(Math.random() < 0.3 ? 0xff8a2a : 0x262320), boyut: 2, sure: 2, yercekimi: -0.1, surukleme: 1 }); if (this.p.y < this.dunya.yukseklik(this.p.x, this.p.z) + 1.4) { this.dustu = true; this.nesne.visible = false; this.yenilemeSure = 420; this._ses?.(); this._ses = null; this.olaylar.carpti?.(this, this.p.clone()); return; } this.nesne.rotation.y = this.yaw; this._ses?.(this.p); return;
    }
    const v = Math.hypot(this.hiz.x, this.hiz.z), hy = bak ? Math.atan2(-(bak.z - this.p.z), bak.x - this.p.x) : v > 2 ? Math.atan2(-this.hiz.z, this.hiz.x) : this.yaw, f = sar(hy - this.yaw); this.yaw += kistir(f, -dt * 1.3, dt * 1.3); const ux = Math.cos(this.yaw), uz = -Math.sin(this.yaw), ileri = this.hiz.x * ux + this.hiz.z * uz, yan = this.hiz.x * -uz + this.hiz.z * ux;
    this.nesne.rotation.y = this.yaw; this.nesne.rotation.z += (kistir(-ileri * 0.011 - (bak ? 0.12 : 0), -0.4, 0.3) - this.nesne.rotation.z) * Math.min(1, dt * 2); this.nesne.rotation.x += (kistir(yan * 0.03, -0.35, 0.35) - this.nesne.rotation.x) * Math.min(1, dt * 2); this._ses?.(this.p);
  }
}

/** Güdümsüz roket havuzu. */
export class Roketler {
  constructor(motor) { this.L = []; for (let i = 0; i < 10; i++) { const f = fuzeYap(); f.grup.scale.setScalar(0.62); f.grup.visible = false; motor.sahne.add(f.grup); this.L.push({ n: f.grup, h: new THREE.Vector3(), hedef: new THREE.Vector3(), aktif: false }); } }
  at(p, hedef, { hiz = 46, R = 4.6, hasar = 62, sac = 1.4, onPatla }) { const f = this.L.find((q) => !q.aktif); if (!f) return false; f.aktif = true; f.n.visible = true; f.n.position.copy(p); f.hedef.copy(hedef); f.hedef.x += isaretliRastgele(sac); f.hedef.z += isaretliRastgele(sac); const u = p.distanceTo(f.hedef), T = u / hiz; f.h.copy(f.hedef).sub(p).divideScalar(T); f.h.y += 2.2 * T; f.t = 0; f.T = T; Object.assign(f, { R, hasar, onPatla }); ses.atis('roket', p); return true; }
  guncelle(dt, b, dunya) { for (const f of this.L) { if (!f.aktif) continue; f.t += dt; const e = f.n.position.clone(); f.h.y -= 4.4 * dt; f.n.position.addScaledVector(f.h, dt); f.n.lookAt(f.n.position.clone().add(f.h)); f.n.rotateY(-PI / 2); b.balistik?.parcacikEkle({ konum: f.n.position.clone(), hiz: new THREE.Vector3(isaretliRastgele(0.6), 0.5, isaretliRastgele(0.6)), renk: new THREE.Color(0xb9b2a6), boyut: rastgele(0.4, 0.8), sure: rastgele(0.8, 1.5), yercekimi: -0.04, surukleme: 1.5 }); const p = f.n.position; if (f.t > 0.12 && (p.y < dunya.yukseklik(p.x, p.z) + 0.2 || !dunya.gorusAcikMi(e, p) || f.t > f.T + 1.5)) { f.aktif = false; f.n.visible = false; f.onPatla?.(e, f.R, f.hasar); } } }
}

/** Uçaksavar bataryası: mevziler karşı tarafın hava araçlarına ateş eder. */
export class HavaSavunma {
  /** hedefler: () => [{p, hiz?, canli, havada, hasarAl}] */
  constructor(mevziler, hedefler, { menzil = 240, isabet = 0.16, hasar = 15, renk = 0xff9a4a } = {}) { Object.assign(this, { mevziler, hedefler, menzil, isabet, hasar, renk }); this._t = 0; }
  guncelle(dt, b) {
    const H = this.hedefler().filter((h) => h.havada && h.canli); this.ates = false;
    for (const m of this.mevziler) {
      if (!m.canli) { if ((m.onarim = (m.onarim ?? 300) - dt) <= 0) { m.canli = true; m.can = 260; m.onarim = undefined; m.egim.rotation.x = 0; } continue; }
      let en = null, d = this.menzil; for (const h of H) { const u = h.p.distanceTo(m.konum); if (u < d) { d = u; en = h; } } m.t = (m.t ?? 0) - dt;
      if (!en) { m.don.rotation.y += Math.sin((m.f = (m.f ?? Math.random() * 9) + dt * 0.3)) * dt * 0.12; m.egim.rotation.x += (0.35 - m.egim.rotation.x) * dt; continue; }
      const dx = en.p.x - m.konum.x, dy = en.p.y - m.konum.y, dz = en.p.z - m.konum.z, f = sar(Math.atan2(-dx, -dz) - m.don.rotation.y); m.don.rotation.y += kistir(f, -dt * 1.8, dt * 1.8); m.egim.rotation.x += (Math.atan2(dy, Math.hypot(dx, dz)) - m.egim.rotation.x) * Math.min(1, dt * 3);
      if (Math.abs(f) > 0.18 || m.t > 0) continue; this.ates = true; m.seri = (m.seri ?? 0) + 1; m.t = m.seri % 9 === 0 ? rastgele(0.7, 1.4) : 0.11; const n = m.konum.clone().add(new THREE.Vector3(dx, dy, dz).normalize().multiplyScalar(2.8)), s = d * 0.05, u = en.p.clone().add(new THREE.Vector3(isaretliRastgele(s), isaretliRastgele(s), isaretliRastgele(s))); b.balistik?.izEkle(n, u, 0.9); if (m.seri % 2) ses.atis('barrett', n); b.balistik?.parcacikEkle({ konum: n, hiz: new THREE.Vector3(0, 0.4, 0), renk: new THREE.Color(0xffc070), boyut: 0.7, sure: 0.07, yercekimi: 0, surukleme: 1 });
      if (Math.random() < this.isabet * kistir(1.3 - d / this.menzil, 0.3, 1)) { en.hasarAl(this.hasar * rastgele(0.7, 1.4), 'ucaksavar'); b.balistik?.parcacikEkle({ konum: en.p.clone(), hiz: new THREE.Vector3(isaretliRastgele(6), isaretliRastgele(6), isaretliRastgele(6)), renk: new THREE.Color(0xffd080), boyut: 0.8, sure: 0.25, yercekimi: 0.4, surukleme: 1 }); } else if (Math.random() < 0.35) b.balistik?.parcacikEkle({ konum: u, hiz: new THREE.Vector3(), renk: new THREE.Color(0x34312d), boyut: 2.4, sure: 1.6, yercekimi: -0.02, surukleme: 1 });
    }
  }
}

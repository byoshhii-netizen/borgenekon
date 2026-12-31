/* ============================================================
   Eskort.js — KORUMA UÇAKLARI

   F-16'ya binince T ile bir ya da iki koruma istenir. Bizimle
   kalkarlar, iki yanımızda ve biraz geride uçarlar; önleyici
   görünce ayrılıp peşine düşer, uçaksavar ateş açarsa onu vururlar.
   Vurulurlarsa düşerler. Biz inince arkamızdan inip hangara dönerler.
   ============================================================ */
import * as THREE from 'three';
import { kistir, isaretliRastgele, rastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ucakYap } from './HavaAraclari.js';
import { jetPilotu } from './HeliMurettebat.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YUK = V(0, 1, 0), A = V(), B = V(), C = V(), M4 = new THREE.Matrix4(), AD = ['Atmaca İki', 'Atmaca Üç'];

export class Eskort {
  constructor(p) { this.P = p; this.c = p.c; this.L = []; this.n = 0; this.havuz = []; }
  degistir() { const P = this.P; if (!P.binili?.yerde) { this.c.hud.altyazi('Koruma yalnız yerdeyken istenir.', 1800); return; } this.n = (this.n + 1) % 3; ses.arayuz('sec'); this.c.hud.altyazi(this.n ? `Kule: ${this.n === 1 ? 'Bir' : 'İki'} koruma uçağı motor çalıştırıyor, arkanızdan kalkacak.` : 'Kule: Koruma iptal.', 2600); }
  _kaldir(i) {
    const a = this.P.binili, f = this.P.ucak.f, m = this.havuz.pop() ?? jetPilotu(ucakYap(), this.c.dunya); m.grup.visible = true; m.takim.uygula(1); this.c.motor.sahne.add(m.grup); const s = i ? 1 : -1, sg = V(-f.z, 0, f.x), e = { m, p: V().copy(a.p).addScaledVector(f, -150 - i * 60).addScaledVector(sg, s * 9), f: f.clone(), ust: V(0, 1, 0), v: a.v * 0.9, i, s, can: 520, canli: true, havada: true, teker: 1, ftz: rastgele(3, 6), top: 0, ad: AD[i], hz: V(), hizV: V(), hedef: null, t: 0 }; e.p.y = Math.max(e.p.y - 4, this.P.yer(e.p.x, 9999, e.p.z) + 6);
    e.hasarAl = (h) => { if (!e.canli) return; e.can -= h; if (e.can <= 0) this._dustu(e); }; this.L.push(e);
  }
  _dustu(e) { e.canli = e.havada = false; e.dt = 0; this.c.hud.birlikSesi?.(e.ad, rastgeleSec(['Vuruldum, atlıyorum!', 'Motor gitti Başkanım, hakkınızı helal edin!'])); this.c.havaDestegi._patlamaEfekti(e.p.clone(), 6, { hava: true, zemin: 'metal' }); }
  /** Uçaksavar ve önleyiciler bunları da hedef sayar. */
  get hedefler() { return this.L.filter((e) => e.canli); }
  bitir() { for (const e of this.L) this._birak(e); this.L.length = 0; this.n = 0; }
  _birak(e) { e.m.grup.visible = false; e.m.grup.removeFromParent(); e.m.alev.visible = false; this.havuz.push(e.m); }
  _hedefSec(e) {
    const c = this.c, a = this.P.binili; let en = null, u = 1100; for (const h of c.maresal?.havaAraclari ?? []) if (h.havada && h.canli) { const d = h.p.distanceTo(a.p) * 0.6 + h.p.distanceTo(e.p) * 0.4 + (this.L.some((q) => q !== e && q.hedef?.h === h) ? 260 : 0); if (d < u) { u = d; en = { h, p: h.p, hava: true }; } }
    if (!en) for (const m of c.dunya.ulke?.ucaksavarlar ?? []) if (m.canli) { const d = m.konum.distanceTo(a.p); if (d < 420 && d < u) { u = d; en = { h: m, p: m.konum, hava: false }; } } return en;
  }
  guncelle(dt) {
    const P = this.P, a = P.binili, c = this.c, jet = a?.tip === 'jet' && !P.arka.konuk; if (jet && a.havadaMi && this.L.length < this.n && !this._kalkti) { this._kalkti = true; for (let i = this.L.length; i < this.n; i++) this._kaldir(i); setTimeout(() => this.L[0] && c.hud.birlikSesi?.(this.L[0].ad, 'Arkanızdayız Başkanım, siz yolunuza bakın.'), 2500); } if (!jet || a.yerde) this._kalkti = false;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const e = this.L[i]; e.t += dt; if (!e.canli) { e.dt += dt; e.f.y -= dt * 0.35; e.f.normalize(); e.p.addScaledVector(e.f, e.v * dt); e.m.grup.rotateX(dt * 3); e.m.grup.position.copy(e.p); if (Math.random() < 0.8) c.fuzeler.duman.ekle(e.p.x, e.p.y, e.p.z, isaretliRastgele(2), 2, isaretliRastgele(2), rastgele(2, 4), rastgele(2, 4), 0.15); if (e.p.y < P.yer(e.p.x, e.p.y, e.p.z) + 1 || e.dt > 14) { c.havaDestegi._patlamaEfekti(e.p.clone(), 14, { zemin: 'toprak' }); this._birak(e); this.L.splice(i, 1); } continue; }
      if (!jet || a.yerde && e.t > 6) { /* biz indik: yükselip gözden kaybolur */ e.don = (e.don ?? 0) + dt; if (e.don > 16) { this._birak(e); this.L.splice(i, 1); continue; } A.copy(e.f).setY(0.25).normalize(); this._uc(e, A, 120, dt); continue; } e.don = 0;
      if ((e.hs = (e.hs ?? 0) - dt) <= 0) { e.hs = 0.5; const y = this._hedefSec(e); if (y && !e.hedef && e.t > 5) c.hud.birlikSesi?.(e.ad, y.hava ? rastgeleSec(['Gördüm, bende!', 'Ayrılıyorum, peşindeyim.', 'Size yanaştırmam.']) : 'Bataryaya dalıyorum.'); e.hedef = y; }
      const f = P.ucak.f, sg = P.ucak.sag; let hd = null, v;
      if (e.hedef && e.p.distanceTo(a.p) < 1300) { const h = e.hedef, u = B.copy(h.p).sub(e.p).length(); C.copy(h.p); if (h.hava) C.addScaledVector(h.h.hizV ?? h.h.hiz ?? A.set(0, 0, 0), kistir(u / 260, 0, 1.4)); hd = C.sub(e.p).normalize(); v = u < 160 ? 105 : 165; if (!h.hava && u < 130) { hd.y += 0.8; hd.normalize(); } const ac = hd.angleTo(e.f); e.ftz -= dt; if (ac < 0.30 && u < 720 && u > 90 && e.ftz <= 0) { e.ftz = rastgele(6, 9.5); const p = V().copy(e.p).addScaledVector(YUK, -1).addScaledVector(e.f, 2); if (P._at(h.hava ? 'hava' : 'gudumlu', p, V().copy(e.f).multiplyScalar(e.v + 40), { hedef: { h: h.h, p: h.p } })) { ses.atis('roket', p); c.patlama.namlu?.(p, e.f.clone(), 0.7); } } else if (h.hava && ac < 0.06 && u < 230 && (e.top -= dt) <= 0) { e.top = 0.09; const p = V().copy(e.p).addScaledVector(e.f, 3); c.balistik.izEkle?.(p, h.p, 0.6); ses.atis('makineli', p); if (Math.random() < 0.22) h.h.hasarAl?.(26, 'top'); } }
      else { /* kol düzeni: yanda, biraz geride ve aşağıda */ B.copy(a.p).addScaledVector(sg, e.s * 26).addScaledVector(f, -20 - e.i * 6).addScaledVector(P.ucak.ust, -3); C.copy(B).addScaledVector(f, 90).sub(e.p); const geri = A.copy(B).sub(e.p).dot(f); hd = C.normalize(); v = kistir(a.v + geri * 0.35, 55, 235); }
      for (const q of this.L) if (q !== e && q.canli && q.p.distanceToSquared(e.p) < 300) hd.addScaledVector(A.copy(e.p).sub(q.p).normalize(), 0.4).normalize(); this._uc(e, hd, v, dt);
    }
  }
  _uc(e, h, v, dt) {
    const P = this.P, yer = P.yer(e.p.x + e.f.x * 160, 9999, e.p.z + e.f.z * 160), alt = Math.max(yer, P.yer(e.p.x, 9999, e.p.z)) + 34; if (e.p.y < alt) { h.y = Math.max(h.y, kistir((alt - e.p.y) / 40, 0.1, 0.8)); h.normalize(); } const a = h.angleTo(e.f), en = 1.25 * dt; C.copy(h).addScaledVector(e.f, -h.dot(e.f)); const yan = C.length(); if (a > 1e-4) e.f.lerp(h, Math.min(1, en / a)).normalize(); e.v += kistir(v - e.v, -22 * dt, 26 * dt); e.p.addScaledVector(e.f, e.v * dt); e.hz.copy(e.f).multiplyScalar(e.v); e.hizV.copy(e.hz);
    A.copy(YUK); if (yan > 0.02) A.addScaledVector(C, 4.2); A.addScaledVector(e.f, -A.dot(e.f)).normalize(); e.ust.lerp(A, Math.min(1, dt * 3)).addScaledVector(e.f, -e.ust.dot(e.f)).normalize(); const s = B.crossVectors(e.f, e.ust).normalize(); M4.makeBasis(e.f, A.crossVectors(s, e.f), s); const g = e.m.grup; g.position.copy(e.p); g.quaternion.setFromRotationMatrix(M4); e.teker = Math.max(0, e.teker - dt * 0.5); e.m.takim.uygula(e.teker); e.m.alev.visible = true; e.m.alev.userData.ayar?.(kistir(e.v / 160, 0.3, 1), e.v < v - 8 ? 1 : 0); e.m.yuzeyler?.(kistir(yan * 1.5, -1, 1), 0, 0);
  }
}

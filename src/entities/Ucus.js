/* ============================================================
   Ucus.js — UÇAĞIN BÜTÜN YOLCULUĞU

   park → motor → geri itme → taksi → hizalanma → kalkış koşusu →
   tırmanış → görev → dönüş → son yaklaşma → teker koyma → iniş
   koşusu → taksi → park. Hiçbir aşama atlanmaz, uçak hiçbir yerde
   yoktan var olmaz. Bizim uçağımız, yolcu uçağı ve düşman
   jetleri aynı sınıfı kullanır; meydan tarifi ve hızlar değişir.

   Burun +X: rotation.y = yaw için ileri yön (cos, 0, −sin).
   ============================================================ */

import * as THREE from 'three';
import { ses } from '../core/Audio.js';
import { kistir } from '../core/Utils.js';

const PI = Math.PI, sar = (a) => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };
const yawOf = (dx, dz) => Math.atan2(-dz, dx);
const YER = new Set(['oyuncu', 'bizde', 'park', 'motor', 'itme', 'taksi', 'hizalan', 'kalkis', 'kosu', 'taksi2']);

export class Ucus {
  constructor(model, { dunya, motor, meydan, hiz = 84, donus = 0.55, can = 900, sivil = false, kalin = 1, goster = null }) {
    Object.assign(this, { dunya, motor, m: meydan, hizS: hiz, donusH: donus, enCan: can, can, sivil, kalin, goster });
    this.nesne = model.grup; this.alev = model.alev; this.takim = model.takim; this.yuzeyler = model.yuzeyler; this.parasut = model.parasut; this.teker = model.teker;
    this.nesne.rotation.order = 'YZX'; motor.sahne.add(this.nesne); motor.golge?.hareketli.add(this.nesne);
    this.p = this.nesne.position; this.olaylar = {}; this.v = 0; this.yaw = 0; this.yatis = 0; this.yunus = 0; this.vy = 0; this.guc = 0; this.parkEt();
  }
  get hazir() { return this.durum === 'park' && !this.dustu; }
  get havada() { return !YER.has(this.durum) && this.durum !== 'dusuyor'; }
  get canli() { return this.can > 0 && !this.dustu; }
  /** Sorulduğunda oyuncuya söylenecek durum. */
  get metin() { return { park: 'Hangarda, hazır', motor: 'Motor çalıştırıyor', itme: 'Geri itiliyor', taksi: 'Pist başına gidiyor', hizalan: 'Pistte hizalanıyor', kalkis: 'Kalkış koşusunda', tirman: 'Tırmanıyor', gorev: 'Hedefte', bekle: 'Hedefte', donus: 'Dönüyor', final: 'İnişe geçti', kosu: 'Pistte yavaşlıyor', taksi2: 'Hangara dönüyor' }[this.dustu ? 'park' : this.durum] ?? 'Görevde'; }

  parkEt() { const P = this.m.park, c = this.m.cikis[0]; this.durum = 'park'; this.p.set(P.x, this.m.y + this.teker, P.z); this.yaw = this.burunIceri ? yawOf(P.x - c[0], P.z - c[1]) : yawOf(c[0] - P.x, c[1] - P.z); this.v = this.vy = this.guc = 0; this.yunus = this.yatis = 0; this.takim?.uygula(1); if (this.parasut) this.parasut.visible = false; if (this.alev) this.alev.visible = false; this._ses?.(); this._ses = null; this._yaz(); }

  /** @param {object} g {hedefler:[V3], birak:(n, konum, yon)=>void, adet, irtifa, gecis} */
  gorevVer(g) { if (!this.hazir) return false; this.g = { adet: 6, irtifa: 46, hedefler: [], ...g }; this.n = 0; this.durum = 'motor'; this.t = 0; this._ses = ses.jet?.(this.p, { kalin: this.kalin }); return true; }
  /** Yolcu uçağı: uzaktan gelip iner ya da kalkıp gider. */
  uzaktanGel() { this.durum = 'donus'; this.g = { hedefler: [] }; this.p.set(this.m.x0 - 700, 95, this.m.z - 40); this.yaw = 0; this.v = this.hizS; this.takim?.uygula(0); this.nesne.visible = true; this._ses ??= ses.jet?.(this.p, { kalin: this.kalin }); }

  hasarAl(h) { if (!this.canli || this.durum === 'park') return false; this.can -= h; this.olaylar.vuruldu?.(this); if (this.can <= 0) { this.durum = this.havada || this.durum === 'dusuyor' ? 'dusuyor' : 'dusuyor'; this.t = 0; this._donme = (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random()); this.olaylar.dusuyor?.(this); return true; } return false; }
  /** Enkazdan sonra yeni uçak. */
  yenile() { this.dustu = false; this.can = this.enCan; this.burunIceri = false; this.nesne.visible = true; this.parkEt(); }

  _yaz() { this.nesne.rotation.set(this.yatis, this.yaw, this.yunus); }
  _yer(dt, yol, hedefHiz) {
    /* yerde: çizgiyi izle, dönüşte yavaşla */
    const q = yol[this.i]; if (!q) return true; const dx = q[0] - this.p.x, dz = q[1] - this.p.z, u = Math.hypot(dx, dz), f = sar(yawOf(dx, dz) - this.yaw), h = Math.abs(f) > 0.25 ? 5 : Math.min(hedefHiz, 3 + u * 0.45);
    this.v += kistir(h - this.v, -5 * dt, 3 * dt); this.yaw += kistir(f, -dt * 1.2, dt * 1.2); this.p.x += Math.cos(this.yaw) * this.v * dt; this.p.z -= Math.sin(this.yaw) * this.v * dt; this.p.y = this.m.y + this.teker + Math.sin(this.t * 9) * 0.008 * this.v; this.yatis = 0; this.yunus += (0 - this.yunus) * Math.min(1, dt * 3);
    if (u < (this.i === yol.length - 1 ? 1.2 : 4.2) || (u < 9 && Math.abs(f) > 1.9)) { this.i++; if (this.i >= yol.length) return true; } return false;
  }
  _hava(dt, hx, hy, hz, hiz, cevik = 1) {
    const f = sar(yawOf(hx - this.p.x, hz - this.p.z) - this.yaw), oran = kistir(f * 1.6, -this.donusH * cevik, this.donusH * cevik); this._oran = (this._oran ?? 0) + (oran - (this._oran ?? 0)) * Math.min(1, dt * 2.2);
    this.yaw += this._oran * dt; this.v += kistir(hiz - this.v, -12 * dt, 14 * dt);
    /* önündeki araziye göre taban irtifa */
    const ux = Math.cos(this.yaw), uz = -Math.sin(this.yaw); let tab = -1e9; if (this.durum !== 'final') for (const u of [0, 60, 130]) tab = Math.max(tab, this.dunya.yukseklik(this.p.x + ux * u, this.p.z + uz * u) + 24);
    const vy = kistir((Math.max(hy, tab) - this.p.y) * 0.9, -24, 22); this.vy += (vy - this.vy) * Math.min(1, dt * 2);
    this.p.x += ux * this.v * dt; this.p.z += uz * this.v * dt; this.p.y += this.vy * dt;
    this.yatis += (kistir(-this._oran * 1.7, -1.05, 1.05) * (this.sivil ? 0.5 : 1) - this.yatis) * Math.min(1, dt * 3); this.yunus += (Math.atan2(this.vy, this.v) + 0.05 - this.yunus) * Math.min(1, dt * 3);
  }

  guncelle(dt, baglam) {
    if (this.oyuncuda) return;      // kumanda oyuncuda (bkz. Pilot.js)
    this.t = (this.t ?? 0) + dt; const m = this.m, g = this.g, sagda = this.p.y - m.y;
    if (this.dustu) { this.yenilemeSure -= dt; if (this.yenilemeSure <= 0) this.yenile(); return; }
    if (this.durum === 'park') {
      /* kimse bakmıyorken yer ekibi uçağı çevirir */
      if (this.burunIceri && baglam?.kamera && baglam.kamera.position.distanceTo(this.p) > 70) { this.burunIceri = false; this.parkEt(); } return;
    }
    switch (this.durum) {
      case 'motor': this.guc = Math.min(0.3, this.guc + dt * 0.12); if (this.t > (this.sivil ? 6 : 2.6)) { this.durum = this.burunIceri ? 'itme' : 'taksi'; this.i = 0; this.t = 0; } break;
      case 'itme': { const c = m.cikis[1] ?? m.cikis[0], u = Math.hypot(c[0] - this.p.x, c[1] - this.p.z); if (u > 1 && !this._ittik) { this.v = 0; const k = Math.min(1, dt * 3.2 / u); this.p.x += (c[0] - this.p.x) * k; this.p.z += (c[1] - this.p.z) * k; if (u < 1.6) this._ittik = true; } else { this._ittik = true; const n = m.cikis[2], f = sar(yawOf(n[0] - this.p.x, n[1] - this.p.z) - this.yaw); this.yaw += kistir(f, -dt * 0.45, dt * 0.45); if (Math.abs(f) < 0.03) { this._ittik = false; this.burunIceri = false; this.durum = 'taksi'; this.i = 2; } } break; }
      case 'taksi': if (this.izin && this.i >= this.tut && !this.izin()) { this.v = 0; this.guc += (0.22 - this.guc) * dt; break; } this.guc += (0.34 - this.guc) * dt; if (this._yer(dt, m.cikis, this.sivil ? 10 : g?.avci ? 27 : 15)) { this.durum = 'hizalan'; this.t = 0; } break;
      case 'hizalan': { const f = sar((m.yon > 0 ? 0 : PI) - this.yaw); this.yaw += kistir(f, -dt * 0.8, dt * 0.8); this.v = Math.max(0, this.v - dt * 4); this.p.x += Math.cos(this.yaw) * this.v * dt; this.p.z += (m.z - this.p.z) * Math.min(1, dt * 1.4); this.guc += (0.7 - this.guc) * dt * 1.4; if (Math.abs(f) < 0.01 && this.t > 1.6) { this.yaw = m.yon > 0 ? 0 : PI; this.durum = 'kalkis'; this.t = 0; this.olaylar.kalkis?.(this); } break; }
      case 'kalkis': {
        this.guc = 1; const V = this.sivil ? 52 : 58; this.v += dt * (this.sivil ? 7.2 : 10.5) * Math.min(1, this.t * 0.8 + 0.2); this.p.x += Math.cos(this.yaw) * this.v * dt; this.p.z += (m.z - this.p.z) * dt;
        if (this.v > V * 0.84) this.yunus += (0.17 - this.yunus) * dt * 1.7; if (this.v > V) { this.vy += dt * 9; this.p.y += this.vy * dt; if (sagda > this.teker + 9) { this.durum = 'tirman'; this.t = 0; } } break;
      }
      case 'tirman': { const uc = m.x0 + (m.yon > 0 ? (m.x1 - m.x0) + 130 : -130); this._hava(dt, uc + (m.yon > 0 ? 400 : -400), 72, m.z, this.hizS); if (this.takim) this.takim.uygula(Math.max(0, this.takim.oran - dt * 0.55)); if ((m.yon > 0 ? this.p.x > uc : this.p.x < uc) || this.t > 9) { if (g.avci) { this.durum = 'avci'; this.t = 0; break; } if (!g.hedefler.length) { if (this.sivil) { if (Math.abs(this.p.x) > 900) { this.durum = 'uzakta'; this.nesne.visible = false; this._ses?.(); this._ses = null; } break; } this.durum = 'donus'; this.t = 0; break; } this.durum = 'gorev'; this.t = 0; this._girisSec(); } break; }
      case 'avci': if (g.avci(this, dt)) { this.durum = 'donus'; this.t = 0; } break;
      case 'gorev': {
        const h = g.hedefler[Math.min(this.n, g.hedefler.length - 1)], d = Math.hypot(h.x - this.p.x, h.z - this.p.z);
        if (!this.giriste) { const q = this.giris; this._hava(dt, q.x, h.y + g.irtifa + 26, q.z, this.hizS * 1.05); if (Math.hypot(q.x - this.p.x, q.z - this.p.z) < 75 || this.t > 24) { this.giriste = true; this.t = 0; } }
        else {
          this._hava(dt, h.x, h.y + g.irtifa, h.z, this.hizS * 0.9, 1.15); this._ara = (this._ara ?? 0) - dt; const on = Math.abs(sar(yawOf(h.x - this.p.x, h.z - this.p.z) - this.yaw));
          if (this.n < g.adet && d < 230 && d > 18 && on < 0.6 && this._ara <= 0) { this._ara = g.aralik ?? 0.42; g.birak?.(this.n, this.p, new THREE.Vector3(Math.cos(this.yaw) * this.v, this.vy, -Math.sin(this.yaw) * this.v), h); this.n++; }
          if (this.n >= g.adet || d < 20 || (on > 1.7 && this.t > 2) || this.t > 16) { g.gecis = (g.gecis ?? 1) - 1; if (g.gecis > 0 && this.n < g.adet) { this.giriste = false; this.t = 0; this._girisSec(); } else { this.durum = 'donus'; this.t = 0; this.olaylar.gorevBitti?.(this); } }
        } break;
      }
      case 'donus': {
        /* pist doluysa geniş bir halka çizip yeniden dener */
        if (this._tur > 0) { this._tur -= dt; const s = m.yon > 0 ? -1 : 1, a = this._tur * 0.18; this._hava(dt, (m.yon > 0 ? m.x0 : m.x1) + s * (760 + Math.cos(a) * 260), 140, m.z + Math.sin(a) * 260, this.hizS); break; }
        /* yaklaşma başına: pist ekseninin gerisinde, eksene paralel girilir */
        const s = m.yon > 0 ? -1 : 1, uc = m.yon > 0 ? m.x0 : m.x1, qx = uc + s * 470; this.guc += (0.55 - this.guc) * dt; this._hava(dt, qx, m.y + 62, m.z, this.hizS); const eks = Math.abs(this.p.z - m.z);
        if (Math.hypot(qx - this.p.x, m.z - this.p.z) < 90) { if (this.inisIzni && !this.inisIzni()) { this._tur = 34; } else this.durum = 'final'; this.t = 0; } void eks; break;
      }
      case 'final': {
        const s = m.yon > 0 ? 1 : -1, esik = m.yon > 0 ? m.x0 + 42 : m.x1 - 42, kal = (esik - this.p.x) * s, hy = m.y + this.teker + Math.max(0, kal) * 0.085, Vi = this.sivil ? 46 : 50;
        if (kal > 60) { /* eksene otur: önündeki noktaya nişan al */ this._hava(dt, this.p.x + s * 120, hy, m.z, Math.max(Vi, Math.min(this.hizS, Vi + kal * 0.07)), 1.3); this.p.y += (hy - this.p.y) * Math.min(1, dt * 1.6); }
        else { this.v += (Vi - this.v) * dt; const al = this.p.y - m.y - this.teker, vd = al > 2.5 ? -4.6 : -1.1; this.vy += (vd - this.vy) * Math.min(1, dt * 3.5); this.p.y += this.vy * dt; this.p.x += s * this.v * dt; this.p.z += (m.z - this.p.z) * Math.min(1, dt * 1.2); this.yaw += sar((s > 0 ? 0 : PI) - this.yaw) * Math.min(1, dt * 2); this.yatis += -this.yatis * Math.min(1, dt * 4); this.yunus += ((al > 2.5 ? 0.02 : 0.12) - this.yunus) * Math.min(1, dt * 2.5); if (al <= 0) { this.p.y = m.y + this.teker; this.durum = 'kosu'; this.t = 0; this.vy = 0; this.olaylar.inis?.(this); this._duman(baglam); ses.arac?.('teker', this.p); } }
        /* pas geç: eksen tutmadıysa bir tur daha */
        if (kal < 90 && kal > 20 && Math.abs(this.p.z - m.z) > 14) { this.durum = 'donus'; this.t = 0; }
        if (this.takim) this.takim.uygula(Math.min(1, this.takim.oran + dt * 0.4)); this.guc += (0.38 - this.guc) * dt; break;
      }
      case 'kosu': {
        const s = m.yon > 0 ? 1 : -1; this.v = Math.max(9, this.v - dt * (this.sivil ? 6.4 : 8.2)); this.p.x += s * this.v * dt; this.p.z += (m.z - this.p.z) * Math.min(1, dt); this.p.y = m.y + this.teker; this.yaw += sar((s > 0 ? 0 : PI) - this.yaw) * Math.min(1, dt * 3); this.yunus += (0 - this.yunus) * Math.min(1, dt * 1.4); this.yatis = 0; this.guc = this.sivil && this.t < 5 ? 0.8 : 0.25;
        if (this.parasut) { this.parasut.visible = this.t > 0.7 && this.v > 15; this.parasut.scale.setScalar(Math.min(1, (this.t - 0.6) * 1.6)); this.parasut.rotation.z = Math.sin(this.t * 7) * 0.05; }
        if (this.v < 14 || (m.yon > 0 ? this.p.x > m.x1 - 30 : this.p.x < m.x0 + 30)) { if (this.parasut) this.parasut.visible = false; this.durum = 'taksi2'; this.t = 0; this.i = 0; } break;
      }
      case 'taksi2': this.guc += (0.3 - this.guc) * dt; if (this._yer(dt, m.donus, this.sivil ? 11 : 16)) { this.burunIceri = !this.sivil || true; this.parkEt(); this.can = this.enCan; this.olaylar.park?.(this); return; } break;
      case 'uzakta': return;
      case 'dusuyor': this.vy -= dt * 16; this.v *= 1 - dt * 0.1; this.p.x += Math.cos(this.yaw) * this.v * dt; this.p.z -= Math.sin(this.yaw) * this.v * dt; this.p.y += this.vy * dt; this.yatis += this._donme * dt * 1.6; this.yunus += (-0.8 - this.yunus) * dt * 0.8; this.guc = 0.5; this._yangin(baglam, 3);
        if (this.p.y < this.dunya.yukseklik(this.p.x, this.p.z) + 0.6) { this.dustu = true; this.nesne.visible = false; this.yenilemeSure = 240; this._ses?.(); this._ses = null; this.olaylar.carpti?.(this, this.p.clone()); return; } break;
    }
    if (this.havada && this.can < this.enCan * 0.5) this._yangin(baglam, 1);
    if (this.alev) { this.alev.visible = this.guc > 0.62; this.alev.scale.set((0.5 + this.guc * 0.6) * (0.92 + Math.random() * 0.16), 0.9 + this.guc * 0.2, 0.9 + this.guc * 0.2); }
    this._ses?.(this.p, this.guc); this._yaz();
  }
  _girisSec() { const h = this.g.hedefler[0], dx = h.x - this.p.x, dz = h.z - this.p.z, u = Math.hypot(dx, dz) || 1, gx = this.g.yon?.x ?? dx / u, gz = this.g.yon?.z ?? dz / u, L = u < 330 ? 330 : 260; this.giriste = false; this.giris = u > 300 && !this.g.yon ? new THREE.Vector3(h.x - gx * L, 0, h.z - gz * L) : new THREE.Vector3(kistir(h.x - gx * L, -420, 420), 0, h.z - gz * L); if (u > 300 && !this.g.yon) this.giriste = Math.abs(sar(yawOf(dx, dz) - this.yaw)) < 0.5; }
  _yangin(b, n) { for (let i = 0; i < n; i++) b?.balistik?.parcacikEkle({ konum: this.p.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)), hiz: new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3), renk: new THREE.Color(Math.random() < 0.3 ? 0xff8a2a : 0x2a2724), boyut: 1.4 + Math.random() * 1.6, sure: 1.6 + Math.random() * 1.4, yercekimi: -0.1, surukleme: 1.2 }); }
  _duman(b) { for (let i = 0; i < 26; i++) b?.balistik?.parcacikEkle({ konum: new THREE.Vector3(this.p.x + (Math.random() - 0.5) * 3, this.m.y + 0.2, this.p.z + (i % 2 ? 1.3 : -1.3)), hiz: new THREE.Vector3((Math.random() - 0.3) * 8, 0.6 + Math.random() * 1.6, (Math.random() - 0.5) * 3), renk: new THREE.Color(0xc9c6bd), boyut: 0.8 + Math.random() * 1.3, sure: 1 + Math.random(), yercekimi: -0.03, surukleme: 1.8 }); }
  yikim() { this._ses?.(); this.motor.sahne.remove(this.nesne); this.nesne.traverse((n) => n.geometry?.dispose?.()); }
}

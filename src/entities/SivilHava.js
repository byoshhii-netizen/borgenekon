/* ============================================================
   SivilHava.js — KÖZLÜPINAR HAVAYOLLARI

   Yolcu uçağı terminalden kalkar, bir süre sonra döner, yolcu
   indirir. Pist tektir: taarruz uçağı göreve çıkarken yolcu uçağı
   yerinde bekler, yolcu uçağı pistteyken taarruz uçağı pist
   başında bekler. Baskın sırasında yeni sefer kalkmaz.
   ============================================================ */

import { yolcuUcagiYap } from './HavaAraclari.js';
import { Ucus } from './Ucus.js';
import { rastgele } from '../core/Utils.js';

const PISTTE = new Set(['hizalan', 'kalkis', 'final', 'kosu']);

export class SivilHava {
  constructor(cephe) {
    this.c = cephe; const D = cephe.dunya; this.u = new Ucus(yolcuUcagiYap(), { dunya: D, motor: cephe.motor, meydan: D.havalimani.sivilMeydan, hiz: 78, donus: 0.3, can: 1e9, sivil: true, kalin: 1.5 }); this.bekle = rastgele(40, 90); const j = this.j = cephe.havaDestegi.ucus;
    /* pist başındaki "dur" çizgisi: cikis[tut] noktasına varan uçak izin bekler */
    this.u.tut = 3; this.u.izin = () => j.hazir || j.dustu; j.tut = 4; j.izin = () => !PISTTE.has(this.u.durum) && !(this.u.durum === 'taksi2' && this.u.p.z > 372); this.u.inisIzni = () => (j.hazir || j.dustu) && !(cephe.dalgalar.aktifSayi > 0 && Math.random() < 0.5);
  }
  get metin() { return this.u.durum === 'uzakta' ? 'Yolcu uçağı seferde' : this.u.metin; }
  guncelle(dt, b) {
    const u = this.u, sakin = !(this.c.dalgalar.aktifSayi > 0) && (this.j.hazir || this.j.dustu);
    if (u.durum === 'park' && (this.bekle -= dt) <= 0 && sakin) { u.gorevVer({ hedefler: [{ x: 0, y: 0, z: 0 }] }); this.bekle = 1e9; }
    if (u.durum === 'uzakta') { if ((this.bekle -= dt) <= 0 && sakin) { const m = u.m; u.uzaktanGel(); u.p.set(m.yon > 0 ? m.x0 - 1150 : m.x1 + 1150, 150, m.z - 60); u.yaw = m.yon > 0 ? 0 : Math.PI; } return; }
    /* tırmanış bitince ufka doğru uzaklaşır */
    if (u.durum === 'gorev') { u.t += dt; u._hava(dt, u.m.yon > 0 ? 4000 : -4000, 210, u.m.z + 500, 88); u._ses?.(u.p, 0.6); u._yaz(); if (Math.abs(u.p.x) > 1250) { u.durum = 'uzakta'; u.nesne.visible = false; u._ses?.(); u._ses = null; this.bekle = rastgele(90, 200); } return; }
    const once = u.durum; u.guncelle(dt, b); if (once === 'taksi2' && u.durum === 'park') this.bekle = rastgele(110, 220);
  }
}

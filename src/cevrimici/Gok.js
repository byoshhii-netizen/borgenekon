/* ============================================================
   Gok.js — BAŞKASININ UÇURDUĞU

   Öbür oyuncunun bindiği uçak, helikopter ya da insansız: gerçek
   modeliyle uçar, vurulabilir. Can karşı tarafın kendi oyunundadır;
   burada vurulan yalnız bildirilir. Çağrılan destek de (füze,
   helikopter, uçak) herkeste buradan oynatılır.
   ============================================================ */
import * as THREE from 'three';
import { kistir, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { murettebatKur, nakliyeHeliYap } from '../entities/NakliyeHeli.js';
import { ucakYap, dusmanJetiYap, dusmanHelikopteriYap } from '../entities/HavaAraclari.js';
import { ihaYap } from '../entities/IhaModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), GEC = 140;
const MODEL = { heli: nakliyeHeliYap, jet: ucakYap, vj: dusmanJetiYap, kuzgun: dusmanHelikopteriYap, muhur: () => ihaYap('muhur'), tb2: () => ihaYap('tb2'), kizilelma: () => ihaYap('kizilelma') };
const AD = { heli: 'Helikopter', jet: 'F-16', vj: 'VJ-31', kuzgun: 'Kuzgun', muhur: 'Mühür', tb2: 'TB2', kizilelma: 'Kızılelma' };

export class Gok {
  constructor(m) { this.m = m; this.L = new Map(); this.liste = []; this.dis = []; }
  basladi(id, k) {
    this.bitti(id); if (!MODEL[k]) return; const y = MODEL[k](); if (k === 'heli') murettebatKur(y, this.c?.dunya ?? this.D); const g = y.grup ?? y.kok ?? y; const h = { cvUcus: id, k, ad: AD[k], nesne: g, y, p: g.position, hiz: V(), hizV: V(), havada: true, canli: true, can: 100, enCan: 100, T: { tur: 'hava' }, D: [], hasarAl: (d, s) => { if (h.canli) { this.m.hat.yolla('ucusVur', { id, d: Math.round(d), n: s === 'fuze' || d >= 200 ? 'fuze' : 'mermi' }); this._kiv(h); } return { oldurdu: false }; } };
    if (y.parasut) y.parasut.visible = false; if (y.alev) y.alev.visible = k === 'jet' || k === 'vj'; g.traverse((n) => { if (n.isMesh) { n.userData.hava = h; n.userData.yuzey = 'metal'; } }); g.visible = false; this.m.D.kok.add(g); this.rotorlar(h); this.L.set(id, h);
  }
  rotorlar(h) { h.rotor = []; h.nesne.traverse((n) => { if (/rotor|pervane/i.test(n.name)) h.rotor.push(n); }); for (const k of ['rotor', 'anaRotor', 'pervane']) if (h.y[k]?.isObject3D && !h.rotor.includes(h.y[k])) h.rotor.push(h.y[k]); }
  bitti(id, dustu = false) { const h = this.L.get(id); if (!h) return; if (dustu && h.nesne.visible) this.m.c.patlama.patlat(h.p.clone(), 8, { hava: true }); h.canli = h.havada = false; h.sus?.(); h.nesne.removeFromParent(); this.L.delete(id); }
  geldi(q) { const h = this.L.get(q.id); if (!h) return; h.D.push({ t: performance.now(), x: q.x, y: q.y, z: q.z, yaw: q.yaw, egim: q.egim, yatis: q.yatis, v: q.v }); if (h.D.length > 14) h.D.shift(); }
  _kiv(h) { for (let i = 0; i < 3; i++) this.m.c.balistik.parcacikEkle({ konum: h.p.clone(), hiz: V(isaretliRastgele(7), isaretliRastgele(7), isaretliRastgele(7)), renk: new THREE.Color(0xffd080), boyut: 0.5, sure: 0.3, yercekimi: 0.6, surukleme: 1 }); }
  guncelle(dt) {
    const t = performance.now() - GEC, kam = this.m.c.motor.kamera.position; this.liste.length = 0; for (const h of this.L.values()) {
      const D = h.D; while (D.length > 2 && D[1].t <= t) D.shift(); if (!D.length) continue; const a = D[0], b = D[1] ?? a, u = b.t > a.t ? kistir((t - a.t) / (b.t - a.t), 0, 1.4) : 1, g = h.nesne, k = g.visible ? 1 - Math.exp(-12 * dt) : 1, ex = g.position.x, ey = g.position.y, ez = g.position.z;
      g.position.x += (a.x + (b.x - a.x) * u - ex) * k; g.position.y += (a.y + (b.y - a.y) * u - ey) * k; g.position.z += (a.z + (b.z - a.z) * u - ez) * k; Q.setFromEuler(E.set(b.egim, b.yaw, b.yatis)); g.quaternion.slerp(Q, k); if (g.visible && dt > 0) { h.hiz.set((g.position.x - ex) / dt, (g.position.y - ey) / dt, (g.position.z - ez) / dt); h.hizV.copy(h.hiz); } g.visible = true;
      for (const r of h.rotor) r.rotation.y += dt * 30; const m = h.p.distanceTo(kam); if (!h.sus && m < 420) h.sus = h.k === 'heli' || h.k === 'kuzgun' ? ses.helikopter?.(h.p) : h.k === 'muhur' ? null : ses.jet?.(h.p, { kalin: h.k === 'tb2' ? 0.6 : 1 }); if (typeof h.sus !== 'function') h.sus = null; else if ((h.st = (h.st ?? 0) + 1) % 5 === 0 && h.k !== 'heli' && h.k !== 'kuzgun') try { h.sus(h.p, 1); } catch { h.sus = null; }
      this.liste.push(h);
    }
    for (let i = this.dis.length - 1; i >= 0; i--) if (performance.now() > this.dis[i].son) this.dis.splice(i, 1);
  }
  /** Bu patlama benim elimden değil, duyurulan bir destekten mi? */
  baskasinin(p) { return this.dis.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 60); }
  isaretle(x, z, sn = 60) { this.dis.push({ x, z, son: performance.now() + sn * 1000 }); }
  destek(o) {
    const c = this.m.c, D = this.m.D, p = V(o.x, D.yukseklik(kistir(o.x, -1520, 300), kistir(o.z, -1500, 500)), o.z); this.isaretle(o.x, o.z);
    if (o.k === 'fuze') { c.dusmanFuze.sira.push(...[0, 1, 2].map((i) => ({ t: 1.2 + i * 2, h: p.clone(), biz: true, kas: o.u === 'kasraq', kor: o.u === 'korhartu' }))); ses.siren?.(p, 7); }
    else if (o.k === 'ucak' && o.u === 'volkarya') { c.maresal.yakit = 100; c.maresal._jetKaldir(0, p); } else if (o.k === 'ucak') { if (c.havaDestegi.ucus.hazir) this.m._cagirAsil('ucak', p, [p]); } else if (!c.havaDestegi.aktif) this.m._cagirAsil('helikopter', p, [p]);
  }
  sil() { for (const id of [...this.L.keys()]) this.bitti(id); this.dis.length = 0; }
}

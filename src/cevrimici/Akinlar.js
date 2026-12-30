/* ============================================================
   Akinlar.js — GÖKTEN GELEN

   Ülkeler birbirine kendiliğinden hava araçları yollar. Yol
   sunucuyla aynı formülden çizilir (Veri.havaYeri); vuruşu
   sunucuya bildirir, düşüşü oradan öğrenir.
   ============================================================ */
import * as THREE from 'three';
import { el, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { insansizYap } from '../entities/InsansizModel.js';
import { dusmanJetiYap, dusmanHelikopteriYap } from '../entities/HavaAraclari.js';
import { fuzeGrubu } from '../entities/FuzeModel.js';
import { HAVA, ULKELER, havaYeri, havaVurus } from './Veri.mjs';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = {}, B = {}, HAVUZ = new Map();
export class Akinlar {
  constructor(m) { this.m = m; this.H = []; this.a = null; this.isaret = el('div', { id: 'cv-hedefler', 'aria-hidden': 'true' }); document.body.append(this.isaret); this.v = V(); }
  _model(tur) { const L = HAVUZ.get(tur) ?? []; HAVUZ.set(tur, L); let q = L.pop(); if (!q) { let g, rotor = null; if (tur === 'cerad' || tur === 'baz') g = insansizYap(tur); else if (tur === 'ucak') g = dusmanJetiYap().grup; else if (tur === 'heli') { const h = dusmanHelikopteriYap(); g = h.grup; rotor = h.rotor; for (const r of rotor) if (r.userData.disk) r.userData.disk.visible = true; } else { g = new THREE.Group(); const f = fuzeGrubu('zelzele'); f.scale.setScalar(0.8); f.rotation.x = Math.PI / 2; g.add(f); } const k = new THREE.Group(); k.add(g); k.rotation.order = 'YXZ'; if (tur === 'ucak' || tur === 'heli') g.rotation.y = Math.PI / 2; k.traverse((n) => { n.castShadow = false; }); q = { k, rotor, tur }; } this.m.D.kok.add(q.k); q.k.visible = true; q.k.rotation.set(0, 0, 0); return q; }
  _geri(h) { h.sus?.(); h.sus = null; h.md.k.removeFromParent(); HAVUZ.get(h.tur).push(h.md); }
  basla(a) {
    this.sil(); this.a = a; this.t0 = performance.now() - (a.gecen ?? 0); const T = HAVA[a.tur]; for (let i = 0; i < a.n; i++) { const md = this._model(a.tur), h = { cvAkin: true, i, tur: a.tur, md, nesne: md.k, p: md.k.position, havada: true, canli: true, can: 1, enCan: 1, T: { tur: 'hava' }, hiz: V(), ad: T.ad, hasarAl: (d, s) => { if (!h.canli) return { oldurdu: false }; const sl = typeof s === 'string' && s !== 'ucaksavar' && s !== 'fuze' ? s : d >= 200 ? 'fuze' : 'ucaksavar'; this.m.hat.yolla('hava', { id: a.id, i, s: sl }); this._kiv(h); return { oldurdu: false }; } }; this.H.push(h); }
    const biz = a.kime === this.m.sen.ulke, o = this.m.c.oyuncu.konum; if (biz && o.y > -30) ses.siren?.(V(ULKELER[a.kime].merkez[0], 8, ULKELER[a.kime].merkez[1]), 9); else if (biz) ses.siren?.(null, 4); if (biz) this.m.ui.duyuru(`${ULKELER[a.kimden].ad} saldırıyor: ${T.ad.toLocaleLowerCase('tr')}${a.n > 1 ? `, ${a.n} tane` : ''}`, 'tehlike');
  }
  _kiv(h) { for (let i = 0; i < 3; i++) this.m.c.balistik.parcacikEkle({ konum: h.p.clone(), hiz: V(isaretliRastgele(7), isaretliRastgele(7), isaretliRastgele(7)), renk: new THREE.Color(0xffd080), boyut: 0.5, sure: 0.3, yercekimi: 0.6, surukleme: 1 }); }
  dustu(o) { const h = this.H.find((q) => q.i === o.i); if (!h || this.a?.id !== o.id) return; h.canli = h.havada = false; this.m.c.patlama.patlat(h.p.clone(), h.tur === 'cerad' ? 5 : 8, { hava: true }); if (h.tur === 'cerad' || h.tur === 'fuze') { this._cikar(h); return; } h.dus = { v: h.hiz.clone(), t: 0, d: isaretliRastgele(2.4) }; if (o.kim === this.m.sen.id) this.m.c.hud.isabetIsareti(true, false); }
  _cikar(h) { const i = this.H.indexOf(h); if (i >= 0) this.H.splice(i, 1); this._geri(h); }
  bitti(id) { if (this.a?.id !== id) return; this.a = null; for (const h of [...this.H]) if (!h.dus) this._cikar(h); this.m.ui.akin(null); this._isaretle([]); }
  sil() { this.a = null; for (const h of [...this.H]) this._cikar(h); this.m.ui.akin(null); this._isaretle([]); }
  guncelle(dt) {
    const a = this.a; if (!this.H.length) return; const sn = (performance.now() - this.t0) / 1000, u = a ? sn / a.sure : 1, kam = this.m.c.motor.kamera, G = []; for (const h of [...this.H]) {
      const k = h.md.k; if (h.dus) { const q = h.dus; q.t += dt; q.v.y -= 9 * dt; k.position.addScaledVector(q.v, dt); k.rotation.z += q.d * dt; k.rotation.x += 0.5 * dt; if ((q.s = (q.s ?? 0) - dt) <= 0) { q.s = 0.07; this.m.c.patlama.yanma(k.position.x, k.position.y, k.position.z, 1.7, true); } if (k.position.y < this.m.D.arazi.yukseklik(Math.max(-1540, Math.min(300, k.position.x)), Math.max(-1520, Math.min(540, k.position.z))) || q.t > 14) { this.m.c.patlama.patlat(k.position.clone(), 8, {}); this._cikar(h); } continue; } if (!a) continue;
      havaYeri(a, h.i, u, A); havaYeri(a, h.i, u + 0.006, B); k.position.set(A.x, A.y, A.z); const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, L = Math.hypot(dx, dz), v = 1 / (0.006 * a.sure); h.hiz.set(dx * v, dy * v, dz * v); if (L > 1e-4) { const y = Math.atan2(dx, dz), f = Math.atan2(Math.sin(y - (h.yaw ?? y)), Math.cos(y - (h.yaw ?? y))); h.yaw = (h.yaw ?? y) + f * Math.min(1, dt * 5); k.rotation.set(h.tur === 'heli' ? 0.12 : -Math.atan2(dy, L), h.yaw, h.tur === 'heli' ? 0 : Math.max(-0.7, Math.min(0.7, -f * 2.4))); } h.canli = h.havada = u < 1; if (h.md.rotor) { h.md.rotor[0].rotation.y += dt * 32; h.md.rotor[1].rotation.y -= dt * 32; }
      if (u >= havaVurus(h.tur) && (h.tur === 'cerad' || h.tur === 'fuze')) { this._cikar(h); continue; } const m = k.position.distanceTo(kam.position); if (!h.sus && m < 420) h.sus = h.tur === 'heli' ? ses.helikopter?.(k.position) : ses.jet?.(k.position, { kalin: { cerad: 0.5, baz: 0.6, ucak: 1, fuze: 1.2 }[h.tur] }); if (typeof h.sus !== 'function') h.sus = null; else if (h.tur !== 'heli' && (h.st = (h.st ?? 0) + 1) % 5 === 0) try { h.sus(k.position, 1); } catch { h.sus = null; }
      if (h.tur === 'fuze' && (h.dm = (h.dm ?? 0) - dt) <= 0) { h.dm = 0.05; this.m.c.patlama.yanma(k.position.x, k.position.y, k.position.z, 1.1, true); } if (a.kimden !== this.m.sen.ulke && m < 520) G.push(h);
    }
    this._isaretle(G); if ((this._yt = (this._yt ?? 0) - dt) <= 0 && a) { this._yt = 0.25; const kal = Math.max(0, Math.ceil(a.sure * havaVurus(a.tur) - sn)), n = this.H.filter((h) => h.canli).length; if (!n) this.m.ui.akin(null); else this.m.ui.akin(`${ULKELER[a.kime].ad} hedefte: ${HAVA[a.tur].ad} ×${n}`, kal ? `${kal} sn` : 'Üstünde', a.kimden === this.m.sen.ulke); }
  }
  _isaretle(L) { const I = this.isaret, W = innerWidth, H = innerHeight, kam = this.m.c.motor.kamera, u = this.m.c.oyuncu.konum.y < -30; let n = 0; if (!u) for (const h of L) { this.v.copy(h.p).project(kam); if (this.v.z > 1 || Math.abs(this.v.x) > 1 || Math.abs(this.v.y) > 1) continue; let e = I.children[n]; if (!e) I.append(e = el('i', {}, el('b'))); n++; e.style.display = ''; e.style.transform = `translate3d(${((this.v.x + 1) / 2 * W).toFixed(0)}px,${((1 - this.v.y) / 2 * H).toFixed(0)}px,0) translate(-50%,-50%)`; const m = Math.round(h.p.distanceTo(kam.position)) + ' m'; if (e.firstChild.textContent !== m) e.firstChild.textContent = m; } for (let i = n; i < I.children.length; i++) I.children[i].style.display = 'none'; }
}

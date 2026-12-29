/* ============================================================
   Roketatar.js — OMUZDAN ATILAN ROKETLER

   RPG-7   düz gider, uzaklaştıkça hafif düşer.
   SAPAN   nişan alınca önündeki aracı ya da uçağı kilitler;
           füze yükselir, zırhlıya tepeden iner, uçağı kovalar.
           Kilit yoksa düz gider.
   Arkadan çıkan alev ve toz, duman izi, isabet burada.
   ============================================================ */
import * as THREE from 'three';
import { kistir, isaretliRastgele, rastgele, el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { roketGovde } from '../weapons/RoketModel.js';
import { RoketIzi } from './RoketIzi.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), PI = Math.PI, KILIT = 1.25, ACI = 0.085, UZAK = 720;
const T = { rpg7: { ilk: 105, hiz: 240, ivme: 420, dus: 2.4, omur: 4.6, R: 6.8, h: 320, tank: 950, arac: 3000, hava: 900, yikim: 980, ad: 'RPG-7' }, sapan: { ilk: 26, hiz: 205, ivme: 150, dus: 0, omur: 12, R: 6.2, h: 300, tank: 2600, arac: 4000, hava: 5000, yikim: 1250, ad: 'Sapan' } };

export class Roketatar {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.L = []; this.havuz = { rpg7: [], sapan: [] }; this.kilit = null; this.kt = 0; this._bip = 0; this.iz = new RoketIzi(cephe.motor.sahne, cephe.dunya); this.bosL = []; }
  sifirla() { for (const r of this.L) this._birak(r); this.iz.temizle(); for (const b of this.bosL) b.g.removeFromParent(); this.bosL.length = 0; this.L.length = 0; this._kilitBirak(); }
  /** Oyuna girerken bir kez çizilsin, ilk atışta takılmasın. */
  onKur() { for (const t of ['rpg7', 'sapan']) { const m = this._al(t); m.g.visible = false; this.havuz[t].push(m); } }
  _al(t) { let m = this.havuz[t].pop(); if (!m) { m = roketGovde(t, { ucan: true }); m.g.traverse((n) => { n.frustumCulled = false; }); this.D.kok.add(m.g); } m.g.visible = true; return m; }
  _birak(r) { this.iz.kapat(r.izi); r.izi = null; r.m.g.visible = false; this.havuz[r.tur].push(r.m); }

  /* ---------------- nişan ve kilit ---------------- */
  hedefler() {
    const c = this.c, M = c.maresal, L = []; for (const a of c.filo.liste) if (a.volk && a.canli && !a.ters) L.push({ a, p: a.p, y: a.T.tur === 'tank' ? 1.3 : 1.0, ad: a.T.ad ?? 'Araç', kara: true });
    for (const a of M?.jetler ?? []) if (a.canli && a.havada) L.push({ a, p: a.p, y: 0, ad: 'Uçak', b: 9 }); for (const a of M?.heliler ?? []) if (a.canli && a.havada) L.push({ a, p: a.p, y: 0, ad: 'Helikopter', b: 6 }); return L;
  }
  _kilitBirak() { if (this.kilit || this.aday) { this.kilit = this.aday = null; this.kt = 0; } if (this.kutu) this.kutu.style.display = 'none'; }
  _kilitle(dt) {
    const s = this.c.tecizhat?.aktif, o = this.c.oyuncu, kam = this.c.motor.kamera; if (s?.anahtar !== 'sapan' || !(s.nisanOrani > 0.5) || !(s.sarjordaki > 0) || s.sarjorDegistiriyor || this.c.filo.binili) return this._kilitBirak();
    let en = null, eb = ACI; for (const h of this.hedefler()) { A.copy(h.p); A.y += h.y; const u = B.copy(A).sub(kam.position).length(); if (u > UZAK || u < 12) continue; const q = B.divideScalar(u).angleTo(o.ileriVektor) * (this.aday?.a === h.a ? 0.6 : 1); if (q < eb) { eb = q; en = h; } }
    if (en && (this._gs = (this._gs ?? 0) - dt) <= 0) { this._gs = 0.2; A.copy(en.p); A.y += en.y + 0.6; this._gor = !en.kara || this.D.gorusAcikMi(kam.position, A); } if (en && !this._gor) en = null;
    if (!en) return this._kilitBirak(); if (en.a !== this.aday?.a) { this.kt = 0; this.kilit = null; } this.aday = en; this.kt += dt; const tam = this.kt >= KILIT; if (tam && !this.kilit) ses.arayuz('sec'); this.kilit = tam ? en : null;
    if ((this._bip -= dt) <= 0) { this._bip = tam ? 0.16 : 0.42 - this.kt * 0.18; ses.arayuz('gez'); } this._kutuCiz(en, kam, tam);
  }
  _kutuCiz(h, kam, tam) {
    const k = this.kutu ??= (() => { const q = el('div', { class: 'rk-kutu' }, el('i'), el('i'), el('i'), el('i'), el('span')); (document.querySelector('#hud') ?? document.body).append(q); return q; })(); A.copy(h.p); A.y += h.y; const u = A.distanceTo(kam.position), on = B.copy(A).sub(kam.position).dot(this.c.oyuncu.ileriVektor) > 0; A.project(kam); if (!on) { k.style.display = 'none'; return; }
    const b = kistir((h.kara ? 6.5 : h.b * 1.7) / u / Math.tan(kam.fov * PI / 360) * innerHeight * 0.5, 34, innerHeight * 0.6) * (1 + (1 - Math.min(1, this.kt / KILIT)) * 0.7); k.style.cssText = `display:block;left:${((A.x + 1) * 50).toFixed(2)}%;top:${((1 - A.y) * 50).toFixed(2)}%;width:${b.toFixed(0)}px;height:${b.toFixed(0)}px`; k.classList.toggle('tam', tam); const m = tam ? `KİLİTLİ, ${Math.round(u)} m` : h.ad; if (this._km !== m) k.lastChild.textContent = this._km = m;
  }

  /* ---------------- atış ---------------- */
  at(silah, p0, y) {
    const c = this.c, t = silah.anahtar, a = T[t], o = c.oyuncu, m = this._al(t), p = V().copy(p0).addScaledVector(o.ileriVektor, 0.9).addScaledVector(o.sagVektor, 0.13); p.y -= 0.05;
    /* namlu nişan çizgisinin yanında: roket yolda ortaya döner */ const uc = V().copy(p0).addScaledVector(y, 140), h = uc.sub(p).normalize(); const r = { tur: t, T: a, m, p, v: h.multiplyScalar(a.ilk), t: 0, iz: 0, hedef: t === 'sapan' && this.kilit ? this.kilit : null, tepe: false, ben: true, don: 0 }; if (r.hedef) { r.d0 = r.hedef.p.distanceTo(p); r.v.y += r.hedef.kara ? 7 : 3; }
    r.izi = this.iz.ac(t === 'rpg7' ? 0.62 : 0.85); m.kanatAc(0); m.alev.visible = false; this.L.push(r); m.g.position.copy(p); this._yonel(r); c._benAttim = c.zaman; c.patlama.namlu(p.clone().addScaledVector(y, 0.5), y.clone(), t === 'rpg7' ? 0.22 : 0.15); silah.kovanDustu = () => this._bosKovan(silah); this._arkaAlev(o, y); o.sarsintiEkle(0.38); if (this.kilit) this._kilitBirak(); return r;
  }
  _arkaAlev(o, y) {
    const c = this.c, g = c.motor.kamera.position, a = A.copy(y).negate(), p = V().copy(g).addScaledVector(a, 0.9).addScaledVector(o.sagVektor, 0.16), yer = this.D.zemin(p.x, p.y, p.z); c.patlama.namlu(p.clone().addScaledVector(a, 0.3), a.clone(), 0.5);
    for (let i = 0; i < 9; i++) { const u = 0.6 + i * 0.55, s = 0.25 + u * 0.24; c.patlama.toz(p.x + a.x * u + isaretliRastgele(s), Math.max(yer + 0.15, p.y + a.y * u + isaretliRastgele(s * 0.5)), p.z + a.z * u + isaretliRastgele(s), 1.5 + i * 0.28, i < 4 ? 'beton' : 'toprak', { sure: rastgele(1.6, 2.8), hx: a.x * (9 - i * 0.6), hz: a.z * (9 - i * 0.6), hy: 0.5, t: 0.42 }); }
    /* arkasında duran yanar */ for (const s of c.birlik?.askerler ?? []) if (s.canli && !s.siginakIzni) { const u = B.copy(s.konum).sub(p); u.y = 0; const d = u.length(); if (d < 3.2 && d > 0.2 && u.divideScalar(d).dot(a) > 0.86) s._vuran?.(26 * (1.2 - d / 3.2), p, 'patlama'); }
  }
  _yonel(r) { const g = r.m.g; g.lookAt(B.copy(g.position).add(r.v)); g.rotateY(-PI / 2); g.rotateX(r.don); }

  guncelle(dt) {
    this._kilitle(dt); this.iz.guncelle(dt); if (this.bosL.length) this._bosDus(dt); { const s = this.c.tecizhat?.aktif; if (s?.anahtar === 'sapan') { s.kilitDurum = this.kilit ? 'kilit' : this.aday ? 'ariyor' : 'hazir'; s.kilitOran = kistir(this.kt / KILIT, 0, 1); } } for (let i = this.L.length - 1; i >= 0; i--) { const r = this.L[i]; if (!this._uc(r, dt)) continue; this.L.splice(i, 1); this._birak(r); }
  }
  /** @returns {boolean} bitti mi */
  _uc(r, dt) {
    const a = r.T, c = this.c; r.t += dt; r.don += dt * (r.tur === 'rpg7' ? 13 : 1.4); const itki = r.t > (r.tur === 'sapan' ? 0.24 : 0.05); let v = r.v.length(); if (itki) v = Math.min(a.hiz, v + a.ivme * dt); else r.v.y -= 5 * dt; const y = r.v.normalize(); if (r.hedef && itki) this._gudum(r, y, dt); r.v.multiplyScalar(v); if (!r.hedef) r.v.y -= a.dus * dt * (r.tur === 'sapan' ? 2.5 : 1);
    /* kanatlar yayla açılır, ucunda bir kere yaylanır */ const kt = kistir((r.t - 0.025) / 0.075, 0, 1); if (r.kt !== 1 || kt < 1) { r.m.kanatAc(kt < 1 ? kt * kt : 1 + Math.sin((r.t - 0.1) * 90) * Math.exp(-(r.t - 0.1) * 40) * 0.08); if (r.t > 0.25) { r.kt = 1; r.m.kanatAc(1); } }
    const al = r.m.alev; al.visible = itki; if (itki) { if (!r.yan) { r.yan = true; ses.isabet?.('metal', r.p); c.patlama.namlu(r.p.clone(), r.v.clone().normalize().negate(), 0.28); } const gz = kistir((r.t - (r.tur === 'sapan' ? 0.24 : 0.05)) / 0.12, 0, 1); al.userData.ayar?.(1, gz * (0.75 + Math.random() * 0.25)); }
    const u = r.v.length() * dt, yon = A.copy(r.v).normalize().clone(); let vur = null; const H = r.hedef; if (H && !H.kara && H.p.distanceTo(r.p) < u + 5) vur = { nokta: H.p.clone(), hava: H.a };
    if (!vur) { for (const h of this.hedefler()) if (!h.kara) { const q = B.copy(h.p).sub(r.p), k = kistir(q.dot(yon), 0, u); if (q.addScaledVector(yon, -k).length() < h.b * 0.55) { vur = { nokta: h.p.clone(), hava: h.a }; break; } } }
    if (!vur) { vur = c.filo._isin(r.p, yon, u + 0.4, null); if (vur?.arac && vur.arac === c.filo.binili) vur = null; }
    { const q = c.balistik.isin; q.set(r.p, yon); q.far = vur ? vur.u ?? u + 0.4 : u + 0.4; const h = q.intersectObjects(this.D.isinHedefleri, false)[0]; if (h && !(vur?.hava)) vur = { nokta: h.point.clone(), normal: h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null }; }
    if (!vur) for (const d of c.dalgalar.aktifDusmanlar) if (d.canli) { const q = B.set(d.konum.x, d.konum.y + 0.95, d.konum.z).sub(r.p), k = kistir(q.dot(yon), 0, u); if (Math.abs(q.y - yon.y * k) < 1 && Math.hypot(q.x - yon.x * k, q.z - yon.z * k) < 0.5) { vur = { nokta: r.p.clone().addScaledVector(yon, k) }; break; } }
    if (!vur) { r.p.addScaledVector(r.v, dt); const yy = this.D.zemin(r.p.x, r.p.y + 0.5, r.p.z); if (r.p.y <= yy + 0.05) vur = { nokta: V(r.p.x, yy, r.p.z) }; }
    if (!vur) { const g = r.m.g; g.position.copy(r.p); this._yonel(r); if (itki) this._duman(r, dt); if (r.t < a.omur) return false; vur = { nokta: r.p.clone(), bos: true }; }
    this._patla(r, vur); return true;
  }
  /** Kara hedefi: önce yüksel, üstüne gelince dal. Hava hedefi: gideceği yere dön. */
  _gudum(r, y, dt) {
    const h = r.hedef, a = h.a; if (a.canli === false || a.can <= 0) { r.hedef = null; return; } const hz = r.hz ??= V(), sp = r.sp ??= h.p.clone(); if (dt > 0) hz.lerp(B.copy(h.p).sub(sp).divideScalar(dt), Math.min(1, dt * 6)); sp.copy(h.p); const m = V().copy(h.p); m.y += h.y; const d = Math.hypot(m.x - r.p.x, m.z - r.p.z), v = 150; m.addScaledVector(hz, kistir(d / v, 0, 1.4));
    if (h.kara && !r.dal) { const yuk = kistir(r.d0 * 0.42, 14, 95); if (d < yuk * 0.95 + 8 || r.d0 < 45) r.dal = true; else m.y += yuk * 1.05; } m.sub(r.p); const u = m.length(); m.divideScalar(u || 1); const q = y.angleTo(m), en = (r.t < 0.5 ? 1.5 : r.dal || !h.kara ? 4.6 : 2.6) * dt * (u < 60 ? 2.2 : 1); if (q > 1e-4) y.lerp(m, Math.min(1, en / q)).normalize();
  }
  _duman(r) { if (!r.izi) return; const y = A.copy(r.v).normalize(); this.iz.nokta(r.izi, B.copy(r.p).addScaledVector(y, r.m.lule), y); }
  /** Boş kovan omuzdan yere düşer, bir süre yatar. */
  _bosKovan(silah) {
    const k = this.c.motor.kamera, y = silah.model.hareketli.yuk, g = new THREE.Group(); for (const n of y.children) { const q = n.clone(); q.visible = true; q.frustumCulled = true; q.raycast = () => {}; g.add(q); } g.quaternion.copy(k.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), PI / 2)); g.position.copy(k.position).add(V(-0.05, -0.30, -0.35).applyQuaternion(k.quaternion)); this.c.motor.sahne.add(g); this.bosL.push({ g, v: V(-0.9, 0.3, -0.7).applyQuaternion(k.quaternion), w: rastgele(1.2, 2.4), t: 0 }); while (this.bosL.length > 4) this.bosL.shift().g.removeFromParent();
  }
  _bosDus(dt) { for (const b of this.bosL) { if (b.yat) continue; b.t += dt; b.v.y -= 9.8 * dt; b.g.position.addScaledVector(b.v, dt); if (!b.vur) b.g.rotateZ(b.w * dt); const z = this.D.zemin(b.g.position.x, b.g.position.y + 0.4, b.g.position.z), e = A.set(1, 0, 0).applyQuaternion(b.g.quaternion), pay = 0.085 + Math.abs(e.y) * 0.42; if (b.g.position.y < z + pay) { b.g.position.y = z + pay; if (!b.vur) { b.vur = true; ses.isabet?.('metal', b.g.position); } b.v.y = Math.abs(b.v.y) * 0.18; b.v.x *= 0.8; b.v.z *= 0.8; } if (b.vur) { const d = b._d ??= new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(-e.z, e.x)); b.g.quaternion.slerp(d, 1 - Math.exp(-9 * dt)); if (b.t > 2.4 && Math.abs(e.y) < 0.01) { b.yat = true; } } } }
  _patla(r, v) {
    const c = this.c, a = r.T, p = v.nokta; c._benAttim = c.zaman; if (v.hava) { c.havaDestegi._patlamaEfekti(p, 8, { hava: true, zemin: 'metal' }); v.hava.hasarAl(a.hava); c.hud.isabetIsareti(v.hava.can <= 0, false); return; } if (v.bos) { c.havaDestegi._patlamaEfekti(p, 4, { hava: true }); return; }
    if (v.arac) { const q = v.arac, once = q.canli, kayit = q.volk; q.hasarAl(q.T.tur === 'tank' ? a.tank : a.arac, 'top'); if (once && !q.canli && kayit) { c.filo._sayildi?.(q, null); c.hud.isabetIsareti(true, false); } else if (once) c.hud.isabetIsareti(false, false); }
    if (v.normal) p.addScaledVector(v.normal, 0.12); c.agir.patla(p, a.R, a.h, a.ad, true, { zemin: v.arac ? 'metal' : 'toprak', yikim: a.yikim }); for (const q of c.filo.liste) if (q !== v.arac && q.canli) { const u = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (u < a.R * 0.7 && Math.abs(q.p.y - p.y) < 4) q.hasarAl((q.T.tur === 'tank' ? 60 : 260) * (1.2 - u / a.R), 'patlama'); }
  }
}

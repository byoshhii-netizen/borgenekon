/* ============================================================
   Arac.js — TEK BİR ARAÇ

   Sürüş, zemine oturma, çarpma, silah, hasar. Kimin sürdüğünü
   bilmez: `kum` (kumanda) alanını oyuncu da, asker şoför de,
   karşı tarafın mürettebatı da doldurur.

   Yön: yaw arttıkça burun +X'e döner. Burun +Z'ye baktığında
   sol taraf +X'tir.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ARACLAR, aracKur, paletCiz } from './AracModel.js';
import { kokpitGuncelle } from './Kokpit.js';
import { koltuklariCiz } from './OturanEr.js';
import { surusAdim, surusCarpti } from './Surus.js';
import { tekAg } from '../core/Birlestir.js';
import { aracYuzeyi, YAGIS } from './Camur.js';
import { yapiMalzemeleri } from '../world/YapiMalzeme.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), T1 = V(), T2 = V(), T3 = V();
const yumus = (a, b, h, dt) => a + (b - a) * (1 - Math.exp(-h * dt));

export class Arac {
  constructor(filo, tip, { volk = false, no = '07', x, z, yaw = 0, renk = null, id = null, plaka = null, yuk = null, ulke = null } = {}) {
    this.ulke = ulke; this.f = filo; this.D = filo.D; this.tip = tip; this.T = ARACLAR[tip]; this.volk = volk; this.no = no; this.id = id; this.renk = renk; this.plaka = plaka; this.yuk = yuk; this.m = aracKur(tip, { volk, no, renk, plaka, yuk, ulke }); this.nesne = this.m.kok; this.ad = volk ? this.T.volkAd : this.T.ad;
    this.p = V(x, 0, z); this.yaw = yaw; this.v = 0; this.donus = 0; this.egim = 0; this.yatis = 0; this.sars = 0; this.can = this.enCan = this.T.can; this.canli = true; this.havada = true; this.yok = false;
    this.kum = { gaz: 0, don: 0, el: false }; this.kuleYaw = 0; this.namluEgim = 0; this.hedefYaw = null; this.hedefEgim = 0; this.dolum = 0; this.mermi = 30; this.mgBekle = 0; this.dorseYaw = yaw; this.koltuk = { surucu: null, yolcu: null, arka: [] }; this.durus = 0; this.yanma = 0; this.kare = (Math.random() * 6) | 0;
    this.nesne.rotation.order = 'YXZ'; this.D.kok.add(this.nesne); this.D.motor?.golge?.hareketli.add(this.nesne); this.nesne.userData.hava = this; this.nesne.traverse((n) => { if (n.isMesh) { n.userData.hava = this; n.userData.yuzey = 'metal'; } }); this._boya(); this._zemin(1, true); this._yaz();
  }
  get konum() { return this.p; }
  get ileri() { return T1.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  /** Araç uzayındaki noktayı dünyaya çevirir. */
  dunya(x, y, z, o = V()) { return this.m.sal.localToWorld(o.set(x, y, z)); }
  get dolu() { return (this.koltuk.surucu ? 1 : 0) + (this.koltuk.yolcu ? 1 : 0) + this.koltuk.arka.length; }

  /* ---------------- zemin ---------------- */
  _h(x, z) { const y = this.D.zemin(x, this.p.y + 1.4, z); return this._tir?.length ? Math.max(y, this.f.ezme.kot(this, x, z)) : y; }
  /** Aracın kendi boyası: çamuru kendine, gölgelendiricisi hepsiyle ortak. */
  _boya() { const ana = yapiMalzemeleri().yuzey, m = this.boya = aracYuzeyi(rastgele(0.12, 0.42)); this.kirU = m.userData.camur; const kab = new Set(); this.m.kokpit?.traverse((n) => kab.add(n)); this.nesne.traverse((n) => { if (n.isMesh && n.material === ana && !kab.has(n)) n.material = m; }); }
  /** Dört tekerin yere değdiği yer: ön ve arka dingil, iz genişliği. */
  get izler() {
    if (this._iz) return this._iz; const T = this.T, K = this.m.tekerler.filter((t) => t.n.parent === this.m.sal); if (T.tur === 'tank' || K.length < 4) return (this._iz = { on: T.d * 0.33, ar: -T.d * 0.33, x: T.tur === 'tank' ? 1.42 : T.g * 0.4, K: [] });
    return (this._iz = { on: Math.max(...K.map((t) => t.z)), ar: Math.min(...K.map((t) => t.z)), x: Math.max(...K.map((t) => Math.abs(t.x))), K });
  }
  /** Gövde, dört tekerin bastığı yere göre yatar; her teker kendi çukuruna iner. */
  _zemin(dt, hemen = false) {
    const I = this.izler, s = Math.sin(this.yaw), c = Math.cos(this.yaw), { x, z } = this.p; if (hemen) this.p.y = this.D.arazi.yukseklik(x, z); const h = (u, v) => this._h(x + c * u + s * v, z - s * u + c * v);
    const a = h(I.x, I.on), b = h(-I.x, I.on), d = h(I.x, I.ar), g = h(-I.x, I.ar), L = I.on - I.ar, on = (a + b) / 2, ar = (d + g) / 2, e = Math.atan2(on - ar, L), q = Math.atan2((a + d) / 2 - (b + g) / 2, 2 * I.x), orta = h(0, (I.on + I.ar) / 2), y = Math.max(ar + (on - ar) * (0 - I.ar) / L, orta - 0.32);
    if (hemen) { this.p.y = y; this.egim = e; this.yatis = q; return; }
    /* yaylanma: gaza basınca burun kalkar, dönüşte dışa yatar */ const iv = kistir((this.v - (this._ov ?? this.v)) / Math.max(dt, 0.004), -9, 9), tk = this.T.tur === 'tank' ? 0.4 : 1; this._ov = this.v; this._iv = yumus(this._iv ?? 0, iv, 7, dt); const ye = this._iv * 0.0062 * tk, yy = kistir(this.v * (this.T.tur === 'tank' ? this.donus : this.v * Math.tan(this.donus) / this.T.ding), -8, 8) * 0.0075 * tk;
    this.p.y = Math.abs(y - this.p.y) > 2.5 ? y : yumus(this.p.y, y, 15, dt); this.egim = yumus(this.egim, kistir(e, -0.7, 0.7) + ye, 10, dt); this.yatis = yumus(this.yatis, kistir(q, -0.5, 0.5) + yy, 10, dt);
    if (I.K.length && (this.f.binili === this || this.f.uzaklik(this.p) < 80)) for (const t of I.K) { const hz = h(t.x, t.z) - (this.p.y + Math.tan(this.egim) * t.z + Math.tan(this.yatis) * t.x); t.k = yumus(t.k ?? 0, kistir(hz, -0.15, 0.13), 22, dt); }
  }
  /** Tekerin kopardığı çamur, yerde kalan iz, gövdeye bulaşan. */
  _camur(dt, uzak, yama) {
    const C = this.f.camur, I = this.izler, D = this.D.camur; if (!C || !D || uzak > 110) return; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), hz = Math.abs(this.v), tank = this.T.tur === 'tank', pat = this.kum.gaz && hz < 5 ? Math.abs(this.kum.gaz) * (1 - hz / 5) : 0, en = tank ? 0.27 : (I.K[0]?.g ?? 0.24) * 0.5; if (hz < 0.3 && pat < 0.05) return;
    let top = 0; for (const [z, no] of [[I.ar, 0], [I.on, 1]]) for (const u of [-I.x, I.x]) {
      const x = this.p.x + c * u + s * z, zz = this.p.z - s * u + c * z, w = D.islaklik(x, zz), bol = w || (yama > 1 ? 0.12 : 0); top = Math.max(top, bol); const y = this.D.zemin(x, this.p.y + 1.2, zz); if (bol > 0.05 && uzak < 75 && !(no && !tank && hz < 4)) C.sacma.sac(T2.set(x, y, zz), s, c, this.v || this.kum.gaz, bol * (no ? 0.45 : 1) * Math.min(1, dt * 60), pat);
      if (w) this._bulas = 26; const kal = Math.max(0, this._bulas ?? 0) / 26, iz = w ? 0.35 : yama > 1 ? 0.55 : kal * 0.5; if (no === 0 || tank === false && Math.abs(this.donus) > 0.12) C.iz.bas(this._ank?.[no * 2 + (u > 0 ? 1 : 0)] ?? (this._ank = [{}, {}, {}, {}])[no * 2 + (u > 0 ? 1 : 0)], x, y, zz, c, -s, en, iz);
    }
    this._bulas = Math.max(0, (this._bulas ?? 0) - hz * dt); const U = this.kirU.uCam; U.value = kistir(U.value + top * hz * dt * 0.0055 - (top ? 0 : hz * dt * 0.0004) - YAGIS.value * dt * 0.004, 0.08, 1);
  }

  /* ---------------- sürüş ---------------- */
  guncelle(dt) {
    if (this.yok) return; if (this._tek && !this.canli) this._uyut(false); if (this.fz?.u > 0) { this.kum.gaz = 0; this.kum.el = true; this.v = 0; } this.kare++; const T = this.T, k = this.kum, tank = T.tur === 'tank'; if (!this.canli) { this._enkaz(dt); return; }
    this._kdt = dt; if (this.ters) { this._tersGuncelle(dt); return; }
    const uzak = this.f.uzaklik(this.p), uyku = !k.gaz && !k.don && Math.abs(this.v) < 0.05; this.durus = uyku ? this.durus + dt : 0;
    const yakinda = uzak < 110 || this.f.binili === this; if (yakinda && this.durus > 0.6 && this.sd?.p0 && this.sd.v.lengthSq() + this.sd.w.lengthSq() > 0.02) this.durus = 0.5;
    if (!(this.durus > 0.6 && !this.f.acil)) {
      const yama = this.f.yol?.c?.[this.f.yol.goz(this.p.x, this.p.z)] ?? 2, zem = tank ? (yama <= 1 ? 1 : 0.86) : yama <= 1 ? 1 : 0.72; if (yakinda) this._dinamik(dt, zem, uzak); else { if (this.sd) this.sd.p0 = null; const tir = kistir(1 - Math.sign(k.gaz || this.v) * this.egim / T.tirman, 0.0, 1.25), h = k.gaz > 0 ? k.gaz * T.hiz * zem * tir : k.gaz * T.geri * tir, ters = h * this.v < 0 || !k.gaz;
      const iv = (k.el ? T.ivme * 3.4 : ters ? T.ivme * (k.gaz ? 2.6 : 0.9) : T.ivme * (1.15 - 0.6 * Math.abs(this.v) / T.hiz)) * dt; this.v += kistir((k.el ? 0 : h) - this.v, -iv, iv); if (Math.abs(this.egim) > T.tirman) this.v -= Math.sin(this.egim) * 9 * dt;
      if (tank) { this.donus = yumus(this.donus, k.don * T.don * (1 - 0.35 * Math.min(1, Math.abs(this.v) / T.hiz)), 5, dt); this.yaw += this.donus * dt; }
      else { this.donus = yumus(this.donus, k.don * T.don * (1 - 0.62 * Math.min(1, Math.abs(this.v) / T.hiz)), 5.5, dt); this.yaw += this.v * Math.tan(this.donus) / T.ding * dt; }
      const i = this.ileri, ox = this.p.x, oz = this.p.z; this.p.x += i.x * this.v * dt; this.p.z += i.z * this.v * dt; this._carp(dt, ox, oz); this.D.oyuncuSiniriUygula?.(this.p); if (uzak < 260 || this.kare % 3 === 0) this._zemin(uzak < 260 ? dt : dt * 3); }
      const i = this.ileri; this._camur(dt, uzak, yama); if (this.m.dorse) this._dorse(dt); if (Math.abs(this.v) > 0.35) this.f.ez(this); if (uzak < 170 && Math.abs(this.v) > 4 && yama > 1 && (this._toz = (this._toz ?? 0) - dt * Math.abs(this.v)) <= 0) { this._toz = 5; for (const s of [-1, 1]) { const n = this.dunya(s * T.g * 0.4, 0.15, -T.d * 0.42, T2); this.f.c.patlama.toz(n.x, n.y, n.z, tank ? 3.2 : 2.2, 'toprak', { sure: 1.7, hx: -i.x * 1.2, hz: -i.z * 1.2, hy: 0.5, t: 0.34 }); } }
    } else if (k.el) this.v = 0;
    if (this._tek || this.durus > 4) this._uyut(this.durus > 4 && this.f.binili !== this && !this.koltuk.surucu && !this.koltuk.yolcu && !this.fz?.is && !(this.fz?.u > 0) && Math.abs(this.kuleYaw - (this._ky ?? this.kuleYaw)) < 1e-4 && !this.betik); this._ky = this.kuleYaw;
    this._silah(dt); this._ses(uzak, dt); if (this._tek && (this.kare & 15)) { this.nesne.visible = uzak < 640; return; } if (uzak < 420 || this.f.binili === this) this._yaz(uzak); else if (this.kare % 4 === 0) this._yaz(uzak);
    if (this.can < this.enCan * 0.35 && uzak < 260 && (this._dm = (this._dm ?? 0) - dt) <= 0) { this._dm = 0.4; const n = this.dunya(0, T.h * 0.6, tank ? -2.4 : T.d * 0.36, T2); this.f.c.patlama.yanma(n.x, n.y, n.z, 0.7, this.can < this.enCan * 0.16); }
  }
  /** Ters döndü: motor susar, içindekiler çıkar, araç o hâlde kalır. */
  devril() {
    if (this.ters || !this.canli) return; this.ters = true; this.tersT = 0; this.v = 0; this.donus = 0; this.kum.gaz = this.kum.don = 0; this.kum.el = true; this.gorev = null; this.hedefYaw = null; this.f.devrildi(this);
  }
  _tersGuncelle(dt) {
    this.tersT += dt; const uzak = this.f.uzaklik(this.p); this.kum.gaz = this.kum.don = 0; this.kum.el = true; if (this.tersT < 2.5 && this.sd?.p0 && uzak < 110) this._dinamik(dt, 1, uzak); this.v = 0; this._ses(uzak); if (this._tek && (this.kare & 15)) { this.nesne.visible = uzak < 640; return; } this._yaz(uzak);
    if (this.tersT < 40 && uzak < 160 && (this._dm = (this._dm ?? 0) - dt) <= 0) { this._dm = 0.9; const n = this.dunya(0, 0.5, this.T.d * 0.34, T2); this.f.c.patlama.toz(n.x, n.y, n.z, 1.2, 'beton', { sure: 2.2, hy: 0.9, t: 0.22 }); }
    if (this.tersT > 6) this._uyut(this.f.binili !== this);
  }
  /** Yakındaki araç: gerçek yay, sürtünme ve ağırlıkla (bkz. Surus.js). */
  _dinamik(dt, zem, uzak) {
    this._islak = YAGIS.value; const S = surusAdim(this, dt, zem), x = this.p.x, z = this.p.z, v = this.v, vx = S.v.x, vz = S.v.z; this._carp(dt, x, z); this.D.oyuncuSiniriUygula?.(this.p); const dx = this.p.x - x, dz = this.p.z - z; if (Math.abs(dx) + Math.abs(dz) > 1e-4 || this.v !== v) { S.v.x = vx; S.v.z = vz; surusCarpti(this, dx, dz, v); }
    /* lastik izi ve cızırtı */ if (S.kay > 0.16 && Math.abs(v) > 3.5 && uzak < 80 && (this._kz = (this._kz ?? 0) - dt) <= 0) { this._kz = 0.09; for (const q of S.K) if (!q.on || this.kum.el) { const n = this.dunya(q.x, 0.05, q.z, T2); this.f.c.patlama.toz(n.x, n.y, n.z, 1.1, zem > 0.95 ? 'beton' : 'toprak', { sure: 0.8, hx: -vx * 0.05, hz: -vz * 0.05, hy: 0.4, t: 0.22 }); } }
  }
  _carp(dt, ox, oz) {
    this.f.ezme.on(this, dt); for (const k of this._tir) k.pasif = true;
    const T = this.T, i = this.ileri; let dx = 0, dz = 0, n = 0; for (const o of T.daire) { const x = this.p.x + i.x * o, z = this.p.z + i.z * o; T2.set(x, this.p.y + 0.5, z); this.D._aracsiz = true; this.D.carpismaCoz(T2, T.yari, 1.5, 0); this.D._aracsiz = false; const ex = T2.x - x, ez = T2.z - z; if (Math.abs(ex) + Math.abs(ez) > 1e-4) { dx += ex; dz += ez; n++; } }
    for (const k of this._tir) k.pasif = undefined;
    for (const b of this.f.liste) { if (b === this || b.yok) continue; if (this._paletAlti(b, dt)) continue; const u = Math.hypot(b.p.x - this.p.x, b.p.z - this.p.z); if (u > 11) continue; const j = T1.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)), jx = j.x, jz = j.z; for (const o of T.daire) for (const q of b.T.daire) { const x = this.p.x + Math.sin(this.yaw) * o - b.p.x - jx * q, z = this.p.z + Math.cos(this.yaw) * o - b.p.z - jz * q, m = Math.hypot(x, z) || 1, g = T.yari + b.T.yari - m; if (g > 0) { const w = b.canli && T.tur !== 'tank' ? 0.9 : b.canli ? 0.6 : 0.35; dx += x / m * g * w; dz += z / m * g * w; n++; if (!b.canli || T.tur === 'tank') { b.p.x -= x / m * g * (1 - w); b.p.z -= z / m * g * (1 - w); b.durus = 0; } } } }
    if (!n) { this.dayan = 0; return; } dx /= n > 1 ? 1.4 : 1; dz /= n > 1 ? 1.4 : 1; const m = Math.hypot(dx, dz) || 1, sert = Math.abs((dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / m), g = Math.abs(this.v) * sert;
    if (g > 5 && T.tur === 'tank' && this.f.yikim?.tankCarpti(this, dx / m, dz / m)) { this.p.x += dx; this.p.z += dz; this.v *= 0.3; this.sars = 1; return; }
    this.p.x += dx; this.p.z += dz; if (g > 6.5) { this.sars = 1; if (T.tur !== 'tank') this.hasarAl((g - 5) * 5, 'carpma'); if (this.f.uzaklik(this.p) < 90) { ses.isabet?.('metal', this.p); this.f.c.patlama.toz(this.p.x + i.x * T.d * 0.45, this.p.y + 0.6, this.p.z + i.z * T.d * 0.45, 2, 'beton', { t: 0.5 }); } } this.v *= 1 - Math.min(0.96, sert * 0.96 * (g > 1.5 ? 1 : 0.35)); this.dayan = (this.dayan ?? 0) + dt;
  }
  /** Tank hafif aracın üstüne çıkarsa sacı yassılır. @returns {boolean} çarpışma sayılmasın mı */
  _paletAlti(b, dt) {
    if (this.T.tur !== 'tank' || b.T.tur === 'tank' || b.T.h > 2.35) return false; const dx = b.p.x - this.p.x, dz = b.p.z - this.p.z; if (dx * dx + dz * dz > 36) return false; if ((b.volk === this.volk && this.f.binili !== this) || b === this.f.binili) return false;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), u = Math.abs(dx * c - dz * s) - this.T.g / 2 - b.T.g * 0.4, v = Math.abs(dx * s + dz * c) - this.T.d / 2 - b.T.d * 0.38, deg = Math.max(u, v) < 0; if (deg && Math.abs(this.v) > 0.3) { if (b.canli) b.hasarAl((b.enCan * 1.7 + 60) * dt, 'ezilme', this.p); b.ezik = Math.min(1, (b.ezik ?? 0) + dt * 1.8); this.v *= 1 - dt * 1.1; this.sars = Math.max(this.sars, 0.4); b._ezY?.(); }
    if ((b.ezik ?? 0) < 0.3) return false; if (deg) (this._tir ??= []).push(b._ezK ??= { min: V(), max: V() }), b._ezK.min.set(b.p.x - 1.5, b.p.y - 1, b.p.z - 1.5), b._ezK.max.set(b.p.x + 1.5, b.p.y + b.T.h * (1 - 0.62 * b.ezik), b.p.z + 1.5); return true;
  }
  /** Dorsenin yerdeki kutusu (merkez, yön, yarı ölçüler). */
  dorseYer() { const o = this._dyr ??= { x: 0, z: 0, yaw: 0, g: 1.24, d: 5.2 }, i = this.ileri, s = this.dorseYaw; o.yaw = s; o.x = this.p.x + i.x * this.T.perno - Math.sin(s) * 4.6; o.z = this.p.z + i.z * this.T.perno - Math.cos(s) * 4.6; return o; }
  _dorse(dt) { const T = this.T; this.dorseYaw += this.v * Math.sin(fark(this.yaw, this.dorseYaw)) / 8.2 * dt; const f = kistir(fark(this.dorseYaw, this.yaw), -1.15, 1.15); this.dorseYaw = this.yaw + f; }

  /* ---------------- silah ---------------- */
  /** Kuleyi verilen dünya yönüne çevirir (yaw, yükseliş). */
  nisan(yaw, egim) { this.hedefYaw = yaw; this.hedefEgim = egim; }
  _silah(dt) {
    this.dolum = Math.max(0, this.dolum - dt); this.mgBekle = Math.max(0, this.mgBekle - dt); this.tepme = yumus(this.tepme ?? 0, 0, 5, dt); if (!this.m.kule) return; const tank = this.T.tur === 'tank', h = this.hedefYaw === null ? 0 : fark(this.hedefYaw, this.yaw), a = (tank ? 0.95 : 3.4) * dt, d = fark(h, this.kuleYaw); this.kuleYaw = fark(this.kuleYaw + kistir(d, -a, a), 0);
    const eg = this.hedefYaw === null ? 0 : this.hedefEgim - (Math.cos(this.kuleYaw) * this.egim + Math.sin(this.kuleYaw) * this.yatis), b = (tank ? 0.55 : 2.4) * dt; this.namluEgim += kistir(kistir(eg, tank ? -0.16 : this.T.ikiz ? -0.12 : -0.3, this.T.egimEn ?? (tank ? 0.38 : 0.7)) - this.namluEgim, -b, b); this.hazirNisan = Math.abs(d) < 0.04;
  }
  agiz(o = V()) { o.copy(this.m.agiz); if (this.T.ikiz) o.x += (this._yan = !this._yan) ? this.T.ikiz : -this.T.ikiz; return this.m.namlu.localToWorld(o); }
  namluYon(o = V()) { return o.set(0, 0, 1).transformDirection(this.m.namlu.matrixWorld); }
  topAt() { if (this.T.oto) return this.mgAt(); if (this.T.roket) return this.roketAt(); if (this.T.tur !== 'tank' || this.dolum > 0 || this.mermi <= 0 || !this.canli) return false; this.dolum = this.T.top?.dolum ?? 4.2; if (!this.f.sinirsiz) this.mermi--; this.tepme = 1; this.sars = 1; this.nesne.updateWorldMatrix(true, true); this.f.topAt(this, this.agiz(), this.namluYon()); return true; }
  /** Çok namlulu: borular sırayla boşalır, hepsi bitince yeniden doldurulur. */
  roketAt() { const R = this.T.roket; if (this.dolum > 0 || this.mgBekle > 0 || !this.canli || this.mermi <= 0) return false; this.boru ??= R.n; this.mgBekle = R.ara; this.boru--; if (!this.f.sinirsiz && this.boru % 3 === 0) this.mermi--; if (this.boru <= 0) { this.boru = R.n; this.dolum = R.dolum; } this.tepme = 0.12; this.nesne.updateWorldMatrix(true, true); const p = this.agiz(), q = this.boru; p.y += ((q % 3) - 1) * 0.16; p.x += Math.cos(this.yaw + this.kuleYaw) * (((q / 3) | 0) - 1.5) * 0.19; p.z -= Math.sin(this.yaw + this.kuleYaw) * (((q / 3) | 0) - 1.5) * 0.19; this.f.topAt(this, p, this.namluYon()); return true; }
  mgAt() { if (this.T.roket) return this.roketAt(); if (!this.m.kule || (this.T.top && !this.T.mg) || this.mgBekle > 0 || !this.canli) return false; this.mgBekle = this.T.mg?.ara ?? 0.095; if (this.T.mg?.patlar) this.tepme = 0.35; this.nesne.updateWorldMatrix(true, true); this.f.mgAt(this); return true; }

  /* ---------------- görüntü, ses ---------------- */
  /** Park etmiş araç tek ağ olur (16 çağrı yerine 2-3); kıpırdayınca, vurulunca, rampası oynayınca açılır. */
  _uyut(uyur) {
    const m = this.m, yk = this.m.fir?.yuk ? this.m.fir.yuk.reduce((t, y) => t + (y.visible ? 1 : 0), 0) : 0;
    if (this._tek && (!uyur || yk !== this._tekYuk)) { for (const y of this._tek.children) y.geometry.dispose(); this._tek.removeFromParent(); this._tek = null; m.sal.visible = true; if (m.dorse) m.dorse.visible = true; }
    if (uyur && !this._tek && this.nesne.visible && performance.now() - (this.f._tekAn ?? 0) > 160) { this.f._tekAn = performance.now(); const L = [m.sal]; if (m.dorse) L.push(m.dorse); this._tek = tekAg(this.nesne, L); this._tekYuk = yk; m.sal.visible = false; if (m.dorse) m.dorse.visible = false; }
  }
  _yaz(uzak = 0) {
    const n = this.nesne, m = this.m, T = this.T; n.visible = uzak < 640; if (!n.visible) return; n.position.copy(this.p); if (this.ezik) n.scale.set(1 + this.ezik * 0.10, 1 - this.ezik * 0.62, 1 + this.ezik * 0.06); this.kirU.uYr.value = this.p.y; this.sars *= 0.9; n.rotation.set(-this.egim + (this.tepme ?? 0) * -0.018 * Math.cos(this.kuleYaw), this.yaw, 0); m.sal.rotation.z = -this.yatis + Math.sin(this.kare * 1.9) * this.sars * 0.006;
    if (m.kule) { m.kule.rotation.y = this.kuleYaw; m.namlu.rotation.x = -this.namluEgim; m.namlu.position.z = (T.namluYer?.[2] ?? (T.tur === 'tank' ? 1.28 : 0)) - (this.tepme ?? 0) * (T.obus ? 0.8 : 0.34); }
    const yol = this.v * (this._kdt ?? 1 / 60); if (m.palet) { const f = this.donus * 1.42 * (this._kdt ?? 1 / 60); m.palet.s[0] += yol + f; m.palet.s[1] += yol - f; if (uzak < 130) paletCiz(m); } else if (uzak < 160) for (const t of m.tekerler) { t.d = (t.d ?? 0) + yol / t.r; t.m.rotation.x = t.d; if (t.k !== undefined) t.n.position.y = t.y + t.k; if (t.yon) t.n.rotation.y = this.donus; }
    if (m.dorse) { const i = this.ileri; m.dorse.position.set(0, 0, T.perno); m.dorse.rotation.y = fark(this.dorseYaw, this.yaw); const a = this.dorseYaw, px = this.p.x + i.x * T.perno, pz = this.p.z + i.z * T.perno, y0 = this._h(px, pz), y1 = this.kare % 3 === 0 || this._dy1 === undefined ? (this._dy1 = this._h(px - Math.sin(a) * 8, pz - Math.cos(a) * 8)) : this._dy1; m.dorse.rotation.x = -(Math.atan2(y0 - y1, 8) - this.egim); }
    if (m.disIc) m.disIc.visible = uzak < 95 && m.govde.visible && this.canli; koltuklariCiz(this, uzak, this.f.kamTip !== 'ic' || this.f.binili !== this);
    if (m.ic && m.kokpit.visible) kokpitGuncelle(m.ic, this.donus, this.v, this.kum.gaz); if (m.fir) m.fir.guncelle?.(uzak);
  }
  _ses(uzak) { const cal = this.koltuk.surucu && !this.ters && uzak < 190; if (cal && !this._sm) this._sm = ses.aracMotoru?.(this.p, { kalin: this.T.ses, palet: this.T.tur === 'tank' }); else if (!cal && this._sm) { this._sm(); this._sm = null; } if (this._sm && this.kare % 4 === 0) this._sm(this.p, 0.18 + 0.82 * Math.min(1, Math.abs(this.v) / this.T.hiz * 0.75 + Math.abs(this.kum.gaz) * 0.3 + (this.T.tur === 'tank' ? Math.abs(this.donus) * 0.3 : 0))); }

  /* ---------------- hasar ---------------- */
  hasarAl(miktar, tur = 'mermi') {
    if (tur === 'mermi' && this.sevk) this.f.c.sevkiyat?.mermi(this);
    if (!this.canli || !(miktar > 0)) return { oldurdu: false }; const z = tur === 'mermi' ? (this.T.tur === 'tank' ? 0.012 : this.T.agirZirh ?? 0.45) : 1; if (this.f.binili === this && this.f.olumsuz) miktar *= 0.0; this.can -= miktar * z; this.sonVurus = performance.now(); if (this.f.binili === this && tur !== 'mermi') this.f.c.oyuncu.sarsintiEkle(0.8);
    if (this.can <= 0) { this.can = 0; this.patla(); return { oldurdu: true }; } return { oldurdu: false };
  }
  patla() {
    if (!this.canli) return; if (this._tek) this._uyut(false); this.kapi?.yikim(); this.kapi = null; this.canli = false; this.v = 0; this._sm?.(); this._sm = null; this.yanma = 34; this.nesne.updateWorldMatrix(true, true); const n = this.dunya(0, 1, 0); this.f.yokOldu(this, n);
    const is = (m) => { m.traverse((q) => { if (!q.isMesh || q.isInstancedMesh) return; const c = q.geometry.attributes.color; if (!c) { q.visible = false; return; } q.geometry = q.geometry.clone(); const d = q.geometry.attributes.color; for (let i = 0; i < d.count; i++) { const k = 0.10 + 0.07 * Math.abs(Math.sin(i * 0.37)); d.setXYZ(i, d.getX(i) * k + 0.012, d.getY(i) * k * 0.9 + 0.01, d.getZ(i) * k * 0.8 + 0.008); } }); }; is(this.nesne); if (this.m.kokpit) this.m.kokpit.visible = false;
    /* içindeki mühimmat tutuşur: önce kapaktan alev fışkırır, basınç artınca kule yerinden uçar */ if (this.T.tur === 'tank' && Math.random() < 0.6) this.fis = rastgele(1.4, 3.0); else if (this.T.tur === 'tank') this._kuleUcur(); this.yatis += rastgele(-0.05, 0.05); this.m.sal.position.y = -0.14;
  }
  _kuleUcur() { { this.kf = { hy: rastgele(5, 9), hx: rastgele(-1.6, 1.6), hz: rastgele(-1.6, 1.6), d: rastgele(-2, 2), t: 0 }; this.m.namlu.rotation.x = 0.16; }
  }
  _enkaz(dt) {
    if (this.fis > 0) { this.fis -= dt; const uz = this.f.uzaklik(this.p) < 420; if (uz && (this._fs = (this._fs ?? 0) - dt) <= 0) { this._fs = 0.055; const s = Math.floor(Math.random() * 2) ? -0.6 : 0.6; this.f.c.patlama.fiskiran(this.dunya(s, 2.35, -0.12, T2), T3.set(isaretliRastgele(0.10), 1, isaretliRastgele(0.10)).normalize(), 0.75 + Math.min(1, 3 - this.fis) * 0.35); if (Math.random() < 0.12) ses.isabet?.('metal', this.p); } this._ts ??= uz ? ses.tutusma?.(this.p) : null; if (this.fis <= 0) { this._ts?.(); this._ts = null; this._kuleUcur(); const n = this.dunya(0, 1.6, 0); this.f.c.havaDestegi._patlamaEfekti(n, 9, { zemin: 'metal' }); this.f.c._patlama?.(n, 9); } }
    const q = this.kf, k = this.m.kule; if (q && k) { q.t += dt; q.hy -= 9.8 * dt; k.position.x += q.hx * dt; k.position.y += q.hy * dt; k.position.z += q.hz * dt; k.rotation.z += q.d * dt; if (k.position.y < 1.5 && q.hy < 0) { k.position.y = 1.5; k.rotation.z *= 0.3; this.kf = null; } }
    this.yanma -= dt; if (this.yanma > 0 && this.f.uzaklik(this.p) < 330 && (this._dm = (this._dm ?? 0) - dt) <= 0) { this._dm = 0.34; const n = this.dunya(rastgele(-0.6, 0.6), this.T.h * 0.5, rastgele(-1.4, 1.4), T2); this.f.c.patlama.yanma(n.x, n.y, n.z, this.T.tur === 'tank' || this.T.d > 6 ? 1.9 : 1.3, this.yanma > 9); } if (Math.abs(this.p.y - this.nesne.position.y) > 0.01 || this.kare < 4) this.nesne.position.copy(this.p);
  }
  kaldir() { if (this.yok) return; this.yok = true; this._ts?.(); this._ts = null; this.kapi?.yikim(); this.kapi = null; this._sm?.(); this._sm = null; this.D.kok.remove(this.nesne); this.D.motor?.golge?.hareketli.delete(this.nesne); this.nesne.traverse((n) => { if (n.isInstancedMesh) n.dispose(); n.geometry?.dispose?.(); }); this.boya?.dispose(); }
}
export { fark as aciFark };

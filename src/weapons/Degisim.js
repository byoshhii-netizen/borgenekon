/* ============================================================
   Degisim.js — ŞARJÖR DEĞİŞTİRME VE KOŞU OYNATIMI

   Silah göz hizasına kalkar, şarjör ağzı sana döner. Sol el
   şarjörü kavrar, çekip yeleğe indirir, dolusunu getirir, ağza
   oturtur, avucuyla dibine vurur. Şarjör boşaldıysa kurma kolunu
   da çeker. El hep tuttuğu şeye bağlıdır: şarjör eli izler.

   p: 0..1 ilerleme. Ölçüler model uzayında metre (+X namlu).
   ============================================================ */
import * as THREE from 'three';
import { kistir, karistir, yaklas } from '../core/Utils.js';
import { elYonu } from './El.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const Q = (e) => new THREE.Quaternion().setFromEuler(e), can = (p, m, g) => Math.exp(-(((p - m) / g) ** 2));

/* Olayların anı. Sesler de bunlara bağlıdır (Weapon.js). */
export const AN = { cikar: 0.20, tak: 0.60, vur: 0.675, kur: 0.80 };

/** Silahın kendi hareketi: bel duruşuna eklenir. [konum, açı] */
export function degisimPozu(p, bos, pompa, tabanca) {
  const g = yum(0, 0.13, p) * (1 - yum(bos ? 0.90 : 0.80, 1, p)), k = [0, 0, 0], a = [0, 0, 0];
  if (pompa) { k[0] = -0.050 * g; k[1] = 0.030 * g; k[2] = 0.03 * g; a[0] = 0.24 * g; a[1] = 0.34 * g; a[2] = -0.62 * g; const it = Math.sin(kistir((p - 0.1) / 0.68, 0, 1) * Math.PI * 6); k[1] += Math.max(0, it) * 0.004 * g; const c = can(p, 0.86, 0.035); k[2] += c * 0.022; a[0] += c * 0.05; return [k, a]; }
  const cek = can(p, 0.21, 0.035), tak = can(p, AN.tak, 0.022), vur = can(p, AN.vur, 0.018), kur = bos ? yum(0.70, 0.77, p) * (1 - yum(0.86, 0.94, p)) : 0, asil = bos ? can(p, 0.815, 0.026) : 0;
  k[0] = (tabanca ? -0.060 : -0.070) * g + 0.020 * kur; k[1] = (tabanca ? 0.060 : 0.050) * g - cek * 0.012 + tak * 0.010 + vur * 0.014 - 0.018 * kur; k[2] = (tabanca ? 0.02 : 0.045) * g + asil * 0.018;
  a[0] = (tabanca ? 0.30 : 0.34) * g - cek * 0.05 + tak * 0.035 + vur * 0.05 - 0.16 * kur; a[1] = 0.30 * g - 0.06 * kur; a[2] = (tabanca ? -0.34 : -0.50) * g + cek * 0.05 - vur * 0.03 + 0.66 * kur; return [k, a];
}

const TUT = { p: [[0.62, 0.92, 0.42, 0.05], [0.72, 1.00, 0.46, 0.01], [0.80, 1.04, 0.48, -0.02], [0.88, 1.06, 0.48, -0.06]], b: [0.02, 0.10, 0.34, 0.26] };
const ACIK = { p: [[0.10, 0.18, 0.12, 0.10], [0.08, 0.16, 0.10, 0.02], [0.10, 0.18, 0.12, -0.05], [0.14, 0.22, 0.14, -0.14]], b: [-0.20, 0.02, 0.10, 0.10] };
const KANCA = { p: [[0.72, 1.18, 0.62, 0.04], [0.86, 1.22, 0.64], [1.00, 1.24, 0.62], [1.10, 1.24, 0.62]], b: [0.20, 0.10, 0.30, 0.30] };
/* parmak yönü, elin sırtı: sol avuç şarjörü soldan sarar */
const A_SARJ = Q(elYonu([0.80, 0.34, 0.49], [-0.30, -0.42, -0.86])), A_AVUC = Q(elYonu([0.86, 0.10, 0.50], [0.02, -0.99, 0.10])), A_KUR = Q(elYonu([0.10, 0.42, 0.90], [-0.80, 0.55, -0.22]));

export class Degisim {
  constructor(silah) {
    this.s = silah; const h = silah.model.hareketli, n = silah.model.noktalar; this.pompa = silah.anahtar === 'pompali'; this.tabanca = !n || !!silah.model.elTutuslari?.sag && silah.tanim.yuva === 2 && !this.pompa && silah.tanim.sinif === 'tabanca';
    this.sj0 = h.sarjor.position.clone(); this.sj0r = h.sarjor.rotation.z; const m = n?.sarjor ?? [-0.060, -0.085]; this.sj = this.pompa ? V(0.02, -0.055, 0) : V(m[0] - 0.004, m[1] - 0.012, 0); const kur = h.kurmaYeri; this.kur = this.tabanca ? V(-0.044, 0.036, 0) : kur ? V(kur[0], kur[1], kur[2] * 0.045) : V(-0.128, 0.046, 0); this.kurYol = this.tabanca ? 0.030 : 0.055;
    this.pz = JSON.parse(JSON.stringify({ p: ACIK.p.map((d) => [d[0], d[1], d[2], d[3] ?? 0]), b: ACIK.b })); this.k = V(); this.q = new THREE.Quaternion(); this.h = V(); this.hq = new THREE.Quaternion(); this.aktif = false;
  }
  _parmak(el, P, hiz, dt) { P.p.forEach((d, i) => { for (let k = 0; k < 4; k++) this.pz.p[i][k] = yaklas(this.pz.p[i][k], d[k] ?? 0, hiz, dt); }); P.b.forEach((v, k) => { this.pz.b[k] = yaklas(this.pz.b[k], v, hiz, dt); }); el.parmaklariAyarla(this.pz.p, this.pz.b); }

  /** Her kare; true dönerse sol eli ve şarjörü o yönetiyor. */
  guncelle(dt) {
    const s = this.s, h = s.model.hareketli, el = s.eller?.sol, t = s.model.elTutuslari?.sol; if (!el || !t) return false; const E = el.grup;
    if (!s.sarjorDegistiriyor) {
      if (!this.aktif) return false; const y = 1 - Math.exp(-15 * dt); E.position.lerp(t.konum, y); this.q.setFromEuler(t.aci); E.quaternion.slerp(this.q, y); h.sarjor.visible = true; h.sarjor.position.lerp(this.sj0, y); h.sarjor.rotation.z = yaklas(h.sarjor.rotation.z, this.sj0r, 15, dt); if (h.kurmaKolu && !this.pompa) h.kurmaKolu.position.x = yaklas(h.kurmaKolu.position.x, 0, 24, dt); if (E.position.distanceTo(t.konum) < 0.004 && E.quaternion.angleTo(this.q) < 0.03) { this.aktif = false; E.position.copy(t.konum); E.rotation.copy(t.aci); h.sarjor.position.copy(this.sj0); h.sarjor.rotation.z = this.sj0r; s._parmaklariKur(el, t); } else this._parmak(el, { p: t.parmakBukumu ?? TUT.p, b: t.basparmakBukumu ?? TUT.b }, 14, dt); return true;
    }
    if (!this.aktif) { this.aktif = true; (t.parmakBukumu ?? TUT.p).forEach((d, i) => { for (let k = 0; k < 4; k++) this.pz.p[i][k] = d[k] ?? 0; }); (t.basparmakBukumu ?? TUT.b).forEach?.((v, k) => { this.pz.b[k] = v; }); }
    const p = kistir(s.sarjorIlerleme, 0, 1), bos = s.bosSarjorMuydu; if (this.pompa) return this._fisek(p, el, h, t, dt);
    /* şarjörün yolu: ağızdan çıkar, yeleğe iner, dolusu aynı yoldan gelir */ const in_ = yum(0.18, 0.36, p), gel = 1 - yum(0.40, 0.555, p), otur = 1 - yum(0.555, AN.tak, p), sok = p < 0.38 ? in_ : gel, on = p < 0.38 ? Math.min(1, in_ * 5) : 1, bir = p < 0.38 ? Math.min(1, in_ / 0.16) * 0.045 : p < AN.tak ? 0.050 * otur : 0, D = this.h; const uz = Math.max(0, (sok - 0.14) / 0.86);
    const sin = Math.sin(this.sj0r), cos = Math.cos(this.sj0r); D.set(sin * bir * 1, -cos * bir, 0); D.x += -0.10 * uz; D.y += -0.26 * uz - 0.02 * Math.sin(uz * Math.PI); D.z += -0.10 * uz; void on;
    const tasir = p > 0.17 && p < AN.tak + 0.004; if (p > 0.17 && p < 0.985) { h.sarjor.visible = !(p > 0.355 && p < 0.405); h.sarjor.position.copy(this.sj0); if (tasir) h.sarjor.position.add(D); h.sarjor.rotation.z = this.sj0r + (tasir ? (p < 0.38 ? -0.55 : -0.42) * uz : 0); } if (p > AN.tak && p < AN.tak + 0.05) h.sarjor.position.y += can(p, AN.tak + 0.012, 0.012) * 0.004;
    /* sol el */ const kav = this.k.copy(this.sj).add(V(-0.014, 0, -0.030)); let P = TUT, hiz = 18; this.hq.copy(A_SARJ);
    if (p < 0.17) { const u = yum(0.02, 0.15, p); this.q.setFromEuler(t.aci); this.hq.copy(this.q).slerp(A_SARJ, u); this.h.copy(t.konum).lerp(kav, u); this.h.z -= Math.sin(u * Math.PI) * 0.045; this.h.y -= Math.sin(u * Math.PI) * 0.035; P = u < 0.72 ? ACIK : TUT; }
    else if (p < AN.tak + 0.004) this.h.copy(D).add(kav);
    else if (p < 0.72) { /* avuçla dibine vurur */ const dip = V(this.sj.x + 0.004, this.sj.y - 0.070, -0.004), c = yum(AN.tak, 0.635, p), v = can(p, AN.vur, 0.016), in2 = 0.045 * (1 - v) * c; this.h.copy(kav).lerp(dip, c); this.h.y -= in2; this.hq.copy(A_SARJ).slerp(A_AVUC, c); P = ACIK; }
    else if (bos) { const g = yum(0.72, 0.775, p), c = yum(0.79, 0.825, p) * (1 - yum(0.832, 0.85, p)), don = yum(0.86, 0.985, p), u = V(this.kur.x - 0.006, this.kur.y - 0.004, this.kur.z - 0.030); const cek = c * this.kurYol; if (this.tabanca) h.surgu.position.x = -cek; else if (h.kurmaKolu) h.kurmaKolu.position.x = -cek; u.x -= cek + (p > 0.832 ? 0.030 * (1 - don) * yum(0.832, 0.86, p) : 0); this.h.set(this.sj.x, this.sj.y - 0.090, -0.02).lerp(u, g); this.h.z -= Math.sin(g * Math.PI) * 0.07; this.hq.copy(A_AVUC).slerp(A_KUR, g); P = g < 0.75 ? ACIK : KANCA; if (don > 0) { this.q.setFromEuler(t.aci); this.hq.slerp(this.q, don); this.h.lerp(t.konum, don); this.h.z -= Math.sin(don * Math.PI) * 0.05; P = don < 0.6 ? ACIK : { p: t.parmakBukumu ?? TUT.p, b: t.basparmakBukumu ?? TUT.b }; } }
    else { const don = yum(0.72, 0.90, p); this.q.setFromEuler(t.aci); this.hq.copy(A_AVUC).slerp(this.q, don); this.h.set(this.sj.x + 0.004, this.sj.y - 0.115, -0.004).lerp(t.konum, don); this.h.z -= Math.sin(don * Math.PI) * 0.04; P = don < 0.55 ? ACIK : { p: t.parmakBukumu ?? TUT.p, b: t.basparmakBukumu ?? TUT.b }; }
    E.position.lerp(this.h, 1 - Math.exp(-34 * dt)); E.quaternion.slerp(this.hq, 1 - Math.exp(-26 * dt)); this._parmak(el, P, hiz, dt); return true;
  }
  /** Pompalı: fişekler tek tek sürülür, sonunda pompa çekilir. */
  _fisek(p, el, h, t, dt) {
    const E = el.grup, n = 4, u = kistir((p - 0.10) / 0.68, 0, 1) * n, f = u % 1, sur = p > 0.10 && p < 0.78; this.q.setFromEuler(t.aci); let P = KANCA;
    if (sur) { const g = f < 0.55 ? yum(0, 0.55, f) : 1 - yum(0.72, 1, f), it = yum(0.55, 0.72, f) * (1 - yum(0.72, 0.80, f)); this.h.set(-0.045 + it * 0.030, -0.215, -0.105).lerp(this.k.set(0.012 + it * 0.028, -0.075, -0.012), g); this.hq.copy(A_AVUC); P = f > 0.72 ? ACIK : KANCA; if (((u | 0) + (f > 0.6 ? 1 : 0)) !== this._f) { this._f = (u | 0) + (f > 0.6 ? 1 : 0); this.s._fisekSesi?.(this._f); } }
    else if (p >= 0.78) { const g = yum(0.78, 0.835, p), c = yum(0.84, 0.862, p) * (1 - yum(0.885, 0.915, p)); this.h.set(-0.045, -0.19, -0.08).lerp(t.konum, g); this.h.x -= c * 0.075 * g; h.sarjor.position.x = this.sj0.x - c * 0.075; this.hq.copy(A_AVUC).slerp(this.q, g); P = { p: t.parmakBukumu, b: t.basparmakBukumu }; }
    else { const g = yum(0, 0.10, p); this.h.copy(t.konum).lerp(this.k.set(-0.045, -0.215, -0.105), g); this.hq.copy(this.q).slerp(A_AVUC, g); this._f = 0; }
    E.position.lerp(this.h, 1 - Math.exp(-30 * dt)); E.quaternion.slerp(this.hq, 1 - Math.exp(-22 * dt)); this._parmak(el, P, 18, dt); return true;
  }
}

/* ---------------- koşu ----------------
   Silah göğse çapraz alınır, namlu sola bakar; her adımda omuzdan
   sarsılır, iki adımda bir ağırlık karşı tarafa geçer. */
export function kosuPozu(faz, tabanca, k, a, o) {
  const s = Math.sin(faz), c = Math.cos(faz * 2), v = Math.pow(Math.abs(Math.sin(faz)), 3), q = Math.sin(faz * 2 + 0.7);
  const K = tabanca ? [0.085, -0.190, -0.345] : [0.060, -0.205, -0.360], A = tabanca ? [0.62, 0.42, -0.10] : [-0.10, 1.02, -0.20];
  k.x = karistir(k.x, K[0] + s * 0.036, o); k.y = karistir(k.y, K[1] - v * 0.026 + c * 0.007, o); k.z = karistir(k.z, K[2] + s * 0.016 + q * 0.008, o);
  a.x = karistir(a.x, A[0] + c * 0.050 + s * 0.035, o); a.y = karistir(a.y, A[1] + s * 0.085, o); a.z = karistir(a.z, A[2] + s * 0.115 + q * 0.030, o);
}

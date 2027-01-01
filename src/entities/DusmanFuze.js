/* ============================================================
   DusmanFuze.js — VOLKARYA'NIN FÜZELERİ

   Karşı tarafın rampası Drenova'nın gerisindedir. Arada bir ya da
   baskın sürerken bir iki füze atar: hat, araç parkı, havalimanı,
   füze üssü, kışla. Kalkışta siren çalar, düşeceği yer haritada
   görünür. Sabit bataryalarımız (OzSavunma.js), kurulu GÖKPERDE
   ve GÖKBÖRÜ bunları havada karşılar.

   Cephaneliği uçurulmuşsa, ateşkes varsa ya da mareşalleri
   öldüyse atamazlar.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, rastgeleSec, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';
import { fuzeGrubu } from './FuzeModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YUKARI = V(0, 1, 0);
const GELIYOR = ['Füze kaldırdılar! Kapalı bir yere girin!', 'Havada füze var, herkes yere!', 'Drenova\'dan kalkış gördük, bize geliyor!'];

export class DusmanFuze {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.ucan = []; this.dost = []; this.havuz = []; this.bekle = rastgele(210, 330); this.sira = []; }
  sifirla() { for (const m of [...this.ucan, ...this.dost]) this._sil(m); this.sira.length = 0; this.bekle = rastgele(210, 330); }
  get atabilir() { const m = this.c.maresal; return this.c.modAdi === 'cephe' && !HILE.dalgaYok && m && m.ateskes <= 0 && m.vekil <= 0 && m.ayakta('cephane') && m.muhimmat > 12; }

  /** Vurmak isteyecekleri yer. Kasabanın evleri hedef listesinde yoktur. */
  _hedef() {
    if (this.zorla && this.c.serbestMod) return this.zorla.clone();
    const c = this.c, L = [[V(-46, 0, 80), 2], [V(150, 0, 160), 1.5], [V(-20, 0, 395), 1.2], [V(-38, 0, 104), 1]], A = (c.birlik?.askerler ?? []).filter((a) => a.canli && a.sahadaMi); if (A.length) L.push([rastgeleSec(A).konum.clone(), 3.4]); const F = c.fuzeAraclari?.kurulular ?? []; if (F.length) L.push([rastgeleSec(F).p.clone(), 2.6]); const B = (c.ozSavunma?.L ?? []).filter((b) => b.can > 0); if (B.length) L.push([rastgeleSec(B).konum.clone(), 3.6]); const S = c.sanayi?.hedefler() ?? []; if (S.length) L.push([rastgeleSec(S).clone(), 2.4]);
    let t = Math.random() * L.reduce((x, y) => x + y[1], 0); for (const [p, w] of L) if ((t -= w) <= 0) return p; return L[0][0];
  }
  /** n füze sıraya girer. */
  /** Çok namludan küçük roketler. o: {kucuk, h: hedef noktası ya da ()=>nokta, biz: bizim için atılıyor} */
  roketler(n, ulke, o) { for (let i = 0; i < n; i++) this.sira.push({ t: 0.6 + i * rastgele(0.28, 0.5), kas: ulke === 'kas', ...o, kucuk: true }); if (o.biz) return; const c = this.c; if (!ses.sirenCaliyor) ses.siren?.(c.oyuncu.konum, 6); }
  salvo(n, ulke = 'volk', o = null) {
    if (o?.kucuk) { this.roketler(n, ulke, o); return; }
    const c = this.c; this._kas = ulke === 'kas'; for (let i = 0; i < n; i++) this.sira.push({ t: 1.2 + i * rastgele(1.6, 3), kas: this._kas }); if (!this._kas) c.maresal.muhimmat = Math.max(0, c.maresal.muhimmat - n * 5); if (!ses.sirenCaliyor) ses.siren?.(c.oyuncu.konum, 8); setTimeout(() => { if (c.aktif) c.hud.altyazi(`TELSİZ: ${rastgeleSec(this._kas ? ['Batıdan füze kaldırdılar! Kapalı bir yere girin!', 'Çölden kalkış gördük, bize dönüyor!'] : GELIYOR)}`, 3000); }, 500);
  }
  _kaldir(o = {}) {
    const kc = !!o.kucuk, h = o.h ? (typeof o.h === 'function' ? o.h() : o.h).clone() : this._hedef(), sc = kc ? 15 : 13; h.x += isaretliRastgele(sc); h.z += isaretliRastgele(sc); if (!o.biz) { /* yürüyen komutanın tepesine nişan alınmaz: kaçacak yer kalır */ const q0 = this.c.oyuncu.konum, dx = h.x - q0.x, dz = h.z - q0.z, u = Math.hypot(dx, dz); const en = kc ? 7 : 17; if (u < en) { const k = en / (u || 1); h.x = q0.x + (u ? dx * k : en); h.z = q0.z + dz * k; } } h.y = this.D.yukseklik(h.x, h.z); const P0 = o.kor ? V(178 + isaretliRastgele(20), 8, 160) : o.kas ? kc ? V(-1168 + isaretliRastgele(12), 6, -1388) : V(-1436 + isaretliRastgele(9), 6, -1184) : V(isaretliRastgele(60), 8, -1320), d = Math.hypot(h.x - P0.x, h.z - P0.z), H = kc ? 90 + d * 0.16 : 250 + d * 0.16, g = V(P0.x - h.x, 0, P0.z - h.z).normalize(), A = P0, B = V(P0.x, P0.y + H * 1.1, P0.z), C = V(h.x, h.y + H * 1.2, h.z).addScaledVector(g, d * 0.12), tur = o.nuk ? 'vk_vyuga' : o.kas ? (kc ? 'ks_sihap' : 'ks_asife') : kc ? 'vk_grad' : 'vk_sever', hz = this.havuz.findIndex((q) => q.userData.tur === tur), n = hz >= 0 ? this.havuz.splice(hz, 1)[0] : this._nesne(tur); n.scale.setScalar(1); if (kc) ses.fuzeKalkis?.(P0, 0.3);
    n.visible = true; this.D.kok.add(n); const m = { fuze: true, nesne: n, p: P0.clone(), hizV: V(), yon: V(0, 1, 0), h, kc, biz: o.biz, t: 0, T: kc ? 7.5 + d / 150 : 10.5 + d / 180, canli: true, havada: true, son: P0.clone(), f: (u, o) => { const q = 1 - u; return o.set(0, 0, 0).addScaledVector(A, q * q * q).addScaledVector(B, 3 * q * q * u).addScaledVector(C, 3 * q * u * u).addScaledVector(h, u * u * u); }, hasarAl: () => this._vuruldu(m) }; (o.biz ? this.dost : this.ucan).push(m);
  }
  _nesne(tur) { const g = fuzeGrubu(tur); g.userData.tur = tur; g.traverse((n) => { n.castShadow = false; n.raycast = () => {}; }); return g; }
  _sil(m) { m.canli = m.havada = false; const i = this.ucan.indexOf(m); if (i >= 0) this.ucan.splice(i, 1); else { const q = this.dost.indexOf(m); if (q >= 0) this.dost.splice(q, 1); } m.nesne.removeFromParent(); this.havuz.push(m.nesne); }
  _vuruldu(m) { if (!m.canli) return; this._sil(m); const D = this.c.fuzeler.duman; for (let i = 0; i < 22; i++) D.ekle(m.p.x, m.p.y, m.p.z, isaretliRastgele(11) + m.hizV.x * 0.12, isaretliRastgele(9), isaretliRastgele(11) + m.hizV.z * 0.12, rastgele(2, 6), rastgele(1.5, 4.5), i % 4 ? 0.12 : 1); this.dusurulen = (this.dusurulen ?? 0) + 1; }

  guncelle(dt) {
    const c = this.c; if (this.atabilir) { const baskin = c.dalgalar.aktifSayi > 0; this.bekle -= dt * (baskin ? 1.35 : 0.8); if (this.bekle <= 0) { this.bekle = rastgele(230, 400); const g = c.takvim?.gun ?? 1; this.salvo(2 + (g > 2 ? 1 : 0) + (g > 5 && Math.random() < 0.6 ? 1 : 0) + (Math.random() < 0.3 ? 1 : 0)); } }
    for (let i = this.sira.length - 1; i >= 0; i--) if ((this.sira[i].t -= dt) <= 0) { const [o] = this.sira.splice(i, 1); this._kaldir(o); }
    for (const m of this.dost.length ? [...this.ucan, ...this.dost] : [...this.ucan]) {
      m.t += dt; const u = kistir(m.t / m.T, 0, 1) ** 1.45, p = m.f(u, this._p ??= V()); const d = V().copy(p).sub(m.p), L = d.length(); if (L > 1e-4) { m.hizV.copy(d).divideScalar(Math.max(dt, 1e-3)); m.yon.copy(d).divideScalar(L); m.nesne.quaternion.setFromUnitVectors(YUKARI, m.yon); } m.p.copy(p); m.nesne.position.copy(p);
      if (!m.islik && m.T - m.t < 1.5) { m.islik = true; ses.dusenMermi?.(m.h); } if (m.t < m.T * 0.5) { let y = m.son.distanceTo(p); while (y > 5) { m.son.lerp(p, 5 / y); y -= 5; c.fuzeler.duman.ekle(m.son.x, m.son.y, m.son.z, isaretliRastgele(0.7), -1.5, isaretliRastgele(0.7), rastgele(2.4, 4) * (m.kc ? 0.45 : 1), rastgele(4, 7) * (m.kc ? 0.5 : 1), 0.4); } } if (m.t < m.T * 0.5 || m.t > m.T * 0.8) c.fuzeler.duman.ekle(p.x - m.yon.x * 3, p.y - m.yon.y * 3, p.z - m.yon.z * 3, -m.yon.x * 14, -m.yon.y * 14, -m.yon.z * 14, rastgele(1.6, 2.8) * (m.kc ? 0.45 : 1), rastgele(0.1, 0.2), 1);
      if (u >= 1) { const h = m.h.clone(); this._sil(m); if (m.nuk) continue; /* patlamayı DusmanNukleer sayar */ if (m.biz) { c.havaDestegi._patlamaEfekti(h, 7); for (const v of c.dalgalar.alanHasari(h, 7, 170, {})) if (v.sonuc?.oldurdu) c._dusmanOldu(v.dusman, 'hava', false); c.filo?.alan?.(h, 7); if (h.z < -920 && h.x > -950) c.maresal.vurus(h, 8, 120); continue; } if (m.kc) { c._patlamaAdi = 'Düşman roketi'; c.maresal.patla(h, 6.4, 56); c._patlamaAdi = null; c.yikim?.vur(h, 320); c.filo?.alan?.(h, 5); continue; } c._patlamaAdi = 'Düşman füzesi'; c.maresal.patla(h, 9.5, 72); c._patlamaAdi = null; c.yikim?.vur(h, 1100); c.fuzeler._isYap?.(h, 5); if (h.z > 160) c.halk?.panik?.(h, 90); }
    }
  }
}

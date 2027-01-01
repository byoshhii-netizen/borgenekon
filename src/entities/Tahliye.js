/* ============================================================
   Tahliye.js — "GEL BİZİ AL"

   Telsizden çağrılan helikopter pistten kalkar, yanındaki ilk
   düzlüğe iner, seni ve peşindeki askerleri alır, haritada
   gösterdiğin yere götürür. İstersen kumandayı sen alırsın.
   Boş kalınca kendisi üsse döner.

   Pilotu bu dosya uçurur; kamera, panel ve koltuklar Pilot.js'te.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const A = V(), PAY = 1.8, YANINDA = new Set(['koruma', 'yanina', 'bekle']);
export const DURAKLAR = [{ t: '1', ad: 'Karargâh' }, { t: '2', ad: 'Kasaba', x: 0, z: 196 }, { t: '3', ad: 'Havalimanı', x: 60, z: 372 }, { t: '4', ad: 'Hat', x: 0, z: 34 }];

export class Tahliye {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.aktif = false; }
  get P() { return this.c.pilot; } get H() { return this.c.havaDestegi; } get b() { return this.P.heli; }

  sifirla() { this.aktif = false; this._sus(); this.T = null; if (this.H.helikopterDurum === 'tahliye') this.H.helikopterDurum = 'park'; }
  _sus() { this._ses?.(); this._ses = null; }

  get durum() { const H = this.H, P = this.P; if (P.heliYok > 0 || H.helikopterDurum === 'yok') return 'yedeği hazırlanıyor'; if (this.aktif) return this.T.is === 'bekle' ? 'indi, bekliyor' : this.T.is === 'gel' ? 'yolda' : this.T.is === 'kurye' ? 'generali getiriyor' : this.T.is === 'takip' ? 'seni izliyor' : this.T.is === 'gonder' ? (this.evre === 'yerde' ? 'indi, bekliyor' : 'gönderildiği yere uçuyor') : 'hazır'; return H.aktif || !['park', 'bekle'].includes(H.helikopterDurum) || P.binili?.tip === 'heli' ? 'görevde' : 'hazır'; }

  /** @returns {string|null} olmadıysa nedeni */
  cagir() {
    const d = this.durum, o = this.c.oyuncu, H = this.H; if (d === 'yedeği hazırlanıyor') return 'Helikopter düştü, yedeği hazırlanıyor.'; if (d !== 'hazır' && !['takip', 'gonder'].includes(this.T?.is)) return d === 'görevde' ? 'Helikopter şu an görevde.' : 'Helikopter zaten geliyor.';
    if (o.konum.z < -1525 || o.konum.x > 296 || o.konum.x < -1520) return 'Oraya helikopter inemez.'; const y = this.inisYeri(o.konum.x, o.konum.z, 46, 8); if (!y) return 'Yakında inecek düzlük yok, biraz açığa çık.';
    if (!this.aktif) { const b = this.b; b.p.copy(H.helikopter.position); this.P.bekleyen = null; H.helikopterDurum = 'tahliye'; H.helikopter.rotation.order = 'YZX'; Object.assign(this, { hz: V(), by: H.helikopter.rotation.y, w: 0, yunus: 0, yatis: 0, rotor: 0.1, yerde: true, t: 0 }); this._ses = ses.helikopter?.(b.p); this.aktif = true; }
    this.T = { is: 'gel', t: 0 }; this._git(y); return null;
  }
  _havalandir() { if (this.aktif) return true; return this.hazirla(); }
  _musait() { const d = this.durum; if (d === 'yedeği hazırlanıyor') return 'Helikopter düştü, yedeği hazırlanıyor.'; if (!this.aktif && d === 'görevde') return 'Helikopter şu an görevde.'; if (this.T?.is === 'tasi') return 'Zaten içindesin, pilota kendin söyle.'; return this._havalandir() ? null : 'Helikopter şu an hazır değil.'; }
  /** Telsizden: üstünde uçarak seni izler. Araçtayken de hızına uyar. */
  takipEt() { const h = this._musait(); if (h) return h; this.T = { is: 'takip', t: 0 }; this.kom = { tur: 'takip', agl: 30 }; if (this.yerde) { this.evre = 'kalk'; this.t = 0; } else this.evre = 'serbest'; this.c.hud.birlikSesi('Pilot', rastgeleSec(['Anlaşıldı paşam, tepenizdeyim.', 'Peşinizdeyim paşam, siz ilerleyin.', 'Görüyorum sizi paşam, ayrılmam.'])); return null; }
  /** Telsizden: gösterilen yere iner, yeni emre kadar orada durur. */
  suraya(n) { const y = this.inisYeri(n.x, n.z, 60, 0); if (!y) return 'Oraya inecek düzlük yok, başka yer göster.'; const h = this._musait(); if (h) return h; this.T = { is: 'gonder', t: 0 }; this._git(y); this.c.hud.birlikSesi('Pilot', rastgeleSec(['Yeri gördüm paşam, oraya iniyorum.', 'Anlaşıldı paşam, orada bekleyeceğim.'])); return null; }
  usseDon() { if (!this.aktif || this.T?.is === 'tasi') return 'Helikopter zaten üste.'; this.c.filo.indir(this.b); this.c.hud.birlikSesi('Pilot', 'Üsse dönüyorum paşam.'); this._don(); return null; }

  /** Rotorun sığacağı, eğimi az, üstü açık en yakın yer. */
  inisYeri(x0, z0, rEn = 46, rAz = 0) {
    const D = this.D, k = V(), r5 = 5.4;
    for (let r = rAz; r <= rEn; r += 3.5) for (let i = 0, n = Math.max(1, Math.round(r * 0.9)); i < n; i++) {
      const a = i / n * PI * 2 + r, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r; if (x > 292 || x < -1510 || z < -1500 || z > 500) continue; const y = D.yukseklik(x, z); if (Math.abs(D.zemin(x, y + 0.6, z) - y) > 0.35) continue;
      let ok = true; for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (Math.abs(D.yukseklik(x + dx, z + dz) - y) > 0.75) { ok = false; break; } if (!ok) continue; const e = D.enYuksekEngel?.(x, z, r5); if (Number.isFinite(e) && e > y + 0.7) continue; k.set(x, y + 0.7, z); D.carpismaCoz(k, r5, 5, 0); if (Math.hypot(k.x - x, k.z - z) > 0.05) continue; return V(x, y, z);
    }
    return null;
  }
  _git(y) { this.kom = null; this.hedef = y; this.evre = this.yerde ? 'kalk' : 'yol'; this.t = 0; }
  /** Pistte ya da bıraktığın yerde duran makineye pilot geçer: arkaya oturulabilir. */
  hazirla() {
    if (this.aktif) return true; const H = this.H, P = this.P, b = this.b; if (P.heliYok > 0 || !['park', 'bekle'].includes(H.helikopterDurum) || H.aktif) return false; b.p.copy(H.helikopter.position); b.p.y = P.yer(b.p.x, b.p.y, b.p.z) + PAY; P.bekleyen = null; H.helikopterDurum = 'tahliye'; H.helikopter.rotation.order = 'YZX'; b.can = b.enCan; b.canli = true; b.roket = b.T.roket; b.mermi = b.T.mermi; b.gudumlu = b.T.gudumlu; Object.assign(this, { hz: V(), by: H.helikopter.rotation.y, w: 0, yunus: 0, yatis: 0, rotor: 0.25, yerde: true, evre: 'yerde', t: 0, hedef: b.p.clone(), kom: null }); this._ses = ses.helikopter?.(b.p); this.aktif = true; this.T = { is: 'bekle', t: 0 }; return true;
  }
  /** Arkadan verilen söz: yön, dur, çember, yüksel, alçal. */
  soyle(ne, x = null, yon = 1) {
    if (!this.aktif || this.T?.is !== 'tasi') return; const p = this.b.p, hud = this.c.hud, de = (L) => hud.birlikSesi('Pilot', rastgeleSec(L)), yer = this.P.yer(p.x, p.y, p.z), kot = this.kom?.agl ?? Math.max(this.yerde ? 26 : 12, p.y - yer - PAY); if (ne === 'cember' && !x) { de(['Neresi paşam? Yeri gösterin.']); return; }
    const K = this.kom ??= { tur: 'dur', agl: kot }; K.agl = kot; if (ne === 'yon') { K.tur = 'yon'; K.dx = -Math.sin(x); K.dz = -Math.cos(x); de(['O yöne gidiyoruz.', 'Anlaşıldı, burnu çevirdim.', 'Tamam, tutunun.']); } else if (ne === 'dur') { K.tur = 'dur'; de(['Havada bekliyorum.', 'Duruyorum.', 'Asılı kaldım, bakın rahat rahat.']); } else if (ne === 'cember') { K.tur = 'cember'; K.m = x.clone(); K.yon = yon; K.r = kistir(Math.hypot(p.x - x.x, p.z - x.z), 45, 110); de(['Çevresinde dönüyorum, namlular o yanda.', 'Yatıyorum, sıkı tutunun.']); } else if (ne === 'yuksel') { K.agl = Math.min(170, Math.max(K.agl, 14) * 1.35 + 8); de(['Yükseliyorum.', 'Tırmanıyoruz.']); } else if (ne === 'alcal') { K.agl = Math.max(7, K.agl * 0.62 - 3); de(['Alçalıyorum.', 'İniyoruz biraz.']); }
    if (this.evre === 'yerde' || this.yerde) { this.evre = 'kalk'; this.t = 0; } else if (this.evre !== 'kalk') this.evre = 'serbest';
  }
  get durumMetni() { if (!this.aktif) return ''; const K = this.kom; return this.evre === 'kalk' ? 'Kalkıyor' : this.evre === 'yerde' ? 'Yerde, nereye?' : this.evre === 'in' ? 'İniyor' : this.evre === 'yol' ? `Yolda, ${Math.round(Math.hypot(this.hedef.x - this.b.p.x, this.hedef.z - this.b.p.z) / 10) * 10} m` : K?.tur === 'yon' ? 'Gösterdiğin yöne' : K?.tur === 'cember' ? 'Çember çiziyor' : 'Havada bekliyor'; }
  _don() { this.T = { is: 'don', t: 0 }; this._git(this.H.parkNoktasi.clone()); }

  /* ---------------- yolcu ---------------- */
  /** Oyuncu bindi: nereye gidileceği sorulur. */
  bindi() { this.T = { is: 'tasi', t: 0 }; this.P.arka.karsila(); }
  /** Haritadan ya da 1-4 ile yer gösterildi. */
  yolcuHedefi(x, z) {
    if (!this.aktif || this.T?.is !== 'tasi') return false; const y = this.inisYeri(x, z, 60, 0); this.kom = null; if (!y) { this.c.hud.birlikSesi('Pilot', 'Oraya inemem paşam, etrafı dolu.'); return true; }
    this._git(y); this.T.vardi = false; this.c.hud.birlikSesi('Pilot', rastgeleSec(['Anlaşıldı, gidiyoruz.', 'Tamamdır, tutunun.', 'Görüyorum orayı, bırakırım.'])); return true;
  }
  durak(i) { const d = DURAKLAR[i]; if (!d) return; const p = d.x === undefined ? this.H.parkNoktasi : d; if (d.x === undefined && this.aktif && this.T?.is === 'tasi') { this._git(this.H.parkNoktasi.clone()); this.c.hud.birlikSesi('Pilot', 'Üsse dönüyoruz.'); } else this.yolcuHedefi(p.x, p.z); }
  /** Kumanda oyuncuya geçer. */
  birakKumanda() { this.aktif = false; this._sus(); this.T = null; }
  /** Oyuncu indi: askerler de iner, helikopter biraz bekler. */
  indi() { this.c.filo.indir(this.b); this.T = { is: 'bekle', t: 40 }; }

  guncelle(dt) {
    if (!this.aktif) return; const T = this.T, o = this.c.oyuncu, b = this.b; T.t += dt; this._ucur(dt); this._ses?.(b.p); if (!this.aktif) return;
    if (T.is === 'gel') { if (this.evre === 'yerde') { this.T = { is: 'bekle', t: 0 }; this.c.hud.birlikSesi('Pilot', rastgeleSec(['İndim paşam, atlayın!', 'Yerdeyim. Hadi, çabuk!', 'Kapı açık, binin!'])); this._topla(); } else if (o.konum.distanceTo(this.hedef) > 75 && this.evre !== 'in' && T.t > 3) { const y = this.inisYeri(o.konum.x, o.konum.z, 46, 8); T.t = 0; if (y) this._git(y); } }
    else if (T.is === 'bekle') { if (T.t > 75 || (T.t > 12 && o.konum.distanceTo(b.p) > 90)) { this.c.filo.indir(b); this.c.hud.birlikSesi('Pilot', 'Üsse dönüyorum, lazım olursam seslenin.'); this._don(); } }
    else if (T.is === 'tasi') { if (this.evre === 'yerde' && this.hedef && !T.vardi && T.t > 2 && this._ucti) { T.vardi = true; this._ucti = false; this.c.hud.birlikSesi('Pilot', rastgeleSec(['Geldik paşam.', 'İndik. Dikkatli olun.', 'Buyurun, burası.'])); } }
    else if (T.is === 'takip') { if (!this.yerde && this.evre === 'yerde') this.evre = 'serbest'; if (o.konum.z < -1525 && T.t > 5) { T.t = 0; } }
    else if (T.is === 'gonder') { if (this.evre === 'yerde' && !T.vardi && T.t > 2) { T.vardi = true; this.c.hud.birlikSesi('Pilot', rastgeleSec(['Gösterdiğiniz yere indim paşam, bekliyorum.', 'Yerdeyim paşam. Emrinizi bekliyorum.'])); } }
    else if (T.is === 'kurye') { if (this.evre === 'yerde' && !T.vardi) { T.vardi = true; T.t = 0; T.f?.(); } else if (T.vardi && T.t > 6) this._don(); }
    else if (T.is === 'don' && this.evre === 'yerde') { this.aktif = false; this._sus(); this.H.helikopterDurum = 'inis'; this.H.inisSure = 0; }
  }
  /** Peşindeki askerler de binsin; mevzidekiler yerinde kalsın. */
  _topla() { const F = this.c.filo, a = this.b, L = (this.c.birlik?.askerler ?? []).filter((s) => s.canli && s.durumKodu === 'gorevde' && !s._selamAktif && (YANINDA.has(s.emir) || s.orduG?.tur === 'takip') && s.konum.distanceTo(a.p) < 60).slice(0, F.bos(a)); L.forEach((s, i) => F._cagir(s, a, i)); }

  /* ---------------- uçuş ---------------- */
  _ucur(dt) {
    const b = this.b, p = b.p, hz = this.hz, P = this.P, H = this.H, yer = P.yer(p.x, p.y, p.z) + PAY, h = this.hedef, dx = h.x - p.x, dz = h.z - p.z, u = Math.hypot(dx, dz), iyi = Math.min(1, dt * 0.95); this.rotor = Math.min(1, this.rotor + dt * 0.36); const vx0 = hz.x, vz0 = hz.z;
    if (this.evre === 'kalk') { if (this.rotor > 0.75) { this.yerde = false; this._ucti = true; hz.y += (6.5 - hz.y) * Math.min(1, dt * 1.1); if (p.y - yer > 13) this.evre = this.kom ? 'serbest' : 'yol'; } }
    else if (this.evre === 'serbest') this._serbest(dt, p, hz, yer);
    else if (this.evre === 'yol') {
      const v = Math.min(33, Math.sqrt(2 * 3.4 * Math.max(0, u - 0.6))); hz.x += (dx / (u || 1) * v - hz.x) * iyi; hz.z += (dz / (u || 1) * v - hz.z) * iyi; const agl = 12 + 20 * kistir((u - 25) / 110, 0, 1); let ty = -1e9; for (const s of [0, 0.9, 1.9, 3]) ty = Math.max(ty, this._kot(p.x + hz.x * s, p.z + hz.z * s, agl)); hz.y += (kistir((ty - p.y) * 0.85, -8, 11) - hz.y) * Math.min(1, dt * 1.9); if (u < 2.2 && Math.hypot(hz.x, hz.z) < 3.2) this.evre = 'in';
    } else if (this.evre === 'in') { hz.x += (dx * 0.9 - hz.x) * Math.min(1, dt * 2); hz.z += (dz * 0.9 - hz.z) * Math.min(1, dt * 2); const a = p.y - yer; hz.y += (-Math.min(6, 0.9 + a * 0.5) - hz.y) * Math.min(1, dt * 2.2); if (a <= 0.03) { p.y = yer; hz.set(0, 0, 0); this.yerde = true; this.evre = 'yerde'; P._toprak(p, 5); } }
    if (!this.yerde) { p.addScaledVector(hz, dt); if (p.y < yer) { p.y = yer; hz.y = Math.max(0, hz.y); } } else if (this.evre !== 'kalk') { p.y = yer; hz.set(0, 0, 0); }
    const v = Math.hypot(hz.x, hz.z), f = v > 3.5 ? fark(Math.atan2(-hz.z, hz.x), this.by) : 0; this.w += (kistir(f * 1.5, -0.95, 0.95) * (this.yerde ? 0 : 1) - this.w) * Math.min(1, dt * 2.5); this.by += this.w * dt; const ix = Math.cos(this.by), iz = -Math.sin(this.by), il = hz.x * ix + hz.z * iz, iv = ((hz.x - vx0) * ix + (hz.z - vz0) * iz) / Math.max(dt, 1e-3);
    this.yunus += (kistir(-il * 0.0055 - iv * 0.022, -0.3, 0.26) * (this.yerde ? 0 : 1) - this.yunus) * Math.min(1, dt * 2.4); this.yatis += (kistir(-this.w * v * 0.012, -0.42, 0.42) * (this.yerde ? 0 : 1) - this.yatis) * Math.min(1, dt * 2.4);
    const n = H.helikopter; n.visible = true; n.position.copy(p); n.rotation.set(this.yatis, this.by, this.yunus); H._rotorDondur(dt, this.rotor); b.yaw = this.by + PI / 2; b.v = v; b.yerde = this.yerde; b.havadaMi = !this.yerde;
    const agl = p.y - yer; if (agl < 9 && this.rotor > 0.6 && (this._tz = (this._tz ?? 0) - dt) <= 0) { this._tz = 0.12; const q = Math.random() * 6.28; this.c.patlama.toz(p.x + Math.cos(q) * 3.5, yer - PAY + 0.1, p.z + Math.sin(q) * 3.5, 4, 'toprak', { sure: 1.6, hx: Math.cos(q) * 9, hz: Math.sin(q) * 9, hy: 0.6, t: 0.3 * (1 - agl / 9) }); }
  }
  /** Sözle uçuş: yön tutar, asılı kalır ya da bir noktanın çevresinde döner. */
  _serbest(dt, p, hz, yer) {
    const K = this.kom ?? { tur: 'dur', agl: 20 }; let vx = 0, vz = 0; if (K.tur === 'yon') { const s = this.P._sinirla(this.b); vx = s ? s.x * 34 : K.dx * 34; vz = s ? s.z * 34 : K.dz * 34; if (s) { K.dx = s.x; K.dz = s.z; } } else if (K.tur === 'cember') { const dx = p.x - K.m.x, dz = p.z - K.m.z, u = Math.hypot(dx, dz) || 1, c = kistir((u - K.r) / 40, -0.7, 0.7), v = 24; vx = (-dz / u * K.yon - dx / u * c) * v; vz = (dx / u * K.yon - dz / u * c) * v; }
    if (K.tur === 'takip') { const o = this.c.oyuncu.konum, e = this._eo ??= o.clone(); const oh = this._oh ??= V(); oh.lerp(A.copy(o).sub(e).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 60), Math.min(1, dt * 1.6)); e.copy(o); const hx = o.x + oh.x * 0.8 - 17, hz2 = o.z + oh.z * 0.8 + 9, dx = hx - p.x, dz = hz2 - p.z, u = Math.hypot(dx, dz), v = Math.min(52, Math.sqrt(2 * 4 * Math.max(0, u - 5))); vx = oh.x * Math.min(1, 14 / (u + 1)) + dx / (u || 1) * v; vz = oh.z * Math.min(1, 14 / (u + 1)) + dz / (u || 1) * v; const lim = Math.hypot(vx, vz); if (lim > 55) { vx *= 55 / lim; vz *= 55 / lim; } }
    const iyi = Math.min(1, dt * (K.tur === 'dur' ? 0.75 : 0.6)); hz.x += (vx - hz.x) * iyi; hz.z += (vz - hz.z) * iyi; let ty = -1e9; for (const s of [0, 0.9, 1.9, 3]) ty = Math.max(ty, this._kot(p.x + hz.x * s, p.z + hz.z * s, K.agl)); hz.y += (kistir((ty - p.y) * 0.8, -7, 9) - hz.y) * Math.min(1, dt * 1.6); void yer;
  }
  _kot(x, z, agl) { return x < 300 && x > -1540 && z > -1520 && z < 520 ? this.D.guvenliUcusKotu(x, z, agl, 8, 8) : this.P.yer(x, 0, z) + agl; }
}

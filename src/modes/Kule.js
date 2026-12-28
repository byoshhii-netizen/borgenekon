/* ============================================================
   Kule.js — KULEYE ÇIKMAK, KULEDEN BAKMAK

   Merdiven: F ile tutunulur. Eller basamak basamak, sırayla yer
   değiştirir; ayak basamağa bastıkça gövde kalkar.
     W / S            çık, in          Shift + W   hızlı tırman
     sol tık basılı   dikmelerden kayarak in
     Q / E            merdivene tutunup sola, sağa uzan ve bak
     F ya da boşluk   bırak
   Dürbün: platformdaki ayaklı dürbün. Tekerlek büyütür, sol tık
   gördüğün yeri haritaya işaretler, F bırakır.
   ============================================================ */
import * as THREE from 'three';
import { TutunanEller } from '../weapons/Tutunan.js';
import { KULELER, BASAMAK } from '../world/Kuleler.js';
import { kistir, el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { YAKINLIK } from './KuleSabit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), P = V(), YUK = V(0, 1, 0), yum = (x) => { x = kistir(x, 0, 1); return x * x * (3 - 2 * x); }, fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const GOZ = 1.52, UZAN = 0.52, HIZ = { cik: 1.55, kos: 3.1, in: 1.9, kay: 7.4 };

export class Kule {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.m = null; this.db = null; this.L = KULELER.liste; }
  sifirla() { this.birak(true); this.durbunBirak(); }
  get etkin() { return !!(this.m || this.db); }

  /** Yanındaysan ne yapılır? @returns {{tur, kule, metin, p}|null} */
  yakin(o) {
    const k = o.konum, y = o.bakis.yaw, ix = -Math.sin(y), iz = -Math.cos(y); for (const q of this.L) {
      if (q.yikik || Math.abs(k.x - q.x) > 5 || Math.abs(k.z - q.z) > 5) continue; const M = q.merdiven;
      if (Math.abs(k.y - q.ust) < 0.9) { const dx = q.durbun.x - k.x, dz = q.durbun.z - k.z, u = Math.hypot(dx, dz); if (u < YAKINLIK.durbun && (dx * ix + dz * iz) / (u || 1) > 0.55) return { tur: 'kuleDurbun', kule: q, metin: 'DÜRBÜNDEN BAK', p: q.durbun }; const mx = M.dikme.x - k.x, mz = M.dikme.z - k.z, w = Math.hypot(mx, mz); if (w < YAKINLIK.merdiven && (mx * ix + mz * iz) / (w || 1) > 0.35) return { tur: 'merdiven', kule: q, metin: 'MERDİVENDEN İN', p: null, ustten: true }; continue; }
      const u = Math.hypot(M.dikme.x - k.x, M.dikme.z - k.z); if (u < 1.35 && k.y < q.ust - 1.6 && ((M.dikme.x - k.x) * ix + (M.dikme.z - k.z) * iz) / u > 0.3) return { tur: 'merdiven', kule: q, metin: 'MERDİVENE TUTUN', p: null };
    } return null;
  }

  /* ---------------- merdiven ---------------- */
  tut(q, ustten = false) {
    const c = this.c, o = c.oyuncu; if (o.ozel || o.arac) return; this.eller ??= new TutunanEller(c.motor.sahne); this.m = q.merdiven; this.q = q; o.ozel = this; o.yatiyor = o.egilmekIstiyor = o.kosuyor = false; o.egilmeOrani = o.yatmaOrani = o.yanEgim = 0; o.hiz.set(0, 0, 0); c.motor.silahGizle = true; this.s = kistir(ustten ? this.m.ust - 0.75 : Math.max(o.konum.y, this.m.taban) + 0.12, this.m.taban + 0.02, this.m.ust - 0.3);
    this.v = 0; this.uz = 0; this.gir = 0; this.cikis = 0; this.kay = false; this.p0 = c.motor.kamera.position.clone(); this.y0 = o.bakis.yaw; this.kul = {}; this.dgr = 0; o.bakis.pitch = kistir(o.bakis.pitch, -0.6, 0.6); ses.isabet?.('metal', this.m.dikme.clone().setY(this.s + 1)); this._yaz();
  }
  birak(sessiz = false) { if (!this.m) return; const o = this.c.oyuncu, m = this.m; this.m = null; if (o.ozel === this) o.ozel = null; this.eller.kapat(); this.c.motor.silahGizle = document.body.classList.contains('temiz-cekim'); if (!sessiz) { o.konum.set(m.alt.x, this.s, m.alt.z); o.hiz.set(0, 0, 0); o.yerde = false; } o.gozYuksekligi = 1.62; this._yazSil(); }
  _bitti(ust) { const o = this.c.oyuncu, m = this.m; this.birak(true); if (ust) { o.konum.copy(m.cik); o.konum.y = m.ust + 0.02; } else o.konum.set(m.alt.x, m.taban, m.alt.z); o.yerde = true; o.hiz.set(0, 0, 0); }
  bitir() { this.birak(true); this.durbunBirak(); }
  girdi(g) { if (this.db) { this._durbunGirdi(g); return; } if (!this.m) return; if (g.eylemBasildi('etkilesim') || g.eylemBasildi('zipla')) { if (this.cikis) return; if (this.s - this.m.taban < 0.9) this._bitti(false); else this.birak(); } }

  guncelle(o, dt) { if (this.db) this._durbunKare(o, dt); else this._merdivenKare(o, dt); }
  _merdivenKare(o, dt) {
    const c = this.c, g = c.girdi, m = this.m, kam = c.motor.kamera, kapali = c.harita.buyukAcik || c.telsiz.acik, hz = kapali || this.cikis ? { z: 0 } : g.hareketVektoru(), yy = m.yaw; this.gir = Math.min(1, this.gir + dt / 0.38);
    const kay = !kapali && !this.cikis && g.fareTusu(0) && this.gir >= 1; if (kay && !this.kay) ses.isabet?.('metal', o.konum); this.kay = kay; const hiz = kay ? -HIZ.kay : hz.z < -0.2 ? (g.eylem('kos') ? HIZ.kos : HIZ.cik) : hz.z > 0.2 ? -HIZ.in : 0;
    this.v += (hiz - this.v) * Math.min(1, dt * (kay ? 3.2 : 11)); if (this.gir < 1) this.v = 0;
    /* basamak basamak: adım ortasında hızlanır, basınca durulur */ const faz = this.s / BASAMAK, nab = kay ? 1 : 0.55 + 0.9 * Math.sin((faz % 1) * Math.PI) ** 2; if (!this.cikis) this.s += this.v * nab * dt; const adim = Math.floor(faz); if (adim !== this._ad && !kay && Math.abs(this.v) > 0.2) { this._ad = adim; ses.isabet?.('metal', P.set(m.dikme.x, this.s, m.dikme.z)); }
    if (kay) { o.sarsintiEkle(0.02); if ((this._kv = (this._kv ?? 0) - dt) <= 0) { this._kv = 0.05; for (const s of [-1, 1]) c.balistik.parcacikEkle({ konum: V(m.dikme.x + this._sx(s * 0.235), this.s + 1.05, m.dikme.z + this._sz(s * 0.235)), hiz: V((Math.random() - 0.5) * 1.4, 1.6, (Math.random() - 0.5) * 1.4), renk: this._rk ??= new THREE.Color(0xffb45a), boyut: 0.011, sure: 0.22, yercekimi: 0.8, surukleme: 1 }); } }
    if (this.s <= m.taban + 0.02 && this.v <= 0 && this.gir >= 1) { if (kay) { ses.adim?.(true, o.konum); o.sarsintiEkle(0.25); } this._bitti(false); return; } if (this.s >= m.ust - 0.22 && this.v > 0 && !this.cikis) { this.cikis = 1e-4; ses.isabet?.('ahsap', m.cik); }
    /* uzanma: gövde yana kayar, öbür el dikmede kalır */ const yo = kapali || kay || this.cikis ? 0 : (g.eylem('yanSag') ? 1 : 0) - (g.eylem('yanSol') ? 1 : 0); this.uz += (yo - this.uz) * Math.min(1, dt * 6);
    o.bakisGuncelle(dt); const S = 1.25 + Math.abs(this.uz) * 1.15; let f = fark(o.bakis.yaw, yy); if (Math.abs(f) > S) { f = Math.sign(f) * S; o.bakis.yaw = yy + f; } if (this.gir < 1) o.bakis.yaw = this.y0 + fark(yy, this.y0) * yum(this.gir); o.bakis.pitch = kistir(o.bakis.pitch, -1.35, 1.35);
    /* göz */ const sal = Math.sin(faz * Math.PI) * 0.028 * Math.min(1, Math.abs(this.v)), y = this.s + GOZ, uz = this.uz * UZAN; P.set(m.alt.x + this._sx(sal + uz) + this._ix(-0.10), y, m.alt.z + this._sz(sal + uz) + this._iz(-0.10)); let yat = -this.uz * 0.20 + sal * 0.5;
    if (this.cikis) { this.cikis = Math.min(1, this.cikis + dt / 0.85); const t = this.cikis; this.s = m.ust - 0.22; A.set(m.cik.x, m.ust + 1.62, m.cik.z); P.y += Math.sin(Math.min(1, t * 1.4) * Math.PI / 2) * (A.y - P.y); const k = yum((t - 0.25) / 0.75); P.x += (A.x - P.x) * k; P.z += (A.z - P.z) * k; yat = Math.sin(t * Math.PI) * 0.05; o.bakis.pitch += (-0.05 - o.bakis.pitch) * Math.min(1, dt * 3); if (t >= 1) { this._bitti(true); return; } }
    kam.position.lerpVectors(this.p0, P, yum(this.gir)); (this._E ??= new THREE.Euler(0, 0, 0, 'YXZ')).set(o.bakis.pitch, o.bakis.yaw, yat, 'YXZ'); kam.quaternion.setFromEuler(this._E); const sr = o.sarsinti; if (sr > 0.01) kam.position.y += Math.cos(o.sarsintiFaz * 2.3) * sr * 0.02; o.sarsinti += (0 - o.sarsinti) * Math.min(1, dt * 5.2); o.sarsintiFaz += dt * 34; kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); o.konum.set(m.alt.x + this._sx(uz), this.s, m.alt.z + this._sz(uz)); o.hiz.set(0, 0, 0); o.yerde = true; ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, this.D); this._elleriKoy(kam, dt);
  }
  _ix(u) { return -Math.sin(this.m.yaw) * u; } _iz(u) { return -Math.cos(this.m.yaw) * u; } _sx(u) { return Math.cos(this.m.yaw) * u; } _sz(u) { return -Math.sin(this.m.yaw) * u; }
  /** Her el kendi basamağında durur; gövde geçince bir üsttekine uzanır. */
  _elleriKoy(kam, dt) {
    const m = this.m, i = A.set(this._ix(1), 0, this._iz(1)), kay = this.kay, bas0 = m.ust - this.q.boy; this.eller.poz('cubuk'); for (const [t, s, tek] of [['sag', 1, 0], ['sol', -1, 1]]) {
      const omuz = B.copy(kam.position).add(V(this._sx(s * 0.24) - this._ix(0.02), -0.26, this._sz(s * 0.24) - this._iz(0.02))), E = this.kul[t] ??= { r: null, p: V(), a: V(), t: 1 }; let hy, hx = s * 0.13, dik = false;
      if (kay || (this.uz * s < -0.25)) { /* dikmeyi kavra */ dik = true; hy = this.s + (kay ? 1.40 : 1.62); hx = s * 0.235 * (kay ? 1 : 1); if (!kay) hx = -Math.sign(this.uz) * 0.235; }
      else { /* basamak: sağ el çift, sol el tek sayılı olanda */ const u = (this.s + 1.92 + (this.v > 0.3 ? 0.16 : 0) - bas0) / BASAMAK - 1; let n = Math.floor(u); if ((n & 1) !== tek) n--; if (E.r !== null && Math.abs(E.r - n) < 2 && Math.abs(this.v) < 0.3) n = E.r; const en = Math.floor((this.q.boy - 0.02) / BASAMAK) - 1; n = Math.min(n, en - ((en & 1) !== tek ? 1 : 0)); if (n !== E.r) { E.a.copy(E.p); E.t = E.r === null ? 1 : 0; E.r = n; } hy = bas0 + (n + 1) * BASAMAK; }
      if (this.cikis) { /* tutamaklar */ dik = true; hx = s * 0.235; hy = m.ust + 0.62 + (1 - this.cikis) * 0.2; }
      const h = P.set(m.dikme.x + this._sx(hx) - this._ix(0.0), hy, m.dikme.z + this._sz(hx)); if (dik) { E.r = null; E.p.lerp(h, E.p.lengthSq() ? Math.min(1, dt * (kay ? 40 : 14)) : 1); if (kay) E.p.y = h.y; } else { E.t = Math.min(1, E.t + dt / (0.10 + 0.14 / Math.max(0.6, Math.abs(this.v)))); const k = yum(E.t); if (E.t < 1) { E.p.lerpVectors(E.a, h, k); const c = Math.sin(E.t * Math.PI) * 0.085; E.p.x -= i.x * c; E.p.z -= i.z * c; } else E.p.copy(h); }
      const yk = dik ? C1.set(this._sx(-s), 0.08, this._sz(-s)) : YUK; this.eller.yer(t, E.p, i, yk, omuz); if (this.gir < 0.35) this.eller.gizle(t);
    }
  }
  _yaz() { const p = this._ip ??= (() => { const q = el('div', { class: 'kule-ipucu' }); (document.querySelector('#hud') ?? document.body).append(q); return q; })(); p.innerHTML = this.db ? '<b>Tekerlek</b> büyüt <b>Sol tık</b> haritaya işaretle <b>F</b> bırak' : '<b>W S</b> çık, in <b>Shift</b> hızlı <b>Sol tık</b> kayarak in <b>Q E</b> uzan, bak <b>F</b> bırak'; p.style.display = ''; }
  _yazSil() { if (this._ip) this._ip.style.display = 'none'; }

  /* ---------------- ayaklı dürbün ---------------- */
  durbunBin(q) { const c = this.c, o = c.oyuncu; if (o.ozel || o.arac) return; this.db = q; o.ozel = this; o.hiz.set(0, 0, 0); this.bk = this.bk ?? 8; this.dv = 0; c.motor.silahGizle = true; ses.arayuz('sec'); o.konum.copy(q.durbunYer); this._ekran().classList.add('acik'); document.body.classList.add('durbunde'); this._yaz(); }
  durbunBirak() { if (!this.db) return; const o = this.c.oyuncu, kam = this.c.motor.kamera; this.db = null; if (o.ozel === this) o.ozel = null; this.ek.classList.remove('acik'); document.body.classList.remove('durbunde'); this.c.motor.silahGizle = document.body.classList.contains('temiz-cekim'); kam.fov = ayarlar.al('gorusAlani'); kam.updateProjectionMatrix(); this._yazSil(); }
  _ekran() { return this.ek ??= (() => { let s = ''; for (let i = -10; i <= 10; i++) { const x = 500 + i * 26, u = i % 5 ? 7 : 15; s += `<line x1="${x}" y1="${300 - u}" x2="${x}" y2="${300 + u}"/>`; if (i && i % 5 === 0) s += `<text x="${x}" y="334">${Math.abs(i * 2)}</text>`; } for (let i = -5; i <= 5; i++) if (i) s += `<line x1="${i % 5 ? 493 : 485}" y1="${300 + i * 26}" x2="${i % 5 ? 507 : 515}" y2="${300 + i * 26}"/>`; const q = el('div', { class: 'kule-durbun', 'aria-hidden': 'true' }); q.innerHTML = `<svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice"><defs><mask id="kdm"><rect x="-600" y="-400" width="2200" height="1400" fill="#fff"/><circle cx="352" cy="300" r="286" fill="#000"/><circle cx="648" cy="300" r="286" fill="#000"/></mask><radialGradient id="kdg"><stop offset=".80" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></radialGradient></defs><rect x="-600" y="-400" width="2200" height="1400" fill="#020303" mask="url(#kdm)"/><g class="kd-c"><line x1="240" y1="300" x2="760" y2="300"/>${s}</g></svg><div class="kd-yazi"><b></b><span></span></div>`; (document.querySelector('#hud') ?? document.body).append(q); return q; })(); }
  _durbunGirdi(g) {
    if (g.eylemBasildi('etkilesim')) { this.durbunBirak(); return; } if (g.fare.tekerlek) this.bk = kistir(this.bk * (g.fare.tekerlek < 0 ? 1.18 : 0.85), 4, 24); if (g.bubasildi.has('Mouse0') && this.nokta) { this.c.harita.isaretEkle(this.nokta.x, this.nokta.z); ses.arayuz('satin'); this.c.hud.altyazi?.(`${Math.round(this.uz_)} metre, ${this.c.harita._izgaraReferansi(this.nokta.x, this.nokta.z)}. Haritaya işaretledim.`, 2200); }
  }
  _durbunKare(o, dt) {
    const c = this.c, q = this.db, kam = c.motor.kamera, g = c.girdi, k = 1 / Math.max(1, this.bk * 0.55); g.fare.dx *= k; g.fare.dy *= k; o.bakisGuncelle(dt); const yy = q.aci + Math.PI; let f = fark(o.bakis.yaw, yy); if (Math.abs(f) > 2.0) o.bakis.yaw = yy + Math.sign(f) * 2.0; o.bakis.pitch = kistir(o.bakis.pitch, -0.8, 0.9);
    const bf = ayarlar.al('gorusAlani'), hd = 2 * Math.atan(Math.tan(bf * Math.PI / 360) / this.bk) * 180 / Math.PI; if (Math.abs(kam.fov - hd) > 0.02) { kam.fov += (hd - kam.fov) * Math.min(1, dt * 12); kam.updateProjectionMatrix(); } this.dv += dt; const sl = 0.0011; (this._E ??= new THREE.Euler(0, 0, 0, 'YXZ')).set(o.bakis.pitch + Math.sin(this.dv * 1.1) * sl, o.bakis.yaw + Math.sin(this.dv * 0.7) * sl, 0, 'YXZ'); kam.quaternion.setFromEuler(this._E); kam.position.copy(q.durbun).addScaledVector(q.on, 0.62); o.konum.copy(q.durbunYer); o.hiz.set(0, 0, 0); o.yerde = true; kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, this.D);
    if ((this._is = (this._is ?? 0) - dt) <= 0) { this._is = 0.15; const r = c.balistik.isin; r.set(kam.position, o.ileriVektor); r.far = 900; const h = r.intersectObjects(this.D.isinHedefleri, false)[0]; this.nokta = h ? h.point.clone() : null; this.uz_ = h?.distance ?? 0; const b = this.ek.querySelector('.kd-yazi b'), s = this.ek.querySelector('.kd-yazi span'); b.textContent = h ? `${Math.round(h.distance)} m` : 'uzak'; s.textContent = `${this.bk.toFixed(0)} kat, ${Math.round(((-o.bakis.yaw * 180 / Math.PI) % 360 + 360) % 360)}°`; }
  }
  /** Yıkılan binayla birlikte kule de gider; onarılınca döner. */
  yikildi(b, yikik) { for (const q of this.L) if (Math.abs(q.x - b.x) < 1 && Math.abs(q.z - b.z) < 1) { q.yikik = yikik; if (q.akkor) { q.akkor.m.kok.visible = !yikik; if (yikik && this.c.agir.basinda === q.akkor) this.c.agir.in(true); } if (yikik && (this.q === q && this.m || this.db === q)) this.bitir(); } }
}
const C1 = V();

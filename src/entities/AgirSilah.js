/* ============================================================
   AgirSilah.js — DOÇKANIN VE HAVANIN BAŞINDA

   F ile başına geçilir, yine F ile bırakılır. Başındayken oyuncu
   açıktadır: vurulabilir, yalnız önündeki kum torbası korur.

   DOÇKA: fareyle nişan, sol tık ateş, sağ tık gezden bak, R şerit.
   Her atışta mekanizma geri gelir, şerit bir bakla yürür. Uzun
   basınca namlu ısınır, dağılır.

   HAVAN: fare sağa sola borunun yönünü, ileri geri menzili verir.
   Yerdeki halka merminin düşeceği yerdir. Sol tık atar, sağ tık
   düşeceği yere yukarıdan bakar.
   ============================================================ */
import * as THREE from 'three';
import { HILE } from '../core/HileDurumu.js';
import { kistir, el, isaretliRastgele, rastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { tusAdi } from '../core/Input.js';
import { KULELER } from '../world/Kuleler.js';
import { DOCKA, HAVAN, dockaElleri, havanMermisi } from '../world/AgirMevziler.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, A = V(), B = V(), C = V(), YUK = V(0, 1, 0);
const fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SERIT = 50, YEDEK = 400, ARA = 0.105, DOLUM = 5.2, HAVAN_YEDEK = 14, MENZIL = [32, 330];
const TANIM = { hasar: 135, carpanlar: { kafa: 1.8, govde: 1, kol: 0.95, bacak: 0.9 }, menzil: { tam: 220, dusus: 600, enAz: 0.7 }, ses: 'tufek', sinif: 'makineli', zirhDelme: 1 };
const KOVAN = { boy: 0.105, cap: 0.022, renk: 0xb58a2a };

export class AgirSilahlar {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.L = [...(this.D.agirSilahlar ?? []), ...KULELER.liste.filter((k) => k.docka).map((k) => k.docka)]; this.basinda = null; this.ucan = []; this._halkaKur(); this._panelKur(); this.sifirla();
    for (const a of this.L) if (a.tur === 'docka') { a.yaw = a.bak; a.eg = 0.02; this._yaz(a); }
  }
  sifirla() { this.in(true); for (const m of this.ucan) m.n.visible = false; this.ucan.length = 0; for (const a of this.L) { a.mermi = a.tur === 'docka' ? SERIT : HAVAN_YEDEK; a.yedek = YEDEK; a.isi = a.bekle = a.dol = a.tep = a.kay = 0; a.t = 0; a.m.serit?.yaz(a.mermi); } }

  /* ---------------- binme, inme ---------------- */
  yakin(k) { let en = null, u = 1.9; for (const a of this.L) { if (a.kule?.yikik || Math.abs(a.konum.y - k.y) > 1.6) continue; const d = Math.hypot(a.konum.x - k.x, a.konum.z - k.z); if (d < u) { u = d; en = a; } } return en; }
  ad(a) { return a.tur === 'docka' ? 'DOÇKA' : 'HAVAN'; }
  bin(a) {
    const o = this.c.oyuncu; if (!a || this.basinda || o.arac) return false; if (o.oturma) o.kalk(); this.basinda = a; o.arac = this; o.yatiyor = o.egilmekIstiyor = o.kosuyor = false; o.egilmeOrani = o.yatmaOrani = o.yanEgim = 0; o.hiz.set(0, 0, 0); a.geldi = o.konum.clone();
    if (a.tur === 'docka') { o.bakis.yaw = -a.yaw; o.bakis.pitch = a.eg; a.el ??= dockaElleri(a.m); a.el.g.visible = true; } else { const y = -(a.yon ?? 0); o.bakis.yaw = y; this.menzil = a.menzil ?? 120; o.bakis.pitch = 0; this.tepe = 0; this.tepeAcik = false; }
    this._zoom = 0; this.c.motor.silahGizle = true; ses.arayuz('sec'); this._panel.classList.add('acik'); document.body.classList.add('aracta', 'agirda'); document.body.classList.toggle('havanda', a.tur === 'havan'); this._panelYaz(true); return true;
  }
  in(zorla = false) {
    const a = this.basinda; if (!a) return true; void zorla; const o = this.c.oyuncu; this.basinda = null; o.arac = null; if (a.el) a.el.g.visible = false; this.halka.visible = false; this.c.motor.silahGizle = document.body.classList.contains('temiz-cekim'); this._panel.classList.remove('acik'); document.body.classList.remove('aracta', 'agirda', 'havanda');
    const y = this._bak(a), k = A.set(a.konum.x - Math.sin(y) * 1.05, a.konum.y, a.konum.z + Math.cos(y) * 1.05); k.y = a.kule ? a.kule.ust + 0.02 : this.D.zemin(k.x, a.konum.y + 0.5, k.z); this.D.carpismaCoz(k, 0.42, 1.75, 0); o.konum.copy(k); o.hiz.set(0, 0, 0); o.bakis.pitch = 0; const kam = this.c.motor.kamera; kam.fov = ayarlar.al('gorusAlani'); kam.updateProjectionMatrix(); this.c._etkilesimEylem = null; return true;
  }
  /** Dünya yönü: 0 = kuzey (−Z), saat yönü artı. */
  _bak(a) { return a.tur === 'docka' ? a.yaw : a.yon ?? 0; }

  /** Başındayken tuşlar. */
  girdi(g) {
    const a = this.basinda; if (!a) return; if (g.eylemBasildi('etkilesim')) { this.in(); return; }
    if (a.tur === 'docka') { if (g.eylemBasildi('sarjorDegistir')) this._doldur(a); } else if (g.fare.tekerlek) this.menzil = kistir(this.menzil * (g.fare.tekerlek < 0 ? 1.04 : 0.96), ...MENZIL);
    if (g.eylemBasildi('harita')) { this.c.harita.buyukDegistir(); if (this.c.harita.buyukAcik) this.c.girdi.kilidiBirak(); }
  }

  /* ---------------- oyuncu başında (Oyuncu.guncelle yerine) ---------------- */
  oyuncuGuncelle(o, dt) {
    const a = this.basinda, c = this.c, g = c.girdi, kam = c.motor.kamera, kapali = c.harita.buyukAcik || c.telsiz.acik; if (!a) return; o.konum.copy(a.konum); o.hiz.set(0, 0, 0); o.yerde = true; o.gozYuksekligi = 1.5;
    if (a.tur === 'docka') this._dockaKare(a, o, dt, g, kam, kapali); else this._havanKare(a, o, dt, g, kam, kapali);
    o.sarsinti += (0 - o.sarsinti) * Math.min(1, dt * 5.2); o.sarsintiFaz += dt * 34; const s = o.sarsinti; if (s > 0.01) { kam.position.x += Math.sin(o.sarsintiFaz * 1.7) * s * 0.02; kam.position.y += Math.cos(o.sarsintiFaz * 2.3) * s * 0.02; }
    kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, this.D); this._panelYaz();
  }
  _fov(kam, f, dt) { if (Math.abs(kam.fov - f) > 0.04) { kam.fov += (f - kam.fov) * Math.min(1, dt * 11); kam.updateProjectionMatrix(); } }

  _dockaKare(a, o, dt, g, kam, kapali) {
    /* bakış serbest, silah onu ağırlığıyla izler; kol açısı dardır */ const zn = kapali ? 0 : g.fareTusu(2) ? 1 : 0; this._zoom += (zn - this._zoom) * Math.min(1, dt * 10); if (this._zoom > 0.02) { g.fare.dx *= 1 - this._zoom * 0.5; g.fare.dy *= 1 - this._zoom * 0.5; } o.bakisGuncelle(dt);
    let h = fark(-o.bakis.yaw, a.bak); const S = 1.45; if (Math.abs(h) > S) { h = Math.sign(h) * S; o.bakis.yaw = -(a.bak + h); } o.bakis.pitch = kistir(o.bakis.pitch, a.asagi ?? -0.30, 1.15);
    const k = 1 - Math.exp(-dt * 13); a.yaw = a.bak + (fark(a.yaw, a.bak) + (h - fark(a.yaw, a.bak)) * k); a.eg += (o.bakis.pitch - a.eg) * k;
    if (!kapali && !(a.dol > 0)) { if (g.fareTusu(0)) { if (a.mermi > 0) this._dockaAt(a, o); else if (g.bubasildi.has('Mouse0')) { ses.kuruTetik(); this._doldur(a); } } }
    this._yaz(a); a.m.kok.updateWorldMatrix(true, true); const G = DOCKA.goz, z = this._zoom, ic = a.dol > 0 ? yum(0, 0.10, a.dol) * (1 - yum(0.9, 1, a.dol)) : 0;
    a.m.silah.localToWorld(kam.position.set(G[0] + ic * 0.10, G[1] - z * 0.071 + ic * 0.22, G[2] + z * 0.12 + a.tep * 0.018 + ic * 0.24)); const E = this._e ??= new THREE.Euler(0, 0, 0, 'YXZ'); E.set(a.eg - ic * 0.62 + a.tep * 0.004 * (1 - z), -a.yaw + ic * 0.12, 0, 'YXZ'); kam.quaternion.setFromEuler(E); this._fov(kam, ayarlar.al('gorusAlani') * (1 - z * 0.42), dt); this._eller(a, kam);
  }
  _dockaAt(a, o) {
    const c = this.c; if (c.zaman - (a.sonAt ?? -9) < ARA && c.zaman >= (a.sonAt ?? -9)) return; a.sonAt = c.zaman; if (!HILE.mermi) a.mermi--; a.kay = 1; a.m.serit.atilan++; a.tep = 1; a.surgu = 1; a.isi = Math.min(1, a.isi + 0.014); a.m.kok.updateWorldMatrix(true, true);
    const s = a.m.silah, p = s.localToWorld(V(...DOCKA.agiz)), y = V(0, 0, 1).transformDirection(s.matrixWorld), da = HILE.tepmesiz ? 0 : 0.0022 + a.isi * 0.007; o.bakis.pitch += HILE.tepmesiz ? 0 : 0.0022; o.bakis.yaw += HILE.tepmesiz ? 0 : isaretliRastgele(0.0022); o.sarsintiEkle(0.13); ses.atis('docka', p); c.halk?.panik(a.konum, 70);
    c.balistik.parcacikEkle({ konum: p, hiz: y.clone().multiplyScalar(3), renk: this._alev ??= new THREE.Color(0xffc070), boyut: 0.5, sure: 0.05, yercekimi: 0, surukleme: 1 }); if ((a.say = (a.say ?? 0) + 1) % 4 === 0) for (const q of [-1, 1]) c.balistik.parcacikEkle({ konum: p.clone(), hiz: V(-y.z * q * 5, 0.6, y.x * q * 5), renk: this._dmn ??= new THREE.Color(0x9a948a), boyut: 0.35, sure: 0.5, yercekimi: -0.05, surukleme: 3 });
    { const kp = s.localToWorld(V(0, -0.09, 0.08)), sag = V(-1, 0, 0).transformDirection(s.matrixWorld); c.kovanlar?.firlat('docka', KOVAN, kp, sag.multiplyScalar(0.3), YUK.clone().negate(), 0.7); }
    /* mermi gözün baktığı çizgiden gider: gezden bakınca nereyi görüyorsan orası */ const kam = c.motor.kamera, yon = V(0, 0, -1).applyQuaternion(kam.quaternion); if (this.basinda !== a) yon.copy(y); yon.x += isaretliRastgele(da); yon.y += isaretliRastgele(da); yon.z += isaretliRastgele(da); yon.normalize(); const bas = kam.position.clone();
    const ar = c.filo._isin(bas, yon, 700, null); const v = c.balistik.atesEt(bas, yon, { menzil: ar ? ar.u : 700, dusmanlar: c._baglamEk().dusmanlar }); const u = v?.mesafe ?? 1e9;
    if (ar && ar.u < u + 0.5) { const T = ar.arac.T, once = ar.arac.canli; ar.arac.hasarAl(T.tur === 'tank' ? 9 : 62, 'agir'); c.balistik.izEkle(p, ar.nokta); c.balistik.isabetEfekti(ar.nokta, yon.clone().negate(), 'metal'); c.hud.isabetIsareti(once && !ar.arac.canli, false); return; }
    c._atesSonucu({ silah: { tanim: TANIM, anahtar: 'docka' }, yon, vurus: v, baslangic: bas, namluDunya: p }); if (v?.tur === 'dunya' && !v.hava) c.patlama.toz(v.nokta.x, v.nokta.y, v.nokta.z, 0.9, v.yuzey === 'toprak' ? 'toprak' : 'beton', { sure: 0.9, t: 0.5 });
  }
  _doldur(a) { if (a.dol > 0 || a.mermi >= SERIT || a.yedek <= 0) { if (a.yedek <= 0) this.c.hud.altyazi('Şerit kalmadı. Mühimmat biraz sonra gelir.', 1700); return; } a.dol = 0.001; a.dSes = 0; a.kalan = a.mermi; ses.sarjor('cikar'); }
  /** Doçkanın duruşu ve oynayan parçaları. */
  _yaz(a) {
    const m = a.m; m.kule.rotation.y = -fark(a.yaw, a.bak); m.silah.rotation.x = -a.eg; m.silah.position.z = -a.tep * 0.012; const p = a.dol; m.surgu.position.z = -(a.surgu ?? 0) * 0.075;
    if (p > 0) {
      const ac = yum(0.06, 0.16, p) * (1 - yum(0.74, 0.79, p)); m.kapak.rotation.x = 1.25 * ac; const cik = yum(0.20, 0.34, p), gir = yum(0.38, 0.52, p); m.sandik.position.set(p < 0.36 ? cik * 0.10 : (1 - gir) * 0.10, p < 0.36 ? -0.55 * cik : -0.55 * (1 - gir), 0); m.sandik.visible = p < 0.35 || p > 0.37;
      if (p < 0.17) m.serit.yaz(a.kalan); else if (p < 0.53) m.serit.yaz(0); else { m.serit.atilan = 0; m.serit.yaz(SERIT, 0, Math.max(0.001, yum(0.53, 0.70, p))); } const kc = p > 0.83 && p < 0.95 ? Math.sin((p - 0.83) / 0.12 * PI) : 0; m.kurma.position.z = -kc * 0.13; if (kc) m.surgu.position.z = -kc * 0.075;
    } else { m.kapak.rotation.x = 0; m.kurma.position.z = 0; m.sandik.position.set(0, 0, 0); m.sandik.visible = true; m.serit.yaz(a.mermi, a.kay); }
  }
  /** Eller kabzada; şerit değişirken sol el işin peşindedir. */
  _eller(a, kam) {
    const e = a.el; if (!e) return; const p = a.dol, sol = e.sol.grup; e.y0 ??= sol.position.clone(); let h = e.y0;
    if (p > 0) { const D = [[0, ...e.y0], [0.07, -0.10, 0.12, -0.03], [0.17, -0.02, 0.33, -0.03], [0.21, 0.12, -0.08, -0.24], [0.34, 0.05, -0.62, -0.30], [0.38, 0.05, -0.62, -0.30], [0.52, 0.12, -0.08, -0.24], [0.56, 0.12, 0.06, -0.11], [0.70, 0.12, 0.13, 0.02], [0.735, -0.03, 0.33, -0.03], [0.79, -0.08, 0.12, -0.03], [0.84, 0.02, -0.02, 0.14], [0.89, -0.11, -0.02, 0.14], [0.94, 0.02, -0.02, 0.14], [1, ...e.y0]].map((q) => [q[0], q[1].isVector3 ? 0 : q[1], q[2], q[3]]); D[0] = [0, e.y0.x, e.y0.y, e.y0.z]; D[D.length - 1] = [1, e.y0.x, e.y0.y, e.y0.z]; let i = 1; while (i < D.length - 1 && p > D[i][0]) i++; const x = D[i - 1], y = D[i], t = yum(x[0], y[0], p); h = this._eh ??= V(); h.set(x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t, x[3] + (y[3] - x[3]) * t); }
    sol.position.copy(h); for (const [k, s] of [['sag', 1], ['sol', -1]]) e[k].kolBagla(kam.localToWorld(A.set(s * 0.34, -0.42, 0.12)));
  }

  _havanKare(a, o, dt, g, kam, kapali) {
    const f = g.fare, hz = kapali ? 0 : 1, tik = !kapali && g.bubasildi.has('Mouse2'); if (tik) this.tepeAcik = !this.tepeAcik; this.tepe += ((this.tepeAcik ? 1 : 0) - this.tepe) * Math.min(1, dt * 5); const duy = (ayarlar.al('fareHassasiyeti') ?? 1);
    a.yon = (a.yon ?? 0) + f.dx * hz * duy * 0.0011 * (this.tepeAcik ? 0.7 : 1); this.menzil = kistir(this.menzil * (1 - f.dy * hz * duy * 0.0021), ...MENZIL); { const v = kapali ? { x: 0, z: 0 } : g.hareketVektoru(); a.yon += v.x * dt * 0.25; this.menzil = kistir(this.menzil - v.z * dt * 34, ...MENZIL); } a.menzil = this.menzil; o.bakis.yaw = -a.yon; o.bakis.pitch = 0;
    a.eg0 = this._yukselis(this.menzil); a.gYon = (a.gYon ?? a.yon) + fark(a.yon, a.gYon ?? a.yon) * Math.min(1, dt * 6); a.gEg = (a.gEg ?? a.eg0) + (a.eg0 - (a.gEg ?? a.eg0)) * Math.min(1, dt * 6); a.m.kok.rotation.y = PI - a.gYon; a.m.egim(a.gEg);
    const n = this._dusus(a, this.menzil, a.yon, this._n ??= V()); this.halka.visible = true; this.halka.position.copy(n).y += 0.25; this.halka.children[0].rotation.z += dt * 0.6; const uz = Math.hypot(kam.position.x - n.x, kam.position.z - n.z); this.halka.scale.setScalar(this.tepeAcik ? 1 : kistir(uz / 60, 1, 2.6));
    if (!kapali && g.bubasildi.has('Mouse0')) this._havanAt(a);
    /* göz: borunun solunda arkada; sağ tıkta düşüş yerinin üstünde */ const s = Math.sin(a.yon), c = Math.cos(a.yon), t = this.tepe * this.tepe * (3 - 2 * this.tepe); B.set(a.konum.x - s * 1.45 - c * 0.42, a.konum.y + 1.92, a.konum.z + c * 1.45 - s * 0.42); C.set(n.x - s * 20, n.y + 44, n.z + c * 20); kam.position.copy(B).lerp(C, t); if (t > 0.02 && t < 0.98) kam.position.y += Math.sin(t * PI) * 40;
    const E = this._e ??= new THREE.Euler(0, 0, 0, 'YXZ'), p1 = -0.20 + kistir((this.menzil - 120) / 210, -1, 1) * 0.12, p2 = -Math.atan2(44, 20); E.set(p1 + (p2 - p1) * t, -a.yon, 0, 'YXZ'); kam.quaternion.setFromEuler(E); this._fov(kam, ayarlar.al('gorusAlani'), dt);
  }
  _yukselis(R) { return 90 - Math.asin(kistir(R / (MENZIL[1] * 1.06), 0, 1)) * 90 / PI; }
  _dusus(a, R, yon, n) { n.set(a.konum.x + Math.sin(yon) * R, 0, a.konum.z - Math.cos(yon) * R); n.y = this.D.arazi.yukseklik(n.x, n.z); return n; }
  _havanAt(a) {
    if (a.bekle > 0) return; if (a.mermi <= 0) { this.c.hud.altyazi('Mermi bitti. Sandıktan yenisi çıkarılıyor.', 1700); return; } if (!HILE.mermi) a.mermi--; a.bekle = 1.9; a.t = 0; a.at = { R: this.menzil, yon: a.yon, atildi: false }; (a.sar ??= (() => { const n = havanMermisi(); this.D.kok.add(n); return n; })()).visible = true; ses.sarjor('tak');
  }
  /** Mermi borudan çıktı. */
  _havanCik(a) {
    const c = this.c, p = a.m.agiz(V()), { R, yon } = a.at, r = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (0.8 + R * 0.012), n = this._dusus(a, R, yon, V()); n.x += Math.cos(r) * d; n.z += Math.sin(r) * d; n.y = this.D.arazi.yukseklik(n.x, n.z); const y = V(0, 1, 0).transformDirection(a.m.boru.matrixWorld);
    let m = this.ucan.find((q) => q.bos) ?? null; if (!m) { m = { n: havanMermisi() }; this.D.kok.add(m.n); this.ucan.push(m); } Object.assign(m, { bos: false, p0: p, p1: n, t: 0, T: 2.3 + R * 0.011, H: R * 0.25 * Math.tan(this._yukselis(R) * PI / 180), ben: this.basinda === a }); m.n.visible = true; m.n.position.copy(p);
    a.tep = 1; ses.patlama?.(p, 0.5); c.patlama.namlu(p, y, 0.7); if (this.basinda === a) c.oyuncu.sarsintiEkle(0.55); for (let i = 0; i < 6; i++) { const q = i * 1.05; c.patlama.toz(a.konum.x + Math.cos(q) * 0.9, a.konum.y + 0.05, a.konum.z + Math.sin(q) * 0.9, 1.0, 'toprak', { sure: 1.1, hx: Math.cos(q) * 2.4, hz: Math.sin(q) * 2.4, hy: 0.3, t: 0.4 }); }
  }

  /* ---------------- her kare ---------------- */
  guncelle(dt) {
    if ((this._gz = (this._gz ?? 0) - dt) <= 0) { this._gz = 0.5; const k = this.c.motor.kamera.position; for (const a of this.L) if (a.kule) a.m.kok.visible = !a.kule.yikik && (Math.hypot(a.konum.x - k.x, a.konum.z - k.z) < 190 || a === this.basinda); }
    for (const a of this.L) {
      a.tep = Math.max(0, a.tep - dt * (a.tur === 'docka' ? 12 : 4)); a.isi = Math.max(0, a.isi - dt * 0.09);
      if (a.tur === 'docka') {
        const oynar = a.kay > 0 || a.surgu > 0 || a.dol > 0 || a.tep > 0; a.kay = Math.max(0, a.kay - dt / 0.07); a.surgu = Math.max(0, (a.surgu ?? 0) - dt / 0.08);
        if (a.dol > 0) { a.dol += dt / DOLUM; if (a.dSes < 1 && a.dol > 0.46) { a.dSes = 1; ses.sarjor('tak'); } if (a.dSes < 2 && a.dol > 0.77) { a.dSes = 2; ses.sarjor('tak'); } if (a.dSes < 3 && a.dol > 0.86) { a.dSes = 3; ses.sarjor('kurma'); } if (a.dol >= 1) { a.dol = 0; const n = Math.min(SERIT - a.mermi, a.yedek); a.mermi += n; if (!HILE.mermi) a.yedek -= n; } } else if (a.mermi === 0 && a.yedek > 0 && this.basinda === a) this._doldur(a);
        if (a.isi > 0.45 && (a.dmn = (a.dmn ?? 0) - dt) <= 0) { a.dmn = 0.12; const p = a.m.silah.localToWorld(A.set(0, 0.07, 0.6 + Math.random() * 0.6)); this.c.balistik.parcacikEkle({ konum: p, hiz: V(isaretliRastgele(0.1), 0.5, 0), renk: this._dmn ??= new THREE.Color(0x9a948a), boyut: 0.10 + a.isi * 0.12, sure: 0.8, yercekimi: -0.04, surukleme: 1.2, saydam: 0.5 }); }
        if (oynar && this.basinda !== a) this._yaz(a); if (this.basinda !== a && a.yedek < YEDEK) a.yedek = Math.min(YEDEK, a.yedek + dt * 2.5);
      } else {
        if (a.bekle > 0) { a.bekle -= dt; const t = a.t += dt, at = a.at, n = a.sar; if (at && !at.atildi) { a.m.kok.updateWorldMatrix(true, true); /* el mermiyi ağza getirir, bırakır, boruya kayar */ const L = HAVAN.L, u = yum(0, 0.42, t), h = t < 0.55 ? L + 0.42 - u * 0.24 : L + 0.18 - ((t - 0.55) / 0.30) ** 2 * (L - 0.1); a.m.boru.localToWorld(n.position.set((1 - u) * 0.30, h, (1 - u) * -0.18)); a.m.boru.getWorldQuaternion(n.quaternion); if (t > 0.85) { at.atildi = true; n.visible = false; this._havanCik(a); } } }
        a.m.boru.position.y = HAVAN.dip - a.tep * 0.035; if (a.mermi < HAVAN_YEDEK) { a.ik = (a.ik ?? 0) + dt; if (a.ik > 11) { a.ik = 0; a.mermi++; } }
      }
    }
    for (const m of this.ucan) {
      if (m.bos) continue; m.t += dt; const u = m.t / m.T, h = (q, o) => { o.copy(m.p0).lerp(m.p1, q); o.y += 4 * m.H * q * (1 - q); return o; }; if (u < 1) { h(u, m.n.position); h(Math.min(1, u + 0.01), A).sub(m.n.position).normalize(); m.n.quaternion.setFromUnitVectors(YUK, A); if (!m.isl && m.T - m.t < 0.9) { m.isl = true; ses.vizilti?.(m.p1); } continue; }
      m.bos = true; m.isl = false; m.n.visible = false; this.patla(m.p1.clone(), 9.5, 230, 'havan', m.ben);
    }
  }
  /** Ortak patlama: görüntü, düşman, dost, oyuncu, araç, yapı. */
  patla(p, R, h, ad, ben = true, { zemin = 'toprak', yikim = 420 } = {}) {
    const c = this.c; if (ben) c._benAttim = c.zaman; c.havaDestegi._patlamaEfekti(p, R, { zemin }); c._patlama(p); c.yikim?.vur(p, yikim); if (p.z < -300) c.maresal.vurus(p, R, h); const v = c.dalgalar.alanHasari(p, R, h, {}); let olen = 0; for (const q of v) if (q.sonuc?.oldurdu) { olen++; if (ben) c._dusmanOldu(q.dusman, ad, false); else c.dalgalar.oldurmeKaydet(q.dusman); } if (ben && v.length) c.hud.isabetIsareti(olen > 0, false);
    for (const s of c.birlik?.askerler ?? []) if (s.canli && s.durumKodu === 'gorevde' && !s.siginakIzni) { const u = s.konum.distanceTo(p); if (u < R * 0.75) s._vuran?.(h * 0.55 * (1 - u / R), p, 'patlama'); }
    const u = c.oyuncu.konum.distanceTo(p); if (u < 60) c.oyuncu.sarsintiEkle(kistir(1.3 - u / 50, 0.05, 1.2)); if (u < R) c.oyuncu.hasarAl(h * 0.55 * (1 - u / R), p.clone(), 'patlama'); return olen;
  }

  /* ---------------- işaret halkası, gösterge ---------------- */
  _halkaKur() { const g = this.halka = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false }), d = new THREE.Group(); d.rotation.x = -PI / 2; for (let i = 0; i < 4; i++) d.add(new THREE.Mesh(new THREE.RingGeometry(4.6, 5.0, 14, 1, i * PI / 2 + 0.18, PI / 2 - 0.36), m)); d.add(new THREE.Mesh(new THREE.RingGeometry(0.25, 0.55, 18), m)); g.add(d); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 16, 6, 1, true).translate(0, 8, 0), new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false, fog: false })); g.add(s); g.visible = false; g.traverse((n) => { n.raycast = () => {}; n.renderOrder = 9; n.frustumCulled = false; }); this.D.kok.add(g); }
  _panelKur() { const p = this._panel = el('div', { class: 'arac-panel agir-panel' }); p.innerHTML = '<div class="ap-ust"><b></b><i></i></div><div class="ap-hiz"><span></span><small></small></div><div class="ap-tus"></div>'; (document.querySelector('#hud') ?? document.body).append(p); this._pB = p.querySelector('b'); this._pI = p.querySelector('i'); this._pS = p.querySelector('.ap-hiz span'); this._pK = p.querySelector('small'); this._pT = p.querySelector('.ap-tus'); }
  _panelYaz(bas = false) {
    const a = this.basinda; if (!a) return; const yaz = (n, t) => { if (n.textContent !== t) n.textContent = t; }, D = a.tur === 'docka'; if (bas) { const T = (k, m) => `<span><kbd>${k}</kbd>${m}</span>`; this._pT.innerHTML = D ? T('Sol tık', 'Ateş') + T('Sağ tık', 'Gezden bak') + T(tusAdi(ayarlar.al('sarjorDegistir')), 'Yeni şerit') + T(tusAdi(ayarlar.al('etkilesim')), 'Bırak') : T('Fare', 'Yön ve menzil') + T('Sol tık', 'At') + T('Sağ tık', 'Yukarıdan bak') + T(tusAdi(ayarlar.al('etkilesim')), 'Bırak'); const y = this._pT; y.style.animation = 'none'; void y.offsetWidth; y.style.animation = ''; }
    yaz(this._pB, D ? 'Doçka' : 'Havan'); if (D) { yaz(this._pS, String(a.mermi)); yaz(this._pK, `/ ${Math.floor(a.yedek)}`); yaz(this._pI, a.dol > 0 ? 'Şerit yatırılıyor' : a.isi > 0.75 ? 'Namlu kızgın' : ''); } else { yaz(this._pS, String(Math.round(this.menzil))); yaz(this._pK, 'm menzil'); yaz(this._pI, `${a.mermi} mermi, yükseliş ${Math.round(a.gEg ?? 60)}°`); }
  }
}
void rastgele;

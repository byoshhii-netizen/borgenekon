/* ============================================================
   AgirSilah.js — AKKORUN VE HAVANIN BAŞINDA

   F ile başına geçilir, yine F ile bırakılır. Başındayken oyuncu
   açıktadır: vurulabilir, yalnız önündeki kum torbası korur.

   AKKOR: çift döner namlulu uçaksavar. Fareyle nişan, sol tık ateş
   (namlular önce hızlanır), sağ tık yakınlaştırır, R tambur değişir.
   Uçak görünce camda karesi çıkar; halka, merminin uçakla buluşacağı
   yerdir: halkaya ateş et. Isınınca kısa süre susar.
   Başında kimse yokken Akkor kendi radarıyla gelen uçağa ateş eder.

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
import { AKKOR, HAVAN, akkorElleri, havanMermisi } from '../world/AgirMevziler.js';
import { IsinIzi } from './IsinIzi.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, A = V(), B = V(), C = V(), YUK = V(0, 1, 0);
const BOS = () => {};
const fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAMBUR = AKKOR.tambur, YEDEK = 3000, ARA = 0.04, DOLUM = 3.4, MERMI_HIZ = 900, UFUK = 760, OTO = 330, HAVAN_YEDEK = 14, MENZIL = [32, 330];
const TANIM = { hasar: 78, carpanlar: { kafa: 1.8, govde: 1, kol: 0.95, bacak: 0.9 }, menzil: { tam: 320, dusus: 760, enAz: 0.75 }, ses: 'tufek', sinif: 'makineli', zirhDelme: 1 };
const KOVAN = { boy: 0.102, cap: 0.030, renk: 0xb58a2a };

export class AgirSilahlar {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.L = [...(this.D.agirSilahlar ?? []), ...KULELER.liste.filter((k) => k.akkor).map((k) => k.akkor)]; this.basinda = null; this.ucan = []; this.iz = new IsinIzi(this.D.kok); this._halkaKur(); this._panelKur(); this._nisanKur(); this.sifirla();
    for (const a of this.L) if (a.tur === 'akkor') { a.yaw = a.bak; a.eg = 0.02; this._yaz(a); }
  }
  sifirla() { this.in(true); for (const m of this.ucan) m.n.visible = false; this.ucan.length = 0; for (const a of this.L) { a.mermi = a.tur === 'akkor' ? TAMBUR : HAVAN_YEDEK; a.yedek = YEDEK; a.isi = a.bekle = a.dol = a.tep = a.don = a.donA = 0; a.t = 0; a.kiz = false; a.oto = null; a.ses?.(); a.ses = null; } this.iz.sifirla(); }

  /* ---------------- binme, inme ---------------- */
  yakin(k) { let en = null, u = 1.9; for (const a of this.L) { if (a.kule?.yikik || Math.abs(a.konum.y - k.y) > 1.6) continue; const d = Math.hypot(a.konum.x - k.x, a.konum.z - k.z); if (d < u) { u = d; en = a; } } return en; }
  ad(a) { return a.tur === 'akkor' ? 'AKKOR' : 'HAVAN'; }
  bin(a) {
    const o = this.c.oyuncu; if (!a || this.basinda || o.arac) return false; if (o.oturma) o.kalk(); this.basinda = a; o.arac = this; o.yatiyor = o.egilmekIstiyor = o.kosuyor = false; o.egilmeOrani = o.yatmaOrani = o.yanEgim = 0; o.hiz.set(0, 0, 0); a.geldi = o.konum.clone();
    if (a.tur === 'akkor') { o.bakis.yaw = -a.yaw; o.bakis.pitch = a.eg; a.el ??= akkorElleri(a.m); a.el.g.visible = true; } else { const y = -(a.yon ?? 0); o.bakis.yaw = y; this.menzil = a.menzil ?? 120; o.bakis.pitch = 0; this.tepe = 0; this.tepeAcik = false; }
    this._zoom = 0; this.c.motor.silahGizle = true; ses.arayuz('sec'); this._panel.classList.add('acik'); document.body.classList.add('aracta', 'agirda'); document.body.classList.toggle('havanda', a.tur === 'havan'); this._panelYaz(true); return true;
  }
  in(zorla = false) {
    const a = this.basinda; if (!a) return true; void zorla; const o = this.c.oyuncu; this.basinda = null; o.arac = null; this._nisan.style.display = 'none'; if (a.el) a.el.g.visible = false; this.halka.visible = false; this.c.motor.silahGizle = document.body.classList.contains('temiz-cekim'); this._panel.classList.remove('acik'); document.body.classList.remove('aracta', 'agirda', 'havanda');
    const y = this._bak(a), k = A.set(a.konum.x - Math.sin(y) * 1.05, a.konum.y, a.konum.z + Math.cos(y) * 1.05); k.y = a.kule ? a.kule.ust + 0.02 : this.D.zemin(k.x, a.konum.y + 0.5, k.z); this.D.carpismaCoz(k, 0.42, 1.75, 0); o.konum.copy(k); o.hiz.set(0, 0, 0); o.bakis.pitch = 0; const kam = this.c.motor.kamera; kam.fov = ayarlar.al('gorusAlani'); kam.updateProjectionMatrix(); this.c._etkilesimEylem = null; return true;
  }
  /** Dünya yönü: 0 = kuzey (−Z), saat yönü artı. */
  _bak(a) { return a.tur === 'akkor' ? a.yaw : a.yon ?? 0; }

  /** Başındayken tuşlar. */
  girdi(g) {
    const a = this.basinda; if (!a) return; if (g.eylemBasildi('etkilesim')) { this.in(); return; }
    if (a.tur === 'akkor') { if (g.eylemBasildi('sarjorDegistir')) this._doldur(a); } else if (g.fare.tekerlek) this.menzil = kistir(this.menzil * (g.fare.tekerlek < 0 ? 1.04 : 0.96), ...MENZIL);
    if (g.eylemBasildi('harita')) { this.c.harita.buyukDegistir(); if (this.c.harita.buyukAcik) this.c.girdi.kilidiBirak(); }
  }

  /* ---------------- oyuncu başında (Oyuncu.guncelle yerine) ---------------- */
  oyuncuGuncelle(o, dt) {
    const a = this.basinda, c = this.c, g = c.girdi, kam = c.motor.kamera, kapali = c.harita.buyukAcik || c.telsiz.acik; if (!a) return; o.konum.copy(a.konum); o.hiz.set(0, 0, 0); o.yerde = true; o.gozYuksekligi = 1.5;
    if (a.tur === 'akkor') this._akkorKare(a, o, dt, g, kam, kapali); else this._havanKare(a, o, dt, g, kam, kapali);
    o.sarsinti += (0 - o.sarsinti) * Math.min(1, dt * 5.2); o.sarsintiFaz += dt * 34; const s = o.sarsinti; if (s > 0.01) { kam.position.x += Math.sin(o.sarsintiFaz * 1.7) * s * 0.02; kam.position.y += Math.cos(o.sarsintiFaz * 2.3) * s * 0.02; }
    kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, this.D); this._panelYaz();
  }
  _fov(kam, f, dt) { if (Math.abs(kam.fov - f) > 0.04) { kam.fov += (f - kam.fov) * Math.min(1, dt * 11); kam.updateProjectionMatrix(); } }

  /** Gökte ateş edilebilecek her şey. */
  _hava() { const c = this.c, L = this._hl ??= []; L.length = 0; for (const h of c.maresal.havaAraclari) if (h.havada && h.canli) L.push(h); return L; }
  /** Uçağın hızı konumundan ölçülür: önleme noktası ona göre bulunur. */
  _izle(dt) { this._izT = (this._izT ?? 0) + dt; if (this._izT < 0.05) return; const s = this._izT; this._izT = 0; for (const h of this._hava()) { const q = h._akk ??= { p: h.p.clone(), v: V() }; B.copy(h.p).sub(q.p).multiplyScalar(1 / s); if (B.lengthSq() < 160000) q.v.lerp(B, 0.35); q.p.copy(h.p); } }
  _onle(h, p, o) { const v = h._akk?.v; o.copy(h.p); if (!v) return o; for (let i = 0; i < 2; i++) { const t = o.distanceTo(p) / MERMI_HIZ; o.copy(h.p).addScaledVector(v, t); } return o; }

  _akkorKare(a, o, dt, g, kam, kapali) {
    /* bakış serbest, motorlu kule hızla izler */ const zn = kapali ? 0 : g.fareTusu(2) ? 1 : 0; this._zoom += (zn - this._zoom) * Math.min(1, dt * 11); if (this._zoom > 0.02) { g.fare.dx *= 1 - this._zoom * 0.6; g.fare.dy *= 1 - this._zoom * 0.6; } o.bakisGuncelle(dt);
    let h = fark(-o.bakis.yaw, a.bak); const S = a.kule ? 1.45 : 2.2; if (Math.abs(h) > S) { h = Math.sign(h) * S; o.bakis.yaw = -(a.bak + h); } o.bakis.pitch = kistir(o.bakis.pitch, a.asagi ?? -0.30, 1.35);
    const k = 1 - Math.exp(-dt * 16); a.yaw = a.bak + (fark(a.yaw, a.bak) + (h - fark(a.yaw, a.bak)) * k); a.eg += (o.bakis.pitch - a.eg) * k; const tetik = !kapali && !(a.dol > 0) && !a.kiz && g.fareTusu(0) && a.mermi > 0; a.donA = tetik || (zn && this._hava().length) ? 1 : 0; if (!kapali && g.bubasildi.has('Mouse0') && a.mermi <= 0 && !(a.dol > 0)) { ses.kuruTetik(); this._doldur(a); }
    if (tetik && a.don > 0.82) { a.atT = (a.atT ?? 0) + dt; let n = 0; while (a.atT >= ARA && n++ < 5) { a.atT -= ARA; this._akkorAt(a, o); } a.ates = 0.09; } else a.atT = 0;
    this._yaz(a); a.m.kok.updateWorldMatrix(true, true); const G = AKKOR.goz, z = this._zoom, t = a.tep;
    a.m.silah.localToWorld(kam.position.set(G[0] + Math.sin(this.c.zaman * 91) * 0.0016 * t, G[1] - z * 0.052 + Math.sin(this.c.zaman * 113) * 0.0018 * t, G[2] + z * 0.30 + t * 0.012)); const E = this._e ??= new THREE.Euler(0, 0, 0, 'YXZ'); E.set(a.eg, -a.yaw, Math.sin(this.c.zaman * 77) * 0.0016 * t, 'YXZ'); kam.quaternion.setFromEuler(E); this._fov(kam, ayarlar.al('gorusAlani') * (1 - z * 0.56), dt); this._eller(a, kam); kam.updateMatrixWorld(); this._nisanYaz(a, kam);
  }
  /** İki namlu demetinden birer mermi: tek isabet hesabı, iki ışın. */
  _akkorAt(a, o) {
    const c = this.c; if (!HILE.mermi) a.mermi = Math.max(0, a.mermi - 2); a.tep = 1; a.isi = Math.min(1, a.isi + 0.0068); if (a.isi >= 1 && !HILE.tepmesiz) { a.kiz = true; c.hud.altyazi('Namlular kızdı, soğuyor.', 1500); } o.sarsintiEkle(0.035); a.say = (a.say ?? 0) + 1; if (a.say % 12 === 1) { c.halk?.panik(a.konum, 70); c._benAttim = c.zaman; }
    const kam = c.motor.kamera, da = HILE.tepmesiz ? 0 : 0.0016 + a.isi * 0.0026, yon = V(isaretliRastgele(da), isaretliRastgele(da), -1).normalize().applyQuaternion(kam.quaternion), bas = kam.position.clone();
    /* gökteki hedef: mermi uçağa varana kadar uçak yol alır, buluşma noktasına bakılır */
    let hv = null, hu = UFUK; for (const h of this._hava()) { const n = this._onle(h, bas, A), u = n.distanceTo(bas); if (u > UFUK + 120 || u > hu) continue; const t = B.copy(n).sub(bas).dot(yon); if (t < 0) continue; if (B.addScaledVector(yon, -t).length() < 4.2 + u * 0.012) { hv = h; hu = t; } }
    const ar = hv ? null : c.filo._isin(bas, yon, UFUK, null), v = hv ? null : c.balistik.atesEt(bas, yon, { menzil: ar ? ar.u : UFUK, dusmanlar: c._baglamEk().dusmanlar }), u = hv ? hu : ar && ar.u < (v?.mesafe ?? 1e9) + 0.5 ? ar.u : v?.mesafe ?? UFUK, son = V().copy(bas).addScaledVector(yon, u); this._cift(a, son, u);
    if (hv) { this._havaIsabet(hv, 20, son); const dst = !hv.canli; c.hud.isabetIsareti(dst, false); return; }
    if (ar && u === ar.u) { const once = ar.arac.canli; ar.arac.hasarAl(ar.arac.T.tur === 'tank' ? 7 : 46, 'agir'); c.balistik.isabetEfekti(ar.nokta, yon.clone().negate(), 'metal'); c.hud.isabetIsareti(once && !ar.arac.canli, false); return; }
    if (!v) { if (a.say % 5 === 0) this._havaPatlak(son); return; }
    if (v.hava) { v.hava.hasarAl(20); c.balistik.isabetEfekti(v.nokta, v.normal, 'metal'); c.hud.isabetIsareti(v.hava.can <= 0, false); return; }
    const eski = c.balistik.izEkle; c.balistik.izEkle = BOS; try { c._atesSonucu({ silah: { tanim: TANIM, anahtar: 'akkor' }, yon, vurus: v, baslangic: bas, namluDunya: this._np }); } finally { c.balistik.izEkle = eski; }
    if (v.tur === 'dunya' && a.say % 3 === 0) { c.patlama.toz(v.nokta.x, v.nokta.y, v.nokta.z, 1.0, v.yuzey === 'toprak' ? 'toprak' : 'beton', { sure: 0.8, t: 0.5 }); for (const q of c.dalgalar.alanHasari(v.nokta, 2.4, 60, {})) if (q.sonuc?.oldurdu) c._dusmanOldu(q.dusman, 'akkor', false); }
  }
  /** İki demetten çıkan ışınlar hedefte birleşir; alev, kovan, duman. */
  _cift(a, son, u) {
    const s = a.m.silah, b = this.c.balistik; for (const q of [-1, 1]) { const p = s.localToWorld(V(q * AKKOR.x, 0, AKKOR.agiz[2])), y = V().copy(son).sub(p), L = y.length(); y.multiplyScalar(1 / Math.max(L, 0.01)); if (L > 3) this.iz.at(p, y, L); this._np = p; if ((a.say + (q > 0 ? 1 : 0)) % 2 === 0) { b.parcacikEkle({ konum: p, hiz: y.clone().multiplyScalar(5), renk: this._alev ??= new THREE.Color(0xffb060), boyut: rastgele(0.34, 0.6), sure: 0.045, yercekimi: 0, surukleme: 1 }); } }
    if (a.say % 4 === 0) { const x = a.say % 8 ? -1 : 1, kp = s.localToWorld(V(x * AKKOR.x, -0.16, -0.10)); this.c.kovanlar?.firlat('akkor', KOVAN, kp, V(x, 0, -0.3).transformDirection(s.matrixWorld).multiplyScalar(0.5), YUK.clone().negate(), 0.8); } void u;
  }
  _havaIsabet(h, hasar, p) { const b = this.c.balistik; h.hasarAl(hasar, 'ucaksavar'); for (let i = 0; i < 2; i++) b.parcacikEkle({ konum: p.clone().lerp(h.p, 0.6).add(V(isaretliRastgele(2), isaretliRastgele(1.4), isaretliRastgele(2))), hiz: V(isaretliRastgele(9), isaretliRastgele(9), isaretliRastgele(9)), renk: this._kiv ??= new THREE.Color(0xffd080), boyut: rastgele(0.6, 1.1), sure: 0.22, yercekimi: 0.4, surukleme: 1 }); }
  /** Boşa giden mermi menzil sonunda kendini patlatır. */
  _havaPatlak(p) { this.patlak ??= []; if (this.patlak.length < 24) this.patlak.push({ p: p.clone(), t: this.iz.t + UFUK / 720 }); }

  /** Başında kimse yokken: radarın gördüğü uçağa kısa seriler. */
  _otomatik(a, dt) {
    let h = a.oto; if (h && !(h.havada && h.canli && h.p.distanceTo(a.konum) < OTO + 40)) h = a.oto = null;
    if (!h && (a.oT = (a.oT ?? rastgele(0, 0.6)) - dt) <= 0) { a.oT = 0.5; let en = OTO; for (const q of this._hava()) { const d = q.p.distanceTo(a.konum), y = Math.abs(fark(Math.atan2(q.p.x - a.konum.x, -(q.p.z - a.konum.z)), a.bak)); if (d < en && y < (a.kule ? 1.4 : 2.2) && this.L.filter((z) => z !== a && z.oto === q).length < 4) { en = d; h = q; } } a.oto = h; a.oS = rastgele(0.3, 0.9); }
    if (!h) { a.donA = 0; const f = Math.sin(this.c.zaman * 0.11 + a.konum.x) * 0.5; if (Math.hypot(a.konum.x - this.c.oyuncu.konum.x, a.konum.z - this.c.oyuncu.konum.z) < 120) { a.yaw += (a.bak + f - a.yaw) * Math.min(1, dt * 0.35); a.eg += (0.24 - a.eg) * Math.min(1, dt * 0.6); return true; } return false; }
    const p = B.copy(a.konum); p.y += AKKOR.muylu; const n = this._onle(h, p, A), d = n.distanceTo(p), yw = a.bak + kistir(fark(Math.atan2(n.x - p.x, -(n.z - p.z)), a.bak), a.kule ? -1.45 : -2.2, a.kule ? 1.45 : 2.2), eg = kistir(Math.atan2(n.y - p.y, Math.hypot(n.x - p.x, n.z - p.z)), a.asagi ?? -0.3, 1.35), dy = fark(yw, a.yaw), de = eg - a.eg, k = Math.min(1, dt * 5.5); a.yaw += kistir(dy * k, -dt * 2.4, dt * 2.4); a.eg += kistir(de * k, -dt * 1.8, dt * 1.8); a.donA = 1;
    if ((a.oS -= dt) < -1.1) a.oS = rastgele(0.5, 1.5); if (a.oS > 0 || a.don < 0.82 || a.kiz || a.dol > 0 || Math.abs(dy) > 0.07 || Math.abs(de) > 0.07) return true; if (a.mermi <= 0) { this._doldur(a); return true; }
    a.ates = 0.09; a.atT = (a.atT ?? 0) + dt; let i = 0; if (a.atT >= 0.05) a.m.kok.updateWorldMatrix(true, true); while (a.atT >= 0.05 && i++ < 3) { a.atT -= 0.05; a.mermi = Math.max(0, a.mermi - 2); a.isi = Math.min(1, a.isi + 0.006); a.say = (a.say ?? 0) + 1; a.tep = 1; const s = 1.6 + d * 0.016, son = V(n.x + isaretliRastgele(s), n.y + isaretliRastgele(s), n.z + isaretliRastgele(s)), vur = Math.random() < 0.16 * kistir(1.35 - d / OTO, 0.35, 1); if (!vur) son.addScaledVector(V().copy(son).sub(p).normalize(), 160); this._cift(a, son, d); if (vur) this._havaIsabet(h, 12, n); } return true;
  }
  _doldur(a) { if (a.dol > 0 || a.mermi >= TAMBUR || a.yedek <= 0) { if (a.yedek <= 0 && this.basinda === a) this.c.hud.altyazi('Tambur kalmadı. Mühimmat biraz sonra gelir.', 1700); return; } a.dol = 0.001; a.dSes = 0; if (this.basinda === a) ses.sarjor('cikar'); }
  /** Akkorun duruşu ve oynayan parçaları. */
  _yaz(a) {
    const m = a.m; m.kule.rotation.y = -fark(a.yaw, a.bak); m.silah.rotation.x = -a.eg; m.silah.position.z = -a.tep * 0.006 * (0.6 + Math.random() * 0.8); m.nam[0].rotation.z = a.aci ?? 0; m.nam[1].rotation.z = -(a.aci ?? 0); for (const n of m.nam) n.position.z = 0.30 - a.tep * 0.018;
    /* tambur: boşu dışa kayıp düşer, dolusu alttan gelip oturur */ const p = a.dol; for (const [i, t] of m.tambur.entries()) { const s = i ? 1 : -1, q = kistir(p * 1.12 - i * 0.12, 0, 1), cik = yum(0.06, 0.40, q), gir = yum(0.50, 0.86, q); t.visible = !(q > 0.40 && q < 0.50); if (!(p > 0)) { t.position.set(s * AKKOR.x, t.userData.y, 0.01); t.rotation.z = 0; } else if (q < 0.5) { t.position.set(s * (AKKOR.x + cik * 0.42), t.userData.y - cik * cik * 0.75, 0.01); t.rotation.z = -s * cik * 1.1; } else { t.position.set(s * (AKKOR.x + (1 - gir) * 0.42), t.userData.y - (1 - gir) * 0.55, 0.01); t.rotation.z = -s * (1 - gir) * 0.8; } }
  }
  _eller(a, kam) { const e = a.el; if (!e) return; for (const [k, s] of [['sag', 1], ['sol', -1]]) e[k].kolBagla(kam.localToWorld(A.set(s * 0.34, -0.42, 0.12))); }

  /* ---------------- camdaki nişan ---------------- */
  _nisanKur() { const n = this._nisan = document.createElement('canvas'); n.id = 'akkor-nisan'; n.setAttribute('aria-hidden', 'true'); (document.querySelector('#hud') ?? document.body).prepend(n); n.style.display = 'none'; }
  _nisanYaz(a, kam) {
    const n = this._nisan, w = innerWidth, h = innerHeight; if (n.style.display !== 'block') n.style.display = 'block'; if (n.width !== w || n.height !== h) { n.width = w; n.height = h; } const x = n.getContext('2d'), cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.052; x.clearRect(0, 0, w, h); x.lineWidth = 2; x.strokeStyle = a.kiz ? 'rgba(255,107,74,.95)' : 'rgba(157,255,176,.92)'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 3;
    x.beginPath(); x.arc(cx, cy, R, 0, PI * 2); x.stroke(); x.beginPath(); for (let i = 0; i < 4; i++) { const c = Math.cos(i * PI / 2), s = Math.sin(i * PI / 2); x.moveTo(cx + c * R * 0.72, cy + s * R * 0.72); x.lineTo(cx + c * R * 1.5, cy + s * R * 1.5); } x.stroke(); x.beginPath(); x.arc(cx, cy, 1.8, 0, PI * 2); x.fillStyle = x.strokeStyle; x.fill(); /* ısı yayı */ if (a.isi > 0.05) { x.lineWidth = 4; x.strokeStyle = a.isi > 0.72 ? '#ff6b4a' : '#e0b95a'; x.beginPath(); x.arc(cx, cy, R * 1.72, PI * 0.75, PI * (0.75 + 0.5 * a.isi)); x.stroke(); x.lineWidth = 2; }
    a.hdf = 0; const L = this._hava().filter((q) => q.p.distanceTo(kam.position) < 900).sort((p, q) => p.p.distanceTo(kam.position) - q.p.distanceTo(kam.position)).slice(0, 4), iz = (p) => { const v = A.copy(p).project(kam); return v.z > 1 || v.z < -1 ? null : [(v.x + 1) * cx, (1 - v.y) * cy]; }; let ilk = true; x.font = '600 14px "Inter",sans-serif'; x.textAlign = 'center';
    for (const q of L) { const s = iz(q.p), d = q.p.distanceTo(kam.position), b = kistir(1500 / d, 9, 44), yakin = d < UFUK; if (!s || s[0] < -60 || s[0] > w + 60 || s[1] < -60 || s[1] > h + 60) continue; x.strokeStyle = x.fillStyle = yakin ? '#ff7a5a' : 'rgba(255,255,255,.6)'; x.beginPath(); for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.moveTo(s[0] + e * b, s[1] + f * b * 0.5); x.lineTo(s[0] + e * b, s[1] + f * b); x.lineTo(s[0] + e * b * 0.5, s[1] + f * b); } x.stroke(); x.fillText(`${Math.round(d / 10) * 10} m`, s[0], s[1] + b + 17); if (ilk && yakin) { ilk = false; a.hdf = Math.round(d / 10) * 10; const o = iz(this._onle(q, kam.position, C)); if (o) { const ic = Math.hypot(o[0] - cx, o[1] - cy) < R * 0.8; x.strokeStyle = ic ? '#fff' : '#ff7a5a'; x.lineWidth = ic ? 3 : 2; x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(o[0], o[1]); x.stroke(); x.beginPath(); x.arc(o[0], o[1], R * 0.42, 0, PI * 2); x.stroke(); x.lineWidth = 2; } } }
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
    this._izle(dt); this.iz.guncelle(dt, this.c.motor.kamera); if (this.patlak?.length) for (let i = this.patlak.length - 1; i >= 0; i--) { const q = this.patlak[i]; if (this.iz.t < q.t) continue; this.patlak.splice(i, 1); for (const [r, b, s] of [[0xffe0a0, 2.4, 0.08], [0x6a655c, 1.8, 0.9]]) this.c.balistik.parcacikEkle({ konum: q.p, hiz: V(), renk: new THREE.Color(r), boyut: b, sure: s, yercekimi: 0, surukleme: 1, saydam: s > 0.5 ? 0.4 : 1 }); }
    if ((this._gz = (this._gz ?? 0) - dt) <= 0) { this._gz = 0.5; const k = this.c.motor.kamera.position; for (const a of this.L) if (a.kule) a.m.kok.visible = !a.kule.yikik && (Math.hypot(a.konum.x - k.x, a.konum.z - k.z) < 190 || a === this.basinda); }
    for (const a of this.L) {
      a.tep = Math.max(0, a.tep - dt * (a.tur === 'akkor' ? 12 : 4)); a.isi = Math.max(0, a.isi - dt * (a.ates > 0 ? 0.05 : 0.19));
      if (a.tur === 'akkor') {
        const ben = this.basinda === a, v = a.donA ?? 0; let oynar = a.dol > 0 || a.tep > 0 || a.don > 0.01; if (!ben) { a.donA = 0; if (!a.kule?.yikik && this.c.modAdi === 'cephe') oynar = this._otomatik(a, dt) || oynar; }
        const he = ben ? v : a.donA ?? 0; a.don = kistir((a.don ?? 0) + (he ? dt / 0.34 : -dt / 0.9), 0, 1); a.aci = ((a.aci ?? 0) + a.don * a.don * dt * 46) % (PI * 2); a.ates = Math.max(0, (a.ates ?? 0) - dt); if (a.kiz && a.isi < 0.38) a.kiz = false;
        if (a.dol > 0) { a.dol += dt / DOLUM; if (ben && a.dSes < 1 && a.dol > 0.42) { a.dSes = 1; ses.sarjor('cikar'); } if (ben && a.dSes < 2 && a.dol > 0.82) { a.dSes = 2; ses.sarjor('tak'); } if (ben && a.dSes < 3 && a.dol > 0.94) { a.dSes = 3; ses.sarjor('kurma'); } if (a.dol >= 1) { a.dol = 0; const n = Math.min(TAMBUR - a.mermi, a.yedek); a.mermi += n; if (!HILE.mermi) a.yedek -= n; } } else if (a.mermi === 0 && a.yedek > 0 && ben) this._doldur(a);
        const kz = this.c.motor.kamera.position, u2 = a.konum.distanceToSquared(kz), duy = a.don > 0.05 && u2 < 160000; if (duy) (a.ses ??= ses.akkor(a.konum))(a.konum, a.don, a.ates > 0 ? 1 : 0); else if (a.ses) { a.ses(); a.ses = null; }
        if (a.isi > 0.4 && u2 < 3600 && (a.dmn = (a.dmn ?? 0) - dt) <= 0) { a.dmn = 0.07; const p = a.m.silah.localToWorld(V((Math.random() < 0.5 ? -1 : 1) * AKKOR.x, 0.05, 0.7 + Math.random() * 0.8)); this.c.balistik.parcacikEkle({ konum: p, hiz: V(isaretliRastgele(0.1), 0.6, 0), renk: this._dmn ??= new THREE.Color(0x9a948a), boyut: 0.10 + a.isi * 0.16, sure: 0.9, yercekimi: -0.04, surukleme: 1.2, saydam: 0.5 }); }
        if (u2 < 14400) a.m.radar.rotation.y += dt * (this._hava().length ? 5.2 : 2.1); if (u2 < 400) a.m.ekran({ mermi: a.mermi, isi: a.isi, hedef: ben ? a.hdf : a.oto ? Math.round(a.oto.p.distanceTo(a.konum) / 10) * 10 : 0, dol: a.dol, oto: !ben });
        if (oynar && !ben) this._yaz(a); if (!ben && a.yedek < YEDEK) a.yedek = Math.min(YEDEK, a.yedek + dt * 14);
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
    const c = this.c; if (ben) c._benAttim = c.zaman; c.havaDestegi._patlamaEfekti(p, R, { zemin }); c._patlama(p); c.yikim?.vur(p, yikim); if (p.z < -920) c.maresal.vurus(p, R, h); const v = c.dalgalar.alanHasari(p, R, h, {}); let olen = 0; for (const q of v) if (q.sonuc?.oldurdu) { olen++; if (ben) c._dusmanOldu(q.dusman, ad, false); else c.dalgalar.oldurmeKaydet(q.dusman); } if (ben && v.length) c.hud.isabetIsareti(olen > 0, false);
    for (const s of c.birlik?.askerler ?? []) if (s.canli && s.durumKodu === 'gorevde' && !s.siginakIzni) { const u = s.konum.distanceTo(p); if (u < R * 0.75) s._vuran?.(h * 0.55 * (1 - u / R), p, 'patlama'); }
    const u = c.oyuncu.konum.distanceTo(p); if (u < 60) c.oyuncu.sarsintiEkle(kistir(1.3 - u / 50, 0.05, 1.2)); if (u < R) c.oyuncu.hasarAl(h * 0.55 * (1 - u / R), p.clone(), 'patlama'); return olen;
  }

  /* ---------------- işaret halkası, gösterge ---------------- */
  _halkaKur() { const g = this.halka = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false }), d = new THREE.Group(); d.rotation.x = -PI / 2; for (let i = 0; i < 4; i++) d.add(new THREE.Mesh(new THREE.RingGeometry(4.6, 5.0, 14, 1, i * PI / 2 + 0.18, PI / 2 - 0.36), m)); d.add(new THREE.Mesh(new THREE.RingGeometry(0.25, 0.55, 18), m)); g.add(d); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 16, 6, 1, true).translate(0, 8, 0), new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false, fog: false })); g.add(s); g.visible = false; g.traverse((n) => { n.raycast = () => {}; n.renderOrder = 9; n.frustumCulled = false; }); this.D.kok.add(g); }
  _panelKur() { const p = this._panel = el('div', { class: 'arac-panel agir-panel' }); p.innerHTML = '<div class="ap-ust"><b></b><i></i></div><div class="ap-hiz"><span></span><small></small></div><div class="ap-tus"></div>'; (document.querySelector('#hud') ?? document.body).append(p); this._pB = p.querySelector('b'); this._pI = p.querySelector('i'); this._pS = p.querySelector('.ap-hiz span'); this._pK = p.querySelector('small'); this._pT = p.querySelector('.ap-tus'); }
  _panelYaz(bas = false) {
    const a = this.basinda; if (!a) return; const yaz = (n, t) => { if (n.textContent !== t) n.textContent = t; }, D = a.tur === 'akkor'; if (bas) { const T = (k, m) => `<span><kbd>${k}</kbd>${m}</span>`; this._pT.innerHTML = D ? T('Sol tık', 'Ateş') + T('Sağ tık', 'Yakınlaştır') + T(tusAdi(ayarlar.al('sarjorDegistir')), 'Yeni tambur') + T(tusAdi(ayarlar.al('etkilesim')), 'Bırak') : T('Fare', 'Yön ve menzil') + T('Sol tık', 'At') + T('Sağ tık', 'Yukarıdan bak') + T(tusAdi(ayarlar.al('etkilesim')), 'Bırak'); const y = this._pT; y.style.animation = 'none'; void y.offsetWidth; y.style.animation = ''; }
    yaz(this._pB, D ? 'Akkor' : 'Havan'); if (D) { yaz(this._pS, String(a.mermi)); yaz(this._pK, `/ ${Math.floor(a.yedek)}`); yaz(this._pI, a.dol > 0 ? 'Tambur değişiyor' : a.kiz ? 'Namlular soğuyor' : a.hdf ? `Hedef ${a.hdf} m` : ''); } else { yaz(this._pS, String(Math.round(this.menzil))); yaz(this._pK, 'm menzil'); yaz(this._pI, `${a.mermi} mermi, yükseliş ${Math.round(a.gEg ?? 60)}°`); }
  }
}

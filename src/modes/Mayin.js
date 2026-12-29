/* ============================================================
   Mayin.js — MAYIN KURMAK

   Tanksavar mayın yola, piyade mayını çalıya. Elindeyken yere bakıp
   sol tıka bas: diz çökersin, mayın toprağa oturur, kadranı sonuna
   kadar kendin çevirirsin (basılı tut), sonra üstünü elinle örtersin.
   Bırakırsan kadran durur; sağ tık vazgeçer, mayın çantaya döner.

     tanksavar  yalnız ağırlığa patlar: tank, tır, kamyonet
     piyade     üstüne basan herkese patlar; sana da
   Kendi kurduğunu yeniden sökebilirsin. Oyun aletidir; gerçek bir
   düzeneği göstermez.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele, el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';
import { TutunanEller } from '../weapons/Tutunan.js';
import { mayinGovde } from '../weapons/MayinModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, YUK = V(0, 1, 0), P = V(), S = V(), U = V(), O = V(), T1 = V();
const yum = (x) => { x = kistir(x, 0, 1); return x * x * (3 - 2 * x); }, TAM = PI * 1.5, EN_COK = 40;
export const MAYIN = { mayin: { ad: 'TANKSAVAR MAYIN', R: 6.4, h: 430, yikim: 900, tetik: 1.05, boy: 0.105, r: 0.165 }, mayinp: { ad: 'PİYADE MAYINI', R: 3.6, h: 190, yikim: 120, tetik: 0.62, boy: 0.058, r: 0.058 } };

export class Mayinlar {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.L = []; this.t = 0; this.k = null; this.E = this.D.kasraq.etkilesimler;
    this.ui = el('div', { id: 'mayin-ui', role: 'status' }); this.ui.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><path/></svg><b></b><span></span>'; document.body.append(this.ui); this.yay = this.ui.querySelector('path'); this.yz = this.ui.querySelector('b'); this.alt = this.ui.querySelector('span');
  }
  sifirla() { if (this.k) this.bitir(true); for (const m of this.L) this._at(m); this.L.length = 0; }
  _at(m) { m.g.removeFromParent(); const i = this.E.indexOf(m.e); if (i >= 0) this.E.splice(i, 1); }

  /* ---------------- elde ---------------- */
  girdi(s, g) {
    const c = this.c, o = c.oyuncu; if (!g.bubasildi.has('Mouse0') || !s.hazir || (s.sarjordaki ?? 0) + (s.yedek ?? 0) <= 0) return; if (o.ozel || !o.yerde) return;
    const y = o.ileriVektor, kam = c.motor.kamera.position, p = V(), i = V(y.x, 0, y.z).normalize(); let u = 0.85; if (y.y < -0.25) u = kistir((kam.y - o.konum.y) / -y.y * Math.hypot(y.x, y.z), 0.6, 1.5); p.set(o.konum.x + i.x * u, 0, o.konum.z + i.z * u); p.y = this.D.zemin(p.x, o.konum.y + 0.7, p.z);
    if (Math.abs(p.y - o.konum.y) > 0.6 || !this.D.gorusAcikMi(kam, T1.copy(p).setY(p.y + 0.16))) { ses.arayuz('hata'); c.hud.bildirim('BURAYA OLMAZ', 'Düz ve açık bir yer seç', 'uyari', 2200, 'mayin'); return; } if (this.L.some((m) => m.p.distanceTo(p) < 0.9)) { ses.arayuz('hata'); c.hud.bildirim('ÇOK YAKIN', 'Yanında başka mayın var', 'uyari', 2200, 'mayin'); return; } if (this.D.siginaktaMi(p.x, p.y, p.z) || /beton|ahsap|metal/.test(this.D.adimYuzeyi?.(p.x, p.y, p.z) ?? '') && s.anahtar === 'mayinp') { ses.arayuz('hata'); c.hud.bildirim('ZEMİN SERT', 'Toprağa gömülür', 'uyari', 2200, 'mayin'); return; }
    if (!HILE.mermi) { if (s.sarjordaki > 0) s.sarjordaki--; else s.yedek--; if (s.sarjordaki === 0 && s.yedek > 0) { s.sarjordaki = 1; s.yedek--; } } c.hud.envanteriGuncelle?.(c.tecizhat.seritVerisi()); this.basla(s.anahtar, p);
  }

  /* ---------------- kurma ---------------- */
  get etkin() { return !!this.k; }
  basla(tur, p, sok = null) {
    const c = this.c, o = c.oyuncu, kam = c.motor.kamera; this.eller ??= new TutunanEller(c.motor.sahne); const m = sok?.m ?? mayinGovde(tur), T = MAYIN[tur]; if (!sok) this.D.kok.add(m.g); const yon = V(p.x - o.konum.x, 0, p.z - o.konum.z).normalize(); if (!Number.isFinite(yon.x) || yon.lengthSq() < 0.5) yon.set(-Math.sin(o.bakis.yaw), 0, -Math.cos(o.bakis.yaw));
    this.k = { tur, T, m, p: p.clone(), yon, yan: V(-yon.z, 0, yon.x), hal: 'cok', t: 0, aci: sok ? TAM : 0, sok, p0: kam.position.clone(), q0: kam.quaternion.clone(), tik: 0, bas: o.konum.clone(), goz: o.konum.y + 0.78, yaw: Math.atan2(-yon.x, -yon.z), hiz: 0 }; m.g.rotation.set(0, this.k.yaw, 0); if (sok) m.kadran.rotation.y = -TAM; o.ozel = this.ozelBag; o.hiz.set(0, 0, 0); o.kosuyor = false; c.motor.silahGizle = true; ses.savur?.('yumruk', o.konum);
    this.ui.classList.add('acik'); this.yz.textContent = sok ? 'Mayın sökülüyor' : T.ad; this.alt.textContent = '';
  }
  /** Oyuncu tuşları: Player.ozel sözleşmesi. */
  girdi2(g) { const k = this.k; if (!k) return; k.tut = g.fareTusu(0) || g.basili.has('KeyE'); if (g.bubasildi.has('Mouse2') && k.hal === 'cevir' && !k.sok) this.vazgec(); }
  vazgec() { const k = this.k; if (!k) return; k.m.g.removeFromParent(); this.c.tecizhat.ver(k.tur, { adet: 1 }); this.c.hud.envanteriGuncelle?.(this.c.tecizhat.seritVerisi()); ses.arayuz('geri'); this.bitir(); }
  bitir(sessiz = false) { const k = this.k; if (!k) return; const o = this.c.oyuncu; this.k = null; if (o.ozel?.sahip === this) o.ozel = null; this.eller?.kapat(); this.c.motor.silahGizle = document.body.classList.contains('temiz-cekim'); this.ui.classList.remove('acik'); if (sessiz && !k.sok && k.hal !== 'bitti') k.m.g.removeFromParent(); o.bakis.yaw = k.yaw; o.bakis.pitch = -0.5; }
  _yaz() { const k = this.k, u = k.aci / TAM, a = -PI / 2 + kistir(u, 0.001, 0.999) * PI * 2, x = 60 + Math.cos(a) * 52, y = 60 + Math.sin(a) * 52; this.yay.setAttribute('d', `M60 8 A52 52 0 ${u > 0.5 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}`); this.ui.classList.toggle('kurulu', u >= 1); const m = k.sok ? '' : k.hal === 'cevir' ? (k.tut ? 'Çevir...' : 'Sol tık basılı: kadranı çevir · Sağ tık: vazgeç') : k.hal === 'ort' ? 'Üstünü ört' : ''; if (this.alt.textContent !== m) this.alt.textContent = m; }
  _kare(o, dt) {
    const k = this.k, c = this.c, kam = c.motor.kamera, T = k.T; k.t += dt; if (o.olu) { this.bitir(true); return; }
    /* baş: diz çöker, mayına eğilir */ const e = yum(k.hal === 'cok' ? k.t / 0.75 : 1) * (k.hal === 'kalk' ? 1 - yum(k.t / 0.55) : 1), nef = Math.sin((this.z = (this.z ?? 0) + dt) * 1.7) * 0.006; O.copy(k.p).addScaledVector(k.yon, -0.44).setY(k.p.y + (k.tur === 'mayin' ? 0.60 : 0.46) + nef); kam.position.lerpVectors(k.p0, O, e); S.copy(k.p).setY(k.p.y + T.boy); (this._m ??= new THREE.Matrix4()).lookAt(kam.position, S.addScaledVector(k.yan, Math.sin(k.aci * 0.7) * 0.012), YUK); (this._q ??= new THREE.Quaternion()).setFromRotationMatrix(this._m); kam.quaternion.slerpQuaternions(k.q0, this._q, e); kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); o.hiz.set(0, 0, 0); ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, this.D);
    const g = k.m.g, gom = k.tur === 'mayin' ? 0.052 : 0.026; let ustY = 0; if (k.hal === 'cok') { const f = k.sok ? 1 : yum((k.t - 0.25) / 0.65); ustY = (1 - f) * 0.34; g.position.copy(k.p).addScaledVector(k.yon, -(1 - f) * 0.30).setY(k.p.y + ustY - (k.sok ? gom : 0)); if (k.t > 0.92) { k.hal = 'cevir'; k.t = 0; if (!k.sok) { ses.isabet?.('toprak', k.p); this._toz(0.7); } } }
    if (k.hal === 'cevir') {
      const cev = k.sok ? true : k.tut, h = cev ? (k.sok ? -3.1 : 1.75) : 0; k.hiz += (h - k.hiz) * Math.min(1, dt * 9); k.aci = kistir(k.aci + k.hiz * dt, 0, TAM); k.m.kadran.rotation.y = -k.aci; const n = Math.floor(k.aci / (PI / 14)); if (n !== k.tik) { k.tik = n; ses._kisa?.(k.p, 2500 + (n % 2) * 500, 9, 0.03, 0.42, 2); }
      if (!k.sok && k.aci >= TAM) { k.hal = 'pim'; k.t = 0; ses.kuruTetik?.(k.p); ses.arayuz('sec'); } if (k.sok && k.aci <= 0) { this._soktu(); return; }
    } else if (k.hal === 'pim') { if (k.m.pim) { k.m.pim.position.y += dt * 0.5; k.m.pim.visible = k.t < 0.4; } if (k.t > 0.55) { k.hal = 'ort'; k.t = 0; } }
    else if (k.hal === 'ort') { const f = yum(k.t / 1.5); g.position.y = k.p.y - gom * f; k.m.toprak.visible = true; k.m.toprak.scale.setScalar(0.3 + 0.7 * f); const s = Math.floor(k.t / 0.42); if (s !== k.sup) { k.sup = s; this._toz(1); ses.adim?.(false, k.p); } if (k.t > 1.6) { k.hal = 'kalk'; k.t = 0; this._kuruldu(k); k.p0.copy(k.bas).setY(k.bas.y + (o.gozYuksekligi ?? 1.62)); k.q0.setFromEuler(new THREE.Euler(-0.5, k.yaw, 0, 'YXZ')); this.eller.kapat(); } }
    else if (k.hal === 'kalk' && k.t > 0.56) { k.hal = 'bitti'; this.bitir(); return; }
    this._elYaz(k, kam, T, ustY); this._yaz();
  }
  /** Sağ el kadranda, sol el gövdenin kenarında; örterken ikisi de süpürür. */
  _elYaz(k, kam, T, ustY) {
    if (k.hal === 'kalk' || k.hal === 'bitti') return; const y = k.m.g.position.y, m = k.m.g.position, sag = (s) => { P.copy(kam.position).addScaledVector(k.yan, s * 0.24).addScaledVector(k.yon, -0.16); P.y -= 0.16; return P.clone(); };
    if (k.hal === 'ort') { this.eller.poz('yer'); const f = k.t / 0.42 * PI; for (const [t, s] of [['sag', 1], ['sol', -1]]) { S.copy(m).addScaledVector(k.yan, s * (T.r + 0.07 + Math.sin(f + (s > 0 ? 0 : 1.6)) * 0.10)).addScaledVector(k.yon, Math.cos(f * 0.5 + s) * 0.07); S.y = y + T.boy * 0.6 + 0.045 + Math.abs(Math.sin(f)) * 0.03; U.set(0, -1, 0).addScaledVector(k.yon, 0.35).addScaledVector(k.yan, -s * 0.35).normalize(); this.eller.yer(t, S, U, k.yon, sag(s)); } return; }
    this.eller.poz('cubuk'); /* kadranı kavrayan el her çeyrek turda bırakır, geri alır */ const c = k.aci % 1.35, geri = k.hal === 'cevir' ? kistir((c - 1.12) / 0.23, 0, 1) : 0, d = (k.hal === 'cok' ? 0.2 : 0.65 - (geri > 0 ? 1.12 * (1 - geri) : c)), kal = Math.sin(geri * PI) * 0.03;
    S.copy(m).setY(y + T.boy + 0.020 + kal + (k.hal === 'pim' ? k.t * 0.06 : 0)); U.set(0, -1, 0).addScaledVector(k.yon, 0.30).normalize(); T1.copy(k.yan).multiplyScalar(Math.cos(d)).addScaledVector(k.yon, Math.sin(d)); this.eller.yer('sag', S, U, T1, sag(1));
    S.copy(m).addScaledVector(k.yan, -(T.r + 0.015)).setY(y + T.boy * 0.55); U.copy(k.yan).multiplyScalar(0.75).addScaledVector(YUK, -0.55).addScaledVector(k.yon, 0.25).normalize(); this.eller.yer('sol', S, U, k.yon, sag(-1)); void ustY;
  }
  _toz(k) { const p = this.k.p; for (let i = 0; i < 3; i++) this.c.patlama?.toz?.(p.x + isaretliRastgele(0.2), p.y + 0.05, p.z + isaretliRastgele(0.2), 0.35 * k, 'toprak', { sure: 0.9, hy: 0.25, t: 0.28 }); }
  _kuruldu(k) { const c = this.c; if (this.L.length >= EN_COK) { const e = this.L.shift(); this._at(e); } const m = this._ekle(k.tur, k.p, k.yaw, k.m); m.bek = 3; c.harita?.isaretEkle && c.hud.bildirim('MAYIN KURULDU', k.tur === 'mayin' ? 'Üç saniye sonra hazır. Tank, tır, kamyonet geçerse patlar.' : 'Üç saniye sonra hazır. Üstüne basma.', 'basari', 4200, 'mayin'); if (!this._soz) { this._soz = 1; c.hud.altyazi('Haritaya sağ tıkla, mayın işareti koy. Yarın yerini unutursun.', 4200); } }
  _ekle(tur, p, yaw, m = null) { m ??= mayinGovde(tur); const T = MAYIN[tur], g = m.g; if (!g.parent) this.D.kok.add(g); g.position.copy(p).setY(p.y - (tur === 'mayin' ? 0.052 : 0.026)); g.rotation.set(0, yaw, 0); m.kadran.rotation.y = -TAM; m.toprak.visible = true; m.toprak.scale.setScalar(1); if (m.pim) m.pim.visible = false; const q = { tur, T, p: p.clone(), yaw, m, g, bek: 0 }; q.e = { tur: 'mayinSok', mayin: q, konum: q.p, yaricap: 1.15, metin: 'MAYINI SÖK' }; this.E.push(q.e); this.L.push(q); return q; }
  /** Kurulu mayını sök: kadran geri döner. */
  sok(q) { if (this.k || !this.L.includes(q)) return; q.sokuluyor = true; this.basla(q.tur, q.p, q); }
  _soktu() { const k = this.k, q = k.sok; this._at(q); this.L.splice(this.L.indexOf(q), 1); this.c.tecizhat.ver(q.tur, { adet: 1 }); this.c.hud.envanteriGuncelle?.(this.c.tecizhat.seritVerisi()); this.c.hud.bildirim('MAYIN SÖKÜLDÜ', 'Çantana girdi', 'basari', 2600, 'mayin'); k.p0.copy(k.bas).setY(k.bas.y + 1.62); this.bitir(); }

  /* ---------------- dünyada ---------------- */
  patla(q) { const i = this.L.indexOf(q); if (i < 0) return; this.L.splice(i, 1); this._at(q); const c = this.c, p = q.p.clone().setY(q.p.y + 0.12); c._patlamaAdi = 'Mayın'; c.agir.patla(p, q.T.R, q.T.h, q.tur === 'mayin' ? 'tanksavar mayın' : 'mayın', true, { zemin: 'toprak', yikim: q.T.yikim }); c._patlamaAdi = null; if (c.oyuncu.konum.distanceTo(p) < q.T.R * 0.8 && !c.filo.binili) c.oyuncu.hasarAl(q.tur === 'mayin' ? 120 : 78, p, 'patlama'); /* yakındaki mayınlar da tetiklenir */ for (const m of [...this.L]) if (m.p.distanceTo(q.p) < q.T.R * 0.5) setTimeout(() => this.patla(m), 90 + Math.random() * 160); }
  guncelle(dt) {
    if (!this.L.length) return; for (const q of this.L) if (q.bek > 0) q.bek -= dt; if ((this.t -= dt) > 0) return; this.t = 0.06; const c = this.c, o = c.oyuncu, D = c.dalgalar.aktifDusmanlar;
    for (const q of [...this.L]) {
      if (q.bek > 0 || q.sokuluyor) { if (q.sokuluyor && this.k?.sok !== q) q.sokuluyor = false; continue; } const u = q.g.position.distanceToSquared(o.konum); q.g.visible = u < 3600;
      if (q.tur === 'mayinp') { const R = q.T.tetik ** 2; let v = null; for (const d of D) if (d.canli && !d.yaraliD && (d.konum.x - q.p.x) ** 2 + (d.konum.z - q.p.z) ** 2 < R && Math.abs(d.konum.y - q.p.y) < 0.9) { v = d; break; } if (!v && u < 0.13 && !o.ozel && !o.arac?.binili && !(o.yatmaOrani > 0.5)) v = o; if (v) { ses.kuruTetik?.(q.p); this.patla(q); continue; } }
      for (const a of c.filo.liste) { if (!a.canli || a.yok || Math.abs(a.v) < 0.15 && a.volk) continue; if (!a.volk && c.filo.binili !== a) continue; const dx = q.p.x - a.p.x, dz = q.p.z - a.p.z; if (dx * dx + dz * dz > 40) continue; const s = Math.sin(a.yaw), k = Math.cos(a.yaw), x = Math.abs(dx * k - dz * s), z = Math.abs(dx * s + dz * k); if (z < a.T.d / 2 && x < a.T.g / 2 + 0.1 && x > a.T.g / 2 - 0.85 && Math.abs(a.p.y - q.p.y) < 1.2) { const once = a.canli; this.patla(q); if (q.tur === 'mayin') { a.hasarAl(a.T.tur === 'tank' ? a.enCan * 0.85 : a.enCan * 2, 'patlama'); a.v *= 0.2; if (once && !a.canli && a.volk) c.filo._sayildi?.(a, null); } break; } }
    }
  }
  durumuVer() { return this.L.map((q) => [q.tur, Math.round(q.p.x * 100) / 100, Math.round(q.p.y * 100) / 100, Math.round(q.p.z * 100) / 100, Math.round(q.yaw * 100) / 100]); }
  durumuYukle(L) { this.sifirla(); for (const [t, x, y, z, a] of L ?? []) if (MAYIN[t]) this._ekle(t, V(x, y, z), a); }
}
/* Player.ozel sözleşmesi: girdi(g), guncelle(o, dt), bitir() */
Object.defineProperty(Mayinlar.prototype, 'ozelBag', { get() { return this._ob ??= { sahip: this, girdi: (g) => this.girdi2(g), guncelle: (o, dt) => this._kare(o, dt), bitir: () => this.bitir(true) }; } });
void rastgele;

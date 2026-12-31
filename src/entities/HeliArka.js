/* ============================================================
   BORGENEKON — HeliArka.js · HELİKOPTERİN ARKASI

   G ile kapı eşiğine oturursun; makineyi pilot uçurur, sen
   söylersin. Elin boştadır: silahın, sigaran, çayın, telsizin,
   çantan yerdeymişsin gibi kullanılır. G ile kapı makinelisine
   geçersin. K dışarıdan bakar, koltukta kendin görünürsün.

   Pilota söz:  W baktığım yöne · S dur, havada bekle
                A / D baktığım yerin çevresinde dön
                Boşluk yüksel · Shift alçal
                L baktığım yere in · H haritadan yer göster
                P kumandayı al
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgeleSec, isaretliRastgele, el } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';
import { TutunanEller } from '../weapons/Tutunan.js';
import { HELI_KOLTUK, KAPI_SILAH } from './NakliyeHeli.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), YU = V(0, 1, 0), E = new THREE.Euler(0, 0, 0, 'YXZ'), fark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const TOPCU = ['sag', 'sol'], ARALIK = 0.050;

export class HeliArka {
  constructor(p) { this.P = p; this.no = -1; this.dis = false; this.panel = el('div', { class: 'heli-emir', 'aria-hidden': 'true' }); document.body.append(this.panel); }
  get a() { return this.konuk?.a ?? this.P.heli; }
  get M() { return this.konuk ? this.konuk.h.y : this.P.H.heliM; }
  _by() { const e = this.M.grup.matrixWorld.elements; return Math.atan2(e[8], e[10]); }

  /* ---------------- çevrimiçi: başkasının helikopteri ---------------- */
  /** Sunucu yeri verdi: ilk kez biniyorsan oturursun, içerideysen yer değiştirirsin. */
  konukOl(id, no) {
    const P = this.P, c = P.c, O = c.online, a = O.heliA(id), h = O.gok.L.get(id), o = c.oyuncu; if (!a || !h) return; const ilk = !this.konuk; this.konuk = { id, a, h, ad: O.oyuncular.get(id)?.ad ?? 'Pilot' }; h.nesne.updateMatrixWorld(true); P.by = this._by(); if (ilk) { P.binili = a; P.oto = 'tasi'; P.t = 0; P.hz = V(); o.arac = P; o.yatiyor = o.egilmekIstiyor = o.kosuyor = false; o.egilmeOrani = o.yatmaOrani = o.yanEgim = 0; P._gorus(true); this.dis = false; this.nisan = 0; this._by0 = null; } this.no = -1; this._gec(no, ilk);
  }
  konukBirak(atla = false) {
    const K = this.konuk, P = this.P, o = P.c.oyuncu; if (!K) return; const yer = P.yer(K.h.p.x, K.h.p.y, K.h.p.z), hava = K.h.p.y - yer > 4.5, k = HELI_KOLTUK[this.no] ?? HELI_KOLTUK[2], p = K.h.nesne.localToWorld(V(k[2], k[1], -k[0] + Math.sign(-k[0] || 1) * 1.7)); this.birak(); this.konuk = null; P.binili = null; P.oto = false; o.arac = null; P._gorus(hava); o.konum.copy(p); if (hava) { P.c.motor.kamera.near = 0.08; P.c.motor.kamera.updateProjectionMatrix(); o.yerde = false; o.hiz.copy(K.h.hiz).multiplyScalar(0.4).setY(0); P._parasutAc(); } else o.konum.y = P.D.zemin(p.x, p.y + 0.6, p.z); o.bakis.pitch = 0; P.c._etkilesimEylem = null; void atla;
  }
  konukKare(o, dt, kapali) { const P = this.P, K = this.konuk; if (!K.h.canli) { this.konukBirak(); return; } P.t += dt; o.bakisGuncelle(dt); o.bakis.pitch = kistir(o.bakis.pitch, -1.35, 1.2); P.by = this._by(); P.hz.copy(K.h.hiz); this.kare(o, dt, kapali); }
  konukSon(dt) { const K = this.konuk, c = this.P.c; if (!K) return; K.h.nesne.updateMatrixWorld(true); this.bak(c.oyuncu, dt); if (!this.topta || this.dis) c.benlik?.otur(dt, { a: K.a, rol: 'arka', no: this.no }, !this.dis, { silah: this.dis && !this.topta, kol: false, yan: this._yanBak }); }
  get topta() { return this.no >= 0 && this.no < 2 ? TOPCU[this.no] : null; }
  _dolu(i) { return this.a.koltuk.arka.some((s) => s !== 'npc' && s.aracNo === i); }

  /** Oyuncunun durduğu yana en yakın boş kapı eşiği. */
  basla() {
    const o = this.P.c.oyuncu, a = this.a, n = this.M.grup; n.updateMatrixWorld(true); const y = n.worldToLocal(A.copy(o.konum)); let en = 1e9, no = 2; for (let i = 2; i < HELI_KOLTUK.length; i++) { if (this._dolu(i)) continue; const k = HELI_KOLTUK[i], d = Math.hypot(k[2] - y.x, -k[0] - y.z) + (i > 5 ? 3 : 0); if (d < en) { en = d; no = i; } }
    if (this._dolu(no)) { const s = a.koltuk.arka.find((q) => q.aracNo === no); this._yerDegistir(s, no); } this.dis = false; this.nisan = 0; this._gec(no, true);
  }
  _yerDegistir(s, hedef) { for (let i = HELI_KOLTUK.length - 1; i >= 0; i--) if (i !== hedef && i !== this.no && !this._dolu(i)) { s.aracNo = i; return; } }
  _gec(no, ilk = false) {
    const c = this.P.c, a = this.a, o = c.oyuncu, eski = this.no, s = a.koltuk.arka.find((q) => q !== 'npc' && q.aracNo === no); if (s) { if (eski >= 0) s.aracNo = eski; else this._yerDegistir(s, no); } this.no = no; a.koltuk.ben = no; const k = HELI_KOLTUK[no], by = this.P.by, t = this.topta;
    /* oturunca dışarı bakar */ o.bakis.yaw = by + PI / 2 + (k[3] ?? 0) + PI; o.bakis.pitch = -0.12; this.gz = null; if (t) { const m = this.M.silahlar[t]; this.gy = 0; this.gp = -0.14; void m; c.tecizhat.aktif?.kaldir?.(); if (c._telsizElde) c._telsizEldeAyarla?.(false); } else if (!ilk) c.tecizhat.aktif?.cek?.(); this._gorunum(); ses.arayuz(ilk ? 'sec' : 'gez'); this._yaz(true);
  }
  _gorunum() { const c = this.P.c, m = c.motor, k = m.kamera; m.silahGizle = this.dis || !!this.topta || document.body.classList.contains('temiz-cekim'); k.near = this.dis ? 0.3 : 0.06; k.updateProjectionMatrix(); document.body.classList.toggle('heli-top', !!this.topta); document.body.classList.toggle('heli-dis', this.dis); if (this.dis || !this.topta) this.eller?.kapat(); }
  birak() { if (this.no < 0) return; this._by0 = null; this.a.koltuk.ben = -1; this.no = -1; this.dis = false; this.eller?.kapat(); this.panel.classList.remove('acik'); document.body.classList.remove('heli-top', 'heli-dis'); this.P.c.motor.silahGizle = false; this.P.c.tecizhat.aktif?.cek?.(); }

  /* ---------------- tuşlar ---------------- */
  /** @returns {'serbest'|true} serbest: tuşlar normal oyundaki gibi işler */
  girdi(g, t) {
    const P = this.P, T = P.c.tahliye, a = this.a, o = P.c.oyuncu, B_ = (k) => g.basili?.has?.(k);
    if (g.eylemBasildi('etkilesim')) { if (a.yerde) P.in(); else if (this._atla && performance.now() - this._atla < 1600) P.in(true); else { this._atla = performance.now(); P.c.hud.altyazi('Havadayız. Paraşütle atlamak için bir daha bas.', 1700); } return true; }
    if (t('KeyG')) { const S = this.topta === 'sag' ? 1 : this.topta === 'sol' ? this._eskiNo ?? 2 : 0; if (!this.topta) this._eskiNo = this.no; if (this.konuk) P.c.online.hat.yolla('heliBin', { id: this.konuk.id, no: S }); else this._gec(S); return true; }
    if (this.konuk) { if (t('KeyK')) { this.dis = !this.dis; this._gorunum(); ses.arayuz('gez'); return true; } if (this.topta || this.dis) { if (g.eylemBasildi('harita')) { P.c.harita.buyukDegistir(); if (P.c.harita.buyukAcik) g.kilidiBirak(); } return true; } return 'serbest'; }
    if (t('KeyK')) { this.dis = !this.dis; this._gorunum(); ses.arayuz('gez'); return true; }
    if (t('KeyP')) { P.kumandaAl(); return true; }
    if (t('KeyB') && a.yerde) { a.koltuk.arka.length ? P.c.filo.indir(a) : P.c.filo.bindir(a); return true; }
    if (t('KeyW')) T.soyle('yon', o.bakis.yaw); if (t('KeyS')) T.soyle('dur'); if (t('KeyA') || t('KeyD')) T.soyle('cember', this._bakilan(), t('KeyD') ? 1 : -1); if (t('Space')) T.soyle('yuksel'); if (t('ShiftLeft')) T.soyle('alcal'); if (t('KeyL')) { const p = this._bakilan(); if (p) T.yolcuHedefi(p.x, p.z); else P.c.hud.birlikSesi('Pilot', 'Orası seçilmiyor paşam, haritadan gösterin.'); }
    if (this.topta || this.dis) { if (g.eylemBasildi('harita')) { P.c.harita.buyukDegistir(); if (P.c.harita.buyukAcik) g.kilidiBirak(); } return true; } void B_; return 'serbest';
  }
  /** Bakılan yer: yerdeki nokta. */
  _bakilan() { const P = this.P, c = P.c, kam = c.motor.kamera, r = c.balistik.isin, k = c.oyuncu.ileriVektor; r.set(kam.position, k); r.far = 1400; const q = r.intersectObjects(P.D.isinHedefleri, false).find((x) => x.distance > 6); if (q) return q.point; if (k.y >= -0.015) return null; const p = V(); for (let t = 20; t < 1400; t += 12) { p.copy(kam.position).addScaledVector(k, t); if (p.y < P.yer(p.x, p.y, p.z)) return p; } return null; }

  /* ---------------- her kare ---------------- */
  /** Bakış, emir, tetik. Kameranın yeri karenin sonunda, makine yerine geldikten sonra konur (bak). */
  kare(o, dt, kapali) {
    const P = this.P, t = this.topta, c = P.c, n = this.M.grup, k = HELI_KOLTUK[this.no]; /* gövde dönünce bakış da döner */ o.bakis.yaw += fark(P.by, this._by0 ?? P.by); this._by0 = P.by; if (t) this._topcu(o, dt, t, kapali); o.konum.copy(n.localToWorld(A.set(k[2], k[1] - 0.52, -k[0]))); if (!t && !this.dis) { /* koltukta arkana dönemezsin */ const dg = P.by + PI / 2 + (k[3] ?? 0) + PI, ff = kistir(fark(o.bakis.yaw, dg), -1.75, 1.75); o.bakis.yaw = dg + ff; this._yanBak = Math.abs(ff); o.bakis.pitch = Math.max(o.bakis.pitch, -1.15 + Math.max(0, Math.abs(ff) - 0.9) * 0.9); } o.hiz.set(0, 0, 0); o.yerde = true; o.gozYuksekligi = 1.2; const nis = t && !kapali && c.girdi.fareTusu(2) ? 1 : 0; this.nisan = (this.nisan ?? 0) + (nis - (this.nisan ?? 0)) * Math.min(1, dt * 9); o.sarsinti += (0 - o.sarsinti) * Math.min(1, dt * 5.2); o.sarsintiFaz += dt * 34; this._yaz();
  }
  bak(o, dt) {
    const P = this.P, c = P.c, a = this.a, n = this.M.grup, kam = c.motor.kamera, t = this.topta, k = HELI_KOLTUK[this.no], ey = Math.atan2(n.matrixWorld.elements[8], n.matrixWorld.elements[10]); /* gövdenin yatışı, yönü çıkarılmış */ Q1.setFromAxisAngle(YU, ey).invert(); Q.copy(n.quaternion).multiply(Q1); o.konum.copy(n.localToWorld(A.set(k[2], k[1] - 0.52, -k[0])));
    if (this.dis) { const y = V(-Math.sin(o.bakis.yaw) * Math.cos(o.bakis.pitch), Math.sin(o.bakis.pitch), -Math.cos(o.bakis.yaw) * Math.cos(o.bakis.pitch)), h = V().copy(a.p).addScaledVector(y, -16); h.y += 1.6; const zy = P.yer(h.x, a.p.y + 3, h.z) + 0.8; if (h.y < zy) h.y = zy; kam.position.copy(h); kam.quaternion.setFromEuler(E.set(o.bakis.pitch, o.bakis.yaw, 0)); }
    else { if (t) { const m = this.M.silahlar[t]; m.egil.updateWorldMatrix(true, false); kam.position.copy(m.egil.localToWorld(A.set(0, 0.235, -0.74 + (this.gt ?? 0) * 0.02))); } else { const yn = k[3] ?? 0; kam.position.copy(n.localToWorld(A.set(k[2] + Math.cos(yn) * 0.17, k[1] + 0.69, -k[0] - Math.sin(yn) * 0.17))); } kam.quaternion.setFromEuler(E.set(o.bakis.pitch, o.bakis.yaw, 0)); Q1.identity().slerp(Q, t ? 0.92 : 0.72); kam.quaternion.premultiply(Q1); const s = 0.0014 + a.v * 0.00005; kam.position.y += Math.sin(P.t * 61) * s; kam.position.x += Math.sin(P.t * 47) * s * 0.7; }
    const sr = o.sarsinti; if (sr > 0.01) kam.position.add(A.set(Math.sin(o.sarsintiFaz * 1.7), Math.cos(o.sarsintiFaz * 2.3), 0).multiplyScalar(sr * 0.05)); if (t || this.dis) { const fov = this.dis ? 62 : 70 - 30 * this.nisan; if (Math.abs(kam.fov - fov) > 0.05) { kam.fov += (fov - kam.fov) * Math.min(1, dt * 9); kam.updateProjectionMatrix(); } } else o.fovKare(o.aktifSilah, dt);
    kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, P.D); if (t && !this.dis) this._tut(t);
  }
  /** Kapı makinelisi: bakışla döner, sol tık ateş, sağ tık yaklaştırır. */
  _topcu(o, dt, t, kapali) {
    const P = this.P, m = this.M.silahlar[t], dog = P.by + PI / 2 + (HELI_KOLTUK[this.no][3]) + PI, f = kistir(fark(o.bakis.yaw, dog), -1.18, 1.18); o.bakis.yaw = dog + f; o.bakis.pitch = kistir(o.bakis.pitch, -1.05, 0.22); this.gy = (this.gy ?? 0) + (f - (this.gy ?? 0)) * Math.min(1, dt * 16); this.gp = (this.gp ?? 0) + (o.bakis.pitch - (this.gp ?? 0)) * Math.min(1, dt * 16); m.don.rotation.y = this.gy; m.egil.rotation.x = -this.gp; this.gt = Math.max(0, (this.gt ?? 0) - dt * 9); if (P.c.girdi?.fareTusu?.(2)) m.donme = Math.max(m.donme, 14); this.bek = Math.max(0, (this.bek ?? 0) - dt); if (kapali || P.c.girdi === null) return;
    const g = P.c.girdi, a = this.a; if (!(g.fareTusu(0) || P._ates) || this.bek > 0) return; if (a.mermi <= 0) { this.bek = 0.4; ses.kuruTetik?.(); return; } this.bek = ARALIK; if (!(HILE.mermi || HILE.aracSaglam)) a.mermi--; this.gt = 1; m.egil.updateWorldMatrix(true, false); const p = (m.donme = 34, m.namlu.getWorldPosition(V())), y = V(0, 0, 1).transformDirection(m.egil.matrixWorld), s = 0.0045; y.x += isaretliRastgele(s); y.y += isaretliRastgele(s); y.z += isaretliRastgele(s); y.normalize(); P._mermi(p, y); if ((this._sk = (this._sk ?? 0) + 1) % 2) ses.atis('makineli', p); P.c.patlama.namlu?.(p, y, 0.24); o.bakis.pitch += 0.0016; o.bakis.yaw += isaretliRastgele(0.0022); P.c.oyuncu.sarsintiEkle(0.05); P.c.algi?.ates?.(false);
  }
  _tut(t) { const m = this.M.silahlar[t], e = this.eller ??= new TutunanEller(this.P.c.motor.sahne), kam = this.P.c.motor.kamera, il = V(0, 0, 1).transformDirection(m.egil.matrixWorld), yu = V(0, 1, 0).transformDirection(m.egil.matrixWorld), sg = V().crossVectors(yu, il).normalize(); for (const q of ['sag', 'sol']) { const s = q === 'sag' ? -1 : 1, p = m.egil.localToWorld(m.el[q].clone()), om = V().copy(kam.position).addScaledVector(sg, s * 0.24).addScaledVector(yu, -0.30).addScaledVector(il, -0.14); e.yer(q, p, yu, V().copy(il).negate(), om); } }

  /* ---------------- er topçular ---------------- */
  /** Kapı makinelisinin başındaki er, gördüğü düşmana kısa seriler atar. */
  erler(dt) {
    const P = this.P, a = this.a, M = this.M, c = P.c; if (!M) return; for (let i = 0; i < 2; i++) {
      const t = TOPCU[i], m = M.silahlar[t]; if (m.donme > 0.05) { m.namlular.rotation.z += m.donme * dt; m.donme *= Math.exp(-2.2 * dt); } if (this.no === i) continue; const s = a.koltuk.arka.find((q) => q !== 'npc' && q.aracNo === i); m.bt = (m.bt ?? 0) - dt; if (!s) { m.don.rotation.y += (0 - m.don.rotation.y) * Math.min(1, dt * 2); m.egil.rotation.x += (0.12 - m.egil.rotation.x) * Math.min(1, dt * 2); m.h = null; continue; }
      if (m.bt <= 0) { m.bt = 0.35; m.h = null; if (!a.yerde || c.dalgalar.aktifSayi) { M.grup.updateMatrixWorld(true); const Y = KAPI_SILAH[t]; let en = 300; for (const d of c.dalgalar.aktifDusmanlar) { if (!d.canli) continue; const y = M.grup.worldToLocal(A.set(d.konum.x, d.konum.y + 1, d.konum.z)), dz = (y.z - Y.m[2]) * Y.s, dx = y.x - Y.m[0], u = Math.hypot(dx, dz, y.y); if (dz < 2 || u > en || Math.abs(Math.atan2(dx, dz)) > 1.1) continue; if (P.D.gorusAcikMi && !P.D.gorusAcikMi(B.copy(a.p).setY(a.p.y - 0.4), V(d.konum.x, d.konum.y + 1.2, d.konum.z))) continue; en = u; m.h = d; } } }
      if (!m.h?.canli) continue; const y = M.grup.worldToLocal(A.set(m.h.konum.x, m.h.konum.y + 1, m.h.konum.z)), Y = KAPI_SILAH[t], dx = y.x - Y.m[0], dz = (y.z - Y.m[2]) * Y.s, dy = y.y - Y.m[1], yw = Math.atan2(dx * Y.s, dz), eg = -Math.atan2(dy, Math.hypot(dx, dz)), q = Math.min(1, dt * 5); m.don.rotation.y += (yw - m.don.rotation.y) * q; m.egil.rotation.x += (eg - m.egil.rotation.x) * q; if (Math.abs(yw - m.don.rotation.y) + Math.abs(eg - m.egil.rotation.x) > 0.05) continue;
      m.at = (m.at ?? 0) - dt; if (m.at > 0) continue; m.sr = (m.sr ?? 0) + 1; m.donme = 34; m.at = m.sr % 9 ? 0.1 : 0.9 + Math.random() * 0.8; m.egil.updateWorldMatrix(true, false); const p = m.namlu.getWorldPosition(V()), yn = V(0, 0, 1).transformDirection(m.egil.matrixWorld), sp = 0.014; yn.x += isaretliRastgele(sp); yn.y += isaretliRastgele(sp); yn.z += isaretliRastgele(sp); yn.normalize(); ses.atis('makineli', p); c.patlama.namlu?.(p, yn, 0.22); const r = c.balistik.atesEt(p, yn, { menzil: 420, dusmanlar: c.dalgalar.dusmanlar }); c.balistik.izEkle(p, r ? r.nokta : V().copy(p).addScaledVector(yn, 300)); const d = r?.dusman; if (d && !r.canli && d.hasarAl) { c.balistik.kanEfekti(r.nokta, yn); if (d.hasarAl(34, r.bolge ?? 'govde', yn.clone(), 'm416')?.oldurdu) c.dalgalar.oldurmeKaydet(d); } else if (r?.tur === 'dunya') c.balistik.isabetEfekti(r.nokta, r.normal, r.yuzey);
    }
  }

  /* ---------------- emir şeridi ---------------- */
  _yaz(hepsi = false) {
    const T = this.P.c.tahliye, a = this.a, t = this.topta, K0 = this.konuk, an = `${t}${this.dis}${a.yerde}${T.durumMetni}${a.koltuk.arka.length}${K0?.id}`; if (hepsi || this._an !== an) { this._an = an; const K = K0 ? [['G', t === 'sag' ? 'Sol makineliye' : t === 'sol' ? 'Yerime otur' : 'Kapı makinelisi'], ['K', this.dis ? 'İçeriden bak' : 'Dışarıdan bak'], ['F', a.yerde ? 'İn' : 'Paraşütle atla']] : [['W', 'Baktığım yöne'], ['S', 'Dur, bekle'], ['A D', 'Çevresinde dön'], ['Boşluk Shift', 'Yüksel, alçal'], ['L', 'Baktığım yere in'], ['H', 'Haritadan göster'], ['G', t === 'sag' ? 'Sol makineliye' : t === 'sol' ? 'Yerime otur' : 'Kapı makinelisi'], ['K', this.dis ? 'İçeriden bak' : 'Dışarıdan bak'], ['P', 'Kumandayı al'], ['F', a.yerde ? 'İn' : 'Paraşütle atla'], ...(a.yerde ? [['B', a.koltuk.arka.length ? 'Askerleri indir' : 'Askerleri bindir']] : [])]; this.panel.replaceChildren(el('div', { class: 'he-ust' }, el('b', { metin: K0 ? K0.ad : 'Pilot' }), el('span', { metin: K0 ? 'uçuruyor' : T.durumMetni }), el('i', { class: 'he-mermi' }), el('em', { class: 'he-irt' })), el('div', { class: 'he-tus' }, ...K.map(([q, m]) => el('span', {}, el('kbd', { metin: q }), m)))); this.panel.classList.add('acik'); const L = this.panel.lastChild; L.style.animation = 'none'; void L.offsetWidth; L.style.animation = ''; }
    const m = this.panel.querySelector('.he-mermi'), i = this.panel.querySelector('.he-irt'), mt = t ? `${a.mermi} mermi` : '', it = `${Math.max(0, Math.round(a.p.y - this.P.yer(a.p.x, a.p.y, a.p.z) - a.T.pay))} m · ${Math.round(a.v * 3.6)} km/sa`; if (m && m.textContent !== mt) m.textContent = mt; if (i && i.textContent !== it) i.textContent = it;
  }
  karsila() { this.P.c.hud.birlikSesi('Pilot', rastgeleSec(['Hoş geldiniz paşam. Nereye?', 'Yerinizi aldıysanız kalkalım. Yön sizden.', 'Tutunun paşam. Söyleyin, uçayım.'])); }
}

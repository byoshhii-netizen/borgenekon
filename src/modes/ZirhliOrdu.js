/* ============================================================
   ZirhliOrdu.js — ZIRHLI KOLLAR

   Karşı taraf artık yalnız yaya gelmez. Mareşal'in yakıtı ve
   zırhlı parkı ayaktaysa baskına tank, kamyon, keşif cipi katar.

   Kol nasıl savaşır?
     yol      geçitten sırayla iner, aralık bırakır
     mevzi    tank hattın karşısında durur, namlusunu en değerli
              hedefe çevirir: tankımız, kalabalık, sen, bina
     indirme  kamyon yıkıntıların ardında asker bırakıp döner
     ileri    hattımız eridiyse tanklar kapıdan girer
     şehir    MEKANİZE HÜCUM: tanklar yol açar, kamyonlar durmadan
              Közlüpınar'a iner, kasabayı kuşatır (bkz. Isgal.js)
     dönüş    baskın bitince geldiği yoldan çekilir

   Bizim taraf: askerler tanksavar atar, parktaki tanklardan biri
   mürettebatıyla hatta çıkar. İkincisi sana kalır.
   ============================================================ */
import { aracStokla } from '../entities/AracModel.js';
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { gecitX } from '../world/Terrain.js';
import { erOturt } from '../entities/OturanEr.js';
import { PARK_YERLERI } from '../world/AracParki.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, MEYDAN = [-4, 215];
const HAFIF = (a) => ['rys', 'cip', 'samum'].includes(a.tip);
const ODUL = { medved: 2100, molot: 2800, bizon: 1700, rys: 900, los: 900, akrep: 1500, samum: 800, yagmur: 1000, deve: 800, kalkan: 2600, tir: 1400, kamyon: 900, cip: 700, araba: 200 };

export class ZirhliOrdu {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.F = cephe.filo; this.F.zirhliVuruldu = (a) => this._vuruldu(a); this.sifirla(); }
  sifirla() { this.kol = []; this.sira = []; this.sehir = false; this.biz = null; this.t = 0; this.at = 6; this.imha = 0; this._no = (this._no ?? 0) + 1; }
  get ayakta() { return this.kol.filter((a) => a.canli); }

  /* ---------------- kolun kurulması ---------------- */
  /** Baskın başladığında: kaç araç, hangi görevle? */
  /** Kol, piyadeyle birlikte önceden yola çıkar: parktan hatta varmak bir dakika sürer. */
  erkenBasla(dalga, plan) { if (this._once === dalga) return; this._once = dalga; this._basla(dalga, plan); }
  basladi(dalga, plan) { if (this._once === dalga) return; this._once = dalga; this._basla(dalga, plan); }
  _basla(dalga, plan) {
    const c = this.c, M = c.maresal; if (c.modAdi !== 'cephe' || c.isgal.surer) return; if (dalga < 2 || !M.ayakta('yakit') || M.yakit < 12) return;
    const guc = kistir(M.yakit / 80, 0.4, 1), uslup = plan?.uslup, sehir = dalga >= 5 && dalga - (this.sonSehir ?? 0) >= 3 && Math.random() < 0.55 && !c.isgal.bayrakYok; let tank = dalga < 3 ? 1 : dalga < 5 ? 2 : dalga < 9 ? 3 : 4, kam = dalga < 4 ? 1 : 2, cip = dalga < 4 ? 1 : 2; if (plan?.buyuk) { tank++; kam++; } if (uslup === 'sizma') { tank = Math.min(tank, 1); cip++; } if (uslup === 'yigin') tank = Math.min(5, tank + (dalga > 3 ? 1 : 0)); if (sehir) { tank = Math.max(2, tank); kam = 3; this.sonSehir = dalga; }
    this.kolKur({ tank: Math.round(tank * guc), kamyon: Math.max(sehir ? 2 : 0, Math.round(kam * guc)), cip: Math.round(cip * guc), sehir, x: plan?.baskin?.asil ?? 0 }); M.yakit -= 6 + tank * 4 + kam * 2;
  }
  kolKur({ tank = 1, kamyon = 1, cip = 1, sehir = false, x = 0 } = {}) {
    this.sehir = sehir; this.asil = x; this.ts = 0; const L = []; for (let i = 0; i < cip; i++) L.push('rys'); for (let i = 0; i < tank; i++) L.push(i % 3 === 1 ? 'medved' : 'kalkan'); for (let i = 0; i < kamyon; i++) L.push(sehir && i === 0 ? 'tir' : i % 2 ? 'bizon' : 'los'); if (tank > 2 && !sehir && Math.random() < 0.5) L.push('molot'); L.forEach((tip, i) => this.sira.push({ tip, t: 2 + i * 5.5, no: i })); if (!L.length) return 0;
    const c = this.c, n = this._no; setTimeout(() => { if (!c.aktif || n !== this._no) return; c.hud.bildirim(sehir ? 'MEKANİZE HÜCUM' : 'ZIRHLI KOL GELİYOR', sehir ? 'Tanklar yol açıyor, kamyonlar kasabaya iniyor' : tank ? `Geçitte ${tank} tank görüldü` : 'Geçitten araç sesi geliyor', 'tehlike', 4600, 'zirhli'); ses.siren(V(0, 4, 20), sehir ? 9 : 4); if (sehir) c.isgal._telsiz(['Bu sefer hattı dert etmiyorlar. Kol doğruca kasabaya gidiyor!', 'Tankları durdur. Kamyonlar yola dizilirse kasaba elden gider.']); }, 6500); return L.length;
  }
  _dogur(q) {
    /* yoktan belirmez: Volkarya parkındaki sağlam araçlardan biri yola çıkar; park boşsa o araç gelmez */ const a = this.c.volkFilo?.al(q.tip) ?? this.c.volkFilo?.al({ medved: 'kalkan', kalkan: 'medved', bizon: 'los', los: 'bizon' }[q.tip]); if (!a) return (q.den = (q.den ?? 0) + 1) > 30 ? null : false;
    const kap = { tir: 11, los: 7, bizon: 6 }[a.tip] ?? 0; a.z = { hal: 'yol', no: q.no, yuk: kap, t: 0, ates: rastgele(2, 5), hb: 0 }; if (kap && a.T.arka) a.oturan = erOturt(a, kap, 'piyade', this.D); this.kol.push(a); this._yer(a); return true;
  }
  /** Aracın hattaki yeri. */
  _yer(a) {
    const n = a.z.no, x = this.asil * 0.55; if (a.T.tur === 'tank') { const k = this.ayakta.filter((q) => q.T.tur === 'tank').indexOf(a), y = [[0, -74], [-20, -66], [21, -70], [-40, -80], [42, -82]][Math.max(0, k) % 5]; this._git(a, x + y[0], y[1], 0.85); } else if (HAFIF(a)) this._git(a, x + (n % 2 ? 30 : -30), -58, 1); else if (this.sehir) this._git(a, 6 - n * 4, -96, 0.9); else this._git(a, x + (n % 2 ? 17 : -15), -88 - (n % 3) * 6, 0.9);
  }
  _git(a, x, z, hiz = 1, hal = 'yol', bitti = null) { a.z.hal = hal; a.z.vardi = false; this.F.git(a, x, z, { hiz, bitti: (ok) => { if (!a.canli) return; a.z.vardi = true; a.z.ok = ok; bitti?.(ok); } }); }

  /* ---------------- hedef ---------------- */
  _hedef(a, volk) {
    const c = this.c, g = a.dunya(0, 2.0, 0.6, V()), B = [], ekle = (p, puan, ek) => { const u = Math.hypot(p.x - a.p.x, p.z - a.p.z); if (u < (ek.men ?? 240) && u > 6) B.push({ p, u, pu: puan - u * 0.12, ...ek }); };
    for (const q of this.F.liste) if (q.canli && q.volk !== volk && (q.volk || q.koltuk.surucu || q === this.F.binili)) ekle(V(q.p.x, q.p.y + 1.1, q.p.z), q.T.tur === 'tank' ? 60 : 42, { arac: q, men: 260 });
    if (volk) { const o = c.oyuncu; if (!o.arac && !o.olu && c.algi.gorur(g, 150)) ekle(V(o.konum.x, o.konum.y + 0.9, o.konum.z), 26, { o, men: 170, yaya: true }); for (const s of c.birlik?.askerler ?? []) if (s.canli && s.durumKodu === 'gorevde' && !s.siginakIzni) ekle(V(s.konum.x, s.konum.y + 0.9, s.konum.z), 20 + Math.random() * 8, { s, men: 190, yaya: true }); if ((!B.length || Math.random() < 0.25) && c.yikim.liste.filter((q) => q.yikik && q.z > -5).length < 4) for (const b of c.yikim.liste) if (!b.yikik && b.z > -5 && (b.ad !== 'yikik')) ekle(V(b.x, b.y + 1.8, b.z), 6, { b, men: 130 }); }
    else for (const d of c.dalgalar.aktifDusmanlar) if (d.canli) ekle(V(d.konum.x, d.konum.y + 0.9, d.konum.z), 22 + Math.random() * 6, { d, men: 180, yaya: true });
    B.sort((x, y) => y.pu - x.pu); for (const h of B.slice(0, 7)) if (h.b || this.D.gorusAcikMi(g, h.p)) return h; return null;
  }
  _canlimi(h) { return h && (h.arac ? h.arac.canli : h.s ? h.s.canli && h.s.durumKodu === 'gorevde' : h.o ? !h.o.olu && !h.o.arac : h.d ? h.d.canli : !h.b.yikik); }
  /** Kule ve ateş: iki taraf da bunu kullanır. */
  _ates(a, dt, volk) {
    const z = a.z; if (!a.m.kule) return; if ((z.hb -= dt) <= 0 || !this._canlimi(z.h)) { z.hb = rastgele(1.4, 2.4); const e = z.h; z.h = this._hedef(a, volk); if (z.h && (z.h.arac ?? z.h.s ?? z.h.o ?? z.h.d ?? z.h.b) !== (e?.arac ?? e?.s ?? e?.o ?? e?.d ?? e?.b)) { z.ates = Math.max(z.ates, volk ? rastgele(1.6, 3.2) : 1); z.sap = V(isaretliRastgele(1), isaretliRastgele(0.4), isaretliRastgele(1)); } }
    const h = z.h; a.mgHedef = null; if (!h) { a.hedefYaw = null; return; } const p = h.arac ? V(h.arac.p.x, h.arac.p.y + 1.1, h.arac.p.z) : h.b ? h.p : V((h.s ?? h.o ?? h.d).konum.x, (h.s ?? h.o ?? h.d).konum.y + 0.8, (h.s ?? h.o ?? h.d).konum.z), k = a.m.namlu.getWorldPosition(V()), u = p.distanceTo(k); h.u = u; const q = (volk ? 0.017 : 0.010) * u; z.sap ??= V(); const e = V(p.x + z.sap.x * q, p.y + z.sap.y * q * 0.5, p.z + z.sap.z * q).sub(k); a.nisan(Math.atan2(e.x, e.z), Math.atan2(e.y + u * u * 0.00002, Math.hypot(e.x, e.z)));
    const tank = a.T.tur === 'tank' && !a.T.oto, uzunMg = !!(a.T.mg?.patlar || a.T.roket); if (tank && (z.ates -= dt) <= 0 && a.hazirNisan && a.dolum <= 0 && Math.abs(a.v) < 5 && !(volk && h.yaya && u < 14)) { if (h.b || this.D.gorusAcikMi(k, p)) { if (a.topAt()) { z.ates = volk ? rastgele(6.5, 10) : rastgele(5, 7.5); z.sap = V(isaretliRastgele(1), isaretliRastgele(0.4), isaretliRastgele(1)); } } else z.hb = 0; }
    /* makineli: kısa seriler */ if ((h.yaya || uzunMg) && u < (uzunMg ? 210 : 120) && a.hazirNisan && !(a.T.top && !a.T.mg)) { z.mg = (z.mg ?? 0) - dt; if (z.mg <= -1.0) z.mg = rastgele(1.2, 2.6); if (z.mg <= 0 && (tank || uzunMg || u < 105) && (!uzunMg || h.b || this.D.gorusAcikMi(k, p))) { a.mgHedef = volk ? { p, u, s: h.s, o: h.o, a: h.arac } : null; a.mgAt(); } }
  }

  /* ---------------- her kare ---------------- */
  /** Hat sakinken eksilen model yenilenir. */
  _stokla(dt) { if (this.kol.length || this.sira.length || this.c.dalgalar.aktifSayi > 0) { this._st = 9; return; } if ((this._st = (this._st ?? 9) - dt) <= 0) { this._st = 9; aracStokla(); } }
  guncelle(dt) {
    this._stokla(dt);
    const c = this.c; if (c.modAdi !== 'cephe') return; this.t += dt; this.ts = (this.ts ?? 0) + dt; for (const q of [...this.sira]) if ((q.t -= dt) <= 0) { { const r = this._dogur(q); if (r !== false) this.sira.splice(this.sira.indexOf(q), 1); else q.t = 1.5; } }
    this.kol = this.kol.filter((a) => { const k = !a.yok && a.canli && a.volk; if (!k) { a.oturan?.kaldir(); a.oturan = null; } return k; }); if (this.kol.length || this.biz) this._karar(dt); for (const a of [...this.kol]) { a.z.t += dt; this._akil(a, dt); this._ates(a, dt, true); } if (this.kol.length) { this._tanksavar(dt); this._bizim(dt); } else if (this.biz) this._bizim(dt); if ((this._gz = (this._gz ?? 0) - dt) <= 0) { this._gz = 0.6; const o = c.oyuncu.konum; for (const a of this.kol) a.bilinir = Math.hypot(a.p.x - o.x, a.p.z - o.z) < 190 || (c.birlik?.askerler ?? []).some((s) => s.canli && s.konum.distanceTo(a.p) < 130); }
  }
  /** Kolun genel gidişi, saniyede bir. */
  _karar(dt) {
    if ((this._k = (this._k ?? 0) - dt) > 0) return; this._k = 1; const c = this.c, d = c.dalgalar, I = c.isgal, savas = d.dalgaDurumu === 'aktif' || I.surer || (d.dalgaDurumu === 'ara' && this._once === d.dalga); if (!savas && !this.sira.length && this.ts > 25) { for (const a of [...this.kol]) if (a.z.hal !== 'don') this._don(a); return; }
    if (I.asama === 'cekilme' || I.asama === 'yara') { for (const a of [...this.kol]) if (a.z.hal !== 'don') this._don(a); this.sehir = false; return; }
    const on = (c.birlik?.askerler ?? []).filter((s) => s.canli && s.durumKodu === 'gorevde' && s.konum.z < 62).length + (this.F.binili && !this.F.binili.volk ? 2 : 0); if (!this.girdi && (this.sehir && this.ts > 62 || on <= 2 && this.ts > 45 || I.bayrakYok || I.surer)) { this.girdi = true; for (const a of this.kol) if (a.z.hal !== 'don') this._ileri(a); if (this.kol.length && !I.surer) c.hud.bildirim('ZIRHLILAR KAPIDAN GİRİYOR', 'Tanklar hattı aştı, kasabaya yöneldi', 'tehlike', 4600, 'zirhli'); } if (!this.kol.length) this.girdi = false;
  }
  _ileri(a) {
    const n = a.z.no; if (a.T.tur === 'tank') { const k = Math.max(0, this.ayakta.filter((q) => q.T.tur === 'tank').indexOf(a)), y = [[22, 215], [-46, 215], [-12, 176]][k % 3]; this._git(a, y[0], y[1], 0.8, 'sehir', () => this._gozdagi(a)); } else if (a.z.yuk > 0) this._git(a, [-14, 12, 34][n % 3], 215, 1, 'sehir', () => { this._indir(a, true); }); else if (HAFIF(a)) this._git(a, n % 2 ? 60 : -66, 215, 1, 'sehir'); else this._don(a);
  }
  /** Tank kasabaya girince bir evi yıkar: teslim olun demenin yolu. */
  _gozdagi(a) { const b = this.c.yikim.liste.filter((q) => !q.yikik && ['ev', 'apartman'].includes(q.ad) && q.z > 180).sort((x, y) => Math.hypot(x.x - a.p.x, x.z - a.p.z) - Math.hypot(y.x - a.p.x, y.z - a.p.z))[0]; if (b && Math.hypot(b.x - a.p.x, b.z - a.p.z) < 60) { a.z.h = { b, p: V(b.x, b.y + 2, b.z), u: 40 }; a.z.hb = 9; a.z.ates = 1.4; } }
  _don(a) { a.oturan?.kaldir(); a.oturan = null; if (a.ulkeYeri && this.c.volkFilo) { const i = this.kol.indexOf(a); if (i >= 0) this.kol.splice(i, 1); this.c.volkFilo.don(a); return; } this._git(a, gecitX(-965), -965, 1, 'don', () => this._sil(a)); a.z.sil = 0; }
  _sil(a) { if (this.F.uzaklik(a.p) > 60 || a.z.sil > 40) { a.canli = false; a.sil = 1e3; a.kaldir(); const i = this.F.liste.indexOf(a); if (i >= 0) this.F.liste.splice(i, 1); } else { a.z.bek = true; } }
  _akil(a, dt) {
    const z = a.z; if (z.hal === 'don') { z.sil = (z.sil ?? 0) + dt; if (z.vardi && z.bek) this._sil(a); else if (z.sil > 200) this._sil(a); return; }
    if (z.vardi && z.hal === 'yol') { z.hal = 'mevzi'; z.t = 0; if (z.yuk > 0 && !this.sehir) this._indir(a, false); } else if (z.vardi && z.ok === false && z.hal === 'sehir') { z.hal = 'mevzi'; }
    if (z.inen > 0 && (z.ara = (z.ara ?? 0) - dt) <= 0) { z.ara = 0.7; z.inen--; a.oturan?.say(z.inen); this._erIndir(a, z.sehirde); if (!z.inen) { if (z.sehirde) z.hal = 'sehirde'; else setTimeout(() => a.canli && this._don(a), 1800); } }
    /* tank mevzide kıpırdar: aynı yerde beklemez, isabet alınca geri çekilir */ if (z.hal === 'mevzi' && a.T.tur === 'tank' && !a.gorev && z.t > (z.sab ??= rastgele(14, 24))) { z.t = 0; z.sab = rastgele(14, 26); const o = z.ev ??= { x: a.p.x, z: a.p.z }, zor = a.can < a.enCan * 0.45; this.F.git(a, o.x + isaretliRastgele(13), zor ? o.z - 26 : kistir(o.z + isaretliRastgele(9), -92, -52), { hiz: 0.6 }); }
    if (z.hal === 'mevzi' && (HAFIF(a) || a.tip === 'bizon') && !a.gorev && z.t > (z.sab ??= rastgele(5, 9))) { z.t = 0; z.sab = rastgele(6, 12); const o = z.ev ??= { x: a.p.x, z: a.p.z }; this.F.git(a, kistir(o.x + isaretliRastgele(34), -95, 95), kistir(o.z + isaretliRastgele(16), -84, -46), { hiz: 0.9 }); }
  }
  _indir(a, sehirde) { a.z.inen = a.z.yuk; a.z.yuk = 0; a.z.sehirde = sehirde; a.kum.el = true; const I = this.c.isgal; if (sehirde && !I.surer && this.c.modAdi === 'cephe') { I.basla(); } }
  _erIndir(a, sehirde) {
    const n = a.dunya(isaretliRastgele(1.2), 0, -(a.T.d / 2 + (a.tip === 'tir' ? 10.5 : 1.6)), V()), y = this.D.yolAgi.acikYer(n.x, n.z, 9, true)?.clone(); if (!y) return; y.y = this.D.yukseklik(y.x, y.z); const d = this.c.dalgalar.dogurTur(rastgeleSec(['piyade', 'piyade', 'agirSilah', 'zirhli', 'komando']), y); if (d) this.F.kapilar.dusman(d, a, a.z.inen); if (sehirde && this.c.isgal.surer) this.c.isgal._isgalci(d);
  }
  /** Bizim askerler zırhlıya tanksavar atar. */
  _tanksavar(dt) {
    if ((this.at -= dt) > 0) return; this.at = rastgele(5.5, 10); const H = this.ayakta.filter((a) => a.bilinir), L = (this.c.birlik?.askerler ?? []).filter((s) => s.canli && s.durumKodu === 'gorevde' && !s.siginakIzni); if (!H.length || !L.length) return; for (let i = 0; i < 6; i++) { const h = rastgeleSec(H), s = rastgeleSec(L), u = s.konum.distanceTo(h.p); if (u > 135 || u < 12) continue; const n = V(s.konum.x, s.konum.y + 1.5, s.konum.z), e = V(h.p.x, h.p.y + 1.1, h.p.z); if (!this.D.gorusAcikMi(n, e)) continue; const isa = Math.random() < kistir(0.78 - u / 260, 0.3, 0.75); if (!isa) e.add(V(isaretliRastgele(5), 0, isaretliRastgele(5))); else e.add(V(h.v * Math.sin(h.yaw) * u / 62, 0, h.v * Math.cos(h.yaw) * u / 62));
      this.c.maresal.roket.at(n, e, { hiz: 62, R: 3.4, hasar: 0, sac: 0.3, onPatla: (p) => { this.c.havaDestegi._patlamaEfekti(p, 3.2, { zemin: 'metal', yikma: true, haric: h }); if (h.canli && Math.hypot(p.x - h.p.x, p.z - h.p.z) < 4.2) h.hasarAl(rastgele(230, 380), 'top'); } }); return; }
  }
  /** Parktaki birinci tank, mürettebatıyla hatta çıkar. */
  _bizim(dt) {
    if (!this.c.kuvvet?.acik('zirhli')) return;
    const F = this.F; let a = this.biz; if (!a) { if (!this.ayakta.some((q) => q.T.tur === 'tank' || HAFIF(q)) || this.c.isgal.asama === 'rehine') return; a = F.liste.find((q) => !q.volk && q.canli && q.T.tur === 'tank' && q.parkNo === 0 && !q.koltuk.surucu && q !== F.binili && !F.binecek.some((w) => w.a === q)); if (!a || Math.hypot(a.p.x - PARK_YERLERI[0].x, a.p.z - PARK_YERLERI[0].z) > 9) { this.biz = null; return; } this.biz = a; a.koltuk.surucu = 'npc'; a.z = { hal: 'yol', t: 0, ates: 2, hb: 0, no: 0 }; F.git(a, 3, 34, { hiz: 0.9, bitti: () => { a.z.hal = 'mevzi'; } }); this.c.hud.birlikSesi('Kalkan 11', 'Motor çalıştı, hatta çıkıyoruz paşam.'); }
    if (!a.canli || a === F.binili || a.koltuk.surucu !== 'npc') { this.biz = null; return; } this._ates(a, dt, false); a.z.t += dt; const H = this.ayakta; if (H.length && a.z.hal === 'mevzi' && !a.gorev && !a.z.h && a.z.t > 7) { a.z.t = 0; const h = H.reduce((x, y) => (x.p.distanceTo(a.p) < y.p.distanceTo(a.p) ? x : y)), s = h.p.z > 40; F.git(a, s ? h.p.x * 0.6 : kistir(h.p.x * 0.4, -14, 14), s ? h.p.z - 55 : -12, { hiz: 0.75 }); } if (!H.length && !this.sira.length && a.z.hal !== 'don') { a.z.hal = 'don'; a.hedefYaw = null; const y = PARK_YERLERI[0]; F.git(a, y.x, y.z - 6, { yakin: 6, bitti: () => { if (a !== F.binili) { a.koltuk.surucu = null; a.kum.el = true; if (F.uzaklik(a.p) > 45) { a.p.x = y.x; a.p.z = y.z; a.yaw = y.yaw; a._zemin(1, true); } } this.biz = null; } }); }
  }
  _vuruldu(a) { const p = Math.round((ODUL[a.tip] ?? 500)); this.imha++; oyun.paraEkle?.(p, 'zirhli'); this.c.maresal.moral -= a.T.tur === 'tank' ? 5 : 2; this.c.hud.bildirim(a.T.tur === 'tank' ? 'TANK İMHA' : 'ARAÇ İMHA', `${a.ad} · +${p.toLocaleString('tr-TR')} ₺`, 'basari', 2600, 'imha'); if (a.z?.yuk > 0 || a.z?.inen > 0) a.z.yuk = a.z.inen = 0; }

  kayit() { return { k: this.ayakta.map((a) => [a.tip, Math.round(a.p.x), Math.round(a.p.z), +a.yaw.toFixed(2), Math.round(a.can), a.z.hal, a.z.yuk, a.z.no]), s: this.sehir, x: this.asil ?? 0, so: this.sonSehir ?? 0 }; }
  durumuYukle(k) { for (const a of this.kol) { a.canli = false; a.sil = 1e3; } this.sifirla(); if (!k) return; this.sehir = !!k.s; this.asil = k.x ?? 0; this.sonSehir = k.so ?? 0; this.ts = 40; for (const [tip, x, z, yaw, can, hal, yuk, no] of k.k ?? []) { const a = this.F.ekle(tip, { volk: true, x, z, yaw, no: String(40 + no), renk: 0x4a5256 }); a.koltuk.surucu = 'npc'; a.mermi = 999; a.can = can; a.z = { hal: 'yol', no, yuk, t: 0, ates: 5, hb: 0 }; this.kol.push(a); if (hal === 'don') this._don(a); else if (hal === 'sehir' || hal === 'sehirde') this._ileri(a); else this._yer(a); } }
}

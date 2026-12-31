/* ============================================================
   Olaylar.js — SENARYO YÜRÜTÜCÜSÜ

   diyalog/Senaryolar.js'teki senaryoları işletir. Hat sakinken
   birkaç dakikada bir telsizden biri seslenir; ne olduğu her
   seferinde başkadır. Yer, sayı, saat ve yolda çıkan büküm
   değiştiği için aynı senaryo da ikinci kez aynı oynanmaz.

   Gitmek zorunlu değildir: gidilmezse vakti dolunca kapanır,
   bazılarının bedeli olur. Aynı anda tek senaryo sürer.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { HILE } from '../core/HileDurumu.js';
import { parca } from '../entities/FuzeModel.js';
import { SENARYOLAR, BARIS, BUKUMLER, YER } from '../diyalog/Senaryolar.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const GEC = ['Geç kaldık Başkanım.', 'Kimse yetişemedi.', 'Olan oldu, sayım yapıyoruz.', 'Başka zamana kaldı.'];
/** Yerden alınan eşyalar. */
const ESYA = {
  canta: (K) => { K.kutu(0.5, 0.34, 0.2, 0, 0.17, 0, 'kumas', 0x59603f, { rx: -0.12 }); K.kutu(0.52, 0.12, 0.23, 0, 0.32, 0.01, 'kumas', 0x4a5136); for (const s of [-0.13, 0.13]) K.kutu(0.04, 0.3, 0.015, s, 0.18, 0.115, 'kumas', 0x3a2c1c); },
  belge: (K) => { K.kutu(0.34, 0.03, 0.26, 0, 0.02, 0, 'saten', 0x7a5a38, { ry: 0.3 }); K.kutu(0.29, 0.012, 0.21, 0.02, 0.043, 0.01, 'kumas', 0xe9e1c9, { ry: 0.42 }); },
  telsiz: (K) => { K.kutu(0.36, 0.3, 0.14, 0, 0.15, 0, 'saten', 0x4a513c); K.cubuk([0.13, 0.3, 0], [0.16, 1.1, 0.02], 0.007, 'metal', 0x24262a, { s: 6 }); for (let i = 0; i < 3; i++) K.silindir(0.022, 0.022, 0.03, -0.1 + i * 0.09, 0.24, 0.08, 'saten', 0x1d1f21, { rx: PI / 2, s: 14 }); K.kutu(0.16, 0.05, 0.01, -0.05, 0.13, 0.072, 'isik', 0x8fbf6a); },
  sedye: (K) => { for (const s of [-0.27, 0.27]) K.cubuk([s, 0.12, -1.1], [s, 0.12, 1.1], 0.022, 'ahsap', 0x7a5f3e, { s: 8 }); K.kutu(0.52, 0.02, 1.9, 0, 0.12, 0, 'kumas', 0x6e7652); K.kutu(0.42, 0.16, 1.15, 0, 0.21, 0.24, 'kumas', 0x8a6a4a, { rx: 0.02 }); K.kure?.(0.11, 0, 0.24, -0.62, 'duz', 0xb98a68, { s: 16 }); K.kutu(0.22, 0.05, 0.16, 0, 0.32, -0.62, 'kumas', 0xe8e4da); },
  kutu: (K) => { K.kutu(0.56, 0.34, 0.4, 0, 0.17, 0, 'saten', 0xd8d4c8); K.kutu(0.58, 0.05, 0.42, 0, 0.34, 0, 'saten', 0xb9b4a6); K.kutu(0.2, 0.06, 0.01, 0, 0.2, 0.205, 'saten', 0xb3261c); K.kutu(0.06, 0.2, 0.011, 0, 0.2, 0.205, 'saten', 0xb3261c); },
  sandik: (K) => { K.kutu(0.9, 0.36, 0.42, 0, 0.18, 0, 'ahsap', 0x5e6440); for (const s of [-0.4, 0.4]) K.kutu(0.05, 0.38, 0.44, s, 0.19, 0, 'ahsap', 0x4a4f33); K.kutu(0.34, 0.02, 0.05, 0, 0.36, 0, 'metal', 0x2d2f2c); },
  cuval: (K) => { K.kutu(0.62, 0.3, 0.4, 0, 0.15, 0, 'kumas', 0xc9b58c, { rz: 0.04 }); K.kutu(0.16, 0.12, 0.2, 0.36, 0.18, 0, 'kumas', 0xb8a47c, { rz: 0.3 }); },
  bidon: (K) => { K.kutu(0.34, 0.46, 0.17, 0, 0.23, 0, 'saten', 0x8a2f22); K.kutu(0.2, 0.05, 0.04, 0, 0.5, 0, 'saten', 0x6f241a); K.silindir(0.03, 0.03, 0.07, 0.12, 0.49, 0, 'metal', 0x2d2f2c, { rz: -0.5, s: 12 }); }
};

export class Olaylar {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.iz = new Set(); this.son = []; this.kalip = {}; this.sifirla(); }
  sifirla() { this._topla(); this.O = null; this.bek = rastgele(75, 140); this.iz.clear(); this.son.length = 0; this.sira = []; this.toplam = 0; }
  get aktif() { return !!this.O; }

  /* ---------------- seçim ---------------- */
  get _sakin() { const c = this.c, d = c.dalgalar; return c.modAdi === 'cephe' && !c.bitti && !c.isgal.surer && !c.isgal.bayrakYok && d.dalgaDurumu !== 'aktif' && !(d.dalgaDurumu === 'ara' && d.araSuresi < 22) && !c.nukleer.is && !c.nukleer.serpinti.tehlikeli({ x: 0, z: 40 }, 0.08) && !c.uyuyor && !c.pilot.binili && c.oyuncu.can > 0 && !c.makam.acik && !c.radar?.acik && !c._brifing; }
  havuz() { const c = this.c, g = c.takvim?.gun ?? 1, baris = c.devlet.yonetimde || c.devlet.durum === 'baris'; return (baris ? BARIS : SENARYOLAR).filter((s) => (s.gun ?? 1) <= g && !this.son.includes(s.k) && !(s.tek && this.iz.has(s.k)) && (!s.iz || this.iz.has(s.iz)) && (s.sart?.(c) ?? true)); }
  _sec() { const L = this.havuz(); if (!L.length) return null; let t = Math.random() * L.reduce((a, s) => a + (s.agir ?? 1), 0); for (const s of L) if ((t -= s.agir ?? 1) <= 0) return s; return L[0]; }
  baslat(k = null) {
    const S = k ? [...SENARYOLAR, ...BARIS].find((s) => s.k === k) : this._sec(); if (!S || this.O) return null; const O = this.O = { S, t: 0, A: S.A.slice(), i: 0, D: [], yerK: null, p: null, basla: false, bk: Math.random() < 0.36 }; if (S.yer) this._yer(rastgeleSec(S.yer)); O.ilkP = O.p?.clone(); O.ilkY = O.yerK;
    if (S.hal) this.c.kalkan?.halSec(S.hal, true); const y = O.Y; this._soz(S.kim, rastgeleSec(S.m).replace(/\{(yer|yerde|yere|yerden)\}/g, (_, q) => y?.[{ yer: 2, yerde: 3, yere: 4, yerden: 5 }[q]] ?? 'orası').replace(/^./, (h) => h.toLocaleUpperCase('tr-TR'))); ses.telsiz?.(true); setTimeout(() => ses.telsiz?.(false), 420); O.T = S.sure ?? 380; this._baslik(S.ad); return S;
  }
  _soz(kim, m) { this.c.hud.altyazi(`${kim}: ${m}`, 2300 + m.length * 52); }
  _yer(k) {
    const O = this.O; if (k === 'geri') { O.p = O.ilkP?.clone() ?? O.p; O.yerK = O.ilkY; O.Y = YER[O.yerK]; return; } let x, z, r = 20; if (k === 'yakin') { const a = rastgele(0, 2 * PI), u = rastgele(16, 30); x = O.p.x + Math.cos(a) * u; z = O.p.z + Math.sin(a) * u; } else { O.yerK = k; O.Y = YER[k]; x = O.Y[0] + isaretliRastgele(k === 'hat' || k.endsWith('mevzi') ? 6 : 11); z = O.Y[1] + isaretliRastgele(k.endsWith('mevzi') || k === 'hat' ? 3 : 9); }
    O.p = this._acik(x, z, r) ?? V(x, this.D.yukseklik(x, z), z);
  }
  _acik(x, z, r = 18) { const p = this.D.yolAgi.acikYer(kistir(x, -285, 285), kistir(z, -1500, 490), r, true, V()); return p ? p.clone() : null; }

  /* ---------------- görüntü ---------------- */
  get baslik() { return this.O ? this._b ?? '' : ''; }
  _baslik(m) { if (this._b === m) return; this._b = m; this.c.gorevler._yaz(); }
  get isaret() { const O = this.O; if (!O?.p || O.isY === false) return null; return [O.isP ?? O.p, O.isAd ?? 'GÖREV']; }
  _nesne(tip, p) { const g = (this.kalip[tip] ??= parca((K) => ESYA[tip](K), { ad: 'olay-' + tip })); g.position.copy(p); g.position.y = this.D.zemin(p.x, p.y + 0.6, p.z); g.rotation.y = rastgele(0, 6); this.D.kok.add(g); this.nes = g; }
  _topla() { this.nes?.removeFromParent(); this.nes = null; }

  /* ---------------- F ---------------- */
  get yakin() { const O = this.O, a = O?.is; if (!a || (a.t !== 'al' && a.t !== 'kur') || a.surer) return null; const o = this.c.oyuncu.konum; return Math.hypot(o.x - O.p.x, o.z - O.p.z) < (a.t === 'al' ? 2.6 : 3) && Math.abs(o.y - O.p.y) < 3 ? a.ad.toLocaleUpperCase('tr-TR') : null; }
  kullan() { const O = this.O, a = O?.is; if (!a) return; if (a.t === 'al') { ses.arayuz('satin'); this._topla(); this._ileri(); } else if (a.t === 'kur') { a.surer = true; a.s = 0; ses.arayuz('sec'); } }

  /* ---------------- düşman ---------------- */
  _dusman(T, mod) {
    const O = this.O, o = this.c.oyuncu.konum, p = O.p ?? o, L = Object.entries(T).flatMap(([t, n]) => Array(n).fill(t)), ek = Math.min(4, Math.floor(((this.c.takvim?.gun ?? 1) - 1) / 3)); for (let i = 0; i < ek; i++) L.push(L[0]);
    let q = p; if (mod === 'hucum') { for (let i = 0; i < 12; i++) { const kuz = p.z < 62 && p.z > -920, a = kuz ? -PI / 2 + isaretliRastgele(0.8) : rastgele(0, 2 * PI), u = rastgele(52, 74), y = this._acik(p.x + Math.cos(a) * u, p.z + Math.sin(a) * u, 14); if (y && y.distanceTo(o) > 34 && y.distanceTo(p) > 26) { q = y; break; } } if (q === p) q = this._acik(p.x, p.z - 60, 30) ?? p; }
    L.forEach((tur, i) => this.sira.push({ t: 0.3 + i * 0.22, tur, q, p: p.clone(), mod, O })); O.bekD = L.length;
  }
  _dogur(s) { const d = this.c.dalgalar, y = this._acik(s.q.x + isaretliRastgele(s.mod === 'bekler' ? 9 : 7), s.q.z + isaretliRastgele(s.mod === 'bekler' ? 9 : 7), 9) ?? s.q.clone(), g = d.dogurTur(s.tur, y, s.mod === 'bekler' ? { nobet: true, gorus: 32 } : {}); g.olay = true; g.sizmaz = true; if (s.mod !== 'bekler') { g.gorevYeri = V(s.p.x + isaretliRastgele(5), s.p.y, s.p.z + isaretliRastgele(5)); g._hedefSec(); } s.O.D.push(g); s.O.bekD--; }
  get kalan() { const O = this.O; return O ? O.D.filter((d) => d.canli && d.olay).length + (O.bekD > 0 ? O.bekD : 0) : 0; }

  /* ---------------- adımlar ---------------- */
  _ileri() {
    const O = this.O, c = this.c; O.is = null; O.isP = O.isAd = null; O.isY = undefined;
    for (let g = 0; g < 40; g++) {
      /* büküm: ortalarda bir yerde işler değişir */ if (O.bk && O.i > 0 && O.i < O.A.length && ['git', 'al', 'temiz'].includes(O.A[O.i - 1]?.[0]) && !['sec'].includes(O.A[O.i]?.[0]) && Math.random() < 0.6) { O.bk = false; const gun = c.takvim?.gun ?? 1, B = rastgeleSec(BUKUMLER.filter((b) => (b.gun ?? 1) <= gun && (b.sart?.(c) ?? true))); if (B) { this._soz(...B.m); O.A.splice(O.i, 0, ...B.A); } }
      const a = O.A[O.i++]; if (!a) { this._bitti(); return; } const [t, x, y, z] = a, M = c.maresal;
      if (t === 'git') { if (y && YER[y]) this._yer(y); O.is = { t, r: x ?? 12 }; O.isAd = 'GÖREV'; this._baslik(z ?? O.S.ad); return; }
      if (t === 'yer') { this._yer(x); continue; }
      if (t === 'dusman') { this._dusman(x, y); continue; }
      if (t === 'temiz') { O.is = { t }; this._baslik(''); return; }
      if (t === 'tut') { O.is = { t, s: x }; return; }
      if (t === 'al') { this._nesne(x, O.p); O.is = { t, ad: y }; O.isAd = 'AL'; this._baslik(y); return; }
      if (t === 'kur') { O.is = { t, sn: x, ad: y, s: 0 }; O.isAd = 'GÖREV'; this._baslik(y); return; }
      if (t === 'gotur') { this._yer(x); O.is = { t, r: 9 }; O.isAd = 'BIRAK'; this._baslik(y); return; }
      if (t === 'bekle') { O.is = { t, s: x }; O.isY = false; return; }
      if (t === 'soz') { this._soz(x, y); O.is = { t: 'bekle', s: 1.5 + y.length * 0.035 }; O.isY = false; return; }
      if (t === 'fuze') { if (!HILE.dalgaYok || this.zorla) c.dusmanFuze.salvo(x); continue; }
      if (t === 'jet') { M.yakit = Math.max(M.yakit, 20); for (let i = 0; i < x; i++) M._jetKaldir(isaretliRastgele(50)); continue; }
      if (t === 'kuzgun') { M.yakit = Math.max(M.yakit, 16); M._kuzgun(isaretliRastgele(50), !!x); continue; }
      if (t === 'zirh') { c.zirhli.kolKur({ ...x, x: rastgeleSec([-58, 0, 58]) }); continue; }
      if (t === 'yagma') { const I = c.sanayi; if (!I.yagma && !I.yagmaBaslat(x, y)) { this._kacti(); return; } O.is = { t, n: I.onlenen }; O.isY = false; this._baslik(O.S.ad); return; }
      if (t === 'eskort') { if (!c.sanayi.eskortBaslat(x)) { this._kacti(); return; } O.is = { t, n: c.sanayi.ulasan }; O.isY = false; this._baslik(O.S.ad); return; }
      if (t === 'zirhbitti') { O.is = { t, s: 330 }; O.isY = false; this._baslik(O.S.ad); return; }
      if (t === 'hava') { this.D.zaman.havaAyarla?.(x); continue; }
      if (t === 'hal') { c.kalkan?.halSec(x, true); continue; } if (t === 'sustur') { c.kalkan?.sustur(x); continue; }
      if (t === 'etki') { c.devlet.etki(x); continue; }
      if (t === 'asker') { let n = 0; for (let i = 0; i < x; i++) if (c.birlik?._adayUret?.()) n++; if (n) c.hud.bildirim(n > 1 ? `${n} ASKER KIŞLADA` : 'BİR ASKER KIŞLADA', 'Kışlanın önünde seni bekliyor', 'basari', 3600, 'olay-as'); continue; }
      if (t === 'sans') { O.A.splice(O.i, 0, ...((Math.random() < x ? y : z) ?? [])); continue; }
      if (t === 'sec') { O.is = { t, b: x, S: y }; this._baslik('Karar ver'); return; }
      if (t === 'vur') { const L = M.u.tesisler.filter((q) => q.enCan && q.can > 0 && (x === 'herhangi' || (x === 'batarya' ? q.batarya : q.id === x))); if (!L.length) continue; O.is = { t, L }; if (L.length === 1) { O.isP = L[0].konum; O.isAd = 'HEDEF'; } else O.isY = false; this._baslik(O.S.ad); return; }
    }
  }
  _sor(a) { const O = this.O; a.sorulur = true; this.c.hizliSecim.ac({ baslik: a.b, secenekler: a.S.map(([ad, not, e, ek]) => ({ ad, not, is: () => { if (this.O !== O) return; this.c.devlet.etki(e); if (ek === 'patlayabilir' && Math.random() < 0.38) { const p = O.p.clone(), o = this.c.oyuncu; this.c.havaDestegi._patlamaEfekti(p, 7); if (o.konum.distanceTo(p) < 9) o.hasarAl(48, p, 'patlama'); this.c.devlet.etki({ halk: -4 }); } this._ileri(); } })), vazgec: () => { if (this.O === O) this._ileri(); } }); }

  guncelle(dt) {
    const c = this.c; if (c.modAdi !== 'cephe') return; for (let i = this.sira.length - 1; i >= 0; i--) if ((this.sira[i].t -= dt) <= 0) { const s = this.sira.splice(i, 1)[0]; if (s.O === this.O) { this._dogur(s); break; } }
    if (!this.O) { if (HILE.dalgaYok && !this.zorla) return; if (this._sakin && !c.savasta && (this.bek -= dt) <= 0) { this.bek = rastgele(110, 260); this.baslat(); } return; }
    const O = this.O, a = O.is, o = c.oyuncu.konum; O.t += dt; if (!O.basla) { if (O.t < 1.6) return; O.basla = true; this._ileri(); return; } if (!a) return;
    const u = O.p ? Math.hypot(o.x - O.p.x, o.z - O.p.z) : 0, kalan = this.kalan; O.T -= dt * (kalan && u < 60 ? 0.2 : 1);
    if (O.T <= 0 || c.oyuncu.olu && O.T < 60) { this._kacti(); return; }
    if (a.t === 'git') { if (u < a.r) this._ileri(); } else if (a.t === 'gotur') { if (u < a.r) { ses.arayuz('satin'); this._ileri(); } }
    else if (a.t === 'temiz') { if (!kalan) this._ileri(); else { this._baslik(`${O.S.ad} · ${kalan} kişi`); O.isY = u > 45 ? undefined : false; /* saklanan son bir iki kişi gösterilir */ if (kalan <= 2) { a.s = (a.s ?? 0) + dt; if (a.s > 16) { const d = O.D.find((q) => q.canli && q.olay); if (d) { O.isP = d.konum; O.isAd = 'KALAN'; O.isY = undefined; } if (a.s > 150 && d && d.konum.distanceTo(o) > 60) { for (const q of O.D) if (q.canli && q.olay) q.hasarAl(1e5, 'govde', V(0, 1, 0)); } } } } }
    else if (a.t === 'tut') { if (u < 34) a.s -= dt; this._baslik(`${O.S.ad} · ${Math.max(0, Math.ceil(a.s))} sn`); if (a.s <= 0) this._ileri(); }
    else if (a.t === 'kur') { if (!a.surer) return; if (u > 4.4) { a.surer = false; a.s = 0; this._baslik(a.ad); return; } a.s += dt; if (((a.s * 1.6) | 0) !== a._v) { a._v = (a.s * 1.6) | 0; if (a._v % 2) ses.isabet?.('metal', O.p); } this._baslik(`${a.ad} · %${Math.min(100, Math.floor(a.s / a.sn * 100))}`); if (a.s >= a.sn) { ses.arayuz('satin'); this._ileri(); } }
    else if (a.t === 'bekle') { if ((a.s -= dt) <= 0) this._ileri(); }
    else if (a.t === 'zirhbitti') { if ((a.s -= dt) <= 0 || (!c.zirhli.sira.length && !c.zirhli.ayakta.length)) this._ileri(); }
    else if (a.t === 'yagma') { const I = c.sanayi; if (I.yagma && !I.yagma.kacti) this._baslik(`${O.S.ad} · ${I.kalan} kişi`); else if (I.onlenen > a.n) this._ileri(); else this._kacti(); }
    else if (a.t === 'eskort') { const I = c.sanayi, E = I.eskort; if (E) this._baslik(E.durum === 'bekle' ? 'Kamyonun yanına git' : `${O.S.ad} · araç %${Math.ceil(E.can)}`); else if (I.ulasan > a.n) this._ileri(); else this._kacti(); }
    else if (a.t === 'vur') { if (a.L.some((q) => q.can <= 0)) this._ileri(); }
    else if (a.t === 'sec') { if (c.savasta) { O.T += dt; if (a.sorulur && c.hizliSecim.acik) { c.hizliSecim.kapat(true); c.girdi.kilitle(); a.sorulur = false; } return; } if (!a.sorulur && !kalan && !c.hizliSecim.acik && !c.filo.binili && !c._telsizElde) this._sor(a); }
  }
  _kapat() { const O = this.O, S = O.S; if (O.is?.t === 'eskort') this.c.sanayi.eskortBitir(); for (const d of O.D) d.olay = null; this._topla(); this.sira.length = 0; this.O = null; this._b = ''; this.son.push(S.k); while (this.son.length > Math.min(34, SENARYOLAR.length * 0.4)) this.son.shift(); this.c.gorevler._yaz(); return S; }
  _bitti() { const S = this._kapat(), c = this.c; this.toplam++; this.iz.add(S.k); if (S.e) c.devlet.etki(S.e); if (S.odul) { oyun.paraEkle(S.odul, 'senaryo'); c.hud.bildirim(S.ad.toLocaleUpperCase('tr-TR'), `+${S.odul.toLocaleString('tr-TR')} ₺`, 'basari', 4600, 'olay'); } ses.arayuz('bildirim'); if (S.son) setTimeout(() => c.aktif && this._soz(S.kim, S.son), 1300); c._oturumKaydet?.(); }
  _kacti() { const S = this._kapat(), c = this.c; if (S.kayipHal) c.kalkan?.halSec(S.kayipHal, true); if (S.kayip) { c.devlet.etki(S.kayip); this._soz(S.kim, rastgeleSec(GEC)); } }

  durumuVer() { return { i: [...this.iz], s: this.son.slice(-34), b: Math.round(this.bek), n: this.toplam }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; this.iz = new Set(k.i ?? []); this.son = k.s ?? []; this.bek = Math.max(60, k.b ?? 120); this.toplam = k.n ?? 0; }
}

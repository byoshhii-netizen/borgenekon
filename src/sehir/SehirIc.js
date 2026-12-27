/* ============================================================
   SehirIc.js — GİRİLEBİLEN YAPILARIN İÇİ

   Kapısı açık duran her yapıya girilir. İçerisi, gerçek yapı
   izinin içine sığan en büyük dikdörtgene kurulur: giriş holü,
   U merdiven, her katta karşılıklı iki daire, her dairede salon
   ve yatak odası. Bütün katlara çıkılır; ağ olarak yalnız
   bulunduğun kat ile bir altı bir üstü durur.
   Pencereler gerçek açıklıktır: sokak görünür, mermi geçer.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import * as E from '../world/Esya.js';
import { hs } from './SehirVeri.js';

const PI = Math.PI, KH = 3, CK = 1.35, M0 = 1.6, M1 = 5.0, M2 = 6.35;      // merdiven: hol, kol, sahanlık
const TAKIM = [{ ic: 0xe6dcc6, koltuk: 0x7b4a3a, perde: 0xb5683c, yatak: 0x7c3b34 }, { ic: 0xdfe0cf, koltuk: 0x3f5a52, perde: 0x5a7a6a, yatak: 0x34556b }, { ic: 0xead9bd, koltuk: 0x8a6a34, perde: 0x8f3a34, yatak: 0x5f4a72 }, { ic: 0xd9d6cc, koltuk: 0x5a4a6a, perde: 0x3f5f86, yatak: 0x86602c }];

export class SehirIc {
  constructor(motor) { this.M = motor; this.acik = null; this.katlar = new Map(); this.esyaK = []; this.isik = null; }
  /** İçine sığan dikdörtgen: kapı ekseninde sola L, sağa R, derine D. */
  plan(s, b, k) {
    const ic = (a, c) => s.icindeMi(b, k.x + k.tx * a - k.nx * c, k.z + k.tz * a - k.nz * c); let en = null, ep = 0;
    for (let D = 4.4; D <= 14; D += 0.8) { const kol = (y) => { let a = 0; for (; a + 0.5 <= 8.5; a += 0.5) { let ok = true; for (let c = 0.3; c <= D && ok; c += 0.65) if (!ic(y * (a + 0.5), c)) ok = false; if (ok && !ic(y * (a + 0.5), D)) ok = false; if (!ok) break; } return a; }; let ok = true; for (let c = 0.3; c <= D && ok; c += 0.65) if (!ic(0, c)) ok = false; if (!ok || !ic(0, D)) break; const L = kol(-1) - 0.18, R = kol(1) - 0.18; if (L < CK || R < CK) continue; if (Math.max(L, R) < CK + 2.4) continue; const p = (L + R) * D; if (p > ep) { ep = p; en = { L, R, D: D - 0.18 }; } }
    if (!en || ep < 26) return null; en.mer = s.kat[b] > 1 && en.D > M2 + 0.1; en.kat = en.mer ? s.kat[b] : 1; en.bol = en.D * 0.54; en.solVar = en.L > CK + 1.9; en.sagVar = en.R > CK + 1.9;
    /* hangi duvarın ardı sokak: pencere oraya açılır */ const dis = (a, c, da, dc) => { for (const u of [0.55, 0.9, 1.3]) { const x = k.x + k.tx * (a + da * u) - k.nx * (c + dc * u), z = k.z + k.tz * (a + da * u) - k.nz * (c + dc * u); if (s.icindeMi(b, x, z)) continue; return s.yapiBul(x + (k.tx * da - k.nx * dc) * 0.8, z + (k.tz * da - k.nz * dc) * 0.8) < 0; } return false; };
    en.pen = []; for (const [ta, a0, a1] of [['s', -1, 0], ['g', 1, 0]]) { const w = ta === 's' ? en.L : en.R; if (!(ta === 's' ? en.solVar : en.sagVar)) continue; for (const c of [en.bol * 0.5, (en.bol + en.D) / 2]) if (dis(a0 * w, c, a0, 0)) en.pen.push({ y: ta, c }); const m = a0 * (CK + w) / 2; if (dis(m, en.D, 0, 1)) en.pen.push({ y: 'a', c: m }); if (dis(m, 0.3, 0, -1)) en.pen.push({ y: 'o', c: m }); void a1; }
    return en;
  }
  damKulesi(k) { return [k.x - k.nx * 4, k.z - k.nz * 4]; }
  _yerel(k, x, z) { const dx = x - k.x, dz = z - k.z; return [dx * k.tx + dz * k.tz, -(dx * k.nx + dz * k.nz)]; }

  /** İçeride ayağın bastığı kot. */
  zemin(s, b, k, x, y, z) {
    const o = k.plan, tb = s.taban(b), [a, c] = this._yerel(k, x, z); if (!o.mer || c < M0 || c > M2 || Math.abs(a) > CK) return tb + Math.min(o.kat - 1, Math.max(0, Math.floor((y - tb + 0.7) / KH))) * KH;
    const t = Math.min(1, Math.max(0, (c - M0) / (M1 - M0))), yu = a < 0 ? t * 1.5 : 1.5 + (1 - t) * 1.5; let en = tb + yu; for (let f = 0; f < o.kat - 1; f++) { const h = tb + f * KH + yu; if (h <= y + 0.7) en = h; } return en;
  }
  /** Sabit iç duvarlar: katlar üst üste aynı olduğundan tek boy kutu yeter. */
  kutular(s, b, k) {
    const o = k.plan, tb = s.taban(b), ust = tb + o.kat * KH, L = [], ek = (a0, a1, c0, c1, y0 = tb - 0.2, y1 = ust, e = null) => { const a = (a0 + a1) / 2, c = (c0 + c1) / 2; L.push(this.M.kutuYap(k.x + k.tx * a - k.nx * c, k.z + k.tz * a - k.nz * c, k.tx, k.tz, Math.abs(a1 - a0) / 2, Math.abs(c1 - c0) / 2, y0, y1, e)); };
    for (const [yon, w, var1] of [[-1, o.L, o.solVar], [1, o.R, o.sagVar]]) { ek(yon * w, yon * (w + 0.12), 0, o.D); if (var1) { ek(yon * CK, yon * (CK + 0.1), 0.25, 0.42); ek(yon * CK, yon * (CK + 0.1), 1.36, o.D); const g0 = CK + 0.55, g1 = CK + 1.5; if (o.D > 6.4) { ek(yon * CK, yon * g0, o.bol - 0.05, o.bol + 0.05); ek(yon * g1, yon * w, o.bol - 0.05, o.bol + 0.05); } } else ek(yon * CK, yon * (CK + 0.1), 0.25, o.D); }
    ek(-o.L, o.R, o.D, o.D + 0.12); if (o.mer) { ek(-0.05, 0.05, M0 + 0.1, M1); ek(-CK, CK, M2, M2 + 0.1); /* son katta aşağı düşmesin */ ek(-CK, 0, M0 - 0.04, M0 + 0.04, ust - KH, ust - KH + 1); } else ek(-CK, CK, Math.min(o.D, 3.2), Math.min(o.D, 3.2) + 0.1);
    for (const q of L) q.ic = true; return L;
  }
  /** İçeriden dışarı giden mermi pencereye denk geldiyse geçer. */
  pencereden(s, b, k, x, y, z) { const o = k.plan, tb = s.taban(b), f = Math.floor((y - tb) / KH), v = y - tb - f * KH; if (f < 0 || f >= o.kat || v < 0.92 || v > 2.2) return false; const [a, c] = this._yerel(k, x, z); for (const p of o.pen) if (p.y === 'a' || p.y === 'o' ? Math.abs(a - p.c) < 0.72 && (p.y === 'a' ? c > o.D - 0.4 : c < 0.6) : Math.abs(c - p.c) < 0.72 && (p.y === 's' ? a < -o.L + 0.4 : a > o.R - 0.4)) return true; return false; }
  isin(s, b, k, o, y, en) {
    let r = null; const tb = s.taban(b), P = k.plan; if (o.y < tb - 1 && y.y <= 0) return null; const den = (q) => { const c = Math.cos(q.aciY), n = Math.sin(q.aciY), px = o.x - q.mx, pz = o.z - q.mz, ox = c * px - n * pz, oz = n * px + c * pz, dx = c * y.x - n * y.z, dz = n * y.x + c * y.z; let t0 = 0, t1 = en, ek = 0, is = 0; for (const [p, d, h, e] of [[ox, dx, q.yx, 0], [oz, dz, q.yz, 2], [o.y - (q.min.y + q.max.y) / 2, y.y, (q.max.y - q.min.y) / 2, 1]]) { if (Math.abs(d) < 1e-7) { if (Math.abs(p) > h) return; continue; } let a = (-h - p) / d, f = (h - p) / d, g = -1; if (a > f) { const w = a; a = f; f = w; g = 1; } if (a > t0) { t0 = a; ek = e; is = g; } if (f < t1) t1 = f; if (t0 > t1) return; } if (t0 <= 0.001 || t0 >= en) return; const yk = o.y + y.y * t0; if (this.pencereden(s, b, k, o.x + y.x * t0, yk, o.z + y.z * t0)) return; en = t0; r = { t: t0, n: ek === 1 ? [0, is, 0] : ek === 0 ? [c * is, 0, -n * is] : [n * is, 0, c * is] }; };
    for (const q of this.M._duvarlar(s, b)) if (q.ic) den(q); if (this.acik?.b === b) for (const q of this.esyaK) den(q);
    /* döşemeler */ if (Math.abs(y.y) > 1e-6) for (let f = 0; f <= P.kat; f++) { const t = (tb + f * KH - (y.y > 0 && f ? 0.2 : 0) - o.y) / y.y; if (t < 0.001 || t >= en) continue; const [a, c] = this._yerel(k, o.x + y.x * t, o.z + y.z * t); if (a < -P.L || a > P.R || c < 0 || c > P.D || P.mer && f > 0 && f < P.kat && Math.abs(a) < CK && c > M0 && c < M2) continue; en = t; r = { t, n: [0, y.y > 0 ? -1 : 1, 0] }; }
    return r;
  }

  /* ---------------- çizim ---------------- */
  sec(s, p) {
    let en = null, eu = 30; for (const b of s.yakin(p.x, p.z, 26, this._l ??= [])) { if (s.hasar[b] >= 255) continue; const k = this.M.kapiBul(s, b); if (!k?.gir) continue; const u = s.icindeMi(b, p.x, p.z) ? 0 : Math.hypot(k.x + k.nx * 2 - p.x, k.z + k.nz * 2 - p.z); if (u < eu) { eu = u; en = b; } }
    if (en === null) { if (this.acik) this.temizle(); return; } if (this.acik?.b !== en) { this.temizle(); this.acik = { s, b: en, k: this.M.kapiBul(s, en) }; }
  }
  guncelle(dt, p) {
    this._t = (this._t ?? 0) - dt; if (this._t <= 0 && this.M.aktif) { this._t = 0.3; this.sec(this.M.aktif, p); } const A = this.acik; if (!A) { this._isikAt(); return; }
    const o = A.k.plan, tb = A.s.taban(A.b), [a, c] = this._yerel(A.k, p.x, p.z), ic = a > -o.L - 1 && a < o.R + 1 && c > -0.5 && c < o.D + 0.5, f = Math.min(o.kat - 1, Math.max(0, Math.floor((p.y - 0.9 - tb) / KH))), ist = ic ? [f, f - 1, f + 1] : [0, 1]; this.katNo = ic ? f : -1;
    for (const q of ist) if (q >= 0 && q < o.kat && !this.katlar.has(q)) { this._katKur(q); break; } for (const [q, g] of [...this.katlar]) if (!ist.includes(q)) { this._katAt(g); this.katlar.delete(q); this.esyaK = [...this.katlar.values()].flatMap((h) => h.K); }
    this._isikKur(A, f, ic);
  }
  _isikKur(A, f, ic) {
    const m = this.M.m, L = m._sanalIsiklar; if (!L) return; this.isik ??= [0, 1, 2].map(() => { const v = { konum: new THREE.Vector3(0, -900, 0), renk: new THREE.Color(0xffd2a0), guc: 0, mesafe: 9, dis: false, sonum: 1.6 }; L.push(v); return v; });
    const o = A.k.plan, y = A.s.taban(A.b) + f * KH + 2.3, k = A.k, ko = (v, a, c, g) => { v.konum.set(k.x + k.tx * a - k.nx * c, y, k.z + k.tz * a - k.nz * c); v.guc = ic || f === 0 ? g : 0; }; ko(this.isik[0], 0, 0.95, 4); ko(this.isik[1], -(CK + o.L) / 2, o.bol / 2, o.solVar ? 6 : 0); ko(this.isik[2], (CK + o.R) / 2, o.bol / 2, o.sagVar ? 6 : 0);
  }
  _isikAt() { if (this.isik) for (const v of this.isik) v.guc = 0; }
  _katAt(g) { g.g.removeFromParent(); g.g.traverse((n) => n.geometry?.dispose()); }
  temizle() { for (const g of this.katlar.values()) this._katAt(g); this.katlar.clear(); this.esyaK = []; this.acik = null; this.katNo = -1; this._isikAt(); }
  yikildi(s, b) { if (this.acik?.b === b) this.temizle(); s.kapi?.delete(b); if (s.kapi) s.kapi.set(b, null); }
  ekler(x, z, r, L) { for (const k of this.esyaK) if (k.min.x < x + r && k.max.x > x - r && k.min.z < z + r && k.max.z > z - r) L.push(k); }

  _katKur(f) {
    const { s, b, k } = this.acik, o = k.plan, tb = s.taban(b), y0 = tb + f * KH, g = new THREE.Group(), K = new Kurucu(KATMAN), KU = [], no = b * 7 + f * 3, T = TAKIM[(b + f) % 4], TS = TAKIM[b % 4]; g.position.set(k.x, y0, k.z); g.rotation.y = Math.atan2(k.nx, k.nz) + PI; g.name = 'sehir-ic'; g.updateMatrixWorld(true);
    /* yerel: x kapı boyunca, z içeri; grubun dönüşü bunu dünyaya taşır */
    const ters = g.localToWorld(new THREE.Vector3(1, 0, 0)).sub(g.position), sx = ters.x * k.tx + ters.z * k.tz > 0 ? 1 : -1, X = (a) => a * sx, kut = (a0, a1, y, h, c0, c1, mal, renk, ek) => K.kutu(Math.abs(a1 - a0), h, Math.abs(c1 - c0), X((a0 + a1) / 2), y + h / 2, (c0 + c1) / 2, mal, renk, ek);
    const son = f === o.kat - 1, ust = 2.8;
    /* döşeme ve tavan: merdiven boşluğu açık */
    const dos = (y, h, mal, renk, delik) => { if (o.mer && delik) { kut(-o.L, -CK, y, h, 0.02, o.D, mal, renk); kut(CK, o.R, y, h, 0.02, o.D, mal, renk); kut(-CK, CK, y, h, 0.02, M0, mal === 'parke' ? 'karo' : mal, renk); if (o.D > M2) kut(-CK, CK, y, h, M2, o.D, mal, renk); } else kut(-o.L, o.R, y, h, 0.02, o.D, mal, renk); };
    if (f === 0) { kut(-o.L, -CK, -0.1, 0.1, 0.02, o.D, 'parke', 0xa07c52); kut(CK, o.R, -0.1, 0.1, 0.02, o.D, 'parke', 0xa07c52); kut(-CK, CK, -0.1, 0.1, -0.12, o.D, 'karo', 0xb8b0a0); } else { dos(-0.02, 0.02, 'parke', 0xa07c52, true); } dos(ust, 0.18, 'boya', 0xe9e6dc, !son);
    /* duvarlar */
    const du = (a0, a1, c0, c1, renk = T.ic, h = ust, y = 0) => kut(a0, a1, y, h, c0, c1, 'boya', renk, { dip: 0.94 });
    const pen = (y, sabit, m0, m1, L) => { /* pencereli dış duvar: y eksen, sabit konum */ const ek = (p0, p1, yy, h, mal = 'boya', renk = T.ic, d = 0.12) => y === 'a' || y === 'o' ? kut(p0, p1, yy, h, sabit, sabit + (y === 'a' ? d : -d), mal, renk) : kut(sabit, sabit + (y === 's' ? -d : d), yy, h, p0, p1, mal, renk); let p = m0; for (const c of L.sort((q, w) => q - w)) { const a = c - 0.7, e = c + 0.7; ek(p, a, 0, ust); ek(a, e, 0, 0.92); ek(a, e, 2.2, ust - 2.2); for (const [q, w, yy, h] of [[a, e, 0.92, 0.05], [a, e, 2.15, 0.05], [a, a + 0.05, 0.92, 1.28], [e - 0.05, e, 0.92, 1.28], [c - 0.025, c + 0.025, 0.92, 1.28]]) ek(q, w, yy, h, 'saten', 0xe8e6de, 0.07); /* perde */ const pc = (q, w) => { const n = 5; for (let i = 0; i < n; i++) { const u = q + (w - q) * (i + 0.5) / n, z0 = 0.05 + (i % 2) * 0.03, iy = y === 'a' || y === 's' ? -1 : 1; if (y === 'a' || y === 'o') K.kutu((w - q) / n, 1.75, 0.03, X(u), 1.42, sabit + (y === 'a' ? -z0 : z0), 'kumas', T.perde); else K.kutu(0.03, 1.75, (w - q) / n, X(sabit + (y === 's' ? z0 : -z0)), 1.42, u, 'kumas', T.perde); void iy; } }; pc(a - 0.2, a + 0.12); pc(e - 0.12, e + 0.2); p = e; } ek(p, m1, 0, ust); };
    const P = (y, a, c) => o.pen.filter((q) => q.y === y && q.c > a && q.c < c).map((q) => q.c), kap = (yon, c0, c1) => { /* oda kapısı: kasa ve açık kanat */ const a = yon * CK; kut(a, a + yon * 0.1, 2.08, ust - 2.08, c0, c1, 'boya', T.ic); for (const c of [c0, c1]) kut(a - yon * 0.02, a + yon * 0.12, 0, 2.1, c - 0.03, c + 0.03, 'cila', 0x7a5636); kut(a - yon * 0.02, a + yon * 0.12, 2.05, 0.06, c0, c1, 'cila', 0x7a5636); kut(a + yon * 0.12, a + yon * 1.02, 0.01, 2.03, c0 - 0.06, c0 - 0.02, 'cila', 0x9a7046); };
    for (const [yon, w, v, h] of [[-1, o.L, o.solVar, 's'], [1, o.R, o.sagVar, 'g']]) {
      if (!v) { du(yon * CK, yon * (CK + 0.1), 0.02, o.D, TS.ic); continue; } du(yon * CK, yon * (CK + 0.1), 0.02, 0.42, TS.ic); du(yon * CK, yon * (CK + 0.1), 1.36, o.D, TS.ic); kap(yon, 0.42, 1.36);
      pen(h, yon * w, 0.02, o.D, P(h, 0, 99)); const lo = Math.min(yon * CK, yon * w), hi = Math.max(yon * CK, yon * w); pen('a', o.D, lo, hi, P('a', lo, hi)); pen('o', 0.14, lo, hi, P('o', lo, hi)); if (o.D > 6.4) { du(yon * CK, yon * (CK + 0.55), o.bol - 0.05, o.bol + 0.05); du(yon * (CK + 1.5), yon * w, o.bol - 0.05, o.bol + 0.05); du(yon * (CK + 0.55), yon * (CK + 1.5), o.bol - 0.05, o.bol + 0.05, T.ic, ust - 2.08, 2.08); }
    }
    /* hol: giriş üstü, merdiven */ if (f > 0) du(-CK, CK, 0.02, 0.14, TS.ic); else { du(-CK, -0.62, 0.02, 0.14, TS.ic); du(0.62, CK, 0.02, 0.14, TS.ic); du(-0.62, 0.62, 0.02, 0.14, TS.ic, ust - 2.28, 2.28); kut(0.60, 0.66, 0, 2.24, -0.02, -1.05, 'cila', 0x6b4a2c); }
    if (o.mer) {
      du(-CK, CK, M2, M2 + 0.1, TS.ic); if (!son) { const n = 9; for (let i = 0; i < n; i++) { const d = (M1 - M0) / n, c = M0 + i * d; kut(-CK, -0.05, 0, (i + 1) * 1.5 / n, c, c + d + 0.02, 'mermer', 0xb9b3a6); kut(0.05, CK, 1.5 + i * 1.5 / n - 0.02, 1.5 / n + 0.02, M1 - i * d - d - 0.02, M1 - i * d, 'mermer', 0xb9b3a6); } kut(-CK, CK, 1.36, 0.14, M1, M2, 'mermer', 0xb9b3a6); du(-0.05, 0.05, M0 + 0.1, M1, TS.ic); K.cubuk([X(-0.12), 0.95, M0], [X(-0.12), 2.45, M1], 0.022, 'cila', 0x6b4a2c); K.cubuk([X(0.12), 2.45, M1], [X(0.12), 3.95, M0], 0.022, 'cila', 0x6b4a2c); } else { for (let i = 0; i < 7; i++) K.cubuk([X(-CK + 0.1 + i * 0.2), 0, M0], [X(-CK + 0.1 + i * 0.2), 0.95, M0], 0.012, 'metal', 0x2f3132); kut(-CK, 0, 0.94, 0.05, M0 - 0.03, M0 + 0.03, 'cila', 0x6b4a2c); du(-0.05, 0.05, M0 + 0.1, M1, TS.ic, 1); }
      /* yan duvarlar merdiven boyunca iner çıkar: üst yarısı bir üst katın */
    } else du(-CK, CK, Math.min(o.D, 3.2), Math.min(o.D, 3.2) + 0.1, TS.ic);
    E.lamba({ i: K, isik() {} }, 0, ust, 0.9, { sark: 0.18 }); K.kutu(0.5, 0.36, 0.1, X(CK - 0.32), 1.5, 0.2, 'saten', 0x8f979a);
    /* eşya */
    const B = { i: K, isik() {}, et: [], carp: (px, py, pz, gg, h, d, e, KK) => { const M = KK.m, c = new THREE.Vector3(px, py, pz).applyMatrix4(M).applyMatrix4(g.matrixWorld), q = new THREE.Vector3(1, 0, 0).transformDirection(M).transformDirection(g.matrixWorld); KU.push(this.M.kutuYap(c.x, c.z, q.x, q.z, gg / 2, d / 2, c.y - h / 2, c.y + h / 2, { esya: true })); } };
    const oda = (yon, w, i) => { const r = (q) => hs(no + q, yon * 5 + i), dv = (a) => X(yon * a), don = (ry) => sx * yon > 0 ? ry : -ry, ge = w - CK, orta = CK + ge / 2; if (ge < 1.8) return; const z0 = 0.2, z1 = o.D > 6.4 ? o.bol - 0.1 : o.D - 0.1;
      /* salon: koltuklar pencereye, televizyon karşıya */
      if (z1 - z0 > 2.6) { E.hali(B, dv(orta + 0.2), (z0 + z1) / 2 + 0.3, Math.min(2.6, ge - 0.5), Math.min(1.9, z1 - z0 - 0.8), Math.floor(r(1) * 4), 0, 0.005); E.koltuk(B, dv(w - 0.55), (z0 + z1) / 2 + 0.2, don(-PI / 2), { uclu: r(2) < 0.7, renk: T.koltuk }); if (ge > 3) E.tv(B, dv(CK + 0.42), z1 - 0.75, don(PI / 2)); else E.sandalye(B, dv(CK + 0.6), z1 - 0.6, r(3) * 6); if (z1 - z0 > 4.4) { E.masa(B, dv(orta + 0.3), z0 + 0.95, 0, {}); E.sandalye(B, dv(orta - 0.55), z0 + 0.95, don(PI / 2)); E.sandalye(B, dv(orta + 1.1), z0 + 0.95, don(-PI / 2)); } E.cerceve(K, dv(orta), 1.65, z1 - 0.02, PI, 0.7, 0.5, Math.floor(r(4) * 4)); if (r(5) < 0.6) E.saksi(B, dv(w - 0.35), z1 - 0.4, {}); }
      E.lamba(B, dv(orta), ust, (z0 + z1) / 2, {});
      /* arka oda: yatak ya da mutfak */
      if (o.D > 6.4 && o.D - o.bol > 2.6) { const y0 = o.bol + 0.1, y1 = o.D - 0.05; if (r(6) < 0.42 && ge > 2.7) { E.mutfak(B, dv(orta + 0.2), y1 - 0.34, PI, {}); E.buzdolabi(B, dv(w - 0.42), y0 + 0.5, don(-PI / 2), {}); } else { E.karyola(B, dv(w - 1.15), y1 - 1.05, PI, { cift: ge > 3.2, renk: T.yatak }); E.gardirop(B, dv(CK + 0.42), y1 - 0.9, don(PI / 2), {}); if (ge > 3.4) E.hali(B, dv(orta), y0 + 0.9, 1.6, 1.0, Math.floor(r(7) * 4), 0, 0.005); } E.lamba(B, dv(orta), ust, (y0 + y1) / 2, {}); } };
    if (o.solVar) oda(-1, o.L, 1); if (o.sagVar) oda(1, o.R, 2);
    K.bitir(g, yapiMalzemeleri(), { ad: 'sehir-ic', golge: false }); g.traverse((n) => { n.raycast = () => {}; }); this.M.nesne.add(g); this.katlar.set(f, { g, K: KU }); this.esyaK = [...this.katlar.values()].flatMap((h) => h.K);
  }
}

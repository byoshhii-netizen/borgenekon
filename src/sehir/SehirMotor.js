/* ============================================================
   SehirMotor.js — BÜYÜK ŞEHİRLER: SAMSUN VE MURMANSK

   Şehirler hudut ile Drenova'nın yanına, olduğu gibi eklenir:
     Samsun   : güneydeki sırtın ardında (OMÜ – Atakum – İlkadım –
                Canik), denizi güneyde
     Murmansk : Drenova'nın kuzeyinde, koyu kuzeyde
   Gerçek haritadan kurulur (bkz. SehirVeri). On binlerce yapının
   yalnız çevrendekileri ekran kartında durur: 256 metrelik karolar
   yaklaşınca kurulur, uzaklaşınca bırakılır. Her karede en çok
   bir parça iş yapılır; kare süresi düz kalır.

   Dünya sorularını (kot, engel, mermi, görüş) aynı sınıf
   cevaplar; oyunun geri kalanı şehirde olduğunu bilmez.
   ============================================================ */
import * as THREE from 'three';
import { MOBIL } from '../core/Donanim.js';
import { ayarlar } from '../core/Settings.js';
import { ORTAM } from '../core/Ortam.js';
import { ses } from '../core/Audio.js';
import { sehirYukle, KARO, KAFES, TUR, hs } from './SehirVeri.js';
import { cepheMalzemesi, zeminMalzemesi, YZ, CEPHE, HASAR_EN } from './SehirMalzeme.js';
import { SehirIc } from './SehirIc.js';
import { SehirEsya } from './SehirEsya.js';
import { Deniz } from './Deniz.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YUKLEME = 2600;
const sik = (v, a, b) => Math.min(b, Math.max(a, v));

/** Büyüyen köşe dizisi. */
class Ag {
  constructor() { this.p = []; this.n = []; this.d = []; this.e = []; this.i = []; }
  k(x, y, z, nx, ny, nz, u, v, L, t, bi, kat, no, yz) { this.p.push(x, y, z); this.n.push(nx * 127, ny * 127, nz * 127, 0); this.d.push(u, v, L, t); this.e.push(bi, kat, no, yz); return this.p.length / 3 - 1; }
  dort(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo() { if (!this.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute('aD', new THREE.Float32BufferAttribute(this.d, 4)); g.setAttribute('aE', new THREE.Float32BufferAttribute(this.e, 4)); g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}

export class SehirMotor {
  constructor(D) {
    this.D = D; this.m = D.motor; this.nesne = new THREE.Group(); this.nesne.name = 'buyuk-sehir'; this.S = []; this.aktif = null; this.karolar = new Map(); this.is = []; this.kod = 0;
    this.cephe = cepheMalzemesi(); this.r2 = V(); this._fr = new THREE.Frustum(); this._M = new THREE.Matrix4(); this.moloz = [];
    this.esya = new SehirEsya(this); this.ic = new SehirIc(this); this.deniz = this.m.deniz = new Deniz(this);
    /* mermi, görüş, nişan: bütün şehir tek hedeftir */
    const ben = this; this.hedef = new THREE.Object3D(); this.hedef.name = 'sehir-yapilari'; this.hedef.userData.yuzey = 'beton'; this.hedef.raycast = function (isin, L) { ben._isin(isin, L, this); }; this.zemHedef = this.hedef;
    this.hazir = this._yukle();
  }
  async _yukle() {
    const L = await Promise.all(['samsun', 'murmansk'].map((k) => sehirYukle(k).catch((e) => { console.error('[sehir]', k, e); return null; })));
    for (const s of L) if (s) { this._kopruKur(s); s.hasarT = this._hasarDoku(s); this._baglantiYolu(s); this.S.push(s); }
    for (const [k, h] of Object.entries(this._bekleyenYikim ?? {})) this._yikimYukle(k, h); this.bitti = true; this.haritaHazir?.(); if (L.some((s) => !s || s.taslak)) this._izle();
  }
  /** Gerçek harita iniyorsa bitmesini bekler, gelince taslağın yerine koyar. Sunucu indiremiyorsa
      (Python ile açılmışsa) aynı işi tarayıcının arka planı yapar; sonuç tarayıcıda saklanır. */
  async _izle() {
    const bekle = (ms) => new Promise((r) => setTimeout(r, ms)); await bekle(20000); let d = null; for (;;) { try { const c = await fetch('/harita-durum', { cache: 'no-store' }); d = c.ok ? await c.json() : null; } catch { d = null; } if (!d?.calisiyor) break; await bekle(12000); }
    if (!d || d.yok) { const { arkadaIndir } = await import('./SehirIndir.js'); await arkadaIndir(this.S.filter((s) => s.taslak).map((s) => s.k)).catch((e) => console.info('[harita]', e.message)); }
    for (let i = 0; i < this.S.length; i++) { const e = this.S[i]; if (!e.taslak) continue; const s = await sehirYukle(e.k); if (!s || s.taslak) continue; /* oyuncu şehirdeyken altından yer çekilmez */ while (this.aktif === e) await bekle(5000); this._kopruKur(s); s.hasarT = this._hasarDoku(s); this._baglantiYolu(s); this.S[i] = s; this.haritaHazir?.(); console.info(`[harita] ${s.ad}: gerçek harita yerinde, ${s.n} yapı`); }
  }
  _hasarDoku(s) { const en = HASAR_EN, h = Math.ceil(s.n / en) || 1, t = new THREE.DataTexture(new Uint8Array(en * h * 4), en, h); t.needsUpdate = true; for (let i = 0; i < en * h; i++) { t.image.data[i * 4 + 2] = 128 + (hs(i, 3) - 0.5) * 120; t.image.data[i * 4 + 3] = 128 + (hs(i, 7) - 0.5) * 120; } return t; }
  /** Üssün dağlarıyla şehrin tepeleri arasındaki geçiş: bağlantı yolunun boyunca alçak bir vadi. */
  _kopruKur(s) {
    s.kopru = (x, z) => { const h = this.D.disArazi.asil(x, z), k = s.koridor; if (!k) return h; const t = sik((z - k.z0) / (k.z1 - k.z0), 0, 1), e = t * t * (3 - 2 * t), m = k.x0 + (k.x1 - k.x0) * e, u = Math.abs(x - m), a = sik((u - 60) / 210, 0, 1), w = a * a * (3 - 2 * a); return h * w + Math.min(h, 5 + t * 60) * (1 - w); };
  }
  /** Üssün güney (kuzey) geçidinden şehrin ilk caddesine inen yol. */
  _baglantiYolu(s) {
    const g = this.D.arazi.sehirGecidi?.[s.k]; if (!g) return; const z0 = s.kiyi > 0 ? s.zMin : s.zMax, yon = s.kiyi; let en = null, eu = 1e9;
    for (const y of s.yol) { if (y.s > 5 || y.tunel) continue; for (let i = 0; i < y.P.length; i += 2) { const u = Math.hypot(y.P[i] - g.x, (y.P[i + 1] - z0) * 1.4) + (y.s > 3 ? 120 : 0); if ((y.P[i + 1] - z0) * yon > 260 && u < eu) { eu = u; en = [y.P[i], y.P[i + 1]]; } } }
    if (!en) en = [g.x, z0 + yon * 900]; const P = [], n = Math.ceil(eu / 26); for (let i = 0; i <= n; i++) { const t = i / n, e = t * t * (3 - 2 * t); P.push(g.x + (en[0] - g.x) * e + Math.sin(t * Math.PI * 3) * Math.sin(t * Math.PI) * 26, z0 - yon * 3 + (en[1] - z0 + yon * 3) * t); } s.yolEkle({ s: 3, gen: 8, tunel: 0, kopru: 0, tek: 0, ad: -1, P: new Float32Array(P), baglanti: true }); s.giris = { x: P[0], z: P[1] }; s.koridor = { x0: g.x, z0, x1: en[0], z1: en[1] };
  }

  /** Burada ne kadar ot biter: yolda ve yapıda hiç, parkta bol, arsada seyrek. */
  otlu(x, z) { const s = this.aktif; if (!s || !s.icinde(x, z)) return 0; const K = this.karolar.get(s.karoNo(x, z)); if (!K?.ot) return 0; const i = Math.min(127, Math.floor((x - s.xMin - K.i * KARO) / 2)), k = Math.min(127, Math.floor((z - s.zMin - K.k * KARO) / 2)), o = K.ot[k * 128 + i]; return !o || s.kiyiUzak(x, z) < 30 || s.yapiBul(x, z) >= 0 ? 0 : o / 255; }
  adim(x, z) { const s = this.bul(x, z); if (!s) return 'toprak'; if (s.yapiBul(x, z) >= 0) return this.ic.katNo >= 0 ? 'ahsap' : 'beton'; const y = s.yolBul(x, z, 14); return y && y.u < y.y.gen / 2 + 2.4 ? 'beton' : s.kiyiUzak(x, z) < 40 ? 'toprak' : 'ot'; }

  /** Bu nokta büyük şehirlerin alanında mı? (üssün kendi arazisi değilse) */
  bul(x, z) { for (const s of this.S) if (x > s.xMin && x < s.xMax && z > s.zMin && z < s.zMax) return s; return null; }

  /* ============================================================
     KARO KURULUMU
     ============================================================ */
  _girilir(s, b) { const t = s.tur[b]; return s.kat[b] <= 16 && (t === 0 || t === 1 || t === 2 || t === 4) && hs(b, 17) < (t === 1 ? 0.4 : 0.3); }
  /** Kapının olduğu kenar: sokağa bakan, önü açık, zemini en yüksek olan. */
  kapiBul(s, b) {
    const M = s.kapi ??= new Map(); let k = M.get(b); if (k !== undefined) return k; k = null; const P = s.P, i0 = s.bas[b], n = s.bas[b + 1] - i0, cx = (s.kutu[b * 4] + s.kutu[b * 4 + 2]) / 2, cz = (s.kutu[b * 4 + 1] + s.kutu[b * 4 + 3]) / 2, y = s.tur[b] === TUR.UFAK ? null : s.yolBul(cx, cz, 70), tb = s.taban(b); let ep = -1e9;
    for (let q = 0; q < n; q++) { const a = i0 + q, c = i0 + (q + 1) % n, ax = P[a * 2], az = P[a * 2 + 1], dx = P[c * 2] - ax, dz = P[c * 2 + 1] - az, L = Math.hypot(dx, dz); if (L < 2.6) continue; const nx = dz / L, nz = -dx / L, mx = ax + dx / 2, mz = az + dz / 2; if (s.yapiBul(mx + nx * 1.6, mz + nz * 1.6) >= 0) continue; const fark = tb - s.yukseklik(mx + nx * 0.8, mz + nz * 0.8); const p = (y ? ((y.x - mx) * nx + (y.z - mz) * nz) / (Math.hypot(y.x - mx, y.z - mz) || 1) * 3 : 0) + Math.min(L, 9) * 0.1 - fark * 2.2; if (p > ep) { ep = p; k = { q, L, ax, az, tx: dx / L, tz: dz / L, nx, nz, u: L / 2, x: mx, z: mz, fark }; } }
    if (k) { k.gir = this._girilir(s, b) && k.fark < 0.62 && k.L >= 3.2; if (k.gir) { const o = this.ic.plan(s, b, k); if (!o) k.gir = false; else k.plan = o; } } M.set(b, k); return k;
  }
  _bicim(s, b) { const t = s.tur[b]; if (t === TUR.CAMI || t === TUR.KILISE) return CEPHE.TAS; if (t === TUR.SANAYI) return CEPHE.SANAYI; if (t === TUR.TICARI) return CEPHE.TICARI; if (t === TUR.UFAK) return CEPHE.UFAK; if (t >= 4) return CEPHE.RESMI; if (s.ulke === 'ru') return s.kat[b] <= 5 && hs(b, 5) < 0.45 ? CEPHE.TUGLA : CEPHE.PANEL; return t === TUR.EV ? CEPHE.EV : CEPHE.DAIRE; }

  /** Yapı yapı ilerler: her yapıdan sonra işi bırakabilir, karo birkaç kareye yayılarak kurulur. */
  *_yapiKur(s, L) {
    const A = new Ag(), R = new Ag(), P = s.P;
    for (const b of L) {
      yield;       if (s.hasar[b] >= 255) continue; const i0 = s.bas[b], n = s.bas[b + 1] - i0, tb = s.taban(b), t = hs(b, 1), bi = this._bicim(s, b), kat = s.kat[b], H = s.boy(b), kp = this.kapiBul(s, b), tur = s.tur[b], K = s.kutu, cx = (K[b * 4] + K[b * 4 + 2]) / 2, cz = (K[b * 4 + 1] + K[b * 4 + 3]) / 2;
      let yb = 1e9; for (let q = 0; q < n; q++) yb = Math.min(yb, s.yukseklik(P[(i0 + q) * 2], P[(i0 + q) * 2 + 1])); yb -= 0.8;
      const cati = this._catiBicimi(s, b, n), par = cati ? 0 : tur === TUR.UFAK || tur === TUR.SANAYI ? 0.25 : 0.95, ust = tb + H + par, dukkanli = (tur === TUR.DAIRE || tur === TUR.TICARI) && s.ulke === 'tr' ? 1 : tur === TUR.TICARI ? 1 : 0;
      for (let q = 0; q < n; q++) {
        const a = i0 + q, c = i0 + (q + 1) % n, ax = P[a * 2], az = P[a * 2 + 1], bx = P[c * 2], bz = P[c * 2 + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, kap = kp && kp.q === q; let yz = YZ.DUVAR;
        if (tur === TUR.UFAK) yz = YZ.SAGIR; else if (dukkanli && l > 5) { const mx = (ax + bx) / 2 + nx * 9, mz = (az + bz) / 2 + nz * 9, y = s.yolBul(mx, mz, 13); if (y && (y.y.s <= 3 || hs(b, 23) < 0.3)) yz = YZ.DUKKAN; } if (yz === YZ.DUVAR && l > 3) { /* bitişik komşu: arada pencere olmaz */ if (s.yapiBul((ax + bx) / 2 + nx * 0.5, (az + bz) / 2 + nz * 0.5) >= 0) yz = YZ.SAGIR; }
        const kf = kap ? 0.05 + kp.u / l * 0.9 : 0, ekle = (u0, u1, y0, y1) => { const x0 = ax + dx * u0 / l, z0 = az + dz * u0 / l, x1 = ax + dx * u1 / l, z1 = az + dz * u1 / l, w = (x, y, z, u) => A.k(x, y, z, nx, 0, nz, u, y - tb, l, t, bi, kat + kf, b, yz), o = w(x0, y0, z0, u0); w(x0, y1, z0, u0); w(x1, y1, z1, u1); w(x1, y0, z1, u1); A.dort(o, o + 1, o + 2, o + 3); };
        if (kap && kp.gir) { const g = 0.62; ekle(0, kp.u - g, yb, ust); ekle(kp.u + g, l, yb, ust); ekle(kp.u - g, kp.u + g, tb + 2.28, ust); ekle(kp.u - g, kp.u + g, yb, tb); if (yz === YZ.DUKKAN) for (let e = A.e.length - 64; e < A.e.length; e += 4) A.e[e + 3] = YZ.DUVAR; } else ekle(0, l, yb, ust);
        if (par > 0.3) { /* parapetin iç yüzü */ const w = (x, y, z, u) => A.k(x, y, z, -nx, 0, -nz, u, y - tb, l, t, bi, kat, b, YZ.SAGIR), i = 0.22, o = w(ax - nx * i, tb + H, az - nz * i, 0); w(bx - nx * i, tb + H, bz - nz * i, l); w(bx - nx * i, ust, bz - nz * i, l); w(ax - nx * i, ust, az - nz * i, 0); A.dort(o, o + 1, o + 2, o + 3); const y = (x, z, u) => A.k(x, ust, z, 0, 1, 0, u, H + par, 0.3, t, bi, kat, b, YZ.BETON), p = y(ax, az, 0); y(ax - nx * i, az - nz * i, 0); y(bx - nx * i, bz - nz * i, l); y(bx, bz, l); A.dort(p, p + 1, p + 2, p + 3); }
      }
      if (cati) this._kirma(A, s, b, tb + H, t, bi, kat, i0);
      else { const C = []; for (let q = 0; q < n; q++) C.push(new THREE.Vector2(P[(i0 + q) * 2], P[(i0 + q) * 2 + 1])); let U = []; try { U = THREE.ShapeUtils.triangulateShape(C, []); } catch { /* kendini kesen iz */ } const o = A.p.length / 3; for (const c of C) A.k(c.x, tb + H + 0.02, c.y, 0, 1, 0, c.x, H, c.y, t, bi, kat, b, tur === TUR.CAMI ? YZ.KURSUN : YZ.DUZDAM); for (const [p, q, r] of U) A.i.push(o + p, o + r, o + q); }
      if (tur === TUR.CAMI) this._cami(A, s, b, cx, cz, tb, H, t); else if (tur === TUR.KILISE) this._kilise(A, s, b, cx, cz, tb, H, t);
      if (tur !== TUR.UFAK) yield* this._ayrinti(R, s, b, { tb, H, t, bi, kat, n, i0, kp, cati, cx, cz, tur });
    }
    yield; const g1 = A.geo(); yield; return [g1, R.geo()];
  }
  /** Dört köşeli, dikdörtgene yakın, alçak yapıların bir kısmı kiremitli kırma çatılıdır. */
  _catiBicimi(s, b, n) {
    const t = s.tur[b]; if (n !== 4 || t > 1 && t !== TUR.OKUL || s.kat[b] > 7 || s.ulke === 'ru' && s.kat[b] > 5) return false; if (hs(b, 9) > (t === TUR.EV ? 0.82 : 0.5)) return false; const P = s.P, i = s.bas[b] * 2; for (let q = 0; q < 4; q++) { const a = i + q * 2, c = i + (q + 1) % 4 * 2, d = i + (q + 2) % 4 * 2, ux = P[c] - P[a], uz = P[c + 1] - P[a + 1], vx = P[d] - P[c], vz = P[d + 1] - P[c + 1]; if (Math.abs(ux * vx + uz * vz) / (Math.hypot(ux, uz) * Math.hypot(vx, vz)) > 0.2) return false; } return true;
  }
  _kirma(A, s, b, y, t, bi, kat, i0) {
    const P = s.P, K = [0, 1, 2, 3].map((q) => [P[(i0 + q) * 2], P[(i0 + q) * 2 + 1]]), cx = K.reduce((a, k) => a + k[0], 0) / 4, cz = K.reduce((a, k) => a + k[1], 0) / 4, l0 = Math.hypot(K[1][0] - K[0][0], K[1][1] - K[0][1]), l1 = Math.hypot(K[2][0] - K[1][0], K[2][1] - K[1][1]); if (l0 < l1) K.push(K.shift()); const g = Math.min(l0, l1), u = Math.max(l0, l1), sa = 0.5, S = K.map(([x, z]) => { const m = Math.hypot(x - cx, z - cz); return [x + (x - cx) / m * sa * 1.4, z + (z - cz) / m * sa * 1.4]; }), h = (g / 2 + sa) * 0.46, H = y - s.taban(b), dx = (K[1][0] - K[0][0]) / u, dz = (K[1][1] - K[0][1]) / u, e = Math.max(0.3, u / 2 - g / 2), r0 = [cx - dx * e, cz - dz * e], r1 = [cx + dx * e, cz + dz * e], y0 = y - 0.12, y1 = y + h;
    const yuz = (N) => { const [a, c, d] = N, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const ters = ny < 0, m = Math.hypot(nx, ny, nz) * (ters ? -1 : 1); nx /= m; ny /= m; nz /= m; const el = Math.hypot(ux, uz) || 1, ex = ux / el, ez = uz / el, o = A.p.length / 3; for (const p of N) { const q = (p[0] - a[0]) * ex + (p[2] - a[2]) * ez; A.k(p[0], p[1], p[2], nx, ny, nz, q, H + p[1] - y, Math.hypot((p[0] - a[0]) - ex * q, p[1] - a[1], (p[2] - a[2]) - ez * q), t, bi, kat, b, YZ.KIREMIT); } for (let i = 1; i + 1 < N.length; i++) ters ? A.i.push(o, o + i + 1, o + i) : A.i.push(o, o + i, o + i + 1); };
    const k = (q, yy) => [q[0], yy, q[1]]; yuz([k(S[0], y0), k(S[1], y0), k(r1, y1), k(r0, y1)]); yuz([k(S[2], y0), k(S[3], y0), k(r0, y1), k(r1, y1)]); yuz([k(S[1], y0), k(S[2], y0), k(r1, y1)]); yuz([k(S[3], y0), k(S[0], y0), k(r0, y1)]);
    /* saçak altı */ const o = A.p.length / 3; for (const q of S) A.k(q[0], y0, q[1], 0, -1, 0, 0, H, 0, t, bi, kat, b, YZ.BETON); A.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** Döndürülmüş kutu (ex: uzun eksen yönü). */
  _kutu(A, x, y, z, ex, ez, w, h, d, H, t, bi, no, yz, alt = false) {
    const fx = -ez, fz = ex, a = w / 2, c = d / 2, P = A.p, N = A.n, D = A.d, E = A.e, ax = ex * a, az = ez * a, cx = fx * c, cz = fz * c, y1 = y + h, H1 = H + h;
    const yu = (x0, z0, x1, z1, nx, nz, g) => { const o = P.length / 3; P.push(x0, y, z0, x1, y, z1, x1, y1, z1, x0, y1, z0); nx *= 127; nz *= 127; N.push(nx, 0, nz, 0, nx, 0, nz, 0, nx, 0, nz, 0, nx, 0, nz, 0); D.push(0, H, 0, t, g, H, 0, t, g, H1, h, t, 0, H1, h, t); E.push(bi, 1, no, yz, bi, 1, no, yz, bi, 1, no, yz, bi, 1, no, yz); A.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const kp = [x - ax + cx, z - az + cz, x + ax + cx, z + az + cz, x + ax - cx, z + az - cz, x - ax - cx, z - az - cz]; yu(kp[0], kp[1], kp[2], kp[3], fx, fz, w); yu(kp[4], kp[5], kp[6], kp[7], -fx, -fz, w); yu(kp[2], kp[3], kp[4], kp[5], ex, ez, d); yu(kp[6], kp[7], kp[0], kp[1], -ex, -ez, d);
    const yt = (yy, ny, HH, ters) => { const o = P.length / 3; for (let i = 0; i < 4; i++) { P.push(kp[i * 2], yy, kp[i * 2 + 1]); N.push(0, ny * 127, 0, 0); D.push(i === 1 || i === 2 ? w : 0, HH, i > 1 ? d : 0, t); E.push(bi, 1, no, yz); } ters ? A.i.push(o, o + 2, o + 1, o, o + 3, o + 2) : A.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }; yt(y1, 1, H1, false); if (alt) yt(y, -1, H, true);
  }
  _torna(A, x, z, N, s, H0, t, no, yz) { for (let i = 0; i + 1 < N.length; i++) { const [r0, y0] = N[i], [r1, y1] = N[i + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / l, nr = (y1 - y0) / l; for (let q = 0; q < s; q++) { const a = q / s * 6.2832, b = (q + 1) / s * 6.2832, o = A.p.length / 3; for (const [an, r, y] of [[a, r0, y0], [a, r1, y1], [b, r1, y1], [b, r0, y0]]) A.k(x + Math.cos(an) * r, y, z + Math.sin(an) * r, Math.cos(an) * nr, ny, Math.sin(an) * nr, an * Math.max(r, r0, 1), y - H0, y - y0, t, CEPHE.TAS, 1, no, yz); A.dort(o, o + 1, o + 2, o + 3); } } }
  _cami(A, s, b, cx, cz, tb, H, t) {
    const K = s.kutu, w = Math.min(K[b * 4 + 2] - K[b * 4], K[b * 4 + 3] - K[b * 4 + 1]), r = sik(w * 0.36, 2.4, 13), y = tb + H, N = [[r * 1.06, y], [r * 1.06, y + r * 0.34]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * 1.5708; N.push([Math.cos(a) * r, y + r * 0.34 + Math.sin(a) * r * 0.86]); } this._torna(A, cx, cz, N, 20, tb, t, b, YZ.KURSUN); this._torna(A, cx, cz, [[0.12, y + r * 1.2], [0.12, y + r * 1.2 + 1.3], [0.02, y + r * 1.2 + 1.9]], 6, tb, t, b, YZ.TAS);
    /* minare: köşenin dışında, tek ya da çift */ const P = s.P, i0 = s.bas[b], n = s.bas[b + 1] - i0, k = this.kapiBul(s, b), say = w > 24 ? 2 : 1, h = sik(16 + r * 1.9, 18, 42); for (let m = 0; m < say; m++) { const q = ((k?.q ?? 0) + m) % n, px = P[(i0 + q) * 2], pz = P[(i0 + q) * 2 + 1], l = Math.hypot(px - cx, pz - cz) || 1, x = px + (px - cx) / l * 0.3, z = pz + (pz - cz) / l * 0.3; this._torna(A, x, z, [[1.5, tb - 1], [1.5, tb + 5], [1.02, tb + 7], [0.95, tb + h * 0.70], [1.75, tb + h * 0.735], [1.75, tb + h * 0.735 + 1.1], [1.62, tb + h * 0.735 + 1.1], [1.62, tb + h * 0.735 + 0.1], [0.72, tb + h * 0.735 + 0.1], [0.70, tb + h * 0.86]], 12, tb, t, b, YZ.TAS); this._torna(A, x, z, [[0.92, tb + h * 0.86], [0.05, tb + h], [0.03, tb + h + 1.4]], 12, tb, t, b, YZ.KURSUN); }
  }
  _kilise(A, s, b, cx, cz, tb, H, t) { const K = s.kutu, w = Math.min(K[b * 4 + 2] - K[b * 4], K[b * 4 + 3] - K[b * 4 + 1]), r = sik(w * 0.17, 1.3, 4), kub = (x, z, r, y) => { this._torna(A, x, z, [[r * 0.86, y], [r * 0.86, y + r * 2], [r * 1.12, y + r * 2.5], [r * 1.16, y + r * 2.9], [r * 0.95, y + r * 3.5], [r * 0.5, y + r * 4], [r * 0.12, y + r * 4.5], [0.04, y + r * 5.3]], 14, tb, t, b, YZ.KURSUN); this._kutu(A, x, y + r * 5, z, 1, 0, r * 0.7, 0.1, 0.1, H, t, CEPHE.TAS, b, YZ.METAL); }; kub(cx, cz, r, tb + H); for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kub(cx + a * w * 0.26, cz + c * w * 0.26, r * 0.5, tb + H); }

  /** Yakından görünenler: balkon, klima, tente, kapı basamağı, dam eşyası. */
  *_ayrinti(R, s, b, o) {
    const { tb, H, t, bi, kat, n, i0, kp, cati, tur, cx, cz } = o, P = s.P, tr = s.ulke === 'tr'; let icKose = false;
    for (let q = 0; q < n; q++) {
      const a = i0 + q, c = i0 + (q + 1) % n, ax = P[a * 2], az = P[a * 2 + 1], dx = P[c * 2] - ax, dz = P[c * 2 + 1] - az, l = Math.hypot(dx, dz); if (l < 3) continue; const ex = dx / l, ez = dz / l, nx = ez, nz = -ex, kap = kp?.q === q, bos = s.yapiBul(ax + dx / 2 + nx * 2.2, az + dz / 2 + nz * 2.2) < 0; if (!bos) continue; void icKose;
      if (bi === CEPHE.DAIRE || bi === CEPHE.PANEL || bi === CEPHE.EV && kat > 1) {
        const bw0 = bi === CEPHE.PANEL ? 3.2 : 3.1, nb = Math.floor(l / bw0 + (bi === CEPHE.PANEL ? 0.15 : 0.5)), bw = l / nb, oran = bi === CEPHE.PANEL ? 0.26 : 0.40, dolu = hs(b, 31) < (tr ? 0.42 : 0.8);
        for (let i = 0; i < nb; i++) { if (hs(b * 1.7 + i, q + 41) > oran) continue; yield; const g = bw * 0.94, de = bi === CEPHE.PANEL ? 0.95 : 1.25, u = (i + 0.5) * bw; for (let f = 1; f < kat; f++) { const y = tb + f * 3, x = ax + ex * u, z = az + ez * u; this._kutu(R, x + nx * de / 2, y - 0.14, z + nz * de / 2, ex, ez, g, 0.15, de, f * 3 - 0.14, t, bi, b, YZ.BETON, true);
          if (dolu) { this._kutu(R, x + nx * de, y, z + nz * de, ex, ez, g, 0.92, 0.09, f * 3, t, bi, b, YZ.SAGIR); for (const e of [-1, 1]) this._kutu(R, x + nx * de / 2 + ex * e * (g / 2 - 0.045), y, z + nz * de / 2 + ez * e * (g / 2 - 0.045), nx, nz, de, 0.92, 0.09, f * 3, t, bi, b, YZ.SAGIR); if (bi === CEPHE.PANEL && hs(b + f, i) < 0.6) { /* camlı balkon */ const w = (e, yy, u) => R.k(x + nx * de + ex * e * g / 2, yy, z + nz * de + ez * e * g / 2, nx, 0, nz, u, yy - tb, yy - y, t, CEPHE.TICARI, 1, b, YZ.GUNES), k = w(-1, y + 0.92, 0); w(1, y + 0.92, g); w(1, y + 2.75, g); w(-1, y + 2.75, 0); R.dort(k, k + 3, k + 2, k + 1); } }
          else { const kor = (x0, z0, x1, z1, mx, mz) => { const ll = Math.hypot(x1 - x0, z1 - z0), w = (X, Z, v, u, s2) => R.k(X, y + v, Z, mx * s2, 0, mz * s2, u, f * 3 + v, v, t, bi, 1, b, YZ.KORKULUK); for (const s2 of [1, -1]) { const k = w(x0, z0, 0, 0, s2); w(x1, z1, 0, ll, s2); w(x1, z1, 0.96, ll, s2); w(x0, z0, 0.96, 0, s2); R.dort(k, s2 > 0 ? k + 3 : k + 1, k + 2, s2 > 0 ? k + 1 : k + 3); } }, X0 = x - ex * g / 2, Z0 = z - ez * g / 2, X1 = x + ex * g / 2, Z1 = z + ez * g / 2; kor(X0 + nx * de, Z0 + nz * de, X1 + nx * de, Z1 + nz * de, nx, nz); kor(X0, Z0, X0 + nx * de, Z0 + nz * de, -ex, -ez); kor(X1 + nx * de, Z1 + nz * de, X1, Z1, ex, ez); } } }
        /* klima dış üniteleri, çanak */ if (tr || hs(b, 3) < 0.5) for (let i = 0; i < nb; i++) for (let f = 1; f < kat; f++) if (hs(b * 3.1 + i * 7, f + q * 13) < 0.085) { const u = (i + 0.5) * bw + bw * 0.38; this._kutu(R, ax + ex * u + nx * 0.17, tb + f * 3 + 0.25, az + ez * u + nz * 0.17, ex, ez, 0.8, 0.55, 0.3, f * 3 + 0.25, t, bi, b, YZ.METAL, true); }
      }
      /* dükkân tenteleri */ if (tr && (tur === TUR.DAIRE || tur === TUR.TICARI) && l > 5 && hs(b, 23) < 0.6) { const y = s.yolBul(ax + dx / 2 + nx * 9, az + dz / 2 + nz * 9, 13); if (y && (y.y.s <= 3 || hs(b, 23) < 0.3)) { const nb = Math.max(1, Math.floor(l / 4.4 + 0.5)), bw = l / nb; for (let i = 0; i < nb; i++) { if (hs(b + i * 3, 77) > 0.45 || kap && kp.gir && Math.abs((i + 0.5) * bw - kp.u) < bw) continue; const u0 = i * bw + 0.15, u1 = (i + 1) * bw - 0.15, de = 1.3, y1 = tb + 2.52, y0 = tb + 2.16, w = (u, d, yy, v) => R.k(ax + ex * u + nx * d, yy, az + ez * u + nz * d, nx * 0.27, 0.96, nz * 0.27, u, yy - tb, v, hs(b + i, 5), bi, 1, b, YZ.TENTE), k = w(u0, 0.03, y1, 0); w(u0, de, y0, 1.3); w(u1, de, y0, 1.3); w(u1, 0.03, y1, 0); R.dort(k, k + 3, k + 2, k + 1); R.dort(k, k + 1, k + 2, k + 3); } } }
      if (kap) { /* kapı önü: sahanlık ve basamak, üstünde saçak */ const h = kp.fark, g = 1.9; for (let i = 0; i < 3 && h - i * 0.17 > -0.1; i++) { const yk = tb - i * 0.17 - 0.02; this._kutu(R, kp.x + nx * (0.55 + i * 0.3), yk - 0.9, kp.z + nz * (0.55 + i * 0.3), ex, ez, g + i * 0.3, 0.9, 1.1, 0, t, bi, b, YZ.BETON); } this._kutu(R, kp.x + nx * 0.5, tb + 2.42, kp.z + nz * 0.5, ex, ez, 2.2, 0.12, 1.0, 2.42, t, bi, b, YZ.BETON, true); }
    }
    if (!cati && kat > 1 && (tur < 3 || tur > 3)) { /* dam: merdiven kulesi, güneş enerjisi, baca, anten */
      const yy = tb + H, l0 = kp ?? { tx: 1, tz: 0 }, ex = l0.tx, ez = l0.tz, uy = (x, z) => s.icindeMi(b, x, z) && s.icindeMi(b, x + 1.4, z) && s.icindeMi(b, x - 1.4, z) && s.icindeMi(b, x, z + 1.4) && s.icindeMi(b, x, z - 1.4), ks = kp?.gir ? this.ic.damKulesi(kp) : [cx, cz]; if (uy(ks[0], ks[1])) this._kutu(R, ks[0], yy, ks[1], ex, ez, 2.9, 2.5, kp?.gir ? 3.2 : 3.4, H, t, bi, b, YZ.SAGIR);
      const nn = Math.min(6, 1 + Math.floor(kat * 0.7)); for (let i = 0; i < nn; i++) { const a = hs(b, i + 50) * 2 - 1, c = hs(b, i + 60) * 2 - 1, w = (s.kutu[b * 4 + 2] - s.kutu[b * 4]) * 0.42, d = (s.kutu[b * 4 + 3] - s.kutu[b * 4 + 1]) * 0.42, x = cx + a * w, z = cz + c * d; if (!uy(x, z) || Math.hypot(x - ks[0], z - ks[1]) < 3.2) continue; if (tr && hs(b, i + 70) < 0.7) { /* güneş enerjisi: panel ve üstünde yatık depo; panel güneye bakar */ const o2 = R.p.length / 3, sx = 1.0, p = (X, Y, Z, u, v) => R.k(X, yy + Y, Z, 0, 0.8, 0.6, u, H + Y, v, t, bi, 1, b, YZ.GUNES); p(x - sx, 0.25, z + 0.9, 0, 0); p(x + sx, 0.25, z + 0.9, 2, 0); p(x + sx, 1.25, z - 0.5, 2, 1.7); p(x - sx, 1.25, z - 0.5, 0, 1.7); R.dort(o2, o2 + 1, o2 + 2, o2 + 3); this._kutu(R, x, yy + 1.2, z - 0.75, 1, 0, 1.9, 0.5, 0.5, H + 1.2, t, bi, b, YZ.METAL, true); this._kutu(R, x - 0.8, yy, z - 0.75, 1, 0, 0.06, 1.2, 0.06, H, t, bi, b, YZ.METAL); this._kutu(R, x + 0.8, yy, z - 0.75, 1, 0, 0.06, 1.2, 0.06, H, t, bi, b, YZ.METAL); } else this._kutu(R, x, yy, z, ex, ez, 0.7, 1.3, 0.5, H, t, bi, b, YZ.BETON); }
    }
  }

  /* ---------------- zemin ---------------- */
  _zeminAg(s, i, k) {
    const n = KARO / KAFES, x0 = s.xMin + i * KARO, z0 = s.zMin + k * KARO, g = new THREE.BufferGeometry(), P = new Float32Array((n + 1) ** 2 * 3 + (n + 1) * 4 * 3), N = new Int8Array(P.length / 3 * 4), I = []; let o = 0; const ki = i * n, kk = k * n, ek = (a, b, d) => { const x = x0 + a * KAFES, z = z0 + b * KAFES, y = s.kose(ki + a, kk + b), nx = s.kose(ki + a - 1, kk + b) - s.kose(ki + a + 1, kk + b), nz = s.kose(ki + a, kk + b - 1) - s.kose(ki + a, kk + b + 1), m = Math.hypot(nx, 2 * KAFES, nz); P[o * 3] = x; P[o * 3 + 1] = y - d; P[o * 3 + 2] = z; N[o * 4] = nx / m * 127; N[o * 4 + 1] = 2 * KAFES / m * 127; N[o * 4 + 2] = nz / m * 127; return o++; };
    for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) ek(a, b, 0); const w = n + 1; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const q = b * w + a; I.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(P.subarray(0, o * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.subarray(0, o * 4), 4, true)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  /** Karonun boyalı iki haritası. */
  _boya(s, i, k, B) {
    const x0 = s.xMin + i * KARO, z0 = s.zMin + k * KARO, o = B / KARO, no = i + k * s.kx, tuval = (b) => { const c = document.createElement('canvas'); c.width = c.height = b; return c; }, c1 = tuval(B), g = c1.getContext('2d'), B2 = Math.max(256, B / 2), c2 = tuval(B2), h = c2.getContext('2d'); g.fillStyle = h.fillStyle = '#000'; g.fillRect(0, 0, B, B); h.fillRect(0, 0, B2, B2);
    g.setTransform(o, 0, 0, o, -x0 * o, -z0 * o); const o2 = B2 / KARO; h.setTransform(o2, 0, 0, o2, -x0 * o2, -z0 * o2); g.globalCompositeOperation = h.globalCompositeOperation = 'lighter'; g.lineJoin = h.lineJoin = 'round'; g.lineCap = h.lineCap = 'round';
    const cok = (c, P) => { c.beginPath(); for (let q = 0; q < P.length; q += 2) q ? c.lineTo(P[q], P[q + 1]) : c.moveTo(P[q], P[q + 1]); c.closePath(); c.fill(); }, yolu = (c, P) => { c.beginPath(); for (let q = 0; q < P.length; q += 2) q ? c.lineTo(P[q], P[q + 1]) : c.moveTo(P[q], P[q + 1]); }, ciz = (c, P, w, r) => { c.lineWidth = w; c.strokeStyle = r; yolu(c, P); c.stroke(); };
    const A = (s.karoA.get(no) ?? []).map((q) => s.alan[q]).sort((a, b) => b.b - a.b);
    for (const a of A) { const t = a.t; if (t === 0 || t === 1 || t === 4 || t === 5) { h.fillStyle = '#c00000'; cok(h, a.P); } else if (t === 8) { h.fillStyle = '#500000'; cok(h, a.P); } else if (t === 2) { h.fillStyle = '#00f'; h.fillStyle = '#00ff00'; cok(h, a.P); } else if (t === 3) { h.fillStyle = '#0000ff'; cok(h, a.P); } else if (t === 6) { g.fillStyle = '#ff0000'; cok(g, a.P); } else if (t === 7) { g.fillStyle = '#006000'; cok(g, a.P); } else if (t === 9) { g.fillStyle = '#004000'; cok(g, a.P); } else if (t === 10 || t === 11) { g.fillStyle = '#00ff00'; cok(g, a.P); } }
    const Y = (s.karoY.get(no) ?? []).map((q) => s.yol[q]);
    for (const y of Y) { if (y.s < 5) ciz(g, y.P, y.gen + (y.s < 2 ? 3.4 : 4.4), '#00ff00'); else if (y.s === 6 || y.s === 11) ciz(g, y.P, y.gen, '#00ff00'); else if (y.s === 7) ciz(h, y.P, y.gen, '#0000b0'); else if (y.s === 8 || y.s === 9) ciz(h, y.P, 3.4, y.s === 8 ? '#0000a0' : '#600000'); else if (y.s === 10) ciz(h, y.P, y.gen, '#00ff00'); }
    for (const y of Y) if (y.s < 6) ciz(g, y.P, y.gen, '#ff0000');
    if (B >= 512) { /* yol boyası: orta çizgi, şerit, kenar; kavşakta yaya geçidi */
      g.lineCap = 'butt'; const kay = (P, d) => { const R = []; for (let q = 0; q < P.length; q += 2) { const a = Math.max(0, q - 2), b = Math.min(P.length - 2, q + 2), dx = P[b] - P[a], dz = P[b + 1] - P[a + 1], l = Math.hypot(dx, dz) || 1; R.push(P[q] - dz / l * d, P[q + 1] + dx / l * d); } return R; };
      for (const y of Y) { if (y.s > 3 || y.gen < 6) continue; const n = Math.max(2, Math.round(y.gen / 3.4)); for (let q = 1; q < n; q++) { const orta = !y.tek && q * 2 === n; g.setLineDash(orta && y.s < 3 ? [] : y.s < 2 ? [6, 6] : [3, 4]); ciz(g, kay(y.P, -y.gen / 2 + q * y.gen / n), 0.26, '#0000ff'); } g.setLineDash([]); if (y.s < 2) for (const e of [-1, 1]) ciz(g, kay(y.P, e * (y.gen / 2 - 0.45)), 0.24, '#0000c0'); }
      g.setLineDash([]); g.fillStyle = '#0000ff'; for (const y of Y) { if (y.s > 4 || y.s < 2 || y.P.length < 4) continue; for (const uc of [0, 1]) { const m = y.P.length, a = uc ? m - 2 : 0, b = uc ? m - 4 : 2, x = y.P[a], z = y.P[a + 1], kn = s.dugum.get(Math.round(x * 10) * 1000003 + Math.round(z * 10)), ky = kn !== undefined ? s.yol[kn] : null; if (!ky || ky === y || ky.s >= y.s || ky.s > 3) continue; const dx = y.P[b] - x, dz = y.P[b + 1] - z, l = Math.hypot(dx, dz); if (l < ky.gen / 2 + 7) continue; const ex = dx / l, ez = dz / l, u = ky.gen / 2 + 3.6, n = Math.floor(y.gen / 1.0); for (let q = 0; q < n; q++) { const e = (q + 0.5) / n * y.gen - y.gen / 2, cx = x + ex * u - ez * e, cz = z + ez * u + ex * e; g.beginPath(); for (const [p, r] of [[-1.4, -0.24], [1.4, -0.24], [1.4, 0.24], [-1.4, 0.24]]) g.lineTo(cx + ex * p - ez * r, cz + ez * p + ex * r); g.fill(); } } }
      /* spor sahası */ g.lineWidth = 0.2; g.strokeStyle = '#0000ff'; void A;
    }
    const dk = (c) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = MOBIL ? 1 : 4; t.colorSpace = THREE.NoColorSpace; return t; };
    /* otun ve ayak sesinin baktığı küçük kopya: 2 metrede bir nokta */ const kk = this._kk ??= (() => { const c = tuval(128); return c.getContext('2d', { willReadFrequently: true }); })(), ot = new Uint8Array(128 * 128); kk.globalCompositeOperation = 'copy'; kk.drawImage(c1, 0, 0, 128, 128); const a1 = kk.getImageData(0, 0, 128, 128).data; kk.drawImage(c2, 0, 0, 128, 128); const a2 = kk.getImageData(0, 0, 128, 128).data; for (let q = 0; q < ot.length; q++) { const e = q * 4; ot[q] = a1[e] > 40 || a1[e + 1] > 150 || a2[e + 1] > 60 || a2[e + 2] > 60 ? 0 : a2[e] > 110 ? 230 : a1[e + 1] > 30 ? 26 : 70; }
    return [dk(c1), dk(c2), ot];
  }

  /* ============================================================
     AKIŞ
     ============================================================ */
  _karoIs(s, i, k) {
    const no = i + k * s.kx, K = { s, i, k, no, x: s.xMin + (i + 0.5) * KARO, z: s.zMin + (k + 0.5) * KARO, zemin: null, yapi: null, ay: null, B: 0, T: null }; this.karolar.set(no, K); return K;
  }
  _mesh(g, mal, ad) { const m = new THREE.Mesh(g, mal); m.name = ad; m.matrixAutoUpdate = false; m.raycast = () => {}; m.receiveShadow = true; this.nesne.add(m); return m; }
  _uy(K, y) { const dx = Math.max(0, Math.abs(K.x - y.x) - KARO / 2), dz = Math.max(0, Math.abs(K.z - y.z) - KARO / 2); return Math.hypot(dx, dz); }
  _isYap(K, tur, bitis = Infinity) {
    const s = K.s; if (tur === 'zemin') { const g = this._zeminAg(s, K.i, K.k); K.mal = this._zemMal?.pop() ?? zeminMalzemesi(this.D.arazi.uni.uZr); K.mal.userData.uni.uKr.value.set(s.xMin + K.i * KARO, s.zMin + K.k * KARO, KARO, 256); K.zemin = this._mesh(g, K.mal, 'sehir-zemin'); K.zemin.renderOrder = 6; }
    if (tur === 'zemin' || tur === 'boya') { const B = K.istB; if (B !== K.B) { const T = this._boya(s, K.i, K.k, B); K.T?.forEach((t) => t.dispose()); K.ot = T.pop(); K.T = T; K.B = B; const u = K.mal.userData.uni; u.uB1.value = T[0]; u.uB2.value = T[1]; u.uKr.value.w = B; } }
    if (tur === 'yapi') { K.uret ??= this._yapiKur(s, s.karoB.get(K.no) ?? []); let q; do { q = K.uret.next(); } while (!q.done && performance.now() < bitis); if (!q.done) return false; K.uret = null; const [a, r] = q.value; this._yapiAt(K); K.yk = true; for (const b of s.karoB.get(K.no) ?? []) if (s.hasar[b] >= 255 && !this.moloz.some((q) => q.b === b)) (this.molozSira ??= []).push([s, b]); if (a) { K.yapi = this._mesh(a, this.cephe, 'sehir-yapi'); K.yapi.castShadow = true; K.yapi.customDepthMaterial = this.cephe.userData.derinlik; } if (r) { K.ay = this._mesh(r, this.cephe, 'sehir-ayrinti'); K.ay.visible = false; } this._golge = true; }
  }
  _yapiAt(K) { for (const m of [K.yapi, K.ay]) if (m) { m.removeFromParent(); m.geometry.dispose(); } K.yapi = K.ay = null; }
  _birak(K) { this._yapiAt(K); for (let i = this.moloz.length - 1; i >= 0; i--) { const q = this.moloz[i]; if (q.s === K.s && K.s.karoNo(q.x, q.z) === K.no) { q.m.removeFromParent(); q.m.geometry.dispose(); this.moloz.splice(i, 1); } } if (K.zemin) { K.zemin.removeFromParent(); K.zemin.geometry.dispose(); (this._zemMal ??= []).push(K.mal); } K.T?.forEach((t) => t.dispose()); this.karolar.delete(K.no); }
  temizle() { for (const K of [...this.karolar.values()]) this._birak(K); this.is.length = 0; this.esya.temizle(); this.ic.temizle(); }

  /** Oyuncu nereye bakıyorsa: gerekli karolar uzaklık sırasıyla kurulur. */
  guncelle(dt, zaman, kam) {
    this.zaman = zaman; if (!this.S.length) return; const p = kam.position; let s = null; for (const q of this.S) if (q.icinde(p.x, p.z, 1000)) { s = q; break; }
    if (s !== this.aktif) { this.temizle(); this.aktif = s; this.nesne.visible = !!s; if (s) this.cephe.userData.uni.uHasar.value = s.hasarT; this._yer = null; }
    this.deniz.guncelle(dt, zaman, kam, s); { const u = this.D.gokyuzu?.u?.uDeniz?.value; if (u) { u.y = s?.kiyi ?? u.y; u.z += ((s && this.deniz.gorunur ? 1 : 0) - u.z) * Math.min(1, dt * 1.5); } } if (!s) return;
    const R = Math.min(kam.far, ayarlar.sade ? 620 : 1000), yer = this._yer, sic = !yer || Math.hypot(yer.x - p.x, yer.z - p.z) > 220;
    if (sic || Math.hypot(yer.x - p.x, yer.z - p.z) > 24 || (this._say = (this._say ?? 0) + 1) > 40) {
      this._say = 0; this._yer = { x: p.x, z: p.z }; const i0 = Math.max(0, Math.floor((p.x - R - s.xMin) / KARO)), i1 = Math.min(s.kx - 1, Math.floor((p.x + R - s.xMin) / KARO)), k0 = Math.max(0, Math.floor((p.z - R - s.zMin) / KARO)), k1 = Math.min(s.kz - 1, Math.floor((p.z + R - s.zMin) / KARO)); this.is.length = 0; const yuk = p.y - (s.icinde(p.x, p.z) ? s.yukseklik(p.x, p.z) : 0) > 60;
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const no = i + k * s.kx, K = this.karolar.get(no) ?? { s, i, k, no, x: s.xMin + (i + 0.5) * KARO, z: s.zMin + (k + 0.5) * KARO }, u = this._uy(K, p); if (u > R) continue; const T = this.karolar.get(no) ?? this._karoIs(s, i, k), en = ayarlar.sade || MOBIL ? 512 : 1024, B = u < 70 && !yuk ? en : u < 330 ? 512 >> (MOBIL ? 1 : 0) : 256; T.u = u; /* küçültme gecikmeli: sınırda gidip gelince yeniden boyanmasın */ T.istB = B < T.B && u < (T.B >= en ? 130 : 420) ? T.B : B; if (!T.zemin) this.is.push([u, T, 'zemin']); else if (T.istB !== T.B) this.is.push([u + 60, T, 'boya']); if (!T.yk && u < R - 30) this.is.push([u + 12, T, 'yapi']); }
      for (const K of [...this.karolar.values()]) { K.u = this._uy(K, p); if (K.u > R + 200) this._birak(K); } this.is.sort((a, b) => a[0] - b[0]); this.esya.sec(s, p); this.ic.sec(s, p);
    }
    /* kare başına en çok bir büyük iş; ışınlanınca yakın çevre hemen kurulur */
    let n = sic ? 1e3 : this.m.sisKat < 1 ? 3 : 1, bas = performance.now(); while (this.is.length && n-- > 0) { const [u, K, t] = this.is[0]; if (sic && u > 420) break; if (this.karolar.get(K.no) === K && this._isYap(K, t, sic ? Infinity : bas + 4) === false) break; this.is.shift(); if (!sic && performance.now() - bas > 5) break; }
    const ay = MOBIL ? 70 : ayarlar.sade ? 95 : 150; for (const K of this.karolar.values()) if (K.ay) K.ay.visible = this._uy(K, p) < ay;
    if (this._golge && !this.is.length || sic) { this._golge = false; this.m.golge?.tazele(); } this.esya.guncelle(dt, p); this.ic.guncelle(dt, p); this._yikimGuncelle(dt);
  }

  /* ============================================================
     DÜNYA SORULARI
     ============================================================ */
  yukseklik(x, z) { const s = this.bul(x, z); return s ? s.yukseklik(x, z) : null; }
  /** Bastığın yer: iç kat döşemesi, dam ya da zemin. */
  zemin(x, y, z) {
    const s = this.bul(x, z); if (!s) return null; const g = s.yukseklik(x, z), b = s.yapiBul(x, z); if (b < 0) { return g; } if (s.hasar[b] >= 255) return g + this._molozKot(s, b, x, z); const tb = s.taban(b), d = tb + s.boy(b); if (y > d - 1.3) return Math.max(g, d + (this._catiBicimi(s, b, s.bas[b + 1] - s.bas[b]) ? this._catiKot(s, b, x, z) : 0)); const k = this.kapiBul(s, b); if (k?.gir) { const i = this.ic.zemin(s, b, k, x, y, z); if (i !== null) return i; } return Math.max(g, tb);
  }
  _catiKot(s, b, x, z) { return Math.min(s.uzaklik2 ? 0 : this._kenarUzak(s, b, x, z), 9) * 0.46; }
  _kenarUzak(s, b, x, z) { let en = 1e9; const P = s.P, e = s.bas[b + 1]; for (let i = s.bas[b], j = e - 1; i < e; j = i++) { const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, t = sik(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); en = Math.min(en, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return en; }
  _molozKot(s, b, x, z) { return Math.min(1, this._kenarUzak(s, b, x, z) / 4) * sik(s.boy(b) * 0.15, 0.5, 4.2) * (0.75 + 0.25 * Math.sin(x * 1.3) * Math.cos(z * 1.1)); }
  /** Duvar kutuları: sorulunca kurulur, saklanır. */
  _duvarlar(s, b) {
    const M = s.duv ??= new Map(); let L = M.get(b); if (L) return L; L = []; if (s.hasar[b] < 255) { const P = s.P, i0 = s.bas[b], n = s.bas[b + 1] - i0, tb = s.taban(b), ust = tb + s.boy(b) + 0.35, k = this.kapiBul(s, b); for (let q = 0; q < n; q++) { const a = i0 + q, c = i0 + (q + 1) % n, ax = P[a * 2], az = P[a * 2 + 1], dx = P[c * 2] - ax, dz = P[c * 2 + 1] - az, l = Math.hypot(dx, dz); if (l < 0.05) continue; const ex = dx / l, ez = dz / l, nx = ez, nz = -ex, ek = (u0, u1, y0, y1) => { if (u1 - u0 > 0.05) L.push(this.kutuYap(ax + ex * (u0 + u1) / 2 - nx * 0.15, az + ez * (u0 + u1) / 2 - nz * 0.15, ex, ez, (u1 - u0) / 2, 0.15, y0, y1)); }; if (k?.gir && k.q === q) { ek(0, k.u - 0.62, tb - 6, ust); ek(k.u + 0.62, l, tb - 6, ust); ek(k.u - 0.62, k.u + 0.62, tb + 2.28, ust); L[L.length - 1].tavan = true; } else ek(0, l, tb - 6, ust); } if (k?.gir) L.push(...this.ic.kutular(s, b, k)); } M.set(b, L); return L;
  }
  kutuYap(mx, mz, ex, ez, yx, yz, y0, y1, ek = null) { const a = Math.atan2(-ez, ex), hx = Math.abs(ex) * yx + Math.abs(ez) * yz, hz = Math.abs(ez) * yx + Math.abs(ex) * yz; return { min: V(mx - hx, y0, mz - hz), max: V(mx + hx, y1, mz + hz), mx, mz, yx, yz, aciY: a, sehir: true, ...ek }; }
  icindeMi(x, z) { return !!this.bul(x, z); }
  yakindakiler(x, z, r) { const L = this._yl ??= []; L.length = 0; const s = this.bul(x, z); if (!s) return L; for (const b of s.yakin(x, z, r + 0.3)) for (const k of this._duvarlar(s, b)) if (k.min.x < x + r && k.max.x > x - r && k.min.z < z + r && k.max.z > z - r) L.push(k); this.ic.ekler(x, z, r, L); this.esya.engeller(s, x, z, r, L); return L; }
  dogruUzerindekiler(ax, az, bx, bz) { const s = this.bul(ax, az) ?? this.bul(bx, bz), L = this._dl ??= []; L.length = 0; if (!s) return L; const T = this._dt ??= new Set(); T.clear(); const u = Math.hypot(bx - ax, bz - az), n = Math.ceil(u / 12) + 1; for (let i = 0; i <= n; i++) for (const b of s.yakin(ax + (bx - ax) * i / n, az + (bz - az) * i / n, 8, this._dy ??= [])) if (!T.has(b)) { T.add(b); L.push(...this._duvarlar(s, b)); } return L; }

  /** Mermi ve görüş ışını: yakındaki yapıların duvarları ve damı hesapla bulunur, ağ taranmaz. */
  _isin(isin, sonuc, nesne) {
    const o = isin.ray.origin, y = isin.ray.direction; let s = this.bul(o.x, o.z), t0 = 0; if (!s) for (const q of this.S) { /* dışarıdan bakan */ const kx = y.x ? [(q.xMin - o.x) / y.x, (q.xMax - o.x) / y.x].sort((a, b) => a - b) : [-1e9, 1e9], kz = y.z ? [(q.zMin - o.z) / y.z, (q.zMax - o.z) / y.z].sort((a, b) => a - b) : [-1e9, 1e9], a = Math.max(kx[0], kz[0], 0), b = Math.min(kx[1], kz[1]); if (a < b && a < isin.far) { s = q; t0 = a + 0.01; break; } } if (!s) return;
    let en = isin.far, nx = 0, ny = 1, nz = 0, by = -1; const yat = Math.hypot(y.x, y.z), T = this._it ??= new Set(); T.clear(); const adim = 26, L = this._iy ??= [];
    const dene = (b) => { if (T.has(b)) return; T.add(b); const tb = s.taban(b), P = s.P, e = s.bas[b + 1], yik = s.hasar[b] >= 255, us = yik ? tb + 1.2 : tb + s.boy(b) + 0.4, k = yik ? null : this.kapiBul(s, b); for (let i = s.bas[b], j = e - 1; i < e; j = i++) { const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, pay = y.x * dz - y.z * dx; if (Math.abs(pay) < 1e-9) continue; const t = ((ax - o.x) * dz - (az - o.z) * dx) / pay; if (t < 0.0005 || t >= en) continue; const w = ((ax - o.x) * y.z - (az - o.z) * y.x) / pay; if (w < 0 || w > 1) continue; const Y = o.y + y.y * t; if (Y > us || Y < tb - 7) continue; const l = Math.hypot(dx, dz); if (k?.gir && s.bas[b] + k.q === j && Math.abs(w * l - k.u) < 0.62 && Y > tb && Y < tb + 2.28) continue; /* içeriden dışarı: pencereden geçer */ if (k?.gir && y.x * dz - y.z * dx > 0 && this.ic.pencereden(s, b, k, o.x + y.x * t, Y, o.z + y.z * t)) continue; en = t; by = b; const g = y.x * dz - y.z * dx > 0 ? -1 : 1; nx = dz / l * g; ny = 0; nz = -dx / l * g; } if (y.y < 0) { const t = (us - 0.4 - o.y) / y.y; if (t > 0 && t < en && s.icindeMi(b, o.x + y.x * t, o.z + y.z * t)) { en = t; by = b; nx = 0; ny = 1; nz = 0; } } if (k?.gir) { const q = this.ic.isin(s, b, k, o, y, en); if (q) { en = q.t; by = b; [nx, ny, nz] = q.n; } } };
    for (let t = t0; t - adim < en && t < isin.far; t += yat > 0.05 ? adim / yat : 1e9) { const x = o.x + y.x * t, z = o.z + y.z * t; if (!s.icinde(x, z, 30)) break; for (const b of s.yakin(x, z, adim * 0.55, L)) dene(b); if (o.y + y.y * t > 260 && y.y >= 0) break; }
    if (en < isin.far && by >= 0) { sonuc.push({ distance: en, point: isin.ray.at(en, V()), object: nesne, face: { normal: V(nx, ny, nz) }, yapi: by }); }
  }

  /* ============================================================
     YIKIM
     ============================================================ */
  _yaz(s, b, h, c) { const d = s.hasarT.image.data; if (h !== null) d[b * 4] = h; if (c !== null) d[b * 4 + 1] = c; s.hasarT.needsUpdate = true; }
  /** Yapının canı: taban alanı ve kat sayısı kadar sağlam. */
  _can(s, b) { const K = s.kutu, a = (K[b * 4 + 2] - K[b * 4]) * (K[b * 4 + 3] - K[b * 4 + 1]) * 0.7; return 260 + a * 2.6 + s.kat[b] * 120; }
  vur(p, hasar) { const s = this.bul(p.x, p.z); if (!s) return; for (const b of [...s.yakin(p.x, p.z, 1.2)]) if (s.hasar[b] < 255 && s.uzaklik(b, p.x, p.z) < 1.2 && p.y < s.taban(b) + s.boy(b) + 3) { this._hasar(s, b, hasar, p); return; } }
  alan(p, R) { const s = this.bul(p.x, p.z); if (!s) return; for (const b of [...s.yakin(p.x, p.z, R * 0.6)]) { if (s.hasar[b] >= 255) continue; const u = s.uzaklik(b, p.x, p.z), tb = s.taban(b); if (u < R * 0.6 && p.y > tb - 5 && p.y < tb + s.boy(b) + 8) this._hasar(s, b, Math.max(R * 30, R * R * 5) * (1 - u / (R * 0.75)), p); } }
  _hasar(s, b, h, p) { const M = s.canlar ??= new Map(), en = this._can(s, b), c = (M.get(b) ?? en) - h; M.set(b, c); if (c <= 0) { this.yik(s, b, p); return; } const v = Math.round(sik((1 - c / en) * 1.15, 0, 1) * 235); if (v > s.hasar[b]) { s.hasar[b] = v; this._yaz(s, b, v, null); } const P = this.c?.patlama; if (P && Math.hypot(this.m.kamera.position.x - p.x, this.m.kamera.position.z - p.z) < 300) for (let i = 0; i < 4; i++) P.toz(p.x + (Math.random() - 0.5) * 3, p.y + Math.random() * 1.6, p.z + (Math.random() - 0.5) * 3, 2 + Math.random() * 2, 'beton', { sure: 2.2, hy: -0.2, t: 0.6 }); }
  yik(s, b, p = null, { sessiz = false } = {}) {
    if (s.hasar[b] >= 255) return; s.hasar[b] = 255; s.duv?.delete(b); const K = s.kutu, o = b * 4, x = (K[o] + K[o + 2]) / 2, z = (K[o + 1] + K[o + 3]) / 2, tb = s.taban(b), H = s.boy(b), kam = this.m.kamera.position, u = Math.hypot(kam.x - x, kam.z - z); this.ic.yikildi(s, b);
    if (sessiz || u > 900 || s !== this.aktif) { this._yaz(s, b, 255, 255); if (u < 900) (this.molozSira ??= []).push([s, b]); return; }
    this._yaz(s, b, 235, 1); const L = this.coken ??= []; L.push({ s, b, t: 0, sure: 1.3 + H * 0.075, x, z, tb, H, g: K[o + 2] - K[o], d: K[o + 3] - K[o + 1], toz: 0 }); if (p) { const d = s.hasarT.image.data, m = Math.hypot(x - p.x, z - p.z) || 1; d[o + 2] = 128 + (x - p.x) / m * 90; d[o + 3] = 128 + (z - p.z) / m * 90; } if (L.length < 6) ses.cokme?.(V(x, tb + 3, z)); if (u < 130) this.c?.oyuncu.sarsintiEkle(1.6 * (1 - u / 135)); this._altindaKalan(s, b, tb, H); /* büyük patlamada yüzlerce yapı birden iner: molozları sonraki karelere yayılır */ (this.molozSira ??= []).push([s, b]);
  }
  _yikimGuncelle(dt) {
    { const M = this.molozSira; if (M?.length) { const t = performance.now(); while (M.length && performance.now() - t < 3) { const [s, b] = M.shift(); if (!this.moloz.some((q) => q.b === b && q.s === s)) this._molozKur(s, b); } } }
    const L = this.coken; if (L?.length) for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; c.t += dt; const e = Math.min(1, c.t / c.sure); this._yaz(c.s, c.b, null, Math.round(1 + e * 254)); c.toz -= dt; if (c.toz <= 0) { c.toz = 0.09 * Math.max(1, L.length / 4); this._cokmeTozu(c, e); } if (e >= 1) { L.splice(i, 1); this._golge = true; } }
  }
  /** Kattan kopan toz halkası, sonra sokağa yayılan bulut. */
  _cokmeTozu(c, e) {
    const P = this.c?.patlama; if (!P) return; const n = e < 0.9 ? 5 : 16, r = Math.min(60, Math.max(c.g, c.d)), gs = 'beton'; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = e < 0.9 ? 0.5 : 0.62, x = c.x + Math.cos(a) * c.g * k, z = c.z + Math.sin(a) * c.d * k, y = e < 0.9 ? c.tb + Math.max(0.5, c.H * (1 - e) * (0.5 + Math.random() * 0.5)) : c.tb + 0.4 + Math.random() * 1.5; P.toz(x, y, z, 4 + r * 0.16 + Math.random() * 3, gs, { sure: 3 + Math.random() * 3.4, hx: Math.cos(a) * (2 + e * 5), hz: Math.sin(a) * (2 + e * 5), hy: 0.4 + Math.random() * 0.8, t: 0.65 }); }
  }
  /** İçeride kalan kurtulamaz. */
  _altindaKalan(s, b, tb, H) {
    const c = this.c; if (!c) return; const ic = (k) => k.y > tb - 2 && k.y < tb + H + 1.5 && s.icindeMi(b, k.x, k.z); if (!c.oyuncu.arac?.binili && ic(c.oyuncu.konum)) c.oyuncu.hasarAl(420, null, 'gocuk');
    for (const d of c.dalgalar?.aktifDusmanlar ?? []) if (ic(d.konum)) { const r = d.hasarAl(420, 'govde', V(0, 1, 0), 'yikim'); if (r?.oldurdu) c.dalgalar.oldurmeKaydet(d); }
  }
  bagla(c) { this.c = c; }
  /* moloz: devrilmiş plaka, tuğla, demir; yapının izini takip eden yığın */
  _molozKur(s, b) {
    if (s !== this.aktif) return; const kat = s.boy(b), A = new Ag(), t = hs(b, 1), P = s.P, i0 = s.bas[b], n = s.bas[b + 1] - i0, K = s.kutu, o = b * 4, w = K[o + 2] - K[o], d = K[o + 3] - K[o + 1], bi = this._bicim(s, b), H = 0, yer = (x, z) => s.yukseklik(x, z) + this._molozKot(s, b, x, z); let r = b * 977 + 31; const rn = () => (r = (r * 16807) % 2147483647) / 2147483647;
    /* tümsek */ const N = 11, hu = []; for (let k = 0; k <= N; k++) for (let i = 0; i <= N; i++) { const x = K[o] + w * i / N, z = K[o + 1] + d * k / N, ic = s.icindeMi(b, x, z); hu.push(A.k(x, ic ? yer(x, z) + rn() * 0.35 : s.yukseklik(x, z) - 0.2, z, (rn() - 0.5) * 0.7, 0.8, (rn() - 0.5) * 0.7, x, 0, z, t, bi, 1, b, YZ.BETON)); } for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i; A.dort(hu[a], hu[a + N + 1], hu[a + N + 2], hu[a + 1]); }
    /* ayakta kalan duvar dipleri */ for (let q = 0; q < n; q++) { const a = i0 + q, c = i0 + (q + 1) % n, ax = P[a * 2], az = P[a * 2 + 1], dx = P[c * 2] - ax, dz = P[c * 2 + 1] - az, l = Math.hypot(dx, dz), m = Math.max(1, Math.round(l / 0.62)); let on = 0.5; for (let i = 0; i < m; i++) { const e = (i + 0.5) / m; on = sik(on + (rn() - 0.5) * 0.55, 0, 1); const h = (0.15 + Math.abs(e * 2 - 1) ** 3 * 1.7 + on * 1.25) * Math.min(1.25, kat / 9); if (on < 0.14) continue; const x = ax + dx * e, z = az + dz * e; this._kutu(A, x - dz / l * -0.0, s.yukseklik(x, z) - 0.4, z, dx / l, dz / l, l / m * 1.02, h + 0.4, 0.24, H, t, rn() < 0.75 ? CEPHE.TUGLA : bi, b, YZ.SAGIR); } }
    const say = Math.round(sik(w * d / 5, 14, 80)); for (let i = 0; i < say; i++) { const x = K[o] + w * rn(), z = K[o + 1] + d * rn(); if (!s.icindeMi(b, x, z)) continue; const a = rn() * 6.28; this._egik(A, x, yer(x, z) + 0.1, z, a, (rn() - 0.5) * 1.1, 0.8 + rn() * 2.6, 0.2, 0.6 + rn() * 1.8, t, rn() < 0.4 ? CEPHE.TUGLA : bi, b, rn() < 0.45 ? YZ.BETON : YZ.SAGIR); } for (let i = 0; i < say * 3; i++) { const x = K[o] - 2 + (w + 4) * rn(), z = K[o + 1] - 2 + (d + 4) * rn(), y = s.icindeMi(b, x, z) ? yer(x, z) : s.yukseklik(x, z), q = 0.2 + rn() * 0.5; this._egik(A, x, y + q * 0.2, z, rn() * 6.28, (rn() - 0.5), q, q * 0.6, q * 0.8, t, CEPHE.TUGLA, b, rn() < 0.5 ? YZ.SAGIR : YZ.BETON); }
    const g = A.geo(); if (!g) return; const m = this._mesh(g, this._molozMal ??= this._molozMalzemesi(), 'sehir-moloz'); m.castShadow = true; m.userData.b = b; const x = (K[o] + K[o + 2]) / 2, z = (K[o + 1] + K[o + 3]) / 2; this.moloz.push({ m, s, b, x, z }); if (this.moloz.length > 90) { const q = this.moloz.shift(); q.m.removeFromParent(); q.m.geometry.dispose(); } this._golge = true;
  }
  _egik(A, x, y, z, ry, rz, w, h, d, t, bi, b, yz) { const o = A.p.length; this._kutu(A, 0, 0, 0, 1, 0, w, h, d, 0, t, bi, b, yz, true); const c = Math.cos(ry), s = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz); for (let i = o; i < A.p.length; i += 3) { const X = A.p[i] * e - A.p[i + 1] * f, Y = A.p[i] * f + A.p[i + 1] * e, Z = A.p[i + 2]; A.p[i] = x + X * c + Z * s; A.p[i + 1] = y + Y; A.p[i + 2] = z - X * s + Z * c; const j = i / 3 * 4, nx = A.n[j] * e - A.n[j + 1] * f, ny = A.n[j] * f + A.n[j + 1] * e, nz = A.n[j + 2]; A.n[j] = nx * c + nz * s; A.n[j + 1] = ny; A.n[j + 2] = -nx * s + nz * c; } }
  /* molozun kendisi çökmez: hasar dokusu yerine boş doku okur */
  _molozMalzemesi() { return cepheMalzemesi(true); }
  /** Gün dönümünde yıkıklar toparlanmaz: şehrin yarası kalır. Kayda numaraları yazılır. */
  kayit() { const R = {}; for (const s of this.S) { const L = []; for (let b = 0; b < s.n; b++) if (s.hasar[b] >= 255) L.push(b); if (L.length) R[s.k] = { n: s.n, L: L.slice(-4000) }; } return R; }
  durumuYukle(k) { this._bekleyenYikim = k ?? {}; if (this.bitti) { for (const s of this.S) this._onar(s); for (const [a, h] of Object.entries(this._bekleyenYikim)) this._yikimYukle(a, h); } }
  _yikimYukle(k, h) { const s = this.S.find((q) => q.k === k); if (!s || h.n !== s.n) return; for (const b of h.L) if (b < s.n) { s.hasar[b] = 255; this._yaz(s, b, 255, 255); } }
  _onar(s) { s.hasar.fill(0); s.canlar?.clear(); s.duv?.clear(); const d = s.hasarT.image.data; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = 0; s.hasarT.needsUpdate = true; for (const q of this.moloz) { q.m.removeFromParent(); q.m.geometry.dispose(); } this.moloz.length = 0; if (this.molozSira) this.molozSira.length = 0; if (this.coken) this.coken.length = 0; if (s === this.aktif) { this.temizle(); this._yer = null; } }
  onar() { for (const s of this.S) this._onar(s); }

  /** Yer adı: hileler ve harita. */
  ara(ad) { for (const s of this.S) { const y = s.ara(ad); if (y) return { ...y, s }; } return null; }
  /** Sokağa bakan, yapı içi olmayan güvenli yer. */
  acikYer(x, z) { const s = this.bul(x, z); if (!s) return { x, z }; if (s.yapiBul(x, z) < 0 && s.kiyiUzak(x, z) > 6) return { x, z }; const y = s.yolBul(x, z, 200); return y ? { x: y.x, z: y.z } : { x, z }; }
}
void ORTAM; void YUKLEME;

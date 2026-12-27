/* ============================================================
   SehirVeri.js — GERÇEK ŞEHİR HARİTASININ OYUNDAKİ HÂLİ

   assets/sehir/<ad>.json : gerçek harita (bkz. server/sehirIndir.js)
   assets/sehir/<ad>-taslak.json : harita inene kadar duran taslak

   Dosya bir kez okunur; yapılar, sokaklar, alanlar 256 metrelik
   karolara dağıtılır. Yükseklik 16 metrelik bir kafeste tutulur:
   çizilen zemin de ayağın bastığı zemin de AYNI üçgenlerdir,
   kimse asfalta gömülmez ya da havada yürümez.
   ============================================================ */

export const KARO = 256, KAFES = 16, HUCRE = 32;
export const TUR = { DAIRE: 0, EV: 1, TICARI: 2, SANAYI: 3, OKUL: 4, CAMI: 5, KILISE: 6, HASTANE: 7, UNI: 8, UFAK: 9, STAD: 10 };
const yum = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const hs = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

export async function sehirYukle(k) {
  /* tarayıcının kendi indirdiği harita (sunucusu indiremeyenler için) */ try { const c = await (await globalThis.caches?.open('borgenekon-harita'))?.match('/harita/' + k); if (c) return new SehirVeri(k, await c.json()); } catch { /* yok */ }
  for (const ad of [k + '.json', k + '-taslak.json']) {
    try { const c = await fetch('assets/sehir/' + ad, { cache: 'no-cache' }); if (!c.ok) continue; const j = await c.json(); if (j?.surum && j.bina) return new SehirVeri(k, j); } catch { /* sıradaki */ }
  }
  return null;
}

export class SehirVeri {
  constructor(anahtar, j) {
    this.k = anahtar; this.ad = j.ad; this.ulke = j.ulke; this.taslak = !!j.taslak; this.kaynak = j.kaynak; this.adlar = j.adlar; this.yerler = j.yer;
    this.xMin = j.xMin; this.xMax = j.xMax; this.zMin = j.zMin; this.zMax = j.zMax; this.kiyi = j.kiyi;      // +1: deniz +z yönünde
    this.kx = Math.ceil((this.xMax - this.xMin) / KARO); this.kz = Math.ceil((this.zMax - this.zMin) / KARO); this.kopru = null;
    /* kot ve kıyı */
    { const H = j.kot, v = new Float32Array(H.v.length); let o = 0; for (let i = 0; i < v.length; i++) v[i] = (o += H.v[i]) / 10; this.kot = { ad: H.ad, nx: H.nx, nz: H.nz, v }; }
    { const S = j.sdf, v = new Int8Array(S.nx * S.nz); let i = 0; for (let q = 0; q < S.v.length; q += 2) { v.fill(S.v[q], i, i + S.v[q + 1]); i += S.v[q + 1]; } this.sdf = { ad: S.ad, nx: S.nx, nz: S.nz, v }; }
    this.fx = Math.ceil((this.xMax - this.xMin) / KAFES) + 1; this.fz = Math.ceil((this.zMax - this.zMin) / KAFES) + 1; this.kafes = new Float32Array(this.fx * this.fz).fill(NaN);
    /* yapılar */
    { const V = j.bina; let n = 0, m = 0; for (let i = 0; i < V.length; i += 5 + V[i] * 2) { n++; m += V[i]; }
      this.n = n; this.bas = new Uint32Array(n + 1); this.P = new Float32Array(m * 2); this.tur = new Uint8Array(n); this.kat = new Uint8Array(n); this.adNo = new Int32Array(n); this.dolgu = new Uint8Array(n); this.kutu = new Float32Array(n * 4); this.tab = new Float32Array(n).fill(NaN); this.hasar = new Uint8Array(n);
      this.hucre = new Map(); this.karoB = new Map(); let b = 0, p = 0;
      for (let i = 0; i < V.length;) { const s = V[i], q = i + 5; this.tur[b] = V[i + 1]; this.kat[b] = V[i + 2]; this.adNo[b] = V[i + 3]; this.dolgu[b] = V[i + 4]; this.bas[b] = p; let x = 0, z = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < s; k++) { x += V[q + k * 2]; z += V[q + k * 2 + 1]; const X = x / 10, Z = z / 10; this.P[p * 2] = X; this.P[p * 2 + 1] = Z; p++; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z; } this.kutu.set([x0, z0, x1, z1], b * 4);
        for (let a = Math.floor(x0 / HUCRE); a <= Math.floor(x1 / HUCRE); a++) for (let c = Math.floor(z0 / HUCRE); c <= Math.floor(z1 / HUCRE); c++) { const h = a * 100003 + c; let L = this.hucre.get(h); if (!L) this.hucre.set(h, L = []); L.push(b); }
        const t = this.karoNo((x0 + x1) / 2, (z0 + z1) / 2); let L = this.karoB.get(t); if (!L) this.karoB.set(t, L = []); L.push(b); b++; i = q + s * 2; } this.bas[b] = p; }
    /* sokaklar: her karo kendine değen parçaları bilir */
    this.yol = []; this.karoY = new Map(); this.dugum = new Map();
    { const V = j.yol; for (let i = 0; i < V.length;) { const s = V[i], y = { s: V[i + 1], gen: V[i + 2] / 10, tunel: V[i + 3] & 1, kopru: (V[i + 3] >> 1) & 1, tek: (V[i + 3] >> 2) & 1, ad: V[i + 4], P: new Float32Array(s * 2) }, no = this.yol.length; let x = 0, z = 0; for (let k = 0; k < s; k++) { x += V[i + 5 + k * 2]; z += V[i + 6 + k * 2]; y.P[k * 2] = x / 10; y.P[k * 2 + 1] = z / 10; if (y.s < 6 && !y.tunel) { const h = x * 1000003 + z, e = this.dugum.get(h); if (e === undefined) this.dugum.set(h, no); else if (this.yol[e] && this.yol[e].s > y.s) this.dugum.set(h, no); } } i += 5 + s * 2; this.yol.push(y); if (!y.tunel) this._dagit(this.karoY, no, y.P, y.gen / 2 + 6); } }
    this.alan = []; this.karoA = new Map();
    { const V = j.alan; for (let i = 0; i < V.length;) { const s = V[i], a = { t: V[i + 1], P: new Float32Array(s * 2) }; let x = 0, z = 0; for (let k = 0; k < s; k++) { x += V[i + 2 + k * 2]; z += V[i + 3 + k * 2]; a.P[k * 2] = x / 10; a.P[k * 2 + 1] = z / 10; } i += 2 + s * 2; this.alan.push(a); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < s; k++) { x0 = Math.min(x0, a.P[k * 2]); x1 = Math.max(x1, a.P[k * 2]); z0 = Math.min(z0, a.P[k * 2 + 1]); z1 = Math.max(z1, a.P[k * 2 + 1]); } a.b = (x1 - x0) * (z1 - z0); for (let q = Math.max(0, Math.floor((x0 - this.xMin) / KARO)); q <= Math.min(this.kx - 1, Math.floor((x1 - this.xMin) / KARO)); q++) for (let w = Math.max(0, Math.floor((z0 - this.zMin) / KARO)); w <= Math.min(this.kz - 1, Math.floor((z1 - this.zMin) / KARO)); w++) { const t = q + w * this.kx; let L = this.karoA.get(t); if (!L) this.karoA.set(t, L = []); L.push(this.alan.length - 1); } } }
  }
  _dagit(M, no, P, pay) {
    const G = new Set(); for (let i = 0; i + 3 < P.length; i += 2) { const x0 = Math.min(P[i], P[i + 2]) - pay, x1 = Math.max(P[i], P[i + 2]) + pay, z0 = Math.min(P[i + 1], P[i + 3]) - pay, z1 = Math.max(P[i + 1], P[i + 3]) + pay; for (let q = Math.max(0, Math.floor((x0 - this.xMin) / KARO)); q <= Math.min(this.kx - 1, Math.floor((x1 - this.xMin) / KARO)); q++) for (let w = Math.max(0, Math.floor((z0 - this.zMin) / KARO)); w <= Math.min(this.kz - 1, Math.floor((z1 - this.zMin) / KARO)); w++) G.add(q + w * this.kx); }
    for (const t of G) { let L = M.get(t); if (!L) M.set(t, L = []); L.push(no); }
  }
  /** Harita açıldıktan sonra eklenen yol (üsten şehre inen bağlantı). */
  yolEkle(y) { this.yol.push(y); this._dagit(this.karoY, this.yol.length - 1, y.P, y.gen / 2 + 6); }

  karoNo(x, z) { return Math.min(this.kx - 1, Math.max(0, Math.floor((x - this.xMin) / KARO))) + Math.min(this.kz - 1, Math.max(0, Math.floor((z - this.zMin) / KARO))) * this.kx; }
  icinde(x, z, pay = 0) { return x > this.xMin - pay && x < this.xMax + pay && z > this.zMin - pay && z < this.zMax + pay; }

  /** Kıyıya uzaklık: kara artı, deniz eksi (±100 m'de doyar). */
  kiyiUzak(x, z) { const S = this.sdf, fx = Math.min(S.nx - 1.001, Math.max(0, (x - this.xMin) / S.ad)), fz = Math.min(S.nz - 1.001, Math.max(0, (z - this.zMin) / S.ad)), i = fx | 0, k = fz | 0, a = fx - i, b = fz - k, h = k * S.nx + i, v = S.v; return (v[h] * (1 - a) + v[h + 1] * a) * (1 - b) + (v[h + S.nx] * (1 - a) + v[h + S.nx + 1] * a) * b; }
  _dem(x, z) {
    const K = this.kot, v = K.v, n = K.nx, fx = Math.min(n - 1.001, Math.max(0, (x - this.xMin) / K.ad)), fz = Math.min(K.nz - 1.001, Math.max(0, (z - this.zMin) / K.ad)), i = fx | 0, k = fz | 0, a = fx - i, b = fz - k, cr = (p, q, r, s, t) => q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p))), S = [0, 0, 0, 0];
    for (let j = -1; j < 3; j++) { const w = Math.min(K.nz - 1, Math.max(0, k + j)) * n; S[j + 1] = cr(v[w + Math.max(0, i - 1)], v[w + i], v[w + Math.min(n - 1, i + 1)], v[w + Math.min(n - 1, i + 2)], a); } return cr(S[0], S[1], S[2], S[3], b);
  }
  _ham(x, z) {
    const s = this.kiyiUzak(x, z); let h; if (s < 0) h = Math.max(-9, -0.05 + s * 0.075); else { const k = Math.max(0.9, this._dem(x, z)); h = s >= 100 ? k : s * 0.05 + (k - s * 0.05) * yum(6, 60, s); }
    if (this.kopru) { const u = this.kiyi > 0 ? z - this.zMin : this.zMax - z; if (u < 1150) { const t = yum(10, 1150, u); h = this.kopru(x, z) * (1 - t) + h * t; } } return h;
  }
  kose(i, k) { i = i < 0 ? 0 : i >= this.fx ? this.fx - 1 : i; k = k < 0 ? 0 : k >= this.fz ? this.fz - 1 : k; const h = k * this.fx + i; let v = this.kafes[h]; if (v !== v) v = this.kafes[h] = this._ham(this.xMin + i * KAFES, this.zMin + k * KAFES); return v; }
  /** Çizilen üçgenin tam üstü. */
  yukseklik(x, z) { const fx = (x - this.xMin) / KAFES, fz = (z - this.zMin) / KAFES, i = Math.floor(fx), k = Math.floor(fz), a = fx - i, b = fz - k; if (a + b < 1) { const o = this.kose(i, k); return o + (this.kose(i + 1, k) - o) * a + (this.kose(i, k + 1) - o) * b; } const o = this.kose(i + 1, k + 1); return o + (this.kose(i, k + 1) - o) * (1 - a) + (this.kose(i + 1, k) - o) * (1 - b); }

  /* ---------------- yapılar ---------------- */
  /** Giriş katının kotu: yokuşta en yüksek köşe esas alınır. */
  taban(b) { let t = this.tab[b]; if (t !== t) { let y0 = 1e9, y1 = -1e9; for (let i = this.bas[b]; i < this.bas[b + 1]; i++) { const y = this.yukseklik(this.P[i * 2], this.P[i * 2 + 1]); if (y < y0) y0 = y; if (y > y1) y1 = y; } t = this.tab[b] = Math.min(y1, y0 + 5) + 0.12; } return t; }
  boy(b) { const t = this.tur[b], k = this.kat[b]; return t === TUR.SANAYI ? Math.max(6.5, k * 4) : t === TUR.UFAK ? 2.8 : t === TUR.CAMI ? 7.5 : t === TUR.KILISE ? 8 : t === TUR.STAD ? 9 : k * 3 + 0.5; }
  icindeMi(b, x, z) { const K = this.kutu, o = b * 4; if (x < K[o] || z < K[o + 1] || x > K[o + 2] || z > K[o + 3]) return false; let ic = false; const P = this.P, s = this.bas[b + 1]; for (let i = this.bas[b], j = s - 1; i < s; j = i++) { const zi = P[i * 2 + 1], zj = P[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < P[i * 2] + (z - zi) / (zj - zi) * (P[j * 2] - P[i * 2])) ic = !ic; } return ic; }
  /** Yarıçap içindeki yapı numaraları (tekrarsız; dizi yeniden kullanılır). */
  yakin(x, z, r, L = (this._yk ??= [])) { L.length = 0; for (let a = Math.floor((x - r) / HUCRE); a <= Math.floor((x + r) / HUCRE); a++) for (let c = Math.floor((z - r) / HUCRE); c <= Math.floor((z + r) / HUCRE); c++) for (const b of this.hucre.get(a * 100003 + c) ?? []) { const o = b * 4, K = this.kutu; if (K[o] < x + r && K[o + 2] > x - r && K[o + 1] < z + r && K[o + 3] > z - r && !L.includes(b)) L.push(b); } return L; }
  yapiBul(x, z) { for (const b of this.hucre.get(Math.floor(x / HUCRE) * 100003 + Math.floor(z / HUCRE)) ?? []) if (this.icindeMi(b, x, z)) return b; return -1; }
  uzaklik(b, x, z) { if (this.icindeMi(b, x, z)) return 0; let en = 1e9; const P = this.P, s = this.bas[b + 1]; for (let i = this.bas[b], j = s - 1; i < s; j = i++) { const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), u = Math.hypot(x - ax - dx * t, z - az - dz * t); if (u < en) en = u; } return en; }

  /* ---------------- sokaklar ---------------- */
  /** En yakın sokak: {y, u, x, z, tx, tz}. */
  yolBul(x, z, r = 60, uygun = null) {
    let en = null, eu = r; const i0 = Math.max(0, Math.floor((x - r - this.xMin) / KARO)), i1 = Math.min(this.kx - 1, Math.floor((x + r - this.xMin) / KARO)), k0 = Math.max(0, Math.floor((z - r - this.zMin) / KARO)), k1 = Math.min(this.kz - 1, Math.floor((z + r - this.zMin) / KARO));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) for (const n of this.karoY.get(i + k * this.kx) ?? []) { const y = this.yol[n], P = y.P; if (uygun ? !uygun(y) : y.s > 6) continue; for (let q = 0; q + 3 < P.length; q += 2) { const dx = P[q + 2] - P[q], dz = P[q + 3] - P[q + 1], l = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - P[q]) * dx + (z - P[q + 1]) * dz) / l)), X = P[q] + dx * t, Z = P[q + 1] + dz * t, u = Math.hypot(x - X, z - Z); if (u < eu) { eu = u; const m = Math.sqrt(l); en = { y, u, x: X, z: Z, tx: dx / m, tz: dz / m }; } } } return en;
  }
  /** Ada göre arama: mahalle, sokak, okul, cami. Türkçe harf ve boşluk önemsiz. */
  ara(s) {
    const sd = (t) => t.toLocaleLowerCase('tr-TR').replace(/[ığüşöçâî]/g, (h) => 'igusocai'['ığüşöçâî'.indexOf(h)]).replace(/[^a-z0-9а-яё]/g, ''), q = sd(s); if (!q) return null; const uyan = (n) => { if (n < 0) return 0; const a = sd(this.adlar[n]); return a === q ? 3 : a.startsWith(q) ? 2 : a.includes(q) ? 1 : 0; }; let en = null, p = 0;
    for (const [n, x, z, o] of this.yerler) { const u = uyan(n) * 10 + 5 - o; if (u > 9 && u > p) { p = u; en = { ad: this.adlar[n], x, z }; } }
    for (const y of this.yol) { const u = uyan(y.ad) * 10 + 2; if (u > 9 && u > p) { p = u; const m = (y.P.length >> 2) * 2; en = { ad: this.adlar[y.ad], x: y.P[m], z: y.P[m + 1] }; } }
    for (let b = 0; b < this.n; b++) { if (this.adNo[b] < 0) continue; const u = uyan(this.adNo[b]) * 10 + 1; if (u > 9 && u > p) { p = u; en = { ad: this.adlar[this.adNo[b]], x: this.kutu[b * 4] - 3, z: this.kutu[b * 4 + 1] - 3 }; } } return en;
  }
}

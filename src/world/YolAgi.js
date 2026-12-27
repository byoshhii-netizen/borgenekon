/* ============================================================
   YolAgi.js — YÜRÜYENLERİN HARİTASI

   Bütün dünya yarım metrelik hücrelere indirgenir. Her hücre
   dört değerden birini taşır:
     0 açık · 1 duvara yakın (geçilir ama pahalı)
     2 gövde sığmaz · 3 duvarın içi ya da yasak bölge

   Eskiden her rota için üç metrelik kaba bir ızgara baştan
   kuruluyordu: kapılar o ızgarada görünmüyor, asker duvara
   dayanıp yan adımla öte yana "kurtarılıyordu". Binaya duvardan
   girme ve sığınağa sızma buradan çıkıyordu.

   Kapı hücreleri açıktır (kapıyı kişi kendisi açar). Sığınak
   çukuru ve merdiveni yasaktır: oraya yalnız emirle, merdivenden
   ve kapıdan girilir (sığınak rotası elle yazılmış noktalardır).
   ============================================================ */

import * as THREE from 'three';
import { DUNYA } from './Terrain.js';
import { SIGINAK_LISTESI, CUKUR, SIGINAK_ODA } from './BunkerAlanlari.js';

const H = 0.5, GX = Math.round((DUNYA.xMax - DUNYA.xMin) / H), GZ = Math.round((DUNYA.zMax - DUNYA.zMin) / H);
const hx = (x) => Math.min(GX - 1, Math.max(0, Math.floor((x - DUNYA.xMin) / H)));
const hz = (z) => Math.min(GZ - 1, Math.max(0, Math.floor((z - DUNYA.zMin) / H)));
const mx = (i) => DUNYA.xMin + (i + 0.5) * H, mz = (k) => DUNYA.zMin + (k + 0.5) * H;

/* A* çalışma alanı: bir kez ayrılır, damgayla temizlenir */
const EN = 420000, G = new Float32Array(EN), GELDI = new Int32Array(EN), DAMGA = new Uint32Array(EN), KAPALI = new Uint32Array(EN);
const YD = new Int32Array(EN), YP = new Float32Array(EN);
let TUR = 0;

/** Bu kutu yürüyeni durdurur mu? zy: kutunun durduğu zeminin kotu. */
function durdurur(c, zy) {
  if (c.temel || c.tavan || c.basamak || c.kapi) return false;
  /* Alçak kutunun üstünden geçilir; gövde hizasında asılı ince kutu keser. */
  if (c.max.y - c.min.y < 0.56 && !(c.min.y > zy + 0.7 && c.min.y < zy + 1.7)) return false;
  if (c.max.y < zy + 0.56) return false;
  return c.min.y <= zy + 1.7;
}

export class YolAgi {
  constructor(dunya) { this.dunya = dunya; this.a = new Uint8Array(GX * GZ); this.eski = true; this.engeller = []; }

  _yaz(c, pay, deger) {
    const a = this.a, x0 = hx(c.min.x - pay), x1 = hx(c.max.x + pay), z0 = hz(c.min.z - pay), z1 = hz(c.max.z + pay);
    const don = c.aciY !== undefined, cs = don ? Math.cos(c.aciY) : 1, sn = don ? Math.sin(c.aciY) : 0, ox = don ? c.mx : (c.min.x + c.max.x) / 2, oz = don ? c.mz : (c.min.z + c.max.z) / 2, yx = don ? c.yx : (c.max.x - c.min.x) / 2, yz = don ? c.yz : (c.max.z - c.min.z) / 2;
    for (let k = z0; k <= z1; k++) for (let i = x0; i <= x1; i++) {
      const n = k * GX + i; if (a[n] >= deger) continue;
      const px = mx(i) - ox, pz = mz(k) - oz, dx = Math.max(0, Math.abs(px * cs - pz * sn) - yx), dz = Math.max(0, Math.abs(px * sn + pz * cs) - yz);
      if (dx * dx + dz * dz <= pay * pay) a[n] = deger;
    }
  }

  kur() {
    this.eski = false; this.a.fill(0); this.engeller.length = 0; this.oynak = [];
    const D = this.dunya, A = D.arazi, L = [];
    for (const c of D.carpisanlar) {
      const x = (c.min.x + c.max.x) / 2, z = (c.min.z + c.max.z) / 2, ay = A.yukseklikHam(x, z), zy = Math.max(ay, D.zemin(x, ay + 0.6, z));
      if (!durdurur(c, zy)) continue;
      if (c.pasif !== undefined) { this.oynak.push(c); continue; }      // sökülüp kurulan engel (tel, enkaz)
      L.push(c);
    }
    for (const c of L) this._yaz(c, 0.8, 1);
    for (const c of L) this._yaz(c, 0.36, 2);
    for (const c of L) this._yaz(c, 0.12, 3);
    /* Dar kapı (88 cm) yarım metrelik hücrede kapalı görünmesin:
       kapı ekseni boyunca bir şerit açılır. */
    this.kapilar = (D.kapilar?.liste ?? []).filter((k) => Math.abs(k.konum.y - Math.max(A.yukseklikHam(k.konum.x, k.konum.z), D.zemin(k.konum.x, A.yukseklikHam(k.konum.x, k.konum.z) + 0.6, k.konum.z))) < 1.3);
    for (const k of this.kapilar) {
      const e = k.kok.matrixWorld.elements, ux = e[8], uz = e[10], g = Math.max(0.27, k.g / 2 - 0.45);
      k.eksen = { ux, uz };
      for (let i = hx(k.konum.x - 2); i <= hx(k.konum.x + 2); i++) for (let q = hz(k.konum.z - 2); q <= hz(k.konum.z + 2); q++) {
        const px = mx(i) - k.konum.x, pz = mz(q) - k.konum.z, ileri = Math.abs(px * ux + pz * uz), yan = Math.abs(px * uz - pz * ux);
        if (ileri < 1.05 && yan <= g + 0.09 && this.a[q * GX + i] >= 2) this.a[q * GX + i] = 1;
      }
    }
    /* sığınak: çukur, merdiven ve oda ağzı yürüyene kapalıdır */
    for (const s of SIGINAK_LISTESI) {
      const c = Math.cos(s.aci), sn = Math.sin(s.aci), R = CUKUR.arka + CUKUR.merdiven + 2;
      for (let k = hz(s.z - R); k <= hz(s.z + R); k++) for (let i = hx(s.x - R); i <= hx(s.x + R); i++) {
        const dx = mx(i) - s.x, dz = mz(k) - s.z, lx = dx * c - dz * sn, lz = Math.abs(dx * sn + dz * c);
        if ((lx > -CUKUR.arka - 0.5 && lx < CUKUR.on + 0.5 && lz < CUKUR.yan + 0.6) || (lx <= -CUKUR.arka && lx > -CUKUR.arka - CUKUR.merdiven - 0.4 && lz < CUKUR.merdivenGen / 2 + 0.6)) this.a[k * GX + i] = 3;
      }
    }
    this.bolgeleriKur();
  }

  /** Birbirine yürünebilen hücreler: rota sormadan "oraya gidilir mi" bilinsin. */
  bolgeleriKur() {
    const a = this.a, B = this.bolge = new Uint16Array(GX * GZ), Y = new Int32Array(GX * GZ); let no = 0, enBuyuk = 0; this.anaBolge = 0;
    for (let s = 0; s < a.length; s++) {
      if (B[s] || a[s] > 1) continue; if (no > 65000) break; no++; let bas = 0, son = 0; Y[son++] = s; B[s] = no;
      while (bas < son) { const n = Y[bas++], i = n % GX; if (i > 0 && !B[n - 1] && a[n - 1] < 2) { B[n - 1] = no; Y[son++] = n - 1; } if (i < GX - 1 && !B[n + 1] && a[n + 1] < 2) { B[n + 1] = no; Y[son++] = n + 1; } if (n >= GX && !B[n - GX] && a[n - GX] < 2) { B[n - GX] = no; Y[son++] = n - GX; } if (n + GX < a.length && !B[n + GX] && a[n + GX] < 2) { B[n + GX] = no; Y[son++] = n + GX; } }
      if (son > enBuyuk) { enBuyuk = son; this.anaBolge = no; }
    }
  }

  deger(x, z) { if (this.eski) this.kur(); return this.a[hz(z) * GX + hx(x)]; }
  /** Ana bölgeye bağlı, üstünde durulabilir nokta mı? */
  durulurMu(x, z) { if (this.eski) this.kur(); const n = hz(z) * GX + hx(x); return this.a[n] < 2 && this.bolge[n] === this.anaBolge; }

  /** En yakın durulabilir hücre (en çok r metre). ana: yalnız dış dünyaya bağlı olan. */
  acikYer(x, z, r = 6, ana = true, cikti = new THREE.Vector3()) {
    const sh = this.dunya.sehir; if (sh?.bul(x, z)) { const q = sh.acikYer(x, z); return cikti.set(q.x, sh.yukseklik(q.x, q.z), q.z); }
    if (this.eski) this.kur();
    const i0 = hx(x), k0 = hz(z), R = Math.ceil(r / H); let en = -1, d = Infinity;
    for (let h = 0; h <= R && (en < 0 || h * h <= d); h++) for (let k = -h; k <= h; k++) for (let i = -h; i <= h; i++) {
      if (Math.max(Math.abs(i), Math.abs(k)) !== h) continue; const a = i0 + i, b = k0 + k; if (a < 0 || b < 0 || a >= GX || b >= GZ) continue;
      const n = b * GX + a; if (this.a[n] > 1 || (ana && this.bolge[n] !== this.anaBolge)) continue; const u = i * i + k * k + this.a[n] * 2; if (u < d) { d = u; en = n; }
    }
    if (en < 0) return null;
    cikti.x = mx(en % GX); cikti.z = mz((en / GX) | 0); cikti.y = this.dunya.arazi.yukseklik(cikti.x, cikti.z); return cikti;
  }

  /** Düz çizgi boyunca gövde sığıyor mu? */
  duzMu(ax, az, bx, bz, esik = 2) {
    if (this.eski) this.kur();
    const u = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(u / (H * 0.7)));
    for (let i = 1; i <= n; i++) { const t = i / n; if (this.a[hz(az + (bz - az) * t) * GX + hx(ax + (bx - ax) * t)] >= esik) return false; }
    if (this.oynak.length) for (const c of this.oynak) if (!c.pasif && dogruKeser(c, ax, az, bx, bz, 0.35)) return false;
    return true;
  }

  /**
   * Ağırlıklı A*. @returns {THREE.Vector3[]|null}
   */
  bul(p, h, { pay = 34 } = {}) {
    if (this.eski) this.kur();
    const a = this.a;
    let x0 = hx(Math.min(p.x, h.x) - pay), x1 = hx(Math.max(p.x, h.x) + pay), z0 = hz(Math.min(p.z, h.z) - pay), z1 = hz(Math.max(p.z, h.z) + pay);
    let w = x1 - x0 + 1, d = z1 - z0 + 1; if (w * d > EN) { const q = Math.sqrt(EN / (w * d)); if (q < 0.45) return null; const kx = Math.floor(w * (1 - q) / 2), kz = Math.floor(d * (1 - q) / 2); x0 += kx; z0 += kz; w = Math.floor(w * q); d = Math.floor(d * q); }
    const tur = ++TUR, yer = (i, k) => (k - z0) * w + (i - x0), ic = (i, k) => i >= x0 && k >= z0 && i < x0 + w && k < z0 + d;
    let bi = hx(p.x), bk = hz(p.z), si = hx(h.x), sk = hz(h.z); if (!ic(bi, bk) || !ic(si, sk)) return null;
    /* Uç nokta gövde payında ya da duvarın içindeyse en yakın açık hücreye alınır.
       Başlangıçta aradaki çizgi duvardan geçemez: duvarın öte yanı seçilmez. */
    const ac = (i, k, duvarli) => { if (a[k * GX + i] < 2) return [i, k]; let en = null, u2 = 1e9; for (let dk = -9; dk <= 9; dk++) for (let di = -9; di <= 9; di++) { const n = (k + dk) * GX + i + di, u = di * di + dk * dk; if (u >= u2 || !ic(i + di, k + dk) || a[n] > 1) continue; if (duvarli) { let t = true; const m = Math.max(Math.abs(di), Math.abs(dk)); for (let q = 1; q < m && t; q++) if (a[(k + Math.round(dk * q / m)) * GX + i + Math.round(di * q / m)] > 2) t = false; if (!t) continue; } u2 = u; en = [i + di, k + dk]; } return en; };
    const B = ac(bi, bk, true) ?? ac(bi, bk, false), S = ac(si, sk, false); if (!B || !S) return null; [bi, bk] = B; [si, sk] = S;
    const bas = yer(bi, bk), son = yer(si, sk); if (bas === son) return null;
    const sx = si - x0, sz = sk - z0, sezgi = (n) => { const dx = Math.abs(n % w - sx), dz = Math.abs(((n / w) | 0) - sz); return ((dx + dz) - 0.5858 * Math.min(dx, dz)) * 1.35; };
    let N = 0; const koy = (n, q) => { let i = N++; while (i > 0) { const e = (i - 1) >> 1; if (YP[e] <= q) break; YD[i] = YD[e]; YP[i] = YP[e]; i = e; } YD[i] = n; YP[i] = q; };
    const al = () => { const u = YD[0], n = YD[--N], q = YP[N]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= N) break; if (c + 1 < N && YP[c + 1] < YP[c]) c++; if (YP[c] >= q) break; YD[i] = YD[c]; YP[i] = YP[c]; i = c; } YD[i] = n; YP[i] = q; return u; };
    const oy = this.oynak.filter((c) => !c.pasif && c.max.x > mx(x0) && c.min.x < mx(x0 + w) && c.max.z > mz(z0) && c.min.z < mz(z0 + d)); const engelli = (i, k) => { for (const c of oy) if (icindeMi(c, mx(i), mz(k), 0.36)) return true; return false; };
    G[bas] = 0; DAMGA[bas] = tur; GELDI[bas] = -1; koy(bas, sezgi(bas)); let bulundu = false, enN = bas, enS = sezgi(bas), adim = 0;
    /* ayrı bölgedeyse boşuna bütün alanı gezme: yaklaşabildiği kadar */
    const ayni = this.bolge[bk * GX + bi] === this.bolge[sk * GX + si], sinir = ayni ? 90000 : 9000;
    while (N > 0 && adim++ < sinir) {
      const n = al(); if (KAPALI[n] === tur) continue; KAPALI[n] = tur; if (n === son) { bulundu = true; break; }
      const i = n % w, k = (n / w) | 0, s = sezgi(n); if (s < enS) { enS = s; enN = n; }
      for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
        if (!di && !dk) continue; const ni = i + di, nk = k + dk; if (ni < 0 || nk < 0 || ni >= w || nk >= d) continue;
        const m = nk * w + ni; if (KAPALI[m] === tur) continue; const u = (nk + z0) * GX + ni + x0, v = a[u]; if (v > 1) continue;
        if (di && dk && (a[(k + z0) * GX + ni + x0] > 1 || a[(nk + z0) * GX + i + x0] > 1)) continue;
        if (oy.length && engelli(ni + x0, nk + z0)) continue;
        const g = G[n] + (di && dk ? 1.4142 : 1) * (v ? 1.7 : 1); if (DAMGA[m] === tur && g >= G[m]) continue; G[m] = g; DAMGA[m] = tur; GELDI[m] = n; koy(m, g + sezgi(m));
      }
    }
    if (!bulundu && (enN === bas || enS > sezgi(bas) * 0.92)) return null;
    const ham = []; for (let n = bulundu ? son : enN; n !== -1; n = GELDI[n]) ham.push([mx(n % w + x0), mz(((n / w) | 0) + z0)]); ham.reverse();
    /* düzleştirme: gövde payı korunarak en uzak görülen noktaya atla */
    const yol = []; let i = 0; while (i < ham.length - 1) { let lo = i + 1, ad = 2; while (i + ad < ham.length && this.duzMu(ham[i][0], ham[i][1], ham[i + ad][0], ham[i + ad][1])) { lo = i + ad; ad = Math.min(ham.length - 1 - i, ad * 2); if (lo === i + ad) break; } let hi = Math.min(ham.length - 1, i + ad); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.duzMu(ham[i][0], ham[i][1], ham[m][0], ham[m][1])) lo = m; else hi = m; } yol.push(ham[lo]); i = lo; }
    /* kapıdan geçerken eksene girilir: önce kapının önü, sonra ardı */
    const kapili = []; let ax = ham[0][0], az = ham[0][1];
    for (const [x, z] of yol) {
      const K = []; for (const k of this.kapilar) { if (Math.min(ax, x) > k.konum.x + 2 || Math.max(ax, x) < k.konum.x - 2 || Math.min(az, z) > k.konum.z + 2 || Math.max(az, z) < k.konum.z - 2) continue; const { ux, uz } = k.eksen, s0 = (ax - k.konum.x) * ux + (az - k.konum.z) * uz, s1 = (x - k.konum.x) * ux + (z - k.konum.z) * uz; if (s0 * s1 >= 0) continue; const t = s0 / (s0 - s1), ex = ax + (x - ax) * t - k.konum.x, ez = az + (z - az) * t - k.konum.z; if (Math.abs(ex * uz - ez * ux) > k.g / 2 + 0.25) continue; K.push([t, k, Math.sign(s0)]); }
      K.sort((p1, p2) => p1[0] - p2[0]); for (const [, k, s] of K) for (const u of [0.72, -0.72]) { const q = [k.konum.x + k.eksen.ux * u * s, k.konum.z + k.eksen.uz * u * s]; q.kapi = true; kapili.push(q); }
      kapili.push([x, z]); ax = x; az = z;
    }
    const Y = kapili.map((q) => { const v = new THREE.Vector3(q[0], this.dunya.yukseklik(q[0], q[1]), q[1]); if (q.kapi) v.kapi = true; return v; }); if (bulundu && S[0] === hx(h.x) && S[1] === hz(h.z)) Y[Y.length - 1].copy(h);
    return Y.length ? Y : null;
  }
}

export function icindeMi(c, x, z, pay = 0) {
  if (c.aciY !== undefined) { const cs = Math.cos(c.aciY), sn = Math.sin(c.aciY), px = x - c.mx, pz = z - c.mz; return Math.abs(px * cs - pz * sn) < c.yx + pay && Math.abs(px * sn + pz * cs) < c.yz + pay; }
  return x > c.min.x - pay && x < c.max.x + pay && z > c.min.z - pay && z < c.max.z + pay;
}
/** Yatay doğru parçası kutunun gövdesinden geçiyor mu? */
export function dogruKeser(c, ax, az, bx, bz, pay = 0) {
  let x0 = ax, z0 = az, x1 = bx, z1 = bz, a = c.min.x, b = c.max.x, e = c.min.z, f = c.max.z;
  if (c.aciY !== undefined) { const cs = Math.cos(c.aciY), sn = Math.sin(c.aciY), d = (x, z) => { const px = x - c.mx, pz = z - c.mz; return [px * cs - pz * sn, px * sn + pz * cs]; }; [x0, z0] = d(ax, az); [x1, z1] = d(bx, bz); a = -c.yx; b = c.yx; e = -c.yz; f = c.yz; }
  a -= pay; b += pay; e -= pay; f += pay; let t0 = 0, t1 = 1;
  for (const [o, y, lo, hi] of [[x0, x1 - x0, a, b], [z0, z1 - z0, e, f]]) { if (Math.abs(y) < 1e-9) { if (o <= lo || o >= hi) return false; continue; } let u = (lo - o) / y, v = (hi - o) / y; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false; }
  return true;
}

/* ------------------------------------------------------------
   Sığınağa kapıdan giriş-çıkış: merdiven başı, merdiven dibi,
   kapı önü, oda içi. Emirle gönderilen asker bunları izler.
   ------------------------------------------------------------ */
export function siginakYolu(no) {
  const s = SIGINAK_LISTESI.find((q) => q.no === no) ?? SIGINAK_LISTESI[0], c = Math.cos(s.aci), n = Math.sin(s.aci), y = (lx, lz = 0) => new THREE.Vector3(s.x + lx * c + lz * n, 0, s.z - lx * n + lz * c);
  return [y(-CUKUR.arka - CUKUR.merdiven - 1.6), y(-CUKUR.arka - CUKUR.merdiven * 0.5), y(-CUKUR.arka + 0.8), y(CUKUR.on - 2), y(SIGINAK_ODA.baslangic + 1.6), y(SIGINAK_ODA.baslangic + 4.5)];
}
/** (x,z) sığınağın çukuru ya da odası içinde mi? {no, cukur} */
export function siginakAlani(x, z) {
  for (const s of SIGINAK_LISTESI) {
    const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > 700) continue; const c = Math.cos(s.aci), n = Math.sin(s.aci), lx = dx * c - dz * n, lz = Math.abs(dx * n + dz * c);
    if (lx > -CUKUR.arka && lx < CUKUR.on && lz < CUKUR.yan) return { no: s.no, cukur: true };
    if (lx <= -CUKUR.arka && lx > -CUKUR.arka - CUKUR.merdiven && lz < CUKUR.merdivenGen / 2) return { no: s.no, cukur: true, merdiven: true };
    if (lx >= CUKUR.on && lx < SIGINAK_ODA.baslangic + SIGINAK_ODA.uzunluk && lz < SIGINAK_ODA.genislik / 2 + SIGINAK_ODA.yanOda.derinlik) return { no: s.no, cukur: false };
  }
  return null;
}

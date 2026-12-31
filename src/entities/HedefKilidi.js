/* ============================================================
   HedefKilidi.js — FÜZEYİ HAREKETLİ HEDEFE KİLİTLEMEK

   Atış masası ve füze araçlarının ekranı iki türlü atar:
     Hedefe kilitlen   haritadaki aracı, mangayı, uçağı seçersin;
                       hedef yürüse de füze peşinden döner
     Konuma at         bastığın noktaya gider, orada kalır
   Güdümlü füzeler yolda düzeltir. Güdümsüz DOLU roketleri yolda
   dönemez: her roket, hedefin varış anında olacağı yere çıkar.
   ============================================================ */
import * as THREE from 'three';
import { HILE } from '../core/HileDurumu.js';
import { kistir } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), kucuk = (s) => { const q = String(s).toLocaleLowerCase('tr-TR'); return q[0].toLocaleUpperCase('tr-TR') + q.slice(1); };

export class Kilit {
  /** @param {'arac'|'er'|'hava'} tur */
  constructor(tur, nesne, ad, dunya) { this.tur = tur; this.n = nesne; this.ad = ad; this.D = dunya; this.m = tur === 'er' ? nesne._mng ?? null : null; }
  /** Mangada seçilen er düşerse kilit yanındakine geçer. */
  _n() { if (this.tur === 'er' && !this.n.canli) { const q = this.m?.L.find((d) => d.canli); if (q) this.n = q; } return this.n; }
  get canli() { const n = this._n(); return this.tur === 'hava' ? !!n.canli && !!n.havada : !!n.canli && !n.yok; }
  get _p() { const n = this._n(); return n.p ?? n.konum; }
  get x() { return this._p.x; }
  get z() { return this._p.z; }
  /** Yerdeki hızı (m/sn). */
  hiz(o = V()) { const n = this._n(); if (this.tur === 'arac') return o.set(Math.sin(n.yaw) * n.v, 0, Math.cos(n.yaw) * n.v); if (this.tur === 'hava') return o.copy(n.hizV ?? o.set(0, 0, 0)); return o.set(n.hiz.x, 0, n.hiz.z); }
  /** sn sonra nerede olur? Uzun süreler abartılmaz: yol döner, er siper alır. */
  tahmin(sn, o = V()) { const p = this._p, h = this.hiz(), t = kistir(sn, 0, this.tur === 'er' ? 3.5 : 6); o.set(p.x + h.x * t, 0, p.z + h.z * t); o.y = this.D.yukseklik(o.x, o.z); return o; }
}

/** Kilitlenebilecek yer hedefleri: haritada görünen araçlar, mangalar, pistteki uçaklar. Yakından uzağa. */
export function yerHedefleri(c, p, menzil = 1e9) {
  const D = c.dunya, L = [], ek = (k, sayi = 0) => { const u = Math.hypot(k.x - p.x, k.z - p.z); L.push({ k, ad: k.ad, u, var: u <= menzil, sayi }); };
  for (const a of c.filo?.liste ?? []) if (a.volk && a.canli && !a.yok && (a.bilinir || HILE.rontgen)) ek(new Kilit('arac', a, kucuk(a.T.volkAd ?? a.T.ad), D));
  for (const h of c.maresal?.havaAraclari ?? []) if (h.canli && !h.havada && h.hazir && h.p) ek(new Kilit('arac', { get canli() { return h.canli && !h.havada; }, get p() { return h.p; }, yaw: 0, v: 0 }, h.tur ? 'Pistte helikopter' : 'Pistte uçak', D));
  const gor = new Set(); for (const d of c.dalgalar?.aktifDusmanlar ?? []) { if (!d.canli || gor.has(d)) continue; const M = (d._mng?.L.filter((q) => q.canli && q.konum.distanceTo(d.konum) < 22)) ?? [d]; for (const q of M) gor.add(q); gor.add(d); const n = Math.max(1, M.length); ek(new Kilit('er', d, n > 1 ? `${n} kişilik manga` : d.general ? 'Düşman generali' : 'Düşman eri', D), n); }
  L.sort((a, b) => a.u - b.u); /* aynı adlar numaralanır */ const say = {}; for (const q of L) say[q.ad] = (say[q.ad] ?? 0) + 1; const no = {}; for (const q of L) if (say[q.ad] > 1) q.ad = q.k.ad = `${q.ad} ${no[q.ad] = (no[q.ad] ?? 0) + 1}`; return L;
}
/** Havadaki uçak, helikopter, füze. */
export function havaHedefleri(c, p, menzil = 1e9) {
  const L = [...(c.maresal?.jetler ?? []).map((a) => [a, 'Düşman uçağı']), ...(c.maresal?.heliler ?? []).map((a) => [a, 'Kuzgun helikopteri']), ...(c.dusmanFuze?.ucan ?? []).map((a) => [a, 'Düşman füzesi'])].filter(([a]) => a?.canli && a.havada && a.p);
  return L.map(([a, ad]) => { const k = new Kilit('hava', a, ad, c.dunya), u = Math.hypot(k.x - p.x, k.z - p.z); return { k, ad, u, var: u <= menzil }; }).sort((a, b) => a.u - b.u);
}
/** Haritada (x, z) noktasına en yakın hedef; pay metre. */
export function enYakin(L, x, z, pay) { let b = null, u = pay; for (const q of L) { const d = Math.hypot(q.k.x - x, q.k.z - z); if (d < u) { u = d; b = q; } } return b; }

/** Haritada kilit çerçevesi. g: harita uzayında (o = piksel/metre). */
export function kilitCiz(g, o, k, kilit, secili = true, zaman = performance.now()) {
  const x = kilit.x * o, y = kilit.z * o, r = (secili ? 17 + Math.sin(zaman * 0.008) * 1.6 : 12) * k, u = r * 0.42; g.save(); g.lineCap = 'butt'; g.strokeStyle = secili ? '#ff5a3c' : 'rgba(255,170,150,.75)'; g.lineWidth = (secili ? 3 : 1.6) * k; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + a * r, y + b * (r - u)); g.lineTo(x + a * r, y + b * r); g.lineTo(x + a * (r - u), y + b * r); } g.stroke();
  if (secili) { g.font = `600 ${15 * k}px "Saira Condensed","Arial Narrow",Arial`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineWidth = 4 * k; g.strokeStyle = 'rgba(6,9,7,.85)'; g.strokeText(kilit.ad, x, y - r - 5 * k); g.fillStyle = '#ffd9cf'; g.fillText(kilit.ad, x, y - r - 5 * k); } g.restore();
}

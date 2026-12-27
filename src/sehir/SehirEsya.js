/* ============================================================
   SehirEsya.js — SOKAĞIN EŞYASI

   Sokak lambası, kaldırım ağacı, park ağacı, kaldırım kıyısına
   çekilmiş araba, köşe başındaki sokak adı levhası. Yerleri
   haritadan ve sokak numarasından çıkar: her gelişte aynı yerde
   dururlar. Çizim örneklemelidir; çevredekiler tek seferde çizilir.
   ============================================================ */
import * as THREE from 'three';
import { MOBIL } from '../core/Donanim.js';
import { ayarlar } from '../core/Settings.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { agacGeo, agacMalzemeleri } from '../world/Bitki.js';
import { binek, minibus } from '../world/Araclar.js';
import { KARO, hs } from './SehirVeri.js';

const RENK = [0xb9bcbd, 0x2b2f34, 0x8a2f2a, 0xe9e7df, 0x33506e, 0x6d7174];

export class SehirEsya {
  constructor(M) {
    this.M = M; this.g = new THREE.Group(); this.g.name = 'sehir-esya'; this.karo = new Map(); this.tak = {}; this.levha = []; this.isik = null; const sade = ayarlar.sade; this.uz = { lamba: MOBIL ? 130 : sade ? 170 : 300, agac: MOBIL ? 150 : sade ? 220 : 420, araba: MOBIL ? 90 : sade ? 120 : 210 };
  }
  _ornek(ad, parcalar, n, golge) { this.tak[ad] = parcalar.map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = golge; o.receiveShadow = true; o.raycast = () => {}; o.name = 'sehir-' + ad; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.g.add(o); return o; }); }
  _kur() {
    if (this.kuruldu) return; this.kuruldu = true; this.M.nesne.add(this.g); const Y = yapiMalzemeleri(), ag = (f) => { const K = new Kurucu(KATMAN), g = new THREE.Group(); f(K); K.bitir(g, Y, { ad: 'se' }); return g.children.map((m) => [m.geometry, m.material]); }, [gm, ym] = agacMalzemeleri();
    this._ornek('lamba', ag((K) => { K.torna([[0.001, 0], [0.15, 0], [0.15, 0.5], [0.085, 0.62], [0.055, 7.2], [0.001, 7.2]], 0, 0, 0, 'saten', 0x565c60, { s: 8 }); K.boru([[0, 7.1, 0], [0, 7.6, 0.25], [0, 7.75, 1.0], [0, 7.7, 1.7]], 0.045, 'saten', 0x565c60, { s: 6, n: 8 }); K.kutu(0.3, 0.12, 0.72, 0, 7.68, 1.95, 'saten', 0x3c4144); K.kutu(0.22, 0.03, 0.55, 0, 7.61, 1.98, 'lamba' in Y ? 'lamba' : 'isik', 0xffe0b0); }), 160, true);
    for (const [t, i] of [[0, 0], [1, 1], [3, 2]]) { const G = agacGeo(t, 40 + t * 7); this._ornek('agac' + i, [[G.govde, gm], [G.yaprak, ym]], MOBIL ? 160 : 520, true); }
    if (!MOBIL) for (let i = 0; i < 4; i++) this._ornek('araba' + i, ag((K) => i === 3 ? minibus(K, 0xe8e4d6, 0x2f6a9a, '') : binek(K, RENK[i], '')), 34, true);
    for (let i = 0; i < (MOBIL ? 5 : 12); i++) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const gr = new THREE.Group(), lv = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.375, 0.03), [0, 1, 2, 3].map(() => new THREE.MeshLambertMaterial({ color: 0x9aa0a4 })).concat([new THREE.MeshLambertMaterial({ map: t }), new THREE.MeshLambertMaterial({ map: t })])), dr = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 8), new THREE.MeshLambertMaterial({ color: 0x8c9295 })); lv.position.set(0.72, 2.55, 0); dr.position.y = 1.4; gr.add(lv, dr); gr.visible = false; lv.raycast = dr.raycast = () => {}; this.g.add(gr); this.levha.push({ gr, c, t, no: -1 }); }
  }
  temizle() { this.karo.clear(); for (const L of Object.values(this.tak)) for (const o of L) o.count = 0; for (const l of this.levha) { l.gr.visible = false; l.no = -1; } if (this.isik) for (const v of this.isik) v.guc = 0; }

  /** Karonun eşyası: bir kez hesaplanır. [x, y, z, dönüş, ölçek] */
  _yerlestir(s, no) {
    let R = this.karo.get(no); if (R) return R; R = { lamba: [], agac0: [], agac1: [], agac2: [], araba: [], levha: [] }; this.karo.set(no, R); const i = no % s.kx, k = (no / s.kx) | 0, x0 = s.xMin + i * KARO, z0 = s.zMin + k * KARO, ic = (x, z) => x >= x0 && x < x0 + KARO && z >= z0 && z < z0 + KARO, bos = (x, z, r, ben) => { if (s.kiyiUzak(x, z) < 3 || s.yapiBul(x, z) >= 0) return false; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (s.yapiBul(x + a, z + b) >= 0) return false; const y = s.yolBul(x, z, 14, (q) => q !== ben && q.s < 6); return !y || y.u > y.y.gen / 2 + 0.7; }, ru = s.ulke === 'ru', agTur = (h) => ru ? (h < 0.45 ? 'agac2' : 'agac1') : h < 0.62 ? 'agac0' : h < 0.82 ? 'agac1' : 'agac2';
    for (const yn of s.karoY.get(no) ?? []) {
      const y = s.yol[yn], P = y.P; if (y.s > 4) continue; let top = 0; for (let q = 0; q + 3 < P.length; q += 2) top += Math.hypot(P[q + 2] - P[q], P[q + 3] - P[q + 1]); let g = 0;
      const yuru = (ad, kay, f) => { let u = 0, d = kay; for (let q = 0; q + 3 < P.length; q += 2) { const dx = P[q + 2] - P[q], dz = P[q + 3] - P[q + 1], l = Math.hypot(dx, dz) || 1e-6; for (; d < u + l; d += ad) if (d > 7 && d < top - 7) { const t = (d - u) / l; f(P[q] + dx * t, P[q + 1] + dz * t, dx / l, dz / l, Math.round(d / ad)); } u += l; } };
      yuru(y.s < 3 ? 30 : 36, 10, (x, z, tx, tz, n) => { const e = n % 2 ? 1 : -1, m = y.gen / 2 + 0.9, X = x - tz * e * m, Z = z + tx * e * m; if (ic(X, Z) && bos(X, Z, 0.5, y)) R.lamba.push([X, s.yukseklik(X, Z), Z, Math.atan2(tz * e, -tx * e), 1]); });
      if (y.s < 4 || hs(yn, 3) < 0.4) yuru(11, 15, (x, z, tx, tz, n) => { for (const e of [1, -1]) { const h = hs(yn + n * 3, e + 5); if (h > (y.s < 4 ? 0.55 : 0.22)) continue; const m = y.gen / 2 + 1.7, X = x - tz * e * m, Z = z + tx * e * m; if (ic(X, Z) && bos(X, Z, 1.2, y)) R[agTur(hs(yn, 9))].push([X, s.yukseklik(X, Z), Z, h * 40, 0.62 + h * 0.5]); } });
      if (y.s >= 3 && y.gen >= 5.5) yuru(6.2, 12, (x, z, tx, tz, n) => { if (d2(top, n) || hs(yn * 1.3 + n, 21) > (y.s === 4 ? 0.26 : 0.12)) return; const e = hs(yn, 2) < 0.5 ? 1 : -1, m = y.gen / 2 - 0.75, X = x - tz * e * m, Z = z + tx * e * m; if (!ic(X, Z) || s.yapiBul(X, Z) >= 0) return; const q = s.yolBul(X, Z, 12, (w) => w !== y && w.s < 6); if (q && q.u < q.y.gen / 2 + 3) return; R.araba.push([X, s.yukseklik(X, Z), Z, Math.atan2(tx * e, tz * e), 1, Math.floor(hs(yn + n, 8) * 3.35)]); });
      if (y.ad >= 0) for (const uc of [0, 1]) { const m = P.length, a = uc ? m - 2 : 0, b = uc ? m - 4 : 2, dx = P[b] - P[a], dz = P[b + 1] - P[a + 1], l = Math.hypot(dx, dz) || 1, tx = dx / l, tz = dz / l, X = P[a] + tx * 7 - tz * (y.gen / 2 + 1.3), Z = P[a + 1] + tz * 7 + tx * (y.gen / 2 + 1.3); if (ic(X, Z) && s.yapiBul(X, Z) < 0) R.levha.push([X, s.yukseklik(X, Z), Z, Math.atan2(-tz, tx) , y.ad, yn * 2 + uc]); } void g;
    }
    for (const an of s.karoA.get(no) ?? []) { const a = s.alan[an]; if (a.t !== 0 && a.t !== 1 && a.t !== 4) continue; const n = a.t === 1 ? 110 : 60; for (let q = 0; q < n; q++) { const x = x0 + hs(q, an + no) * KARO, z = z0 + hs(q + 500, an + no) * KARO; let c = false; const P = a.P; for (let u = 0, j = P.length - 2; u < P.length; j = u, u += 2) if ((P[u + 1] > z) !== (P[j + 1] > z) && x < P[u] + (z - P[u + 1]) / (P[j + 1] - P[u + 1]) * (P[j] - P[u])) c = !c; if (c && bos(x, z, 1.5, null)) { const h = hs(q, no); R[agTur(h)].push([x, s.yukseklik(x, z), z, h * 40, 0.7 + h * 0.6]); } } }
    for (let q = 0; q < 26; q++) { const x = x0 + hs(q, no + 7) * KARO, z = z0 + hs(q, no + 8) * KARO; if (bos(x, z, 2.2, null)) { const h = hs(q, no + 9); R[agTur(h)].push([x, s.yukseklik(x, z), z, h * 40, 0.55 + h * 0.5]); } }
    return R;
  }
  /** Çevredekileri örnek listesine yazar. */
  sec(s, p) {
    this._kur(); const T = {}, M = new THREE.Matrix4(), q = new THREE.Quaternion(), yk = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), o = new THREE.Vector3(), R = Math.max(...Object.values(this.uz)), LV = []; for (const k of Object.keys(this.tak)) T[k] = 0; let is = 0;
    for (const K of [...this.M.karolar.values()].sort((a, b) => a.u - b.u)) { if (K.u > R) break; if (!this.karo.has(K.no) && is++ > (this._ilk ? 1 : 40)) { this._eksik = true; continue; } const L = this._yerlestir(s, K.no); const ek = (ad, d, uz) => { const H = this.tak[ad]; if (!H) return; for (const e of d) { if (T[ad] >= H[0].instanceMatrix.count) break; const u = Math.hypot(e[0] - p.x, e[2] - p.z); if (u > uz) continue; M.compose(v.set(e[0], e[1], e[2]), q.setFromAxisAngle(yk, e[3]), o.setScalar(e[4])); for (const m of H) m.setMatrixAt(T[ad], M); T[ad]++; } }; ek('lamba', L.lamba, this.uz.lamba); for (const a of ['agac0', 'agac1', 'agac2']) ek(a, L[a], this.uz.agac); for (let i = 0; i < 4; i++) ek('araba' + i, L.araba.filter((e) => e[5] === i), this.uz.araba); if (K.u < 90) for (const l of L.levha) { const u = Math.hypot(l[0] - p.x, l[2] - p.z); if (u < 80) LV.push([u, l]); } }
    for (const [ad, H] of Object.entries(this.tak)) for (const m of H) { m.count = T[ad]; m.instanceMatrix.needsUpdate = true; } this._ilk = true; this.M._golge = true;
    /* levhalar: en yakın köşeler */ LV.sort((a, b) => a[0] - b[0]); const is2 = LV.slice(0, this.levha.length).map((q2) => q2[1]), kal = new Set(is2.map((l) => l[5])); for (const l of this.levha) if (!kal.has(l.no)) { l.gr.visible = false; l.no = -1; } for (const d of is2) { if (this.levha.some((l) => l.no === d[5])) continue; const l = this.levha.find((x) => x.no < 0); if (!l) break; l.no = d[5]; l.gr.position.set(d[0], d[1], d[2]); l.gr.rotation.y = d[3]; l.gr.visible = true; this._yaz(l, s.adlar[d[4]], s.ulke); }
  }
  _yaz(l, ad, ulke) { const g = l.c.getContext('2d'); g.fillStyle = ulke === 'ru' ? '#e9ecee' : '#163f86'; g.fillRect(0, 0, 512, 128); g.strokeStyle = ulke === 'ru' ? '#1d2c49' : '#f3f5f7'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112); g.fillStyle = g.strokeStyle; let b = 58; do { g.font = `700 ${b}px "Segoe UI", Arial, sans-serif`; b -= 3; } while (g.measureText(ad).width > 470 && b > 18); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ad, 256, 67); l.t.needsUpdate = true; }

  guncelle(dt, p) {
    this._s = (this._s ?? 0) - dt; if (this._s > 0) return; this._s = 0.5; if (this._eksik && this.M.aktif) { this._eksik = false; this.sec(this.M.aktif, p); }
    /* gece: en yakın üç lamba gerçekten aydınlatır */ const L = this.M.m._sanalIsiklar, s = this.M.aktif; if (!L || !s) return; this.isik ??= [0, 1, 2].map(() => { const v = { konum: new THREE.Vector3(0, -900, 0), renk: new THREE.Color(0xffc98a), guc: 0, mesafe: 22, dis: true, sonum: 1.5 }; L.push(v); return v; }); const Y = []; for (const K of this.M.karolar.values()) if (K.u < 40) for (const e of this.karo.get(K.no)?.lamba ?? []) Y.push([Math.hypot(e[0] - p.x, e[2] - p.z), e]); Y.sort((a, b) => a[0] - b[0]); this.isik.forEach((v, i) => { const e = Y[i]?.[1]; if (!e) { v.guc = 0; return; } v.konum.set(e[0] + Math.sin(e[3]) * 2, e[1] + 7.2, e[2] + Math.cos(e[3]) * 2); v.guc = 26; });
  }
  /** Direk, gövde ve park eden arabalar da engeldir. */
  engeller(s, x, z, r, L) {
    const R = this.karo.get(s.karoNo(x, z)); if (!R) return; const kur = (e, yx, yz, h, a) => (e.k ??= this.M.kutuYap(e[0], e[2], Math.cos(a), -Math.sin(a), yx, yz, e[1] - 0.5, e[1] + h)); const dk = (d, yx, yz, h, m) => { for (const e of d) if (!e.yok && Math.abs(e[0] - x) < r + m && Math.abs(e[2] - z) < r + m) L.push(kur(e, yx, yz, h, e[3])); };
    dk(R.lamba, 0.12, 0.12, 7, 0.4); for (const a of ['agac0', 'agac1', 'agac2']) dk(R[a], 0.2, 0.2, 4, 0.4); if (this.tak.araba0) { dk(R.araba, 0.85, 2.1, 1.45, 2.6); }
  }
}
const d2 = (top, n) => n * 6.2 > top - 14;

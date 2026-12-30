/* ============================================================
   BORGENEKON — Kuruma.js · RADYASYONDA KURUYAN AĞAÇLAR

   Bombanın düştüğü yerde ağaç kalmaz. Serpintinin ulaştığı yerde
   ise ağaç ayakta kalır ama ölür: yaprağı sararır, kahverengiye
   döner, dökülür. Doz ne kadar yüksekse o kadar çabuk. Kuruyan
   ağaç radyasyon dağılınca da yeşermez; kayıtta 24 metrelik
   gözlerle tutulur.
   ============================================================ */
import * as THREE from 'three';
import { agacObekleri, kurulukYaz, agacYok } from '../world/Agac.js';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';

const G = 24, ESIK = 0.06, YOK_R = 72, KAVRUK_R = 190, YAPRAK = [0x8a6a34, 0x6f4f2a, 0xa98a45];
export class Kuruma {
  constructor(cephe) { this.c = cephe; this.goz = new Map(); this.vuruslar = []; this.i = 0; this.an = null; this.t = 0; this.dk = []; this.canli = false; }
  get L() { return agacObekleri(); }
  _g(x, z) { return `${Math.floor(x / G)},${Math.floor(z / G)}`; }
  /** Bir öbeğin ağaçlarını kendi gözlerinden okur. */
  _uygula(q) { let d = false; for (const a of q.L) { const k = this.goz.get(this._g(a.x, a.z)) ?? 0, y = kistir(k * (0.8 + ((a.x * 7.3 + a.z * 3.1) % 1 + 1) % 1 * 0.4), 0, 1); if (Math.abs(y - a.k) > 0.012 || (y === 0) !== (a.k === 0)) { a.k = y; d = true; } } if (d) kurulukYaz(q); }
  _temizle(h, yok) { for (const q of this.L) { if (Math.hypot(q.m.x - h[0], q.m.z - h[1]) > q.r + YOK_R) continue; q.L.forEach((a, i) => { if (Math.hypot(a.x - h[0], a.z - h[1]) < YOK_R) { agacYok(q, i, yok); for (const k of this.c.dunya._izgara?.yakindakiler(a.x, a.z, 0.6) ?? []) if (k.min && k.max.x - k.min.x < 1.6 && k.max.z - k.min.z < 1.6 && Math.hypot((k.min.x + k.max.x) / 2 - a.x, (k.min.z + k.max.z) / 2 - a.z) < 0.6) k.pasif = yok || undefined; } }); } }
  /** Başlık düştü: ortası silinir, çevresi kavrulur. */
  vurus(x, z) {
    const h = [Math.round(x), Math.round(z)]; this.vuruslar.push(h); this._temizle(h, true);
    for (let i = Math.floor((x - KAVRUK_R) / G); i <= (x + KAVRUK_R) / G; i++) for (let j = Math.floor((z - KAVRUK_R) / G); j <= (z + KAVRUK_R) / G; j++) { const u = Math.hypot((i + 0.5) * G - x, (j + 0.5) * G - z); if (u < KAVRUK_R) { const k = `${i},${j}`; this.goz.set(k, Math.max(this.goz.get(k) ?? 0, kistir(1.5 - u / KAVRUK_R, 0.4, 1))); } }
    for (const q of this.L) this._uygula(q); this.c.motor?.golge?.tazele?.();
  }
  guncelle(dt) {
    const S = this.c.nukleer?.serpinti; if (!S?.etkin) { this.an = null; return; } const Z = this.c.dunya.zaman, an = Z.gun * 1440 + Z.saat * 60, d = this.an === null ? 0 : kistir(an - this.an, 0, 2880); this.an = an;
    const L = this.L; if (!L.length) return; this.t += d; this._yaprakDok(dt, L); if ((this.b = (this.b ?? 0) - dt) > 0) return; this.b = 0.12; const q = L[this.i++ % L.length], son = this.dk[this.i % L.length] ?? 0, g = this.t - son; this.dk[this.i % L.length] = this.t; if (g <= 0) return;
    const G2 = new Set(); for (const a of q.L) G2.add(this._g(a.x, a.z)); for (const k of G2) { const [i, j] = k.split(',').map(Number), z = S.doz((i + 0.5) * G, (j + 0.5) * G); if (z > ESIK) this.goz.set(k, Math.min(1, (this.goz.get(k) ?? 0) + g * z / 55)); } this._uygula(q);
  }
  /** Yakındaki kuruyan ağaçtan süzülen yapraklar. */
  _yaprakDok(dt, L) { if ((this.y = (this.y ?? 0) - dt) > 0) return; this.y = 0.16; const o = this.c.oyuncu.konum; for (const q of L) { if (q.u || Math.hypot(q.m.x - o.x, q.m.z - o.z) > q.r + 30) continue; const a = q.L[(Math.random() * q.L.length) | 0]; if (a.yok || a.k < 0.3 || a.k > 0.97 || Math.hypot(a.x - o.x, a.z - o.z) > 45) continue; for (let i = 0; i < 2; i++) this.c.balistik.parcacikEkle({ konum: new THREE.Vector3(a.x + isaretliRastgele(2.1 * a.o), a.y + rastgele(2.6, 5) * a.o, a.z + isaretliRastgele(2.1 * a.o)), hiz: new THREE.Vector3(0.5 + isaretliRastgele(0.5), -0.5, isaretliRastgele(0.5)), renk: new THREE.Color(YAPRAK[(Math.random() * 3) | 0]), boyut: rastgele(0.045, 0.09), sure: 6, yercekimi: 0.06, surukleme: 0.9 }); } }
  durumuVer() { const g = []; for (const [k, v] of this.goz) if (v > 0.04) { const [i, j] = k.split(','); g.push(+i, +j, Math.round(v * 20)); } return g.length || this.vuruslar.length ? { g, v: this.vuruslar } : null; }
  durumuYukle(d) { for (const h of this.vuruslar) this._temizle(h, false); this.vuruslar = (d?.v ?? []).slice(0, 40); this.goz.clear(); const g = d?.g ?? []; for (let i = 0; i + 2 < g.length; i += 3) this.goz.set(`${g[i]},${g[i + 1]}`, g[i + 2] / 20); for (const h of this.vuruslar) this._temizle(h, true); for (const q of this.L) this._uygula(q); }
}

/* ============================================================
   Npcler.js — SUNUCUNUN ASKERLERİ

   Karar sunucudadır (server/cevrimici/npc.js); burada yalnız
   oyunun kendi yontma askeri olarak çizilir, ses ve iz verir.
   Kimlikten ülkesi ve görünüşü çıkar. Görünmez olan beden
   atılmaz, aynı kıyafetteki yenisine giydirilir: kare takılmaz.
   ============================================================ */
import * as THREE from 'three';
import { Karakter } from './Karakterler.js';
import { NPC_NO, ULKELER, npcGorunum, npcUlke } from './Veri.mjs';

const AD = { korhartu: 'Korhartu askeri', volkarya: 'Volkarya askeri', kasraq: 'Kasraq askeri' };

export class Npcler {
  constructor(m) { this.m = m; this.L = new Map(); this.bek = new Map(); this.havuz = new Map(); this.olen = new Map(); this.k = 0; }
  static mi(id) { return id >= NPC_NO; }
  static ad(id) { return AD[npcUlke(id)]; }
  geldi(id, q, z) { const k = this.L.get(id); if (k) { this._yer(k, q); k.geldi(q, z); return; } if (this.olen.has(id)) return; const b = this.bek.get(id); if (b) { b.q = q; b.z = z; b.t = performance.now(); } else this.bek.set(id, { q, z, t: performance.now() }); }
  /** Yakındakinin ayağı tam zemine basar. */
  _yer(k, q) { if ((k.uzak ?? 999) < 130) { const D = this.m.D, y = D.zemin(q.x, q.y + 0.9, q.z); if (Math.abs(y - q.y) < 2.2) q.y = y; } }
  _al(id) {
    const g = npcGorunum(id), a = g.ulke + g.n, H = this.havuz.get(a); let k = H?.pop(); if (k) { k.id = id; k.kimlik.id = id; k.k.ad = 'cv' + id; k.dogdu(null); k.L.length = 0; k.f = 0; k.yat = 0; k.hk = null; } else { k = new Karakter(this.m.D, { id, ad: ULKELER[g.ulke].ad, soyad: 'askeri', ulke: g.ulke, rutbe: g.rutbe, gor: g.gor, npc: true }); k.anahtar = a; } k.npc = true; k.oluT = 0; k.son = performance.now(); k.birikim = 0; k.ilk = true; this.L.set(id, k); return k;
  }
  _ver(id, k) { this.L.delete(id); k.k.kok.visible = false; k.gorunur = false; let H = this.havuz.get(k.anahtar); if (!H) this.havuz.set(k.anahtar, H = []); if (H.length < 9) H.push(k); else k.yikim(); }
  oldu(o) { const k = this.L.get(o.id); this.olen.set(o.id, performance.now()); this.bek.delete(o.id); if (!k) return; k.oldu(o.tur, o.b); k.oluT = performance.now(); }
  guncelle(dt, z, c) {
    const t = performance.now(), kam = c.motor.kamera.position; this.k++; /* karede en çok bir yeni beden, en yakından başlayarak */ if (this.bek.size) { let en = null, u = 1e9; for (const [id, b] of this.bek) { if (t - b.t > 2500) { this.bek.delete(id); continue; } const d = Math.hypot(b.q.x - kam.x, b.q.z - kam.z); if (d < u) { u = d; en = id; } } if (en !== null && u < 470) { const b = this.bek.get(en); this.bek.delete(en); const k = this._al(en); k.k.konum.set(b.q.x, b.q.y, b.q.z); k.uzak = u; this._yer(k, b.q); k.geldi(b.q, b.z); } }
    for (const [id, k] of this.L) { if (k.oluT ? t - k.oluT > 42000 : t - k.son > 3200) { this._ver(id, k); continue; } const u = k.uzak ?? 0, ara = k.ilk || u < 90 ? 1 : u < 190 ? 2 : u < 320 ? 3 : 5; k.birikim += dt; if (ara > 1 && (this.k + id) % ara) continue; k.guncelle(k.birikim, z, c, c.zaman); k.birikim = 0; k.ilk = false; }
    if (this.olen.size > 400) for (const [id, z0] of this.olen) if (t - z0 > 120000) this.olen.delete(id);
  }
  *canli() { for (const k of this.L.values()) if (k.gorunur && k.k.canli) yield k; }
  /** Patlayan roketin izi */
  roket(o) { const M = this.m.c.maresal, a = new THREE.Vector3(...o.a), h = new THREE.Vector3(...o.h); M.roket?.at(a, h, { hiz: 95, sac: 0, R: 0.01, hasar: 0, onPatla: () => {} }); }
  temizle() { for (const k of this.L.values()) k.yikim(); this.L.clear(); for (const H of this.havuz.values()) for (const k of H) k.yikim(); this.havuz.clear(); this.bek.clear(); this.olen.clear(); }
}

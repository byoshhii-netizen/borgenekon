/* ============================================================
   Etkilesim.js — F TUŞU NEYİ YAPAR

   Eskiden sıra sabitti: cipin yanında dururken kapı daha önce
   geldiği için F cipe bindirmiyor, hudut kapısını kapatıyordu.
   Artık menzildeki bütün işler toplanır, BAKTIĞIN şey seçilir.
   Birden çok iş varsa ötekiler altında yazar; fare tekerleği
   aralarında gezer. Esir çözmek, bayrak çekmek gibi acil işler
   sırayı beklemez.
   ============================================================ */
import * as THREE from 'three';

const TUR = { arac: 'arac', hava: 'hava', agir: 'agir', merdiven: 'kule', kuleDurbun: 'kule', asker: 'asker', askerBekliyor: 'asker', askerSohbet: 'asker', sivil: 'sivil', aday: 'aday', hasta: 'hasta', ceset: 'ceset', siha: 'siha', arsaKaya: 'arsaKaya', komutan: 'komutan', market: 'market', olay: 'olay', enkaz: 'enkaz', teslim: 'teslim' };
const ACIL = new Set(['esirCoz', 'bayrakCek', 'teslim']), Y = new THREE.Vector3();
const yeri = (e) => { for (const q of [e.konum, e.p, e.arac?.p, e.kaynak?.p, e.asker?.konum, e.sivil?.konum, e.kapi?.konum, e.kapi?.p, e.silah?.konum, e.ceset?.p, e.yer]) if (q && Number.isFinite(q.x)) return q; return null; };

export class Etkilesim {
  constructor(cephe) { this.c = cephe; this.atla = new Set(); this.L = []; this.im = ''; this.elle = -1; this.t = 0; this.dt = 0; }
  /** Şu sırada bu tür es geçilsin mi? (Frontline ve Cevrimici zincirleri sorar.) */
  yok(k) { return this.atla.has(k); }
  topla(dt) {
    const c = this.c, A = this.atla; this.dt += dt; if ((this.t -= dt) > 0 && this.L.length) { this._yaz(); return; } this.t = 0.09; const gec = this.dt; this.dt = 0; A.clear(); if (c.online.acik) A.add('arac'); const once = c._etkilesimEylem, bek = c._askerBekleme ?? 0; let bekY = null, yalnizMetin = null; const L = [];
    for (let i = 0; i < 4; i++) {
      c._etkilesimMetni = null; c._etkilesimEylem = this._asker ?? once; c._askerBekleme = bek; c._etkilesimTek(gec); const e = c._etkilesimEylem; if (!e) { if (c._etkilesimMetni && !L.length) yalnizMetin = c._etkilesimMetni; break; }
      const k = e.k ?? TUR[e.tur] ?? (e.esya ? 'esya' : 'dunya'); if (k === 'asker') { bekY = c._askerBekleme; this._asker = e; } if (A.has(k)) break; A.add(k); L.push({ e, m: c._etkilesimMetni, k, p: e.yp ?? yeri(e) }); if (ACIL.has(e.tur)) break;
    }
    A.clear(); if (bekY === null) this._asker = null; c._askerBekleme = bekY ?? 0; this.L = L; this.metin = yalnizMetin; const im = L.map((q) => q.k).join(); if (im !== this.im) { this.im = im; this.elle = -1; } this._yaz();
  }
  _yaz() {
    const c = this.c, L = this.L; if (!L.length) { this.i = -1; c._etkilesimMetni = this.metin ?? null; c._etkilesimEylem = null; return; } let en = 0;
    if (this.elle >= 0 && this.elle < L.length) en = this.elle; else if (L.length > 1) { const o = c.oyuncu.konum, k = c.motor.kamera; k.getWorldDirection(Y); const y = Math.atan2(Y.x, Y.z); let ep = 1e9; L.forEach((q, i) => { let s = 0.62; if (q.p) { const x = q.p.x - o.x, z = q.p.z - o.z, u = Math.hypot(x, z); s = u < 0.7 ? 0.1 : Math.abs(Math.atan2(Math.sin(Math.atan2(x, z) - y), Math.cos(Math.atan2(x, z) - y))); s += u * 0.05; } s += i * 0.06 - (i === this.i ? 0.08 : 0) - (ACIL.has(q.e.tur) ? 9 : 0); if (s < ep) { ep = s; en = i; } }); }
    this.i = en; c._etkilesimMetni = L[en].m; c._etkilesimEylem = L[en].e;
  }
  get digerleri() { return this.L.length > 1 && this.c._etkilesimEylem ? this.L.filter((_, i) => i !== this.i).map((q) => q.m) : null; }
  /** Tekerlek: listede bir sonraki. @returns {boolean} kullanıldı mı */
  cevir(yon) { if (this.L.length < 2 || !this.c._etkilesimEylem) return false; this.elle = ((this.i + yon) % this.L.length + this.L.length) % this.L.length; this._yaz(); return true; }
  sifirla() { this.L.length = 0; this.metin = null; this.im = ''; this.elle = -1; this.t = 0; this._asker = null; }
}

/* ============================================================
   tesis.js — FÜZE TESİSLERİ (sunucu yarısı)

   Her ülkenin bir tesisi vardır: ödenek, depo, üretim hattı ve altı
   rampa yeri. Füze üretilir, depodan arabayla rampaya taşınır,
   yüklenir, rütbesi yeten ateşler. Rampalar düşman patlamasıyla
   kırılır, onarılır. Hâl burada tutulur ve saklanır; tarayıcı ister.
   ============================================================ */
'use strict';
const uz = (a, b, c, d) => Math.hypot(a - c, b - d);
const GUC = { c4: 1500, top: 420, roket: 420, ucak: 700, fuze: 1800, bomba: 250, tufan: 9000 };

module.exports = (Oyun) => Object.assign(Oyun.prototype, {
  _tesisKur() {
    const V = this.V; this.tesis = {}; this.atisNo = 1; for (const u of Object.keys(V.TESIS)) { const k = this.d.al('tesis:' + u) ?? {}, R = V.TESIS_RAMPA.map((_, i) => { const q = k.R?.[i] ?? { d: i < 2 ? 'bos' : 'yok' }; return { d: { kur: 'bos', dolum: 'hazir', atis: 'bos' }[q.d] ?? q.d, k: q.d === 'dolum' || q.d === 'hazir' ? (V.TESIS_FUZE[q.k] ? q.k : null) : null, can: q.can > 0 ? q.can : V.TESIS_AYAR.can, b: 0, top: 0 }; }); for (const r of R) if (r.d === 'hazir' && !r.k) r.d = 'bos';
      this.tesis[u] = { kasa: k.kasa ?? V.TESIS_AYAR.kasa, depo: (k.depo ?? ['dolu', 'sahbaz']).filter((q) => V.TESIS_FUZE[q]).slice(0, V.TESIS_AYAR.depo), sira: (k.sira ?? []).filter((q) => V.TESIS_FUZE[q.k]), is: null, R, tas: new Map() }; }
  },
  _tesisSakla() { for (const [u, T] of Object.entries(this.tesis)) this.d.yaz('tesis:' + u, { kasa: Math.round(T.kasa), depo: [...T.depo, ...T.tas.values()], sira: [...(T.is ? [{ k: T.is.k }] : []), ...T.sira.map((q) => ({ k: q.k }))], R: T.R.map((r) => ({ d: r.d, k: r.k, can: r.can })) }); },
  /** Süreler kalan olarak gider: saat farkı bozmasın. */
  _tesisB(u) { const T = this.tesis[u], z = Date.now(); return { u, kasa: Math.round(T.kasa), depo: T.depo, sira: T.sira.map((q) => q.k), is: T.is && { k: T.is.k, kal: Math.max(0, T.is.b - z), top: T.is.top, kim: T.is.ad }, R: T.R.map((r) => ({ d: r.d, k: r.k, can: r.can, kal: r.b ? Math.max(0, r.b - z) : 0, top: r.top })), tas: [...T.tas] }; },
  _tesisYay(u) { this._yay({ t: 'tesis', T: this._tesisB(u) }); },
  _tesisYuk(T) { return T.depo.length + T.tas.size + T.sira.length + (T.is ? 1 : 0); },
  /** Elindeki füze depoya döner. */
  _tesisBirak(p, not = null) { for (const [u, T] of Object.entries(this.tesis ?? {})) if (T.tas.has(p.id)) { T.depo.push(T.tas.get(p.id)); T.tas.delete(p.id); this._tesisYay(u); if (not && p.hazir) p.b.json({ t: 'bilgi', m: not, k: '' }); } },
  _tesisSaniye(z) {
    for (const [u, T] of Object.entries(this.tesis)) {
      let y = false; const A = this.V.TESIS_AYAR; if (this.sn % 10 === 0 && T.kasa < A.kasaEn && [...this.L.values()].some((p) => p.hazir && p.veri.ulke === u)) { T.kasa = Math.min(A.kasaEn, T.kasa + A.dakika / 6); if (this.sn % 30 === 0) y = true; }
      if (T.is && z >= T.is.b) { const { k, kim } = T.is; T.is = null; T.depo.push(k); y = true; const p = [...this.L.values()].find((q) => q.kim === kim && q.hazir); if (p) this.odul(p, 120, 15, `${this.V.TESIS_FUZE[k].ad} yapıldı`); this._yay({ t: 'bilgi', m: `${this.V.TESIS_FUZE[k].ad} hazır, tesisin deposunda`, k: 'iyi' }, null, (r) => r.veri.ulke === u); }
      if (!T.is && T.sira.length) { const q = T.sira.shift(), S = this.V.TESIS_FUZE[q.k].sn * 1000; T.is = { k: q.k, kim: q.kim, ad: q.ad, b: z + S, top: S }; y = true; }
      for (const r of T.R) if (r.b && z >= r.b) { r.b = 0; if (r.d === 'kur') r.d = 'bos'; else if (r.d === 'dolum') r.d = 'hazir'; else if (r.d === 'atis') { r.d = 'bos'; r.k = null; } y = true; }
      for (const id of [...T.tas.keys()]) { const p = this.L.get(id); if (!p) { T.depo.push(T.tas.get(id)); T.tas.delete(id); y = true; } else if (p.olu || p.aracta || p.ucus || !this.V.tesisIcinde(u, p.x, p.z, 9)) this._tesisBirak(p, 'Füze depoya geri döndü'); }
      if (y) this._tesisYay(u);
    }
    if (this.sn % 60 === 0) this._tesisSakla();
  },
  /** Tesisteki her iş: a = uret, vazgec, al, birak, yukle, kur, onar, ates */
  m_tesis(p, o) {
    const V = this.V, v = p.veri, u = v.ulke, T = this.tesis[u], z = Date.now(); if (!T || p.olu) return; if (z - (p.tesS ?? 0) < 250) return; p.tesS = z;
    const R = (n) => V.rutbe(u, n).ad, r = T.R[o.r | 0], F = V.TESIS_FUZE[o.k], yanda = () => { const q = V.TESIS_RAMPA[o.r | 0], [x, zz] = V.tesisYer(u, q[0], q[1]); return uz(p.x, p.z, x, zz) < 11; };
    if (o.a === 'uret') { if (!F) return; const g = V.tesisUretR(o.k); if (v.rutbe < g) return this.hata(p, `${F.ad} üretimini ${R(g)} ve üstü başlatır.`); if (T.sira.length >= V.TESIS_AYAR.sira) return this.hata(p, 'Sıra dolu.'); if (this._tesisYuk(T) >= V.TESIS_AYAR.depo) return this.hata(p, 'Depoda yer kalmıyor. Önce rampalara yükleyin.'); if (T.kasa < F.f) return this.hata(p, 'Tesisin ödeneği yetmiyor.'); T.kasa -= F.f; T.sira.push({ k: o.k, kim: p.kim, ad: this.adi(p) }); this.yazGunluk('tesis', `${this.adi(p)}: ${F.ad} üretimi`, { kim: p.kim }); return this._tesisYay(u); }
    if (o.a === 'vazgec') { const q = T.sira[o.i | 0]; if (!q || q.k !== o.k) return; if (v.rutbe < V.YETKI.tesisUret) return this.hata(p, `Sırayı ${R(V.YETKI.tesisUret)} ve üstü değiştirir.`); T.sira.splice(o.i | 0, 1); T.kasa += V.TESIS_FUZE[q.k].f; return this._tesisYay(u); }
    if (o.a === 'al') { const i = T.depo.indexOf(o.k); if (i < 0 || T.tas.has(p.id) || p.aracta) return; if (!V.tesisIcinde(u, p.x, p.z)) return this.hata(p, 'Depo tesiste.'); T.depo.splice(i, 1); T.tas.set(p.id, o.k); return this._tesisYay(u); }
    if (o.a === 'birak') return this._tesisBirak(p);
    if (!r) return;
    if (o.a === 'yukle') { const k = T.tas.get(p.id); if (!k || r.d !== 'bos' || !yanda()) return; T.tas.delete(p.id); Object.assign(r, { d: 'dolum', k, top: V.TESIS_AYAR.yukleSn * 1000, b: z + V.TESIS_AYAR.yukleSn * 1000 }); this.odul(p, 300, 30, `${V.TESIS_FUZE[k].ad} rampaya yüklendi`); return this._tesisYay(u); }
    if (o.a === 'kur') { if (r.d !== 'yok') return; if (v.rutbe < V.YETKI.tesisKur) return this.hata(p, `Rampayı ${R(V.YETKI.tesisKur)} ve üstü kurdurur.`); if (T.kasa < V.TESIS_AYAR.rampaFiyat) return this.hata(p, 'Tesisin ödeneği yetmiyor.'); T.kasa -= V.TESIS_AYAR.rampaFiyat; Object.assign(r, { d: 'kur', k: null, can: V.TESIS_AYAR.can, top: V.TESIS_AYAR.rampaSn * 1000, b: z + V.TESIS_AYAR.rampaSn * 1000 }); this.odul(p, 200, 40, `${(o.r | 0) + 1}. rampa kuruluyor`); this.yazGunluk('tesis', `${this.adi(p)}: ${(o.r | 0) + 1}. rampa`, { kim: p.kim }); return this._tesisYay(u); }
    if (o.a === 'onar') { if (r.d !== 'hasar' || !yanda() || z - (p.onarS ?? 0) < 7000) return; p.onarS = z; Object.assign(r, { d: 'bos', k: null, can: V.TESIS_AYAR.can }); this.odul(p, 350, 35, `${(o.r | 0) + 1}. rampa onarıldı`); return this._tesisYay(u); }
    if (o.a === 'ates') {
      const x = +o.x, zz = +o.z; if (!Number.isFinite(x) || !Number.isFinite(zz) || Math.abs(x) > 1000 || Math.abs(zz) > 1000) return; if (r.d !== 'hazir') return this.hata(p, 'Bu rampa hazır değil.'); const k = r.k, S = V.TESIS_FUZE[k]; if (!this._yetki(p, k)) return this.hata(p, `${S.ad} füzesini ${R(V.YETKI[k])} ve üstü ateşler.`); if (!V.tesisIcinde(u, p.x, p.z, 6) && v.rutbe < V.YETKI.tesisUzak) return this.hata(p, `Uzaktan ateşlemek için ${R(V.YETKI.tesisUzak)} olmalısın. Tesise gel.`);
      const q = V.TESIS_RAMPA[o.r | 0], [rx, rz] = V.tesisYer(u, q[0], q[1]), d = uz(x, zz, rx, rz); if (d > S.menzil) return this.hata(p, `Menzil dışında: ${Math.round(d)} m, ${S.ad} en çok ${S.menzil} m gider.`); if (V.tesisIcinde(u, x, zz, S.R + S.yay)) return this.hata(p, 'Orası kendi tesisimiz.');
      const no = this.atisNo = this.atisNo % 60000 + 1, K = V.TESIS_AYAR.kalkisSn; Object.assign(r, { d: 'atis', no, top: (K + 4 + (k === 'dolu' ? 4 : 0)) * 1000, b: z + (K + 4 + (k === 'dolu' ? 4 : 0)) * 1000 }); this._tesisYay(u); this._yay({ t: 'tesisAtis', u, r: o.r | 0, k, x, z: zz, no, kim: p.id }); this.yazGunluk('tesis', `${this.adi(p)}: ${S.ad} → (${Math.round(x)}, ${Math.round(zz)})`, { kim: p.kim });
      setTimeout(() => { if (r.no !== no || r.d !== 'atis') return; /* kalkmadan vuruldu */ const T0 = V.tesisSure(k, d); this._yay({ t: 'duyuru', m: 'Füze geliyor, sığınağa koş', k: 'tehlike' }, null, (h) => !h.olu && h.y > -30 && uz(h.x, h.z, x, zz) < S.R + S.yay + 45); for (const [hx, hz, g] of V.tesisVurus(k, x, zz, no)) setTimeout(() => this._tesisDus(p, k, hx, hz), (T0 + g) * 1000).unref?.(); }, K * 1000).unref?.();
    }
  },
  _tesisDus(p, k, x, z) { const S = this.V.TESIS_FUZE[k], kim = this.L.get(p.id) === p ? p : null; this._alan({ x, z }, S.R, S.h, kim, 'patlama'); for (let i = 0; i < (S.delici ? 2 : 1); i++) this._kapiPatla(p, { a: S.R > 9 ? 'fuze' : 'top', x, z }, S.R); for (const a of [...this.araclar.values()]) if (uz(a.x, a.z, x, z) < S.R * 0.8) this._aracHasar(a, S.h * 3, kim); this._tesisPatla(p, S.R > 9 ? 'fuze' : 'top', x, z, S.R); },
  /** Patlama bir düşman rampasına yetişti mi? */
  _tesisPatla(p, tur, x, z, R) {
    const g = GUC[tur], V = this.V; if (!g || !this.tesis) return; for (const [u, T] of Object.entries(this.tesis)) { if (u === p.veri.ulke || uz(x, z, V.TESIS[u].x, V.TESIS[u].z) > 60 + R) continue; let y = false; T.R.forEach((r, i) => { if (r.d === 'yok' || r.d === 'hasar') return; const q = V.TESIS_RAMPA[i], [rx, rz] = V.tesisYer(u, q[0], q[1]); if (uz(x, z, rx, rz) > R * 0.7 + 4) return; r.can -= g; y = true; if (r.can > 0) return; const k = r.k; Object.assign(r, { d: 'hasar', k: null, can: 0, b: 0, no: 0 }); this.odul(p, 1600, 130, 'Rampa imha'); this._yay({ t: 'duyuru', m: `${V.TESIS[u].ad}: ${i + 1}. rampa vuruldu`, k: 'tehlike' }, null, (h) => h.veri.ulke === u); if (k) { /* üstündeki füze de patlar */ this._yay({ t: 'patla', x: rx, y: null, z: rz, R: 11 }); this._alan({ x: rx, z: rz }, 11, 200, this.L.get(p.id) === p ? p : null, 'patlama'); } }); if (y) this._tesisYay(u); }
  }
});

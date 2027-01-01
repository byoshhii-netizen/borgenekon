/* ============================================================
   SehirHayati.js — ÇEVRİMİÇİNDE ŞEHİRLERİN HALKI

   Közlüpınar'ın, Drenova'nın, Rimal'in halkı normal oyundakilerdir:
   kendi evlerinde, kendi işlerinde. Çarşıları da açıktır. Halk her
   bilgisayarda ayrı yürür; savaşa karışmaz, mermi onlara işlemez.
   ============================================================ */
export class SehirHayati {
  constructor(m) { this.m = m; this.c = m.c; }
  ac() { /* gizlenen listeden halk geri alınır */ const T = this.c.takil, H = this.c.halk; if (!H || !T.gizli) return; const i = T.gizli.findIndex(([d]) => d === H.siviller); if (i < 0) return; const [d, L] = T.gizli[i]; T.gizli.splice(i, 1); d.push(...L); for (const a of L) T._goster(a); }
  guncelle(dt) {
    const c = this.c, o = c.oyuncu.konum, b = { zaman: c.zaman, oyuncu: c.oyuncu }; if (o.y < -30) return; if (o.z > -200 && o.x > -330) c.halk?.guncelle(dt, b);
    this._ulke(c.maresal, '_halkS', o.z < -840 && o.x > -330, dt, b); this._ulke(c.kasraq, '_hk', o.x < -890 && o.z < -850, dt, b);
  }
  _ulke(U, kuyruk, yakin, dt, b) { const k = (this.k ??= new Map()); if (yakin && !k.get(U)) { k.set(U, true); if (U === this.c.kasraq) U.acik = true; U._halkKur(); } else if (!yakin && k.get(U)) { k.set(U, false); if (U === this.c.kasraq) U.acik = false; for (const h of U.halk) h.kok.visible = false; } if (!yakin) return; if (U[kuyruk]?.length && (this._s = !this._s)) U[kuyruk].shift()(); for (const h of U.halk) h.guncelle(dt, b); }
  kapat() { for (const U of [this.c.maresal, this.c.kasraq]) for (const h of U.halk) h.kok.visible = false; if (this.c.kasraq) this.c.kasraq.acik = false; this.k?.clear(); }
}

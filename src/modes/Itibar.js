/* ============================================================
   Itibar.js — SENİ NASIL BİLİYORLAR

   İtibar (0-100): halkın ve askerin gözündeki yerin. Mektuplar,
   verdiğin kararlar, konuşmalar, görevler, askerle bağın artırır;
   kendi insanını vurmak, sözünden dönmek, hattı bırakmak düşürür.
     yüksek  kışlaya daha çok gönüllü, asker daha iyi vurur,
             çarşıda fiyat düşer
     düşük   gönüllü azalır, asker gönülsüz, fiyat artar

   Volkarya ile ilişki (devlet.iliski, -100..100) baskını belirler:
     iyi     baskınlar seyrekleşir, küçülür, bir kısmı iptal olur;
             çok iyiyse barış masası kurulur ve savaş biter
     kötü    sık, kalabalık, arası kısa
   ============================================================ */
import { kistir, rastgele } from '../core/Utils.js';

export class Itibar {
  constructor(c) { this.c = c; this.sifirla(); this._bagla(); }
  sifirla() { this.v = 50; this.L = []; this._bek = 0; this._barisT = 0; this._iptal = 0; }
  get ad() { const v = this.v; return v >= 85 ? 'Efsane' : v >= 68 ? 'Saygın' : v >= 48 ? 'Bilinen' : v >= 30 ? 'Tartışılan' : v >= 14 ? 'Güvenilmeyen' : 'Lanetli'; }
  /** Asker isabeti ve çarşı fiyatı için çarpanlar. */
  get atis() { return 1 + (this.v - 50) * 0.0024; }
  get fiyat() { return this.v >= 85 ? 0.85 : this.v >= 68 ? 0.92 : this.v < 14 ? 1.25 : this.v < 30 ? 1.12 : 1; }
  /** Okuldan mezun olma aralığı. */
  get gonullu() { return kistir(1.7 - this.v * 0.014, 0.55, 1.7); }

  degis(n, neden, goster = Math.abs(n) >= 3) {
    if (!n || this.c.modAdi !== 'cephe') return; const e = this.v; this.v = kistir(this.v + n, 0, 100); const f = this.v - e; if (Math.abs(f) < 0.01) return; const s = this.L[0]; if (s && s.n === neden && this.c.zaman - s.z < 60) { s.d += f; s.z = this.c.zaman; } else this.L.unshift({ n: neden, d: f, z: this.c.zaman, s: this.c.dunya.zaman.saatMetni }); this.L.length = Math.min(this.L.length, 14);
    if (goster) this.c.hud.itibarOynat?.('itibar', f);
  }
  _bagla() {
    /* mektuplar, görevler, olaylar ve konuşmalar hep buradan geçer */
    const c = this.c, d = c.devlet, asil = d.etki.bind(d); d.etki = (e = {}) => { const i = d.iliski; asil(e); if (!e) return; const n = (e.halk ?? 0) * 0.45 + (e.guven ?? 0) * 1.2 + (e.askerMoral ?? 0) * 2 + (e.sempati ?? 0) * 0.08; if (n) this.degis(n, this._kaynak ?? (e.halk ? 'Halkı ilgilendiren karar' : 'Verdiğin söz')); const f = d.iliski - i; if (Math.abs(f) >= 2) c.hud.itibarOynat?.('iliski', f); };
    const sar = (o, f, ad) => { const a = o[f].bind(o); o[f] = (...x) => { const k = this._kaynak; this._kaynak = ad; try { return a(...x); } finally { this._kaynak = k; } }; }; sar(d, 'cevapla', 'Mektuba cevabın'); sar(d, 'gonder', 'Yazdığın mektup'); sar(c.olaylar, '_bitti', 'Bitirdiğin olay'); sar(c.olaylar, '_kacti', 'Kaçırdığın olay'); sar(c, '_sohbetEtkisi', 'Konuşmaların');
    const g = c.gorevler, t = g.tamamla.bind(g); g.tamamla = () => { const r = t(); if (r) this.degis(3, 'Tamamlanan görev'); return r; }; const b = c.olaylar._bitti.bind(c.olaylar); c.olaylar._bitti = () => { b(); this.degis(1.6, 'Bitirdiğin olay'); };
  }

  /* ---------------- olan bitenler ---------------- */
  kendiAskeri(oldu) { this.degis(oldu ? -14 : -8, oldu ? 'Kendi askerini öldürdün' : 'Kendi askerini vurdun', true); const c = this.c, o = c.oyuncu.konum; for (const a of c.birlik.askerler) if (a.canli && a.konum.distanceTo(o) < 45) a.moral = kistir((a.moral ?? 1) - 0.15, 0.3, 1.5); }
  sivil() { this.degis(-14, 'Sivil öldürdün', true); }
  sehit() { this.degis(-0.5, 'Şehit düşenler'); }
  sizdi() { this.degis(-1, 'Hattı geçenler'); }
  terfi() { this.degis(0.8, 'Askerini terfi ettirdin'); }
  puskurtuldu(sizan) { const d = this.c.devlet; this.degis(sizan ? 0.8 : 2.4, 'Püskürtülen baskın'); /* her kanlı baskın iki ülkeyi biraz daha uzaklaştırır */ const f = d.iliski > -60 ? -2.5 : 0; d.iliski = kistir(d.iliski + f, -100, 100); if (f) this.c.hud.itibarOynat?.('iliski', f); }
  /** Bizim onların toprağına saldırımız. */
  bizSaldirdik(n) { const d = this.c.devlet; d.iliski = kistir(d.iliski - n, -100, 100); this.c.hud.itibarOynat?.('iliski', -n); }

  /* ---------------- baskın ---------------- */
  /** Spawner sıradaki baskını kurarken sorar. */
  baskinCarpani() {
    const i = this.c.devlet.iliski; if (this.c.modAdi !== 'cephe') return null;
    if (i >= 25 && Math.random() < kistir((i - 15) / 95, 0, 0.8)) { this._iptal++; const s = rastgele(260, 420); setTimeout(() => this.c.aktif && this.c.hud.bildirim('BASKIN İPTAL', 'Volkarya birliklerini geri çekti', 'basari', 6000, 'iptal'), 2500); return { ara: 1, ek: s, adet: 0.6 }; }
    return { ara: i >= 0 ? 1 + i / 60 : 1 + i / 170, ek: 0, adet: i >= 0 ? 1 - i / 260 : 1 - i / 330 };
  }
  guncelle(dt) {
    if (this.c.modAdi !== 'cephe' || (this._bek -= dt) > 0) return; const g = 1; this._bek = g; const d = this.c.devlet; this.c.hud.itibarYaz?.(this.v, this.ad, d.iliski, d.iliskiAd);
    /* unutulur: iki uçtan da ortaya doğru çok yavaş kayar */ this.v += (50 - this.v) * 0.00012;
    const b = this.c.birlik; if (b) for (const a of b.askerler) a.itibarK = this.atis;
    /* ilişki uzun süre iyiyse mareşal masayı kurar: savaşın bitişi */
    if (d.iliski >= 60 && d.durum !== 'baris' && !d.yonetimde && !d.mahkumVar) { if ((this._barisT += g) > 150) { this._barisT = -600; if (!d.kuyruk.some((q) => /^baris/.test(q.k)) && !d.gelen.some((m) => /^baris/.test(m.k) && m.cevap === null)) d.gelsin('barisMasa'); } } else if (this._barisT > 0) this._barisT -= g;
  }
  durumuVer() { return { v: Math.round(this.v * 10) / 10, L: this.L.slice(0, 10).map((q) => [q.n, Math.round(q.d * 10) / 10, q.s]), b: this._barisT }; }
  durumuYukle(k) { this.sifirla(); if (!k) return; this.v = k.v ?? 50; this.L = (k.L ?? []).map(([n, d, s]) => ({ n, d, s, z: -999 })); this._barisT = k.b ?? 0; }
}

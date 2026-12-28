/* ============================================================
   Fabrika.js — FÜZE, ÇAY VE ZARLEMENT ÜRETİMİ

   Her fabrikanın kendi bütçesi vardır. Her üründe bütçe düşer;
   bütçe bitince bant durur.
     çay, zarlement  Cephanelik rafını doldurur. Kasaba da aynı
                     raftan alır: üretim durursa raf boşalır.
     füze            rampalar yalnız buradan çıkan füzeyle dolar.
                     Sipariş sıraya girer, parası bütçeye yatar;
                     "sürekli" işaretli tip bütçe yettikçe çıkar.
   ============================================================ */
import { kistir } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { HILE } from '../core/HileDurumu.js';
import { FUZELER, FUZE_SIRASI } from '../entities/FuzeModel.js';

export const FABRIKALAR = {
  fuze: { ad: 'Bozkır Füze Fabrikası', kisa: 'Füze fabrikası' },
  cay: { ad: 'Közlü Çay Paketleme', kisa: 'Çay fabrikası', urun: ['cay_bardagi', 'cay_bardagi', 'kahve_fincani'], maliyet: 30, sure: 22, satis: 44, halk: 48 },
  zarlement: { ad: 'Zarlement Tütün', kisa: 'Zarlement fabrikası', urun: ['sigara_paket'], maliyet: 46, sure: 26, satis: 66, halk: 56 }
};
export const URUN_AD = { cay_bardagi: 'çay', kahve_fincani: 'kahve', sigara_paket: 'Zarlement' };
const DOLU = 60, SIRA_EN = 12;

export class Fabrika {
  constructor(c) { this.c = c; this.S = c.dunya.fabrikalar; this.sifirla(); }
  sifirla() { this.T = { fuze: { butce: 0, is: null }, cay: { butce: 900, is: null, i: 0, h: 20 }, zarlement: { butce: 1100, is: null, i: 0, h: 34 } }; this.raf = { cay_bardagi: 14, kahve_fincani: 8, sigara_paket: 14 }; this.sira = []; this.surekli = {}; this.gelir = 0; this.gelirS = 240; this.toplam = 0; this.cikan = { fuze: 0, cay: 0, zarlement: 0 }; this._uyari = {}; }
  get serbest() { return this.c.modAdi !== 'cephe'; }

  /* ---------------- market rafı ---------------- */
  stok(k) { return this.serbest || !(k in this.raf) ? null : this.raf[k]; }
  dus(k) { if (!this.serbest && k in this.raf) this.raf[k] = Math.max(0, this.raf[k] - 1); }

  /* ---------------- bütçe ---------------- */
  butceEkle(k, n) { if (!oyun.paraHarca(n)) return 'Paran yetmiyor.'; this.T[k].butce += n; this._uyari[k] = false; ses.arayuz('satin'); this.c._oturumKaydet?.(); return null; }
  hal(k) {
    const t = this.T[k], F = FABRIKALAR[k]; if (t.is) return { calisir: true, metin: k === 'fuze' ? `${t.is.ad} yapılıyor` : `${F.urun.length > 1 ? 'Çay ve kahve' : 'Zarlement'} paketleniyor`, oran: 1 - t.is.s / t.is.top, kalan: Math.ceil(t.is.s) };
    if (k === 'fuze') return { calisir: false, metin: this.sira.length || Object.values(this.surekli).some(Boolean) ? 'Bütçe bitti, bant durdu' : 'Sipariş bekliyor', bos: this.sira.length > 0 }; return { calisir: false, bos: t.butce < F.maliyet, metin: t.butce < F.maliyet ? 'Bütçe bitti, bant durdu' : 'Depo dolu, mal eksildikçe çalışır' };
  }

  /* ---------------- füze ---------------- */
  fiyat(k, tip = null) { return this.c.fuzeler.arge.deger(k, tip).fiyat; }
  sure(k, tip = null) { return kistir(this.fiyat(k, tip) / 75, 16, 120); }
  /** Bu tipten sırada ve bantta kaç tane var? */
  bekleyen(a) { return this.sira.filter((q) => q.a === a).length + (this.T.fuze.is?.a === a ? 1 : 0); }
  /** Sipariş: parası hemen bütçeye yatar, üretilince depoya girer. */
  ismarla(k, tip = null) {
    const F = this.c.fuzeler, kl = this.c.kuvvet?.engel(k), a = tip ?? k; if (kl) return kl; if (tip && !F.arge.tip(tip)) return 'Bu füze henüz geliştirilmedi.'; if (this.serbest || HILE.fuzeSinirsiz) { F.stok[a] = (F.stok[a] ?? 0) + 1; F.degisti?.(); return null; } if (this.sira.length >= SIRA_EN) return 'Fabrikanın sırası dolu.'; const f = this.fiyat(k, tip); if (!oyun.paraHarca(f)) return 'Paran yetmiyor.';
    this.T.fuze.butce += f; this.sira.push({ k, tip, a }); this._uyari.fuze = false; F.not(`${F.arge.deger(k, tip).ad} fabrikaya ısmarlandı.`); return null;
  }
  vazgec(i) { const q = this.sira.splice(i, 1)[0]; if (!q) return; const f = Math.min(this.T.fuze.butce, this.fiyat(q.k, q.tip)); this.T.fuze.butce -= f; oyun.paraEkle(f, 'fabrika'); this.c.fuzeler.degisti?.(); }
  _fuzeSec() {
    const t = this.T.fuze; for (let i = 0; i < this.sira.length; i++) { const q = this.sira[i]; if (q.tip && !this.c.fuzeler.arge.tip(q.tip)) { this.sira.splice(i--, 1); continue; } if (t.butce >= this.fiyat(q.k, q.tip)) { this.sira.splice(i, 1); return q; } }
    const L = Object.keys(this.surekli).filter((a) => this.surekli[a] && (this.c.fuzeler.stok[a] ?? 0) < 12); L.sort((x, y) => (this.c.fuzeler.stok[x] ?? 0) - (this.c.fuzeler.stok[y] ?? 0)); for (const a of L) { const tip = FUZELER[a] ? null : a, k = tip ? this.c.fuzeler.arge.tip(tip)?.rampa : a; if (!k || this.c.kuvvet?.engel(k)) continue; if (t.butce >= this.fiyat(k, tip)) return { k, tip, a }; } return null;
  }

  guncelle(dt) {
    if (this.serbest) { for (const k in this.T) this.S.calisiyor[k] = 1; return; } const F = this.c.fuzeler;
    { const t = this.T.fuze; if (!t.is) { if ((this._fs = (this._fs ?? 0) - dt) <= 0) { this._fs = 1; const q = this._fuzeSec(); if (q) { t.butce -= this.fiyat(q.k, q.tip); const s = this.sure(q.k, q.tip); t.is = { ...q, s, top: s, ad: F.arge.deger(q.k, q.tip).ad }; F.degisti?.(); } else if (!this._uyari.fuze && this.hal('fuze').bos) this._bitti('fuze'); } } else if ((t.is.s -= dt * (HILE.fuzeSinirsiz ? 20 : 1)) <= 0) { const q = t.is; t.is = null; F.stok[q.a] = (F.stok[q.a] ?? 0) + 1; this.cikan.fuze++; F.not(`${q.ad} fabrikadan çıktı, depoda.`, 'iyi'); F.degisti?.(); this.c._oturumKaydet?.(); } }
    for (const k of ['cay', 'zarlement']) {
      const t = this.T[k], Q = FABRIKALAR[k]; if (!t.is) { const u = Q.urun[t.i % Q.urun.length]; if (t.butce >= Q.maliyet && this.raf[u] < DOLU) { t.butce -= Q.maliyet; t.is = { a: u, s: Q.sure, top: Q.sure }; } else if (t.butce >= Q.maliyet) t.i++; else if (!this._uyari[k]) this._bitti(k); } else if ((t.is.s -= dt) <= 0) { this.raf[t.is.a]++; this.cikan[k]++; t.i++; t.is = null; }
      /* kasaba ve asker de aynı raftan alır */ if ((t.h -= dt) <= 0) { t.h = Q.halk * (0.7 + Math.random() * 0.6); const u = Q.urun[Math.floor(Math.random() * Q.urun.length)]; if (this.raf[u] > 0) { this.raf[u]--; this.gelir += Q.satis; if (!this.raf[u]) this.c.hud.bildirim('RAF BOŞALDI', `Cephanelik'te ${URUN_AD[u]} kalmadı`, 'uyari', 4600, 'raf'); } }
    }
    for (const k in this.T) this.S.calisiyor[k] = this.T[k].is ? 1 : 0; if ((this.gelirS -= dt) <= 0) { this.gelirS = 240; if (this.gelir > 0) { oyun.paraEkle(this.gelir, 'fabrika'); this.toplam += this.gelir; this.gelir = 0; } }
    if (this.S.nesne.visible && (this._ds = (this._ds ?? 0) - dt) <= 0) { this._ds = 0.55; for (const p of this.S.duman) if (this.c.oyuncu.konum.distanceToSquared(p) < 26000) this.c.patlama.toz(p.x, p.y, p.z, 1.3, 'beton', { sure: 4.2, hy: 1.6, hx: 0.6, t: 0.34 }); }
  }
  _bitti(k) { this._uyari[k] = true; this.c.hud.bildirim('ÜRETİM DURDU', `${FABRIKALAR[k].kisa}: bütçe bitti`, 'uyari', 5200, 'fab-' + k); }
  durumuVer() { return { t: Object.fromEntries(Object.entries(this.T).map(([k, t]) => [k, { b: t.butce, i: t.is }])), r: this.raf, s: this.sira, u: this.surekli, g: this.gelir, p: this.toplam, c: this.cikan }; }
  durumuYukle(d) { this.sifirla(); if (!d) return; for (const k in this.T) if (d.t?.[k]) { this.T[k].butce = d.t[k].b ?? 0; this.T[k].is = d.t[k].i ?? null; } Object.assign(this.raf, d.r); this.sira = (d.s ?? []).filter((q) => FUZE_SIRASI.includes(q.k)); this.surekli = { ...d.u }; this.gelir = d.g ?? 0; this.toplam = d.p ?? 0; Object.assign(this.cikan, d.c); }
}

/* ============================================================
   Itaat.js — SÖZÜN GEÇİYOR MU?

   İtibar düşünce emir de hafifler. Kırkın altında askerler homurdanır,
   bir kısmı yerinden kıpırdamaz; on beşin altında nöbeti bırakanlar
   olur; general Tufan'ın anahtarını çevirmez.
   Yanında savaştığın, rütbe verdiğin asker en son o kopar.
   ============================================================ */
import { kistir, rastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { degisik } from '../diyalog/Sohbet.js';
import { ITAATSIZ, ISTEKSIZ, TERK, NUK_RED } from '../diyalog/GeneralItibar.js';

export class Itaat {
  constructor(cephe) { this.c = cephe; this.t = 60; this._sar(); }
  get v() { return this.c.modAdi === 'cephe' ? this.c.itibar?.v ?? 50 : 100; }
  /** Bu askerin emri geri çevirme ihtimali. */
  red(a) { const v = this.v; if (v >= 40) return 0; const bag = kistir((a.sicil?.oldurme ?? 0) * 0.012 + ((a.moral ?? 1) - 1) * 0.3 + (a.rutbe ?? 0) * 0.03, -0.12, 0.3); return kistir((40 - v) / 62 - bag, 0.02, 0.72); }
  /** @returns {boolean} emri dinledi mi (dinlemediyse sözünü söyler) */
  dinler(a, sessiz = false) {
    if (!a?.canli) return true; const p = this.red(a); if (p <= 0) return true; if (Math.random() < p) { if (!sessiz) { this.c.hud.birlikSesi?.(a.ad, degisik('itaatsiz', ITAATSIZ)); ses.arayuz('hata'); } a._kus = this.c.zaman + rastgele(20, 50); return false; } if (!sessiz && Math.random() < 0.4) this.c.hud.birlikSesi?.(a.ad, degisik('isteksiz', ISTEKSIZ)); return true;
  }
  /** Tufan: generalin onayı gerekir. @returns {string|null} ret sözü */
  tufan() { if (this.v >= 24) return null; const m = degisik('nukred', NUK_RED); this.c.hud.altyazi(`GENERAL: ${m}`, 5600); ses.arayuz('hata'); return 'General emri reddetti. İtibarın bu kadar düşükken anahtarı çevirmiyor.'; }
  _sar() {
    const c = this.c, b = c.birlik, self = this; const ordu = c.ordu; if (ordu && !ordu._itaat) { ordu._itaat = true; const f = ordu.emir.bind(ordu); ordu.emir = (L, tur, t = {}) => { if (self.v >= 40 || tur === 'ateskes' || tur === 'serbestates') return f(L, tur, t); const K = [], R = []; for (const a of L) (self.dinler(a, true) ? K : R).push(a); if (R.length) { c.hud.birlikSesi?.(R[0].ad, degisik('itaatsiz', ITAATSIZ)); c.hud.bildirim(K.length ? `${R.length} ASKER DİNLEMEDİ` : 'KİMSE KIPIRDAMADI', 'İtibarın düştükçe emrin hafifliyor', 'uyari', 4200, 'itaat'); } return K.length ? f(K, tur, t) : { uyeler: [], red: true }; }; }
    const N = c.nukleer; if (N && !N._itaat) { N._itaat = true; const g = N.ates.bind(N); N.ates = (...a) => this.tufan() ?? g(...a); } void b;
  }
  guncelle(dt) {
    if (this.v >= 15 || this.c.modAdi !== 'cephe' || (this.t -= dt) > 0) return; this.t = rastgele(110, 200); const L = (this.c.birlik?.askerler ?? []).filter((a) => a.canli && a.sahadaMi && a.durumKodu === 'gorevde' && !a._selamKalici && a !== this.c.filo.binili?.koltuk.surucu); if (L.length < 3) return; const a = rastgeleSec(L); if (Math.random() > this.red(a) + 0.2) return;
    this.c.hud.birlikSesi?.(a.ad, degisik('terk', TERK)); this.c.hud.bildirim('NÖBETİ BIRAKTI', `${a.ad} sığınağa yürüyor`, 'uyari', 4800, 'itaat'); this.c.birlik.emirVer(a, 'siginak', this.c._enYakinSiginak?.(a.konum) ?? null); a._kus = this.c.zaman + 120; a.moral = kistir((a.moral ?? 1) - 0.1, 0.3, 1.5);
  }
}

/* ============================================================
   UlkeFilosu.js — KOMŞU ÜLKENİN GERÇEK ARAÇ PARKI

   Düşman aracı yoktan var olmaz. Her biri kendi ülkesinde, parkında
   durur; baskına oradan çıkar, dönünce oraya çeker. Vurulan ya da
   çalınan aracın yeri boş kalır; fabrika ayaktaysa zamanla yenisi
   gelir. Park boşken yakalanan araca binilir, artık bizimdir.
   ============================================================ */
import { rastgele } from '../core/Utils.js';

export class UlkeFilosu {
  /** @param {{taraf:string, yerler:{tip,x,z,yaw}[], ekle:object, uretim:()=>boolean, sure?:number}} o */
  constructor(filo, o) { this.F = filo; this.c = filo.c; this.o = o; this.Y = o.yerler.map((y) => ({ ...y, a: null, t: 0 })); this.b = 0; }
  sifirla() { for (const y of this.Y) { y.a = null; y.t = 0; } this.b = 1; }
  _kur(y) { const a = this.F.ekle(y.tip, { volk: true, x: y.x, z: y.z, yaw: y.yaw, no: String(40 + this.Y.indexOf(y)), renk: 0x4a5256, ulke: this.o.taraf, ...(this.o.ekle ?? {}), ...(this.o.boya?.(y, this.Y.indexOf(y)) ?? {}) }); a.ulke = this.o.taraf; a.ulkeYeri = y; a.mermi = 999; a.kuleYaw = 0; y.a = a; return a; }
  /** Aracın sahibi değişti ya da yok oldu: yeri boşalır. */
  birak(a) { const y = a.ulkeYeri; if (y?.a === a) { y.a = null; y.t = rastgele(150, 260) * (this.o.sure ?? 1); } a.ulkeYeri = null; }
  guncelle(dt, hizli = false) {
    if ((this.b -= dt) > 0) return; this.b = hizli || this.ilk > 0 ? 0.05 : 0.7; if (this.ilk === undefined) this.ilk = this.Y.length; const u = this.F;
    for (const y of this.Y) { if (y.a && (!y.a.canli || y.a.yok || !y.a.volk || y.a.ters)) this.birak(y.a); if (y.a) continue; if (y.t > 0) { if (this.o.uretim?.() !== false) y.t -= this.b + 0.02; continue; } if (!this.ilk && u.uzaklik(y) < 210) continue; if (u.liste.some((q) => !q.yok && Math.hypot(q.p.x - y.x, q.p.z - y.z) < 3.4)) { y.t = 20; continue; } this._kur(y); if (this.ilk) this.ilk--; return; } this.ilk = 0;
  }
  /** Parkta duran, sürücüsüz, sağlam araç. */
  al(tip) { const y = this.Y.find((q) => q.tip === tip && q.a?.canli && q.a.volk && !q.a.ters && !q.a.koltuk.surucu && !q.a.gorev && this.F.binili !== q.a && Math.hypot(q.a.p.x - q.x, q.a.p.z - q.z) < 7 && !this.F.kapilar.mesgul?.(q.a)); if (!y) return null; const a = y.a; a.koltuk.surucu = 'npc'; a.kum.el = true; a.durus = 0; a.can = Math.max(a.can, a.enCan * 0.8); return a; }
  say(tip) { return this.Y.filter((q) => q.tip === tip && q.a?.canli && !q.a.koltuk.surucu).length; }
  /** Araç kendi yerine döner; varınca motoru susar, kapısı açık kalır. */
  don(a, bitti = null) {
    const y = a.ulkeYeri; if (!y) return false; a.hedefYaw = null; a.z = { ...(a.z ?? {}), hal: 'don', yuk: 0 }; const yerine = () => { if (!a.canli || a.yok || !a.volk) return; a.koltuk.surucu = null; a.gorev = null; a.kum.gaz = a.kum.don = 0; a.kum.el = true; if (this.F.uzaklik(a.p) > 70 && this.F.uzaklik(y) > 70) { a.p.x = y.x; a.p.z = y.z; a.yaw = a.dorseYaw = y.yaw; a.v = 0; a._zemin(1, true); } a.z = null; bitti?.(a); };
    this.F.git(a, y.x + Math.sin(y.yaw) * 7, y.z + Math.cos(y.yaw) * 7, { hiz: 0.95, yakin: 6, bitti: yerine }); return true;
  }
}

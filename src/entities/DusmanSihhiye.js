/* ============================================================
   DusmanSihhiye.js — KARŞI TARAFIN YARALILARI

   Vurulan düşman her zaman ölmez: bir kısmı yere düşer, kıvranır.
   Yakındaki arkadaşı ateşin durulduğu bir anda koşar, diz çöker,
   sarar; adam zayıf canla yeniden kalkar. Kimse yetişemezse kan
   kaybından ölür. Yerdekine yeniden ateş edilirse kalkamaz.
   ============================================================ */
import { rastgele, rastgeleSec } from '../core/Utils.js';

const SAR = 4.2, UZAK = 30;
export class DusmanSihhiye {
  constructor(cephe) { this.c = cephe; this.t = 0; }
  get yaralilar() { return this.c.dalgalar.dusmanlar.filter((d) => d.yaraliD); }
  /** Mermi yerdeki yaralıya denk geldi mi? */
  mermi(p, yon, u) {
    for (const d of this.c.dalgalar.dusmanlar) { if (!d.yaraliD) continue; const x = d.konum.x - p.x, y = d.konum.y + 0.3 - p.y, z = d.konum.z - p.z, k = x * yon.x + y * yon.y + z * yon.z; if (k < 0 || k > u + 1.2) continue; const a = x - yon.x * k, b = y - yon.y * k, c = z - yon.z * k; if (Math.abs(b) < 0.42 && a * a + c * c < 0.62) return d; } return null;
  }
  guncelle(dt) {
    if ((this.t -= dt) > 0) return; this.t = 0.5; const L = this.c.dalgalar.dusmanlar; let Y = null; for (const d of L) if (d.yaraliD) (Y ??= []).push(d); if (!Y) return;
    for (const y of Y) {
      if (y._saranD && (!y._saranD.canli || y._saranD._kurtar !== y)) y._saranD = null; if (y._saranD || y.yaraliT < 2.5) continue;
      let en = null, eu = UZAK; for (const d of L) { if (!d.canli || d._kurtar || d.nobet || d.tur.intihar || d.donuk > 0 || d.bastirilma > 0.4 || d.can < d.enFazlaCan * 0.35 || d.taraf !== 'dusman') continue; const u = d.konum.distanceTo(y.konum); if (u < eu) { eu = u; en = d; } }
      if (en && Math.random() < 0.55) { en._kurtar = y; en._kurtarT = 0; en._kurtarS = 0; y._saranD = en; if (en.konum.distanceTo(this.c.oyuncu.konum) < 45) this.c.hud.altyazi?.(rastgeleSec(['Düşman yaralısına koşuyor!', 'Yaralılarını kaldırmaya çalışıyorlar!', 'Biri düşenin yanına gidiyor!']), 1900); }
    }
  }
}
/** Kurtarıcının her karesi. @returns {boolean} hâlâ bu işte mi */
export function kurtar(d, dt) {
  const y = d._kurtar; if (!y) return false; d._kurtarS += dt; if (!y.yaraliD || d.can < d.enFazlaCan * 0.3 || d.bastirilma > 0.85 || d._kurtarS > 22) { y._saranD = null; d._kurtar = null; return false; }
  const u = Math.hypot(d.konum.x - y.konum.x, d.konum.z - y.konum.z); if (u > 1.5) { d._kurtarT = 0; d.hedefNokta.copy(y.konum); return true; } d._kurtarT += dt; if (d._kurtarT > SAR) { y.ayagaKaldir(); y._saranD = null; d._kurtar = null; return false; } return true;
}
export const yaralanirMi = (d, bolge, kaynak) => d.taraf === 'dusman' && !d.tur.intihar && !d._kalkti && bolge !== 'kafa' && kaynak !== 'bicak' && Math.random() < (kaynak === 'patlama' || kaynak === 'hava' ? 0.16 : bolge === 'bacak' || bolge === 'kol' ? 0.62 : 0.36);
export const kanSuresi = () => rastgele(24, 44);

/* ============================================================
   Selamlik.js — PAŞA GEÇERKEN

   Boşta duran asker, komutan yanından geçerken selam durur.
   İtibar ne olursa olsun böyledir; az itibarda yalnız sesi soğuktur.
   Çatışmada, işi başındayken ve araçtayken selam durulmaz.
   ============================================================ */
import { rastgele, rastgeleSec } from '../core/Utils.js';

const SICAK = ['Paşam!', 'Hoş geldiniz paşam.', 'Paşam, emrinizdeyim.', 'Sağ olun paşam.', 'Nöbet tamam paşam.', 'Paşam, bölgede olağan dışı bir şey yok.', 'Günaydın paşam.', 'Kolay gelsin paşam.'], SOGUK = ['Paşam.', '…', 'Emredin.', 'Paşam. Nöbetteyim.'];

export class Selamlik {
  constructor(c) { this.c = c; this.t = 1; this.soz = 0; }
  _bos(a) { return a.canli && a.durumKodu === 'gorevde' && a.kok.visible && !a.arac && !a.hedefDusman && !a.sohbette && !a._selamAktif && !a._sm && !a.tulum && !a._yardim && !a.ceza && !a._ict && !a._durus && (a._yuruHiz ?? 0) < 0.25 && (a.comelme ?? 0) < 0.1 && !(a.taktik?.sonVurulma < 20); }
  guncelle(dt) {
    const c = this.c, o = c.oyuncu; this.soz -= dt; for (const a of this.L ?? []) if ((a._slT -= dt) <= 0) { if (a._selamAktif && !a._selamKalici && a._slK) a.selamiBoz(); a._slK = false; } if (this.L) this.L = this.L.filter((a) => a._slK);
    if ((this.t -= dt) > 0) return; this.t = 0.35; if (o.olu || o.arac?.binili || c.filo?.binili || c.pilot?.binili || c.online?.acik || c.dalgalar?.aktifDusmanlar?.length || c.isgal?.surer || c.siren?.acik) return; const z = c.zaman, f = o.ileriVektor; let n = 0;
    for (const a of c.birlik?.askerler ?? []) {
      const dx = a.konum.x - o.konum.x, dz = a.konum.z - o.konum.z, u = dx * dx + dz * dz; if (u > 36 || u < 0.6 || (a._slS ?? 0) > z || Math.abs(a.konum.y - o.konum.y) > 1.6 || !this._bos(a) || (dx * f.x + dz * f.z) / Math.sqrt(u) < 0.2) continue;
      a._slS = z + rastgele(70, 130); a._slT = rastgele(2.4, 3.6); a._slK = true; a.selamDur(false); (this.L ??= []).push(a); if (this.soz <= 0) { this.soz = rastgele(7, 16); c.hud.birlikSesi?.(a.ad, rastgeleSec((c.itibar?.v ?? 50) < 30 ? SOGUK : SICAK)); } if (++n >= 3) break;
    }
  }
}

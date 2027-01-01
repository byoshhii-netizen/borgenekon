/* ============================================================
   SakinHud.js — GEREKMEYEN YAZI EKRANDA DURMAZ

   Tuş ipuçları oyuna girince görünür, sonra kaybolur; can yaralıyken,
   cephane ateşte ve şarjörde, destek çubukları hazır olunca belirir.
   Tab ya da H basılıyken hepsi geri gelir. Ayarlar > Arayüz >
   "Ekran bilgisi" ile eski dolu hâline dönülür.
   ============================================================ */
import { ayarlar } from '../core/Settings.js';
import { MOBIL } from '../core/Donanim.js';

export class SakinHud {
  constructor(c) { this.c = c; this.t = { tus: 22, can: 8, silah: 8, destek: 10 }; this.s = {}; this.im = ''; }
  /** Oyuna yeniden girildi: ipuçları bir süre durur. */
  baslat() { this.t = { tus: 22, can: 8, silah: 8, destek: 10 }; }
  guncelle(dt) {
    const c = this.c, o = c.oyuncu, a = c.tecizhat?.aktif, B = document.body.classList, acik = !MOBIL && ayarlar.al('ekranBilgisi') !== 'tam'; if (!acik) { if (this.im) { B.remove('hs', 'hs-tus', 'hs-can', 'hs-silah', 'hs-destek'); this.im = ''; } return; } const T = this.t, s = this.s, bas = c.girdi.basili.has(ayarlar.al('gorevListesi')) || c.girdi.basili.has('Tab');
    for (const k in T) T[k] = Math.max(0, T[k] - dt); if (o.can !== s.can || (o.zirh ?? 0) !== s.zirh) T.can = 6; const m = a ? `${a.anahtar}|${a.sarjordaki}|${a.atisModu}` : ''; if (m !== s.m || a?.sarjorDegistiriyor) T.silah = 5; Object.assign(s, { can: o.can, zirh: o.zirh ?? 0, m }); if (bas) { T.can = T.silah = T.destek = Math.max(T.silah, 0.6); T.tus = Math.max(T.tus, 0.6); }
    const az = a?.tanim?.sarjor > 1 && a.sarjordaki <= a.tanim.sarjor * 0.25, h = [...document.querySelectorAll('.hava-sayac')].map((n) => n.classList.contains('hazir') ? 1 : 0).join(''); if (h !== s.h) { s.h = h; T.destek = 7; }
    const im = `${T.tus > 0 ? 1 : 0}${T.can > 0 || o.can < (o.enFazlaCan ?? 100) * 0.7 ? 1 : 0}${T.silah > 0 || az ? 1 : 0}${T.destek > 0 ? 1 : 0}`; if (im === this.im) return; this.im = im; B.add('hs'); B.toggle('hs-tus', im[0] === '1'); B.toggle('hs-can', im[1] === '1'); B.toggle('hs-silah', im[2] === '1'); B.toggle('hs-destek', im[3] === '1');
  }
}

/* ============================================================
   ElBombasi.js — bizim askerin el bombası

   Siperin ardına saklanan ya da toplu duran düşmana atılır.
   Kavisle gider, bir kez seker, iki buçuk saniyede patlar.
   Yakınında dost ya da vatandaş varsa hiç atılmaz.
   ============================================================ */
import * as THREE from 'three';
import { rastgele, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { patlayiciGovde } from '../weapons/PatlayiciModel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = 5.5, YC = 9.8, A = V(), B = V();

export class ElBombalari {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.L = []; this.bekle = 6; }
  sifirla() { for (const b of this.L) b.n.visible = false; this.L.length = 0; this.bekle = 6; }

  /** Atılabilir mi? Atılırsa true. */
  dene(a, h) {
    if (this.bekle > 0 || this.L.length >= 3) return false; const c = this.c, k = h.konum, u = a.konum.distanceTo(k); if (u < 12 || u > 32) return false;
    let toplu = 0; for (const d of c.dalgalar.aktifDusmanlar) if (d.konum.distanceToSquared(k) < 30) toplu++;
    if (toplu < 2 && !((h.comelme ?? 0) > 0.5 || h.durum === 'siperde')) return false;
    if (c.oyuncu.konum.distanceTo(k) < R + 5) return false; for (const s of c.birlik.askerler) if (s.canli && s.konum.distanceToSquared(k) < (R + 3) ** 2) return false; for (const s of c.halk?.siviller ?? []) if (s.konum && s.konum.distanceToSquared(k) < 200) return false;
    this.at(a.konum.clone().setY(a.konum.y + 1.75), k.clone().add(V(isaretliRastgele(1.3), 0, isaretliRastgele(1.3)))); this.bekle = rastgele(9, 16); return true;
  }
  /** dusman: karşı tarafın attığı; bize ve askerimize zarar verir. */
  at(p, h, dusman = false) {
    const T = 0.8 + p.distanceTo(h) * 0.035, v = V((h.x - p.x) / T, (h.y - p.y) / T + YC * T / 2, (h.z - p.z) / T); let n = (this._n ??= []).find((q) => !q.visible);
    if (!n) { n = patlayiciGovde('elbombasi').g; n.traverse((q) => { q.raycast = () => {}; }); this.D.kok.add(n); this._n.push(n); }
    n.visible = true; n.position.copy(p); this.L.push({ p, v, n, t: 0, dusman, d: rastgele(6, 11) }); ses.savur?.('yumruk', p); if (dusman) { const u = this.c.oyuncu.konum.distanceTo(h); if (u < 9) this.c.hud.bildirim('EL BOMBASI', 'Kaç!', 'tehlike', 1800, 'bomba'); }
  }
  guncelle(dt) {
    this.bekle -= dt;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const b = this.L[i]; b.t += dt; b.v.y -= YC * dt; b.p.addScaledVector(b.v, dt); const y = this.D.zemin(b.p.x, b.p.y + 0.4, b.p.z) + 0.05; if (b.p.y < y) { b.p.y = y; b.v.y = Math.abs(b.v.y) * 0.28; b.v.x *= 0.4; b.v.z *= 0.4; }
      b.n.position.copy(b.p); b.n.rotation.x += b.d * dt; if (b.v.x * b.v.x + b.v.z * b.v.z < 0.3) b.d *= 0.9; if (b.t < (b.dusman ? 3.1 : 2.5)) continue; b.n.visible = false; this.L.splice(i, 1); const c = this.c; c.havaDestegi._patlamaEfekti(b.p, R, { zemin: 'toprak' }); ses.patlama?.(b.p, 0.7);
      if (b.dusman) { const o = c.oyuncu, m = o.konum.distanceTo(b.p); if (m < R + 1.5) { A.copy(b.p).y += 0.3; B.copy(o.konum).y += 0.8; o.hasarAl((this.D.gorusAcikMi(A, B) ? 78 : 14) * (1 - m / (R + 1.6)), b.p.clone(), 'patlama'); } for (const a of c.birlik.askerler) if (a.canli && a.durumKodu === 'gorevde') { const w = a.konum.distanceTo(b.p); if (w < R) a._vuran?.(70 * (1 - w / R) * (a.korunuyor ? 0.4 : 1), b.p, 'patlama'); } if (m < 40) o.sarsintiEkle(0.9 * (1 - m / 40)); continue; }
      for (const q of c.dalgalar.alanHasari(b.p, R, 95, {})) if (q.sonuc?.oldurdu) c.dalgalar.oldurmeKaydet(q.dusman); const u = c.oyuncu.konum.distanceTo(b.p); if (u < 40) c.oyuncu.sarsintiEkle(0.5 * (1 - u / 40));
    }
  }
}

/* ============================================================
   Algi.js — DÜŞMAN NEYİ BİLİR?

   Düşman komutanın yerini kendiliğinden bilmez. Bilmesi için:
     görmesi    önünde, menzilinde ve arada engel yokken. Uzakta,
                gecede, siste, çömelmişken geç; yakında, koşarken,
                namlu ağzı parlarken hemen.
     duyması    susturucusuz atış, koşan postal, motor. Yeri
                yaklaşık kestirir, gidip bakar.
     haber      gören biri yanındakilere bağırır.
   Gözden kaybedince son gördüğü yeri arar, bulamazsa işine döner.

   Her düşmanda d._alg: f fark etme (1 = gördü), yer son bilinen
   yer, t kaç saniye önce, g şu anda görüyor.
   ============================================================ */
import * as THREE from 'three';
import { HILE } from '../core/HileDurumu.js';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), G = V(), H = V(), OMUR = 30;

export class Algi {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.im = 1; this.parlama = -9; this.son = { yer: V(), t: 999 }; this._ad = this._pay = 0; }

  get gizli() { const o = this.c.oyuncu; return o.olu || o.siginakta || HILE.gorunmez || this.c.surgun?.hal === 'esir' || this.c.surgun?.mesgul || this.c.uyuyor || o.can <= 0; }
  /** Oyuncu ne kadar göze çarpıyor? 1 = gündüz, açıkta, yürüyor. */
  _imza() {
    const c = this.c, o = c.oyuncu, Z = this.D.zaman, ha = Z?.aktifHava ?? {}, gece = Z?.geceOrani ?? 0, ar = c.filo?.binili; let k = 1 - 0.58 * gece - 0.3 * Math.min(1, ha.yagmur ?? 0) - 0.42 * kistir(((ha.sisCarpan ?? 1) - 1) / 3.4, 0, 1);
    if (ar) k *= ar.T.tur === 'tank' ? 2.2 : 1.7; else { k *= 1 - 0.34 * (o.egilmeOrani ?? 0); k *= 1 - 0.36 * (o.yatmaOrani ?? 0); const h = o.yatayHiz ?? 0; k *= h > 4.6 ? 1.3 : h > 0.6 ? 1 : 0.74; } if (c.zaman - this.parlama < 1.4) k *= 1.5 + gece * 0.9; if (c.tecizhat?.fenerAcik) k *= 1 + gece * 0.9; return kistir(k, 0.13, 2.4);
  }
  _menzil(d) { return Math.min(d.tur.silah === 'nisanci' ? 175 : 112, d.tur.menzil * 1.3) * this.im; }

  /**
   * Bir düşmanın oyuncu hakkında bildiği.
   * @returns {0|1|2} 0 haberi yok, 1 son bildiği yer var, 2 görüyor
   */
  bak(d, dt) {
    const a = d._alg ??= { f: 0, yer: null, t: 99, s: Math.random() * 0.25, u: 0, g: false, ara: 0 }, o = this.c.oyuncu; a.t += dt; a.u += dt; if (this.gizli) { a.f = 0; a.g = false; a.yer = null; return 0; }
    if ((a.s -= dt) <= 0) {
      const ge = Math.min(0.6, a.u); a.u = 0; a.s = rastgele(0.16, 0.26); const dx = o.konum.x - d.konum.x, dz = o.konum.z - d.konum.z, m = Math.hypot(dx, dz), M = this._menzil(d); let k = 0;
      if (m < M && Math.abs(o.konum.y - d.konum.y) < 40) { const on = (Math.sin(d.yaw) * dx + Math.cos(d.yaw) * dz) / (m || 1); k = m < 2.6 ? 1.4 : on > 0.5 ? 1 : a.f >= 1 && on > -0.2 ? 1 : on > 0.05 && m < 45 ? 0.45 : on > -0.25 && m < 14 ? 0.25 : 0; if (k) { G.copy(d.konum).y += 1.55 * (d.boyCarpan ?? 1); H.copy(o.konum).y += (o.gozYuksekligi ?? 1.62) * 0.85; if (!this.D.gorusAcikMi(G, H)) k = 0; } }
      if (k) a.f = Math.min(1.7, a.f + ge * k * (0.4 + 3.1 * (1 - m / M) ** 1.3) * (a.yer ? 1.8 : 1)); else a.f = Math.max(0, a.f - ge * 0.5); a.g = k > 0 && a.f >= 1;
      if (a.g) { (a.yer ??= V()).copy(o.konum); a.t = 0; a.ara = 0; a.gor = (a.gor ?? 0) + ge; this.son.yer.copy(o.konum); this.son.t = 0; } else a.gor = 0;
    }
    if (a.g) return 2; if (!a.yer) return 0; if (a.t > OMUR) { a.yer = null; return 0; }
    /* son bilinen yere vardı, kimse yok: çevreye birkaç kez bakar, vazgeçer */
    const u = Math.hypot(a.yer.x - d.konum.x, a.yer.z - d.konum.z); if (u < 5.5) { if (++a.ara > 3) { a.yer = null; return 0; } const w = Math.random() * 6.28, r = rastgele(8, 16); a.yer.x += Math.cos(w) * r; a.yer.z += Math.sin(w) * r; a.yer.y = this.D.yukseklik(a.yer.x, a.yer.z); a.t += 3; } return 1;
  }
  /** Ses: R içinde duyan herkes kaynağı yaklaşık bilir. */
  ses(p, R, { silah = false } = {}) {
    if (this.gizli) return; for (const d of this.c.dalgalar.aktifDusmanlar) { if (!d.canli) continue; const m = d.konum.distanceTo(p); if (m > R) continue; const a = d._alg ??= { f: 0, yer: null, t: 99, s: 0, u: 0, g: false, ara: 0 }; if (a.g) continue; const h = 1.5 + m * (silah ? 0.10 : 0.16);
      if (d.nobet) { if (silah && m < Math.min(R * 0.42, d.nobet.gorus * 1.5)) d.alarmVer(); else { d.hedefYaw = Math.atan2(p.x - d.konum.x, p.z - d.konum.z); d.nobet.dur = Math.max(d.nobet.dur, 2.5); if (silah) d.nobet.fark = Math.max(d.nobet.fark, 0.3); continue; } }
      (a.yer ??= V()).set(p.x + isaretliRastgele(h), p.y, p.z + isaretliRastgele(h)); a.t = 0; a.ara = 0; a.f = Math.max(a.f, silah ? 0.45 : 0.3); }
  }
  /** Oyuncu ateş etti. */
  ates(sessiz) { this.parlama = sessiz ? this.parlama : this.c.zaman; const n = this.c.zaman; if (n - (this._sa ?? -9) < 0.35) return; this._sa = n; this.ses(this.c.oyuncu.konum, sessiz ? 26 : 165, { silah: true }); }
  /** Oyuncunun mermisi değdi ya da yanından geçti: geldiği yönü anlar. */
  vuruldu(d) { const o = this.c.oyuncu.konum, a = d._alg ??= { f: 0, yer: null, t: 99, s: 0, u: 0, g: false, ara: 0 }; if (a.g || this.gizli) return; const h = 1 + d.konum.distanceTo(o) * 0.14; (a.yer ??= V()).set(o.x + isaretliRastgele(h), o.y, o.z + isaretliRastgele(h)); a.t = 0; a.ara = 0; a.f = Math.max(a.f, 0.65); }

  /** Biri son `sn` saniyede gördü mü? */
  bilinen(sn = 20) { return this.son.t < sn && !this.gizli; }
  /** Tank, helikopter gibi tek tek bakmayanlar için: gözü değiyor mu? */
  gorur(p, menzil) { if (this.gizli) return false; const o = this.c.oyuncu.konum, m = p.distanceTo(o); if (m > menzil * Math.min(1.25, 0.25 + this.im * 0.75)) return false; G.copy(p); H.copy(o).y += 1.3; if (m > 9 && !this.D.gorusAcikMi(G, H)) return false; this.son.yer.copy(o); this.son.t = Math.min(this.son.t, 2); return true; }

  guncelle(dt) {
    this.son.t += dt; const c = this.c, o = c.oyuncu; if ((this._ad -= dt) <= 0) {
      this._ad = 0.45; this.im = this._imza(); const ar = c.filo?.binili, h = o.yatayHiz ?? 0; if (ar) { if (ar.motorAcik !== false) this.ses(o.konum, (ar.T.tur === 'tank' ? 85 : 48) + Math.abs(ar.v) * 1.6); } else if (!c.pilot?.binili && o.yerde && h > 0.6) this.ses(o.konum, (o.yatmaOrani > 0.5 ? 1.5 : o.egilmeOrani > 0.5 ? 2.6 : h > 4.6 ? 15 : 6));
    }
    if ((this._pay -= dt) <= 0) { this._pay = 0.8; const L = c.dalgalar.aktifDusmanlar; for (const d of L) { const a = d._alg; if (!d.canli || !a?.g || (a.gor ?? 0) < 1.1) continue; const uz = a.gor > 5 ? 70 : 28; for (const q of L) { if (q === d || !q.canli || q.nobet) continue; const b = q._alg; if (!b || b.g || (b.yer && b.t < 4) || q.konum.distanceToSquared(d.konum) > uz * uz) continue; (b.yer ??= V()).set(a.yer.x + isaretliRastgele(4), a.yer.y, a.yer.z + isaretliRastgele(4)); b.t = 1; b.ara = 0; b.f = Math.max(b.f, 0.4); } } }
  }
  sifirla() { this.son.t = 999; this.parlama = -9; }
}

/** Görmediği komutanın yerine geçen hedef: son bilinen yer ya da boşluk. */
export function hayal(d, yer) {
  const h = d._hayal ??= { hayal: true, konum: V(), gozYuksekligi: 1.4, yatayHiz: 0, egilmeOrani: 0, yatmaOrani: 0, can: 1, olu: false, bakis: null, hasarAl() {} };
  h.bos = !yer; if (yer) h.konum.copy(yer); else h.konum.set(d.konum.x + Math.sin(d.yaw) * 220, d.konum.y, d.konum.z + Math.cos(d.yaw) * 220); return h;
}

/* ============================================================
   SilahHissi.js — SİLAHIN KÜTLESİ

   Silah ekrana yapışık değildir: yaylarla elde durur. Bakış dönünce
   namlu geride kalır, sonra yetişip hafifçe geçer. Ağır silah geç
   döner. Atışta omuza vurur, namlu sıçrar, her seferinde biraz
   başka yere oturur. Adım sayacı gövdeyle ortaktır (GovdeHissi).
   ============================================================ */
import { kistir } from '../core/Utils.js';
import { Yay, gezinti } from '../entities/GovdeHissi.js';

const AGIR = { tabanca: 0.62, hafif: 0.82, bicak: 0.55, keskin: 1.3, makineli: 1.45, roket: 1.5, pompali: 1.05 };
export class SilahHissi {
  constructor(silah) { const s = silah.tanim.sinif ?? '', h = silah.tanim.hareketCarpan ?? 1; this.s = silah; this.m = AGIR[Object.keys(AGIR).find((k) => s.includes(k))] ?? 1; this.m = kistir(this.m + (1 - h) * 1.6, 0.55, 1.8); const w = 1 / Math.sqrt(this.m); this.dx = new Yay(13.5 * w, 0.52); this.dy = new Yay(13.5 * w, 0.55); this.ix = new Yay(10 * w, 0.6); this.iy = new Yay(11 * w, 0.5); this.iz = new Yay(10 * w, 0.65); this.gz = new Yay(27, 0.62); this.gp = new Yay(23, 0.46); this.gw = new Yay(19, 0.5); this.gr = new Yay(17, 0.42); this.once = null; }
  al(t) { const q = this.once; if (q) { t.position.copy(q.p); t.rotation.copy(q.r); this.once = null; } }
  /** Atış itişi; tepe noktası eski ölçüyle aynı kalır, gidişi hızlı dönüşü ağırdır. */
  atis(kick, nisan) { const a = 1 - nisan * 0.34; this.gz.it(kick * 62 * a); this.gp.it(kick * 92 * a * (1 - nisan * 0.35) * (0.85 + Math.random() * 0.3)); this.gw.it(kick * 30 * a * (Math.random() * 2 - 1)); this.gr.it(kick * 34 * a * (Math.random() * 2 - 1)); }
  yaz(t, dt, b, nisan) {
    const G = b.govde, n = 1 - nisan * 0.80, D = Math.max(dt, 0.004), vx = kistir(b.fareDx * 0.0022 / D, -9, 9), vy = kistir(b.fareDy * 0.0022 / D, -9, 9); this.once = { p: t.position.clone(), r: t.rotation.clone() };
    const sx = this.dx.adim(dt, kistir(vx * 0.0125 * this.m, -0.085, 0.085)), sy = this.dy.adim(dt, kistir(vy * 0.0115 * this.m, -0.07, 0.07)), ix = this.ix.adim(dt, kistir(-(G?.yanI ?? 0) * 0.00085 * this.m, -0.022, 0.022)), iz = this.iz.adim(dt, kistir((G?.ileriI ?? 0) * 0.0009 * this.m, -0.024, 0.024)), iy = this.iy.adim(dt, kistir(-(b.havada ? b.dikeyHiz : 0) * 0.0085, -0.05, 0.06) + (G?.cok.x ?? 0) * 0.25);
    const g = Math.min(1, G?.guc ?? 0), k = Math.max(0, (G?.guc ?? 0) - 1), f = (G?.f ?? 0) - 0.35, z = b.zaman, kos = 1 - Math.min(1, this.s._kosuOran ?? 0), bx = Math.sin(f) * (0.0085 * g + 0.006 * k) * n * kos, by = -Math.cos(2 * f) * (0.0055 * g + 0.004 * k) * n * kos, yor = 1 + (G?.yorgun ?? 0) * 1.5, nt = b.nefesTutuyor ? 0.15 : 1, dx = gezinti(z * 0.9, 3) * 0.0030 * yor * n * nt, dy = (gezinti(z * 0.8, 7) * 0.0022 + Math.sin(z * 1.5) * 0.0021) * yor * n * nt;
    const gz = this.gz.adim(dt), gp = this.gp.adim(dt), gw = this.gw.adim(dt), gr = this.gr.adim(dt), ge = Math.sin(Math.PI * kistir(nisan, 0, 1)), P = t.position, R = t.rotation;
    P.x += (-sx * 0.24 + ix) * n + bx + dx - ge * 0.004; P.y += (sy * 0.20) * n + iy * n + by + dy - ge * 0.010 + gz * 0.10; P.z += iz * n + gz;
    R.y += sx * 0.95 * n + bx * 0.9 + dx * 1.2 + gw; R.x += sy * 0.85 * n + by * 1.1 + dy * 1.3 + gp - iy * 0.5 * n; R.z += (-sx * 1.05 - ix * 2.2) * n + Math.sin(f) * 0.010 * g * n * kos + ge * 0.035 + gr;
  }
  sifirla() { for (const y of [this.dx, this.dy, this.ix, this.iy, this.iz, this.gz, this.gp, this.gw, this.gr]) y.sifir(); }
}

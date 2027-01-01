/* ============================================================
   GovdeHissi.js — GÖVDENİN AĞIRLIĞI

   Oyuncunun kamerası bir gövdenin üstündedir. Tek bir adım sayacı
   vardır, kat edilen yolla ilerler: kamera, silah ve ayak sesi aynı
   adımda buluşur. Yere inince dizler çöker, koşu hızını birkaç
   adımda bulur, yorulunca nefes açılır ve namlu gezinir.
   ============================================================ */
import { kistir, yaklas } from '../core/Utils.js';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';

const PI = Math.PI;
/** Kütleli yay: w köşe hızı, s sönüm oranı. Büyük karelerde bölünür, patlamaz. */
export class Yay { constructor(w = 16, s = 0.6) { this.w = w; this.s = s; this.x = 0; this.v = 0; } it(v) { this.v += v; } adim(dt, hedef = 0) { let n = Math.max(1, Math.ceil(dt / 0.008)); const h = Math.min(dt, 0.1) / n; while (n--) { this.v += (this.w * this.w * (hedef - this.x) - 2 * this.s * this.w * this.v) * h; this.x += this.v * h; } return this.x; } sifir() { this.x = this.v = 0; } }
/** Üst üste binen üç yavaş dalga: hiç aynı yere dönmeyen el gezinmesi. */
export const gezinti = (t, k) => Math.sin(t * 0.71 + k * 1.7) * 0.5 + Math.sin(t * 1.33 + k * 4.1) * 0.32 + Math.sin(t * 2.47 + k * 2.3) * 0.18;

export class GovdeHissi {
  constructor(o) { this.o = o; this.f = 0; this.guc = 0; this.yorgun = 0; this.cok = new Yay(11, 0.55); this.egim = new Yay(13, 0.6); this.yan = new Yay(9, 0.75); this.vur = new Yay(30, 0.5); this.kosuH = 0; this.kalici = 0; this.dusus = 0; this.ix = this.iz = 0; this.nefesF = 0; }
  sifirla() { for (const y of [this.cok, this.egim, this.yan, this.vur]) y.sifir(); this.guc = this.kosuH = this.kalici = 0; this.yorgun = 0; }
  /** Koşu birden değil, üç dört adımda açılır. @returns hedef hız */
  hiz(temel, yuru, dt) { const o = this.o; this.kosuH = o.kosuyor ? Math.min(1, this.kosuH + dt / 0.85) : Math.max(0, this.kosuH - dt / 0.28); return o.kosuyor ? yuru + (temel * (1 - this.yorgun * 0.13) - yuru) * (1 - (1 - this.kosuH) ** 2) : temel; }
  /** İvme: kalkarken yumuşak, dururken bir adım sürüklenir, havada neredeyse yok. */
  ivme(duruyor) { const o = this.o; return !o.yerde ? 1.6 : duruyor ? 9.5 : o.kosuyor ? 6.5 : 8.5; }
  /** Hareketten sonra: yol sayılır, ayak basar. */
  adimla(dt) {
    const o = this.o, v = o.yatayHiz, yerde = o.yerde || (o._yerdeHosgoru ?? 0) > 0.1; this.guc = yaklas(this.guc, yerde ? kistir(v / 3.9, 0, 1.75) : 0, yerde ? 9 : 5, dt); if (o.kosuyor && v > 4.5) this.yorgun = Math.min(1, this.yorgun + dt / 26); else this.yorgun = Math.max(0, this.yorgun - dt / (v < 0.5 ? 9 : 15));
    if (yerde && v > 0.35) { const boy = (0.75 + v * 0.17) * (o.yatiyor ? 0.72 : o.egilmekIstiyor ? 0.85 : 1), e = Math.floor(this.f / PI); this.f += v * dt / boy * PI; if (Math.floor(this.f / PI) !== e) ses.adim(o.kosuyor, o.kameraKonumu); } else if (v < 0.35) { /* ayaklar yan yana gelir */ const h = Math.round(this.f / PI) * PI; this.f = yaklas(this.f, h, 6, dt); }
    /* derin soluk */ if (this.yorgun > 0.55 && (this.nefesF -= dt) <= 0) { this.nefesF = 2.6 - this.yorgun; ses.nefes?.(o.kameraKonumu); }
    /* ivmelenince gövde geride kalır */ const c = Math.cos(o.bakis.yaw), s = Math.sin(o.bakis.yaw), ax = (o.hiz.x - this.ix) / Math.max(dt, 0.004), az = (o.hiz.z - this.iz) / Math.max(dt, 0.004); this.ix = o.hiz.x; this.iz = o.hiz.z; this.ileriI = kistir(-(ax * s + az * c), -30, 30); this.yanI = kistir(ax * c - az * s, -30, 30);
  }
  /** v: çarpma hızı (m/sn). */
  indi(v) { const k = kistir((v - 2.4) / 9, 0, 1); if (k <= 0) return; this.cok.it(-1.15 * k - 0.15); this.egim.it(-0.55 * k); ses.adim(true, this.o.kameraKonumu); const o = this.o; if (k > 0.45) { o.hiz.x *= 1 - k * 0.5; o.hiz.z *= 1 - k * 0.5; this.kosuH *= 0.3; } }
  /** Atış: omuz yenir, bir parça yukarı kalır; gerisini oyuncu indirir. */
  atis(T, nisan) { const k = T.geriTepme.dikey, a = 1 - nisan * 0.3; this.kalici += k * 0.0115 * 0.24 * a; this.vur.it((Math.random() < 0.5 ? -1 : 1) * 0.055 * Math.min(1.6, k) * a); }
  /** @returns {{x,y,p,w,r}} kameraya eklenecekler: yan, yukarı, başını eğme, çevirme, yatma */
  kamera(dt, zaman, nisan) {
    const o = this.o, s = ayarlar.al('ekranSarsintisi') ?? 1, n = 1 - nisan * 0.8, g = this.guc, k = Math.max(0, g - 1), f = this.f, yat = o.yatmaOrani ?? 0, A = (0.016 * Math.min(1, g) + 0.040 * k) * n * s;
    /* topuk basınca düşer, parmak itince kalkar */ const y = -Math.cos(2 * f) * A - Math.cos(4 * f + 0.7) * A * 0.22, x = Math.sin(f) * (0.015 * Math.min(1, g) + 0.030 * k) * n * s, p = Math.sin(2 * f + 0.5) * (0.0016 * Math.min(1, g) + 0.0052 * k) * n * s, r = Math.sin(f + 0.25) * (0.0030 * Math.min(1, g) + 0.0095 * k + yat * 0.010 * Math.min(1, g)) * n * s;
    /* elin gezinmesi nişanı da gezdirir: nefes tut, çömel, yat */ const el = nisan * 0.00155 * (1 + this.yorgun * 2.4) * (1 - yat * 0.65) * (1 - (o.egilmeOrani ?? 0) * 0.38) * (o.nefesTutuyor ? 0.12 : 1) * (1 - Math.min(0.6, o.sakinlik ?? 0)) * (1 + Math.min(1, g) * 0.9), nf = Math.sin(zaman * (1.5 + this.yorgun * 1.6)) * 0.0011 * (1 + this.yorgun * 3) * (1 - nisan * 0.3) * (o.nefesTutuyor ? 0.1 : 1);
    const ka = this.kalici * Math.min(1, dt * 16); this.kalici -= ka; if (ka) o.bakis.pitch = Math.min(1.55, o.bakis.pitch + ka);
    return { x, y: y + this.cok.adim(dt), p: p + this.egim.adim(dt, kistir(-this.ileriI * 0.00035, -0.01, 0.01)) + gezinti(zaman, 1) * el + nf, w: gezinti(zaman, 5) * el, r: r + this.yan.adim(dt, kistir(-this.yanI * 0.0009, -0.02, 0.02)) * s + this.vur.adim(dt) * s };
  }
}

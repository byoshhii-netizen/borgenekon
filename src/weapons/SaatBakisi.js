/* ============================================================
   SaatBakisi.js — KOLUNU GETİRİP SAATE BAKMAK

   Alt panelinden seçilir. Sol kol aşağıdan kavisle gelir, bilek
   dönerken yumruk sıkılır; sağ el yeni geri çeker, kadran göze
   döner. Bir nefes durulur, camına iki kez dokunulur, kol çekilir.
   Kadran oyunun saatini gösterir (bkz. El.js kolSaati).
   Yürürken, otururken, araçta arkada da yapılır.
   ============================================================ */
import * as THREE from 'three';
import { elYap, elYonu } from './El.js';
import { ses } from '../core/Audio.js';
import { kistir } from '../core/Utils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const Q = (p, s) => new THREE.Quaternion().setFromEuler(elYonu(p, s));
/* anahtar kareler: [sn, konum, dönüş, dirsek] — sol kol */
const SOL = [
  [0.00, V(-0.40, -0.52, -0.16), Q([0.20, 0.55, -0.80], [-0.75, 0.55, 0.2]), V(-0.34, -0.92, 0.02)],
  [0.34, V(-0.11, -0.24, -0.35), Q([0.72, 0.52, -0.46], [-0.30, 0.62, -0.72]), V(-0.42, -0.62, -0.02)],
  [0.74, V(0.128, 0.022, -0.315), Q([0.93, 0.33, 0.14], [0.10, 0.12, -0.98]), V(-0.38, -0.20, -0.20)],
  [0.98, V(0.120, 0.004, -0.272), Q([0.95, 0.28, 0.16], [0.10, 0.05, -0.99]), V(-0.38, -0.21, -0.18)]
];
const SURE = 3.75, CIK = 3.10;
const A = V(0, 0, 0), B = V(0, 0, 0), D = V(0, 0, 0), QA = new THREE.Quaternion(), E = new THREE.Euler();

export class SaatBakisi {
  constructor(cephe) { this.c = cephe; this.t = -1; this.kok = new THREE.Group(); this.kok.name = 'saat-bakisi'; this.kok.visible = false; cephe.motor.silahSahnesi.add(this.kok); }
  get acik() { return this.t >= 0; }
  /** 0..1: dışarıdan görünen bedenin kolu (Pozlar.saatPozu). */
  get e() { return this.acik ? yum(0.05, 0.8, this.t) * (1 - yum(CIK, SURE - 0.05, this.t)) : 0; }
  basla() {
    const c = this.c; if (this.acik) return; if (!this.sol) { this.sol = elYap('sol'); this.sag = elYap('sag'); this.kok.add(this.sol.grup, this.sag.grup); }
    this.t = 0; this.vur = 0; c._telsizEldeAyarla('saat'); ses.savur?.(false); this.kok.visible = true;
  }
  birak() { if (!this.acik) return; this.t = -1; this.kok.visible = false; if (this.c._telsizElde === 'saat') this.c._telsizEldeAyarla(false); }
  guncelle(dt) {
    if (!this.acik) return; const c = this.c; if (c._telsizElde !== 'saat' || c.oyuncu.olu || c.uyuyor) { this.t = -1; this.kok.visible = false; if (c._telsizElde === 'saat') c._telsizEldeAyarla(false); return; }
    this.t += dt; const t = this.t; if (t >= SURE) { this.birak(); return; } this.kok.visible = !c.motor.silahGizle;
    /* --- sol kol: gelir, yerleşir, gider --- */ const g = 1 - yum(CIK, SURE, t), u = t < CIK ? t : SOL[2][0] * g; let i = 0; while (i < SOL.length - 2 && u > SOL[i + 1][0]) i++; const p = SOL[i], q = SOL[i + 1], k = kistir((u - p[0]) / (q[0] - p[0]), 0, 1), s = i === 0 ? k * k * (3 - 2 * k) * 0.35 + k * 0.65 : i === 1 ? k * (1.6 - 0.6 * k) : yum(0, 1, k); A.lerpVectors(p[1], q[1], Math.min(1, s)); QA.slerpQuaternions(p[2], q[2], Math.min(1, s)); D.lerpVectors(p[3], q[3], Math.min(1, s));
    const dur = yum(0.7, 1.1, t) * g, z = c.zaman, yur = c.oyuncu.yatayHiz > 0.5 ? Math.min(1, c.oyuncu.yatayHiz / 4) : 0; A.x += (Math.sin(z * 1.35) * 0.0016 + Math.sin(z * 7.4) * 0.006 * yur) * dur; A.y += (Math.sin(z * 2.2) * 0.0020 + Math.abs(Math.cos(z * 7.4)) * 0.006 * yur) * dur;
    /* yerleşirken küçük bir esneme; dokununca kol azıcık iner */ const v1 = Math.exp(-((t - 1.98) ** 2) / 0.0016), v2 = Math.exp(-((t - 2.24) ** 2) / 0.0016); A.y += Math.sin((t - 0.74) * 17) * Math.exp(-Math.max(0, t - 0.74) * 6) * 0.007 * (t > 0.74 ? 1 : 0) - (v1 + v2) * 0.0035;
    const L = this.sol; L.grup.position.copy(A); L.grup.quaternion.copy(QA); /* bileği bir an daha çevirip kadranı ışığa tutar */ L.grup.rotateX(Math.sin(kistir((t - 1.15) / 1.6, 0, 1) * Math.PI) * -0.10); const yr = 0.35 + 0.62 * yum(0.25, 0.85, t) * g; L.kavra(yr, yr * 0.85); L.kolBagla(D);
    /* --- sağ el: yeni çeker, sonra cama iki kez dokunur --- */ const R = this.sag, g1 = yum(0.55, 0.92, t), cek = yum(0.94, 1.20, t), uz = yum(1.32, 1.72, t), dok = yum(1.62, 1.90, t), son = yum(2.42, 2.95, t); if (t < 0.5 || t > 3) { R.grup.visible = false; } else {
      R.grup.visible = true; const bx = -0.070, by = -0.062, bz = -0.200; A.set(0.34, -0.46, -0.20).lerp(B.set(bx + 0.030, by - 0.022, bz), g1); A.x -= cek * 0.036; A.y -= cek * 0.014 * (1 - uz); A.lerp(B.set(0.165, -0.150, -0.200), uz * (1 - dok)); if (dok > 0) A.lerp(B.set(0.084, -0.099, -0.208), dok); A.z -= (v1 + v2) * 0.012; A.lerp(B.set(0.36, -0.52, -0.16), son);
      QA.copy(this._q1 ??= Q([-0.80, 0.45, -0.38], [0.35, 0.30, 0.88])).slerp(this._q2 ??= Q([-0.62, 0.62, -0.48], [0.42, 0.72, 0.55]), Math.max(uz, son)); R.grup.position.copy(A); R.grup.quaternion.copy(QA); const kis = yum(0.85, 1.0, t) * (1 - uz); R.parmaklariAyarla(uz > 0.5 ? [0.16, 0.95, 1.05, 1.1] : [0.42 + kis * 0.28, 0.5 + kis * 0.3, 0.6 + kis * 0.3, 0.7 + kis * 0.2], uz > 0.5 ? 0.8 : 0.45 + kis * 0.4); R.kolBagla(D.set(0.42, -0.60, 0.02));
    }
    /* sesler: yen hışırtısı, camda iki tık */ const S = [[0.96, 'yen'], [1.98, 'tik'], [2.24, 'tik'], [CIK + 0.02, 'yen']]; while (this.vur < S.length && t >= S[this.vur][0]) { const a = S[this.vur++][1]; if (a === 'yen') ses.savur?.(false); else ses._kisa?.(null, 3400, 9, 0.018, 0.16, 1, 'bandpass'); }
    if (!this._yaz && t > 1.1) { this._yaz = true; c.hud.altyazi(c.dunya.zaman.saatMetni, 1900); } if (t < 1) this._yaz = false; void E;
  }
}

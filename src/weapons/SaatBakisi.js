/* ============================================================
   SaatBakisi.js — KOLUNU GETİRİP SAATE BAKMAK

   Alt panelinden seçilir. Sol kol aşağıdan kavisle gelir, bilek
   dönerken yumruk sıkılır, kadran göze döner. Kol kendiliğinden
   inmez: sol ya da sağ tık, tekerlek, silah tuşu ya da Alt'tan
   "Saatine bak" / "Normal" indirir.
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
const SURE = 3.75, CIK = 3.10, DUR = 2.90;   // DUR: kol burada bekler
const A = V(0, 0, 0), B = V(0, 0, 0), D = V(0, 0, 0), QA = new THREE.Quaternion(), E = new THREE.Euler();

export class SaatBakisi {
  constructor(cephe) { this.c = cephe; this.t = -1; this.kok = new THREE.Group(); this.kok.name = 'saat-bakisi'; this.kok.visible = false; cephe.motor.silahSahnesi.add(this.kok); }
  get acik() { return this.t >= 0; }
  /** 0..1: dışarıdan görünen bedenin kolu (Pozlar.saatPozu). */
  get e() { return this.acik ? yum(0.05, 0.8, this.t) * (1 - yum(CIK, SURE - 0.05, this.t)) : 0; }
  basla() {
    const c = this.c; if (this.acik) return; if (!this.sol) { this.sol = elYap('sol'); this.kok.add(this.sol.grup); }
    this.t = 0; this.vur = 0; this.iniyor = false; c._telsizEldeAyarla('saat'); ses.savur?.(false); this.kok.visible = true;
  }
  /** Kolu indirir. */
  indir() { if (!this.acik || this.iniyor) return; this.iniyor = true; if (this.t < CIK) this.t = this.t < 0.98 ? Math.max(CIK, SURE - this.t * 0.6) : CIK; }
  /** Saat gözün önündeyken tık ve tekerlek kolu indirir. true: girdi burada biter. */
  girdi(g) { if (!this.acik || this.iniyor || this.c._telsizElde !== 'saat') return false; if (!g.bubasildi.has('Mouse0') && !g.bubasildi.has('Mouse2') && !g.fare.tekerlek) return false; g.bubasildi.delete('Mouse0'); g.bubasildi.delete('Mouse2'); g.fare.tekerlek = 0; this.indir(); return true; }
  birak() { if (!this.acik) return; this.t = -1; this.kok.visible = false; if (this.c._telsizElde === 'saat') this.c._telsizEldeAyarla(false); }
  guncelle(dt) {
    if (!this.acik) return; const c = this.c; if (c._telsizElde !== 'saat' || c.oyuncu.olu || c.uyuyor || (c.filo.binili && !c.filo.sigara) || c.agir.basinda) { this.t = -1; this.kok.visible = false; if (c._telsizElde === 'saat') c._telsizEldeAyarla(false); return; }
    this.t += dt; if (!this.iniyor && this.t > DUR) this.t = DUR; const t = this.t; if (t >= SURE) { this.birak(); return; } this.kok.visible = !c.motor.silahGizle;
    /* --- sol kol: gelir, yerleşir, gider --- */ const g = 1 - yum(CIK, SURE, t), u = t < CIK ? t : SOL[3][0] * g; let i = 0; while (i < SOL.length - 2 && u > SOL[i + 1][0]) i++; const p = SOL[i], q = SOL[i + 1], k = kistir((u - p[0]) / (q[0] - p[0]), 0, 1), s = i === 0 ? k * k * (3 - 2 * k) * 0.35 + k * 0.65 : i === 1 ? k * (1.6 - 0.6 * k) : yum(0, 1, k); A.lerpVectors(p[1], q[1], Math.min(1, s)); QA.slerpQuaternions(p[2], q[2], Math.min(1, s)); D.lerpVectors(p[3], q[3], Math.min(1, s));
    const dur = yum(0.7, 1.1, t) * g, z = c.zaman, yur = c.oyuncu.yatayHiz > 0.5 ? Math.min(1, c.oyuncu.yatayHiz / 4) : 0; A.x += (Math.sin(z * 1.35) * 0.0016 + Math.sin(z * 7.4) * 0.006 * yur) * dur; A.y += (Math.sin(z * 2.2) * 0.0020 + Math.abs(Math.cos(z * 7.4)) * 0.006 * yur) * dur;
    /* yerleşirken küçük bir esneme */ A.y += Math.sin((t - 0.74) * 17) * Math.exp(-Math.max(0, t - 0.74) * 6) * 0.007 * (t > 0.74 ? 1 : 0);
    const L = this.sol; L.grup.position.copy(A); L.grup.quaternion.copy(QA); /* bileği bir an daha çevirip kadranı ışığa tutar */ L.grup.rotateX(Math.sin(kistir((t - 1.15) / 1.6, 0, 1) * Math.PI) * -0.10); const yr = 0.35 + 0.62 * yum(0.25, 0.85, t) * g; L.kavra(yr, yr * 0.85); L.kolBagla(D);
    /* sesler: yen hışırtısı, iniş */ const S = [0.60, CIK + 0.02]; while (this.vur < S.length && t >= S[this.vur]) { this.vur++; ses.savur?.(false); }
    if (!this._yaz && t > 1.1) { this._yaz = true; c.hud.altyazi(`${c.dunya.zaman.saatMetni}${this._ip ? '' : ' · Sol tık: kolunu indir'}`, this._ip ? 1900 : 3200); this._ip = true; } if (t < 1) this._yaz = false; void E;
  }
}

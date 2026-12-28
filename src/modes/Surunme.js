/* ============================================================
   Surunme.js — DEVRİLEN ARAÇTAN SÜRÜNEREK ÇIKMAK

   Araç ters dönünce kimse onu geri çevirmez. Baş aşağı kalan
   komutan kemerden kurtulur, camdan dışarı süzülür, iki eliyle
   toprağa tutuna tutuna aracın yanından uzaklaşır. Sonunda yüzüstü
   yatar durumdadır; ayağa kendisi kalkar.
   ============================================================ */
import * as THREE from 'three';
import { TutunanEller } from '../weapons/Tutunan.js';
import { ses } from '../core/Audio.js';
import { kistir } from '../core/Utils.js';

const V = () => new THREE.Vector3(), yum = (x) => x * x * (3 - 2 * x), SUZUL = 1.5, SURUN = 2.6, ADIM = 0.62, P = V(), O = V(), S = V(), U = V(), YUK = new THREE.Vector3(0, 1, 0);

export class Surunme {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.a = null; }
  get etkin() { return !!this.a; }
  basla(a, yer) {
    const c = this.c, o = c.oyuncu, kam = c.motor.kamera; this.eller ??= new TutunanEller(c.motor.sahne); this.a = a; this.t = 0; this.p0 = kam.position.clone(); this.q0 = kam.quaternion.clone(); this.p2 = yer.clone();
    const m = a.dunya(0, a.T.h * 0.4, 0, V()); this.yon = V().set(yer.x - m.x, 0, yer.z - m.z).normalize(); this.yan = V().set(-this.yon.z, 0, this.yon.x); this.p1 = V().copy(yer).addScaledVector(this.yon, -Math.min(1.5, Math.hypot(yer.x - m.x, yer.z - m.z) * 0.62)); this.boy = Math.hypot(this.p2.x - this.p1.x, this.p2.z - this.p1.z); this.yaw = Math.atan2(-this.yon.x, -this.yon.z);
    o.ozel = this; o.hiz.set(0, 0, 0); c.motor.silahGizle = true; ses.isabet?.('metal', a.p); c.hud.altyazi('SEN: Kemer... Tamam, çıktım. Yavaş yavaş.', 2200);
  }
  bitir() { if (!this.a) return; const o = this.c.oyuncu; this.a = null; if (o.ozel === this) o.ozel = null; this.eller.kapat(); this.c.motor.silahGizle = document.body.classList.contains('temiz-cekim'); o.konum.copy(this.p2); o.bakis.yaw = this.yaw; o.bakis.pitch = -0.05; o.yatiyor = !o.olu; o.yatmaOrani = 1; o.gozYuksekligi = 0.42; }
  _yuk(p) { return this.D.zemin(p.x, this.p2.y + 0.8, p.z); }
  guncelle(o, dt) {
    const kam = this.c.motor.kamera; this.t += dt; const a = kistir(this.t / SUZUL, 0, 1), b = kistir((this.t - SUZUL) / SURUN, 0, 1), y1 = this._yuk(this.p1);
    /* çekişler halinde ilerler: tutun, çek, dinlen */ const n = this.boy / ADIM, ad = b * n, tam = Math.floor(ad), yol = Math.min(this.boy, (tam + yum(kistir((ad - tam) * 1.35, 0, 1))) * ADIM), e = yum(a);
    P.copy(this.p1).addScaledVector(this.yon, yol); const yer = this._yuk(P), salla = Math.sin(ad * Math.PI) * 0.05; O.set(P.x, (yer * b + y1 * (1 - b)) + 0.40 + Math.abs(Math.sin(ad * Math.PI)) * 0.035, P.z).addScaledVector(this.yan, salla);
    kam.position.lerpVectors(this.p0, O, e); (this._E ??= new THREE.Euler(0, 0, 0, 'YXZ')).set(-0.30 + 0.24 * b + Math.sin(ad * Math.PI * 2) * 0.02, this.yaw + salla * 0.6, salla * 1.1, 'YXZ'); (this._Q ??= new THREE.Quaternion()).setFromEuler(this._E); kam.quaternion.slerpQuaternions(this.q0, this._Q, yum(kistir(this.t / (SUZUL * 1.1), 0, 1))); kam.updateMatrixWorld(); kam.getWorldDirection(o.ileriVektor); o.sagVektor.crossVectors(o.ileriVektor, o.ustVektor).normalize(); o.konum.set(P.x, yer, P.z); o.hiz.set(0, 0, 0); ses.dinleyiciGuncelle(kam.position, o.ileriVektor, o.ustVektor, this.D);
    /* eller */ if (a > 0.45) {
      this.eller.poz('yer'); U.copy(YUK).multiplyScalar(-1).addScaledVector(this.yon, 0.34).normalize(); for (const [t, s, k] of [['sag', 1, 0], ['sol', -1, 0.5]]) {
        const u = ad * 0.5 + k, m = Math.floor(u), f = u - m, git = kistir((f - 0.62) / 0.38, 0, 1), d = (m - k + yum(git)) * ADIM * 2 + 0.72; S.copy(this.p1).addScaledVector(this.yon, d).addScaledVector(this.yan, s * 0.20); S.y = this._yuk(S) + 0.035 + Math.sin(git * Math.PI) * 0.11; const g = kistir((a - 0.45) / 0.4, 0, 1); S.y -= (1 - g) * 0.35;
        P.copy(kam.position).addScaledVector(this.yan, s * 0.30).addScaledVector(this.yon, -0.02); P.y -= 0.20; this.eller.yer(t, S, U, this.yon, P); if (m !== this['_' + t]) { this['_' + t] = m; ses.adim?.(false, S); }
      }
    }
    if (this.t > SUZUL + SURUN) this.bitir();
  }
}

/* ============================================================
   GeneralCagri.js — GENERALİ YANINA ÇAĞIRMAK

   Telsizden çağrılır. Yakındaysa yürüyerek gelir, uzaktaysa
   helikopter yakınına bırakır. Yanında bekler, konuşulur; sen
   uzaklaşınca geldiği gibi yerine döner.
   ============================================================ */
import * as THREE from 'three';
import { rastgeleSec } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YAYA = 130;
export class GeneralCagri {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.hal = null; }
  get K() { return this.c.komutan; }
  get aktif() { return !!this.hal; }
  sifirla() { if (this.hal && this.K) { this.K.konum.copy(this.ev); this.K.yol = null; this.K.asker.kok.visible = true; } this.hal = null; this.uz = 0; }
  /** @returns {string|null} olmadıysa nedeni */
  cagir() {
    const c = this.c, K = this.K, o = c.oyuncu.konum; if (c.online?.acik) return 'Çevrimiçinde general karargâhtan ayrılmaz.'; if (!K?.asker?.canli) return 'General şu an gelemez.'; if (this.hal === 'yolda' || this.hal === 'heli') return 'General zaten yolda.'; if (K.siginakta || c.isgal?.surer || c.dalgalar.aktifDusmanlar.length) return 'Temas varken general karargâhtan ayrılamaz.'; if (o.z < -900 || o.x < -900) return 'Karşı topraklara general gelemez.'; if (!this.hal) this.ev = K.konum.clone(); const u = K.konum.distanceTo(o); if (u < 5) return 'General zaten yanında.';
    if (u < YAYA) { this.hal = 'yolda'; this.t = 0; this.yn = 0; c.hud.generalMesaji?.(rastgeleSec(['Yanınıza geliyorum Başkanım.', 'Yakınım Başkanım, yürüyerek geliyorum.']), { sure: 3200 }); return null; }
    const T = c.tahliye, y = T.inisYeri(o.x, o.z, 46, 9), h = !y ? 'yer yok' : T._musait(); if (h) { this.hal = 'yolda'; this.t = 0; this.yn = 0; c.hud.generalMesaji?.('Helikopter müsait değil Başkanım. Yola çıkıyorum, biraz sürer.', { sure: 4200 }); return null; }
    this.hal = 'heli'; K.asker.kok.visible = false; this.gizli = true; T.T = { is: 'kurye', t: 0, f: () => { if (this.hal !== 'heli') return; const p = T.b.p, a = T.by; K.konum.set(p.x + Math.sin(a) * 2.6, 0, p.z + Math.cos(a) * 2.6); K.konum.y = this.D.yukseklik(K.konum.x, K.konum.z); K.asker.konum.copy(K.konum); K.asker.kok.visible = true; this.gizli = false; this.hal = 'yolda'; this.t = 0; this.yn = 0; } }; T._git(y); c.hud.generalMesaji?.('Uzaktasınız Başkanım. Helikopterle geliyorum, bir düzlükte bekleyin.', { sure: 4600 }); return null;
  }
  don() { if (!this.hal) return 'General yerinde.'; this.hal = 'don'; this.t = 0; this.c.hud.generalMesaji?.(rastgeleSec(['Karargâha dönüyorum Başkanım.', 'İzninizle yerime dönüyorum.']), { sure: 3000 }); return null; }
  guncelle(dt) {
    const K = this.K; if (!this.hal || !K) return; const c = this.c, o = c.oyuncu.konum, u = Math.hypot(K.konum.x - o.x, K.konum.z - o.z); this.t += dt; if (this.gizli) K.asker.kok.visible = false; if (this.hal === 'heli') { if (!c.tahliye.aktif || c.tahliye.T?.is !== 'kurye') { this.gizli = false; K.asker.kok.visible = true; this.hal = null; K.konum.copy(this.ev); } return; }
    if (this.hal === 'yolda') { if (u < 2.8) { K.yol = null; this.hal = 'yaninda'; this.uz = 0; c.hud.generalMesaji?.(rastgeleSec(['Buyurun Başkanım, emrinizdeyim.', 'Geldim Başkanım. Ne konuşacağız?', 'Beni çağırmışsınız Başkanım.']), { sure: 3600 }); return; } if ((this.yn -= dt) <= 0 || !K.yol) { this.yn = 0.6; const d = u || 1; K.yol = { h: V(o.x + (K.konum.x - o.x) / d * 2.0, 0, o.z + (K.konum.z - o.z) / d * 2.0), t: 0, hiz: u > 24 ? 4.4 : 2.4 }; } if (this.t > 200 && u > 60) this._eve(); }
    else if (this.hal === 'yaninda') { this.uz = u > 19 ? this.uz + dt : 0; if (this.uz > 3.5) this.don(); else if (u > 5 && u < 19 && !K.yol) { const d = u; K.yol = { h: V(o.x + (K.konum.x - o.x) / d * 2.6, 0, o.z + (K.konum.z - o.z) / d * 2.6), t: 0, hiz: 2.6 }; } }
    else { const e = Math.hypot(K.konum.x - this.ev.x, K.konum.z - this.ev.z); if (e < 0.6) { this._eve(); return; } if (u > 70 && (e > YAYA || this.t > 60)) { this._eve(); return; } if (!K.yol || (this.yn -= dt) <= 0) { this.yn = 1.5; K.yol = { h: this.ev.clone(), t: 0, hiz: 3.2 }; } }
  }
  _eve() { this.K.konum.copy(this.ev); this.K.yol = null; this.K.asker.kok.visible = true; this.gizli = false; this.hal = null; }
}

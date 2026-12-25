/* ============================================================
   MenuSahnesi.js — ANA MENÜNÜN CANLI ARKA PLANI

   Fotoğraf yerine oyunun kendi dünyası: akşam ışığında karakolda
   bekleyen bir tim. Aynı asker modelleri, aynı ışık ve hava.
   Kamera çok yavaş süzülür, fareyle hafifçe kayar.

   Menüden çıkınca askerler gizlenir, saat ve hava eski hâline
   döner; oynanışa hiçbir iz kalmaz.
   ============================================================ */

import * as THREE from 'three';
import { Asker } from '../entities/Friendly.js';
import { yaklas } from '../core/Utils.js';

/* [tür, x, z, bakış] — kadraja göre dizildi */
const TIM = [['onbasi', 0.42, 0.0, -0.30], ['er', 2.35, 3.0, -0.95], ['makineli', -0.95, 5.2, 0.55], ['nisanci', 5.2, 6.6, -2.3]];
const YER = [6, 86], SAAT = 16.9;

export class MenuSahnesi {
  constructor(oyunNesnesi) {
    this.o = oyunNesnesi; this.acik = false; this.askerler = null; this.t = 0; this.fare = new THREE.Vector2(); this.f = new THREE.Vector2();
    this._hedef = new THREE.Vector3();
    window.addEventListener('mousemove', (e) => this.fare.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));
  }

  ac() {
    if (this.acik) return; this.acik = true;
    const { dunya, motor } = this.o, z = dunya.zaman; this.yedek = z.kayitVerisi(); this.yedekDur = z.duraklatildi;
    z.duraklatildi = true; z.kayittanYukle({ saat: SAAT, hava: 'parcali' });
    if (!this.askerler) {
      this.askerler = TIM.map(([tur, x, zz, yaw]) => {
        const a = new Asker(tur, dunya, { nobetNoktasi: new THREE.Vector3(YER[0] + x, 0, YER[1] - zz) });
        const p = new THREE.Vector3(YER[0] + x, 0, YER[1] - zz); p.y = dunya.yukseklik(p.x, p.z); a.dogur(p); a.yaw = a.hedefYaw = yaw; a._menuYaw = yaw; return a;
      });
    }
    for (const a of this.askerler) { a.kok.visible = true; motor.golge?.hareketli?.add(a.kok); for (const n of ['dostIsareti', 'isimEtiketi', 'canBariGrup']) if (a[n]) a[n].visible = false; }
    /* baş üstü oklar ve isimler menüde görünmez; oyunda her kare
       yeniden hesaplandıkları için geri açmak gerekmez */
    motor.sahne.traverse((n) => { if (n.isSprite && n.userData.basUstu) n.visible = false; });
    dunya.gorunurlukAyarla?.(true); motor.golge?.tazele?.(); this.t = 0; this.guncelle(0.016, 0);
  }

  kapat() {
    if (!this.acik) return; this.acik = false;
    const { dunya, motor } = this.o; for (const a of this.askerler ?? []) { a.kok.visible = false; motor.golge?.hareketli?.delete(a.kok); }
    dunya.zaman.duraklatildi = this.yedekDur; dunya.zaman.kayittanYukle(this.yedek); motor.golge?.tazele?.();
  }

  guncelle(dt, zaman) {
    const { dunya, motor } = this.o, k = motor.kamera; this.t += dt;
    this.f.x = yaklas(this.f.x, this.fare.x, 2.2, dt); this.f.y = yaklas(this.f.y, this.fare.y, 2.2, dt);
    for (const [i, a] of this.askerler.entries()) {
      a.hiz.set(0, 0, 0); a.yaw = a._menuYaw + Math.sin(this.t * 0.21 + i * 2.1) * 0.07; a.kok.position.copy(a.konum); a.kok.rotation.set(0, a.yaw, 0);
      a._animasyon(dt, zaman + i * 1.7); if (a.kafaGrup) { a.kafaGrup.rotation.y = Math.sin(this.t * 0.33 + i * 1.9) * 0.30; a.kafaGrup.rotation.x = 0.03 + Math.sin(this.t * 0.27 + i) * 0.05; }
      for (const n of ['dostIsareti', 'isimEtiketi', 'canBariGrup']) if (a[n]) a[n].visible = false;
    }
    const s = Math.sin(this.t * 0.055), y0 = dunya.yukseklik(YER[0], YER[1]);
    k.position.set(YER[0] - 0.62 + s * 0.42 + this.f.x * 0.22, y0 + 1.52 + Math.sin(this.t * 0.08) * 0.05 - this.f.y * 0.10, YER[1] + 2.75 + Math.cos(this.t * 0.05) * 0.12);
    this._hedef.set(YER[0] - 0.10 + this.f.x * 0.45, y0 + 1.50 - this.f.y * 0.18, YER[1] - 3.2); k.lookAt(this._hedef);
    if (Math.abs(k.fov - 40) > 0.05) { k.fov = 40; k.updateProjectionMatrix(); }
    k.updateMatrixWorld(true); motor.golgeTakip?.(k.position); dunya.guncelle(dt, zaman, k.position); motor.vinyet(0.36); motor.kanDurumu(0);
  }
}

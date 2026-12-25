/* ============================================================
   BORGENEKON — boş kovanlar
   Ateş edildikçe fırlatılır, zıplar, yerde kalır.
   Ayarlardaki "Yerde kalan kovan" sınırına göre en eski
   kovanlar geri dönüştürülür.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { rastgele, isaretliRastgele } from '../core/Utils.js';

const YERCEKIMI = -17.5;

export class KovanYoneticisi {
  constructor(motor, dunya) {
    this.motor = motor;
    this.dunya = dunya;
    this.havuzlar = new Map();     // tur -> {ornek, kapasite, sayac, durumlar}
    this.kok = new THREE.Group();
    this.kok.name = 'kovanlar';
    motor.sahne.add(this.kok);
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._o = new THREE.Vector3(1, 1, 1);
    this._gizli = new THREE.Vector3(0, -9999, 0);
    /* ilk mermide gölgelendirici derlenmesin: malzeme yüklemede ısınır */
    this._havuz('_isinma', { cap: 0.004, boy: 0.01, renk: 0xb58a3a }).ornek.count = 1;
  }

  _havuz(tur, kovanTanim) {
    if (this.havuzlar.has(tur)) return this.havuzlar.get(tur);
    const kapasite = 320;
    const geo = new THREE.CylinderGeometry(
      kovanTanim.cap * 0.92, kovanTanim.cap, kovanTanim.boy, 8, 1, true
    );
    // dip kapak
    const geo2 = new THREE.CylinderGeometry(kovanTanim.cap, kovanTanim.cap, kovanTanim.boy * 0.12, 8);
    const birlesik = geo; // tek geometri yeterli (performans)
    birlesik.translate(0, 0, 0);
    geo2.dispose();

    const mal = new THREE.MeshStandardMaterial({
      color: kovanTanim.renk, roughness: 0.26, metalness: 0.95, side: THREE.DoubleSide
    });
    const ornek = new THREE.InstancedMesh(birlesik, mal, kapasite);
    ornek.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ornek.frustumCulled = false;
    ornek.castShadow = false;
    // hepsini gizle
    for (let i = 0; i < kapasite; i++) {
      this._m.compose(this._gizli, this._q, this._o);
      ornek.setMatrixAt(i, this._m);
    }
    ornek.count = 0; this.kok.add(ornek);

    const h = {
      ornek, mal, kapasite, sayac: 0,
      durumlar: new Array(kapasite).fill(null)
    };
    this.havuzlar.set(tur, h);
    return h;
  }

  /** Yeni kovan fırlat. */
  firlat(tur, kovanTanim, konum, yonSag, yonUst, hiz = 1) {
    const sinir = Number(ayarlar.al('kovanSayisi')) || 0;
    if (sinir <= 0) return;
    const h = this._havuz(tur, kovanTanim);
    const i = h.sayac % Math.min(sinir, h.kapasite);
    h.sayac++; h.ornek.count = Math.max(1, Math.min(h.sayac, h.kapasite));

    const v = new THREE.Vector3()
      .addScaledVector(yonSag, rastgele(2.1, 3.4) * hiz)
      .addScaledVector(yonUst, rastgele(1.3, 2.4) * hiz);
    v.x += isaretliRastgele(0.6);
    v.z += isaretliRastgele(0.6);

    h.durumlar[i] = {
      konum: konum.clone(),
      hiz: v,
      aci: new THREE.Euler(rastgele(0, 6.28), rastgele(0, 6.28), rastgele(0, 6.28)),
      donus: new THREE.Vector3(isaretliRastgele(22), isaretliRastgele(22), isaretliRastgele(22)),
      yerde: false,
      omur: 0,
      sesCaldi: false
    };
  }

  guncelle(dt) {
    const sinir = Number(ayarlar.al('kovanSayisi')) || 0;
    for (const h of this.havuzlar.values()) {
      let degisti = false;
      const aktifSinir = Math.min(sinir, h.kapasite);
      for (let i = 0; i < h.kapasite; i++) {
        const d = h.durumlar[i];
        if (!d) continue;
        if (i >= aktifSinir) {
          h.durumlar[i] = null;
          this._m.compose(this._gizli, this._q, this._o);
          h.ornek.setMatrixAt(i, this._m);
          degisti = true;
          continue;
        }
        d.omur += dt;

        if (!d.yerde) {
          d.hiz.y += YERCEKIMI * dt;
          d.konum.addScaledVector(d.hiz, dt);
          d.aci.x += d.donus.x * dt;
          d.aci.y += d.donus.y * dt;
          d.aci.z += d.donus.z * dt;

          const zemin = this.dunya.yukseklik(d.konum.x, d.konum.z) + 0.008;
          if (d.konum.y <= zemin) {
            d.konum.y = zemin;
            if (!d.sesCaldi && Math.abs(d.hiz.y) > 1.2) {
              ses.kovanCarpti(d.konum);
              d.sesCaldi = true;
            }
            if (Math.abs(d.hiz.y) > 0.75) {
              // zıpla
              d.hiz.y = -d.hiz.y * 0.34;
              d.hiz.x *= 0.62; d.hiz.z *= 0.62;
              d.donus.multiplyScalar(0.55);
            } else {
              d.yerde = true;
              d.hiz.set(0, 0, 0);
              // yere yatır
              d.aci.set(Math.PI / 2 * rastgele(0.85, 1.15), d.aci.y, rastgele(-0.2, 0.2));
            }
          }
        }

        this._q.setFromEuler(d.aci);
        this._m.compose(d.konum, this._q, this._o);
        h.ornek.setMatrixAt(i, this._m);
        degisti = true;
      }
      if (degisti) h.ornek.instanceMatrix.needsUpdate = true;
    }
  }

  temizle() {
    for (const h of this.havuzlar.values()) {
      h.durumlar.fill(null);
      for (let i = 0; i < h.kapasite; i++) {
        this._m.compose(this._gizli, this._q, this._o);
        h.ornek.setMatrixAt(i, this._m);
      }
      h.ornek.instanceMatrix.needsUpdate = true;
      h.sayac = 0;
    }
  }

  yikim() {
    this.motor.sahne.remove(this.kok);
    for (const h of this.havuzlar.values()) {
      h.ornek.geometry.dispose();
      h.mal.dispose();
    }
    this.havuzlar.clear();
  }
}

/* ============================================================
   BORGENEKON — cephane sandıkları

   Haritanın kritik noktalarına (geçit, gedikler, sığınak
   girişleri, karakollar, mevziler) cephane sandığı konur.
   Oyuncu yanına gidip F'yi BASILI TUTARAK elindeki silahın tüm
   mermilerini doldurur.

   Sandıklar bir süre sonra kendini yeniler; böylece uzun
   kuşatmalarda hat terk edilmek zorunda kalınmaz.
   ============================================================ */

import * as THREE from 'three';
import { grubuBirlestir } from '../core/Birlestir.js';
import { SIGINAK_LISTESI } from './BunkerAlanlari.js';
import { SINIR_ACIKLIKLARI } from './BorderLine.js';

/** Doldurma süresi (saniye). */
export const DOLDURMA_SURESI = 2.2;
/** Boşalan sandığın yenilenme süresi (saniye). */
const YENILENME = 42;

/**
 * Sandık yerleri. Hepsi bizim tarafta (z > 0) ve bir işe
 * yarayacak yerde: mevzinin arkasında, sığınak ağzında,
 * karakol dibinde, geçit başında.
 */
function noktalariUret() {
  const liste = [];
  const ekle = (x, z, ad) => liste.push({ x, z, ad });

  // sınır açıklıklarının gerisi: en çok çatışılan yerler
  for (const a of SINIR_ACIKLIKLARI) {
    const yari = a.genislik / 2;
    ekle(a.x - yari - 2.5, 11, a.tur === 'gecit' ? 'GEÇİT MEVZİSİ' : 'GEDİK MEVZİSİ');
    ekle(a.x + yari + 2.5, 14, a.tur === 'gecit' ? 'GEÇİT MEVZİSİ' : 'GEDİK MEVZİSİ');
  }

  // sığınak ağızları
  for (const s of SIGINAK_LISTESI) ekle(s.x + 3.2, s.z + 3.2, 'SIĞINAK AĞZI');

  // karakollar ve köy içi kilit noktalar
  ekle(-55.5, 22.6, 'KARAKOL');
  ekle(51, 24.6, 'KARAKOL');
  ekle(18, 26.6, 'KÖY KARAKOLU');
  ekle(28.4, 39, 'DEPO');
  ekle(-39, 27.6, 'KÖY GİRİŞİ');
  ekle(-5, 21.6, 'ORTA MEVZİ');
  ekle(69, 28, 'DOĞU DEPO');
  ekle(-72, 45, 'BATI UCU');

  return liste;
}

export class CephaneNoktalari {
  constructor(dunya) {
    this.dunya = dunya;
    this.arazi = dunya.arazi;
    this.nesne = new THREE.Group();
    this.nesne.name = 'cephane-noktalari';
    this.carpisanlar = [];
    this.etkilesimler = [];
    this.sandiklar = [];
    this._kur();
  }

  _kur() {
    const ahsap = new THREE.MeshStandardMaterial({
      color: 0x5d5236, roughness: 0.92, metalness: 0.04
    });
    const kenar = new THREE.MeshStandardMaterial({
      color: 0x3b3a33, roughness: 0.6, metalness: 0.55
    });
    const yazi = new THREE.MeshStandardMaterial({
      color: 0xc9b25c, roughness: 0.7, metalness: 0.1
    });

    for (const n of noktalariUret()) {
      const y = this.arazi.yukseklik(n.x, n.z);
      const g = new THREE.Group();
      g.position.set(n.x, y, n.z);
      g.rotation.y = Math.random() * Math.PI * 2;

      // ana sandık
      const govde = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.72), ahsap);
      govde.position.y = 0.31;
      govde.castShadow = govde.receiveShadow = true;
      g.add(govde);
      // kapak
      const kapak = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.09, 0.78), kenar);
      kapak.position.y = 0.66;
      kapak.castShadow = true;
      g.add(kapak);
      // metal köşebentler
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const kose = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.64, 0.07), kenar);
          kose.position.set(sx * 0.54, 0.32, sz * 0.33);
          g.add(kose);
        }
      }
      // ön yüzde sarı şerit (uzaktan görünsün)
      const serit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.02), yazi);
      serit.position.set(0, 0.42, 0.37);
      g.add(serit);

      // yanındaki küçük ikinci sandık
      const kucuk = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.4, 0.5), ahsap);
      kucuk.position.set(0.95, 0.2, 0.25);
      kucuk.rotation.y = 0.4;
      kucuk.castShadow = kucuk.receiveShadow = true;
      g.add(kucuk);

      grubuBirlestir(g, { golge: { castShadow: true, receiveShadow: true } });
      this.nesne.add(g);

      // çarpışma: üstüne çıkılamayacak kadar yüksek değil, engel
      this.carpisanlar.push({
        min: new THREE.Vector3(n.x - 0.95, y - 0.5, n.z - 0.6),
        max: new THREE.Vector3(n.x + 1.05, y + 0.7, n.z + 0.6)
      });

      const kayit = {
        tur: 'cephane',
        konum: new THREE.Vector3(n.x, y + 0.6, n.z),
        yaricap: 2.6,
        metin: 'CEPHANE SANDIĞI · F BASILI TUT',
        ad: n.ad,
        dolu: true,
        yenilenme: 0,
        grup: g,
        serit
      };
      this.etkilesimler.push(kayit);
      this.sandiklar.push(kayit);
    }
  }

  /** Sandığı boşalt; bir süre sonra kendini yeniler. */
  tuket(kayit) {
    kayit.dolu = false;
    kayit.yenilenme = YENILENME;
    kayit.metin = 'CEPHANE SANDIĞI · BOŞ';
    if (kayit.serit) kayit.serit.visible = false;
  }

  guncelle(dt) {
    for (const k of this.sandiklar) {
      if (k.dolu) continue;
      k.yenilenme -= dt;
      if (k.yenilenme <= 0) {
        k.dolu = true;
        k.metin = 'CEPHANE SANDIĞI · F BASILI TUT';
        if (k.serit) k.serit.visible = true;
      }
    }
  }

  /** Oyuncunun yakınındaki sandık. */
  etkilesimBul(konum) {
    let enIyi = null, enIyiMesafe = Infinity;
    for (const e of this.etkilesimler) {
      const m = konum.distanceTo(e.konum);
      if (m < e.yaricap && m < enIyiMesafe) { enIyiMesafe = m; enIyi = e; }
    }
    return enIyi;
  }

  yikim() {
    this.nesne.traverse((n) => {
      n.geometry?.dispose?.();
      if (n.material) {
        if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose());
        else n.material.dispose();
      }
    });
    this.nesne.parent?.remove(this.nesne);
  }
}

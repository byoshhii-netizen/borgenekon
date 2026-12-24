/* ============================================================
   SihhiyePaketleri.js — SAHADA TOPLANAN SIHHİYE PAKETLERİ

   Sığınakların içine ve muharebe sahasının belirli noktalarına
   serpiştirilen sıhhiye paketleri. F ile alınır, 5. yuvaya
   girer; sağ tık basılı tutunca yara sarılır.

   Alınan paket kaybolur, bir süre sonra (NUKS_SURESI) tekrar
   belirir; böylece uzun baskınlarda hat tamamen kurumaz ama
   sonsuz da olmaz.
   ============================================================ */

import * as THREE from 'three';
import { grubuBirlestir } from '../core/Birlestir.js';
import { SIGINAK_LISTESI } from './BunkerAlanlari.js';

const NUKS_SURESI = 165;        // saniye: alınan paket kaç sn sonra geri gelir
const ALMA_YARICAP = 2.4;

/** Sahadaki sabit noktalar (sığınak içleri ayrıca eklenir). */
const SAHA_NOKTALARI = [
  { x: 12,   z: 34,  not: 'taş duvar dibi' },
  { x: -18,  z: 46,  not: 'devrik ağaç' },
  { x: 52,   z: 30,  not: 'doğu mevzi yanı' },
  { x: -52,  z: 56,  not: 'batı patika' },
  { x: 4,    z: 62,  not: 'yol ayrımı' },
  { x: 74,   z: 48,  not: 'harabe' },
  { x: -84,  z: 40,  not: 'kaya dibi' },
  { x: 26,   z: 14,  not: 'hat gerisi' },
  { x: -8,   z: 10,  not: 'hat gerisi' }
];

export class SihhiyePaketleri {
  constructor(dunya) {
    this.dunya = dunya;
    this.arazi = dunya.arazi;
    this.nesne = new THREE.Group();
    this.nesne.name = 'sihhiye-paketleri';
    this.paketler = [];
    this.etkilesimler = [];
    this._kur();
  }

  _kur() {
    /* --- malzemeler --- */
    const branda = new THREE.MeshStandardMaterial({
      color: 0x4a5340, roughness: 0.95, metalness: 0.02
    });
    const kirmizi = new THREE.MeshStandardMaterial({
      color: 0xb8352c, roughness: 0.7, metalness: 0.03,
      emissive: 0x3a0d08, emissiveIntensity: 0.5
    });
    const kayis = branda;
    /* Kayış ve toka, brandanın koyu tonunda tek malzemede toplanır:
       her paket iki çizim çağrısına iner. */
    const toka = kayis;

    const noktalar = [];

    /* Sığınak içleri: revir odasının girişine bırakılır. Taban
       yüksekliği sığınağınkiyle aynı yerden okunur; eskiden çukur
       iki kez çıkarılıyor, paket toprağın dört metre altında kalıyordu. */
    for (const s of SIGINAK_LISTESI) {
      const lx = 13.1, lz = 5.05, c = Math.cos(s.aci), n = Math.sin(s.aci);
      noktalar.push({
        x: s.x + lx * c + lz * n, z: s.z - lx * n + lz * c,
        taban: this.arazi.yukseklikHam(s.x, s.z) - (s.derinlik ?? 4) + 0.02, ad: `${s.no} NUMARALI SIĞINAK`
      });
    }
    /* Saha noktaları */
    for (const n of SAHA_NOKTALARI) {
      noktalar.push({ x: n.x, z: n.z, derin: 0, ad: 'SAHA' });
    }

    for (const n of noktalar) {
      const taban = n.taban ?? this.arazi.yukseklik(n.x, n.z);
      const g = new THREE.Group();
      g.position.set(n.x, taban, n.z);
      g.rotation.y = Math.random() * Math.PI * 2;

      /* gövde: yan yatmış sıhhiye çantası */
      const govde = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.4), branda);
      govde.position.y = 0.17;
      govde.castShadow = govde.receiveShadow = true;
      g.add(govde);

      /* kapak */
      const kapak = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.1, 0.42), branda);
      kapak.position.y = 0.37;
      kapak.castShadow = true;
      g.add(kapak);

      /* kızıl haç (yatay + dikey kol) */
      const kol1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.062, 0.012), kirmizi);
      kol1.position.set(0, 0.2, 0.215);
      g.add(kol1);
      const kol2 = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.2, 0.012), kirmizi);
      kol2.position.set(0, 0.2, 0.215);
      g.add(kol2);

      /* kayışlar ve tokalar */
      for (const sx of [-0.19, 0.19]) {
        const k = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.44), kayis);
        k.position.set(sx, 0.21, 0);
        g.add(k);
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.03), toka);
        t.position.set(sx, 0.09, 0.218);
        g.add(t);
      }
      /* omuz askısı */
      const aski = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 6, 14, Math.PI), kayis);
      aski.position.set(0, 0.38, -0.1);
      aski.rotation.set(Math.PI / 2.4, 0, 0);
      g.add(aski);

      grubuBirlestir(g, { golge: { castShadow: true, receiveShadow: true } });
      this.nesne.add(g);

      const paket = {
        nesne: g, konum: new THREE.Vector3(n.x, taban + 0.3, n.z),
        yer: n.ad, acik: true, sayac: 0
      };
      this.paketler.push(paket);
      this.etkilesimler.push({
        tur: 'sihhiyePaketi', konum: paket.konum, yaricap: ALMA_YARICAP,
        metin: 'SIHHİYE PAKETİNİ AL', paket
      });
    }
  }

  /** F ile alındı: paketi gizle, nüks sayacını başlat. */
  al(paket) {
    if (!paket?.acik) return false;
    paket.acik = false;
    paket.sayac = NUKS_SURESI;
    paket.nesne.visible = false;
    return true;
  }

  guncelle(dt) {
    for (const p of this.paketler) {
      if (p.acik) continue;
      p.sayac -= dt;
      if (p.sayac <= 0) { p.acik = true; p.nesne.visible = true; }
    }
  }

  etkilesimBul(konum) {
    let enIyi = null, enIyiMesafe = Infinity;
    for (const e of this.etkilesimler) {
      if (!e.paket.acik) continue;
      const m = konum.distanceTo(e.konum);
      if (m < e.yaricap && m < enIyiMesafe) { enIyiMesafe = m; enIyi = e; }
    }
    return enIyi;
  }

  durumuVer() {
    return this.paketler.map((p) => (p.acik ? 0 : Math.round(p.sayac)));
  }

  durumuYukle(d) {
    if (!Array.isArray(d)) return;
    d.forEach((sayac, i) => {
      const p = this.paketler[i];
      if (!p) return;
      p.acik = sayac <= 0;
      p.sayac = sayac;
      p.nesne.visible = p.acik;
    });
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

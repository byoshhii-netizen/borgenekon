/* ============================================================
   BORGENEKON — general
   Üssün yanında, çadırının önünde durur. Yanına gidip F'ye
   basınca biriken öldürmelerin hesabını kapatır.
   (Oyuncu birliğin komutanıdır; buradaki NPC onun üstü olan
   generaldir.)
   ============================================================ */

import * as THREE from 'three';
import { Asker } from './Friendly.js';
import { gorunumDegistir } from './Enemy.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { DEPO_KONUM } from '../world/Depot.js';

export const KOMUTAN_KONUM = new THREE.Vector3(DEPO_KONUM.x - 13, 0, DEPO_KONUM.z + 11);

/* Komutan: dost asker şablonunu kullanır ama nöbet yerinden
   ayrılmaz, ateş etmez (kendi mevzisinde kalır). */
const KOMUTAN_TUR = {
  ad: 'GENERAL',
  can: 400, hiz: 0, odul: 0,
  atisAraligi: [1.2, 2.0], hasar: 16, menzil: 55, isabet: 1.3,
  renkler: { ust: '#4d5440', alt: '#3e4436', yelek: '#2b3126', bas: '#9c7c5c' },
  baslik: 'bere', yelek: true, olcek: 1.06,
  silah: 'tufek', dost: true, bere: '#5a1f1c', yuz: 0
};

export class Komutan {
  constructor(dunya) {
    this.dunya = dunya;
    this.konum = KOMUTAN_KONUM.clone();
    this.konum.y = dunya.yukseklik(this.konum.x, this.konum.z);
    this.nesne = new THREE.Group();
    this.carpisanlar = [];
    this.etkilesimYaricap = 3.6;

    this._mevziKur();

    this.asker = new Asker('onbasi', dunya, { nobetNoktasi: this.konum.clone() });
    this.asker.tur = KOMUTAN_TUR;
    gorunumDegistir(this.asker, KOMUTAN_TUR, 'general');   // miğfer değil bordo bere
    this.asker.ad = 'GENERAL';
    this.asker.kimlik = {
      rutbe: { anahtar: 'general', kisa: 'GEN.', ad: 'GENERAL', sira: 9 },
      ad: 'GENERAL', soyad: '', tamAd: 'GENERAL', sicil: '000001'
    };
    /* Etiket yazısı yeni adla baştan üretilsin. */
    this.asker._etiketDurumu = null;
    this.asker._etiketiTazele();
    this.asker.enFazlaCan = KOMUTAN_TUR.can;
    this.asker.can = KOMUTAN_TUR.can;
    this.asker.dogur(this.konum);
    this.asker.yaw = Math.PI * 0.85;
    this.asker.hedefYaw = this.asker.yaw;
  }

  /* --- komutanın mevzisi: çadır, masa, harita --- */
  _mevziKur() {
    const g = new THREE.Group();
    g.position.copy(this.konum);

    const kumas = new THREE.MeshStandardMaterial({ color: 0x4e5440, roughness: 0.95 });
    const kumasKoyu = new THREE.MeshStandardMaterial({ color: 0x343a2b, roughness: 0.96 });
    const ahsap = new THREE.MeshStandardMaterial({ color: 0x6a5134, roughness: 0.88 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x55585a, roughness: 0.5, metalness: 0.7 });

    /* çadır: üstü açık komuta çadırı */
    const direkler = [[-2.6, -2.1], [2.6, -2.1], [-2.6, 2.1], [2.6, 2.1]];
    for (const [x, z] of direkler) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 7), metal);
      d.position.set(x, 1.3, z);
      d.castShadow = true;
      g.add(d);
    }
    // tente (iki eğimli)
    for (const yon of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.07, 2.5), kumas);
      t.position.set(0, 2.78, yon * 1.12);
      t.rotation.x = yon * 0.17;
      t.castShadow = true; t.receiveShadow = true;
      g.add(t);
    }
    const mahya = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.09, 0.22), kumasKoyu);
    mahya.position.set(0, 2.98, 0);
    g.add(mahya);
    // arka perde
    const perde = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.1, 0.07), kumasKoyu);
    perde.position.set(0, 1.3, -2.1);
    g.add(perde);

    /* harita masası */
    const masa = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.09, 1.2), ahsap);
    masa.position.set(0, 0.86, -0.9);
    masa.castShadow = true;
    g.add(masa);
    for (const [x, z] of [[-1, -0.45], [1, -0.45], [-1, -1.35], [1, -1.35]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.08), ahsap);
      b.position.set(x, 0.43, z);
      g.add(b);
    }
    // masadaki harita
    const htuval = document.createElement('canvas');
    htuval.width = 256; htuval.height = 160;
    const hc = htuval.getContext('2d');
    hc.fillStyle = '#c9bb95'; hc.fillRect(0, 0, 256, 160);
    hc.strokeStyle = '#8a7c58'; hc.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      hc.beginPath(); hc.moveTo(i * 28 + 8, 0); hc.lineTo(i * 28 + 8, 160); hc.stroke();
      hc.beginPath(); hc.moveTo(0, i * 20 + 6); hc.lineTo(256, i * 20 + 6); hc.stroke();
    }
    hc.strokeStyle = '#a8352a'; hc.lineWidth = 3;
    hc.beginPath(); hc.moveTo(16, 112); hc.bezierCurveTo(80, 92, 150, 126, 240, 100); hc.stroke();
    hc.fillStyle = '#2d4f8a';
    for (const [x, y] of [[60, 56], [120, 48], [186, 66]]) {
      hc.beginPath(); hc.arc(x, y, 5, 0, Math.PI * 2); hc.fill();
    }
    const hdoku = new THREE.CanvasTexture(htuval);
    hdoku.colorSpace = THREE.SRGBColorSpace;
    const harita = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.05),
      new THREE.MeshStandardMaterial({ map: hdoku, roughness: 0.9 }));
    harita.rotation.x = -Math.PI / 2;
    harita.position.set(0, 0.915, -0.9);
    g.add(harita);

    /* telsiz ve sandıklar */
    const telsiz = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.3), kumasKoyu);
    telsiz.position.set(0.85, 1.05, -0.9);
    g.add(telsiz);
    const anten = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 1.1, 5), metal);
    anten.position.set(1.0, 1.7, -0.9);
    g.add(anten);
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.55), ahsap);
      s.position.set(-2.0 + i * 0.1, 0.25, 1.3 + i * 0.05);
      s.rotation.y = i * 0.3;
      s.castShadow = true;
      g.add(s);
    }
    // bayrakçık
    const flamaDirek = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 6), metal);
    flamaDirek.position.set(2.45, 1.1, 1.9);
    g.add(flamaDirek);

    grubuBirlestir(g, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(g);

    this.carpisanlar.push({
      min: new THREE.Vector3(this.konum.x - 1.25, this.konum.y, this.konum.z - 1.6),
      max: new THREE.Vector3(this.konum.x + 1.25, this.konum.y + 0.95, this.konum.z - 0.2)
    });
  }

  yakinMi(konum) {
    return konum.distanceTo(this.konum) < this.etkilesimYaricap;
  }

  guncelle(dt, baglam) {
    // komutan yerinde durur, çevreyi kolaçan eder
    const a = this.asker;
    if (!a.canli) return;
    a.konum.copy(this.konum);
    a.konum.y = this.dunya.zemin(this.konum.x, this.konum.y, this.konum.z);
    a.kok.position.copy(a.konum);
    const oyuncu = baglam.oyuncu;
    if (oyuncu && oyuncu.konum.distanceTo(this.konum) < 9) {
      a.hedefYaw = Math.atan2(oyuncu.konum.x - a.konum.x, oyuncu.konum.z - a.konum.z);
    } else {
      a.hedefYaw = Math.PI * 0.85 + Math.sin((baglam.zaman ?? 0) * 0.23) * 0.55;
    }
    const fark = ((a.hedefYaw - a.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    a.yaw += fark * Math.min(1, dt * 3);
    a.kok.rotation.y = a.yaw;
    a._bakisYaw = a.hedefYaw;
    a.hiz.set(0, 0, 0);
    a.durum = 'bekliyor';
    a._animasyon(dt, baglam.zaman ?? 0);
    a._etiketGorunurluk(baglam);
    a._canBariGuncelle({ ...baglam, kamera: baglam.kamera }, dt);
  }

  yikim() { this.asker?.yikim(); }
}

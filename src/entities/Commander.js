/* ============================================================
   BORGENEKON — general
   Üssün yanında, çadırının önünde durur. Yanına gidip F'ye
   basınca biriken öldürmelerin hesabını kapatır.
   (Oyuncu birliğin komutanıdır; buradaki NPC onun üstü olan
   generaldir.)
   Çadırı world/KomutaCadiri.js kurar.
   ============================================================ */

import * as THREE from 'three';
import { Asker } from './Friendly.js';
import { gorunumDegistir } from './Enemy.js';
import { DEPO_KONUM } from '../world/Depot.js';
import { yolla } from './Yuruyus.js';

export const KOMUTAN_KONUM = new THREE.Vector3(DEPO_KONUM.x - 13, 0, DEPO_KONUM.z + 11.68);   // masanın arkası (KomutaCadiri: masa +0,33'te başlar)

/* Komutan: dost asker şablonunu kullanır ama nöbet yerinden
   ayrılmaz, ateş etmez (kendi mevzisinde kalır). */
const KOMUTAN_TUR = {
  ad: 'GENERAL',
  can: 400, hiz: 0, odul: 0,
  atisAraligi: [1.2, 2.0], hasar: 16, menzil: 55, isabet: 1.3,
  renkler: { ust: '#4d5440', alt: '#3e4436', yelek: '#2b3126', bas: '#9c7c5c' },
  baslik: 'bere', yelek: false, olcek: 1.06,
  silah: 'yok', dost: true, bere: '#5a1f1c', yuz: 0
};

export class Komutan {
  constructor(dunya) {
    this.dunya = dunya;
    this.konum = KOMUTAN_KONUM.clone();
    this.konum.y = dunya.zemin?.(this.konum.x, dunya.yukseklik(this.konum.x, this.konum.z) + 0.6, this.konum.z) ?? dunya.yukseklik(this.konum.x, this.konum.z);
    this.nesne = new THREE.Group();
    this.carpisanlar = [];
    this.etkilesimYaricap = 3.6;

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
    /* General silah taşımaz: elleri boş, haritanın başında durur. */
    if (this.asker.silahTasiyici) { this.asker.govde.remove(this.asker.silahTasiyici); this.asker.silahTasiyici = null; }
    this.asker.enFazlaCan = KOMUTAN_TUR.can;
    this.asker.can = KOMUTAN_TUR.can;
    this.asker.dogur(this.konum);
    this.asker.yaw = Math.PI * 0.85;
    this.asker.hedefYaw = this.asker.yaw;
  }

  /** Yer değiştirir: null verilirse çadırına döner. */
  tasi(p, yon = Math.PI * 0.85, kapidan = null) { this.evi ??= this.konum.clone(); this.siginakta = !!p; this.konum.copy(kapidan ?? p ?? this.evi); this.yol = kapidan && p ? { h: p.clone(), t: 0 } : null; this.yon = p ? yon : Math.PI * 0.85; this.etkilesimYaricap = p ? 2.3 : 3.6; this.asker.konum.copy(this.konum); this.asker.yaw = this.asker.hedefYaw = this.yon; }

  /** Kapıdan masasına yürür. */
  _yuru(dt, a) { const Y = this.yol, u = Math.hypot(Y.h.x - this.konum.x, Y.h.z - this.konum.z); if (u < 0.35 || (Y.t += dt) > (Y.hiz ? 1e9 : 40)) { this.konum.copy(Y.h); this.yol = null; return; } a.konum.copy(this.konum); const p = u > 2 ? yolla(a, Y.h, dt) : Y.h, dx = p.x - this.konum.x, dz = p.z - this.konum.z, m = Math.hypot(dx, dz) || 1; this.konum.x += dx / m * (Y.hiz ?? 1.7) * dt; this.konum.z += dz / m * (Y.hiz ?? 1.7) * dt; this.konum.y = this.dunya.zemin(this.konum.x, this.konum.y + 0.5, this.konum.z); a.hedefYaw = Math.atan2(dx, dz); }

  yakinMi(konum) {
    return konum.distanceTo(this.konum) < this.etkilesimYaricap;
  }

  guncelle(dt, baglam) {
    // komutan yerinde durur, çevreyi kolaçan eder
    const a = this.asker;
    if (!a.canli) return;
    if (this.yol) this._yuru(dt, a);
    a.konum.copy(this.konum);
    a.konum.y = this.dunya.zemin(this.konum.x, this.konum.y + 0.45, this.konum.z);
    /* çadırın tahta zemini araziden yüksek: döşemeye basar, içine gömülmez */
    a.konum.y = Math.max(a.konum.y, this.dunya.ustYuzey?.(this.konum.x, this.konum.z, a.konum.y - 0.1, a.konum.y + 0.62, 0.1) ?? -1e9); if (!this.yol) this.konum.y = a.konum.y;
    a.kok.position.copy(a.konum);
    const oyuncu = baglam.oyuncu;
    if (!this.yol && oyuncu && oyuncu.konum.distanceTo(this.konum) < 9) {
      a.hedefYaw = Math.atan2(oyuncu.konum.x - a.konum.x, oyuncu.konum.z - a.konum.z);
    } else if (!this.yol) {
      a.hedefYaw = (this.yon ?? Math.PI * 0.85) + Math.sin((baglam.zaman ?? 0) * 0.23) * 0.55;
    }
    const fark = ((a.hedefYaw - a.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    a.yaw += fark * Math.min(1, dt * 3);
    a.kok.rotation.y = a.yaw;
    a._bakisYaw = a.hedefYaw;
    if (this.yol) a.hiz.set(Math.sin(a.hedefYaw) * (this.yol.hiz ?? 1.7), 0, Math.cos(a.hedefYaw) * (this.yol.hiz ?? 1.7)); else a.hiz.set(0, 0, 0);
    a.durum = 'bekliyor';
    a._animasyon(dt, baglam.zaman ?? 0);
    a._etiketGorunurluk(baglam);
    a._canBariGuncelle({ ...baglam, kamera: baglam.kamera }, dt);
  }

  yikim() { this.asker?.yikim(); }
}

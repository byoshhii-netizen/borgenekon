/* ============================================================
   BORGENEKON — cephe gerisindeki köy ve yer altı sığınakları

   Yapıların kendisi Evler.js, AskeriYapilar.js ve Siginak.js'te
   kurulur; burası yerleşimi tutar ve dünyaya tek arayüz verir:
   engeller, siperler, etkileşimler, sığınak kapıları.
   ============================================================ */

import * as THREE from 'three';
import { SIGINAK_LISTESI } from './BunkerAlanlari.js';
import { evKur } from './Evler.js';
import { karargahKur, ambarKur } from './AskeriYapilar.js';
import { siginakKur } from './Siginak.js';
import { zeminBul } from './Mimar.js';

/* ------------------------------------------------------------
   Yapı yerleşimi
   tur: 'ev' | 'depo' (ambar) | 'karakol' (bölük karargâhı)
   ------------------------------------------------------------ */
/* aci: yapının Y eksenindeki dönüşü (radyan); küçük tutulur ki köy
   elle kurulmuş gibi dursun ama binalar yan yatmış görünmesin.
   Yerleşim denetlendi: hiçbir yapı pistin, karakolun, deponun ya da
   sığınak çukurunun üstüne binmez. */
export const YAPI_LISTESI = [
  { x: -46, z: 34, g: 12, d: 10, aci: 0.022,  kat: 2, tur: 'ev',      yatak: true,  renk: 0xdcc79f, cati: 'kirma', no: 1, ust: 'cumba', kepenk: 0x4d6a5a },
  { x: -18, z: 44, g: 10, d: 9,  aci: -0.040, kat: 1, tur: 'ev',      yatak: true,  renk: 0xc9bfa6, cati: 'besik', no: 2, ay: -1, duvar: 'tas' },
  { x: 16,  z: 34, g: 14, d: 11, aci: 0.030,  kat: 2, tur: 'karakol', yatak: true },
  { x: 67,  z: 21, g: 10, d: 9,  aci: -0.026, kat: 1, tur: 'ev',      yatak: true,  renk: 0xd8b48a, cati: 'kirma', no: 3, kepenk: 0x7a4a34 },
  { x: -44, z: 52, g: 12, d: 10, aci: 0.048,  kat: 1, tur: 'depo',    no: 0 },
  { x: -78, z: 52, g: 11, d: 10, aci: -0.052, kat: 2, tur: 'ev',      yatak: true,  renk: 0xd2c0a4, cati: 'duz', no: 4, ay: -1, ust: 'balkon', kepenk: 0x3f5f7a },
  { x: -8,  z: 16, g: 9,  d: 8,  aci: 0.014,  kat: 1, tur: 'depo',    no: 1 }
];

export class Yapilar {
  constructor(arazi) {
    this.arazi = arazi;
    this.nesne = new THREE.Group();
    this.nesne.name = 'yapilar';
    this.carpisanlar = [];
    this.siperler = [];
    this.etkilesimler = [];     // {tur, konum, metin, veri}
    this.isikKaynaklari = [];
    this.siginakGirisleri = [];
    this.siginakKapilari = [];
    this.siginakLambalari = [];
    this.komutaOdasi = null;
    this.icZeminler = [];

    for (const y of YAPI_LISTESI) {
      const { tur, duvar, yatak, ...t } = y;
      if (tur === 'depo') ambarKur(this, t);
      else if (tur === 'karakol') karargahKur(this, { ...t, yatak });
      else evKur(this, { ...t, uyku: yatak, tur: duvar ?? 'siva' });
    }
    for (const s of SIGINAK_LISTESI) {
      const { kapi, lamba, komuta } = siginakKur(this, s);
      this.siginakKapilari.push(kapi);
      this.siginakLambalari.push(...lamba);
      if (komuta) this.komutaOdasi = komuta;
      this.siginakGirisleri.push(new THREE.Vector3(s.x, this.arazi.yukseklikHam(s.x, s.z), s.z));
    }
  }

  /* ------------------------------------------------------------
     Dışarıdan kullanım
     ------------------------------------------------------------ */

  /** Oyuncunun yakınındaki etkileşim noktası. */
  etkilesimBul(konum) {
    let enIyi = null, enIyiMesafe = Infinity;
    for (const e of this.etkilesimler) {
      if (e.pasif) continue;
      const m = konum.distanceTo(e.konum);
      if (m < e.yaricap && m < enIyiMesafe) { enIyiMesafe = m; enIyi = e; }
    }
    /* sığınak kapısı: F ile aç/kapa */
    for (const k of this.siginakKapilari) {
      if (k.kirik) continue;
      const m = konum.distanceTo(k.dunyaKonum);
      if (m < 2.8 && m < enIyiMesafe) {
        enIyiMesafe = m;
        enIyi = {
          tur: 'siginakKapisi', kapi: k, konum: k.dunyaKonum,
          yaricap: 2.8, metin: `${k.no} NUMARALI SIĞINAK · ${k.durumMetni}`
        };
      }
    }
    return enIyi;
  }

  /** Sığınak kapılarının hareketi. Engel kutuları kalıcıdır
      (açıkken pasif); listeyi yeniden kurmak gerekmez. */
  kapilariGuncelle(dt) {
    for (const k of this.siginakKapilari) k.guncelle(dt);
    return false;
  }

  /** Mermi isabetinde kapıya hasar. */
  kapiVur(nokta, hasar) {
    for (const k of this.siginakKapilari) {
      if (k.acik || k.kirik) continue;
      if (nokta.distanceTo(k.dunyaKonum) > 2.6) continue;
      return { kapi: k, parcalandi: k.hasarAl(hasar) };
    }
    return null;
  }

  /** Zemin kotunu, içinde bulunulan yapının döşemesine yükseltir. */
  zemin(x, y, z) { return zeminBul(this.icZeminler, x, y, z); }

  yikim() { this.nesne.traverse((n) => n.geometry?.dispose?.()); }
}

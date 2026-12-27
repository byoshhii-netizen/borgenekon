/* ============================================================
   Kapilar.js — ÇALIŞAN KAPILAR

   Eskiden köydeki, kışladaki, kasabadaki kapılar yana dönük
   sabit birer tahtaydı. Artık her kapı gerçek:
     · F ile açılır, F ile kapanır; açanın tersine döner.
     · Kapalıyken geçilmez, arkası görülmez, mermi kanada saplanır.
     · Asker, düşman, kasabalı yaklaşınca kapıyı kendisi açar,
       arkasından kapanır: kimse kapıya dayanıp kalmaz.
     · Kapı ağzında biri dururken kapanmaz.

   Kapı kutuları dünya ızgarasına bir kez yazılır; açılınca kutu
   `pasif` olur. Listeyi yeniden kurmak gerekmez.
   ============================================================ */

import { kipirdar } from '../core/Dugum.js';
import * as THREE from 'three';
import { ses } from '../core/Audio.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from './YapiMalzeme.js';

/** Dünya kurulurken yapıların kapılarını yazdığı ortak liste. */
export const kapiKaydi = { liste: [], sifirla() { this.liste = []; } };

const GEO = new Map();

/* Kanat: menteşe z=0, x=0; +X yönünde g kadar uzanır; alt y=0. */
function kanatKur(tur, g, h, renk) {
  const an = [tur, g.toFixed(3), h.toFixed(3), renk].join('|');
  let v = GEO.get(an);
  if (v) return v;
  const K = new Kurucu(KATMAN), o = g / 2, koyu = 0x2c2a27, t = 0.055;
  const kol = (y, x, f = 0xb9a878) => {
    for (const s of [-1, 1]) {
      K.kutu(0.045, 0.2, 0.012, x, y, s * (t / 2 + 0.006), 'metal', f);
      K.cubuk([x, y + 0.03, s * (t / 2)], [x, y + 0.03, s * (t / 2 + 0.05)], 0.011, 'metal', f);
      K.cubuk([x, y + 0.03, s * (t / 2 + 0.05)], [x - 0.12, y + 0.025, s * (t / 2 + 0.05)], 0.0105, 'metal', f);
    }
    K.kutu(0.02, 0.05, 0.03, x + 0.03, y + 0.02, 0, 'metal', 0x8d8674);
  };
  const mentese = () => { for (const y of [0.22, h / 2, h - 0.22]) K.silindir(0.016, 0.016, 0.11, 0, y, 0, 'metal', 0x6d6a62, { s: 7 }); };

  if (tur === 'ahsap' || tur === 'oda') {
    /* çerçeve + iki kabartma ayna */
    const b = 0.13;
    K.kutu(b, h, t, b / 2, h / 2, 0, 'cila', renk).kutu(b, h, t, g - b / 2, h / 2, 0, 'cila', renk);
    for (const [y, e] of [[0.11, 0.22], [h * 0.44, 0.15], [h - 0.075, 0.15]]) K.kutu(g - 2 * b, e, t, o, y, 0, 'cila', renk);
    for (const [a, c] of [[0.22, h * 0.44 - 0.075], [h * 0.44 + 0.075, h - 0.15]]) {
      K.kutu(g - 2 * b, c - a, 0.022, o, (a + c) / 2, 0, 'cila', renk, { dip: 0.8 });
      K.kutu(g - 2 * b - 0.12, c - a - 0.12, 0.04, o, (a + c) / 2, 0, 'cila', renk);
    }
    kol(h * 0.46, g - 0.065); mentese();
    if (tur === 'ahsap') K.kutu(g - 0.02, 0.16, t + 0.012, o, 0.08, 0, 'metal', 0x7c7566);
  } else if (tur === 'camli') {
    const b = 0.085;
    K.kutu(b, h, t, b / 2, h / 2, 0, 'saten', renk).kutu(b, h, t, g - b / 2, h / 2, 0, 'saten', renk);
    K.kutu(g - 2 * b, 0.34, t, o, 0.17, 0, 'saten', renk).kutu(g - 2 * b, 0.1, t, o, h - 0.05, 0, 'saten', renk);
    K.kutu(g - 2 * b, 0.05, t, o, h * 0.5, 0, 'saten', renk);
    K.yaprak(g - 2 * b, h - 0.44, o, 0.34 + (h - 0.44) / 2, 0, 'cam', 0x9fc0cc, { alfa: 0.26 });
    for (const s of [-1, 1]) K.cubuk([g - 0.13, h * 0.4, s * 0.07], [g - 0.13, h * 0.62, s * 0.07], 0.014, 'metal', 0xb8b4aa), K.cubuk([g - 0.13, h * 0.42, 0], [g - 0.13, h * 0.42, s * 0.07], 0.01, 'metal', 0xb8b4aa), K.cubuk([g - 0.13, h * 0.6, 0], [g - 0.13, h * 0.6, s * 0.07], 0.01, 'metal', 0xb8b4aa);
    mentese();
  } else if (tur === 'demir') {
    /* sac kapı: kabartma baklava, üstte buzlu cam */
    K.kutu(g, h, 0.045, o, h / 2, 0, 'saten', renk, { dip: 0.8 });
    for (const s of [-1, 1]) {
      const z = s * 0.027;
      K.kutu(g - 0.14, 0.035, 0.014, o, 0.12, z, 'saten', renk).kutu(g - 0.14, 0.035, 0.014, o, h - 0.1, z, 'saten', renk);
      K.kutu(0.035, h - 0.2, 0.014, 0.08, h / 2, z, 'saten', renk).kutu(0.035, h - 0.2, 0.014, g - 0.08, h / 2, z, 'saten', renk);
      K.kutu(g - 0.14, 0.035, 0.014, o, h * 0.55, z, 'saten', renk);
      for (let i = 0; i < 3; i++) K.kutu(0.22, 0.22, 0.02, o, h * (0.14 + i * 0.13), z, 'saten', renk, { rz: Math.PI / 4 });
      K.kutu(g * 0.46, h * 0.28, 0.008, o, h * 0.76, z * 0.9, 'parlak', 0x7f8f92);
      for (let i = 0; i < 4; i++) K.kutu(0.014, h * 0.3, 0.014, o + (i - 1.5) * g * 0.12, h * 0.76, z * 1.25, 'metal', koyu);
    }
    kol(h * 0.47, g - 0.09, 0x8f8b80); mentese();
  } else if (tur === 'celik') {
    /* askerî çelik kapı: kaburga, perçin, sürgü kolu */
    K.kutu(g, h, 0.07, o, h / 2, 0, 'saten', renk, { dip: 0.78 });
    for (const s of [-1, 1]) {
      const z = s * 0.045;
      for (const y of [0.1, h * 0.36, h * 0.66, h - 0.1]) K.kutu(g - 0.08, 0.09, 0.025, o, y, z, 'saten', renk);
      for (const x of [0.07, g - 0.07]) K.kutu(0.08, h - 0.06, 0.022, x, h / 2, z, 'saten', renk);
      for (let i = 0; i < 7; i++) for (const x of [0.07, g - 0.07]) K.kure(0.012, x, 0.16 + i * (h - 0.32) / 6, z + s * 0.012, 'metal', 0x8b8a84, { s: 6 });
    }
    kol(h * 0.5, g - 0.12, 0x9a9688); mentese();
  } else if (tur === 'sac') {
    /* depo kanadı: oluklu sac + köşebent çapraz */
    K.kutu(g, h, 0.03, o, h / 2, 0, 'boyaSac', renk, { dip: 0.75 });
    for (const s of [-1, 1]) {
      const z = s * 0.03;
      for (const y of [0.06, h / 2, h - 0.06]) K.kutu(g, 0.08, 0.035, o, y, z, 'metal', 0x55564f);
      for (const x of [0.04, g - 0.04]) K.kutu(0.08, h, 0.035, x, h / 2, z, 'metal', 0x55564f);
      for (const [a, c] of [[0.06, h / 2], [h / 2, h - 0.06]]) K.cubuk([0.06, a, z], [g - 0.06, c, z], 0.018, 'metal', 0x55564f);
    }
    K.kutu(0.05, 0.34, 0.12, g - 0.16, h * 0.45, 0, 'metal', 0x8b8674);
  } else {
    /* tel kapı / bahçe */
    for (const [w, hh, x, y] of [[0.05, h, 0.025, h / 2], [0.05, h, g - 0.025, h / 2], [g, 0.05, o, 0.05], [g, 0.05, o, h - 0.025], [g, 0.04, o, h * 0.5]]) K.kutu(w, hh, 0.04, x, y, 0, 'metal', renk);
    for (let x = 0.14; x < g - 0.06; x += 0.11) K.cubuk([x, 0.05, 0], [x, h, 0], 0.008, 'metal', renk, { s: 5 });
  }
  const kap = new THREE.Group();
  K.bitir(kap, yapiMalzemeleri(), { ad: 'kapi' });
  v = kap.children.map((m) => ({ geo: m.geometry, mal: m.material, golge: m.castShadow }));
  GEO.set(an, v);
  return v;
}

const YEREL = new THREE.Vector3();

export class Kapi {
  /**
   * @param {THREE.Object3D} ebeveyn yapı grubu
   * @param {object} s {x,y,z: açıklığın alt orta noktası (yerel), yon: duvar dönüşü,
   *   g,h, tur, renk, cift, acik, surgu (yana kayar), otomatik (yaklaşınca açılır), ad}
   */
  constructor(ebeveyn, { x, y, z, yon = 0, g, h, tur = 'ahsap', renk = 0x6b4a2c, cift = false, acik = false, surgu = false, otomatik = false, ad = 'KAPI', kalin = 0.14, sinir = 1.72 }) {
    Object.assign(this, { g, h, tur, ad, surgu, otomatik, sinir });
    this.kok = new THREE.Group();
    this.kok.position.set(x, y, z); this.kok.rotation.y = yon;
    this.kok.name = 'kapi';
    ebeveyn.add(this.kok);
    this.kanatlar = [];
    const kg = cift ? g / 2 : g;
    for (const s of cift ? [1, -1] : [1]) {
      const p = new THREE.Group();
      p.position.set(-s * g / 2, 0, 0);
      const ic = new THREE.Group(); if (s < 0) ic.rotation.y = Math.PI;
      for (const { geo, mal, golge } of kanatKur(tur, kg - 0.012, h - 0.02, renk)) {
        const m = new THREE.Mesh(geo, mal); m.castShadow = golge; m.receiveShadow = true;
        m.position.y = 0.012;
        m.userData.golgeKorumali = golge; m.userData.birlestirme = false; ic.add(m);
      }
      p.add(ic); this.kok.add(p);
      this.kanatlar.push({ p, s });
    }
    this.acik = acik; this.oran = acik ? 1 : 0; this.yonu = 1; this.bekleme = 0; this.kisiAcik = false;
    ebeveyn.updateWorldMatrix(true, false); this.kok.updateWorldMatrix(true, false);
    this.konum = new THREE.Vector3(0, 0, 0).applyMatrix4(this.kok.matrixWorld);
    this.ters = this.kok.matrixWorld.clone().invert();
    const e = this.kok.matrixWorld.elements, aci = Math.atan2(e[8], e[10]), c = Math.abs(Math.cos(aci)), sn = Math.abs(Math.sin(aci));
    const yx = g / 2, yz = kalin / 2;
    /** Kalıcı engel kutusu; açıkken pasif. */
    this.kutu = {
      min: new THREE.Vector3(this.konum.x - yx * c - yz * sn, this.konum.y - 0.05, this.konum.z - yx * sn - yz * c),
      max: new THREE.Vector3(this.konum.x + yx * c + yz * sn, this.konum.y + h, this.konum.z + yx * sn + yz * c),
      aciY: aci, mx: this.konum.x, mz: this.konum.z, yx, yz, kapi: this, pasif: acik
    };
    this._uygula();
    kapiKaydi.liste.push(this);
  }

  get metin() { return this.acik ? 'KAPIYI KAPAT' : 'KAPIYI AÇ'; }

  /** Kapının hangi yanındayız? +1 dış (+Z), -1 iç */
  yan(konum) { return YEREL.copy(konum).applyMatrix4(this.ters).z >= 0 ? 1 : -1; }

  ac(konum) { if (this.acik) return; if (!this._canli) { this._canli = true; for (const { p } of this.kanatlar) kipirdar(p); } if (konum && this.oran < 0.05) this.yonu = this.yan(konum); this.acik = true; this.kutu.pasif = true; this.hareketli = true; this._ses(true); }
  kapat() { if (!this.acik) return; this.acik = false; this.hareketli = true; this._ses(false); }
  _ses(a) { ses.kapi?.(this.tur === 'celik' || this.tur === 'demir' || this.tur === 'sac' ? 'demir' : this.tur === 'camli' ? 'cam' : 'ahsap', a, this.konum); }
  /** F tuşu. */
  degistir(konum) { this.kisiAcik = false; if (this.acik) this.kapat(); else this.ac(konum); return this.acik; }

  /** Kapı ağzında duran var mı? */
  agizda(konum, pay = 0.42) {
    if (Math.abs(konum.y - this.konum.y) > 1.6) return false;
    YEREL.copy(konum).applyMatrix4(this.ters);
    return Math.abs(YEREL.x) < this.g / 2 + 0.1 && Math.abs(YEREL.z) < pay;
  }

  _uygula() {
    const t = this.oran, e = t * t * (3 - 2 * t);
    for (const { p, s } of this.kanatlar) {
      if (this.surgu) p.position.x = -s * (this.g / 2 + e * (this.kanatlar.length > 1 ? this.g / 2 : this.g) * 0.94);
      else p.rotation.y = s * this.yonu * e * this.sinir;
    }
  }

  guncelle(dt, engelVar) {
    if (!this.hareketli) return;
    if (!this.acik && this.oran > 0 && engelVar) { this.acik = true; this.kutu.pasif = true; return; }
    const h = this.acik ? 1 : 0, hiz = this.surgu ? 1.5 : 2.3;
    this.oran = h > this.oran ? Math.min(1, this.oran + dt * hiz) : Math.max(0, this.oran - dt * hiz);
    this._uygula();
    if (!this.acik && this.oran < 0.35) this.kutu.pasif = false;
    if (this.oran === h) this.hareketli = false;
  }
}

/** Dünyanın bütün kapıları: ızgaralı arama, otomatik açılma. */
export class KapiYonetici {
  constructor(liste) {
    this.liste = liste;
    this.hucre = new Map();
    for (const k of liste) {
      const a = Math.floor(k.konum.x / 8) + ',' + Math.floor(k.konum.z / 8);
      if (!this.hucre.has(a)) this.hucre.set(a, []);
      this.hucre.get(a).push(k);
    }
    this._t = 0; this._acik = new Set();
  }

  get carpisanlar() { return this.liste.map((k) => k.kutu); }

  *yakin(x, z) {
    const a = Math.floor(x / 8), b = Math.floor(z / 8);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = this.hucre.get((a + i) + ',' + (b + j)); if (L) for (const k of L) if (!k.yikik) yield k; }
  }

  /** Oyuncunun baktığı, eli yeten kapı. */
  bul(konum, yaw = null, uygun = null) {
    let en = null, d = 2.1;
    for (const k of this.yakin(konum.x, konum.z)) {
      if (k.otomatik || Math.abs(konum.y - k.konum.y) > 1.7) continue;
      const dx = k.konum.x - konum.x, dz = k.konum.z - konum.z, u = Math.hypot(dx, dz) - Math.max(0, k.g / 2 - 0.6);
      if (u > d) continue;
      if (yaw !== null && u > 0.5 && (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / (Math.hypot(dx, dz) || 1) < 0.35) continue;
      if (uygun && !uygun(k)) continue;
      en = k; d = u;
    }
    return en;
  }

  /** @param {Array<{konum}>[]} gruplar oyuncu dışındaki kişiler */
  guncelle(dt, oyuncu, gruplar) {
    this._t -= dt;
    if (this._t <= 0) {
      this._t = 0.12;
      const tut = new Set();
      const bak = (p, oyuncuMu) => {
        for (const k of this.yakin(p.x, p.z)) {
          if (Math.abs(p.y - k.konum.y) > 1.9) continue;
          if (oyuncuMu && !k.otomatik) { if (k.agizda(p, 0.5)) tut.add(k); continue; }
          const u = Math.hypot(k.konum.x - p.x, k.konum.z - p.z);
          if (u > (k.otomatik ? 2.6 : 1.9) + Math.max(0, k.g / 2 - 0.6)) continue;
          tut.add(k);
          if (!k.acik) { k.ac(p); k.kisiAcik = true; this._acik.add(k); }
        }
      };
      if (oyuncu) bak(oyuncu, true);
      for (const G of gruplar) for (const k of G) if (k?.konum && k.canli !== false) bak(k.konum, false);
      for (const k of this._acik) {
        if (!k.kisiAcik || !k.acik) { this._acik.delete(k); continue; }
        if (tut.has(k)) { k.bekleme = 1.4; continue; }
        k.bekleme -= 0.12;
        if (k.bekleme <= 0) { k.kapat(); this._acik.delete(k); }
      }
      this._tut = tut;
    }
    for (const k of this.liste) if (k.hareketli) { k.guncelle(dt, this._tut?.has(k)); if (!k.hareketli) this.durdu?.(k); }
  }
}

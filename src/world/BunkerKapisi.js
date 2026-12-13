/* ============================================================
   BunkerKapisi.js — SIĞINAK ÇELİK KAPISI

   Sığınağa eskiden toprakla kaplı bir ağızdan giriliyordu;
   uzaktan şekilsiz kara bir kütle gibi duruyordu. Yerine gerçek
   bir sığınak kapısı: iki kanatlı, takviye kaburgalı, çarkı ve
   menteşeleri olan çelik blok kapı.

   Davranış
   --------
   · Normalde AÇIK durur, kanatlar duvara yaslanır.
   · Yanına gidip F'ye basınca kapanır, bir daha basınca açılır.
   · Kapalı kapı mermi yer. Canı bittiğinde PARÇALANIR: kanatlar
     menteşelerinden kopar, yere devrilir ve bir daha kapanmaz —
     sığınağa kapısız girilir.
   ============================================================ */

import * as THREE from 'three';
import { yaklas } from '../core/Utils.js';

const KANAT_CAN = 420;          // kapalı kapının dayanımı

export class SiginakKapisi {
  /**
   * @param {THREE.Group} ebeveyn sığınak grubu (yerel eksen)
   * @param {object} malzemeler
   * @param {object} s {x, kapiG, kapiY, no, dunyaKonum}
   */
  constructor(ebeveyn, malzemeler, { x, kapiG, kapiY, no, dunyaKonum, aci }) {
    this.no = no;
    this.kapiG = kapiG;
    this.kapiY = kapiY;
    this.dunyaKonum = dunyaKonum.clone();
    this.aci = aci;

    this.acik = true;
    this.kirik = false;
    this.can = KANAT_CAN;
    this.oran = 1;              // 1 tam açık, 0 tam kapalı
    this.hedefOran = 1;

    const celik = new THREE.MeshStandardMaterial({
      color: 0x4a4e52, roughness: 0.52, metalness: 0.78
    });
    const celikKoyu = new THREE.MeshStandardMaterial({
      color: 0x33373a, roughness: 0.6, metalness: 0.7
    });
    const sari = new THREE.MeshStandardMaterial({
      color: 0xb8902e, roughness: 0.55, metalness: 0.5
    });
    this.malzemeler = { celik, celikKoyu, sari };

    this.kok = new THREE.Group();
    this.kok.position.set(x, 0, 0);
    ebeveyn.add(this.kok);

    const yariG = kapiG / 2;
    const kanatG = yariG + 0.04;     // ortada hafif bindirme

    this.kanatlar = [];
    for (const yon of [-1, 1]) {
      /* Menteşe sütunu: kanat bunun etrafında döner. */
      const mentese = new THREE.Group();
      mentese.position.set(0, 0, yon * yariG);
      this.kok.add(mentese);

      const kanat = new THREE.Group();
      mentese.add(kanat);

      /* ana levha — menteşeden içeri doğru uzanır */
      const levha = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, kapiY - 0.06, kanatG), celik);
      levha.position.set(0, (kapiY - 0.06) / 2, -yon * kanatG / 2);
      levha.castShadow = levha.receiveShadow = true;
      kanat.add(levha);

      /* yatay takviye kaburgaları */
      for (let i = 0; i < 3; i++) {
        const kab = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.16, kanatG - 0.12), celikKoyu);
        kab.position.set(-0.1, 0.42 + i * 0.68, -yon * kanatG / 2);
        kanat.add(kab);
      }
      /* dikey kaburga */
      const dikey = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, kapiY - 0.3, 0.14), celikKoyu);
      dikey.position.set(-0.1, (kapiY - 0.06) / 2, -yon * (kanatG - 0.2));
      kanat.add(dikey);

      /* menteşe mafsalları */
      for (const h of [0.35, kapiY * 0.55, kapiY - 0.3]) {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.075, 0.2, 10), celikKoyu);
        m.position.set(0, h, 0);
        mentese.add(m);
      }

      /* çark ve kol — yalnız bir kanatta */
      if (yon === 1) {
        const cark = new THREE.Mesh(
          new THREE.TorusGeometry(0.21, 0.035, 6, 18), sari);
        cark.rotation.y = Math.PI / 2;
        cark.position.set(-0.11, kapiY * 0.52, -yon * (kanatG - 0.42));
        kanat.add(cark);
        for (let i = 0; i < 4; i++) {
          const kol = new THREE.Mesh(
            new THREE.BoxGeometry(0.035, 0.035, 0.4), sari);
          kol.rotation.x = (i / 4) * Math.PI;
          kol.position.copy(cark.position);
          kanat.add(kol);
        }
        this.cark = cark;
      }

      /* uyarı şeridi */
      const serit = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.12, kanatG - 0.3), sari);
      serit.position.set(-0.08, kapiY - 0.5, -yon * kanatG / 2);
      kanat.add(serit);

      kanat.userData.birlestirme = false;
      mentese.userData.birlestirme = false;
      this.kanatlar.push({ mentese, kanat, yon });
    }

    /* kapı çerçevesi: her zaman durur */
    const cerceve = new THREE.Group();
    this.kok.add(cerceve);
    for (const yon of [-1, 1]) {
      const s2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, kapiY + 0.2, 0.26), celikKoyu);
      s2.position.set(0, (kapiY + 0.2) / 2, yon * (yariG + 0.12));
      s2.castShadow = true;
      cerceve.add(s2);
    }
    const ust = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.26, kapiG + 0.5), celikKoyu);
    ust.position.set(0, kapiY + 0.1, 0);
    cerceve.add(ust);
    /* eşik */
    const esik = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.09, kapiG + 0.5), celikKoyu);
    esik.position.set(0, 0.045, 0);
    cerceve.add(esik);

    this._aciyiUygula(1);
  }

  /** @returns {boolean} kapı artık işlevsiz mi */
  get calismiyor() { return this.kirik; }

  get durumMetni() {
    if (this.kirik) return 'KAPI PARÇALANDI';
    return this.acik ? 'KAPIYI KAPAT' : 'KAPIYI AÇ';
  }

  /** F ile aç/kapa. @returns {string|null} oyuncuya gösterilecek metin */
  degistir() {
    if (this.kirik) return null;
    this.acik = !this.acik;
    this.hedefOran = this.acik ? 1 : 0;
    return this.acik ? 'KAPI AÇILDI' : 'KAPI KAPANDI';
  }

  /**
   * Kapalı kapıya isabet.
   * @returns {boolean} bu vuruşla parçalandı mı
   */
  hasarAl(hasar) {
    if (this.kirik || this.acik) return false;
    this.can -= hasar;
    /* vurulan kanat sarsılır */
    this._sarsinti = 0.14;
    if (this.can > 0) return false;
    this.parcala();
    return true;
  }

  /** Kanatlar menteşelerinden kopar ve devrilir. */
  parcala() {
    if (this.kirik) return;
    this.kirik = true;
    this.acik = true;
    this.hedefOran = 1;
    for (const k of this.kanatlar) {
      k.kopuk = true;
      k.dusmeHizi = 0;
      k.yatma = 0;
      k.savrulma = (Math.random() - 0.5) * 0.5;
      for (const c of k.kanat.children) {
        if (c.material && c.material.color) {
          c.material = c.material.clone();
          c.material.color.multiplyScalar(0.72);
          c.material.roughness = Math.min(1, (c.material.roughness ?? 0.5) + 0.25);
        }
      }
    }
  }

  _aciyiUygula(oran) {
    for (const k of this.kanatlar) {
      if (k.kopuk) continue;
      /* oran 1: duvara yaslı (90°), oran 0: kapalı (0°) */
      k.mentese.rotation.y = -k.yon * oran * (Math.PI / 2);
    }
  }

  guncelle(dt) {
    if (!this.kirik) {
      this.oran = yaklas(this.oran, this.hedefOran, 3.2, dt);
      this._aciyiUygula(this.oran);
      if (this._sarsinti > 0) {
        this._sarsinti = Math.max(0, this._sarsinti - dt * 0.9);
        const t = Math.sin(performance.now() * 0.05) * this._sarsinti;
        for (const k of this.kanatlar) k.mentese.rotation.y += t * 0.12;
      }
      if (this.cark) this.cark.rotation.x += (1 - this.oran) * dt * 2.4;
      return;
    }
    /* parçalanmış kanatlar devrilir */
    for (const k of this.kanatlar) {
      if (k.yatma >= 1) continue;
      k.dusmeHizi += dt * 2.4;
      k.yatma = Math.min(1, k.yatma + k.dusmeHizi * dt);
      k.mentese.rotation.y = -k.yon * (Math.PI / 2) * (1 - k.yatma * 0.35);
      k.kanat.rotation.z = -k.yatma * (Math.PI / 2 - 0.1);
      k.kanat.rotation.x = k.savrulma * k.yatma;
      k.kanat.position.y = -k.yatma * 0.05;
    }
  }

  /** Kapalıyken geçilmez; açıkken ve kırıkken serbest. */
  carpisanVer(taban) {
    if (this.acik || this.kirik || this.oran > 0.12) return null;
    const c = Math.cos(this.aci), s = Math.sin(this.aci);
    const yx = 0.3, yz = this.kapiG / 2 + 0.1;
    return {
      min: new THREE.Vector3(
        this.dunyaKonum.x - (yx * Math.abs(c) + yz * Math.abs(s)),
        taban,
        this.dunyaKonum.z - (yx * Math.abs(s) + yz * Math.abs(c))),
      max: new THREE.Vector3(
        this.dunyaKonum.x + (yx * Math.abs(c) + yz * Math.abs(s)),
        taban + this.kapiY,
        this.dunyaKonum.z + (yx * Math.abs(s) + yz * Math.abs(c))),
      aciY: this.aci, mx: this.dunyaKonum.x, mz: this.dunyaKonum.z,
      yx, yz, kapi: this
    };
  }

  durumuVer() {
    return { no: this.no, acik: this.acik, kirik: this.kirik, can: this.can };
  }

  durumuYukle(d) {
    if (!d) return;
    this.can = d.can ?? KANAT_CAN;
    if (d.kirik) { this.parcala(); for (const k of this.kanatlar) k.yatma = 1; this.guncelle(0.016); return; }
    this.acik = d.acik !== false;
    this.hedefOran = this.acik ? 1 : 0;
    this.oran = this.hedefOran;
    this._aciyiUygula(this.oran);
  }
}

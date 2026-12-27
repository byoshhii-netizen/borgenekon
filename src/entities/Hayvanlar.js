/* ============================================================
   Hayvanlar.js — KASABA VE KIR HAYVANLARI

   Kasabayı ve çevresini canlı kılan hayvanlar:
     · sokak köpeği   — kaldırımda dolaşır, durur, koklar
     · sokak kedisi   — duvar dibinde yatar, kalkar, gezinir
     · koyun          — kasaba dışında küçük sürü hâlinde otlar
     · tavuk          — avluda eşelenir
     · karga          — direğe konar, havalanır, daire çizer

   Hepsi düşük maliyetli: tek bir birleştirilmiş gövde (merge),
   iskelet yok, basit salınım animasyonu. Çarpışma kutusu yok —
   oyuncunun içinden geçmesi hiçbir şeyi bozmaz, ama oyuncu
   yaklaşınca kaçarlar. Vurulamazlar: bu oyunda hayvan
   öldürülmez.
   ============================================================ */

import * as THREE from 'three';
import { grubuBirlestir } from '../core/Birlestir.js';
import { rastgele, rastgeleSec } from '../core/Utils.js';

/* ------------------------------------------------------------
   Tür tanımları
   ------------------------------------------------------------ */
export const HAYVAN_TURLERI = {
  kopek: {
    ad: 'sokak köpeği', hiz: 1.5, kacisHizi: 3.4, urkeklik: 5.5,
    bekleme: [3, 9], govde: { u: 0.78, g: 0.3, y: 0.34 },
    renkler: [0xb08b5e, 0x7d6549, 0x4d4239, 0xd2bb94]
  },
  kedi: {
    ad: 'kedi', hiz: 1.1, kacisHizi: 4.2, urkeklik: 3.6,
    bekleme: [5, 14], govde: { u: 0.44, g: 0.19, y: 0.2 },
    renkler: [0x8d8378, 0x3a3733, 0xc4a98a, 0xd9d4ca]
  },
  koyun: {
    ad: 'koyun', hiz: 0.65, kacisHizi: 2.2, urkeklik: 7,
    bekleme: [6, 16], govde: { u: 0.82, g: 0.42, y: 0.44 },
    renkler: [0xdedacb, 0xcfc8b4, 0xe6e2d6]
  },
  tavuk: {
    ad: 'tavuk', hiz: 0.8, kacisHizi: 2.6, urkeklik: 3,
    bekleme: [2, 6], govde: { u: 0.3, g: 0.2, y: 0.22 },
    renkler: [0xd9c9a8, 0xb5603a, 0x3a342e, 0xe8e2d4]
  }
};

/* Malzeme önbelleği: aynı renk tek malzemede toplanır, böylece
   birleştirme sonrası hayvan başına iki çizim çağrısı kalır. */
const _malzemeler = new Map();
function _malzeme(renk, puruz) {
  const anahtar = renk + '|' + puruz;
  let m = _malzemeler.get(anahtar);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: renk, roughness: puruz, metalness: 0.02 });
    _malzemeler.set(anahtar, m);
  }
  return m;
}

/* ============================================================
   Tek hayvan
   ============================================================ */
class Hayvan {
  constructor(turAnahtari, arazi, merkez, yaricap, engeller = []) {
    this.turAnahtari = turAnahtari;
    this.tur = HAYVAN_TURLERI[turAnahtari];
    this.arazi = arazi;
    this.engeller = engeller;
    this.merkez = merkez.clone();
    this.yaricap = yaricap;

    this.konum = new THREE.Vector3();
    this.hedef = new THREE.Vector3();
    this.yon = rastgele(0, Math.PI * 2);
    this.durum = 'bekle';            // bekle | yuru | kac
    this.sayac = rastgele(...this.tur.bekleme);
    this.adimFaz = rastgele(0, 10);

    this.kok = new THREE.Group();
    this.kok.name = 'hayvan-' + turAnahtari;
    this._govdeYap();
    this._yerlestir(merkez, yaricap);
  }

  /* --------------------------------------------------------
     Gövde
     Dört ayaklılar ortak bir iskeletten kurulur: kapsül gövde,
     dört köşeye oturan bacaklar, eğik boyun, öne doğru incelen
     kafa ve türüne göre kulak/kuyruk. Tavuğun kendi şeması var.
     -------------------------------------------------------- */
  _govdeYap() {
    const t = this.tur;
    const renk = rastgeleSec(t.renkler);
    const post = _malzeme(renk, this.turAnahtari === 'koyun' ? 0.98 : 0.86);
    const koyu = _malzeme(new THREE.Color(renk).multiplyScalar(0.58).getHex(), 0.9);
    const siyah = _malzeme(0x15130f, 0.55);

    if (this.turAnahtari === 'tavuk') { this._tavukYap(post, koyu); }
    else { this._dortAyakYap(post, koyu, siyah); }

    /* Her şey tek seferde birleştirilir: hayvan başına yalnız
       iki-üç çizim çağrısı kalır. Yürüyüş, gövdenin kendi
       salınımıyla verilir. */
    this.govde = new THREE.Group();
    for (const c of [...this.kok.children]) { this.kok.remove(c); this.govde.add(c); }
    grubuBirlestir(this.govde, { golge: { castShadow: true, receiveShadow: false } });
    this.kok.add(this.govde);
    this.bacaklar = null;
  }

  /** Köpek · kedi · koyun */
  _dortAyakYap(post, koyu, siyah) {
    const tur = this.turAnahtari;
    /* ölçüler (metre) */
    const O = {
      kopek: { boy: 0.46, cap: 0.115, bacak: 0.26, bacakCap: 0.028,
               kafa: 0.115, burun: 0.085, kulak: 'dik', kuyruk: 'yukari' },
      kedi:  { boy: 0.30, cap: 0.075, bacak: 0.17, bacakCap: 0.019,
               kafa: 0.078, burun: 0.045, kulak: 'ucgen', kuyruk: 'dik' },
      koyun: { boy: 0.50, cap: 0.165, bacak: 0.27, bacakCap: 0.03,
               kafa: 0.10, burun: 0.085, kulak: 'sarkik', kuyruk: 'kisa' }
    }[tur];

    const omuz = O.bacak + O.cap;          // gövde ekseninin yüksekliği

    /* --- gövde --- */
    const govde = new THREE.Mesh(
      new THREE.CapsuleGeometry(O.cap, O.boy - O.cap * 2, 4, 10), post);
    govde.rotation.z = Math.PI / 2;
    govde.position.set(0, omuz, 0);
    this.kok.add(govde);

    /* koyunda yün yumruları gövdeyi kabartır */
    if (tur === 'koyun') {
      for (let i = 0; i < 7; i++) {
        const y = new THREE.Mesh(new THREE.SphereGeometry(O.cap * 0.72, 7, 6), post);
        y.position.set(
          rastgele(-O.boy * 0.38, O.boy * 0.3),
          omuz + rastgele(0.02, 0.09),
          rastgele(-O.cap * 0.6, O.cap * 0.6));
        this.kok.add(y);
      }
    }
    /* göğüs genişlemesi */
    const gogus = new THREE.Mesh(new THREE.SphereGeometry(O.cap * 0.94, 8, 7), post);
    gogus.position.set(O.boy * 0.28, omuz - 0.012, 0);
    gogus.scale.set(0.8, 0.98, 0.95);
    this.kok.add(gogus);

    /* --- bacaklar: gövdenin dört köşesine, yere basar --- */
    for (const sx of [O.boy * 0.33, -O.boy * 0.33]) {
      for (const sz of [-O.cap * 0.72, O.cap * 0.72]) {
        /* üst bacak biraz kalın, alt bacak ince */
        const ust = new THREE.Mesh(
          new THREE.CylinderGeometry(O.bacakCap * 1.5, O.bacakCap * 1.05,
            O.bacak * 0.55, 6), post);
        ust.position.set(sx, O.bacak * 0.72, sz);
        this.kok.add(ust);
        const alt = new THREE.Mesh(
          new THREE.CylinderGeometry(O.bacakCap * 1.02, O.bacakCap * 0.86,
            O.bacak * 0.5, 6), koyu);
        alt.position.set(sx, O.bacak * 0.25, sz);
        this.kok.add(alt);
        /* pati / tırnak */
        const pati = new THREE.Mesh(
          new THREE.SphereGeometry(O.bacakCap * 1.15, 6, 5), koyu);
        pati.position.set(sx + 0.006, O.bacakCap * 0.9, sz);
        pati.scale.set(1.25, 0.72, 1);
        this.kok.add(pati);
      }
    }

    /* --- boyun --- */
    const boyunUzun = tur === 'koyun' ? 0.1 : 0.12;
    const boyun = new THREE.Mesh(
      new THREE.CylinderGeometry(O.cap * 0.62, O.cap * 0.82, boyunUzun, 7), post);
    boyun.position.set(O.boy * 0.46, omuz + boyunUzun * 0.34, 0);
    boyun.rotation.z = -0.62;
    this.kok.add(boyun);

    /* --- kafa: arkası geniş, buruna doğru incelir --- */
    const kafaY = omuz + boyunUzun * 0.46;
    const kafaX = O.boy * 0.52;
    const kafa = new THREE.Mesh(
      new THREE.CylinderGeometry(O.kafa * 0.52, O.kafa * 0.68, O.kafa, 7),
      tur === 'koyun' ? koyu : post);
    kafa.rotation.z = Math.PI / 2;
    kafa.position.set(kafaX, kafaY, 0);
    kafa.scale.set(1, 1, 0.92);
    this.kok.add(kafa);

    /* burun / ağız: kafadan öne uzanan incelen kısım */
    const burun = new THREE.Mesh(
      new THREE.CylinderGeometry(O.kafa * 0.3, O.kafa * 0.46, O.burun, 7),
      tur === 'koyun' ? koyu : post);
    burun.rotation.z = Math.PI / 2;
    burun.position.set(kafaX + O.kafa * 0.5 + O.burun * 0.42, kafaY - O.kafa * 0.1, 0);
    this.kok.add(burun);

    /* siyah burun ucu */
    const ucu = new THREE.Mesh(new THREE.SphereGeometry(O.kafa * 0.17, 6, 5), siyah);
    ucu.position.set(kafaX + O.kafa * 0.5 + O.burun * 0.88, kafaY - O.kafa * 0.1, 0);
    this.kok.add(ucu);

    /* gözler */
    for (const sz of [-1, 1]) {
      const g = new THREE.Mesh(new THREE.SphereGeometry(O.kafa * 0.1, 5, 4), siyah);
      g.position.set(kafaX + O.kafa * 0.3, kafaY + O.kafa * 0.16, sz * O.kafa * 0.35);
      this.kok.add(g);
    }

    /* kulaklar */
    for (const sz of [-1, 1]) {
      let k;
      if (O.kulak === 'ucgen') {
        k = new THREE.Mesh(new THREE.ConeGeometry(O.kafa * 0.26, O.kafa * 0.42, 4), post);
        k.position.set(kafaX - O.kafa * 0.1, kafaY + O.kafa * 0.52, sz * O.kafa * 0.36);
        k.rotation.z = sz * 0.1;
      } else if (O.kulak === 'dik') {
        k = new THREE.Mesh(new THREE.ConeGeometry(O.kafa * 0.22, O.kafa * 0.5, 4), koyu);
        k.position.set(kafaX - O.kafa * 0.16, kafaY + O.kafa * 0.56, sz * O.kafa * 0.4);
        k.rotation.x = sz * 0.22;
      } else {
        /* sarkık kulak: aşağı bakan yassı koni */
        k = new THREE.Mesh(new THREE.ConeGeometry(O.kafa * 0.2, O.kafa * 0.56, 4), koyu);
        k.position.set(kafaX - O.kafa * 0.14, kafaY + O.kafa * 0.16, sz * O.kafa * 0.56);
        k.rotation.x = sz * -2.2;
        k.scale.set(0.7, 1, 1);
      }
      this.kok.add(k);
    }

    /* --- kuyruk --- */
    if (O.kuyruk === 'dik') {
      /* kedi: dikine kalkan ince kuyruk */
      const boy = O.boy * 0.62;
      const k = new THREE.Mesh(
        new THREE.CylinderGeometry(O.cap * 0.18, O.cap * 0.3, boy, 6), post);
      k.position.set(-O.boy * 0.46, omuz + boy * 0.42, 0);
      k.rotation.z = 0.3;
      this.kok.add(k);
      const uc = new THREE.Mesh(new THREE.SphereGeometry(O.cap * 0.19, 6, 5), koyu);
      uc.position.set(-O.boy * 0.46 - Math.sin(0.3) * boy * 0.5,
        omuz + boy * 0.42 + Math.cos(0.3) * boy * 0.5, 0);
      this.kok.add(uc);
    } else if (O.kuyruk === 'yukari') {
      /* köpek: yukarı kıvrık kuyruk */
      const k = new THREE.Mesh(
        new THREE.CylinderGeometry(O.cap * 0.17, O.cap * 0.3, O.boy * 0.42, 6), post);
      k.position.set(-O.boy * 0.5, omuz + O.boy * 0.14, 0);
      k.rotation.z = 0.95;
      this.kok.add(k);
    } else {
      /* koyun: kısa püskül */
      const k = new THREE.Mesh(new THREE.SphereGeometry(O.cap * 0.42, 6, 5), post);
      k.position.set(-O.boy * 0.5, omuz - O.cap * 0.3, 0);
      this.kok.add(k);
    }
  }

  /** Tavuk */
  _tavukYap(post, koyu) {
    const bacak = 0.11, cap = 0.088;
    const govdeY = bacak + cap * 0.92;
    const sari = _malzeme(0xd8a63f, 0.6);
    const kirmizi = _malzeme(0xb33a2c, 0.7);

    /* gövde: yumurta */
    const govde = new THREE.Mesh(new THREE.SphereGeometry(cap, 10, 8), post);
    govde.scale.set(1.28, 1, 0.94);
    govde.position.set(0, govdeY, 0);
    this.kok.add(govde);

    /* kanat kabartısı */
    for (const sz of [-1, 1]) {
      const kn = new THREE.Mesh(new THREE.SphereGeometry(cap * 0.52, 6, 5), koyu);
      kn.scale.set(1.5, 0.75, 0.42);
      kn.position.set(-cap * 0.1, govdeY + cap * 0.08, sz * cap * 0.86);
      this.kok.add(kn);
    }

    /* boyun + kafa */
    const boyun = new THREE.Mesh(
      new THREE.CylinderGeometry(cap * 0.28, cap * 0.4, cap * 0.62, 6), post);
    boyun.position.set(cap * 0.78, govdeY + cap * 0.6, 0);
    boyun.rotation.z = -0.3;
    this.kok.add(boyun);

    const kafa = new THREE.Mesh(new THREE.SphereGeometry(cap * 0.37, 7, 6), post);
    kafa.position.set(cap * 0.95, govdeY + cap * 1.0, 0);
    this.kok.add(kafa);

    /* ibik ve gaga */
    const ibik = new THREE.Mesh(new THREE.BoxGeometry(cap * 0.3, cap * 0.2, cap * 0.07), kirmizi);
    ibik.position.set(cap * 0.92, govdeY + cap * 1.33, 0);
    this.kok.add(ibik);
    const sakal = new THREE.Mesh(new THREE.SphereGeometry(cap * 0.12, 5, 4), kirmizi);
    sakal.position.set(cap * 1.1, govdeY + cap * 0.78, 0);
    this.kok.add(sakal);
    const gaga = new THREE.Mesh(new THREE.ConeGeometry(cap * 0.12, cap * 0.3, 5), sari);
    gaga.position.set(cap * 1.32, govdeY + cap * 1.0, 0);
    gaga.rotation.z = -Math.PI / 2;
    this.kok.add(gaga);
    for (const sz of [-1, 1]) {
      const g = new THREE.Mesh(new THREE.SphereGeometry(cap * 0.065, 5, 4),
        _malzeme(0x15130f, 0.55));
      g.position.set(cap * 1.12, govdeY + cap * 1.08, sz * cap * 0.2);
      this.kok.add(g);
    }

    /* kuyruk tüyleri: yukarı kalkık yelpaze */
    for (let i = -1; i <= 1; i++) {
      const tuy = new THREE.Mesh(new THREE.ConeGeometry(cap * 0.2, cap * 0.78, 4), koyu);
      tuy.position.set(-cap * 1.1, govdeY + cap * 0.62, i * cap * 0.2);
      tuy.rotation.z = 2.3 + i * 0.1;
      tuy.scale.set(0.55, 1, 1);
      this.kok.add(tuy);
    }

    /* bacaklar ve ayaklar */
    for (const sz of [-1, 1]) {
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(cap * 0.065, cap * 0.055, bacak, 5), sari);
      b.position.set(0, bacak / 2, sz * cap * 0.42);
      this.kok.add(b);
      const ayak = new THREE.Mesh(new THREE.BoxGeometry(cap * 0.3, cap * 0.05, cap * 0.2), sari);
      ayak.position.set(cap * 0.07, cap * 0.025, sz * cap * 0.42);
      this.kok.add(ayak);
    }
  }

  /**
   * Nokta açıkta mı? Bina, duvar, çeşme gibi çarpışma kutularının
   * içine hayvan ne doğar ne de yürür.
   */
  _acikMi(x, z) {
    const pay = 0.55;
    for (const k of this.engeller) {
      if (x > k.min.x - pay && x < k.max.x + pay
        && z > k.min.z - pay && z < k.max.z + pay) return false;
    }
    return true;
  }

  /** Alan içinde açık bir nokta ara (bulamazsa merkeze yakın bırak). */
  _acikNokta(merkez, yaricap, hedefVektor) {
    for (let i = 0; i < 40; i++) {
      const a = rastgele(0, Math.PI * 2);
      const r = Math.sqrt(Math.random()) * yaricap;
      const x = merkez.x + Math.cos(a) * r;
      const z = merkez.z + Math.sin(a) * r;
      if (this._acikMi(x, z)) { hedefVektor.set(x, 0, z); return true; }
    }
    hedefVektor.set(merkez.x, 0, merkez.z);
    return false;
  }

  _yerlestir(merkez, yaricap) {
    this._acikNokta(merkez, yaricap, this.konum);
    this.konum.y = this.arazi.yukseklik(this.konum.x, this.konum.z);
    this.kok.position.copy(this.konum);
    this.hedef.copy(this.konum);
  }

  _yeniHedef() {
    this._acikNokta(this.merkez, this.yaricap, this.hedef);
  }

  guncelle(dt, oyuncuKonumu) {
    const t = this.tur;

    /* Oyuncu yaklaşırsa kaç. */
    if (oyuncuKonumu) {
      const d = this.konum.distanceTo(oyuncuKonumu);
      if (d < t.urkeklik) {
        this.durum = 'kac';
        this.sayac = 2.2;
        const kacYon = this.konum.clone().sub(oyuncuKonumu).setY(0);
        if (kacYon.lengthSq() < 0.001) kacYon.set(1, 0, 0);
        kacYon.normalize().multiplyScalar(t.urkeklik * 1.8);
        this.hedef.copy(this.konum).add(kacYon);
        /* kasaba alanı dışına taşmasın */
        const sapma = this.hedef.clone().sub(this.merkez).setY(0);
        if (sapma.length() > this.yaricap * 1.4) {
          sapma.setLength(this.yaricap * 1.4);
          this.hedef.copy(this.merkez).add(sapma);
        }
        if (!this._acikMi(this.hedef.x, this.hedef.z)) {
          this._acikNokta(this.merkez, this.yaricap, this.hedef);
        }
      }
    }

    this.sayac -= dt;

    if (this.durum === 'bekle') {
      if (this.sayac <= 0) { this.durum = 'yuru'; this._yeniHedef(); this.sayac = 24; }
    } else {
      const fark = this.hedef.clone().sub(this.konum).setY(0);
      const uzak = fark.length();
      if (uzak < 0.45 || this.sayac <= 0) {
        this.durum = 'bekle';
        this.sayac = rastgele(...t.bekleme);
      } else {
        const hiz = this.durum === 'kac' ? t.kacisHizi : t.hiz;
        fark.normalize();
        const yeniX = this.konum.x + fark.x * hiz * dt;
        const yeniZ = this.konum.z + fark.z * hiz * dt;
        if (this._acikMi(yeniX, yeniZ)) {
          this.konum.x = yeniX;
          this.konum.z = yeniZ;
          this.yon = Math.atan2(fark.x, fark.z);
          this.adimFaz += dt * hiz * 7;
        } else {
          /* Duvara dayandı: yeni bir yön seç. */
          this.durum = 'bekle';
          this.sayac = rastgele(1, 3);
        }
      }
    }

    this.konum.y = this.arazi.yukseklik(this.konum.x, this.konum.z);
    this.kok.position.copy(this.konum);
    this.kok.rotation.y = this.yon - Math.PI / 2;

    /* Yürüyüş salınımı: adım ritminde hafif zıplama ve yalpalama. */
    if (this.govde) {
      if (this.durum === 'bekle') {
        /* durgunken yalnızca nefes */
        this.govde.position.y = Math.sin(this.adimFaz * 0.6) * 0.004;
        this.govde.rotation.z = 0;
        this.adimFaz += dt;
      } else {
        this.govde.position.y = Math.abs(Math.sin(this.adimFaz)) * 0.035;
        this.govde.rotation.z = Math.sin(this.adimFaz * 0.5) * 0.06;
      }
    }
  }
}

/* ============================================================
   Yönetici
   ============================================================ */
export class Hayvanlar {
  /**
   * @param {object} arazi
   * @param {THREE.Vector3} kasabaMerkez
   */
  constructor(arazi, kasabaMerkez, engeller = []) {
    this.arazi = arazi;
    this.engeller = engeller;
    this.nesne = new THREE.Group();
    this.nesne.name = 'hayvanlar';
    this.hayvanlar = [];

    const M = kasabaMerkez;
    /* Kasaba içi: köpekler, kediler, tavuklar */
    this._dogur('kopek', 3, M, 26);
    this._dogur('kedi', 4, M, 22);
    this._dogur('tavuk', 5, new THREE.Vector3(M.x + 22, 0, M.z + 14), 7);
    /* Kasabanın batısında küçük bir koyun sürüsü */
    this._dogur('koyun', 9, new THREE.Vector3(M.x - 78, 0, M.z - 38), 13);

    for (const h of this.hayvanlar) this.nesne.add(h.kok);
  }

  _dogur(tur, adet, merkez, yaricap) {
    for (let i = 0; i < adet; i++) {
      this.hayvanlar.push(
        new Hayvan(tur, this.arazi, merkez, yaricap, this.engeller));
    }
  }

  guncelle(dt, oyuncuKonumu) {
    /* Oyuncu çok uzaktaysa hiç güncellenmez: bedava. */
    for (const h of this.hayvanlar) {
      if (h.tahliye) continue;                    // sığınağa götürülüyor ya da içeride
      const uzak = oyuncuKonumu ? h.konum.distanceToSquared(oyuncuKonumu) : 0;
      if (uzak > 90 * 90) { h.kok.visible = false; continue; }
      h.kok.visible = true; if (h.olu) continue;
      h.guncelle(dt, oyuncuKonumu);
    }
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

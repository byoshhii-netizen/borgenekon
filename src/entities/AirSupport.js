/* ============================================================
   BORGENEKON — hava desteği
   Zorluk arttıkça (dalga ilerledikçe) hak kazanılır.
   Helikopter geçişi + roket/top atışı ile sınırın karşı
   tarafındaki yoğun bölgeyi vurur.
   ============================================================ */

import * as THREE from 'three';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { varliklar } from '../core/Assets.js';
import { kistir, rastgele, isaretliRastgele, karistir as karistirSayi } from '../core/Utils.js';

const HELI_KALKIS_SURE = 9;
const HELI_GOREV_YUKSEKLIGI = 24;
const HELI_GOREV_MESAFESI = 100;
const HELI_PIST_YUKSEKLIGI = 1.8;
/* Bina/kule tepesiyle pervane arasında bırakılan güvenlik payı. */
const HELI_KLERANS = 10;
/* Kalkış/dönüşün ne kadarı DİKEY yapılır (gerisi yatay yol). */
const HELI_DIKEY_ORAN = 0.34;
/* Dönüşte önce yatay yaklaşılır, sonra dikey inilir. */
const YAKLASMA = 0.72;

export const HAVA_TURLERI = {
  helikopter: {
    ad: 'TAARRUZ HELİKOPTERİ',
    sure: 24, vurusSayisi: 6, vurusAraligi: 1.35,
    hasar: 48, yaricap: 7.5, aciklama: 'Alan üzerinde kontrollü geçiş yaparak hedefleri vurur.'
  },
  topcu: {
    ad: 'TOPÇU DESTEĞİ',
    sure: 8, vurusSayisi: 7, vurusAraligi: 0.9,
    hasar: 140, yaricap: 12, aciklama: 'Koordinat bazlı obüs atışı.'
  },
  ucak: {
    ad: 'TAARRUZ UÇAĞI',
    sure: 15, vurusSayisi: 6, vurusAraligi: 0.62,
    hasar: 165, yaricap: 11, fuzeli: true,
    aciklama: 'Alçak geçiş yapar, noktasal güdümlü füze bırakır.'
  }
};

export class HavaDestegi {
  constructor(motor, dunya, dalgaYoneticisi) {
    this.motor = motor;
    this.dunya = dunya;
    this.dalgalar = dalgaYoneticisi;
    this.aktif = false;
    this.tur = null;
    this.gecenSure = 0;
    this.kalanVurus = 0;
    this.vurusSayaci = 0;
    this.hedefMerkez = new THREE.Vector3();
    this.olaylar = {};
    this._helikopterDurdur = null;
    this._modelKur();
  }

  _modelKur() {
    /* --- helikopter --- */
    const g = new THREE.Group();
    g.visible = false;
    const govdeMal = new THREE.MeshStandardMaterial({ color: 0x3c4238, roughness: 0.68, metalness: 0.42 });
    const koyuMal = new THREE.MeshStandardMaterial({ color: 0x1e211d, roughness: 0.6, metalness: 0.5 });
    const camMal = new THREE.MeshStandardMaterial({ color: 0x20303a, roughness: 0.18, metalness: 0.3 });

    const govde = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 3.6, 4, 12), govdeMal);
    govde.rotation.z = Math.PI / 2;
    govde.castShadow = true;
    g.add(govde);

    const kabin = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), camMal);
    kabin.position.set(2.3, 0.1, 0);
    kabin.scale.set(1.15, 0.85, 0.9);
    g.add(kabin);

    const kuyruk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.42, 0.34), govdeMal);
    kuyruk.position.set(-3.5, 0.3, 0);
    kuyruk.castShadow = true;
    g.add(kuyruk);

    const kuyrukKanat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 0.12), govdeMal);
    kuyrukKanat.position.set(-5.1, 0.85, 0);
    g.add(kuyrukKanat);

    // ana pervane
    this.pervane = new THREE.Group();
    this.pervane.position.set(0.3, 1.25, 0);
    const mil = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 8), koyuMal);
    this.pervane.add(mil);
    for (let i = 0; i < 4; i++) {
      const kanat = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.07, 0.4), koyuMal);
      kanat.rotation.y = (i / 4) * Math.PI * 2;
      kanat.position.y = 0.26;
      this.pervane.add(kanat);
    }
    g.add(this.pervane);

    // kuyruk pervanesi
    this.kuyrukPervane = new THREE.Group();
    this.kuyrukPervane.position.set(-5.1, 0.85, 0.22);
    for (let i = 0; i < 3; i++) {
      const kanat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.7, 0.2), koyuMal);
      kanat.rotation.z = (i / 3) * Math.PI * 2;
      this.kuyrukPervane.add(kanat);
    }
    g.add(this.kuyrukPervane);

    // kızaklar
    for (const yon of [-1, 1]) {
      const kizak = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.14), koyuMal);
      kizak.position.set(0.2, -1.25, yon * 0.85);
      g.add(kizak);
      for (const dx of [-0.9, 0.9]) {
        const ayak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), koyuMal);
        ayak.position.set(0.2 + dx, -0.95, yon * 0.85);
        g.add(ayak);
      }
    }

    // kanatçık + roket yuvaları
    for (const yon of [-1, 1]) {
      const kanatcik = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 1.5), govdeMal);
      kanatcik.position.set(0.4, -0.2, yon * 1.3);
      g.add(kanatcik);
      const roketKutu = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.3, 10), koyuMal);
      roketKutu.rotation.x = Math.PI / 2;
      roketKutu.position.set(0.4, -0.5, yon * 1.9);
      g.add(roketKutu);
    }

    // seyir ışıkları
    this.isiklar = [];
    for (const [ix, iz, renk] of [[2.8, 0, 0xffffff], [0.4, -2.1, 0xff3322], [0.4, 2.1, 0x33ff55]]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: renk }));
      l.position.set(ix, -0.3, iz);
      g.add(l);
      this.isiklar.push(l);
    }

    this.helikopter = g;
    // helikopter artık hep sahnede: pistte park hâlinde durur
    g.visible = true;
    this.helikopterDurum = 'park';     // park | kalkis | gorev | donus | inis
    this.motor.sahne.add(g);

    /* --- patlama efekti havuzu --- */
    this.patlamalar = [];
    this.patlamaMal = new THREE.SpriteMaterial({
      map: varliklar.namluAlevi(), color: 0xffffff,
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
    });
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Sprite(this.patlamaMal.clone());
      s.visible = false;
      s.scale.setScalar(1);
      this.motor.sahne.add(s);
      this.patlamalar.push({ sprite: s, omur: 0, sure: 0.6, boyut: 10 });
    }
    /* --- taarruz uçağı --- */
    const u = new THREE.Group();
    u.visible = false;
    const uGovdeMal = new THREE.MeshStandardMaterial({ color: 0x4a5147, roughness: 0.55, metalness: 0.6 });
    const uKoyu = new THREE.MeshStandardMaterial({ color: 0x23261f, roughness: 0.5, metalness: 0.7 });
    const uCam = new THREE.MeshStandardMaterial({ color: 0x1c2b36, roughness: 0.12, metalness: 0.4 });

    const uGovde = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 7.2, 4, 12), uGovdeMal);
    uGovde.rotation.z = Math.PI / 2;
    u.add(uGovde);
    const burun = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.4, 12), uGovdeMal);
    burun.rotation.z = -Math.PI / 2;
    burun.position.x = 4.8;
    u.add(burun);
    const kokpit = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), uCam);
    kokpit.position.set(2.6, 0.5, 0);
    kokpit.scale.set(1.8, 0.7, 0.85);
    u.add(kokpit);
    // delta kanatlar
    for (const yon of [-1, 1]) {
      const kanatSekil = new THREE.Shape();
      kanatSekil.moveTo(0, 0); kanatSekil.lineTo(-3.4, 0); kanatSekil.lineTo(-2.2, 5.0); kanatSekil.lineTo(0.6, 4.4);
      const kanat = new THREE.Mesh(new THREE.ExtrudeGeometry(kanatSekil,
        { depth: 0.16, bevelEnabled: false }), uGovdeMal);
      kanat.rotation.x = -Math.PI / 2 * yon;
      kanat.rotation.z = 0;
      kanat.position.set(0.4, -0.1, 0);
      kanat.scale.z = 1;
      if (yon < 0) kanat.rotation.x = Math.PI / 2;
      u.add(kanat);
      // kanat altı pilonlar
      for (const d of [2.2, 3.4]) {
        const pilon = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.16), uKoyu);
        pilon.position.set(-0.6, -0.45, yon * d);
        u.add(pilon);
        const fuzeAsili = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.2, 3, 8), uKoyu);
        fuzeAsili.rotation.z = Math.PI / 2;
        fuzeAsili.position.set(-0.5, -0.68, yon * d);
        u.add(fuzeAsili);
      }
    }
    // dikey dümen
    const dumen = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 0.16), uGovdeMal);
    dumen.position.set(-3.4, 1.3, 0);
    u.add(dumen);
    for (const yon of [-1, 1]) {
      const yatay = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 1.6), uGovdeMal);
      yatay.position.set(-3.6, 0, yon * 1.1);
      u.add(yatay);
    }
    // motor egzozu
    const egzoz = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 1.0, 12), uKoyu);
    egzoz.rotation.z = Math.PI / 2;
    egzoz.position.x = -4.2;
    u.add(egzoz);
    this.alev = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.2, 10),
      new THREE.MeshBasicMaterial({ color: 0x8fd2ff, transparent: true, opacity: 0.7 }));
    this.alev.rotation.z = Math.PI / 2;
    this.alev.position.x = -5.4;
    u.add(this.alev);
    u.traverse((n) => { if (n.isMesh) n.castShadow = true; });
    this.ucak = u;
    this.motor.sahne.add(u);

    /* --- füze havuzu --- */
    this.fuzeler = [];
    const fuzeMal = new THREE.MeshStandardMaterial({ color: 0x3a3d35, roughness: 0.5, metalness: 0.6 });
    for (let i = 0; i < 8; i++) {
      const f = new THREE.Group();
      const g2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.25, 3, 8), fuzeMal);
      g2.rotation.z = Math.PI / 2;
      f.add(g2);
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), fuzeMal);
      b.rotation.z = -Math.PI / 2;
      b.position.x = 0.84;
      f.add(b);
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const kanatcik = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.04), fuzeMal);
        kanatcik.position.set(-0.6, Math.cos(a) * 0.18, Math.sin(a) * 0.18);
        kanatcik.rotation.x = a;
        f.add(kanatcik);
      }
      const itki = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.1, 8),
        new THREE.MeshBasicMaterial({ color: 0xffbb55, transparent: true, opacity: 0.85 }));
      itki.rotation.z = Math.PI / 2;
      itki.position.x = -1.3;
      f.add(itki);
      f.visible = false;
      this.motor.sahne.add(f);
      this.fuzeler.push({ nesne: f, aktif: false, hedef: new THREE.Vector3(), hiz: new THREE.Vector3(), itki });
    }

    // pist varsa helikopteri oraya park et
    if (this.dunya?.pist) {
      this.parkNoktasi = this.dunya.pist.inisNoktasi.clone();
      this.parkYaw = -0.6;
      this.helikopter.position.copy(this.parkNoktasi);
      this.helikopter.rotation.set(0, this.parkYaw, 0);
    }

    this.patlamaIsigi = this.motor.parlamaIsiklari?.[1] ?? new THREE.PointLight();
    this.patlamaIsigi.color.setHex(0xffa040);
    this.patlamaIsigi.distance = 70; this.patlamaIsigi.decay = 2; this.patlamaIsigi.intensity = 0;
  }

  /* ------------------------------------------------------------ */
  kullanilabilirMi(dalga, hak) {
    return hak > 0 || dalga >= 5;
  }

  /* ------------------------------------------------------------
     UÇAK DUMAN İZİ
     Uçak gökyüzünde minik bir nokta olduğu için fark edilmiyordu;
     arkasında eriyen bir duman kuyruğu bırakınca gözle izlenebilir
     hâle gelir.
     ------------------------------------------------------------ */
  _iziKur() {
    if (this.izParcalari) return;
    const doku = this._dumanDokusu();
    this.izParcalari = [];
    for (let i = 0; i < 46; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({
        map: doku, color: 0xdfe4e8, transparent: true,
        opacity: 0, depthWrite: false, sizeAttenuation: true
      }));
      m.visible = false;
      m.scale.setScalar(6);
      this.motor.sahne.add(m);
      this.izParcalari.push({ sprite: m, omur: 0, sure: 2.6, boyut: 6 });
    }
    this._izIndis = 0;
    this._izSayac = 0;
  }

  _dumanDokusu() {
    if (this._dumanDoku) return this._dumanDoku;
    const b = 64;
    const c = document.createElement('canvas');
    c.width = c.height = b;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(b / 2, b / 2, 0, b / 2, b / 2, b / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, b, b);
    this._dumanDoku = new THREE.CanvasTexture(c);
    return this._dumanDoku;
  }

  _iziTemizle() {
    if (!this.izParcalari) return;
    for (const d of this.izParcalari) { d.sprite.visible = false; d.omur = d.sure; }
    this._izIndis = 0;
    this._izSayac = 0;
  }

  _iziGuncelle(dt) {
    this._iziKur();
    this._izSayac -= dt;
    if (this._izSayac <= 0) {
      this._izSayac = 0.055;
      const d = this.izParcalari[this._izIndis];
      this._izIndis = (this._izIndis + 1) % this.izParcalari.length;
      d.sprite.position.copy(this.ucak.position);
      d.sprite.position.y -= 0.6;
      d.omur = 0;
      d.sprite.visible = true;
    }
    for (const d of this.izParcalari) {
      if (!d.sprite.visible) continue;
      d.omur += dt;
      const t = d.omur / d.sure;
      if (t >= 1) { d.sprite.visible = false; continue; }
      d.sprite.scale.setScalar(d.boyut * (0.5 + t * 2.2));
      d.sprite.material.opacity = (1 - t) * 0.5;
    }
  }

  /* Araziye göre değil, ALTINDAKİ ENGELE göre kot. Helikopter
     eskiden yalnızca arazi yüksekliğini dikkate aldığı için
     kulelerin ve binaların içinden geçiyordu. */
  _helikopterYuksekligi(x, z, yerdenYukseklik) {
    return this.dunya.guvenliUcusKotu
      ? this.dunya.guvenliUcusKotu(x, z, yerdenYukseklik, HELI_KLERANS, 9)
      : this.dunya.yukseklik(x, z) + yerdenYukseklik;
  }

  /**
   * Uçuş duruşu: burun yönü, yunuslama ve yatış.
   * Model burnu +X baktığı için rotation.z YUNUSLAMA,
   * rotation.x YATIŞ olur; sıra YZX seçilir ki yaw bozulmasın.
   */
  _ucusDurusu(nesne, dt, { oncekiKonum, yunuslamaKat = 0.9, yatisKat = 1.5,
                           enCokYunuslama = 0.42, enCokYatis = 0.55 }) {
    if (!oncekiKonum) return;
    nesne.rotation.order = 'YZX';
    const dx = nesne.position.x - oncekiKonum.x;
    const dy = nesne.position.y - oncekiKonum.y;
    const dz = nesne.position.z - oncekiKonum.z;
    const yatayHiz = Math.hypot(dx, dz) / Math.max(dt, 1e-4);
    const dikeyHiz = dy / Math.max(dt, 1e-4);

    const hedefYaw = yatayHiz > 0.4
      ? Math.atan2(dx, dz) - Math.PI / 2
      : nesne.rotation.y;
    /* yaw'ı en kısa yoldan takip et */
    let fark = hedefYaw - nesne.rotation.y;
    while (fark > Math.PI) fark -= Math.PI * 2;
    while (fark < -Math.PI) fark += Math.PI * 2;
    const donusHizi = fark / Math.max(dt, 1e-4);
    nesne.rotation.y += fark * Math.min(1, dt * 3.2);

    /* ileri hızlanınca burun aşağı, tırmanırken burun yukarı */
    const hedefYunuslama = kistir(
      (yatayHiz * 0.012 - dikeyHiz * 0.03) * yunuslamaKat,
      -enCokYunuslama, enCokYunuslama);
    /* dönerken içeri yatar */
    const hedefYatis = kistir(-donusHizi * 0.22 * yatisKat, -enCokYatis, enCokYatis);

    nesne.rotation.z = karistirSayi(nesne.rotation.z, hedefYunuslama, Math.min(1, dt * 3));
    nesne.rotation.x = karistirSayi(nesne.rotation.x, hedefYatis, Math.min(1, dt * 2.6));
    oncekiKonum.copy(nesne.position);
  }

  /**
   * @param {number} gucCarpani Otomatik (dalga tabanlı) destek için
   *   hasar/vuruş ölçeği. Elle çağrılan destekte 1.
   */
  cagir(turAnahtari = 'helikopter', hedefMerkez = null, isaretliHedefler = [], gucCarpani = 1) {
    if (this.aktif) return false;
    this.tur = HAVA_TURLERI[turAnahtari] ?? HAVA_TURLERI.helikopter;
    this.turAnahtari = turAnahtari;
    this.aktif = true;
    this.gecenSure = 0;
    /* Hedef sayısında üçlü sınır kaldırıldı; yalnızca akıl sağlığı
       için üst sınır var. */
    this.isaretliHedefler = isaretliHedefler.slice(0, 16).map((hedef) => hedef.clone());
    this.isaretIndis = 0;
    this.gucCarpani = kistir(gucCarpani ?? 1, 0.25, 1.6);
    this.kalanVurus = this.isaretliHedefler.length
      || Math.max(2, Math.round(this.tur.vurusSayisi * this.gucCarpani));
    this.vurusSayaci = 1.8;

    // hedef: en yoğun düşman kümesi, yoksa sınırın karşısı
    this.hedefMerkez.copy(hedefMerkez ?? this._enYogunNokta());

    if (turAnahtari === 'ucak') {
      this.ucak.visible = true;
      const yon = Math.random() < 0.5 ? 1 : -1;
      /* Eskiden 840 m'lik yolu 11 saniyede alıyordu (≈76 m/sn) ve
         120 m'den geçiyordu: oyuncu hiç göremiyordu. Yol kısaldı,
         süre uzadı, irtifa düştü. */
      this.baslangic = new THREE.Vector3(this.hedefMerkez.x - yon * 260, 84, this.hedefMerkez.z - 95);
      this.bitis = new THREE.Vector3(this.hedefMerkez.x + yon * 260, 80, this.hedefMerkez.z + 70);
      this.ucak.position.copy(this.baslangic);
      this._ucakOnceki = this._ucakOnceki ?? new THREE.Vector3();
      this._ucakOnceki.copy(this.baslangic);
      this._iziTemizle();
      this._ucakDurdur = ses.helikopter ? null : null;
      ses.patlama?.(this.hedefMerkez, 0.5);
    } else if (turAnahtari === 'helikopter') {
      this.helikopter.visible = true;
      // pistten kalkar
      this.helikopterDurum = 'kalkis';
      this.kalkisSure = 0;
      this._heliOnceki = this._heliOnceki ?? new THREE.Vector3();
      this._heliOnceki.copy(this.helikopter.position);
      this.baslangic = new THREE.Vector3(
        this.hedefMerkez.x - HELI_GOREV_MESAFESI, 0, this.hedefMerkez.z - 20
      );
      this.baslangic.y = this._helikopterYuksekligi(
        this.baslangic.x, this.baslangic.z, HELI_GOREV_YUKSEKLIGI
      );
      this.bitis = new THREE.Vector3(
        this.hedefMerkez.x + HELI_GOREV_MESAFESI, 0, this.hedefMerkez.z + 20
      );
      this.bitis.y = this._helikopterYuksekligi(
        this.bitis.x, this.bitis.z, HELI_GOREV_YUKSEKLIGI
      );
      this._helikopterDurdur = ses.helikopter(this.helikopter.position);
    }

    ses.arayuz('dalga');
    this.olaylar.basladi?.(this.tur);
    return true;
  }

  _enYogunNokta() {
    const liste = this.dalgalar.aktifDusmanlar;
    if (!liste.length) {
      return new THREE.Vector3(0, 0, -70);
    }
    // basit kümeleme: her düşmanın 25 m çevresindeki komşu sayısı
    let enIyi = liste[0], enIyiSayi = -1;
    for (const d of liste) {
      let n = 0;
      for (const e of liste) if (d.konum.distanceToSquared(e.konum) < 625) n++;
      if (n > enIyiSayi) { enIyiSayi = n; enIyi = d; }
    }
    return enIyi.konum.clone();
  }

  _patlamaEfekti(konum, yaricap) {
    const p = this.patlamalar.find((x) => !x.sprite.visible) ?? this.patlamalar[0];
    p.sprite.visible = true;
    p.sprite.position.copy(konum);
    p.sprite.position.y += 1.5;
    p.omur = 0;
    p.sure = 0.72;
    p.boyut = yaricap * 1.7;
    p.sprite.material.opacity = 1;
    this.patlamaIsigi.position.copy(konum).setY(konum.y + 4);
    this.patlamaIsigi.intensity = 240;
    ses.patlama(konum, 1.4);
  }

  guncelle(dt, baglam) {
    /* patlama sönümü */
    for (const p of this.patlamalar) {
      if (!p.sprite.visible) continue;
      p.omur += dt;
      const t = p.omur / p.sure;
      if (t >= 1) { p.sprite.visible = false; continue; }
      p.sprite.scale.setScalar(p.boyut * (0.4 + t * 1.1));
      p.sprite.material.opacity = 1 - t;
    }
    if (this.patlamaIsigi.intensity > 0) {
      this.patlamaIsigi.intensity *= Math.pow(0.0004, dt);
      if (this.patlamaIsigi.intensity < 0.5) this.patlamaIsigi.intensity = 0;
    }

    /* --- pistte park / dönüş: görev dışında da işler --- */
    if (this.parkNoktasi) {
      if (this.helikopterDurum === 'donus') {
        this.donusSure += dt;
        const k = kistir(this.donusSure / 9, 0, 1);
        const e = k * k * (3 - 2 * k);
        /* 0-YAKLASMA: güvenli kotta pistin ÜSTÜNE gelir.
           YAKLASMA-1: olduğu yerde dikine iner. */
        const yatay = kistir(e / YAKLASMA, 0, 1);
        const inis = kistir((e - YAKLASMA) / (1 - YAKLASMA), 0, 1);
        this.helikopter.position.x = karistirSayi(this.donusBaslangic.x, this.parkNoktasi.x, yatay);
        this.helikopter.position.z = karistirSayi(this.donusBaslangic.z, this.parkNoktasi.z, yatay);
        const x = this.helikopter.position.x, z = this.helikopter.position.z;
        const parkAgl = this.parkNoktasi.y - this.dunya.yukseklik(this.parkNoktasi.x, this.parkNoktasi.z);
        const seyirY = this._helikopterYuksekligi(x, z, this.donusYerdenYukseklik);
        this.helikopter.position.y = inis > 0
          ? karistirSayi(seyirY, this.parkNoktasi.y, inis * inis * (3 - 2 * inis))
          : seyirY;
        if (inis >= 1) this.helikopter.position.y = this.parkNoktasi.y;
        void parkAgl;
        this._ucusDurusu(this.helikopter, dt, {
          oncekiKonum: this._heliOnceki, yatisKat: 1.1, enCokYatis: 0.4
        });
        this.pervane.rotation.y += dt * 42;
        this.kuyrukPervane.rotation.z += dt * 68;
        if (k >= 1) { this.helikopterDurum = 'inis'; this.inisSure = 0; }
      } else if (this.helikopterDurum === 'inis') {
        this.inisSure += dt;
        // pervane yavaşlayıp durur
        const h = Math.max(0, 1 - this.inisSure / 6);
        this.pervane.rotation.y += dt * 42 * h;
        this.kuyrukPervane.rotation.z += dt * 68 * h;
        this.helikopter.position.copy(this.parkNoktasi);
        this.helikopter.rotation.set(0, this.parkYaw ?? 0, 0);
        if (h <= 0) this.helikopterDurum = 'park';
      } else if (this.helikopterDurum === 'park') {
        this.helikopter.position.copy(this.parkNoktasi);
        this.helikopter.rotation.set(0, this.parkYaw ?? 0, 0);
      }
    }

    if (!this.aktif) return;

    this.gecenSure += dt;

    /* --- helikopter hareketi --- */
    if (this.turAnahtari === 'helikopter') {
      if (this.helikopterDurum === 'kalkis') {
        this.kalkisSure += dt;
        const k = kistir(this.kalkisSure / HELI_KALKIS_SURE, 0, 1);
        const e = k * k * (3 - 2 * k);
        /* Önce OLDUĞU YERDE dikine yükselir (gerçek bir helikopter
           gibi), ancak güvenli kota çıkınca yatay yol alır. Eskiden
           ikisini aynı anda yaptığı için hangarın ve binaların
           içinden süzülüyordu. */
        const dikey = kistir(e / HELI_DIKEY_ORAN, 0, 1);
        const yatay = kistir((e - HELI_DIKEY_ORAN) / (1 - HELI_DIKEY_ORAN), 0, 1);
        const yatayYumusak = yatay * yatay * (3 - 2 * yatay);
        this.helikopter.position.x = karistirSayi(this.parkNoktasi.x, this.baslangic.x, yatayYumusak);
        this.helikopter.position.z = karistirSayi(this.parkNoktasi.z, this.baslangic.z, yatayYumusak);
        const x = this.helikopter.position.x, z = this.helikopter.position.z;
        const agl = karistirSayi(HELI_PIST_YUKSEKLIGI, HELI_GOREV_YUKSEKLIGI,
          Math.max(dikey, yatayYumusak));
        this.helikopter.position.y = Math.max(
          this.parkNoktasi.y, this._helikopterYuksekligi(x, z, agl)
        );
        this._ucusDurusu(this.helikopter, dt, { oncekiKonum: this._heliOnceki });
        if (k >= 1) { this.helikopterDurum = 'gorev'; this.gecenSure = 0; }
      } else if (this.helikopterDurum === 'gorev') {
        const t = kistir(this.gecenSure / this.tur.sure, 0, 1);
        this.helikopter.position.lerpVectors(this.baslangic, this.bitis, t);
        this.helikopter.position.y = this._helikopterYuksekligi(
          this.helikopter.position.x, this.helikopter.position.z,
          HELI_GOREV_YUKSEKLIGI + Math.sin(this.gecenSure * 1.4) * 1.2
        );
        this._ucusDurusu(this.helikopter, dt, { oncekiKonum: this._heliOnceki });
      }
      this.pervane.rotation.y += dt * 42;
      this.kuyrukPervane.rotation.z += dt * 68;
      this._helikopterDurdur?.(this.helikopter.position);
    }

    /* --- uçak hareketi --- */
    if (this.turAnahtari === 'ucak') {
      const t = kistir(this.gecenSure / this.tur.sure, 0, 1);
      this.ucak.position.lerpVectors(this.baslangic, this.bitis, t);
      /* ortada alçalıp hedefin üstünden geçer, sonra tırmanır */
      this.ucak.position.y = karistirSayi(this.baslangic.y, this.bitis.y, t)
        - Math.sin(t * Math.PI) * 32;
      this._ucusDurusu(this.ucak, dt, {
        oncekiKonum: this._ucakOnceki, yunuslamaKat: 1.1, yatisKat: 2.2,
        enCokYunuslama: 0.3, enCokYatis: 0.5
      });
      this.ucak.rotation.x += Math.sin(this.gecenSure * 0.6) * 0.06;
      if (this.alev) this.alev.scale.setScalar(0.85 + Math.sin(this.gecenSure * 22) * 0.18);
      this._iziGuncelle(dt);
    }

    /* --- uçan füzeler --- */
    for (const f of this.fuzeler) {
      if (!f.aktif) continue;
      const fark = f.hedef.clone().sub(f.nesne.position);
      const kalan = fark.length();
      const istenen = fark.normalize().multiplyScalar(96);
      f.hiz.lerp(istenen, Math.min(1, dt * 4.5));
      f.nesne.position.addScaledVector(f.hiz, dt);
      f.nesne.lookAt(f.nesne.position.clone().add(f.hiz));
      f.nesne.rotateY(Math.PI / 2);
      f.itki.scale.setScalar(0.8 + Math.random() * 0.5);
      // duman izi
      if (Math.random() < 0.8) {
        baglam.balistik?.parcacikEkle({
          konum: f.nesne.position.clone(),
          hiz: new THREE.Vector3(isaretliRastgele(0.7), rastgele(0.2, 1.1), isaretliRastgele(0.7)),
          renk: new THREE.Color(0xb9b2a6),
          boyut: rastgele(0.5, 1.1), sure: rastgele(0.8, 1.6),
          yercekimi: -0.05, surukleme: 1.6
        });
      }
      f.omur = (f.omur ?? 0) + dt;
      if (kalan < 2.2 || f.omur > 6) {
        f.aktif = false;
        f.nesne.visible = false;
        const nokta = f.hedef.clone();
        this._patlamaEfekti(nokta, this.tur.yaricap);
        const vurulanlar = this.dalgalar.alanHasari(
          nokta, this.tur.yaricap, this.tur.hasar * (this.gucCarpani ?? 1), baglam);
        this.olaylar.vurus?.(nokta, vurulanlar);
        const om = baglam.oyuncu.konum.distanceTo(nokta);
        if (om < 70) baglam.oyuncu.sarsintiEkle(kistir(1.6 - om / 70, 0.1, 1.4));
        for (let i = 0; i < 22; i++) {
          baglam.balistik?.parcacikEkle({
            konum: nokta,
            hiz: new THREE.Vector3(isaretliRastgele(9), rastgele(3, 12), isaretliRastgele(9)),
            renk: new THREE.Color(0x6b5f49),
            boyut: rastgele(0.7, 1.9), sure: rastgele(1.1, 2.4),
            yercekimi: 0.3, surukleme: 0.9
          });
        }
      }
    }

    /* --- vuruşlar --- */
    const gorevde = this.turAnahtari !== 'helikopter' || this.helikopterDurum === 'gorev';
    if (this.kalanVurus > 0 && gorevde) {
      this.vurusSayaci -= dt;
      if (this.vurusSayaci <= 0) {
        this.kalanVurus--;
        this.vurusSayaci = this.tur.vurusAraligi * rastgele(0.8, 1.25);

        // hedefi tazele: canlı düşmanlardan birini seç
        const canli = this.dalgalar.aktifDusmanlar;
        let nokta = this.isaretliHedefler[this.isaretIndis++]?.clone();
        if (!nokta && canli.length) {
          const secilen = canli[Math.floor(Math.random() * canli.length)];
          nokta = secilen.konum.clone();
          nokta.x += isaretliRastgele(3.5);
          nokta.z += isaretliRastgele(3.5);
        } else if (!nokta) {
          nokta = this.hedefMerkez.clone();
          nokta.x += isaretliRastgele(18);
          nokta.z += isaretliRastgele(14);
        }
        nokta.y = this.dunya.yukseklik(nokta.x, nokta.z);

        const f = this.tur.fuzeli ? this.fuzeler.find((x) => !x.aktif) : null;
        if (f) {
          // füze fırlat: patlama hedefe varınca olur
          f.aktif = true; f.omur = 0;
          f.nesne.visible = true;
          f.nesne.position.copy(this.ucak.position);
          f.nesne.position.y -= 1.2;
          f.hedef.copy(nokta);
          f.hiz.copy(new THREE.Vector3().subVectors(this.bitis, this.baslangic).normalize().multiplyScalar(80));
          ses.atis('tufek', this.ucak.position);
        } else {
        this._patlamaEfekti(nokta, this.tur.yaricap);
        const vurulanlar = this.dalgalar.alanHasari(nokta, this.tur.yaricap, this.tur.hasar, baglam);
        this.olaylar.vurus?.(nokta, vurulanlar);

        // oyuncu yakınsa sarsıntı
        const oyuncuMesafe = baglam.oyuncu.konum.distanceTo(nokta);
        if (oyuncuMesafe < 60) {
          baglam.oyuncu.sarsintiEkle(kistir(1.4 - oyuncuMesafe / 60, 0.1, 1.2));
        }
        // toz
        for (let i = 0; i < 16; i++) {
          baglam.balistik?.parcacikEkle({
            konum: nokta,
            hiz: new THREE.Vector3(isaretliRastgele(7), rastgele(2, 9), isaretliRastgele(7)),
            renk: new THREE.Color(0x6b5f49),
            boyut: rastgele(0.6, 1.6), sure: rastgele(1, 2.2),
            yercekimi: 0.25, surukleme: 0.9
          });
        }
        }
      }
    }

    /* --- bitiş --- */
    if (this.gecenSure >= this.tur.sure) {
      this.bitir();
    }
  }

  bitir() {
    this.aktif = false;
    if (this.ucak) this.ucak.visible = false;
    // helikopter yok olmaz: pistine geri döner
    if (this.turAnahtari === 'helikopter' && this.parkNoktasi) {
      this.helikopterDurum = 'donus';
      this.donusSure = 0;
      this.donusBaslangic = this.helikopter.position.clone();
      this.donusYerdenYukseklik = this.donusBaslangic.y - this.dunya.yukseklik(
        this.donusBaslangic.x, this.donusBaslangic.z
      );
    } else {
      this.helikopter.visible = true;
      this.helikopterDurum = 'park';
      if (this.parkNoktasi) this.helikopter.position.copy(this.parkNoktasi);
    }
    this._helikopterDurdur?.();
    this._helikopterDurdur = null;
    this.olaylar.bitti?.();
  }

  yikim() {
    this.bitir();
    if (this.izParcalari) {
      for (const d of this.izParcalari) {
        this.motor.sahne.remove(d.sprite);
        d.sprite.material.dispose();
      }
      this.izParcalari = null;
    }
    this._dumanDoku?.dispose?.();
    this.motor.sahne.remove(this.helikopter);
    this.helikopter.traverse((n) => n.geometry?.dispose?.());
    for (const p of this.patlamalar) {
      this.motor.sahne.remove(p.sprite);
      p.sprite.material.dispose();
    }
    this.patlamaMal.dispose();
    this.motor.sahne.remove(this.patlamaIsigi);
  }
}

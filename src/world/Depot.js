/* ============================================================
   BORGENEKON — silah deposu ve ikmal noktası
   Oyuncu burada başlar; market etkileşimi buradan açılır.
   ============================================================ */

import * as THREE from 'three';
import { sancakDokusu } from './Sancak.js';
import { YAPI_UNI } from './YapiMalzeme.js';
import { RUZGAR } from './Bitki.js';
import { kistir } from '../core/Utils.js';
import { cephanelikKur } from './AskeriYapilar.js';
import { grubuBirlestir } from '../core/Birlestir.js';

export const DEPO_KONUM = new THREE.Vector3(34, 0, 46);

export class SilahDeposu {
  constructor(arazi) {
    this.arazi = arazi;
    this.nesne = new THREE.Group();
    this.nesne.name = 'silah-deposu';
    this.nesneYapi = new THREE.Group();      // dünya ekseninde duran yapı
    this.icZeminler = [];
    this.carpisanlar = [];
    this.etkilesimYaricap = 5.2;
    this.taban = this.arazi.duzle(DEPO_KONUM.x, DEPO_KONUM.z, 10.5, 5) - 0.1;
    this.konum = new THREE.Vector3(DEPO_KONUM.x, this.taban, DEPO_KONUM.z);
    // Deponun önünde, konteynerin dışında, sınıra bakan açık alan
    this.baslangicNoktasi = new THREE.Vector3(
      DEPO_KONUM.x - 3,
      this.arazi.yukseklik(DEPO_KONUM.x - 3, DEPO_KONUM.z - 12),
      DEPO_KONUM.z - 12
    );
    this._olustur();
  }

  _olustur() {
    const grup = new THREE.Group();
    grup.position.copy(this.konum);
    this.nesne.add(grup, this.nesneYapi);

    /* bina: içine girilen cephanelik (AskeriYapilar.js) */
    const S = { arazi: this.arazi, nesne: this.nesneYapi, carpisanlar: this.carpisanlar, icZeminler: this.icZeminler, etkilesimler: [], siperler: [] };
    cephanelikKur(S, { x: this.konum.x, z: this.konum.z, y: this.taban });
    const metalKoyu = new THREE.MeshStandardMaterial({ color: 0x4b5148, roughness: 0.6, metalness: 0.4 });
    this._malzemeler = [metalKoyu];

    /* ---- etkileşim halkası ---- */
    const halkaGeo = new THREE.RingGeometry(1.5, 1.75, 44);
    this.halkaMalzeme = new THREE.MeshBasicMaterial({
      color: 0xe2b857, transparent: true, opacity: 0.4, side: THREE.DoubleSide
    });
    this.halka = new THREE.Mesh(halkaGeo, this.halkaMalzeme);
    this.halka.userData.birlestirme = false;   // nabız animasyonu var
    this.halka.rotation.x = -Math.PI / 2;
    this.halka.position.set(2.2, 0.33, 4.35);
    grup.add(this.halka);

    this.etkilesimKonumu = new THREE.Vector3(
      this.konum.x + 2.2, this.taban, this.konum.z + 3.9
    );

    /* ---- bayrak göndesi: beton kaide + çelik gönder ---- */
    const GONDER_X = -8.6, GONDER_Z = 3.4, GONDER_BOY = 13.5;
    // kaide
    const kaide = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 0.75, 12), metalKoyu);
    kaide.position.set(GONDER_X, 0.37, GONDER_Z);
    kaide.castShadow = kaide.receiveShadow = true;
    grup.add(kaide);
    /* Gönder parçaları ORTAK malzemeleri paylaşır: hem tek çizim
       çağrısında birleşirler hem de "tek parçalık küme" durumuna
       düşmezler. */
    const malKaideUst = new THREE.MeshStandardMaterial({ color: 0x8e8878, roughness: 0.92 });
    const malDirek = new THREE.MeshStandardMaterial({
      color: 0xdcddd8, roughness: 0.52, metalness: 0.35
    });
    const malTopuz = new THREE.MeshStandardMaterial({
      color: 0xd9b75a, roughness: 0.28, metalness: 0.9
    });
    const malHalat = new THREE.MeshStandardMaterial({ color: 0x3b3a33, roughness: 0.95 });

    const kaideUst = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 0.22, 12), malKaideUst);
    kaideUst.position.set(GONDER_X, 0.84, GONDER_Z);
    kaideUst.castShadow = kaideUst.receiveShadow = true;
    grup.add(kaideUst);

    /* ---- gönder ----
       İki parça: kalın alt gövde + ince üst gövde. Tek koni yerine
       kademeli olması direği uzaktan da belirgin kılar. */
    const altBoy = GONDER_BOY * 0.56, ustBoy = GONDER_BOY - altBoy;
    const direkAlt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.16, altBoy, 14), malDirek
    );
    direkAlt.position.set(GONDER_X, 0.85 + altBoy / 2, GONDER_Z);
    direkAlt.castShadow = direkAlt.receiveShadow = true;
    grup.add(direkAlt);
    const direkUst = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.115, ustBoy, 14), malDirek
    );
    direkUst.position.set(GONDER_X, 0.85 + altBoy + ustBoy / 2, GONDER_Z);
    direkUst.castShadow = direkUst.receiveShadow = true;
    grup.add(direkUst);
    // ek bileziği
    const bilezik = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.12, 14), malTopuz);
    bilezik.position.set(GONDER_X, 0.85 + altBoy, GONDER_Z);
    grup.add(bilezik);

    // tepe topuzu
    const topuz = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), malTopuz);
    topuz.position.set(GONDER_X, 0.85 + GONDER_BOY + 0.15, GONDER_Z);
    topuz.castShadow = true;
    grup.add(topuz);

    // gergi halatları
    for (let i = 0; i < 3; i++) {
      const ac = (i / 3) * Math.PI * 2 + 0.4;
      const uzak = 2.9;
      const hx = Math.cos(ac) * uzak, hz = Math.sin(ac) * uzak;
      const boy = Math.hypot(uzak, GONDER_BOY * 0.52);
      const halat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, boy, 4), malHalat
      );
      halat.position.set(GONDER_X + hx / 2, 0.85 + GONDER_BOY * 0.26, GONDER_Z + hz / 2);
      halat.lookAt(new THREE.Vector3(GONDER_X, 0.85 + GONDER_BOY * 0.52, GONDER_Z));
      halat.rotateX(Math.PI / 2);
      grup.add(halat);
      const kazik = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), metalKoyu);
      kazik.position.set(GONDER_X + hx, 0.25, GONDER_Z + hz);
      grup.add(kazik);
    }
    // halat makarası (bayrağı indirip çekmek için)
    const makara = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.1), metalKoyu);
    makara.position.set(GONDER_X + 0.16, 1.9, GONDER_Z);
    grup.add(makara);
    /* gece bayrağı aydınlatan iki küçük projektör */
    const camMal = new THREE.MeshStandardMaterial({ color: 0xfff2d2, emissive: 0xffe2ac, emissiveIntensity: 0.9, roughness: 0.3 });
    this._malzemeler.push(camMal);
    for (const yon of [-1, 1]) {
      const px = GONDER_X + 0.55, pz = GONDER_Z + yon * 0.5;
      const ayak = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), metalKoyu); ayak.position.set(px, 0.92, pz);
      const govde = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.2), metalKoyu), cam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.16), camMal);
      for (const [m, uz] of [[govde, 0], [cam, 0.088]]) { m.rotation.set(-yon * 0.12, 0, -0.18); m.position.set(px + uz * 0.18, 1.06 + uz, pz); grup.add(m); }
      grup.add(ayak);
    }
    this._gonder = { x: GONDER_X, z: GONDER_Z, boy: GONDER_BOY, taban: 0.85 };

    /* ---- bayrak: çizimi Sancak.js'te ---- */
    const bayrakDoku = sancakDokusu();

    const BAYRAK_G = 5.4, BAYRAK_Y = 3.6;
    this.bayrakGeo = new THREE.PlaneGeometry(BAYRAK_G, BAYRAK_Y, 44, 20);
    this.bayrakMal = new THREE.MeshStandardMaterial({
      map: bayrakDoku, side: THREE.DoubleSide, roughness: 0.82, metalness: 0,
      /* güneş ince kumaşın içinden de geçer: gündüz hafif ışıma */
      emissive: 0xffffff, emissiveMap: bayrakDoku, emissiveIntensity: 0.1
    });
    this.bayrak = new THREE.Mesh(this.bayrakGeo, this.bayrakMal);
    // gönderin tepesine asılı: sol kenar gönderde
    this.bayrakAsilma = new THREE.Group();
    this.bayrakAsilma.position.set(
      this._gonder.x, this._gonder.taban + this._gonder.boy - BAYRAK_Y / 2 - 0.5, this._gonder.z
    );
    this.bayrak.position.set(BAYRAK_G / 2 + 0.1, 0, 0);
    this.bayrak.castShadow = true;
    this.bayrak.userData.birlestirme = false;
    this.bayrakAsilma.userData.birlestirme = false;
    this.bayrakAsilma.add(this.bayrak);
    grup.add(this.bayrakAsilma);
    this._bayrakTemel = this.bayrakGeo.attributes.position.array.slice();
    this._bayrakOlcu = { g: BAYRAK_G, y: BAYRAK_Y };
    this._bayrakTepeY = this.bayrakAsilma.position.y;
    this._bayrakDipY = this._gonder.taban + BAYRAK_Y / 2 + 0.4;

    /* bayrak durumu: 1 = tam göndede, 0 = inmiş */
    this.bayrakSeviye = 1;
    this.bayrakDusman = false;
    this.bayrakKonumu = new THREE.Vector3(
      this.konum.x + this._gonder.x, this.konum.y, this.konum.z + this._gonder.z
    );

    /* ---- hareketsiz parçaları tek ağda birleştir ---- */
    grubuBirlestir(grup, { golge: { castShadow: true, receiveShadow: true } });

    /* bayrak kaidesi engeldir */
    this.carpisanlar.push({
      min: new THREE.Vector3(this.konum.x + this._gonder.x - 0.8, this.taban, this.konum.z + this._gonder.z - 0.8),
      max: new THREE.Vector3(this.konum.x + this._gonder.x + 0.8, this.taban + 2, this.konum.z + this._gonder.z + 0.8)
    });
  }

  /** Yeni harekât: kendi bayrağımız yeniden gönderin tepesinde. */
  bayragiGeriCek() {
    if (this.bayrakDusman && this._ozBayrakDoku) {
      this.bayrakMal.map?.dispose?.();
      this.bayrakMal.map = this.bayrakMal.emissiveMap = this._ozBayrakDoku;
      this.bayrakMal.emissive.copy(this._ozBayrakIsima);
      this.bayrakMal.needsUpdate = true;
    }
    this.bayrakDusman = false;
    this.bayrakSeviye = 1;
  }

  /** Düşman bayrağını gönderin tepesine çeker (üs düştüğünde). */
  dusmanBayragiCek() {
    const tuval = document.createElement('canvas');
    tuval.width = 192; tuval.height = 128;
    const c = tuval.getContext('2d');
    // kara zemin, kaba kırmızı işaret: düşman flaması
    const grad = c.createLinearGradient(0, 0, 192, 128);
    grad.addColorStop(0, '#1b1512'); grad.addColorStop(1, '#0c0908');
    c.fillStyle = grad; c.fillRect(0, 0, 192, 128);
    c.strokeStyle = '#5a1a12'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(34, 26); c.lineTo(158, 102); c.stroke();
    c.beginPath(); c.moveTo(158, 26); c.lineTo(34, 102); c.stroke();
    c.fillStyle = '#7a2318';
    c.beginPath(); c.arc(96, 64, 23, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#120d0b';
    c.beginPath(); c.arc(96, 64, 13, 0, Math.PI * 2); c.fill();
    // yıpranma
    c.globalAlpha = 0.18; c.fillStyle = '#000';
    for (let i = 0; i < 90; i++) {
      c.fillRect(Math.random() * 192, Math.random() * 128, Math.random() * 9, Math.random() * 4);
    }
    c.globalAlpha = 1;
    const doku = new THREE.CanvasTexture(tuval);
    doku.colorSpace = THREE.SRGBColorSpace;
    /* Kendi bayrağımızı atma: sonraki harekâtta geri çekilecek. */
    if (!this._ozBayrakDoku) {
      this._ozBayrakDoku = this.bayrakMal.map;
      this._ozBayrakIsima = this.bayrakMal.emissive.clone();
    }
    this.bayrakMal.map = this.bayrakMal.emissiveMap = doku;
    this.bayrakMal.emissive.set(0xffffff);
    this.bayrakMal.emissiveIntensity = 0.3;
    this.bayrakMal.needsUpdate = true;
  }

  /** Oyuncu etkileşim alanında mı? */
  yakinMi(konum) {
    return konum.distanceTo(this.etkilesimKonumu) < this.etkilesimYaricap;
  }

  guncelle(dt, zaman) {
    // etkileşim halkası nabzı
    this.halkaMalzeme.opacity = 0.25 + Math.sin(zaman * 2.6) * 0.18;
    this.halka.scale.setScalar(1 + Math.sin(zaman * 2.6) * 0.04);

    // bayrak göndede mi? (indirilme/çekilme animasyonu)
    if (this.bayrakAsilma) {
      this.bayrakAsilma.position.y =
        this._bayrakDipY + (this._bayrakTepeY - this._bayrakDipY) * this.bayrakSeviye;
      this.bayrakAsilma.visible = this.bayrakSeviye > 0.02;
    }

    if (!this.bayrakDusman) this.bayrakMal.emissiveIntensity = 0.13 - 0.05 * YAPI_UNI.uGece.value; // gece kaidedeki projektörler vurur
    /* Dalgalar gönderden uca KOŞAR: her kıvrım büyüyerek ilerler,
       rüzgâr düşünce uç sarkar, esince gerilir. */
    const p = this.bayrakGeo.attributes.position, t = this._bayrakTemel, G = this._bayrakOlcu.g, H = this._bayrakOlcu.y;
    const r = 0.62 + Math.sin(zaman * 0.21) * 0.2 + Math.sin(zaman * 0.57 + 1.3) * 0.16 + (RUZGAR.uEsinti.value) * 0.16;
    for (let i = 0; i < p.count; i++) {
      const x = Math.max(0, t[i * 3] + G / 2), y = t[i * 3 + 1], u = x / G, v = y / H + 0.5;
      const f = x * 2.05 - zaman * (3.1 + r) + v * 0.75, k = Math.pow(u, 0.85) * (1 - Math.exp(-x * 1.6));
      const z = (Math.sin(f) * 0.36 + Math.sin(f * 1.83 + v * 1.9 + 0.6) * 0.115 + Math.sin(x * 6.1 - zaman * 8.3 + v * 4.0) * 0.028 * u) * k * (0.55 + r * 0.6);
      /* kıvrıldıkça boy kısalır; üst köşe sarkar, alt kenar geriden gelir */
      const kis = Math.abs(Math.cos(f)) * 0.10 * k * r, sark = u * u * (0.62 - r * 0.42) * (0.75 + v * 0.35);
      p.setXYZ(i, x - G / 2 - x * kis * 0.5 - sark * 0.18, y - sark + Math.sin(f * 0.9 + 1) * 0.045 * k, z + (1 - v) * 0.10 * k);
    }
    p.needsUpdate = true;
    this.bayrakGeo.computeVertexNormals();
  }

  yikim() {
    this.nesne.traverse((n) => n.geometry?.dispose?.());
    for (const m of this._malzemeler) m.dispose();
    this.halkaMalzeme.dispose();
  }
}

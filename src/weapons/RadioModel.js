/* ============================================================
   BORGENEKON — birlik telsizi (el modeli)

   Telsiz artık GERÇEKTEN elde tutulur: ekranın sağ altından
   gelen bir önkol, gövdeyi saran bir el, başparmak bas-konuş
   (PTT) düğmesinin üstünde. Duruş silahla aynı kurallara uyar —
   yürürken sallanır, koşarken aşağı iner, nefesle oynar,
   konuşurken ağza kalkar.

   Eskiden model göz hizasında, ekranın solunda, hiç sallanmayan
   bir nesne olarak duruyordu; elde tutulmuş gibi görünmüyordu.
   ============================================================ */

import * as THREE from 'three';
import { elYap } from './ViewModel.js';
import { yaklas, kistir } from '../core/Utils.js';

/* Duruşlar (silah kamerası uzayında) */
const DINLENME_KONUM = new THREE.Vector3(0.050, -0.118, -0.380);
const DINLENME_ACI = new THREE.Euler(-0.09, -0.62, 0.15);
const KONUSMA_KONUM = new THREE.Vector3(0.030, -0.048, -0.306);
const KONUSMA_ACI = new THREE.Euler(-0.27, -0.52, 0.05);
const KOSU_KONUM = new THREE.Vector3(0.112, -0.238, -0.350);
const KOSU_ACI = new THREE.Euler(0.26, -0.95, 0.46);

export class TelsizModeli {
  constructor(sahne) {
    this.grup = new THREE.Group();
    this.grup.name = 'birlik-telsizi';
    this.grup.visible = false;

    /* taşıyıcı: duruş/sallanma burada uygulanır, model ölçeği
       ayrı kalsın diye iki katman var */
    this.tasiyici = new THREE.Group();
    this.grup.add(this.tasiyici);

    this._konusma = 0;
    this._hedefKonusma = 0;
    this._kosuOran = 0;
    this._yurumeFazi = 0;
    this._sallanma = new THREE.Vector2();
    this._malzemeler = [];
    this._geometriler = [];
    this._dokular = [];
    this._hedefKonum = new THREE.Vector3();
    this._hedefAci = new THREE.Euler();
    sahne.add(this.grup);

    const malzeme = (ayar) => {
      const m = new THREE.MeshStandardMaterial(ayar);
      this._malzemeler.push(m);
      return m;
    };
    const mesh = (geometry, material, x = 0, y = 0, z = 0, ebeveyn = this.tasiyici) => {
      this._geometriler.push(geometry);
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      m.castShadow = false;
      m.receiveShadow = false;
      ebeveyn.add(m);
      return m;
    };

    /* ---------------- malzemeler ---------------- */
    const govdeMal = malzeme({ color: 0x2b312b, roughness: 0.76, metalness: 0.22 });
    const lastik = malzeme({ color: 0x151815, roughness: 0.95, metalness: 0.02 });
    const kenar = malzeme({ color: 0x1b201d, roughness: 0.42, metalness: 0.78 });
    const tus = malzeme({ color: 0x4d5546, roughness: 0.62, metalness: 0.14 });
    const parlak = malzeme({ color: 0xd7b65d, roughness: 0.3, metalness: 0.85 });
    const kirmizi = malzeme({
      color: 0xc4452c, roughness: 0.5, metalness: 0.1,
      emissive: 0x3a0f06, emissiveIntensity: 0.5
    });
    const kilif = malzeme({ color: 0x3a4133, roughness: 0.92, metalness: 0.04 });

    /* ---------------- gövde ---------------- */
    const GEN = 0.172, YUK = 0.268, DER = 0.062;

    mesh(new THREE.BoxGeometry(GEN, YUK, DER), govdeMal);
    // ön çerçeve (ekran ve ızgarayı çevreler)
    mesh(new THREE.BoxGeometry(GEN * 0.94, YUK * 0.62, 0.008), kenar, 0, 0.043, DER / 2 + 0.002);
    // üst kapak
    mesh(new THREE.BoxGeometry(GEN * 1.05, 0.042, DER * 1.08), kenar, 0, YUK / 2 - 0.012, 0);
    // alt kapak
    mesh(new THREE.BoxGeometry(GEN * 1.05, 0.03, DER * 1.08), kenar, 0, -YUK / 2 + 0.01, 0);

    // yan lastik zırh dilimleri (kavrama yüzeyi)
    for (const yan of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        mesh(new THREE.BoxGeometry(0.012, 0.018, DER * 0.92), lastik,
          yan * (GEN / 2 + 0.002), -0.085 + i * 0.026, 0);
      }
    }

    // arka batarya paketi
    mesh(new THREE.BoxGeometry(GEN * 0.9, YUK * 0.6, 0.022), lastik, 0, -0.03, -DER / 2 - 0.009);
    // kemer klipsi
    const klips = mesh(new THREE.BoxGeometry(0.052, 0.082, 0.009), kenar, 0, 0.012, -DER / 2 - 0.024);
    klips.rotation.x = 0.06;

    /* ---------------- ekran ---------------- */
    const tuval = document.createElement('canvas');
    tuval.width = 256; tuval.height = 160;
    const c = tuval.getContext('2d');
    c.fillStyle = '#16200f';
    c.fillRect(0, 0, 256, 160);
    // ızgara dokusu
    c.globalAlpha = 0.18;
    c.strokeStyle = '#8fc45f';
    for (let y = 0; y < 160; y += 6) {
      c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(256, y + 0.5); c.stroke();
    }
    c.globalAlpha = 1;
    // üst satır: birlik adı
    c.fillStyle = '#b9e585';
    c.font = 'bold 24px monospace';
    c.fillText('BOLUK HATTI', 12, 32);
    // kanal
    c.font = 'bold 54px monospace';
    c.fillText('CH 06', 12, 92);
    // sinyal çubukları
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i < 4 ? '#b9e585' : '#38491f';
      c.fillRect(176 + i * 15, 46 - i * 8, 10, 12 + i * 8);
    }
    // alt satır: pil ve mod
    c.fillStyle = '#7fae55';
    c.font = 'bold 20px monospace';
    c.fillText('PIL 78%', 12, 134);
    c.fillText('SIFRELI', 150, 134);
    const ekranDokusu = new THREE.CanvasTexture(tuval);
    ekranDokusu.colorSpace = THREE.SRGBColorSpace;
    this._dokular.push(ekranDokusu);
    const ekranMal = new THREE.MeshBasicMaterial({ map: ekranDokusu });
    this._malzemeler.push(ekranMal);
    mesh(new THREE.PlaneGeometry(GEN * 0.76, YUK * 0.3), ekranMal, 0, 0.072, DER / 2 + 0.007);

    /* ---------------- hoparlör ızgarası ---------------- */
    const delikGeo = new THREE.CylinderGeometry(0.0038, 0.0038, 0.003, 6);
    this._geometriler.push(delikGeo);
    for (let satir = 0; satir < 4; satir++) {
      for (let sutun = 0; sutun < 6; sutun++) {
        const d = new THREE.Mesh(delikGeo, kenar);
        d.rotation.x = Math.PI / 2;
        d.position.set(-0.044 + sutun * 0.0176, -0.012 - satir * 0.0155, DER / 2 + 0.004);
        this.tasiyici.add(d);
      }
    }

    /* ---------------- tuş takımı ---------------- */
    for (let i = 0; i < 3; i++) {
      mesh(new THREE.BoxGeometry(0.03, 0.016, 0.01), tus,
        -0.04 + i * 0.04, -0.092, DER / 2 + 0.004);
    }
    // durum lambası
    mesh(new THREE.SphereGeometry(0.0075, 8, 6), kirmizi, 0.062, 0.113, DER / 2 + 0.003);

    /* ---------------- PTT (bas-konuş) ---------------- */
    this.ptt = mesh(new THREE.BoxGeometry(0.014, 0.05, 0.03), tus,
      -GEN / 2 - 0.006, 0.028, 0);
    // yan kanal düğmeleri
    mesh(new THREE.BoxGeometry(0.012, 0.018, 0.024), lastik, -GEN / 2 - 0.005, -0.028, 0);

    /* ---------------- üst düğmeler ---------------- */
    const kanalDugmesi = mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.019, 12), kenar,
      0.05, YUK / 2 + 0.016, 0);
    kanalDugmesi.rotation.x = 0;
    const sesDugmesi = mesh(new THREE.CylinderGeometry(0.0125, 0.0145, 0.017, 12), tus,
      -0.048, YUK / 2 + 0.015, 0);
    sesDugmesi.rotation.x = 0;

    /* ---------------- anten ---------------- */
    const antenKaide = mesh(new THREE.CylinderGeometry(0.0115, 0.014, 0.026, 10), kenar,
      -0.012, YUK / 2 + 0.02, 0);
    const antenGovde = mesh(new THREE.CylinderGeometry(0.0045, 0.0085, 0.2, 8), lastik,
      -0.012, YUK / 2 + 0.133, 0);
    antenGovde.rotation.z = -0.07;
    const antenUcu = mesh(new THREE.SphereGeometry(0.006, 8, 6), parlak,
      -0.0205, YUK / 2 + 0.235, 0);
    antenUcu.scale.set(0.85, 1.25, 0.85);

    /* ---------------- el ve önkol ----------------
       Tek el gövdenin sağ kenarını sarar, başparmak PTT'ye
       uzanır; önkol ekranın sağ alt köşesine doğru iner. */
    const el = elYap('sag');
    this._el = el;
    /* Avuç gövdenin SAĞ arka köşesine oturur. Parmaklar -X yönüne
       (gövdenin önüne doğru) uzansın diye el Y çevresinde çevrilir;
       gövde ekseni dikey olduğu için sarma düzlemi XZ: avuç X
       çevresinde 90° döner. */
    el.grup.position.set(0.104, -0.030, -0.002);
    el.grup.rotation.set(0.10, Math.PI, 0.14);
    el.avucAcisi(-Math.PI / 2, 0, -0.10);
    el.parmaklariAyarla([0.62, 0.68, 0.68, 0.62], 0.45);
    this.tasiyici.add(el.grup);

    // önkol: elin bileğinden sağ alta uzanır
    const onkol = mesh(new THREE.CapsuleGeometry(0.036, 0.22, 4, 8), kilif,
      0.150, -0.192, -0.052);
    onkol.rotation.set(-0.40, 0, 0.52);
    // bilek kılıfı
    const bilek = mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.038, 10), lastik,
      0.112, -0.092, -0.026);
    bilek.rotation.set(-0.40, 0, 0.52);

    /* ---------------- kayış ---------------- */
    const kayis = mesh(new THREE.TorusGeometry(0.03, 0.0045, 6, 14), lastik,
      0.052, -YUK / 2 - 0.016, -0.004);
    kayis.rotation.set(Math.PI / 2, 0, 0.3);

    /* geometrileri topla (elYap içindekiler dâhil) */
    const gorulen = new Set(this._geometriler);
    this.grup.traverse((n) => {
      if (n.geometry && !gorulen.has(n.geometry)) {
        gorulen.add(n.geometry);
        this._geometriler.push(n.geometry);
      }
    });

    this.tasiyici.scale.setScalar(0.44);
    this.grup.position.copy(DINLENME_KONUM);
    this.grup.rotation.copy(DINLENME_ACI);
  }

  elde(gorunur) {
    this.grup.visible = gorunur;
    if (gorunur) {
      // her çıkarışta duruş baştan başlasın
      this._kosuOran = 0;
      this._sallanma.set(0, 0);
      this.grup.position.copy(DINLENME_KONUM);
      this.grup.rotation.copy(DINLENME_ACI);
    } else {
      this.konus(false);
      this._konusma = 0;
    }
  }

  konus(etkin = true) {
    this._hedefKonusma = etkin ? 1 : 0;
  }

  /**
   * @param {number} dt
   * @param {object} [baglam] oyuncunun silah bağlamı. Verilirse telsiz
   *   yürüyüş sallanması, koşu duruşu ve nefesle birlikte oynar.
   */
  guncelle(dt, baglam = null) {
    this._konusma = yaklas(this._konusma, this._hedefKonusma, 8, dt);
    const p = this._konusma * this._konusma * (3 - 2 * this._konusma);

    const konum = this._hedefKonum.lerpVectors(DINLENME_KONUM, KONUSMA_KONUM, p);
    const aci = this._hedefAci;
    aci.set(
      THREE.MathUtils.lerp(DINLENME_ACI.x, KONUSMA_ACI.x, p),
      THREE.MathUtils.lerp(DINLENME_ACI.y, KONUSMA_ACI.y, p),
      THREE.MathUtils.lerp(DINLENME_ACI.z, KONUSMA_ACI.z, p)
    );

    if (!this.grup.visible) {
      this.grup.position.copy(konum);
      this.grup.rotation.copy(aci);
      return;
    }

    if (baglam) {
      const hiz = baglam.hareketHizi ?? 0;
      const siddet = kistir(hiz / 5.2, 0, 1);

      /* --- koşu duruşu: telsiz indirilir --- */
      const kosuHedef = (baglam.kosuyor && siddet > 0.25) ? 1 : 0;
      this._kosuOran = yaklas(this._kosuOran, kosuHedef, 7, dt);
      const k = this._kosuOran * (1 - p * 0.8);
      if (k > 0.001) {
        konum.lerp(KOSU_KONUM, k * 0.9);
        aci.x = THREE.MathUtils.lerp(aci.x, KOSU_ACI.x, k * 0.9);
        aci.y = THREE.MathUtils.lerp(aci.y, KOSU_ACI.y, k * 0.9);
        aci.z = THREE.MathUtils.lerp(aci.z, KOSU_ACI.z, k * 0.9);
      }

      /* --- yürüyüş sallanması --- */
      this._yurumeFazi += dt * (baglam.kosuyor ? 11.5 : 7.4) * Math.max(siddet, 0.001);
      konum.x += Math.sin(this._yurumeFazi) * 0.016 * siddet;
      konum.y += Math.abs(Math.cos(this._yurumeFazi)) * 0.013 * siddet;
      aci.z += Math.sin(this._yurumeFazi) * 0.05 * siddet;

      /* --- fare sallanması (sway) --- */
      const hedefSX = kistir(-(baglam.fareDx ?? 0) * 0.0016, -0.035, 0.035);
      const hedefSY = kistir(-(baglam.fareDy ?? 0) * 0.0016, -0.035, 0.035);
      this._sallanma.x = yaklas(this._sallanma.x, hedefSX, 7, dt);
      this._sallanma.y = yaklas(this._sallanma.y, hedefSY, 7, dt);
      konum.x += this._sallanma.x;
      konum.y += this._sallanma.y;
      aci.y += this._sallanma.x * 0.9;
      aci.x += this._sallanma.y * 0.9;

      /* --- nefes --- */
      const nefes = (baglam.zaman ?? 0) * 1.35;
      konum.x += Math.sin(nefes) * 0.0026;
      konum.y += Math.sin(nefes * 1.7) * 0.0030;

      /* --- yatma / yana yaslanma --- */
      const yat = baglam.yatmaOrani ?? 0;
      if (yat > 0.001) { konum.y -= 0.05 * yat; konum.z += 0.04 * yat; aci.x += 0.1 * yat; }
      const yan = baglam.yanEgim ?? 0;
      if (Math.abs(yan) > 0.001) { konum.x -= yan * 0.04; aci.z += yan * 0.15; }

      /* --- zıplama / düşme --- */
      if (baglam.dikeyHiz !== undefined) {
        konum.y -= kistir(baglam.dikeyHiz * 0.011, -0.055, 0.055);
      }
    }

    /* --- konuşurken hafif titreşim (eli hissettirir) --- */
    if (p > 0.02) {
      const t = (baglam?.zaman ?? 0) * 26;
      konum.y += Math.sin(t) * 0.0014 * p;
      aci.z += Math.sin(t * 1.3) * 0.008 * p;
    }

    const yumusak = 1 - Math.exp(-16 * dt);
    this.grup.position.lerp(konum, yumusak);
    this.grup.rotation.x = yaklas(this.grup.rotation.x, aci.x, 16, dt);
    this.grup.rotation.y = yaklas(this.grup.rotation.y, aci.y, 16, dt);
    this.grup.rotation.z = yaklas(this.grup.rotation.z, aci.z, 16, dt);

    /* PTT düğmesi konuşurken basılı durur */
    if (this.ptt) {
      this.ptt.position.x = yaklas(
        this.ptt.position.x,
        (-0.172 / 2 - 0.006) + (p > 0.5 ? 0.004 : 0),
        18, dt
      );
    }
    /* başparmak konuşurken PTT'ye bastırır */
    if (this._el) {
      this._el.parmaklariAyarla([0.62, 0.68, 0.68, 0.62], 0.45 + p * 0.28);
    }
  }

  yikim() {
    this.grup.parent?.remove(this.grup);
    const gorulen = new Set();
    for (const g of this._geometriler) {
      if (gorulen.has(g)) continue;
      gorulen.add(g);
      g.dispose?.();
    }
    for (const m of this._malzemeler) m.dispose?.();
    for (const d of this._dokular) d.dispose?.();
  }
}

/* ============================================================
   BORGENEKON — silah deposu ve ikmal noktası
   Oyuncu burada başlar; market etkileşimi buradan açılır.
   ============================================================ */

import * as THREE from 'three';
import { varliklar } from '../core/Assets.js';
import { rastgele, kistir } from '../core/Utils.js';
import { yuzeyVer } from './YapiYuzey.js';
import { grubuBirlestir } from '../core/Birlestir.js';

export const DEPO_KONUM = new THREE.Vector3(34, 0, 46);

export class SilahDeposu {
  constructor(arazi) {
    this.arazi = arazi;
    this.nesne = new THREE.Group();
    this.nesne.name = 'silah-deposu';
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

  /** Ayak izi içindeki en düşük zemin — platform havada kalmasın. */
  _tabanYuksekligi(x, z, g, d) {
    let enDusuk = Infinity;
    for (let i = -1; i <= 1; i++) {
      for (let k = -1; k <= 1; k++) {
        const y = this.arazi.yukseklik(x + (i * g) / 2, z + (k * d) / 2);
        if (y < enDusuk) enDusuk = y;
      }
    }
    return enDusuk;
  }

  _olustur() {
    const grup = this.nesne;
    grup.position.copy(this.konum);

    const metal = new THREE.MeshStandardMaterial({
      map: varliklar.metalDokusu(), roughness: 0.62, metalness: 0.74, color: 0x5f6a5a
    });
    const metalKoyu = new THREE.MeshStandardMaterial({
      map: varliklar.metalDokusu(), roughness: 0.7, metalness: 0.6, color: 0x3f4a3c
    });
    const beton = new THREE.MeshStandardMaterial({
      map: varliklar.betonDokusu(), roughness: 0.93, metalness: 0.02, color: 0xa39d90
    });
    const ahsap = new THREE.MeshStandardMaterial({ color: 0x6d5537, roughness: 0.9 });
    yuzeyVer(beton, 'beton'); yuzeyVer(ahsap, 'ahsap'); yuzeyVer(metal, 'sac', 0.5);
    this._malzemeler = [metal, metalKoyu, beton, ahsap];

    /* ---- beton platform ve temeli ---- */
    const temel = new THREE.Mesh(new THREE.BoxGeometry(14, 3.2, 11), beton);
    temel.position.y = -1.6;
    temel.receiveShadow = true;
    grup.add(temel);

    const platform = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 11), beton);
    platform.position.y = 0.15;
    platform.receiveShadow = true;
    grup.add(platform);

    /* ---- konteyner gövde ---- */
    const g = 9, y = 3.1, d = 5.6;
    const govde = new THREE.Mesh(new THREE.BoxGeometry(g, y, d), metal);
    govde.position.set(-1.2, y / 2 + 0.3, -1.4);
    govde.castShadow = govde.receiveShadow = true;
    grup.add(govde);

    // oluklu yüzey hissi: dikey çıkıntılar
    for (let i = 0; i < 18; i++) {
      const cub = new THREE.Mesh(new THREE.BoxGeometry(0.1, y * 0.94, 0.1), metalKoyu);
      cub.position.set(-1.2 - g / 2 + 0.3 + i * (g - 0.6) / 17, y / 2 + 0.3, -1.4 + d / 2 + 0.03);
      grup.add(cub);
    }

    // çatı kenarı
    const cati = new THREE.Mesh(new THREE.BoxGeometry(g + 0.5, 0.18, d + 0.5), metalKoyu);
    cati.position.set(-1.2, y + 0.42, -1.4);
    cati.castShadow = true;
    grup.add(cati);

    // açık kapı (iki kanat)
    for (const yon of [-1, 1]) {
      const kanat = new THREE.Mesh(new THREE.BoxGeometry(2.3, y * 0.88, 0.1), metalKoyu);
      kanat.position.set(-1.2 + yon * 2.6, y * 0.44 + 0.3, -1.4 + d / 2 + 0.1);
      kanat.rotation.y = yon * 1.05;
      kanat.castShadow = true;
      grup.add(kanat);
    }

    // iç karanlık
    const ic = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, y * 0.86),
      new THREE.MeshBasicMaterial({ color: 0x0a0c0b })
    );
    ic.position.set(-1.2, y * 0.43 + 0.3, -1.4 + d / 2 - 0.02);
    grup.add(ic);

    /* ---- silah rafı ---- */
    const raf = new THREE.Group();
    raf.position.set(-1.2, 0.3, -1.4 + d / 2 - 0.5);
    for (let k = 0; k < 2; k++) {
      const tahta = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.5), ahsap);
      tahta.position.set(0, 0.75 + k * 0.85, 0);
      raf.add(tahta);
    }
    for (const sx of [-2.05, 2.05]) {
      const dik = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.8, 0.5), ahsap);
      dik.position.set(sx, 0.9, 0);
      raf.add(dik);
    }
    // rafta duran silah silüetleri
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.75, 0.07),
        new THREE.MeshStandardMaterial({ color: 0x25282a, roughness: 0.55, metalness: 0.6 })
      );
      s.position.set(-1.7 + i * 0.68, 1.22, 0.02);
      s.rotation.z = rastgele(-0.08, 0.08);
      raf.add(s);
    }
    grup.add(raf);

    /* ---- cephane sandıkları ---- */
    const sandikler = [
      [4.3, 0, -2.6, 0.2], [4.3, 0.62, -2.6, -0.1], [5.4, 0, -1.2, 0.5],
      [3.4, 0, 0.6, -0.4], [-6.2, 0, 1.4, 0.3], [-5.4, 0, -3.2, 0.1]
    ];
    for (const [sx, sy, sz, ra] of sandikler) {
      const sandik = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.6, 0.78), ahsap);
      sandik.position.set(sx, 0.3 + sy + 0.3, sz);
      sandik.rotation.y = ra;
      sandik.castShadow = sandik.receiveShadow = true;
      grup.add(sandik);
      // kapak çizgisi
      const kapak = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 0.81), metalKoyu);
      kapak.position.set(sx, 0.3 + sy + 0.63, sz);
      kapak.rotation.y = ra;
      grup.add(kapak);
    }

    /* ---- ikmal masası (market noktası) ---- */
    const masa = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 1.2), ahsap);
    masa.position.set(2.2, 1.1, 2.6);
    masa.castShadow = masa.receiveShadow = true;
    grup.add(masa);
    for (const [mx, mz] of [[1.0, 2.1], [3.4, 2.1], [1.0, 3.1], [3.4, 3.1]]) {
      const ayak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.1), metalKoyu);
      ayak.position.set(mx, 0.83, mz);
      grup.add(ayak);
    }

    // market ışıklı tabela
    const tabelaTuval = document.createElement('canvas');
    tabelaTuval.width = 256; tabelaTuval.height = 64;
    const tg = tabelaTuval.getContext('2d');
    tg.fillStyle = '#10151a'; tg.fillRect(0, 0, 256, 64);
    tg.strokeStyle = '#e2b857'; tg.lineWidth = 3; tg.strokeRect(3, 3, 250, 58);
    tg.fillStyle = '#f6dd9b'; tg.font = 'bold 24px Arial'; tg.textAlign = 'center';
    tg.fillText('İKMAL', 128, 28);
    tg.font = '15px Arial'; tg.fillStyle = '#8a99a4';
    tg.fillText('CEPHANE · TAKVİYE', 128, 50);
    const tabelaDoku = new THREE.CanvasTexture(tabelaTuval);
    tabelaDoku.colorSpace = THREE.SRGBColorSpace;
    const tabela = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.65),
      new THREE.MeshBasicMaterial({ map: tabelaDoku, transparent: false })
    );
    tabela.position.set(2.2, 2.25, 2.1);
    grup.add(tabela);

    this.tabelaIsik = new THREE.PointLight(0xffd79a, 6, 12, 2);
    this.tabelaIsik.position.set(2.2, 2.1, 2.9);
    grup.add(this.tabelaIsik);

    /* ---- etkileşim halkası ---- */
    const halkaGeo = new THREE.RingGeometry(1.5, 1.75, 44);
    this.halkaMalzeme = new THREE.MeshBasicMaterial({
      color: 0xe2b857, transparent: true, opacity: 0.4, side: THREE.DoubleSide
    });
    this.halka = new THREE.Mesh(halkaGeo, this.halkaMalzeme);
    this.halka.userData.birlestirme = false;   // nabız animasyonu var
    this.halka.rotation.x = -Math.PI / 2;
    this.halka.position.set(2.2, 0.33, 3.9);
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
    this._gonder = { x: GONDER_X, z: GONDER_Z, boy: GONDER_BOY, taban: 0.85 };

    /* ---- Borgenekon sancağı ----
       Özgün tasarım: koyu kızıl zemin, gönder tarafında kum rengi
       dikey bant, merkezde mızrak ucu biçiminde altın arma, içinde
       sınır sıradağları ve üstünde tek yıldız; alt kenarda altın
       şerit. (Eskiden zemin yeşildi ve üstüne yeşil ışıma
       bindiği için bayrak tümden yeşil bir leke gibi görünüyordu.) */
    const bayrakTuval = document.createElement('canvas');
    bayrakTuval.width = 288; bayrakTuval.height = 192;
    const bg = bayrakTuval.getContext('2d');
    const G = 288, Y = 192;

    // zemin: koyu kızıl, köşelere doğru derinleşir
    const zeminGrad = bg.createLinearGradient(0, 0, G, Y);
    zeminGrad.addColorStop(0, '#9e2520');
    zeminGrad.addColorStop(0.5, '#86191a');
    zeminGrad.addColorStop(1, '#651113');
    bg.fillStyle = zeminGrad;
    bg.fillRect(0, 0, G, Y);

    // gönder tarafı kum rengi bant + ince ayırıcı çizgiler
    const bantG = G * 0.185;
    const bantGrad = bg.createLinearGradient(0, 0, bantG, 0);
    bantGrad.addColorStop(0, '#d9cfae');
    bantGrad.addColorStop(1, '#b8aa84');
    bg.fillStyle = bantGrad;
    bg.fillRect(0, 0, bantG, Y);
    bg.fillStyle = '#5d0f11';
    bg.fillRect(bantG, 0, 3, Y);
    bg.fillStyle = '#d8b65c';
    bg.fillRect(bantG + 4, 0, 2, Y);

    // bant içinde üç rütbe şeridi (kızıl)
    bg.fillStyle = '#86191a';
    for (let i = 0; i < 3; i++) {
      const cy = Y * (0.27 + i * 0.23);
      bg.beginPath();
      bg.moveTo(bantG * 0.24, cy - Y * 0.075);
      bg.lineTo(bantG * 0.76, cy);
      bg.lineTo(bantG * 0.24, cy + Y * 0.075);
      bg.lineTo(bantG * 0.44, cy);
      bg.closePath();
      bg.fill();
    }

    // merkez arma: mızrak ucu / kalkan
    const mx = G * 0.59, my = Y * 0.5;
    const armaGrad = bg.createLinearGradient(mx, my - 66, mx, my + 66);
    armaGrad.addColorStop(0, '#f7e3a6');
    armaGrad.addColorStop(0.48, '#e2b857');
    armaGrad.addColorStop(1, '#9c7320');

    bg.strokeStyle = armaGrad; bg.lineWidth = 6; bg.lineJoin = 'round';
    bg.beginPath();
    bg.moveTo(mx, my - 63);
    bg.lineTo(mx + 45, my - 30);
    bg.lineTo(mx + 45, my + 15);
    bg.lineTo(mx, my + 66);
    bg.lineTo(mx - 45, my + 15);
    bg.lineTo(mx - 45, my - 30);
    bg.closePath();
    bg.stroke();
    bg.fillStyle = 'rgba(247,227,166,.12)';
    bg.fill();

    // içindeki sıradağ silueti (ülkenin sınır hattı)
    bg.fillStyle = armaGrad;
    bg.beginPath();
    bg.moveTo(mx - 36, my + 30);
    bg.lineTo(mx - 13, my - 12);
    bg.lineTo(mx - 1, my + 9);
    bg.lineTo(mx + 15, my - 24);
    bg.lineTo(mx + 36, my + 30);
    bg.closePath();
    bg.fill();

    // tek yıldız
    bg.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 16 : 6.8;
      const px = mx + Math.cos(a) * r, py = (my - 34) + Math.sin(a) * r;
      i === 0 ? bg.moveTo(px, py) : bg.lineTo(px, py);
    }
    bg.closePath();
    bg.fill();

    // alt sınır şeridi
    bg.fillStyle = '#d8b65c';
    bg.fillRect(G * 0.235, Y * 0.9, G * 0.72, 4);

    // kumaş dokusu: ince yatay dokuma + hafif dikey kıvrım gölgesi
    bg.globalAlpha = 0.06;
    for (let i = 0; i < Y; i += 3) {
      bg.fillStyle = i % 6 === 0 ? '#000' : '#fff';
      bg.fillRect(0, i, G, 1);
    }
    bg.globalAlpha = 1;
    const kivrim = bg.createLinearGradient(0, 0, G, 0);
    kivrim.addColorStop(0.00, 'rgba(0,0,0,.20)');
    kivrim.addColorStop(0.18, 'rgba(255,255,255,.06)');
    kivrim.addColorStop(0.42, 'rgba(0,0,0,.12)');
    kivrim.addColorStop(0.68, 'rgba(255,255,255,.05)');
    kivrim.addColorStop(1.00, 'rgba(0,0,0,.16)');
    bg.fillStyle = kivrim;
    bg.fillRect(0, 0, G, Y);

    const bayrakDoku = new THREE.CanvasTexture(bayrakTuval);
    bayrakDoku.colorSpace = THREE.SRGBColorSpace;

    const BAYRAK_G = 5.2, BAYRAK_Y = 3.45;
    this.bayrakGeo = new THREE.PlaneGeometry(BAYRAK_G, BAYRAK_Y, 26, 14);
    this.bayrakMal = new THREE.MeshStandardMaterial({
      map: bayrakDoku, side: THREE.DoubleSide, roughness: 0.74, metalness: 0.0,
      /* Işıma dokunun rengini bastırmasın: nötr ve çok zayıf.
         (Yeşil ışıma, bayrağın tüm deseninin üstüne yeşil bir
         perde çekiyordu.) */
      emissive: 0x241414, emissiveIntensity: 0.14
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

    /* ---- çarpışma ---- */
    this.carpisanlar.push({
      min: new THREE.Vector3(this.konum.x - 1.2 - g / 2, this.taban, this.konum.z - 1.4 - d / 2),
      max: new THREE.Vector3(this.konum.x - 1.2 + g / 2, this.taban + y + 0.6, this.konum.z - 1.4 + d / 2)
    });
  }

  /** Yeni harekât: kendi bayrağımız yeniden gönderin tepesinde. */
  bayragiGeriCek() {
    if (this.bayrakDusman && this._ozBayrakDoku) {
      this.bayrakMal.map?.dispose?.();
      this.bayrakMal.map = this._ozBayrakDoku;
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
    this.bayrakMal.map = doku;
    this.bayrakMal.emissive.set(0x3a120d);
    this.bayrakMal.emissiveIntensity = 0.45;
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

    // bayrak dalgalanması — daha yumuşak ve katmanlı
    const p = this.bayrakGeo.attributes.position;
    const t = this._bayrakTemel;
    const G = this._bayrakOlcu.g;
    const ruzgar = 0.75 + Math.sin(zaman * 0.23) * 0.3;
    for (let i = 0; i < p.count; i++) {
      const x = t[i * 3], y = t[i * 3 + 1];
      // gönderden uzaklaştıkça serbestlik artar
      const k = Math.pow(kistir((x + G / 2) / G, 0, 1), 1.35);
      const d = Math.sin(zaman * 2.45 + x * 1.55 + y * 0.62) * 0.34
              + Math.sin(zaman * 4.1 + x * 3.2 - y * 1.4) * 0.12
              + Math.sin(zaman * 6.7 + x * 5.6) * 0.045;
      p.setZ(i, d * k * ruzgar);
      // kumaş kısalması (dalga yaparken boyu biraz çekilir)
      p.setX(i, x - k * 0.1 * Math.abs(d) * ruzgar);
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

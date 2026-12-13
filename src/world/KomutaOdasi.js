/* ============================================================
   KomutaOdasi.js — 1 NUMARALI MERKEZ SIĞINAK

   Merkez sığınağın ana galerisine kurulan komuta mevkii:

     · HARİTA MASASI — üstünde sınırın kabartma haritası, pimler,
       cetvel, kalem. Başına geçip (F) hattı buradan yönetirsin.
     · SABİT TELSİZ — masanın ucunda, kulaklığı ve mikrofonuyla.
       Bütün birliğe emir yayınlar.
     · TÜPLÜ TELEVİZYON — sınır gediklerine bakan kameraların
       canlı görüntüsü. Kanal değiştirerek gedikleri tek tek
       izlersin.

   Hepsi sığınağın yerel ekseninde kurulur; grup sığınak
   grubuna eklenir.
   ============================================================ */

import * as THREE from 'three';
import { rastgele } from '../core/Utils.js';

/** Sınır kameralarının baktığı noktalar (dünya ekseni). */
export const KAMERA_NOKTALARI = [
  { ad: 'KUZEY GEDİĞİ', konum: new THREE.Vector3(-46, 3.2, 6), bakis: new THREE.Vector3(-46, 1.4, -24) },
  { ad: 'MERKEZ KAPI', konum: new THREE.Vector3(0, 3.4, 8), bakis: new THREE.Vector3(0, 1.4, -26) },
  { ad: 'DOĞU GEDİĞİ', konum: new THREE.Vector3(48, 3.2, 6), bakis: new THREE.Vector3(48, 1.4, -24) },
  { ad: 'HAT GERİSİ', konum: new THREE.Vector3(0, 7.0, 34), bakis: new THREE.Vector3(0, 1.2, 4) }
];

export class KomutaOdasi {
  /**
   * @param {THREE.Group} siginakGrubu merkez sığınağın grubu
   * @param {object} mal malzemeler
   * @param {object} s {odaMerkez, odaG, odaD, dunyaKonum, aci}
   */
  constructor(siginakGrubu, mal, { odaMerkez, odaD, dunyaKonum, aci }) {
    this.aci = aci;
    this.etkilesimler = [];
    this.carpisanlar = [];

    const M = (renk, puruz = 0.8, metal = 0.1) =>
      new THREE.MeshStandardMaterial({ color: renk, roughness: puruz, metalness: metal });
    this.mal = {
      ahsap: M(0x55402a, 0.84),
      ahsapKoyu: M(0x3a2b1c, 0.88),
      demir: M(0x3d4246, 0.55, 0.72),
      demirKoyu: M(0x272b2e, 0.62, 0.65),
      kahve: M(0x6d5a3c, 0.9),
      harita: M(0xcbbd98, 0.95, 0.0),
      kirmizi: M(0x9d2a22, 0.7),
      mavi: M(0x2a5a86, 0.7),
      yesil: M(0x3f6b3a, 0.7),
      pirinc: M(0xb08d3a, 0.4, 0.8),
      plastik: M(0x2e3134, 0.72, 0.08),
      cam: new THREE.MeshPhysicalMaterial({
        color: 0x9fb8c4, roughness: 0.08, metalness: 0.05,
        transparent: true, opacity: 0.3, clearcoat: 1
      })
    };

    const g = new THREE.Group();
    /* Masa ana galerinin arka duvarına yakın durur. */
    g.position.set(odaMerkez + 3.4, 0, -odaD * 0.22);
    siginakGrubu.add(g);
    this.kok = g;

    this._masa(g);
    this._harita(g);
    this._telsiz(g);
    this._televizyon(g);
    this._detaylar(g);

    /* Dünya uzayındaki etkileşim noktaları */
    const c = Math.cos(aci), s2 = Math.sin(aci);
    const dunya = (lx, lz) => new THREE.Vector3(
      dunyaKonum.x + (g.position.x + lx) * c + (g.position.z + lz) * s2,
      dunyaKonum.y,
      dunyaKonum.z - (g.position.x + lx) * s2 + (g.position.z + lz) * c
    );
    this.masaKonum = dunya(-0.4, 1.1);
    this.telsizKonum = dunya(1.15, 0.2);
    this.tvKonum = dunya(-0.2, -1.5);

    this.etkilesimler.push(
      { tur: 'haritaMasasi', konum: this.masaKonum, yaricap: 2.1,
        metin: 'HARİTA MASASINA GEÇ' },
      { tur: 'sabitTelsiz', konum: this.telsizKonum, yaricap: 1.7,
        metin: 'SABİT TELSİZ · EMİR YAYINLA' },
      { tur: 'kameraEkrani', konum: this.tvKonum, yaricap: 1.9,
        metin: 'SINIR KAMERALARI' }
    );
  }

  /* ------------------------------------------------------------ */
  _kutu(g, y, d, mal, x, yy, z, ebeveyn) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(g, y, d), mal);
    m.position.set(x, yy, z);
    m.castShadow = m.receiveShadow = true;
    ebeveyn.add(m);
    return m;
  }

  _masa(g) {
    const M = this.mal;
    /* tabla: kalın, kenarı pahlı ahşap */
    this._kutu(2.4, 0.08, 1.4, M.ahsap, 0, 0.86, 0, g);
    this._kutu(2.5, 0.05, 1.5, M.ahsapKoyu, 0, 0.81, 0, g);
    /* ayaklar: demir profil */
    for (const dx of [-1.06, 1.06]) {
      for (const dz of [-0.56, 0.56]) {
        this._kutu(0.08, 0.8, 0.08, M.demir, dx, 0.4, dz, g);
      }
      this._kutu(0.07, 0.07, 1.2, M.demir, dx, 0.18, 0, g);
    }
    this._kutu(2.1, 0.07, 0.07, M.demir, 0, 0.18, 0.5, g);
    /* altta harita rulosu rafı */
    this._kutu(2.0, 0.05, 0.5, M.ahsapKoyu, 0, 0.3, -0.2, g);
    for (let i = 0; i < 4; i++) {
      const rulo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.75, 8), M.harita);
      rulo.rotation.z = Math.PI / 2;
      rulo.position.set(-0.7 + i * 0.16, 0.37, -0.2 + rastgele(-0.06, 0.06));
      g.add(rulo);
    }
    this.carpisanlar.push({ lx: 0, lz: 0, g: 2.5, d: 1.5, y: 0.95 });
  }

  _harita(g) {
    const M = this.mal;
    /* kabartma harita: masanın üstüne serilmiş */
    const tuval = document.createElement('canvas');
    tuval.width = 512; tuval.height = 320;
    const c = tuval.getContext('2d');
    c.fillStyle = '#cdbf9b'; c.fillRect(0, 0, 512, 320);
    /* arazi lekeleri */
    for (let i = 0; i < 120; i++) {
      c.fillStyle = `rgba(${150 + Math.random() * 40},${140 + Math.random() * 35},${100 + Math.random() * 30},0.35)`;
      const r = 8 + Math.random() * 34;
      c.beginPath();
      c.ellipse(Math.random() * 512, Math.random() * 320, r, r * 0.6, Math.random() * 3, 0, 6.3);
      c.fill();
    }
    /* sınır hattı */
    c.strokeStyle = '#8c2f24'; c.lineWidth = 4;
    c.setLineDash([14, 8]);
    c.beginPath(); c.moveTo(0, 150); c.lineTo(512, 134); c.stroke();
    c.setLineDash([]);
    /* yollar */
    c.strokeStyle = 'rgba(90,70,45,0.6)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(60, 320); c.lineTo(120, 190); c.lineTo(260, 150); c.stroke();
    /* ızgara */
    c.strokeStyle = 'rgba(70,60,40,0.3)'; c.lineWidth = 1;
    for (let x = 0; x <= 512; x += 42) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 320); c.stroke(); }
    for (let y = 0; y <= 320; y += 42) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
    /* başlık */
    c.fillStyle = '#4a3a22'; c.font = 'bold 20px Arial';
    c.fillText('HUDUT HATTI · 1/25.000', 16, 28);
    c.font = '13px Arial';
    c.fillText('1 NUMARALI MERKEZ SIĞINAK', 16, 48);
    const doku = new THREE.CanvasTexture(tuval);
    doku.colorSpace = THREE.SRGBColorSpace;

    const kagit = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 1.2),
      new THREE.MeshStandardMaterial({ map: doku, roughness: 0.95 }));
    kagit.rotation.x = -Math.PI / 2;
    kagit.position.set(-0.08, 0.905, 0.02);
    kagit.userData.birlestirme = false;
    g.add(kagit);
    this.haritaKagidi = kagit;

    /* pimler: kırmızı düşman, mavi dost */
    const pimYap = (renk, x, z) => {
      const p = new THREE.Group();
      const ine = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, 0.05, 6), M.demir);
      ine.position.y = 0.025;
      p.add(ine);
      const bas = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), renk);
      bas.position.y = 0.054;
      p.add(bas);
      p.position.set(x, 0.905, z);
      g.add(p);
      return p;
    };
    this.pimler = { dusman: [], dost: [] };
    for (let i = 0; i < 5; i++) {
      this.pimler.dusman.push(pimYap(M.kirmizi, -0.7 + i * 0.3, -0.26 + rastgele(-0.08, 0.08)));
    }
    for (let i = 0; i < 4; i++) {
      this.pimler.dost.push(pimYap(M.mavi, -0.55 + i * 0.32, 0.3 + rastgele(-0.06, 0.06)));
    }

    /* cetvel, pergel, kalem, dürbün */
    const cetvel = this._kutu(0.6, 0.008, 0.045, M.pirinc, 0.62, 0.912, -0.38, g);
    cetvel.rotation.y = 0.5;
    const kalem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.16, 6), M.kirmizi);
    kalem.rotation.z = Math.PI / 2;
    kalem.rotation.y = -0.4;
    kalem.position.set(0.5, 0.914, 0.36);
    g.add(kalem);
    /* masa lambası */
    const lambaKol = this._kutu(0.04, 0.42, 0.04, M.demirKoyu, -1.0, 1.12, -0.5, g);
    lambaKol.rotation.z = 0.2;
    const abajur = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.15, 10, 1, true), M.demirKoyu);
    abajur.rotation.x = Math.PI;
    abajur.position.set(-0.9, 1.34, -0.5);
    g.add(abajur);
    const ampul = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 6),
      new THREE.MeshStandardMaterial({
        color: 0xffe6b0, emissive: 0xffc874, emissiveIntensity: 1.8, roughness: 0.5
      }));
    ampul.position.set(-0.9, 1.29, -0.5);
    ampul.userData.birlestirme = false;
    g.add(ampul);
  }

  _telsiz(g) {
    const M = this.mal;
    const t = new THREE.Group();
    t.position.set(1.15, 0.9, 0.2);
    g.add(t);

    /* gövde: yeşil-gri saha telsizi */
    this._kutu(0.46, 0.3, 0.34, M.demirKoyu, 0, 0.15, 0, t);
    this._kutu(0.48, 0.03, 0.36, M.demir, 0, 0.315, 0, t);
    /* ön panel */
    const panel = this._kutu(0.02, 0.22, 0.3, M.plastik, 0.235, 0.16, 0, t);
    panel.userData.birlestirme = false;
    /* düğmeler */
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.02, 10), M.pirinc);
      d.rotation.z = Math.PI / 2;
      d.position.set(0.248, 0.09, -0.1 + i * 0.1);
      t.add(d);
    }
    /* frekans penceresi */
    const pencere = this._kutu(0.012, 0.07, 0.17, M.cam, 0.245, 0.23, 0, t);
    pencere.userData.birlestirme = false;
    const ekran = new THREE.Mesh(
      new THREE.PlaneGeometry(0.15, 0.05),
      new THREE.MeshBasicMaterial({ color: 0x8fe08a, toneMapped: false }));
    ekran.rotation.y = Math.PI / 2;
    ekran.position.set(0.252, 0.23, 0);
    ekran.userData.birlestirme = false;
    t.add(ekran);
    this.telsizEkrani = ekran;
    /* anten */
    const anten = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.003, 0.95, 6), M.demir);
    anten.position.set(-0.18, 0.78, -0.12);
    anten.rotation.z = -0.1;
    t.add(anten);
    /* ahize ve spiral kablo */
    const ahize = this._kutu(0.07, 0.05, 0.19, M.plastik, -0.1, 0.36, 0.14, t);
    ahize.rotation.z = 0.1;
    for (let i = 0; i < 8; i++) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 5, 10), M.plastik);
      h.rotation.y = Math.PI / 2;
      h.position.set(-0.02 + i * 0.012, 0.3 - i * 0.03, 0.2);
      t.add(h);
    }
  }

  _televizyon(g) {
    const M = this.mal;
    const tv = new THREE.Group();
    /* duvara yakın, masanın karşısında bir sehpa üstünde */
    tv.position.set(-0.2, 0, -1.5);
    g.add(tv);

    /* sehpa */
    this._kutu(0.95, 0.06, 0.6, M.ahsap, 0, 0.74, 0, tv);
    for (const dx of [-0.4, 0.4]) {
      for (const dz of [-0.22, 0.22]) {
        this._kutu(0.05, 0.72, 0.05, M.ahsapKoyu, dx, 0.36, dz, tv);
      }
    }

    /* tüplü gövde: arkaya doğru daralan kutu */
    const govde = new THREE.Group();
    govde.position.set(0, 1.08, 0);
    tv.add(govde);
    this._kutu(0.72, 0.56, 0.42, M.kahve, 0, 0, 0, govde);
    /* tüpün arka konisi */
    const tup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.26, 0.3, 12), M.kahve);
    tup.rotation.x = Math.PI / 2;
    tup.position.set(0, 0, -0.33);
    govde.add(tup);
    /* çerçeve */
    this._kutu(0.68, 0.52, 0.03, M.plastik, 0, 0, 0.216, govde);

    /* EKRAN: hafif bombeli, canlı doku buraya yazılır */
    const ekranGeo = new THREE.SphereGeometry(
      0.62, 18, 14, Math.PI * 0.5 - 0.42, 0.84, Math.PI * 0.5 - 0.3, 0.6);
    const ekranDoku = new THREE.CanvasTexture(this._ekranTuvali());
    ekranDoku.colorSpace = THREE.SRGBColorSpace;
    const ekran = new THREE.Mesh(ekranGeo, new THREE.MeshBasicMaterial({
      map: ekranDoku, toneMapped: false
    }));
    ekran.position.set(0, 0, -0.38);
    ekran.userData.birlestirme = false;
    govde.add(ekran);
    this.ekran = ekran;
    this.ekranDoku = ekranDoku;

    /* cam yansıması */
    const camYuzey = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.42), M.cam);
    camYuzey.position.set(0, 0, 0.222);
    camYuzey.userData.birlestirme = false;
    govde.add(camYuzey);

    /* kanal düğmeleri ve hoparlör */
    for (let i = 0; i < 2; i++) {
      const d = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), M.plastik);
      d.rotation.x = Math.PI / 2;
      d.position.set(0.295, 0.13 - i * 0.12, 0.21);
      govde.add(d);
    }
    for (let i = 0; i < 5; i++) {
      this._kutu(0.012, 0.16, 0.012, M.plastik, 0.29, -0.09, 0.2 - i * 0.0, govde);
    }
    /* tepede tavşan kulağı anten */
    for (const yon of [-1, 1]) {
      const a = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.003, 0.6, 6), M.demir);
      a.position.set(yon * 0.12, 0.42, -0.1);
      a.rotation.z = yon * 0.5;
      govde.add(a);
    }

    this.carpisanlar.push({ lx: -0.2, lz: -1.5, g: 1.0, d: 0.7, y: 1.5 });
  }

  _ekranTuvali() {
    const t = document.createElement('canvas');
    t.width = 256; t.height = 192;
    this._ekranCtx = t.getContext('2d');
    this._ekranTuval = t;
    const c = this._ekranCtx;
    c.fillStyle = '#0a120c'; c.fillRect(0, 0, 256, 192);
    return t;
  }

  _detaylar(g) {
    const M = this.mal;
    /* duvarda harita panosu */
    const pano = this._kutu(0.06, 1.0, 1.5, M.ahsapKoyu, 1.75, 1.6, -0.3, g);
    pano.userData.birlestirme = false;
    for (let i = 0; i < 5; i++) {
      this._kutu(0.01, 0.26, 0.2, M.harita,
        1.72, 1.3 + (i % 2) * 0.42, -0.85 + i * 0.3, g);
    }
    /* sandalye */
    const s = new THREE.Group();
    s.position.set(-0.4, 0, 1.15);
    s.rotation.y = Math.PI;
    this._kutu(0.44, 0.06, 0.42, M.ahsap, 0, 0.46, 0, s);
    this._kutu(0.44, 0.5, 0.06, M.ahsap, 0, 0.72, -0.18, s);
    for (const dx of [-0.18, 0.18]) {
      for (const dz of [-0.16, 0.16]) {
        this._kutu(0.04, 0.45, 0.04, M.demir, dx, 0.23, dz, s);
      }
    }
    g.add(s);
    /* sehpada çay bardakları */
    for (let i = 0; i < 2; i++) {
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.019, 0.075, 8), M.cam);
      b.position.set(0.68 + i * 0.09, 0.94, 0.5);
      b.userData.birlestirme = false;
      g.add(b);
    }
  }

  /* ------------------------------------------------------------
     Canlı kamera görüntüsü
     Gerçek bir render hedefi kullanmak ikinci bir çizim geçişi
     demek olurdu. Bunun yerine ekrana, o gedikteki durumu
     gösteren düşük çözünürlüklü bir "kamera görüntüsü" çizilir:
     ufuk, tel örgü, hareketli siluetler, tarama çizgileri ve
     kanal yazısı.
     ------------------------------------------------------------ */
  ekraniCiz(kanal, baglam) {
    const c = this._ekranCtx;
    if (!c) return;
    const n = KAMERA_NOKTALARI[kanal % KAMERA_NOKTALARI.length];
    const zaman = baglam?.zaman ?? 0;
    const gece = baglam?.geceOrani ?? 0;

    /* gökyüzü ve zemin */
    const gokUst = gece > 0.5 ? '#0b1118' : '#2d3a44';
    const gokAlt = gece > 0.5 ? '#141c22' : '#4a5560';
    const grad = c.createLinearGradient(0, 0, 0, 96);
    grad.addColorStop(0, gokUst); grad.addColorStop(1, gokAlt);
    c.fillStyle = grad; c.fillRect(0, 0, 256, 96);
    c.fillStyle = gece > 0.5 ? '#111a14' : '#2a3326';
    c.fillRect(0, 96, 256, 96);

    /* tepeler */
    c.fillStyle = gece > 0.5 ? '#0d1410' : '#232b20';
    c.beginPath(); c.moveTo(0, 96);
    for (let x = 0; x <= 256; x += 16) {
      c.lineTo(x, 88 - Math.sin((x + kanal * 40) * 0.05) * 7);
    }
    c.lineTo(256, 96); c.closePath(); c.fill();

    /* tel örgü direkleri */
    c.strokeStyle = gece > 0.5 ? '#1c2620' : '#3c4435';
    c.lineWidth = 2;
    for (let x = 12; x < 256; x += 34) {
      c.beginPath(); c.moveTo(x, 104); c.lineTo(x, 78); c.stroke();
    }
    c.lineWidth = 1;
    for (let y = 80; y < 104; y += 7) {
      c.beginPath(); c.moveTo(0, y + 2); c.lineTo(256, y); c.stroke();
    }

    /* düşman ve dost siluetleri */
    const dusmanlar = baglam?.dusmanlar ?? [];
    const dostlar = baglam?.dostlar ?? [];
    const ciz = (liste, renk, boy) => {
      c.fillStyle = renk;
      for (const d of liste) {
        if (!d.canli) continue;
        const dx = d.konum.x - n.konum.x;
        const dz = d.konum.z - n.konum.z;
        if (Math.abs(dx) > 42 || Math.abs(dz) > 60) continue;
        const u = Math.max(4, Math.abs(dz));
        const sx = 128 + (dx / u) * 150;
        const sy = 104 + (640 / u) * 0.05;
        if (sx < -10 || sx > 266) continue;
        const h = Math.max(3, 420 / u);
        c.fillRect(sx - h * 0.18, sy - h, h * 0.36, h);
      }
    };
    ciz(dostlar, gece > 0.5 ? '#2e5a38' : '#4a6b46', 1);
    ciz(dusmanlar, gece > 0.5 ? '#5a2420' : '#7a3028', 1);

    /* tarama çizgileri ve parazit */
    c.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = (zaman * 40) % 4; y < 192; y += 4) c.fillRect(0, y, 256, 1);
    if (Math.random() < 0.08) {
      c.fillStyle = 'rgba(190,220,200,0.12)';
      c.fillRect(0, Math.random() * 192, 256, 2 + Math.random() * 4);
    }
    /* yeşil fosfor tonu */
    c.fillStyle = 'rgba(70,160,100,0.14)';
    c.fillRect(0, 0, 256, 192);

    /* kanal yazısı ve saat */
    c.fillStyle = '#b8f0c0';
    c.font = 'bold 13px monospace';
    c.fillText(`KAM-${kanal + 1}  ${n.ad}`, 8, 18);
    c.font = '11px monospace';
    c.fillText(baglam?.saat ?? '', 8, 184);
    if (Math.floor(zaman) % 2 === 0) {
      c.fillStyle = '#e04030';
      c.beginPath(); c.arc(242, 14, 4, 0, 6.3); c.fill();
      c.fillStyle = '#b8f0c0';
      c.font = 'bold 10px monospace';
      c.fillText('CANLI', 206, 18);
    }
    this.ekranDoku.needsUpdate = true;
  }

  /** Harita pimlerini sahadaki duruma göre oynat. */
  pimleriGuncelle(dusmanlar, dostlar) {
    const yerlestir = (pimler, liste) => {
      for (let i = 0; i < pimler.length; i++) {
        const d = liste[i];
        pimler[i].visible = !!d?.canli;
        if (!d?.canli) continue;
        /* dünya koordinatını masanın 2.0 x 1.2 kağıdına ölçekle */
        pimler[i].position.x = -0.08 + Math.max(-0.95, Math.min(0.95, d.konum.x / 110));
        pimler[i].position.z = 0.02 + Math.max(-0.55, Math.min(0.55, -d.konum.z / 150));
      }
    };
    yerlestir(this.pimler.dusman, (dusmanlar ?? []).filter((d) => d.canli).slice(0, 5));
    yerlestir(this.pimler.dost, (dostlar ?? []).filter((d) => d.canli).slice(0, 4));
  }
}

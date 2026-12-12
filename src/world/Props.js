/* ============================================================
   BORGENEKON — dekor ve örtü nesneleri
   Kayalar, çalılar, ağaçlar, yıkık yapılar (açık meskûn mahal),
   kum torbası mevzileri, variller, sandıklar, araç iskeleti.
   ============================================================ */

import * as THREE from 'three';
import { varliklar } from '../core/Assets.js';
import { ayarlar } from '../core/Settings.js';
import { rastgele, rastgeleTam, tohumluRastgele, kistir } from '../core/Utils.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { HAT_UZUNLUK, SINIR_Z, GECIT_GENISLIK } from './BorderLine.js';

export class Dekor {
  constructor(arazi, tohum = 7781) {
    this.arazi = arazi;
    this.rnd = tohumluRastgele(tohum);
    this.nesne = new THREE.Group();
    this.nesne.name = 'dekor';
    this.carpisanlar = [];        // AABB listesi (oyuncu/düşman çarpışması)
    this.siperler = [];           // {konum, yuksek} — düşman AI siper arar
    this._olustur();
  }

  _olustur() {
    this.malzemeler = {
      kaya: new THREE.MeshStandardMaterial({ map: varliklar.kayaDokusu(), roughness: 0.95, metalness: 0.02, color: 0x8e8a80 }),
      beton: new THREE.MeshStandardMaterial({ map: varliklar.betonDokusu(), roughness: 0.93, metalness: 0.02, color: 0xada79a }),
      metal: new THREE.MeshStandardMaterial({ map: varliklar.metalDokusu(), roughness: 0.68, metalness: 0.72, color: 0x6e7479 }),
      ahsap: new THREE.MeshStandardMaterial({ color: 0x6b5235, roughness: 0.88, metalness: 0.02 }),
      kum: new THREE.MeshStandardMaterial({ color: 0x8e7f5e, roughness: 0.96, metalness: 0.0 }),
      yaprak: new THREE.MeshStandardMaterial({ color: 0x5d6b3a, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      pasli: new THREE.MeshStandardMaterial({ map: varliklar.metalDokusu(), roughness: 0.92, metalness: 0.5, color: 0x8a5a38 })
    };

    this._kayalar();
    this._calilar();
    this._agaclar();
    this._meskunMahal();
    this._mevziler();
    this._dagiikEsyalar();
  }

  /* ---------------- kayalar ---------------- */
  _kayalar() {
    const yogunluk = ayarlar.al('bitkiYogunlugu') ?? 1;
    const sayi = Math.floor(260 * yogunluk);
    if (sayi <= 0) return;
    const geolar = [
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.DodecahedronGeometry(1, 1)
    ];
    // her geometri için ayrı instanced mesh
    const sayaclar = geolar.map(() => []);
    for (let i = 0; i < sayi; i++) {
      const x = rastgele(-this.arazi.sinirYaricap, this.arazi.sinirYaricap) * this.rnd() ** 0.4;
      const z = rastgele(-this.arazi.sinirYaricap, this.arazi.sinirYaricap);
      if (Math.abs(z) < 7 && Math.abs(x) < HAT_UZUNLUK / 2) continue;   // hat üstü boş kalsın
      const y = this.arazi.yukseklik(x, z);
      const olcek = rastgele(0.35, 2.6);
      const k = rastgeleTam(0, geolar.length - 1);
      sayaclar[k].push({ x, y, z, olcek });
    }

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const ol = new THREE.Vector3();
    geolar.forEach((geo, k) => {
      const liste = sayaclar[k];
      if (!liste.length) return;
      const ornek = new THREE.InstancedMesh(geo, this.malzemeler.kaya, liste.length);
      ornek.castShadow = true; ornek.receiveShadow = true;
      liste.forEach((kaya, i) => {
        q.setFromEuler(new THREE.Euler(rastgele(0, 6.28), rastgele(0, 6.28), rastgele(0, 6.28)));
        ol.set(kaya.olcek * rastgele(0.7, 1.3), kaya.olcek * rastgele(0.5, 0.95), kaya.olcek * rastgele(0.7, 1.3));
        m.compose(new THREE.Vector3(kaya.x, kaya.y + kaya.olcek * 0.06, kaya.z), q, ol);
        ornek.setMatrixAt(i, m);
        if (kaya.olcek > 1.5) {
          this.carpisanlar.push(this._aabb(kaya.x, kaya.y, kaya.z, kaya.olcek * 1.7, kaya.olcek * 0.9, kaya.olcek * 1.7));
          this.siperler.push({ konum: new THREE.Vector3(kaya.x, kaya.y, kaya.z), yuksek: kaya.olcek * 0.8 });
        }
      });
      ornek.instanceMatrix.needsUpdate = true;
      this.nesne.add(ornek);
    });
  }

  /* ---------------- çalılar ---------------- */
  _calilar() {
    const yogunluk = ayarlar.al('bitkiYogunlugu') ?? 1;
    const sayi = Math.floor(520 * yogunluk);
    if (sayi <= 0) return;

    // çapraz düzlemlerden oluşan basit çalı
    const geo = new THREE.BufferGeometry();
    const k = [];
    const uv = [];
    const idx = [];
    const duzlem = (aci) => {
      const c = Math.cos(aci), s = Math.sin(aci);
      const t = k.length / 3;
      k.push(-0.5 * c, 0, -0.5 * s, 0.5 * c, 0, 0.5 * s, 0.5 * c, 1, 0.5 * s, -0.5 * c, 1, -0.5 * s);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(t, t + 1, t + 2, t, t + 2, t + 3);
    };
    duzlem(0); duzlem(Math.PI / 3); duzlem(-Math.PI / 3);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(k, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const doku = this._caliDokusu();
    const mal = new THREE.MeshStandardMaterial({
      map: doku, transparent: true, alphaTest: 0.42, side: THREE.DoubleSide,
      roughness: 0.92, metalness: 0
    });

    const ornek = new THREE.InstancedMesh(geo, mal, sayi);
    ornek.castShadow = false; ornek.receiveShadow = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), ol = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < sayi; i++) {
      const x = rastgele(-this.arazi.sinirYaricap, this.arazi.sinirYaricap);
      const z = rastgele(-this.arazi.sinirYaricap, this.arazi.sinirYaricap);
      if (this.arazi.egim(x, z) > 0.5) continue;
      const y = this.arazi.yukseklik(x, z);
      const olcek = rastgele(0.7, 2.1);
      q.setFromEuler(new THREE.Euler(0, rastgele(0, 6.28), 0));
      ol.set(olcek * rastgele(0.8, 1.3), olcek, olcek * rastgele(0.8, 1.3));
      m.compose(new THREE.Vector3(x, y, z), q, ol);
      ornek.setMatrixAt(n++, m);
    }
    ornek.count = n;
    ornek.instanceMatrix.needsUpdate = true;
    this.nesne.add(ornek);
  }

  _caliDokusu() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 150; i++) {
      const x = rastgele(10, 118), ty = rastgele(70, 128);
      const uy = ty - rastgele(24, 76);
      g.strokeStyle = `rgba(${rastgele(72, 116) | 0},${rastgele(86, 128) | 0},${rastgele(40, 70) | 0},${rastgele(0.6, 1)})`;
      g.lineWidth = rastgele(1.1, 2.8);
      g.beginPath();
      g.moveTo(x, ty);
      g.quadraticCurveTo(x + rastgele(-14, 14), (ty + uy) / 2, x + rastgele(-20, 20), uy);
      g.stroke();
    }
    const d = new THREE.CanvasTexture(c);
    d.colorSpace = THREE.SRGBColorSpace;
    return d;
  }

  /* ---------------- ağaçlar ---------------- */
  _agaclar() {
    const yogunluk = ayarlar.al('bitkiYogunlugu') ?? 1;
    const sayi = Math.floor(46 * yogunluk);
    // Tüm ağaçlar tek kapta toplanır ve birleştirilir: 46 ağaç
    // yaklaşık 190 çizim çağrısı yerine 2 çağrıya iner.
    const kap = new THREE.Group();
    kap.name = 'agaclar';
    for (let i = 0; i < sayi; i++) {
      const x = rastgele(-this.arazi.sinirYaricap * 0.95, this.arazi.sinirYaricap * 0.95);
      const z = rastgele(-this.arazi.sinirYaricap * 0.95, this.arazi.sinirYaricap * 0.95);
      if (Math.abs(z) < 18) continue;
      if (this.arazi.egim(x, z) > 0.4) continue;
      const y = this.arazi.yukseklik(x, z);
      kap.add(this._agac(x, y, z));
      this.carpisanlar.push(this._aabb(x, y, z, 0.9, 7, 0.9));
    }
    this.nesne.add(kap);
    grubuBirlestir(kap, { golge: { castShadow: true, receiveShadow: true } });
  }

  _agac(x, y, z) {
    const grup = new THREE.Group();
    // gövdeyi biraz gömerek eğimli zeminde boşluk kalmasını engelle
    grup.position.set(x, y - 0.35, z);
    const h = rastgele(4.2, 8.4);
    const govde = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.33, h, 7),
      this.malzemeler.ahsap
    );
    govde.position.y = h / 2;
    govde.castShadow = true;
    grup.add(govde);

    // dağınık yapraklı taç (çam/meşe karışımı silüet)
    const kat = rastgeleTam(2, 4);
    for (let i = 0; i < kat; i++) {
      const r = rastgele(1.1, 2.5) * (1 - i * 0.16);
      const top = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r, 0),
        this.malzemeler.yaprak
      );
      top.position.set(rastgele(-0.5, 0.5), h * 0.68 + i * r * 0.75, rastgele(-0.5, 0.5));
      top.scale.y = rastgele(0.6, 0.95);
      top.castShadow = true;
      grup.add(top);
    }
    grup.rotation.y = rastgele(0, 6.28);
    return grup;
  }

  /* ---------------- açık meskûn mahal (yıkık yapılar) ---------------- */
  _meskunMahal() {
    // Geçidin iki yanında, sınıra yakın birkaç yıkık yapı
    /* Bizim tarafımızdaki yapılar artık girilebilir hâlde
       Buildings.js tarafından kuruluyor. Burada yalnızca karşı
       taraftaki yıkık meskûn mahal kalıyor. */
    const yerler = [
      { x: 2, z: -18, g: 9, d: 8, k: 1 },
      { x: -34, z: -26, g: 11, d: 9, k: 2 },
      { x: 38, z: -22, g: 8, d: 8, k: 1 },
      { x: -12, z: -44, g: 12, d: 9, k: 1 },
      { x: 26, z: -52, g: 10, d: 10, k: 2 },
      { x: -56, z: -36, g: 9, d: 8, k: 1 },
      { x: 62, z: -40, g: 11, d: 9, k: 1 }
    ];
    for (const y of yerler) this._yikikYapi(y);
  }

  _yikikYapi({ x, z, g, d, k }) {
    const taban = this._tabanYuksekligi(x, z, g, d) - 0.12;
    const grup = new THREE.Group();
    grup.position.set(x, taban, z);
    grup.rotation.y = rastgele(-0.35, 0.35);

    const katYuksek = 3.1;
    const duvarKalin = 0.34;

    // zemine gömülen temel (yamaçta boşluk görünmesin)
    const disZemin = Math.min(
      this.arazi.yukseklik(x - g / 2 - 3, z), this.arazi.yukseklik(x + g / 2 + 3, z),
      this.arazi.yukseklik(x, z - d / 2 - 3), this.arazi.yukseklik(x, z + d / 2 + 3)
    );
    const temelDerin = Math.max(3.0, (taban - disZemin) * 2 + 2.0);
    const temel = new THREE.Mesh(
      new THREE.BoxGeometry(g + 0.3, temelDerin, d + 0.3), this.malzemeler.beton);
    temel.position.y = -temelDerin / 2 + 0.05;
    temel.receiveShadow = true;
    grup.add(temel);

    // zemin plakası
    const zemin = new THREE.Mesh(new THREE.BoxGeometry(g, 0.22, d), this.malzemeler.beton);
    zemin.position.y = 0.11;
    zemin.receiveShadow = true;
    grup.add(zemin);

    for (let kat = 0; kat < k; kat++) {
      const yy = kat * katYuksek;
      // 4 duvar; bazıları kırık
      const duvarlar = [
        { w: g, h: katYuksek, dd: duvarKalin, px: 0, pz: -d / 2 },
        { w: g, h: katYuksek, dd: duvarKalin, px: 0, pz: d / 2 },
        { w: duvarKalin, h: katYuksek, dd: d, px: -g / 2, pz: 0 },
        { w: duvarKalin, h: katYuksek, dd: d, px: g / 2, pz: 0 }
      ];
      duvarlar.forEach((dv, i) => {
        const kirik = this.rnd() < 0.38;
        const yuk = kirik ? dv.h * rastgele(0.35, 0.8) : dv.h;
        const duvar = new THREE.Mesh(new THREE.BoxGeometry(dv.w, yuk, dv.dd), this.malzemeler.beton);
        duvar.position.set(dv.px, yy + yuk / 2 + 0.22, dv.pz);
        duvar.castShadow = duvar.receiveShadow = true;
        grup.add(duvar);

        // pencere boşluğu izlenimi: koyu dikdörtgen düzlem
        if (!kirik && dv.w > 2) {
          for (let p = 0; p < 2; p++) {
            const pen = new THREE.Mesh(
              new THREE.PlaneGeometry(1.25, 1.35),
              new THREE.MeshBasicMaterial({ color: 0x0b0e10 })
            );
            const ofs = (p === 0 ? -1 : 1) * Math.min(dv.w, dv.dd) * 0.0 + (p === 0 ? -g * 0.22 : g * 0.22);
            if (Math.abs(dv.pz) > 0.1) {
              pen.position.set(ofs, yy + 1.7, dv.pz + (dv.pz > 0 ? 0.19 : -0.19));
              pen.rotation.y = dv.pz > 0 ? 0 : Math.PI;
            } else {
              pen.position.set(dv.px + (dv.px > 0 ? 0.19 : -0.19), yy + 1.7, ofs);
              pen.rotation.y = dv.px > 0 ? Math.PI / 2 : -Math.PI / 2;
            }
            grup.add(pen);
          }
        }
      });

      // kat döşemesi (üst kat varsa)
      if (kat < k - 1) {
        const dos = new THREE.Mesh(new THREE.BoxGeometry(g, 0.22, d), this.malzemeler.beton);
        dos.position.y = yy + katYuksek + 0.33;
        dos.castShadow = dos.receiveShadow = true;
        grup.add(dos);
      }
    }

    // moloz yığınları
    for (let i = 0; i < 9; i++) {
      const moloz = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rastgele(0.2, 0.6), 0),
        this.malzemeler.beton
      );
      moloz.position.set(rastgele(-g / 2 - 2, g / 2 + 2), rastgele(0.1, 0.4), rastgele(-d / 2 - 2, d / 2 + 2));
      moloz.rotation.set(rastgele(0, 6), rastgele(0, 6), rastgele(0, 6));
      moloz.castShadow = true;
      grup.add(moloz);
    }

    // Yapının onlarca parçası tek ağa indirgenir (yapı başına
    // ~20 çizim çağrısı yerine 1-2).
    grubuBirlestir(grup, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(grup);
    /* HATA: yıkık yapının TAMAMI tek dolu kutu olarak
       çarpışmaya ekleniyordu. Duvarları yıkık, içi görünen
       binanın içine girilemiyor, kapı boşluğunda görünmez
       duvara çarpılıyordu. Artık yalnızca duvar hatları engel. */
    const yu = k * 3.1 + 0.3;
    const kal = 0.5;
    const aciY2 = grup.rotation.y;
    const duvarEkle = (lx, lz, dg, dd) => {
      const c2 = Math.cos(aciY2), s2 = Math.sin(aciY2);
      const wx = x + lx * c2 + lz * s2;
      const wz = z - lx * s2 + lz * c2;
      this.carpisanlar.push(this._aabb(wx, taban, wz, dg, yu, dd, aciY2));
    };
    duvarEkle(0, -d / 2, g + 0.4, kal);          // ön (açıklıklı ama kaba)
    duvarEkle(0, d / 2, g + 0.4, kal);           // arka
    duvarEkle(-g / 2, 0, kal, d + 0.4);          // sol
    duvarEkle(g / 2, 0, kal, d + 0.4);           // sağ
    this.siperler.push({ konum: new THREE.Vector3(x, taban, z + d / 2 + 1), yuksek: 1.4 });
    this.siperler.push({ konum: new THREE.Vector3(x, taban, z - d / 2 - 1), yuksek: 1.4 });
  }

  /* ---------------- kum torbası mevzileri ---------------- */
  _mevziler() {
    const yerler = [
      { x: -14, z: 12, a: 0 },
      { x: 16, z: 12, a: 0 },
      { x: 0, z: 20, a: 0 },
      { x: -40, z: 9, a: 0.3 },
      { x: 44, z: 9, a: -0.3 }
    ];
    for (const y of yerler) this._mevzi(y.x, y.z, y.a);
  }

  _mevzi(x, z, aci) {
    const taban = this._tabanYuksekligi(x, z, 9.2, 1.2) - 0.1;
    const grup = new THREE.Group();
    grup.position.set(x, taban, z);
    grup.rotation.y = aci;

    // kum dolgu temeli
    const temel = new THREE.Mesh(new THREE.BoxGeometry(9.3, 1.4, 1.25), this.malzemeler.kum);
    temel.position.y = -0.62;
    temel.receiveShadow = true;
    grup.add(temel);

    const geo = new THREE.CapsuleGeometry(0.26, 0.52, 4, 8);
    const sayi = 3 * 11;
    const ornek = new THREE.InstancedMesh(geo, this.malzemeler.kum, sayi);
    ornek.castShadow = ornek.receiveShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), ol = new THREE.Vector3(1, 1, 1);
    let n = 0;
    for (let sira = 0; sira < 3; sira++) {
      const adet = 11 - sira;
      for (let i = 0; i < adet; i++) {
        const px = (i - (adet - 1) / 2) * 0.82 + (sira % 2 ? 0.2 : 0);
        const py = 0.3 + sira * 0.46;
        q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2 + rastgele(-0.07, 0.07)));
        m.compose(new THREE.Vector3(px, py, rastgele(-0.07, 0.07)), q, ol);
        ornek.setMatrixAt(n++, m);
      }
    }
    ornek.count = n;
    ornek.instanceMatrix.needsUpdate = true;
    grup.add(ornek);

    this.nesne.add(grup);
    this.carpisanlar.push(this._aabb(x, taban, z, 9.2, 1.35, 1.1, aci));
    this.siperler.push({ konum: new THREE.Vector3(x, taban, z + 0.9), yuksek: 1.3 });
  }

  /* ---------------- dağınık eşyalar ---------------- */
  _dagiikEsyalar() {
    const kap = new THREE.Group();
    kap.name = 'dagiik-esyalar';
    const eskiNesne = this.nesne;
    this.nesne = kap;      // alt üreticiler kaba eklesin

    // variller
    for (let i = 0; i < 24; i++) {
      const x = rastgele(-90, 90), z = rastgele(6, 60);
      const y = this.arazi.yukseklik(x, z);
      const varil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.33, 0.33, 0.92, 14),
        this.rnd() > 0.5 ? this.malzemeler.pasli : this.malzemeler.metal
      );
      varil.position.set(x, y + 0.43, z);
      varil.rotation.y = rastgele(0, 6.28);
      if (this.rnd() > 0.78) { varil.rotation.z = Math.PI / 2; varil.position.y = y + 0.33; }
      varil.castShadow = varil.receiveShadow = true;
      this.nesne.add(varil);
      this.carpisanlar.push(this._aabb(x, y, z, 0.8, 1, 0.8));
    }
    // ahşap sandıklar
    for (let i = 0; i < 18; i++) {
      const x = rastgele(-80, 80), z = rastgele(8, 58);
      const y = this.arazi.yukseklik(x, z);
      const s = rastgele(0.5, 0.9);
      const sandik = new THREE.Mesh(new THREE.BoxGeometry(s * 1.4, s, s), this.malzemeler.ahsap);
      sandik.position.set(x, y + s / 2 - 0.06, z);
      sandik.rotation.y = rastgele(0, 6.28);
      sandik.castShadow = sandik.receiveShadow = true;
      this.nesne.add(sandik);
      this.carpisanlar.push(this._aabb(x, y, z, s * 1.5, s, s * 1.1));
    }
    // yanmış araç iskeleti
    for (const [x, z] of [[-30, 26], [48, 30]]) {
      const y = this._tabanYuksekligi(x, z, 4.6, 2.4) - 0.08;
      const grup = new THREE.Group();
      grup.position.set(x, y, z);
      grup.rotation.y = rastgele(0, 6.28);
      const govde = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.1, 1.9),
        new THREE.MeshStandardMaterial({ color: 0x2b2a27, roughness: 0.95, metalness: 0.4 }));
      govde.position.y = 0.85; govde.castShadow = true;
      grup.add(govde);
      const kabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.95, 1.75),
        new THREE.MeshStandardMaterial({ color: 0x24231f, roughness: 0.95, metalness: 0.4 }));
      kabin.position.set(-0.5, 1.75, 0); kabin.castShadow = true;
      grup.add(kabin);
      for (const [wx, wz] of [[-1.5, -0.95], [-1.5, 0.95], [1.5, -0.95], [1.5, 0.95]]) {
        const t = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 8, 14),
          new THREE.MeshStandardMaterial({ color: 0x14130f, roughness: 1 }));
        t.rotation.y = Math.PI / 2;
        t.position.set(wx, 0.42, wz);
        grup.add(t);
      }
      this.nesne.add(grup);
      this.carpisanlar.push(this._aabb(x, y, z, 4.6, 2.3, 2.4));
      this.siperler.push({ konum: new THREE.Vector3(x, y, z + 1.6), yuksek: 1.4 });
    }

    this.nesne = eskiNesne;
    grubuBirlestir(kap, { golge: { castShadow: true, receiveShadow: true } });
    this.nesne.add(kap);
  }

  /**
   * Bir yapının ayak izi içindeki en düşük zemin yüksekliği.
   * Eğimli arazide yapıyı merkez yüksekliğine oturtmak bir kenarın
   * havada kalmasına yol açar; en düşük noktaya oturtup altına
   * temel eklemek bunu çözer.
   */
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

  /**
   * @param {number} aci  Nesne Y ekseninde dönmüşse radyan cinsinden
   *   dönüşü. Verilirse kaba kutu dönüşü kapsayacak kadar genişletilir
   *   ve çözüm kutunun kendi ekseninde yapılır. (Eskiden dönmüş kum
   *   torbası mevzileri hizalı kutuyla temsil ediliyordu: duvarın
   *   ucunda görünmez engel, ortasında geçilebilen boşluk oluyordu.)
   */
  _aabb(x, y, z, g, yu, d, aci = 0) {
    const sapma = Math.abs(Math.sin(2 * aci));
    if (sapma <= 2e-3) {
      return {
        min: new THREE.Vector3(x - g / 2, y - 0.4, z - d / 2),
        max: new THREE.Vector3(x + g / 2, y + yu, z + d / 2)
      };
    }
    const c = Math.abs(Math.cos(aci)), s = Math.abs(Math.sin(aci));
    const gx = g * c + d * s, gz = g * s + d * c;
    return {
      min: new THREE.Vector3(x - gx / 2, y - 0.4, z - gz / 2),
      max: new THREE.Vector3(x + gx / 2, y + yu, z + gz / 2),
      aciY: aci, mx: x, mz: z, yx: g / 2, yz: d / 2
    };
  }

  yikim() {
    this.nesne.traverse((n) => {
      n.geometry?.dispose?.();
    });
    for (const m of Object.values(this.malzemeler)) m.dispose();
  }
}

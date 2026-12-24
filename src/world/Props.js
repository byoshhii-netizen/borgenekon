/* ============================================================
   BORGENEKON — dekor ve örtü nesneleri
   Kayalar, çalılar, ağaçlar, yıkık yapılar (açık meskûn mahal),
   kum torbası mevzileri, variller, sandıklar, araç iskeleti.
   ============================================================ */

import * as THREE from 'three';
import { varliklar } from '../core/Assets.js';
import { ayarlar } from '../core/Settings.js';
import { rastgele, rastgeleTam, tohumluRastgele, kistir } from '../core/Utils.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { grubuBirlestir } from '../core/Birlestir.js';
import { yerBosMu } from './YerPlani.js';
import { yuzeyleriVer } from './YapiYuzey.js';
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

    yuzeyleriVer(this.malzemeler, { beton: 'beton', ahsap: 'ahsap', kaya: 'kaya' });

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
    const geolar = [this._kayaGeo(3), this._kayaGeo(11), this._kayaGeo(29)];
    // her geometri için ayrı instanced mesh
    const sayaclar = geolar.map(() => []);
    for (let i = 0; i < sayi; i++) {
      const x = rastgele(-this.arazi.sinirYaricap, this.arazi.sinirYaricap) * this.rnd() ** 0.4;
      const z = rastgele(-this.arazi.sinirYaricap, this.arazi.sinirYaricap);
      if (Math.abs(z) < 7 && Math.abs(x) < HAT_UZUNLUK / 2) continue;   // hat üstü boş kalsın
      const olcek = rastgele(0.35, 2.6);
      if (!yerBosMu(x, z, olcek * 1.3)) continue;
      const y = this.arazi.yukseklik(x, z);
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

  /** Kırık yüzlü ama yumuşak kenarlı kaya: küre, düzlemlerle kesilir. */
  _kayaGeo(tohum) {
    const r = tohumluRastgele(tohum), geo = mergeVertices(new THREE.IcosahedronGeometry(1, 2).deleteAttribute('uv').deleteAttribute('normal'));
    const kes = Array.from({ length: 13 }, () => {
      const y = r() * 2 - 1, a = r() * 6.283, k = Math.sqrt(1 - y * y);
      return [Math.cos(a) * k, y, Math.sin(a) * k, 0.62 + r() * 0.3];
    });
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      for (const [a, b, c, u] of kes) {
        const t = x * a + y * b + z * c - u;
        if (t > 0) { x -= a * t * 0.94; y -= b * t * 0.94; z -= c * t * 0.94; }
      }
      const g = 1 + Math.sin(x * 9 + z * 7) * Math.sin(y * 8 + 1.3) * 0.022;
      p.setXYZ(i, x * g, y * g, z * g);
    }
    geo.computeVertexNormals();
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
    return geo;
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
      if (this.arazi.egim(x, z) > 0.5 || !yerBosMu(x, z, 0.6)) continue;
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

  _yaprakDokusu() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d'), r = tohumluRastgele(41);
    for (let i = 0; i < 620; i++) {
      const a = r() * 6.283, u = Math.sqrt(r()) * 112, x = 128 + Math.cos(a) * u, y = 128 + Math.sin(a) * u;
      if (r() < u / 190) continue;
      const t = r() * 0.6 + (1 - y / 256) * 0.4;
      g.save(); g.translate(x, y); g.rotate(r() * 6.283);
      g.fillStyle = `rgb(${62 + t * 62 | 0},${80 + t * 62 | 0},${38 + t * 26 | 0})`;
      g.beginPath(); g.ellipse(0, 0, 9 + r() * 6, 3.6 + r() * 2.4, 0, 0, 6.3); g.fill();
      g.restore();
    }
    const d = new THREE.CanvasTexture(c);
    d.colorSpace = THREE.SRGBColorSpace;
    return d;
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
      if (this.arazi.egim(x, z) > 0.4 || !yerBosMu(x, z, 3)) continue;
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
    const h = rastgele(4.2, 7.4);
    const mal = this.malzemeler.ahsap;
    const dal = (ax, ay, az, bx, by, bz, r1, r2) => {
      const v = new THREE.Vector3(bx - ax, by - ay, bz - az), u = v.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, u, 7, 1, true), mal);
      m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
      grup.add(m);
    };
    const eg = rastgele(-0.35, 0.35);
    dal(0, 0, 0, eg, h * 0.5, 0, 0.3, 0.2);
    dal(eg, h * 0.5, 0, eg * 1.7, h * 0.86, 0.1, 0.2, 0.09);

    /* taç: dal uçlarında yaprak kümeleri; normaller küreden
       alınır, ışık kümeyi top gibi değil yaprak yığını gibi yalar */
    this._yaprakMal ??= new THREE.MeshStandardMaterial({
      map: this._yaprakDokusu(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9
    });
    const tacR = h * rastgele(0.3, 0.38), my = h * 0.86, kume = 15;
    const pos = [], nor = [], uv = [];
    const q = new THREE.Quaternion(), k = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < kume; i++) {
      const a = i * 2.4 + rastgele(-0.4, 0.4), yy = rastgele(-0.55, 0.8), rr = Math.sqrt(1 - yy * yy * 0.8) * tacR * rastgele(0.35, 0.85);
      const cx = eg * 1.5 + Math.cos(a) * rr, cy = my + yy * tacR * 0.72, cz = Math.sin(a) * rr;
      if (i % 3 === 0) dal(eg * 1.3, h * 0.62, 0, cx * 0.85, cy - 0.15, cz * 0.85, 0.08, 0.03);
      const s = tacR * rastgele(0.62, 0.85);
      for (let j = 0; j < 3; j++) {
        q.setFromEuler(new THREE.Euler(rastgele(-0.7, 0.7), j * 1.05 + rastgele(0, 0.5), rastgele(-0.5, 0.5)));
        for (const [x2, y2] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
          k.set(x2 * s, y2 * s, 0).applyQuaternion(q);
          pos.push(cx + k.x, cy + k.y, cz + k.z);
          n.set(cx - eg + k.x * 0.7, (cy - my) * 1.1 + k.y * 0.7 + tacR * 0.45, cz + k.z * 0.7).normalize();
          nor.push(n.x, n.y, n.z);
          uv.push((x2 + 1) / 2, (y2 + 1) / 2);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const yaprak = new THREE.Mesh(geo, this._yaprakMal);
    yaprak.castShadow = true;
    grup.add(yaprak);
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

    /* Duvarlar gerçek boşluklarla örülür. Eskiden dört yanı kapalı
       bir kutuydu; "pencere" denen şey duvara yapıştırılmış siyah
       bir düzlemdi ve içine düşen düşman bir daha çıkamıyor,
       baskın hiç bitmiyordu. Artık ön ve arkada kapı ağzı, yanlarda
       gerçek pencere var: içinden geçilir, camından ateş edilir. */
    const engeller = [];      // çarpışma parçaları (yerel)
    const parca = (yatay, u, y, uz, yu2, px, pz) => {
      if (uz < 0.05 || yu2 < 0.05) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(
        yatay ? uz : duvarKalin, yu2, yatay ? duvarKalin : uz), this.malzemeler.beton);
      m.position.set(yatay ? u : px, y + yu2 / 2, yatay ? pz : u);
      m.castShadow = m.receiveShadow = true;
      grup.add(m);
    };
    const kapiKay = (this.rnd() < 0.5 ? -1 : 1) * g * 0.18;
    for (let kat = 0; kat < k; kat++) {
      const yy = kat * katYuksek + 0.22;
      const duvarlar = [
        { uz: g, yatay: true, px: 0, pz: -d / 2, kapi: kat === 0 ? -kapiKay : null },
        { uz: g, yatay: true, px: 0, pz: d / 2, kapi: kat === 0 ? kapiKay : null },
        { uz: d, yatay: false, px: -g / 2, pz: 0, kapi: null },
        { uz: d, yatay: false, px: g / 2, pz: 0, kapi: null }
      ];
      for (const dv of duvarlar) {
        const yari = dv.uz / 2;
        const kirik = kat === k - 1 && this.rnd() < 0.55;
        const bosluk = [];
        if (dv.kapi !== null) bosluk.push({ c: dv.kapi, w: 2.7, alt: 0, ust: 2.25 });
        for (const c of [-0.28, 0.28]) {
          const u = c * dv.uz;
          if (dv.kapi !== null && Math.abs(u - dv.kapi) < 2.4) continue;
          bosluk.push({ c: u, w: 1.2, alt: 1.0, ust: 2.2 });
        }
        bosluk.sort((p, q) => p.c - q.c);
        /* Kırık duvarın tepesi basamak basamak alçalır. */
        const egim = this.rnd() < 0.5 ? 1 : -1;
        const tepe = (u) => {
          if (!kirik) return katYuksek;
          const t = 0.5 + egim * u / dv.uz;
          return katYuksek * (0.38 + 0.6 * t) + (this.rnd() - 0.5) * 0.45;
        };
        let u0 = -yari;
        const dolu = (a, b) => {
          const n = Math.max(1, kirik ? Math.round((b - a) / 0.75) : 1);
          for (let i = 0; i < n; i++) {
            const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n;
            parca(dv.yatay, (p + q) / 2, yy, q - p, tepe((p + q) / 2), dv.px, dv.pz);
          }
        };
        for (const b of bosluk) {
          dolu(u0, b.c - b.w / 2);
          if (b.alt > 0) parca(dv.yatay, b.c, yy, b.w, b.alt, dv.px, dv.pz);
          const t = tepe(b.c);
          if (t > b.ust + 0.12) parca(dv.yatay, b.c, yy + b.ust, b.w, t - b.ust, dv.px, dv.pz);
          u0 = b.c + b.w / 2;
        }
        dolu(u0, yari);
        if (kat > 0) continue;
        /* Çarpışma: kapı dışında her yer; eğik duvarı tek kutuya
           sarmak kapıyı da kapattığı için kısa parçalara bölünür. */
        const yaz = (a, b) => {
          const n = Math.max(1, Math.ceil((b - a) / 1.3));
          for (let i = 0; i < n; i++) {
            const u = a + ((b - a) * (i + 0.5)) / n, l = (b - a) / n;
            engeller.push(dv.yatay ? [u, dv.pz, l, 0.42] : [dv.px, u, 0.42, l]);
          }
        };
        if (dv.kapi === null) yaz(-yari, yari);
        else { yaz(-yari, dv.kapi - 1.35); yaz(dv.kapi + 1.35, yari); }
      }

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
    const aciY2 = grup.rotation.y;
    const c2 = Math.cos(aciY2), s2 = Math.sin(aciY2);
    for (const [lx, lz, dg, dd] of engeller) {
      this.carpisanlar.push(this._aabb(
        x + lx * c2 + lz * s2, taban, z - lx * s2 + lz * c2, dg, yu, dd, aciY2));
    }
    this.siperler.push({ konum: new THREE.Vector3(x, taban, z + d / 2 + 1), yuksek: 1.4 });
    this.siperler.push({ konum: new THREE.Vector3(x, taban, z - d / 2 - 1), yuksek: 1.4 });
  }

  /* ---------------- kum torbası mevzileri ---------------- */
  _mevziler() {
    const yerler = [
      { x: -22, z: 11, a: 0 },
      { x: 16, z: 12, a: 0 },
      { x: 3.5, z: 22, a: 0 },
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
      if (!yerBosMu(x, z, 0.5)) continue;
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
      if (!yerBosMu(x, z, 0.6)) continue;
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
    for (const [x, z] of [[-22, 4.5], [31, 7.5]]) {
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

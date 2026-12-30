/* ============================================================
   BORGENEKON — dekor ve örtü nesneleri
   Kayalar, çalılar, ağaçlar, yıkık yapılar (açık meskûn mahal),
   kum torbası mevzileri, variller, sandıklar, araç iskeleti.
   ============================================================ */

import * as THREE from 'three';
import { yikikEv } from './AskeriYapilar.js';
import { donatim, donatimBitir } from './Mimar.js';
import { KATMAN } from './YapiMalzeme.js';
import * as E from './Esya.js';
import * as A from './Araclar.js';
import { varliklar } from '../core/Assets.js';
import { ayarlar } from '../core/Settings.js';
import { rastgele, rastgeleTam, tohumluRastgele, kistir } from '../core/Utils.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { yerBosMu } from './YerPlani.js';
import { kayaMalzemesi } from './YolKenari.js';
import { gecitX, gecitte } from './Terrain.js';
import { agacEkle, calilariKur } from './Bitki.js';
import { yuzeyleriVer } from './YapiYuzey.js';
import { HAT_UZUNLUK, SINIR_Z, GECIT_GENISLIK } from './BorderLine.js';

/* Çarpışma kutusunu kendimiz koyduğumuz eşyalar için boş yapı. */
const bos = { carp() {}, siper() {} };

export class Dekor {
  constructor(arazi, tohum = 7781) {
    this.arazi = arazi;
    this.rnd = tohumluRastgele(tohum);
    this.nesne = new THREE.Group();
    this.nesne.name = 'dekor';
    this.icZeminler = [];
    this.etkilesimler = [];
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
    /* tohumlu: kayalar her açılışta aynı yerde. Kayıttaki asker
       kayanın içinde uyanmaz, ana menünün önüne kaya düşmez. */
    const rastgele = (a, b) => a + this.rnd() * (b - a), rastgeleTam = (a, b) => Math.floor(rastgele(a, b + 1));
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
      if (z < -10 && Math.abs(x - gecitX(z)) < 6.5) continue;           // geçit yolunun ortasında kaya durmaz
      if (Math.hypot(x - 6, z - 83) < 11) continue;                     // ana menünün sahnesi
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
      const ornek = new THREE.InstancedMesh(geo, kayaMalzemesi(this.arazi.uni), liste.length);
      ornek.castShadow = true; ornek.receiveShadow = true; ornek.name = 'kaya';
      liste.forEach((kaya, i) => {
        q.setFromEuler(new THREE.Euler(rastgele(0, 6.28), rastgele(0, 6.28), rastgele(0, 6.28)));
        ol.set(kaya.olcek * rastgele(0.7, 1.3), kaya.olcek * rastgele(0.5, 0.95), kaya.olcek * rastgele(0.7, 1.3));
        m.compose(new THREE.Vector3(kaya.x, kaya.y + kaya.olcek * 0.06, kaya.z), q, ol);
        ornek.setMatrixAt(i, m); ornek.setColorAt(i, new THREE.Color().setScalar((i * 0.377) % 1));
        if (kaya.olcek > 1.5) {
          this.carpisanlar.push(this._aabb(kaya.x, kaya.y, kaya.z, kaya.olcek * 1.7, kaya.olcek * 0.9, kaya.olcek * 1.7));
          this.siperler.push({ konum: new THREE.Vector3(kaya.x, kaya.y, kaya.z), yuksek: kaya.olcek * 0.8 });
        }
      });
      ornek.instanceMatrix.needsUpdate = true;
      this.nesne.add(ornek);
    });
  }

  /** Sonradan düzlenen yerlerde (havalimanı, yol) havada ya da toprağın
      altında kalan kaya ve çalı yeniden zemine oturtulur. */
  yereOturt() {
    const M = new THREE.Matrix4(); this.nesne.traverse((n) => {
      if (!n.isInstancedMesh) return; let var_ = false;
      for (let i = 0; i < n.count; i++) { n.getMatrixAt(i, M); const e = M.elements, x = e[12], z = e[14], f = e[13] - this.arazi.yukseklik(x, z); if ((n.name === 'cali' ? f < 0.03 && f > -0.9 : Math.abs(f) < 0.9) || e[13] < -40) continue; e[13] -= f - 0.02; n.setMatrixAt(i, M); var_ = true;
        for (const k of this.carpisanlar) if (Math.abs((k.min.x + k.max.x) / 2 - x) < 0.05 && Math.abs((k.min.z + k.max.z) / 2 - z) < 0.05) { k.min.y -= f; k.max.y -= f; } for (const s of this.siperler) if (Math.abs(s.konum.x - x) < 0.05 && Math.abs(s.konum.z - z) < 0.05) s.konum.y -= f; }
      if (var_) { n.instanceMatrix.needsUpdate = true; n.computeBoundingSphere?.(); }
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

  /* ---------------- çalılar ve ağaçlar (bkz. Bitki.js) ---------------- */
  _calilar() { calilariKur(this.nesne, this.arazi, yerBosMu, ayarlar.al('bitkiYogunlugu') ?? 1); }

  _agaclar() {
    const r = this.rnd, s = this.arazi.sinirYaricap, koy = (x, z, o, t) => {
      if (Math.abs(z) < 16 || this.arazi.egim(x, z) > 0.4 || gecitte(x, z, 3.2) || !yerBosMu(x, z, 2.4)) return;
      const y = this.arazi.yukseklik(x, z);
      agacEkle(x, y - 0.1, z, o, t, r() * 6.28);
      this.carpisanlar.push(this._aabb(x, y, z, 0.55, 5, 0.55));
      if (o > 0.9) this.siperler.push({ konum: new THREE.Vector3(x, y, z), yuksek: 2 });
    };
    /* tek tük bozkır ağacı */
    for (let i = 0; i < 34; i++) koy((r() * 2 - 1) * s * 0.9, (r() * 2 - 1) * s * 0.9, 0.7 + r() * 0.6, r() < 0.55 ? 2 : r() < 0.5 ? 0 : 3);
    /* yamaçlarda çam öbekleri */
    for (let k = 0; k < 9; k++) { const a = r() * 6.28, u = s * (0.72 + r() * 0.3), ox = Math.cos(a) * u, oz = Math.sin(a) * u; for (let i = 0; i < 8; i++) koy(ox + (r() - 0.5) * 34, oz + (r() - 0.5) * 34, 0.75 + r() * 0.7, 3); }
    /* yol kenarı kavak sırası */
    for (let i = 0; i < 12; i++) koy(-9 + (i % 2) * 17, 96 + Math.floor(i / 2) * 13, 0.85 + r() * 0.3, 1);
  }

  /* ---------------- açık meskûn mahal (yıkık yapılar) ---------------- */
  _meskunMahal() {
    // Geçidin iki yanında, sınıra yakın birkaç yıkık yapı
    /* Bizim tarafımızdaki yapılar artık girilebilir hâlde
       Buildings.js tarafından kuruluyor. Burada yalnızca karşı
       taraftaki yıkık meskûn mahal kalıyor. */
    const yerler = [
      { x: 17.5, z: -17, g: 9, d: 8, k: 1 },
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
    yikikEv(this, { x, z, g, d, kat: k, aci: (this.rnd() - 0.5) * 0.6 }, this.rnd);
  }

  /* ---------------- kum torbası mevzileri ---------------- */
  _mevziler() {
    const yerler = [
      { x: -22, z: 11, a: 0 },
      { x: 16, z: 12, a: 0 },
      /* ana yol açık: torbalar yolun iki kıyısında */ { x: 14.5, z: 23, a: 0 },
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

    donatim(this, x, z, (b, K) => { for (const o of [-0.17, 0.17]) E.kumTorbasi(K, 0, 0.02, o, 0, 17, o < 0 ? 8 : 6); }, { aci, y: taban, ad: 'mevzi' });

    this.nesne.add(grup);
    this.carpisanlar.push(this._aabb(x, taban, z, 9.2, 1.35, 1.1, aci));
    this.siperler.push({ konum: new THREE.Vector3(x, taban, z + 0.9), yuksek: 1.3 });
  }

  /* ---------------- dağınık eşyalar ---------------- */
  _dagiikEsyalar() {
    const RENK = [0x55603f, 0x7d4a2c, 0x4d5a63, 0x6b6a5c];
    /* variller: üçte biri devrik */
    for (let i = 0; i < 24; i++) {
      const x = rastgele(-90, 90), z = rastgele(6, 60), yatik = this.rnd() > 0.7;
      if (!yerBosMu(x, z, 0.5)) continue;
      const y = this.arazi.yukseklik(x, z);
      donatim(this, x, z, (b, K) => {
        if (yatik) K.it(0, 0.27, -0.44, 0, Math.PI / 2);
        E.varil({ ...bos, d: K }, 0, 0, { K, renk: RENK[i % 4] });
        if (yatik) K.cek();
      }, { aci: rastgele(0, 6.28), y: y - 0.04, ad: 'varil' });
      this.carpisanlar.push(this._aabb(x, y, z, 0.7, yatik ? 0.55 : 0.88, 0.7));
    }
    /* cephane ve malzeme sandıkları */
    for (let i = 0; i < 18; i++) {
      const x = rastgele(-80, 80), z = rastgele(8, 58), kat = 1 + (i % 3 === 0 ? 1 : 0), a = rastgele(0, 6.28);
      if (!yerBosMu(x, z, 0.8)) continue;
      const y = this.arazi.yukseklik(x, z);
      donatim(this, x, z, (b, K) => E.cephaneSandigi({ ...bos, d: K }, 0, 0, 0, { K, kat, renk: [0x5e6440, 0x6f5c38, 0x55603f][i % 3] }), { aci: a, y: y - 0.05, ad: 'sandik' });
      this.carpisanlar.push(this._aabb(x, y, z, 0.95, kat * 0.34, 0.5, a));
    }
    /* yanmış araçlar: gerçek araç gövdesi, boyası kavrulmuş */
    for (const [i, [x, z]] of [[-22, 4.5], [31, 7.5]].entries()) {
      const y = this._tabanYuksekligi(x, z, 4.2, 2.4) - 0.1, a = rastgele(0, 6.28);
      donatim(this, x, z, (b, K) => {
        K.it(0, -0.12, 0, 0, 0.03, i ? 0.05 : -0.06);
        if (i) A.kamyonet(K, 0x5a4636); else A.binek(K, 0x5a4636);
        K.cek();
        for (const [ad, k] of [...K.kumeler]) {
          if (ad !== 'yuzey') { K.kumeler.delete(ad); continue; }
          for (let q = 0; q < k.n; q++) {
            const o = q * 3, px = k.pos[o], py = k.pos[o + 1], pz = k.pos[o + 2], pas = Math.sin(px * 5.1 + pz * 3.7) * Math.sin(py * 6.3 + pz * 2.1) * 0.5 + 0.5, u = 0.55 + pas * 0.5;
            k.col[o] = (0.045 + 0.13 * pas) * u; k.col[o + 1] = (0.040 + 0.060 * pas) * u; k.col[o + 2] = (0.036 + 0.026 * pas) * u; k.alf[q] = KATMAN.siva;
          }
        }
      }, { aci: a, y, ad: 'enkaz' });
      this.carpisanlar.push(this._aabb(x, y, z, 1.75, 1.5, 4.2, a));
      this.siperler.push({ konum: new THREE.Vector3(x, y, z + 1.6), yuksek: 1.4 });
    }
    donatimBitir(this, { ad: 'dekor' });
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

/* ============================================================
   BORGENEKON — arazi
   Yükseklik alanı (heightfield) üzerine kurulu bozkır arazisi.
   Yükseklik örnekleme fonksiyonu fizik ve yerleştirme için
   dünya genelinde kullanılır.
   ============================================================ */

import * as THREE from 'three';
import { varliklar } from '../core/Assets.js';
import { ayarlar } from '../core/Settings.js';
import { tohumluRastgele, gurultu2B, fbm, kistir, karistir } from '../core/Utils.js';
import { siginakCukuru, cukurKesimi, SIGINAK_LISTESI, CUKUR } from './BunkerAlanlari.js';

export const ARAZI_BOYUT = 620;     // metre (kare)
export const ARAZI_BOLME = 200;     // ızgara bölmesi

export class Arazi {
  constructor(tohum = 20261205) {
    this.tohum = tohum;
    this.rnd = tohumluRastgele(tohum);
    this.gurultu = gurultu2B(this.rnd);
    this.boyut = ARAZI_BOYUT;
    this._yukseklikOnbellek = null;
    /* Sığınak çevresi düzdür: istinat duvarı araziye tam oturur. */
    this._duzAlanlar = SIGINAK_LISTESI.map((b) => {
      const m = -CUKUR.arka / 2 - 1.5;
      const x = b.x + m * Math.cos(b.aci), z = b.z - m * Math.sin(b.aci);
      return { x, z, yaricap: 12, gecis: 7, y: this.yukseklikHam(b.x, b.z) };
    });
    this.olustur();
  }

  /* ---------------- yükseklik alanı ---------------- */

  /**
   * Dünya koordinatından yükseklik.
   * Sınır hattı (z = 0) çevresi düzleştirilmiştir ki çatışma
   * alanı okunur ve adil olsun.
   */
  yukseklik(x, z) {
    return this.yukseklikHam(x, z) + siginakCukuru(x, z);
  }

  /** Sığınak çukurları uygulanmamış ham arazi yüksekliği. */
  yukseklikHam(x, z) {
    const g = this.gurultu;
    // büyük tepeler
    const buyuk = fbm(g, x * 0.0032 + 11, z * 0.0032 + 7, 4, 0.5, 2.05) - 0.5;
    // orta dalgalar
    const orta = fbm(g, x * 0.012 + 60, z * 0.012 + 23, 3, 0.5, 2.1) - 0.5;
    // ince pürüz
    const ince = fbm(g, x * 0.06 + 120, z * 0.06 + 90, 2, 0.5, 2) - 0.5;

    let y = buyuk * 26 + orta * 5.2 + ince * 0.9;

    // Sınır koridoru düzleştirme: |z| < 34 bandı neredeyse düz
    const koridor = 1 - kistir((Math.abs(z) - 16) / 30, 0, 1);
    y = karistir(y, y * 0.12 + 0.4, koridor);

    // Kenarlara doğru yükselen tepeler (dünya sınırı hissi)
    const kenar = Math.max(Math.abs(x), Math.abs(z)) / (this.boyut * 0.5);
    if (kenar > 0.74) {
      const t = (kenar - 0.74) / 0.26;
      y += t * t * 42;
    }
    for (const alan of this._duzAlanlar ?? []) {
      const uzaklik = Math.hypot(x - alan.x, z - alan.z);
      if (uzaklik >= alan.yaricap + alan.gecis) continue;
      const t = 1 - kistir((uzaklik - alan.yaricap) / alan.gecis, 0, 1);
      const yumusak = t * t * (3 - 2 * t);
      y = karistir(y, alan.y, yumusak);
    }
    return y;
  }

  /** Yapı ayak izleri için araziyi düzleştirir ve mevcut heightfield'ı günceller. */
  duzle(x, z, yaricap, gecis = 5) {
    const alan = { x, z, yaricap, gecis, y: this.yukseklikHam(x, z) };
    this._duzAlanlar ??= [];
    this._duzAlanlar.push(alan);

    const konum = this.nesne.geometry.attributes.position;
    for (let i = 0; i < konum.count; i++) {
      const vx = konum.getX(i), vz = konum.getZ(i);
      if (Math.hypot(vx - x, vz - z) > yaricap + gecis + 3) continue;
      konum.setY(i, this.yukseklikHam(vx, vz));
    }
    konum.needsUpdate = true;
    this.nesne.geometry.computeVertexNormals();
    this.nesne.geometry.computeBoundingSphere();
    return alan.y;
  }

  /** Birçok düzlüğü tek geçişte işler: [[x, z, yarıçap, geçiş], ...] */
  duzleToplu(liste) {
    this._duzAlanlar ??= [];
    const son = liste.pop();
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
    for (const [x, z, r, g] of liste) {
      this._duzAlanlar.push({ x, z, yaricap: r, gecis: g, y: this.yukseklikHam(x, z) });
      a = Math.min(a, x - r - g); b = Math.max(b, x + r + g); c = Math.min(c, z - r - g); d = Math.max(d, z + r + g);
    }
    const p = this.nesne.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (x > a - 3 && x < b + 3 && z > c - 3 && z < d + 3) p.setY(i, this.yukseklikHam(x, z));
    }
    liste.push(son);
    return this.duzle(...son);
  }

  /** 0 kuru bozkır … 1 yeşil: dere yatağı, kasaba çevresi, lekeler. */
  yesillik(x, z) {
    const n = fbm(this.gurultu, x * 0.018 + 300, z * 0.018, 3, 0.5, 2), kasaba = kistir(1 - Math.hypot(x / 130, (z - 215) / 70), 0, 1);
    return kistir((n - 0.34) * 2.1 + kasaba * 0.5, 0, 1);
  }

  /** Yüzey normali (sonlu farklar). */
  normal(x, z, hedef = new THREE.Vector3()) {
    const e = 1.2;
    const hL = this.yukseklikHam(x - e, z), hR = this.yukseklikHam(x + e, z);
    const hD = this.yukseklikHam(x, z - e), hU = this.yukseklikHam(x, z + e);
    return hedef.set(hL - hR, 2 * e, hD - hU).normalize();
  }

  /** Eğim (0 = düz, 1 = dik). */
  egim(x, z) {
    const n = this.normal(x, z, new THREE.Vector3());
    return 1 - kistir(n.y, 0, 1);
  }

  /* ---------------- geometri ---------------- */

  olustur() {
    const geo = new THREE.PlaneGeometry(this.boyut, this.boyut, ARAZI_BOLME, ARAZI_BOLME);
    geo.rotateX(-Math.PI / 2);

    const konum = geo.attributes.position;
    const renkler = new Float32Array(konum.count * 3);

    for (let i = 0; i < konum.count; i++) {
      const x = konum.getX(i), z = konum.getZ(i);
      const y = this.yukseklikHam(x, z);
      konum.setY(i, y);

      /* köşe rengi renk değil KARIŞIM ORANI taşır: r kaya, g yeşillik,
         b yükseklik açılması. Asıl renk gölgelendiricide kurulur. */
      const egim = this.egim(x, z);
      renkler[i * 3] = kistir((egim - 0.2) / 0.22, 0, 1);
      renkler[i * 3 + 1] = this.yesillik(x, z);
      renkler[i * 3 + 2] = kistir((y + 10) / 60, 0, 1);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(renkler, 3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const doku = varliklar.toprakDokusu();
    doku.repeat.set(this.boyut / 7, this.boyut / 7);
    const normalDoku = varliklar.toprakNormal();
    normalDoku.repeat.set(this.boyut / 7, this.boyut / 7);

    this.malzeme = new THREE.MeshStandardMaterial({
      map: doku,
      normalMap: normalDoku,
      normalScale: new THREE.Vector2(0.75, 0.75),
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02,
      dithering: true
    });

    /* Çukurların üstündeki arazi çizilmez; ayrıca yakın/uzak iki
       ölçekte örneklenen toprak, tekrar eden karo desenini kırar. */
    this.malzeme.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vAraziXZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAraziXZ = position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vAraziXZ;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + cukurKesimi())
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 genis = texture2D(map, vMapUv * .083 + .37).rgb;
          /* bozkır: kuru ot, yeşil ot, çıplak toprak, kayalık */
          float ince = dot(diffuseColor.rgb, vec3(.333)) * 5.2, gn = genis.g * 5.;
          float yes = smoothstep(.55, 1.25, vColor.g * 1.5 + (gn - 1.) * 1.1);
          float cip = smoothstep(.92, 1.3, gn + (ince - 1.) * .35) * (1. - vColor.g * .7);
          vec3 zr = mix(vec3(.235, .186, .092), vec3(.108, .130, .046), yes);
          zr = mix(zr, vec3(.205, .148, .092), cip * .8);
          zr = mix(zr, vec3(.190, .178, .158), smoothstep(.15, .8, vColor.r + (ince - 1.) * .4));
          zr = mix(zr, vec3(.27, .24, .19), vColor.b * .3);
          diffuseColor.rgb = zr * (.34 + ince * .68) * (.7 + gn * .3);`)
        .replace('#include <color_fragment>', '');
    };
    this.nesne = new THREE.Mesh(geo, this.malzeme);
    /* Işın testi 80 bin üçgeni denemez: yükseklik alanı üzerinde
       yürür, zemine girince ikiye bölerek noktayı bulur. Çukurları
       da kendiliğinden bilir (aynı yükseklik fonksiyonu). */
    const arazi = this;
    this.nesne.raycast = function (isin, sonuc) {
      const o = isin.ray.origin, y = isin.ray.direction, yari = arazi.boyut / 2;
      const alti = (t) => o.y + y.y * t - arazi.yukseklik(o.x + y.x * t, o.z + y.z * t);
      if (alti(0) < 0) return;
      let once = 0, t = 0;
      while (t < isin.far) {
        const h = alti(t);
        if (h < 0) {
          let a = once, b = t;
          for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (alti(m) < 0) b = m; else a = m; }
          const point = isin.ray.at(b, new THREE.Vector3());
          sonuc.push({ distance: b, point, object: this, face: { normal: arazi.normal(point.x, point.z) } });
          return;
        }
        if (Math.abs(o.x + y.x * t) > yari || Math.abs(o.z + y.z * t) > yari) return;
        if (h > 60 && y.y >= 0) return;
        once = t;
        t += Math.min(12, Math.max(0.6, h * 0.5));
      }
    };
    this.nesne.receiveShadow = true;
    this.nesne.name = 'arazi';
    this.nesne.userData.yuzey = 'toprak';
    this.nesne.matrixAutoUpdate = false;
    this.nesne.updateMatrix();
  }

  /** Dünyanın dışına çıkmayı engelleyen yarıçap. */
  get sinirYaricap() { return this.boyut * 0.44; }

  /** Verilen noktanın oynanabilir alanda olup olmadığı. */
  icerideMi(x, z) {
    return Math.abs(x) < this.sinirYaricap && Math.abs(z) < this.sinirYaricap;
  }

  yikim() {
    this.nesne.geometry.dispose();
    this.malzeme.dispose();
  }
}

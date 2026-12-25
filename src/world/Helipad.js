/* ============================================================
   BORGENEKON — helikopter pisti
   Üssün yanında, park hâlinde helikopterin durduğu beton pist.
   Hava desteği çağrılınca helikopter buradan kalkar, görev
   bitince geri iner.
   ============================================================ */

import * as THREE from 'three';
import { Kurucu, yerlestir } from '../core/Kurucu.js';
import { DEPO_KONUM } from './Depot.js';
import { donatim, donatimBitir } from './Mimar.js';
import { KATMAN, yapiMalzemeleri, tabelaUV } from './YapiMalzeme.js';
import { teker } from './Araclar.js';
import * as E from './Esya.js';

const PI = Math.PI;

export const PIST_KONUM = new THREE.Vector3(DEPO_KONUM.x + 26, 0, DEPO_KONUM.z - 6);
export const PIST_YARICAP = 9.5;

export class HelikopterPisti {
  constructor(dunya) {
    this.dunya = dunya;
    this.arazi = dunya.arazi;
    this.carpisanlar = [];
    this.icZeminler = [];
    this.nesne = new THREE.Group();
    this.nesne.name = 'helikopter-pisti';

    this.taban = this.arazi.duzle(PIST_KONUM.x, PIST_KONUM.z, PIST_YARICAP + 0.5, 6);
    this.yaricap = PIST_YARICAP;
    this.konum = new THREE.Vector3(PIST_KONUM.x, this.taban, PIST_KONUM.z);
    this.inisNoktasi = new THREE.Vector3(PIST_KONUM.x, this.taban + 1.8, PIST_KONUM.z);

    this._kur();
  }

  _kur() {
    const R = PIST_YARICAP, S = { arazi: this.arazi, nesne: this.nesne, carpisanlar: this.carpisanlar, icZeminler: this.icZeminler, etkilesimler: [], siperler: [], isiklar: [] };
    donatim(S, this.konum.x, this.konum.z, (b, K) => {
      const beyaz = 0xe6e2d4, sari = 0xd9a92e, T = 0.42;
      /* beton tabla: on iki dilim, derzli */
      K.silindir(R, R + 0.35, 1.6, 0, T - 0.8, 0, 'beton', 0x8d897e, { s: 48 }); K.silindir(R + 0.02, R + 0.02, 0.07, 0, T - 0.05, 0, 'beton', 0x77736a, { s: 48 });
      for (let i = 0; i < 6; i++) K.kutu(R * 2 - 0.5, 0.004, 0.035, 0, T + 0.002, 0, 'duz', 0x4f4c45, { ry: (i * PI) / 6 });
      const halka = (r0, r1, renk, y = T + 0.006) => { const g = new THREE.RingGeometry(r0, r1, 64); g.rotateX(-PI / 2); K.ekle(g, 'saten', renk, yerlestir(0, y, 0)); };
      halka(R - 0.85, R - 0.6, sari); halka(4.7, 5.05, beyaz);
      for (const s of [-1, 1]) K.kutu(0.8, 0.012, 5.6, s * 1.75, T + 0.006, 0, 'saten', beyaz); K.kutu(2.72, 0.012, 0.85, 0, T + 0.006, 0, 'saten', beyaz);
      K.yaprak(2.2, 0.5, 0, T + 0.01, -6.4, 'atlas', 0xffffff, { rx: -PI / 2, uv: tabelaUV('HUDUT 01', { zemin: '#8d897e', yazi: '#efe9d6', kenar: '', en: 256, boy: 64 }) });
      /* bağlama halkaları, topraklama, drenaj */
      for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; K.simit(0.1, 0.018, Math.cos(a) * 3.6, T + 0.02, Math.sin(a) * 3.6, 'metal', 0x6d6d66, { rx: PI / 2, s: 12 }); }
      for (let i = 0; i < 36; i++) { const a = (i * PI) / 18; K.kutu(0.3, 0.02, 0.09, Math.cos(a) * (R + 0.18), T - 0.02, Math.sin(a) * (R + 0.18), 'metal', 0x4b4b46, { ry: -a }); }
      /* iniş lambalarının gövdesi */
      for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, x = Math.cos(a) * (R - 0.3), z = Math.sin(a) * (R - 0.3); K.silindir(0.1, 0.13, 0.12, x, T + 0.06, z, 'metal', 0x55584f, { s: 12 }); for (let q = 0; q < 4; q++) K.cubuk([x + Math.cos(q * 1.571) * 0.09, T + 0.12, z + Math.sin(q * 1.571) * 0.09], [x, T + 0.27, z], 0.007, 'metal', 0x55584f, { s: 4 }); }
      /* yakıt noktası: tanker römorku, hortum, variller, yangın dolabı (pistin dışında) */
      const yx = R + 2.0, yz = -R * 0.42, yy = b.arazi(yx, yz);
      K.it(yx, yy, yz, 0.12); K.kutu(1.5, 0.14, 3.0, 0, 0.62, 0, 'metal', 0x39402f); for (const s of [-1, 1]) for (const q of [-0.7, 0.4]) teker(K, s * 0.78, 0.4, q, 0.4, 0.22, 0x59633f, true);
      K.ekle(new THREE.CylinderGeometry(0.62, 0.62, 2.6, 22), 'saten', 0x5f6a45, yerlestir(0, 1.35, 0, 0, PI / 2, 0, [1.12, 1, 0.92])); for (const q of [-0.85, 0, 0.85]) K.simit(0.66, 0.025, 0, 1.35, q, 'metal', 0x474f36, { s: 24 }); K.silindir(0.2, 0.2, 0.1, 0, 1.98, 0, 'metal', 0x474f36, { s: 14 }); K.cubuk([0, 0.6, 1.5], [0, 0.45, 2.5], 0.045, 'metal', 0x39402f); K.kutu(0.5, 0.42, 0.3, 0.55, 0.85, -1.4, 'saten', 0xa3301f);
      K.yaprak(1.0, 0.24, -0.71, 1.36, 0, 'atlas', 0xffffff, { ry: -PI / 2, uv: tabelaUV('JP-8 YANICI', { zemin: '#5f6a45', yazi: '#ffd24a', kenar: '', en: 256, boy: 64 }) }); K.boru([[-0.4, 0.85, -1.5], [-0.9, 0.3, -1.4], [-1.5, 0.04, -0.7], [-1.9, 0.04, 0.4], [-1.5, 0.04, 1.1], [-1.9, 0.05, 1.5]], 0.032, 'duz', 0x1c1d1d, { s: 7, n: 30 }); b.carp(0, 0.9, 0, 1.6, 1.8, 3.2, null, K); K.cek();
      E.varil(b, yx - 0.3, yz - 2.7, { K, y: yy }); E.varil(b, yx + 0.35, yz - 2.8, { K, y: b.arazi(yx + 0.35, yz - 2.8), renk: 0x8a3a24 }); E.varil(b, yx, yz - 3.35, { K, y: b.arazi(yx, yz - 3.35), renk: 0x8a3a24 });
      { const ax = R + 0.9, az = 3.4, ay = b.arazi(ax, az); K.kutu(0.09, 1.5, 0.09, ax, ay + 0.75, az, 'metal', 0x8a1d1a); K.kutu(0.5, 0.7, 0.1, ax, ay + 1.25, az, 'saten', 0xb3261f); for (const s of [-1, 1]) K.torna([[0.001, 0], [0.07, 0], [0.07, 0.36], [0.03, 0.44], [0.001, 0.46]], ax + s * 0.13, ay + 0.96, az - 0.12, 'parlak', 0xc4281f, { s: 12 }); }
      /* rüzgâr tulumu direği, tabela, kum torbası siperi */
      const tx = -R - 1.4, tz = R - 2.4, ty = b.arazi(tx, tz); K.kutu(0.6, 0.4, 0.6, tx, ty + 0.05, tz, 'beton', 0xa9a294); K.cubuk([tx, ty, tz], [tx, ty + 5.3, tz], 0.06, 'metal', 0xd8d4c6, { r2: 0.04, s: 10 }); for (let i = 0; i < 4; i++) K.silindir(0.062, 0.064, 0.5, tx, ty + 1.2 + i, tz, 'saten', 0xc4381f, { s: 10 }); this._tulumY = ty + 5.25; this._tulumYer = [tx, tz]; b.carp(tx, ty + 2.5, tz, 0.3, 5, 0.3);
      const sx = -R - 1.0, sy = b.arazi(sx, 0) - 0.04; E.kumTorbasi(K, sx, sy, 0, PI / 2, 6, 6); b.carp(sx, sy + 0.46, 0, 0.36, 0.95, 3.3);
      const by = b.arazi(-R - 0.9, 3.4); for (const s of [-1, 1]) K.cubuk([-R - 0.9, by, 3.4 + s * 1.0], [-R - 0.9, by + 1.9, 3.4 + s * 1.0], 0.035, 'metal', 0x55584f); K.it(-R - 0.86, 0, 3.4, PI / 2); b.tabela(K, 0, by + 1.65, 0, 2.4, 0.5, 'HELİKOPTER PİSTİ', { alt: 'PERVANE DÖNERKEN YAKLAŞMA', boy: 128, lamba: false }); K.cek(); K.it(-R - 0.94, 0, 3.4, -PI / 2); b.tabela(K, 0, by + 1.65, 0, 2.4, 0.5, 'HELİKOPTER PİSTİ', { alt: 'PERVANE DÖNERKEN YAKLAŞMA', boy: 128, lamba: false }); K.cek();
    }, { y: this.taban, ad: 'pist' });
    donatimBitir(S, { ad: 'pist' });

    /* yanıp sönen iniş lambaları */
    this.lambalar = [];
    const geo = new THREE.SphereGeometry(0.075, 10, 7);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4, cam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x2a0f06 }));
      cam.position.set(this.konum.x + Math.cos(a) * (R - 0.3), this.taban + 0.56, this.konum.z + Math.sin(a) * (R - 0.3));
      cam.userData.birlestirme = false; this.nesne.add(cam); this.lambalar.push(cam);
    }
    /* rüzgâr tulumu: beş dilim, uca doğru incelir */
    const kap = new THREE.Group(); this.tulum = new THREE.Group();
    this.tulum.position.set(this.konum.x + this._tulumYer[0], this.taban + this._tulumY, this.konum.z + this._tulumYer[1]);
    const TK = new Kurucu(KATMAN);
    for (let i = 0; i < 5; i++) { const r0 = 0.33 - i * 0.045, r1 = r0 - 0.045; TK.torna([[r0, 0], [r1, 0.46], [r1 - 0.01, 0.46], [r0 - 0.012, 0]], -0.08 - i * 0.46, -i * i * 0.012, 0, 'kumas', i % 2 ? 0xe8e2d4 : 0xd94f2a, { rz: PI / 2 + i * 0.03, s: 14 }); }
    TK.simit(0.34, 0.014, -0.06, 0, 0, 'metal', 0x6d6d66, { ry: PI / 2, s: 18 });
    TK.bitir(kap, yapiMalzemeleri(), { ad: 'tulum' }); this.tulum.add(kap); this.nesne.add(this.tulum);

    /* tabla: kenarı basamak gibi çıkılır */
    this.carpisanlar.push({
      x: this.konum.x, z: this.konum.z, yaricap: R,
      min: new THREE.Vector3(this.konum.x - R, this.taban - 0.2, this.konum.z - R),
      max: new THREE.Vector3(this.konum.x + R, this.taban + 0.42, this.konum.z + R)
    });
  }

  /** İniş lambalarını yakıp söndürür. */
  guncelle(dt, zaman, kalkisDurumu = 'park') {
    const yanik = kalkisDurumu !== 'park';
    for (let i = 0; i < this.lambalar.length; i++) {
      const faz = zaman * 3.2 - i * 0.35;
      const guc = yanik
        ? (0.5 + 0.5 * Math.sin(faz)) * 0.9 + 0.1
        : 0.12;
      this.lambalar[i].material.color.setRGB(guc * 0.95, guc * 0.28, guc * 0.08);
    }
    // rüzgâr tulumu hafifçe sallanır
    if (this.tulum) {
      this.tulum.rotation.y = Math.sin(zaman * 0.37) * 0.5 + 0.4;
      this.tulum.rotation.z = Math.sin(zaman * 0.9) * 0.08 - 0.12;
    }
  }
}

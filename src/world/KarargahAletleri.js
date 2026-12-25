/* ============================================================
   KarargahAletleri.js — KOMUTA SIĞINAĞININ SAHADAKİ ELLERİ

   · Güvenlik kameraları: direk, gövde, ışık. Görüntüsü bu
     noktadan çekilir; baş gerçekten döner.
   · Havan mevzisi: kum torbalı çukur, namlu, sandıklar.
   · Tel engeli: her açıklığın önünde, tahkimat arttıkça
     kalınlaşan jiletli tel. Düşmanı gerçekten yavaşlatır.
   ============================================================ */

import * as THREE from 'three';
import { donatim, donatimBitir } from './Mimar.js';
import * as E from './Esya.js';
import { SINIR_ACIKLIKLARI } from './BorderLine.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

/** yon: baktığı yatay açı (0 = kuzey, düşman yakası), egim: aşağı eğim. */
export const KAMERALAR = [
  { ad: 'Batı gediği', x: -51, z: 12, h: 5.2, yon: -0.36, egim: 0.16 },
  { ad: 'Ana geçit', x: 9.5, z: 14, h: 5.6, yon: -0.42, egim: 0.15 },
  { ad: 'Doğu gediği', x: 50, z: 12, h: 5.2, yon: 0.40, egim: 0.16 },
  { ad: 'Batı dış gedik', x: -113, z: 14, h: 5.2, yon: -0.55, egim: 0.15 },
  { ad: 'Doğu dış gedik', x: 113, z: 14, h: 5.2, yon: 0.55, egim: 0.15 },
  { ad: 'Hat gerisi', x: 0, z: 50, h: 7.4, yon: 0, egim: 0.18 },
  { ad: 'Kışla önü', x: -20, z: 84, h: 6.0, yon: 0.4, egim: 0.2, geri: true },
  { ad: 'Kasaba yolu', x: 12, z: 150, h: 6.6, yon: PI * 0.93, egim: 0.14, geri: true }
];

export class KarargahAletleri {
  constructor(dunya) {
    this.dunya = dunya; this.arazi = dunya.arazi; this.nesne = new THREE.Group(); this.nesne.name = 'karargah-aletleri';
    this.carpisanlar = []; this.icZeminler = []; this.etkilesimler = []; this.siperler = []; this.isiklar = [];
  }

  /** Öbür yapılar bitince kurulur: direkler boş yere dikilsin. */
  kur(kutular) {
    const bos = (x, z, r) => { for (const k of kutular) if (k.max.x > x - r && k.min.x < x + r && k.max.z > z - r && k.min.z < z + r && k.max.y > this.arazi.yukseklik(x, z) - 0.2) return false; return true; };
    const yer = (x, z, r) => { for (let q = 0; q < 60; q++) { const a = q * 2.4, m = q * 0.32, X = x + Math.cos(a) * m, Z = z + Math.sin(a) * m; if (bos(X, Z, r)) return [X, Z]; } return [x, z]; };

    /* --- kameralar --- */
    const govde = new THREE.MeshStandardMaterial({ color: 0xd7dad3, roughness: 0.45, metalness: 0.25 }), koyu = new THREE.MeshStandardMaterial({ color: 0x1c1f20, roughness: 0.3, metalness: 0.4 }), cam = new THREE.MeshPhysicalMaterial({ color: 0x0a0e12, roughness: 0.05, metalness: 0.2, clearcoat: 1 }), led = new THREE.MeshBasicMaterial({ color: 0xff2a1c });
    this.kameralar = KAMERALAR.map((k) => {
      const [x, z] = yer(k.x, k.z, 0.7), y = this.arazi.yukseklik(x, z);
      donatim(this, x, z, (b, K) => { K.kutu(0.7, 0.3, 0.7, 0, 0.05, 0, 'beton', 0x8d897e); K.silindir(0.055, 0.085, k.h, 0, k.h / 2, 0, 'metal', 0x8b9088, { s: 12 }); K.kutu(0.34, 0.46, 0.2, 0, 1.5, 0.15, 'saten', 0x9da29a); K.kutu(0.1, 0.06, 0.012, 0, 1.6, 0.257, 'metal', 0x3c4240); K.cubuk([0, 1.72, 0.12], [0.06, k.h - 0.3, 0.05], 0.012, 'metal', 0x23282a); K.kutu(0.16, 0.05, 0.16, 0, k.h, 0, 'metal', 0x6e746c); b.carp(0, 1, 0, 0.24, 2, 0.24); }, { ad: 'kamera-diregi' });
      const bas = new THREE.Group(); bas.position.set(x, y + k.h + 0.16, z);
      const ek = (g, m, X, Y, Z, rx = 0) => { const n = new THREE.Mesh(g, m); n.position.set(X, Y, Z); n.rotation.x = rx; n.userData.birlestirme = false; bas.add(n); return n; };
      ek(new THREE.CylinderGeometry(0.035, 0.05, 0.14, 12), koyu, 0, -0.09, 0); ek(new THREE.BoxGeometry(0.15, 0.13, 0.36), govde, 0, 0.05, 0.02); ek(new THREE.BoxGeometry(0.19, 0.012, 0.46), govde, 0, 0.128, 0.05); ek(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 20), koyu, 0, 0.05, 0.215, PI / 2); ek(new THREE.CylinderGeometry(0.042, 0.042, 0.01, 20), cam, 0, 0.05, 0.243, PI / 2); const isik = ek(new THREE.SphereGeometry(0.011, 8, 6), led, 0.055, 0.095, 0.203);
      this.nesne.add(bas);
      return { ...k, konum: V(x, y + k.h + 0.21, z), bas, isik, donus: 0, dikey: 0, yakin: 1, saglam: 1 };
    });

    /* --- havan mevzisi --- */
    { const [x, z] = yer(14, 50, 5.2), y = this.arazi.yukseklik(x, z); this.havan = { konum: V(x, y, z) };
      donatim(this, x, z, (b, K) => {
        for (let i = 0; i < 9; i++) { const a = -PI * 0.12 + i * PI * 0.155, X = Math.cos(a) * 2.1, Z = Math.sin(a) * 2.1; for (let q = 0; q < 3; q++) E.kumTorbasi(K, X + (q % 2) * 0.06, q * 0.19, Z, -a + PI / 2 + (q % 2) * 0.1, i, q); }
        b.carp(0, 0.35, 2.1, 3.0, 0.7, 0.5); for (const s of [-1, 1]) b.carp(s * 2.0, 0.35, 0.5, 0.5, 0.7, 2.2);
        K.silindir(0.34, 0.38, 0.05, 0, 0.03, 0.1, 'metal', 0x3a4032, { s: 24 }); for (let i = 0; i < 4; i++) K.kutu(0.5, 0.035, 0.05, 0, 0.07, 0.1, 'metal', 0x31372a, { ry: i * PI / 4 });
        E.cephaneSandigi(b, 1.25, 0.9, 0.3, { K, y: 0 }); E.cephaneSandigi(b, -1.2, 1.1, -0.2, { K, y: 0 });
        for (let i = 0; i < 5; i++) { K.it(-0.95 + i * 0.13, 0.05, 0.42, 0); K.torna([[0.001, 0], [0.03, 0.01], [0.038, 0.09], [0.04, 0.2], [0.026, 0.3], [0.012, 0.34], [0.001, 0.345]], 0, 0.02, 0, 'saten', 0x58603f, { s: 14 }); K.cek(); }
      }, { ad: 'havan-mevzisi' });
      const n = new THREE.Group(); n.position.set(x, y + 0.08, z + 0.1); const boru = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.055, 1.28, 22, 1, true), new THREE.MeshStandardMaterial({ color: 0x3b4232, roughness: 0.42, metalness: 0.65, side: THREE.DoubleSide })); boru.position.y = 0.64; boru.userData.birlestirme = false; const t = new THREE.Group(); t.add(boru); for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 8), boru.material); a.position.set(s * 0.15, 0.36, 0.36); a.rotation.set(0.62, 0, s * 0.28); a.userData.birlestirme = false; n.add(a); } n.add(t); this.nesne.add(n); this.havan.namlu = t; this.havan.govde = n; this.namluYon(0, 60); }
    donatimBitir(this, { ad: 'karargah', gorus: 60 });

    /* --- tel engelleri --- */
    const tel = new THREE.MeshStandardMaterial({ color: 0x9aa09d, roughness: 0.38, metalness: 0.85 }), kazik = new THREE.MeshStandardMaterial({ color: 0x4a3c2b, roughness: 0.9 });
    this.telHatlari = SINIR_ACIKLIKLARI.map((a) => {
      const g = new THREE.Group(); g.name = 'tel-engeli'; const katlar = [];
      for (let k = 0; k < 3; k++) {
        const P = [], L = a.genislik + 1, N = Math.round(L * 1.7), R = 0.44, zz = -3.2 - k * 1.05; for (let i = 0; i <= N * 14; i++) { const f = i / 14 * PI * 2, x = a.x - L / 2 + L * i / (N * 14); P.push(V(x, this.arazi.yukseklik(x, zz) + R * 0.94 + Math.sin(f) * R, zz + Math.cos(f) * R)); }
        const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), N * 14, 0.011, 3), tel), kat = new THREE.Group(); kat.add(m);
        for (let i = 0; i <= Math.round(L / 3); i++) { const x = a.x - L / 2 + i * L / Math.round(L / 3), y = this.arazi.yukseklik(x, zz); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.25, 6), kazik); p.position.set(x, y + 0.42, zz); p.rotation.x = s * 0.72; kat.add(p); } }
        kat.traverse((n) => { n.userData.birlestirme = false; if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } }); kat.visible = false; g.add(kat); katlar.push(kat);
      }
      this.nesne.add(g); return { x: a.x, genislik: a.genislik, katlar };
    });
  }

  namluYon(sapma, yukselis) { const h = this.havan; h.govde.rotation.y = PI - sapma; h.namlu.rotation.x = PI / 2 - yukselis * PI / 180; }
  telAyarla(x, kat) { const t = this.telHatlari.find((q) => q.x === x); t?.katlar.forEach((k, i) => { k.visible = i < Math.ceil(kat - 0.01); }); }

  /** Kamera başını döndürür; bakış noktasını verir. */
  bakis(k, cikti) { const a = k.yon + k.donus, e = k.egim + k.dikey; return cikti.set(k.konum.x + Math.sin(a) * Math.cos(e) * 10, k.konum.y - Math.sin(e) * 10, k.konum.z - Math.cos(a) * Math.cos(e) * 10); }
  guncelle(dt, zaman) {
    const b = this._b ??= V(0, 0, 0);
    for (const k of this.kameralar ?? []) { if (!k.elle && k.saglam > 0) k.donus = Math.sin(zaman * 0.11 + k.x) * 0.34; k.elle = Math.max(0, (k.elle ?? 0) - dt); this.bakis(k, b); k.bas.lookAt(b); k.isik.visible = k.saglam > 0 && zaman % 1.6 < 0.8; }
  }
}

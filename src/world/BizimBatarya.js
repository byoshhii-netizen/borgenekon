/* ============================================================
   BizimBatarya.js — KORHARTU'NUN HAVA SAVUNMA MEVZİLERİ

   SİPER    : uzun menzil. Havalimanının iki yanında durur; geçidin
              ötesinden gelen füzeyi ve uçağı daha yoldayken karşılar.
   GÖKPERDE : orta menzil. Hattın hemen gerisinde, alçaktan sokulan
              helikopteri ve uçağı arar.

   Baştan kuruludur, kendi kendine çalışır; beyni
   entities/OzSavunma.js'tedir. Adlar ve özellikler oyunun
   kurgusudur, gerçek bir sistemin tarifi değildir.
   ============================================================ */
import * as THREE from 'three';
import { aracKur } from '../entities/AracModel.js';
import { donatim, donatimBitir, zeminKaydi } from './Mimar.js';

const YERLER = [
  { id: 'siper1', k: 'siper', x: -180, z: 296, yaw: 2.9 }, { id: 'siper2', k: 'siper', x: 140, z: 296, yaw: -2.9 },
  { id: 'perde1', k: 'perde', x: -95, z: 91, yaw: 3.0 }, { id: 'perde2', k: 'perde', x: 104, z: 116, yaw: -3.0 }
];
export const OZ_AD = { siper: 'SİPER', perde: 'GÖKPERDE' };

export class BizimBatarya {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'bizim-batarya'; this.carpisanlar = []; this.siperler = []; this.icZeminler = []; this.etkilesimler = []; this.kapilar = []; this.yolAlanlari = []; this.yetkiliYerleri = [];
    arazi.duzleToplu(YERLER.map((q) => ({ x: q.x, z: q.z, yaricap: 9, gecis: 7 })));
    this.L = YERLER.map((q, i) => {
      const y = arazi.yukseklik(q.x, q.z), m = aracKur('gokperde', { no: String(61 + i) }), g = m.kok; g.position.set(q.x, y, q.z); g.rotation.y = q.yaw; if (q.k === 'perde') g.scale.setScalar(0.86);
      m.fir.u = 1; m.fir.guncelle(); if (m.kokpit) m.kokpit.visible = false; g.traverse((n) => { if (n.isMesh) n.userData.yuzey = 'metal'; }); this.nesne.add(g);
      donatim(this, q.x, q.z, (b, K) => {
        /* kum torbası yayı, arkası araç giriş çıkışı için açık */
        for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; if (a > 9 && a < 15) continue; for (let r = 0; r < 4; r++) K.kure(1, Math.sin(t + (r % 2) * 0.12) * 5.8, 0.1 + r * 0.19, Math.cos(t + (r % 2) * 0.12) * 7.6, 'kumas', r % 2 ? 0xa3946e : 0xb1a27a, { o: [0.6, 0.13, 0.24], ry: t, s: 7 }); if (a % 2 === 0) b.carp(Math.sin(t) * 5.8, 0.4, Math.cos(t) * 7.6, 1.3, 0.8, 1.3); }
        /* yedek füze sandıkları, kablo, jeneratör */
        for (const [x, z, h] of [[3.7, -3, 0], [3.7, -3, 0.52], [3.8, -1.4, 0]]) { K.kutu(2.9, 0.48, 0.7, x, 0.26 + h, z, 'ahsap', 0x5e6843); for (const s of [-1, 0, 1]) K.kutu(0.06, 0.5, 0.72, x + s * 1.1, 0.26 + h, z, 'metal', 0x3a4230); } b.carp(3.7, 0.5, -2.4, 2.9, 1, 2.4);
        K.kutu(1.5, 0.95, 0.85, -3.9, 0.55, -2.2, 'saten', 0x5b6545); for (let i = 0; i < 6; i++) K.kutu(0.9, 0.03, 0.02, -3.9, 0.35 + i * 0.1, -1.765, 'duz', 0x1b1d1a); K.silindir(0.05, 0.05, 0.5, -4.4, 1.25, -2.4, 'metal', 0x4a4d49, { s: 10 }); b.carp(-3.9, 0.55, -2.2, 1.5, 1.1, 0.9);
        K.boru([[-3.3, 0.06, -1.9], [-2.5, 0.03, -1.2], [-1.8, 0.05, 0.4], [-1.3, 0.35, 1.0]], 0.035, 'duz', 0x1c1e1a, { s: 6, n: 16 });
        K.it(0, 0, 0); for (const s of [-1, 1]) K.cubuk([-4.7 + s * 0.6, 0, 4.6], [-4.7 + s * 0.6, 1.9, 4.6], 0.035, 'metal', 0x6d736f, { s: 6 }); b.tabela(K, -4.7, 1.6, 4.62, 1.5, 0.42, OZ_AD[q.k], { alt: 'HAVA SAVUNMA MEVZİSİ', zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#c9b86a', lamba: false }); K.cek();
        b.carp(0, 1.5, 0, q.k === 'perde' ? 2.4 : 2.8, 3, q.k === 'perde' ? 9 : 10.6);
      }, { aci: q.yaw, ad: 'batarya' });
      this.yolAlanlari.push(zeminKaydi(q.x, q.z, q.yaw, 4.6, 6.6, 0, 0));
      return { ...q, no: i + 1, ad: `${OZ_AD[q.k]} ${q.k === 'siper' ? i + 1 : i - 1}`, m, g, y, konum: new THREE.Vector3(q.x, y + 2.4, q.z) };
    });
    donatimBitir(this, { ad: 'batarya-donatim', gorus: 90 });
  }
  etkilesimBul() { return null; }
  guncelle() {}
}

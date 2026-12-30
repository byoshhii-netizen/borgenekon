/* ============================================================
   DusmanBatarya.js — DRENOVA'NIN HAVA SAVUNMA MEVZİLERİ

   KARTAL : uzun menzil. Yüksekten gelen füzeyi ve uçağı arar.
   ATMACA : orta menzil. Alçaktan sokulanı, roketi, helikopteri.

   Araçlar kurulu durur, radarı döner; vurulup ya da sabote edilip
   susturulabilir. Beyni entities/HavaKalkani.js'tedir. Adlar ve
   özellikler oyunun kurgusudur.
   ============================================================ */
import * as THREE from 'three';
import { aracKur } from '../entities/AracModel.js';
import { donatim } from './Mimar.js';

const YERLER = [
  { id: 'kartal1', k: 'kartal', x: -36, z: -1296, yaw: 0.2 }, { id: 'kartal2', k: 'kartal', x: -162, z: -1254, yaw: 0.5 },
  { id: 'atmaca1', k: 'atmaca', x: -78, z: -1170, yaw: 0.25 }, { id: 'atmaca2', k: 'atmaca', x: 76, z: -1170, yaw: -0.25 }, { id: 'atmaca3', k: 'atmaca', x: -50, z: -1044, yaw: 0.1 },
  { id: 'kartal3', k: 'kartal', x: -205, z: -1140, yaw: 0.6 }, { id: 'atmaca4', k: 'atmaca', x: 170, z: -1070, yaw: -0.4 }, { id: 'atmaca5', k: 'atmaca', x: -200, z: -1245, yaw: 0.5 }
];
const AD = { kartal: 'KARTAL BATARYASI', atmaca: 'ATMACA BATARYASI' };

export function bataryalariKur(U) {
  U.bataryalar = YERLER.map((q, i) => {
    const y = U.arazi.yukseklik(q.x, q.z), m = aracKur('gokperde', { volk: true, no: String(41 + i) }), g = m.kok; g.position.set(q.x, y, q.z); g.rotation.y = q.yaw; if (q.k === 'atmaca') g.scale.setScalar(0.84);
    m.fir.u = 1; m.fir.guncelle(); if (m.kokpit) m.kokpit.visible = false; g.traverse((n) => { if (n.isMesh) { n.userData.yuzey = 'metal'; } }); U.nesne.add(g);
    /* mevzi: kum torbası yayı, sandıklar, kamuflaj direği; aracın gövdesi engeldir */
    donatim(U, q.x, q.z, (b, K) => {
      for (let a = 0; a < 22; a++) { const t = a / 22 * Math.PI * 2; if (a > 8 && a < 14) continue; for (let r = 0; r < 3; r++) K.kure(1, Math.sin(t + (r % 2) * 0.12) * 5.6, 0.1 + r * 0.19, Math.cos(t + (r % 2) * 0.12) * 7.4, 'kumas', r % 2 ? 0x9c8a62 : 0xa8946c, { o: [0.6, 0.13, 0.24], ry: t, s: 7 }); if (a % 2 === 0) b.carp(Math.sin(t) * 5.6, 0.32, Math.cos(t) * 7.4, 1.3, 0.64, 1.3); }
      for (const [x, z, h] of [[3.6, -3, 0], [3.6, -3, 0.42], [3.7, -1.7, 0]]) { K.kutu(1.5, 0.4, 0.62, x, 0.22 + h, z, 'ahsap', 0x59623f, { ry: 0.1 * h }); K.kutu(0.05, 0.42, 0.64, x - 0.45, 0.22 + h, z, 'metal', 0x3c4330); }
      K.boru([[3.3, 0.04, -2.2], [2.4, 0.03, -1.4], [1.9, 0.04, 0.6], [1.3, 0.3, 1.2]], 0.035, 'duz', 0x1c1e1a, { s: 6, n: 14 }); b.carp(0, 1.5, 0, q.k === 'atmaca' ? 2.4 : 2.8, 3, q.k === 'atmaca' ? 9 : 10.6);
    }, { aci: q.yaw, ad: 'batarya' });
    const T = { id: q.id, ad: AD[q.k], batarya: q.k, konum: new THREE.Vector3(q.x, y, q.z), r: 6, can: 520, enCan: 520 }; U.tesisler.push(T); return { ...q, m, g, T, konum: new THREE.Vector3(q.x, y + 2.4, q.z) };
  });
}

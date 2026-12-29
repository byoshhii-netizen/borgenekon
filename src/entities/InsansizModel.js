/* ============================================================
   InsansizModel.js — KASRAQ'IN İNSANSIZ HAVA ARAÇLARI

     baz     uzun kanatlı silahlı insansız uçak: ters V kuyruk,
             itici pervane, burunda gece görüş küresi, kanatta mühimmat
     cerad   kanat gövde bir, sırtından pervaneli kamikaze
     dort    dört pervaneli, altında bomba taşıyan küçük araç
   Ön taraf +Z. Tasarımların hepsi kurmacadır.
   ============================================================ */
import * as THREE from 'three';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';

const PI = Math.PI, KUM = 0xb8a27a, ACIK = 0xcfc6ae, KOYU = 0x3a3a36, KARA = 0x141513;
export const INSANSIZ = { baz: { ad: 'BAZ', g: 13.4, can: 980, hiz: 48 }, cerad: { ad: 'CERAD', g: 2.7, can: 60, hiz: 52 }, dort: { ad: 'DÖRT PERVANELİ', g: 0.7, can: 34, hiz: 15 } };
const kanat = (K, s, x0, z0, x1, z1, c0, c1, y0, y1, k0, k1, renk, mal = 'saten') => { const P = (x, z, c, y, k) => [[x, y, z + c * 0.5], [x, y + k, z + c * 0.22], [x, y + k * 0.7, z - c * 0.15], [x, y, z - c * 0.5], [x, y - k * 0.4, z - c * 0.1], [x, y - k * 0.5, z + c * 0.25]], a = P(s * x0, z0, c0, y0, k0), b = P(s * x1, z1, c1, y1, k1), V = [], I = []; for (const p of [...a, ...b]) V.push(...p); const n = 6; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (s > 0) I.push(i, j, n + i, j, n + j, n + i); else I.push(i, n + i, j, j, n + i, n + j); } for (let i = 1; i < n - 1; i++) { if (s > 0) I.push(n, n + i, n + i + 1, 0, i + 1, i); else I.push(n, n + i + 1, n + i, 0, i, i + 1); } let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); K.ekle(g, mal, renk); };

/** Yapı kurucusuna çizer (duran örnekler ve asıl araç aynı çizimden gelir). */
export function insansizCiz(K, tur, sade = 0) {
  if (tur === 'baz') {
    /* gövde: ince uzun, burnu şişkin */ K.torna([[0.001, 3.9], [0.20, 3.75], [0.40, 3.2], [0.47, 2.5], [0.42, 1.4], [0.36, 0], [0.34, -1.6], [0.30, -2.5], [0.16, -3.0], [0.001, -3.05]], 0, 0, 0, 'saten', ACIK, { rx: PI / 2, s: 20 }); K.kure(1, 0, 0.30, 2.0, 'saten', ACIK, { o: [0.34, 0.26, 1.2], s: 14 }); K.kutu(0.5, 0.10, 0.03, 0, 0.12, 0.7, 'saten', 0x7a231c);
    for (const s of [-1, 1]) { kanat(K, s, 0.28, 0.35, 6.7, -0.05, 1.15, 0.52, 0.16, 0.42, 0.10, 0.045, ACIK); kanat(K, s, 6.7, -0.05, 6.95, -0.25, 0.52, 0.28, 0.42, 0.85, 0.045, 0.02, 0x7a231c); kanat(K, s, 0.16, -2.55, 1.55, -2.95, 0.8, 0.5, 0.05, -0.75, 0.06, 0.03, ACIK); for (const x of [1.7, 2.9]) { K.kutu(0.05, 0.16, 0.4, s * x, 0.10, 0.2, 'saten', 0xa8a08a); K.torna([[0.001, 0.62], [0.05, 0.5], [0.075, 0.3], [0.075, -0.42], [0.05, -0.5]], s * x, -0.04, 0.2, 'saten', KOYU, { rx: PI / 2, s: 10 }); for (let i = 0; i < 4; i++) { K.it(s * x, -0.04, -0.12, 0, 0, i * PI / 2 + PI / 4); K.kutu(0.24, 0.008, 0.14, 0, 0, 0, 'saten', KOYU); K.cek(); } } K.kutu(1.6, 0.02, 0.26, s * 4.6, 0.30, -0.18, 'saten', 0xb9b198, { rz: s * 0.04 }); /* iniş takımı */ K.cubuk([s * 0.25, -0.3, 0.2], [s * 0.85, -0.95, 0.1], 0.035, 'metal', 0x8a8f8c); K.silindir(0.19, 0.19, 0.10, s * 0.88, -0.98, 0.1, 'duz', KARA, { rz: PI / 2, s: 14 }); }
    K.cubuk([0, -0.35, 2.7], [0, -1.0, 2.75], 0.03, 'metal', 0x8a8f8c); K.silindir(0.15, 0.15, 0.09, 0, -1.02, 2.75, 'duz', KARA, { rz: PI / 2, s: 12 });
    /* gözcü küre */ K.silindir(0.2, 0.2, 0.1, 0, -0.44, 2.85, 'saten', KOYU, { s: 16 }); K.kure(0.21, 0, -0.60, 2.85, 'saten', KOYU, { s: 16 }); K.silindir(0.10, 0.10, 0.03, 0, -0.60, 3.05, 'parlak', 0x2a4a6a, { rx: PI / 2, s: 14 }); K.silindir(0.045, 0.045, 0.03, 0.12, -0.54, 3.01, 'parlak', 0x6a2a2a, { rx: PI / 2, s: 10 }); K.kutu(0.24, 0.08, 0.5, 0, 0.44, -1.7, 'saten', KOYU); K.cubuk([0, 0.45, 1.0], [0, 0.85, 0.85], 0.012, 'metal', KOYU);
  } else if (tur === 'cerad') {
    /* delta: gövdeyle kaynaşık kanat */ K.torna([[0.001, 1.75], [0.13, 1.5], [0.21, 0.9], [0.23, 0.1], [0.21, -0.9], [0.14, -1.2]], 0, 0, 0, 'saten', KUM, { rx: PI / 2, s: 14 }); for (const s of [-1, 1]) { kanat(K, s, 0.12, 0.05, 1.28, -0.78, 2.1, 0.62, 0, 0.02, 0.09, 0.03, KUM); K.kutu(0.03, 0.44, 0.5, s * 1.28, 0.0, -0.80, 'saten', 0x9a865c); } K.silindir(0.10, 0.12, 0.3, 0, 0.0, -1.28, 'metal', 0x4a4436, { rx: PI / 2, s: 10 }); K.kutu(0.3, 0.02, 0.12, 0, 0.23, 0.4, 'saten', 0x7a231c);
  } else {
    K.kutu(0.17, 0.06, 0.22, 0, 0, 0, 'duz', KARA); K.kutu(0.10, 0.05, 0.13, 0, 0.055, -0.02, 'saten', 0x3a4a5a); K.kutu(0.05, 0.05, 0.03, 0, 0.0, 0.125, 'parlak', 0x22323a); for (const a of [0.785, 2.356, 3.927, 5.498]) { const x = Math.cos(a) * 0.26, z = Math.sin(a) * 0.26; K.cubuk([0, 0.0, 0], [x, 0.01, z], 0.012, 'duz', 0x2a2b28); K.silindir(0.024, 0.024, 0.05, x, 0.035, z, 'metal', 0x8a3a2a, { s: 9 }); if (sade) K.kutu(0.24, 0.004, 0.02, x, 0.068, z, 'duz', 0x2a2b28, { ry: a * 3 }); } K.cubuk([-0.07, -0.03, 0.06], [-0.09, -0.14, 0.08], 0.006, 'duz', KARA); K.cubuk([0.07, -0.03, 0.06], [0.09, -0.14, 0.08], 0.006, 'duz', KARA); K.torna([[0.001, 0.15], [0.025, 0.12], [0.034, 0.05], [0.034, -0.05], [0.012, -0.10], [0.028, -0.15]], 0, -0.09, 0, 'saten', 0x5a5f3a, { rx: PI / 2, s: 9 });
  }
}
/** Uçan araç: gövde tek ağ, pervaneler ayrı döner. */
export function insansizYap(tur) {
  const kok = new THREE.Group(), K = new Kurucu(KATMAN); insansizCiz(K, tur); K.bitir(kok, yapiMalzemeleri(), { ad: 'insansiz-' + tur, golgesiz: ['cam', 'atlas', 'isik'] }); const per = [], pm = new THREE.MeshBasicMaterial({ color: 0x1a1a18, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }), kanatci = (r, x, y, z, yatik) => { const g = new THREE.Group(); for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(r * 2, 0.012 * (r > 0.5 ? 3 : 1), r * 0.13), new THREE.MeshStandardMaterial({ color: 0x1a1a18, roughness: 0.6 })); m.rotation.y = i * PI / 2; g.add(m); } const d = new THREE.Mesh(new THREE.CircleGeometry(r, 24).rotateX(-PI / 2), pm); g.add(d); const k = new THREE.Group(); k.position.set(x, y, z); if (!yatik) k.rotation.x = PI / 2; k.add(g); kok.add(k); per.push(g); };
  if (tur === 'baz') kanatci(0.95, 0, 0, -3.15, false); else if (tur === 'cerad') kanatci(0.34, 0, 0, -1.46, false); else for (const a of [0.785, 2.356, 3.927, 5.498]) kanatci(0.13, Math.cos(a) * 0.26, 0.066, Math.sin(a) * 0.26, true);
  kok.rotation.order = 'YXZ'; kok.name = 'insansiz-' + tur; kok.userData.per = per; return kok;
}

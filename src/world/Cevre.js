/* ============================================================
   Cevre.js — tesis çevresi: yol, tel örgü, kapı, kule, projektör
   Bütün parçalar `donatim` ile karolara gömülür.
   ============================================================ */
import * as THREE from 'three';
import { donatim, zeminKaydi } from './Mimar.js';

const PI = Math.PI;

/** Araziye giydirilen yol şeridi. P: [[x, z], ...] */
export function yolSerit(S, P, gen, { renk = 0x66655f, dy = 0.07, cizgi = true, mal = 'asfalt' } = {}) {
  const A = S.arazi;
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], u = Math.hypot(bx - ax, bz - az), par = Math.max(1, Math.round(u / 36));
    for (let q0 = 0; q0 < par; q0++) {
      const cx = ax + (bx - ax) * q0 / par, cz = az + (bz - az) * q0 / par, dx = ax + (bx - ax) * (q0 + 1) / par, dz = az + (bz - az) * (q0 + 1) / par, uu = u / par, n = Math.max(1, Math.ceil(uu / 2.5)), mx = (cx + dx) / 2, mz = (cz + dz) / 2;
      donatim(S, mx, mz, (b, K) => {
        const px = -(bz - az) / u, pz = (bx - ax) / u, V = [], N = [], I = [], m = 4;
        for (let q = 0; q <= n; q++) for (let s = 0; s <= m; s++) { const t = q / n, w = (s / m - 0.5) * gen, x = cx + (dx - cx) * t + px * w, z = cz + (dz - cz) * t + pz * w; V.push(x - b.x, A.yukseklik(x, z) + dy - b.y0, z - b.z); N.push(0, 1, 0); if (q < n && s < m) { const a = q * (m + 1) + s; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } }
        const v = new THREE.Vector3().crossVectors(new THREE.Vector3(V[3] - V[0], V[4] - V[1], V[5] - V[2]), new THREE.Vector3(V[(m + 1) * 3] - V[0], V[(m + 1) * 3 + 1] - V[1], V[(m + 1) * 3 + 2] - V[2])); if (v.y < 0) for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]];
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); K.ekle(g, mal, renk);
        const ry = Math.atan2(bx - ax, bz - az); if (cizgi) for (let d = 2; d < uu; d += 7) { const t = d / uu, x = cx + (dx - cx) * t, z = cz + (dz - cz) * t; K.kutu(0.15, 0.01, 2.6, x - b.x, A.yukseklik(x, z) + dy + 0.012 - b.y0, z - b.z, 'saten', 0xd9d6cb, { ry }); }
      }, { ad: 'yol' });
      (S.yolAlanlari ??= []).push(zeminKaydi(mx, mz, Math.atan2(bx - ax, bz - az), gen / 2, uu / 2, 0, 0));
    }
  }
}

/** Dikenli tel taçlı tel örgü: iki nokta arası. */
export function telOrgu(S, x0, z0, x1, z1, { h = 2.6, renk = 0x7d837b } = {}) {
  const u = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(u / 24)), a = Math.atan2(x1 - x0, z1 - z0) - PI / 2;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, L = u / n; donatim(S, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, (b, K) => {
      const Y = (q) => b.arazi(q, 0), ds = Math.max(1, Math.round(L / 3));
      for (let q = 0; q <= ds; q++) { const x = -L / 2 + L * q / ds, y = Y(x); K.cubuk([x, y - 0.3, 0], [x, y + h, 0], 0.045, 'metal', 0x6d736f, { s: 6 }); K.cubuk([x, y + h, 0], [x, y + h + 0.42, 0.32], 0.03, 'metal', 0x6d736f, { s: 5 }); if (q === ds) break;
        const x2 = -L / 2 + L * (q + 1) / ds, y2 = Y(x2); for (const e of [0.06, h * 0.5, h - 0.04]) K.cubuk([x, y + e, 0], [x2, y2 + e, 0], 0.014, 'metal', renk, { s: 4 }); for (let w = 0; w < 3; w++) K.cubuk([x, y + h + 0.1 + w * 0.15, 0.08 + w * 0.11], [x2, y2 + h + 0.1 + w * 0.15, 0.08 + w * 0.11], 0.008, 'metal', 0x8b918a, { s: 3 });
        /* baklava örgü: çapraz teller */ for (let k = 0; k < 6; k++) { const xa = x + (x2 - x) * k / 6, xb = x + (x2 - x) * (k + 1) / 6; K.cubuk([xa, y + 0.06, 0], [xb, y + h - 0.05, 0], 0.005, 'metal', renk, { s: 3 }); K.cubuk([xb, y + 0.06, 0], [xa, y + h - 0.05, 0], 0.005, 'metal', renk, { s: 3 }); } }
      b.carp(0, h / 2, 0, L, h, 0.14, { mermiGecer: true });
    }, { aci: a, ad: 'orgu' });
  }
}

/** Nizamiye: kulübe, kollu bariyer (açık), iki beton ayak, tabela. Geçiş yerel Z boyunca. */
export function nizamiye(S, x, z, aci, tabela, { gen = 8, yazi = {} } = {}) {
  donatim(S, x, z, (b, K) => {
    for (const s of [-1, 1]) { K.kutu(0.8, 3.2, 0.8, s * (gen / 2 + 0.4), 1.5, 0, 'tas', 0xb3a88f, { dip: 0.8 }); K.kutu(1.0, 0.16, 1.0, s * (gen / 2 + 0.4), 3.15, 0, 'beton', 0xa39f93); b.carp(s * (gen / 2 + 0.4), 1.5, 0, 0.8, 3.2, 0.8); }
    K.kutu(gen + 1.6, 0.7, 0.3, 0, 4.3, 0, 'saten', 0x3d472f); for (const s of [-1, 1]) K.cubuk([s * (gen / 2 + 0.4), 3.2, 0], [s * (gen / 2 + 0.4), 4.6, 0], 0.08, 'metal', 0x4b504a); for (const r of [0, PI]) { K.it(0, 4.3, 0, r); b.tabela(K, 0, 0, 0.12, gen + 1.2, 0.62, tabela, { zemin: '#2f3a28', yazi: '#f1e8c8', kenar: '#c9b86a', ...yazi }); K.cek(); }
    const kx = gen / 2 + 2.6; K.kutu(2.2, 2.4, 2.2, kx, 1.15, 0.6, 'siva', 0xd8d0b8, { dip: 0.8 }); K.kutu(2.6, 0.14, 2.6, kx, 2.42, 0.6, 'beton', 0x9f9a8c); for (const [px, pz, r] of [[kx, 1.72, 0], [kx - 1.12, 0.6, -PI / 2]]) K.yaprak(1.3, 0.9, px, 1.6, pz, 'parlak', 0x5f7c86, { ry: r }); K.kutu(0.9, 2.0, 0.05, kx, 1.02, -0.51, 'saten', 0x4b553b); b.carp(kx, 1.2, 0.6, 2.2, 2.5, 2.2);
    K.kutu(0.36, 1.05, 0.36, gen / 2 - 0.3, 0.5, 1.0, 'saten', 0xc22a1e); K.it(gen / 2 - 0.3, 1.0, 1.0, 0, 0, -1.25); for (let i = 0; i < 8; i++) K.kutu(gen / 8.6, 0.12, 0.09, -0.4 - i * gen / 8.6, 0, 0, 'saten', i % 2 ? 0xf0ece0 : 0xc22a1e); K.cek(); b.carp(gen / 2 - 0.3, 0.5, 1.0, 0.36, 1.05, 0.36);
    b.isik(0, 3.8, 1, { guc: 22, menzil: 18, dis: true, renk: 0xffe2b0 }); K.kutu(1.2, 0.05, 0.2, 0, 3.9, 0, 'isik', 0xfff0cf);
  }, { aci, ad: 'nizamiye' });
}

/** Gözetleme kulesi (çıkılmaz). */
export function kuleDik(S, x, z, aci = 0) {
  donatim(S, x, z, (b, K) => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([s * 1.3, -0.4, q * 1.3], [s * 0.95, 5.2, q * 0.95], 0.1, 'metal', 0x59604c, { s: 7 }); for (let i = 0; i < 3; i++) for (let q = 0; q < 4; q++) { K.it(0, 0, 0, q * PI / 2); K.cubuk([-1.22, 0.3 + i * 1.65, 1.22], [1.1, 1.95 + i * 1.65, 1.05], 0.035, 'metal', 0x59604c, { s: 5 }); K.cek(); }
    K.kutu(2.7, 0.16, 2.7, 0, 5.25, 0, 'tahta', 0x7a6a4c); for (let q = 0; q < 4; q++) { K.it(0, 5.3, 0, q * PI / 2); K.kutu(2.6, 1.05, 0.08, 0, 0.55, 1.28, 'boyaSac', 0x5f6650); K.cek(); } for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([s * 1.22, 5.3, q * 1.22], [s * 1.22, 7.5, q * 1.22], 0.05, 'metal', 0x59604c, { s: 6 }); K.kutu(3.2, 0.1, 3.2, 0, 7.55, 0, 'boyaSac', 0x4c5341);
    K.torna([[0.05, 0], [0.24, 0.12], [0.26, 0.42], [0.2, 0.5]], 0, 6.6, 1.35, 'saten', 0x3a3d38, { rx: PI / 2, s: 16 }); K.silindir(0.22, 0.22, 0.02, 0, 6.6, 1.86, 'isik', 0xfff2d2, { rx: PI / 2, s: 16 }); for (let y = 0.2; y < 5.2; y += 0.34) K.kutu(0.44, 0.03, 0.03, 0, y, -1.32 + y * 0.055, 'metal', 0x8b918a); b.carp(0, 2.4, 0, 2.6, 4.8, 2.6); b.isik(0, 6.4, 2.4, { guc: 26, menzil: 26, dis: true });
  }, { aci, ad: 'gozkule', yik: [3.2, 3.2, 240] });
}

/** Yüksek aydınlatma direği. */
export function projektor(S, x, z, h = 9, aci = 0) {
  donatim(S, x, z, (b, K) => { K.kutu(0.7, 0.5, 0.7, 0, 0.1, 0, 'beton', 0xa39f93); K.cubuk([0, 0, 0], [0, h, 0], 0.12, 'metal', 0x8f9490, { r2: 0.07, s: 10 }); K.kutu(1.7, 0.1, 0.3, 0, h, 0.1, 'metal', 0x6d736f); for (let i = 0; i < 3; i++) { K.kutu(0.42, 0.34, 0.2, -0.56 + i * 0.56, h + 0.2, 0.22, 'saten', 0x3a3d3f, { rx: 0.7 }); K.kutu(0.34, 0.26, 0.02, -0.56 + i * 0.56, h + 0.13, 0.33, 'isik', 0xfff2d2, { rx: 0.7 }); } b.carp(0, 2, 0, 0.3, 4, 0.3); b.isik(0, h - 0.6, 1.6, { guc: 34, menzil: 30, dis: true, renk: 0xfff0d2 }); }, { aci, ad: 'projektor' });
}

/** Toprak set: rampaları birbirinden ayırır. */
export function toprakSet(S, x, z, uzun, aci = 0, h = 2.2) {
  donatim(S, x, z, (b, K) => { K.profil([[-2.3, -0.5], [2.3, -0.5], [0.7, h], [-0.7, h]], uzun, 0, 0, 0, 'duz', 0x7a7050); K.profil([[-2.34, -0.5], [-0.4, -0.5], [-0.72, h * 0.98]], uzun - 1.2, 0, 0.02, 0, 'yaprak', 0x5f6a3c); b.carp(0, h * 0.42, 0, 2.6, h * 0.95, uzun); (S.siperler ??= []).push({ konum: b.dunya(2, 0, 0), yuksek: 1.6 }, { konum: b.dunya(-2, 0, 0), yuksek: 1.6 }); }, { aci, ad: 'set' });
}

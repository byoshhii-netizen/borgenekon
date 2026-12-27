/* ============================================================
   Dokuntu.js — YERDE KALAN KÜÇÜK ŞEYLER

   Boş kovan ve izmarit hiç silinmez. Durmuş her parça sekiz
   bayttır (yer 2 cm, yön, tür) ve 16 metrelik hücresinde bekler.
   Çizilen yalnız çevredeki hücrelerdir: yirmi metreden ötedeki
   kovan zaten bir pikselin altındadır. Yüz bin kovan da olsa kare
   başına yük aynıdır; kayda da girer.
   ============================================================ */
import * as THREE from 'three';

const H = 16, UZAK = 26, EN = 2600, OLC = 50, KAYIT = 6000, an = (x, z) => (Math.floor(x / H) + 512) * 1024 + Math.floor(z / H) + 512;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), Q2 = new THREE.Quaternion();

export class Dokuntu {
  constructor(sahne) { this.sahne = sahne; this.tur = []; this.ad = new Map(); this.hucre = new Map(); this.kx = 1e9; this.kirli = false; this.toplam = 0; }
  /** yat: parçayı yere yatıran dönüş (yön bunun üstüne eklenir) */
  turEkle(ad, geo, mal, { yat = null, pay = 0, olcek = null } = {}) {
    if (this.ad.has(ad)) return this.ad.get(ad); const n = new THREE.InstancedMesh(geo, mal, EN); n.count = 0; n.frustumCulled = false; n.castShadow = false; n.receiveShadow = true; n.name = 'dokuntu-' + ad; n.raycast = () => {}; n.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.sahne.add(n);
    const no = this.tur.push({ ad, n, yat: yat ? new THREE.Quaternion().setFromEuler(yat) : null, pay, olcek }) - 1; this.ad.set(ad, no); return no;
  }
  ekle(no, x, y, z, yon) {
    const k = an(x, z); let c = this.hucre.get(k); if (!c) this.hucre.set(k, c = { n: 0, d: new Int16Array(64) }); if ((c.n + 1) * 4 > c.d.length) { const e = new Int16Array(c.d.length * 2); e.set(c.d); c.d = e; } const i = c.n++ * 4; c.d[i] = Math.round(x * OLC); c.d[i + 1] = Math.round((y + this.tur[no].pay) * OLC * 2); c.d[i + 2] = Math.round(z * OLC / 2); c.d[i + 3] = (no << 8) | (Math.round(((yon % 6.2832 + 6.2832) % 6.2832) / 6.2832 * 255) & 255);
    this.toplam++; this.kirli = true;
  }
  guncelle(kam) {
    const kx = Math.floor(kam.x / 4), kz = Math.floor(kam.z / 4); if (!this.kirli && kx === this.kx && kz === this.kz) return; this.kx = kx; this.kz = kz; this.kirli = false; for (const t of this.tur) t.s = 0; if (!this.toplam) { for (const t of this.tur) t.n.count = 0; return; }
    const x0 = Math.floor((kam.x - UZAK) / H), x1 = Math.floor((kam.x + UZAK) / H), z0 = Math.floor((kam.z - UZAK) / H), z1 = Math.floor((kam.z + UZAK) / H);
    for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const c = this.hucre.get((a + 512) * 1024 + b + 512); if (!c) continue; /* yeniler önce: sınır dolarsa en eskiler görünmez olur, silinmez */ for (let i = c.n - 1; i >= 0; i--) { const j = i * 4, v = c.d[j + 3], t = this.tur[(v >> 8) & 127]; if (!t || t.s >= EN) continue; P.set(c.d[j] / OLC, c.d[j + 1] / OLC / 2, c.d[j + 2] / OLC * 2); if ((P.x - kam.x) ** 2 + (P.z - kam.z) ** 2 > UZAK * UZAK) continue; Q.setFromAxisAngle(Y, (v & 255) / 255 * 6.2832); if (t.yat) Q.multiply(Q2.copy(t.yat)); t.n.setMatrixAt(t.s++, M.compose(P, Q, t.olcek ?? O)); } }
    for (const t of this.tur) { t.n.count = t.s; if (t.s) t.n.instanceMatrix.needsUpdate = true; }
  }
  temizle() { this.hucre.clear(); this.toplam = 0; this.kirli = true; }
  durumuVer() { if (!this.toplam) return null; const n = Math.min(KAYIT, this.toplam), D = new Int16Array(n * 4); let k = 0; for (const c of [...this.hucre.values()].reverse()) { const a = Math.min(c.n, n - k); if (a <= 0) break; D.set(c.d.subarray((c.n - a) * 4, c.n * 4), k * 4); k += a; } const b = new Uint8Array(D.buffer, 0, k * 8); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return { t: this.tur.map((q) => q.ad), d: btoa(s) }; }
  durumuYukle(k) { this.temizle(); if (!k?.d) return; try { const s = atob(k.d), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const D = new Int16Array(b.buffer); for (let i = 0; i + 3 < D.length; i += 4) { const no = this.ad.get(k.t[(D[i + 3] >> 8) & 127]); if (no === undefined) continue; const x = D[i] / OLC, z = D[i + 2] / OLC * 2; this.ekle(no, x, D[i + 1] / OLC / 2 - this.tur[no].pay, z, (D[i + 3] & 255) / 255 * 6.2832); } } catch (e) { this.temizle(); } }
}

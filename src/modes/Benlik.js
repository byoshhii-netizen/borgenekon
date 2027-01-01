/* ============================================================
   BORGENEKON — Benlik.js · ARAÇTA KENDİ KARAKTERİN

   Araca, helikoptere bindiğinde koltukta gerçekten sen oturursun:
   dışarıdan bakınca bütün gövden, içeriden aşağı bakınca bacağın,
   üniforman görünür. Çevrimiçinde kendi kurduğun karakter, normal
   oyunda Genelkurmay Başkanı oturur.
   ============================================================ */
import * as THREE from 'three';
import { Karakter } from '../cevrimici/Karakterler.js';
import { oturaklar } from '../entities/Koltuklar.js';
import { SILAH_NO } from '../cevrimici/Veri.mjs';
import { gozlukKur } from '../weapons/Gozluk.js';
import { oyun } from '../core/GameState.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Genelkurmay Başkanı: kır saçlı, kısa sakallı, sert yüzlü. */
export const BASKAN = { id: -3, ad: 'Genelkurmay', soyad: 'Başkanı', ulke: 'korhartu', rutbe: 10, gor: { kadin: false, ten: 1, goz: 1, sacRenk: 6, sac: 1, kil: 3, yuz: 4, boy: 1.045, ses: 0.84, ust: 0, alt: 0, kiyafet: 'gunluk', baslik: 'yok', aks: [] } };

let MAL = null; const mal = () => (MAL ??= { ku: new THREE.MeshStandardMaterial({ color: 0x3d4730, roughness: 0.86, side: THREE.DoubleSide }), si: new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.22, metalness: 0.15, side: THREE.DoubleSide }), al: new THREE.MeshStandardMaterial({ color: 0xd2a63c, roughness: 0.32, metalness: 0.9 }), kz: new THREE.MeshStandardMaterial({ color: 0x8a1616, roughness: 0.75 }), ca: new THREE.MeshStandardMaterial({ color: 0x07090a, roughness: 0.06, metalness: 0.6 }), be: new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.42 }) });
const ek = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const n = new THREE.Mesh(geo, m); n.position.set(x, y, z); n.rotation.set(rx, ry, rz); n.scale.set(sx, sy, sz); n.castShadow = false; g.add(n); return n; };
const boru = (P, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => V(...p))), n, r, 6);
/** Başa takılanlar: sırma siperli kasket, damla gözlük. Merkez ağız hizası. */
function basTak() {
  const M = mal(), g = new THREE.Group();
  /* kasket: bant, tabla, siper, sırma defne, kordon, kokart */ const k = new THREE.Group(); k.position.set(0, 0.106, -0.005); k.rotation.x = -0.09; g.add(k); const ZX = 0.985, ZZ = 1.20; /* saç bandın içinde kalır */
  ek(k, new THREE.CylinderGeometry(0.107, 0.105, 0.046, 40, 1, true), M.kz, 0, 0.022, 0, 0, 0, 0, ZX, 1, ZZ); ek(k, new THREE.TorusGeometry(0.1065, 0.0022, 6, 40), M.ku, 0, 0.001, 0, PI / 2, 0, 0, ZX, ZZ, 1); ek(k, new THREE.TorusGeometry(0.108, 0.0020, 6, 40), M.al, 0, 0.044, 0, PI / 2, 0, 0, ZX, ZZ, 1);
  const T = ek(k, new THREE.LatheGeometry([[0.105, 0], [0.122, 0.010], [0.141, 0.024], [0.150, 0.034], [0.151, 0.041], [0.144, 0.049], [0.115, 0.058], [0.06, 0.064], [0.001, 0.066]].map(([r, y]) => new THREE.Vector2(r, y)), 44), M.ku, 0, 0.044, 0.002, -0.10, 0, 0, ZX, 1, ZZ * 0.98); T.geometry.computeVertexNormals(); ek(k, new THREE.TorusGeometry(0.1505, 0.0016, 5, 48), M.kz, 0, 0.082, 0.002, PI / 2 - 0.10, 0, 0, ZX, ZZ * 0.98, 1);
  /* siper: bandın önünden çıkan, yanlara doğru daralan kavis */ const sp = (u, t) => { const a = u * 1.12, c = Math.cos(u * PI / 2), r = 0.106 + t * 0.060 * Math.pow(Math.max(0, c), 0.42); return [Math.sin(a) * r * ZX, 0.004 - t * 0.034 * c - 0.010 * u * u, Math.cos(a) * r * ZZ]; }, P = [], I = [], nu = 26, nt = 5; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nt; j++) P.push(...sp(i / nu * 2 - 1, j / nt)); for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) { const q = i * (nt + 1) + j, w = q + nt + 1; I.push(q, q + 1, w, q + 1, w + 1, w); } const S = new THREE.BufferGeometry(); S.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); S.setIndex(I); S.computeVertexNormals(); ek(k, S, M.si);
  ek(k, boru(Array.from({ length: 19 }, (_, i) => sp(i / 9 - 1, 1)), 0.0022, 40), M.al); for (let i = -6; i <= 6; i++) for (const e of [0, 1]) { const u = i / 7.4, q = sp(u, e ? 0.74 : 0.50); ek(k, new THREE.SphereGeometry(0.0068, 8, 6), M.al, q[0], q[1] + 0.0016, q[2], 0.42, u * 1.12, (e ? 0.6 : -0.6) * (i < 0 ? -1 : 1), 1.35, 0.32, 0.62); }
  ek(k, boru(Array.from({ length: 13 }, (_, i) => { const a = (i / 6 - 1) * 1.16; return [Math.sin(a) * 0.110 * ZX, 0.011 - Math.cos(a) * 0.004, Math.cos(a) * 0.110 * ZZ]; }), 0.0036, 30), M.al); for (const s of [-1, 1]) ek(k, new THREE.SphereGeometry(0.0075, 10, 8), M.al, s * 0.101 * ZX, 0.012, 0.050);
  for (const a of [0, PI / 4]) ek(k, new THREE.BoxGeometry(0.027, 0.027, 0.006), M.al, 0, 0.062, 0.137, -0.52, 0, a); ek(k, new THREE.SphereGeometry(0.0085, 12, 8), M.kz, 0, 0.063, 0.140); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) ek(k, new THREE.SphereGeometry(0.0062, 8, 6), M.al, s * (0.020 + i * 0.0052), 0.046 + i * 0.0075, 0.1295 + i * 0.0012, -0.4, 0, s * (1.0 - i * 0.15), 1.3, 0.55, 0.45);
  /* güneş gözlüğü: Alt çarkından takılır, çıkarılır */ g.add(gozlukKur()); return g;
}
/** Göğse takılanlar: sırma kordon, şerit rozetler, yaka işareti, kayış. Gövde uzayı (yer 0). */
const T0 = new THREE.Vector3();
function gogusTak() {
  const M = mal(), g = new THREE.Group(); g.name = 'baskan-gogus'; const R = [0x9a1f1f, 0xd8d2bd, 0x1f4a7a, 0x2f6a3a, 0xc79a2e, 0x4a2a6a, 0x9a1f1f, 0x1f4a7a, 0xd8d2bd]; for (let i = 0; i < 9; i++) ek(g, new THREE.BoxGeometry(0.027, 0.0085, 0.004), new THREE.MeshStandardMaterial({ color: R[i], roughness: 0.8 }), 0.052 + (i % 3) * 0.029, 1.392 - ((i / 3) | 0) * 0.0105, 0.136 - (i % 3) * 0.006, -0.14, 0.22, 0);
  /* sağ omuzdan göğse inen iki kat kordon */ for (const [d, r] of [[0, 0.0052], [0.018, 0.0045], [0.034, 0.0038]]) ek(g, boru([[-0.148, 1.505, 0.012], [-0.150, 1.44 - d, 0.098], [-0.118, 1.345 - d * 1.4, 0.139], [-0.060, 1.352 - d, 0.146], [-0.018, 1.418, 0.128]], r, 30), M.al); for (const q of [0, 1]) ek(g, new THREE.CylinderGeometry(0.0045, 0.0028, 0.034, 8), M.al, -0.022 - q * 0.013, 1.396, 0.137, 0.12);
  for (const s of [-1, 1]) { ek(g, new THREE.BoxGeometry(0.024, 0.046, 0.004), M.kz, s * 0.046, 1.492, 0.086, -0.52, s * 0.42, s * -0.28); ek(g, new THREE.CylinderGeometry(0.0062, 0.0062, 0.003, 5), M.al, s * 0.046, 1.494, 0.0895, PI / 2 - 0.52, 0, s * 0.42); }
  ek(g, new THREE.CylinderGeometry(0.0215, 0.0215, 0.005, 8), M.al, 0.086, 1.352, 0.134, PI / 2 - 0.12, 0, -0.2); return g;
}

/** Kasketi, gözlüğü, nişanları takar: araçta, selamda, şınavda, bağdaşta hep aynı Genelkurmay Başkanı. */
export function baskanTak(k) { k.k.kafaGrup.add(basTak()); k.k.govde.add(gogusTak()); k.gozluk = k.k.kafaGrup.getObjectByName('gozluk'); gozlukBak(k); }
/** Yüzdeki gözlük kayıttaki seçime uyar. */
export function gozlukBak(k) { if (k?.gozluk) k.gozluk.visible = oyun.kunye.gozluk !== false; }

export class Benlik {
  constructor(cephe) { this.c = cephe; this.k = null; this.im = ''; this.son = 0; }
  get kimlik() { const o = this.c.online; return o?.acik && o.sen ? { ...o.sen, id: -3 } : BASKAN; }
  _kur() {
    const q = this.kimlik, im = q.ulke + q.rutbe + JSON.stringify(q.gor); if (this.k && this.im === im) return this.k; this.birak(); this.im = im; const k = this.k = new Karakter(this.c.dunya, { ...q, olu: false }); k.sabit = true; if (q === BASKAN) baskanTak(k); return k;
  }
  /** Koltuğa oturtur. y: { a, rol, no }; ic: göz karakterin içinde (baş ve kollar çizilmez). Her kare çağrılır. */
  otur(dt, y, ic = false, { silah = true, kol = true, yan = 0 } = {}) {
    const k = this._kur(); gozlukBak(k); const c = this.c, s = silah ? SILAH_NO.indexOf(c.tecizhat?.aktif?.anahtar) : 0; if (k.s !== s) k._silahTak(s); if (!this._y || this._y.a !== y.a || this._y.rol !== y.rol || this._y.no !== y.no) this._y = { ...y }; k.otur(this._y); k.k.aracNo = y.no ?? k.k.aracNo; k.guncelle(dt, 0, c, c.zaman ?? 0); this.son = performance.now();
    /* birinci şahısta baş, gerekirse kollar yok sayılır */ const m = ic ? 0.0001 : 1, K = k.k.kafaGrup; this._ky ??= K.position.clone(); K.scale.setScalar(m); K.position.copy(this._ky); if (ic) { K.position.y -= 0.36; K.position.z -= 0.10; } for (const q of ['sag', 'sol']) k.k.kollar?.[q]?.omuz.scale.setScalar(ic && !kol ? 0.0001 : 1); if (k.k.silahTasiyici && ic) k.k.silahTasiyici.visible = false; if (k.omuz) k.omuz.visible = !ic; k.k.beden.visible = !ic || !(yan > 0.95); for (const n of k.k.govde.children) if (n.name === 'baskan-gogus') n.visible = !ic; if (ic && y.rol === 'arka' && !kol) { /* göz göğsün içine girmesin */ const g = k.k.kok; g.position.add(T0.set(0, -0.17, -0.10).applyQuaternion(g.quaternion)); g.updateMatrixWorld(true); } return k;
  }
  /** Kara aracında: şoför ya da yan koltuk. İçeriden bakarken gövde ve bacak görünür, eller direksiyonun kendi elleridir. */
  aracta(dt) {
    const f = this.c.filo, a = f?.binili; if (!a || a.ters || a.yok || !a.T.surucu || a.T.tur === 'tank') return; const o = this.c.online, b = o?.acik ? o._benY : null, L = oturaklar(a.T, a.tip), on = L.findIndex((q) => q.tur === 'on'), sur = b?.a === a ? b.rol === 'surucu' : f.rol === 'surucu', no = sur ? -1 : b?.a === a ? Karakter.koltukNo(a, b.no) : on; if (!sur && no < 0) return; this.otur(dt, { a, rol: sur ? 'surucu' : 'arka', no }, f.kamTip === 'ic', { silah: !sur, kol: f.kamTip !== 'ic', yan: f.kamTip === 'ic' && Math.abs(Math.atan2(Math.sin(this.c.oyuncu.bakis.yaw + PI - a.yaw), Math.cos(this.c.oyuncu.bakis.yaw + PI - a.yaw))) > 1.45 ? 1 : 0 }); /* göz omuzların üstünde kalsın: gövde içeriden bakarken biraz aşağıdadır */ if (f.kamTip === 'ic' && a.T.otur && this.k) { const g = this.k.k.kok, d = Math.min(0, a.T.goz[1] - (a.T.otur.kal + 0.80)); g.position.add(T0.set(0, Math.max(-0.26, d), -0.05).applyQuaternion(g.quaternion)); g.updateMatrixWorld(true); }
  }
  guncelle(dt) { this.aracta(dt); if (this.k && performance.now() - this.son > 250) this.birak(); }
  birak() { if (!this.k) return; this._ky = null; this.k.yikim(); this.k = null; this._y = null; }
}

/* ============================================================
   Ortme.js — ARKADA KALANI ÇİZMEMEK (occlusion culling)

   Kameranın bakış hunisi dışında kalanı three.js zaten çizmez.
   Burada bir de binanın, tepenin, duvarın ARKASINDA kalanlar
   elenir: dünyadaki duran ağlar 11 metrelik öbeklere ayrılır, her
   karede bir avuç öbeğin görünmez kutusu ekran kartına sorulur:
   "bu kutunun tek bir pikseli bile görünüyor mu?" Cevap iki kez
   üst üste hayırsa öbeğin tamamı çizimden düşer; kutu görünür
   görünmez geri gelir. Cevap beklenmez, sonraki karelerde okunur.

   Görünürlüğe (visible) dokunulmaz, katman değiştirilir: gölge,
   güvenlik kamerası, mermi ışını nesneyi yine görür.
   ============================================================ */
import * as THREE from 'three';
import { MOBIL } from './Donanim.js';

/** Katmanlar: 0 çizilen, 1 başüstü yazıları, 3 birkaç piksellik parça, 4 arkada kalan. */
export const KAT = { UFAK: 3, ARKA: 4 };
export const HEPSI = 1 | 2 | (1 << KAT.UFAK) | (1 << KAT.ARKA);
/** Düğümün katmanı iki ayrı elemenin ortak sonucudur. */
export const katmanYaz = (n) => { n.layers.mask = n._arka ? 1 << KAT.ARKA : n._ufakGizli ? 1 << KAT.UFAK : 1; };

const KARO = 11, SORU = MOBIL ? 14 : 26;

export class Ortme {
  constructor(motor) { this.m = motor; this.O = []; this.i = 0; this.acik = true; this.say = 0; this.kap = new THREE.Group(); this.kap.name = 'ortme'; motor.sahne.add(this.kap); this.hav = []; this._h = new THREE.Frustum(); this._M = new THREE.Matrix4(); }
  /** Dünya kurulunca bir kez: duran ağlar öbeklenir. */
  kur(kok) {
    const H = new Map(), K = new THREE.Box3(); kok.updateMatrixWorld(true);
    kok.traverse((n) => { if (!n.isMesh || n.isInstancedMesh || n.isSkinnedMesh || !n._dur || !n.geometry?.attributes.position || n.frustumCulled === false) return; /* araç yerinden gider, öbeğe girmez */ for (let q = n.parent; q; q = q.parent) if (q.name === 'arac') return; if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); K.copy(n.geometry.boundingBox).applyMatrix4(n.matrixWorld); if (!Number.isFinite(K.min.x) || K.isEmpty()) return; const gx = K.max.x - K.min.x, gz = K.max.z - K.min.z; if (gx > 70 || gz > 70) return;
      /* iri ağ (bina kabuğu) kendi başına sorulur, ufaklar öbek öbek; içeridekiler dışarıdakilere karışmaz */ const iri = Math.max(gx, gz, K.max.y - K.min.y) > 13, an = iri ? n.uuid : Math.round((K.min.x + K.max.x) / 2 / KARO) + ',' + Math.round((K.min.z + K.max.z) / 2 / KARO) + (K.max.y - K.min.y < 3.4 ? 'a' : 'y'); let o = H.get(an); if (!o) H.set(an, o = { K: new THREE.Box3(), L: [], sifir: 0, gizli: false, bekle: false }); o.K.union(K); o.L.push(n); });
    this.O = [...H.values()].filter((o) => o.L.length > 2 || o.L.reduce((t, n) => t + (n.geometry.index?.count ?? n.geometry.attributes.position.count) / 3, 0) > 700); for (const o of this.O) { o.K.expandByScalar(0.35); o.m = o.K.getCenter(new THREE.Vector3()); o.b = o.K.getSize(new THREE.Vector3()); o.r = o.b.length() / 2; }
    const g = new THREE.BoxGeometry(1, 1, 1), mal = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false }), gl = this.m.render.getContext();
    for (let i = 0; i < SORU; i++) { const q = new THREE.Mesh(g, mal), s = { q, soru: gl.createQuery(), o: null, bekliyor: false }; q.visible = false; q.renderOrder = 2000; q.raycast = () => {}; q.matrixAutoUpdate = false; q.onBeforeRender = () => { gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, s.soru); }; q.onAfterRender = () => { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); s.bekliyor = true; }; this.kap.add(q); this.hav.push(s); }
  }
  _goster(o) { if (!o.gizli) return; o.gizli = false; for (const n of o.L) { n._arka = false; katmanYaz(n); } }
  _gizle(o) { if (o.gizli) return; o.gizli = true; for (const n of o.L) { n._arka = true; katmanYaz(n); } }
  /** Ana çizimden sonra kutular kalkar: televizyon, harita ve güvenlik kamerası onları çizmez. */
  bitir() { for (const s of this.hav) s.q.visible = false; }
  hepsiniGoster() { for (const o of this.O) { this._goster(o); o.sifir = 0; } }
  /** Dünya çizilmeden hemen önce: dünkü cevaplar okunur, yeni sorular dizilir. */
  guncelle(kam) {
    if (!this.O.length) return; const gl = this.m.render.getContext(), p = kam.position;
    if (!this.acik) { if (this.say) { this.hepsiniGoster(); this.say = 0; } for (const s of this.hav) s.q.visible = false; return; }
    /* kamera sıçradıysa (ışınlanma, güvenlik kamerası) eski cevaplar geçersizdir */
    const sic = this._p && this._p.distanceToSquared(p) > 36; (this._p ??= new THREE.Vector3()).copy(p); if (sic) this.hepsiniGoster();
    for (const s of this.hav) { if (!s.bekliyor) { s.q.visible = false; if (s.o) { s.o.bekle = false; s.o = null; } continue; } if (!gl.getQueryParameter(s.soru, gl.QUERY_RESULT_AVAILABLE)) { s.q.visible = false; continue; } const v = gl.getQueryParameter(s.soru, gl.QUERY_RESULT), o = s.o; s.bekliyor = false; s.o = null; s.q.visible = false; if (!o) continue; o.bekle = false; if (sic) continue; if (v) { o.sifir = 0; this._goster(o); } else if (++o.sifir >= 2) this._gizle(o); }
    this._h.setFromProjectionMatrix(this._M.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse)); const T = this.O.length; let h = 0;
    const sor = (o) => { while (h < this.hav.length && this.hav[h].bekliyor) h++; const s = this.hav[h]; if (!s) return false; h++; s.o = o; o.bekle = true; s.q.visible = true; s.q.matrix.makeScale(o.b.x, o.b.y, o.b.z).setPosition(o.m); s.q.matrixWorldNeedsUpdate = true; return true; };
    const uygun = (o) => { if (o.bekle) return false; const dx = Math.max(o.K.min.x - p.x, p.x - o.K.max.x, 0), dy = Math.max(o.K.min.y - p.y, p.y - o.K.max.y, 0), dz = Math.max(o.K.min.z - p.z, p.z - o.K.max.z, 0); if (dx * dx + dy * dy + dz * dz < 4) { this._goster(o); o.sifir = 0; return false; } if (!this._h.intersectsBox(o.K)) { if (o.gizli) { this._goster(o); o.sifir = 1; } return false; } return true; };
    /* önce gizliler (geri gelmeleri gecikmesin), sonra sırayla görünenler */
    let n = 0; for (const o of this.O) if (o.gizli) { n++; if (h < SORU * 0.6 && ((this.say2 = (this.say2 ?? 0) + 1) & 1 || n < 10) && uygun(o)) sor(o); }
    for (let k = 0; k < Math.min(T, 60) && h < SORU; k++) { this.i = (this.i + 1) % T; const o = this.O[this.i]; if (!o.gizli && uygun(o)) sor(o); } this.say = n;
  }
}

/* ============================================================
   Golge.js — ÖNBELLEKLİ GÜNEŞ GÖLGESİ

   Eskiden bütün binalar, ağaçlar ve askerler üç karede bir
   gölge haritasına YENİDEN çiziliyordu. Kare süresi 8-8-16-8-8-16
   diye atıyor, ortalama kare hızı yüksek görünse de oyun
   "takıla takıla" akıyordu. Asker gölgeleri de saniyede 20 kez
   sıçrıyordu.

   Artık:
     · DURAN her şey bir kez, parça parça (kare başına birkaç
       ağ) arka haritaya çizilir; bitince ön haritayla yer
       değiştirir. Oyuncu uzaklaştığında, güneş kaydığında ya da
       bir kapı oynadığında yenisi hazırlanır.
     · HAREKET eden (asker, düşman, araç) her karede, duran
       haritanın kopyası üstüne çizilir: gölge akıcıdır.
     · Duran harita 4096 pikseldir; her karede baştan kopyalamak
       ekran kartını yorardı. Yalnız kıpırdayanların değdiği
       dikdörtgenler geri alınır (bkz. _kirliler).
     · Yakın haritanın ötesi için bütün köyü ve kasabayı örten
       ikinci, geniş bir harita vardır: 60 metre ötedeki bina da
       gölge düşürür.
   Yük karelere eşit dağıldığı için kare süresi düzdür.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from './Settings.js';
import { HEPSI } from './Ortme.js';

const AZ_YUKSEKLIK = 0.2;      // güneşin gölge için en alçak eğimi

/** three.js gölge yolunun dolaşabildiği, sahneye bağlı olmayan kap. */
const kap = () => ({ visible: true, layers: new THREE.Layers(), children: [], isMesh: false, isLine: false, isPoints: false });

export class GolgeOnbellek {
  constructor(motor) {
    this.m = motor; this.R = motor.render; this.S = this.R.shadowMap; this.L = motor.gunes;
    this.asil = this.S.render;
    this.hareketli = new Set();            // her karede çizilen kökler
    this.kirli = true; this.boy = 0;
    this.duranKap = kap(); this.hareketKap = kap(); this.uzakKap = kap();
    this.is = null; this.uzakIs = null;
    this.on = null; this._liste = []; this._uzakListe = [];
    this._yon = new THREE.Vector3(-0.5, 0.72, 0.42).normalize(); this._v = new THREE.Vector3(); this._u = new THREE.Vector3(); this._w = new THREE.Vector3();
    /* ikinci güneş: gücü yok, yalnız geniş haritayı taşır */
    this.U = new THREE.DirectionalLight(0x000000, 1); this.U.name = 'uzak-golge';
    this.U.castShadow = true; const UB = this.UB = ayarlar.sade ? 1024 : 2048; this.U.shadow.mapSize.set(UB, UB); this.U.shadow.bias = -0.0012; this.U.shadow.normalBias = 0.35;
    const c = this.U.shadow.camera; c.left = c.bottom = -235; c.right = c.top = 235; c.near = 1; c.far = 900; c.updateProjectionMatrix();
    motor.sahne.add(this.U, this.U.target);
    this.S.autoUpdate = false;
    this.S.render = (isiklar, sahne, kamera) => { if (sahne === motor.sahne && this.S.enabled && !this.atla) this._kare(sahne, kamera); };
  }

  /** Kapı açılınca, yapı yıkılınca: duran harita yenilensin. */
  tazele() { this.kirli = true; }
  yon(v) { this._istenen = (this._istenen ?? new THREE.Vector3()).copy(v); if (this._istenen.y < AZ_YUKSEKLIK) this._istenen.y = AZ_YUKSEKLIK; this._istenen.normalize(); }

  _rt() { const r = new THREE.WebGLRenderTarget(this.boy, this.boy, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.R.initRenderTarget(r); return r; }
  _boyut() {
    const b = this.L.shadow.mapSize.x;
    if (b === this.boy) return;
    for (const r of [this.A, this.B, this.son]) r?.dispose();
    this.boy = b; this.A = this._rt(); this.B = this._rt(); this.son = this._rt();
    this.on = null; this.is = null; this.kirli = true;
  }

  /* gölge veren duran ağlar; hareketli köklere girilmez */
  _topla(sahne) {
    const L = [], gez = (n) => {
      if (!n.visible || this.hareketli.has(n)) return;
      if (n.isMesh && n.castShadow) L.push(n);
      for (const c of n.children) gez(c);
    };
    gez(sahne); return L;
  }

  /** Işığı verilen merkeze oturtur; kenarlar titremesin diye merkez
      gölge pikselinin katlarına yuvarlanır. */
  _poz(isik, merkez, yon, uzak, yari, boy) {
    const kd = isik.shadow.camera, t = (yari * 2) / boy;
    this._u.set(0, 1, 0); this._v.crossVectors(this._u, yon).normalize(); this._w.crossVectors(yon, this._v).normalize();
    const a = Math.round(merkez.dot(this._v) / t) * t - merkez.dot(this._v), b = Math.round(merkez.dot(this._w) / t) * t - merkez.dot(this._w);
    const m = merkez.clone().addScaledVector(this._v, a).addScaledVector(this._w, b);
    return { m, y: yon.clone(), d: uzak, k: kd };
  }
  _uygula(isik, p) {
    isik.target.position.copy(p.m); isik.position.copy(p.m).addScaledVector(p.y, p.d);
    isik.target.updateMatrixWorld(); isik.updateMatrixWorld();
  }

  _ciz(isik, hedef, kok, kamera, temizle) {
    const R = this.R, eski = R.clear; isik.shadow.map = hedef;
    R.clear = temizle; this.S.needsUpdate = true; const kat = kamera.layers.mask; kamera.layers.mask = HEPSI;
    try { this.asil.call(this.S, [isik], kok, kamera); } finally { kamera.layers.mask = kat; R.clear = eski; this.S.needsUpdate = false; }
  }
  /** alanlar: geri alınacak dikdörtgenler [x0, y0, x1, y1]; null ise bütün harita. */
  _kopyala(nereden, alanlar = null) {
    const gl = this.R.getContext(), st = this.R.state, P = this.R.properties, b = this.boy, M = gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT;
    st.setScissorTest(false);
    st.bindFramebuffer(gl.READ_FRAMEBUFFER, P.get(nereden).__webglFramebuffer);
    st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.get(this.son).__webglFramebuffer);
    if (!alanlar) gl.blitFramebuffer(0, 0, b, b, 0, 0, b, b, M, gl.NEAREST); else for (const [c, d, e, f] of alanlar) gl.blitFramebuffer(c, d, e, f, c, d, e, f, M, gl.NEAREST);
    st.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    st.bindFramebuffer(gl.FRAMEBUFFER, P.get(this.son).__webglFramebuffer);
  }
  /** Kıpırdayan köklerin haritada kapladığı dikdörtgenler. */
  _kirliler(C) {
    const A = [], b = this.boy, E = this.L.shadow.matrix, v = this._v; let top = 0;
    for (const k of C) {
      let r = k.userData.golgeR; if (r === undefined) { const K = new THREE.Box3(); k.updateWorldMatrix(true, true); k.traverse((n) => { if (n.isMesh && n.castShadow && n.geometry) { if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); const q = n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld); if (Number.isFinite(q.min.x)) K.union(q); } }); const e = k.matrixWorld.elements; r = K.isEmpty() ? 1.6 : Math.max(1.5, Math.hypot(Math.max(K.max.x - e[12], e[12] - K.min.x), Math.max(K.max.y - e[13], e[13] - K.min.y), Math.max(K.max.z - e[14], e[14] - K.min.z)) + 0.8); k.userData.golgeR = r; }
      const e = k.matrixWorld.elements; v.set(e[12], e[13], e[14]).applyMatrix4(E); const w = r / (this.on.yari * 2) * b + 6, x = v.x * b, y = v.y * b, x0 = Math.max(0, Math.floor(x - w)), y0 = Math.max(0, Math.floor(y - w)), x1 = Math.min(b, Math.ceil(x + w)), y1 = Math.min(b, Math.ceil(y + w)); if (x1 <= x0 || y1 <= y0) continue; A.push([x0, y0, x1, y1]); top += (x1 - x0) * (y1 - y0);
    }
    A.genis = top > b * b * 0.55; return A;
  }

  _parca(is, isik, hedef, kapi, kamera, bittiMi) {
    this._uygula(isik, is.poz);
    let u = 0; const L = is.L, bas = is.i, C = kapi.children; C.length = 0;
    while (is.i < L.length && u < is.kota) { const g = L[is.i++].geometry; u += (g?.index?.count ?? g?.attributes.position?.count ?? 0) / 3 + 1500; C.push(is.sar[is.i - 1]); }
    const ilk = bas === 0; this._ciz(isik, hedef, kapi, kamera, ilk ? this.R.clear : () => {});
    return is.i >= L.length;
  }
  /* Ağın çocukları ayrıca listede; iki kez çizilmesin diye ağ, çocuksuz
     bir vekille gezdirilir. */
  _sar(L) {
    return L.map((n) => n.children.length ? (n._golgeVekil ??= Object.create(n, { children: { value: [] } })) : n);
  }

  _kare(sahne, kamera) {
    this._boyut();
    const M = this.m, mer = M._golgeMerkez ?? kamera.position, yari = M._golgeMesafesi * 0.5, dz = M._golgeMesafesi * 1.3;
    const yon = this._istenen ?? this._yon;
    /* --- yakın, duran --- */
    const o = this.on, son = this.is?.poz ?? o?.poz;
    if (!this.is && (!o || this.kirli || o.yari !== yari || Math.hypot(o.poz0.x - mer.x, o.poz0.z - mer.z) > yari * 0.24 || Math.abs(o.poz0.y - mer.y) > 9 || o.poz.y.dot(yon) < 0.99994)) {
      this.kirli = false; const L = this._topla(sahne);
      this.is = { L, sar: this._sar(L), i: 0, yari, poz0: mer.clone(),
        /* saat atladı ya da uzağa ışınlanıldı: eski gölge yanlış yerde, tek karede yenilenir */
        kota: o && o.poz.y.dot(yon) > 0.985 && Math.hypot(o.poz0.x - mer.x, o.poz0.z - mer.z) < yari ? 90000 : Infinity, poz: this._poz(this.L, mer, yon, dz, yari, this.boy) };
    }
    if (this.is) {
      const arka = o?.h === this.A ? this.B : this.A;
      if (this._parca(this.is, this.L, arka, this.duranKap, kamera)) { this.on = { h: arka, poz: this.is.poz, poz0: this.is.poz0, yari: this.is.yari }; this.is = null; }
    }
    /* --- uzak, duran: güneş iki derece kayınca --- */
    const uz = this.uzakPoz;
    if (!this.uzakIs && !this.is && (!uz || uz.y.dot(yon) < 0.9995 || this.uzakKirli)) {
      this.uzakKirli = false; const L = this._topla(sahne);
      this.Uh ??= [0, 1].map(() => { const r = new THREE.WebGLRenderTarget(this.UB, this.UB, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.R.initRenderTarget(r); return r; });
      this.uzakIs = { L, sar: this._sar(L), i: 0, kota: uz && uz.y.dot(yon) > 0.985 ? 90000 : Infinity, no: this.uzakNo === 0 ? 1 : 0, poz: this._poz(this.U, new THREE.Vector3(0, 0, 105), yon, 430, 235, this.UB) };
    }
    if (this.uzakIs) {
      const h = this.Uh[this.uzakIs.no];
      if (this._parca(this.uzakIs, this.U, h, this.uzakKap, kamera)) { this.uzakPoz = this.uzakIs.poz; this.uzakNo = this.uzakIs.no; this.uzakIs = null; }
    }
    if (this.uzakPoz) { this._uygula(this.U, this.uzakPoz); this.U.shadow.map = this.Uh[this.uzakNo]; this.U.shadow.updateMatrices(this.U); }
    /* --- hareketliler: her karede --- */
    /* sade görüntüde kıpırdayanların gölgesi iki karede bir, yalnız yakında */
    this._uygula(this.L, this.on.poz); this.say = (this.say ?? 0) + 1;
    if (ayarlar.sade && (this.say & 1) && this.sonNo === this.on && !this.akici) { this.L.shadow.map = this.son; this.L.shadow.updateMatrices(this.L); return; }
    this.sonNo = this.on;
    const C = this.hareketKap.children; C.length = 0;
    const r2 = (ayarlar.sade ? Math.min(yari, 24) : yari + 6) ** 2;
    for (const k of this.hareketli) { if (!k.visible || !k.parent) continue; const e = k.matrixWorld.elements, dx = e[12] - mer.x, dzz = e[14] - mer.z; if (dx * dx + dzz * dzz < r2) C.push(k); }
    this.L.shadow.updateMatrices(this.L); const yeni = this._kirliler(C), eski = this._eskiAlan;
    this._ciz(this.L, this.son, this.hareketKap, kamera, () => this._kopyala(this.on.h, this._eskiOn === this.on && eski && !eski.genis ? eski : null));
    this._eskiOn = this.on; this._eskiAlan = yeni;
  }
}

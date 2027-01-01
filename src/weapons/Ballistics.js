/* ============================================================
   BORGENEKON — balistik ve isabet efektleri
   Işın atışı (hitscan), mermi izi, isabet parçacıkları,
   mermi delikleri, kan sıçraması, namlu alevi.
   ============================================================ */

import { NamluAlevi } from './NamluAlevi.js';
import * as THREE from 'three';
import { ayarlar } from '../core/Settings.js';
import { ses } from '../core/Audio.js';
import { varliklar } from '../core/Assets.js';
import { rastgele, isaretliRastgele, kistir, Havuz } from '../core/Utils.js';

const EN_FAZLA_IZ = 48;
const EN_FAZLA_DELIK = 90;
const EN_FAZLA_PARCACIK = 420;

/* ---- mermi geçirgenliği ----
   Tüfek mermisinin delebildiği kalınlık (m), malzeme katmanına göre
   (YapiMalzeme sırası). Silahın gücüyle çarpılır: tabanca tahtada
   kalır, keskin nişancı tuğlayı geçer. */
const DELER = { 0: 0.13, 1: 0.13, 2: 0.06, 3: 0.08, 4: 0.34, 5: 0.10, 6: 0.09, 7: 0.07, 8: 0.05, 9: 0.13, 10: 0.38, 11: 1.0, 12: 0.34, 13: 0.10, 14: 1.0 };
const GUC = { tabanca: 0.5, taarruz: 1, makineli: 1.15, keskin: 2.1, nisanci: 1.6, pompali: 0.32, hafif: 0.6 };
/** Silahın delme gücü. */
export const delmeGucu = (t) => { if (!t) return 1; const s = t.sinif ?? ''; let g = 1; for (const k in GUC) if (s.includes(k)) { g = GUC[k]; break; } return g * (1 + (t.zirhDelme ?? 0)); };

const _yon = new THREE.Vector3(), _ileri = new THREE.Vector3(0, 0, -1);

export class Balistik {
  constructor(motor, dunya) {
    this.motor = motor;
    this.dunya = dunya;
    this.isin = new THREE.Raycaster(); this.isin.layers.enableAll();
    this.isin.far = 900;

    this.kok = new THREE.Group();
    this.kok.name = 'balistik';
    motor.sahne.add(this.kok);

    this._izKur();
    this._delikKur();
    this._parcacikKur();
    this._alevKur();

    this.gecici = {
      v1: new THREE.Vector3(), v2: new THREE.Vector3(), v3: new THREE.Vector3(),
      q: new THREE.Quaternion(), m: new THREE.Matrix4(), e: new THREE.Euler(),
      o: new THREE.Vector3(1, 1, 1)
    };
  }

  /* ---------------- mermi izleri ---------------- */
  _izKur() {
    const geo = new THREE.CylinderGeometry(0.012, 0.004, 1, 5, 1, true);
    geo.translate(0, 0.5, 0);
    geo.rotateX(Math.PI / 2);     // +Z yönünde uzasın
    this.izMalzeme = new THREE.MeshBasicMaterial({
      color: 0xffd98a, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    this.izOrnek = new THREE.InstancedMesh(geo, this.izMalzeme, EN_FAZLA_IZ);
    this.izOrnek.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.izOrnek.frustumCulled = false;
    this.izOrnek.count = 0;
    this.kok.add(this.izOrnek);
    this.izler = [];
  }

  /* ---------------- mermi delikleri ---------------- */
  _delikKur() {
    const geo = new THREE.PlaneGeometry(1, 1);
    this.delikMalzeme = new THREE.MeshBasicMaterial({
      map: varliklar.mermiDeligi(), transparent: true,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
      opacity: 1
    });
    this.delikOrnek = new THREE.InstancedMesh(geo, this.delikMalzeme, EN_FAZLA_DELIK);
    this.delikOrnek.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.delikOrnek.frustumCulled = false;
    this.delikOrnek.renderOrder = 3;
    this.kok.add(this.delikOrnek);
    this.delikSayac = 0;
    this.delikler = new Array(EN_FAZLA_DELIK).fill(null);
    const gizli = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < EN_FAZLA_DELIK; i++) this.delikOrnek.setMatrixAt(i, gizli);
  }

  /* ---------------- parçacıklar (toz, kıvılcım, kan) ---------------- */
  _parcacikKur() {
    this.parcacikGeo = new THREE.BufferGeometry();
    const konum = new Float32Array(EN_FAZLA_PARCACIK * 3);
    const renk = new Float32Array(EN_FAZLA_PARCACIK * 3);
    const boyut = new Float32Array(EN_FAZLA_PARCACIK);
    this.parcacikGeo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    this.parcacikGeo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
    this.parcacikGeo.setAttribute('size', new THREE.BufferAttribute(boyut, 1));

    this.parcacikMalzeme = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: { uDoku: { value: varliklar.dumanSprite() }, uOlcek: { value: 400 }, uIsik: this._isikU = { value: new THREE.Color(1, 1, 1) } },
      vertexShader: /* glsl */`
        attribute float size;
        varying vec3 vRenk;
        uniform float uOlcek; uniform vec3 uIsik;
        void main(){
          /* kıvılcım kendi ışır; toprak, kan, kül ortam ışığı kadar görünür */ vRenk = max(color.r, max(color.g, color.b)) > 1.05 ? color : color * uIsik;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * uOlcek / max(-mv.z, 0.001);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vRenk;
        uniform sampler2D uDoku;
        void main(){
          vec4 d = texture2D(uDoku, gl_PointCoord);
          if (d.a < 0.02) discard;
          gl_FragColor = vec4(vRenk, d.a);
        }`,
      vertexColors: true
    });

    this.parcaciklar = new THREE.Points(this.parcacikGeo, this.parcacikMalzeme);
    this.parcaciklar.frustumCulled = false;
    this.kok.add(this.parcaciklar);

    this.parcacikDurum = [];
    for (let i = 0; i < EN_FAZLA_PARCACIK; i++) {
      this.parcacikDurum.push({ canli: false, konum: new THREE.Vector3(), hiz: new THREE.Vector3(), omur: 0, sure: 1, boyut: 1, renk: new THREE.Color(), yercekimi: 1, surukleme: 1 });
    }
    this.parcacikSayac = 0;
  }

  /* ---------------- namlu alevi ---------------- */
  _alevKur() {
    this.alev = new NamluAlevi(this.motor.silahSahnesi, this.kok);

    this.alevIsigi = this.motor.parlamaIsiklari?.[0] ?? new THREE.PointLight();
    this.alevIsigi.color.setHex(0xffe0bd);
    this.alevIsigi.distance = 22; this.alevIsigi.decay = 2.2; this.alevIsigi.intensity = 0;
    this._alevSure = 0;
  }

  /* ============================================================
     ATEŞ
     ============================================================ */

  /**
   * Hitscan atış.
   * @param {Vector3} baslangic kamera/namlu konumu
   * @param {Vector3} yon normalize yön
   * @param {Object} secenek {menzil, dusmanlar, silah, atici}
   * @returns {Object|null} isabet bilgisi
   */
  atesEt(baslangic, yon, o = {}) {
    let v = this._tekIsin(baslangic, yon, o), g = o.guc ?? 1, k = 1, yol = 0, bas = baslangic; const menzil = o.menzil ?? 600;
    for (let i = 0; i < 4 && v?.tur === 'dunya' && !v.hava && v.nesne; i++) {
      const D = this._deldi(v, yon, g); if (!D) break; yol += v.mesafe + D.k; k *= D.kalan; g *= D.kalan; if (k < 0.12 || yol > menzil) break; if (!o.sessiz && v.mesafe + yol < 260) { this.isabetEfekti(v.nokta, v.normal, v.yuzey); this.isabetEfekti(D.cikis, yon, v.yuzey); }
      bas = D.cikis.clone().addScaledVector(yon, 0.012); const s = this._tekIsin(bas, yon, { ...o, menzil: menzil - yol }); if (!s) { v = null; break; } v = s; v.mesafe += yol; v.carpan = k;
    }
    return v;
  }
  /** Mermi bu yüzeyi geçer mi? @returns {{k, kalan, cikis}|null} */
  _deldi(v, yon, guc) {
    const n = v.nesne; if (/arazi|zemin|kaya|su-|siginak-tepesi/.test(n.name || '')) return null; const c = n.geometry?.attributes.color, m = Array.isArray(n.material) ? n.material[0] : n.material; let kat = (m?.metalness ?? 0) > 0.5 ? 13 : 0, par = 0; if (c?.itemSize === 4 && v.kose !== undefined) { const b = Math.round(c.getW(v.kose) * 255); kat = b & 15; par = b >> 4; }
    let T = DELER[kat] ?? 0.1; if (par === 2 && kat === 0) T = 0.045;      /* çelik profil */ T *= guc; const R = this._tersI ??= new THREE.Raycaster(); R.layers.enableAll(); R.ray.origin.copy(v.nokta).addScaledVector(yon, T + 0.004); R.ray.direction.copy(yon).negate(); R.near = 0; R.far = T; const h = R.intersectObjects(this.dunya.isinHedefleri, false)[0]; if (!h) return null;
    const k = Math.max(0.005, T - h.distance); return { k, kalan: 1 - 0.1 - 0.72 * (k / T), cikis: h.point.clone() };
  }
  /** Siperin arkasındaki noktaya ulaşan merminin kalan gücü (0: geçmez). */
  deler(a, b, guc = 1) {
    const y = b.clone().sub(a), u = y.length(); y.divideScalar(u || 1); let k = 1, p = a, kalan = u; for (let i = 0; i < 4; i++) { this.isin.set(p, y); this.isin.far = kalan; const h = this.isin.intersectObjects(this.dunya.isinHedefleri, false)[0]; if (!h) return k; const D = this._deldi({ nesne: h.object, kose: h.face?.a, nokta: h.point }, y, guc); if (!D) return 0; k *= D.kalan; guc *= D.kalan; kalan -= h.distance + D.k; if (k < 0.12) return 0; if (kalan <= 0) return k; p = D.cikis.addScaledVector(y, 0.012); } return 0;
  }
  _tekIsin(baslangic, yon, { menzil = 600, dusmanlar = [], silah = null } = {}) {
    this.isin.set(baslangic, yon);
    this.isin.far = menzil;

    let enYakin = null;

    // --- düşmanlar ---
    for (const d of dusmanlar) {
      if (!d.canli) continue;
      const vurus = d.isinKesisimi(this.isin, baslangic);
      if (vurus && (!enYakin || vurus.mesafe < enYakin.mesafe)) {
        enYakin = { tur: 'dusman', ...vurus, dusman: d };
      }
    }

    // --- düşman olmayanlar: mermi taraf seçmez (modes/Canlar.js) ---
    for (const d of this.canlilar?.(baslangic, yon, menzil) ?? []) { const vurus = d.isinKesisimi(this.isin, baslangic); if (vurus && (!enYakin || vurus.mesafe < enYakin.mesafe)) enYakin = { tur: 'dusman', ...vurus, dusman: d, canli: true }; }

    // --- dünya ---
    const hedefler = this.isin.intersectObjects(this.dunya.isinHedefleri, false);
    if (hedefler.length) {
      const h = hedefler[0];
      if (!enYakin || h.distance < enYakin.mesafe) {
        enYakin = {
          tur: 'dunya',
          nokta: h.point.clone(),
          normal: h.face
            ? h.face.normal.clone().transformDirection(h.object.matrixWorld)
            : new THREE.Vector3(0, 1, 0),
          mesafe: h.distance, nesne: h.object, kose: h.face?.a,
          yuzey: h.object.userData.yuzey ?? this._yuzeyTahmin(h.object)
        };
      }
    }

    /* --- uçan araçlar --- */
    for (const a of this.havaAraclari?.() ?? []) {
      if (!a.havada || !a.canli) continue; const v = a.p.clone().sub(baslangic), t = v.dot(yon); if (t < 0 || t > (enYakin?.mesafe ?? menzil) + 2 || v.addScaledVector(yon, -t).length() > 9) continue;
      const h = this.isin.intersectObject(a.nesne, true).find((q) => q.object.isMesh && !q.object.material.transparent); if (h && (!enYakin || h.distance < enYakin.mesafe + 0.03)) enYakin = { tur: 'dunya', hava: a, nokta: h.point.clone(), normal: yon.clone().negate(), mesafe: h.distance, yuzey: 'metal' };
    }

    /* ---- bastırma ----
       Isabet etmeyen mermiler de iş görür: yakınından geçen
       mermi askeri siperine çeker. Eskiden böyle bir tepki
       yoktu, bu yüzden hem düşman hem dost asker ateş altında
       hiçbir şey olmamış gibi dümdüz yürüyordu. */
    const menzilSon = enYakin ? enYakin.mesafe : menzil;
    for (const d of dusmanlar) {
      if (!d.canli || !d.bastirmaUygula) continue;
      if (enYakin?.dusman === d) continue;
      const yakinlik = this._isinaUzaklik(baslangic, yon, menzilSon, d.konum);
      if (yakinlik < 0 || yakinlik > 2.6) continue;
      d.bastirmaUygula(1 - yakinlik / 2.6, baslangic);
    }

    return enYakin;
  }

  /** Işın parçasının bir noktaya en kısa uzaklığı (-1: arkada). */
  _isinaUzaklik(baslangic, yon, uzunluk, nokta) {
    const px = nokta.x - baslangic.x;
    const py = (nokta.y + 0.9) - baslangic.y;
    const pz = nokta.z - baslangic.z;
    const t = px * yon.x + py * yon.y + pz * yon.z;
    if (t < 0 || t > uzunluk) return -1;
    const dx = px - yon.x * t, dy = py - yon.y * t, dz = pz - yon.z * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  _yuzeyTahmin(nesne) {
    const ad = (nesne.name || '').toLowerCase();
    if (ad.includes('arazi')) return 'toprak';
    const mal = Array.isArray(nesne.material) ? nesne.material[0] : nesne.material;
    const m = mal?.metalness ?? 0;
    if (m > 0.5) return 'metal';
    if (ad.startsWith('kapi') || ad.startsWith('siginak-kanat')) return ad.includes('siginak') ? 'metal' : 'beton';
    if ((mal?.roughness ?? 1) > 0.9) return 'beton';
    return 'beton';
  }

  /* ---------------- görsel efektler ---------------- */

  izEkle(baslangic, bitis, yogunluk = 1) {
    if (!ayarlar.al('izBirakma')) return;
    const uzunluk = baslangic.distanceTo(bitis);
    if (uzunluk < 0.4) return;
    /* başkasının namlusu: ucunda bir anlık parlama */ const kam = this.motor.kamera?.position; if (kam) { const u = kam.distanceToSquared(baslangic); if (u > 2.2 && u < 40000) this.alev.dunya(baslangic, _yon.copy(bitis).sub(baslangic).multiplyScalar(1 / uzunluk), yogunluk); }
    this.izler.push({
      baslangic: baslangic.clone(), bitis: bitis.clone(),
      omur: 0, sure: kistir(0.04 + uzunluk * 0.0012, 0.05, 0.14)
    });
    if (this.izler.length > EN_FAZLA_IZ) this.izler.shift();
  }

  delikEkle(nokta, normal, olcek = 1) {
    if (!ayarlar.al('isabetIzleri')) return;
    const i = this.delikSayac % EN_FAZLA_DELIK;
    this.delikSayac++;
    const g = this.gecici;
    g.v1.copy(nokta).addScaledVector(normal, 0.012);
    // normal yönüne baksın
    const hedefQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    const donus = new THREE.Quaternion().setFromAxisAngle(normal, rastgele(0, Math.PI * 2));
    hedefQ.premultiply(donus);
    const s = rastgele(0.12, 0.2) * olcek;
    g.m.compose(g.v1, hedefQ, new THREE.Vector3(s, s, s));
    this.delikOrnek.setMatrixAt(i, g.m);
    this.delikOrnek.instanceMatrix.needsUpdate = true;
    this.delikler[i] = true;
  }

  parcacikEkle({ konum, hiz, renk, boyut = 0.1, sure = 0.7, yercekimi = 1, surukleme = 2.2, saydam = 1 }) {
    const yogunluk = ayarlar.al('parcacikYogunluk') ?? ayarlar.al('parcacikYogunlugu') ?? 1;
    if (yogunluk <= 0) return;
    /* ışıksız ve havada asılı kalan şey dumandır, tozdur: nokta değil, kıvrılan tutam */
    if (this.patlama && yercekimi < 0.35 && Math.max(renk.r, renk.g, renk.b) <= 1.05) {
      if (boyut < 0.5) this.patlama.ince.ekle({ konum, hiz, renk, boyut, sure, yercekimi, surukleme });
      else this.patlama.bulut(konum, hiz, renk, boyut, sure, yercekimi, surukleme);
      return;
    }
    const i = this.parcacikSayac % EN_FAZLA_PARCACIK;
    this.parcacikSayac++;
    const p = this.parcacikDurum[i];
    p.canli = true;
    p.konum.copy(konum);
    p.hiz.copy(hiz);
    p.renk.copy(renk);
    p.boyut = boyut;
    p.omur = 0;
    p.sure = sure;
    p.yercekimi = yercekimi;
    p.surukleme = surukleme;
  }

  /** Yüzey isabeti: toz/kıvılcım + delik + ses. */
  isabetEfekti(nokta, normal, yuzey = 'toprak') {
    const yogunluk = ayarlar.al('parcacikYogunlugu') ?? 1;
    const adet = Math.round(
      (yuzey === 'metal' ? 9 : 7) * yogunluk
    );
    const renkler = {
      toprak: new THREE.Color(0x8c7b5e),
      beton: new THREE.Color(0xa8a49a),
      metal: new THREE.Color(0xffc46a),
      et: new THREE.Color(0x9c1408)
    };
    const temelRenk = renkler[yuzey] ?? renkler.toprak;

    for (let i = 0; i < adet; i++) {
      const h = normal.clone()
        .multiplyScalar(rastgele(1.4, 4.2))
        .add(new THREE.Vector3(isaretliRastgele(2.2), rastgele(0.4, 2.4), isaretliRastgele(2.2)));
      const r = temelRenk.clone();
      if (yuzey === 'metal') r.offsetHSL(rastgele(-0.03, 0.03), 0.2, rastgele(0, 0.35));
      else r.offsetHSL(0, 0, rastgele(-0.12, 0.12));
      this.parcacikEkle({
        konum: nokta, hiz: h, renk: r,
        boyut: rastgele(0.025, 0.075),
        sure: rastgele(0.35, 0.8),
        yercekimi: 1, surukleme: 2.6
      });
    }
    // toz bulutu
    if (yuzey !== 'metal') {
      for (let i = 0; i < Math.round(3 * yogunluk); i++) {
        this.parcacikEkle({
          konum: nokta,
          hiz: normal.clone().multiplyScalar(rastgele(0.5, 1.4))
            .add(new THREE.Vector3(isaretliRastgele(0.5), rastgele(0.4, 1.2), isaretliRastgele(0.5))),
          renk: temelRenk.clone().offsetHSL(0, -0.2, 0.18),
          boyut: rastgele(0.2, 0.45), sure: rastgele(0.6, 1.3),
          yercekimi: -0.12, surukleme: 1.3
        });
      }
    }

    if (yuzey !== 'et') this.delikEkle(nokta, normal);
    ses.isabet(yuzey, nokta);

    /* Kapalı sığınak kapısı mermi yer; canı bitince parçalanır. */
    const kapiSonuc = this.dunya?.yapilar?.kapiVur?.(nokta, this._sonHasar ?? 28);
    if (kapiSonuc?.parcalandi) {
      this.dunya._carpisanlariTazele?.();
      this.olaylar?.kapiParcalandi?.(kapiSonuc.kapi);
    }
  }

  /** Kan sıçraması. */
  kanEfekti(nokta, yon) {
    if (!ayarlar.al('kanEfekti')) return;
    const yogunluk = ayarlar.al('parcacikYogunlugu') ?? 1;
    const adet = Math.round(14 * yogunluk);
    const kan = new THREE.Color(0xa01008);
    for (let i = 0; i < adet; i++) {
      this.parcacikEkle({
        konum: nokta,
        hiz: yon.clone().multiplyScalar(rastgele(1.5, 5.5))
          .add(new THREE.Vector3(isaretliRastgele(2.4), rastgele(0.2, 2.6), isaretliRastgele(2.4))),
        renk: kan.clone().offsetHSL(0, 0, rastgele(-0.08, 0.1)),
        boyut: rastgele(0.03, 0.09), sure: rastgele(0.4, 0.9),
        yercekimi: 1.4, surukleme: 2.2
      });
    }
    // sis halinde kan bulutu
    for (let i = 0; i < Math.round(4 * yogunluk); i++) {
      this.parcacikEkle({
        konum: nokta,
        hiz: yon.clone().multiplyScalar(rastgele(0.4, 1.4))
          .add(new THREE.Vector3(isaretliRastgele(0.7), rastgele(0.1, 0.8), isaretliRastgele(0.7))),
        renk: new THREE.Color(0x7e0604),
        boyut: rastgele(0.18, 0.34), sure: rastgele(0.35, 0.65),
        yercekimi: 0.2, surukleme: 1.6
      });
    }
    ses.isabet('et', nokta);
  }

  /** Namlu alevi — silah sahnesinde, namlu ucunda. */
  namluAlevi(yerelKonum, buyukluk = 1, dunyaKonumu = null, yon = null) {
    const yogunluk = ayarlar.al('parcacikYogunlugu') ?? 1;
    if (buyukluk <= 0.02) return;
    this.alev.at(yerelKonum, yon ?? _ileri, buyukluk); this._alevSure = 0.055;

    if (dunyaKonumu) {
      this.alevIsigi.position.copy(dunyaKonumu);
      /* menüdeki ateş aynı ışığı kullanıyor: rengi her atışta yeniden yazılır */ this.alevIsigi.color.setHex(0xffe0bd); this.alevIsigi.distance = 22; this.alevIsigi.decay = 2.2; this.alevIsigi.intensity = 11 * buyukluk;
    }

    // namlu dumanı
    if (dunyaKonumu && yogunluk > 0.2) {
      for (let i = 0; i < Math.round(2 * yogunluk); i++) {
        this.parcacikEkle({
          konum: dunyaKonumu,
          hiz: new THREE.Vector3(isaretliRastgele(0.5), rastgele(0.3, 1.1), isaretliRastgele(0.5)),
          renk: new THREE.Color(0x8d8a84),
          boyut: rastgele(0.08, 0.2), sure: rastgele(0.4, 0.9),
          yercekimi: -0.25, surukleme: 1.1
        });
      }
    }
  }

  /* ---------------- güncelleme ---------------- */
  guncelle(dt) {
    const g = this.gecici;

    // izler
    let n = 0;
    for (let i = this.izler.length - 1; i >= 0; i--) {
      const iz = this.izler[i];
      iz.omur += dt;
      if (iz.omur >= iz.sure) { this.izler.splice(i, 1); continue; }
    }
    for (const iz of this.izler) {
      if (n >= EN_FAZLA_IZ) break;
      const t = iz.omur / iz.sure;
      g.v1.copy(iz.baslangic).lerp(iz.bitis, t * 0.35);
      g.v2.copy(iz.bitis);
      const uzunluk = g.v1.distanceTo(g.v2) * (1 - t * 0.6);
      g.v3.copy(g.v2).sub(g.v1).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), g.v3);
      const kalinlik = 1 - t * 0.5;
      g.m.compose(g.v1, q, new THREE.Vector3(kalinlik, kalinlik, uzunluk));
      this.izOrnek.setMatrixAt(n++, g.m);
    }
    this.izOrnek.count = n;
    if (n > 0) this.izOrnek.instanceMatrix.needsUpdate = true;
    this.izMalzeme.opacity = 0.8;

    // namlu alevi sönümü
    this.alev.guncelle(dt, this.isikOrani ?? 1);
    if (this._alevSure > 0) { this._alevSure -= dt; this.alevIsigi.intensity *= Math.pow(0.0001, dt); if (this._alevSure <= 0) this.alevIsigi.intensity = 0; }

    // parçacıklar
    const konumAttr = this.parcacikGeo.attributes.position;
    const renkAttr = this.parcacikGeo.attributes.color;
    const boyutAttr = this.parcacikGeo.attributes.size;
    let canliVar = false; this._sira = (this._sira ?? 0) + 1;
    for (let i = 0; i < EN_FAZLA_PARCACIK; i++) {
      const p = this.parcacikDurum[i];
      if (!p.canli) { boyutAttr.array[i] = 0; continue; }
      p.omur += dt;
      if (p.omur >= p.sure) {
        p.canli = false;
        boyutAttr.array[i] = 0;
        continue;
      }
      canliVar = true;
      p.hiz.y += -17.5 * p.yercekimi * dt;
      p.hiz.multiplyScalar(1 - Math.min(p.surukleme * dt, 0.9));
      p.konum.addScaledVector(p.hiz, dt);

      // zeminde dur
      if (p.omur <= dt * 1.01 || (i + this._sira & 3) === 0) p.zemin = this.dunya.yukseklik(p.konum.x, p.konum.z);   /* zemin dört karede bir sorulur */
      const zemin = p.zemin;
      if (p.konum.y < zemin + 0.01) {
        p.konum.y = zemin + 0.01;
        p.hiz.set(0, 0, 0);
      }

      const t = p.omur / p.sure;
      konumAttr.array[i * 3] = p.konum.x;
      konumAttr.array[i * 3 + 1] = p.konum.y;
      konumAttr.array[i * 3 + 2] = p.konum.z;
      renkAttr.array[i * 3] = p.renk.r;
      renkAttr.array[i * 3 + 1] = p.renk.g;
      renkAttr.array[i * 3 + 2] = p.renk.b;
      boyutAttr.array[i] = p.boyut * (1 - t * 0.35);
    }
    konumAttr.needsUpdate = true;
    renkAttr.needsUpdate = true;
    boyutAttr.needsUpdate = true;
    this.parcaciklar.visible = canliVar; if (canliVar && this.patlama) this._isikU.value.copy(this.patlama.u.uIsik.value);
  }

  temizle() {
    this.izler.length = 0;
    this.izOrnek.count = 0;
    for (const p of this.parcacikDurum) p.canli = false;
    const gizli = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < EN_FAZLA_DELIK; i++) this.delikOrnek.setMatrixAt(i, gizli);
    this.delikOrnek.instanceMatrix.needsUpdate = true;
    this.delikSayac = 0;
  }

  yikim() {
    this.motor.sahne.remove(this.kok);
    this.alev.yikim();
    this.motor.sahne.remove(this.alevIsigi);
    this.izOrnek.geometry.dispose(); this.izMalzeme.dispose();
    this.delikOrnek.geometry.dispose(); this.delikMalzeme.dispose();
    this.parcacikGeo.dispose(); this.parcacikMalzeme.dispose();
  }
}

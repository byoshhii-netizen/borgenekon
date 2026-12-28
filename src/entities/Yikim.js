/* ============================================================
   Yikim.js — YAPILARIN YIKILMASI

   Yapılar karo karo tek ağa gömülüdür; bir evi yıkmak için
   sahneden nesne silinemez. Bunun yerine o ağların ÜÇGEN
   LİSTESİNDE, evin kutusuna düşenler sıfırlanır (köşe verisi
   yerinde kalır, onarınca geri yazılır). Sökülen üçgenlerden
   ayrı bir ağ yapılır: bina kendi duvarlarıyla çöker, toza
   karışır, yerinde moloz kalır.

   Çizim çağrısı artmaz, ışın testi ve gölge aynı listeyi okur.
   Yıkılan yapı bir iki gün sonra, yanında kimse yokken onarılır.
   ============================================================ */
import * as THREE from 'three';
import { Ezme } from './Ezme.js';
import { Kurucu } from '../core/Kurucu.js';
import { KATMAN, yapiMalzemeleri } from '../world/YapiMalzeme.js';
import { yapiKaydi, icMekanlar, engelKutusu } from '../world/Mimar.js';
import { ses } from '../core/Audio.js';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
/** Yıkılabilen yapılar ve metrekare başına dayanımı. */
const DAYANIM = { yikik: 2, ev: 4.4, karakol: 5.5, ambar: 3.4, apartman: 6, belediye: 7, hangar: 1.6, kule: 9, panelblok: 4.6, volkev: 4, volkkisla: 2.4, karskev: 4, saray: 30 };
const AD = { yikik: 'Yıkık ev', ev: 'Ev', karakol: 'Karakol', ambar: 'Ambar', apartman: 'Apartman', belediye: 'Belediye', hangar: 'Hangar', kule: 'Kule', panelblok: 'Blok', volkev: 'Ev', volkkisla: 'Kışla', karskev: 'Ev', saray: 'Mareşallik', anit: 'Dikilitaş' };

/* Köşe sonuçları için ortak tampon: her sökmede yüz binlik dizi ayrılıp çöpe gitmez. S[i] === t ise D[i] bu sökmenindir. */
const TMP = { n: 0, t: 0, D: null, S: null, W: null };
export function damga(n) { if (n > TMP.n) { TMP.n = Math.ceil(n * 1.3); TMP.D = new Int8Array(TMP.n); TMP.S = new Uint32Array(TMP.n); TMP.W = new Float32Array(TMP.n * 3); TMP.t = 0; } TMP.t++; return TMP; }

export class Yikim {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.cokenler = []; this.sira = []; this.liste = yapiKaydi.filter((k) => DAYANIM[k.ad] || k.can || (k.ad === 'siperhangar' && k.z < -300)).map((k) => (k.ad === 'siperhangar' ? { ...k, can: 1500 } : k)).map((k, no) => { const can = k.can ?? 160 + k.g * k.d * DAYANIM[k.ad]; return { ...k, no, can, enCan: can, c: Math.cos(k.aci), s: Math.sin(k.aci), yikik: false }; });
  }
  /** Noktanın yapı tabanına yatay uzaklığı. */
  _u(b, x, z) { const dx = x - b.x, dz = z - b.z; return Math.hypot(Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.g / 2), Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.d / 2)); }
  _yer(x, z, pay) { let en = null, u = pay; for (const b of this.liste) { if (b.yikik) continue; const m = this._u(b, x, z); if (m < u) { u = m; en = b; } } return en; }

  /** Doğrudan isabet. */
  vur(p, hasar) { const b = this._yer(p.x, p.z, 1.4); if (b && p.y > b.y - 1.5) this._hasar(b, hasar, p); }
  /** Yakında patlama. */
  alan(p, R) { for (const b of this.liste) { if (b.yikik) continue; const u = this._u(b, p.x, p.z); if (u < R * 0.6 && p.y > b.y - 3 && p.y < b.y + 24) this._hasar(b, Math.max(R * 26, R * R * 4.4) * (1 - u / (R * 0.75)), p); } }
  _hasar(b, h, p) {
    /* mareşallik betonla kaplıdır: küçük patlama sıvasını döker, o kadar */ if (b.ad === 'saray' && h < 900) h *= 0.12;
    b.can -= h; const c = this.c; if (b.can <= 0) { /* bir patlamada beş bina: karede biri çöker, hepsi aynı kareye yığılmaz */ if (!b._sira && !b.yikik) { b._sira = true; this.sira.push([b, p.clone()]); } return; } const u = c.motor.kamera.position.distanceTo(p); if (u < 260) for (let i = 0; i < 4; i++) c.patlama.toz(p.x + isaretliRastgele(1.5), p.y + rastgele(0, 1.6), p.z + isaretliRastgele(1.5), rastgele(2, 4), 'beton', { sure: 2.2, hy: -0.2, t: 0.6 });
  }
  /** Tank gövdesiyle yüklenince. @returns {boolean} yol açıldı mı */
  tankCarpti(a, nx, nz) {
    const t = performance.now(); if (t - (a._yz ?? 0) < 350) return true; a._yz = t; const x = a.p.x - nx * (a.T.d * 0.5 + 0.8), z = a.p.z - nz * (a.T.d * 0.5 + 0.8), i = a.ileri, s = Math.sign(a.v), ox = a.p.x + i.x * s * 4.2, oz = a.p.z + i.z * s * 4.2; if (this._ince(ox, oz, a)) return true;
    const b = this._yer(ox, oz, 1.6) ?? this._yer(x, z, 1.2); if (!b) return false; ses.isabet?.('beton', a.p); this._hasar(b, 170, V(ox, a.p.y + 1, oz)); return true;
  }
  /** Çit, tel, bahçe duvarı: tankın önünde ezilir. */
  _ince(x, z, a) {
    let oldu = false; for (const k of this.D._izgara?.yakindakiler(x, z, 2.4) ?? []) { if (k.pasif || k.temel || k.kapi || k.tavan || !k.min) continue; const yx = k.yx ?? (k.max.x - k.min.x) / 2, yz = k.yz ?? (k.max.z - k.min.z) / 2, h = k.max.y - k.min.y; if (Math.min(yx, yz) > 0.32 || h > 3.3 || Math.max(yx, yz) > 13 || k.max.y < a.p.y + 0.3) continue; if (this.liste.some((b) => !b.yikik && this._u(b, k.mx ?? (k.min.x + k.max.x) / 2, k.mz ?? (k.min.z + k.max.z) / 2) < 0.6)) continue; const n = (a._ince = (a._ince ?? 0) + 1); void n; this._kutuEz(k, yx, yz); oldu = true; break; /* karede bir tane: kalanı sonraki adımda ezilir */ } return oldu;
  }
  _kutuEz(k, yx, yz) { const mx = k.mx ?? (k.min.x + k.max.x) / 2, mz = k.mz ?? (k.min.z + k.max.z) / 2, a = k.aciY ?? 0, b = { x: mx, z: mz, y: k.min.y, g: yx * 2, d: yz * 2, c: Math.cos(a), s: Math.sin(a), aci: a }; k.pasif = true; const P = this._sok(b, 0.4, 0.02, k.max.y - k.min.y + 0.9); (this.ezik ??= []).push({ k, P }); for (let i = 0; i < 3; i++) this.c.patlama.toz(mx + isaretliRastgele(yx), k.min.y + 0.4, mz + isaretliRastgele(yz), 2, 'beton', { t: 0.5 }); ses.isabet?.('metal', V(mx, k.min.y + 1, mz)); this.D.motor?.golge?.tazele(); }

  /* ---------------- üçgen sökme ---------------- */
  _aglar() {
    if (this._ag) return this._ag; const L = this._ag = [], D = this.D, kok = [D.yapilar, D.karakollar, D.tesisler, D.dekor, D.kasaba, D.havalimani, D.ulke, D.depo, D.sinir, ...(D.devlet ?? []), D.savunmaS, D.duvarUstu].map((s) => s?.nesne).filter(Boolean), ic = new Set(icMekanlar.liste.map((q) => q.ic));
    const gez = (n, d) => { if (ic.has(n) && !/donatim|dolgu|duvar-ustu/.test(n.parent?.name ?? '') || n.name === 'kapi') return; if (n.isMesh && !n.isInstancedMesh && !n.isSkinnedMesh && n.geometry.index) { n.updateWorldMatrix(true, false); const g = n.geometry; if (!g.boundingBox) g.computeBoundingBox(); L.push({ n, kutu: g.boundingBox.clone().applyMatrix4(n.matrixWorld) }); } for (const c of n.children) gez(c, d + 1); }; for (const k of kok) gez(k, 0); return L;
  }
  /** Kutuya düşen üçgenleri listeden çıkarır. Dönen: geri yazmak için kayıt. */
  _sok(b, pay, alt, ust, topla = null) {
    const r = Math.hypot(b.g, b.d) / 2 + pay, KY = [], M = new THREE.Matrix4().compose(V(b.x, b.y, b.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), b.aci), V(1, 1, 1)).invert(), T = new THREE.Matrix4(), yg = b.g / 2 + pay, yd = b.d / 2 + pay; b.tepe = 0;
    for (const { n, kutu } of this._aglar()) {
      if (kutu.max.x < b.x - r || kutu.min.x > b.x + r || kutu.max.z < b.z - r || kutu.min.z > b.z + r || kutu.max.y < b.y) continue; const g = n.geometry, P = g.attributes.position.array, I = g.index.array, e = T.multiplyMatrices(M, n.matrixWorld).elements, sil = [], is = g.attributes.position.itemSize; const N = g.attributes.position.count, { D, S, t } = damga(N);
      const icinde = (i) => { if (S[i] === t) return D[i]; S[i] = t; const o = i * is, x = P[o], y = P[o + 1], z = P[o + 2], X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; const yk = Y > 3 ? 0.7 : 0; if (X < -yg - yk || X > yg + yk || Z < -yd - yk || Z > yd + yk || Y > ust || Y < -1.2) return (D[i] = 0); if (Y > b.tepe) b.tepe = Y; return (D[i] = Y > alt ? 2 : 1); };
      for (let i = 0; i < I.length; i += 3) { const a = icinde(I[i]); if (!a) continue; const q = icinde(I[i + 1]), w = icinde(I[i + 2]); if (q && w && (a === 2 || q === 2 || w === 2)) sil.push(i, I[i], I[i + 1], I[i + 2]); }
      if (!sil.length) continue; topla?.(n, sil); for (let i = 0; i < sil.length; i += 4) I[sil[i]] = I[sil[i] + 1] = I[sil[i] + 2] = 0; g.index.needsUpdate = true; KY.push({ n, sil });
    } return KY;
  }
  _geriYaz(KY) { for (const { n, sil } of KY) { const I = n.geometry.index.array; for (let i = 0; i < sil.length; i += 4) { I[sil[i]] = sil[i + 1]; I[sil[i] + 1] = sil[i + 2]; I[sil[i] + 2] = sil[i + 3]; } n.geometry.index.needsUpdate = true; } }

  /* ---------------- yıkılış ---------------- */
  yik(b, p = null, { sessiz = false } = {}) {
    if (b.yikik) return; b.yikik = true; b.can = 0; if (!sessiz) this.yikildi?.(b); this.c.kule?.yikildi(b, true); const c = this.c, D = this.D, uzak = c.motor.kamera.position.distanceTo(V(b.x, b.y, b.z)), gor = !sessiz && uzak < 340, grup = gor ? new THREE.Group() : null, R = [0, 0, 0, 0];
    /* sökülen üçgenler: çöken gövde */
    b.kayit = this._sok(b, 1.15, 0.14, 60, (n, sil) => {
      const G = n.geometry, ren = G.attributes.color, KO = new Int32Array(G.attributes.position.count), say = [], ID = new Uint32Array(sil.length / 4 * 3); let z = 0; for (let i = 0; i < sil.length; i += 4) for (let q = 1; q < 4; q++) { const v = sil[i + q]; let k = KO[v] - 1; if (k < 0) { k = say.length; say.push(v); KO[v] = k + 1; } ID[z++] = k; if (ren && (i & 28) === 0 && /yuzey/.test(n.name)) { R[0] += ren.getX(v); R[1] += ren.getY(v); R[2] += ren.getZ(v); R[3]++; } }
      if (!grup) return; const g = new THREE.BufferGeometry(); for (const [ad, a] of Object.entries(G.attributes)) { const s = a.itemSize, H = new a.array.constructor(say.length * s), E = a.array; for (let k = 0; k < say.length; k++) { const v = say[k] * s; for (let q = 0; q < s; q++) H[k * s + q] = E[v + q]; } g.setAttribute(ad, new THREE.BufferAttribute(H, s, a.normalized)); } g.setIndex(new THREE.BufferAttribute(ID, 1)); const m = new THREE.Mesh(g, n.material); m.matrixAutoUpdate = false; m.matrix.copy(n.matrixWorld); m.frustumCulled = false; m.castShadow = false; m.raycast = () => {}; grup.add(m);
    });
    b.renk = R[3] ? [R[0] / R[3], R[1] / R[3], R[2] / R[3]] : [0.5, 0.46, 0.4]; b.ust = kistir(b.tepe, 2.4, 40);
    /* engeller, içeri, kapılar */
    b.kutular = D.carpisanlar.filter((k) => { if (k.pasif || !k.min) return false; const x = k.mx ?? (k.min.x + k.max.x) / 2, z = k.mz ?? (k.min.z + k.max.z) / 2; return this._u(b, x, z) < 0.5 && k.max.y > b.y + 0.12; }); for (const k of b.kutular) k.pasif = true; b.icler = icMekanlar.liste.filter((q) => this._u(b, q.konum.x, q.konum.z) < 0.2 && !/donatim|dolgu|duvar-ustu/.test(q.ic.parent?.name ?? '')); for (const q of b.icler) { q.ic.visible = false; icMekanlar.liste.splice(icMekanlar.liste.indexOf(q), 1); }
    b.kapilar = (D.kapilar.kapilar ?? D.kapilar.liste ?? []).filter((k) => this._u(b, k.konum.x, k.konum.z) < 1); for (const k of b.kapilar) { k.kok.visible = false; k.kutu.pasif = true; k.yikik = true; } b.odalar = this._odalar(b); for (const o of b.odalar) o.pasif = true;
    this._moloz(b); D.motor?.golge?.tazele(); D.zaman?.yagmur?.tazele(b.x, b.z, Math.hypot(b.g, b.d) / 2 + 2); if (D.motor?.golge) D.motor.golge.uzakKirli = true; if (!sessiz) this._ezilenler(b);
    if (!gor) return; D.kok.add(grup); const y0 = b.moloz.position.y; b.moloz.position.y -= 0.8; this.cokenler.push({ b, grup, t: 0, sure: 1.5 + b.ust * 0.09, egX: isaretliRastgele(0.16), egZ: isaretliRastgele(0.16), yon: p ? V(b.x - p.x, 0, b.z - p.z).normalize() : V(), y0 });
    ses.cokme(V(b.x, b.y + 2, b.z)); this._toz(b, 1); if (uzak < 90) c.oyuncu.sarsintiEkle(1.2 * (1 - uzak / 95));
  }
  _toz(b, k) { const P = this.c.patlama, n = Math.round(Math.min(26, 8 + b.g * b.d / 14) * k); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, x = Math.cos(a) * b.g * 0.55, z = Math.sin(a) * b.d * 0.55, X = b.x + x * b.c + z * b.s, Z = b.z - x * b.s + z * b.c, h = Math.random(); P.toz(X, b.y + h * b.ust * 0.6 - 0.2, Z, rastgele(4.5, 8) + b.ust * 0.25, 'beton', { sure: rastgele(3.4, 6), hx: Math.cos(a - b.aci) * rastgele(2, 6), hz: Math.sin(a - b.aci) * rastgele(2, 6), hy: rastgele(0.2, 1.4), t: 0.85 }); } }
  _odalar(b) { return [this.D.yapilar, this.D.karakollar, this.D.tesisler, this.D.kasaba, this.D.havalimani, this.D.ulke, this.D.dekor, ...(this.D.devlet ?? [])].flatMap((s) => s?.icZeminler ?? []).filter((o) => !o.acik && !o.pasif && o.y > b.y + 0.8 && this._u(b, o.x, o.z) < 0.4); }
  /** İçeride ya da dibinde kalanlar. */
  _ezilenler(b) { const c = this.c, ic = (k) => this._u(b, k.x, k.z) < 0.7 && k.y < b.y + b.ust + 2 && k.y > b.y - 1; for (const d of c.dalgalar.aktifDusmanlar) if (ic(d.konum)) { const r = d.hasarAl(rastgele(120, 420), 'govde', V(0, 1, 0), 'yikim'); if (r?.oldurdu) c.dalgalar.oldurmeKaydet(d); } for (const a of c.birlik?.askerler ?? []) if (a.canli && a.durumKodu === 'gorevde' && ic(a.konum)) { a._vuran?.(rastgele(60, 200), V(b.x, b.y + 2, b.z), 'patlama'); const q = this.D.yolAgi.acikYer?.(b.x + b.g, b.z + b.d, 14, true); if (q && a.canli) { a.konum.set(q.x, this.D.yukseklik(q.x, q.z), q.z); } } const o = c.oyuncu; if (!c.filo.binili && ic(o.konum)) { o.hasarAl(85, V(b.x, b.y + 2, b.z), 'gocuk'); o.konum.y = this.D.zemin(o.konum.x, b.y + 0.4, o.konum.z); }
    for (const s of c.halk?.siviller ?? []) if (s.konum && ic(s.konum)) { const q = this.D.yolAgi.acikYer?.(b.x, b.z + (b.d / 2 + 5) * Math.sign(b.c || 1), 14, true); if (q) { s.konum.set(q.x, this.D.yukseklik(q.x, q.z), q.z); s.kok?.position.copy(s.konum); } } c.halk?.panik?.(V(b.x, b.y, b.z), 80); }

  /* ---------------- moloz ---------------- */
  _moloz(b) {
    const g = new THREE.Group(), K = new Kurucu(KATMAN), rgb = b.renk.map((v) => Math.round(kistir(v * 0.8, 0.05, 0.8) ** 0.4545 * 255)), dis = (rgb[0] << 16) | (rgb[1] << 8) | rgb[2], ic = 0x9c9184, r = (() => { let s = b.no * 977 + 31; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), G = b.g / 2, Z = b.d / 2, yig = kistir(b.ust * 0.20, 1.3, 3.4), B = [];
    const parca = (x, y, z, w, h, d, ry, rx, rz, renk = dis, mal = 'siva') => K.kutu(w, h, d, x, y, z, mal, renk, { ry, rx, rz, dip: 0.8 });
    /* ayakta kalan duvar dipleri: köşeler yüksek, ortalar alçak */
    for (const [ax, uz, yan] of [[0, b.g, 1], [0, b.g, -1], [1, b.d, 1], [1, b.d, -1]]) { const n = Math.max(3, Math.round(uz / 1.05)), w = uz / n; for (let i = 0; i < n; i++) { const t = Math.abs((i + 0.5) / n * 2 - 1), h = kistir((0.25 + t * t * 2.4 + (r() - 0.4) * 1.1) * Math.min(1.25, b.ust / 5), 0.15, b.ust * 0.6); if (r() < 0.2) continue; const m = -uz / 2 + (i + 0.5) * w, x = ax ? yan * (G - 0.15) : m, z = ax ? m : yan * (Z - 0.15); K.kutu(ax ? 0.3 : w + 0.01, h, ax ? w + 0.01 : 0.3, x, h / 2, z, 'siva', dis, { dip: 0.8, rz: (r() - 0.5) * 0.05 }); if (h > 0.5) B.push([x, h, z, ax ? 0.34 : w, ax ? w : 0.34]); K.kutu((ax ? 0.26 : w * 0.8), 0.16, (ax ? w * 0.8 : 0.26), x, h + 0.05, z, 'tugla', 0x9a5f46, { ry: (r() - 0.5) * 0.4, rz: (r() - 0.5) * 0.4 }); if (h > 1.1 && t > 0.6) B.push([x, h, z, ax ? 0.4 : w, ax ? w : 0.4]); } }
    /* yığın: alçak tümsek, üstünde devrik plakalar, tuğla, demir */
    const V3 = [], I = [], nx = 9, nz = 9; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz * 2 - 1, k = Math.max(0, 1 - Math.max(Math.abs(u), Math.abs(v)) ** 2.4); V3.push(u * (G + 0.5), k * yig * (0.55 + r() * 0.8) - 0.04, v * (Z + 0.5)); if (i < nx && j < nz) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } } const T = new THREE.BufferGeometry(); T.setAttribute('position', new THREE.Float32BufferAttribute(V3, 3)); T.setIndex(I); const F = T.toNonIndexed(); F.computeVertexNormals(); F.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(F.attributes.position.count * 2).map((_, i) => V3[I[i >> 1] * 3 + (i & 1) * 2] * 0.4), 2)); K.ekle(F, 'beton', 0xa89c8a);
    const yk = (x, z) => { const k = Math.max(0, 1 - Math.max(Math.abs(x / G), Math.abs(z / Z)) ** 2.4); return k * yig * 0.9; }, n1 = Math.round(kistir(b.g * b.d / 9, 8, 34)); for (let i = 0; i < n1; i++) { const x = (r() * 2 - 1) * G * 0.92, z = (r() * 2 - 1) * Z * 0.92, w = 0.8 + r() * 2.0; parca(x, yk(x, z) + 0.12, z, w, 0.18 + r() * 0.12, 0.6 + r() * 1.4, r() * 6, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9, r() < 0.5 ? dis : ic, r() < 0.5 ? 'siva' : 'beton'); }
    for (let i = 0; i < n1 * 2.4; i++) { const disa = r() < 0.34, x = (r() * 2 - 1) * (G + (disa ? 2.4 : 0)), z = (r() * 2 - 1) * (Z + (disa ? 2.4 : 0)), w = 0.14 + r() * 0.42, ds = Math.abs(x) > G || Math.abs(z) > Z, y = ds ? this._yy(b, x, z) : yk(x, z); parca(x, y + w * 0.25, z, w, w * 0.6, w * 0.8, r() * 6, (r() - 0.5), (r() - 0.5), [0x9a5f46, dis, ic][(r() * 3) | 0], r() < 0.4 ? 'tugla' : 'beton'); }
    for (let i = 0; i < 8; i++) { const x = (r() * 2 - 1) * G * 0.7, z = (r() * 2 - 1) * Z * 0.7, y = yk(x, z), a = r() * 6, u = 1 + r() * 2.2; K.cubuk([x, y, z], [x + Math.cos(a) * u, y + 0.4 + r() * 1.3, z + Math.sin(a) * u], i % 2 ? 0.055 : 0.016, i % 2 ? 'ahsap' : 'metal', i % 2 ? 0x6d5a40 : 0x6a4632, { s: 5 }); }
    K.bitir(g, yapiMalzemeleri(), { ad: 'moloz', golge: true }); g.position.set(b.x, b.y, b.z); g.rotation.y = b.aci; g.name = 'moloz'; this.D.kok.add(g); b.moloz = g; this._molozEngel(b, B, yig); g.traverse((n) => { if (n.isMesh) { n.userData.yuzey = 'beton'; this.D.isinHedefleri?.push(n); } });
  }
  /** Molozun içinden geçilmez: ayakta kalan duvar dipleri ve yığın gerçek engeldir. Yığın üç basamaktır, üstüne tırmanılır. */
  _molozEngel(b, B, yig) {
    const M = new THREE.Matrix4().compose(V(b.x, b.y, b.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), b.aci), V(1, 1, 1)), L = b.molozKutu = [], ek = (x, h, z, g, d) => { const k = engelKutusu(M, x, h / 2 - 0.3, z, g, h + 0.6, d, { moloz: true }); L.push(k); this.D.carpisanEkle(k); };
    for (const q of B) ek(...q); for (const [o, h] of [[1.0, 0.42], [0.82, Math.max(1.08, yig * 0.7)], [0.48, Math.max(1.3, yig * 1.05)]]) if (h > 0.2) ek(0, h, 0, b.g * o, b.d * o);
    /* altında kalan dışarı itilir */ const o = this.c.oyuncu; if (o && !this.c.filo?.binili && this._u(b, o.konum.x, o.konum.z) < 0.4 && o.konum.y < b.y + yig + 0.4) o.konum.y = Math.max(o.konum.y, b.y + yig + 0.05);
  }
  _yy(b, x, z) { return this.D.arazi.yukseklik(b.x + x * b.c + z * b.s, b.z - x * b.s + z * b.c) - b.y; }

  /* ---------------- onarım ---------------- */
  onar(b) {
    if (!b.yikik) return; for (const k of b.molozKutu ?? []) k.pasif = true; b.molozKutu = null; if (this.D.isinHedefleri) b.moloz?.traverse((n) => { const j = n.isMesh ? this.D.isinHedefleri.indexOf(n) : -1; if (j >= 0) this.D.isinHedefleri.splice(j, 1); }); b.yikik = false; this.c.kule?.yikildi(b, false); b.can = b.enCan; const i = this.cokenler.findIndex((q) => q.b === b); if (i >= 0) this._cokBit(i); this._geriYaz(b.kayit); for (const k of b.kutular) k.pasif = undefined; for (const o of b.odalar) o.pasif = false; for (const q of b.icler) icMekanlar.liste.push(q); for (const k of b.kapilar) { k.yikik = false; k.kok.visible = true; k.kutu.pasif = k.acik; } b.moloz.removeFromParent(); b.moloz.traverse((n) => n.geometry?.dispose?.()); b.moloz = b.kayit = null; if (this.ezik) this.ezik = this.ezik.filter((e) => { if (e.b !== b) return true; Ezme.geri(e, this); return false; }); this.D.motor?.golge?.tazele(); this.D.zaman?.yagmur?.tazele(b.x, b.z, Math.hypot(b.g, b.d) / 2 + 2); if (this.D.motor?.golge) this.D.motor.golge.uzakKirli = true;
  }
  /** Yeni gün: dünden beri yıkık duranlar toparlanır. */
  yeniGun(gun) { this.gun = gun; const enk = this.c.enkaz?.etkin, rs = this.c.nukleer?.serpinti; const o = this.c.oyuncu.konum; for (const b of this.liste) if (b.yikik && b.ad !== 'anit' && !(enk && b.z > -200) && !rs?.tehlikeli(b, 0.2) && gun - (b.gun ?? gun) >= 1 && Math.hypot(b.x - o.x, b.z - o.z) > 55) this.onar(b); else if (!b.yikik) b.can = b.enCan; if (this.ezik?.length) { for (const e of this.ezik) Ezme.geri(e, this); this.ezik.length = 0; this.D.motor?.golge?.tazele(); } }
  hepsiniOnar() { for (const [b] of this.sira.splice(0)) b._sira = false; for (const b of this.liste) this.onar(b); if (this.ezik) { for (const e of this.ezik) Ezme.geri(e, this); this.ezik.length = 0; } }
  _cokBit(i) { const q = this.cokenler[i]; this.cokenler.splice(i, 1); q.grup.removeFromParent(); q.grup.traverse((n) => n.geometry?.dispose?.()); q.b.moloz && (q.b.moloz.position.y = q.y0); }
  guncelle(dt) {
    if (this.sira.length) { const [b, p] = this.sira.shift(); b._sira = false; this.yik(b, p); }
    for (const b of this.liste) if (b.yikik && b.gun === undefined) b.gun = this.c.takvim?.gun ?? 1;
    for (let i = this.cokenler.length - 1; i >= 0; i--) { const q = this.cokenler[i], b = q.b; q.t += dt; const u = q.t / q.sure; if (u >= 1) { this._cokBit(i); this._toz(b, 0.5); continue; } const e = u * u * (1.6 - 0.6 * u), M = this._m ??= new THREE.Matrix4(), T1 = this._t1 ??= new THREE.Matrix4(), s = Math.max(0, 1 - q.t * 2) * 0.05;
      /* taban etrafında eğilerek yere iner */ M.makeTranslation(b.x + q.yon.x * e * 1.2 + isaretliRastgele(s), b.y - e * (b.ust + 0.6), b.z + q.yon.z * e * 1.2 + isaretliRastgele(s)); T1.makeRotationFromEuler((this._e ??= new THREE.Euler()).set(q.egX * e + q.yon.z * e * 0.12, 0, q.egZ * e - q.yon.x * e * 0.12)); M.multiply(T1).multiply(T1.makeTranslation(-b.x, -b.y, -b.z)); q.grup.matrixAutoUpdate = false; q.grup.matrix.copy(M); q.grup.matrixWorldNeedsUpdate = true; b.moloz.position.y = q.y0 - 0.8 * (1 - u); if ((q.tz = (q.tz ?? 0) - dt) <= 0) { q.tz = 0.3; this._toz(b, 0.35); } }
  }
  kayit() { return this.liste.filter((b) => b.yikik).map((b) => [Math.round(b.x), Math.round(b.z), b.gun ?? 1]); }
  durumuYukle(k) { this.hepsiniOnar(); for (const [x, z, gun] of k ?? []) { const b = this.liste.find((q) => Math.abs(q.x - x) < 1 && Math.abs(q.z - z) < 1); if (b) { this.yik(b, null, { sessiz: true }); b.gun = gun; } } }
}

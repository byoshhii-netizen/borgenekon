/* ============================================================
   DusmanUlke.js — VOLKARYA

   Sıradağın kuzeyinde, geçidin ardında başlayan karşı ülke.
   Başkenti Drenova; sınır kapısı ve surlu giriş, anıt meydanı,
   Mareşallik Sarayı, panel bloklar, dik çatılı mahalle, fabrika,
   piyade kışlası, cephanelik, akaryakıt sahası, telsiz ve radar
   tepesi, dört siper hangarlı hava üssü.

   Bizim tarafın kopyası değildir: soğuk, simetrik, betonla ve
   koyu kayrakla kurulmuş bir garnizon başkenti. Tesisler süs
   değildir: Mareşal'in kaynakları onlardan gelir (bkz.
   DusmanKomutani.js); vurulan tesis gerçekten işini yapamaz.
   Bütün adlar ve simgeler kurmacadır.
   ============================================================ */

import * as THREE from 'three';
import { bataryalariKur } from './DusmanBatarya.js';
import { volkSanayiKur, oynaklariAc as sanayiOynat } from './SanayiAlani.js';
import { Yapi, YON, donatim, donatimBitir, zeminKaydi } from './Mimar.js';
import { pistKur, apronKur, siperHangar, buyukHangar, kuleKur, radarKur, tulumKur, ucaksavarKur } from './Meydan.js';
import { bayrakKumas } from './AskeriYapilar.js';
import { sancakDokusu, volkaryaCiz, Kumas } from './Sancak.js';
import { atlasCiz } from './YapiMalzeme.js';
import { evKur } from './Evler.js';
import { agacEkle } from './Bitki.js';
import { gecitX } from './Terrain.js';
import { volkAtomKur } from './Nukleer.js';
import * as E from './Esya.js';
import * as A from './Araclar.js';
import { anitKutulari } from './AnitYeri.js';
import { dusmanCevreKur, CEVRE_DUZLUK } from './DusmanCevre.js';

const PI = Math.PI, Y0 = 3, KAL = 0.24;
const BET = 0x9a9c98, BETK = 0x7b7f7d, KAY = 0x3c444b, TUR = 0xc9621f, MAV = 0x23414f, AK = 0xd9d6cb;
const TB = { zemin: '#15303d', yazi: '#ece7da', kenar: '#d9691e' };
export const ULKE = { ad: 'Volkarya', baskent: 'Drenova', xMin: -250, xMax: 250, zMin: -1440, zMax: -965 };
export const MEYDAN_Z = -1090, SARAY = { x: 0, z: -1186 };
const pen = (m, g = 1.2, ek = {}) => ({ tur: 'pencere', m, g, alt: 0.95, ust: 2.35, cerceve: 0x2f363a, sove: 0xb4b6b0, isikli: true, alfa: 0.34, ...ek });
const kapi = (m, g = 1.2, ek = {}) => ({ tur: 'kapi', m, g, ust: 2.4, kanat: 'demir', renk: 0x33454e, kasaRenk: 0x2a373e, ...ek });

/** Dikey flama. */
export const volkFlamaCiz = (c, w, q) => { c.fillStyle = '#15303d'; c.fillRect(0, 0, w, q); c.fillStyle = '#d9691e'; c.fillRect(6, 0, 6, q); c.fillRect(w - 12, 0, 6, q); c.save(); c.beginPath(); c.arc(48, 120, 34, 0, 7); c.fillStyle = '#ece7da'; c.fill(); c.translate(48, 120); c.fillStyle = '#d9691e'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, r = i % 2 ? 8 : 31; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore(); };

export class DusmanUlke {
  constructor(arazi) {
    this.arazi = arazi; this.nesne = new THREE.Group(); this.nesne.name = 'volkarya';
    this.carpisanlar = []; this.siperler = []; this.icZeminler = []; this.etkilesimler = []; this.kapilar = []; this.noktalar = {}; this.tesisler = []; this.yolAlanlari = []; this.oturaklar = [];
    arazi.duzleToplu([{ x: 0, z: -1120, yarimG: 205, yarimD: 132, gecis: 26, y: Y0 }, { x: 0, z: -1358, yarimG: 250, yarimD: 66, gecis: 22, y: Y0 }, { x: 0, z: -1270, yarimG: 60, yarimD: 40, gecis: 24, y: Y0 }, ...CEVRE_DUZLUK]);
    this._yollar(); this._surVeKapi(); this._meydan(); this._saray(); this._bloklar(); this._mahalle(); this._kisla(); this._sanayi(); this._havaUssu(); this._telsizTepesi(); this.yolAlanlari.push(zeminKaydi(0, -1324, 0, 100, 20, 0, 0), zeminKaydi(0, -1388, 0, 226, 14, 0, 0), zeminKaydi(0, -1350, 0, 226, 7, 0, 0)); volkAtomKur(this, Y0); dusmanCevreKur(this, Y0); bataryalariKur(this); volkSanayiKur(this);
    donatimBitir(this, { ad: 'volkarya-donatim', gorus: 60 });
  }

  /* ---------------- yol: sınırdan saraya ---------------- */
  _serit(P, gen, renk = 0x5b5c5b, dy = 0.07, cizgi = true, camur = false) {
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], u = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(u / 5)), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      /* çamur yolun ağını CamurYol kurar; burada yalnız yeri yazılır */ if (!camur) donatim(this, mx, mz, (b, K) => {
        const px = -(bz - az) / u, pz = (bx - ax) / u, V = [], N = [], I = [];
        for (let q = 0; q <= n; q++) for (let s = 0; s <= 3; s++) { const t = q / n, w = (s / 3 - 0.5) * gen, x = ax + (bx - ax) * t + px * w, z = az + (bz - az) * t + pz * w; V.push(x - b.x, this.arazi.yukseklik(x, z) + dy - b.y0, z - b.z); N.push(0, 1, 0); if (q < n && s < 3) { const a = q * 4 + s; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        /* sarım yönü: üst yüz görünsün */
        const v = new THREE.Vector3().crossVectors(new THREE.Vector3(V[3] - V[0], V[4] - V[1], V[5] - V[2]), new THREE.Vector3(V[12] - V[0], V[13] - V[1], V[14] - V[2])); if (v.y < 0) for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]];
        g.setIndex(I); K.ekle(g, 'asfalt', renk);
        if (cizgi) for (let d = 2; d < u; d += 7) { const t = d / u, x = ax + (bx - ax) * t, z = az + (bz - az) * t; K.kutu(0.16, 0.01, 2.6, x - b.x, this.arazi.yukseklik(x, z) + dy + 0.012 - b.y0, z - b.z, 'saten', 0xd9d6cb, { ry: Math.atan2(bx - ax, bz - az) }); }
      }, { ad: 'yol' });
      this.yolAlanlari.push(zeminKaydi(mx, mz, Math.atan2(bx - ax, bz - az), gen / 2, u / 2, 0, 0));
    }
  }
  _yollar() {
    const P = []; for (let z = -14; z >= -992; z -= 12) P.push([gecitX(z), z]); P.push([0, -1006.4]);
    this.anaYol = P.map(([x, z]) => new THREE.Vector3(x, this.arazi.yukseklik(x, z), z)); this.gecitYolu = P; this._serit(P, 7.5, 0x66655f, 0.07, false, true);
    this._serit([[0, -1004], [0, -1072]], 13); this._serit([[-190, MEYDAN_Z], [-24, MEYDAN_Z]], 9); /* Kasraq yolu: dolgu buraya yapı kurmasın */ this.yolAlanlari.push(zeminKaydi(-252, MEYDAN_Z, PI / 2, 5.5, 62, 0, 0)); this._serit([[24, MEYDAN_Z], [190, MEYDAN_Z]], 9); this._serit([[-24, -1108], [-24, -1165]], 8); this._serit([[24, -1108], [24, -1165]], 8); this._serit([[-90, -1036], [-7, -1036]], 7); this._serit([[7, -1036], [90, -1036]], 7); this._serit([[-120, -1094], [-120, -1210]], 8); this._serit([[120, -1094], [120, -1320]], 8); this._serit([[-116, -1210], [-40, -1236], [40, -1236], [116, -1210]], 8);
    /* sokak lambaları: tek kollu, eğik beton */
    for (let z = -1016; z > -1072; z -= 18) for (const s of [-1, 1]) this._lamba(s * 8.4, z, -s); for (let x = 42; x < 186; x += 24) for (const s of [-1, 1]) this._lamba(s * x, MEYDAN_Z + 6, 0, PI); for (let z = -1120; z > -1210; z -= 24) for (const s of [-1, 1]) this._lamba(s * 125, z, -s);
  }
  _lamba(x, z, s, ry = null) { donatim(this, x, z, (b, K) => { K.kutu(0.5, 0.4, 0.5, 0, 0.15, 0, 'beton', BETK); K.boru([[0, 0.2, 0], [0, 4.6, 0], [0.4, 5.6, 0], [1.8, 6.0, 0]], 0.075, 'metal', 0x4a5256, { s: 7 }); K.kutu(0.8, 0.12, 0.3, 2.0, 5.97, 0, 'saten', 0x3a4044); K.kutu(0.66, 0.03, 0.22, 2.0, 5.9, 0, 'isik', 0xcfe4ff); b.carp(0, 2, 0, 0.35, 4, 0.35); if ((Math.round(x + z) & 1) === 0) b.isik(1.9, 5.4, 0, { guc: 22, menzil: 20, dis: true, renk: 0xcfe0ff }); }, { aci: ry ?? (s > 0 ? 0 : PI), ad: 'lamba' }); }
  _direkBayrak(x, z, h = 7, aci = 0) { donatim(this, x, z, (b, K) => { K.kutu(0.6, 0.4, 0.6, 0, 0.15, 0, 'beton', BETK); K.cubuk([0, 0, 0], [0, h, 0], 0.055, 'metal', 0xb9bdbc, { r2: 0.035, s: 9 }); K.kure(0.08, 0, h + 0.05, 0, 'metal', TUR, { s: 8 }); bayrakKumas(K, 0.05, h - 0.75, 0, 2.0, 1.33, 0.2, 0.08, true); b.carp(0, 1.5, 0, 0.3, 3, 0.3, { sert: true }); }, { aci, ad: 'bayrak' }); }
  /** Duvardan sarkan dikey flama. */
  _flama(K, x, y, z, g = 1.6, h = 6) { const uv = atlasCiz('volkflama', 96, 360, volkFlamaCiz); K.yaprak(g, h, x, y, z, 'atlas', 0xffffff, { uv }); K.cubuk([x - g / 2 - 0.1, y + h / 2, z], [x + g / 2 + 0.1, y + h / 2, z], 0.04, 'metal', 0x8b9092); }

  /* ---------------- sur ve sınır kapısı ---------------- */
  _surVeKapi() {
    const z = -992; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (13 + i * 12); donatim(this, x, z, (b, K) => { const yy = this.arazi.yukseklik(x, z) - b.y0; K.kutu(12, 4.4, 0.7, 0, yy + 1.6, 0, 'beton', BET, { dip: 0.8 }); K.kutu(12.1, 0.25, 1.0, 0, yy + 3.85, 0, 'beton', BETK); for (const q of [-5.7, 0, 5.7]) K.kutu(0.6, 4.6, 1.1, q, yy + 1.7, 0, 'beton', BETK); K.kutu(12, 0.3, 0.02, 0, yy + 2.9, 0.36, 'saten', TUR); for (let q = 0; q < 22; q++) K.simit(0.3, 0.012, -5.8 + q * 0.54, yy + 4.25, 0, 'metal', 0x8b9092, { ry: 1.2, s: 9, k: 3 }); b.carp(0, yy + 1.8, 0, 12, 4.4, 0.8); }, { ad: 'sur' }); }
    /* kapı takı: iki pilon, üst kiriş, geçit nöbetçi kulübeleri */
    donatim(this, 0, z, (b, K) => {
      for (const s of [-1, 1]) { K.kutu(4, 9, 4, s * 9, 4.2, 0, 'beton', BET, { dip: 0.8, daralt: 0.08 }); K.kutu(4.3, 0.5, 4.3, s * 9, 8.8, 0, 'beton', BETK); this._flama(K, s * 9, 5.2, 1.96, 1.5, 5.4); K.it(0, 0, 0, PI); this._flama(K, s * 9, 5.2, 1.96, 1.5, 5.4); K.cek(); b.carp(s * 9, 4, 0, 4, 9, 4); K.kutu(2.4, 2.5, 2.4, s * 5.6 + s * 1.0, 1.25, 7, 'boyaSac', 0x5f6c70); K.kutu(2.0, 0.9, 0.03, s * 6.6, 1.6, 8.22, 'parlak', 0x6f8a96); K.kutu(2.8, 0.16, 2.8, s * 6.6, 2.55, 7, 'boyaSac', KAY); b.carp(s * 6.6, 1.3, 7, 2.4, 2.6, 2.4); }
      K.kutu(22, 1.5, 2.6, 0, 9.7, 0, 'beton', BET); K.kutu(22.6, 0.3, 3.1, 0, 10.55, 0, 'beton', BETK); for (const ry of [0, PI]) { K.it(0, 9.7, 0, ry); b.tabela(K, 0, 0, 1.32, 13, 1.1, ry ? 'GÜVENLİ YOLCULUKLAR' : 'VOLKARYA CUMHURİYETİ', { ...TB, lamba: false }); K.cek(); }
      K.kutu(0.3, 1.1, 0.3, -5.0, 0.55, 5, 'saten', 0xc22a1e); K.it(-5.0, 1.05, 5, 0, 0, 0.9); for (let i = 0; i < 10; i++) K.kutu(0.98, 0.14, 0.1, 0.5 + i * 0.98, 0, 0, 'saten', i % 2 ? 0xf0ece0 : 0xc22a1e); K.cek(); b.isik(0, 7.5, 3, { guc: 40, menzil: 26, dis: true, renk: 0xdfe9ff });
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const yy = b.arazi(s * (5.1 + i * 0.5), 14 + i * 7); K.kutu(1.7, 1.0, 0.7, s * (5.1 + i * 0.5), yy + 0.4, 14 + i * 7, 'beton', i % 2 ? TUR : BET, { daralt: 0.3 }); b.carp(s * (5.1 + i * 0.5), yy + 0.45, 14 + i * 7, 1.7, 0.9, 0.7); this.siperler.push({ konum: b.dunya(s * (5.1 + i * 0.5), 0, 13 + i * 7), yuksek: 0.9 }); }
    }, { y: Y0 + 0.05, ad: 'kapi' });
    this.noktalar.kapi = new THREE.Vector3(0, Y0, -998); for (const s of [-1, 1]) { this._gozetleme(s * 34, -999); this._gozetleme(s * 92, -999); }
  }
  _gozetleme(x, z) { donatim(this, x, z, (b, K) => { for (const s of [-1, 1]) for (const q of [-1, 1]) K.cubuk([s * 1.7, -0.3, q * 1.7], [s * 1.2, 6, q * 1.2], 0.13, 'metal', 0x4a5256, { s: 7 }); for (let i = 0; i < 3; i++) for (let q = 0; q < 4; q++) { K.it(0, 0, 0, q * PI / 2); K.cubuk([-1.55, 0.3 + i * 1.9, 1.55], [1.4, 2.1 + i * 1.9, 1.4], 0.05, 'metal', 0x4a5256, { s: 4 }); K.cek(); } K.kutu(3.4, 0.2, 3.4, 0, 6.1, 0, 'boyaSac', KAY); for (let q = 0; q < 4; q++) { K.it(0, 6.2, 0, q * PI / 2); K.kutu(3.4, 1.0, 0.1, 0, 0.5, 1.65, 'boyaSac', 0x5f6c70); K.kutu(0.14, 2.1, 0.14, 1.62, 1.05, 1.62, 'metal', 0x4a5256); K.cek(); } K.ekle(new THREE.ConeGeometry(2.9, 1.0, 4), 'boyaSac', KAY, new THREE.Matrix4().makeRotationY(PI / 4).setPosition(0, 8.8, 0)); K.silindir(0.35, 0.3, 0.5, 1.2, 7.6, 1.9, 'saten', 0x3a4044, { rx: PI / 2 - 0.4, s: 14 }); K.silindir(0.3, 0.3, 0.02, 1.2, 7.5, 2.14, 'isik', 0xe8f2ff, { rx: PI / 2 - 0.4, s: 14 }); b.carp(0, 3, 0, 3.6, 6, 3.6); }, { ad: 'gozetleme' }); }

  /* ---------------- anıt meydanı ---------------- */
  _meydan() {
    const z = MEYDAN_Z; for (let i = -1; i <= 1; i++) donatim(this, i * 16, z, (b, K) => { K.kutu(16, 0.4, 36, 0, -0.1, 0, 'parke', 0x8d918f, { atla: 'alt' }); for (let q = -16; q <= 16; q += 4) K.kutu(16, 0.006, 0.3, 0, 0.104, q, 'parke', 0x5f6668); for (let q = -8; q < 8; q += 4) K.kutu(0.3, 0.006, 36, q, 0.104, 0, 'parke', 0x5f6668); this.icZeminler.push(zeminKaydi(i * 16, z, 0, 8.01, 18, Y0 + 0.13, Y0 + 3, { acik: true })); }, { y: Y0 + 0.02, ad: 'meydan' });
    donatim(this, 0, z, (b, K) => {
      /* dikilitaş: dört kollu yıldız, kabartma dişli */
      for (let i = 0; i < 4; i++) K.kutu(9 - i * 1.6, 0.66, 9 - i * 1.6, 0, 0.17 + i * 0.4, 0, 'mermer', i % 2 ? 0x6d7476 : 0x565e61); K.kutu(3.0, 3.5, 3.0, 0, 3.05, 0, 'mermer', 0x41494d); for (let i = 0; i < 4; i++) { K.it(0, 0, 0, i * PI / 2); K.simit(0.85, 0.12, 0, 3.4, 1.52, 'metal', 0xb0742a, { s: 24 }); for (let q = 0; q < 12; q++) K.kutu(0.18, 0.24, 0.12, Math.cos(q * PI / 6) * 1.05, 3.4 + Math.sin(q * PI / 6) * 1.05, 1.52, 'metal', 0xb0742a, { rz: q * PI / 6 }); K.profil([[0, 0.7], [0.16, 0.16], [0.7, 0], [0.16, -0.16], [0, -0.7], [-0.16, -0.16], [-0.7, 0], [-0.16, 0.16]], 0.12, 0, 3.4, 1.55, 'metal', TUR); b.tabela(K, 0, 2.15, 1.5, 2.3, 0.4, ['DÜZEN', 'ÇELİK', 'SADAKAT', 'VOLKARYA'][i], { ...TB, lamba: false }); K.cek(); }
      K.profil([[-1.0, 0], [1.0, 0], [0.55, 14], [0, 15.4], [-0.55, 14]], 1.6, 0, 4.8, 0, 'mermer', 0x565e61); K.kutu(0.2, 12, 1.7, 0, 11, 0, 'metal', TUR); K.torna([[0, 1.2], [0.2, 0.2], [1.2, 0], [0.2, -0.2], [0, -1.2]], 0, 21.4, 0, 'metal', 0xb0742a, { s: 4 });
      b.carp(0, 1, 0, 9, 2, 9); b.carp(0, 8, 0, 3, 16, 3); this.siperler.push({ konum: b.dunya(0, 0, 5.4), yuksek: 2 }, { konum: b.dunya(0, 0, -5.4), yuksek: 2 });
      for (const s of [-1, 1]) for (const q of [-1, 1]) { K.kutu(5, 0.7, 2.2, s * 13, 0.4, q * 11, 'beton', BETK); K.kutu(4.7, 0.1, 1.9, s * 13, 0.75, q * 11, 'duz', 0x3a3226); for (let i = 0; i < 9; i++) K.kure(0.3, s * 13 - 2 + i * 0.5, 0.95, q * 11 + (i % 2 - 0.5) * 0.6, 'yaprak', 0x33502f, { s: 7 }); b.carp(s * 13, 0.5, q * 11, 5, 1, 2.2); K.kutu(3, 0.12, 0.6, s * 13, 0.55, q * 8.6, 'beton', BET); for (const e of [-1.2, 1.2]) K.kutu(0.2, 0.45, 0.5, s * 13 + e, 0.3, q * 8.6, 'beton', BETK); b.carp(s * 13, 0.4, q * 8.6, 3, 0.6, 0.6); }
    }, { y: Y0 + 0.1, ad: 'anit', yik: [9, 9, 900] }); this.anitKutu = anitKutulari(this);
    for (const s of [-1, 1]) for (const q of [-1, 1]) this._direkBayrak(s * 20, z + q * 15, 9);
    this.noktalar.meydan = new THREE.Vector3(0, Y0, z + 9);
  }

  /* ---------------- Mareşallik Sarayı ---------------- */
  _saray() {
    const g = 38, d = 20, h = 4.4, H = h + KAL, b = new Yapi(this, { x: SARAY.x, z: SARAY.z, aci: 0, g, d, y: Y0 + 1.0, ad: 'saray', gorus: 46 }), K = b.d, I = b.i, k = 0.4, D = { dis: 0xb3b2a8, ic: 0xd6d0bf, tur: 'tas', k, etek: { h: 0.9, tur: 'tas', renk: 0x5d6466 } }, X = g / 2 - k, Z = d / 2 - k, W = (m, w = 1.5) => pen(m, w, { alt: 0.9, ust: 3.3 });
    b.temel({ tur: 'tas', renk: 0x5d6466, zemin: 'mermer', zeminRenk: 0x8d918f, tavan: h });
    b.kat(0, h, { on: [kapi(0, 2.6, { ust: 3.3, renk: 0x5a2f1c, kasaRenk: 0x40220f, kanat: 'ahsap' }), ...[-16, -12.4, -8.8, -5.2, 5.2, 8.8, 12.4, 16].map((m) => W(m))], arka: [kapi(-14, 1.2, { sacak: 'beton' }), ...[-9, -4, 4, 9, 14].map((m) => W(m))], sag: [W(-5), W(0), W(5)], sol: [W(-5), W(0), W(5)] }, D);
    b.basamak(0, d / 2 + 3.4, 0, 9, { sahanlik: 3.2, tur: 'mermer', renk: 0x8d918f }); K.kutu(12, 1.0, 3.6, 0, -0.52, d / 2 + 1.7, 'tas', 0x5d6466); b.carp(0, -0.5, d / 2 + 1.7, 12, 1.0, 3.6); b.zemin(0, d / 2 + 1.7, 12, 3.6, 0, 3);
    /* sütunlu giriş */
    for (let i = 0; i < 6; i++) { const x = -5 + i * 2 + (i > 2 ? 0 : 0); if (Math.abs(x) < 0.9) continue; K.torna([[0.5, 0], [0.5, 0.25], [0.36, 0.4], [0.32, 8.2], [0.44, 8.5], [0.52, 8.7]], x, 0, d / 2 + 3, 'mermer', 0xc3c1b6, { s: 16 }); b.carp(x, 2, d / 2 + 3, 0.8, 4, 0.8); }
    K.kutu(12.4, 1.1, 4.4, 0, 9.2, d / 2 + 1.6, 'mermer', 0xc3c1b6); K.profil([[-6.4, 0], [6.4, 0], [0, 2.6]], 4.4, 0, 9.75, d / 2 + 1.6, 'mermer', 0xb3b2a8); K.it(0, 9.2, d / 2 + 3.8, 0); b.tabela(K, 0, 0, 0, 8.5, 0.8, 'MAREŞALLİK', { ...TB, lamba: false }); K.cek(); for (const s of [-1, 1]) { this._flama(K, s * 9.3, 5.4, d / 2 + 0.06, 2.0, 6.6); this._flama(K, s * 15, 5.4, d / 2 + 0.06, 2.0, 6.6); }
    /* bölmeler: hol, sağda harekât salonu, solda makam ve telsiz */
    const IC = { dis: 0xd6d0bf, ic: 0xd6d0bf, tur: 'boya', k: 0.18 }, OP = { tur: 'kapi', g: 1.5, ust: 2.7, kanat: 'oda', renk: 0x5a3f28, sinir: 1.5, cift: false };
    for (const s of [-1, 1]) b.duvar({ ...IC, x: s * 5.4, z: 0, yon: YON.sag, uzun: d - 2 * k, h, ac: [{ ...OP, m: s > 0 ? -4 : -5 }, ...(s < 0 ? [{ ...OP, m: 4.5 }] : [])] }); b.duvar({ ...IC, x: -(5.4 + X) / 2, z: 0, yon: 0, uzun: X - 5.4, h });
    E.hali(b, 0, 1, 3.0, 13, 1); for (const s of [-1, 1]) for (const q of [-5, 5]) { K.torna([[0.4, 0], [0.4, 0.2], [0.28, 0.3], [0.26, h - 0.3], [0.4, h - 0.1]], s * 3.6, 0, q, 'mermer', 0x6d7476, { s: 14 }); b.carp(s * 3.6, 2, q, 0.6, 4, 0.6); }
    const delik = b.merdiven({ x: 0, z: -1.2, yon: PI, g: 2.4, h: H, tur: 'mermer', renk: 0x8d918f, korkuluk: 2 }); E.lamba(b, 0, h, 5, { guc: 9, menzil: 12 }); E.lamba(b, 0, h, -4, { guc: 7, menzil: 10, isik: false });
    /* harekât salonu: kum masası, cephe haritası, telsizler */
    const hx = (5.4 + X) / 2; I.kutu(5.4, 0.9, 3.0, hx, 0.45, 0.4, 'cila', 0x3f2a1a); I.kutu(5.2, 0.1, 2.8, hx, 0.93, 0.4, 'saten', 0x6b5a34); I.yaprak(5.0, 2.6, hx, 0.985, 0.4, 'atlas', 0xffffff, { rx: -PI / 2, uv: E.haritaUV() }); for (let i = 0; i < 14; i++) { const x = hx - 2.2 + (i * 1.7 % 4.4), z = -0.6 + (i * 0.9 % 2.1); I.kutu(0.16, 0.1, 0.1, x, 1.04, z, 'saten', i % 3 ? TUR : 0x7a1f1c); } b.carp(hx, 0.5, 0.4, 5.4, 1, 3.0, { esya: true }); E.haritaPanosu(I, X - 0.004, 2.0, 0, -PI / 2, 3.4); E.telsizMasasi(b, hx - 3, -Z + 0.5, 0); E.telsizMasasi(b, hx - 0.8, -Z + 0.5, 0); E.sandalye(b, hx - 3, -Z + 1.3, PI); E.sandalye(b, hx - 0.8, -Z + 1.3, PI); for (const s of [-1, 1]) { E.sandalye(b, hx + s * 1.4, 2.5, PI); E.sandalye(b, hx + s * 1.4, -1.7, 0); } E.lamba(b, hx, h, 0.4, { guc: 11, menzil: 12 }); E.dosyaDolabi(b, X - 0.4, Z - 0.6, -PI / 2); E.dosyaDolabi(b, X - 0.4, Z - 1.3, -PI / 2);
    this.noktalar.harekat = b.dunya(hx, 0, -1.9); this.noktalar.harekatYuz = 0;
    /* makam odası */
    const mx = -(5.4 + X) / 2; E.masa(b, mx, 6.2, PI, { g: 2.4, d: 1.05, renk: 0x3f2a1a, ust: (Q, y) => { Q.kutu(0.6, 0.006, 0.42, 0, y + 0.004, 0, 'saten', 0x23414f); Q.kutu(0.3, 0.02, 0.21, -0.1, y + 0.014, 0, 'saten', 0xf4eeda); Q.kutu(0.18, 0.07, 0.2, 0.8, y + 0.035, 0, 'duz', 0x1d1e20); Q.torna([[0.07, 0], [0.05, 0.02], [0.015, 0.03], [0.015, 0.24], [0.09, 0.26], [0.05, 0.36]], -0.85, y, 0.1, 'metal', 0xb08d4a, { s: 12 }); } }); E.sandalye(b, mx, 7.3, PI, { minder: 0x23414f }); for (const s of [-0.7, 0.7]) E.sandalye(b, mx + s, 4.9, 0, { minder: 0x23414f }); E.hali(b, mx, 5.2, 5, 4, 3); E.raf(b, -X + 0.25, 3.2, PI / 2, { g: 2.6, h: 2.4, d: 0.35, n: 5, icerik: (Q, y, q, gg) => { for (let i = 0; i < 16; i++) Q.kutu(0.07, 0.28, 0.22, -gg / 2 + 0.1 + i * 0.155, y + 0.14, 0, 'saten', [0x23414f, 0x6a3a2a, 0x4a4a3a][(i + q) % 3]); } }); E.koltuk(b, mx + 4.2, 2.2, -PI / 2, { g: 2.0, renk: 0x3a4a52 }); this._makamBayragi(b, mx - 1.9, 7.6); this._makamBayragi(b, mx + 1.9, 7.6); E.lamba(b, mx, h, 5, { guc: 8, menzil: 10 }); this.noktalar.makam = b.dunya(mx, 0, 3.8);
    /* telsiz odası + cephane dolabı */
    for (let i = 0; i < 3; i++) { E.telsizMasasi(b, mx - 3.4 + i * 2.6, -Z + 0.5, 0); E.sandalye(b, mx - 3.4 + i * 2.6, -Z + 1.3, PI); } E.tufekRafi(b, -X + 0.3, -3.5, PI / 2, 8); E.lamba(b, mx, h, -5, { guc: 7, menzil: 10 });
    /* üst kat: çalışma odaları + balkon */
    b.doseme(H, { delik, zemin: 'ahsap', renk: 0x6b4c2e, g: g + 0.02, d: d + 0.02 }); K.kutu(g + 0.3, 0.3, d + 0.3, 0, H - 0.15, 0, 'mermer', 0xc3c1b6, { atla: 'ust,alt' });
    b.kat(H, h, { on: [-16, -12.4, -8.8, -5.2, -1.6, 1.6, 5.2, 8.8, 12.4, 16].map((m) => W(m)), arka: [-14, -9, -4, 4, 9, 14].map((m) => W(m)), sag: [W(-5), W(0), W(5)], sol: [W(-5), W(0), W(5)] }, { ...D, etek: null }); for (const s of [-1, 1]) b.duvar({ ...IC, y: H, x: s * 5.4, z: 0, yon: YON.sag, uzun: d - 2 * k, h, ac: [{ ...OP, m: 4 * s }] });
    b.korkuluk([[-1.35, -1.6], [-1.35, delik.z - delik.d / 2 + 0.9]], H, { tur: 'metal' }); b.korkuluk([[1.35, -1.6], [1.35, delik.z - delik.d / 2 + 0.9]], H, { tur: 'metal' }); b.korkuluk([[-1.35, delik.z + delik.d / 2 + 0.05], [1.35, delik.z + delik.d / 2 + 0.05]], H, { tur: 'metal' });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (8 + i * 3.6); E.masa(b, x, 5, 0, { y: H, g: 1.6, d: 0.8, renk: 0x5a3f28 }); E.sandalye(b, x, 4.1, 0, { y: H }); E.dosyaDolabi(b, x, -Z + 0.5, 0, { y: H }); } for (const x of [-11.5, 0, 11.5]) E.lamba(b, x, H + h, 2, { guc: 7, menzil: 11 });
    /* çatı: parapet, kubbe, bayrak */
    const Y = b.duzCati(H + h, { renk: 0xb3b2a8, tur: 'tas', par: 1.0 }); K.silindir(4.6, 4.9, 2.2, 0, Y + 1.1, -1, 'tas', 0xb3b2a8, { s: 28 }); for (let i = 0; i < 14; i++) { const a = i * PI / 7; K.kutu(0.9, 1.4, 0.1, Math.sin(a) * 4.82, Y + 1.15, -1 + Math.cos(a) * 4.82, 'parlak', 0x4a6470, { ry: a }); } K.torna([[4.9, 0], [4.8, 0.4], [4.3, 1.8], [3.1, 3.2], [1.5, 4.1], [0.5, 4.4], [0.5, 5.4], [0.12, 5.7], [0.06, 6.6], [0.001, 6.7]], 0, Y + 2.2, -1, 'metal', 0x3f5a5c, { s: 28 }); b.carp(0, Y + 2, -1, 8, 4, 8);
    b.bitir(); this.noktalar.saray = b.dunya(0, 0, d / 2 + 6); this.tesisler.push({ id: 'saray', ad: 'MAREŞALLİK', konum: b.dunya(0, 1, 0), r: 18, can: 1e9 });
    /* büyük bayrak: gerçek kumaş, gönderde dalgalanır */
    const bx = 0, bz = SARAY.z + 22; donatim(this, bx, bz, (q, Q) => { Q.kutu(2.2, 0.7, 2.2, 0, 0.3, 0, 'mermer', 0x565e61); Q.cubuk([0, 0, 0], [0, 13, 0], 0.12, 'metal', 0xc9cdcc, { r2: 0.07, s: 12 }); Q.kure(0.17, 0, 13.1, 0, 'metal', TUR, { s: 12 }); q.carp(0, 1, 0, 2.2, 2, 2.2); }, { y: Y0, ad: 'gonder' });
    const doku = sancakDokusu(512, volkaryaCiz), geo = new THREE.PlaneGeometry(4.8, 3.2, 30, 12); this.bayrakMal = new THREE.MeshStandardMaterial({ map: doku, side: THREE.DoubleSide, roughness: 0.85, emissive: 0xffffff, emissiveMap: doku, emissiveIntensity: 0.09 }); this.bayrak = new THREE.Mesh(geo, this.bayrakMal); this.bayrak.position.set(bx + 2.5, Y0 + 11.1, bz); this.bayrak.castShadow = true; this.bayrak.userData.birlestirme = false; this._bt = geo.attributes.position.array.slice(); this.nesne.add(this.bayrak);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { agacEkle(s * (14 + i * 6), Y0 - 0.1, SARAY.z + 19, 0.9, 1, i + s); }
    for (const s of [-1, 1]) this._direkBayrak(s * 9, SARAY.z + 17, 7);
  }
  _makamBayragi(b, x, z) { const K = b.i; K.torna([[0.001, 0], [0.18, 0], [0.18, 0.03], [0.05, 0.06], [0.03, 0.12]], x, 0, z, 'metal', 0xb08d4a, { s: 14 }); K.cubuk([x, 0, z], [x, 2.3, z], 0.018, 'metal', 0xb08d4a); bayrakKumas(K, x + 0.015, 1.7, z, 0.7, 0.95, 0.05, 0.16, true); }

  /* ---------------- panel apartmanlar ---------------- */
  _blok(x, z, aci, { g = 26, d = 11, kat = 5, renk = 0xa7a9a3, vurgu = MAV, no = 1 } = {}) {
    const h = 2.9, b = new Yapi(this, { x, z, aci, g, d, y: Y0 + 0.2, ad: 'panelblok', gorus: 30, cukur: 0 }), K = b.d, I = b.i, k = 0.3;
    b.temel({ tur: 'beton', renk: BETK, zemin: 'karo', zeminRenk: 0x9c9a90, tavan: h }); const D = { dis: renk, ic: 0xcfd2c8, k, tur: 'beton' }, n = Math.floor(g / 3.2);
    b.kat(0, h, { on: [kapi(0, 1.6, { sacak: 'beton', lamba: true, renk: vurgu }), ...[-0.4, -0.27, 0.27, 0.4].map((q) => pen(q * g, 1.6))], arka: [pen(-0.35 * g, 1.6), pen(0.35 * g, 1.6), kapi(-0.1 * g, 1.1)], sag: [pen(0, 1.2)], sol: [pen(0, 1.2)] }, D); b.basamak(0, d / 2 + 0.02, 0, 3); b.basamak(0.1 * g, -d / 2 - 0.02, PI, 2);
    /* zemin kat: iki daire, posta kutuları, merdiven boşluğu (kapalı parmaklık) */
    for (const s of [-1, 1]) { b.duvar({ dis: 0xcfd2c8, ic: 0xd9d3bf, tur: 'boya', k: 0.14, x: s * 3.4, z: 0, yon: YON.sag, uzun: d - 2 * k, h, ac: [{ tur: 'kapi', g: 1.1, ust: 2.2, kanat: 'oda', renk: 0x5a4a3a, sinir: 1.5, m: 2.2 }] }); const mx = s * (3.4 + g / 2 - k) / 2 + s * 0.4; E.sedir(b, s * (g / 2 - k - 0.45), 1.6, -s * PI / 2, { g: 2.2, renk: s > 0 ? 0x4a5a6a : 0x7a4a3a, desen: no }); E.tv(b, s * 3.9, 2.0, s * PI / 2, {}); E.hali(b, mx, 1.6, 2.4, 1.8, no + s + 1); E.mutfak(b, mx - s * 1.5, -d / 2 + k + 0.31, 0, { g: 2.4, renk: s > 0 ? 0x8fa0a4 : 0xb0a58a, pencere: 3 }); E.buzdolabi(b, mx + s * 0.4, -d / 2 + k + 0.34, 0); E.karyola(b, s * (g / 2 - k - 0.8), -d / 2 + k + 1.1, 0, { renk: s > 0 ? 0x34556b : 0x5f6a3a }); E.masa(b, mx, -1.0, 0, { g: 1.1, d: 0.7, ortu: 0xcfdbe2 }); E.sandalye(b, mx, -0.3, PI); E.lamba(b, mx, h, 0.5, { guc: 5, menzil: 9 }); }
    for (let i = 0; i < 10; i++) I.kutu(0.3, 0.24, 0.1, 3.28, 1.2 + (i % 2) * 0.28, 2.8 - Math.floor(i / 2) * 0.34, 'saten', 0x5f6c70, { ry: PI / 2 }); E.lamba(b, 0, h, 2, { floresan: true, guc: 4, menzil: 7 });
    /* üst katlar: panel derzleri, camlar, dönüşümlü balkon */
    const T = (kat - 1) * h; b.carp(0, h + T / 2 + 0.1, 0, g, T, d); K.kutu(g, T + 0.3, d, 0, h + T / 2 + 0.1, 0, 'beton', renk, { atla: 'alt' }); K.kutu(g - 0.6, 0.12, d - 0.6, 0, h - 0.02, 0, 'boya', 0xd9d6cb, { atla: 'ust' });
    for (let q = 1; q < kat; q++) { const y = q * h + 0.1; for (const s of [1, -1]) { K.it(0, y, s * d / 2, s > 0 ? 0 : PI); K.kutu(g + 0.02, 0.07, 0.03, 0, 0, 0.005, 'duz', 0x5b5e5b); for (let i = 0; i < n; i++) { const px = -g / 2 + (i + 0.5) * g / n, bal = s > 0 && (i + q) % 3 === 0; K.kutu(0.06, h, 0.025, px + g / n / 2, h / 2, 0.005, 'duz', 0x5b5e5b); K.kutu(1.7, 1.45, 0.05, px, 1.6, 0.0, 'saten', 0xd3d2c8); K.yaprak(1.54, 1.3, px, 1.6, 0.03, 'cam', (i * 7 + q * 5 + no) % 4 ? 0xc0b9a2 : 0x9fc0cc, { alfa: 0.34 }); K.yaprak(1.54, 1.3, px, 1.6, 0.027, 'duz', 0x2a3238); K.kutu(0.05, 1.3, 0.05, px, 1.6, 0.04, 'saten', 0xd3d2c8); if (bal) { K.kutu(2.4, 0.14, 1.1, px, 0.45, 0.55, 'beton', BET); K.kutu(2.4, 0.85, 0.06, px, 0.95, 1.08, 'boyaSac', vurgu); for (const e of [-1.17, 1.17]) K.kutu(0.06, 0.85, 1.05, px + e, 0.95, 0.55, 'boyaSac', vurgu); } } K.cek(); } for (const s of [-1, 1]) { K.it(s * g / 2, y, 0, s * PI / 2); K.kutu(d, 0.07, 0.03, 0, 0, 0.005, 'duz', 0x5b5e5b); K.yaprak(1.1, 1.2, 0, 1.6, 0.03, 'cam', 0xc0b9a2, { alfa: 0.34 }); K.yaprak(1.1, 1.2, 0, 1.6, 0.027, 'duz', 0x2a3238); K.kutu(1.25, 1.35, 0.03, 0, 1.6, 0.005, 'saten', 0xd3d2c8); K.cek(); } }
    const Y = kat * h + 0.25; K.kutu(g + 0.3, 0.6, d + 0.3, 0, Y + 0.2, 0, 'beton', BETK); K.kutu(4, 2, 3, 0, Y + 1.4, 0, 'beton', renk); K.cubuk([3, Y, 1], [3, Y + 4, 1], 0.04, 'metal', 0x8b9092); K.it(0, 0, d / 2, 0); K.yaprak(1.4, 1.4, g / 2 - 1.2, Y - 1.6, 0.05, 'atlas', 0xffffff, { uv: atlasCiz('blokno' + no, 64, 64, (c, w) => { c.fillStyle = '#23414f'; c.fillRect(0, 0, w, w); c.fillStyle = '#ece7da'; c.font = '900 46px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(no), w / 2, w / 2 + 3); }) }); K.cek();
    this.siperler.push({ konum: b.dunya(0, 0, d / 2 + 1.5), yuksek: 1.4 }, { konum: b.dunya(g / 2 + 1, 0, 0), yuksek: 2 }); b.bitir(); (this.evKapilari ??= []).push(b.dunya(0, 0, d / 2 + 2.4));
  }
  _bloklar() {
    let no = 1; const R = [0xa7a9a3, 0x9aa3a6, 0xaea699, 0x969a92];
    for (const [x, z, a, g, k] of [[-30, -1024, 0, 30, 5], [30, -1024, 0, 30, 5], [-64, -1024, 0, 26, 4], [64, -1024, 0, 26, 6], [-52, -1060, PI, 28, 5], [52, -1060, PI, 28, 4], [-62, -1120, PI / 2, 26, 6], [62, -1120, -PI / 2, 26, 5], [-96, -1060, PI, 24, 4], [96, -1060, PI, 24, 5]]) this._blok(x, z, a, { g, kat: k, renk: R[no % 4], vurgu: [MAV, TUR, 0x6a7a4a, 0x7a3a34][no % 4], no: no++ });
    /* devlet mağazası + kitle duyuru hoparlörleri + pankart */
    for (const s of [-1, 1]) donatim(this, s * 27, -1072, (b, K) => { K.cubuk([0, 0, 0], [0, 5.5, 0], 0.08, 'metal', 0x4a5256); for (let i = 0; i < 3; i++) { K.it(0, 5.1, 0, i * 2.1); K.torna([[0.05, 0], [0.09, 0.2], [0.3, 0.5]], 0, 0, 0.1, 'saten', 0x6f7a7c, { rx: PI / 2, s: 14 }); K.cek(); } b.carp(0, 2, 0, 0.3, 4, 0.3); }, { y: Y0 });
    for (const [x, z, m, a] of [[-14, -1012, 'ÇELİK İRADE, DEMİR DÜZEN', 0.5], [14, -1012, 'HER ER BİR SUR', -0.5], [-34, -1168, 'MAREŞALE SADAKAT', 0.4], [34, -1168, 'SINIR NEREDEYSE BİZ ORADAYIZ', -0.4]]) donatim(this, x, z, (b, K) => { for (const s of [-1, 1]) K.cubuk([s * 2.3, 0, 0], [s * 2.3, 4.6, 0], 0.09, 'metal', 0x4a5256); b.tabela(K, 0, 3.4, 0, 5.4, 1.7, m, { ...TB, boy: 80 }); b.carp(0, 1, 0, 5, 2, 0.3); }, { aci: a, y: Y0 });
    /* park etmiş araçlar */
    const L = [[-9.5, -1050, 0, 'b', 0x4a5256], [9.5, -1032, PI, 'b', 0x7a3a34], [-44, -1085.6, PI / 2, 'b', 0x2f5a6a], [70, -1094.6, -PI / 2, 'm'], [-88, -1094.6, -PI / 2, 'b', 0xb0a58a], [100, -1085.5, PI / 2, 'k'], [16, -1165, 0, 'b', 0x1c2022], [-16, -1165, 0, 'b', 0x1c2022]];
    for (const [x, z, a, t, r] of L) donatim(this, x, z, (b, K) => { K.it(0, 0.05, 0); if (t === 'b') A.binek(K, r, 'VK ' + (Math.abs(x * z) | 0) % 9999); else if (t === 'm') A.minibus(K, 0x8b9a9e, TUR, 'VK 0070'); else A.kamyonet(K, 0x5f6c70, 'kasa', 'VK 3312'); K.cek(); b.carp(0, 0.9, 0, 1.8, 1.8, 4.4); }, { aci: a, y: Y0 + 0.02 });
  }

  /* ---------------- dik çatılı eski mahalle ---------------- */
  _mahalle() {
    const R = [0x6d5a48, 0x7a6a5a, 0x5a5f5a, 0x8a7a62]; let no = 1;
    for (const [x, z, a, kat, tur] of [[-84, -1128, 0, 2, 'tahta'], [-100, -1128, 0, 1, 'tas'], [-84, -1154, PI, 1, 'tahta'], [-101, -1154, PI, 2, 'tas'], [84, -1128, 0, 2, 'tahta'], [101, -1128, 0, 1, 'tahta'], [84, -1154, PI, 2, 'tas'], [101, -1154, PI, 1, 'tahta'], [-60, -1156, PI, 1, 'tas'], [60, -1156, PI, 1, 'tahta']]) { evKur(this, { x, z, aci: a, g: 9.4 + (no % 3) * 0.4, d: 8.8, kat, tur, renk: R[no % 4], cati: 'besik', egim: 1.05, catiRenk: [KAY, 0x474f55, 0x4a3f3a][no % 3], ay: no % 2 ? 1 : -1, no: no++, kepenk: [0x23414f, 0x7a3a2a, 0x3f5a3a][no % 3], ad: 'volkev' }); (this.evKapilari ??= []).push(new THREE.Vector3(x, Y0, z + (a ? -6.5 : 6.5))); }
    donatim(this, -92, -1141, (b, K) => { for (let i = -14; i <= 14; i += 2) for (const s of [-1, 1]) { K.kutu(0.08, 0.9, 0.08, i, 0.4, s * 7.4, 'tahta', 0x6d5a48); K.kutu(2, 0.08, 0.05, i + 1, 0.65, s * 7.4, 'tahta', 0x6d5a48); K.kutu(2, 0.08, 0.05, i + 1, 0.3, s * 7.4, 'tahta', 0x6d5a48); } }, { y: Y0 });
    for (const [x, z] of [[-92, -1141], [92, -1141], [-70, -1142], [70, -1142], [-112, -1118], [112, -1118], [-46, -1148], [46, -1148], [-140, -1120], [140, -1160], [-150, -1180], [-108, -1176], [108, -1178]]) agacEkle(x, Y0 - 0.1, z, 1.0 + (Math.abs(x) % 5) * 0.08, 3, x);
  }

  /* ---------------- piyade kışlası + cephanelik ---------------- */
  _kisla() {
    const cx = -166, cz = -1140; this.yatak = [];
    for (let i = 0; i < 3; i++) { const g = 30, d = 9.5, h = 3.1, b = new Yapi(this, { x: cx - 4, z: cz + 34 - i * 17, aci: 0, g, d, y: Y0 + 0.25, ad: 'volkkisla', gorus: 34, cukur: 0 }), D = { dis: 0x7f8a86, ic: 0xc9ccc0, tur: 'boyaSac', icTur: 'boya', k: 0.24, etek: { h: 0.7, tur: 'tas', renk: BETK } }, P = [-12, -7.5, -3, 3, 7.5, 12].map((m) => pen(m, 1.3)); b.temel({ tur: 'beton', renk: BETK, zemin: 'beton', zeminRenk: 0x8f918b, tavan: h }); b.kat(0, h, { on: [kapi(0, 1.7, { sacak: 'sac', lamba: true }), ...P], arka: P, sag: [kapi(0, 1.2, { sacak: 'sac' })], sol: [pen(0, 1.2)] }, D); b.basamak(0, d / 2 + 0.02, 0, 3); b.basamak(g / 2 + 0.02, 0, PI / 2, 2); if (i < 2) { for (let q = 0; q < 7; q++) { E.ranza(b, -13 + q * 3.6 + (q > 3 ? 1.6 : 0), -d / 2 + 1.35, 0, { sandik: q % 2 === 0 }); if (q !== 3) E.askerDolabi(b, -13 + q * 3.6 + (q > 3 ? 1.6 : 0), d / 2 - 0.5, PI, 3); } } else { for (let q = 0; q < 4; q++) { const x = -11 + q * 6 + (q > 1 ? 3 : 0); E.masa(b, x, 0, 0, { g: 3.2, d: 0.9, renk: 0x6d7476 }); E.bank(b, x, 1.0, PI, { g: 3 }); E.bank(b, x, -1.0, 0, { g: 3 }); } E.tezgah(b, 0, -d / 2 + 1.0, 0, 6, { renk: 0x5f6c70 }); E.soba(b, 13, 2.8, h, { ry: 0 }); } for (const x of [-9, 0, 9]) E.lamba(b, x, h, 0, { floresan: true, guc: 7, menzil: 10, isik: x === 0 }); b.besikCati(h, { mal: 'boyaSac', renk: KAY, egim: 0.55, duvar: 0x7f8a86, tur: 'boyaSac', sacak: 0.5 }); b.d.it(0, 0, d / 2, 0); b.tabela(b.d, -4.5, 2.7, 0.02, 3.4, 0.4, ['1. TABUR KOĞUŞU', '2. TABUR KOĞUŞU', 'YEMEKHANE'][i], TB); b.d.cek(); b.bitir(); this.siperler.push({ konum: b.dunya(-g / 2 - 0.9, 0, 0), yuksek: 2 }, { konum: b.dunya(g / 2 + 0.9, 0, 3.5), yuksek: 2 }); }
    /* içtima alanı */
    donatim(this, cx + 2, cz - 22, (b, K) => { K.kutu(36, 0.2, 20, 0, -0.04, 0, 'asfalt', 0x5f605e, { atla: 'alt' }); for (let i = 0; i < 7; i++) for (let q = 0; q < 4; q++) K.kutu(0.3, 0.01, 0.3, -12 + i * 4, 0.066, -6 + q * 4, 'saten', 0xece7da); K.kutu(5, 0.7, 3, 0, 0.35, -11.5, 'beton', BET); b.carp(0, 0.35, -11.5, 5, 0.7, 3); this._flama(K, 0, 3.4, -12.8, 2.4, 4.6); for (const s of [-1, 1]) K.cubuk([s * 1.5, 0.6, -12.85], [s * 1.5, 5.9, -12.85], 0.06, 'metal', 0x4a5256); }, { y: Y0, ad: 'ictima' });
    this.noktalar.kisla = new THREE.Vector3(cx + 14, Y0, cz - 6); this.noktalar.ictima = new THREE.Vector3(cx + 2, Y0, cz - 20);
    for (const [x, z, a] of [[-148, -1106, 0], [-142.5, -1106, 0], [-137, -1106, 0]]) donatim(this, x, z, (b, K) => { K.it(0, 0.05, 0); A.askeriKamyon(K, 'VK-A ' + Math.abs(x)); K.cek(); b.carp(0, 1.4, 0, 2.4, 2.8, 6.6); this.siperler.push({ konum: b.dunya(0, 0, 4.2), yuksek: 2 }); }, { aci: a, y: Y0 + 0.02 });
    /* cephanelik: toprak örtülü iki göz */
    for (let i = 0; i < 2; i++) { siperHangar(this, { x: cx - 16 + i * 17, z: -1210, aci: 0, y: Y0, g: 12, d: 14, h: 4.6, renk: BET, ortu: 0x4f5a45, no: 'C' + (i + 1) }); const X = cx - 16 + i * 17; donatim(this, X, -1212, (b, K) => { for (let q = 0; q < 10; q++) for (let r = 0; r < 2 + (q % 2); r++) { K.kutu(1.2, 0.42, 0.6, -3.6 + (q % 5) * 1.6, 0.3 + r * 0.44, q < 5 ? -3.4 : 0.4, 'saten', 0x4f5a45); K.kutu(0.5, 0.12, 0.01, -3.6 + (q % 5) * 1.6, 0.32 + r * 0.44, (q < 5 ? -3.4 : 0.4) + 0.31, 'saten', TUR); } b.carp(-0.4, 0.6, -3.4, 8, 1.3, 0.8); b.carp(-0.4, 0.6, 0.4, 8, 1.3, 0.8); }, { y: Y0 }); }
    this.tesisler.push({ id: 'cephane', ad: 'CEPHANELİK', konum: new THREE.Vector3(cx - 7.5, Y0, -1210), r: 16, can: 900, enCan: 900, isim: 'cephanelik' });
    this._citKapali(cx + 34, -1090, cx + 34, -1165); this._citKapali(cx + 34, -1182, cx + 34, -1224); this._ucaksavar(-118, -1224); }
  _citKapali(x0, z0, x1, z1) { const u = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(u / 12); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, X = x0 + (x1 - x0) * t, W = z0 + (z1 - z0) * t, L = u / n; donatim(this, X, W, (b, K) => { for (let q = -L / 2; q <= L / 2 + 0.01; q += L / 4) K.cubuk([q, -0.2, 0], [q, 2.4, 0], 0.045, 'metal', 0x5f6c70, { s: 5 }); for (const h of [0.2, 0.9, 1.6, 2.3]) K.kutu(L, 0.03, 0.03, 0, h, 0, 'metal', 0x5f6c70); for (let q = 0; q < L * 5; q++) K.kutu(0.012, 2.1, 0.012, -L / 2 + q * 0.2, 1.25, 0, 'metal', 0x7f8a8c); b.carp(0, 1.2, 0, L, 2.4, 0.15, { cam: true, tel: true }); }, { aci: Math.atan2(x1 - x0, z1 - z0) - PI / 2, y: Y0, ad: 'cit' }); } }

  /* ---------------- fabrika, akaryakıt sahası ---------------- */
  _sanayi() {
    buyukHangar(this, { x: 162, z: -1120, aci: -PI / 2, y: Y0 + 0.08, g: 34, d: 24, h: 8.5, renk: 0x7f8a86, tabela: 'DRENOVA ÇELİK · 2. AĞIR SANAYİ', yazi: TB, ic: (b) => { const I = b.i; for (let i = 0; i < 4; i++) { const x = -12 + i * 8; I.kutu(3.2, 1.6, 2.2, x, 0.8, -4, 'saten', 0x4a5a5f); I.silindir(0.8, 0.8, 1.4, x, 2.2, -4, 'metal', 0x6d7476, { s: 16 }); I.kutu(1.2, 0.5, 0.1, x + 0.6, 1.2, -2.85, 'saten', TUR); I.kutu(0.3, 0.2, 0.02, x - 0.9, 1.2, -2.88, 'isik', 0x57ff8a); b.carp(x, 1.2, -4, 3.2, 2.6, 2.2, { esya: true }); } I.kutu(26, 0.5, 1.2, 0, 0.7, 2, 'metal', 0x55605f); b.carp(0, 0.6, 2, 26, 1, 1.2, { esya: true }); for (let i = 0; i < 9; i++) I.silindir(0.14, 0.2, 0.9, -11 + i * 2.8, 1.4, 2, 'metal', 0xb08d4a, { s: 12 }); } });
    for (const z of [-1104, -1112]) donatim(this, 184, z, (b, K) => { K.torna([[2.0, 0], [1.7, 6], [1.35, 20], [1.45, 20.3], [1.45, 21]], 0, 0, 0, 'tugla', 0x8a5a48, { s: 22 }); for (const y of [16, 18.4]) K.silindir(1.56, 1.6, 0.9, 0, y, 0, 'siva', 0xd9d6cb, { s: 22 }); K.kure(0.14, 1.4, 21.1, 0, 'isik', 0xff3a2a); b.carp(0, 5, 0, 3.4, 10, 3.4); }, { y: Y0, ad: 'baca' }); this.bacalar = [new THREE.Vector3(184, Y0 + 21, -1104), new THREE.Vector3(184, Y0 + 21, -1112)];
    const T = []; donatim(this, 160, -1194, (b, K) => { for (let i = 0; i < 4; i++) { const x = (i % 2 - 0.5) * 15, z = (i > 1 ? 0.5 : -0.5) * 15; T.push(b.dunya(x, 2, z)); K.silindir(5, 5, 6.4, x, 3.2, z, 'saten', i % 3 ? 0xc9cdc9 : 0xb9bdb6, { s: 30 }); K.torna([[5, 0], [3, 0.7], [0, 0.95]], x, 6.4, z, 'saten', 0xb0b4ae, { s: 30 }); K.silindir(5.04, 5.04, 0.5, x, 4.8, z, 'saten', TUR, { s: 30, acik: true }); K.simit(4.9, 0.04, x, 7.3, z, 'metal', 0x6d7476, { rx: PI / 2, s: 28, k: 4 }); for (let q = 0; q < 14; q++) K.kutu(0.7, 0.04, 0.5, x + Math.cos(q * 0.2) * 5.35, 0.4 + q * 0.45, z + Math.sin(q * 0.2) * 5.35, 'metal', 0x6d7476, { ry: -q * 0.2 }); b.carp(x, 3.2, z, 8.8, 6.4, 8.8); K.cubuk([x, 0.5, z], [0, 0.5, z], 0.14, 'metal', 0x6d7476); } K.cubuk([0, 0.5, -8], [0, 0.5, 14], 0.18, 'metal', 0x6d7476); for (const s of [-1, 1]) { K.kutu(34, 0.8, 0.4, 0, 0.35, s * 17, 'beton', BET); K.kutu(0.4, 0.8, 34, s * 17, 0.35, 0, 'beton', BET); b.carp(0, 0.35, s * 17, 34, 0.8, 0.4); b.carp(s * 17, 0.35, 0, 0.4, 0.8, 34); } }, { y: Y0, ad: 'akaryakit' });
    this.tesisler.push({ id: 'yakit', ad: 'AKARYAKIT DEPOSU', konum: new THREE.Vector3(160, Y0, -1194), r: 17, can: 700, enCan: 700, noktalar: T }); donatim(this, 139, -1180, (b, K) => { K.it(0, 0.05, 0); A.askeriKamyon(K, 'VK-Y 7'); K.cek(); b.carp(0, 1.4, 0, 2.4, 2.8, 6.6); }, { y: Y0 }); this._ucaksavar(138, -1220);
  }

  /* ---------------- hava üssü ---------------- */
  _havaUssu() {
    const PZ = -1388, TZ = -1350; pistKur(this, { x0: -225, x1: 225, z: PZ, gen: 26, y: Y0, no: ['08', '26'], taksiZ: TZ, baglar: [-215, 0, 215] }); apronKur(this, { x: 0, z: -1324, g: 200, d: 40, y: Y0, renk: 0x93968f, cizgi: [[-70, -1320, -1344], [-44, -1320, -1344], [44, -1320, -1344], [70, -1320, -1344]] });
    const H = [-84, -60, 60, 84]; H.forEach((x, i) => siperHangar(this, { x, z: -1312, aci: PI, y: Y0, renk: BET, ortu: 0x4f5a55, no: String(i + 1) })); buyukHangar(this, { x: 132, z: -1314, aci: PI, y: Y0 + 0.08, g: 26, d: 20, h: 7.5, renk: 0x7f8a86, tabela: 'HELİKOPTER BAKIM', yazi: TB }); kuleKur(this, { x: -18, z: -1310, aci: PI, y: Y0 + 0.1, kat: 4, renk: 0xa7a9a3, serit: MAV, tabela: 'DRENOVA KULE' });
    donatim(this, 24, -1320, (b, K) => { K.silindir(9, 9, 0.24, 0, 0.0, 0, 'beton', 0x7d817c, { s: 36 }); K.simit(7.6, 0.14, 0, 0.13, 0, 'saten', TUR, { rx: PI / 2, s: 40, k: 4 }); for (const s of [-1, 1]) K.kutu(0.7, 0.01, 6, s * 2, 0.13, 0, 'saten', 0xece7da); K.kutu(3.4, 0.01, 0.7, 0, 0.13, 0, 'saten', 0xece7da); }, { y: Y0, ad: 'helipist' }); this.helipist = new THREE.Vector3(24, Y0 + 0.12, -1320);
    this.radar = radarKur(this, { x: -128, z: -1314, y: Y0, renk: TUR }); this.tulum = tulumKur(this, { x: 60, z: -1368, y: Y0 }); this.tesisler.push({ id: 'radar', ad: 'RADAR', konum: new THREE.Vector3(-128, Y0, -1314), r: 7, can: 420, enCan: 420 }, { id: 'viha', ad: 'İNSANSIZ UÇAK SAHASI', konum: new THREE.Vector3(-92, Y0, -1363), r: 14, can: 520, enCan: 520 });
    const y = Y0 + 0.05; this.meydanlar = [[-60, 0], [60, 1], [-84, 2], [84, 3]].map(([x]) => ({ y, x0: -225, x1: 225, z: PZ, yon: x < 0 ? 1 : -1, park: { x, z: -1312 }, cikis: x < 0 ? [[x, -1330], [x, TZ], [-206, TZ], [-215, TZ - 8], [-215, PZ + 8], [-205, PZ]] : [[x, -1330], [x, TZ], [206, TZ], [215, TZ - 8], [215, PZ + 8], [205, PZ]], donus: x < 0 ? [[206, PZ], [215, PZ + 8], [215, TZ - 8], [206, TZ], [x + 7, TZ], [x, TZ + 8], [x, -1312]] : [[-206, PZ], [-215, PZ + 8], [-215, TZ - 8], [-206, TZ], [x - 7, TZ], [x, TZ + 8], [x, -1312]] }));
    this.noktalar.ucus = new THREE.Vector3(-34, Y0, -1332); this._ucaksavar(-104, -1332); this._ucaksavar(108, -1336); for (const x of [-100, -30, 40, 104]) this._lamba(x, -1302, 0, -PI / 2);
    this._citKapali(-170, -1288, -14, -1288); this._citKapali(14, -1288, 170, -1288);
  }
  _ucaksavar(x, z) { (this.ucaksavarlar ??= []).push(ucaksavarKur(this, { x, z, y: Y0, renk: 0x4a5a5f })); }

  /* ---------------- telsiz direği ---------------- */
  _telsizTepesi() {
    const x = 60, z = -1260; donatim(this, x, z, (b, K) => { K.kutu(4, 0.5, 4, 0, 0.1, 0, 'beton', BETK); const H = 34, A = (y) => 1.3 * (1 - y / H * 0.72); for (let i = 0; i < 17; i++) { const y0 = i * 2 + 0.3, y1 = y0 + 2, a = A(y0), c = A(y1), C = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; for (let q = 0; q < 4; q++) { const P = C[q], Q = C[(q + 1) % 4], r = i % 4 < 2 ? 0xd9d6cb : TUR; K.cubuk([P[0] * a, y0, P[1] * a], [P[0] * c, y1, P[1] * c], 0.07, 'metal', r, { s: 5 }); K.cubuk([P[0] * a, y0, P[1] * a], [Q[0] * c, y1, Q[1] * c], 0.035, 'metal', r, { s: 4 }); K.cubuk([P[0] * c, y1, P[1] * c], [Q[0] * c, y1, Q[1] * c], 0.035, 'metal', r, { s: 4 }); } } K.kure(0.25, 0, H + 0.6, 0, 'isik', 0xff3a2a); K.cubuk([0, H - 1, 0], [0, H + 4, 0], 0.05, 'metal', 0xd9d6cb); for (const [y, a] of [[22, 0.4], [26, 2.4], [18, 4.2]]) { K.it(0, y, 0, a); K.torna([[0.001, 0], [0.5, 0.06], [0.9, 0.26]], 0, 0, 0.9, 'saten', 0xd9d6cb, { rx: PI / 2, s: 18 }); K.cek(); } b.carp(0, 6, 0, 3, 12, 3); }, { y: Y0, ad: 'direk' });
    donatim(this, x + 6, z, (b, K) => { K.kutu(4.4, 2.8, 3.4, 0, 1.4, 0, 'beton', BET, { dip: 0.8 }); K.kutu(4.8, 0.2, 3.8, 0, 2.9, 0, 'beton', BETK); K.kutu(1.0, 2.1, 0.06, -1, 1.05, 1.72, 'saten', 0x33454e); b.tabela(K, 0.9, 2.0, 1.71, 2, 0.3, 'DEVLET YAYIN KURUMU', TB); b.carp(0, 1.4, 0, 4.4, 2.8, 3.4); }, { y: Y0 }); this.tesisler.push({ id: 'telsiz', ad: 'TELSİZ DİREĞİ', konum: new THREE.Vector3(x, Y0, z), r: 7, can: 380, enCan: 380 });
  }

  etkilesimBul(k) { let en = null, u = 1e9; for (const e of this.etkilesimler) { const d = e.konum.distanceToSquared(k); if (d < e.yaricap ** 2 && d < u && Math.abs(e.konum.y - k.y) < 2) { u = d; en = e; } } return en; }

  /** Vurulan tesisin görünen yarası: is, devrik parça, duman noktası. */
  yaraAc(t) { if (t.yara) return; const g = new THREE.Group(), is = new THREE.Mesh(new THREE.CircleGeometry(t.r * 0.9, 28), new THREE.MeshBasicMaterial({ color: 0x0d0b09, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); is.rotation.x = -PI / 2; is.position.set(t.konum.x, t.konum.y + 0.12, t.konum.z); g.add(is); const mal = new THREE.MeshStandardMaterial({ color: 0x1f1c19, roughness: 1 }); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = t.r * (0.2 + (i * 7 % 10) / 14), m = new THREE.Mesh(new THREE.BoxGeometry(0.4 + (i % 4) * 0.5, 0.25 + (i % 3) * 0.3, 0.4 + (i % 5) * 0.35), mal); m.position.set(t.konum.x + Math.cos(a) * r, t.konum.y + 0.2, t.konum.z + Math.sin(a) * r); m.rotation.set(i, i * 2, i * 3); g.add(m); } this.nesne.add(g); t.yara = g; }
  yaraKapat(t) { if (!t.yara) return; this.nesne.remove(t.yara); t.yara.traverse((n) => { n.geometry?.dispose?.(); n.material?.dispose?.(); }); t.yara = null; }

  guncelle(dt, zaman, ruzgar = 0.6, gece = 0) {
    if (!this.nesne.visible) return; const rd = this.tesisler.find((t) => t.id === 'radar'); if (!(rd?.can <= 0)) this.radar.guncelle(dt); this.tulum.guncelle(dt, ruzgar); { const p = this.tesisler.find((t) => t.id === 'vpetrol'), S = this.sanayi; if (!this._ac) { this._ac = true; sanayiOynat(S); } for (const q of S.pompalar) q.guncelle(dt, p?.can > 0 ? 1 : 0); } this.bayrakMal.emissiveIntensity = 0.12 - 0.05 * gece;
    this.kumas ??= new Kumas(this.bayrak.geometry, 4.8, 3.2, 3); this.kumas.guncelle(dt, this.havaRuzgar ?? 0.3, this.bayrak);
  }
}

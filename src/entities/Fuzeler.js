/* ============================================================
   Fuzeler.js — FÜZE GÜCÜ

   Bozkır Füze Üssü'ndeki yedi rampayı yürütür: dolum, kolun
   kalkışı, geri sayım, uçuş, isabet. Üç yoldan atılır:

     · Atış masası (füze üssü): hedef haritadan ya da koordinatla
     · Ordu telsizi: rampada TEKNİSYEN varsa, uzaktan istek
     · Kendiliğinden: salonda KOORDİNATÖR varsa, baskında
       kalabalığa kendisi atış açar

   Teknisyen ve koordinatör kışlada kursla yetişir.
   Kendi sahamıza da atılır: düşman hattı geçtiyse masadan her yer
   vurulabilir, dost ya da sivil yakınsa masa uyarır. Telsizden ve
   koordinatörden istenen atış ise dostun ve sivilin üstüne açılmaz.
   ============================================================ */
import { ATOM_TESISI } from '../world/Nukleer.js';
import * as THREE from 'three';
import { haritadaMi } from '../world/Terrain.js';
import { DUMAN_UNI, DUMAN_GLSL, PUF_ADIM } from '../core/Hacim.js';
import { kistir, rastgele, isaretliRastgele, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { HILE } from '../core/HileDurumu.js';
import { FUZELER, FUZE_SIRASI, RAMPALAR, rampaGrubu, fuzeGrubu, fuzeSil } from './FuzeModel.js';
import { FUZE_USSU } from '../world/FuzeUssu.js';
import { Sehirli } from './Civilian.js';
import { FuzeArge } from './FuzeArge.js';
import { FuzeEtki } from './FuzeEtki.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), YUKARI = V(0, 1, 0), KB = V(0, 0, 0), PI = Math.PI;
export const KURSLAR = {
  teknisyen: { ad: 'Füze teknisyeni', sure: 75, fiyat: 1500, not: 'Bir rampanın başına geçer: dolumu neredeyse yarıya indirir, telsizle istenen atışı yapar.' },
  koordinator: { ad: 'Atış koordinatörü', sure: 120, fiyat: 3200, not: 'Atış salonunda oturur: baskında teknisyenli rampalara hedefi kendisi verir.' }
};
const ADLAR = ['Emre Taşkın', 'Selin Kaya', 'Burak Ünal', 'Derya Aksoy', 'Kerem Yurt', 'Nazlı Demir', 'Onur Çetin', 'Pelin Sarı', 'Tolga Erdem', 'Esra Bulut', 'Mert Koçak', 'Ceren Uysal', 'Hakan Doğru', 'Gizem Arı', 'Volkan Tunç', 'İrem Polat'];
const SOYADLAR = ['Aslan', 'Kurt', 'Yavuz', 'Özkan', 'Şimşek', 'Tekin', 'Karaca', 'Bozkurt', 'Sezer', 'Güneş', 'Acar', 'Ateş', 'Ekinci', 'Soylu', 'Turan'], KADIN_ILK = new Set(['Selin', 'Derya', 'Nazlı', 'Pelin', 'Esra', 'Ceren', 'Gizem', 'İrem']);
const KADIN = new Set(['Selin Kaya', 'Derya Aksoy', 'Nazlı Demir', 'Pelin Sarı', 'Esra Bulut', 'Ceren Uysal', 'Gizem Arı', 'İrem Polat']);
const TEKNISYEN_SOZ = ['Anlaşıldı komutanım, rampa sizin. Kalkıyor.', 'Koordinat girildi. Kulaklarınızı kapatın.', 'Tamamdır, hesap tuttu. Ateşliyorum.', 'Aldım. On saniyeye kalkar.', 'Rampa boş komutanım, çekilin önünden. Gidiyor.'];
const KOOR_SOZ = ['Kalabalığı gördüm, üstlerine bir tane bırakıyorum. Kafanızı eğin.', 'Orada toplandılar. Atıyorum komutanım, yaklaşmayın.', 'Hedef oturdu. Füze yolda.', 'Bunları ben alırım, siz soldakilere bakın.'];

/** Füze gövdesini verilen renge boyar; null özgün rengi geri getirir. */
const TB = new THREE.Color(), TC = new THREE.Color();
export function boya(g, renk) {
  g.traverse((n) => { const a = n.geometry?.attributes.color; if (!n.isMesh || !a) return; if (renk === null && !n.userData._rnk) return; if (!n.userData._rnk) { n.geometry = n.geometry.clone(); n.geometry.userData = {}; n.userData._rnk = n.geometry.attributes.color.array.slice(); } const c = n.geometry.attributes.color, o = n.userData._rnk, w = c.itemSize, s = c.normalized ? (o instanceof Uint8Array ? 255 : 65535) : 1; c.array.set(o); if (renk !== null) { TB.set(renk); for (let i = 0; i < c.count; i++) { TC.setRGB(o[i * w] / s, o[i * w + 1] / s, o[i * w + 2] / s); const L = TC.r * 0.3 + TC.g * 0.59 + TC.b * 0.11, k = L > 0.03 ? 0.86 : 0, q = 0.42 + Math.min(1.1, L * 1.5); c.setXYZ(i, TC.r + (TB.r * q - TC.r) * k, TC.g + (TB.g * q - TC.g) * k, TC.b + (TB.b * q - TC.b) * k); } } c.needsUpdate = true; });
}
/* ---------------- duman: hepsi tek çizim ---------------- */
class Duman {
  constructor(sahne, n = 1500, hacim = null) {
    this.n = n; this.i = 0; const g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.h = new Float32Array(n * 3); this.t = new Float32Array(n * 4).fill(-999); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aHiz', new THREE.BufferAttribute(this.h, 3)); g.setAttribute('aT', new THREE.BufferAttribute(this.t, 4)); for (const k of ['position', 'aHiz', 'aT']) g.attributes[k].setUsage(THREE.DynamicDrawUsage);
    this.u = { uZ: { value: 0 }, uH: { value: 600 }, uIsik: { value: new THREE.Color(1, 1, 1) }, uRuzgar: { value: 0.4 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec3 aHiz; attribute vec4 aT; uniform float uZ, uH, uRuzgar; varying float vA, vT, vR, vS, vU, vB;
        void main(){ float y = uZ - aT.x, k = y / aT.y; vT = k; vR = fract(aT.x * 7.31 + aT.z * 3.1) * 6.28; vS = aT.w; if (k < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
          float s = 1. - exp(-y * 1.7); vec3 p = position + aHiz * s / 1.7 + vec3(uRuzgar * y * .9, y * .22, 0.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v;
          float b = aT.z * (aT.w > .5 ? 1. - k * .75 : .35 + 1.5 * sqrt(k)); vU = -v.z; vB = b;
          #ifdef HACIMLI
          if (vS > .5) { gl_Position = vec4(2., 2., 2., 1.); return; } b *= 1.45;
          #elif defined(DUMANSIZ)
          if (vS < .5) { gl_Position = vec4(2., 2., 2., 1.); return; }
          #endif
          gl_PointSize = min(620., b * uH / max(.6, -v.z)); vA = (aT.w > .5 ? 1. : smoothstep(0., .05, k)) * pow(1. - k, 1.35) * smoothstep(.5, 3.5, -v.z); }`,
      fragmentShader: `uniform vec3 uIsik; varying float vA, vT, vR, vS, vU, vB;
        #ifdef HACIMLI
        ${DUMAN_GLSL}
        #endif
        float n(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); } float g(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(n(i), n(i + vec2(1., 0.)), f.x), mix(n(i + vec2(0., 1.)), n(i + 1.), f.x), f.y); }
        void main(){
          #ifdef HACIMLI
          { vec4 d = puf(vec2(gl_PointCoord.x, 1. - gl_PointCoord.y) * 2. - 1., fract(vR * .159), vT * 3., .3 + 1.1 * vA, mix(vec3(.16), vec3(.72, .70, .67), clamp(vS * 2., 0., 1.))) * min(1., vA * 1.9) * yumusakUc(vU, max(.2, vB * .3)); if (d.a < .004) discard; gl_FragColor = d; return; }
          #endif
          vec2 q = gl_PointCoord - .5; float c = cos(vR), s = sin(vR); q = mat2(c, -s, s, c) * q; float r = length(q) * 2.; float d = g(q * 5. + vR * 3.) * .6 + g(q * 11. + vR) * .4; float a = smoothstep(1., .15, r + (d - .5) * .75) * vA; if (a < .01) discard;
          if (vS > .5) { gl_FragColor = vec4(mix(vec3(9., 3.2, .7), vec3(3.2, .8, .16), clamp(vT * 1.6 + r * .5, 0., 1.)), a); return; }
          float ust = clamp(.62 - (gl_PointCoord.y - .5) * .9 + (d - .5) * .5, .25, 1.); vec3 k = mix(vec3(.20, .19, .18), vec3(.86, .84, .80), clamp(vS * 2., 0., 1.)); gl_FragColor = vec4(k * uIsik * ust, a * .82); }` });
    this.ag = new THREE.Points(g, m); this.ag.frustumCulled = false; this.ag.renderOrder = 6; this.ag.name = 'fuze-dumani'; this.ag.raycast = () => {}; this.ag.visible = false; sahne.add(this.ag);
    if (hacim) { m.defines = { DUMANSIZ: 1 }; const d = m.clone(); d.uniforms = Object.assign({}, this.u, DUMAN_UNI, { uH: { value: 300 } }); d.defines = { HACIMLI: 1, PUF: PUF_ADIM }; d.depthTest = false; d.blending = THREE.CustomBlending; d.blendSrc = THREE.OneFactor; d.blendDst = THREE.OneMinusSrcAlphaFactor; this.uH2 = d.uniforms.uH; this.ag2 = new THREE.Points(g, d); this.ag2.frustumCulled = false; this.ag2.visible = false; hacim.dumanSahnesi.add(this.ag2); }
  }
  /** tur: 1 alev, 0..0.5 dumanın açıklığı */
  ekle(x, y, z, vx, vy, vz, boy, sure, tur = 0.45) { const i = this.i = (this.i + 1) % this.n; this.p.set([x, y, z], i * 3); this.h.set([vx, vy, vz], i * 3); this.t.set([this.u.uZ.value, sure, boy, tur], i * 4); this.kirli = true; this.son = Math.max(this.son ?? 0, this.u.uZ.value + sure); }
  guncelle(dt, isik, h, ruzgar) { this.u.uZ.value += dt; this.u.uH.value = h; this.u.uIsik.value.copy(isik); this.u.uRuzgar.value = ruzgar; this.ag.visible = this.u.uZ.value < (this.son ?? 0); if (this.ag2) { this.ag2.visible = this.ag.visible; this.uH2.value = h / 2; } if (this.kirli) { this.kirli = false; for (const k of ['position', 'aHiz', 'aT']) this.geo.attributes[k].needsUpdate = true; } }
}

/* ============================================================ */
export class Fuzeler {
  constructor(cephe) {
    this.c = cephe; this.D = cephe.dunya; this.us = this.D.fuzeUssu; this.ucan = []; this.yangin = []; this.gecikme = []; this.uzmanlar = []; this.kurslar = []; this.gunluk = []; this.atilan = 0; this.otoAcik = true; this.otoBekle = 0; this.gunNo = 1;
    this.duman = new Duman(this.D.kok, 1500, this.D.motor.hacim); this.isik = new THREE.Color(1, 1, 1); this.rampa = {}; this.stok = {};
    for (const k of FUZE_SIRASI) { const Y = this.us.rampaYerleri[k], g = rampaGrubu(k); g.kok.position.copy(Y.konum); this.us.nesne.add(g.kok); g.kok.traverse((n) => { n.frustumCulled = true; }); this.rampa[k] = { k, ...g, durum: 'hazir', t: 0, yuk: g.yuk, kalan: g.yuk.length, teknisyen: null, yer: Y, yaw: 0, hYaw: 0 }; if (RAMPALAR[k].kanatGizle) for (const f of g.yuk) f.scale.set(0.36, 1, 1); this.D.motor?.golge?.hareketli?.add?.(g.kok); }
    this.arge = new FuzeArge(this); this.etki = new FuzeEtki(this); this._sifirStok(); this.halkalar = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ color: 0xe8dcc4, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -PI / 2; m.visible = false; this.D.kok.add(m); return { m, t: 9 }; }); this.is = []; 
  }
  _sifirStok() { this.stok = { dolu: 3, sahbaz: 3, kesisleme: 1, alaz: 2, zelzele: 1, tulpar: 1, gokboru: 2 }; }
  /** Yükseltmeler ve rampadaki tip işlenmiş değerler. r: atışı yapan rampa (füze aracıysa kendi kaydı). */
  F(k, r = this.rampa[k]) { return this.arge.deger(k, r === this.rampa[k] ? r?.tip : null); }
  get gorunur() { return this.us.nesne.visible; }
  not(m, tur = '') { this.gunluk.unshift({ m, tur, saat: this.D.zaman?.saatMetni ?? '' }); this.gunluk.length = Math.min(14, this.gunluk.length); this.degisti?.(); }

  /* ---------------- kural ---------------- */
  /** Hedef uygunsa null, değilse sebebi. */
  engel(k, x, z, { dost = true, yer = null, menzil = (yer ? this.arge.deger(k) : this.F(k)).menzil } = {}) {
    const F = yer ? this.arge.deger(k) : this.F(k), r = yer ?? this.rampa[k].yer.konum, d = Math.hypot(x - r.x, z - r.z); if (F.ucus === 'hava') return 'Gökbörü yer hedefine atılmaz, uçakları kendisi kovalar.'; if (!haritadaMi(x, z, 12)) return 'Orası dağların arkası, füze oraya gitmez.'; if (Math.abs(x - FUZE_USSU.x) < FUZE_USSU.g / 2 + 4 && Math.abs(z - FUZE_USSU.z) < FUZE_USSU.d / 2 + 4) return 'Orası füze üssü. Rampaların üstüne atılmaz.'; if (Math.abs(x - ATOM_TESISI.x) < ATOM_TESISI.g / 2 + F.R && Math.abs(z - ATOM_TESISI.z) < ATOM_TESISI.d / 2 + F.R) return 'Orası atom merkezi. Oraya atılmaz.';
    if (d > menzil) return `Menzil dışında: ${Math.round(d)} m, en çok ${menzil} m gider.`;
    const tesis = this.D.ulke.tesisler.some((t) => t.can < 1e8 && Math.hypot(t.konum.x - x, t.konum.z - z) < t.r + 6); if (dost && !tesis && Math.abs(x) < 116 && z < -1012 && z > -1176) return 'Orası Drenova\'nın mahalleleri, evler var.'; if (Math.hypot(x - 207, z + 1260) < 48) return 'Atom tesisi vurulmaz. Sızıntı bizim tarafa da gelir.';
    const o = this.c.oyuncu.konum; if (Math.hypot(o.x - x, o.z - z) < F.R + 5) return 'Hedef senin üstünde.'; if (dost) { const n = (this.c.birlik?.askerler ?? []).filter((a) => a.canli && a.sahadaMi && Math.hypot(a.konum.x - x, a.konum.z - z) < F.R + F.dagilim * 0.6).length; if (n) return `Hedefin yanında ${n} askerimiz var.`; if (z > 62) { const s = (this.c.halk?.siviller ?? []).filter((a) => a.canli !== false && a.konum && a.kok?.visible !== false && Math.hypot(a.konum.x - x, a.konum.z - z) < F.R + F.dagilim * 0.6).length; if (s) return `Hedefin yanında ${s} sivil var.`; } } return null;
  }

  /* ---------------- atış ---------------- */
  /** @returns {string|null} hata metni */
  ates(k, x, z, { kaynak = 'el', izle = false, kilit = null } = {}) {
    const r = this.rampa[k], F = this.F(k); const ag = kaynak === 'ag'; if (ag) { if (!['hazir', 'bos', 'dolum'].includes(r.durum)) return 'meşgul'; r.durum = 'hazir'; r.kalan = r.T.yuva.length; for (const f of r.yuk) f.visible = true; } const kl = ag ? null : this.c.kuvvet?.engel(k); if (kl) return kl; if (r.durum !== 'hazir') return { bos: 'Rampa boş.', dolum: 'Rampa hâlâ doluyor.' }[r.durum] ?? 'Rampa zaten atışta.'; const e = ag ? null : this.engel(k, x, z, { dost: kaynak !== 'el' }); if (e) return e;
    const y = this.D.yukseklik(x, z); Object.assign(r, { durum: 'kalkis', es: null, t: 0, hedef: V(x, y, z), kaynak, kilit }); r.hYaw = r.T.dik ? 0 : Math.atan2(-(x - r.yer.konum.x), -(z - r.yer.konum.z)); this.atilan++; this.not(kilit ? `${F.ad} kalkıyor. Kilit: ${kilit.ad.toLocaleLowerCase('tr-TR')}.` : `${F.ad} kalkıyor. Hedef ${this.c.harita?._izgaraReferansi(x, z) ?? ''}.`); ses.siren?.(r.yer.konum, 5); if (izle) this.izle(r); this.degisti?.(); if (this.c.online?.acik && kaynak !== 'ag') this.c.online.fuzem(k, x, z); return null;
  }
  /** Düğmeye basıldıktan kaç saniye sonra düşer? */
  _varis(k, x, z) { const F = this.F(k), r = this.rampa[k], d = Math.hypot(x - r.yer.konum.x, z - r.yer.konum.z); return r.T.sure + 3 + (F.ucus === 'balistik' ? 5 + d / 92 : F.ucus === 'seyir' ? 2.4 + d * 1.06 / 74 : 1.6 + d / 82) * (F.hizK ?? 1); }
  /**
   * Eşli atış: `on` hedefe `ard`dan `fark` saniye önce düşer. Savunma öndekine
   * dönerken arkadaki açıktan süzülebilir (HavaKalkani._es).
   * @returns {string|null} hata metni
   */
  ikili(on, ard, x, z, { fark = 1, izle = false, kilit = null } = {}) {
    if (on === ard) return 'İki ayrı rampa seç.'; for (const k of [on, ard]) { const kl = this.c.kuvvet?.engel(k); if (kl) return kl; if (this.rampa[k].durum !== 'hazir') return `${this.F(k).ad} rampası hazır değil.`; const e = this.engel(k, x, z, { dost: false }); if (e) return `${this.F(k).ad}: ${e}`; }
    const a = this._varis(on, x, z), b = this._varis(ard, x, z) - fark, en = Math.max(a, b), E = { fark, on: null, ard: null, son: null }; for (const [k, s, rol] of [[on, a, 'on'], [ard, b, 'ard']]) { const f = () => { if (!this.ates(k, kilit?.canli ? kilit.x : x, kilit?.canli ? kilit.z : z, { izle: izle && rol === 'ard', kilit })) this.rampa[k].es = { E, rol }; }; if (en - s < 0.05) f(); else this.gecikme.push({ s: en - s, is: f }); } return null;
  }
  /** İkisi de havadayken aradaki süreyi tam ayarlar. */
  _eslestir(m, r) { const q = r.es; if (!q || m.F.ucus === 'hava' || (q.rol === 'on' ? q.E.on : q.E.ard)) return; const E = q.E; E[q.rol] = m; m.es = E; m.rol = q.rol; const o = q.rol === 'on' ? E.ard : E.on; if (!o || o.bitti) return; const kal = o.T - o.t + (q.rol === 'on' ? -E.fark : E.fark); if (kal > m.T * 0.7 && kal < m.T * 1.5) m.T = kal; }
  /** Hazır rampaların hepsi: aynı anda düşecek biçimde sırayla kalkar. @returns {number} */
  salvo(x, z, izinli = null, kilit = null) {
    const L = FUZE_SIRASI.filter((k) => k !== 'gokboru' && this.rampa[k].durum === 'hazir' && (!izinli || izinli.includes(k)) && !this.engel(k, x, z, { dost: false })).map((k) => ({ k, s: this._varis(k, x, z) - (this.F(k).yem ? 2.5 : 0) })); if (!L.length) return 0; const en = Math.max(...L.map((q) => q.s)); for (const q of L) { const f = () => this.ates(q.k, kilit?.canli ? kilit.x : x, kilit?.canli ? kilit.z : z, { kilit }); if (en - q.s < 0.1) f(); else this.gecikme.push({ s: en - q.s, is: f }); } return L.length;
  }
  /** Telsizden istek: başında teknisyen gerekir. */
  istek(k, x, z) { const r = this.rampa[k]; if (!r.teknisyen) return `${this.F(k).ad} rampasında teknisyen yok. Kışladaki Yüzbaşı İlker hemen gönderir.`; const e = this.ates(k, x, z, { kaynak: 'telsiz' }); if (e) return e; setTimeout(() => this.c.hud.birlikSesi?.(r.teknisyen.ad, rastgeleSec(TEKNISYEN_SOZ)), 700); return null; }

  yukle(k) { const kl = this.c.kuvvet?.engel(k); if (kl) return kl; const r = this.rampa[k], t = r.sonraki && this.arge.tip(r.sonraki) ? r.sonraki : null, a = t ?? k; if (r.durum !== 'bos') return 'Rampa boş değil.'; if (!(this.stok[a] > 0)) return 'Depoda yok.'; this.stok[a]--; r.tip = t; r.durum = 'dolum'; r.t = 0; this._boya(r); this.degisti?.(); return null; }
  /** Rampaya başka tip ister: doluysa eskisi depoya iner. */
  tipSec(k, tip) { const r = this.rampa[k]; if (r.sonraki === tip && (r.tip ?? null) === tip) return; r.sonraki = tip; if (r.durum === 'hazir' && (r.tip ?? null) !== tip && this.stok[tip ?? k] > 0) { this.stok[r.tip ?? k] = (this.stok[r.tip ?? k] ?? 0) + 1; for (const f of r.yuk) f.visible = false; r.durum = 'bos'; r.t = 0; this.yukle(k); } this.degisti?.(); }
  /** Yeni tipin rengi gövdeye işlenir. */
  _boya(r) { const t = r.tip ? this.arge.tip(r.tip) : null; for (const f of r.yuk) boya(f, t?.renk ?? null); }
  dolumSure(r) { return this.F(r.k, r).dolum * (r.teknisyen ? 0.55 : 1) * (HILE.fuzeSinirsiz ? 0.08 : 1); }
/** Depoya giriş yalnız fabrikadandır: sipariş verir. */
  satinAl(k, tip = null, sessiz = false) { const e = this.c.fabrika.ismarla(k, tip); if (!e && !sessiz) ses.arayuz('satin'); return e; }

  /* ---------------- kurs ve görev ---------------- */
  kursAc(tur) { const K = KURSLAR[tur]; if (this.kurslar.length >= 3) return 'Kursta yer yok, biri bitsin.'; if (this.uzmanlar.length + this.kurslar.length >= 10) return 'Kadro dolu.'; if (!oyun.paraHarca(K.fiyat)) return 'Paran yetmiyor.'; const al = new Set([...this.uzmanlar, ...this.kurslar].map((u) => u.ad)), ad = rastgeleSec(ADLAR.filter((a) => !al.has(a))); this.kurslar.push({ tur, ad, kalan: K.sure }); this.not(`${ad} kursa başladı: ${K.ad.toLocaleLowerCase('tr-TR')}.`); return null; }
  get bosRampa() { return FUZE_SIRASI.filter((k) => !this.rampa[k].teknisyen).length; }
  _yeniAd() { const al = new Set([...this.uzmanlar, ...this.kurslar].map((u) => u.ad)), b = ADLAR.filter((a) => !al.has(a)); if (b.length) return rastgeleSec(b); for (let i = 0; i < 60; i++) { const q = rastgeleSec(ADLAR).split(' ')[0] + ' ' + rastgeleSec(SOYADLAR); if (!al.has(q)) { if (KADIN_ILK.has(q.split(' ')[0])) KADIN.add(q); return q; } } return null; }
  /** Kışladan doğrudan sevk: boş rampa varsa başına geçer, yoksa yedekte bekler. */
  uzmanGonder(tur, n = 1) {
    const L = []; for (let i = 0; i < n && this.uzmanlar.length < 26; i++) { const ad = this._yeniAd(); if (!ad) break; const u = { tur, ad, yer: null }; this.uzmanlar.push(u); L.push(u); if (tur === 'koordinator') { if (!this.koordinator) this.gorevVer(u, 'salon'); else this._npc(u); } else { const k = FUZE_SIRASI.find((q) => !this.rampa[q].teknisyen); if (k) this.gorevVer(u, k); else this._npc(u); } } this.degisti?.(); return L;
  }
  /** Kurs beklemeden uzman (hile paneli). */
  uzmanEkle(tur) { const al = new Set([...this.uzmanlar, ...this.kurslar].map((u) => u.ad)), ad = ADLAR.find((a) => !al.has(a)); if (!ad) return null; const u = { tur, ad, yer: null }; this.uzmanlar.push(u); this._npc(u); return u; }
  gorevVer(u, k) { if (u.yer && this.rampa[u.yer]?.teknisyen === u) this.rampa[u.yer].teknisyen = null; if (this.koordinator === u) this.koordinator = null; u.yer = null; if (k === 'salon') { if (this.koordinator) this.koordinator.yer = null; this.koordinator = u; u.yer = 'salon'; } else if (k) { const r = this.rampa[k]; if (r.teknisyen) r.teknisyen.yer = null; r.teknisyen = u; u.yer = k; } this._npc(u); for (const q of this.uzmanlar) if (!q.yer) this._npc(q); this.not(k ? `${u.ad} göreve geçti: ${k === 'salon' ? 'atış salonu' : FUZELER[k].ad + ' rampası'}.` : `${u.ad} beklemeye alındı.`); }
  /** Uzmanın sahadaki kendisi. */
  _npc(u) {
    const Y = this.us, i = this.uzmanlar.indexOf(u); let k, yaw; if (u.yer === 'salon') { k = Y.koordinatorYeri.konum; yaw = Y.koordinatorYeri.yaw; } else if (u.yer) { k = Y.rampaYerleri[u.yer].teknisyen; const r = Y.rampaYerleri[u.yer].konum; yaw = Math.atan2(r.x - k.x, r.z - k.z); } else { k = Y.merkezKapi.clone().add(V(3 + (i % 6) * 1.1, 0, 1 + ((i / 6) | 0) * 1.2)); k.y = this.D.yukseklik(k.x, k.z); yaw = PI; }
    if (!u.npc) { const kisi = uzmanKisisi(u); u.npc = new Sehirli(KADIN.has(u.ad) ? 'kadin' : 'isci', this.D, { kisi, yer: { konum: k.clone(), yaw, dukkan: 'fuze' } }); u.npc.dogur(k); u.npc.uzman = u; this.D.kok.add(u.npc.kok); this.c.halk?.siviller.push(u.npc); } u.npc.yer.konum.copy(k); u.npc.yer.yaw = yaw; u.npc.konum.copy(k); u.npc.yaw = u.npc.hedefYaw = yaw;
  }

  /* ---------------- uçuş yolu ---------------- */
  _yol(k, P0, eksen, h, F = this.arge.deger(k)) {
    const d = Math.hypot(h.x - P0.x, h.z - P0.z), geri = V(P0.x - h.x, 0, P0.z - h.z).normalize(), bez = (a, b, c, e) => (u) => { const q = 1 - u; return V(0, 0, 0).addScaledVector(a, q * q * q).addScaledVector(b, 3 * q * q * u).addScaledVector(c, 3 * q * u * u).addScaledVector(e, u * u * u); };
    if (F.ucus === 'balistik') { const H = kistir(d * 0.55, 150, 560); return { f: bez(P0, V(P0.x, P0.y + H * 1.05, P0.z), V(h.x, h.y + H * 1.15, h.z).addScaledVector(geri, d * 0.10), h), T: 5 + d / 125, us: 1.55 }; }
    if (F.ucus === 'seyir') {
      const P = [P0.clone(), P0.clone().addScaledVector(eksen, 16), P0.clone().addScaledVector(eksen, 38)], b = P[2], dx = h.x - b.x, dz = h.z - b.z, u = Math.hypot(dx, dz), n = Math.max(4, Math.round(u / 26)); for (let i = 1; i < n - 1; i++) { const t = i / n, x = b.x + dx * t + Math.sin(t * PI * 2) * 14, z = b.z + dz * t; let y = -99; for (const q of [0, 14, 28]) y = Math.max(y, this.D.yukseklik(x + dx / u * q, z + dz / u * q)); P.push(V(x, y + 19, z)); } P.push(V(h.x, h.y + 34, h.z).addScaledVector(geri, 26), h.clone()); const e = new THREE.CatmullRomCurve3(P, false, 'centripetal'); e.arcLengthDivisions = 260; return { f: (t) => e.getPointAt(t), T: 2.4 + e.getLength() / 74, us: 1.22 };
    }
    return { f: bez(P0, P0.clone().addScaledVector(eksen, d * 0.42), V(h.x, h.y + d * 0.42, h.z).addScaledVector(geri, d * 0.16), h), T: 1.6 + d / 105, us: 1.3 };
  }
  _firlat(r, no) {
    const F = this.F(r.k, r), f = r.yuk[no]; if (!f) return; f.updateWorldMatrix(true, true); const P0 = f.getWorldPosition(V()), q = f.getWorldQuaternion(new THREE.Quaternion()), ek = YUKARI.clone().applyQuaternion(q), h = r.hedef.clone(), K = r.kilit?.canli && F.ucus !== 'hava' ? r.kilit : null, gudum = K && r.k !== 'dolu'; f.visible = false;
    /* kilitliyse hedefin varış anındaki yerine çıkar */ if (K) { let T = 6; for (let i = 0; i < 3; i++) { K.tahmin(T, h); T = this._yol(r.k, P0, ek, h, F).T * (F.hizK ?? 1); } }
    if (F.dagilim) { const a = Math.random() * 6.283, m = Math.sqrt(Math.random()) * F.dagilim * (gudum ? 0.3 : 1); h.x += Math.cos(a) * m; h.z += Math.sin(a) * m; } h.y = this.D.yukseklik(h.x, h.z); const nesne = fuzeGrubu(r.k); if (F.renk !== undefined) boya(nesne, F.renk); if (r.olcek) nesne.scale.setScalar(r.olcek); nesne.position.copy(P0); nesne.quaternion.copy(q); this.D.kok.add(nesne);
    const m = { k: r.k, F, nesne, h, p: P0.clone(), yon: ek, t: 0, son: P0.clone(), L: F.L, no, kaynak: r.kaynak, ucak: r.ucak, vuruldu: r.vuruldu, iska: r.iska }; if (F.ucus === 'hava') { m.hiz = ek.clone().multiplyScalar(30); m.T = r.kaynak === 'elle' ? 22 : 9; if (r.kaynak === 'elle') { m.elle = true; m.yaw = Math.atan2(-ek.x, -ek.z); m.pitch = 0.9; m.v = 34; } } else { Object.assign(m, this._yol(r.k, P0, ek, h, F)); if (F.hizK) m.T *= F.hizK; if (gudum) Object.assign(m, { kilit: K, h0: h.clone(), of: V(), sap: h.clone().sub(K.tahmin(m.T)) }); this._eslestir(m, r); } this.ucan.push(m); m.ses = r.k === 'dolu' && no > 2 ? null : ses.fuzeKalkis?.(P0, F.r > 0.4 ? 1.5 : F.r > 0.2 ? 1 : 0.6); this._kalkisDumani(P0, ek, F, r.k === 'dolu' ? 0.3 : 1); const u = this.c.oyuncu.konum.distanceTo(P0); if (u < 130) this.c.oyuncu.sarsintiEkle(kistir((F.r > 0.4 ? 1.5 : 0.7) - u / 90, 0.05, 1.3)); if (this.kam?.r === r && !this.kam.m) { this.kam.m = m; this.kam.t = 0; }
    this.c.havaDestegi.patlamaIsigi?.position.copy(P0).setY(P0.y + 1.5); if (this.c.havaDestegi.patlamaIsigi) this.c.havaDestegi.patlamaIsigi.intensity = 160;
  }
  _kalkisDumani(p, e, F, g = 1) { const n = Math.round((F.r > 0.4 ? 70 : 34) * g), yy = this.D.yukseklik(p.x, p.z) + 0.5; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = rastgele(3, 15) * (F.r > 0.4 ? 1.5 : 1); this.duman.ekle(p.x - e.x * 1.5, yy, p.z - e.z * 1.5, Math.cos(a) * v - e.x * 9, rastgele(0.4, 4), Math.sin(a) * v - e.z * 9, rastgele(3, 8) * (F.r > 0.4 ? 1.5 : 1), rastgele(5, 10), rastgele(0.38, 0.5)); } for (let i = 0; i < n / 3; i++) this.duman.ekle(p.x, p.y, p.z, -e.x * rastgele(8, 22) + isaretliRastgele(3), -e.y * rastgele(8, 22), -e.z * rastgele(8, 22) + isaretliRastgele(3), rastgele(1, 3), rastgele(0.25, 0.7), 1); }

  /* ---------------- isabet ---------------- */
  _isabet(m) {
    if (m.ag) { /* çevrimiçi tesis: görüntüsü ve hasarı başkasının işi */ this.D.kok.remove(m.nesne); fuzeSil(m.nesne); m.ses?.(); m.ag(); return; }
    if (m.F.ozel === 'girdap' && !m.sonra) { this.D.kok.remove(m.nesne); fuzeSil(m.nesne); m.ses?.(); this.etki.girdap(m.h, m.F, () => this._isabet({ ...m, sonra: true, nesne: new THREE.Group(), ses: null })); return; }
    const { F, h: p } = m, c = this.c, R = F.R, o = c.oyuncu; this.D.kok.remove(m.nesne); fuzeSil(m.nesne); m.ses?.(); const adet = F.adet;
    const vur = () => {
      c.havaDestegi._patlamaEfekti(p, R * (F.ozel === 'ayaz' ? 0.22 : F.ozel === 'simsek' ? 0.6 : m.k === 'dolu' ? 0.9 : 1.15)); if (p.distanceTo(o.konum) < 420) c._patlama?.(p, R);
      const dmg = F.hasar / (m.k === 'sahbaz' ? 1.25 : 1); c.yikim?.vur(p, F.hasar * (m.k === 'dolu' ? 2.6 : 5.5)); if (p.z < -920) c.maresal?.vurus(p, R, dmg); else if (p.x < -160) c.kasraq?.tunel.vurus(p, R); const v = c.dalgalar.alanHasari(p, R, dmg, {}), olu = v.filter((q) => q.sonuc?.oldurdu); for (const q of olu) c._dusmanOldu?.(q.dusman, m.F.ad.toLocaleLowerCase('tr-TR'), false);
      let dost = 0; for (const a of c.birlik?.askerler ?? []) if (a.canli && a.durumKodu === 'gorevde' && !a.siginakIzni && !(a._bs && a.gizli)) { const u = a.konum.distanceTo(p); if (u < R * 0.85) { dost++; a._vuran?.(F.hasar * 0.4 * (1 - u / R), p, 'patlama'); } } const u = o.konum.distanceTo(p); if (u < 220) o.sarsintiEkle(kistir((R > 15 ? 2.0 : 1.4) - u / (R > 15 ? 130 : 75), 0.05, 1.6)); if (u < R && !o.siginakta) o.hasarAl(Math.min(170, F.hasar * 0.4) * (1 - u / R), p.clone(), 'patlama');
      if (!m.parca && F.ozel === 'ayaz') this.etki.ayaz(p, F); else if (!m.parca && F.ozel === 'simsek') this.etki.yildirimlar(p, F); else if (!m.parca && F.ozel === 'suru') this.etki.suruHedef(p, F.parcaN, F.cekim).forEach((h, i) => { h.y = this.D.yukseklik(h.x, h.z); this.gecikme.push({ s: 0.12 + i * 0.11, is: () => this._isabet({ ...m, h, p: h, parca: true, nesne: new THREE.Group(), ses: null, no: 99 }) }); });
      if (F.emp) this._sustur(p, F.emp); if (F.salkim && !m.parca) { const n = F.salkim - 1; for (let i = 0; i < n; i++) { const q = i / n * 6.283 + Math.random(), u = F.yayilim * (0.6 + Math.random() * 0.5), h = V(p.x + Math.cos(q) * u, 0, p.z + Math.sin(q) * u); h.y = this.D.yukseklik(h.x, h.z); this.gecikme.push({ s: 0.16 + i * 0.17, is: () => this._isabet({ ...m, h, p: h, parca: true, nesne: new THREE.Group(), ses: null, no: 99 }) }); } }
      this._isYap(p, R * 0.42); if (F.yangin) this.yangin.push({ p: p.clone(), R: R * 0.72, kalan: F.yangin, s: 0 }); if (R > 15) { const q = this.halkalar.reduce((x, y) => (x.t > y.t ? x : y)); q.t = 0; q.m.position.copy(p).setY(p.y + 0.6); q.R = R * 2.6; }
      this.sonuc ??= { olen: 0, vuran: 0, dost: 0, ad: F.ad, s: 0 }; Object.assign(this.sonuc, { olen: this.sonuc.olen + olu.length, vuran: this.sonuc.vuran + v.length, dost: this.sonuc.dost + dost, ad: F.ad, s: m.no >= adet - 1 ? 0.6 : 2.5, z: p.z, x: p.x });
    };
    if (m.k === 'zelzele') { /* önce toprağı deler */ this.duman.ekle(p.x, p.y + 0.5, p.z, 0, 6, 0, 5, 2, 0.2); ses.isabet?.('toprak', p); this.gecikme.push({ s: 0.55, is: () => { vur(); const u = o.konum.distanceTo(p); o.sarsintiEkle(kistir(1.6 - u / 700, 0.35, 1.6)); for (let i = 0; i < 40; i++) this.duman.ekle(p.x + isaretliRastgele(3), p.y, p.z + isaretliRastgele(3), isaretliRastgele(4), rastgele(12, 34), isaretliRastgele(4), rastgele(3, 7), rastgele(3, 7), 0.16); } }); } else vur();
  }
  /** Elektriği keser: tesisler susar, uçaklar kalkamaz, zırhlılar durur. */
  _sustur(p, R) { const c = this.c, M = c.maresal; let n = 0; if (p.z < -920 && Math.hypot(p.x, p.z + 1200) < R + 160) { c.kalkan?.sustur(100); n++; } for (const t of M?.u.tesisler ?? []) if (t.enCan && t.can > 0 && ['radar', 'telsiz'].includes(t.id) && Math.hypot(t.konum.x - p.x, t.konum.z - p.z) < R) { M.tesisVur(t, 1e6); n++; } for (const j of M?.havaAraclari ?? []) if (j?.hazir && Math.hypot(j.p.x - p.x, j.p.z - p.z) < R) { j.yenilemeSure = Math.max(j.yenilemeSure ?? 0, 420); n++; } for (const a of c.filo?.liste ?? []) if (a.volk && a.canli && Math.hypot(a.p.x - p.x, a.p.z - p.z) < R) { a.v = 0; a.gorev = null; a.kum.gaz = 0; a.hasarAl(200); n++; } for (const d of c.dalgalar.aktifDusmanlar) if (d.canli && d.konum.distanceTo(p) < R * 0.4) d.bastirilma = 1; if (n) c.hud.bildirim('KARAYEL ESTİ', `${n} hedefin elektriği gitti`, 'basari', 4200, 'emp'); }
  _isYap(p, r) { let q = this.is.length < 9 ? null : this.is.shift(); if (!q) { q = new THREE.Mesh(new THREE.CircleGeometry(1, 26), this._isMal ??= new THREE.MeshBasicMaterial({ color: 0x0d0b09, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, map: this._isDoku() })); q.rotation.x = -PI / 2; q.raycast = () => {}; this.D.kok.add(q); } q.position.copy(p).setY(p.y + 0.08); q.scale.setScalar(r * 1.7); q.rotation.z = Math.random() * 6; this.is.push(q); }
  _isDoku() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), s = g.createRadialGradient(64, 64, 4, 64, 64, 64); s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(0.45, 'rgba(255,255,255,.8)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }

  /* ---------------- füzeyi izleme ---------------- */
  izle(r) { (this._gok ??= V()).copy(this.D.gokyuzu.nesne.position); this.kam = { r, m: null, t: 0, bas: this.D.motor.kamera.fov }; this.c.hud.goster(false); this.c.motor.silahGizle = true; this.c._fuzeIzle = this.c.girdi.sustur = true; }
  izlemeBitir() { if (!this.kam) return; this.kam = null; this.elleYazi(false); this.D.gokyuzu.nesne.position.copy(this._gok); this.D._bolgeSayac = 0; this.c._fuzeIzle = this.c.girdi.sustur = false; this.c.motor.silahGizle = this.c.silahGizliMi(); if (this.c.aktif && !this.c.bitti) this.c.hud.goster(true); this.izlemeBitti?.(); }
  kameraUygula(dt) {
    const K = this.kam; if (!K) return; const k = this.D.motor.kamera, m = K.m; K.t += dt; if (m?.elle) { this._elleKamera(k, m, dt); return; } if (!m) { const T = K.r.T, y = K.r.yer.konum, D = T.dik ? 17 : 10, a = 0.75 + K.t * 0.05; k.position.set(y.x + Math.sin(a) * D, y.y + (T.dik ? 4.2 : 2.4), y.z + Math.cos(a) * D * 0.9); k.lookAt(y.x, y.y + (T.dik ? 5.2 : 2.1), y.z - 1); (K.g ??= V()).copy(k.position); this._kamSon(k); return; }
    K.g ??= k.position.clone(); K.b ??= m.p.clone(); const bitti = m.bitti; if (bitti) { K.s = (K.s ?? 0) + dt; k.position.copy(K.g); if (K.s < 0.9) { const q = (0.9 - K.s) * (m.F.R > 15 ? 0.5 : 0.24); k.position.x += isaretliRastgele(q); k.position.y += isaretliRastgele(q); } k.lookAt(m.h.x, m.h.y + 2 + K.s * 1.5, m.h.z); this._kamSon(k); if (K.s > 2.9) this.izlemeBitir(); return; }
    const kal = m.T - m.t; if (K.t < 1.7) { K.b.lerp(m.p, 1 - Math.exp(-7 * dt)); } else if (kal < 1.5) { if (!K.son) { K.son = true; const g = m.h, a = Math.atan2(m.yon.x, m.yon.z) + 0.8, u = m.F.R * 2.3 + 14; K.g.set(g.x + Math.sin(a) * u, g.y + 7 + m.F.R * 0.35, g.z + Math.cos(a) * u); const yy = this.D.yukseklik(K.g.x, K.g.z) + 3; if (K.g.y < yy) K.g.y = yy; } K.b.lerp(kal < 0.5 ? m.h : m.p, 1 - Math.exp(-9 * dt)); } else { const ar = m.yon.clone().multiplyScalar(-(m.F.L * 1.7 + 4)); K.g.lerp(m.p.clone().add(ar).add(V(m.yon.z * 2.6, 2.4, -m.yon.x * 2.6)), 1 - Math.exp(-6 * dt)); const yy = this.D.yukseklik(K.g.x, K.g.z) + 1.5; if (K.g.y < yy) K.g.y = yy; K.b.lerp(m.p.clone().addScaledVector(m.yon, m.F.L * 0.7), 1 - Math.exp(-9 * dt)); }
    k.position.copy(K.g); k.lookAt(K.b); this._kamSon(k);
  }
  /** Gök kubbesi ve uzak bölgeler oyuncuyu değil, bu gözü izlesin. */
  _kamSon(k) { k.updateMatrixWorld(true); this.D.gokyuzu.nesne.position.copy(k.position); this.D._bolgeSayac = 0; this.D._bolgeleriSec(0, k.position); }

  /* ---------------- her kare ---------------- */
  guncelle(dt) {
    this.etki.guncelle(dt);
    const c = this.c, z = this.D.zaman; const g = 1 - (z?.geceOrani ?? 0) * 0.86; this.isik.setRGB(g, g * 0.98, g * (0.94 + (z?.geceOrani ?? 0) * 0.2)); this.duman.guncelle(dt, this.isik, (c.motor.hedef?.height ?? 900) * (c.motor._oran ?? 1) * 0.9, z?.aktifHava?.ruzgar ?? 0.3);
    for (const q of [...this.gecikme]) if ((q.s -= dt) <= 0) { this.gecikme.splice(this.gecikme.indexOf(q), 1); q.is(); }
    for (const k of FUZE_SIRASI) this._rampaGuncelle(this.rampa[k], dt); for (const m of [...this.ucan]) this._ucusGuncelle(m, dt); this._yanginlar(dt);
    for (const h of this.halkalar) { h.t += dt; const u = h.t / 0.9; h.m.visible = u < 1; if (u < 1) { h.m.scale.setScalar(Math.max(0.1, h.R * Math.sqrt(u))); h.m.material.opacity = 0.5 * (1 - u); } }
    if (this.sonuc && (this.sonuc.s -= dt) <= 0) { const s = this.sonuc; this.sonuc = null; const t = s.olen ? `${s.olen} hedef etkisiz` : s.vuran ? `${s.vuran} hedef yaralı` : s.z < -920 ? 'Hedefe düştü' : 'İsabet yok'; this.not(`${s.ad} düştü. ${t}.${s.dost ? ` ${s.dost} askerimiz etkilendi!` : ''}`, s.dost ? 'kotu' : s.olen ? 'iyi' : ''); c.hud.bildirim(s.ad, t + (s.dost ? ` · DİKKAT, ${s.dost} askerimiz de etkilendi` : ''), s.dost ? 'tehlike' : s.olen ? 'basari' : '', 3600, 'fuze'); }
    for (const q of [...this.kurslar]) if ((q.kalan -= dt) <= 0) { this.kurslar.splice(this.kurslar.indexOf(q), 1); const u = { tur: q.tur, ad: q.ad, yer: null }; this.uzmanlar.push(u); this._npc(u); const n = KURSLAR[q.tur].ad; c.hud.bildirim('KURS BİTTİ', `${q.ad} artık ${n.toLocaleLowerCase('tr-TR')}, füze üssünde görev bekliyor`, 'basari', 5200, 'kurs'); this.not(`${q.ad} kursu bitirdi.`, 'iyi'); }
    if ((c.takvim?.gun ?? 1) !== this.gunNo) { this.gunNo = c.takvim.gun; this.stok.dolu++; this.stok.sahbaz++; if (this.gunNo % 2) this.stok.alaz++; if (this.gunNo % 3 === 0) { this.stok.kesisleme++; this.stok.gokboru++; } this.not('Günlük füze ikmali depoya girdi.'); }
    this.arge.guncelle(dt);
    if ((this._oto = (this._oto ?? 0) - dt) <= 0) { this._oto = 1; this.otoBekle -= 1; this._otomatik(); this._havaSavunma(); }
  }
  _rampaGuncelle(r, dt) {
    const T = r.T, F = this.F(r.k, r), G = r.durum; r.t += dt; let kol = null, kapak = 0;
    if (G === 'bos') { if ((r.teknisyen || r.k === 'gokboru') && this.stok[r.k] > 0) this.yukle(r.k); if (HILE.fuzeSinirsiz) { this.stok[r.k]++; this.yukle(r.k); } }
    else if (G === 'dolum') { const S = this.dolumSure(r), n = T.yuva.length; for (let i = 0; i < n; i++) { const a = r.t / S * n > i + 0.5; if (a !== r.yuk[i].visible) { r.yuk[i].visible = a; if (a && this.gorunur) ses.sarjor?.('tak', r.yer.konum); } } if (r.t >= S) { r.durum = 'hazir'; r.t = 0; r.kalan = n; for (const f of r.yuk) f.visible = true; this.not(`${F.ad} rampası dolu, atışa hazır.`, 'iyi'); } }
    else if (G === 'kalkis') { const u = kistir(r.t / T.sure, 0, 1), s = u * u * (3 - 2 * u); kol = T.dinlen + (T.atis - T.dinlen) * s; kapak = kistir(r.t / 1.2, 0, 1); if (((r.t * 1.5) | 0) !== r._tk && this.c.oyuncu.konum.distanceTo(r.yer.konum) < 120) { r._tk = (r.t * 1.5) | 0; ses.isabet?.('metal', r.yer.konum); } if (u >= 1) { r.durum = 'sayim'; r.t = 0; r.atildi = 0; } }
    else if (G === 'sayim') { kol = T.atis; kapak = 1; if ((r.t | 0) !== r._sn) { r._sn = r.t | 0; if (this.c.oyuncu.konum.distanceTo(r.yer.konum) < 140 || this.kam) ses.arayuz('gez'); } if (F.r > 0.4 && r.t > 1.4) { const p = r.yer.konum; this.duman.ekle(p.x + isaretliRastgele(1.4), p.y + 1, p.z + isaretliRastgele(1.4) + 0.9, isaretliRastgele(5), rastgele(0.2, 1.5), isaretliRastgele(5), rastgele(1.5, 3.4), rastgele(1.5, 3), 0.5); } if (r.t >= 3) { r.durum = 'atis'; r.t = 0; } }
    else if (G === 'atis') { kol = T.atis; kapak = 1; const ger = Math.min(F.adet, 1 + Math.floor(r.t / Math.max(0.01, F.ara || 9))); while (r.atildi < ger) { this._firlat(r, r.k === 'gokboru' ? r.yuk.findIndex((f) => f.visible) : r.atildi); r.atildi++; } if (r.atildi >= F.adet && r.t > F.ara * F.adet + 1.6) { r.durum = 'inis'; r.t = 0; this.degisti?.(); } }
    else if (G === 'inis') { const u = kistir(r.t / T.sure, 0, 1), s = u * u * (3 - 2 * u); kol = T.atis + (T.dinlen - T.atis) * s; kapak = 1 - u; if (u >= 1) { if (r.k === 'gokboru' && r.yuk.some((f) => f.visible)) r.durum = 'hazir'; else r.durum = 'bos'; r.t = 0; r.hYaw = 0; r.ucak = null; this.degisti?.(); } }
    if (!this.gorunur && G !== 'atis' && G !== 'sayim') return; if (kol !== null) r.kol.rotation.x = kol; else if (r.kol.rotation.x !== T.dinlen) r.kol.rotation.x = T.dinlen; if (r.kapak) r.kapak.rotation.x = kapak * T.kapak.ac; const f = Math.atan2(Math.sin(r.hYaw - r.tabla.rotation.y), Math.cos(r.hYaw - r.tabla.rotation.y)); if (Math.abs(f) > 0.0005) r.tabla.rotation.y += f * Math.min(1, dt * 1.6);
    if (r.k !== 'gokboru' || !r.ucak) return; r.hYaw = Math.atan2(-(r.ucak.p.x - r.yer.konum.x), -(r.ucak.p.z - r.yer.konum.z));
  }
  _ucusGuncelle(m, dt) {
    m.t += dt; const F = m.F; let p; if (m.bitti) return; if (m.elle) { this._elleUcus(m, dt); return; }
    if (F.ucus === 'hava') { const a = m.ucak; if (!a || !a.canli || !a.havada || m.t > m.T) { this._sil(m); return; } const h = a.p.clone().sub(m.p), u = h.length(), hz = a.fuze ? kistir(40 + m.t * 130, 40, 330) : kistir(40 + m.t * 60, 40, 190); if (a.hizV) h.addScaledVector(a.hizV, Math.min(3, u / Math.max(80, hz + 40))); m.hiz.lerp(h.normalize().multiplyScalar(hz), 1 - Math.exp(-(a.fuze ? 5.5 : 3.4) * dt)); p = m.p.clone().addScaledVector(m.hiz, dt); if (u < 9 + m.hiz.length() * dt + (a.fuze ? a.hizV.length() * dt + 4 : 0)) { this.c.havaDestegi._patlamaEfekti(m.iska ? p : a.p, m.iska ? 5 : 9, { hava: true }); if (m.iska) { m.vuruldu?.(); this._sil(m); return; } a.hasarAl(a.fuze || Math.random() < 0.82 ? F.hasar : 160); m.vuruldu?.(); for (let i = 0; i < 18; i++) this.duman.ekle(a.p.x, a.p.y, a.p.z, isaretliRastgele(9), isaretliRastgele(9), isaretliRastgele(9), rastgele(2, 6), rastgele(1.5, 4), 0.15); this._sil(m); return; } }
    else { const t = kistir(m.t / m.T, 0, 1); p = m.f(t ** m.us); /* güdüm: hedef kaydıkça yol da kayar */ if (m.kilit) { if (m.kilit.canli) { m.kilit.tahmin(m.T - m.t, KB).add(m.sap).sub(m.h0); m.of.lerp(KB, 1 - Math.exp(-(t > 0.8 ? 9 : 4) * dt)); } const w = kistir((t - 0.15) / 0.72, 0, 1), q = w * w * (3 - 2 * w); p.addScaledVector(m.of, q); m.h.copy(m.h0).add(m.of); m.h.y = this.D.yukseklik(m.h.x, m.h.z); } if (!m.islik && m.T - m.t < 1.35) { m.islik = true; if (m.no % 3 === 0) ses.dusenMermi?.(m.h); } if (t >= 1) { m.p.copy(m.h); m.bitti = true; this.ucan.splice(this.ucan.indexOf(m), 1); this._isabet(m); return; } }
    const d = p.clone().sub(m.p), u = d.length(); if (u > 1e-4) { m.yon.copy(d).divideScalar(u); m.nesne.quaternion.setFromUnitVectors(YUKARI, m.yon); if (m.k === 'tulpar' || m.k === 'dolu') m.nesne.rotateY(m.t * 0.8); } m.p.copy(p); m.nesne.position.copy(p); m.ses?.(p, m.t < m.T * 0.4 ? 1 : 0.55);
    /* iz: yol aldıkça bırakılır; seyirde ince, balistikte itki bitince kesilir */
    const itki = F.ucus === 'balistik' ? m.t < m.T * 0.45 : F.ucus === 'roket' ? m.t < m.T * 0.62 : true, adim = m.k === 'dolu' ? 2.6 : F.ucus === 'seyir' ? 7 : 3.4; let y = m.son.distanceTo(p); if (!itki) { m.son.copy(p); return; } while (y > adim) { m.son.addScaledVector(d.copy(p).sub(m.son).normalize(), adim); y -= adim; this.duman.ekle(m.son.x + isaretliRastgele(0.3), m.son.y + isaretliRastgele(0.3), m.son.z + isaretliRastgele(0.3), -m.yon.x * 4 + isaretliRastgele(0.8), -m.yon.y * 4, -m.yon.z * 4 + isaretliRastgele(0.8), (m.k === 'dolu' ? 2 : 0.8 + F.r * 7) * (F.ucus === 'seyir' ? 0.5 : 1) * rastgele(0.8, 1.2), m.k === 'dolu' ? 3 : F.ucus === 'seyir' ? 2.2 : rastgele(5, 8), F.ucus === 'seyir' ? 0.4 : 0.48); }
    for (let i = 0; i < 2; i++) this.duman.ekle(p.x - m.yon.x * 0.4, p.y - m.yon.y * 0.4, p.z - m.yon.z * 0.4, -m.yon.x * rastgele(14, 30), -m.yon.y * rastgele(14, 30), -m.yon.z * rastgele(14, 30), F.r * rastgele(3.4, 6), rastgele(0.09, 0.2), 1);
  }
  /* ---------------- Gökbörü elle ---------------- */
  /** Kilitlenebilecek hava hedefleri, yakından uzağa. */
  havaHedefleri() { const p = this.rampa.gokboru.yer.konum, M = this.F('gokboru').menzil; return [...(this.c.maresal?.jetler ?? []).map((a) => [a, 'Volkarya uçağı']), ...(this.c.maresal?.heliler ?? []).map((a) => [a, 'Kuzgun helikopteri']), ...(this.c.dusmanFuze?.ucan ?? []).map((a) => [a, 'Düşman füzesi'])].filter(([a]) => a.canli && a.havada && a.p).map(([a, ad]) => ({ a, ad, u: Math.hypot(a.p.x - p.x, a.p.z - p.z) })).sort((x, y) => x.u - y.u).map((q) => ({ ...q, var: q.u < M })); }
  gokboruKilit(a) { const r = this.rampa.gokboru; if (r.durum !== 'hazir') return 'Rampa hazır değil.'; if (!a?.canli || !a.havada) return 'Hedef gitti.'; Object.assign(r, { durum: 'kalkis', t: 0, hedef: a.p.clone(), ucak: a, kaynak: 'el' }); this.not('Gökbörü kilitlendi, kalkıyor.'); this.degisti?.(); return null; }
  /** Kameralı güdüm: füzeyi fareyle sen götürürsün. */
  gokboruElle() { const r = this.rampa.gokboru; if (r.durum !== 'hazir') return 'Rampa hazır değil.'; Object.assign(r, { durum: 'kalkis', t: r.T.sure * 0.4, hedef: V(0, 60, 0), ucak: null, kaynak: 'elle' }); this.izle(r); this.elleYazi(true); this.degisti?.(); return null; }
  elleYazi(ac) { const n = document.querySelector('#fuze-izle'); if (n) n.innerHTML = ac ? '<b>Fareyle yönlendir</b><kbd>Tık</kbd> Patlat <kbd>Esc</kbd> Bırak' : '<kbd>Boşluk</kbd> Geri dön'; if (!ac) document.querySelector('#gb-hedef')?.classList.remove('acik'); }
  elleGirdi(dx, dy, g) { const m = this.kam?.m; if (!m?.elle || m.bitti) return false; m.yaw -= dx * 0.0021; m.pitch = kistir(m.pitch - dy * 0.0021, -1.35, 1.35); if (g.bubasildi.has('Mouse0') || g.bubasildi.has('Space')) { this._ellePatla(m, null); return true; } return true; }
  _elleUcus(m, dt) {
    m.v = Math.min(150, m.v + dt * (m.t < 1.2 ? 26 : 62)); const c = Math.cos(m.pitch), h = V(-Math.sin(m.yaw) * c, Math.sin(m.pitch), -Math.cos(m.yaw) * c); m.yon.lerp(h, 1 - Math.exp(-(m.t < 0.8 ? 1.5 : 5) * dt)).normalize(); m.p.addScaledVector(m.yon, m.v * dt); m.nesne.position.copy(m.p); m.nesne.quaternion.setFromUnitVectors(YUKARI, m.yon); m.ses?.(m.p, 1);
    this.duman.ekle(m.p.x, m.p.y, m.p.z, -m.yon.x * 14, -m.yon.y * 14, -m.yon.z * 14, 1.6, 2.6, 0.48); this.duman.ekle(m.p.x - m.yon.x, m.p.y - m.yon.y, m.p.z - m.yon.z, -m.yon.x * 24, -m.yon.y * 24, -m.yon.z * 24, 1.0, 0.14, 1);
    const H = this.havaHedefleri().sort((a, b) => a.a.p.distanceToSquared(m.p) - b.a.p.distanceToSquared(m.p))[0]; m.yakin = H ?? null; if (H && H.a.p.distanceTo(m.p) < 12 + m.v * dt) { this._ellePatla(m, H.a); return; } if (m.p.y < this.D.yukseklik(m.p.x, m.p.z) + 0.6 || m.t > m.T || Math.abs(m.p.x) > 1600 || m.p.z < -1700 || m.p.z > 620) this._ellePatla(m, null);
  }
  _ellePatla(m, a) { if (m.bitti) return; const p = m.p.clone(), yer = p.y - this.D.yukseklik(p.x, p.z); m.h = p.clone(); this.c.havaDestegi._patlamaEfekti(p, 10, { hava: yer > 6 }); if (a) { a.hasarAl(5000); this.c.hud.bildirim('TAM İSABET', 'Gökbörü hedefi buldu', 'basari', 3600, 'fuze'); } else { const H = m.yakin?.a; if (H && H.p.distanceTo(p) < 26) { H.hasarAl(1400); this.c.hud.bildirim('YAKINDA PATLADI', 'Hedef ağır yaralı', 'basari', 3200, 'fuze'); } if (yer < 7) { for (const q of this.c.dalgalar.alanHasari(p, 9, 240, {})) if (q.sonuc?.oldurdu) this.c._dusmanOldu?.(q.dusman, 'gökbörü', false); this.c.yikim?.vur(p, 700); if (p.z < -920) this.c.maresal?.vurus(p, 9, 240); this._isYap(p, 4); } } this._sil(m); if (this.kam?.m === m) this.kam.s = 0; }
  _elleKamera(k, m, dt) { const K = this.kam; if (m.bitti) { K.s = (K.s ?? 0) + dt; k.lookAt(m.h.x, m.h.y, m.h.z); this._kamSon(k); if (K.s > 1.8) this.izlemeBitir(); return; } const g = m.p.clone().addScaledVector(m.yon, -6.5).add(V(0, 1.5, 0)); (K.g ??= g.clone()).lerp(g, 1 - Math.exp(-14 * dt)); k.position.copy(K.g); const b = m.p.clone().addScaledVector(m.yon, 40); k.lookAt(b.x, b.y, b.z); this._kamSon(k);
    const n = document.querySelector('#gb-hedef'), H = m.yakin; if (!n) return; if (!H) { n.classList.remove('acik'); return; } const q = H.a.p.clone().project(k), arka = q.z > 1; n.classList.add('acik'); n.style.left = kistir(arka ? (q.x > 0 ? 0.04 : 0.96) : q.x * 0.5 + 0.5, 0.04, 0.96) * 100 + '%'; n.style.top = kistir(arka ? 0.9 : 0.5 - q.y * 0.5, 0.06, 0.92) * 100 + '%'; n.textContent = `${H.ad}  ${Math.round(H.a.p.distanceTo(m.p))} m`; }
  _sil(m) { m.bitti = true; this.ucan.splice(this.ucan.indexOf(m), 1); this.D.kok.remove(m.nesne); fuzeSil(m.nesne); m.ses?.(); }
  _yanginlar(dt) {
    for (const y of [...this.yangin]) { y.kalan -= dt; if (y.kalan <= 0) { this.yangin.splice(this.yangin.indexOf(y), 1); continue; } const n = y.kalan < 3 ? 0.4 : 1; if (Math.random() < dt * 46 * n) { const a = Math.random() * 6.283, u = Math.sqrt(Math.random()) * y.R, x = y.p.x + Math.cos(a) * u, z = y.p.z + Math.sin(a) * u, yy = this.D.yukseklik(x, z); this.duman.ekle(x, yy + 0.3, z, isaretliRastgele(0.8), rastgele(2.5, 6), isaretliRastgele(0.8), rastgele(1.4, 3.4), rastgele(0.5, 1.1), 1); if (Math.random() < 0.4) this.duman.ekle(x, yy + 2, z, isaretliRastgele(1), rastgele(3, 6), isaretliRastgele(1), rastgele(3, 7), rastgele(3, 6), 0.06); }
      if ((y.s -= dt) <= 0) { y.s = 0.5; const v = this.c.dalgalar.alanHasari(y.p, y.R, 34, {}); for (const q of v) if (q.sonuc?.oldurdu) this.c._dusmanOldu?.(q.dusman, y.el ? 'molotof' : 'alaz', false); const o = this.c.oyuncu; if (o.konum.distanceTo(y.p) < y.R && !o.siginakta) o.hasarAl(9, y.p.clone(), 'yanma'); for (const a of this.c.birlik?.askerler ?? []) if (a.canli && a.durumKodu === 'gorevde' && a.konum.distanceTo(y.p) < y.R) a._vuran?.(8, y.p, 'patlama'); } }
  }

  /* ---------------- kendiliğinden destek ---------------- */
  _otomatik() {
    if (!this.koordinator || !this.otoAcik || this.otoBekle > 0) return; const L = this.c.dalgalar.aktifDusmanlar.filter((d) => d.canli && !d.garnizon && d.konum.z < 500 && d.konum.z > -190), icerde = L.some((d) => d.konum.z > 62); if (L.length < (icerde ? 2 : 3)) return;
    const sira = L.length >= 7 ? ['dolu', 'alaz', 'sahbaz'] : ['sahbaz', 'alaz', 'dolu']; for (const k of sira) { const r = this.rampa[k]; if (!r.teknisyen || r.durum !== 'hazir') continue; const F = FUZELER[k]; let en = null, n = 0; for (const d of L) { const q = L.filter((e) => Math.hypot(e.konum.x - d.konum.x, e.konum.z - d.konum.z) < F.R).length; if (q > n && !this.engel(k, d.konum.x, d.konum.z)) { n = q; en = d; } } if (!en || n < (k === 'sahbaz' || icerde ? 2 : 3)) continue;
      /* füze varana kadar yürüyecekleri kadar öne */ const t = 8, h = en.hiz ?? V(0, 0, 0), x = en.konum.x + kistir(h.x * t * 0.6, -9, 9), z = en.konum.z + kistir(h.z * t * 0.6, -9, 9), e2 = this.engel(k, x, z); if (this.ates(k, e2 ? en.konum.x : x, e2 ? en.konum.z : z, { kaynak: 'oto' })) continue; this.otoBekle = 24; this.c.hud.birlikSesi?.(this.koordinator.ad, rastgeleSec(KOOR_SOZ)); return; }
  }
  _havaSavunma() { const r = this.rampa.gokboru; if (r.durum !== 'hazir' || this.agKapali || (this.agKapali !== false && !(this.c.kuvvet?.acik('gokboru') ?? true))) return; const p = r.yer.konum, a = [...(this.c.dusmanFuze?.ucan ?? []).filter((q) => q.t > q.T * 0.34), ...(this.c.maresal?.havaAraclari ?? [])].find((q) => q?.canli && q.havada && (q.fuze || q.p.z > -150) && Math.hypot(q.p.x - p.x, q.p.z - p.z) < this.F('gokboru').menzil && !this.ucan.some((m) => m.ucak === q)); if (!a) return; Object.assign(r, { durum: 'kalkis', t: 0, hedef: a.p.clone(), ucak: a, kaynak: 'oto' }); this.c.hud.birlikSesi?.(r.teknisyen?.ad ?? 'Gökbörü rampası', a.fuze ? 'Füze geliyor, Gökbörü karşılıyor.' : 'Uçak gördüm, Gökbörü peşinde.'); }

  /* ---------------- kayıt ---------------- */
  durumuVer() { return { s: this.stok, r: Object.fromEntries(FUZE_SIRASI.map((k) => { const r = this.rampa[k]; return [k, ['hazir', 'kalkis', 'sayim'].includes(r.durum) ? r.yuk.filter((f) => f.visible).length : r.durum === 'dolum' ? -1 : 0]; })), u: this.uzmanlar.map((u) => [u.tur, u.ad, u.yer]), k: this.kurslar.map((q) => [q.tur, q.ad, Math.round(q.kalan)]), g: this.gunNo, o: this.otoAcik, a: this.atilan, ar: this.arge.durumuVer(), tp: Object.fromEntries(FUZE_SIRASI.map((k) => [k, [this.rampa[k].tip ?? null, this.rampa[k].sonraki ?? null]])) }; }
  durumuYukle(d) {
    this.sifirla(); if (!d) return; this.arge.durumuYukle(d.ar); for (const k of FUZE_SIRASI) { [this.rampa[k].tip, this.rampa[k].sonraki] = d.tp?.[k] ?? [null, null]; this._boya(this.rampa[k]); } Object.assign(this.stok, d.s); this.gunNo = d.g ?? 1; this.otoAcik = d.o ?? true; this.atilan = d.a ?? 0; for (const k of FUZE_SIRASI) { const n = d.r?.[k] ?? RAMPALAR[k].yuva.length, r = this.rampa[k]; r.yuk.forEach((f, i) => { f.visible = i < n; }); if (n === -1) { r.durum = 'dolum'; r.t = 0; } else if (!n) r.durum = 'bos'; }
    this.kurslar = (d.k ?? []).map(([tur, ad, kalan]) => ({ tur, ad, kalan })); for (const [tur, ad, yer] of d.u ?? []) { const u = { tur, ad, yer: null }; this.uzmanlar.push(u); if (yer) { this.gorevVer(u, yer); } else this._npc(u); } this.gunluk.length = 0;
  }
  sifirla() { this.izlemeBitir(); this.etki.sifirla(); for (const m of [...this.ucan]) this._sil(m); this.yangin.length = this.gecikme.length = this.kurslar.length = 0; for (const u of this.uzmanlar) if (u.npc) { this.D.kok.remove(u.npc.kok); const L = this.c.halk?.siviller, i = L?.indexOf(u.npc) ?? -1; if (i >= 0) L.splice(i, 1); u.npc.yikim?.(); } this.uzmanlar.length = 0; this.koordinator = null; this.arge?.sifirla(); for (const k of FUZE_SIRASI) { this.rampa[k].tip = this.rampa[k].sonraki = null; this._boya(this.rampa[k]); } this._sifirStok(); for (const k of FUZE_SIRASI) { const r = this.rampa[k]; Object.assign(r, { durum: 'hazir', t: 0, teknisyen: null, hYaw: 0, ucak: null }); r.kol.rotation.x = r.T.dinlen; r.tabla.rotation.y = 0; if (r.kapak) r.kapak.rotation.x = 0; for (const f of r.yuk) f.visible = true; } }
}
void FUZE_USSU;

/** Uzmanın yüzü ve sözü. */
function uzmanKisisi(u) {
  const kadin = KADIN.has(u.ad), koor = u.tur === 'koordinator', ilk = u.ad.split(' ')[0];
  return { k: 'uzman-' + u.ad, ad: u.ad, tur: kadin ? 'kadin' : 'isci', gor: { asker: true, kadin, ust: koor ? '#4c5a66' : '#5b6244', bere: koor ? '#23415a' : '#3a3d38', sac: ['#2b1d14', '#19130e', '#4a3322'][ilk.length % 3], sacTip: ilk.length % 2 },
    tanis: koor ? [`Komutanım, ben ${ilk}. Koordinatör. Yüzbaşı yolladı. Nereye otururum?`] : [`${ilk} ben komutanım, teknisyen. Hangi rampadayım, onu söyleyin yeter.`],
    selam: { her: koor ? ['Buyurun komutanım. Ekran açık, bakabilirsiniz.', 'Hoş geldiniz. Bir şey mi var?'] : ['Komutanım. Elim yağlı, tokalaşmayayım.', 'Rampada sorun yok komutanım.', 'Kolay gelsin demenize gerek yok, kolay zaten.'] },
    konular: [
      { k: 'nasil', s: 'Nasıl gidiyor burası?', a: koor ? ['İyi. Bir baskın var bir yok, araları çay.', 'Yalnız kalabalık gelirlerse beklemiyorum, basıyorum. Bilginiz olsun.'] : ['İyi komutanım. Dolum işi sıkıcı, gerisi güzel.', 'Akşamları tel örgünün oradan rüzgâr geliyor, üşüyoruz biraz. O kadar.'], y: ['Aynı komutanım. İş var, yapıyoruz.', 'Bugün sakin.'] },
      { k: 'is', s: 'Tam olarak ne yapıyorsun?', a: koor ? ['Hat sıkışınca nerede toplandıklarına bakıyorum, uygun rampaya koordinat geçiyorum. Rampada teknisyen yoksa elim kolum bağlı tabii.', 'Sizinkiler yakındaysa atmam. O konuda rahat olun.'] : ['Füze gidince yenisini takıyorum. Tek başıma kırk dakikalık işti, alıştım, şimdi yarısı.', 'Telsizden isterseniz ben atıyorum, buraya kadar yürümeyin boşuna.'], y: [koor ? 'Nerede toplanıyorlarsa orayı veriyorum, o kadar.' : 'Tak, bağla, çekil. Üç kelime.'] },
      { k: 'korku', s: 'Korkutuyor mu bunların yanında durmak?', a: ['İlk hafta uyuyamadım. Şimdi yanında simit yiyorum, düşünün.', 'Annem bilmiyor bu arada. Depocu sanıyor.'], y: ['Alıştım artık komutanım.'] }
    ], veda: ['Sağ olun komutanım.', 'Kolay gelsin size de.'] };
}

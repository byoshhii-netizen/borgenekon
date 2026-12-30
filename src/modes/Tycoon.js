/* ============================================================
   Tycoon.js — ARSANI BÜYÜT, PARAN AKSIN

   Yerdeki yeşil kareye bas, parası yetiyorsa makine gökten iner ve
   hemen çalışır. Ocak bandın üstüne mal döker, mal makinelerden
   geçtikçe değerlenir, kasaya düşer. Altın kareye bas, kasadaki
   para cebine geçer. Muhasebeci tutunca o da kendiliğinden gelir.
   Hiç paran yoksa kayaya vur: Her vuruş para eder.
   Hepsi alınınca aynı arsa seviye seviye gelişir: Hiçbir şey
   sökülmez, her seviyede kazancın kalıcı artar.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele, SERBEST } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { oyun } from '../core/GameState.js';
import { parcaGrubu } from '../world/SanayiParca.js';
import { ARSA, BANT_Y, HAT, KASA_X, PARCALAR, TOPLA_Z, malAgi } from '../world/Arsa.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), BIR = V(1, 1, 1), A = V();
const TL = (n) => Math.floor(n).toLocaleString('tr-TR') + ' ₺', HIZ = 2.6;
/* fiyat, önce alınması gereken, kare yeri [x, z] (yerel), getirdiği */
export const ALIM = {
  a1: { ad: 'Bor ocağı', f: 0, sart: [], yer: [1.5, -23], ocak: 15, h: 'A', ek: 'bantA' }, a2: { ad: 'İkinci ocak', f: 150, sart: ['a1'], yer: [1.5, -19], ocak: 15, h: 'A' }, y1: { ad: 'Yıkama', f: 400, sart: ['a2'], yer: [0.6, -5], kat: 1.5, h: 'A' }, a3: { ad: 'Üçüncü ocak', f: 900, sart: ['y1'], yer: [1.5, -15], ocak: 25, h: 'A' },
  cit: { ad: 'Çit ve kapı', f: 700, sart: ['y1'], yer: [-21, -7], pay: 0.05 }, y2: { ad: 'Eritme fırını', f: 2000, sart: ['a3'], yer: [0.5, 1.5], kat: 1.6, h: 'A' }, muhasebe: { ad: 'Muhasebeci', not: 'Kasa kendiliğinden cebine akar', f: 2600, sart: ['y2'], yer: [-13.5, 20.2], oto: true }, a4: { ad: 'Derin ocak', f: 3800, sart: ['y2'], yer: [1.5, -11], ocak: 35, h: 'A' }, isik: { ad: 'Projektörler', f: 3000, sart: ['cit', 'y2'], yer: [-18, -26], pay: 0.05 }, y3: { ad: 'Pres', f: 7000, sart: ['a4'], yer: [0.6, 8], kat: 1.5, h: 'A' },
  b1: { ad: 'Petrol hattı', f: 9000, sart: ['y3'], yer: [9.7, -22], ocak: 30, h: 'B', ek: 'bantB' }, rampa: { ad: 'Yükleme rampası', f: 11000, sart: ['b1'], yer: [-10.6, -18], pay: 0.1 }, b2: { ad: 'İkinci pompa', f: 13000, sart: ['b1'], yer: [9.7, -17.6], ocak: 30, h: 'B' }, r1: { ad: 'Damıtma', f: 18000, sart: ['b2'], yer: [8.6, -5], kat: 1.5, h: 'B' }, cati: { ad: 'Hangar çatısı', f: 20000, sart: ['r1'], yer: [-4, -25], pay: 0.1 }, b3: { ad: 'Üçüncü pompa', f: 26000, sart: ['r1'], yer: [9.7, -13.2], ocak: 50, h: 'B' }, r2: { ad: 'Rafineri', f: 36000, sart: ['b3'], yer: [8.5, 4], kat: 1.6, h: 'B' },
  c1: { ad: 'Zırh hattı', f: 48000, sart: ['r2'], yer: [17.6, -20], ocak: 100, h: 'C', ek: 'bantC' }, ofis: { ad: 'İdare binası', f: 55000, sart: ['c1'], yer: [-16, 6.4], pay: 0.15 }, k1: { ad: 'Kaynak hattı', f: 62000, sart: ['c1'], yer: [16.6, -4], kat: 1.5, h: 'C' }, c2: { ad: 'İkinci tezgâh', f: 80000, sart: ['k1'], yer: [17.6, -14], ocak: 160, h: 'C' }, k2: { ad: 'Boyama', f: 105000, sart: ['c2'], yer: [16.6, 5], kat: 1.5, h: 'C' }
};
const SURE = { A: 2, B: 2.5, C: 4 }, MAKINE = { A: ['y1', 'y2', 'y3'], B: ['r1', 'r2'], C: ['k1', 'k2'] }, MALLAR = { A: ['cevher', 'temiz', 'kulce', 'levha'], B: ['varil', 'varil2', 'varil3'], C: ['plaka', 'zirh', 'boyali'] }, TOPLA = [-9.4, TOPLA_Z], SEVIYE = [-7, 5], EN_KAT = 5;
/** Arsanın 2. seviyeden 6. seviyeye bedelleri. */
export const GELISTIR = [90000, 150000, 240000, 360000, 520000];
const HEPSI = Object.keys(ALIM);

const VS = 'varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
export class Tycoon {
  constructor(c) { this.c = c; this.D = c.dunya; this.S = c.dunya.arsa; this.G = {}; this.K = {}; this.mal = []; this.kok = new THREE.Group(); this.kok.name = 'arsa-makine'; this.S.nesne.add(this.kok); this.t = 0; this.sifirla(); }
  sifirla() { this.var = new Set(); this.kasa = 0; this.tur = 0; this.toplam = 0; this.vurus = 0; this.mal.length = 0; this.is = {}; this._oto = 0; this._selam = 0; this._bas = null; if (this.kurulu) this._esitle(); }
  durumuVer() { return { a: [...this.var], k: Math.round(this.kasa), n: this.tur, t: Math.round(this.toplam), v: this.vurus }; }
  durumuYukle(d) { this.sifirla(); if (!d) return; this.var = new Set((d.a ?? []).filter((k) => ALIM[k])); this.kasa = d.k ?? 0; this.tur = d.n ?? 0; this.toplam = d.t ?? 0; this.vurus = d.v ?? 0; if (this.kurulu) this._esitle(); }

  /* ---------------- hesap ---------------- */
  get kat() { let p = 1; for (const k of this.var) p += ALIM[k].pay ?? 0; return p * (1 + this.tur * 0.5); }
  hatKat(h) { return MAKINE[h].reduce((x, k) => x * (this.var.has(k) ? ALIM[k].kat : 1), 1); }
  get dakikalik() { if (this.kapali) return 0; let n = 0; for (const k of this.var) { const q = ALIM[k]; if (q.ocak) n += q.ocak * this.hatKat(q.h) * 60 / SURE[q.h]; } return n * this.kat; }
  acikMi(k) { return !this.var.has(k) && ALIM[k].sart.every((s) => this.var.has(s)); }
  get siradakiler() { return HEPSI.filter((k) => this.acikMi(k)); }
  get bitti() { return HEPSI.every((k) => this.var.has(k)); }

  /* ---------------- kurulum ---------------- */
  _kur() {
    this.kurulu = true; for (const k in PARCALAR) { const p = PARCALAR[k], g = parcaGrubu((K) => p.ciz(K), 'arsa-' + k); g.position.set(ARSA.x + p.yer[0], this.S.y + 0.06, ARSA.z + p.yer[1]); g.visible = false; const oy = (p.oynak ?? []).map(([ad, yer, ciz, f]) => { const o = parcaGrubu(ciz, 'arsa-' + ad); o.position.copy(yer); g.add(o); return [o, f]; }); this.kok.add(g); this.D.motor?.golge?.hareketli?.add?.(g);
      const kutu = (p.carp ?? []).map(([x, y, z, w, h, d]) => { const b = new THREE.Box3(V(ARSA.x + p.yer[0] + x - w / 2, this.S.y + y - h / 2, ARSA.z + p.yer[1] + z - d / 2), V(ARSA.x + p.yer[0] + x + w / 2, this.S.y + y + h / 2, ARSA.z + p.yer[1] + z + d / 2)); b.pasif = true; this.D.carpisanEkle(b); return b; }); this.G[k] = { g, oy, kutu, p, u: 1 }; }
    this.ag = {}; for (const h in MALLAR) for (const t of MALLAR[h]) { this.ag[t] = malAgi(t, 80); for (const m of this.ag[t]) this.kok.add(m); }
    /* kasanın ekranı */ const c = this._ek = document.createElement('canvas'); c.width = 512; c.height = 256; this._eT = new THREE.CanvasTexture(c); this._eT.colorSpace = THREE.SRGBColorSpace; const e = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.24), new THREE.MeshBasicMaterial({ map: this._eT, toneMapped: false })); e.position.set(-2.28, 2.35, -0.75); e.rotation.y = -Math.PI / 2; e.raycast = () => {}; this.G.kasa.g.add(e); this._esitle();
  }
  _goster(k, v) { const q = this.G[k]; if (!q) return; q.g.visible = v; for (const b of q.kutu) b.pasif = !v || !!this.kapali; }
  _esitle() { for (const k in this.G) { this.G[k].u = 1; this.G[k].g.position.y = this.S.y + 0.06; this.G[k].g.scale.setScalar(1); } this._goster('kasa', true); for (const k in ALIM) { const v = this.var.has(k); if (this.G[k]) this._goster(k, v); if (ALIM[k].ek) this._goster(ALIM[k].ek, v); } this._kareler(); }

  /* ---------------- yerdeki kareler ---------------- */
  _kareler() { const L = [...this.siradakiler.map((k) => [k, ...ALIM[k].yer]), ['topla', ...TOPLA], ...(this.bitti && this.tur < EN_KAT ? [['seviye', ...SEVIYE]] : [])], ad = new Set(L.map((q) => q[0])); for (const k in this.K) if (!ad.has(k)) { this.K[k].n.visible = false; } for (const [k, x, z] of L) { const q = (this.K[k] ??= this._kareYap(k)); q.n.position.set(ARSA.x + x, this.S.y + 0.075, ARSA.z + z); q.n.visible = true; q.yaz = null; } }
  _kareYap(k) {
    const n = new THREE.Group(), altin = k === 'topla' || k === 'seviye', r = altin ? 1.35 : 0.95; const z = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(0x5fd06a) }, t: { value: 0 }, u: { value: 0 } }, vertexShader: VS, fragmentShader: `varying vec2 v; uniform vec3 c; uniform float t, u;
      void main(){ float d = max(abs(v.x), abs(v.y)), ok = smoothstep(.10, .0, abs(fract(d * 2.2 - t * .55) - .5) - .22) * smoothstep(1., .5, d), dolu = step((1. - v.y) * .5, u); gl_FragColor = vec4(c * (.75 + ok * .7 + dolu * 1.1), .55 + ok * .2 + dolu * .3); }` }));
    /* çelik çerçeve ve yukarı yükselen ışık perdesi */ const ce = parcaGrubu((K) => { for (const s of [-1, 1]) { K.kutu(r * 2 + 0.24, 0.09, 0.14, 0, 0.02, s * (r + 0.05), 'metal', altin ? 0xe2b54a : 0xc3c8c5); K.kutu(0.14, 0.09, r * 2 + 0.24, s * (r + 0.05), 0.02, 0, 'metal', altin ? 0xe2b54a : 0xc3c8c5); } }, 'arsa-kare'); n.add(ce);
    const pe = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.414, r * 1.414, 1.1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.55, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: z.material.uniforms, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float t, u; void main(){ float y = (v.y + 1.) * .5; gl_FragColor = vec4(c, pow(1. - y, 2.2) * (.30 + .08 * sin(t * 2.6) + u * .5)); }' })); pe.renderOrder = 5; n.add(pe);
    z.rotation.x = -Math.PI / 2; z.renderOrder = 4; n.add(z);
    const c = document.createElement('canvas'); c.width = 512; c.height = 224; const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(2.3, 1.0, 1); s.position.y = 1.75; s.renderOrder = 6; n.add(s); n.traverse((q) => { q.raycast = () => {}; }); this.kok.add(n); return { n, z, s, c, T, altin, r, k, u: 0, yaz: null };
  }
  _yaz(q, ust, alt, renk) { const an = ust + '|' + alt + renk; if (q.yaz === an) return; q.yaz = an; const g = q.c.getContext('2d'), W = 512, H = 224; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(12,16,14,.80)'; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 22); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; let f = 68; const y = '"Saira Condensed","Arial Narrow",Arial'; g.font = `700 ${f}px ${y}`; while (g.measureText(ust).width > W - 50 && f > 30) g.font = `700 ${f -= 3}px ${y}`; g.fillText(ust, W / 2, 74); f = 72; g.font = `700 ${f}px ${y}`; while (g.measureText(alt).width > W - 50 && f > 26) g.font = `700 ${f -= 3}px ${y}`; g.fillStyle = renk; g.fillText(alt, W / 2, 158); q.T.needsUpdate = true; }

  /* ---------------- almak ---------------- */
  al(k) {
    const q = ALIM[k]; if (!q || !this.acikMi(k)) return false; if (q.f && !oyun.paraHarca(q.f)) { ses.arayuz('hata'); return false; } this.var.add(k); for (const p of [k, q.ek]) if (p && this.G[p]) { this._goster(p, true); this.G[p].u = 0; this.G[p].toz = false; } ses.arayuz('satinAlma'); this._kareler(); this.c._oturumKaydet?.(); if (q.not) this.c.hud.bildirim(q.ad.toLocaleUpperCase('tr-TR'), q.not, 'basari', 4200, 'arsa');
    if (this.bitti && this.tur < EN_KAT) this.c.hud.bildirim('ARSA TAMAM', 'Ortadaki altın kareden arsayı 6. seviyeye kadar geliştir, hiçbir şey sökülmez', 'basari', 8000, 'arsa'); else if (k === 'a1') this.c.hud.altyazi('Bant döndü. Mal kasaya düşünce altın kareye bas, para cebine geçsin.', 5200); return true;
  }
  topla(sessiz = false) { const n = Math.floor(this.kasa); if (n <= 0) return 0; this.kasa -= n; this.toplam += n; oyun.paraEkle(n, 'arsa'); if (!sessiz) { ses.arayuz('satin'); const p = V(ARSA.x + TOPLA[0], this.S.y + 0.4, ARSA.z + TOPLA[1]), r = new THREE.Color(1.6, 1.15, 0.35); for (let i = 0; i < Math.min(34, 10 + n / 40); i++) this.c.balistik?.parcacikEkle({ konum: p.clone().add(V(isaretliRastgele(0.8), 0, isaretliRastgele(0.8))), hiz: V(isaretliRastgele(1.4), rastgele(2.4, 5), isaretliRastgele(1.4)), renk: r, boyut: rastgele(0.12, 0.24), sure: rastgele(0.6, 1.1), yercekimi: 0.7, surukleme: 0.5 }); } return n; }
  get gelistirFiyat() { return this.bitti && this.tur < EN_KAT ? GELISTIR[this.tur] : 0; }
  /** Bir üst seviye: makineler yerinde kalır, ışıldayarak yenilenir. */
  gelistir() {
    const f = this.gelistirFiyat; if (!f) return 'Önce bütün parçaları kur.'; if (!oyun.paraHarca(f)) { ses.arayuz('hata'); return 'Ödenek yetmiyor.'; } this.tur++; this._kareler(); this._ean = null; ses.arayuz('satinAlma');
    const r = new THREE.Color(1.6, 1.2, 0.4); for (const k of this.var) { const g = this.G[k]?.g; if (!g?.visible) continue; for (let i = 0; i < 5; i++) this.c.balistik?.parcacikEkle({ konum: g.position.clone().add(V(isaretliRastgele(1.6), rastgele(0.3, 2.4), isaretliRastgele(1.6))), hiz: V(isaretliRastgele(0.8), rastgele(1.2, 3), isaretliRastgele(0.8)), renk: r, boyut: rastgele(0.1, 0.2), sure: rastgele(0.7, 1.3), yercekimi: 0.4, surukleme: 0.5 }); }
    this.c.hud.bildirim(`ARSA ${this.tur + 1}. SEVİYE`, this.tur < EN_KAT ? `Her şey ${(1 + this.tur * 0.5).toLocaleString('tr-TR')} kat kazandırıyor` : `En üst seviye. Her şey ${(1 + this.tur * 0.5).toLocaleString('tr-TR')} kat kazandırıyor`, 'basari', 5000, 'arsa'); this.c._oturumKaydet?.(); return null;
  }
  /** Kaya: elle kazma. */
  get kayaDeger() { return Math.round((5 + Math.min(20, this.var.size)) * (1 + this.tur * 0.5)); }
  kayaYakin(o) { if (this.kapali) return false; const p = this.S.kaya.position; return Math.hypot(o.x - p.x, o.z - p.z) < 3 && Math.abs(o.y - p.y) < 2; }
  kayayaVur() { if (this._kv > this.t) return; this._kv = this.t + 0.16; const n = this.kayaDeger, p = this.S.kaya.position, o = this.c.oyuncu.konum, y = V(o.x - p.x, 0, o.z - p.z).normalize(); oyun.paraEkle(n, 'arsa'); this.toplam += n; this.vurus++; this._ks = 1; ses.isabet?.('tas', p); const u = p.clone().addScaledVector(y, 1.2).setY(p.y + 0.9); for (let i = 0; i < 9; i++) this.c.balistik?.parcacikEkle({ konum: u.clone(), hiz: y.clone().multiplyScalar(rastgele(0.6, 2.4)).add(V(isaretliRastgele(1.6), rastgele(1, 3.4), isaretliRastgele(1.6))), renk: new THREE.Color(i % 2 ? 0xe4dfd0 : 0x9d927e), boyut: rastgele(0.06, 0.16), sure: rastgele(0.4, 0.8), yercekimi: 1, surukleme: 0.4 }); this.c.oyuncu.sarsintiEkle?.(0.05); }

  /* ---------------- akış ---------------- */
  /** Çevrimiçinde arsa yoktur: yerinde füze tesisi durur. */
  kapat(v) { this.kapali = v; if (this.kurulu) { if (v) for (const k in this.G) for (const b of this.G[k].kutu) b.pasif = true; else this._esitle(); } }
  guncelle(dt) {
    if (this.kapali) return; const c = this.c; if (c.modAdi !== 'cephe' && !c.serbestMod) return; if (!this.kurulu) { if (c.aktif && (this._kb = (this._kb ?? 0) + dt) > 1.2) this._kur(); return; } this.t += dt; const o = c.oyuncu.konum, dx = o.x - ARSA.x, dz = o.z - ARSA.z, u = Math.max(Math.abs(dx) - ARSA.g / 2, Math.abs(dz) - ARSA.d / 2), yakin = u < 90 && this.S.nesne.visible; this.kok.visible = u < 170;
    this._uret(dt, yakin); if (this.var.has('muhasebe') && (this._oto += dt) > 12) { this._oto = 0; this.topla(true); }
    if (!this._selam && !this.var.size && !this.tur && !c.serbestMod && c.zaman > 14 && !c.egitim?.etkin && !c.diyalog?.aktif) { this._selam = 1; c.hud.bildirim('ARSAN HAZIR', 'Hattın doğusunda. İlk ocak bedava, üstüne bas yeter.', 'basari', 9000, 'arsa'); c.harita?.isaretEkle?.(ARSA.x - ARSA.g / 2, ARSA.z); }
    if (!yakin) return; for (const k in this.G) { const q = this.G[k]; if (!q.g.visible) continue; if (q.u < 1) { q.u = Math.min(1, q.u + dt / 0.75); const t = q.u, y = t < 0.62 ? 9 * (1 - (t / 0.62) ** 2) : Math.abs(Math.sin((t - 0.62) / 0.38 * Math.PI)) * 0.5 * (1 - t); q.g.position.y = this.S.y + 0.06 + y; const e = t > 0.6 && t < 0.8 ? 1 - Math.sin((t - 0.6) / 0.2 * Math.PI) * 0.09 : 1; q.g.scale.set(2 - e, e, 2 - e); if (t > 0.6 && !q.toz) { q.toz = true; const p = q.g.position; for (let i = 0; i < 10; i++) c.patlama.toz(p.x + isaretliRastgele(2), this.S.y + 0.2, p.z + isaretliRastgele(2), rastgele(0.7, 1.4), 'beton', { sure: 1.1, hy: 0.7, hx: isaretliRastgele(1.6), hz: isaretliRastgele(1.6), t: 0.45 }); ses.isabet?.('metal', p); ses.kapi?.('demir', false, p); if (u < 12) c.oyuncu.sarsintiEkle?.(0.25); } } for (const [n, f] of q.oy) f(n, this.t);
      const D = q.p.duman, W = q.p.kivilcim; if (D && Math.random() < dt * 3) c.patlama.toz(q.g.position.x + D.x, q.g.position.y + D.y, q.g.position.z + D.z, 0.9, 'beton', { sure: 3, hy: 1.4, hx: 0.5, t: 0.3 }); if (W && u < 40 && Math.sin(this.t * 1.9) > 0.2 && Math.random() < dt * 40) c.balistik?.parcacikEkle({ konum: V(q.g.position.x + W.x, q.g.position.y + W.y, q.g.position.z + W.z), hiz: V(isaretliRastgele(2), rastgele(0.5, 2.6), isaretliRastgele(2)), renk: new THREE.Color(3, 2.1, 0.9), boyut: 0.09, sure: 0.35, yercekimi: 0.9, surukleme: 0.2 }); }
    this._malCiz(); this._kare(dt, o, u); { const k = this.S.kaya; this._ks = Math.max(0, (this._ks ?? 0) - dt * 6); k.rotation.z = Math.sin(this.t * 60) * 0.03 * this._ks; k.scale.setScalar(1 - this._ks * 0.04); } if ((this._es = (this._es ?? 0) - dt) <= 0) { this._es = 0.25; this._ekran(); }
  }
  /** Ocaklar döker, mal yürür. Uzaktayken yalnız hesabı tutulur. */
  _uret(dt, yakin) {
    if (!yakin) { if (this.mal.length) { for (const m of this.mal) this.kasa += m.v * this.hatKat(m.h) / this._gecen(m) * this.kat; this.mal.length = 0; } this.kasa += this.dakikalik / 60 * dt; return; }
    for (const k of this.var) { const q = ALIM[k]; if (!q.ocak || (this.G[k]?.u ?? 1) < 1) continue; const s = (this.is[k] = (this.is[k] ?? rastgele(0, SURE[q.h])) + dt); if (s >= SURE[q.h] && this.mal.length < 230) { this.is[k] = s - SURE[q.h]; this.mal.push({ h: q.h, v: q.ocak, x: HAT[q.h] + isaretliRastgele(0.12), z: PARCALAR[k].yer[1], y: 1.75, d: rastgele(-0.6, 0.6), a: 0, b: 0, hy: 0 }); } else if (s >= SURE[q.h]) { this.is[k] = 0; this.kasa += q.ocak * this.hatKat(q.h) * this.kat; } }
    for (let i = this.mal.length - 1; i >= 0; i--) { const m = this.mal[i]; if (m.y > BANT_Y) { m.hy += 9.8 * dt; m.y = Math.max(BANT_Y, m.y - m.hy * dt); } if (m.z < TOPLA_Z) { const z = m.z; m.z += HIZ * dt; const L = MAKINE[m.h]; for (let q = 0; q < L.length; q++) { const y = PARCALAR[L[q]].yer[1]; if (z < y && m.z >= y && this.var.has(L[q])) { m.v *= ALIM[L[q]].kat; m.a = q + 1; } } if (m.z >= TOPLA_Z) m.z = TOPLA_Z + isaretliRastgele(0.1); } else { m.x -= HIZ * dt; if (m.x < KASA_X) { this.kasa += m.v * this.kat; this.mal.splice(i, 1); } } }
  }
  _gecen(m) { let p = 1; const L = MAKINE[m.h]; for (let q = 0; q < m.a; q++) if (this.var.has(L[q])) p *= ALIM[L[q]].kat; return p; }
  _malCiz() { const N = {}; for (const m of this.mal) { const t = MALLAR[m.h][m.a], i = N[t] ?? 0; if (i >= 80) continue; N[t] = i + 1; M4.compose(A.set(ARSA.x + m.x, this.S.y + 0.06 + m.y, ARSA.z + m.z), Q.setFromEuler(E.set(0, m.d + (m.z >= TOPLA_Z ? 1.57 : 0), 0)), BIR); for (const g of this.ag[t]) g.setMatrixAt(i, M4); } for (const t in this.ag) for (const g of this.ag[t]) { g.count = N[t] ?? 0; g.visible = g.count > 0; if (g.count) g.instanceMatrix.needsUpdate = true; } }
  _kare(dt, o, uz) {
    const para = SERBEST.acik ? Infinity : oyun.kunye.para, ayakta = !this.c.filo?.binili && !this.c.pilot?.binili && !this.c.oyuncu.ozel; let bas = null;
    for (const k in this.K) { const q = this.K[k]; if (!q.n.visible) continue; const p = q.n.position, ic = ayakta && Math.abs(o.y - p.y) < 1.2 && Math.abs(o.x - p.x) < q.r && Math.abs(o.z - p.z) < q.r, f = k === 'topla' ? 0 : k === 'seviye' ? this.gelistirFiyat : ALIM[k].f, yet = para >= f; q.s.visible = uz < 28; q.z.material.uniforms.t.value = this.t; q.z.material.uniforms.c.value.setHex(q.altin ? 0xf0b840 : yet ? 0x5fd06a : 0xb0503c);
      if (k === 'topla') { this._yaz(q, 'KASA', TL(this.kasa), '#f3cf74'); if (ic && this.kasa >= 1 && (this._ts = (this._ts ?? 0) - dt) <= 0) { this._ts = 0.5; this.topla(); } if (!ic) this._ts = 0; q.u = 0; } else { this._yaz(q, k === 'seviye' ? `Geliştir: ${this.tur + 2}. seviye` : ALIM[k].ad, f ? TL(f) : 'BEDAVA', yet ? '#8fe08a' : '#ff9d84'); if (ic) bas = q; q.u = ic && yet && this._son !== k ? q.u + dt / (k === 'seviye' ? 1.1 : 0.35) : 0; if (ic && !yet && this._uy !== k) { this._uy = k; ses.arayuz('hata'); } if (q.u >= 1) { q.u = 0; this._son = k; if (k === 'seviye') { this.gelistir(); this._son = null; } else this.al(k); } } q.z.material.uniforms.u.value = kistir(q.u, 0, 1);
      q.s.position.y = 1.75 + Math.sin(this.t * 2 + p.x) * 0.05; } if (!bas) { this._son = null; this._uy = null; }
  }
  _ekran() { const g = this._ek.getContext('2d'), an = `${Math.floor(this.kasa)}|${Math.round(this.dakikalik)}|${this.tur}`; if (an === this._ean) return; this._ean = an; g.fillStyle = '#0c1512'; g.fillRect(0, 0, 512, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3cf74'; const y = '"Saira Condensed","Arial Narrow",Arial'; let f = 124; g.font = `700 ${f}px ${y}`; const m = TL(this.kasa); while (g.measureText(m).width > 470) g.font = `700 ${f -= 4}px ${y}`; g.fillText(m, 256, 104); g.fillStyle = '#a9d98a'; g.font = `600 48px ${y}`; g.fillText(`${this.tur ? `${this.tur + 1}. seviye, ` : ''}dakikada ${TL(this.dakikalik)}`, 256, 204, 480); this._eT.needsUpdate = true; }
}

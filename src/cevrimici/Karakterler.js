/* ============================================================
   Karakterler.js — ÖBÜR OYUNCULAR

   Her oyuncu, oyunun kendi yontma insanıdır: aynı yürüyüş, yüz,
   göz kırpma, tüfek tutuşu. Konumlar 130 ms geriden, iki kayıt
   arasında akıtılarak çizilir; hat dalgalansa da adım bozulmaz.
   ============================================================ */
import * as THREE from 'three';
import { Dusman } from '../entities/Enemy.js';
import { KONUSAN } from '../entities/Devinim.js';
import { bedenGeometrisi } from '../entities/Beden.js';
import { bagdasPozu, dik, firlatPozu, saatPozu, selamPozu, sinavPozu } from '../entities/Pozlar.js';
import { agzaEl } from '../entities/SigaraMolasi.js';
import { TUT } from '../entities/ElBicim.js';
import { oturanBirak, oturanPozu, oturaklar, yeri } from '../entities/Koltuklar.js';
import { askerSilahi } from '../entities/AskerSilahi.js';
import { el, kistir, rastgele, isaretliRastgele } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { ayarlar } from '../core/Settings.js';
import { GORUNUM, KIYAFET, BAYRAK, SILAH, SILAH_NO, ULKELER, rutbe } from './Veri.mjs';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), GEC = 130, F = BAYRAK, T1 = V(), T2 = V(), AGIZ = V(0.0, 1.605, 0.135), AGIZ2 = V(0.03, 1.55, 0.17), OMUZ = V(-0.13, 1.42, 0.15);
/** Ülke üniforması: [üst, alt, yelek, bere, subay beresi, desen] */
const UNIFORMA = { korhartu: ['#59633f', '#464f32', '#3a3f2a', '#22324a', '#6d1a1a', 'tam'], volkarya: ['#4a5a64', '#36444d', '#22292e', '#15303d', '#d9691e', 'tam'], kasraq: ['#8b7a57', '#5a5340', '#4a4030', '#2b2a27', '#6d1a1a', 'alt'], bagimsiz: ['#59564c', '#3a3630', '#3a3228', '#4a4232', '#4a4232', 'yok'] };
const MODEL = { vk3: 'vk3', vk60: 'vk60', kasdrg: 'kasdrg', m416: 'piyade', mpt76: 'piyade', scarH: 'piyade', g3a7: 'piyade', aug: 'piyade', akm: 'ak', sar109t: 'vk3', mp5: 'vk3', vektor: 'vk3', pompali: 'ak', m249: 'makineli', pkm: 'makineli', knt76: 'nisanci', m24: 'nisanci', barrett: 'nisanci', vk9: 'vk9', vks: 'nisanci', kas47: 'kas47', kasr: 'kasr' };
export const ARA_MS = (s) => 60000 / (SILAH[s]?.h ?? 600);

/** Kayıttaki görünüm → yontma kalıbı */
export function gorunumYap(g, ulke, r = 0) {
  const k = KIYAFET[g.kiyafet] ?? KIYAFET.sivil, asker = !!k.asker, U = UNIFORMA[ulke] ?? UNIFORMA.bagimsiz, G = GORUNUM, sac = ['kel', 'yok', 'topuz', 'uzunSac'][g.sac] ?? 'yok', baslik = g.baslik === 'yok' || !g.baslik ? (g.kadin && g.sac < 2 ? 'topuz' : sac) : g.baslik, oz = [g.kadin ? 'kadin' : '', ...(g.aks ?? [])]; if (baslik === 'kask' && asker && r >= 3 && !oz.includes('gozluk')) oz.push('balistik');
  if (asker && !g.eldivensiz) oz.push('eldivenli'); return { kalip: k.kalip, baslik, ozellik: oz.filter(Boolean).join(' '), desen: asker ? U[5] : 'yok', yuz: 1000 + (g.kadin ? 9 : g.yuz) + 10 * (g.kadin ? 6 : g.kil) + 100 * g.goz, renkler: { ust: asker ? U[0] : G.ustRenk[g.ust], alt: asker ? U[1] : k.kalip === 'sivilEntari' || k.kalip === 'sivilKadin' ? G.ustRenk[g.ust] : G.altRenk[g.alt], yelek: asker ? U[2] : '#3a3228', bas: G.ten[g.ten], sac: G.sacRenk[g.sacRenk], bere: g.baslik === 'askerBere' ? U[r >= 4 ? 4 : 3] : g.baslik === 'bere' ? '#2e3338' : g.baslik === 'takke' ? '#e6e2d8' : '#4a4a40', sargi: ulke === 'kasraq' ? '#b9a684' : '#7b735c', ortu: '#5a4a52', eldiven: '#22251d', arma: ULKELER[ulke]?.renk ?? '#6e191b' } };
}
const TUR = (g, u, r, s) => ({ ad: 'oyuncu', can: 100, hiz: 4, odul: 0, atisAraligi: [9, 9], hasar: 0, menzil: 0, isabet: 0, renkler: {}, baslik: 'yok', yelek: false, olcek: 1, silah: s, gorunum: () => { const q = gorunumYap(g, u, r), { renkler, ...o } = q; return { ...o, ...renkler }; } });

/* omuz rütbesi: çubuk ve yıldız sayısı rütbeyle artar */
const RM = new Map(); let RMAL = null; const CUB = new THREE.BoxGeometry(0.030, 0.006, 0.007), YIL = new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 5), ZEM = new THREE.BoxGeometry(0.044, 0.005, 0.082);
function rutbeOmuz(u, r) { const a = u + r; let g = RM.get(a); if (!g) { RMAL ??= { z: new THREE.MeshStandardMaterial({ color: 0x23271c, roughness: 0.9 }), s: new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.42, metalness: 0.75 }) }; g = new THREE.Group(); for (const s of [-1, 1]) { const o = new THREE.Group(); o.add(new THREE.Mesh(ZEM, RMAL.z)); const cub = r < 4 ? r : 1, y = r >= 5 ? Math.min(4, r - 4) : 0; for (let i = 0; i < cub; i++) { const m = new THREE.Mesh(CUB, RMAL.s); m.position.set(0, 0.004, 0.030 - i * 0.013); o.add(m); } for (let i = 0; i < y; i++) { const m = new THREE.Mesh(YIL, RMAL.s); m.position.set(0, 0.005, 0.012 - i * 0.017); o.add(m); } o.position.set(s * 0.152, 1.512, -0.010); o.rotation.set(0.04, 0, s * -0.30); g.add(o); } g.traverse((n) => { n.castShadow = false; }); RM.set(a, g); } return g.clone(); }

/* sigara, çay bardağı: el yapımı küçük parçalar */
let KUC = null; const kucuk = () => (KUC ??= (() => { const s = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.062, 7), new THREE.MeshStandardMaterial({ color: 0xece6d6, roughness: 0.9 })), f = new THREE.Mesh(new THREE.CylinderGeometry(0.0040, 0.0040, 0.020, 7), new THREE.MeshStandardMaterial({ color: 0xb9803a, roughness: 0.9 })), k = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff7a2a })); f.position.y = -0.040; k.position.y = 0.031; s.add(b, f, k); const c = new THREE.Group(), cam = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0], [0.020, 0], [0.024, 0.02], [0.018, 0.045], [0.026, 0.085]].map(([x, y]) => new THREE.Vector2(x, y)), 14), new THREE.MeshStandardMaterial({ color: 0xa8421c, roughness: 0.12, transparent: true, opacity: 0.86, side: THREE.DoubleSide })); c.add(cam); return { sigara: s, bardak: c }; })());

export class Karakter {
  constructor(dunya, p) {
    this.id = p.id; this.dunya = dunya; this.kimlik = p; this.L = []; this.f = 0; this.s = -1; this.pitch = 0; this.son = 0; this.atisT = 0; this.kons = 0; this.duman = 0; this.poz = 0; this._kur();
  }
  get ad() { return `${this.kimlik.ad} ${this.kimlik.soyad}`; }
  _kur() {
    const p = this.kimlik, e = this.k; const k = this.k = new Dusman('cevrimici', this.dunya, { taraf: 'sivil', turTanimi: TUR(p.gor, p.ulke, p.rutbe, this._tip ?? 'yok') }); k.boyCarpan = p.gor.boy ?? 1; k.kok.scale.setScalar(k.boyCarpan); k.canBariGrup.visible = false; k._canBariKapali = true; k.canBariGrup.removeFromParent(); k.ad = 'cv' + p.id; k.cv = this; k.beden.geometry = bedenGeometrisi(k.gorunum, 2); if (KIYAFET[p.gor.kiyafet]?.asker) k.govde.add(this.omuz = rutbeOmuz(p.ulke, p.rutbe)); else this.omuz = null;
    if (e) { k.konum.copy(e.konum); k.yaw = e.yaw; k.kok.position.copy(k.konum); e.yikim(); this.dunya.motor?.golge?.hareketli.delete(e.kok); } if (p.olu) this._oldu(true); this._silahTak(this.s);
  }
  giy(o) { Object.assign(this.kimlik, o); this._kur(); }
  _silahTak(no) {
    this.s = no; const a = SILAH_NO[no] ?? null, tip = MODEL[a] ?? 'yok', k = this.k; if (tip === this._tip && (tip === 'yok' || k.silahTasiyici)) return; this._tip = tip; if (k.silahTasiyici) { k.silahTasiyici.removeFromParent(); k.silahTasiyici = null; k._silahAg = null; } k.tur.silah = tip; if (tip === 'yok') { k._golgeAglar = [k.beden]; return; }
    const h = askerSilahi(tip, true); k.silahTasiyici = new THREE.Group(); k.silahTasiyici.add(h.silah); k.govde.add(k.silahTasiyici); k.silahNesnesi = h.silah; k._silahAg = h.ag; k._tutusSag = h.tutusSag; k._tutusSol = h.tutusSol; k._elSag = h.elSag; k._elSol = h.elSol; k.namluNoktasi = h.namlu; k._golgeAglar = [k.beden, h.ag];
  }
  geldi(q, z) { this.son = performance.now(); const L = this.L, u = L[L.length - 1]; if (u && z <= u.z) return; if (u && Math.hypot(u.x - q.x, u.z - q.z) > 30) L.length = 0; q.z0 = q.z; L.push({ z, x: q.x, y: q.y, k: q.z, yaw: q.yaw, pitch: q.pitch, f: q.f, s: q.s }); if (L.length > 24) L.shift(); }
  _oldu(hemen = false) { const k = this.k; if (!k.canli) return; k.canli = false; k.olumZamani = hemen ? 3 : 0; k._olumPoz = null; k.olumYonu = V(isaretliRastgele(1), 0, isaretliRastgele(1)); if (k.silahTasiyici) this._silah0 = { p: k.silahTasiyici.position.clone(), r: k.silahTasiyici.rotation.clone() }; this.kimlik.olu = true; }
  oldu(tur, bolge) { this.k._olumKaynak = tur === 'patlama' || tur === 'hava' || tur === 'mayin' ? 'patlama' : 'mermi'; this.k.olumBolgesi = bolge ?? null; this._oldu(); }
  dogdu(p) { const k = this.k; this.kimlik.olu = false; k.canli = true; k.olumZamani = 0; k._olumPoz = null; k.kok.rotation.set(0, k.yaw, 0); k.govde.position.set(0, 0, 0); k.govde.rotation.set(0, 0, 0); if (k.silahTasiyici && this._silah0) { k.silahTasiyici.position.copy(this._silah0.p); k.silahTasiyici.rotation.copy(this._silah0.r); } if (p) { this.L.length = 0; k.konum.set(p.x, p.y, p.z); } }
  /** Sunucunun verdiği sıra → aracın koltuğu. Önce ön koltuk, sonra arkalar. */
  static koltukNo(a, n) { const L = oturaklar(a.T, a.tip), on = L.findIndex((o) => o.tur === 'on'), S = L.map((_, i) => i).filter((i) => i !== on); if (on >= 0) S.unshift(on); return S[n] ?? -1; }
  /** Araçta kendi yerinde oturur. y: { a, rol, no } */
  otur(y) { if (this.yer?.a === y?.a && this.yer?.rol === y?.rol && this.yer?.no === y?.no) return; const k = this.k; if (this.yer) { oturanBirak(k); k._otY = null; k.kok.rotation.set(0, k.yaw, 0); k.govde.position.set(0, 0, 0); k.govde.rotation.set(0, 0, 0); if (k.silahTasiyici) k.silahTasiyici.visible = true; } this.yer = y; if (y) { k.aracRol = y.rol; k.aracNo = y.rol === 'surucu' ? -1 : Karakter.koltukNo(y.a, y.no); } }
  _aracta(dt, filo, kam) {
    const k = this.k, { a } = this.yer, o = yeri(a, k), m = filo.uzaklik(a.p); this.uzak = k.konum.distanceTo(kam.position); const gor = !!o && !a.yok && a.nesne.visible && m < 140 && !(a.T.kapali && !a.m.disIc && o.tur !== 'kasa' && filo.binili !== a); k.kok.visible = gor; this.gorunur = gor; if (!o) k.konum.copy(a.p); if (!gor) { if (o) a.dunya(o.y[0], o.y[1], o.y[2], k.konum); return; }
    k.hiz.set(0, 0, 0); k._ayrintiSec(this.uzak * this.uzak); oturanPozu(filo, a, k, o, dt); if (k.silahTasiyici) k.silahTasiyici.visible = o.tur !== 'direksiyon'; if (this.omuz) this.omuz.visible = this.uzak < 14;
  }
  /** Selam, bağdaş, şınav: normal oyundaki duruşun aynısı. @returns {boolean} duruşu burası verdi */
  _hareketPozu(dt, f, zaman, c, m) {
    const k = this.k, h = (f & F.saat) === F.saat ? null : f & F.selam ? 'selam' : f & F.bagdas ? 'bagdas' : f & F.sinav ? 'sinav' : null; if (h && h !== this.hk) { this.hk = h; this.hs = 0; this.hIn = 0; } if (!this.hk) return false; const T = this.hk === 'selam' ? 0.55 : 0.95; this.hs = kistir((this.hs ?? 0) + (h ? dt : -dt * 1.2) / T, 0, 1); const e = this.hs, t = k.silahTasiyici; if (!h && e <= 0) { this.hk = null; if (t) t.visible = true; k.govde.position.set(0, 0, 0); k.govde.rotation.set(0, 0, 0); return false; }
    k._ayrintiSec(m * m); dik(k); if (this.hk === 'selam') { if (t) { t.position.set(-0.02, 1.16, 0.26); t.rotation.set(0.55, 0.95, 0.35); t.updateMatrix(); } selamPozu(k, e); }
    else if (this.hk === 'sinav') { if (t) t.visible = false; this.hIn += (kistir(-this.pitch / 1.5, 0, 1) - this.hIn) * Math.min(1, dt * 14); sinavPozu(k, e, this.hIn, zaman); }
    else { bagdasPozu(k, e, { el: t ? 'bos' : 'diz', t: zaman }); if (t) { t.position.set(0.02, 1.08, 0.27); t.rotation.set(0.10, PI / 2 * 0.98, 0.16); t.updateMatrix(); k._koluHedefe('sag', T1.copy(k._tutusSag).applyMatrix4(t.matrix)); k._koluHedefe('sol', T2.copy(k._tutusSol).applyMatrix4(t.matrix)); } if (f & (F.sigara | F.icecek)) this._ekPoz(dt, f, c, m); }
    k.kok.position.copy(k.konum); k.kok.rotation.set(0, k.yaw, 0); return true;
  }
  isinKesisimi(i, b) { return this.k.canli && this.k.kok.visible ? this.k.isinKesisimi(i, b) : null; }
  get konum() { return this.k.konum; }

  /** @param c cephe  @param z sunucu saati */
  guncelle(dt, z, c, zaman) {
    const k = this.k, L = this.L, kam = c.motor.kamera, t = z - (this.npc ? (this.gecN = (this.gecN ?? GEC) + ((this.uzak > 200 ? 470 : this.uzak > 80 ? 300 : GEC) - (this.gecN ?? GEC)) * Math.min(1, dt * 0.8)) : GEC); if (this.yer && k.canli && (this.sabit || (L.at(-1)?.f ?? 0) & F.arac)) { while (L.length > 2) L.shift(); if (L.length) { this.f = L.at(-1).f; if (L.at(-1).s !== this.s) this._silahTak(L.at(-1).s); } this._aracta(dt, c.filo, kam); return; } if (performance.now() - this.son > 6000 && k.canli && !this.sabit) { k.kok.visible = false; this.gorunur = false; return; } if (L.length && !this.sabit) {
      while (L.length > 2 && L[1].z <= t) L.shift(); const a = L[0], b = L[1] ?? a, u = b.z > a.z ? kistir((t - a.z) / (b.z - a.z), 0, 1.25) : 1; T1.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.k + (b.k - a.k) * u); const fy = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)); this.pitch = a.pitch + (b.pitch - a.pitch) * Math.min(1, u); this.f = b.f; if (b.s !== this.s) this._silahTak(b.s);
      if (k.canli) { const y0 = T1.y - 0; k.hiz.set((T1.x - k.konum.x) / Math.max(dt, 1e-3), 0, (T1.z - k.konum.z) / Math.max(dt, 1e-3)); if (k.hiz.lengthSq() > 400) k.hiz.set(0, 0, 0); k.konum.set(T1.x, y0, T1.z); k.yaw = a.yaw + fy * Math.min(1, u) + PI; }
    }
    const aracta = !!(this.f & F.arac), m = k.konum.distanceTo(kam.position), en = ayarlar.al('gorusMesafesi') ?? 600; k.kok.visible = !aracta && m < Math.min(620, en) && Math.abs(k.konum.y - kam.position.y) < 60; this.gorunur = k.kok.visible; this.uzak = m; if (!k.kok.visible) return; if (this.omuz) this.omuz.visible = m < 14;
    if (!k.canli) { if (k.olumZamani < 7.4) k._olumAnimasyonu(dt); k._ayrintiSec(m * m); return; }
    const f = this.f; k.durum = f & (F.nisan | F.ates) ? 'ates' : 'yurur'; k.comelHedef = f & F.egil ? 1 : 0; k._bakisYaw = k.yaw + PI; k._bakisYaw = k.yaw; k._bakisEgim = -this.pitch * 0.7; k._nisanEgim = -this.pitch; k.sohbette = false; if (performance.now() < this.kons) { KONUSAN.ad = k.ad; KONUSAN.bit = this.kons; }
    if (this._hareketPozu(dt, f, zaman, c, m)) return; k._animasyonLOD(dt, zaman, m); this._ekPoz(dt, f, c, m); { const w = (f & F.saat) === F.saat; this.st = kistir((this.st ?? 0) + (w ? dt : -dt) / 0.7, 0, 1); if (this.st > 0) saatPozu(k, this.st * this.st * (3 - 2 * this.st)); if (this.atK > 0) { this.atK -= dt; firlatPozu(k, 1 - Math.max(0, this.atK) / 0.7); } } k.kok.position.copy(k.konum); k.kok.rotation.set(0, k.yaw, 0);
    /* yere yatış */ this.yat = (this.yat ?? 0) + ((f & F.yat ? 1 : 0) - (this.yat ?? 0)) * Math.min(1, dt * 6); if (this.yat > 0.01) { k.kok.rotation.x = this.yat * 1.45; k.kok.rotation.order = 'YXZ'; k.kok.position.y += this.yat * 0.16; k.kok.position.x -= Math.sin(k.yaw) * this.yat * 0.85; k.kok.position.z -= Math.cos(k.yaw) * this.yat * 0.85; k.kafaGrup.rotation.x = -this.yat * 0.9; }
    if (f & F.ates) this._ates(dt, c, m); else this.atisT = Math.min(this.atisT, 0);
  }
  /** Sigara, çay, telsiz: animasyonun üstüne el pozu. */
  _ekPoz(dt, f, c, m) {
    const k = this.k, sig = !!(f & F.sigara), cay = !!(f & F.icecek), tel = !!(f & F.telsiz); if (sig !== !!this._sg) { if (sig) this._sg = kucuk().sigara.clone(); else { this._sg.removeFromParent(); this._sg = null; } } if (cay !== !!this._by) { if (cay) this._by = kucuk().bardak.clone(); else { this._by.removeFromParent(); this._by = null; } } if (m > 60) return;
    this.poz += dt; const bos = !k.silahTasiyici, y = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; if (sig || cay) {
      const D = cay ? 6.5 : 5.2, p = this.poz % D; let u = y(0, 0.8, p) * (1 - y(cay ? 1.7 : 1.9, cay ? 2.6 : 2.8, p)); if (this._cekZorla !== undefined) u = this._cekZorla; if (bos) { T1.set(0.215, cay ? 1.12 : 1.075, cay ? 0.26 : 0.235); if (this.hk === 'bagdas' || k.kok.name === 'oyuncu-beden' && k.govde.position.y < -0.4) T1.set(0.29, 1.00, 0.27); agzaEl(k, T1.clone(), u, 'sag', null, cay ? 'kavra' : 'sigara'); } const eln = k._elB?.sag; if (this._by && eln && bos) { if (this._by.parent !== eln) eln.add(this._by); this._by.position.set(-0.045, -0.088, -0.045); this._by.rotation.set(PI / 2, 0, 0); } if (this._sg) { const s = this._sg; /* boşta elde, dolu elle ağızda */ if (bos && eln) { if (s.parent !== eln) eln.add(s); s.position.set(TUT.dal.x + 0.050, TUT.dal.y, TUT.dal.z); s.rotation.set(0, 0, -PI / 2); } else { if (s.parent !== k.kafaGrup) k.kafaGrup.add(s); s.position.set(0.010, -0.025, 0.178); s.rotation.set(PI / 2 + 0.10, 0, -0.10); }
        if (u > 0.95) this._cek = 1; else if (this._cek && u < 0.6) { this._cek = 0; for (let i = 0; i < 7; i++) this._dumanAt(c, i * 0.02, true); } if ((this.duman -= dt) <= 0) { this.duman = 0.16; s.getWorldPosition(T2); c.balistik.parcacikEkle({ konum: T2.clone(), hiz: V(isaretliRastgele(0.05), 0.32, isaretliRastgele(0.05)), renk: new THREE.Color(0xb9bab6), boyut: 0.045, sure: 1.5, yercekimi: -0.02, surukleme: 0.6, saydam: 0.35 }); } }
    } if (tel) k._koluHedefe('sol', OMUZ);
  }
  _dumanAt(c) { const k = this.k, s = Math.sin(k.yaw), q = Math.cos(k.yaw); k.kafaGrup.getWorldPosition(T2); T2.y -= 0.01; T2.x += s * 0.15; T2.z += q * 0.15; const v = rastgele(0.5, 1.1); c.balistik.parcacikEkle({ konum: T2.clone(), hiz: V(s * v + isaretliRastgele(0.12), rastgele(0.02, 0.22), q * v + isaretliRastgele(0.12)), renk: new THREE.Color(0xc4c5c0), boyut: rastgele(0.10, 0.20), sure: rastgele(1.2, 2.1), yercekimi: -0.02, surukleme: 1.6, saydam: 0.4 }); }
  _ates(dt, c, m) {
    const a = SILAH_NO[this.s], S = SILAH[a]; if (!S || a === 'el' || a === 'bicak') return; if ((this.atisT -= dt * 1000) > 0) return; this.atisT = Math.max(this.atisT, -40) + ARA_MS(a); const k = this.k; k._geriTepme = 1; if (k.namluNoktasi && k.silahTasiyici) k.namluNoktasi.getWorldPosition(T1); else T1.copy(k.konum).setY(k.konum.y + 1.42); const p = T1.clone(); ses.atis(a, p); if (m > 160) return; const cp = Math.cos(this.pitch), y = k.yaw, d = V(Math.sin(y) * cp, Math.sin(this.pitch), Math.cos(y) * cp); c.balistik.izEkle(p, p.clone().addScaledVector(d, 90), 0.55); c.balistik.parcacikEkle({ konum: p, hiz: V(d.x * 0.6, 0.3, d.z * 0.6), renk: new THREE.Color(0xffd08a), boyut: rastgele(0.14, 0.24), sure: 0.06, yercekimi: 0, surukleme: 1 }); if (m < 12) c.oyuncu.sarsintiEkle(0.02);
    /* yanından geçen mermi */ const o = c.oyuncu.konum, w = T2.set(o.x, o.y + 1.4, o.z).sub(p), t = w.dot(d); if (t > 3 && w.addScaledVector(d, -t).length() < 1.8 && (this._vz = (this._vz ?? 0) - 1) <= 0) { this._vz = 3; ses.dusenMermi?.(o.clone().add(V(isaretliRastgele(1), 1.5, isaretliRastgele(1)))); }
  }
  /** Bomba attı: kolu savrulur, bomba 0,36 sn sonra elinden çıkar. */
  firlat() { this.atK = 0.7; }
  yikim() { this.k.yikim(); this.dunya.motor?.golge?.hareketli.delete(this.k.kok); }
}

/** Baş üstü adları: havuzlu, yalnız yakında ve görülende. */
export class Etiketler {
  constructor() { this.kok = el('div', { id: 'cv-adlar', 'aria-hidden': 'true' }); document.body.append(this.kok); this.L = []; this.v = V(); }
  ciz(hepsi, c, ben) {
    const kam = c.motor.kamera, W = innerWidth, H = innerHeight; let n = 0; for (const q of hepsi) { if (!q.gorunur || q.uzak > (q.kimlik.ulke === ben.ulke ? 34 : 11) || n >= 24) continue; q._gz = (q._gz ?? 0) - 1; if (q._gz <= 0) { q._gz = 9; const h = this.v.copy(q.konum); h.y += 1.6; q._gor = c.dunya.gorusAcikMi ? c.dunya.gorusAcikMi(kam.position, h) : true; } if (!q._gor) continue; this.v.copy(q.konum); this.v.y += q.k.canli ? 2.02 * q.k.boyCarpan * (q.yer && q.f & F.arac ? 0.52 : q.hk === 'bagdas' ? 0.62 : q.hk === 'sinav' ? 0.4 : q.f & F.egil ? 0.78 : 1) - (q.yat ?? 0) * 1.4 : 0.6; this.v.project(kam); if (this.v.z > 1 || Math.abs(this.v.x) > 1.05 || Math.abs(this.v.y) > 1.05) continue;
      let e = this.L[n]; if (!e) { e = el('div', {}, el('b'), el('i')); e.b = e.firstChild; e.i = e.lastChild; this.L.push(e); this.kok.append(e); } n++; const im = q.id + q.kimlik.rutbe + (q.k.canli ? 'c' : 'o') + (performance.now() < q.kons ? 'k' : '') + q.kimlik.ad; if (e.im !== im) { e.im = im; e.b.textContent = q.ad; e.i.textContent = q.k.canli ? rutbe(q.kimlik.ulke, q.kimlik.rutbe).ad : 'düştü'; e.className = (q.kimlik.ulke === ben.ulke ? 'dost' : 'oteki') + (performance.now() < q.kons ? ' konusuyor' : ''); } e.style.display = ''; e.style.transform = `translate3d(${((this.v.x + 1) / 2 * W).toFixed(1)}px,${((1 - this.v.y) / 2 * H).toFixed(1)}px,0) translate(-50%,-100%)`; e.style.opacity = kistir(1.5 - q.uzak / 30, 0.35, 1).toFixed(2); }
    for (let i = n; i < this.L.length; i++) if (this.L[i].style.display !== 'none') this.L[i].style.display = 'none';
  }
  temizle() { for (const e of this.L) e.style.display = 'none'; }
}

/* ============================================================
   FuzeAraci.js — SÜRÜLEN FÜZE ARAÇLARI

     GÖKPERDE : hava savunma. Kurulunca gelen füzeyi, uçağı ve
                helikopteri kendisi vurur; başında durmak gerekmez.
     YILDIRAN : tek ağır balistik füze. Bütün haritaya yetişir.
     SAĞANAK  : on iki roket. Menzili kısadır, hedefe yaklaştırılır.

   Sür, düz bir yere bırak, `R` ile kur: ayaklar yere basar, kol
   kalkar. Kuruluyken araç yürümez. `H` hedef ekranını açar; kurulu
   araçlar telsizden de ateşlenir. Yedek yük bitince araç parkında
   ya da füze üssünde yenilenir.

   Adlar, ölçüler ve parçalar oyun içindir; gerçek bir sistemin
   tarifi değildir.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgeleSec } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { HILE } from '../core/HileDurumu.js';
import { KOKPITLER } from './Kokpit.js';
import { FUZELER, RAMPALAR, rampaGrubu, fuzeGrubu } from './FuzeModel.js';
import { FUZE_USSU } from '../world/FuzeUssu.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KA = 0x1b1d1c, yum = (u) => u * u * (3 - 2 * u), ara = (u, a, b) => yum(kistir((u - a) / (b - a), 0, 1));

/* ---------------- şasi ---------------- */
function sasi(K, R, teker, { on, arka, dingil, sahan }) {
  const u = on - arka, m = (on + arka) / 2; for (const s of [-1, 1]) K.kutu(0.14, 0.3, u, s * 0.42, 0.98, m, 'metal', R.d); for (let z = arka + 0.6; z < on; z += 1.3) K.kutu(0.8, 0.12, 0.12, 0, 0.98, z, 'metal', R.d);
  for (const z of dingil) { K.cubuk([-1.05, 0.62, z], [1.05, 0.62, z], 0.085, 'metal', R.d, { s: 10 }); K.kure(0.2, 0, 0.62, z, 'metal', R.d, { s: 12 }); for (const s of [-1, 1]) teker(K, s * 1.08, 0.62, z, 0.62, 0.38, R.a, true); }
  /* sahanlık, yan dolaplar, çamurluk, merdiven, egzoz, yedek teker */
  K.kutu(2.5, 0.09, sahan - arka, 0, 1.34, (sahan + arka) / 2, 'saten', R.k); for (const s of [-1, 1]) { K.kutu(0.05, 0.14, sahan - arka, s * 1.25, 1.34, (sahan + arka) / 2, 'saten', R.a); const D = dingil.filter((z) => z < sahan); for (let i = 0; i + 1 < D.length; i++) void i; const b = Math.max(...D) + 0.75; if (sahan - b > 0.8) { K.kutu(0.52, 0.56, sahan - b - 0.1, s * 0.98, 0.98, (sahan + b) / 2, 'saten', R.a); K.kutu(0.02, 0.4, sahan - b - 0.3, s * 1.245, 0.98, (sahan + b) / 2, 'saten', R.c); for (const q of [-1, 1]) K.kutu(0.03, 0.07, 0.05, s * 1.255, 1.12, (sahan + b) / 2 + q * (sahan - b) * 0.25, 'metal', R.d); } for (const z of D) K.kutu(0.46, 0.05, 1.32, s * 1.03, 1.3, z, 'saten', R.k); K.kutu(0.3, 0.13, 0.05, s * 0.98, 1.16, arka - 0.03, 'isik', 0xff3a2a); K.kutu(0.36, 0.3, 0.02, s * 0.98, 0.86, arka - 0.02, 'duz', KA); }
  K.kutu(2.5, 0.16, 0.12, 0, 0.95, arka - 0.02, 'metal', R.d); for (let i = 0; i < 6; i++) K.kutu(0.2, 0.1, 0.012, -1.0 + i * 0.4, 1.31, arka - 0.052, 'saten', i % 2 ? 0xe6e3d6 : 0xb3261c);
  for (let i = 0; i < 3; i++) K.kutu(0.42, 0.03, 0.14, -1.18, 0.55 + i * 0.3, sahan - 0.12, 'metal', R.d); K.cubuk([1.12, 1.0, sahan + 0.08], [1.12, 3.1, sahan + 0.08], 0.075, 'metal', 0x4a4d49, { s: 12 });
}
/** Dört denge ayağının duran kutuları; uzayan ayaklar ayrı gruptur. */
const AYAK = (on, arka) => [[-1, on], [1, on], [-1, arka], [1, arka]];
const kutular = (K, R, on, arka) => { for (const [s, z] of AYAK(on, arka)) { K.kutu(0.5, 0.22, 0.26, s * 1.12, 1.12, z, 'saten', R.k); K.kutu(0.24, 0.5, 0.24, s * 1.36, 1.08, z, 'saten', R.a); K.kutu(0.05, 0.3, 0.05, s * 1.49, 1.1, z, 'metal', 0xb8bcb5); } };

const ORTAK = { tur: 'teker', g: 2.7, geri: 4.5, don: 0.5, tirman: 0.5, kap: 2, zirh: 0.3, ses: 0.62, kapali: true, arka: null };
export const FUZE_ARACLARI = {
  gokperde: { ...ORTAK, ad: 'GÖKPERDE', volkAd: 'GÖKPERDE', d: 10.6, h: 3.4, can: 640, hiz: 16, ivme: 2.6, ding: 5.8, goz: KOKPITLER.gokperde.E, yari: 1.4, daire: [-3.9, -1.3, 1.3, 3.9], kamera: [15.5, 6], surucu: [0.6, 1.72, 3.6], yolcu: [-0.6, 1.72, 3.6], kabinZ: 1.9,
    fuze: { k: 'gokboru', adet: 4, yedek: 8, kur: 6, dolum: 9, menzil: 460, ara: 0.9, tanim: 'Kurulduğu yerde 460 metre çevresine gelen füzeyi ve uçağı kendi vurur.' },
    sasi: (K, R, t) => { sasi(K, R, t, { on: 5.0, arka: -5.2, dingil: [4.35, 2.95, -2.5, -3.95], sahan: 2.25 }); kutular(K, R, 1.6, -4.8); K.kutu(0.9, 0.9, 0.7, 0, 1.83, 1.75, 'saten', R.a); for (let i = 0; i < 5; i++) K.kutu(0.7, 0.03, 0.02, 0, 1.6 + i * 0.12, 2.11, 'duz', KA); K.cubuk([0, 2.2, 1.75], [0, 2.5, 1.75], 0.12, 'metal', R.d, { s: 14 }); } },
  yildiran: { ...ORTAK, ad: 'YILDIRAN', volkAd: 'YILDIRAN', d: 10.6, h: 3.3, can: 600, hiz: 15, ivme: 2.4, ding: 5.8, goz: KOKPITLER.yildiran.E, yari: 1.4, daire: [-3.9, -1.3, 1.3, 3.9], kamera: [15.5, 6], surucu: [0.6, 1.72, 3.6], yolcu: [-0.6, 1.72, 3.6], kabinZ: 1.9,
    fuze: { k: 'tulpar', adet: 1, yedek: 3, kur: 8, dolum: 26, menzil: 1300, ara: 0, olcek: 0.6, tanim: 'Tek ağır füze. Nereye kurarsan kur Drenova\'ya yetişir.' },
    sasi: (K, R, t) => { sasi(K, R, t, { on: 5.0, arka: -5.2, dingil: [4.35, 2.95, -2.5, -3.95], sahan: 2.25 }); kutular(K, R, 1.6, -4.8); for (const s of [-1, 1]) K.kutu(0.16, 0.55, 0.5, s * 0.62, 1.62, -4.55, 'saten', R.a); K.kutu(1.0, 0.5, 0.6, 0, 1.6, 1.85, 'saten', R.a); } },
  saganak: { ...ORTAK, ad: 'SAĞANAK', volkAd: 'SAĞANAK', d: 8.8, h: 3.3, can: 520, hiz: 19, ivme: 3.2, ding: 4.9, goz: KOKPITLER.saganak.E, yari: 1.38, daire: [-3, 0, 3], kamera: [13.5, 5.2], surucu: [0.6, 1.72, 2.7], yolcu: [-0.6, 1.72, 2.7], kabinZ: 1.0,
    fuze: { k: 'dolu', adet: 12, yedek: 36, kur: 4, dolum: 16, menzil: 430, ara: 0.3, tanim: 'On iki roketi arka arkaya atar, 430 metreye yetişir. Hedefe yaklaştırıp kur.' },
    sasi: (K, R, t) => { sasi(K, R, t, { on: 4.1, arka: -4.3, dingil: [3.45, 2.05, -1.9, -3.3], sahan: 1.35 }); kutular(K, R, 0.75, -3.95); } }
};

/** Kalkan kol, ayaklar, radar. `parca`: AracModel'in ağ kurucusu. */
export function fuzeAraciKur(cik, R, parca) {
  const F = cik.T.fuze, tip = cik.tip, sal = cik.sal, fir = cik.fir = { yuk: [] }, mrl = tip === 'saganak', [zo, za] = mrl ? [0.75, -3.95] : [1.6, -4.8];
  fir.ayak = parca((K) => { for (const [s, z] of AYAK(zo, za)) { K.cubuk([s * 1.36, 1.05, z], [s * 1.36, 0.42, z], 0.075, 'metal', 0xc4c8c1, { s: 12 }); K.silindir(0.26, 0.3, 0.09, s * 1.36, 0.42, z, 'metal', R.d, { s: 18 }); } }, 'arac-kule'); fir.ayak.position.y = 0.42; sal.add(fir.ayak);
  const bos = (ana, x, y, z, rx) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.x = rx; ana.add(o); fir.yuk.push(o); };
  if (mrl) {
    /* kundak: üsteki DOLU rampasının tablası, ters çevrilip kasaya oturur */
    const T = RAMPALAR.dolu; fir.tabla = new THREE.Group(); fir.tabla.position.set(0, 0.05, -1.7); const don = new THREE.Group(); don.rotation.y = PI; fir.kol = new THREE.Group(); fir.kol.position.set(0, T.pivot[1], 0); const c = (f) => parca(f, 'arac-kule');
    don.add(c((K) => { K.it(-T.pivot[0], 0, -T.pivot[2]); T.tabla(K); K.cek(); }), fir.kol); fir.kol.add(c((K) => T.kol(K))); fir.tabla.add(don); sal.add(fir.tabla); for (const [x, y] of T.yuva) bos(fir.kol, x, y, T.ileri, -PI / 2); fir.aci = [T.dinlen, 0.8];
  } else {
    fir.kol = new THREE.Group(); fir.kol.position.set(0, 1.62, -4.5); sal.add(fir.kol); fir.aci = [0, -PI / 2];
    if (tip === 'gokperde') {
      fir.kol.add(parca((K) => {
        for (const [i, [x, y]] of [[-0.46, 0.44], [0.46, 0.44], [-0.46, 1.32], [0.46, 1.32]].entries()) { K.silindir(0.4, 0.4, 5.9, x, y, 2.9, 'saten', i % 3 ? R.a : R.c, { rx: PI / 2, s: 26 }); for (const z of [0.2, 1.5, 2.9, 4.3, 5.6]) K.simit(0.405, 0.022, x, y, z, 'saten', R.k, { s: 26, k: 6 }); K.torna([[0.001, 0.09], [0.3, 0.08], [0.4, 0]], x, y, 5.85, 'saten', 0xc9c4b0, { rx: PI / 2, s: 26 }); K.torna([[0.001, 0.05], [0.34, 0.04], [0.4, 0]], x, y, -0.05, 'metal', R.d, { rx: -PI / 2, s: 24 }); K.kutu(0.05, 0.1, 4.6, x + (x < 0 ? -0.4 : 0.4), y, 2.9, 'saten', R.k); K.kutu(0.14, 0.1, 0.4, x + (x < 0 ? -0.42 : 0.42), y + 0.12, 1.0, 'metal', R.d); }
        for (const z of [0.7, 2.2, 3.7, 5.1]) { K.kutu(1.9, 0.09, 0.14, 0, 0.0, z, 'metal', R.d); K.kutu(1.9, 0.08, 0.12, 0, 0.88, z, 'metal', R.d); for (const s of [-1, 1]) K.kutu(0.07, 1.75, 0.12, s * 0.92, 0.88, z, 'metal', R.d); } for (const s of [-1, 1]) K.kutu(0.14, 0.18, 5.6, s * 0.5, -0.08, 2.8, 'saten', R.k);
      }, 'arac-kule')); for (const [x, y] of [[-0.46, 0.44], [0.46, 0.44], [-0.46, 1.32], [0.46, 1.32]]) bos(fir.kol, x, y, 2.3, PI / 2);
      fir.radar = parca((K) => { K.cubuk([0, 0, 0], [0, 0.5, 0], 0.09, 'metal', R.d, { s: 12 }); K.it(0, 0.95, 0.05, 0, -0.22); K.kutu(1.7, 1.05, 0.16, 0, 0, 0, 'saten', R.a); K.kutu(1.56, 0.92, 0.02, 0, 0, 0.09, 'saten', 0x39423a); for (let i = 0; i < 11; i++) K.kutu(0.02, 0.9, 0.012, -0.7 + i * 0.14, 0, 0.105, 'saten', 0x55604f); for (let i = 0; i < 6; i++) K.kutu(1.5, 0.014, 0.012, 0, -0.38 + i * 0.152, 0.107, 'saten', 0x55604f); for (const s of [-1, 1]) K.kutu(0.05, 0.9, 0.1, s * 0.5, 0, -0.11, 'metal', R.d); K.cek(); }, 'arac-kule'); fir.radar.position.set(0, 2.45, 1.75); sal.add(fir.radar);
    } else {
      fir.kol.add(parca((K) => { for (const s of [-1, 1]) K.kutu(0.13, 0.24, 6.3, s * 0.34, -0.05, 3.1, 'saten', R.k); for (let i = 0; i < 8; i++) K.cubuk([-0.34, -0.05, 0.4 + i * 0.75], [0.34, -0.05, 1.15 + i * 0.75], 0.03, 'metal', R.d, { s: 6 }); for (const z of [1.1, 3.0, 4.7]) { K.kutu(0.9, 0.1, 0.2, 0, 0.12, z, 'metal', R.d); for (const s of [-1, 1]) K.boru([[s * 0.42, 0.12, z], [s * 0.52, 0.42, z], [s * 0.42, 0.78, z], [s * 0.2, 0.95, z]], 0.045, 'saten', R.a, { s: 8, n: 14 }); } K.torna([[0.5, 0], [0.5, 0.1], [0.2, 0.14]], 0, 0.52, 0.02, 'metal', R.d, { rx: PI / 2, s: 24 }); K.kutu(1.0, 0.9, 0.12, 0, 0.42, -0.05, 'saten', R.a); }, 'arac-kule'));
      const f = fuzeGrubu(F.k); f.rotation.x = PI / 2; f.position.set(0, 0.52, 0.2); f.scale.setScalar(F.olcek); fir.kol.add(f); fir.yuk.push(f);
    }
    /* kaldırma pistonu: kasadan kola, boyu açıya göre */ fir.piston = parca((K) => { for (const s of [-1, 1]) { K.cubuk([s * 0.24, 0, 0], [s * 0.24, 0, 0.55], 0.085, 'metal', R.k, { s: 12 }); K.cubuk([s * 0.24, 0, 0.5], [s * 0.24, 0, 1], 0.055, 'metal', 0xcfd3cc, { s: 12 }); } }, 'arac-kule'); sal.add(fir.piston);
  }
  fir.u = 0; fir.guncelle = () => {
    const u = fir.u; fir.ayak.position.y = 0.42 - 0.75 * ara(u, 0, 0.28); const k = ara(u, 0.25, 1); fir.kol.rotation.x = fir.aci[0] + (fir.aci[1] - fir.aci[0]) * k; if (fir.tabla) fir.tabla.rotation.y = (fir.yon ?? 0) * k;
    if (fir.radar) { fir.radar.position.y = 1.95 + 0.5 * ara(u, 0.1, 0.6); if (u > 0.98) fir.radar.rotation.y += 0.022; else fir.radar.rotation.y *= 0.94; }
    if (fir.piston) { const c = Math.cos(fir.kol.rotation.x), s = Math.sin(fir.kol.rotation.x), L = 2.7, y = 1.62 - s * L - c * 0.12, z = -4.5 + c * L - s * 0.12, y0 = 1.42, z0 = -2.9; fir.piston.position.set(0, y0, z0); const dy = y - y0, dz = z - z0, m = Math.hypot(dy, dz); fir.piston.rotation.x = -Math.atan2(dy, dz); fir.piston.scale.z = m; }
  }; fir.guncelle();
}

/* ============================================================
   Yönetim: kurma, nişan, atış, hava nöbeti
   ============================================================ */
const KURULDU = ['Kurulduk komutanım, hedef bekliyoruz.', 'Ayaklar yerde, kol kalktı. Hazırız.', 'Sistem ayakta.'], VURDUK = ['Vurduk! Havada dağıldı.', 'Gökte bitti işi.', 'Düşürdük, parçalara dikkat!'];
export class FuzeAraclari {
  constructor(cephe) { this.c = cephe; this.D = cephe.dunya; this.no = 0; }
  get liste() { return this.c.filo.liste.filter((a) => a.T.fuze && a.canli && !a.yok); }
  /** Aracın füze durumu; ilk sorulduğunda dolu gelir. */
  hal(a) { return a.fz ??= { id: ++this.no, u: 0, is: null, kalan: a.T.fuze.adet, yedek: a.T.fuze.yedek, dol: 0, sira: 0, t: 0 }; }
  get kurulular() { return this.liste.filter((a) => a.fz?.u >= 1 && !a.fz.is); }

  /* ---------------- kurma ---------------- */
  /** @returns {string|null} neden olmadığı */
  kur(a) {
    const f = this.hal(a); if (f.is === 'atis') return 'Atış sürüyor.'; if (f.u > 0 && f.is !== 'topla') { f.is = 'topla'; ses.kapi?.('demir', false, a.p); return null; } if (f.is === 'topla') { f.is = 'kur'; return null; }
    if (Math.abs(a.v) > 0.6) return 'Önce tamamen dur.'; if (Math.max(Math.abs(a.egim), Math.abs(a.yatis)) > 0.16) return 'Zemin eğimli. Daha düz bir yer bul.'; a.v = 0; f.is = 'kur'; ses.kapi?.('demir', true, a.p); return null;
  }
  _isle(a, dt) {
    const f = this.hal(a), T = a.T.fuze, fir = a.m.fir; if (f.is === 'kur' || f.is === 'topla') { const once = f.u; f.u = kistir(f.u + dt / T.kur * (f.is === 'kur' ? 1 : -1.25), 0, 1); if (((f.u * 6) | 0) !== ((once * 6) | 0) && this.c.filo.uzaklik(a.p) < 90) ses.isabet?.('metal', a.p); if (f.u >= 1 && f.is === 'kur') { f.is = null; if (this.c.filo.binili === a) this.c.hud.altyazi(rastgeleSec(KURULDU), 2200); } if (f.u <= 0 && f.is === 'topla') f.is = null; }
    fir.u = f.u; if (f.u > 0) { a.kum.gaz = 0; a.kum.el = true; a.v = 0; }
    /* yeniden doldurma: kuruluyken ya da parkta */ if (f.kalan <= 0 && f.is !== 'atis') { if (f.yedek > 0) { f.dol += dt; if (f.dol >= T.dolum * (HILE.fuzeSinirsiz ? 0.1 : 1)) { f.dol = 0; const n = Math.min(T.adet, f.yedek); if (!HILE.fuzeSinirsiz) f.yedek -= n; f.kalan = n; fir.yuk.forEach((y, i) => { y.visible = i < n; }); if (this.c.filo.uzaklik(a.p) < 60) ses.sarjor?.('tak', a.p); } } }
    const P = this.D.aracParki?.merkez, usta = Math.hypot(a.p.x - FUZE_USSU.x, a.p.z - FUZE_USSU.z) < 60; if ((usta || (P && Math.abs(a.p.x - P.x) < 48 && Math.abs(a.p.z - P.z) < 19)) && f.yedek < T.yedek && Math.abs(a.v) < 0.5 && (f.ik = (f.ik ?? 0) + dt) > 4) { f.ik = 0; f.yedek = Math.min(T.yedek, f.yedek + T.adet); }
    if (f.is === 'atis') this._atis(a, f, T, dt); else if (f.u >= 1 && T.k === 'gokboru') this._nobet(a, f, T, dt);
  }

  /* ---------------- yere atış ---------------- */
  engel(a, x, z, dost = true) { const f = this.hal(a), T = a.T.fuze; if (T.k === 'gokboru') return 'Bu araç yer hedefine atmaz.'; if (f.u < 1) return 'Araç kurulu değil.'; return this.c.fuzeler.engel(T.k, x, z, { dost, yer: a.p, menzil: T.menzil }); }
  ates(a, x, z, { izle = false } = {}) {
    const f = this.hal(a), T = a.T.fuze; if (f.is) return 'Araç hazır değil.'; if (f.kalan <= 0) return f.yedek > 0 ? 'Yeni yük takılıyor.' : 'Füze kalmadı. Araç parkına ya da füze üssüne götür.'; const e = this.engel(a, x, z, false); if (e) return e;
    const y = this.D.yukseklik(x, z); if (a.m.fir.tabla) { const q = Math.atan2(x - a.p.x, z - a.p.z) - a.yaw; f.yonHedef = Math.atan2(Math.sin(q), Math.cos(q)); } f.is = 'atis'; f.t = 0; f.atildi = 0; f.r = { k: T.k, T: { dik: !a.m.fir.tabla }, yer: { konum: a.p }, yuk: a.m.fir.yuk, hedef: V(x, y, z), kaynak: 'el', olcek: T.olcek }; this.c.fuzeler.not(`${a.T.ad} ateşliyor. Hedef ${this.c.harita?._izgaraReferansi(x, z) ?? ''}.`); if (izle) this.c.fuzeler.izle(f.r); return null;
  }
  _atis(a, f, T, dt) {
    f.t += dt; const fir = a.m.fir; if (fir.tabla) fir.yon = (fir.yon ?? 0) + kistir((f.yonHedef ?? 0) - (fir.yon ?? 0), -dt * 0.9, dt * 0.9); const bas = fir.tabla ? Math.max(1.2, 0) : 2.4, hazir = !fir.tabla || Math.abs((f.yonHedef ?? 0) - fir.yon) < 0.02; if (!hazir) { f.t = Math.min(f.t, 0.6); return; } if (f.t < bas) return;
    a.nesne.updateWorldMatrix(true, true); while (f.kalan > 0 && f.t - bas >= f.atildi * T.ara) { this.c.fuzeler._firlat(f.r, T.adet === 1 ? 0 : T.adet - f.kalan); f.kalan--; f.atildi++; a.sars = 1; if (!T.ara) break; } if (f.kalan <= 0) f.is = null;
  }

  /* ---------------- hava nöbeti ---------------- */
  _nobet(a, f, T, dt) {
    if ((f.t -= dt) > 0) return; f.t = 0.25; if (f.kalan <= 0) return; const F = this.c.fuzeler, U = F.ucan, p = a.p; let en = null, u = T.menzil; const L = [...(this.c.dusmanFuze?.ucan ?? []), ...(this.c.maresal?.jetler ?? []), this.c.maresal?.heli];
    for (const h of L) { if (!h?.canli || !h.havada || (h.fuze && h.t < h.T * 0.34) || U.some((m) => m.ucak === h)) continue; const d = h.p.distanceTo(p); if (d < u) { u = d; en = h; } } if (!en) return;
    a.nesne.updateWorldMatrix(true, true); const no = T.adet - f.kalan; F._firlat({ k: T.k, T: { dik: true }, yer: { konum: a.p }, yuk: a.m.fir.yuk, hedef: en.p.clone(), kaynak: 'oto', ucak: en, vuruldu: () => { if (Math.random() < 0.6 && this.c.oyuncu.konum.distanceTo(a.p) < 160) this.c.hud.altyazi(`${a.T.ad}: ${rastgeleSec(VURDUK)}`, 1900); } }, no); f.kalan--; f.t = T.ara; a.sars = 1;
  }

  guncelle(dt) { for (const a of this.liste) this._isle(a, dt); }
  /** Panelde görünen tek satır. */
  metin(a) { const f = this.hal(a), T = a.T.fuze; if (f.is === 'kur') return `Kuruluyor %${Math.round(f.u * 100)}`; if (f.is === 'topla') return 'Toplanıyor'; if (f.is === 'atis') return 'Ateşleniyor'; if (f.kalan <= 0) return f.yedek > 0 ? `Dolduruyor ${Math.ceil(T.dolum - f.dol)} sn` : 'Füze bitti'; return f.u >= 1 ? (T.k === 'gokboru' ? `Nöbette, ${f.kalan} füze` : `Atışa hazır, ${f.kalan} füze`) : `${f.kalan} füze yüklü`; }
  ad(a) { const n = this.liste.filter((q) => q.tip === a.tip); return n.length > 1 ? `${a.T.ad} ${n.indexOf(a) + 1}` : a.T.ad; }
  R(a) { return FUZELER[a.T.fuze.k].R; }
}

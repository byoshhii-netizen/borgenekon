/* ============================================================
   SigaraMolasi.js — HAT SAKİNKEN BİR SİGARA

   İşi olmayan asker tüfeğini omzuna asar, göğüs cebinden paketi
   çıkarır, bir dal çeker, ağzına koyar, çakmağı avucunun içinde
   yakar. İçtikçe dal kısalır, külünü silkeler; bitince fiskeyle
   yere atar, izmarit orada kalır. Alarm verilirse yarıda bırakır.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';
import { TUT, bilekYeri, elDonus, elSec } from './ElBicim.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T1 = V(), T2 = V(), PI = Math.PI, yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const S = { as: 0.8, cep: 1.5, cik: 2.1, cek: 2.9, agiz: 3.7, kaldir: 4.4, cak: 5.2, yan: 6.1, indir: 6.9 };
let G = null;
function parcalar() {
  if (G) return G; const m = (c, r = 0.85, ek = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...ek }), sil = (r, L, y) => new THREE.CylinderGeometry(r, r, L, 8).translate(0, y, 0);
  return (G = { filtre: sil(0.0046, 0.026, 0.013), kagit: sil(0.0044, 1, 0.5), koz: new THREE.SphereGeometry(0.0046, 8, 6), mFiltre: m(0xc48a48), mKagit: m(0xf1ece0), paket: new THREE.BoxGeometry(0.056, 0.086, 0.023), mPaket: [m(0x7a1216, 0.5), m(0x7a1216, 0.5), m(0xf1e9d6, 0.5), m(0x7a1216, 0.5), m(0xe9dfc9, 0.5), m(0x9a1a1e, 0.5)], cakmak: new THREE.BoxGeometry(0.036, 0.055, 0.013), mCakmak: m(0xcaa24a, 0.25, { metalness: 1 }), kul: new THREE.CylinderGeometry(0.0043, 0.0040, 0.006, 8).translate(0, 0.003, 0), mKul: m(0x8b8984, 0.95), alev: new THREE.SphereGeometry(0.0058, 10, 12).scale(1, 2.7, 1).translate(0, 0.012, 0), mAlev: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, 0.7), toneMapped: false, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false }) });
}

export class SigaraMolasi {
  constructor(c) { this.c = c; this.L = []; this.bek = 6; }
  _uygun(a) { return a.canli && a.durumKodu === 'gorevde' && a.kok.visible && a.silahTasiyici && !a.arac && !a.hedefDusman && !a.sohbette && !a._selamAktif && !a.oyuncuyaDonuk && !a._sm && !a._ict && !a._durus && !a.ceza && !a._muh && !a._kovala && !a.tulum && (a._yuruHiz ?? 0) < 0.08 && (a.comelme ?? 0) < 0.1 && a.durum !== 'ates' && a.durum !== 'siperde' && !(a.taktik?.sonVurulma < 25); }
  get sakin() { const c = this.c; return !(c.dalgalar?.aktifDusmanlar?.length) && !c.isgal?.surer && !c.ozSavunma?.alarm && !(c.siren?.acik); }
  guncelle(dt) {
    const c = this.c, kam = c.motor.kamera.position, sakin = this.sakin; if ((this.bek -= dt) <= 0) { this.bek = rastgele(2.5, 7); if (sakin && this.L.length < 6) { const A = (c.birlik?.askerler ?? []).filter((a) => (a._smD ?? 0) < c.zaman && this._uygun(a) && a.konum.distanceToSquared(kam) < 6400); if (A.length) this.basla(A[(Math.random() * A.length) | 0]); } }
    for (let i = this.L.length - 1; i >= 0; i--) { const s = this.L[i], a = s.a; if (!a.canli || a.durumKodu !== 'gorevde' || a.arac || !a.silahTasiyici) { this._bitir(s, false); this.L.splice(i, 1); continue; } if (!s.kes && (!sakin || a.hedefDusman || a.emir !== s.em || a.orduG !== s.og || (a._yuruHiz ?? 0) > 2.2 || a._selamAktif || a._ict || a._durus || a.ceza || a.durum === 'ates')) { s.kes = true; s.kt = 0; if (s.dal) this._birak(s, true); } if (this._yurut(s, dt, a.konum.distanceToSquared(kam) < 6400)) { this._bitir(s, true); this.L.splice(i, 1); } }
  }
  basla(a) { a._sm = true; const s = { a, em: a.emir, og: a.orduG, t: 0, dal: null, boy: 0.055, w: 0, cek: 0, sayi: 0, cekis: 5 + (Math.random() * 4 | 0), don: 0, ara: rastgele(2.6, 4.2), kes: false, duman: 0 }; this.L.push(s); return s; }
  _parca(s, ad, geo, mal, kol) { if (s[ad]) return s[ad]; const n = new THREE.Mesh(geo, mal); n.castShadow = false; n.raycast = () => {}; kol.add(n); return (s[ad] = n); }
  _dalYap(s) { const P = parcalar(), g = new THREE.Group(), f = new THREE.Mesh(P.filtre, P.mFiltre), k = new THREE.Mesh(P.kagit, P.mKagit), o = new THREE.Mesh(P.koz, new THREE.MeshBasicMaterial({ color: 0x5a4a3a, toneMapped: false })); k.position.y = 0.026; k.scale.y = s.boy; o.position.y = 0.026 + s.boy; g.add(f, k, o); g.traverse((n) => { n.raycast = () => {}; }); { const u = new THREE.Mesh(P.kul, P.mKul); u.position.y = 0.026 + s.boy; g.add(u); s.kul = u; } g.traverse((n) => { n.raycast = () => {}; }); s.kagit = k; s.koz = o; s.dal = g; s.yanik = false; }
  /** Paket, çakmak ve dal: elin takılı biçimine asılır. */
  _esya(s, t) {
    const P = parcalar(), a = s.a, el = a._elB; if (!el?.sol || !el?.sag) return; const cak = t > S.kaldir + 0.3 && t < S.indir - 0.35;
    if (t > S.cep && t < S.kaldir - 0.2) { const n = this._parca(s, 'pk', P.paket, P.mPaket, el.sol); n.visible = true; n.position.set(0.032, -0.088, 0.030); n.rotation.set(PI / 2, 0, 0); } else if (s.pk) s.pk.visible = false;
    if (cak) { const n = this._parca(s, 'ck', P.cakmak, P.mCakmak, el.sol); n.visible = true; n.position.set(0.034, -0.088, 0.028); n.rotation.set(PI / 2, 0, 0); const y = t > S.cak && t < S.yan + 0.1; if (y && !s.alev) { s.alev = new THREE.Mesh(P.alev, P.mAlev.clone()); s.alev.raycast = () => {}; n.add(s.alev); s.alev.position.y = 0.043; s.isik = new THREE.PointLight(0xffa050, 0, 2.2, 2); s.isik.position.y = 0.05; } if (s.alev) { s.alev.visible = y; const r = Math.random(); s.alev.scale.set(0.9 + r * 0.2, 0.85 + r * 0.4, 0.9 + r * 0.2); } } else if (s.ck) s.ck.visible = false;
    if (t > S.cek - 0.35 && !s.dal && s.at === undefined) this._dalYap(s); if (s.dal) this._dalYeri(s, t > S.agiz - 0.02 && t < S.indir - 0.05); if (t > S.cak + 0.45) s.yanik = true;
  }
  _dalYeri(s, agizda) { const a = s.a, h = agizda ? a.kafaGrup : a._elB.sag; if (s.dal.parent !== h) h.add(s.dal); if (agizda) { s.dal.position.copy(DUDAK); s.dal.rotation.set(PI / 2 + 0.10, 0, -0.10); } else { s.dal.position.copy(TUT.dal); s.dal.rotation.set(0, 0, -PI / 2); } }
  _yurut(s, dt, yakin) {
    const a = s.a, P = parcalar(), el = a.kollar; s.t += dt; const t = s.t;
    if (s.kes) { s.kt += dt; s.w = Math.max(0, 1 - s.kt / 0.35); for (const q of ['pk', 'ck', 'alev']) if (s[q]) s[q].visible = false; this._duruma(s, s.w); return s.kt > 0.36; }
    s.w = yum(0, S.as, t); let bas = 0;
    if (t < S.indir) {
      /* sol: paketi çıkarır, sonra çakmak; sağ: dalı çeker, ağza koyar, alevi avucuyla korur */
      const p4 = yum(S.kaldir, S.cak, t), p5 = yum(S.yan, S.indir, t); bas = p4 * (1 - p5) * 0.20 + yum(S.as, S.cik, t) * (1 - yum(S.cek, S.agiz, t)) * 0.30;
    } else {
      s.don += dt; const D = s.don; s.cek = D > 0.8 && D < 1.75 && s.at === undefined ? 1 : 0; if (s.cek) { s.boy = Math.max(0.006, s.boy - dt * 0.0072); bas = -0.05; } else s.boy = Math.max(0.006, s.boy - dt * 0.0003); if (s.kagit) { s.kagit.scale.y = s.boy; s.kul.position.y = s.koz.position.y = 0.026 + s.boy; }
      if (D > 2.2 && !s.ufle) { s.ufle = true; if (yakin) for (let i = 0; i < 12; i++) this._ufle(a); }
      if (s.at === undefined && D > 2.5 + s.ara) { s.don = 0; s.ufle = false; s.sayi++; s.ara = rastgele(2.2, 5.5); if (s.sayi >= s.cekis || s.boy < 0.008) s.at = 0; }
      if (s.at !== undefined) { s.at += dt; if (s.at > 0.42 && s.dal) this._birak(s, false); if (s.at > 1.0) { s.kes = true; s.kt = 0; } }
    }
    const K = a.kafaGrup; K.rotation.x += bas; a._ek = a._ek ? [a._ek[0], a._ek[1], a._ek[2] + bas, a._ek[3]] : [0, 0, bas, 0]; K.updateMatrix(); this._duruma(s, s.w); if (s.w > 0.98) this._esya(s, t);
    if (s.dal) { s.koz.material.color.setRGB(...(s.yanik ? s.cek ? [5.2, 1.7, 0.3] : [1.5, 0.35, 0.08] : [0.30, 0.22, 0.16])); if (yakin && s.yanik && (s.duman -= dt) <= 0) { s.duman = 0.14; s.koz.getWorldPosition(T1); this.c.balistik.parcacikEkle({ konum: T1.clone(), hiz: V(isaretliRastgele(0.05), rastgele(0.26, 0.38), isaretliRastgele(0.05)), renk: new THREE.Color(0xb9bab6), boyut: 0.040, sure: 1.6, yercekimi: -0.02, surukleme: 0.6, saydam: 0.32 }); } }
    return false;
  }
  /** Tüfek sırta geçer, kollar anahtar duruşlar arasında akar. w: ağırlık */
  _duruma(s, w) {
    const a = s.a, n = a.silahTasiyici, e = w * w * (3 - 2 * w); if (n) { n.position.lerp(T1.set(-0.08, 1.14, -0.175), e); n.quaternion.slerp(Q1, e); } if (w <= 0.02) return;
    const A = agizYeri(a, s.ag ??= V()), U = agizYeri(a, s.au ??= V(), 0.026 + 0.055); for (const [kol, el] of [['sag', s.R ??= yeniEl()], ['sol', s.L ??= yeniEl()]]) {
      const [h, b] = s.kes || s.t >= S.indir ? this._icme(s, kol, el, A) : anahtar(kol, kol === 'sag' ? SAG : SOL, s.t, A, U, el); el.b = b;
      if (e < 1) { T1.set(kol === 'sag' ? 0.16 : -0.04, kol === 'sag' ? 1.10 : 1.16, kol === 'sag' ? 0.24 : 0.34); el.p.lerpVectors(T1, h.p, e); } else el.p.copy(h.p); a._koluHedefe(kol, el.p, h.q, kol === 'sag' ? YON_S : YON_L); if (e > 0.5) elSec(a, kol, b); }
  }
  /** Yaktıktan sonra: el ağza gider, çeker, iner; arada külünü silkeler. */
  _icme(s, kol, el, A) {
    if (kol === 'sol') { koy(el.a, 'sol', DINLEN_L); return [el.a, 'yari']; } const D = s.don, asagi = s.a._smAsagi ??= Math.random() < 0.55;
    koy(el.b0, 'sag', asagi ? DUR_A : DUR_B); koy(el.a, 'sag', { ...AGIZDA, p: A }); let u = s.kes ? 0 : yum(0, 0.75, D) * (1 - yum(1.75, 2.5, D)); if (s.sayi === 0 && D < 0.75) u = 1; if (s.at !== undefined) u = 0;
    const p = el.h.p.lerpVectors(el.b0.p, el.a.p, u); p.z += Math.sin(u * PI) * 0.045; el.h.q.slerpQuaternions(el.b0.q, el.a.q, u); if (D > 3.0 && D < 3.35 && s.sayi % 2 === 1) p.y += Math.sin((D - 3) / 0.35 * PI * 3) * 0.012; else p.y += Math.sin(D * 1.7) * 0.003;
    if (s.at !== undefined) { koy(el.a, 'sag', FISKE); const f = yum(0, 0.35, s.at) * (1 - yum(0.6, 1, s.at)); p.lerp(el.a.p, f); el.h.q.slerp(el.a.q, f); p.z += 0.09 * yum(0.35, 0.46, s.at) * (1 - yum(0.6, 1, s.at)); } return [el.h, s.dal ? 'sigara' : 'yari'];
  }
  _ufle(a) { const s = Math.sin(a.yaw), q = Math.cos(a.yaw), v = rastgele(0.5, 1.1); a.kafaGrup.getWorldPosition(T2); this.c.balistik.parcacikEkle({ konum: V(T2.x + s * 0.16, T2.y - 0.02, T2.z + q * 0.16), hiz: V(s * v + isaretliRastgele(0.12), rastgele(0.02, 0.22), q * v + isaretliRastgele(0.12)), renk: new THREE.Color(0xc4c5c0), boyut: rastgele(0.10, 0.20), sure: rastgele(1.2, 2.2), yercekimi: -0.02, surukleme: 1.6, saydam: 0.38 }); }
  /** Dal elden çıkar, izmarit olur. */
  _birak(s, dusur) { const a = s.a; s.dal.updateWorldMatrix(true, false); s.dal.getWorldPosition(T1); const y = Math.sin(a.yaw), q = Math.cos(a.yaw), h = dusur ? 0.4 : rastgele(1.6, 2.6); this.c.izmaritler?.at(T1.clone(), V(y * h + isaretliRastgele(0.4), dusur ? 0.2 : rastgele(1.4, 2.2), q * h + isaretliRastgele(0.4)), { boy: kistir(0.45 + s.boy * 9, 0.45, 1), yanik: s.yanik }); s.dal.removeFromParent(); s.koz.material.dispose(); s.dal = null; }
  _bitir(s, normal) { const a = s.a; if (s.dal) this._birak(s, true); for (const q of ['pk', 'ck']) s[q]?.removeFromParent(); s.alev?.material.dispose(); a._sm = false; a._smD = this.c.zaman + (normal ? rastgele(110, 300) : rastgele(40, 90)); }
  temizle() { for (const s of this.L) this._bitir(s, false); this.L.length = 0; this.bek = 8; for (const a of this.c.birlik?.askerler ?? []) a._smD = 0; }
}
/* ---------------- anahtar duruşlar ----------------
   Her satır: [an, { t: tutma noktası, p: yer, f: parmak yönü, a: avuç yönü, b: el biçimi }]
   p 'agiz' ise dudak, 'uc' ise ağızdaki dalın ucu. */
const DUDAK = V(0.010, -0.020, 0.128), DINLEN_R = { t: TUT.bilek, p: V(0.262, 0.905, 0.060), f: V(-0.05, -1, 0.12), a: V(-1, 0, 0.12), b: 'yari' }, DINLEN_L = { ...DINLEN_R, p: V(-0.262, 0.905, 0.060), f: V(0.05, -1, 0.12), a: V(1, 0, 0.12) };
const AGIZDA = { t: TUT.dal, p: 'agiz', f: V(-0.62, 0.72, -0.10), a: V(-0.30, -0.12, -0.94), b: 'sigara' }, DUR_A = { t: TUT.bilek, p: V(0.272, 0.915, 0.085), f: V(-0.06, -0.96, 0.28), a: V(-1, 0.05, 0.16), b: 'sigara' }, DUR_B = { t: TUT.bilek, p: V(0.215, 1.075, 0.235), f: V(-0.42, 0.12, 0.90), a: V(-0.80, -0.58, -0.30), b: 'sigara' }, FISKE = { t: TUT.bilek, p: V(0.20, 1.17, 0.27), f: V(-0.10, 0.20, 0.97), a: V(-0.75, -0.65, 0), b: 'sigara' };
const PK = { t: TUT.avuc, p: V(-0.015, 1.225, 0.275), f: V(0.70, 0.25, 0.62), a: V(0.60, 0.05, -0.80), b: 'yumruk' }, CP = { t: TUT.avuc, p: V(-0.10, 1.285, 0.165), f: V(0.80, 0.45, 0.05), a: V(0.10, 0, -1), b: 'yumruk' }, CPA = { ...CP, p: V(-0.155, 1.10, 0.165), f: V(0.70, -0.40, 0.10) }, CK = { t: TUT.avuc, p: 'uc', d: V(-0.006, -0.082, 0.004), f: V(0.86, 0.10, 0.36), a: V(0.35, 0, -0.90), b: 'yumruk' };
const CEK = { t: TUT.uc, p: V(0.012, 1.315, 0.290), f: V(-0.62, -0.62, 0.30), a: V(-0.45, -0.10, -0.90), b: 'sigara' }, SIP = { t: TUT.avuc, p: 'uc', d: V(0.055, 0.004, 0.040), f: V(-0.50, 0.84, 0.10), a: V(-0.80, -0.10, -0.60), b: 'siper' };
const SAG = [[S.as, DINLEN_R], [S.cep, DINLEN_R], [S.cik + 0.15, CEK], [S.cek - 0.35, CEK], [S.cek, { ...CEK, p: V(0.03, 1.375, 0.300) }], [S.agiz, AGIZDA], [S.agiz + 0.55, { ...SIP, p: V(0.17, 1.36, 0.25), d: undefined }], [S.cak - 0.1, SIP], [S.yan, SIP], [S.indir - 0.1, AGIZDA]];
const SOL = [[S.as, DINLEN_L], [S.cep, CP], [S.cik, PK], [S.agiz - 0.2, PK], [S.kaldir - 0.2, CPA], [S.kaldir + 0.1, CPA], [S.cak - 0.15, CK], [S.yan + 0.1, CK], [S.indir - 0.35, CPA], [S.indir, DINLEN_L]];
const yeniEl = () => { const y = () => ({ p: V(), q: new THREE.Quaternion() }); return { a: y(), b0: y(), h: y(), p: V(), b: 'yari' }; }, KP = V();
function koy(d, kol, k, A, U) { elDonus(kol, k.f, k.a, d.q); const h = k.p === 'agiz' ? A : k.p === 'uc' ? U : k.p; KP.copy(h); if (k.d) KP.add(k.d); bilekYeri(kol, KP, d.q, k.t, d.p); return d; }
function anahtar(kol, L, t, A, U, el) { let i = 0; while (i < L.length - 1 && t >= L[i + 1][0]) i++; const a = L[i][1], b = (L[i + 1] ?? L[i])[1], u = L[i + 1] ? yum(L[i][0], L[i + 1][0], t) : 0; koy(el.b0, kol, a, A, U); koy(el.a, kol, b, A, U); el.h.p.lerpVectors(el.b0.p, el.a.p, u); if (a !== b) el.h.p.z += Math.sin(u * PI) * 0.03; el.h.q.slerpQuaternions(el.b0.q, el.a.q, u); return [el.h, u > 0.45 ? b.b : a.b]; }
/** Dudağın ortası (ya da ağızdaki dalın ucu), gövde uzayında. */
function agizYeri(k, d, ileri = 0) { const K = k.kafaGrup, ana = k.kollar.sag.omuz.parent; if (!K.matrixAutoUpdate) K.updateMatrix(); d.copy(DUDAK); if (ileri) { d.z += ileri * 0.99; d.y -= ileri * 0.10; } if (K.parent === ana) { K.updateMatrix(); return d.applyMatrix4(K.matrix); } K.updateWorldMatrix(true, false); K.localToWorld(d); ana.updateWorldMatrix(true, false); return ana.worldToLocal(d); }

/* ---------------- el ağza ----------------
   Baş nerede olursa olsun (ayakta, bağdaşta, araçta) dal iki parmağın
   arasında dudağa değer. taban: elin dinlendiği bilek yeri. */
const AE = yeniEl(), AP = V(), BARDAK_AGZI = V(-0.045, -0.088, 0.040);
export function agzaEl(k, taban, u, kol = 'sag', dudak = null, bicim = 'sigara') {
  const i = kol === 'sag' ? 1 : -1; if (dudak) { AP.copy(dudak); AP.x *= i; const an = k.kollar[kol].omuz.parent; k.kafaGrup.updateWorldMatrix(true, false); an.updateWorldMatrix(true, false); k.kafaGrup.localToWorld(AP); an.worldToLocal(AP); } else agizYeri(k, AP);
  const ic = bicim === 'kavra', F1 = ic ? V(-0.80 * i, 0.33, 0.44) : V(-0.62 * i, 0.72, -0.10), A1 = ic ? V(-0.55 * i, -0.48, -0.64) : V(-0.30 * i, -0.12, -0.94), F0 = ic ? V(-0.80 * i, 0.05, 0.55) : V(-0.42 * i, 0.12, 0.90), A0 = ic ? V(-0.55 * i, 0, -0.83) : V(-0.80 * i, -0.58, -0.30), tut = ic ? BARDAK_AGZI : TUT.dal; if (ic) AP.z += 0.020;
  elDonus(kol, F0, A0, AE.b0.q); elDonus(kol, F1, A1, AE.a.q); bilekYeri(kol, AP, AE.a.q, tut, AE.a.p); AE.h.p.lerpVectors(taban, AE.a.p, u); AE.h.p.z += Math.sin(u * PI) * 0.05; AE.h.q.slerpQuaternions(AE.b0.q, AE.a.q, u); k._koluHedefe(kol, AE.h.p, AE.h.q); elSec(k, kol, bicim);
}
const Q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.7, 0.35, 1.45)), YON_S = V(0.75, -1, -0.25), YON_L = V(-0.7, -1, -0.25);

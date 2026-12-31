/* ============================================================
   SigaraMolasi.js — HAT SAKİNKEN BİR SİGARA

   İşi olmayan asker tüfeğini omzuna asar, göğüs cebinden paketi
   çıkarır, bir dal çeker, ağzına koyar, çakmağı avucunun içinde
   yakar. İçtikçe dal kısalır, külünü silkeler; bitince fiskeyle
   yere atar, izmarit orada kalır. Alarm verilirse yarıda bırakır.
   ============================================================ */
import * as THREE from 'three';
import { kistir, rastgele, isaretliRastgele } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T1 = V(), T2 = V(), PI = Math.PI, yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const AGIZ = V(0.030, 1.565, 0.185), CEP = V(0.09, 1.30, 0.165), PAKET = V(0.03, 1.235, 0.265), YAN = V(0.255, 0.985, 0.135), CAKMAK = V(-0.012, 1.548, 0.262), SOLCEP = V(-0.12, 1.12, 0.16), SOLYAN = V(-0.235, 0.86, 0.045);
const S = { as: 0.8, cep: 1.5, cik: 2.1, cek: 2.9, agiz: 3.7, kaldir: 4.4, cak: 5.2, yan: 6.1, indir: 6.9 };
let G = null;
function parcalar() {
  if (G) return G; const m = (c, r = 0.85, ek = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...ek }), sil = (r, L, y) => new THREE.CylinderGeometry(r, r, L, 8).translate(0, y, 0);
  return (G = { filtre: sil(0.0046, 0.026, 0.013), kagit: sil(0.0044, 1, 0.5), koz: new THREE.SphereGeometry(0.0046, 8, 6), mFiltre: m(0xc48a48), mKagit: m(0xf1ece0), paket: new THREE.BoxGeometry(0.056, 0.086, 0.023), mPaket: [m(0x7a1216, 0.5), m(0x7a1216, 0.5), m(0xf1e9d6, 0.5), m(0x7a1216, 0.5), m(0xe9dfc9, 0.5), m(0x9a1a1e, 0.5)], cakmak: new THREE.BoxGeometry(0.036, 0.055, 0.013), mCakmak: m(0xcaa24a, 0.25, { metalness: 1 }) });
}

export class SigaraMolasi {
  constructor(c) { this.c = c; this.L = []; this.bek = 6; }
  _uygun(a) { return a.canli && a.durumKodu === 'gorevde' && a.kok.visible && a.silahTasiyici && !a.arac && !a.hedefDusman && !a.sohbette && !a._selamAktif && !a.oyuncuyaDonuk && !a._sm && !a.tulum && (a._yuruHiz ?? 0) < 0.08 && (a.comelme ?? 0) < 0.1 && a.durum !== 'ates' && a.durum !== 'siperde' && !(a.taktik?.sonVurulma < 25); }
  get sakin() { const c = this.c; return !(c.dalgalar?.aktifDusmanlar?.length) && !c.isgal?.surer && !c.ozSavunma?.alarm && !(c.siren?.acik); }
  guncelle(dt) {
    const c = this.c, kam = c.motor.kamera.position, sakin = this.sakin; if ((this.bek -= dt) <= 0) { this.bek = rastgele(2.5, 7); if (sakin && this.L.length < 6) { const A = (c.birlik?.askerler ?? []).filter((a) => (a._smD ?? 0) < c.zaman && this._uygun(a) && a.konum.distanceToSquared(kam) < 6400); if (A.length) this.basla(A[(Math.random() * A.length) | 0]); } }
    for (let i = this.L.length - 1; i >= 0; i--) { const s = this.L[i], a = s.a; if (!a.canli || a.durumKodu !== 'gorevde' || a.arac || !a.silahTasiyici) { this._bitir(s, false); this.L.splice(i, 1); continue; } if (!s.kes && (!sakin || a.hedefDusman || a.emir !== s.em || a.orduG !== s.og || (a._yuruHiz ?? 0) > 2.2 || a._selamAktif || a.durum === 'ates')) { s.kes = true; s.kt = 0; if (s.dal) this._birak(s, true); } if (this._yurut(s, dt, a.konum.distanceToSquared(kam) < 6400)) { this._bitir(s, true); this.L.splice(i, 1); } }
  }
  basla(a) { a._sm = true; const s = { a, em: a.emir, og: a.orduG, t: 0, dal: null, boy: 0.055, w: 0, cek: 0, sayi: 0, cekis: 5 + (Math.random() * 4 | 0), don: 0, ara: rastgele(2.6, 4.2), hd: V().copy(YAN), hs: V().copy(SOLYAN), kes: false, duman: 0 }; this.L.push(s); return s; }
  _parca(s, ad, geo, mal, kol) { if (s[ad]) return s[ad]; const n = new THREE.Mesh(geo, mal); n.castShadow = false; n.raycast = () => {}; kol.add(n); return (s[ad] = n); }
  _dalYap(s) { const P = parcalar(), g = new THREE.Group(), f = new THREE.Mesh(P.filtre, P.mFiltre), k = new THREE.Mesh(P.kagit, P.mKagit), o = new THREE.Mesh(P.koz, new THREE.MeshBasicMaterial({ color: 0x5a4a3a, toneMapped: false })); k.position.y = 0.026; k.scale.y = s.boy; o.position.y = 0.026 + s.boy; g.add(f, k, o); g.traverse((n) => { n.raycast = () => {}; }); s.kagit = k; s.koz = o; s.dal = g; s.yanik = false; }
  _dalYeri(s, agizda) { if (!s.dal) return; const a = s.a, h = agizda ? a.kafaGrup : a.kollar.sag.el; if (s.dal.parent !== h) h.add(s.dal); if (agizda) { s.dal.position.set(0.016, -0.018, 0.118); s.dal.rotation.set(PI / 2 + 0.10, 0, -0.22); } else { s.dal.position.set(-0.006, -0.088, 0.030); s.dal.rotation.set(PI / 2 - 0.35, 0, 0.35); } }
  _yurut(s, dt, yakin) {
    const a = s.a, P = parcalar(), el = a.kollar; s.t += dt; const t = s.t;
    if (s.kes) { s.kt += dt; s.w = Math.max(0, 1 - s.kt / 0.35); for (const q of ['pk', 'ck', 'alev']) if (s[q]) s[q].visible = false; this._duruma(s, s.w); return s.kt > 0.36; }
    s.agz = 0; s.w = yum(0, S.as, t); const d = T1.copy(YAN), l = T2.copy(SOLYAN); let bas = 0;
    if (t < S.indir) {
      /* sol: paketi çıkarır, sonra çakmak; sağ: dalı çeker, ağza koyar */
      const p1 = yum(S.as, S.cep, t), p2 = yum(S.cep, S.cik, t), p3 = yum(S.agiz, S.kaldir, t), p4 = yum(S.kaldir, S.cak, t), p5 = yum(S.yan, S.indir, t); l.lerp(SOLCEP, p1).lerp(PAKET, p2).lerp(SOLCEP, p3).lerp(CAKMAK, p4).lerp(SOLYAN, p5);
      const c1 = yum(S.cik - 0.2, S.cek - 0.35, t), c2 = yum(S.cek, S.agiz, t), c3 = yum(S.agiz, S.agiz + 0.4, t), c4 = yum(S.kaldir, S.cak, t); d.lerp(V(PAKET.x + 0.03, PAKET.y + 0.07, PAKET.z + 0.02), c1).lerp(AGIZ, c2).lerp(V(0.10, 1.45, 0.26), c3 * (1 - c4)).lerp(V(0.055, 1.555, 0.300), c4).lerp(AGIZ, p5 * 0.4);
      bas = yum(S.kaldir, S.cak, t) * (1 - p5) * 0.24 + yum(S.as, S.cik, t) * (1 - c2) * 0.30;
      if (t > S.cep && t < S.kaldir - 0.3) { const n = this._parca(s, 'pk', P.paket, P.mPaket, el.sol.el); n.visible = true; n.position.set(0.012, -0.075, 0.040); n.rotation.set(0.5, 0.2, 0.2); } else if (s.pk) s.pk.visible = false;
      if (t > S.kaldir && t < S.indir) { const n = this._parca(s, 'ck', P.cakmak, P.mCakmak, el.sol.el); n.visible = true; n.position.set(0.004, -0.078, 0.034); n.rotation.set(0.4, 0, 0.1); const y = t > S.cak && t < S.yan + 0.1; if (y && !s.alev) { s.alev = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.030, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, 0.7), toneMapped: false, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); s.alev.raycast = () => {}; n.add(s.alev); s.alev.position.y = 0.045; } if (s.alev) { s.alev.visible = y; s.alev.scale.set(1, 0.8 + Math.random() * 0.4, 1); } } else if (s.ck) s.ck.visible = false;
      if (t > S.cek - 0.35 && !s.dal) this._dalYap(s); if (s.dal) this._dalYeri(s, t > S.agiz - 0.08); if (t > S.cak + 0.45 && !s.yanik) s.yanik = true;
    } else {
      /* içme: el ağza gider, çeker, iner; arada külünü silkeler */ s.don += dt; const D = s.don, u = yum(0, 0.55, D) * (1 - yum(1.75, 2.4, D)); s.agz = u; d.y += Math.sin(D * 1.7) * 0.004; this._dalYeri(s, u > 0.90 || (s.sayi === 0 && D < 0.5)); s.cek = D > 0.6 && D < 1.75 ? 1 : 0; if (s.cek) { s.boy = Math.max(0.006, s.boy - dt * 0.0060); bas = -0.05; } else s.boy = Math.max(0.006, s.boy - dt * 0.0003); s.kagit.scale.y = s.boy; s.koz.position.y = 0.026 + s.boy;
      if (D > 2.0 && !s.ufle) { s.ufle = true; if (yakin) for (let i = 0; i < 8; i++) this._ufle(a); } const sl = D > 3.0 && D < 3.35 && s.sayi % 2 === 1; if (sl) { d.y += Math.sin((D - 3) / 0.35 * PI * 3) * 0.012; }
      if (D > 2.4 + s.ara) { s.don = 0; s.ufle = false; s.sayi++; s.ara = rastgele(2.2, 5.5); if (s.sayi >= s.cekis || s.boy < 0.008) { s.at = 0; } }
      if (s.at !== undefined) { s.at += dt; const f = yum(0, 0.35, s.at), g = yum(0.35, 0.46, s.at); d.copy(YAN).lerp(V(0.16, 1.12, 0.26), f).lerp(V(0.24, 1.16, 0.42), g); if (s.at > 0.42 && s.dal) this._birak(s, false); if (s.at > 1.0) { s.kes = true; s.kt = 0; } }
    }
    s.hd.lerp(d, 1 - Math.exp(-16 * dt)); s.hs.lerp(l, 1 - Math.exp(-14 * dt)); this._duruma(s, s.w); a.kafaGrup.rotation.x += bas;
    if (s.dal) { s.koz.material.color.setRGB(...(s.yanik ? s.cek ? [5.2, 1.7, 0.3] : [1.5, 0.35, 0.08] : [0.30, 0.22, 0.16])); if (yakin && s.yanik && (s.duman -= dt) <= 0) { s.duman = 0.14; s.koz.getWorldPosition(T1); this.c.balistik.parcacikEkle({ konum: T1.clone(), hiz: V(isaretliRastgele(0.05), rastgele(0.26, 0.38), isaretliRastgele(0.05)), renk: new THREE.Color(0xb9bab6), boyut: 0.040, sure: 1.6, yercekimi: -0.02, surukleme: 0.6, saydam: 0.32 }); } }
    return false;
  }
  /** Tüfek sırta geçer, kollar hedefe gider. w: ağırlık */
  _duruma(s, w) {
    const a = s.a, n = a.silahTasiyici; if (!n) return; const e = w * w * (3 - 2 * w); n.position.lerp(T1.set(-0.08, 1.14, -0.175), e); n.quaternion.slerp(Q1, e); if (w > 0.02) { T1.copy(s.hd).lerp(T2.set(0.16, 1.10, 0.24), 1 - e); if (s.agz > 0.01) agzaEl(a, T1.clone(), s.agz * e); else { a._koluHedefe('sag', T1, null, YON_S); a.kollar.sag.el.quaternion.identity(); } a._koluHedefe('sol', T1.copy(s.hs).lerp(T2.set(-0.04, 1.16, 0.34), 1 - e), null, YON_L); }
  }
  _ufle(a) { const s = Math.sin(a.yaw), q = Math.cos(a.yaw), v = rastgele(0.5, 1.1); a.kafaGrup.getWorldPosition(T2); this.c.balistik.parcacikEkle({ konum: V(T2.x + s * 0.16, T2.y - 0.02, T2.z + q * 0.16), hiz: V(s * v + isaretliRastgele(0.12), rastgele(0.02, 0.22), q * v + isaretliRastgele(0.12)), renk: new THREE.Color(0xc4c5c0), boyut: rastgele(0.10, 0.20), sure: rastgele(1.2, 2.2), yercekimi: -0.02, surukleme: 1.6, saydam: 0.38 }); }
  /** Dal elden çıkar, izmarit olur. */
  _birak(s, dusur) { const a = s.a; s.dal.updateWorldMatrix(true, false); s.dal.getWorldPosition(T1); const y = Math.sin(a.yaw), q = Math.cos(a.yaw), h = dusur ? 0.4 : rastgele(1.6, 2.6); this.c.izmaritler?.at(T1.clone(), V(y * h + isaretliRastgele(0.4), dusur ? 0.2 : rastgele(1.4, 2.2), q * h + isaretliRastgele(0.4)), { boy: kistir(0.45 + s.boy * 9, 0.45, 1), yanik: s.yanik }); s.dal.removeFromParent(); s.koz.material.dispose(); s.dal = null; }
  _bitir(s, normal) { const a = s.a; if (s.dal) this._birak(s, true); for (const q of ['pk', 'ck']) s[q]?.removeFromParent(); s.alev?.material.dispose(); a._sm = false; a._smD = this.c.zaman + (normal ? rastgele(110, 300) : rastgele(40, 90)); }
  temizle() { for (const s of this.L) this._bitir(s, false); this.L.length = 0; this.bek = 8; for (const a of this.c.birlik?.askerler ?? []) a._smD = 0; }
}
/* ---------------- el ağza ----------------
   Baş nerede olursa olsun (ayakta, bağdaşta, araçta) dal iki parmağın
   arasında dudağa değer: bilek, dudaktan geriye doğru hesaplanır. */
const TUT = V(-0.006, -0.090, 0.030), DUDAK = V(0.013, -0.014, 0.150), AM = new THREE.Matrix4(), AX = V(), AY = V(), AZ = V(), AP = V(), AH = V(), AQ = new THREE.Quaternion(), AK = new THREE.Quaternion();
export function agzaEl(k, taban, u, kol = 'sag', dudak = DUDAK) {
  const K = k.kollar[kol], i = kol === 'sag' ? 1 : -1; k.kafaGrup.updateWorldMatrix(true, false); const ana = K.omuz.parent; ana.updateWorldMatrix(true, false); AP.copy(dudak); AP.x *= i; k.kafaGrup.localToWorld(AP); ana.worldToLocal(AP);
  /* parmaklar yukarı ve içe, avuç yüze dönük */ AY.set(i * 0.62, -0.74, 0.26).normalize(); AX.set(i * 0.42, 0.10, 0.90); AX.addScaledVector(AY, -AX.dot(AY)).normalize(); AZ.crossVectors(AX, AY); AQ.setFromRotationMatrix(AM.makeBasis(AX, AY, AZ)); AH.set(TUT.x, TUT.y, TUT.z).applyQuaternion(AQ); AP.sub(AH);
  AH.copy(taban).lerp(AP, u); AH.z += Math.sin(u * Math.PI) * 0.05; k._koluHedefe(kol, AH); if (u > 0.02) { AK.copy(K.el.quaternion); k._koluHedefe(kol, AH, AQ); const h = K.el.quaternion.clone(); K.el.quaternion.copy(AK).slerp(h, u * u * (3 - 2 * u)); }
}
const Q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.7, 0.35, 1.45)), YON_S = V(0.75, -1, -0.25), YON_L = V(-0.7, -1, -0.25);

/* ============================================================
   Koltuklar.js — ARAÇTA HERKESİN BİR YERİ VAR

   Araca binen asker bir koltuk numarası alır ve inene kadar onu
   taşır. Senin oturduğun yer, başkasının oturduğu ya da birine
   ayrılmış yer verilmez.

     oturaklar(T, tip)     aracın yerleri: ön koltuk, arka sıralar, kasa
     bosYer(f, a, s)       s için uygun boş yer; yoksa -1
     oturanPozu(f, a, s)   direksiyonu tutan şoför, tüfeği dizinde
                           oturan er, sarsıntıya uyan gövdeler
   ============================================================ */
import * as THREE from 'three';
import { bacakCoz } from './AracIci.js';
import { bilekYeri, elBirak, elDonus, elSec } from './ElBicim.js';
import { kistir } from '../core/Utils.js';
import { KOKPITLER, SIRALAR, oturusu } from './Kokpit.js';

const KAVRA = new THREE.Vector3(-0.022, -0.082, 0.004), A2 = new THREE.Vector3(), A3 = new THREE.Vector3(), Q3 = new THREE.Quaternion();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, A = V(), B = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), YU = V(0, 1, 0);

/** Her yer: {y: [x, y, z, yön], tur: 'on' | 'sira' | 'kasa' | 'gizli'} */
export function oturaklar(T, tip) {
  if (T._ot) return T._ot; const L = [], E = KOKPITLER[tip]?.E, sr = SIRALAR[tip]; if (T.arka) { for (const y of T.arka) L.push({ y, tur: 'kasa', top: y[4] ?? null }); if (T.yolcu && T.tur === 'teker' && tip !== 'traktor') L.push({ y: T.yolcu, tur: 'on' }); }
  else { if (sr && E && T.surucu) for (const q of oturusu(tip).sira) for (const x of q.X) L.push({ y: [x, q.kal + 0.13, q.z, 0], tur: 'sira' }); if (T.yolcu && T.surucu) L.push({ y: T.yolcu, tur: 'on' }); while (L.length < T.kap && !sr) L.unshift({ y: null, tur: 'gizli' }); }
  return (T._ot = L);
}
/** Aracın asker alabileceği en çok sayı. */
export const kapasite = (a) => Math.min(a.T.kap, oturaklar(a.T, a.tip).length);
const tutulan = (f, a, s) => { const D = new Set(); for (const q of a.koltuk.arka) if (q !== s && q !== 'npc' && q.aracNo >= 0) D.add(q.aracNo); for (const q of f.binecek) if (q.a === a && q.s !== s && q.no >= 0) D.add(q.no); if (a.koltuk.ben >= 0) D.add(a.koltuk.ben); if (a.koltuk.yolcu) oturaklar(a.T, a.tip).forEach((o, i) => { if (o.tur === 'on') D.add(i); }); return D; };
/** Kalabalıkta arka sıralar önce dolar; tek kişi öne oturur. */
export function bosYer(f, a, s, kalabalik = false) {
  const L = oturaklar(a.T, a.tip), D = tutulan(f, a, s), on = L.findIndex((o) => o.tur === 'on'); if (!kalabalik && on >= 0 && !D.has(on) && a.koltuk.surucu !== s) return on; for (let i = 0; i < L.length; i++) if (!D.has(i)) return i; return -1;
}
/** Oyuncu öne geçecekse öndeki er arkaya kayar; yer yoksa iner. */
export function onuBosalt(f, a) {
  const L = oturaklar(a.T, a.tip), on = L.findIndex((o) => o.tur === 'on'), s = a.koltuk.arka.find((q) => q !== 'npc' && q.aracNo === on); if (!s || on < 0) return; const D = tutulan(f, a, s); D.add(on); for (let i = 0; i < L.length; i++) if (!D.has(i)) { s.aracNo = i; return; } a.koltuk.arka.splice(a.koltuk.arka.indexOf(s), 1); f._kalk(s, a, 1);
}
/** Askerin aracın hangi parçasında, neresinde oturduğu. */
export function yeri(a, s) { const o = s.aracRol === 'surucu' ? (a.T.surucu ? { y: a.T.surucu, tur: 'direksiyon' } : null) : oturaklar(a.T, a.tip)[s.aracNo] ?? null; return o?.y ? o : null; }

const boyVer = (s) => { if (s._kokO) { s.kok.scale.copy(s._kokO); s._kokO = null; } };
export function oturanPozu(f, a, s, o, dt) {
  const kasa = o.tur === 'kasa' && a.T.dorsede && a.m.dorse, ust = kasa ? a.m.dorse : a.m.sal, y = o.y, sur = o.tur === 'direksiyon'; ust.updateWorldMatrix(true, false);
  /* yer değiştirince kayarak geçer */ const h = (s._otY ??= V(...y.slice(0, 3))); if (h.x !== y[0] || h.y !== y[1] || h.z !== y[2]) { if (s._otA !== a) h.set(y[0], y[1], y[2]); else { h.lerp(A.set(y[0], y[1], y[2]), Math.min(1, dt * 5)); if (h.distanceToSquared(A) < 1e-5) h.copy(A); } } s._otA = a;
  ust.localToWorld(s.konum.copy(h)); const t = (s._ot = (s._ot ?? Math.random() * 40) + dt), v = Math.abs(a.v), sars = kistir(v / 14, 0, 1); /* gövde yola, viraja, frene uyar */ const iv = kistir((a.v - (s._ov ?? a.v)) / Math.max(dt, 0.01), -9, 9); s._ov = a.v; s._oi = (s._oi ?? 0) + (iv - (s._oi ?? 0)) * Math.min(1, dt * 4); const yan = kistir((a.donus ?? 0) * a.v * 0.022, -0.16, 0.16); s._oy = (s._oy ?? 0) + (yan - (s._oy ?? 0)) * Math.min(1, dt * 3.5); const zip = Math.sin(t * 11.3) * 0.006 * sars + Math.sin(t * 17.9 + 1) * 0.004 * sars;
  const alc = o.tur === 'kasa' ? 0 : 0.07, oz = o.tur === 'kasa' ? null : a.T.otur, rc = oz?.rc ?? 0; s.kok.position.copy(ust.localToWorld(A.set(h.x, h.y - 0.52 - alc + zip, h.z))); ust.getWorldQuaternion(Q); s.kok.quaternion.copy(Q).multiply(Q2.setFromAxisAngle(YU, y[3] ?? 0)); s.yaw = (kasa ? a.dorseYaw : a.yaw) + (y[3] ?? 0);
  /* uzun boylu er kabinde tavana değmesin: kapalı araçta herkes koltuk ölçüsünde */ if (oz && !s._kokO && s.kok.scale.y > 1) { s._kokO = s.kok.scale.clone(); s.kok.scale.multiplyScalar(1 / s.kok.scale.y); } else if (!oz && s._kokO) boyVer(s);
  if (s._elBs && !sur) elBirak(s); const G = s.govde, b = s.bacaklar, k = s.kollar, K = s.kafaGrup; if (!G || !b?.sol) return; const ny = y[3] ? Math.sign(y[3]) : 0, one = ny ? 0 : s._oi * 0.012, dv = ny ? s._oi * 0.012 * ny : s._oy; G.position.set(0, -0.4 + 0.86 * (1 - Math.cos(rc)), 0.86 * Math.sin(rc)); G.rotation.set((oz ? -rc : sur ? -0.03 : o.tur === 'kasa' ? 0.10 : -0.05) - one + Math.sin(t * 1.5) * 0.008, 0, dv + zip);
  for (const n of ['sol', 'sag']) { const s1 = n === 'sag' ? 1 : -1; b[n].kalca.rotation.set(-1.38, 0, s1 * (o.tur === 'kasa' ? 0.13 : 0.08)); b[n].diz.rotation.set(sur ? 1.18 + (n === 'sag' ? 0.06 * Math.sin(t * 0.9) : 0) : 1.46, 0, 0); if (oz) { const [ka, di] = sur ? (oz.bacakS ??= bacakCoz(oz.kal - a.m.ic.t.yer, rc, 0.28)) : oz.bacak; b[n].kalca.rotation.set(ka, 0, s1 * (sur ? 0.10 : 0.13)); b[n].diz.rotation.set(di + (sur && n === 'sag' ? 0.05 * Math.sin(t * 0.9) : 0), 0, 0); } }
  /* baş: yola, pencereye, arada komutana */ if ((s._obT = (s._obT ?? 0) - dt) <= 0) { s._obT = 1.6 + Math.random() * 4.2; const r = Math.random(); s._ob = sur ? (Math.random() - 0.5) * (r < 0.25 ? 1.2 : 0.3) : (Math.random() - 0.5) * 1.7; if (!sur && f.binili === a && r < 0.35) { const p = f.D.motor.kamera.position, q = s.kok.worldToLocal(B.copy(p)); s._ob = kistir(Math.atan2(q.x, q.z), -1.15, 1.15); } } s._obG = (s._obG ?? 0) + (s._ob - (s._obG ?? 0)) * Math.min(1, dt * 3.2); if (K) K.rotation.set(0.05 + Math.sin(t * 0.6) * 0.03 + zip * 2 + one, s._obG, -dv * 0.6);
  const w = s.silahTasiyici; if (sur) { if (s.silahGrup) s.silahGrup.visible = false; const c = a.m.ic?.kolon; if (c && k?.sag) { c.updateWorldMatrix(true, false); G.updateWorldMatrix(true, false); const r = a.m.ic.r, d = kistir(-(a.donus ?? 0) * 2.6, -0.95, 0.95); for (const [n, q] of [['sag', -1], ['sol', 1]]) { const u = (q > 0 ? 0.32 : PI - 0.32) + d; const h = G.worldToLocal(c.localToWorld(B.set(Math.cos(u) * r, Math.sin(u) * r, 0))); if (!s._koluHedefe) continue; /* simidi kavrar: parmaklar öne dolanır, avuç göbeğe bakar */ Q2.copy(G.quaternion).invert(); A.set(-q * 0.20, 0.34, 1).applyQuaternion(Q2); A2.set(-q, 0.06, 0.16).applyQuaternion(Q2); elDonus(n, A, A2, Q3); s._koluHedefe(n, bilekYeri(n, h, Q3, KAVRA, A3), Q3); elSec(s, n, 'yumruk'); } } else if (k?.sag) { const d = (a.donus ?? 0) * 0.6; k.sag.omuz.rotation.set(-1 + d, 0, 0.1); k.sol.omuz.rotation.set(-1 - d, 0, -0.1); k.sag.dirsek.rotation.x = k.sol.dirsek.rotation.x = -0.62; } return; }
  /* kapı makinelisinin başında: eller tutamakta, kendi tüfeği sırtta */ if (o.top && a.m.silahlar) { if (w) w.visible = false; const m = a.m.silahlar[o.top]; m.egil.updateWorldMatrix(true, false); G.updateWorldMatrix(true, false); G.rotation.x = 0.16; for (const n of ['sag', 'sol']) s._koluHedefe?.(n, G.worldToLocal(m.egil.localToWorld(B.copy(m.el[n])))); return; }
  /* kasada tüfek iki diz arasında dik, kabinde kucakta */ if (s.silahGrup) s.silahGrup.visible = true; if (w) { w.visible = true; if (o.tur === 'kasa') { w.position.set(0.02, 1.24, 0.40); w.rotation.set(-1.32, 0, 0.12); } else { w.position.set(0.02, 1.08, 0.30); w.rotation.set(0.10, 1.50, 0.16); w.updateMatrix(); } } if (o.tur === 'kasa') { s._koluHedefe?.('sag', B.set(0.10, 1.34, 0.36)); s._koluHedefe?.('sol', B.set(-0.07, 1.52, 0.36)); } else if (w && s._tutusSag) { s._koluHedefe('sag', B.copy(s._tutusSag).applyMatrix4(w.matrix)); s._koluHedefe('sol', B.copy(s._tutusSol).applyMatrix4(w.matrix)); } else { s._koluHedefe?.('sag', B.set(0.13, 1.02, 0.36)); s._koluHedefe?.('sol', B.set(-0.13, 1.02, 0.36)); }
}
/** Kabinin arkasında oturma sırası var mı? */
export const yeriVar = (a) => !!SIRALAR[a.tip];
export function oturanBirak(s) { boyVer(s); if (s._elBs) elBirak(s); s.aracNo = -1; s._otA = null; s._ov = undefined; s.kafaGrup?.rotation.set(0, 0, 0); }

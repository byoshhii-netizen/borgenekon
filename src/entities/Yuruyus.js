/* ============================================================
   Yuruyus.js — YÜRÜYENLERİN ORTAK KURALI

   · yolla(): hedefe giden yol kapalıysa önce rota çıkarır, ara
     noktayı verir. Kimse duvara doğru koşup takılmayı beklemez.
   · denetle(): kare sonunda her NPC için bir kez çalışır. Bir
     karede duvarın öte yanına geçmişse ya da sığınağa izinsiz
     girmişse adım geri alınır. Hangi kod taşımış olursa olsun
     (itişme, köşe çözümü, kurtarma) duvardan geçiş olmaz.
   ============================================================ */

import * as THREE from 'three';
import { dogruKeser, icindeMi, siginakAlani, siginakYolu } from '../world/YolAgi.js';

/** Hedefe doğru atılacak sıradaki noktayı döndürür. */
export function yolla(n, hedef, dt) {
  const D = n.dunya, A = D.yolAgi; if (!A) return hedef;
  const y = n._yl ??= { r: null, i: 0, x: 0, z: 0, b: Math.random() * 0.3, kapali: 0 }, p = n.konum;
  if (n.siginakIzni) return hedef;
  /* bekçi: yürümek isteyip yerinde sayan önce yolunu, olmazsa yerini tazeler */
  if ((y.t = (y.t ?? 0) + dt) > 1.5) { y.t = 0; const ist = n.hiz && n.hiz.x * n.hiz.x + n.hiz.z * n.hiz.z > 0.3, dur = y.sx !== undefined && (p.x - y.sx) ** 2 + (p.z - y.sz) ** 2 < 0.14; y.say = ist && dur ? (y.say ?? 0) + 1 : 0; y.sx = p.x; y.sz = p.z; if (y.say === 2) { y.r = null; y.b = 0; } else if (y.say >= 4) { y.say = 0; const a = A.acikYer(p.x, p.z, 3.4, true, _y); if (a) { p.set(a.x, yurumeZemini(n, a.x, p.y, a.z), a.z); n._gecen?.copy(p); n.kok?.position.copy(p); y.r = null; y.b = 0; } } }
  const u2 = (hedef.x - p.x) ** 2 + (hedef.z - p.z) ** 2; if (u2 < 1.2) { y.r = null; return hedef; }
  y.b -= dt;
  if (y.r) {
    if ((hedef.x - y.x) ** 2 + (hedef.z - y.z) ** 2 > 9 && y.b <= 0) y.r = null;
    else {
      while (y.i < y.r.length) { const q = y.r[y.i], d2 = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (q.kapi ? d2 > 0.1 : d2 > 0.36 && !(y.i + 1 < y.r.length && d2 < 9 && A.duzMu(p.x, p.z, y.r[y.i + 1].x, y.r[y.i + 1].z))) return q; y.i++; }
      y.r = null;
    }
  }
  if (y.b > 0) return y.kapali > 0 ? (n._yerinde ??= p.clone()).copy(p) : hedef;   // gidilecek yer kalmadı: duvara yürüme, dur
  if (A.duzMu(p.x, p.z, hedef.x, hedef.z)) { y.b = 0.3 + Math.random() * 0.15; y.kapali = 0; return hedef; }
  const sm = performance.now(), gn = (y.kapali > 0 || y.genis > sm) && sm - (D._genisT ?? 0) > 350; if (gn) D._genisT = sm;
  const r = D.yolBul(p, hedef, { pay: gn ? 100 : 34 });      // yakında geçit yoksa (uzun tel örgü) uzaktaki kapı aranır
  if (r === undefined) { y.b = 0.05 + Math.random() * 0.1; return hedef; }        // bu karenin rota hakkı doldu
  y.x = hedef.x; y.z = hedef.z; y.b = 0.8;
  if (r && y.kapali > 0) y.genis = performance.now() + 15000;
  if (!r) { y.b = 1.2 + Math.random(); y.kapali++; return hedef; }
  y.r = r; y.i = 0; y.kapali = 0; return r[0];
}

const _y = new THREE.Vector3();

/** @param {object} n {konum, kok, hiz, dunya} */
export function denetle(n, gorunur = null) {
  const D = n.dunya, p = n.konum; if (!D?.yolAgi || n.denetimsiz) return;
  const e = n._gecen; if (!e) { n._gecen = p.clone(); siginaktanCikar(n, gorunur); return; }
  const dx = p.x - e.x, dz = p.z - e.z, u2 = dx * dx + dz * dz;
  if (u2 < 1e-6) return;
  if (u2 < 6.5) {
    /* duvarın içinden geçti mi? */
    const L = D._izgara.yakindakiler((p.x + e.x) / 2, (p.z + e.z) / 2, Math.sqrt(u2) / 2 + 0.05), a = Math.min(p.y, e.y) + 0.62, b = a + 0.9;
    for (const c of L) {
      if (c.pasif || c.temel || c.tavan || c.basamak || c.max.y < a || c.min.y > b) continue;
      if (icindeMi(c, e.x, e.z)) continue;                       // zaten içindeydi: çıkmasına izin ver
      if (!dogruKeser(c, e.x, e.z, p.x, p.z, -0.01)) continue;
      p.copy(e); n.hiz?.multiplyScalar(0.2); n.kok?.position.copy(p); n._duvarSay = (n._duvarSay ?? 0) + 1; if (n._yl) { n._yl.r = null; n._yl.b = 0; } return;
    }
  }
  if (!n.siginakIzni) { const s = siginakAlani(p.x, p.z); if (s && p.y < D.arazi.yukseklikHam(p.x, p.z) - 0.5) { if (u2 < 6.5 && !siginakta(D, e)) { p.copy(e); n.hiz?.set(0, 0, 0); n.kok?.position.copy(p); if (n._yl) { n._yl.r = null; n._yl.b = 0; } return; } siginaktanCikar(n, gorunur); } }
  e.copy(p);
}
const siginakta = (D, p) => !!siginakAlani(p.x, p.z) && p.y < D.arazi.yukseklikHam(p.x, p.z) - 0.5;

/** İzinsiz içeride kalan (eski kayıt, patlama savurması): dışarı alınır. */
export function siginaktanCikar(n, gorunur) {
  const D = n.dunya, p = n.konum; if (n.siginakIzni || !siginakta(D, p)) return false;
  const s = siginakAlani(p.x, p.z), Y = siginakYolu(s.no)[0], y = D.yolAgi.acikYer(Y.x, Y.z, 9, true, _y); if (!y) return false;
  p.copy(y); p.y = D.arazi.yukseklik(p.x, p.z); n.hiz?.set(0, 0, 0); n.kok?.position.copy(p); n._gecen?.copy(p); n._yl = null; return true;
}

/** Zemin: izinsiz yürüyen yer altı kotuna düşmez. */
export function yurumeZemini(n, x, y, z) { const D = n.dunya; return n.siginakIzni || y < -30 ? D.zemin(x, y, z) : D.zemin(x, Math.max(y ?? -1e9, D.arazi.yukseklikHam(x, z) - 0.35), z); }

/** Kurtarma ışınlaması: yalnız duvar geçmeyen, durulabilen noktaya. */
export function kurtar(n, r = 5) {
  const D = n.dunya, A = D.yolAgi, p = n.konum; if (!A) return false;
  for (let h = 1; h <= r; h += 0.8) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + h, x = p.x + Math.cos(a) * h, z = p.z + Math.sin(a) * h; if (A.deger(x, z) > 0 || !A.duzMu(p.x, p.z, x, z, 3)) continue; p.set(x, yurumeZemini(n, x, p.y, z), z); n.hiz?.set(0, 0, 0); n._yl = null; n.kok?.position.copy(p); return true; }
  return false;
}

/* ============================================================
   Pozlar.js — ŞINAV, BAĞDAŞ, SELAM

   Yontma insanın duruşları. Oyuncunun kendi bedeni, askerler ve
   öbür oyuncular aynı işlevleri kullanır; duruş her yerde aynıdır.

     sinavPozu(k, e, in)   e: 0 ayakta … 1 yerde, in: 0 yukarı … 1 göğüs yerde
     bagdasPozu(k, e, o)   o.el: 'diz' | 'bos' (elleri çağıran koyar), o.t: zaman

   Ayaklar ve eller yerde durur: gövde ayak ucundan döner, kollar
   ters kinematikle yere, bacaklar uyluk ve baldır yönüyle çözülür.
   ============================================================ */
import * as THREE from 'three';
import { selamPozu } from './Devinim.js';
import { elBirak } from './ElBicim.js';

export { selamPozu };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), X = V(), Y = V(), Z = V(), H = V(), D = V(), A = V(), B = V();
const yum = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, kar = (a, b, t) => a + (b - a) * t;

/** Uyluk d1 yönüne, baldır s yönüne bakar (gövde uzayı). w: karışım. */
export function bacakKur(k, yon, d1, s, w = 1) {
  const b = k.bacaklar[yon]; A.copy(d1).normalize(); B.copy(s).normalize(); const u = Math.min(1, Math.max(-1, A.dot(B))); Y.copy(A).negate(); Z.copy(B).addScaledVector(A, -u).normalize().negate(); X.crossVectors(Y, Z); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); if (w < 1) { b.kalca.quaternion.slerp(Q, w); b.diz.rotation.set(kar(b.diz.rotation.x, Math.acos(u), w), 0, 0); } else { b.kalca.quaternion.copy(Q); b.diz.rotation.set(Math.acos(u), 0, 0); }
}
/** Bütün eklemleri dimdik duruşa çeker. */
export function dik(k) { if (k._elBs) elBirak(k); const G = k.govde; G.position.set(0, 0, 0); G.rotation.set(0, 0, 0); k.kafaGrup.rotation.set(0, 0, 0); for (const [y, i] of [['sag', 1], ['sol', -1]]) { const b = k.bacaklar[y], c = k.kollar[y]; b.kalca.rotation.set(0, 0, i * 0.02); b.diz.rotation.set(0.02, 0, 0); c.omuz.rotation.set(0.03, 0, i * 0.085); c.dirsek.rotation.set(-0.16, 0, 0); c.el.rotation.set(-0.08, 0, 0); } }

const OMZ = 1.44, AYAK = 0.15, GERI = 0.86;
export function sinavPozu(k, e, inis, t = 0) {
  const G = k.govde, g = yum(0.25, 1, e), c = Math.sin(PI * yum(0, 0.92, e)), omuz = kar(0.625, 0.225, inis) + Math.sin(t * 2.1) * 0.004, fi = Math.asin((omuz - AYAK) / OMZ), a = g * (PI / 2 - fi) + c * 0.42 * (1 - g); G.rotation.set(a, 0, 0); G.position.set(0, AYAK * g - 0.34 * c * (1 - g * 0.8), -GERI * g);
  for (const [y, i] of [['sag', 1], ['sol', -1]]) { const b = k.bacaklar[y]; b.kalca.rotation.set(-1.45 * c * (1 - g * 0.55), 0, i * (0.03 + 0.03 * g)); b.diz.rotation.set(0.03 + 2.1 * c * (1 - g * 0.5), 0, 0); }
  k.kafaGrup.rotation.set(kar(0.1, -0.42 + inis * 0.16, g), 0, 0);
  /* eller: yerde sabit iki nokta. Dünya (kök) uzayından gövde uzayına çevrilir. */
  const w = yum(0.30, 0.72, e); if (w <= 0) return; G.updateMatrix(); const T = M.copy(G.matrix).invert(), n = yum(0.72, 1, e), sn = Math.sin(a), cs = Math.cos(a);
  for (const [y, i] of [['sag', 1], ['sol', -1]]) {
    const kol = k.kollar[y]; H.set(-i * 0.275, kar(0.55, 0.075, w), kar(0.34, 0.50, w)).applyMatrix4(T); /* dirsek dışa ve geriye */ D.set(i * 0.62, 0.35 * cs - 0.78 * sn, -0.35 * sn - 0.78 * cs);
    /* parmaklar ileri, avuç yere */ X.set(0, i * cs, -i * sn); Y.set(0, -sn, -cs); Z.crossVectors(X, Y); Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); if (n < 1) { Q1.copy(kol.omuz.quaternion).multiply(kol.dirsek.quaternion); Q.slerp(Q1, 1 - n); }
    k._koluHedefe(y, H, Q, D);
  }
}

const UY = { sag: V(0.73, -0.12, 0.67), sol: V(-0.66, -0.10, 0.75) }, BA = { sag: V(-0.97, 0.00, -0.10), sol: V(0.96, 0.05, 0.02) };
export const BAGDAS_Y = -0.735;
export function bagdasPozu(k, e, { el = 'diz', t = 0, bak = 0 } = {}) {
  const G = k.govde, w = yum(0.12, 1, e), nf = Math.sin(t * 1.25); G.position.set(0, BAGDAS_Y * yum(0, 0.95, e), 0); G.rotation.set(0.30 * Math.sin(PI * e) + 0.03 * w + nf * 0.006, 0, 0);
  for (const y of ['sag', 'sol']) { k.bacaklar[y].kalca.rotation.set(0, 0, 0); k.bacaklar[y].diz.rotation.set(0.02, 0, 0); bacakKur(k, y, UY[y], BA[y], w); }
  k.kafaGrup.rotation.set(0.05 + nf * 0.010, bak, 0); if (el !== 'diz') return;
  for (const [y, i] of [['sag', 1], ['sol', -1]]) { H.set(i * 0.30, kar(0.95, 0.995, w) + nf * 0.003, kar(0.06, 0.255, w)); D.set(i * 0.9, -0.55, -0.35); /* avuç dizin üstünde */ X.set(i * 0.10, i * 0.96, i * 0.2).normalize(); Y.set(-i * 0.25, 0.45, -0.86); Y.addScaledVector(X, -Y.dot(X)).normalize(); Z.crossVectors(X, Y); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); if (w < 1) { Q1.identity(); Q.slerp(Q1, 1 - w); } k._koluHedefe(y, H, Q, D); }
}

/** Canlandırmanın üstüne eklenen dönüş; Devinim.canlandir bir sonraki karede geri alır. */
function ekPay(k, gx, gy, kx, ky) { k.govde.rotation.x += gx; k.govde.rotation.y += gy; k.kafaGrup.rotation.x += kx; k.kafaGrup.rotation.y += ky; k._ek = [gx, gy, kx, ky]; }
/** Sol kol göğsün önüne gelir, baş saate eğilir. e: 0..1 */
export function saatPozu(k, e) {
  if (e < 0.003) return; const s = k.kollar.sol, g = k.kollar.sol.omuz.quaternion.clone(), d = s.dirsek.quaternion.clone(); X.set(-0.35, 0.10, 0.93).normalize(); Y.set(-0.90, 0.25, -0.36); Y.addScaledVector(X, -Y.dot(X)).normalize(); Z.crossVectors(X, Y); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); H.set(0.035, 1.335, 0.335); D.set(-0.85, -0.5, 0.10); k._koluHedefe('sol', H, Q, D);
  if (e < 1) { s.omuz.quaternion.slerpQuaternions(g, s.omuz.quaternion.clone(), e); s.dirsek.quaternion.slerpQuaternions(d, s.dirsek.quaternion.clone(), e); } ekPay(k, 0, 0, 0.42 * e, 0.10 * e);
}

/** Sağ el gözlüğün sapına gider. e: 0..1 */
export function gozlukPozu(k, e) {
  if (e < 0.003) return; const s = k.kollar.sag, g = s.omuz.quaternion.clone(), d = s.dirsek.quaternion.clone(); H.set(0.13, 1.665, 0.135); D.set(0.8, -0.75, 0.25); k._koluHedefe('sag', H, null, D); if (e < 1) { s.omuz.quaternion.slerpQuaternions(g, s.omuz.quaternion.clone(), e); s.dirsek.quaternion.slerpQuaternions(d, s.dirsek.quaternion.clone(), e); }
}

/** Omuz üstü atış, dışarıdan. p: 0..1; eli 0,52'de bırakır. */
export function firlatPozu(k, p) {
  const g = yum(0, 0.42, p), s = yum(0.42, 0.60, p), b = yum(0.62, 1, p), w = Math.min(1, p / 0.08) * (1 - yum(0.86, 1, p)); ekPay(k, (-0.12 * g + 0.40 * s - 0.28 * b) * w, (-0.55 * g + 1.05 * s - 0.50 * b) * w, 0, (0.40 * g - 0.62 * s + 0.22 * b) * w);
  H.set(0.26 + 0.10 * g - 0.26 * s, 1.16 + 0.58 * g + 0.06 * Math.sin(s * PI) - 0.62 * s, 0.30 - 0.52 * g + 0.98 * s - 0.44 * b); D.set(0.9, -0.15 + 0.4 * g, -0.25 + 0.3 * s); k._koluHedefe('sag', H, null, D);
}

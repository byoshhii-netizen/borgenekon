/* ============================================================
   Ceset.js — YERDE KALANLAR

   Radyasyondan ya da patlamadan ölenler olduğu yerde kalır.
   Yaşayan karakter iskeletle, her karede hesaplanarak çizilir;
   yerde yatanın buna ihtiyacı yoktur. Duruş bir kez çözülür:
     · gövdenin nasıl devrildiği (yüzüstü, yan, sırtüstü)
     · her kol ve bacak parçasının hangi yöne uzandığı ve ucunun
       yerden ne kadar yüksekte kaldığı
   Kemikler bundan çıkarılır, köşeler bir kez hesaplanır, yere
   değen yerler yassılır. Sonuç duran bir ağdır; çizimi yaşayan
   birinden ucuzdur. Kan, yara gösterilmez.
   ============================================================ */
import * as THREE from 'three';
import { bedenGeometrisi, ISKELET as I } from './Beden.js';
import { bedenYuzeyi } from '../core/Yuzey.js';
import { ayarlar } from '../core/Settings.js';
import { kistir, karistir } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), RAD = Math.PI / 180, BEL = 1.02, KALCA_Y = 0.93;
/** Tohumdan tekrarlanabilir rastgele: kayıttan dönünce aynı duruş. */
const zar = (t) => { let s = (t * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

/* Yön: 0 baş tarafı, 90 karnın döndüğü yan (+X), 180 ayak tarafı.
   rho: 0 yüzüstü, 90 yan, 180 sırtüstü.  bel: öne kapanma (radyan).
   kol: [üst kol yönü, dirsek yüksekliği, ön kol yönü, el yüksekliği]
   bacak: [uyluk yönü, diz yüksekliği, baldır yönü, bilek yüksekliği] */
const DURUS = [
  { ad: 'yüzüstü, bir kolu ileride', rho: 7, bel: 0.02, bas: [0.10, 1.12, 0.10], kol: { sag: [32, 0.07, 6, 0.045], sol: [214, 0.09, 168, 0.045] }, bac: { sag: [171, 0.09, 178, 0.07], sol: [214, 0.10, 161, 0.07] } },
  { ad: 'yan, karnına kapanmış', rho: 88, bel: 0.52, bas: [0.42, 0.10, -0.22], kol: { sag: [118, 0.20, 206, 0.13], sol: [104, 0.07, 192, 0.05] }, bac: { sag: [112, 0.20, 196, 0.12], sol: [126, 0.09, 205, 0.06] } },
  { ad: 'sırtüstü, bir dizi yana düşmüş', rho: 176, bel: -0.03, bas: [-0.08, 0.62, 0.05], kol: { sag: [-68, 0.06, -22, 0.045], sol: [112, 0.09, 236, 0.235] }, bac: { sag: [188, 0.10, 183, 0.08], sol: [141, 0.17, 208, 0.08] } },
  { ad: 'yan yüzüstü, dizi önünde', rho: 38, bel: 0.16, bas: [0.12, 0.70, -0.10], kol: { sag: [74, 0.09, 12, 0.045], sol: [206, 0.07, 178, 0.045] }, bac: { sag: [98, 0.12, 192, 0.07], sol: [183, 0.08, 178, 0.06] } },
  { ad: 'yüzüstü, tırnağıyla toprağa tutunmuş', rho: -10, bel: 0.05, bas: [0.06, -1.05, -0.08], kol: { sag: [48, 0.09, -8, 0.045], sol: [-62, 0.08, 4, 0.045] }, bac: { sag: [138, 0.11, 200, 0.07], sol: [187, 0.09, 183, 0.07] } },
  { ad: 'sırtüstü, dizleri yana', rho: 152, bel: 0.12, bas: [0.10, 0.80, -0.10], kol: { sag: [-112, 0.07, -158, 0.045], sol: [96, 0.07, 48, 0.045] }, bac: { sag: [146, 0.25, 206, 0.14], sol: [134, 0.10, 212, 0.07] } },
  { ad: 'yan, eli başının altında', rho: 102, bel: 0.24, bas: [0.18, 0.05, -0.30], kol: { sag: [128, 0.17, 70, 0.05], sol: [38, 0.07, 14, 0.04] }, bac: { sag: [150, 0.20, 206, 0.11], sol: [176, 0.09, 190, 0.07] } }
];
export const DURUS_SAYISI = DURUS.length;

const yonu = (aci, bas, son, boy) => { const v = kistir((son - bas) / boy, -0.94, 0.94), y = Math.sqrt(1 - v * v); return V(Math.sin(aci) * y, v, Math.cos(aci) * y); };
/* kemik -Y boyunca uzanır; z ön yüzüdür */
const tabanla = (d, on) => { const y = d.clone().negate(), z = on.clone().addScaledVector(y, -on.dot(y)); if (z.lengthSq() < 1e-6) z.set(1, 0, 0); z.normalize(); return new THREE.Quaternion().setFromRotationMatrix(M4().makeBasis(V().crossVectors(y, z), y, z)); };

/**
 * Duruşu çözer. Sonuç gövde uzayındadır (aynasız); ayna çizerken uygulanır.
 * @returns {{kok:{p,q}, eklem:object, kemik:THREE.Matrix4[], gogus:THREE.Matrix4}}
 */
export function durusCoz(no, tohum, belK = 1) {
  const A = DURUS[((no % DURUS.length) + DURUS.length) % DURUS.length], r = zar(tohum + 7), oy = (g) => (r() - 0.5) * 2 * g, ters = r() < 0.5, i = ters ? -1 : 1, rho = (A.rho + oy(6)) * RAD * i, bel = (A.bel + oy(0.04)) * belK;
  const kq = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), rho).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)), h = 0.118 + 0.062 * Math.sin(rho) ** 2, kp = V(0, h, 0).sub(V(0, KALCA_Y, 0).applyQuaternion(kq));
  const kok = M4().compose(kp, kq, V(1, 1, 1)), bq = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), bel), bm = M4().makeTranslation(0, BEL, 0).multiply(M4().makeRotationFromQuaternion(bq)).multiply(M4().makeTranslation(0, -BEL, 0)), gogus = kok.clone().multiply(bm), gq = kq.clone().multiply(bq);
  const E = {}, D = {}, K = [], on0 = V(0, 0, 1);
  const bq2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(A.bas[0] + oy(0.08), (A.bas[1] + oy(0.12)) * i, A.bas[2] * i)); E.kafa = bq2;
  K[0] = kok.clone(); K[1] = gogus.clone().multiply(M4().compose(V(0, I.kafaY, 0), bq2, V(1, 1, 1))).multiply(M4().makeTranslation(0, -I.kafaY, 0));
  for (const [y, s, n] of [['sag', 1, 2], ['sol', -1, 5]]) {
    const T = A.kol[ters ? (y === 'sag' ? 'sol' : 'sag') : y], a1 = (T[0] + oy(7)) * RAD * i, a2 = (T[2] + oy(9)) * RAD * i, o = V(s * I.omuzX, I.omuzY, 0), oW = o.clone().applyMatrix4(gogus), d1 = yonu(a1, oW.y, T[1], I.ustKol), dW = oW.clone().addScaledVector(d1, I.ustKol), d2 = yonu(a2, dW.y, T[3], I.altKol), dik = d2.clone().addScaledVector(d1, -d2.dot(d1));
    const on = dik.lengthSq() > 0.02 ? dik : on0.clone().applyQuaternion(gq), q1 = tabanla(d1, on), q2 = tabanla(d2, on.clone().addScaledVector(d2, -on.dot(d2)).lengthSq() > 0.02 ? on : d1.clone().negate());
    const eq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.16 + oy(0.1), oy(0.3), 0)); const e1 = gq.clone().invert().multiply(q1), e2 = q1.clone().invert().multiply(q2); E[y + 'Omuz'] = e1; E[y + 'Dirsek'] = e2; E[y + 'El'] = eq;
    const m1 = gogus.clone().multiply(M4().compose(o, e1, V(1, 1, 1))), m2 = m1.clone().multiply(M4().compose(V(0, -I.ustKol, 0), e2, V(1, 1, 1))), m3 = m2.clone().multiply(M4().compose(V(0, -I.altKol, 0), eq, V(1, 1, 1)));
    K[n] = m1.multiply(M4().makeTranslation(-o.x, -o.y, 0)); K[n + 1] = m2.multiply(M4().makeTranslation(-o.x, -o.y + I.ustKol, 0)); K[n + 2] = m3.multiply(M4().makeTranslation(-o.x, -o.y + I.ustKol + I.altKol, 0));
  }
  for (const [y, s, n] of [['sag', 1, 8], ['sol', -1, 10]]) {
    const T = A.bac[ters ? (y === 'sag' ? 'sol' : 'sag') : y], a1 = (T[0] + oy(4)) * RAD * i, a2 = (T[2] + oy(6)) * RAD * i, o = V(s * I.kalcaX, I.kalcaY, 0), oW = o.clone().applyMatrix4(kok), d1 = yonu(a1, oW.y, T[1], I.ustBacak), dW = oW.clone().addScaledVector(d1, I.ustBacak), d2 = yonu(a2, dW.y, T[3], 0.40), dik = d2.clone().addScaledVector(d1, -d2.dot(d1));
    /* düz bacakta ayak dışa düşer; bükülü bacakta diz, baldırın tersine bakar */ const g = on0.clone().applyQuaternion(kq), dis = V(s * (Math.cos(rho) < 0 ? -1 : 1), 0, 0), on = (dik.lengthSq() > 0.05 ? dik.negate().normalize() : V()).addScaledVector(g.y > 0.3 ? g.clone().addScaledVector(dis, 0.55) : Math.abs(g.y) < 0.3 ? g : dis.clone().multiplyScalar(1.4).add(g.clone().multiplyScalar(0.2)), 0.8);
    const q1 = tabanla(d1, on), q2 = tabanla(d2, on), e1 = kq.clone().invert().multiply(q1), e2 = q1.clone().invert().multiply(q2); E[y + 'Kalca'] = e1; E[y + 'Diz'] = e2;
    const m1 = kok.clone().multiply(M4().compose(o, e1, V(1, 1, 1))), m2 = m1.clone().multiply(M4().compose(V(0, -I.ustBacak, 0), e2, V(1, 1, 1))); K[n] = m1.multiply(M4().makeTranslation(-o.x, -o.y, 0)); K[n + 1] = m2.multiply(M4().makeTranslation(-o.x, -o.y + I.ustBacak, 0));
  }
  return { kok: { p: kp, q: kq }, eklem: E, kemik: K, gogus, ters };
}

/* ters sarımlı sıra: ayna, üçgenleri içe çevirir */
const SIRA = new WeakMap();
export const tersSira = (ix) => { let t = SIRA.get(ix); if (!t) { const a = ix.array.slice(); for (let i = 0; i < a.length; i += 3) { const q = a[i]; a[i] = a[i + 2]; a[i + 2] = q; } t = new THREE.BufferAttribute(a, 1); SIRA.set(ix, t); } return t; };

/** Renk, yüzey ve sıra yaşayanlarla ortaktır: atılırken onlara dokunulmaz. */
export function geometriAt(g) { if (!g) return; for (const a of ['color', 'aYuzey', 'aAsil']) g.deleteAttribute(a); g.setIndex(null); g.dispose(); }

/** Duruştaki gövdeyi köşe köşe hesaplar; x aynalanır, yere değen yer yassılır. */
export function cesetGeometrisi(gorunum, durus, boy, lod, eski = null) {
  const g = bedenGeometrisi(gorunum, lod), P = g.attributes.position.array, N = g.attributes.normal.array, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, n = P.length / 3, p = new Float32Array(n * 3), m = new Int8Array(n * 4);
  const E = durus.kemik.map((k) => k.elements), G = durus.gogus.elements, son = [0, 0, 0, 0, 0, 0], ekle = (e, w, x, y, z, a, b, c) => { son[0] += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); son[1] += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); son[2] += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); son[3] += w * (e[0] * a + e[4] * b + e[8] * c); son[4] += w * (e[1] * a + e[5] * b + e[9] * c); son[5] += w * (e[2] * a + e[6] * b + e[10] * c); };
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2]; son.fill(0); let top = 0;
    for (let k = 0; k < 4; k++) { const w = SW[i * 4 + k] / 255; if (!w) continue; top += w; const b0 = SI[i * 4 + k]; if (b0) ekle(E[b0], w, x, y, z, a, b, c); else { let u = kistir((y - 0.92) / 0.24, 0, 1); u = u * u * (3 - 2 * u); if (u < 1) ekle(E[0], w * (1 - u), x, y, z, a, b, c); if (u > 0) ekle(G, w * u, x, y, z, a, b, c); } }
    const t = boy / (top || 1); let Y = son[1] * t; /* gövde ağırlığıyla yere oturur */ let ny = son[4]; if (Y < 0.03) { const q = Math.max(0, Y + 0.05); Y = 0.004 + 0.32 * q * q / 0.08; if (son[1] < 0) ny = Math.min(ny, -0.6); }
    p[i * 3] = -son[0] * t; p[i * 3 + 1] = Y; p[i * 3 + 2] = son[2] * t; const u = Math.hypot(son[3], ny, son[5]) || 1; m[i * 4] = -son[3] / u * 127; m[i * 4 + 1] = ny / u * 127; m[i * 4 + 2] = son[5] / u * 127;
  }
  geometriAt(eski); const y = new THREE.BufferGeometry(); y.setAttribute('position', new THREE.BufferAttribute(p, 3)); y.setAttribute('normal', new THREE.BufferAttribute(m, 4, true)); y.setAttribute('color', g.attributes.color); y.setAttribute('aYuzey', g.attributes.aYuzey); y.setAttribute('aAsil', g.attributes.position); y.setIndex(tersSira(g.index)); y.boundingSphere = new THREE.Sphere(V(0, 0.2, 0), 1.35 * boy); return y;
}

/* ---------------- malzeme: üstüne kül inmiş, rengi solmuş ---------------- */
const MAL = [];
export function cesetMalzemesi(yanik = 0) {
  const n = yanik < 0 ? 2 : yanik > 0.5 ? 1 : 0; if (MAL[n]) return MAL[n]; const m = bedenYuzeyi(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.96, metalness: 0 }), !!ayarlar.sade), once = m.onBeforeCompile;
  m.onBeforeCompile = (s, R) => {
    once(s, R); s.vertexShader = s.vertexShader.replace('attribute vec2 aYuzey;', 'attribute vec2 aYuzey; attribute vec3 aAsil; varying vec4 vCs;').replace('vYp = position;', 'vYp = aAsil; vCs = vec4(position, normal.y);');
    s.fragmentShader = s.fragmentShader.replace('varying vec2 vYz;', 'varying vec2 vYz; varying vec4 vCs;').replace('#include <roughnessmap_fragment>', `
      { float g = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(g * 1.02, g, g * .95), ${['.22', '.62', '.05'][n]});
        float d = yzN(vCs.xyz * 9.) * .4 + yzN(vCs.xyz * 58.) * .35 + yzN(vCs.xyz * 150.) * .25, u = smoothstep(.10, .95, vCs.w) * smoothstep(.22, .72, d);
        ${n === 2 ? 'u *= .10;' : n ? 'diffuseColor.rgb = mix(diffuseColor.rgb * .34, vec3(.045, .042, .040), smoothstep(.30, .62, d) * .75); u *= .55;' : 'diffuseColor.rgb *= .98;'}
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .285, .262), u * .34);
        float t = smoothstep(.16, .0, vCs.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.205, .172, .128), t * (.30 + .35 * d)); diffuseColor.rgb *= .46 + .54 * smoothstep(-.02, .17, vCs.y); }
      #include <roughnessmap_fragment>`);
  };
  const a = m.customProgramCacheKey; m.customProgramCacheKey = () => `${a.call(m)}-ceset${n}`; return (MAL[n] = m);
}
export const cesetMalzemeleriniUnut = () => { MAL.length = 0; };

/* ---------------- yaşayanın yere düşüşü ---------------- */
const EKLEM = (k) => ({ kafa: k.kafaGrup, sagOmuz: k.kollar.sag.omuz, sagDirsek: k.kollar.sag.dirsek, sagEl: k.kollar.sag.el, solOmuz: k.kollar.sol.omuz, solDirsek: k.kollar.sol.dirsek, solEl: k.kollar.sol.el, sagKalca: k.bacaklar.sag.kalca, sagDiz: k.bacaklar.sag.diz, solKalca: k.bacaklar.sol.kalca, solDiz: k.bacaklar.sol.diz });
const Q = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), T0 = new THREE.Quaternion(), T1 = new THREE.Quaternion(), A1 = V(), B1 = V();
const yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Ara duruşlar: midesine kapanır, dizlerinin üstüne çöker. */
const EGIL = { kok: Q(0.16), kafa: Q(0.46), sagOmuz: Q(0.14, -0.92, 0), sagDirsek: Q(-1.62), sagEl: Q(-0.2), solOmuz: Q(-0.58, 0.52, 0), solDirsek: Q(-2.24), solEl: Q(-0.5), sagKalca: Q(-0.62), sagDiz: Q(0.66), solKalca: Q(-0.40), solDiz: Q(0.52) };
const DIZ = { kok: Q(0.34), kafa: Q(0.62), sagOmuz: Q(0.10, -0.98, 0), sagDirsek: Q(-1.70), sagEl: Q(-0.2), solOmuz: Q(-0.92, 0.06, 0.10), solDirsek: Q(-0.42), solEl: Q(-1.0), sagKalca: Q(-0.40), sagDiz: Q(1.94), solKalca: Q(-0.30), solDiz: Q(1.86) };

/** Bir kişinin düşüşünü yürütür; bitince true döner. */
export class Dusus {
  constructor(k, ceset, hizli = false) {
    this.k = k; this.c = ceset; this.t = 0; this.e = EKLEM(k); this.ilk = Object.fromEntries(Object.entries(this.e).map(([a, n]) => [a, n.quaternion.clone()])); this.kokQ = k.kok.quaternion.clone(); this.kokP = k.kok.position.clone(); this.gy = k.govde.position.y; this.gq = k.govde.quaternion.clone(); this.otur = this.gy < -0.2;
    const s = hizli ? 0.7 : 1, u = 0.9 + Math.random() * 0.5; this.T = this.otur ? [0.05, 0.10, 0.75] : [0.85 * u * s, (0.85 * u + 0.72) * s, (0.85 * u + 1.55) * s];
    const d = ceset.durus, S = V(-1, 1, 1), q = d.kok.q, r = new THREE.Quaternion(q.x, -q.y, -q.z, q.w); this.sonQ = ceset.q.clone().multiply(r); this.sonP = d.kok.p.clone().multiplyScalar(ceset.boy).multiply(S).applyQuaternion(ceset.q).add(ceset.p); this.yaw = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), k.yaw ?? 0); this.boy = k.boyCarpan ?? 1; this.f = Math.random() * 6;
  }
  adim(dt) {
    const t = this.t += dt, [a, b, c] = this.T, u1 = yum(0, a * 0.8, t), u2 = yum(a, b, t), u3 = kistir((t - b) / (c - b), 0, 1), dus = u3 * u3 * (1.35 - 0.35 * u3), k = this.k, E = this.c.durus.eklem;
    for (const [ad, n] of Object.entries(this.e)) { T0.copy(this.ilk[ad]).slerp(EGIL[ad], u1); if (u2) T0.slerp(DIZ[ad], u2); if (dus) T0.slerp(E[ad], ad === 'kafa' ? yum(0.1, 1, dus) : /Omuz|Dirsek|El/.test(ad) ? yum(0.42, 1, dus) : dus); n.quaternion.copy(T0); }
    /* kök: sendeler, çöker, serilir */ const sal = Math.sin(t * 5.2 + this.f) * 0.05 * u1 * (1 - u2); T0.copy(this.yaw).multiply(EGIL.kok); T1.copy(this.kokQ).slerp(T0, u1); T0.copy(this.yaw).multiply(DIZ.kok); T1.slerp(T0, u2); T1.slerp(this.sonQ, dus); k.kok.quaternion.copy(T1); if (sal) k.kok.rotateZ(sal);
    const P = k.kok.position.copy(this.kokP); if (!this.otur) { /* basan ayak ya da diz yerden kesilmez */ let h = 0; for (const [a1, b1] of [['sagKalca', 'sagDiz'], ['solKalca', 'solDiz']]) { T1.copy(this.e[a1].quaternion); A1.set(0, -I.ustBacak, 0).applyQuaternion(T1); h = Math.max(h, -A1.y + 0.045); T1.multiply(this.e[b1].quaternion); A1.add(B1.set(0, -0.44, 0).applyQuaternion(T1)); h = Math.max(h, -A1.y); } P.y -= Math.max(0, 0.86 - h) * this.boy * Math.max(u2, Math.min(1, u1)); } if (dus) { P.lerp(this.sonP, dus); } k.govde.position.y = karistir(this.gy, 0, Math.max(dus, this.otur ? 0 : u1)); k.govde.quaternion.copy(this.gq).slerp(T0.identity(), Math.max(u1, dus)); return t >= c;
  }
}

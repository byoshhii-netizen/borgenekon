/* ============================================================
   Cakmak.js — SİGARAYI YAKAN ÇAKMAK

   Rüzgâra dayanıklı, menteşeli kapaklı benzinli çakmak. Paketten
   dal çıkınca sol el alttan gelir: kapak çınlayarak açılır, çark
   çakılır, fitil tutuşur, alev sigaranın ucuna yanaşır. Köz
   tutunca el geri çekilir, çakmağı iki yana sallayıp alevi
   söndürür, bilek hareketiyle kapağı kapatır ve çekilir.

   Çakmağın ekseni: +Y yukarı, geniş yüz +Z, menteşe +X.
   ============================================================ */
import * as THREE from 'three';
import { elYap, elYonu } from './El.js';
import { kistir, yaklas } from '../core/Utils.js';
import { ses } from '../core/Audio.js';
import { sancakCiz } from '../world/Sancak.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const M = (renk, puruz, metal = 0, ek = {}) => new THREE.MeshStandardMaterial({ color: renk, roughness: puruz, metalness: metal, ...ek });
const yum = (a, b, x) => { const t = kistir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const EN = 0.0372, KALIN = 0.0126, GOVDE = 0.0335, KAPAK = 0.0215, FITIL = GOVDE + 0.0145;

/** Köşesi ve kenarı pahlı gövde: ekstrüzyon, tabanı y=0. */
function kasa(en, boy, kalin, r = 0.0032, pah = 0.0009) {
  const s = new THREE.Shape(), x = en / 2 - pah, z = kalin / 2 - pah, q = Math.min(r, z * 0.8);
  s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q); s.quadraticCurveTo(x, z, x - q, z); s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q); s.quadraticCurveTo(-x, -z, -x + q, -z);
  return new THREE.ExtrudeGeometry(s, { depth: boy - pah * 2, bevelEnabled: true, bevelSize: pah, bevelThickness: pah, bevelSegments: 3, curveSegments: 8 }).rotateX(-PI / 2).translate(0, pah, 0);
}
const DOKU = {};
/** Bayrağın tek renk silüeti: al zemin kazınır, altın ve ak motifler pirinç kalır. Çizim Sancak.js'ten gelir, bayrak değişirse çakmak da değişir. */
function siluet(w, h, renk) {
  const t = document.createElement('canvas'); t.width = w; t.height = h; const c = t.getContext('2d', { willReadFrequently: true }); sancakCiz(c, w, h);
  const im = c.getImageData(0, 0, w, h), d = im.data, [r, g, b] = renk; for (let i = 0; i < d.length; i += 4) { d[i + 3] = 255 * kistir((150 - d[i + 1]) / 100, 0, 1); d[i] = r; d[i + 1] = g; d[i + 2] = b; } c.putImageData(im, 0, 0); return t;
}
/** Kazıma levhası. Kapakta dalgalanan Korhartu bayrağının silüeti, gövdede bayrağın arması. */
function kazima(yuz) {
  if (DOKU[yuz]) return DOKU[yuz]; const G = 512, Y = yuz === 'kapak' ? 318 : 529, renk = document.createElement('canvas'), pur = document.createElement('canvas'); renk.width = pur.width = G; renk.height = pur.height = Y; const c = renk.getContext('2d'), p = pur.getContext('2d');
  /* fırçalanmış pirinç: dikey ince çizikler */ c.fillStyle = '#dcbf82'; c.fillRect(0, 0, G, Y); p.fillStyle = '#5a5a5a'; p.fillRect(0, 0, G, Y); for (let i = 0; i < 1800; i++) { const x = Math.random() * G, y = Math.random() * Y, u = 24 + Math.random() * 120, a = Math.random() * 0.09; c.fillStyle = Math.random() < 0.5 ? `rgba(255,236,190,${a})` : `rgba(70,46,16,${a})`; c.fillRect(x, y, 1.6, u); p.fillStyle = `rgba(${Math.random() < 0.5 ? '150,150,150' : '30,30,30'},${a * 2})`; p.fillRect(x, y, 1.6, u); }
  /* her kazıma üç kat basılır: alt kenarda ışık alan dudak, koyu oyuk, mat pürüz */
  const oy = (f) => { for (const [q, r, dx] of [[c, [255, 240, 206], 2.4], [c, [52, 32, 11], 0], [p, [200, 200, 200], 0]]) { q.save(); q.translate(dx, dx); q.strokeStyle = q.fillStyle = `rgb(${r})`; q.lineJoin = 'round'; f(q, r); q.restore(); } };
  oy((q) => { q.lineWidth = 4.4; q.strokeRect(22, 20, G - 44, Y - 40); q.lineWidth = 2; q.strokeRect(32, 30, G - 64, Y - 60); });
  if (yuz === 'kapak') {
    /* bayrak kapaktadır: avuçta parmakların örtmediği yer orası. Kumaş sütun sütun kaydırılarak dalgalanır. */
    const w = 330, h = 220, x0 = 97, y0 = 47, dal = (u) => Math.sin(u * PI * 2.1 + 0.3) * 11 * Math.min(1, u * 3.2) + u * 4;
    oy((q, r) => { const t = siluet(w, h, r); q.lineWidth = 8; q.lineCap = 'round'; q.beginPath(); q.moveTo(x0 - 9, 46); q.lineTo(x0 - 9, 282); q.stroke(); for (let i = 0; i < w; i++) q.drawImage(t, i, 0, 1, h, x0 + i, y0 + dal(i / w), 1.02, h); });
    /* kıvrımların gölgesi: silüet düz bir leke gibi durmasın */ for (let i = 0; i < w; i++) { const u = i / w, e = Math.cos(u * PI * 2.1 + 0.3) * Math.min(1, u * 3.2); c.fillStyle = e > 0 ? `rgba(255,226,170,${e * 0.13})` : `rgba(20,10,0,${-e * 0.22})`; c.fillRect(x0 + i, y0 + dal(u), 1, h); }
  } else {
    /* arma ve defne: bayraktan aynen kesilir (merkezi 172, 94), burada zemin değil motif kazınır */
    const k = 2.45, w = Math.round(300 * k), h = Math.round(200 * k), R = 86 * k; oy((q, r) => { const m = document.createElement('canvas'); m.width = m.height = Math.ceil(R * 2); const n = m.getContext('2d'); n.fillStyle = `rgb(${r})`; n.beginPath(); n.arc(R, R, R, 0, 7); n.fill(); n.globalCompositeOperation = 'destination-out'; n.drawImage(siluet(w, h, r), R - 172 * k, R - 94 * k); q.drawImage(m, G / 2 - R, Y / 2 - R - 14 * k); });
  }
  /* cepte taşınmış: köşelerde aşınma */ for (const [x, y] of [[0, 0], [G, 0], [0, Y], [G, Y]]) { const g = c.createRadialGradient(x, y, 4, x, y, 110); g.addColorStop(0, 'rgba(240,226,196,.75)'); g.addColorStop(1, 'rgba(240,226,196,0)'); c.fillStyle = g; c.fillRect(0, 0, G, Y); }
  const t = new THREE.CanvasTexture(renk), r = new THREE.CanvasTexture(pur); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = r.anisotropy = 8; return (DOKU[yuz] = { t, r });
}

const ALEV_V = 'varying vec2 v; uniform vec2 uEg; void main(){ v = uv; vec3 p = position; float k = uv.y * uv.y; p.x += uEg.x * k; p.y += uEg.y * k; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }';
const ALEV_F = /* glsl */`varying vec2 v; uniform float uZ, uG;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main(){
  vec2 p = vec2((v.x - .5) * 2., v.y); p.x += (n(vec2(p.y * 3.2 - uZ * 5.2, uZ * .7)) - .5) * .55 * p.y;
  float gen = .30 * smoothstep(.0, .16, p.y) * pow(max(0., 1. - p.y), .72) * (1.25 - .3 * p.y);
  float d = abs(p.x) / max(gen, .001), g = smoothstep(1., .55, d), ic = smoothstep(.72, .0, d);
  float koyu = smoothstep(.26, .06, p.y) * ic;                       /* fitil dibindeki saydam çekirdek */
  vec3 c = mix(vec3(1., .42, .07), vec3(1., .80, .36), ic); c = mix(c, vec3(1., .95, .74), ic * ic * smoothstep(.75, .3, p.y));
  c = mix(c, vec3(.16, .36, 1.), smoothstep(.17, .02, p.y) * .85);
  float a = g * (1. - koyu * .55) * smoothstep(1., .82, p.y) * uG;
  float hale = exp(-(p.x * p.x * 5. + (p.y - .38) * (p.y - .38) * 9.)) * .20 * uG;
  gl_FragColor = vec4(c * a * 1.55 + vec3(1., .52, .16) * hale, a);
}`;

/** @returns çakmağın gövdesi ve oynayan parçaları */
export function cakmakYap() {
  const g = new THREE.Group(), levha = (yuz) => { const K = kazima(yuz); return M(0xffffff, 1, 0.62, { map: K.t, roughnessMap: K.r }); }, pirinc = levha('govde'), pirincK = levha('kapak'), yan = M(0xd2b071, 0.36, 0.62), ic = M(0xc9ccd0, 0.30, 0.95), koyu = M(0x2b2c2e, 0.62, 0.8), pamuk = M(0x3a3128, 1), carkM = M(0x54575b, 0.42, 0.95);
  const ek = (ana, geo, mal, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const a = new THREE.Mesh(geo, mal); a.position.set(x, y, z); a.rotation.set(rx, ry, rz); ana.add(a); return a; };
  /* dış kılıf; ön ve arkada kazımalı levha */ ek(g, kasa(EN, GOVDE, KALIN), yan);
  for (const q of [1, -1]) ek(g, new THREE.PlaneGeometry(EN - 0.0075, GOVDE - 0.0028), pirinc, 0, GOVDE / 2, q * (KALIN / 2 + 0.00006), 0, q > 0 ? 0 : PI);
  /* iç hazne: kılıfın ağzından bir milim taşar */ ek(g, kasa(EN - 0.0024, 0.0030, KALIN - 0.0024, 0.0026, 0.0005), ic, 0, GOVDE - 0.0014, 0);
  /* baca: önü arkası yuvarlak delikli rüzgârlık */
  const by = GOVDE + 0.0014, bh = 0.0162, bx = -0.0016, be = 0.0176, bk = 0.0094, lev = new THREE.Shape(); lev.moveTo(-be / 2, 0); lev.lineTo(be / 2, 0); lev.lineTo(be / 2, bh); lev.lineTo(-be / 2, bh); lev.closePath();
  for (const [y, n, s] of [[0.0052, 4, 0], [0.0090, 3, 0.5], [0.0128, 4, 0]]) for (let i = 0; i < n; i++) { const d = new THREE.Path(); d.absarc(-be / 2 + 0.0028 + (i + s) * 0.0040, y, 0.00125, 0, PI * 2, true); lev.holes.push(d); }
  const lg = new THREE.ExtrudeGeometry(lev, { depth: 0.0006, bevelEnabled: false, curveSegments: 10 }); for (const q of [1, -1]) ek(g, lg, ic, bx, by, q * (bk / 2) - 0.0003);
  for (const q of [1, -1]) ek(g, new THREE.BoxGeometry(0.0007, bh * (q > 0 ? 1 : 0.62), bk), ic, bx + q * be / 2, by + bh * (q > 0 ? 0.5 : 0.31), 0);
  /* fitil */ ek(g, new THREE.CylinderGeometry(0.0014, 0.0016, 0.0105, 10), pamuk, bx + 0.0015, by + 0.0052, 0); ek(g, new THREE.SphereGeometry(0.0015, 8, 6), M(0x0d0b09, 1), bx + 0.0015, by + 0.0106, 0);
  /* çark: tırtıklı, başparmak tarafında; altında çakmaktaşı borusu */
  const cx = bx - be / 2 - 0.0028, cark = new THREE.Group(); cark.position.set(cx, by + 0.0098, 0); g.add(cark); ek(cark, new THREE.CylinderGeometry(0.0040, 0.0040, 0.0050, 20), carkM, 0, 0, 0, PI / 2); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; ek(cark, new THREE.BoxGeometry(0.0007, 0.0007, 0.0052), koyu, Math.cos(a) * 0.0041, Math.sin(a) * 0.0041, 0, 0, 0, a + 0.4); }
  for (const q of [1, -1]) ek(g, new THREE.BoxGeometry(0.0046, 0.0125, 0.0006), ic, cx + 0.0006, by + 0.0060, q * 0.0032); ek(g, new THREE.CylinderGeometry(0.0006, 0.0006, 0.0078, 8), koyu, cx, by + 0.0098, 0, PI / 2); ek(g, new THREE.CylinderGeometry(0.0016, 0.0016, 0.0058, 10), ic, cx + 0.0004, by + 0.0026, 0);
  /* kam: kapağı açık ya da kapalı tutan dil */ ek(g, new THREE.BoxGeometry(0.0050, 0.0020, 0.0030), ic, EN / 2 - 0.0042, by + 0.0016, 0, 0, 0, 0.35);
  /* kapak: +X kenarındaki menteşeden döner */
  const kapak = new THREE.Group(); kapak.position.set(EN / 2 + 0.0004, GOVDE, 0); g.add(kapak); const kp = new THREE.Group(); kp.position.set(-EN / 2 - 0.0004, 0, 0); kapak.add(kp);
  const sk = kasa(EN, KAPAK, KALIN); ek(kp, sk, yan); for (const q of [1, -1]) ek(kp, new THREE.PlaneGeometry(EN - 0.0075, KAPAK - 0.0030), pirincK, 0, KAPAK / 2, q * (KALIN / 2 + 0.00006), 0, q > 0 ? 0 : PI);
  /* içi boş görünsün: ağzında koyu çukur, çevresinde ince dudak */ ek(kp, new THREE.PlaneGeometry(EN - 0.0030, KALIN - 0.0030), M(0x17130d, 0.9, 0.3), 0, -0.0002, 0, PI / 2);
  for (const z of [-0.0036, 0, 0.0036]) ek(g, new THREE.CylinderGeometry(0.0011, 0.0011, 0.0033, 10), ic, EN / 2 + 0.0006, GOVDE, z, PI / 2);
  /* alev: her karede kameraya döner, hep yukarı yanar */
  const alev = new THREE.Mesh(new THREE.PlaneGeometry(0.050, 0.044, 8, 12).translate(0, 0.0195, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uZ: { value: 0 }, uG: { value: 0 }, uEg: { value: new THREE.Vector2() } }, vertexShader: ALEV_V, fragmentShader: ALEV_F })); alev.position.set(bx + 0.0015, FITIL - 0.0015, 0); alev.renderOrder = 7; alev.visible = false; g.add(alev);
  /* kıvılcım */ const kv = new THREE.BufferGeometry(); kv.setAttribute('position', new THREE.BufferAttribute(new Float32Array(14 * 3), 3)); const kiv = new THREE.Points(kv, new THREE.PointsMaterial({ color: 0xffd28a, size: 0.0016, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); kiv.visible = false; kiv.renderOrder = 8; g.add(kiv);
  g.traverse((n) => { if (n.isMesh || n.isPoints) { n.castShadow = n.receiveShadow = false; n.frustumCulled = false; } });
  return { g, kapak, cark, alev, kiv, pirinc, pirincK, carkYeri: cark.position.clone(), fitil: V(bx + 0.0015, FITIL, 0) };
}

/* ---------------- el duruşları ---------------- */
/** Sol el: parmaklar sağa, avuç oyuncuya; çakmak dik durur. */
const ACI = new THREE.Quaternion().setFromEuler(elYonu([0.50, 0.04, 0.86], [0.86, 0.02, -0.50]));
const PARMAK = [[0.96, 0.98, 0.46, 0.02], [1.04, 1.02, 0.50, 0], [1.10, 1.06, 0.52, 0], [1.16, 1.06, 0.52, 0]];
const BAS = { din: [-0.10, 0.36, 0.12, 0.12], ilk: [0.12, -0.02, 0.26, 0.24], kapak: [-0.22, -0.36, 0.04, 0.04], cark: [-0.12, -0.48, 0.10, 0.10], indi: [0.03, -0.40, 0.22, 0.30] };
/* akış: saniye */
export const YAKMA = { ac: 0.74, cak: 1.02, yan: 1.10, deg: 1.42, tut: 1.95, cek: 2.12, salla: 2.24, son: 2.72, kapa: 2.98, bitir: 3.46 };

export class CakmakOyunu {
  /** @param {import('./Weapon.js').Silah} silah */
  constructor(silah) {
    this.s = silah; this.el = elYap('sol'); this.c = cakmakYap(); this.el.grup.add(this.c.g); silah.modelKok.add(this.el.grup); this.el.grup.visible = false; this.t = -1; this.el.parmaklariAyarla(PARMAK, BAS.ilk); this.el.grup.name = 'el-cakmak';
    /* çakmak avcun içinde: +Y'si başparmak yönüne, geniş yüzü avuca bakar */ const g = this.c.g; g.position.set(0.034, -0.030, 0.006); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0)));
    g.updateMatrix(); this.F = this.c.fitil.clone().applyMatrix4(g.matrix); this.p = V(); this.pe = V(); this.hz = V(); this.ko = V(); this.q = new THREE.Quaternion(); this.d = new THREE.Quaternion(); this.e = new THREE.Euler(); this.kv = []; this.b = BAS.ilk.slice(); this.alevG = 0;
  }
  get aktif() { return this.t >= 0; }
  basla() { this.t = 0; this.ses = 0; this.alevG = 0; this.kv.length = 0; this.dumanV = false; this.c.kapak.rotation.z = 0; this.el.grup.visible = true; this.ko.set(0, 0, 0); }
  birak() { this.t = -1; this.el.grup.visible = false; this.alevG = 0; }
  /** 0-1: sağ el dalı ağza ne kadar götürsün. */
  get agiz() { const t = this.t; return t < 0 ? 0 : yum(0.12, 0.62, t) * (1 - yum(YAKMA.tut + 0.15, YAKMA.cek + 0.45, t)); }
  get yandi() { return this.t < 0 || this.t >= YAKMA.tut; }
  /** 0-1: ucun tutuşması. */
  get koz() { return this.t < 0 ? 1 : yum(YAKMA.deg, YAKMA.tut, this.t); }

  guncelle(dt, baglam) {
    if (this.t < 0) return; const t = this.t += dt, Y = YAKMA, S = this.s, c = this.c, h = S.model.hareketli; if (t > Y.bitir) { this.birak(); return; }
    const cal = (n, an, f) => { if (this.ses < n && t >= an) { this.ses = n; f(); } }; cal(1, Y.ac, () => ses.cakmak?.('ac')); cal(2, Y.cak, () => { ses.cakmak?.('cak'); this._kivilcim(); }); cal(3, Y.tut - 0.25, () => ses.cakmak?.('kor')); cal(4, Y.salla, () => ses.cakmak?.('salla')); cal(5, Y.kapa, () => ses.cakmak?.('kapa'));
    /* közün yeri (model uzayı), yumuşatılmış */ h.dal.updateWorldMatrix(true, false); const k = this.pe.set(0, 0.0445, 0).applyMatrix4(h.dal.matrixWorld); S.modelKok.worldToLocal(k); if (this.ko.lengthSq() === 0) this.ko.copy(k); else this.ko.lerp(k, 1 - Math.exp(-22 * dt));
    /* fitilin gideceği yer: köze göre duraklar [an, x, y, z] */
    const D = [[0, 0.02, -0.30, -0.15], [0.62, -0.012, -0.066, -0.052], [Y.yan + 0.06, -0.010, -0.060, -0.050], [Y.deg, 0.002, -0.0165, -0.003], [Y.tut, 0.001, -0.0150, -0.002], [Y.salla, -0.006, -0.046, -0.082], [Y.kapa + 0.06, -0.004, -0.060, -0.088], [Y.bitir, 0.02, -0.34, -0.17]];
    let i = 1; while (i < D.length - 1 && t > D[i][0]) i++; const a = D[i - 1], b = D[i], u = yum(a[0], b[0], t), p = this.p, ox = p.x, oy = p.y, oz = p.z; p.set(a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u).add(this.ko);
    /* sallama: üç dört çabuk savuruş, giderek küçülür */ const sz = kistir((t - Y.salla) / (Y.kapa - Y.salla - 0.10), 0, 1), sg = sz > 0 && sz < 1 ? Math.sin(sz * PI) ** 0.6 * (1 - sz * 0.35) : 0, sf = Math.sin((t - Y.salla) * 31), kz = kistir((t - Y.kapa + 0.10) / 0.10, 0, 1) * (1 - yum(Y.kapa, Y.kapa + 0.16, t)); p.z += sf * sg * 0.032; p.y += Math.abs(sf) * sg * 0.006; p.z -= kz * 0.012;
    const an = t < Y.ac + 0.10 ? Math.sin(kistir((t - Y.ac + 0.06) / 0.16, 0, 1) * PI) * 0.10 : 0, vur = Math.exp(-(((t - Y.cak) / 0.05) ** 2));
    this.d.setFromEuler(this.e.set(-sf * sg * 0.62 + kz * 0.42 - an + 0.10 * (1 - yum(0.3, 0.7, t)), 0, -vur * 0.05 + yum(Y.yan, Y.deg, t) * (1 - yum(Y.tut, Y.salla, t)) * -0.16)); this.q.copy(this.d).multiply(ACI); const E = this.el.grup; E.quaternion.copy(this.q); E.position.copy(p).sub(this.pe.copy(this.F).applyQuaternion(this.q));
    /* kapak ve çark */ const ac = t < Y.kapa ? yum(Y.ac, Y.ac + 0.075, t) : 1 - yum(Y.kapa - 0.02, Y.kapa + 0.05, t), sek = t > Y.ac + 0.075 && t < Y.ac + 0.3 ? Math.sin((t - Y.ac) * 60) * Math.exp(-(t - Y.ac - 0.075) * 18) * 0.16 : 0; c.kapak.rotation.z = -(ac * 2.16 + sek * ac); c.cark.rotation.z = -yum(Y.cak - 0.03, Y.cak + 0.07, t) * 2.4;
    /* başparmak: kapağı iter, çarkı çevirir, sonra yanda dinlenir */ const H = t < Y.ac - 0.05 ? BAS.ilk : t < Y.ac + 0.06 ? BAS.kapak : t < Y.cak - 0.01 ? BAS.cark : t < Y.yan + 0.10 ? BAS.indi : t > Y.kapa + 0.02 ? BAS.ilk : BAS.din; for (let n = 0; n < 4; n++) this.b[n] = yaklas(this.b[n], H[n], 26, dt); this.el.basparmakAyarla(this.b);
    /* alev: tutuşur, dalgalanır, savruldukça yatar ve söner */ const hedef = t >= Y.yan && t < Y.son ? 1 - 0.55 * sg : 0; this.alevG = yaklas(this.alevG, hedef, hedef ? 16 : 30, dt); const A = c.alev, U = A.material.uniforms; A.visible = this.alevG > 0.02;
    this.hz.set((p.x - ox) / dt, (p.y - oy) / dt, (p.z - oz) / dt); this.eg = yaklas(this.eg ?? 0, kistir(-this.hz.z * 0.034, -0.034, 0.034), 24, dt);
    if (A.visible) {
      const e = baglam?.bakisPitch ?? 0, ust = this.pe.set(0, Math.cos(e), Math.sin(e)); E.updateMatrixWorld(true); const wp = V().setFromMatrixPosition(A.matrixWorld), ileri = wp.clone().normalize().negate(), sag = V().crossVectors(ust, ileri).normalize(); ileri.crossVectors(sag, ust); this.d.setFromRotationMatrix(new THREE.Matrix4().makeBasis(sag, ust, ileri)); c.g.getWorldQuaternion(A.quaternion).invert().multiply(this.d);
      U.uZ.value += dt; U.uG.value = this.alevG * (0.90 + Math.sin(U.uZ.value * 23) * 0.05 + Math.sin(U.uZ.value * 41) * 0.05); /* köze değince alev içeri çekilir */ const cek = this.koz * (1 - yum(Y.tut, Y.cek, t)) * Math.sin(t * 9) * 0.18; const b2 = 0.62 + 0.38 * this.alevG; A.scale.set(b2, b2 * (1 - cek), 1); U.uEg.value.set(this.eg, -Math.abs(this.eg) * 0.55);
    }
    /* pirinç, alevin ışığını alır */ c.pirinc.emissive.setRGB(0.10, 0.045, 0.010).multiplyScalar(this.alevG); c.pirincK.emissive.copy(c.pirinc.emissive);
    /* sönünce fitilden ince duman */ if (!this.dumanV && t > Y.son + 0.05) { this.dumanV = true; this.dumanAn = t; }
    this._kivGuncelle(dt); this.el.kolBagla();
  }
  _kivilcim() { const o = this.c.carkYeri; for (let i = 0; i < 14; i++) this.kv.push({ p: V(o.x + 0.003, o.y - 0.002, 0), v: V(0.05 + Math.random() * 0.16, 0.02 + Math.random() * 0.13, (Math.random() - 0.5) * 0.14), t: 0.08 + Math.random() * 0.14 }); }
  _kivGuncelle(dt) { const K = this.c.kiv, P = K.geometry.attributes.position; let n = 0; for (const q of this.kv) { q.t -= dt; if (q.t > 0) { q.p.addScaledVector(q.v, dt); q.v.y -= 0.5 * dt; n++; } P.setXYZ(this.kv.indexOf(q), q.p.x, q.t > 0 ? q.p.y : 99, q.p.z); } K.visible = n > 0; if (n) P.needsUpdate = true; else this.kv.length = 0; }
}

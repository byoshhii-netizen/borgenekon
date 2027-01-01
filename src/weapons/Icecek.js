/* ============================================================
   Icecek.js — ÇAY VE TÜRK KAHVESİ

   Cam, kenarda koyulaşıp ortada kaybolur (Fresnel). İçecek
   bardağa çizilmiş renk değil, düzleminden kesilen bir hacimdir:
   bardak eğilince yüzeyi yere paralel kalır, el oynayınca
   çalkalanır, içtikçe alçalır. Kesikten görünen iç yüze bakan
   ışın yüzeyle kesiştirilir; köpük ve kenar halkası oraya düşer.

   Eksen: +X ileri, +Y yukarı, +Z sağ. Ölçüler metredir.
   ============================================================ */
import * as THREE from 'three';
import { elYonu } from './El.js';
import { kistir, yaklas } from '../core/Utils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const M = (renk, puruz, metal = 0, ek = {}) => new THREE.MeshPhysicalMaterial({ color: renk, roughness: puruz, metalness: metal, ...ek });
const torna = (p, mal, seg = 48) => new THREE.Mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg), mal);
const koy = (a, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { a.position.set(x, y, z); a.rotation.set(rx, ry, rz); return a; };
/** Kabadan inceye yumuşatılmış kesit. */
const egri = (p, n = 40) => new THREE.CatmullRomCurve3(p.map(([r, y]) => V(r, y, 0)), false, 'centripetal').getPoints(n).map((q) => [Math.max(0, q.x), q.y]);
const D = new Map();
function doku(ad, g, y, ciz, renkli = true) {
  if (D.has(ad)) return D.get(ad); const t = document.createElement('canvas'); t.width = g; t.height = y; ciz(t.getContext('2d'), g, y); const d = new THREE.CanvasTexture(t); if (renkli) d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 8; D.set(ad, d); return d;
}
/* çizim için ucuz gürültü */
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
const fbm = (x, y, o = 5) => { let s = 0, g = 0.5; for (let i = 0; i < o; i++) { s += n2(x, y) * g; x = x * 2.03 + 7.1; y = y * 2.03 + 3.3; g *= 0.5; } return s; };

/* ---------------- cam ---------------- */
function camMal(yan) {
  const m = M(0xdcebea, 0.035, 0, { transparent: true, depthWrite: false, side: yan, envMapIntensity: 1.15 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fr = pow(1. - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.4); vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float pr = max(sp.r, max(sp.g, sp.b));
    outgoingLight = mix(outgoingLight * .55, outgoingLight + vec3(.02, .035, .03), fr); diffuseColor.a = saturate(.030 + fr * .50 + pr * ${yan === THREE.BackSide ? '.45' : '.95'});\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'icecek-cam' + yan; return m;
}

/* ---------------- sıvı ---------------- */
/**
 * @param profil bardağın iç kesiti [yarıçap, y]; @param tur 'cay' | 'kahve'
 */
function siviYap(profil, tur, yuzeyDoku = null) {
  const U = { uN: { value: V(0, 1, 0) }, uH: { value: 0.05 }, uKam: { value: V(-0.3, 0.3, 0) }, uY: { value: yuzeyDoku }, uR: { value: 0.022 } }, cay = tur === 'cay';
  const vot = tur === 'votka', m = M(vot ? 0xdfeaea : cay ? 0x8a1c04 : 0x1c0e07, vot ? 0.04 : cay ? 0.10 : 0.30, 0, { side: THREE.DoubleSide, envMapIntensity: vot ? 1.3 : 0.9, ...(vot ? { transparent: true, opacity: 0.26, depthWrite: false } : {}) });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSy; varying vec3 vYn; uniform vec3 uN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSy = position; vYn = normalMatrix * uN;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSy; varying vec3 vYn; uniform vec3 uN, uKam; uniform float uH, uR; uniform sampler2D uY; float sivYuz; vec3 sivV;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  if (dot(vSy, uN) > uH) discard;
  sivYuz = gl_FrontFacing ? 0. : 1.; vec3 dr = normalize(vSy - uKam); float t0 = (uH - dot(uKam, uN)) / min(-.02, dot(dr, uN)); sivV = uKam + dr * t0; float rr = length(sivV.xz) / uR;
  ${cay ? `if (sivYuz > .5) { diffuseColor.rgb = mix(vec3(.120, .012, .001), vec3(.27, .040, .004), smoothstep(.25, .92, rr)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .36, .085), smoothstep(.86, .99, rr) * .75); }
  else { float yk = smoothstep(.0, .062, vSy.y); diffuseColor.rgb = mix(vec3(.090, .005, .001), vec3(.26, .026, .003), yk); }`
    : vot ? `diffuseColor.rgb = vec3(.80, .88, .88); if (sivYuz > .5) diffuseColor.a = .30 + smoothstep(.80, .99, rr) * .40; else diffuseColor.a = .16;`
    : `if (sivYuz > .5) { vec4 kp = texture2D(uY, sivV.xz / (uR * 2.) + .5); diffuseColor.rgb = kp.rgb; diffuseColor.rgb *= 1. - smoothstep(.86, 1.02, rr) * .55; } else diffuseColor.rgb = vec3(.030, .014, .007);`}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n  if (sivYuz > .5) roughnessFactor = ${cay || vot ? '.045' : '.52'};`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  if (sivYuz > .5) normal = normalize(vYn);');
    if (cay) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `if (sivYuz < .5) { /* kenarda yol kısa: ışık kehribar geçer, ortada tavşan kanı kalır */ float nv = saturate(abs(dot(normal, normalize(vViewPosition)))); vec3 isik = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(.004)); float ks = pow(1. - nv, 1.5); outgoingLight = outgoingLight * mix(.8, .35, ks) + min(isik, vec3(1.6)) * mix(vec3(.105, .006, .0008), vec3(.80, .20, .018), ks) * (.55 + .45 * smoothstep(.0, .06, vSy.y)); }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'icecek-sivi-' + tur;
  const a = torna(profil, m, 56), T = new THREE.Matrix4(), up = V(), w = V(), son = V(), hz = V(), eh = V(), c = new THREE.Vector2(), cv = new THREE.Vector2(); let ilk = true;
  const yari = (y) => { for (let i = 1; i < profil.length; i++) if (profil[i][1] >= y && profil[i][1] > profil[i - 1][1]) { const [r0, y0] = profil[i - 1], [r1, y1] = profil[i]; return r0 + (r1 - r0) * kistir((y - y0) / (y1 - y0), 0, 1); } return profil[profil.length - 1][0]; };
  const dolu = profil.reduce((q, p) => Math.max(q, p[1]), 0), dip = profil[0][1];
  /** oran 0-1: bardağın doluluğu */
  a.guncelle = (dt, oran, ust = 0.86) => {
    a.visible = oran > 0.02; a.updateWorldMatrix(true, false); T.copy(a.matrixWorld).invert(); w.setFromMatrixPosition(a.matrixWorld);
    /* çalkantı: el hızlanınca yüzey geri yatar, yay gibi sönerek düzelir */ if (ilk) { son.copy(w); ilk = false; } eh.copy(hz); hz.subVectors(w, son).divideScalar(Math.max(dt, 1e-3)); son.copy(w); if (hz.length() > 6) hz.set(0, 0, 0); const ix = kistir((hz.x - eh.x) * 0.9, -0.5, 0.5), iz = kistir((hz.z - eh.z) * 0.9, -0.5, 0.5); cv.x += ix - c.x * 210 * dt - cv.x * 3.6 * dt; cv.y += iz - c.y * 210 * dt - cv.y * 3.6 * dt; c.x = kistir(c.x + cv.x * dt, -0.24, 0.24); c.y = kistir(c.y + cv.y * dt, -0.24, 0.24);
    up.set(-c.x, 1, -c.y).transformDirection(T); const L = dip + (dolu - dip) * ust * (0.06 + 0.94 * oran); U.uN.value.copy(up); /* eğilen bardakta yüzey dudağa yanaşır */ U.uH.value = L * up.y - Math.max(0, 1 - up.y) * 0.004; U.uR.value = yari(L) / Math.max(0.4, up.y ** 0.5); U.uKam.value.set(0, 0, 0).applyMatrix4(T);
  };
  a.seviye = (oran, ust = 0.86) => dip + (dolu - dip) * ust * (0.06 + 0.94 * oran);
  return a;
}

/* ---------------- buhar ---------------- */
function buharYap(guc) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, uniforms: { uZ: { value: 0 }, uG: { value: guc }, uI: { value: 1 }, uE: { value: 0 } }, vertexShader: 'varying vec2 v; uniform float uE; void main(){ v = uv; vec3 p = position; p.x += uE * uv.y * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: `varying vec2 v; uniform float uZ, uG, uI;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float f5(vec2 p){ float s = 0., g = .5; for (int i = 0; i < 4; i++) { s += n(p) * g; p = p * 2.05 + 3.7; g *= .5; } return s; }
void main(){ vec2 p = vec2((v.x - .5) * 2., v.y); float e = f5(vec2(p.x * 1.1, p.y * 1.5 - uZ * .42)) - .47; p.x += e * 1.5 * v.y + sin(v.y * 5. - uZ * 1.1) * .10 * v.y; float t = f5(vec2(p.x * 3.4 + 9., p.y * 2.1 - uZ * .62)); float tel = smoothstep(.40, .74, t) * .8 + .12; float gn = smoothstep(.34 + v.y * .5, .0, abs(p.x)); float a = tel * gn * smoothstep(.0, .10, v.y) * pow(1. - v.y, 1.35) * uG; gl_FragColor = vec4(vec3(.93, .95, .97) * uI, a); }` });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.125, 1, 10).translate(0, 0.0625, 0), m); a.renderOrder = 7; const T = new THREE.Quaternion(), F = V(), S = V(), Y = V(0, 1, 0), X = new THREE.Matrix4(); let ex = 0, hz = 0;
  /** hep göze döner, hep yukarı çıkar, el oynayınca geride kalır */
  a.guncelle = (dt, isik) => { m.uniforms.uZ.value += dt; m.uniforms.uI.value = 0.30 + 0.70 * isik; a.parent.updateWorldMatrix(true, false); F.setFromMatrixPosition(a.parent.matrixWorld); hz = yaklas(hz, kistir((F.x - ex) / Math.max(dt, 1e-3), -1, 1), 6, dt); ex = F.x; m.uniforms.uE.value = -hz * 0.10; F.negate(); F.y = 0; F.normalize(); S.crossVectors(Y, F); X.makeBasis(S, Y, F); a.parent.getWorldQuaternion(a.quaternion).invert().multiply(T.setFromRotationMatrix(X)); };
  return a;
}

const bosHareket = (ek) => ({ tetik: null, surgu: null, sarjor: null, kurmaKolu: null, nisanGrup: new THREE.Group(), durbunLensleri: [], ...ek });
const isaret = (kok, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); kok.add(o); return o; };
const sonlandir = (kok) => kok.traverse((n) => { if (n.isMesh) { n.castShadow = n.receiveShadow = false; n.frustumCulled = false; } });
const ustten = (a, en) => { const p = a.geometry.attributes.position, u = a.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / en, 0.5 + p.getZ(i) / en); return a; };

/* Tabağı alttan taşıyan sol avuç: her iki içecekte aynı. */
const TABAK_ELI = {
  konum: V(-0.040, -0.0345, -0.036), aci: elYonu([0.76, 0.04, 0.65], [0.04, -1, 0.02]),
  parmakBukumu: [[0.10, 0.30, 0.22, 0.05], [0.06, 0.30, 0.22], [0.10, 0.34, 0.24], [0.20, 0.42, 0.26, -0.04]], basparmakBukumu: [-0.34, 0.10, 0.10, 0.10]
};
/** Bardağın dibine düşen temas gölgesi ve (çayda) camdan geçen kehribar ışık. */
function dipIsik(kok, r, y, kehribar) {
  const g = doku('dip-golge', 128, 128, (c) => { const q = c.createRadialGradient(64, 64, 18, 64, 64, 63); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(0.55, 'rgba(0,0,0,.30)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
  const a = koy(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map: g, transparent: true, opacity: 0.55, depthWrite: false })), 0, y, 0, -PI / 2); a.renderOrder = 1; kok.add(a); if (!kehribar) return [a];
  const k = doku('dip-kehribar', 128, 128, (c) => { const q = c.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,150,40,.95)'); q.addColorStop(0.35, 'rgba(230,84,14,.55)'); q.addColorStop(1, 'rgba(180,40,0,0)'); c.fillStyle = q; c.beginPath(); c.arc(64, 64, 64, 0, 7); c.fill(); });
  const b = koy(new THREE.Mesh(new THREE.CircleGeometry(0.019, 28), new THREE.MeshBasicMaterial({ map: k, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })), 0.020, y + 0.0006, 0.013, -PI / 2, 0, 0.6); b.scale.set(1.35, 0.8, 1); b.renderOrder = 2; kok.add(b); return [a, b];
}

/* ============================================================
   ÇAY — ince belli bardak, kırmızı beyaz tabak, kaşık, şeker
   ============================================================ */
export function cayYap() {
  const kok = new THREE.Group(); kok.name = 'cay'; const altin = M(0xd9ab4a, 0.20, 1), celik = M(0xd4d7da, 0.16, 1);
  const kadeh = new THREE.Group(); kok.add(kadeh);
  const dis = egri([[0.0172, 0.0012], [0.0208, 0.0050], [0.0236, 0.0125], [0.0240, 0.0200], [0.0224, 0.0295], [0.0197, 0.0390], [0.0184, 0.0470], [0.0188, 0.0545], [0.0205, 0.0635], [0.0230, 0.0735], [0.0250, 0.0825], [0.0258, 0.0900]], 52);
  const ic = egri([[0.0004, 0.0086], [0.0120, 0.0088], [0.0185, 0.0108], [0.0216, 0.0160], [0.0218, 0.0215], [0.0204, 0.0300], [0.0180, 0.0392], [0.0169, 0.0470], [0.0174, 0.0545], [0.0192, 0.0635], [0.0218, 0.0735], [0.0239, 0.0825], [0.0248, 0.0900]], 56);
  const arka = torna(dis, camMal(THREE.BackSide), 64), on = torna(dis, camMal(THREE.FrontSide), 64), icy = torna(ic, camMal(THREE.BackSide), 56); arka.renderOrder = 3; icy.renderOrder = 4; on.renderOrder = 6; kadeh.add(arka, icy, on);
  /* kalın dip: ışığı toplayan camdan boncuk */
  const kalin = M(0xd7e6e4, 0.05, 0, { transparent: true, opacity: 0.42, envMapIntensity: 1.6, clearcoat: 1 }); const dip = torna(egri([[0.0002, 0.0002], [0.0150, 0.0002], [0.0172, 0.0012], [0.0202, 0.0046], [0.0180, 0.0078], [0.0002, 0.0084]], 20), kalin, 48); dip.renderOrder = 2; kadeh.add(dip);
  /* dudak: yuvarlatılmış kenar ve yaldız şerit */
  const dudak = koy(new THREE.Mesh(new THREE.TorusGeometry(0.0253, 0.00062, 10, 64), M(0xe8f4f3, 0.04, 0, { transparent: true, opacity: 0.62, envMapIntensity: 1.8 })), 0, 0.0901, 0, PI / 2); dudak.renderOrder = 7; kadeh.add(dudak);
  const serit = torna(dis.filter(([, y]) => y > 0.0735 && y < 0.0862).map(([r, y]) => [r + 0.00012, y]), new THREE.MeshStandardMaterial({ color: 0xe0b456, roughness: 0.24, metalness: 1, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, map: doku('cay-yaldiz', 1024, 96, (c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = c.strokeStyle = '#fff'; c.fillRect(0, 6, W, 7); c.fillRect(0, 80, W, 4); c.lineWidth = 4; for (let i = 0; i < 16; i++) { const x = (i + 0.5) * W / 16; c.beginPath(); c.moveTo(x, 74); c.quadraticCurveTo(x - 14, 48, x, 22); c.quadraticCurveTo(x + 14, 48, x, 74); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, 74); c.bezierCurveTo(x + s * 26, 70, x + s * 30, 46, x + s * 18, 38); c.stroke(); } c.beginPath(); c.arc(x + 32, 30, 4, 0, 7); c.fill(); }
  }) }), 64); { const u = serit.geometry.attributes.uv, p = serit.geometry.attributes.position; let a = 1, b = 0; for (let i = 0; i < p.count; i++) { a = Math.min(a, p.getY(i)); b = Math.max(b, p.getY(i)); } for (let i = 0; i < p.count; i++) u.setY(i, (p.getY(i) - a) / (b - a)); } serit.renderOrder = 6; kadeh.add(serit);
  const sivi = siviYap(ic, 'cay'); kadeh.add(sivi); const buhar = buharYap(0.60); buhar.position.y = 0.078; kadeh.add(buhar);

  const tabakMal = M(0xffffff, 0.14, 0, { side: THREE.DoubleSide, clearcoat: 0.6, clearcoatRoughness: 0.06, map: doku('cayTabak2', 1024, 1024, (g) => {
    const AK = '#f3efe6'; g.fillStyle = AK; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512); const N = 16;
    for (let i = 0; i < N; i++) { g.rotate(PI * 2 / N); g.fillStyle = '#b3141f'; g.beginPath(); g.moveTo(330, -30); g.quadraticCurveTo(400, -66, 470, -58); g.arc(0, 0, 474, -0.122, 0.122); g.quadraticCurveTo(400, 66, 330, 30); g.quadraticCurveTo(318, 0, 330, -30); g.fill(); g.strokeStyle = '#c99a3c'; g.lineWidth = 5; g.stroke(); g.fillStyle = AK; g.beginPath(); g.ellipse(410, 0, 30, 9, 0, 0, 7); g.fill(); g.fillStyle = '#c99a3c'; g.beginPath(); g.arc(300, 0, 7, 0, 7); g.fill(); }
    g.strokeStyle = '#c99a3c'; for (const [r, w] of [[482, 9], [286, 4], [214, 6]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  }) });
  kok.add(ustten(torna([[0, -0.0010], [0.0215, -0.0010], [0.0236, 0.0006], [0.0262, 0.0008], [0.0340, 0.0006], [0.0450, 0.0042], [0.0540, 0.0090], [0.0558, 0.0104], [0.0561, 0.0099], [0.0545, 0.0082], [0.0440, 0.0018], [0.0330, -0.0024], [0.0270, -0.0042], [0.0250, -0.0062], [0.0225, -0.0062], [0.0225, -0.0040], [0, -0.0036]], tabakMal, 64), 0.118));
  const isik = dipIsik(kok, 0.0275, 0.00125, true);

  /* kaşık: ince boyunlu, yumurta kepçeli */
  const kasik = new THREE.Group(), sapE = new THREE.CatmullRomCurve3([V(0.0075, 0.0010, 0), V(0.020, 0.0056, 0), V(0.046, 0.0078, 0), V(0.078, 0.0082, 0)]), sg = new THREE.TubeGeometry(sapE, 26, 0.0010, 10), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), k = 1 + kistir((x - 0.045) / 0.033, 0, 1) * 2.4; sp.setZ(i, sp.getZ(i) * k); } sg.computeVertexNormals(); kasik.add(new THREE.Mesh(sg, celik)); kasik.add(koy(new THREE.Mesh(new THREE.SphereGeometry(0.0034, 16, 10).scale(1, 0.32, 1), celik), 0.078, 0.0082, 0));
  const kep = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 28, 12, 0, PI * 2, PI / 2, PI / 2), M(0xd4d7da, 0.14, 1, { side: THREE.DoubleSide })); kep.scale.set(1.35, 0.40, 0.84); kep.position.y = 0.0024; kasik.add(kep); koy(kasik, 0.030, 0.0046, 0.030, 0, 1.02, 0); kok.add(kasik);
  /* kesme şeker: kenarı aşınmış, taneli */
  const sm = M(0xffffff, 0.62, 0, { map: doku('seker', 128, 128, (c) => { const im = c.createImageData(128, 128); for (let i = 0; i < 16384; i++) { const v = 226 + (h2(i % 128, (i / 128) | 0) - 0.5) * 52; im.data.set([v, v, v * 0.985, 255], i * 4); } c.putImageData(im, 0, 0); }) }), sG = () => { const g = new THREE.BoxGeometry(0.0132, 0.0092, 0.0104, 5, 4, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.0066, y = p.getY(i) / 0.0046, z = p.getZ(i) / 0.0052, e = (Math.abs(x) > 0.99) + (Math.abs(y) > 0.99) + (Math.abs(z) > 0.99), k = 1 - (e - 1) * 0.045 - h2(x * 9 + y, z * 7) * 0.02; p.setXYZ(i, x * 0.0066 * k, y * 0.0046 * k, z * 0.0052 * k); } g.computeVertexNormals(); return g; };
  kok.add(koy(new THREE.Mesh(sG(), sm), 0.0375, 0.0082, -0.0140, 0, 0.5, 0.20)); kok.add(koy(new THREE.Mesh(sG(), sm), 0.0400, 0.0090, 0.0010, 0.1, -0.2, 0.24));

  sonlandir(kok);
  return {
    grup: kok, namluNoktasi: isaret(kok, 0, 0.09, 0), kovanNoktasi: null, nisanYuksekligi: 0.05, durbunVar: false, icecek: true,
    hareketli: bosHareket({ siviH: sivi, buharH: buhar, kasik, kadeh, dipIsik: isik, dudakY: 0.0900, dudakR: 0.0253, egim: [0.55, 1.30] }),
    elTutuslari: {
      /* Açılar, el ağının köşeleri cama girmeden değecek biçimde arandı. Bardak belinden tutulur: üç parmak arkadan dolanır, başparmak önden bastırır */
      sag: { baglan: 'kadeh', kiskac: V(0.0078, 0.0477, 0.0084), konum: V(), aci: elYonu([0.391, 0.262, -0.845], [0.497, 0.297, 0.688]), parmakBukumu: [[0.452, 0.693, 0.498, 0.077], [0.635, 0.730, 0.352, 0.063], [0.408, 0.467, 0.196, 0.009], [0.950, 1.233, 0.402, -0.041]], basparmakBukumu: [-0.276, -0.286, 0.360, 0.248] },
      sol: TABAK_ELI
    }
  };
}

/* ============================================================
   VOTKA — yüzlü kesme bardak, teneke tabak, kara ekmek, turşu
   ============================================================ */
export function votkaYap() {
  const kok = new THREE.Group(); kok.name = 'votka'; const kadeh = new THREE.Group(), N = 12; kok.add(kadeh);
  const dis = [[0.0160, 0.0004], [0.0164, 0.0030], [0.0190, 0.0477], [0.0200, 0.0600]], ic = egri([[0.0003, 0.0100], [0.0120, 0.0101], [0.0146, 0.0122], [0.0166, 0.0400], [0.0186, 0.0680]], 30);
  const yuz = (yan) => { const m = torna(dis, camMal(yan), N); m.geometry = m.geometry.toNonIndexed(); m.geometry.computeVertexNormals(); return m; }, arka = yuz(THREE.BackSide), on = yuz(THREE.FrontSide), ust = [torna([[0.0200, 0.0600], [0.0203, 0.0640], [0.0205, 0.0680]], camMal(THREE.FrontSide), 56), torna([[0.0200, 0.0600], [0.0203, 0.0640], [0.0205, 0.0680]], camMal(THREE.BackSide), 56)], icy = torna(ic, camMal(THREE.BackSide), 48); arka.renderOrder = 3; icy.renderOrder = 4; on.renderOrder = 6; ust[0].renderOrder = 6; ust[1].renderOrder = 3; kadeh.add(arka, icy, on, ...ust);
  const kalin = M(0xe2eeee, 0.05, 0, { transparent: true, opacity: 0.40, envMapIntensity: 1.7, clearcoat: 1, flatShading: true }), dip = torna([[0.0002, 0.0003], [0.0158, 0.0003], [0.0163, 0.0032], [0.0166, 0.0092], [0.0002, 0.0098]], kalin, N); dip.renderOrder = 2; kadeh.add(dip);
  /* bıçkı izleri: yüzlerin arasında parlak kenarlar */ const kn = M(0xf2fbfb, 0.05, 0, { transparent: true, opacity: 0.34, envMapIntensity: 2 }), kg = new THREE.CylinderGeometry(0.00035, 0.00035, 1, 5); for (let i = 0; i < N; i++) { const a = i / N * PI * 2, p = V(Math.sin(a) * 0.0164, 0.003, Math.cos(a) * 0.0164), q = V(Math.sin(a) * 0.0200, 0.060, Math.cos(a) * 0.0200), c = new THREE.Mesh(kg, kn); c.position.copy(p).add(q).multiplyScalar(0.5); c.scale.y = p.distanceTo(q); c.quaternion.setFromUnitVectors(V(0, 1, 0), q.sub(p).normalize()); c.renderOrder = 7; kadeh.add(c); }
  const dudak = koy(new THREE.Mesh(new THREE.TorusGeometry(0.0201, 0.0007, 10, 56), M(0xeef8f8, 0.04, 0, { transparent: true, opacity: 0.6, envMapIntensity: 1.9 })), 0, 0.0680, 0, PI / 2); dudak.renderOrder = 7; kadeh.add(dudak);
  const sivi = siviYap(ic, 'votka'); sivi.renderOrder = 5; kadeh.add(sivi); const buhar = buharYap(0); buhar.visible = false; kadeh.add(buhar);
  /* emaye tabak: kenarı mavi, yer yer atmış */
  const emaye = M(0xa9a79f, 0.34, 0, { side: THREE.DoubleSide, clearcoat: 0.35, clearcoatRoughness: 0.2, map: doku('votkaTabak', 1024, 1024, (g) => { g.fillStyle = '#eceae2'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512); g.strokeStyle = '#1d4a86'; g.lineWidth = 30; g.beginPath(); g.arc(0, 0, 472, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 440, 0, 7); g.stroke(); for (let i = 0; i < 26; i++) { const a = h2(i, 2) * 6.28, r = i < 17 ? 470 + h2(i, 5) * 18 : h2(i, 7) * 420, s = 3 + h2(i, 9) * 11; g.fillStyle = '#5a4436'; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, s * 1.5, s, a, 0, 7); g.fill(); g.fillStyle = '#23201f'; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, s, s * 0.6, a, 0, 7); g.fill(); } }) });
  kok.add(ustten(torna([[0, -0.0010], [0.0300, -0.0010], [0.0400, 0.0006], [0.0520, 0.0078], [0.0590, 0.0092], [0.0594, 0.0084], [0.0520, 0.0062], [0.0400, -0.0016], [0.0300, -0.0036], [0, -0.0036]], emaye, 64), 0.124)); const isik = dipIsik(kok, 0.0250, 0.0010, false);
  /* kara ekmek dilimi ve salatalık turşusu */
  const em = M(0xffffff, 0.94, 0, { map: doku('karaEkmek', 256, 256, (c) => { const im = c.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const x = i % 256, y = (i / 256) | 0, f = fbm(x / 13, y / 13), p = h2(x, y), d = fbm(x / 5 + 9, y / 5) < 0.30 ? 0.55 : 1; im.data.set([(74 + f * 58 + p * 12) * d, (46 + f * 40 + p * 9) * d, (27 + f * 26 + p * 7) * d, 255], i * 4); } c.putImageData(im, 0, 0); }) }), kb = M(0x2c170b, 0.8), sk = new THREE.Shape(); sk.moveTo(-0.0125, -0.009); sk.lineTo(0.0125, -0.009); sk.lineTo(0.0130, 0.004); sk.quadraticCurveTo(0.0115, 0.0115, 0, 0.0115); sk.quadraticCurveTo(-0.0115, 0.0115, -0.0130, 0.004); sk.lineTo(-0.0125, -0.009); const eg = new THREE.ExtrudeGeometry(sk, { depth: 0.0052, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0006, bevelSegments: 2, curveSegments: 14 }), eu = eg.attributes.uv; for (let i = 0; i < eu.count; i++) eu.setXY(i, eu.getX(i) * 36 + 0.5, eu.getY(i) * 36 + 0.5); const ekmek = new THREE.Mesh(eg, [em, kb]); koy(ekmek, 0.0385, 0.0035, 0.0170, -PI / 2 + 0.10, 0.10, -0.9); kok.add(ekmek);
  const tm = M(0xffffff, 0.28, 0, { clearcoat: 0.5, map: doku('tursu', 128, 128, (c) => { c.fillStyle = '#5f6e22'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? '#75842f' : '#4a581a'; c.beginPath(); c.arc(h2(i, 1) * 128, h2(i, 4) * 128, 1 + h2(i, 6) * 2.6, 0, 7); c.fill(); } }) }); for (const [x, z, a, s] of [[0.0300, -0.0330, 0.5, 1], [0.0410, -0.0200, 0.9, 0.86]]) { const g = new THREE.CapsuleGeometry(0.0050 * s, 0.022 * s, 8, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.016, k = 1 + (h2(Math.round(p.getX(i) * 2400), Math.round(p.getY(i) * 1300)) - 0.5) * 0.10; p.setXYZ(i, p.getX(i) * k + y * y * 0.0022, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); kok.add(koy(new THREE.Mesh(g, tm), x, 0.0080, z, PI / 2, 0, a)); }
  sonlandir(kok);
  return {
    grup: kok, namluNoktasi: isaret(kok, 0, 0.07, 0), kovanNoktasi: null, nisanYuksekligi: 0.05, durbunVar: false, icecek: true,
    hareketli: bosHareket({ siviH: sivi, buharH: buhar, kasik: null, kadeh, dipIsik: isik, dudakY: 0.0680, dudakR: 0.0201, egim: [0.60, 1.45] }),
    elTutuslari: { sag: { baglan: 'kadeh', kiskac: V(0.0078, 0.0420, 0.0084), konum: V(), aci: elYonu([0.391, 0.262, -0.845], [0.497, 0.297, 0.688]), parmakBukumu: [[0.452, 0.693, 0.498, 0.077], [0.635, 0.730, 0.352, 0.063], [0.408, 0.467, 0.196, 0.009], [0.950, 1.233, 0.402, -0.041]], basparmakBukumu: [-0.276, -0.286, 0.360, 0.248] }, sol: TABAK_ELI }
  };
}

/* ============================================================
   TÜRK KAHVESİ — çini desenli fincan, köpük, lokum
   ============================================================ */
export function kahveYap() {
  const kok = new THREE.Group(); kok.name = 'kahve'; const altin = M(0xd9ab4a, 0.18, 1), pors = (ek = {}) => M(0xf6f2e8, 0.13, 0, { clearcoat: 0.7, clearcoatRoughness: 0.05, ...ek });
  const cini = doku('cini2', 2048, 512, (g) => {
    g.fillStyle = '#f6f2e8'; g.fillRect(0, 0, 2048, 512); g.scale(2, 2);
    g.fillStyle = '#123f78'; g.fillRect(0, 26, 1024, 9); g.fillRect(0, 216, 1024, 6); g.fillStyle = '#c99a3c'; g.fillRect(0, 39, 1024, 3); g.fillRect(0, 209, 1024, 3);
    for (let i = 0; i < 64; i++) { g.fillStyle = '#123f78'; g.beginPath(); g.arc(8 + i * 16, 202, 5, PI, 0); g.fill(); }
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(64 + i * 128, 124); g.lineCap = 'round';
      for (const y of [-1, 1]) { g.strokeStyle = '#17707e'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 66); g.bezierCurveTo(y * 50, 60, y * 62, 6, y * 34, -22); g.stroke(); g.lineWidth = 2.2; g.beginPath(); g.moveTo(y * 46, 20); g.quadraticCurveTo(y * 62, 14, y * 62, -6); g.stroke(); for (const [x, q, a, b] of [[43, 26, 0.5, 15], [47, -4, -0.1, 13], [24, 54, 1.1, 12]]) { const gr = g.createLinearGradient(y * x - 8, q, y * x + 8, q); gr.addColorStop(0, '#1b8593'); gr.addColorStop(1, '#0f5a68'); g.fillStyle = gr; g.beginPath(); g.ellipse(y * x, q, 5.2, b, y * a, 0, 7); g.fill(); } g.fillStyle = '#123f78'; g.beginPath(); g.arc(y * 30, -30, 5, 0, 7); g.fill(); }
      const kr = g.createLinearGradient(0, -52, 0, 36); kr.addColorStop(0, '#c8301f'); kr.addColorStop(1, '#8d1512'); g.fillStyle = kr; g.beginPath(); g.moveTo(0, 36); g.bezierCurveTo(-32, 26, -26, -20, -19, -48); g.quadraticCurveTo(-9, -28, 0, -56); g.quadraticCurveTo(9, -28, 19, -48); g.bezierCurveTo(26, -20, 32, 26, 0, 36); g.fill(); g.strokeStyle = '#6d0f0e'; g.lineWidth = 1.4; g.stroke(); g.fillStyle = '#eec05a'; g.beginPath(); g.moveTo(0, 22); g.quadraticCurveTo(-8, 0, 0, -26); g.quadraticCurveTo(8, 0, 0, 22); g.fill();
      g.fillStyle = '#123f78'; for (const [y, r] of [[0, 6.5], [34, 3.4], [-34, 3.4]]) { g.beginPath(); g.arc(64, y, r, 0, 7); g.fill(); } g.fillStyle = '#c99a3c'; g.beginPath(); g.arc(64, 0, 2.6, 0, 7); g.fill(); g.restore();
    }
  });
  const kadeh = new THREE.Group(); kok.add(kadeh);
  const disP = egri([[0.0160, 0.0030], [0.0212, 0.0062], [0.0254, 0.0125], [0.0280, 0.0210], [0.0294, 0.0310], [0.0303, 0.0420], [0.0313, 0.0505]], 30), icP = egri([[0.0003, 0.0056], [0.0120, 0.0060], [0.0196, 0.0088], [0.0240, 0.0145], [0.0264, 0.0220], [0.0279, 0.0320], [0.0289, 0.0420], [0.0300, 0.0504]], 34);
  const d = torna(disP, pors({ map: cini, color: 0xffffff }), 64); { const p = d.geometry.attributes.position, u = d.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, p.getY(i) / 0.0505); } kadeh.add(d);
  kadeh.add(torna(icP, pors({ side: THREE.DoubleSide }), 56)); kadeh.add(torna([[0, 0.0012], [0.0148, 0.0012], [0.0158, 0], [0.0176, 0], [0.0181, 0.0024], [0.0160, 0.0034]], pors(), 40));
  kadeh.add(koy(new THREE.Mesh(new THREE.TorusGeometry(0.03065, 0.00082, 10, 64), altin), 0, 0.0506, 0, PI / 2));
  /* kulp: kulağa benzer, başparmak çıkıntılı, sağa bakar */
  const ke = new THREE.CatmullRomCurve3([V(0, 0.0410, 0.0288), V(0, 0.0452, 0.0372), V(0, 0.0418, 0.0474), V(0, 0.0300, 0.0506), V(0, 0.0188, 0.0432), V(0, 0.0138, 0.0325), V(0, 0.0128, 0.0250)]), kg = new THREE.TubeGeometry(ke, 44, 0.0021, 12), kp = kg.attributes.position; for (let i = 0; i < kp.count; i++) kp.setX(i, kp.getX(i) * 1.55); kg.computeVertexNormals(); kadeh.add(new THREE.Mesh(kg, pors())); kadeh.add(koy(new THREE.Mesh(new THREE.SphereGeometry(0.0030, 16, 10).scale(1.25, 0.6, 1.1), altin), 0, 0.0462, 0.0385, 0.3));
  /* köpük: göz göz, telvesi mermer gibi dağılmış */
  const kopuk = doku('kopuk2', 512, 512, (c) => {
    const im = c.createImageData(512, 512); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const u = x / 512 * 5, v = y / 512 * 5, q = fbm(u + 3, v), r = fbm(u + q * 3.4, v + fbm(u + 9, v + 4) * 3.4), k = kistir((r - 0.28) * 2.5, 0, 1), t = fbm(u * 9, v * 9, 3) - 0.45, i = (y * 512 + x) * 4; im.data[i] = 88 + k * 72 + t * 34; im.data[i + 1] = 49 + k * 52 + t * 28; im.data[i + 2] = 17 + k * 38 + t * 20; im.data[i + 3] = 255; } c.putImageData(im, 0, 0);
    let t = 11; const R = () => ((t = (t * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 1500; i++) { const a = R() * 6.283, q = Math.pow(R(), 0.42) * 246, s = 0.8 + R() ** 4 * 5.5, x = 256 + Math.cos(a) * q, y = 256 + Math.sin(a) * q; c.fillStyle = `rgba(52,26,10,${0.20 + R() * 0.25})`; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.fillStyle = `rgba(214,168,112,${0.25 + R() * 0.35})`; c.beginPath(); c.arc(x - s * 0.22, y - s * 0.25, s * 0.62, 0, 7); c.fill(); if (s > 2.4) { c.fillStyle = 'rgba(255,236,205,.55)'; c.beginPath(); c.arc(x - s * 0.35, y - s * 0.4, s * 0.18, 0, 7); c.fill(); } }
  });
  const sivi = siviYap(icP, 'kahve', kopuk); kadeh.add(sivi); const buhar = buharYap(0.50); buhar.position.y = 0.042; kadeh.add(buhar);

  const tabakMal = pors({ side: THREE.DoubleSide, color: 0xffffff, map: doku('kahveTabak2', 1024, 1024, (g) => {
    g.fillStyle = '#f6f2e8'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512); const h = (r, w, k) => { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }; h(474, 14, '#c99a3c'); h(450, 9, '#123f78'); h(300, 8, '#123f78'); h(286, 4, '#c99a3c');
    for (let i = 0; i < 12; i++) { g.rotate(PI / 6); g.fillStyle = '#a81b17'; g.beginPath(); g.moveTo(426, 0); g.quadraticCurveTo(382, -38, 326, 0); g.quadraticCurveTo(382, 38, 426, 0); g.fill(); g.fillStyle = '#eec05a'; g.beginPath(); g.ellipse(378, 0, 20, 5, 0, 0, 7); g.fill(); g.save(); g.rotate(PI / 12); for (const s of [-1, 1]) { g.fillStyle = '#17707e'; g.beginPath(); g.ellipse(374, s * 20, 34, 9, s * 0.35, 0, 7); g.fill(); } g.fillStyle = '#123f78'; g.beginPath(); g.arc(420, 0, 8, 0, 7); g.fill(); g.restore(); }
  }) });
  kok.add(ustten(torna([[0, -0.0008], [0.0195, -0.0008], [0.0215, 0.0008], [0.0300, 0.0008], [0.0450, 0.0050], [0.0560, 0.0098], [0.0574, 0.0109], [0.0576, 0.0103], [0.0555, 0.0084], [0.0440, 0.0026], [0.0300, -0.0022], [0.0240, -0.0058], [0.0215, -0.0058], [0.0215, -0.0036], [0, -0.0034]], tabakMal, 64), 0.122)); const isik = dipIsik(kok, 0.0290, 0.00125, false);
  /* çifte kavrulmuş lokum: pudra şekerli, kesiğinde fıstık */
  const lm = M(0xffffff, 0.86, 0, { map: doku('lokum', 128, 128, (c) => { const im = c.createImageData(128, 128); for (let i = 0; i < 16384; i++) { const x = i % 128, y = (i / 128) | 0, f = fbm(x / 14, y / 14), p = h2(x, y); im.data.set([214 + f * 44 + p * 12, 176 + f * 74 + p * 12, 176 + f * 74 + p * 12, 255], i * 4); } c.putImageData(im, 0, 0); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#6f8d34' : '#8fa650'; c.beginPath(); c.ellipse(h2(i, 3) * 128, h2(i, 8) * 128, 7, 4, i, 0, 7); c.fill(); } }) });
  for (const [x, z, a] of [[0.0330, -0.0270, 0.4], [0.0420, -0.0120, -0.3]]) { const g = new THREE.BoxGeometry(0.0150, 0.0124, 0.0150, 6, 5, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = V(p.getX(i) / 0.0075, p.getY(i) / 0.0062, p.getZ(i) / 0.0075), e = Math.max(0, q.length() - 1.12) * 0.16; p.setXYZ(i, p.getX(i) * (1 - e), p.getY(i) * (1 - e), p.getZ(i) * (1 - e)); } g.computeVertexNormals(); kok.add(koy(new THREE.Mesh(g, lm), x, 0.0094, z, 0, a, 0.24)); }

  sonlandir(kok);
  return {
    grup: kok, namluNoktasi: isaret(kok, 0, 0.055, 0), kovanNoktasi: null, nisanYuksekligi: 0.04, durbunVar: false, icecek: true,
    hareketli: bosHareket({ siviH: sivi, buharH: buhar, kasik: null, kadeh, dipIsik: isik, dudakY: 0.0506, dudakR: 0.0306, egim: [0.42, 1.15] }),
    elTutuslari: {
      /* kulp baş ve işaret parmağı arasında, orta parmak alttan destek */
      sag: { baglan: 'kadeh', kiskac: V(0.0016, 0.0312, 0.0510), kiskacTek: true, konum: V(), aci: elYonu([0.607, 0.065, -0.845], [0.518, 0.502, 0.500]), parmakBukumu: [[0.962, 1.346, 0.628, -0.006], [0.652, 1.267, 0.839, 0.016], [1.384, 1.210, 0.733, -0.051], [1.376, 1.391, 0.581, -0.023]], basparmakBukumu: [0.472, -0.395, 0.304, -0.006] },
      sol: TABAK_ELI
    }
  };
}

/* ---------------- oynatım ---------------- */
const T1 = V(), T2 = V(), P = V();
/** Kadeh ağza kalkar: ön dudak ekranın alt ortasına gelir, bardak boşaldıkça daha çok eğilir. */
export function kadehiKaldir(silah, dt) {
  const h = silah.model.hareketli, g = h.kadeh, d = silah._icecekDurum, a = d?.kaldirma ?? 0, k = a * a * (3 - 2 * a), dolu = d?.doluluk ?? 1, bar = d?.bar ?? 0;
  const yud = kistir((bar - 0.18) / 0.3, 0, 1) * (1 - kistir((bar - 0.86) / 0.14, 0, 1)), eg = kistir((k - 0.45) / 0.55, 0, 1) * (h.egim[0] * (0.62 + 0.38 * yud) + (1 - dolu) * (h.egim[1] - h.egim[0])); g.rotation.set(0, 0, eg);
  if (k < 0.001) { g.position.set(0, 0, 0); } else {
    /* hedef göz uzayında sabittir, model uzayına çevrilir */ silah.modelKok.updateWorldMatrix(true, false); T1.set(0.002, -0.066, -0.122); silah.modelKok.worldToLocal(T1); P.set(-h.dudakR, h.dudakY, 0).applyEuler(g.rotation); T1.sub(P); const kv = Math.sin(k * PI); g.position.copy(T2.set(0, 0, 0)).lerp(T1, k); g.position.y += kv * 0.022; g.position.x += kv * 0.020;
  }
  for (const q of h.dipIsik ?? []) q.visible = k < 0.04;
}
/** Fırlatma akışı (saniye): bilek geriden gelir, bardak çıkar, sol el tabağı bırakır, eller iner. */
export const FIRLAT = { birak: 0.115, tabak: 0.40, in: 0.62, son: 1.15 };
/** Çubuk dolarken kol geriye ve yukarı kurulur; bırakınca öne savrulur. */
export function kadehiFirlat(silah, konum, aci) {
  const h = silah.model.hareketli, g = h.kadeh, F = silah._ic?.fir; if (!F) return; const kr = F.an >= 0 ? 1 : F.bar, b = kr * kr * (3 - 2 * kr); if (b < 0.001 && F.an < 0) { if (h.firG) { h.firG = false; g.visible = true; for (const n of h.tabakP ?? []) n.visible = true; } return; }
  h.firG = true; const s = F.an < 0 ? 0 : kistir(F.an / FIRLAT.birak, 0, 1), sv = s * s, son = F.an < 0 ? 0 : kistir((F.an - FIRLAT.in) / (FIRLAT.son - FIRLAT.in), 0, 1), tak = F.an < 0 ? 0 : kistir((F.an - FIRLAT.birak) / 0.22, 0, 1), tt = 1 - (1 - tak) ** 2, tr = F.an < 0 ? Math.sin(F.bar * 60) * 0.0006 * F.bar : 0;
  /* model uzayı: +X ileri, +Y yukarı, +Z sağ */ T1.set(-0.120, 0.105, 0.115).multiplyScalar(b).lerp(T2.set(0.205, 0.120, 0.015), sv).lerp(P.set(0.235, -0.120, -0.060), tt); g.position.add(T1); g.position.y += tr; g.rotation.z += b * 0.62 * (1 - sv) - sv * 0.95 - tt * 0.5; g.rotation.y += b * 0.35 * (1 - sv); g.rotation.x += b * 0.18 * (1 - sv);
  /* içindeki sıvı görünmesin diye değil, el boş kalsın diye: yalnız kap gizlenir */ const cik = F.an >= FIRLAT.birak; for (const n of g.children) if (!n.userData.el && n.name !== 'el' && !/^el-/.test(n.name)) { if (cik) { if (n.visible) { n.userData.firV = true; n.visible = false; } } else if (n.userData.firV) { n.userData.firV = false; n.visible = true; } }
  const tb = F.an >= FIRLAT.tabak; if (tb) for (const n of (h.tabakP ??= silah.model.grup.children.filter((n) => n !== g && n.isMesh | (n.isGroup && !/^el/.test(n.name) && n.children.length < 4)))) n.visible = false;
  konum.y -= 0.30 * son * son; konum.z += 0.02 * b * (1 - sv) - 0.03 * sv * (1 - tt); aci.x += 0.05 * b * (1 - sv) - 0.10 * sv * (1 - tt); aci.y += 0.10 * b * (1 - sv) - 0.07 * sv * (1 - tt); if (tb) konum.y -= 0.02 * Math.sin(kistir((F.an - FIRLAT.tabak) / 0.2, 0, 1) * Math.PI);
}
/** Dünyaya bırakılacak kopyalar. */
export function kapKopya(silah, tabak) { const m = silah.model, g = m.hareketli.kadeh, k = new THREE.Group(); const al = (n) => { const y = n.clone(true); y.visible = true; y.traverse((q) => { q.visible = true; }); return y; }; if (tabak) { for (const n of m.grup.children) if (n !== g && (n.isMesh || (n.isGroup && !/^el/.test(n.name))) && !(m.hareketli.dipIsik ?? []).includes(n)) k.add(al(n)); } else for (const n of g.children) if ((n.isMesh || n.isGroup) && !/^el/.test(n.name) && n !== m.hareketli.buharH && n !== m.hareketli.siviH) k.add(al(n)); return k; }
/** Sıvı ve buhar: her karede, duruş uygulandıktan sonra. */
export function icecekCiz(silah, dt, baglam) {
  const h = silah.model.hareketli, d = silah._icecekDurum; if ((silah._ic?.fir?.an ?? -1) >= FIRLAT.birak) { h.siviH.visible = h.buharH.visible = false; return; } h.siviH.guncelle(dt, (d?.kalanBardak ?? 1) > 0 ? d?.doluluk ?? 1 : 0); const dolu = d?.doluluk ?? 1; h.buharH.visible = dolu > 0.15 && (d?.kalanBardak ?? 1) > 0; if (h.buharH.visible) { h.buharH.position.y = h.siviH.seviye(dolu) + 0.002; h.buharH.guncelle(dt, kistir(baglam?.isikOrani ?? 0.85, 0, 1)); }
}

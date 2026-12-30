/* ============================================================
   Yagmur.js — ÇATIYI BİLEN YAĞMUR

   Damlalar ekran kartında yürür; işlemci hiçbir damlaya dokunmaz.
   Çevrenin yükseklik haritası (en üstteki yüzey: toprak, çatı,
   sundurma, köprü) küçük bir dokuya yazılır; damla o yüksekliğin
   altına inince çizilmez. Böylece evin, sığınağın, hangarın içine
   yağmaz, pencereden bakınca dışarıda yağar. Yüzeye değdiği yerde
   küçük sıçrama halkaları açılır.

   Harita kare kare, en yakından başlayarak doldurulur ve oyun
   boyunca saklanır. Bina yıkılınca orası yeniden ölçülür.
   ============================================================ */
import * as THREE from 'three';
import { MOBIL } from './Donanim.js';
import { ORTAM } from './Ortam.js';
import { ayarlar } from './Settings.js';

const KARE = 0.75, N = 112, X0 = -312, Z0 = -1552, GX = 832, GZ = 2827, BOS = -32768, G = N * KARE / 2 - 1;

export class Yagmur {
  constructor(sahne) {
    this.sahne = sahne; this.D = null; this.z = 0; this.kx = this.kz = 1e9; this.i = 0; this.veri = new Float32Array(N * N).fill(-999); this.doku = new THREE.DataTexture(this.veri, N, N, THREE.RedFormat, THREE.FloatType); this.doku.minFilter = this.doku.magFilter = THREE.NearestFilter; this.doku.needsUpdate = true;
    /* yakından uzağa tarama sırası */ this.tarama = Array.from({ length: N * N }, (_, i) => i).sort((a, b) => Math.hypot(a % N - N / 2, (a / N | 0) - N / 2) - Math.hypot(b % N - N / 2, (b / N | 0) - N / 2));
    this.u = { uZ: { value: 0 }, uKam: { value: new THREE.Vector3() }, uKose: { value: new THREE.Vector2() }, uGuc: { value: 0 }, uRenk: { value: new THREE.Color(0xaebecb) }, uRuz: { value: 2 }, uDus: { value: 28 }, uCati: { value: this.doku }, uBoy: { value: 0.8 } };
    const ortak = `uniform float uZ, uGuc, uRuz, uDus; uniform vec3 uKam; uniform vec2 uKose; uniform highp sampler2D uCati; float ust(vec2 p){ vec2 q = (p - uKose) / ${(N * KARE).toFixed(1)}; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return -999.; return textureLod(uCati, q, 0.).r; } vec2 sar(vec2 p, float g){ return mod(p - uKam.xz + g, 2. * g) - g + uKam.xz; }`;
    /* damla: göze dönük ince şerit. Uzakta bir pikselden ince olamaz, onun yerine silikleşir; yakında hızından bulanır. */
    const n = MOBIL ? 2600 : ayarlar.sade ? 5000 : 11000, g = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 4).map(() => Math.random()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
    this.cizgi = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: `${ortak} attribute vec4 aR; uniform float uBoy, uPx; varying float vA; varying vec2 v;
      void main(){ float ya = aR.w < .30 ? 1. : 0., G = mix(26., 7.5, ya), hz = .8 + aR.w * .45, d0 = uDus * hz; vec2 w = sar(aR.xz * 2. * G + vec2(uRuz, uRuz * .59) * uZ, G); float y = mod(aR.y * 30. - d0 * uZ - uKam.y + 9., 30.) + uKam.y - 9.; float c = ust(w); if (y < c || aR.x > uGuc * 1.02) { gl_Position = vec4(2., 2., 2., 1.); vA = 0.; return; }
        vec3 p = vec3(w.x, y, w.y), yn = normalize(vec3(-uRuz, d0, -uRuz * .59)); float bo = uBoy * (.75 + aR.w * .5); p += yn * bo * position.y; vec3 gz = cameraPosition - p; float d = length(gz); vec3 yan = normalize(cross(yn, gz)); float pik = d * 1.15 / uPx, kal = max(.0017, pik * .62); p += yan * kal * position.x; v = vec2(position.x, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        vA = min(1., .0017 / kal * 1.7) * mix(.40, .26, ya) * smoothstep(.35, 1.8, d) * (1. - smoothstep(G * .62, G, d)); }`, fragmentShader: 'uniform vec3 uRenk; varying float vA; varying vec2 v; void main(){ float a = vA * (1. - v.x * v.x) * smoothstep(0., .25, v.y) * smoothstep(1., .45, v.y); if (a < .006) discard; gl_FragColor = vec4(uRenk, a); }' }));
    /* uzaktaki yağmur: rüzgârla yürüyen perdeler */
    this.perde = new THREE.Group(); for (const [r, k] of [[34, 1], [62, 0.8]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 46, 40, 1, true).translate(0, 17, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { ...this.u, uR: { value: r }, uK: { value: k } }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uZ, uGuc, uRuz, uDus, uR, uK; uniform vec3 uRenk; varying vec3 vP; float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ float a = atan(vP.z, vP.x) * uR; float eg = uRuz / uDus; vec2 q = vec2(a + vP.y * eg * .7, vP.y + uZ * uDus * .8); float cz = n(q * vec2(9.5, .42)) * .5 + n(q * vec2(21., .9) + 7.) * .5, pr = n(vec2(a * .045 + uZ * .16 * (1. + uRuz * .2), uZ * .07)) * .65 + n(vec2(a * .11 + uZ * .3, 3.)) * .35; float al = smoothstep(.46, .86, cz) * smoothstep(.22, .72, pr) * smoothstep(-6., 2., vP.y) * smoothstep(40., 22., vP.y) * uGuc * uK * .15; if (al < .004) discard; gl_FragColor = vec4(uRenk * .92, al); }` })); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 4; m.name = 'yagmur'; this.perde.add(m); } this.perde.visible = false; sahne.add(this.perde);
    const s = MOBIL || ayarlar.sade ? 400 : 1300, Q = new Float32Array(s * 3).map(() => Math.random()), g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(Q, 3)); this.u.uPx = { value: 900 };
    this.sicrama = new THREE.Points(g2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `${ortak} uniform float uPx; varying float vK; float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
      void main(){ float t = uZ / .34 + position.y, k = fract(t), n = floor(t); vK = k; vec2 r = vec2(h(position.xz + n * .013), h(position.zx + n * .017)); vec2 w = sar(r * 28., 14.); float c = ust(w); if (c < -900. || position.x > uGuc || c > uKam.y + .2 || c < uKam.y - 14.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; } vec4 m = viewMatrix * vec4(w.x, c + .035, w.y, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp((.035 + .075 * k) * uPx / max(.8, -m.z), 0., 16.); }`,
      fragmentShader: 'uniform vec3 uRenk; varying float vK; void main(){ vec2 q = (gl_PointCoord - .5) * vec2(2., 3.6); float r = length(q), a = smoothstep(.62, .82, r) * (1. - smoothstep(.86, 1., r)); vec2 t = gl_PointCoord - vec2(.5, .32); a += (1. - vK) * smoothstep(.16, .02, length(t * vec2(1.6, 1.))) * .8; a *= (1. - vK) * .34; if (a < .02) discard; gl_FragColor = vec4(uRenk, a); }' }));
    for (const o of [this.cizgi, this.sicrama]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 5; o.raycast = () => {}; o.name = 'yagmur'; sahne.add(o); } this.isin = new THREE.Raycaster(); this.isin.layers.enableAll(); this.isin.ray.direction.set(0, -1, 0);
  }
  set gorunur(v) { this.cizgi.visible = this.sicrama.visible = v; this.perde.visible = v && !this.icerde; }
  get gorunur() { return this.cizgi.visible; }
  /** Yıkılan ya da onarılan yapının çevresi yeniden ölçülür. */
  tazele(x, z, r) { const S = this.sakla; if (!S) return; const a = Math.floor((x - r - X0) / KARE), b = Math.ceil((x + r - X0) / KARE), c = Math.floor((z - r - Z0) / KARE), d = Math.ceil((z + r - Z0) / KARE); for (let j = Math.max(0, c); j < Math.min(GZ, d); j++) for (let i = Math.max(0, a); i < Math.min(GX, b); i++) S[j * GX + i] = BOS; this.kx = 1e9; }

  /** Karenin üstündeki en yüksek yüzey. */
  _olc(i, j) { const x = X0 + (i + 0.5) * KARE, z = Z0 + (j + 0.5) * KARE, D = this.D, y = D.arazi.yukseklik(x, z); this.isin.ray.origin.set(x, y + 42, z); this.isin.near = 0; this.isin.far = 41.6; const h = this.isin.intersectObjects(D.isinHedefleri, false)[0]; return h ? Math.max(y, h.point.y) : y; }
  guncelle(dt, kam, guc, ruzgar, renk, px) {
    /* yağmur dindikten sonra da çatı altı kuru, açık yer ıslak bilinsin */ this.gorunur = guc > 0.02; ORTAM.uCatiK.value.w = this.D && (this.gorunur || ORTAM.uIslak.value > 0.02) ? 1 : 0; if (!ORTAM.uCatiK.value.w) return; ORTAM.uCatiT.value = this.doku; const u = this.u; this.z += dt; if (this.z > 900) this.z = 0; u.uZ.value = this.z; u.uKam.value.copy(kam); u.uGuc.value = guc; u.uRuz.value = 1.2 + ruzgar * 6.5; u.uDus.value = 21 + ruzgar * 11; u.uBoy.value = 0.34 + ruzgar * 0.22; this.perde.position.set(kam.x, kam.y - 1.6, kam.z); u.uRenk.value.setHex(renk); u.uPx.value = px;
    const S = this.sakla ??= new Int16Array(GX * GZ).fill(BOS), kx = Math.floor((kam.x - X0) / KARE) - N / 2, kz = Math.floor((kam.z - Z0) / KARE) - N / 2; if (Math.abs(kx - this.kx) > 3 || Math.abs(kz - this.kz) > 3) { this.kx = kx; this.kz = kz; this.i = 0; this.kirli = true; u.uKose.value.set(X0 + kx * KARE, Z0 + kz * KARE); ORTAM.uCatiK.value.set(u.uKose.value.x, u.uKose.value.y, N * KARE, 1); }
    /* ölçüm: kare başına en çok 1 ms */ const t0 = performance.now(); let n = 0; while (this.i < N * N) { const q = this.tarama[this.i++], i = this.kx + q % N, j = this.kz + (q / N | 0); if (i < 0 || j < 0 || i >= GX || j >= GZ || S[j * GX + i] !== BOS) continue; S[j * GX + i] = Math.round(this._olc(i, j) * 100); this.kirli = true; if ((++n & 3) === 0 && performance.now() - t0 > 1) break; }
    if (!this.kirli || (this.bekle = (this.bekle ?? 0) - dt) > 0) return; this.kirli = false; this.bekle = 0.12; const ic = this.icerde = this.D.akustikKapaliMi?.(kam.x, kam.y - 1.2, kam.z), V = this.veri, bos = ic ? 999 : -999; const al = (i, j) => (i < 0 || j < 0 || i >= GX || j >= GZ ? BOS : S[j * GX + i]);
    /* saçak payı: çatının bir kare dışı da kuru sayılır, duvar dibinden içeri damla girmez */
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const i = this.kx + a, j = this.kz + b, m = al(i, j); if (m === BOS) { V[b * N + a] = bos; continue; } let e = m; for (const [p, q] of KOMSU) { const k = al(i + p, j + q); if (k !== BOS && k > e && k - m > 180) e = k; } V[b * N + a] = e / 100; } this.doku.needsUpdate = true;
  }
  yikim() { for (const m of this.perde.children) { m.geometry.dispose(); m.material.dispose(); } this.sahne.remove(this.perde); for (const o of [this.cizgi, this.sicrama]) { this.sahne.remove(o); o.geometry.dispose(); o.material.dispose(); } this.doku.dispose(); }
}
const KOMSU = [[1, 0], [-1, 0], [0, 1], [0, -1]];

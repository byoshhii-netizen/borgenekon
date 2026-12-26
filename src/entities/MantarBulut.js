/* ============================================================
   MantarBulut.js — BÜYÜK PATLAMANIN GÖRÜNTÜSÜ

   Ateş topu, yükselen gövde, açılan şapka, yere yayılan toz
   halkası ve şok dalgası. Hepsi dört ağdır; biçimi gölgelendirici
   zamana göre büker, işlemciye yük bindirmez.
   ============================================================ */
import * as THREE from 'three';

const GUR = /* glsl */`
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p){ return n3(p) * .52 + n3(p * 2.1 + 3.) * .28 + n3(p * 4.3 + 7.) * .20; }`;
const VS = /* glsl */`${GUR}
uniform float uT, uTur; varying float vN, vY; varying vec3 vNr, vW;
void main(){
  vec3 p = position, n = normal; float t = uT, buyu = 1. - exp(-t * .55), yuk = 1. - exp(-t * .17); vec3 q;
  if (uTur < .5) { /* şapka: ateş topundan mantara */
    float ac = smoothstep(.6, 9., t), r = mix(34., 88., yuk) * buyu; vec3 d = normalize(p);
    float al = d.y < 0. ? mix(1., .34, ac) : mix(1., .66, ac); q = d * r; q.y *= al; float yan = length(d.xz); q.y -= ac * (1. - yan) * step(d.y, 0.) * -14.; q.xz *= mix(1., 1.16, ac);
    vec3 kat = d * 3.4 + vec3(0., -t * .22, t * .05); float g = fb(kat) - .5; q += d * g * r * .46; q.y += 18. + 168. * yuk; vN = g + .5; vY = d.y;
  } else if (uTur < 1.5) { /* gövde */
    float u = p.y, H = 18. + 160. * yuk, w = mix(26., 11., smoothstep(0., .35, u)) + 12. * smoothstep(.72, 1., u); w *= buyu * (1. - .18 * yuk); vec3 kat = vec3(p.x * 2.2, u * 5. - t * .5, p.z * 2.2); float g = fb(kat); q = vec3(p.x * w * (.72 + g * .62), u * H, p.z * w * (.72 + g * .62)); vN = g; vY = u * 2. - 1.;
  } else { /* dip tozu */
    float R = 150. * (1. - exp(-t * .28)), h = 26. * (1. - exp(-t * .4)) * (1. - .35 * smoothstep(10., 40., t)); vec3 kat = vec3(normal * 2.6 + vec3(p.x * 2., -t * .15, p.z * 2.)); float g = fb(kat); vec2 yo = normalize(p.xz); float ic = length(p.xz) - 1.; q = vec3(yo.x * (R + ic * h * 1.9 * (.6 + g)), (p.y * 1.5 + .35) * h * (.45 + g), yo.y * (R + ic * h * 1.9 * (.6 + g))); vN = g; vY = p.y * 3.;
  }
  vec4 w = modelMatrix * vec4(q, 1.); vW = w.xyz; vNr = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */`${GUR}
uniform float uT, uTur, uSon; uniform vec3 uGunes, uIsik, uSis; varying float vN, vY; varying vec3 vNr, vW;
void main(){
  vec3 dx = dFdx(vW), dy = dFdy(vW), n = normalize(cross(dx, dy)); float ay = fb(vW * .075 + vec3(0., -uT * .35, 0.)); n = normalize(mix(n, vNr, .72) + (ay - .5) * 1.0);
  float sic = exp(-uT * (uTur < .5 ? .20 : uTur < 1.5 ? .30 : .9)), koyu = smoothstep(.25, .75, vN * .6 + ay * .5);
  vec3 duman = mix(vec3(.16, .12, .095), vec3(.62, .53, .44), koyu); if (uTur > 1.5) duman = mix(vec3(.34, .27, .19), vec3(.72, .61, .46), koyu);
  float is = max(dot(n, uGunes), 0.) * .85 + .30 + .18 * n.y; vec3 c = duman * is * uIsik;
  float a = clamp(sic * 1.7 - koyu * .55 + (uTur < .5 ? -vY * .25 : 0.), 0., 1.); vec3 ates = mix(vec3(1.4, .28, .04), vec3(7., 4.2, 1.7), smoothstep(.3, 1., a)); c = mix(c, ates, smoothstep(.04, .55, a));
  float sis = 1. - exp(-length(vW - cameraPosition) * .00038); c = mix(c, uSis, sis);
  float al = uTur > 1.5 ? smoothstep(-.4, .5, vY) * .9 : 1.; al *= 1. - uSon; if (al * (.72 + ay * .56) < .5) discard; gl_FragColor = vec4(c, 1.);
}`;

export class MantarBulut {
  constructor(sahne) {
    this.kok = new THREE.Group(); this.kok.name = 'mantar'; this.kok.visible = false; this.t = -1; this.u = { uT: { value: 0 }, uSon: { value: 0 }, uGunes: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() }, uIsik: { value: new THREE.Color(1, 1, 1) }, uSis: { value: new THREE.Color(0.7, 0.72, 0.72) } };
    const m = (tur) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...this.u, uTur: { value: tur } }, side: THREE.DoubleSide }), ek = (g, tur) => { const a = new THREE.Mesh(g, m(tur)); a.frustumCulled = false; a.raycast = () => {}; a.userData.birlestirme = false; this.kok.add(a); return a; };
    ek(new THREE.SphereGeometry(1, 56, 38), 0); const s = new THREE.CylinderGeometry(1, 1, 1, 34, 34, true); s.translate(0, 0.5, 0); ek(s, 1); const h = new THREE.TorusGeometry(1, 0.32, 14, 72); h.rotateX(Math.PI / 2); ek(h, 2);
    this.dalga = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 18, 0, 6.2832, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff2dc, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending })); this.dalga.frustumCulled = false; this.dalga.raycast = () => {}; this.kok.add(this.dalga); sahne.add(this.kok);
  }
  baslat(p, o = 1) { this.kok.position.copy(p); this.kok.scale.setScalar(o); this.t = 0; this.kok.visible = true; }
  get etkin() { return this.t >= 0; }
  guncelle(dt, zaman) {
    if (this.t < 0) return; this.t += dt; const u = this.u; u.uT.value = this.t; u.uSon.value = Math.min(1, Math.max(0, (this.t - 70) / 26)); const g = 1 - (zaman?.geceOrani ?? 0) * 0.86; u.uIsik.value.setRGB(g, g * 0.98, g * 0.95); u.uSis.value.setRGB(0.72 * g, 0.75 * g, 0.78 * g); if (zaman?.gunesYonu) u.uGunes.value.copy(zaman.gunesYonu).normalize();
    const d = this.dalga, s = this.t * 105; d.visible = this.t < 4.5; d.scale.set(s, s * 0.8, s); d.material.opacity = 0.24 * Math.max(0, 1 - this.t / 4.5); if (this.t > 97) { this.t = -1; this.kok.visible = false; }
  }
}

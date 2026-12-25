/* ============================================================
   BORGENEKON — gökyüzü
   Saate ve hava durumuna göre değişen gökyüzü: güneş, ay,
   yıldızlar, bulut katmanı ve ufuk pusu.
   Renkleri Zaman sistemi sürer.
   ============================================================ */

import * as THREE from 'three';

const GOK_VERTEX = /* glsl */`
varying vec3 vYon;
void main(){
  vYon = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w;     // hep en arkada
}`;

const GOK_FRAGMENT = /* glsl */`
precision highp float;
varying vec3 vYon;
uniform vec3  uUfukRenk, uTepeRenk, uGunesRenk, uGunesYon, uAyYon, uSisRenk;
uniform float uGunesGuc, uAyGuc, uYildiz, uBulut, uBulutKoyu, uZaman;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gurultu(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
const mat2 DON = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += gurultu(p) * a; p = DON * p * 2.03 + 11.7; a *= 0.5; } return s; }
float fbm3(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++){ s += gurultu(p) * a; p = DON * p * 2.03 + 11.7; a *= 0.5; } return s; }

float yildizlar(vec3 yon){
  vec3 p = yon * 190.0, i = floor(p), f = fract(p) - 0.5; float h = hash3(i);
  if (h < 0.9955) return 0.0;
  return smoothstep(0.34, 0.0, length(f)) * (0.7 + 0.3 * sin(uZaman * (1.5 + h * 12.0) + h * 60.0)) * (0.5 + (h - 0.9955) * 110.0);
}
/* uzak sıradağ: ufuk çizgisinin ardında, katman katman soluklaşır */
float sirt(float a, float s, float t){ float x = a * s + t; return gurultu(vec2(x, t)) * 0.55 + gurultu(vec2(x * 2.7, t + 3.0)) * 0.27 + gurultu(vec2(x * 7.1, t + 7.0)) * 0.12 + gurultu(vec2(x * 19.0, t + 9.0)) * 0.05; }

void main(){
  vec3 yon = normalize(vYon), gy = normalize(uGunesYon);
  float y = max(yon.y, 0.0), gd = max(dot(yon, gy), 0.0);
  /* gök: ufukta açık ve tozlu, yukarıda derin; güneş çevresi ısınır */
  vec3 renk = mix(uUfukRenk, uTepeRenk, 1.0 - exp(-y * 3.4));
  renk = mix(renk, uTepeRenk * 0.72, smoothstep(0.45, 1.0, y) * 0.55);
  float pus = exp(-y * 9.0);
  renk = mix(renk, uSisRenk, pus * 0.75);
  renk += uGunesRenk * uGunesGuc * (pow(gd, 6.0) * 0.10 + pow(gd, 48.0) * 0.20 + pow(gd, 4.0) * pus * 0.30);

  if (uYildiz > 0.001 && yon.y > 0.0) renk += vec3(0.85, 0.9, 1.0) * yildizlar(yon) * uYildiz * smoothstep(0.0, 0.25, yon.y) * (1.0 - uBulut * 0.75);
  if (uAyGuc > 0.001){
    float ad = max(dot(yon, normalize(uAyYon)), 0.0);
    float disk = smoothstep(0.99975, 0.99985, ad);
    renk += vec3(0.86, 0.9, 1.0) * disk * (0.75 + 0.45 * gurultu(yon.xy * 420.0)) * 3.2 * uAyGuc + vec3(0.46, 0.56, 0.78) * pow(ad, 90.0) * 0.30 * uAyGuc + vec3(0.3, 0.38, 0.55) * pow(ad, 10.0) * 0.10 * uAyGuc;
  }
  float gorunur = 1.0;
  if (uBulut > 0.01 && yon.y > 0.01){
    /* alçak küme bulutu: güneşe doğru ikinci örnek hacim verir */
    vec2 uv = yon.xz / (yon.y + 0.085), ruz = vec2(uZaman * 0.0046, uZaman * 0.0021);
    vec2 kay = vec2(gurultu(uv * 0.9 + 3.1), gurultu(uv * 0.9 + 17.7)) * 0.45;
    float n = fbm(uv * 0.62 + ruz + kay);
    float esik = mix(0.60, 0.27, uBulut * 0.55 + uBulutKoyu * 0.45);
    float ortu = smoothstep(esik, esik + 0.17, n);
    float ufk = smoothstep(0.01, 0.17, yon.y);
    if (ortu > 0.002){
      float ng = fbm3((uv + gy.xz / (abs(gy.y) + 0.3) * 0.20) * 0.62 + ruz + kay);
      float kalin = smoothstep(esik, esik + 0.42, n), isik = clamp(0.62 + (n - ng) * 3.4, 0.0, 1.0) * mix(1.0, 0.55, kalin);
      float gn = 0.10 + uGunesGuc;
      vec3 golge = mix(uTepeRenk * 0.75 + uSisRenk * 0.42, vec3(0.15, 0.16, 0.18) * gn, uBulutKoyu);
      vec3 acik = mix(uGunesRenk * (0.62 + pow(gd, 6.0) * 0.8) * gn + uSisRenk * 0.24, vec3(0.42, 0.44, 0.47) * gn, uBulutKoyu * 0.8);
      vec3 br = mix(golge, acik, isik) + uGunesRenk * pow(gd, 22.0) * (1.0 - kalin) * 0.9 * uGunesGuc;
      br = mix(uSisRenk, br, smoothstep(0.02, 0.34, yon.y) * 0.85 + 0.15);
      float a = ortu * ufk * mix(0.86, 0.97, uBulutKoyu);
      renk = mix(renk, br, a); gorunur = 1.0 - a;
    }
    /* yüksek ince tüy bulut */
    float tuy = smoothstep(0.52, 0.86, fbm3(uv * vec2(0.34, 1.25) * DON + ruz * 0.4 + 40.0)) * ufk * gorunur * (1.0 - uBulutKoyu);
    renk = mix(renk, uGunesRenk * (0.25 + uGunesGuc * 0.72) + uSisRenk * 0.12, tuy * 0.34);
  }
  if (uGunesGuc > 0.001) renk += uGunesRenk * (smoothstep(0.99985, 0.99993, gd) * 16.0 + pow(gd, 900.0) * 1.6) * uGunesGuc * gorunur;

  /* sıradağlar */
  if (yon.y < 0.16){
    float a = atan(yon.z, yon.x);
    vec3 sis = uSisRenk + uGunesRenk * pow(gd, 5.0) * 0.30 * uGunesGuc;
    float aydin = 0.55 + 0.45 * dot(normalize(vec3(yon.x, 0.0, yon.z)), -vec3(gy.x, 0.0, gy.z));
    for (int i = 0; i < 3; i++){
      float k = float(i), h = sirt(a, 5.0 + k * 3.2, 4.0 + k * 13.0) * (0.150 - k * 0.030) - 0.006;
      float m = smoothstep(h + 0.0014, h - 0.0014, yon.y);
      float yan = sirt(a + 0.012, 5.0 + k * 3.2, 4.0 + k * 13.0) - sirt(a - 0.012, 5.0 + k * 3.2, 4.0 + k * 13.0);
      vec3 dag = mix(uTepeRenk * 0.30, uSisRenk * 0.42, 0.45) * (0.75 + aydin * 0.35 + yan * 1.3);
      renk = mix(renk, mix(dag, sis, 0.80 - k * 0.15 + (1.0 - clamp(yon.y / max(h, 0.001), 0.0, 1.0)) * 0.12), m);
    }
    /* yüksekten bakınca ufkun altı: uzak toprak pusun içinde erir */
    renk = mix(renk, mix(sis, mix(uTepeRenk * 0.30, uSisRenk * 0.42, 0.6), 0.10 + 0.16 * smoothstep(0.0, -0.22, yon.y)), smoothstep(0.035, -0.015, yon.y));
  }
  gl_FragColor = vec4(max(renk, vec3(0.0)), 1.0);
}`;

export class Gokyuzu {
  constructor(motor) {
    this.motor = motor;

    this.malzeme = new THREE.ShaderMaterial({
      vertexShader: GOK_VERTEX,
      fragmentShader: GOK_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uUfukRenk: { value: new THREE.Color(0xe8a765) },
        uTepeRenk: { value: new THREE.Color(0x1d3f63) },
        uGunesRenk: { value: new THREE.Color(0xffd9a0) },
        uGunesYon: { value: new THREE.Vector3(-0.42, 0.14, 0.9).normalize() },
        uGunesGuc: { value: 1 },
        uAyYon: { value: new THREE.Vector3(0.4, 0.6, -0.7).normalize() },
        uAyGuc: { value: 0 },
        uYildiz: { value: 0 },
        uBulut: { value: 0.7 },
        uBulutKoyu: { value: 0 },
        uZaman: { value: 0 },
        uSisRenk: { value: new THREE.Color(0xc3cfd8) }
      }
    });

    this.nesne = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), this.malzeme);
    this.nesne.scale.setScalar(900);
    this.nesne.frustumCulled = false;
    /* Opak nesnelerden SONRA çizilir: ekranın yalnız gökyüzü görünen
       pikselleri bulut hesabı yapar. Eskiden ilk çiziliyor, üstü
       binayla kapanan piksellerde bile bulut hesaplanıyordu. */
    this.nesne.renderOrder = 1000;
  }

  get u() { return this.malzeme.uniforms; }

  guncelle(dt, zaman, kameraKonumu) {
    this.u.uZaman.value = zaman;
    if (kameraKonumu) this.nesne.position.copy(kameraKonumu);
    const hedefOlcek = Math.max(80, this.motor.kamera.far * 0.88);
    if (Math.abs(this.nesne.scale.x - hedefOlcek) > 1) this.nesne.scale.setScalar(hedefOlcek);
  }

  yikim() {
    this.nesne.geometry.dispose();
    this.malzeme.dispose();
  }
}

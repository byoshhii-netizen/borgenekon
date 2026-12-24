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

uniform vec3  uUfukRenk;
uniform vec3  uTepeRenk;
uniform vec3  uGunesRenk;
uniform vec3  uGunesYon;
uniform float uGunesGuc;
uniform vec3  uAyYon;
uniform float uAyGuc;
uniform float uYildiz;
uniform float uBulut;
uniform float uBulutKoyu;
uniform float uZaman;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }

float gurultu(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  float a = hash(i), b = hash(i+vec2(1.0,0.0));
  float c = hash(i+vec2(0.0,1.0)), d = hash(i+vec2(1.0,1.0));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for(int i=0;i<5;i++){ s += gurultu(p)*a; p = p*2.07 + 13.1; a *= 0.5; }
  return s;
}

/* yıldızlar: yön vektörünü ızgaraya oturtup seyrek parlak nokta */
float yildizlar(vec3 yon){
  vec3 p = yon * 190.0;
  vec3 i = floor(p);
  vec3 f = fract(p) - 0.5;
  float h = hash3(i);
  if (h < 0.9955) return 0.0;
  float d = length(f);
  float parlak = smoothstep(0.34, 0.0, d);
  float tit = 0.7 + 0.3 * sin(uZaman * (1.5 + h * 12.0) + h * 60.0);
  return parlak * tit * (0.5 + (h - 0.9955) * 110.0);
}

void main(){
  vec3 yon = normalize(vYon);
  float y = clamp(yon.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 renk = mix(uUfukRenk, uTepeRenk, pow(y, 0.76));

  if (uYildiz > 0.001 && yon.y > 0.0){
    float s = yildizlar(yon) * uYildiz * smoothstep(0.0, 0.25, yon.y);
    s *= (1.0 - uBulut * 0.75);
    renk += vec3(0.85, 0.9, 1.0) * s;
  }

  if (uAyGuc > 0.001){
    float ad = max(dot(yon, normalize(uAyYon)), 0.0);
    renk += vec3(0.78, 0.84, 1.0) * pow(ad, 2200.0) * 6.0 * uAyGuc;
    renk += vec3(0.46, 0.56, 0.78) * pow(ad, 24.0) * 0.26 * uAyGuc;
  }

  float gd = max(dot(yon, normalize(uGunesYon)), 0.0);
  if (uGunesGuc > 0.001){
    renk += uGunesRenk * pow(gd, 920.0) * 8.0 * uGunesGuc;
    renk += uGunesRenk * pow(gd, 13.0) * 0.46 * uGunesGuc;
    renk += uGunesRenk * pow(gd, 2.4) * 0.10 * uGunesGuc;
  }

  if (uBulut > 0.01 && yon.y > 0.015){
    vec2 uv = yon.xz / max(yon.y, 0.07);
    float b  = fbm(uv * 0.5  + vec2(uZaman * 0.0042, uZaman * 0.0019));
    float b2 = fbm(uv * 1.35 - vec2(uZaman * 0.0085, 0.0));
    float yogun = b * 0.7 + b2 * 0.3;
    float esik = mix(0.60, 0.30, uBulutKoyu);
    float maske = smoothstep(esik, esik + 0.3, yogun);
    maske *= smoothstep(0.015, 0.24, yon.y);
    maske *= uBulut;

    vec3 acikBulut = mix(vec3(0.62,0.63,0.66), vec3(1.0,0.95,0.86), pow(gd, 2.0)) * (0.35 + uGunesGuc * 0.75);
    vec3 koyuBulut = vec3(0.13,0.135,0.15) * (0.45 + uGunesGuc * 0.6);
    vec3 bulutRenk = mix(acikBulut, koyuBulut, uBulutKoyu);
    renk = mix(renk, bulutRenk, clamp(maske, 0.0, 0.95));
  }

  renk = mix(renk, uUfukRenk * 1.1, pow(1.0 - abs(yon.y), 10.0) * 0.5);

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
        uZaman: { value: 0 }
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

/* ============================================================
   BORGENEKON — gökyüzü
   Saate ve hava durumuna göre değişen gökyüzü: güneş, ay,
   yıldızlar, bulut katmanı ve ufuk pusu.
   Renkleri Zaman sistemi sürer.
   ============================================================ */

import * as THREE from 'three';
import { BOS_DOKU, GOK_IZ } from '../core/Ortam.js';
import { GokHarita } from './GokHarita.js';
import { BulutDenizi } from './BulutDenizi.js';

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
uniform float uGunesGuc, uAyGuc, uYildiz, uBulut, uBulutKoyu, uZaman, uGecis, uYuksek;
uniform sampler2D tGokA, tGokB;
${GOK_IZ}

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
  /* gök ve hacimli bulut hazır haritadan gelir (bkz. GokHarita.js); burada yalnız keskin olması gerekenler çizilir */
  vec2 iz = gokIz(vec3(yon.x, max(yon.y, -0.055), yon.z)); vec2 pk = vec2(0.85, 0.35) / float(textureSize(tGokA, 0).x), pq = vec2(-pk.y, pk.x);
  /* dört örnek: ışın yürütmenin noktalanması silinir */
  vec4 gk = mix(texture2D(tGokA, iz + pk) + texture2D(tGokA, iz - pk) + texture2D(tGokA, iz + pq) + texture2D(tGokA, iz - pq), texture2D(tGokB, iz + pk) + texture2D(tGokB, iz - pk) + texture2D(tGokB, iz + pq) + texture2D(tGokB, iz - pq), uGecis) * 0.25;
  vec3 renk = gk.rgb; float gorunur = gk.a, pus = exp(-y * 9.0);

  if (uYildiz > 0.001 && yon.y > 0.0) renk += vec3(0.85, 0.9, 1.0) * yildizlar(yon) * uYildiz * smoothstep(0.0, 0.25, yon.y) * gorunur;
  if (uAyGuc > 0.001){
    float ad = max(dot(yon, normalize(uAyYon)), 0.0);
    float disk = smoothstep(0.99975, 0.99985, ad);
    renk += gorunur * vec3(0.86, 0.9, 1.0) * disk * (0.75 + 0.45 * gurultu(yon.xy * 420.0)) * 3.2 * uAyGuc + vec3(0.46, 0.56, 0.78) * pow(ad, 90.0) * 0.30 * uAyGuc + vec3(0.3, 0.38, 0.55) * pow(ad, 10.0) * 0.10 * uAyGuc;
  }
  if (uGunesGuc > 0.001) renk += uGunesRenk * (smoothstep(0.99984, 0.99993, gd) * 20.0 + pow(gd, 1400.0) * 1.2) * uGunesGuc * gorunur;

  /* sıradağlar */
  if (yon.y < 0.16){
    float a = atan(yon.z, yon.x);
    vec3 sis = uSisRenk + uGunesRenk * pow(gd, 5.0) * 0.30 * uGunesGuc;
    float aydin = 0.55 + 0.45 * dot(normalize(vec3(yon.x, 0.0, yon.z)), -vec3(gy.x, 0.0, gy.z));
    for (int i = 0; i < 3; i++){
      float k = float(i), h = sirt(a, 5.0 + k * 3.2, 4.0 + k * 13.0);
      /* çemberin iki ucu batıda birleşir */
      float w = smoothstep(2.6, 3.14159, abs(a)); if (w > 0.0) h = mix(h, (h + sirt(a - sign(a) * 6.28318, 5.0 + k * 3.2, 4.0 + k * 13.0)) * 0.5, w); h = h * (0.150 - k * 0.030) * (1.0 - uYuksek * 0.72) - 0.006 - uYuksek * 0.030;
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
        uZaman: { value: 0 }, uGecis: { value: 1 }, uYuksek: { value: 0 }, tGokA: { value: BOS_DOKU }, tGokB: { value: BOS_DOKU },
        uSisRenk: { value: new THREE.Color(0xc3cfd8) }
      }
    });

    this.nesne = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), this.malzeme);
    this.nesne.scale.setScalar(900);
    this.nesne.frustumCulled = false;
    /* Opak nesnelerden SONRA çizilir: ekranın yalnız gökyüzü görünen
       pikselleri bulut hesabı yapar. Eskiden ilk çiziliyor, üstü
       binayla kapanan piksellerde bile bulut hesaplanıyordu. */
    this.nesne.renderOrder = 1000; this.harita = new GokHarita(motor, this); this.deniz = new BulutDenizi(motor, this);
  }

  get u() { return this.malzeme.uniforms; }

  guncelle(dt, zaman, kameraKonumu) {
    this.u.uZaman.value = zaman; this.harita.guncelle(dt); if (kameraKonumu) this.deniz.guncelle(dt, kameraKonumu, !!this.motor.ucusta);
    if (kameraKonumu) { const p = this.nesne.position, uzak = p.distanceToSquared(kameraKonumu) > 0.01; p.copy(kameraKonumu); /* ışınlanınca gök geride kalmasın */ if (uzak) this.nesne.traverse((n) => { n.updateMatrix(); n.matrixWorldNeedsUpdate = true; }); }
    const hedefOlcek = Math.max(80, this.motor.kamera.far * 0.88);
    if (Math.abs(this.nesne.scale.x - hedefOlcek) > 1) this.nesne.scale.setScalar(hedefOlcek);
  }

  yikim() {
    this.nesne.geometry.dispose();
    this.malzeme.dispose(); this.harita.yikim(); this.deniz.yikim();
  }
}

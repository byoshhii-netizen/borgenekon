/* ============================================================
   Ortam.js — BÜTÜN YÜZEYLERİN PAYLAŞTIĞI ORTAM

   Islaklık, su birikintisi, HDR gökyüzü, düzlemsel yansıma, çatı
   haritası ve arazi kotu burada tek takım uniform olarak durur;
   duvar, asfalt, toprak, çamur, araç boyası aynı değere bakar.

     ORTAM.uIslak  0 kuru … 1 sırılsıklam: yağmurda dolar, sonra
                   üç dört dakikada kurur
     ORTAM.uBirik  su birikintisi: ıslaklıktan geç başlar, ondan
                   sonra da bir süre durur
   ============================================================ */
import * as THREE from 'three';

const bos = (a = 0) => { const d = new THREE.DataTexture(new Uint8Array([0, 0, 0, a]), 1, 1); d.needsUpdate = true; return d; };
export const BOS_DOKU = bos();
/** Yakınlaştıran kamera (insansız uçak gözü): k görüş oranı, uzaklığa bağlı ayrıntı buna göre seçilir. */
export const GORUS = { k: 1 };
export const ORTAM = {
  uIslak: { value: 0 }, uBirik: { value: 0 }, uOz: { value: 0 }, uYagisG: { value: 0 },
  uGokT: { value: BOS_DOKU }, uGokG: { value: 0 },
  uPlanT: { value: BOS_DOKU }, uPlanM: { value: new THREE.Matrix4() }, uPlanG: { value: 0 },
  uCatiT: { value: BOS_DOKU }, uCatiK: { value: new THREE.Vector4(0, 0, 84, 0) },
  uKotT: { value: BOS_DOKU }, uKotK: { value: new THREE.Vector4(0, 0, 1, 1) },
  uTemas: { value: BOS_DOKU }, uTemasK: { value: new THREE.Vector4(0, 0, 0, 0) },
  uGur: { value: BOS_DOKU }
};

/** Yarım küre haritası (stereografik): ufkun altına da bir pay kalır. */
export const GOK_IZ = /* glsl */`vec2 gokIz( vec3 y ){ return y.xz / ( 1.0 + max( y.y, -0.06 ) ) * 0.47 + 0.5; }`;

/** Göğün, güneşin ve yakın çevrenin yansıması. Çamur, su, ıslak asfalt, boya ortak kullanır.
    gokYansi( r, puruz )             yalnız gökyüzü
    yansit( r, puruz, yer, egrilik ) düzlemsel yansıma varsa önce o, boş kalan yerde gök */
export const GOK_YANSIMA = /* glsl */`
#ifndef BORG_YANSIMA
#define BORG_YANSIMA
uniform sampler2D uGokT, uPlanT; uniform float uGokG, uPlanG; uniform mat4 uPlanM;
${GOK_IZ}
#ifdef USE_FOG
vec3 gokYansi( vec3 r, float puruz ){
  vec3 y = ( vec4( r, 0. ) * viewMatrix ).xyz; float h = max( y.y, 0. );
  vec3 ufuk = mix( fogColor, uAtmos[ 2 ].rgb, .16 ), g = mix( ufuk * 1.10, uAtmos[ 2 ].rgb * 1.12 + fogColor * .16, pow( h, .52 ) );
  if ( uGokG > .5 ) g = textureLod( uGokT, gokIz( normalize( vec3( y.x, max( y.y, .03 + puruz * .06 ), y.z ) ) ), puruz * 6. ).rgb;
  g = mix( g, fogColor * vec3( .30, .29, .25 ), smoothstep( .10 + puruz * .1, .0, y.y ) );            /* ufuktaki tepeler */
  float s = max( dot( y, uAtmos[ 0 ].xyz ), 0. ), kes = mix( 900., 26., puruz ); return g + uAtmos[ 1 ].rgb * ( pow( s, kes ) * mix( 9., 1.6, puruz ) + pow( s, 9. ) * .12 );
}
#else
vec3 gokYansi( vec3 r, float puruz ){ return vec3( .5 ); }
#endif
vec3 yansit( vec3 r, float puruz, vec3 yer, vec2 egri ){
  vec3 g = gokYansi( r, puruz ); if ( uPlanG < .01 ) return g;
  vec4 q = uPlanM * vec4( yer, 1. ); if ( q.w < .01 ) return g; vec2 u = q.xy / q.w + egri * .10, k = smoothstep( vec2( 0. ), vec2( .04 ), u ) * smoothstep( vec2( 1. ), vec2( .96 ), u );
  vec4 t = textureLod( uPlanT, u, 0. ); if ( puruz > .06 ) { float p = puruz * .022; t = ( t * 2. + textureLod( uPlanT, u + vec2( p, p * 2. ) , 0. ) + textureLod( uPlanT, u + vec2( -p, p * 1.3 ) , 0. ) + textureLod( uPlanT, u - vec2( p * .7, p * 2.2 ) , 0. ) + textureLod( uPlanT, u + vec2( p * .6, -p ) , 0. ) ) / 6.; }
  float a = t.a * k.x * k.y * uPlanG; return mix( g, t.rgb / max( t.a, .02 ), a );
}
#endif`;

/** Islak yüzey için ortak bildirimler: çatı altı kuru kalır. */
export const ISLAK_GLSL = /* glsl */`
uniform float uIslak, uBirik, uOz, uYagisG; uniform sampler2D uCatiT, uKotT, uGur; uniform vec4 uCatiK, uKotK, uTemasK; uniform sampler2D uTemas;
/* 0 açık yer … 1 duvarın dibi */
float temas( vec2 p ){ float t = 1. - textureLod( uTemas, ( p - uTemasK.xy ) * uTemasK.zw, 0. ).r; return 1. - t * t * sqrt( t ); }
float on( vec2 p ){ return textureLod( uGur, p * ( 1. / 64. ), 0. ).r; }
/* 1: göğe açık, 0: üstü kapalı */
float acikHava( vec3 p ){ vec2 q = ( p.xz - uCatiK.xy ) / uCatiK.z; if ( uCatiK.w < .5 || q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. ) return 1.; return step( textureLod( uCatiT, q, 0. ).r, p.y + .55 ); }
float araziKot( vec2 p ){ return textureLod( uKotT, ( p - uKotK.xy ) * uKotK.zw, 0. ).r; }
/* birikinti: geniş çukurlar, kıyısı küçük gürültüyle girintili */
float birikinti( vec2 p ){ float a = on( p * .30 + 40. ) * .62 + on( p * .97 + 7. ) * .28 + on( p * 4.3 ) * .10; return smoothstep( .0, .07, a - ( .74 - uBirik * .245 ) ) * smoothstep( .02, .14, uBirik ); }
vec2 suDalga( vec2 p, float guc ){ vec2 w = p * 2.7, e = ( vec2( on( w + uOz * .8 ), on( w.yx + 17. - uOz * .7 ) ) - .5 ) * .022; if ( guc > .02 ) for ( int i = 0; i < 2; i ++ ) { vec2 g = p * ( 3.1 + float( i ) * 1.9 ) + float( i ) * 7.3, c = floor( g ), f = fract( g ) - .5; float t = fract( uOz * 1.4 + on( c * 3.7 ) * 9. ), d = length( f ); e += f / max( d, 1e-3 ) * sin( ( d - t * .5 ) * 60. ) * smoothstep( .07, .0, abs( d - t * .5 ) ) * ( 1. - t ) * .30 * guc; } return e; }`;

/** Kare başına: yağmurda ıslanır, dinince yavaş kurur. */
export function ortamGuncelle(dt, yagmur, zaman, gunes = 1) {
  const O = ORTAM; O.uOz.value = zaman % 900; O.uYagisG.value = Math.min(1, yagmur * 1.4); const h = Math.min(1, yagmur * 1.3);
  if (h > O.uIslak.value) O.uIslak.value = Math.min(h, O.uIslak.value + dt / 22 * (0.4 + yagmur)); else O.uIslak.value = Math.max(h, O.uIslak.value - dt / (260 - 110 * gunes));
  const b = yagmur > 0.05 ? Math.min(1, yagmur * 1.25) : 0; if (b > O.uBirik.value) O.uBirik.value = Math.min(b, O.uBirik.value + dt / 48 * (0.4 + yagmur)); else O.uBirik.value = Math.max(b, O.uBirik.value - dt / (420 - 150 * gunes));
}
/** Hava bir anda değiştiyse (kayıt, uyku) beklenmez. */
export function ortamOturt(yagmur) { ORTAM.uIslak.value = Math.min(1, yagmur * 1.3); ORTAM.uBirik.value = Math.min(1, yagmur * 1.25); }

/* ============================================================
   Hafif.js — PİKSEL BAŞINA MALİYETİ DÜŞÜREN YAMALAR

   Oyunun kasmasının asıl nedeni ekran kartında her piksel için
   yapılan gereksiz ışık hesabıydı: üç yön ışığı, altı nokta
   ışığı, dört projektör ve ortam yansıması; ışık o noktaya hiç
   ulaşmasa bile parlama (GGX) dahil baştan sona hesaplanıyordu.

   Burada three.js'in hazır gölgelendirici parçaları bir kez,
   ilk derlemeden önce hafifletilir:
     1. Noktaya ulaşmayan ışık atlanır.
     2. Toprak, sıva, kumaş gibi mat yüzeyde parlama hesaplanmaz.
     3. Ortam haritası olmayan malzemede dolaylı parlama atlanır.
     4. Gölge kenarı yumuşaktır ve gölgeyi verenden uzaklaştıkça açılır
        (ağacın dibinde keskin, tepesinde dağınık); telefonda 4 örnek.
   Görüntü aynı kalır; iş azalır.
   ============================================================ */

import * as THREE from 'three';
import { ayarlar } from './Settings.js';

/** [güneş yönü, güç] [güneş saçılması] [gök tonu]: Zaman.js yazar. */
export const ATMOS = new Float32Array(12);

let yapildi = false;
export function golgelendiricileriHafiflet() {
  if (yapildi) return; yapildi = true;
  const C = THREE.ShaderChunk;
  const degis = (ad, eski, yeni, hepsi = false) => {
    if (!C[ad].includes(eski)) { console.warn('[hafif] parça bulunamadı:', ad, eski.slice(0, 40)); return; }
    C[ad] = hepsi ? C[ad].split(eski).join(yeni) : C[ad].replace(eski, yeni);
  };

  /* 1 */
  degis('lights_fragment_begin',
    'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    'if ( directLight.visible ) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', true);
  /* 2 */
  degis('lights_physical_pars_fragment',
    'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',
    'if ( material.roughness < 0.80 && dotNL > 0.0 ) reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );');
  /* SADE: parlama hiç hesaplanmaz, kabartma yalnız yakında */
  if (ayarlar.sade) degis('lights_physical_pars_fragment', 'if ( material.roughness < 0.80 && dotNL > 0.0 ) reflectedLight.directSpecular', 'if ( material.roughness < 0.45 && dotNL > 0.0 ) reflectedLight.directSpecular');
  /* 3 */
  degis('lights_physical_pars_fragment',
    'inout ReflectedLight reflectedLight) {\n\t#ifdef USE_CLEARCOAT\n\t\tclearcoatSpecularIndirect',
    'inout ReflectedLight reflectedLight) {\n\t#ifndef USE_ENVMAP\n\t\treturn;\n\t#endif\n\t#ifdef USE_CLEARCOAT\n\t\tclearcoatSpecularIndirect');

  /* 5. Dolgu ışığı ayrı bir yön ışığı değil, gök ışığının yönlü
     payıdır: gölgedeki duvarlar düz durmaz, ek ışık döngüsü yok. */
  degis('lights_pars_begin',
    'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );',
    'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight ) * ( 1.0 + 0.26 * dot( normal, ( viewMatrix * vec4( 0.52, 0.10, -0.85, 0.0 ) ).xyz ) );');

  /* 6. Kabartma dokusu uzakta zaten seçilmiyor: 32 m ötesinde
     okunmaz, yakında yavaşça belirir. */
  degis('normal_fragment_maps', '#elif defined( USE_NORMALMAP_TANGENTSPACE )\n\tvec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;\n\tmapN.xy *= normalScale;\n\tnormal = normalize( tbn * mapN );',
    '#elif defined( USE_NORMALMAP_TANGENTSPACE )\n\tif ( vViewPosition.z < 32.0 ) {\n\tvec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;\n\tmapN.xy *= normalScale * clamp( ( 32.0 - vViewPosition.z ) * 0.1, 0.0, 1.0 );\n\tnormal = normalize( tbn * mapN );\n\t}');

  /* 4 */
  const g = C.shadowmap_pars_fragment;
  const i = g.indexOf('#if defined( SHADOWMAP_TYPE_PCF )', g.indexOf('float getShadow('));
  const j = g.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', i);
  if (i > 0 && j > 0) {
    C.shadowmap_pars_fragment = `#define BORG_GOLGE ${ayarlar.sade ? 9 : 18}\n#define BORG_ARA ${ayarlar.sade ? 6 : 10}\n` + g.slice(0, i) + /* glsl */`#if defined( SHADOWMAP_TYPE_PCF )
			vec2 gb = shadowCoord.xy * shadowMapSize - 0.5, gf = fract( gb ), gt = 1.0 / shadowMapSize;
			vec2 gu = ( floor( gb ) + 0.5 ) * gt;
			shadow = mix(
				mix( texture2DCompare( shadowMap, gu, shadowCoord.z ), texture2DCompare( shadowMap, gu + vec2( gt.x, 0.0 ), shadowCoord.z ), gf.x ),
				mix( texture2DCompare( shadowMap, gu + vec2( 0.0, gt.y ), shadowCoord.z ), texture2DCompare( shadowMap, gu + gt, shadowCoord.z ), gf.x ), gf.y );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			if ( shadowRadius > 1.5 ) {
				/* PCSS: önce engel aranır, uzaklığı kadar yarı gölge açılır; ağacın dibinde keskin, tepesinde dağınık.
				   Örnekler sarmaldır, piksel başına döner. Yüzeyin eğimi hesaba katılır, geniş örnek kendi kendini karartmaz. */
				vec2 gt = 1.0 / shadowMapSize; float gd = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.28318, gs = sin( gd ), gc = cos( gd );
				mat2 gm = mat2( gc, gs, - gs, gc ); vec3 gx = dFdx( shadowCoord.xyz ), gy = dFdy( shadowCoord.xyz ); float gw = gx.x * gy.y - gx.y * gy.x; vec2 ge2 = abs( gw ) < 1e-12 ? vec2( 0.0 ) : clamp( vec2( gy.y * gx.z - gx.y * gy.z, gx.x * gy.z - gy.x * gx.z ) / gw, vec2( - 1.4 ), vec2( 1.4 ) );
				float ge = 0.0, gn = 0.0, ga = shadowRadius * 7.0; { float z = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy ) ); if ( z < shadowCoord.z - 0.0004 ) { ge += shadowCoord.z - z; gn += 1.0; } }
				for ( int gi = 0; gi < BORG_ARA; gi ++ ) { float a = float( gi ) * 2.39996, r = sqrt( ( float( gi ) + 0.5 ) / float( BORG_ARA ) ) * ga; vec2 o = gm * vec2( cos( a ), sin( a ) ) * r * gt; float z = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + o ) ), zr = shadowCoord.z + dot( ge2, o ); if ( z < zr - 0.0009 ) { ge += zr - z; gn += 1.0; } }
				/* tam güneş ya da tam gölge: yumuşatacak kenar yok */ if ( gn < 0.5 ) shadow = 1.0; else if ( gn > float( BORG_ARA ) + 0.5 ) shadow = 0.0; else {
				float gr = clamp( ge / gn * shadowRadius * 205.0, shadowRadius, shadowRadius * 11.0 ); shadow = 0.0;
				for ( int gi = 0; gi < BORG_GOLGE; gi ++ ) { float a = float( gi ) * 2.39996 + 1.1, r = sqrt( ( float( gi ) + 0.5 ) / float( BORG_GOLGE ) ) * gr; vec2 o = gm * vec2( cos( a ), sin( a ) ) * r * gt; shadow += texture2DCompare( shadowMap, shadowCoord.xy + o, shadowCoord.z + dot( ge2, o ) - 0.0003 ); }
				shadow /= float( BORG_GOLGE ); }
			} else {
			vec2 gb = shadowCoord.xy * shadowMapSize, gc = floor( gb ), gf = gb - gc, gt = 1.0 / shadowMapSize;
			vec2 gu = ( gc + 0.5 ) * gt;
			vec3 gx = vec3( 0.5 * ( 1.0 - gf.x ), 0.5, 0.5 * gf.x ), gy = vec3( 0.5 * ( 1.0 - gf.y ), 0.5, 0.5 * gf.y );
			#define GO( a, b ) texture2DCompare( shadowMap, gu + vec2( a, b ) * gt, shadowCoord.z )
			shadow = gy.x * dot( gx, vec3( GO( -1., -1. ), GO( 0., -1. ), GO( 1., -1. ) ) )
				+ gy.y * dot( gx, vec3( GO( -1., 0. ), GO( 0., 0. ), GO( 1., 0. ) ) )
				+ gy.z * dot( gx, vec3( GO( -1., 1. ), GO( 0., 1. ), GO( 1., 1. ) ) );
			}
		` + g.slice(j);
  } else console.warn('[hafif] gölge parçası bulunamadı');

  if (ayarlar.sade) {
    const C2 = C.shadowmap_pars_fragment, k = C2.indexOf('float getShadow(');
    /* uzak halka: tek okuma yeter, 60 m ötede kenar seçilmez */
    C.shadowmap_pars_fragment = '#define BORG_SADE\n' + C2.slice(0, k) + `float uzakGolge( sampler2D m, float sapma, vec4 k ) { vec3 q = k.xyz / k.w; q.z += sapma; if ( q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0 ) return 1.0; float a = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.28318; vec2 o = vec2( cos( a ), sin( a ) ) * 0.0012; return ( texture2DCompare( m, q.xy + o, q.z ) + texture2DCompare( m, q.xy - o, q.z ) + texture2DCompare( m, q.xy + vec2( - o.y, o.x ) * 0.6, q.z ) + texture2DCompare( m, q.xy + vec2( o.y, - o.x ) * 0.6, q.z ) ) * 0.25; }\n\t\t` + C2.slice(k);
  }

  /* 7. İki halkalı güneş gölgesi (bkz. Golge.js): yakın harita
     kenarda yumuşakça geniş haritaya geçer. */
  const lf = C.lights_fragment_begin, yakin = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
  if (lf.includes(yakin)) {
    C.lights_fragment_begin = lf.replace(yakin, /* glsl */`
      #if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
        if ( directLight.visible && receiveShadow ) {
          vec2 gk = abs( vDirectionalShadowCoord[ 0 ].xy - 0.5 ) * 2.0;
          float gy = smoothstep( 0.86, 0.97, max( gk.x, gk.y ) ), gs = 1.0;
          #ifdef BORG_SADE
          gs = gy < 0.5 ? getShadow( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, 1.0, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] ) : uzakGolge( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowBias, vDirectionalShadowCoord[ 1 ] );
          gy = 0.0;
          #else
          if ( gy < 1.0 ) gs = getShadow( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, 1.0, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] );
          if ( gy > 0.0 ) gs = mix( gs, getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1.0, directionalLightShadows[ 1 ].shadowBias, 1.0, vDirectionalShadowCoord[ 1 ] ), gy );
          #endif
          directLight.color *= gs;
        }
      #else
        ${yakin}
      #endif`);
  } else console.warn('[hafif] güneş gölgesi parçası bulunamadı');

  /* 8. HAVA PERSPEKTİFİ. Eski sis tek renkti ve yalnız uzaklığa
     bakıyordu; tepeler boyanmış karton gibi duruyordu. Artık
     güneşe doğru sıcak, tersine soğuk; alçakta yoğun, yüksekte
     incedir. ATMOS dizisi bütün malzemelerce paylaşılır. */
  C.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying vec3 vSisYer;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n\tvSisYer = mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = /* glsl */`#ifdef USE_FOG
    uniform vec3 fogColor; varying vec3 vSisYer; uniform vec4 uAtmos[ 3 ];
    #ifdef FOG_EXP2
      uniform float fogDensity;
    #else
      uniform float fogNear; uniform float fogFar;
    #endif
    vec3 havaPus( vec3 renk ) {
      float u = length( vSisYer ); if ( u < 4.0 ) return renk;
      vec3 y = ( vec4( vSisYer / u, 0.0 ) * viewMatrix ).xyz;
      #ifdef FOG_EXP2
        float yg = fogDensity;
      #else
        float yg = 0.0014;
      #endif
      float incel = exp( - max( 0.0, y.y * u * 0.5 + 2.0 ) * 0.011 );
      float k = 1.0 - exp( - u * yg * incel * 1.05 );
      float g = pow( max( dot( y, uAtmos[ 0 ].xyz ), 0.0 ), 5.0 ) * uAtmos[ 0 ].w;
      vec3 sr = mix( fogColor, uAtmos[ 2 ].rgb, clamp( 0.30 - g * 0.3, 0.0, 1.0 ) );
      /* koyu siluet pusun içinde kesik durmaz: uzaktaki koyu renk zeminden biraz çok karışır */
      const vec3 L = vec3( 0.30, 0.59, 0.11 ); k = min( 1.0, k * ( 1.0 + 0.55 * smoothstep( 25.0, 130.0, u ) * max( 0.0, 1.0 - dot( renk, L ) / ( dot( sr, L ) + 0.001 ) ) ) );
      return mix( renk, sr + uAtmos[ 1 ].rgb * g, k );
    }
  #endif`;
  C.fog_fragment = '#ifdef USE_FOG\n\tgl_FragColor.rgb = havaPus( gl_FragColor.rgb );\n#endif';
  /* 9. TOST: parlama, ortam yansıması, kabartma hiç yok; sis tek işlem. Işık döngüsü durur (fener ve lamba gerekir). */
  if (ayarlar.tost) {
    C.normal_fragment_maps = ''; C.lights_fragment_maps = ''; C.aomap_fragment = '';
    C.lights_physical_pars_fragment = C.lights_physical_pars_fragment.replace(/reflectedLight\.directSpecular \+= irradiance \* BRDF_GGX\( directLight\.direction, geometryViewDir, geometryNormal, material \);/, ';').replace(/if \( material\.roughness < 0\.45 && dotNL > 0\.0 \) ;/, '');
    C.fog_fragment = '#ifdef USE_FOG\n\t{ float u = length( vSisYer ); gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, 1.0 - exp( - u * fogDensity ) ); }\n#endif';
  }
  for (const m of Object.values(THREE.ShaderLib)) if (m.uniforms?.fogColor) m.uniforms.uAtmos = { value: ATMOS };
}

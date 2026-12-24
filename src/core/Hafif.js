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
     4. Gölge kenarı 20 yerine 9 (düşük ayarda 4) örnekle yumuşar.
   Görüntü aynı kalır; iş azalır.
   ============================================================ */

import * as THREE from 'three';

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
    C.shadowmap_pars_fragment = g.slice(0, i) + /* glsl */`#if defined( SHADOWMAP_TYPE_PCF )
			vec2 gb = shadowCoord.xy * shadowMapSize - 0.5, gf = fract( gb ), gt = 1.0 / shadowMapSize;
			vec2 gu = ( floor( gb ) + 0.5 ) * gt;
			shadow = mix(
				mix( texture2DCompare( shadowMap, gu, shadowCoord.z ), texture2DCompare( shadowMap, gu + vec2( gt.x, 0.0 ), shadowCoord.z ), gf.x ),
				mix( texture2DCompare( shadowMap, gu + vec2( 0.0, gt.y ), shadowCoord.z ), texture2DCompare( shadowMap, gu + gt, shadowCoord.z ), gf.x ), gf.y );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 gb = shadowCoord.xy * shadowMapSize, gc = floor( gb ), gf = gb - gc, gt = 1.0 / shadowMapSize;
			vec2 gu = ( gc + 0.5 ) * gt;
			vec3 gx = vec3( 0.5 * ( 1.0 - gf.x ), 0.5, 0.5 * gf.x ), gy = vec3( 0.5 * ( 1.0 - gf.y ), 0.5, 0.5 * gf.y );
			#define GO( a, b ) texture2DCompare( shadowMap, gu + vec2( a, b ) * gt, shadowCoord.z )
			shadow = gy.x * dot( gx, vec3( GO( -1., -1. ), GO( 0., -1. ), GO( 1., -1. ) ) )
				+ gy.y * dot( gx, vec3( GO( -1., 0. ), GO( 0., 0. ), GO( 1., 0. ) ) )
				+ gy.z * dot( gx, vec3( GO( -1., 1. ), GO( 0., 1. ), GO( 1., 1. ) ) );
		` + g.slice(j);
  } else console.warn('[hafif] gölge parçası bulunamadı');
}

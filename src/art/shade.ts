// Правка стандартного материала three, одна на всё приложение: свет и отблески четырёх залпов, небо вместо карты окружения,
// тень и проём мастерской, влага, пятна старения, дымка. Меняется ShaderLib, поэтому действует и на чужие материалы, и на clone().
import * as THREE from 'three';
import { artUniform, mirror, sharedTexture } from './shared';
import { COMMON, HOUSE } from './glsl';

/** Особенности материала; хранятся в defines, переживают clone(). */
export interface Look {
  /** мокнет под дождём, 0..1; лужи и зеркало мостовой — puddle */ wet?: number;
  puddle?: boolean;
  /** пятна и старение в мировых координатах */ grime?: number;
  /** просвечивает (бумага, лист), 0..1 */ thin?: number;
  /** ворс, трава, волосы: светлая кайма против света */ fuzz?: number;
  /** окна домов: яркость у каждого своя */ windows?: boolean;
  /** отклик на залп: глаза кота */ eye?: boolean;
}
const swap = (src: string, a: string, b: string) => {
  if (!src.includes(a)) console.warn('Шейдер three изменился:', a);
  return src.replace(a, () => b);
};
let done = false;
/** level: 0 — отблески только от двух залпов. */
export function patchStandard(noise: THREE.Texture | null, level: number) {
  if (done) return;
  done = true;
  const L = THREE.ShaderLib.physical,
    n = level ? 4 : 2;
  L.uniforms.uArt = artUniform;
  L.uniforms.tNoise = { value: noise ? sharedTexture(noise) : null };
  let s = L.fragmentShader;
  s = swap(s, '#include <lights_pars_begin>', '#include <lights_pars_begin>\nuniform sampler2D tNoise;\n' + COMMON + HOUSE);
  // мировая точка и нормаль, влага, старение — до расчёта света
  s = swap(
    s,
    '#include <normal_fragment_maps>',
    /* glsl */ `#include <normal_fragment_maps>
  vec3 aP = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, aG = ( vec4( nonPerturbedNormal, 0.0 ) * viewMatrix ).xyz;
  /* сторону стены решает нормаль: грань ровно на границе комнаты иначе мерцает (проверка qa/planes.js) */
  vec3 aQ = aP + aG * 0.012; bool aIn = artInside( aQ );
  #ifdef ART_GRIME
  { vec3 q = abs( aG ); vec2 u = ( q.y > max( q.x, q.z ) ? aP.xz : q.x > q.z ? aP.zy + 0.31 : aP.xy + 0.63 );
    vec3 a = texture2D( tNoise, u * 0.137 ).rgb, b = texture2D( tNoise, u * 0.61 + 0.37 ).rgb;
    float k = ( a.r - 0.5 ) * 0.9 + ( b.g - 0.5 ) * 0.45;
    diffuseColor.rgb *= clamp( 1.0 + k * ART_GRIME, 0.3, 1.5 ); roughnessFactor = clamp( roughnessFactor - k * ART_GRIME * 0.22, 0.05, 1.0 ); }
  #endif
  float aPud = 0.0;
  #ifdef ART_WET
  if ( ! aIn && aWET > 0.01 ) {
    float up = smoothstep( 0.15, 0.85, aG.y ), m = texture2D( tNoise, aP.xz * 0.043 ).r * 0.65 + texture2D( tNoise, aP.xz * 0.21 + 0.4 ).g * 0.35;
    float w = aWET * ART_WET * mix( 0.45, 1.0, up );
    #ifdef ART_PUDDLE
      aPud = up * aWET * smoothstep( 0.47, 0.60, m );
      normal = normalize( mix( normal, nonPerturbedNormal, aPud * 0.93 ) );
    #endif
    diffuseColor.rgb *= 1.0 - 0.45 * w; roughnessFactor = mix( roughnessFactor, mix( 0.30, 0.16, m ), w * 0.9 );
    roughnessFactor = mix( roughnessFactor, 0.045, aPud ); metalnessFactor *= 1.0 - aPud;
  }
  #endif`,
  );
  // тень единственного направленного источника нужна и залпам
  const beg = swap(
    THREE.ShaderChunk.lights_fragment_begin,
    'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]',
    'aShadow = ! receiveShadow ? 1.0 : getShadow( directionalShadowMap[ i ]',
  )
    .replace('vDirectionalShadowCoord[ i ] ) : 1.0;', 'vDirectionalShadowCoord[ i ] );\n\t\tdirectLight.color *= aShadow;')
    // дешевле: лампа, которая сюда не достаёт, не считает блик; лампа мастерской (decay 2.1) не светит сквозь стены
    .replace(
      'getPointLightInfo( pointLight, geometryPosition, directLight );',
      `getPointLightInfo( pointLight, geometryPosition, directLight );
		if ( pointLight.decay > 2.05 ? ! ( aIn || aP.z < -2.9 && aP.z > -9.0 && abs( aP.x ) < 6.0 ) : aIn ) directLight.color = vec3( 0.0 );`,
    )
    .replace(
      /^\s*RE_Direct\( directLight,/gm,
      '\t\tif ( max( directLight.color.r, directLight.color.b ) > 0.0008 ) RE_Direct( directLight,',
    );
  s = swap(s, '#include <lights_fragment_begin>', 'float aShadow = 1.0;\n' + beg);
  s = swap(
    s,
    '#include <lights_fragment_maps>',
    /* glsl */ `
  { vec3 N = ( vec4( normal, 0.0 ) * viewMatrix ).xyz, V = normalize( cameraPosition - aP ), R = reflect( -V, N );
    float NV = clamp( dot( N, V ), 1e-3, 1.0 ), rough = material.roughness, al = max( rough * rough, 0.0022 );
    bool porch = artPorch( aQ );
    float up = N.y * 0.5 + 0.5; vec3 skyUp = aZEN * 0.6 + aHOR * 0.4, gnd = aHOR * vec3( 0.20, 0.18, 0.14 ) + aKEY * 0.045;
    vec3 E, S; vec3 skyR = mix( gnd * 0.8, artSky( vec3( R.x, max( R.y, 0.0 ), R.z ) ), smoothstep( -0.12 - rough * 0.8, 0.10 + rough * 0.8, R.y ) );
    if ( aIn ) {
      float w = artWindow( aP, N ), c = artCorner( aP, N ), p = artPortal( aP, R, 0.03 + al * 0.9 ), t = clamp( ( aP.z + 3.0 ) / 6.0, 0.0, 1.0 );
      vec3 out0 = aHOR * 0.62 + aZEN * 0.38;
      E = ( out0 * vec3( 1.25, 1.12, 0.95 ) * 1.4 * w + aROOM * ( 0.75 + 0.35 * up ) + out0 * 0.16 ) * c;
      /* пол у проёма залит светом и подсвечивает потолок и балки */
      S = mix( ( aROOM * 0.30 + out0 * 0.055 ) * mix( 0.6, 1.25, clamp( R.y * 0.5 + 0.5, 0.0, 1.0 ) ) * c, mix( gnd * 0.7, artSky( R ), smoothstep( -0.05, 0.06, R.y ) ), p );
    } else {
      E = 3.1416 * mix( gnd, skyUp, up ); S = skyR * mix( 1.0, 0.45, rough );
      if ( porch ) { float o = clamp( ( -aP.z - 3.0 ) / 1.5, 0.0, 1.0 ); E *= mix( 0.30, 0.62, o ) * mix( 1.0, 0.75, up ); E += aROOM * 0.25; S *= mix( 0.4, 1.0, artPortal( aP, R, 0.2 ) ); }
      vec3 st = aLANT * artStreet( aP, N ); E += st; S += st * 0.05;
    }
    #ifdef ART_THIN
      E += 3.1416 * skyUp * ART_THIN * ( aIn ? 0.25 : 0.35 );
      if ( ! receiveShadow || aIn ) E += aKEY * ART_THIN * 0.5 * clamp( 0.5 - aSUN.y, 0.0, 1.0 );
    #endif
    /* залпы */
    if ( aGPOW > 0.004 ) {
      vec3 g0 = normalize( uArt[ 0 ].xyz - aP ); vec3 fill = vec3( 0.0 );
      float sh = mix( 1.0, aShadow, aGSHADOW );
      for ( int i = 0; i < ${n}; i ++ ) {
        float pw = uArt[ 4 + i ].w; if ( pw < 0.004 ) continue;
        vec3 l = uArt[ i ].xyz - aP; float d = length( l ); l /= d; float a = clamp( uArt[ i ].w / d, 0.02, 0.9 );
        vec3 e = uArt[ 4 + i ].rgb * artAtten( d );
        vec3 ed = mix( e, vec3( dot( e, vec3( 0.34 ) ) ), 0.16 );
        float vis = mix( 1.0, sh, smoothstep( 0.6, 0.95, dot( l, g0 ) ) );
        if ( aIn || porch ) { vis = min( vis, artPortal( aP, l, a ) ); }
        #ifdef ART_FUZZ
          float open = aIn || porch ? artPortal( aP, l, a ) : 1.0;
        #endif
        #ifdef ART_THIN
          vis = max( vis, aP.z < -2.7 || ! aIn ? ART_THIN * 0.7 : 0.0 );
        #endif
        fill += e * ( aIn ? 0.0 : porch ? 0.012 : 0.022 );
        if ( aIn ) fill += e * 0.035 * artWindow( aP, N );
        float nl = dot( N, l ), df = clamp( ( nl + a ) / ( 1.0 + a ), 0.0, 1.0 );
        #ifdef ART_THIN
          df = max( df, clamp( -nl + a, 0.0, 1.0 ) * ART_THIN );
        #endif
        #ifdef ART_FUZZ
          df = mix( df, clamp( nl * 0.55 + 0.45, 0.0, 1.0 ), 0.5 );
          /* контровая кайма: ворс у края светится, хотя сама кромка в собственной тени */
          reflectedLight.directDiffuse += ed * ( ART_FUZZ * 0.42 * pow( 1.0 - NV, 2.6 ) * clamp( 0.4 - 1.05 * dot( V, l ), 0.0, 1.5 ) * open ) * ( diffuseColor.rgb * 0.8 + 0.035 ) / 3.1416;
        #endif
        reflectedLight.directDiffuse += ed * df * vis * 0.36 * BRDF_Lambert( material.diffuseContribution );
        /* мягкий диск: ближайшая к отражённому лучу точка шара огня, пик ослаблен по его угловому размеру */
        vec3 q = dot( l, R ) * R - l; float ql = length( q ); vec3 lp = normalize( l + q * min( 1.0, a / max( ql, 1e-4 ) ) ), h = normalize( V + lp );
        float nh = clamp( dot( N, h ), 0.0, 1.0 ), nlp = clamp( dot( N, lp ), 0.0, 1.0 ), a2 = al * al, an = al / min( 1.0, al + a * 0.5 );
        float D = a2 / ( 3.1416 * pow( nh * nh * ( a2 - 1.0 ) + 1.0, 2.0 ) ) * an * an, k = al * 0.5, G = 0.25 / ( ( NV * ( 1.0 - k ) + k ) * ( nlp * ( 1.0 - k ) + k ) );
        vec3 F = material.specularColorBlended + ( material.specularF90 - material.specularColorBlended ) * pow( 1.0 - clamp( dot( V, h ), 0.0, 1.0 ), 5.0 );
        float sp = D * G * nlp; sp = sp / ( 1.0 + sp * 0.10 ) * 0.5 * vis * ( 1.0 - 0.75 * aPud * aMIRROR );
        reflectedLight.directSpecular += e * sp * F;
      }
      /* луна не гаснет во время залпа: тени уже чужие, поэтому слабо и без них */
      if ( ! aIn ) E += aGSHADOW * vec3( 0.085, 0.115, 0.170 ) * clamp( dot( N, vec3( 0.765, 0.40, -0.505 ) ) * 0.6 + 0.4, 0.0, 1.0 ) * ( porch ? 0.3 : 1.0 );
      E += fill; S += fill * 0.10;
      #ifdef ART_EYE
        totalEmissiveRadiance += diffuseColor.rgb * aGSUM * 1.6 * pow( NV, 2.0 );
      #endif
    }
    #ifdef ART_FUZZ
      E *= 1.0 + ART_FUZZ * 0.5 * pow( 1.0 - NV, 2.0 );
    #endif
    #ifdef ART_PUDDLE
      if ( aMIRROR > 0.5 && ! aIn ) {
        vec4 mc = uMirrorM * vec4( aP.x, aMIRRORY, aP.z, 1.0 ); vec2 mu = mc.xy / mc.w; vec3 off = N - vec3( 0.0, 1.0, 0.0 );
        vec2 ox = ( viewMatrix * vec4( off, 0.0 ) ).xy;
        vec3 mr = textureLod( tMirror, mu + ox * vec2( 0.35, 0.55 ), rough * 7.0 ).rgb * 0.5 + textureLod( tMirror, mu + ox * vec2( 0.3, 0.9 ) + vec2( 0.0, rough * 0.10 ), rough * 8.0 ).rgb * 0.25
          + textureLod( tMirror, mu + ox * vec2( 0.3, 0.2 ) - vec2( 0.0, rough * 0.10 ), rough * 8.0 ).rgb * 0.25;
        S = mix( S, mr, aG.y * mix( 0.85, 1.0, aPud ) );
      }
    #endif
    irradiance += E; radiance += S;
  }`,
  );
  s = swap(
    s,
    '#include <emissivemap_fragment>',
    /* glsl */ `#include <emissivemap_fragment>
  #ifdef ART_WINDOWS
  { vec3 q = floor( aP / vec3( 1.7, 2.6, 1.7 ) + 0.13 ); float h = fract( sin( dot( q, vec3( 12.99, 78.23, 37.72 ) ) ) * 43758.55 );
    totalEmissiveRadiance *= h < 0.24 ? 0.03 : 0.45 + h; }
  #endif`,
  );
  s = swap(s, '#include <fog_fragment>', 'gl_FragColor.rgb = artFog( gl_FragColor.rgb, aP, cameraPosition );');
  s = s.replace(
    '#include <normal_pars_fragment>',
    () => `#include <normal_pars_fragment>
  #ifdef ART_PUDDLE
    uniform sampler2D tMirror; uniform mat4 uMirrorM;
  #endif`,
  );
  L.fragmentShader = s;
}
/** Включить особенности материала; clone() их сохраняет и сообщает о копии (для светящихся). */
export function dress<T extends THREE.MeshStandardMaterial>(m: T, k: Look, onClone?: (m: THREE.MeshStandardMaterial) => void): T {
  const d = (m.defines ??= {}),
    f = (v: number) => v.toFixed(3);
  if (k.wet) d.ART_WET = f(k.wet);
  if (k.puddle) d.ART_PUDDLE = 1;
  if (k.grime) d.ART_GRIME = f(k.grime);
  if (k.thin) d.ART_THIN = f(k.thin);
  if (k.fuzz) d.ART_FUZZ = f(k.fuzz);
  if (k.windows) d.ART_WINDOWS = 1;
  if (k.eye) d.ART_EYE = 1;
  if (k.puddle) {
    m.onBeforeCompile = s => {
      s.uniforms.tMirror = mirror.tex;
      s.uniforms.uMirrorM = mirror.matrix;
    };
    m.customProgramCacheKey = () => 'puddle';
  }
  m.clone = (() => {
    const c = new (m.constructor as new () => T)().copy(m);
    c.defines = { ...m.defines };
    dress(c, k, onClone);
    onClone?.(c);
    return c;
  }) as any;
  return m;
}

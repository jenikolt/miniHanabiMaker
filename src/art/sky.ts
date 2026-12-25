// Небо: день, закат, ночь со звёздами и Млечным Путём, луна, облака, которые подсвечивает залп.
import * as THREE from 'three';
import { COMMON } from './glsl';
import { artUniform } from './shared';
export function createSky(noise: THREE.Texture | null, level: number) {
  const m = new THREE.ShaderMaterial({
    name: 'sky',
    side: THREE.BackSide,
    depthWrite: false,
    defines: { LEVEL: level },
    uniforms: { uArt: artUniform, tNoise: { value: noise } },
    vertexShader: /* glsl */ `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
varying vec3 vD; uniform sampler2D tNoise;
${COMMON}
float hash( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
const vec3 MOON = vec3( 0.765, 0.40, -0.505 );
/* звёзды: ячейки на гранях куба, в каждой не больше одной */
vec3 stars( vec3 d, float n, float cut, float tw ) {
  vec3 a = abs( d ); float m = max( a.x, max( a.y, a.z ) ); vec3 q = d / m; vec2 u = m == a.x ? q.yz : m == a.y ? q.xz : q.xy; float face = m == a.x ? sign( d.x ) : m == a.y ? 3.0 * sign( d.y ) : 5.0 * sign( d.z );
  vec2 g = u * n, c = floor( g ); vec3 id = vec3( c, face ); float h = hash( id );
  if ( h < cut ) return vec3( 0.0 );
  vec2 o = vec2( hash( id + 7.1 ), hash( id + 13.7 ) ) * 0.7 + 0.15; float r = length( g - c - o ), b = pow( hash( id + 3.3 ), 14.0 ), w = length( fwidth( d ) ) * n * 0.8;
  float s = max( w * 0.62, 0.03 ); float t = 1.0 + tw * sin( aTIME * ( 2.0 + 5.0 * h ) + h * 90.0 );
  return mix( vec3( 1.0, 0.80, 0.62 ), vec3( 0.72, 0.83, 1.0 ), hash( id + 21.0 ) ) * ( 0.035 + 1.4 * b ) * exp( -r * r / ( s * s ) ) * t;
}
void main() {
  vec3 d = normalize( vD ), c = artSky( d ); float up = d.y;
  float sd = dot( d, aSUN ), day = 1.0 - smoothstep( 0.1, 0.6, aNIGHT );
  /* солнце и его ореол */
  float sun = aSUNUP * step( 0.0, up + 0.02 );
  c += aSIDE * ( pow( max( sd, 0.0 ), 90.0 ) * 1.6 + pow( max( sd, 0.0 ), 9.0 ) * 0.30 ) * sun;
  c += aSUNUP * vec3( 1.0, 0.72, 0.42 ) * smoothstep( 0.99988, 0.99994, sd ) * 22.0;
  /* ночь */
  float nt = smoothstep( 0.62, 1.0, aNIGHT );
  if ( nt > 0.0 && up > -0.01 ) {
    float ext = nt * smoothstep( 0.02, 0.34, up );
    vec3 mn = normalize( vec3( 0.62, 0.34, 0.55 ) ); float b = dot( d, mn );
    vec3 e1 = normalize( cross( mn, vec3( 0.0, 1.0, 0.0 ) ) ); vec2 mu = vec2( atan( dot( d, e1 ), dot( d, cross( mn, e1 ) ) ), b );
    float n1 = texture2D( tNoise, mu * 0.32 ).r, n2 = texture2D( tNoise, mu * 1.1 + 0.3 ).g;
    float band = exp( -b * b * 20.0 ), rift = smoothstep( 0.42, 0.62, n1 * 0.6 + n2 * 0.4 + exp( -b * b * 240.0 ) * 0.14 );
    c += vec3( 0.55, 0.62, 0.85 ) * band * ( 0.25 + 0.9 * n1 * n1 ) * ( 1.0 - 0.75 * rift ) * 0.020 * ext;
    c += ( stars( d, 34.0, 0.84, 0.35 ) * 1.6 + stars( d.yzx, 95.0, 0.86 - band * 0.34, 0.25 ) * 0.36 ) * ext;
    /* луна в три четверти */
    float md = acos( clamp( dot( d, MOON / length( MOON ) ), -1.0, 1.0 ) ); vec3 mo = MOON / length( MOON ), mx = normalize( cross( mo, vec3( 0.0, 1.0, 0.0 ) ) );
    vec2 q = vec2( dot( d, mx ), dot( d, cross( mx, mo ) ) ) / 0.0125; float r2 = dot( q, q );
    if ( r2 < 1.3 ) { vec3 nn = vec3( q, sqrt( max( 1.0 - r2, 0.0 ) ) ); float lit = smoothstep( -0.05, 0.35, dot( nn, normalize( vec3( -0.75, 0.25, 0.42 ) ) ) );
      c = mix( c, vec3( 1.0, 0.95, 0.84 ) * ( 0.02 + lit * ( 0.75 + 0.5 * texture2D( tNoise, q * 0.16 + 0.2 ).r ) ) * 1.7, smoothstep( 1.06, 0.94, r2 ) * nt ); }
    c += vec3( 0.40, 0.50, 0.72 ) * ( exp( -md * 18.0 ) * 0.055 + exp( -md * 3.5 ) * 0.010 ) * nt;
  }
  /* облака: два слоя шума на высокой плоскости */
  if ( up > 0.004 ) {
    vec2 p = d.xz / ( up + 0.10 ) * 0.16 + vec2( aTIME * 0.0011, aTIME * 0.0004 );
    p *= mix( 1.0, 0.55, smoothstep( 0.5, 1.0, aNIGHT ) );
    float n = texture2D( tNoise, p * 0.55 ).r * 0.62 + texture2D( tNoise, p * 1.9 + 0.2 ).g * 0.26 + texture2D( tNoise, p * 5.3 - 0.1 ).g * 0.12;
    float thr = mix( 0.52, 0.60, aNIGHT ), a = smoothstep( thr, thr + 0.17, n );
    float edge = smoothstep( thr, thr + 0.05, n ) * smoothstep( thr + 0.22, thr + 0.02, n );
    vec2 to = normalize( aSUN.xz ) * 0.05; float n2 = texture2D( tNoise, ( p + to ) * 0.55 ).r * 0.62 + texture2D( tNoise, ( p + to ) * 1.9 + 0.2 ).g * 0.38, sh = clamp( 0.55 + ( n - n2 ) * 3.2, 0.0, 1.0 );
    float s1 = pow( 0.5 + 0.5 * sd, 3.0 ); vec3 cl = mix( aZEN * 0.7 + aHOR * 0.35, aHOR * 1.1 + aSIDE * ( 0.35 + 0.65 * s1 ) + vec3( 0.25 ) * day * day, sh ) + aSIDE * edge * 0.6;
    cl = mix( cl, vec3( 0.0085, 0.0095, 0.0145 ), smoothstep( 0.7, 1.0, aNIGHT ) );
    vec3 gl = vec3( 0.0 ); if ( aGPOW > 0.004 ) gl = artHalo( cameraPosition, d, 0.85 );
    cl += gl * ( 0.015 + 0.085 * a * a );
    c = mix( c, cl, a * smoothstep( 0.0, 0.10, up ) * mix( 0.85, 0.6, aNIGHT ) );
    c += gl * 0.008;
  }
  if ( aGPOW > 0.004 && up <= 0.004 ) c += artHalo( cameraPosition, d, 0.85 ) * 0.008;
  /* зарево города у горизонта */
  c += vec3( 0.024, 0.016, 0.012 ) * exp( -abs( up ) * 14.0 ) * nt;
  gl_FragColor = vec4( max( c, 0.0 ), 1.0 );
}`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m);
  sky.name = 'sky';
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  sky.userData.dynamic = true;
  return sky;
}

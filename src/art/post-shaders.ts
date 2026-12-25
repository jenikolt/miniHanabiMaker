// Шейдеры постобработки.
const DEPTH = /* glsl */ `
#define T0( s, u ) textureLod( s, u, 0.0 )
uniform float uNear, uFar;
float lin( float z ) { return uNear * uFar / ( uFar - z * ( uFar - uNear ) ); }
float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }`;
export const FS_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';

/** Контактное затенение: спираль из 10 проб, нормаль из глубины. */
export const AO_FRAG = /* glsl */ `
varying vec2 vUv; uniform highp sampler2D tDepth; uniform vec2 uPx; uniform vec4 uProj;
${DEPTH}
vec3 at( vec2 u ) { float z = lin( T0( tDepth, u ).r ); return vec3( ( ( u * 2.0 - 1.0 ) * uProj.xy + uProj.zw ) * z, -z ); }
void main() {
  vec3 p = at( vUv ); if ( p.z < -45.0 ) { gl_FragColor = vec4( 1.0 ); return; }
  vec3 r = at( vUv + vec2( uPx.x, 0.0 ) ) - p, l = p - at( vUv - vec2( uPx.x, 0.0 ) ), u = at( vUv + vec2( 0.0, uPx.y ) ) - p, d = p - at( vUv - vec2( 0.0, uPx.y ) );
  vec3 n = normalize( cross( abs( r.z ) < abs( l.z ) ? r : l, abs( u.z ) < abs( d.z ) ? u : d ) );
  float R = mix( 0.16, 0.9, smoothstep( 1.0, 20.0, -p.z ) ), sr = min( R / -p.z / uProj.y * 0.5, 0.20 ), a0 = ign( gl_FragCoord.xy ) * 6.2832, o = 0.0; vec2 asp = vec2( uPx.x / uPx.y, 1.0 );
  for ( int i = 0; i < 10; i ++ ) {
    float k = ( float( i ) + 0.5 ) / 10.0, a = a0 + float( i ) * 2.4; vec3 v = at( vUv + vec2( cos( a ), sin( a ) ) * k * sr * asp ) - p; float vv = dot( v, v );
    o += max( dot( v, n ) - R * 0.02 + p.z * 0.0012, 0.0 ) * R / ( vv + 0.012 * R * R ) * smoothstep( R * R * 2.2, 0.0, vv );
  }
  gl_FragColor = vec4( vec3( mix( pow( clamp( 1.0 - o * 0.155, 0.0, 1.0 ), 1.3 ), 1.0, smoothstep( 25.0, 45.0, -p.z ) ) ), 1.0 );
}`;

/** Размытие 4×4 (период рисунка шума) с учётом глубины. */
export const BLUR_FRAG = /* glsl */ `
varying vec2 vUv; uniform sampler2D tMap; uniform highp sampler2D tDepth; uniform vec2 uPx;
${DEPTH}
void main() {
  float z = lin( T0( tDepth, vUv ).r ), w = 0.0, s = 0.0;
  for ( int y = -2; y <= 1; y ++ ) for ( int x = -2; x <= 1; x ++ ) {
    vec2 u = vUv + ( vec2( float( x ), float( y ) ) + 0.5 ) * uPx; float d = lin( T0( tDepth, u ).r ), k = exp( -abs( d - z ) / ( 0.02 + z * 0.04 ) );
    s += T0( tMap, u ).r * k; w += k;
  }
  gl_FragColor = vec4( vec3( s / max( w, 1e-4 ) ), 1.0 );
}`;

/** Уменьшение вдвое 13 пробами; на первом шаге отбирается яркое и гасится мерцание точек. */
export const DOWN_FRAG = /* glsl */ `
#define T0( s, u ) textureLod( s, u, 0.0 )
varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uFirst, uCut;
vec3 g( float x, float y ) { vec3 c = max( min( T0( tMap, vUv + vec2( x, y ) * uPx ).rgb, vec3( 60.0 ) ), 0.0 ); return uFirst > 0.5 ? c / ( 1.0 + max( c.r, max( c.g, c.b ) ) * 0.12 ) : c; }
void main() {
  vec3 c = g( 0., 0. ) * 0.125 + ( g( -2., -2. ) + g( 2., -2. ) + g( -2., 2. ) + g( 2., 2. ) ) * 0.03125 + ( g( 0., -2. ) + g( 0., 2. ) + g( -2., 0. ) + g( 2., 0. ) ) * 0.0625 + ( g( -1., -1. ) + g( 1., -1. ) + g( -1., 1. ) + g( 1., 1. ) ) * 0.125;
  if ( uFirst > 0.5 ) { float l = max( c.r, max( c.g, c.b ) ); c *= smoothstep( uCut * 0.3, uCut * 1.6, l ); }
  gl_FragColor = vec4( c, 1.0 );
}`;
export const UP_FRAG = /* glsl */ `
#define T0( s, u ) textureLod( s, u, 0.0 )
varying vec2 vUv; uniform sampler2D tMap, tAdd; uniform vec2 uPx;
vec3 g( float x, float y ) { return T0( tMap, vUv + vec2( x, y ) * uPx ).rgb; }
void main() {
  vec3 c = g( 0., 0. ) * 0.25 + ( g( -1., 0. ) + g( 1., 0. ) + g( 0., -1. ) + g( 0., 1. ) ) * 0.125 + ( g( -1., -1. ) + g( 1., -1. ) + g( -1., 1. ) + g( 1., 1. ) ) * 0.0625;
  gl_FragColor = vec4( T0( tAdd, vUv ).rgb * 0.5 + c * 0.8, 1.0 );
}`;

/** Плёнка: сжатие по самому яркому каналу сохраняет цвет огня; белеет только раскалённая середина. */
export const FINAL_FRAG = /* glsl */ `
#define T0( s, u ) textureLod( s, u, 0.0 )
varying vec2 vUv; uniform sampler2D tMain, tAo, tBloom; uniform vec2 uRes; uniform float uTime, uExpo, uNight, uAspect;
float hash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float film( float x ) { return x * ( 2.35 * x + 0.10 ) / ( x * ( 2.30 * x + 0.72 ) + 0.115 ); }
void main() {
  vec2 c = vUv - 0.5; vec3 x = max( T0( tMain, vUv ).rgb, 0.0 );
  #if LEVEL > 1
    float ao = T0( tAo, vUv ).r, l0 = max( x.r, max( x.g, x.b ) ); x *= mix( ao, 1.0, smoothstep( 0.6, 2.2, l0 ) );
  #endif
  x += T0( tBloom, vUv ).rgb * mix( 0.045, 0.10, uNight );
  vec2 cc = c * vec2( min( uAspect, 1.7 ), 1.0 ); x *= uExpo * mix( 1.0, 0.62, smoothstep( 0.12, 0.95, dot( cc, cc ) ) );
  float m = max( x.r, max( x.g, x.b ) ) + 1e-5; vec3 h = x / m;
  /* канал за каналом — мягче в полутонах; по максимуму — чище в огне */
  vec3 chan = vec3( film( x.r ), film( x.g ), film( x.b ) ), hue = h * film( m );
  hue = mix( hue, vec3( film( m ) ), smoothstep( 5.0, 60.0, m ) * 0.55 );
  x = mix( chan, hue, smoothstep( 0.12, 0.9, m ) * mix( 0.45, 0.85, uNight ) );
  float l = dot( x, vec3( 0.2126, 0.7152, 0.0722 ) );
  x = mix( vec3( l ), x, 1.06 );
  /* день — тёплая плёнка, ночь — синева в тенях */
  x += mix( vec3( 0.010, 0.004, -0.006 ), vec3( -0.0012, 0.0, 0.0022 ), uNight ) * l * ( 1.0 - l ) * 2.0; x = clamp( x, 0.0, 1.0 );
  x = mix( 12.92 * x, 1.055 * pow( max( x, vec3( 0.0031308 ) ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, x ) );
  /* зерно и дизеринг: чёрное небо без полос */
  vec2 p = gl_FragCoord.xy; float t = floor( uTime * 24.0 ) * 7.13;
  vec3 g = vec3( hash( p + t ) + hash( p * 1.31 - t ), hash( p + 91.7 + t ) + hash( p * 1.31 + 17.0 - t ), hash( p + 33.1 + t ) + hash( p * 1.31 + 55.0 - t ) ) - 1.0;
  x += g / 255.0 + dot( g, vec3( 0.333 ) ) * 0.007 * ( 1.0 - 0.6 * l );
  gl_FragColor = vec4( x, 1.0 );
}`;

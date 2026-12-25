// Общие функции шейдеров: цвет неба по направлению, видимость неба из комнаты, дымка, свет залпов.
import { ENGAWA, OPENING, ROOM, STREET } from '../core/layout';
import { A } from './shared';
const f = (n: number) => n.toFixed(3);
export const COMMON = /* glsl */ `
uniform vec4 uArt[ 18 ];
#define aZEN uArt[${A.ZEN}].rgb
#define aNIGHT uArt[${A.ZEN}].w
#define aHOR uArt[${A.HOR}].rgb
#define aWET uArt[${A.HOR}].w
#define aSIDE uArt[${A.SIDE}].rgb
#define aSUN uArt[${A.SUN}].xyz
#define aSUNUP uArt[${A.SUN}].w
#define aKEY uArt[${A.KEY}].rgb
#define aGSHADOW uArt[${A.KEY}].w
#define aTIME uArt[${A.FLAG}].x
#define aWIND uArt[${A.FLAG}].y
#define aMIRROR uArt[${A.FLAG}].z
#define aMIRRORY uArt[${A.FLAG}].w
#define aLANT uArt[${A.LANT}].rgb
#define aROOM uArt[${A.ROOM}].rgb
#define aGSUM uArt[${A.GLOWSUM}].rgb
#define aGPOW uArt[${A.GLOWSUM}].w
#define aFOG uArt[${A.FOG}].x
/* Гладкий цвет неба без облаков и звёзд: для отражений и дымки */
vec3 artSky( vec3 d ) {
  float h = max( d.y, 0.0 );
  vec3 c = mix( aZEN, aHOR, exp( -h * 4.2 ) );
  float s = 0.5 + 0.5 * dot( normalize( d.xz + 1e-5 ), normalize( aSUN.xz + 1e-5 ) );
  return c + aSIDE * s * s * s * s * exp( -h * 4.6 );
}
/* Освещённость от залпа i в точке p (сила уже учтена) */
float artAtten( float d ) { return 17.0 / ( 1.0 + d * d / 8100.0 ); }
/* Ореол залпов в дымном воздухе по направлению d из точки p */
vec3 artHalo( vec3 p, vec3 d, float k ) {
  vec3 c = vec3( 0.0 );
  for ( int i = 0; i < 4; i ++ ) { if ( uArt[ 4 + i ].w > 0.004 ) {
    vec3 l = uArt[ i ].xyz - p; float r = length( l ), a = acos( clamp( dot( l / r, d ), -1.0, 1.0 ) ), s = max( uArt[ i ].w / r, 0.05 );
    c += uArt[ 4 + i ].rgb * exp( -a / ( s * k ) ) * min( 1.0, 260.0 / r );
  } }
  return c;
}
vec3 artFog( vec3 c, vec3 p, vec3 cam ) {
  vec3 v = p - cam; float d = length( v ); vec3 dir = v / max( d, 1e-3 );
  float k = 1.0 - exp( -max( d - 25.0, 0.0 ) * aFOG );
  vec3 h = artSky( vec3( dir.x, max( dir.y, 0.0 ) * 0.5 + 0.02, dir.z ) );
  if ( aGPOW > 0.004 ) h += artHalo( cam, dir, 0.9 ) * 0.022;
  return mix( c, h, k );
}`;
export const HOUSE = /* glsl */ `
bool artInside( vec3 p ) { return p.x > ${f(ROOM.x0 - 0.03)} && p.x < ${f(ROOM.x1 + 0.03)} && p.z > ${f(ROOM.z0 - 0.04)} && p.z < ${f(ROOM.z1 + 0.03)} && p.y > -0.5 && p.y < ${f(ROOM.ridge + 0.1)}; }
bool artPorch( vec3 p ) { return p.z < ${f(ROOM.z0 - 0.04)} && p.z > -4.55 && p.x > ${f(ENGAWA.x0)} && p.x < ${f(ENGAWA.x1)} && p.y > -0.5 && p.y < 3.0; }
/* Доля луча, проходящая через проём и под навесом веранды; soft — угловая ширина источника */
float artPortal( vec3 p, vec3 d, float soft ) {
  float z = min( d.z, -1e-3 ), v = 1.0;
  if ( p.z > ${f(OPENING.z)} ) {
    float t = ( ${f(OPENING.z)} - p.z ) / z, w = soft * t + 0.015; vec2 h = p.xy + d.xy * t;
    vec4 e = clamp( vec4( h.x - ${f(OPENING.x0)}, ${f(OPENING.x1)} - h.x, h.y - ${f(OPENING.y0)}, ${f(OPENING.y1)} - h.y ) / w * 0.5 + 0.5, 0.0, 1.0 );
    v = e.x * e.y * e.z * e.w;
  }
  float t2 = ( -4.6 - p.z ) / z; v *= clamp( ( 2.7 - p.y - d.y * t2 ) / ( soft * t2 + 0.02 ) * 0.5 + 0.5, 0.0, 1.0 );
  return d.z < 0.0 ? v : 0.0;
}
/* Проём как большое светящееся окно: доля его света в точке p с нормалью n */
float artWindow( vec3 p, vec3 n ) {
  vec3 l = vec3( clamp( p.x, ${f(OPENING.x0 + 0.6)}, ${f(OPENING.x1 - 0.6)} ), 1.25, ${f(OPENING.z - 0.05)} ) - p; float r2 = dot( l, l ), r = sqrt( r2 );
  float a = max( ( p.z - ${f(OPENING.z - 0.35)} ) / r, 0.0 ), b = clamp( dot( n, l ) / r * 0.72 + 0.28, 0.0, 1.0 );
  return 9.5 * a * b / ( r2 + 3.2 );
}
/* Мягкое затенение у стен, потолка и пола */
float artCorner( vec3 p, vec3 n ) {
  vec3 lo = vec3( ${f(ROOM.x0)}, p.x < ${f(ROOM.domaX)} ? -0.3 : 0.0, ${f(ROOM.z0)} ), hi = vec3( ${f(ROOM.x1)}, ${f(ROOM.ridge)} - abs( p.z ) * 0.42, ${f(ROOM.z1)} );
  vec3 a = max( p - lo, 0.0 ), b = max( hi - p, 0.0 ), s = 1.0 - abs( n );
  vec3 o = 1.0 - 0.5 * s * ( exp( -a * 3.4 ) + exp( -b * 3.4 ) );
  return o.x * o.y * o.z * mix( 1.0, 0.55, smoothstep( 2.3, 3.8, p.y ) );
}
/* Ряд фонарей вдоль набережной как светящаяся линия */
float artStreet( vec3 p, vec3 n ) {
  vec2 l = vec2( 1.5, -9.2 ) - p.yz + vec2( ${f(STREET.y)}, 0.0 ); float r2 = dot( l, l ); l /= sqrt( r2 + 0.01 );
  float along = smoothstep( ${f(STREET.x0 - 6)}, ${f(STREET.x0 + 8)}, p.x ) * smoothstep( ${f(STREET.x1 + 7)}, ${f(STREET.x1 - 6)}, p.x );
  return along * clamp( dot( n.yz, l ) * 0.6 + 0.4, 0.0, 1.0 ) / ( 1.0 + r2 * 0.16 );
}`;

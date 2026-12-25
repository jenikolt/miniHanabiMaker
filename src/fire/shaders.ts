// Шейдеры огня. Положение звезды — формула от времени: сопротивление воздуха, тяжесть, ветер. Процессор движет только uT.
import { PAL } from './palette';
/** Атрибуты звезды (6×vec4):
 * a0 начало xyz, время рождения | a1 полный разлёт xyz, сопротивление k | a2 жизнь, длина следа (с), скорость падения, радиус головы (м)
 * a3 цвета c1 c2 c3, зерно | a4 смена t1, t2, мерцание, яркость головы | a5 яркость следа, ширина следа (м), доля золота в следе, приглушение у центра */
export const starVert = /* glsl */ `
attribute vec4 a0, a1, a2, a3, a4, a5;
uniform float uT, uEnd, uLoop, uFloor, uSpark;
uniform vec3 uWind, uPal[${PAL}];
uniform vec2 uRes, uSwirl;
varying vec3 vCol;
varying vec4 vA; // поперёк, вдоль (клетки искр), возраст 0..1, 1 — голова
varying vec3 vB; // полуширина в пикселях, зерно, вторая координата головы
vec3 path(float t) {
  float e = 1. - exp(-a1.w * t), f = t - e / a1.w;
  vec3 p = a0.xyz + a1.xyz * e + uWind * f;
  p.y -= a2.z * f;
  if (uSwirl.x > 0.) { float w = t * uSwirl.y; p += uSwirl.x * min(1., t * 3.) * vec3(cos(w), 0., sin(w)); }
  return p;
}
vec3 tint(float te) {
  vec3 c = uPal[int(a3.x + .5)];
  float k1 = smoothstep(a4.x - .07, a4.x + .07, te), k2 = smoothstep(a4.y - .07, a4.y + .07, te);
  c = mix(mix(c, uPal[int(a3.y + .5)], k1), uPal[int(a3.z + .5)], k2);
  return c * (1. - 1.6 * k1 * (1. - k1) - 1.6 * k2 * (1. - k2)) * (1. + .5 * (k1 - smoothstep(a4.x + .07, a4.x + .5, te)));
}
void main() {
  vCol = vec3(0.); vA = vec4(0.); vB = vec3(1.);
  gl_Position = vec4(0., 0., 2., 1.); // за отсечением
  float t = uT - a0.w, seed = a3.w, life = a2.x, L = a2.y;
  if (t < 0.) return;
  if (uLoop > 0.) {
    float c = floor(t / uLoop);
    t -= c * uLoop;
    if (uT - t > uEnd) return;
    seed = fract(seed + c * .618);
  }
  if (t > life + L) return;
  mat4 pv = projectionMatrix * modelViewMatrix;
  float toPx = projectionMatrix[1][1] * uRes.y * .5;
  if (position.z > .5) {
    if (t > life) return;
    vec3 p = path(t);
    p.y = max(p.y, uFloor);
    vec4 c = pv * vec4(p, 1.);
    if (c.w < .3) return;
    float fresh = mix(.72 + .95 * exp(-t * 1.35), 1., min(1., a5.z * 2.5)), // чистая звезда вначале крупнее, потом сжимается
      real = a2.w * fresh * toPx / c.w, px = clamp(real, 1., uRes.y * .011), q = px * 3.4,
      out1 = 1. - smoothstep(life - min(.22, life * .3), life, t),
      on = mix(1., smoothstep(.08, .55, 1. - exp(-a1.w * t)), min(1., a5.w * 2.)) * out1,
      ph = fract(t * (5. + 5. * fract(seed * 7.3)) + seed * 13.),
      strobe = smoothstep(0., .06, ph) * (1. - smoothstep(.16, .34, ph)) * 3.4 + .05;
    on *= mix(1., strobe, a4.z * smoothstep(.35, .8, t));
    on *= 1. + .22 * sin(t * (31. + 23. * seed) + seed * 40.);
    vCol = mix(uPal[10] * .5, tint(t), smoothstep(0., .35, out1)) * a4.w * fresh * on * clamp(real / px, .3, 1.3);
    vA = vec4(position.x * 3.4, 0., 0., 1.);
    vB = vec3(px, seed, position.y * 3.4);
    c.xy += position.xy * q * 2. / uRes * c.w;
    gl_Position = c;
    return;
  }
  float hi = min(t, life), lo = max(0., t - L);
  if (hi <= lo || a5.x <= 0.) return;
  float te = mix(hi, lo, pow(position.x, 1.35)), age = t - te, d = (hi - lo) * .03 + .004;
  vec3 drift = uWind * .9 - vec3(0., uSpark * a2.z, 0.);
  vec3 p = path(te) + drift * age, q = path(te - d) + drift * (age + d);
  p.y = max(p.y, uFloor);
  q.y = max(q.y, uFloor);
  vec4 c = pv * vec4(p, 1.), b = pv * vec4(q, 1.);
  if (c.w < .3 || b.w < .3) return;
  vec2 dir = (c.xy / c.w - b.xy / b.w) * uRes;
  float len = length(dir);
  dir = len > 1e-4 ? dir / len : vec2(0., 1.);
  float x = age / L, real = a5.y * (.45 + 1.8 * x) * toPx / c.w, px = max(real, .8),
    e = 1. - exp(-a1.w * te),
    out1 = 1. - smoothstep(life - min(.3, life * .3), life, te) * .85;
  // у самого центра сотни лучей лежат друг на друге: там каждый тусклее (a5.w)
  vec3 col = mix(tint(te), uPal[11], a5.z);
  col = mix(col, uPal[10] * .8, a5.z * smoothstep(.25, 1., x) * .75); // искры остывают
  vCol = col * a5.x * out1 * pow(e + 1e-4, a5.w * 1.4) * (1. - .5 * a5.z * te / life) * clamp(real / px, .28, 1.);
  if (a4.z > 0.) vCol *= mix(1., .55, a4.z);
  float w = px + .7;
  vA = vec4(position.y * w / px, te * 80., x, 0.);
  vB = vec3(px, seed, 0.);
  c.xy += vec2(-dir.y, dir.x) * position.y * w * 2. / uRes * c.w;
  gl_Position = c;
}`;
export const starFrag = /* glsl */ `
varying vec3 vCol;
varying vec4 vA;
varying vec3 vB;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  float I;
  if (vA.w > .5) {
    float r2 = vA.x * vA.x + vB.z * vB.z;
    float h = max(0., 1. - r2 / 11.5);
    I = exp(-r2 * 1.7) + .085 * h * h * h;
  } else {
    // след — отдельные искры угля; каждая гаснет в своё время, поэтому хвост рассыпается на точки
    float n = floor(vA.y), h = hash(n + vB.y * 517.), g = hash(n * 1.7 + vB.y * 91.), x = vA.z,
      cells = fwidth(vA.y), lod = smoothstep(.35, 1., cells), wide = smoothstep(1.6, 4., vB.x),
      f = fract(vA.y) - .5,
      dot1 = exp(-vA.x * vA.x * 1.4),
      alive = smoothstep(x * 1.06 - .06, x * 1.06 + .1, h) * (.45 + 1.2 * g * g);
    if (wide > 0.) {
      // вблизи лента распадается на отдельные мелкие искры
      float sum = 0.;
      for (int i = 0; i < 3; i++) {
        float a = hash(n * 3.1 + float(i) * 17.3 + vB.y * 77.), b = hash(n * 5.3 + float(i) * 7.7 + vB.y * 33.);
        vec2 q = vec2(vA.x - (a * 2. - 1.) * .85, (f - (b - .5) * .7) * 1.3);
        sum += exp(-dot(q, q) * 70.) * (.6 + a);
      }
      dot1 = mix(dot1, sum * 1.5, wide);
    }
    I = mix(alive * dot1, (1. - x) * .85 * exp(-vA.x * vA.x * 1.4), lod) * (1. - x) * (1. - x * .35);
  }
  gl_FragColor = vec4(vCol * I, 1.);
  #include <colorspace_fragment>
}`;
/** Мягкие вспышки и воздушное зарево: первые четыре — по glows. */
export const haloVert = /* glsl */ `
attribute vec4 h0, h1, h2; // центр, радиус | цвет, рождение | длительность, вид, 0, 0
uniform float uNow;
uniform vec3 uGP[4], uGC[4];
uniform float uGR[4];
varying vec3 vCol;
varying vec2 vP;
void main() {
  vec3 p = h0.xyz, col = h1.xyz;
  float r = h0.w, k = 1.;
  if (h2.y > .5) {
    int i = int(h2.x + .5);
    p = uGP[i]; col = uGC[i]; r = uGR[i] * 2. + 7.;
    k = .014;
  } else {
    float x = (uNow - h1.w) / h2.x;
    if (x < 0. || x > 1.) k = 0.;
    else { k = (1. - x) * (1. - x) * smoothstep(0., .04, x); r *= .55 + .45 * sqrt(x); }
  }
  vP = position.xy;
  vCol = col * k;
  vec4 v = viewMatrix * vec4(p, 1.);
  vCol *= smoothstep(r * .25, r * 1.3, length(v.xyz)); // камера внутри зарева: не заливать кадр
  v.xy += position.xy * r;
  gl_Position = dot(vCol, vec3(1.)) < 1e-4 ? vec4(0., 0., 2., 1.) : projectionMatrix * v;
}`;
export const haloFrag = /* glsl */ `
varying vec3 vCol;
varying vec2 vP;
void main() {
  float r = dot(vP, vP), k = max(0., 1. - r);
  gl_FragColor = vec4(vCol * (k * k * k * .45 + .9 * exp(-r * 26.)), 1.);
  #include <colorspace_fragment>
}`;
/** Дым: клубы сносит ветром, свет раскрытий считается на вершину. */
export const smokeVert = /* glsl */ `
attribute vec4 s0, s1, s2; // центр, рождение | размер от, до, жизнь, зерно | накопленный ветер xz, плотность, подъём
uniform float uNow;
uniform vec3 uAir, uAmb, uGP[4], uGC[4];
uniform float uGR[4];
varying vec4 vCol;
varying vec2 vUv, vP;
void main() {
  float t = uNow - s0.w, x = t / s1.z;
  vCol = vec4(0.); vUv = vec2(0.); vP = vec2(0.);
  gl_Position = vec4(0., 0., 2., 1.);
  if (x < 0. || x >= 1.) return;
  vec3 p = s0.xyz + vec3(uAir.x - s2.x, s2.w * t, uAir.z - s2.y);
  float r = mix(s1.x, s1.y, 1. - exp(-t * .55)) * (1. + x * .6);
  vec3 lit = uAmb;
  for (int i = 0; i < 4; i++) {
    float d = distance(p, uGP[i]) / (uGR[i] * .8 + 9.);
    lit += uGC[i] * .2 / (1. + d * d * 1.6);
  }
  vec4 v = viewMatrix * vec4(p, 1.);
  float a = s2.z * smoothstep(0., .035, x) * (1. - x) * (1. - x * .5) * smoothstep(3., 16., -v.z);
  vCol = vec4(lit, a);
  float w = s1.w * 6.28 + t * .05 * (s1.w - .5);
  vP = position.xy;
  vUv = mat2(cos(w), -sin(w), sin(w), cos(w)) * position.xy * .5 + .5;
  v.xy += position.xy * r;
  gl_Position = projectionMatrix * v;
}`;
export const smokeFrag = /* glsl */ `
uniform sampler2D uTex;
varying vec4 vCol;
varying vec2 vUv, vP;
void main() {
  vec2 n = texture2D(uTex, vUv).rg;
  float a = n.r * vCol.a * smoothstep(1., .55, length(vP));
  gl_FragColor = vec4(vCol.rgb * (.55 + .75 * n.g), a);
  #include <colorspace_fragment>
}`;

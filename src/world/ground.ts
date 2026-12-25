// Поверхность земли: одна функция высоты на весь мир. Ею пользуются архитектор, декоратор улиц и аниматор.
import { BRIDGE, HILL, RIVER, Y, YARD } from '../core/layout';

const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
/** Плавная ступень; работает и при a > b. */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Повторяемый случай: одинаковая расстановка при каждом запуске. */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Гладкий шум −1…1, шаг решётки 1. */
export function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(0, 1, x - i),
    v = smooth(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1;
}

/** Площадка храма: на ней пагода и зал, большая крыша входит в кадр позы roofs снизу слева. */
export const TEMPLE = { x: -57, z: 54, r: 15, y: 10 } as const;
/** Островок с соснами и ториями в воде. */
export const ISLET = { x: -72, z: -168, rx: 17, rz: 9 } as const;
/** Каменные ступени от набережной к воде и причал. */
export const STAIRS = { x: -26, w: 5, z0: -14, z1: -17.4 } as const;
export const PIER = { x: 13, w: 2.4, z0: -13.6, z1: -27, y: -3.1 } as const;

/** Линия дальнего берега: мысы и заливы, у моста берег прямой. */
export function shoreZ(x: number) {
  const cape = Math.max(0, noise(x * 0.0095 + 5.3, 2) * 0.8 + noise(x * 0.027, 6) * 0.22 + 0.3);
  return RIVER.z0 + 25 * cape * (1 - smooth(48, 12, Math.abs(x - BRIDGE.x)));
}
/** Настил моста: выпуклый, поза bridge стоит на нём. */
export function bridgeY(z: number) {
  const t = clamp((z - BRIDGE.z1) / (BRIDGE.z0 - BRIDGE.z1));
  return BRIDGE.y0 + (BRIDGE.y1 - BRIDGE.y0) * (1 - Math.abs(2 * t - 1) ** 3);
}

/** Холм: у пары ровная площадка y=24, на север и запад склон, к югу плавный подъём (там стоит зритель). */
function hill(x: number, z: number) {
  const dx = x - 79.5,
    dz = z - 41.5,
    d = Math.hypot(dx, dz) || 1,
    k = Math.max(0, d - 2) / d,
    r2 = ((dx * k) / (dx < 0 ? 54 : 80)) ** 2 + ((dz * k) / (dz < 0 ? 50 : 130)) ** 2;
  if (r2 >= 1) return 0;
  const f = (1 - r2) ** 2,
    calm = smooth(6, 22, d);
  return HILL.y * f + 0.165 * clamp(dz - 1.5, 0, 34) * f + calm * f * (noise(x * 0.09, z * 0.09) * 0.9 + noise(x * 0.31, z * 0.31) * 0.22);
}

/** Суша южного берега без холма. */
function town(x: number, z: number) {
  let y = z > 14 ? mix(-0.5, 6, clamp((z - 14) / 96)) : mix(Y.street, -0.5, smooth(-8.3, 14, z));
  // верхний квартал поднимается амфитеатром к вышке: его крыши — передний план позы roofs
  y += 11.5 * smooth(20, 62, z) * smooth(-54, -34, x) * smooth(46, 12, x);
  if (z > 122) y += smooth(122, 300, z) * (38 + 20 * noise(x * 0.008 + 3, z * 0.006)) + smooth(130, 180, z) * 5 * noise(x * 0.03, z * 0.03);
  // терраса храма: крутой край держит каменная стенка
  const t = Math.hypot(x - TEMPLE.x, z - TEMPLE.z);
  y = mix(y, TEMPLE.y, smooth(TEMPLE.r + 9, TEMPLE.r, t));
  // двор мастерской
  const w = smooth(YARD.x0 - 0.8, YARD.x0, x) * smooth(YARD.x1 + 0.8, YARD.x1, x) * smooth(YARD.z1 + 3, YARD.z1, z) * (z > YARD.z0 ? 1 : 0);
  return mix(y, Y.yard, w);
}

/** Высота земли (под водой — дна) в мировых метрах. */
export function groundY(x: number, z: number): number {
  const lift = 1.7 * smooth(15, 4.5, Math.abs(x - BRIDGE.x)); // въезд на мост
  if (z > -14) {
    const h = hill(x, z),
      y = town(x, z) + lift * smooth(8, -9, z);
    return h > 0 ? Math.max(y, y * (1 - h / HILL.y) + h) : y;
  }
  if (z > RIVER.z1) return mix(Y.water - 0.25, Y.street + lift, (z - RIVER.z1) / 3);
  const shore = z < -230 ? shoreZ(x) : RIVER.z0;
  if (z > shore + 8) {
    const e = ((x - ISLET.x) / ISLET.rx) ** 2 + ((z - ISLET.z) / ISLET.rz) ** 2,
      bed = mix(-7, Y.water - 0.25, smooth(-26, RIVER.z1, z));
    return e < 1.6 ? bed + (1 - e / 1.6) * (7.2 + noise(x * 0.35, z * 0.35) * 1.1) : bed;
  }
  // дальний берег: полоса домов, за ней лесистые холмы
  const s = shore - z,
    y =
      s < 0
        ? mix(-4, -7, -s / 8)
        : mix(-4, -1.6, smooth(0, 7, s)) + s * 0.012 + 1.7 * smooth(12, 4, Math.abs(x - BRIDGE.x)) * smooth(30, 0, s);
  return s < 60 ? y : y + smooth(60, 230, s) * (34 + 26 * noise(x * 0.006 + 9, z * 0.005) + 9 * noise(x * 0.021, z * 0.02));
}

/** Наклон земли: [dy/dx, dy/dz]. */
export function slope(x: number, z: number, e = 0.4): [number, number] {
  return [(groundY(x + e, z) - groundY(x - e, z)) / (2 * e), (groundY(x, z + e) - groundY(x, z - e)) / (2 * e)];
}

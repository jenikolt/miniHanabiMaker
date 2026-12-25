// Цвета огня: насыщенные, HDR (больше 1), в линейном пространстве. Порядок совпадает с индексом в шейдере.
import * as THREE from 'three';
import { COLORS, COLOR_IDS, type ColorId } from '../game/schema';
/** Выравнивание яркости на глаз: синий и красный темнее, жёлтый и серебро светлее. */
const GAIN: Record<ColorId, number> = {
  red: 1.5, orange: 1.15, gold: 1.05, yellow: 0.95, green: 0.95, aqua: 1.05, blue: 2.3, violet: 1.75, pink: 1.15, silver: 0.85,
};
/** Чистота: лишние каналы приглушены, чтобы середина точки не белела. */
const PURE: Partial<Record<ColorId, [number, number, number]>> = {
  red: [1, 0.035, 0.012], orange: [1, 0.2, 0.012], gold: [1, 0.42, 0.07], yellow: [1, 0.64, 0.05], green: [0.05, 1, 0.12],
  aqua: [0.02, 0.82, 0.72], blue: [0.03, 0.12, 1], violet: [0.34, 0.045, 1], pink: [1, 0.12, 0.42],
};
/** Служебные цвета после десяти цветов игрока. */
export const EMBER = 10, // остывающая искра древесного угля
  CHAR = 11, // золотой след
  WHITE = 12, // сухая белая искра
  PAL = 13;
export const palette: THREE.Vector3[] = [
  ...COLOR_IDS.map(id => {
    const c = new THREE.Color(COLORS[id].hex),
      p = PURE[id] ?? [c.r, c.g, c.b];
    return new THREE.Vector3(...p).multiplyScalar(GAIN[id]);
  }),
  new THREE.Vector3(1, 0.22, 0.03),
  new THREE.Vector3(1, 0.41, 0.085),
  new THREE.Vector3(1, 0.9, 0.72),
];
export const ci = (c: ColorId) => COLOR_IDS.indexOf(c);
/** Повторяемый генератор случайных чисел. */
let seed = 20250831;
export function rnd() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const span = (a: number, b: number) => a + (b - a) * rnd();
/** Приближённо нормальное распределение, σ≈1, без длинных хвостов. */
export const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73;

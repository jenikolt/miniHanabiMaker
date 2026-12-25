// Рецепты разовых звуков: набор, громкость, разброс тона, паузы.
import type { SoundName } from '../core/types';
export interface Recipe {
  set: 'craft' | 'place';
  /** Имя ячейки, если отличается от имени звука. */
  cell?: string;
  db: number;
  /** Случайный тон ±. */
  vary?: number;
  /** Не чаще, с. */
  gap?: number;
  /** Интерфейс: без комнаты и места. */
  flat?: boolean;
  /** Слышно с этого расстояния в полную силу, м. */
  ref?: number;
  group?: 'craft' | 'place' | 'crowd';
}
const r = (db: number, o: Partial<Recipe> = {}): Recipe => ({ set: 'craft', db, vary: 0.06, ref: 1.2, ...o });
export const RECIPES: Record<SoundName, Recipe> = {
  powder: r(-5, { vary: 0.08, gap: 0.12 }),
  brush: r(-6, { vary: 0.08, gap: 0.1 }),
  starsPour: r(-3, { gap: 0.4 }),
  layerDone: r(-7, { flat: true, vary: 0, gap: 0.5 }),
  starPut: r(-3, { vary: 0.12, gap: 0.03 }),
  starTake: r(-6, { vary: 0.1, gap: 0.04 }),
  traySelect: r(-7, { gap: 0.06 }),
  charge: r(-4, { gap: 0.5 }),
  tap: r(-1, { vary: 0.07, gap: 0.05 }),
  close: r(-1, { vary: 0.03, gap: 0.5 }),
  paste: r(-5, { gap: 0.12 }),
  strip: r(-4, { vary: 0.08, gap: 0.08 }),
  press: r(-7, { vary: 0.1, gap: 0.12 }),
  cord: r(-6, { gap: 0.5 }),
  brushWrite: r(-7, { gap: 0.4 }),
  shelfPut: r(-3, { gap: 0.3 }),
  cat: r(-6, { vary: 0.05, gap: 0.8 }),
  purr: r(-9, { vary: 0.03, gap: 2 }),
  letter: r(-6, { gap: 0.4 }),
  step: r(-7, { vary: 0.08, gap: 0.18 }),
  shoji: r(-6, { gap: 0.6 }),
  windChime: r(-11, { vary: 0.03, gap: 0.9 }),
  bell: r(-9, { vary: 0, gap: 6, flat: true }),
  kettle: r(-9, { gap: 2 }),
  lampOff: r(-5, { vary: 0, gap: 0.3 }),
  match: r(-4, { gap: 0.6 }),
  fuse: r(-8, { gap: 0.8 }),
  crowdOoh: r(-4, { set: 'place', vary: 0.05, gap: 2.6, ref: 6, group: 'crowd' }),
  crowdCheer: r(-4, { set: 'place', vary: 0.04, gap: 3, ref: 6, group: 'crowd' }),
  applause: r(-6, { set: 'place', vary: 0.03, gap: 4, ref: 6, group: 'crowd' }),
  tamaya: r(-5, { set: 'place', vary: 0.03, gap: 1.6, ref: 6, group: 'crowd' }),
  click: r(-10, { flat: true, gap: 0.03 }),
  open: r(-9, { flat: true, gap: 0.08 }),
  back: r(-10, { flat: true, gap: 0.08 }),
  good: r(-6, { flat: true, vary: 0, gap: 0.4 }),
  done: r(-5, { flat: true, vary: 0, gap: 1 }),
  stamp: r(-3, { vary: 0.04, gap: 0.2 }),
};
/** Для голосов толпы: где стоят люди, если игра не указала место. */
export const CROWD_AT = {
  street: { x: -44, y: 0.4, z: -10.5 },
  bridge: { x: 124, y: 5.5, z: -101 },
  boat: { x: 60, y: -2, z: -86 },
  far: { x: -40, y: 0, z: -11 },
} as const;

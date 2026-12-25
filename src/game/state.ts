// Ход игры: что сохранено, что на столе, что открыто.
import type { Ctx, PoseId } from '../core/types';
import type { UIRoot } from '../ui';
import { EMPTY, SLOTS, type Shell, type Star } from './schema';
export type StepId = 'home' | 'roll' | 'dry' | 'pack' | 'paste' | 'show';
export interface Draft {
  /** Партии звёзд на столе (до 4). */
  stars: Star[];
  slots: number[];
  dried: boolean;
  /** Чаша накрыта: дальше оклейка. */
  closed: boolean;
  taps: number;
}
export interface Save {
  v: 1;
  /** Взятый заказ или null — свободная работа. */
  order: string | null;
  done: string[];
  shells: Shell[];
  draft: Draft;
  made: number;
  fired: number;
  finale: number;
  /** Реплики и подсказки, которые уже звучали. */
  seen: string[];
}
export const freshDraft = (): Draft => ({ stars: [], slots: Array(SLOTS).fill(EMPTY), dried: false, closed: false, taps: 0 });
const fresh = (): Save => ({ v: 1, order: null, done: [], shells: [], draft: freshDraft(), made: 0, fired: 0, finale: 0, seen: [] });
export const SHELF = 7;
export interface Step {
  id: StepId;
  pose: PoseId;
  enter(): void | Promise<void>;
  leave?(): void;
  update?(dt: number, t: number): void;
  /** Кнопка «Назад»; true — шаг обработал сам. */
  back?(): boolean;
}
export interface Game {
  ctx: Ctx;
  ui: UIRoot;
  save: Save;
  store(): void;
  step: Step;
  go(id: StepId): Promise<void>;
  /** Случайная реплика мастера по ключу (без повтора подряд). once — только в первый раз. */
  say(key: string, once?: boolean): Promise<void>;
  /** Подсказка шага в заголовке. */
  help(id: string): string;
  /** Ждать sec секунд времени сцены: пауза в фоне и съёмка не ломают порядок. */
  wait(sec: number): Promise<void>;
}
export function loadSave(ctx: Ctx): Save {
  const s = ctx.save.get<Save | null>('game', null);
  if (!s || s.v !== 1 || s.draft?.slots?.length !== SLOTS) return fresh();
  return { ...fresh(), ...s };
}
export const freshSave = fresh;

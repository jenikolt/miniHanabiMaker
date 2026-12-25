// Что открыто сейчас. По заказу работают тем, что заслужено; без заказа открыты все короба.
import { ORDERS, UNLOCKS, openedBy as opened } from './orders';
import type { ColorId, EffectId, TailId } from './schema';
import type { Save } from './state';
type Id = { color: ColorId; effect: EffectId; tail: TailId; pattern: string; stars: string };
const now = (s: Save) => opened(s.done, !s.order);
export function isOpen<K extends keyof Id>(s: Save, kind: K, id: Id[K]): boolean {
  const o = now(s),
    set = { color: o.colors, effect: o.effects, tail: o.tails, pattern: o.patterns, stars: o.stars }[kind] as Set<unknown>;
  return set.has(id);
}
/** Подсказка на замке: какой заказ это откроет. */
export function openedBy(kind: 'color' | 'effect' | 'tail', id: string): string {
  const u = UNLOCKS.find(q => ({ color: q.colors, effect: q.effects, tail: q.tails })[kind].includes(id as never)),
    o = ORDERS.find(q => q.id === u?.after);
  return o ? `Откроется после заказа «${o.title}»` : 'Откроется позже';
}

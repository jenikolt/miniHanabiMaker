// Готовые партии звёзд и образцы укладки. Гейм-дизайнер.
import { EMPTY, RINGS, SLOTS, slotPos, type Star } from './schema';

/** Партии мастера: с них можно начать, не садясь за таз. layers[0] горит первым. */
export const STARS: Star[] = [
  { id: 'aka', name: 'Алый пион', layers: ['red'], effect: 'botan', even: 0.9 },
  { id: 'kin', name: 'Золотая хризантема', layers: ['gold'], effect: 'kiku', even: 0.9 },
  { id: 'yuuyake', name: 'Закат', layers: ['gold', 'red'], effect: 'kiku', even: 0.88 },
  { id: 'wakaba', name: 'Молодая листва', layers: ['green', 'yellow'], effect: 'botan', even: 0.88 },
  { id: 'sakura', name: 'Вишня', layers: ['pink', 'silver'], effect: 'botan', even: 0.9 },
  { id: 'shiragiku', name: 'Белая хризантема', layers: ['silver'], effect: 'kiku', even: 0.92 },
  { id: 'andon', name: 'Бумажные фонари', layers: ['orange', 'yellow'], effect: 'glitter', even: 0.86 },
  { id: 'fuji', name: 'Глициния', layers: ['violet', 'pink', 'silver'], effect: 'kiku', even: 0.86 },
  { id: 'mizu', name: 'Тихая вода', layers: ['aqua', 'blue'], effect: 'botan', even: 0.9 },
  { id: 'yosame', name: 'Ночной дождь', layers: ['blue', 'silver'], effect: 'crackle', even: 0.86 },
  { id: 'yanagi', name: 'Золотая ива', layers: ['gold'], effect: 'kamuro', even: 0.9 },
  { id: 'hanano', name: 'Полевые цветы', layers: ['yellow', 'aqua'], effect: 'senrin', even: 0.86 },
];

export interface Pattern {
  id: string;
  name: string;
  note: string;
  /** trays — сколько лотков занято (1..4). Ответ: номер лотка или EMPTY для каждого из SLOTS гнёзд. */
  fill(trays: number): number[];
}
type Place = (ring: number, i: number, a: number, r: number) => number;
/** Правило для гнезда отвечает номером «желаемого» лотка; если лотков меньше, номера идут по кругу. */
const make =
  (rule: (trays: number) => Place) =>
  (trays: number): number[] => {
    const n = Math.max(1, Math.min(4, Math.round(trays) || 1)),
      f = rule(n);
    return Array.from({ length: SLOTS }, (_, s) => {
      const p = slotPos(s),
        v = f(p.ring, p.i, p.a, p.r);
      return v < 0 ? EMPTY : v % n;
    });
  };
/** Рисунок по спискам гнёзд. Строка кольца: знак на гнездо, «.» — пусто, a b c d — лотки 1–4. */
const draw = (rows: [string, string, string, string]) => {
  rows.forEach((r, k) => {
    if (r.length !== RINGS[k].n) throw new Error(`образец: кольцо ${k}, знаков ${r.length}`);
  });
  return make(() => (ring, i) => 'abcd'.indexOf(rows[ring][i]));
};

export const PATTERNS: Pattern[] = [
  {
    id: 'shin',
    name: 'Шар с сердцевиной',
    note: 'Большой круг, тёмный зазор и яркое сердце. С него начинают ученики.',
    fill: make(() => ring => [0, EMPTY, 1, 1][ring]),
  },
  {
    id: 'target',
    name: 'Мишень',
    note: 'Две партии через круг. Издали читается лучше всего.',
    fill: make(() => ring => ring % 2),
  },
  {
    id: 'half',
    name: 'Две половины',
    note: 'Левая и правая стороны разного цвета.',
    fill: make(n => (ring, i, a) => (ring === 3 ? 2 : (a < Math.PI - 0.01 ? 0 : 1) + (n > 3 && ring === 1 ? 2 : 0))),
  },
  {
    id: 'sectors',
    name: 'Вертушка',
    note: 'Восемь клиньев по очереди, как бумажная вертушка на ветру.',
    fill: make(
      n => (ring, _i, a) =>
        ring === 3
          ? n - 1
          : (Math.floor(a / (Math.PI / 4) + 0.01) % (n === 3 ? 2 : n)) +
            (n === 3 && ring === 2 ? 2 - (Math.floor(a / (Math.PI / 4) + 0.01) % 2) : 0),
    ),
  },
  {
    id: 'flower',
    name: 'Космея',
    note: 'Восемь лепестков и светлая середина.',
    fill: make(n => (ring, i) => (ring === 0 ? (i % 3 ? (n > 2 ? 2 : EMPTY) : 0) : ring === 1 ? (i % 2 ? EMPTY : 0) : ring === 2 ? 0 : 1)),
  },
  {
    id: 'heart',
    name: 'Сердце',
    note: 'Контур одной партией, внутри другая. Верх сердца там, где верх неба.',
    fill: draw(['..aaaaa.....a.....aaaaa.', '.abbbaaabaaabbba', 'abbbbbbb', 'b']),
  },
  {
    id: 'spiral',
    name: 'Вихрь',
    note: 'Рукава закручены от середины к краю.',
    fill: make(n => (ring, _i, a, r) => {
      if (ring === 3) return 0;
      const arms = n === 3 ? 3 : 4,
        k = Math.floor((a / (Math.PI * 2) + (0.88 - r) * 0.45) * arms + 0.01);
      return n === 1 ? (k % 2 ? EMPTY : 0) : ((k % arms) + arms) % arms;
    }),
  },
  {
    id: 'cat',
    name: 'Кошка',
    note: 'Уши торчком, усы в стороны. Глаза берутся из второго лотка.',
    fill: draw(['..aa.c.c.........c.c.aa.', 'aaaaaaaaaaaaaaaa', '.b.....b', 'd']),
  },
  {
    id: 'saturn',
    name: 'Сатурн',
    note: 'Плотный шар и кольцо вокруг него.',
    fill: draw(['....bbb.........bbb.....', '...b.......b....', 'aaaaaaaa', 'a']),
  },
  {
    id: 'yaeshin',
    name: 'Восьмислойная сердцевина',
    note: 'Три круга, один в другом. Слава мастера держится на таком шаре.',
    fill: make(() => ring => Math.min(ring, 2)),
  },
];

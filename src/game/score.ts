// Разбор шара: что видно в небе, качество работы, оценка, имя. Гейм-дизайнер.
import { COLORS, EMPTY, RINGS, SLOTS, slotIndex, type ColorId, type Craft, type EffectId, type Shell, type Star } from './schema';
import { PATTERNS } from './presets';

const clamp = (v: number) => (v > 0 ? (v < 1 ? v : 1) : 0);

// ————— Что видно в небе —————
/** Звезда в гнезде или null. */
export const starAt = (s: Shell, slot: number): Star | null => (s.slots[slot] === EMPTY ? null : (s.stars[s.slots[slot]] ?? null));
/** Звёзды кольца по порядку гнёзд. */
export const ringStars = (s: Shell, ring: number) => Array.from({ length: RINGS[ring].n }, (_, i) => starAt(s, slotIndex(ring, i)));
/** Партии, которые легли в шар, и число звёзд каждой. */
export function used(s: Shell): { star: Star; n: number }[] {
  const n = new Map<Star, number>();
  for (let i = 0; i < SLOTS; i++) {
    const st = starAt(s, i);
    if (st) n.set(st, (n.get(st) ?? 0) + 1);
  }
  return [...n].map(([star, k]) => ({ star, n: k })).sort((a, b) => b.n - a.n);
}
export const count = (s: Shell, ok: (st: Star) => boolean) => used(s).reduce((k, u) => k + (ok(u.star) ? u.n : 0), 0);
/** Доля звёзд, в которых есть этот цвет в любом слое. */
export const colorShare = (s: Shell, c: ColorId) =>
  count(s, st => st.layers.includes(c)) /
  Math.max(
    1,
    count(s, () => true),
  );
export const colorsOf = (s: Shell) => [...new Set(used(s).flatMap(u => u.star.layers))];
/** Самая частая звезда кольца и её доля среди всех гнёзд кольца. */
export function ringMain(s: Shell, ring: number): { star: Star | null; share: number } {
  const n = new Map<Star, number>(),
    all = ringStars(s, ring);
  for (const st of all) if (st) n.set(st, (n.get(st) ?? 0) + 1);
  const top = [...n].sort((a, b) => b[1] - a[1])[0];
  return top ? { star: top[0], share: top[1] / all.length } : { star: null, share: 0 };
}
/** Доля гнёзд, совпавших с отражением слева направо. */
export function mirror(slots: number[]): number {
  let ok = 0,
    n = 0;
  RINGS.forEach((r, k) => {
    for (let i = 1; i < r.n / 2; i++, n++) if (slots[slotIndex(k, i)] === slots[slotIndex(k, -i)]) ok++;
  });
  return ok / n;
}
/** Кольцо одинаково по всему кругу (допускаем пару промахов). */
const plainRing = (slots: number[], ring: number) => {
  const n = RINGS[ring].n,
    c = new Map<number, number>();
  for (let i = 0; i < n; i++) c.set(slots[slotIndex(ring, i)], (c.get(slots[slotIndex(ring, i)]) ?? 0) + 1);
  return Math.max(...c.values()) >= n * 0.88;
};
/** Рисунок, а не просто круги: стороны похожи, но верх и низ разные. */
export function isPicture(s: Shell): boolean {
  if (count(s, () => true) < 14 || mirror(s.slots) < 0.85) return false;
  let diff = 0;
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < RINGS[k].n; i++) if (s.slots[slotIndex(k, i)] !== s.slots[slotIndex(k, RINGS[k].n / 2 - i)]) diff++;
  return diff >= 6;
}
/** Плотность укладки 0..1 для craftFrom. Нарочно пустые кольца и ровный рисунок из пустот не считаются дырами. */
export function density(slots: number[]): number {
  let sum = 0,
    w = 0,
    total = 0;
  const mir = mirror(slots) > 0.95;
  RINGS.forEach((r, k) => {
    let n = 0;
    for (let i = 0; i < r.n; i++) if (slots[slotIndex(k, i)] !== EMPTY) n++;
    total += n;
    if (n === 0) return;
    // Узор повторяется по кругу (через половину, четверть, восьмую)?
    let turn = false;
    for (const d of [2, 4, 8])
      if (r.n % d === 0 && r.n > d)
        turn ||= Array.from(
          { length: r.n },
          (_, i) => (slots[slotIndex(k, i)] === EMPTY) === (slots[slotIndex(k, i + r.n / d)] === EMPTY),
        ).every(Boolean);
    sum += r.n * (mir || turn ? 1 : n / r.n);
    w += r.n;
  });
  return w ? (sum / w) * clamp(total / 14) : 0;
}

// ————— Качество —————
/**
 * rollEven — ровность накатки, dense — density(slots), taps — сколько из 8 точек края простучали,
 * cover — доля оклейки, evenPaper — ровность бумаги, fuse — 0..1 (0.5 точно).
 */
export function craftFrom(o: { rollEven: number; dense: number; taps: number; cover: number; evenPaper: number; fuse: number }): Craft {
  return {
    round: clamp(0.25 + 0.5 * clamp(o.dense) + 0.25 * clamp(o.taps / 8)),
    straight: clamp(0.25 + 0.45 * clamp(o.cover / 0.9) + 0.3 * clamp(o.evenPaper / 0.9)),
    fade: clamp(0.3 + 0.7 * clamp(o.rollEven / 0.95)),
    fuse: clamp(o.fuse),
  };
}
export type MarkId = 'bon' | 'kata' | 'kiekuchi' | 'suwari';
export interface Mark {
  id: MarkId;
  name: string;
  kanji: string;
  value: number;
  text: string;
}
/** Точность фитиля: ±0.07 от середины без потерь, дальше мягкий спуск до 0.3. */
export const fuseValue = (f: number) => 1 - 0.7 * clamp((Math.abs(clamp(f) - 0.5) - 0.07) / 0.43);
const pick = (v: number, t: [string, string, string]) => t[v >= 0.85 ? 0 : v >= 0.6 ? 1 : 2];
const ADVICE: Record<MarkId, string> = {
  bon: 'В следующий раз обойди колотушкой весь край.',
  kata: 'Бумага любит терпение. Полосу внахлёст, потом ладонью.',
  kiekuchi: 'Веди таз ровно, и звёзды погаснут, как одна.',
  suwari: 'С фитилём поспешили или задумались. Бывает со всеми.',
};
export function rate(s: Shell): { marks: Mark[]; total: number; rank: string; line: string } {
  const c = s.craft,
    early = c.fuse < 0.5,
    bon = clamp(c.round),
    kata = clamp(c.straight),
    kie = clamp(c.fade),
    suwari = fuseValue(c.fuse);
  const marks: Mark[] = [
    {
      id: 'bon',
      name: 'Круг',
      kanji: '盆',
      value: bon,
      text: pick(bon, ['Круглый, как поднос.', 'Круг чуть примят с одного бока.', 'Круг рваный: звёзды сидели неплотно.']),
    },
    {
      id: 'kata',
      name: 'Лучи',
      kanji: '肩',
      value: kata,
      text: pick(kata, ['Лучи прямые, плечи расправлены.', 'Лучи хороши, пара звёзд сбилась.', 'Звёзды разбрелись: бумага держала слабо.']),
    },
    {
      id: 'kiekuchi',
      name: 'Угасание',
      kanji: '消え口',
      value: kie,
      text: pick(kie, ['Погасли разом, будто кто-то задул свечу.', 'Гасли почти вместе.', 'Гасли вразнобой, каждая сама по себе.']),
    },
    {
      id: 'suwari',
      name: 'Посадка',
      kanji: '座り',
      value: suwari,
      text: pick(suwari, [
        'Раскрылся в самой верхней точке.',
        early ? 'Раскрылся чуть раньше вершины.' : 'Раскрылся, едва тронувшись вниз.',
        early ? 'Поспешил: до вершины было ещё далеко.' : 'Опоздал: шар уже падал.',
      ]),
    },
  ];
  const total = bon * 0.3 + kie * 0.25 + suwari * 0.25 + kata * 0.2,
    worst = marks.reduce((a, b) => (b.value < a.value ? b : a));
  const rank = total >= 0.92 ? 'Рука мастера' : total >= 0.8 ? 'Отличная работа' : total >= 0.55 ? 'Добрая работа' : 'Первые мозоли';
  const line =
    worst.value < 0.75
      ? ADVICE[worst.id]
      : total >= 0.92
        ? harmony(s) > 0.8
          ? 'Мне тут поправить нечего. И цвета дружат.'
          : 'Мне тут поправить нечего. Обидно даже.'
        : total >= 0.8
          ? 'Хороший шар. Повесь фартук, посиди, порадуйся.'
          : 'Держится крепко, светит честно. Дальше будет легче.';
  return { marks, total, rank, line };
}

// ————— Цвета —————
/** Круг оттенков в градусах; серебро и золото дружат со всеми. */
const HUE: Partial<Record<ColorId, number>> = { red: 0, orange: 28, yellow: 52, green: 130, aqua: 175, blue: 225, violet: 275, pink: 330 };
const hueGap = (a: ColorId, b: ColorId) => {
  const x = HUE[a],
    y = HUE[b];
  if (x === undefined || y === undefined) return null;
  const d = Math.abs(x - y);
  return Math.min(d, 360 - d);
};
/** Сочетание цветов 0..1. Подсказка для похвалы: в общую оценку не входит, вкус игрока важнее. */
export function harmony(s: Shell): number {
  const u = used(s);
  if (!u.length) return 0;
  const first = [...new Set([0, 1, 2, 3].map(k => ringMain(s, k).star?.layers[0]).filter((c): c is ColorId => !!c))],
    all = colorsOf(s).length;
  let pairs = 0,
    good = 0;
  for (let i = 0; i < first.length; i++)
    for (let j = i + 1; j < first.length; j++, pairs++) {
      const d = hueGap(first[i], first[j]);
      // Близкие оттенки в небе сливаются, соседние через шаг и противоположные читаются.
      good += d === null ? 1 : d < 27 ? 0.35 : d < 45 ? 0.7 : 0.95;
    }
  const contrast = pairs ? good / pairs : 0.75,
    many = all <= 4 ? 1 : all <= 6 ? 0.85 : 0.65;
  return clamp(contrast * many);
}

// ————— Имя —————
type Gender = 'm' | 'f' | 'n';
/** Прилагательное по родам. */
const ADJ: Record<ColorId, { m: string; f: string; n: string }> = {
  red: { m: 'Алый', f: 'Алая', n: 'Алое' },
  orange: { m: 'Рыжий', f: 'Рыжая', n: 'Рыжее' },
  gold: { m: 'Золотой', f: 'Золотая', n: 'Золотое' },
  yellow: { m: 'Жёлтый', f: 'Жёлтая', n: 'Жёлтое' },
  green: { m: 'Зелёный', f: 'Зелёная', n: 'Зелёное' },
  aqua: { m: 'Бирюзовый', f: 'Бирюзовая', n: 'Бирюзовое' },
  blue: { m: 'Синий', f: 'Синяя', n: 'Синее' },
  violet: { m: 'Лиловый', f: 'Лиловая', n: 'Лиловое' },
  pink: { m: 'Розовый', f: 'Розовая', n: 'Розовое' },
  silver: { m: 'Белый', f: 'Белая', n: 'Белое' },
};
/** Второй цвет становится местом: «пион у фонарей». Коротко, чтобы имя влезло на бирку. */
const PLACE: Record<ColorId, string> = {
  red: 'на закате',
  orange: 'у фонарей',
  gold: 'над полем',
  yellow: 'в полдень',
  green: 'в листве',
  aqua: 'у воды',
  blue: 'в сумерках',
  violet: 'в дымке',
  pink: 'под вишней',
  silver: 'под луной',
};
/** Цветок по характеру звезды; второе имя для звёзд, которые меняют цвет. */
const NOUN: Record<EffectId, [[string, Gender], [string, Gender]]> = {
  botan: [
    ['пион', 'm'],
    ['георгин', 'm'],
  ],
  kiku: [
    ['хризантема', 'f'],
    ['астра', 'f'],
  ],
  kamuro: [
    ['ива', 'f'],
    ['лоза', 'f'],
  ],
  glitter: [
    ['роса', 'f'],
    ['иней', 'm'],
  ],
  crackle: [
    ['костёр', 'm'],
    ['очаг', 'm'],
  ],
  senrin: [
    ['луг', 'm'],
    ['сад', 'm'],
  ],
};
const SHAPE: Record<string, [string, Gender]> = {
  heart: ['сердце', 'n'],
  cat: ['кошка', 'f'],
  saturn: ['Сатурн', 'm'],
  spiral: ['вихрь', 'm'],
  flower: ['космея', 'f'],
  sectors: ['вертушка', 'f'],
};
/** Какой образец напоминает укладка: совпадает деление на партии, номера лотков не важны. */
export function patternOf(slots: number[]): string | null {
  const key = (a: number[]) => {
    const m = new Map<number, number>();
    return a.map(v => (v === EMPTY ? '.' : (m.has(v) || m.set(v, m.size), m.get(v)))).join('');
  };
  const mine = key(slots);
  for (const p of PATTERNS)
    for (let t = 1; t <= 4; t++) if (SHAPE[p.id] && t > (p.id === 'sectors' ? 1 : 0) && key(p.fill(t)) === mine) return p.id;
  return null;
}
export function autoName(s: Shell): string {
  const u = used(s);
  if (!u.length) return 'Тихая ночь';
  const outer = ringMain(s, 0).star ?? ringMain(s, 1).star ?? u[0].star,
    ls = outer.layers,
    changes = new Set(ls).size > 1,
    [noun, g] = SHAPE[patternOf(s.slots) ?? ''] ?? NOUN[outer.effect][changes ? 1 : 0];
  // Место даёт сердцевина другого цвета; если её нет, средний круг, любая вторая партия или последний огонь самой звезды.
  const core =
    [2, 3, 1].map(k => ringMain(s, k).star).find(st => st && st.id !== outer.id) ?? u.map(x => x.star).find(st => st.id !== outer.id);
  const c = core?.layers.find(x => !ls.includes(x)) ?? core?.layers.find(x => x !== ls[0]) ?? (changes ? ls[ls.length - 1] : undefined);
  return `${ADJ[ls[0]][g]} ${noun}${c && c !== ls[0] ? ' ' + PLACE[c] : ''}`;
}
/** Цвета шара словами, для бирки и подписи на полке. */
export const colorsText = (s: Shell) =>
  colorsOf(s)
    .map(c => COLORS[c].name.toLowerCase())
    .join(', ');
export { plainRing };

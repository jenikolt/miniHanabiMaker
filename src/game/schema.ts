// Что собирает игрок: звёзды, сечение шара, качество работы. Меняет только ведущий.
export type ColorId = 'red' | 'orange' | 'gold' | 'yellow' | 'green' | 'aqua' | 'blue' | 'violet' | 'pink' | 'silver';
export interface ColorInfo {
  name: string;
  /** Знак на коробе с порошком. */
  kanji: string;
  /** Цвет огня для шейдеров и интерфейса. */
  hex: string;
  /** Сухой порошок в миске и слой на звезде: в мастерской цвета тусклые, огонь спрятан. */
  powder: string;
}
export const COLORS: Record<ColorId, ColorInfo> = {
  red: { name: 'Красный', kanji: '紅', hex: '#ff2a1c', powder: '#a8584c' },
  orange: { name: 'Оранжевый', kanji: '橙', hex: '#ff7a1a', powder: '#b97a4a' },
  gold: { name: 'Золотой', kanji: '金', hex: '#ffb347', powder: '#4a443c' },
  yellow: { name: 'Жёлтый', kanji: '黄', hex: '#ffe04a', powder: '#c4b06a' },
  green: { name: 'Зелёный', kanji: '緑', hex: '#3dff5c', powder: '#86a07c' },
  aqua: { name: 'Бирюзовый', kanji: '水', hex: '#35e8d8', powder: '#7da5a3' },
  blue: { name: 'Синий', kanji: '青', hex: '#3a6bff', powder: '#66789c' },
  violet: { name: 'Фиолетовый', kanji: '紫', hex: '#a04bff', powder: '#86709a' },
  pink: { name: 'Розовый', kanji: '桃', hex: '#ff6fb0', powder: '#bd8b97' },
  silver: { name: 'Серебряный', kanji: '銀', hex: '#e8f0ff', powder: '#a3a5a8' },
};
export const COLOR_IDS = Object.keys(COLORS) as ColorId[];

/** Характер звезды: как она горит. */
export type EffectId = 'botan' | 'kiku' | 'kamuro' | 'glitter' | 'crackle' | 'senrin';
export const EFFECTS: Record<EffectId, { name: string; kanji: string; note: string }> = {
  botan: { name: 'Пион', kanji: '牡丹', note: 'чистая точка света, без следа' },
  kiku: { name: 'Хризантема', kanji: '菊', note: 'тянет за собой искристый след' },
  kamuro: { name: 'Корона', kanji: '冠', note: 'долго горит и золотом стекает к воде' },
  glitter: { name: 'Мерцание', kanji: '点滅', note: 'вспыхивает и гаснет вразнобой' },
  crackle: { name: 'Треск', kanji: '華', note: 'рассыпается сухими искрами в конце' },
  senrin: { name: 'Тысяча цветов', kanji: '千輪', note: 'миг темноты, и раскрываются малые шары' },
};
export const EFFECT_IDS = Object.keys(EFFECTS) as EffectId[];

/** Партия звёзд. layers[0] — внешний слой: горит первым. Накатывали его последним. */
export interface Star {
  id: string;
  name: string;
  layers: ColorId[]; // 1..3
  effect: EffectId;
  /** Ровность накатки 0..1: насколько дружно звёзды меняют цвет и гаснут (消え口). */
  even: number;
}
export const MAX_LAYERS = 3;
export const TRAYS = 4;

/** Сечение шара: кольца гнёзд от края к середине. r — доля радиуса. Гнездо 0 вверху (для неба), дальше по часовой, если смотреть на срез. */
export const RINGS = [
  { n: 24, r: 0.88, name: 'Внешний круг', kanji: '親星' },
  { n: 16, r: 0.6, name: 'Средний круг', kanji: '中' },
  { n: 8, r: 0.32, name: 'Сердцевина', kanji: '芯' },
  { n: 1, r: 0, name: 'Середина', kanji: '心' },
] as const;
export const SLOTS = RINGS.reduce((s, r) => s + r.n, 0); // 49
export const EMPTY = -1;
export const slotIndex = (ring: number, i: number) => {
  let s = 0;
  for (let k = 0; k < ring; k++) s += RINGS[k].n;
  const n = RINGS[ring].n;
  return s + (((i % n) + n) % n);
};
/** Гнездо → кольцо, номер в кольце, угол (0 — вверх, по часовой), доля радиуса. */
export function slotPos(slot: number) {
  let ring = 0,
    i = slot;
  while (i >= RINGS[ring].n) i -= RINGS[ring++].n;
  return { ring, i, a: (i / RINGS[ring].n) * Math.PI * 2, r: RINGS[ring].r };
}

/** Хвост на подъёме (曲導). */
export type TailId = 'none' | 'silver' | 'gold' | 'flowers' | 'whistle';
export const TAILS: Record<TailId, { name: string; kanji: string; note: string }> = {
  none: { name: 'Без хвоста', kanji: '無', note: 'шар поднимается в темноте' },
  silver: { name: 'Серебряный', kanji: '銀竜', note: 'тонкая светлая нить' },
  gold: { name: 'Золотой дракон', kanji: '昇竜', note: 'густой искристый след' },
  flowers: { name: 'Малые цветы', kanji: '小花', note: 'по пути распускаются бутоны' },
  whistle: { name: 'Свист', kanji: '笛', note: 'поднимается с тонким свистом' },
};
/** Качество работы, 0..1. Четыре признака, по которым шар судят в Японии. */
export interface Craft {
  /** 盆 — круг: плотность укладки и простукивание. Меньше — раскрытие сплющено и рвано. */
  round: number;
  /** 肩 — прямые лучи: ровность оклейки. Меньше — звёзды сбиваются и выпадают. */
  straight: number;
  /** 消え口 — гаснут разом: ровность накатки. */
  fade: number;
  /** 座り — раскрытие в верхней точке: длина фитиля. 0.5 — точно, меньше — рано, больше — поздно. */
  fuse: number;
}
export interface Shell {
  id: string;
  name: string;
  stars: Star[]; // до TRAYS
  /** Номер партии в stars или EMPTY для каждого гнезда (SLOTS). */
  slots: number[];
  tail: TailId;
  craft: Craft;
  /** Бумага, в которую завёрнут шар: цвет ленты на полке. */
  ribbon: ColorId;
  order?: string;
}

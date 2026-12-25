// Заказы, их проверки и награды. Гейм-дизайнер.
import type { ViewId } from '../core/layout';
import { COLOR_IDS, EFFECT_IDS, TAILS, type ColorId, type EffectId, type Shell, type Star, type TailId } from './schema';
import { PATTERNS, STARS } from './presets';
import { colorShare, colorsOf, count, fuseValue, isPicture, plainRing, ringMain, ringStars, used } from './score';

export interface Check {
  text: string;
  ok(s: Shell): boolean;
}
export interface Order {
  id: string;
  from: string;
  title: string;
  /** Абзацы письма. */
  letter: string[];
  /** Просьба одной строкой: висит на экране, пока идёт работа. */
  wish: string;
  view: ViewId;
  checks: Check[];
  thanks: string[];
  almost: string[];
  /** id готовых партий мастера, подходящих к заказу, не больше TRAYS: ими заказ выполним без накатки. */
  stars?: string[];
}
const has = (s: Shell, c: ColorId, share = 0.12) => colorShare(s, c) >= share;
const filled = (s: Shell, ring: number) => ringStars(s, ring).filter(Boolean).length;
const last = (st: Star) => st.layers[st.layers.length - 1];
/** Первый огонь кольца, если кольцо в основном одноцветное. */
const ringColor = (s: Shell, ring: number) => {
  const m = ringMain(s, ring);
  return m.star && m.share >= 0.6 ? m.star.layers[0] : null;
};
/** Внутри светит иначе, чем снаружи: отличается сердцевина или средний круг. */
const hasCore = (s: Shell) => {
  const a = ringMain(s, 0).star;
  return !!a && filled(s, 0) >= 12 && [1, 2].some(k => (ringMain(s, k).star?.layers ?? a.layers).join() !== a.layers.join());
};
const threeRings = (s: Shell) => {
  const c = [0, 1, 2].map(k => ringColor(s, k));
  return c.every(Boolean) && new Set(c).size === 3;
};
const quiet = (s: Shell) => count(s, st => st.effect === 'crackle') === 0 && s.tail !== 'whistle';

export const ORDERS: Order[] = [
  {
    id: 'ward',
    from: 'Сэйдзи, староста нашего квартала',
    title: 'Красное с золотом',
    letter: [
      'Гэндзо-сан! Завтра лету конец, а в квартале ни одного фонаря без дырки. Заклеим к вечеру.',
      'С тебя первый шар. Простой, круглый, красный с золотом, чтобы и с дальних лотков увидели.',
      'Бабушка Умэ поспорила со мной на арбуз, что ты возьмёшь ученика. Возьми: очень хочется арбуза.',
    ],
    wish: 'Простой круглый шар: красное и золотое.',
    view: 'street',
    checks: [
      { text: 'В шаре есть красный огонь', ok: s => has(s, 'red') },
      { text: 'В шаре есть золотой огонь', ok: s => has(s, 'gold') },
      { text: 'Внешний круг заполнен почти весь', ok: s => filled(s, 0) >= 20 },
    ],
    thanks: [
      'Видели все, даже лапшичник от котла отвернулся. Арбуз делим на троих: тебе самый красный ломоть.',
      'Дети до сих пор рисуют твой шар мелом на мостовой. Заходи за арбузом!',
    ],
    almost: [
      'Красиво, народ хлопал! Но мне бы красное с золотом, поплотнее. Арбуз пока в колодце, остывает.',
      'Праздник открыт, спасибо. А того самого, красного с золотом, квартал ещё подождёт.',
    ],
    stars: ['aka', 'kin', 'yuuyake'],
  },
  {
    id: 'hill',
    from: 'Кэндзи, подмастерье плотника',
    title: 'Для двоих на холме',
    letter: [
      'Мастер, я третье лето собираюсь сказать Ханаэ одну вещь. Весной под вишней не решился, а вишня взяла и отцвела.',
      'Сделайте, пожалуйста, чтобы в небе ещё раз стало розово. И чтобы внутри было своё сердце, другого цвета.',
      'Мы сядем на холме. Когда огонь сменит цвет, я скажу. Если не сменит, опять промолчу, я себя знаю.',
    ],
    wish: 'Розовый огонь, другая сердцевина, звёзды меняют цвет.',
    view: 'hill',
    checks: [
      { text: 'В шаре есть розовый огонь', ok: s => has(s, 'pink') },
      { text: 'Сердцевина другая, чем внешний круг, или видно сердце', ok: s => hasCore(s) || isPicture(s) },
      {
        text: 'Хотя бы треть звёзд меняет цвет на лету',
        ok: s => count(s, st => new Set(st.layers).size > 1) >= Math.max(6, count(s, () => true) / 3),
      },
    ],
    thanks: [
      'Я сказал. Она ответила: «Я ещё весной ждала». Осенью строю дом, вам в нём место у окна.',
      'Ханаэ говорит, что запомнила не слова, а какого цвета был мой нос. Розового. Спасибо вам!',
    ],
    almost: [
      'Красиво было, но я ждал свой знак и не дождался. Можно попросить ещё один?',
      'Я открыл рот, и тут всё погасло. Сделайте ещё, мы посидим. Нам хорошо сидится.',
    ],
    stars: ['sakura', 'kin', 'aka', 'wakaba'],
  },
  {
    id: 'cat',
    from: 'Тиё, семь лет',
    title: 'Микэ в небе',
    letter: [
      'Дядя Гэндзо! Ваш кот Микэ весь август спал у меня в корзине с бельём.',
      'Взрослые говорят, что кошек в небе не бывает. Рыбы бывают, драконы бывают, а кошек нет.',
      'Сделайте, пожалуйста, кошку. Можно рыжую. Если не выйдет, пусть будет что-нибудь с лицом.',
      'И чтобы искрило, как когда её гладишь в темноте.',
    ],
    wish: 'Рисунок в небе, рыжий или золотой, с мерцанием или треском.',
    view: 'window',
    checks: [
      { text: 'Это рисунок, а не просто круги: левая сторона повторяет правую', ok: isPicture },
      { text: 'Есть рыжий: оранжевый или золотой', ok: s => has(s, 'orange', 0.05) || has(s, 'gold', 0.05) },
      { text: 'Хоть несколько звёзд мерцают или трещат', ok: s => count(s, st => st.effect === 'glitter' || st.effect === 'crackle') >= 2 },
    ],
    thanks: [
      'Это была КОШКА! Я всем сказала, что она махнула мне хвостом. Микэ сделал вид, что его это не касается.',
      'Теперь взрослые говорят, что кошки в небе бывают, но редко. Рыбью голову для Микэ прилагаю.',
    ],
    almost: [
      'Папа увидел тыкву. Я сказала, что это кошка отвернулась. Сделаете, чтобы повернулась?',
      'Немножко непохоже. Микэ смотрел не моргая и сказал «мр-р», это значит «ещё раз».',
    ],
    stars: ['andon', 'kin', 'aka', 'shiragiku'],
  },
  {
    id: 'silver',
    from: 'Токико Аоки, с переправы',
    title: 'Белый шар',
    letter: [
      'Гэндзо-сан, пишу коротко. Тридцать лет мой муж водил лодку через эту реку. В этом году веду я.',
      'Он не любил шума. Говорил, что лучший фейерверк тот, после которого слышно воду. Сделайте один белый, без свиста и треска.',
      'Я выключу мотор на середине реки и посижу с ним немного.',
    ],
    wish: 'Белый, серебряный шар. Тихий: без свиста и треска.',
    view: 'boat',
    checks: [
      { text: 'Больше половины звёзд светят серебром', ok: s => colorShare(s, 'silver') >= 0.55 },
      { text: 'Не больше трёх цветов', ok: s => colorsOf(s).length > 0 && colorsOf(s).length <= 3 },
      { text: 'Ни свиста, ни треска', ok: s => used(s).length > 0 && quiet(s) },
    ],
    thanks: [
      'Было слышно воду. Спасибо вам.',
      'Я рассказала ему, как прошло лето. Белый свет долго лежал на реке. Перевоз для вас бесплатный, всегда.',
    ],
    almost: [
      'Спасибо, Гэндзо-сан. Красиво, но это не его шар. Если будет время, попробуйте белее и тише.',
      'Он бы проворчал и попросил другой. Я никуда не тороплюсь, река тоже.',
    ],
    stars: ['shiragiku', 'mizu', 'sakura'],
  },
  {
    id: 'river',
    from: 'Артель рыбаков Мацуды',
    title: 'Огонь, по которому идут домой',
    letter: [
      'Старшина! Мы в последнюю ночь лета возвращаемся с моря затемно.',
      'Устье узкое, вода чёрная, на носу дед Мацуда ругается, как маяк, но не светит.',
      'Нужна золотая ива. Чтобы раскрылась высоко, горела долго и стекала к самой воде. И чтобы подъём было видно.',
      'По ней и пойдём, а рыбу утром занесём.',
    ],
    wish: 'Золотая корона, видная на подъёме, раскрытие точно в вершине.',
    view: 'bridge',
    checks: [
      {
        text: 'Не меньше половины звёзд горят короной',
        ok: s => count(s, st => st.effect === 'kamuro') >= Math.max(8, count(s, () => true) / 2),
      },
      { text: 'Есть золотой огонь', ok: s => has(s, 'gold') },
      { text: 'Шар поднимается с хвостом', ok: s => s.tail !== 'none' },
      { text: 'Раскрылся у верхней точки', ok: s => fuseValue(s.craft.fuse) >= 0.75 },
    ],
    thanks: [
      'Прошли устье как по улице! Дед Мацуда молчал до самого причала. Рыба в ведре у двери.',
      'Золото стекло прямо к створу. Дома были раньше, чем остыл рис. Ведро вернёте, когда съедите.',
    ],
    almost: [
      'Дошли, но пощурились и ткнулись в камыши. Дед просит золота погуще и повыше.',
      'Почти разглядели! Нам бы долгую золотую иву, с хвостом и у самой вершины. Рыба за нами.',
    ],
    stars: ['yanagi', 'kin', 'shiragiku'],
  },
  {
    id: 'master',
    from: 'Записка под чайником, почерк Гэндзо',
    title: 'Восьмислойная сердцевина',
    letter: [
      'Ученику. Вслух не скажу, поэтому пишу. В двадцать лет я задумал шар: три круга, один в другом, и цвет меняется на лету.',
      'Его зовут восьмислойным, хотя слоёв меньше: так говорят, когда красоты много.',
      'Сорок раз пробовал. То сердце уплывёт, то круги слипнутся. Теперь глаз видит, а пальцы не слушают.',
      'Твои слушают. Сделай его за меня. Я зажгу фитиль сам.',
    ],
    wish: 'Три круга трёх цветов, один в другом. Работа ровная во всём.',
    view: 'barge',
    checks: [
      { text: 'Внешний круг, средний и сердцевина видны отдельно, каждый своим цветом', ok: threeRings },
      { text: 'Круги ровные: чужих звёзд почти нет', ok: s => [0, 1, 2].every(k => filled(s, k) > 0 && plainRing(s.slots, k)) },
      { text: 'Внешний круг меняет цвет на лету', ok: s => ringStars(s, 0).filter(st => st && st.layers[0] !== last(st)).length >= 16 },
      { text: 'Круг, лучи и угасание удались', ok: s => s.craft.round >= 0.7 && s.craft.straight >= 0.7 && s.craft.fade >= 0.7 },
    ],
    thanks: [
      'Сорок первый раз. Видишь, что у меня с глазами? Это дым. Дым, говорю.',
      'Вот он какой, оказывается. Я его пятьдесят лет знал, а увидел сегодня. Печать теперь твоя. И таз твой. И кот.',
    ],
    almost: [
      'Почти. Я на этом «почти» полжизни прожил, хорошее место. Завтра попробуем ещё.',
      'Сердце на месте, остальное подтянем. Чай будешь?',
    ],
    stars: ['yuuyake', 'mizu', 'sakura'],
  },
];

// ————— Награды —————
export interface Unlock {
  /** После какого заказа; null — есть с начала. */
  after: string | null;
  colors: ColorId[];
  effects: EffectId[];
  tails: TailId[];
  /** id образцов из PATTERNS. */
  patterns: string[];
  /** Строка мастера при вручении. */
  note: string;
}
/** Награда приходит, когда заказ исполнен. Неисполненный заказ остаётся на столике: пробуй сколько хочешь. */
export const UNLOCKS: Unlock[] = [
  {
    after: null,
    colors: ['red', 'gold', 'yellow', 'green'],
    effects: ['botan', 'kiku'],
    tails: ['none', 'silver'],
    patterns: ['shin', 'target', 'half', 'sectors'],
    note: 'Четыре короба на виду. Остальные заслужим.',
  },
  {
    after: 'ward',
    colors: ['pink', 'silver'],
    effects: [],
    tails: ['flowers'],
    patterns: ['heart', 'flower'],
    note: 'Розовый и серебро. С ними осторожнее: они выдают настроение.',
  },
  {
    after: 'hill',
    colors: ['orange', 'violet'],
    effects: ['glitter', 'crackle'],
    tails: [],
    patterns: ['cat', 'spiral'],
    note: 'Теперь звёзды умеют мерцать и трещать. Как соседи.',
  },
  {
    after: 'cat',
    colors: ['blue', 'aqua'],
    effects: [],
    tails: ['whistle'],
    patterns: ['saturn'],
    note: 'Синий. Самый упрямый цвет, береги его.',
  },
  {
    after: 'silver',
    colors: [],
    effects: ['kamuro'],
    tails: ['gold'],
    patterns: [],
    note: 'Корона горит дольше всех. И золотой дракон на подъём.',
  },
  {
    after: 'river',
    colors: [],
    effects: ['senrin'],
    tails: [],
    patterns: ['yaeshin'],
    note: 'Тысяча цветов. Считать не советую, я пробовал.',
  },
];
export interface Opened {
  colors: Set<ColorId>;
  effects: Set<EffectId>;
  tails: Set<TailId>;
  patterns: Set<string>;
  /** id готовых партий, для которых открыты все цвета и эффект. */
  stars: Set<string>;
}
/** Что открыто при таких выполненных заказах. all — вольная мастерская: открыто всё. */
export function openedBy(done: readonly string[], all = false): Opened {
  const list = UNLOCKS.filter(u => all || u.after === null || done.includes(u.after)),
    colors = new Set(all ? COLOR_IDS : list.flatMap(u => u.colors)),
    effects = new Set(all ? EFFECT_IDS : list.flatMap(u => u.effects));
  return {
    colors,
    effects,
    tails: new Set(all ? (Object.keys(TAILS) as TailId[]) : list.flatMap(u => u.tails)),
    patterns: new Set(all ? PATTERNS.map(p => p.id) : list.flatMap(u => u.patterns)),
    stars: new Set(STARS.filter(s => effects.has(s.effect) && s.layers.every(c => colors.has(c))).map(s => s.id)),
  };
}
/** Следующий невыполненный заказ или null: дальше вольная работа и большой залп. */
export const nextOrder = (done: readonly string[]) => ORDERS.find(o => !done.includes(o.id)) ?? null;
/** Письмо-заглушка для работы без заказа. */
export const FREE = {
  title: 'Вольная работа',
  letter: ['Сегодня без заказа. Все короба открыты, чай на плите, кот не против.', 'Делай, что самому хочется увидеть.'],
  wish: 'Без заказа: что хочется, то и делай.',
} as const;
/** Итог по заказу: какие просьбы выполнены и какой ответ пришёл. Ответ постоянный для одного и того же шара. */
export function answer(o: Order, s: Shell): { ok: boolean[]; full: boolean; text: string } {
  const ok = o.checks.map(c => c.ok(s)),
    full = ok.every(Boolean),
    list = full ? o.thanks : o.almost;
  let h = 0;
  for (const ch of s.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { ok, full, text: list[h % list.length] };
}

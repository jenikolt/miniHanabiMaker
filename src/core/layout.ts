// Карта мира. Метры, +Y вверх. Мастерская стоит в начале координат и смотрит на реку: север = −Z. Меняет только ведущий.
/** indoor — начинка мастерской: ядро само кладёт сюда всё, что декоратор 1 и аниматор ставят в 'workshop'. Издали не рисуется. */
export type AreaId = 'indoor' | 'workshop' | 'yard' | 'town' | 'street' | 'hill' | 'river' | 'barge' | 'boat' | 'bridge' | 'far';
export type StationId = 'pan' | 'engawa' | 'bench' | 'paste' | 'shelf' | 'desk' | 'room';
export type ViewId = 'window' | 'street' | 'hill' | 'roofs' | 'bridge' | 'boat' | 'barge';
export type PoseId = StationId | ViewId | 'title';

/** Высоты земли. */
export const Y = { floor: 0, doma: -0.3, yard: -0.45, street: -1.2, bank: -3, water: -4 } as const;
/** Комната: доски и циновки (восток), земляной пол дома (запад, x < DOMA_X). Высота потолка у стен 2.55, конёк 3.9, видны балки. */
export const ROOM = { x0: -3.8, x1: 3.8, z0: -3, z1: 3, h: 2.55, ridge: 3.9, domaX: -1.3 } as const;
/** Проём на реку: раздвинутые сёдзи, за ним веранда (энгава) до z = −4.3. Открыт целиком, низ — пол веранды y=0, верх 2.45.
 * Навес веранды: от стены y=3.0 до края y=2.7 при z=−4.6, ниже нельзя — закроет раскрытие в небе (вид window). */
export const OPENING = { x0: -0.9, x1: 3.0, y0: 0, y1: 2.45, z: -3 } as const;
export const ENGAWA = { x0: -1.3, x1: 3.8, z0: -4.3, z1: -3 } as const;
/** Двор до z=−9.5, дорога-набережная z −9.5…−14 (уровень street), каменный откос до воды z=−17. */
export const YARD = { x0: -8, x1: 9, z0: -9.5, z1: 6 } as const;
/** Праздничная улица вдоль реки: лотки по южной стороне, перила и река по северной. */
export const STREET = { x0: -110, x1: -9, z0: -14, z1: -8.5, y: Y.street } as const;
export const RIVER = { z0: -270, z1: -17, y: Y.water, x0: -700, x1: 700 } as const;
/** Баржа с мортирами. */
export const BARGE = { x: 0, z: -210, y: -3.2, w: 16, d: 7 } as const;
/** Точка раскрытия шара игрока и опорный радиус раскрытия. */
export const APEX = { x: 0, y: 72, z: -210, r: 52 } as const;
/** Длинный деревянный мост через реку, настил y≈2…5 (выпуклый). */
export const BRIDGE = { x: 125, z0: -270, z1: -14, w: 6, y0: 0.5, y1: 5 } as const;
/** Холм с парой: вершина склона. Поднимается от z≈14 к востоку от города. */
export const HILL = { x: 78, z: 40, y: 24 } as const;
/** Прогулочная лодка-якатабунэ (палуба). */
export const BOAT = { x: 60, z: -85, y: -3.1, yaw: 0.35 } as const;
/** Крыши города: x −170…55, z 14…110; земля повышается от −0.5 до ~6 к югу. Мастерская и двор остаются свободны. */
export const TOWN = { x0: -170, x1: 55, z0: 14, z1: 110 } as const;

export interface Pose {
  eye: [number, number, number];
  look: [number, number, number];
  fov: number;
  near: number;
  /** Пределы поворота от середины: рыскание, тангаж (радианы). */
  limit: [number, number];
  /** Что видно: остальные области выключены. */
  show: AreaId[];
}
const HOME: AreaId[] = ['workshop', 'indoor', 'yard', 'river', 'far', 'barge', 'bridge'],
  ALL: AreaId[] = ['workshop', 'yard', 'town', 'street', 'hill', 'river', 'barge', 'boat', 'bridge', 'far'];
export const POSES: Record<PoseId, Pose> = {
  title: { eye: [2.9, 1.55, 2.5], look: [-0.2, 0.95, -2.2], fov: 58, near: 0.05, limit: [0.35, 0.2], show: HOME },
  room: { eye: [0.55, 1.66, 2.72], look: [-0.05, 0.62, -1.5], fov: 62, near: 0.05, limit: [1.7, 0.6], show: HOME },
  /** Накатка: сидим перед вращающимся тазом, порошки справа. */
  pan: { eye: [-2.55, 1.05, 0.95], look: [-2.55, 0.12, -0.27], fov: 60, near: 0.04, limit: [0.35, 0.25], show: HOME },
  /** Сушка: поддоны на солнце на веранде. */
  engawa: { eye: [1.0, 1.3, -2.3], look: [1.0, 0.05, -3.75], fov: 58, near: 0.04, limit: [0.6, 0.45], show: HOME },
  /** Укладка: чаша-половинка на низком столе, смотрим почти отвесно на срез. */
  bench: { eye: [1.35, 1.12, 0.38], look: [1.35, 0.46, 0.0], fov: 50, near: 0.03, limit: [0.2, 0.15], show: HOME },
  /** Оклейка: готовый шар на соломенном кольце, миска клея, полосы бумаги. */
  paste: { eye: [2.75, 1.02, 0.55], look: [2.75, 0.56, -0.1], fov: 50, near: 0.03, limit: [0.3, 0.2], show: HOME },
  shelf: { eye: [2.1, 1.35, 1.35], look: [3.7, 1.3, 1.35], fov: 56, near: 0.05, limit: [0.5, 0.35], show: HOME },
  /** Письма с заказами: низкий столик посреди комнаты, у границы дома. */
  desk: { eye: [-0.55, 1.1, 1.5], look: [-0.55, 0.36, 0.55], fov: 52, near: 0.04, limit: [0.35, 0.25], show: HOME },
  /** Из глубины комнаты: кот на веранде в рамке сёдзи, река и небо. */
  window: { eye: [0.75, 0.9, -1.75], look: [0.7, 1.9, -5.4], fov: 62, near: 0.05, limit: [0.6, 0.4], show: HOME },
  street: {
    eye: [-46, 0.42, -9.6],
    look: [-30, 7.5, -45],
    fov: 66,
    near: 0.08,
    limit: [1.0, 0.45],
    show: ['street', 'yard', 'river', 'far', 'barge', 'bridge', 'town'],
  },
  hill: { eye: [82.7, 25.75, 47.6], look: [57.5, 35.2, -30], fov: 50, near: 0.15, limit: [0.6, 0.35], show: ALL },
  roofs: { eye: [-38, 33, 92], look: [-14, 36, -60], fov: 54, near: 0.4, limit: [0.7, 0.35], show: ALL },
  bridge: {
    eye: [126.5, 6.4, -96],
    look: [60, 30, -156],
    fov: 66,
    near: 0.08,
    limit: [0.9, 0.45],
    show: ['bridge', 'river', 'far', 'barge', 'boat', 'street', 'yard', 'town', 'hill'],
  },
  boat: {
    eye: [62.5, -1.75, -82.5],
    look: [38, 15, -132.5],
    fov: 70,
    near: 0.05,
    limit: [0.8, 0.5],
    show: ['boat', 'river', 'far', 'barge', 'bridge', 'yard', 'street', 'town'],
  },
  barge: {
    eye: [-6.2, -1.45, -207.2],
    look: [-1.5, 3.2, -210.4],
    fov: 76,
    near: 0.05,
    limit: [0.9, 0.95],
    show: ['barge', 'river', 'far', 'bridge', 'boat', 'yard', 'street', 'town'],
  },
};
export const VIEW_IDS: ViewId[] = ['window', 'street', 'hill', 'roofs', 'bridge', 'boat', 'barge'];
/** Места подвижных вещей: аниматор ставит сюда устройства, декоратор ставит столы под них. */
export const ANCHORS = {
  /** Наклонный медный таз для накатки (диаметр 0.8), ось вращения наклонена на игрока. Центр дна. */
  pan: [-2.55, 0.12, -0.35],
  /** Четыре миски/короба с порошками: дугой справа и слева от таза; аниматор раскладывает 10 цветов полукругом. */
  powders: [-2.55, 0.02, 0.05],
  /** Чаша укладки: центр плоскости среза; радиус среза 0.15; под ней стол, верх y=0.36. */
  bowl: [1.35, 0.52, -0.04],
  /** Четыре лотка со звёздами на столе вокруг чаши (центры). */
  trays: [
    [0.93, 0.36, 0.05],
    [0.99, 0.36, -0.28],
    [1.71, 0.36, -0.28],
    [1.77, 0.36, 0.05],
  ],
  /** Шар на соломенном кольце; радиус шара 0.155; верх стола y=0.36. */
  ball: [2.75, 0.55, -0.12],
  /** Поддоны для сушки на веранде. */
  drying: [1.0, 0.06, -3.75],
  /** Полка готовых шаров: 7 мест вдоль z, y — низ шара. */
  shelf: [3.55, 1.2, 1.35],
  /** Кот: днём на циновке у стола, к вечеру на веранде в проёме. */
  catDay: [0.35, 0, -1.5],
  catWindow: [0.05, 0, -3.65],
  letters: [-0.55, 0.36, 0.55],
  /** Лампа под потолком в закрытом плафоне. */
  lamp: [1.6, 1.95, -0.1],
  couple: [79.5, 24, 41.5],
} as const;

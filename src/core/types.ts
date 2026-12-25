// Контракт между модулями. Меняет только ведущий.
import type * as THREE from 'three';
import type { AreaId, PoseId, StationId, ViewId } from './layout';
import type { Emitter } from './events';
import type { ColorId, EffectId, Shell, Star, TailId } from '../game/schema';
export type { AreaId, PoseId, StationId, ViewId, ColorId, EffectId, TailId, Shell, Star };
/** Модуль сцены. update — каждый кадр: dt секунды, t время сцены. */
export interface Part {
  update?(dt: number, t: number): void;
}
export interface Env {
  /** Время суток: 0 — ясный день, 0.5 — закат, 1 — ночь. Плавно ведёт ядро; игра задаёт цель nightTo. */
  night: number;
  nightTo: number;
  /** Ветер 0..1: занавеска норэн, бумага, фонари, трава, снос дыма. */
  wind: number;
  /** Лампа в мастерской 0..1 (ночью у окна её гасят ради фейерверка). */
  lamp: number;
  /** Фонари улицы, лодки, домов 0..1. */
  lanterns: number;
  /** Ливень недавно прошёл: мокрые камни и крыши 0..1 (зеркальность). */
  wet: number;
}
export interface Quality {
  mobile: boolean;
  level: 0 | 1 | 2;
  shadow: number;
}
export type MatName =
  // дерево и постройка
  | 'cedar'
  | 'cedarDark'
  | 'cypress'
  | 'plank'
  | 'beam'
  | 'bamboo'
  | 'bambooGreen'
  | 'plasterWall'
  | 'earthFloor'
  | 'tatami'
  | 'tatamiEdge'
  | 'shoji'
  | 'thatch'
  | 'roofTile'
  | 'roofRidge'
  | 'stoneWall'
  | 'pavingStone'
  | 'gravel'
  | 'ground'
  | 'grass'
  | 'moss'
  | 'bark'
  | 'leaf'
  | 'leafDark'
  | 'susuki'
  | 'pine'
  // металл, керамика, лак
  | 'copper'
  | 'iron'
  | 'steel'
  | 'brass'
  | 'ceramicWhite'
  | 'ceramicBlue'
  | 'ceramicBrown'
  | 'lacquerRed'
  | 'lacquerBlack'
  | 'tin'
  // бумага, ткань, шнур
  | 'paperKraft'
  | 'paperWashi'
  | 'paperNews'
  | 'paperShell'
  | 'paste'
  | 'rope'
  | 'straw'
  | 'clothIndigo'
  | 'clothRed'
  | 'clothWhite'
  | 'clothGrey'
  | 'zabuton'
  // люди и звери (силуэты и ближние фигуры)
  | 'skin'
  | 'hair'
  | 'yukataA'
  | 'yukataB'
  | 'yukataC'
  | 'yukataD'
  | 'catWhite'
  | 'catBlack'
  | 'catGinger'
  | 'catEye'
  // прочее
  | 'charge'
  | 'glass'
  | 'glassFrost'
  | 'mortar'
  | 'sandbag'
  | 'rubber'
  | 'hullWood'
  | 'foodA'
  | 'foodB'
  // светящееся (яркость следует за env.lamp или env.lanterns)
  | 'glowLamp'
  | 'glowLantern'
  | 'glowLanternRed'
  | 'glowWindow'
  | 'ember';
export interface Mats {
  /** Общий материал. Не изменять, нужна особая версия — clone() (отблески залпа в клоне сохраняются). */
  get(name: MatName): THREE.Material;
  /** Матовый материал сухого порошка/слоя звезды. */
  powder(c: ColorId): THREE.Material;
}
export interface Assets {
  /** Копия модели Blender (геометрия общая, материалы библиотечные). Нет модели — коробка и предупреждение. */
  model(name: string): THREE.Group;
  has(name: string): boolean;
  /** Текстура assets/textures/<имя> без расширения, или null. */
  texture(name: string): THREE.Texture | null;
  /** Адрес файла для fetch (в автономной сборке — data:). path от корня assets, например 'audio/lift.mp3'. */
  url(path: string): string;
}
/** Точка, на которую можно нажать. */
export interface Hotspot {
  id: string;
  pos: THREE.Vector3;
  label: string | (() => string);
  /** Из каких поз видна. */
  from: PoseId[];
  enabled?: () => boolean;
  marked?: () => boolean;
  onUse(): void;
}
/** Обработчик жестов текущего шага. Координаты — пиксели экрана; ray — луч из камеры. */
export interface Gesture {
  down?(p: Pointer): void;
  move?(p: Pointer): void;
  up?(p: Pointer): void;
  /** Наведение мышью без нажатия. */
  hover?(p: Pointer): void;
  wheel?(d: number): void;
  key?(code: string, down: boolean): boolean | void;
}
export interface Pointer {
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** Секунды с нажатия и путь в пикселях. */
  t: number;
  dist: number;
  ray: THREE.Raycaster;
}

/** Устройства мастерской. Делает аниматор, вызывает игра. Обещание выполняется с концом анимации. */
export interface Entities {
  /** Таз для накатки: внутри катаются ~150 звёзд (InstancedMesh). */
  pan: {
    /** Новая партия: голые зёрна-затравки. */
    reset(): void;
    /** Скорость вращения 0..1 и наклон: звёзды пересыпаются, звук делает игра по этому же числу. */
    spin(k: number): void;
    /** Брызги клейстера кистью: 0..1 влажность (блеск звёзд). */
    wet(k: number): void;
    /** Щепоть порошка летит в таз из миски. */
    pour(c: ColorId): Promise<void>;
    /** Вид звёзд: слои снаружи внутрь, рост 0..1, комковатость 0..1 (плохая накатка — неровные). */
    stars(layers: ColorId[], grow: number, lumpy: number): void;
    /** Звёзды высыпаются в лоток. */
    empty(): Promise<void>;
    /** Мировая точка миски цвета c (для нажатия и подписи). */
    powderAt(c: ColorId): THREE.Vector3;
    /** Крупная половинка звезды в разрезе над тазом: слои видны кольцами; null — убрать. */
    section(layers: ColorId[] | null, grow?: number): void;
  };
  /** Чаша укладки. Срез в плоскости y = ANCHORS.bowl.y; гнездо 0 — дальний от игрока край (на небе это верх), по часовой. */
  bowl: {
    reset(): void;
    /** Лотки вокруг чаши наполняются партиями. */
    trays(stars: Star[]): void;
    /** Активный лоток приподнят/подсвечен. */
    select(tray: number): void;
    /** Поставить звезду (перелетает из лотка) или убрать (null). instant — без полёта. */
    set(slot: number, star: Star | null, instant?: boolean): void;
    /** Подсветка гнёзд, куда ляжет следующая звезда. */
    hint(slots: number[]): void;
    /** Луч → гнездо или лоток. */
    pick(ray: THREE.Raycaster): { slot?: number; tray?: number } | null;
    /** Насыпать разрывной заряд (зёрна на рисовой шелухе) между кольцами: 0..1. */
    charge(k: number): Promise<void>;
    /** Стук деревянной колотушкой по краю: чаша вздрагивает, звёзды садятся плотнее. */
    tap(angle: number): void;
    /** Накрыть второй половиной и соединить; чаша превращается в шар и переезжает на стол оклейки. */
    close(): Promise<void>;
  };
  /** Шар на оклейке. */
  ball: {
    show(on: boolean): void;
    /** Поворот шара пальцем, радианы экрана. */
    turn(dx: number, dy: number): void;
    /** Приклеить полосу в точке луча: возвращает прибавку покрытия 0..1 (0 — мимо или уже гладко там). */
    strip(ray: THREE.Raycaster): number;
    /** Плавно повернуть шар самым большим просветом к игроку. */
    next?(): void;
    /** Разгладить ладонью в точке луча. */
    press(ray: THREE.Raycaster): number;
    /** Доля оклеенной поверхности 0..1 и равномерность 0..1. */
    state(): { cover: number; even: number };
    /** Лента, бирка с именем, фитиль и хвост: вид готового шара. */
    finish(shell: Shell): Promise<void>;
    /** Готовый шар улетает на полку. */
    toShelf(place: number): Promise<void>;
    reset(): void;
  };
  /** Поддоны на веранде: партия сохнет; k 0..1 — от мокрой к сухой. */
  drying(stars: Star[], k: number): void;
  /** Готовые шары на полке. */
  shelf(shells: Shell[]): void;
  shelfAt(place: number): THREE.Vector3;
  /** Кот: место и настроение; pet — погладить (мурчит). Сам моргает, следит за вспышками, прижимает уши при громе. */
  cat: { go(where: 'day' | 'window'): void; pet(): Promise<void>; at(): THREE.Vector3 };
  /** Мастер у мортир (баржа): поджигает фитиль, пригибается. */
  master: { light(): Promise<void> };
  /** Пара на холме: 0 сидят порознь, 1 она кладёт голову ему на плечо. */
  couple(k: number): void;
}
/** Светящееся облако раскрытия: по нему светят лампы и блестят поверхности. */
export interface Glow {
  pos: THREE.Vector3;
  color: THREE.Color;
  /** Сила 0..~1.5 с учётом затухания; 0 — гнездо свободно. */
  power: number;
  /** Текущий радиус шара огня, м. */
  radius: number;
}
export type StarmineId = 'fan' | 'comets' | 'peonies' | 'willows' | 'silver' | 'thousand' | 'niagara' | 'crown';
export interface Fire {
  /** Всегда GLOWS штук, заранее созданы; отсортированы: [0] самое яркое. */
  glows: Glow[];
  /** Подъём шара и раскрытие. facing — точка, к которой обращён рисунок (обычно камера). Обещание burst — момент раскрытия, done — всё погасло. */
  launch(o: { shell: Shell; from?: THREE.Vector3; apex?: THREE.Vector3; radius?: number; facing?: THREE.Vector3; rise?: number }): {
    burst: Promise<void>;
    done: Promise<void>;
  };
  /** Готовые связки для финала. x — сдвиг вдоль реки, sec — длительность. */
  starmine(id: StarmineId, o?: { x?: number; sec?: number; color?: ColorId; color2?: ColorId; power?: number }): Promise<void>;
  /** Тёплый огонёк фитиля и вспышка у мортиры. */
  flash(pos: THREE.Vector3): void;
  /** Сколько частиц живо (0 — небо пустое, можно экономить). */
  active: number;
  clear(): void;
}
export const GLOWS = 4;
export type SoundName =
  // накатка
  | 'powder'
  | 'brush'
  | 'starsPour'
  | 'layerDone'
  // укладка
  | 'starPut'
  | 'starTake'
  | 'traySelect'
  | 'charge'
  | 'tap'
  | 'close'
  // оклейка
  | 'paste'
  | 'strip'
  | 'press'
  | 'cord'
  | 'brushWrite'
  | 'shelfPut'
  // комната
  | 'cat'
  | 'purr'
  | 'letter'
  | 'step'
  | 'shoji'
  | 'windChime'
  | 'bell'
  | 'kettle'
  | 'lampOff'
  // река и праздник
  | 'match'
  | 'fuse'
  | 'crowdOoh'
  | 'crowdCheer'
  | 'applause'
  | 'tamaya'
  // интерфейс
  | 'click'
  | 'open'
  | 'back'
  | 'good'
  | 'done'
  | 'stamp';
export type LoopName = 'pan' | 'panStars' | 'purrLoop' | 'fuseLoop';
export interface AudioApi {
  /** По первому касанию: iOS. */
  unlock(): void;
  setVolume(kind: 'all' | 'music' | 'fire', v: number): void;
  play(n: SoundName, o?: { pos?: THREE.Vector3; gain?: number; rate?: number }): void;
  loop(n: LoopName, k: number): void;
  /** Музыка: day — тихая в мастерской, evening — перед праздником, show — финал ~75 с, null — тишина. */
  music(m: 'day' | 'evening' | 'show' | null): void;
}
export interface Panel {
  close(): void;
  root: HTMLElement;
}
export interface UI {
  toast(text: string, ms?: number): void;
  /** Реплика мастера внизу экрана. */
  say(text: string, ms?: number): Promise<void>;
  panel(o: { title: string; body: HTMLElement; wide?: boolean; onClose?: () => void }): Panel;
  fade(on: boolean, ms?: number): Promise<void>;
  readonly panelOpen: boolean;
}
/** Камера: позы, переходы, осмотр пальцем или мышью. */
export interface Rig {
  pose: PoseId;
  readonly moving: boolean;
  /** fade — через затемнение (далёкие места). */
  go(p: PoseId, o?: { instant?: boolean; sec?: number }): Promise<void>;
  look(dx: number, dy: number): void;
  zoom(k: number): void;
  /** Толчок от залпа, 0..1. */
  shake(k: number): void;
}
export interface Events {
  pose: { from: PoseId; to: PoseId };
  ui: { kind: 'open' | 'close' | 'click' };
  /** Залпы: звук и камера считают задержку по расстоянию сами (скорость звука). */
  lift: { pos: THREE.Vector3; power: number; whistle: boolean };
  burst: { pos: THREE.Vector3; power: number; color: THREE.Color; effect: EffectId };
  crackle: { pos: THREE.Vector3; power: number; sec: number };
  step: { id: 'roll' | 'dry' | 'pack' | 'paste' | 'show' | 'home' };
  /** Готов шар; запущен шар. */
  shell: { what: 'made' | 'fired'; shell: Shell };
}
export interface Ctx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  /** Корень области; неподвижное содержимое склеивается по материалам после сборки. */
  group(a: AreaId): THREE.Group;
  env: Env;
  quality: Quality;
  mats: Mats;
  assets: Assets;
  rig: Rig;
  entities: Entities;
  fire: Fire;
  audio: AudioApi;
  ui: UI;
  events: Emitter<Events>;
  hotspots: { add(h: Hotspot): Hotspot; remove(id: string): void; clear(prefix: string): void };
  /** Обработчик жестов шага; null — обычный осмотр. */
  gesture: Gesture | null;
  /** Сдвинулось то, что отбрасывает тень в мастерской. Дорого, не каждый кадр. */
  shadowsDirty(): void;
  save: { get<T>(k: string, d: T): T; set(k: string, v: unknown): void; clear(): void };
  qa: boolean;
}

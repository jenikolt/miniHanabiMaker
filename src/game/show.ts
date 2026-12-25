// Программа большого залпа: шары игрока солируют, связки держат фон. Гейм-дизайнер.
// Сетка времени общая с музыкой: src/audio/show-map.ts (такт 2.5 с). Раскрытия стоят на ударах, пуск раньше на время подъёма.
import type { StarmineId } from '../core/types';
import { BAR, BEAT, SHOW_LAST } from '../audio/show-map';
import type { ColorId, Shell } from './schema';
import { colorsOf, ringMain } from './score';

export interface Cue {
  /** Секунда от начала музыки. Для shell — момент ПУСКА; раскрытие в t + rise. */
  t: number;
  kind: 'shell' | 'starmine' | 'say' | 'crowd';
  /** Номер в массиве shells. */
  shell?: number;
  id?: StarmineId;
  /** Сдвиг вдоль реки, м. */
  x?: number;
  sec?: number;
  color?: ColorId;
  color2?: ColorId;
  /** Размер и яркость: 1 — обычная. */
  power?: number;
  /** say — слова мастера; crowd — имя звука: crowdOoh, crowdCheer, applause, tamaya. */
  text?: string;
  /** Подъём шара, с: передать в fire.launch({ rise }). */
  rise?: number;
}
export type CrowdSound = 'crowdOoh' | 'crowdCheer' | 'applause' | 'tamaya';
export const RISE = BAR;
/** Сколько секунд проходит от вызова связки до её первого раскрытия (src/fire/starmine.ts): связку зовём раньше удара на столько же. */
const LEAD: Record<StarmineId, number> = {
  fan: 0,
  comets: 0,
  peonies: 1.9,
  willows: 2.1,
  silver: 2,
  thousand: 2.15,
  niagara: 0,
  crown: 3,
};

/** Такты, в которые раскрываются солисты. 16 — перед тишиной, 23 — первый шар лета ещё раз в кульминации, 28 — последний общий удар. */
const SOLO: Record<number, number[]> = {
  1: [2, 12, 28],
  2: [2, 8, 16, 23, 28],
  3: [2, 8, 16, 23, 28],
  4: [2, 6, 12, 16, 23, 28],
  5: [2, 6, 10, 13, 16, 23, 28],
  6: [2, 5, 8, 11, 14, 16, 23, 28],
  7: [2, 4, 6, 9, 12, 14, 16, 23, 28],
};
/** Две главные краски шара: внешний круг и то, что с ним спорит. */
function pair(s: Shell | undefined): [ColorId, ColorId] {
  if (!s) return ['gold', 'silver'];
  const a = ringMain(s, 0).star?.layers[0] ?? colorsOf(s)[0] ?? 'gold',
    b = colorsOf(s).find(c => c !== a) ?? (a === 'gold' ? 'red' : 'gold');
  return [a, b];
}

/**
 * Финал. Порядок шаров — порядок изготовления, последний закрывает праздник. Если шаров меньше, чем мест, первые выходят ещё раз.
 * Возвращает реплики и залпы по возрастанию времени.
 */
export function programme(shells: Shell[]): Cue[] {
  const all = shells.slice(-7),
    shift = shells.length - all.length,
    n = all.length,
    cues: Cue[] = [];
  /** bar и beat — когда связка раскроется; sec — полная длительность (у каждой связки своя нижняя граница, см. starmine.ts). */
  const mine = (bar: number, beat: number, id: StarmineId, sec: number, o: Partial<Cue> = {}) =>
    cues.push({ t: bar * BAR + beat * BEAT - LEAD[id], kind: 'starmine', id, x: 0, power: 0.8, ...o, sec });
  const crowd = (bar: number, beat: number, text: CrowdSound) =>
    cues.push({ t: bar * BAR + beat * BEAT, kind: 'crowd', text, power: text === 'crowdOoh' ? 0.5 : 0.9 });
  const say = (bar: number, beat: number, text: string) => cues.push({ t: bar * BAR + beat * BEAT, kind: 'say', text });

  // Солисты: каждый шар хотя бы раз, последний — на общем последнем ударе.
  const bars = SOLO[n] ?? [];
  bars.forEach((bar, k) => {
    const lastOne = k === bars.length - 1,
      i = lastOne ? n - 1 : bar === 23 ? 0 : k % n;
    // В паузе «дыхания» шар поднимается один, в тишине.
    cues.push({ t: bar * BAR - RISE, kind: 'shell', shell: shift + i, x: 0, power: lastOne ? 1.25 : 1, rise: RISE });
  });
  /** Краски связки берём у шаров по очереди: небо остаётся в палитре игрока. */
  const tone = (k: number): Partial<Cue> => {
    const [a, b] = pair(n ? all[(k + n) % n] : undefined);
    return { color: a, color2: b };
  };

  // Связки стоят по сторонам от солиста: его рисунок в середине неба ничто не закрывает.
  // call: барабан и темнота, в конце дробь комет
  say(0, 0.5, 'Ну, лето. Провожаем.');
  crowd(2, 2, 'crowdOoh');
  mine(3, 1, 'comets', 3.6, { ...tone(0), power: 0.5 });
  // join: ровный шаг
  mine(4, 2, 'fan', 5, { ...tone(0), x: 70, power: 0.6 });
  mine(7, 0, 'peonies', 5.5, { ...tone(1), x: -80, power: 0.6 });
  crowd(7, 0, 'tamaya');
  // gather: волны слева и справа
  mine(11, 0, 'silver', 6, { x: 75, power: 0.7, color: 'silver', color2: tone(2).color });
  crowd(13, 0, 'crowdOoh');
  mine(13, 2, 'thousand', 5, { ...tone(3), x: -70, power: 0.65 });
  mine(15, 0, 'comets', 3.6, { ...tone(4), power: 0.7 });
  // breath: последний отзвук, тишина над водой
  crowd(17, 0, 'crowdOoh');
  say(17, 2.5, 'Слышно воду. Хорошо.');
  // climb: ниагара с моста, поверх неё золотые ивы; к дроби на 55-й секунде кометы
  mine(19, 0, 'niagara', 21, { power: 1, color: 'silver', color2: 'gold' });
  mine(19, 2, 'fan', 4.5, { ...tone(5), power: 0.8 });
  mine(20, 0, 'willows', 7, { x: 40, power: 0.8, color: 'gold', color2: 'orange' });
  mine(22, 0, 'comets', 4.6, { ...tone(0), power: 0.9 });
  crowd(22, 2, 'tamaya');
  // crown: общие удары, стороны меняются
  mine(23, 0, 'peonies', 5.5, { ...tone(1), x: -50, power: 1 });
  mine(25, 0, 'thousand', 6, { ...tone(2), x: 30, power: 1 });
  crowd(26, 0, 'crowdCheer');
  mine(26, 0, 'silver', 4.5, { x: -40, power: 1, color: 'silver', color2: 'gold' });
  mine(27, 0, 'comets', 4, { ...tone(n - 1), power: 1 });
  // tail: на последнем ударе шар игрока, через такт над ним раскрывается золотая корона и стекает к воде
  mine(SHOW_LAST / BAR + 1, 0, 'crown', 12, { power: 1.1, color: 'gold', color2: 'gold' });
  crowd(29, 2, 'crowdCheer');
  crowd(30, 2, 'applause');
  return cues.sort((a, b) => a.t - b.t);
}

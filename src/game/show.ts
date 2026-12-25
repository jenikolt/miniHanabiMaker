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
/** Сколько раскрытий одновременно видно от связки: запас для предела в 10. */
export const LOAD: Record<StarmineId, number> = { fan: 1, comets: 1, peonies: 3, willows: 3, silver: 2, thousand: 4, niagara: 1, crown: 3 };
/** Сколько секунд небо занято шаром после раскрытия. */
export const SHELL_GLOW = 4;

/** Такты, в которые раскрываются солисты: до тишины, после неё и самый последний. */
const SOLO: Record<number, number[]> = {
  1: [2, 12, 28],
  2: [2, 8, 16, 28],
  3: [2, 8, 16, 28],
  4: [2, 6, 12, 16, 28],
  5: [2, 6, 10, 13, 16, 28],
  6: [2, 5, 8, 11, 14, 16, 28],
  7: [2, 4, 6, 9, 12, 14, 16, 28],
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
  const mine = (bar: number, beat = 0, id: StarmineId, o: Partial<Cue> = {}) =>
    cues.push({ t: bar * BAR + beat * BEAT, kind: 'starmine', id, x: 0, sec: BAR, power: 0.8, ...o });
  const crowd = (bar: number, beat: number, text: CrowdSound) =>
    cues.push({ t: bar * BAR + beat * BEAT, kind: 'crowd', text, power: text === 'crowdOoh' ? 0.5 : 0.9 });
  const say = (bar: number, beat: number, text: string) => cues.push({ t: bar * BAR + beat * BEAT, kind: 'say', text });

  // Солисты: каждый шар хотя бы раз, последний — на общем последнем ударе.
  const bars = SOLO[n] ?? [];
  bars.forEach((bar, k) => {
    const lastOne = k === bars.length - 1,
      i = lastOne ? n - 1 : k % n;
    // В паузе «дыхания» шар поднимается один, в тишине.
    cues.push({ t: bar * BAR - RISE, kind: 'shell', shell: shift + i, x: 0, power: lastOne ? 1.25 : 1, rise: RISE });
  });
  /** Краски связки берём у шаров по очереди: небо остаётся в палитре игрока. */
  const tone = (k: number): Partial<Cue> => {
    const [a, b] = pair(n ? all[k % n] : undefined);
    return { color: a, color2: b };
  };

  // call: барабан и темнота
  say(0, 0.5, 'Ну, лето. Провожаем.');
  crowd(2, 2, 'crowdOoh');
  mine(3, 1, 'comets', { ...tone(0), x: -35, sec: 1.9, power: 0.5 });
  // join: ровный шаг, связки по сторонам от солиста
  mine(4, 2, 'fan', { ...tone(0), x: 45, sec: 3, power: 0.6 });
  mine(6, 2.5, 'peonies', { ...tone(1), x: -55, sec: 3, power: 0.6 });
  crowd(7, 0, 'tamaya');
  mine(8, 2.5, 'fan', { ...tone(2), x: 0, sec: 2.5, power: 0.65 });
  // gather: волны по два такта
  mine(10, 2.5, 'peonies', { ...tone(3), x: 50, sec: 3.5, power: 0.7 });
  mine(12, 2.5, 'silver', { x: -50, sec: 3, power: 0.7, color: 'silver' });
  crowd(13, 0, 'crowdOoh');
  mine(14, 2.5, 'thousand', { ...tone(4), x: 40, sec: 2.6, power: 0.7 });
  // breath: последний отзвук, тишина над водой
  crowd(17, 0, 'crowdOoh');
  say(17, 2.5, 'Слышно воду. Хорошо.');
  // climb: ниагара с моста, сперва одна, потом поверх неё огонь
  mine(19, 0, 'niagara', { x: 0, sec: 13, power: 1, color: 'silver' });
  mine(20, 0, 'comets', { ...tone(5), x: -40, sec: 2.5, power: 0.75 });
  mine(21, 0, 'willows', { x: 45, sec: 2.5, power: 0.8, color: 'gold' });
  mine(22, 0, 'fan', { ...tone(0), x: 0, sec: 2.5, power: 0.9 });
  crowd(22, 2, 'tamaya');
  // crown: общие удары, стороны меняются
  mine(23, 0, 'peonies', { ...tone(0), x: -50, sec: 2.5, power: 1 });
  mine(23, 2, 'peonies', { ...tone(1), x: 50, sec: 2.5, power: 1 });
  mine(24, 2, 'thousand', { ...tone(2), x: 0, sec: 2.5, power: 1 });
  mine(25, 2, 'willows', { x: -45, sec: 2.5, power: 1, color: 'gold' });
  crowd(26, 0, 'crowdCheer');
  mine(26, 2, 'silver', { x: 45, sec: 2.2, power: 0.9, color: 'silver' });
  // tail: шар игрока и золотая корона последним общим ударом
  cues.push({ t: SHOW_LAST, kind: 'starmine', id: 'crown', x: 0, sec: 6, power: 1.2, color: 'gold', color2: 'gold' });
  crowd(29, 2, 'crowdCheer');
  crowd(30, 0, 'applause');
  return cues.sort((a, b) => a.t - b.t);
}

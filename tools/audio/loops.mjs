// Длящиеся звуки: таз, кот, фитиль и фон мест. Готовая петля бесшовна (lib.mjs: seamless или сложение по кругу).
import { dB, edges, filter, flatten, level, load, mix, onset, reverb, seeded, speed } from './lib.mjs';
const hp = f => `highpass=f=${f}`,
  lp = f => `lowpass=f=${f}`;
/** Сложить слои по кругу длины L: хвосты переходят через шов. */
function ringMix(layers, sr, L) {
  const n = Math.round(L * sr),
    y = new Float32Array(n);
  for (const { x, at, g = 1 } of layers) for (let i = 0, o = Math.round(at * sr); i < x.length; i++) y[(o + i) % n] += x[i] * g;
  return y;
}
/** Медный отклик таза: удары звёзд возбуждают стенку. */
const COPPER = [
    'equalizer=f=430:t=q:w=6:g=7',
    'equalizer=f=1130:t=q:w=9:g=6',
    'equalizer=f=2070:t=q:w=12:g=5',
    'equalizer=f=3350:t=q:w=14:g=3',
    lp(6500),
  ].join(','),
  /** Одиночные удары сухих шариков. */
  grains = sr =>
    [
      ['beansGlass', 1.35, 1.42],
      ['beansGlass', 6.66, 6.74],
      ['beansGlass', 13.82, 13.88],
      ['beansGlass', 1.55, 1.66],
      ['marbleFloor', 0.43, 0.55],
      ['bowlMarble', 14.25, 14.4],
      ['bowlMarble', 41.75, 41.85],
      ['woodBlock', 0.91, 0.97],
    ].map(([f, a, b]) => {
      const x = load(f, a, b, sr, `${hp(250)},${lp(7000)}`);
      return level(edges(x.slice(Math.round(onset(x, sr) * sr)), sr, 0.0005, 0.03), sr, -20, 0.012);
    });
/** Звёзды пересыпаются по меди. perSec — ударов в секунду; звёзды идут волнами: поднялись по стенке — скатились. */
function tumble(sr, L, perSec, waves, seed) {
  const r = seeded(seed),
    g = grains(sr),
    layers = [];
  for (let t = 0; t < L; t += -Math.log(1 - r()) / perSec) {
    const w = 0.5 + 0.5 * Math.sin((2 * Math.PI * waves * t) / L);
    if (r() > 0.25 + 0.75 * w) continue;
    layers.push({ x: speed(g[Math.floor(r() * g.length)], sr, 0.5 + r() * 0.4), at: t, g: dB(-16 * r()) * (0.6 + 0.4 * w) });
  }
  return ringMix(layers, sr, L);
}
/** Фильтр по кругу: прогоняем три оборота, берём средний. */
function around(x, sr, af) {
  const y = new Float32Array(x.length * 3);
  for (let i = 0; i < 3; i++) y.set(x, i * x.length);
  return filter(y, sr, af).slice(x.length, x.length * 2);
}
export const LOOPS = {
  // деревянная рама и ось: мерный ход, медь гудит еле слышно
  pan: {
    kbps: 56,
    sr: 32000,
    db: -26,
    exact: true,
    make: sr => {
      const T = 1.5,
        n = 4,
        roll = level(flatten(load('bowlMarble', 20, 36, sr, `${hp(60)},${lp(420)}`), sr, 0.8), sr, -24, 1),
        L = T * n,
        bed = new Float32Array(Math.round(L * sr)),
        f = Math.round(0.8 * sr);
      for (let i = 0; i < bed.length; i++) {
        const k = i < f ? Math.sin(((Math.PI / 2) * i) / f) : 1;
        bed[i] = roll[i] * k + (i < f ? roll[bed.length + i] * Math.cos(((Math.PI / 2) * i) / f) : 0);
        bed[i] *= 0.8 + 0.2 * Math.sin((2 * Math.PI * i) / (T * sr));
      }
      const layers = [{ x: bed, at: 0 }];
      for (let i = 0; i < n; i++) {
        const a = [3.0, 10.1, 17.2, 24.4][i],
          squeak = level(edges(load('floorSqueak', a, a + 0.7, sr, `${hp(180)},${lp(1800)}`), sr, 0.08, 0.3), sr, -33 - (i % 2) * 3),
          knock = level(edges(load('woodImpacts', 19.02, 19.12, sr, lp(700)), sr, 0.002, 0.06), sr, -29 - (i % 3) * 2);
        layers.push({ x: squeak, at: i * T + 0.3 }, { x: knock, at: i * T + 0.02 }, { x: knock, at: i * T + 0.78, g: 0.6 });
      }
      return ringMix(layers, sr, L);
    },
  },
  // медленно: слышно каждую звезду
  panSlow: { kbps: 64, sr: 32000, db: -24, exact: true, make: sr => around(tumble(sr, 7, 42, 5, 24), sr, COPPER) },
  // быстро: шелестящая лавина поверх отдельных ударов
  panFast: {
    kbps: 64,
    sr: 32000,
    db: -22,
    L: 7,
    make: sr => {
      const wash = level(flatten(load('beansPlastic', 95, 107, sr, `afftdn=nr=8:nf=-50,${hp(220)},${lp(7000)}`), sr, 0.5), sr, -24, 1),
        t = tumble(sr, 9, 170, 8, 71),
        one = level(t, sr, -23, 1);
      return filter(mix([{ x: speed(wash, sr, 0.86) }, { x: one }, { x: one, at: 9 }], sr, 12), sr, COPPER);
    },
  },
  purrLoop: { kbps: 40, sr: 32000, L: 7, db: -26, f: 'purr2', a: 7.6, b: 17, af: `afftdn=nr=14:nf=-52,${hp(25)},${lp(2200)}`, flat: 0.35 },
  fuseLoop: { kbps: 56, sr: 32000, L: 6, db: -24, f: 'fuse3', a: 3.6, b: 10.8, af: `${hp(250)},${lp(11000)}`, flat: 0.7 },
  // храм Хиэ в Токио, цикады
  cicada: { kbps: 48, sr: 32000, L: 13, db: -26, f: 'hieCicada', a: 28, b: 52, af: `${hp(1900)},${lp(12000)}`, flat: 0.3 },
  birds: {
    kbps: 48,
    sr: 32000,
    L: 14,
    db: -30,
    make: sr =>
      mix(
        [
          { x: level(load('sparrow', 3, 19, sr, hp(1600)), sr, -30, 2) },
          { x: level(load('silenceJp', 13, 29, sr, `${hp(700)},${lp(6000)}`), sr, -34, 2) },
          { x: level(load('swifts', 118, 134, sr, `${hp(2600)}`), sr, -36, 2) },
        ],
        sr,
      ),
  },
  river: { kbps: 40, sr: 24000, L: 12, db: -26, f: 'smallRiver', a: 50, b: 80, af: `${hp(140)},${lp(3800)}`, flat: 0.4 },
  lap: { kbps: 48, sr: 32000, L: 15, db: -26, f: 'boatLap', a: 38, b: 66, af: `${hp(90)},${lp(6000)}`, flat: 0.25 },
  // ночные насекомые Касивы и ровный хор сверчков
  crickets: {
    kbps: 56,
    sr: 32000,
    L: 14,
    db: -28,
    make: sr =>
      mix(
        [
          { x: level(load('kashiwa', 22, 40, sr, `${hp(2000)},${lp(9000)}`), sr, -29, 2) },
          { x: level(load('crickets', 4, 22, sr, `${hp(2000)},${lp(7000)}`), sr, -33, 2) },
        ],
        sr,
      ),
  },
  frogs: { kbps: 40, sr: 24000, L: 9, db: -30, f: 'frogsCrick', a: 20, b: 38, af: `${hp(700)},${lp(4500)}`, k: 0.86, flat: 0.2 },
  // японская толпа у ворот храма и гул праздника
  crowd: {
    kbps: 48,
    sr: 24000,
    L: 17,
    db: -25,
    make: sr =>
      mix(
        [
          { x: level(flatten(load('kiyomizu', 1, 21, sr, `${hp(170)},${lp(5500)}`), sr, 0.4), sr, -27, 2) },
          { x: level(flatten(load('festWalla', 3, 23, sr, `${hp(170)},${lp(4200)}`), sr, 0.3), sr, -28, 2) },
          { x: level(load('gateWalk', 0.3, 19.8, sr, `${hp(250)},${lp(4500)}`), sr, -33, 2) },
        ],
        sr,
      ),
  },
  sizzle: { kbps: 56, sr: 32000, L: 6, db: -27, f: 'sizzle1', a: 4, b: 20, af: `${hp(350)},${lp(9000)}`, flat: 0.4 },
  grass: { kbps: 40, sr: 24000, L: 13, db: -27, f: 'windGrass2', a: 1, b: 26, af: `${hp(110)},${lp(5000)}`, flat: 0.15 },
  // маятник: ровный ход из живых ударов
  clock: {
    kbps: 40,
    sr: 24000,
    db: -36,
    exact: true,
    make: sr => {
      const T = 0.72,
        layers = [0, 1, 2, 3, 4, 5].map(i => {
          const x = load('clock', 1.6 + i, 1.95 + i, sr, `${hp(300)},${lp(4200)}`);
          return {
            x: level(edges(x.slice(Math.round(onset(x, sr) * sr)), sr, 0.001, 0.15), sr, i % 2 ? -23 : -20, 0.03),
            at: i * T + 0.02,
          };
        });
      return ringMix(layers, sr, T * 6);
    },
  },
};

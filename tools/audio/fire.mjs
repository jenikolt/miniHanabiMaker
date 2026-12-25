// Звук залпа: слои для набора fire.mp3. Настоящие записи фейерверков; синтезированы только низкий толчок под ударом и звон в ушах.
import { dB, edges, filter, flatten, level, load, mix, onset, reverb, scale, seeded, speed } from './lib.mjs';
const hp = f => `highpass=f=${f}`,
  lp = f => `lowpass=f=${f}`;
/** Кусок записи, выровненный по первому удару. */
function hit(f, a, b, sr, af) {
  const x = load(f, a, b, sr, af);
  return x.slice(Math.round(onset(x, sr) * sr));
}
/** Толчок в грудь: падающий тон, без щелчка. */
function push(sr, from, to, dur) {
  const y = new Float32Array(Math.round(dur * sr));
  let ph = 0;
  for (let i = 0; i < y.length; i++) {
    const t = i / sr;
    ph += (2 * Math.PI * (to + (from - to) * Math.exp(-t / 0.05))) / sr;
    y[i] = Math.sin(ph) * Math.min(1, t / 0.004) * Math.exp(-t / (dur * 0.28));
  }
  return y;
}
/** Раскрытия: [запись, начало, конец, частота толчка]. */
const BURSTS = [
  ['fwBlow', 0, 2.6, 46],
  ['fwHanabi', 33.26, 35.4, 52],
  ['fwShells', 6.5, 9.0, 55],
  ['fwHanabi', 10.92, 12.5, 48],
  ['fwBegun', 14.1, 15.6, 50],
  ['fwShells', 9.27, 10.5, 58],
  ['fwBegun', 16.06, 17.3, 44],
  ['fwAmb', 0.72, 1.42, 54],
];
export const boom = sr =>
  BURSTS.map(([f, a, b, hz], i) => {
    const x = edges(hit(f, a, b, sr, `${hp(28)},${lp(9000)}`), sr, 0.0005, 0.5);
    const y = mix(
      [
        { x: level(x, sr, -12, 0.12) },
        // толчок слышен и в телефоне: у него есть вторая гармоника
        { x: level(push(sr, 150, hz, 0.7), sr, -15, 0.12) },
        { x: level(push(sr, 260, hz * 2, 0.45), sr, -20, 0.12) },
      ],
      sr,
    );
    return edges(level(reverb(y, sr, 2.4, 0.45, 900, 11 + i), sr, -11, 0.12).slice(0, Math.round(2.9 * sr)), sr, 0.0005, 1.2);
  });
/** Сухой треск раскрытия: верх близких записей. */
const CRACKS = [
  ['fwTower', 1.47],
  ['fwOverhead', 1.66],
  ['fwTower', 2.57],
  ['fwEcho', 0.02],
  ['fwTower', 3.79],
  ['fwOverhead', 4.53],
  ['maroon', 0.05],
];
export const crack = sr =>
  CRACKS.map(([f, a]) => {
    const x = hit(f, a, a + 0.75, sr, `${hp(650)},${lp(12000)}`);
    return edges(level(x, sr, -15, 0.03), sr, 0.0004, 0.45);
  });
/** Раскат: удар отражается от холмов, моста и дальнего берега, каждое эхо глуше прежнего. */
export const roll = sr =>
  [
    [0, [0.12, 0.55, 1.05, 1.7, 2.5]],
    [1, [0.2, 0.75, 1.2, 2.1]],
    [2, [0.1, 0.42, 1.35, 1.95, 2.9]],
    [4, [0.16, 0.9, 1.5, 2.3]],
    [6, [0.14, 0.6, 1.15, 1.85, 2.6]],
  ].map(([k, times], i) => {
    const [f, a, b] = BURSTS[k],
      r = seeded(77 + i),
      src = level(hit(f, a, b, sr, `${hp(35)},${lp(1400)}`), sr, -14, 0.15),
      dull = [src, filter(src, sr, lp(800)), filter(src, sr, lp(520)), filter(src, sr, lp(360))],
      y = mix(
        times.map((at, n) => ({ x: dull[Math.min(3, n)], at: at + r() * 0.04, g: 0.95 * 0.72 ** n * (0.8 + r() * 0.4) })),
        sr,
      ),
      z = reverb(y, sr, 4.6, 1, 620, 31 + i, 0.35),
      w1 = 2 + r() * 1.5,
      w2 = 5 + r() * 2;
    // раскат неровный: волны ветра и рельеф
    for (let n = 0; n < z.length; n++) z[n] *= 1 + 0.28 * Math.sin((w1 * n) / sr + i) + 0.18 * Math.sin((w2 * n) / sr + 2 * i);
    return edges(level(z, sr, -17, 0.4).slice(0, Math.round(4.7 * sr)), sr, 0.06, 2.6);
  });
/** Выстрел мортиры: глухой толчок трубы и хлопок бумаги. */
export const mortar = sr =>
  [
    ['fwHanabi', 1.15, 1.5, 62],
    ['fwShells', 9.03, 9.24, 70],
    ['fwHanabi', 23.65, 24.05, 58],
    ['fwShells', 4.62, 4.8, 74],
    ['fwHanabi', 17.0, 17.4, 66],
    ['tinyMortar', 0, 0.4, 80],
  ].map(([f, a, b, hz]) =>
    edges(
      level(
        mix(
          [
            { x: level(hit(f, a, b, sr, `${hp(40)},${lp(3500)}`), sr, -14, 0.06) },
            { x: level(push(sr, hz * 3, hz, 0.5), sr, -13, 0.08) },
            { x: level(push(sr, hz * 5, hz * 2.1, 0.2), sr, -19, 0.05) },
          ],
          sr,
        ),
        sr,
        -13,
        0.08,
      ),
      sr,
      0.0005,
      0.25,
    ),
  );
/** Подъём: шар режет воздух, шорох уходит вверх и глохнет. */
export const rise = sr =>
  [2.1, 5.4, 8.8, 12.6, 16].map((a, i) => {
    const dur = 2.1 + (i % 3) * 0.25,
      x = load('fwCandle', a, a + dur, sr, `${hp(350)},${lp(4200)}`),
      dark = filter(x, sr, `${lp(900)}`),
      y = x.map((v, n) => {
        const t = n / x.length,
          e = Math.min(1, (t * dur) / 0.05) * (1 - t) ** 1.6;
        return (v * (1 - t) + dark[n] * 1.6 * t) * e * (1 + 0.25 * Math.sin((n / sr) * (38 + i * 5) + 6 * t));
      });
    return level(y, sr, -20, 0.1);
  });
export const whistle = sr =>
  [
    ['rocketW', 0.03, 1.05, 0.62],
    ['rocketTiny', 0.02, 1.05, 0.6],
    ['fwWhistle2', 0.02, 1.8, 0.86],
    ['rocketW3', 0.08, 0.95, 0.56],
    ['fwWhistle', 7.56, 9.4, 0.84],
    ['fwWhistlers', 2.6, 4.3, 0.8],
  ].map(([f, a, b, k], i) => {
    // медленнее исходника: большой шар поднимается дольше ракеты; к концу тон чуть ползёт вниз
    const x = load(f, a, b, sr, `${hp(1100)},${lp(9000)}`),
      d = (b - a) / k,
      y = speed(x, sr, t => k * (1.04 - 0.07 * (t / d)) * (1 + 0.004 * Math.sin(t * 31 + i)));
    return edges(level(y, sr, -21, 0.2), sr, 0.05, 0.7);
  });
/** Сыплются звёзды: мягкое шипение с редкими искрами, 7 с; игра берёт из него куски. */
export const fizz = sr => {
  const a = level(flatten(load('fwCandle', 1, 10.4, sr, `${hp(2400)},${lp(9500)}`), sr, 1), sr, -26, 0.5),
    b = level(flatten(load('fuse2', 1, 9.1, sr, `${hp(2600)},${lp(10000)}`), sr, 0.8), sr, -27, 0.5);
  return [edges(mix([{ x: a.slice(0, 7 * sr) }, { x: b, at: 0.4 }], sr, 7), sr, 0.02, 0.05)];
};
/** Треск «зёрен дракона»: сотни коротких сухих хлопков, вырезанных из настоящих раскрытий, 9 с. */
export const crackle = sr => {
  const r = seeded(1955),
    grains = [
      ['fwTower', 1.47],
      ['fwTower', 2.57],
      ['fwTower', 3.79],
      ['fwOverhead', 1.66],
      ['fwOverhead', 4.53],
      ['fwEcho', 0.02],
      ['fwEcho', 10.0],
      ['fwEcho', 11.44],
      ['fwEcho', 33.4],
      ['fwTower', 24.42],
      ['maroon', 0.05],
      ['fwEcho', 26.8],
    ].map(([f, a]) =>
      level(edges(hit(f, a, a + 0.12, sr, `${hp(1300)},${lp(13500)}`).slice(0, Math.round(0.05 * sr)), sr, 0.0003, 0.035), sr, -17, 0.01),
    ),
    layers = [];
  for (let t = 0; t < 8.9; t += -Math.log(1 - r()) / 34) {
    const g = grains[Math.floor(r() * grains.length)];
    layers.push({ x: speed(g, sr, 0.75 + r() * 0.8), at: t, g: dB(-20 * r() ** 0.7) });
  }
  return [level(reverb(mix(layers, sr, 9), sr, 0.9, 0.35, 5000, 5), sr, -18, 0.3).slice(0, 9 * sr)];
};
/** Рамы сёдзи отвечают на удар. */
export const rattle = sr =>
  [
    ['woodRattle', 7.8, 8.25, hp(140)],
    ['windowRattle', 0.58, 1.8, hp(200)],
    ['woodRattle', 3.68, 4.1, hp(140)],
    ['glassShake', 0.3, 1.5, `${hp(500)},${lp(5000)}`],
    ['windowRattle', 3.0, 3.8, hp(200)],
    ['woodRattle', 15.55, 16.0, hp(140)],
  ].map(([f, a, b, af]) => {
    const x = load(f, a, b, sr, af),
      y = mix(
        [
          { x, g: 1 },
          { x: speed(x, sr, 1.12), at: 0.21, g: 0.5 },
          { x: speed(x, sr, 0.92), at: 0.47, g: 0.25 },
        ],
        sr,
      );
    return edges(level(y, sr, -21, 0.1), sr, 0.003, 0.35);
  });
/** Звон в ушах после близкого разрыва. */
export const ring = sr => {
  const y = new Float32Array(Math.round(3.4 * sr));
  for (let i = 0; i < y.length; i++) {
    const t = i / sr;
    y[i] =
      (Math.sin(2 * Math.PI * 4180 * t) + 0.55 * Math.sin(2 * Math.PI * 4212 * t + 1) + 0.3 * Math.sin(2 * Math.PI * 6240 * t)) *
      Math.min(1, t / 0.25) *
      Math.exp(-t / 0.95);
  }
  return [level(scale(y, 0.3), sr, -32, 0.3)];
};

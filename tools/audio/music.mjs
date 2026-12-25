// Музыка: node tools/audio/music.mjs [--stings] [--only=day,evening,show]
// day — живая импровизация сякухати (CC0) и ответы цитры в ладу мияко-буси; evening — праздничный оркестр по кругу;
// show — партия по сетке src/audio/show-map.ts. --stings пишет короткие мотивы для набора craft (их вложит sfx.mjs).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dB, edges, encode, encodeLoop, filter, level, load, mix, peak, reverb, ROOT, scale, seamless, seeded, TMP } from './lib.mjs';
import { bell, clap, fue, kane, koto, nagado, odaiko, shime, SR } from './notes.mjs';
import { BAR, BEAT, SHOW_HITS, SHOW_LEN, SHOW_ROLLS } from '../../src/audio/show-map.ts';
const only = process.argv
    .find(a => a.startsWith('--only='))
    ?.slice(7)
    .split(','),
  want = n => !process.argv.includes('--stings') && (!only || only.includes(n)),
  loops = {},
  /** Флейта в записи ниже строя на треть полутона: цитра подстроена под неё. */
  FLUTE = -0.35;
if (process.argv.includes('--stings')) {
  const dir = path.join(TMP, 'stings'),
    save = (name, x) => {
      mkdirSync(dir, { recursive: true });
      const y = level(x, SR, -16, 0.2);
      execFileSync(
        'ffmpeg',
        ['-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', path.join(dir, name + '.wav')],
        {
          input: Buffer.from(y.buffer),
        },
      );
      console.log(name, (y.length / SR).toFixed(1), 'с');
    },
    run = (list, o = {}) =>
      reverb(
        mix(
          list.map(([m, at, v, sec]) => ({ x: koto(m, v, sec ?? 2.4, o), at })),
          SR,
        ),
        SR,
        1.6,
        0.22,
        3800,
      );
  // слой готов: три ноты вверх и капля бронзы; хорошо — две ноты; шар готов — россыпь по ладу и низкая опора
  save(
    'layerDone',
    mix(
      [
        {
          x: run([
            [74, 0, 0.55],
            [79, 0.16, 0.6],
            [81, 0.34, 0.75, 2.6],
          ]),
        },
        { x: bell(93, 0.16), at: 0.36 },
      ],
      SR,
      2.6,
    ),
  );
  save(
    'good',
    run([
      [79, 0, 0.5, 1.4],
      [86, 0.13, 0.7, 1.8],
    ]).slice(0, 1.9 * SR),
  );
  const scaleUp = [62, 63, 67, 69, 70, 74, 75, 79, 81, 82, 86];
  save(
    'done',
    mix(
      [
        {
          x: run([
            [50, 0, 0.9, 5],
            ...scaleUp.map((m, i) => [m, 0.35 + i * 0.085 - i * i * 0.0015, 0.4 + i * 0.045, 3]),
            [74, 1.75, 0.7, 4],
            [86, 1.75, 0.8, 4],
          ]),
        },
        { x: bell(98, 0.14), at: 1.75 },
        { x: bell(86, 0.12), at: 2.1 },
      ],
      SR,
      5,
    ),
  );
}
if (want('day')) {
  // фразы из записи и пауза после каждой; между ними цитра: опора D, ноты D Eb G A Bb
  const phrase = (a, b) => edges(level(load('shakuPlay', a, b, SR, 'highpass=f=180,lowpass=f=7500'), SR, -20, 1), SR, 0.12, 0.5),
    D = [];
  const k = (at, m, v = 0.5, sec = 5, o) => D.push({ x: koto(m + FLUTE, v, sec, o), at, g: 0.9 }),
    /** Коророрин: три ноты вниз, ускоряясь. */
    roll = (at, ms, v = 0.45) => ms.forEach((m, i) => k(at + i * 0.17 - i * i * 0.012, m, v * (1 - i * 0.12), 3.5)),
    /** Капли: одна нота всё чаще и тише. */
    drops = (at, m, n = 7) => {
      for (let i = 0, t = at, d = 0.62; i < n; i++, t += d, d *= 0.76) k(t, m, 0.55 * 0.86 ** i, 2.2);
    };
  k(0, 50, 0.6, 6);
  k(1.7, 69, 0.4, 4, { push: 1 });
  D.push({ x: phrase(62.5, 71.95), at: 3.6, g: 0.8 });
  k(8.4, 55, 0.3);
  k(13.8, 74, 0.5);
  roll(15.2, [70, 69, 63]);
  k(16.6, 62, 0.55, 6);
  D.push({ x: phrase(78.3, 86.4), at: 20.6, g: 0.75 });
  k(20.4, 50, 0.35, 6);
  k(29.6, 67, 0.4);
  k(30.9, 69, 0.45, 4, { push: 1 });
  drops(33, 74);
  k(36.8, 57, 0.5, 6);
  D.push({ x: phrase(248.9, 257.8), at: 41, g: 0.85 });
  k(46.1, 57, 0.3, 6);
  k(50.6, 62, 0.5, 6, { vib: true });
  roll(53.2, [82, 81, 75]);
  k(54.6, 74, 0.45);
  k(57, 63, 0.35);
  k(58.4, 62, 0.45, 6);
  D.push({ x: phrase(260.5, 267.95), at: 62.5, g: 0.8 });
  k(62.3, 55, 0.35, 6);
  roll(71.2, [74, 70, 69], 0.4);
  k(73.2, 63, 0.35);
  k(75, 50, 0.6, 7);
  k(75.06, 62, 0.4, 7);
  const x = edges(reverb(mix(D, SR), SR, 2.6, 0.2, 3000), SR, 0.001, 1.5);
  encode('day', scale(x, 0.7 / peak(x)), SR, 56);
  loops.day = { at: 0, len: +(x.length / SR).toFixed(3) };
}
if (want('evening')) {
  // 24.1 с — период, на котором совпадают удары записи
  const sr = 24000,
    x = seamless(load('festDrums', 26.4, 51.9, sr, 'highpass=f=90,lowpass=f=8500'), sr, 24.1);
  loops.evening = encodeLoop('evening', level(x, sr, -20, 2), sr, 48);
}
if (want('show')) {
  const rnd = seeded(77),
    drums = [],
    small = [],
    pipes = [],
    /** Живая рука: ±6 мс, сильные удары точно по сетке. */
    put = (to, x, at, g = 1, loose = 0.006) => to.push({ x, at: Math.max(0, at + (rnd() - 0.5) * 2 * loose), g }),
    beat = (bar, b) => bar * BAR + b * BEAT;
  for (const { t, w } of SHOW_HITS) {
    put(drums, odaiko(w, w === 3 ? 4 : 2.6), t, [0, 0.62, 0.85, 1.05][w], 0);
    if (w === 3) put(small, kane(0.8, true), t, 0.7, 0);
  }
  // последний удар: весь оркестр разом
  for (let i = 0; i < 3; i++) put(drums, odaiko(3, 4), 70 + i * 0.012, 0.45, 0);
  for (const { from, to } of SHOW_ROLLS) {
    const n = Math.round((to - from) / (BEAT / 6));
    for (let i = 0; i < n; i++) {
      const p = i / n;
      put(drums, nagado(0.2 + 0.75 * p * p, i % 2), from + i * (BEAT / 6), 0.62);
      if (from > 20) put(small, shime(0.15 + 0.5 * p, i % 2), from + i * (BEAT / 6), 0.5);
    }
  }
  // рисунок малых барабанов по шестнадцатым: сила каждой ступени, 0 — пауза
  const JOIN = [0.9, 0, 0.35, 0, 0.6, 0, 0.35, 0.3, 0.8, 0, 0.35, 0, 0.6, 0.3, 0.35, 0],
    FULL = [1, 0.3, 0.45, 0.3, 0.75, 0.3, 0.45, 0.55, 0.9, 0.3, 0.45, 0.3, 0.75, 0.5, 0.45, 0.55],
    HAND = [0.7, 0, 0, 0.45, 0, 0, 0.6, 0, 0.7, 0, 0.45, 0, 0.6, 0, 0.45, 0.45],
    bars = (a, b, pat, make, to, g, from = 0) => {
      for (let n = a; n < b; n++)
        for (let i = from; i < 16; i++) if (pat[i]) put(to, make(pat[i] * (0.92 + rnd() * 0.16), i), beat(n, i / 4), g(n + i / 16));
    },
    sh = (v, i) => shime(v, i % 4 === 2 ? 1 : 0),
    ka = (v, i) => kane(v, i % 8 === 4),
    na = (v, i) => nagado(v, i % 2),
    ramp = (a, b, x, y) => t => x + ((y - x) * (t - a)) / (b - a);
  bars(4, 10, JOIN, sh, small, ramp(4, 8, 0.35, 0.6));
  bars(6, 10, JOIN, ka, small, () => 0.34);
  bars(10, 15, FULL, sh, small, () => 0.6);
  bars(10, 15, JOIN, ka, small, () => 0.42);
  bars(12, 15, HAND, na, drums, () => 0.36);
  bars(15, 16, JOIN, sh, small, () => 0.6);
  bars(19, 21, JOIN, sh, small, ramp(19, 21, 0.4, 0.6));
  bars(20, 22, HAND, na, drums, ramp(20, 22, 0.3, 0.5));
  bars(21, 23, FULL, sh, small, ramp(21, 23, 0.55, 0.75));
  bars(21, 23, JOIN, ka, small, () => 0.45);
  bars(23, 28, FULL, sh, small, () => 0.8);
  bars(23, 28, FULL, ka, small, () => 0.4);
  bars(23, 28, HAND, na, drums, () => 0.6);
  for (let n = 23; n < 28; n++) for (const b of [1, 3]) put(small, clap(0.5), beat(n, b), 0.4);
  // мелодия в народном ладу D F G A C: [такт, доля, высота, долей]
  const D6 = 86,
    F6 = 89,
    G6 = 91,
    A6 = 93,
    C7 = 96,
    A5 = 81,
    C6 = 84,
    G5 = 79,
    TUNE = [
      ...[
        [10, 0, D6, 1.5],
        [10, 1.5, C6, 0.5],
        [10, 2, D6, 1],
        [10, 3, F6, 1],
        [11, 0, G6, 2],
        [11, 2, F6, 0.5],
        [11, 2.5, D6, 0.5],
        [11, 3, C6, 0.9],
      ],
      ...[
        [12, 0, A5, 1],
        [12, 1, C6, 0.5],
        [12, 1.5, D6, 1.5],
        [12, 3, C6, 0.5],
        [12, 3.5, A5, 0.5],
        [13, 0, G5, 1],
        [13, 1, A5, 2.7],
      ],
      ...[
        [14, 0, D6, 1],
        [14, 1, F6, 0.5],
        [14, 1.5, G6, 1.5],
        [14, 3, A6, 1],
        [15, 0, G6, 0.5],
        [15, 0.5, F6, 0.5],
        [15, 1, D6, 2.8],
      ],
      ...[
        [20, 2, D6, 0.4],
        [20, 2.5, D6, 0.4],
        [20, 3, F6, 0.9],
        [21, 0, G6, 1],
        [21, 1, F6, 0.5],
        [21, 1.5, G6, 0.5],
        [21, 2, A6, 1.9],
      ],
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [22, i / 2, i % 2 ? C7 : A6, 0.5]),
      ...[
        [23, 0, A6, 1],
        [23, 1, A6, 0.5],
        [23, 1.5, G6, 0.5],
        [23, 2, F6, 1],
        [23, 3, G6, 1],
      ],
      ...[
        [24, 0, A6, 1.5],
        [24, 1.5, C7, 0.5],
        [24, 2, A6, 1],
        [24, 3, G6, 0.5],
        [24, 3.5, F6, 0.5],
      ],
      ...[
        [25, 0, D6, 1],
        [25, 1, F6, 0.5],
        [25, 1.5, G6, 0.5],
        [25, 2, A6, 1],
        [25, 3, C7, 1],
      ],
      ...[
        [26, 0, A6, 1],
        [26, 1, G6, 0.5],
        [26, 1.5, F6, 0.5],
        [26, 2, G6, 1],
        [26, 3, F6, 1],
      ],
      ...[
        [27, 0, D6, 1],
        [27, 1, F6, 1],
        [27, 2, G6, 1],
        [27, 3, A6, 0.5],
        [27, 3.5, C7, 0.5],
      ],
      [28, 0, D6, 3.6],
    ];
  let last = null;
  for (const [bar, b, m, len] of TUNE) {
    const t = beat(bar, b),
      sec = len * BEAT,
      joined = last && Math.abs(last.end - t) < 0.05 ? last.m : 0,
      loud = bar >= 23 ? 0.62 : bar >= 19 ? 0.5 : 0.52;
    put(pipes, fue(m + FLUTE, sec * 0.98, loud, joined ? joined + FLUTE : 0), t, 1, 0.004);
    // в кульминации вторая флейта октавой ниже, чуть позади
    if (bar >= 23) put(pipes, fue(m - 12 + FLUTE, sec * 0.98, 0.42, joined ? joined - 12 + FLUTE : 0), t + 0.012, 1, 0.008);
    last = { m, end: t + sec };
  }
  // затишье: живая сякухати и две низкие струны; в хвосте — далёкий колокол храма
  const breath = edges(level(load('shakuPlay', 62.5, 69.3, SR, 'highpass=f=180,lowpass=f=7500'), SR, -17, 1), SR, 0.1, 0.8),
    toll = edges(level(load('bonsho', 0.3, 8, SR, 'lowpass=f=1800'), SR, -20, 0.5), SR, 0.002, 4),
    air = [
      { x: breath, at: 40.75, g: 0.8 },
      { x: koto(50 + FLUTE, 0.7, 5), at: 42.5, g: 0.6 },
      { x: koto(62 + FLUTE, 0.5, 4), at: 45, g: 0.5 },
      { x: toll, at: 72.4, g: 0.42 },
    ],
    // у каждой группы свой зал: барабаны гудят над водой, флейта летит дальше
    big = reverb(mix(drums, SR, SHOW_LEN - 3), SR, 3, 0.2, 900, 11),
    top = reverb(mix(small, SR, SHOW_LEN - 3), SR, 1.6, 0.14, 4200, 23),
    wind = reverb(mix(pipes, SR, SHOW_LEN - 3), SR, 2.4, 0.26, 3600, 31),
    soft = reverb(mix(air, SR, SHOW_LEN + 2), SR, 2.8, 0.3, 2800, 41),
    all = mix(
      [
        { x: big, g: 0.9 },
        { x: top, g: 1.15 },
        { x: wind, g: 0.95 },
        { x: soft, g: 1 },
      ],
      SR,
      SHOW_LEN,
    );
  // дыхание частей: затишье отступает, кульминация выходит вперёд
  const ARC = [
      [0, 1],
      [10, 1.1],
      [40, 1.1],
      [40.6, 0.6],
      [47.4, 0.6],
      [47.5, 0.9],
      [57.4, 1.15],
      [57.5, 1.5],
      [70, 1.5],
      [71, 1],
      [SHOW_LEN + 1, 1],
    ],
    arc = t => {
      const i = ARC.findIndex(a => a[0] > t),
        [a, x] = ARC[i - 1],
        [b, z] = ARC[i];
      return x + ((z - x) * (t - a)) / (b - a);
    };
  for (let i = 0; i < all.length; i++) all[i] *= arc(i / SR);
  // мягкий компрессор и потолок: одинокий удар в начале остаётся тише общего хора
  const y = filter(
    scale(all, dB(-3)),
    SR,
    'highpass=f=42,bass=g=-3:f=85,acompressor=threshold=-18dB:ratio=2.2:attack=8:release=160:makeup=2,alimiter=limit=0.84:attack=3:release=80:level=false',
  );
  encode('show', edges(y.slice(0, SHOW_LEN * SR), SR, 0.0005, 2.5), SR, 72);
  loops.show = { at: 0, len: SHOW_LEN };
}
if (Object.keys(loops).length) {
  const f = path.join(ROOT, 'src/audio/cells.ts'),
    s = readFileSync(f, 'utf8'),
    a = s.indexOf('/*{*/') + 5,
    b = s.indexOf('/*}*/'),
    m = JSON.parse(s.slice(a, b));
  Object.assign(m.loops, loops);
  writeFileSync(f, s.slice(0, a) + JSON.stringify(m) + s.slice(b));
}

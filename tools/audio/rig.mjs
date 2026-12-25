// Проверка сведения без колонок: node tools/audio/rig.mjs views|craft|beds|volley|show|music [качество 0..2: 0 — тракт телефона]
// Прогоняет сценарий через tools/shot.mjs, пишет qa/tmp/audio/rig-<имя>.wav и спектрограмму, печатает громкость по отрезкам (LUFS, пик).
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, TMP } from './lib.mjs';
const name = process.argv[2] ?? 'views',
  VIEWS = ['window', 'street', 'hill', 'roofs', 'bridge', 'boat', 'barge'],
  LOOPS = [
    ['cicada', 32000],
    ['birds', 32000],
    ['river', 24000],
    ['lap', 32000],
    ['crickets', 32000],
    ['frogs', 24000],
    ['crowd', 24000],
    ['sizzle', 32000],
    ['grass', 24000],
    ['clock', 24000],
  ],
  SETS = [
    ['craft', 32000],
    ['place', 32000],
    ['fire', 32000],
  ],
  CRAFT = (
    'powder brush starsPour layerDone starPut starTake traySelect charge tap close paste strip press cord brushWrite shelfPut cat purr letter step shoji ' +
    'windChime bell kettle lampOff match fuse crowdOoh crowdCheer applause tamaya click open back good done stamp'
  ).split(' '),
  CASE = {
    // одно и то же: подъём, раскрытие, треск — со всех мест
    views: {
      LEN: VIEWS.length * 12 + 1,
      marks: VIEWS.map((v, i) => [v, i * 12, 12]),
      PLAN: VIEWS.flatMap((v, i) => [
        [i * 12 + 0.1, `await pose('${v}',1)`],
        [i * 12 + 2, 'lift(1)'],
        [i * 12 + 4.5, `burst(1,'kiku')`],
        [i * 12 + 6, 'crackle(0.8,2)'],
      ]),
    },
    craft: {
      LEN: CRAFT.length * 2.5 + 9,
      marks: [...CRAFT.map((n, i) => [n, 1 + i * 2.5, 2.5]), ['таз k=0→1', 1 + CRAFT.length * 2.5, 7]],
      PLAN: [
        [0.1, `await pose('bench',0)`],
        ...CRAFT.map((n, i) => [1 + i * 2.5, `A.play('${n}')`]),
        ...Array.from({ length: 24 }, (_, i) => [
          1 + CRAFT.length * 2.5 + i * 0.25,
          `A.loop('pan',${i / 23});A.loop('panStars',${i / 23})`,
        ]),
        [7.5 + CRAFT.length * 2.5, `A.loop('pan',0);A.loop('panStars',0)`],
      ],
    },
    beds: (() => {
      const l = [['room', 0], ['engawa', 0], ['room', 0.5], ...['room', ...VIEWS].map(v => [v, 1])];
      return {
        LEN: l.length * 9 + 1,
        marks: l.map(([v, n], i) => [`${v} ${n}`, i * 9 + 2.5, 6.4]),
        PLAN: l.map(([v, n], i) => [i * 9 + 0.1, `await pose('${v}',${n})`]),
      };
    })(),
    // плотный финал: 3–9 раскрытий в секунду, сначала с баржи, потом с улицы
    volley: {
      LEN: 41,
      marks: [
        ['баржа, редко', 1, 8],
        ['баржа, густо', 9, 9],
        ['улица, редко', 21, 8],
        ['улица, густо', 29, 9],
      ],
      PLAN: [
        ['barge', 0],
        ['street', 20],
      ].flatMap(([v, o]) => [
        [o + 0.1, `await pose('${v}',1)`],
        ...Array.from({ length: 58 }, (_, i) => {
          const t = i < 14 ? 1 + i * 0.55 : 9 + (i - 14) * 0.14,
            x = ((i * 37) % 120) - 60;
          return [
            o + t,
            `lift(0.4);burst(${[0.3, 0.7, 1, 0.35, 0.5][i % 5]},'${['botan', 'kamuro', 'kiku', 'crackle'][i % 4]}',[${x},${50 + ((i * 13) % 50)},-210])`,
          ];
        }),
      ]),
    },
    show: {
      LEN: 80,
      marks: [
        ['call', 0, 10],
        ['join', 10, 15],
        ['gather', 25, 15],
        ['breath', 40, 7.5],
        ['climb', 47.5, 10],
        ['crown', 57.5, 12.5],
        ['tail', 70, 8],
      ],
      PRE: [['show', 32000]],
      PLAN: [
        [0.1, `await pose('street',1);A.music('show')`],
        ...[10, 12.5, 15, 20, 25, 30, 35, 40, 47.5, 50, 52.5, 55].map(t => [t, `burst(0.8,'kiku',[${((t * 7) % 80) - 40},70,-210])`]),
        ...Array.from({ length: 40 }, (_, i) => [
          57.5 + i * 0.3125,
          `burst(${i % 4 ? 0.45 : 1.1},'${i % 3 ? 'botan' : 'kamuro'}',[${((i * 37) % 120) - 60},70,-210])`,
        ]),
        [70, `burst(1.4,'kamuro')`],
      ],
    },
    music: {
      LEN: 62,
      marks: [
        ['день', 1, 28],
        ['вечер из комнаты', 32, 13],
        ['вечер на улице', 47, 14],
      ],
      PRE: [
        ['day', 32000],
        ['evening', 24000],
      ],
      PLAN: [
        [0.1, `await pose('room',0);A.music('day')`],
        [30, `await pose('room',0.6);A.music('evening')`],
        [46, `await pose('street',0.8)`],
      ],
    },
  }[name],
  page = readFileSync(path.join(ROOT, 'tools/audio/rig.js'), 'utf8').replace(/^\/\/.*$/gm, ''),
  js = `const PLAN=${JSON.stringify([...CASE.PLAN].sort((a, b) => a[0] - b[0]))},LEN=${CASE.LEN},PRE=${JSON.stringify([...SETS, ...LOOPS, ...(CASE.PRE ?? []), ...(name === 'craft' ? [['pan'], ['panSlow'], ['panFast']] : [])])};\n${page}`,
  args = [
    'tools/shot.mjs',
    '--only=audio',
    '--name=audio-rig',
    '--size=320x180',
    '--t=0.1',
    `--quality=${process.argv[3] ?? 2}`,
    `--js=${js}`,
    '--eval=window.__rig',
  ],
  out = execFileSync(process.execPath, args, { cwd: ROOT, maxBuffer: 1 << 29 })
    .toString()
    .split('\n'),
  hit = out.find(l => l.startsWith('eval → {'));
console.log(
  out
    .filter(l => l && !l.startsWith('eval'))
    .join('\n')
    .slice(0, 1500),
);
if (!hit) process.exit(1);
const { log, ms, pcm, voices, update } = JSON.parse(hit.slice(7)),
  raw = path.join(TMP, `rig-${name}.raw`),
  wav = path.join(TMP, `rig-${name}.wav`);
mkdirSync(TMP, { recursive: true });
writeFileSync(raw, Buffer.from(pcm, 'base64'));
execFileSync('ffmpeg', ['-nostdin', '-y', '-v', 'error', '-f', 's16le', '-ar', '32000', '-ac', '2', '-i', raw, wav]);
execFileSync('python', [path.join(ROOT, 'tools/audio/spec.py'), path.join(TMP, `rig-${name}.png`), wav]);
console.log(`рендер ${ms} мс на ${CASE.LEN} с; голосов разом ${voices}; update ${update} мс`, log.join(' | '));
/** Громкость отрезка по EBU R128. */
export function loud(file, from, len) {
  const t = spawnSync('ffmpeg', [
      '-nostdin',
      '-ss',
      String(from),
      '-t',
      String(len),
      '-i',
      file,
      '-af',
      'ebur128=peak=true',
      '-f',
      'null',
      '-',
    ]).stderr.toString(),
    g = r => [...t.matchAll(r)].at(-1)?.[1];
  return {
    I: g(/I:\s+(-?[\d.]+) LUFS/g),
    S: Math.max(...[...t.matchAll(/ S:\s*(-?[\d.]+)/g)].map(m => +m[1])),
    M: Math.max(...[...t.matchAll(/ M:\s*(-?[\d.]+)/g)].map(m => +m[1])),
    P: g(/Peak:\s+(-?[\d.]+|-inf) dBFS/g),
  };
}
for (const [n, a, d] of CASE.marks) {
  const q = loud(wav, a, d);
  console.log(n.padEnd(18), `LUFS ${q.I}`.padEnd(13), `миг ${q.M}`.padEnd(12), `пик ${q.P}`);
}

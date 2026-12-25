// Наборы и петли: node tools/audio/sfx.mjs [--only=craft,fire,cicada]
// Исходники — qa/tmp/audio (tools/audio/fetch.mjs). Итог: assets/audio/*.mp3 и карта src/audio/cells.ts.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dB, edges, encode, encodeLoop, flatten, level, load, loudest, mix, onset, reverb, ROOT, seamless, speed, TMP } from './lib.mjs';
import * as FIRE from './fire.mjs';
import { CRAFT, PLACE } from './sets.mjs';
import { LOOPS } from './loops.mjs';
const only = process.argv
    .find(a => a.startsWith('--only='))
    ?.slice(7)
    .split(','),
  /** Наборы хранятся на 32 кГц: верх до 15 кГц цел, а файл и память меньше на четверть. */
  SR = 32000,
  SETS = { craft: CRAFT, place: PLACE, fire: { kbps: 64, make: FIRE } };
function piece(o, sr) {
  if (o.ready) return edges(load(path.join(TMP, 'stings', o.ready + '.wav'), 0, o.d, sr), sr, 0.001, 0.5);
  let x = load(o.f.includes('/') ? path.join(TMP, o.f) : o.f, o.a, o.b, sr, o.af);
  // синтез речи оставляет тишину по краям
  if (o.trim) x = x.slice(Math.round(onset(x, sr, 0.06) * sr), x.length - Math.round(onset(x.slice().reverse(), sr, 0.04) * sr));
  if (o.k) x = speed(x, sr, o.k);
  x = edges(x, sr, o.fi ?? 0.003, o.fo ?? 0.08);
  return o.rev ? edges(reverb(x, sr, ...o.rev), sr, 0.001, 0.3) : x;
}
const build = (o, sr) =>
  o.layers
    ? mix(
        o.layers.map(l => ({ x: level(piece(l, sr), sr, -20 + (l.g ?? 0), l.win ?? 0.06), at: l.at })),
        sr,
      )
    : piece(o, sr);
const mapFile = path.join(ROOT, 'src/audio/cells.ts');
let map = { cells: {}, loops: {} };
if (existsSync(mapFile)) {
  const s = readFileSync(mapFile, 'utf8'),
    a = s.indexOf('/*{*/');
  if (a > 0) map = JSON.parse(s.slice(a + 5, s.indexOf('/*}*/')));
}
let total = 0;
for (const [name, set] of Object.entries(SETS)) {
  if (!set || (only && !only.includes(name))) continue;
  const parts = [],
    cells = {},
    put = (id, x) => {
      if (!x.length || !(loudest(x, SR) > dB(-50))) throw new Error(`${name}.${id}: пусто`);
      parts.push({ x, at });
      (cells[id] ??= []).push([+at.toFixed(3), +(x.length / SR).toFixed(3)]);
      at += Math.ceil((x.length / SR + 0.08) * 100) / 100;
    };
  let at = 0;
  if (set.make) for (const [id, make] of Object.entries(set.make)) for (const x of make(SR)) put(id, x);
  else
    for (const [id, list] of Object.entries(set.cells))
      for (const o of list) {
        if (o.ready && !existsSync(path.join(TMP, 'stings', o.ready + '.wav'))) {
          console.log('нет', o.ready, '— сначала music.mjs --stings');
          continue;
        }
        if (o.f?.includes('/') && !existsSync(path.join(TMP, o.f))) {
          console.log('нет', o.f, '— сначала shout.py');
          continue;
        }
        put(id, level(build(o, SR), SR, (o.db ?? -20) + (o.g ?? 0), o.win ?? 0.1));
      }
  total += encode(name, mix(parts, SR), SR, set.kbps);
  map.cells[name] = cells;
}
for (const [name, o] of Object.entries(LOOPS)) {
  if (only && !only.includes(name)) continue;
  let x = o.make ? o.make(o.sr) : load(o.f, o.a, o.b, o.sr, o.af);
  if (o.k) x = speed(x, o.sr, o.k);
  if (o.flat) x = flatten(x, o.sr, o.flat);
  if (!o.exact) x = seamless(x, o.sr, o.L);
  map.loops[name] = encodeLoop(name, level(x, o.sr, o.db ?? -24, 2), o.sr, o.kbps);
}
writeFileSync(
  mapFile,
  `// Создаёт tools/audio/sfx.mjs: где в наборах лежат звуки — [начало, длина] в секундах от начала содержимого.\nexport const MAP: {\n  cells: Record<string, Record<string, readonly (readonly number[])[]>>;\n  loops: Record<string, { at: number; len: number }>;\n} = /*{*/${JSON.stringify(map)}/*}*/;\n`,
);
if (total) console.log(`наборы ${total.toFixed(0)} КБ`);

// Звук: у каждого имени есть запись, файлы на месте и влезают в 5 МБ, сетка финала цела, у записей есть источник.
// Без браузера, меньше секунды.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const root = fileURLToPath(new URL('..', import.meta.url)),
  read = f => readFileSync(root + f, 'utf8'),
  out = await build({
    stdin: {
      contents: `export * from './cells';export * from './table';export * from './show-map';export { earOf } from './fire';`,
      resolveDir: root + 'src/audio',
    },
    bundle: true,
    write: false,
    format: 'esm',
    logLevel: 'error',
  }),
  A = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64')),
  types = read('src/core/types.ts'),
  union = n => [...types.match(new RegExp(`type ${n} =([\\s\\S]*?);`))[1].matchAll(/'(\w+)'/g)].map(m => m[1]),
  loops = union('LoopName'),
  files = readdirSync(root + 'assets/audio');

test('у каждого SoundName есть рецепт и ячейка', () => {
  const names = union('SoundName');
  assert.ok(names.length > 30);
  for (const n of names) {
    const r = A.RECIPES[n];
    assert.ok(r, `нет рецепта ${n}`);
    assert.ok(A.MAP.cells[r.set]?.[r.cell ?? n]?.length, `нет ячейки ${n}`);
  }
});
test('петли и музыка собраны', () => {
  for (const n of [...loops.filter(n => n !== 'panStars'), 'panSlow', 'panFast', 'day', 'evening', 'show']) {
    assert.ok(A.MAP.loops[n]?.len > 1, `нет петли ${n}`);
    assert.ok(existsSync(`${root}assets/audio/${n}.mp3`), `нет файла ${n}`);
  }
});
test('слои фона и редкие звуки мест существуют', () => {
  const code = read('src/audio/places.ts');
  for (const [, n] of code.matchAll(/L\('(\w+)'/g)) assert.ok(A.MAP.loops[n], `нет петли ${n}`);
  for (const [, n, craft] of code.matchAll(/cell: '(\w+)'(, set: 'craft')?/g))
    assert.ok(A.MAP.cells[craft ? 'craft' : 'place'][n]?.length, `нет ячейки ${n}`);
  for (const [, n] of read('src/audio/fire.ts').matchAll(/cell: '(\w+)'/g)) assert.ok(A.MAP.cells.fire[n]?.length, `нет ячейки ${n}`);
});
test('вариантов залпа не меньше пяти', () => {
  for (const n of ['mortar', 'rise', 'whistle', 'boom', 'crack', 'roll']) assert.ok(A.MAP.cells.fire[n].length >= 5, n);
});
test('ячейки не выходят за конец файла и не налезают друг на друга', () => {
  for (const [set, cells] of Object.entries(A.MAP.cells)) {
    const all = Object.values(cells)
      .flat()
      .sort((a, b) => a[0] - b[0]);
    all.forEach(([at, len], i) => assert.ok(len > 0.02 && (!all[i + 1] || at + len <= all[i + 1][0] + 0.001), `${set} ${at}`));
  }
});
test('набор не больше 5 МБ и без лишних файлов', () => {
  const sum = files.reduce((s, f) => s + statSync(`${root}assets/audio/${f}`).size, 0);
  assert.ok(sum <= 5e6, `${(sum / 1e6).toFixed(2)} МБ`);
  for (const f of files) assert.ok(A.MAP.cells[f.slice(0, -4)] || A.MAP.loops[f.slice(0, -4)], `лишний ${f}`);
});
test('сетка финала: части встык, удары по порядку, длина как у музыки', () => {
  const P = A.SHOW_PARTS,
    H = A.SHOW_HITS;
  P.forEach((p, i) => assert.equal(p.from, i ? P[i - 1].to : 0));
  assert.equal(P.at(-1).to, A.SHOW_LEN);
  assert.equal(A.MAP.loops.show.len, A.SHOW_LEN);
  H.forEach((h, i) => assert.ok(!i || h.t > H[i - 1].t));
  assert.equal(H.at(-1).t, A.SHOW_LAST);
});
test('у каждой записи есть источник CC0 и строка в ASSETS.md', () => {
  const src = JSON.parse(read('tools/audio/sources.json')),
    doc = read('docs/ASSETS.md'),
    code = ['sets', 'loops', 'fire', 'music', 'notes'].map(f => read(`tools/audio/${f}.mjs`)).join('\n'),
    used = new Set([...code.matchAll(/(?:\bc|crowd|load|hit2)\('(\w+)'/g), ...code.matchAll(/\bf: '(\w+)'/g)].map(m => m[1]));
  assert.ok(used.size > 50);
  for (const n of used) {
    assert.ok(src[n], `нет источника ${n}`);
    assert.match(src[n].license, /^CC0/);
    assert.ok(doc.includes(`freesound.org/s/${src[n].id}/`), `нет строки ${n}`);
  }
});

// Данные игры: заказы выполнимы открытым, образцы целы, оценка мягкая, финал стоит на музыке. Без браузера, около секунды.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const dir = fileURLToPath(new URL('../src/game', import.meta.url));
const names = ['schema', 'presets', 'score', 'orders', 'texts', 'show'];
const out = await build({
  stdin: {
    contents:
      names.map(n => `export * as ${n} from './${n}';`).join('\n') +
      `\nexport * as map from '../audio/show-map';\nexport { starmine } from '../fire/starmine';`,
    resolveDir: dir,
  },
  bundle: true,
  write: false,
  format: 'esm',
  logLevel: 'error',
});
const G = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const { SLOTS, EMPTY, TRAYS, RINGS, COLORS, EFFECTS, TAILS, slotIndex, MAX_LAYERS } = G.schema;
const { STARS, PATTERNS } = G.presets;
const { ORDERS, UNLOCKS, openedBy, nextOrder, answer } = G.orders;
const { rate, craftFrom, density, autoName, harmony, isPicture, patternOf } = G.score;
const { MASTER, HELP, TITLE_LINES, line } = G.texts;

const star = id => STARS.find(s => s.id === id) ?? assert.fail(`нет партии ${id}`);
const pat = (id, n = 4) => (PATTERNS.find(p => p.id === id) ?? assert.fail(`нет образца ${id}`)).fill(n);
const good = { round: 0.95, straight: 0.9, fade: 0.9, fuse: 0.5 };
const shell = (ids, slots, o = {}) => ({ id: 's1', name: '', stars: ids.map(star), slots, tail: 'none', craft: good, ribbon: 'red', ...o });
const order = id => ORDERS.find(o => o.id === id);
const passes = (id, s) => order(id).checks.map(c => c.ok(s));
const full = (id, s, why = '') =>
  assert.deepEqual(
    passes(id, s),
    order(id).checks.map(() => true),
    `${id} ${why}`,
  );

test('партии: поля схемы, без повторов', () => {
  assert.ok(STARS.length >= 10 && STARS.length <= 12);
  for (const k of ['id', 'name']) assert.equal(new Set(STARS.map(s => s[k])).size, STARS.length);
  for (const s of STARS) {
    assert.ok(s.layers.length >= 1 && s.layers.length <= MAX_LAYERS, s.id);
    assert.ok(s.layers.every(c => COLORS[c]) && EFFECTS[s.effect] && s.even > 0.8 && s.even <= 1, s.id);
  }
});

test('образцы: длина SLOTS, номера только занятых лотков, все видны', () => {
  assert.ok(PATTERNS.length >= 8 && PATTERNS.length <= 10);
  for (const p of PATTERNS)
    for (let n = 1; n <= TRAYS; n++) {
      const f = p.fill(n);
      assert.equal(f.length, SLOTS, p.id);
      assert.ok(
        f.every(v => v === EMPTY || (Number.isInteger(v) && v >= 0 && v < n)),
        `${p.id} ${n}`,
      );
      assert.ok(f.filter(v => v !== EMPTY).length >= 14, `${p.id} ${n}: пустовато`);
      assert.ok(density(f) >= 0.9, `${p.id} ${n}: плотность ${density(f)}`);
    }
});

test('рисунки: верх сверху, стороны зеркальны', () => {
  const heart = pat('heart', 1);
  assert.equal(heart[slotIndex(0, 0)], EMPTY, 'впадина сердца вверху');
  assert.notEqual(heart[slotIndex(0, 12)], EMPTY, 'острый конец внизу');
  const cat = pat('cat', 1);
  assert.notEqual(cat[slotIndex(0, 2)], EMPTY, 'ухо');
  assert.equal(cat[slotIndex(0, 12)], EMPTY, 'под подбородком пусто');
  for (const id of ['heart', 'cat'])
    for (let n = 1; n <= 4; n++) assert.ok(isPicture(shell(['aka', 'kin', 'mizu', 'sakura'], pat(id, n))), `${id} ${n}`);
  for (const id of ['shin', 'target', 'yaeshin', 'sectors', 'flower', 'spiral', 'half'])
    for (let n = 1; n <= 4; n++) assert.ok(!isPicture(shell(['aka', 'kin', 'mizu', 'sakura'], pat(id, n))), `${id} ${n}`);
  for (const id of ['heart', 'cat', 'saturn', 'spiral']) assert.equal(patternOf(pat(id)), id);
});

test('заказы: шесть, поля заполнены, места разные', () => {
  assert.equal(ORDERS.length, 6);
  assert.equal(new Set(ORDERS.map(o => o.view)).size, 6);
  for (const o of ORDERS) {
    assert.ok(o.checks.length >= 3 && o.checks.length <= 4 && o.thanks.length >= 2 && o.almost.length >= 2, o.id);
    assert.ok(o.wish.length <= 70, `${o.id}: просьба длинная`);
    assert.ok(o.stars.length <= TRAYS, `${o.id}: партий больше, чем лотков`);
    o.stars.forEach(star);
    for (const p of [...o.letter, ...o.thanks, ...o.almost]) assert.ok(p.length <= 190, `${o.id}: ${p.length} «${p.slice(0, 30)}…»`);
  }
});

const SOLUTIONS = {
  ward: [
    [['aka', 'kin'], pat('shin', 2)],
    [['aka', 'kin'], pat('sectors', 2)],
    [['yuuyake'], pat('target', 1)],
  ],
  hill: [
    [['sakura', 'kin'], pat('shin', 2)],
    [['sakura', 'aka'], pat('heart', 2)],
    [['sakura', 'wakaba'], pat('target', 2)],
  ],
  cat: [
    [['andon', 'kin'], pat('cat', 2)],
    [['kin', 'andon', 'shiragiku'], pat('cat', 3)],
    [['andon', 'aka'], pat('heart', 2)],
  ],
  silver: [
    [['shiragiku'], pat('target', 1)],
    [['shiragiku', 'mizu'], pat('shin', 2)],
    [['sakura', 'shiragiku'], pat('flower', 2), { tail: 'silver' }],
  ],
  river: [
    [['yanagi'], pat('target', 1), { tail: 'gold' }],
    [['yanagi', 'shiragiku'], pat('target', 2), { tail: 'silver' }],
    [['yanagi', 'kin'], pat('shin', 2), { tail: 'flowers', craft: { ...good, fuse: 0.38 } }],
  ],
  master: [
    [['yuuyake', 'mizu', 'sakura'], pat('yaeshin', 3)],
    [['fuji', 'kin', 'mizu'], pat('yaeshin', 3)],
  ],
};
test('каждый заказ выполним разными путями и только тем, что уже открыто', () => {
  const done = [];
  for (const o of ORDERS) {
    const can = openedBy(done);
    for (const id of o.stars) assert.ok(can.stars.has(id), `${o.id}: партия ${id} ещё закрыта`);
    for (const [ids, slots, more] of SOLUTIONS[o.id]) {
      for (const id of ids) assert.ok(can.stars.has(id), `${o.id}: ${id} ещё закрыта`);
      assert.ok(can.tails.has(more?.tail ?? 'none'), `${o.id}: хвост ${more?.tail}`);
      const s = shell(ids, slots, more);
      full(o.id, s, ids.join('+'));
      const a = answer(o, s);
      assert.ok(a.full && o.thanks.includes(a.text));
    }
    done.push(o.id);
  }
  assert.equal(nextOrder(done), null);
});

test('готовых партий заказа хватает для исполнения каким-нибудь образцом', () => {
  for (const o of ORDERS) {
    const n = o.stars.length,
      ok = PATTERNS.some(p => ['none', 'silver'].some(tail => o.checks.every(c => c.ok(shell(o.stars, p.fill(n), { tail })))));
    assert.ok(ok, o.id);
  }
});

test('заказы не исполняются чем попало, пустой шар не проходит', () => {
  const blank = shell(['aka'], Array(SLOTS).fill(EMPTY));
  for (const o of ORDERS) assert.ok(!answer(o, blank).full, `${o.id}: пустой`);
  const green = shell(['wakaba'], pat('target', 1));
  for (const o of ORDERS) assert.ok(!answer(o, green).full, `${o.id}: зелёный`);
  assert.deepEqual(passes('silver', shell(['yosame'], pat('target', 1), { tail: 'whistle' })).at(-1), false);
  assert.equal(passes('river', shell(['yanagi'], pat('target', 1), { tail: 'gold', craft: { ...good, fuse: 0.1 } })).at(-1), false);
});

test('пара чужих звёзд не ломает заказ', () => {
  const slots = pat('yaeshin', 3);
  slots[slotIndex(0, 5)] = 1;
  slots[slotIndex(1, 3)] = 0;
  full('master', shell(['yuuyake', 'mizu', 'sakura'], slots));
  const cat = pat('cat', 2);
  cat[slotIndex(0, 7)] = EMPTY;
  full('cat', shell(['andon', 'kin'], cat));
});

test('награды открывают всё ровно по разу', () => {
  for (const [k, all] of [
    ['colors', COLORS],
    ['effects', EFFECTS],
    ['tails', TAILS],
  ])
    assert.deepEqual(UNLOCKS.flatMap(u => u[k]).sort(), Object.keys(all).sort(), k);
  assert.deepEqual(UNLOCKS.flatMap(u => u.patterns).sort(), PATTERNS.map(p => p.id).sort());
  for (const u of UNLOCKS) assert.ok(u.after === null || order(u.after), u.after);
  assert.equal(openedBy([], true).stars.size, STARS.length);
});

test('новичок без ошибок доволен, наказание мягкое, рост честный', () => {
  const s = c => shell(['aka', 'kin'], pat('shin', 2), { craft: c });
  const novice = rate(s(craftFrom({ rollEven: 0.75, dense: 1, taps: 8, cover: 0.86, evenPaper: 0.7, fuse: 0.42 })));
  assert.ok(novice.total >= 0.8, `новичок ${novice.total}`);
  const lazy = rate(s(craftFrom({ rollEven: 0.4, dense: 1, taps: 0, cover: 0.6, evenPaper: 0.4, fuse: 0.3 })));
  assert.ok(lazy.total > 0.55 && lazy.total < 0.8, `небрежный ${lazy.total}`);
  const worst = rate(s(craftFrom({ rollEven: 0, dense: 0, taps: 0, cover: 0, evenPaper: 0, fuse: 0 })));
  assert.ok(worst.total >= 0.2 && worst.total < 0.4, `худший ${worst.total}`);
  const best = rate(s(craftFrom({ rollEven: 1, dense: 1, taps: 8, cover: 1, evenPaper: 1, fuse: 0.5 })));
  assert.ok(best.total > 0.999);
  for (const r of [novice, lazy, worst, best]) {
    assert.deepEqual(
      r.marks.map(m => m.id),
      ['bon', 'kata', 'kiekuchi', 'suwari'],
    );
    for (const m of r.marks) assert.ok(m.value >= 0 && m.value <= 1 && m.text.length <= 60 && !/undefined|NaN/.test(m.text));
    assert.ok(r.rank && r.line);
  }
  const up = k => [0, 0.3, 0.6, 1].map(v => rate(s({ ...good, [k]: v })).total);
  for (const k of ['round', 'straight', 'fade'])
    assert.deepEqual(
      up(k),
      up(k).toSorted((a, b) => a - b),
    );
  const early = rate(s({ ...good, fuse: 0.1 })).marks[3].text,
    late = rate(s({ ...good, fuse: 0.9 })).marks[3].text;
  assert.notEqual(early, late);
});

test('плотность: дыры считаются, рисунок из пустот нет', () => {
  const holes = pat('target', 1);
  for (const i of [1, 4, 5, 9, 14, 22, 26, 30]) holes[i] = EMPTY;
  assert.ok(density(holes) < 0.9 && density(holes) > 0.6);
  assert.equal(density(Array(SLOTS).fill(EMPTY)), 0);
  assert.equal(density(pat('shin', 2)), 1);
});

test('имена: короткие, без повторов на типичных наборах, постоянные', () => {
  const seen = new Map();
  for (const a of STARS)
    for (const b of STARS) {
      const s = shell([a.id, b.id], a === b ? pat('target', 1) : pat('shin', 2)),
        n = autoName(s);
      assert.ok(n.length <= 32, `${n.length} «${n}»`);
      assert.ok(!/undefined/.test(n) && n === autoName(s));
      seen.set(n, [...(seen.get(n) ?? []), `${a.id}+${b.id}`]);
    }
  const total = STARS.length ** 2;
  assert.ok(seen.size >= total * 0.6, `разных имён ${seen.size} из ${total}`);
  // Сами партии без сердцевины называются по-разному все до одной.
  assert.equal(new Set(STARS.map(a => autoName(shell([a.id], pat('target', 1))))).size, STARS.length);
  assert.match(autoName(shell(['sakura', 'aka'], pat('heart', 2))), /сердце/);
  assert.match(autoName(shell(['andon', 'kin'], pat('cat', 2))), /кошка/);
  assert.equal(autoName(shell(['aka'], Array(SLOTS).fill(EMPTY))), 'Тихая ночь');
});

test('сочетание цветов в пределах 0..1, контраст выше близких оттенков', () => {
  const h = (...ids) => harmony(shell(ids, pat('yaeshin', ids.length)));
  assert.ok(h('aka', 'mizu', 'kin') > h('yosame', 'mizu', 'fuji') - 0.2);
  for (const a of STARS) for (const b of STARS) assert.ok(h(a.id, b.id) >= 0 && h(a.id, b.id) <= 1);
});

test('реплики: ключи на месте, длина до 110, чистый набор', () => {
  const keys = [
    'welcome order roll.start roll.good roll.fast roll.lumpy roll.layer roll.done dry pack.start pack.ring pack.charge pack.tap pack.close',
    'paste.start paste.gap paste.done fuse tail name evening choose window street hill roofs bridge boat barge before',
    'after.good after.ok after.poor finale.before finale.after cat idle',
  ].flatMap(s => s.split(' '));
  assert.deepEqual(Object.keys(MASTER).sort(), keys.sort());
  const all = new Set();
  for (const [k, l] of Object.entries(MASTER)) {
    assert.ok(k === 'idle' ? l.length >= 15 : l.length >= 2 && l.length <= 4, `${k}: ${l.length}`);
    for (const t of l) {
      assert.ok(t.length <= 110, `${k} ${t.length}: ${t}`);
      assert.ok(!all.has(t), `повтор: ${t}`);
      all.add(t);
      assert.ok(!/ {2}|["]|\.\.\.|[a-z]/i.test(t), `набор: ${t}`);
    }
  }
  assert.notEqual(line('cat', 0), line('cat', 1));
  assert.equal(line('нет', 3), '');
  assert.ok(TITLE_LINES.length >= 2);
  for (const [k, h] of Object.entries(HELP)) assert.ok(h.title && h.touch.length <= 100 && h.mouse.length <= 100, k);
});

/** Прогон настоящей связки с подставным ядром: когда раскроются её шары и сколько проживут. */
const LIFE = { botan: 2.9, kiku: 3.4, kamuro: 6.5, glitter: 4.2, crackle: 2.4, senrin: 2.7 };
const any = new Proxy(function () {}, {
  get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : any),
  apply: () => any,
  construct: () => any,
  set: () => true,
});
function bursts(c) {
  const list = [],
    seen = [];
  let now = 0;
  const core = new Proxy(
    {},
    {
      get: (_, k) =>
        k === 'now'
          ? now
          : k === 'ctx'
            ? { quality: { level: 2 }, events: any }
            : k === 'at'
              ? (t, f) => list.push([now + t, f])
              : k === 'launch'
                ? o => seen.push({ t: c.t + now + o.rise, end: c.t + now + o.rise + LIFE[o.shell.stars[0].effect] })
                : any,
    },
  );
  G.starmine(core, c.id, c);
  while (list.length) (([now, list.f] = list.sort((a, b) => a[0] - b[0]).shift()), list.f());
  return seen;
}

test('финал: солисты на ударах, тишина, предел раскрытий, корона последней', () => {
  const { SHOW_HITS, SHOW_LAST, SHOW_PARTS, SHOW_LEN } = G.map;
  const breath = SHOW_PARTS.find(p => p.id === 'breath');
  assert.ok(G.show.programme([]).length > 0, 'без шаров праздник тоже идёт');
  for (let n = 1; n <= 9; n++) {
    const list = Array.from({ length: n }, (_, i) => shell([STARS[i].id, STARS[i + 1].id], pat('shin', 2))),
      cues = G.show.programme(list),
      solo = cues.filter(c => c.kind === 'shell'),
      sky = solo.map(c => ({ t: c.t + c.rise, end: c.t + c.rise + 3.4 }));
    assert.ok(
      cues.every((c, i) => c.t >= 0 && c.t <= SHOW_LEN && (!i || c.t >= cues[i - 1].t)),
      `порядок ${n}`,
    );
    const want = Array.from({ length: Math.min(n, 7) }, (_, i) => i + Math.max(0, n - 7));
    assert.deepEqual(
      [...new Set(solo.map(c => c.shell))].sort((a, b) => a - b),
      want,
      `все шары ${n}`,
    );
    for (const c of solo)
      assert.ok(
        SHOW_HITS.some(h => Math.abs(h.t - c.t - c.rise) < 0.01),
        `мимо удара ${c.t}`,
      );
    const last = solo.at(-1);
    assert.ok(last.shell === n - 1 && Math.abs(last.t + last.rise - SHOW_LAST) < 0.01);
    for (const c of cues.filter(c => c.kind === 'starmine')) {
      const b = bursts(c);
      if (['peonies', 'willows', 'silver', 'thousand', 'crown'].includes(c.id)) {
        const first = Math.min(...b.map(x => x.t));
        assert.ok(
          SHOW_HITS.some(h => Math.abs(h.t - first) < 0.2) || c.id === 'crown',
          `${c.id}: первое раскрытие ${first.toFixed(2)} мимо удара`,
        );
        for (const x of b) assert.ok(x.t >= c.t, 'связка раньше вызова');
      }
      sky.push(...b);
    }
    const crown = cues.filter(c => c.kind === 'starmine').at(-1);
    assert.equal(crown.id, 'crown');
    assert.ok(bursts(crown)[0].t > SHOW_LAST + 2, 'корона не закрывает последний шар игрока');
    assert.ok(cues.some(c => c.id === 'niagara'));
    const loud = cues.filter(c => (c.kind === 'shell' || c.kind === 'starmine') && c.t > breath.from + 0.01 && c.t < breath.to - 0.01);
    assert.equal(loud.length, 0, 'тишина');
    assert.ok(!sky.some(b => b.t > breath.from + 0.01 && b.t < breath.to - 0.01), 'раскрытие в тишине');
    let peak = 0;
    for (let t = 0; t < 90; t += 0.1) {
      const k = sky.filter(b => t >= b.t && t < b.end).length;
      peak = Math.max(peak, k);
      assert.ok(k <= 10, `t=${t.toFixed(1)}, шаров ${n}: раскрытий ${k}`);
    }
    assert.ok(peak >= 6, `кульминация бледная: ${peak}`);
  }
});

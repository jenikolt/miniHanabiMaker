// Тестовые шары пиротехника. Использование: node tools/shot.mjs --only=fire --night=1 --js="$(cat qa/fire.scene.js) go('sectors')"
// Узоры: sectors, heart, spiral, halves, arrow, rings, а также один вид на весь шар: full:<вид>:<цвета через +>[:хвост]
const N = [24, 16, 8, 1],
  st = (effect, layers, even = 1) => ({ id: '', name: '', layers, effect, even }),
  pos = s => {
    let r = 0;
    while (s >= N[r]) s -= N[r++];
    return { r, i: s, a: (s / N[r]) * Math.PI * 2, d: [0.88, 0.6, 0.32, 0][r] };
  },
  make = (stars, f, o = {}) => ({
    id: 't', name: 't', stars, slots: Array.from({ length: 49 }, (_, s) => f(pos(s), s)), tail: 'gold',
    craft: { round: 1, straight: 1, fade: 1, fuse: 0.5 }, ribbon: 'red', ...o,
  }),
  rows = (r, stars) => make(stars, p => 'abcd'.indexOf(r[p.r][p.i])),
  SHELLS = {
    sectors: () => make([st('botan', ['red']), st('botan', ['aqua'])], p => (p.r === 3 ? 0 : Math.floor(((p.a / (Math.PI * 2)) * 8 + 0.01) % 8) % 2)),
    // сердце и кошка — те же строки колец, что в src/game/presets.ts
    heart: () => rows(['..aaaaa.....a.....aaaaa.', '.abbbaaabaaabbba', 'abbbbbbb', 'b'], [st('botan', ['red'], 0.9), st('botan', ['pink', 'silver'], 0.9)]),
    cat: () => rows(['..aa.c.c.........c.c.aa.', 'aaaaaaaaaaaaaaaa', '.b.....b', 'd'], [st('kiku', ['gold'], 0.9), st('botan', ['aqua'], 0.9), st('kiku', ['silver'], 0.9), st('botan', ['red'], 0.9)]),
    spiral: () => make([st('botan', ['yellow']), st('botan', ['violet'])], p => (((p.a / (Math.PI * 2)) * 2 + p.r * 0.28 + 0.01) % 1 < 0.5 ? 0 : 1)),
    halves: () => make([st('kiku', ['red']), st('kiku', ['blue'])], p => (p.a < Math.PI - 0.01 ? 0 : 1)),
    // проверка зеркала: зелёная стрелка вверх и вправо (по часовой)
    arrow: () => make([st('botan', ['green']), st('botan', ['red'])], p => (p.a < 0.05 ? 0 : p.a < Math.PI / 2 ? 1 : -1)),
    rings: () => make([st('kiku', ['gold', 'red', 'green']), st('botan', ['blue', 'silver']), st('botan', ['pink'])], p => Math.min(2, p.r)),
  },
  shell = k => {
    if (!k.startsWith('full:')) return SHELLS[k]();
    const [, e, c, tail = 'silver', q = '1,1,1,0.5', even = 1] = k.split(':'), [round, straight, fade, fuse] = q.split(',').map(Number);
    return make([st(e, c.split('+'), +even)], () => 0, { tail, craft: { round, straight, fade, fuse } });
  },
  go = (k, o = {}) => (c.fire.clear(), c.fire.launch({ shell: shell(k), ...o }));

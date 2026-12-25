// Набережная: каменный откос с кромкой, перила, лестница к воде, причал, бордюр и сток улицы, склон-основание моста.
import type { Ctx } from '../core/types';
import { BRIDGE, STREET, Y, YARD } from '../core/layout';
import { PIER, STAIRS, groundY, noise } from './ground';
import { Kit } from './kit';
import { stone } from './stones';

const S = Y.street,
  EDGE = -14;
/** Разрывы кромки: лестницы и въезд на мост. */
const GAPS: [number, number][] = [
  [STAIRS.x - STAIRS.w / 2, STAIRS.x + STAIRS.w / 2],
  [PIER.x - PIER.w / 2, PIER.x + PIER.w / 2],
  [BRIDGE.x - BRIDGE.w / 2 - 0.4, BRIDGE.x + BRIDGE.w / 2 + 0.4],
];
const inGap = (a: number, b: number) => GAPS.some(g => b > g[0] + 0.01 && a < g[1] - 0.01);

export function createQuay(ctx: Ctx) {
  // камень, видимый отовсюду
  const k = new Kit(ctx, ctx.group('yard'), 41);
  k.cast = false;
  curb(k);
  flight(k, STAIRS.x, STAIRS.w, -17.35);
  flight(k, PIER.x, PIER.w, -16.2);
  pier(k);
  shore(k);
  k.done('набережная');
  const s = new Kit(ctx, ctx.group('street'), 43);
  railing(s, STREET.x0, STREET.x1);
  gutter(s);
  s.done('улица');
  const t = new Kit(ctx, ctx.group('town'), 44);
  railing(t, YARD.x1 + 8, BRIDGE.x - 4);
  t.done('перила');
}

/** Кромка из длинных камней; у мастерской камни крупнее и видны из окна. */
function curb(k: Kit) {
  k.at(0, 0, 0);
  let x = -200;
  while (x < 200) {
    const near = Math.abs(x) < 60,
      L = near ? 1.15 + 0.3 * noise(x * 1.7, 2) : 4;
    if (!inGap(x, x + L)) {
      const y = groundY(x + L / 2, EDGE + 0.05);
      k.box(
        'stoneWall',
        x + 0.008,
        y - 0.4,
        EDGE - 0.16,
        x + L - 0.008,
        y + 0.13 + (near ? 0.012 * noise(x, 7) : 0),
        EDGE + 0.24,
        near ? '-y' : '-y-x+x',
      );
    }
    x += L;
  }
}

/** Лестница по откосу от набережной к воде. */
function flight(k: Kit, x: number, w: number, end: number) {
  const n = Math.round((EDGE - end) / 0.3);
  k.at(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const z = EDGE - i * 0.3;
    k.box('stoneWall', x - w / 2, S - 0.29 * i - 0.75, z - 0.31, x + w / 2, S - 0.285 * i + 0.01, z + (i ? 0 : 0.2), '-y+z');
  }
  for (const s of [-1, 1]) {
    const u = x + s * (w / 2 + 0.16);
    k.bar('stoneWall', [u, S - 0.02, EDGE + 0.2], [u, S - 0.285 * n - 0.0, end], 0.32, 0.6);
  }
}

function pier(k: Kit) {
  const { x, w, z1, y } = PIER,
    z0 = -16.0;
  k.at(0, 0, 0);
  const n = Math.round((z0 - z1) / 0.22);
  for (let i = 0; i < n; i++) {
    const z = z0 - ((z0 - z1) * i) / n;
    k.box('plank', x - w / 2 + 0.03 * k.rnd(), y - 0.05, z - 0.212, x + w / 2 - 0.03 * k.rnd(), y + 0.006 * k.rnd(), z, '-y');
  }
  for (const s of [-1, 1]) {
    k.bar('beam', [x + s * (w / 2 - 0.2), y - 0.14, z0], [x + s * (w / 2 - 0.2), y - 0.14, z1], 0.14, 0.18);
    for (let i = 0; i < 5; i++) {
      const z = z0 - 0.6 - ((z0 - z1 - 0.9) * i) / 4,
        up = i === 4 || i === 2 ? 0.75 : 0.02;
      k.rod('bark', [x + s * (w / 2 + 0.06), -7.5, z], [x + s * (w / 2 + 0.05), y + up, z], 0.1, 0.09, 8);
      if (up > 0.1)
        for (const q of [0.4, 0.45, 0.5])
          k.rod('rope', [x + s * (w / 2 + 0.05), y + q, z], [x + s * (w / 2 + 0.05), y + q + 0.045, z], 0.112, 0.112, 8);
    }
  }
}
/** Камни и наброска у воды — ломают прямую линию берега. */
function shore(k: Kit) {
  k.at(0, 0, 0);
  for (let i = 0; i < 150; i++) {
    const x = -112 + i * 1.75 + 1.2 * noise(i * 3.1, 2);
    if (inGap(x - 1, x + 1) || k.rnd() < 0.25) continue;
    const r = 0.35 + k.rnd() * 0.55;
    stone(k, 'stoneWall', x, -4.45, -16.95 - k.rnd() * 1.1, r, 0.5 + k.rnd() * 0.45, r * 0.7, 3, 7, 0.3);
  }
}

/** Перила к реке: деревянные столбики на каменной кромке и два бруса, между ними вода. */
function railing(k: Kit, x0: number, x1: number) {
  k.at(0, 0, 0);
  const n = Math.round((x1 - x0) / 2),
    z = EDGE + 0.04,
    y = (x: number) => groundY(x, EDGE + 0.05);
  k.cast = true;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n,
      e = x0 + ((x1 - x0) * (i + 1)) / n,
      g = y(x);
    if (inGap(x - 0.1, x + 0.1)) continue;
    k.box('cedarDark', x - 0.06, g + 0.1, z - 0.06, x + 0.06, g + 0.94, z + 0.06, '-y');
    k.box('beam', x - 0.075, g + 0.94, z - 0.075, x + 0.075, g + 0.975, z + 0.075);
    if (i === n || inGap(x, e)) continue;
    const h = y(e);
    k.rod('cedarDark', [x, g + 0.82, z], [e, h + 0.82, z], 0.042, 0.042, 8, { caps: false });
    k.rod('cedarDark', [x, g + 0.48, z], [e, h + 0.48, z], 0.033, 0.033, 7, { caps: false });
  }
}
/** Сток из плоских камней между мостовой и лотками, пороги домов. */
function gutter(k: Kit) {
  k.at(0, 0, 0);
  k.cast = false;
  let x: number = STREET.x0;
  while (x < STREET.x1) {
    const L = 0.9 + 0.2 * noise(x * 2.3, 5);
    for (const z of [-10.32, -8.62])
      k.box('stoneWall', x + 0.01, S - 0.1, z - 0.14, x + L - 0.01, S + 0.022 + 0.008 * noise(x * 3, z), z + 0.14, '-y-x+x');
    x += L;
  }
}

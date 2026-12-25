// Город и холм: кварталы домов, храмовая терраса с залом и пагодой, труба бани, рощи, тропа на холм.
import type { Ctx } from '../core/types';
import { HILL, STREET } from '../core/layout';
import { TEMPLE, groundY, noise, seeded, slope } from './ground';
import { buildHouse, palette } from './house';
import { Kit, type P3 } from './kit';
import { houses } from './lots';
import { roof } from './roof';
import { closeShell } from './shell';
import { stone } from './stones';
import { bushes, canopy, treeSet } from './trees';

export function createTownWorld(ctx: Ctx) {
  const p = palette(ctx),
    street = new Kit(ctx, ctx.group('street'), 101),
    town = new Kit(ctx, ctx.group('town'), 102);
  street.cast = town.cast = false;
  for (const h of houses()) buildHouse(h.street && h.x < STREET.x1 ? street : town, h, p);
  street.done('дома улицы');
  temple(ctx, town);
  chimney(town, -5, 33);
  closeShell(ctx, town);
  town.done('город');
  greens(ctx);
  hillPath(ctx);
}

/** Зал храма (большая кровля у самой камеры roofs), пагода, стенка террасы. */
function temple(ctx: Ctx, k: Kit) {
  const p = palette(ctx),
    y = TEMPLE.y,
    tile = p.tile,
    look = { tile, ridge: 'roofRidge' as const, wood: 'beam' as const, wall: 'plasterWall' as const };
  k.at(0, 0, 0);
  // подпорная стенка из крупного камня
  const n = 34;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      b = ((i + 1) / n) * Math.PI * 2,
      q = (t: number, r: number, h: number): P3 => [TEMPLE.x + Math.cos(t) * r, h, TEMPLE.z + Math.sin(t) * r],
      lo = (t: number) => groundY(TEMPLE.x + Math.cos(t) * (TEMPLE.r + 5), TEMPLE.z + Math.sin(t) * (TEMPLE.r + 5)) - 1.5;
    k.quad(
      'stoneWall',
      q(b, TEMPLE.r + 2.6, lo(b)),
      q(a, TEMPLE.r + 2.6, lo(a)),
      q(a, TEMPLE.r + 0.9, y + 0.5),
      q(b, TEMPLE.r + 0.9, y + 0.5),
      { u0: i * 3 },
    );
    k.quad(
      'stoneWall',
      q(b, TEMPLE.r + 0.9, y + 0.5),
      q(a, TEMPLE.r + 0.9, y + 0.5),
      q(a, TEMPLE.r + 0.3, y + 0.5),
      q(b, TEMPLE.r + 0.3, y + 0.5),
    );
    k.quad(
      'stoneWall',
      q(b, TEMPLE.r + 0.3, y + 0.5),
      q(a, TEMPLE.r + 0.3, y + 0.5),
      q(a, TEMPLE.r + 0.3, y - 0.3),
      q(b, TEMPLE.r + 0.3, y - 0.3),
    );
  }
  // главный зал
  const w = 13,
    d = 9.5,
    ry = 0.12;
  k.at(TEMPLE.x + 4.5, y, TEMPLE.z + 6.5, ry);
  k.box('stoneWall', -w / 2 - 1.6, -0.5, -d / 2 - 1.6, w / 2 + 1.6, 0.8, d / 2 + 1.6, '-y');
  k.box('plasterWall', -w / 2, 0.8, -d / 2, w / 2, 5.6, d / 2, '-y+y');
  for (let i = 0; i <= 6; i++)
    for (const s of [-1, 1]) {
      const u = -w / 2 + (w * i) / 6;
      k.rod('beam', [u, 0.8, (s * d) / 2], [u, 5.4, (s * d) / 2], 0.19, 0.18, 8, { caps: false });
      if (i < 6) {
        const z = s * (d / 2 + 0.04),
          a = u + 0.35,
          b = u + w / 6 - 0.35;
        s > 0
          ? k.quad('glowWindow', [a, 1.2, z], [b, 1.2, z], [b, 3.5, z], [a, 3.5, z])
          : k.quad('glowWindow', [b, 1.2, z], [a, 1.2, z], [a, 3.5, z], [b, 3.5, z]);
        for (let j = 1; j < 5; j++)
          k.box('beam', a + ((b - a) * j) / 5 - 0.03, 1.2, z - 0.04, a + ((b - a) * j) / 5 + 0.03, 3.5, z + 0.04, '-y+y');
        k.box('beam', a - 0.35, 3.5, z - 0.1, b + 0.35, 3.8, z + 0.1);
      }
    }
  k.box('beam', -w / 2 - 0.5, 5.2, -d / 2 - 0.5, w / 2 + 0.5, 5.6, d / 2 + 0.5);
  k.tint = [0.86, 0.9, 0.98];
  roof(k, { kind: 'irimoya', w, d, y: 5.35, over: 2.6, pitch: 0.66, detail: 2, sag: 0.62, lift: 0.75 }, look);
  pagoda(k, TEMPLE.x - 3.2, y, TEMPLE.z - 8, look);
  // колокольня-сёро
  k.at(TEMPLE.x + 8.5, y, TEMPLE.z - 6, 0.3);
  k.box('stoneWall', -2, -0.5, -2, 2, 0.7, 2, '-y');
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.bar('beam', [a * 1.45, 0.7, b * 1.45], [a * 1.15, 4, b * 1.15], 0.22, 0.22);
  k.box('beam', -1.6, 3.8, -1.6, 1.6, 4.05, 1.6);
  k.at(TEMPLE.x + 8.5, y + 1.9, TEMPLE.z - 6);
  k.lathe(
    'bronze',
    [
      [0.5, 0],
      [0.47, 0.15],
      [0.42, 0.7],
      [0.36, 1.05],
      [0.2, 1.25],
      [0, 1.3],
    ],
    14,
  );
  k.at(TEMPLE.x + 8.5, y, TEMPLE.z - 6, 0.3);
  k.tint = [0.8, 0.86, 0.95];
  roof(k, { kind: 'irimoya', w: 3, d: 2.7, y: 3.75, over: 1.15, pitch: 0.7, detail: 2, sag: 0.22, lift: 0.3 }, look);
  k.tint = [1, 1, 1];
}
/** Пятиярусная пагода: вершина выше горизонта позы roofs. */
function pagoda(k: Kit, x: number, y: number, z: number, look: Parameters<typeof roof>[2]) {
  k.at(x, y, z, 0.12);
  k.box('stoneWall', -4.2, -0.6, -4.2, 4.2, 0.9, 4.2, '-y');
  let h = 0.9;
  for (let i = 0; i < 5; i++) {
    const w = 5.2 - i * 0.55,
      H = i ? 1.7 : 2.9,
      o = 1.75 - i * 0.1;
    k.box('lacquerRed', -w / 2, h, -w / 2, w / 2, h + H, w / 2, '-y+y');
    for (let s = 0; s < 4; s++) {
      k.at(x, y, z, 0.12 + (s * Math.PI) / 2);
      k.box('plasterWall', -w / 2 + 0.2, h + 0.35, w / 2, w / 2 - 0.2, h + H - 0.5, w / 2 + 0.03, '-z');
      k.quad(
        'glowWindow',
        [-w * 0.15, h + 0.3, w / 2 + 0.05],
        [w * 0.15, h + 0.3, w / 2 + 0.05],
        [w * 0.15, h + H - 0.5, w / 2 + 0.05],
        [-w * 0.15, h + H - 0.5, w / 2 + 0.05],
      );
      for (const u of [-0.5, -0.17, 0.17, 0.5]) k.box('lacquerRed', u * w - 0.09, h, w / 2, u * w + 0.09, h + H, w / 2 + 0.12, '-z-y+y');
      // пояс кронштейнов-токё
      for (let j = 0; j < 7; j++)
        k.box('lacquerRed', -w / 2 + (w * j) / 6 - 0.1, h + H - 0.35, w / 2, -w / 2 + (w * j) / 6 + 0.1, h + H + 0.02, w / 2 + 0.75, '-z');
      if (i) {
        k.box('lacquerRed', -w / 2 - 0.55, h + 0.42, w / 2 + 0.5, w / 2 + 0.55, h + 0.5, w / 2 + 0.56);
        k.box('lacquerRed', -w / 2 - 0.55, h + 0.02, w / 2, w / 2 + 0.55, h + 0.1, w / 2 + 0.6);
      }
    }
    k.at(x, y, z, 0.12);
    k.tint = [0.72, 0.78, 0.86];
    const run = w / 2 + o,
      pitch = i === 4 ? 0.62 : 0.4;
    // скат с ребрами; над ним начинается следующий ярус
    roof(k, { kind: 'hip', w, d: w - 0.02, y: h + H - 0.12, over: o, pitch, detail: 2, sag: 0.3, lift: 0.42 }, look);
    h += H - 0.12 + (i === 4 ? run * pitch : (o + 0.32) * pitch);
  }
  // шпиль-сорин с девятью кольцами
  k.box('bronze', -0.45, h - 0.1, -0.45, 0.45, h + 0.4, 0.45);
  k.rod('bronze', [0, h + 0.3, 0], [0, h + 5.4, 0], 0.09, 0.05, 8);
  for (let i = 0; i < 9; i++)
    k.rod('bronze', [0, h + 1.0 + i * 0.36, 0], [0, h + 1.08 + i * 0.36, 0], 0.46 - i * 0.024, 0.46 - i * 0.024, 12);
  k.at(x, y + h + 5.3, z);
  k.lathe(
    'bronze',
    [
      [0.05, 0],
      [0.18, 0.18],
      [0.12, 0.36],
      [0, 0.55],
    ],
    8,
  );
}

/** Труба общественной бани: силуэт над крышами. */
function chimney(k: Kit, x: number, z: number) {
  k.at(x, groundY(x, z), z);
  k.lathe(
    'ceramicBrown',
    [
      [0.95, -1],
      [0.92, 0.5],
      [0.62, 15.6],
      [0.74, 15.7],
      [0.74, 16.1],
      [0.5, 16.1],
      [0.5, 15],
    ],
    14,
  );
  for (const y of [4, 8, 12]) k.rod('iron', [0, y, 0], [0, y + 0.12, 0], 0.9 - y * 0.02, 0.9 - y * 0.02, 14, { caps: false });
}

function greens(ctx: Ctx) {
  const r = seeded(120),
    lots = houses(),
    free = (x: number, z: number, m: number) =>
      !lots.some(h => Math.abs(h.x - x) < Math.max(h.w, h.d) / 2 + m && Math.abs(h.z - z) < Math.max(h.w, h.d) / 2 + m),
    round: [number, number, number, number][] = [],
    pines: typeof round = [],
    cedars: typeof round = [],
    low: [number, number, number][] = [];
  for (let i = 0; i < 900 && round.length < 64; i++) {
    const x = -168 + r() * 226,
      z = 1 + r() * 108;
    if (x > -13 && x < 14 && z < 13) continue;
    if (Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < TEMPLE.r + 2 || !free(x, z, 1.2)) continue;
    r() < 0.8 ? round.push([x, z, 0.55 + r() * 0.55, r() * 6]) : pines.push([x, z, 0.8 + r() * 0.4, r() * 6]);
  }
  for (let i = 0; i < 16; i++) {
    const a = 1.9 + r() * 3.1,
      q = TEMPLE.r + 4 + r() * 5;
    cedars.push([TEMPLE.x + Math.cos(a) * q, TEMPLE.z + Math.sin(a) * q, 0.75 + r() * 0.35, r() * 6]);
  }
  // лес на южных холмах — тёмный фон города со стороны реки
  canopy(ctx, ctx.group('town'), {
    ...{ x0: -330, x1: 230, line: x => 122 + 6 * noise(x * 0.02, 8), face: -1, seed: 505 },
    rows: [
      [0, 10, 6, 0.35],
      [18, 12, 7, 0.55],
      [42, 14, 8, 0.7],
      [74, 15, 10, 0.75],
      [115, 16, 12, 0.8],
    ],
  });
  // западная околица: город кончается лесом, а не голым полем
  canopy(ctx, ctx.group('town'), {
    ...{ x0: -400, x1: -171, line: () => -3, face: -1, seed: 506 },
    rows: [
      [0, 7, 6, 0.2],
      [14, 9, 7, 0.4],
      [34, 11, 8, 0.6],
      [58, 12, 9, 0.7],
      [86, 13, 10, 0.75],
    ],
  });
  // деревья в кадре позы roofs стоят близко — им подробная листва
  const close = (t: (typeof round)[0]) => t[1] > 26 && t[1] < 64 && t[0] > -62 && t[0] < 14;
  treeSet(
    ctx,
    ctx.group('town'),
    'round',
    round.filter(t => !close(t)),
    121,
    { det: 1 },
  );
  treeSet(ctx, ctx.group('town'), 'round', round.filter(close), 129, { det: 2 });
  treeSet(ctx, ctx.group('town'), 'pine', pines, 122, { det: 1 });
  treeSet(ctx, ctx.group('town'), 'cedar', cedars, 123, { det: 1 });
  // холм: рощи по бокам, середина склона открыта для вида
  // верхушка не должна торчать из-за бровки склона перед парой
  const peeks = (x: number, z: number, h: number) => {
    const view = Math.atan2(84.5 - x, 51.5 - z); // азимут от зрителя: 0 — на север, + к западу
    return z < 51 && view > -0.55 && view < 1.45 && groundY(x, z) + h > 25.2 - 0.28 * Math.hypot(84.5 - x, 51.5 - z);
  };
  const h1: typeof round = [],
    h2: typeof round = [];
  for (let i = 0; i < 700 && h1.length < 46; i++) {
    const x = 30 + r() * 125,
      z = -4 + r() * 118,
      d = Math.hypot(x - HILL.x, z - HILL.z),
      s = 0.8 + r() * 0.6;
    if (d < 13 || Math.abs(x - 125) < 9 || !free(x, z, 1.5) || peeks(x, z, 8.5 * s)) continue;
    r() < 0.7 ? h1.push([x, z, s, r() * 6]) : h2.push([x, z, s * 1.05, r() * 6]);
  }
  for (let i = 0; i < 60; i++) {
    const x = 34 + r() * 110,
      z = -5 + r() * 90;
    if (Math.hypot(x - 84.5, z - 51.5) < 32 || Math.abs(x - 125) < 6 || !free(x, z, 0.8) || peeks(x, z, 2)) continue;
    low.push([x, z, 0.6 + r() * 0.9]);
  }
  const by = (t: (typeof round)[0]) => Math.hypot(t[0] - 84.5, t[1] - 51.5) < 34;
  treeSet(
    ctx,
    ctx.group('hill'),
    'round',
    h1.filter(t => !by(t)),
    124,
    { det: 1 },
  );
  treeSet(ctx, ctx.group('hill'), 'round', h1.filter(by), 130, { det: 2 });
  treeSet(ctx, ctx.group('hill'), 'pine', h2, 125, { det: 1 });
  bushes(ctx, ctx.group('hill'), low, 126, 1);
}

/** Тропа от города к месту пары: плоские камни-ступени. Кончается за спиной пары, до зрителя позы hill не доходит. */
export const TRAIL: [number, number][] = [
  [34, 12],
  [44, 14.5],
  [52, 21],
  [57, 29],
  [64, 32],
  [68.5, 38],
  [73, 43.5],
  [78, 45.5],
];
function hillPath(ctx: Ctx) {
  const k = new Kit(ctx, ctx.group('hill'), 131);
  k.cast = false;
  for (let i = 0; i + 1 < TRAIL.length; i++) {
    const [ax, az] = TRAIL[i],
      [bx, bz] = TRAIL[i + 1],
      n = Math.round(Math.hypot(bx - ax, bz - az) / 0.72);
    for (let j = 0; j < n; j++) {
      const t = j / n,
        x = ax + (bx - ax) * t + 0.12 * noise(i * 9 + j, 1),
        z = az + (bz - az) * t + 0.12 * noise(i * 9 + j, 5),
        [sx, sz] = slope(x, z);
      const w = 0.3 + 0.08 * noise(j * 1.3, i);
      stone(k, 'stoneWall', x, groundY(x, z) - 0.17 + 0.1 * Math.min(1, Math.hypot(sx, sz)), z, w, 0.24, w * 0.7, 3, 9, 0.18);
    }
  }
  k.done('тропа');
}

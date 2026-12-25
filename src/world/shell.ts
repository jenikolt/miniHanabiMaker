// Мастерская снаружи: стены, черепичная кровля, веранда-энгава с навесом, водосток-цепь, входной козырёк. Группа yard — видна и с реки.
import type { Ctx } from '../core/types';
import { ENGAWA, OPENING, ROOM, Y } from '../core/layout';
import { Kit, type P3 } from './kit';
import { palette, pent } from './house';
import { roof } from './roof';
import { DOOR, WALL, WINDOW } from './room';
import { stone } from './stones';

const { x0, x1, z0, z1 } = ROOM,
  X0 = x0 - WALL,
  X1 = x1 + WALL,
  Z0 = z0 - WALL,
  Z1 = z1 + WALL,
  G = Y.yard,
  /** Низ навеса: у стены и у края (раньше края нельзя — закроет раскрытие в небе). */
  HOOD = { x0: -2.05, x1: 4.35, y0: 3.0, y1: 2.705, z0: Z0, z1: -4.6 };
const hoodY = (z: number) => HOOD.y0 + ((HOOD.y1 - HOOD.y0) * (z - HOOD.z0)) / (HOOD.z1 - HOOD.z0);

export function createShell(ctx: Ctx) {
  const k = new Kit(ctx, ctx.group('yard'), 21),
    p = palette(ctx);
  outside(k);
  // большая кровля: внутренний скат ниже, между ними глухой чердачный слой
  k.at(0, 0, 0);
  k.tint = [0.9, 0.93, 1];
  roof(
    k,
    { kind: 'gable', w: X1 - X0, d: Z1 - Z0, y: 3.2, over: 0.42, gover: 0.55, pitch: 0.46, detail: 2, sag: 0.1 },
    { tile: p.tile, ridge: 'roofRidge', wood: 'beam', wall: 'plasterWall' },
  );
  hood(k, p);
  engawa(k);
  drain(k);
  // козырёк над южным входом
  k.at(0, 0, Z1);
  k.tint = [0.9, 0.93, 1];
  pent(k, p, DOOR.x0 - 0.45, DOOR.x1 + 0.45, 2.55, 2.2, 0, 1.15);
  k.at(0, 0, 0);
  for (const x of [DOOR.x0 - 0.3, DOOR.x1 + 0.3]) {
    k.box('beam', x - 0.05, G - 0.1, Z1 + 0.95, x + 0.05, 2.18, Z1 + 1.05, '-y');
    k.bar('beam', [x, 2.12, Z1 + 1.05], [x, 2.42, Z1], 0.06, 0.09);
  }
  k.box('beam', DOOR.x0 - 0.5, 2.06, Z1 + 0.94, DOOR.x1 + 0.5, 2.16, Z1 + 1.06);
  k.tint = [1, 1, 1];
  k.done('дом');
}

function outside(k: Kit) {
  const top = 3.62,
    wall = (r: [number, number, number, number]) =>
      k.quad('plasterWall', [r[0], r[2], 0], [r[1], r[2], 0], [r[1], r[3], 0], [r[0], r[3], 0], { u0: r[0], v0: r[2] }),
    boards = (a: number, b: number, y0: number, y1: number) => {
      // вертикальные доски с нащельниками, чуть разной толщины
      const n = Math.max(1, Math.round((b - a) / 0.24));
      for (let i = 0; i < n; i++) {
        const u = a + ((b - a) * i) / n,
          v = a + ((b - a) * (i + 1)) / n;
        k.box('cedarDark', u, y0, 0, v - 0.004, y1, 0.018 + 0.006 * k.rnd(), '-z-y');
        if (i) k.box('beam', u - 0.018, y0, 0.018, u + 0.018, y1, 0.036, '-z-y+y');
      }
    },
    trim = (a: number, b: number, posts: number[], y0: number) => {
      k.box('beam', a, 0.95, 0, b, 1.03, 0.045, '-z');
      k.box('beam', a, top - 0.55, 0, b, top - 0.42, 0.05, '-z');
      for (const u of posts) k.box('beam', u - 0.065, y0, 0, u + 0.065, top, 0.04, '-z-y+y');
    };
  // север (лицом к реке): местная ось u = −x
  k.at(0, 0, Z0, Math.PI);
  wall([-X1, -OPENING.x1, 0, top]);
  wall([-OPENING.x1, -OPENING.x0, 2.88, top]);
  wall([-OPENING.x0, -X0, G, top]);
  boards(1.35, -X0, G, 0.95);
  for (const u of [-X1 + 0.065, -OPENING.x1 - 0.06, -OPENING.x0 + 0.06, 2.4, -X0 - 0.065])
    k.box('beam', u - 0.065, G, 0, u + 0.065, top, 0.04, '-z-y+y');
  k.box('beam', -X1, 2.45, 0, -X0, 2.57, 0.05, '-z');
  k.box('beam', -X1, 2.88, 0, -X0, 3.0, 0.05, '-z');
  // запад: окно; u = z
  k.at(X0, 0, 0, -Math.PI / 2);
  const w = WINDOW;
  wall([Z0, w.z0, G, top]);
  wall([w.z1, Z1, G, top]);
  wall([w.z0, w.z1, G, w.y0]);
  wall([w.z0, w.z1, w.y1, top]);
  boards(Z0, w.z0 - 0.1, G, 0.95);
  boards(w.z1 + 0.1, Z1, G, 0.95);
  boards(w.z0 - 0.1, w.z1 + 0.1, G, w.y0 - 0.1);
  k.box('beam', Z0, top - 0.55, 0, Z1, top - 0.42, 0.05, '-z');
  k.box('beam', w.z0 - 0.12, w.y1, -0.02, w.z1 + 0.12, w.y1 + 0.09, 0.07);
  k.box('beam', w.z0 - 0.12, w.y0 - 0.08, -0.02, w.z1 + 0.12, w.y0, 0.09);
  for (const u of [Z0 + 0.065, w.z0 - 0.07, w.z1 + 0.07, 1.7, Z1 - 0.065]) k.box('beam', u - 0.065, G, 0, u + 0.065, top, 0.04, '-z-y+y');
  // юг: вход; u = x
  k.at(0, 0, Z1);
  wall([X0, DOOR.x0, G, top]);
  wall([DOOR.x1, X1, G, top]);
  wall([DOOR.x0, DOOR.x1, DOOR.y1, top]);
  boards(DOOR.x1 + 0.1, X1, G, 0.95);
  boards(X0, DOOR.x0 - 0.1, G, 0.95);
  trim(DOOR.x1, X1, [DOOR.x1 + 0.07, -0.6, 1.6, X1 - 0.065], G);
  k.box('beam', X0, top - 0.55, 0, DOOR.x1, top - 0.42, 0.05, '-z');
  for (const u of [X0 + 0.065, DOOR.x0 - 0.07]) k.box('beam', u - 0.065, G, 0, u + 0.065, top, 0.04, '-z-y+y');
  // сдвинутая дощатая дверь
  for (let i = 0; i < 6; i++) k.box('cedar', DOOR.x1 + 0.12 + i * 0.2, G + 0.05, 0.05, DOOR.x1 + 0.316 + i * 0.2, DOOR.y1, 0.075);
  for (const y of [0.05, 0.9, 1.7]) k.box('beam', DOOR.x1 + 0.12, y, 0.075, DOOR.x1 + 1.32, y + 0.07, 0.1, '-z');
  k.box('beam', DOOR.x0 - 0.1, DOOR.y1, 0, DOOR.x1 + 1.45, DOOR.y1 + 0.1, 0.11, '-z');
  // восток: глухая; u = −z
  k.at(X1, 0, 0, Math.PI / 2);
  wall([-Z1, -Z0, G, top]);
  boards(-Z1, -Z0, G, 0.95);
  trim(-Z1, -Z0, [-Z1 + 0.065, -1.2, 1, -Z0 - 0.065], G);
}

function hood(k: Kit, p: ReturnType<typeof palette>) {
  k.at(0, 0, 0);
  const n = 15,
    { x0: a, x1: b } = HOOD;
  // стропила: их низ — заданная высота навеса
  for (let i = 0; i <= n; i++) {
    const x = a + 0.08 + ((b - a - 0.16) * i) / n;
    k.bar('cedar', [x, hoodY(HOOD.z0) + 0.035, HOOD.z0], [x, hoodY(HOOD.z1) + 0.035, HOOD.z1], 0.045, 0.07);
  }
  const up = 0.07;
  for (let i = 0; i < 6; i++) {
    const u = HOOD.z0 + ((HOOD.z1 - HOOD.z0) * i) / 6,
      v = HOOD.z0 + ((HOOD.z1 - HOOD.z0) * (i + 1)) / 6;
    k.quad('plank', [a, hoodY(u) + up, u], [b, hoodY(u) + up, u], [b, hoodY(v) + up, v], [a, hoodY(v) + up, v], {
      u0: i,
      v0: i * 0.3,
      two: true,
    });
  }
  k.box('cedarDark', a - 0.02, HOOD.y1 + 0.0, HOOD.z1 - 0.03, b + 0.02, HOOD.y1 + 0.13, HOOD.z1);
  k.tint = [0.9, 0.93, 1];
  k.at(0, 0, 0, Math.PI);
  const q = 0.11;
  k.quad(
    p.tile,
    [-b, HOOD.y1 + q, -HOOD.z1 + 0.05],
    [-a, HOOD.y1 + q, -HOOD.z1 + 0.05],
    [-a, HOOD.y0 + q + 0.1, -HOOD.z0],
    [-b, HOOD.y0 + q + 0.1, -HOOD.z0],
  );
  k.box('roofRidge', -b, HOOD.y0 + q, -HOOD.z0 - 0.0, -a, HOOD.y0 + q + 0.24, -HOOD.z0 + 0.13);
  for (const x of [-b, -a]) k.bar('roofRidge', [x, HOOD.y1 + 0.1, -HOOD.z1 + 0.04], [x, HOOD.y0 + 0.22, -HOOD.z0], 0.13, 0.17);
  k.tint = [1, 1, 1];
  k.at(0, 0, 0);
  // прогон и столбы веранды — по краям кадра
  const z = -4.2;
  k.rod('cypress', [a, 2.7, z], [b, 2.7, z], 0.075, 0.07, 12);
  for (const x of [ENGAWA.x0 + 0.06, ENGAWA.x1 - 0.06]) {
    k.box('cypress', x - 0.055, G + 0.1, z - 0.055, x + 0.055, 2.66, z + 0.055, '-y+y');
    k.box('stoneWall', x - 0.15, G - 0.1, z - 0.15, x + 0.15, G + 0.1, z + 0.15, '-y');
    k.bar('beam', [x, 2.6, z], [x, 2.72, HOOD.z0], 0.06, 0.1, false);
  }
}

function engawa(k: Kit) {
  k.at(0, 0, 0);
  const { x0: a, x1: b, z0: c, z1: d } = ENGAWA,
    n = 7,
    d1 = d - WALL + 0.0;
  for (let i = 0; i < n; i++) {
    const z = c + ((d1 - c) * i) / n,
      cut = a + (b - a) * (0.25 + 0.5 * k.rnd()),
      y = -0.001 * k.rnd();
    k.box('cypress', a, -0.035, z, cut - 0.002, y, z + (d1 - c) / n - 0.004);
    k.box('cypress', cut, -0.035, z, b, y - 0.0005, z + (d1 - c) / n - 0.004);
  }
  k.box('cedarDark', a - 0.03, -0.16, c - 0.045, b + 0.03, -0.004, c, '');
  k.box('cedarDark', a - 0.035, -0.16, c, a, -0.004, d1);
  k.box('cedarDark', b, -0.16, c, b + 0.035, -0.004, d1);
  for (let i = 0; i <= 5; i++) {
    const x = a + 0.12 + ((b - a - 0.24) * i) / 5;
    k.box('beam', x - 0.05, G, c + 0.08, x + 0.05, -0.04, c + 0.18, '-y+y');
    k.box('stoneWall', x - 0.12, G - 0.1, c + 0.02, x + 0.12, G + 0.06, c + 0.24, '-y');
  }
  // темнота под полом
  k.box('beam', a, G, d1 - 0.02, b, -0.04, d1, '-y+y-x+x');
  // камень-ступень перед верандой
  stone(k, 'stoneWall', 0.95, G - 0.1, c - 0.42, 0.82, 0.29, 0.34, 5, 8);
}

/** Кусари-дои: вода с навеса сбегает по медной цепочке из чашечек в каменную чашу. */
function drain(k: Kit) {
  const x = -0.98,
    z = HOOD.z1 - 0.075,
    y0 = HOOD.y1 + 0.04;
  k.at(0, 0, 0);
  // бамбуковый жёлоб
  const r = 0.045,
    n = 6;
  for (let i = 0; i < n; i++) {
    const p = (t: number, rr: number): [number, number] => [
        z + Math.cos(Math.PI + (Math.PI * t) / n) * rr,
        y0 + Math.sin(Math.PI + (Math.PI * t) / n) * rr,
      ],
      [za, ya] = p(i, r),
      [zb, yb] = p(i + 1, r),
      [zc, yc] = p(i, r - 0.008),
      [zd, yd] = p(i + 1, r - 0.008);
    k.quad('bamboo', [HOOD.x0, ya, za], [HOOD.x1, ya, za], [HOOD.x1, yb, zb], [HOOD.x0, yb, zb], { v0: i * 0.03 });
    k.quad('bamboo', [HOOD.x1, yc, zc], [HOOD.x0, yc, zc], [HOOD.x0, yd, zd], [HOOD.x1, yd, zd], { v0: i * 0.03 });
  }
  for (let i = 0; i < 7; i++) {
    const u = HOOD.x0 + 0.3 + (i * (HOOD.x1 - HOOD.x0 - 0.6)) / 6;
    k.box('iron', u - 0.008, y0 - r - 0.006, z - r - 0.004, u + 0.008, y0 + 0.02, z - r + 0.004);
    k.box('iron', u - 0.008, y0 - r - 0.006, z - r, u + 0.008, y0 - r, z + r);
  }
  const bottom = G + 0.24,
    m = 15,
    step = (y0 - r - bottom) / m;
  for (let i = 0; i < m; i++) {
    const y = y0 - r - step * (i + 1);
    k.at(x, y, z, i * 0.4);
    k.lathe(
      'bronze',
      [
        [0.008, 0],
        [0.02, 0.012],
        [0.034, 0.075],
        [0.031, 0.075],
        [0.016, 0.016],
      ],
      9,
    );
    k.rod('bronze', [-0.022, 0.07, 0], [0, step + 0.01, 0], 0.0022, 0.0022, 4, { caps: false });
    k.rod('bronze', [0.022, 0.07, 0], [0, step + 0.01, 0], 0.0022, 0.0022, 4, { caps: false });
  }
  k.at(x, G - 0.06, z);
  const bowl: [number, number][] = [
    [0.2, 0],
    [0.27, 0.1],
    [0.28, 0.24],
    [0.25, 0.285],
    [0.21, 0.28],
    [0.17, 0.17],
    [0.0, 0.14],
  ];
  k.lathe('stoneWall', bowl, 18);
  k.at(0, 0, 0);
  const pebbles: P3[] = [];
  for (let i = 0; i < 14; i++) {
    const a = k.rnd() * 6.28,
      q = 0.33 + k.rnd() * 0.22;
    pebbles.push([x + Math.cos(a) * q, G, z + Math.sin(a) * q]);
  }
  for (const [px, py, pz] of pebbles) stone(k, 'gravel', px, py - 0.02, pz, 0.05 + k.rnd() * 0.03, 0.05, 0.04 + k.rnd() * 0.03, 3, 6);
}

/** Издали начинка мастерской не рисуется: проёмы закрывают светящиеся сёдзи и ставни. Группа town из комнаты не видна. */
export function closeShell(ctx: Ctx, k: Kit) {
  // бумага светится ровно: рисунок «окна горят вразнобой» здесь не нужен
  const paper = ctx.mats.get('glowWindow').clone();
  if (paper.defines) delete paper.defines.ART_WINDOWS;
  k.at(0, 0, Z0 - 0.012, Math.PI);
  const a = -OPENING.x1,
    w = (OPENING.x1 - OPENING.x0) / 4;
  for (let i = 0; i < 4; i++) {
    const u = a + i * w,
      f = 0.05;
    k.box('beam', u, 0, 0, u + w, 2.45, 0.02, '-z');
    k.quad(paper, [u + f, 0.42, 0.024], [u + w - f, 0.42, 0.024], [u + w - f, 2.4, 0.024], [u + f, 2.4, 0.024]);
    for (let j = 1; j < 3; j++)
      k.quad(
        'beam',
        [u + (w * j) / 3 - 0.012, 0.42, 0.028],
        [u + (w * j) / 3 + 0.012, 0.42, 0.028],
        [u + (w * j) / 3 + 0.012, 2.4, 0.028],
        [u + (w * j) / 3 - 0.012, 2.4, 0.028],
      );
    for (let j = 1; j < 5; j++)
      k.quad(
        'beam',
        [u + f, 0.42 + j * 0.396, 0.029],
        [u + w - f, 0.42 + j * 0.396, 0.029],
        [u + w - f, 0.442 + j * 0.396, 0.029],
        [u + f, 0.442 + j * 0.396, 0.029],
      );
  }
  k.quad('cedar', [a, 2.57, 0], [-OPENING.x0, 2.57, 0], [-OPENING.x0, 2.88, 0], [a, 2.88, 0]);
  k.at(X0 - 0.012, 0, 0, -Math.PI / 2);
  k.quad(paper, [WINDOW.z0, WINDOW.y0, 0], [WINDOW.z1, WINDOW.y0, 0], [WINDOW.z1, WINDOW.y1, 0], [WINDOW.z0, WINDOW.y1, 0]);
  k.at(0, 0, Z1 + 0.012);
  k.quad(paper, [DOOR.x0, DOOR.y0, 0], [DOOR.x1, DOOR.y0, 0], [DOOR.x1, DOOR.y1, 0], [DOOR.x0, DOOR.y1, 0]);
  k.at(0, 0, 0);
}

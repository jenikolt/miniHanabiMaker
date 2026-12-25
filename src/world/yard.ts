// Двор у мастерской: дорожка из камней, прозрачная бамбуковая ограда к реке, высокая ограда по бокам, ступени на набережную, живая изгородь.
import type { Ctx } from '../core/types';
import { Y, YARD } from '../core/layout';
import { groundY, noise } from './ground';
import { Kit, type P3 } from './kit';
import { stone } from './stones';
import { bushes, treeSet } from './trees';

/** Проход в низкой ограде и ступени под ним. */
export const GATE = { x: 1.45, w: 1.7 } as const;
const G = Y.yard;

export function createYard(ctx: Ctx) {
  const k = new Kit(ctx, ctx.group('yard'), 31);
  path(k);
  steps(k);
  lowFence(k);
  for (const [x, a, b] of [
    [YARD.x0 + 0.1, YARD.z0 + 0.25, YARD.z1],
    [YARD.x1 - 0.1, YARD.z0 + 0.25, YARD.z1],
  ])
    tallFence(k, x, a, x, b);
  tallFence(k, YARD.x0 + 0.1, YARD.z1, -3.6, YARD.z1);
  tallFence(k, -1.7, YARD.z1, YARD.x1 - 0.1, YARD.z1);
  backGate(k);
  k.done('двор');

  // зелень за оградами закрывает пустоту за домом
  const at: [number, number, number][] = [];
  for (let x = -9; x < 10.5; x += 1.25) at.push([x + 0.4 * noise(x * 3, 1), 7.3 + 0.5 * noise(x * 2, 5), 0.95 + 0.35 * noise(x * 1.7, 9)]);
  for (let z = -7.6; z < 7; z += 1.3) {
    at.push([-9.3 + 0.4 * noise(z * 3, 2), z, 0.85 + 0.35 * noise(z, 3)]);
    at.push([10.2 + 0.4 * noise(z * 3, 4), z, 0.85 + 0.35 * noise(z, 6)]);
  }
  bushes(ctx, ctx.group('yard'), at, 71, 1);
  treeSet(ctx, ctx.group('yard'), 'pine', [[-10.6, -6.2, 1.02, 0.4]], 5);
  treeSet(
    ctx,
    ctx.group('yard'),
    'round',
    [
      [11.6, -3.4, 1, 1],
      [12.2, 4.6, 1.15, 2],
      [5, 9.6, 1.1, 3],
      [-6.4, 9.4, 1.2, 4],
      [-10.8, 2.4, 0.95, 5],
    ],
    6,
  );
}

/** Камни-тобииси от ступени веранды к проходу и вдоль дома ко входу. */
function path(k: Kit) {
  k.at(0, 0, 0);
  const way: [number, number][] = [
    [0.95, -5.35],
    [1.25, -5.95],
    [1.0, -6.55],
    [1.38, -7.15],
    [1.18, -7.78],
    [1.5, -8.4],
    [1.42, -9.0],
    [0.2, -5.5],
    [-0.55, -5.25],
    [-1.35, -5.5],
    [-2.15, -5.2],
    [-3.0, -5.4],
    [-3.85, -5.1],
    [-4.6, -4.7],
    [-5.05, -4.0],
    [-4.85, -3.2],
    [-5.1, -2.4],
    [-4.9, -1.6],
    [-5.15, -0.8],
    [-4.9, 0.0],
    [-5.1, 0.8],
    [-4.9, 1.6],
    [-5.1, 2.4],
    [-4.85, 3.2],
    [-4.5, 3.95],
    [-3.8, 4.4],
    [-3.05, 4.15],
  ];
  way.forEach(([x, z], i) => {
    const r = 0.27 + 0.07 * noise(i * 1.3, 4);
    stone(k, 'stoneWall', x, G - 0.09, z, r * 1.12, 0.145, r * 0.92, 4, 11, 0.16);
  });
  for (let i = 0; i < 5; i++) stone(k, 'stoneWall', -2.55 + 0.1 * noise(i, 2), G - 0.09, 3.75 + i * 0.52, 0.42, 0.14, 0.22, 4, 11, 0.12);
  // камни побольше и мох у оград
  for (const [x, z, r, h] of [
    [-6.9, -8.2, 0.75, 0.7],
    [-6.1, -8.6, 0.45, 0.4],
    [7.7, -8.0, 0.8, 0.85],
    [6.9, -8.55, 0.4, 0.35],
    [8.0, -6.9, 0.35, 0.3],
  ])
    stone(k, 'stoneWall', x, G - 0.15, z, r, h, r * 0.75, 4, 12, 0.3);
}

/** Спуск с двора на набережную и подпорная стенка двора. */
function steps(k: Kit) {
  const { x, w } = GATE,
    n = 4,
    drop = G - Y.street,
    r = 0.34;
  k.at(0, 0, 0);
  const z0 = YARD.z0 + 0.12;
  for (let i = 0; i < n; i++) {
    const top = G - (drop * i) / n + 0.02;
    k.box('stoneWall', x - w / 2, Y.street - 0.1, z0 - r * (i + 1) - 0.02, x + w / 2, top, z0 - r * i, '-y');
  }
  for (const s of [-1, 1])
    k.box('stoneWall', x + (s * w) / 2 - 0.12, Y.street - 0.1, z0 - r * n - 0.05, x + (s * w) / 2 + 0.12, G + 0.06, z0 + 0.05, '-y');
  // стенка из тёсаных камней: два ряда со смещением
  const wall = (a: number, b: number) => {
    for (const [y0, y1, sh] of [
      [Y.street - 0.1, Y.street + 0.38, 0],
      [Y.street + 0.38, G + 0.07, 0.37],
    ]) {
      let u = a;
      while (u < b - 0.05) {
        const e = Math.min(b, u + 0.62 + 0.25 * noise(u * 2.1, sh * 9) + (u === a ? sh : 0)),
          o = 0.02 * k.rnd();
        k.box('stoneWall', u + 0.006, y0, YARD.z0 - 0.14 - o, e - 0.006, y1 - 0.01, YARD.z0 + 0.14, '-y');
        u = e;
      }
    }
  };
  wall(YARD.x0 - 0.3, x - w / 2 - 0.12);
  wall(x + w / 2 + 0.12, YARD.x1 + 0.3);
}

/** Ёцумэ-гаки: редкая решётка, реку сквозь неё видно. */
function lowFence(k: Kit) {
  k.at(0, 0, 0);
  const z = YARD.z0 + 0.3,
    h = 0.62;
  for (const [a, b] of [
    [YARD.x0 + 0.1, GATE.x - GATE.w / 2],
    [GATE.x + GATE.w / 2, YARD.x1 - 0.1],
  ]) {
    const n = Math.max(1, Math.round((b - a) / 1.7));
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n,
        end = i === 0 || i === n;
      k.rod('cedarDark', [x, G - 0.1, z], [x, G + h + (end ? 0.14 : 0.04), z], end ? 0.05 : 0.036, end ? 0.048 : 0.033, 8);
    }
    for (const y of [0.16, 0.36, 0.54]) k.rod('bamboo', [a, G + y, z], [b, G + y + 0.01, z], 0.014, 0.012, 6);
    const m = Math.round((b - a) / 0.27);
    for (let i = 1; i < m; i++) {
      const x = a + ((b - a) * i) / m,
        s = i % 2 ? 0.026 : -0.026;
      k.rod('bamboo', [x, G - 0.05, z + s], [x + 0.008 * noise(i, 3), G + h - 0.02 + 0.03 * noise(i * 1.7, 8), z + s], 0.012, 0.011, 5, {
        caps: false,
      });
      if (i % 2) k.box('rope', x - 0.016, G + 0.35, z - 0.018, x + 0.016, G + 0.372, z + 0.04);
    }
  }
}

/** Кэнниндзи-гаки: сплошной ряд расщеплённого бамбука с поперечинами. */
export function tallFence(k: Kit, ax: number, az: number, bx: number, bz: number, h = 1.75) {
  const L = Math.hypot(bx - ax, bz - az),
    n = Math.round(L / 1.8),
    at = (u: number, y: number, o = 0): P3 => {
      const x = ax + ((bx - ax) * u) / L,
        z = az + ((bz - az) * u) / L;
      return [x + ((bz - az) / L) * o, groundY(x, z) + y, z - ((bx - ax) / L) * o];
    };
  k.at(0, 0, 0);
  for (let i = 0; i <= n; i++) k.rod('cedarDark', at((L * i) / n, -0.2), at((L * i) / n, h + 0.08), 0.05, 0.047, 7);
  const m = Math.round(L / 0.085);
  for (let i = 0; i < m; i++) {
    const u = (L * (i + 0.5)) / m;
    k.rod('bamboo', at(u, 0.04), at(u, h - 0.04 + 0.02 * noise(i, 1)), 0.043, 0.041, 3, { caps: false });
  }
  for (const y of [0.25, 0.75, 1.25, h - 0.08])
    for (const o of [-0.04, 0.04]) k.rod('bamboo', at(0, y, o), at(L, y, o), 0.022, 0.021, 4, { caps: false });
  k.rod('bamboo', at(0, h, 0), at(L, h, 0), 0.045, 0.043, 7);
}
/** Южная калитка напротив входа с двускатной крышечкой. */
function backGate(k: Kit) {
  k.at(0, 0, 0);
  const z = YARD.z1,
    y = groundY(-2.65, z);
  for (const x of [-3.5, -1.8]) k.box('beam', x - 0.07, y - 0.2, z - 0.07, x + 0.07, y + 2.15, z + 0.07, '-y');
  k.box('beam', -3.85, y + 2.0, z - 0.06, -1.45, y + 2.12, z + 0.06);
  for (const s of [-1, 1]) {
    k.quad(
      'cedarDark',
      ...((s > 0
        ? [
            [-4, y + 2.14, z + 0.55],
            [-1.3, y + 2.14, z + 0.55],
            [-1.3, y + 2.44, z],
            [-4, y + 2.44, z],
          ]
        : [
            [-1.3, y + 2.14, z - 0.55],
            [-4, y + 2.14, z - 0.55],
            [-4, y + 2.44, z],
            [-1.3, y + 2.44, z],
          ]) as [P3, P3, P3, P3]),
      { two: true },
    );
  }
  k.rod('bamboo', [-4.05, y + 2.46, z], [-1.25, y + 2.46, z], 0.05, 0.05, 7);
  for (let i = 0; i < 8; i++) k.box('cedar', -3.42 + i * 0.193, y + 0.12, z - 0.02, -3.42 + i * 0.193 + 0.187, y + 1.75, z + 0.01);
  for (const q of [0.4, 1.4]) k.box('cedarDark', -3.43, y + q, z - 0.045, -1.87, y + q + 0.07, z - 0.02);
}

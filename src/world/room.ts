// Мастерская изнутри: глина с соломой в деревянном каркасе, открытая кровля, доски и циновки, земляной пол дома, сёдзи.
import type { Ctx } from '../core/types';
import { OPENING, ROOM, Y } from '../core/layout';
import { noise } from './ground';
import { Kit, type P3 } from './kit';

const { x0, x1, z0, z1, domaX } = ROOM,
  /** Верх глиняных стен под скатом и подъём ската к коньку 3.9. */
  EAVE = 2.95,
  RISE = (ROOM.ridge - EAVE) / z1;
/** Толщина стен наружу. */
export const WALL = 0.16;
/** Проёмы, кроме реки: окно у таза (западная стена) и южный вход под норэн. */
export const WINDOW = { z0: -1.3, z1: 0.35, y0: 0.72, y1: 1.74 } as const;
export const DOOR = { x0: -3.15, x1: -1.95, y0: Y.doma, y1: 1.92 } as const;

/** Столб-дайкоку на границе дома: стоит севернее, чтобы из позы room таз был виден целиком. */
export const PILLAR = { x: domaX, z: -1.55, half: 0.09 } as const;

type Rect = [number, number, number, number];
/** Прямоугольник стены без проёмов: режем по сетке линий проёмов. */
function holed(r: Rect, holes: Rect[]): Rect[] {
  const us = [...new Set([r[0], r[1], ...holes.flatMap(h => [h[0], h[1]])])].filter(u => u >= r[0] && u <= r[1]).sort((a, b) => a - b),
    out: Rect[] = [];
  for (let i = 0; i + 1 < us.length; i++) {
    const mid = (us[i] + us[i + 1]) / 2,
      cut = holes.filter(h => mid > h[0] && mid < h[1]).sort((a, b) => a[2] - b[2]);
    let y = r[2];
    for (const h of cut) {
      if (h[2] > y) out.push([us[i], us[i + 1], y, h[2]]);
      y = Math.max(y, h[3]);
    }
    if (y < r[3]) out.push([us[i], us[i + 1], y, r[3]]);
  }
  return out;
}

/** Створка сёдзи в плоскости z (местной): рама, решётка кумико, бумага, нижняя доска. */
export function shoji(
  k: Kit,
  a: number,
  b: number,
  y0: number,
  y1: number,
  z: number,
  o: { cols?: number; rows?: number; board?: number } = {},
) {
  const f = 0.034,
    t = 0.015,
    board = o.board ?? 0.34,
    cols = o.cols ?? 4,
    rows = o.rows ?? 8;
  k.box('cypress', a, y0, z - t, a + f, y1, z + t);
  k.box('cypress', b - f, y0, z - t, b, y1, z + t);
  k.box('cypress', a + f, y0, z - t, b - f, y0 + 0.05, z + t, '-x+x');
  k.box('cypress', a + f, y1 - 0.045, z - t, b - f, y1, z + t, '-x+x');
  let y = y0 + 0.05;
  if (board) {
    k.box('cedar', a + f, y, z - 0.006, b - f, y + board, z + 0.006, '-x+x-y+y');
    y += board;
    k.box('cypress', a + f, y, z - t, b - f, y + 0.03, z + t, '-x+x');
    y += 0.03;
  }
  const w = b - a - 2 * f,
    h = y1 - 0.045 - y;
  for (let i = 1; i < cols; i++) {
    const u = a + f + (w * i) / cols;
    k.box('cypress', u - 0.004, y, z - 0.002, u + 0.004, y + h, z + 0.012, '-y+y');
  }
  for (let j = 1; j < rows; j++) {
    const q = y + (h * j) / rows;
    k.box('cypress', a + f, q - 0.004, z - 0.002, b - f, q + 0.004, z + 0.011, '-x+x');
  }
  const A: P3 = [a + f, y, z - 0.003],
    B: P3 = [b - f, y, z - 0.003],
    C: P3 = [b - f, y + h, z - 0.003],
    D: P3 = [a + f, y + h, z - 0.003];
  k.quad('shoji', A, B, C, D);
  k.quad('shoji', [B[0], B[1], z - 0.005], [A[0], A[1], z - 0.005], [D[0], D[1], z - 0.005], [C[0], C[1], z - 0.005]);
}

export function createRoom(ctx: Ctx) {
  const k = new Kit(ctx, ctx.group('workshop'), 11),
    floor = Y.doma,
    /** Стена в своих осях: u вдоль, z — внутрь комнаты. */
    face = (rects: Rect[]) => {
      for (const [a, b, c0, d] of rects) {
        const c = c0 === floor ? c0 - 0.2 : c0; // край уходит под пол, чтобы в стык не светило
        k.quad('plasterWall', [a, c, 0], [b, c, 0], [b, d, 0], [a, d, 0], { u0: a, v0: c });
        // заслон в толще стены: солнце не протекает на верх обвязки у самой глины
        const e = a <= -2.95 ? a - 0.1 : a,
          f = b >= 2.95 ? b + 0.1 : b;
        k.quad('beam', [e, c, -0.09], [f, c, -0.09], [f, d, -0.09], [e, d, -0.09]);
      }
    },
    post = (u: number, y0: number, y1: number, w = 0.12) => k.box('beam', u - w / 2, y0, -0.05, u + w / 2, y1, 0.035, '-z-y+y'),
    rail = (a: number, b: number, y: number, h = 0.1, out = 0.03) => k.box('beam', a, y, -0.05, b, y + h, out, '-z');

  // ── Север: проём на реку, ранма ──
  k.at(0, 0, z0);
  const O: Rect = [OPENING.x0, OPENING.x1, 0, OPENING.y1],
    RAN: Rect = [OPENING.x0, OPENING.x1, 2.57, 2.88];
  face(holed([x0, x1, floor, EAVE], [O, RAN]));
  for (const u of [x0 + 0.06, -2.4, OPENING.x0 - 0.06, OPENING.x1 + 0.06, x1 - 0.06]) post(u, u < domaX ? floor : 0, EAVE);
  k.box('beam', x0, 2.45, -WALL, x1, 2.57, 0.045); // притолока-камои
  k.box('beam', x0, 2.88, -WALL, x1, 3.0, 0.03);
  k.box('cypress', OPENING.x0 - 0.7, -0.07, -WALL, x1, 0.003, 0.18, '-y'); // порог-сикии
  for (const u of [OPENING.x0, OPENING.x1]) k.box('beam', u - (u > 0 ? 0 : 0.12), 0, -WALL, u + (u > 0 ? 0.12 : 0), 2.45, 0, '+z-y+y');
  // ранма: частые планки и две перемычки, посередине — вырез-облачко не нужен, свет рисует сам
  for (let u = OPENING.x0 + 0.045; u < OPENING.x1; u += 0.062) k.box('cedar', u - 0.008, 2.57, -0.075, u + 0.008, 2.88, -0.05, '-y+y');
  for (const y of [2.655, 2.785]) k.box('cedar', OPENING.x0, y, -0.085, OPENING.x1, y + 0.016, -0.04, '-x+x');
  for (const u of [0.4, 1.7]) k.box('beam', u - 0.03, 2.57, -0.1, u + 0.03, 2.88, 0.0, '-y+y');
  // сёдзи раздвинуты: по две створки к краям, частью в проёме — бумага светится
  shoji(k, -1.42, -0.5, 0.004, 2.45, 0.075);
  shoji(k, -1.5, -0.58, 0.004, 2.45, 0.12);
  shoji(k, 2.78, 3.7, 0.004, 2.45, 0.075);
  shoji(k, 2.84, 3.76, 0.004, 2.45, 0.12);
  rail(x0, OPENING.x0 - 0.1, 0.82, 0.08);

  // ── Запад: окно у таза. u = −z ──
  k.at(x0, 0, 0, Math.PI / 2);
  const W: Rect = [-WINDOW.z1, -WINDOW.z0, WINDOW.y0, WINDOW.y1];
  face(holed([-z1, -z0, floor, EAVE], [W]));
  for (const u of [-z1 + 0.06, -1.6, W[0] - 0.06, W[1] + 0.06, -z0 - 0.06]) post(u, floor, EAVE);
  rail(-z1, -z0, 2.55, 0.14, 0.05);
  rail(-z1, -z0, 0.18, 0.09);
  k.box('beam', W[0] - 0.12, W[3], -WALL, W[1] + 0.12, W[3] + 0.09, 0.05);
  k.box('beam', W[0] - 0.12, W[2] - 0.07, -WALL, W[1] + 0.12, W[2], 0.09);
  for (const u of [W[0], W[1]]) k.box('beam', u - 0.02, W[2], -WALL, u + 0.02, W[3], 0, '-y+y+z');
  for (let i = 1; i < 11; i++) {
    const u = W[0] + ((W[1] - W[0]) * i) / 11;
    k.rod('bamboo', [u, W[2], -0.11], [u, W[3], -0.11], 0.013, 0.012, 7, { caps: false });
  }
  for (const y of [1.02, 1.42]) k.box('cedar', W[0], y, -0.098, W[1], y + 0.02, -0.085, '-x+x');
  shoji(k, W[0] + 0.02, W[0] + 0.72, W[2], W[3], -0.045, { rows: 4, cols: 4, board: 0 }); // створка сдвинута к югу
  gable(k);

  // ── Юг: вход под норэн. u = −x ──
  k.at(0, 0, z1, Math.PI);
  const D: Rect = [-DOOR.x1, -DOOR.x0, DOOR.y0, DOOR.y1];
  face(holed([-x1, -x0, floor, EAVE], [D]));
  for (const u of [-x1 + 0.06, -2.2, -0.95, -domaX, D[0] - 0.07, D[1] + 0.07, -x0 - 0.06]) post(u, u > -domaX - 0.1 ? floor : 0, EAVE);
  k.box('beam', D[0] - 0.14, D[3], -WALL - 0.02, D[1] + 0.14, D[3] + 0.13, 0.06);
  k.box('stoneWall', D[0] - 0.05, floor - 0.1, -WALL - 0.06, D[1] + 0.05, floor + 0.035, 0.02, '-y');
  for (const u of [D[0], D[1]]) k.box('beam', u - 0.03, D[2], -WALL, u + 0.03, D[3], 0, '-y+y+z');
  rail(-x1, -x0, 2.55, 0.12, 0.045);
  rail(-x1, D[0] - 0.1, 0.0, 0.1, 0.02);
  // верхний свет над входом: решётка с бумагой
  for (let i = 1; i < 12; i++) k.box('cedar', D[0] + i * 0.1 - 0.007, D[3] + 0.13, 0.0, D[0] + i * 0.1 + 0.007, 2.55, 0.02, '-y+y');

  // ── Восток. u = z ──
  k.at(x1, 0, 0, -Math.PI / 2);
  face([[z0, z1, floor, EAVE]]);
  for (const u of [z0 + 0.06, -1.35, 0.3, 2.4, z1 - 0.06]) post(u, 0, EAVE);
  rail(z0, z1, 2.55, 0.14, 0.05);
  rail(z0, z1, 0, 0.1, 0.02);
  gable(k);

  roofInside(k);
  floors(k);
  k.done('room');
}

/** Щипцовый треугольник над стеной, стойка и прогоны. */
function gable(k: Kit) {
  k.tri('plasterWall', [z0, EAVE, 0], [z1, EAVE, 0], [0, ROOM.ridge + 0.02, 0]);
  k.box('beam', -0.07, 2.69, -0.05, 0.07, 3.8, 0.035, '-z-y+y');
  k.bar('beam', [z0, EAVE - 0.02, 0.01], [0, ROOM.ridge - 0.02, 0.01], 0.05, 0.12, false);
  k.bar('beam', [0, ROOM.ridge - 0.02, 0.01], [z1, EAVE - 0.02, 0.01], 0.05, 0.12, false);
}

function roofInside(k: Kit) {
  k.at();
  const y = (z: number) => ROOM.ridge - Math.abs(z) * RISE;
  // обрешётка: широкие доски вдоль конька
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const a = (s * z1 * i) / 9,
        b = (s * z1 * (i + 1)) / 9;
      const p: P3[] = [
        [x0, y(a), a],
        [x1, y(a), a],
        [x1, y(b), b],
        [x0, y(b), b],
      ];
      s > 0
        ? k.quad('cedar', p[0], p[1], p[2], p[3], { u0: i * 0.7, v0: i * 0.37 })
        : k.quad('cedar', p[1], p[0], p[3], p[2], { u0: i * 0.5, v0: i * 0.29 });
    }
  for (let i = 0; i <= 16; i++) {
    const x = x0 + 0.1 + ((x1 - x0 - 0.2) * i) / 16;
    for (const s of [-1, 1]) k.bar('beam', [x, y(0) - 0.05, 0], [x, y(z1) - 0.05, s * z1], 0.05, 0.075, false);
  }
  // конёк и прогоны — брёвна
  k.rod('beam', [x0, 3.72, 0], [x1, 3.72, 0], 0.095, 0.09, 12, { caps: false });
  for (const s of [-1, 1]) k.rod('beam', [x0, y(1.55) - 0.16, s * 1.55], [x1, y(1.55) - 0.165, s * 1.55], 0.075, 0.08, 10, { caps: false });
  // кривые балки поперёк: естественный изгиб ствола
  for (const [x, r] of [
    [domaX, 0.15],
    [1.6, 0.13],
  ]) {
    const n = 14,
      at = (i: number): P3 => {
        const t = (i / n) * 2 - 1;
        return [x + 0.03 * Math.sin(t * 4 + x), 2.62 + 0.17 * (1 - t * t) + 0.012 * noise(i * 0.8, x), z0 + ((z1 - z0) * i) / n];
      };
    for (let i = 0; i < n; i++) {
      const q = (j: number) => r * (1.05 - 0.012 * j + 0.05 * noise(j * 0.7, x * 3));
      k.rod('beam', at(i), at(i + 1), q(i), q(i + 1), 12, { caps: false });
    }
    for (const z of [-1.55, 0, 1.55]) k.box('beam', x - 0.055, 2.7, z - 0.055, x + 0.055, y(z) - 0.1, z + 0.055, '-y+y');
  }
  // продольная затяжка и крюки-верёвки оставлены декоратору
  k.rod('beam', [x0, 2.93, -0.42], [x1, 2.95, -0.42], 0.055, 0.06, 9, { caps: false });
  // столб-дайкоку у края дома
  const { x, z, half: h } = PILLAR;
  k.box('cedarDark', x - h, Y.doma, z - h, x + h, 2.72, z + h, '-y+y');
  k.box('stoneWall', x - h - 0.07, Y.doma, z - h - 0.07, x + h + 0.07, Y.doma + 0.07, z + h + 0.07, '-y');
}

function floors(k: Kit) {
  k.at();
  // земляной пол: утоптанная глина с мягкими буграми
  const n = 14,
    m = 26,
    y = (x: number, z: number) => Y.doma + 0.008 * noise(x * 1.7, z * 1.7) + 0.004 * noise(x * 5, z * 5),
    // края заходят под стены: в стыке не просвечивает улица
    px = (i: number) => x0 - 0.06 + ((domaX - x0 + 0.06) * i) / n,
    pz = (j: number) => z0 - 0.06 + ((z1 - z0 + 0.12) * j) / m,
    nn = (x: number, z: number): P3 => {
      const e = 0.05,
        a = -(y(x + e, z) - y(x - e, z)) / (2 * e),
        b = -(y(x, z + e) - y(x, z - e)) / (2 * e),
        l = Math.hypot(a, 1, b);
      return [a / l, 1 / l, b / l];
    };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a: P3 = [px(i), y(px(i), pz(j + 1)), pz(j + 1)],
        b: P3 = [px(i + 1), y(px(i + 1), pz(j + 1)), pz(j + 1)],
        c: P3 = [px(i + 1), y(px(i + 1), pz(j)), pz(j)],
        d: P3 = [px(i), y(px(i), pz(j)), pz(j)],
        q = [a, b, c, d];
      k.quad('earthFloor', a, b, c, d, { uv: q.map(p => [p[0], -p[2]] as [number, number]), n4: q.map(p => nn(p[0], p[2])) });
    }
  // кромка пола: толстый брус-агарикамати и обшивка под ним
  k.box('cedarDark', domaX - 0.09, -0.13, z0, domaX + 0.09, 0.004, z1, '-y+x');
  for (let i = 0; i < 24; i++)
    k.box('cedar', domaX - 0.055 - 0.006 * (i % 2), Y.doma, z0 + i * 0.25, domaX, -0.13, z0 + (i + 1) * 0.25 - 0.004, '-y+y+x');
  // ступень-сикидай у входа, под ней камень
  k.box('cedarDark', domaX - 0.52, -0.17, 1.45, domaX - 0.09, -0.125, 2.75);
  for (const z of [1.55, 2.6]) k.box('beam', domaX - 0.48, Y.doma, z, domaX - 0.12, -0.17, z + 0.08, '-y+y');
  // доски: вдоль реки, вдоль дома и по краям циновок
  k.quad('beam', [domaX, -0.03, z1 + 0.1], [x1 + 0.1, -0.03, z1 + 0.1], [x1 + 0.1, -0.03, z0 - 0.1], [domaX, -0.03, z0 - 0.1]);
  const T = { x0: -0.35, x1: 3.25, z0: -2.0, z1: 1.6 },
    plank = (a: number, b: number, c: number, d: number) => k.box('plank', a, -0.03, c, b, 0.001 * (k.rnd() - 0.6), d, '-y'),
    alongX = (a: number, b: number, c: number, d: number, w: number) => {
      const r = Math.round((d - c) / w);
      for (let i = 0; i < r; i++) {
        const z = c + ((d - c) * i) / r,
          e = c + ((d - c) * (i + 1)) / r - 0.003,
          cut = a + (b - a) * (0.3 + 0.4 * k.rnd());
        plank(a, cut - 0.002, z, e);
        plank(cut, b, z, e);
      }
    },
    alongZ = (a: number, b: number, c: number, d: number, w: number) => {
      const r = Math.round((b - a) / w);
      for (let i = 0; i < r; i++) {
        const x = a + ((b - a) * i) / r,
          e = a + ((b - a) * (i + 1)) / r - 0.003,
          cut = c + (d - c) * (0.3 + 0.4 * k.rnd());
        plank(x, e, c, cut - 0.002);
        plank(x, e, cut, d);
      }
    };
  alongX(domaX + 0.09, x1, z0 + 0.18, T.z0, 0.2);
  alongZ(domaX + 0.09, T.x0, T.z0, z1, 0.19);
  alongX(T.x0, x1, T.z1, z1, 0.2);
  alongZ(T.x1, x1, T.z0, T.z1, 0.185);
  // восемь циновок, уложенных по-праздничному: швы не сходятся крестом
  const mats: [number, number, number, number][] = [
    [0, 0, 1.8, 0.9],
    [1.8, 0, 3.6, 0.9],
    [0, 0.9, 0.9, 2.7],
    [2.7, 0.9, 3.6, 2.7],
    [0.9, 0.9, 2.7, 1.8],
    [0.9, 1.8, 2.7, 2.7],
    [0, 2.7, 1.8, 3.6],
    [1.8, 2.7, 3.6, 3.6],
  ];
  for (const [a, b, c, d] of mats) {
    const X0 = T.x0 + a + 0.002,
      X1 = T.x0 + c - 0.002,
      Z0 = T.z0 + b + 0.002,
      Z1 = T.z0 + d - 0.002,
      along = c - a > d - b, // длинная сторона вдоль X: кромка-хэри по длинным сторонам
      e = 0.03,
      h = 0.004;
    if (along) {
      k.quad('tatami', [X0, h, Z1 - e], [X1, h, Z1 - e], [X1, h, Z0 + e], [X0, h, Z0 + e], { u0: X0, v0: Z0 });
      for (const z of [Z0, Z1 - e]) k.box('tatamiEdge', X0, -0.01, z, X1, h + 0.0015, z + e, '-y-x+x');
    } else {
      k.quad('tatami', [X1 - e, h, Z1], [X1 - e, h, Z0], [X0 + e, h, Z0], [X0 + e, h, Z1], { u0: Z0, v0: X0 });
      for (const x of [X0, X1 - e]) k.box('tatamiEdge', x, -0.01, Z0, x + e, h + 0.0015, Z1, '-y-z+z');
    }
  }
}

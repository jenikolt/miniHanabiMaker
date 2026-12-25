// Кровли: скаты с прогибом и поднятыми углами, ряды полукруглой черепицы, гребни, ребра и концевые плитки-онигавара.
import type * as THREE from 'three';
import type { MatName } from '../core/types';
import { type Kit, type P3, add } from './kit';
import type { RoofKind } from './lots';

type Mat = MatName | THREE.Material;
export interface RoofLook {
  tile: Mat;
  ridge: Mat;
  /** Свесы, лобовые доски, подшивка. */
  wood: Mat;
  /** Щипец. */
  wall: Mat;
  wallTint?: P3;
}
export interface RoofSpec {
  kind: RoofKind;
  /** Стены: ширина вдоль конька и глубина. */
  w: number;
  d: number;
  /** Высота низа ската у края карниза. */
  y: number;
  over: number;
  /** Вынос щипца. */
  gover?: number;
  pitch: number;
  /** 2 — ряды черепицы настоящей формой, 1 — рёбра и толщина, 0 — только скаты. */
  detail: 0 | 1 | 2;
  /** Прогиб ската, м. */
  sag?: number;
  /** Подъём углов, м (храмы). */
  lift?: number;
  /** Шаг рядов черепицы. */
  step?: number;
}
interface Face {
  o: P3;
  /** Вдоль карниза слева направо, если смотреть снаружи. */
  dir: P3;
  /** Внутрь по горизонтали. */
  into: P3;
  W: number;
  run: number;
  rise: number;
  L: number;
  R: number;
}
const THICK = 0.13;

/** Точка ската: s — метры вдоль карниза, t — 0 у края, 1 наверху. */
function point(f: Face, s: number, t: number, sag: number, lift: number): P3 {
  const e = Math.abs((s / f.W) * 2 - 1),
    y = f.rise * t - sag * 4 * t * (1 - t) + lift * e ** 5 * (1 - t) ** 2;
  return add(add(add(f.o, f.dir, s), f.into, f.run * t), [0, 1, 0], y);
}
function face(k: Kit, f: Face, q: RoofSpec, m: RoofLook) {
  const sag = q.sag ?? 0,
    lift = q.lift ?? 0,
    nt = q.detail ? (sag > 0.12 ? 4 : 2) : 1,
    ns = lift ? 8 : 1,
    len = Math.hypot(f.run, f.rise),
    at = (u: number, t: number): [P3, number] => {
      const s = f.L * t + (f.W - f.L * t - f.R * t) * u;
      return [point(f, s, t, sag, lift), s];
    };
  for (let j = 0; j < nt; j++)
    for (let i = 0; i < ns; i++) {
      const t0 = j / nt,
        t1 = (j + 1) / nt,
        [a, ua] = at(i / ns, t0),
        [b, ub] = at((i + 1) / ns, t0),
        [c, uc] = at((i + 1) / ns, t1),
        [d, ud] = at(i / ns, t1),
        uv: [number, number][] = [
          [ua, t0 * len],
          [ub, t0 * len],
          [uc, t1 * len],
          [ud, t1 * len],
        ];
      if (Math.hypot(...add(c, d, -1)) < 0.02) k.tri(m.tile, a, b, c, uv.slice(0, 3));
      else k.quad(m.tile, a, b, c, d, { uv });
      if (q.detail && j === 0) {
        // лобовая доска и подшивка карниза
        const dn: P3 = [0, -THICK, 0],
          a2 = add(a, dn),
          b2 = add(b, dn);
        k.quad(m.ridge, a2, b2, b, a);
        const inn = Math.min(1, (q.over + 0.1) / f.run),
          c2 = add(at((i + 1) / ns, inn)[0], [0, -THICK * 1.4, 0]),
          d2 = add(at(i / ns, inn)[0], [0, -THICK * 1.4, 0]);
        k.quad(m.wood, b2, a2, d2, c2);
      }
    }
  if (q.detail === 2) {
    const step = q.step ?? 0.3,
      n = Math.floor(f.W / step),
      pad = (f.W - (n - 1) * step) / 2;
    for (let i = 0; i < n; i++) {
      const s = pad + i * step,
        top = Math.min(1, f.L > 0.01 ? s / f.L : 1, f.R > 0.01 ? (f.W - s) / f.R : 1);
      if (top < 0.06) continue;
      const seg = Math.max(1, Math.round(nt * top));
      let p = add(point(f, s, 0, sag, lift), add(f.into, [0, 0, 0], 0), -0.05);
      for (let j = 1; j <= seg; j++) {
        const e = point(f, s, (top * j) / seg, sag, lift);
        k.rod(m.tile, p, e, 0.062, 0.062, 3, { half: true, caps: false });
        p = e;
      }
    }
  }
}
/** Гребень: стопка плоских плиток, сверху валик, по концам — онигавара. */
function ridge(k: Kit, a: P3, b: P3, h: number, m: RoofLook, detail: number, horn = 0) {
  if (!detail) return void k.bar(m.ridge, a, b, 0.3, 0.3, true);
  const up = (p: P3, y: number): P3 => [p[0], p[1] + y, p[2]];
  k.bar(m.ridge, up(a, h * 0.42), up(b, h * 0.42), 0.26, h);
  k.rod(m.ridge, up(a, h * 0.92), up(b, h * 0.92), 0.105, 0.105, 5, { half: true });
  if (detail < 2) return;
  k.bar(m.ridge, up(a, h * 0.6), up(b, h * 0.6), 0.34, 0.035);
  const d = add(b, a, -1),
    l = Math.hypot(...d),
    u: P3 = [d[0] / l, d[1] / l, d[2] / l];
  for (const [p, s] of [
    [a, -1],
    [b, 1],
  ] as [P3, number][]) {
    const e = add(p, u, s * 0.06);
    k.bar(m.ridge, up(e, h * 0.2), up(e, h * 1.45 + horn), 0.42, 0.12);
    k.bar(m.ridge, up(add(e, u, s * 0.05), h * 1.15 + horn), up(add(e, u, s * 0.05), h * 1.7 + horn), 0.16, 0.14);
  }
}
/** Кровля в местных осях набора: конёк вдоль X, центр в начале. Возвращает высоту конька. */
export function roof(k: Kit, q: RoofSpec, m: RoofLook): number {
  const go = q.gover ?? (q.kind === 'gable' ? 0.45 : q.over),
    W = q.w + 2 * (q.kind === 'gable' ? go : q.over),
    D = q.d + 2 * q.over,
    run = D / 2,
    y = q.y,
    det = q.detail,
    rh = det === 2 ? 0.26 : 0.22;
  const fr = (r: number, L: number, y0: number, w: number, dep: number): Face[] => [
    { o: [-w / 2, y0, dep / 2], dir: [1, 0, 0], into: [0, 0, -1], W: w, run: r, rise: r * q.pitch, L, R: L },
    { o: [w / 2, y0, -dep / 2], dir: [-1, 0, 0], into: [0, 0, 1], W: w, run: r, rise: r * q.pitch, L, R: L },
  ];
  const ends = (r: number, y0: number, w: number, dep: number): Face[] => [
    { o: [w / 2, y0, dep / 2], dir: [0, 0, -1], into: [-1, 0, 0], W: dep, run: r, rise: r * q.pitch, L: r, R: r },
    { o: [-w / 2, y0, -dep / 2], dir: [0, 0, 1], into: [1, 0, 0], W: dep, run: r, rise: r * q.pitch, L: r, R: r },
  ];
  const hips = (r: number, y0: number, w: number, dep: number) => {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const nb = q.lift ? 5 : 1,
          f = fr(r, r, y0, w, dep)[sz > 0 ? 0 : 1],
          L = sx * sz < 0;
        let p = point(f, L ? 0 : f.W, 0, q.sag ?? 0, q.lift ?? 0);
        for (let i = 1; i <= nb; i++) {
          const t = i / nb,
            e = point(f, L ? r * t : f.W - r * t, t, q.sag ?? 0, q.lift ?? 0);
          k.bar(m.ridge, add(p, [0, 0.07, 0]), add(e, [0, 0.07, 0]), 0.24, 0.2, i === 1);
          if (det === 2) k.rod(m.ridge, add(p, [0, 0.16, 0]), add(e, [0, 0.16, 0]), 0.09, 0.09, 4, { half: true });
          p = e;
        }
      }
  };
  if (q.kind === 'hip') {
    const top = y + run * q.pitch;
    for (const f of [...fr(run, run, y, W, D), ...ends(run, y, W, D)]) face(k, f, q, m);
    if (det) hips(run, y, W, D);
    const h = Math.max(0.05, W / 2 - run);
    ridge(k, [-h, top, 0], [h, top, 0], rh, m, det);
    return top + rh;
  }
  // двускатная часть (у иримои — верхняя, меньшего размера)
  let gw = W,
    gy = y,
    gd = D,
    grun = run;
  if (q.kind === 'irimoya') {
    const r = run * 0.46;
    for (const f of [...fr(r, r, y, W, D), ...ends(r, y, W, D)]) face(k, f, q, m);
    if (det) hips(r, y, W, D);
    gw = W - 2 * r + 0.5;
    gy = y + r * q.pitch;
    gd = D - 2 * r;
    grun = gd / 2;
  }
  const top = gy + grun * q.pitch,
    flat: RoofSpec = { ...q, lift: 0, sag: (q.sag ?? 0) * (grun / run) ** 2 };
  for (const f of fr(grun, 0, gy, gw, gd)) {
    face(k, f, q.kind === 'gable' ? { ...flat } : { ...flat, over: 0.02 }, m);
    if (!det) continue;
    // боковые кромки: доска-хафу и ряд черепицы поверх
    for (const s of [0.07, f.W - 0.07]) {
      const n = (flat.sag ?? 0) > 0.05 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const a = point(f, s, i / n, flat.sag ?? 0, 0),
          b = point(f, s, (i + 1) / n, flat.sag ?? 0, 0);
        k.bar(m.wood, add(a, [0, -0.14, 0]), add(b, [0, -0.14, 0]), 0.06, 0.26, i === 0);
        k.bar(m.ridge, add(a, [0, 0.04, 0]), add(b, [0, 0.04, 0]), 0.2, 0.12, i === 0);
      }
    }
  }
  // щипцы
  const inset = q.kind === 'gable' ? go : 0.32,
    hw = gw / 2 - inset,
    dd = q.kind === 'gable' ? q.d / 2 : gd / 2,
    y0 = q.kind === 'gable' ? y + q.over * q.pitch - 0.02 : gy - 0.05;
  const tint = k.tint;
  if (m.wallTint) k.tint = m.wallTint;
  k.tri(m.wall, [hw, y0, dd], [hw, y0, -dd], [hw, top - 0.05, 0]);
  k.tri(m.wall, [-hw, y0, -dd], [-hw, y0, dd], [-hw, top - 0.05, 0]);
  k.tint = tint;
  if (q.kind === 'gable' && det) {
    // подшивка под выносом щипца
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const a: P3 = [sx * hw, y - 0.09, sz * run],
          b: P3 = [sx * (gw / 2), y - 0.09, sz * run],
          c: P3 = [sx * (gw / 2), top - 0.09, 0],
          d: P3 = [sx * hw, top - 0.09, 0];
        sx * sz > 0 ? k.quad(m.wood, b, a, d, c) : k.quad(m.wood, a, b, c, d);
      }
  }
  if (det === 2 && q.kind !== 'gable')
    for (const sx of [-1, 1]) k.box(m.wood, sx * hw - 0.03, y0 + 0.05, -0.08, sx * hw + 0.03, top - 0.25, 0.08);
  ridge(k, [-gw / 2 + 0.05, top, 0], [gw / 2 - 0.05, top, 0], rh, m, det, q.lift ? 0.25 : 0);
  return top + rh;
}

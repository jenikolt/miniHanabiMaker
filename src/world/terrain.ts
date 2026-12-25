// Земля южного берега: одна сетка с неравным шагом (щелей между материалами нет), дальний берег и островок — отдельно.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { BRIDGE, HILL, ROOM, YARD } from '../core/layout';
import { ISLET, TEMPLE, groundY, noise, shoreZ, slope } from './ground';
import { type P3, tinted } from './kit';

/** Линии сетки: отрезки [до, шаг] от start. */
const lines = (start: number, parts: [number, number][]) => {
  const out = [start];
  let a = start;
  for (const [b, step] of parts) {
    const n = Math.max(1, Math.round((b - a) / step));
    for (let i = 1; i <= n; i++) out.push(a + ((b - a) * i) / n);
    a = b;
  }
  return out;
};
type Pick = (x: number, z: number) => THREE.Material | null;

function sheet(
  root: THREE.Object3D,
  xs: number[],
  zs: number[],
  pick: Pick,
  color: (x: number, z: number, y: number) => P3,
  shadow: boolean,
) {
  const bins = new Map<
      THREE.Material,
      { pos: number[]; nor: number[]; uv: number[]; col: number[]; idx: number[]; at: Map<number, number> }
    >(),
    vert = (b: ReturnType<typeof make>, i: number, j: number) => {
      const key = i * 4096 + j,
        old = b.at.get(key);
      if (old !== undefined) return old;
      const x = xs[i],
        z = zs[j],
        y = groundY(x, z),
        [sx, sz] = slope(x, z, 0.25),
        l = Math.hypot(sx, 1, sz),
        n = b.pos.length / 3;
      b.pos.push(x, y, z);
      // дальний лесистый склон смотрит на зрителя: без скользящего блика от солнца за горой
      if (z < shoreZ(x) - 28) b.nor.push(0, 0.2, 0.98);
      else b.nor.push(-sx / l, 1 / l, -sz / l);
      b.uv.push(x, z < -14 && z > -30 ? z * 1.4 : z);
      b.col.push(...color(x, z, y));
      b.at.set(key, n);
      return n;
    },
    make = () => ({
      pos: [] as number[],
      nor: [] as number[],
      uv: [] as number[],
      col: [] as number[],
      idx: [] as number[],
      at: new Map<number, number>(),
    });
  for (let i = 0; i + 1 < xs.length; i++)
    for (let j = 0; j + 1 < zs.length; j++) {
      const m = pick((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
      if (!m) continue;
      let b = bins.get(m);
      if (!b) bins.set(m, (b = make()));
      const a = vert(b, i, j),
        c = vert(b, i + 1, j),
        d = vert(b, i + 1, j + 1),
        e = vert(b, i, j + 1);
      // диагональ — вдоль меньшего перепада
      Math.abs(b.pos[a * 3 + 1] - b.pos[d * 3 + 1]) < Math.abs(b.pos[c * 3 + 1] - b.pos[e * 3 + 1])
        ? b.idx.push(a, d, c, a, e, d)
        : b.idx.push(a, e, c, c, e, d);
    }
  for (const [mat, b] of bins) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    if (mat.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.setIndex(b.idx);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = shadow;
    m.name = 'земля:' + mat.name;
    root.add(m);
  }
}

export function createTerrain(ctx: Ctx) {
  const grass = tinted(ctx, 'grass'),
    soil = tinted(ctx, 'ground'),
    wild = tinted(ctx, 'plasterWall'), // под лесом: матовый, без светлой каймы травы
    paving = ctx.mats.get('pavingStone'),
    gravel = ctx.mats.get('gravel'),
    wall = ctx.mats.get('stoneWall');
  const xs = lines(-700, [
      [-240, 92],
      [-112, 10],
      [-74, 7],
      [-36, 3.5],
      [-9, 4.5],
      [YARD.x0 - 0.9, 1],
      [YARD.x0, 0.45],
      [ROOM.x0 + 0.1, 1.1],
      [ROOM.x1 - 0.1, 0.93],
      [YARD.x1, 1],
      [YARD.x1 + 0.9, 0.45],
      [60, 5],
      [98, 3.2],
      [108, 5],
      [116, 2.7],
      [134, 1.6],
      [180, 8],
      [260, 16],
      [700, 110],
    ]),
    zs = [
      ...lines(-24, [
        [-17, 3.5],
        [-14, 1],
        [-9.6, 1.1],
        [YARD.z0 - 0.02, 0.08],
        [YARD.z0 + 0.02, 0.04],
        [-8.4, 1.1],
        [ROOM.z0 + 0.1, 0.8],
        [ROOM.z1 - 0.1, 2],
        [YARD.z1, 1.5],
        [10, 1.4],
        [32, 3.7],
        [62, 3.4],
        [124, 9],
        [200, 19],
        [420, 55],
      ]),
    ];
  const forest = (x: number, z: number) => z > 126 || Math.abs(x + 50) > 190,
    pick: Pick = (x, z) => {
      if (x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1) return null;
      if (z < -14) return wall;
      const yard = x > YARD.x0 - 0.6 && x < YARD.x1 + 0.6;
      if (z < (yard ? YARD.z0 : -8.4)) return x > -150 && x < BRIDGE.x + 6 ? paving : gravel;
      if (yard && z < 7) return soil;
      if (Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < TEMPLE.r) return gravel;
      if (Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < TEMPLE.r + 9) return grass;
      if (forest(x, z)) return wild;
      if (Math.abs(x - BRIDGE.x) < 5 && z < 12) return paving;
      const [a, b] = slope(x, z, 2);
      return Math.hypot(a, b) > 0.14 || Math.hypot(x - HILL.x, z - HILL.z) < 26 || x > 62 ? grass : soil;
    };
  sheet(
    ctx.group('yard'),
    xs,
    zs,
    pick,
    (x, z) => {
      const n = 0.92 + 0.12 * noise(x * 0.13, z * 0.13) + 0.06 * noise(x * 0.7, z * 0.7);
      return forest(x, z) ? [0.14 * n, 0.19 * n, 0.13 * n] : [n, n, n * 0.97];
    },
    true,
  );
  // дальний берег
  sheet(
    ctx.group('far'),
    lines(-700, [
      [-300, 50],
      [-160, 14],
      [230, 9],
      [320, 15],
      [700, 50],
    ]),
    lines(-520, [
      [-340, 18],
      [-282, 10],
      [-232, 3.6],
    ]),
    (x, z) => (z > shoreZ(x) + 6 ? null : z < shoreZ(x) - 30 ? wild : grass),
    (x, z) => {
      const n = 0.9 + 0.2 * noise(x * 0.05, z * 0.05);
      return z < shoreZ(x) - 38 ? [0.1 * n, 0.14 * n, 0.1 * n] : [0.7 * n, 0.76 * n, 0.66 * n];
    },
    false,
  );
  // островок
  const s = 2.4;
  sheet(
    ctx.group('far'),
    lines(ISLET.x - ISLET.rx * 1.2, [[ISLET.x + ISLET.rx * 1.2, s]]),
    lines(ISLET.z - ISLET.rz * 1.2, [[ISLET.z + ISLET.rz * 1.2, s]]),
    (x, z) => (groundY(x, z) < -5.4 ? null : groundY(x, z) < -2.6 ? wall : grass),
    (x, z) => {
      const n = 0.75 + 0.2 * noise(x * 0.4, z * 0.4);
      return [n * 0.8, n * 0.85, n * 0.72];
    },
    false,
  );
}

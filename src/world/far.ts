// Дальний берег: слои гор в дымке, посёлок с огоньками, рощи, храмовые ворота у воды, островок с соснами.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { BRIDGE, Y } from '../core/layout';
import { ISLET, groundY, noise, seeded, shoreZ } from './ground';
import { Kit, type P3, tinted } from './kit';
import { palette } from './house';
import { roof } from './roof';
import { stone } from './stones';
import { bushes, canopy, treeSet } from './trees';

export function createFar(ctx: Ctx) {
  const g = ctx.group('far');
  village(ctx, g);
  islet(ctx, g);
  mountains(ctx, g);
}

/** Три гряды дугой вокруг мира: рельеф с гребнями и оврагами, дымку и ночной цвет даёт общий материал. */
function mountains(ctx: Ctx, g: THREE.Group) {
  const mat = tinted(ctx, 'plasterWall');
  [
    { r: 600, h: 88, amp: 46, f: 0.0075, seed: 3, deep: 190, c: [0.17, 0.25, 0.18] },
    { r: 1000, h: 165, amp: 105, f: 0.0043, seed: 17, deep: 300, c: [0.17, 0.25, 0.23] },
    { r: 1700, h: 300, amp: 215, f: 0.0025, seed: 41, deep: 480, c: [0.2, 0.27, 0.3] },
  ].forEach((l, n) => {
    const seg = 170,
      rows = 5,
      pos: number[] = [],
      uv: number[] = [],
      col: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const a = -Math.PI + (Math.PI * 2 * i) / seg,
        s = i === seg ? -Math.PI * l.r : a * l.r, // концы дуги сходятся на юге, за спиной
        side = 0.5 + 0.5 * Math.cos(a) ** 2,
        top =
          side *
          (l.h +
            l.amp * noise(s * l.f + l.seed, 1) +
            l.amp * 0.3 * noise(s * l.f * 2.6 + l.seed, 7) +
            l.amp * 0.12 * noise(s * l.f * 7, 4));
      for (let j = 0; j <= rows; j++) {
        const t = j / rows,
          // отроги: соседние столбцы выдвинуты вперёд или назад сильнее у подножия
          spur =
            (noise(s * l.f * 4 + l.seed + t * 1.4, 11 + t * 2.2) * 0.6 + noise(s * l.f * 11 - t * 2, 5 + t * 3.5) * 0.35) *
            l.deep *
            0.34 *
            (1 - t * 0.55),
          R = l.r - l.deep * (1 - t) * 0.6 + spur,
          y =
            -8 +
            (Math.max(8, top) + 8) * t ** 1.12 * (1 + 0.05 * noise(s * l.f * 14, t * 5) + (j === rows ? 0.05 * noise(s * l.f * 26, 2) : 0));
        pos.push(Math.sin(a) * R, y, -Math.cos(a) * R - 60);
        uv.push(s * 0.02, y * 0.02);
        const q = 0.85 + 0.3 * noise(s * l.f * 9, t * 6) - 0.12 * (1 - t);
        col.push(l.c[0] * q, l.c[1] * q, l.c[2] * q);
        if (i < seg && j < rows) {
          const p = i * (rows + 1) + j,
            e = p + rows + 1;
          idx.push(p, e, e + 1, p, e + 1, p + 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // нормали отклонены к зрителю: иначе солнце из-за гор даёт на пологих гранях белый блик
    const N = geo.attributes.normal,
      q = new THREE.Vector3();
    for (let i = 0; i < N.count; i++) {
      const a = -Math.PI + (Math.PI * 2 * Math.floor(i / (rows + 1))) / seg;
      q.fromBufferAttribute(N, i)
        .multiplyScalar(0.55)
        .add(new THREE.Vector3(-Math.sin(a) * 0.75, 0.05, Math.cos(a) * 0.75))
        .normalize();
      N.setXYZ(i, q.x, q.y, q.z);
    }
    const m = new THREE.Mesh(geo, mat);
    m.name = 'горы' + n;
    g.add(m);
  });
}

function village(ctx: Ctx, g: THREE.Group) {
  const k = new Kit(ctx, g, 81),
    p = palette(ctx),
    r = seeded(82);
  k.cast = false;
  const row = (off: number, step: number, x0: number, x1: number) => {
    for (let x = x0; x < x1;) {
      const w = 4.6 + r() * 3.4,
        d = 4 + r() * 1.4,
        cx = x + w / 2,
        z = shoreZ(cx) - off - r() * 4;
      x += w + step * (0.2 + r());
      if (Math.abs(cx - BRIDGE.x) < 7 || Math.abs(cx - SHRINE) < 14) continue;
      const y = groundY(cx, z),
        two = r() < 0.3,
        h = two ? 3.9 : 2.3,
        q = 0.62 + r() * 0.3;
      k.at(cx, y, z, (r() - 0.5) * 0.5);
      k.tint = [q, q * 0.95, q * 0.88];
      k.box(p.plaster, -w / 2, -1, -d / 2, w / 2, h + 0.3, d / 2, '-y+y-z');
      // окна к реке: тёплые прямоугольники и тёмные ставни
      const n = Math.max(2, Math.round(w / 2.1));
      for (let f = 0; f < (two ? 2 : 1); f++)
        for (let i = 0; i < n; i++) {
          if (r() < 0.4) continue;
          const u = -w / 2 + ((i + 0.24) * w) / n,
            v = u + (0.5 * w) / n,
            b = 0.55 + f * 1.95;
          k.quad(
            r() < 0.72 ? 'glowWindow' : 'cedarDark',
            [u, b, d / 2 + 0.05],
            [v, b, d / 2 + 0.05],
            [v, b + 1, d / 2 + 0.05],
            [u, b + 1, d / 2 + 0.05],
          );
        }
      k.tint = [q * 0.95, q, q * 1.05];
      roof(
        k,
        { kind: r() < 0.6 ? 'gable' : 'hip', w, d, y: h - 0.2, over: 0.6, pitch: 0.55, detail: 0 },
        { tile: p.tile, ridge: 'roofRidge', wood: 'beam', wall: p.plaster },
      );
    }
  };
  row(12, 3, -330, 340);
  row(23, 7, -290, 300);
  k.tint = [1, 1, 1];
  k.at(0, 0, 0);
  // береговая стенка идёт по изгибу берега
  for (let x = -330; x < 330; x += 8) {
    const a: P3 = [x, 0, shoreZ(x) - 5.4],
      b: P3 = [x + 8, 0, shoreZ(x + 8) - 5.4],
      y = (q: P3) => groundY(q[0], q[2] - 1) + 0.25;
    k.quad('stoneWall', [a[0], -5, a[2] + 0.5], [b[0], -5, b[2] + 0.5], [b[0], y(b), b[2]], [a[0], y(a), a[2]]);
  }
  k.done('дальний берег');
  canopy(ctx, g, {
    ...{ x0: -420, x1: 430, line: shoreZ, face: 1, seed: 404 },
    rows: [
      [7.5, 4.2, 5, 0.05, 0.05],
      [33, 8.5, 5, 0.25],
      [50, 11, 6, 0.45],
      [70, 13, 6.5, 0.6],
      [94, 14, 7.5, 0.7],
      [122, 15, 8.5, 0.75],
      [156, 16, 10, 0.8],
    ],
  });

  const cedars: [number, number, number, number][] = [];
  // роща криптомерий вокруг святилища у дальней воды
  for (let i = 0; i < 26; i++) {
    const x = SHRINE + (r() - 0.5) * 34;
    cedars.push([x, shoreZ(x) - 19 - r() * 20, 1.3 + r() * 0.8, r() * 6]);
  }
  treeSet(ctx, g, 'cedar', cedars, 84, { det: 0 });
  const t = new Kit(ctx, g, 86),
    tz = shoreZ(SHRINE) - 9;
  t.cast = false;
  torii(t, ctx, SHRINE, groundY(SHRINE, tz), tz, 1.7, 0);
  t.done('ворота');
}
/** Святилище на дальнем берегу, x. */
const SHRINE = -118;

/** Тории: модель модельера или свои брусья. */
function torii(k: Kit, _ctx: Ctx, x: number, y: number, z: number, s: number, yaw: number) {
  k.at(x, y, z, yaw, s);
  for (const u of [-1, 1]) {
    k.rod('lacquerRed', [u * 1.72, -1.2, 0], [u * 1.5, 3.9, 0], 0.17, 0.15, 10, { caps: false });
    k.rod('lacquerBlack', [u * 1.74, -1.2, 0], [u * 1.7, 0.35, 0], 0.2, 0.2, 10);
  }
  k.bar('lacquerRed', [-2.05, 3.1, 0], [2.05, 3.1, 0], 0.16, 0.28);
  k.box('lacquerRed', -0.14, 3.24, -0.07, 0.14, 3.95, 0.07);
  // верхняя перекладина с приподнятыми концами
  const n = 8,
    p = (i: number, h: number): P3 => {
      const u = (i / n) * 2 - 1;
      return [u * 2.55, 4.0 + h + 0.26 * Math.abs(u) ** 2.6, 0];
    };
  for (let i = 0; i < n; i++) {
    k.bar('lacquerRed', p(i, 0), p(i + 1, 0), 0.26, 0.24, i === 0 || i === n - 1);
    k.bar('lacquerBlack', p(i, 0.2), p(i + 1, 0.2), 0.4, 0.16, i === 0 || i === n - 1);
  }
}

function islet(ctx: Ctx, g: THREE.Group) {
  const { x, z, rx, rz } = ISLET,
    k = new Kit(ctx, g, 91);
  k.cast = false;
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + 0.1 * noise(i, 2),
      q = 0.8 + 0.12 * noise(i * 1.9, 5),
      s = 0.7 + k.rnd() * 1.3;
    stone(
      k,
      'stoneWall',
      x + Math.cos(a) * rx * q,
      Y.water - 0.5,
      z + Math.sin(a) * rz * q,
      s,
      0.7 + s * 0.6 * k.rnd() + 0.3,
      s * 0.8,
      3,
      7,
      0.35,
    );
  }
  // святилище-хокора
  const gy = groundY(x + 1, z);
  k.at(x + 1, gy, z, 0.25);
  k.box('stoneWall', -1.3, -1, -1.2, 1.3, 0.35, 1.2, '-y');
  k.box('cedarDark', -0.85, 0.35, -0.7, 0.85, 1.9, 0.7);
  k.quad('glowWindow', [-0.45, 0.6, 0.72], [0.45, 0.6, 0.72], [0.45, 1.6, 0.72], [-0.45, 1.6, 0.72]);
  k.tint = [0.8, 0.85, 0.9];
  roof(
    k,
    { kind: 'gable', w: 1.9, d: 1.6, y: 1.8, over: 0.5, gover: 0.4, pitch: 0.8, detail: 1, sag: 0.08 },
    { tile: palette(ctx).tile, ridge: 'roofRidge', wood: 'beam', wall: 'cedarDark' },
  );
  k.tint = [1, 1, 1];
  torii(k, ctx, x + 6.5, Y.water - 0.4, z + rz + 3.2, 1.25, 0.25);
  k.done('островок');
  treeSet(
    ctx,
    g,
    'pine',
    [
      [x - 5, z - 1, 1.35, 0.5],
      [x + 5.5, z - 2, 1.6, 2.4],
      [x - 9, z + 1.5, 0.95, 4],
      [x + 0.5, z - 4, 1.15, 5.2],
      [x + 9.5, z + 0.5, 0.85, 1.4],
    ],
    92,
    { det: 2 },
  );
  bushes(
    ctx,
    g,
    [
      [x - 3, z + 3, 1.2],
      [x + 4, z + 3.4, 1],
      [x - 7.5, z - 2.5, 1.3],
      [x + 8, z - 2.6, 1.1],
      [x - 11.5, z, 1],
    ],
    93,
    1,
  );
}

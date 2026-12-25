// Дальний берег: слои гор в дымке, посёлок с огоньками, рощи, храмовые ворота у воды, островок с соснами.
import * as THREE from 'three';
import type { Ctx, Part } from '../core/types';
import { BRIDGE, Y } from '../core/layout';
import { ISLET, groundY, noise, seeded } from './ground';
import { Kit, type P3 } from './kit';
import { palette } from './house';
import { roof } from './roof';
import { stone } from './stones';
import { bushes, treeSet } from './trees';

/** Цвет слоёв от ближнего к дальнему: день, закат, ночь. Верх силуэта и дымка у подножия. */
const TONES: Record<'day' | 'dusk' | 'night', [top: number, foot: number][]> = {
  day: [
    [0x4f6b62, 0x7f9a98],
    [0x6b8790, 0x9db7bf],
    [0x8ea9b8, 0xb9cfd8],
  ],
  dusk: [
    [0x33303f, 0x6d5057],
    [0x51455c, 0x9a6c68],
    [0x7a6079, 0xcb8d74],
  ],
  night: [
    [0x070a12, 0x0e1420],
    [0x0b101c, 0x151d2e],
    [0x111828, 0x1c263a],
  ],
};
export function createFar(ctx: Ctx): Part {
  const g = ctx.group('far');
  village(ctx, g);
  islet(ctx, g);
  return mountains(ctx, g);
}

function mountains(ctx: Ctx, g: THREE.Group): Part {
  const layers = [
      { r: 560, h: 74, amp: 34, f: 0.0072, seed: 3 },
      { r: 980, h: 150, amp: 85, f: 0.0042, seed: 17 },
      { r: 1700, h: 285, amp: 190, f: 0.0026, seed: 41 },
    ],
    items = layers.map((l, n) => {
      // дуга вокруг мира: север подробно, по бокам ниже; центр дуги у мастерской
      const seg = 200,
        pos: number[] = [],
        k: number[] = [],
        idx: number[] = [];
      for (let i = 0; i <= seg; i++) {
        const a = -Math.PI * 1.12 + (Math.PI * 2.24 * i) / seg,
          x = Math.sin(a) * l.r,
          z = -Math.cos(a) * l.r - 60,
          s = a * l.r,
          side = 0.55 + 0.45 * Math.cos(a) ** 2,
          ridge = Math.abs(noise(s * l.f * 2.1 + l.seed, 7)),
          y =
            side *
            (l.h +
              l.amp * noise(s * l.f + l.seed, 1) +
              l.amp * 0.5 * (0.5 - ridge) +
              l.amp * 0.12 * noise(s * l.f * 7, 3) +
              2.2 * (n ? 0 : noise(s * 0.12, 9)));
        pos.push(x, -8, z, x, Math.max(6, y), z);
        k.push(0, 1);
        if (i < seg) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('k', new THREE.Float32BufferAttribute(k, 1));
      geo.setIndex(idx);
      const mat = new THREE.ShaderMaterial({
        uniforms: { top: { value: new THREE.Color() }, foot: { value: new THREE.Color() } },
        vertexShader:
          'attribute float k; varying float h; void main(){ h=k; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform vec3 top,foot; varying float h; void main(){ gl_FragColor=vec4(mix(foot,top,smoothstep(.0,.9,h)),1.); }',
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(geo, mat);
      m.name = 'горы' + n;
      m.renderOrder = -5 - n;
      m.frustumCulled = false;
      g.add(m);
      return mat;
    }),
    col = (hex: number) => new THREE.Color(hex),
    pal = Object.fromEntries(Object.entries(TONES).map(([n, l]) => [n, l.map(([a, b]) => [col(a), col(b)])])) as Record<
      string,
      THREE.Color[][]
    >;
  let last = -1;
  return {
    update() {
      const n = ctx.env.night;
      if (Math.abs(n - last) < 0.002) return;
      last = n;
      const [a, b, t] = n < 0.5 ? ['day', 'dusk', n * 2] : ['dusk', 'night', n * 2 - 1];
      items.forEach((m, i) => {
        m.uniforms.top.value.lerpColors(pal[a as string][i][0], pal[b as string][i][0], t as number);
        m.uniforms.foot.value.lerpColors(pal[a as string][i][1], pal[b as string][i][1], t as number);
      });
    },
  };
}

function village(ctx: Ctx, g: THREE.Group) {
  const k = new Kit(ctx, g, 81),
    p = palette(ctx),
    r = seeded(82);
  k.cast = false;
  const row = (z0: number, step: number, x0: number, x1: number) => {
    for (let x = x0; x < x1;) {
      const w = 6.5 + r() * 5,
        d = 5.5 + r() * 2,
        cx = x + w / 2,
        z = z0 + (r() - 0.5) * 5 - 5 * noise(cx * 0.013, 4);
      x += w + step * (0.25 + r());
      if (Math.abs(cx - BRIDGE.x) < 8 || Math.abs(cx + 118) < 16) continue;
      const y = groundY(cx, z),
        two = r() < 0.4,
        h = two ? 5 : 2.9,
        q = 0.8 + r() * 0.35;
      k.at(cx, y, z, (r() - 0.5) * 0.3);
      k.tint = [q, q * 0.97, q * 0.92];
      k.box(p.plaster, -w / 2, -1, -d / 2, w / 2, h + 0.3, d / 2, '-y+y-z');
      // окна к реке: тёплые прямоугольники и тёмные ставни
      const n = Math.max(2, Math.round(w / 2.4));
      for (let f = 0; f < (two ? 2 : 1); f++)
        for (let i = 0; i < n; i++) {
          if (r() < 0.4) continue;
          const u = -w / 2 + ((i + 0.22) * w) / n,
            v = u + (0.56 * w) / n,
            b = 0.7 + f * 2.5;
          k.quad(
            r() < 0.72 ? 'glowWindow' : 'cedarDark',
            [u, b, d / 2 + 0.05],
            [v, b, d / 2 + 0.05],
            [v, b + 1.25, d / 2 + 0.05],
            [u, b + 1.25, d / 2 + 0.05],
          );
        }
      k.tint = [q * 0.95, q, q * 1.08];
      roof(
        k,
        { kind: r() < 0.6 ? 'gable' : 'hip', w, d, y: h - 0.2, over: 0.8, pitch: 0.55, detail: 0 },
        { tile: p.tile, ridge: 'roofRidge', wood: 'beam', wall: p.plaster },
      );
    }
  };
  row(-284, 3, -330, 340);
  row(-297, 6, -300, 310);
  row(-312, 12, -260, 280);
  // береговая стенка и сходни
  k.tint = [1, 1, 1];
  k.at(0, 0, 0);
  for (let x = -330; x < 330; x += 11) {
    const y = groundY(x + 5, -277);
    k.box('stoneWall', x, -5, -276.5, x + 11.05, y + 0.25, -275.6, '-y-z');
  }
  k.done('дальний берег');

  const trees: [number, number, number, number][] = [],
    pines: typeof trees = [],
    cedars: typeof trees = [];
  for (let i = 0; i < 95; i++) {
    const x = -340 + i * 7.2 + 5 * noise(i * 2.7, 1),
      z = -322 - 16 * r();
    trees.push([x, z, 1.1 + r() * 0.9, r() * 6]);
  }
  for (let i = 0; i < 46; i++) {
    const x = -330 + i * 14.5 + 8 * noise(i * 1.7, 3);
    if (Math.abs(x - BRIDGE.x) > 9) trees.push([x, -279.5 - r() * 3, 0.6 + r() * 0.45, r() * 6]);
  }
  // роща криптомерий вокруг святилища у дальней воды
  for (let i = 0; i < 34; i++) cedars.push([-118 + (r() - 0.5) * 52, -296 - r() * 26, 1.35 + r() * 0.9, r() * 6]);
  for (let i = 0; i < 60; i++) cedars.push([-360 + i * 12.5 + 6 * noise(i, 9), -352 - r() * 50, 1.5 + r() * 1.1, r() * 6]);
  treeSet(ctx, g, 'round', trees, 83, { det: 1 });
  treeSet(ctx, g, 'cedar', cedars, 84, { det: 1 });
  treeSet(ctx, g, 'pine', pines, 85, { det: 1 });
  const t = new Kit(ctx, g, 86);
  t.cast = false;
  torii(t, ctx, -118, groundY(-118, -281), -281, 1.7, 0);
  t.done('ворота');
}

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

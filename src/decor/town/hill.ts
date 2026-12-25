// Холм. Поза hill: пара впереди чуть левее середины. Сосна справа держит верх кадра, мискант — нижние углы. Всё, кроме пары, считается от камеры позы.
import * as THREE from 'three';
import { ANCHORS, POSES } from '../../core/layout';
import { groundY } from '../../world/ground';
import { TRAIL } from '../../world/town';
import { matrix, seeded, type Kit, type V3 } from './kit';
import type { Lanterns } from './lanterns';
import { herbs, pine } from './plants';
import { basket, bottle, geta, uchiwa } from './shapes';

const { eye: E, look: L } = POSES.hill,
  EYE = [E[0], E[2]] as const,
  VIEW = Math.atan2(L[0] - E[0], E[2] - L[2]);
/** Точка перед камерой: угол от оси взгляда (вправо +), расстояние. */
const ahead = (a: number, d: number): [number, number] => [EYE[0] + Math.sin(VIEW + a) * d, EYE[1] - Math.cos(VIEW + a) * d];
const on = (x: number, z: number, up = 0): V3 => [x, groundY(x, z) + up, z];

export function createHill(k: Kit, sign: THREE.Material, lan: Lanterns) {
  const [cx, , cz] = ANCHORS.couple,
    r = seeded(4021),
    h = herbs(k),
    q = [0.4, 0.7, 1][k.ctx.quality.level];
  picnic(k, sign, cx, cz);
  // каменный фонарь у тропы слева, второй — у ступеней ниже
  for (const [a, d, y] of [
    [-0.47, 11.5, 0.5],
    [0.33, 15, -0.4],
  ] as const) {
    const [x, z] = ahead(a, d);
    if (k.has('lantern_stone')) k.model('lantern_stone', on(x, z, -0.05), y);
    else stoneLantern(k, on(x, z, -0.05), y);
  }
  // сосна-рамка: корень за правым краем, ветви над парой выше раскрытия
  const [px, pz] = ahead(0.68, 8.2),
    by = groundY(px, pz) - 0.15;
  pine(
    k,
    [px, by, pz],
    [
      [0, 0, 0],
      [0.25, 1.3, 0.05],
      [-0.1, 2.7, -0.1],
      [-0.75, 4.0, 0],
      [-0.8, 5.3, 0.15],
      [-1.5, 6.5, 0.2],
    ],
    0.27,
    [
      { t: 0.66, to: [-3.7, 5.75, -1.0], r: 0.1, pads: 7 },
      { t: 0.82, to: [-5.4, 7.0, 0.2], r: 0.085, pads: 9 },
      { t: 0.5, to: [1.9, 3.7, 0.5], r: 0.07, pads: 4 },
      { t: 0.45, to: [-1.9, 3.5, -1.3], r: 0.05, pads: 2 },
      { t: 0.97, to: [-2.6, 7.5, 0.9], r: 0.06, pads: 4 },
    ],
    99,
  );
  // бумажный фонарь на нижней ветви
  lan.add(k, [px - 1.75, by + 3.3, pz - 1.15], 'round', 2, 0.6, 1);
  const clear = (x: number, z: number) => {
    if (Math.hypot(x - cx, z - cz) < 1.05) return true;
    for (let i = 5; i + 1 < TRAIL.length; i++) {
      const [ax, az] = TRAIL[i],
        [bx, bz] = TRAIL[i + 1],
        t = THREE.MathUtils.clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1);
      if (Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < 0.33) return true;
    }
    return false;
  };
  const lawn: THREE.Matrix4[] = [],
    grass: THREE.Matrix4[] = [],
    tall: THREE.Matrix4[] = [];
  // густо у ног зрителя, реже к бровке; по краям кадра гуще, чем в середине
  for (let i = 0; i < 2150 * q; i++) {
    const a = (r() + r() - 1) * 1.3,
      d = 0.95 + 22 * r() ** 2.2,
      [x, z] = ahead(a, d);
    if (clear(x, z)) continue;
    // под парой и в середине кадра трава низкая: силуэт читается целиком
    const near = Math.hypot(x - cx, z - cz) < 2.6 || (Math.abs(a + 0.12) < 0.24 && d > 2.6),
      s = (0.75 + r() * 0.7) * (near ? 0.85 : 0.82 + d * 0.028);
    (near ? lawn : d > 3 && r() < 0.2 ? tall : grass).push(matrix(on(x, z, -0.02), [0, r() * 6.28, 0], s));
  }
  for (let i = 0; i < 1500 * q; i++) {
    const [x, z] = ahead(-0.02 + (r() - 0.5) * 1.3, 2.2 + 13 * r() ** 1.3);
    if (!clear(x, z)) lawn.push(matrix(on(x, z, -0.02), [0, r() * 6.28, 0], 0.7 + r() * 0.8));
  }
  h.lawn(lawn);
  h.grass(grass);
  h.tall(tall);
  // мискант: плотно в нижних углах, редко по бровке — силуэты на фоне реки
  const su: THREE.Matrix4[] = [],
    plant = (a: number, d: number, s: number) => {
      const [x, z] = ahead(a, d);
      if (!clear(x, z)) su.push(matrix(on(x, z, -0.05), [0, r() * 6.28, 0], s));
    };
  for (let i = 0; i < 8; i++) plant(-0.62 - r() * 0.4, 3.4 + r() * 3, 0.66 + r() * 0.3);
  for (let i = 0; i < 8; i++) plant(0.56 + r() * 0.45, 3.6 + r() * 3.4, 0.62 + r() * 0.3);
  for (let i = 0; i < 16; i++) {
    const a = (r() - 0.5) * 1.8;
    if (Math.abs(a + 0.12) > 0.3) plant(a, 13 + r() * 7, 0.8 + r() * 0.4);
  }
  h.susuki(su);
  const bed = (n: number, c: [number, number][], spread: number) =>
    Array.from({ length: n }, (_, i) => {
      const [a, d] = c[i % c.length],
        [x, z] = ahead(a + (r() - 0.5) * spread, d + (r() - 0.5) * spread * d * 0.8);
      return matrix(on(x, z), [(r() - 0.5) * 0.2, r() * 6.28, (r() - 0.5) * 0.2], 0.85 + r() * 0.4);
    });
  // последние в каждом списке — у самых ног: на широком экране они под кадром, на вертикальном телефоне заполняют низ
  const lilies: [number, number][] = [
      [-0.5, 7],
      [0.34, 5.4],
      [0.12, 2.5],
      [-0.42, 10.5],
      [-0.3, 2.3],
    ],
    small: [number, number][] = [
      [-0.42, 4.6],
      [0.2, 6.2],
      [-0.12, 2.0],
      [0.42, 8],
      [0.3, 2.2],
    ];
  h.lily(bed(46, lilies, 0.22));
  h.wild(bed(48, small, 0.32));
}
/** Покрывало пары и всё, что они принесли. Пара сидит лицом к барже. */
function picnic(k: Kit, sign: THREE.Material, x: number, z: number) {
  const y = groundY(x, z),
    face = Math.atan2(x, z + 210);
  k.in(x, y, z, face, () => {
    const g = new THREE.PlaneGeometry(1.95, 1.45, 14, 10).rotateX(-Math.PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, 0.03 + 0.014 * Math.sin(p.getX(i) * 6 + 1) * Math.cos(p.getZ(i) * 7));
    g.computeVertexNormals();
    k.mesh(g, 'clothIndigo');
    for (const e of [-1, 1]) k.box('clothWhite', 1.95, 0.008, 0.035, [0, 0.042, e * 0.66]);
    basket(k, [0.78, 0.04, 0.22], 0.5, 1.05);
    for (const [bx, bz] of [
      [0.62, 0.52],
      [0.74, 0.56],
    ])
      bottle(k, k.mats.bottle(), [bx, 0.04, bz], 0.23, 0.032, 12);
    uchiwa(k, sign, [-0.72, 0.07, 0.45], [-1.45, 0, 0.7], 1.1);
    k.lathe(
      'lacquerRed',
      [
        [0.001, 0],
        [0.1, 0.005],
        [0.13, 0.03],
        [0.125, 0.03],
        [0.09, 0.012],
      ],
      [0.42, 0.045, 0.5],
      [0, 0, 0],
      18,
    );
    for (let i = 0; i < 3; i++) k.ball([0xf0b8c4, 0xf6f1e2, 0x9dbb74][i], 0.026, [0.39 + i * 0.04, 0.085, 0.5 + (i % 2) * 0.03], 1, 10);
    // гэта рядышком, как сидит пара: её слева, с красным ремешком, его справа, побольше
    geta(k, [-0.18, 0.0, 0.97], 0.05, 0xb8281e, 0.9, 0.05);
    geta(k, [0.16, 0.0, 0.95], -0.1, 0x1c1a1c, 1.1, 0.06);
  });
}
function stoneLantern(k: Kit, p: V3, yaw: number) {
  k.in(p[0], p[1], p[2], yaw, () => {
    k.cyl('stoneWall', 0.3, 0.24, 0.16, [0, 0, 0], [0, 0, 0], 6);
    k.cyl('stoneWall', 0.12, 0.1, 0.7, [0, 0.16, 0], [0, 0, 0], 8);
    k.cyl('stoneWall', 0.14, 0.25, 0.14, [0, 0.86, 0], [0, 0, 0], 6);
    for (let i = 0; i < 4; i++) k.box('stoneWall', 0.06, 0.26, 0.06, [i % 2 ? 0.12 : -0.12, 1, i < 2 ? 0.12 : -0.12]);
    k.box('glowLantern', 0.19, 0.25, 0.19, [0, 1, 0]);
    k.cyl('stoneWall', 0.38, 0.09, 0.2, [0, 1.26, 0], [0, 0, 0], 6);
    k.lathe(
      'stoneWall',
      [
        [0.05, 0],
        [0.09, 0.05],
        [0.05, 0.12],
        [0.001, 0.19],
      ],
      [0, 1.45, 0],
      [0, 0, 0],
      8,
    );
  });
}

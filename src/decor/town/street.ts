// Праздничная улица вдоль реки. Поза street: камера (−46, −9.6), смотрит на реку и немного на восток.
// Передний план — стойка с вертушками и масками справа, скамья с велосипедом слева, гирлянды над головой; небо над баржей свободно.
import * as THREE from 'three';
import { Y } from '../../core/layout';
import { groundY, STAIRS } from '../../world/ground';
import { cell } from './atlas';
import { cutUV, seeded, type Kit, type M, type V3 } from './kit';
import type { Lanterns, Look } from './lanterns';
import { basket, bottle, cloth, geta, maskMesh, pinwheel, tub, uchiwa } from './shapes';
import { crate, stall, type StallId } from './stalls';

const G = Y.street,
  /** Линия перил и линия столбов у лотков. */
  RAIL = -13.75,
  BACK = -8.95;
/** Центры лотков вдоль улицы; между −49 и −43 стоит зритель. */
const ROW: [number, StallId][] = [
  [-41.4, 'apple'],
  [-38.7, 'fish'],
  [-36, 'mask'],
  [-33.3, 'noodle'],
  [-29.6, 'office'],
  [-22.4, 'ice'],
  [-19.7, 'ramune'],
  [-17, 'cotton'],
  [-50.4, 'ramune'],
  [-53.1, 'cotton'],
  [-55.8, 'noodle'],
  [-58.5, 'ice'],
  [-62.2, 'mask'],
  [-64.9, 'apple'],
  [-67.6, 'fish'],
];

/** Бамбуковая стойка с вертушками, масками и веерами: правый край кадра. */
function toyStand(k: Kit, sign: M, x: number, z: number, yaw: number) {
  const r = seeded(77),
    cols = [0xd23c2c, 0x2f6ea6, 0xe8b23a, 0x3f8f6a, 0xe58aa0, 0x7a4d95];
  k.in(x, G, z, yaw, () => {
    for (const e of [-0.72, 0.72]) {
      k.rod('bamboo', [e, 0, 0.3], [e * 0.97, 2.25, 0], 0.022, 0.018, 8);
      k.rod('bamboo', [e, 0, -0.3], [e * 0.97, 2.15, 0], 0.02, 0.016, 8);
    }
    for (const y of [0.55, 1.05, 1.52, 2.02])
      k.rod('bamboo', [-0.86, y, 0.035 + (2.1 - y) * 0.13], [0.86, y, 0.035 + (2.1 - y) * 0.13], 0.014, 0.012, 7);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        const y = [2.12, 1.63, 0.66][j] + (i % 2) * 0.05,
          zz = 0.09 + (2.1 - y) * 0.13;
        if (j === 1 && i > 0 && i < 5) continue;
        pinwheel(
          k,
          [-0.72 + i * 0.29, y, zz],
          (r() - 0.5) * 0.7,
          0.115,
          cols[(i + j * 2) % 6],
          i % 2 ? 0xf8f0dc : cols[(i + j * 2 + 3) % 6],
          0.16,
          r() * 2,
        );
      }
    for (let i = 0; i < 4; i++) maskMesh(k, sign, [0, 2, 1, 5][i], [-0.45 + i * 0.3, 1.38, 0.17], (r() - 0.5) * 0.25, 1.05);
    for (let i = 0; i < 4; i++) uchiwa(k, sign, [-0.55 + i * 0.36, 1.0, 0.2], [-0.1, (r() - 0.5) * 0.3, (r() - 0.5) * 0.5], 1.05);
  });
}
/** Столб гирлянд: бамбук с перекладиной, у основания бочонок с песком. */
function mast(k: Kit, x: number, z: number, h: number) {
  k.rod('bamboo', [x, G, z], [x, G + h, z], 0.038, 0.028, 8);
  k.cyl('cypress', 0.17, 0.19, 0.3, [x, G, z], [0, 0, 0], 12);
  for (const y of [0.07, 0.22]) k.cyl('bamboo', 0.19, 0.192, 0.025, [x, G + y, z], [0, 0, 0], 12, true);
  k.paint(new THREE.CylinderGeometry(0.034, 0.034, 0.09, 8), 0xb8281e, [x, G + h - 0.12, z]);
}
function bench(k: Kit, x: number, z: number, yaw: number) {
  if (k.has('bench_street')) k.model('bench_street', [x, G, z], yaw);
  else
    k.in(x, G, z, yaw, () => {
      k.box('cypress', 1.5, 0.045, 0.42, [0, 0.38, 0], [0, 0, 0], 0.01);
      for (const e of [-0.62, 0.62]) {
        k.box('cedar', 0.06, 0.38, 0.36, [e, 0, 0]);
        k.box('cedar', 0.05, 0.05, 0.3, [e * 0.98, 0.1, 0]);
      }
    });
  // красная ткань, бутылка рамунэ, веер и пакетик забыты на скамье
  k.in(x, G, z, yaw, () => {
    k.box('clothRed', 0.92, 0.012, 0.45, [-0.18, 0.426, 0], [0, 0, 0], 0.005);
    k.box('clothRed', 0.92, 0.15, 0.006, [-0.18, 0.28, 0.228]);
    bottle(k, k.mats.bottle(0.2), [0.42, 0.427, 0.02], 0.22, 0.03, 12);
    bottle(k, k.mats.bottle(0.2), [0.5, 0.455, -0.1], 0.22, 0.03, 12).rotation.set(0, 0.6, Math.PI / 2);
    basket(k, [-0.42, 0.436, -0.02], 0.4, 0.75);
  });
}
function bikeAt(k: Kit, x: number, z: number, yaw: number) {
  if (k.has('bike_old')) return void k.model('bike_old', [x, G, z], yaw);
  k.in(x, G, z, yaw, () => {
    for (const e of [-0.52, 0.52]) {
      k.mesh(new THREE.TorusGeometry(0.32, 0.018, 6, 22), 'rubber', [e, 0.34, 0]);
      for (let i = 0; i < 6; i++)
        k.rod('steel', [e, 0.34, 0], [e + Math.cos(i * 1.05) * 0.31, 0.34 + Math.sin(i * 1.05) * 0.31, 0], 0.003, 0.003, 3);
    }
    const P: V3[] = [
      [-0.52, 0.34, 0],
      [-0.15, 0.82, 0],
      [0.36, 0.86, 0],
      [0.52, 0.34, 0],
      [-0.08, 0.3, 0],
    ];
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [4, 2],
      [0, 4],
    ])
      k.rod('iron', P[a], P[b], 0.015, 0.015, 6);
    k.rod('steel', [0.36, 0.86, 0], [0.34, 1.02, 0], 0.012);
    k.tube(
      'steel',
      [
        [0.2, 1.0, -0.26],
        [0.34, 1.03, -0.18],
        [0.36, 1.02, 0],
        [0.34, 1.03, 0.18],
        [0.2, 1.0, 0.26],
      ],
      0.011,
      14,
      6,
    );
    k.box('rubber', 0.24, 0.05, 0.14, [-0.18, 0.88, 0], [0, 0, 0], 0.02);
    k.box('iron', 0.34, 0.015, 0.16, [-0.55, 0.72, 0]);
    k.lathe(
      'brass',
      [
        [0.001, 0],
        [0.05, 0.01],
        [0.055, 0.06],
        [0.001, 0.1],
      ],
      [0.46, 0.86, 0],
      [0, 0, -Math.PI / 2],
      10,
    );
  });
}
function goldfish(k: Kit, sign: M, x: number, z: number) {
  const r = seeded(31);
  k.in(x, G, z, 0.15, () => {
    if (k.has('goldfish_tub')) k.model('goldfish_tub', [0, 0, 0]);
    else {
      k.pbox(0x2f6ea6, 1.5, 0.05, 0.85, [0, 0.12, 0]);
      for (const e of [-1, 1]) {
        k.pbox(0x2f6ea6, 1.5, 0.24, 0.035, [0, 0.12, e * 0.42]);
        k.pbox(0x2f6ea6, 0.035, 0.24, 0.85, [e * 0.75, 0.12, 0]);
        k.box('cedar', 0.08, 0.12, 0.8, [e * 0.5, 0, 0]);
      }
      k.mesh(new THREE.PlaneGeometry(1.46, 0.81).rotateX(-Math.PI / 2), k.mats.lit('glass', 0.25), [0, 0.31, 0]);
    }
    for (let i = 0; i < 22; i++) {
      const a = r() * 6.28;
      k.in((r() - 0.5) * 1.25, 0.318, (r() - 0.5) * 0.62, a, () => {
        const c = r() < 0.78 ? 0xf0561e : r() < 0.5 ? 0x201816 : 0xf6e9da;
        k.paint(new THREE.SphereGeometry(0.02, 7, 5).scale(1.9, 0.5, 0.8), c);
        k.paint(new THREE.CircleGeometry(0.028, 5, 2.5, 1.3).rotateX(-Math.PI / 2), c, [-0.03, 0.002, 0]);
      });
    }
    for (let i = 0; i < 3; i++)
      k.lathe(
        'ceramicWhite',
        [
          [0.001, 0],
          [0.04, 0],
          [0.07, 0.05],
        ],
        [-0.55 + i * 0.17, 0.362, 0.42],
        [0, 0, 0],
        12,
      );
    k.in(0.9, 0, 0.1, 0.2, () => cloth(k, sign, 'v1', 0.6, 0.15, [0, 0.42, 0.02], [-0.3, 0, 0], 0));
  });
}
/** Воздушный флаг-нобори на бамбуке. */
function nobori(k: Kit, sign: M, i: number, x: number, z: number, yaw: number, y = G) {
  k.in(x, y, z, yaw, () => {
    k.rod('bamboo', [0, 0, 0], [0, 3, 0], 0.02, 0.014, 6);
    k.rod('bamboo', [-0.02, 2.92, 0], [0.5, 2.92, 0], 0.01, 0.008, 5);
    cloth(k, sign, 'n' + i, 0.44, 1.84, [0.26, 1.98, 0], [0, 0, 0], 0.05);
    cloth(k, sign, 'n' + i, 0.44, 1.84, [0.26, 1.98, -0.012], [0, Math.PI, 0], -0.05);
  });
}
/** Треугольные бумажные флажки на шнурке. */
export function flags(k: Kit, a: V3, b: V3, drop: number, n: number, cols: number[]) {
  k.wire(a, b, drop, 0.005, 'rope', 10);
  const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let i = 1; i < n; i++) {
    const t = i / n,
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.075, 0, 0, 0.0, -0.21, 0.03, 0.075, 0, 0], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2));
    k.paint(
      g,
      cols[i % cols.length],
      [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t],
      [Math.sin(i * 2.1) * 0.35, yaw, 0],
    );
  }
}
export function createStreet(k: Kit, n: Kit, sign: M, lan: Lanterns) {
  for (const [i, [x, id]] of ROW.entries()) stall({ k, n, sign, lan, x, y: G, z: -9.18, near: Math.abs(x + 46) < 14 }, id, i + 1);
  // передний план позы
  toyStand(n, sign, -41.2, -12.75, -0.85);
  bench(n, -48.2, -13.0, 0);
  bikeAt(n, -50.3, -13.2, 0.06);
  goldfish(n, sign, -37.9, -12.5);
  geta(n, [-48.75, G, -12.55], 0.2, 0xb8281e, 0.85);
  nobori(k, sign, 0, -49.35, -13.55, 0.1);
  nobori(k, sign, 1, -35.6, -13.5, -0.35);
  nobori(k, sign, 4, -39.2, -13.5, -0.35);
  for (let i = 0; i < 6; i++) nobori(k, sign, i, [-24.5, -31.6, -60.4, -69.4, -15.2, -56][i], i % 2 ? -13.5 : -10.3, i % 2 ? -0.3 : 0.4);
  // гирлянды поперёк улицы: слева и справа от раскрытия, над баржей — чисто
  const looks: Look[][] = [
    [0, 1, 0, 2],
    [1, 0, 3, 0],
    [2, 1, 0, 1],
  ];
  [-49.0, -42.6, -37.2, -30.9, -20.5, -13.5, -57.15, -63.4, -70].forEach((x, i) => {
    const near = Math.abs(x + 45) < 9,
      a: V3 = [x, G + 3.9, BACK],
      b: V3 = [x + 0.4, G + 3.7, RAIL];
    mast(k, x, BACK, 4.1);
    mast(k, x + 0.4, RAIL, 3.9);
    lan.garland(k, a, b, 0.42, 0.62, looks[i % 3], { fine: near, s: 1.15 });
    flags(n, [x, G + 4.05, BACK], [x + 0.4, G + 3.85, RAIL], 0.3, 13, [0xc23326, 0xf1e6cc, 0x2f6ea6, 0xe5b23c]);
  });
  // нитка фонарей вдоль перил: ниже раскрытия, от мачты к мачте
  const posts = [-69.6, -63, -56.75, -48.6, -42.2, -36.8, -30.5, -20.1, -13.1];
  for (let i = 0; i + 1 < posts.length; i++) {
    const a = posts[i],
      b = posts[i + 1];
    lan.garland(k, [a, G + 2.55, RAIL], [b, G + 2.55, RAIL], 0.3, 0.85, i % 2 ? [1, 0] : [0, 2], {
      shape: 'round',
      s: 0.92,
      fine: b > -50 && a < -36,
    });
  }
  // ступени к воде: стойки с фонарями и бочка
  for (const e of [-1, 1]) {
    const x = STAIRS.x + e * (STAIRS.w / 2 + 0.35);
    k.model('pole_lantern', [x, groundY(x, -13.4), -13.4], 0, [0.12, 2.3, 0.12]);
  }
  crates(n);
  poles(k, n);
  // дальняя часть улицы к мосту и на запад: только фонари на столбах
  for (const [x0, x1] of [
    [16, 116],
    [-108, -76],
  ])
    for (let x = x0; x < x1; x += 7) {
      const y = groundY(x, RAIL);
      k.rod('bamboo', [x, y, RAIL], [x, y + 3, RAIL], 0.03, 0.025, 5);
      if (x + 7 < x1)
        lan.garland(k, [x, y + 2.8, RAIL], [x + 7, groundY(x + 7, RAIL) + 2.8, RAIL], 0.35, 1.1, [0, 1], { fine: false, s: 1.1, skip: 0 });
    }
}
/** Ящики, вёдра и бочки за лотками и между ними. */
function crates(k: Kit) {
  const r = seeded(5);
  for (const [x, z] of [
    [-43.5, -8.9],
    [-34.65, -9.0],
    [-32.0, -9.0],
    [-27.8, -9.0],
    [-60.3, -9.0],
    [-48.6, -8.85],
  ]) {
    crate(k, [x, G, z], 0.46, 0.27, 0.34, r() * 0.4);
    crate(k, [x + 0.05, G + 0.28, z], 0.46, 0.27, 0.34, r() * 0.6);
    crate(k, [x + 0.55, G, z + 0.05], 0.46, 0.27, 0.34, r() * 0.6 - 0.3);
    for (let i = 0; i < 6; i++)
      bottle(k, k.mats.bottle(), [x - 0.15 + (i % 3) * 0.14, G + 0.32, z - 0.08 + Math.floor(i / 3) * 0.13], 0.26, 0.03, 6);
  }
  tub(k, [-43.75, G, -10.05], 0.24, 0.3, k.mats.water(), 0.8);
  tub(k, [-34.5, G, -10.0], 0.24, 0.3, k.mats.water(), 0.8);
  k.model('rain_barrel', [-24.9, G, -8.9], 0, [0.6, 0.8, 0.6]);
  k.model('handcart', [-72, G, -9.6], 0.4, [1, 0.8, 1.8]);
}
/** Столбы электросети за лотками, провода с провисом. */
function poles(k: Kit, n: Kit) {
  const xs = [-104, -82, -60.35, -46.3, -25.4, -8.8];
  xs.forEach(x => {
    if (k.has('pole_power') && x === -60.35) n.model('pole_power', [x, groundY(x, -8.72), -8.72], Math.PI / 2);
    else {
      k.rod('cedarDark', [x, G, -8.72], [x, G + 7.6, -8.72], 0.13, 0.09, 8);
      for (const y of [6.7, 7.2]) k.box('cedarDark', 0.08, 0.09, 1.5, [x, G + y, -8.72]);
    }
  });
  for (let i = 0; i + 1 < xs.length; i++)
    for (const [y, z] of [
      [7.32, -8.9],
      [7.32, -7.6],
      [6.82, -8.9],
      [6.82, -7.6],
    ])
      k.wire([xs[i], G + y, z], [xs[i + 1], G + y, z], 0.45, 0.011);
}
export const fireSign = (k: Kit, sign: M, p: V3, yaw: number, s = 1) =>
  k.mesh(cutUV(new THREE.PlaneGeometry(0.22 * s, 0.8 * s), cell('fire')), sign, p, [0, yaw, 0]);

// Баржа пиротехников. Поза barge: мастер стоит у западного края и смотрит круто вверх; по бокам кадра — большие мортиры в бамбуковой обвязке и мачта.
import * as THREE from 'three';
import { BARGE } from '../../core/layout';
import { seeded, type Kit, type M, type V3 } from './kit';
import type { Lanterns } from './lanterns';
import { bottle, cloth, tub } from './shapes';
import { fireSign } from './street';
import { crate } from './stalls';

const D = BARGE.y;
/** Мортира с деревянной рамой: r — радиус ствола, h — высота. */
function mortar(k: Kit, near: Kit, x: number, z: number, r: number, h: number, lean = 0) {
  k.in(x, D, z, 0, g => {
    g.rotation.z = lean;
    k.lathe(
      'mortar',
      [
        [0.001, 0.02],
        [r, 0.02],
        [r, h - 0.05],
        [r * 1.09, h - 0.05],
        [r * 1.09, h],
        [r * 0.93, h],
        [r * 0.9, h - 0.5],
        [0.001, h - 0.55],
      ],
      [0, 0, 0],
      [0, 0, 0],
      28,
    );
  });
  // обвязка: канат и бамбуковые рейки, видны только с баржи
  near.in(x, D, z, 0, g => {
    g.rotation.z = lean;
    const k = near;
    for (const q of [0.24, 0.55, 0.82]) {
      const y = h * q;
      k.mesh(new THREE.TorusGeometry(r * 1.03, 0.02, 5, 20).rotateX(Math.PI / 2), 'rope', [0, y, 0]);
      k.mesh(new THREE.TorusGeometry(r * 1.03, 0.02, 5, 20).rotateX(Math.PI / 2), 'rope', [0, y + 0.038, 0]);
    }
    // бамбуковые рейки вокруг ствола
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.28;
      k.rod(
        'bamboo',
        [Math.cos(a) * r * 1.05, 0, Math.sin(a) * r * 1.05],
        [Math.cos(a) * r * 1.05, h * 0.9, Math.sin(a) * r * 1.05],
        0.017,
        0.015,
        5,
      );
    }
  });
  const f = r + 0.12;
  for (const e of [-1, 1]) {
    for (const q of [-1, 1]) k.box('cedar', 0.09, h * 0.62, 0.09, [x + e * f, D, z + q * f]);
    for (const y of [0.12, h * 0.5]) {
      k.box('cedar', 0.07, 0.1, f * 2 + 0.3, [x + e * (f + 0.075), D + y, z]);
      k.box('cedar', f * 2 + 0.3, 0.1, 0.07, [x, D + y + 0.1, z + e * (f + 0.075)]);
    }
    k.rod('cedar', [x + e * (f + 0.7), D, z], [x + e * (f + 0.05), D + h * 0.58, z], 0.04, 0.04, 6);
  }
}
/** Ряд малых мортир в ящике-раме. */
function rack(k: Kit, x: number, z: number, n: number, r: number, h: number, yaw = 0) {
  k.in(x, D, z, yaw, () => {
    const s = r * 2.7,
      w = n * s + 0.1;
    for (let i = 0; i < n; i++)
      k.lathe(
        'mortar',
        [
          [r, 0.02],
          [r, h - 0.03],
          [r * 1.12, h - 0.03],
          [r * 1.12, h],
          [r * 0.88, h],
          [r * 0.85, h - 0.3],
          [0.001, h - 0.32],
        ],
        [(i - (n - 1) / 2) * s, 0, 0],
        [0, 0, 0],
        12,
      );
    for (const e of [-1, 1]) {
      for (const y of [0.08, h * 0.55]) k.box('plank', w, 0.11, 0.03, [0, y, e * (r + 0.03)]);
      for (const q of [-w / 2, w / 2]) k.box('plank', 0.04, h * 0.7, 0.05, [q, 0, e * (r + 0.05)]);
    }
  });
}
function sandBox(k: Kit, x: number, z: number, yaw: number) {
  k.in(x, D, z, yaw, () => {
    for (const e of [-1, 1]) {
      k.box('plank', 0.9, 0.36, 0.03, [0, 0, e * 0.3]);
      k.box('plank', 0.03, 0.36, 0.6, [e * 0.44, 0, 0]);
    }
    const g = new THREE.PlaneGeometry(0.86, 0.58, 8, 6).rotateX(-Math.PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, 0.29 + 0.05 * Math.cos(p.getX(i) * 3) * Math.cos(p.getZ(i) * 4) + 0.012 * Math.sin(i * 7));
    g.computeVertexNormals();
    k.mesh(g, 'gravel');
    k.rod('cedar', [0.1, 0.25, 0.05], [0.42, 1.02, 0.2], 0.016);
    k.box('iron', 0.18, 0.24, 0.012, [0.06, 0.16, 0.03], [0.1, 0.5, -0.35]);
  });
}
/** Ящик с готовыми шарами в соломе. */
function shells(k: Kit, x: number, z: number, yaw: number, r: number, open: boolean) {
  crate(k, [x, D, z], 0.86, 0.34, 0.6, yaw);
  if (!open) return void k.in(x, D, z, yaw, () => k.box('plank', 0.9, 0.025, 0.64, [0, 0.345, 0]));
  k.in(x, D, z, yaw, () => {
    k.mesh(new THREE.PlaneGeometry(0.83, 0.57).rotateX(-Math.PI / 2), 'straw', [0, 0.18, 0]);
    for (let i = 0; i < 6; i++) {
      const p: V3 = [-0.27 + (i % 3) * 0.27, 0.2 + r * 0.6, i < 3 ? -0.14 : 0.14];
      k.mesh(new THREE.SphereGeometry(r, 16, 12), 'paperKraft', p);
      k.mesh(new THREE.TorusGeometry(r * 1.01, 0.005, 4, 20), 'rope', p, [0.2, i, 0]);
      k.rod('rope', [p[0], p[1] + r, p[2]], [p[0] + 0.04, p[1] + r + 0.09, p[2] + 0.02], 0.009, 0.006, 4);
    }
  });
}
export function createBarge(k: Kit, n: Kit, sign: M, lan: Lanterns) {
  const { x: X, z: Z } = BARGE,
    r = seeded(77);
  // главные мортиры в середине: отсюда поднимаются шары
  for (const [x, z] of [
    [-1.35, 0],
    [0, 0.12],
    [1.35, 0],
  ])
    mortar(k, n, X + x, Z + z, 0.24, 2.08);
  // пара покрупнее — в нижних углах кадра позы
  mortar(k, n, X - 5.75, Z + 0.55, 0.28, 2.3, 0.02);
  mortar(k, n, X - 4.15, Z + 3.0, 0.26, 2.2, -0.015);
  for (let i = 0; i < 4; i++) rack(k, X - 5.4 + (i > 1 ? 7.2 : 0) + (i % 2) * 1.9, Z - 0.85 + (i % 2) * 0.1, 5, 0.085, 0.95);
  for (let i = 0; i < 5; i++) rack(k, X - 5.6 + i * 2.6, Z - 2.5, 7, 0.06, 0.7, (r() - 0.5) * 0.06);
  // мачта с фонарём, флагом и растяжками
  const mast: V3 = [X - 4.75, D, Z - 2.75],
    top: V3 = [mast[0] + 0.12, D + 6.4, mast[2]];
  k.rod('cedar', mast, top, 0.075, 0.05, 8);
  k.rod('cedar', [mast[0] - 0.9, D + 5.2, mast[2]], [mast[0] + 1.1, D + 5.3, mast[2]], 0.035, 0.03, 6);
  for (const [x, z] of [
    [-7.7, 3.2],
    [-7.7, -3.2],
    [3.4, -3.3],
  ])
    k.wire([mast[0] + 0.1, D + 5.9, mast[2]], [X + x, D + 0.12, Z + z], 0.12, 0.011, 'rope', 8);
  k.in(mast[0] + 0.14, D, mast[2], -0.75, () => {
    cloth(k, sign, 'n2', 0.5, 2.1, [0.32, 4.05, 0.03], [0, 0, 0], 0.09);
    cloth(k, sign, 'n2', 0.5, 2.1, [0.32, 4.05, 0.012], [0, Math.PI, 0], -0.09);
  });
  lan.add(k, [mast[0] - 0.8, D + 5.2, mast[2]], 'long', 1, 0.4, 1.35);
  lan.add(k, [mast[0] + 1.0, D + 5.28, mast[2]], 'long', 0, 1.4, 1.35);
  // фонари по леерам баржи: редкие, далеко от мортир
  for (const z of [-3.35, 3.35])
    for (let x = -7.6; x < 7.8; x += 3.8) {
      k.rod('iron', [X + x, D, Z + z], [X + x, D + 1.05, Z + z], 0.02, 0.02, 6);
      if (x < 7) k.wire([X + x, D + 0.98, Z + z], [X + x + 3.8, D + 0.98, Z + z], 0.14, 0.012, 'rope', 8);
    }
  for (const [x, z] of [
    [-7.6, -3.35],
    [7.6, 3.35],
    [7.6, -3.35],
    [0, 3.35],
  ])
    (lan.add(k, [X + x, D + 1.62, Z + z], 'round', 1, x, 1.1),
      k.rod('bamboo', [X + x, D, Z + z], [X + x, D + 1.7, Z + z], 0.018, 0.014, 5));
  deckGoods(n, sign, X, Z);
}
/** Всё, что видно только с самой баржи: провода, ящики, песок, вёдра, брезент. */
function deckGoods(k: Kit, sign: M, X: number, Z: number) {
  // запальные провода к щитку пускового ящика
  const box: V3 = [X - 6.9, D, Z + 1.1];
  k.box('cedarDark', 0.5, 0.62, 0.36, box, [0, 0.5, 0], 0.01);
  k.box('steel', 0.4, 0.012, 0.28, [box[0], D + 0.62, box[2]], [0, 0.5, 0]);
  for (let i = 0; i < 6; i++)
    k.pcyl(
      i % 2 ? 0xb8281e : 0x1c1a18,
      0.012,
      0.012,
      0.05,
      [box[0] - 0.13 + (i % 3) * 0.12, D + 0.63, box[2] - 0.05 + Math.floor(i / 3) * 0.11],
      [0, 0, 0],
      6,
    );
  for (let i = 0; i < 7; i++) {
    const e: V3 = [X - 5.2 + i * 1.5, D + 0.02, Z - 0.2 - (i % 3) * 0.7];
    k.tube(
      i % 2 ? 'rubber' : 'clothRed',
      [
        [box[0] + 0.1, D + 0.5, box[2]],
        [box[0] + 0.5, D + 0.02, box[2] - 0.2 - i * 0.05],
        [(box[0] + e[0]) / 2, D + 0.015, e[2] + 0.5 + (i % 2) * 0.3],
        e,
        [e[0] + 0.1, D + 0.6, e[2] - 0.1],
      ],
      0.009,
      26,
      4,
    );
  }
  sandBox(k, X - 7.0, Z - 1.4, 0.2);
  sandBox(k, X + 3.9, Z + 2.3, -0.3);
  sandBox(k, X + 6.6, Z - 1.6, 1.4);
  shells(k, X - 2.9, Z + 2.2, 0.15, 0.115, true);
  shells(k, X - 1.55, Z + 2.6, -0.1, 0.1, false);
  shells(k, X + 1.9, Z + 2.5, 0.3, 0.115, true);
  for (const [x, z] of [
    [-7.35, 2.6],
    [-3.3, 3.0],
    [2.9, 2.9],
    [5.6, 2.8],
    [5.2, -1.2],
  ])
    tub(k, [X + x, D, Z + z], 0.17, 0.27, k.mats.water(), 0.82);
  // брезент горбом над запасом, прижат верёвкой
  const g = new THREE.PlaneGeometry(2.1, 1.7, 16, 12).rotateX(-Math.PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.abs(p.getX(i)) / 1.05,
      b = Math.abs(p.getZ(i)) / 0.85,
      h = 0.62 * Math.min(1, 3.2 * (1 - Math.max(a, b)));
    p.setY(i, 0.02 + h + 0.03 * Math.sin(p.getX(i) * 9 + p.getZ(i) * 4) * Math.min(1, h * 3) + 0.05 * h * Math.sin(p.getZ(i) * 8));
  }
  g.computeVertexNormals();
  k.mesh(g, 'clothGrey', [X + 5.3, D, Z + 1.0], [0, 0.15, 0]);
  k.tube(
    'rope',
    [
      [X + 4.2, D + 0.05, Z + 0.7],
      [X + 4.7, D + 0.68, Z + 0.85],
      [X + 5.8, D + 0.69, Z + 1.1],
      [X + 6.45, D + 0.05, Z + 1.3],
    ],
    0.014,
    20,
    5,
  );
  for (const [x, z] of [
    [-6.3, -2.9],
    [3.0, -1.6],
  ])
    k.lathe(
      'rope',
      [
        [0.1, 0],
        [0.26, 0.01],
        [0.27, 0.08],
        [0.24, 0.15],
        [0.12, 0.15],
        [0.09, 0.05],
      ],
      [X + x, D, Z + z],
      [0, 0, 0],
      18,
    );
  bottle(k, k.mats.bottle(), [X - 6.75, D + 0.63, Z + 1.24], 0.21, 0.03, 12);
  k.box('cedarDark', 0.3, 0.95, 0.03, [X - 7.55, D, Z + 0.1], [0, Math.PI / 2, 0]);
  fireSign(k, sign, [X - 7.53, D + 0.52, Z + 0.1], Math.PI / 2, 1.05);
}

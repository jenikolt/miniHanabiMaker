// Прогулочная лодка-якатабунэ. Поза boat: гость сидит у борта на открытой носовой палубе; слева навес с красными фонарями, впереди — широкая
// лаковая полка борта с угощением, над ней чистое небо. Система координат: начало BOAT, поворот BOAT.yaw, взгляд почти вдоль −Z, x — вдоль лодки.
import * as THREE from 'three';
import { BOAT, Y } from '../../core/layout';
import { cloth, bottle, geta, uchiwa, teru } from './shapes';
import { seeded, type Kit, type M, type V3 } from './kit';
import type { Lanterns } from './lanterns';

/** Борта, палуба и навес в местных координатах (y от палубы). Подушки гостей — SEATS: аниматор может сажать на них людей. */
export const DECK = { x0: -8.6, x1: 3.3, z0: 1.72, z1: 5.1, roofX: 0.15 } as const;
export const SEATS: [number, number, number][] = [
  [-1.9, 0.09, 2.45],
  [-3.1, 0.09, 2.5],
  [-4.7, 0.09, 2.45],
  [-5.9, 0.09, 2.5],
  [-2.4, 0.09, 4.3],
  [-5.2, 0.09, 4.3],
];
const RAIL = 0.98,
  EAVE = 2.12;

/** Корпус: обвод палубы, сужение к килю и подъём носа. */
function hull(k: Kit) {
  const n = 22,
    x0 = DECK.x0 - 0.5,
    x1 = DECK.x1 + 1.9,
    mid = (DECK.z0 + DECK.z1) / 2,
    half = (DECK.z1 - DECK.z0) / 2 + 0.1,
    water = Y.water - BOAT.y,
    rows = 5,
    v: number[] = [],
    ix: number[] = [];
  for (const side of [-1, 1])
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = x0 + (x1 - x0) * t,
        nose = Math.max(0, (t - 0.68) / 0.32),
        tail = Math.max(0, (0.12 - t) / 0.12),
        w = half * (1 - nose ** 1.8 * 0.93) * (1 - tail * 0.14),
        rise = nose ** 2 * 0.62 + tail * 0.12;
      for (let j = 0; j <= rows; j++) {
        const q = j / rows,
          y = (water - 0.35) * (1 - q) + (0.02 + rise) * q,
          s = 0.72 + 0.28 * Math.sin((q * Math.PI) / 2);
        v.push(x + nose * q * 0.35, y, mid + side * w * s);
      }
    }
  const id = (s: number, i: number, j: number) => (s * (n + 1) + i) * (rows + 1) + j;
  for (let s = 0; s < 2; s++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < rows; j++) {
        const a = id(s, i, j),
          b = id(s, i + 1, j),
          c = id(s, i + 1, j + 1),
          d = id(s, i, j + 1);
        s ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c);
      }
  // палуба по верхнему обводу
  for (let i = 0; i < n; i++) {
    const a = id(0, i, rows),
      b = id(0, i + 1, rows),
      c = id(1, i + 1, rows),
      d = id(1, i, rows);
    ix.push(a, d, c, a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  const f = g.toNonIndexed();
  f.computeVertexNormals();
  const p = f.attributes.position,
    m = f.attributes.normal,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([p.getX(i), Math.abs(m.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i)], i * 2);
  f.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  k.mesh(f, 'hullWood');
}
function rails(k: Kit) {
  const { x0, x1, z0, z1, roofX } = DECK;
  // широкая полка борта: лак, скруглённая кромка — в ней отражается огонь
  k.box('cedarDark', x1 - roofX + 0.3, 0.05, 0.36, [(x1 + roofX) / 2, RAIL - 0.09, z0], [0, 0, 0], 0.012);
  k.box('lacquerBlack', x1 - roofX + 0.34, 0.035, 0.4, [(x1 + roofX) / 2, RAIL - 0.04, z0], [0, 0, 0], 0.014);
  k.box('lacquerRed', x1 - roofX + 0.36, 0.02, 0.018, [(x1 + roofX) / 2, RAIL - 0.032, z0 + 0.205]);
  for (const z of [z0, z1]) {
    k.box('cedar', roofX - x0, 0.05, 0.09, [(roofX + x0) / 2, 0.42, z]);
    k.box('cedar', roofX - x0, 0.04, 0.05, [(roofX + x0) / 2, 0.12, z]);
    for (let x = x0 + 0.3; x < roofX; x += 0.3) k.box('cedar', 0.025, 0.3, 0.025, [x, 0.13, z]);
  }
  for (let x = roofX + 0.2; x < x1; x += 0.19) k.box('cedar', 0.028, RAIL - 0.12, 0.028, [x, 0.03, z0 - 0.02]);
  k.box('cedar', x1 - roofX, 0.05, 0.1, [(x1 + roofX) / 2, RAIL - 0.05, z1]);
  for (let x = roofX + 0.2; x < x1; x += 0.24) k.box('cedar', 0.028, RAIL - 0.06, 0.028, [x, 0.03, z1]);
  // носовые стойки с шарами-гибоси
  for (const z of [z0, z1]) {
    k.cyl('cedarDark', 0.055, 0.055, RAIL + 0.1, [x1, 0, z], [0, 0, 0], 10);
    k.lathe(
      'brass',
      [
        [0.058, 0],
        [0.062, 0.03],
        [0.045, 0.05],
        [0.062, 0.09],
        [0.045, 0.14],
        [0.001, 0.18],
      ],
      [x1, RAIL + 0.08, z],
      [0, 0, 0],
      12,
    );
  }
}
function canopy(k: Kit, lan: Lanterns) {
  const { x0, z0, z1, roofX } = DECK,
    mid = (z0 + z1) / 2,
    e0 = z0 - 0.45,
    e1 = z1 + 0.45,
    len = roofX - x0 + 0.3,
    cx = (roofX + x0) / 2;
  for (let i = 0; i <= 4; i++) {
    const x = roofX - 0.12 - (i * (roofX - x0 - 0.35)) / 4;
    for (const z of [z0 + 0.02, z1 - 0.02]) k.box('cedar', 0.09, EAVE + 0.12, 0.09, [x, 0, z], [0, 0, 0], 0.01);
    k.box('beam', 0.09, 0.13, z1 - z0 + 0.5, [x, EAVE + 0.02, mid]);
  }
  for (const z of [z0, z1]) k.box('beam', len, 0.13, 0.1, [cx, EAVE + 0.06, z]);
  // низкая выпуклая крыша из досок; изнутри видны рейки
  const seg = 10,
    prof = (t: number): [number, number] => [e0 + (e1 - e0) * t, EAVE + 0.12 + 0.42 * Math.sin(Math.PI * t) ** 0.8];
  for (let i = 0; i < seg; i++) {
    const [za, ya] = prof(i / seg),
      [zb, yb] = prof((i + 1) / seg),
      w = Math.hypot(zb - za, yb - ya),
      a = Math.atan2(yb - ya, zb - za);
    k.box('hullWood', len + 0.2, 0.035, w + 0.012, [cx, (ya + yb) / 2, (za + zb) / 2], [-a, 0, 0]);
  }
  for (let x = x0; x < roofX; x += 0.55) k.box('cedar', 0.04, 0.05, z1 - z0 + 0.7, [x, EAVE + 0.17, mid]);
  // торец навеса: лаковая доска с узором-просветом
  k.box('lacquerRed', 0.05, 0.12, e1 - e0 + 0.06, [roofX + 0.17, EAVE + 0.04, mid], [0, 0, 0], 0.01);
  for (const z of [e0, e1]) k.box('lacquerRed', len + 0.1, 0.1, 0.04, [cx, EAVE + 0.05, z], [0, 0, 0], 0.01);
  const g = new THREE.Shape();
  g.moveTo(e0, EAVE + 0.14);
  for (let i = 0; i <= 12; i++) g.lineTo(...prof(i / 12));
  g.closePath();
  k.mesh(
    new THREE.ShapeGeometry(g, 1).rotateY(-Math.PI / 2),
    k.mats.once('gable', () => Object.assign(k.ctx.mats.get('cedar').clone(), { side: THREE.DoubleSide })),
    [roofX + 0.16, 0, 0],
  );
  // тэру-тэру-бодзу: дети просили ясной погоды
  for (const [i, z] of [0.34, 0.47].entries()) teru(k, [roofX + 0.2, EAVE + 0.04, e0 + z], 0.9 - i * 0.7, 1.15);
  // красные фонари по краям навеса
  const spots: V3[] = [];
  for (let i = 0; i < 13; i++) spots.push([roofX + 0.06 - i * 0.66, EAVE + 0.05, e0]);
  for (let i = 1; i < 6; i++) spots.push([roofX + 0.18, EAVE + 0.04, e0 + (i * (e1 - e0)) / 5.4]);
  for (let i = 0; i < 9; i++) spots.push([roofX - 0.3 - i * 0.98, EAVE + 0.05, e1]);
  spots.forEach((p, i) => lan.local(k, p, 'round', i % 4 === 3 ? 0 : 1, BOAT.yaw + i));
  for (const x of [-1.9, -4.2, -6.5]) lan.local(k, [x, EAVE + 0.3, mid], 'big', 2, BOAT.yaw + 0.4, 0.8);
}
/** Носовая мачта с флагом и фонарём: правый край кадра. */
function prow(k: Kit, sign: M, lan: Lanterns) {
  const x = DECK.x1 - 0.32,
    z = DECK.z0 + 0.1;
  k.rod('bamboo', [x, 0, z], [x + 0.1, 3.1, z - 0.06], 0.028, 0.018, 8);
  k.rod('bamboo', [x + 0.02, 2.55, z], [x + 0.55, 2.62, z - 0.1], 0.012, 0.009, 6);
  lan.local(k, [x + 0.5, 2.6, z - 0.1], 'long', 2, 1, 1.25);
  k.in(x + 0.04, 0, z, 1.0, () => {
    cloth(k, sign, 'n1', 0.3, 1.2, [0.17, 1.62, 0.02], [0, 0, 0], 0.05);
    cloth(k, sign, 'n1', 0.3, 1.2, [0.17, 1.62, 0.008], [0, Math.PI, 0], -0.05);
  });
  // якорь-кошка и бухта каната на носу
  k.lathe(
    'rope',
    [
      [0.1, 0],
      [0.24, 0.01],
      [0.25, 0.07],
      [0.22, 0.12],
      [0.12, 0.13],
      [0.09, 0.06],
    ],
    [DECK.x1 + 0.45, 0.12, 3.3],
    [0, 0, 0],
    18,
  );
  k.rod('iron', [DECK.x1 + 0.5, 0.2, 3.6], [DECK.x1 + 0.9, 0.55, 3.4], 0.02);
}
function dango(k: Kit, p: V3, yaw: number) {
  k.in(p[0], p[1], p[2], yaw, () => {
    k.pcyl(0xd9b778, 0.0022, 0.0022, 0.2, [-0.1, 0.02, 0], [0, 0, -Math.PI / 2], 4);
    [0xf0aebc, 0xf7f2e4, 0x93b566].forEach((c, i) => k.ball(c, 0.021, [-0.055 + i * 0.041, 0.021, 0], 0.95, 12));
  });
}
/** Угощение на полке борта: крупный план внизу кадра. */
function treats(k: Kit, sign: M) {
  const y = RAIL - 0.005,
    z = DECK.z0;
  // лаковый поднос с сакэ
  k.in(0.98, y, z + 0.01, 0.12, () => {
    k.box('lacquerRed', 0.46, 0.012, 0.28, [0, 0, 0], [0, 0, 0], 0.005);
    for (const [w, d, x, q] of [
      [0.46, 0.012, 0, 0.134],
      [0.46, 0.012, 0, -0.134],
      [0.012, 0.27, 0.224, 0],
      [0.012, 0.27, -0.224, 0],
    ])
      k.box('lacquerBlack', w, 0.03, d, [x, 0, q], [0, 0, 0], 0.004);
    k.lathe(
      'ceramicWhite',
      [
        [0.001, 0],
        [0.036, 0],
        [0.044, 0.03],
        [0.042, 0.075],
        [0.016, 0.115],
        [0.013, 0.135],
        [0.021, 0.155],
        [0.016, 0.155],
        [0.009, 0.13],
      ],
      [-0.1, 0.012, -0.03],
      [0, 0, 0],
      22,
    );
    k.pcyl(0x2b4f86, 0.0446, 0.0446, 0.006, [-0.1, 0.046, -0.03], [0, 0, 0], 22);
    k.pcyl(0x2b4f86, 0.0434, 0.0438, 0.003, [-0.1, 0.075, -0.03], [0, 0, 0], 22);
    for (const [x, q] of [
      [0.03, 0.05],
      [0.12, -0.02],
    ]) {
      k.lathe(
        'ceramicWhite',
        [
          [0.001, 0.004],
          [0.013, 0],
          [0.015, 0.006],
          [0.029, 0.03],
          [0.031, 0.036],
          [0.028, 0.034],
          [0.014, 0.012],
          [0.001, 0.01],
        ],
        [x, 0.012, q],
        [0, 0, 0],
        20,
      );
      k.mesh(new THREE.CircleGeometry(0.0255, 18).rotateX(-Math.PI / 2), 'glass', [x, 0.041, q]);
    }
  });
  // данго на лаковой подставке
  k.in(1.86, y, z + 0.0, -0.2, () => {
    k.box('lacquerBlack', 0.27, 0.014, 0.19, [0, 0.045, 0], [0, 0, 0], 0.006);
    for (const e of [-0.09, 0.09]) k.box('lacquerBlack', 0.014, 0.047, 0.15, [e, 0, 0]);
    k.box('leafDark', 0.2, 0.003, 0.13, [0, 0.059, 0], [0, 0.2, 0]);
    dango(k, [0, 0.061, -0.045], 0.05);
    dango(k, [0.01, 0.061, 0.01], -0.04);
    dango(k, [-0.005, 0.093, -0.018], 0.3);
  });
  // эдамамэ в синей плошке, веер, бутылка рамунэ
  k.lathe(
    'ceramicBlue',
    [
      [0.001, 0.006],
      [0.035, 0],
      [0.04, 0.008],
      [0.082, 0.045],
      [0.085, 0.05],
      [0.078, 0.046],
      [0.03, 0.014],
    ],
    [1.44, y, z - 0.03],
    [0, 0, 0],
    22,
  );
  const r = seeded(9);
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.28,
      d = r() * 0.05;
    k.paint(
      new THREE.CapsuleGeometry(0.0085, 0.032, 2, 6).rotateZ(1.4),
      i % 3 ? 0x7da548 : 0x92b95a,
      [1.44 + Math.cos(a) * d, y + 0.042 + r() * 0.016, z - 0.03 + Math.sin(a) * d],
      [r(), r() * 6, r() * 0.5],
    );
  }
  uchiwa(k, sign, [2.32, y + 0.012, z + 0.05], [-1.52, 0, -0.9], 0.95);
  bottle(k, k.mats.bottle(), [0.56, y, z - 0.02], 0.215, 0.031, 18);
  bottle(k, k.mats.bottle(), [2.72, y, z - 0.04], 0.215, 0.031, 18);
}
/** Салон под навесом: циновки, низкие столики, подушки, посуда. */
function saloon(k: Kit) {
  const { x0, z0, z1, roofX } = DECK;
  k.box('tatami', roofX - x0 - 0.3, 0.05, z1 - z0 - 0.35, [(roofX + x0) / 2, 0.02, (z0 + z1) / 2]);
  for (const x of [-2.5, -5.3]) {
    k.box('lacquerRed', 1.9, 0.04, 0.72, [x, 0.36, 3.36], [0, 0, 0], 0.014);
    for (const e of [-0.85, 0.85]) for (const q of [-0.28, 0.28]) k.box('lacquerBlack', 0.06, 0.3, 0.06, [x + e, 0.07, 3.36 + q]);
    for (let i = 0; i < 4; i++) {
      const a = x - 0.7 + i * 0.46;
      k.lathe(
        'lacquerBlack',
        [
          [0.001, 0.01],
          [0.03, 0],
          [0.032, 0.012],
          [0.06, 0.05],
          [0.062, 0.06],
          [0.055, 0.055],
        ],
        [a, 0.4, 3.2 + (i % 2) * 0.3],
        [0, 0, 0],
        14,
      );
      k.lathe(
        'ceramicWhite',
        [
          [0.001, 0],
          [0.05, 0.004],
          [0.08, 0.016],
          [0.045, 0.01],
        ],
        [a + 0.2, 0.4, 3.24 + (i % 2) * 0.2],
        [0, 0, 0],
        14,
      );
      k.pbox([0xe98a5a, 0xf2ead8, 0xc94a3a, 0x9dbb74][i], 0.05, 0.022, 0.03, [a + 0.2, 0.41, 3.24 + (i % 2) * 0.2], [0, i, 0]);
    }
    bottle(k, 'ceramicBrown', [x, 0.4, 3.36], 0.26, 0.05, 14);
  }
  for (const s of SEATS) k.box(s[0] % 1 > -0.5 ? 'zabuton' : 'clothIndigo', 0.56, 0.09, 0.54, [s[0], 0.06, s[2]], [0, s[0] * 0.2, 0], 0.04);
  geta(k, [0.55, 0.03, 4.6], 0.4, 0xb8281e);
  geta(k, [0.95, 0.03, 4.65], 0.1, 0x1c1a1c, 1.1);
}
export function createBoat(k: Kit, n: Kit, sign: M, lan: Lanterns) {
  k.fine = n.fine = true; // лак и фарфор в полуметре от глаз
  k.in(BOAT.x, BOAT.y, BOAT.z, BOAT.yaw, g => {
    g.updateWorldMatrix(true, false);
    hull(k);
    rails(k);
    canopy(k, lan);
    prow(k, sign, lan);
  });
  n.in(BOAT.x, BOAT.y, BOAT.z, BOAT.yaw, () => {
    treats(n, sign);
    saloon(n);
  });
}

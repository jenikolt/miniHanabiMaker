// Лотки-ятай: навес, прилавок, товар. Система координат лотка: лицо к −Z, x вдоль улицы, y от мостовой.
import * as THREE from 'three';
import { cell } from './atlas';
import { cutUV, seeded, tint, type Kit, type M, type V3 } from './kit';
import type { Lanterns, Look } from './lanterns';
import { bottle, cloth, maskMesh, pinwheel, tub, uchiwa } from './shapes';

export type StallId = 'apple' | 'fish' | 'mask' | 'noodle' | 'ramune' | 'ice' | 'cotton' | 'office';
interface Look2 {
  sign: string;
  a: number;
  b: number;
  lan: Look;
  skirt: string;
}
const LOOK: Record<StallId, Look2> = {
  apple: { sign: 'v0', a: 0xb8281e, b: 0xf0e4c8, lan: 1, skirt: 'v0' },
  fish: { sign: 'v1', a: 0x2b5c8a, b: 0xefe6d0, lan: 0, skirt: 'v1' },
  mask: { sign: 'v2', a: 0x274a7c, b: 0xe6b64a, lan: 2, skirt: 'v2' },
  noodle: { sign: 'v3', a: 0xdba032, b: 0xa92a1c, lan: 1, skirt: 'v3' },
  ramune: { sign: 'v4', a: 0x3b8f9c, b: 0xf1ecdc, lan: 2, skirt: 'v4' },
  ice: { sign: 'v5', a: 0x3f7fb5, b: 0xf6f3e8, lan: 0, skirt: 'v5' },
  cotton: { sign: 'v6', a: 0xd9688a, b: 0xf6e7cf, lan: 3, skirt: 'v6' },
  office: { sign: 'v7', a: 0x8c2a20, b: 0xeadfc4, lan: 0, skirt: 'v7' },
};
const W = 2.1,
  TOP = 0.86;

/** Полосатый навес: провисающие дольки ткани, раскраска вершинами. */
function awning(k: Kit, a: number, b: number) {
  const n = 10,
    w = W + 0.24,
    z0 = 0.52,
    z1 = -0.98,
    y0 = 2.62,
    y1 = 2.16;
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(w / n, 1, 1, 5),
      p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const t = 0.5 - p.getY(j);
      p.setXYZ(j, p.getX(j) + (i + 0.5) * (w / n) - w / 2, y0 + (y1 - y0) * t - 0.07 * Math.sin(t * Math.PI), z0 + (z1 - z0) * t);
    }
    g.computeVertexNormals();
    k.paint(g, i % 2 ? a : b);
    // фестоны по краю
    const f = new THREE.CircleGeometry(w / n / 2, 7, Math.PI, Math.PI).translate((i + 0.5) * (w / n) - w / 2, y1, z1 - 0.004);
    k.paint(f, i % 2 ? a : b);
  }
}
function frame(k: Kit) {
  for (const x of [-W / 2, W / 2]) {
    k.box('cedar', 0.06, 2.62, 0.06, [x, 0, 0.48]);
    k.box('cedar', 0.055, 2.2, 0.055, [x, 0, -0.5]);
    k.rod('cedar', [x, 2.6, 0.5], [x, 2.15, -0.98], 0.022);
    k.box('cedar', 0.04, 0.05, 1.0, [x, TOP - 0.05, 0]);
  }
  k.box('cedar', W, 0.05, 0.05, [0, 2.58, 0.48]);
  k.rod('bamboo', [-W / 2 - 0.12, 2.16, -0.97], [W / 2 + 0.12, 2.16, -0.97], 0.02);
}
export interface StallCtx {
  k: Kit;
  /** Набор мелочей: виден только с самой улицы. */
  n: Kit;
  sign: M;
  lan: Lanterns;
  /** Мировое положение лотка для фонарей. */
  x: number;
  y: number;
  z: number;
  near: boolean;
}
export function stall(s: StallCtx, id: StallId, seed: number) {
  const { k, n, sign, lan } = s,
    L = LOOK[id],
    r = seeded(seed * 97 + 11);
  k.in(s.x, s.y, s.z, 0, () => {
    frame(k);
    awning(k, L.a, L.b);
    // прилавок с досками и юбкой-вывеской
    k.box('plank', W + 0.06, 0.035, 0.62, [0, TOP - 0.035, -0.28]);
    cloth(k, sign, L.skirt, W, 0.5, [0, TOP - 0.3, -0.625], [0, Math.PI, 0], 0.015);
    k.box('cedarDark', W, 0.3, 0.02, [0, 0.06, -0.57]);
    // боковины: ткань навеса в тон
    for (const e of [-1, 1]) {
      k.paint(
        new THREE.PlaneGeometry(0.98, 0.78).rotateY((e * Math.PI) / 2),
        new THREE.Color(L.a).lerp(new THREE.Color(0x3a2c24), 0.4).getHex(),
        [(e * W) / 2, 0.46, 0],
        [0, 0, 0],
        0.62,
      );
      k.paint(new THREE.PlaneGeometry(0.98, 0.1).rotateY((e * Math.PI) / 2), L.b, [(e * (W + 0.004)) / 2, 0.8, 0]);
    }
    // верхняя вывеска под навесом
    cloth(k, sign, L.sign, W, 0.42, [0, 1.98, -0.9], [0, Math.PI, 0], 0.03);
    // задник
    k.paint(
      new THREE.PlaneGeometry(W, 1.7),
      new THREE.Color(L.b).lerp(new THREE.Color(L.a), 0.12).lerp(new THREE.Color(0x4a3c30), 0.45).getHex(),
      [0, 1.7, 0.45],
      [0, Math.PI, 0],
      0.4,
    );
  });
  n.in(s.x, s.y, s.z, 0, () => {
    const k = n;
    if (Math.abs(s.x + 46) < 20.5) GOODS[id]({ ...s, k: n }, r); // дальше товар не разглядеть
    // лампочка в жестяном абажуре
    k.lathe(
      'iron',
      [
        [0.02, 0.1],
        [0.12, 0],
        [0.118, 0],
      ],
      [0, 1.86, -0.25],
      [0, 0, 0],
      12,
    );
    k.mesh(new THREE.SphereGeometry(0.035, 8, 6), 'glowLantern', [0, 1.86, -0.25]);
    k.rod('rubber', [0, 1.95, -0.25], [0, 2.4, -0.25], 0.006, 0.006, 3);
  });
  for (const e of [-1, 1]) lan.add(k, [s.x + e * (W / 2 + 0.06), s.y + 2.12, s.z - 1.0], 'round', L.lan, e, 1.05, s.near);
  if (id === 'office') lan.add(k, [s.x, s.y + 2.14, s.z - 1.02], 'big', 2, 0, 1, s.near);
}
type Goods = (s: StallCtx, r: () => number) => void;
const tag = (k: Kit, sign: M, n: string, p: V3, s = 1) =>
  k.mesh(cutUV(new THREE.PlaneGeometry(0.1 * s, 0.25 * s), cell(n)), sign, p, [0.12, Math.PI, 0]);
const crate = (k: Kit, p: V3, w = 0.44, h = 0.26, d = 0.32, yaw = 0) => {
  k.in(p[0], p[1], p[2], yaw, () => {
    for (let i = 0; i < 3; i++) for (const z of [-d / 2, d / 2]) k.box('plank', w, h * 0.27, 0.014, [0, h * (0.02 + i * 0.34), z]);
    for (const x of [-w / 2, w / 2]) k.box('plank', 0.014, h, d, [x, 0, 0]);
    k.box('plank', w, 0.012, d, [0, 0.01, 0]);
  });
};
export { crate };
const GOODS: Record<StallId, Goods> = {
  apple({ k, sign, near }, r) {
    // яблоки в карамели воткнуты в наклонную доску
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 9; i++) {
        const x = -0.82 + i * 0.2 + (j % 2) * 0.06,
          y = TOP + 0.06 + j * 0.11,
          z = -0.46 + j * 0.115,
          a = 0.044 + r() * 0.008;
        k.mesh(new THREE.SphereGeometry(a, near ? 10 : 6, near ? 7 : 4), k.mats.lit('lacquerRed', 0.35), [x, y + 0.05, z]);
        k.pcyl(0xe2c48c, 0.005, 0.005, 0.13, [x, y + 0.07, z], [-0.35, 0, 0], 4);
      }
    k.box('cypress', 1.94, 0.02, 0.55, [0, TOP + 0.2, -0.27], [0.76, 0, 0]);
    k.lathe(
      'copper',
      [
        [0.001, 0],
        [0.13, 0.01],
        [0.19, 0.13],
        [0.2, 0.13],
        [0.2, 0.12],
      ],
      [0.78, TOP + 0.02, 0.1],
      [0, 0, 0],
      14,
    );
    tag(k, sign, 't1', [-1.0, 1.25, -0.62]);
    for (let i = 0; i < 5; i++) uchiwa(k, sign, [-0.8 + i * 0.4, 1.62, 0.42], [0, Math.PI, (r() - 0.5) * 0.3], 1.1);
  },
  fish({ k, sign }, r) {
    // мешочки с рыбками под навесом
    for (let i = 0; i < 8; i++) {
      const x = -0.88 + i * 0.25,
        y = 1.5 + r() * 0.1;
      k.mesh(new THREE.SphereGeometry(0.055, 9, 7).scale(1, 1.2, 0.8), k.mats.lit('glass', 0.2), [x, y, -0.55]);
      k.paint(
        new THREE.SphereGeometry(0.014, 6, 4).scale(2.2, 1, 0.7),
        r() < 0.75 ? 0xe8501c : 0x241a18,
        [x + 0.01, y - 0.015, -0.55],
        [0, r() * 6, 0],
      );
      k.rod('rope', [x, y + 0.06, -0.55], [x, 1.8, -0.7], 0.003, 0.003, 3);
    }
    for (let i = 0; i < 12; i++) {
      const x = -0.85 + (i % 6) * 0.13,
        z = -0.42 + Math.floor(i / 6) * 0.14;
      k.lathe(
        'ceramicWhite',
        [
          [0.001, 0],
          [0.03, 0],
          [0.055, 0.04],
        ],
        [x, TOP, z],
        [0, 0, 0],
        9,
      );
    }
    for (let i = 0; i < 9; i++) {
      // сачки пои
      k.paint(new THREE.TorusGeometry(0.042, 0.005, 4, 12).rotateX(-0.3), 0xd8443a, [0.1 + i * 0.09, TOP + 0.1, -0.4 + (i % 2) * 0.06]);
      k.paint(new THREE.CircleGeometry(0.04, 10).rotateX(-0.3), 0xfaf5e8, [0.1 + i * 0.09, TOP + 0.1, -0.4 + (i % 2) * 0.06]);
    }
    k.box('cypress', 0.9, 0.06, 0.2, [0.46, TOP, -0.38]);
    tag(k, sign, 't0', [0.98, 1.22, -0.62]);
  },
  mask({ k, sign }, r) {
    for (const y of [1.18, 1.5]) k.rod('bamboo', [-1.02, y + 0.13, 0.08], [1.02, y + 0.13, 0.08], 0.014);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 8; i++)
        maskMesh(k, sign, (i * 5 + j * 2 + 1) % 6, [-0.88 + i * 0.25, 1.17 + j * 0.33, 0.05], Math.PI + (r() - 0.5) * 0.2);
    for (let i = 0; i < 9; i++) {
      const c = [0xd23c2c, 0x2f6ea6, 0xe8b23a, 0x3f8f6a, 0xe58aa0][i % 5];
      pinwheel(k, [-0.86 + i * 0.215, TOP + 0.34, -0.42 + (i % 2) * 0.12], Math.PI + (r() - 0.5) * 0.5, 0.085, c, 0xf6eeda, 0.3, r() * 2);
    }
    k.box('cypress', 1.92, 0.05, 0.24, [0, TOP, -0.36]);
  },
  noodle({ k, sign }, r) {
    k.box('iron', 1.05, 0.05, 0.52, [-0.4, TOP + 0.02, -0.28], [0, 0, 0], 0.01);
    for (let i = 0; i < 26; i++)
      k.mesh(
        new THREE.TorusGeometry(0.06 + r() * 0.07, 0.008, 4, 10).rotateX(1.2 + r() * 0.7),
        k.mats.lit('foodA', 0.4),
        [-0.55 + (r() - 0.5) * 0.5, TOP + 0.09 + r() * 0.05, -0.28 + (r() - 0.5) * 0.26],
        [0, r() * 6, 0],
      );
    for (let i = 0; i < 14; i++)
      k.pbox(
        r() < 0.6 ? 0x7fa04a : 0xc9512e,
        0.03,
        0.006,
        0.02,
        [-0.55 + (r() - 0.5) * 0.5, TOP + 0.13, -0.28 + (r() - 0.5) * 0.24],
        [r(), r() * 6, 0],
      );
    for (let i = 0; i < 9; i++)
      k.box('paperKraft', 0.17, 0.045, 0.12, [0.42 + (i % 3) * 0.19, TOP + Math.floor(i / 3) * 0.047, -0.42], [0, (r() - 0.5) * 0.12, 0]);
    for (let i = 0; i < 4; i++) bottle(k, 'ceramicBrown', [0.42 + i * 0.1, TOP, -0.12], 0.24, 0.035);
    for (let i = 0; i < 3; i++) k.ball(0x9db866, 0.1, [0.75 + (i % 2) * 0.12, TOP + 0.09, 0.05 + i * 0.1], 0.86, 10);
    tag(k, sign, 't0', [0.3, 1.24, -0.62]);
  },
  ramune({ k, sign }) {
    tub(k, [-0.45, TOP, -0.25], 0.36, 0.26, k.mats.water(), 0.86);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        d = 0.075 * Math.sqrt(i);
      bottle(k, k.mats.bottle(0.2), [-0.45 + Math.cos(a) * d, TOP + 0.12, -0.25 + Math.sin(a) * d], 0.24, 0.032, 6);
    }
    for (let i = 0; i < 12; i++)
      bottle(k, k.mats.bottle(0.2), [0.2 + (i % 6) * 0.13, TOP + 0.02, -0.42 + Math.floor(i / 6) * 0.13], 0.24, 0.032, 6);
    for (let i = 0; i < 3; i++)
      k.mesh(new THREE.SphereGeometry(0.13, 12, 9).scale(1, 0.95, 1), 'leafDark', [0.35 + i * 0.28, TOP + 0.12, 0.05]);
    tag(k, sign, 't3', [0.02, 1.2, -0.62], 1.2);
  },
  ice({ k, sign }) {
    k.box('glassFrost', 0.42, 0.24, 0.26, [-0.6, TOP + 0.02, -0.26], [0, 0.1, 0], 0.03);
    // станок для льда с маховиком
    k.box('iron', 0.26, 0.04, 0.26, [0, TOP, -0.2]);
    k.rod('iron', [-0.09, TOP, -0.1], [-0.09, TOP + 0.5, -0.1], 0.02);
    k.rod('iron', [0.09, TOP, -0.1], [0.09, TOP + 0.5, -0.1], 0.02);
    k.cyl('iron', 0.11, 0.11, 0.05, [0, TOP + 0.46, -0.1], [0, 0, 0], 14);
    k.mesh(new THREE.TorusGeometry(0.17, 0.014, 6, 20).rotateY(Math.PI / 2), k.mats.paint(k.glow), [0.18, TOP + 0.5, -0.1]).geometry = tint(
      new THREE.TorusGeometry(0.17, 0.014, 6, 20).rotateY(Math.PI / 2),
      0xa8281c,
    );
    [0xd6342c, 0x3f9a4c, 0xe9b02c, 0x3a74c4, 0xe07a9a].forEach((c, i) =>
      k.paint(
        new THREE.LatheGeometry(
          [
            [0.001, 0],
            [0.035, 0],
            [0.035, 0.17],
            [0.012, 0.22],
            [0.012, 0.28],
            [0.001, 0.28],
          ].map(q => new THREE.Vector2(q[0], q[1])),
          9,
        ),
        c,
        [0.4 + i * 0.12, TOP, -0.3],
      ),
    );
    for (let i = 0; i < 6; i++)
      k.lathe(
        'glass',
        [
          [0.001, 0],
          [0.03, 0.005],
          [0.012, 0.03],
          [0.055, 0.075],
          [0.06, 0.09],
        ],
        [0.4 + i * 0.1, TOP, -0.48],
        [0, 0, 0],
        10,
      );
    cloth(k, sign, 'ice', 0.5, 0.5, [-0.95, 1.62, -1.02], [0, Math.PI, 0], 0.03);
  },
  cotton({ k, sign }, r) {
    k.lathe(
      'copper',
      [
        [0.001, 0.02],
        [0.3, 0.02],
        [0.4, 0.2],
        [0.41, 0.2],
        [0.41, 0.19],
      ],
      [-0.5, TOP, -0.2],
      [0, 0, 0],
      20,
    );
    k.cyl('brass', 0.05, 0.04, 0.1, [-0.5, TOP + 0.04, -0.2], [0, 0, 0], 12);
    for (let i = 0; i < 9; i++) {
      const c = [0xf7d9df, 0xfbf4ea, 0xd8e8f0][i % 3],
        x = -0.9 + i * 0.22;
      k.ball(c, 0.1, [x, 1.46 + r() * 0.08, -0.5 + (i % 2) * 0.2], 1.35, 8);
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.25 + i * 0.2;
      k.ball(i % 2 ? 0xf7cfd9 : 0xfdf6ee, 0.095, [x, TOP + 0.34, -0.38], 1.15, 9);
      k.pcyl(0xe7cf9c, 0.005, 0.005, 0.28, [x, TOP + 0.02, -0.38], [0, 0, 0], 4);
    }
    k.box('cypress', 0.86, 0.05, 0.16, [0.55, TOP, -0.38]);
    tag(k, sign, 't2', [0.98, 1.2, -0.62], 1.1);
  },
  office({ k, sign }) {
    // подношения: бочонки сакэ пирамидой и афиши
    const barrel = (x: number, y: number, z: number) => {
      const g = cutUV(new THREE.CylinderGeometry(0.2, 0.19, 0.36, 16, 1, true).translate(0, 0.18, 0), cell('barrel'));
      k.mesh(g, sign, [x, y, z], [0, 1.2, 0]);
      k.cyl('straw', 0.2, 0.17, 0.05, [x, y + 0.36, z], [0, 0, 0], 16);
    };
    for (let i = 0; i < 4; i++) barrel(-0.72 + i * 0.44, TOP, 0.05);
    for (let i = 0; i < 3; i++) barrel(-0.5 + i * 0.44, TOP + 0.4, 0.08);
    cloth(k, sign, 'poster', 0.36, 0.52, [0.85, 1.5, 0.42], [0, Math.PI, 0], 0);
    cloth(k, sign, 'office', 0.16, 0.56, [-0.96, 1.4, -0.56], [0, Math.PI, 0], 0);
  },
};

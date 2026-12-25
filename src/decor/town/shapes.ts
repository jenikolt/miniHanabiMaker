// Мелкие повторяющиеся вещи улицы: вывески-полотнища, маски, вертушки, бутылки, веера, корзины, гэта.
import * as THREE from 'three';
import { cell } from './atlas';
import { cutUV, type Kit, type M, type V3 } from './kit';

/** Полотнище с рисунком из листа; провис и складки, лицо к +Z (обратная сторона тоже видна). */
export function cloth(k: Kit, sign: M, name: string, w: number, h: number, p: V3, r: V3 = [0, 0, 0], wave = 0.02) {
  const g = cutUV(new THREE.PlaneGeometry(w, h, Math.max(2, Math.round(w * 5)), Math.max(1, Math.round(h * 3))), cell(name)),
    q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i),
      dn = 0.5 - q.getY(i) / h;
    q.setZ(i, wave * dn * (Math.sin(x * 9 + p[0] * 3) + 0.5 * Math.sin(x * 21)));
  }
  g.computeVertexNormals();
  return k.mesh(g, sign, p, r);
}
/** Маска: выпуклый овал с рисунком; у лисы и кота — уши. */
export function maskMesh(k: Kit, sign: M, i: number, p: V3, yaw = 0, s = 1, tilt = -0.12) {
  const g = new THREE.CircleGeometry(0.5, 18),
    ring = new THREE.SphereGeometry(0.5, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55),
    uv = ring.attributes.uv,
    q = ring.attributes.position;
  g.dispose();
  for (let j = 0; j < uv.count; j++) uv.setXY(j, 0.5 + q.getX(j) * 0.98, 0.5 + q.getY(j) * 0.98);
  cutUV(ring, cell('m' + i)).scale(0.2 * s, 0.26 * s, 0.16 * s);
  k.in(p[0], p[1], p[2], yaw, () => {
    k.mesh(ring, sign, [0, 0, 0], [tilt, 0, 0]);
    if (i === 0 || i === 5)
      for (const e of [-1, 1])
        k.paint(new THREE.ConeGeometry(0.032 * s, 0.09 * s, 4), 0xf3ebdc, [e * 0.058 * s, 0.135 * s, 0], [tilt, 0, -e * 0.22]);
    if (i === 4) k.paint(new THREE.ConeGeometry(0.018 * s, 0.13 * s, 7).rotateX(Math.PI / 2), 0xa8211a, [0, 0, 0.12 * s], [tilt, 0, 0]);
  });
}
/** Вертушка: восемь лепестков двух цветов на палочке. Плоскость колеса — XY. */
export function pinwheel(k: Kit, p: V3, yaw: number, r: number, a: number, b: number, stick = 0.3, turn = 0) {
  k.in(p[0], p[1], p[2], yaw, () => {
    for (const [c, off] of [
      [a, 0],
      [b, Math.PI / 4],
    ] as const) {
      const v: number[] = [];
      for (let i = 0; i < 4; i++) {
        const t = turn + off + (i * Math.PI) / 2,
          at = (ang: number, d: number, z: number) => [Math.cos(ang) * d * r, Math.sin(ang) * d * r, z * r];
        v.push(
          0,
          0,
          0.12 * r,
          ...at(t, 1, 0.02),
          ...at(t + 0.55, 0.78, 0.22),
          0,
          0,
          0.12 * r,
          ...at(t + 0.55, 0.78, 0.22),
          ...at(t + 0.75, 0.4, 0.3),
        );
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
      g.computeVertexNormals();
      k.paint(g, c);
    }
    k.ball(0xf4e6b8, r * 0.1, [0, 0, r * 0.16], 1, 6);
    if (stick) k.pcyl(0xc9a566, 0.005, 0.005, stick, [0, -stick, -0.01], [0, 0, 0], 4);
  });
}
export function bottle(k: Kit, m: M, p: V3, h = 0.21, r = 0.03, seg = 9) {
  return k.lathe(
    m,
    [
      [0.001, 0],
      [r, 0],
      [r, h * 0.5],
      [r * 0.62, h * 0.62],
      [r * 0.82, h * 0.72],
      [r * 0.5, h * 0.88],
      [r * 0.56, h],
      [0.001, h],
    ],
    p,
    [0, 0, 0],
    seg,
  );
}
/** Круглый веер утива: бумага с рисунком и ручка. */
export function uchiwa(k: Kit, sign: M, p: V3, r: V3, s = 1) {
  const g = cutUV(new THREE.CircleGeometry(0.13 * s, 18), cell('fan0')),
    n = k.at(...p);
  n.rotation.set(...r);
  const was = k.root;
  k.root = n;
  k.mesh(g, sign);
  k.pbox(0xc39a58, 0.018 * s, 0.17 * s, 0.006, [0, -0.29 * s, -0.004]);
  k.root = was;
}
/** Деревянная кадка с обручами; water — материал содержимого. */
export function tub(k: Kit, p: V3, r: number, h: number, water: M | null, level = 0.8, wood: M = 'cypress') {
  k.lathe(
    wood,
    [
      [0.001, 0.02],
      [r * 0.9, 0.02],
      [r * 0.9, 0],
      [r, h],
      [r * 0.93, h],
      [r * 0.86, 0.04],
    ],
    p,
    [0, 0, 0],
    18,
  );
  for (const q of [0.2, 0.72])
    k.cyl('bamboo', r * (0.905 + 0.1 * q), r * (0.912 + 0.1 * q), h * 0.07, [p[0], p[1] + h * q, p[2]], [0, 0, 0], 18, true);
  if (water) k.mesh(new THREE.CircleGeometry(r * 0.92, 18).rotateX(-Math.PI / 2), water, [p[0], p[1] + h * level, p[2]]);
}
/** Пара гэта носками к −Z. */
export function geta(k: Kit, p: V3, yaw: number, strap: number, s = 1, mess = 0.12) {
  k.in(p[0], p[1], p[2], yaw, () => {
    for (const e of [-1, 1])
      k.in(e * 0.065 * s, 0, e * 0.02, e * mess, () => {
        k.box('cypress', 0.095 * s, 0.02, 0.24 * s, [0, 0.04, 0], [0, 0, 0], 0.006);
        for (const z of [-0.045, 0.06]) k.box('cypress', 0.09 * s, 0.042, 0.022, [0, 0, z * s]);
        for (const q of [-1, 1])
          k.paint(
            new THREE.TubeGeometry(
              new THREE.QuadraticBezierCurve3(
                new THREE.Vector3(0, 0.062, -0.07 * s),
                new THREE.Vector3(q * 0.03 * s, 0.11, -0.03 * s),
                new THREE.Vector3(q * 0.042 * s, 0.062, 0.045 * s),
              ),
              6,
              0.006,
              5,
            ),
            strap,
          );
      });
  });
}
/** Плетёная корзинка с крышкой-тканью и ручкой. */
export function basket(k: Kit, p: V3, yaw: number, s = 1) {
  k.in(p[0], p[1], p[2], yaw, () => {
    k.lathe(
      'straw',
      [
        [0.001, 0],
        [0.13 * s, 0],
        [0.17 * s, 0.14 * s],
        [0.16 * s, 0.14 * s],
        [0.12 * s, 0.02],
      ],
      [0, 0, 0],
      [0, 0, 0],
      12,
    );
    k.tube(
      'bamboo',
      [
        [-0.165 * s, 0.13 * s, 0],
        [-0.13 * s, 0.3 * s, 0],
        [0, 0.36 * s, 0],
        [0.13 * s, 0.3 * s, 0],
        [0.165 * s, 0.13 * s, 0],
      ],
      0.009 * s,
      14,
      5,
    );
    k.mesh(new THREE.SphereGeometry(0.15 * s, 10, 5, 0, 7, 0, 1.3).scale(1, 0.4, 1), 'clothIndigo', [0, 0.11 * s, 0]);
  });
}
/** Тэру-тэру-бодзу: платочек-оберег от дождя. Точка подвеса — p. */
export function teru(k: Kit, p: V3, yaw: number, s = 1) {
  k.in(p[0], p[1], p[2], yaw, () => {
    k.rod('rope', [0, 0, 0], [0, -0.07 * s, 0], 0.002, 0.002, 3);
    k.ball(0xf6f1e4, 0.036 * s, [0, -0.1 * s, 0], 1, 14);
    k.paint(
      new THREE.LatheGeometry(
        [
          [0.017, 0],
          [0.026, -0.025],
          [0.045, -0.075],
          [0.062, -0.12],
        ].map(q => new THREE.Vector2(q[0] * s, q[1] * s)),
        18,
      ),
      0xf1ebdc,
      [0, -0.128 * s, 0],
    );
    k.paint(new THREE.TorusGeometry(0.019 * s, 0.004 * s, 5, 12).rotateX(1.57), 0xb8281e, [0, -0.133 * s, 0]);
    for (const e of [-1, 1]) k.ball(0x1c1614, 0.0045 * s, [e * 0.013 * s, -0.097 * s, 0.0335 * s], 1, 6);
    k.pbox(0xb8281e, 0.014 * s, 0.0025 * s, 0.002, [0, -0.115 * s, 0.033 * s]);
  });
}

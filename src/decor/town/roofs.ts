// Крыши города. Поза roofs: камера (−38, 33, 92) — площадка пожарной вышки; под ней черепичные скаты с сушилками, трубами, антеннами и котами.
// Дома берём из плана архитектора: houses().
import * as THREE from 'three';
import { POSES } from '../../core/layout';
import { groundY } from '../../world/ground';
import { houses, type House } from '../../world/lots';
import { seeded, type Kit, type M, type V3 } from './kit';
import type { Lanterns, Look } from './lanterns';
import { cloth } from './shapes';

const [EX, EY, EZ] = POSES.roofs.eye;

/** Точка крыши в мире: u вдоль конька (доля полуширины), v поперёк (доля глубины ската, + к лицу дома). */
function roofAt(h: House, u: number, v: number): V3 {
  const x = (u * h.w) / 2,
    z = v * (h.d / 2 + h.over),
    c = Math.cos(h.yaw),
    s = Math.sin(h.yaw);
  return [h.x + x * c + z * s, h.ridgeY - Math.abs(z) * h.pitch, h.z - x * s + z * c];
}
/** Сушилка-моносидзао: помост над коньком, перила, шесты с бельём. */
function dryingDeck(k: Kit, h: House, seed: number) {
  const r = seeded(seed),
    [x, , z] = roofAt(h, 0.1, 0.35),
    y = h.ridgeY + 0.25,
    w = 3,
    d = 2.2;
  k.in(x, y, z, h.yaw, () => {
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        k.box('cedar', 0.09, 1.9, 0.09, [(a * w) / 2, -1.9, (b * d) / 2]);
        k.box('cedar', 0.07, b < 0 ? 2.0 : 0.95, 0.07, [(a * w) / 2, 0, (b * d) / 2]);
      }
    for (let i = 0; i < 11; i++) k.box('plank', w + 0.2, 0.03, 0.17, [0, 0, -d / 2 + 0.1 + i * 0.2]);
    for (const b of [-1, 1]) for (const q of [0.45, 0.9]) k.box('cedar', w, 0.05, 0.04, [0, q, (b * d) / 2]);
    for (const a of [-1, 1]) for (const q of [0.45, 0.9]) k.box('cedar', 0.04, 0.05, d, [(a * w) / 2, q, 0]);
    // шесты: рубахи, полосы ткани, юката на поперечине
    k.rod('bamboo', [-w / 2 - 0.4, 1.86, -d / 2], [w / 2 + 0.4, 1.9, -d / 2], 0.022, 0.02, 6);
    k.rod('bamboo', [-w / 2 - 0.3, 1.5, -d / 2 + 0.3], [w / 2 + 0.3, 1.5, -d / 2 + 0.3], 0.02, 0.018, 6);
    let q = -w / 2;
    while (q < w / 2 - 0.3) {
      const W = 0.32 + r() * 0.5,
        H = 0.6 + r() * 0.75;
      linen(k, [q + W / 2, 1.86, -d / 2], W, H, [0xf2ede0, 0xe9e2d2, 0x3a5684, 0xc9d4dc, 0xb7584a][Math.floor(r() * 5)], r() * 6);
      q += W + 0.08 + r() * 0.2;
    }
  });
}
function linen(k: Kit, p: V3, w: number, h: number, c: number, ph: number) {
  const g = new THREE.PlaneGeometry(w, h, 6, 4).translate(0, -h / 2, 0),
    a = g.attributes.position;
  for (let i = 0; i < a.count; i++) a.setZ(i, (-a.getY(i) / h) * (0.09 * Math.sin(a.getX(i) * 7 + ph) + 0.1));
  g.computeVertexNormals();
  k.paint(g, c, p);
}
/** Шесты с бельём прямо над карнизом. */
function pole(k: Kit, h: House, r: () => number) {
  k.in(h.x, 0, h.z, h.yaw, () => {
    const y = h.eaveY + 0.75,
      z = h.d / 2 + h.over * 0.6;
    for (const e of [-1, 1]) k.rod('bamboo', [e * h.w * 0.36, h.eaveY - 0.1, z], [e * h.w * 0.36, y + 0.12, z], 0.025, 0.02, 5);
    k.rod('bamboo', [-h.w * 0.42, y, z], [h.w * 0.42, y, z], 0.02, 0.018, 5);
    for (let i = 0; i < 6; i++) linen(k, [-h.w * 0.32 + i * h.w * 0.12, y, z], h.w * (0.06 + r() * 0.045), 0.45 + r() * 0.35, [0xf2ede0, 0xdfe5e8, 0x46618c, 0xc7685a, 0xe8d9b4][Math.floor(r() * 5)], i * 2);
  });
}
function pipe(k: Kit, p: V3, h: number) {
  k.cyl('tin', 0.095, 0.095, h + 0.5, [p[0], p[1] - 0.5, p[2]], [0, 0, 0], 9);
  k.cyl('tin', 0.19, 0.03, 0.13, [p[0], p[1] + h + 0.07, p[2]], [0, 0, 0], 9);
  k.cyl('tin', 0.15, 0.1, 0.08, [p[0], p[1] - 0.02, p[2]], [0, 0, 0], 9);
}
function antenna(k: Kit, p: V3, yaw: number) {
  k.in(p[0], p[1], p[2], yaw, () => {
    k.rod('steel', [0, -0.2, 0], [0, 2.3, 0], 0.02, 0.014, 5);
    k.rod('steel', [-0.55, 2.15, 0], [0.6, 2.15, 0], 0.011, 0.011, 4);
    for (let i = 0; i < 5; i++) k.rod('steel', [-0.5 + i * 0.25, 2.15, -0.42 + i * 0.045], [-0.5 + i * 0.25, 2.15, 0.42 - i * 0.045], 0.008, 0.008, 3);
    for (const a of [0, 2.1, 4.2]) k.rod('rubber', [0, 1.5, 0], [Math.cos(a) * 1.1, -0.25, Math.sin(a) * 1.1], 0.005, 0.005, 3);
  });
}
/** Кот: сидит столбиком, хвост свисает. Силуэт, лицо к +Z. */
export function catShape(k: Kit, p: V3, yaw: number, s = 1, col = 0x1d1a1c) {
  k.in(p[0], p[1], p[2], yaw, () => {
    k.paint(new THREE.LatheGeometry([[0.001, 0], [0.085, 0.01], [0.1, 0.06], [0.082, 0.15], [0.055, 0.225], [0.03, 0.25], [0.001, 0.26]].map(q => new THREE.Vector2(q[0] * s, q[1] * s)), 14).scale(0.86, 1, 1.12), col);
    k.paint(new THREE.SphereGeometry(0.056 * s, 14, 10).scale(1.08, 0.94, 0.98), col, [0, 0.285 * s, 0.028 * s]);
    for (const e of [-1, 1]) k.paint(new THREE.ConeGeometry(0.024 * s, 0.055 * s, 5), col, [e * 0.034 * s, 0.342 * s, 0.02 * s], [0, 0, -e * 0.25]);
    k.paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.03, -0.09], [0.06, 0.0, -0.15], [0.12, -0.07, -0.13], [0.13, -0.17, -0.1], [0.1, -0.22, -0.11]].map(q => new THREE.Vector3(q[0] * s, q[1] * s, q[2] * s))), 14, 0.014 * s, 6), col);
  });
}
/** Тэру-тэру-бодзу: платочек-оберег от дождя. Точка подвеса — p. */
export function teru(k: Kit, p: V3, yaw: number, s = 1) {
  k.in(p[0], p[1], p[2], yaw, () => {
    k.rod('rope', [0, 0, 0], [0, -0.07 * s, 0], 0.002, 0.002, 3);
    k.ball(0xf6f1e4, 0.036 * s, [0, -0.1 * s, 0], 1, 14);
    k.paint(new THREE.LatheGeometry([[0.017, 0], [0.026, -0.025], [0.045, -0.075], [0.062, -0.12]].map(q => new THREE.Vector2(q[0] * s, q[1] * s)), 18), 0xf1ebdc, [0, -0.128 * s, 0]);
    k.paint(new THREE.TorusGeometry(0.019 * s, 0.004 * s, 5, 12).rotateX(1.57), 0xb8281e, [0, -0.133 * s, 0]);
    for (const e of [-1, 1]) k.ball(0x1c1614, 0.0045 * s, [e * 0.013 * s, -0.097 * s, 0.0335 * s], 1, 6);
    k.pbox(0xb8281e, 0.014 * s, 0.0025 * s, 0.002, [0, -0.115 * s, 0.033 * s]);
  });
}
/** Пожарная вышка, на площадке которой стоит зритель. Крыша вне кадра, перила и колокол — рамка. */
function tower(k: Kit, lan: Lanterns) {
  const yaw = Math.atan2(-24, 152), // −Z площадки смотрит на баржу
    g0 = groundY(EX, EZ),
    deck = EY - 1.52,
    R = 1.42;
  k.in(EX, 0, EZ, yaw, g => {
    g.updateWorldMatrix(true, false);
    const wide = 2.6;
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        k.rod('cedarDark', [a * wide, g0 - 0.4, b * wide], [a * R, deck, b * R], 0.17, 0.12, 8);
        k.box('cedarDark', 0.13, 3.0, 0.13, [a * R, deck, b * R], [0, 0, 0], 0.012);
      }
    for (let i = 0; i < 6; i++) {
      const at = (q: number) => wide + (R - wide) * q,
        q0 = i / 6,
        q1 = (i + 1) / 6,
        y0 = g0 + (deck - g0) * q0,
        y1 = g0 + (deck - g0) * q1,
        A = at(q0),
        B = at(q1);
      for (const e of [-1, 1]) {
        k.rod('cedarDark', [-B, y1, e * B], [B, y1, e * B], 0.07, 0.07, 6);
        k.rod('cedarDark', [e * B, y1, -B], [e * B, y1, B], 0.07, 0.07, 6);
        k.rod('cedarDark', [-A, y0, e * A], [B, y1, e * B], 0.05, 0.05, 5);
        k.rod('cedarDark', [e * A, y0, A], [e * B, y1, -B], 0.05, 0.05, 5);
      }
    }
    for (let i = 0; i < 17; i++) k.box('plank', R * 2 + 0.3, 0.04, 0.17, [0, deck - 0.04, -R + i * 0.18]);
    // перила: истёртый верхний брус на переднем плане
    for (const [z, x, w, ry] of [
      [-R, 0, R * 2 + 0.26, 0],
      [0, -R, R * 2, Math.PI / 2],
      [0, R, R * 2, Math.PI / 2],
    ]) {
      k.box('cedar', w, 0.075, 0.12, [x, deck + 0.9, z], [0, ry, 0], 0.018);
      k.box('cedar', w, 0.05, 0.05, [x, deck + 0.48, z], [0, ry, 0], 0.01);
      for (let i = -3; i <= 3; i++) k.box('cedar', 0.04, 0.9, 0.04, ry ? [x, deck, i * 0.4] : [i * 0.4, deck, z]);
    }
    // стропила и колокол-хансё в левом верхнем углу
    for (const e of [-1, 1]) {
      k.box('cedarDark', R * 2 + 1, 0.12, 0.12, [0, deck + 2.9, e * R]);
      k.box('cedarDark', 0.12, 0.12, R * 2 + 1, [e * R, deck + 3.0, 0]);
    }
    k.cyl('roofTile', R * 1.9, 0.12, 1.1, [0, deck + 3.1, 0], [0, Math.PI / 4, 0], 4);
    const bx = -0.98,
      bz = -1.12,
      by = deck + 1.98;
    k.rod('rope', [bx, deck + 2.95, bz], [bx, by + 0.36, bz], 0.014);
    k.lathe('copper', [[0.185, 0], [0.198, 0.015], [0.186, 0.05], [0.168, 0.09], [0.158, 0.22], [0.135, 0.29], [0.08, 0.325], [0.03, 0.335], [0.028, 0.38], [0.001, 0.385]], [bx, by, bz], [0, 0, 0], 28);
    for (const q of [0.075, 0.1, 0.225]) k.mesh(new THREE.TorusGeometry(0.17 - q * 0.05, 0.004, 4, 28).rotateX(1.57), 'copper', [bx, by + q, bz]);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.28,
        y = by + 0.255 + (i % 2) * 0.03;
      k.mesh(new THREE.SphereGeometry(0.008, 5, 4), 'copper', [bx + Math.cos(a) * (0.151 - (i % 2) * 0.01), y, bz + Math.sin(a) * (0.151 - (i % 2) * 0.01)]);
    }
    k.rod('rope', [bx + 0.3, deck + 2.9, bz - 0.05], [bx + 0.3, by + 0.22, bz - 0.05], 0.006);
    k.rod('cypress', [bx + 0.3, by + 0.24, bz - 0.05], [bx + 0.31, by - 0.12, bz - 0.04], 0.022, 0.026, 8);
    // кот на перилах справа, обереги от дождя
    const cat: V3 = [0.86, deck + 0.975, -R];
    catShape(k, cat, Math.PI + 0.45, 1.12);
    [0.92, 1.12, 1.26].forEach((x, i) => teru(k, [x, deck + 2.42 - i * 0.07, -R + 0.02], 0.2 - i * 0.35, 1.35));
    k.rod('rope', [0.62, deck + 2.46, -R + 0.02], [R, deck + 2.28, -R + 0.02], 0.004);
    void lan;
  });
}
export function createRoofs(k: Kit, sign: M, lan: Lanterns) {
  const r = seeded(808),
    list = houses(),
    view = Math.atan2(24, 152);
  tower(k, lan);
  // чем ближе к камере и к середине кадра, тем богаче крыша
  const near = list
    .filter(h => !h.street && h.detail)
    .map(h => {
      const dx = h.x - EX,
        dz = EZ - h.z;
      return { h, d: Math.hypot(dx, dz), a: Math.abs(Math.atan2(dx, dz) - view) };
    })
    .filter(q => q.a < 0.95 && q.d < 95 && h2(q.h))
    .sort((a, b) => a.d + a.a * 40 - b.d - b.a * 40);
  let decks = 0;
  near.forEach(({ h, d }, i) => {
    const q = r();
    if (!h.kura && h.floors === 1 && decks < 6 && i < 40 && q < 0.4) {
      decks++;
      dryingDeck(k, h, i * 7 + 3);
    } else if (!h.kura && q < 0.62 && d < 75) pole(k, h, r);
    if (r() < 0.55) pipe(k, roofAt(h, -0.55 + r() * 0.3, 0.45), 0.7 + r() * 0.4);
    if (r() < 0.3) antenna(k, roofAt(h, 0.45, 0.05), r() * 3);
    if (i === 1 || i === 5 || i === 12 || i === 19) {
      const p = roofAt(h, -0.25, 0);
      catShape(k, [p[0], p[1] + 0.24, p[2]], h.yaw + r() * 6, 1.25, i % 2 ? 0xd9cdb8 : 0x1d1a1c);
    }
  });
  // фонари у входов: по одному-два на дом
  for (const h of list) {
    const d = Math.hypot(h.x - EX, h.z - EZ);
    if (h.kura || h.street || d > 120 || r() < 0.35) continue;
    const c = Math.cos(h.yaw),
      s = Math.sin(h.yaw),
      z = h.d / 2 + h.over * 0.75,
      x = (r() - 0.5) * h.w * 0.5;
    for (const e of r() < 0.4 ? [-0.7, 0.7] : [0]) lan.add(k, [h.x + (x + e) * c + z * s, h.y + 2.35, h.z - (x + e) * s + z * c], 'long', (r() < 0.6 ? 1 : 2) as Look, h.yaw, 1.5, false);
  }
  lanes(k, lan, list);
  // вывеска бани видна сверху
  void cloth;
  void sign;
}
const h2 = (h: House) => h.z < EZ - 6;
/** Переулки между рядами: столбы, провода, лампы под жестяными колпаками. */
function lanes(k: Kit, lan: Lanterns, list: House[]) {
  const free = (x: number, z: number) => list.every(h => Math.hypot(h.x - x, h.z - z) > Math.max(h.w, h.d) / 2 + 0.6);
  for (const z of [12.6, 24.3, 47.5, 70.7]) {
    let last: V3 | null = null;
    for (let x = -112; x < 52; x += 13) {
      let px = x;
      for (let j = 0; j < 8 && !free(px, z); j++) px = x + (j % 2 ? -1 : 1) * (j + 1) * 0.6;
      if (!free(px, z)) {
        last = null;
        continue;
      }
      const y = groundY(px, z),
        top: V3 = [px, y + 8.2, z];
      if (k.has('pole_power')) k.model('pole_power', [px, y, z], Math.PI / 2);
      else {
        k.rod('cedarDark', [px, y - 0.3, z], [px, y + 8.7, z], 0.13, 0.09, 6);
        for (const q of [7.6, 8.2]) k.box('cedarDark', 0.08, 0.09, 1.5, [px, y + q, z]);
      }
      k.rod('iron', [px, y + 4.6, z], [px + 0.8, y + 4.9, z + 0.3], 0.018, 0.018, 4);
      k.cyl('tin', 0.2, 0.04, 0.12, [px + 0.8, y + 4.74, z + 0.3], [0, 0, 0], 10);
      lan.add(k, [px + 0.8, y + 4.84, z + 0.3], 'round', 2, 0, 0.55, false);
      if (last && px - last[0] < 20) for (const e of [-0.6, 0.6]) k.wire([last[0], last[1], z + e], [top[0], top[1], z + e], 0.5, 0.014, 'rubber', 7);
      last = top;
    }
  }
}

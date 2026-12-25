// Баржа с мортирами: плоскодонный корпус, дощатый настил, кнехты, швартовые бочки. Мортиры и ящики ставит декоратор.
import type { Ctx } from '../core/types';
import { BARGE, Y } from '../core/layout';
import { Kit, type P3 } from './kit';

export function createBarge(ctx: Ctx) {
  const g = ctx.group('barge'),
    { x, z, y, w, d } = BARGE;
  const k = new Kit(ctx, g, 61);
  k.cast = false;
  k.at(x, y, z);
  hull(k, w, d);
  k.done('баржа');
}
function hull(k: Kit, w: number, d: number) {
  const L = w / 2,
    D = d / 2,
    low = Y.water - BARGE.y - 0.5,
    // обвод борта: скосы к носу и корме
    ring = (y: number, inset: number): P3[] => {
      const l = L - inset,
        q = D - inset * 0.25;
      return [
        [-l, y, -q + 0.7],
        [-l + 0.9, y, -q],
        [l - 0.9, y, -q],
        [l, y, -q + 0.7],
        [l, y, q - 0.7],
        [l - 0.9, y, q],
        [-l + 0.9, y, q],
        [-l, y, q - 0.7],
      ];
    },
    levels: [number, number][] = [
      [low, 1.3],
      [-0.52, 0.45],
      [-0.3, 0.12],
      [-0.06, 0],
    ];
  for (let j = 0; j + 1 < levels.length; j++) {
    const a = ring(...levels[j]),
      b = ring(...levels[j + 1]);
    for (let i = 0; i < 8; i++) {
      const n = (i + 1) % 8;
      k.quad('hullWood', a[n], a[i], b[i], b[n], { u0: i * 1.3, v0: j * 0.4 });
    }
  }
  // привальный брус
  const r = ring(-0.12, -0.05),
    c = ring(0.07, 0.09);
  for (let i = 0; i < 8; i++) {
    k.bar('cedarDark', r[i], r[(i + 1) % 8], 0.14, 0.2);
    k.bar('hullWood', c[i], c[(i + 1) % 8], 0.16, 0.15);
  }
  // настил поперёк, два люка
  const n = 64;
  for (let i = 0; i < n; i++) {
    const a = -L + 0.12 + ((w - 0.24) * i) / n,
      b = a + (w - 0.24) / n - 0.007,
      e = Math.max(0, 0.9 - Math.min(a + L, L - b)) * 0.75;
    k.box('plank', a, -0.06, -D + 0.1 + e, b, -0.006 * k.rnd(), D - 0.1 - e, '-y');
  }
  for (const u of [-6.6, 6.4]) {
    k.box('hullWood', u - 0.45, 0, -0.5, u + 0.45, 0.09, 0.5, '-y');
    k.box('iron', u - 0.09, 0.09, 0.28, u + 0.09, 0.105, 0.33);
  }
  // кнехты с канатом и покрышки-кранцы
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const px = sx * (L - 0.75),
        pz = sz * (D - 0.75);
      for (const o of [-0.17, 0.17]) k.rod('iron', [px + o, 0, pz], [px + o, 0.38, pz], 0.065, 0.075, 10);
      for (let i = 0; i < 4; i++) k.rod('rope', [px - 0.17, 0.08 + i * 0.05, pz], [px - 0.17, 0.125 + i * 0.05, pz], 0.095, 0.095, 10);
      k.rod('rope', [px, 0.2, pz], [sx * (L + 2.4), Y.water - BARGE.y - 0.3, sz * (D + 1.6)], 0.022, 0.022, 5, { caps: false });
    }
}

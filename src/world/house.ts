// Дом города: фундамент, каркас, штукатурка, решётки, освещённые окна, козырёк между этажами, кровля.
import type * as THREE from 'three';
import type { Ctx } from '../core/types';
import { seeded } from './ground';
import { type Kit, type P3, tinted } from './kit';
import type { House } from './lots';
import { roof } from './roof';

type R = () => number;
export interface Palette {
  tile: THREE.Material;
  plaster: THREE.Material;
  boards: THREE.Material;
}
export const palette = (ctx: Ctx): Palette => ({
  tile: tinted(ctx, 'roofTile'),
  plaster: tinted(ctx, 'plasterWall'),
  boards: tinted(ctx, 'cedarDark'),
});
/** Оттенки черепицы (серо-синяя ибуси, тёмная, рыжеватая) и штукатурки. */
const TILES: P3[] = [
    [1, 1, 1],
    [0.82, 0.83, 0.85],
    [1.12, 1.1, 1.08],
    [0.68, 0.7, 0.74],
    [1.2, 0.98, 0.82],
  ],
  PLASTER: P3[] = [
    [1, 1, 1],
    [1.12, 1.08, 1],
    [0.88, 0.84, 0.78],
    [1.18, 1.16, 1.12],
    [0.95, 0.86, 0.74],
  ],
  BOARDS: P3[] = [
    [1, 1, 1],
    [0.75, 0.72, 0.7],
    [1.25, 1.2, 1.12],
  ];
const pick = <T>(r: R, l: T[]) => l[Math.floor(r() * l.length)];

/** Окно на местной плоскости z: рама, свет, решётка. */
function windowAt(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  lit: boolean,
  detail: number,
  bars: 'grid' | 'slats' | 'shop',
) {
  const x1 = x + w,
    y1 = y + h,
    f = 0.07;
  if (detail === 1 || detail === 2) {
    // рама одной коробкой позади стекла, крест переплёта поверх
    k.only('near', () => k.box('beam', x - f, y - f, z, x1 + f, y1 + f, z + 0.05, '-z'));
    z += 0.045;
  }
  if (lit) k.quad('glowWindow', [x, y, z + 0.015], [x1, y, z + 0.015], [x1, y1, z + 0.015], [x, y1, z + 0.015]);
  else k.quad('cedar', [x, y, z + 0.015], [x1, y, z + 0.015], [x1, y1, z + 0.015], [x, y1, z + 0.015]);
  if (!detail) return;
  if (detail < 3) {
    if (detail === 2)
      k.only('near', () =>
        k.quad(
          'beam',
          [x + w / 2 - 0.03, y, z + 0.022],
          [x + w / 2 + 0.03, y, z + 0.022],
          [x + w / 2 + 0.03, y1, z + 0.022],
          [x + w / 2 - 0.03, y1, z + 0.022],
        ),
      );
    return;
  }
  k.box('beam', x - f, y - f, z, x, y1 + f, z + 0.07, '-z-x');
  k.box('beam', x1, y - f, z, x1 + f, y1 + f, z + 0.07, '-z+x');
  k.box('beam', x, y1, z, x1, y1 + f, z + 0.09, '-z-x+x');
  k.box('beam', x, y - f, z, x1, y, z + 0.09, '-z-x+x');
  const n = bars === 'slats' ? Math.round(w / 0.16) : bars === 'shop' ? Math.round(w / 0.45) : Math.max(2, Math.round(w / 0.42)),
    t = bars === 'slats' ? 0.04 : 0.028;
  for (let i = 1; i < n; i++) {
    const u = x + (w * i) / n;
    k.box('beam', u - t / 2, y, z + 0.02, u + t / 2, y1, z + 0.05, '-z-y+y');
  }
  const rows = bars === 'slats' ? 1 : Math.max(2, Math.round(h / 0.4));
  for (let j = 1; j < rows; j++) {
    const q = y + (h * j) / rows;
    k.box('beam', x, q - 0.014, z + 0.02, x1, q + 0.014, z + 0.045, '-z-x+x');
  }
}
/** Один фасад этажа: простенки и окна. shop — нижний этаж лавки с широкими решётками. */
function facade(
  k: Kit,
  r: R,
  w: number,
  y: number,
  z: number,
  h: number,
  o: { lit: number; detail: number; shop?: boolean; door?: boolean },
) {
  const n = Math.max(2, Math.round(w / 1.85)),
    b = w / n,
    door = o.door ? Math.floor(r() * n) : -1,
    post = (u: number) => k.only('near', () => k.box('beam', u - 0.055, y, z, u + 0.055, y + h, z + 0.035, '-z-y+y'));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + i * b,
      lit = r() < o.lit;
    if (i === door) windowAt(k, x + 0.22, y + 0.12, z, b - 0.44, 1.95, lit, o.detail, 'grid');
    else if (o.shop) windowAt(k, x + 0.12, y + 0.5, z, b - 0.24, 1.55, lit, o.detail, r() < 0.5 ? 'slats' : 'shop');
    else if (r() < 0.78)
      windowAt(k, x + 0.28, y + 0.85, z, b - 0.56, Math.min(1.15, h - 1.35), lit, o.detail, r() < 0.4 ? 'slats' : 'grid');
    if (o.detail >= 2) post(x);
  }
  if (o.detail >= 2) post(w / 2);
}
/** Поставить дом. Набор k общий для квартала. */
export function buildHouse(k: Kit, h: House, p: Palette) {
  const r = seeded(h.seed),
    tile = pick(r, TILES),
    plaster: P3 = h.kura ? [1.5, 1.48, 1.44] : pick(r, PLASTER),
    boards = pick(r, BOARDS),
    f1 = h.floors === 2 ? 2.65 : 2.9,
    top = h.eaveY - h.y + h.over * h.pitch,
    { w, d, detail: det } = h,
    x = w / 2,
    z = d / 2;
  k.at(h.x, h.y, h.z, h.yaw);
  // цоколь уходит в землю: участки с уклоном
  k.box('stoneWall', -x - 0.06, -4, -z - 0.06, x + 0.06, 0.06, z + 0.06, '-y');
  k.tint = plaster;
  k.box(p.plaster, -x, 0, -z, x, top + 0.05, z, '-y+y');
  k.tint = boards;
  if (h.kura) {
    k.tint = [0.55, 0.55, 0.58];
    k.box(p.boards, -x - 0.05, 0, -z - 0.05, x + 0.05, 1.25, z + 0.05, '-y');
    windowAt(k, -0.4, 3.3, z, 0.8, 0.8, r() < h.lit, Math.min(det, 1), 'slats');
    k.at(h.x, h.y, h.z, h.yaw + Math.PI);
    windowAt(k, -0.4, 3.3, z, 0.8, 0.8, false, Math.min(det, 1), 'slats');
    k.at(h.x, h.y, h.z, h.yaw);
  } else {
    if (det) k.box(p.boards, -x - 0.03, 0, -z - 0.03, x + 0.03, r() < 0.5 ? 0.8 : 1.15, z + 0.03, h.street ? '-y+z' : '-y');
    facade(k, r, w - 0.1, 0, z + 0.032, f1, { lit: h.lit, detail: h.street ? 3 : det, shop: h.street, door: true });
    if (h.floors === 2) facade(k, r, w - 0.1, f1 + 0.15, z, top - f1 - 0.15, { lit: h.lit, detail: h.street ? 3 : det });
    k.at(h.x, h.y, h.z, h.yaw + Math.PI);
    facade(k, r, w - 0.1, 0, z + 0.032, f1, { lit: h.lit * 0.8, detail: det > 1 ? 1 : 0 });
    if (h.floors === 2) facade(k, r, w - 0.1, f1 + 0.15, z, top - f1 - 0.15, { lit: h.lit * 0.8, detail: det > 1 ? 1 : 0 });
    // торцы: по одному малому окну
    for (const s of [-1, 1]) {
      k.at(h.x, h.y, h.z, h.yaw + (s * Math.PI) / 2);
      if (det && r() < 0.7)
        windowAt(k, -0.5, (h.floors === 2 ? f1 + 0.9 : 1.2) + 0.02, x + 0.03, 1, 0.8, r() < h.lit, det > 1 ? 1 : 0, 'grid');
    }
    k.at(h.x, h.y, h.z, h.yaw);
  }
  const look = { tile: p.tile, ridge: 'roofRidge' as const, wood: 'beam' as const, wall: p.plaster };
  if (h.floors === 2 && det && !h.kura) {
    // козырёк-хисаси по лицу и тылу
    for (const s of h.street ? [1] : [1, -1]) {
      k.at(h.x, h.y, h.z, h.yaw + (s < 0 ? Math.PI : 0));
      k.tint = tile;
      pent(k, p, -x - 0.25, x + 0.25, f1 + 0.42, f1 - 0.02, z, z + (s > 0 ? 1.15 : 0.8));
    }
    k.at(h.x, h.y, h.z, h.yaw);
  }
  k.tint = tile;
  roof(
    k,
    { kind: h.roof, w, d, y: h.eaveY - h.y, over: h.over, pitch: h.pitch, detail: det, sag: det ? 0.1 : 0 },
    { ...look, wallTint: plaster },
  );
  k.tint = [1, 1, 1];
}
/** Односкатный навес от стены z0 (высота y0) к краю z1 (y1). */
export function pent(k: Kit, p: Palette, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  const len = Math.hypot(z1 - z0, y0 - y1);
  k.quad(p.tile, [x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0], {
    uv: [
      [x0, 0],
      [x1, 0],
      [x1, len],
      [x0, len],
    ],
  });
  k.quad('beam', [x1, y1 - 0.1, z1], [x0, y1 - 0.1, z1], [x0, y0 - 0.1, z0], [x1, y0 - 0.1, z0]);
  k.quad('roofRidge', [x0, y1 - 0.1, z1], [x1, y1 - 0.1, z1], [x1, y1, z1], [x0, y1, z1]);
  for (const s of [x0, x1]) k.bar('roofRidge', [s, y1 + 0.02, z1], [s, y0 + 0.02, z0], 0.14, 0.2);
  k.box('roofRidge', x0, y0 - 0.05, z0, x1, y0 + 0.13, z0 + 0.12, '-z-y');
}

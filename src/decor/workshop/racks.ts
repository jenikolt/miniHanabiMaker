// Стойки мастерской: короба цветов с кандзи, стеллаж поддонов со звёздами, сетка с сохнущими шарами, козлы на солнце.
import type * as THREE from 'three';
import type { ColorId } from '../../core/types';
import { COLOR_IDS } from '../../game/schema';
import type { Kit } from './kit';
import { LABELS, SHEETS, SLIPS } from './papers';
import type { Shells, StarField } from './shells';

/** Стойка-каркас: ноги, полки, верх. Лицо к +Z, начало — середина у пола. */
function frame(k: Kit, g: THREE.Object3D, w: number, h: number, d: number, shelves: number[], mid: number[], wood: 'cedar' | 'cedarDark') {
  for (const x of [-w / 2 + 0.02, w / 2 - 0.02, ...mid])
    for (const z of [-d / 2 + 0.02, d / 2 - 0.02]) k.box(0.042, h, 0.042, 'beam', [x, 0, z], g);
  for (const y of shelves) {
    k.box(w - 0.01, 0.02, d - 0.012, wood, [0, y - 0.02, 0], g);
    k.box(w - 0.09, 0.034, 0.018, 'beam', [0, y - 0.056, d / 2 - 0.03], g, [0, 0, 0], 0.002);
  }
  k.box(w + 0.05, 0.026, d + 0.04, wood, [0, h, 0], g);
}
/** Короба порошков: 2 ряда по 5, на каждом знак цвета, в котором вспыхнет звезда. Два короба выдвинуты. */
export function kanjiRack(k: Kit, x: number, y: number, z: number, yaw: number) {
  const g = k.at(x, y, z, yaw),
    w = 1.5,
    d = 0.36,
    cw = (w - 0.1) / 5,
    rows = [1.02, 0.7];
  frame(k, g, w, 1.42, d, [0.12, 0.38, 0.7, 1.02], [], 'cedar');
  COLOR_IDS.forEach((_, i) => {
    const cx = -w / 2 + 0.05 + cw * ((i % 5) + 0.5),
      out = i === 2 ? 0.09 : i === 8 ? 0.05 : k.rnd() * 0.012,
      b = k.at(cx, rows[Math.floor(i / 5)] + 0.002, out, 0, g),
      hh = 0.23,
      ww = cw - 0.022;
    k.box(ww, hh, 0.016, 'cypress', [0, 0, d / 2 - 0.03], b, [0, 0, 0], 0.003);
    k.box(ww, hh, 0.012, 'cypress', [0, 0, -d / 2 + 0.05], b, [0, 0, 0], 0);
    for (const s of [-1, 1]) k.box(0.012, hh, d - 0.09, 'cypress', [s * (ww / 2 - 0.006), 0, 0.01], b, [0, 0, 0], 0);
    k.box(ww - 0.02, 0.17, d - 0.1, k.ctx.mats.powder(COLOR_IDS[i]), [0, 0.01, 0.01], b, [0, 0, 0], 0);
    k.sheet(LABELS[i], 0.115, 0.145, [k.j(0.006), 0.135, d / 2 - 0.0205], [0, 0, k.j(0.03)], b);
    k.cyl(0.011, 0.011, 0.02, 'iron', [0, 0.034, d / 2 - 0.022], b, [Math.PI / 2, 0, 0], 8);
  });
  return g;
}
/** Стеллаж сушки: неглубокие поддоны друг на друге, чуть вкривь, с бумажными бирками. Верхний в каждой стопке — с россыпью. */
export function starRack(k: Kit, stars: StarField, x: number, y: number, z: number, yaw: number) {
  const g = k.at(x, y, z, yaw),
    w = 1.16,
    d = 0.5,
    half = (w - 0.12) / 2,
    levels = [0.14, 0.5, 0.86, 1.22, 1.56];
  frame(k, g, w, 1.9, d, levels, [0], 'cedarDark');
  const cs: ColorId[] = ['gold', 'red', 'green', 'silver', 'blue', 'violet', 'orange', 'aqua', 'pink', 'yellow'];
  levels.forEach((ly, r) => {
    for (const s of [-1, 1]) {
      const n = r === 4 ? 2 : 3 + Math.floor(k.rnd() * 2),
        c = cs[(r * 2 + (s > 0 ? 1 : 0)) % cs.length];
      for (let i = 0; i < n; i++) {
        const t = k.at(s * (half / 2 + 0.022) + k.j(0.008), ly + 0.001 + i * 0.044, 0.02 + k.rnd() * 0.05, k.j(0.02), g);
        tray(k, t, half - 0.03, d - 0.08, 0.038);
        if (k.rnd() < 0.7)
          k.sheet(SLIPS[Math.floor(k.rnd() * SLIPS.length)], 0.085, 0.032, [k.j(0.13), 0.02, (d - 0.08) / 2 + 0.0015], [0, 0, k.j(0.06)], t);
        stars.bed(t, half - 0.06, d - 0.11, 0.008, 0.012, c, 0.96, i === n - 1 ? 0.3 : 0.026);
      }
    }
  });
  return g;
}
/** Поддон: рейки и дно. */
export function tray(k: Kit, g: THREE.Object3D, w: number, d: number, h: number, wood: 'cedar' | 'cypress' = 'cedar', bottom: 'paperNews' | 'cedar' = 'paperNews') {
  k.box(w - 0.008, 0.006, d - 0.008, bottom, [0, 0, 0], g, [0, 0, 0], 0);
  for (const s of [-1, 1]) {
    k.box(w, h, 0.014, wood, [0, 0, s * (d / 2 - 0.007)], g, [0, 0, 0], 0.002);
    k.box(0.014, h, d - 0.028, wood, [s * (w / 2 - 0.007), 0, 0], g, [0, 0, 0], 0.002);
  }
}
/** Низкая сетка-сушилка: рама с проволокой, на ней оклеенные шары с хвостиками. rows: [радиус, штук] — ряды от лица вглубь. */
export function shellStand(k: Kit, sh: Shells, x: number, y: number, z: number, yaw: number, w: number, d: number, h: number, rows: [number, number][]) {
  const g = k.at(x, y, z, yaw);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.045, h, 0.045, 'cedarDark', [sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03)], g);
  for (const s of [-1, 1]) {
    k.box(w, 0.045, 0.024, 'cedar', [0, h - 0.03, s * (d / 2 - 0.012)], g);
    k.box(0.024, 0.045, d - 0.05, 'cedar', [s * (w / 2 - 0.012), h - 0.03, 0], g);
    k.box(0.02, 0.03, d - 0.1, 'beam', [s * (w / 2 - 0.03), 0.12, 0], g);
  }
  k.box(w - 0.1, 0.025, 0.025, 'beam', [0, 0.12, 0], g);
  for (let i = 1; i < w / 0.055; i++) k.box(0.0022, 0.0022, d - 0.05, 'iron', [-w / 2 + i * 0.055, h - 0.004, 0], g, [0, 0, 0], 0);
  for (let i = 1; i < d / 0.055; i++) k.box(w - 0.05, 0.0022, 0.0022, 'iron', [0, h - 0.002, -d / 2 + i * 0.055], g, [0, 0, 0], 0);
  k.sheet(SLIPS[2], 0.12, 0.046, [w * 0.22, h - 0.008, d / 2 + 0.0012], [0, 0, 0.05], g);
  let zz = d / 2 - 0.03;
  for (const [r, n] of rows) {
    const gap = (w - 0.06) / n;
    zz -= r * 1.04;
    for (let i = 0; i < n; i++)
      sh.ball(r, [-w / 2 + 0.03 + gap * (i + 0.5) + k.j(Math.max(0, gap / 2 - r) * 0.8), h, zz], g, {
        mark: k.rnd() < 0.55 ? k.j(0.7) : undefined,
        lie: k.rnd() < 0.4 ? 0.7 + k.rnd() * 0.7 : k.j(0.4),
      });
    zz -= r * 1.04;
  }
  return g;
}
/** Козлы во дворе: поддоны, застеленные бумагой, звёзды сохнут на солнце. */
export function trestle(k: Kit, stars: StarField, x: number, y: number, z: number, yaw: number, cs: ColorId[], h = 0.62) {
  const g = k.at(x, y, z, yaw),
    w = 1.7,
    d = 0.86;
  for (const s of [-1, 1]) {
    const l = k.at(s * (w / 2 - 0.22), 0, 0, 0, g);
    for (const q of [-1, 1]) k.box(0.05, h + 0.03, 0.04, 'cedarDark', [0, 0, q * 0.33], l, [-q * 0.14, 0, 0]);
    k.box(0.05, 0.05, 0.8, 'cedarDark', [0, h - 0.05, 0], l);
    k.box(0.03, 0.04, 0.5, 'cedarDark', [0, 0.18, 0], l);
  }
  cs.forEach((c, i) => {
    const t = k.at(((i + 0.5) / cs.length - 0.5) * w, h + 0.004 + (i % 2) * 0.002, k.j(0.02), k.j(0.03), g),
      tw = w / cs.length - 0.03;
    tray(k, t, tw, d, 0.035, 'cypress');
    k.sheet(SHEETS.kraft, tw - 0.035, d - 0.035, [0, 0.009, 0], undefined, t);
    stars.bed(t, tw - 0.06, d - 0.07, 0.009, 0.0165, c, 0.8);
  });
  return g;
}
/** Коробка-мерка около 36 см: в её длину укладывают звёзды и считают, сколько влезло. Клеймо — знак в круге. */
export function gaugeBox(k: Kit, x: number, y: number, z: number, yaw: number, parent?: THREE.Object3D) {
  const g = k.at(x, y, z, yaw, parent);
  k.box(0.36, 0.008, 0.12, 'cedar', [0, 0, 0], g, [0, 0, 0], 0.001);
  for (const s of [-1, 1]) k.box(0.36, 0.036, 0.01, 'cedar', [0, 0, s * 0.055], g, [0, 0, 0], 0.002);
  k.box(0.01, 0.036, 0.1, 'cedar', [-0.175, 0, 0], g, [0, 0, 0], 0.002);
  k.sheet(SHEETS.crate, 0.1, 0.058, [0.07, 0.0088, 0.01], undefined, g);
  return g;
}

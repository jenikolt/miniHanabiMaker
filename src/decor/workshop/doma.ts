// Дома — земляной пол слева: накатка. Короба цветов, вода и песок, сита и корзины, мешки с шелухой.
import type { ColorId } from '../../core/types';
import type { Kit, P2, V3 } from './kit';
import { LABELS, SHEETS } from './papers';
import { gaugeBox, kanjiRack, tray } from './racks';
import type { StarField } from './shells';

export const DY = -0.3;
const W = Math.PI / 2; // лицом на восток, спиной к западной стене
/** Мешок: завязанный или раскрытый (видна рисовая шелуха). */
function sack(k: Kit, x: number, z: number, r: number, h: number, open = false) {
  const g = k.at(x, DY, z, k.rnd() * 6),
    pr: P2[] = [
      [0, 0],
      [r * 0.86, 0],
      [r * 1.02, h * 0.12],
      [r * 1.05, h * 0.4],
      [r * 0.96, h * 0.72],
    ],
    top: P2[] = open
      ? [[0.9, 0.86], [1, 0.94], [0.93, 0.96], [0.84, 0.86]]
      : [[0.62, 0.88], [0.2, 0.95], [0.32, 1.06], [0.24, 1.08], [0, 0.97]];
  k.lathe([...pr, ...top.map(([a, b]) => [a * r, b * h] as P2)], 'clothGrey', [0, 0, 0], g, [0, 0, 0], 14);
  if (open) k.lathe([[r * 0.88, h * 0.82], [r * 0.5, h * 0.89], [0, h * 0.92]], 'straw', [0, 0, 0], g, [0, 0, 0], 14);
  else k.ring(r * 0.21, 0.009, 'rope', [0, h * 0.95, 0], g);
}
/** Соломенный тюк-тавара: перевязан в трёх местах, торцы заплетены. */
function tawara(k: Kit, p: V3, yaw: number, len = 0.62, r = 0.18) {
  const g = k.at(p[0], p[1] + r, p[2], yaw),
    pr: P2[] = [[0, -0.5], [0.82, -0.5], [1, -0.42], [0.97, -0.25], [1.02, 0], [0.97, 0.25], [1, 0.42], [0.82, 0.5], [0, 0.5]];
  k.lathe(pr.map(([a, b]) => [a * r, b * len] as P2), 'straw', [0, 0, 0], g, [0, 0, W], 16);
  for (const q of [-0.3, 0, 0.3]) k.ring(r, 0.012, 'rope', [q * len, 0, 0], g, [0, W, 0], 16);
}
export function doma(k: Kit, stars: StarField) {
  // западная стена: главный стеллаж цветов
  const r = kanjiRack(k, -3.575, DY, -2.2, W);
  k.model('sieve', [-0.52, 0.38, 0], 0.3, undefined, r);
  k.model('sieve', [-0.51, 0.485, 0.01], 1.2, undefined, r, 0.96);
  k.model('basket_bamboo', [0.45, 0.12, 0], 0.7, undefined, r, 0.6);
  k.model('mortar_stone', [0.05, 0.12, 0], 0.4, undefined, r, 0.5);
  k.cyl(0.075, 0.075, 0.17, 'tin', [-0.45, 0.12, 0.02], r, [0, 0, 0], 16);
  k.cyl(0.06, 0.06, 0.14, 'tin', [-0.28, 0.12, 0.05], r, [0, 0, 0], 16);
  k.cyl(0.062, 0.062, 0.02, 'tin', [-0.28, 0.26, 0.05], r, [0, 0, 0], 16);
  k.sheet(LABELS[9], 0.07, 0.09, [-0.45, 0.21, 0.0965], [0, 0, 0.03], r);
  for (const [x, c] of [[0.0, 'silver'], [0.24, 'red'], [0.47, 'blue']] as [number, ColorId][]) {
    k.lathe([[0, 0], [0.05, 0], [0.085, 0.075], [0.08, 0.075], [0.046, 0.008]], c === 'silver' ? 'ceramicBlue' : 'ceramicBrown', [x, 0.38, 0.02], r);
    k.lathe([[0.071, 0.056], [0.03, 0.07], [0, 0.074]], k.ctx.mats.powder(c), [x, 0.38, 0.02], r);
  }
  k.model('scale_beam', [-0.42, 1.446, 0], 0.15, undefined, r);
  gaugeBox(k, 0.1, 1.446, 0.05, 0.12, r);
  k.model('half_small', [0.52, 1.446, -0.02], 0.5, undefined, r);
  // над стеллажом: чертежи и фотографии, их видно с порога и из комнаты
  const pin = (s: (typeof SHEETS)[keyof typeof SHEETS], z: number, y: number, w: number, a = 0) =>
    k.sheet(s, w, (w * s.h) / s.w, [-3.783, y, z], [0, W, a]);
  pin(SHEETS.recipe, -2.05, 1.76, 0.56, 0.008);
  pin(SHEETS.photoTeam, -2.56, 1.87, 0.27, -0.015);
  pin(SHEETS.photoBurst, -2.54, 1.63, 0.27, 0.01);
  pin(SHEETS.heights, -1.98, 2.21, 0.5, -0.01);
  // стена за окном: сита на гвоздях, фартуки, метла
  for (const [z, y, s] of [[0.68, 1.62, 1], [1.1, 1.5, 0.86], [0.74, 1.2, 0.72]])
    k.model('sieve', [-3.785, y, z], 0, undefined, undefined, s).rotation.set(0, 0, -W);
  k.model('apron_hook', [-3.79, 0.5, 2.32], W);
  k.model('broom', [-3.66, DY, 1.42], 1.1).rotation.z = -0.07;
  // вода и песок у стены: порядок пожарной охраны
  k.model('fire_bucket', [-3.52, DY, 1.12], 1.2);
  k.model('fire_bucket', [-3.5, DY, 0.76], 1.7);
  // север: стопка поддонов ждёт накатанных звёзд, мешки, корзина
  const st = k.at(-2.92, DY, -2.74, 0.05);
  for (let i = 0; i < 7; i++) {
    const t = k.at(k.j(0.012), i * 0.043, k.j(0.012), k.j(0.035), st);
    tray(k, t, 0.6, 0.4, 0.038);
    if (i === 6) stars.bed(t, 0.55, 0.35, 0.008, 0.0125, 'gold', 0.9);
  }
  sack(k, -2.36, -2.72, 0.19, 0.5, true);
  sack(k, -1.98, -2.76, 0.17, 0.46);
  k.model('bucket_wood', [-1.62, DY, -2.7], 0.5);
  k.model('ladle', [-1.62, DY + 0.335, -2.7], 0.9);
  // под окном: тюки с шелухой; у входа — ступа
  tawara(k, [-3.58, DY, -0.92], W + 0.02);
  tawara(k, [-3.57, DY, -0.24], W - 0.03);
  tawara(k, [-3.59, DY + 0.352, -0.56], W + 0.03);
  k.model('mortar_stone', [-3.45, DY, 2.6], 0.3);
  // обувь: гостевая пара на ступени, мастерская — на земле
  k.model('geta', [-1.6, -0.125, 1.85], W + 0.1);
  k.model('geta', [-2.05, DY, 2.15], -W + 0.35);
  // корзины на прогоне кровли и на продольной жерди
  hang(k, 'basket_bamboo', [-1.85, 1.82, -1.55], 3.18, 0.9);
  hang(k, 'basket_bamboo', [-2.4, 2.0, -1.55], 3.18, 0.7);
  hang(k, 'sieve', [-1.72, 2.12, -0.42], 2.89, 1.1);
}
/** Подвесить вещь на верёвке к балке высоты top. */
function hang(k: Kit, name: string, p: V3, top: number, s: number) {
  k.model(name, p, k.rnd() * 6, undefined, undefined, s);
  const h = (name === 'sieve' ? 0.1 : 0.33) * s;
  k.tube([[p[0], p[1] + h - 0.01, p[2]], [p[0] + 0.004, (p[1] + h + top) / 2, p[2]], [p[0], top, p[2]]], 0.004, 'rope', undefined, 6, 5);
}

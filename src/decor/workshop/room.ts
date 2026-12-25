// Комната: столы укладки, оклейки и писем, полка шаров, стеллаж поддонов, стены с чертежами.
import * as THREE from 'three';
import { ANCHORS } from '../../core/layout';
import { cloth, twoSided, type Kit, type P2, type V3 } from './kit';
import { SHEETS, SLIPS } from './papers';
import { gaugeBox, shellStand, starRack } from './racks';
import type { Shells, StarField } from './shells';

const E = -Math.PI / 2, // лицом на запад, спиной к восточной стене
  S = Math.PI; // лицом на север, спиной к южной стене
export function room(k: Kit, sh: Shells, stars: StarField) {
  bench(k, sh);
  paste(k, sh);
  shelf(k, sh);
  desk(k);
  // восточная стена: поддоны, комод с приёмником и часами
  starRack(k, stars, 3.53, 0, -1.62, E);
  k.model('drawer_chest', [3.56, 0, -0.32], E);
  k.model('radio_old', [3.6, 0.94, -0.5], E + 0.12);
  k.model('teapot', [3.52, 0.94, -0.08], E + 0.5);
  k.model('clock_wall', [3.79, 1.42, -0.32], E);
  // северный простенок справа от проёма: большой шар, на восточной стене рядом — свиток
  k.model('big_shell', [3.42, 0, -2.5], -0.5);
  k.sheet(SHEETS.scroll, 0.3, 1.02, [3.775, 1.66, -2.62], [0, E, 0]);
  for (const y of [1.145, 2.175]) k.cyl(0.011, 0.011, 0.34, 'cedarDark', [3.768, y, -2.79], undefined, [Math.PI / 2, 0, 0], 8);
  // у левого края проёма: сетка с оклеенными шарами против света
  shellStand(k, sh, -1.02, 0, -2.42, Math.PI / 2 - 0.05, 0.92, 0.42, 0.34, [[0.088, 4], [0.072, 4]]);
  // стена над тазом: большой чертёж сечения
  k.sheet(SHEETS.section, 0.78, 0.78, [-1.93, 1.42, -2.965], [0, 0, -0.008]);
  k.sheet(SHEETS.calendar, 0.33, 0.44, [-2.74, 1.52, -2.965], [0, 0, 0.01]);
  k.sheet(SHEETS.ofuda, 0.07, 0.28, [-1.93, 2.1, -2.965], [0, 0, 0]);
  // столб-дайкоку у края пола: табличка «огонь запрещён» и отрывной календарь
  k.sheet(SHEETS.sign, 0.145, 0.58, [-1.197, 1.5, 1.15], [0, Math.PI / 2, 0]);
  k.model('calendar_pad', [-1.3, 1.32, 1.252], 0);
  k.sheet(SHEETS.moon, 0.36, 0.5, [-3.28, 1.5, -2.965], [0, 0, 0.012]);
  // лампа над столом укладки
  const [lx, ly, lz] = ANCHORS.lamp;
  k.model('lamp_shade', [lx, ly - 0.1, lz], 0.2);
  k.tube([[lx, ly + 0.5, lz], [lx + 0.006, 2.4, lz], [lx, 3.2, lz]], 0.0045, 'rubber', undefined, 8, 5);
  // южный край: рулоны, связки, стеллаж с посудой, плакат (видно при повороте головы)
  k.model('kraft_roll', [-0.62, 0, 2.72], S);
  k.model('paper_bundle', [-1.02, 0, 2.1], 0.35);
  k.model('paper_bundle', [-1.0, 0.212, 2.1], 0.15, undefined, undefined, 0.92);
  k.model('shelf_boxes', [2.55, 0, 2.72], S);
  k.model('half_stack', [1.62, 0, 2.72], 0.2);
  k.sheet(SHEETS.poster, 0.46, 0.61, [1.62, 1.4, 2.965], [0, S, -0.012]);
  strips(k);
}
/** Стол укладки. Середина за чашей и лотками чистая, жизнь — по краям и на полу вокруг. */
function bench(k: Kit, sh: Shells) {
  const [x, , z] = ANCHORS.bowl,
    top = 0.36,
    c = z - 0.02;
  k.model('bench_low', [x, 0, c]);
  k.sheet(SHEETS.news, 0.5, 0.5, [x + 0.01, top + 0.001, c + 0.02], [-Math.PI / 2, 0.06, 0]);
  k.sheet(SHEETS.washi, 0.13, 0.13, [x - 0.42, top + 0.002, c + 0.27], [-Math.PI / 2, 0.3, 0]);
  k.sheet(SHEETS.washi, 0.13, 0.13, [x - 0.41, top + 0.0035, c + 0.268], [-Math.PI / 2, 0.12, 0]);
  chopsticks(k, [x + 0.4, top, c + 0.26], 0.25);
  k.model('zabuton', [x, 0, 0.8], 0.06);
  // пол за столом: стопки половинок, раскрытый альбом образцов, корзина
  k.model('half_stack', [x - 0.8, 0, c - 0.5], 0.3);
  k.model('half_stack', [x - 0.42, 0, c - 0.7], 1.4, undefined, undefined, 0.76);
  sh.half(0.165, [x - 0.06, 0, c - 0.74], undefined, true);
  k.block(SHEETS.page, 0.36, 0.012, 0.25, [x + 0.44, 0, c - 0.66], 0.2);
  k.model('basket_bamboo', [x + 0.86, 0, c - 0.7], 0.8, undefined, undefined, 0.8);
  gaugeBox(k, x - 0.74, 0, c + 0.2, 1.45);
}
function chopsticks(k: Kit, p: V3, yaw: number) {
  const g = k.at(...p, yaw);
  for (const s of [-1, 1]) k.cyl(0.0022, 0.0036, 0.22, 'bamboo', [-0.11, 0.0036, s * 0.006], g, [0, s * 0.035, -Math.PI / 2], 6);
}
/** Стол оклейки: сзади моток и тряпица; вокруг — оклеенные шары на кольцах. */
function paste(k: Kit, sh: Shells) {
  const [x, , z] = ANCHORS.ball,
    c = z + 0.02,
    top = 0.36;
  k.model('paste_table', [x, 0, c]);
  k.sheet(SHEETS.news, 0.46, 0.42, [x - 0.02, top + 0.001, c + 0.03], [-Math.PI / 2, -0.08, 0]);
  k.model('zabuton', [x - 0.02, 0, 0.76], -0.05);
  folded(k, [x + 0.3, top, c - 0.21], 0.2);
  spool(k, [x - 0.33, top, c - 0.23]);
  const put = (px: number, pz: number, r: number, mark?: number) => {
    sh.straw(r, [px, 0, pz]);
    sh.ball(r, [px, r * 0.13, pz], undefined, { mark, lie: k.j(0.12) });
  };
  put(x - 0.62, c - 0.95, 0.155, 0.1);
  put(x - 0.2, c - 1.12, 0.12, -0.2);
  put(x + 0.12, c - 0.92, 0.1);
  put(x - 0.5, c - 1.45, 0.12);
  put(x - 0.02, c - 1.6, 0.155, 0.3);
}
function folded(k: Kit, p: V3, yaw: number) {
  const g = k.at(...p, yaw);
  for (let i = 0; i < 3; i++)
    k.box(0.13 - i * 0.004, 0.008, 0.09 - i * 0.003, 'clothIndigo', [k.j(0.002), i * 0.0082, k.j(0.002)], g, [0, k.j(0.03), 0], 0.0035);
}
function spool(k: Kit, p: V3) {
  const g = k.at(...p, 0.4);
  k.cyl(0.032, 0.032, 0.006, 'cypress', [0, 0, 0], g);
  k.lathe([[0.012, 0.006], [0.027, 0.012], [0.029, 0.034], [0.027, 0.056], [0.012, 0.062]], 'rope', [0, 0, 0], g);
  k.cyl(0.032, 0.032, 0.006, 'cypress', [0, 0.062, 0], g);
  k.tube([[0.028, 0.03, 0], [0.05, 0.004, 0.02], [0.08, 0.002, 0], [0.1, 0.002, 0.035], [0.07, 0.002, 0.05]], 0.0014, 'rope', g, 16, 4);
}
/** Полка готовых шаров: места y=1.2 ставит аниматор; добавляем верх, дарума и стену по краям. */
function shelf(k: Kit, sh: Shells) {
  const [x, , z] = ANCHORS.shelf;
  k.model('shelf_shells', [x + 0.05, 0, z]);
  daruma(k, [x + 0.02, 1.703, z - 0.66], E + 0.15, 0.095);
  sh.ball(0.075, [x + 0.02, 1.703, z - 0.4], undefined, { mark: E });
  sh.ball(0.062, [x, 1.703, z - 0.24]);
  k.model('half_small', [x + 0.03, 1.703, z + 0.62], 0.3);
  k.sheet(SHEETS.small, 0.34, 0.34, [3.782, 1.62, 0.2], [0, E, 0.012]);
  k.sheet(SHEETS.care, 0.09, 0.36, [3.782, 1.12, 0.24], [0, E, 0]);
  k.sheet(SHEETS.photoBoat, 0.24, 0.171, [3.782, 1.62, 2.5], [0, E, 0]);
  k.model('fan_uchiwa', [3.775, 0.95, 2.52], E);
}
/** Дарума: один глаз закрашен — желание загадано, второй ждёт удачного праздника. */
function daruma(k: Kit, p: V3, yaw: number, r: number) {
  const g = k.at(...p, yaw),
    body: P2[] = [[0, 0], [0.7, 0], [0.98, 0.35], [1.02, 0.8], [0.9, 1.35], [0.6, 1.78], [0.25, 1.93], [0, 1.96]];
  k.lathe(body.map(([a, b]) => [a * r, b * r] as P2), 'lacquerRed', [0, 0, 0], g);
  k.mesh(new THREE.SphereGeometry(r * 0.62, 14, 10).scale(1.05, 0.86, 0.5), 'ceramicWhite', [0, r * 1.18, r * 0.62], [-0.18, 0, 0], g);
  const line = (pts: P2[], w: number, m: 'lacquerBlack' | 'brass') =>
    k.tube(pts.map(([a, b]) => [a * r, b * r, r * Math.sqrt(Math.max(0.3, 1.08 - a * a - Math.pow(b - 0.95, 2) * 0.45))] as V3), r * w, m, g, 10, 5);
  for (const s of [-1, 1]) {
    k.mesh(new THREE.SphereGeometry(r * 0.15, 10, 8).scale(1, 1, 0.35), s < 0 ? 'lacquerBlack' : 'paperWashi', [s * r * 0.25, r * 1.27, r * 0.93], [-0.1, s * 0.2, 0], g);
    line([[s * 0.08, 1.48], [s * 0.28, 1.6], [s * 0.5, 1.48]], 0.05, 'lacquerBlack');
    line([[s * 0.1, 1.0], [s * 0.3, 0.93], [s * 0.48, 1.02]], 0.035, 'lacquerBlack');
  }
  line([[-0.4, 0.62], [0, 0.42], [0.4, 0.62]], 0.03, 'brass');
}
/** Столик писем у границы земляного пола, смотрим с юга: заказ в середине, тушечница и счёты по краям. */
function desk(k: Kit) {
  const [x, top, z] = ANCHORS.letters;
  k.model('desk_low', [x, 0, z]);
  k.sheet(SHEETS.envelope, 0.085, 0.19, [x + 0.125, top + 0.001, z + 0.02], [-Math.PI / 2, -0.32, 0]);
  k.sheet(SHEETS.postcard, 0.14, 0.096, [x - 0.1, top + 0.0012, z - 0.08], [-Math.PI / 2, 0.25, 0]);
  k.sheet(SHEETS.letter, 0.155, 0.215, [x, top + 0.0024, z + 0.03], [-Math.PI / 2, 0.04, 0]);
  k.model('ink_set', [x + 0.27, top, z + 0.05], -0.12);
  k.model('abacus', [x - 0.25, top, z + 0.13], 0.1);
  k.model('teacup', [x - 0.33, top, z - 0.1], 0.4);
  k.block(SHEETS.ledger, 0.13, 0.03, 0.2, [x + 0.27, top, z - 0.13], Math.PI / 2 + 0.08);
  k.model('zabuton', [x, 0, z + 0.56], 0.04);
  // на полу рядом: книги заказов и свёрнутые чертежи в бамбуковом стакане
  let y = 0;
  for (const [h, a] of [[0.045, 0.05], [0.035, -0.06], [0.05, 0.1], [0.03, 0.02]]) {
    k.block(SHEETS.ledger, 0.19, h, 0.26, [x + 0.62, y, z - 0.06], a);
    y += h;
  }
  const cx = x - 0.56,
    cz = z - 0.42;
  k.lathe([[0, 0], [0.1, 0], [0.115, 0.3], [0.105, 0.3], [0.092, 0.01]], 'bamboo', [cx, 0, cz]);
  for (const [dx, dz, l, a] of [[-0.03, 0.02, 0.62, 0.08], [0.03, -0.01, 0.56, -0.1], [0, 0.035, 0.7, 0.03], [0.045, 0.03, 0.5, -0.05]])
    k.cyl(0.02, 0.02, l, 'paperWashi', [cx + dx, 0.012, cz + dz], undefined, [-a * 0.4, 0, a], 10);
}
/** Полосы проклеенной бумаги на верёвке над краем пола. */
function strips(k: Kit) {
  const y = 1.98,
    x = -1.2,
    z0 = 1.3,
    z1 = 2.75;
  k.tube([[x, y + 0.12, z0], [x, y, (z0 + z1) / 2], [x, y + 0.12, z1]], 0.0035, 'rope', undefined, 14, 5);
  for (const z of [z0, z1]) k.tube([[x, y + 0.12, z], [x, 2.35, z], [x, 2.6, z]], 0.0035, 'rope', undefined, 4, 5);
  for (let i = 0; i < 12; i++) {
    const t = (i + 0.7) / 13,
      len = 0.34 + k.rnd() * 0.12,
      tw = k.j(0.35),
      g = cloth(1, 6, 0.07, len, (u, v) => {
        const s = (u - 0.5) * 0.07;
        return [Math.sin(tw * v) * s + Math.sin(v * 3 + i) * 0.012 * v, -v * len, Math.cos(tw * v) * s];
      });
    k.mesh(twoSided(g), i % 4 === 3 ? 'paperWashi' : 'paperKraft', [x, y + 0.12 * Math.pow(2 * t - 1, 2), z0 + (z1 - z0) * t]);
  }
  k.sheet(SLIPS[2], 0.1, 0.038, [x + 0.012, y - 0.03, (z0 + z1) / 2], [0, Math.PI / 2, 0]);
}

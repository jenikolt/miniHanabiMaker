// Комната: столы укладки, оклейки и писем, полка шаров, стеллаж поддонов, стены с чертежами.
import * as THREE from 'three';
import { ANCHORS } from '../../core/layout';
import { PILLAR } from '../../world/room';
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
  k.model('teapot', [3.52, 0.85, -0.08], E + 0.5);
  k.model('clock_wall', [3.79, 1.42, -0.32], E);
  // северный простенок справа от проёма: большой шар, на восточной стене рядом — свиток
  k.model('big_shell', [3.42, 0, -2.5], -0.5);
  k.sheet(SHEETS.scroll, 0.3, 1.02, [3.775, 1.66, -2.62], [0, E, 0]);
  for (const y of [1.145, 2.175]) k.cyl(0.011, 0.011, 0.34, 'cedarDark', [3.768, y, -2.79], undefined, [Math.PI / 2, 0, 0], 8);
  // у левого края проёма: сетка с оклеенными шарами против света
  shellStand(k, sh, -1.02, 0, -2.42, Math.PI / 2 - 0.05, 0.92, 0.42, 0.34, [
    [0.088, 4],
    [0.072, 4],
  ]);
  // северная стена дома: большой чертёж слева от столба, календарь и эскиз — справа (столб их не закрывает из room)
  k.sheet(SHEETS.section, 0.78, 0.78, [-3.12, 1.66, -2.965], [0, 0, -0.008]);
  picture(k, 'poster', 0.4, 0.6, [-2.47, 1.56, -2.964], [0, 0, 0.012]);
  k.sheet(SHEETS.calendar, 0.32, 0.427, [-1.68, 1.52, -2.965], [0, 0, 0.01]);
  k.sheet(SHEETS.ofuda, 0.07, 0.28, [-1.68, 1.98, -2.965], [0, 0, 0]);
  // столб-дайкоку: табличка «огонь запрещён» лицом в комнату и отрывной календарь
  k.sheet(SHEETS.sign, 0.145, 0.58, [PILLAR.x, 1.5, PILLAR.z + PILLAR.half + 0.003], [0, 0, 0]);
  k.model('calendar_pad', [PILLAR.x + PILLAR.half + 0.001, 1.38, PILLAR.z], Math.PI / 2);
  // лампа над столом укладки
  const [lx, ly, lz] = ANCHORS.lamp;
  k.model('lamp_shade', [lx, ly - 0.1, lz], 0.2);
  k.tube(
    [
      [lx, ly + 0.5, lz],
      [lx + 0.006, 2.4, lz],
      [lx, 3.2, lz],
    ],
    0.0045,
    'rubber',
    undefined,
    8,
    5,
  );
  // южный край: рулоны, связки, стеллаж с посудой, плакат (видно при повороте головы)
  k.model('kraft_roll', [-0.62, 0, 2.72], S);
  k.model('paper_bundle', [-1.02, 0, 2.1], 0.35);
  k.model('paper_bundle', [-1.0, 0.212, 2.1], 0.15, undefined, undefined, 0.92);
  k.model('shelf_boxes', [2.55, 0, 2.72], S);
  k.model('half_stack', [1.62, 0, 2.72], 0.2);
  picture(k, 'scroll', 0.44, 0.66, [1.62, 1.42, 2.964], [0, S, -0.012]);
  strips(k);
}
/** Картина из assets/textures на листе бумаги васи (пропорция 2:3). */
function picture(k: Kit, name: 'poster' | 'scroll', w: number, h: number, p: V3, rot: V3) {
  const m = k.ctx.mats.get('paperWashi').clone() as THREE.MeshStandardMaterial;
  m.name = 'picture:' + name;
  m.color.set('#ffffff');
  m.map = k.ctx.assets.texture(name);
  m.normalMap = null;
  k.mesh(new THREE.PlaneGeometry(w, h), m, p, rot, undefined, false);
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
  k.model('half_stack', [x - 0.37, 0, c - 0.68], 0.3);
  k.model('half_stack', [x - 0.66, 0, c - 0.5], 1.4, undefined, undefined, 0.76);
  sh.half(0.165, [x + 0.03, 0, c - 0.76], undefined, true);
  k.block(SHEETS.page, 0.36, 0.012, 0.25, [x + 0.46, 0, c - 0.66], 0.2);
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
  const drips: THREE.Object3D[] = [];
  k.model('paste_table', [x, 0, c]).traverse(o => {
    if (((o as THREE.Mesh).material as THREE.Material | undefined)?.name === 'paste') drips.push(o);
  });
  drips.forEach(o => o.removeFromParent()); // капли клейстера рисуем сами: traces.ts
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
  k.lathe(
    [
      [0.012, 0.006],
      [0.027, 0.012],
      [0.029, 0.034],
      [0.027, 0.056],
      [0.012, 0.062],
    ],
    'rope',
    [0, 0, 0],
    g,
  );
  k.cyl(0.032, 0.032, 0.006, 'cypress', [0, 0.062, 0], g);
  k.tube(
    [
      [0.028, 0.03, 0],
      [0.05, 0.004, 0.02],
      [0.08, 0.002, 0],
      [0.1, 0.002, 0.035],
      [0.07, 0.002, 0.05],
    ],
    0.0014,
    'rope',
    g,
    16,
    4,
  );
}
/** Полка готовых шаров: места y=1.2 ставит аниматор; добавляем верх, дарума и стену по краям. */
function shelf(k: Kit, sh: Shells) {
  const [x, , z] = ANCHORS.shelf;
  k.model('shelf_shells', [x + 0.05, 0, z]);
  // верхняя доска на задних стойках и кронштейнах
  const bx = 3.655,
    top = 1.722;
  k.box(0.25, 0.022, 1.86, 'cedarDark', [bx, 1.7, z], undefined, [0, 0, 0], 0.004);
  for (const s of [-0.62, 0.62])
    k.box(0.022, 0.24, 0.03, 'beam', [bx - 0.07, 1.5, z + s], undefined, [0, 0, 0.62]).position.set(bx + 0.09, 1.49, z + s);
  daruma(k, [bx, top, z - 0.62], E + 0.12, 0.095);
  sh.ball(0.075, [bx, top, z - 0.36], undefined, { mark: E });
  sh.ball(0.062, [bx + 0.02, top, z - 0.2]);
  // верхний ряд: короб с биркой, жестянки, свитки чертежей
  k.box(0.17, 0.12, 0.26, 'cypress', [bx, top, z + 0.12]);
  k.box(0.18, 0.018, 0.27, 'cypress', [bx, top + 0.12, z + 0.12]);
  k.sheet(SLIPS[4], 0.12, 0.045, [bx - 0.0865, top + 0.06, z + 0.12], [0, E, 0]);
  for (const [dz, r, h] of [
    [0.36, 0.045, 0.1],
    [0.46, 0.04, 0.13],
  ]) {
    k.cyl(r, r, h, 'tin', [bx, top, z + dz], undefined, [0, 0, 0], 16);
    k.cyl(r + 0.002, r + 0.002, 0.02, 'tin', [bx, top + h, z + dz], undefined, [0, 0, 0], 16);
  }
  for (const [dy, dx] of [
    [0.018, -0.02],
    [0.018, 0.02],
    [0.05, 0],
  ])
    k.cyl(0.018, 0.018, 0.34, 'paperWashi', [bx + dx, top + dy, z + 0.55], undefined, [Math.PI / 2, 0, 0], 10);
  k.sheet(SHEETS.small, 0.3, 0.3, [3.782, 1.62, 0.04], [0, E, 0.012]);
  k.sheet(SHEETS.care, 0.09, 0.36, [3.76, 1.5, 0.3], [0, E, 0]);
  k.sheet(SHEETS.photoBoat, 0.24, 0.171, [3.782, 1.62, 2.67], [0, E, 0]);
  k.model('fan_uchiwa', [3.775, 0.95, 2.66], E);
}
/** Дарума: один глаз закрашен — желание загадано, второй ждёт удачного праздника. */
function daruma(k: Kit, p: V3, yaw: number, r: number) {
  const g = k.at(...p, yaw),
    body: P2[] = [
      [0, 0],
      [0.62, 0],
      [0.86, 0.14],
      [1, 0.5],
      [1.02, 0.86],
      [0.93, 1.3],
      [0.72, 1.66],
      [0.4, 1.88],
      [0, 1.95],
    ];
  const curve = new THREE.SplineCurve(body.map(([a, b]) => new THREE.Vector2(a * r, b * r))).getPoints(22);
  k.lathe(
    curve.map(q => [Math.max(0, q.x), q.y] as P2),
    'lacquerRed',
    [0, 0, 0],
    g,
    [0, 0, 0],
    24,
  );
  // лицо — изогнутый лоскут по телу вращения
  const face = new THREE.PlaneGeometry(1, 1, 12, 12),
    q = face.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const a = q.getX(i) * 1.7,
      y = (1.0 + q.getY(i) * 1.82) * r,
      j = curve.findIndex(c => c.y >= y && c.x < 1.1 * r),
      rr = (j < 0 ? 0.3 * r : curve[j].x) + 0.0022;
    q.setXYZ(i, Math.sin(a) * rr, y, Math.cos(a) * rr);
  }
  face.computeVertexNormals();
  k.paper.map(face, SHEETS.daruma);
  k.mesh(face, k.paper.material(SHEETS.daruma), [0, 0, 0], [0, 0, 0], g, false);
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
  for (const [h, a] of [
    [0.045, 0.05],
    [0.035, -0.06],
    [0.05, 0.1],
    [0.03, 0.02],
  ]) {
    k.block(SHEETS.ledger, 0.19, h, 0.26, [x + 0.62, y, z - 0.06], a);
    y += h;
  }
  const cx = x - 0.56,
    cz = z - 0.42;
  k.lathe(
    [
      [0, 0],
      [0.1, 0],
      [0.115, 0.3],
      [0.105, 0.3],
      [0.092, 0.01],
    ],
    'bamboo',
    [cx, 0, cz],
  );
  for (const [dx, dz, l, a] of [
    [-0.03, 0.02, 0.62, 0.08],
    [0.03, -0.01, 0.56, -0.1],
    [0, 0.035, 0.7, 0.03],
    [0.045, 0.03, 0.5, -0.05],
  ])
    k.cyl(0.02, 0.02, l, 'paperWashi', [cx + dx, 0.012, cz + dz], undefined, [-a * 0.4, 0, a], 10);
}
/** Полосы проклеенной бумаги на верёвке над краем пола. */
function strips(k: Kit) {
  const y = 1.98,
    x = -1.2,
    z0 = 1.3,
    z1 = 2.75;
  k.tube(
    [
      [x, y + 0.12, z0],
      [x, y, (z0 + z1) / 2],
      [x, y + 0.12, z1],
    ],
    0.0035,
    'rope',
    undefined,
    14,
    5,
  );
  for (const z of [z0, z1])
    k.tube(
      [
        [x, y + 0.12, z],
        [x, 2.35, z],
        [x, 2.6, z],
      ],
      0.0035,
      'rope',
      undefined,
      4,
      5,
    );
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

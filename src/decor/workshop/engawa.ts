// Веранда и двор: сушка на солнце, чай и арбуз, ипомея у столба, бельё, гэта на камне, полотнище мастерской.
import * as THREE from 'three';
import { bake } from '../../core/bake';
import { ENGAWA, Y } from '../../core/layout';
import { cloth, thrift, twoSided, type Kit, type P2, type V3 } from './kit';
import { SHEETS } from './papers';
import { trestle, tray } from './racks';
import type { Shells, StarField } from './shells';

/** Веранда. Середина (x 0…1.95) — поддоны аниматора и кот, наши вещи только по краям. */
export function engawa(k: Kit, sh: Shells) {
  // фурин под навесом, правее раскрытия в небе; язычок качает ветер
  const chime = k.model('wind_chime', [2.62, 2.2, -4.2], 0.4),
    tail = chime.getObjectByName('tail');
  if (tail) {
    thrift(k, [tail], true);
    const sway = k.at(...(tail.getWorldPosition(new THREE.Vector3()).toArray() as V3), 0.4);
    tail.position.set(0, 0, 0);
    sway.add(tail);
    bake(sway);
    sway.userData.dynamic = true;
    chime.userData.tail = sway;
  }
  k.model('zabuton', [2.62, 0, -3.55], 0.12);
  k.model('tray_tea', [3.2, 0, -3.72], -0.3);
  k.model('watermelon', [2.72, 0, -4.02], 0.25);
  k.model('fan_uchiwa', [2.62, 0.088, -3.45], 0).rotation.set(-Math.PI / 2 + 0.03, 0, 0.6);
  k.model('mosquito_coil', [3.5, 0, -4.08], -0.5);
  k.model('bonsai', [3.52, 0, -3.3], -0.6);
  k.model('kago_shells', [-0.98, 0, -3.36], 0.6, undefined, undefined, 0.9);
  sh.ball(0.085, [-0.62, 0, -3.28], undefined, { lie: 1.1, mark: 0.3 });
  k.model('paper_bundle', [-1.0, 0, -3.95], 1.3, undefined, undefined, 0.8);
  return chime.userData.tail as THREE.Group | undefined;
}
export function yard(k: Kit) {
  const y = Y.yard;
  k.model('step_stone', [-0.45, y, -4.72], 0.1, undefined, undefined, 1.05);
  k.model('geta', [-0.42, y + 0.2, -4.68], 0.15);
  ipomoea(k, [ENGAWA.x0 - 0.42, y, ENGAWA.z0 - 0.35]);
  nobori(k, 6.1, y, -7.6);
  k.model('extinguish_barrel', [4.35, y, -4.9], -0.5);
}
/** Дневное хозяйство двора: к вечеру поддоны, корзину и бельё уносят, вид на реку чист. */
export function dayYard(k: Kit, stars: StarField) {
  const y = Y.yard,
    spare = k.at(1.95, y, -7.0, 0.5);
  trestle(k, stars, 3.1, y, -6.5, 0.16, ['red', 'gold', 'silver']);
  trestle(k, stars, -2.7, y, -6.2, -0.22, ['green', 'violet']);
  for (let i = 0; i < 4; i++) tray(k, k.at(k.j(0.01), i * 0.043, k.j(0.01), k.j(0.04), spare), 0.62, 0.42, 0.038, 'cypress', 'cedar');
  k.model('basket_bamboo', [-1.6, y, -5.6], 0.5);
  laundry(k, [-4.9, y, -7.7], [-2.9, y, -8.2]);
}
/** Полотнище мастерской на бамбуковом шесте у дороги. */
function nobori(k: Kit, x: number, y: number, z: number) {
  const w = 0.62,
    h = 1.5,
    g = cloth(6, 10, 1, 1, (u, v) => [u * w, -v * h, Math.sin(u * 4 + v * 2.2) * 0.05 * u]),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  k.paper.map(g, SHEETS.seal);
  k.cyl(0.03, 0.02, 4.1, 'bamboo', [x, y, z], undefined, [0, 0, 0], 8);
  k.mesh(g, k.paper.material(SHEETS.seal), [x + 0.02, y + 3.98, z], [0, -0.25, 0]);
  k.cyl(0.012, 0.012, 0.66, 'bamboo', [x, y + 3.99, z], undefined, [0, -0.25, -Math.PI / 2], 6);
}
/** Бельё на шесте: простыня, полотенца-тэнугуи. */
function laundry(k: Kit, a: V3, b: V3) {
  const h = 1.75,
    d = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]),
    len = d.length(),
    g = k.at((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2, Math.atan2(-d.z, d.x));
  for (const s of [-1, 1]) {
    k.cyl(0.028, 0.024, h + 0.12, 'bamboo', [(s * len) / 2, 0, 0], g, [0, 0, 0], 8);
    k.box(0.02, 0.1, 0.06, 'bamboo', [(s * len) / 2, h - 0.03, 0.03], g);
  }
  k.cyl(0.018, 0.016, len + 0.4, 'bambooGreen', [-len / 2 - 0.2, h + 0.03, 0.035], g, [0, 0, -Math.PI / 2], 8);
  const hang = (x: number, w: number, hh: number, m: 'clothWhite' | 'clothIndigo' | 'clothGrey', seed: number) => {
    const c = cloth(8, 8, w, hh, (u, v) => [
      (u - 0.5) * w * (1 - 0.03 * v),
      -v * hh,
      Math.sin(u * 7 + seed) * 0.022 * (0.4 + v) + Math.sin(v * 3 + seed) * 0.05 * v,
    ]);
    k.mesh(twoSided(c), m, [x, h + 0.045, 0.056], [0, 0, 0], g);
  };
  hang(-0.66, 0.62, 0.95, 'clothWhite', 1);
  hang(-0.1, 0.34, 0.8, 'clothGrey', 2.4);
  hang(0.28, 0.34, 0.86, 'clothIndigo', 4);
  hang(0.7, 0.36, 0.7, 'clothIndigo', 5.2);
}
/** Ипомея (асагао) в кадке: бамбуковые колья с кольцами, вьющиеся стебли, листья сердечком и раструбы цветов. */
function ipomoea(k: Kit, p: V3) {
  const g = k.at(...p, 0.3),
    H = 1.15,
    R = 0.14;
  k.lathe([[0, 0], [0.13, 0], [0.17, 0.2], [0.185, 0.21], [0.185, 0.235], [0.155, 0.235], [0.15, 0.2], [0, 0.2]], 'ceramicBrown', [0, 0, 0], g);
  k.cyl(0.148, 0.148, 0.004, 'earthFloor', [0, 0.2, 0], g);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.283 + 0.4;
    k.cyl(0.006, 0.005, H, 'bamboo', [Math.cos(a) * R, 0.19, Math.sin(a) * R], g, [0, 0, 0], 6);
  }
  for (const y of [0.5, 0.82, 1.14]) k.ring(R + 0.004, 0.004, 'bamboo', [0, y, 0], g);
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0);
  leaf.bezierCurveTo(-0.028, -0.02, -0.055, 0, -0.042, 0.035);
  leaf.bezierCurveTo(-0.034, 0.055, -0.012, 0.06, 0, 0.09);
  leaf.bezierCurveTo(0.012, 0.06, 0.034, 0.055, 0.042, 0.035);
  leaf.bezierCurveTo(0.055, 0, 0.028, -0.02, 0, 0);
  const lg = new THREE.ShapeGeometry(leaf, 3),
    lp = lg.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setZ(i, -Math.abs(lp.getX(i)) * 0.35 - lp.getY(i) * lp.getY(i) * 2);
  lg.computeVertexNormals();
  const leaf2 = twoSided(lg),
    bell: P2[] = [[0.003, 0], [0.006, 0.02], [0.013, 0.036], [0.034, 0.045], [0.033, 0.0465], [0.011, 0.039], [0, 0.03]];
  for (let s = 0; s < 3; s++) {
    const pts: V3[] = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26,
        a = s * 2.1 + t * 7.5;
      pts.push([Math.cos(a) * (R + 0.012), 0.2 + t * (H - 0.03) * (1 - s * 0.08), Math.sin(a) * (R + 0.012)]);
    }
    k.tube(pts, 0.0028, 'bambooGreen', g, 60, 4);
    for (let i = 2; i < 26; i++) {
      const q = pts[i],
        a = Math.atan2(q[2], q[0]) + k.j(0.5),
        n = k.at(q[0], q[1], q[2], -a + Math.PI / 2, g);
      if (i % 6 === 3 && s < 2) k.lathe(bell, s ? 'yukataC' : 'ceramicBlue', [0, 0.004, 0.02], n, [1.15 + k.j(0.2), 0, k.j(0.2)], 12);
      else
        k.mesh(leaf2, k.rnd() < 0.6 ? 'leaf' : 'leafDark', [0, 0, 0.004], [-1.9 + k.j(0.35), 0, k.j(0.5)], n).scale.setScalar(0.8 + k.rnd() * 0.5);
    }
  }
}

// Убранство моста. Поза bridge: камера (126.5, 6.4, −96) смотрит на северо-запад поверх западных перил; верх кадра — чистое небо,
// фонари держим не выше глаз: линия огоньков уходит вдоль перил и повторяется в воде.
import * as THREE from 'three';
import { BRIDGE } from '../../core/layout';
import { bridgeY } from '../../world/ground';
import { tint, type Kit, type M, type V3 } from './kit';
import type { Lanterns, Look } from './lanterns';
import { cloth, geta, tub } from './shapes';

/** Раскрытый зонт-вагаса: бамбуковые спицы, промасленная бумага. Ручка вдоль −Y. */
function wagasa(k: Kit, p: V3, r: V3, col: number, ring: number) {
  const n = k.at(...p),
    was = k.root;
  n.rotation.set(...r);
  k.root = n;
  const seg = 28,
    R = 0.62,
    prof = [0.02, 0.5, 0.82, 1].map(q => new THREE.Vector2(q * R, 0.24 * (1 - q ** 1.35))),
    g = new THREE.LatheGeometry(prof, seg),
    c = new THREE.Color(col),
    w = new THREE.Color(ring),
    a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length / 3; i++) {
    const m = i % 4 === 1 || i % 4 === 2 ? w : c,
      q = Math.floor(i / 4) % 2 ? 0.88 : 1;
    a.set([m.r * q, m.g * q, m.b * q], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  k.mesh(g, k.mats.paint(k.glow));
  for (let i = 0; i < 14; i++) {
    const t = (i / 14) * 6.28;
    k.rod('bamboo', [Math.cos(t) * R * 0.99, 0.002, Math.sin(t) * R * 0.99], [0, 0.225, 0], 0.004, 0.004, 3);
    k.rod('bamboo', [Math.cos(t) * R * 0.5, 0.14, Math.sin(t) * R * 0.5], [0, -0.02, 0], 0.003, 0.003, 3);
  }
  k.rod('bamboo', [0, 0.27, 0], [0, -0.62, 0], 0.011, 0.011, 8);
  k.mesh(tint(new THREE.CylinderGeometry(0.016, 0.03, 0.05, 10), 0x1c1614), k.mats.paint(k.glow), [0, 0.25, 0]);
  k.root = was;
}
export function createBridge(k: Kit, sign: M, lan: Lanterns) {
  const E = BRIDGE.w / 2 - 0.14,
    X = BRIDGE.x,
    step = 6.5,
    z0 = -18.6;
  // бумажные фонари-андоны на столбиках перил, ниже глаз; между ними низкая нитка мелких
  for (let i = 0; i < 38; i++) {
    const z = z0 - i * step,
      near = Math.abs(z + 96) < 24;
    if (z < BRIDGE.z0 + 5) break;
    for (const e of [-1, 1]) {
      const x = X + e * E,
        y = bridgeY(z) + 1.08;
      k.box('cedarDark', 0.17, 0.03, 0.17, [x, y, z]);
      for (const a of [-1, 1]) k.box('cedarDark', 0.02, 0.36, 0.02, [x + a * 0.075, y + 0.03, z + 0.075]), k.box('cedarDark', 0.02, 0.36, 0.02, [x + a * 0.075, y + 0.03, z - 0.075]);
      k.mesh(new THREE.BoxGeometry(0.13, 0.32, 0.13).translate(0, 0.16, 0), 'glowLantern', [x, y + 0.045, z]);
      k.box('cedarDark', 0.2, 0.025, 0.2, [x, y + 0.385, z]);
      const zb = z - step;
      if (zb > BRIDGE.z0 + 5 && (near || i % 2 === 0))
        lan.garland(k, [x - e * 0.02, y + 0.12, z], [x - e * 0.02, bridgeY(zb) + 1.2, zb], 0.3, near ? 0.72 : 1.3, [1, 0, 1, 2] as Look[], { s: 0.55, fine: near, skip: 0.5 });
    }
  }
  // зонт отдыхает на перилах слева, под ним — гэта
  const w: V3 = [X - E + 0.12, bridgeY(-95.4) + 1.42, -95.4];
  wagasa(k, w, [0.35, 0.5, -0.95], 0xb12a20, 0xf1e4c6);
  k.in(X - E + 0.75, bridgeY(-103.2), -103.2, 0.3, () => {
    geta(k, [0, 0, 0], 0.2, 0xb8281e);
  });
  // чья-то удочка с ведром: тонкая дуга над рекой
  const rz = -109.5,
    ry = bridgeY(rz);
  tub(k, [X - E + 0.55, ry, rz + 0.5], 0.19, 0.3, 'glass', 0.8);
  k.tube('bamboo', [[X - E + 0.75, ry + 0.35, rz + 0.3], [X - E - 0.1, ry + 1.12, rz], [X - E - 1.6, ry + 2.25, rz - 0.5], [X - E - 2.9, ry + 2.75, rz - 0.9]], 0.011, 18, 5);
  k.rod('rubber', [X - E - 2.9, ry + 2.75, rz - 0.9], [X - E - 3.05, -3.95, rz - 0.95], 0.004, 0.004, 3);
  k.paint(new THREE.SphereGeometry(0.05, 8, 6), 0xd8382a, [X - E - 3.05, -3.95, rz - 0.95]);
  // флаги праздника на восточной стороне и вдали
  for (const [z, i, e] of [
    [-118, 0, -1],
    [-132, 1, 1],
    [-84, 2, 1],
    [-70, 0, -1],
    [-52, 4, 1],
    [-30, 0, -1],
  ]) {
    const y = bridgeY(z),
      x = X + e * (E - 0.12);
    k.rod('bamboo', [x, y, z], [x, y + 3.1, z], 0.022, 0.015, 6);
    k.in(x, y, z, 0.9, () => {
      cloth(k, sign, 'n' + i, 0.44, 1.8, [0.25, 2.05, 0.01], [0, 0, 0], 0.05);
      cloth(k, sign, 'n' + i, 0.44, 1.8, [0.25, 2.05, 0], [0, Math.PI, 0], -0.05);
    });
  }
}

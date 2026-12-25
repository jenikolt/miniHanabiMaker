// Деревья и кусты массой: объёмные кроны из помятых шаров, по одному InstancedMesh на вид. Крупные планы ставит декоратор моделями.
import * as THREE from 'three';
import type { Ctx, MatName } from '../core/types';
import { groundY, noise, seeded } from './ground';

/** Помятый шар с тенью снизу цветом вершин. */
function blob(r: number, x: number, y: number, z: number, det: number, seed: number, flat = 1) {
  const g = new THREE.IcosahedronGeometry(1, det).toNonIndexed(),
    p = g.attributes.position,
    col = new Float32Array(p.count * 3),
    uv = new Float32Array(p.count * 2),
    nor = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i),
      b = p.getY(i),
      c = p.getZ(i),
      k = 1 + 0.2 * noise(a * 2.1 + seed, b * 2.1 + c * 1.7) + 0.14 * noise(a * 5 + seed, c * 5 - b * 4);
    p.setXYZ(i, x + a * r * k, y + b * r * k * flat, z + c * r * k);
    const s = 0.55 + 0.45 * Math.max(0, Math.min(1, b * 0.6 + 0.55)) + 0.12 * noise(a * 7, c * 7 + b * 5);
    col.set([s, s, s * 0.95], i * 3);
    uv.set([(Math.atan2(c, a) / Math.PI) * r * 2, b * r], i * 2);
    const l = Math.hypot(a, b / flat, c);
    nor.set([a / l, b / flat / l, c / l], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}
function merge(list: THREE.BufferGeometry[]) {
  const n = list.reduce((s, g) => s + g.attributes.position.count, 0),
    out = new THREE.BufferGeometry();
  for (const [k, size] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
    ['color', 3],
  ] as [string, number][]) {
    const a = new Float32Array(n * size);
    let o = 0;
    for (const g of list) {
      a.set(g.attributes[k].array as Float32Array, o);
      o += g.attributes[k].count * size;
    }
    out.setAttribute(k, new THREE.BufferAttribute(a, size));
  }
  return out;
}
function trunk(h: number, r: number, bend = 0) {
  const g = new THREE.CylinderGeometry(r * 0.55, r, h, 6, 3, true).toNonIndexed(),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h + 0.5;
    p.setXYZ(i, p.getX(i) + bend * t * t + 0.12 * bend * Math.sin(t * 9), p.getY(i) + h / 2, p.getZ(i));
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  return g;
}
type Kind = 'round' | 'pine' | 'cedar';
/** Кроны: лиственное 6–7 м, сосна с подушками-ярусами, криптомерия-свеча для храма и холмов. */
function shape(kind: Kind, det: number) {
  const r = seeded(kind.length * 77),
    c: THREE.BufferGeometry[] = [];
  if (kind === 'round') {
    c.push(blob(1.9, 0, 4.6, 0, det, 1, 0.85));
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + r() * 0.5;
      c.push(blob(1.15 + r() * 0.5, Math.cos(a) * 1.75, 3.6 + r() * 1.7, Math.sin(a) * 1.75, det, i * 7, 0.8));
    }
    return { crown: merge(c), wood: trunk(3.6, 0.24, 0.2) };
  }
  if (kind === 'pine') {
    const pads: [number, number, number, number][] = [
      [1.5, 2.6, 0.3, 1.25],
      [-1.0, 3.2, 0.7, 1.2],
      [0.9, 3.9, -0.8, 1.15],
      [-0.3, 4.6, 0.3, 1.2],
      [1.0, 5.4, 0.3, 1.0],
      [0.45, 6.0, -0.2, 0.75],
    ];
    pads.forEach(([x, y, z, q], i) => c.push(blob(q, x, y, z, det, i * 5, 0.42)));
    return { crown: merge(c), wood: trunk(5.8, 0.26, 0.75) };
  }
  for (let i = 0; i < 5; i++) c.push(blob(1.9 - i * 0.34, 0.1 * (i % 2), 2.3 + i * 1.9, 0, det, i * 3, 1.05));
  return { crown: merge(c), wood: trunk(3, 0.28) };
}
const LEAF: Record<Kind, MatName> = { round: 'moss', pine: 'moss', cedar: 'moss' };
/** Крона — матовый материал листвы с цветом вершин; карточки листьев издалека не нужны. */
function crownMat(ctx: Ctx, kind: Kind) {
  const m = ctx.mats.get(LEAF[kind]).clone();
  m.name = 'крона';
  m.vertexColors = true;
  return m;
}
const mats = new WeakMap<Ctx, THREE.Material>();
export function treeSet(
  ctx: Ctx,
  root: THREE.Object3D,
  kind: Kind,
  list: [x: number, z: number, s: number, yaw: number][],
  seed: number,
  o: { det?: number; shadow?: boolean; y?: number } = {},
) {
  if (!list.length) return;
  const { crown, wood } = shape(kind, o.det ?? 2);
  let m = mats.get(ctx);
  if (!m) mats.set(ctx, (m = crownMat(ctx, kind)));
  const r = seeded(seed),
    tone: THREE.Color[] = [],
    hue = { round: [0.8, 1, 0.62], pine: [0.62, 0.82, 0.62], cedar: [0.5, 0.68, 0.52] }[kind];
  list.forEach(() => {
    const q = 0.75 + r() * 0.4;
    tone.push(new THREE.Color(hue[0] * q * (0.9 + r() * 0.25), hue[1] * q, hue[2] * q));
  });
  for (const [g, mat] of [
    [crown, m],
    [wood, ctx.mats.get('bark')],
  ] as [THREE.BufferGeometry, THREE.Material][]) {
    const im = new THREE.InstancedMesh(g, mat, list.length),
      d = new THREE.Object3D();
    list.forEach(([x, z, s, a], i) => {
      d.position.set(x, groundY(x, z) - 0.1 + (o.y ?? 0), z);
      d.rotation.set(0, a, 0);
      d.scale.set(s * (0.92 + 0.16 * noise(i, 3)), s, s);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
      if (mat === m) im.setColorAt(i, tone[i]);
    });
    im.castShadow = !!o.shadow;
    im.receiveShadow = false;
    im.name = 'деревья:' + kind;
    im.computeBoundingSphere();
    root.add(im);
  }
}
/** Кусты и живая изгородь: [x, z, радиус]. */
export function bushes(ctx: Ctx, root: THREE.Object3D, list: [number, number, number][], seed: number, det = 2) {
  if (!list.length) return;
  let m = mats.get(ctx);
  if (!m) mats.set(ctx, (m = crownMat(ctx, 'round')));
  const g = merge([blob(0.8, 0, 0.72, 0, det, 3, 1.05), blob(0.55, 0.45, 0.5, 0.2, det, 8, 1), blob(0.55, -0.4, 0.55, -0.2, det, 14, 1)]),
    im = new THREE.InstancedMesh(g, m, list.length),
    d = new THREE.Object3D(),
    r = seeded(seed),
    c = new THREE.Color();
  list.forEach(([x, z, s], i) => {
    d.position.set(x, groundY(x, z) - 0.12, z);
    d.rotation.set(0, r() * 6.28, 0);
    d.scale.set(s, s * (0.95 + r() * 0.35), s);
    d.updateMatrix();
    im.setMatrixAt(i, d.matrix);
    const q = 0.6 + r() * 0.4;
    im.setColorAt(i, c.setRGB(0.75 * q, 0.95 * q, 0.6 * q));
  });
  im.receiveShadow = true;
  im.name = 'кусты';
  im.computeBoundingSphere();
  root.add(im);
}

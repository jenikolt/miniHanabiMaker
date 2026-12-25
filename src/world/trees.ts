// Деревья и кусты массой: объёмные кроны из помятых шаров, по одному InstancedMesh на вид. Крупные планы ставит декоратор моделями.
import * as THREE from 'three';
import type { Ctx, MatName } from '../core/types';
import { groundY, noise, seeded } from './ground';

/** Ком листвы: тёмное помятое ядро и рой мелких граней-листьев вокруг; нормали от середины — мягкий объём. */
function blob(r: number, x: number, y: number, z: number, lod: Lod, seed: number, flat = 1) {
  const g = new THREE.IcosahedronGeometry(1, lod === 1 || r < 1.2 ? 0 : 1),
    src = g.attributes.position,
    shards = [0, 56, 170][lod],
    rnd = seeded(seed * 131 + 7),
    n = src.count + shards * 3,
    pos = new Float32Array(n * 3),
    col = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    nor = new Float32Array(n * 3),
    core = lod ? 0.84 : 1.0,
    put = (i: number, a: number, b: number, c: number, na: number, nb: number, nc: number, tone: number) => {
      pos.set([x + a * r, y + b * r * flat, z + c * r], i * 3);
      const l = Math.hypot(na, nb / flat, nc) || 1;
      nor.set([na / l, nb / flat / l, nc / l], i * 3);
      const s = tone * (0.5 + 0.5 * Math.max(0, Math.min(1, nb * 0.6 + 0.55)));
      col.set([s, s, s * 0.94], i * 3);
      uv.set([a * r + seed, b * r + c * r * 0.7], i * 2);
    };
  for (let i = 0; i < src.count; i++) {
    const a = src.getX(i),
      b = src.getY(i),
      c = src.getZ(i),
      k = core * (1 + 0.2 * noise(a * 2.1 + seed, b * 2.1 + c * 1.7) + 0.16 * noise(a * 5 + seed, c * 5 - b * 4));
    put(i, a * k, b * k, c * k, a, b, c, lod ? 0.62 : 0.95 + 0.25 * noise(a * 7 + seed, c * 7 + b * 5));
  }
  for (let i = 0; i < shards; i++) {
    const u = rnd() * 2 - 0.85,
      f = rnd() * Math.PI * 2,
      h = Math.max(-1, Math.min(1, u)),
      q = Math.sqrt(1 - h * h),
      d = new THREE.Vector3(q * Math.cos(f), h, q * Math.sin(f)),
      k = 0.82 + 0.34 * rnd() + 0.14 * noise(d.x * 2.3 + seed, d.z * 2.3 + d.y),
      // касательные оси с наклоном: листва топорщится
      t = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(d).normalize(),
      w = d
        .clone()
        .cross(t)
        .addScaledVector(d, (rnd() - 0.5) * 1.5)
        .normalize(),
      e = (lod === 2 ? 0.17 : 0.28) * (0.7 + 0.7 * rnd()),
      tone = 0.75 + 0.5 * rnd();
    for (let j = 0; j < 3; j++) {
      const g3 = (j * Math.PI * 2) / 3,
        cc = Math.cos(g3) * e,
        ss = Math.sin(g3) * e * 0.75;
      put(
        src.count + i * 3 + j,
        d.x * k + t.x * cc + w.x * ss,
        d.y * k + t.y * cc + w.y * ss,
        d.z * k + t.z * cc + w.z * ss,
        d.x,
        d.y,
        d.z,
        tone * (j ? 0.9 : 1.12),
      );
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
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
/** 0 — лес на горизонте, 1 — город, 2 — у камеры. */
type Lod = 0 | 1 | 2;
/** Кроны: лиственное 6–7 м, сосна с подушками-ярусами, криптомерия-свеча для храма и холмов. */
function shape(kind: Kind, det: Lod) {
  const r = seeded(kind.length * 77),
    c: THREE.BufferGeometry[] = [];
  if (kind === 'round') {
    if (!det) return { crown: blob(2.6, 0, 3.4, 0, 0, 1, 1.05), wood: null };
    c.push(blob(1.9, 0, 4.6, 0, det, 1, 0.85));
    const n = det === 2 ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const a = (i * 6.28) / n + r() * 0.5;
      c.push(blob(1.2 + r() * 0.5, Math.cos(a) * 1.75, 3.5 + r() * 1.8, Math.sin(a) * 1.75, det, i * 7 + 2, 0.8));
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
  if (!det) return { crown: merge([blob(1.75, 0, 3, 0, 0, 1, 1.5), blob(1.1, 0.1, 6, 0, 0, 4, 2)]), wood: null };
  [1.75, 1.55, 1.2, 0.82, 0.42].forEach((q, i) => c.push(blob(q, 0.1 * (i % 2), [2.2, 3.7, 5.2, 6.6, 7.7][i], 0, det, i * 3 + 1, 1.05)));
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
  o: { det?: Lod; shadow?: boolean; y?: number } = {},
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
  ] as [THREE.BufferGeometry | null, THREE.Material][]) {
    if (!g) continue;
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
export function bushes(ctx: Ctx, root: THREE.Object3D, list: [number, number, number][], seed: number, det: Lod = 2) {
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

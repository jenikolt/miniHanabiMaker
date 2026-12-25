// Меньше вызовов отрисовки: части модели сливаются в одну сетку на подвижный узел, цвет материалов уходит в вершины.
import * as THREE from 'three';
import type { Ctx, MatName } from '../core/types';
import { own } from './kit';
/** Геометрия без индекса с позицией, нормалью, uv и цветом, в системе m. */
function flat(src: THREE.BufferGeometry, m: THREE.Matrix4, c: THREE.Color) {
  const g = src.index ? src.toNonIndexed() : src,
    n = g.attributes.position.count,
    out = new THREE.BufferGeometry(),
    col = new Float32Array(n * 3);
  for (const [k, s] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
  ] as [string, number][]) {
    const a = g.attributes[k],
      f = new Float32Array(n * s);
    if (a) for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) f[i * s + j] = a.getComponent(i, j);
    out.setAttribute(k, new THREE.BufferAttribute(f, s));
  }
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out.applyMatrix4(m);
}
export function joinTinted(l: THREE.BufferGeometry[]) {
  const n = l.reduce((s, g) => s + g.attributes.position.count, 0),
    o = new THREE.BufferGeometry();
  for (const [k, s] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
    ['color', 3],
  ] as [string, number][]) {
    const f = new Float32Array(n * s);
    let at = 0;
    for (const g of l) {
      f.set(g.attributes[k].array as Float32Array, at);
      at += g.attributes[k].count * s;
    }
    o.setAttribute(k, new THREE.BufferAttribute(f, s));
  }
  return o;
}
const bases = new Map<string, THREE.MeshStandardMaterial>();
/** Общий материал с цветом в вершинах: рисунок и фактура — от base. */
export function tinted(ctx: Ctx, base: MatName) {
  let m = bases.get(base);
  if (!m) {
    m = own(ctx, base, { vertexColors: true });
    m.color.set(0xffffff);
    bases.set(base, m);
  }
  return m;
}
/** Слить сетки root: по одной на каждый узел из joints (и на сам root). keep — материалы, которые остаются отдельными. */
export function slim(
  ctx: Ctx,
  root: THREE.Object3D,
  base: MatName,
  o: { joints?: string[]; keep?: RegExp; cast?: boolean; bases?: Record<string, MatName> } = {},
) {
  root.updateMatrixWorld(true);
  const js = new Set<THREE.Object3D>([root]);
  for (const n of o.joints ?? []) {
    const j = root.getObjectByName(n);
    if (j) js.add(j);
  }
  const bins = new Map<THREE.Object3D, Map<string, { mat: THREE.Material; geo: THREE.BufferGeometry[] }>>(),
    dead: THREE.Mesh[] = [];
  root.traverse(q => {
    const m = q as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return;
    let j: THREE.Object3D = m;
    while (!js.has(j)) j = j.parent!;
    const mat = m.material as THREE.MeshStandardMaterial,
      own_ = o.keep?.test(mat.name),
      key = own_ ? mat.name : '',
      to = j.matrixWorld.clone().invert().multiply(m.matrixWorld),
      set = bins.get(j) ?? new Map<string, { mat: THREE.Material; geo: THREE.BufferGeometry[] }>();
    bins.set(j, set);
    const b = set.get(key) ?? { mat: own_ ? mat : tinted(ctx, o.bases?.[j.name] ?? base), geo: [] };
    set.set(key, b);
    b.geo.push(flat(m.geometry, to, own_ ? WHITE : mat.color));
    dead.push(m);
  });
  // сетка может сама быть узлом: дети переезжают в группу с тем же именем и положением
  for (const m of dead) {
    if (!js.has(m) && !m.children.length) {
      m.removeFromParent();
      continue;
    }
    const g = new THREE.Group();
    g.name = m.name;
    g.position.copy(m.position);
    g.quaternion.copy(m.quaternion);
    g.scale.copy(m.scale);
    const list = bins.get(m);
    if (list) {
      bins.delete(m);
      bins.set(g, list);
    }
    for (const c of [...m.children]) g.add(c);
    if (m === root) continue;
    m.parent!.add(g);
    m.removeFromParent();
  }
  for (const [j, set] of bins)
    for (const { mat, geo } of set.values()) {
      const m = new THREE.Mesh(joinTinted(geo), mat);
      m.castShadow = !!o.cast;
      m.receiveShadow = true;
      j.add(m);
    }
  return root;
}
const WHITE = new THREE.Color(1, 1, 1);
/** Геометрия всей модели одним куском с цветом в вершинах (для InstancedMesh). */
export function solid(ctx: Ctx, root: THREE.Object3D, base: MatName) {
  const g = new THREE.Group();
  g.add(root);
  slim(ctx, g, base);
  return (g.children.find(c => (c as THREE.Mesh).isMesh) as THREE.Mesh).geometry;
}

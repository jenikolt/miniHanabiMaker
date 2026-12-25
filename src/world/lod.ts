// Дальние копии областей: вся неподвижная геометрия области одной сеткой с цветом и шероховатостью в вершинах.
// Копия собирается после склейки ядра, при первом событии pose, и подменяет подробную область там, где до неё десятки метров.
import * as THREE from 'three';
import { bake } from '../core/bake';
import type { AreaId, PoseId } from '../core/layout';
import type { Ctx, Part } from '../core/types';

const HOME: PoseId[] = ['title', 'room', 'pan', 'engawa', 'bench', 'paste', 'shelf', 'desk', 'window'];
/** Позы, где область стоит подробной. Во всех прочих видна её дальняя копия. */
const FULL: Partial<Record<AreaId, PoseId[]>> = {
  town: ['roofs', 'street'],
  bridge: ['bridge'],
  far: ['barge'],
  yard: [...HOME, 'street'],
  workshop: HOME,
  street: ['street'],
  hill: ['hill'],
  barge: ['barge'],
  boat: ['boat'],
};
/** Свет, прозрачное, надписи и зеркальная мостовая остаются своими сетками. */
const KEEP = /^(glow|ember|dec2:(sign|lit|gable)|papers|pavingStone|shoji)/;

/** Детали мельче этого, м, издали занимают два-три пикселя и в копию не идут. */
const SMALL = 0.32;

export interface Piece {
  mat: THREE.Material;
  pos: ArrayLike<number>;
  nor: ArrayLike<number>;
  col?: ArrayLike<number>;
  uv?: ArrayLike<number>;
  idx?: ArrayLike<number>;
  /** Экземпляр: место и цвет. */
  at?: THREE.Matrix4;
  hue?: THREE.Color;
}
interface Slot {
  /** Подробная геометрия архитектора: ядро её не трогает, поэтому она гаснет целиком. */
  near: THREE.Group;
  pieces: Piece[];
  trees: THREE.InstancedMesh[];
}
const slots = new WeakMap<THREE.Object3D, Slot>();
const slot = (root: THREE.Object3D) => {
  let s = slots.get(root);
  if (!s) {
    s = { near: new THREE.Group(), pieces: [], trees: [] };
    s.near.name = 'вблизи';
    s.near.userData.dynamic = true;
    slots.set(root, s);
    root.add(s.near);
  }
  return s;
};
/** У этих областей дальняя копия строится из своих, упрощённых граней. */
export const twoLevels = (root: THREE.Object3D, mat: THREE.Material) => /^area:(town|bridge|far)$/.test(root.name) && !KEEP.test(mat.name);
export function addNear(root: THREE.Object3D, near: THREE.Mesh | null, far: Piece | null) {
  const s = slot(root);
  if (near) s.near.add(near);
  if (far) s.pieces.push(far);
}
/** Роща: издали вместо подробных крон ставится форма far. */
export function addTrees(root: THREE.Object3D, im: THREE.InstancedMesh, far: THREE.BufferGeometry) {
  const s = slot(root),
    q = far.index ? far.toNonIndexed() : far,
    a = q.attributes;
  s.trees.push(im);
  for (let i = 0; i < im.count; i++) {
    const at = new THREE.Matrix4(),
      hue = new THREE.Color(1, 1, 1);
    im.getMatrixAt(i, at);
    if (im.instanceColor) im.getColorAt(i, hue);
    s.pieces.push({
      ...{ mat: im.material as THREE.Material, pos: a.position.array, nor: a.normal.array, col: a.color?.array, at, hue },
    });
  }
}

/** Предметы и детали мельче size из чужой склеенной сетки не попадают в копию. Возвращает оставшиеся индексы. */
function large(pos: ArrayLike<number>, idx: ArrayLike<number> | undefined, size: number) {
  const n = pos.length / 3,
    id = new Int32Array(n),
    seen = new Map<string, number>(),
    up: number[] = [],
    lo: number[][] = [],
    hi: number[][] = [];
  // вершины в одной точке — одна деталь: склейка разбила сетку на отдельные треугольники
  for (let i = 0; i < n; i++) {
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]],
      k = p.map(v => Math.round(v * 500)).join();
    let q = seen.get(k);
    if (q === undefined) {
      seen.set(k, (q = up.length));
      up.push(q);
      lo.push(p);
      hi.push([...p]);
    }
    id[i] = q;
  }
  const top = (a: number) => {
      while (up[a] !== a) a = up[a] = up[up[a]];
      return a;
    },
    m = idx?.length ?? n,
    at = (i: number) => (idx ? idx[i] : i);
  for (let i = 0; i < m; i += 3)
    for (const j of [1, 2]) {
      const a = top(id[at(i)]),
        b = top(id[at(i + j)]);
      if (a === b) continue;
      up[b] = a;
      for (let c = 0; c < 3; c++) {
        lo[a][c] = Math.min(lo[a][c], lo[b][c]);
        hi[a][c] = Math.max(hi[a][c], hi[b][c]);
      }
    }
  const out: number[] = [];
  for (let i = 0; i < m; i += 3) {
    const a = top(id[at(i)]);
    if (Math.hypot(hi[a][0] - lo[a][0], hi[a][1] - lo[a][1], hi[a][2] - lo[a][2]) >= size) out.push(at(i), at(i + 1), at(i + 2));
  }
  return out;
}

/** Только нужные вершины. */
function compact(
  pos: ArrayLike<number>,
  nor: ArrayLike<number>,
  col: ArrayLike<number> | undefined,
  idx: number[],
  mat: THREE.Material,
): Piece {
  const take = (a: ArrayLike<number>) => {
    const f = new Float32Array(idx.length * 3);
    idx.forEach((v, i) => {
      for (let j = 0; j < 3; j++) f[i * 3 + j] = a[v * 3 + j];
    });
    return f;
  };
  return { mat, pos: take(pos), nor: take(nor), col: col && take(col) };
}

const means = new WeakMap<object, THREE.Color>();
/** Средний цвет рисунка: издали плитка текстуры меньше точки экрана. */
function mean(t: THREE.Texture | null): THREE.Color {
  const img = t?.image as CanvasImageSource | undefined;
  if (!img) return new THREE.Color(1, 1, 1);
  let c = means.get(img as object);
  if (!c) {
    c = new THREE.Color(0, 0, 0);
    const n = 32,
      cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data,
      q = new THREE.Color();
    for (let i = 0; i < d.length; i += 4) c.add(q.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace));
    c.multiplyScalar(1 / (n * n));
    means.set(img as object, c);
  }
  return c;
}

function join(list: Piece[]) {
  let nv = 0,
    ni = 0;
  for (const p of list) {
    nv += p.pos.length / 3;
    ni += p.idx?.length ?? p.pos.length / 3;
  }
  const pos = new Float32Array(nv * 3),
    nor = new Int8Array(nv * 4),
    col = new Uint8Array(nv * 4),
    idx = new Uint32Array(ni),
    v = new THREE.Vector3(),
    nm = new THREE.Matrix3(),
    byte = (x: number) => Math.min(255, Math.max(0, Math.round(x * 255)));
  let o = 0,
    k = 0;
  for (const p of list) {
    const m = p.mat as THREE.MeshStandardMaterial,
      n = p.pos.length / 3,
      base = mean(m.map).clone().multiply(m.color),
      rough = m.roughness;
    if (p.hue) base.multiply(p.hue);
    base.multiplyScalar(1 - 0.45 * m.metalness);
    if (p.at) nm.getNormalMatrix(p.at);
    const tint = m.vertexColors ? p.col : undefined;
    for (let i = 0; i < n; i++) {
      v.set(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]);
      if (p.at) v.applyMatrix4(p.at);
      v.toArray(pos, (o + i) * 3);
      v.set(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]);
      if (p.at) v.applyMatrix3(nm);
      v.normalize();
      nor.set([v.x * 127, v.y * 127, v.z * 127], (o + i) * 4);
      const t = (j: number) => (tint ? tint[i * 3 + j] : 1);
      col.set([byte(base.r * t(0)), byte(base.g * t(1)), byte(base.b * t(2)), byte(rough)], (o + i) * 4);
    }
    if (p.idx) for (let i = 0; i < p.idx.length; i++) idx[k++] = o + p.idx[i];
    else for (let i = 0; i < n; i++) idx[k++] = o + i;
    o += n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/** Один материал на все копии. Имя начинается с beam, чтобы зеркало воды художника не отбросило сетку (список BIG в art/water.ts). */
function farMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.name = 'beam:far';
  // чем глаже поверхность, тем сильнее она мокнет: черепица блестит под залпами, штукатурка нет
  m.defines = { ...m.defines, ART_GRIME: '0.350', ART_WET: '( 1.1 - vColor.a )' };
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\n roughnessFactor = vColor.a;',
    );
  };
  m.customProgramCacheKey = () => 'world-far';
  return m;
}

export function createLod(ctx: Ctx): Part {
  const mat = farMaterial(),
    ids = Object.keys(FULL) as AreaId[],
    copies = new Map<AreaId, { far: THREE.Mesh; full: THREE.Object3D[] }>();
  // сетки стоят в сцене сразу, пока пустые: шейдер прогревается вместе с остальными
  const blanks = new Map(
    ids.map(id => {
      const o = new THREE.Mesh(join([{ mat, pos: new Float32Array(9), nor: new Float32Array(9) }]), mat);
      o.name = 'издали:' + id;
      o.userData.dynamic = true;
      o.matrixAutoUpdate = false;
      ctx.group(id).add(o);
      return [id, o];
    }),
  );
  const build = (id: AreaId) => {
    const root = ctx.group(id),
      s = slots.get(root),
      full: THREE.Object3D[] = [],
      list = s?.pieces ?? [];
    for (const o of root.children) {
      const m = o as THREE.Mesh,
        w = m.material as THREE.Material;
      if (!m.name.startsWith('baked:') || KEEP.test(w.name) || w.transparent) continue;
      const a = m.geometry.attributes;
      list.push(
        compact(
          a.position.array,
          a.normal.array,
          a.color?.itemSize === 3 ? a.color.array : undefined,
          large(a.position.array, m.geometry.index?.array, SMALL),
          w,
        ),
      );
      full.push(m);
    }
    if (s) {
      bake(s.near);
      full.push(...s.near.children, ...s.trees);
      s.pieces = [];
    }
    const far = blanks.get(id)!;
    far.geometry.dispose();
    far.geometry = join(list);
    far.geometry.computeBoundingSphere();
    return { far, full };
  };
  ctx.events.on('pose', ({ to }) => {
    for (const id of ids) {
      let c = copies.get(id);
      if (!c) copies.set(id, (c = build(id)));
      const near = FULL[id]!.includes(to);
      c.far.visible = !near;
      // слои, а не visible: видимостью тех же сеток управляют ядро (поза window) и зеркало
      for (const o of c.full) near ? o.layers.set(0) : o.layers.disableAll();
    }
  });
  return {};
}

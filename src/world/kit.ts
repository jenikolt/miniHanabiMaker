// Набор строителя: копит геометрию по материалам и ставит по одной сетке на материал. UV в метрах, U вдоль волокон дерева.
import * as THREE from 'three';
import type { Ctx, MatName } from '../core/types';
import { seeded } from './ground';
import { addNear, twoLevels } from './lod';

export type P3 = [number, number, number];
/** 'bronze' — потемневшая бронза, см. ниже. */
export type Mat = MatName | 'bronze' | THREE.Material;
interface Bin {
  mat: THREE.Material;
  cast: boolean;
  tint: boolean;
  pos: number[];
  nor: number[];
  uv: number[];
  col: number[];
  idx: number[];
  /** Отрезки индексов, которые есть только вблизи (1) или только в дальней копии (2). */
  only: [from: number, to: number, level: 1 | 2][];
}
const WOODS = new Set(['cedar', 'cedarDark', 'cypress', 'plank', 'beam', 'bamboo', 'bambooGreen', 'hullWood']);
const SHARED = new Set(['cedarDark', 'plasterWall', 'roofTile']),
  WHITE: P3 = [1, 1, 1];
export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const lerp3 = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  EU = new THREE.Euler();

export class Kit {
  private bins = new Map<string, Bin>();
  private e = new THREE.Matrix4().elements;
  /** Случай этого набора: сдвиг текстуры, мелкие неровности. */
  rnd: () => number;
  /** Отбрасывают ли тень следующие части. */
  cast = true;
  /** Цвет вершин для материалов из tinted(). */
  tint: P3 = [1, 1, 1];
  private hue: P3 = this.tint;
  private level: 0 | 1 | 2 = 0;
  private from = new Map<Bin, number>();
  constructor(
    private ctx: Ctx,
    private root: THREE.Object3D,
    seed = 1,
  ) {
    this.rnd = seeded(seed);
  }
  /** Местная система координат следующих частей: сдвиг, поворот вокруг Y (и X, Z), масштаб. */
  at(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) {
    M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
    this.e = [...M.elements] as THREE.Matrix4Tuple;
    return this;
  }
  mat(m: Mat) {
    return m === 'bronze' ? bronze(this.ctx) : typeof m === 'string' ? this.ctx.mats.get(m) : m;
  }
  /** Что строит f: 'near' — мелочь, которой нет в дальней копии области, 'far' — замена только для копии. */
  only(where: 'near' | 'far', f: () => void) {
    const was = this.level;
    this.cut();
    this.level = where === 'near' ? 1 : 2;
    f();
    this.cut();
    this.level = was;
  }
  private cut() {
    for (const b of this.bins.values()) {
      const a = this.from.get(b) ?? 0;
      if (this.level && b.idx.length > a) b.only.push([a, b.idx.length, this.level]);
      this.from.set(b, b.idx.length);
    }
  }
  /** Грани без тех, что помечены уровнем skip; лишние вершины выброшены. */
  private pick(b: Bin, skip: 1 | 2) {
    const map = new Map<number, number>(),
      pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      col: number[] = [],
      idx: number[] = [];
    let j = 0;
    for (let i = 0; i < b.idx.length; i++) {
      while (j < b.only.length && b.only[j][1] <= i) j++;
      const q = b.only[j];
      if (q && q[2] === skip && i >= q[0]) continue;
      const v = b.idx[i];
      let n = map.get(v);
      if (n === undefined) {
        map.set(v, (n = pos.length / 3));
        pos.push(b.pos[v * 3], b.pos[v * 3 + 1], b.pos[v * 3 + 2]);
        nor.push(b.nor[v * 3], b.nor[v * 3 + 1], b.nor[v * 3 + 2]);
        uv.push(b.uv[v * 2], b.uv[v * 2 + 1]);
        if (b.tint) col.push(b.col[v * 3], b.col[v * 3 + 1], b.col[v * 3 + 2]);
      }
      idx.push(n);
    }
    return { mat: b.mat, pos, nor, uv, col: b.tint ? col : undefined, idx };
  }
  private bin(m: Mat) {
    // обычное дерево, глина и черепица снаружи идут той же сеткой, что и подкрашенные: меньше вызовов отрисовки
    const share = typeof m === 'string' && SHARED.has(m);
    this.hue = share ? WHITE : this.tint;
    const mat = share ? tinted(this.ctx, m as MatName) : this.mat(m),
      k = mat.uuid + this.cast;
    let b = this.bins.get(k);
    if (!b) this.bins.set(k, (b = { mat, cast: this.cast, tint: mat.vertexColors, pos: [], nor: [], uv: [], col: [], idx: [], only: [] }));
    return b;
  }
  private vert(b: Bin, p: P3, n: P3, u: number, w: number) {
    const e = this.e,
      [x, y, z] = p,
      [a, c, d] = n;
    b.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    const nx = e[0] * a + e[4] * c + e[8] * d,
      ny = e[1] * a + e[5] * c + e[9] * d,
      nz = e[2] * a + e[6] * c + e[10] * d,
      l = Math.hypot(nx, ny, nz) || 1;
    b.nor.push(nx / l, ny / l, nz / l);
    b.uv.push(u, w);
    if (b.tint) b.col.push(this.hue[0], this.hue[1], this.hue[2]);
  }
  /** Грань a-b-c-d против часовой стрелки; UV: u вдоль ab, v вдоль ad, метры (или свои uvs). n — своя нормаль. */
  quad(
    m: Mat,
    a: P3,
    b: P3,
    c: P3,
    d: P3,
    o: { uv?: [number, number][]; n?: P3; n4?: P3[]; two?: boolean; u0?: number; v0?: number } = {},
  ) {
    const q = this.bin(m),
      i = q.pos.length / 3,
      n = o.n ?? unit(cross(sub(c, a), sub(d, b))),
      ab = unit(sub(b, a)),
      pr = (p: P3): [number, number] => {
        const r = sub(p, a),
          u = r[0] * ab[0] + r[1] * ab[1] + r[2] * ab[2];
        return [u + (o.u0 ?? 0), Math.sqrt(Math.max(0, r[0] ** 2 + r[1] ** 2 + r[2] ** 2 - u * u)) + (o.v0 ?? 0)];
      },
      w = o.uv ?? [pr(a), pr(b), pr(c), pr(d)];
    [a, b, c, d].forEach((p, k) => this.vert(q, p, o.n4?.[k] ?? n, w[k][0], w[k][1]));
    q.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    if (o.two) {
      const j = q.pos.length / 3,
        neg: P3 = [-n[0], -n[1], -n[2]];
      [a, b, c, d].forEach((p, k) => this.vert(q, p, neg, w[k][0], w[k][1]));
      q.idx.push(j, j + 2, j + 1, j, j + 3, j + 2);
    }
    return this;
  }
  tri(m: Mat, a: P3, b: P3, c: P3, uv?: [number, number][]) {
    const q = this.bin(m),
      i = q.pos.length / 3,
      n = unit(cross(sub(b, a), sub(c, a))),
      ab = unit(sub(b, a)),
      up = cross(n, ab),
      dot = (p: P3, w: P3) => p[0] * w[0] + p[1] * w[1] + p[2] * w[2];
    [a, b, c].forEach((p, k) => {
      const r = sub(p, a);
      this.vert(q, p, n, uv ? uv[k][0] : dot(r, ab), uv ? uv[k][1] : dot(r, up));
    });
    q.idx.push(i, i + 1, i + 2);
    return this;
  }
  /** Коробка по двум углам. skip — лишние грани ('-y+x'); у дерева волокна вдоль длинной стороны и свой сдвиг рисунка. */
  box(m: Mat, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, skip = '') {
    const q = this.bin(m),
      lo = [x0, y0, z0],
      hi = [x1, y1, z1],
      wood = WOODS.has(q.mat.name) || (typeof m === 'string' && WOODS.has(m)),
      su = wood ? this.rnd() * 3 : 0,
      sv = wood ? this.rnd() * 3 : 0;
    for (let a = 0; a < 3; a++)
      for (const s of [-1, 1]) {
        if (skip.includes((s < 0 ? '-' : '+') + 'xyz'[a])) continue;
        const b = (a + 1) % 3,
          c = (a + 2) % 3,
          U = a === 0 ? 2 : 0,
          V = a === 1 ? 2 : 1,
          turn = wood && hi[V] - lo[V] > hi[U] - lo[U],
          i = q.pos.length / 3,
          n: P3 = [a === 0 ? s : 0, a === 1 ? s : 0, a === 2 ? s : 0];
        for (const [g, h] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          const p: P3 = [0, 0, 0];
          p[a] = s < 0 ? lo[a] : hi[a];
          p[b] = g ? hi[b] : lo[b];
          p[c] = h ? hi[c] : lo[c];
          this.vert(q, p, n, (turn ? p[V] : p[U]) + su, (turn ? p[U] : p[V]) + sv);
        }
        s > 0 ? q.idx.push(i, i + 1, i + 2, i, i + 2, i + 3) : q.idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
      }
    return this;
  }
  /** Брус между точками: w по горизонтали, h по вертикали сечения. */
  bar(m: Mat, a: P3, b: P3, w: number, h: number, caps = true) {
    const d = unit(sub(b, a)),
      r = Math.abs(d[1]) > 0.98 ? ([1, 0, 0] as P3) : unit(cross(d, [0, 1, 0])),
      u = cross(r, d),
      c = (p: P3, i: number, j: number) => add(add(p, r, (i * w) / 2), u, (j * h) / 2),
      o = { u0: this.rnd() * 3, v0: this.rnd() * 3 };
    this.quad(m, c(a, 1, -1), c(b, 1, -1), c(b, 1, 1), c(a, 1, 1), o);
    this.quad(m, c(b, -1, -1), c(a, -1, -1), c(a, -1, 1), c(b, -1, 1), o);
    this.quad(m, c(a, 1, 1), c(b, 1, 1), c(b, -1, 1), c(a, -1, 1), o);
    this.quad(m, c(a, -1, -1), c(b, -1, -1), c(b, 1, -1), c(a, 1, -1), o);
    if (caps) {
      this.quad(m, c(a, -1, -1), c(a, 1, -1), c(a, 1, 1), c(a, -1, 1), o);
      this.quad(m, c(b, 1, -1), c(b, -1, -1), c(b, -1, 1), c(b, 1, 1), o);
    }
    return this;
  }
  /** Круглый столб, бревно или труба между точками; half — только верхняя половина (ряд черепицы, конёк). */
  rod(m: Mat, a: P3, b: P3, r0: number, r1 = r0, n = 8, o: { caps?: boolean; half?: boolean } = {}) {
    const q = this.bin(m),
      d = unit(sub(b, a)),
      r = Math.abs(d[1]) > 0.98 ? ([1, 0, 0] as P3) : unit(cross(d, [0, 1, 0])),
      u = cross(r, d),
      L = Math.hypot(...sub(b, a)),
      span = o.half ? Math.PI : Math.PI * 2,
      su = this.rnd() * 3,
      i = q.pos.length / 3;
    for (let k = 0; k <= n; k++) {
      const g = (k / n) * span,
        w = add([r[0] * Math.cos(g), r[1] * Math.cos(g), r[2] * Math.cos(g)], u, Math.sin(g));
      this.vert(q, add(a, w, r0), w, su, g * r0);
      this.vert(q, add(b, w, r1), w, su + L, g * r0);
      if (k < n) q.idx.push(i + k * 2, i + k * 2 + 1, i + k * 2 + 3, i + k * 2, i + k * 2 + 3, i + k * 2 + 2);
    }
    if (o.caps !== false)
      for (const [p, rr, s] of [
        [a, r0, -1],
        [b, r1, 1],
      ] as [P3, number, number][]) {
        const j = q.pos.length / 3,
          nn: P3 = [d[0] * s, d[1] * s, d[2] * s];
        this.vert(q, p, nn, 0, 0);
        for (let k = 0; k <= n; k++) {
          const g = (k / n) * span,
            c = Math.cos(g) * rr,
            t = Math.sin(g) * rr;
          this.vert(q, add(add(p, r, c), u, t), nn, c, t);
          if (k < n) s < 0 ? q.idx.push(j, j + 1 + k, j + 2 + k) : q.idx.push(j, j + 2 + k, j + 1 + k);
        }
      }
    return this;
  }
  /** Тело вращения вокруг Y: точки [радиус, высота] снизу вверх. */
  lathe(m: Mat, pts: [number, number][], n = 12) {
    const q = this.bin(m);
    let arc = 0;
    for (let k = 0; k + 1 < pts.length; k++) {
      const [r0, y0] = pts[k],
        [r1, y1] = pts[k + 1],
        l = Math.hypot(r1 - r0, y1 - y0) || 1,
        nr = (y1 - y0) / l,
        ny = (r0 - r1) / l,
        i = q.pos.length / 3;
      for (let j = 0; j <= n; j++) {
        const g = (j / n) * Math.PI * 2,
          c = Math.cos(g),
          s = Math.sin(g);
        this.vert(q, [r0 * c, y0, r0 * s], [nr * c, ny, nr * s], g * Math.max(r0, r1), arc);
        this.vert(q, [r1 * c, y1, r1 * s], [nr * c, ny, nr * s], g * Math.max(r0, r1), arc + l);
        if (j < n) q.idx.push(i + j * 2, i + j * 2 + 1, i + j * 2 + 3, i + j * 2, i + j * 2 + 3, i + j * 2 + 2);
      }
      arc += l;
    }
    return this;
  }
  /** Готовая геометрия three в текущей системе координат. */
  geo(m: Mat, g: THREE.BufferGeometry) {
    const q = this.bin(m),
      i = q.pos.length / 3,
      P = g.attributes.position,
      N = g.attributes.normal,
      U = g.attributes.uv;
    for (let k = 0; k < P.count; k++)
      this.vert(q, [P.getX(k), P.getY(k), P.getZ(k)], [N.getX(k), N.getY(k), N.getZ(k)], U ? U.getX(k) : 0, U ? U.getY(k) : 0);
    if (g.index) for (let k = 0; k < g.index.count; k++) q.idx.push(i + g.index.getX(k));
    else for (let k = 0; k < P.count; k++) q.idx.push(i + k);
    g.dispose();
    return this;
  }
  done(name = 'world') {
    this.cut();
    for (const b of this.bins.values()) {
      const two = twoLevels(this.root, b.mat),
        q = this.pick(b, 2),
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(q.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
      if (q.col) g.setAttribute('color', new THREE.Float32BufferAttribute(q.col, 3));
      g.setIndex(q.idx);
      const m = new THREE.Mesh(g, b.mat);
      m.castShadow = b.cast;
      m.receiveShadow = true;
      m.name = name + ':' + b.mat.name;
      if (two) addNear(this.root, m, this.pick(b, 1));
      else this.root.add(m);
    }
    this.bins.clear();
    this.from.clear();
  }
}

const tints = new WeakMap<THREE.Material, THREE.Material>();
/** Версия материала с цветом вершин: разные дома одним вызовом отрисовки. */
export function tinted(ctx: Ctx, n: MatName) {
  const src = ctx.mats.get(n);
  let m = tints.get(src);
  if (!m) {
    m = src.clone();
    m.name = src.name || n;
    m.vertexColors = true;
    if (n === 'roofTile') (m as THREE.MeshStandardMaterial).roughness = 0.3; // глазурованный блеск под огнями
    tints.set(src, m);
  }
  return m;
}

const bronzes = new WeakMap<THREE.Material, THREE.Material>();
/** Потемневшая бронза с патиной: гибоси, шпиль пагоды, водосточная цепь. Медный блеск таза остаётся только у таза. */
export function bronze(ctx: Ctx) {
  const src = ctx.mats.get('copper');
  let m = bronzes.get(src);
  if (!m) {
    m = src.clone();
    m.name = 'bronze';
    const s = m as THREE.MeshStandardMaterial;
    s.color.setHex(0x5c5a48);
    s.roughness = 0.52;
    s.metalness = 0.75;
    bronzes.set(src, m);
  }
  return m;
}

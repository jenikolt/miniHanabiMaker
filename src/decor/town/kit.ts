// Инструменты расстановки: модели, формы из примитивов, раскраска вершин, провисшие провода. UV — в метрах.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { AreaId, Ctx, MatName } from '../../core/types';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bake } from '../../core/bake';
import type { Mats } from './mats';

export type V3 = [number, number, number];
export type P2 = [number, number];
export type M = MatName | THREE.Material;
export type Rect = readonly [number, number, number, number];

export function metricUV(g: THREE.BufferGeometry) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)),
      ay = Math.abs(n.getY(i)),
      az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const WOODS = new Set(['cedar', 'cedarDark', 'cypress', 'plank', 'beam', 'bamboo', 'bambooGreen', 'hullWood', 'straw']);
/** Волокна дерева идут вдоль U: длинная сторона детали — по U, у цилиндра — его ось. */
function grain(g: THREE.BufferGeometry, m: M, w: number, h: number, d: number, round = 0) {
  const uv = g.attributes.uv,
    wood = WOODS.has(typeof m === 'string' ? m : m.name.replace(/^dec2:lit-(\w+)-.*/, '$1')),
    n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    let u = uv.getX(i),
      v = uv.getY(i);
    if (round) {
      u *= round * 2 * Math.PI;
      v *= h;
      if (wood) [u, v] = [v, u];
    } else if (wood) {
      const ax = Math.abs(n.getX(i)),
        ay = Math.abs(n.getY(i)),
        az = Math.abs(n.getZ(i)),
        [a, b] = ay >= ax && ay >= az ? [w, d] : ax >= az ? [d, h] : [w, h];
      if (b > a) [u, v] = [v, u];
      const s = (w * 7.3 + h * 3.1 + d * 5.7) % 1;
      v += s;
      u += s * 2;
    }
    uv.setXY(i, u, v);
  }
  return g;
}
/** UV плоскости 0..1 → прямоугольник атласа [u0, v0, u1, v1]. */
export function cutUV(g: THREE.BufferGeometry, r: Rect) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + (r[2] - r[0]) * uv.getX(i), r[1] + (r[3] - r[1]) * uv.getY(i));
  return g;
}
/** Залить геометрию цветом через вершины. */
export function tint(g: THREE.BufferGeometry, hex: number, dark = 0) {
  const c = new THREE.Color(hex),
    p = g.attributes.position,
    a = new Float32Array(p.count * 3);
  if (dark) g.computeBoundingBox();
  const y0 = dark ? g.boundingBox!.min.y : 0,
    h = dark ? g.boundingBox!.max.y - y0 || 1 : 1;
  for (let i = 0; i < p.count; i++) {
    const k = dark ? 1 - dark * (1 - (p.getY(i) - y0) / h) : 1;
    a.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** Точки провисшего шнура. */
export function sag(a: V3, b: V3, drop: number, n: number): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  });
}
const P = new THREE.Vector3(),
  E = new THREE.Euler(),
  Q = new THREE.Quaternion();
export const matrix = (p: V3, r: V3 = [0, 0, 0], s: number | V3 = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    Q.setFromEuler(E.set(...r)),
    typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
  );

/** Что отбрасывает тень: крупное дерево, ткань, стволы. Мелочь и светящееся — нет; решает материал, чтобы не дробить склейку. */
const SHADOW = /^(cedar|cedarDark|cypress|bamboo|plank|bark|beam|hullWood|mortar|clothGrey|dec2:(paint|sign|needles|rail).*)$/;
export interface Near {
  /** Мелочи видны, только когда камера ближе r метров к точке. */
  at: V3;
  r: number;
}
export class Kit {
  /** Куда ставить, если родитель не указан. */
  root: THREE.Object3D;
  /** Корень набора: near — свой узел, его склеивает сам набор и прячет издалека. */
  readonly base: THREE.Group;
  constructor(
    readonly ctx: Ctx,
    readonly area: AreaId,
    readonly mats: Mats,
    /** Подсветка мелочей лотками в этой области. */
    readonly glow = 0,
    readonly near?: Near,
    readonly shadows = false,
  ) {
    this.base = new THREE.Group();
    this.base.name = 'dec2:' + area + (near ? ':близко' : '');
    this.base.userData.dynamic = !!near;
    ctx.group(area).add(this.base);
    this.root = this.base;
  }
  /** После расстановки: собрать прозрачное в одну сетку, близкий набор склеить. */
  finish() {
    joinClear(this.base);
    if (this.near) bake(this.base);
  }
  see(eye: THREE.Vector3) {
    const n = this.near;
    if (n) this.base.visible = eye.distanceToSquared(P.set(...n.at)) < n.r * n.r;
  }
  mat(n: M) {
    return typeof n === 'string' ? this.ctx.mats.get(n) : n;
  }
  at(x: number, y: number, z: number, yaw = 0, parent: THREE.Object3D = this.root) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    parent.add(g);
    return g;
  }
  /** Выполнить расстановку внутри узла со своей системой координат. */
  in(x: number, y: number, z: number, yaw: number, f: (g: THREE.Group) => void) {
    const was = this.root,
      g = this.at(x, y, z, yaw);
    this.root = g;
    f(g);
    this.root = was;
    return g;
  }
  mesh(g: THREE.BufferGeometry, m: M, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
    const o = new THREE.Mesh(g, this.mat(m));
    o.position.set(...p);
    o.rotation.set(...r);
    o.castShadow = this.shadows && SHADOW.test((o.material as THREE.Material).name);
    o.receiveShadow = true;
    this.root.add(o);
    return o;
  }
  /** Брусок; p — середина основания. round > 0 — скруглённые кромки (для переднего плана). */
  box(m: M, w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], round = 0) {
    const g = round
      ? new RoundedBoxGeometry(w, h, d, 1, Math.min(round, w / 2.1, h / 2.1, d / 2.1))
      : new THREE.BoxGeometry(w, h, d);
    return this.mesh(grain(metricUV(g), m, w, h, d).translate(0, h / 2, 0), m, p, r);
  }
  cyl(m: M, r0: number, r1: number, h: number, p: V3, r: V3 = [0, 0, 0], seg = 10, open = false) {
    return this.mesh(grain(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), m, r0, h, r0, r0).translate(0, h / 2, 0), m, p, r);
  }
  lathe(m: M, prof: P2[], p: V3, r: V3 = [0, 0, 0], seg = 14) {
    return this.mesh(
      new THREE.LatheGeometry(
        prof.map(q => new THREE.Vector2(...q)),
        seg,
      ),
      m,
      p,
      r,
    );
  }
  tube(m: M, pts: V3[], r: number, seg = 16, sides = 5) {
    return this.mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), seg, r, sides),
      m,
    );
  }
  /** Жердь между двумя точками. */
  rod(m: M, a: V3, b: V3, r0: number, r1 = r0, seg = 6) {
    const A = new THREE.Vector3(...a),
      d = new THREE.Vector3(...b).sub(A),
      l = d.length(),
      o = this.mesh(grain(new THREE.CylinderGeometry(r1, r0, l, seg), m, r0, l, r0, r0).translate(0, l / 2, 0), m);
    o.position.copy(A);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return o;
  }
  wire(a: V3, b: V3, drop: number, r = 0.012, m: M = 'rubber', n = 10) {
    return this.tube(m, sag(a, b, drop, n), r, n, 3);
  }
  /** Цветная мелочь: цвет в вершинах, общий материал области. */
  paint(g: THREE.BufferGeometry, hex: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], dark = 0) {
    return this.mesh(tint(g, hex, dark), this.mats.paint(this.glow), p, r);
  }
  pbox(hex: number, w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0]) {
    return this.paint(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), hex, p, r);
  }
  pcyl(hex: number, r0: number, r1: number, h: number, p: V3, r: V3 = [0, 0, 0], seg = 8) {
    return this.paint(new THREE.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0), hex, p, r);
  }
  ball(hex: number, r: number, p: V3, sy = 1, seg = 8) {
    return this.paint(new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2)).scale(1, sy, 1), hex, p);
  }
  /** Модель Blender; пока её нет — коробка size (Ш×В×Г). */
  model(name: string, p: V3, yaw = 0, size: V3 = [0.5, 0.5, 0.5], scale = 1) {
    const g = this.ctx.assets.model(name);
    g.position.set(...p);
    g.rotation.y = yaw;
    if (this.ctx.assets.has(name)) g.scale.setScalar(scale);
    else g.scale.set(size[0] * 2, size[1] * 2, size[2] * 2);
    g.traverse(o => {
      const q = o as THREE.Mesh;
      if (q.isMesh) q.castShadow = this.shadows && SHADOW.test((q.material as THREE.Material).name);
    });
    this.root.add(g);
    return g;
  }
  has(n: string) {
    return this.ctx.assets.has(n);
  }
  /** Много одинаковых. Координаты — в системе области. */
  many(g: THREE.BufferGeometry, m: M, list: THREE.Matrix4[], color?: (i: number) => number) {
    if (!list.length) return null;
    const o = new THREE.InstancedMesh(g, this.mat(m), list.length);
    list.forEach((q, i) => o.setMatrixAt(i, q));
    if (color) list.forEach((_, i) => o.setColorAt(i, new THREE.Color(color(i))));
    o.castShadow = this.shadows && SHADOW.test((o.material as THREE.Material).name);
    o.receiveShadow = true;
    o.computeBoundingSphere();
    o.matrixAutoUpdate = false;
    this.base.add(o);
    return o;
  }
}

/** Прозрачное ядро не склеивает: одна сетка на материал. */
function joinClear(root: THREE.Object3D) {
  const bins = new Map<THREE.Material, THREE.Mesh[]>();
  root.updateWorldMatrix(true, true);
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !(m.material as THREE.Material).transparent) return;
    const l = bins.get(m.material as THREE.Material);
    l ? l.push(m) : bins.set(m.material as THREE.Material, [m]);
  });
  const inv = root.matrixWorld.clone().invert();
  for (const [mat, list] of bins) {
    const g = mergeGeometries(
      list.map(m => {
        const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n);
        return q.applyMatrix4(inv.clone().multiply(m.matrixWorld));
      }),
    );
    if (!g) continue;
    for (const m of list) m.removeFromParent();
    const o = new THREE.Mesh(g, mat);
    o.receiveShadow = true;
    o.name = 'стекло';
    root.add(o);
  }
}

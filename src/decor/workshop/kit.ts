// Инструменты расстановки: модели, простые формы, листы бумаги из атласа. UV — в метрах (кроме листов).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { AreaId, Ctx, MatName } from '../../core/types';
import type { Papers, Sheet } from './papers';

export type V3 = [number, number, number];
export type P2 = [number, number];
type M = MatName | THREE.Material;

/** Проекция UV по главной оси нормали: 1 единица = 1 метр. along — вдоль какой оси тянется волокно дерева. */
export function metricUV(g: THREE.BufferGeometry, du = 0, dv = 0) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)),
      ay = Math.abs(n.getY(i)),
      az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u + du;
    uv[i * 2 + 1] = v + dv;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

export class Kit {
  readonly rnd = seeded(19550831);
  /** Куда класть вещи без явного родителя: область или своя группа. */
  root: THREE.Object3D;
  constructor(
    readonly ctx: Ctx,
    readonly area: AreaId,
    readonly paper: Papers,
  ) {
    this.root = ctx.group(area);
  }
  /** Случайное отклонение ±k. */
  j(k: number) {
    return (this.rnd() * 2 - 1) * k;
  }
  mat(n: M) {
    return typeof n === 'string' ? this.ctx.mats.get(n) : n;
  }
  has(n: string) {
    return this.ctx.assets.has(n);
  }
  at(x: number, y: number, z: number, yaw = 0, parent?: THREE.Object3D) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    (parent ?? this.root).add(g);
    return g;
  }
  mesh(g: THREE.BufferGeometry, m: M, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], parent?: THREE.Object3D, cast = true) {
    const o = new THREE.Mesh(g, this.mat(m));
    o.position.set(...p);
    o.rotation.set(...r);
    o.castShadow = cast;
    o.receiveShadow = true;
    (parent ?? this.root).add(o);
    return o;
  }
  /** Брусок; p — середина основания. Скругление round — только крупным планам: 108 граней вместо 12. UV каждой доски сдвинут, чтобы рисунок не повторялся. */
  box(w: number, h: number, d: number, m: M, p: V3, parent?: THREE.Object3D, r: V3 = [0, 0, 0], round = 0) {
    const k = Math.min(round, w / 2.1, h / 2.1, d / 2.1),
      g = k > 0.0005 ? new RoundedBoxGeometry(w, h, d, 1, k) : new THREE.BoxGeometry(w, h, d);
    return this.mesh(metricUV(g, this.rnd() * 3, this.rnd() * 3).translate(0, h / 2, 0), m, p, r, parent);
  }
  cyl(r0: number, r1: number, h: number, m: M, p: V3, parent?: THREE.Object3D, r: V3 = [0, 0, 0], seg = 14) {
    return this.mesh(new THREE.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0), m, p, r, parent);
  }
  lathe(profile: P2[], m: M, p: V3, parent?: THREE.Object3D, r: V3 = [0, 0, 0], seg = 20) {
    return this.mesh(
      new THREE.LatheGeometry(
        profile.map(q => new THREE.Vector2(...q)),
        seg,
      ),
      m,
      p,
      r,
      parent,
    );
  }
  tube(pts: V3[], r: number, m: M, parent?: THREE.Object3D, seg = 20, sides = 5, closed = false) {
    const c = new THREE.CatmullRomCurve3(
        pts.map(q => new THREE.Vector3(...q)),
        closed,
      ),
      g = new THREE.TubeGeometry(c, seg, r, sides, closed),
      uv = g.attributes.uv,
      len = c.getLength();
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * r * 6);
    return this.mesh(g, m, [0, 0, 0], [0, 0, 0], parent);
  }
  ring(R: number, r: number, m: M, p: V3, parent?: THREE.Object3D, rot: V3 = [Math.PI / 2, 0, 0], seg = 20) {
    const g = new THREE.TorusGeometry(R, r, 6, seg),
      uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * R * 6.28, uv.getY(i) * r * 6.28);
    return this.mesh(g, m, p, rot, parent);
  }
  /** Модель Blender. Пока её нет — запасная форма или ничего. */
  model(name: string, p: V3, yaw = 0, spare?: (g: THREE.Group) => void, parent?: THREE.Object3D, scale = 1) {
    const g = this.at(...p, yaw, parent);
    if (this.has(name)) {
      g.add(this.ctx.assets.model(name));
      g.scale.setScalar(scale);
    } else spare?.(g);
    return g;
  }
  /** Лист из атласа: лежит (по умолчанию) или висит (rot). sag — волна по длинной стороне, м. */
  sheet(s: Sheet, w: number, h: number, p: V3, rot: V3 = [-Math.PI / 2, 0, 0], parent?: THREE.Object3D, sag = 0, seg = 1) {
    const g = new THREE.PlaneGeometry(w, h, sag ? 8 : seg, sag ? 8 : seg),
      q = g.attributes.position;
    if (sag)
      for (let i = 0; i < q.count; i++) {
        const u = q.getX(i) / w,
          v = q.getY(i) / h;
        q.setZ(i, sag * (0.5 + 0.5 * Math.sin(u * 5 + v * 3) * Math.cos(v * 6)) + sag * 2 * (Math.abs(u) * Math.abs(v)) * 2);
      }
    if (sag) g.computeVertexNormals();
    this.paper.map(g, s);
    const o = this.mesh(g, this.paper.material(s), p, [0, 0, 0], parent, false);
    o.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
    return o;
  }
  /** Коробка, верх и бока которой взяты из атласа (книга, пачка писем). */
  block(s: Sheet, w: number, h: number, d: number, p: V3, yaw = 0, side: M = 'paperWashi', parent?: THREE.Object3D) {
    const g = this.at(...p, yaw, parent);
    this.box(w, h, d, side, [0, 0, 0], g, [0, 0, 0], 0);
    this.sheet(s, w, d, [0, h + 0.0006, 0], undefined, g);
    return g;
  }
}
/** Редкие материалы мелочей → близкие ходовые: каждый материал — отдельный вызов отрисовки (и ещё один в тени). */
const NEAR: Partial<Record<MatName, MatName>> = { bark: 'beam', pine: 'leafDark', moss: 'leafDark', steel: 'iron', plank: 'cedar' },
  /** Мелочь на двух сборных материалах: блестящая и матовая. Цвет вещи уходит в вершины. */
  GLOSS = /^(ceramic|lacquer|brass|rubber|tin)/,
  MATT = /^(powder|charge|foodA|leaf|bambooGreen|cloth|gravel|paste|stoneWall|hair|earthFloor|yukata)/,
  /** Чья тень не видна. */
  NO_SHADOW = /^(papers|glowLamp|glass|paperNews|decor-gloss)/;
const averages = new Map<THREE.Material, THREE.Color>();
/** Средний цвет материала вместе с его текстурой. */
function average(m: THREE.MeshStandardMaterial) {
  let c = averages.get(m);
  if (!c) {
    c = m.color.clone();
    const img = m.map?.image as CanvasImageSource | undefined;
    if (img) {
      const q = document.createElement('canvas');
      q.width = q.height = 8;
      const g = q.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(img, 0, 0, 8, 8);
      const d = g.getImageData(0, 0, 8, 8).data,
        a = new THREE.Color(0, 0, 0),
        t = new THREE.Color();
      for (let i = 0; i < 256; i += 4) a.add(t.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace));
      c.multiply(a.multiplyScalar(1 / 64));
    }
    averages.set(m, c);
  }
  return c;
}
const mixes = new Map<string, THREE.Material>();
function mix(k: Kit, gloss: boolean) {
  const n = gloss ? 'decor-gloss' : 'decor-matt';
  let m = mixes.get(n);
  if (!m) {
    const q = k.mat(gloss ? 'ceramicWhite' : 'clothWhite').clone() as THREE.MeshStandardMaterial;
    q.name = n;
    q.color.set(0xffffff);
    q.map = null;
    q.vertexColors = true;
    mixes.set(n, (m = q));
  }
  return m;
}
export function thrift(k: Kit, nodes: THREE.Object3D[], all = false) {
  for (const n of nodes)
    n.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material)) return;
      const to = NEAR[m.material.name as MatName];
      if (to) m.material = k.mat(to);
      const src = m.material as THREE.MeshStandardMaterial,
        gloss = GLOSS.test(src.name);
      if (!src.transparent && !/^(papers|decor)/.test(src.name) && (all || gloss || MATT.test(src.name))) {
        const g = m.geometry.clone(),
          c = average(src),
          a = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
        g.setAttribute('color', new THREE.BufferAttribute(a, 3));
        m.geometry = g;
        m.material = mix(k, gloss);
      }
      if (NO_SHADOW.test((m.material as THREE.Material).name)) m.castShadow = false;
    });
}
/** Прозрачное ядро не склеивает: собираем в одну сетку на материал. */
export function joinClear(root: THREE.Object3D) {
  const bins = new Map<THREE.Material, THREE.Mesh[]>();
  root.updateWorldMatrix(true, true);
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || !m.material.transparent) return;
    for (let q: THREE.Object3D | null = m; q && q !== root; q = q.parent) if (q.userData.dynamic || !q.visible) return;
    const l = bins.get(m.material);
    l ? l.push(m) : bins.set(m.material, [m]);
  });
  const inv = root.matrixWorld.clone().invert();
  for (const [mat, list] of bins) {
    if (list.length < 2) continue;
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
    o.renderOrder = list[0].renderOrder;
    o.name = 'clear:' + mat.name;
    root.add(o);
  }
}
/** Ткань по функции точки (u, v 0..1 → xyz); UV — в метрах по размеру w×h. */
export function cloth(nu: number, nv: number, w: number, h: number, f: (u: number, v: number) => V3) {
  const pos: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      pos.push(...f(i / nu, j / nv));
      uv.push((i / nu) * w, (j / nv) * h);
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i;
        ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/** Двусторонняя копия тонкой поверхности: склейка не любит DoubleSide в общих материалах. */
export function twoSided(g: THREE.BufferGeometry, gap = 0.0008) {
  const a = g.index ? g.toNonIndexed() : g.clone(),
    b = a.clone(),
    p = b.attributes.position as THREE.BufferAttribute,
    n = b.attributes.normal as THREE.BufferAttribute,
    t = b.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, p.getX(i) - n.getX(i) * gap, p.getY(i) - n.getY(i) * gap, p.getZ(i) - n.getZ(i) * gap);
    n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  }
  for (const at of [p, n, t])
    for (let i = 0; i < at.count; i += 3)
      for (let c = 0; c < at.itemSize; c++) {
        const q = at.getComponent(i, c);
        at.setComponent(i, c, at.getComponent(i + 1, c));
        at.setComponent(i + 1, c, q);
      }
  return mergeGeometries([a, b])!;
}

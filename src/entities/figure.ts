// Фигуры людей: запасной силуэт (если нет модели) и упаковка модели в InstancedMesh с поворотом головы в шейдере.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { after, head, lathe, mesh, patch } from './kit';
export type PersonId = 'person_a' | 'person_b' | 'person_c' | 'person_d' | 'person_e' | 'person_f' | 'sit_a' | 'sit_b';
/** Модель человека; без неё — простой силуэт с узлами body и head. */
export function figure(ctx: Ctx, name: string) {
  if (ctx.assets.has(name)) {
    const m = ctx.assets.model(name);
    m.traverse(o => (o.castShadow = false));
    return m;
  }
  const sit = /sit|couple/.test(name),
    d = sit ? 0.62 : 0,
    g = new THREE.Group(),
    b = new THREE.Group(),
    h = new THREE.Group();
  b.name = 'body';
  h.name = 'head';
  h.position.y = 1.44 - d;
  h.add(mesh(new THREE.SphereGeometry(0.1, 14, 10).scale(0.95, 1.15, 1).translate(0, 0.13, 0), ctx.mats.get('hair'), false));
  const robe = [
    [0.0, 0.05],
    [0.17, 0.06],
    [0.18, 0.8],
    [0.155, 1.0],
    [0.19, 1.22],
    [0.185, 1.33],
    [0.05, 1.44],
  ].map(p => [p[0] * (sit && p[1] < 0.9 ? 1.6 : 1), Math.max(0, p[1] - d)] as [number, number]);
  b.add(mesh(lathe(robe, 16).scale(1.05, 1, 0.72), ctx.mats.get('yukataA'), false), h);
  g.add(b);
  return g;
}
export interface Pack {
  meshes: THREE.InstancedMesh[];
  anim: THREE.InstancedBufferAttribute;
}
const WHITE = new THREE.Color(1, 1, 1);
/** Модель → по одной InstancedMesh на узорную ткань и одна на остальное (цвет материала уходит в вершины). */
export function pack(ctx: Ctx, name: string, n: number, uT: { value: number }): Pack {
  const g = figure(ctx, name);
  g.updateMatrixWorld(true);
  const node = g.getObjectByName('head'),
    piv = node ? new THREE.Vector3().setFromMatrixPosition(node.matrixWorld) : new THREE.Vector3(0, 1.4, 0),
    bins = new Map<string, { mat: THREE.MeshStandardMaterial; geo: THREE.BufferGeometry[]; plain: boolean }>();
  g.traverse(o => {
    const q = o as THREE.Mesh;
    if (!q.isMesh) return;
    const mat = q.material as THREE.MeshStandardMaterial,
      plain = !/^yukata/.test(mat.name),
      key = plain ? 'plain' : mat.name;
    let inHead = false;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === node) inHead = true;
    const src = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry,
      c = src.attributes.position.count,
      out = new THREE.BufferGeometry();
    for (const [k, s] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
    ] as [string, number][]) {
      const a = src.attributes[k],
        f = new Float32Array(c * s);
      if (a) for (let i = 0; i < c; i++) for (let j = 0; j < s; j++) f[i * s + j] = a.getComponent(i, j);
      out.setAttribute(k, new THREE.BufferAttribute(f, s));
    }
    out.applyMatrix4(q.matrixWorld);
    // четвёртая составляющая — признак головы
    const col = new Float32Array(c * 4),
      cc = plain ? mat.color : WHITE;
    for (let i = 0; i < c; i++) col.set([cc.r, cc.g, cc.b, inHead ? 1 : 0], i * 4);
    out.setAttribute('aCol', new THREE.BufferAttribute(col, 4));
    let b = bins.get(key);
    if (!b) bins.set(key, (b = { mat, geo: [], plain }));
    b.geo.push(out);
  });
  const anim = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  anim.setUsage(THREE.DynamicDrawUsage);
  const meshes = [...bins.values()].map(b => {
    const geo = join(b.geo);
    geo.setAttribute('aAnim', anim);
    const m = (b.plain ? ctx.mats.get('clothGrey') : b.mat).clone() as THREE.MeshStandardMaterial;
    if (b.plain) {
      m.color.set(0xffffff);
      m.map = m.normalMap = null;
      m.roughness = 0.75;
    }
    m.name = 'crowd';
    patch(m, 'crowd' + (b.plain ? 1 : 0), s => {
      s.uniforms.uPT = uT;
      s.uniforms.uPiv = { value: piv };
      // aAnim: фаза, шаг 0..1, поворот головы, наклон головы вверх
      head(
        s,
        'vertexShader',
        `attribute vec4 aCol; attribute vec4 aAnim; uniform float uPT; uniform vec3 uPiv; varying vec3 vCol;
        vec3 headTurn(vec3 v){ float c = cos(aAnim.w), n = sin(aAnim.w); v = vec3(v.x, v.y*c + v.z*n, v.z*c - v.y*n);
          c = cos(aAnim.z); n = sin(aAnim.z); return vec3(v.x*c + v.z*n, v.y, v.z*c - v.x*n); }`,
      );
      after(s, 'vertexShader', 'beginnormal_vertex', 'if (aCol.a > .5) objectNormal = headTurn(objectNormal);');
      after(
        s,
        'vertexShader',
        'begin_vertex',
        `vCol = aCol.rgb; if (aCol.a > .5) transformed = uPiv + headTurn(transformed - uPiv);
        { float w = uPT * 5.4 + aAnim.x * 6.28, y = transformed.y, k = aAnim.y;
          transformed.x += (sin(uPT * .7 + aAnim.x * 20.) * .009 * (1. - k) + sin(w) * .022 * k) * y;
          transformed.z += sin(uPT * .53 + aAnim.x * 31.) * .006 * y;
          float foot = smoothstep(.62, .0, y) * k; transformed.z += sin(w) * clamp(transformed.x * 14., -1., 1.) * .13 * foot;
          transformed.y += abs(cos(w)) * .024 * k; }`,
      );
      head(s, 'fragmentShader', 'varying vec3 vCol;');
      after(s, 'fragmentShader', 'color_fragment', 'diffuseColor.rgb *= vCol;');
    });
    const im = new THREE.InstancedMesh(geo, m, n);
    im.receiveShadow = true;
    im.frustumCulled = false;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return im;
  });
  return { meshes, anim };
}
function join(l: THREE.BufferGeometry[]) {
  const n = l.reduce((s, g) => s + g.attributes.position.count, 0),
    o = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv', 'aCol']) {
    const s = l[0].attributes[k].itemSize,
      f = new Float32Array(n * s);
    let at = 0;
    for (const g of l) {
      f.set(g.attributes[k].array as Float32Array, at);
      at += g.attributes[k].count * s;
    }
    o.setAttribute(k, new THREE.BufferAttribute(f, s));
  }
  return o;
}

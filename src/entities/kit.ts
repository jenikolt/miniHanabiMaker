// Общие мелочи аниматора: шкала времени от dt, своя случайность, правка шейдеров, надписи.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Ctx, MatName } from '../core/types';
export const TAU = Math.PI * 2;
export const clamp = THREE.MathUtils.clamp,
  lerp = THREE.MathUtils.lerp;
export const smooth = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
export const easeOut = (k: number) => 1 - (1 - k) ** 3;
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
/** Экспоненциальное сближение, не зависящее от шага. */
export const follow = (a: number, b: number, speed: number, dt: number) => a + (b - a) * (1 - Math.exp(-speed * dt));
/** Своя случайность: расстановка одинакова при каждом запуске. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const v3 = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
interface Run {
  t: number;
  d: number;
  f: (k: number) => void;
  ok: () => void;
}
/** Анимации, которые живут только от dt в update: обещание выполняется с последним кадром. */
export class Clock {
  t = 0;
  private list: Run[] = [];
  get busy() {
    return this.list.length > 0;
  }
  run(sec: number, f: (k: number) => void = () => {}): Promise<void> {
    f(0);
    return new Promise(ok => this.list.push({ t: 0, d: Math.max(1e-3, sec), f, ok }));
  }
  update(dt: number) {
    this.t += dt;
    if (!this.list.length) return;
    const now = this.list;
    this.list = [];
    for (const r of now) {
      r.t += dt;
      const k = Math.min(1, r.t / r.d);
      try {
        r.f(k);
      } catch (e) {
        console.error('Анимация', e);
        r.t = r.d;
      }
      if (r.t >= r.d) r.ok();
      else this.list.push(r);
    }
  }
}
/** Доля k внутри отрезка [a, b]: разбивка одной анимации на части. */
export const part = (k: number, a: number, b: number) => clamp((k - a) / (b - a), 0, 1);
type Shader = THREE.WebGLProgramParametersWithUniforms;
/** Добавить правку шейдера поверх правок художника (отблески залпов остаются). */
export function patch<M extends THREE.Material>(m: M, key: string, fn: (s: Shader) => void): M {
  const prev = m.onBeforeCompile,
    was = m.customProgramCacheKey.call(m) + prev.toString().length;
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    fn(s);
  };
  m.customProgramCacheKey = () => was + '|' + key;
  return m;
}
/** Вставить код сразу после блока three. */
export function after(s: Shader, where: 'vertexShader' | 'fragmentShader', chunk: string, code: string) {
  const tag = `#include <${chunk}>`;
  if (!s[where].includes(tag)) return console.warn('Нет блока шейдера', chunk);
  s[where] = s[where].replace(tag, tag + '\n' + code);
}
export const head = (s: Shader, where: 'vertexShader' | 'fragmentShader', code: string) => {
  s[where] = code + '\n' + s[where];
};
/** Собственная копия библиотечного материала. */
export function own(ctx: Ctx, name: MatName, over: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const m = ctx.mats.get(name).clone() as THREE.MeshStandardMaterial;
  m.setValues(over);
  m.name = name + ':ent';
  return m;
}
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, cast = true, recv = true) {
  const o = new THREE.Mesh(g, m);
  o.castShadow = cast;
  o.receiveShadow = recv;
  return o;
}
/** Тело вращения по точкам [r, y]. */
export const lathe = (pts: [number, number][], seg = 32) =>
  new THREE.LatheGeometry(
    pts.map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])),
    seg,
  );
export function merge(list: THREE.BufferGeometry[]) {
  const l = list.map(g => {
    const q = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
    return q;
  });
  return mergeGeometries(l)!;
}
const waiting: (() => void)[] = [];
let asked = false;
export const BRUSH = '"Yuji Syuku", "Yu Mincho", serif';
/** Полотно с надписью; когда загрузится кистевой шрифт, рисунок повторяется. */
export function sign(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!,
    t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const go = () => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    draw(c);
    t.needsUpdate = true;
  };
  go();
  if (!document.fonts.check('20px "Yuji Syuku"', '花')) waiting.push(go);
  if (!asked) {
    asked = true;
    document.fonts
      .load('40px "Yuji Syuku"', '花火紅')
      .then(() => waiting.splice(0).forEach(f => f()))
      .catch(() => {});
  }
  return t;
}
/** Гладкий шум по целым узлам: для форм, не для кадра. */
export function noise3(x: number, y: number, z: number) {
  const h = (a: number, b: number, c: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z),
    f = (q: number) => q * q * (3 - 2 * q),
    u = f(x - X),
    v = f(y - Y),
    w = f(z - Z);
  let r = 0;
  for (let i = 0; i < 8; i++) {
    const a = i & 1,
      b = (i >> 1) & 1,
      c = i >> 2;
    r += h(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  }
  return r;
}
/** Общий GLSL-шум для своих правок материалов. */
export const GLSL_NOISE = `
float eHash(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float eNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(eHash(i),eHash(i+vec3(1,0,0)),f.x),mix(eHash(i+vec3(0,1,0)),eHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(eHash(i+vec3(0,0,1)),eHash(i+vec3(1,0,1)),f.x),mix(eHash(i+vec3(0,1,1)),eHash(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

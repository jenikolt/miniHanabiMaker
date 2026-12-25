// Партия звёзд: одна отрисовка на раскрытие. Память выделена заранее, при залпе только перезаписывается.
import * as THREE from 'three';
import { palette } from './palette';
import { starFrag, starVert } from './shaders';
const STRIDE = 24;
/** Черновик звезды: заполнить поля и вызвать batch.put(S). */
export const S = {
  x: 0, y: 0, z: 0, ts: 0,
  dx: 0, dy: 0, dz: 0, k: 1.7,
  life: 2, trail: 0.1, vt: 3, size: 0.5,
  c1: 0, c2: 0, c3: 0, seed: 0,
  t1: 1e3, t2: 1e3, twinkle: 0, gain: 1,
  tGain: 1, tWidth: 0.1, gold: 0, soft: 1,
};
export type Draft = typeof S;
const KEYS = Object.keys(S) as (keyof Draft)[];
/** Размер цели, в которую идёт отрисовка: у отражения он свой. */
const res = { value: new THREE.Vector2(1, 1) },
  pal = { value: palette };
export class Batch {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  data: Float32Array;
  n = 0;
  t0 = 0;
  /** Местное время, когда всё погасло. */
  end = 0;
  busy = false;
  u: Record<string, THREE.IUniform>;
  private buf: THREE.InstancedInterleavedBuffer;
  private geo = new THREE.InstancedBufferGeometry();
  constructor(
    base: THREE.BufferGeometry,
    public cap: number,
  ) {
    this.data = new Float32Array(cap * STRIDE);
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    this.geo.index = base.index;
    this.geo.setAttribute('position', base.getAttribute('position'));
    for (let i = 0; i < 6; i++) this.geo.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4));
    this.geo.instanceCount = 0;
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    this.u = {
      uT: { value: 0 }, uEnd: { value: 0 }, uLoop: { value: 0 }, uFloor: { value: -1e4 }, uSpark: { value: 0.3 },
      uWind: { value: new THREE.Vector3() }, uSwirl: { value: new THREE.Vector2() }, uRes: res, uPal: pal,
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: starVert,
      fragmentShader: starFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      side: THREE.DoubleSide,
    });
    mat.name = 'fire-star';
    const m = (this.mesh = new THREE.Mesh(this.geo, mat));
    m.renderOrder = 20;
    m.userData.dynamic = true;
    m.onBeforeRender = r => {
      const t = r.getRenderTarget();
      if (t) res.value.set(t.width, t.height);
      else r.getDrawingBufferSize(res.value);
      mat.uniformsNeedUpdate = true;
    };
  }
  begin(t0: number, at: THREE.Vector3, floor: number) {
    this.n = 0;
    this.end = 0;
    this.t0 = t0;
    this.busy = true;
    this.mesh.position.copy(at);
    this.mesh.updateMatrixWorld();
    this.u.uFloor.value = floor - at.y;
    this.u.uLoop.value = 0;
    this.u.uSpark.value = 0.3;
    this.u.uSwirl.value.set(0, 0);
    this.u.uWind.value.set(0, 0, 0);
    return this;
  }
  get full() {
    return this.n >= this.cap;
  }
  put(s: Draft) {
    if (this.n >= this.cap) return false;
    const o = this.n++ * STRIDE,
      d = this.data;
    for (let i = 0; i < STRIDE; i++) d[o + i] = s[KEYS[i]];
    this.end = Math.max(this.end, s.ts + s.life + s.trail);
    return true;
  }
  /** Отправить на видеокарту. reach — радиус облака для отсечения. */
  commit(reach: number) {
    this.geo.instanceCount = this.n;
    this.geo.boundingSphere!.radius = reach;
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, this.n * STRIDE);
    this.buf.needsUpdate = true;
    this.mesh.visible = true;
  }
  update(now: number) {
    if (!this.busy) return;
    const t = (this.u.uT.value = now - this.t0);
    if (t > this.end) this.free();
  }
  free() {
    this.busy = false;
    this.n = 0;
    this.geo.instanceCount = 0;
    this.mesh.visible = false;
  }
}
/** Лента из segs звеньев и квадрат головы. */
function base(segs: number) {
  const p: number[] = [],
    ix: number[] = [];
  for (let i = 0; i <= segs; i++) {
    p.push(i / segs, -1, 0, i / segs, 1, 0);
    if (i < segs) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const o = (segs + 1) * 2;
  p.push(-1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1);
  ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  return g;
}
export class Pool {
  items: Batch[];
  constructor(root: THREE.Object3D, count: number, cap: number, segs: number) {
    const b = base(segs);
    this.items = Array.from({ length: count }, () => {
      const q = new Batch(b, cap);
      root.add(q.mesh); // пустая, но видимая: шейдер прогреется при загрузке
      return q;
    });
  }
  /** Свободная партия; если всё занято — та, что скорее погаснет. */
  take(now: number): Batch {
    let best = this.items[0],
      left = Infinity;
    for (const b of this.items) {
      if (!b.busy) return b;
      const l = b.end - (now - b.t0);
      if (l < left) {
        left = l;
        best = b;
      }
    }
    return best;
  }
  get count() {
    let n = 0;
    for (const b of this.items) if (b.busy) n += b.n;
    return n;
  }
  update(now: number) {
    for (const b of this.items) b.update(now);
  }
}

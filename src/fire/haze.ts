// Дым и мягкие вспышки: по одной отрисовке, кольцевые буферы.
import * as THREE from 'three';
import { GLOWS, type Glow } from '../core/types';
import { haloFrag, haloVert, smokeFrag, smokeVert } from './shaders';
import { rnd, span } from './palette';
const quad = () => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
/** Клуб дыма: r — плотность, g — рельеф. Считается один раз при загрузке. */
function puff(n = 128) {
  const L = 16,
    grid = Float32Array.from({ length: L * L }, () => rnd()),
    at = (x: number, y: number) => grid[(y & (L - 1)) * L + (x & (L - 1))],
    noise = (x: number, y: number) => {
      const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    },
    fbm = (x: number, y: number) => noise(x, y) * 0.5 + noise(x * 2.1 + 7, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 3) * 0.15 + noise(x * 8.7, y * 8.7) * 0.08,
    d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x / n) * 2 - 1, v = (y / n) * 2 - 1,
        f = fbm(x / 26, y / 26), h = fbm(x / 26 + 0.25, y / 26 + 0.25),
        r = Math.hypot(u, v) + (f - 0.5) * 0.75,
        o = (y * n + x) * 4;
      d[o] = 255 * THREE.MathUtils.smoothstep(1 - r, 0.05, 0.85) * (0.45 + 0.55 * f);
      d[o + 1] = 255 * THREE.MathUtils.clamp(0.5 + (f - h) * 3.2, 0, 1);
      d[o + 3] = 255;
    }
  const t = new THREE.DataTexture(d, n, n);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
const HALOS = 40;
export class Haze {
  private h: THREE.InstancedInterleavedBuffer;
  private s: THREE.InstancedInterleavedBuffer;
  private hi = 0;
  private si = 0;
  private u;
  private halo: THREE.Mesh;
  private smoke: THREE.Mesh;
  private smokeEnd = 0;
  private haloEnd = 0;
  constructor(
    root: THREE.Object3D,
    private glows: Glow[],
    private puffs: number,
    air: boolean,
  ) {
    const vec = () => Array.from({ length: GLOWS }, () => new THREE.Vector3());
    this.u = {
      uNow: { value: 0 }, uAir: { value: new THREE.Vector3() }, uAmb: { value: new THREE.Vector3() },
      uGP: { value: vec() }, uGC: { value: vec() }, uGR: { value: [1, 1, 1, 1] }, uTex: { value: puff() },
    };
    const make = (buf: THREE.InstancedInterleavedBuffer, p: string, vs: string, fs: string, add: boolean) => {
      const g = quad();
      buf.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < 3; i++) g.setAttribute(p + i, new THREE.InterleavedBufferAttribute(buf, 4, i * 4));
      g.instanceCount = buf.count;
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          uniforms: this.u, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide,
          ...(add
            ? {
                blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
                blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
              }
            : {}),
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = add ? 19 : 18;
      m.userData.dynamic = true;
      root.add(m);
      return m;
    };
    this.h = new THREE.InstancedInterleavedBuffer(new Float32Array((HALOS + GLOWS) * 12), 12, 1);
    this.s = new THREE.InstancedInterleavedBuffer(new Float32Array(puffs * 12), 12, 1);
    this.smoke = make(this.s, 's', smokeVert, smokeFrag, false);
    this.halo = make(this.h, 'h', haloVert, haloFrag, true);
    this.clear();
    if (air) for (let i = 0; i < GLOWS; i++) (this.h.array as Float32Array).set([i, 1], (HALOS + i) * 12 + 8);
  }
  /** Вспышка. Цвет — HDR. */
  flash(now: number, p: THREE.Vector3, r: number, dur: number, cr: number, cg: number, cb: number) {
    const a = this.h.array, o = (this.hi = (this.hi + 1) % HALOS) * 12;
    a[o] = p.x; a[o + 1] = p.y; a[o + 2] = p.z; a[o + 3] = r;
    a[o + 4] = cr; a[o + 5] = cg; a[o + 6] = cb; a[o + 7] = now;
    a[o + 8] = dur; a[o + 9] = 0;
    this.h.needsUpdate = true;
    this.haloEnd = Math.max(this.haloEnd, now + dur);
  }
  puff(now: number, x: number, y: number, z: number, from: number, to: number, life: number, density: number, lift = 0.25) {
    const a = this.s.array, o = (this.si = (this.si + 1) % this.puffs) * 12, w = this.u.uAir.value;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = now;
    a[o + 4] = from; a[o + 5] = to; a[o + 6] = life; a[o + 7] = rnd();
    a[o + 8] = w.x; a[o + 9] = w.z; a[o + 10] = density; a[o + 11] = lift;
    this.s.needsUpdate = true;
    this.smokeEnd = Math.max(this.smokeEnd, now + life);
  }
  /** Облако дыма от раскрытия: плотнее в середине, вытянуто вдоль лучей. */
  cloud(now: number, c: THREE.Vector3, r: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 * 2.4 + rnd(), d = r * (i < n * 0.3 ? span(0, 0.2) : span(0.3, 0.75)), u = span(-0.8, 0.8), q = Math.sqrt(1 - u * u);
      this.puff(now + 0.05, c.x + Math.cos(a) * q * d, c.y + u * d - r * 0.06, c.z + Math.sin(a) * q * d,
        r * 0.14, r * span(0.34, 0.58), span(13, 21), i < n * 0.3 ? span(0.07, 0.13) : span(0.13, 0.22), span(-0.35, 0.1));
    }
  }
  update(now: number, night: number, wind: THREE.Vector3, dt: number) {
    const u = this.u;
    u.uNow.value = now;
    u.uAir.value.addScaledVector(wind, dt);
    const d = 1 - night;
    u.uAmb.value.set(0.026 + d * 0.5, 0.027 + d * 0.5, 0.036 + d * 0.52);
    let lit = 0;
    for (let i = 0; i < GLOWS; i++) {
      const g = this.glows[i];
      lit += g.power;
      u.uGP.value[i].copy(g.pos);
      u.uGC.value[i].set(g.color.r, g.color.g, g.color.b).multiplyScalar(g.power);
      u.uGR.value[i] = g.radius;
    }
    // первые кадры видимы ради прогрева
    this.smoke.visible = now < this.smokeEnd || now < 0.5;
    this.halo.visible = now < this.haloEnd || lit > 0.001 || now < 0.5;
  }
  clear() {
    for (let i = 0; i < this.puffs; i++) this.s.array[i * 12 + 3] = -1e4;
    for (let i = 0; i < HALOS; i++) this.h.array[i * 12 + 7] = -1e4;
    this.s.needsUpdate = this.h.needsUpdate = true;
    this.smokeEnd = this.haloEnd = 0;
  }
}

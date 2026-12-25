// Летучая мелочь: порошок щепотью, пыль, крупинки. Один вызов отрисовки, запас частиц постоянный.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
export class Puffs {
  points: THREE.Points;
  private pos: Float32Array;
  private vel: Float32Array;
  private col: Float32Array;
  private data: Float32Array; // размер, жизнь 0..1
  private life: Float32Array;
  private drag: Float32Array;
  private top: Float32Array;
  private next = 0;
  private alive = 0;
  private u = { uH: { value: 700 }, uLight: { value: 1 } };
  constructor(
    private ctx: Ctx,
    private n: number,
  ) {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3).fill(-99);
    this.vel = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.data = new Float32Array(n * 2);
    this.life = new Float32Array(n);
    this.drag = new Float32Array(n);
    this.top = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('aData', new THREE.BufferAttribute(this.data, 2));
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        vertexShader: `attribute vec2 aData; varying vec4 vC; uniform float uH;
        void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p;
          gl_PointSize = max(1.5, aData.x * uH * projectionMatrix[1][1] / -p.z); vC = vec4(color, aData.y); }`,
        fragmentShader: `varying vec4 vC; uniform float uLight;
        void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .15, d) * vC.a;
          if (a < .01) discard; gl_FragColor = vec4(vC.rgb * uLight, a); }`,
      }),
    );
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.points.renderOrder = 4;
    this.points.userData.dynamic = true;
  }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: THREE.Color, size: number, life: number, drag = 1.5) {
    const i = this.next;
    this.next = (i + 1) % this.n;
    this.pos.set([x, y, z], i * 3);
    this.vel.set([vx, vy, vz], i * 3);
    this.col.set([c.r, c.g, c.b], i * 3);
    this.data[i * 2] = size;
    this.data[i * 2 + 1] = this.top[i] = size > 0.012 ? 0.28 : 0.9;
    this.life[i] = life;
    this.drag[i] = drag;
    this.alive = Math.max(this.alive, life);
    this.points.visible = true;
  }
  /** floor(x, z) — высота, на которой крупинки исчезают. */
  update(dt: number, floor: number, gravity = 3.2) {
    if (!this.points.visible) return;
    this.alive -= dt;
    const { pos, vel, life, data, drag } = this;
    for (let i = 0; i < this.n; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      const j = i * 3,
        k = Math.exp(-drag[i] * dt);
      vel[j] *= k;
      vel[j + 1] = vel[j + 1] * k - gravity * dt;
      vel[j + 2] *= k;
      pos[j] += vel[j] * dt;
      pos[j + 1] += vel[j + 1] * dt;
      pos[j + 2] += vel[j + 2] * dt;
      data[i * 2 + 1] = Math.min(this.top[i], Math.max(0, life[i] * 1.6));
      if (life[i] <= 0 || pos[j + 1] < floor) {
        life[i] = 0;
        data[i * 2 + 1] = 0;
      }
    }
    const { env, renderer } = this.ctx;
    this.u.uH.value = renderer.domElement.height / 2;
    this.u.uLight.value = Math.max(0.12, 1 - env.night * 0.9) * 0.8 + env.lamp * env.night * 0.45;
    for (const a of ['position', 'color', 'aData']) this.points.geometry.attributes[a].needsUpdate = true;
    if (this.alive <= 0) this.points.visible = false;
  }
}

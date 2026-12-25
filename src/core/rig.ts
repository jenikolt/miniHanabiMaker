import * as THREE from 'three';
import type { Ctx, PoseId, Rig as IRig } from './types';
import { POSES, VIEW_IDS, type AreaId, type ViewId } from './layout';
import type { Stage } from './stage';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)),
  ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10),
  clamp = THREE.MathUtils.clamp;
interface Trip {
  from: THREE.Vector3;
  to: THREE.Vector3;
  y0: number;
  y1: number;
  p0: number;
  p1: number;
  f0: number;
  f1: number;
  t: number;
  d: number;
  ok(): void;
}
export const isView = (p: PoseId): p is ViewId => (VIEW_IDS as string[]).includes(p);
/** Камера: места, переходы, осмотр в пределах позы, лёгкое дыхание и толчки от залпов. */
export class Rig implements IRig {
  pose: PoseId = 'title';
  private eye = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0;
  private aim = { yaw: 0, pitch: 0 };
  private base = { yaw: 0, pitch: 0 };
  private trip: Trip | null = null;
  private jolt = 0;
  private t = 0;
  private zoomTo = 1;
  constructor(
    private ctx: Ctx,
    private stage: Stage,
  ) {
    this.place('title');
  }
  get moving() {
    return !!this.trip;
  }
  /** Поворот ещё не успокоился: кадры нужны плавные. */
  get turning() {
    return (
      Math.abs(this.aim.yaw - this.yaw) + Math.abs(this.aim.pitch - this.pitch) + Math.abs(this.zoomTo - this.stage.zoom) > 1e-3 ||
      this.jolt > 0.01
    );
  }
  private angles(p: PoseId) {
    const { eye, look } = POSES[p],
      d = [look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]];
    return { yaw: Math.atan2(-d[0], -d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) };
  }
  private areas(p: PoseId, also?: PoseId) {
    const on = new Set<AreaId>([...POSES[p].show, ...(also ? POSES[also].show : [])]);
    for (const [k, g] of this.stage.groups) g.visible = on.has(k);
  }
  private place(p: PoseId) {
    const q = POSES[p],
      a = this.angles(p);
    this.trip = null;
    this.pose = p;
    this.eye.set(...q.eye);
    this.yaw = this.aim.yaw = this.base.yaw = a.yaw;
    this.pitch = this.aim.pitch = this.base.pitch = a.pitch;
    this.stage.fov = q.fov;
    this.stage.zoom = this.zoomTo = 1;
    this.stage.tall = isView(p);
    this.stage.camera.near = q.near;
    this.stage.applyFov();
    this.areas(p);
    this.sync();
  }
  async go(p: PoseId, o: { instant?: boolean; sec?: number } = {}) {
    const from = this.pose;
    if (p === from && !this.trip) return;
    this.trip?.ok();
    this.trip = null;
    const inside = (q: PoseId) => q === 'window' || !isView(q),
      far = !(inside(from) && inside(p));
    if (o.instant) this.place(p);
    else if (far) {
      await this.ctx.ui.fade(true, 500);
      this.place(p);
      this.ctx.events.emit('pose', { from, to: p });
      await this.ctx.ui.fade(false, 900);
      return;
    } else {
      const a = this.angles(p),
        to = new THREE.Vector3(...POSES[p].eye);
      this.areas(p, from);
      this.stage.camera.near = Math.min(POSES[p].near, POSES[from].near);
      this.stage.tall = isView(p);
      this.zoomTo = 1;
      this.pose = p;
      this.ctx.events.emit('pose', { from, to: p });
      return new Promise<void>(ok => {
        this.trip = {
          from: this.eye.clone(),
          to,
          y0: this.yaw,
          y1: this.yaw + wrap(a.yaw - this.yaw),
          p0: this.pitch,
          p1: a.pitch,
          f0: this.stage.fov,
          f1: POSES[p].fov,
          t: 0,
          d: o.sec ?? clamp(0.8 + this.eye.distanceTo(to) * 0.3, 0.9, 1.9),
          ok,
        };
      });
    }
    this.ctx.events.emit('pose', { from, to: p });
  }
  look(dx: number, dy: number) {
    if (this.trip) return;
    const l = POSES[this.pose].limit,
      k = 1 / this.stage.zoom;
    this.aim.yaw = clamp(this.aim.yaw + dx * k, this.base.yaw - l[0], this.base.yaw + l[0]);
    this.aim.pitch = clamp(this.aim.pitch + dy * k, Math.max(-1.5, this.base.pitch - l[1]), Math.min(1.5, this.base.pitch + l[1]));
  }
  zoom(k: number) {
    this.zoomTo = clamp(this.zoomTo * k, 1, 2.2);
  }
  shake(k: number) {
    this.jolt = Math.max(this.jolt, Math.min(1, k));
  }
  update(dt: number) {
    this.t += dt;
    const q = this.trip;
    if (q) {
      q.t += dt;
      const k = ease(Math.min(1, q.t / q.d));
      this.eye.lerpVectors(q.from, q.to, k);
      this.eye.y += Math.sin(k * Math.PI) * Math.min(0.12, q.from.distanceTo(q.to) * 0.05);
      this.yaw = q.y0 + (q.y1 - q.y0) * k;
      this.pitch = q.p0 + (q.p1 - q.p0) * k;
      this.stage.fov = q.f0 + (q.f1 - q.f0) * k;
      this.stage.applyFov();
      if (q.t >= q.d) {
        this.trip = null;
        this.aim = { yaw: this.yaw, pitch: this.pitch };
        this.base = { yaw: this.yaw, pitch: this.pitch };
        this.stage.camera.near = POSES[this.pose].near;
        this.stage.applyFov();
        this.areas(this.pose);
        q.ok();
      }
    } else {
      const k = 1 - Math.exp(-dt * 11);
      this.yaw += (this.aim.yaw - this.yaw) * k;
      this.pitch += (this.aim.pitch - this.pitch) * k;
    }
    if (Math.abs(this.zoomTo - this.stage.zoom) > 1e-3) {
      this.stage.zoom += (this.zoomTo - this.stage.zoom) * (1 - Math.exp(-dt * 9));
      this.stage.applyFov();
    }
    this.jolt *= Math.exp(-dt * 5);
    this.sync();
  }
  private sync() {
    const c = this.stage.camera,
      out = isView(this.pose) ? 1 : 0.35,
      t = this.t,
      j = this.jolt * 0.006;
    c.position.copy(this.eye);
    if (this.pose === 'boat' || this.pose === 'barge') c.position.y += Math.sin(t * 0.7) * 0.035;
    c.rotation.set(
      this.pitch + Math.sin(t * 0.43) * 0.0016 * out + Math.sin(t * 61) * j,
      this.yaw + Math.sin(t * 0.31 + 1) * 0.0022 * out + Math.sin(t * 47) * j,
      this.pose === 'boat' ? Math.sin(t * 0.52) * 0.008 : 0,
      'YXZ',
    );
    c.updateMatrixWorld();
  }
}

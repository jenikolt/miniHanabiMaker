// Пара на холме и мастер на барже.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { ANCHORS, BARGE } from '../core/layout';
import { groundY } from '../world/ground';
import { Clock, clamp, easeInOut, follow, mesh, part, smooth, v3 } from './kit';
import { figure } from './figure';
import { slim } from './slim';
import { aimAt, type Watch } from './sky-watch';
interface Joint {
  o: THREE.Object3D;
  q: THREE.Quaternion;
}
const E = new THREE.Euler(0, 0, 0, 'YXZ'),
  Q = new THREE.Quaternion();
const joint = (g: THREE.Object3D, n: string): Joint | null => {
  const o = g.getObjectByName(n);
  return o ? { o, q: o.quaternion.clone() } : null;
};
const bend = (j: Joint | null, x: number, y: number, z: number) => {
  if (j) j.o.quaternion.copy(j.q).multiply(Q.setFromEuler(E.set(x, y, z)));
};
/** Двое на склоне холма, со спины. Лицо к +Z группы: он x ≈ −0.24, она x ≈ +0.24 и клонится к −X. */
export class Couple {
  private she: THREE.Group;
  private he: THREE.Group;
  private hh: Joint | null;
  private sh: Joint | null;
  private sb: Joint | null;
  private k = 0;
  private to = 0;
  private aim = { yaw: 0, pitch: 0 };
  private look = { yaw: 0, pitch: 0.1 };
  private at = v3(ANCHORS.couple);
  private yaw: number;
  constructor(
    private ctx: Ctx,
    private clock: Clock,
    private watch: Watch,
  ) {
    const g = new THREE.Group(),
      p = this.at;
    p.y = groundY(p.x, p.z);
    g.userData.dynamic = true;
    g.position.copy(p);
    g.rotation.y = this.yaw = Math.atan2(-p.x, -210 - p.z);
    ctx.group('hill').add(g);
    this.he = figure(ctx, 'couple_he');
    this.she = figure(ctx, 'couple_she');
    slim(ctx, this.he, 'clothGrey', { joints: ['head'], keep: /^yukata/ });
    slim(ctx, this.she, 'clothGrey', { joints: ['head', 'body'], keep: /^yukata/ });
    this.he.position.x = -0.26;
    this.he.rotation.y = 0.07;
    this.she.position.x = 0.3;
    g.add(this.he, this.she);
    this.hh = joint(this.he, 'head');
    this.sh = joint(this.she, 'head');
    this.sb = joint(this.she, 'body');
  }
  set(k: number) {
    this.to = clamp(k, 0, 1);
  }
  update(dt: number) {
    if (!this.ctx.group('hill').visible) return;
    const t = this.clock.t,
      w = this.watch,
      live = w.live;
    this.k = follow(this.k, this.to, 1.1, dt);
    const k = easeInOut(clamp(this.k, 0, 1));
    aimAt(this.at, this.yaw, 0.9, w.last.pos, this.aim);
    this.look.yaw = follow(this.look.yaw, live ? clamp(this.aim.yaw, -0.6, 0.6) : Math.sin(t * 0.17) * 0.22, 2.4, dt);
    this.look.pitch = follow(this.look.pitch, live ? clamp(this.aim.pitch, 0, 0.5) + 0.1 : 0.12 + Math.sin(t * 0.21) * 0.05, 2.4, dt);
    // изредка переглядываются: сначала он, следом она
    const c = (t % 17) / 17,
      calm = (live && w.since < 3 ? 0.15 : 1) * (1 - k),
      a = smooth(0.55, 0.6, c) * (1 - smooth(0.72, 0.78, c)) * calm,
      b = smooth(0.62, 0.67, c) * (1 - smooth(0.74, 0.8, c)) * calm,
      br = Math.sin(t * 1.5) * 0.007;
    bend(this.hh, -this.look.pitch + k * 0.04, this.look.yaw + a * 0.85, -k * 0.2);
    bend(this.sh, -this.look.pitch * (1 - k * 0.5), this.look.yaw * (1 - k * 0.6) - b * 0.85, k * 0.3);
    bend(this.sb, br, 0, k * 0.2);
    this.he.scale.y = 1 + br * 0.5;
    this.she.position.x = 0.3 - k * 0.07;
  }
}
/** Мастер у мортир: подносит запальник к жерлу, пригибается, потом распрямляется и смотрит вверх. */
export class Master {
  private g = new THREE.Group();
  private body: Joint | null;
  private arm: Joint | null;
  private head_: Joint | null;
  private reach = 0;
  private duck = 0;
  private held = 0;
  private pitch = 0;
  constructor(
    private ctx: Ctx,
    private clock: Clock,
    private watch: Watch,
  ) {
    const m = figure(ctx, 'master');
    this.g.userData.dynamic = true;
    slim(ctx, m, 'clothGrey', { joints: ['body', 'armR', 'head'] });
    this.g.add(m);
    this.g.position.set(BARGE.x - 2.25, BARGE.y + 0.01, BARGE.z + 0.55);
    this.g.rotation.y = Math.atan2(0.9, -0.55);
    ctx.group('barge').add(this.g);
    this.body = joint(m, 'body');
    this.arm = joint(m, 'armR');
    this.head_ = joint(m, 'head');
    const torch = ctx.assets.has('mortar_lighter')
      ? ctx.assets.model('mortar_lighter')
      : mesh(new THREE.CylinderGeometry(0.012, 0.014, 1, 8).translate(0, 0.5, 0), ctx.mats.get('bamboo'), false);
    // запальник в кулаке: ладонь на трети древка
    const hand = m.getObjectByName('hand') ?? this.arm?.o ?? this.g,
      hold = new THREE.Group();
    hold.rotation.set(0.7, 0, -0.12);
    slim(ctx, torch, 'bamboo', { keep: /^ember/ });
    torch.position.y = -0.34;
    hold.add(torch);
    hand.add(hold);
  }
  light() {
    return this.clock.run(1.5, k => {
      this.reach = easeInOut(part(k, 0, 0.36)) * (1 - easeInOut(part(k, 0.56, 0.78)));
      this.duck = easeInOut(part(k, 0.6, 1));
      this.held = 2.6;
    });
  }
  update(dt: number) {
    if (!this.ctx.group('barge').visible) return;
    const t = this.clock.t;
    // после залпа медленно распрямляется
    if (this.held > 0) this.held -= dt;
    else this.duck = follow(this.duck, 0, 1.6, dt);
    this.pitch = follow(this.pitch, this.watch.since < 5 ? 0.7 : 0.08 + Math.sin(t * 0.4) * 0.05, 3, dt);
    const b = Math.sin(t * 1.4) * 0.01,
      d = this.duck,
      r = this.reach;
    bend(this.body, 0.1 * r + d * 0.75 + b, 0.25 * r, 0);
    bend(this.head_, -this.pitch * (1 - d) - 0.25 * r + d * 0.35, Math.sin(t * 0.3) * 0.25 * (1 - r) * (1 - d), 0);
    bend(this.arm, -r * 1.15 + d * 0.35, 0, 0);
    this.g.position.y = BARGE.y + 0.01 - d * 0.03;
  }
}

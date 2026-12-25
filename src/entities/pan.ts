// Накатка: вращающийся таз, звёзды, щепоть порошка, лоток, разрез звезды.
import * as THREE from 'three';
import type { ColorId, Ctx, Entities } from '../core/types';
import { ANCHORS, Y } from '../core/layout';
import { COLORS } from '../game/schema';
import { Clock, TAU, clamp, easeInOut, easeOut, follow, lathe, lerp, merge, mesh, part, rng, smooth, v3 } from './kit';
import { PanSim, type Profile } from './pansim';
import { Powders } from './powders';
import { Puffs } from './puffs';
import { slim } from './slim';
import { Section } from './section';
import { StarBatch, wholeStar } from './starmesh';
const TILT = 0.64,
  N = 150,
  R0 = 0.0125,
  STEP = 0.0048;
type PanApi = Entities['pan'];
export class Pan implements PanApi {
  root = new THREE.Group();
  /** Неподвижная система таза (наклонена), в ней живут звёзды. */
  private frame = new THREE.Group();
  private drum: THREE.Object3D;
  private base = new THREE.Quaternion();
  private wheel: { o: THREE.Object3D; q: THREE.Quaternion } | null = null;
  private lean = 0;
  private sim: PanSim;
  private stars_: StarBatch;
  private rnd: Float32Array;
  private squash: Float32Array;
  private powders: Powders;
  private puffs: Puffs;
  private sec: Section;
  private scoop: THREE.Object3D;
  private tray: THREE.Group;
  private want = 0;
  private omega = 0;
  private angle = 0;
  private lump = 0;
  private growTo = 1;
  private count = 0;
  private wetTo = 0;
  private out: { t: number; from: Float32Array; to: Float32Array } | null = null;
  private gone = false;
  private dirty = true;
  constructor(
    private ctx: Ctx,
    private clock: Clock,
  ) {
    const area = ctx.group('workshop'),
      P = v3(ANCHORS.pan);
    this.root.name = 'pan';
    this.root.userData.dynamic = true;
    area.add(this.root);
    let profile: Profile,
      tilt = TILT;
    if (ctx.assets.has('pan')) {
      const m = ctx.assets.model('pan');
      m.position.set(P.x, Y.doma, P.z);
      slim(ctx, m, 'cedar', { joints: ['drum', 'wheel'], bases: { drum: 'copper' } });
      this.root.add(m);
      const d = m.getObjectByName('drum') ?? m;
      d.traverse(o => (o.castShadow = true));
      this.drum = d;
      m.updateWorldMatrix(true, true);
      const wq = d.getWorldQuaternion(new THREE.Quaternion()),
        up = new THREE.Vector3(0, 1, 0).applyQuaternion(wq);
      tilt = Math.atan2(up.z, up.y);
      d.getWorldPosition(this.frame.position);
      this.frame.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt);
      this.base.copy(d.quaternion);
      const w = m.getObjectByName('wheel');
      if (w) this.wheel = { o: w, q: w.quaternion.clone() };
      profile = probe(d, this.frame.position, this.frame.quaternion);
    } else {
      this.frame.position.copy(P);
      this.frame.rotation.x = tilt;
      this.drum = this.build();
      this.frame.add(this.drum);
      const h = new Float32Array(24);
      for (let i = 0; i < 24; i++) h[i] = wall((0.392 * i) / 23);
      profile = { R: 0.392, h };
    }
    this.root.add(this.frame);
    this.sim = new PanSim(N, profile, tilt);
    this.stars_ = new StarBatch(ctx, wholeStar(1), N);
    this.frame.add(this.stars_.mesh);
    const R = rng(5);
    this.rnd = Float32Array.from({ length: N }, () => R());
    this.squash = Float32Array.from({ length: N * 3 }, () => R() - 0.5);
    this.powders = new Powders(ctx, area);
    this.puffs = new Puffs(ctx, 260);
    area.add(this.puffs.points);
    this.sec = new Section(ctx, clock);
    this.sec.group.position.set(P.x - 0.15, 0.5, P.z + 0.06);
    area.add(this.sec.group);
    this.scoop = slim(ctx, this.makeScoop(), 'cypress');
    this.scoop.visible = false;
    this.root.add(this.scoop);
    this.tray = slim(ctx, this.makeTray(), 'cypress') as THREE.Group;
    this.tray.visible = false;
    this.root.add(this.tray);
    this.stars([], 1, 0);
    this.reset();
    for (let i = 0; i < 50; i++) this.sim.step(1 / 60, 0);
  }
  private build() {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 22; i++) pts.push([(0.4 * i) / 22, wall((0.4 * i) / 22)]);
    pts.push([0.413, 0.284], [0.416, 0.276], [0.41, 0.27]);
    for (let i = 21; i >= 0; i--) pts.push([(0.408 * i) / 22, wall((0.4 * i) / 22) - 0.008]);
    const d = new THREE.Group();
    d.add(mesh(lathe(pts, 72), this.ctx.mats.get('copper')));
    const rivets = [0, 1, 2, 3, 4, 5].map(i => {
      const a = (i / 6) * TAU;
      return new THREE.SphereGeometry(0.009, 10, 6).translate(Math.cos(a) * 0.392, 0.24, Math.sin(a) * 0.392);
    });
    d.add(mesh(merge(rivets), this.ctx.mats.get('brass'), false));
    // рама: опорный брус, стойки и вал
    const wood: THREE.BufferGeometry[] = [],
      y0 = Y.doma - ANCHORS.pan[1];
    for (const s of [-1, 1])
      wood.push(
        new THREE.BoxGeometry(0.07, 0.07, 0.8).translate(s * 0.3, y0 + 0.035, -0.12),
        new THREE.BoxGeometry(0.06, -y0 - 0.03, 0.07).translate(s * 0.3, y0 / 2 + 0.03, -0.16),
      );
    wood.push(
      new THREE.BoxGeometry(0.68, 0.07, 0.08).translate(0, -0.1, -0.16),
      new THREE.BoxGeometry(0.62, 0.05, 0.06).translate(0, y0 + 0.05, 0.12),
      new THREE.CylinderGeometry(0.035, 0.035, 0.22, 16).rotateX(TILT).translate(0, -0.09, -0.07),
    );
    const f = mesh(merge(wood), this.ctx.mats.get('cedarDark'));
    f.position.set(...(ANCHORS.pan as unknown as [number, number, number]));
    this.root.add(f);
    return d;
  }
  private makeScoop() {
    if (this.ctx.assets.has('scoop')) return this.ctx.assets.model('scoop');
    const g = new THREE.Group(),
      s = new THREE.SphereGeometry(0.04, 18, 8, 0, TAU, Math.PI / 2, Math.PI / 2).scale(1, 0.6, 1.25),
      m = (this.ctx.mats.get('brass') as THREE.MeshStandardMaterial).clone();
    m.side = THREE.DoubleSide;
    g.add(
      mesh(s, m),
      mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.16, 8).rotateX(1.35).translate(0, 0.012, 0.125), this.ctx.mats.get('cedar')),
    );
    return g;
  }
  private makeTray() {
    const g = new THREE.Group(),
      W = 0.46,
      D = 0.3,
      b = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    g.add(
      mesh(
        merge([
          b(W, 0.01, D, 0, 0.005, 0),
          b(W, 0.05, 0.012, 0, 0.025, D / 2),
          b(W, 0.05, 0.012, 0, 0.025, -D / 2),
          b(0.012, 0.05, D, W / 2, 0.025, 0),
          b(0.012, 0.05, D, -W / 2, 0.025, 0),
        ]),
        this.ctx.mats.get('cypress'),
      ),
    );
    return g;
  }
  reset() {
    this.gone = false;
    this.out = null;
    this.count = 0;
    this.lump = 0;
    this.wetTo = 0;
    this.want = 0;
    this.lean = 0;
    this.stars([], 1, 0);
    this.sim.scatter();
    this.dirty = true;
  }
  spin(k: number) {
    this.want = clamp(k, 0, 1);
    if (k > 0.01) this.sim.wake();
  }
  wet(k: number) {
    this.wetTo = clamp(k, 0, 1);
  }
  stars(layers: ColorId[], grow: number, lumpy: number) {
    const n = layers.length;
    if (n !== this.count || !n) this.key = '';
    const key = layers.join();
    if (key !== this.key) {
      this.key = key;
      for (let i = 0; i < N; i++) this.stars_.layers(i, layers);
    }
    this.count = n;
    this.growTo = n ? clamp(grow, 0, 1) : 1;
    this.lump = clamp(lumpy, 0, 1);
    this.stars_.u.uGrow.value = this.growTo;
    const r = R0 + (n ? STEP * (n - 1 + this.growTo) : 0);
    for (let i = 0; i < N; i++) this.sim.r[i] = r * (1 + (this.rnd[i] - 0.5) * (0.12 + 0.75 * this.lump));
    this.sim.wake();
    this.dirty = true;
  }
  private key = '-';
  powderAt(c: ColorId) {
    return this.powders.at.get(c)!.clone();
  }
  section(layers: ColorId[] | null, grow = 1) {
    this.sec.set(layers, grow);
  }
  /** Совок зачерпывает, переносит и встряхивает; порошок сыплется пылью в таз. */
  pour(c: ColorId) {
    const from = this.powderAt(c),
      P = this.frame.position,
      to = new THREE.Vector3(P.x + (from.x - P.x) * 0.18, P.y + 0.46, P.z + 0.2),
      col = new THREE.Color(COLORS[c].powder).multiplyScalar(1.15),
      s = this.scoop.clone(),
      dir = Math.atan2(from.x - to.x, from.z - to.z),
      R = rng(Math.round(this.clock.t * 1000) + 3);
    s.visible = true;
    this.root.add(s);
    let shed = 0;
    // порция порошка в совке
    const load = mesh(new THREE.SphereGeometry(0.034, 14, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.45, 1.2), this.ctx.mats.powder(c), false);
    load.position.y = 0.002;
    s.add(load);
    return this.clock
      .run(1.05, k => {
        const go = easeInOut(part(k, 0.12, 0.42)),
          back = easeInOut(part(k, 0.82, 1)),
          tip = smooth(0.42, 0.56, k) * (1 - smooth(0.8, 0.95, k));
        s.position.lerpVectors(from, to, go * (1 - back * 0.7));
        s.position.y += Math.sin(go * Math.PI) * 0.1 + (1 - part(k, 0, 0.12)) * 0.06 + back * 0.12;
        s.rotation.set(-0.25 + tip * 0.15, dir, Math.sin(tip * 2.4) * 1.2 + Math.sin(k * 95) * 0.1 * tip, 'YXZ');
        s.scale.setScalar(1 - smooth(0.9, 1, k) * 0.98);
        load.scale.setScalar(Math.max(0.01, smooth(0.08, 0.14, k) * (1 - smooth(0.44, 0.74, k))));
        this.powders.dip(c, Math.sin(part(k, 0.05, 1) * Math.PI) * 0.006);
        const want = Math.floor(part(k, 0.43, 0.76) * 130);
        for (; shed < want; shed++) {
          const a = R() * TAU,
            q = R() * 0.045;
          this.puffs.emit(
            s.position.x + Math.cos(a) * q,
            s.position.y - 0.02,
            s.position.z + Math.sin(a) * q,
            (R() - 0.5) * 0.35,
            -0.25 - R() * 0.4,
            (R() - 0.5) * 0.3 - 0.12,
            col,
            shed % 4 ? 0.0035 + R() * 0.004 : 0.03 + R() * 0.03,
            0.5 + R() * 0.45,
            shed % 4 ? 0.6 : 5,
          );
        }
      })
      .then(() => void s.removeFromParent());
  }
  /** Таз наклоняется сильнее, звёзды ручьём уходят в подставленный лоток, лоток уезжает. */
  empty() {
    const p = this.sim.p,
      from = Float32Array.from(p),
      to = new Float32Array(N * 3),
      r = this.sim.r[0],
      cols = 14,
      cell = 0.032,
      R = rng(9),
      T = this.tray,
      P = this.frame.position,
      inv = new THREE.Matrix4(),
      w = new THREE.Vector3();
    const at = new THREE.Vector3(P.x, 0.17, P.z + 0.6);
    for (let i = 0; i < N; i++) {
      const c = i % cols,
        q = Math.floor(i / cols) % 9,
        l = Math.floor(i / (cols * 9));
      to.set([(c - 6.5) * cell + (R() - 0.5) * 0.005, 0.012 + r + l * r * 1.5, (q - 4) * cell + (R() - 0.5) * 0.005], i * 3);
    }
    // порядок высыпания: ближние к игроку первыми
    const order = [...Array(N).keys()].sort((a, b) => from[b * 3 + 2] - from[a * 3 + 2]),
      rank = new Float32Array(N);
    order.forEach((i, n) => (rank[i] = n / N));
    this.want = 0;
    T.visible = true;
    return this.clock
      .run(2.6, k => {
        const enter = easeOut(part(k, 0, 0.16)),
          leave = easeInOut(part(k, 0.78, 1));
        T.position.set(at.x, at.y - (1 - enter) * 0.35 - leave * 0.25, at.z + (1 - enter) * 0.4 + leave * 0.75);
        T.rotation.x = 0.22;
        T.updateMatrix();
        this.lean = easeInOut(part(k, 0.05, 0.3)) * (1 - easeInOut(part(k, 0.72, 0.95))) * 0.42;
        this.frame.updateMatrix();
        inv.copy(this.frame.matrix).invert();
        for (let i = 0; i < N; i++) {
          const q = part(k, 0.16 + rank[i] * 0.42, 0.16 + rank[i] * 0.42 + 0.17),
            j = i * 3;
          w.set(to[j], to[j + 1], to[j + 2])
            .applyMatrix4(T.matrix)
            .applyMatrix4(inv);
          const e = q * q * (3 - 2 * q);
          p[j] = lerp(from[j], w.x, e);
          p[j + 1] = lerp(from[j + 1], w.y, q * q) + Math.sin(q * Math.PI) * 0.15;
          p[j + 2] = lerp(from[j + 2], w.z, e);
          if (q > 0 && q < 1) this.sim.q[j + i] += 0.15;
        }
        this.out = { t: k, from, to };
        this.dirty = true;
      })
      .then(() => {
        T.visible = false;
        this.gone = true;
        this.out = null;
        this.dirty = true;
      });
  }
  private m = new THREE.Matrix4();
  private qq = new THREE.Quaternion();
  private vp = new THREE.Vector3();
  private vs = new THREE.Vector3();
  private write() {
    const { p, q, r } = this.sim,
      L = 0.05 + this.lump * 0.6,
      B = this.stars_.mesh;
    for (let i = 0; i < N; i++) {
      const j = i * 3,
        o = i * 4,
        s = this.squash;
      if (this.gone) this.vs.set(0, 0, 0);
      else this.vs.set(1 + s[j] * L, 1 + s[j + 1] * L, 1 + s[j + 2] * L).multiplyScalar(r[i]);
      B.setMatrixAt(
        i,
        this.m.compose(this.vp.set(p[j], p[j + 1], p[j + 2]), this.qq.set(q[o], q[o + 1], q[o + 2], q[o + 3]).normalize(), this.vs),
      );
    }
    B.instanceMatrix.needsUpdate = true;
  }
  update(dt: number) {
    this.omega = follow(this.omega, this.want * 2.9, this.want > 0 ? 2.2 : 1.6, dt);
    if (this.omega < 0.02 && !this.want) this.omega = 0;
    const u = this.stars_.u.uWet;
    u.value = follow(u.value, this.wetTo, 5, dt);
    this.sec.wet(u.value);
    const leaning = this.lean !== this.lastLean;
    if (leaning) {
      this.frame.rotation.x = this.sim.tilt + this.lean;
      this.lastLean = this.lean;
    }
    if (this.omega || leaning) {
      this.angle = (this.angle + this.omega * dt) % TAU;
      if (this.wheel) this.wheel.o.quaternion.copy(this.wheel.q).multiply(this.qq.setFromAxisAngle(UP, -this.angle * 2));
      this.drum.quaternion.copy(this.base);
      // у модели таз висит на раме, у запасной геометрии — внутри наклонной системы
      if (this.lean && this.drum.parent !== this.frame) this.drum.quaternion.premultiply(this.qq.setFromAxisAngle(RIGHT, this.lean));
      this.drum.quaternion.multiply(this.qq.setFromAxisAngle(UP, this.angle));
    }
    if (!this.out && !this.gone && this.sim.step(dt, this.omega)) this.dirty = true;
    if (this.dirty) {
      this.dirty = false;
      this.write();
    }
    this.sec.update(dt);
    this.puffs.update(dt, -0.29, 2.4);
  }
  private lastLean = 0;
}
const UP = new THREE.Vector3(0, 1, 0),
  RIGHT = new THREE.Vector3(1, 0, 0);
/** Профиль стенки таза: почти плоское дно, круглый подъём. */
function wall(r: number) {
  const k = r / 0.4;
  return 0.28 * (0.12 * k * k + 0.88 * Math.pow(k, 4.2));
}
/** Снять профиль с модели лучами сверху по оси. */
function probe(drum: THREE.Object3D, o: THREE.Vector3, q: THREE.Quaternion): Profile {
  const n = 24,
    ray = new THREE.Raycaster(),
    d = new THREE.Vector3(0, -1, 0).applyQuaternion(q),
    h = new Float32Array(n);
  let R = 0.385;
  for (let i = 0; i < n; i++) {
    let best = 0,
      c = 0;
    for (const a of [0.3, 2.4, 4.5]) {
      const r = Math.max(0.004, (R * i) / (n - 1)),
        s = new THREE.Vector3(Math.cos(a) * r, 1, Math.sin(a) * r).applyQuaternion(q).add(o);
      ray.set(s, d);
      const hit = ray.intersectObject(drum, true)[0];
      if (hit) {
        best += 1 - hit.distance;
        c++;
      }
    }
    h[i] = c ? best / c : i ? h[i - 1] : 0;
  }
  return { R, h };
}

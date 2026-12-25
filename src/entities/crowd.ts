// Толпа праздника: стоят у перил, идут и останавливаются, при раскрытиях поднимают головы.
import * as THREE from 'three';
import type { AreaId, Ctx } from '../core/types';
import { BOAT, BRIDGE, Y } from '../core/layout';
import { SEATS } from '../decor/town/boat';
import { bridgeY } from '../world/ground';
import { clamp, follow, rng } from './kit';
import { pack, type Pack, type PersonId } from './figure';
import { aimAt, type Watch } from './sky-watch';
type Path = { axis: 'x' | 'z'; v: number; a: number; b: number };
interface Man {
  kind: PersonId;
  pos: THREE.Vector3;
  yaw: number;
  /** Куда хочет стоять лицом. */
  face: number;
  scale: number;
  phase: number;
  /** Прогулка вдоль оси: скорость, пределы, пауза, время до следующей остановки. */
  walk: (Path & { rest: number; go: number }) | null;
  delay: number;
  look: { yaw: number; pitch: number };
  up: number;
  /** Плавный признак шага. */
  step: number;
}
interface Place {
  area: AreaId;
  men: Man[];
  packs: { p: Pack; at: number[] }[];
  u: { value: number };
  ground(m: Man): number;
}
const aim = { yaw: 0, pitch: 0 },
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  UP = new THREE.Vector3(0, 1, 0),
  S = new THREE.Vector3();
export class Crowd {
  private places: Place[] = [];
  private seed = rng(2024);
  constructor(
    private ctx: Ctx,
    private watch: Watch,
  ) {
    this.street();
    this.bridge();
    this.boat();
  }
  private man(kind: PersonId, x: number, z: number, yaw: number, walk?: Path): Man {
    const r = this.seed;
    return {
      kind,
      pos: new THREE.Vector3(x, 0, z),
      yaw,
      face: yaw,
      scale: 0.95 + r() * 0.1,
      phase: r(),
      walk: walk ? { ...walk, rest: 0, go: 4 + r() * 12 } : null,
      delay: 0.12 + r() * 0.7,
      look: { yaw: 0, pitch: 0 },
      up: 0.6 + r() * 0.4,
      step: 0,
    };
  }
  private add(area: AreaId, men: Man[], ground: Place['ground']) {
    const u = { value: 0 },
      g = this.ctx.group(area),
      packs = [...new Set(men.map(m => m.kind))].map(k => {
        const at = men.map((m, i) => (m.kind === k ? i : -1)).filter(i => i >= 0),
          p = pack(this.ctx, k, at.length, u);
        p.meshes.forEach(m => g.add(m));
        return { p, at };
      }),
      pl = { area, men, packs, u, ground };
    this.places.push(pl);
    this.write(pl);
  }
  private street() {
    const N = Math.PI, // лицом к реке (−Z)
      m = (k: PersonId, x: number, z: number, d = 0) => this.man(k, x, z, N + d),
      w = (k: PersonId, x: number, z: number, v: number, a: number, b: number) =>
        this.man(k, x, z, (v > 0 ? 1 : -1) * (Math.PI / 2), { axis: 'x', v, a, b });
    this.add(
      'street',
      [
        // у перил перед зрителем: просвет в сторону баржи оставлен
        m('person_c', -47.0, -12.95, -0.25),
        m('person_b', -46.35, -13.2, -0.35),
        m('person_f', -45.75, -13.25, -0.1),
        m('person_e', -43.55, -13.25, 0.25),
        m('person_a', -42.95, -13.1, -0.5),
        m('person_d', -39.6, -12.4, -0.3),
        m('person_e', -38.6, -11.7, -0.9),
        m('person_f', -37.9, -11.75, 2.7),
        m('person_b', -35.9, -13.1, -0.2),
        m('person_a', -35.2, -13.2, -0.4),
        m('person_c', -32.6, -13.0, 0),
        m('person_e', -31.9, -13.2, -0.3),
        m('person_d', -29.4, -13.0, -0.2),
        m('person_b', -52.2, -13.1, 0.1),
        m('person_a', -53.0, -12.9, -0.3),
        m('person_f', -53.7, -13.2, 0),
        w('person_b', -40.4, -11.2, 0.55, -57, -19),
        w('person_a', -41.1, -11.35, 0.55, -57, -19),
        w('person_e', -33, -10.7, -0.48, -60, -21),
        w('person_d', -27, -11.9, -0.34, -44, -14),
        w('person_a', -51, -11.6, 0.6, -66, -30),
        w('person_c', -24, -11.1, -0.5, -58, -16),
        w('person_e', -56, -10.9, 0.52, -70, -36),
      ],
      () => Y.street,
    );
  }
  private bridge() {
    const W = -Math.PI / 2 - 0.45, // к барже: на запад и чуть к северу
      x = BRIDGE.x - BRIDGE.w / 2 + 0.55,
      m = (k: PersonId, z: number, d = 0) => this.man(k, x, z, W + d),
      w = (k: PersonId, dx: number, z: number, v: number) =>
        this.man(k, BRIDGE.x + dx, z, v > 0 ? 0 : Math.PI, { axis: 'z', v, a: -190, b: -40 });
    this.add(
      'bridge',
      [
        m('person_e', -94.6, 0.15),
        m('person_a', -93.9, -0.1),
        m('person_b', -103.4, 0.1),
        m('person_c', -104.4, -0.2),
        m('person_d', -106.6, 0.25),
        m('person_f', -107.3, 0),
        m('person_e', -109.5, 0.1),
        m('person_a', -113, -0.1),
        m('person_b', -118, 0.1),
        m('person_c', -124, 0),
        m('person_a', -86, 0),
        m('person_e', -80, 0.2),
        w('person_a', 0.6, -112, 0.5),
        w('person_b', 1.2, -112.4, 0.5),
        w('person_d', -0.4, -132, 0.36),
        w('person_e', 1.4, -70, -0.5),
      ],
      q => bridgeY(q.pos.z),
    );
  }
  private boat() {
    const c = Math.cos(BOAT.yaw),
      s = Math.sin(BOAT.yaw),
      turn = [0.2, -0.3, 0.15, -0.1, 2.2, 2.6];
    this.add(
      'boat',
      SEATS.map(([x, , z], i) =>
        this.man(
          i % 2 ? 'sit_b' : 'sit_a',
          BOAT.x + x * c + z * s,
          BOAT.z - x * s + z * c,
          BOAT.yaw + (z < 3 ? Math.PI : 0.5) + (turn[i] ?? 0),
        ),
      ),
      () => BOAT.y + SEATS[0][1] + 0.05,
    );
  }
  private write(pl: Place) {
    for (const { p, at } of pl.packs) {
      for (let k = 0; k < at.length; k++) {
        const m = pl.men[at[k]];
        m.pos.y = pl.ground(m);
        M.compose(m.pos, Q.setFromAxisAngle(UP, m.yaw), S.setScalar(m.scale));
        for (const q of p.meshes) q.setMatrixAt(k, M);
      }
      for (const q of p.meshes) q.instanceMatrix.needsUpdate = true;
    }
  }
  private live(m: Man, dt: number, t: number) {
    const w = this.watch,
      seen = w.since - m.delay,
      up = seen > 0 && seen < 5.5,
      k = m.walk;
    let step = 0;
    if (k) {
      const dir = k.v > 0 ? 1 : -1,
        ahead = k.axis === 'x' ? (dir * Math.PI) / 2 : dir > 0 ? 0 : Math.PI;
      if (up && w.last.power > 0.35) k.rest = Math.max(k.rest, 2.5 + m.phase * 3);
      if (k.rest > 0) {
        k.rest -= dt;
        if (w.live) m.face = ahead + clamp(aimAt(m.pos, ahead, 1.5, w.last.pos, aim).yaw, -1.5, 1.5) * 0.8;
        if (k.rest <= 0) k.go = 7 + m.phase * 14;
      } else {
        step = 1;
        m.face = ahead;
        m.pos[k.axis] += k.v * dt;
        const c = m.pos[k.axis];
        if (dir > 0 ? c > k.b : c < k.a) k.v = -k.v;
        k.go -= dt;
        if (k.go < 0) k.rest = 2 + m.phase * 4;
      }
    }
    const d = Math.atan2(Math.sin(m.face - m.yaw), Math.cos(m.face - m.yaw)),
      turning = Math.abs(d) > 1e-3;
    if (turning) m.yaw += d * (1 - Math.exp(-dt * 3));
    let y = Math.sin(t * 0.23 + m.phase * 40) * 0.35,
      p = Math.sin(t * 0.31 + m.phase * 17) * 0.06;
    if (up || (w.live && !step)) {
      aimAt(m.pos, m.yaw, 1.5, w.last.pos, aim);
      y = clamp(aim.yaw, -1.05, 1.05);
      p = clamp(aim.pitch + 0.12, 0, 0.62) * (up ? 1 : m.up * 0.7);
    }
    m.look.yaw = follow(m.look.yaw, y, 4.5, dt);
    m.look.pitch = follow(m.look.pitch, p, 4.5, dt);
    m.step = follow(m.step, step, 5, dt);
    return step > 0 || turning;
  }
  update(dt: number, t: number) {
    // днём улица и мост пусты: люди приходят к вечеру
    const dark = this.ctx.env.night > 0.45;
    for (const pl of this.places) {
      if (!this.ctx.group(pl.area).visible) continue;
      for (const { p } of pl.packs) for (const m of p.meshes) m.visible = dark;
      if (!dark) continue;
      pl.u.value = t;
      let moved = false;
      for (const m of pl.men) if (this.live(m, dt, t)) moved = true;
      for (const { p, at } of pl.packs) {
        for (let j = 0; j < at.length; j++) {
          const m = pl.men[at[j]];
          p.anim.setXYZW(j, m.phase, m.step, m.look.yaw, m.look.pitch);
        }
        p.anim.needsUpdate = true;
      }
      if (moved) this.write(pl);
    }
  }
}

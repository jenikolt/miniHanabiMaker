// Ядро огня: пулы, ракеты, расписание. Полёт ракеты и звёзд — одна и та же формула.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { APEX, BARGE, Y } from '../core/layout';
import type { Shell, TailId } from '../game/schema';
import { Pool, S, type Batch } from './batch';
import { Glows, type Source } from './glows';
import { Haze } from './haze';
import { burst } from './shell';
import { CHAR, EMBER, WHITE, ci, gauss, rnd, span } from './palette';
const RK = 0.42; // сопротивление на подъёме
class Rocket {
  on = false;
  t0 = 0;
  T = 2.6;
  tb = 2.6;
  vt = 1;
  from = new THREE.Vector3();
  A = new THREE.Vector3();
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  facing = new THREE.Vector3();
  faced = false;
  shell!: Shell;
  R = 52;
  late = 0;
  density = 1;
  sphere = false;
  smoke = 8;
  bud = 0;
  tail: TailId = 'none';
  lamp: Source | null = null;
  ok: (() => void) | null = null;
  done: (() => void) | null = null;
  /** Траектория: в момент T скорость вверх равна нулю, высота — точно верхняя точка. */
  aim(from: THREE.Vector3, apex: THREE.Vector3, T: number) {
    const e = Math.exp(-RK * T), H = apex.y - from.y,
      q = 1 / (((1 - e) * (1 - e)) / (RK * e) - (T - (1 - e) / RK));
    this.from.copy(from);
    this.T = T;
    this.vt = H * q;
    this.A.set((apex.x - from.x) / (1 - e), (this.vt * (1 - e)) / (RK * e), (apex.z - from.z) / (1 - e));
  }
  at(t: number, out: THREE.Vector3) {
    const e = 1 - Math.exp(-RK * t);
    return out.copy(this.from).addScaledVector(this.A, e).setY(this.from.y + this.A.y * e - this.vt * (t - e / RK));
  }
  speed(t: number, out: THREE.Vector3) {
    const e = Math.exp(-RK * t);
    return out.copy(this.A).multiplyScalar(RK * e).setY(this.A.y * RK * e - this.vt * (1 - e));
  }
}
export interface LaunchOpts {
  shell: Shell;
  from?: THREE.Vector3;
  apex?: THREE.Vector3;
  radius?: number;
  facing?: THREE.Vector3;
  rise?: number;
  density?: number;
  smoke?: number;
  tail?: TailId;
  /** Вспышка и звук выстрела; у связок выстрелы сливаются. */
  quiet?: boolean;
  sphere?: boolean;
}
const v = new THREE.Vector3(), w = new THREE.Vector3();
export class Core {
  now = 0;
  floor = Y.water + 0.05;
  wind = new THREE.Vector3();
  tint = new THREE.Color();
  root = new THREE.Group();
  stars: Pool;
  tails: Pool;
  /** Длинные партии: водопад, комьи звёзд. */
  mass: Pool;
  glows = new Glows();
  haze: Haze;
  private rockets = Array.from({ length: 26 }, () => new Rocket());
  private plan: { t: number; f: () => void; keep: boolean }[] = [];
  constructor(public ctx: Ctx) {
    const l = ctx.quality.level;
    this.root.name = 'fire';
    this.root.userData.dynamic = true;
    ctx.scene.add(this.root);
    this.stars = new Pool(this.root, [8, 9, 17][l], [260, 330, 560][l], [9, 10, 14][l]);
    this.tails = new Pool(this.root, [8, 10, 18][l], [90, 110, 170][l], [12, 14, 22][l]);
    this.mass = new Pool(this.root, 2, [600, 1000, 2200][l], 5);
    this.haze = new Haze(this.root, this.glows.list, [46, 72, 130][l], l > 0);
  }
  /** keep — выполнить и при досрочной очистке неба (обещания). */
  at(sec: number, f: () => void, keep = false) {
    this.plan.push({ t: this.now + sec, f, keep });
  }
  /** Толчок камеры только рядом с мортирами, с задержкой звука. */
  jolt(at: THREE.Vector3, k: number) {
    const { rig, camera } = this.ctx;
    if (rig.pose !== 'barge' && rig.pose !== 'boat') return;
    const d = camera.position.distanceTo(at);
    this.at(d / 340, () => rig.shake(Math.min(0.35, k / (1 + d / 90))));
  }
  launch(o: LaunchOpts) {
    const apex = o.apex ?? w.set(APEX.x, APEX.y, APEX.z),
      from = o.from ?? v.set(BARGE.x + span(-1.5, 1.5), -1.1, BARGE.z + span(-0.6, 0.6)),
      R = o.radius ?? APEX.r,
      fuse = THREE.MathUtils.clamp(o.shell.craft.fuse, 0, 1) * 2 - 1,
      late = Math.abs(fuse) < 0.08 ? 0 : fuse,
      T = o.rise ?? THREE.MathUtils.clamp(2.05 + (apex.y - from.y) * 0.0075, 1.6, 3.2),
      r = this.rockets.find(q => !q.on) ?? this.rockets[0];
    if (r.on) this.finish(r);
    r.on = true;
    r.t0 = this.now;
    r.aim(from, apex, T);
    r.tb = T * (1 + (late < 0 ? 0.3 : 0.3) * late);
    r.late = late;
    r.shell = o.shell;
    r.R = R;
    r.density = o.density ?? 1;
    r.sphere = !!o.sphere;
    r.smoke = o.smoke ?? [5, 7, 11][this.ctx.quality.level];
    r.faced = !!o.facing;
    if (o.facing) r.facing.copy(o.facing);
    r.tail = o.tail ?? o.shell.tail;
    r.bud = 0;
    r.pos.copy(from);
    this.rise(r);
    if (!o.quiet) {
      this.muzzle(from, 1);
      this.ctx.events.emit('lift', { pos: from.clone(), power: Math.min(1, R / APEX.r), whistle: r.tail === 'whistle' });
      this.jolt(from, 0.4);
    }
    const p = new Promise<void>(ok => (r.ok = ok)),
      done = new Promise<void>(ok => (r.done = ok));
    return { burst: p, done };
  }
  private finish(r: Rocket) {
    r.on = false;
    r.ok?.();
    r.done?.();
    r.ok = r.done = null;
    if (r.lamp) r.lamp.on = false;
    r.lamp = null;
  }
  /** Хвост на подъёме. */
  private rise(r: Rocket) {
    const l = this.ctx.quality.level, b = this.tails.take(this.now).begin(this.now, r.from, this.floor), t = r.tail;
    const gold = t === 'gold';
    S.x = S.y = S.z = S.ts = 0;
    S.dx = r.A.x; S.dy = r.A.y; S.dz = r.A.z;
    S.k = RK;
    S.vt = r.vt;
    S.life = r.tb;
    S.t1 = S.t2 = 1e3;
    S.twinkle = 0;
    S.soft = 0;
    S.seed = rnd();
    S.c1 = S.c2 = S.c3 = t === 'silver' || t === 'whistle' ? ci('silver') : t === 'flowers' ? CHAR : EMBER;
    S.size = t === 'none' ? 0.22 : 0.4;
    S.gain = t === 'none' ? 0.5 : t === 'whistle' ? 2.6 : 3.4;
    S.trail = { none: 0.35, silver: 0.75, gold: 1.5, flowers: 0.6, whistle: 1.15 }[t];
    S.tGain = { none: 0.22, silver: 1.5, gold: 2, flowers: 0.9, whistle: 1.5 }[t];
    S.tWidth = { none: 0.12, silver: 0.22, gold: 0.75, flowers: 0.2, whistle: 0.12 }[t];
    S.gold = { none: 1, silver: 0.1, gold: 1, flowers: 0.8, whistle: 0.05 }[t];
    b.u.uSpark.value = 0.12;
    b.put(S);
    if (t === 'whistle') b.u.uSwirl.value.set(0.75, 19);
    else {
      // осыпь: искры отстают от шара и гаснут порознь
      const n = { none: 0, silver: 26, gold: 150, flowers: 14 }[t] * [0.45, 0.6, 1][l];
      for (let i = 0; i < n; i++) {
        const ts = r.tb * Math.sqrt(rnd()) * 0.98;
        r.at(ts, w).sub(r.from);
        S.x = w.x; S.y = w.y; S.z = w.z; S.ts = ts;
        r.speed(ts, w);
        S.k = 3;
        S.dx = gauss() * 0.9 + w.x * 0.05; S.dy = w.y * 0.06 + gauss() * 0.5; S.dz = gauss() * 0.9;
        S.vt = span(2.5, 5);
        S.life = span(0.4, gold ? 1.7 : 0.9);
        S.trail = 0.16;
        S.tWidth = 0.12;
        S.tGain = 0.9;
        S.gold = gold ? 0.8 : 0.1;
        S.size = 0.2;
        S.gain = span(0.8, 2.4);
        S.twinkle = rnd() < 0.5 ? 0.8 : 0;
        S.c1 = S.c2 = S.c3 = gold ? CHAR : ci('silver');
        S.seed = rnd();
        b.put(S);
      }
    }
    if (t === 'flowers') this.buds(r, b);
    b.commit(130);
    if (t !== 'none') {
      const s = (r.lamp = this.glows.take().begin(this.now, r.from, 2.5, r.tb, gold ? 0.13 : 0.07, 0));
      if (gold || t === 'flowers') s.steady(1, 0.55, 0.2);
      else s.steady(0.8, 0.88, 1);
      s.follow = r.pos;
      s.flick = 0.3;
    }
  }
  /** Малые цветы вдоль подъёма. */
  private buds(r: Rocket, b: Batch) {
    const own = r.shell.stars.map(s => s.layers[0]), n = [9, 12, 16][this.ctx.quality.level];
    for (let i = 0; i < 6; i++) {
      const ts = r.tb * (0.3 + i * 0.115);
      r.at(ts, w).sub(r.from);
      const side = i % 2 ? 1 : -1, c = own.length ? ci(own[i % own.length]) : ci('pink'), R = 3.4 + i * 0.35;
      for (let j = 0; j < n; j++) {
        const y = 1 - (2 * (j + 0.5)) / n, q = Math.sqrt(1 - y * y), a = j * 2.39996 + i;
        S.x = w.x + side * 1.8; S.y = w.y; S.z = w.z; S.ts = ts;
        S.dx = Math.cos(a) * q * R + side * 1.5; S.dy = y * R; S.dz = Math.sin(a) * q * R;
        S.k = 3.2; S.vt = 2.4; S.life = span(0.85, 1); S.trail = 0.14; S.tWidth = 0.2; S.tGain = 1; S.gold = 0; S.size = 0.42; S.gain = 4;
        S.twinkle = 0; S.soft = 0.7; S.c1 = S.c2 = S.c3 = c; S.seed = rnd();
        b.put(S);
      }
    }
  }
  /** Вспышка у мортиры: язык пламени, сноп искр, белый дым. */
  muzzle(p: THREE.Vector3, k: number) {
    this.haze.flash(this.now, p, 5 * k, 0.22, 7, 4, 1.7);
    this.haze.flash(this.now, p, 15 * k, 0.4, 0.5, 0.26, 0.09);
    const s = this.glows.take().begin(this.now, p, 5, 0.55, 0.12 * k, 0.5 * k).steady(1, 0.62, 0.28);
    s.vt = 0;
    const b = this.tails.take(this.now).begin(this.now, p, this.floor);
    b.u.uWind.value.copy(this.wind);
    this.cone(b, 0, [16, 24, 40][this.ctx.quality.level], 12 * k, 0.25, CHAR, span(0.4, 0.5));
    b.commit(40);
    for (let i = 0; i < 4; i++)
      this.haze.puff(this.now + i * 0.05, p.x + span(-0.6, 0.6), p.y + 0.6 + i * 1.1, p.z + span(-0.6, 0.6), 0.9, 4.2 + i * 1.2, span(6, 10), 0.3, 0.7);
  }
  /** Сноп искр вверх. */
  cone(b: Batch, ts: number, n: number, h: number, spread: number, c: number, life: number) {
    for (let i = 0; i < n; i++) {
      S.x = gauss() * 0.1; S.y = 0; S.z = gauss() * 0.1; S.ts = ts + rnd() * 0.08;
      const q = span(0.3, 1) * h;
      S.k = 2.6; S.dx = gauss() * spread * q; S.dy = q; S.dz = gauss() * spread * q;
      S.vt = 5; S.life = life * span(0.6, 1.8); S.trail = 0.18; S.tWidth = 0.05; S.tGain = 2; S.gold = 0.7; S.size = 0.05; S.gain = 3;
      S.twinkle = 0; S.soft = 0; S.t1 = S.t2 = 1e3; S.c1 = S.c2 = S.c3 = c; S.seed = rnd();
      b.put(S);
    }
  }
  /** Зритель на барже: сверху сыплются искры и пепел. */
  ember(at: THREE.Vector3, k: number) {
    const c = this.ctx.camera.position;
    if (this.ctx.rig.pose !== 'barge' || Math.hypot(at.x - c.x, at.z - c.z) > 70) return;
    const b = this.tails.take(this.now).begin(this.now, c, this.floor + 1.3), n = [16, 26, 54][this.ctx.quality.level] * Math.min(1, k + 0.3);
    b.u.uWind.value.copy(this.wind).multiplyScalar(0.35);
    b.u.uSpark.value = 0.1;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, d = 1.6 + 11 * rnd();
      S.x = Math.cos(a) * d; S.z = Math.sin(a) * d; S.y = span(3, 14); S.ts = span(0.7, 4.5);
      S.k = 1; S.dx = gauss() * 0.9; S.dz = gauss() * 0.9; S.dy = 0;
      S.vt = span(1.3, 2.8); S.life = span(2, 5); S.trail = 0.1; S.tWidth = 0.012; S.tGain = 0.8; S.gold = 0.6; S.size = span(0.008, 0.02);
      S.gain = span(1, 3.4); S.twinkle = rnd() < 0.35 ? 0.7 : 0; S.soft = 0; S.t1 = S.t2 = 1e3; S.c1 = S.c2 = S.c3 = rnd() < 0.7 ? EMBER : CHAR; S.seed = rnd();
      b.put(S);
    }
    b.commit(40);
  }
  /** Огонёк фитиля. */
  spark(p: THREE.Vector3) {
    this.haze.flash(this.now, p, 0.55, 1.1, 2.4, 1.1, 0.35);
    const s = this.glows.take().begin(this.now, p, 0.6, 1.1, 0.05, 0.04).steady(1, 0.6, 0.25);
    s.vt = 0;
    s.flick = 0.6;
    const b = this.tails.take(this.now).begin(this.now, p, this.floor);
    for (let i = 0; i < 5; i++) this.cone(b, i * 0.18, 9, 0.7, 0.5, WHITE, 0.16);
    b.commit(8);
  }
  update(dt: number) {
    const { env } = this.ctx;
    this.now += dt;
    this.wind.set(0.94, 0, 0.3).multiplyScalar(0.5 + 5 * env.wind);
    for (let i = this.plan.length - 1; i >= 0; i--)
      if (this.plan[i].t <= this.now) {
        const q = this.plan[i];
        this.plan[i] = this.plan[this.plan.length - 1];
        this.plan.pop();
        q.f();
      }
    for (const r of this.rockets) {
      if (!r.on) continue;
      const t = this.now - r.t0;
      if (t < r.tb) {
        r.at(t, r.pos);
        if (r.tail === 'flowers' && r.bud < 6 && t > r.tb * (0.3 + r.bud * 0.115)) {
          r.bud++;
          this.haze.flash(this.now, r.pos, 3, 0.2, 1.6, 1.1, 0.7);
          this.ctx.events.emit('burst', { pos: r.pos.clone(), power: 0.1, color: this.tint.setRGB(1, 0.7, 0.4).clone(), effect: 'botan' });
        }
        continue;
      }
      r.at(r.tb, r.pos);
      r.speed(r.tb, r.vel);
      const b = burst(this, {
        shell: r.shell, at: r.pos, R: r.R, facing: r.faced ? r.facing : undefined, vel: r.vel, late: r.late, density: r.density, smoke: r.smoke, sphere: r.sphere,
      });
      const done = r.done;
      r.done = null;
      this.finish(r);
      if (done) this.at(b.end, done, true);
    }
    this.stars.update(this.now);
    this.tails.update(this.now);
    this.mass.update(this.now);
    this.glows.update(this.now);
    this.haze.update(this.now, env.night, this.wind, dt);
  }
  get active() {
    let n = this.stars.count + this.tails.count + this.mass.count;
    for (const r of this.rockets) if (r.on) n++;
    return n;
  }
  clear() {
    for (const r of this.rockets) if (r.on) this.finish(r);
    // обещания ждущих не должны повиснуть
    const p = this.plan;
    this.plan = [];
    for (const q of p) if (q.keep) q.f();
    for (const pool of [this.stars, this.tails, this.mass]) for (const b of pool.items) b.free();
    this.glows.clear();
    this.haze.clear();
  }
}

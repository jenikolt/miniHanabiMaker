// Честные источники света: каждое раскрытие знает, сколько звёзд какого цвета горит в этот миг. Четыре самых ярких уходят художнику.
import * as THREE from 'three';
import { GLOWS, type Glow } from '../core/types';
import { palette } from './palette';
import type { Draft } from './batch';
const BINS = 40;
class Source {
  on = false;
  t0 = 0;
  dur = 1;
  base = new THREE.Vector3();
  k = 1.7;
  vt = 3;
  R = 52;
  scale = 1;
  flash = 0;
  flick = 0.08;
  floor = -1e4;
  /** Живое положение ракеты; null — облако раскрытия. */
  follow: THREE.Vector3 | null = null;
  table = new Float32Array(BINS * 4);
  // текущее состояние
  pos = new THREE.Vector3();
  p = 0;
  r = 1;
  cr = 1;
  cg = 1;
  cb = 1;
  begin(now: number, at: THREE.Vector3, R: number, dur: number, scale: number, flash: number) {
    this.on = true;
    this.t0 = now;
    this.dur = dur;
    this.base.copy(at);
    this.R = R;
    this.scale = scale;
    this.flash = flash;
    this.flick = 0.08;
    this.k = 1.7;
    this.vt = 3;
    this.floor = -1e4;
    this.follow = null;
    this.table.fill(0);
    return this;
  }
  /** Учесть звезду: вес w — доля полного шара. */
  add(s: Draft, w: number) {
    const T = this.table,
      step = this.dur / BINS,
      a = Math.max(0, Math.floor(s.ts / step)),
      b = Math.min(BINS - 1, Math.floor((s.ts + s.life) / step)),
      blink = 1 - s.twinkle * 0.45;
    for (let i = a; i <= b; i++) {
      const t = Math.max(0, (i + 0.5) * step - s.ts),
        c = palette[t < s.t1 ? s.c1 : t < s.t2 ? s.c2 : s.c3],
        g = palette[11],
        cool = 1 - 0.55 * s.gold * Math.min(1, t / s.life),
        m = w * blink * cool * Math.min(1, Math.max(0, (s.life - t) / 0.25)),
        q = Math.min(0.85, s.gold * 0.9);
      T[i * 4] += (c.x * (1 - q) + g.x * q) * m;
      T[i * 4 + 1] += (c.y * (1 - q) + g.y * q) * m;
      T[i * 4 + 2] += (c.z * (1 - q) + g.z * q) * m;
      T[i * 4 + 3] += m;
    }
  }
  /** Постоянный цвет на всю длительность. */
  steady(r: number, g: number, b: number) {
    for (let i = 0; i < BINS; i++) this.table.set([r, g, b, 1], i * 4);
    return this;
  }
  update(now: number) {
    const t = now - this.t0;
    if (t > this.dur) {
      this.on = false;
      this.p = 0;
      return;
    }
    if (t < 0) {
      this.p = 0;
      return;
    }
    const T = this.table,
      x = Math.min(BINS - 1.001, Math.max(0, (t / this.dur) * BINS - 0.5)),
      i = Math.floor(x),
      f = x - i,
      at = (n: number) => T[i * 4 + n] * (1 - f) + T[i * 4 + 4 + n] * f,
      e = 1 - Math.exp(-this.k * t),
      w = at(3),
      spike = this.flash * Math.exp(-t / 0.085),
      noise = Math.sin(t * 37 + this.t0 * 5) * 0.5 + Math.sin(t * 61.7 + 1) * 0.3 + Math.sin(t * 97.3) * 0.2,
      body = this.scale * w * (0.35 + 0.65 * Math.min(1, t / 0.25)) * (1 + this.flick * noise),
      m = Math.max(1e-5, at(0), at(1), at(2));
    this.p = body + spike;
    const q = spike / Math.max(1e-5, this.p);
    this.cr = (at(0) / m) * (1 - q) + q;
    this.cg = (at(1) / m) * (1 - q) + q * 0.8;
    this.cb = (at(2) / m) * (1 - q) + q * 0.55;
    if (this.follow) {
      this.pos.copy(this.follow);
      this.r = this.R;
    } else {
      this.pos.copy(this.base);
      this.pos.y = Math.max(this.floor, this.base.y - this.vt * (t - e / this.k));
      this.r = 2 + this.R * 0.85 * e;
    }
  }
}
export type { Source };
export class Glows {
  list: Glow[] = Array.from({ length: GLOWS }, () => ({ pos: new THREE.Vector3(), color: new THREE.Color(), power: 0, radius: 1 }));
  private src = Array.from({ length: 28 }, () => new Source());
  take() {
    let best = this.src[0];
    for (const s of this.src) {
      if (!s.on) return s;
      if (s.p < best.p) best = s;
    }
    return best;
  }
  update(now: number) {
    const s = this.src;
    let live = 0;
    for (const q of s)
      if (q.on) {
        q.update(now);
        if (q.p > 0.004) live++;
      }
    // сортировка вставками: порядок почти не меняется между кадрами
    for (let i = 1; i < s.length; i++) {
      const q = s[i], p = q.on ? q.p : -1;
      let j = i - 1;
      while (j >= 0 && (s[j].on ? s[j].p : -1) < p) {
        s[j + 1] = s[j];
        j--;
      }
      s[j + 1] = q;
    }
    for (let i = 0; i < GLOWS; i++) {
      const g = this.list[i], q = s[i];
      if (i >= live) {
        g.power = 0;
        continue;
      }
      g.power = q.p;
      g.pos.copy(q.pos);
      g.color.setRGB(q.cr, q.cg, q.cb, THREE.LinearSRGBColorSpace);
      g.radius = q.r;
    }
    // остальные вливаются в ближайший из четырёх: суммарный свет не теряется
    for (let i = GLOWS; i < live; i++) {
      const q = s[i];
      let g = this.list[0], d = Infinity;
      for (const w of this.list) {
        const e = w.pos.distanceToSquared(q.pos);
        if (e < d) {
          d = e;
          g = w;
        }
      }
      const f = q.p / (g.power + q.p);
      g.pos.lerp(q.pos, f);
      g.color.r += (q.cr - g.color.r) * f;
      g.color.g += (q.cg - g.color.g) * f;
      g.color.b += (q.cb - g.color.b) * f;
      g.radius += Math.sqrt(d) * f * 0.5;
      g.power += q.p * 0.8;
    }
    const l = this.list;
    for (let i = 1; i < GLOWS; i++)
      for (let j = i; j > 0 && l[j].power > l[j - 1].power; j--) {
        const q = l[j];
        l[j] = l[j - 1];
        l[j - 1] = q;
      }
  }
  clear() {
    for (const q of this.src) {
      q.on = false;
      q.p = 0;
    }
    for (const g of this.list) g.power = 0;
  }
}

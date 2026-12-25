// Честные источники света: каждое раскрытие знает, сколько звёзд какого цвета горит в этот миг. Четыре самых ярких уходят художнику.
import * as THREE from 'three';
import { GLOWS, type Glow } from '../core/types';
import { CHAR, PAL, palette } from './palette';
import type { Draft } from './batch';
const BINS = 40;
/** Черновик потока по цветам: шары раскрываются по одному, общий на всех. */
const flux = new Float32Array(BINS * PAL);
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
    flux.fill(0);
    return this;
  }
  /** Учесть звезду: w — доля полного шара, dom — вес в споре за главный цвет (внешний круг важнее). */
  add(s: Draft, w: number, dom = 1) {
    const T = this.table,
      step = this.dur / BINS,
      a = Math.max(0, Math.floor(s.ts / step)),
      b = Math.min(BINS - 1, Math.floor((s.ts + s.life) / step)),
      blink = 1 - s.twinkle * 0.45,
      q = Math.min(0.5, s.gold * 0.55);
    for (let i = a; i <= b; i++) {
      const t = Math.max(0, (i + 0.5) * step - s.ts),
        c = t < s.t1 ? s.c1 : t < s.t2 ? s.c2 : s.c3,
        m = w * blink * (1 - 0.55 * s.gold * Math.min(1, t / s.life)) * Math.min(1, Math.max(0, (s.life - t) / 0.25));
      flux[i * PAL + c] += m * dom * (1 - q);
      flux[i * PAL + CHAR] += m * dom * q;
      T[i * 4 + 3] += m;
    }
  }
  /** Свет берёт цвет главной сейчас партии; остальные подмешиваются не больше чем на четверть, иначе красное с синим зальёт мир лиловым. */
  settle() {
    const T = this.table;
    let was = -1;
    for (let i = 0; i < BINS; i++) {
      const o = i * PAL;
      let top = -1, sum = 0;
      for (let c = 0; c < PAL; c++) {
        const f = flux[o + c];
        sum += f;
        if (f > 0 && (top < 0 || f > flux[o + top])) top = c;
      }
      if (top < 0) continue;
      // равные партии не спорят каждый миг: прежний главный уступает только явному лидеру
      if (was >= 0 && flux[o + was] > flux[o + top] * 0.85) top = was;
      was = top;
      const rest = sum - flux[o + top], k = rest > 0 ? Math.min(0.25, rest / sum) : 0, main = palette[top], mm = Math.max(main.x, main.y, main.z);
      let r = 0, g = 0, b = 0;
      for (let c = 0; c < PAL; c++) {
        if (c === top) continue;
        const f = flux[o + c] / Math.max(1e-6, rest), p = palette[c], m = Math.max(p.x, p.y, p.z);
        r += (p.x / m) * f;
        g += (p.y / m) * f;
        b += (p.z / m) * f;
      }
      T[i * 4] = (main.x / mm) * (1 - k) + r * k;
      T[i * 4 + 1] = (main.y / mm) * (1 - k) + g * k;
      T[i * 4 + 2] = (main.z / mm) * (1 - k) + b * k;
    }
    // за последней звездой цвет держится, гаснет только сила
    for (let i = 1; i < BINS; i++) if (T[i * 4 + 3] <= 0) T.copyWithin(i * 4, i * 4 - 4, i * 4 - 1);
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
      spike = this.flash * Math.exp(-t / 0.045),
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
      g.color.r += (q.cr - g.color.r) * Math.min(0.25, f);
      g.color.g += (q.cg - g.color.g) * Math.min(0.25, f);
      g.color.b += (q.cb - g.color.b) * Math.min(0.25, f);
      g.radius += Math.min(60, Math.sqrt(d)) * f * 0.4;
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

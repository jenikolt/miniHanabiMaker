// Пересыпание звёзд в наклонном тазу: 150 шариков, простая позиционная модель без библиотек (~40 мкс на подшаг).
import { rng } from './kit';
/** Профиль чаши таза: высота стенки от радиуса, таблицей. */
export interface Profile {
  R: number;
  h: Float32Array; // h[i] при r = R·i/(n−1)
}
const sample = (p: Profile, r: number) => {
  const q = Math.min(0.999, Math.max(0, r / p.R)) * (p.h.length - 1),
    i = Math.floor(q);
  return p.h[i] + (p.h[i + 1] - p.h[i]) * (q - i);
};
export class PanSim {
  p: Float32Array;
  q: Float32Array; // повороты
  r: Float32Array;
  private old: Float32Array;
  private v: Float32Array;
  asleep = false;
  private calm = 0;
  constructor(
    public n: number,
    public profile: Profile,
    public tilt: number,
  ) {
    this.p = new Float32Array(n * 3);
    this.old = new Float32Array(n * 3);
    this.v = new Float32Array(n * 3);
    this.q = new Float32Array(n * 4);
    this.r = new Float32Array(n).fill(0.01);
    this.scatter();
  }
  scatter() {
    const R = rng(77);
    for (let i = 0; i < this.n; i++) {
      const a = R() * 6.283,
        d = Math.sqrt(R()) * 0.2,
        x = Math.cos(a) * d,
        z = 0.1 + Math.sin(a) * d * 0.8;
      this.p.set([x, sample(this.profile, Math.hypot(x, z)) + 0.02 + R() * 0.12, z], i * 3);
      this.v.fill(0, i * 3, i * 3 + 3);
      const b = [R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5],
        l = Math.hypot(...b) || 1;
      this.q.set(
        b.map(w => w / l),
        i * 4,
      );
    }
    this.wake();
  }
  wake() {
    this.asleep = false;
    this.calm = 0;
  }
  /** omega — скорость таза, рад/с. */
  step(dt: number, omega: number) {
    if (this.asleep && Math.abs(omega) < 0.02) return false;
    this.asleep = false;
    const sub = dt > 0.02 ? 3 : 2,
      h = dt / sub;
    let move = 0;
    for (let s = 0; s < sub; s++) move = this.sub(h, omega);
    if (Math.abs(omega) < 0.02 && move < 0.012) {
      this.calm += dt;
      if (this.calm > 0.7) this.asleep = true;
    } else this.calm = 0;
    return true;
  }
  private sub(h: number, omega: number) {
    const { p, old, v, r, n, profile } = this,
      G = 6.5,
      gy = -Math.cos(this.tilt) * G,
      gz = Math.sin(this.tilt) * G;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      v[j + 1] += gy * h;
      v[j + 2] += gz * h;
      old[j] = p[j];
      old[j + 1] = p[j + 1];
      old[j + 2] = p[j + 2];
      p[j] += v[j] * h;
      p[j + 1] += v[j + 1] * h;
      p[j + 2] += v[j + 2] * h;
    }
    // столкновения пар
    for (let i = 0; i < n; i++) {
      const j = i * 3,
        ri = r[i];
      let x = p[j],
        y = p[j + 1],
        z = p[j + 2];
      for (let m = i + 1; m < n; m++) {
        const k = m * 3,
          d = ri + r[m],
          dx = p[k] - x;
        if (dx > d || dx < -d) continue;
        const dz = p[k + 2] - z;
        if (dz > d || dz < -d) continue;
        const dy = p[k + 1] - y,
          l2 = dx * dx + dy * dy + dz * dz;
        if (l2 >= d * d || l2 < 1e-10) continue;
        const l = Math.sqrt(l2),
          c = ((d - l) / l) * 0.46;
        x -= dx * c;
        y -= dy * c;
        z -= dz * c;
        p[k] += dx * c;
        p[k + 1] += dy * c;
        p[k + 2] += dz * c;
      }
      p[j] = x;
      p[j + 1] = y;
      p[j + 2] = z;
    }
    let move = 0;
    for (let i = 0; i < n; i++) {
      const j = i * 3,
        ri = r[i];
      let d = Math.hypot(p[j], p[j + 2]),
        touch = false;
      const lim = profile.R - ri * 0.8;
      if (d > lim) {
        p[j] *= lim / d;
        p[j + 2] *= lim / d;
        d = lim;
      }
      const e = 0.012,
        f = sample(profile, d),
        sl = (sample(profile, d + e) - sample(profile, Math.max(0, d - e))) / (d > e ? 2 * e : d + e),
        il = 1 / Math.sqrt(1 + sl * sl),
        gap = (p[j + 1] - f) * il - ri;
      const nx = d > 1e-4 ? (-sl * il * p[j]) / d : 0,
        nz = d > 1e-4 ? (-sl * il * p[j + 2]) / d : 0,
        ny = il;
      if (gap < 0) {
        p[j] -= nx * gap;
        p[j + 1] -= ny * gap;
        p[j + 2] -= nz * gap;
        touch = true;
      }
      let vx = (p[j] - old[j]) / h,
        vy = (p[j + 1] - old[j + 1]) / h,
        vz = (p[j + 2] - old[j + 2]) / h;
      const sx = omega * p[j + 2],
        sz = -omega * p[j];
      // у стенки трение тянет звезду вверх вместе с тазом, поверх кучи она скатывается свободно
      const mu = 1 - Math.exp(-h * (touch ? 9 : 1.4));
      if (touch) {
        const vn = vx * nx + vy * ny + vz * nz;
        if (vn > 0) {
          vx -= nx * vn;
          vy -= ny * vn;
          vz -= nz * vn;
        }
        vx += (sx - vx) * mu;
        vz += (sz - vz) * mu;
      } else {
        vx += (sx * 0.4 - vx) * mu;
        vz += (sz * 0.4 - vz) * mu;
      }
      const sp = Math.hypot(vx, vy, vz);
      if (sp > 2.2) {
        vx *= 2.2 / sp;
        vy *= 2.2 / sp;
        vz *= 2.2 / sp;
      }
      v[j] = vx;
      v[j + 1] = vy;
      v[j + 2] = vz;
      move = Math.max(move, Math.min(sp, 1) * 0.3);
      // качение: ось = нормаль × относительная скорость
      const rx = vx - (touch ? sx : 0),
        ry = vy,
        rz = vz - (touch ? sz : 0),
        ax = ny * rz - nz * ry,
        ay = nz * rx - nx * rz + (touch ? omega * ri : 0),
        az = nx * ry - ny * rx,
        k = (h * 0.5) / ri,
        o = i * 4,
        q = this.q,
        a = q[o],
        b = q[o + 1],
        c = q[o + 2],
        w = q[o + 3];
      q[o] = a + k * (ax * w + ay * c - az * b);
      q[o + 1] = b + k * (ay * w + az * a - ax * c);
      q[o + 2] = c + k * (az * w + ax * b - ay * a);
      q[o + 3] = w - k * (ax * a + ay * b + az * c);
      const il2 = 1 / Math.hypot(q[o], q[o + 1], q[o + 2], q[o + 3]);
      q[o] *= il2;
      q[o + 1] *= il2;
      q[o + 2] *= il2;
      q[o + 3] *= il2;
    }
    return move;
  }
}

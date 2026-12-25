// Куда смотрят живые: последнее раскрытие, сила и время. Общий слушатель событий огня.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
export interface Boom {
  pos: THREE.Vector3;
  power: number;
  /** Время сцены: вспышка и приход звука к точке (0, 0, 0). */
  at: number;
}
export class Watch {
  last: Boom = { pos: new THREE.Vector3(0, 72, -210), power: 0, at: -99 };
  /** Подъём: взгляд следует за шаром. */
  lift = -99;
  now = 0;
  count = 0;
  private subs: ((b: Boom) => void)[] = [];
  constructor(ctx: Ctx) {
    ctx.events.on('burst', e => {
      if (e.power < 0.15) return;
      const b = this.last;
      // мелкие вспышки не перебивают взгляд на большое раскрытие
      if (this.now - b.at < 0.8 && e.power < b.power * 0.7) return;
      b.pos.copy(e.pos);
      b.power = e.power;
      b.at = this.now;
      this.count++;
      this.subs.forEach(f => f(b));
    });
    ctx.events.on('lift', () => (this.lift = this.now));
  }
  on(f: (b: Boom) => void) {
    this.subs.push(f);
  }
  update(dt: number) {
    this.now += dt;
  }
  /** Секунд с последнего раскрытия. */
  get since() {
    return this.now - this.last.at;
  }
  /** Идёт представление: недавно был подъём или раскрытие. */
  get live() {
    return this.since < 9 || this.now - this.lift < 6;
  }
}
/** Поворот головы к точке относительно тела: [рыскание, тангаж вверх]. */
export function aimAt(from: THREE.Vector3, yaw: number, eye: number, to: THREE.Vector3, o: { yaw: number; pitch: number }) {
  const dx = to.x - from.x,
    dz = to.z - from.z,
    d = Math.hypot(dx, dz) || 1e-3;
  let y = Math.atan2(dx, dz) - yaw;
  y = Math.atan2(Math.sin(y), Math.cos(y));
  o.yaw = y;
  o.pitch = Math.atan2(to.y - from.y - eye, d);
  return o;
}

// Фон места: петли плавно сменяются вслед за позой и часом, поверх — редкие живые звуки.
import type { Ctx, PoseId } from '../core/types';
import { rnd, Loop, type Engine, type P3 } from './engine';
type Place = 'room' | 'engawa' | 'window' | 'street' | 'hill' | 'roofs' | 'bridge' | 'boat' | 'barge';
type Layer = 'cicada' | 'birds' | 'river' | 'lap' | 'crickets' | 'frogs' | 'crowd' | 'sizzle' | 'grass' | 'clock';
/** Громкость: день, закат, ночь. */
type Den = readonly [number, number, number];
const placeOf = (p: PoseId): Place =>
    p === 'engawa' || p === 'window' || p === 'street' || p === 'hill' || p === 'roofs' || p === 'bridge' || p === 'boat' || p === 'barge'
      ? p
      : 'room',
  no: Den = [0, 0, 0];
const MIX: Record<Place, Partial<Record<Layer, Den>>> = {
  // день: цикады стеной за верандой, вода; вечером их сменяют сверчки и лягушки, с набережной доносится праздник
  room: {
    cicada: [0.34, 0.12, 0],
    birds: [0.3, 0.1, 0],
    river: [0.2, 0.26, 0.24],
    crickets: [0, 0.26, 0.3],
    frogs: [0, 0.12, 0.2],
    crowd: [0, 0.05, 0.1],
    clock: [0.2, 0.22, 0.2],
  },
  engawa: {
    cicada: [0.55, 0.2, 0],
    birds: [0.42, 0.14, 0],
    river: [0.42, 0.45, 0.42],
    crickets: [0, 0.4, 0.45],
    frogs: [0, 0.2, 0.3],
    crowd: [0, 0.08, 0.16],
    grass: [0.12, 0.12, 0.08],
  },
  window: {
    cicada: [0.42, 0.15, 0],
    birds: [0.35, 0.1, 0],
    river: [0.36, 0.4, 0.36],
    crickets: [0, 0.34, 0.4],
    frogs: [0, 0.18, 0.26],
    crowd: [0, 0.08, 0.15],
    clock: [0.12, 0.13, 0.12],
  },
  street: {
    cicada: [0.3, 0.08, 0],
    birds: [0.2, 0, 0],
    river: [0.12, 0.1, 0.1],
    lap: [0.12, 0.12, 0.12],
    crickets: [0, 0.05, 0.06],
    crowd: [0.2, 0.8, 0.9],
    sizzle: [0.15, 0.42, 0.42],
  },
  hill: {
    cicada: [0.4, 0.15, 0],
    birds: [0.35, 0.05, 0],
    crickets: [0.05, 0.6, 0.7],
    frogs: [0, 0.1, 0.14],
    grass: [0.4, 0.4, 0.4],
    crowd: [0.03, 0.08, 0.11],
  },
  roofs: { cicada: [0.22, 0.06, 0], birds: [0.35, 0.05, 0], crickets: [0, 0.24, 0.28], grass: [0.26, 0.3, 0.3], crowd: [0.06, 0.2, 0.24] },
  bridge: {
    cicada: [0.14, 0.03, 0],
    birds: [0.2, 0, 0],
    river: [0.42, 0.44, 0.44],
    lap: [0.35, 0.36, 0.36],
    grass: [0.16, 0.2, 0.2],
    crowd: [0.1, 0.3, 0.34],
    crickets: [0, 0.05, 0.07],
  },
  boat: { birds: [0.16, 0, 0], river: [0.2, 0.2, 0.2], lap: [0.85, 0.85, 0.85], crowd: [0.05, 0.14, 0.18], grass: [0.06, 0.08, 0.08] },
  barge: { birds: [0.16, 0, 0], river: [0.24, 0.24, 0.24], lap: [0.7, 0.7, 0.7], grass: [0.3, 0.34, 0.34], crowd: [0, 0.03, 0.05] },
};
/** Проём, стены и расстояние: срез верхов для всего, что снаружи. */
const WALL: Record<Place, number> = {
  room: 4200,
  engawa: 15000,
  window: 9000,
  street: 17000,
  hill: 14000,
  roofs: 9000,
  bridge: 16000,
  boat: 15000,
  barge: 16000,
};
/** Редкие звуки: имя, пауза от и до (с), громкость, час (от и до), где. */
interface Rare {
  cell: string;
  set?: 'craft';
  every: [number, number];
  level: number;
  night?: [number, number];
  at?: P3 | 'near' | 'far';
  inside?: boolean;
  lp?: number;
}
const FURIN = { x: 2.3, y: 2.3, z: -4.2 },
  chime = (level: number): Rare => ({ cell: 'windChime', set: 'craft', every: [5, 16], level, at: FURIN }),
  dog: Rare = { cell: 'dog', every: [35, 90], level: 0.12, night: [0.4, 1], at: 'far', lp: 1600 };
const RARE: Record<Place, Rare[]> = {
  room: [
    chime(0.16),
    { cell: 'creak', every: [18, 50], level: 0.13, at: 'near', inside: true },
    { cell: 'swallow', every: [14, 40], level: 0.14, night: [0, 0.45], at: 'far' },
    { cell: 'plop', every: [30, 80], level: 0.12, at: { x: 1, y: -4, z: -22 } },
    dog,
  ],
  engawa: [
    chime(0.26),
    { cell: 'swallow', every: [9, 28], level: 0.22, night: [0, 0.45], at: 'far' },
    { cell: 'plop', every: [18, 50], level: 0.22, at: { x: 2, y: -4, z: -20 } },
    dog,
  ],
  window: [
    chime(0.2),
    { cell: 'creak', every: [25, 70], level: 0.1, at: 'near', inside: true },
    { cell: 'plop', every: [20, 60], level: 0.18, at: { x: 2, y: -4, z: -20 } },
    dog,
  ],
  street: [
    { cell: 'geta', every: [1.6, 5], level: 0.34, at: 'near' },
    { cell: 'chatter', every: [6, 16], level: 0.3, night: [0.3, 1], at: 'near' },
    { cell: 'cup', every: [8, 24], level: 0.12, night: [0.3, 1], at: 'near' },
  ],
  hill: [
    { cell: 'suzumushi', every: [5, 14], level: 0.2, night: [0.4, 1], at: 'near' },
    { ...dog, level: 0.16 },
    { cell: 'swallow', every: [12, 30], level: 0.16, night: [0, 0.4], at: 'far' },
  ],
  roofs: [
    { ...dog, level: 0.18 },
    { cell: 'creak', every: [20, 60], level: 0.08, at: 'near' },
    { cell: 'swallow', every: [8, 24], level: 0.2, night: [0, 0.4], at: 'far' },
  ],
  bridge: [
    { cell: 'plank', every: [1.8, 6], level: 0.28, at: 'near' },
    { cell: 'plop', every: [20, 50], level: 0.18, at: 'far' },
    { cell: 'chatter', every: [12, 30], level: 0.16, night: [0.3, 1], at: 'near' },
  ],
  boat: [
    { cell: 'cup', every: [4, 13], level: 0.3, at: 'near' },
    { cell: 'hull', every: [6, 18], level: 0.26, at: 'near' },
    { cell: 'chatter', every: [9, 22], level: 0.18, at: 'near' },
    { cell: 'plop', every: [14, 40], level: 0.2, at: 'near' },
  ],
  barge: [
    { cell: 'hull', every: [7, 20], level: 0.28, at: 'near' },
    { cell: 'plop', every: [16, 40], level: 0.2, at: 'near' },
  ],
};
export class Places {
  private loops: Record<Layer, Loop>;
  private place: Place = 'room';
  private night = -1;
  private wait: number[] = [];
  private tick = 0;
  private gust = 0;
  constructor(
    private e: Engine,
    private ctx: Ctx,
  ) {
    const out = e.outside,
      L = (name: Layer, o: Partial<ConstructorParameters<typeof Loop>[2]> = {}) =>
        new Loop(e, name, { to: out, fade: 1.1, hz: 32000, ...o });
    this.loops = {
      cicada: L('cicada', { hz: 32000, wide: true }),
      birds: L('birds', { wide: true }),
      river: L('river', { hz: 24000, wide: true }),
      lap: L('lap', { wide: true }),
      crickets: L('crickets', { wide: true }),
      frogs: L('frogs', { hz: 24000, pos: { x: -14, y: -3.5, z: -18 } }),
      crowd: L('crowd', { hz: 24000, wide: true }),
      sizzle: L('sizzle', { pos: { x: -43, y: 0, z: -8.7 } }),
      grass: L('grass', { hz: 24000, wide: true }),
      clock: L('clock', { to: e.inside, hz: 24000, pos: { x: 3.4, y: 1.9, z: 2.8 } }),
    };
    this.seat('room');
  }
  pose(p: PoseId) {
    const n = placeOf(p);
    if (n !== this.place) this.seat(n);
  }
  private seat(n: Place) {
    this.place = n;
    this.night = -1;
    this.wait = RARE[n].map(r => rnd(r.every[0] * 0.3, r.every[1]));
    this.e.outside.frequency.setTargetAtTime(WALL[n], this.e.now, 0.4);
  }
  frame(dt: number) {
    const { night, wind } = this.ctx.env;
    // порывы: медленная волна поверх общего ветра
    this.gust += dt;
    const blow = wind * (0.75 + 0.35 * Math.sin(this.gust * 0.37) + 0.25 * Math.sin(this.gust * 0.93 + 1));
    if ((this.tick += dt) > 0.12) {
      this.tick = 0;
      if (Math.abs(night - this.night) > 0.02 || this.night < 0) this.level(night);
      this.loops.frogs.look();
      this.loops.sizzle.look();
      this.loops.clock.look();
      const g = MIX[this.place].grass;
      if (g) this.loops.grass.set(at(g, night) * (0.45 + 1.1 * blow), 0.6);
    }
    const list = RARE[this.place];
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      // фурин звенит чаще и громче на ветру
      if ((this.wait[i] -= r.cell === 'windChime' ? dt * (0.3 + 2.2 * blow) : dt) > 0) continue;
      this.wait[i] = rnd(r.every[0], r.every[1]);
      if (r.night && (night < r.night[0] || night > r.night[1])) continue;
      this.ring(r, r.cell === 'windChime' ? 0.6 + 0.8 * blow : rnd(0.6, 1.1));
    }
  }
  private ring(r: Rare, k: number) {
    const e = this.e;
    let pan = rnd(-0.8, 0.8);
    if (typeof r.at === 'object') pan = e.side(r.at);
    e.shot({
      set: r.set ?? 'place',
      cell: r.cell,
      group: 'place',
      bus: r.inside ? e.inside : e.outside,
      level: r.level * k,
      pan,
      lp: r.lp,
      rate: rnd(0.94, 1.06),
    });
  }
  private level(night: number) {
    this.night = night;
    const m = MIX[this.place];
    for (const k in this.loops) if (k !== 'grass' || !m.grass) this.loops[k as Layer].set(at(m[k as Layer] ?? no, night));
  }
}
const at = (d: Den, n: number) => (n < 0.5 ? d[0] + (d[1] - d[0]) * n * 2 : d[1] + (d[2] - d[1]) * (n * 2 - 1));

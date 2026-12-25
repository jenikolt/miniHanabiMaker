// Залп: удар мортиры, подъём, раскрытие, раскат, шипение и треск. Звук приходит со скоростью 340 м/с, характер зависит от места.
import type { Ctx, Events, PoseId } from '../core/types';
import { clamp, rnd, type Engine, type P3 } from './engine';
/** Как слышно залп с этого места. */
interface Ear {
  /** Громкость слоёв. */
  boom: number;
  crack: number;
  roll: number;
  fizz: number;
  mortar: number;
  rise: number;
  whistle: number;
  /** Срез верхов: стены, расстояние. */
  lp: number;
  /** Низ полки: на барже бьёт в грудь, дб. */
  bass: number;
  rattle: number;
  /** До какого уровня падает фон при сильном ударе. */
  duck: number;
  ring: number;
}
const EARS = {
  // за бумажными стенами, проём открыт: удар есть, верха нет, дрожат рамы
  room: {
    boom: 0.62,
    crack: 0.16,
    roll: 0.42,
    fizz: 0.12,
    mortar: 0.22,
    rise: 0.08,
    whistle: 0.3,
    lp: 2300,
    bass: 2,
    rattle: 1,
    duck: 0.5,
    ring: 0,
  },
  engawa: {
    boom: 0.78,
    crack: 0.4,
    roll: 0.5,
    fizz: 0.3,
    mortar: 0.32,
    rise: 0.14,
    whistle: 0.42,
    lp: 6000,
    bass: 1,
    rattle: 0.5,
    duck: 0.45,
    ring: 0,
  },
  street: {
    boom: 0.8,
    crack: 0.5,
    roll: 0.42,
    fizz: 0.34,
    mortar: 0.36,
    rise: 0.16,
    whistle: 0.48,
    lp: 7000,
    bass: 1,
    rattle: 0,
    duck: 0.42,
    ring: 0,
  },
  // далёкий мягкий раскат по долине
  hill: {
    boom: 0.52,
    crack: 0.11,
    roll: 0.9,
    fizz: 0.12,
    mortar: 0.16,
    rise: 0.04,
    whistle: 0.28,
    lp: 1500,
    bass: 2,
    rattle: 0,
    duck: 0.68,
    ring: 0,
  },
  roofs: {
    boom: 0.56,
    crack: 0.16,
    roll: 0.82,
    fizz: 0.14,
    mortar: 0.18,
    rise: 0.05,
    whistle: 0.3,
    lp: 2100,
    bass: 2,
    rattle: 0.12,
    duck: 0.62,
    ring: 0,
  },
  bridge: {
    boom: 0.84,
    crack: 0.52,
    roll: 0.62,
    fizz: 0.4,
    mortar: 0.42,
    rise: 0.2,
    whistle: 0.5,
    lp: 7000,
    bass: 1,
    rattle: 0,
    duck: 0.42,
    ring: 0,
  },
  boat: {
    boom: 0.88,
    crack: 0.6,
    roll: 0.7,
    fizz: 0.48,
    mortar: 0.46,
    rise: 0.24,
    whistle: 0.52,
    lp: 8500,
    bass: 2,
    rattle: 0.16,
    duck: 0.38,
    ring: 0,
  },
  // под самыми мортирами: резко, в грудь, потом звон тишины
  barge: {
    boom: 1,
    crack: 1,
    roll: 0.5,
    fizz: 0.75,
    mortar: 1,
    rise: 0.6,
    whistle: 0.7,
    lp: 17000,
    bass: 5,
    rattle: 0,
    duck: 0.16,
    ring: 1,
  },
} satisfies Record<string, Ear>;
export const earOf = (p: PoseId): keyof typeof EARS => (p === 'engawa' ? 'engawa' : p in EARS ? (p as keyof typeof EARS) : 'room');
const SOUND = 340,
  /** Мельче — хлопок, а не раскрытие. */
  POP = 0.42;
export class FireSound {
  private ear: Ear = EARS.room;
  private lp: BiquadFilterNode;
  private shelf: BiquadFilterNode;
  private body: AudioNode;
  /** Сколько грохота накопилось: чем больше, тем тише и суше каждый следующий удар. */
  private load = 0;
  private loadAt = 0;
  private lastRoll = -9;
  private lastRattle = -9;
  private lastRing = -99;
  private last = { boom: [-9, 0], crack: [-9, 0], lift: [-9, 0] };
  /** Удары в пути: когда дойдут, фон приглушится. */
  private wave = Array.from({ length: 12 }, () => ({ at: -1, k: 1 }));
  constructor(
    private e: Engine,
    private ctx: Ctx,
  ) {
    this.shelf = e.filter(110, e.fire, 'lowshelf');
    this.lp = e.filter(this.ear.lp, this.shelf);
    this.body = this.lp;
    if (e.phone) {
      // динамик телефона не играет ниже 200 Гц: басу незачем занимать запас, а «грудь» удара поднимаем там, где её слышно
      const mid = e.filter(330, this.lp, 'peaking');
      mid.Q.value = 0.7;
      mid.gain.value = 6;
      this.body = e.filter(60, mid, 'highpass');
    }
    this.shelf.gain.value = this.ear.bass;
  }
  place(p: PoseId) {
    const ear = EARS[earOf(p)] as Ear;
    if (ear === this.ear) return;
    this.ear = ear;
    this.lp.frequency.setTargetAtTime(ear.lp, this.e.now, 0.25);
    this.shelf.gain.setTargetAtTime(ear.bass, this.e.now, 0.25);
  }
  /** Каждый кадр: волны дошли — фон притих. */
  frame() {
    const now = this.e.now;
    for (const w of this.wave)
      if (w.at >= 0 && now >= w.at) {
        w.at = -1;
        this.e.hush(w.k);
      }
  }
  private when(p: P3) {
    const d = this.e.dist(p);
    return { d, at: this.e.now + d / SOUND, near: clamp((130 / Math.max(45, d)) ** 0.65, 0.4, 1.7) };
  }
  /** Второй удар в те же 45 мс не слышен отдельно: пропускаем тот, что тише. */
  private merged(k: 'boom' | 'crack' | 'lift', at: number, level: number, gap = 0.045) {
    const l = this.last[k];
    if (Math.abs(at - l[0]) < gap && level <= l[1] * 1.15) return true;
    l[0] = at;
    l[1] = level;
    return false;
  }
  lift(o: Events['lift']) {
    const e = this.e,
      ear = this.ear,
      { at, near } = this.when(o.pos),
      p = clamp(o.power, 0.05, 1.5),
      pan = e.side(o.pos, 0.6),
      thump = ear.mortar * near * (0.35 + 0.65 * p);
    if (!this.merged('lift', at, thump, 0.06)) {
      e.shot({
        set: 'fire',
        cell: 'mortar',
        group: 'lift',
        bus: this.body,
        level: thump,
        at,
        pan,
        rate: rnd(0.9, 1.12) * (1.12 - 0.16 * p),
      });
      if (thump > 0.75) this.push(at, 0.45);
    }
    if (o.whistle)
      e.shot({
        set: 'fire',
        cell: 'whistle',
        group: 'lift',
        bus: this.body,
        level: ear.whistle * near * 0.8,
        at: at + 0.12,
        pan,
        rate: rnd(0.92, 1.08),
      });
    const air = ear.rise * near * (0.4 + 0.6 * p);
    if (air > 0.05 && e.busy('lift') < 4)
      e.shot({ set: 'fire', cell: 'rise', group: 'lift', bus: this.body, level: air, at: at + 0.04, pan: pan * 0.7, rate: rnd(0.85, 1.1) });
  }
  burst(o: Events['burst']) {
    const e = this.e,
      ear = this.ear,
      { at, near } = this.when(o.pos),
      now = e.now,
      p = clamp(o.power, 0.05, 1.6),
      side = e.side(o.pos, 0.7);
    this.load = this.load * Math.exp(-(now - this.loadAt) / 1.3) + p;
    this.loadAt = now;
    const thin = 1 / (1 + 0.3 * Math.max(0, this.load - 1.3)),
      big = p >= POP,
      boom = ear.boom * near * p ** 0.75 * (big ? 1 : 0.6) * (0.45 + 0.55 * thin),
      crack = ear.crack * near * (0.3 + 0.7 * p) * (0.7 + 0.3 * thin);
    if (!this.merged('boom', at, boom))
      e.shot({
        set: 'fire',
        cell: 'boom',
        group: 'boom',
        bus: this.body,
        level: boom,
        at,
        pan: side * 0.6,
        // большой шар ниже голосом
        rate: rnd(0.93, 1.07) * (big ? 1.16 - 0.24 * Math.min(1.2, p) : 1.5 - 0.5 * p),
      });
    if (crack > 0.04 && !this.merged('crack', at, crack))
      e.shot({ set: 'fire', cell: 'crack', group: 'crack', bus: this.body, level: crack * 0.8, at, pan: side, rate: rnd(0.86, 1.16) });
    if (big) {
      const roll = ear.roll * near ** 0.5 * p ** 0.8 * thin;
      if (roll > 0.05 && at - this.lastRoll > (this.load > 3 ? 1.3 : 0.45)) {
        this.lastRoll = at;
        // эхо отвечает с другой стороны долины
        e.shot({
          set: 'fire',
          cell: 'roll',
          group: 'roll',
          bus: this.body,
          level: roll,
          at: at + 0.1,
          pan: -Math.sign(side || rnd(-1, 1)) * rnd(0.15, 0.5),
          rate: rnd(0.86, 1.12),
        });
      }
      const long =
        o.effect === 'kamuro' ? 4.2 : o.effect === 'kiku' ? 2.4 : o.effect === 'glitter' ? 2.8 : o.effect === 'crackle' ? 1.2 : 0;
      if (long && ear.fizz * near > 0.05)
        e.shot({
          set: 'fire',
          cell: 'fizz',
          group: 'fizz',
          bus: this.body,
          level: ear.fizz * near * (0.5 + 0.5 * p) * (0.5 + 0.5 * thin) * (o.effect === 'kamuro' ? 0.85 : 0.6),
          at: at + 0.25,
          pan: side * 0.4,
          rate: rnd(0.85, 1.05),
          sec: long,
          fadeIn: 0.5,
          fadeOut: long * 0.75,
        });
      if (o.effect === 'glitter') this.crackle({ pos: o.pos, power: p * 0.35, sec: 1.8 }, 0.7);
      this.push(at, 1 - (1 - ear.duck) * clamp(near * p, 0, 1));
      if (ear.rattle && p * near > 0.35 && at - this.lastRattle > 0.9) {
        this.lastRattle = at;
        e.shot({
          set: 'fire',
          cell: 'rattle',
          group: 'place',
          bus: e.inside,
          level: ear.rattle * clamp(p * near, 0, 1.2) * 0.5,
          at: at + 0.035,
          pan: rnd(-0.7, 0.7),
          rate: rnd(0.9, 1.1),
        });
      }
      if (ear.ring && p > 0.7 && at - this.lastRing > 9) {
        this.lastRing = at;
        e.shot({
          set: 'fire',
          cell: 'ring',
          group: 'place',
          bus: e.flat,
          level: 0.55 * clamp(p, 0, 1),
          at: at + 0.12,
          rate: rnd(0.97, 1.03),
        });
      }
    }
  }
  crackle(o: Events['crackle'], wait = 0) {
    const e = this.e,
      ear = this.ear,
      { at, near } = this.when(o.pos),
      level = (0.18 + 0.82 * ear.crack) * near * (0.35 + 0.65 * clamp(o.power, 0, 1.3)) * 0.75;
    e.shot({
      set: 'fire',
      cell: 'crackle',
      group: 'crackle',
      bus: this.body,
      level,
      at: at + wait,
      pan: e.side(o.pos, 0.5),
      rate: rnd(0.82, 1.18),
      sec: clamp(o.sec, 0.5, 6),
      fadeIn: 0.12,
      fadeOut: clamp(o.sec * 0.6, 0.3, 2),
    });
  }
  private push(at: number, k: number) {
    let w = this.wave[0];
    for (const q of this.wave) {
      if (q.at < 0) {
        w = q;
        break;
      }
      if (q.k > w.k) w = q;
    }
    w.at = at;
    w.k = k;
  }
}

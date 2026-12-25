// Звуковой тракт: шины, предел громкости, голоса с лимитом по группам, петли. Панорама и фильтр вместо HRTF.
import type { Ctx } from '../core/types';
import type { Bank, Clip } from './bank';
import { MAP } from './cells';

export interface P3 {
  x: number;
  y: number;
  z: number;
}
export const db = (d: number) => 10 ** (d / 20);
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const glide = (p: AudioParam, v: number, now: number, tau = 0.12) => {
  p.cancelScheduledValues(now);
  p.setTargetAtTime(v, now, tau);
};
/** Группы голосов: у каждой свой предел, чтобы залп не вытеснял ремесло, а мелочь — главный удар. */
export type Group = 'craft' | 'place' | 'crowd' | 'boom' | 'crack' | 'roll' | 'fizz' | 'lift' | 'crackle';
const LIMIT: Record<Group, [phone: number, desk: number]> = {
  craft: [8, 14],
  place: [4, 7],
  crowd: [3, 4],
  boom: [4, 7],
  crack: [3, 6],
  roll: [2, 4],
  fizz: [2, 3],
  lift: [3, 6],
  crackle: [2, 4],
};
interface Voice {
  src: AudioBufferSourceNode;
  g: GainNode;
  level: number;
  at: number;
}
export interface Shot {
  set: string;
  cell: string;
  group: Group;
  bus: AudioNode;
  level: number;
  /** Абсолютное время контекста; по умолчанию сейчас. */
  at?: number;
  rate?: number;
  pan?: number;
  lp?: number;
  /** Кусок внутри ячейки со своей длиной и плавными краями (долгий треск, шипение). */
  sec?: number;
  fadeIn?: number;
  fadeOut?: number;
  v?: number;
}
export class Engine {
  /** Предмет под рукой: близко, с коротким отзвуком комнаты. */
  readonly craft: GainNode;
  /** Интерфейс: без комнаты. */
  readonly flat: GainNode;
  /** Фон внутри дома и снаружи (снаружи — через проём). */
  readonly inside: GainNode;
  readonly outside: BiquadFilterNode;
  readonly music: GainNode;
  readonly fire: GainNode;
  /** Громкости игрока. */
  private volAll: GainNode;
  private volMusic: GainNode;
  private volFire: GainNode;
  private duckNode: GainNode;
  private duckMusic: GainNode;
  private live = new Map<Group, Voice[]>();
  private prev = new Map<string, number>();
  private duck = 1;
  private duckSet = 1;
  /** Камера: положение и правое направление. */
  private cam = new Float32Array(6);
  readonly phone: boolean;
  constructor(
    readonly ac: BaseAudioContext,
    readonly bank: Bank,
    readonly ctx: Ctx,
    vol: Record<'all' | 'music' | 'fire', number>,
  ) {
    this.phone = ctx.quality.mobile || ctx.quality.level === 0;
    const G = (v: number, to: AudioNode) => {
      const g = ac.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
    this.volAll = G(vol.all, ac.destination);
    // предел: компрессор ловит подъём (заглядывает вперёд на 6 мс), мягкая кривая срезает остаток без хрипа
    const clip = ac.createWaveShaper(),
      n = 1025,
      curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = ((i / (n - 1)) * 2 - 1) * 2,
        a = Math.abs(x);
      curve[i] = Math.sign(x) * (a <= 0.7 ? a : 0.7 + 0.24 * Math.tanh((a - 0.7) / 0.24));
    }
    clip.curve = curve;
    clip.connect(this.volAll);
    const half = G(0.5, clip),
      comp = ac.createDynamicsCompressor();
    comp.threshold.value = -5;
    comp.knee.value = 5;
    comp.ratio.value = 14;
    comp.attack.value = 0.003;
    comp.release.value = 0.28;
    // встроенная прибавка DynamicsCompressor при таких числах — около 2.6 дБ, снимаем её
    comp.connect(G(0.74, half));
    this.duckNode = G(1, comp);
    this.duckMusic = G(1, comp);
    this.inside = G(1, this.duckNode);
    this.outside = this.filter(18000, this.duckNode);
    this.volMusic = G(vol.music, this.duckMusic);
    this.music = G(1, this.volMusic);
    this.flat = G(1, comp);
    this.craft = G(1, comp);
    if (!this.phone) {
      const c = ac.createConvolver();
      c.buffer = this.room();
      c.connect(comp);
      this.craft.connect(G(0.16, c));
    }
    // залпы: своё сжатие, чтобы десяток раскрытий подряд не гнул общий предел
    const glue = ac.createDynamicsCompressor();
    glue.threshold.value = -16;
    glue.knee.value = 14;
    glue.ratio.value = 4;
    glue.attack.value = 0.012;
    glue.release.value = 0.35;
    glue.connect(G(1.2, comp));
    this.volFire = G(vol.fire, glue);
    this.fire = G(1, this.volFire);
  }
  volume(kind: 'all' | 'music' | 'fire', v: number) {
    glide((kind === 'all' ? this.volAll : kind === 'music' ? this.volMusic : this.volFire).gain, v, this.now, 0.05);
  }
  get now() {
    return this.ac.currentTime;
  }
  /** Доски, циновки, бумага, одна стена открыта: короткий тёплый отзвук. */
  private room() {
    const sr = this.ac.sampleRate,
      n = Math.round(0.38 * sr),
      b = this.ac.createBuffer(2, n, sr),
      k = 1 - Math.exp((-2 * Math.PI * 3200) / sr);
    let q = 1955;
    const r = () => ((q = (q * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let y = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        y += k * (r() - y);
        d[i] = y * Math.exp(-t / 0.075) * Math.min(1, t * 140) * Math.min(1, (n - i) / (0.04 * sr));
      }
      for (const [t, g] of [
        [0.0093, 0.45],
        [0.0148, 0.35],
        [0.0207, 0.25],
      ])
        d[Math.round((t + c * 0.0013) * sr)] += g * (r() > 0 ? 1 : -1);
    }
    return b;
  }
  filter(hz: number, to: AudioNode, type: BiquadFilterType = 'lowpass') {
    const f = this.ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = Math.min(hz, this.ac.sampleRate * 0.49);
    f.Q.value = 0.4;
    f.connect(to);
    return f;
  }
  /** Кадр: где уши и как сильно оглушило. */
  frame(dt: number) {
    const m = this.ctx.camera.matrixWorld.elements,
      c = this.cam;
    c[0] = m[12];
    c[1] = m[13];
    c[2] = m[14];
    c[3] = m[0];
    c[4] = m[1];
    c[5] = m[2];
    // оглушение проходит за пару секунд
    this.duck += (1 - this.duck) * Math.min(1, dt / 1.1);
    if (Math.abs(this.duck - this.duckSet) > 0.03 || (this.duck > 0.985 && this.duckSet !== 1)) {
      const down = this.duck < this.duckSet;
      this.duckSet = this.duck > 0.985 ? 1 : this.duck;
      glide(this.duckNode.gain, this.duckSet, this.now, down ? 0.03 : 0.2);
      // музыка держится лучше фона: в финале она ведёт
      glide(this.duckMusic.gain, 0.45 + 0.55 * this.duckSet, this.now, down ? 0.04 : 0.25);
    }
  }
  /** Приглушить фон до k (0..1). */
  hush(k: number) {
    if (k < this.duck) this.duck = k;
  }
  dist(p: P3) {
    const c = this.cam;
    return Math.hypot(p.x - c[0], p.y - c[1], p.z - c[2]);
  }
  /** Сторона −1..1. */
  side(p: P3, wide = 0.75) {
    const c = this.cam,
      x = p.x - c[0],
      y = p.y - c[1],
      z = p.z - c[2];
    return clamp(((x * c[3] + y * c[4] + z * c[5]) / (Math.hypot(x, y, z) + 0.15)) * wide, -1, 1);
  }
  /** Ячейка набора: случайная, но не та же, что в прошлый раз. */
  private pick(set: string, cell: string, v?: number) {
    const list = MAP.cells[set]?.[cell];
    if (!list?.length) return null;
    const n = list.length,
      key = set + cell,
      last = this.prev.get(key) ?? -1;
    let i = v ?? Math.floor(Math.random() * n);
    if (v === undefined && n > 1 && i === last) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
    i %= n;
    this.prev.set(key, i);
    return list[i];
  }
  /** Сколько голосов группы занято. */
  busy(g: Group) {
    return this.live.get(g)?.length ?? 0;
  }
  shot(o: Shot): boolean {
    const clip = this.bank.get(o.set);
    if (!clip || o.level < 0.002) return false;
    const cell = this.pick(o.set, o.cell, o.v);
    if (!cell || !this.room4(o)) return false;
    this.fireClip(clip, cell, o);
    return true;
  }
  /** Место в группе: полно — уходит самый тихий, если новый громче. */
  private room4(o: Shot) {
    let list = this.live.get(o.group);
    if (!list) this.live.set(o.group, (list = []));
    if (list.length < LIMIT[o.group][this.phone ? 0 : 1]) return true;
    let w = list[0];
    // старый голос уже отзвучал сильную часть — считаем его тише
    const now = this.now,
      weight = (v: Voice) => v.level * (now > v.at ? Math.exp(-(now - v.at) * 0.9) : 1);
    for (const v of list) if (weight(v) < weight(w)) w = v;
    if (weight(w) > o.level) return false;
    w.g.gain.cancelScheduledValues(now);
    w.g.gain.setTargetAtTime(0, now, 0.02);
    w.src.stop(now + 0.12);
    list.splice(list.indexOf(w), 1);
    return true;
  }
  private fireClip(clip: Clip, [at, len]: readonly number[], o: Shot) {
    const ac = this.ac,
      src = ac.createBufferSource(),
      g = ac.createGain(),
      t = Math.max(this.now, o.at ?? 0),
      rate = o.rate ?? 1,
      nodes: AudioNode[] = [src, g];
    let to = o.bus;
    if (o.pan && Math.abs(o.pan) > 0.03) {
      const p = ac.createStereoPanner();
      p.pan.value = clamp(o.pan, -1, 1);
      p.connect(to);
      nodes.push((to = p));
    }
    if (o.lp && o.lp < 15000) nodes.push((to = this.filter(o.lp, to)));
    src.buffer = clip.buf;
    src.playbackRate.value = rate;
    src.connect(g).connect(to);
    if (o.sec) {
      const sec = Math.min(o.sec, (len / rate) * 0.98),
        fi = o.fadeIn ?? 0.05,
        fo = Math.min(o.fadeOut ?? 0.5, sec * 0.8),
        from = Math.random() * Math.max(0, len - sec * rate);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(o.level, t + fi);
      g.gain.setTargetAtTime(0, t + sec - fo, fo / 3.5);
      src.start(t, clip.base + at + from, sec * rate + 0.1);
    } else {
      g.gain.value = o.level;
      src.start(t, clip.base + at, len + 0.02);
    }
    const v: Voice = { src, g, level: o.level, at: t },
      list = this.live.get(o.group)!;
    list.push(v);
    src.onended = () => {
      for (const x of nodes) x.disconnect();
      const i = list.indexOf(v);
      if (i >= 0) list.splice(i, 1);
    };
  }
}

/** Длящийся источник из буфера: узлы живут, только пока он слышен. */
export class Loop {
  private n: {
    src: AudioBufferSourceNode[];
    g: GainNode;
    p: StereoPannerNode | null;
    f: BiquadFilterNode | null;
    all: AudioNode[];
  } | null = null;
  private want = 0;
  private busy = false;
  private pan = 0;
  private hz = 0;
  private rate = 1;
  constructor(
    private e: Engine,
    private name: string,
    private o: {
      to: AudioNode;
      hz?: number;
      fade?: number;
      /** Две копии со сдвигом в разные уши: фон вокруг, а не из точки. */
      wide?: boolean;
      /** Точка в мире: панорама идёт за взглядом. */
      pos?: P3;
      lp?: number;
    },
  ) {}
  get level() {
    return this.want;
  }
  /** Громкость; 0 — плавно замолчать и освободить узлы. */
  set(v: number, tau = this.o.fade ?? 0.3) {
    if (v < 0.003) v = 0;
    if (Math.abs(v - this.want) <= this.want * 0.04 && v > 0 === this.want > 0) return;
    this.want = v;
    const n = this.n;
    if (n) {
      glide(n.g.gain, v, this.e.now, tau);
      if (!v) {
        for (const s of n.src) s.stop(this.e.now + tau * 6);
        this.n = null;
      }
    } else if (v && !this.busy) void this.start(tau);
  }
  /** Скорость и срез: таз крутится быстрее. */
  tone(rate: number, lp = 0) {
    const n = this.n,
      now = this.e.now;
    if (Math.abs(rate - this.rate) > 0.015) {
      this.rate = rate;
      if (n) for (const s of n.src) glide(s.playbackRate, rate, now, 0.12);
    }
    if (lp && Math.abs(lp - this.hz) > this.hz * 0.05) {
      this.hz = lp;
      if (n?.f) glide(n.f.frequency, lp, now, 0.12);
    }
  }
  /** Раз в несколько кадров: источник остаётся на месте, когда голова поворачивается. */
  look() {
    if (!this.o.pos || !this.n?.p) return;
    const v = this.e.side(this.o.pos, 0.65);
    if (Math.abs(v - this.pan) > 0.04) glide(this.n.p.pan, (this.pan = v), this.e.now, 0.08);
  }
  private async start(tau: number) {
    this.busy = true;
    const e = this.e,
      o = this.o,
      m = MAP.loops[this.name],
      clip = m && (await e.bank.need(this.name, o.hz));
    this.busy = false;
    if (!clip || !this.want || this.n) return;
    const ac = e.ac,
      g = ac.createGain(),
      all: AudioNode[] = [g],
      wide = !!o.wide && !e.phone;
    let to: AudioNode = o.to,
      p: StereoPannerNode | null = null,
      f: BiquadFilterNode | null = null;
    if (o.pos) {
      p = ac.createStereoPanner();
      p.pan.value = this.pan = e.side(o.pos, 0.65);
      p.connect(to);
      all.push((to = p));
    }
    if (o.lp) all.push((to = f = e.filter((this.hz ||= o.lp), to)));
    g.gain.value = 0;
    g.connect(to);
    const src = (wide ? [-0.7, 0.7] : [0]).map((side, i) => {
      const s = ac.createBufferSource();
      s.buffer = clip.buf;
      s.loop = true;
      // запас по краям файла продолжает петлю, поэтому задержка декодера на шов не влияет
      s.loopStart = clip.base + m.at;
      s.loopEnd = clip.base + m.at + m.len;
      s.playbackRate.value = this.rate;
      if (side) {
        const q = ac.createStereoPanner();
        q.pan.value = side;
        s.connect(q).connect(g);
        all.push(q);
      } else s.connect(g);
      s.start(0, s.loopStart + ((Math.random() * 0.4 + i * 0.5) % 1) * m.len * 0.98);
      all.push(s);
      return s;
    });
    glide(g.gain, this.want, e.now, tau);
    src[0].onended = () => {
      for (const x of all) x.disconnect();
    };
    this.n = { src, g, p, f, all };
  }
}

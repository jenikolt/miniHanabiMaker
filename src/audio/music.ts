// Музыка: день — редкие фразы с тишиной между ними, вечер — праздничный оркестр вдали, финал — одна партия от начала до хвоста.
import type { Ctx } from '../core/types';
import { MAP } from './cells';
import { glide, rnd, type Engine } from './engine';
import { SHOW_LEN } from './show-map';
export type Tune = 'day' | 'evening' | 'show';
/** Как хранить: день и финал — полная полоса сэмплов, вечер звучит издалека. */
const HZ: Record<Tune, number> = { day: 32000, evening: 24000, show: 32000 },
  LEVEL: Record<Tune, number> = { day: 0.5, evening: 0.4, show: 0.85 };
interface Live {
  name: Tune;
  src: AudioBufferSourceNode;
  g: GainNode;
  f: BiquadFilterNode | null;
  p: StereoPannerNode | null;
}
export class Music {
  private want: Tune | null = null;
  private live: Live | null = null;
  /** Когда игра попросила музыку: опоздавшая запись вступает с нужного места. */
  private asked = 0;
  private again = Infinity;
  private busy = false;
  private tick = 0;
  constructor(
    private e: Engine,
    private ctx: Ctx,
  ) {}
  get playing() {
    return this.live?.name ?? null;
  }
  set(m: Tune | null) {
    if (m === this.want && m !== 'show') return;
    this.want = m;
    this.asked = this.e.now;
    this.again = Infinity;
    // то, что уже звучит, уходит: перед залпом быстро, день — долго
    if (this.live) this.stop(m === 'show' ? 0.35 : 1.4);
    if (m) this.again = this.e.now;
  }
  /** Подготовить заранее: финал должен вступить в ту же секунду. */
  warm(m: Tune) {
    void this.e.bank.need(m, HZ[m]);
  }
  private stop(tau: number) {
    const l = this.live;
    if (!l) return;
    this.live = null;
    glide(l.g.gain, 0, this.e.now, tau);
    l.src.stop(this.e.now + tau * 6);
    const name = l.name;
    l.src.onended = () => {
      for (const n of [l.src, l.g, l.f, l.p]) n?.disconnect();
      if (this.want !== name && this.live?.name !== name) this.e.bank.drop(name);
    };
  }
  frame(dt: number) {
    const e = this.e;
    if (this.want && !this.live && !this.busy && e.now >= this.again) void this.start(this.want);
    if ((this.tick += dt) < 0.15) return;
    this.tick = 0;
    const l = this.live;
    if (l?.name === 'evening' && l.f) {
      // оркестр стоит на улице у святилища: ближе — ярче и громче
      const d = e.dist(SHRINE),
        k = Math.min(1, 26 / (18 + d * 0.62)),
        inside = !['street', 'hill', 'roofs', 'bridge', 'boat', 'barge', 'engawa', 'window'].includes(this.ctx.rig.pose);
      l.g.gain.setTargetAtTime(LEVEL.evening * (0.3 + 0.9 * k), e.now, 0.5);
      l.f.frequency.setTargetAtTime(Math.min(9000, (700 + 7500 * k * k) * (inside ? 0.6 : 1)), e.now, 0.5);
      l.p?.pan.setTargetAtTime(e.side(SHRINE, 0.6), e.now, 0.2);
    }
  }
  private async start(name: Tune) {
    this.busy = true;
    const e = this.e,
      m = MAP.loops[name],
      clip = m && (await e.bank.need(name, HZ[name]));
    this.busy = false;
    if (!clip || this.want !== name || this.live) {
      if (!clip) this.again = e.now + 5;
      return;
    }
    const ac = e.ac,
      src = ac.createBufferSource(),
      g = ac.createGain(),
      far = name === 'evening',
      p = far ? ac.createStereoPanner() : null,
      f = far ? e.filter(1500, p!) : null;
    p?.connect(e.music);
    src.buffer = clip.buf;
    src.connect(g).connect(f ?? e.music);
    const now = e.now,
      late = name === 'show' ? now - this.asked : 0;
    if (late > SHOW_LEN - 5) return void (this.again = Infinity);
    g.gain.value = 0;
    glide(g.gain, LEVEL[name], now, name === 'show' ? 0.01 : 0.9);
    if (far) {
      src.loop = true;
      src.loopStart = clip.base + m.at;
      src.loopEnd = clip.base + m.at + m.len;
      src.start(now, src.loopStart);
    } else src.start(now, clip.base + m.at + (late > 0.12 ? late : 0), m.len);
    const l: Live = (this.live = { name, src, g, f, p });
    src.onended = () => {
      for (const n of [src, g, f, p]) n?.disconnect();
      if (this.live !== l) return;
      this.live = null;
      // день: доиграли — и долгая тишина, слышно мастерскую
      this.again = name === 'day' ? e.now + rnd(25, 50) : Infinity;
      if (name === 'show') this.want = null;
    };
  }
}
const SHRINE = { x: -72, y: 1, z: -6 };

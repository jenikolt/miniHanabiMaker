// Звук игры: собирает тракт, залпы, фон мест, музыку и предметы. Контекст рождается по первому касанию.
import type { AudioApi, Ctx, LoopName, Part, PoseId, SoundName } from '../core/types';
import { Bank } from './bank';
import { clamp, db, Engine, Loop, rnd } from './engine';
import { FireSound } from './fire';
import { Music, type Tune } from './music';
import { Places } from './places';
import { CROWD_AT, RECIPES } from './table';
export { SHOW_HITS, SHOW_LAST, SHOW_LEN, SHOW_PARTS, SHOW_ROLLS } from './show-map';

/** Звукорежиссёр. */
export function createAudio(ctx: Ctx): Part {
  const vol = { all: 0.9, music: 0.8, fire: 1 },
    bank = new Bank(ctx.assets),
    last = new Map<SoundName, number>(),
    want = { pan: 0, panStars: 0, purrLoop: 0, fuseLoop: 0 };
  let ac: AudioContext | null = null,
    e: Engine | null = null,
    fire: FireSound,
    places: Places,
    music: Music,
    loops: Record<'pan' | 'panSlow' | 'panFast' | 'purrLoop' | 'fuseLoop', Loop>,
    tune: Tune | null = null,
    stage = 0,
    age = 0,
    lastOoh = -20,
    /** Через сколько секунд ахнет публика; 0 — молчит. */
    ooh = 0;
  /** iOS: разбудить можно только изнутри касания; после звонка или сворачивания контекст снова спит. */
  const wake = () => {
    if (ac && ac.state !== 'running' && !document.hidden) void ac.resume().catch(() => {});
  };
  function unlock() {
    if (ac) return wake();
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ac = new AC({ latencyHint: ctx.quality.mobile ? 'balanced' : 'interactive' });
    void ac.resume().catch(() => {});
    // старые iOS просыпаются, только если внутри касания что-то прозвучало
    const b = ac.createBufferSource();
    b.buffer = ac.createBuffer(1, 1, 22050);
    b.connect(ac.destination);
    b.start();
    e = new Engine(ac, bank, ctx, vol);
    fire = new FireSound(e, ctx);
    places = new Places(e, ctx);
    music = new Music(e, ctx);
    const L = (n: string, o = {}) => new Loop(e!, n, { to: e!.craft, fade: 0.14, ...o });
    loops = {
      pan: L('pan', { hz: 32000 }),
      panSlow: L('panSlow', { lp: 5000 }),
      panFast: L('panFast', { lp: 5000 }),
      purrLoop: L('purrLoop', { hz: 32000, fade: 0.5 }),
      fuseLoop: L('fuseLoop', { fade: 0.08 }),
    };
    seat(ctx.rig.pose);
    void bank.need('craft');
    for (const n in want) loop(n as LoopName, want[n as LoopName]);
    if (tune) music.set(tune);
    addEventListener('pointerup', wake, { passive: true });
    addEventListener('touchend', wake, { passive: true });
    addEventListener('keydown', wake);
    ac.addEventListener('statechange', wake);
  }
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) void ac.suspend().catch(() => {});
    else wake();
  });
  function seat(p: PoseId) {
    fire.place(p);
    places.pose(p);
  }
  function play(n: SoundName, o: { pos?: { x: number; y: number; z: number }; gain?: number; rate?: number } = {}) {
    const r = RECIPES[n];
    if (!e || !r) return;
    const now = e.now;
    if (now - (last.get(n) ?? -99) < (r.gap ?? 0)) return;
    const crowd = r.group === 'crowd',
      pos = o.pos ?? (crowd ? (CROWD_AT[ctx.rig.pose as 'street'] ?? CROWD_AT.far) : undefined),
      ref = r.ref ?? 1.2,
      d = pos ? e.dist(pos) : 0,
      far = pos && !r.flat ? ref / (ref + Math.max(0, d - ref) * (crowd ? 0.14 : 0.45)) : 1,
      ok = e.shot({
        set: r.set,
        cell: r.cell ?? n,
        group: r.group ?? 'craft',
        bus: r.flat ? e.flat : crowd ? e.outside : e.craft,
        level: db(r.db) * (o.gain ?? 1) * far * (r.vary ? rnd(0.88, 1.08) : 1),
        rate: (o.rate ?? 1) * (1 + rnd(-1, 1) * (r.vary ?? 0)),
        pan: pos && !r.flat ? e.side(pos, 0.7) : 0,
        lp: d > 12 ? 16000 / (1 + d / 28) : undefined,
      });
    // запись ещё не раскодирована: нужную ставим вперёд, запоздалый стук хуже тишины
    if (ok) last.set(n, now);
    else void bank.need(r.set);
  }
  function loop(n: LoopName, k: number) {
    want[n] = k = clamp(k, 0, 1);
    if (!e) return;
    if (n === 'pan') {
      loops.pan.set(k > 0.01 ? 0.3 + 0.45 * k : 0);
      loops.pan.tone(0.55 + 0.75 * k);
    } else if (n === 'panStars') {
      // медленно — слышна каждая звезда, быстро — шелестящая лавина
      const s = k > 0.01 ? Math.min(1, k / 0.35) * (1 - 0.55 * clamp((k - 0.45) / 0.55, 0, 1)) : 0;
      loops.panSlow.set(s * 0.95);
      loops.panFast.set(clamp((k - 0.28) / 0.72, 0, 1) ** 0.8 * 0.95);
      loops.panSlow.tone(0.82 + 0.4 * k, 2600 + 6500 * k);
      loops.panFast.tone(0.84 + 0.3 * k, 2200 + 8000 * k);
    } else loops[n].set(k);
  }
  const api: AudioApi = {
    unlock,
    setVolume(kind, v) {
      vol[kind] = v;
      e?.volume(kind, v);
    },
    play,
    loop,
    music(m) {
      tune = m;
      music?.set(m);
    },
  };
  ctx.audio = api;
  ctx.events.on('pose', ({ to }) => e && seat(to));
  ctx.events.on('ui', ({ kind }) => play(kind === 'open' ? 'open' : kind === 'close' ? 'back' : 'click'));
  ctx.events.on('lift', o => e && fire.lift(o));
  ctx.events.on('crackle', o => e && fire.crackle(o));
  ctx.events.on('burst', o => {
    if (!e) return;
    fire.burst(o);
    // публика живёт сама: на большой шар кто-нибудь ахнет
    if (o.power > 0.75 && e.now - lastOoh > 9 && ctx.env.night > 0.6 && Math.random() < 0.55) {
      lastOoh = e.now + e.dist(o.pos) / 340 + 0.5;
      ooh = 0.5 + e.dist(o.pos) / 340;
    }
  });
  if (ctx.qa) Object.assign(api, { bank, inner: () => ({ e, fire, places, music, loops, ac }) });
  /** Очередь тяжёлого: по одному файлу, когда сцена уже движется. */
  function load() {
    const { night, nightTo } = ctx.env;
    if (stage === 0 && age > 1.5) {
      stage = 1;
      void bank.need('place');
      void bank.need('fire');
    } else if (stage === 1 && (nightTo > 0.4 || night > 0.4) && age > 4) {
      stage = 2;
      music.warm('show');
    }
  }
  return {
    update(dt) {
      if (!e || ac!.state !== 'running') return;
      age += dt;
      if (stage < 2) load();
      e.frame(dt);
      fire.frame();
      places.frame(dt);
      music.frame(dt);
      if (ooh > 0 && (ooh -= dt) <= 0) play(Math.random() < 0.8 ? 'crowdOoh' : 'tamaya', { gain: 0.7 });
    },
  };
}

// Связки финала: расписание выстрелов поверх тех же пулов.
import * as THREE from 'three';
import type { ColorId, EffectId, StarmineId } from '../core/types';
import { BARGE, BRIDGE, Y } from '../core/layout';
import { RINGS, SLOTS, type Shell, type Star } from '../game/schema';
import type { Core } from './core';
import { S, type Batch } from './batch';
import { EMBER, ci, gauss, rnd, span } from './palette';
export interface MineOpts {
  x?: number;
  sec?: number;
  color?: ColorId;
  color2?: ColorId;
  power?: number;
}
const star = (effect: EffectId, ...layers: ColorId[]): Star => ({ id: '', name: '', layers, effect, even: 0.95 });
/** Шар связки: внешний круг из одних звёзд, сердцевина из других. */
function ball(outer: Star, core?: Star | null, tail: Shell['tail'] = 'none'): Shell {
  const slots = Array.from({ length: SLOTS }, (_, i) => (i < RINGS[0].n ? 0 : core ? (i < RINGS[0].n + RINGS[1].n ? 1 : -1) : i < 40 ? 0 : -1));
  return { id: '', name: '', stars: core ? [outer, core] : [outer], slots, tail, craft: { round: 0.96, straight: 0.97, fade: 0.95, fuse: 0.5 }, ribbon: 'gold' };
}
const SEC: Record<StarmineId, number> = { fan: 6, comets: 6, peonies: 7, willows: 9, silver: 7, thousand: 6, niagara: 14, crown: 12 };
const from = new THREE.Vector3(), apex = new THREE.Vector3();
export function starmine(core: Core, id: StarmineId, o: MineOpts = {}): Promise<void> {
  const sec = o.sec ?? SEC[id],
    X = o.x ?? 0,
    k = o.power ?? 1,
    lvl = core.ctx.quality.level,
    // окно пусков и число выстрелов следуют за длительностью: такт финала — 2.5 с
    W = Math.max(sec * 0.7, sec - 4),
    share = (n: number, min: number) => Math.max(min, Math.round(n * THREE.MathUtils.clamp(sec / SEC[id], 0, 2.5))),
    A = o.color ?? ({ fan: 'gold', comets: 'silver', peonies: 'red', willows: 'gold', silver: 'silver', thousand: 'pink', niagara: 'silver', crown: 'gold' } as const)[id],
    B = o.color2 ?? ({ fan: 'red', comets: 'blue', peonies: 'aqua', willows: 'orange', silver: 'aqua', thousand: 'yellow', niagara: 'gold', crown: 'red' } as const)[id];
  const shoot = (t: number, shell: Shell, x: number, y: number, R: number, density = 0.5, quiet = false) =>
    core.at(t, () => {
      from.set(BARGE.x + THREE.MathUtils.clamp(x - X, -7, 7) * 0.8 + X * 0.25, -1.1, BARGE.z);
      apex.set(BARGE.x + x, y, BARGE.z + span(-12, 6));
      core.launch({ shell, from, apex, radius: R * Math.sqrt(k), density, smoke: [2, 2, 4][lvl], quiet, rise: 1.5 + y * 0.009 });
    });
  switch (id) {
    case 'fan': {
      // три веера комет, каждый раскрывается от середины, в конце — короткие пионы на концах лучей
      for (let w = 0; w < 3; w++)
        core.at((w * Math.min(sec, 6)) / 4.2, () => comets(core, X, 9 + (lvl ? 4 : 0), a => a * 0.95, 0.035, w === 1 ? B : A, 62 + w * 9, 1.9));
      for (let i = 0; i < 5; i++) shoot(Math.min(sec, 6) * 0.3 + i * 0.12, ball(star('botan', B, A)), X + (i - 2) * 34, 74 - Math.abs(i - 2) * 11, 17, 0.35, i > 0);
      break;
    }
    case 'comets': {
      // перекрёстные кометы: левый и правый борта по очереди
      const n = Math.max(6, Math.round(sec * 2.2));
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        core.at((i / n) * W, () => comets(core, X + side * 26, 2, a => -side * (0.42 + a * 0.12), 0.05, i % 4 < 2 ? A : B, 66, 1.9));
      }
      break;
    }
    case 'peonies': {
      const n = share([5, 6, 9][lvl], 3);
      for (let i = 0; i < n; i++) {
        const x = X + ((i * 0.618) % 1) * 130 - 65;
        shoot((i / n) * W, ball(star('botan', i % 2 ? A : B, i % 2 ? B : A), i % 3 ? star('botan', i % 2 ? B : 'yellow') : null), x, 46 + ((i * 0.38) % 1) * 46, 21 + (i % 3) * 4, 0.45, i % 2 > 0);
      }
      break;
    }
    case 'willows': {
      const n = Math.min(5, share(lvl ? 5 : 3, 3));
      for (let i = 0; i < n; i++) shoot((i / n) * Math.min(W, 3), ball(star('kamuro', A, B)), X + (i - (n - 1) / 2) * 38, 62 + (i % 2) * 20, 29, 0.42, i % 2 > 0);
      break;
    }
    case 'silver': {
      for (let i = 0; i < share(4, 2); i++) core.at((i * Math.min(sec, 7)) / 6, () => comets(core, X, 5, a => a * 0.5, 0.02, A, 50 + i * 5, 1.5));
      const n = share([3, 4, 6][lvl], 2);
      for (let i = 0; i < n; i++) shoot((i / n) * W, ball(star('glitter', A), star('botan', B)), X + ((i * 0.618) % 1) * 104 - 52, 58 + ((i * 0.43) % 1) * 34, 25, 0.5, i % 2 > 0);
      break;
    }
    case 'thousand': {
      const waves = Math.max(1, Math.round(sec / 2));
      for (let i = 0; i < waves; i++) shoot((i / waves) * W, ball(star('senrin', i % 2 ? B : A), star('senrin', i % 2 ? A : B)), X + (i - (waves - 1) / 2) * 44, 72 + (i % 2) * 14, 36, 1);
      break;
    }
    case 'niagara':
      niagara(core, sec, A, B);
      break;
    case 'crown': {
      // одна корона на пол-неба, у воды её встречают низкие кометы
      const s = ball(star('kamuro', A, A, B), star('kamuro', A), 'gold');
      s.stars[0].even = s.stars[1].even = 1;
      apex.set(BARGE.x + X, 128, BARGE.z - 12);
      core.launch({ shell: s, apex, radius: 88 * Math.sqrt(k), density: 1, rise: 3, smoke: [6, 9, 16][lvl] });
      if (sec > 8) core.at(sec * 0.45, () => comets(core, X, 9, a => a * 0.8, 0, A, 40, 1.4));
      break;
    }
  }
  return new Promise(ok => core.at(sec, ok, true));
}
/** Веер комет с одного плота: angle — наклон по доле −1..1. */
function comets(core: Core, x: number, n: number, angle: (a: number) => number, gap: number, color: ColorId, H: number, life: number) {
  const now = core.now, lvl = core.ctx.quality.level, l = Math.max(1, Math.round((n - 1) / 2));
  const at = new THREE.Vector3(BARGE.x + x * 0.5, -1, BARGE.z), b: Batch = core.tails.take(now).begin(now, at, core.floor);
  b.u.uSpark.value = 0.1;
  const k = 0.55, c = ci(color), sheds = [3, 5, 10][lvl];
  for (let i = 0; i < n; i++) {
    const f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, a = angle(f), ts = Math.abs(f) * l * gap * 2,
      len = H * 1.75 * span(0.96, 1.04), dx = Math.sin(a) * len, dy = Math.cos(a) * len * 1.25, dz = gauss() * 3, vt = 19, L = life * span(0.95, 1.05);
    S.x = f * 3; S.y = S.z = 0; S.ts = ts; S.dx = dx; S.dy = dy; S.dz = dz; S.k = k; S.vt = vt; S.life = L;
    S.trail = 1.1; S.tWidth = 0.55; S.tGain = 2.1; S.gold = 0.45; S.size = 0.6; S.gain = 5.5; S.soft = 0; S.twinkle = 0;
    S.c1 = S.c2 = S.c3 = c; S.t1 = S.t2 = 1e3; S.seed = rnd();
    b.put(S);
    for (let j = 0; j < sheds; j++) {
      const t = L * Math.sqrt(rnd()), e = 1 - Math.exp(-k * t);
      S.x = f * 3 + dx * e; S.y = dy * e - vt * (t - e / k); S.z = dz * e; S.ts = ts + t;
      S.dx = gauss() * 1.4; S.dy = gauss(); S.dz = gauss() * 1.4; S.k = 3; S.vt = 4; S.life = span(0.3, 1.1); S.trail = 0.15; S.tWidth = 0.12;
      S.tGain = 0.8; S.gold = 0.6; S.size = 0.2; S.gain = span(1, 2.6); S.twinkle = 0.7; S.seed = rnd();
      b.put(S);
    }
  }
  b.commit(H * 2.2);
  core.muzzle(at, 0.7);
  const s = core.glows.take().begin(now, at.clone().setY(H * 0.45), H * 0.4, life + 0.5, 0.05 * n * 0.4 + 0.08, 0);
  const w = new THREE.Vector3(1, 0.62, 0.3);
  s.steady(w.x, w.y, w.z);
  s.vt = 0;
  s.flick = 0.25;
  core.ctx.events.emit('lift', { pos: at, power: 0.45, whistle: false });
}
/** Настил моста: выпуклая дуга. */
const deck = (z: number) => BRIDGE.y0 + (BRIDGE.y1 - BRIDGE.y0) * Math.sin(Math.PI * THREE.MathUtils.clamp((z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0), 0, 1));
/** Огненный водопад с моста по всей длине. */
function niagara(core: Core, sec: number, a: ColorId, b2: ColorId) {
  const now = core.now, z0 = BRIDGE.z0 + 8, z1 = BRIDGE.z1 - 8, mid = (z0 + z1) / 2, x = BRIDGE.x - BRIDGE.w / 2 - 0.4,
    at = new THREE.Vector3(x, 0, mid), b = core.mass.take(now).begin(now, at, core.floor), burn = sec - 1.4, loop = 1.5;
  b.u.uLoop.value = loop;
  b.u.uEnd.value = burn;
  b.u.uWind.value.copy(core.wind).multiplyScalar(0.25);
  b.u.uSpark.value = 0.35;
  const A = ci(a), B = ci(b2);
  for (let i = 0; i < b.cap; i++) {
    const f = (i + rnd()) / b.cap, z = z0 + (z1 - z0) * f, y = deck(z) + 0.9;
    // огонь бежит по шнуру с дальнего конца
    S.x = gauss() * 0.15; S.y = y; S.z = z - mid; S.ts = f * 1.6 + rnd() * loop;
    S.k = 0.9; S.dx = -span(0.2, 1.6); S.dy = span(-0.5, 0.9); S.dz = gauss() * 0.9;
    // падение до воды и короткий бег искры по поверхности
    S.vt = 11; S.life = span(0.9, 1.42); S.trail = 0.34; S.tWidth = 0.13; S.tGain = span(1.6, 3.6);
    S.gold = rnd() < 0.3 ? 0.7 : 0.12; S.size = 0.13; S.gain = span(1.5, 5); S.twinkle = 0; S.soft = 0;
    S.c1 = S.c2 = rnd() < 0.8 ? A : B; S.c3 = EMBER; S.t1 = 1e3; S.t2 = S.life * 0.9; S.seed = rnd();
    b.put(S);
  }
  b.end = sec;
  b.commit(150);
  // свет: три отрезка моста; туман у воды
  for (let i = 0; i < 3; i++) {
    const s = core.glows.take().begin(now + i * 0.5, new THREE.Vector3(x, 1.5, z0 + ((z1 - z0) * (i + 0.5)) / 3), 16, burn - i * 0.3, 0.42, 0).steady(1, 0.86, 0.66);
    s.vt = 0;
    s.k = 3;
    s.flick = 0.2;
  }
  const n = [8, 12, 22][core.ctx.quality.level];
  for (let i = 0; i < n; i++)
    core.at((i / n) * burn, () => {
      const z = z0 + (z1 - z0) * rnd();
      core.haze.puff(core.now, x - 1, Y.water + 2, z, 2.5, 9, 7, 0.2, 0.5);
      core.haze.flash(core.now, at.set(x - 0.5, deck(z) - 1, z), 9, 0.8, 0.5, 0.42, 0.3);
    });
}

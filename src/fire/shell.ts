// Раскрытие шара: сечение игрока → звёзды на концентрических сферах, повёрнутых осью к зрителю.
import * as THREE from 'three';
import { RINGS, SLOTS, type EffectId, type Shell, type Star } from '../game/schema';
import { S, type Batch } from './batch';
import { CHAR, EMBER, WHITE, ci, gauss, rnd, span } from './palette';
import { APEX } from '../core/layout';
import type { Core } from './core';
/** Опорный радиус: для него заданы размеры и яркость. */
const REF = APEX.r;
/** Нрав каждого вида: жизнь, след, падение, яркость головы и следа, доля золота. */
const KIND: Record<EffectId, { life: number; k: number; vt: number; trail: number; size: number; gain: number; tGain: number; width: number; gold: number; soft: number }> = {
  botan: { life: 2.9, k: 1.75, vt: 2.8, trail: 0.17, size: 0.42, gain: 12, tGain: 1.8, width: 0.4, gold: 0, soft: 1 },
  kiku: { life: 3.4, k: 1.5, vt: 3.4, trail: 2.3, size: 0.27, gain: 12, tGain: 1.15, width: 0.16, gold: 0.42, soft: 0.78 },
  kamuro: { life: 7.4, k: 1.35, vt: 9.2, trail: 2.8, size: 0.2, gain: 9, tGain: 1.1, width: 0.2, gold: 0.82, soft: 1.25 },
  glitter: { life: 4.2, k: 1.6, vt: 3.2, trail: 0.2, size: 0.4, gain: 12, tGain: 0.5, width: 0.24, gold: 0.35, soft: 1 },
  crackle: { life: 2.4, k: 1.65, vt: 2.8, trail: 0.7, size: 0.28, gain: 10, tGain: 0.9, width: 0.22, gold: 0.45, soft: 1 },
  senrin: { life: 1.2, k: 1.85, vt: 2.4, trail: 0.3, size: 0.25, gain: 0.35, tGain: 0.2, width: 0.2, gold: 1, soft: 1 },
};
/** Вес колец в цвете света. */
const LEAD = [1.7, 1, 0.7, 0.7];
const COUNT = [
  [5, 4, 3, 5],
  [6, 5, 4, 7],
  [11, 8, 7, 12],
];
const n = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), cu = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Vector3(), p = new THREE.Vector3();
/** Оси рисунка: n — к зрителю, u — верх, v — вправо для зрителя. */
function axes(at: THREE.Vector3, facing: THREE.Vector3, cam: THREE.Camera) {
  n.copy(facing).sub(at).normalize();
  u.set(0, 1, 0).addScaledVector(n, -n.y);
  // шар почти над головой: «верх» берём у камеры, если смотрит она
  if (Math.abs(n.y) > 0.9 && facing.distanceToSquared(cam.position) < 9) {
    cu.set(0, 1, 0).applyQuaternion(cam.quaternion);
    cu.addScaledVector(n, -cu.dot(n));
    if (cu.lengthSq() > 0.01) u.normalize().lerp(cu.normalize(), THREE.MathUtils.smoothstep(Math.abs(n.y), 0.9, 0.97));
  }
  if (u.lengthSq() < 1e-6) u.set(0, 0, -1).addScaledVector(n, n.z);
  u.normalize();
  v.copy(u).cross(n).normalize(); // взгляд = −n; вправо = (−n)×u = u×n
}
export interface BurstOpts {
  shell: Shell;
  at: THREE.Vector3;
  R: number;
  facing?: THREE.Vector3;
  /** Скорость шара в миг раскрытия. */
  vel: THREE.Vector3;
  /** Ошибка фитиля −1..1: рано, поздно. */
  late: number;
  /** Доля звёзд: связки легче шара игрока. */
  density: number;
  smoke: number;
  /** Равномерная сфера вместо рисунка: шары связок. */
  sphere?: boolean;
}
/** Звезда → цвета и времена смены. */
function paint(s: Star, life: number, sync: number) {
  const L = s.layers,
    m = L.length,
    j = () => gauss() * 0.24 * sync * life;
  S.c1 = ci(L[0]);
  S.c2 = m > 1 ? ci(L[1]) : S.c1;
  S.c3 = m > 2 ? ci(L[2]) : S.c2;
  S.t1 = m > 1 ? Math.max(0.35, life * (m > 2 ? 0.34 : 0.46) + j()) : 1e3;
  S.t2 = m > 2 ? Math.max(S.t1 + 0.2, life * 0.66 + j()) : 1e3;
}
export function burst(core: Core, o: BurstOpts) {
  const { shell, at, R } = o,
    now = core.now,
    lvl = core.ctx.quality.level,
    cam = core.ctx.camera,
    craft = shell.craft,
    bad = 1 - craft.round,
    loose = 1 - craft.straight,
    wild = 1 - craft.fade;
  axes(at, o.facing ?? cam.position, cam);
  let b = core.stars.take(now).begin(now, at, core.floor);
  b.u.uWind.value.copy(core.wind);
  // свет: веса звёзд от полного шара
  const full = RINGS.reduce((s, r, i) => s + r.n * COUNT[lvl][i], 0) * o.density,
    size = Math.pow(R / REF, 1.15),
    src = core.glows.take().begin(now, at, R, 10, 0.7 * size, 1.1 * size);
  // неровность круга: общие волны и сплюснутость
  const f1 = span(0, 6.28), f2 = span(0, 6.28), tilt = span(0, 3.14), ct = Math.cos(tilt), st = Math.sin(tilt),
    tally: Partial<Record<EffectId, number>> = {};
  const more = () => {
    b.commit(R * 2.4 + 60);
    const w = b.u.uWind.value;
    b = core.stars.take(now).begin(now, at, core.floor);
    b.u.uWind.value.copy(w);
  };
  let crackAt = 0, crackN = 0;
  for (let slot = 0, ring = 0, i = 0; slot < SLOTS; slot++, i++) {
    if (i >= RINGS[ring].n) {
      i = 0;
      ring++;
    }
    const star = shell.stars[shell.slots[slot]];
    if (!star) continue;
    const K = KIND[star.effect] ?? KIND.botan,
      heart = ring === 3,
      a0 = (i / RINGS[ring].n) * Math.PI * 2,
      wide = heart ? Math.PI * 2 : (Math.PI * 2) / RINGS[ring].n,
      sen = star.effect === 'senrin',
      cnt = sen ? (heart ? 1 : 1) : Math.max(heart ? 3 : 2, Math.round(COUNT[lvl][ring] * o.density)),
      desync = 0.03 + 0.97 * (0.55 * (1 - star.even) + 0.45 * wild),
      big = Math.sqrt(R / REF);
    tally[star.effect] = (tally[star.effect] ?? 0) + 1;
    for (let j = 0; j < cnt; j++) {
      if (loose > 0.05 && rnd() < loose * 0.3) continue; // выпала
      // большая часть — у плоскости рисунка, остальные дают объём
      const deep = !sen && !heart && !o.sphere && j % 3 === 2,
        az = a0 + ((j + 0.5) / cnt - 0.5 + (rnd() - 0.5) * 0.35 / cnt) * wide * 0.94 + gauss() * 0.13 * loose,
        el = o.sphere ? Math.asin(span(-0.97, 0.97)) : heart ? span(-0.6, 0.6) : (deep ? span(0.4, 1.05) * (rnd() < 0.5 ? -1 : 1) : gauss() * (sen ? 0.08 : 0.25)) + gauss() * 0.12 * loose,
        rr = heart ? (sen ? 0.01 : span(0.07, 0.11)) : RINGS[ring].r / RINGS[0].r,
        wave = 1 + bad * (0.16 * Math.sin(az * 2 + f1) + 0.12 * Math.sin(az * 5 + f2)),
        len = R * rr * wave * (1 + gauss() * (0.018 + 0.085 * bad + 0.05 * loose));
      let x = Math.sin(az) * Math.cos(el), y = Math.cos(az) * Math.cos(el);
      const sq = (x * ct + y * st) * bad * 0.34; // сплюснуто вдоль случайной оси
      x -= sq * ct;
      y -= sq * st;
      d.set(0, 0, 0).addScaledVector(u, y).addScaledVector(v, x).addScaledVector(n, Math.sin(el));
      S.x = S.y = S.z = S.ts = 0;
      S.k = K.k;
      S.dx = d.x * len + o.vel.x / K.k;
      S.dy = d.y * len + o.vel.y / K.k;
      S.dz = d.z * len + o.vel.z / K.k;
      if (o.late < 0) S.dy += Math.max(0, d.y) * R * 0.42 * -o.late;
      else if (o.late > 0) S.dy -= (0.5 - 0.5 * d.y) * R * 0.34 * o.late;
      S.vt = K.vt * (1 + Math.max(0, o.late) * 0.7);
      S.life = K.life * Math.min(1.35, big) * (1 + gauss() * (0.012 + 0.2 * desync));
      S.trail = K.trail * Math.min(1.4, big);
      // живой огонь: одни звёзды ярче, другие тусклее
      const lively = 0.42 + 1.05 * Math.pow(rnd(), 1.5);
      S.size = K.size * (deep ? 0.8 : 1) * (0.75 + 0.25 * big) * (0.72 + 0.4 * lively);
      S.seed = rnd();
      S.gain = K.gain * (deep ? 0.6 : 1) * lively * 1.15;
      S.tGain = K.tGain * (deep ? 0.6 : 1) * (0.5 + 0.65 * lively);
      S.tWidth = K.width;
      S.gold = K.gold;
      S.twinkle = star.effect === 'glitter' ? 1 : 0;
      S.soft = K.soft;
      paint(star, S.life, desync);
      const nx = S.dx, ny = S.dy, nz = S.dz, vt = S.vt, k = S.k, life = S.life, c1 = S.c1, c2 = S.c2, c3 = S.c3;
      if (sen) {
        S.c1 = S.c2 = S.c3 = EMBER;
        S.life = life * (0.96 + 0.1 * rnd());
      }
      if (b.full) more();
      b.put(S);
      src.add(S, (sen ? 0.05 : 1) / full, LEAD[ring]);
      if (!sen && star.effect !== 'crackle') continue;
      // второй такт: место звезды в миг t известно по той же формуле
      const t = S.life, e = 1 - Math.exp(-k * t), f = t - e / k,
        bx = nx * e + core.wind.x * f, by = ny * e - vt * f + core.wind.y * f, bz = nz * e + core.wind.z * f;
      if (sen) {
        const m = [9, 11, 15][lvl], r = R * (heart ? 0.16 : 0.125) * (ring === 2 ? 0.85 : 1);
        S.trail = 0.16;
        S.k = 3.4;
        S.vt = 2.2;
        S.gold = 0;
        S.size = 0.27;
        S.soft = 0.8;
        S.tWidth = 0.22;
        for (let h = 0; h < m; h++) {
          const w = 1 - (2 * (h + 0.5)) / m, z = Math.sqrt(1 - w * w), g = h * 2.39996 + S.seed * 6;
          S.x = bx; S.y = by; S.z = bz;
          S.ts = t;
          S.dx = Math.cos(g) * z * r;
          S.dy = w * r;
          S.dz = Math.sin(g) * z * r;
          S.life = 1.45 * (1 + gauss() * (0.03 + 0.15 * desync));
          S.c1 = c1; S.c2 = c2; S.c3 = c3;
          S.t1 = c2 !== c1 ? 0.55 + gauss() * 0.1 * desync : 1e3;
          S.t2 = c3 !== c2 ? 1 + gauss() * 0.1 * desync : 1e3;
          S.gain = 7.5;
          S.tGain = 1.1;
          S.seed = rnd();
          if (b.full) more();
          b.put(S);
          src.add(S, 0.45 / full, LEAD[ring]);
        }
      } else if (!deep) {
        S.k = 4;
        S.vt = 2;
        S.gold = 0.2;
        S.trail = 0.07;
        S.tWidth = 0.18;
        S.twinkle = 0;
        S.t1 = S.t2 = 1e3;
        S.soft = 0;
        crackAt = t;
        const m = lvl === 2 ? 5 : 3;
        for (let h = 0; h < m; h++) {
          S.ts = t + rnd() * rnd() * 1.3;
          S.x = bx + gauss() * 1.7; S.y = by + gauss() * 1.7 - vt * (S.ts - t); S.z = bz + gauss() * 1.7;
          S.dx = gauss() * 1.5; S.dy = gauss() * 1.5; S.dz = gauss() * 1.5;
          S.life = span(0.06, 0.16);
          S.c1 = S.c2 = S.c3 = rnd() < 0.75 ? WHITE : CHAR;
          S.size = span(0.16, 0.34);
          S.gain = span(9, 22);
          S.tGain = 3;
          S.seed = rnd();
          if (b.full) more();
          b.put(S);
          src.add(S, 0.5 / full);
          crackN++;
        }
      }
    }
  }
  b.commit(R * 2.4 + 60);
  // главный вид шара — для звука и света
  let main: EffectId = 'botan', top = 0;
  for (const e in tally) if (tally[e as EffectId]! > top) top = tally[(main = e as EffectId)]!;
  const lit = Math.min(1, Object.values(tally).reduce((a, c) => a + c, 0) / SLOTS + 0.25);
  src.settle();
  src.k = KIND[main].k;
  src.vt = KIND[main].vt;
  src.floor = core.floor + 4;
  src.flick = main === 'glitter' || main === 'crackle' ? 0.38 : main === 'kamuro' ? 0.14 : 0.07;
  src.flash *= 0.4 + 0.6 * lit;
  src.update(now + 0.12);
  core.tint.setRGB(src.cr, src.cg, src.cb, THREE.LinearSRGBColorSpace);
  // миг раскрытия: белая вспышка заряда, потом светящаяся сердцевина
  core.haze.flash(now, at, R * 0.42, 0.2, 3.4, 2.5, 1.5);
  core.haze.flash(now, at, R * 0.5, 0.42, 0.3 + 1.1 * src.cr, 0.2 + 1.1 * src.cg, 0.1 + 1.1 * src.cb);
  core.haze.flash(now, at, R * 0.75, 0.75, 0.16 + 0.35 * src.cr, 0.1 + 0.3 * src.cg, 0.05 + 0.32 * src.cb);
  core.haze.cloud(now, q.copy(at).addScaledVector(o.vel, 0.3), R, o.smoke);
  const power = Math.min(1.5, size * (0.45 + 0.55 * lit));
  core.ctx.events.emit('burst', { pos: at.clone(), power, color: core.tint.clone(), effect: main });
  if (crackN) core.at(crackAt, () => core.ctx.events.emit('crackle', { pos: p.copy(at).clone(), power: power * Math.min(1, crackN / 200 + 0.3), sec: 1.4 }));
  core.ember(at, power);
  core.jolt(at, power * 0.3);
  return b as Batch;
}

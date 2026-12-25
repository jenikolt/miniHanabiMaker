// Время суток, единственный источник с тенью (солнце → луна → самый яркий залп), лампы, общие величины для шейдеров.
import * as THREE from 'three';
import type { Ctx, PoseId } from '../core/types';
import { ANCHORS, BARGE, BOAT, BRIDGE, type AreaId } from '../core/layout';
import { ART, A } from './shared';

type V3 = [number, number, number];
interface Key {
  t: number;
  zen: V3;
  hor: V3;
  side: V3;
  key: V3;
  /** высота и азимут светила от севера к западу, градусы */ el: number;
  az: number;
  fog: number;
  room: V3;
  expo: number;
}
const DAY: Key[] = [
  { t: 0, zen: [0.11, 0.27, 0.74], hor: [0.47, 0.6, 0.84], side: [0.4, 0.27, 0.13], key: [18, 13.2, 7.8], el: 27, az: 30, fog: 0.00045, room: [0.72, 0.62, 0.5], expo: 1.0 },
  { t: 0.28, zen: [0.17, 0.29, 0.62], hor: [0.95, 0.82, 0.66], side: [0.8, 0.46, 0.2], key: [12.5, 8.6, 4.6], el: 20, az: 46, fog: 0.0008, room: [0.52, 0.4, 0.28], expo: 1.0 },
  { t: 0.5, zen: [0.06, 0.085, 0.235], hor: [0.25, 0.155, 0.2], side: [1.25, 0.4, 0.075], key: [7, 2.9, 1.0], el: 5.5, az: 60, fog: 0.0008, room: [0.27, 0.18, 0.15], expo: 1.2 },
  { t: 0.64, zen: [0.035, 0.05, 0.15], hor: [0.2, 0.13, 0.19], side: [0.55, 0.15, 0.09], key: [0, 0, 0], el: -1, az: 66, fog: 0.0009, room: [0.09, 0.06, 0.06], expo: 1.7 },
  { t: 0.8, zen: [0.006, 0.01, 0.034], hor: [0.034, 0.038, 0.072], side: [0.05, 0.02, 0.03], key: [0, 0, 0], el: -6, az: 68, fog: 0.001, room: [0.022, 0.02, 0.026], expo: 2 },
  { t: 1, zen: [0.0021, 0.0034, 0.0098], hor: [0.0105, 0.0135, 0.0255], side: [0, 0, 0], key: [0, 0, 0], el: -10, az: 70, fog: 0.0009, room: [0.0075, 0.0085, 0.013], expo: 2.1 },
];
const MOON = new THREE.Vector3(0.765, 0.4, -0.505).normalize(),
  MOONLIGHT = new THREE.Color(0.23, 0.31, 0.46);
/** Область теней для позы: середина, полуразмер. */
const HOMEBOX: [V3, number] = [[0.1, 0.9, -1.6], 6.4],
  BOX: Partial<Record<PoseId, [V3, number]>> = {
    street: [[-39, 0, -11], 19],
    hill: [[78, 24, 40], 17],
    roofs: [[-28, 8, 48], 58],
    bridge: [[BRIDGE.x, 4, -108], 24],
    boat: [[BOAT.x, -2, BOAT.z], 9],
    barge: [[BARGE.x, -1, BARGE.z], 11],
  };
const NEAR: Partial<Record<PoseId, AreaId[]>> = { street: ['street'], hill: ['hill'], roofs: ['town'], bridge: ['bridge'], boat: ['boat'], barge: ['barge'] };
/** Куда ставить лампы у фонарей: точка интереса позы. */
const FOCUS: Partial<Record<PoseId, V3>> = {
  street: [-41, 1, -11],
  hill: [79, 25, 42],
  roofs: [-30, 14, 66],
  bridge: [126, 6, -106],
  boat: [BOAT.x - 1, -1.6, BOAT.z - 1],
  barge: [-3, 0, -209],
};
const LIGHT: Partial<Record<PoseId, number>> = { engawa: 0.74, window: 0.86 };
export interface LightRig {
  update(dt: number, t: number): void;
  expo: number;
  /** Сглаженная освещённость от залпов у камеры: адаптация глаза. */
  flash: number;
}
export function createLights(ctx: Ctx): LightRig {
  const { scene, env, quality: q } = ctx,
    r = ctx.renderer,
    sun = new THREE.DirectionalLight(0xffffff, 1),
    cam = sun.shadow.camera;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(q.shadow);
  sun.shadow.autoUpdate = false;
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  // лампа мастерской (decay 2.1 — метка «не светит сквозь стены») и три кочующие: фонари ближайшего плана
  const lamp = new THREE.PointLight(0xffb878, 0, 9, 2.1),
    roam = Array.from({ length: q.level ? 3 : 2 }, () => new THREE.PointLight(0xff9448, 0, 16, 2));
  lamp.position.set(...(ANCHORS.lamp as unknown as V3));
  lamp.position.y -= 0.12;
  scene.add(lamp, ...roam);

  const dir = new THREE.Vector3(0, 1, 0),
    want = new THREE.Vector3(),
    last = new THREE.Vector3(),
    col = new THREE.Color(),
    lerp = (a: V3, b: V3, k: number, out: THREE.Vector4) => out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, out.w);
  const probe = new THREE.Matrix4(),
    room = new THREE.Vector4(),
    key = new THREE.Vector4();
  let eyeAt = 1,
    box = '',
    onGlow = 0,
    frame = 0,
    sites: { p: THREE.Vector3; n: number; red: boolean }[] | null = null,
    placed: PoseId | '' = '',
    placedAt = 0,
    drawn = -1;
  /** Где в сцене висят фонари: по вершинам светящихся сеток, сгруппированным в шары по 1.2 м. */
  const scan = () => {
    const cells = new Map<string, { x: number; y: number; z: number; n: number; red: boolean }>(),
      v = new THREE.Vector3(),
      im = new THREE.Matrix4();
    scene.updateMatrixWorld();
    scene.traverse(o => {
      const m = o as THREE.InstancedMesh,
        name = ((m.material as THREE.Material)?.name ?? '') as string;
      if (!m.isMesh || !/^glowLantern/.test(name)) return;
      const pos = m.geometry.attributes.position,
        put = (mx: THREE.Matrix4, step: number) => {
          for (let i = 0; i < pos.count; i += step) {
            v.fromBufferAttribute(pos, i).applyMatrix4(mx);
            const k = [Math.round(v.x / 1.2), Math.round(v.y / 1.2), Math.round(v.z / 1.2)].join(),
              c = cells.get(k) ?? { x: 0, y: 0, z: 0, n: 0, red: name === 'glowLanternRed' };
            c.x += v.x;
            c.y += v.y;
            c.z += v.z;
            c.n++;
            cells.set(k, c);
          }
        };
      if (m.isInstancedMesh)
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, im);
          put(im.premultiply(m.matrixWorld), Math.max(1, pos.count >> 3));
        }
      else put(m.matrixWorld, pos.count > 4000 ? 7 : 3);
    });
    return [...cells.values()].filter(c => c.n > 2).map(c => ({ p: new THREE.Vector3(c.x / c.n, c.y / c.n, c.z / c.n), n: c.n, red: c.red }));
  };
  /** Крупинки (звёзды, заряд) мельче точки карты тени: сотни тысяч треугольников впустую. */
  const trim = () =>
    scene.traverse(o => {
      const m = o as THREE.InstancedMesh;
      if (!m.isInstancedMesh || !m.castShadow) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      m.getMatrixAt(0, probe);
      if (m.geometry.boundingSphere!.radius * probe.getMaxScaleOnAxis() < 0.02) m.castShadow = false;
    });
  const place = (pose: PoseId) => {
    placed = pose;
    const f = FOCUS[pose];
    roam.forEach(l => (l.userData.k = 0));
    if (!f) return;
    sites ??= scan();
    const at = new THREE.Vector3(...f),
      taken: THREE.Vector3[] = [];
    const list = sites
      .map(s => ({ s, d: s.p.distanceTo(at) }))
      .filter(a => a.d < 30)
      .sort((a, b) => a.d - b.d);
    for (const l of roam) {
      const hit = list.find(a => taken.every(t => t.distanceTo(a.s.p) > 3.6));
      if (!hit) break;
      taken.push(hit.s.p);
      l.position.copy(hit.s.p);
      l.position.y -= 0.25;
      l.color.set(hit.s.red ? 0xff5a30 : 0xff9448);
      l.userData.k = pose === 'boat' ? 3.2 : 7;
    }
  };
  // в карту тени идут только области ближнего плана
  const sm = r.shadowMap as unknown as { render(l: unknown, s: unknown, c: unknown): void },
    full = sm.render.bind(sm);
  sm.render = (l, s, c) => {
    if (!sun.shadow.needsUpdate) return full(l, s, c);
    const near = NEAR[ctx.rig.pose] ?? ['workshop', 'indoor', 'yard'],
      off = scene.children.filter(o => o.visible && o.name.startsWith('area:') && !near.includes(o.name.slice(5) as AreaId));
    off.forEach(o => (o.visible = false));
    full(l, s, c);
    off.forEach(o => (o.visible = true));
  };
  const rig: LightRig = {
    expo: 1,
    flash: 0,
    update(dt, t) {
      if (!frame++) trim();
      const n = env.night,
        glows = ctx.fire.glows,
        level = q.level;
      // время суток
      let i = 0;
      while (i < DAY.length - 2 && n > DAY[i + 1].t) i++;
      const a = DAY[i],
        b = DAY[i + 1],
        k = THREE.MathUtils.clamp((n - a.t) / (b.t - a.t), 0, 1);
      lerp(a.zen, b.zen, k, ART[A.ZEN]).w = n;
      lerp(a.hor, b.hor, k, ART[A.HOR]).w = env.wet;
      lerp(a.side, b.side, k, ART[A.SIDE]);
      lerp(a.room, b.room, k, room);
      lerp(a.key, b.key, k, key);
      const el = ((a.el + (b.el - a.el) * k) * Math.PI) / 180,
        az = ((a.az + (b.az - a.az) * k) * Math.PI) / 180,
        sunUp = 1 - THREE.MathUtils.smoothstep(n, 0.56, 0.63);
      // днём глаз привыкает: в комнате светлее, у веранды темнее
      const open = LIGHT[ctx.rig.pose] ?? (ctx.rig.pose in BOX ? 0.9 : 1.08);
      eyeAt += (open - eyeAt) * Math.min(1, dt * 1.6);
      if (frame < 3 || !ctx.rig.moving && Math.abs(open - eyeAt) < 0.01) eyeAt = open;
      rig.expo = (a.expo + (b.expo - a.expo) * k) * THREE.MathUtils.lerp(eyeAt, 1, n);
      // залпы
      let sum = 0;
      col.setRGB(0, 0, 0);
      const eye = ctx.camera.position;
      for (let j = 0; j < 4; j++) {
        const g = glows[j],
          p = g ? Math.max(0, g.power) : 0;
        if (g && p > 0.003) {
          const m = Math.max(g.color.r, g.color.g, g.color.b, 1e-3);
          ART[j].set(g.pos.x, g.pos.y, g.pos.z, Math.max(g.radius, 3));
          ART[4 + j].set((g.color.r / m) * p, (g.color.g / m) * p, (g.color.b / m) * p, p);
          const at = 17 / (1 + g.pos.distanceToSquared(eye) / 8100);
          sum += p * at;
          col.r += ART[4 + j].x;
          col.g += ART[4 + j].y;
          col.b += ART[4 + j].z;
        } else ART[4 + j].set(0, 0, 0, 0);
      }
      ART[A.GLOWSUM].set(col.r, col.g, col.b, sum);
      rig.flash += (sum - rig.flash) * Math.min(1, dt * (sum > rig.flash ? 7 : 1.4));
      // главный источник: ночью при залпе тень строится от него
      const g0 = ART[4].w > 0.02 && n > 0.45 && level > 0;
      onGlow += ((g0 ? 1 : 0) - onGlow) * Math.min(1, dt * (g0 ? 30 : 1.2));
      if (!g0 && onGlow < 0.01) onGlow = 0;
      const moon = THREE.MathUtils.smoothstep(n, 0.64, 0.8);
      const pose = ctx.rig.pose,
        bx = BOX[pose] ?? HOMEBOX;
      if (g0) want.set(ART[0].x - bx[0][0], ART[0].y - bx[0][1], ART[0].z - bx[0][2]).normalize();
      else if (moon > 0) want.copy(MOON);
      else want.set(-Math.sin(az) * Math.cos(el), Math.max(Math.sin(el), 0.045), -Math.cos(az) * Math.cos(el)).normalize();
      dir.copy(want);
      if (g0) sun.color.setRGB(0, 0, 0);
      else if (moon > 0) sun.color.copy(MOONLIGHT).multiplyScalar(moon * (1 - onGlow));
      else sun.color.setRGB(key.x * sunUp, key.y * sunUp, key.z * sunUp);
      ART[A.KEY].set(sun.color.r, sun.color.g, sun.color.b, g0 ? 1 : 0);
      if (moon > 0) ART[A.SUN].set(MOON.x, MOON.y, MOON.z, 0);
      else ART[A.SUN].set(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el), sunUp);
      ART[A.FLAG].x = t % 5000;
      ART[A.FLAG].y = env.wind;
      ART[A.FOG].x = a.fog + (b.fog - a.fog) * k;
      const la = env.lanterns * THREE.MathUtils.smoothstep(n, 0.2, 0.6) * 0.75 + env.lanterns * 0.25;
      ART[A.LANT].set(2.1 * la, 1.02 * la, 0.42 * la, la);
      const lm = env.lamp;
      ART[A.ROOM].set(room.x + 0.19 * lm, room.y + 0.115 * lm, room.z + 0.058 * lm, lm);
      lamp.intensity = lm * 4.2;
      if (placed !== pose || (sites && t - placedAt > 6)) {
        if (placed !== pose || !sites) placedAt = t;
        place(pose);
      }
      for (const l of roam) l.intensity = (l.userData.k ?? 0) * la;
      // карта тени
      const id = pose in BOX ? pose : 'home',
        half = bx[1];
      sun.target.position.set(...bx[0]);
      sun.position.copy(sun.target.position).addScaledVector(dir, half * 3);
      sun.target.updateMatrixWorld();
      sun.updateMatrixWorld();
      const moved = last.distanceToSquared(dir) > (g0 ? 4e-5 : 1e-5),
        // при залпе — не чаще 12 раз в секунду, даже если вспышки сменяют друг друга
        rest = t - drawn < (level > 1 ? 0.08 : 0.14) && t >= drawn,
        alive = g0 && t - drawn > 0.25;
      if (box !== id) {
        cam.left = cam.bottom = -half;
        cam.right = cam.top = half;
        cam.near = 0.5;
        cam.far = half * 6;
        cam.updateProjectionMatrix();
        const texel = (half * 2) / q.shadow;
        sun.shadow.normalBias = Math.min(0.12, texel * 2.2);
        sun.shadow.radius = half < 8 ? 2.2 : 1.6;
      }
      if (box !== id || ((moved || alive || scene.userData.shadowsDirty) && !rest)) {
        drawn = t;
        box = id;
        last.copy(dir);
        scene.userData.shadowsDirty = false;
        sun.shadow.needsUpdate = true;
      }
    },
  };
  return rig;
}
let shared: LightRig | null = null;
export const lightRig = (ctx: Ctx) => (shared ??= createLights(ctx));

import * as THREE from 'three';
import type { AreaId, Ctx, Entities, Env, Events, Fire, Part } from './types';
import { GLOWS } from './types';
import { ANCHORS } from './layout';
import { Emitter } from './events';
import { Stage, pickQuality } from './stage';
import { Rig } from './rig';
import { Hotspots } from './hotspots';
import { Assets } from './assets';
import { bake } from './bake';
import { bindInput } from './input';
import { createUI, type UIRoot } from '../ui';
import { brushReady, createArt } from '../art';
import { createPost } from '../art/post';
import { createWorld } from '../world';
import { createWorkshop } from '../decor/workshop';
import { createTown } from '../decor/town';
import { createEntities } from '../entities';
import { createFire } from '../fire';
import { createAudio } from '../audio';
import { createGame } from '../game';
declare const __TEXTURES__: string[];
const KEY = 'hanabi:';
function storage() {
  return {
    get<T>(k: string, d: T): T {
      try {
        const v = localStorage.getItem(KEY + k);
        return v === null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    set(k: string, v: unknown) {
      try {
        localStorage.setItem(KEY + k, JSON.stringify(v));
      } catch {
        /* приватный режим */
      }
    },
    /** Стирает ход игры, настройки остаются. */
    clear() {
      try {
        Object.keys(localStorage)
          .filter(k => k.startsWith(KEY + 'game'))
          .forEach(k => localStorage.removeItem(k));
      } catch {
        /* */
      }
    },
  };
}
/** Заглушки: модуль, который не собрался или отключён при съёмке, не роняет игру. */
function stubs() {
  const nop = async () => {},
    v = (a: readonly number[]) => new THREE.Vector3(...a);
  const entities: Entities = {
    pan: { reset() {}, spin() {}, wet() {}, pour: nop, stars() {}, empty: nop, powderAt: () => v(ANCHORS.powders), section() {} },
    bowl: { reset() {}, trays() {}, select() {}, set() {}, hint() {}, pick: () => null, charge: nop, tap() {}, close: nop },
    ball: {
      show() {},
      turn() {},
      strip: () => 0,
      press: () => 0,
      state: () => ({ cover: 1, even: 1 }),
      finish: nop,
      toShelf: nop,
      reset() {},
    },
    drying() {},
    shelf() {},
    shelfAt: () => v(ANCHORS.shelf),
    cat: { go() {}, pet: nop, at: () => v(ANCHORS.catDay) },
    master: { light: nop },
    couple() {},
  };
  const fire: Fire = {
    glows: Array.from({ length: GLOWS }, () => ({ pos: new THREE.Vector3(), color: new THREE.Color(), power: 0, radius: 0 })),
    launch: () => ({ burst: Promise.resolve(), done: Promise.resolve() }),
    starmine: nop,
    flash() {},
    active: 0,
    clear() {},
  };
  return { entities, fire, audio: { unlock() {}, setVolume() {}, play() {}, loop() {}, music() {} } };
}
export async function boot(canvas: HTMLCanvasElement) {
  const params = new URLSearchParams(location.search),
    qa = params.has('qa'),
    quality = pickQuality();
  document.body.classList.toggle('qa', qa);
  const env: Env = { night: 0, nightTo: 0, wind: 0.35, lamp: 0, lanterns: 0, wet: 0.7 };
  const stage = new Stage(canvas, quality, qa),
    assets = new Assets();
  let shadows = true,
    indoors = false;
  const ctx = {
    scene: stage.scene,
    camera: stage.camera,
    renderer: stage.renderer,
    group: (a: AreaId) => stage.group(indoors && a === 'workshop' ? 'indoor' : a),
    env,
    quality,
    assets,
    events: new Emitter<Events>(),
    gesture: null,
    shadowsDirty: () => {
      shadows = true;
    },
    save: storage(),
    qa,
    ...stubs(),
  } as unknown as Ctx;
  const ui: UIRoot = createUI(ctx);
  ctx.ui = ui;
  const rig = new Rig(ctx, stage);
  ctx.rig = rig;
  const spots = new Hotspots(ctx, document.getElementById('spots')!);
  ctx.hotspots = spots;
  await assets.load(__TEXTURES__, k => ui.loading(k * 0.7));
  const parts: { name: string; part: Part; ms: number }[] = [];
  for (const [name, make] of [
    ['art', createArt],
    ['world', createWorld],
    ['workshop', createWorkshop],
    ['town', createTown],
    ['entities', createEntities],
    ['fire', createFire],
    ['audio', createAudio],
    ['game', createGame],
  ] as [string, (c: Ctx) => Part][]) {
    const t0 = performance.now();
    indoors = name === 'workshop' || name === 'entities';
    try {
      const part = make(ctx);
      parts.push({ name, part, ms: Math.round(performance.now() - t0) });
    } catch (e) {
      console.error('Модуль', name, 'не собрался:', e);
    }
    if (name === 'art') {
      assets.bind(ctx.mats);
      // надписи рисуются кистью сразу, поэтому шрифт нужен до остальных модулей; без сети ждём не дольше 4 с
      await Promise.race([brushReady, new Promise(r => setTimeout(r, 4000))]);
    }
    ui.loading(0.7 + 0.035 * parts.length);
    await new Promise(r => setTimeout(r));
  }
  indoors = false;
  // комната делится на веранду и то, что за спиной у смотрящего в окно (поза window)
  for (const [k, g] of stage.groups) bake(g, 0, k === 'indoor' || k === 'workshop' ? b => (b.min.z > -1.7 ? 'in' : '') : undefined);
  const behind = ['indoor', 'workshop'].flatMap(k => stage.group(k as AreaId).children.filter(o => o.userData.zone === 'in'));
  ctx.events.on('pose', e => behind.forEach(o => (o.visible = e.to !== 'window')));
  const post = createPost(ctx);
  stage.onResize = (w, h, pr) => post.resize(w, h, pr);
  stage.resize();
  const failed = new Set<string>(),
    guard = (name: string, f: () => void) => {
      try {
        f();
      } catch (e) {
        if (!failed.has(name)) {
          failed.add(name);
          console.error('Модуль', name, 'update:', e);
        }
      }
    };
  let time = 0,
    nightSpeed = 0.12;
  const input = bindInput(ctx, rig, ui);
  ui.hooks.pad = (x, y) => Object.assign(stage.pad, { x, y });
  ui.hooks.photo = () =>
    new Promise(ok => {
      draw(0);
      canvas.toBlob(ok, 'image/jpeg', 0.92);
    });
  function step(dt: number) {
    time += dt;
    const d = env.nightTo - env.night;
    env.night += Math.sign(d) * Math.min(Math.abs(d), dt * nightSpeed);
    input.update(dt);
    stage.slide(dt);
    rig.update(dt);
    for (const { name, part } of parts) if (part.update) guard(name, () => part.update!(dt, time));
    spots.update();
    if (shadows) {
      shadows = false;
      ctx.scene.userData.shadowsDirty = true; // забирает художник (src/art/lights.ts) и сбрасывает
    }
  }
  // мировые матрицы считаем один раз за кадр и только для видимых областей: иначе three обходит всю сцену в каждом проходе
  ctx.scene.updateMatrixWorld();
  ctx.scene.matrixWorldAutoUpdate = false;
  const draw = (dt: number) => {
    for (const o of ctx.scene.children) if (o.visible) o.updateMatrixWorld();
    stage.renderer.info.reset();
    post.render(dt);
  };
  // цикл: 60 к/с в движении и при фейерверке, 30 в покое, 24 под окнами, пауза в фоне
  let raf = 0,
    prev = 0,
    avg = 16,
    idle = 0,
    frames = 0,
    first = true;
  const perf = { cpu: 0 };
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const gap = now - prev;
    idle = input.active() || rig.moving || rig.turning || ctx.fire.active > 0 || document.body.classList.contains('busy') ? 0 : idle + gap;
    const want = ui.panelOpen || !ui.started ? 41 : idle > 1200 ? 32 : 15;
    if (gap < want - 1.5) return;
    prev = now;
    const a = performance.now(),
      dt = Math.min(0.05, gap / 1000);
    step(dt);
    draw(dt);
    frames++;
    perf.cpu += performance.now() - a;
    if (!first && want === 15) {
      avg += (Math.min(gap, 100) - avg) * 0.05;
      stage.adapt(avg, gap / 1000);
    }
    first = false;
  }
  const run = () => {
    cancelAnimationFrame(raf);
    first = true;
    prev = performance.now();
    if (!document.hidden && !(qa && !params.has('live'))) raf = requestAnimationFrame(loop);
  };
  document.addEventListener('visibilitychange', run);
  (window as any).__hanabi = {
    ctx,
    stage,
    parts,
    ui,
    THREE,
    perf,
    get frames() {
      return frames;
    },
    /** Мгновенно сменить время суток (съёмка). */
    night(k: number) {
      env.night = env.nightTo = k;
    },
    tick: step,
    step(dt = 1 / 30, n = 1) {
      for (let i = 0; i < n; i++) step(dt);
      draw(dt);
      const { render, programs } = stage.renderer.info;
      return { calls: render.calls, tris: render.triangles, programs: programs?.length };
    },
  };
  for (const g of stage.groups.values()) g.visible = true;
  await Promise.race([stage.renderer.compileAsync(stage.scene, stage.camera), new Promise(r => setTimeout(r, 9000))]).catch(e =>
    console.warn('Прогрев шейдеров', e),
  );
  await rig.go('room', { instant: true });
  await rig.go('title', { instant: true });
  step(0.05);
  draw(0.05);
  ui.loading(1);
  ui.ready();
  run();
  document.body.dataset.ready = 'true';
}

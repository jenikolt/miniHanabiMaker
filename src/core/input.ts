import * as THREE from 'three';
import type { Ctx, Pointer } from './types';
import type { Rig } from './rig';
import type { UIRoot } from '../ui';
/** Мышь, касания, клавиши. Протяжка — осмотр, если шаг не взял жест себе (ctx.gesture); два пальца — всегда осмотр и приближение. */
export function bindInput(ctx: Ctx, rig: Rig, ui: UIRoot) {
  const el = ctx.renderer.domElement,
    ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  let last = 0;
  const poke = () => {
      last = performance.now();
    },
    free = () => ui.started && !ui.panelOpen,
    aim = (x: number, y: number) => {
      ray.setFromCamera(ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), ctx.camera);
      return ray;
    };
  const touches = new Map<number, { x: number; y: number }>();
  let main: { id: number; x0: number; y0: number; x: number; y: number; t0: number; dist: number; own: boolean } | null = null,
    pinch = 0;
  const info = (x: number, y: number, dx = 0, dy = 0): Pointer => ({
    x,
    y,
    dx,
    dy,
    t: main ? (performance.now() - main.t0) / 1000 : 0,
    dist: main?.dist ?? 0,
    ray: aim(x, y),
  });
  const turn = (dx: number, dy: number, touch: boolean) => {
    const k = ((touch ? 1.25 : 1) * ui.settings.sens * ((ctx.camera.fov * Math.PI) / 180)) / innerHeight;
    rig.look(dx * k, dy * k);
  };
  el.addEventListener('pointerdown', e => {
    if (!free()) return;
    poke();
    el.setPointerCapture?.(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 1) {
      const right = e.button === 2;
      main = {
        id: e.pointerId,
        x0: e.clientX,
        y0: e.clientY,
        x: e.clientX,
        y: e.clientY,
        t0: performance.now(),
        dist: 0,
        own: !!ctx.gesture && !right && !rig.moving,
      };
      if (main.own) ctx.gesture!.down?.(info(e.clientX, e.clientY));
    } else {
      if (main?.own) ctx.gesture?.up?.(info(main.x, main.y));
      main = null;
      pinch = 0;
    }
  });
  el.addEventListener('pointermove', e => {
    if (!free()) return;
    const q = touches.get(e.pointerId);
    if (!q) {
      if (e.pointerType === 'mouse') ctx.gesture?.hover?.(info(e.clientX, e.clientY));
      return;
    }
    poke();
    const dx = e.clientX - q.x,
      dy = e.clientY - q.y;
    q.x = e.clientX;
    q.y = e.clientY;
    if (touches.size > 1) {
      const [a, b] = [...touches.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) rig.zoom(d / pinch);
      pinch = d;
      turn(dx / 2, dy / 2, true);
      return;
    }
    if (!main || main.id !== e.pointerId) return;
    main.dist += Math.hypot(dx, dy);
    main.x = e.clientX;
    main.y = e.clientY;
    if (main.own) ctx.gesture?.move?.(info(e.clientX, e.clientY, dx, dy));
    else turn(dx, dy, e.pointerType !== 'mouse');
  });
  const end = (e: PointerEvent) => {
    touches.delete(e.pointerId);
    pinch = 0;
    if (!main || main.id !== e.pointerId) return;
    if (main.own) ctx.gesture?.up?.(info(e.clientX, e.clientY));
    main = null;
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('contextmenu', e => e.preventDefault());
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick'])
    el.addEventListener(n, e => e.preventDefault(), { passive: false });
  el.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      if (!free()) return;
      poke();
      if (ctx.gesture?.wheel) ctx.gesture.wheel(Math.sign(e.deltaY));
      else rig.zoom(Math.exp(-e.deltaY * 0.0012));
    },
    { passive: false },
  );
  const held = new Set<string>();
  addEventListener('keydown', e => {
    if ((e.target as HTMLElement)?.matches?.('input,textarea,select')) return;
    poke();
    if (e.code === 'Escape') {
      if (e.repeat) return;
      ui.panelOpen ? ui.closePanel() : ui.started && ui.hooks.back();
      return;
    }
    if (!free()) return;
    if ((e.target as HTMLElement)?.matches?.('button') && /^(Space|Enter|Tab)$/.test(e.code)) return;
    if (!e.repeat && ctx.gesture?.key?.(e.code, true)) {
      e.preventDefault();
      return;
    }
    if (/^Arrow/.test(e.code)) {
      e.preventDefault();
      held.add(e.code);
    } else if (e.code === 'KeyM' && !e.repeat) ui.openMenu();
  });
  addEventListener('keyup', e => {
    held.delete(e.code);
    if (free()) ctx.gesture?.key?.(e.code, false);
  });
  addEventListener('blur', () => {
    held.clear();
    touches.clear();
    main = null;
  });
  return {
    active: () => performance.now() - last < 400 || held.size > 0,
    update(dt: number) {
      if (!held.size || !free()) return;
      const k = (a: string, b: string) => (held.has(a) ? 1 : 0) - (held.has(b) ? 1 : 0);
      rig.look(k('ArrowLeft', 'ArrowRight') * dt * 1.1, k('ArrowUp', 'ArrowDown') * dt * 0.9);
    },
  };
}

// Пиротехник: ctx.fire — шары игрока, связки, дым, свет.
import type { Ctx, Fire, Part } from '../core/types';
import { Core } from './core';
import { starmine } from './starmine';
export function createFire(ctx: Ctx): Part {
  const core = new Core(ctx);
  const fire: Fire = {
    glows: core.glows.list,
    launch: o => core.launch(o),
    starmine: (id, o) => starmine(core, id, o),
    flash: p => core.spark(p),
    get active() {
      return core.active;
    },
    clear: () => core.clear(),
  };
  ctx.fire = fire;
  return { update: dt => core.update(dt) };
}

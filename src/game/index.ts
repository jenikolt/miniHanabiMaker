import type { Ctx, Part } from '../core/types';
import type { UIRoot } from '../ui';
import { HELP, MASTER } from './texts';
import { freshSave, loadSave, type Game, type Step, type StepId } from './state';
import { homeStep } from './steps/home';
import { rollStep } from './steps/roll';
import { dryStep } from './steps/dry';
import { packStep } from './steps/pack';
import { pasteStep } from './steps/paste';
import { showStep } from './steps/show';
/** Ведущий: порядок шагов, сохранение, реплики мастера, лампа и фонари. */
export function createGame(ctx: Ctx): Part {
  const ui = ctx.ui as UIRoot,
    lastLine = new Map<string, number>(),
    waits: { t: number; ok: () => void }[] = [];
  let going = false,
    idle = 0;
  const g: Game = {
    ctx,
    ui,
    save: loadSave(ctx),
    step: null as unknown as Step,
    store: () => ctx.save.set('game', g.save),
    async go(id) {
      if (going) return;
      going = true;
      ctx.audio.play(id === 'home' ? 'back' : 'open');
      g.step?.leave?.();
      ctx.gesture = null;
      ui.dock(null);
      ui.quiet(false);
      const s = steps[id];
      g.step = s;
      ui.back(id !== 'home');
      ctx.events.emit('step', { id });
      await ctx.rig.go(s.pose);
      going = false;
      if (g.step === s) await s.enter();
    },
    say(key, once = false) {
      const list = MASTER[key];
      if (!list?.length) return Promise.resolve();
      if (once) {
        if (g.save.seen.includes(key)) return Promise.resolve();
        g.save.seen.push(key);
        g.store();
      }
      idle = 0;
      const was = lastLine.get(key) ?? -1,
        i = list.length < 2 ? 0 : (was + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
      lastLine.set(key, i);
      return ui.say(list[i]);
    },
    help(id) {
      const h = (HELP as Record<string, { touch: string; mouse: string }>)[id];
      return h ? (document.body.classList.contains('touch') ? h.touch : h.mouse) : '';
    },
    wait: sec => new Promise(ok => waits.push({ t: sec, ok })),
  };
  const steps: Record<StepId, Step> = {
    home: homeStep(g),
    roll: rollStep(g),
    dry: dryStep(g),
    pack: packStep(g),
    paste: pasteStep(g),
    show: showStep(g),
  };
  ui.hooks.started = () => g.save.made + g.save.draft.stars.length + g.save.done.length > 0 || !!g.save.order;
  ui.hooks.start = fresh => {
    if (fresh) {
      g.save = freshSave();
      g.store();
    }
    g.go('home').then(() => g.say('welcome'));
  };
  ui.hooks.back = () => {
    if (going || ctx.rig.moving) return;
    if (g.step.id === 'home') ui.openMenu();
    else if (!g.step.back?.()) g.go('home');
  };
  ctx.entities.shelf(g.save.shells);
  (window as any).__game = g;
  return {
    update(dt, t) {
      for (let i = waits.length - 1; i >= 0; i--) if ((waits[i].t -= dt) <= 0) waits.splice(i, 1)[0].ok();
      if (!ui.started) return;
      g.step?.update?.(dt, t);
      const { env } = ctx,
        dark = env.night > 0.42,
        k = 1 - Math.exp(-dt * 1.6);
      env.lamp += ((dark && g.step?.id !== 'show' ? 1 : 0) - env.lamp) * k;
      env.lanterns += ((env.night > 0.5 ? 1 : 0) - env.lanterns) * k;
      env.wind = 0.35 + 0.2 * Math.sin(t * 0.13) + 0.12 * Math.sin(t * 0.41 + 2);
      if (g.step?.id === 'home' && !ui.panelOpen && (idle += dt) > 38) g.say('idle');
    },
  };
}

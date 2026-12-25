// Сушка: солнце проходит над верандой. Касание переворачивает звёзды, и время идёт быстрее.
import { btn, el } from '../../ui/dom';
import { meter } from '../../ui/kit';
import type { Game, Step } from '../state';
export function dryStep(g: Game): Step {
  const { ctx, ui } = g;
  let k = 0,
    boost = 0,
    on = false,
    m: ReturnType<typeof meter>;
  return {
    id: 'dry',
    pose: 'engawa',
    enter() {
      k = 0;
      boost = 0;
      on = true;
      m = meter();
      const b = el('div', 'dry');
      b.append(el('p', '', 'Звёзды сохнут на солнце. Встряхните поддон, чтобы подсохли со всех сторон.'), m.el);
      const shake = () => {
        boost = Math.min(1.6, boost + 0.45);
        ctx.audio.play('starsPour', { gain: 0.35, rate: 1.2 });
      };
      b.append(btn('Встряхнуть поддон', shake));
      ui.where('Сушка', g.help('dry'));
      ui.dock(b);
      ctx.gesture = { down: shake };
      ctx.entities.drying(g.save.draft.stars, 0);
      ctx.env.nightTo = Math.max(ctx.env.nightTo, 0.3);
      g.say('dry');
    },
    leave() {
      on = false;
    },
    update(dt) {
      if (!on) return;
      boost *= Math.exp(-dt * 0.8);
      k = Math.min(1, k + dt * (0.09 + boost * 0.16));
      m.set(k, 'good');
      ctx.entities.drying(g.save.draft.stars, k);
      if (k < 1) return;
      on = false;
      g.save.draft.dried = true;
      g.store();
      ctx.audio.play('good');
      g.go('pack');
    },
  };
}

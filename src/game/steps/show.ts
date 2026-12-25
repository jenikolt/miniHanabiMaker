// Вечер: выбрать шар и место, поджечь, посмотреть, узнать оценку. Финал — все шары в одном представлении.
import * as THREE from 'three';
import { APEX, POSES, VIEW_IDS, type ViewId } from '../../core/layout';
import { btn, el } from '../../ui/dom';
import { chips, meter, row } from '../../ui/kit';
import { skyStill } from '../../ui/sky';
import { answer, ORDERS } from '../orders';
import { EMPTY, type Shell } from '../schema';
import { rate } from '../score';
import { programme, type CrowdSound, type Cue } from '../show';
import type { Game, Step } from '../state';
export const VIEW_NAMES: Record<ViewId, string> = {
  window: 'Окно с котом',
  street: 'Улица праздника',
  hill: 'Пара на холме',
  roofs: 'Над крышами',
  bridge: 'Мост',
  boat: 'Лодка',
  barge: 'У мортир',
};
export function showStep(g: Game): Step & { finale(): void } {
  const { ctx, ui } = g;
  let view: ViewId = 'window',
    pick = 0,
    live = false,
    firing = false,
    show: { cues: Cue[]; i: number; t: number; ends: number } | null = null,
    climb = 0,
    drag = 0;
  ctx.events.on('lift', () => {
    if (climb < -6 || climb === 0) climb = 1.9;
  });
  const shells = () => g.save.shells,
    crowd = () => ['street', 'bridge', 'boat', 'roofs'].includes(view);
  const look = async (v: ViewId, instant = false) => {
    if (v === view && ctx.rig.pose === v) return;
    view = v;
    climb = 0;
    ctx.audio.play('step');
    ctx.entities.cat.go(v === 'window' ? 'window' : 'window');
    await ctx.rig.go(v, { instant });
    if (live && !firing && !show) g.say(v, true);
  };
  const views = () =>
    chips(
      VIEW_IDS.map(v => ({ id: v, label: VIEW_NAMES[v] })),
      view,
      id => look(id as ViewId),
      'scroll',
    ).el;
  function menu() {
    firing = false;
    show = null;
    ui.quiet(false);
    ui.back(true);
    pick = Math.min(pick, shells().length - 1);
    const box = el('div', 'night'),
      acts = el('div', 'acts');
    const list = chips(
      shells().map((s, i) => ({ id: String(i), label: s.name, icon: skyStill(s, 44) })),
      String(pick),
      id => {
        pick = +id;
        ctx.audio.play('click');
      },
      'scroll shells',
    );
    acts.append(
      btn('Большой залп', () => finale(), shells().length > 1 ? 'btn gold' : 'btn ghost'),
      btn('Поджечь фитиль', () => fire()),
    );
    box.append(row('Место', views()), row('Шар', list.el), acts);
    ui.where('Ночь над рекой', g.help('view'));
    ui.dock(box);
    gesture();
  }
  /** Во время залпа: осмотр протяжкой, короткое касание показывает или прячет выбор места. */
  function gesture() {
    ctx.gesture =
      firing || show
        ? {
            down() {
              drag = 0;
            },
            move(p) {
              drag = p.dist;
              const k = (ui.settings.sens * ((ctx.camera.fov * Math.PI) / 180)) / innerHeight;
              ctx.rig.look(p.dx * k, p.dy * k);
            },
            up(p) {
              if (drag > 12 || p.t > 0.5) return;
              document.body.classList.contains('quiet') ? peek() : ui.quiet(true);
            },
          }
        : null;
  }
  function peek() {
    const box = el('div', 'night');
    box.append(row('Место', views()));
    ui.dock(box);
    ui.quiet(false);
    ui.back(!!show);
  }
  async function fire() {
    const s = shells()[pick];
    if (!s || firing) return;
    firing = true;
    document.body.classList.add('busy');
    ui.dock(null);
    ui.back(false);
    gesture();
    ctx.entities.couple(0);
    g.say('before');
    ctx.audio.play('match');
    ctx.entities.master.light();
    ctx.audio.loop('fuseLoop', 0.7);
    await g.wait(1.5);
    ctx.audio.loop('fuseLoop', 0);
    ui.quiet(true);
    const shot = ctx.fire.launch({ shell: s, facing: ctx.camera.position.clone() });
    ctx.events.emit('shell', { what: 'fired', shell: s });
    await shot.burst;
    g.save.fired++;
    g.store();
    ctx.entities.couple(1);
    if (crowd()) {
      ctx.audio.play('crowdOoh');
      g.wait(1.4).then(() => ctx.audio.play('tamaya'));
    }
    await Promise.race([shot.done, g.wait(7.5)]);
    if (!live) return;
    await g.wait(0.5);
    if (crowd()) ctx.audio.play('applause');
    document.body.classList.remove('busy');
    verdict(s);
  }
  function verdict(s: Shell) {
    if (!live) return;
    ui.quiet(false);
    const r = rate(s),
      order = s.order ? ORDERS.find(o => o.id === s.order) : null,
      fresh = !!order && !g.save.done.includes(order.id),
      b = el('div', 'verdict'),
      top = el('div', 'vtop'),
      words = el('div');
    words.append(el('b', 'rank', r.rank), el('p', '', r.line));
    top.append(skyStill(s, 112), words);
    b.append(top);
    const marks = el('div', 'marks');
    for (const m of r.marks) {
      const q = el('div', 'mark'),
        bar = meter();
      bar.set(m.value, 'good');
      q.append(el('span', 'kj', m.kanji), el('b', '', m.name), bar.el, el('span', 'dim', m.text));
      marks.append(q);
    }
    b.append(marks);
    let won = false;
    if (order && fresh) {
      const a = answer(order, s);
      won = a.full;
      const l = el('ul', 'checks');
      order.checks.forEach((c, i) => l.append(el('li', a.ok[i] ? 'ok' : '', c.text)));
      b.append(el('h3', '', `Заказ «${order.title}»`), l, el('p', 'letter', a.text));
      if (won) {
        g.save.done.push(order.id);
        g.save.order = null;
        g.store();
        ctx.audio.play('stamp');
      }
    }
    const acts = el('div', 'acts');
    const p = ui.panel({ title: s.name, body: b, onClose: () => live && !firing2 && menu() });
    let firing2 = false;
    acts.append(
      btn(
        'Ещё раз',
        () => {
          firing2 = true;
          p.close();
          firing = false;
          fire();
        },
        'btn ghost',
      ),
      btn(
        'Другое место',
        () => {
          p.close();
        },
        'btn ghost',
      ),
      btn('В мастерскую', () => {
        firing2 = true;
        p.close();
        g.go('home');
      }),
    );
    b.append(acts);
    g.say(r.total > 0.8 ? 'after.good' : r.total > 0.55 ? 'after.ok' : 'after.poor');
  }
  async function finale() {
    if (firing || show || !shells().length) return;
    const cues = programme(shells())
      .slice()
      .sort((a, b) => a.t - b.t);
    ui.dock(null);
    document.body.classList.add('busy');
    g.say('finale.before');
    await g.wait(3.2);
    if (!live) return;
    show = { cues, i: 0, t: 0, ends: (cues[cues.length - 1]?.t ?? 60) + 9 };
    ctx.audio.music('show');
    ctx.entities.couple(0);
    ui.quiet(true);
    gesture();
    ui.toast('Коснитесь экрана, чтобы сменить место', 4200);
  }
  function endShow(natural: boolean) {
    show = null;
    ctx.gesture = null;
    document.body.classList.remove('busy');
    ctx.audio.music('evening');
    if (!natural) {
      ctx.fire.clear();
      menu();
      return;
    }
    g.save.finale++;
    g.store();
    ctx.audio.play('applause');
    ui.quiet(false);
    const b = el('div', 'verdict'),
      wall = el('div', 'wall');
    shells().forEach(s => {
      const f = el('figure');
      f.append(skyStill(s, 104), el('figcaption', '', s.name));
      wall.append(f);
    });
    b.append(el('p', '', 'Дым сносит за мост, на берегу ещё хлопают. Сегодня в небе были ваши шары.'), wall);
    const acts = el('div', 'acts');
    const p = ui.panel({ title: 'Праздник окончен', body: b, onClose: () => live && menu() });
    acts.append(
      btn('Остаться у реки', () => p.close(), 'btn ghost'),
      btn('В мастерскую', () => {
        live = false;
        p.close();
        g.go('home');
      }),
    );
    b.append(acts);
    g.say('finale.after');
  }
  const at = new THREE.Vector3();
  function cue(c: Cue) {
    if (c.kind === 'shell') {
      const s = shells()[(c.shell ?? 0) % shells().length];
      if (!s || s.slots.every(v => v === EMPTY)) return;
      at.set(APEX.x + (c.x ?? 0), APEX.y, APEX.z);
      ctx.fire.launch({
        shell: s,
        apex: at.clone(),
        from: new THREE.Vector3(APEX.x + (c.x ?? 0) * 0.25, -2.5, APEX.z),
        facing: ctx.camera.position.clone(),
        rise: c.rise,
        radius: APEX.r * (c.power ?? 1),
      });
    } else if (c.kind === 'starmine' && c.id)
      ctx.fire.starmine(c.id, { x: c.x, sec: c.sec, color: c.color, color2: c.color2, power: c.power });
    else if (c.kind === 'say' && c.text) ui.say(c.text);
    else if (c.kind === 'crowd' && crowd()) ctx.audio.play((c.text as CrowdSound) ?? 'crowdOoh');
  }
  return {
    id: 'show',
    pose: 'window',
    async enter() {
      live = true;
      view = 'window';
      ctx.env.nightTo = 1;
      ctx.entities.cat.go('window');
      ctx.audio.play('lampOff');
      ctx.audio.music('evening');
      const wish = g.save.order ? ORDERS.find(o => o.id === g.save.order)?.view : null;
      pick = shells().length - 1;
      menu();
      g.say('choose', true);
      if (wish && POSES[wish]) ui.toast(`По заказу ждут здесь: ${VIEW_NAMES[wish]}`, 4200);
    },
    leave() {
      live = false;
      show = null;
      firing = false;
      ui.quiet(false);
      document.body.classList.remove('busy');
      ctx.fire.clear();
      ctx.audio.loop('fuseLoop', 0);
    },
    back() {
      if (show) {
        endShow(false);
        return true;
      }
      return firing;
    },
    update(dt) {
      // у мортир камера провожает шар вверх
      if (view === 'barge' && ctx.rig.pose === 'barge' && climb > 0) {
        climb -= dt;
        ctx.rig.look(0, dt * 0.27);
      }
      if (!show) return;
      show.t += dt;
      while (show && show.i < show.cues.length && show.cues[show.i].t <= show.t) cue(show.cues[show.i++]);
      if (show && show.t > 30) ctx.entities.couple(1);
      if (show && show.t > show.ends) endShow(true);
    },
    finale,
  };
}

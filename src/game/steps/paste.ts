// Оклейка: полосы бумаги ложатся под пальцем. Потом фитиль, хвост, лента и имя.
import { ANCHORS } from '../../core/layout';
import * as THREE from 'three';
import type { Pointer } from '../../core/types';
import { btn, el } from '../../ui/dom';
import { chips, dot, meter, row } from '../../ui/kit';
import { COLOR_IDS, COLORS, EMPTY, TAILS, type ColorId, type Shell, type TailId } from '../schema';
import { autoName, craftFrom, density } from '../score';
import { SHELF, freshDraft, type Game, type Step } from '../state';
import { isOpen, openedBy } from '../unlock';
/** Тяжёлый хвост раньше останавливает шар: фитиль нужен короче. Доля шкалы. */
const HEAVY: Record<TailId, number> = { none: 0, silver: 0.05, gold: 0.14, flowers: 0.1, whistle: -0.05 };
export function pasteStep(g: Game): Step {
  const { ctx, ui } = g,
    ball = () => ctx.entities.ball,
    sphere = new THREE.Sphere(new THREE.Vector3(...(ANCHORS.ball as unknown as [number, number, number])), 0.19);
  let on = false,
    fin = false,
    turning = false,
    sound = 0,
    m: ReturnType<typeof meter>,
    ref: { note: HTMLElement; next: HTMLButtonElement } | null = null;
  function paper() {
    fin = false;
    const box = el('div', 'paste'),
      note = el('p', '', ''),
      next = btn('Дальше: фитиль и хвост', fuse);
    m = meter();
    next.disabled = true;
    const acts = el('div', 'acts');
    acts.append(
      btn('Повернуть к просвету', () => ball().next?.(), 'btn ghost'),
      next,
    );
    box.append(note, m.el, acts);
    ref = { note, next };
    ui.where('Оклейка', g.help('paste'));
    ui.dock(box);
    status();
    ctx.gesture = {
      down(p) {
        turning = !p.ray.ray.intersectsSphere(sphere);
        if (!turning) stroke(p);
      },
      move(p) {
        if (turning) ball().turn(p.dx * 0.009, p.dy * 0.009);
        else stroke(p);
      },
      up() {
        turning = false;
      },
      wheel(d) {
        ball().turn(d * 0.25, 0);
      },
      key(code, down) {
        if (!down || code !== 'Space') return false;
        // с клавиатуры: полоса по центру и поворот к следующему месту
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(0, 0), ctx.camera);
        ray.ray.direction.copy(sphere.center).sub(ray.ray.origin).normalize();
        ball().strip(ray);
        ball().next?.();
        status();
        return true;
      },
    };
  }
  function stroke(p: Pointer) {
    const add = ball().strip(p.ray);
    if (add > 0 && ctx.audio && performance.now() - sound > 170) {
      sound = performance.now();
      ctx.audio.play(Math.random() < 0.5 ? 'strip' : 'paste', { gain: 0.8 });
    }
    if (add > 0) status();
    else ball().press(p.ray);
  }
  function status() {
    if (!ref) return;
    const s = ball().state(),
      pc = Math.round(s.cover * 100);
    m.set(s.cover / 0.95, s.cover > 0.85 ? 'good' : '');
    ref.note.textContent =
      s.cover < 0.6
        ? 'Ведите по шару: полосы ложатся следом.'
        : s.cover < 0.92
          ? `Оклеено ${pc} %. Поверните шар и закройте просветы.`
          : 'Шар оклеен ровно со всех сторон.';
    ref.next.disabled = s.cover < 0.6;
    if (s.cover >= 0.6 && s.cover < 0.9) g.say('paste.gap', true);
  }
  function fuse() {
    fin = true;
    ref = null;
    ctx.gesture = null;
    if (ball().state().cover > 0.9) g.say('paste.done');
    ctx.audio.play('cord');
    ctx.env.nightTo = Math.max(ctx.env.nightTo, 0.56);
    const d = g.save.draft,
      paperState = ball().state(),
      used = [...new Set(d.slots.filter(v => v !== EMPTY))].map(v => d.stars[v]),
      base = { slots: d.slots, stars: d.stars };
    let tail: TailId = 'none',
      ribbon: ColorId = used[0]?.layers[0] ?? 'red',
      len = 0.3,
      touched = false;
    const box = el('div', 'finish'),
      arc = el('div', 'arc'),
      range = document.createElement('input'),
      name = document.createElement('input'),
      make = (): Shell => ({
        id: 's' + Date.now().toString(36),
        name: name.value.trim(),
        stars: base.stars,
        slots: base.slots,
        tail,
        craft: craftFrom({
          rollEven: used.reduce((s, q) => s + q.even, 0) / Math.max(1, used.length),
          dense: density(d.slots),
          taps: d.taps * 8,
          cover: paperState.cover,
          evenPaper: paperState.even,
          fuse: Math.max(0, Math.min(1, len + HEAVY[tail])),
        }),
        ribbon,
        order: g.save.order ?? undefined,
      });
    const draw = () => {
      // высота шара во времени: фитиль отмеряет, где на дуге он раскроется
      const x = 10 + len * 180,
        k = len * 2 - 1,
        y = 14 + 40 * k * k;
      arc.innerHTML = `<svg viewBox="0 0 200 66" aria-hidden="true"><path d="M10 54Q100 -26 190 54" stroke="#f1e8d6" stroke-opacity=".35" stroke-dasharray="2 5"/><circle cx="${x}" cy="${y}" r="7" fill="#f0b95a" stroke="none"/><path d="M${x} ${y - 12}v-5M${x - 11} ${y - 5}l-5-3M${x + 11} ${y - 5}l5-3" stroke="#f0b95a"/></svg>`;
    };
    Object.assign(range, { type: 'range', min: '0.05', max: '0.95', step: '0.01', value: String(len) });
    range.setAttribute('aria-label', 'Длина фитиля');
    range.oninput = () => {
      len = +range.value;
      draw();
    };
    name.type = 'text';
    name.maxLength = 32;
    name.setAttribute('aria-label', 'Имя шара');
    name.oninput = () => (touched = true);
    const rename = () => {
      if (!touched) name.value = autoName({ ...make(), name: '' });
    };
    const tails = chips(
      (Object.keys(TAILS) as TailId[]).map(t => ({
        id: t,
        label: TAILS[t].name,
        note: isOpen(g.save, 'tail', t) ? TAILS[t].note : openedBy('tail', t),
        locked: !isOpen(g.save, 'tail', t),
      })),
      tail,
      id => {
        tail = id as TailId;
        ctx.audio.play('cord');
        ui.toast(TAILS[tail].note + (HEAVY[tail] > 0.08 ? '. Тяжёлый: фитиль нужен короче' : ''), 3000);
        rename();
        g.say('tail', true);
      },
      'scroll',
    );
    const ribbons = chips(
      COLOR_IDS.map(c => ({ id: c, label: '', icon: dot(c, 26), note: COLORS[c].name })),
      ribbon,
      id => (ribbon = id as ColorId),
      'scroll tiny',
    );
    const fu = el('div', 'fuse');
    fu.append(arc, range);
    const done = btn('На полку', async () => {
      done.disabled = true;
      const s = make();
      if (!s.name) s.name = autoName(s);
      ui.dock(null);
      ctx.audio.play('brushWrite');
      await ball().finish(s);
      const shells = g.save.shells;
      if (shells.length >= SHELF) shells.shift();
      shells.push(s);
      g.save.made++;
      g.save.draft = freshDraft();
      g.store();
      ctx.events.emit('shell', { what: 'made', shell: s });
      ctx.audio.play('shelfPut');
      await ball().toShelf(shells.length - 1);
      ctx.entities.shelf(shells);
      ball().show(false);
      ball().reset();
      await g.go('home');
      g.say('evening', true);
    });
    box.append(row('Фитиль', fu), row('Хвост', tails.el), row('Лента', ribbons.el), row('Имя', name, done));
    ui.where('Фитиль и хвост', g.help('fuse'));
    ui.dock(box);
    draw();
    rename();
    g.say('fuse', true);
  }
  return {
    id: 'paste',
    pose: 'paste',
    enter() {
      on = true;
      ctx.env.nightTo = Math.max(ctx.env.nightTo, 0.46);
      ball().reset();
      ball().show(true);
      paper();
      g.say('paste.start', true);
    },
    leave() {
      on = false;
      ref = null;
    },
    back() {
      if (!fin) return false;
      paper();
      return true;
    },
    update(dt) {
      if (on && !fin && ref) ball().turn(dt * 0.05, 0);
    },
  };
}
